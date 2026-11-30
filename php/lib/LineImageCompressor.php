<?php
/**
 * JPEG normalization/compression for line/station photos.
 * Reads the existing site image-compression settings when available.
 * No separate line-location quality setting is introduced.
 */
final class LineImageCompressor
{
    private static ?array $settings = null;

    public static function settings(): array
    {
        if (self::$settings !== null) return self::$settings;

        $out = [
            'enabled' => true,
            'quality' => 82,
            'max_width' => 1920,
            'max_height' => 1920,
        ];

        $aliases = [
            'enabled' => ['image_compression_enabled','compress_images','images_compression_enabled'],
            'quality' => ['image_compression_quality','image_quality','compression_quality','photo_quality'],
            'max_width' => ['image_compression_max_width','image_max_width','compression_max_width'],
            'max_height' => ['image_compression_max_height','image_max_height','compression_max_height'],
        ];

        // One bounded, indexed query against the canonical settings table.
        // Discovering all INFORMATION_SCHEMA tables/columns and querying
        // every alias once per HTTP upload previously amplified DB pressure.
        try {
            $keys = array_values(array_unique(array_merge(...array_values($aliases))));
            $placeholders = implode(',', array_fill(0, count($keys), '?'));
            $rows = Db::all("SELECT `key`,value FROM app_settings WHERE `key` IN ($placeholders)", $keys);
            $found = [];
            foreach ($rows as $row) {
                $key = (string)($row['key'] ?? '');
                $value = (string)($row['value'] ?? '');
                if ($key === '' || $value === '') continue;
                $decoded = json_decode($value, true);
                $found[$key] = json_last_error() === JSON_ERROR_NONE && is_scalar($decoded)
                    ? (string)$decoded : $value;
            }
            foreach ($aliases as $target => $names) {
                foreach ($names as $key) {
                    if (isset($found[$key]) && $found[$key] !== '') {
                        $out[$target] = $found[$key];
                        break;
                    }
                }
            }
        } catch (Throwable $e) {
            // Database outage must not prevent safety-bounded image encoding.
        }

        $out['enabled'] = !in_array(strtolower(trim((string)$out['enabled'])), ['0','false','off','no'], true);
        $out['quality'] = max(1, min(100, (int)$out['quality']));
        $out['max_width'] = max(320, min(8000, (int)$out['max_width']));
        $out['max_height'] = max(320, min(8000, (int)$out['max_height']));
        return self::$settings = $out;
    }

    private static function firstColumn(array $available, array $candidates): ?string
    {
        foreach ($candidates as $candidate) if (in_array(strtolower($candidate), $available, true)) return $candidate;
        return null;
    }

    /**
     * Read the EXIF TIFF orientation tag without ever encoding image bytes
     * as Base64 or trusting unbounded offsets from EXIF metadata.
     */
    private static function jpegOrientation(string $raw): int
    {
        $size = strlen($raw);
        if ($size < 16 || substr($raw, 0, 2) !== "\xFF\xD8") return 1;
        $cursor = 2;
        while ($cursor + 4 <= $size) {
            if (ord($raw[$cursor]) !== 0xFF) break;
            $marker = ord($raw[$cursor + 1]);
            if ($marker === 0xFF) { $cursor++; continue; }
            if ($marker === 0xDA || $marker === 0xD9) break;
            $length = unpack('n', substr($raw, $cursor + 2, 2))[1];
            if ($length < 2 || $cursor + 2 + $length > $size) break;
            if ($marker === 0xE1 && substr($raw, $cursor + 4, 6) === "Exif\x00\x00") {
                $base = $cursor + 10;
                $end = $cursor + 2 + $length;
                $order = substr($raw, $base, 2);
                if ($order !== 'II' && $order !== 'MM') return 1;
                $le = $order === 'II';
                $short = static function(int $offset) use ($raw, $base, $end, $le): ?int {
                    if ($offset < $base || $offset + 2 > $end) return null;
                    return unpack($le ? 'v' : 'n', substr($raw, $offset, 2))[1];
                };
                $long = static function(int $offset) use ($raw, $base, $end, $le): ?int {
                    if ($offset < $base || $offset + 4 > $end) return null;
                    return unpack($le ? 'V' : 'N', substr($raw, $offset, 4))[1];
                };
                if ($short($base + 2) !== 42) return 1;
                $offset = $long($base + 4);
                if ($offset === null || $offset > $end - $base - 2) return 1;
                $ifd = $base + $offset;
                $count = $short($ifd);
                if ($count === null || $count > 256 || $ifd + 2 + $count * 12 > $end) return 1;
                for ($index = 0; $index < $count; $index++) {
                    $tag = $ifd + 2 + 12 * $index;
                    if ($short($tag) !== 0x0112) continue;
                    if ($short($tag + 2) !== 3 || $long($tag + 4) !== 1) return 1;
                    $value = $short($tag + 8);
                    return $value !== null && $value >= 1 && $value <= 8 ? $value : 1;
                }
                return 1;
            }
            $cursor += 2 + $length;
        }
        return 1;
    }

    public static function fromBinary(string $binary, string $absolutePath, ?array $limits = null): bool
    {
        if (!function_exists('imagecreatefromstring') || !function_exists('imagejpeg')) return false;
        // A legacy input may exceed the new wire budget, but a newly
        // persisted JPEG never may. Bound decode memory before GD allocates it.
        if (strlen($binary) < 16 || strlen($binary) > 20 * 1024 * 1024) return false;
        $dimensions = @getimagesizefromstring($binary);
        if (!is_array($dimensions) || !in_array($dimensions['mime'] ?? '', ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], true)) return false;
        $width = (int)($dimensions[0] ?? 0);
        $height = (int)($dimensions[1] ?? 0);
        if ($width < 1 || $height < 1 || $width > 4096 || $height > 4096 || $width * $height > 16777216) return false;
        $src = @imagecreatefromstring($binary);
        if (!$src) return false;
        // Apply EXIF orientation to the decoded pixels before scaling.
        // Re-encoding removes EXIF, so output must be upright itself.
        $orientation = ($dimensions['mime'] ?? '') === 'image/jpeg' ? self::jpegOrientation($binary) : 1;
        if (in_array($orientation, [2, 5, 7], true)) imageflip($src, IMG_FLIP_HORIZONTAL);
        if ($orientation === 4) imageflip($src, IMG_FLIP_VERTICAL);
        $rotation = match ($orientation) {
            3 => 180, 5, 8 => 90, 6, 7 => -90, default => 0
        };
        if ($rotation !== 0) {
            $rotated = @imagerotate($src, $rotation, 0);
            if ($rotated === false) { imagedestroy($src); return false; }
            imagedestroy($src);
            $src = $rotated;
        }
        $width = imagesx($src);
        $height = imagesy($src);
        $cfg = self::settings();
        if (is_array($limits)) {
            foreach (['max_width','max_height'] as $name)
                if (isset($limits[$name])) $cfg[$name] = max(1,min((int)$cfg[$name],(int)$limits[$name]));
            if (isset($limits['quality'])) $cfg['quality'] = max(1,min((int)$cfg['quality'],(int)$limits['quality']));
        }
        $dir = dirname($absolutePath);
        if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
            imagedestroy($src);
            return false;
        }
        // Never write to the live name before the complete JPEG has been
        // checked. A failed retry cannot truncate an existing vehicle image.
        $partial = $absolutePath . '.' . bin2hex(random_bytes(8)) . '.partial';
        try {
            $scale = min(1.0, $cfg['max_width'] / $width, $cfg['max_height'] / $height);
            $baseQuality = $cfg['enabled'] ? $cfg['quality'] : 100;
            for ($attempt = 0; $attempt < 9; $attempt++) {
                $factor = $scale * pow(0.82, $attempt);
                $dstW = max(1, (int)round($width * $factor));
                $dstH = max(1, (int)round($height * $factor));
                $dst = imagecreatetruecolor($dstW, $dstH);
                if (!$dst) return false;
                $white = imagecolorallocate($dst, 255, 255, 255);
                imagefill($dst, 0, 0, $white);
                $copied = imagecopyresampled($dst, $src, 0, 0, 0, 0, $dstW, $dstH, $width, $height);
                $quality = max(28, min(100, (int)$baseQuality - $attempt * 9));
                $saved = $copied && @imagejpeg($dst, $partial, $quality);
                imagedestroy($dst);
                if (!$saved) return false;
                clearstatcache(true, $partial);
                $size = @filesize($partial);
                if ($size === false || $size < 4 || $size > 120 * 1024) continue;
                $image = @getimagesize($partial);
                if (!is_array($image) || ($image[2] ?? null) !== IMAGETYPE_JPEG) return false;
                $hash = @hash_file('sha256', $partial);
                if (!is_string($hash) || strlen($hash) !== 64) return false;
                // rename() is atomic within this same directory/filesystem.
                if (!@rename($partial, $absolutePath)) return false;
                @chmod($absolutePath, 0644);
                return true;
            }
            return false;
        } finally {
            @unlink($partial);
            imagedestroy($src);
        }
    }

    public static function fromUpload(string $tmp, string $absolutePath): bool
    {
        $binary = @file_get_contents($tmp);
        return is_string($binary) && self::fromBinary($binary, $absolutePath);
    }
}

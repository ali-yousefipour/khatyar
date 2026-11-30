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

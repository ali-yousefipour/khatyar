#!/usr/bin/env bash
# Real vehicle upload endpoint and real atomic JPEG compressor, isolated DB mocks.
set -euo pipefail
cd "$(dirname "$0")/../.."
work="$(mktemp -d)"
port="$((20000 + $$ % 15000))"
cleanup(){ set +e; test -z "$pid" || kill "$pid" >/dev/null 2>&1 || true; rm -rf "$work"; }
pid=""
trap cleanup EXIT
mkdir -p "$work/app/api" "$work/lib" "$work/private"
cp php/app/api/personnel-vehicle-asset-upload.php "$work/app/api/"
cp php/lib/LineImageCompressor.php "$work/lib/"
cat > "$work/lib/Db.php" <<'PHP'
<?php
final class Db {
    public static function one(string $sql, array $args=[]): ?array {
        if (str_contains($sql, 'FROM users')) {
            if ((int)$args[0]===7) return ['id'=>7,'is_active'=>1,'is_admin'=>0,'role_level'=>6,'role_title'=>'راننده'];
            if ((int)$args[0]===8) return ['id'=>8,'is_active'=>1,'is_admin'=>0,'role_level'=>6,'role_title'=>'کاربر'];
            return null;
        }
        if (str_contains($sql, 'FROM personnel_vehicle_assets')) return
            (int)$args[0]===23 ? ['id'=>23,'user_id'=>7,'asset_type'=>'car'] : null;
        throw new RuntimeException('Unexpected fixture query');
    }
    public static function all(string $sql,array $args=[]):array {
        if (str_contains($sql,'FROM app_settings')) return [];
        throw new RuntimeException('Unexpected settings query');
    }
    public static function run(string $sql,array $args=[]):int {
        if (!str_contains($sql,'INSERT INTO personnel_vehicle_asset_photos')) throw new RuntimeException('Unexpected write');
        if (file_exists(getenv('DB_FAIL_FILE'))) throw new RuntimeException('simulated_storage_failure');
        file_put_contents(getenv('DB_POINTER_FILE'),(string)$args[2]);
        return 1;
    }
}
PHP
cat > "$work/lib/Jwt.php" <<'PHP'
<?php
final class Jwt {
    public static function verify(?string $token,string $secret):?array {
        return $token==='owner' ? ['sub'=>7] : ($token==='outsider' ? ['sub'=>8] : null);
    }
}
PHP
cat > "$work/lib/Http.php" <<'PHP'
<?php
final class Http {
    public static function bearer():?string{
        $h=(string)($_SERVER['HTTP_AUTHORIZATION']??'');
        return str_starts_with($h,'Bearer ')?substr($h,7):null;
    }
}
PHP
cat > "$work/config.php" <<'PHP'
<?php
return ['jwt_secret'=>'isolated-test-only'];
PHP
php -r '
$im=imagecreatetruecolor(400,300);
for ($y=0;$y<300;$y++) for($x=0;$x<400;$x++)
 imagesetpixel($im,$x,$y,imagecolorallocate($im,($x*73+$y*5)%255,($x*17+$y*11)%255,($x+$y*13)%255));
imagejpeg($im,$argv[1],70);imagedestroy($im);
' "$work/valid.jpg"
php -r '
$im=imagecreatetruecolor(40,40);
imagepng($im,$argv[1]); imagedestroy($im);
' "$work/not-jpeg.png"
cp "$work/valid.jpg" "$work/oversized.jpg"
dd if=/dev/zero bs=1024 count=130 >> "$work/oversized.jpg" 2>/dev/null
printf 'not a JPEG' > "$work/fake.jpg"
test "$(wc -c < "$work/valid.jpg")" -lt 122880
test "$(wc -c < "$work/oversized.jpg")" -gt 122880
export DB_POINTER_FILE="$work/db-pointer"
export DB_FAIL_FILE="$work/db-fail"
php -S "127.0.0.1:$port" -t "$work/app" > "$work/server.log" 2>&1 &
pid=$!
for i in $(seq 1 50);do
  if curl -sS --max-time 1 -o /dev/null "http://127.0.0.1:$port/api/personnel-vehicle-asset-upload.php" 2>/dev/null;then break;fi
  sleep 0.1
done
url="http://127.0.0.1:$port/api/personnel-vehicle-asset-upload.php"
send() {
  local token="$1" key="$2" img="$3" response="$4"
  shift 4
  curl -sS --max-time 15 -o "$response" -w '%{http_code}' \
    -H "Authorization: Bearer $token" \
    -F asset_id=23 -F asset_type=car -F "photo_key=$key" \
    -F "file=@$img;type=image/jpeg" "$url"
}
test "$(send outsider car_front "$work/valid.jpg" "$work/out.json")" = 403
test "$(send owner ../../etc/passwd "$work/valid.jpg" "$work/traversal.json")" = 400
test "$(send owner car_front "$work/oversized.jpg" "$work/oversized.json")" = 400
test "$(send owner car_front "$work/fake.jpg" "$work/fake.json")" = 400
test "$(send owner car_front "$work/not-jpeg.png" "$work/png.json")" = 415
test ! -e "$work/db-pointer"
test "$(send owner car_front "$work/valid.jpg" "$work/ok.json")" = 200
python3 - "$work/ok.json" "$work/db-pointer" "$work/private" <<'PY'
import json,re,hashlib,sys
from pathlib import Path
r=json.loads(Path(sys.argv[1]).read_text())
assert r.get('ok') is True and r.get('asset_id')==23 and r.get('photo_key')=='car_front'
assert re.fullmatch('[a-f0-9]{64}',r.get('sha256',''))
assert 4<=r['bytes']<=120*1024
assert re.fullmatch('/api/personnel-vehicle-asset-photo.php\?asset_id=23&photo_key=car_front',r.get('data_uri',''))
uri=Path(sys.argv[2]).read_text()
m=re.fullmatch('private-personnel-vehicle:7/(23_car_front_[0-9a-f]{16}\.jpg)',uri)
assert m,uri
saved=Path(sys.argv[3])/'personnel-vehicle-assets'/'7'/m[1]
assert saved.is_file()
assert hashlib.sha256(saved.read_bytes()).hexdigest()==r['sha256']
assert saved.stat().st_size==r['bytes']
print('PASS: authenticated binary JPEG, safe immutable private file, receipt and SHA-256')
PY
old_pointer="$(cat "$work/db-pointer")"
old_sha="$(find "$work/private" -name '*.jpg' -exec sha256sum {} \; | cut -d' ' -f1)"
test "$(find "$work/private" -name '*.jpg'|wc -l)" -eq 1
touch "$work/db-fail"
test "$(send owner car_front "$work/valid.jpg" "$work/db-failure.json")" = 500
test "$(cat "$work/db-pointer")" = "$old_pointer"
test "$(find "$work/private" -name '*.jpg'|wc -l)" -eq 1
test "$(find "$work/private" -name '*.jpg' -exec sha256sum {} \; | cut -d' ' -f1)" = "$old_sha"
test "$(find "$work/private" -name '*.partial'|wc -l)" -eq 0
echo 'PASS: rejected IDOR/traversal/oversize/forgery; DB failure retained original and removed candidate'

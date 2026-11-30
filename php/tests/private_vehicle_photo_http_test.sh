#!/usr/bin/env bash
# Isolated authenticated/unauthorized HTTP contract test for the REAL private JPEG handler.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
work="$(mktemp -d)"
port="$((19000 + $$ % 10000))"
cleanup(){ set +e; test -z "${pid:-}" || kill "$pid" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap cleanup EXIT
mkdir -p "$work/app/api" "$work/lib" "$work/private/personnel-vehicle-assets/7"
cp php/app/api/personnel-vehicle-asset-photo.php "$work/app/api/"
cat > "$work/lib/Db.php" <<'PHP'
<?php
final class Db {
 static function one(string $sql,array $args=[]):?array {
   if(str_contains($sql,'FROM users')){
     $id=(int)$args[0];
     if($id===7)return ['id'=>7,'is_active'=>1,'is_admin'=>0,'role_level'=>6,'role_title'=>'راننده'];
     if($id===8)return ['id'=>8,'is_active'=>1,'is_admin'=>0,'role_level'=>6,'role_title'=>'کاربر'];
     if($id===9)return ['id'=>9,'is_active'=>1,'is_admin'=>0,'role_level'=>2,'role_title'=>'ناظر'];
     if($id===10)return ['id'=>10,'is_active'=>0,'is_admin'=>0,'role_level'=>1,'role_title'=>'ناظر'];
     return null;
   }
   if(str_contains($sql,'personnel_vehicle_assets a INNER JOIN personnel_vehicle_asset_photos p')){
     if((int)$args[0]!==23||(string)$args[1]!=='car_front')return null;
     return ['user_id'=>7,'data_uri'=>'private-personnel-vehicle:7/23_car_front_1234567890abcdef.jpg'];
   }
   throw new RuntimeException('Unexpected fixture query');
 }
}
PHP
cat > "$work/lib/Jwt.php" <<'PHP'
<?php
final class Jwt {
 static function verify(?string $token,string $secret):?array{
   return in_array($token,['owner','outsider','reviewer','inactive'],true)
     ? ['sub'=>['owner'=>7,'outsider'=>8,'reviewer'=>9,'inactive'=>10][$token]]:null;
 }
}
PHP
cat > "$work/lib/Http.php" <<'PHP'
<?php
final class Http {
 static function bearer():?string{
   $raw=(string)($_SERVER['HTTP_AUTHORIZATION']??'');
   return str_starts_with($raw,'Bearer ')?substr($raw,7):null;
 }
}
PHP
cat > "$work/config.php" <<'PHP'
<?php
return ['jwt_secret'=>'isolated-test-only'];
PHP
php -r '
$im=imagecreatetruecolor(180,120);
for($y=0;$y<120;$y++)for($x=0;$x<180;$x++)imagesetpixel($im,$x,$y,imagecolorallocate($im,($x*73+$y)%255,($x*11+$y*5)%255,($x+$y*7)%255));
imagejpeg($im,$argv[1],65);imagedestroy($im);
' "$work/private/personnel-vehicle-assets/7/23_car_front_1234567890abcdef.jpg"
target="$work/private/personnel-vehicle-assets/7/23_car_front_1234567890abcdef.jpg"
test "$(wc -c < "$target")" -lt 122880
sha="$(sha256sum "$target"|cut -d' ' -f1)"
php -S "127.0.0.1:$port" -t "$work/app" > "$work/server.log" 2>&1 &
pid=$!
for i in $(seq 1 50);do if curl -sf --max-time 1 "http://127.0.0.1:$port/api/personnel-vehicle-asset-photo.php" -o /dev/null;then break;fi;sleep 0.1;done
url="http://127.0.0.1:$port/api/personnel-vehicle-asset-photo.php?asset_id=23&photo_key=car_front"
status() { curl --silent --show-error --max-time 6 -o /dev/null -w '%{http_code}' "$@"; }
test "$(status "$url")" = 401
test "$(status -H 'Authorization: Bearer inactive' "$url")" = 401
test "$(status -H 'Authorization: Bearer outsider' "$url")" = 403
test "$(status -H 'Authorization: Bearer outsider' -H "If-None-Match: \"$sha\"" "$url")" = 403
test "$(status -H 'Authorization: Bearer owner' "http://127.0.0.1:$port/api/personnel-vehicle-asset-photo.php?asset_id=23&photo_key=../etc/passwd")" = 422
test "$(status -H 'Authorization: Bearer owner' "http://127.0.0.1:$port/api/personnel-vehicle-asset-photo.php?asset_id=24&photo_key=car_front")" = 404
test "$(status -H 'Authorization: Bearer reviewer' "$url")" = 200
success="$(curl --silent --show-error --max-time 6 -D "$work/headers" -o "$work/readback.jpg" -w '%{http_code}' -H 'Authorization: Bearer owner' "$url")"
test "$success" = 200
test "$(sha256sum "$work/readback.jpg"|cut -d' ' -f1)" = "$sha"
grep -qi 'Cache-Control: private, no-cache, must-revalidate' "$work/headers"
grep -qi 'X-Content-Type-Options: nosniff' "$work/headers"
etag="$(awk 'tolower($1)=="etag:"{gsub("\r","",$2);print $2}' "$work/headers"|head -n1)"
test "$etag" = "\"$sha\""
test "$(status -H 'Authorization: Bearer owner' -H "If-None-Match: $etag" "$url")" = 304
echo 'PASS private vehicle image HTTP: owner, reviewer, IDOR 403, auth-before-304, traversal, SHA-256, ETag'

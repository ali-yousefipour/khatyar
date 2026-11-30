#!/usr/bin/env bash
# Production transport smoke: an isolated, one-use authenticated probe.
# This does not claim that the APK or any business endpoint was exercised.
set -euo pipefail
test -n "${FTP_USER:-}" && test -n "${FTP_PASS:-}" && test -n "${FTP_HOST:-}"
WORK="$(mktemp -d)"
SMOKE_TOKEN="$(openssl rand -hex 32)"
SMOKE_FILE=".image-audit-$(openssl rand -hex 12).php"
EXPIRES=$(( $(date +%s) + 600 ))
echo "::add-mask::$SMOKE_TOKEN"
echo "::add-mask::$SMOKE_FILE"
PROBE_URL="https://khat-yar.ir/assets/$SMOKE_FILE"
FTP_CERT="$WORK/ftps-cert.pem"
cleanup(){
  set +e
  if [[ -s "$WORK/record-path" ]]; then
    curl -sS --max-time 10 --proto '=https' --request POST -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" \
      -F action=cleanup --form-string "path=$(cat "$WORK/record-path")" "$PROBE_URL" >/dev/null 2>&1 || true
  fi
  if [[ -s "$FTP_CERT" ]]; then
    lftp --user "$FTP_USER" --password "$FTP_PASS" "ftp://$FTP_HOST:21" -e "
      set ftp:ssl-force true; set ftp:ssl-protect-data true;
      set ssl:ca-file $FTP_CERT; set ssl:check-hostname no;
      set ssl:verify-certificate yes; set ftp:passive-mode true;
      set ftp:prefer-epsv false; set net:timeout 15; set net:max-retries 1;
      rm -f /khat-yar.ir/assets/$SMOKE_FILE; bye
    " >/dev/null 2>&1 || true
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT
cp .github/scripts/image-host-probe.php "$WORK/probe.php"
sed -i "s/__IMAGE_SMOKE_TOKEN__/$SMOKE_TOKEN/g; s/__IMAGE_SMOKE_EXPIRES__/$EXPIRES/g" "$WORK/probe.php"
php -l "$WORK/probe.php"
php -r '
$im=imagecreatetruecolor(300,360);
for($y=0;$y<360;$y++)for($x=0;$x<300;$x++)
 imagesetpixel($im,$x,$y,imagecolorallocate($im,($x*73+$y*9)%255,($x*19+$y*97)%255,($x*3+$y*31)%255));
imagejpeg($im,$argv[1],70);imagedestroy($im);
' "$WORK/valid.jpg"
test "$(wc -c < "$WORK/valid.jpg")" -le 122880
php -r '
$im=imagecreatetruecolor(1000,900);
mt_srand(314159);
for($y=0;$y<900;$y++)for($x=0;$x<1000;$x++)
 imagesetpixel($im,$x,$y,mt_rand(0,0xffffff));
imagejpeg($im,$argv[1],95);imagedestroy($im);
' "$WORK/oversized.jpg"
test "$(wc -c < "$WORK/oversized.jpg")" -gt 122880
printf '<script>not a jpeg</script>' > "$WORK/fake.jpg"
if ! command -v lftp >/dev/null 2>&1; then
  timeout 90s sudo apt-get install -y -qq lftp
fi
timeout 30s openssl s_client -starttls ftp -connect "$FTP_HOST:21" -servername "$FTP_HOST" -showcerts </dev/null 2>/dev/null | openssl x509 -out "$FTP_CERT"
test "$(openssl x509 -in "$FTP_CERT" -noout -fingerprint -sha1 | cut -d= -f2)" = "89:D1:FA:62:43:86:94:55:EC:ED:41:A3:7C:82:D1:6C:DF:40:07:34"
lftp --user "$FTP_USER" --password "$FTP_PASS" "ftp://$FTP_HOST:21" -e "
  set ftp:ssl-force true; set ftp:ssl-protect-data true;
  set ssl:ca-file $FTP_CERT; set ssl:check-hostname no;
  set ssl:verify-certificate yes; set ftp:passive-mode true;
  set ftp:prefer-epsv false; set net:timeout 45; set net:max-retries 2;
  put $WORK/probe.php -o /khat-yar.ir/assets/$SMOKE_FILE;
  bye
"
info_status="$(curl -sS --max-time 30 --proto '=https' -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" -o "$WORK/info.json" -w '%{http_code}' "$PROBE_URL?action=info")"
test "$info_status" = 200
python3 - "$WORK/info.json" "$WORK/runtime-limits.txt" <<'PY'
import json,sys,hashlib
from pathlib import Path
data=json.load(open(sys.argv[1]))
assert data.get('ok') is True, 'invalid host diagnostic'
for rel in ['lib/Http.php','lib/Media.php','lib/LineImageCompressor.php','app/.user.ini','app/.htaccess']:
    source=Path('php')/rel
    remote=data['sha256'].get(rel)
    assert isinstance(remote,str) and remote==hashlib.sha256(source.read_bytes()).hexdigest(),f'host SHA mismatch: {rel}'
limits=[]
for field in ('max_execution_time','max_input_time'):
    value=int(data['ini'][field])
    if value < 120: limits.append(f'{field}={value}')
open(sys.argv[2],'w').write(', '.join(limits))
print('PASS: deployed PHP library and configuration SHA-256 parity')
if limits: print('WARNING: shared host PHP runtime limits below 120 seconds: '+', '.join(limits))
else: print('PASS: PHP runtime upload deadline >=120 seconds')
context=data['ini']
sapi=context.get('sapi','unknown')
user_ini=context.get('user_ini_enabled','unknown')
ttl=context.get('user_ini_cache_ttl','unknown')
print(f'Host PHP diagnostic: sapi={sapi}, per-directory INI enabled={user_ini}, cache ttl={ttl}s')
PY
upload_status="$(curl -sS --max-time 60 --proto '=https' -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" \
  -F action=upload -F "photo=@$WORK/valid.jpg;type=image/jpeg" -o "$WORK/receipt.json" -w '%{http_code}' "$PROBE_URL")"
test "$upload_status" = 200
python3 - "$WORK/receipt.json" "$WORK/record-path" "$WORK/saved-sha" "$WORK/read-url" "$PROBE_URL" <<'PY'
import json,sys,re,urllib.parse
data=json.load(open(sys.argv[1]))
assert data.get('ok') is True and re.fullmatch('uploads/smoke/[0-9]{4}/[0-9]{2}/[0-9a-f]{24}[.]jpg',data.get('path',''))
assert 0<int(data.get('bytes',0))<=120*1024
assert re.fullmatch('[a-f0-9]{64}',data.get('stored_sha256',''))
open(sys.argv[2],'w').write(data['path'])
open(sys.argv[3],'w').write(data['stored_sha256'])
open(sys.argv[4],'w').write(sys.argv[5]+'?action=read&path='+urllib.parse.quote(data['path'],safe=''))
print('PASS: authenticated binary JPEG HTTP 200, storage receipt and 120 KiB size')
PY
read_url="$(cat "$WORK/read-url")"
read_status="$(curl -sS --max-time 30 --proto '=https' -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" \
  -D "$WORK/response-headers" -o "$WORK/readback.jpg" -w '%{http_code}' "$read_url")"
test "$read_status" = 200
test "$(sha256sum "$WORK/readback.jpg" | cut -d' ' -f1)" = "$(cat "$WORK/saved-sha")"
etag="$(awk 'tolower($1)=="etag:" {gsub("\r","",$2);print $2}' "$WORK/response-headers" | head -n1)"
test "$etag" = "\"$(cat "$WORK/saved-sha")\""
status304="$(curl -sS --max-time 30 --proto '=https' -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" \
  -H "If-None-Match: $etag" -o /dev/null -w '%{http_code}' "$read_url")"
test "$status304" = 304
unauthorized="$(curl -sS --max-time 30 --proto '=https' -o /dev/null -w '%{http_code}' "$read_url")"
test "$unauthorized" = 403
echo "PASS: authenticated binary read-back, SHA-256 equality, ETag 304, anonymous HTTP 403"
for scenario in oversized fake; do
  status="$(curl -sS --max-time 30 --proto '=https' -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" \
    -F action=upload -F "photo=@$WORK/$([[ "$scenario" == oversized ]] && echo oversized || echo fake).jpg;type=image/jpeg" \
    -o "$WORK/$scenario.json" -w '%{http_code}' "$PROBE_URL")"
  if [[ "$scenario" == oversized ]]; then test "$status" = 413; else test "$status" = 422; fi
done
echo "PASS: server rejects >120 KiB (413) and forged JPEG (422)"
curl --fail --silent --show-error --max-time 20 --proto '=https' \
  -H "X-Kh-Smoke-Token: $SMOKE_TOKEN" --request POST \
  -F action=cleanup --form-string "path=$(cat "$WORK/record-path")" "$PROBE_URL" > "$WORK/cleanup.json"
python3 - "$WORK/cleanup.json" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['ok'] is True
print('PASS: transient test photo and one-time PHP probe cleaned up')
PY
if [[ -s "$WORK/runtime-limits.txt" ]]; then
  echo "::error::Production PHP worker timeout below 120 seconds: $(cat "$WORK/runtime-limits.txt")"
  exit 1
fi

set -euo pipefail
tmp="$(mktemp -d)"
php -S 127.0.0.1:18764 tests/multipart_binary_fixture.php >"$tmp/server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -rf "$tmp"' EXIT
for i in 1 2 3 4 5; do
  if curl -s -o /dev/null http://127.0.0.1:18764/; then break; fi
  sleep 1
done
php -r '$im=imagecreatetruecolor(64,64);imagejpeg($im,$argv[1],75);' "$tmp/test.jpg"
for endpoint in checklist official-visits; do
  curl --fail --silent --show-error -F 'payload_json={"client_uuid":"test-1","photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" "http://127.0.0.1:18764/api/$endpoint" >"$tmp/$endpoint.json"
  php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["binary"]||!$x["persisted"]||$x["size"]<1||$x["fingerprint"]===$x["legacy_fingerprint"])exit(1);' "$tmp/$endpoint.json"
done
# The non-audited route retains the prior representation; its exact legacy
# fingerprint must equal the compatibility fingerprint of the audited route.
curl --fail --silent --show-error -F 'payload_json={"client_uuid":"test-1","photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" http://127.0.0.1:18764/api/legacy-fixture >"$tmp/legacy.json"
php -r '$a=json_decode(file_get_contents($argv[1]),true);$b=json_decode(file_get_contents($argv[2]),true);if(!$b["legacy"]||$b["binary"]||$a["legacy_fingerprint"]!==$b["fingerprint"])exit(1);' "$tmp/checklist.json" "$tmp/legacy.json"
echo 'PASS real multipart JPG: binary persistence and legacy receipt compatibility'

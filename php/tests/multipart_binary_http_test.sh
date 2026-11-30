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
php -r 'require "lib/Media.php";$raw=Media::stripJpegMetadata(file_get_contents($argv[1]));if($raw===null)exit(1);file_put_contents($argv[1],$raw);' "$tmp/test.jpg"
for endpoint in checklist official-visits; do
  curl --fail --silent --show-error -F 'payload_json={"client_uuid":"test-1","photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" "http://127.0.0.1:18764/api/$endpoint" >"$tmp/$endpoint.json"
  php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["binary"]||!$x["persisted"]||!$x["same_bytes"]||$x["size"]<1||$x["fingerprint"]===$x["legacy_fingerprint"])exit(1);' "$tmp/$endpoint.json"
done
curl --fail --silent --show-error -F 'payload_json={"client_uuid":"checklist_test_1","photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" http://127.0.0.1:18764/api/checklist/durable >"$tmp/durable.json"
php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["binary"]||!$x["persisted"]||!$x["same_bytes"])exit(1);' "$tmp/durable.json"
# The non-audited route retains the prior representation; its exact legacy
# fingerprint must equal the compatibility fingerprint of the audited route.
curl --fail --silent --show-error -F 'payload_json={"client_uuid":"test-1","photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" http://127.0.0.1:18764/api/legacy-fixture >"$tmp/legacy.json"
php -r '$a=json_decode(file_get_contents($argv[1]),true);$b=json_decode(file_get_contents($argv[2]),true);if(!$b["legacy"]||$b["binary"]||$a["legacy_fingerprint"]!==$b["fingerprint"])exit(1);' "$tmp/checklist.json" "$tmp/legacy.json"
echo 'PASS real multipart JPG: binary persistence and legacy receipt compatibility'

# Both presence images must be genuine binary JPGs and arrive together.
endpoint=http://127.0.0.1:18764/api/my/presence-check
curl --fail --silent --show-error -F 'client_uuid=presence-test' -F "selfie=@$tmp/test.jpg;type=image/jpeg" -F "vehicles_photo=@$tmp/test.jpg;type=image/jpeg" "$endpoint" >"$tmp/presence.json"
php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["ok"]||$x["count"]!==2||$x["uuid"]!=="presence-test")exit(1);' "$tmp/presence.json"
status=$(curl -s -o /dev/null -w '%{http_code}' -F "selfie=@$tmp/test.jpg;type=image/jpeg" "$endpoint")
test "$status" = 422
php -r '$im=imagecreatetruecolor(16,16);imagejpeg($im,$argv[1],75);' "$tmp/tiny.jpg"
status=$(curl -s -o /dev/null -w '%{http_code}' -F "selfie=@$tmp/tiny.jpg;type=image/jpeg" -F "vehicles_photo=@$tmp/test.jpg;type=image/jpeg" "$endpoint")
test "$status" = 422
echo 'PASS real two-part presence JPG upload and rejection of missing or invalid evidence'

# Strict validation: neither a forged MIME nor a truncated JPEG may be saved.
printf 'not a JPEG' >"$tmp/forged.jpg"
for image in forged truncated; do
  if [ "$image" = truncated ]; then head -c -2 "$tmp/test.jpg" >"$tmp/truncated.jpg"; fi
  status=$(curl -s -o "$tmp/rejected.json" -w '%{http_code}' -F 'payload_json={"photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/$image.jpg;type=image/jpeg" http://127.0.0.1:18764/api/checklist/durable)
  test "$status" = 422
  php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!in_array($x["error_code"]??"",["jpeg_mime","jpeg_signature","jpeg_dimensions","jpeg_decode"],true))exit(1);' "$tmp/rejected.json"
done
echo 'PASS AUD-B-01 MIME/signature/truncation validation'

# A valid but oversized JPEG must be rejected before reaching any handler.
php -r 'mt_srand(42);$im=imagecreatetruecolor(720,720);for($y=0;$y<720;$y++){for($x=0;$x<720;$x++){imagesetpixel($im,$x,$y,mt_rand(0,0xffffff));}}imagejpeg($im,$argv[1],95);imagedestroy($im);' "$tmp/oversized.jpg"
test "$(wc -c < "$tmp/oversized.jpg")" -gt 122880
status=$(curl -s -o "$tmp/rejected.json" -w '%{http_code}' -F 'payload_json={"photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/oversized.jpg;type=image/jpeg" http://127.0.0.1:18764/api/checklist/durable)
test "$status" = 413
php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(($x["error_code"]??"")!=="jpeg_size")exit(1);' "$tmp/rejected.json"
echo 'PASS oversized binary JPEG rejected with HTTP 413'


# Inject a comment marker, then verify it is removed without changing pixels.
php -r '$b=file_get_contents($argv[1]);$v="audit metadata";file_put_contents($argv[2],substr($b,0,2)."\xFF\xFE".pack("n",strlen($v)+2).$v.substr($b,2));' "$tmp/test.jpg" "$tmp/metadata.jpg"
curl --fail --silent --show-error -F 'payload_json={"photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' -F "kh_jpeg_0=@$tmp/metadata.jpg;type=image/jpeg" http://127.0.0.1:18764/api/checklist/durable >"$tmp/metadata.json"
php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["persisted"]||$x["same_bytes"]||$x["stored_sha256"]!==hash_file("sha256",$argv[2]))exit(1);' "$tmp/metadata.json" "$tmp/test.jpg"
echo 'PASS AUD-B-02 metadata stripped and SHA-256 verified'

# Explicitly migrated nested report and company fields must remain binary wrappers.
for endpoint in reports line-visits company-request/upload company-document/analyze company-document/validate; do
  case "$endpoint" in
    reports) payload='{"attachments":[{"data":{"__khatyar_upload_ref":"kh_jpeg_0"}}]}' ;;
    line-visits) payload='{"photo_data":{"__khatyar_upload_ref":"kh_jpeg_0"}}' ;;
    *) payload='{"file_base64":{"__khatyar_upload_ref":"kh_jpeg_0"}}' ;;
  esac
  curl --fail --silent --show-error -F "payload_json=$payload" -F "kh_jpeg_0=@$tmp/test.jpg;type=image/jpeg" "http://127.0.0.1:18764/api/$endpoint" >"$tmp/migrated.json"
  php -r '$x=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);if(!$x["binary"]||$x["legacy"]||!$x["same_bytes"])exit(1);' "$tmp/migrated.json"
  echo "PASS AUD-C-01 binary handler field $endpoint"
done

'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('.github/workflows/deploy-php.yml','utf8');
assert.match(src,/php -l lib\/LineImageCompressor\.php/,'deployed compressor must pass PHP lint');
assert.match(src,/for rel in [^\n]*lib\/LineImageCompressor\.php/,'reconciliation must include compressor regardless of diff window');
for(const target of ['lib/school_service_routes_extra.php','app/.user.ini','app/api/personnel-vehicle-asset-photo.php','app/api/personnel-vehicle-asset-upload.php','app/api/personnel-vehicle-assets.php','app/api/station-image.php']){
  assert.ok(src.split('for rel in ').some(part=>part.split('; do')[0]?.includes(target)),`mandatory production reconciliation missing: ${target}`);
}
assert.match(src,/\[ -f deploy-payload\/lib\/LineImageCompressor\.php \]/,'protected installer must be triggered by compressor-only changes');
assert.match(src,/'LineImageCompressor\.php' => 'LineImageCompressor\.php'/,'installer must atomically checksum and publish canonical compressor');
assert.match(src,/for name in Media\.php FormAnswerMedia\.php LineImageCompressor\.php/,'FTP staging must include protected compressor bytes before installer');
assert.ok(src.includes(String.raw`\$dstSha = hash_file('sha256', \$dst)`),'installer verifies canonical protected file');
assert.match(src,/opcache_invalidate/,'host must invalidate prior PHP compiled bytecode');
console.log('PASS deploy image compressor: forced reconciliation, protected installer, hash and opcache invalidation');

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/api.js'),'utf8');
assert.match(source,/TRUSTED_API_ORIGINS=\['https:\/\/app\.yousefipour\.ir'/,'canonical server origin must be trusted for private media');
assert.match(source,/const firstParty=isTrustedApiUrl\(uri\)/,'imageSource must classify canonical API URLs as first-party');
assert.match(source,/if\(!isTrustedApiUrl\(source\?\.uri\)\)return null/,'image 401 renewal must accept canonical API URLs');
console.log('PASS canonical server origin: private media auth headers and token renewal are supported.');

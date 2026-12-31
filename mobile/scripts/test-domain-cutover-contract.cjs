'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const migration=fs.readFileSync(path.join(root,'.github/workflows/migrate-khatyar-domain.yml'),'utf8');
const config=fs.readFileSync(path.join(root,'mobile/src/config.js'),'utf8');
const api=fs.readFileSync(path.join(root,'mobile/src/api.js'),'utf8');
const legacyApi=fs.readFileSync(path.join(root,'web/mobile/src/api.js'),'utf8');
const version=fs.readFileSync(path.join(root,'mobile/app.config.js'),'utf8');
const updater=fs.readFileSync(path.join(root,'mobile/src/update.js'),'utf8');
const nativeUpdater=fs.readFileSync(path.join(root,'mobile/plugins/khatyar-updater-native/KhatyarUpdaterModule.java'),'utf8');
const station=fs.readFileSync(path.join(root,'mobile/src/screens/StationCaptureScreenV2.js'),'utf8');
const legacyUpdater=fs.readFileSync(path.join(root,'web/mobile/src/update.js'),'utf8');
const legacyUpdaterFlow=fs.readFileSync(path.join(root,'web/mobile/src/updater.js'),'utf8');
const legacyEnv=fs.readFileSync(path.join(root,'web/mobile/.env.example'),'utf8');
const legacyRuntimeEnv=fs.readFileSync(path.join(root,'web/mobile/.env'),'utf8');
const legacyReleaseEnv=fs.readFileSync(path.join(root,'web/mobile/.env.release.example'),'utf8');
const legacyPackage=JSON.parse(fs.readFileSync(path.join(root,'web/mobile/package.json'),'utf8'));
const runtimeRoots=['mobile/src','mobile/plugins','web/mobile/src','php/app','php/lib','web/php','backend/src','services/radio-ws'];
const legacyHostAllowlist=new Set(['mobile/src/api.js','mobile/src/update.js','web/mobile/src/api.js','web/mobile/src/update.js','mobile/plugins/khatyar-updater-native/KhatyarUpdaterModule.java']);
function walkRuntime(dir){
  return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(entry=>{
    const rel=path.posix.join(dir,entry.name);
    return entry.isDirectory()?walkRuntime(rel):/\.(?:js|jsx|ts|tsx|java|xml|json|php|sh)$/i.test(entry.name)?[rel]:[];
  });
}
const retiredRuntimeHits=[];
const retiredRuntimePattern=/(?:[a-z0-9-]+\.)?yousefipour\.ir|94\.184\.25\.243|(?:app|admin|www)\.khat-yar\.ir/gi;
for(const dir of runtimeRoots){
  for(const file of walkRuntime(dir)){
    if(legacyHostAllowlist.has(file))continue;
    const source=fs.readFileSync(path.join(root,file),'utf8');
    const matches=[...source.matchAll(retiredRuntimePattern)].map(m=>m[0]);
    if(matches.length)retiredRuntimeHits.push(file+': '+[...new Set(matches)].join(', '));
  }
}
assert.deepEqual(retiredRuntimeHits,[],'Retired host references remain in runtime source: '+retiredRuntimeHits.join('; '));

const legacyConfig=fs.readFileSync(path.join(root,'web/mobile/src/config.js'),'utf8');
const legacyBuild=fs.readFileSync(path.join(root,'web/mobile/app.config.js'),'utf8');
const radioDeploy=fs.readFileSync(path.join(root,'services/radio-ws/deploy.sh'),'utf8');
const vpsDeploy=fs.readFileSync(path.join(root,'.github/workflows/deploy-vps.yml'),'utf8');
const phpEntry=fs.readFileSync(path.join(root,'php/app/index.php'),'utf8');
const phpConfig=fs.readFileSync(path.join(root,'php/config.php'),'utf8');
const legacyPhpConfig=fs.readFileSync(path.join(root,'web/php/config.php'),'utf8');
assert.match(config,/BUILD_DEFAULT\s*=\s*extra\.defaultApiBase\s*\|\|\s*['"]https:\/\/khat-yar\.ir\/api['"]/);
assert.match(version,/defaultApiBase:'https:\/\/khat-yar\.ir\/api'/);
assert.match(updater,/new Set\(\['khat-yar\.ir'\]\)/,'JS updater must trust only the canonical HTTPS domain');
assert.match(nativeUpdater,/TRUSTED_UPDATE_HOSTS = \{\s*"khat-yar\.ir"\s*\}/,'native installer must trust only the canonical HTTPS domain');
assert.doesNotMatch(config,/yousefipour\.ir|94\.184\.25\.243/,'active API client must not use retired hosts');
assert.match(api,/function canonicalizeServerUrl/);
assert.match(api,/url\.hostname = 'khat-yar\.ir'/);
assert.match(api,/canonicalizeServerUrl\(val\.indexOf\('\/api\/'\)===0\?base\+val:val\)/);
assert.match(legacyApi,/function canonicalizeServerUrl/);
assert.match(legacyApi,/url\.hostname = 'khat-yar\.ir'/);
assert.match(legacyApi,/canonicalizeServerUrl\(val\.indexOf\('\/api\/'\) === 0 \? base \+ val : val\)/);
assert.match(legacyConfig,/BUILD_DEFAULT = extra\.defaultApiBase \|\| 'https:\/\/khat-yar\.ir\/api'/);
assert.doesNotMatch(legacyConfig,/yousefipour\.ir|94\.184\.25\.243/,'legacy mobile API client must not use retired hosts');
assert.match(legacyBuild,/defaultApiBase: 'https:\/\/khat-yar\.ir\/api'/);
assert.match(legacyUpdater,/export function validateUpdateUrl/);
assert.match(legacyUpdater,/host\.endsWith\('\.yousefipour\.ir'\)/);
assert.match(legacyUpdater,/const ipLiteral =/);
assert.match(legacyUpdaterFlow,/validateUpdateUrl\(rawApkUrl, info\?\.apk_sha256/);
assert.match(legacyEnv,/API_BASE=https:\/\/khat-yar\.ir\/api/);
assert.match(legacyReleaseEnv,/API_BASE=https:\/\/khat-yar\.ir\/api/);
assert.match(legacyRuntimeEnv,/API_BASE=https:\/\/khat-yar\.ir\/api/);
assert.match(legacyRuntimeEnv,/MYKET_STORE_PASSWORD=\n/,'tracked runtime env must not contain a signing password');
assert.match(legacyRuntimeEnv,/MYKET_KEY_PASSWORD=\n/,'tracked runtime env must not contain a signing key password');
assert.equal(legacyPackage.version,'3.0.4');
assert.match(radioDeploy,/CERT_DIR=\/etc\/letsencrypt\/live\/khat-yar\.ir/);
assert.match(radioDeploy,/openssl x509 .* -checkhost khat-yar\.ir/);
assert.match(radioDeploy,/KHATYAR_RADIO_TLS_CERT=\/etc\/letsencrypt\/live\/khat-yar\.ir\/fullchain\.pem/);
assert.match(vpsDeploy,/https:\/\/khat-yar\.ir:9443\/healthz/);
assert.doesNotMatch(vpsDeploy,/https:\/\/94\.184\.25\.243:9443/);
assert.match(phpEntry,/\$CONFIG\['public_url'\] = 'https:\/\/khat-yar\.ir'/);
assert.match(phpConfig,/'public_url' => 'https:\/\/khat-yar\.ir'/);
assert.match(legacyPhpConfig,/'public_url' => 'https:\/\/khat-yar\.ir'/);
assert.match(station,/mediaUrl\(x\.location_photo_path\)/,'station media must resolve against the selected API server');
assert.doesNotMatch(station,/app\.yousefipour\.ir/,'active station media must not redirect to the retired host');
const packageVersion=JSON.parse(fs.readFileSync(path.join(root,'mobile/package.json'),'utf8')).version;
assert.ok(version.includes("const APP_VERSION = '"+packageVersion+"'"), 'Android release version must match package.json');
assert.match(migration,/Verify canonical source configuration/);
assert.match(migration,/--resolve "khat-yar.ir:443:94\.184\.25\.243"/);
assert.match(migration,/--resolve "khat-yar.ir:9443:94\.184\.25\.243"/);
assert.match(migration,/site_version.*3\.0\.4/);
assert.match(migration,/gh release download v3\.0\.4/);
assert.doesNotMatch(migration,/FTP_HOST|app\.yousefipour\.ir|yousefipour\.ir/,'verification workflow must not deploy to or contact the retired host');
console.log('PASS canonical host, TLS, WSS, PHP, updater, and 3.0.4 release contracts');

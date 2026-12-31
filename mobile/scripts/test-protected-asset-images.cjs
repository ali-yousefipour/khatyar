const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');const api=read('src/api.js');const a=api.indexOf('function canonicalizeServerUrl('),b=api.indexOf('async function queueMultipart',a);
const image=new Function('apiBase','accessToken',api.slice(a,b).replace(/^export /gm,'')+';return imageSource;')(()=> 'https://test.invalid/api','fixture-token');
for(const url of ['/api/personnel-vehicle-asset-photo.php?asset_id=1','/api/station-image.php?sign_id=2']){const source=image(url);assert.equal(source.uri,'https://test.invalid'+url);assert.equal(source.headers.Authorization,'Bearer fixture-token');}
assert.match(read('src/screens/PersonnelVehicleChecklistScreen.js'),/HistoricalMediaImage uri=\{p\.data_uri\}/);assert.match(read('src/screens/StationCaptureV5Screen.js'),/x\.displaySrc\|\|imageSource\(x\.photo_path\)/);assert.equal(image('data:image/jpeg;base64,abc').uri,'data:image/jpeg;base64,abc');
for(const old of ['https://app.yousefipour.ir/api/media?asset_id=1','https://94.184.25.243/api/media?asset_id=1']){
  const normalized=image(old);assert.equal(normalized.uri,'https://khat-yar.ir/api/media?asset_id=1');assert.equal(normalized.headers.Authorization,'Bearer fixture-token');
}console.log('PASS protected image URL/header wiring and local images');

assert.match(read("src/screens/MyStationsScreen.js"),/station-image\.php\?station_id=/);
assert.doesNotMatch(read("src/screens/MyStationsScreen.js"),/uri=\{x\.location_photo_path\}/);

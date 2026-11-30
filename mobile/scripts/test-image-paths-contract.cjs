const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const image=read('mobile/src/photoUpload.js');
const api=read('mobile/src/api.js');
const capture=read('mobile/src/img.js');
assert.match(capture,/prepareJpegUpload\(uri,'image\/jpeg'/);
assert.doesNotMatch(capture,/return attempts\[|\|\| uri/,'Never return original uncompressed image');
assert.match(read('php/app/api/report-bot-notify.php'),/\$b=Http::body\(false\)/,'Report bot must decode binary multipart envelope');
assert.match(read('mobile/src/screens/CompanyRequestsScreen.js'),/compressToDataUri\(out.uri,\{document:true\}\)/,'Cropped documents must use same strict policy');
const http=read('php/lib/Http.php');
const routes=read('php/lib/routes.php');
for(const key of ['image_quality','image_max_width','image_max_height','image_max_bytes'])
  assert.ok(image.includes(key),'Android JPEG settings missing: '+key);
assert.match(image,/SaveFormat\.JPEG/);
assert.match(image,/\.jpg'/);
assert.match(api,/sendPresenceJpegMultipart\(/);
assert.match(api,/sendImagePayloadMultipart\(/);
assert.match(api,/prepareJpegUpload\(fileUri,mimeType,fileName,opts\)/);
assert.match(http,/multipart\/form-data/);
assert.match(http,/__khatyar_upload_ref/);
assert.match(routes,/saveValidatedJpegUpload/);
for(const key of ['image_quality','image_max_width','image_max_height'])
  assert.ok(routes.includes(key),'PHP image setting not exposed: '+key);
for(const p of [
  'mobile/src/CovertSelfie.js',
  'mobile/src/screens/StationCaptureV5Screen.js',
  'mobile/src/screens/StationCaptureV4Screen.js',
  'mobile/src/screens/StationCaptureScreenV2.js',
  'mobile/src/components/LineLocationCapture.js',
  'mobile/src/screens/FormsScreen.js',
  'mobile/src/screens/DriverScreen.js',
  'mobile/src/PersonalPhotoCapture.js',
  'mobile/src/VehiclesPhotoCapture.js',
  'mobile/src/screens/ChecklistScreen.js',
  'mobile/src/screens/NoticeScreen.js',
  'mobile/src/screens/OfficialPresenceScreen.js',
  'mobile/src/screens/ReportsScreen.js',
  'mobile/src/screens/RequestsScreen.js',
  'mobile/src/screens/SchoolServiceScreen.js',
  'mobile/src/screens/LineVisitProgramScreen.js'
]) assert.match(read(p),/compressToDataUri/,'JPG producer missing: '+p);
assert.match(read('mobile/src/CovertSelfie.js'),/base64:false/);
assert.match(read('mobile/src/screens/FormsScreen.js'),/data:image\/jpeg;base64/);
assert.match(read('mobile/src/screens/ReportsScreen.js'),/mime_type: 'image\/jpeg'/);
assert.match(read('mobile/src/screens/NoticeScreen.js'),/attachment_name:[\s\S]*?\.jpg'/);
const assets=read('mobile/src/screens/PersonnelVehicleAssetScreen.js');
assert.match(assets,/uploadFile\('\/personnel-vehicle-asset-upload\.php'/);
assert.doesNotMatch(assets,/compressToFile\(sourceUri/,'Vehicle image upload must not recompress twice');
console.log('PASS Android image producers: configured JPG conversion, multipart APIs, forms, visits, photos and assets');

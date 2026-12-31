const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {spawnSync}=require('node:child_process');
const syntax=spawnSync(process.execPath,['--input-type=module','--check'],{input:read('src/mapCache.js'),encoding:'utf8'});
assert.equal(syntax.status,0,syntax.stderr);
const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const digest=bytes=>crypto.createHash('md5').update(bytes).digest('hex');
const png=tag=>Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.from(tag)]);
let now=1700000000000,owner={id:7},reply={status:200,body:png('a'),headers:{'Content-Type':'image/png',ETag:'"a"','Cache-Control':'max-age=600'}};
const files=new Map(),storage=new Map(),downloads=[];
const DateMock={now:()=>now,parse:Date.parse};
const AsyncStorage={getItem:async k=>storage.get(k)??null,setItem:async(k,v)=>storage.set(k,v),getAllKeys:async()=>[...storage.keys()],multiRemove:async keys=>keys.forEach(k=>storage.delete(k)),removeItem:async k=>storage.delete(k)};
const FileSystem={
 cacheDirectory:'file:///cache/',documentDirectory:'file:///docs/',EncodingType:{Base64:'base64'},
 getInfoAsync:async uri=>({exists:files.has(uri),size:files.get(uri)?.length||0,md5:files.has(uri)?digest(files.get(uri)):null}),
 makeDirectoryAsync:async()=>{},
 readAsStringAsync:async uri=>{if(!files.has(uri))throw Error('missing');return files.get(uri).toString('base64');},
 deleteAsync:async uri=>{files.delete(uri);for(const key of files.keys())if(key.startsWith(uri+'/')||uri.endsWith('/')&&key.startsWith(uri))files.delete(key);},
 moveAsync:async({from,to})=>{if(!files.has(from))throw Error('missing');files.set(to,files.get(from));files.delete(from);},
 downloadAsync:async(uri,tmp,options)=>{downloads.push({uri,options});if(reply.error)throw Error('network');const bytes=reply.body||Buffer.alloc(0);files.set(tmp,bytes);return{status:reply.status,headers:reply.headers||{},md5:digest(bytes)};}
};
const ctx={FileSystem,AsyncStorage,Date:DateMock,Math,Promise,readVerifiedUser:async()=>owner};
vm.createContext(ctx);
vm.runInContext(strip(read('src/mediaCache.js'))+'\nthis.media={resolvePersistentImage,clearPrivateImageCache,isPersistentImageSource};',ctx);
const token=id=>'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';
 const vpsPortrait={uri:'https://94.184.25.243/api/media?path=uploads%2Fdriver-profiles%2F0011223344.jpg&v=1',headers:src().headers};
 assert.ok(ctx.media.isPersistentImageSource(vpsPortrait),'VPS media host must use the same authenticated private cache');
 assert.equal(ctx.media.isPersistentImageSource({...vpsPortrait,uri:'https://94.184.25.243.attacker.invalid/api/media?path=uploads%2Fa.jpg'}),false,'lookalike hosts must never enter the private cache');
const src=(version='1',id=7)=>({uri:'https://khat-yar.ir/api/media?path=uploads%2Fdriver-profiles%2F0012345678.jpg&v='+version,headers:{Authorization:'Bearer '+token(id)}});
(async()=>{
 const first=await ctx.media.resolvePersistentImage(src());
 assert.ok(first?.uri.startsWith('file:///cache/kh-viewed-media-v1/7/'));assert.equal(downloads.length,1);
 const local=[];assert.equal((await ctx.media.resolvePersistentImage(src(),x=>local.push(x.uri))).uri,first.uri);
 assert.deepEqual(local,[first.uri]);assert.equal(downloads.length,1,'fresh same image never downloads again');
 now+=300001;reply={status:304,headers:{ETag:'"a"'}};
 assert.equal((await ctx.media.resolvePersistentImage(src())).uri,first.uri);
 assert.equal(downloads.at(-1).options.headers['If-None-Match'],'"a"');
 assert.ok(files.has(first.uri),'304 must preserve original bytes');
 reply={status:200,body:png('a'),headers:{'Content-Type':'image/png',ETag:'"a"'}};
 assert.equal((await ctx.media.resolvePersistentImage(src('2'))).uri,first.uri,'identical content must not replace cached file');
 reply={status:200,body:png('b'),headers:{'Content-Type':'image/png',ETag:'"b"'}};
 const next=await ctx.media.resolvePersistentImage(src('3'));
 assert.notEqual(next.uri,first.uri);assert.ok(!files.has(first.uri));assert.ok(files.has(next.uri));
 now+=300001;reply={error:true};assert.equal((await ctx.media.resolvePersistentImage(src('3'))).uri,next.uri,'offline keeps last valid image');
 const count=downloads.length;
 assert.equal(await ctx.media.resolvePersistentImage(src('3',8)),null,'token cannot access another owner cache');
 assert.equal(downloads.length,count);
 assert.equal(ctx.media.isPersistentImageSource({uri:'https://other.invalid/api/media?path=uploads/a.jpg',headers:src().headers}),false);
 reply={status:404};assert.equal(await ctx.media.resolvePersistentImage(src('3')),null);assert.ok(!files.has(next.uri),'removed media invalidates local bytes');
 reply={status:200,body:png('c'),headers:{'Content-Type':'image/png',ETag:'"c"'}};
 const before=downloads.length;const results=await Promise.all([ctx.media.resolvePersistentImage(src('4')),ctx.media.resolvePersistentImage(src('4'))]);
 assert.equal(results[0].uri,results[1].uri);assert.equal(downloads.length,before+1,'parallel views coalesce downloads');
 await ctx.media.clearPrivateImageCache();assert.ok(!files.has(results[0].uri));assert.ok(![...storage.keys()].some(k=>k.startsWith('kh_viewed_media_v1:')));
 // Protected endpoints share account isolation and revalidate permission on every view.
 const station={uri:'https://khat-yar.ir/api/station-image.php?station_id=12&v=1',headers:src().headers};
 const vehicle={uri:'https://khat-yar.ir/api/personnel-vehicle-asset-photo.php?asset_id=12&photo_key=car_front&v=1',headers:src().headers};
 assert.ok(ctx.media.isPersistentImageSource(station));assert.ok(ctx.media.isPersistentImageSource(vehicle));
 assert.equal(ctx.media.isPersistentImageSource({...station,uri:station.uri+'&access_token=secret'}),false);
 assert.equal(ctx.media.isPersistentImageSource({...station,uri:station.uri+'&sign_id=2'}),false);
 reply={status:200,body:png('station'),headers:{'Content-Type':'image/png',ETag:'"station"'}};
 const saved=await ctx.media.resolvePersistentImage(station);assert.ok(saved?.uri);
 let exposed=false;reply={status:403};assert.equal(await ctx.media.resolvePersistentImage(station,()=>{exposed=true;}),null);
 assert.equal(exposed,false,'revoked station bytes are never published before authorization');assert.ok(!files.has(saved.uri));
 reply={status:401};let renewals=0;const status=[];
 const recovered=await ctx.media.resolvePersistentImage(vehicle,()=>{}, {renewSource:async()=>{renewals++;reply={status:200,body:png('vehicle'),headers:{'Content-Type':'image/png',ETag:'"vehicle"'}};return vehicle;},onStatus:s=>status.push(s)});
 assert.ok(recovered?.uri);assert.equal(renewals,1);assert.deepEqual(status,[200]);
 reply={status:304};assert.equal((await ctx.media.resolvePersistentImage(vehicle)).uri,recovered.uri);
 reply={status:200,body:png('vehicle'),headers:{'Content-Type':'image/png',ETag:'"vehicle"'}};
 const retry=await ctx.media.resolvePersistentImage(vehicle,()=>{},{force:true});
 assert.notEqual(retry.uri,recovered.uri,'force retry replaces bytes even with identical checksum');assert.equal(downloads.at(-1).options.headers['If-None-Match'],undefined);
 reply={status:401};assert.equal(await ctx.media.resolvePersistentImage(vehicle,()=>{}, {renewSource:async()=>null}),null);
 assert.ok(!files.has(retry.uri));
 // Report originals and thumbnails use the same authenticated, renewing cache.
 const report={uri:'https://khat-yar.ir/api/media?path=uploads%2Freports%2F2026%2F12%2Fabc.jpg',headers:src().headers};
 const thumb={uri:'https://khat-yar.ir/api/media?path=uploads%2Freport_thumbs%2F2026%2F12%2Fabc_thumb.jpg',headers:src().headers};
 assert.ok(ctx.media.isPersistentImageSource(report));assert.ok(ctx.media.isPersistentImageSource(thumb));
 reply={status:401};let reportRenewals=0;
 const reportLocal=await ctx.media.resolvePersistentImage(report,()=>{},{renewSource:async()=>{reportRenewals++;reply={status:200,body:png('report'),headers:{'Content-Type':'image/png'}};return report;}});
 assert.ok(reportLocal?.uri);assert.equal(reportRenewals,1);
 reply={status:404};assert.equal(await ctx.media.resolvePersistentImage(thumb),null,'missing thumbnail must not poison original');
 assert.equal((await ctx.media.resolvePersistentImage(report)).uri,reportLocal.uri);
 assert.equal(await ctx.media.resolvePersistentImage({...report,headers:src('1',8).headers}),null,'report cache is account isolated');
 // A server capacity response stops queued image requests from amplifying the burst.
 now+=600001;reply={status:503,headers:{'Retry-After':'5'}};
 const pausedStart=downloads.length;
 assert.equal(await ctx.media.resolvePersistentImage(report,()=>{},{force:true}),null);
 assert.equal(await ctx.media.resolvePersistentImage(thumb),null);
 assert.equal(downloads.length,pausedStart+1,'media circuit prevents second download during server overload');
 now+=7000;reply={status:200,body:png('recovered'),headers:{'Content-Type':'image/png'}};
 assert.ok(await ctx.media.resolvePersistentImage(thumb),'media retries after cooldown');
 // Driver portraits retain offline bytes only while the account's line scope check is recent.
 const driverPortrait={uri:'https://khat-yar.ir/api/media?path=uploads%2Fdriver-profiles%2F0099999999.jpg&v=1',headers:src().headers};
 reply={status:200,body:png('driver-scope'),headers:{'Content-Type':'image/png',ETag:'"driver-scope"'}};
 const scopedPortrait=await ctx.media.resolvePersistentImage(driverPortrait);assert.ok(scopedPortrait?.uri);
 now+=25*60*60*1000;reply={error:true};let exposedStalePortrait=false;
 assert.equal(await ctx.media.resolvePersistentImage(driverPortrait,()=>{exposedStalePortrait=true;}),null,'portrait cache older than the 24-hour permission TTL is hidden offline');
 assert.equal(exposedStalePortrait,false);assert.ok(files.has(scopedPortrait.uri),'permission expiry does not destructively delete cached image bytes');
 // Map tiles are independently cached, even with no active account.
 const m={FileSystem,AsyncStorage,Date:DateMock,Math,Promise,setTimeout,clearTimeout};
 vm.createContext(m);vm.runInContext(strip(read('src/mapCache.js'))+'\nthis.tile=resolveVisibleOsmTile;',m);
 reply={status:200,body:png('map-a'),headers:{ETag:'"map-a"','Cache-Control':'max-age=600'}};
 const start=downloads.length;const tile=await m.tile(15,21804,12835);
 assert.ok(tile?.startsWith('data:image/png;base64,'));assert.equal(downloads.length,start+1);
 assert.equal(await m.tile(15,21804,12835),tile);assert.equal(downloads.length,start+1,'visible tile reused without HTTP');
 now+=600001;reply={status:304,headers:{'Cache-Control':'max-age=600'}};
 assert.equal(await m.tile(15,21804,12835),tile);assert.equal(downloads.at(-1).options.headers['If-None-Match'],'"map-a"');
 const off=downloads.length;assert.equal(await m.tile(15,21804,12835,{offline:true}),tile);assert.equal(downloads.length,off);
 now+=600001;reply={status:200,body:png('map-b'),headers:{ETag:'"map-b"','Cache-Control':'max-age=600'}};
 assert.notEqual(await m.tile(15,21804,12835),tile);
 assert.equal(await m.tile(15,-1,12835),null,'reject invalid tile coordinates');
 reply={status:200,body:png('no-store'),headers:{'Cache-Control':'no-store'}};
 await m.tile(15,21804,12836);assert.equal(await m.tile(15,21804,12836,{offline:true}),null,'no-store response not retained');
 const selfie=read('src/PersonalPhotoCapture.js'),vehicles=read('src/VehiclesPhotoCapture.js'),wizard=read('src/PresenceCheckWizard.js');
 assert.match(selfie,/compressToDataUri\(photo\.uri\)/);
 assert.match(selfie,/compressToDataUri\(preview\.uri\)/);
 assert.match(vehicles,/captureRef\(shotRef,[\s\S]*?compressToDataUri\(stamped,/);
 assert.match(wizard,/submitDurablePresence\(\{[\s\S]*?selfie,[\s\S]*?vehicles_photo:vehiclesUrl/);
 assert.match(read('src/img.js'),/prepareJpegUpload\(uri,'image\/jpeg'/);
 assert.match(read('src/cacheRetention.js'),/name===VIEWED_MEDIA_DIR/);
 assert.match(read('src/screens/CheckInScreen.js'),/resolveVisibleOsmTile\(z,x,y,/);
 assert.match(read('src/components/DriverPhotoAvatar.js'),/import Image from '\.\/CachedImage'/);
 const driverScreen=read('src/screens/DriverScreen.js');
 const portraitTags=[...driverScreen.matchAll(/<Image\b[^>]*(?:portraitImage\(\)|portraitDraft)[^>]*>/g)].map(match=>match[0]);
 assert.equal(portraitTags.length,4,'all driver portrait views are covered');
 assert.ok(portraitTags.every(tag=>/resizeMethod="resize"/.test(tag)),'avatar, preview, fullscreen and draft portraits downsample before decode');
 assert.match(read('src/components/CachedImage.js'),/<Image \{\.\.\.props\}/,'CachedImage forwards the resize method to React Native Image');
 console.log('PASS image revalidation, portrait downsampling, unchanged bytes, changed version, deletion, account isolation, parallel views, offline map, no-store, and presence compression wiring');
})().catch(error=>{console.error(error);process.exitCode=1;});

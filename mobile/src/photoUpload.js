import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import {Image} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

const numberInRange=(value,fallback,min,max)=>{
  if(value===null||value===undefined||value==='')return fallback;
  const valueNumber=Number(value);
  return Number.isFinite(valueNumber)?Math.max(min,Math.min(max,valueNumber)):fallback;
};
async function latestImageSettings(){
  // Both caches are populated by /my/app-config. Prefer the saved app
  // configuration when it is newer than the HTTP GET cache.
  const [apiCache,appCache]=await Promise.all([
    AsyncStorage.getItem('cache:/my/app-config').catch(()=>null),
    AsyncStorage.getItem('app_config_v1').catch(()=>null)
  ]);
  let api=null,app=null;
  try{api=JSON.parse(apiCache||'null');}catch{}
  try{app=JSON.parse(appCache||'null');}catch{}
  const apiData=api?.data||api;
  // getAppConfig(force) writes the most recently fetched authoritative
  // settings here. The independent GET cache can lag behind that refresh.
  return app&&typeof app==='object'?app:
    (apiData&&typeof apiData==='object'?apiData:{});
}
const dimensionsOf=uri=>new Promise((resolve,reject)=>
  Image.getSize(uri,(width,height)=>resolve({width,height}),reject));

// Centralized image upload rules for every screen (photos, proofs, reports,
// documents with an image mime type). PDFs and audio are never transcoded.
export async function prepareJpegUpload(uri,mime,name,options={}){
  const originalMime=String(mime||'').toLowerCase();
  const unspecifiedMime=!originalMime||originalMime==='application/octet-stream';
  const imageByName=/\.(?:jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(String(name||'').split('?')[0]);
  if(!uri||!(originalMime.startsWith('image/')||(unspecifiedMime&&imageByName)))
    return {uri,mime,name};
  const cfg=await latestImageSettings();
  const setting=options.imageCompression||cfg.image_compression||cfg;
  const quality=numberInRange(setting.image_quality??setting.quality??setting.jpeg_quality??options.jpegQuality,45,10,100)/100;
  const maxWidth=numberInRange(setting.image_max_width??setting.max_width??setting.maxWidth??options.maxWidth,1024,240,4096);
  const maxHeight=numberInRange(setting.image_max_height??setting.max_height??setting.maxHeight??options.maxHeight,1920,240,4096);
  const rawSize=setting.image_max_bytes??setting.max_bytes??options.maxBytes??0;
  // PHP validates individual uploaded images at 3 MB. A configured lower
  // byte ceiling takes precedence; the transport ceiling always applies.
  const maxBytes=numberInRange(rawSize,0,0,3*1024*1024)||3*1024*1024;
  const base=String(name||'image').replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_')||'image';
  const info=await dimensionsOf(uri);
  if(!(info.width>0&&info.height>0))throw new Error('ابعاد تصویر انتخاب‌شده معتبر نیست.');
  const initialScale=Math.min(1,maxWidth/info.width,maxHeight/info.height);
  const sizeOf=async path=>{
    const stat=await FileSystem.getInfoAsync(path).catch(()=>null);
    return Number(stat?.size||0);
  };
  // An already compressed JPEG from an existing camera flow can be reused
  // only if it meets all configured bounds, including the byte-size limit.
  if(options.alreadyCompressed&&originalMime==='image/jpeg'&&initialScale===1
    &&(await sizeOf(uri))>0&&(await sizeOf(uri))<=maxBytes)
      return {uri,mime:'image/jpeg',name:base+'.jpg'};
  let width=Math.max(1,Math.floor(info.width*initialScale));
  let height=Math.max(1,Math.floor(info.height*initialScale));
  let ratio=quality;
  let last=null;
  for(let attempt=0;attempt<5;attempt++){
    const resize=width<info.width||height<info.height?[{resize:{width,height}}]:[];
    const output=await ImageManipulator.manipulateAsync(uri,resize,{
      compress:ratio,format:ImageManipulator.SaveFormat.JPEG
    });
    const bytes=maxBytes?await sizeOf(output.uri):0;
    if(!maxBytes||(bytes>0&&bytes<=maxBytes)){
      if(last&&last!==uri&&last!==output.uri)
        await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});
      return {uri:output.uri,mime:'image/jpeg',name:base+'.jpg'};
    }
    if(last&&last!==uri&&last!==output.uri)
      await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});
    last=output.uri;
    ratio=Math.max(.15,ratio*.75);
    width=Math.max(1,Math.floor(width*.85));
    height=Math.max(1,Math.floor(height*.85));
  }
  if(last&&last!==uri)await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});
  throw new Error('تصویر با محدودیت حجم تعیین‌شده در تنظیمات سامانه سازگار نیست.');
}

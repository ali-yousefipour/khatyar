import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import {Image} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

const numberInRange=(value,fallback,min,max)=>{
  if(value===null||value===undefined||value==='')return fallback;
  const valueNumber=Number(value);
  return Number.isFinite(valueNumber)?Math.max(min,Math.min(max,valueNumber)):fallback;
};
const TRANSPORT_IMAGE_MAX_BYTES=120*1024;
let liveImageSettings=null;
export function setUploadImageSettings(cfg){
  liveImageSettings=cfg&&typeof cfg==='object'?cfg:null;
}
export function normalizeImageSettings(cfg={},options={}){
  const setting=cfg?.image_compression||cfg||{};
  const quality=numberInRange(setting.image_quality??setting.quality??setting.jpeg_quality,45,10,100);
  const width=numberInRange(setting.image_max_width??setting.max_width??setting.maxWidth,1024,240,4096);
  const height=numberInRange(setting.image_max_height??setting.max_height??setting.maxHeight,1920,240,4096);
  // image_max_bytes is always bytes, including small values. Only explicit
  // legacy KB settings are multiplied; zero means the strict JPEG ceiling.
  const raw=setting.image_max_bytes??setting.max_bytes??setting.image_max_size??setting.max_image_bytes??setting.max_image_size??(setting.image_max_kb==null?0:Number(setting.image_max_kb)*1024);
  const maxBytes=numberInRange(raw,0,0,TRANSPORT_IMAGE_MAX_BYTES)||TRANSPORT_IMAGE_MAX_BYTES;
  const requestedQuality=options.jpegQuality??options.quality;
  const q=Number(requestedQuality);
  return {
    quality:Math.min(quality,numberInRange(q>0&&q<=1?q*100:requestedQuality,quality,10,100)),
    maxWidth:Math.min(width,numberInRange(options.maxWidth,width,240,4096)),
    maxHeight:Math.min(height,numberInRange(options.maxHeight,height,240,4096)),
    maxBytes:Math.min(maxBytes,numberInRange(options.maxBytes,maxBytes,0,TRANSPORT_IMAGE_MAX_BYTES)||maxBytes)
  };
}
async function latestImageSettings(){
  // A fresh bootstrap/config response must override old disk snapshots.
  if(liveImageSettings)return liveImageSettings;
  const [apiCache,appCache]=await Promise.all([
    AsyncStorage.getItem('cache:/my/app-config').catch(()=>null),
    AsyncStorage.getItem('app_config_v1').catch(()=>null)
  ]);
  let api=null,app=null;
  try{api=JSON.parse(apiCache||'null');}catch{}
  try{app=JSON.parse(appCache||'null');}catch{}
  const apiData=api?.data||api;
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
  const started=Date.now();
  const cfg=await latestImageSettings();
  const policy=normalizeImageSettings(cfg,options);
  const quality=policy.quality/100,maxWidth=policy.maxWidth,maxHeight=policy.maxHeight,maxBytes=policy.maxBytes;
  // A proxy readability floor, not OCR certification. Never exceed site caps.
  const minRatio=options.document===true ? 0.45 : 0.1;
  if(quality<minRatio)throw new Error('کیفیت تنظیم‌شده برای خوانایی مدارک کافی نیست.');
  const base=String(name||'image').replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_')||'image';
  // Native camera metadata avoids a second asynchronous image decode on devices
  // where Image.getSize may hang for a recently captured content/file URI.
  const sw=Number(options.sourceWidth),sh=Number(options.sourceHeight);
  const info=Number.isFinite(sw)&&Number.isFinite(sh)&&sw>0&&sh>0?{width:sw,height:sh}:await dimensionsOf(uri);
  if(!(info.width>0&&info.height>0))throw new Error('ابعاد تصویر انتخاب‌شده معتبر نیست.');
  const initialScale=Math.min(1,maxWidth/info.width,maxHeight/info.height);
  if(options.document===true&&Math.max(info.width,info.height)*initialScale<800)throw new Error('ابعاد تنظیم‌شده برای خوانایی مدارک کافی نیست.');
  const sizeOf=async path=>{
    const stat=await FileSystem.getInfoAsync(path).catch(()=>null);
    return Number(stat?.size||0);
  };
  const originalBytes=await sizeOf(uri);
  // An already compressed JPEG from an existing camera flow can be reused
  // only if it meets all configured bounds, including the byte-size limit.
  if(options.alreadyCompressed&&originalMime==='image/jpeg'&&initialScale===1
    &&originalBytes>0&&originalBytes<=maxBytes){
      console.info('[kh_image_prepare]',{original_bytes:originalBytes,compressed_bytes:originalBytes,compression_ms:Date.now()-started,reused:true});
      return {uri,mime:'image/jpeg',name:base+'.jpg'};
    }
  let width=Math.max(1,Math.floor(info.width*initialScale));
  let height=Math.max(1,Math.floor(info.height*initialScale));
  let ratio=quality;
  let last=null,processingFailures=0;
  try{
  for(let attempt=0;attempt<5;attempt++){
    if(options.document===true&&Math.max(width,height)<800)break;
    const resize=width<info.width||height<info.height?[{resize:{width,height}}]:[];
    let output;
    try{
      output=await ImageManipulator.manipulateAsync(uri,resize,{
        compress:ratio,format:ImageManipulator.SaveFormat.JPEG
      });
      if(!output?.uri)throw new Error('empty_jpeg');
    }catch(error){
      if(++processingFailures>=2)throw error;
      const safeScale=Math.min(1,800/info.width,maxHeight/info.height,initialScale);
      width=Math.min(width,Math.max(1,Math.floor(info.width*safeScale)));
      height=Math.min(height,Math.max(1,Math.floor(info.height*safeScale)));
      ratio=Math.max(minRatio,Math.min(ratio,.5));
      continue;
    }
    const bytes=maxBytes?await sizeOf(output.uri):0;
    if(!maxBytes||(bytes>0&&bytes<=maxBytes)){
      if(last&&last!==uri&&last!==output.uri)
        await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});
      last=null;
      console.info('[kh_image_prepare]',{original_bytes:originalBytes,compressed_bytes:bytes,compression_ms:Date.now()-started,reused:false});
      return {uri:output.uri,mime:'image/jpeg',name:base+'.jpg'};
    }
    if(last&&last!==uri&&last!==output.uri)
      await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});
    last=output.uri;
    ratio=Math.max(minRatio,ratio*.75);
    width=Math.max(1,Math.floor(width*.85));
    height=Math.max(1,Math.floor(height*.85));
  }
  throw new Error('تصویر با محدودیت حجم تعیین‌شده در تنظیمات سامانه سازگار نیست.');
  }finally{if(last&&last!==uri)await FileSystem.deleteAsync(last,{idempotent:true}).catch(()=>{});}
}

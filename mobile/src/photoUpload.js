import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

// Read existing backend-provided app settings. Never turn unsupported files
// (PDF, audio, etc.) into JPEG.
export async function prepareJpegUpload(uri,mime,name,options={}){
  const originalMime=String(mime||'').toLowerCase();
  if(!uri||!originalMime.startsWith('image/'))return {uri,mime,name};
  let cfg={};
  try{
    const stored=JSON.parse((await AsyncStorage.getItem('cache:/my/app-config'))
      ||(await AsyncStorage.getItem('app_config_v1'))||'null');
    cfg=stored?.data||stored||{};
  }catch{}
  const setting=options.imageCompression||cfg.image_compression||cfg;
  const numeric=(value,fallback,min,max)=>{
    const n=Number(value);
    return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  };
  const quality=numeric(setting.image_quality??setting.quality??setting.jpeg_quality??options.jpegQuality,45,20,100)/100;
  const width=numeric(setting.image_max_width??setting.max_width??setting.maxWidth??options.maxWidth,1024,240,4096);
  const height=numeric(setting.image_max_height??setting.max_height??setting.maxHeight??options.maxHeight,1920,240,4096);
  // Fit both configured dimensions without upscaling or repeated transcoding.
  const dimensions=await new Promise(resolve=>Image.getSize(uri,(w,h)=>resolve({w,h}),()=>resolve(null)));
  const scale=dimensions?.w>0&&dimensions?.h>0
    ?Math.min(1,width/dimensions.w,height/dimensions.h):1;
  const resize=scale<1?[{resize:{width:Math.max(1,Math.floor(dimensions.w*scale)),height:Math.max(1,Math.floor(dimensions.h*scale))}}]:[];
  const base=String(name||'image').replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_');
  // compressToDataUri() has already used the backend's JPEG settings.
  // Skip an expensive second native transcode on queued/legacy data URIs.
  if(options.alreadyCompressed && originalMime==='image/jpeg' && resize.length===0)
    return {uri,mime:'image/jpeg',name:base+'.jpg'};
  const prepared=await ImageManipulator.manipulateAsync(uri,resize,{compress:quality,format:ImageManipulator.SaveFormat.JPEG});
  return {uri:prepared.uri,mime:'image/jpeg',name:base+'.jpg'};
}

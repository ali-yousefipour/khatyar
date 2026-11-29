import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImageManipulator from 'expo-image-manipulator';

// Read existing backend-provided app settings. Never turn unsupported files
// (PDF, audio, etc.) into JPEG.
export async function prepareJpegUpload(uri,mime,name,options={}){
  const originalMime=String(mime||'').toLowerCase();
  if(!uri||!originalMime.startsWith('image/'))return {uri,mime,name};
  let cfg={};
  try{
    const stored=JSON.parse(await AsyncStorage.getItem('cache:/my/app-config')||'null');
    cfg=stored?.data?.image_compression||stored?.data?.image_upload||stored?.data?.photo_compression||{};
  }catch{}
  const setting=options.imageCompression||cfg;
  const numeric=(value,fallback,min,max)=>{
    const n=Number(value);
    return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  };
  const quality=numeric(setting.quality??setting.jpeg_quality??options.jpegQuality,75,20,100)/100;
  const width=numeric(setting.max_width??setting.maxWidth??options.maxWidth,1600,320,4096);
  // First read image dimensions via the native manipulator; do not upscale.
  const probe=await ImageManipulator.manipulateAsync(uri,[],{compress:1,format:ImageManipulator.SaveFormat.JPEG});
  const resize=Number(probe.width)>width?[{resize:{width}}]:[];
  const prepared=await ImageManipulator.manipulateAsync(uri,resize,{compress:quality,format:ImageManipulator.SaveFormat.JPEG});
  const base=String(name||'image').replace(/\\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_');
  return {uri:prepared.uri,mime:'image/jpeg',name:base+'.jpg'};
}

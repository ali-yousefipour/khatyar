import * as FileSystem from 'expo-file-system/legacy';
import {prepareJpegUpload,normalizeImageSettings,setUploadImageSettings} from './photoUpload';

// All camera/gallery flows use the same policy as the transport. Keep the
// synchronous view for crop/preview callers, not a second compression engine.
let IMG_CFG=normalizeImageSettings();
export function setImageConfig(cfg){
  setUploadImageSettings(cfg);
  IMG_CFG=normalizeImageSettings(cfg);
}
export function getImageConfig(){return {...IMG_CFG};}

function bounds({maxW,maxH,quality,maxBytes,document=false,sourceWidth,sourceHeight}={}){
  return {maxWidth:maxW,maxHeight:maxH,jpegQuality:quality,maxBytes,document,sourceWidth,sourceHeight};
}

// Existing screen state expects a data URI. Encode only the already compressed
// JPG; api.js sends it as binary multipart, not a base64 HTTP payload.
export async function compressToDataUri(uri,options={}){
  let jpg;
  try{
    jpg=await prepareJpegUpload(uri,'image/jpeg','photo.jpg',bounds(options));
    if(!jpg?.uri||jpg.mime!=='image/jpeg')return null;
    const base64=await FileSystem.readAsStringAsync(jpg.uri,{encoding:FileSystem.EncodingType.Base64});
    return base64?'data:image/jpeg;base64,'+base64:null;
  }catch(_){return null;}
  finally{
    if(jpg?.uri&&jpg.uri!==uri)await FileSystem.deleteAsync(jpg.uri,{idempotent:true}).catch(()=>{});
  }
}
export async function compressToFile(uri,options={}){
  const jpg=await prepareJpegUpload(uri,'image/jpeg','photo.jpg',bounds(options));
  if(!jpg?.uri||jpg.mime!=='image/jpeg')throw new Error('فشرده‌سازی تصویر ممکن نشد.');
  return jpg.uri;
}

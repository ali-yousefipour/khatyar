import React,{forwardRef,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Image} from 'react-native';
import {renewImageSource} from '../api';
import {imageCacheEpoch,subscribeImageCacheInvalidation,isPersistentImageSource,resolvePersistentImage} from '../mediaCache';

// Keep the ordinary React Native Image interface for bundled assets, new
// camera captures, data URIs, and external media. Only authenticated
// first-party downloaded pictures enter the durable, account-scoped cache.
const CachedImage=forwardRef(function CachedImage({source,onError,forceMediaReload=false,...props},ref){
  const epoch=useSyncExternalStore(subscribeImageCacheInvalidation,imageCacheEpoch,imageCacheEpoch);
  const [resolved,setResolved]=useState(null);
  const errorRef=useRef(onError);errorRef.current=onError;
  const eligible=isPersistentImageSource(source);
  const uri=source?.uri,auth=source?.headers?.Authorization||source?.headers?.authorization||'',access=source?.headers?.['X-Access-Token']||source?.headers?.['x-access-token']||'';
  const identity=eligible?epoch+':'+uri+':'+auth+':'+access:null;
  useEffect(()=>{
    if(!eligible)return;
    let alive=true;
    const publish=value=>{
      if(!alive||epoch!==imageCacheEpoch())return;
      setResolved({identity,value});
    };
    let status=0;
    resolvePersistentImage(source,publish,{renewSource:renewImageSource,force:forceMediaReload,onStatus:value=>{status=value;}}).then(value=>{
      if(!alive||epoch!==imageCacheEpoch())return;
      publish(value);
      if(!value)errorRef.current?.({nativeEvent:{error:'Image unavailable',status}});
    }).catch(()=>{
      if(!alive||epoch!==imageCacheEpoch())return;
      publish(null);errorRef.current?.({nativeEvent:{error:'Image unavailable'}});
    });
    return()=>{alive=false;};
  },[identity,eligible,forceMediaReload]);
  const display=eligible?(resolved?.identity===identity?resolved.value:undefined):source;
  // While the authenticated download is pending, an empty native source is
  // not a failed image. Only the resolver reports a terminal HTTP failure.
  return <Image {...props} ref={ref} source={display||undefined} onError={eligible&&!display?undefined:onError}/>;
});
// Preserve React Native static helpers used by crop and camera screens.
for(const method of ['getSize','getSizeWithHeaders','prefetch','abortPrefetch','queryCache','resolveAssetSource']){
  if(typeof Image[method]==='function')CachedImage[method]=Image[method].bind(Image);
}
export default CachedImage;

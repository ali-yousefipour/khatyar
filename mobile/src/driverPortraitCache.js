import * as FS from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {readVerifiedUser} from './offlineSession';
import {imageSource} from './api';

const ROOT=FS.documentDirectory+'driver-portrait-cache/';
const PREFIX='driver-portrait-cache:v1:';
const LIMIT=32*1024*1024, AGE=30*86400000;
let serial=Promise.resolve();
const safe=id=>/^\d+$/.test(String(id));
const key=(owner,driver)=>PREFIX+owner+':'+driver;
const same=async owner=>String((await readVerifiedUser().catch(()=>null))?.id)===String(owner);
const owned=(uri,owner,driver)=>typeof uri==='string'&&uri.startsWith(ROOT+owner+'-'+driver+'-')&&/^\d+-\d+-[a-z0-9-]+\.jpg$/.test(uri.slice(ROOT.length));
async function remove(k,row){
  const [,owner,driver]=k.slice(PREFIX.length).match(/^(\d+):(\d+)$/)||[];
  if(owned(row?.uri,owner,driver))await FS.deleteAsync(row.uri,{idempotent:true}).catch(()=>{});
  await AsyncStorage.removeItem(k);
}
async function prune(){
  const keys=(await AsyncStorage.getAllKeys()).filter(k=>k.startsWith(PREFIX));
  const rows=[];let total=0;
  for(const [k,v] of await AsyncStorage.multiGet(keys)){
    let row;try{row=JSON.parse(v)}catch{}
    if(!row||Date.now()-row.used>AGE){await remove(k,row);continue;}
    const size=Number(row.bytes)||0;total+=size;rows.push({k,row,size});
  }
  rows.sort((a,b)=>a.row.used-b.row.used);
  for(const entry of rows){if(total<=LIMIT)break;await remove(entry.k,entry.row);total-=entry.size;}
}
export function cacheDriverPortrait(driver,remote){
  const job=serial.catch(()=>{}).then(async()=>{
    const owner=(await readVerifiedUser())?.id;
    if(!safe(owner)||!safe(driver)||!FS.documentDirectory)return null;
    const k=key(owner,driver);
    let old;try{old=JSON.parse(await AsyncStorage.getItem(k)||'null')}catch{}
    if(!remote){await remove(k,old);return null;}
    if(typeof remote!=='string'||!remote.startsWith('/api/media?'))return null;
    const valid=owned(old?.uri,owner,driver)&&Boolean((await FS.getInfoAsync(old.uri)).exists);
    if(valid&&old.source===remote&&Date.now()-old.used<AGE){
      if(!await same(owner))return null;
      await AsyncStorage.setItem(k,JSON.stringify({...old,used:Date.now()}));return old.uri;
    }
    await FS.makeDirectoryAsync(ROOT,{intermediates:true});
    const uri=ROOT+owner+'-'+driver+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'.jpg';
    const tmp=uri+'.partial';
    try{
      const source=imageSource(remote);
      if(!await same(owner)||!source?.headers?.Authorization)return null;
      const response=await FS.downloadAsync(source.uri,tmp,{headers:source.headers});
      if(response.status!==200||!await same(owner))return null;
      const info=await FS.getInfoAsync(tmp);
      const mime=Object.entries(response.headers||{}).find(([k])=>k.toLowerCase()==='content-type')?.[1]||'';
      if(!info.exists||info.size<32||info.size>1024*1024||!/^image\/jpeg/i.test(mime))return null;
      await FS.moveAsync({from:tmp,to:uri});
      if(!await same(owner)){await FS.deleteAsync(uri,{idempotent:true});return null;}
      await AsyncStorage.setItem(k,JSON.stringify({uri,source:remote,bytes:info.size,used:Date.now()}));
      if(valid&&old.uri!==uri)await FS.deleteAsync(old.uri,{idempotent:true}).catch(()=>{});
      await prune().catch(()=>{});
      return await same(owner)?uri:null;
    }finally{await FS.deleteAsync(tmp,{idempotent:true}).catch(()=>{});}
  });
  serial=job.catch(()=>{});return job.catch(()=>null);
}

import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, Alert, Image, Switch } from 'react-native';
import { Text, TextInput, TouchableOpacity } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchCamera, requestCameraAccess } from '../cameraLock';
import { compressToDataUri } from '../img';
import { request, submitDurableChecklist } from '../api';
import { C, FONT } from '../theme';
import { getAppConfig } from '../appconfig';
import ActivityIndicator from '../components/PulseLoadingIndicator';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { faNum } from '../num';
const DEFAULT_OPTS=['سالم','ایراد','ندارد'];
function checklistDeadline(task,ms,message){
  let timer;
  return Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
export default function ChecklistScreen({route,navigation}){const{driver}=route.params;const insets=useSafeAreaInsets();const[tpl,setTpl]=useState(null),[answers,setAnswers]=useState({}),[photo,setPhoto]=useState(null),[busy,setBusy]=useState(false),[sendBot,setSendBot]=useState(false),[cfg,setCfg]=useState({});const loadTemplate=()=>{setLoadError('');request('/checklist/template',{noStore:true,queueIfOffline:false}).then(r=>{if(!r||!Array.isArray(r.items))throw Error('ساختار فرم چک‌لیست نامعتبر است.');setTpl(r)}).catch(e=>{setTpl(null);setLoadError(e?.message||'دریافت چک‌لیست ممکن نشد.');});};useEffect(()=>{loadTemplate();getAppConfig(true).then(setCfg).catch(()=>{});},[]);const[photoBusy,setPhotoBusy]=useState(false),[photoPhase,setPhotoPhase]=useState(''),[photoError,setPhotoError]=useState(''),[loadError,setLoadError]=useState('');const submitLock=useRef(false),operationId=useRef(null),photoLock=useRef(null),pendingPhoto=useRef(null),photoMounted=useRef(true);useEffect(()=>{photoMounted.current=true;return()=>{photoMounted.current=false;photoLock.current=null;pendingPhoto.current=null;};},[driver.id]);const completed=tpl?.items?.filter(it=>{const v=answers[it.label];return typeof v==='string'&&v.trim().length>0}).length||0;const takePhoto=async(retry=false)=>{
  if(photoLock.current||submitLock.current)return;
  const token={};photoLock.current=token;setPhotoBusy(true);setPhotoError('');
  const current=()=>photoMounted.current&&photoLock.current===token;
  try{
    let asset=retry?pendingPhoto.current:null;
    if(!asset){
      setPhotoPhase('camera');
      const perm=await checklistDeadline(requestCameraAccess,30000,'دریافت مجوز دوربین طول کشید؛ دوباره تلاش کنید.');
      if(!current())return;
      if(!perm?.granted)throw Error('دسترسی دوربین لازم است.');
      const r=await launchCamera({mediaTypes:['images'],quality:0.8,allowsEditing:false,base64:false,exif:false},{timeoutMs:180000});
      if(!current())return;
      if(r?.canceled)return;
      asset=r?.assets?.[0];
      if(!asset?.uri)throw Error('دوربین تصویری برنگرداند؛ دوباره عکس بگیرید.');
      pendingPhoto.current=asset;
    }
    setPhotoPhase('processing');
    const compressed=await checklistDeadline(()=>compressToDataUri(asset.uri,{sourceWidth:asset.width,sourceHeight:asset.height}),30000,'پردازش تصویر طول کشید. دوباره پردازش کنید یا عکس تازه بگیرید.');
    if(!current())return;
    if(!compressed?.startsWith('data:image/jpeg;base64,'))throw Error('پردازش تصویر ناموفق بود. دوباره تلاش کنید.');
    setPhoto(compressed);pendingPhoto.current=null;
  }catch(e){if(current())setPhotoError(e?.message||'ثبت تصویر ممکن نشد. دوباره تلاش کنید.');}
  finally{if(current()){photoLock.current=null;setPhotoBusy(false);setPhotoPhase('');}}
};async function submit(){if(!tpl||submitLock.current||photoLock.current)return;if(!photo){Alert.alert('عکس الزامی است','برای ثبت چک‌لیست باید عکس بگیرید.');return;}submitLock.current=true;setBusy(true);try{const out={};Object.keys(answers).forEach(k=>{out[k]=Array.isArray(answers[k])?answers[k].join('، '):answers[k];});const client_uuid=operationId.current||(operationId.current='q_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10));const r=await submitDurableChecklist({client_uuid,template_id:tpl.id,driver_id:driver.id,answers:out,photo_data:photo,send_bot:sendBot?1:0});Alert.alert(r.queued?'ذخیره در صف':'ثبت شد',r.queued?(r.needsReview?'چک‌لیست و عکس محفوظ هستند؛ وضعیت آن را در صف ارسال بررسی کنید.':'چک‌لیست و عکس در گوشی ذخیره شدند و با همان شناسه ارسال خواهند شد.'):'چک‌لیست ثبت شد.');navigation.goBack();}catch(e){Alert.alert('خطا',e.message||'ثبت ناموفق');}finally{submitLock.current=false;setBusy(false);}}if(!tpl)return <View style={[s.center,{padding:24}]}>{loadError?<><Text style={{fontFamily:FONT.bold,color:C.ink,textAlign:'center',fontSize:15}}>دریافت چک‌لیست ناموفق بود</Text><Text style={{fontFamily:FONT.regular,color:C.muted,textAlign:'center',marginTop:10}}>{loadError}</Text><TouchableOpacity accessibilityRole="button" onPress={loadTemplate} style={{marginTop:20,minHeight:48,backgroundColor:C.brand,borderRadius:12,paddingHorizontal:24,justifyContent:'center'}}><Text style={{fontFamily:FONT.bold,color:'#fff'}}>تلاش دوباره</Text></TouchableOpacity></>:<ActivityIndicator color={C.brand}/>}</View>;return <ScrollView persistentScrollbar={true} style={{backgroundColor:C.paper}} contentContainerStyle={{padding:16,paddingBottom:Math.max(insets.bottom,16)+28}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}><View style={s.header}><View style={s.headerTop}><View style={s.headerIcon}><MaterialCommunityIcons name="clipboard-check-outline" size={26} color={C.brand}/></View><View style={s.headerCopy}><Text style={s.title}>{tpl.title}</Text><Text style={s.subtitle}>بازدید و ارزیابی وضعیت خودرو</Text></View></View><View style={s.progressLine}><Text style={s.progressText}>پاسخ‌های ثبت‌شده</Text><Text style={s.progressValue}>{faNum(completed)} از {faNum(tpl.items.length)}</Text></View><View style={s.progressTrack}><View style={[s.progressFill,{width:`${tpl.items.length?100*completed/tpl.items.length:0}%`}]}/></View></View>{tpl.items.map((it,index)=>{const at=it.answer_type==='text'?'text':'single',opts=it.options?.length?it.options:DEFAULT_OPTS,cur=answers[it.label];return <View style={s.item} key={it.id}><View style={s.itemHead}><View style={s.itemIndex}><Text style={s.itemIndexTxt}>{faNum(index+1)}</Text></View><Text style={s.label}>{it.label}</Text>{typeof cur==='string'&&cur.trim()?<MaterialCommunityIcons name="check-circle" size={19} color={C.ok}/>:null}</View>{at==='text'?<TextInput style={s.input} value={cur||''} multiline onChangeText={v=>setAnswers({...answers,[it.label]:v})} placeholder="پاسخ…" placeholderTextColor={C.muted}/>:<View style={s.opts}>{opts.map(o=>{const on=cur===o;return <TouchableOpacity key={o} onPress={()=>setAnswers({...answers,[it.label]:o})} style={[s.opt,on&&s.optSelected]}><MaterialCommunityIcons name={on?'check-circle':'circle-outline'} size={17} color={on?'#fff':C.muted}/><Text style={[s.optTxt,on&&{color:'#fff'}]}>{o}</Text></TouchableOpacity>})}</View>}</View>})}<View style={s.photoSection}><MaterialCommunityIcons name="camera-outline" size={21} color={C.brand}/><Text style={s.q}>عکس خودرو (الزامی)</Text></View><TouchableOpacity style={s.photoBtn} onPress={()=>takePhoto(false)} disabled={photoBusy||busy}><MaterialCommunityIcons name={photo?'camera-retake':'camera-plus-outline'} size={22} color={C.brand}/><Text style={s.photoBtnTxt}>{photoBusy?(photoPhase==='camera'?'در انتظار دوربین گوشی…':'در حال پردازش تصویر…'):(photo?'✓ عکس گرفته شد (تعویض)':'📷 گرفتن عکس')}</Text></TouchableOpacity>{photoError?<View style={{marginTop:8}}><Text accessibilityRole="alert" style={{fontFamily:FONT.regular,color:C.danger,textAlign:'right'}}>{photoError}</Text>{pendingPhoto.current?<TouchableOpacity style={s.photoBtn} disabled={photoBusy||busy} onPress={()=>takePhoto(true)}><Text style={s.photoBtnTxt}>پردازش دوباره همین تصویر</Text></TouchableOpacity>:null}</View>:null}{cfg.can_send_messenger&&cfg.checklist_bot_enabled!==false?<View style={s.botRow}><View style={s.botCopy}><MaterialCommunityIcons name="robot-outline" size={20} color="#3b5bd6"/><Text style={s.botTxt}>ارسال نتیجه چک‌لیست در ربات‌های راننده</Text></View><Switch value={sendBot} onValueChange={setSendBot} trackColor={{true:'#3b5bd6'}}/></View>:null}{photo?<Image source={{uri:photo}} style={{width:'100%',height:180,borderRadius:12,marginTop:8}} resizeMode="cover"/>:null}<TouchableOpacity style={[s.btn,busy&&{opacity:.6}]} disabled={busy||photoBusy} onPress={submit}><MaterialCommunityIcons name="content-save-check-outline" size={22} color="#fff"/><Text style={s.btnTxt}>{busy?'در حال ثبت…':'ثبت چک‌لیست'}</Text></TouchableOpacity></ScrollView>}
const s=StyleSheet.create({
center:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:C.paper},
header:{backgroundColor:'#075f51',borderWidth:1,borderColor:'#0c6b59',borderRadius:16,padding:16,marginBottom:14,elevation:3,shadowColor:'#17483b',shadowOpacity:.08,shadowRadius:8},
headerTop:{flexDirection:'row-reverse',alignItems:'center',gap:10},
headerIcon:{width:49,height:49,borderRadius:15,backgroundColor:'#e5f4ed',alignItems:'center',justifyContent:'center'},
headerCopy:{flex:1,alignItems:'flex-end'},
title:{fontFamily:FONT.bold,fontSize:19,color:'#fff',textAlign:'right'},
subtitle:{fontFamily:FONT.regular,fontSize:13,color:'#dff1e7',marginTop:4,textAlign:'right'},
progressLine:{flexDirection:'row-reverse',justifyContent:'space-between',marginTop:16,marginBottom:7},
progressText:{fontFamily:FONT.regular,fontSize:12,color:'#e0f1e7'},
progressValue:{fontFamily:FONT.bold,fontSize:12,color:'#f6db9b'},
progressTrack:{height:7,borderRadius:8,backgroundColor:'#e9edf0',overflow:'hidden',alignItems:'flex-end'},
progressFill:{height:'100%',borderRadius:8,backgroundColor:C.brand},
item:{backgroundColor:'#fff',borderColor:'#dce9e1',borderWidth:1,borderRadius:19,padding:15,marginBottom:10,elevation:1},
itemHead:{flexDirection:'row-reverse',alignItems:'center',gap:9,marginBottom:12},
itemIndex:{width:30,height:30,borderRadius:10,backgroundColor:'#e9f5ef',alignItems:'center',justifyContent:'center'},
itemIndexTxt:{fontFamily:FONT.bold,color:C.brand,fontSize:12},
label:{fontFamily:FONT.bold,fontSize:13,color:C.ink,textAlign:'right',flex:1,lineHeight:22},
opts:{flexDirection:'row-reverse',gap:7,flexWrap:'wrap'},
opt:{borderColor:'#d8e8df',borderWidth:1,borderRadius:13,paddingVertical:12,paddingHorizontal:12,minHeight:48,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:6,backgroundColor:'#f8fbf9'},
optSelected:{backgroundColor:C.brand,borderColor:C.brand},
optTxt:{fontFamily:FONT.bold,fontSize:12,color:C.ink},
input:{backgroundColor:'#f8fafb',borderColor:C.line,borderWidth:1,borderRadius:11,padding:11,minHeight:64,textAlign:'right',textAlignVertical:'top',fontFamily:FONT.regular,color:C.ink},
photoSection:{flexDirection:'row-reverse',alignItems:'center',gap:8,marginTop:12,marginBottom:4},
q:{fontFamily:FONT.bold,color:C.ink,fontSize:14,textAlign:'right'},
photoBtn:{borderWidth:1,borderColor:C.brand,borderRadius:13,paddingVertical:13,paddingHorizontal:10,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:9,marginTop:6,backgroundColor:'#e7f3ee',minHeight:52},
photoBtnTxt:{color:C.brand,fontFamily:FONT.bold,fontSize:13},
botRow:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:8,marginTop:12,backgroundColor:'#eef4ff',borderRadius:13,padding:12},
botCopy:{flex:1,flexDirection:'row-reverse',alignItems:'center',gap:8},
botTxt:{flex:1,textAlign:'right',color:C.ink,fontFamily:FONT.bold,fontSize:12},
btn:{backgroundColor:'#075f51',borderRadius:16,padding:15,alignItems:'center',justifyContent:'center',flexDirection:'row-reverse',gap:9,marginTop:12,minHeight:54,elevation:2},
btnTxt:{color:'#fff',fontFamily:FONT.bold,fontSize:15}
});

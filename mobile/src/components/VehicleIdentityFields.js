import React,{useMemo,useRef,useState} from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput, TouchableOpacity } from './AppText';
import {C,FONT} from '../theme';
import ModalKeyboardView from './ModalKeyboardView';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

const fa=value=>String(value??'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const en=value=>String(value??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const digits=(value,length)=>en(value).replace(/\D/g,'').slice(0,length);
// همان حروف قابل انتخاب در فرم بازدید سرویس مدارس.
export const VEHICLE_PLATE_LETTERS=['ب','ج','د','س','ص','ط','ق','ل','م','ن','و','هـ','ی','ت','ع','ک','الف','پ','ث','ش','ز','ف','گ','ژ'];

function NumberCell({value,onChange,length,placeholder,inputRef,next,style,label}){
 return <TextInput ref={inputRef} style={[st.plateNumber,style]} value={fa(value||'')} onChangeText={v=>{const n=digits(v,length);onChange(n);if(n.length===length)next?.()}} keyboardType="number-pad" maxLength={length} placeholder={placeholder} placeholderTextColor="#9ca3af" textAlign="center" selectTextOnFocus accessibilityLabel={label||`${fa(length)} رقم پلاک`}/>;
}

export function VehiclePlateInput({motor,data,set}){
 const insets=useSafeAreaInsets();
 const[lettersOpen,setLettersOpen]=useState(false);
 const letterRef=useRef(null),threeRef=useRef(null),regionRef=useRef(null),motorBottomRef=useRef(null);
 if(motor)return <View style={st.motorWrap}>
  <View style={st.motorPlateFrame}>
   <View style={st.motorFirstRow}>
    <View style={st.motorFlagBar} accessible accessibilityLabel="پرچم ایران، I.R. IRAN">
     <View style={st.motorFlag}><View style={st.motorFlagGreen}/><View style={st.motorFlagWhite}><Text style={st.motorFlagMark}>●</Text></View><View style={st.motorFlagRed}/></View>
     <Text style={st.motorFlagLabel}>I.R.</Text><Text style={st.motorFlagLabel}>IRAN</Text>
    </View>
    <View style={st.motorNumberTop}><NumberCell value={data.motorcycle_plate_top} onChange={v=>set('motorcycle_plate_top',v)} length={3} placeholder="۱۲۳" next={()=>motorBottomRef.current?.focus()} style={st.motorNumber} label="سه رقم ردیف بالای پلاک موتورسیکلت"/></View>
   </View>
   <View style={st.motorSecondRow}><NumberCell inputRef={motorBottomRef} value={data.motorcycle_plate_bottom} onChange={v=>set('motorcycle_plate_bottom',v)} length={5} placeholder="۵۶۷۸۹" style={st.motorNumber} label="پنج رقم ردیف پایین پلاک موتورسیکلت"/></View>
  </View>
  <Text style={st.help}>شماره سه‌رقمی و پنج‌رقمی پلاک را جداگانه وارد کنید.</Text>
 </View>;
 return <>
  <Text style={st.help}>شماره‌ها را از چپ به راست مطابق پلاک وارد کنید و برای انتخاب حرف روی آن بزنید.</Text>
  <View style={st.plateFrame}>
   <View style={st.flagBar} accessible accessibilityLabel="پرچم ایران، I.R. IRAN"><View style={st.carFlag}><View style={st.motorFlagGreen}/><View style={st.motorFlagWhite}><Text style={st.motorFlagMark}>●</Text></View><View style={st.motorFlagRed}/></View><Text style={st.flagSmall}>I.R.</Text><Text style={st.flagSmall}>IRAN</Text></View>
   <View style={st.plateMain}>
    <View style={[st.plateSegment,{flex:1.1}]}><NumberCell value={data.plate_part_left} onChange={v=>set('plate_part_left',v)} length={2} placeholder="۱۲" next={()=>setLettersOpen(true)}/></View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="انتخاب حرف پلاک" onPress={()=>setLettersOpen(true)} style={[st.plateSegment,st.letterSegment]}><Text style={[st.letter, !data.plate_letter&&st.letterEmpty]}>{data.plate_letter||'حرف'}</Text><Text style={st.chevron}>⌄</Text></TouchableOpacity>
    <View style={[st.plateSegment,{flex:1.6}]}><NumberCell inputRef={threeRef} value={data.plate_part_right} onChange={v=>set('plate_part_right',v)} length={3} placeholder="۳۴۵" next={()=>regionRef.current?.focus()}/></View>
    <View style={st.regionSegment}><Text style={st.regionLabel}>ایران</Text><NumberCell inputRef={regionRef} value={data.plate_iran} onChange={v=>set('plate_iran',v)} length={2} placeholder="۱۱"/></View>
   </View>
  </View>
  <Modal visible={lettersOpen} transparent animationType="fade" onRequestClose={()=>setLettersOpen(false)}>
   <View style={st.backdrop}><View style={[st.sheet,{paddingBottom:Math.max(20,insets.bottom+12)}]}>
    <Text accessibilityRole="header" style={st.modalHeading}>انتخاب حرف پلاک</Text><Text style={st.help}>حروف مجاز پلاک‌های ایران</Text>
    <ScrollView style={{maxHeight:340,flexShrink:1}} contentContainerStyle={st.letterGrid} keyboardShouldPersistTaps="always">
     {VEHICLE_PLATE_LETTERS.map(letter=><TouchableOpacity key={letter} accessibilityRole="button" accessibilityLabel={'حرف '+letter} accessibilityState={{selected:data.plate_letter===letter}} style={[st.letterOption,data.plate_letter===letter&&st.optionSelected]} onPress={()=>{set('plate_letter',letter);setLettersOpen(false);setTimeout(()=>threeRef.current?.focus(),100)}}><Text style={[st.letterOptionText,data.plate_letter===letter&&st.selectedText]}>{letter}</Text></TouchableOpacity>)}
    </ScrollView>
    <TouchableOpacity style={st.closeButton} onPress={()=>setLettersOpen(false)}><Text style={st.closeText}>بستن</Text></TouchableOpacity>
   </View></View>
  </Modal>
 </>;
}

export function VehicleYearPicker({years,value,onChange,motor}){
 const insets=useSafeAreaInsets();
 const[open,setOpen]=useState(false),[query,setQuery]=useState('');
 const options=useMemo(()=>[...new Set((years||[]).map(Number).filter(Number.isInteger))].sort((a,b)=>b-a),[years]);
 const filtered=useMemo(()=>options.filter(y=>String(y).includes(digits(query,4))),[options,query]);
 return <>
  <Text style={st.fieldLabel}>{motor?'سال مدل موتورسیکلت':'سال ساخت خودرو'}</Text>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="انتخاب سال مدل وسیله" onPress={()=>{setQuery('');setOpen(true)}} style={st.yearTrigger}>
   <View><Text style={st.yearValue}>{value?fa(value):'انتخاب سال ساخت'}</Text><Text style={st.yearSub}>تقویم شمسی • {options.length?`${fa(options[options.length-1])} تا ${fa(options[0])}`:'سال‌های مجاز'}</Text></View>
   <View style={st.yearIcon}><Text style={st.yearIconText}>▦</Text></View>
  </TouchableOpacity>
  <Modal visible={open} transparent animationType="slide" onRequestClose={()=>setOpen(false)}>
   <ModalKeyboardView style={st.backdrop}><View style={[st.sheet,{paddingBottom:Math.max(20,insets.bottom+12)}]}>
    <Text accessibilityRole="header" style={st.modalHeading}>انتخاب سال ساخت {motor?'موتورسیکلت':'خودرو'}</Text>
    <Text style={st.help}>سال موردنظر را جستجو کنید یا از فهرست انتخاب کنید.</Text>
    <TextInput allowFontScaling accessibilityLabel="جستجوی سال ساخت" style={st.search} keyboardType="number-pad" value={fa(query)} onChangeText={v=>setQuery(digits(v,4))} maxLength={4} placeholder="جستجوی سال، مثلاً ۱۴۰۲" placeholderTextColor="#94a3b8" textAlign="right"/>
    <ScrollView style={{maxHeight:330,flexShrink:1}} keyboardShouldPersistTaps="always" contentContainerStyle={st.yearOptions}>
     {filtered.map(y=><TouchableOpacity key={y} accessibilityRole="button" accessibilityLabel={'سال '+fa(y)} accessibilityState={{selected:Number(value)===y}} style={[st.yearOption,Number(value)===y&&st.optionSelected]} onPress={()=>{onChange(y);setOpen(false)}}><Text style={[st.yearOptionText,Number(value)===y&&st.selectedText]}>{fa(y)}</Text></TouchableOpacity>)}
     {!filtered.length&&<Text style={st.empty}>سال موردنظر در فهرست مجاز نیست.</Text>}
    </ScrollView>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="انصراف از انتخاب سال" style={st.closeButton} onPress={()=>setOpen(false)}><Text allowFontScaling style={st.closeText}>انصراف</Text></TouchableOpacity>
   </View></ModalKeyboardView>
  </Modal>
 </>;
}

const st=StyleSheet.create({
 help:{color:'#64748b',fontFamily:FONT.regular,fontSize:12,textAlign:'right',marginBottom:10,lineHeight:20},
 plateFrame:{flexDirection:'row',direction:'ltr',alignSelf:'center',width:'100%',maxWidth:440,borderWidth:3,borderColor:'#171717',borderRadius:15,overflow:'hidden',backgroundColor:'#f5f5f5',minHeight:82,marginBottom:16},
 flagBar:{width:47,backgroundColor:'#0b3f94',justifyContent:'center',alignItems:'center',paddingVertical:6},carFlag:{width:29,height:19,marginBottom:6},flagSmall:{fontFamily:FONT.bold,fontSize:10,color:'#fff',lineHeight:16},
 plateMain:{flex:1,flexDirection:'row',direction:'ltr',alignItems:'stretch'},plateSegment:{flex:1,borderRightWidth:1,borderRightColor:'#c5c5c5',justifyContent:'center',alignItems:'center',minWidth:0},plateNumber:{width:'100%',color:'#111',fontFamily:FONT.bold,fontSize:25,paddingHorizontal:0,paddingVertical:9,writingDirection:'ltr'},
 letterSegment:{flex:0.95,minHeight:65},letter:{color:'#111',fontFamily:FONT.bold,fontSize:26},letterEmpty:{fontSize:17,color:'#64748b'},chevron:{position:'absolute',bottom:3,fontSize:14,color:'#64748b'},
 regionSegment:{width:64,borderLeftWidth:3,borderLeftColor:'#171717',alignItems:'center',justifyContent:'center'},regionLabel:{fontFamily:FONT.bold,fontSize:11,color:'#111',marginTop:3},
 motorWrap:{marginBottom:14},
 motorPlateFrame:{alignSelf:'center',width:'100%',maxWidth:238,aspectRatio:1.95,borderWidth:3,borderColor:'#111',borderRadius:17,overflow:'hidden',backgroundColor:'#fff',direction:'ltr'},
 motorFirstRow:{flex:1,flexDirection:'row',direction:'ltr'},motorSecondRow:{flex:0.85,justifyContent:'center',paddingHorizontal:12},
 motorFlagBar:{width:48,backgroundColor:'#093b98',padding:5,alignItems:'center',justifyContent:'flex-start'},
 motorFlag:{width:'100%',height:18,marginBottom:4},motorFlagGreen:{flex:1,backgroundColor:'#239946'},motorFlagWhite:{flex:1,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},motorFlagMark:{fontSize:8,color:'#d12832',lineHeight:9},motorFlagRed:{flex:1,backgroundColor:'#da2432'},
 motorFlagLabel:{fontFamily:FONT.bold,fontSize:10,color:'#fff',lineHeight:13,textAlign:'center'},
 motorNumberTop:{flex:1,justifyContent:'center',paddingHorizontal:11},motorNumber:{fontFamily:FONT.bold,fontSize:27,color:'#080808',minHeight:44,paddingVertical:0,letterSpacing:2},
 backdrop:{flex:1,backgroundColor:'rgba(15,23,42,.55)',justifyContent:'flex-end'},sheet:{maxHeight:'90%',backgroundColor:'#fff',borderTopLeftRadius:25,borderTopRightRadius:25,padding:20,paddingBottom:30},modalHeading:{fontFamily:FONT.bold,fontSize:19,color:'#0f172a',textAlign:'right',marginBottom:8},
 letterGrid:{flexDirection:'row-reverse',flexWrap:'wrap',gap:8,paddingVertical:6},letterOption:{width:'22%',minHeight:54,alignItems:'center',justifyContent:'center',backgroundColor:'#f1f5f9',borderRadius:12,borderWidth:1,borderColor:'#e2e8f0'},letterOptionText:{fontFamily:FONT.bold,fontSize:23,color:'#1e293b'},optionSelected:{backgroundColor:C.brand,borderColor:C.brand},selectedText:{color:'#fff'},
 closeButton:{minHeight:48,marginTop:12,padding:13,alignItems:'center',borderRadius:12,backgroundColor:'#f1f5f9'},closeText:{fontFamily:FONT.bold,color:'#334155'},
 fieldLabel:{fontFamily:FONT.bold,fontSize:14,color:'#334155',textAlign:'right',marginTop:13,marginBottom:7},yearTrigger:{borderWidth:1,borderColor:'#cbd5e1',backgroundColor:'#f8fafc',borderRadius:14,padding:15,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',marginBottom:10},yearValue:{fontFamily:FONT.bold,fontSize:19,color:'#0f172a',textAlign:'right'},yearSub:{fontSize:11,color:'#64748b',textAlign:'right',marginTop:5},yearIcon:{width:44,height:44,borderRadius:13,backgroundColor:'#dbeafe',alignItems:'center',justifyContent:'center'},yearIconText:{color:'#1d4ed8',fontSize:24},
 search:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:12,padding:13,fontFamily:FONT.regular,fontSize:16,color:'#0f172a',marginVertical:12},yearOptions:{flexDirection:'row-reverse',flexWrap:'wrap',gap:9,paddingBottom:10},yearOption:{width:'30%',paddingVertical:15,alignItems:'center',backgroundColor:'#f1f5f9',borderRadius:12,borderWidth:1,borderColor:'#e2e8f0'},yearOptionText:{fontFamily:FONT.bold,fontSize:17,color:'#334155'},empty:{fontFamily:FONT.regular,textAlign:'center',padding:20,color:'#64748b'}
});

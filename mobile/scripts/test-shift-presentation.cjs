const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const src=fs.readFileSync(path.join(__dirname,'../src/shiftPresentation.js'),'utf8').replace(/export function /g,'function ');const {shiftDisplayTitle,shiftSnapshotMatchesMonth}=vm.runInNewContext(src+';({shiftDisplayTitle,shiftSnapshotMatchesMonth})');assert.equal(shiftDisplayTitle('اداری مقیم سازمان','advanced'),'اداری مقیم سازمان');assert.equal(shiftDisplayTitle('advanced','advanced','اداری مقیم سازمان'),'اداری مقیم سازمان');assert.equal(shiftDisplayTitle(null,'advanced'),'شیفت پیشرفته');assert.equal(shiftDisplayTitle(null,'unknown'),'شیفت کاری');assert.equal(shiftSnapshotMatchesMonth({days:[{date:'1405/09/01'}]},'1405/09',x=>x),true);assert.equal(shiftSnapshotMatchesMonth({days:[{date:'1405/08/30'}]},'1405/09',x=>x),false);for(const [type,label] of Object.entries({simple:'شیفت ساده',advanced:'شیفت پیشرفته',floating:'شیفت شناور',auto:'شیفت خودکار',rotating:'شیفت چرخشی',fixed:'شیفت ثابت',smart_substitute:'شیفت هوشمند نیروی جایگزین',substitute:'شیفت جایگزینی',composite:'شیفت ترکیبی',off:'روز استراحت'})){assert.equal(shiftDisplayTitle(null,type),label);assert.equal(shiftDisplayTitle(type,type),label);assert.equal(shiftDisplayTitle('شیفت اختصاصی',type), 'شیفت اختصاصی');}assert.equal(shiftDisplayTitle('floating','floating','اداری مقیم سازمان'),'اداری مقیم سازمان');assert.equal(shiftDisplayTitle('rotating','rotating'),'شیفت چرخشی');assert.equal(shiftDisplayTitle(null,'constructor'),'شیفت کاری');console.log('PASS Persian shift titles for all server types and month cache guard');

// Render the exact component that previously crashed on a failed refresh with
// cached daily performance, and invoke the retry button. Exercise the real
// shift detail component with canonical and legacy payloads.
const screen=fs.readFileSync(path.join(__dirname,'../src/screens/CheckInScreen.js'),'utf8');
const performance=screen.slice(screen.indexOf('function CheckInPerformanceTab(){'),screen.indexOf('function jalali_to_gregorian_client('));
const details=screen.slice(screen.indexOf('function shiftTimeFa('),screen.indexOf('function shiftJalaliFa('));
const trafficComponents=screen.slice(screen.indexOf('function ShiftTrafficLimits('),screen.indexOf('function SlideButton('));
const input=performance+'\n'+details+'\n'+trafficComponents+'\nthis.componentTests={CheckInPerformanceTab,shiftIntervals,shiftLimitTimeFa,shiftTimeFa,ShiftTrafficLimits,ShiftOverallTraffic};';
const compiled=require('@babel/core').transformSync(input,{
  configFile:false,babelrc:false,plugins:[require.resolve('@babel/plugin-transform-react-jsx')]
}).code;
const states=['1405-09-10',{date:'1405-09-10',weekday:'سه شنبه',data:{worked:120}},false,'دریافت ناموفق'];
let stateIndex=0;
const requests=[];
const faNum=value=>String(value).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)]);
const sandbox={React:{createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)})},
  View:'View',Text:'Text',TouchableOpacity:'TouchableOpacity',ScrollView:'ScrollView',
  ActivityIndicator:'ActivityIndicator',MaterialCommunityIcons:'Icon',
  useNavigation:()=>({navigate:()=>{}}),useState:()=>[states[stateIndex++],()=>{}],
  useRef:()=>({current:0}),useEffect:()=>{},request:async url=>{requests.push(url);return {}},
  s:{},C:{},FONT:{},faNum,fmtMinFa:v=>String(v),shiftDisplayTitle,dailyAttendanceSessions:()=>[]};
vm.createContext(sandbox);vm.runInContext(compiled,sandbox);
const {CheckInPerformanceTab,shiftIntervals,shiftLimitTimeFa,shiftTimeFa,ShiftTrafficLimits,ShiftOverallTraffic}=sandbox.componentTests;
function nodes(tree){return tree&&typeof tree==='object'?[tree,...(tree.children||[]).flatMap(nodes)]:[];}
function allText(tree){return nodes(tree).filter(x=>x.type==='Text').flatMap(x=>x.children).join(' ');}
const root=CheckInPerformanceTab();
const retry=nodes(root).find(x=>x.type==='TouchableOpacity'&&allText(x).includes('تلاش دوباره'));
assert.ok(retry,'cached performance error should offer a usable retry');
const limits=shiftIntervals({traffic_policy:{mode:'directional'},segments:[
  {s:'23:45',e:'07:00',es:'00:00',allowed_entry_from:'23:20',allowed_entry_until:'00:05',allowed_entry_until_day_offset:1,allowed_exit_from:'06:40',allowed_exit_from_day_offset:1,allowed_exit_until:'07:15',allowed_exit_until_day_offset:1},
  {s:'08:00',e:'12:00',es:'07:40',ls:'08:10',ee:'11:45',le:'12:15'}
]});
assert.equal(limits.length,2);
const nightText=allText(ShiftTrafficLimits({interval:limits[0]}));
for(const expected of ['ورود از','ورود تا','خروج از','خروج تا','۲۳:۲۰','۰۰:۰۵ (روز بعد)','۰۶:۴۰ (روز بعد)','۰۷:۱۵ (روز بعد)'])assert.ok(nightText.includes(expected),expected);
assert.equal(limits[1].limits[0][1],'07:40','legacy raw values remain readable');
assert.equal(shiftLimitTimeFa('00:00',0),'۰۰:۰۰');
assert.equal(shiftLimitTimeFa(null,0),'تعریف نشده');
const autoEntry=allText(ShiftOverallTraffic({policy:{mode:'auto_entry',shift_type:'auto',entry_from:'08:15',entry_until:'09:30'}}));
assert.ok(autoEntry.includes('بازه مجاز ورود در شیفت خودکار'));
console.log('AUTO_ENTRY_DEBUG',JSON.stringify(autoEntry),JSON.stringify(shiftTimeFa('08:15')),JSON.stringify(shiftTimeFa('09:30')));
assert.ok(autoEntry.includes(shiftTimeFa('08:15')));
assert.ok(autoEntry.includes(shiftTimeFa('09:30')));
assert.ok(autoEntry.includes('خروج بدون محدودیت'));
assert.ok(allText(ShiftOverallTraffic({policy:{mode:'auto_any_time'}})).includes('ورود در تمام ساعات'));
assert.ok(allText(ShiftOverallTraffic({policy:{mode:'auto_unconfigured'}})).includes('بازه مجاز ورود تعریف نشده است.'));
const scheduleApi=fs.readFileSync(path.join(__dirname,'../../php/lib/routes.php'),'utf8');
assert.match(scheduleApi,/'mode'=>\$mode,'shift_type'=>'auto'/);
assert.match(scheduleApi,/\$dayShift\['auto_expected_min'\]/);

const overall=shiftIntervals({traffic_policy:{mode:'overall'},segments:[{s:'08:00',e:'12:00',es:'07:00'}]});
assert.equal(ShiftTrafficLimits({interval:overall[0]}),null,'legacy overall bounds are not mislabeled as directional');
Promise.resolve(retry.props.onPress()).then(()=>{
  assert.deepEqual(requests,['/my/daily-performance?date=1405-09-10']);
  console.log('PASS real performance error/retry path and four traffic limits on Android');
}).catch(error=>{console.error(error);process.exitCode=1;});

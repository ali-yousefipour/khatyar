const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'../src/presenceLocalSchedule.js'),'utf8')
  .replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
const jdateSource=fs.readFileSync(path.join(__dirname,'../src/jdate.js'),'utf8');
const g2j=vm.runInNewContext(jdateSource.slice(jdateSource.indexOf('export function g2j('),jdateSource.indexOf('const FA'))
  .replace('export function g2j','function g2j')+';g2j');
const fixedNow=Date.parse('2026-11-29T04:30:00Z'); // 08:00 Tehran
class TestDate extends Date {
  constructor(...args){super(...(args.length?args:[fixedNow]));}
  static now(){return fixedNow;}
}
const tehranGregorianParts=date=>{
  const items=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);
  const n=type=>Number(items.find(item=>item.type===type).value);
  return {year:n('year'),month:n('month'),day:n('day')};
};
function harness(segments){
  const store=new Map();
  const notifications=[];
  const AsyncStorage={
    getItem:async key=>store.get(key)||null,
    setItem:async(key,value)=>store.set(key,value),
    removeItem:async key=>store.delete(key),
  };
  const Notifications={
    AndroidNotificationPriority:{MAX:5},
    SchedulableTriggerInputTypes:{DATE:'date'},
    scheduleNotificationAsync:async event=>{notifications.push(event);return 'notice-'+notifications.length;},
    cancelScheduledNotificationAsync:async()=>{},
  };
  if(segments)store.set('cache:/my/shift-schedule?scope=current-month',
    JSON.stringify({data:{days:[{is_today:true,segments}]}}));
  const ctx={AsyncStorage,Notifications,ensurePresenceChannel:async()=>{},
    PRESENCE_ALARM_CHANNEL:'presence',tehranGregorianParts,g2j,Date:TestDate,
    Math,Number,String,JSON,Array,Object,Promise,Intl};
  vm.createContext(ctx);
  vm.runInContext(source+'\nthis.presence={ensureLocalRandomSchedule,clearLocalRandomSchedule};',ctx);
  return {...ctx.presence,notifications,store};
}
(async()=>{
  const duty=harness([{start:'07:00',end:'15:00'}]);
  const open={start:fixedNow,attendance_id:'test-session'};
  const first=await duty.ensureLocalRandomSchedule(7,open,3);
  assert.equal(first.items.length,6);
  assert.equal(duty.notifications.length,6);
  const second=await duty.ensureLocalRandomSchedule(7,open,3);
  assert.deepEqual(Array.from(second.items,v=>v.request_id),Array.from(first.items,v=>v.request_id),'same session must retain slots');
  assert.equal(duty.notifications.length,6,'schedule must not duplicate alerts');
  const intervals=first.items.map(v=>v.ts*1000);
  assert.ok(intervals.every(x=>x>=fixedNow&&x<=Date.parse('2026-11-29T11:30:00Z')));
  assert.ok(intervals.every((x,i)=>i===0||x>intervals[i-1]));
  const split=harness([{start:'07:00',end:'13:00'},{start:'17:00',end:'23:00'}]);
  const splitResult=await split.ensureLocalRandomSchedule(8,open,3);
  assert.equal(splitResult.items.length,6);
  assert.ok(splitResult.items.every(x=>{
    const time=x.ts*1000;
    return time<Date.parse('2026-11-29T09:30:00Z')||time>=Date.parse('2026-11-29T13:30:00Z');
  }),'split shift break must never receive a random prompt');
  const backendSegments=harness([{s:'07:00',e:'15:00',es:'06:30',le:'15:30'}]);
  const backendResult=await backendSegments.ensureLocalRandomSchedule(7,open,3);
  assert.equal(backendResult.items.length,6,'PHP ShiftCalc s/e segments must schedule all six checks');
  assert.ok(backendResult.items.every(x=>x.request_id.startsWith('local_7_')),
    'Every generated request must use the server-verifiable user/session prefix');
  const smart=harness([{start:'07:00',end:'15:00'}]);
  const smartResult=await smart.ensureLocalRandomSchedule(7,open,3,6,true);
  assert.equal(smartResult.items.length,6,'smart retains fallback slots');
  assert.equal(smart.notifications.length,0,'native monitor alone owns smart alerts');
  const smartRepeat=await smart.ensureLocalRandomSchedule(7,open,3,6,true);
  assert.deepEqual(Array.from(smartRepeat.items,v=>v.request_id),Array.from(smartResult.items,v=>v.request_id));
  assert.equal(smart.notifications.length,0);
  const smartNone=harness();
  assert.equal((await smartNone.ensureLocalRandomSchedule(9,open,3,6,true)).items.length,0,'risk-only plan with unknown duty');
  const none=harness();
  assert.equal(await none.ensureLocalRandomSchedule(9,open,3),null,'missing shift must not fabricate an eight-hour duty');
  console.log('PASS local random presence: 6 alerts, duty window, split shifts, no duplicate, unknown shift safe');
})().catch(e=>{console.error(e);process.exitCode=1;});

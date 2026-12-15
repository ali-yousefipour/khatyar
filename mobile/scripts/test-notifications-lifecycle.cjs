const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/NotificationsScreen.js'),'utf8');
const a=source.indexOf('  const alive=useRef('),b=source.indexOf('  if (!data && refreshing)',a);assert(a>0&&b>a);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function fixture(){
 const effects=[],pending=[],writes=[],navigations=[];let data=null;
 const c={user:{id:7},Array,Number,String,Math,encodeURIComponent,useRef:v=>({current:v}),useCallback:fn=>fn,useEffect:fn=>effects.push(fn),readExpiryPreferences:async()=>null,refreshUnreadCounts:()=>{},request:(url,opts)=>{const d=deferred();pending.push({url,opts,...d});return d.promise;},navigation:{navigate:(...args)=>navigations.push(args)},setData:v=>{data=typeof v==='function'?v(data):v;writes.push(['data',data]);}};
 for(const name of ['setExpiryPrefs','setRefreshing','setAllRead','setError','setOpening','setActionBusy','setAiCaseBusy'])c[name]=v=>writes.push([name,v]);
 vm.createContext(c);vm.runInContext(source.slice(a,b)+'\nthis.h={load,markRead,remove,open};',c);
 return {c,effects,pending,writes,navigations,get data(){return data;}};
}
const settle=async()=>{for(let i=0;i<10;i++)await Promise.resolve();};
(async()=>{
 const late=fixture(),cleanup=late.effects[0]();await settle();await late.c.h.load();assert.equal(late.pending.length,1,'coalesce duplicate loads');cleanup();const count=late.writes.length;late.pending[0].resolve({items:[],unread:0});await settle();assert.equal(late.writes.length,count,'no state writes after unmount');
 const f=fixture();f.effects[0]();await settle();const action=f.c.h.markRead();await f.c.h.remove({id:9});assert.equal(f.pending.length,2,'shared mutation lock blocks conflicting action');f.pending[1].resolve({ok:true});await action;f.pending[0].resolve({unread:99,items:[{id:1,is_read:false}]});await settle();assert(!f.data,'stale GET cannot resurrect read notifications');
 const invalid=fixture();invalid.effects[0]();await settle();invalid.pending[0].resolve({items:{invalid:true}});await settle();assert(invalid.writes.some(([k,v])=>k==='setError'&&String(v).includes('معتبر نیست')));
 const search=fixture();const stop=search.effects[0]();await settle();search.pending[0].resolve({items:[],unread:0});await settle();const p=search.c.h.open({id:1,is_read:true,data:{national_id:'0012345678'}});await settle();const response={driver:{id:5},vehicle:{insurance_status:'expired'},warnings:['expired'],temp_lines:[{line_id:3}]};search.pending[1].resolve(response);await p;assert.deepEqual(JSON.parse(JSON.stringify(search.navigations[0])),['Driver',response]);
 const obsolete=search.c.h.open({id:1,is_read:true,data:{national_id:'0012345678'}});await settle();stop();search.pending[2].resolve(response);await obsolete;assert.equal(search.navigations.length,1,'no late navigation after leaving');
 console.log('PASS production notification screen: coalesced loading, mutation serialization, stale GET, malformed response, driver parity and lifecycle-safe navigation');
})().catch(e=>{console.error(e);process.exitCode=1;});

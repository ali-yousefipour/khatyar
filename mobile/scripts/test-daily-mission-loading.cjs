const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/screens/MyDailyMissionScreen.js'), 'utf8');
const start = source.indexOf('  const load = async');
const end = source.indexOf('  useEffect(', start);
assert.ok(start > 0 && end > start);
function fixture(request) {
  const active = {current:true}, inFlight = {current:false}, events = [];
  const load = new Function('active','inFlight','request','setLoading','setData','setLoadError', source.slice(start,end)+';return load;')(
    active,inFlight,request,x=>events.push(['loading',x]),x=>events.push(['data',x]),x=>events.push(['error',x]));
  return {active,inFlight,events,load};
}
(async()=>{
  let calls=[];
  const primary=fixture(async url=>{calls.push(url);return {targets:[]};});
  await primary.load();
  assert.deepEqual(calls,['/operations/my-mission'],'valid primary must not wait for or run a second calculation');
  calls=[];
  const fallback=fixture(async url=>{calls.push(url);if(calls.length===1)throw Error('offline');return {mission:{title:'test'}};});
  await fallback.load();assert.equal(calls.length,2);assert.ok(fallback.events.some(x=>x[0]==='data'));
  const failed=fixture(async()=>{throw Error('server error');});
  await failed.load();assert.ok(failed.events.some(x=>x[0]==='error'&&x[1]==='server error'));assert.equal(failed.inFlight.current,false);
  let finish, count=0;
  const pending=fixture(()=>{count++;return new Promise(resolve=>{finish=resolve;});});
  const running=pending.load();await pending.load();assert.equal(count,1,'repeat load is coalesced');
  pending.active.current=false;const before=pending.events.length;finish({targets:[]});await running;
  assert.equal(pending.events.length,before,'unmounted screen receives no updates');
  assert.equal(pending.inFlight.current,false);
  console.log('PASS daily mission: primary, fallback, errors, repeat taps, unmount');
})().catch(error=>{console.error(error);process.exitCode=1;});

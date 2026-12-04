const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/MyAllowedLinesScreen.js'),'utf8');
const start=source.indexOf('  const refresh=async()=>'),end=source.indexOf('  useEffect(',start);
const make=new Function('lineEpoch','setLoading','refreshAllowedLines','user','setLines','setError','readGeofences',source.slice(start,end)+';return refresh;');
(async()=>{
 const epoch={current:0},pending=[],events=[];
 const refresh=make(epoch,x=>events.push(['loading',x]),()=>new Promise(resolve=>pending.push(resolve)),{id:1},x=>events.push(['lines',x]),x=>events.push(['error',x]),async current=>{assert.equal(current(),true);});
 const old=refresh(),latest=refresh();pending[1](['current']);await latest;const n=events.length;pending[0](['stale']);await old;assert.equal(events.length,n,'old response must not change any state');assert.deepEqual(events.find(x=>x[0]==='lines')[1],['current']);
 const leaving=refresh();epoch.current++;const before=events.length;pending[2](['late']);await leaving;assert.equal(events.length,before,'unmounted response ignored');
 assert.match(source,/source=\{mapSource\}/);assert.match(source,/const mapSource=useMemo/);assert.match(source,/if\(isCurrent\(\)&&Number\(saved\?\.user_id\)/);
 console.log('PASS allowed lines: stale refresh/unmount ignored, scoped geometry guard, stable WebView source');
})().catch(error=>{console.error(error);process.exitCode=1;});

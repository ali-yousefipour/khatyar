const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/screens/StationCaptureV5Screen.js'),'utf8');
const fn=source.match(/export function stationAccuracy\(value\)\{([\s\S]*?)\n\}/);
assert.ok(fn);
const normalize=new Function('value',fn[1]);
for(const [input,expected] of [['12.50',12.5],[12.5,12.5],['0',0],[null,null],['',null],['invalid',null],[-1,null]]){
 const value=normalize(input);assert.equal(value,expected);
 if(value!==null)assert.doesNotThrow(()=>value.toFixed(1));
}
assert.match(source,/accuracy:stationAccuracy\(d\.accuracy_m\)/);
console.log('PASS station edit: decimal strings, numbers, zero, null and malformed accuracy render safely');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../tools/panel_source.jsx'), 'utf8');
const bundle = fs.readFileSync(path.join(__dirname, '../app/assets/panel.bundle.js'), 'utf8');
const getCollector = text => {
  const start = text.indexOf('async function collectAdvancedReport(');
  const end = text.indexOf('function Reporting()', start);
  assert(start >= 0 && end > start);
  return vm.runInNewContext(text.slice(start, end) + '\ncollectAdvancedReport');
};
async function verify(text) {
  const collect = getCollector(text);
  const count = 6503, chunks = [], progress = [];
  const all = await collect(async cursor => {
    const start = cursor ? cursor.id : 0;
    chunks.push(start);
    const end = Math.min(start + 1000, count);
    return { cols: ['نوع فعالیت'], rows: Array.from({length: end-start}, (_,i)=>[start+i,'راننده']), next_cursor: end<count?{id:end}:null };
  }, count => progress.push(count));
  assert.equal(all.rows.length, count);
  assert.equal(new Set(all.rows.map(r => r[0])).size, count);
  assert.equal(all.rows[6502][0], 6502);
  assert.deepEqual(chunks, [0,1000,2000,3000,4000,5000,6000]);
  assert.equal(progress.at(-1), count);
  await assert.rejects(collect(async () => ({cols:[],rows:[]})), /پاسخ کامل/);
  await assert.rejects(collect(async () => ({cols:[],rows:[[1]],next_cursor:{id:5}})), /دریافت کامل/);
  await assert.rejects(collect(async cursor => {if(cursor)throw Error('network');return {cols:[],rows:[[1]],next_cursor:{id:5}};}), /network/);
  let current = true, calls=0;
  const cancelled = await collect(async () => {calls++;current=false;return {cols:[],rows:[[1]],next_cursor:{id:5}};},()=>assert.fail('stale progress'),()=>current);
  assert.equal(cancelled,null);assert.equal(calls,1);
}
(async()=>{
  await verify(source);await verify(bundle);
  assert(source.includes('usePager(shownRows,50)'));
  assert(source.includes('slice.map((r,i)'));
  assert(source.includes('buildAdvancedReportWorkbook(cur.cols,shownRows,meta,logo,window.XLSX)'));
  assert(source.includes('shownRows.map(r=>\x60<tr>'));
  console.log('PASS source and compiled bundle: 6503 rows, pagination, complete export, errors, cursor loop protection, cancellation');
})().catch(err=>{console.error(err);process.exitCode=1;});

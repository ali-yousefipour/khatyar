'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'app/assets/school-complaints-admin.js'),'utf8');
const css=fs.readFileSync(path.join(root,'app/assets/school-complaints-admin.css'),'utf8');
const panel=fs.readFileSync(path.join(root,'tools/panel_source.jsx'),'utf8');
const built=fs.readFileSync(path.join(root,'app/assets/panel.bundle.js'),'utf8');
const access=(js.match(/className:'sc-table',role:'region',tabIndex:0,'aria-label':/g)||[]).length;
assert.equal(access,2,'both complaints list and account table have keyboard-scrollable named regions');
for(const name of ['جدول حساب‌های اختصاصی شکایات','فهرست پرونده‌های شکایات'])
 assert.ok(js.includes(name),'missing table region name '+name);
for(const term of ['sc-responsive-table',"'data-label':'نام'", "'data-label':'کد رهگیری'"])
 assert.ok(js.includes(term),'mobile table cells must preserve visible text labels '+term);
for(const term of ['sc-dashboard-detail-group','sc-chart-drill','sc-view-heading','sc-active-filters','sc-queue-filter','sc-results-heading','sc-loading-panel','sc-wizard-aside'])
 assert.ok(js.includes(term),'complaint workspace is missing the redesigned interaction '+term);
assert.match(js,/aria-current':k===tab\?'page'/,'navigation must identify the active complaint workspace');
assert.match(js,/\(\(step\+1\)\/steps\.length\*100\)/,'wizard progress must include the current step');
assert.match(css, /\.sc-module \.sc-table\[role="region"\]:focus-visible/,'keyboard region requires a visible focus ring');
assert.match(css, /max-width:390px/,'report card labels must work on narrow 320/375 screens');
assert.match(css, /\.sc-module \.sc-worklist-results \.sc-table/,'inbox and report list layout must have its own responsive rules');
for(const term of ['data-fa-number','const fa=v=>','const en=v=>','faChild','sc-process-timeline','sc-process-entry','sc-process-current','sc-process-empty','مرحلهٔ '])
 assert.ok(js.includes(term),'complaint UI is missing Persian digit or process timeline support: '+term);
assert.match(js,/processTimeline\(d\.events\|\|\[\]\)/,'operator complaint details must show the redesigned process timeline');
assert.match(js,/processTimeline\(x\.history\|\|\[\],true\)/,'complainant portal must show the redesigned process timeline');
assert.ok(js.includes('event.status_label||event.status'),'complainant history must render the API status label');
assert.match(css,/\.sc-process-step\.is-latest \.sc-process-entry/,'latest process step must be visually distinct');
assert.match(css,/@media\(max-width:600px\)\{\.sc-process-summary/,'timeline must adapt to mobile screens');
assert.match(css,/\.sc-process-history summary:focus-visible/,'process disclosure must have keyboard focus styling');
const portalJs=fs.readFileSync(path.join(root,'app/assets/school-complaints-portal.js'),'utf8');
const pdfJs=fs.readFileSync(path.join(root,'app/assets/school-complaints-pdf.js'),'utf8');
assert.match(portalJs,/value:fa\(code\[index\]\|\|''\)/,'OTP digits must be displayed in Persian');
assert.match(portalJs,/value:fa\(mobile\)/,'complainant mobile must be displayed in Persian');
assert.match(portalJs,/const digits=value=>/,'login input must normalize localized digits before sending to API');
assert.match(pdfJs,/const write=\(value,size=26,bold=false,color='#203a30'\)=>/,'PDF renderer must preserve its visible text writer');
assert.match(pdfJs,/fa\(value\)/,'PDF visible values must use Persian numerals');
const portal=fs.readFileSync(path.join(root,'app/school-complaints-portal.html'),'utf8');
const html=fs.readFileSync(path.join(root,'app/panel.html'),'utf8');
const version=(content,ext)=>{
 const marker='school-complaints-admin.'+ext+'?v=';
 const start=content.indexOf(marker);
 return start<0?null:content.slice(start+marker.length).match(/^[a-zA-Z0-9._-]+/)?.[0]||null;
};
for (const ext of ['js','css']) {
 const fallback=[panel,built].map(text=>version(text,ext));
 assert.ok(fallback.every(Boolean),'legacy lazy-loader remains versioned: '+ext);
 assert.equal(new Set(fallback).size,1,'source and compiled lazy loader match');
 const active=[html,portal].map(text=>version(text,ext));
 assert.ok(active.every(Boolean),'panel and portal load refreshed complaints asset: '+ext);
 assert.equal(new Set(active).size,1,'panel and portal use same refreshed asset key');
 assert.equal(active[0],'20261229.fa-digits-timeline2','new complaints asset version must be cache-busted');
}
assert.ok(html.indexOf('school-complaints-admin.js?v=20261229.fa-digits-timeline2')<html.indexOf('panel.bundle.js'),
 'refreshed module must load before the compiled panel launcher');
console.log('PASS complaints tables responsive cards, keyboard scroll and versioned modules');

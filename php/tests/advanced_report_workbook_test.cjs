const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const XLSX=require('xlsx');
const root=path.join(__dirname,'..');
const columns=['نام راننده','کد ملی','تعداد دفعات حضور','تعداد روزهای حضور','آخرین حضور'];
const rows=Array.from({length:6503},(_,i)=>[i===0?'=1+2 & <نام>':'راننده '+i,'0012345678',i%8,i%4,'۱۴۰۵/۰۹/۳۰ ۱۳:۲۰']);
const logo=fs.readFileSync(path.join(root,'app/brand-khatyar-loader.png'));
for(const filename of ['tools/panel_source.jsx','app/assets/panel.bundle.js']){
  const source=fs.readFileSync(path.join(root,filename),'utf8');
  const start=source.indexOf('function buildAdvancedReportWorkbook(');
  const end=source.indexOf('function Reporting()',start);
  assert(start>=0&&end>start);
  const build=vm.runInNewContext(source.slice(start,end)+'\nbuildAdvancedReportWorkbook',{TextEncoder});
  const bytes=build(columns,rows,{title:'میزان حضور رانندگان یک خط',scope:'خط ۷۰۰ | ۱۴۰۵/۰۹/۰۱ تا ۱۴۰۵/۰۹/۳۰',details:'۶۵۰۳ ردیف'},logo,XLSX);
  const book=XLSX.read(bytes,{type:'array',cellStyles:true});
  const sheet=book.Sheets[book.SheetNames[0]];
  assert.equal(sheet['!ref'],'A1:E6507');
  assert.equal(sheet.A5.v,rows[0][0]);assert.equal(sheet.A5.f,undefined);
  assert.equal(sheet.B5.v,'0012345678');assert.equal(sheet.B5.t,'s');
  assert.equal(sheet.C5.v,0);assert.equal(sheet.C5.t,'n');
  assert.equal(sheet.A6507.v,rows.at(-1)[0]);
  assert.equal(sheet.A4.v,columns[0]);assert.equal(sheet['!autofilter'].ref,'A4:E6507');
  const zip=XLSX.CFB.read(bytes,{type:'array'});
  const part=name=>{const f=zip.FileIndex.find((_,i)=>zip.FullPaths[i].endsWith('/'+name));assert(f,'Missing '+name);return Buffer.from(f.content);};
  const sheetXML=part('xl/worksheets/sheet1.xml').toString();
  assert.match(sheetXML,/rightToLeft="1"/);assert.match(sheetXML,/ySplit="4"/);
  assert.match(sheetXML,/orientation="landscape"/);assert.match(sheetXML,/<drawing r:id="rId1"\/>/);
  assert.match(part('xl/styles.xml').toString(),/FF087F5B/);assert.match(part('xl/styles.xml').toString(),/Vazirmatn/);
  assert.deepEqual(part('xl/media/khatyar-logo.png'),logo);
  assert.match(part('xl/workbook.xml').toString(),/_xlnm.Print_Titles/);
  const cases=[
    ['حضور رانندگان',['راننده','کد ملی','نوع فعالیت'],[['آزمون','0001234567','بهره‌بردار']]],
    ['تذکرات',['راننده','موضوع','اولویت'],[['آزمون','تذکر','کم']]],
    ['چک‌لیست‌ها',['راننده','پلاک'],[['آزمون','۱۲ الف ۳۴۵']]],
    ['بدهی آبونمان',['شخص','کد ملی','مبلغ(ریال)'],[['آزمون','0001234567','1,234,567']]],
    ['تخلفات عدم صحت‌سنجی حضور',['تاریخ','نام','تخلف'],[['۱۴۰۵/۰۹/۳۰','آزمون','عدم ارسال']]]
  ];
  for(const [title,headers,data] of cases){
    const b=XLSX.read(build(headers,data,{title},null,XLSX),{type:'array'});
    const ws=b.Sheets[b.SheetNames[0]];
    assert.equal(ws.A4.v,headers[0]);assert.equal(ws.A5.v,data[0][0]);
    if(title==='بدهی آبونمان'){assert.equal(ws.C5.v,1234567);assert.equal(ws.C5.t,'n');}
  }
  const empty=XLSX.read(build(columns,[],{title:'گزارش خالی'},null,XLSX),{type:'array'});
  assert.equal(empty.Sheets[empty.SheetNames[0]]['!ref'],'A1:E4');
  if(process.env.ADVANCED_REPORT_FIXTURE&&filename.startsWith('tools'))fs.writeFileSync(process.env.ADVANCED_REPORT_FIXTURE,Buffer.from(bytes));
  console.log('PASS '+filename+': six report types, 6503 real rows, RTL, styles, logo, numeric totals, text IDs, literal formulas, print and empty reports');
}

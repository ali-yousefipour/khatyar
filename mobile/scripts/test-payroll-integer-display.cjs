const fs = require('fs');
const assert = require('assert');
const path = require('path');

const root = path.resolve(__dirname, '..', 'src');
const details = fs.readFileSync(path.join(root, 'screens', 'CompanyPayrollHistory.js'), 'utf8');
const slip = fs.readFileSync(path.join(root, 'components', 'PayrollAccessSlip.js'), 'utf8');

const moneyFields = [
  'friday_amount', 'holiday_amount', 'overtime_amount', 'gross',
  'advance', 'insurance', 'tax', 'net', 'bonus', 'severance', 'employer_insurance',
];
for (const field of moneyFields) {
  assert(details.includes("'"+field+"'"), 'Missing whole-money detail field: '+field);
}
assert.match(details, /hiddenDetailFields = new Set\(\[[^\]]*'employer_total'[^\]]*'row'[^\]]*\]\)/,
  'Employer-only totals and row identifiers must not appear as payroll fields');
assert.match(details, /hiddenDetailFields\.has\(String\(field\)\.toLowerCase\(\)\)/,
  'Detail rows must filter hidden fields regardless of casing');
assert.match(details, /integerMoneyFields\.has\(field\)[\s\S]*?moneyText\(detail\.row\.data\?\.\[field\]\)/,
  'Money fields must use integer formatting in detail cells');
assert(slip.includes("isIntegerMoney(control) || String(control.Format || '') !== '@'"));
const aliases = ['friday_amount','holiday_amount','overtime_amount','gross','advance','insurance','tax','net','bonus','severance','employer_insurance'];
for (const field of aliases) assert(slip.includes("'"+field+"'"), 'Missing payslip alias: '+field);

const display = value => {
  const normalized = String(value).trim()
    .replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)))
    .replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
    .replace(/٫/g, '.').replace(/[٬,\s]/g, '');
  return Math.round(Number(normalized)).toLocaleString('fa-IR', {
    maximumFractionDigits: 0, minimumFractionDigits: 0
  });
};
assert.strictEqual(display('۱۲۳۴۵٫۷۸'), '۱۲٬۳۴۶');
assert.strictEqual(display('1,234,567.49'), '۱٬۲۳۴٬۵۶۷');
assert.strictEqual(display('1,234,567.50'), '۱٬۲۳۴٬۵۶۸');
console.log('PASS payroll integer rendering and employer total hiding');

const vm=require('node:vm');
const env=vm.createContext({});
const start=details.indexOf('const integerMoneyFields'), end=details.indexOf('const moneyText',start);
assert(start>=0&&end>start,'detail grouping code located');
vm.runInContext(details.slice(start,end)+';group=detailGroup;',env);
assert.equal(env.group('advance','مساعده/سایر کسورات'),'کسورات');
assert.equal(env.group('insurance','بیمه تامین اجتماعی'),'کسورات');
assert.equal(env.group('tax','مالیات'),'کسورات');
assert.equal(env.group('employer_insurance','بیمه سهم کارفرما'),'هزینه‌های کارفرما');
assert.equal(env.group('daily_wage','دستمزد روزانه'),'حقوق و مزایا');
assert.equal(env.group('friday_hours','ساعت جمعه کاری'),'کارکرد و زمان');
assert.equal(env.group('friday_amount','مبلغ جمعه کاری'),'حقوق و مزایا');
const layout=JSON.parse(fs.readFileSync(path.join(root,'../assets/payroll-access-layout.json'),'utf8'));
const skip=slip.match(/if \((\['کسریماهقبل', 'کسریماهقبلLabel'\]\.includes\(normalized\(control\.Name\)\))\) return null;/);
assert.ok(skip,'print filters the legacy duplicate deductions control and caption');
const normalizer=slip.match(/const normalized = [^\n]+/)[0];
const shouldSkip=new Function('control',normalizer+';return '+skip[1]);
const duplicateControls=layout.controls.filter(c=>shouldSkip(c));
assert.deepEqual(duplicateControls.map(c=>c.Name),['کسری ماه قبل','کسری ماه قبل_Label']);
const advances=layout.controls.filter(c=>c.kind==='TextBox'&&c.ControlSource==='مساعده/سایر کسورات'&&!shouldSkip(c));
assert.equal(advances.length,1,'deductions amount prints exactly once');
assert.equal(advances[0].Name,'مساعده/سایر کسورات');
console.log('PASS payroll deduction classification and removal of duplicated previous-month amount from A5 template');

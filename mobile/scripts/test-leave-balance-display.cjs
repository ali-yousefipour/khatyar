const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/screens/RequestsScreen.js'), 'utf8');
const start = source.indexOf('  const fmt =');
const end = source.indexOf('  const unitSummary', start);
assert.ok(start > 0 && end > start);
const {fmt, fmtDuration, exact} = new Function(source.slice(start, end) + ';return {fmt,fmtDuration,exact};')();
assert.equal(fmt(null, 'روز'), '—', 'missing usage is not unlimited');
assert.equal(fmt(null, 'روز', true), 'نامحدود', 'null remaining is unlimited under the API contract');
assert.equal(fmt(0, 'روز', true), '۰ روز', 'zero remaining stays zero');
assert.equal(fmt('1.5', 'ساعت'), '۱٫۵ ساعت');
for (const value of ['', 'invalid', Infinity]) assert.equal(fmt(value, 'روز'), '—');
assert.equal(fmtDuration(-61), 'منفی ۱ ساعت و ۰۱ دقیقه');
assert.equal(fmtDuration('120'), '۲ ساعت و ۰۰ دقیقه');
assert.equal(fmtDuration(null), '—');
assert.doesNotMatch(source.slice(source.indexOf('function AnnualLeaveStatus'), source.indexOf('const faDigits')), /source_reported_at/);
// WCAG contrast of the actual leave text and pending colors against the card.
const luminance = hex => {
  const rgb = hex.match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
};
const theme = fs.readFileSync(path.join(__dirname, '../src/theme.js'), 'utf8');
const ink = theme.match(/ink:'#([\da-f]+)'/)[1];
const background = source.match(/leaveUnit: \{ backgroundColor: '#([\da-f]+)'/)[1];
const pending = source.match(/leavePending: \{[^\n]*color: '#([\da-f]+)'/)[1];
for (const color of [ink, pending]) assert.ok((luminance(background) + .05) / (luminance(color) + .05) >= 4.5, 'leave text contrast must reach 4.5:1');
console.log('PASS leave balance: missing/zero/unlimited/negative values, no import date, text contrast');

assert.equal(exact({used_month:0.02,used_month_min:1},'used_month','ساعت'),'۰ ساعت و ۰۱ دقیقه');
assert.equal(exact({left_month_min:null},'left_month','ساعت',true),'نامحدود');

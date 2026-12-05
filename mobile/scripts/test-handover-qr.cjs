const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../src/handoverQr.js'),'utf8').replace(/^export /gm,'');
const context={};vm.runInNewContext(source+'\nthis.qr={handoverQrSvg,handoverQrHtml};',context);
// Independent qrcode 8.2 reference: forced byte mode, version 4-L, mask 0, no border.
const fixtures=[['a'.repeat(48),'1f01c6742c382a81d2b5e87d4a043a6d13b49345a7f6278da5b919eb611d1d3b'],['0'.repeat(48),'5fc40ca1ee6c95a6ac507dba180ae8a75b89caf4d8bd13bf3bb60190852b7a22'],['0123456789abcdef'.repeat(3),'509975c3114324f66b5e2f6074f9367cf5e02cbbce13f0917fc1a92448ed6717']];
for(const [token,expected] of fixtures){
 const payload='SHIFT_HANDOVER:'+token,svg=context.qr.handoverQrSvg(payload),matrix=Array.from({length:33},()=>Array(33).fill('0'));
 for(const m of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)){const x=+m[1]-4,y=+m[2]-4;assert(x>=0&&x<33&&y>=0&&y<33);matrix[y][x]='1';}
 assert.equal(crypto.createHash('sha256').update(matrix.flat().join('')).digest('hex'),expected,'real ISO QR modules including parity match independent encoder');
 const html=context.qr.handoverQrHtml(payload);assert(!html.includes('qrserver'));assert(html.includes('Content-Security-Policy'));assert(!html.includes('<script'));assert(!html.includes('<img'));
}
assert.throws(()=>context.qr.handoverQrSvg('<script>'),/معتبر/);
assert.throws(()=>context.qr.handoverQrSvg('SHIFT_HANDOVER:'+'a'.repeat(49)),/معتبر/);
const screen=fs.readFileSync(path.join(__dirname,'../src/screens/CheckInScreen.js'),'utf8');
assert.match(screen,/Text as NativeText/,'opaque token bypasses numeric localization');
assert.match(screen,/<NativeText selectable style=\{\[s\.qrCode,\{writingDirection:'ltr'\}\]\}>\{handover\.qr \|\| handover\.token\}<\/NativeText>/,'copyable handover credential retains original ASCII and LTR order');
console.log('PASS local handover QR: three independent reference matrices, quiet zone, invalid tokens and network-free HTML');

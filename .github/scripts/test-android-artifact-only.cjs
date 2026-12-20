const fs=require('node:fs'),assert=require('node:assert/strict');
const workflow=fs.readFileSync(require('node:path').join(__dirname,'../workflows/build-android-myket.yml'),'utf8');
const steps=workflow.split('      - name: ');
const names=['Verify public releases publishing permission is configured','Confirm matching backend deployment before APK publication','Publish verified APK to public khatyar-releases'];
for(const name of names){
  const step=steps.find(s=>s.startsWith(name+'\n')||s.startsWith(name+'\r\n'));
  assert.ok(step,name);
  const expression=step.match(/^        if: (.+)$/m)?.[1];assert.ok(expression,name+' must be gated');
  const evaluate=new Function('github','inputs','startsWith','return '+expression)
  const startsWith=(value,prefix)=>String(value??'').startsWith(prefix);
  assert.equal(evaluate({event_name:'workflow_dispatch',ref:'refs/heads/main'},{artifact_only:true},startsWith),false,name+' must not run for acceptance artifacts');
  assert.equal(evaluate({event_name:'workflow_dispatch',ref:'refs/heads/main'},{artifact_only:false},startsWith),true,name+' retains explicit publication behavior');
  assert.equal(evaluate({event_name:'push',ref:'refs/heads/main',event:{head_commit:{message:'ci(android-release): publish'}}},{},startsWith),true,name+' retains release-commit behavior');
  assert.equal(evaluate({event_name:'push',ref:'refs/heads/main',event:{head_commit:{message:'ci(android-candidate): acceptance'}}},{},startsWith),false,name+' must not run for candidate pushes');
}
const job=workflow.match(/^    if: (.+)$/m)?.[1];
assert.ok(job?.includes("ci(android-candidate):"),'candidate push triggers signed build');
const upload=steps.find(s=>s.startsWith('Upload Myket signed APK'));
assert.ok(upload?.includes('actions/upload-artifact@v4'),'private artifact must be uploaded independently of public release');
assert.ok(!/^        if:/m.test(upload),'artifact upload must not depend on publication');
console.log('PASS Android artifact-only build skips public steps and preserves private artifact upload');

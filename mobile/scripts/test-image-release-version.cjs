'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const pkg=JSON.parse(fs.readFileSync(path.join(root,'mobile/package.json'),'utf8'));
const lock=JSON.parse(fs.readFileSync(path.join(root,'mobile/package-lock.json'),'utf8'));
const config=require('../app.config.js')({config:{}});
const api=fs.readFileSync(path.join(root,'php/app/index.php'),'utf8');
assert.equal(pkg.version,'2.0.37','release candidate version');
assert.equal(lock.version,pkg.version,'lock version follows npm manifest');
assert.equal(lock.packages[''].version,pkg.version,'lock root version follows manifest');
assert.equal(config.version,pkg.version,'Android app semantic version');
assert.equal(config.android.versionCode,20037,'Android versionCode increments monotonically');
assert.match(api,new RegExp("\\$siteV = '"+pkg.version.replaceAll('.','\\.')+"'; \\$appV = '"+pkg.version.replaceAll('.','\\.')+"';"),
  'production health must match Android release gate');
assert.ok(api.includes("'version' => '"+pkg.version+"'"),'Persian change log version');
assert.ok(api.includes("'api_build' => '2026-11-30-v"+pkg.version+"-image-pipeline'"),'backend image release identifier');
console.log('PASS 2.0.37 version parity: NPM, lockfile, Android build 20037, PHP health, changelog');

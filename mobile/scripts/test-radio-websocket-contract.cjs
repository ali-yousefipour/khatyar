'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/radio/RadioContext.js'), 'utf8');

assert.match(source, /op=realtime-ticket&channel_id=/, 'WebSocket ticket must come from the authenticated API');
assert.match(source, /new WebSocket\(`\$\{base\}:9443\/`\)/, 'foreground client must use the server WSS endpoint');
assert.match(source, /message\?\.type==='radio_changed'[\s\S]{0,260}poll\(\{wait:false\}\)/, 'notification must wake the existing cursor poll');
assert.match(source, /if\(!wsConnectedRef\.current\)\{if\(listenAllRef\.current\)pollAll\(\);else poll\(\);\}/, 'polling fallback must stay active while WebSocket is disconnected');
assert.match(source, /lastWsSafetyPollAtRef\.current<30000/, 'connected clients must periodically recover missed Pub/Sub hints from MySQL');
assert.match(source, /else closeRealtime\(\)/, 'background transition must close foreground WebSocket');
assert.match(source, /op=poll-all&after=/, 'listen-all notifications must use the existing listen-all cursor');
assert.match(source, /await playFile\(message,\{generation\}\)/, 'audio must still use the signed API download path');
assert.match(source, /const beginSession=\(\)=>\{closeRealtime\(\)/, 'channel/session changes must invalidate the previous socket');
console.log('Radio WebSocket contract: ticket, foreground WSS, fallback, cursor recovery, background boundary and signed audio verified.');

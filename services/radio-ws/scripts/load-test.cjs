'use strict';
const crypto = require('node:crypto');
const { createClient } = require('redis');
const WebSocket = require('ws');

const endpoint = process.env.KHATYAR_RADIO_WS_URL || 'wss://94.184.25.243:9443/';
const clientsN = Math.max(1, Math.min(24, Number(process.env.KHATYAR_RADIO_TEST_CLIENTS || 24)));
const eventsN = Math.max(1, Math.min(100, Number(process.env.KHATYAR_RADIO_TEST_EVENTS || 30)));
const redis = createClient({ url: 'redis://127.0.0.1:6379' });
const percentile = (values, p) => values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.ceil(values.length*p)-1)] || 0;

function waitHint(ws, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => done(new Error('notification timeout')), timeoutMs);
    const onMessage = raw => { try { if (JSON.parse(raw.toString()).type === 'radio_changed') done(null); } catch {} };
    const done = error => { clearTimeout(timer); ws.off('message', onMessage); if (error) reject(error); else resolve(); };
    ws.on('message', onMessage);
  });
}

async function openClient(i) {
  const ticket = crypto.randomBytes(24).toString('hex');
  const grant = { user_id: 900000 + i, device_id: `load-${i}`, device_type: 'android', listen_all: false, channels: [1], expires_at: Math.floor(Date.now()/1000)+45 };
  const stored = await redis.set(`khatyar:radio:ticket:${ticket}`, JSON.stringify(grant), { EX: 45, NX: true });
  if (stored !== 'OK') throw new Error('could not issue synthetic load ticket');
  const ws = new WebSocket(endpoint, { handshakeTimeout: 5000, perMessageDeflate: false });
  await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  ws.send(JSON.stringify({type:'auth',ticket}));
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('auth-ready timeout')),5000);
    const onMessage=raw=>{try{if(JSON.parse(raw.toString()).type==='ready'){clearTimeout(timer);ws.off('message',onMessage);resolve();}}catch{}};
    ws.on('message',onMessage);
  });
  return ws;
}

(async()=>{
  await redis.connect();
  const clients=[];
  try {
    const connectStarted=performance.now();
    clients.push(...await Promise.all(Array.from({length:clientsN},(_,i)=>openClient(i))));
    const connectMs=performance.now()-connectStarted;const latencies=[];
    for(let i=0;i<eventsN;i++){
      const waits=clients.map(ws=>waitHint(ws));const started=performance.now();
      await redis.publish('khatyar:radio:events',JSON.stringify({channel_id:1,message_id:990000+i}));
      await Promise.all(waits);latencies.push(performance.now()-started);
    }
    const memory=process.memoryUsage();
    process.stdout.write(JSON.stringify({clients:clients.length,events:eventsN,deliveries:clients.length*eventsN,connect_ms:Math.round(connectMs),delivery_latency_ms:{p50:Math.round(percentile(latencies,.50)),p95:Math.round(percentile(latencies,.95)),max:Math.round(Math.max(...latencies))},test_process_rss_mib:Math.round(memory.rss/1048576),note:'Synthetic Redis/WebSocket delivery only; excludes PHP, MySQL, audio download, Android playback, and external firewall.'},null,2)+'\n');
  } finally { for(const ws of clients)ws.close();await redis.quit(); }
})().catch(error=>{process.stderr.write(`radio ws load test failed: ${error.message}\n`);process.exitCode=1;});

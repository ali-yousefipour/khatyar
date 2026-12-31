'use strict';

const fs = require('node:fs');
const https = require('node:https');
const { createClient } = require('redis');
const { WebSocket, WebSocketServer } = require('ws');

const EVENT_CHANNEL = 'khatyar:radio:events';
const TICKET_PREFIX = 'khatyar:radio:ticket:';
const MAX_CLIENTS = Math.max(1, Math.min(64, Number(process.env.KHATYAR_RADIO_WS_MAX_CLIENTS || 24)));

function validGrant(grant, now = Math.floor(Date.now() / 1000)) {
  return !!grant && Number.isSafeInteger(grant.user_id) && grant.user_id > 0 &&
    ['android', 'web'].includes(grant.device_type) && typeof grant.device_id === 'string' &&
    grant.device_id.length > 0 && Number.isSafeInteger(grant.expires_at) && grant.expires_at > now &&
    Array.isArray(grant.channels) && grant.channels.length > 0 && grant.channels.length <= 500 &&
    grant.channels.every(id => Number.isSafeInteger(id) && id > 0) &&
    (grant.listen_all === true || grant.listen_all === false);
}

function grantMatches(grant, channelId) {
  return !!grant && grant.channels.includes(channelId);
}

async function consumeTicket(redis, ticket, now = Math.floor(Date.now() / 1000)) {
  if (typeof ticket !== 'string' || !/^[a-f0-9]{48}$/.test(ticket)) return null;
  try {
    const encoded = await redis.getDel(TICKET_PREFIX + ticket);
    if (!encoded) return null;
    const grant = JSON.parse(encoded);
    return validGrant(grant, now) ? grant : null;
  } catch { return null; }
}

function createRadioServer({ redis, tls, maxClients = MAX_CLIENTS, now = () => Math.floor(Date.now() / 1000) }) {
  const server = https.createServer(tls, (req, res) => {
    if (req.url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end('ok\n'); return; }
    res.writeHead(404, { 'content-type': 'text/plain', 'cache-control': 'no-store' }); res.end('not found\n');
  });
  const wss = new WebSocketServer({ server, maxPayload: 1024, perMessageDeflate: false });
  const clients = new Set();
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (client.ws.readyState !== WebSocket.OPEN) continue;
      if (client.alive === false) { client.ws.terminate(); continue; }
      client.alive = false;
      try { client.ws.ping(); } catch { client.ws.terminate(); }
    }
  }, 15000);
  heartbeat.unref?.();

  wss.on('connection', ws => {
    if (clients.size >= maxClients) { ws.close(1013, 'busy'); return; }
    const client = { ws, grant: null, authTimer: null, alive: true };
    clients.add(client);
    ws.on('pong', () => { client.alive = true; });
    client.authTimer = setTimeout(() => ws.close(4401, 'ticket required'), 5000);
    client.authTimer.unref?.();
    ws.on('message', async raw => {
      if (client.grant) { ws.close(1008, 'auth only'); return; }
      let data;
      try { data = JSON.parse(raw.toString()); } catch { ws.close(1008, 'invalid auth'); return; }
      if (data?.type !== 'auth' || typeof data.ticket !== 'string' || !/^[a-f0-9]{48}$/.test(data.ticket)) { ws.close(1008, 'invalid auth'); return; }
      try {
        const grant = await consumeTicket(redis, data.ticket, now());
        if (!grant) { ws.close(4401, 'invalid ticket'); return; }
        client.grant = grant;
        clearTimeout(client.authTimer);
        const lifeMs = Math.max(1, (grant.expires_at - now()) * 1000);
        const expiry = setTimeout(() => ws.close(4401, 'ticket expired'), lifeMs);
        expiry.unref?.();
        ws.once('close', () => clearTimeout(expiry));
        ws.send(JSON.stringify({ type: 'ready', expires_at: grant.expires_at }));
      } catch { ws.close(1011, 'auth unavailable'); }
    });
    ws.on('close', () => { clearTimeout(client.authTimer); clients.delete(client); });
    ws.on('error', () => { clearTimeout(client.authTimer); clients.delete(client); });
  });

  return {
    server, wss, clients,
    publishHint(payload) {
      if (!payload || !Number.isSafeInteger(payload.channel_id) || payload.channel_id < 1 ||
          !Number.isSafeInteger(payload.message_id) || payload.message_id < 1) return 0;
      let sent = 0;
      for (const client of clients) {
        if (!client.grant || client.ws.readyState !== WebSocket.OPEN || !grantMatches(client.grant, payload.channel_id)) continue;
        try { client.ws.send('{"type":"radio_changed"}'); sent++; } catch { client.ws.terminate(); }
      }
      return sent;
    },
    closeClients() { for (const client of clients) client.ws.close(1012, 'redis reconnect'); },
    close() { clearInterval(heartbeat); for (const c of clients) c.ws.close(1001, 'service stopping'); wss.close(); server.close(); },
  };
}

async function main() {
  const certPath = process.env.KHATYAR_RADIO_TLS_CERT;
  const keyPath = process.env.KHATYAR_RADIO_TLS_KEY;
  if (!certPath || !keyPath) throw new Error('TLS certificate paths are required');
  const tls = { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath), minVersion: 'TLSv1.2' };
  const redis = createClient({ url: process.env.KHATYAR_RADIO_REDIS_URL || 'redis://127.0.0.1:6379', socket: { reconnectStrategy: retries => Math.min(retries * 250, 3000) } });
  redis.on('error', () => {});
  await redis.connect();
  const subscriber = redis.duplicate();
  subscriber.on('error', () => {});
  await subscriber.connect();
  const radio = createRadioServer({ redis, tls });
  subscriber.on('reconnecting', () => radio.closeClients());
  subscriber.on('end', () => radio.closeClients());
  await subscriber.subscribe(EVENT_CHANNEL, raw => {
    try { radio.publishHint(JSON.parse(raw)); } catch { /* Malformed or stale hints carry no user data. */ }
  });
  const port = Math.max(1, Math.min(65535, Number(process.env.KHATYAR_RADIO_WS_PORT || 9443)));
  radio.server.listen(port, process.env.KHATYAR_RADIO_WS_HOST || '0.0.0.0');
  const stop = async () => { radio.close(); await subscriber.quit().catch(() => {}); await redis.quit().catch(() => {}); };
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
}

module.exports = { consumeTicket, createRadioServer, grantMatches, validGrant };
if (require.main === module) main().catch(error => { process.stderr.write(`radio-ws startup failed: ${error.message}\n`); process.exitCode = 1; });

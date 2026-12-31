'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { consumeTicket, grantMatches, validGrant } = require('../server');

const grant = { user_id: 12, device_id: 'device-safe', device_type: 'android', listen_all: false, channels: [4, 9], expires_at: 500 };

test('ticket grant is bounded, typed, and unexpired', () => {
  assert.equal(validGrant(grant, 499), true);
  assert.equal(validGrant(grant, 500), false);
  assert.equal(validGrant({ ...grant, user_id: '12' }, 499), false);
  assert.equal(validGrant({ ...grant, channels: [0] }, 499), false);
  assert.equal(validGrant({ ...grant, device_type: 'unknown' }, 499), false);
});

test('notification delivery only matches a granted channel', () => {
  assert.equal(grantMatches(grant, 4), true);
  assert.equal(grantMatches(grant, 5), false);
  assert.equal(grantMatches(grant, 9), true);
});

test('ticket is consumed once and malformed grants are rejected', async () => {
  const key = 'a'.repeat(48);
  const values = new Map([[`khatyar:radio:ticket:${key}`, JSON.stringify(grant)]]);
  const redis = { async getDel(name) { const value = values.get(name) || null; values.delete(name); return value; } };
  assert.deepEqual(await consumeTicket(redis, key, 499), grant);
  assert.equal(await consumeTicket(redis, key, 499), null);
  assert.equal(await consumeTicket(redis, 'short', 499), null);
});

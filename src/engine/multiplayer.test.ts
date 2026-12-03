import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWebSocketUrl, createSharedWorldSnapshot } from './multiplayer';

test('keeps same-origin WebSocket connections as the default', () => {
  assert.equal(
    buildWebSocketUrl(undefined, { protocol: 'http:', host: 'localhost:3000' }),
    'ws://localhost:3000/ws'
  );
  assert.equal(
    buildWebSocketUrl('', { protocol: 'https:', host: 'game.example' }),
    'wss://game.example/ws'
  );
});

test('builds a WebSocket endpoint from a LAN address and port', () => {
  assert.equal(
    buildWebSocketUrl('192.168.1.25:3000', { protocol: 'http:', host: 'localhost:3000' }),
    'ws://192.168.1.25:3000/ws'
  );
  assert.equal(
    buildWebSocketUrl('https://game.example:8443', { protocol: 'https:', host: 'app.example' }),
    'wss://game.example:8443/ws'
  );
});

test('rejects unsafe or malformed server addresses', () => {
  const location = { protocol: 'http:', host: 'localhost:3000' };

  assert.throws(() => buildWebSocketUrl('javascript:alert(1)', location), /valid server address/);
  assert.throws(() => buildWebSocketUrl('http://user:pass@host:3000', location), /without a username or password/);
  assert.throws(() => buildWebSocketUrl('http://host:3000/other', location), /WebSocket path is added automatically/);
  assert.throws(
    () => buildWebSocketUrl('http://192.168.1.25:3000', { protocol: 'https:', host: 'app.example' }),
    /secure WebSocket server/
  );
});

test('creates a detached snapshot of the shared world fields', () => {
  const world = {
    day: 4,
    timeOfDay: 0.6,
    weather: 'rain' as const,
    tileOverrides: [{ tx: 2, ty: 3, tile: 'wood_floor' as const, hp: 12, maxHp: 20 }],
    crops: [{ tx: 4, ty: 5, type: 'wheat' as const, stage: 2, growthProgress: 0.3, watered: true }],
    depletedNodes: { 'node-1': 8 },
  };

  const snapshot = createSharedWorldSnapshot(world);
  world.tileOverrides[0].hp = 1;
  world.crops[0].stage = 4;
  world.depletedNodes['node-1'] = 12;

  assert.deepEqual(snapshot, {
    day: 4,
    timeOfDay: 0.6,
    weather: 'rain',
    tileOverrides: [{ tx: 2, ty: 3, tile: 'wood_floor', hp: 12, maxHp: 20 }],
    crops: [{ tx: 4, ty: 5, type: 'wheat', stage: 2, growthProgress: 0.3, watered: true }],
    depletedNodes: { 'node-1': 8 },
  });
});

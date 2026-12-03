import assert from 'node:assert/strict';
import test from 'node:test';
import { isPlayerKillSource } from './combatRewards';

test('only player-attributed kills qualify for player XP and faction rewards', () => {
  assert.equal(isPlayerKillSource('player'), true);
  assert.equal(isPlayerKillSource('colonist'), false);
  assert.equal(isPlayerKillSource('player_tower'), false);
  assert.equal(isPlayerKillSource('village_tower'), false);
  assert.equal(isPlayerKillSource('hunter'), false);
  assert.equal(isPlayerKillSource('guard'), false);
  assert.equal(isPlayerKillSource('predator'), false);
});

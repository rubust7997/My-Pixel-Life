import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceVirtualCaravanPosition,
  CARAVAN_SIMULATION_RADIUS_TILES,
  CARAVAN_VIRTUAL_BLOCK_TILES,
  getNearbyCaravanToMaterialize,
  getCaravanVirtualBlock,
  isCaravanNearPlayer,
} from './caravanSimulation';
import { TILE_SIZE } from './worldGen';

test('simulates caravans within the nearby-world radius, including its boundary', () => {
  const radius = CARAVAN_SIMULATION_RADIUS_TILES * TILE_SIZE;

  assert.equal(isCaravanNearPlayer({ x: radius, y: 0 }, 0, 0), true);
  assert.equal(isCaravanNearPlayer({ x: radius + 1, y: 0 }, 0, 0), false);
  assert.equal(isCaravanNearPlayer({ x: radius / 2, y: radius / 2 }, 0, 0), true);
});

test('advances virtual caravans toward their destination without overshooting', () => {
  assert.deepEqual(advanceVirtualCaravanPosition(0, 0, 300, 400, 100), {
    x: 60,
    y: 80,
    arrived: false,
  });
  assert.deepEqual(advanceVirtualCaravanPosition(0, 0, 30, 40, 100), {
    x: 30,
    y: 40,
    arrived: true,
  });
});

test('tracks a caravan using coarse 16-tile world blocks', () => {
  assert.deepEqual(
    getCaravanVirtualBlock(CARAVAN_VIRTUAL_BLOCK_TILES * TILE_SIZE, 0),
    { x: 1, y: 0 }
  );
});

test('uses the coarse block location to materialize a distant caravan as the player approaches', () => {
  const blockCenter = (CARAVAN_VIRTUAL_BLOCK_TILES * TILE_SIZE) / 2;
  const caravan = {
    x: 0,
    y: 0,
    virtualized: true,
    virtualBlockX: 1,
    virtualBlockY: 0,
  };

  assert.equal(isCaravanNearPlayer(caravan, blockCenter * 3, blockCenter), true);
});

test('materializes only the nearest nearby traveling caravan', () => {
  const caravans = [
    { id: 'loading', status: 'loading', x: 8, y: 0 },
    { id: 'traveling-far', status: 'traveling_outbound', x: 100, y: 0 },
    { id: 'traveling-near', status: 'traveling_return', x: 40, y: 0 },
  ] as const;

  assert.equal(getNearbyCaravanToMaterialize(caravans, 0, 0), 'traveling-near');
});

test('uses the nearest loading caravan when no traveler is nearby', () => {
  const caravans = [
    { id: 'loading-far', status: 'loading', x: 100, y: 0 },
    { id: 'loading-near', status: 'loading', x: 8, y: 0 },
  ] as const;

  assert.equal(getNearbyCaravanToMaterialize(caravans, 0, 0), 'loading-near');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { findNearestWalkableAdjacentTile } from './floorNavigation';
import type { TileType } from '../types/game';

test('finds a walkable arrival beside the stairs instead of spawning in furniture', () => {
  const width = 7;
  const height = 7;
  const tiles = new Array<TileType>(width * height).fill('wood_floor');
  const stairsX = 4;
  const stairsY = 2;
  tiles[stairsY * width + stairsX] = 'stairs_down';
  tiles[stairsY * width + stairsX - 1] = 'bookshelf';

  const arrival = findNearestWalkableAdjacentTile(
    { width, height, tiles },
    stairsX,
    stairsY,
    (tile) => tile === 'bookshelf' || tile === 'stairs_down' || tile === 'stairs_up'
  );

  assert.deepEqual(arrival, { tx: 4, ty: 1 });
});

test('returns no arrival when every interior tile is blocked', () => {
  const width = 5;
  const height = 5;
  const tiles = new Array<TileType>(width * height).fill('stone_wall');

  assert.equal(
    findNearestWalkableAdjacentTile({ width, height, tiles }, 2, 2, () => true),
    null
  );
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { findNearestWalkableAdjacentTile } from './floorNavigation';
import {
  detectExteriorBuildingWall,
  generateBuildingFloorLayout,
  getBuildingInteriorSpec,
  INTERIOR_LAYOUT_VERSION,
  isBuildingWallTile,
  syncInteriorFloorWalls,
  type InteriorBuildingKind,
} from './interiorLayouts';
import { InfiniteWorldStore, isTileSolid } from './worldGen';
import { REGION_ORDER } from './regions';
import { getStorageContainerMeta, isStorageContainerTile } from './simulation';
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

const VILLAGE_BUILDING_KINDS: InteriorBuildingKind[] = [
  'hall',
  'smithy',
  'millhouse',
  'cottage',
  'sawmill',
  'tannery',
  'storehouse',
  'apothecary',
  'butchery',
  'fishery',
  'tavern',
  'brewery',
];

const INTERACTIVE_FIXTURES = new Set<TileType>([
  'chest',
  'dungeon_chest',
  'cupboard',
  'bookshelf',
  'weapon_rack',
  'grain_sacks',
  'salting_barrel',
  'bed',
  'stairs_up',
  'stairs_down',
  'forge',
  'anvil',
  'smelter',
  'hearth',
  'campfire',
  'bakery_oven',
  'mill',
  'carpenter_bench',
  'mason_bench',
  'tanning_vat',
  'loom_bench',
  'butcher_block',
  'smoke_rack',
  'drying_rack',
  'brewing_vat',
  'apiary',
  'apothecary_bench',
  'mirror',
  'alchemy_altar',
  'guild_board',
  'oak_bench',
  'oak_stool',
]);

function bfsWalkable(width: number, height: number, tiles: TileType[], startX: number, startY: number): Set<number> {
  const visited = new Set<number>();
  const startIdx = startY * width + startX;
  const isPassable = (x: number, y: number) => {
    if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1) return false;
    const t = tiles[y * width + x];
    return !isTileSolid(t) && t !== 'door';
  };
  if (!isPassable(startX, startY)) return visited;
  const queue: Array<[number, number]> = [[startX, startY]];
  visited.add(startIdx);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      const idx = ny * width + nx;
      if (!visited.has(idx) && isPassable(nx, ny)) {
        visited.add(idx);
        queue.push([nx, ny]);
      }
    }
  }
  return visited;
}

test('all 12 village building kinds generate multi-room partitioned, fully reachable interiors', () => {
  for (const kind of VILLAGE_BUILDING_KINDS) {
    const spec = getBuildingInteriorSpec(kind);
    const floorsToCheck = spec.hasSecondFloor ? [1, 2] : [1];
    let stairsUpCoord: { x: number; y: number } | null = null;

    for (const floor of floorsToCheck) {
      const fm = generateBuildingFloorLayout(floor, kind);
      assert.equal(fm.layoutVersion, INTERIOR_LAYOUT_VERSION, `${kind} F${floor} layoutVersion`);

      let interiorWallCount = 0;
      let totalWalkable = 0;
      let startX = Math.floor(fm.width / 2);
      let startY = fm.height - 2;
      let stairsDownCoord: { x: number; y: number } | null = null;

      for (let y = 1; y < fm.height - 1; y++) {
        for (let x = 1; x < fm.width - 1; x++) {
          const t = fm.tiles[y * fm.width + x];
          assert.notEqual(t, 'door', `${kind} F${floor} must not place interior door at (${x},${y})`);
          if (t === 'wood_wall' || t === 'stone_wall' || t === 'brick_wall') {
            interiorWallCount++;
          }
          if (!isTileSolid(t)) {
            totalWalkable++;
          }
          if (floor === 1 && t === 'stairs_up') stairsUpCoord = { x, y };
          if (floor === 2 && t === 'stairs_down') stairsDownCoord = { x, y };
        }
      }

      assert.ok(interiorWallCount >= 2, `${kind} F${floor} should have interior partition walls (got ${interiorWallCount})`);

      if (floor === 1) {
        const doorTile = fm.tiles[(fm.height - 1) * fm.width + Math.floor(fm.width / 2)];
        assert.equal(doorTile, 'door', `${kind} F1 should have south exterior door`);
      } else {
        assert.ok(stairsUpCoord, `${kind} F1 should have stairs_up`);
        assert.ok(stairsDownCoord, `${kind} F2 should have stairs_down`);
        assert.deepEqual(stairsDownCoord, stairsUpCoord, `${kind} F1/F2 stairs should align`);
        const arrival = findNearestWalkableAdjacentTile(fm, stairsDownCoord.x, stairsDownCoord.y, (t) =>
          isTileSolid(t) || t === 'stairs_down' || t === 'stairs_up'
        );
        assert.ok(arrival, `${kind} F2 stairs_down must have a walkable arrival tile`);
        startX = arrival.tx;
        startY = arrival.ty;
      }

      const reachable = bfsWalkable(fm.width, fm.height, fm.tiles, startX, startY);
      assert.equal(
        reachable.size,
        totalWalkable,
        `${kind} F${floor} has disconnected walkable tile(s): reachable ${reachable.size} / ${totalWalkable}`
      );

      for (let y = 1; y < fm.height - 1; y++) {
        for (let x = 1; x < fm.width - 1; x++) {
          const t = fm.tiles[y * fm.width + x];
          if (!INTERACTIVE_FIXTURES.has(t)) continue;
          const adjReachable =
            reachable.has(y * fm.width + x) ||
            reachable.has(y * fm.width + (x + 1)) ||
            reachable.has(y * fm.width + (x - 1)) ||
            reachable.has((y + 1) * fm.width + x) ||
            reachable.has((y - 1) * fm.width + x);
          assert.ok(
            adjReachable,
            `${kind} F${floor} interactive fixture "${t}" at (${x},${y}) has no orthogonally reachable tile`
          );
        }
      }
    }
  }
});

test('player custom house keeps open-plan layout with current layoutVersion', () => {
  const fm = generateBuildingFloorLayout(1, 'house');
  assert.equal(fm.layoutVersion, INTERIOR_LAYOUT_VERSION);
  const reachable = bfsWalkable(fm.width, fm.height, fm.tiles, Math.floor(fm.width / 2), fm.height - 2);
  assert.ok(reachable.size > 40, 'player house should remain spacious and walkable');
});

test('all storage-named furniture tiles expose storage container metadata', () => {
  const storageTiles: TileType[] = [
    'chest',
    'dungeon_chest',
    'cupboard',
    'bookshelf',
    'weapon_rack',
    'grain_sacks',
    'salting_barrel',
  ];
  for (const tile of storageTiles) {
    assert.equal(isStorageContainerTile(tile), true, `${tile} should be recognized as a storage tile`);
    const meta = getStorageContainerMeta(tile);
    assert.ok(meta.noun.length > 0 && meta.storageHeading.length > 0 && meta.emptyText.length > 0);
  }
  assert.equal(getStorageContainerMeta('weapon_rack').supportsGearStorage, true);
  assert.equal(getStorageContainerMeta('weapon_rack').supportsCoins, false);
  assert.equal(getStorageContainerMeta('chest').supportsGearStorage, true);
  assert.equal(getStorageContainerMeta('cupboard').supportsCoins, true);
  assert.equal(getStorageContainerMeta('grain_sacks').supportsCoins, false);
  assert.equal(getStorageContainerMeta('salting_barrel').supportsCoins, false);
  assert.equal(isStorageContainerTile('wood_wall'), false);
  assert.equal(isStorageContainerTile('oak_bench'), false);
  assert.equal(isStorageContainerTile('forge'), false);
});

test('interior generation and wall syncing match exterior building wall materials across all five provinces', () => {
  for (const wallMat of ['wood_wall', 'stone_wall', 'brick_wall', 'wood_palisade'] as const) {
    for (const kind of ['hall', 'tavern', 'smithy', 'cottage', 'brewery', 'storehouse'] as const) {
      const fm = generateBuildingFloorLayout(1, kind, {
        width: getBuildingInteriorSpec(kind).width,
        height: getBuildingInteriorSpec(kind).height,
        wallTile: wallMat,
      });
      assert.equal(fm.wallTile, wallMat, `${kind} should record wallTile=${wallMat}`);
      for (let y = 0; y < fm.height; y++) {
        for (let x = 0; x < fm.width; x++) {
          const t = fm.tiles[y * fm.width + x];
          if (isBuildingWallTile(t)) {
            assert.equal(
              t,
              wallMat,
              `${kind} interior wall at (${x},${y}) must match exterior ${wallMat} (got ${t})`
            );
          }
        }
      }
    }
  }

  // Re-skinning an existing unmodified interior updates perimeter and partition walls without moving furniture
  const legacyTavern = generateBuildingFloorLayout(1, 'tavern', {
    width: 17,
    height: 13,
    wallTile: 'stone_wall',
  });
  const doorBefore = legacyTavern.tiles[(legacyTavern.height - 1) * legacyTavern.width + 8];
  assert.equal(syncInteriorFloorWalls(legacyTavern, 'brick_wall'), true);
  assert.equal(legacyTavern.wallTile, 'brick_wall');
  assert.equal(legacyTavern.tiles[(legacyTavern.height - 1) * legacyTavern.width + 8], doorBefore);
  for (const t of legacyTavern.tiles) {
    if (isBuildingWallTile(t)) {
      assert.equal(t, 'brick_wall');
    }
  }

  // Every stamped building across all 5 provinces records its exterior wall and detects the exact same material
  for (const regionId of REGION_ORDER) {
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);
    assert.ok(store.buildingWalls.size > 0, `expected buildingWalls in ${regionId}`);
    for (const [doorKey, recordedWall] of store.buildingWalls.entries()) {
      const [dtx, dty] = doorKey.split(',').map(Number);
      const detected = detectExteriorBuildingWall(
        dtx,
        dty,
        (wx, wy) => store.getTile(wx, wy),
        recordedWall
      );
      assert.equal(
        detected,
        recordedWall,
        `${regionId} building at (${dtx},${dty}) detected ${detected} vs recorded ${recordedWall}`
      );
    }
  }
});


import test from 'node:test';
import assert from 'node:assert/strict';
import { getRegionDef, REGION_ORDER } from './regions';
import { InfiniteWorldStore, isTileSolid } from './worldGen';
import {
  buildRegionFlattenZones,
  buildSmoothedChunkElevation,
  canRenderCliffOnTile,
  canTraverseElevationStep,
  CliffDir,
  drawHillElevationOverlay,
  findNearestCliffStair,
  getProvinceCliffPalette,
  hasStairOnEdge,
  isCliffMoveBlocked,
  isHillRampTile,
  isLowlandForcedTile,
  isTileElevatable,
  shadeMinimapColorForElevation,
} from './terrainLandscape';
import { getMinimapTileColor } from './minimap';
import { TileType } from '../types/game';

test('all five provinces generate cohesive tier-1 and tier-2 Final Fantasy hill plateaus', () => {
  for (const regionId of REGION_ORDER) {
    const region = getRegionDef(regionId);
    const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, regionId);
    let tier0 = 0;
    let tier1 = 0;
    let tier2 = 0;

    for (let ty = region.bounds.minTy + 6; ty <= region.bounds.maxTy - 6; ty += 2) {
      for (let tx = region.bounds.minTx + 6; tx <= region.bounds.maxTx - 6; tx += 2) {
        const e = store.getElevation(tx, ty);
        if (e === 0) tier0++;
        else if (e === 1) tier1++;
        else if (e === 2) tier2++;
      }
    }

    assert.ok(tier0 > 100, `${regionId} should preserve lowland valleys (got ${tier0})`);
    assert.ok(tier1 > 40, `${regionId} should generate tier-1 hill terraces (got ${tier1})`);
    assert.ok(tier2 > 5, `${regionId} should generate tier-2 high peak ridges (got ${tier2})`);
  }
});

test('settlements, landmarks, Hearth Sanctuary, and region gates sit in flattened lowland basins', () => {
  for (const regionId of REGION_ORDER) {
    const region = getRegionDef(regionId);
    const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, regionId);

    for (const s of region.settlements) {
      for (let dy = -12; dy <= 12; dy += 4) {
        for (let dx = -12; dx <= 12; dx += 4) {
          assert.equal(
            store.getElevation(s.tx + dx, s.ty + dy),
            0,
            `${regionId} settlement ${s.name} should be flat at (${s.tx + dx},${s.ty + dy})`
          );
        }
      }
    }

    for (const lm of region.landmarks) {
      assert.equal(
        store.getElevation(lm.tx, lm.ty),
        0,
        `${regionId} landmark ${lm.name} should be flat`
      );
    }

    for (const g of region.gates) {
      assert.equal(
        store.getElevation(g.tx, g.ty),
        0,
        `${regionId} gate ${g.id} should be flat`
      );
    }
  }
});

test('hydrological tiles flatten to 0 while player-built structures keep plateau height', () => {
  const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, 'suncrest_highlands');
  const region = getRegionDef('suncrest_highlands');

  let hillTile: { tx: number; ty: number; elev: number } | null = null;
  for (let ty = region.bounds.minTy + 10; ty <= region.bounds.maxTy - 10 && !hillTile; ty++) {
    for (let tx = region.bounds.minTx + 10; tx <= region.bounds.maxTx - 10; tx++) {
      const e = store.getElevation(tx, ty);
      if (e >= 1 && store.getTile(tx, ty) !== 'water') {
        hillTile = { tx, ty, elev: e };
        break;
      }
    }
  }
  assert.ok(hillTile, 'Expected at least one elevated tile in suncrest_highlands');

  // Building a campfire atop a plateau should stay elevated instead of punching a cliff crater
  store.setTile(hillTile.tx, hillTile.ty, 'campfire');
  assert.equal(store.getElevation(hillTile.tx, hillTile.ty), hillTile.elev);

  // Digging water/trench forces lowland elevation 0
  store.setTile(hillTile.tx, hillTile.ty, 'water');
  assert.equal(store.getElevation(hillTile.tx, hillTile.ty), 0);

  store.setTile(hillTile.tx, hillTile.ty, 'trench');
  assert.equal(store.getElevation(hillTile.tx, hillTile.ty), 0);
});

test('hill stairways appear automatically on roads crossing cliffs and never step into water', () => {
  const elevMap = (tx: number, ty: number) => (ty <= 5 ? 1 : 0) as 0 | 1 | 2;
  const roadMap = (tx: number, ty: number): TileType => {
    if (tx === 10 && (ty === 5 || ty === 6)) return 'dirt_path';
    if (tx === 14 && ty === 6) return 'water';
    return 'grass';
  };

  assert.equal(isHillRampTile(10, 5, elevMap, roadMap, 1234), true, 'Road climbing terrace must create a stairway');
  assert.equal(isHillRampTile(14, 5, elevMap, roadMap, 1234), false, 'Cliff dropping into water must never place a stairway');

  // Broad plateau rims across the world must spawn deterministic periodic staircases
  let periodicRamps = 0;
  for (let tx = 0; tx < 60; tx++) {
    if (isHillRampTile(tx, 5, elevMap, () => 'grass', 424242)) {
      periodicRamps++;
    }
  }
  assert.ok(periodicRamps >= 4, `Expected periodic 2-tile plateau stairways along wide rim (got ${periodicRamps})`);
});

test('smoothed chunk elevation eliminates isolated single-tile noise spikes', () => {
  const zones = buildRegionFlattenZones('frostfang_reach');
  const chunk = buildSmoothedChunkElevation(4, 4, 16, 98765, 'frostfang_reach', zones);
  for (let y = 1; y < 15; y++) {
    for (let x = 1; x < 15; x++) {
      const c = chunk[y * 16 + x];
      if (c === 0) continue;
      const geNeighbors =
        (chunk[(y - 1) * 16 + x] >= c ? 1 : 0) +
        (chunk[(y + 1) * 16 + x] >= c ? 1 : 0) +
        (chunk[y * 16 + (x - 1)] >= c ? 1 : 0) +
        (chunk[y * 16 + (x + 1)] >= c ? 1 : 0);
      assert.ok(geNeighbors >= 1, `Isolated elevation spike detected at local (${x},${y})`);
    }
  }
});

test('province cliff palettes and topographic minimap shading produce valid distinct contrast', () => {
  const hexRe = /^#[0-9a-f]{6}$/i;
  for (const regionId of REGION_ORDER) {
    const pal = getProvinceCliffPalette(regionId);
    assert.match(pal.rockHi, hexRe);
    assert.match(pal.rockMid, hexRe);
    assert.match(pal.rockDark, hexRe);
    assert.match(pal.turfBase, hexRe);
    assert.match(pal.waterShallow, hexRe);
    assert.match(pal.waterfallCore, hexRe);
  }

  const base = getMinimapTileColor('grass', 'gloomwood', 'overworld');
  const tier1 = getMinimapTileColor('grass', 'gloomwood', 'overworld', 1, false, false);
  const tier2 = getMinimapTileColor('grass', 'gloomwood', 'overworld', 2, false, false);
  const cliff = getMinimapTileColor('grass', 'gloomwood', 'overworld', 1, true, false);
  const ramp = getMinimapTileColor('grass', 'gloomwood', 'overworld', 1, false, true);

  for (const c of [base, tier1, tier2, cliff, ramp]) {
    assert.match(c, hexRe);
  }
  assert.notEqual(tier1, base);
  assert.notEqual(tier2, tier1);
  assert.notEqual(cliff, base);
  assert.notEqual(ramp, cliff);

  const luma = (h: string) =>
    parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16);
  assert.ok(luma(cliff) < luma(base), 'South cliff contour should be darker than lowland');
  assert.ok(luma(tier1) > luma(base), 'Tier 1 plateau should be brighter than lowland');
  assert.ok(luma(tier2) > luma(tier1), 'Tier 2 peak should be brighter than tier 1');
  assert.equal(shadeMinimapColorForElevation(base, 0, false, false), base);
});

test('cliffs block movement where there are no stairs and allow passage on carved stairs', () => {
  // Broad horizontal plateau: ty <= 5 is elev 1, ty >= 6 is elev 0
  const elevMap = (_tx: number, ty: number) => (ty <= 5 ? 1 : 0) as 0 | 1 | 2;
  const tileMap = (tx: number, ty: number): TileType =>
    tx === 20 && (ty === 5 || ty === 6) ? 'dirt_path' : 'grass';

  // Find a guaranteed non-stair south cliff tile near x=20
  let cliffTx = -1;
  for (let tx = 1; tx < 40; tx++) {
    if (!hasStairOnEdge(tx, 5, 'S', elevMap, tileMap, 424242)) {
      cliffTx = tx;
      break;
    }
  }
  assert.ok(cliffTx >= 1, 'Expected at least one un-staired cliff tile');

  // Tile-to-tile step check
  assert.equal(canTraverseElevationStep(cliffTx, 6, cliffTx, 5, elevMap, tileMap, 424242), false);
  assert.equal(canTraverseElevationStep(cliffTx, 5, cliffTx, 6, elevMap, tileMap, 424242), false);
  assert.equal(canTraverseElevationStep(20, 6, 20, 5, elevMap, tileMap, 424242), true);
  assert.equal(canTraverseElevationStep(20, 5, 20, 6, elevMap, tileMap, 424242), true);

  // Pixel hitbox movement blocked at un-staired cliff going up or down
  const cx = cliffTx * 32 + 16;
  assert.equal(
    isCliffMoveBlocked(cx, 6 * 32 + 16, cx, 6 * 32 + 4, 10, elevMap, tileMap, 424242, 32),
    true,
    'Walking north into un-staired cliff must be blocked'
  );
  assert.equal(
    isCliffMoveBlocked(cx, 5 * 32 + 16, cx, 5 * 32 + 28, 10, elevMap, tileMap, 424242, 32),
    true,
    'Walking south off un-staired cliff must be blocked'
  );

  // Pixel hitbox movement allowed smoothly up and down the stair at tx=20
  const sx = 20 * 32 + 16;
  assert.equal(
    isCliffMoveBlocked(sx, 6 * 32 + 16, sx, 6 * 32 + 2, 10, elevMap, tileMap, 424242, 32),
    false,
    'Climbing north up road stair must be allowed'
  );
  assert.equal(
    isCliffMoveBlocked(sx, 6 * 32 + 2, sx, 5 * 32 + 26, 10, elevMap, tileMap, 424242, 32),
    false,
    'Crossing stair seam onto plateau must be allowed'
  );

  // Side-slipping sideways off the stair rail onto an adjacent cliff seam must be blocked
  if (!hasStairOnEdge(19, 5, 'S', elevMap, tileMap, 424242)) {
    assert.equal(
      isCliffMoveBlocked(20 * 32 + 12, 6 * 32, 20 * 32 + 2, 6 * 32, 10, elevMap, tileMap, 424242, 32),
      true,
      'Side-slipping past stair handrail onto sheer cliff must be blocked'
    );
  }

  // Anti-stuck: an entity already straddling a cliff edge can step cleanly back onto flat ground
  assert.equal(
    isCliffMoveBlocked(cx, 6 * 32, cx, 6 * 32 + 10, 10, elevMap, tileMap, 424242, 32),
    false,
    'Entity already straddling a cliff edge must be able to step off cleanly'
  );
});

test('small isolated plateaus always receive a centered south staircase and block other sides', () => {
  const elevMap = (tx: number, ty: number) =>
    tx >= 10 && tx <= 13 && ty >= 10 && ty <= 13 ? 1 : (0 as 0 | 1 | 2);
  const tileMap = (): TileType => 'grass';

  let southStairs = 0;
  for (let tx = 10; tx <= 13; tx++) {
    if (hasStairOnEdge(tx, 13, 'S', elevMap, tileMap, 999)) southStairs++;
  }
  assert.ok(southStairs >= 1 && southStairs <= 2, `Expected 1-2 centered stairs on small plateau (got ${southStairs})`);

  // Corner tiles and un-staired side walls must remain solid
  assert.equal(canTraverseElevationStep(9, 11, 10, 11, elevMap, tileMap, 999), false);
  assert.equal(canTraverseElevationStep(14, 11, 13, 11, elevMap, tileMap, 999), false);
  // Diagonal corner clip onto plateau must be blocked
  assert.equal(canTraverseElevationStep(9, 14, 10, 13, elevMap, tileMap, 999), false);
});

test('findNearestCliffStair locates back-of-hill north stairs and minimap stairs pop on snow & grass', () => {
  const elevMap = (tx: number, ty: number) =>
    tx >= 10 && tx <= 14 && ty >= 10 && ty <= 14 ? 1 : (0 as 0 | 1 | 2);
  // Only a north (back-of-hill) road stair exists at (12, 10)
  const tileMap = (tx: number, ty: number): TileType =>
    tx === 12 && (ty === 9 || ty === 10) ? 'dirt_path' : 'grass';
  const hasStair = (tx: number, ty: number, dir: 'N' | 'S' | 'E' | 'W') =>
    tx === 12 && ty === 10 && dir === 'N' ? hasStairOnEdge(tx, ty, dir, elevMap, tileMap, 1) : false;

  // Player standing atop plateau bumping south rim gets directed to the back (N) stair
  const foundFromTop = findNearestCliffStair(12, 14, elevMap, hasStair, 0, 12);
  assert.ok(foundFromTop, 'Expected to locate back-of-hill north stair from atop plateau');
  assert.equal(foundFromTop.dir, 'N');
  assert.equal(foundFromTop.tx, 12);
  assert.equal(foundFromTop.ty, 10);

  // Player standing north/below the hill looking to climb up also locates it
  const foundFromLow = findNearestCliffStair(11, 8, elevMap, hasStair, 1, 12);
  assert.ok(foundFromLow);
  assert.equal(foundFromLow.dir, 'N');

  // Minimap stair tint stands out visibly on bright white snow as well as dark grass
  const snowBase = getMinimapTileColor('snow_ground', 'shattered_crags', 'overworld', 1, false, false);
  const snowRamp = getMinimapTileColor('snow_ground', 'shattered_crags', 'overworld', 1, false, true);
  assert.notEqual(snowRamp, snowBase);
});

test('every cliff stair across all five provinces renders on an eligible tile including ruin_floor', () => {
  const dirs: CliffDir[] = ['N', 'S', 'E', 'W'];
  let totalStairsChecked = 0;
  let ruinFloorStairs = 0;

  assert.equal(isTileElevatable('ruin_floor'), true);
  assert.equal(canRenderCliffOnTile('ruin_floor'), true);

  for (const regionId of REGION_ORDER) {
    const region = getRegionDef(regionId);
    const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, regionId);

    for (let ty = region.bounds.minTy + 4; ty <= region.bounds.maxTy - 4; ty++) {
      for (let tx = region.bounds.minTx + 4; tx <= region.bounds.maxTx - 4; tx++) {
        const e = store.getElevation(tx, ty);
        if (e === 0) continue;
        const tile = store.getTile(tx, ty);

        // Any walkable elevated overworld tile must be able to draw cliffs/stairs
        if (!isTileSolid(tile) && !isLowlandForcedTile(tile)) {
          assert.equal(
            canRenderCliffOnTile(tile),
            true,
            `Walkable elevated tile '${tile}' in ${regionId} (${tx},${ty}) would skip cliff/stair rendering`
          );
        }

        for (const dir of dirs) {
          if (!store.hasCliffStair(tx, ty, dir)) continue;
          totalStairsChecked++;
          assert.equal(
            canRenderCliffOnTile(tile),
            true,
            `Invisible ${dir} stair on tile '${tile}' in ${regionId} (${tx},${ty})`
          );
          if (tile === 'ruin_floor') ruinFloorStairs++;
        }
      }
    }
  }

  assert.ok(totalStairsChecked > 100, `Expected wide stair coverage across 5 provinces (got ${totalStairsChecked})`);
  assert.ok(ruinFloorStairs > 0, `Expected at least one elevated ruin_floor stair (got ${ruinFloorStairs})`);

  // Verify drawHillElevationOverlay actually paints stair treads & bollards on ruin_floor (N/S/W/E)
  const pal = getProvinceCliffPalette('heartlands');
  for (const dir of dirs) {
    const drawnColors = new Set<string>();
    let curFill = '';
    const mockCtx = {
      set fillStyle(v: string) {
        curFill = v;
      },
      get fillStyle() {
        return curFill;
      },
      globalAlpha: 1,
      fillRect(_x: number, _y: number, w: number, h: number) {
        if (w > 0 && h > 0) drawnColors.add(curFill);
      },
    } as unknown as CanvasRenderingContext2D;

    const elevAt = (tx: number, ty: number) => (tx === 5 && ty === 5 ? 1 : 0) as 0 | 1 | 2;
    const tileAt = (): TileType => 'ruin_floor';
    const onlyDir = (tx: number, ty: number, d: CliffDir) => tx === 5 && ty === 5 && d === dir;

    drawHillElevationOverlay(mockCtx, 4, 6, 4, 6, tileAt, elevAt, () => false, 'heartlands', 0, onlyDir);
    assert.ok(
      drawnColors.has(pal.stairTop),
      `Expected ruin_floor ${dir} stair to draw stairTop treads (${pal.stairTop})`
    );
  }

  // Solid walls/structures must never receive phantom stairs even beside a road
  const wallElev = (_tx: number, ty: number) => (ty <= 5 ? 1 : 0) as 0 | 1 | 2;
  const solidWallTypes: TileType[] = ['stone_wall', 'wood_wall', 'brick_wall', 'wood_roof', 'campfire', 'chest'];
  for (const solid of solidWallTypes) {
    assert.equal(canRenderCliffOnTile(solid), false);
    assert.equal(
      hasStairOnEdge(10, 5, 'S', wallElev, (_x, y) => (y === 5 ? solid : 'dirt_path'), 42),
      false,
      `Elevated ${solid} must not generate a stair`
    );
    assert.equal(
      hasStairOnEdge(10, 5, 'S', wallElev, (_x, y) => (y === 5 ? 'dirt_path' : solid), 42),
      false,
      `Stair must not land onto solid ${solid}`
    );
  }

  // Crafted flat walkable surfaces keep stairs visible; stairs may still land on walkable lowland tiles
  for (const floorTile of ['tilled_soil', 'wood_floor', 'stone_floor', 'woven_rug', 'gate_open'] as TileType[]) {
    assert.equal(canRenderCliffOnTile(floorTile), true);
  }
  assert.equal(
    hasStairOnEdge(10, 5, 'S', wallElev, (_x, y) => (y === 5 ? 'dirt_path' : 'marsh'), 42),
    true,
    'Road stair should still be allowed to descend onto walkable marsh'
  );
  assert.equal(
    hasStairOnEdge(10, 5, 'S', wallElev, (_x, y) => (y === 5 ? 'dirt_path' : 'hearth'), 42),
    false,
    'Road stair must not descend onto solid hearth'
  );
});


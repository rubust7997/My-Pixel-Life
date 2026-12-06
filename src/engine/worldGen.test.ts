import assert from 'node:assert/strict';
import test from 'node:test';
import { doesNpcJobRequireOutdoors } from './simulation';
import { getRegionDef, REGION_ORDER } from './regions';
import {
  HEARTH_TX,
  HEARTH_TY,
  InfiniteWorldStore,
  INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS,
  isTileSolid,
} from './worldGen';

function findTownFisheryBuilding(store: InfiniteWorldStore, town: { tx: number; ty: number }) {
  return [...store.buildingKinds.entries()]
    .filter(([, kind]) => kind === 'fishery')
    .sort(([a], [b]) => {
      const [ax, ay] = a.split(',').map(Number);
      const [bx, by] = b.split(',').map(Number);
      return Math.hypot(ax - town.tx, ay - town.ty) - Math.hypot(bx - town.tx, by - town.ty);
    })[0];
}

test('pre-generates the configured square around Hearth at world startup', () => {
  const store = new InfiniteWorldStore(12345);
  const expectedChunksPerSide = INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS * 2 + 1;

  assert.ok(store.generatedChunks.size >= expectedChunksPerSide ** 2);
});

test('waterfront towns have a fishery building and a fisherman on walkable shoreline tiles without fishery tile sprite', () => {
  const store = new InfiniteWorldStore(12345);
  const waterfrontTown = store.towns.find((town) => town.name === 'Oakhaven Guildhall');
  assert.ok(waterfrontTown, 'expected the starter town to exist');
  const fisherman = store.npcs.find(
    (npc) => npc.townName === waterfrontTown.name && npc.occupation === 'fisherman'
  );
  assert.ok(fisherman, 'expected water near the town walls to add a fisherman');

  for (let ty = waterfrontTown.ty - 20; ty <= waterfrontTown.ty + 30; ty++) {
    for (let tx = waterfrontTown.tx - 25; tx <= waterfrontTown.tx + 25; tx++) {
      assert.notEqual(
        store.getTile(tx, ty) as string,
        'fishery',
        'the removed fishery tile sprite should never be placed in the world'
      );
    }
  }

  const building = findTownFisheryBuilding(store, waterfrontTown);
  assert.ok(building, 'expected a fishery building matching the town workshops');
  const [doorKey] = building;
  const [doorTx, doorTy] = doorKey.split(',').map(Number);
  assert.equal(store.getTile(doorTx, doorTy), 'door');
  assert.equal(fisherman.homeDoorTx, doorTx);
  assert.equal(fisherman.homeDoorTy, doorTy);
  assert.ok(
    [...store.signLabels.entries()].some(([key, label]) => {
      const [signTx, signTy] = key.split(',').map(Number);
      return (
        label.title === 'Fishery & Tackle' &&
        Math.hypot(signTx - waterfrontTown.tx, signTy - waterfrontTown.ty) < 38 &&
        store.getTile(signTx, signTy) === 'profession_sign'
      );
    }),
    'the fishery should use the existing profession sign system'
  );
  assert.equal(
    store.getTile(fisherman.fishingWaterTx!, fisherman.fishingWaterTy!),
    'water',
    'the fisherman should be assigned real fishing water'
  );
  assert.equal(
    Math.abs(fisherman.fishingSpotTx! - fisherman.fishingWaterTx!) +
      Math.abs(fisherman.fishingSpotTy! - fisherman.fishingWaterTy!),
    1,
    'the fisherman should have a walkable spot beside the water'
  );
  assert.notEqual(store.getTile(fisherman.fishingSpotTx!, fisherman.fishingSpotTy!), 'water');
  const approachHasRoad = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => {
    const tile = store.getTile(doorTx + dx, doorTy + dy);
    return tile === 'dirt_path' || tile === 'cobble_path' || tile === 'wood_bridge';
  });
  assert.ok(approachHasRoad, 'the fishery entrance should connect to the exterior road');
  const roadTiles = new Set(['dirt_path', 'cobble_path', 'wood_bridge']);
  const roadStarts = [
    [waterfrontTown.tx - 1, waterfrontTown.ty - 19],
    [waterfrontTown.tx, waterfrontTown.ty - 19],
    [waterfrontTown.tx - 1, waterfrontTown.ty + 22],
    [waterfrontTown.tx, waterfrontTown.ty + 22],
    [waterfrontTown.tx - 21, waterfrontTown.ty],
    [waterfrontTown.tx - 21, waterfrontTown.ty + 1],
    [waterfrontTown.tx + 20, waterfrontTown.ty],
    [waterfrontTown.tx + 20, waterfrontTown.ty + 1],
  ];
  const roadTargets = new Set(
    [[0, -1], [1, 0], [0, 1], [-1, 0]]
      .map(([dx, dy]) => [doorTx + dx, doorTy + dy] as [number, number])
      .filter(([tx, ty]) => roadTiles.has(store.getTile(tx, ty)))
      .map(([tx, ty]) => `${tx},${ty}`)
  );
  const visited = new Set<string>();
  const roadQueue = roadStarts.filter(([tx, ty]) => roadTiles.has(store.getTile(tx, ty)));
  let roadConnectsToGate = false;
  for (let head = 0; head < roadQueue.length; head++) {
    const [tx, ty] = roadQueue[head];
    const key = `${tx},${ty}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (roadTargets.has(key)) {
      roadConnectsToGate = true;
      break;
    }
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nextTx = tx + dx;
      const nextTy = ty + dy;
      const nextKey = `${nextTx},${nextTy}`;
      if (!visited.has(nextKey) && roadTiles.has(store.getTile(nextTx, nextTy))) {
        roadQueue.push([nextTx, nextTy]);
      }
    }
  }
  assert.ok(roadConnectsToGate, 'the fishery path should join a settlement gate path');
  const spawnTile = store.getTile(Math.floor(fisherman.x / 32), Math.floor(fisherman.y / 32));
  assert.notEqual(spawnTile, 'water');
  assert.notEqual(spawnTile, 'trench');
  assert.notEqual(spawnTile, 'irrigated_trench');
});

test('curated waterfront towns in outer regions have a fishery and fisherman on walkable shoreline tiles', () => {
  const frostfang = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'frostfang_reach');
  const skaldsHaven = frostfang.towns.find((t) => t.name === "Skald's Haven");
  assert.ok(skaldsHaven, "expected Skald's Haven in Frostfang Reach");
  const frostFisher = frostfang.npcs.find(
    (npc) => npc.townName === skaldsHaven.name && npc.occupation === 'fisherman'
  );
  assert.ok(frostFisher, "expected Skald's Haven waterfront town to have a fisherman");
  assert.ok(findTownFisheryBuilding(frostfang, skaldsHaven));
  assert.notEqual(frostFisher.homeDoorTx, undefined);
  assert.notEqual(frostfang.getTile(frostFisher.fishingSpotTx!, frostFisher.fishingSpotTy!), 'water');

  const thornmire = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'thornmire_fen');
  const abbey = thornmire.towns.find((t) => t.name === 'Mirewatch Abbey');
  assert.ok(abbey, 'expected Mirewatch Abbey in Thornmire Fen');
  const fenFisher = thornmire.npcs.find(
    (npc) => npc.townName === abbey.name && npc.occupation === 'fisherman'
  );
  assert.ok(fenFisher, 'expected Mirewatch Abbey waterfront settlement to have a fisherman');
  assert.ok(findTownFisheryBuilding(thornmire, abbey));
});

test('towns without nearby exterior water do not get a fishery or fisherman', () => {
  const store = new InfiniteWorldStore(43);
  const dryTown = store.towns.find((town) => town.name === 'Oakhaven Guildhall');
  assert.ok(dryTown, 'expected the starter town to exist');

  assert.equal(
    store.npcs.some((npc) => npc.townName === dryTown.name && npc.occupation === 'fisherman'),
    false
  );
  const hasFisheryBuilding = [...store.buildingKinds.entries()].some(([key, kind]) => {
    if (kind !== 'fishery') return false;
    const [tx, ty] = key.split(',').map(Number);
    return Math.hypot(tx - dryTown.tx, ty - dryTown.ty) < 35;
  });
  assert.equal(hasFisheryBuilding, false, 'dry towns should not have a fishery building');
});

test('non-outdoor town NPCs are classified as indoor and assigned town building doors', () => {
  const outdoorJobs = ['guard', 'farmer', 'fisherman', 'lumberjack', 'miner', 'hunter', 'stablemaster', 'beekeeper'] as const;
  const indoorJobs = [
    'elder',
    'blacksmith',
    'miller',
    'carpenter',
    'tanner',
    'doctor',
    'butcher',
    'merchant',
    'scholar',
    'tavernkeeper',
    'brewer',
    'baker',
    'villager',
  ] as const;

  for (const job of outdoorJobs) {
    assert.equal(doesNpcJobRequireOutdoors(job), true, `expected ${job} to require outdoors`);
  }
  for (const job of indoorJobs) {
    assert.equal(doesNpcJobRequireOutdoors(job), false, `expected ${job} to work/stay indoors`);
  }

  const store = new InfiniteWorldStore(12345);
  const townNames = new Set(store.towns.map((t) => t.name));
  for (const npc of store.npcs) {
    if (!npc.townName || !townNames.has(npc.townName) || npc.faction === 'patron' || doesNpcJobRequireOutdoors(npc.occupation)) {
      continue;
    }
    if (npc.occupation === 'villager') continue;
    assert.ok(
      npc.workDoorTx !== undefined && npc.workDoorTy !== undefined,
      `expected indoor town NPC ${npc.id} (${npc.occupation}) to have an assigned workshop/hall door`
    );
  }
});

test('Oakhaven Guildhall generates tavern, brewery, apiary, and separated medieval stations', () => {
  const store = new InfiniteWorldStore(12345);
  const oakhaven = store.towns.find((town) => town.name === 'Oakhaven Guildhall');
  assert.ok(oakhaven, 'expected Oakhaven Guildhall to exist');

  const nearbyKinds = new Set(
    [...store.buildingKinds.entries()]
      .filter(([key]) => {
        const [tx, ty] = key.split(',').map(Number);
        return Math.hypot(tx - oakhaven.tx, ty - oakhaven.ty) < 35;
      })
      .map(([, kind]) => kind)
  );
  assert.ok(nearbyKinds.has('tavern'), 'expected Oakhaven to have a tavern building');
  assert.ok(nearbyKinds.has('brewery'), 'expected Oakhaven to have a brewery building');

  const nearbyTiles = new Set<string>();
  for (let ty = oakhaven.ty - 25; ty <= oakhaven.ty + 30; ty++) {
    for (let tx = oakhaven.tx - 25; tx <= oakhaven.tx + 25; tx++) {
      nearbyTiles.add(store.getTile(tx, ty));
    }
  }
  for (const expectedStation of ['brewing_vat', 'apiary', 'mason_bench', 'loom_bench'] as const) {
    assert.ok(nearbyTiles.has(expectedStation), `expected ${expectedStation} in Oakhaven`);
  }

  // Expanded perimeter walls enclose Tavern, Brewery, Sawmill, Tannery, and Apiary
  const minWx = oakhaven.tx - 20;
  const maxWx = oakhaven.tx + 19;
  const minWy = oakhaven.ty - 18;
  const maxWy = oakhaven.ty + 21;
  assert.equal(store.getTile(oakhaven.tx, minWy), 'town_gate');
  assert.equal(store.getTile(oakhaven.tx, maxWy), 'town_gate');
  assert.equal(store.getTile(minWx, oakhaven.ty), 'town_gate');
  assert.equal(store.getTile(maxWx, oakhaven.ty), 'town_gate');

  const isStrictlyInsideWalls = (tx: number, ty: number) =>
    tx > minWx && tx < maxWx && ty > minWy && ty < maxWy;

  for (const [doorKey, kind] of store.buildingKinds.entries()) {
    if (!['tavern', 'brewery', 'sawmill', 'tannery'].includes(kind)) continue;
    const [tx, ty] = doorKey.split(',').map(Number);
    if (Math.hypot(tx - oakhaven.tx, ty - oakhaven.ty) > 35) continue;
    assert.ok(isStrictlyInsideWalls(tx, ty), `expected Oakhaven ${kind} (${tx},${ty}) to sit inside fortified walls`);
  }
  assert.ok(isStrictlyInsideWalls(oakhaven.tx + 15, oakhaven.ty + 11), 'expected Apiary inside walls');
  assert.equal(store.getTile(oakhaven.tx + 15, oakhaven.ty + 11), 'apiary');

  // Verify road network connects Central Plaza to Tavern, Brewery, Sawmill, Tannery, Apiary & all 4 gates
  const roadTiles = new Set(['cobble_path', 'dirt_path', 'wood_bridge', 'town_gate']);
  const seenRoad = new Set<string>();
  const bfsQueue: Array<[number, number]> = [[oakhaven.tx, oakhaven.ty]];
  for (let head = 0; head < bfsQueue.length; head++) {
    const [tx, ty] = bfsQueue[head];
    const k = `${tx},${ty}`;
    if (seenRoad.has(k)) continue;
    seenRoad.add(k);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const ntx = tx + dx;
      const nty = ty + dy;
      const nk = `${ntx},${nty}`;
      if (!seenRoad.has(nk) && roadTiles.has(store.getTile(ntx, nty))) {
        bfsQueue.push([ntx, nty]);
      }
    }
  }
  const mustReachPoints: Array<[string, number, number]> = [
    ['North Gate', oakhaven.tx, minWy],
    ['South Gate', oakhaven.tx, maxWy],
    ['West Gate', minWx, oakhaven.ty],
    ['East Gate', maxWx, oakhaven.ty],
    ['Tavern Doorstep', oakhaven.tx + 5, oakhaven.ty - 11],
    ['Brewery Doorstep', oakhaven.tx - 6, oakhaven.ty - 11],
    ['Sawmill Doorstep', oakhaven.tx + 15, oakhaven.ty + 2],
    ['Tannery Doorstep', oakhaven.tx - 17, oakhaven.ty + 2],
    ['Apiary Lane', oakhaven.tx + 15, oakhaven.ty + 8],
  ];
  for (const [label, tx, ty] of mustReachPoints) {
    assert.ok(seenRoad.has(`${tx},${ty}`), `expected connected road from plaza to ${label} (${tx},${ty})`);
  }

  for (const role of ['tavernkeeper', 'brewer', 'beekeeper'] as const) {
    const npc = store.npcs.find((n) => n.townName === oakhaven.name && n.occupation === role);
    assert.ok(npc, `expected ${role} NPC in Oakhaven`);
    const spawnTile = store.getTile(Math.floor(npc.x / 32), Math.floor(npc.y / 32));
    assert.notEqual(spawnTile, 'water');
    assert.notEqual(spawnTile, 'stone_wall');
  }
});

test('all five bounded regions generate their settlements, waystone gates, and hard borders', () => {
  for (const regionId of REGION_ORDER) {
    const def = getRegionDef(regionId);
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);

    for (const settlement of def.settlements) {
      assert.ok(
        store.towns.some((t) => t.name === settlement.name),
        `expected settlement ${settlement.name} in region ${regionId}`
      );
    }
    for (const gate of def.gates) {
      assert.equal(
        store.getTile(gate.tx, gate.ty),
        'region_gate',
        `expected region_gate tile at ${gate.id} (${gate.tx},${gate.ty}) in ${regionId}`
      );
    }
    assert.equal(store.getTile(def.bounds.minTx - 4, def.defaultSpawn.ty), 'stone_wall');
    assert.equal(store.getTile(def.bounds.maxTx + 4, def.defaultSpawn.ty), 'stone_wall');
  }
});

test('trees spawn across sapling, standard, tall, and ancient size variants with scaled durability', () => {
  const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'suncrest_highlands');
  const treeTypes = new Set([
    'oak_tree',
    'pine_tree',
    'ironwood_tree',
    'marsh_willow',
    'birch_tree',
    'frost_cedar',
    'cypress_tree',
    'maple_tree',
    'apple_tree',
    'charred_oak',
  ]);
  const trees = store.nodes.filter((n) => treeTypes.has(n.type));
  assert.ok(trees.length > 50, 'expected abundant trees across Suncrest Highlands');

  const variants = new Set(trees.map((t) => t.sizeVariant).filter(Boolean));
  for (const v of ['sapling', 'standard', 'tall', 'ancient'] as const) {
    assert.ok(variants.has(v), `expected at least one ${v} tree variant`);
  }

  const saplingAvgHp =
    trees.filter((t) => t.sizeVariant === 'sapling').reduce((s, t) => s + t.maxHp, 0) /
    trees.filter((t) => t.sizeVariant === 'sapling').length;
  const ancientAvgHp =
    trees.filter((t) => t.sizeVariant === 'ancient').reduce((s, t) => s + t.maxHp, 0) /
    trees.filter((t) => t.sizeVariant === 'ancient').length;
  assert.ok(ancientAvgHp > saplingAvgHp * 2, 'ancient trees should have substantially higher HP than saplings');
});

test('snow accumulation covers natural tiles while respecting heat sources and reverts cleanly on melt', () => {
  const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'heartlands');
  const tx = 58;
  const ty = 58;
  store.setTile(tx, ty, 'wildflower_turf');
  store.setTile(tx + 1, ty, 'dirt_path');
  store.setTile(tx + 2, ty, 'marsh');
  assert.equal(store.getTile(tx, ty), 'wildflower_turf');

  assert.equal(store.applySnowAt(tx, ty, false), true);
  assert.equal(store.applySnowAt(tx + 1, ty, false), true);
  assert.equal(store.applySnowAt(tx + 2, ty, false), true);
  assert.equal(store.getTile(tx, ty), 'snow_ground');
  assert.equal(store.getTile(tx + 1, ty), 'snow_path');
  assert.equal(store.getTile(tx + 2, ty), 'frost_marsh');
  assert.equal(store.getPreSnowTile(tx, ty), 'wildflower_turf');

  // Place a campfire nearby — ticking melt removes snow within heat radius immediately
  store.setTile(tx - 1, ty, 'campfire', 60, 60);
  store.tickSnowAndMelt({
    shouldAccumulate: false,
    shouldMelt: false,
    centerTx: tx,
    centerTy: ty,
  });
  assert.equal(store.getTile(tx, ty), 'wildflower_turf');
  assert.equal(store.getTile(tx + 1, ty), 'dirt_path');
  assert.equal(store.getTile(tx + 2, ty), 'marsh');
  // Snow cannot accumulate inside the campfire warmth radius
  assert.equal(store.applySnowAt(tx, ty, false), false);
});

test('deed signs and profession signs are strictly solid and never block roads or shop doorsteps', () => {
  assert.equal(isTileSolid('deed_sign'), true);
  assert.equal(isTileSolid('profession_sign'), true);
  assert.equal(isTileSolid('cobble_path'), false);
  assert.equal(isTileSolid('dirt_path'), false);
  assert.equal(isTileSolid('wood_bridge'), false);

  const roadTiles = new Set(['cobble_path', 'dirt_path', 'snow_path', 'wood_bridge', 'town_gate', 'region_gate']);

  for (const regionId of REGION_ORDER) {
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);
    for (const key of store.signLabels.keys()) {
      const [tx, ty] = key.split(',').map(Number);
      assert.equal(
        store.getTile(tx, ty),
        'profession_sign',
        `expected signLabel at (${tx},${ty}) in ${regionId} to remain a solid profession_sign`
      );
      assert.equal(
        roadTiles.has(store.getTile(tx, ty)),
        false,
        `sign at (${tx},${ty}) in ${regionId} must not replace a road tile`
      );
    }

    // Verify no resource nodes sit on roads across loaded chunks
    const nodeBlockedRoad = store.nodes.find((n) => {
      const nt = store.getTile(n.tx, n.ty);
      return nt === 'cobble_path' || nt === 'dirt_path' || nt === 'snow_path' || nt === 'wood_bridge';
    });
    assert.equal(
      nodeBlockedRoad,
      undefined,
      `expected zero resource nodes obstructing roads in ${regionId}`
    );
  }

  // Oakhaven southern shops must connect unobstructed to central plaza
  const heartlands = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'heartlands');
  const oak = heartlands.towns.find((t) => t.name === 'Oakhaven Guildhall')!;
  const seen = new Set<string>();
  const q: Array<[number, number]> = [[oak.tx, oak.ty]];
  for (let head = 0; head < q.length; head++) {
    const [tx, ty] = q[head];
    const k = `${tx},${ty}`;
    if (seen.has(k)) continue;
    seen.add(k);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = tx + dx;
      const ny = ty + dy;
      const nk = `${nx},${ny}`;
      if (!seen.has(nk) && roadTiles.has(heartlands.getTile(nx, ny))) {
        q.push([nx, ny]);
      }
    }
  }
  assert.ok(seen.has(`${oak.tx + 4},${oak.ty + 13}`), 'Storehouse lane must reach main plaza unobstructed');
  assert.ok(seen.has(`${oak.tx - 5},${oak.ty + 13}`), 'Apothecary lane must reach main plaza unobstructed');
  assert.ok(seen.has(`${oak.tx - 11},${oak.ty + 13}`), 'Butchery lane must reach main plaza unobstructed');
});

test('regional settlements match their province climate and architecture', () => {
  const frostfang = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'frostfang_reach');
  const skalds = frostfang.towns.find((t) => t.name === "Skald's Haven")!;
  const skaldsFp = frostfang.townFootprints.get(skalds.name)!;
  assert.ok(skaldsFp && skaldsFp.wallSamples.length > 0, "Skald's Haven records perimeter wall tiles");
  for (const ws of skaldsFp.wallSamples) {
    assert.equal(frostfang.getTile(ws.tx, ws.ty), 'stone_wall', 'Frostfang holds use stone curtain walls');
  }

  const suncrest = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'suncrest_highlands');
  const ambervale = suncrest.towns.find((t) => t.name === 'Ambervale Orchards')!;
  const amberFp = suncrest.townFootprints.get(ambervale.name)!;
  assert.ok(amberFp && amberFp.wallSamples.length > 0, 'Suncrest towns record perimeter wall tiles');
  for (const ws of amberFp.wallSamples) {
    assert.equal(suncrest.getTile(ws.tx, ws.ty), 'brick_wall', 'Suncrest outposts use warm brick masonry walls');
  }
});

test('all 13 regional settlements have unique, non-overlapping, road-connected village layouts', () => {
  const regions = [
    'heartlands',
    'frostfang_reach',
    'thornmire_fen',
    'suncrest_highlands',
    'ashen_marches',
  ] as const;
  const roadTiles = new Set(['cobble_path', 'dirt_path', 'snow_path', 'wood_bridge', 'town_gate']);
  const archetypes = new Set<string>();
  const signatures = new Set<string>();
  let totalTowns = 0;

  for (const regionId of regions) {
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);
    for (const town of store.towns) {
      totalTowns += 1;
      const fp = store.townFootprints.get(town.name);
      if (!fp) {
        assert.fail(`Missing TownFootprintMeta for ${town.name} in ${regionId}`);
      }
      const buildings = fp.buildings;
      const gates = fp.gates;
      archetypes.add(fp.archetype);

      // Unique relative building door signature (no two towns identical)
      const sig = buildings
        .map((item) => `${item.kind}:${item.doorTx - town.tx},${item.doorTy - town.ty}`)
        .sort()
        .join('|');
      assert.ok(!signatures.has(sig), `Duplicate village layout signature found for ${town.name}`);
      signatures.add(sig);

      // Verify zero overlapping building rectangles and every door is a real door tile
      for (let i = 0; i < buildings.length; i++) {
        const first = buildings[i];
        assert.equal(
          store.getTile(first.doorTx, first.doorTy),
          'door',
          `${town.name} ${first.kind} door at (${first.doorTx},${first.doorTy}) must be a door tile`
        );
        for (let j = i + 1; j < buildings.length; j++) {
          const second = buildings[j];
          const isOverlap =
            first.x0 <= second.x1 &&
            first.x1 >= second.x0 &&
            first.y0 <= second.y1 &&
            first.y1 >= second.y0;
          assert.equal(
            isOverlap,
            false,
            `${town.name}: ${first.kind} overlaps ${second.kind}`
          );
        }
      }

      // BFS from first walkable plaza tile reaches every building apron & all 4 outer gates
      const start = fp.plazaSpots.find((p) => roadTiles.has(store.getTile(p.tx, p.ty))) ?? {
        tx: town.tx,
        ty: town.ty,
      };
      const seen = new Set<string>();
      const queue: Array<[number, number]> = [[start.tx, start.ty]];
      for (let head = 0; head < queue.length; head++) {
        const [tx, ty] = queue[head];
        const k = `${tx},${ty}`;
        if (seen.has(k)) continue;
        seen.add(k);
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx < fp.minWx - 1 || nx > fp.maxWx + 1 || ny < fp.minWy - 1 || ny > fp.maxWy + 1) continue;
          const nk = `${nx},${ny}`;
          if (!seen.has(nk) && roadTiles.has(store.getTile(nx, ny))) {
            queue.push([nx, ny]);
          }
        }
      }

      for (const item of buildings) {
        assert.ok(
          seen.has(`${item.outsideTx},${item.outsideTy}`),
          `${town.name}: ${item.kind} door apron (${item.outsideTx},${item.outsideTy}) must connect to plaza roads`
        );
      }
      for (const dir of ['north', 'south', 'west', 'east'] as const) {
        const gateInfo = gates[dir];
        assert.equal(store.getTile(gateInfo.tx, gateInfo.ty), 'town_gate', `${town.name} ${dir} gate must be town_gate`);
        assert.ok(seen.has(`${gateInfo.tx},${gateInfo.ty}`), `${town.name} ${dir} gate must connect to plaza roads`);
      }
    }

    // Every indoor town NPC has a real 'door' tile at workDoorTx/workDoorTy
    for (const npc of store.npcs) {
      if (npc.workDoorTx !== undefined && npc.workDoorTy !== undefined) {
        assert.equal(
          store.getTile(npc.workDoorTx, npc.workDoorTy),
          'door',
          `${regionId} NPC ${npc.name} (${npc.occupation}) in ${npc.townName} has invalid workDoor (${npc.workDoorTx},${npc.workDoorTy})`
        );
      }
    }
  }

  assert.equal(totalTowns, 13, 'Expected 13 curated settlements across all 5 provinces');
  assert.equal(archetypes.size, 13, 'Every settlement should use its own unique layout archetype');
  assert.equal(signatures.size, 13, 'Every settlement should have a unique building door signature');
});

test('all 13 settlements have fenced livestock pens, walkable stables paddocks, accurate town bounds, and awakening shrine', () => {
  const enclosureTiles = new Set(['wood_fence', 'pen_gate', 'stone_wall', 'brick_wall', 'wood_wall']);

  for (const regionId of REGION_ORDER) {
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);
    for (const town of store.towns) {
      const fp = store.townFootprints.get(town.name);
      if (!fp) {
        assert.fail(`Missing TownFootprintMeta for ${town.name} in ${regionId}`);
      }

      // 1. Livestock pen bounds have >= 4 dry walkable tiles enclosed on all 4 sides by fence/gate/wall
      const pen = fp.penBounds;
      assert.ok(pen.maxTx > pen.minTx && pen.maxTy > pen.minTy, `${town.name} penBounds must be non-empty`);
      let dryWalkable = 0;
      for (let py = pen.minTy; py <= pen.maxTy; py++) {
        for (let px = pen.minTx; px <= pen.maxTx; px++) {
          const tile = store.getTile(px, py);
          if (!isTileSolid(tile) && tile !== 'water' && tile !== 'trench' && tile !== 'irrigated_trench') {
            dryWalkable += 1;
          }
          assert.equal(
            store.isTileInsideAnyTown(px, py),
            true,
            `${town.name} pen tile (${px},${py}) must be covered by isTileInsideAnyTown`
          );
        }
      }
      assert.ok(
        dryWalkable >= 4,
        `${town.name} pen must have at least 4 dry walkable tiles for domestic breeding pairs (got ${dryWalkable})`
      );

      for (let px = pen.minTx; px <= pen.maxTx; px++) {
        const northBorder = store.getTile(px, pen.minTy - 1);
        const southBorder = store.getTile(px, pen.maxTy + 1);
        assert.ok(
          enclosureTiles.has(northBorder),
          `${town.name} pen north border (${px},${pen.minTy - 1}) must be fenced (got ${northBorder})`
        );
        assert.ok(
          enclosureTiles.has(southBorder),
          `${town.name} pen south border (${px},${pen.maxTy + 1}) must be fenced (got ${southBorder})`
        );
      }
      for (let py = pen.minTy; py <= pen.maxTy; py++) {
        const westBorder = store.getTile(pen.minTx - 1, py);
        const eastBorder = store.getTile(pen.maxTx + 1, py);
        assert.ok(
          enclosureTiles.has(westBorder),
          `${town.name} pen west border (${pen.minTx - 1},${py}) must be fenced (got ${westBorder})`
        );
        assert.ok(
          enclosureTiles.has(eastBorder),
          `${town.name} pen east border (${pen.maxTx + 1},${py}) must be fenced (got ${eastBorder})`
        );
      }

      // 2. Stables paddock slots sit on walkable non-solid tiles inside the settlement
      const paddock = fp.stablesPaddock;
      assert.ok(paddock.slots.length > 0, `${town.name} must expose at least one stables paddock slot`);
      for (const slot of paddock.slots) {
        const st = store.getTile(slot.tx, slot.ty);
        assert.equal(
          isTileSolid(st),
          false,
          `${town.name} stables slot (${slot.tx},${slot.ty}) must be walkable (got ${st})`
        );
        assert.notEqual(st, 'water', `${town.name} stables slot must not be water`);
        assert.equal(
          store.isTileInsideAnyTown(slot.tx, slot.ty),
          true,
          `${town.name} stables slot (${slot.tx},${slot.ty}) must be inside town bounds`
        );
      }

      // 3. Every building door sits inside isTileInsideAnyTown
      for (const b of fp.buildings) {
        assert.equal(
          store.isTileInsideAnyTown(b.doorTx, b.doorTy),
          true,
          `${town.name} ${b.kind} door (${b.doorTx},${b.doorTy}) must be inside isTileInsideAnyTown`
        );
      }
    }
  }

  // Heartlands awakening sanctuary & Grimford beekeeper anchor
  const heartlands = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, 'heartlands');
  assert.equal(heartlands.getTile(HEARTH_TX, HEARTH_TY), 'hearth');
  const shrineSign = [...heartlands.signLabels.entries()].find(
    ([, label]) => label.title === "Aurelion's Hearthstone"
  );
  assert.ok(shrineSign, "Expected Aurelion's Hearthstone sanctuary sign in Heartlands");
  const [stx, sty] = shrineSign[0].split(',').map(Number);
  assert.equal(heartlands.getTile(stx, sty), 'profession_sign');
  assert.ok(Math.hypot(stx - HEARTH_TX, sty - HEARTH_TY) <= 5);
  assert.equal(heartlands.isTileInsideAnyTown(HEARTH_TX, HEARTH_TY), false);

  const grimfordFp = heartlands.townFootprints.get('Grimford Outpost');
  const grimfordKeeper = heartlands.npcs.find(
    (n) => n.townName === 'Grimford Outpost' && n.occupation === 'beekeeper'
  );
  if (grimfordFp?.apiarySpot && grimfordKeeper) {
    const dist = Math.hypot(
      Math.floor(grimfordKeeper.x / 32) - grimfordFp.apiarySpot.tx,
      Math.floor(grimfordKeeper.y / 32) - grimfordFp.apiarySpot.ty
    );
    assert.ok(dist <= 4, `Expected Grimford beekeeper near apiarySpot (dist=${dist})`);
  }

  const aurelion = heartlands.npcs.find((n) => n.id === 'npc_aurelion');
  assert.ok(aurelion, 'Expected npc_aurelion to spawn in Heartlands');
  assert.equal(aurelion.spriteKey, 'aurelion');
});





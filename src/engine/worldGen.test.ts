import assert from 'node:assert/strict';
import test from 'node:test';
import { doesNpcJobRequireOutdoors } from './simulation';
import { InfiniteWorldStore, INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS } from './worldGen';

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

test('procedural waterfront fishers are included in newly discovered NPCs', () => {
  const store = new InfiniteWorldStore(12345);
  const discoveredNpcs = store.generateChunk(12, 12);
  const fisherman = discoveredNpcs.find((npc) => npc.occupation === 'fisherman');

  assert.ok(fisherman, 'expected a generated waterfront town to return its fisherman');
  assert.ok(store.npcs.includes(fisherman));
  const town = store.towns.find((candidate) => candidate.name === fisherman.townName);
  assert.ok(town);
  assert.ok(findTownFisheryBuilding(store, town));
  assert.notEqual(fisherman.homeDoorTx, undefined);
  assert.notEqual(store.getTile(fisherman.workTx!, fisherman.workTy!), 'water');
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


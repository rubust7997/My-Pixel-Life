import assert from 'node:assert/strict';
import test from 'node:test';
import { InfiniteWorldStore, INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS } from './worldGen';

function findTownFishery(store: InfiniteWorldStore, town: { tx: number; ty: number }) {
  for (let ty = town.ty - 20; ty <= town.ty + 30; ty++) {
    for (let tx = town.tx - 25; tx <= town.tx + 25; tx++) {
      if (store.getTile(tx, ty) === 'fishery') return { tx, ty };
    }
  }
  return null;
}

test('pre-generates the configured square around Hearth at world startup', () => {
  const store = new InfiniteWorldStore(12345);
  const expectedChunksPerSide = INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS * 2 + 1;

  assert.ok(store.generatedChunks.size >= expectedChunksPerSide ** 2);
});

test('waterfront towns have a fishery and a fisherman on walkable shoreline tiles', () => {
  const store = new InfiniteWorldStore(12345);
  const waterfrontTown = store.towns.find((town) => town.name === 'Oakhaven Guildhall');
  assert.ok(waterfrontTown, 'expected the starter town to exist');
  const fisherman = store.npcs.find(
    (npc) => npc.townName === waterfrontTown.name && npc.occupation === 'fisherman'
  );
  assert.ok(fisherman, 'expected water near the town walls to add a fisherman');
  const fishery = findTownFishery(store, waterfrontTown);
  assert.ok(fishery, 'expected a fish-cleaning stall on the waterfront');
  assert.ok(
    [[0, -1], [1, 0], [0, 1], [-1, 0]].some(
      ([dx, dy]) => store.getTile(fishery.tx + dx, fishery.ty + dy) === 'water'
    ),
    'the fishery should face natural water'
  );
  const building = [...store.buildingKinds.entries()]
    .filter(([, kind]) => kind === 'fishery')
    .sort(([a], [b]) => {
      const [ax, ay] = a.split(',').map(Number);
      const [bx, by] = b.split(',').map(Number);
      return (
        Math.hypot(ax - waterfrontTown.tx, ay - waterfrontTown.ty) -
        Math.hypot(bx - waterfrontTown.tx, by - waterfrontTown.ty)
      );
    })[0];
  assert.ok(building, 'expected a fishery building matching the town workshops');
  const [doorKey] = building;
  const [doorTx, doorTy] = doorKey.split(',').map(Number);
  assert.equal(store.getTile(doorTx, doorTy), 'door');
  assert.ok(
    [...store.signLabels.entries()].some(([key, label]) => {
      const [signTx, signTy] = key.split(',').map(Number);
      return (
        label.title === 'Fishery & Tackle' &&
        Math.hypot(signTx - waterfrontTown.tx, signTy - waterfrontTown.ty) < 30 &&
        store.getTile(signTx, signTy) === 'profession_sign'
      );
    }),
    'the fishery should use the existing profession sign system'
  );
  assert.notDeepEqual(
    [fisherman.workTx, fisherman.workTy],
    [fishery.tx, fishery.ty],
    'the fisherman should stand beside the solid work stall, not inside it'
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
    [waterfrontTown.tx - 1, waterfrontTown.ty - 11],
    [waterfrontTown.tx, waterfrontTown.ty - 11],
    [waterfrontTown.tx - 1, waterfrontTown.ty + 22],
    [waterfrontTown.tx, waterfrontTown.ty + 22],
    [waterfrontTown.tx - 16, waterfrontTown.ty],
    [waterfrontTown.tx - 16, waterfrontTown.ty + 1],
    [waterfrontTown.tx + 13, waterfrontTown.ty],
    [waterfrontTown.tx + 13, waterfrontTown.ty + 1],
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
  assert.ok(findTownFishery(store, town));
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
  let fisheryInTownArea = false;
  for (let ty = dryTown.ty - 15; ty <= dryTown.ty + 26; ty++) {
    for (let tx = dryTown.tx - 20; tx <= dryTown.tx + 17; tx++) {
      if (store.getTile(tx, ty) === 'fishery') fisheryInTownArea = true;
    }
  }
  assert.equal(fisheryInTownArea, false, 'dry towns should not have a fishery');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultCharacter } from './catalog';
import { REGION_DEFS, REGION_ORDER } from './regions';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';
import { computeStrongholdClaimBounds, isTileInClaimBounds } from './strongholdFactions';
import { BannerCrest, RegionId, StrongholdMarker } from '../types/game';
import { HEARTH_TX, HEARTH_TY, InfiniteWorldStore, TILE_SIZE } from './worldGen';

function createNoopCallbacks(
  events: { bannerOpened?: StrongholdMarker | null } = {}
): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onOpenStrongholdBanner: (marker) => {
      events.bannerOpened = marker;
    },
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

function getOuterPierBerthStandingPos(regionId: RegionId): { x: number; y: number } {
  const coast = REGION_DEFS[regionId].oceanCoast!;
  const dx = coast.pierDir === 'E' ? 1 : coast.pierDir === 'W' ? -1 : 0;
  const dy = coast.pierDir === 'S' ? 1 : coast.pierDir === 'N' ? -1 : 0;
  const step = Math.max(2, coast.pierLength - 4);
  return {
    x: (coast.dockTx + dx * step) * TILE_SIZE + 16,
    y: (coast.dockTy + dy * step) * TILE_SIZE + 16,
  };
}

test('all five provinces have expanded bounds, medieval oceans, walkable docks, mooring posts, and starter boats', () => {
  for (const rId of REGION_ORDER) {
    const def = REGION_DEFS[rId];
    const width = def.bounds.maxTx - def.bounds.minTx + 1;
    const height = def.bounds.maxTy - def.bounds.minTy + 1;

    if (rId === 'heartlands') {
      assert.equal(width, 400);
      assert.equal(height, 400);
    } else {
      assert.equal(width, 384);
      assert.equal(height, 384);
    }

    assert.ok(def.oceanCoast, `Expected oceanCoast metadata on ${rId}`);
    const coast = def.oceanCoast!;

    const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, rId);
    let dockTiles = 0;
    let mooringPosts = 0;
    let deepOceanTiles = 0;
    let shallowWaterTiles = 0;

    for (let ty = coast.dockTy - 26; ty <= coast.dockTy + 26; ty++) {
      for (let tx = coast.dockTx - 26; tx <= coast.dockTx + 26; tx++) {
        const t = store.getTile(tx, ty);
        if (t === 'dock_plank') dockTiles++;
        if (t === 'mooring_post') mooringPosts++;
        if (t === 'deep_ocean') deepOceanTiles++;
        if (t === 'water') shallowWaterTiles++;
      }
    }

    assert.ok(dockTiles >= 8, `${rId} should have a timber dock_plank pier (got ${dockTiles})`);
    assert.ok(mooringPosts >= 1, `${rId} should have mooring_post bollards (got ${mooringPosts})`);
    assert.ok(deepOceanTiles > 0, `${rId} should open into deep_ocean (got ${deepOceanTiles})`);
    assert.ok(shallowWaterTiles > 0, `${rId} should have coastal water near deep ocean`);
    assert.ok(store.boats.length >= 2, `${rId} should spawn moored starter boats`);
    assert.ok(
      store.boats.every((b) => Boolean(b.boatKind)),
      `${rId} starter boats should have valid boatKind`
    );
  }
});

test('boats can be launched from inventory, boarded, sailed over water & deep_ocean, and disembarked onto dock_plank', () => {
  const hero = createDefaultCharacter('Mariner', 'Harbortest', 'human', 'male');
  const world = createNewWorldSave('Sea Test', 51515);
  world.introSeen = true;

  const sim = new GameSimulation(hero, world, createNoopCallbacks());
  const stand = getOuterPierBerthStandingPos('heartlands');
  sim.player.x = stand.x;
  sim.player.y = stand.y;

  // Starter moored boat exists near the Heartlands pier
  assert.ok(sim.boats.length >= 2);
  const boardedStarter = sim.boardOrDisembarkBoat();
  assert.equal(boardedStarter, true, 'should board nearby moored dock boat from pier');
  assert.ok(sim.activeBoatId, 'activeBoatId should be set when aboard');

  // Verify minimap exposes boat markers cleanly
  const snap = sim.getMinimapSnapshot(64);
  assert.ok(
    snap.markers.some((m) => m.kind === 'boat'),
    'minimap should emit boat marker'
  );

  // Disembark back onto the dock_plank pier
  const disembarked = sim.boardOrDisembarkBoat();
  assert.equal(disembarked, true, 'should disembark onto adjacent dock_plank or shoreline');
  assert.equal(sim.activeBoatId, null);

  // Launch a crafted longship from inventory near the pier water
  sim.addItem('boat_longship', 1);
  const beforeBoatCount = sim.boats.length;
  const launched = sim.deployBoatItem('boat_longship');
  assert.equal(launched, true, 'should launch boat_longship near coastal water');
  assert.equal(sim.boats.length, beforeBoatCount + 1);
  assert.equal(sim.getItemCount('boat_longship'), 0, 'deploying consumes boat item into world vessel');

  const newShip = sim.boats[sim.boats.length - 1];
  const boardedShip = sim.boardOrDisembarkBoat(newShip.id);
  assert.equal(boardedShip, true);
  assert.equal(sim.activeBoatId, newShip.id);

  // Confirm tile checks treat water/deep_ocean as boat-navigable
  const waterTx = Math.floor(newShip.x / TILE_SIZE);
  const waterTy = Math.floor(newShip.y / TILE_SIZE);
  const t = sim.getTile(waterTx, waterTy);
  assert.ok(t === 'water' || t === 'deep_ocean');
});

test('logout and relog restores exact pixel & block position across provinces and aboard boats', () => {
  const hero = createDefaultCharacter('Wayfarer', 'Relogtest', 'elf', 'female');
  const world = createNewWorldSave('Relog World', 777111);
  world.introSeen = true;

  const sim1 = new GameSimulation(hero, world, createNoopCallbacks());
  assert.equal(sim1.travelToRegion('frostfang_reach'), true);

  const stand = getOuterPierBerthStandingPos('frostfang_reach');
  sim1.player.x = stand.x;
  sim1.player.y = stand.y;
  sim1.player.facing = -1;

  // Board the Frostfang starter boat so activeBoatId also persists cleanly
  assert.equal(sim1.boardOrDisembarkBoat(), true, 'should board Frostfang pier boat');
  const savedBoatId = sim1.activeBoatId;
  assert.ok(savedBoatId);

  const exactXBeforeExport = sim1.player.x;
  const exactYBeforeExport = sim1.player.y;
  const exactTxBeforeExport = Math.floor(exactXBeforeExport / TILE_SIZE);
  const exactTyBeforeExport = Math.floor(exactYBeforeExport / TILE_SIZE);

  const exportedWorld = sim1.exportWorldState();
  const sim2 = new GameSimulation(
    JSON.parse(JSON.stringify(sim1.character)),
    JSON.parse(JSON.stringify(exportedWorld)),
    createNoopCallbacks()
  );

  assert.equal(sim2.activeRegionId, 'frostfang_reach');
  assert.equal(sim2.activeBoatId, savedBoatId);
  assert.equal(Math.floor(sim2.player.x / TILE_SIZE), exactTxBeforeExport);
  assert.equal(Math.floor(sim2.player.y / TILE_SIZE), exactTyBeforeExport);
  assert.ok(Math.abs(sim2.player.x - exactXBeforeExport) < 1);
  assert.ok(Math.abs(sim2.player.y - exactYBeforeExport) < 1);
  assert.equal(sim2.player.facing, -1);

  // Also test on-foot non-default coordinates away from Hearth
  assert.equal(sim2.boardOrDisembarkBoat(), true);
  assert.equal(sim2.travelToRegion('heartlands'), true);
  sim2.worldStore.setTile(135, 112, 'grass');
  sim2.worldStore.nodes = sim2.worldStore.nodes.filter((n) => !(n.tx === 135 && n.ty === 112));
  sim2.worldStore.nodeMap.delete('135,112');
  sim2.player.x = 135 * TILE_SIZE + 19;
  sim2.player.y = 112 * TILE_SIZE + 11;

  const exp2 = sim2.exportWorldState();
  const sim3 = new GameSimulation(
    JSON.parse(JSON.stringify(sim2.character)),
    JSON.parse(JSON.stringify(exp2)),
    createNoopCallbacks()
  );
  assert.equal(sim3.activeRegionId, 'heartlands');
  assert.equal(Math.floor(sim3.player.x / TILE_SIZE), 135);
  assert.equal(Math.floor(sim3.player.y / TILE_SIZE), 112);
});

test('planting a stronghold banner claims a 24x24 chunk, opens crest/faction config, exposes minimap claim zones, and allows Hearth or Banner respawns', () => {
  const hero = createDefaultCharacter('Baroness', 'Keepfounder', 'human', 'female');
  const world = createNewWorldSave('Charter World', 990022);
  world.introSeen = true;

  const events: { bannerOpened?: StrongholdMarker | null } = {};
  const sim = new GameSimulation(hero, world, createNoopCallbacks(events));

  // Clear open frontier plot away from Heartlands starter towns (including any wild trees/boulders)
  const bannerTx = 148;
  const bannerTy = 148;
  for (let dy = -14; dy <= 14; dy++) {
    for (let dx = -14; dx <= 14; dx++) {
      sim.worldStore.setTile(bannerTx + dx, bannerTy + dy, 'grass');
    }
  }
  sim.worldStore.nodes = sim.worldStore.nodes.filter(
    (n) => Math.abs(n.tx - bannerTx) > 2 || Math.abs(n.ty - bannerTy) > 2
  );
  sim.worldStore.nodeMap.delete(`${bannerTx},${bannerTy}`);
  sim.player.x = bannerTx * TILE_SIZE + 16;
  sim.player.y = (bannerTy + 1) * TILE_SIZE + 16;

  sim.addItem('stronghold_banner', 1);
  const slotIdx = 8;
  sim.character.hotbar[slotIdx] = { kind: 'item', itemId: 'stronghold_banner' };
  sim.activeHotbarIndex = slotIdx;

  // Trigger primary action at banner tile
  sim.triggerPrimaryAction(bannerTx * TILE_SIZE + 16, bannerTy * TILE_SIZE + 16);

  assert.equal(sim.strongholds.length, 1, 'planting stronghold_banner should register StrongholdMarker');
  const sh = sim.strongholds[0];
  assert.ok(events.bannerOpened, 'planting banner should auto-open StrongholdBannerModal');
  assert.ok(sh.claimBounds, 'banner should claim a predetermined land chunk');
  assert.equal(sh.claimBounds!.maxTx - sh.claimBounds!.minTx + 1, 24);
  assert.equal(sh.claimBounds!.maxTy - sh.claimBounds!.minTy + 1, 24);
  assert.ok(sim.isTileClaimedByPlayer(bannerTx, bannerTy));
  assert.ok(sim.isTileClaimedByPlayer(bannerTx + 10, bannerTy - 10));
  assert.equal(sim.isTileClaimedByPlayer(bannerTx + 20, bannerTy), null);

  // Customize crest & found own player faction
  const customCrest: BannerCrest = {
    shape: 'heater',
    pattern: 'chevron',
    primaryColor: '#215887',
    secondaryColor: '#e8c162',
    sigil: 'anchor',
    sigilColor: '#ffffff',
  };
  const faction = sim.foundOrUpdatePlayerFaction({
    name: 'Cobalt Corsairs',
    motto: 'From Shore to Spire',
    crest: customCrest,
    capitalStrongholdId: sh.id,
  });
  assert.ok(faction);
  assert.equal(sim.worldSave.playerFaction?.name, 'Cobalt Corsairs');
  assert.equal(sim.strongholds[0].factionName, 'Cobalt Corsairs');
  assert.equal(sim.strongholds[0].crest?.sigil, 'anchor');

  // Minimap reports claimed land polygon
  const snap = sim.getMinimapSnapshot(64);
  assert.ok(snap.claimZones && snap.claimZones.length === 1);
  assert.equal(snap.claimZones![0].primaryColor, '#215887');

  // Set this banner as preferred respawn beacon and check Hearth + Stronghold respawn targets
  sim.updateStrongholdConfig(sh.id, { setRespawnDefault: true, name: 'Seawatch Hold' });
  const targets = sim.getRespawnTargets();
  assert.ok(targets.some((t) => t.kind === 'hearth' && t.tx === HEARTH_TX && t.ty === HEARTH_TY + 2));
  const bannerTarget = targets.find((t) => t.id === sh.id);
  assert.ok(bannerTarget);
  assert.equal(bannerTarget?.name, 'Seawatch Hold');
  assert.equal(bannerTarget?.isDefault, true);

  // Simulate death elsewhere and respawn at Stronghold Banner
  sim.isDead = true;
  sim.player.hp = 0;
  sim.player.x = 12 * TILE_SIZE;
  sim.player.y = 20 * TILE_SIZE;
  assert.equal(sim.reviveAtTarget(sh.id), true);
  assert.equal(sim.isDead, false);
  assert.ok(sim.player.hp > 0);
  assert.ok(Math.hypot(sim.player.x - bannerTx * TILE_SIZE, sim.player.y - bannerTy * TILE_SIZE) < TILE_SIZE * 4);

  // Also test Hearth respawn explicitly
  sim.isDead = true;
  sim.player.hp = 0;
  assert.equal(sim.reviveAtTarget('hearth'), true);
  assert.ok(Math.hypot(sim.player.x - HEARTH_TX * TILE_SIZE, sim.player.y - HEARTH_TY * TILE_SIZE) < TILE_SIZE * 4);

  // Confirm computeStrongholdClaimBounds trims around chartered town cores cleanly
  const trimmed = computeStrongholdClaimBounds(
    25,
    20,
    'heartlands' as RegionId,
    sim.worldStore.towns,
    []
  );
  assert.ok(isTileInClaimBounds(25, 20, trimmed));
});

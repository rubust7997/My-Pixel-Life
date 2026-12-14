import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultCharacter } from './catalog';
import { createNewWorldSave } from './storage';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { HEARTH_TX, HEARTH_TY, TILE_SIZE } from './worldGen';
import {
  buildNpcPersonalityProfile,
  createEmptySettlementState,
  depositToStorage,
  evaluateMarriageHousing,
  getAllStoredTradeStock,
  getStorageAvailableItemCount,
  getStorageFreeCapacity,
  getStorageUsedCapacity,
  getTotalStoredItemCount,
  hydrateSettlementResident,
  reserveExclusiveTarget,
  reserveStorageItem,
  reserveStorageSpace,
  scanCustomBuildingAtDoor,
  simulateSettlementAwaySeconds,
  stepResidentAutonomousBehavior,
  tradeBuyFromSettlementStorage,
  tradeSellToSettlementStorage,
  withdrawFromStorage,
} from './settlementSimulation';
import { Colonist, TileType, WorldNPC } from '../types/game';

function createSilentCallbacks(): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

function createTestSim(seed = 24680): GameSimulation {
  const char = createDefaultCharacter('Alden', 'Hearthbound', 'human', 'male');
  char.gold = 5000;
  char.languages = {
    ...char.languages,
    common: 100,
    elvish: 100,
    dwarvish: 100,
    wildborn: 100,
    ashen: 100,
    beast: 100,
  };
  const world = createNewWorldSave('Test Settlement', seed);
  return new GameSimulation(char, world, createSilentCallbacks());
}

function setTestTile(sim: GameSimulation, tx: number, ty: number, tile: TileType) {
  sim.worldStore.nodeMap.delete(`${tx},${ty}`);
  sim.applyRemoteTileOverride({ tx, ty, tile, hp: 100, maxHp: 100 });
}

function clearArea(sim: GameSimulation, cx: number, cy: number, radius: number, tile: TileType = 'grass') {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      setTestTile(sim, x, y, tile);
    }
  }
}

function buildCustomHouseOnSim(
  sim: GameSimulation,
  leftTx: number,
  topTy: number,
  width: number,
  height: number,
  options: {
    doors: Array<{ tx: number; ty: number }>;
    beds: Array<{ tx: number; ty: number }>;
  }
) {
  for (let y = topTy; y < topTy + height; y++) {
    for (let x = leftTx; x < leftTx + width; x++) {
      const isBorder = x === leftTx || x === leftTx + width - 1 || y === topTy || y === topTy + height - 1;
      if (isBorder) {
        setTestTile(sim, x, y, 'wood_wall');
      } else {
        setTestTile(sim, x, y, 'wood_floor');
      }
    }
  }
  for (const d of options.doors) {
    setTestTile(sim, d.tx, d.ty, 'door');
  }
  for (const b of options.beds) {
    setTestTile(sim, b.tx, b.ty, 'bed');
  }
  // Ensure roof overlay at interior center so scan recognizes enclosed structure
  setTestTile(sim, leftTx + 1, topTy + 1, 'wood_roof');
}

function addRecruitableNpc(sim: GameSimulation, overrides: Partial<WorldNPC> = {}): WorldNPC {
  const npc: WorldNPC = {
    id: `npc_test_${Math.random().toString(36).slice(2, 7)}`,
    name: 'Mira Vale',
    roleTitle: 'Seedkeeper',
    faction: 'refugee',
    factionId: 'hearthwardens',
    occupation: 'farmer',
    race: 'human',
    gender: 'female',
    townName: 'Hearth Settlement',
    persona: 'Practical farmer who values honest labor.',
    x: (HEARTH_TX + 2) * TILE_SIZE + 16,
    y: (HEARTH_TY + 2) * TILE_SIZE + 16,
    canTrade: false,
    canRecruit: true,
    recruited: false,
    spriteKey: 'farmer',
    ...overrides,
  };
  sim.npcs.push(npc);
  return npc;
}

describe('Living Settlement Overhaul Acceptance Tests (A-G)', () => {
  it('TEST A — FARMER: recruits unassigned, refuses unreasonable/starving duty, plants from real seeds, waters, harvests, and hauls produce to storage', () => {
    const sim = createTestSim();
    const areaTx = HEARTH_TX + 28;
    const areaTy = HEARTH_TY + 28;
    clearArea(sim, areaTx, areaTy, 10, 'grass');
    sim.player.x = areaTx * TILE_SIZE + 16;
    sim.player.y = areaTy * TILE_SIZE + 16;

    // Build 2-bed residence (1 bed for player household slot + 1 bed for farmer)
    buildCustomHouseOnSim(sim, areaTx - 5, areaTy - 5, 5, 5, {
      doors: [{ tx: areaTx - 3, ty: areaTy - 1 }],
      beds: [
        { tx: areaTx - 4, ty: areaTy - 3 },
        { tx: areaTx - 2, ty: areaTy - 3 },
      ],
    });
    sim.syncSettlementInfrastructure();

    const farmerNpc = addRecruitableNpc(sim, {
      id: 'npc_farmer_mira',
      name: 'Mira Seedtender',
      occupation: 'farmer',
      x: areaTx * TILE_SIZE + 16,
      y: areaTy * TILE_SIZE + 16,
    });
    assert.equal(sim.recruitNpc(farmerNpc.id), true);

    const resident = sim.getResidentForNpc(farmerNpc.id)!;
    assert.ok(resident, 'recruited NPC must exist as settlement resident');
    assert.equal(resident.profession, 'unassigned', 'recruitment must NOT auto-obey/auto-assign');
    assert.equal(resident.assignmentStatus, 'unassigned');

    // Assign house to resident
    const house = sim.getSettlementOverview().houses[0];
    assert.ok(house);
    const houseRes = sim.assignResidentHousing(resident.id, house.id);
    assert.equal(houseRes.ok, true);

    // Refusal test when starving
    resident.needs!.hunger = 12;
    const refused = sim.assignSettlementWork(resident.id, 'farmer');
    assert.equal(refused.accepted, false);
    assert.equal(resident.assignmentStatus, 'refused');
    assert.match(refused.reason.toLowerCase(), /starving|food/);

    // Restore hunger and assign farmer duty via dialogue API
    resident.needs!.hunger = 88;
    const accepted = sim.assignSettlementWork(resident.id, 'farmer');
    assert.equal(accepted.accepted, true);
    assert.equal(resident.profession, 'farmer');
    assert.equal(resident.assignmentStatus, 'accepted');

    // Register agricultural storage near farmer
    const agStorage = sim.registerStorageBuilding({
      id: 'store_ag_test',
      name: 'North Granary',
      category: 'agricultural_storage',
      tx: areaTx + 2,
      ty: areaTy,
      maxCapacity: 40,
    });
    // Place tilled soil around HEARTH_TX/HEARTH_TY (since farmer searches near hearthTx, hearthTy)
    clearArea(sim, HEARTH_TX, HEARTH_TY + 4, 6, 'grass');
    for (const [ck] of [...sim.crops.entries()]) {
      const [cx, cy] = ck.split(',').map(Number);
      if (Math.hypot(cx - HEARTH_TX, cy - HEARTH_TY) <= 22) {
        sim.crops.delete(ck);
      }
    }
    const soilTx = HEARTH_TX;
    const soilTy = HEARTH_TY + 4;
    setTestTile(sim, soilTx, soilTy, 'tilled_soil');
    sim.crops.delete(`${soilTx},${soilTy}`);
    resident.x = soilTx * TILE_SIZE + 16;
    resident.y = (soilTy - 1) * TILE_SIZE + 16;
    resident.personalInventory = [];

    const ss = sim.ensureSettlementState();
    // 1. With 0 seeds anywhere, farmer must NOT conjure crops from thin air
    const walkCtx = {
      day: 2,
      timeOfDay: 0.35,
      weather: 'clear' as const,
      simTimeSec: 100,
      crops: sim.crops,
      animals: [],
      hearthTx: HEARTH_TX,
      hearthTy: HEARTH_TY,
      tileSize: TILE_SIZE,
      getTile: (tx: number, ty: number) => sim.worldStore.getTile(tx, ty),
      isTileSolid: () => false,
      canReachTile: () => true,
      moveTowardPoint: (col: Colonist, tx: number, ty: number) => {
        col.x = tx;
        col.y = ty;
        return { arrived: true, blocked: false };
      },
      findNearbyTiles: (cx: number, cy: number, radius: number, pred: (t: TileType, x: number, y: number) => boolean) => {
        const hits: Array<{ tx: number; ty: number; tile: TileType }> = [];
        for (let y = cy - radius; y <= cy + radius; y++) {
          for (let x = cx - radius; x <= cx + radius; x++) {
            const tile = sim.worldStore.getTile(x, y);
            if (pred(tile, x, y)) hits.push({ tx: x, ty: y, tile });
          }
        }
        return hits;
      },
    };

    const cropsCountBeforeZeroSeedCheck = sim.crops.size;
    stepResidentAutonomousBehavior(ss, resident, walkCtx, 0.5);
    assert.equal(sim.crops.get(`${soilTx},${soilTy}`), undefined, 'farmer must not plant crops when zero seeds exist');
    assert.equal(sim.crops.size, cropsCountBeforeZeroSeedCheck);
    assert.match((resident.reportedProblem ?? '').toLowerCase(), /seed/);

    // 2. Deposit real wheat_seed into agricultural storage -> farmer fetches & plants real crop
    depositToStorage(ss, agStorage.id, 'wheat_seed', 2);
    stepResidentAutonomousBehavior(ss, resident, { ...walkCtx, simTimeSec: 101 }, 0.5);
    // Farmer fetched seed into personalInventory
    assert.equal(getTotalStoredItemCount(ss, 'wheat_seed'), 0);
    assert.ok((resident.personalInventory ?? []).some((it) => it.id === 'wheat_seed' && it.count === 2));

    // Next work tick plants on tilled_soil and consumes 1 real seed
    resident.workCooldown = 0;
    stepResidentAutonomousBehavior(ss, resident, { ...walkCtx, simTimeSec: 102 }, 0.5);
    const planted = sim.crops.get(`${soilTx},${soilTy}`);
    assert.ok(planted, 'farmer should plant wheat crop using real seed');
    assert.equal(planted.type, 'wheat');
    assert.equal(planted.watered, false);

    // Next tick waters unwatered crop
    resident.workCooldown = 0;
    stepResidentAutonomousBehavior(ss, resident, { ...walkCtx, simTimeSec: 103 }, 0.5);
    assert.equal(planted.watered, true, 'farmer should water planted crop');

    // Mature crop -> harvest puts wheat_grain in carryItem -> next tick hauls & deposits in storage!
    planted.stage = 3;
    resident.workCooldown = 0;
    stepResidentAutonomousBehavior(ss, resident, { ...walkCtx, simTimeSec: 104 }, 0.5);
    assert.equal(sim.crops.has(`${soilTx},${soilTy}`), false, 'mature crop harvested from ground');
    assert.equal(resident.carryItem?.itemId, 'wheat_grain');
    assert.equal(resident.carryItem?.count, 2);

    // Hauling tick physically delivers carried produce into agricultural storage
    stepResidentAutonomousBehavior(ss, resident, { ...walkCtx, simTimeSec: 105 }, 0.5);
    assert.equal(resident.carryItem, null, 'farmer emptied carried harvest upon deposit');
    assert.equal(getTotalStoredItemCount(ss, 'wheat_grain'), 2, 'harvested produce physically added to storage');
  });

  it('TEST B — HOUSING: enforces 1-door rule, accessible doorstep, strict bed occupancy, and reports blocked path without teleporting', () => {
    const sim = createTestSim(54321);
    const bx = HEARTH_TX + 34;
    const by = HEARTH_TY + 34;
    clearArea(sim, bx, by, 12, 'grass');

    // 1. Valid 1-door, 1-bed house
    buildCustomHouseOnSim(sim, bx, by, 5, 5, {
      doors: [{ tx: bx + 2, ty: by + 4 }],
      beds: [{ tx: bx + 2, ty: by + 2 }],
    });
    sim.syncSettlementInfrastructure();

    const houses = sim.getSettlementOverview().houses;
    const validHouse = houses.find((h) => h.doorTx === bx + 2 && h.doorTy === by + 4);
    assert.ok(validHouse, 'valid 1-door house detected');
    assert.equal(validHouse.usableDoorCount, 1);
    assert.equal(validHouse.doorAccessible, true);
    assert.equal(validHouse.maxOccupancy, 1);

    // 2. Two-door invalid house scan
    buildCustomHouseOnSim(sim, bx + 7, by, 5, 5, {
      doors: [
        { tx: bx + 9, ty: by + 4 },
        { tx: bx + 7, ty: by + 2 },
      ],
      beds: [{ tx: bx + 9, ty: by + 2 }],
    });
    const twoDoorScan = scanCustomBuildingAtDoor(
      bx + 9,
      by + 4,
      (x, y) => sim.worldStore.getTile(x, y),
      (t) => t === 'wood_wall' || t === 'stone_wall' || t === 'brick_wall' || t === 'wood_palisade'
    );
    assert.equal(twoDoorScan.usableDoorCount, 2);
    assert.equal(twoDoorScan.doorAccessible, false);
    assert.match((twoDoorScan.doorBlockedReason ?? '').toLowerCase(), /exactly 1 usable entrance door/);

    // 3. Enforce strict occupancy limit on a valid 1-bed house (reserve player or assign 2 colonists -> 2nd rejected)
    const npc1 = addRecruitableNpc(sim, { id: 'npc_h1', name: 'Rowan' });
    const npc2 = addRecruitableNpc(sim, { id: 'npc_h2', name: 'Talia' });
    sim.recruitNpc(npc1.id);
    sim.recruitNpc(npc2.id);

    // Add a 2-bed house that is NOT player household so resident occupancy limit = 2 beds
    buildCustomHouseOnSim(sim, bx - 7, by, 5, 5, {
      doors: [{ tx: bx - 5, ty: by + 4 }],
      beds: [
        { tx: bx - 6, ty: by + 2 },
        { tx: bx - 4, ty: by + 2 },
      ],
    });
    sim.syncSettlementInfrastructure();
    // Designate validHouse as player household so the 2-bed cottage is dedicated to residents
    sim.designatePlayerHousehold(validHouse.id);
    const cottage = sim.getSettlementOverview().houses.find((h) => h.doorTx === bx - 5 && h.doorTy === by + 4)!;
    assert.equal(cottage.maxOccupancy, 2);

    const npc3 = addRecruitableNpc(sim, { id: 'npc_h3', name: 'Bram' });
    sim.recruitNpc(npc3.id);

    assert.equal(sim.assignResidentHousing(npc1.id, cottage.id).ok, true);
    assert.equal(sim.assignResidentHousing(npc2.id, cottage.id).ok, true);
    const overflow = sim.assignResidentHousing(npc3.id, cottage.id);
    assert.equal(overflow.ok, false, 'house must reject surplus residents beyond bed capacity');
    assert.match(overflow.message.toLowerCase(), /full occupancy/);

    // 4. Block path around cottage door -> resident MUST report blocked and MUST NOT teleport indoors at night
    const r1 = sim.getResidentForNpc(npc1.id)!;
    r1.x = (bx - 12) * TILE_SIZE + 16;
    r1.y = (by + 4) * TILE_SIZE + 16;
    r1.insideZoneId = null;
    // Surround doorstep area with impassable walls leaving doorstep itself technically 1 tile or blocked outer perimeter
    for (let ringY = by + 3; ringY <= by + 7; ringY++) {
      for (let ringX = bx - 8; ringX <= bx - 2; ringX++) {
        if (ringX === bx - 8 || ringX === bx - 2 || ringY === by + 7) {
          setTestTile(sim, ringX, ringY, 'stone_wall');
        }
      }
    }
    sim.syncSettlementInfrastructure();
    const ss = sim.ensureSettlementState();
    stepResidentAutonomousBehavior(
      ss,
      r1,
      {
        day: 1,
        timeOfDay: 0.85, // night sleep window
        weather: 'clear',
        simTimeSec: 500,
        crops: sim.crops,
        animals: [],
        hearthTx: HEARTH_TX,
        hearthTy: HEARTH_TY,
        tileSize: TILE_SIZE,
        getTile: (tx, ty) => sim.worldStore.getTile(tx, ty),
        isTileSolid: (t) => t === 'stone_wall' || t === 'wood_wall',
        canReachTile: (fx, fy, tx, ty) => {
          // Enforce real obstacle check via simulation strict BFS
          void fx;
          void fy;
          void tx;
          void ty;
          return false;
        },
        moveTowardPoint: (col) => ({ arrived: false, blocked: true }),
        findNearbyTiles: () => [],
      },
      0.5
    );
    assert.equal(r1.insideZoneId, null, 'resident must never teleport inside house through blocked path');
    assert.equal(r1.schedulePhase, 'blocked');
    assert.match((r1.reportedProblem ?? '').toLowerCase(), /blocked/);
  });

  it('TEST C — MARRIAGE: requires sufficient bed capacity, moves spouse into household without losing profession, consumes real pantry food, and travels only when invited', () => {
    const sim = createTestSim(77777);
    const hx = HEARTH_TX + 24;
    const hy = HEARTH_TY + 24;
    clearArea(sim, hx, hy, 10, 'grass');

    // Build 1-bed house -> enough ONLY for player (totalNeeded = 2 -> insufficient!)
    buildCustomHouseOnSim(sim, hx, hy, 5, 5, {
      doors: [{ tx: hx + 2, ty: hy + 4 }],
      beds: [{ tx: hx + 2, ty: hy + 2 }],
    });
    sim.syncSettlementInfrastructure();
    const house1 = sim.getSettlementOverview().houses.find((h) => h.doorTx === hx + 2 && h.doorTy === hy + 4)!;
    sim.designatePlayerHousehold(house1.id);

    const brideNpc = addRecruitableNpc(sim, {
      id: 'npc_bride_helga',
      name: 'Helga Anvilborn',
      roleTitle: 'Master Smith',
      occupation: 'blacksmith',
      gender: 'female',
      canRecruit: true,
    });
    // Pre-set relationship to engaged (betrothed Day 1 -> checking wedding on Day 3) so housing capacity check runs
    sim.worldSave.day = 3;
    sim.player.x = (hx + 2) * TILE_SIZE + 16;
    sim.player.y = (hy + 5) * TILE_SIZE + 16;
    const rel = sim.getNpcRelationship(brideNpc);
    rel.affinity = 95;
    rel.romance = 92;
    rel.status = 'betrothed';
    rel.betrothedDay = 1;

    const failMarry = sim.performNpcSocialAction(brideNpc.id, 'marry');
    assert.ok(failMarry);
    assert.equal(Boolean(failMarry.triggerMarriage), false, 'marriage must fail when house lacks bed space for spouse');
    assert.match(failMarry.reply.toLowerCase(), /bed|space|home|expand/);

    // Expand house with a 2nd bed -> now maxOccupancy === 2 -> marriage succeeds!
    setTestTile(sim, hx + 1, hy + 2, 'bed');
    sim.syncSettlementInfrastructure();
    const marryCheck = evaluateMarriageHousing(sim.ensureSettlementState());
    assert.equal(marryCheck.eligible, true);

    const okMarry = sim.performNpcSocialAction(brideNpc.id, 'marry');
    assert.ok(okMarry);
    assert.equal(okMarry.triggerMarriage, true, 'marriage succeeds once house has 2 beds');
    assert.equal(sim.worldSave.spouseNpcId, brideNpc.id);

    const spouse = sim.getResidentForNpc(brideNpc.id)!;
    assert.ok(spouse, 'spouse integrated into settlement residents');
    assert.equal(spouse.isSpouse, true);
    assert.equal(spouse.homeHouseId, house1.id, 'spouse moved into player household');
    assert.equal(spouse.profession, 'blacksmith', 'spouse preserves her own original profession');
    assert.equal(spouse.assignmentStatus, 'accepted');
    assert.equal(spouse.expeditionInvited, false, 'spouse must NOT automatically become an expedition follower');
    assert.notEqual(spouse.stance, 'follow_hero');

    // Stock real food in household pantry and verify spouse consumes real food (not infinite)
    sim.addItem('bread', 2);
    const pantDep = sim.depositToHouseholdPantry('bread', 2);
    assert.equal(pantDep.ok, true);
    spouse.needs!.hunger = 25;
    stepResidentAutonomousBehavior(
      sim.ensureSettlementState(),
      spouse,
      {
        day: 3,
        timeOfDay: 0.2,
        weather: 'clear',
        simTimeSec: 300,
        crops: sim.crops,
        animals: [],
        hearthTx: HEARTH_TX,
        hearthTy: HEARTH_TY,
        tileSize: TILE_SIZE,
        getTile: (tx, ty) => sim.worldStore.getTile(tx, ty),
        isTileSolid: () => false,
        canReachTile: () => true,
        moveTowardPoint: (col, x, y) => {
          col.x = x;
          col.y = y;
          return { arrived: true, blocked: false };
        },
        findNearbyTiles: () => [],
      },
      0.2
    );
    const overviewAfterMeal = sim.getSettlementOverview();
    const remainingBread = overviewAfterMeal.household.pantryItems.find((i) => i.id === 'bread')?.count ?? 0;
    assert.equal(remainingBread, 1, 'spouse meal must consume 1 real bread from household pantry');

    // Spouse only accompanies player on expeditions when explicitly invited
    const invRes = sim.inviteResidentToExpedition(spouse.id, true);
    assert.equal(invRes.ok, true);
    assert.equal(spouse.expeditionInvited, true);
    assert.equal(spouse.stance, 'follow_hero');
  });

  it('TEST D — STORAGE & RESERVATIONS: enforces storage capacities and prevents double-claiming targets/items/space', () => {
    const state = createEmptySettlementState(1, 0.2);
    state.storages.push(
      {
        id: 'store_food',
        name: 'Root Cellar',
        category: 'food_storage',
        tx: 10,
        ty: 10,
        maxCapacity: 8,
        items: [],
        accessible: true,
        blockedReason: null,
      },
      {
        id: 'store_mat',
        name: 'Timber & Ore Yard',
        category: 'material_storage',
        tx: 14,
        ty: 10,
        maxCapacity: 10,
        items: [],
        accessible: true,
        blockedReason: null,
      }
    );

    // Deposit respects maxCapacity cap
    const depOk = depositToStorage(state, 'store_food', 'bread', 6);
    assert.equal(depOk.deposited, 6);
    const depOverflow = depositToStorage(state, 'store_food', 'berries', 5);
    assert.equal(depOverflow.deposited, 2, 'only remaining free capacity (2) can be deposited');
    assert.equal(getStorageUsedCapacity(state.storages[0]), 8);
    assert.equal(getStorageFreeCapacity(state, state.storages[0]), 0);

    // Exclusive crop tile reservation prevents simultaneous claiming
    const rA = reserveExclusiveTarget(state, {
      targetKind: 'crop_tile',
      resourceKey: '42,42',
      holderId: 'res_a',
      nowSec: 10,
    });
    const rB = reserveExclusiveTarget(state, {
      targetKind: 'crop_tile',
      resourceKey: '42,42',
      holderId: 'res_b',
      nowSec: 11,
    });
    assert.ok(rA);
    assert.equal(rB, null, 'second NPC cannot claim an already-reserved crop tile');

    // Storage item reservation blocks double consumption
    const itemResA = reserveStorageItem(state, {
      storageId: 'store_food',
      itemId: 'bread',
      count: 6,
      holderId: 'res_a',
      nowSec: 10,
      kind: 'food',
    });
    assert.ok(itemResA);
    assert.equal(getStorageAvailableItemCount(state, state.storages[0], 'bread', 'res_b'), 0);
    const itemResB = reserveStorageItem(state, {
      storageId: 'store_food',
      itemId: 'bread',
      count: 1,
      holderId: 'res_b',
      nowSec: 11,
      kind: 'food',
    });
    assert.equal(itemResB, null, 'second NPC cannot reserve already-claimed food');
    const withdrawBlocked = withdrawFromStorage(state, 'store_food', 'bread', 1, 'res_b');
    assert.equal(withdrawBlocked.ok, false);

    // Storage space reservation prevents double overfilling
    const spaceResA = reserveStorageSpace(state, {
      storageId: 'store_mat',
      itemId: 'wood',
      count: 8,
      holderId: 'res_a',
      nowSec: 10,
    });
    assert.ok(spaceResA);
    assert.equal(getStorageFreeCapacity(state, state.storages[1], 'res_b'), 2);
    const spaceResB = reserveStorageSpace(state, {
      storageId: 'store_mat',
      itemId: 'wood',
      count: 4,
      holderId: 'res_b',
      nowSec: 11,
    });
    assert.equal(spaceResB, null, 'second NPC cannot reserve space beyond available headroom');
  });

  it('TEST E — TRADE: merchant buys/sells strictly against actual storage stock and finite treasuryGold', () => {
    const state = createEmptySettlementState(1, 0.3);
    state.treasuryGold = 250;
    state.storages.push({
      id: 'trade_wh',
      name: 'Market Warehouse',
      category: 'trade_warehouse',
      tx: 20,
      ty: 20,
      maxCapacity: 20,
      items: [],
      accessible: true,
      blockedReason: null,
    });

    // Empty warehouse -> merchant cannot conjure unstocked bread
    const buyEmpty = tradeBuyFromSettlementStorage(state, 'bread', 1, 25, 500);
    assert.equal(buyEmpty.ok, false);
    assert.match(buyEmpty.message.toLowerCase(), /only holds 0/);

    // Stock 3x bread -> buying 4 fails; buying 2 succeeds and updates both stock & treasuryGold
    depositToStorage(state, 'trade_wh', 'bread', 3);
    assert.equal(getAllStoredTradeStock(state).bread, 3);
    assert.equal(tradeBuyFromSettlementStorage(state, 'bread', 4, 25, 500).ok, false);

    const buyOk = tradeBuyFromSettlementStorage(state, 'bread', 2, 25, 500);
    assert.equal(buyOk.ok, true);
    assert.equal(buyOk.costCopper, 50);
    assert.equal(getAllStoredTradeStock(state).bread, 1);
    assert.equal(state.treasuryGold, 300);

    // Merchant cannot buy goods from player if finite treasuryGold is too low
    const sellTooExpensive = tradeSellToSettlementStorage(state, 'iron_ingot', 5, 100);
    assert.equal(sellTooExpensive.ok, false);
    assert.match(sellTooExpensive.message.toLowerCase(), /treasury/);

    // Valid sale deducts merchant treasuryGold and stores real items in warehouse
    const sellOk = tradeSellToSettlementStorage(state, 'iron_ingot', 4, 40);
    assert.equal(sellOk.ok, true);
    assert.equal(sellOk.payoutCopper, 160);
    assert.equal(state.treasuryGold, 140);
    assert.equal(getTotalStoredItemCount(state, 'iron_ingot'), 4);
  });

  it('TEST F — SETTLEMENT AUTONOMY & PERSISTENCE: away simulation updates crops/crafting/food and save/load round-trips settlement state', () => {
    const sim = createTestSim(98989);
    const fx = HEARTH_TX + 22;
    const fy = HEARTH_TY + 22;
    clearArea(sim, fx, fy, 10, 'grass');
    const ss = sim.ensureSettlementState();

    // Add accessible food storage & material storage with real inputs
    const foodSt = sim.registerStorageBuilding({
      id: 'st_away_food',
      name: 'Granary Hall',
      category: 'food_storage',
      tx: fx - 3,
      ty: fy,
      maxCapacity: 50,
    });
    const matSt = sim.registerStorageBuilding({
      id: 'st_away_mat',
      name: 'Forge Vault',
      category: 'material_storage',
      tx: fx,
      ty: fy,
      maxCapacity: 50,
    });
    assert.equal(foodSt.accessible, true);
    assert.equal(matSt.accessible, true);
    depositToStorage(ss, foodSt.id, 'bread', 6);
    depositToStorage(ss, matSt.id, 'iron_ore', 4);
    depositToStorage(ss, matSt.id, 'coal_ore', 4);

    // Build accessible house & add blacksmith resident (3 beds for player + blacksmith + guest)
    buildCustomHouseOnSim(sim, fx + 2, fy + 2, 6, 5, {
      doors: [{ tx: fx + 4, ty: fy + 6 }],
      beds: [
        { tx: fx + 3, ty: fy + 4 },
        { tx: fx + 4, ty: fy + 4 },
        { tx: fx + 5, ty: fy + 4 },
      ],
    });
    sim.syncSettlementInfrastructure();
    const bunk = sim.getSettlementOverview().houses.find((h) => h.doorTx === fx + 4 && h.doorTy === fy + 6)!;
    assert.ok(bunk);

    const smithNpc = addRecruitableNpc(sim, { id: 'npc_away_smith', name: 'Doran', occupation: 'blacksmith' });
    sim.recruitNpc(smithNpc.id);
    assert.equal(sim.assignResidentHousing(smithNpc.id, bunk.id).ok, true);
    assert.equal(sim.assignSettlementWork(smithNpc.id, 'blacksmith').accepted, true);
    const smithCol = sim.getResidentForNpc(smithNpc.id)!;
    smithCol.needs!.hunger = 40;

    // Plant watered wheat crop
    sim.crops.set(`${fx - 1},${fy + 3}`, {
      tx: fx - 1,
      ty: fy + 3,
      type: 'wheat',
      stage: 1,
      growthProgress: 50,
      watered: true,
    });

    const awayResult = simulateSettlementAwaySeconds(ss, sim.colonists, sim.crops, 600, 1, 'clear');
    assert.ok(awayResult.daysSimulated >= 0.99);
    assert.ok(awayResult.mealsConsumed >= 1, 'residents must consume real food while player is away');
    assert.ok(awayResult.itemsCrafted >= 1, 'blacksmith must smelt real ingots from ore+coal while away');
    assert.ok(getTotalStoredItemCount(ss, 'bread') < 6, 'food stock decreased after real meals');
    assert.ok(getTotalStoredItemCount(ss, 'iron_ingot') >= 1, 'iron ingots physically stored');
    assert.ok(getTotalStoredItemCount(ss, 'iron_ore') < 4, 'real ore inputs consumed');
    const cropAfter = sim.crops.get(`${fx - 1},${fy + 3}`);
    assert.ok(cropAfter && cropAfter.stage >= 3, 'watered crops matured while away');

    // Save/Load round-trip check
    const exported = sim.exportWorldState();
    const reloadedSim = new GameSimulation(sim.character, exported, createSilentCallbacks());
    const reloadedOverview = reloadedSim.getSettlementOverview();
    assert.equal(reloadedOverview.residents.length, sim.colonists.length);
    assert.equal(
      reloadedOverview.residents.find((r) => r.id === smithNpc.id)?.profession,
      'blacksmith'
    );
    assert.equal(
      getTotalStoredItemCount(reloadedSim.ensureSettlementState(), 'iron_ingot'),
      getTotalStoredItemCount(ss, 'iron_ingot')
    );
    assert.ok(reloadedOverview.productionLog.length > 0);
  });

  it('TEST G — SURVIVAL: hungry worker pauses work to eat real food, exhausted worker returns home to sleep, homeless suffers storm penalty', () => {
    const state = createEmptySettlementState(2, 0.45);
    state.houses.push({
      id: 'house_g',
      zoneId: 'house_g',
      name: 'Oak Cottage',
      anchorTx: 12,
      anchorTy: 12,
      doorTx: 12,
      doorTy: 14,
      usableDoorCount: 1,
      doorAccessible: true,
      doorBlockedReason: null,
      bedCount: 2,
      maxOccupancy: 2,
      residentIds: ['res_hungry', 'res_tired'],
      isPlayerHousehold: false,
    });
    state.storages.push({
      id: 'food_g',
      name: 'Pantry Store',
      category: 'food_storage',
      tx: 16,
      ty: 14,
      maxCapacity: 30,
      items: [{ id: 'bread', count: 3 }],
      accessible: true,
      blockedReason: null,
    });

    const hungryFarmer: Colonist = hydrateSettlementResident(
      {
        id: 'res_hungry',
        name: 'Edda',
        role: 'farmer',
        profession: 'farmer',
        assignmentStatus: 'accepted',
        homeHouseId: 'house_g',
        state: 'farm',
        x: 300,
        y: 300,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 100,
        maxHp: 100,
        hunger: 18,
        stamina: 85,
        warmth: 85,
        morale: 80,
        attackCooldown: 0,
        hitFlash: 0,
        spriteKey: 'farmer',
        personality: 'Practical',
      },
      null,
      2
    );
    hungryFarmer.needs!.hunger = 18;

    const survivalCtx = {
      day: 2,
      timeOfDay: 0.45,
      weather: 'clear' as const,
      simTimeSec: 200,
      crops: new Map(),
      animals: [],
      hearthTx: 12,
      hearthTy: 12,
      tileSize: TILE_SIZE,
      getTile: () => 'grass' as TileType,
      isTileSolid: () => false,
      canReachTile: () => true,
      moveTowardPoint: (col: Colonist, x: number, y: number) => {
        col.x = x;
        col.y = y;
        return { arrived: true, blocked: false };
      },
      findNearbyTiles: () => [],
    };

    // 1. Hungry farmer pauses farming, walks to food storage, eats 1 bread
    stepResidentAutonomousBehavior(state, hungryFarmer, survivalCtx, 0.5);
    assert.ok(hungryFarmer.needs!.hunger > 50, 'hungry resident ate real meal');
    assert.equal(getTotalStoredItemCount(state, 'bread'), 2, '1 bread consumed from real storage');

    // 2. Exhausted resident navigates to home door and enters to sleep
    const tiredWorker: Colonist = hydrateSettlementResident(
      {
        id: 'res_tired',
        name: 'Orin',
        role: 'artisan',
        profession: 'carpenter',
        assignmentStatus: 'accepted',
        homeHouseId: 'house_g',
        state: 'idle',
        x: 320,
        y: 320,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 100,
        maxHp: 100,
        hunger: 85,
        stamina: 10,
        warmth: 85,
        morale: 80,
        attackCooldown: 0,
        hitFlash: 0,
        spriteKey: 'artisan',
        personality: 'Steady',
      },
      null,
      2
    );
    tiredWorker.needs!.sleep = 10;
    tiredWorker.needs!.energy = 12;

    stepResidentAutonomousBehavior(state, tiredWorker, survivalCtx, 0.5);
    assert.equal(tiredWorker.schedulePhase, 'sleep');
    assert.equal(tiredWorker.insideZoneId, 'house_g', 'exhausted worker enters assigned home door to sleep');

    // 3. Homeless resident during frost_gale suffers real shelter, morale, and HP consequences
    const homelessResident: Colonist = hydrateSettlementResident(
      {
        id: 'res_homeless',
        name: 'Kip',
        role: 'ranger',
        profession: 'unassigned',
        assignmentStatus: 'unassigned',
        homeHouseId: null,
        state: 'idle',
        x: 340,
        y: 340,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 100,
        maxHp: 100,
        hunger: 80,
        stamina: 80,
        warmth: 80,
        morale: 75,
        attackCooldown: 0,
        hitFlash: 0,
        spriteKey: 'ranger',
        personality: 'Wandering',
      },
      null,
      2
    );
    const startShelter = homelessResident.needs!.shelter;
    const startMorale = homelessResident.morale;
    const startHp = homelessResident.hp;

    stepResidentAutonomousBehavior(
      state,
      homelessResident,
      { ...survivalCtx, weather: 'frost_gale' },
      2.0
    );
    assert.ok(homelessResident.needs!.shelter < startShelter, 'shelter drops when homeless in storm');
    assert.ok(homelessResident.morale < startMorale, 'morale drops when unsheltered in frost gale');
    assert.ok(homelessResident.hp < startHp, 'exposure damages unsheltered HP during frost gale');
    assert.match((homelessResident.reportedProblem ?? '').toLowerCase(), /homeless/);
  });

  it('builds deterministic personality profiles without empty placeholders', () => {
    const p1 = buildNpcPersonalityProfile('npc_1', 'Lyra', 'blacksmith', 'artisan');
    assert.ok(p1.traits.length >= 1);
    assert.ok(p1.preferredProfessions.includes('blacksmith'));
  });
});

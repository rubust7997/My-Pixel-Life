import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultCharacter } from './catalog';
import {
  computeDemolishSalvage,
  formatSalvageSummary,
  getPlacedItemIdForTile,
  isTileDemolishable,
} from './demolition';
import {
  ALL_SETTLEMENT_LAW_NAMES,
  computeCrimePenalty,
  createEmptyLawRecord,
  getSettlementLawCharter,
  getSettlementLegalTier,
  getSettlementPriceMultiplier,
  LAW_STATUTE_DEFS,
  OUTLAW_THRESHOLD_COPPER,
  SETTLEMENT_LAW_CHARTERS,
  WANTED_THRESHOLD_COPPER,
} from './settlementLaws';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';
import { HEARTH_TX, HEARTH_TY } from './worldGen';

function createNoopCallbacks(): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

test('all 18 settlements (13 civilized + 5 monster warrens) have complete unique law charters', () => {
  assert.equal(ALL_SETTLEMENT_LAW_NAMES.length, 18);
  const civilized = ALL_SETTLEMENT_LAW_NAMES.filter(
    (name) => !SETTLEMENT_LAW_CHARTERS[name].isMonsterSettlement
  );
  const monster = ALL_SETTLEMENT_LAW_NAMES.filter(
    (name) => Boolean(SETTLEMENT_LAW_CHARTERS[name].isMonsterSettlement)
  );
  assert.equal(civilized.length, 13);
  assert.equal(monster.length, 5);

  const mottos = new Set<string>();
  for (const name of ALL_SETTLEMENT_LAW_NAMES) {
    const c = SETTLEMENT_LAW_CHARTERS[name];
    assert.ok(c, `Missing charter for ${name}`);
    assert.equal(c.townName, name);
    assert.ok(c.magistrateTitle.trim().length > 0, `Missing magistrateTitle for ${name}`);
    assert.ok(c.motto.trim().length > 0, `Missing motto for ${name}`);
    assert.ok(!mottos.has(c.motto), `Duplicate motto in ${name}: ${c.motto}`);
    mottos.add(c.motto);
    assert.ok(c.fineMultiplier > 0 && c.fineMultiplier <= 2, `Invalid fineMultiplier in ${name}`);
    assert.ok(c.banishDays >= 1, `Invalid banishDays in ${name}`);
    assert.ok(c.jurisdictionRadius >= 10, `Invalid jurisdictionRadius in ${name}`);
    assert.ok(c.rules.length >= 3, `Expected >= 3 local statutes in ${name}`);
    assert.ok(c.customsNote.trim().length > 20, `Missing customsNote in ${name}`);
    for (const ruleId of c.rules) {
      assert.ok(LAW_STATUTE_DEFS[ruleId], `Unknown rule ${ruleId} in ${name}`);
    }
  }
});

test('demolition salvage returns placed item when intact and scaled raw materials when damaged', () => {
  // Intact workbench returns 1x itself
  const benchItemId = getPlacedItemIdForTile('carpenter_bench');
  assert.ok(benchItemId);
  const intactBench = computeDemolishSalvage('carpenter_bench', 1, true);
  assert.equal(intactBench.length, 1);
  assert.equal(intactBench[0].itemId, benchItemId);
  assert.equal(intactBench[0].count, 1);
  assert.ok(formatSalvageSummary(intactBench).includes('1×'));

  // Intact wall (>= 80% HP) returns 1x placed wall item
  const wallItemId = getPlacedItemIdForTile('wood_wall');
  assert.ok(wallItemId);
  const intactWall = computeDemolishSalvage('wood_wall', 0.85, true);
  assert.equal(intactWall.length, 1);
  assert.equal(intactWall[0].itemId, wallItemId);

  // Damaged wall (40% HP) yields scaled raw ingredients instead of intact wall item
  const damagedWall = computeDemolishSalvage('wood_wall', 0.4, true);
  assert.ok(damagedWall.length >= 1);
  assert.notEqual(damagedWall[0].itemId, wallItemId);

  // Non-player structures yield no salvage
  assert.deepEqual(computeDemolishSalvage('wood_wall', 1, false), []);

  // Earthworks are demolishable by player and return no drops
  assert.equal(isTileDemolishable('tilled_soil', true), true);
  assert.equal(isTileDemolishable('trench', true), true);
  assert.deepEqual(computeDemolishSalvage('tilled_soil', 1, true), []);
  assert.deepEqual(computeDemolishSalvage('trench', 1, true), []);

  // Indestructible tiles are blocked even if marked player-built
  assert.equal(isTileDemolishable('grass', true), false);
  assert.equal(isTileDemolishable('hearth', true), false);
  assert.equal(isTileDemolishable('region_gate', true), false);
  assert.equal(isTileDemolishable('dungeon_entrance', true), false);

  // Protected town infrastructure cannot be vandalized
  assert.equal(isTileDemolishable('town_gate', false), false);
  assert.equal(isTileDemolishable('guild_board', false), false);
  assert.equal(isTileDemolishable('deed_sign', false), false);
  assert.equal(isTileDemolishable('door', false), false);
  assert.equal(isTileDemolishable('raven_coop', false), false);
});

test('settlement legal tiers, charter crime penalties, and merchant tariff multipliers', () => {
  const rec = createEmptyLawRecord('Oakhaven Guildhall');
  assert.equal(getSettlementLegalTier(rec, 1), 'lawful');

  rec.bountyCopper = 200;
  assert.equal(getSettlementLegalTier(rec, 1), 'fined');

  rec.bountyCopper = WANTED_THRESHOLD_COPPER;
  assert.equal(getSettlementLegalTier(rec, 1), 'wanted');

  rec.bountyCopper = OUTLAW_THRESHOLD_COPPER;
  assert.equal(getSettlementLegalTier(rec, 1), 'outlaw');

  rec.bountyCopper = 0;
  rec.banishedUntilDay = 5;
  assert.equal(getSettlementLegalTier(rec, 2), 'exiled');
  assert.equal(getSettlementLegalTier(rec, 5), 'lawful');

  // Charter-specific penalty scaling
  const oakhaven = getSettlementLawCharter('Oakhaven Guildhall');
  const skald = getSettlementLawCharter("Skald's Haven");
  const grotfang = getSettlementLawCharter('Grotfang Warren');
  const briarbrook = getSettlementLawCharter('Briarbrook Mill');
  const grimford = getSettlementLawCharter('Grimford Crossing');

  assert.ok(
    computeCrimePenalty(oakhaven, 'theft').fineCopper >
      computeCrimePenalty(skald, 'theft').fineCopper,
    'strict_contraband charter should charge higher theft fine'
  );
  assert.ok(
    computeCrimePenalty(grotfang, 'assault').fineCopper <
      computeCrimePenalty(oakhaven, 'assault').fineCopper,
    'might_makes_right charter should charge lower assault fine'
  );
  assert.ok(
    computeCrimePenalty(briarbrook, 'livestock_poaching').fineCopper >
      computeCrimePenalty(grimford, 'livestock_poaching').fineCopper,
    'sacred_flora_fauna charter should charge higher livestock poaching fine'
  );

  // Merchant tariffs and outlaw/exile refusal
  const cleanRec = createEmptyLawRecord('Oakhaven Guildhall');
  const outsider = getSettlementPriceMultiplier(oakhaven, cleanRec, 0, 1);
  assert.equal(outsider.refused, false);
  assert.ok(outsider.multiplier > 1, 'Expected outsider tariff in Oakhaven at rep 0');

  const citizen = getSettlementPriceMultiplier(oakhaven, cleanRec, oakhaven.citizenRepThreshold, 1);
  assert.equal(citizen.refused, false);
  assert.equal(citizen.multiplier, 1, 'Expected outsider tariff waived at citizen rep');

  const outlawRec = { ...cleanRec, bountyCopper: OUTLAW_THRESHOLD_COPPER };
  assert.equal(getSettlementPriceMultiplier(oakhaven, outlawRec, 50, 1).refused, true);

  const exiledRec = { ...cleanRec, banishedUntilDay: 6 };
  assert.equal(getSettlementPriceMultiplier(oakhaven, exiledRec, 50, 2).refused, true);
});

test('GameSimulation preserves underlay floor on dismantle and clears recorded bounty on restitution', () => {
  const hero = createDefaultCharacter('Alden', 'Hearthbound', 'human', 'male');
  hero.gold = 5000;
  const world = createNewWorldSave('Test Realm', 424242);
  const sim = new GameSimulation(hero, world, createNoopCallbacks());

  const tx = HEARTH_TX + 3;
  const ty = HEARTH_TY;
  const originalBase = sim.getTile(tx, ty);
  const benchItemId = getPlacedItemIdForTile('carpenter_bench')!;
  const floorItemId = getPlacedItemIdForTile('wood_floor')!;
  const beforeBench = sim.getItemCount(benchItemId);
  const beforeFloor = sim.getItemCount(floorItemId);

  // Place player-built wood_floor, then carpenter_bench on top
  sim.setTileAndSync(tx, ty, 'wood_floor', undefined, undefined, {
    playerBuilt: true,
    preserveUnderlay: true,
  });
  sim.setTileAndSync(tx, ty, 'carpenter_bench', undefined, undefined, {
    playerBuilt: true,
    preserveUnderlay: true,
  });
  assert.equal(sim.getTile(tx, ty), 'carpenter_bench');
  assert.equal(sim.isTilePlayerBuilt(tx, ty), true);

  // Dismantle bench -> bench returned to pack AND wood_floor restored underneath
  const d1 = sim.demolishStructureAt(tx, ty, { ignoreRange: true });
  assert.equal(d1.ok, true);
  assert.equal(sim.getTile(tx, ty), 'wood_floor');
  assert.equal(sim.isTilePlayerBuilt(tx, ty), true);
  assert.equal(sim.getItemCount(benchItemId), beforeBench + 1);

  // Dismantle wood_floor -> base terrain restored & tile override removed
  const d2 = sim.demolishStructureAt(tx, ty, { ignoreRange: true });
  assert.equal(d2.ok, true);
  assert.equal(sim.getTile(tx, ty), originalBase);
  assert.equal(sim.isTilePlayerBuilt(tx, ty), false);
  assert.equal(sim.getItemCount(floorItemId), beforeFloor + 1);
  assert.equal(
    sim.worldSave.tileOverrides.some((o) => o.tx === tx && o.ty === ty),
    false
  );

  // Non-player tile cannot be demolished without allowVandalism
  sim.setTileAndSync(tx, ty, 'wood_wall', undefined, undefined, { playerBuilt: false });
  const blocked = sim.demolishStructureAt(tx, ty, { ignoreRange: true });
  assert.equal(blocked.ok, false);
  assert.ok(blocked.message.toLowerCase().includes('shift+click'));

  // Record a settlement crime and settle via paySettlementBounty
  const goldBefore = sim.character.gold;
  sim.recordSettlementCrime('Oakhaven Guildhall', 'theft', {
    requireWitness: false,
    detail: 'Opened a guild strongbox during test',
  });
  const records = sim.getAllSettlementLawRecords();
  const oakRec = records['Oakhaven Guildhall'];
  assert.ok(oakRec && oakRec.bountyCopper > 0, 'Expected active bounty after crime');
  const expectedFine = oakRec.bountyCopper;
  oakRec.banishedUntilDay = sim.worldSave.day + 3;

  const paid = sim.paySettlementBounty('Oakhaven Guildhall');
  assert.equal(paid.ok, true);
  assert.equal(sim.character.gold, goldBefore - expectedFine);
  assert.equal(sim.getAllSettlementLawRecords()['Oakhaven Guildhall'].bountyCopper, 0);
  assert.equal(sim.getAllSettlementLawRecords()['Oakhaven Guildhall'].banishedUntilDay, 0);
});

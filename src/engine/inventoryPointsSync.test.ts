import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultCharacter } from './catalog';
import { getAvailableTalentPoints, getSpentTalentPoints } from './classSkillTrees';
import { GameSimulation, HudSnapshot, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';
import { collectUnequippedBagEntries } from '../components/WowBagSystem';

function createTrackedSim(race: Parameters<typeof createDefaultCharacter>[2] = 'human') {
  const hudSnapshots: HudSnapshot[] = [];
  let saveCalls = 0;
  const callbacks: SimulationCallbacks = {
    onHudUpdate: (hud) => {
      hudSnapshots.push(hud);
    },
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
    onSaveProgress: () => {
      saveCalls += 1;
    },
  };
  const character = createDefaultCharacter('Talia', 'Hearthbound', race, 'female');
  const worldSave = createNewWorldSave('Sync Test Realm', 981234);
  const sim = new GameSimulation(character, worldSave, callbacks);
  return {
    sim,
    hudSnapshots,
    getSaveCalls: () => saveCalls,
    latestHud: () => hudSnapshots[hudSnapshots.length - 1],
  };
}

test('addItem, consumeItem, and dropPackEntry update inventory immutably and sync WowBag entries', () => {
  const { sim, latestHud } = createTrackedSim('human');
  sim.character.inventory = [];

  assert.equal(sim.addItem('bread', 3), true);
  const invAfterAdd = sim.character.inventory;
  const breadEntryAfterAdd = invAfterAdd.find((i) => i.id === 'bread');
  assert.equal(breadEntryAfterAdd?.count, 3);
  assert.equal(collectUnequippedBagEntries(sim.character).find((e) => e.id === 'bread')?.count, 3);

  // Decrementing stack from 3 -> 2 must produce a new array & item object reference
  assert.equal(sim.consumeItem('bread', 1), true);
  assert.notEqual(sim.character.inventory, invAfterAdd);
  assert.equal(breadEntryAfterAdd?.count, 3, 'Prior inventory item reference should stay immutable');
  assert.equal(sim.character.inventory.find((i) => i.id === 'bread')?.count, 2);
  assert.equal(collectUnequippedBagEntries(sim.character).find((e) => e.id === 'bread')?.count, 2);

  // Dropping remaining stack removes it immediately and emits HUD
  assert.equal(sim.dropPackEntry('item', 'bread'), true);
  assert.equal(sim.character.inventory.some((i) => i.id === 'bread'), false);
  assert.equal(collectUnequippedBagEntries(sim.character).some((e) => e.id === 'bread'), false);
  assert.ok(latestHud(), 'Dropping pack entry should emit a HUD snapshot');
});

test('timed consumable usage consumes item, updates inventory immutably, saves, and emits HUD', () => {
  const { sim, hudSnapshots, getSaveCalls } = createTrackedSim('human');
  sim.character.inventory = [];
  sim.addItem('bread', 1);
  sim.player.hunger = 50;

  const invBeforeUse = sim.character.inventory;
  const started = sim.useConsumableItem('bread');
  assert.equal(started, true);
  assert.equal(sim.getItemCount('bread'), 1, 'Item remains until timed action completes');

  const savesBefore = getSaveCalls();
  const hudsBefore = hudSnapshots.length;

  // Step simulation forward past bread consumption duration
  for (let i = 0; i < 60; i++) {
    sim.step(0.1, null);
  }

  assert.notEqual(sim.character.inventory, invBeforeUse);
  assert.equal(sim.getItemCount('bread'), 0);
  assert.equal(collectUnequippedBagEntries(sim.character).some((e) => e.id === 'bread'), false);
  assert.ok(getSaveCalls() > savesBefore, 'Completing consumable should trigger onSaveProgress');
  assert.ok(hudSnapshots.length > hudsBefore, 'Completing consumable should emit updated HUD');
});

test('learning and resetting class talents immediately updates talent points, maps, and HUD', () => {
  const { sim, latestHud, getSaveCalls } = createTrackedSim('human');
  sim.character.stats = { ...sim.character.stats, level: 10 };
  sim.character.specializedClass = 'Hearth Vanguard';
  sim.character.gold = 50000;

  const initialAvailable = getAvailableTalentPoints(sim.character);
  assert.ok(initialAvailable >= 2, `Expected >= 2 talent points at Lv.10 specialized, got ${initialAvailable}`);

  const talentsBefore = sim.character.classTalents;
  const hotbarBefore = sim.character.hotbar;
  const savesBefore = getSaveCalls();

  const res = sim.learnClassTalent('hv_vanguard_strike');
  assert.equal(res.ok, true);
  assert.equal(res.newRank, 1);
  assert.notEqual(sim.character.classTalents, talentsBefore);
  assert.notEqual(sim.character.hotbar, hotbarBefore);
  assert.equal(getSpentTalentPoints(sim.character, 'hearth_vanguard'), 1);
  assert.equal(getAvailableTalentPoints(sim.character), initialAvailable - 1);
  assert.equal(latestHud()?.talentPoints, initialAvailable - 1);
  assert.ok(getSaveCalls() > savesBefore);

  // Respec refunds point immediately and clears hotbar class_skill
  const respec = sim.respecClassTalents();
  assert.equal(respec.ok, true);
  assert.equal(respec.refunded, 1);
  assert.equal(getAvailableTalentPoints(sim.character), initialAvailable);
  assert.equal(latestHud()?.talentPoints, initialAvailable);
});

test('animal skill upgrade decrements skillPoints immutably and emits updated HUD', () => {
  const { sim, latestHud, getSaveCalls } = createTrackedSim('wolf');
  sim.character.stats = { ...sim.character.stats, skillPoints: 2 };
  const statsBefore = sim.character.stats;
  const levelsBefore = sim.character.animalSkillLevels;
  const savesBefore = getSaveCalls();

  const ok = sim.upgradeAnimalSkill('wolf_pounce');
  assert.equal(ok, true);
  assert.notEqual(sim.character.stats, statsBefore);
  assert.notEqual(sim.character.animalSkillLevels, levelsBefore);
  assert.equal(statsBefore.skillPoints, 2);
  assert.equal(sim.character.stats.skillPoints, 1);
  assert.equal(latestHud()?.skillPoints, 1);
  assert.ok(getSaveCalls() > savesBefore);
});

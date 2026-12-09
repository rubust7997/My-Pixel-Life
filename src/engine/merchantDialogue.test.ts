import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMerchantCounterReaction,
  buildMerchantGreetingLine,
  getVoicePitchForSpeaker,
  resolveMerchantPersona,
} from './merchantDialogue';
import { createDefaultCharacter } from './catalog';
import { GameSimulation, HudSnapshot } from './simulation';
import { createNewWorldSave } from './storage';

test('getVoicePitchForSpeaker scales sensibly by gender, race, and patron status', () => {
  const femaleElf = getVoicePitchForSpeaker({
    speakerName: 'Lyra',
    gender: 'female',
    race: 'elf',
    occupation: 'merchant',
  });
  const maleDwarf = getVoicePitchForSpeaker({
    speakerName: 'Borin',
    gender: 'male',
    race: 'dwarf',
    occupation: 'blacksmith',
  });
  const patron = getVoicePitchForSpeaker({
    speakerName: 'Aurelion',
    gender: 'male',
    isPatron: true,
  });

  assert.ok(femaleElf > maleDwarf, 'Female elf voice should pitch higher than male dwarf');
  assert.ok(patron >= 0.65 && patron <= 0.8, 'Patron voice should sit in deep resonant register');
});

test('resolveMerchantPersona and counter banter reflect town specialization, rank, and fluency', () => {
  const fallback = resolveMerchantPersona('Frostford Keep', 'mining_forge', null);
  assert.equal(fallback.name, 'Frostford Counter Steward');
  assert.equal(fallback.occupation, 'blacksmith');

  const greetingLowLang = buildMerchantGreetingLine({
    merchantName: fallback.name,
    townName: 'Frostford Keep',
    playerName: 'Aria',
    guildPoints: 250,
    rep: 40,
    standing: 'Friendly',
    fluency: 10,
    langName: 'Ashen',
    weather: 'clear',
    shortageNames: ['Iron Ingot'],
    surplusNames: [],
  });
  assert.match(greetingLowLang, /Phrasebook/i);

  const greetingRanked = buildMerchantGreetingLine({
    merchantName: fallback.name,
    townName: 'Frostford Keep',
    playerName: 'Aria',
    guildPoints: 350,
    rep: 90,
    standing: 'Honored',
    fluency: 90,
    langName: 'Ashen',
    weather: 'blood_moon',
    shortageNames: ['Iron Ingot'],
    surplusNames: [],
  });
  assert.match(greetingRanked, /A-Rank Champion/);
  assert.match(greetingRanked, /Blood Moon/);

  const shortageSold = buildMerchantCounterReaction({
    event: 'sold',
    itemName: 'Iron Ingot',
    demandTag: 'Shortage',
    fluency: 80,
    count: 3,
  });
  assert.match(shortageSold, /shortage silver/i);
});

test('GameSimulation emitHud surfaces guildPoints, nearestNpcRole, and activeTrackedQuest and getNearestMarketContext resolves a live merchant', () => {
  const char = createDefaultCharacter('Alden', 'warrior', 'human');
  char.guildPoints = 125;
  const world = createNewWorldSave('Frontier Test', 4242);
  world.quests.push({
    id: 'q_bounty_test',
    giverName: 'Oakhaven Guildhall',
    title: 'Clear Timber Wolves',
    description: 'Cull 3 wolves prowling the road.',
    category: 'bounty',
    objectiveType: 'kill',
    targetKey: 'wolf',
    targetCount: 3,
    progress: 1,
    rewardGold: 800,
    rewardXp: 45,
    completed: false,
    claimed: false,
  });

  const hudSnapshots: HudSnapshot[] = [];
  const sim = new GameSimulation(char, world, {
    onHudUpdate: (snap) => {
      hudSnapshots.push(snap);
    },
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
    onSaveProgress: () => {},
  });
  sim.emitHud();
  const initialHud = hudSnapshots[hudSnapshots.length - 1];

  assert.equal(initialHud?.guildPoints, 125);
  assert.ok(initialHud?.activeTrackedQuest, 'Initial activeTrackedQuest should be populated when uncompleted side quests exist');

  // Marking the bounty completed should immediately prioritize it as ready-to-turn-in
  const bounty = world.quests.find((q) => q.id === 'q_bounty_test');
  assert.ok(bounty);
  bounty.progress = 3;
  bounty.completed = true;
  sim.emitHud();
  const readyHud = hudSnapshots[hudSnapshots.length - 1];
  assert.equal(readyHud?.activeTrackedQuest?.id, 'q_bounty_test');
  assert.equal(readyHud?.activeTrackedQuest?.completed, true);

  const ctx = sim.getNearestMarketContext();
  assert.ok(ctx.merchantNpc, 'Nearest market context should attach a live trading NPC when present in the realm');
});

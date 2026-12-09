import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultCharacter } from './catalog';
import { ALL_FACTION_IDS, createDefaultWorldConsequences, FACTION_DETAILS } from './isekaiSaga';
import {
  DEFENDER_STIPEND_MIN_KILLS,
  DEFENDER_STIPEND_MIN_REP,
  evaluateNpcRecognition,
  getWorldBalanceSummary,
  hasPlayerDefendedTown,
  isNpcIntroduced,
} from './questConsequences';
import { getFactionQuestBoard } from './questGen';
import { createEmptyLawRecord } from './settlementLaws';
import { getNpcSpokenLanguage } from './languages';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';
import { TILE_SIZE } from './worldGen';
import { ScriptedEventState } from '../types/game';

function createCallbacks(events: ScriptedEventState[] = []): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
    onScriptedEvent: (ev) => {
      events.push(ev);
    },
  };
}

function createSim(
  race: Parameters<typeof createDefaultCharacter>[2] = 'human',
  gender: 'male' | 'female' = 'female',
  events: ScriptedEventState[] = []
) {
  const character = createDefaultCharacter('Aria', 'Hearthbound', race, gender);
  const worldSave = createNewWorldSave('Test Realm', 424242);
  return new GameSimulation(character, worldSave, createCallbacks(events));
}

test('unearned village stipend bug fix: requires per-town defense, physical presence, clean law record, and persists across reloads', () => {
  const events: ScriptedEventState[] = [];
  const sim = createSim('human', 'female', events);

  // Find two towns that share the hearthwardens faction
  const hearthTowns = sim.towns.filter((t) => t.kind !== 'guild_citadel' && t.kind !== 'marsh_haven');
  assert.ok(hearthTowns.length >= 2, `Expected >= 2 hearthwardens towns, got ${hearthTowns.length}`);
  const [townA, townB] = hearthTowns;

  // Raise global faction rep well above threshold WITHOUT defending either town
  sim.character.factions.hearthwardens = DEFENDER_STIPEND_MIN_REP + 40;
  const startingGold = sim.character.gold;

  // Standing in Town A with zero defense kills/events must NOT trigger a stipend
  sim.player.x = townA.tx * TILE_SIZE + 16;
  sim.player.y = townA.ty * TILE_SIZE + 16;
  sim.checkPositiveDecrees();
  assert.equal(events.length, 0, 'Should not grant stipend in undefended Town A');
  assert.equal(sim.character.gold, startingGold);

  // Even after 4 defense kills (< DEFENDER_STIPEND_MIN_KILLS), still not eligible
  sim.recordTownDefenseKill(townA.name, DEFENDER_STIPEND_MIN_KILLS - 1);
  assert.equal(hasPlayerDefendedTown(townA.name, sim.worldSave.consequences), false);
  sim.checkPositiveDecrees();
  assert.equal(events.length, 0);

  // Complete threshold for Town A, but if player is Wanted (bounty >= 100), block stipend
  sim.recordTownDefenseKill(townA.name, 1);
  assert.equal(hasPlayerDefendedTown(townA.name, sim.worldSave.consequences), true);
  sim.worldSave.settlementLawState = {
    ...(sim.worldSave.settlementLawState ?? {}),
    [townA.name]: { ...createEmptyLawRecord(townA.name), bountyCopper: 150 },
  };
  sim.checkPositiveDecrees();
  assert.equal(events.length, 0, 'Wanted player must not receive protector stipend');

  // Clear bounty, but move far away from Town A -> must NOT award remotely
  sim.worldSave.settlementLawState[townA.name].bountyCopper = 0;
  sim.player.x = (townA.tx + 40) * TILE_SIZE;
  sim.player.y = (townA.ty + 40) * TILE_SIZE;
  sim.checkPositiveDecrees();
  assert.equal(events.length, 0, 'Must be visiting the defended town to receive its decree');

  // Return inside Town A -> award ONCE and persist in decreeAwardedTowns
  sim.player.x = townA.tx * TILE_SIZE + 16;
  sim.player.y = townA.ty * TILE_SIZE + 16;
  sim.checkPositiveDecrees();
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'elder_decree');
  assert.equal(events[0].townName, townA.name);
  assert.equal(sim.character.gold, startingGold + 7500);
  assert.ok(sim.worldSave.consequences?.decreeAwardedTowns?.includes(townA.name));

  // Move to Town B (same hearthwardens faction, NOT defended) -> must NOT award
  sim.player.x = townB.tx * TILE_SIZE + 16;
  sim.player.y = townB.ty * TILE_SIZE + 16;
  sim.checkPositiveDecrees();
  assert.equal(events.length, 1, 'Undefended sibling Town B must not pay a stipend');

  // Reloading a brand new GameSimulation from the saved world MUST NOT double-pay Town A
  const reloadEvents: ScriptedEventState[] = [];
  const reloaded = new GameSimulation(sim.character, sim.worldSave, createCallbacks(reloadEvents));
  reloaded.player.x = townA.tx * TILE_SIZE + 16;
  reloaded.player.y = townA.ty * TILE_SIZE + 16;
  reloaded.checkPositiveDecrees();
  assert.equal(reloadEvents.length, 0, 'Reloaded world must remember already-awarded town decree');
});

test('per-faction quest boards cover all 9 factions with branching choices, hostility redemption, and race/gender/animal tailoring', () => {
  for (const factionId of ALL_FACTION_IDS) {
    const board = getFactionQuestBoard(factionId, 3, 12, {
      playerRace: 'human',
      playerGender: 'female',
      playerName: 'Aria',
      factions: { [factionId]: 40 },
    });
    assert.ok(board.length >= 4, `Expected >= 4 contracts for ${factionId}, got ${board.length}`);
    for (const entry of board) {
      assert.ok(
        (entry.quest.choices?.length ?? 0) >= 2,
        `Contract "${entry.quest.title}" (${factionId}) must include >= 2 branching choices`
      );
    }

    // Hostile standing must always leave at least 1 unlocked redemption path
    const hostileBoard = getFactionQuestBoard(factionId, 3, 6, {
      playerRace: 'human',
      playerGender: 'male',
      playerName: 'Alden',
      factions: { [factionId]: -45 },
    });
    const unlockedHostile = hostileBoard.filter((e) => !e.locked);
    assert.ok(
      unlockedHostile.length >= 1,
      `Hostile hero should have at least 1 unlocked contract for ${factionId}`
    );
  }

  // Gender & race context reactivity
  const femaleHuman = getFactionQuestBoard('hearthwardens', 1, 5, {
    playerRace: 'human',
    playerGender: 'female',
    playerName: 'Lyra',
    factions: { hearthwardens: 20 },
  })[0].quest;
  const maleOrc = getFactionQuestBoard('hearthwardens', 1, 5, {
    playerRace: 'orc',
    playerGender: 'male',
    playerName: 'Grom',
    factions: { hearthwardens: 20 },
  })[0].quest;
  assert.notEqual(
    `${femaleHuman.description} ${femaleHuman.contextNote ?? ''}`,
    `${maleOrc.description} ${maleOrc.contextNote ?? ''}`,
    'Quest framing should adapt to player race and gender'
  );

  // Animal origin gets 0 gold reward
  const wolfBoard = getFactionQuestBoard('verdant_circle', 2, 5, {
    playerRace: 'wolf',
    playerGender: 'male',
    playerName: 'Fang',
    factions: { verdant_circle: 35 },
  });
  assert.ok(wolfBoard.length > 0);
  for (const entry of wolfBoard) {
    assert.equal(entry.quest.rewardGold, 0, 'Animal hero quests should not grant coin rewards');
  }
});

test('NPC introductions start unintroduced, update affinity/world balance, and detect fame & infamy recognition', () => {
  const sim = createSim('elf', 'female');
  const npc = sim.npcs.find((n) => !n.dead && n.faction !== 'patron' && Boolean(n.townName));
  assert.ok(npc, 'Expected at least one non-patron town NPC');

  const initialRel = sim.getNpcRelationship(npc);
  assert.equal(isNpcIntroduced(npc, initialRel), false, 'New non-patron NPC should start unintroduced');

  // Cannot receive personal NPC quest until introduced
  const offerBefore = sim.getNpcQuestOffer(npc);
  assert.equal(offerBefore.requiresIntro, true);
  assert.equal(offerBefore.quest ?? null, null);

  // Cannot introduce if hero does not know NPC's language (< 25% fluency)
  const npcLang = getNpcSpokenLanguage(npc);
  sim.character.languages = { ...(sim.character.languages ?? {}), [npcLang]: 10 };
  const blockedIntro = sim.introduceToNpc(npc, 'polite');
  assert.equal(blockedIntro.ok, false, 'Introduction must be refused when hero lacks 25% language fluency');
  assert.equal(isNpcIntroduced(npc, sim.getNpcRelationship(npc)), false);

  // Learn enough language -> introduce politely -> marks introduced, shifts affinity & orderChaos positively
  sim.character.languages[npcLang] = 35;
  const beforeOrder = sim.worldSave.consequences?.worldBalance?.orderChaos ?? 0;
  const introRes = sim.introduceToNpc(npc, 'polite');
  assert.equal(introRes.ok, true);
  assert.equal(introRes.relationship.introduced, true);
  assert.equal(isNpcIntroduced(npc, sim.getNpcRelationship(npc)), true);
  assert.ok(introRes.affinityDelta > 0);
  assert.ok((sim.worldSave.consequences?.worldBalance?.orderChaos ?? 0) > beforeOrder);

  // Fame recognition (Demon King slain + Exalted rep)
  const famedChar = createDefaultCharacter('Sera', 'Dawnbringer', 'human', 'female');
  famedChar.stats.level = 18;
  famedChar.factions[npc.factionId] = 170;
  const famedConseq = createDefaultWorldConsequences();
  famedConseq.demonKingSlain = 1;
  famedConseq.questsCompletedTotal = 25;
  const famedRec = evaluateNpcRecognition({
    npc,
    character: famedChar,
    consequences: famedConseq,
    day: 20,
  });
  assert.equal(famedRec.recognizedOnSight, true);
  assert.ok(famedRec.tier === 'legend' || famedRec.tier === 'famed', `Got tier ${famedRec.tier}`);

  // Infamy recognition (heavy local bounty + innocent kills)
  const outlawChar = createDefaultCharacter('Vex', 'Ashblade', 'human', 'male');
  outlawChar.factions[npc.factionId] = -60;
  const outlawConseq = createDefaultWorldConsequences();
  outlawConseq.innocentsSlain = 6;
  const lawRec = { ...createEmptyLawRecord(npc.townName ?? 'Oakhaven'), bountyCopper: 900 };
  const infamousRec = evaluateNpcRecognition({
    npc,
    character: outlawChar,
    consequences: outlawConseq,
    lawRecord: lawRec,
    day: 10,
  });
  assert.equal(infamousRec.recognizedOnSight, true);
  assert.equal(infamousRec.isInfamous, true);
  assert.ok(
    infamousRec.tier === 'notorious' || infamousRec.tier === 'dreaded',
    `Got tier ${infamousRec.tier}`
  );
});

test('personal NPC quest lifecycle and branching resolution shift world balance, rep, NPC trust, memory, and town defense credit', () => {
  const sim = createSim('human', 'male');
  sim.character.stats.level = 6;
  const npc = sim.npcs.find((n) => !n.dead && n.faction !== 'patron' && Boolean(n.townName));
  assert.ok(npc && npc.townName);
  const questNpcLang = getNpcSpokenLanguage(npc);
  sim.character.languages = { ...(sim.character.languages ?? {}), [questNpcLang]: 50 };

  sim.introduceToNpc(npc, 'polite');
  const offer = sim.getNpcQuestOffer(npc);
  assert.ok(offer.quest, `Expected personal quest offer after introduction, got reason: ${offer.reason}`);
  const quest = offer.quest!;
  assert.equal(quest.giverNpcId, npc.id);
  assert.ok((quest.choices?.length ?? 0) >= 2, 'Personal NPC quest should have branching choices');

  const acceptRes = sim.acceptNpcQuest(npc, quest);
  assert.equal(acceptRes.ok, true);

  // Mark objective complete and turn in directly to the giver with a non-default choice
  const stored = sim.worldSave.quests.find((q) => q.id === quest.id)!;
  stored.progress = stored.targetCount;
  stored.completed = true;

  const pickedChoice =
    stored.choices!.find((c) => c.balanceShift && Object.keys(c.balanceShift).length > 0) ??
    stored.choices![0];

  const relBefore = { ...sim.getNpcRelationship(npc) };
  const balBefore = { ...(sim.worldSave.consequences?.worldBalance ?? { orderChaos: 0, mercyRuthless: 0, mortalWildborn: 0 }) };
  const defEventsBefore = sim.worldSave.consequences?.defendedTownEvents?.[npc.townName] ?? 0;
  const repBefore = sim.character.factions[npc.factionId] ?? 0;

  const claimRes = sim.claimQuestById(stored.id, pickedChoice.id, npc.id);
  assert.equal(claimRes.ok, true);
  assert.equal(stored.claimed, true);
  assert.equal(stored.chosenResolutionId, pickedChoice.id);
  assert.ok((stored.worldImpactSummary ?? '').length > 0);

  const relAfter = sim.getNpcRelationship(npc);
  assert.equal(relAfter.questsCompletedForNpc, (relBefore.questsCompletedForNpc ?? 0) + 1);
  assert.ok((relAfter.rememberedDeeds?.length ?? 0) >= 1, 'NPC should remember completed deed');
  assert.ok(
    (claimRes.npcAffinityDelta ?? 0) >= (pickedChoice.npcAffinityDelta ?? 0) + 4,
    'In-person turn-in should include +4 affinity bonus'
  );

  // World balance shifted according to picked choice
  const balAfter = sim.worldSave.consequences!.worldBalance!;
  const changed =
    balAfter.orderChaos !== balBefore.orderChaos ||
    balAfter.mercyRuthless !== balBefore.mercyRuthless ||
    balAfter.mortalWildborn !== balBefore.mortalWildborn;
  if (pickedChoice.balanceShift && Object.values(pickedChoice.balanceShift).some((v) => (v ?? 0) !== 0)) {
    assert.equal(changed, true, 'Branching choice should shift World Balance');
  }

  // Choice history recorded & town defense credit incremented
  assert.ok((sim.worldSave.consequences?.choiceHistory?.length ?? 0) >= 1);
  assert.equal(
    sim.worldSave.consequences?.defendedTownEvents?.[npc.townName],
    defEventsBefore + 1
  );

  // Faction standing updated (and rival exists check)
  const expectedFaction = stored.rewardRep?.faction ?? npc.factionId;
  if (expectedFaction === npc.factionId) {
    assert.notEqual(sim.character.factions[npc.factionId], repBefore);
  }
  assert.ok(FACTION_DETAILS[npc.factionId]);

  // Verify World Balance summary exposes real gameplay modifiers at extremes
  const chaoticRuthless = getWorldBalanceSummary({ orderChaos: -60, mercyRuthless: -60, mortalWildborn: 0 });
  const lawfulMerciful = getWorldBalanceSummary({ orderChaos: 60, mercyRuthless: 60, mortalWildborn: 0 });
  assert.ok(lawfulMerciful.priceMult < chaoticRuthless.priceMult);
  assert.ok(chaoticRuthless.bountyGoldMult > lawfulMerciful.bountyGoldMult);
  assert.ok(chaoticRuthless.hostileSpawnMult > lawfulMerciful.hostileSpawnMult);
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeChildStage,
  computeRelationStatus,
  createFamilyChild,
  executeSocialInteraction,
  getChildPaperDollScale,
  getGiftReaction,
  getOrInitRelationship,
  MAX_FAMILY_CHILDREN,
  performChildCareAction,
} from './npcRelations';
import { buildHeroPaperDollSpec, buildNpcPaperDollSpec } from './paperDoll';
import { buildOfflineNpcGreeting, generateOfflineChatReply, getQuestionDeckForNpc } from './npcChatEngine';
import { WorldNPC } from '../types/game';

function makeNpc(overrides: Partial<WorldNPC> = {}): WorldNPC {
  return {
    id: 'npc_bryn',
    name: 'Bryn Ironhand',
    roleTitle: 'Master Blacksmith',
    faction: 'merchant',
    factionId: 'guild',
    occupation: 'blacksmith',
    race: 'dwarf',
    gender: 'male',
    townName: 'Oakhaven Guildhall',
    persona: 'Gruff yet warm craftsman who loves fine steel.',
    x: 400,
    y: 400,
    canTrade: true,
    canRecruit: false,
    recruited: false,
    spriteKey: 'blacksmith',
    ...overrides,
  };
}

describe('Dwarf proportions (half height, full human width)', () => {
  it('sets dwarf hero and NPC spriteScaleX to full human width and spriteScaleY to half height', () => {
    const heroDwarf = buildHeroPaperDollSpec({ heroGrid: [], race: 'dwarf', gender: 'male' });
    const npcDwarf = buildNpcPaperDollSpec({
      id: 'npc_d',
      name: 'Thorek Hammerfell',
      spriteKey: 'blacksmith',
      race: 'dwarf',
      gender: 'male',
      occupation: 'blacksmith',
    });
    assert.ok(Math.abs((heroDwarf.spriteScaleX ?? 1) - 1.02) < 0.02);
    assert.ok(Math.abs((heroDwarf.spriteScaleY ?? 1) - 0.54) < 0.02);
    assert.ok(Math.abs((npcDwarf.spriteScaleX ?? 1) - 1.02) < 0.02);
    assert.ok(Math.abs((npcDwarf.spriteScaleY ?? 1) - 0.54) < 0.02);

    const childDwarfScale = getChildPaperDollScale('child', 'dwarf');
    assert.ok(childDwarfScale.scaleX > childDwarfScale.scaleY * 1.25);
  });
});

describe('Sims relationships, romance, marriage, rivalries & honor duels', () => {
  it('requires multi-day courtship, engagement, enclosed house, and bed before marriage', () => {
    const npc = makeNpc();
    const rels: Record<string, ReturnType<typeof getOrInitRelationship>> = {};
    const rel = getOrInitRelationship(rels, npc, 1);
    assert.equal(rel.status, 'stranger');

    // Day 1: cannot instantly flirt or propose to a stranger
    const earlyFlirt = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'flirt',
      day: 1,
      playerName: 'Alden',
      rng: () => 0.1,
    });
    assert.equal(earlyFlirt.romanceDelta, 0);

    // Build genuine warmth over Day 1
    for (let i = 0; i < 4; i++) {
      executeSocialInteraction({
        npc,
        relation: rel,
        action: 'deep_talk',
        day: 1,
        playerName: 'Alden',
        rng: () => 0.1,
      });
    }
    assert.ok(rel.affinity >= 20);
    assert.ok(['acquaintance', 'friend', 'best_friend'].includes(rel.status));

    // Court over several days to build affinity & romance (respecting daily romance cap)
    for (let d = 2; d <= 8; d++) {
      executeSocialInteraction({ npc, relation: rel, action: 'deep_talk', day: d, playerName: 'Alden', rng: () => 0.1 });
      executeSocialInteraction({ npc, relation: rel, action: 'flirt', day: d, playerName: 'Alden', rng: () => 0.2 });
      executeSocialInteraction({ npc, relation: rel, action: 'sweet_words', day: d, playerName: 'Alden', rng: () => 0.2 });
      executeSocialInteraction({ npc, relation: rel, action: 'embrace', day: d, playerName: 'Alden', rng: () => 0.2 });
    }
    assert.ok(rel.affinity >= 55);
    assert.ok(rel.romance >= 72);

    const proposeRes = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'propose',
      day: 8,
      playerName: 'Alden',
    });
    assert.equal(proposeRes.ok, true);
    assert.equal(rel.status, 'betrothed');

    // Same-day marriage is rejected; also requires house + bed on next day
    const sameDayMarry = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'marry',
      day: 8,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: true,
    });
    assert.equal(sameDayMarry.ok, false);

    const noBedMarry = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'marry',
      day: 9,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: false,
    });
    assert.equal(noBedMarry.ok, false);

    const marryRes = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'marry',
      day: 9,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: true,
    });
    assert.equal(marryRes.ok, true);
    assert.equal(marryRes.triggerMarriage, true);
    assert.equal(rel.married, true);
    assert.equal(rel.status, 'spouse');
  });

  it('allows creating enemies via insults, repairing via apology, and triggering honor duels', () => {
    const npc = makeNpc();
    const rels: Record<string, ReturnType<typeof getOrInitRelationship>> = {};
    const rel = getOrInitRelationship(rels, npc, 1);

    for (let i = 0; i < 6; i++) {
      executeSocialInteraction({
        npc,
        relation: rel,
        action: 'insult',
        day: 1,
        playerName: 'Alden',
      });
    }
    assert.ok(rel.affinity <= -60);
    assert.equal(rel.status, 'nemesis');

    const duelRes = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'challenge_duel',
      day: 1,
      playerName: 'Alden',
    });
    assert.equal(duelRes.ok, true);
    assert.equal(duelRes.triggerDuel, true);
    assert.equal(duelRes.duelHonorMode, 'rivalry');

    const apol = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'apologize',
      day: 2,
      playerName: 'Alden',
    });
    assert.ok(apol.affinityDelta > 0);
  });

  it('gives occupation-loved gift bonuses and manages divorce cleanly', () => {
    const npc = makeNpc({ occupation: 'blacksmith' });
    const rels: Record<string, ReturnType<typeof getOrInitRelationship>> = {};
    const rel = getOrInitRelationship(rels, npc, 1);

    const loved = getGiftReaction(npc, 'steel_ingot', rel, 'Alden');
    assert.equal(loved.tier, 'loved');
    assert.ok(loved.affinityDelta >= 20);

    const disliked = getGiftReaction(npc, 'bone_shard', rel, 'Alden');
    assert.equal(disliked.tier, 'disliked');
    assert.ok(disliked.affinityDelta < 0);

    rel.married = true;
    rel.affinity = 90;
    rel.romance = 100;
    rel.status = computeRelationStatus(90, 100, true);
    const divRes = executeSocialInteraction({
      npc,
      relation: rel,
      action: 'break_up',
      day: 4,
      playerName: 'Alden',
    });
    assert.equal(divRes.triggerDivorce, true);
    assert.equal(rel.married, false);
    assert.equal(rel.romance, 0);
  });
});

describe('Family children & offline speech engine social expansions', () => {
  it('gates conception/adoption by house & bed, grows all 5 Sims child stages, and supports parenting', () => {
    const spouse = makeNpc({ race: 'dwarf' });
    const child = createFamilyChild({
      player: { race: 'human', name: 'Alden' },
      spouse,
      day: 3,
      homeTx: 0,
      homeTy: 0,
      kind: 'birth',
      rng: () => 0.15,
    });
    assert.equal(child.stage, 'baby');
    assert.equal(computeChildStage(3, 4), 'baby');
    assert.equal(computeChildStage(3, 5), 'toddler');
    assert.equal(computeChildStage(3, 8), 'child');
    assert.equal(computeChildStage(3, 12), 'teen');
    assert.equal(computeChildStage(3, 16), 'adult');

    const adultDwarfScale = getChildPaperDollScale('adult', 'dwarf');
    assert.ok(Math.abs(adultDwarfScale.scaleX - 1.02) < 0.02);
    assert.ok(Math.abs(adultDwarfScale.scaleY - 0.54) < 0.02);

    const care = performChildCareAction(child, 'play', 4, 'Alden');
    assert.ok(care.affectionDelta > 0);
    assert.ok(care.playfulnessDelta > 0);

    const rels: Record<string, ReturnType<typeof getOrInitRelationship>> = {};
    const spouseRel = getOrInitRelationship(rels, spouse, 3);
    spouseRel.married = true;
    spouseRel.affinity = 90;
    spouseRel.romance = 95;
    spouseRel.status = 'spouse';

    // Cannot try for a child without an enclosed house + bed
    const noHouse = executeSocialInteraction({
      npc: spouse,
      relation: spouseRel,
      action: 'try_for_child',
      day: 10,
      playerName: 'Alden',
      hasEnclosedHouse: false,
      hasOwnedBed: true,
    });
    assert.equal(noHouse.ok, false);

    const noBed = executeSocialInteraction({
      npc: spouse,
      relation: spouseRel,
      action: 'try_for_child',
      day: 10,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: false,
    });
    assert.equal(noBed.ok, false);

    // With house + bed, triggers intimacy scene (leading to multi-day pregnancy, not instant birth)
    const intimate = executeSocialInteraction({
      npc: spouse,
      relation: spouseRel,
      action: 'try_for_child',
      day: 10,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: true,
    });
    assert.equal(intimate.ok, true);
    assert.equal(intimate.triggerIntimacy, true);

    const adopt = executeSocialInteraction({
      npc: spouse,
      relation: spouseRel,
      action: 'adopt_child',
      day: 10,
      playerName: 'Alden',
      hasEnclosedHouse: true,
      hasOwnedBed: true,
    });
    assert.equal(adopt.ok, true);
    assert.equal(adopt.triggerAdoptionRequest, true);

    const capped = executeSocialInteraction({
      npc: spouse,
      relation: spouseRel,
      action: 'try_for_child',
      day: 10,
      playerName: 'Alden',
      childrenCount: MAX_FAMILY_CHILDREN,
    });
    assert.equal(capped.ok, false);
  });

  it('handles flirting, duels, family talk, and gossip in the offline speech engine', () => {
    const npc = makeNpc();
    const rels: Record<string, ReturnType<typeof getOrInitRelationship>> = {};
    const rel = getOrInitRelationship(rels, npc, 1);
    rel.married = true;
    rel.affinity = 92;
    rel.romance = 100;
    rel.status = 'spouse';

    const greeting = buildOfflineNpcGreeting({
      npcId: npc.id,
      npcName: npc.name,
      npcRole: npc.roleTitle,
      npcPersona: npc.persona,
      occupation: npc.occupation,
      faction: 'merchant',
      factionName: 'Merchants Guild',
      factionStanding: 'Friendly',
      factionRep: 40,
      canTrade: true,
      canRecruit: false,
      playerName: 'Alden',
      playerLevel: 5,
      relation: rel,
      isSpouse: true,
      childrenNames: ['Dain'],
      worldContext: { day: 5, phase: 'Day', weather: 'clear', biome: 'meadow', structures: 4, colonists: 1, kills: 12 },
    });
    assert.equal(greeting.mood, 'Adoring');
    assert.match(greeting.text, /Alden|Dain|home|hearth|spouse|husband|wife|love|dear|sweetheart|supper/i);

    const flirtReply = generateOfflineChatReply(
      {
        npcId: npc.id,
        npcName: npc.name,
        npcRole: npc.roleTitle,
        npcPersona: npc.persona,
        occupation: npc.occupation,
        faction: 'merchant',
        factionName: 'Merchants Guild',
        factionStanding: 'Friendly',
        factionRep: 40,
        canTrade: true,
        canRecruit: false,
        playerName: 'Alden',
        playerLevel: 5,
        playerMessage: 'You look handsome by the hearth tonight, my love.',
        relation: rel,
        isSpouse: true,
        childrenNames: ['Dain'],
        worldContext: { day: 5, phase: 'Dusk', weather: 'clear', biome: 'meadow', structures: 4, colonists: 1, kills: 12 },
      },
      {
        createQuest: () => ({
          title: 'Test',
          description: 'Test',
          objectiveType: 'kill',
          targetKey: 'corpse',
          targetCount: 1,
          rewardGold: 100,
          rewardXp: 10,
        }),
        createTrade: () => null,
      }
    );
    assert.ok((flirtReply.relationshipDelta?.romance ?? 0) > 0);

    const deck = getQuestionDeckForNpc(
      {
        npcId: npc.id,
        npcName: npc.name,
        npcRole: npc.roleTitle,
        npcPersona: npc.persona,
        occupation: npc.occupation,
        faction: 'merchant',
        factionName: 'Merchants Guild',
        factionStanding: 'Friendly',
        factionRep: 40,
        canTrade: true,
        canRecruit: false,
        playerName: 'Alden',
        playerLevel: 5,
        relation: rel,
        isSpouse: true,
        childrenNames: ['Dain'],
        townPeerNames: [{ id: 'npc_elara', name: 'Elara Meadowlight', roleTitle: 'Baker', occupation: 'baker' }],
        relationsMap: rels,
        worldContext: { day: 5, phase: 'Day', weather: 'clear', biome: 'meadow', structures: 4, colonists: 1, kills: 12 },
      },
      'social',
      0
    );
    assert.ok(deck.length > 0);
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BESTIARY_DEFS,
  CHAMPION_BESTIARY_DEFS,
  createDefaultCharacter,
  FACTION_META,
  ITEM_CATALOG,
  RACES,
} from './catalog';
import {
  ALL_FACTION_IDS,
  ALL_RACE_IDS,
  ANIMAL_RACE_IDS,
  createMainQuestForChapter,
  createWorldEventInstance,
  ensureMainQuestActive,
  FACTION_DETAILS,
  FIRST_FLAME_ASPECTS,
  getAnimalFactionStanding,
  getCampaignChapters,
  getDemonKingPhaseInfo,
  getFactionOathBonuses,
  getFactionRankTitle,
  getInitialFactionStandings,
  getIsekaiHeroTitle,
  getMonsterSettlementForRegion,
  getOriginKind,
  getWorldEventPerspective,
  HUMANOID_RACE_IDS,
  isAnimalRace,
  isCivilizedSettlementHostile,
  isEnemyPeacefulTowardPlayer,
  isMonsterRace,
  MAIN_QUEST_CHAPTERS,
  MONSTER_RACE_IDS,
  pickRandomWorldEventKind,
  THREEFOLD_CAMPAIGNS,
  THREEFOLD_ENDINGS,
  WORLD_EVENT_BLUEPRINTS,
} from './isekaiSaga';
import {
  generateFactionQuest,
  generateOfflineQuests,
  getQuestTemplateCount,
} from './questGen';
import { REGION_ORDER } from './regions';
import { InfiniteWorldStore } from './worldGen';

test('defines all 9 factions across FACTION_DETAILS, FACTION_META, ranks, and oath bonuses', () => {
  assert.equal(ALL_FACTION_IDS.length, 9);
  for (const id of ALL_FACTION_IDS) {
    assert.ok(FACTION_DETAILS[id], `missing FACTION_DETAILS for ${id}`);
    assert.ok(FACTION_META[id], `missing FACTION_META for ${id}`);
    assert.equal(FACTION_DETAILS[id].ranks.length, 5);
    assert.ok(getFactionRankTitle(id, -10).length > 0);
    assert.ok(getFactionRankTitle(id, 0).length > 0);
    assert.ok(getFactionRankTitle(id, 40).length > 0);
    assert.ok(getFactionRankTitle(id, 90).length > 0);
    assert.ok(getFactionRankTitle(id, 180).length > 0);
    if (FACTION_DETAILS[id].ally) {
      assert.ok(FACTION_DETAILS[FACTION_DETAILS[id].ally!], `invalid ally on ${id}`);
    }
    if (FACTION_DETAILS[id].rival) {
      assert.ok(FACTION_DETAILS[FACTION_DETAILS[id].rival!], `invalid rival on ${id}`);
    }
  }

  assert.equal(getFactionOathBonuses('guild', { guild: 20 }).questRewardMult, 1.15);
  assert.equal(getFactionOathBonuses('hearthwardens', { hearthwardens: 20 }).maxHpMult, 1.15);
  assert.equal(getFactionOathBonuses('hearthwardens', { hearthwardens: 20 }).defenseFlat, 2);
  assert.equal(getFactionOathBonuses('dawnblade', { dawnblade: 20 }).smiteUndeadDemonMult, 1.22);
  assert.equal(getFactionOathBonuses('iron_syndicate', { iron_syndicate: 20 }).miningYieldMult, 1.25);
  assert.equal(getFactionOathBonuses('verdant_circle', { verdant_circle: 20 }).herbWoodYieldMult, 1.25);
  assert.equal(getFactionOathBonuses('arcane_collegium', { arcane_collegium: 20 }).spellManaCostMult, 0.8);
  assert.equal(getFactionOathBonuses('shadow_veil', { shadow_veil: 20 }).banditTruce, true);
  assert.equal(getFactionOathBonuses('ashen_order', { ashen_order: 20 }).covenTruce, true);
  assert.equal(getFactionOathBonuses('monster_horde', { monster_horde: 20 }).monsterHordeTruce, true);

  // Negative reputation suppresses active oath bonuses
  assert.equal(getFactionOathBonuses('dawnblade', { dawnblade: -5 }).smiteUndeadDemonMult, 1);
});

test('defines all 13 playable races with correct origin kinds, initial standings, and starter loadouts', () => {
  assert.equal(HUMANOID_RACE_IDS.length, 4);
  assert.equal(MONSTER_RACE_IDS.length, 5);
  assert.equal(ANIMAL_RACE_IDS.length, 4);
  assert.equal(ALL_RACE_IDS.length, 13);

  for (const rid of ALL_RACE_IDS) {
    const def = RACES[rid];
    assert.ok(def, `missing RACES entry for ${rid}`);
    assert.equal(def.originKind, getOriginKind(rid));

    const standings = getInitialFactionStandings(rid);
    for (const fid of ALL_FACTION_IDS) {
      assert.equal(typeof standings[fid], 'number');
    }

    const char = createDefaultCharacter(`Test_${rid}`, 'Hearthbound', rid, 'female');
    assert.equal(char.race, rid);

    if (isAnimalRace(rid)) {
      assert.equal(def.canEquipHumanGear, false);
      assert.equal(def.canForageLand, true);
      assert.ok(
        char.equippedWeaponId.startsWith('w_natural_'),
        `animal race ${rid} should start with natural weapon, got ${char.equippedWeaponId}`
      );
      assert.equal(char.equippedShieldId, null);
      assert.equal(char.gold, 0);
      assert.ok(char.inventory.some((it) => it.id === 'berries' || it.id === 'raw_meat'));
    } else if (isMonsterRace(rid)) {
      assert.ok(standings.monster_horde >= 50, `monster ${rid} should start friendly with Ironfang Horde`);
      assert.equal(isCivilizedSettlementHostile(rid, 'hearthwardens', standings), true);
      assert.equal(isCivilizedSettlementHostile(rid, 'monster_horde', standings), false);
    } else {
      assert.equal(standings.guild, 15);
      assert.equal(standings.hearthwardens, 25);
      assert.equal(standings.ashen_order, 10);
      assert.equal(isCivilizedSettlementHostile(rid, 'hearthwardens', standings), false);
    }
  }
});

test('enforces kinship & truce rules while keeping Demon King, generals, and mimics hostile', () => {
  const goblinRep = getInitialFactionStandings('goblin');
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'goblin_raider',
      playerRace: 'goblin',
      allegiance: 'monster_horde',
      factions: goblinRep,
    }),
    true
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'goblin_raider',
      enemyAggroed: true,
      playerRace: 'goblin',
      allegiance: 'monster_horde',
      factions: goblinRep,
    }),
    false
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'demon_king',
      playerRace: 'goblin',
      allegiance: 'monster_horde',
      factions: goblinRep,
    }),
    false
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'demon_general',
      playerRace: 'skeleton',
      allegiance: 'ashen_order',
      factions: getInitialFactionStandings('skeleton'),
    }),
    false
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'mimic_chest',
      playerRace: 'orc',
      allegiance: 'monster_horde',
      factions: getInitialFactionStandings('orc'),
    }),
    false
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'corpse',
      playerRace: 'skeleton',
      allegiance: 'ashen_order',
      factions: getInitialFactionStandings('skeleton'),
    }),
    true
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'bandit_raider',
      playerRace: 'human',
      allegiance: 'shadow_veil',
      factions: { shadow_veil: 15 },
    }),
    true
  );
  assert.equal(
    isEnemyPeacefulTowardPlayer({
      enemyKind: 'blight_hound',
      playerRace: 'wolf',
      factions: getInitialFactionStandings('wolf'),
    }),
    true
  );
});

test('8-chapter Main Quest line, rematch quest, titles, and Demon King phases stay consistent', () => {
  assert.equal(MAIN_QUEST_CHAPTERS.length, 8);
  for (let i = 0; i < MAIN_QUEST_CHAPTERS.length; i++) {
    const ch = MAIN_QUEST_CHAPTERS[i];
    assert.equal(ch.chapter, i + 1);
    if (ch.rewardItem) {
      assert.ok(ITEM_CATALOG[ch.rewardItem.id], `invalid rewardItem ${ch.rewardItem.id} in ${ch.id}`);
    }
    const q = createMainQuestForChapter(ch.chapter);
    assert.ok(q);
    assert.equal(q.category, 'main');
    assert.equal(q.chapterNum, ch.chapter);
  }

  let list = ensureMainQuestActive([], 1, 0);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, MAIN_QUEST_CHAPTERS[0].id);

  // Claim all 8 chapters -> after defeating Malgorth once, repeatable rematch spawns
  const allClaimed = MAIN_QUEST_CHAPTERS.map((ch) => ({
    ...createMainQuestForChapter(ch.chapter)!,
    completed: true,
    claimed: true,
  }));
  list = ensureMainQuestActive(allClaimed, 9, 1);
  assert.ok(list.some((q) => q.id.startsWith('mq_rematch_malgorth_') && !q.claimed));

  assert.equal(getDemonKingPhaseInfo(1000, 1000).phase, 1);
  assert.equal(getDemonKingPhaseInfo(600, 1000).phase, 2);
  assert.equal(getDemonKingPhaseInfo(200, 1000).phase, 3);
  assert.ok(CHAMPION_BESTIARY_DEFS.demon_king_malgorth);
  assert.equal(CHAMPION_BESTIARY_DEFS.demon_king_malgorth.rank, 'World Boss');
  assert.equal(getIsekaiHeroTitle('human', 1, 1, 10), 'Hero of the Five Provinces');
  assert.equal(getIsekaiHeroTitle('goblin', 1, 1, 10), 'Demon-Breaker Overlord');
  assert.equal(getIsekaiHeroTitle('wolf', 1, 1, 10), 'Apex Spirit of the Five Realms');
});

test('questGen has 40+ templates and generates valid offline & faction quests for all 9 factions', () => {
  assert.ok(getQuestTemplateCount() >= 40, `expected >= 40 quest templates, got ${getQuestTemplateCount()}`);

  const offline = generateOfflineQuests(5, 6, 8);
  assert.equal(offline.length, 8);
  for (const q of offline) {
    assert.ok(q.title.length > 0);
    assert.ok(q.targetCount >= 1);
    if (q.rewardItem) {
      assert.ok(ITEM_CATALOG[q.rewardItem.id], `invalid quest rewardItem ${q.rewardItem.id}`);
    }
  }

  for (const fid of ALL_FACTION_IDS) {
    const fq = generateFactionQuest(fid, 5, 4);
    assert.equal(fq.category, 'faction');
    assert.equal(fq.factionId, fid);
    assert.ok(fq.rewardRep?.faction === fid);
    if (fq.rewardItem) {
      assert.ok(ITEM_CATALOG[fq.rewardItem.id], `invalid faction quest rewardItem ${fq.rewardItem.id}`);
    }
  }
});

test('all 11 world event blueprints reference valid EnemyKinds and ITEM_CATALOG drop items', () => {
  const keys = Object.keys(WORLD_EVENT_BLUEPRINTS) as Array<keyof typeof WORLD_EVENT_BLUEPRINTS>;
  assert.equal(keys.length, 11);

  for (const kind of keys) {
    const bp = WORLD_EVENT_BLUEPRINTS[kind];
    for (const sp of bp.spawns) {
      assert.ok(BESTIARY_DEFS[sp.kind], `event ${kind} references unknown EnemyKind ${sp.kind}`);
    }
    for (const drop of bp.dropItems ?? []) {
      assert.ok(ITEM_CATALOG[drop.id], `event ${kind} references unknown item ${drop.id}`);
    }
    const inst = createWorldEventInstance({
      kind,
      regionId: 'heartlands',
      centerTx: 100,
      centerTy: 100,
      day: 4,
      playerLevel: 5,
    });
    assert.equal(inst.kind, kind);
    assert.ok(inst.targetCount >= 1);
    assert.ok(inst.rewardGold > 0);
  }

  const picked = pickRandomWorldEventKind(5, [], () => 0.25, true);
  assert.equal(WORLD_EVENT_BLUEPRINTS[picked].isCombat, true);
});

test('all 5 provinces stamp 1 monster settlement with 5 monster_horde NPCs while total towns stays 13', () => {
  let totalTowns = 0;
  for (const regionId of REGION_ORDER) {
    const store = new InfiniteWorldStore(424242, [], [], new Set(), {}, 1, regionId);
    totalTowns += store.towns.length;

    assert.equal(
      store.monsterSettlements.length,
      1,
      `expected exactly 1 monster settlement in ${regionId}`
    );
    const expected = getMonsterSettlementForRegion(regionId);
    assert.equal(store.monsterSettlements[0].name, expected.name);

    const warrenNpcs = store.npcs.filter((n) => n.townName === expected.name);
    assert.equal(warrenNpcs.length, 5, `expected 5 NPCs in ${expected.name}`);
    for (const npc of warrenNpcs) {
      assert.equal(npc.factionId, 'monster_horde');
      assert.equal(npc.workDoorTx, undefined, `warren NPC ${npc.name} should not have workDoorTx`);
      assert.equal(npc.workDoorTy, undefined, `warren NPC ${npc.name} should not have workDoorTy`);
    }
  }
  assert.equal(totalTowns, 13, 'store.towns total across all 5 provinces must remain strictly 13');
});

test('Threefold War campaigns, Burning Forest three perspectives, First Flame aspects, and Animal dual favor stay consistent', () => {
  assert.equal(THREEFOLD_CAMPAIGNS.humanoid.length, 8);
  assert.equal(THREEFOLD_CAMPAIGNS.monster.length, 8);
  assert.equal(THREEFOLD_CAMPAIGNS.animal.length, 8);
  assert.notEqual(getCampaignChapters('humanoid')[0].title, getCampaignChapters('monster')[0].title);
  assert.notEqual(getCampaignChapters('monster')[0].title, getCampaignChapters('animal')[0].title);

  // One event, three different quests: Burning Forest
  const heroEv = createWorldEventInstance({
    kind: 'burning_forest',
    regionId: 'heartlands',
    centerTx: 100,
    centerTy: 100,
    day: 2,
    playerLevel: 3,
    originKind: 'humanoid',
  });
  const monsterEv = createWorldEventInstance({
    kind: 'burning_forest',
    regionId: 'heartlands',
    centerTx: 100,
    centerTy: 100,
    day: 2,
    playerLevel: 3,
    originKind: 'monster',
  });
  const animalEv = createWorldEventInstance({
    kind: 'burning_forest',
    regionId: 'heartlands',
    centerTx: 100,
    centerTy: 100,
    day: 2,
    playerLevel: 3,
    originKind: 'animal',
  });
  assert.equal(heroEv.rewardRep?.faction, 'hearthwardens');
  assert.equal(monsterEv.rewardRep?.faction, 'monster_horde');
  assert.equal(animalEv.rewardRep?.faction, 'verdant_circle');
  assert.equal(animalEv.rewardGold, 0);
  assert.notEqual(
    getWorldEventPerspective('burning_forest', 'humanoid').objectiveLabel,
    getWorldEventPerspective('burning_forest', 'monster').objectiveLabel
  );
  assert.notEqual(
    getWorldEventPerspective('burning_forest', 'monster').objectiveLabel,
    getWorldEventPerspective('burning_forest', 'animal').objectiveLabel
  );

  // Dual standing 0-100 without lock-in
  const dual = getAnimalFactionStanding(
    { hearthwardens: 55, guild: 45, dawnblade: 40, monster_horde: 70, verdant_circle: 60 },
    { kingdom: 25, monster: 25 }
  );
  assert.ok(dual.kingdomRep >= 75 && dual.kingdomRep <= 100);
  assert.ok(dual.monsterRep >= 75 && dual.monsterRep <= 100);
  assert.equal(dual.kingdomPerks.filter((p) => p.unlocked).length >= 3, true);
  assert.equal(dual.monsterPerks.filter((p) => p.unlocked).length >= 3, true);

  // First Flame aspects & Threefold endings
  assert.equal(FIRST_FLAME_ASPECTS.order.name, 'Order');
  assert.equal(FIRST_FLAME_ASPECTS.instinct.name, 'Instinct');
  assert.equal(FIRST_FLAME_ASPECTS.balance.name, 'Balance');
  assert.ok(THREEFOLD_ENDINGS.age_of_civilization);
  assert.ok(THREEFOLD_ENDINGS.age_of_wildborn);
  assert.ok(THREEFOLD_ENDINGS.age_of_balance);
});

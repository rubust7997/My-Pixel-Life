import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANIMAL_SKILLS,
  createDefaultCharacter,
  getAnimalSkillsForRace,
} from './catalog';
import {
  ALL_LANGUAGE_IDS,
  getInitialLanguageProficiencies,
  getNpcSpokenLanguage,
  translateTextForLanguageFluency,
} from './languages';
import { generateDialogue, generateNpcGreeting } from './offlineDM';
import { ANIMAL_RACE_IDS } from './isekaiSaga';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave, hydrateCharacter } from './storage';
import { CharacterSave } from '../types/game';

function createNoopCallbacks(): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

test('universal language barrier applies to every species and any species can learn all 6 tongues to 100%', () => {
  const humanLangs = getInitialLanguageProficiencies('human');
  assert.equal(humanLangs.common, 100);
  assert.ok(humanLangs.wildborn < 25);
  assert.ok(humanLangs.elvish < 25);

  const goblinLangs = getInitialLanguageProficiencies('goblin');
  assert.equal(goblinLangs.wildborn, 100);
  assert.ok(goblinLangs.common < 25);

  const wolfLangs = getInitialLanguageProficiencies('wolf');
  assert.equal(wolfLangs.beast, 100);
  assert.equal(wolfLangs.common, 0);

  // Spoken tongue mapping covers settlements, druids, dwarfs, warrens, Aurelion, and beasts
  assert.equal(getNpcSpokenLanguage({ race: 'human', factionId: 'hearthwardens' }), 'common');
  assert.equal(getNpcSpokenLanguage({ race: 'elf', factionId: 'verdant_circle' }), 'elvish');
  assert.equal(getNpcSpokenLanguage({ race: 'dwarf', factionId: 'iron_syndicate' }), 'dwarvish');
  assert.equal(getNpcSpokenLanguage({ race: 'goblin', factionId: 'monster_horde' }), 'wildborn');
  assert.equal(getNpcSpokenLanguage({ faction: 'patron' }), 'ashen');
  assert.equal(getNpcSpokenLanguage({ race: 'wolf' }), 'beast');

  // Translation obscures at low fluency and passes verbatim at >= 85
  const raw = 'Follow the cobblestone road north to Oakhaven Guildhall before dusk.';
  const low = translateTextForLanguageFluency(raw, 'wildborn', 10);
  assert.equal(low.obscured, true);
  assert.notEqual(low.text, raw);

  const patronLow = translateTextForLanguageFluency(raw, 'ashen', 12, { isPatron: true });
  assert.equal(patronLow.obscured, true);
  assert.ok(patronLow.text.includes('Soul-Spark Echo:'));

  const high = translateTextForLanguageFluency(raw, 'wildborn', 85);
  assert.equal(high.obscured, false);
  assert.equal(high.text, raw);

  // offlineDM obscures cross-species greetings/trade until learned
  const foreignMeta = {
    npcId: 'npc_human_1',
    npcName: 'Aldric the Baker',
    npcRole: 'Baker',
    npcPersona: 'Warm hearthstone baker',
    occupation: 'baker' as const,
    race: 'human' as const,
    faction: 'villager',
    factionId: 'hearthwardens' as const,
    factionName: 'Hearthwardens',
    factionStanding: 'Neutral',
    factionRep: 10,
    canTrade: true,
    canRecruit: false,
    playerName: 'Fenrir',
    playerRace: 'wolf' as const,
    playerLanguages: getInitialLanguageProficiencies('wolf'),
    playerLevel: 2,
    worldContext: { day: 2, phase: 'Day', weather: 'clear', biome: 'Meadow', structures: 0, colonists: 1, kills: 0 },
  };
  const lowGreet = generateNpcGreeting(foreignMeta);
  assert.equal(lowGreet.languageMeta?.obscured, true);
  const lowTrade = generateDialogue({ ...foreignMeta, playerMessage: 'Show me supplies for trade.' });
  assert.equal(lowTrade.tradeOffer, null);

  // Once learned to 100%, full fluency unlocks clear dialogue and trade
  const fluentMeta = {
    ...foreignMeta,
    playerLanguages: { ...foreignMeta.playerLanguages, common: 100 },
  };
  const highGreet = generateNpcGreeting(fluentMeta);
  assert.equal(highGreet.languageMeta?.obscured, false);
  const highTrade = generateDialogue({ ...fluentMeta, playerMessage: 'Show me supplies for trade.' });
  assert.ok(highTrade.tradeOffer !== null);

  // Any animal or monster simulation can learn all 6 tongues to 100%
  const wolfChar = createDefaultCharacter('Fenrir', 'Awakened Wildling', 'wolf', 'male');
  const world = createNewWorldSave('Wild Realm', 12345);
  const sim = new GameSimulation(wolfChar, world, createNoopCallbacks());
  for (const langId of ALL_LANGUAGE_IDS) {
    const res = sim.learnLanguage(langId, 100, 'Master Codex');
    assert.equal(res.newFluency, 100);
    assert.equal(sim.character.languages?.[langId], 100);
  }
});

test('strict animal mode removes mana, spells, shields, armor, and mortal gear while enabling instinct skills', () => {
  for (const rid of ANIMAL_RACE_IDS) {
    const c = createDefaultCharacter(`Wild_${rid}`, 'Awakened Wildling', rid, 'female');
    assert.equal(c.stats.maxMana, 0);
    assert.equal(c.stats.arcana, 0);
    assert.equal(c.stats.forging, 0);
    assert.equal(c.spells.length, 0);
    assert.equal(c.shields.length, 0);
    assert.equal(c.armors.length, 0);
    assert.equal(c.weapons.length, 1);
    assert.ok(c.weapons[0].id.startsWith('w_natural_'));
    assert.equal(c.equippedSpellId, '');
    assert.equal(c.equippedShieldId, null);

    const skills = getAnimalSkillsForRace(rid);
    assert.equal(skills.length, 3);
    for (const sk of skills) {
      assert.ok(ANIMAL_SKILLS[sk.id]);
      assert.ok(
        c.hotbar.some((slot) => slot?.kind === 'animal_skill' && slot.skillId === sk.id),
        `${rid} hotbar should bind ${sk.id}`
      );
    }

    // Even if a corrupted save adds human weapons, armor, spells, or mana, hydrateCharacter strips them
    const poisoned: Partial<CharacterSave> = {
      ...c,
      stats: { ...c.stats, maxMana: 120, arcana: 9, forging: 8 },
      shields: [
        {
          id: 's_bad',
          name: 'Iron Shield',
          material: 'iron',
          crafted: true,
          sprite: [],
          blockMitigation: 0.5,
          armorBonus: 4,
          parryWindow: 0.3,
        },
      ],
      spells: [
        {
          id: 'sp_bad',
          name: 'Fireball',
          element: 'fire',
          delivery: 'bolt',
          modifiers: [],
          damage: 20,
          manaCost: 12,
          speed: 280,
          range: 260,
          sprite: [],
        },
      ],
      equippedSpellId: 'sp_bad',
      equippedShieldId: 's_bad',
    };
    const cleaned = hydrateCharacter(poisoned);
    assert.equal(cleaned.stats.maxMana, 0);
    assert.equal(cleaned.stats.arcana, 0);
    assert.equal(cleaned.stats.forging, 0);
    assert.equal(cleaned.shields.length, 0);
    assert.equal(cleaned.spells.length, 0);
    assert.equal(cleaned.equippedSpellId, '');
    assert.equal(cleaned.equippedShieldId, null);
  }

  // Test simulation animal skill execution & upgrade & Threefold ending resolution
  const wolf = createDefaultCharacter('Fang', 'Awakened Wildling', 'wolf', 'male');
  wolf.stats.skillPoints = 2;
  const world = createNewWorldSave('Wildwood', 77777);
  const sim = new GameSimulation(wolf, world, createNoopCallbacks());

  assert.equal(sim.upgradeAnimalSkill('wolf_pounce'), true);
  assert.equal(sim.character.animalSkillLevels?.wolf_pounce, 2);
  assert.equal(sim.upgradeAnimalSkill('bear_maul'), false);

  const staminaBefore = sim.player.stamina;
  assert.equal(sim.performAnimalSkill('wolf_pounce', sim.player.x + 40, sim.player.y), true);
  assert.ok(sim.player.stamina < staminaBefore);
  // Cooldown prevents immediate recast
  assert.equal(sim.performAnimalSkill('wolf_pounce', sim.player.x + 40, sim.player.y), false);

  // Threefold ending cannot resolve before Chapter 8 / Malgorth defeat
  assert.equal(sim.resolveThreefoldEnding('age_of_balance').ok, false);
  sim.worldSave.demonKingDefeatedCount = 1;
  const endRes = sim.resolveThreefoldEnding('age_of_balance');
  assert.equal(endRes.ok, true);
  assert.equal(sim.worldSave.threefoldEnding, 'age_of_balance');
});

test('GameSimulation.updateAnimals handles herd maturation and culling without crashing on undefined animals', () => {
  const hero = createDefaultCharacter('Rowan', 'Hearthbound', 'human', 'male');
  const world = createNewWorldSave('Stable Pasture', 9001);
  const sim = new GameSimulation(hero, world, createNoopCallbacks());

  const homeTx = Math.floor(sim.player.x / 32);
  const homeTy = Math.floor(sim.player.y / 32);

  // Inject young domestic animals about to mature and some dead animals right next to the player
  sim.animals.push(
    {
      id: 'test_calf_1',
      kind: 'cow',
      name: 'Calf',
      x: sim.player.x + 40,
      y: sim.player.y + 40,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 30,
      maxHp: 30,
      hitFlash: 0,
      homeTx,
      homeTy,
      behaviorTimer: 1,
      wanderTimer: 1,
      ageStage: 'young',
      growthTimer: 0.01,
      townOwned: true,
      townName: 'Oakhaven',
      sex: 'female',
    },
    {
      id: 'test_dead_1',
      kind: 'deer',
      name: 'Fallen Doe',
      x: sim.player.x + 55,
      y: sim.player.y + 40,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: 0,
      maxHp: 40,
      hitFlash: 0,
      homeTx,
      homeTy,
      behaviorTimer: 1,
      wanderTimer: 1,
      dead: true,
    }
  );

  // Step multiple ticks past aiTickInterval so updateAnimals runs cleanly
  for (let i = 0; i < 20; i++) {
    sim.step(0.05, null);
  }
  assert.ok(sim.animals.every((a) => Boolean(a) && !a.dead));
});

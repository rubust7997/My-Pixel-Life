import assert from 'node:assert/strict';
import test from 'node:test';
import { CRAFTING_RECIPES, createDefaultCharacter, DISCOVERABLE_RECIPE_HINTS, ITEM_CATALOG } from './catalog';
import { ensureAllSettlementEconomies, MARKET_ITEM_META } from './economy';
import {
  ALL_LANGUAGE_IDS,
  ALL_LANGUAGE_STUDY_ITEM_IDS,
  getFactionLanguage,
  getLanguageTradeModifier,
  getPracticeFluencyGain,
  getSettlementLanguage,
  getStarterPhrasebookForRace,
  LANGUAGE_PHRASEBOOK_ENTRIES,
  LANGUAGE_STUDY_ITEMS,
  translateCompactSpeech,
} from './languages';
import { getProfessionTradeCatalog } from './offlineDM';
import { ITEM_SPRITES } from './pixelArt';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';

function createNoopCallbacks(): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

function createSim(race: Parameters<typeof createDefaultCharacter>[2] = 'human') {
  const character = createDefaultCharacter('Lyra', 'Hearthbound', race, 'female');
  const worldSave = createNewWorldSave('Linguist Realm', 777111);
  return new GameSimulation(character, worldSave, createNoopCallbacks());
}

test('all 18 language study books exist in ITEM_CATALOG, MARKET_ITEM_META, ITEM_SPRITES, and craftable phrasebook recipes', () => {
  assert.equal(ALL_LANGUAGE_STUDY_ITEM_IDS.length, 18);
  for (const id of ALL_LANGUAGE_STUDY_ITEM_IDS) {
    const book = LANGUAGE_STUDY_ITEMS[id];
    assert.ok(ITEM_CATALOG[id], `Missing ITEM_CATALOG entry for ${id}`);
    assert.ok(MARKET_ITEM_META[id], `Missing MARKET_ITEM_META entry for ${id}`);
    assert.ok(MARKET_ITEM_META[id].baseValue >= 100, `Expected copper-direct baseValue >= 100 for ${id}`);
    assert.ok(ITEM_SPRITES[id], `Missing ITEM_SPRITES grid for ${id}`);
    assert.equal(ITEM_SPRITES[id].length, ITEM_SPRITES.bread.length, `Expected standard sprite pixel count for ${id}`);
    assert.ok(book.fluencyGain > 0 && book.maxFluency > 0 && book.studyCharges >= 1);
  }

  for (const lid of ALL_LANGUAGE_IDS) {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === `r_phrasebook_${lid}`);
    assert.ok(recipe, `Missing hand-craftable recipe r_phrasebook_${lid}`);
    assert.equal(recipe.outputId, `phrasebook_${lid}`);
    assert.ok(LANGUAGE_PHRASEBOOK_ENTRIES[lid].length >= 5, `Expected >= 5 phrasebook entries for ${lid}`);
  }
});

test('settlement economy stocks language study books and backfills legacy saves missing book stock', () => {
  const sim = createSim('human');
  const firstTown = sim.towns[0];
  assert.ok(firstTown);
  const economies = ensureAllSettlementEconomies(sim.worldSave, sim.towns);
  const econ = economies[firstTown.name];
  assert.ok(econ, 'Expected settlement economy to exist');

  // Verify phrasebooks are stocked on fresh worlds
  const stockedPhrasebooks = ALL_LANGUAGE_IDS.filter((lid) => (econ.stock[`phrasebook_${lid}`] ?? 0) > 0);
  assert.ok(stockedPhrasebooks.length >= 1, 'Fresh settlement should stock at least one phrasebook');

  // Simulate legacy save with all 18 language study book keys deleted
  for (const id of ALL_LANGUAGE_STUDY_ITEM_IDS) {
    delete econ.stock[id];
  }
  ensureAllSettlementEconomies(sim.worldSave, sim.towns);
  const backfilled = ALL_LANGUAGE_STUDY_ITEM_IDS.filter((id) => (econ.stock[id] ?? 0) > 0);
  assert.ok(backfilled.length > 0, 'Legacy save should be backfilled with language study book stock');

  // Merchant NPCs carry study books in their profession catalog
  const merchant = sim.npcs.find((n) => n.occupation === 'merchant' && !n.dead);
  assert.ok(merchant, 'Expected at least one merchant NPC');
  const catalog = getProfessionTradeCatalog(merchant);
  assert.ok(
    catalog.some((e) => e.id.startsWith('phrasebook_') || e.id.startsWith('primer_')),
    'Merchant catalog should include language study books'
  );
});

test('starter phrasebook is granted to new non-animal heroes and skipped for wild animals', () => {
  assert.equal(getStarterPhrasebookForRace('human'), 'phrasebook_ashen');
  assert.equal(getStarterPhrasebookForRace('goblin'), 'phrasebook_common');
  assert.equal(getStarterPhrasebookForRace('elf'), 'phrasebook_common');
  assert.equal(getStarterPhrasebookForRace('wolf'), null);

  const human = createDefaultCharacter('Alden', 'Wanderer', 'human', 'male');
  assert.ok(
    human.inventory.some((i) => i.id === 'phrasebook_ashen' && i.count >= 1),
    'Human hero should start with Ember-Veil Pocket Chapbook'
  );

  const goblin = createDefaultCharacter('Snik', 'Wanderer', 'goblin', 'male');
  assert.ok(
    goblin.inventory.some((i) => i.id === 'phrasebook_common' && i.count >= 1),
    'Goblin hero should start with Roadside Common Flashcards'
  );

  const skeleton = createDefaultCharacter('Barrow', 'Wanderer', 'skeleton', 'male');
  assert.ok(
    skeleton.inventory.some((i) => i.id === 'phrasebook_common' && i.count >= 1),
    'Skeleton hero should start with Roadside Common Flashcards'
  );

  const wolf = createDefaultCharacter('Fenrir', 'Awakened Wildling', 'wolf', 'male');
  assert.equal(
    wolf.inventory.some((i) => i.id.startsWith('phrasebook_')),
    false,
    'Animal hero should not start with a mortal paper phrasebook'
  );
});

test('3-tier books respect fluency caps (50% / 85% / 100%), award study charges, and boost NPC practice by +50%', () => {
  const sim = createSim('human');
  sim.character.languages = { ...(sim.character.languages ?? {}), wildborn: 44 };
  sim.character.languageStudyCharges = { wildborn: 0 };
  sim.addItem('phrasebook_wildborn', 2);
  sim.addItem('primer_wildborn', 1);
  sim.addItem('tome_wildborn', 1);

  // Phrasebook caps at 50% (+6 instead of +12 from 44%) and adds +1 study charge
  const r1 = sim.studyLanguageItem('phrasebook_wildborn');
  assert.equal(r1.ok, true);
  assert.equal(r1.newFluency, 50);
  assert.equal(r1.gained, 6);
  assert.equal(r1.totalCharges, 1);

  // Max out charges to verify outgrown rejection
  sim.character.languageStudyCharges.wildborn = 3;
  const rBlocked = sim.studyLanguageItem('phrasebook_wildborn');
  assert.equal(rBlocked.ok, false);
  assert.ok(rBlocked.message.includes('50%'));

  // Primer advances past 50% (up to 85%)
  sim.character.languageStudyCharges.wildborn = 0;
  const r2 = sim.studyLanguageItem('primer_wildborn');
  assert.equal(r2.ok, true);
  assert.equal(r2.newFluency, 72);
  assert.equal(r2.gained, 22);
  assert.equal(r2.totalCharges, 2);

  // Tome advances all the way to 100%
  const r3 = sim.studyLanguageItem('tome_wildborn');
  assert.equal(r3.ok, true);
  assert.equal(r3.newFluency, 100);
  assert.equal(r3.totalCharges, 3);

  // Verify prepared vs cold practice fluency gain math
  assert.equal(getPracticeFluencyGain(10, false), 5);
  assert.equal(getPracticeFluencyGain(10, true), 18);
  assert.ok(getPracticeFluencyGain(30, true) > getPracticeFluencyGain(30, false));

  // Verify practiceLanguageWithNpc consumes a Prepared charge
  const goblinNpc = sim.npcs.find((n) => !n.dead && (n.race === 'goblin' || n.factionId === 'monster_horde')) ?? sim.npcs[0];
  const npcLang = goblinNpc.faction === 'patron' ? 'ashen' : (goblinNpc.race === 'goblin' || goblinNpc.factionId === 'monster_horde' ? 'wildborn' : 'common');
  sim.character.languages[npcLang] = 10;
  sim.character.languageStudyCharges[npcLang] = 1;
  const prepRes = sim.practiceLanguageWithNpc(goblinNpc);
  assert.equal(prepRes.usedStudyCharge, true);
  assert.equal(prepRes.gained, 18);
  assert.equal(prepRes.remainingCharges, 0);

  const coldRes = sim.practiceLanguageWithNpc(goblinNpc);
  assert.equal(coldRes.usedStudyCharge, false);
  assert.equal(coldRes.gained, 10); // at 28% cold practice is +10
});

test('daily self-study review works once per day and caps properly', () => {
  const sim = createSim('human');
  sim.character.languages = { ...(sim.character.languages ?? {}), elvish: 10 };
  sim.character.languageStudyCharges = {};
  sim.character.languageStudyLastDay = {};

  const first = sim.reviewLanguageNotes('elvish');
  assert.equal(first.ok, true);
  assert.equal(first.gained, 4);
  assert.equal(first.newFluency, 14);
  assert.equal(first.totalCharges, 1);

  // Same day rejected
  const second = sim.reviewLanguageNotes('elvish');
  assert.equal(second.ok, false);

  // Next day allowed, owning a book boosts gain to +6
  sim.worldSave.day += 1;
  sim.addItem('phrasebook_elvish', 1);
  const third = sim.reviewLanguageNotes('elvish');
  assert.equal(third.ok, true);
  assert.equal(third.gained, 6);
  assert.equal(third.newFluency, 20);
});

test('vendor trade modifier blocks general goods at 0%, surcharges rations +18%, and ALWAYS allows study books at 1.0x', () => {
  const regular = getLanguageTradeModifier(0, { isStudyItem: false, isBasicSurvival: false, languageName: 'Common' });
  assert.equal(regular.allowed, false);

  const food = getLanguageTradeModifier(0, { isStudyItem: false, isBasicSurvival: true, languageName: 'Common' });
  assert.equal(food.allowed, true);
  assert.equal(food.surchargePct, 18);

  const book = getLanguageTradeModifier(0, { isStudyItem: true, isBasicSurvival: false, languageName: 'Common' });
  assert.equal(book.allowed, true);
  assert.equal(book.priceMult, 1.0);
  assert.equal(book.surchargePct, 0);
  assert.equal(book.isStudyBypass, true);

  const halting = getLanguageTradeModifier(35, { isStudyItem: false, isBasicSurvival: false, languageName: 'Common' });
  assert.equal(halting.allowed, true);
  assert.equal(halting.surchargePct, 8);

  const conv = getLanguageTradeModifier(50, { isStudyItem: false, isBasicSurvival: false, languageName: 'Common' });
  assert.equal(conv.allowed, true);
  assert.equal(conv.surchargePct, 0);

  // End-to-end vendor purchase check with a wolf (0% Common) buying a phrasebook vs regular item
  const sim = createSim('goblin');
  sim.character.gold = 50000;
  sim.character.languages = { ...(sim.character.languages ?? {}), common: 0 };
  const merchant = sim.npcs.find((n) => !n.dead && n.occupation === 'merchant' && n.factionId !== 'monster_horde');
  assert.ok(merchant, 'Expected a human/common merchant');
  sim.character.factions[merchant.factionId] = 0;
  const econ = sim.getSettlementEconomyForNpc(merchant).settlement;
  econ.stock.iron_ingot = 5;
  econ.stock.phrasebook_common = 5;

  const buyIron = sim.buyItemFromNpcVendor(merchant, 'iron_ingot', 1);
  assert.equal(buyIron.ok, false, 'Regular goods should be blocked at 0% fluency');

  const buyBook = sim.buyItemFromNpcVendor(merchant, 'phrasebook_common', 1);
  assert.equal(buyBook.ok, true, `Study book should be purchasable at 0% fluency: ${buyBook.message}`);
});

test('social courtship gates, gift reactions, intro replies, recipes, and elder raven respect the language barrier', () => {
  const sim = createSim('goblin');
  sim.character.languages = { ...(sim.character.languages ?? {}), common: 0 };
  const villager = sim.npcs.find(
    (n) => !n.dead && n.faction !== 'patron' && n.factionId === 'hearthwardens' && n.race === 'human'
  );
  assert.ok(villager, 'Expected a human Hearthwardens villager');

  // Social flirt gated at 25%, propose gated at 50%
  const flirtLow = sim.performNpcSocialAction(villager.id, 'flirt');
  assert.ok(flirtLow && !flirtLow.ok, 'Flirt should be blocked below 25% fluency');
  sim.character.languages.common = 30;
  const proposeLow = sim.performNpcSocialAction(villager.id, 'propose');
  assert.ok(proposeLow && !proposeLow.ok, 'Propose should be blocked below 50% fluency');

  // Reset to 0% for introduction barrier, gift translation, and recipe gate
  sim.character.languages.common = 0;
  const blockedIntro = sim.introduceToNpc(villager, 'polite');
  assert.equal(blockedIntro.ok, false, 'Introduction should be blocked below 25% fluency');
  assert.equal(blockedIntro.relationship.introduced, false);
  assert.ok(blockedIntro.reply.includes('*('), `Intro reply should include obscured gesture hint at 0%: ${blockedIntro.reply}`);
  assert.ok((sim.character.languages.common ?? 0) >= 2, 'Blocked intro attempt should still grant passive +2% listening exposure');

  // At 25% fluency (Halting), formal introduction succeeds
  sim.character.languages.common = 25;
  const acceptedIntro = sim.introduceToNpc(villager, 'polite');
  assert.equal(acceptedIntro.ok, true);
  assert.equal(acceptedIntro.relationship.introduced, true);

  sim.character.languages.common = 0;
  sim.addItem('bread', 1);
  const gift = sim.giveGiftToNpc(villager.id, 'bread');
  assert.equal(gift.ok, true, 'Gifts should always be accepted even at 0% fluency');
  assert.ok(gift.reply.includes('*('), `Gift reply should be translated at 0% fluency: ${gift.reply}`);

  // Recipe learning requires 40% fluency
  sim.character.gold = 50000;
  const known = new Set(sim.character.discoveredRecipes ?? []);
  const unknownRecipe = CRAFTING_RECIPES.find((r) => DISCOVERABLE_RECIPE_HINTS[r.id] && !known.has(r.id));
  assert.ok(unknownRecipe, 'Expected at least one unknown discoverable recipe');
  const recipeRes = sim.learnRecipeFromNpc(villager, unknownRecipe.id, 100);
  assert.equal(recipeRes.ok, false);
  assert.ok(recipeRes.message.includes('40%'), `Expected 40% recipe fluency message, got: ${recipeRes.message}`);

  // Elder raven messenger obscures reply at 0% fluency
  const elder = sim.npcs.find((n) => !n.dead && (n.isElder || n.occupation === 'elder') && n.factionId !== 'monster_horde');
  if (elder) {
    sim.character.languages.common = 0;
    const prevMissives = sim.worldSave.missives?.length ?? 0;
    const sent = sim.sendMessengerBirdToElder(elder.id, 'Greetings elder, how fares the village?');
    if (sent) {
      const added = (sim.worldSave.missives ?? []).slice(prevMissives);
      const reply = added.find((m) => m.senderName === elder.name);
      if (reply) {
        assert.ok(reply.message.includes('*('), `Expected obscured elder raven reply: ${reply.message}`);
      }
    }
  }

  // Faction/settlement language & compact speech
  assert.equal(getFactionLanguage('verdant_circle'), 'elvish');
  assert.equal(getFactionLanguage('iron_syndicate'), 'dwarvish');
  assert.equal(getFactionLanguage('monster_horde'), 'wildborn');
  assert.equal(getFactionLanguage('ashen_order'), 'ashen');
  assert.equal(getSettlementLanguage({ isMonsterSettlement: true }), 'wildborn');
  const compact = translateCompactSpeech('Defend the northern bridge against iron raiders before dawn.', 'dwarvish', 10);
  assert.equal(compact.obscured, true);
  assert.equal(compact.text.includes('*('), false);
});

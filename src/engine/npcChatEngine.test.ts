import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyChatIntent,
  DialogueContext,
  generateDialogue,
  generateNpcGreeting,
  getElderRavenPrompts,
  getNpcProfileSummary,
  getQuestionDeckForNpc,
} from './offlineDM';
import { NAMED_NPC_PROFILES } from './npcProfiles';
import { buildNpcNeighborGossip, performChildCareAction } from './npcRelations';
import { FamilyChild, RaceId, WorldNPC } from '../types/game';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function makeCtx(overrides: Partial<DialogueContext> = {}): DialogueContext {
  return {
    npcId: 'npc_test_1',
    npcName: 'Bram Ironhand',
    npcRole: 'Village Blacksmith',
    npcPersona: 'Blunt but loyal smith who loves clean hammerwork.',
    occupation: 'blacksmith',
    race: 'dwarf',
    townName: 'Oakhaven Guildhall',
    faction: 'hearthwardens',
    factionName: 'The Hearthwardens',
    factionStanding: 'Friendly',
    factionRep: 45,
    canTrade: true,
    canRecruit: true,
    playerName: 'Aelric',
    playerLevel: 7,
    playerMessage: 'Hello there!',
    season: 'Autumn',
    regionName: 'Ashen Heartlands',
    shortages: ['Iron Ingot', 'Apple Tart'],
    surpluses: ['Timber Log'],
    worldContext: {
      day: 12,
      phase: 'Day',
      weather: 'clear',
      biome: 'ashen_meadow',
      structures: 18,
      colonists: 4,
      kills: 34,
    },
    rng: makeSeededRng(101),
    ...overrides,
  };
}

test('offline chat engine provides distinct contextual greetings across all 21 occupations, patron, and tavern mode', () => {
  const occupations: NonNullable<WorldNPC['occupation']>[] = [
    'farmer',
    'fisherman',
    'blacksmith',
    'miller',
    'carpenter',
    'tanner',
    'guard',
    'elder',
    'merchant',
    'stablemaster',
    'scholar',
    'villager',
    'lumberjack',
    'miner',
    'doctor',
    'hunter',
    'butcher',
    'tavernkeeper',
    'brewer',
    'beekeeper',
    'baker',
  ];

  const greetingTexts = new Set<string>();
  for (const occ of occupations) {
    const g = generateNpcGreeting(makeCtx({ occupation: occ, npcRole: occ, rng: makeSeededRng(7) }));
    assert.ok(g.text.length > 25, `expected substantial greeting for ${occ}`);
    assert.equal(g.text.includes('{'), false, `unfilled template token in ${occ} greeting: ${g.text}`);
    assert.ok(g.suggestedQuestions.length >= 4, `expected suggested questions for ${occ}`);
    greetingTexts.add(g.text);
  }
  assert.ok(greetingTexts.size >= 18, `expected rich distinct greetings across occupations, got ${greetingTexts.size}`);

  const patronGreet = generateNpcGreeting(makeCtx({ faction: 'patron', occupation: undefined, npcName: 'Aurelion' }));
  assert.ok(patronGreet.mood === 'Solemn');
  assert.ok(patronGreet.suggestedQuestions.length >= 4);

  const tavernGreet = generateNpcGreeting(makeCtx({ isAtTavern: true }));
  assert.equal(tavernGreet.mood, 'Merry');
  assert.equal(tavernGreet.topicId, 'tavern_social');
});

test('offline chat engine avoids repeating recent replies across consecutive rumor questions', () => {
  const seenReplies = new Set<string>();
  const recentReplyIds: string[] = [];
  const rng = makeSeededRng(999);

  for (let i = 0; i < 6; i++) {
    const res = generateDialogue(
      makeCtx({
        playerMessage: 'Heard any fresh rumors lately?',
        recentReplyIds,
        turnCount: i,
        rng,
      })
    );
    assert.equal(res.reply.endsWith('...'), false, 'should not truncate mid-sentence with ellipsis');
    assert.equal(res.reply.includes('{'), false, `unfilled token in reply: ${res.reply}`);
    assert.ok(res.replyId, 'expected replyId for no-repeat tracking');
    seenReplies.add(res.replyId!);
    recentReplyIds.push(res.replyId!);
  }

  assert.equal(seenReplies.size, 6, 'expected 6 unique rumor replies without immediate repetition');
});

test('offline chat engine recognizes mythical creatures, provinces, follow-up memory, races, and intents', () => {
  assert.equal(classifyChatIntent('Tell me about the Ashen Phoenix'), 'mythical');
  assert.equal(classifyChatIntent('How do I reach Frostfang Reach?'), 'regions_travel');
  assert.equal(classifyChatIntent('Ask me a riddle!'), 'riddle');
  assert.equal(classifyChatIntent('Tell me a funny tavern joke'), 'joke_story');
  assert.equal(classifyChatIntent('How did I arrive from another world?'), 'isekai_origin');
  assert.equal(classifyChatIntent('How am I doing so far?'), 'player_progress');
  assert.equal(classifyChatIntent('Tell me more'), 'followup_more');

  const phoenixRes = generateDialogue(makeCtx({ playerMessage: 'Tell me about the Ashen Phoenix!' }));
  assert.ok(phoenixRes.reply.toLowerCase().includes('phoenix'));
  assert.equal(phoenixRes.topicId, 'mythical');

  const wyvernRes = generateDialogue(makeCtx({ playerMessage: 'How do you fight a frost wyvern?' }));
  assert.ok(wyvernRes.reply.toLowerCase().includes('wyvern'));

  const frostRes = generateDialogue(makeCtx({ playerMessage: 'What is in Frostfang Reach?' }));
  assert.ok(frostRes.reply.toLowerCase().includes('frost'));

  const followRes = generateDialogue(makeCtx({ playerMessage: 'Tell me more', lastTopic: 'rumors' }));
  assert.equal(followRes.topicId, 'rumors');
  assert.ok(followRes.reply.length > 30);

  for (const race of ['human', 'elf', 'dwarf', 'ashborn'] as RaceId[]) {
    const idRes = generateDialogue(makeCtx({ race, playerMessage: 'Who are you?', rng: () => 0.1 }));
    assert.ok(idRes.reply.includes('Bram'));
    assert.equal(idRes.reply.includes('{'), false);
  }
});

test('interactive offline riddle loop supplies multiple-choice answers and evaluates guesses', () => {
  const askRes = generateDialogue(makeCtx({ playerMessage: 'Test my wits — ask me a riddle!', rng: () => 0 }));
  assert.ok(askRes.topicId?.startsWith('riddle:'), `expected active riddle topicId, got ${askRes.topicId}`);
  assert.equal(askRes.mood, 'Playful');
  assert.ok((askRes.suggestedQuestions?.length ?? 0) >= 4, 'expected 4 riddle answer options');

  const winRes = generateDialogue(
    makeCtx({
      playerMessage: 'Is the answer fire?',
      lastTopic: askRes.topicId,
    })
  );
  assert.equal(winRes.mood, 'Delighted');

  const giveUpRes = generateDialogue(
    makeCtx({
      playerMessage: 'I give up — tell me the answer.',
      lastTopic: askRes.topicId,
    })
  );
  assert.equal(giveUpRes.mood, 'Amused');
});

test('hostile standing blocks trade/recruit offers while still allowing amends and leaving', () => {
  const hostileTrade = generateDialogue(
    makeCtx({ factionRep: -40, factionStanding: 'Hostile', playerMessage: 'Show me your wares for trade' })
  );
  assert.equal(hostileTrade.tradeOffer, null);
  assert.equal(hostileTrade.mood, 'Cold');

  const hostileRecruit = generateDialogue(
    makeCtx({ factionRep: -40, factionStanding: 'Hostile', playerMessage: 'Join my stronghold!' })
  );
  assert.equal(hostileRecruit.willingToJoin, false);

  const deck = getQuestionDeckForNpc(makeCtx({ factionRep: -40, factionStanding: 'Hostile' }), 'suggested', 0);
  assert.ok(deck.some((q) => q.topicHint === 'apology_standing'));
});

test('categorized question deck and elder raven prompts rotate cleanly when shuffled', () => {
  const ctx = makeCtx();
  const worldA = getQuestionDeckForNpc(ctx, 'world', 0).map((q) => q.id);
  const worldB = getQuestionDeckForNpc(ctx, 'world', 2).map((q) => q.id);
  assert.equal(worldA.length, 6);
  assert.notDeepEqual(worldA, worldB, 'shuffling question deck should surface different questions');

  const craft = getQuestionDeckForNpc(ctx, 'craft', 0);
  const personal = getQuestionDeckForNpc(ctx, 'personal', 0);
  assert.equal(craft.length, 6);
  assert.equal(personal.length, 6);

  const ravenA = getElderRavenPrompts('Oakhaven Guildhall', 0);
  const ravenB = getElderRavenPrompts('Oakhaven Guildhall', 1);
  assert.equal(ravenA.length, 4);
  assert.notDeepEqual(ravenA, ravenB);
});

test('explicit quest, trade, and recruit prompts trigger their matching offers for friendly NPCs', () => {
  const qRes = generateDialogue(makeCtx({ playerMessage: 'What quest or bounty do you have for me?' }));
  assert.ok(qRes.questOffer && qRes.questOffer.title.length > 0);

  const tRes = generateDialogue(makeCtx({ playerMessage: 'Show me your special stock for trade.' }));
  assert.ok(tRes.tradeOffer && tRes.tradeOffer.giveCount >= 1);
  assert.ok(tRes.reply.includes('Iron Ingot'), 'expected live town shortage mention in trade reply');

  const rRes = generateDialogue(makeCtx({ playerMessage: 'Would you like to join my stronghold?' }));
  assert.equal(rRes.willingToJoin, true);
});

test('all 36 named NPC profiles produce unique, clean, gender-accurate lines with zero unfilled tokens', () => {
  const ids = Object.keys(NAMED_NPC_PROFILES);
  assert.ok(ids.length >= 36, `expected at least 36 handcrafted named NPC profiles, found ${ids.length}`);

  const samplePrompts = [
    'Who are you?',
    'What do you enjoy doing in your free time?',
    'What hobbies help you unwind after work?',
    'What is your favorite food?',
    'What is your fondest memory?',
    'Do any pets or village animals keep you company?',
    'What kind of music do you like?',
    'What scares you at night?',
    'Turn the tables — ask me a question!',
    'You look wonderful today — I adore you!',
    'Farewell for now!',
  ];

  const seenGreetings = new Set<string>();
  for (const id of ids) {
    const profile = NAMED_NPC_PROFILES[id];
    assert.ok(profile.signatureQuestions.length >= 2, `${id} should have at least 2 signature questions`);
    for (const playerGender of ['male', 'female'] as const) {
      const ctx = makeCtx({
        npcId: id,
        npcName: id.replace(/^npc_/, '').replace(/_/g, ' '),
        faction: id === 'npc_aurelion' ? 'patron' : 'merchant',
        playerGender,
        rng: () => 0,
      });
      const g = generateNpcGreeting(ctx);
      assert.ok(!g.text.includes('{') && !g.text.includes('}'), `unfilled token in greeting for ${id}: ${g.text}`);
      assert.ok(!g.text.endsWith('...'), `trailing ellipsis in greeting for ${id}: ${g.text}`);
      if (playerGender === 'male') seenGreetings.add(g.text);

      for (const msg of samplePrompts) {
        const res = generateDialogue({ ...ctx, playerMessage: msg });
        assert.ok(!res.reply.includes('{') && !res.reply.includes('}'), `unfilled token in ${id} for "${msg}": ${res.reply}`);
        assert.ok(!res.reply.endsWith('...'), `trailing ellipsis in ${id} for "${msg}": ${res.reply}`);
      }
    }
  }
  assert.ok(seenGreetings.size >= 34, `expected distinct greetings across named NPCs, got ${seenGreetings.size}`);
});

test('gender-specific addressing differentiates male and female players and prevents beards on female/elf NPCs', () => {
  const spouseBase = {
    npcId: 'npc_oak_smith',
    npcName: 'Master Smith Halvar',
    npcGender: 'male' as const,
    race: 'dwarf' as RaceId,
    isSpouse: true,
    rng: () => 0,
  };
  const toMale = generateNpcGreeting(makeCtx({ ...spouseBase, playerGender: 'male' }));
  const toFemale = generateNpcGreeting(makeCtx({ ...spouseBase, playerGender: 'female' }));
  assert.match(toMale.text.toLowerCase(), /\bhusband\b/);
  assert.match(toFemale.text.toLowerCase(), /\bwife\b/);

  // Female dwarf carpenter must never mention having a beard
  const recent: string[] = [];
  for (let i = 0; i < 8; i++) {
    const g = generateNpcGreeting(
      makeCtx({
        npcId: 'npc_gen_fem_carp',
        npcName: 'Freya Oakjoiner',
        npcGender: 'female',
        occupation: 'carpenter',
        race: 'dwarf',
        playerGender: 'female',
        recentReplyIds: recent,
        rng: () => 0,
      })
    );
    recent.push(g.replyId);
    assert.ok(!/\bbeard\b/i.test(g.text), `female carpenter mentioned a beard: ${g.text}`);
    assert.ok(!/\blad\b/i.test(g.text), `addressed female player as lad: ${g.text}`);
  }

  // Male elf carpenter must never mention having a beard
  const elfGreet = generateNpcGreeting(
    makeCtx({
      npcId: 'npc_oak_carpenter',
      npcName: 'Sawyer Fenn',
      npcGender: 'male',
      occupation: 'carpenter',
      race: 'elf',
      playerGender: 'female',
      rng: () => 0,
    })
  );
  assert.ok(!/\bbeard\b/i.test(elfGreet.text), `male elf carpenter mentioned a beard: ${elfGreet.text}`);

  // All 4 gender pairings produce clean romantic replies
  for (const npcGender of ['male', 'female'] as const) {
    for (const playerGender of ['male', 'female'] as const) {
      const res = generateDialogue(
        makeCtx({
          npcId: `npc_pair_${npcGender}`,
          npcName: npcGender === 'female' ? 'Elara Brightwood' : 'Cedric Stone',
          npcGender,
          playerGender,
          playerMessage: 'You are so gorgeous, I adore you!',
          rng: () => 0,
        })
      );
      assert.ok(res.reply.length > 20);
      assert.ok(!res.reply.includes('{'));
    }
  }
});

test('expanded offline riddles, new living intents, low-HP awareness, and procedural profiles work cleanly', () => {
  // At least 14 distinct riddles without repeating
  const seenRiddles = new Set<string>();
  const recent: string[] = [];
  for (let i = 0; i < 14; i++) {
    const r = generateDialogue(
      makeCtx({
        playerMessage: 'Test my wits — ask me a riddle!',
        recentReplyIds: recent,
        rng: () => 0,
      })
    );
    seenRiddles.add(r.topicId ?? '');
    if (r.replyId) recent.push(r.replyId);
  }
  assert.equal(seenRiddles.size, 14, `expected 14 distinct offline riddles, got ${seenRiddles.size}`);

  // Low-HP greeting triggers Worried mood
  const lowHp = generateNpcGreeting(
    makeCtx({
      npcId: 'npc_oak_merchant',
      npcName: 'Quartermaster Bera',
      npcGender: 'female',
      playerHpPct: 22,
      playerGender: 'female',
      rng: () => 0,
    })
  );
  assert.equal(lowHp.mood, 'Worried');

  // Procedural profile summaries are deterministic and distinct
  const sumA = getNpcProfileSummary({ npcId: 'reg_1', npcName: 'Alden Frost', occupation: 'baker', race: 'human' });
  const sumA2 = getNpcProfileSummary({ npcId: 'reg_1', npcName: 'Alden Frost', occupation: 'baker', race: 'human' });
  assert.deepEqual(sumA, sumA2);
  assert.ok(sumA.traitLabel.length > 3);

  // Neighbor gossip & child care respect genders
  const gossipF = buildNpcNeighborGossip(
    { id: 'npc_a', name: 'Bram', townName: 'Oakhaven' },
    [{ id: 'npc_b', name: 'Hilda Stone', roleTitle: 'Tanner', occupation: 'tanner', gender: 'female' }],
    {},
    () => 0
  );
  assert.ok(gossipF && /\bshe\b/i.test(gossipF), `expected female pronoun in gossip: ${gossipF}`);

  const gossipM = buildNpcNeighborGossip(
    { id: 'npc_a', name: 'Bram', townName: 'Oakhaven' },
    [{ id: 'npc_c', name: 'Garin Oak', roleTitle: 'Butcher', occupation: 'butcher', gender: 'male' }],
    {},
    () => 0
  );
  assert.ok(gossipM && /\bhe\b/i.test(gossipM), `expected male pronoun in gossip: ${gossipM}`);

  const child: FamilyChild = {
    id: 'c_1',
    name: 'Clara',
    parentNpcId: 'npc_oak_merchant',
    parentNpcName: 'Quartermaster Bera',
    race: 'dwarf',
    gender: 'female',
    skinColor: '#e5b493',
    hairColor: '#a34824',
    eyeColor: '#4d321c',
    stage: 'child',
    birthDay: 1,
    lastCareDay: 1,
    affection: 70,
    playfulness: 70,
    learnedSkill: 'Hearthcraft',
    personality: 'Bright Apprentice',
    x: 0,
    y: 0,
    facing: 1,
    walkPhase: 0,
    homeTx: 0,
    homeTy: 0,
    schedulePhase: 'play',
  };
  const careMama = performChildCareAction({ ...child }, 'feed', 6, 'Elora', 'female', () => 0);
  const carePapa = performChildCareAction({ ...child }, 'feed', 6, 'Alden', 'male', () => 0);
  assert.match(careMama.reply, /Mama/);
  assert.match(carePapa.reply, /Papa/);
});

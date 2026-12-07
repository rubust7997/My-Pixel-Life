import {
  CharacterGender,
  DialoguePromptCategory,
  DialoguePromptOption,
  DMDialogueResponse,
  FactionId,
  NpcRelationship,
  RaceId,
  ThreefoldEndingId,
  WorldConsequences,
  WorldNPC,
} from '../types/game';
import { getRaceDietProfile, RACES } from './catalog';
import { getConsequenceProfile, getPostEndingWorldState } from './isekaiSaga';
import {
  ARCHETYPE_META,
  buildGenderTokens,
  getGenderPairCamaraderieLines,
  getGenderPairFlirtPool,
  getNpcCharacterProfile,
  getRaceBanterLine,
  NAMED_NPC_PROFILES,
  resolveNpcGender,
  resolvePlayerGender,
} from './npcProfiles';
import {
  areRacesBiologicallyCompatible,
  buildNpcNeighborGossip,
  clampAffinity,
  clampRomance,
  computeRelationStatus,
  RELATION_STATUS_META,
} from './npcRelations';

export type StandingTier = 'hostile' | 'neutral' | 'friendly' | 'honored' | 'exalted';

export type ChatIntentId =
  | 'riddle_answer'
  | 'quest'
  | 'trade'
  | 'recruit'
  | 'greeting'
  | 'farewell'
  | 'identity'
  | 'craft_work'
  | 'rumors'
  | 'town_local'
  | 'regions_travel'
  | 'mythical'
  | 'undead_combat'
  | 'isekai_origin'
  | 'factions'
  | 'crafting_forge'
  | 'cooking_brew'
  | 'farming_seasons'
  | 'fishing_hunting'
  | 'mining_logging'
  | 'building_home'
  | 'weather_time'
  | 'tavern_social'
  | 'riddle'
  | 'joke_story'
  | 'mounts_caravans'
  | 'magic_alchemy'
  | 'personal_life'
  | 'hobbies_dreams'
  | 'food_favorite'
  | 'past_memory'
  | 'pet_animals'
  | 'song_music'
  | 'night_fears'
  | 'ask_opinion'
  | 'player_progress'
  | 'apology_standing'
  | 'compliment_thanks'
  | 'insult_threat'
  | 'flirt_romance'
  | 'duel_challenge'
  | 'family_children'
  | 'gossip_npc'
  | 'advice_survival'
  | 'followup_more'
  | 'followup_agree'
  | 'followup_decline'
  | 'generic';

export interface OfflineChatContext {
  npcId?: string;
  npcName: string;
  npcRole: string;
  npcPersona: string;
  npcGender?: CharacterGender;
  occupation?: WorldNPC['occupation'];
  race?: RaceId;
  townName?: string;
  isAtTavern?: boolean;
  isElder?: boolean;
  npcSchedulePhase?: WorldNPC['schedulePhase'];
  faction: string;
  factionName: string;
  factionStanding: string;
  factionRep: number;
  allegianceFaction?: FactionId | null;
  canTrade: boolean;
  canRecruit: boolean;
  playerName: string;
  playerGender?: CharacterGender;
  playerRace?: RaceId;
  playerTitle?: string;
  playerClass?: string;
  playerHpPct?: number;
  playerLevel: number;
  playerMessage: string;
  season?: string;
  regionName?: string;
  shortages?: string[];
  surpluses?: string[];
  threefoldEnding?: ThreefoldEndingId | null;
  consequences?: WorldConsequences;
  animalDualFavor?: { kingdom: number; monster: number };
  relation?: NpcRelationship;
  isSpouse?: boolean;
  childrenNames?: string[];
  townPeerNames?: Array<{
    id: string;
    name: string;
    roleTitle: string;
    occupation?: WorldNPC['occupation'];
    gender?: CharacterGender;
  }>;
  relationsMap?: Record<string, NpcRelationship>;
  lastTopic?: string;
  recentReplyIds?: string[];
  askedTopics?: string[];
  turnCount?: number;
  rng?: () => number;
  worldContext: {
    day: number;
    phase: string;
    weather: string;
    biome: string;
    structures: number;
    colonists: number;
    kills: number;
  };
}

export function getNpcProfileSummary(params: {
  npcId?: string;
  npcName: string;
  occupation?: WorldNPC['occupation'];
  race?: RaceId;
  gender?: CharacterGender;
  townName?: string;
  faction?: string;
}): { traitLabel: string; archetypeLabel: string; gender: CharacterGender } {
  const gender = resolveNpcGender(params.npcId, params.npcName, params.gender);
  const profile = getNpcCharacterProfile({ ...params, gender });
  return {
    traitLabel: profile.traitLabel,
    archetypeLabel: ARCHETYPE_META[profile.archetype].label,
    gender,
  };
}

export interface ChatOfferGenerators {
  createQuest: () => NonNullable<DMDialogueResponse['questOffer']>;
  createTrade: () => DMDialogueResponse['tradeOffer'];
}

export interface TaggedLine {
  id: string;
  text: string;
  mood?: string;
  asksQuestion?: boolean;
  followUpReplies?: DialoguePromptOption[];
}

export function getStandingTier(rep: number): StandingTier {
  if (rep < 0) return 'hostile';
  if (rep >= 150) return 'exalted';
  if (rep >= 80) return 'honored';
  if (rep >= 30) return 'friendly';
  return 'neutral';
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function pickFresh(
  poolKey: string,
  lines: string[],
  recentIds: Set<string>,
  rng: () => number
): { id: string; text: string } {
  const candidates = lines.map((text, idx) => ({ id: `${poolKey}:${idx}`, text }));
  const unseen = candidates.filter((c) => !recentIds.has(c.id));
  if (unseen.length > 0) return pickFrom(unseen, rng);
  // All seen: avoid the single most recent match if possible
  const recentArr = Array.from(recentIds);
  const veryLast = recentArr[recentArr.length - 1];
  const notLast = candidates.filter((c) => c.id !== veryLast);
  return pickFrom(notLast.length > 0 ? notLast : candidates, rng);
}

function isCovenNpc(ctx: OfflineChatContext): boolean {
  const role = ctx.npcRole.toLowerCase();
  return (
    ctx.factionName.toLowerCase().includes('coven') ||
    role.includes('emissary') ||
    role.includes('coven') ||
    role.includes('necromancer')
  );
}

function getEffectiveRoleKey(ctx: OfflineChatContext): string {
  if (ctx.faction === 'patron') return 'patron';
  if (isCovenNpc(ctx)) return 'coven';
  if (ctx.occupation) return ctx.occupation;
  const r = ctx.npcRole.toLowerCase();
  if (r.includes('smith')) return 'blacksmith';
  if (r.includes('tavern') || r.includes('innkeep')) return 'tavernkeeper';
  if (r.includes('brew')) return 'brewer';
  if (r.includes('bake')) return 'baker';
  if (r.includes('bee') || r.includes('apiar')) return 'beekeeper';
  if (r.includes('doctor') || r.includes('chirurg') || r.includes('apothecar')) return 'doctor';
  if (r.includes('butcher')) return 'butcher';
  if (r.includes('hunt') || r.includes('track')) return 'hunter';
  if (r.includes('fish')) return 'fisherman';
  if (r.includes('farm')) return 'farmer';
  if (r.includes('mill')) return 'miller';
  if (r.includes('carpent') || r.includes('joiner')) return 'carpenter';
  if (r.includes('tann') || r.includes('weav')) return 'tanner';
  if (r.includes('lumber') || r.includes('woodcut')) return 'lumberjack';
  if (r.includes('mine') || r.includes('quarry')) return 'miner';
  if (r.includes('stable') || r.includes('ostler')) return 'stablemaster';
  if (r.includes('scholar') || r.includes('hermit') || r.includes('archiv')) return 'scholar';
  if (r.includes('elder') || r.includes('steward') || ctx.isElder) return 'elder';
  if (r.includes('guard') || r.includes('knight') || r.includes('militia') || r.includes('commander')) return 'guard';
  if (r.includes('merchant') || r.includes('quartermaster') || ctx.faction === 'merchant') return 'merchant';
  return 'villager';
}

function resolveCtxProfile(ctx: OfflineChatContext) {
  const npcGender = resolveNpcGender(ctx.npcId, ctx.npcName, ctx.npcGender);
  const playerGender = resolvePlayerGender(ctx.playerGender);
  const profile = getNpcCharacterProfile({
    npcId: ctx.npcId,
    npcName: ctx.npcName,
    occupation: ctx.occupation,
    race: ctx.race,
    gender: npcGender,
    townName: ctx.townName,
    faction: isCovenNpc(ctx) ? 'coven' : ctx.faction,
  });
  return { npcGender, playerGender, profile };
}

function fillTemplate(template: string, ctx: OfflineChatContext): string {
  const firstName = ctx.npcName.split(' ')[0] || ctx.npcName;
  const town = ctx.townName || 'the frontier';
  const biome = ctx.worldContext.biome.replace(/_/g, ' ');
  const weather = ctx.worldContext.weather.replace(/_/g, ' ');
  const season = ctx.season || 'this season';
  const region = ctx.regionName || 'the Ashen Heartlands';
  const shortageText =
    ctx.shortages && ctx.shortages.length > 0
      ? ctx.shortages.slice(0, 2).join(' and ')
      : 'iron and fresh rations';
  const surplusText =
    ctx.surpluses && ctx.surpluses.length > 0
      ? ctx.surpluses.slice(0, 2).join(' and ')
      : 'timber and grain';

  const childrenText =
    ctx.childrenNames && ctx.childrenNames.length > 0
      ? ctx.childrenNames.join(' and ')
      : 'our little ones';

  const { npcGender, playerGender, profile } = resolveCtxProfile(ctx);
  const isSpouse = Boolean(ctx.isSpouse || ctx.relation?.married);
  const gTokens = buildGenderTokens({
    playerGender,
    npcGender,
    npcRace: ctx.race,
    playerRace: ctx.playerRace,
    isSpouse,
  });

  const pRace: RaceId = ctx.playerRace ?? 'human';
  const playerRaceName = RACES[pRace]?.name ?? pRace;
  const consequenceProf = getConsequenceProfile(ctx.consequences, undefined, ctx.threefoldEnding);
  const endingState = getPostEndingWorldState(ctx.threefoldEnding, ctx.consequences);

  const tokenMap: Record<string, string> = {
    ...gTokens,
    player: ctx.playerName,
    playerRaceName,
    karmaTitle: ctx.playerTitle || consequenceProf.karmaTitle,
    endingHeadline: endingState.headline,
    npc: ctx.npcName,
    npcFirst: firstName,
    role: ctx.npcRole,
    faction: ctx.factionName,
    standing: ctx.factionStanding,
    town,
    biome,
    region,
    weather,
    phase: ctx.worldContext.phase.toLowerCase(),
    season,
    day: String(ctx.worldContext.day),
    level: String(ctx.playerLevel),
    kills: String(ctx.worldContext.kills),
    structures: String(ctx.worldContext.structures),
    colonists: String(ctx.worldContext.colonists),
    shortage: shortageText,
    surplus: surplusText,
    children: childrenText,
    favDish: profile.favoriteDish,
    hobby: profile.hobby,
    memory: profile.treasuredMemory,
    peeve: profile.petPeeve,
    secret: profile.secret,
    animalNote: profile.animalNote,
    musicTaste: profile.musicTaste,
    nightFear: profile.nightFear,
    traitLabel: profile.traitLabel.toLowerCase(),
    playerClass: ctx.playerClass || 'wanderer',
  };

  // Run twice in case a profile token itself contains {player} / {nHis} / {pLad}
  const replacePass = (s: string) =>
    s.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) =>
      Object.prototype.hasOwnProperty.call(tokenMap, key) ? tokenMap[key] : ''
    );

  let out = replacePass(replacePass(template)).replace(/\s{2,}/g, ' ').trim();
  if (out.endsWith('...')) {
    out = `${out.slice(0, -3).trimEnd()}.`;
  }
  return out;
}

function buildLivingWorldReaction(ctx: OfflineChatContext, rng: () => number): string | null {
  const isPatron = ctx.faction === 'patron';
  const c = ctx.consequences;
  const pRace: RaceId = ctx.playerRace ?? 'human';
  const endingState = getPostEndingWorldState(ctx.threefoldEnding, c);
  const candidates: string[] = [];

  if (!isPatron && c) {
    if (c.innocentsSlain >= 2 && !isCovenNpc(ctx)) {
      candidates.push(
        `Folks across {town} still lock their shutters when your name comes up, {player} — ${c.innocentsSlain} innocent lives weigh heavy on this ledger.`
      );
    } else if (c.innocentsSlain === 1 && !isCovenNpc(ctx)) {
      candidates.push(
        `Word spreads fast after a villager falls by your steel, {player}. Tread carefully around the gate watch.`
      );
    }
    if (c.livestockPoached >= 2 && (ctx.occupation === 'farmer' || ctx.occupation === 'butcher' || ctx.occupation === 'guard')) {
      candidates.push(
        `Still counting missing beasts from the town pens, {player} — leave village livestock alone and hunt wild game instead.`
      );
    }
    if (c.duelsWon >= 2) {
      candidates.push(
        `Word of your ${c.duelsWon} clean honor duel victories still gets raised in tavern toasts around {town}, {pLad}!`
      );
    }
    if (c.settlementsProtected > 0 && ctx.faction !== 'monster_horde') {
      candidates.push(
        `Nobody in {town} forgets how you stepped into ${c.settlementsProtected} frontier crisis(es) to shield our homes, {karmaTitle}.`
      );
    }
    if (c.warrensDefended > 0 && (ctx.faction === 'monster_horde' || pRace === 'orc' || pRace === 'goblin' || pRace === 'kobold' || pRace === 'slime')) {
      candidates.push(
        `Drums in the free dens still thunder your name for defending ${c.warrensDefended} warren conflict(s), {player}!`
      );
    }
    if (c.wildsSaved > 0 && (pRace === 'wolf' || pRace === 'bear' || pRace === 'deer' || pRace === 'crow' || ctx.faction === 'verdant_circle')) {
      candidates.push(
        `The groves remember how you sheltered the Wilds ${c.wildsSaved} time(s) — even the wind smells calmer around your steps.`
      );
    }
    if (c.demonKingSlain > 0) {
      candidates.push(
        `Songs of how you felled Demon King Malgorth still echo from Oakhaven to the Ashen Marches, {karmaTitle}!`
      );
    }
  }

  if (endingState.active) {
    if (endingState.endingId === 'age_of_civilization') {
      candidates.push(
        endingState.shadowedReign
          ? `Now that the Age of Civilization reigns by your iron hand, caravans roll thick yet merchants bow in wary silence.`
          : `Living in this Age of Civilization feels like waking from a decade-long siege — caravans hum and town gates stand proud!`
      );
    } else if (endingState.endingId === 'age_of_wildborn') {
      candidates.push(
        endingState.shadowedReign
          ? `The Age of the Wildborn belongs to fang and banner now — townsfolk bolt doors early while the dens feast bold.`
          : `In this Age of the Wildborn, warrens trade openly beneath open stars and settlements learn to respect ancient borders.`
      );
    } else {
      candidates.push(
        endingState.shadowedReign
          ? `Even though the First Flame heals our skies in this Age of Balance, scars from harsh deeds still linger in village memory.`
          : `The First Flame breathes whole in this Age of Balance — Blood Moons have lost their teeth and kingdoms, warrens, and wilds breathe side by side!`
      );
    }
  }

  if (ctx.animalDualFavor && (pRace === 'wolf' || pRace === 'bear' || pRace === 'deer' || pRace === 'crow')) {
    const { kingdom, monster } = ctx.animalDualFavor;
    if (kingdom >= 50 && monster >= 50) {
      const playerRaceName = RACES[pRace]?.name ?? pRace;
      candidates.push(
        `Amazing how both kingdoms (${kingdom}) and warren tribes (${monster}) leave safe passage for an awakened ${playerRaceName}!`
      );
    } else if (kingdom >= 40) {
      candidates.push(
        `Children in {town} point fondly whenever you trot past — settlements trust you (${kingdom}/100 Kingdom favor).`
      );
    } else if (monster >= 40) {
      candidates.push(
        `Even Ironfang scouts dip their spears in respect when your scent crosses the ridge (${monster}/100 Monster favor).`
      );
    }
  }

  if (candidates.length === 0) return null;
  return pickFrom(candidates, rng);
}

// ============================================================================
// RIDDLE MINI-GAME BANK (100% offline branching questions!)
// ============================================================================
interface RiddleDef {
  id: string;
  question: string;
  answerPattern: RegExp;
  correctLabel: string;
  choices: { label: string; text: string }[];
  winReply: string;
  loseReply: string;
}

const RIDDLES: RiddleDef[] = [
  {
    id: 'riddle_fire',
    question:
      'Feed me pine logs and coal and I grow tall and fierce; offer me a single bucket of river water and I breathe my last. What am I?',
    answerPattern: /\b(fire|flame|ember|hearth|brazier)\b/i,
    correctLabel: 'Fire',
    choices: [
      { label: 'Fire or an ember', text: 'Is the answer fire?' },
      { label: 'A mana slime', text: 'Is it a mana slime?' },
      { label: 'Iron ore', text: 'Is it iron ore?' },
      { label: 'I give up', text: 'I give up — tell me the answer.' },
    ],
    winReply: 'Sharp as a freshly honed dagger, {player}! Fire it is — the very warmth that keeps Aurelion’s frontier alive.',
    loseReply: 'Hah, not quite! The answer is fire — timber feeds it, water douses it, and every hearth depends on it.',
  },
  {
    id: 'riddle_map',
    question:
      'I hold five provinces, thirteen villages, rivers without water, and forests without a single leaf. Every wanderer checks me, yet none can live inside me. What am I?',
    answerPattern: /\b(map|atlas|chart|parchment)\b/i,
    correctLabel: 'A map',
    choices: [
      { label: 'A map or atlas', text: 'That has to be a map!' },
      { label: 'A dream', text: 'Could it be a dream?' },
      { label: 'A waystone gate', text: 'A waystone gate?' },
      { label: 'Tell me the answer', text: 'I give up on that riddle.' },
    ],
    winReply: 'Well answered, {player}! A world atlas holds every road and gate in ink without spilling a drop of rain.',
    loseReply: 'Good guess, though wrong — it is a map! Open yours before wandering past the waystone gates.',
  },
  {
    id: 'riddle_shadow',
    question:
      'I march beside you in clear daylight, stretch like a giant at dusk, vanish beneath thick cloud, and cannot be cut by runesteel. What am I?',
    answerPattern: /\b(shadow|shade)\b/i,
    correctLabel: 'Your shadow',
    choices: [
      { label: 'A shadow', text: 'The answer is a shadow.' },
      { label: 'A fog stalker', text: 'A fog stalker!' },
      { label: 'The wind', text: 'Is it the wind?' },
      { label: 'Give up', text: 'Stumped me. What is it?' },
    ],
    winReply: 'Spot on! Only your own shadow follows so faithfully — at least in this world, pray it never walks off on its own.',
    loseReply: 'Hah, I had you thinking of monsters! It is merely your own shadow.',
  },
  {
    id: 'riddle_raven',
    question:
      'I wear a cloak of midnight ink, ask no bridge to cross the fen, and carry an elder’s voice tied lightly to my leg. What am I?',
    answerPattern: /\b(raven|bird|pigeon|crow|messenger|courier)\b/i,
    correctLabel: 'A messenger raven',
    choices: [
      { label: 'A messenger raven', text: 'A messenger raven!' },
      { label: 'A sun griffin', text: 'A sun griffin?' },
      { label: 'A caravan wagon', text: 'A guild caravan?' },
      { label: 'Give up', text: 'I give up — tell me.' },
    ],
    winReply: 'Right you are! A courier raven flies faster than any horse across {region}.',
    loseReply: 'Close in spirit — a messenger raven (or carrier pigeon, if you favor gentler feathers)!',
  },
  {
    id: 'riddle_anvil',
    question:
      'I never strike first, yet I suffer a thousand hammers every week without complaint, and blades leave my back sharper than they came. What am I?',
    answerPattern: /\b(anvil|forge|whetstone)\b/i,
    correctLabel: 'An anvil',
    choices: [
      { label: 'An anvil', text: 'An anvil!' },
      { label: 'A tower shield', text: 'A heavy shield?' },
      { label: 'A bone golem', text: 'A bone golem?' },
      { label: 'Give up', text: 'I surrender — what is the answer?' },
    ],
    winReply: 'A smith would buy you a mug for that answer, {player}! The humble iron anvil endures all.',
    loseReply: 'Not quite — it is an anvil! Every breastplate and runesteel sword is born across its back.',
  },
  {
    id: 'riddle_phoenix',
    question:
      'I am born in my own ashes, dress in gold and cinder, and roost where snow can never settle. What beast am I?',
    answerPattern: /\b(phoenix|firebird|ember)\b/i,
    correctLabel: 'An Ashen Phoenix',
    choices: [
      { label: 'An Ashen Phoenix', text: 'An Ashen Phoenix!' },
      { label: 'A Frost Wyvern', text: 'A Frost Wyvern?' },
      { label: 'A Sun Griffin', text: 'A Sun Griffin?' },
      { label: 'Give up', text: 'No clue — tell me!' },
    ],
    winReply: 'Aye, the Ashen Phoenix! Even hunters from Cinderkeep speak its name in a hush.',
    loseReply: 'The Ashen Phoenix of the volcanic marches! Pray you carry frost steel if you ever meet one.',
  },
  {
    id: 'riddle_honey',
    question:
      'A thousand winged daughters build me inside woven straw, summer locks its sunshine inside my jar, and even a hundred winters cannot turn me sour. What am I?',
    answerPattern: /\b(honey|honeycomb|nectar|mead)\b/i,
    correctLabel: 'Honey',
    choices: [
      { label: 'Golden honey', text: 'That is golden honey!' },
      { label: 'Barley flour', text: 'Could it be barley flour?' },
      { label: 'Pine resin', text: 'Is it pine resin?' },
      { label: 'Give up', text: 'I give up — tell me the answer.' },
    ],
    winReply: 'Sweet answer, {pLad}! Sealed golden honey outlasts kings and warms every winter loaf.',
    loseReply: 'The apiarist would chuckle — it is golden honey! Pressed straight from woven straw skeps.',
  },
  {
    id: 'riddle_bridge',
    question:
      'I have strong wooden legs standing in cold water all day and night, yet I never move a single pace — and travelers walk cleanly across my back. What am I?',
    answerPattern: /\b(bridge|pier|crossing|dock)\b/i,
    correctLabel: 'A bridge',
    choices: [
      { label: 'A bridge', text: 'A wooden bridge!' },
      { label: 'A ferryman', text: 'Is it a ferryman?' },
      { label: 'A river trout', text: 'A river trout?' },
      { label: 'Tell me', text: 'I give up on that riddle.' },
    ],
    winReply: 'Right across the ford, {player}! Every caravan blesses a stout timber bridge.',
    loseReply: 'Not quite, {pLad} — a bridge! Holds its breath in icy water so your boots stay dry.',
  },
  {
    id: 'riddle_candle',
    question:
      'I stand tall when young, grow short when old, weep quiet golden tears, and trade my own life just to push back your dark. What am I?',
    answerPattern: /\b(candle|taper|wax|torch)\b/i,
    correctLabel: 'A candle',
    choices: [
      { label: 'A beeswax candle', text: 'A candle!' },
      { label: 'An icicle', text: 'Is it an icicle?' },
      { label: 'An elder', text: 'A village elder?' },
      { label: 'Give up', text: 'Stumped me. What is it?' },
    ],
    winReply: 'Clever heart, {player}! A humble beeswax candle shrinks away so folk can read past dusk.',
    loseReply: 'A poetic one, eh {pLad}? The answer is a candle — especially clean beeswax tapers!',
  },
  {
    id: 'riddle_wind',
    question:
      'I spin the miller’s heavy sails, snatch careless hats off tavern porches, howl through Frostfang cracks, yet no knight has ever seen my face. What am I?',
    answerPattern: /\b(wind|breeze|gale|gust|air)\b/i,
    correctLabel: 'The wind',
    choices: [
      { label: 'The wind', text: 'That must be the wind!' },
      { label: 'A grave wraith', text: 'Is it a grave wraith?' },
      { label: 'A snow owl', text: 'A snow owl?' },
      { label: 'Give up', text: 'I surrender — tell me!' },
    ],
    winReply: 'Sharp wits, {pLad}! The wind feeds the windmill by day and tests our shutters by night.',
    loseReply: 'Gone with the breeze — the answer is the wind itself!',
  },
  {
    id: 'riddle_key',
    question:
      'I have iron teeth yet never chew bread, sleep quietly inside your pouch, and turn with a single twist to welcome you home. What am I?',
    answerPattern: /\b(key|latch|lockpick)\b/i,
    correctLabel: 'A key',
    choices: [
      { label: 'A house key', text: 'A key!' },
      { label: 'A saw blade', text: 'A carpenter saw?' },
      { label: 'A wolf hound', text: 'A guard hound?' },
      { label: 'Give up', text: 'No clue — what is it?' },
    ],
    winReply: 'Unlocked it straight away, {player}! Nothing feels finer after a storm than a key turning in your own door.',
    loseReply: 'Hah, had you picturing jaws — it is simply a house key!',
  },
  {
    id: 'riddle_bell',
    question:
      'I wear a skirt of bronze, swing high above the gate, stay silent on fair days, and shout louder than twenty guards whenever a Blood Moon rises. What am I?',
    answerPattern: /\b(bell|chime|gong)\b/i,
    correctLabel: 'The watch bell',
    choices: [
      { label: 'A watch bell', text: 'The town watch bell!' },
      { label: 'A banner flag', text: 'A guild banner?' },
      { label: 'A courier horn', text: 'A brass horn?' },
      { label: 'Give up', text: 'I give up — tell me.' },
    ],
    winReply: 'Rings true as bronze, {player}! The watch bell saves lives every red night.',
    loseReply: 'Close call, {pLad} — it is the town watch bell hanging above the gate!',
  },
  {
    id: 'riddle_seed',
    question:
      'Bury me deep in dark mud and I wake up tall and green; hide me safely in a dry silver box and I sleep without ever dreaming. What am I?',
    answerPattern: /\b(seed|acorn|grain|kernel|wheat)\b/i,
    correctLabel: 'A seed',
    choices: [
      { label: 'A seed', text: 'A seed!' },
      { label: 'A skeleton', text: 'An undead bone?' },
      { label: 'A silver coin', text: 'A silver coin?' },
      { label: 'Give up', text: 'Stumped me — tell me!' },
    ],
    winReply: 'Well sown, {player}! A humble seed holds an entire harvest waiting for rain.',
    loseReply: 'Every farmer grins at that one — it is a seed waiting for damp earth!',
  },
  {
    id: 'riddle_echo',
    question:
      'I speak every tongue across the five provinces, answer the instant you shout across Ashcrag Quarry, yet vanish the very moment you fall quiet. What am I?',
    answerPattern: /\b(echo|voice|reverberation)\b/i,
    correctLabel: 'An echo',
    choices: [
      { label: 'An echo', text: 'The answer is an echo!' },
      { label: 'A parrot', text: 'Could it be a parrot?' },
      { label: 'A gossiper', text: 'A village gossiper?' },
      { label: 'Give up', text: 'I give up — what is it?' },
    ],
    winReply: 'Spot on, {pLad}! Careful shouting secrets near high hills — echoes never keep them!',
    loseReply: 'Hah — tempting to say a tavern gossiper, yet the answer is an echo!',
  },
];

// ============================================================================
// OCCUPATION GREETINGS & VOICE BANKS (ALL 21 OCCUPATIONS + PATRON + COVEN)
// ============================================================================
const ROLE_GREETINGS: Record<string, string[]> = {
  patron: [
    'The ember flickers brightly at your step, {player}. Reborn from afar, what weighs on your mind before dusk returns?',
    'Another day endures in {region}, child of another world. Ask what you will of the pact, the beasts, or the road ahead.',
    'The flame remembers the road that ended your old life, {player}. How fares the soul I pulled from the dark?',
  ],
  coven: [
    'Speak low, living one. Few dare trade words with {faction} in open daylight — what do you seek?',
    'Bone endures longer than oath or flesh, {player}. Have you come to bargain, inquire, or pledge yourself to the ash?',
    'Our lanterns burn pale violet for a reason. Ask quickly before the local watch grows nosy.',
  ],
  blacksmith: [
    'Mind the sparks off the quench barrel, {player}! Looking for fresh steel, forge tips, or just warming your hands?',
    'Clang of the hammer keeps the gloom away. Need iron hardware, modular armor advice, or work around {town}?',
    'Good timing — the coal bed is glowing white-hot. What brings you into the smithy on Day {day}?',
  ],
  tavernkeeper: [
    'Pull up an oak stool near the hearth, {player}! Ale is cold, pottage is steaming, and rumors are free.',
    'Welcome in out of the {weather}! Care for a hot bowl, a room until dawn, or the latest gossip along the roads?',
    'Set your blade beside the bench and breathe easy. What can I pour or tell you today?',
  ],
  brewer: [
    'Mind the steam off the copper kettles — fresh barley malt and wild hops are mashing! Seeking casks or brewing talk?',
    'Smell that sweet amber vapor? Nothing warms {town} like a good batch of honey mead. What brings you by?',
    'Between hops cuttings, glazed crocks, and spiced ales, a brewer never sits idle. Fancy a chat or a drink, {player}?',
  ],
  baker: [
    'Just pulled crusty barley loaves from the brick oven! Care for warm pastry, baking tips, or a bit of village chatter?',
    'Flour on my apron and honey on the cooling rack — best job in {town}, if you ask me. What can I do for you, {player}?',
    'Nothing lifts morale before nightfall like apple tart or mushroom pie fresh from the stone hearth. How fares your road?',
  ],
  beekeeper: [
    'Step softly past the woven skeps and the hive will welcome you too. Need honeycomb, beeswax candles, or quiet counsel?',
    'The bees hum low whenever {weather} rolls over {region}. What brings you to the apiary today, {player}?',
    'Sealed honey lasts longer than gold when winter bites. Looking to trade or learn the ways of the skeps?',
  ],
  doctor: [
    'Step into the infirmary and mind the simmering tinctures. Any fresh scrapes, chills, or questions on herbal remedies?',
    'I keep yarrow, willow-bark, and antivenom close at hand in {town}. Are you hale today, {player}?',
    'Better to visit a chirurgeon walking upright than carried on a shutter. What brings you to my bench?',
  ],
  butcher: [
    'Hooks are scrubbed and the hickory smoker is rolling! Got game carcasses to shift, or just hungry for a good cut?',
    'Good steel starts with a clean edge — on the battlefield and at the butcher block alike. What do you need, {player}?',
    'Fresh venison, smoked boar ham, and tallow for the winter nights. Speak up if you want rations or frontier news.',
  ],
  hunter: [
    'Check the wind before you step beyond {town}’s gate, {player}. Tracks have been busy out in the {biome}.',
    'Arrows fletched, snares oiled — good day to talk beasts, pelts, or trails. What are you tracking?',
    'Hush a moment... thought I saw a hare dart past the fence. No matter. What brings you to a tracker?',
  ],
  fisherman: [
    'Lines are wet and the current is gentle enough. Ever tried angling for river pike, or are you after fresh catch?',
    'Water tells stories faster than town criers, {player}. Sit by the pier a minute — what do you want to know?',
    'Smells like mire trout and damp reeds down here, just how I like it. Buying bait or swapping tall tales?',
  ],
  farmer: [
    'Wipe the mud from your boots if you like — won’t bother me any! How’s the {season} treating your pack, {player}?',
    'Crops wait for no king and no undead horde. Need seeds, dairy, or advice on keeping fields green?',
    'Hens are fed, rails are mended, and the furrow is straight. Got a spare minute to talk, traveler?',
  ],
  miller: [
    'Mind the dust on your cloak — the millstones have been turning since dawn! Need flour, hardtack, or grain news?',
    'Every loaf in {town} begins right beneath these heavy stones. What brings you to the mill, {player}?',
    'Wheat, barley, and stout sacks stitched tight. Ask if you want trade, work, or news from the farmsteads.',
  ],
  carpenter: [
    '{nGrooming} and fresh oak planks on the trestle. Building a house, furnishing a room, or needing timber, {pLad}?',
    'A tight roof and a sturdy cupboard turn four bare walls into a real home, {player}. What can I craft or talk about?',
    'Measure twice, swing the mallet once — saved my thumbs more times than I can count. What’s on your mind?',
    '{nEmoteWipe} Good timber hums when the plane glides straight. Need planks, pegs, or building talk, {player}?',
  ],
  tanner: [
    'Excuse the smell of pine resin and oak bark — curing leather was never a perfume trade! What brings you in, {pLad}?',
    'Strong leather straps hold every breastplate together, {player}. Need hides, cloth bolts, or a roomier pack?',
    'A soft gambeson under cold iron saves your ribs twice over. Care to browse wares or ask about the craft?',
    'Fresh wool combed and supple hides stretched tight — ready to outlast the {weather}, {player}?',
  ],
  lumberjack: [
    'Fresh pine resin sticks to everything, including bad luck! Need seasoned timber, fencing, or news from the woods, {pLad}?',
    'Just stacked another cord of oak outside {town}. Those ancient trees take a stout axe, don’t they, {player}?',
    'Watch the falling canopy when you chop in the {biome}. What brings you to the timber yard?',
  ],
  miner: [
    'Coal dust washes off eventually — mostly! Looking for granite, ore veins, or warnings about what lurks underground, {pLad}?',
    'Tapped a ringing iron seam just yesterday. What brings you near the quarry on Day {day}, {player}?',
    'Keep a lantern lit and a pickaxe sharp when delving deep. Fancy ore talk, work, or cavern rumors?',
  ],
  stablemaster: [
    'Easy there, {pLad}... ah, welcome, {player}! The mounts are restless with the {weather}. Looking for tack or road reports?',
    'Good boots wear out, good saddles carry you across five provinces. How do the roads treat you today, {pLad}?',
    'If you mend a bridge or cobble a lane, every rider in {town} blesses your name. What can I tell you?',
  ],
  scholar: [
    'Ah, forgive the ink on my sleeves! I was cataloging ley-line notes across {region}. What question brings you here, {pLad}?',
    'Curiosity is a lamp in dark times, {player}. Ask of the provinces, mythical beasts, runes, or the old crown.',
    'A traveler who asks questions survives twice as long as one who only swings a blade. Speak freely.',
  ],
  elder: [
    'Well met in {town}, {player}. On Day {day}, {faction} needs steady hands and sharp eyes alike. How may I counsel you, {pLad}?',
    'Caravans, granaries, and palisades — the ledger never truly closes. What matter brings you before the elder?',
    'Walk freely within our gates, {player}. Would you hear of {town}’s needs, distant provinces, or tasks waiting to be done?',
  ],
  guard: [
    'Eyes on the treeline, {player}. All quiet inside {town} for now — need directions, combat tips, or bounty work, {pShield}?',
    'Keep your blade clear of townsfolk and aimed at the fog, and we’ll get along fine. What do you need, {pLad}?',
    'Long shift on the watch, so a friendly word goes a fair way. What’s moving out beyond the walls?',
  ],
  merchant: [
    'Coin clinks sweeter than steel clashing, eh {player}? My ledger is open — buying, selling, or hunting market rumors?',
    'Just tallied the {town} exchange rates. Between shortages and caravan routes, there’s silver to be made if you know where to look, {pLad}!',
    'Welcome, savvy traveler! A good backpack and sharper eyes are worth ten knights on the frontier. What interests you?',
  ],
  villager: [
    'Nice to see a fresh face walking {town}’s lanes! How are things holding up out past the gates, {pLad}?',
    'Another day upright and under a roof — can’t ask much more in {region}. Want to trade a word or two, {player}?',
    'Between chores, weather, and strange lights in the woods, there’s always plenty to talk about. What’s on your mind?',
  ],
};

const TAVERN_GREETINGS: string[] = [
  'Hah! Grab a stool beside me, {player} — first toast tonight is to everyone still breathing in {town}!',
  'Work can wait till dawn, {pLad}! Care to share a drink, swap rumors, or try your luck at a tavern riddle?',
  'Nothing beats the crackle of the taproom fire after a long shift. What brings you into the tavern tonight, {player}?',
  'Careful, the honey mead here sneaks up faster than a fog stalker! Sit a spell and tell me how the frontier treats you, {pLad}.',
  'Cheers, {player}! Even in a world of ash and wyverns, a warm flagon and good company still win the evening.',
  '{nEmoteLaugh} Look who escaped the {weather} right on time! Pull up a chair, {pPretty} {pLad}, before the stewpot scrapes bottom!',
  'Boots drying by the fender, fiddle tuning in the corner, and {player} walks in — finest evening all {season}!',
  'I promised myself just one small mug tonight, {pLad}... right up until you arrived with good company!',
  'To full granaries, dry roofs, and brave souls like you keeping the gate standing, {player}!',
  'Leave the heavy pack by the hearthstone, {pLad} — tonight calls for tall tales, warm cider, and easy laughs!',
];

const ROLE_CRAFT_TIPS: Record<string, string[]> = {
  blacksmith: [
    'With modular templates at the forge, mix your materials smartly: heavy iron or runesteel cores raise defense, while lighter leather straps keep weight down and speed nimble.',
    'If you ever haul back Mythril Ingots or Wyvern Scales, try slotting them into shoulder plates or blade cores — higher Forging skill turns even simple bars into masterwork steel.',
    'Never march into a Blood Moon without a Field Repair Kit. One cracked shield mid-siege costs ten times the iron it took to hammer it.',
    'Copper smelts quick, bronze bridges the gap, steel holds a cruel edge, and Fae-Tempered Mythril sings like a bell when quenched.',
  ],
  tavernkeeper: [
    'Folks come to the taproom around late afternoon through dusk to unwind — rain packs the benches fast, while a Blood Moon sends everyone straight behind locked doors.',
    'A proper supper keeps you swinging longer than raw berries ever will. Pair hearty stews with honey mead or ember-spiced ale before long journeys.',
    'If your limbs ache or frost chills your marrow, ask me about resting until dawn. A warm bed mends more than pride.',
  ],
  brewer: [
    'Good tavern ale needs kilned barley malt, dried hops cones, and a glazed ceramic crock in an oak brewing vat.',
    'Heard whispers of rare brews too: Fae Nectar Mead spun from fae crystals and honey, and Ember-Spiced Ale steeped with phoenix ash for fiery warmth!',
    'Store-bought casks travel well between provinces — northern holds like Frostwatch always pay handsomely for warming mead.',
  ],
  baker: [
    'Mill wheat or barley into fine flour before firing the bakery oven. With wild apples, churned butter, and honey, you can bake golden Apple Tarts!',
    'Savory Mushroom Pies and crusty barley loaves keep colonists smiling and fill your belly far longer on deep mine runs.',
    'Never neglect butter and honey — those two humble farm goods double the charm of almost any pastry.',
  ],
  beekeeper: [
    'Woven straw apiary skeps gather honeycomb steadily from Spring through Autumn. In deep winter the bees cluster tight to survive the cold.',
    'Press honeycomb for sealed honey jars and render the rest into clean beeswax candles — brighter and far less smoky than tallow.',
    'Plant chamomile and lavender near your hives if you want thriving fields and fragrant herbs for the apothecary.',
  ],
  doctor: [
    'Yarrow and willow-bark make reliable wound dressings, but against a Fen Basilisk you will want proper Basilisk Antivenom brewed at an apothecary bench.',
    'Mana gel and fae crystals distill into Aether Surge Draughts, while true Phoenix Ash yields the legendary Phoenix Elixir — worth its weight in silver.',
    'If the frost gale soaks your cloak, rub tallow warmth balm before hypothermia slows your sword arm.',
  ],
  butcher: [
    'Always dress whole stag, boar, or hog carcasses at an oak butcher block — you recover far more prime cuts, hide, and tallow that way.',
    'Fresh meat spoils fast on the road! Hang cuts on a smoke rack for ham and jerky, or pack them in a salting barrel with brine to last nearly a month.',
    'You can even smoke cheese wheels on the rack now — travels clean, smells glorious, and fills a hungry pack.',
  ],
  hunter: [
    'Use iron jaw snare traps along meadow edges for hares and fowl, and save your arrows for stags, boars, or circling sky beasts.',
    'Pluck feathers whenever you dress birds — or hunt Suncrest Griffins if you are bold enough to fletch bundles of high-grade arrows at the carpenter bench.',
    'Watch an enemy’s windup ring before loosing a shot. Side-step basilisk venom spit, then punish it while it lowers its hood.',
  ],
  fisherman: [
    'Toss worm bait on your hook before casting — widens the strike window cleanly when river pike or silver perch start fighting.',
    'Fresh fish cooks up sweet over a campfire, or salt it down in barrels before trekking to inland quarry towns where fish fetches a premium.',
    'Early dawn and soft rain bring the best bites. Just keep half an eye on the marsh bank in case a stalker listens in.',
  ],
  farmer: [
    'Every season shifts your harvest! Spring and Summer bless wheat, berries, and chamomile; hardy winter cabbage and garlic earn their keep when the chill hits.',
    'Irrigated trenches keep tilled soil moist so your crops mature steadily. Reap with a steel sickle to shake loose extra seeds.',
    'Keep livestock safely inside split-rail pens with proper paddock gates — cows for milk, sheep for fleece, hens for eggs, and hogs for prime cuts.',
  ],
  miller: [
    'Turning raw grain into stone-milled flour multiplies its culinary value right away. Ship hardtack lasts thirty days when you trek across provinces.',
    'Keep extra grain sacks beside your granary — settlements running short on flour pay sweet silver to any caravan or traveler who delivers it.',
    'Barley works twice as hard as wheat: bake crusty barley loaves, or kiln it into malt for the brewer’s vats.',
  ],
  carpenter: [
    'Build walls from whatever timber, brick, or stone suits your stronghold — the indoor rooms now keep the exact same wall masonry as the outside.',
    'Furniture isn’t just pretty! Cupboards, chests, and bookshelves actually store items inside them, so fit your cottage out properly.',
    'At the carpenter bench you can also fletch fresh bundles of Griffin-fletched arrows and Basilisk-tipped bolts if you bring the trophies.',
  ],
  tanner: [
    'Soak raw hides with pine resin in the tanning vat for cured leather, and cut leather straps right by hand when you need quick bindings for modular gear.',
    'Got Frost Wyvern scales? Cure them together with leather in the tanning vat to make Dragonscale Leather — tough enough to rival plate without the heavy clank.',
    'Woven cloth and wool from a loom bench make quiet gambesons for scouts and soft linings inside iron helms.',
  ],
  lumberjack: [
    'Look at the canopy before you swing: saplings fall quick for modest sticks, while ancient towering trees take patience and reward heavy timber loads.',
    'Always save pine resin you tap from conifers — tanners need it for curing hide, and scouts burn it in pitch torches.',
    'Ironwood logs from deeper woods make remarkably sturdy shield faces and weapon hafts at the modular forge.',
  ],
  miner: [
    'Copper and iron start the climb, coal keeps the smelter blazing, and deep veins hide silver ore and humming runestone shards.',
    'Bring spare torches and a sharp weapon when descending into mine vaults — Cavern Bats, Tunnel Crawlers, and Ossuary Colossi guard the richest chambers.',
    'Granite blocks and split slate turn a wooden camp into a true stone bastion that laughs at night raids.',
  ],
  stablemaster: [
    'A strong mount shaves hours off long supply runs between provinces, and cobblestone paths boost your travel speed even further.',
    'Build timber bridges across narrow streams so you never lose momentum dismounting in chilly water.',
    'Every village paddock keeps its stock penned safe at dusk — give the mares wide berth when a Blood Moon turns the sky red.',
  ],
  scholar: [
    'Ley lines pulse beneath Aurelion’s sanctuaries and waystone gates — that is why blue mana motes drift through the twilight air.',
    'Check your Bestiary often! Slaying unfamiliar creatures fills out their weaknesses, habitats, and prized alchemy or forging drops.',
    'Apprenticeship recipes can be learned directly from village masters or studied from trade codices sold by smiths, bakers, brewers, and doctors.',
  ],
  elder: [
    'Check a town’s shortages before you haul goods in — selling scarce items yields top copper and helps the whole settlement prosper.',
    'Use courier ravens and carrier pigeons from the coop to speak with distant elders and coordinate guild supply wagons across the realm.',
    'When you claim land with a Stronghold Banner and recruit colonists, assign balanced roles: a vanguard to hold gates, rangers on the line, and farmers to feed them.',
  ],
  guard: [
    'Time your shield block just before a strike lands to blunt heavy damage, and watch colored telegraph rings around mythical beasts.',
    'Battleaxes cleave right through thick armor on Bone Golems, Crypt Knights, and Frost Wyverns — spears and bows control fast divers like Griffins.',
    'Light brazier torches along your outer walls! Darkness hides fog stalkers until they are practically chewing your cloak.',
  ],
  merchant: [
    'The secret to a fat coin purse is simple: buy Surplus goods cheap in one town, ride to a town marked Shortage, and watch the treasury pay out.',
    'Upgrade your backpack as soon as your standing allows — hauling double the ore or smoked ham turns every single road trip into pure profit.',
    'Unwanted forged weapons or armor can either be sold at a fair appraisal — blacksmiths pay best! — or salvaged back into core materials.',
  ],
  patron: [
    'My pact binds your breath to the Hearth. Should dark steel fell you, the ember pulls you back — though courage is still yours to forge.',
    'Explore beyond the Heartlands through the stone waystone gates. Each province hides rare herbs, fierce mythical guardians, and forgotten relics.',
    'Share warmth with mortals. A single hero wins a skirmish, but a fed, walled stronghold survives the winter and the Blood Moon alike.',
  ],
  coven: [
    'The Ashen Coven does not fear the grave — we harness its patience. Bring bone shards, night-moss, and runestones if you wish our favor.',
    'Pledge allegiance to us and our risen sentries will pass you unharmed... though expect chillier glares from Hearthwarden watchtowers.',
    'Death magic and fae crystal may seem opposites, yet both drink from the same cracked well beneath Aurelion.',
  ],
  villager: [
    'Even bare-handed on the trail you can mix berries and wild apples into quick Trail Mix, cut leather straps, or pitch a campfire before dark.',
    'Every building in {town} has its own back rooms and storage shelves — talk to the shopkeepers inside to learn trade recipes!',
    'Don’t forget to stop by the tavern around dusk. Half the village gathers there to laugh, trade gossip, and share warm ale.',
  ],
};

// ============================================================================
// RACE FLAVOR LINES (human, elf, dwarf, ashborn)
// ============================================================================
const RACE_NOTES: Record<RaceId, string[]> = {
  human: [
    'Folks say we humans burn quick compared to elves, so I figure we’d better build walls and bake pies worth remembering.',
    'We may lack dwarven granite bones or ashborn flame, yet stubborn grit has carried human villages through five dark winters.',
  ],
  elf: [
    'My elven ears still hear the old ley-songs whispering under the roots — wilder now since the ember pact stirred the skies.',
    'Even after decades watching forests shift, the speed at which you newcomers adapt to {region} genuinely surprises me.',
  ],
  dwarf: [
    'Dwarven eye spots bad mortar from forty paces! Give me true stone walls, a roaring smelter, and stout ale after the shift.',
    'My kin in Kraghammer Hold swear the deepest veins hum louder before a Blood Moon — never ignored a mountain’s warning yet.',
  ],
  ashborn: [
    'Ashborn blood runs warm even when frost gales rattle the shutters — folks here stare at first, then thank us when the braziers hold.',
    'We carry a spark of the volcanic marches inside our chest. Maybe that is why your reborn ember feels oddly familiar, {player}.',
  ],
  goblin: [
    'Heheh! Human folk call us pests, {player}, yet we build snug warrens out of half a timber and two shiny rivets!',
    'In Grotfang Warren nobody judges your ears or nose — bring meat, coin, or copper scrap and you eat by the big fire.',
  ],
  orc: [
    'Strength speaks cleaner than parchment! Our tusks scared the Demon King’s envoys right back across the volcanic ridge.',
    'Free orcs bow to no throne, human or demonic. Swing true and drink deep, {player}!',
  ],
  slime: [
    '*blub-blub* Living mana feels strange at first, does it not? Still, nobody beats a slime when it comes to shrugging off cold rain!',
    'Elder Bloop says a clever slime can outlive ten mortal kings if it stays curious and avoids fireballs.',
  ],
  kobold: [
    'Yip! Shiny vein, sturdy beam, clever snare — kobolds keep every warren supplied while the big folk boast!',
    'You have good eyes for rock and brass, {player}. Dragon blood runs faint in us, sure, yet the spark still bites.',
  ],
  skeleton: [
    'No lungs to catch chill, no stomach to grumble — though I do miss the smell of fresh rye bread on a winter morning.',
    'Not every risen bone dances on a necromancer’s string, {player}. Some of us chose our own road.',
  ],
  wolf: [
    'The wild pack respects quiet paws and a sharp nose. Stay downwind of the blight-beasts and the woods will feed you.',
  ],
  bear: [
    'Thick fur laughs at Frostfang gales. Few bandits dare argue with an awakened bear on a narrow path.',
  ],
  deer: [
    'Meadow grass, clear river water, and legs swifter than any warhorse — the Verdant Circle speaks fondly of awakened stags.',
  ],
  crow: [
    'Ravens see every ambush before a town watchman finishes yawning. Keep your wings dry and your talons keen!',
  ],
};

// ============================================================================
// SPECIFIC MYTHICAL & MONSTER LORE LOOKUP
// ============================================================================
const SPECIFIC_CREATURE_LORE: Array<{ pattern: RegExp; key: string; lines: string[] }> = [
  {
    key: 'phoenix',
    pattern: /\b(phoenix|firebird|ashen phoenix|phoenix ash)\b/i,
    lines: [
      'The Ashen Phoenix! A mythic boss soaring over the Ashen Marches and Blood Moon skies. Dodge through its blazing fireballs — below half health it looses a triple fan volley! Its Phoenix Ash brews the rarest elixir in the realm.',
      'Only seasoned hunters dare challenge the Ashen Phoenix. Bring frost steel, plenty of salves, and room to dodge; one pinch of its ash tempers legendary blades and Ember-Spiced Ale alike.',
    ],
  },
  {
    key: 'wyvern',
    pattern: /\b(wyvern|frost wyvern|dragon|dragonscale|wyvern scale)\b/i,
    lines: [
      'Frostfang Wyverns glide clean over fences across the northern snow peaks, spitting piercing shards of glacial frost. Heavy battleaxes crack their scales best — and those scales tan into Dragonscale Leather or simmer into warming Wyvern Broth!',
      'Saw a Frostfang Wyvern shadow sweep past the crags once — froze my water skin solid just watching! Bring fire magic or a keen axe if you hunt one.',
    ],
  },
  {
    key: 'griffin',
    pattern: /\b(griffin|gryphon|sun griffin|griffin feather)\b/i,
    lines: [
      'Suncrest Griffins nest along the limestone ridges of Suncrest Highlands. Half-eagle, half-lion, and fast as a hawk — parry their diving charge with a shield or pepper them with arrows. Carpenters prize their golden feathers for fletching!',
      'Proud, fierce creatures, those Suncrest Griffins. They swoop straight over walls if provoked, yet a single griffin plume balances four arrow shafts true as a plumb line.',
    ],
  },
  {
    key: 'basilisk',
    pattern: /\b(basilisk|serpent|fen basilisk|basilisk fang)\b/i,
    lines: [
      'Watch the emerald hood on a Fen Basilisk down in Thornmire Fen! When it flares, side-step fast before its venom bolt hits. Harvest its fangs for Basilisk Antivenom or venomous crossbow bolts.',
      'Marsh boatmen steer wide of quiet lotus channels for fear of Fen Basilisks. Long spears and bowfire keep you clear of those dripping fangs.',
    ],
  },
  {
    key: 'dryad',
    pattern: /\b(dryad|sylvan dryad|fae|fae crystal|spirit)\b/i,
    lines: [
      'Sylvan Dryads haunt deep Gloomwood groves and Thornmire border woods, crowned in mossy antlers. They hurl emerald fae-bolts from afar — woodcutter axes and fire sear their bark mantle. They drop radiant Fae Crystals!',
      'Not evil like the risen dead, just fiercely protective of ancient magic-soaked timber. Smelt their Fae Crystals with silver or iron to forge Mythril Ingots.',
    ],
  },
  {
    key: 'slime',
    pattern: /\b(slime|mana slime|mana gel|jelly|blob)\b/i,
    lines: [
      'Azure Mana Slimes bubble up near ley springs in the Heartlands and Suncrest meadows. Watch their elastic slam, smash their golden core, and scoop up the Mana Gel — turns into sweet Mana Slime Jelly over a campfire or Aether Surge Draughts!',
      'Almost cute until one bounces into your shins at full tilt! Still, young adventurers love hunting Azure Mana Slimes for arcane powder and gleaming blue gel.',
    ],
  },
  {
    key: 'golem',
    pattern: /\b(golem|ossuary|colossus)\b/i,
    lines: [
      'The Ossuary Colossus is a towering furnace of fused skulls and granite deep inside mine vaults. Slow swings, terrible smash — cleave its plating with a battleaxe and never stand still when its ribcage glows!',
    ],
  },
  {
    key: 'necromancer',
    pattern: /\b(necromancer|wraith|plague knight|crypt knight)\b/i,
    lines: [
      'Necromancers and Crypt Knights lead the darkest night raids. Cut down the caster first before they summon fresh thralls, and meet heavy knights with fire, silver, or axe cleaves.',
    ],
  },
  {
    key: 'spider_bandit',
    pattern: /\b(spider|ash spider|bandit|cutthroat|raider|bat)\b/i,
    lines: [
      'Bandit cutthroats prowl old road bends and mine shafts looking for heavy purses, while Ash Spiders and Dire Bats ambush careless delvers in the dark. Keep a lantern burning and your guard up.',
    ],
  },
];

// ============================================================================
// SPECIFIC PROVINCE / REGION LOOKUP
// ============================================================================
const SPECIFIC_REGION_LORE: Array<{ pattern: RegExp; key: string; lines: string[] }> = [
  {
    key: 'heartlands',
    pattern: /\b(heartlands|oakhaven|grimford|briarbrook|hearth sanctuary)\b/i,
    lines: [
      'The Ashen Heartlands are our cradle — Hearth Sanctuary at the center, Oakhaven Guildhall’s grand wharf, Grimford Crossing along the eastern toll road, and Briarbrook Mill’s fertile orchards to the south.',
      'Good land to learn your footing in the Heartlands. Four stone waystone gates branch outward from its borders when you are ready for harsher provinces.',
    ],
  },
  {
    key: 'frostfang',
    pattern: /\b(frostfang|frostwatch|kraghammer|skald|north gate|snow peak)\b/i,
    lines: [
      'North lies Frostfang Reach: glacial crags, Frostwatch Bastion’s shield wall, the dwarven smelters of Kraghammer Hold, and Skald’s Haven by the ice pier. Pack warmth balm, fur cloaks, and steel ready for Frostfang Wyverns!',
      'Iron and silver flow richly from Wyrmfrost Mine up north, though frost gales bite clean through careless travelers.',
    ],
  },
  {
    key: 'thornmire',
    pattern: /\b(thornmire|mirewatch|reedport|fen|bayou|swamp)\b/i,
    lines: [
      'Thornmire Fen sprawls south in mist and cypress roots — home to Mirewatch Abbey’s apothecaries and Reedport Landing’s thatch wharf. Rich in lotus petals and medicinal herbs, yet stalked by Fen Basilisks and Sylvan Dryads.',
      'Bring Basilisk Antivenom and waterproof boots before wading into Thornmire Fen. Duskwatch Coven also keeps quiet altars deep in the reeds.',
    ],
  },
  {
    key: 'suncrest',
    pattern: /\b(suncrest|highcrown|ambervale|sunpier|orchard|highland)\b/i,
    lines: [
      'Suncrest Highlands shine warm and golden to the east! Visit Highcrown Citadel’s limestone treasury, Ambervale’s cider presses and bakeries, and Sunpier Ferry for saffron trade — just watch the skies for territorial Suncrest Griffins.',
      'Brick masonry, autumn orchards, and rich goldvein quarries make Suncrest a merchant’s favorite run.',
    ],
  },
  {
    key: 'ashen_marches',
    pattern: /\b(ashen marches|cinderkeep|vespera|volcanic|obsidian|marches)\b/i,
    lines: [
      'The Ashen Marches to the west are basalt, embers, and peril. Cinderkeep Sanctuary holds the great runesteel foundry, Vespera Redoubt watches the ridge, and overhead wheels the dread Ashen Phoenix.',
      'Do not march into the western wastes in ragged cloth, {player}. Temper your armor, carry healing elixirs, and respect the Ashcoven Altar.',
    ],
  },
];

// ============================================================================
// GENERAL TOPIC POOLS (HIGH VARIETY — 5 TO 9 DISTINCT REPLIES EACH!)
// ============================================================================
const TOPIC_POOLS: Record<string, { mood: string; lines: string[]; followUp?: string[] }> = {
  greeting: {
    mood: 'Cordial',
    lines: [
      'Well met, {player}! Day {day} already — how are your boots holding up in this {weather}?',
      'Good to catch you in {town}, {player}. Stay a spell! Did anything chase you down the road today?',
      'Hail, traveler! The air smells of woodsmoke and old magic this {phase}. What brings you by?',
      'Ah, {player}! I was just taking a breather from my duties as {role}. How fares your journey?',
      'Greetings under the banners of {faction}! Always glad to share a warm word instead of a cold warning.',
      'Step closer to the lantern, {player}. You look sharper than the last time you passed through — what is the news?',
    ],
    followUp: [
      'If you ever need directions, local trade tips, or just a good tale to pass the {phase}, my ear is open.',
    ],
  },
  farewell: {
    mood: 'Warm',
    lines: [
      'Safe roads and bright lanterns, {player}. Come back in one piece!',
      'May the Hearth keep your shadow warm till we speak again. Watch the treeline after dusk!',
      'Off you go then — keep your pouch latched and your blade dry, {player}.',
      'Until next time! If you bring back a wild trophy or a fresh story, I’ll save you a seat.',
      'Walk steady out there in the {biome}. The gates of {town} stay open for friends.',
    ],
  },
  identity: {
    mood: 'Reflective',
    lines: [
      'I am {npc}, {role} here in {town}. Folk lean on {faction} to keep the hearths lit, and I do my part day by day.',
      'Names mean something when everyone depends on their neighbor. Call me {npcFirst} — I serve as {role} under {faction}.',
      'Born stubborn and trained hard! I’m {npc}, working as {role} in {town}. What about you, {player} — what did you do in the world before the ember brought you here?',
      'You’re looking at {npc}, proud {role} of {town}. Seen clear harvests, bitter frost gales, and more strange skies than I care to count.',
    ],
    followUp: [
      'I’ve walked these streets since the old palisade was raised. Folks trust me to keep my tools clean and my word kept — that is wealth enough for one life.',
      'Funny thing is, I once dreamed of sailing past Sunpier Ferry, yet {town} always pulls me home before winter.',
    ],
  },
  rumors: {
    mood: 'Intrigued',
    lines: [
      'Keep this quiet, {player}: a woodcutter swore he saw an Azure Mana Slime swallow a whole brass lantern near the ley spring — bounced off glowing like a festival moon!',
      'Caravan drivers from Frostwatch say a Frostfang Wyvern knocked the chimney clean off a watchtower two nights past. Silver prices are climbing again because of it.',
      'Heard at the taproom that smiting a Fae Crystal into hot iron yields Mythril — half the weight of plain steel and twice the luster. No smith here turns that ore away!',
      'Fishermen down toward Thornmire whisper about golden eyes gliding beneath the lotus pads. If you hear hissing in the reeds, that’s no ordinary frog — it’s a Fen Basilisk.',
      'A peddler swore that right before you woke at the shrine, Aurelion’s ember burned bright enough to turn night into amber across all five provinces.',
      'Word from Ambervale is the bakers finally perfected honey-glazed Apple Tarts — guild wagons can barely roll out the gate before the guards buy half the tray!',
      'Scouts spotted strange footprints circling the old mine head on Day {day}. Either bandit cutthroats moved in, or something older woke beneath the granite.',
      'They say the Ashen Phoenix drops feathers that never fully cool until submerged in Frostfang snow. Ever plan to test that tale yourself, {player}?',
      'A traveling scholar insists every waystone gate aligns with an ancient crown star-map. Maybe they weren’t built just to cross provinces, eh?',
    ],
    followUp: [
      'Wait, there’s a second half to that rumor — the witness dropped his hat running home and swore the tavern owed him a free ale for the fright. Take it with a pinch of salt, though strange things keep coming true around here!',
      'Most tavern gossip is half truth and half honey mead, {player}, yet half-truths have saved more scouts than royal maps.',
    ],
  },
  town_local: {
    mood: 'Thoughtful',
    lines: [
      '{town} stands proud under {faction}. Right now our ledgers are tight on {shortage}, while storehouses have spare {surplus} to move.',
      'Good neighbors make {town} worth defending. Visit the shopkeepers inside their buildings for specialty wares, and drop by the tavern around dusk when folks gather to unwind.',
      'Notice how every building here keeps the same honest stone, brick, or timber inside as out? Our masons and carpenters take pride in real craft.',
      'Between the elder’s courier coop, the livestock pens, and the market stalls, {town} keeps humming even when the {weather} rolls in. What do you make of our village so far, {player}?',
      'If you’re running low on silver, haul {shortage} into {town} — local buyers pay extra whenever supplies dip.',
    ],
    followUp: [
      'Every lane here was laid to fit the land rather than some stiff royal blueprint. Even the sheep know their own paddock gate before sunset!',
    ],
  },
  regions_travel: {
    mood: 'Watchful',
    lines: [
      'Five bounded provinces make up our realm: the Ashen Heartlands here at the heart, Frostfang Reach to the north, Thornmire Fen to the south, Suncrest Highlands east, and the scorching Ashen Marches west.',
      'To cross into another province, follow the roads to a glowing stone Waystone Gate. Each border region brings its own climate, masonry, herbs, and mythical guardians!',
      'Before leaving {region}, check your map, pack preserved food like hardtack or smoked ham, and bring warmth balm if you are riding north toward Frostfang.',
      'Thirteen distinct settlements dot the five provinces — each laid out differently with its own specialties and trade shortages. Which province catches your eye, {player}?',
      'If you want gentle orchards and rich limestone citadels, ride east to Suncrest Highlands. Want rare herbs and danger in the mist? Head south to Thornmire Fen.',
    ],
    followUp: [
      'Don’t forget: a good mount and cobbled roads turn a perilous two-day trek between gates into a brisk morning gallop.',
    ],
  },
  mythical: {
    mood: 'Awed',
    lines: [
      'Six true mythical beasts now roam the wilds of Aurelion: Azure Mana Slimes, Sylvan Dryads, Fen Basilisks, Suncrest Griffins, Frostfang Wyverns, and the dread Ashen Phoenix.',
      'Unlike the hollow undead raised by dark rites, mythical creatures are born straight from the land’s overflowing ley-magic — dangerous, wondrous, and prized for rare crafting trophies.',
      'Rule of thumb for mythical hunts: watch the colored telegraph ring before an elemental blast, pack the right counter-remedy, and log every sighting in your Bestiary!',
      'Sky-borne beasts like Griffins, Wyverns, and the Ashen Phoenix glide straight across palisades and fences, so never assume a low wall keeps you safe.',
      'Every mythical drop has a true craft purpose — Mana Gel, Fae Crystals, Basilisk Fangs, Griffin Feathers, Wyvern Scales, and Phoenix Ash all unlock masterwork gear or potent elixirs. Which beast do you want to ask about?',
    ],
    followUp: [
      'Name a specific creature — like phoenix, wyvern, griffin, basilisk, dryad, or mana slime — and I’ll share what hunters whisper about its weakness!',
    ],
  },
  undead_combat: {
    mood: 'Resolved',
    lines: [
      'The risen dead test every mistake. Shambling corpses crowd you in tight lanes, bone archers punish standing still, and fog stalkers love hitting an unlit flank.',
      'Carry a shield or keep stamina handy to dodge — a clean timed block breaks an attacker’s momentum and lets your counter strike bite deep.',
      'Match weapon to foe, {player}! Battleaxes cleave heavy plating on Crypt Knights and Bone Golems; bows and crossbows drop fleeing necromancers before they raise fresh thralls.',
      'You’ve already notched {kills} foes on your tally — keep watching enemy attack winds and carry both bandages and a repair kit before entering any crypt.',
      'Never fight inside your blind spot at night. Drop a brazier torch or equip a wrought-iron lantern so nothing slips out of the mist unseen.',
    ],
    followUp: [
      'One last trick from old militia captains: kite slow brutes around corners to split fast hounds from heavy knights, then pick them off one at a time.',
    ],
  },
  isekai_origin: {
    mood: 'Solemn',
    lines: [
      'So the rumors are true — you are the soul pulled from another world on a flash of iron headlights and golden flame! Aurelion rarely opens the ember pact without grave reason.',
      'Hard to picture your old world... carriages without horses, towers of glass, roads bright as noon at midnight. Do you miss it, {player}, or does this frontier feel like home yet?',
      'The Patron of Embers doesn’t explain everything at once. Some say the veil thinned because the ancient ley lines needed a fresh hand unburdened by old grudges.',
      'Folks born in {region} see the glowing awakening shrine as a blessing — whenever an ember-touched soul arrives, broken towns find the nerve to rebuild.',
      'A strange second life you’ve been handed: no quiet desk, only steel, timber, honey mead, and dragons on the horizon! What surprised you most when you woke up here?',
    ],
    followUp: [
      'Whatever carried you out of your first life, {player}, the deeds you carve into this one belong wholly to you.',
    ],
  },
  factions: {
    mood: 'Serious',
    lines: [
      'Three great powers balance the realm: the Hearthwardens who guard villages and hearths, the Merchants’ Guild who rule caravans and trade ledgers, and the secretive Ashen Coven of the western keeps.',
      'With {faction}, your standing is currently {standing} ({player}, remember quests and thoughtful gifts raise your name here and unlock fair trade discounts!).',
      'The Merchants’ Guild links settlements together with one stout caravan wagon per town. Earn their respect if you want bigger backpacks and sharp coin deals.',
      'The Hearthwardens care most for fortified walls, lit braziers, and defended villagers. Honest labor wins their trust quicker than lofty speeches.',
      'Some bold souls actually pledge allegiance to the Ashen Coven so risen sentries leave them in peace — though righteous townsfolk rarely cheer that choice.',
    ],
    followUp: [
      'Check the Factions page in your journal anytime to review your standing and see where each banner holds sway.',
    ],
  },
  crafting_forge: {
    mood: 'Enthusiastic',
    lines: [
      'Bare-handed you can assemble honest fieldcraft — campfires, starter benches, rush floor mats, leather straps, and quick trail mix. Real masterpieces wait at proper village or stronghold workstations!',
      'Try the modular forge template system: pick a weapon, shield, or armor pattern, then drop specific materials into each slot — like iron for a breastplate core, bronze or wyvern scale for shoulders, and leather straps to bind it.',
      'Your armor class (cloth, leather, heavy, or plate) shifts naturally based on the weight and density of the materials you slot in — plus your Forging skill boosts quality all the way to Masterwork!',
      'If you refine Fae Crystals into Mythril Ingots at the smelter, or cure Wyvern Scales into Dragonscale Leather at the tanning vat, you can forge gear worthy of an elder ballad.',
      'Unwanted crafted gear never goes to waste — salvage it for part of its metal and straps back, or sell it to a blacksmith for strong appraisal coin.',
    ],
    followUp: [
      'Don’t forget apprenticeships! Many village craftsmen can teach you hidden recipes directly, or sell codices and guild blueprints once your reputation rises.',
    ],
  },
  cooking_brew: {
    mood: 'Cheerful',
    lines: [
      'A warrior marches on their stomach, {player}! Mix berries and wild apples by hand into Trail Mix, simmer Mana Slime Jelly or Wyvern Broth over the campfire, or bake Apple Tarts and Mushroom Pies in a brick oven.',
      'Nothing beats a hot bowl of Shepherd’s Stew when rain drums on the roof — mutton, winter cabbage, and barley grain fill you right to the brim.',
      'Preserve extras before they spoil! Smoking hams, jerky, and cheese wheels on a rack — or brining rations in a salting barrel — lets provisions last weeks.',
      'In a brewing vat you can ferment humble barley into Tavern Ale, sweet honey into Golden Mead, or steep rare Fae Crystals and Phoenix Ash into legendary mythical drinks!',
      'What’s your favorite meal on the road — a warm meat pie, sweet berry jam, or a cold flagon of orchard cider?',
    ],
    followUp: [
      'Tip from the kitchen: fresh high-quality ingredients give better cooked dishes, so watch that freshness percentage before tossing rations in the pot.',
    ],
  },
  farming_seasons: {
    mood: 'Content',
    lines: [
      'Seasons turn right across the calendar, and crops feel every shift! Spring and Summer swell your wheat, hops, and blossoms; Autumn begs for harvests; Winter rewards cellared cabbage, garlic, and smoked stocks.',
      'Every settlement keeps its cows, sheep, pigs, and hens tucked into fenced livestock pens, with mounts in the stables paddock.',
      'Use a hoe to till soil, dig irrigated trenches beside water, plant seeds suited to {season}, and reap ripe rows with a steel sickle for bonus seed drops.',
      'Honeybee apiaries hum hardest in warm seasons — plant chamomile nearby and you’ll stay swimming in honey jars and beeswax.',
    ],
    followUp: [
      'Even a small garden patch behind your cottage saves a small fortune in tavern rations over a long winter.',
    ],
  },
  fishing_hunting: {
    mood: 'Keen',
    lines: [
      'Rivers and shorelines hold mire trout, river pike, silver perch, and marsh carp — cast an ashwood rod with worm bait for the cleanest catch.',
      'In the woods, track stags, wild boars, and meadow hares. Bring whole carcasses back to a butcher block to dress prime cuts, hides, horns, and tallow.',
      'Snare traps save arrows on small game, while bows and crossbows drop wary deer before they bolt past the pines.',
      'Notice the arrow flights? True fletched shafts turn clean along all eight directions — lead fast targets slightly when shooting across open glades.',
    ],
    followUp: [
      'Smoke or salt what you don’t eat right away; raw fish and venison won’t wait long in warm weather.',
    ],
  },
  mining_logging: {
    mood: 'Sturdy',
    lines: [
      'Every quarry seam tells a story: granite and river clay near the banks, coal and copper up shallow ridges, iron deeper in, and gleaming silver or runestones down in the crags.',
      'Descend into dark mine vaults only with torches, rations, and room in your pack — rich veins hide beside cavern bats and grumpy golems.',
      'Trees grow from saplings up to ancient giants. Leave a few saplings standing if you like green views, and hoard pine resin for leather curing and torches!',
    ],
    followUp: [
      'Keep a spare pickaxe or repair kit on long mining runs — nothing worse than cracking your haft right in front of a silver vein.',
    ],
  },
  building_home: {
    mood: 'Proud',
    lines: [
      'You’ve raised {structures} structures across the realm so far! Place a Stronghold Banner to claim your home turf, enclose walls with a roof and door, and furnish the rooms inside.',
      'Pick your exterior wall material carefully — wood planks, fired brick, bastion stone, or sharpened palisade — because the inside rooms match those exact walls for proper masonry!',
      'Cupboards, chests, and bookshelves all work as real storage containers, so keep herbs in one, ores in another, and spare weapons neatly stowed.',
      'You can even put up a Property Deed Sign to rent or sell extra houses you build for steady frontier coin!',
    ],
    followUp: [
      'Don’t forget lighting indoors and out — brass candelabras inside and brazier torches outside turn a bleak outpost into a welcoming haven.',
    ],
  },
  weather_time: {
    mood: 'Observant',
    lines: [
      'Right now it is {phase} under {weather} skies in {region}. Read the clouds early and you’ll rarely be caught flat-footed.',
      'Clear daylight is prime for woodcutting, mining, and caravan runs. Dusk is your cue to light braziers — or duck into the tavern for a friendly mug.',
      'Rain slows sparks and hides stalkers’ footsteps, fog swallows sightlines, frost gales chew through body warmth, and a Blood Moon summons the fiercest night waves.',
      'Wait till deep snow blankets the lanes in winter — torches and campfires melt cozy rings right around your hearth!',
    ],
    followUp: [
      'Always pack tallow warmth balm or spiced mead before crossing exposed high ridges during a gale.',
    ],
  },
  tavern_social: {
    mood: 'Merry',
    lines: [
      'Raise your cup, {player}! To sturdy roofs, dull enemy blades, and mornings where nobody has to patch the palisade!',
      'Ah, the taproom at dusk is the true heart of {town}. Smiths argue with farmers, scouts double the size of every boar they shot, and even guards crack a smile!',
      'If the rain keeps tapping the shutters tonight, we’ll have the whole village singing “Three Copper for a Turnip” before curfew!',
      'Here’s a tavern rule worth remembering: never challenge a Kraghammer dwarf to a mead race unless you fancy sleeping beside the pigpen.',
      'Nothing knits a frontier together like shared bread and laughter. Would you rather hear a riddle, a quick joke, or a fireside rumor?',
    ],
    followUp: [
      'Another round for the table! Well... once I finish paying off last week’s honey cake tab.',
    ],
  },
  joke_story: {
    mood: 'Amused',
    lines: [
      'Alright, quick one: Why did the skeleton refuse to cross Grimford Bridge at night? He didn’t have the guts! {nEmoteLaugh} Tough crowd in the {biome}!',
      'True story — well, mostly true: an apprentice once tried to smelt honey with iron ore hoping to make a “sweet blade.” Ended up gluing his tongs to the anvil for three days and attracting every bee in {town}!',
      'What do you call a knight who forgets a lantern in a mine vault? A shiny surprise for a Cavern Bat!',
      'Once saw a bard try to charm an Azure Mana Slime with a lute ballad. The slime clapped along by bouncing flat onto his hat and sliding downhill with his tip jar!',
      'Why do tavernkeepers love adventurers from another world? Because nobody else walks in carrying twelve stag antlers, three buckets of clay, and asks for a single apple tart!',
      'Short fireside tale: Old King Aldric once built a tower with three doors and no windows so the fog couldn’t peek inside. Come winter he forgot which door faced the bakery and ate candle wax till spring!',
      'How do you spot a Kraghammer dwarf in total pitch-black mist? Whisper "that oak beam looks sturdier than granite" and follow the furious stomping!',
      'Heard a green mercenary boast he scared off a Frostfang Wyvern with one glare. Turned out he glared at a barn owl sitting on a fencepost during heavy fog, {pLad}!',
      'What did the Fen Basilisk say when a knight in polished silver walked past? "Ooh, lovely — dinner comes on a mirror!"',
      'Fireside yarn: two rival bakers once tried proving whose loaf held freshest longest. Three winters later a bridge guard dropped one on a goblin’s toe and demanded the baker forge him a shield next!',
      'Why do elves never play hide-and-seek inside a pumpkin patch? Too busy complimenting the vine symmetry while everybody already spotted their boots!',
      'A merchant once sold a gullible bandit an "invisible warhorse" for forty silver. The bandit rode off slapping air until he tripped over a real mule that refused to share the stable!',
      'Ask a carpenter how long a porch takes: "Two days!" Ask the same carpenter after rain starts: "Well, Rome wasn’t pegged before supper, {pLad}!"',
      'What is an Ashen Phoenix’s favorite bedtime snack? Well-done toast — though honestly, everything near it turns into toast!',
      'True tavern legend: last harvest a goat wandered behind the bar, lapped half a spilled saucer of honey mead, and serenaded the square bell for an hour before napping inside a flour barrel!',
      'Why did the carrier pigeon outrank the courier raven in Grimford? Only bird polite enough not to drop walnuts on the Elder’s hat!',
    ],
    followUp: [
      'Glad that cracked a smile, {player}! Even on dark nights, laughter keeps the shadow out of your bones. Want a riddle next, {pLad}?',
      '{nEmoteLaugh} Wait — remind me next time about the dwarf who tried teaching a sheep to fetch iron ore!',
    ],
  },
  mounts_caravans: {
    mood: 'Practical',
    lines: [
      'Each settlement runs a stout Merchants’ Guild caravan wagon. Once its crates fill up, it rolls out along the trade road to deliver surplus stock and balance treasuries.',
      'Visit a bird coop or speak to a village elder to send courier ravens or carrier pigeons to distant towns — great for checking shortages or ordering supply runs without riding ten miles!',
      'Check the stablemaster if you want a swift mount. Riding turns hauling heavy ore and crossing provinces from a slog into a breeze, {pLad}.',
    ],
    followUp: [
      'Ravens carry bold frontier grit; pigeons fly tidy and gentle — either bird delivers your sealed scroll cleanly to the elder’s roost.',
    ],
  },
  magic_alchemy: {
    mood: 'Mystical',
    lines: [
      'Raw magic drifts thick through Aurelion’s ley lines. Gather glowcap mushrooms, lotus petals, night-moss, and mandrake root to brew powerful tonics at the apothecary bench.',
      'Mix Mana Gel with Fae Crystals and lotus petals for an Aether Surge Draught, or combine Phoenix Ash with sunleaf and honey for a restorative Phoenix Elixir.',
      'Even a practical fighter benefits from alchemy: Basilisk Antivenom saves lives in Thornmire Fen, and Willow-Bark Draught keeps your lungs steady in a siege.',
      'Runestones channel arcane power directly — scholars and apothecaries can bind Fae Crystals and Mana Gel into fresh runestones when quarry veins run dry.',
    ],
    followUp: [
      'Watch your mana reserve in long fights; keeping one Aether Vial on the quickbar turns hopeless ambushes around.',
    ],
  },
  personal_life: {
    mood: 'Warm',
    lines: [
      'Oh, you’re actually asking about me, {pLad}? Honestly, a quiet evening by the hearth with {favDish} and no wolves howling is all the heaven I ask for.',
      'When I’m off shift, I spend quiet hours {hobby} — keeps my hands calm and reminds me why we bother mending the walls.',
      'My biggest pet peeve? Honestly, {peeve}! Drives me halfway up the rafters. What tests your patience out there, {player}?',
      'People talk about gold and glory, {player}, yet the sound of neighbors laughing inside the tavern after dusk beats every crown ever hammered.',
      'My old mentor used to say, “Tend your boots, mend your fences, and never turn away a polite traveler.” Served me well so far. What keeps you going out here, {pLad}?',
      '{nEmoteThink} Between you and me, {player}, {secret} Funny how easy it feels sharing that with you.',
    ],
    followUp: [
      'Thank you for listening, {pLad} — folks usually only ask about prices or bounties. Feels good to simply talk like neighbors.',
      'Now turn that lantern around — tell me what you actually do to catch your breath between battles, {player}!',
    ],
  },
  hobbies_dreams: {
    mood: 'Warm',
    lines: [
      '{nEmoteThink} Off the clock? You’ll almost always catch me {hobby}. Gives a {nMan} something gentler to hold than cold worry, {pLad}.',
      'Small secret, {player}: {hobby} clears my head better than any apothecary tonic! Do you keep any quiet craft from your old world?',
      'One honest dream of mine is seeing a whole {season} pass where the watch bell only rings for weddings and feasts, while I sit on the porch {hobby}!',
      'Honestly, {peeve} can sour a morning fast — so after dusk I slip indoors, brush off my {nHair}, and wind down {hobby}.',
    ],
    followUp: [
      'If you ever have a rainy afternoon free in {town}, {player}, I’d gladly show you the knack of it!',
    ],
  },
  food_favorite: {
    mood: 'Delighted',
    lines: [
      'Oh, easy question, {pLad}! Hand me a plate of {favDish} after a hard shift and I will forgive any storm {region} throws at us!',
      '{nEmoteLaugh} Don’t get my stomach rumbling mid-shift, {player}! Nothing beats {favDish} beside a roaring hearth.',
      'You want the secret to winning over half of {town}? Good humor and {favDish}! What comfort meal did you crave back in your old world, {pLad}?',
    ],
    followUp: [
      'Save a chair at supper if you ever cook some up — I’ll bring the stories and the salt!',
    ],
  },
  past_memory: {
    mood: 'Reflective',
    lines: [
      '{nEmoteThink} One memory I carry close whenever frost turns bitter: {memory}. Funny how one bright hour warms years of ash, isn’t it, {player}?',
      'If you want a real confession, {pLad} — {secret} Keep that tucked under your cloak, alright?',
      'Long before you stepped into {town}, I still recall {memory}. Taught me this realm is worth fighting for down to the last shingle.',
    ],
    followUp: [
      'Thank you for asking, {player}. Old memories rust if you never air them out in honest company.',
    ],
  },
  pet_animals: {
    mood: 'Fond',
    lines: [
      '{animalNote} Creatures notice kinder hearts faster than folk do, {pLad}.',
      'Our domestic beasts keep {town} alive — hens clucking, sheep bleating, hounds guarding the lane. {animalNote}',
      'Always keep your paddock gates latched before dusk, {player}. A frightened sheep wanders far, and {animalNote}',
    ],
    followUp: [
      'Did you keep a loyal hound or hearth-cat back in the world you came from, {pLad}?',
    ],
  },
  song_music: {
    mood: 'Merry',
    lines: [
      'Give me {musicTaste} any evening of the week, {player}! Makes tired shoulders forget the weight of a full pack.',
      '{nEmoteLaugh} Catch me humming when nobody’s near and it’s bound to be {musicTaste}. What tunes did folk sing in your old world, {pLad}?',
      'Music turns four bare timber walls into a hall worth defending. Nothing lifts my spirit faster than {musicTaste}!',
    ],
    followUp: [
      'Next rainy night at the taproom, you owe us a verse from beyond the veil, {player}!',
    ],
  },
  night_fears: {
    mood: 'Thoughtful',
    lines: [
      '{nEmoteThink} Honest answer, {pLad}? My quiet worry late at night is {nightFear}. Saying it aloud shrinks it down to size, though.',
      'Nobody brave is fearless, {player}. What keeps me checking the shutters after dark is {nightFear} — yet seeing you stride our lanes helps me sleep steadier.',
    ],
    followUp: [
      'Good thing dawn always comes back over the hills, eh {pLad}? Care for a lighter topic — a joke or riddle?',
    ],
  },
  ask_opinion: {
    mood: 'Curious',
    lines: [
      'Here’s a question right back at you, {player}: did folk in your former world look after their neighbors the way {town} does, or keep their doors shut tight?',
      'Curious what a seasoned {pBlade} like you thinks, {pLad} — does iron make a stronghold safe, or does the warmth inside its walls?',
      '{nEmoteThink} If the veil opened right behind you tomorrow, {player}, would you step home or stay with the friends you’ve made here?',
    ],
    followUp: [
      'Spoken like a true {pMan} of the Hearth, {player}. I like the way your mind turns.',
    ],
  },
  player_progress: {
    mood: 'Impressed',
    lines: [
      'Let’s tally your name as folk tell it, {pLad}: Level {level}, {kills} threats felled, {structures} structures raised, and {colonists} colonists gathered under your banner by Day {day}!',
      'Your reputation with {faction} sits at {standing}. Keep aiding settlements and clearing the roads and bards will be arguing over rhymes for “{player}”!',
      'For someone awakened fresh from another world only {day} days ago, walking in at Level {level} with {kills} victories proves what a formidable {pBlade} you are.',
      'With {structures} structures built and {colonists} souls counting on your hearth, you’re no mere drifter anymore, {player} — you’re shaping {region}.',
    ],
    followUp: [
      'Keep pushing your crafting and forging skills alongside combat levels — sharp steel multiplies raw courage, {pLad}.',
    ],
  },
  apology_standing: {
    mood: 'Measured',
    lines: [
      'Words are a start, {player}. Complete honest quests for {faction}, trade fairly in our towns, or leave a tribute gift for the storehouse — actions mend trust fast.',
      'No grudges last forever if a traveler pulls {pHis} weight. Help clear our outskirts or deliver needed supplies and folks here will soon warm to you, {pLad}.',
      'Takes spine for a {pMan} to own up to a misstep. Keep your actions straight and my door stays open.',
    ],
  },
  compliment_thanks: {
    mood: 'Pleased',
    lines: [
      '{nEmoteBlush} Hah, steady on — you’ll make me blush behind my work apron! Glad to be of help, {player}.',
      'Always welcome, {pLad}. Folk who remember courtesy survive the dark with their soul intact.',
      'Kind words weigh nothing in a pack and spend better than copper on a dreary {phase}. Thank you, {player}!',
      'Happy to oblige! Swing back through {town} anytime you need supplies or a good chat, {pGuy}.',
      'You’ve got gracious manners for a battle-worn {pBlade}, {player} — brightens the whole lane!',
    ],
  },
  insult_threat: {
    mood: 'Prickly',
    lines: [
      'Easy with that sharp tongue, {player}. There’s enough venom out in Thornmire without spilling it inside {town}.',
      'Speak like that to the watch captain and you’ll be counting cobbles outside the gate, {pLad}. Cool your temper before we talk further.',
      'Rough day in the fog, I’ll wager. Take a breath, have some water, and try asking like a neighbor instead.',
      'Save your steel and your bluster for the undead and the wyverns — neither of us gains from quarreling indoors.',
      'Don’t mistake my quiet apron for a soft spine, {player}. Mind your tone around my bench!',
    ],
  },
  advice_survival: {
    mood: 'Helpful',
    lines: [
      'Three golden rules for Day {day}, {pLad}: stay fed with cooked or preserved rations, keep warm when cold rain or frost gales blow, and be near torchlight before dusk turns to night.',
      'Start simple: craft a campfire and starter benches, mix berries and wild apples into Trail Mix, sell surplus goods where towns have a Shortage, and upgrade your backpack early.',
      'Don’t overlook village masters! Talk to smiths, bakers, brewers, carpenters, and doctors to unlock specialty recipes — and peek inside your Bestiary to learn monster weaknesses.',
      'When ready for a bigger challenge, gather modular materials and forge custom armor at the anvil before stepping through a province Waystone Gate.',
    ],
    followUp: [
      'Want specific advice on forging, farming, mythical beasts, or making coin? Just pick a question below or ask me straight!',
    ],
  },
  flirt_romance: {
    mood: 'Flattered',
    lines: [
      '{nEmoteBlush} Careful with eyes and words like that, {pPretty} {player} — folks down the lane are bound to notice us!',
      'Hah, leave it to a {pCharm} {pLad} like you to turn a normal {phase} into something my heart remembers all week.',
      'Between cold iron and fog outside, a warm word from you hits sweeter than honey cake, {player}.',
      'You’ve got charm to spare, {pLad}. Come closer by the hearth sometime when my shift ends.',
    ],
  },
  duel_challenge: {
    mood: 'Fierce',
    lines: [
      'Always itching to test steel, {pShield}! Open the Social Actions strip and press Challenge to Duel whenever you’re ready to step out.',
      'A proper medieval honor duel is settled foot-to-foot with live blades — first to yield salutes the winner, {pLad}!',
      'Careful what you ask for, {player} — honest frontier work builds shoulders faster than tavern boasts!',
    ],
  },
  family_children: {
    mood: 'Warm',
    lines: [
      'A real hearth needs laughter as much as stone walls, {player}. Once vows are spoken at home, raising young ones changes the whole village.',
      'Children grow fast across the seasons — from swaddled babes to bold youths learning craft beside the fire!',
      'Tending a family takes patience, sweet tarts, and tall stories before bedtime — worth every silver coin, {pLad}.',
      'Whether welcomed by birth or by adoption petition, every little soul raised safe under a roof is a victory over the ash.',
    ],
  },
  gossip_npc: {
    mood: 'Intrigued',
    lines: [
      'Folk in {town} talk plenty while hauling flour and ale! They remember kindness, slights, weddings, and fair duels alike.',
      'Word travels faster down the cobbles than a courier pigeon whenever two townsfolk share a mug or trade sharp words, {pLad}.',
    ],
  },
  generic: {
    mood: 'Watchful',
    lines: [
      'Interesting thought, {player}. Out here in {town} on Day {day}, folks mostly think about sturdy roofs, full larders, and what might creep out of the {biome} after sunset.',
      '{nEmoteThink} Can’t say I’ve heard it phrased quite like that, {pLad}! Still, between {weather} skies and mythical beasts stirring across {region}, little surprises me anymore.',
      'You speak like someone from beyond the veil, {player}! Ask me about local rumors, my favorite dishes, my craft as {role}, distant provinces, or even a riddle.',
      'Fair point, {pLad}. Tell me — are you passing through {town} on a trade run, hunting trophies for the forge, or looking to settle a stronghold nearby?',
      'That reminds me of a debate down at the taproom last night — nobody settled it, though everyone ordered a second mug of mead trying!',
      'I’ll chew on that while I’m {hobby} tonight. In the meantime, {town} could always use help with {shortage} if you’ve spare room in your pack.',
    ],
  },
};

const HOSTILE_LINES = {
  trade: [
    'Save your coin, outsider. {faction} does not open its storerooms to those it distrusts.',
    'Not a nail, loaf, or arrow for you until your standing with {faction} improves.',
    'Bring tribute to mend your name, or take your purse to another province.',
  ],
  recruit: [
    'Follow you into the dark? Not a chance while {faction} holds a grudge against your name.',
    'Earn back our trust first, {player}. I do not swear myself to a stranger in bad standing.',
  ],
  apology: [
    'Fine — at least you have the sense to ask. Offer tribute to {faction} or run honest contracts elsewhere until the elders soften.',
    'Apologies don’t patch bruised trust overnight, but a coin gift to the guild chest is a start.',
  ],
  insult: [
    'One more word like that and I call the gate guards. Move along!',
    'Bold bark for someone standing outside our favor. Walk away before you regret it.',
  ],
  general: [
    'Keep it brief, {player}. Your standing with {faction} is poor — offer tribute or mend your name before expecting warm talk.',
    'I have work to tend and little patience for someone marked hostile in our ledger. Speak quick or step outside.',
    'Watch your hands in {town}. Folk remember slights far longer than favors.',
  ],
};

// ============================================================================
// WEIGHTED INTENT CLASSIFIER (handles natural sentences, synonyms & questions)
// ============================================================================
interface IntentRule {
  intent: ChatIntentId;
  weight: number;
  patterns: RegExp[];
}

const INTENT_RULES: IntentRule[] = [
  {
    intent: 'quest',
    weight: 10,
    patterns: [/\b(quest|quests|task|tasks|bounty|bounties|contract|mission|errand|favor|assignment|need done|anything to do|help you out)\b/i],
  },
  {
    intent: 'trade',
    weight: 9,
    patterns: [/\b(trade|buy|sell|shop|store|wares|goods|special stock|supplies|merchant|price|prices|shortage|shortages|surplus|barter|discount|coin|money|make gold)\b/i],
  },
  {
    intent: 'recruit',
    weight: 10,
    patterns: [/\b(join me|join my|recruit|follow me|come with me|move to my|my stronghold|garrison|hire you|serve my)\b/i],
  },
  {
    intent: 'riddle',
    weight: 10,
    patterns: [/\b(riddle|riddles|puzzle|quiz|brain teaser|test my wit)\b/i],
  },
  {
    intent: 'joke_story',
    weight: 9,
    patterns: [/\b(joke|jokes|funny|laugh|story|stories|tale|tales|ballad|entertain|skillet|lavender|exploding|barrel)\b/i],
  },
  {
    intent: 'song_music',
    weight: 9,
    patterns: [/\b(music|song|songs|sing|singing|melody|lullaby|lullabies|fiddle|flute|harp|shanty|humming|tune|tunes)\b/i],
  },
  {
    intent: 'hobbies_dreams',
    weight: 9,
    patterns: [/\b(hobby|hobbies|pastime|unwind|spare time|off shift|chess|sketch|sketching|whittle|whittling|knit|socks|ribbons|tassels|carving|carvings|coin collection|candle-dipping|blue book|quirks|dream cottage|embroidery)\b/i],
  },
  {
    intent: 'food_favorite',
    weight: 9,
    patterns: [/\b(favorite food|favorite dish|favorite snack|favorite treat|comfort food|secret seasoning|wildest drink|honey treat|crave|best meal)\b/i],
  },
  {
    intent: 'past_memory',
    weight: 9,
    patterns: [/\b(memory|memories|treasured|fondest|unforgettable|proudest|secret|confession|backstory|what happened|disgraced|caravan days|old garrison|white stag|three blood moons|lost boy|rarest discovery|giant pumpkin|where you came from)\b/i],
  },
  {
    intent: 'pet_animals',
    weight: 9,
    patterns: [/\b(pet|pets|barnaby|owl|penny|cat|marmalade|rusty|dog|hounds|swallows|magpie|beavers|frogs|worgs|whisper.*bees|forest birds|wild boar|sill frogs|village animals|stray)\b/i],
  },
  {
    intent: 'night_fears',
    weight: 9,
    patterns: [/\b(fear|fears|scare|scares|afraid|terrified|nightmare|keeps you awake|worry at night)\b/i],
  },
  {
    intent: 'ask_opinion',
    weight: 8,
    patterns: [/\b(ask me|your opinion|what do you think of life|philosophy|question for me|turn the tables)\b/i],
  },
  {
    intent: 'mythical',
    weight: 9,
    patterns: [
      /\b(mythic|mythical|legendary beast|slime|mana slime|mana gel|dryad|sylvan|fae|fae crystal|basilisk|griffin|gryphon|wyvern|dragon|dragonscale|phoenix|firebird|phoenix ash)\b/i,
    ],
  },
  {
    intent: 'regions_travel',
    weight: 8,
    patterns: [
      /\b(region|regions|province|provinces|world map|atlas|travel|waystone|border gate|directions|where is|heartlands|oakhaven|grimford|briarbrook|frostfang|frostwatch|kraghammer|skald|thornmire|mirewatch|reedport|suncrest|highcrown|ambervale|sunpier|ashen marches|cinderkeep|vespera)\b/i,
    ],
  },
  {
    intent: 'isekai_origin',
    weight: 8,
    patterns: [
      /\b(isekai|other world|another world|old world|how did i get|why am i here|reborn|reincarnat|aurelion|ember god|ember pact|patron|truck|headlight|awakening|shrine|veil|died|my death)\b/i,
    ],
  },
  {
    intent: 'factions',
    weight: 8,
    patterns: [/\b(faction|factions|guild|hearthwarden|hearthwardens|coven|ashen order|ashen coven|allegiance|pledge|reputation|standing|banner|politics|king|crown)\b/i],
  },
  {
    intent: 'crafting_forge',
    weight: 8,
    patterns: [
      /\b(craft|crafting|recipe|recipes|forge|forging|anvil|smelt|smelter|modular|template|blueprint|mythril|runesteel|bronze|steel|breastplate|armor class|salvage|repair kit|codex|apprentice|rush mat|floor mat|leather strap)\b/i,
    ],
  },
  {
    intent: 'cooking_brew',
    weight: 8,
    patterns: [
      /\b(cook|cooking|food|eat|hungry|meal|bake|bakery|oven|bread|loaf|tart|apple tart|pie|mushroom pie|stew|shepherd|broth|jam|berry jam|jelly|cheese|trail mix|brew|brewing|ale|mead|cider|honey cake|sausage|pottage|ham|jerky|salt barrel|smoke rack|drink)\b/i,
    ],
  },
  {
    intent: 'farming_seasons',
    weight: 8,
    patterns: [
      /\b(farm|farming|crop|crops|seed|seeds|wheat|barley|hops|cabbage|garlic|flax|harvest|season|seasons|spring|summer|autumn|fall|winter|livestock|animal|animals|cow|sheep|pig|hog|chicken|hen|egg|milk|butter|wool|bee|bees|apiary|honey|hive|pen|paddock|sickle|hoe)\b/i,
    ],
  },
  {
    intent: 'fishing_hunting',
    weight: 8,
    patterns: [
      /\b(fish|fishing|angler|rod|bait|trout|pike|perch|carp|pier|wharf|hunt|hunting|hunter|track|deer|stag|boar|hare|wolf|pelt|carcass|antler|fang|snare|trap|butcher|feather|fletch)\b/i,
    ],
  },
  {
    intent: 'mining_logging',
    weight: 8,
    patterns: [
      /\b(mine|mining|miner|ore|iron|copper|silver|coal|stone|granite|slate|clay|quarry|cavern|cave|shaft|pickaxe|tree|trees|chop|wood|lumber|timber|pine|resin|ironwood|sapling|logging|axe)\b/i,
    ],
  },
  {
    intent: 'building_home',
    weight: 8,
    patterns: [
      /\b(build|building|wall|walls|house|home|cottage|interior|indoor|room|rooms|roof|door|floor|stairs|deed|rent|furniture|storage|cupboard|bookshelf|chest|table|bed|rug|palisade|brick|watchtower|bridge|cobble|fortif|barricade|stronghold)\b/i,
    ],
  },
  {
    intent: 'mounts_caravans',
    weight: 8,
    patterns: [/\b(mount|mounts|horse|steed|ride|riding|saddle|stable|caravan|caravans|wagon|raven|ravens|pigeon|pigeons|bird|coop|missive|messenger|courier|dispatch)\b/i],
  },
  {
    intent: 'magic_alchemy',
    weight: 8,
    patterns: [
      /\b(magic|magical|spell|spells|mana|arcana|arcane|alchemy|apothecary|potion|elixir|draught|aether|antivenom|salve|poultice|bandage|herb|herbs|yarrow|chamomile|lavender|poppy|sunleaf|mandrake|lotus|glowcap|runestone|ley line|heal|healing|wound|sick|doctor|chirurgeon)\b/i,
    ],
  },
  {
    intent: 'undead_combat',
    weight: 7,
    patterns: [
      /\b(undead|corpse|skeleton|bone archer|fog stalker|blight hound|crypt|crypt knight|plague knight|necromancer|wraith|golem|colossus|spider|bandit|raider|bat|monster|beast|enemy|danger|threat|combat|fight|battle|weapon|sword|spear|bow|arrow|crossbow|bolt|shield|parry|block|boss|raid|siege)\b/i,
    ],
  },
  {
    intent: 'rumors',
    weight: 8,
    patterns: [/\b(rumor|rumors|rumour|gossip|news|heard anything|whisper|secret|secrets|strange|weird|lately|happening|chatter)\b/i],
  },
  {
    intent: 'town_local',
    weight: 7,
    patterns: [/\b(this town|this village|your town|around here|local|locals|settlement|village|neighborhood|elder|inn|sleep|rest here|population|treasury)\b/i],
  },
  {
    intent: 'tavern_social',
    weight: 8,
    patterns: [/\b(tavern|taproom|pub|toast|cheers|have a drink|drink with|merry|party|unwind|relax|music|hang out|good time|curfew)\b/i],
  },
  {
    intent: 'weather_time',
    weight: 7,
    patterns: [/\b(weather|rain|raining|fog|foggy|mist|storm|frost|gale|blizzard|snow|blood moon|moon|sky|sun|cloud|cold|warmth|freeze|dawn|dusk|night|daytime|time of day)\b/i],
  },
  {
    intent: 'craft_work',
    weight: 8,
    patterns: [/\b(what do you do|your job|your work|your craft|your trade|your workshop|teach me|tips for your|mastery|specialty|daily routine|busy)\b/i],
  },
  {
    intent: 'identity',
    weight: 8,
    patterns: [/\b(who are you|your name|tell me about yourself|about you|your background|where are you from|what race|human|elf|dwarf|ashborn|your kin|your people)\b/i],
  },
  {
    intent: 'personal_life',
    weight: 7,
    patterns: [/\b(family|dream|dreams|fear|fears|afraid|scared|memory|favorite|favourite|hobby|hobbies|free time|off shift|tired|happy|sad|lonely|hope|love|friend|friends|like it here)\b/i],
  },
  {
    intent: 'player_progress',
    weight: 8,
    patterns: [/\b(about me|my deeds|my level|my progress|how am i doing|my fame|my reputation|what do people say about me|my kills|my stats|am i strong)\b/i],
  },
  {
    intent: 'apology_standing',
    weight: 8,
    patterns: [/\b(sorry|apologize|apology|forgive|make amends|improve standing|earn trust|tribute|truce|peace)\b/i],
  },
  {
    intent: 'advice_survival',
    weight: 6,
    patterns: [/\b(advice|tip|tips|guide|beginner|survive|survival|what should i do|where should i go|im lost|i'm lost|help me|how do i play|any suggestions)\b/i],
  },
  {
    intent: 'flirt_romance',
    weight: 9,
    patterns: [/\b(flirt|love you|adore you|romantic|romance|kiss|hug|embrace|marry|marriage|wedding|wife|husband|spouse|sweetheart|handsome|pretty|beautiful|gorgeous|court you|date me|go out with)\b/i],
  },
  {
    intent: 'duel_challenge',
    weight: 10,
    patterns: [/\b(duel|spar|sparring|challenge you|cross blades|settle this|honor fight|wager fight|fight me honorably)\b/i],
  },
  {
    intent: 'family_children',
    weight: 9,
    patterns: [/\b(child|children|kids|kid|baby|babies|son|daughter|our home|raise a family|having kids|orphan|adopt)\b/i],
  },
  {
    intent: 'gossip_npc',
    weight: 8,
    patterns: [/\b(gossip|neighbors|neighbours|villagers|other folk|townsfolk|who likes|anyone dating|who's fighting)\b/i],
  },
  {
    intent: 'insult_threat',
    weight: 9,
    patterns: [/\b(idiot|fool|stupid|shut up|ugly|coward|useless|boring|hate you|rob you|kill you|attack you|fight me|bastard|scum|loser)\b/i],
  },
  {
    intent: 'compliment_thanks',
    weight: 7,
    patterns: [/\b(thank|thanks|thank you|appreciate|grateful|cheers mate|you're kind|you are kind|well done|great work|awesome|nice place|respect|good friend|lovely)\b/i],
  },
  {
    intent: 'farewell',
    weight: 9,
    patterns: [/\b(bye|goodbye|farewell|see you|see ya|take care|must go|got to go|gotta go|leaving|later|goodnight|safe travels)\b/i],
  },
  {
    intent: 'greeting',
    weight: 5,
    patterns: [/\b(hello|hi|hey|hail|greetings|good morning|good afternoon|good evening|howdy|how are you|how's it going|how do you do|well met|yo|sup)\b/i],
  },
  {
    intent: 'followup_more',
    weight: 6,
    patterns: [/^(tell me more|more|go on|continue|keep going|really\??|why\??|how so\??|explain|elaborate|and then\??|what else\??|anything else\??|interesting)$/i],
  },
  {
    intent: 'followup_agree',
    weight: 5,
    patterns: [/^(yes|yeah|yep|aye|sure|okay|ok|of course|definitely|sounds good|i do|i have|indeed|gladly|please)[.!]?$/i],
  },
  {
    intent: 'followup_decline',
    weight: 5,
    patterns: [/^(no|nope|nah|nay|not really|nevermind|never mind|maybe later|not now|pass)[.!]?$/i],
  },
];

export function classifyChatIntent(message: string, lastTopic?: string): ChatIntentId {
  const clean = message.trim().toLowerCase();
  if (!clean) return 'greeting';

  // Active riddle answer check!
  if (lastTopic && lastTopic.startsWith('riddle:')) {
    const idx = Number(lastTopic.split(':')[1]);
    const riddle = RIDDLES[idx];
    if (riddle) {
      if (
        riddle.answerPattern.test(clean) ||
        /\b(give up|surrender|stumped|no clue|tell me the answer|what is it|is the answer|is it|could it be|that has to be)\b/i.test(clean) ||
        clean.split(/\s+/).length <= 4
      ) {
        // Don't hijack explicit farewells, quests, or trades
        if (!/\b(quest|trade|buy|sell|bye|goodbye|farewell|recruit|join)\b/i.test(clean)) {
          return 'riddle_answer';
        }
      }
    }
  }

  let bestIntent: ChatIntentId = 'generic';
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const pat of rule.patterns) {
      if (pat.test(clean)) {
        score += rule.weight;
      }
    }
    // Slight bonus if message explicitly starts with a matching action
    if (score > bestScore) {
      bestScore = score;
      bestIntent = rule.intent;
    }
  }

  return bestIntent;
}

// ============================================================================
// DYNAMIC QUESTION DECK BUILDER (HUGE VARIETY OF CLICKABLE QUESTIONS!)
// ============================================================================
const ROLE_SPECIFIC_QUESTIONS: Record<string, DialoguePromptOption[]> = {
  blacksmith: [
    { id: 'rq_smith_mod', label: 'Modular forging tips?', text: 'How should I combine materials in the modular forge?', category: 'craft', topicHint: 'crafting_forge' },
    { id: 'rq_smith_mythril', label: 'Tell me about Mythril', text: 'How do you forge Mythril and rare mythical alloys?', category: 'craft', topicHint: 'crafting_forge' },
  ],
  tavernkeeper: [
    { id: 'rq_tav_toast', label: 'Raise a toast!', text: 'Cheers! Let us raise a toast to the town!', category: 'personal', topicHint: 'tavern_social' },
    { id: 'rq_tav_gossip', label: 'Best taproom gossip?', text: 'What rumors have travelers spilled at the bar lately?', category: 'world', topicHint: 'rumors' },
  ],
  brewer: [
    { id: 'rq_brew_myth', label: 'Rare mythical brews?', text: 'What rare meads and spiced ales can I brew?', category: 'craft', topicHint: 'cooking_brew' },
    { id: 'rq_brew_hops', label: 'How do you brew ale?', text: 'Tell me your secrets for brewing good tavern ale.', category: 'craft', topicHint: 'craft_work' },
  ],
  baker: [
    { id: 'rq_bake_tart', label: 'Baking tarts & pies?', text: 'What ingredients make the best apple tarts and mushroom pies?', category: 'craft', topicHint: 'cooking_brew' },
  ],
  beekeeper: [
    { id: 'rq_bee_season', label: 'How do hives work?', text: 'How do your bees handle the changing seasons?', category: 'craft', topicHint: 'craft_work' },
  ],
  doctor: [
    { id: 'rq_doc_venom', label: 'Basilisk antivenom?', text: 'How do I brew remedies and basilisk antivenom?', category: 'craft', topicHint: 'magic_alchemy' },
    { id: 'rq_doc_phoenix', label: 'Phoenix elixir lore?', text: 'What can you tell me about the Phoenix Elixir?', category: 'craft', topicHint: 'craft_work' },
  ],
  butcher: [
    { id: 'rq_but_smoke', label: 'Preserving meat & cheese?', text: 'How do I keep meat and cheese from spoiling on trips?', category: 'craft', topicHint: 'craft_work' },
  ],
  hunter: [
    { id: 'rq_hunt_tracks', label: 'Fresh tracks nearby?', text: 'What wild game or mythical beasts have you tracked lately?', category: 'world', topicHint: 'mythical' },
    { id: 'rq_hunt_plume', label: 'Griffin feather arrows?', text: 'Are griffin feathers really worth hunting for arrows?', category: 'world', topicHint: 'mythical' },
  ],
  fisherman: [
    { id: 'rq_fish_bite', label: 'What is biting today?', text: 'Any fishing tips for catching pike and silver perch?', category: 'craft', topicHint: 'fishing_hunting' },
  ],
  farmer: [
    { id: 'rq_farm_season', label: 'Crops for this season?', text: 'What crops and livestock tips do you have for this season?', category: 'craft', topicHint: 'farming_seasons' },
  ],
  miller: [
    { id: 'rq_mill_grain', label: 'Best grain for travel?', text: 'Should I mill wheat into flour or barley for malt?', category: 'craft', topicHint: 'craft_work' },
  ],
  carpenter: [
    { id: 'rq_carp_walls', label: 'Building a proper home?', text: 'Tips on walls, indoor rooms, and storage furniture?', category: 'craft', topicHint: 'building_home' },
  ],
  tanner: [
    { id: 'rq_tan_scale', label: 'Dragonscale leather?', text: 'How do I cure Wyvern Scales into Dragonscale Leather?', category: 'craft', topicHint: 'craft_work' },
  ],
  lumberjack: [
    { id: 'rq_lum_wood', label: 'Finding ancient timber?', text: 'What advice do you have for chopping trees and pine resin?', category: 'craft', topicHint: 'mining_logging' },
  ],
  miner: [
    { id: 'rq_min_vein', label: 'Where are silver veins?', text: 'What ores and dangers should I expect down in the mines?', category: 'craft', topicHint: 'mining_logging' },
  ],
  stablemaster: [
    { id: 'rq_stab_roads', label: 'Road & mount advice?', text: 'How are the trade roads and bridges holding up for riding?', category: 'world', topicHint: 'mounts_caravans' },
  ],
  scholar: [
    { id: 'rq_sch_ley', label: 'Why do I see mana motes?', text: 'What is the magic drifting around shrines and gates?', category: 'world', topicHint: 'magic_alchemy' },
    { id: 'rq_sch_isekai', label: 'How did I arrive here?', text: 'What do old texts say about souls pulled from another world?', category: 'world', topicHint: 'isekai_origin' },
  ],
  elder: [
    { id: 'rq_eld_town', label: 'How is town faring?', text: 'Tell me about this town, its shortages, and our standing.', category: 'world', topicHint: 'town_local' },
    { id: 'rq_eld_caravan', label: 'Caravans & ravens?', text: 'How do the guild caravans and courier ravens work?', category: 'craft', topicHint: 'mounts_caravans' },
  ],
  guard: [
    { id: 'rq_grd_fight', label: 'Combat weaknesses?', text: 'What weapons work best against undead and armored beasts?', category: 'world', topicHint: 'undead_combat' },
  ],
  merchant: [
    { id: 'rq_mer_profit', label: 'Best way to earn coin?', text: 'How do shortages, surpluses, and caravans affect prices?', category: 'craft', topicHint: 'craft_work' },
  ],
  patron: [
    { id: 'rq_pat_pact', label: 'Why choose me?', text: 'Why did Aurelion pull my soul from another world?', category: 'world', topicHint: 'isekai_origin' },
    { id: 'rq_pat_phoenix', label: 'The Ashen Phoenix?', text: 'Tell me about the Ashen Phoenix born of your flame.', category: 'world', topicHint: 'mythical' },
  ],
  coven: [
    { id: 'rq_cov_oath', label: 'Why join the Coven?', text: 'What does the Ashen Coven offer those who pledge allegiance?', category: 'world', topicHint: 'factions' },
  ],
};

const WORLD_QUESTION_POOL: DialoguePromptOption[] = [
  { id: 'w_rumors', label: 'Any fresh rumors?', text: 'Heard any rumors or strange news lately?', category: 'world', topicHint: 'rumors' },
  { id: 'w_town', label: 'About this village', text: 'Tell me about this town and what folks need here.', category: 'world', topicHint: 'town_local' },
  { id: 'w_regions', label: 'The five provinces', text: 'Tell me about the five provinces and waystone gates.', category: 'world', topicHint: 'regions_travel' },
  { id: 'w_frostfang', label: 'Frostfang Reach?', text: 'What awaits north in Frostfang Reach?', category: 'world', topicHint: 'regions_travel' },
  { id: 'w_thornmire', label: 'Thornmire Fen?', text: 'What is waiting south in Thornmire Fen?', category: 'world', topicHint: 'regions_travel' },
  { id: 'w_suncrest', label: 'Suncrest Highlands?', text: 'Tell me about Suncrest Highlands to the east.', category: 'world', topicHint: 'regions_travel' },
  { id: 'w_marches', label: 'The Ashen Marches?', text: 'How dangerous are the Ashen Marches to the west?', category: 'world', topicHint: 'regions_travel' },
  { id: 'w_mythical', label: 'Mythical creatures', text: 'What mythical creatures roam these lands?', category: 'world', topicHint: 'mythical' },
  { id: 'w_phoenix', label: 'Ashen Phoenix?', text: 'Tell me about the Ashen Phoenix!', category: 'world', topicHint: 'mythical' },
  { id: 'w_wyvern', label: 'Frost Wyverns?', text: 'How do you survive a Frostfang Wyvern?', category: 'world', topicHint: 'mythical' },
  { id: 'w_griffin', label: 'Suncrest Griffins?', text: 'What do you know about Suncrest Griffins?', category: 'world', topicHint: 'mythical' },
  { id: 'w_basilisk', label: 'Fen Basilisks?', text: 'How dangerous is a Fen Basilisk?', category: 'world', topicHint: 'mythical' },
  { id: 'w_dryad', label: 'Sylvan Dryads?', text: 'Where do Sylvan Dryads appear?', category: 'world', topicHint: 'mythical' },
  { id: 'w_slime', label: 'Azure Mana Slimes?', text: 'What are Azure Mana Slimes good for?', category: 'world', topicHint: 'mythical' },
  { id: 'w_undead', label: 'Fighting the undead', text: 'What advice do you have for fighting undead and raids?', category: 'world', topicHint: 'undead_combat' },
  { id: 'w_factions', label: 'Realm factions', text: 'Tell me about the factions and my standing.', category: 'world', topicHint: 'factions' },
  { id: 'w_isekai', label: 'My arrival here', text: 'What do locals think of me coming from another world?', category: 'world', topicHint: 'isekai_origin' },
  { id: 'w_weather', label: 'Weather & night', text: 'How should I read the weather and night cycle?', category: 'world', topicHint: 'weather_time' },
];

const CRAFT_QUESTION_POOL: DialoguePromptOption[] = [
  { id: 'c_work', label: 'Your craft tips', text: 'Tell me about your work and any craft tips.', category: 'craft', topicHint: 'craft_work' },
  { id: 'c_forge', label: 'Modular forging', text: 'How does modular weapon and armor forging work?', category: 'craft', topicHint: 'crafting_forge' },
  { id: 'c_cook', label: 'Cooking & recipes', text: 'What new meals, tarts, or brews should I make?', category: 'craft', topicHint: 'cooking_brew' },
  { id: 'c_alchemy', label: 'Alchemy & elixirs', text: 'What potions and elixirs can be brewed with magic drops?', category: 'craft', topicHint: 'magic_alchemy' },
  { id: 'c_build', label: 'Building & rooms', text: 'Any tips for building a house, walls, and storage?', category: 'craft', topicHint: 'building_home' },
  { id: 'c_farm', label: 'Farming & seasons', text: 'How do seasons affect crops and livestock?', category: 'craft', topicHint: 'farming_seasons' },
  { id: 'c_fish', label: 'Fishing & hunting', text: 'Got any tips for fishing and hunting game?', category: 'craft', topicHint: 'fishing_hunting' },
  { id: 'c_mine', label: 'Mining & logging', text: 'Where should I look for rare ores and good timber?', category: 'craft', topicHint: 'mining_logging' },
  { id: 'c_caravan', label: 'Mounts & caravans', text: 'How do mounts, caravans, and messenger birds work?', category: 'craft', topicHint: 'mounts_caravans' },
  { id: 'c_survive', label: 'Survival advice', text: 'What should a traveler focus on to survive?', category: 'craft', topicHint: 'advice_survival' },
];

const PERSONAL_QUESTION_POOL: DialoguePromptOption[] = [
  { id: 'p_who', label: 'Who are you?', text: 'Who are you, and what is your story here?', category: 'personal', topicHint: 'identity' },
  { id: 'p_life', label: 'Life off shift?', text: 'What do you enjoy doing in your free time?', category: 'personal', topicHint: 'personal_life' },
  { id: 'p_hobby', label: 'Hobbies & dreams?', text: 'What hobbies help you unwind after work?', category: 'personal', topicHint: 'hobbies_dreams' },
  { id: 'p_food', label: 'Favorite food?', text: 'What is your favorite food or comfort meal?', category: 'personal', topicHint: 'food_favorite' },
  { id: 'p_memory', label: 'A treasured memory?', text: 'What is your fondest memory or little secret here?', category: 'personal', topicHint: 'past_memory' },
  { id: 'p_pets', label: 'Local animals & pets?', text: 'Do any pets or village animals keep you company?', category: 'personal', topicHint: 'pet_animals' },
  { id: 'p_music', label: 'Favorite music?', text: 'What kind of music or songs lift your spirits?', category: 'personal', topicHint: 'song_music' },
  { id: 'p_fears', label: 'What scares you?', text: 'What worries you most when the night grows quiet?', category: 'personal', topicHint: 'night_fears' },
  { id: 'p_opinion', label: 'Ask me a question!', text: 'Turn the tables — ask me a question for once!', category: 'personal', topicHint: 'ask_opinion' },
  { id: 'p_me', label: 'How am I doing?', text: 'What do folks around here say about my deeds so far?', category: 'personal', topicHint: 'player_progress' },
  { id: 'p_riddle', label: 'Ask me a riddle!', text: 'Test my wits — ask me a riddle!', category: 'personal', topicHint: 'riddle' },
  { id: 'p_joke', label: 'Tell a joke or tale', text: 'Tell me a funny story or tavern joke!', category: 'personal', topicHint: 'joke_story' },
  { id: 'p_tavern', label: 'Tavern life?', text: 'Do folks gather at the tavern for a good time?', category: 'personal', topicHint: 'tavern_social' },
  { id: 'p_thanks', label: 'Thank them warmly', text: 'Thank you for your time and kindness today!', category: 'personal', topicHint: 'compliment_thanks' },
  { id: 'p_bye', label: 'Bid farewell', text: 'Farewell for now — stay safe!', category: 'personal', topicHint: 'farewell' },
];

const FOLLOWUP_CONTEXT_QUESTIONS: Record<string, DialoguePromptOption[]> = {
  rumors: [
    { id: 'fu_rum_1', label: 'Another rumor?', text: 'Got any other strange rumors floating around?', category: 'suggested', topicHint: 'rumors' },
    { id: 'fu_rum_2', label: 'Tell me more', text: 'Tell me more about that.', category: 'suggested', topicHint: 'followup_more' },
  ],
  mythical: [
    { id: 'fu_my_phx', label: 'Ashen Phoenix?', text: 'Tell me about the Ashen Phoenix!', category: 'suggested', topicHint: 'mythical' },
    { id: 'fu_my_wyv', label: 'Frost Wyvern?', text: 'How do I fight a Frostfang Wyvern?', category: 'suggested', topicHint: 'mythical' },
    { id: 'fu_my_bas', label: 'Fen Basilisk?', text: 'How do I counter a Fen Basilisk?', category: 'suggested', topicHint: 'mythical' },
    { id: 'fu_my_grf', label: 'Suncrest Griffin?', text: 'Tell me about Suncrest Griffins.', category: 'suggested', topicHint: 'mythical' },
  ],
  regions_travel: [
    { id: 'fu_rg_fr', label: 'North: Frostfang', text: 'What is in Frostfang Reach?', category: 'suggested', topicHint: 'regions_travel' },
    { id: 'fu_rg_th', label: 'South: Thornmire', text: 'What awaits in Thornmire Fen?', category: 'suggested', topicHint: 'regions_travel' },
    { id: 'fu_rg_su', label: 'East: Suncrest', text: 'Tell me about Suncrest Highlands.', category: 'suggested', topicHint: 'regions_travel' },
    { id: 'fu_rg_as', label: 'West: Ashen Marches', text: 'What lies in the Ashen Marches?', category: 'suggested', topicHint: 'regions_travel' },
  ],
  isekai_origin: [
    { id: 'fu_is_1', label: 'Feels like home now', text: 'This world is harsh, yet it is starting to feel like home.', category: 'suggested', topicHint: 'personal_life' },
    { id: 'fu_is_2', label: 'I still miss home', text: 'I miss my old world sometimes, honestly.', category: 'suggested', topicHint: 'followup_more' },
  ],
  identity: [
    { id: 'fu_id_1', label: 'A treasured memory?', text: 'What is your fondest memory or secret from life here?', category: 'suggested', topicHint: 'past_memory' },
    { id: 'fu_id_2', label: 'Your hobbies?', text: 'What hobbies help you unwind off shift?', category: 'suggested', topicHint: 'hobbies_dreams' },
  ],
  hobbies_dreams: [
    { id: 'fu_hb_1', label: 'Favorite food?', text: 'What is your favorite food to eat after work?', category: 'suggested', topicHint: 'food_favorite' },
    { id: 'fu_hb_2', label: 'Favorite music?', text: 'What music or songs lift your spirits?', category: 'suggested', topicHint: 'song_music' },
  ],
  past_memory: [
    { id: 'fu_pm_1', label: 'Thank you for sharing', text: 'Thank you for trusting me with that story!', category: 'suggested', topicHint: 'compliment_thanks' },
    { id: 'fu_pm_2', label: 'What scares you?', text: 'What worries you most when the night turns quiet?', category: 'suggested', topicHint: 'night_fears' },
  ],
  food_favorite: [
    { id: 'fu_fd_1', label: 'Cooking tips?', text: 'What meals, tarts, or brews should I make?', category: 'suggested', topicHint: 'cooking_brew' },
    { id: 'fu_fd_2', label: 'Tell me more', text: 'Tell me more about that dish.', category: 'suggested', topicHint: 'followup_more' },
  ],
  pet_animals: [
    { id: 'fu_pt_1', label: 'Farming & livestock', text: 'How do seasons affect crops and livestock?', category: 'suggested', topicHint: 'farming_seasons' },
    { id: 'fu_pt_2', label: 'Share a smile', text: 'That is honestly lovely — thank you for telling me!', category: 'suggested', topicHint: 'compliment_thanks' },
  ],
  song_music: [
    { id: 'fu_sg_1', label: 'Tavern chorus!', text: 'Cheers! Let us raise a toast to music and warm hearths!', category: 'suggested', topicHint: 'tavern_social' },
    { id: 'fu_sg_2', label: 'Tell a funny tale', text: 'Tell me a funny tavern joke or story!', category: 'suggested', topicHint: 'joke_story' },
  ],
  night_fears: [
    { id: 'fu_nf_1', label: 'I have your back', text: 'Thank you for telling me — I will help keep this town safe!', category: 'suggested', topicHint: 'compliment_thanks' },
    { id: 'fu_nf_2', label: 'Lighten the mood', text: 'Tell me a funny story to chase away the gloom!', category: 'suggested', topicHint: 'joke_story' },
  ],
  ask_opinion: [
    { id: 'fu_op_1', label: 'Warmth wins out', text: 'I would stay — neighbors and warmth mean everything to me.', category: 'suggested', topicHint: 'compliment_thanks' },
    { id: 'fu_op_2', label: 'Tell me your side', text: 'Tell me more about what you think.', category: 'suggested', topicHint: 'followup_more' },
  ],
  flirt_romance: [
    { id: 'fu_fl_1', label: 'Flirt warmly again', text: 'You make my heart skip — truly the most charming soul in town!', category: 'suggested', topicHint: 'flirt_romance' },
    { id: 'fu_fl_2', label: 'Ask about dreams', text: 'What do you dream about when your workday finishes?', category: 'suggested', topicHint: 'hobbies_dreams' },
  ],
  tavern_social: [
    { id: 'fu_tv_1', label: 'Give me a riddle!', text: 'Ask me a riddle!', category: 'suggested', topicHint: 'riddle' },
    { id: 'fu_tv_2', label: 'Tell a tavern joke', text: 'Tell me a funny tavern joke or story!', category: 'suggested', topicHint: 'joke_story' },
    { id: 'fu_tv_3', label: 'Any gossip tonight?', text: 'Heard any rumors around the taproom?', category: 'suggested', topicHint: 'rumors' },
  ],
  joke_story: [
    { id: 'fu_jk_1', label: 'Another joke or tale!', text: 'Got another funny story or joke?', category: 'suggested', topicHint: 'joke_story' },
    { id: 'fu_jk_2', label: 'Try a riddle next', text: 'Try me with a riddle next!', category: 'suggested', topicHint: 'riddle' },
  ],
  crafting_forge: [
    { id: 'fu_cf_1', label: 'Alchemy & elixirs?', text: 'What mythical elixirs can be brewed?', category: 'suggested', topicHint: 'magic_alchemy' },
    { id: 'fu_cf_2', label: 'Tell me more', text: 'Tell me more about recipes and apprenticeships.', category: 'suggested', topicHint: 'followup_more' },
  ],
  cooking_brew: [
    { id: 'fu_ck_1', label: 'Your favorite dish?', text: 'What is your absolute favorite food to eat?', category: 'suggested', topicHint: 'food_favorite' },
    { id: 'fu_ck_2', label: 'Warm pie every time!', text: 'A warm pie and good mead every time!', category: 'suggested', topicHint: 'tavern_social' },
  ],
  town_local: [
    { id: 'fu_tn_1', label: 'Any task for me?', text: 'What task or quest do you have for me?', category: 'suggested', topicHint: 'quest' },
    { id: 'fu_tn_2', label: 'Caravans & trade?', text: 'How do trade caravans and shortages work?', category: 'suggested', topicHint: 'mounts_caravans' },
  ],
};

function rotateSlice<T>(items: T[], count: number, offset: number): T[] {
  if (items.length <= count) return [...items];
  const out: T[] = [];
  const start = ((offset % items.length) + items.length) % items.length;
  for (let i = 0; i < count; i++) {
    out.push(items[(start + i) % items.length]);
  }
  return out;
}

const SOCIAL_QUESTION_POOL: DialoguePromptOption[] = [
  { id: 'soc_gossip', label: 'Any neighbor gossip?', text: 'What are our neighbors and townsfolk talking about lately?', category: 'social', topicHint: 'gossip_npc' },
  { id: 'soc_flirt', label: 'Pay a sweet compliment', text: 'You always brighten the whole lane — has anyone told you how wonderful you look today?', category: 'social', topicHint: 'flirt_romance' },
  { id: 'soc_family', label: 'Talk about family & kids', text: 'What do you think about hearth, marriage, and raising children here?', category: 'social', topicHint: 'family_children' },
  { id: 'soc_duel', label: 'Ask about an honor duel', text: 'Would you be willing to spar or cross blades in an honor duel?', category: 'social', topicHint: 'duel_challenge' },
  { id: 'soc_joke', label: 'Share a quick laugh', text: 'Tell me a funny story or tavern joke!', category: 'social', topicHint: 'joke_story' },
  { id: 'soc_memory', label: 'Share a secret memory', text: 'What is a treasured memory or secret you keep close?', category: 'social', topicHint: 'past_memory' },
  { id: 'soc_opinion', label: 'Ask my opinion!', text: 'Turn the tables — ask me a question for once!', category: 'social', topicHint: 'ask_opinion' },
  { id: 'soc_life', label: 'What weighs on you?', text: 'What do you dream about when your workday finishes?', category: 'social', topicHint: 'personal_life' },
];

export function getQuestionDeckForNpc(
  ctx: Omit<OfflineChatContext, 'playerMessage'> & { playerMessage?: string },
  category: DialoguePromptCategory = 'suggested',
  seedOffset = 0
): DialoguePromptOption[] {
  const tier = getStandingTier(ctx.factionRep);
  const fullCtx = { ...ctx, playerMessage: ctx.playerMessage ?? '' };
  const roleKey = getEffectiveRoleKey(fullCtx);
  const roleQs = ROLE_SPECIFIC_QUESTIONS[roleKey] ?? [];
  const asked = new Set(ctx.askedTopics ?? []);
  const baseSeed = hashSeed(`${ctx.npcName}|${ctx.worldContext.day}|${ctx.turnCount ?? 0}`) + seedOffset * 3;
  const relStatus = ctx.relation?.status;
  const isPersonalRival = relStatus === 'rival' || relStatus === 'nemesis';

  // Active riddle overrides 'suggested' deck with live multiple-choice answers!
  if (category === 'suggested' && ctx.lastTopic && ctx.lastTopic.startsWith('riddle:')) {
    const idx = Number(ctx.lastTopic.split(':')[1]);
    const riddle = RIDDLES[idx];
    if (riddle) {
      return riddle.choices.map((ch, i) => ({
        id: `ra_${idx}_${i}`,
        label: ch.label,
        text: ch.text,
        category: 'suggested' as const,
        topicHint: 'riddle_answer',
      }));
    }
  }

  if (tier === 'hostile' || relStatus === 'nemesis') {
    return [
      { id: 'h_amends', label: 'How do I make amends?', text: 'How can I make amends and clear the air between us?', category: 'suggested', topicHint: 'apology_standing' },
      { id: 'h_duel', label: 'Settle this in a duel?', text: 'Should we settle our bad blood in an honor duel?', category: 'suggested', topicHint: 'duel_challenge' },
      { id: 'h_bye', label: 'Leave quietly', text: 'Farewell — I will leave you in peace.', category: 'suggested', topicHint: 'farewell' },
    ];
  }

  if (category === 'social') {
    const customSocial: DialoguePromptOption[] = [];
    if (ctx.isSpouse || relStatus === 'spouse') {
      customSocial.push({
        id: 'soc_spouse_kids',
        label: ctx.childrenNames && ctx.childrenNames.length > 0 ? 'How are our children?' : 'Talk about children',
        text:
          ctx.childrenNames && ctx.childrenNames.length > 0
            ? `How are ${ctx.childrenNames.join(' and ')} doing today, love?`
            : 'What do you think about raising children in our home together?',
        category: 'social',
        topicHint: 'family_children',
      });
    }
    if (isPersonalRival) {
      customSocial.push({
        id: 'soc_rival_peace',
        label: 'Offer a truce',
        text: 'Can we apologize and mend the tension between us?',
        category: 'social',
        topicHint: 'apology_standing',
      });
    }
    const combined = [...customSocial, ...SOCIAL_QUESTION_POOL];
    return rotateSlice(combined, 6, baseSeed);
  }
  const { profile } = resolveCtxProfile(fullCtx);
  const sigQs = profile.signatureQuestions ?? [];

  if (category === 'world') {
    const combined = [
      ...sigQs.filter((q) => q.category === 'world'),
      ...roleQs.filter((q) => q.category === 'world'),
      ...WORLD_QUESTION_POOL,
    ];
    return rotateSlice(combined, 6, baseSeed);
  }
  if (category === 'craft') {
    const combined = [...roleQs.filter((q) => q.category === 'craft'), ...CRAFT_QUESTION_POOL];
    return rotateSlice(combined, 6, baseSeed);
  }
  if (category === 'personal') {
    const combined = [
      ...sigQs.filter((q) => q.category === 'personal'),
      ...roleQs.filter((q) => q.category === 'personal'),
      ...PERSONAL_QUESTION_POOL,
    ];
    return rotateSlice(combined, 6, baseSeed);
  }

  // 'suggested' — dynamic context-aware mix reacting to lastTopic, relation, NPC signature lore, tavern state, role, & unasked topics!
  const picked: DialoguePromptOption[] = [];
  const seenLabels = new Set<string>();
  const addUnique = (opt: DialoguePromptOption) => {
    if (seenLabels.has(opt.label) || picked.length >= 5) return;
    seenLabels.add(opt.label);
    picked.push(opt);
  };

  if (ctx.lastTopic && FOLLOWUP_CONTEXT_QUESTIONS[ctx.lastTopic]) {
    const fuPool = rotateSlice(FOLLOWUP_CONTEXT_QUESTIONS[ctx.lastTopic], 2, seedOffset);
    for (const q of fuPool) addUnique(q);
  }

  if (ctx.isSpouse || relStatus === 'spouse') {
    addUnique({
      id: 'sug_spouse_home',
      label: ctx.childrenNames && ctx.childrenNames.length > 0 ? 'Ask about the kids' : 'Speak affectionately',
      text:
        ctx.childrenNames && ctx.childrenNames.length > 0
          ? `How are ${ctx.childrenNames.join(' and ')} doing at home today?`
          : 'Just wanted to say I love coming home to you.',
      category: 'suggested',
      topicHint: ctx.childrenNames && ctx.childrenNames.length > 0 ? 'family_children' : 'flirt_romance',
    });
  } else if (relStatus === 'friend' || relStatus === 'best_friend' || relStatus === 'sweetheart' || relStatus === 'betrothed') {
    addUnique({
      id: 'sug_rel_gossip',
      label: 'Town gossip?',
      text: 'Heard any gossip about our neighbors lately?',
      category: 'suggested',
      topicHint: 'gossip_npc',
    });
  }

  // Surface 1 unasked personal signature question tailored to THIS exact NPC!
  const unaskedSig = sigQs.filter((q) => !q.topicHint || !asked.has(q.topicHint));
  if (unaskedSig.length > 0) {
    addUnique(unaskedSig[baseSeed % unaskedSig.length]);
  }

  if (ctx.isAtTavern && !asked.has('tavern_social')) {
    addUnique({
      id: 'sug_tav_toast',
      label: 'Raise a toast!',
      text: 'Cheers! Let us raise a toast to surviving another day!',
      category: 'suggested',
      topicHint: 'tavern_social',
    });
  }

  // Include 1 unasked role-specific question
  const unaskedRole = roleQs.filter((q) => !q.topicHint || !asked.has(q.topicHint));
  if (unaskedRole.length > 0) {
    addUnique(unaskedRole[baseSeed % unaskedRole.length]);
  }

  // Fill remaining slots with fresh unasked mix across World, Craft, Personal
  const sortUnasked = (arr: DialoguePromptOption[]) => [
    ...arr.filter((q) => !q.topicHint || !asked.has(q.topicHint)),
    ...arr.filter((q) => q.topicHint && asked.has(q.topicHint)),
  ];

  const worldRot = rotateSlice(sortUnasked(WORLD_QUESTION_POOL), 3, baseSeed);
  const craftRot = rotateSlice(sortUnasked(CRAFT_QUESTION_POOL), 2, baseSeed + 1);
  const persRot = rotateSlice(sortUnasked(PERSONAL_QUESTION_POOL.filter((q) => q.topicHint !== 'farewell')), 2, baseSeed + 2);

  for (const q of [worldRot[0], craftRot[0], persRot[0], worldRot[1], craftRot[1], persRot[1], worldRot[2]]) {
    if (q) addUnique(q);
  }

  return picked;
}

// ============================================================================
// GREETING GENERATOR
// ============================================================================
export function buildOfflineNpcGreeting(
  ctx: Omit<OfflineChatContext, 'playerMessage'> & { playerMessage?: string }
): {
  text: string;
  mood: string;
  replyId: string;
  topicId: string;
  npcAskedQuestion: boolean;
  suggestedQuestions: DialoguePromptOption[];
} {
  const rng = ctx.rng ?? Math.random;
  const fullCtx: OfflineChatContext = { ...ctx, playerMessage: ctx.playerMessage ?? '' };
  const tier = getStandingTier(fullCtx.factionRep);
  const recent = new Set(fullCtx.recentReplyIds ?? []);
  const rel = fullCtx.relation;
  const relStatus = rel?.status;

  if (tier === 'hostile' || relStatus === 'nemesis') {
    const nemesisPool =
      relStatus === 'nemesis'
        ? [
            'You’ve got cold nerve stepping near me again, {player}. Say your piece fast — or draw steel for a duel.',
            'I haven’t forgotten what happened between us, {player}. Keep your distance unless you’re offering real amends.',
          ]
        : HOSTILE_LINES.general;
    const picked = pickFresh('greet_hostile', nemesisPool, recent, rng);
    const text = fillTemplate(picked.text, fullCtx);
    return {
      text,
      mood: relStatus === 'nemesis' ? 'Furious' : 'Guarded',
      replyId: picked.id,
      topicId: 'greeting',
      npcAskedQuestion: text.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc(fullCtx, 'suggested', 0),
    };
  }

  const { npcGender, playerGender, profile } = resolveCtxProfile(fullCtx);
  const archMeta = ARCHETYPE_META[profile.archetype];
  const isNamedNpc = Boolean(fullCtx.npcId && NAMED_NPC_PROFILES[fullCtx.npcId]);
  const isLowHp = typeof fullCtx.playerHpPct === 'number' && fullCtx.playerHpPct > 0 && fullCtx.playerHpPct < 45;

  if (relStatus === 'rival') {
    const rivalPool = [
      'Oh — you again, {player}. Make it quick, {pLad}; I still remember our last quarrel.',
      'Speak plainly, {player}. We aren’t exactly drinking buddies these days.',
      'Crossed paths again, eh {pLad}? Keep your hand off your hilt and say what you need.',
    ];
    const picked = pickFresh('greet_rival', rivalPool, recent, rng);
    const text = fillTemplate(picked.text, fullCtx);
    return {
      text,
      mood: 'Prickly',
      replyId: picked.id,
      topicId: 'greeting',
      npcAskedQuestion: text.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc(fullCtx, 'suggested', 0),
    };
  }

  if (fullCtx.isSpouse || relStatus === 'spouse') {
    const hasKids = fullCtx.childrenNames && fullCtx.childrenNames.length > 0;
    const spousePool = hasKids
      ? [
          ...profile.spouse,
          'Home at last, {pDear}! {children} were asking when their {pParent} would return — come warm your hands beside me.',
          'Always my favorite sight walking through the door, my {pSpouse}! {children} have kept the hearth lively all morning.',
        ]
      : [
          ...profile.spouse,
          'Welcome back, my {pSpouse}! The hearth shines brighter the moment you step inside, {player}.',
          'There’s my {pPretty} {pSpouse}! Tell me all about your road today, {player}.',
        ];
    const picked = pickFresh('greet_spouse', spousePool, recent, rng);
    let raw = picked.text;
    if (isLowHp) {
      raw = `Heavens, my {pSpouse} — you’re bruised and bleeding! Sit beside me and tend those cuts straight away, {player}!`;
    }
    const text = fillTemplate(raw, fullCtx);
    return {
      text,
      mood: isLowHp ? 'Worried' : 'Adoring',
      replyId: picked.id,
      topicId: 'greeting',
      npcAskedQuestion: text.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc({ ...fullCtx, lastTopic: 'greeting' }, 'suggested', 0),
    };
  }

  if (relStatus === 'betrothed' || relStatus === 'sweetheart') {
    const lovePool = [
      '{nEmoteBlush} Ah — {player}! I was just hoping a {pPretty} {pLad} like you would wander past my bench today.',
      'My heart skipped seeing you come up the lane, {player}! How are you holding up, {pSweet}?',
      'Half my day was watching the road waiting for your smile, {pCharm} {player}!',
    ];
    const picked = pickFresh('greet_sweetheart', lovePool, recent, rng);
    const text = fillTemplate(picked.text, fullCtx);
    return {
      text,
      mood: 'Affectionate',
      replyId: picked.id,
      topicId: 'greeting',
      npcAskedQuestion: text.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc({ ...fullCtx, lastTopic: 'greeting' }, 'suggested', 0),
    };
  }

  if (fullCtx.isAtTavern && fullCtx.faction !== 'patron') {
    const tavernPool =
      profile.tavernGreetings && profile.tavernGreetings.length > 0
        ? [...profile.tavernGreetings, ...TAVERN_GREETINGS]
        : TAVERN_GREETINGS;
    const picked = pickFresh('greet_tavern', tavernPool, recent, rng);
    const text = fillTemplate(picked.text, fullCtx);
    return {
      text,
      mood: 'Merry',
      replyId: picked.id,
      topicId: 'tavern_social',
      npcAskedQuestion: text.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc({ ...fullCtx, lastTopic: 'tavern_social' }, 'suggested', 0),
    };
  }

  const roleKey = getEffectiveRoleKey(fullCtx);
  const rolePool = ROLE_GREETINGS[roleKey] ?? ROLE_GREETINGS.villager;
  const combinedGreetPool = isNamedNpc
    ? [...profile.greetings, ...rolePool]
    : [...profile.greetings, ...rolePool];

  // Prioritize named/procedural signature greetings when opening fresh chats
  const preferSig = recent.size === 0 && profile.greetings.length > 0 && rng() < 0.78;
  const picked = preferSig
    ? pickFresh(`greet_sig_${fullCtx.npcId ?? roleKey}`, profile.greetings, recent, rng)
    : pickFresh(`greet_${roleKey}`, combinedGreetPool, recent, rng);

  let rawText = picked.text;

  // Live world, consequence, ending & cross-species awareness
  const worldReact = buildLivingWorldReaction(fullCtx, rng);
  const compatNotice =
    fullCtx.playerRace && fullCtx.playerRace !== (fullCtx.race ?? 'human')
      ? getRaceBanterLine(fullCtx.race, fullCtx.playerRace, playerGender)
      : null;

  if (isLowHp && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx)) {
    rawText = pickFrom(archMeta.lowHpLines, rng);
  } else if (fullCtx.consequences && fullCtx.consequences.innocentsSlain >= 2 && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx)) {
    rawText = `Keep your weapon sheathed in {town}, {player}. Folks haven’t forgotten those villagers who fell — talk plainly and move along.`;
  } else if (fullCtx.worldContext.weather === 'blood_moon' && fullCtx.faction !== 'patron') {
    rawText = `Red skies above, {player}! ${picked.text}`;
  } else if (relStatus === 'best_friend' && fullCtx.faction !== 'patron') {
    rawText = `Best friend in {region}! ${picked.text}`;
  } else if (relStatus === 'friend' && fullCtx.faction !== 'patron') {
    const cam = getGenderPairCamaraderieLines(npcGender, playerGender);
    rawText = rng() < 0.45 ? `${pickFrom(cam, rng)} ${picked.text}` : `Good to see a true friend, {pLad}! ${picked.text}`;
  } else if (tier === 'exalted' && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx)) {
    rawText = `Honor to speak with you, {pLord}! ${picked.text}`;
  } else if (tier === 'honored' && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx)) {
    rawText = `Always a friend of {faction}, {pLad}. ${picked.text}`;
  } else if (worldReact && rng() < 0.35) {
    rawText = `${picked.text} ${worldReact}`;
  } else if (compatNotice && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx) && rng() < 0.32) {
    rawText = `${picked.text} ${compatNotice}`;
  }

  const text = fillTemplate(rawText, fullCtx);

  const mood =
    isLowHp && fullCtx.faction !== 'patron' && !isCovenNpc(fullCtx)
      ? 'Worried'
      : fullCtx.worldContext.weather === 'blood_moon'
        ? 'Anxious'
        : relStatus === 'best_friend' || relStatus === 'friend'
          ? 'Warm'
          : tier === 'exalted' || tier === 'honored'
            ? 'Warm'
            : roleKey === 'tavernkeeper' || roleKey === 'brewer' || roleKey === 'baker'
              ? 'Cordial'
              : roleKey === 'patron' || roleKey === 'coven'
                ? 'Solemn'
                : 'Watchful';

  return {
    text,
    mood,
    replyId: picked.id,
    topicId: 'greeting',
    npcAskedQuestion: text.includes('?'),
    suggestedQuestions: getQuestionDeckForNpc({ ...fullCtx, lastTopic: 'greeting' }, 'suggested', 0),
  };
}

// ============================================================================
// MAIN OFFLINE CHAT ENGINE
// ============================================================================
const STANDING_PREFIX: Record<StandingTier, string[]> = {
  hostile: [''],
  neutral: ['', '', 'Hm. ', 'Listen well — ', 'If you ask me, '],
  friendly: ['', '', 'Glad you asked, {player}. ', 'Between friends, ', 'Aye, '],
  honored: ['', 'For a trusted champion like you — ', 'You’ve earned plain truth, {player}. ', 'Gladly! '],
  exalted: ['', 'An honor to answer you, {player}. ', 'For the legend of {faction}: ', 'Gladly, champion! '],
};

const QUEST_INTROS: string[] = [
  'As it happens, there is pressing work waiting for a steady hand. Here is the contract — coin and standing upon completion.',
  'Good timing, {player}! I’ve a real task piling up on my ledger if you have the nerve and pack space for it.',
  'If you’re looking to earn honest silver and favor with {faction}, take a look at this job I just posted.',
  'We could truly use your help on this matter, {player}. Finish it and {town} won’t forget it.',
  'I was hoping someone capable would walk through that door. Have a look at what needs doing.',
];

const TRADE_INTROS: string[] = [
  'I set aside a special bundle behind the counter just in case a prepared traveler dropped by — take a look!',
  'Browse my full stall stock anytime, {player}, and here is a hand-picked batch I can part with right now.',
  'Fresh off the ledger! Check the special offer below, or trade straight from my shelves.',
  'Between {shortage} running low and caravans on the move, here’s a fair side-deal for you, {player}.',
];

const RECRUIT_INTROS: string[] = [
  'A real stronghold with sturdy walls, a warm hearth, and a leader like you? Say the word and I’ll pack my kit, {player}!',
  'I’ve watched how you hold yourself on Day {day}. Click recruit when you’re ready and I’ll lend my hands to your garrison.',
  'Truth be told, I’d gladly trade waiting behind fences for building something lasting with you. Invite me whenever you have room!',
];

const CANNOT_RECRUIT_LINES: string[] = [
  'Flattered you’d ask, {player}, truly — but {town} relies on me as {role} right here. Look for free survivors and wanderers along the roads if your stronghold needs new hands!',
  'My roots and workshop stay anchored in {town}, though I’ll gladly trade and back your banner from here!',
  'If I packed up my bench, half the village would grumble before breakfast! Recruit willing wanderers like Kael, Lyra, or camp refugees instead.',
];

const CANNOT_TRADE_LINES: string[] = [
  'I don’t keep a merchant’s stall of my own, {player} — try the blacksmith, baker, tavernkeeper, butcher, apothecary, or market trader for proper stock!',
  'My pockets only hold tools and lint today. Visit {town}’s guild shopkeepers if you’re looking to buy or sell.',
];

export function generateOfflineChatReply(
  ctx: OfflineChatContext,
  offers: ChatOfferGenerators
): DMDialogueResponse {
  const rng = ctx.rng ?? Math.random;
  const tier = getStandingTier(ctx.factionRep);
  const recent = new Set(ctx.recentReplyIds ?? []);
  const intent = classifyChatIntent(ctx.playerMessage, ctx.lastTopic);
  const roleKey = getEffectiveRoleKey(ctx);
  const cleanMsg = ctx.playerMessage.trim().toLowerCase();
  const rel = ctx.relation;
  const isPersonalEnemy = rel?.status === 'nemesis' || (rel?.affinity ?? 0) <= -35;

  const { npcGender, playerGender, profile } = resolveCtxProfile(ctx);
  const archMeta = ARCHETYPE_META[profile.archetype];
  const isNamedNpc = Boolean(ctx.npcId && NAMED_NPC_PROFILES[ctx.npcId]);

  // Compute gentle relationship nudge from conversational intent
  let affDelta = 0;
  let romDelta = 0;
  if (intent === 'compliment_thanks') affDelta = 4;
  else if (intent === 'apology_standing') affDelta = rel && rel.affinity < 0 ? 8 : 3;
  else if (intent === 'joke_story' || intent === 'tavern_social' || intent === 'song_music') affDelta = 3;
  else if (
    intent === 'personal_life' ||
    intent === 'gossip_npc' ||
    intent === 'hobbies_dreams' ||
    intent === 'food_favorite' ||
    intent === 'past_memory' ||
    intent === 'pet_animals' ||
    intent === 'night_fears' ||
    intent === 'ask_opinion'
  ) {
    affDelta = 2;
  } else if (intent === 'flirt_romance') {
    if (ctx.faction !== 'patron' && (!rel || rel.affinity >= -10)) {
      affDelta = 3;
      romDelta = 6;
    } else if (isPersonalEnemy) {
      affDelta = -3;
    }
  } else if (intent === 'insult_threat') {
    affDelta = -10;
    romDelta = -6;
  } else if (intent !== 'farewell' && intent !== 'generic') {
    affDelta = 1;
  }

  let nextStatusLabel: string | undefined;
  if (rel && (affDelta !== 0 || romDelta !== 0)) {
    const nextAff = clampAffinity(rel.affinity + affDelta);
    const nextRom = clampRomance(rel.romance + romDelta);
    const nextSt = computeRelationStatus(nextAff, nextRom, rel.married);
    nextStatusLabel = RELATION_STATUS_META[nextSt].label;
  }

  const buildResult = (
    reply: string,
    mood: string,
    topicId: string,
    replyId: string,
    opts?: {
      questOffer?: DMDialogueResponse['questOffer'];
      tradeOffer?: DMDialogueResponse['tradeOffer'];
      willingToJoin?: boolean;
      overrideDelta?: { affinity: number; romance: number };
    }
  ): DMDialogueResponse => {
    const finalText = fillTemplate(reply, ctx).replace(/\s{2,}/g, ' ').trim();
    const nextAsked = Array.from(new Set([...(ctx.askedTopics ?? []), topicId]));
    const nextCtx: OfflineChatContext = {
      ...ctx,
      lastTopic: topicId,
      askedTopics: nextAsked,
      turnCount: (ctx.turnCount ?? 0) + 1,
    };
    const finalAff = opts?.overrideDelta?.affinity ?? affDelta;
    const finalRom = opts?.overrideDelta?.romance ?? romDelta;
    return {
      reply: finalText,
      mood,
      topicId,
      replyId,
      npcAskedQuestion: finalText.includes('?'),
      suggestedQuestions: getQuestionDeckForNpc(nextCtx, 'suggested', (ctx.turnCount ?? 0) + 1),
      questOffer: opts?.questOffer ?? null,
      tradeOffer: opts?.tradeOffer ?? null,
      willingToJoin: opts?.willingToJoin ?? false,
      relationshipDelta:
        finalAff !== 0 || finalRom !== 0
          ? { affinity: finalAff, romance: finalRom, statusLabel: nextStatusLabel }
          : undefined,
    };
  };

  // Hostile faction standing or personal Nemesis/deep Enemy flow
  if (tier === 'hostile' || isPersonalEnemy) {
    if (intent === 'duel_challenge') {
      return buildResult(
        'If steel is what you want, {player}, step back and tap Challenge to Duel in the Social panel!',
        'Fierce',
        'duel_challenge',
        'host_duel:0',
        { overrideDelta: { affinity: 0, romance: 0 } }
      );
    }
    if (intent === 'trade') {
      const p = pickFresh('host_trade', HOSTILE_LINES.trade, recent, rng);
      return buildResult(p.text, 'Cold', 'trade', p.id, { overrideDelta: { affinity: 0, romance: 0 } });
    }
    if (intent === 'recruit') {
      const p = pickFresh('host_recruit', HOSTILE_LINES.recruit, recent, rng);
      return buildResult(p.text, 'Cold', 'recruit', p.id, { overrideDelta: { affinity: 0, romance: 0 } });
    }
    if (intent === 'apology_standing') {
      const p = pickFresh('host_apology', HOSTILE_LINES.apology, recent, rng);
      return buildResult(p.text, 'Guarded', 'apology_standing', p.id);
    }
    if (intent === 'insult_threat') {
      const p = pickFresh('host_insult', HOSTILE_LINES.insult, recent, rng);
      return buildResult(p.text, 'Hostile', 'insult_threat', p.id);
    }
    if (intent === 'farewell') {
      return buildResult('See that you keep walking until you’ve mended your name with {faction}.', 'Cold', 'farewell', 'host_bye:0');
    }
    const p = pickFresh('host_gen', HOSTILE_LINES.general, recent, rng);
    return buildResult(p.text, 'Cold', 'greeting', p.id, { overrideDelta: { affinity: 0, romance: 0 } });
  }

  // Personal Neighbor Gossip (real townsfolk in settlement!)
  if (intent === 'gossip_npc') {
    if (ctx.townPeerNames && ctx.townPeerNames.length > 0 && rng() < 0.85) {
      const dynamicGossip = buildNpcNeighborGossip(
        { id: ctx.npcId ?? ctx.npcName, name: ctx.npcName, townName: ctx.townName },
        ctx.townPeerNames,
        ctx.relationsMap ?? {},
        rng
      );
      if (dynamicGossip) {
        return buildResult(dynamicGossip, 'Intrigued', 'gossip_npc', `gossip_dyn:${ctx.turnCount ?? 0}`);
      }
    }
    const gp = pickFresh('topic_gossip_npc', TOPIC_POOLS.gossip_npc.lines, recent, rng);
    return buildResult(gp.text, 'Intrigued', 'gossip_npc', gp.id);
  }

  // Romance / Flirt chat (gender-pair & individual profile tailored!)
  if (intent === 'flirt_romance') {
    if (ctx.faction === 'patron') {
      const patFlirt = profile.flirt.length > 0
        ? profile.flirt
        : ['Warmth is a fine gift among mortals, {player}, though the Ember belongs to all hearths equally.'];
      const pf = pickFresh('flirt_patron', patFlirt, recent, rng);
      return buildResult(pf.text, 'Solemn', 'flirt_romance', pf.id, {
        overrideDelta: { affinity: 1, romance: 0 },
      });
    }
    const isMarriedHere = Boolean(ctx.isSpouse || rel?.married);
    const pairPool = getGenderPairFlirtPool(npcGender, playerGender, isMarriedHere, rel?.romance ?? 0);
    if (isMarriedHere) {
      const spouseFlirt = [...profile.spouse, ...pairPool];
      const sp = pickFresh('flirt_spouse', spouseFlirt, recent, rng);
      return buildResult(sp.text, 'Adoring', 'flirt_romance', sp.id);
    }
    const flirtPool = isNamedNpc
      ? [...profile.flirt, ...pairPool, ...TOPIC_POOLS.flirt_romance.lines]
      : [...pairPool, ...profile.flirt, ...TOPIC_POOLS.flirt_romance.lines];
    const fp = pickFresh('topic_flirt', flirtPool, recent, rng);
    return buildResult(fp.text, 'Flattered', 'flirt_romance', fp.id);
  }

  // Family & Children chat (respects biological & lineage compatibility!)
  if (intent === 'family_children') {
    const famCompat = areRacesBiologicallyCompatible(ctx.playerRace ?? 'human', ctx.race ?? 'human');
    if (!famCompat.canMarry) {
      return buildResult(
        `Awakened beasts walk by instinct and territory rather than town marriage contracts, {player} — yet the village still respects your trail.`,
        'Gentle',
        'family_children',
        'family_animal_barrier'
      );
    }
    if ((ctx.isSpouse || rel?.married) && ctx.childrenNames && ctx.childrenNames.length > 0) {
      const kidLines = [
        `{children} kept busy by the hearth today, my {pSpouse}! They keep asking when {pParent} will play and tell them another tale.`,
        `Watching {children} grow taller each day beside my {pSpouse} makes me prouder than any guild banner, {player}.`,
        `{children} actually reminded me of you this morning, {pDear} — stubborn little grin and all! Stop by to teach them a craft soon.`,
      ];
      const kp = pickFresh('family_kids_live', kidLines, recent, rng);
      return buildResult(kp.text, 'Adoring', 'family_children', kp.id);
    }
    if (ctx.isSpouse || rel?.married) {
      const readyLines = famCompat.biologicallyCompatible
        ? [
            'Whenever you’re ready to welcome or adopt a little one into our hearth, my {pSpouse}, just use the Social Actions panel right below!',
            'I’ve already pictured a carved cradle beside our fireplace, {pDear}. Birth or adoption — I would be proud to raise a child with you, {player}.',
          ]
        : [
            `${famCompat.reason} Even so, {pDear}, our home would shine if we used Adopt a Child together!`,
            'Different bloodlines cannot conceive naturally, my {pSpouse}, yet adopting a little one into our hearth makes a true family all the same!',
          ];
      const rp = pickFresh('family_ready', readyLines, recent, rng);
      return buildResult(rp.text, 'Warm', 'family_children', rp.id);
    }
    if (!famCompat.biologicallyCompatible && famCompat.canAdopt) {
      return buildResult(
        `Even if a {playerRaceName} and a village mortal cannot conceive by nature, {player}, loyal vows and adopting an orphan can still build a true home.`,
        'Reflective',
        'family_children',
        'family_cross_adopt'
      );
    }
    const famP = pickFresh('topic_family', TOPIC_POOLS.family_children.lines, recent, rng);
    return buildResult(famP.text, 'Warm', 'family_children', famP.id);
  }

  // Honor Duel discussion (tailored to NPC profile!)
  if (intent === 'duel_challenge') {
    if (rel && (rel.duelsWon > 0 || rel.duelsLost > 0)) {
      const duelRec =
        rel.duelsWon > rel.duelsLost
          ? `Hah! Still sore from our ${rel.duelsWon + rel.duelsLost} bout(s), {pLad} — or itching to widen your lead? Tap Challenge to Duel anytime!`
          : `You’ve real grit, {pShield} — step up via Challenge to Duel whenever you want another round!`;
      return buildResult(duelRec, 'Eager', 'duel_challenge', `duel_rec:${rel.duelsWon}`);
    }
    const duelPool = [...profile.duel, ...TOPIC_POOLS.duel_challenge.lines];
    const dp = pickFresh('topic_duel', duelPool, recent, rng);
    return buildResult(dp.text, 'Fierce', 'duel_challenge', dp.id);
  }

  // 1. Active riddle resolution
  if (intent === 'riddle_answer' && ctx.lastTopic?.startsWith('riddle:')) {
    const idx = Number(ctx.lastTopic.split(':')[1]);
    const riddle = RIDDLES[idx];
    if (riddle) {
      const gaveUp = /\b(give up|surrender|stumped|no clue|tell me)\b/i.test(cleanMsg);
      const correct = !gaveUp && riddle.answerPattern.test(cleanMsg);
      const reply = correct
        ? `${riddle.winReply} Care for another riddle, or a fresh rumor?`
        : `${riddle.loseReply} Want another go with a different riddle?`;
      return buildResult(reply, correct ? 'Delighted' : 'Amused', 'joke_story', `riddle_res:${idx}:${correct ? 'w' : 'l'}`);
    }
  }

  // 2. New riddle request
  if (intent === 'riddle') {
    const unseenIdx = RIDDLES.map((_, i) => i).filter((i) => !recent.has(`riddle_q:${i}`));
    const chosenIdx = pickFrom(unseenIdx.length > 0 ? unseenIdx : RIDDLES.map((_, i) => i), rng);
    const riddle = RIDDLES[chosenIdx];
    const intro = ctx.isAtTavern
      ? 'Hah, love a taproom riddle! Listen close: '
      : 'Let’s test those sharp eyes with a riddle then: ';
    return buildResult(`${intro}“${riddle.question}”`, 'Playful', `riddle:${chosenIdx}`, `riddle_q:${chosenIdx}`);
  }

  // 3. Explicit Quest offer
  if (intent === 'quest') {
    const qOffer = offers.createQuest();
    qOffer.rewardGold = Math.max(1200, Math.round(qOffer.rewardGold * 0.72));
    const p = pickFresh('quest_intro', QUEST_INTROS, recent, rng);
    return buildResult(p.text, 'Resolved', 'quest', p.id, { questOffer: qOffer });
  }

  // 4. Explicit Trade offer
  if (intent === 'trade') {
    if (!ctx.canTrade) {
      const p = pickFresh('no_trade', CANNOT_TRADE_LINES, recent, rng);
      return buildResult(p.text, 'Helpful', 'trade', p.id);
    }
    const tOffer = offers.createTrade();
    const p = pickFresh('trade_intro', TRADE_INTROS, recent, rng);
    const marketTip =
      ctx.shortages && ctx.shortages.length > 0
        ? ` Right now {town} pays extra for ${ctx.shortages.slice(0, 2).join(' and ')}.`
        : '';
    return buildResult(`${p.text}${marketTip}`, 'Cordial', 'trade', p.id, { tradeOffer: tOffer });
  }

  // 5. Recruitment
  if (intent === 'recruit') {
    if (ctx.canRecruit) {
      const p = pickFresh('recruit_yes', RECRUIT_INTROS, recent, rng);
      return buildResult(p.text, 'Hopeful', 'recruit', p.id, { willingToJoin: true });
    }
    const p = pickFresh('recruit_no', CANNOT_RECRUIT_LINES, recent, rng);
    return buildResult(p.text, 'Cordial', 'recruit', p.id);
  }

  // 6. Specific creature mention check (takes priority inside mythical / undead_combat!)
  if (intent === 'mythical' || intent === 'undead_combat') {
    const spec = SPECIFIC_CREATURE_LORE.find((c) => c.pattern.test(cleanMsg));
    if (spec) {
      const p = pickFresh(`creature_${spec.key}`, spec.lines, recent, rng);
      const prefix = pickFrom(STANDING_PREFIX[tier], rng);
      return buildResult(`${prefix}${p.text}`, intent === 'mythical' ? 'Awed' : 'Watchful', intent, p.id);
    }
  }

  // 7. Specific province mention check
  if (intent === 'regions_travel') {
    const spec = SPECIFIC_REGION_LORE.find((r) => r.pattern.test(cleanMsg));
    if (spec) {
      const p = pickFresh(`region_${spec.key}`, spec.lines, recent, rng);
      const prefix = pickFrom(STANDING_PREFIX[tier], rng);
      return buildResult(`${prefix}${p.text}`, 'Thoughtful', 'regions_travel', p.id);
    }
  }

  // 8. Occupation-tailored & NPC-signature craft tips
  if (intent === 'craft_work') {
    const roleTips = ROLE_CRAFT_TIPS[roleKey] ?? ROLE_CRAFT_TIPS.villager;
    const mergedTips = isNamedNpc ? [...profile.craft, ...roleTips] : [...roleTips, ...profile.craft];
    const p = pickFresh(`craft_${ctx.npcId ?? roleKey}`, mergedTips, recent, rng);
    const prefix = pickFrom(STANDING_PREFIX[tier], rng);
    return buildResult(`${prefix}${p.text}`, 'Proud', 'craft_work', p.id);
  }

  // 9. Identity enriched with handcrafted/procedural profile + race, diet, world state & cross-race banter
  if (intent === 'identity') {
    const idPool = [...profile.identity, ...TOPIC_POOLS.identity.lines];
    const p = pickFresh(`topic_id_${ctx.npcId ?? roleKey}`, idPool, recent, rng);
    let bodyId = p.text;
    const firstWord = ctx.npcName.split(' ')[0];
    if (firstWord && !bodyId.includes(firstWord) && !bodyId.includes('{npc}')) {
      bodyId = `${ctx.npcName} here. ${bodyId}`;
    }
    let extra = '';
    const raceBanter = ctx.playerRace ? getRaceBanterLine(ctx.race, ctx.playerRace, playerGender) : null;
    const livingReaction = buildLivingWorldReaction(ctx, rng);
    if (raceBanter && rng() < 0.65) {
      extra = ` ${raceBanter}`;
    } else if (ctx.race && RACE_NOTES[ctx.race] && rng() < 0.65) {
      const rn = pickFresh(`race_${ctx.race}`, RACE_NOTES[ctx.race], recent, rng);
      extra = ` ${rn.text}`;
    } else if (ctx.npcPersona && ctx.npcPersona.length > 10 && rng() < 0.45) {
      extra = ` Folks describe me plainly: ${ctx.npcPersona.replace(/\.$/, '')}.`;
    }
    if (livingReaction && rng() < 0.6) {
      extra += ` ${livingReaction}`;
    }
    return buildResult(`${bodyId}${extra}`, 'Reflective', 'identity', p.id);
  }

  // 10. Follow-up memory ("tell me more", "why?", "yes", "no")
  if (intent === 'followup_more' || intent === 'followup_agree') {
    const prev = ctx.lastTopic && TOPIC_POOLS[ctx.lastTopic] ? ctx.lastTopic : null;
    if (prev && TOPIC_POOLS[prev].followUp && TOPIC_POOLS[prev].followUp!.length > 0) {
      const fu = pickFresh(`fu_${prev}`, TOPIC_POOLS[prev].followUp!, recent, rng);
      return buildResult(fu.text, TOPIC_POOLS[prev].mood, prev, fu.id);
    }
    if (prev) {
      const another = pickFresh(`topic_${prev}`, TOPIC_POOLS[prev].lines, recent, rng);
      return buildResult(another.text, TOPIC_POOLS[prev].mood, prev, another.id);
    }
    const rum = pickFresh('topic_rumors', TOPIC_POOLS.rumors.lines, recent, rng);
    return buildResult(`Alright then, here’s something worth knowing: ${rum.text}`, 'Cordial', 'rumors', rum.id);
  }

  if (intent === 'followup_decline') {
    const declineLines = [
      'Fair enough, {player}! Something else on your mind instead?',
      'No harm done. Ask about another topic whenever the mood strikes.',
      'Suit yourself! Plenty else to talk about — rumors, provinces, craft tips, or a quick riddle.',
    ];
    const p = pickFresh('decline', declineLines, recent, rng);
    return buildResult(p.text, 'Cordial', 'greeting', p.id);
  }

  // 11. Standard rich topic pool blended with individual NPC profile & archetype voice!
  const pool = TOPIC_POOLS[intent] ?? TOPIC_POOLS.generic;
  let candidateLines = pool.lines;
  if (intent === 'personal_life') {
    candidateLines = [...profile.personal, ...pool.lines];
  } else if (intent === 'rumors') {
    candidateLines = [...profile.rumors, ...pool.lines];
  } else if (intent === 'farewell') {
    candidateLines = [...profile.farewell, ...pool.lines];
  } else if (intent === 'compliment_thanks') {
    const cam = getGenderPairCamaraderieLines(npcGender, playerGender);
    candidateLines = [...archMeta.complimentTags, ...pool.lines, ...cam];
  } else if (intent === 'ask_opinion') {
    candidateLines = [...archMeta.opinionPrompts, ...pool.lines];
  } else if (intent === 'night_fears') {
    candidateLines = [...pool.lines, ...archMeta.nightLines];
  } else if (intent === 'greeting') {
    candidateLines = [...profile.greetings, ...pool.lines];
  }

  const p = pickFresh(`topic_${intent}`, candidateLines, recent, rng);
  let body = p.text;

  // Add role-specific weather & night spice on weather queries
  if (intent === 'weather_time') {
    if (ctx.worldContext.weather === 'blood_moon') {
      const dampened = getPostEndingWorldState(ctx.threefoldEnding, ctx.consequences).bloodMoonDampened;
      body = dampened
        ? `Even under a Blood Moon, {pLad}, the restored First Flame dulls its teeth — keep steel ready, though the sky no longer bleeds half as fierce!`
        : `The Blood Moon hangs low right now, {pLad}! Bar your gates, keep silver and healing salves ready, and watch the sky — even the Ashen Phoenix stirs under crimson clouds.`;
    } else if (ctx.worldContext.weather === 'frost_gale') {
      body = `That frost gale howling across {region} cuts straight through wet cloth! Keep campfires roaring, sip warming broth or spiced mead, and carry tallow warmth balm, {pLad}.`;
    } else if (ctx.worldContext.weather === 'rain') {
      body = `Rain is falling over {town} right now — fine weather for crops, river fishing, and crowding into a warm tavern, though stalkers slip quieter through wet grass.`;
    } else if (ctx.worldContext.weather === 'fog') {
      body = `Thick mist drapes the {biome} today. Keep a lantern or torch close; fog stalkers love striking right at the edge of torchlight.`;
    } else if (ctx.worldContext.phase.toLowerCase() === 'night') {
      body = `${pickFrom(archMeta.nightLines, rng)} ${body}`;
    }
  }

  // Diet & post-ending flavor overlays on relevant topics
  if (intent === 'food_favorite' && ctx.playerRace) {
    const dp = getRaceDietProfile(ctx.playerRace);
    if (dp.kind === 'carnivore') {
      body += ` Being an awakened {playerRaceName}, fresh hunted carcasses and raw cuts suit you best — no surprise you skip bakery loaves!`;
    } else if (dp.kind === 'herbivore') {
      body += ` As a strict herbivore {playerRaceName}, crisp berries, orchard apples, winter cabbages, and sunleaf herbs are your finest feast.`;
    } else if (dp.kind === 'undead_ascetic') {
      body += ` Mortal stews mean little to Risen Skeletons, {player} — Bleached Bone Shards, Night-Moss, and Mana Vials keep your marrow standing!`;
    } else if (dp.kind === 'slime_absorb') {
      body += ` For an Azure Slime, pure Mana Gel, berries, glowcaps, and honey absorb right into your core!`;
    }
  } else if ((intent === 'rumors' || intent === 'town_local' || intent === 'factions' || intent === 'isekai_origin') && rng() < 0.55) {
    const livingReact = buildLivingWorldReaction(ctx, rng);
    if (livingReact) body += ` ${livingReact}`;
  }

  // Occasional warm archetype farewell closing
  if (intent === 'farewell' && !isNamedNpc && rng() < 0.45) {
    body = `${body} ${pickFrom(archMeta.farewellClose, rng)}`;
  }

  // Tavern cheer flavor overlay
  let mood = ctx.isAtTavern && intent !== 'insult_threat' && intent !== 'undead_combat' ? 'Merry' : pool.mood;
  if (ctx.faction === 'patron' && intent === 'generic') {
    const patronLines = [
      'Even silent questions flicker before the Hearth, {player}. Speak of the provinces, mythical guardians, your rebirth, or the task before you.',
      'Your mortal strength grows steady at Level {level}. Ask what counsel you need, and let the ember guide your road.',
    ];
    const pp = pickFresh('patron_gen', patronLines, recent, rng);
    body = pp.text;
    mood = 'Solemn';
  }

  // Occasionally surface a natural quest/trade nudge on town/rumor/combat chats (without spamming)
  let bonusQuest: DMDialogueResponse['questOffer'] = null;
  let bonusTrade: DMDialogueResponse['tradeOffer'] = null;
  let bonusRecruit = false;
  if ((intent === 'rumors' || intent === 'town_local' || intent === 'undead_combat') && rng() < 0.14) {
    bonusQuest = offers.createQuest();
    bonusQuest.rewardGold = Math.max(1200, Math.round(bonusQuest.rewardGold * 0.72));
    body += ' Speaking of which, I pinned a task below if you’re willing to look into it.';
  } else if (ctx.canTrade && (intent === 'crafting_forge' || intent === 'cooking_brew') && rng() < 0.12) {
    bonusTrade = offers.createTrade();
    if (bonusTrade) body += ' I even put a small supply offer on the counter below if you need it.';
  } else if (ctx.canRecruit && (tier === 'friendly' || tier === 'honored' || tier === 'exalted') && intent === 'personal_life' && rng() < 0.25) {
    bonusRecruit = true;
    body += ' Honestly, if your stronghold ever needs another reliable pair of hands, I’d be glad to join you.';
  }

  const skipPrefix =
    intent === 'greeting' ||
    intent === 'farewell' ||
    intent === 'compliment_thanks' ||
    intent === 'insult_threat' ||
    intent === 'joke_story' ||
    intent === 'tavern_social';
  const prefix = skipPrefix ? '' : pickFrom(STANDING_PREFIX[tier], rng);

  return buildResult(`${prefix}${body}`, mood, intent, p.id, {
    questOffer: bonusQuest,
    tradeOffer: bonusTrade,
    willingToJoin: bonusRecruit,
  });
}

// ============================================================================
// ELDER COURIER RAVEN / PIGEON QUICK PROMPTS
// ============================================================================
const ELDER_RAVEN_PROMPT_POOL: string[] = [
  'Report town shortages and caravan status.',
  'Are roads safe from undead and raiders today?',
  'Any sightings of mythical creatures nearby?',
  'Heard any rumors from neighboring provinces?',
  'How are the harvests and weather holding up?',
  'Prepare trade surplus for our stronghold.',
  'What quests or threats need attention around town?',
  'Send word on guild standing and market prices.',
  'Are folks staying warm and well-fed at the tavern?',
];

export function getElderRavenPrompts(townName: string, seedOffset = 0): string[] {
  const start = hashSeed(townName) + seedOffset * 3;
  return rotateSlice(ELDER_RAVEN_PROMPT_POOL, 4, start);
}

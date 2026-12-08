import {
  CharacterGender,
  CharacterSave,
  FactionId,
  NpcIntroStyle,
  NpcRecognitionTier,
  NpcRelationship,
  PlayableOriginKind,
  Quest,
  QuestResolutionChoice,
  RaceId,
  SettlementLawRecord,
  WorldBalance,
  WorldConsequences,
  WorldNPC,
} from '../types/game';
import { getOriginKindForRace } from './catalog';
import { FACTION_DETAILS } from './isekaiSaga';

// ============================================================================
// 1. LIVING WORLD BALANCE (-100 .. +100 on three interlocking realm axes)
// ============================================================================

export function createDefaultWorldBalance(): WorldBalance {
  return {
    orderChaos: 0,
    mercyRuthless: 0,
    mortalWildborn: 0,
  };
}

export function clampBalanceAxis(v: number): number {
  return Math.max(-100, Math.min(100, Math.round(v)));
}

export function ensureWorldBalance(consequences?: WorldConsequences): WorldBalance {
  const b = consequences?.worldBalance;
  return {
    orderChaos: clampBalanceAxis(b?.orderChaos ?? 0),
    mercyRuthless: clampBalanceAxis(b?.mercyRuthless ?? 0),
    mortalWildborn: clampBalanceAxis(b?.mortalWildborn ?? 0),
  };
}

export function applyWorldBalanceShift(
  current: WorldBalance,
  shift?: Partial<WorldBalance>
): WorldBalance {
  if (!shift) return { ...current };
  return {
    orderChaos: clampBalanceAxis(current.orderChaos + (shift.orderChaos ?? 0)),
    mercyRuthless: clampBalanceAxis(current.mercyRuthless + (shift.mercyRuthless ?? 0)),
    mortalWildborn: clampBalanceAxis(current.mortalWildborn + (shift.mortalWildborn ?? 0)),
  };
}

export interface WorldBalanceSummary {
  balance: WorldBalance;
  eraTag: string;
  orderLabel: string;
  mercyLabel: string;
  kinLabel: string;
  /** Subtle multiplier on market prices driven by Mercy/Order. */
  priceMult: number;
  /** Subtle multiplier on bounty coin rewards driven by Ruthless/Chaos. */
  bountyGoldMult: number;
  /** Subtle multiplier on hostile frontier spawn rate driven by Order vs Chaos. */
  hostileSpawnMult: number;
  /** Brief plain-English gameplay effects of current balance. */
  activeEffects: string[];
}

export function getWorldBalanceSummary(raw?: WorldBalance): WorldBalanceSummary {
  const b: WorldBalance = {
    orderChaos: clampBalanceAxis(raw?.orderChaos ?? 0),
    mercyRuthless: clampBalanceAxis(raw?.mercyRuthless ?? 0),
    mortalWildborn: clampBalanceAxis(raw?.mortalWildborn ?? 0),
  };

  const orderLabel =
    b.orderChaos >= 45
      ? 'Iron Order'
      : b.orderChaos >= 15
        ? 'Lawful Calm'
        : b.orderChaos <= -45
          ? 'Unbound Chaos'
          : b.orderChaos <= -15
            ? 'Shadowed Drift'
            : 'Balanced';

  const mercyLabel =
    b.mercyRuthless >= 45
      ? 'Radiant Mercy'
      : b.mercyRuthless >= 15
        ? 'Kindred Grace'
        : b.mercyRuthless <= -45
          ? 'Iron Dominion'
          : b.mercyRuthless <= -15
            ? 'Grim Pragmatism'
            : 'Balanced';

  const kinLabel =
    b.mortalWildborn >= 45
      ? 'Crown Ascendant'
      : b.mortalWildborn >= 15
        ? 'Kingdom Favor'
        : b.mortalWildborn <= -45
          ? 'Wildborn Rising'
          : b.mortalWildborn <= -15
            ? 'Warren Favor'
            : 'Equilibrium';

  let eraTag = 'Fragile Equilibrium';
  const maxAbs = Math.max(Math.abs(b.orderChaos), Math.abs(b.mercyRuthless), Math.abs(b.mortalWildborn));
  if (maxAbs >= 20) {
    if (b.orderChaos >= 35 && b.mercyRuthless >= 25) eraTag = 'Dawn of Law & Mercy';
    else if (b.orderChaos >= 35 && b.mercyRuthless <= -25) eraTag = 'Iron-Fisted Dominion';
    else if (b.orderChaos <= -35 && b.mercyRuthless <= -25) eraTag = 'Age of Ash & Blades';
    else if (b.mortalWildborn <= -35) eraTag = 'Ascendancy of Free Warrens';
    else if (b.mortalWildborn >= 35) eraTag = 'Banner of Mortal Crowns';
    else if (b.mercyRuthless >= 35) eraTag = 'Sanctuary of Compassion';
    else if (b.mercyRuthless <= -35) eraTag = 'Reign of Grim Necessity';
    else if (b.orderChaos <= -25) eraTag = 'Twilight of Smugglers & Wilds';
    else if (b.orderChaos >= 25) eraTag = 'Steady Watchfires';
    else if (b.mortalWildborn <= -20) eraTag = 'Echo of Fang & Root';
    else if (b.mortalWildborn >= 20) eraTag = 'Mortal Hearthlight';
  }

  // Meaningful yet fair world modifiers
  let priceMult = 1.0;
  if (b.mercyRuthless >= 35) priceMult -= 0.08;
  else if (b.mercyRuthless >= 15) priceMult -= 0.04;
  else if (b.mercyRuthless <= -35) priceMult += 0.1;
  else if (b.mercyRuthless <= -15) priceMult += 0.05;

  let bountyGoldMult = 1.0;
  if (b.mercyRuthless <= -30) bountyGoldMult += 0.14;
  else if (b.mercyRuthless <= -12) bountyGoldMult += 0.06;
  if (b.orderChaos <= -30) bountyGoldMult += 0.08;

  let hostileSpawnMult = 1.0;
  if (b.orderChaos >= 40) hostileSpawnMult = 0.86;
  else if (b.orderChaos >= 18) hostileSpawnMult = 0.93;
  else if (b.orderChaos <= -40) hostileSpawnMult = 1.15;
  else if (b.orderChaos <= -18) hostileSpawnMult = 1.08;

  const activeEffects: string[] = [];
  if (hostileSpawnMult < 1) {
    activeEffects.push(`High Order deters frontier threats (${Math.round((1 - hostileSpawnMult) * 100)}% fewer spawns)`);
  } else if (hostileSpawnMult > 1) {
    activeEffects.push(`Rising Chaos stirs wilder roads (+${Math.round((hostileSpawnMult - 1) * 100)}% hostile spawns)`);
  }
  if (priceMult < 1) {
    activeEffects.push(`Merciful renown eases market prices (${Math.round((1 - priceMult) * 100)}% off)`);
  } else if (priceMult > 1) {
    activeEffects.push(`Ruthless reputation drives up merchant markups (+${Math.round((priceMult - 1) * 100)}%)`);
  }
  if (bountyGoldMult > 1) {
    activeEffects.push(`Feared & shadowy deeds boost quest coin payouts (+${Math.round((bountyGoldMult - 1) * 100)}%)`);
  }
  if (b.mortalWildborn <= -25) {
    activeEffects.push('Free Warrens grow bolder — monster kin warm faster to introductions');
  } else if (b.mortalWildborn >= 25) {
    activeEffects.push('Mortal settlements rally behind watchfires — town elders welcome your counsel');
  }
  if (activeEffects.length === 0) {
    activeEffects.push('The three scales sit near equilibrium — your quest choices will tip the realm.');
  }

  return {
    balance: b,
    eraTag,
    orderLabel,
    mercyLabel,
    kinLabel,
    priceMult,
    bountyGoldMult,
    hostileSpawnMult,
    activeEffects,
  };
}

export function formatBalanceShiftTags(shift?: Partial<WorldBalance>): string[] {
  if (!shift) return [];
  const tags: string[] = [];
  if (shift.orderChaos && shift.orderChaos !== 0) {
    tags.push(shift.orderChaos > 0 ? `+${shift.orderChaos} Order` : `+${Math.abs(shift.orderChaos)} Chaos`);
  }
  if (shift.mercyRuthless && shift.mercyRuthless !== 0) {
    tags.push(
      shift.mercyRuthless > 0 ? `+${shift.mercyRuthless} Mercy` : `+${Math.abs(shift.mercyRuthless)} Ruthless`
    );
  }
  if (shift.mortalWildborn && shift.mortalWildborn !== 0) {
    tags.push(
      shift.mortalWildborn > 0 ? `+${shift.mortalWildborn} Mortal` : `+${Math.abs(shift.mortalWildborn)} Wildborn`
    );
  }
  return tags;
}

// ============================================================================
// 2. PER-TOWN DEFENSE TRACKING (Fixes unearned village stipends!)
// ============================================================================

export const DEFENDER_STIPEND_MIN_REP = 80;
export const DEFENDER_STIPEND_MIN_KILLS = 5;
export const DEFENDER_STIPEND_MIN_EVENTS = 1;

export interface TownDefenseStatus {
  townName: string;
  kills: number;
  eventsOrQuests: number;
  defended: boolean;
  decreeAwarded: boolean;
}

export function getTownDefenseStatus(
  townName: string,
  consequences?: WorldConsequences
): TownDefenseStatus {
  const kills = consequences?.defendedTownKills?.[townName] ?? 0;
  const eventsOrQuests = consequences?.defendedTownEvents?.[townName] ?? 0;
  const decreeAwarded = Boolean(consequences?.decreeAwardedTowns?.includes(townName));
  return {
    townName,
    kills,
    eventsOrQuests,
    defended: kills >= DEFENDER_STIPEND_MIN_KILLS || eventsOrQuests >= DEFENDER_STIPEND_MIN_EVENTS,
    decreeAwarded,
  };
}

export function hasPlayerDefendedTown(
  townName: string,
  consequences?: WorldConsequences
): boolean {
  return getTownDefenseStatus(townName, consequences).defended;
}

// ============================================================================
// 3. HERO ADDRESSING (Race + Gender reactivity for true isekai tone)
// ============================================================================

export interface HeroAddressTokens {
  isFemale: boolean;
  honorific: string;      // "my lady" / "my lord"
  casual: string;         // "lass" / "lad"
  kin: string;            // "sister" / "brother"
  formal: string;         // "madam" / "sir"
  raceLabel: string;      // "Elf", "Goblin", "Dire Wolf", ...
  originKind: PlayableOriginKind;
  isMonster: boolean;
  isAnimal: boolean;
  raceFlavorPrefix: string;
}

const RACE_DISPLAY: Record<RaceId, string> = {
  human: 'Human',
  elf: 'Elf',
  dwarf: 'Dwarf',
  ashborn: 'Ashborn',
  goblin: 'Goblin',
  orc: 'Orc',
  slime: 'Azure Slime',
  kobold: 'Kobold',
  skeleton: 'Risen Skeleton',
  wolf: 'Wolf',
  bear: 'Bear',
  deer: 'Stag',
  crow: 'Crow',
};

export function getHeroAddressTokens(
  race: RaceId = 'human',
  gender: CharacterGender = 'male'
): HeroAddressTokens {
  const isFemale = gender === 'female';
  const originKind = getOriginKindForRace(race);
  const isMonster = originKind === 'monster';
  const isAnimal = originKind === 'animal';
  const raceLabel =
    race === 'deer' ? (isFemale ? 'Doe' : 'Stag') : RACE_DISPLAY[race] ?? 'Wayfarer';

  let raceFlavorPrefix = '';
  if (race === 'elf') raceFlavorPrefix = 'keen-eyed elf';
  else if (race === 'dwarf') raceFlavorPrefix = 'stout dwarf';
  else if (race === 'ashborn') raceFlavorPrefix = 'ember-veined ashborn';
  else if (race === 'orc') raceFlavorPrefix = 'tusked warrior';
  else if (race === 'goblin') raceFlavorPrefix = 'sharp-witted goblin';
  else if (race === 'kobold') raceFlavorPrefix = 'tunnel-born kobold';
  else if (race === 'slime') raceFlavorPrefix = 'luminous slime';
  else if (race === 'skeleton') raceFlavorPrefix = 'sovereign bone-walker';
  else if (race === 'wolf') raceFlavorPrefix = isFemale ? 'she-wolf' : 'lone wolf';
  else if (race === 'bear') raceFlavorPrefix = 'great bear';
  else if (race === 'deer') raceFlavorPrefix = isFemale ? 'silver doe' : 'crowned stag';
  else if (race === 'crow') raceFlavorPrefix = 'omen-crow';
  else raceFlavorPrefix = isFemale ? 'traveler' : 'wayfarer';

  return {
    isFemale,
    honorific: isAnimal ? 'wild spirit' : isFemale ? 'my lady' : 'my lord',
    casual: isAnimal ? 'beast' : isFemale ? 'lass' : 'lad',
    kin: isAnimal ? 'kindred' : isFemale ? 'sister' : 'brother',
    formal: isAnimal ? 'spirit' : isFemale ? 'madam' : 'sir',
    raceLabel,
    originKind,
    isMonster,
    isAnimal,
    raceFlavorPrefix,
  };
}

// ============================================================================
// 4. NPC FIRST-MEETING INTRODUCTIONS & FAME / INFAMY RECOGNITION
// ============================================================================

export function isNpcIntroduced(
  npc: Pick<WorldNPC, 'faction'>,
  relation?: NpcRelationship
): boolean {
  // Aurelion (the patron who summoned you) already knows you
  if (npc.faction === 'patron') return true;
  if (!relation) return false;
  if (relation.introduced === true) return true;
  if (relation.introduced === false) return false;
  // Backward-compatibility for existing pre-update saves: only treat as introduced
  // if the player clearly already interacted with this NPC.
  return (
    relation.married ||
    relation.affinity !== 0 ||
    relation.romance > 0 ||
    relation.duelsWon > 0 ||
    relation.duelsLost > 0 ||
    relation.chatsToday > 0 ||
    relation.giftsToday > 0 ||
    (relation.questsCompletedForNpc ?? 0) > 0
  );
}

export interface NpcRecognitionResult {
  tier: NpcRecognitionTier;
  recognizedOnSight: boolean;
  isInfamous: boolean;
  isFamous: boolean;
  badgeLabel: string;
  badgeColor: string;
  reason: string;
  score: number;
}

export function evaluateNpcRecognition(params: {
  npc: Pick<WorldNPC, 'factionId' | 'faction' | 'townName' | 'race'>;
  character: Pick<CharacterSave, 'name' | 'race' | 'gender' | 'stats' | 'factions' | 'allegianceFaction' | 'guildPoints'>;
  consequences?: WorldConsequences;
  lawRecord?: SettlementLawRecord;
  day?: number;
}): NpcRecognitionResult {
  const { npc, character, consequences, lawRecord, day = 1 } = params;
  const fRep = character.factions[npc.factionId] ?? 0;
  const maxFactionRep = Math.max(0, ...Object.values(character.factions).map((v) => v ?? 0));
  const minFactionRep = Math.min(0, ...Object.values(character.factions).map((v) => v ?? 0));
  const bounty = lawRecord?.bountyCopper ?? 0;
  const isBanished = Boolean(lawRecord?.banishedUntilDay && lawRecord.banishedUntilDay > day);
  const innocents = consequences?.innocentsSlain ?? 0;
  const demonSlain = consequences?.demonKingSlain ?? 0;
  const questsDone = consequences?.questsCompletedTotal ?? 0;
  const townDef = npc.townName ? getTownDefenseStatus(npc.townName, consequences) : null;
  const balance = ensureWorldBalance(consequences);
  const npcFactionName = FACTION_DETAILS[npc.factionId]?.shortName ?? npc.factionId;

  // Infamy evaluation takes precedence when local law / bloodshed is acute
  const infamyScore =
    (isBanished ? 65 : 0) +
    (bounty >= 300 ? 60 : bounty >= 100 ? 32 : bounty > 0 ? 12 : 0) +
    innocents * 34 +
    (fRep <= -50 ? 48 : fRep <= -20 ? 28 : fRep < 0 ? 14 : 0) +
    (balance.mercyRuthless <= -50 ? 22 : balance.mercyRuthless <= -25 ? 10 : 0) +
    (minFactionRep <= -60 ? 12 : 0);

  // Underworld/Shadow/Horde NPCs admire notoriety rather than panic unless it's against THEM
  const isUnderworldNpc = npc.factionId === 'shadow_veil' || npc.factionId === 'ashen_order';
  const personallyHated = fRep <= -20 || isBanished || bounty >= 300;

  if (infamyScore >= 75 && (!isUnderworldNpc || personallyHated)) {
    const reason = isBanished
      ? `Banished outlaw of ${npc.townName ?? 'this settlement'}`
      : bounty >= 300
        ? `Wanted outlaw with a heavy bounty (${bounty}c)`
        : innocents >= 2
          ? `Feared killer linked to ${innocents} slain villagers`
          : `Despised enemy of ${npcFactionName}`;
    return {
      tier: 'dreaded',
      recognizedOnSight: true,
      isInfamous: true,
      isFamous: false,
      badgeLabel: 'Recognized · Dreaded',
      badgeColor: '#f06b60',
      reason,
      score: -infamyScore,
    };
  }

  if (infamyScore >= 42 && (!isUnderworldNpc || personallyHated)) {
    const reason =
      bounty >= 100
        ? `Posted on ${npc.townName ?? 'the town'}'s wanted board`
        : fRep <= -20
          ? `Known rival of ${npcFactionName}`
          : innocents >= 1
            ? 'Rumored to have spilled innocent blood'
            : 'Whispers speak of your ruthless deeds';
    return {
      tier: 'notorious',
      recognizedOnSight: true,
      isInfamous: true,
      isFamous: false,
      badgeLabel: 'Recognized · Notorious',
      badgeColor: '#eb9654',
      reason,
      score: -infamyScore,
    };
  }

  // Fame evaluation
  const fameScore =
    demonSlain * 90 +
    (townDef?.decreeAwarded ? 55 : townDef?.defended ? 36 : 0) +
    (fRep >= 150 ? 75 : fRep >= 80 ? 52 : fRep >= 45 ? 26 : fRep >= 25 ? 12 : 0) +
    (character.allegianceFaction === npc.factionId ? 15 : 0) +
    Math.min(30, questsDone * 4) +
    Math.min(25, Math.floor((character.guildPoints ?? 0) / 10)) +
    Math.min(18, Math.max(0, (character.stats.level - 5) * 2)) +
    (maxFactionRep >= 150 ? 22 : maxFactionRep >= 100 ? 10 : 0);

  if (fameScore >= 95) {
    const reason =
      demonSlain > 0
        ? 'Slayer of Demon King Malgorth'
        : fRep >= 150
          ? `Exalted champion of ${npcFactionName}`
          : townDef?.decreeAwarded
            ? `Honored Protector of ${npc.townName}`
            : 'Living legend across the five provinces';
    return {
      tier: 'legend',
      recognizedOnSight: true,
      isInfamous: false,
      isFamous: true,
      badgeLabel: 'Recognized · Legend',
      badgeColor: '#ffd978',
      reason,
      score: fameScore,
    };
  }

  if (fameScore >= 52) {
    const reason = townDef?.defended
      ? `Defender who shed blood for ${npc.townName}`
      : fRep >= 80
        ? `Honored name among ${npcFactionName}`
        : `Renowned Lv.${character.stats.level} adventurer`;
    return {
      tier: 'famed',
      recognizedOnSight: true,
      isInfamous: false,
      isFamous: true,
      badgeLabel: 'Recognized · Famed',
      badgeColor: '#86e09c',
      reason,
      score: fameScore,
    };
  }

  if (infamyScore >= 20) {
    return {
      tier: 'suspect',
      recognizedOnSight: false,
      isInfamous: true,
      isFamous: false,
      badgeLabel: 'Eyeing Suspiciously',
      badgeColor: '#d9a45b',
      reason: bounty > 0 ? 'Unpaid minor fine on record' : 'Strangers whisper nervously about your methods',
      score: -infamyScore,
    };
  }

  if (fameScore >= 26) {
    return {
      tier: 'rumored',
      recognizedOnSight: false,
      isInfamous: false,
      isFamous: true,
      badgeLabel: 'Rumored Traveler',
      badgeColor: '#9fd0f5',
      reason: 'Folks have heard a tale or two, though few know your face yet',
      score: fameScore,
    };
  }

  return {
    tier: 'unknown',
    recognizedOnSight: false,
    isInfamous: false,
    isFamous: false,
    badgeLabel: 'Unintroduced Stranger',
    badgeColor: '#b8a890',
    reason: 'You have never met and your name has not reached them yet',
    score: 0,
  };
}

export function buildFirstMeetingGreeting(params: {
  npc: Pick<WorldNPC, 'name' | 'roleTitle' | 'occupation' | 'townName' | 'factionId' | 'race'>;
  playerName: string;
  playerRace: RaceId;
  playerGender: CharacterGender;
  recognition: NpcRecognitionResult;
  sameTownDefended?: boolean;
}): { text: string; mood: string } {
  const { npc, playerName, playerRace, playerGender, recognition } = params;
  const addr = getHeroAddressTokens(playerRace, playerGender);
  const town = npc.townName ?? 'these parts';
  const roleLower = (npc.roleTitle || npc.occupation || 'townsperson').toLowerCase();
  const isMonsterNpc = npc.factionId === 'monster_horde';

  if (recognition.tier === 'dreaded') {
    return {
      mood: 'terrified',
      text: addr.isAnimal
        ? `*Steps back sharply, gripping a tool.* Wait—I know those eyes from the tavern warnings! You're the dreaded ${addr.raceLabel} they call ${playerName}! Stay back!`
        : `*Freezes and steps back a pace.* Gods above... you're ${playerName}. ${recognition.reason}. Don't think ${town} hasn't seen your likeness—speak your piece quickly and keep your hands where I can see them.`,
    };
  }
  if (recognition.tier === 'notorious') {
    return {
      mood: 'wary',
      text: isMonsterNpc
        ? `*Narrows eyes with a crooked grin.* Hah—you're ${playerName}, yeah? ${recognition.reason}. Bold of a ${addr.raceFlavorPrefix} to stroll into ${town}. What do you want?`
        : `*Frowns, sizing you up from head to boot.* Hold on—I know that face. ${playerName}, isn't it? ${recognition.reason}. I'm only a ${roleLower}, and I want no trouble here.`,
    };
  }
  if (recognition.tier === 'legend') {
    return {
      mood: 'awestruck',
      text: addr.isAnimal
        ? `*Bows low in quiet reverence.* By the First Flame... the great ${addr.raceLabel}, ${playerName}! ${recognition.reason}. Never did a humble ${roleLower} dream of standing beside a legend.`
        : `*Blinks twice, then straightens with a deep bow.* Wait—you're ${playerName}! ${recognition.reason}! Even in ${town} every hearthfire echoes your name, ${addr.honorific}. Please, I am ${npc.name}, ${npc.roleTitle}.`,
    };
  }
  if (recognition.tier === 'famed') {
    return {
      mood: 'impressed',
      text: addr.isAnimal
        ? `*Lowers shoulders respectfully.* You're ${playerName}, the famed ${addr.raceLabel}! ${recognition.reason}. You are welcome near my station in ${town}.`
        : `*Eyes widen warmly.* Hang on—you're ${playerName}, aren't you? ${recognition.reason}! Word travels fast through ${town}, ${addr.casual}. Good to finally put a face to the name—I'm ${npc.name}.`,
    };
  }
  if (recognition.tier === 'suspect') {
    return {
      mood: 'guarded',
      text: `Can't say I know you, ${addr.casual}—though folk in ${town} have been glancing over their shoulders lately. Who are you, and what brings a ${addr.raceFlavorPrefix} to a ${roleLower}?`,
    };
  }
  if (recognition.tier === 'rumored') {
    return {
      mood: 'curious',
      text: `Hmm, a new face in ${town}—wait, are you the ${addr.raceFlavorPrefix} travelers mentioned at the tavern? We haven't properly met yet. What do they call you?`,
    };
  }

  // Completely unknown stranger
  if (addr.isAnimal) {
    return {
      mood: 'startled',
      text: `*Watches cautiously without reaching for a blade.* A wild ${addr.raceLabel} right inside ${town}... You've got sharp, thinking eyes. Easy now—I'm only a ${roleLower}.`,
    };
  }
  if (addr.isMonster && !isMonsterNpc) {
    return {
      mood: 'cautious',
      text: `*Tenses slightly, studying your stance.* Don't see many ${addr.raceLabel} folk walk up peacefully in ${town}. We haven't met—give me a name before we speak business, ${addr.casual}.`,
    };
  }
  if (!addr.isMonster && isMonsterNpc) {
    return {
      mood: 'curious',
      text: `*Sniffs the air and tilts head.* Smoothskin stranger in ${town}! Never seen your face round our fires before. Speak your name, ${addr.raceFlavorPrefix}, so the warren knows who stands here.`,
    };
  }
  return {
    mood: 'neutral',
    text: `Don't believe we've met, ${addr.casual}. Always good to know who's walking through ${town}—I'm a local ${roleLower}. Care to introduce yourself?`,
  };
}

export interface IntroOption {
  style: 'polite' | 'humble' | 'bold' | 'guarded';
  label: string;
  line: string;
  effectHint: string;
}

export function getIntroductionOptions(params: {
  playerName: string;
  playerRace: RaceId;
  playerGender: CharacterGender;
  playerTitle?: string;
  recognition: NpcRecognitionResult;
}): IntroOption[] {
  const { playerName, playerRace, playerGender, playerTitle, recognition } = params;
  const addr = getHeroAddressTokens(playerRace, playerGender);
  const titleBit = playerTitle ? `, ${playerTitle}` : '';

  if (addr.isAnimal) {
    return [
      {
        style: 'polite',
        label: 'Calm Bow',
        line: `*Lower your head peacefully to show you mean no harm as ${playerName}.*`,
        effectHint: '+Affinity · +Order',
      },
      {
        style: 'humble',
        label: 'Gentle Approach',
        line: `*Keep your distance and offer a quiet, non-threatening gesture.*`,
        effectHint: '+Affinity · +Mercy',
      },
      {
        style: 'bold',
        label: 'Proud Stance',
        line: `*Stand tall and meet their eyes like an apex spirit of the wilds.*`,
        effectHint: '+Respect (bold/warren) · +Wildborn',
      },
      {
        style: 'guarded',
        label: 'Watch Silently',
        line: `*Say nothing, letting your calm gaze speak for itself.*`,
        effectHint: 'Neutral · Cautious',
      },
    ];
  }

  if (recognition.isInfamous && recognition.recognizedOnSight) {
    return [
      {
        style: 'humble',
        label: 'Defuse & Make Amends',
        line: `"I'm ${playerName}. The tales are harsh, but I'm not here to harm anyone in your town."`,
        effectHint: '+Affinity · +Mercy',
      },
      {
        style: 'polite',
        label: 'Calm & Civil',
        line: `"${playerName}, at your service. Let my actions here speak louder than rumors."`,
        effectHint: '+Affinity · +Order',
      },
      {
        style: 'bold',
        label: 'Lean Into Infamy',
        line: `"Then you already know ${playerName} isn't someone to cross. Deal fairly and we're fine."`,
        effectHint: '-Civic / +Shadow Affinity · +Ruthless',
      },
      {
        style: 'guarded',
        label: 'Keep It Short',
        line: `"Yes, ${playerName}. I'm only here on business."`,
        effectHint: 'Neutral · +Chaos',
      },
    ];
  }

  if (recognition.isFamous && recognition.recognizedOnSight) {
    return [
      {
        style: 'humble',
        label: 'Stay Humble',
        line: `"Just ${playerName}—folk exaggerate the tales. Glad to meet you properly."`,
        effectHint: '+High Affinity · +Mercy',
      },
      {
        style: 'polite',
        label: 'Formal Greeting',
        line: `"Well met. I am ${playerName}${titleBit}. Thank you for the warm welcome."`,
        effectHint: '+Affinity · +Order',
      },
      {
        style: 'bold',
        label: 'Accept the Praise',
        line: `"Every word is true! ${playerName}${titleBit}, ready for the next big contract."`,
        effectHint: '+Affinity (bold NPCs) · +Ruthless',
      },
      {
        style: 'guarded',
        label: 'Low Profile',
        line: `"Keep my name quiet if you would—I travel lighter without crowds."`,
        effectHint: '+Small Affinity · +Chaos',
      },
    ];
  }

  return [
    {
      style: 'polite',
      label: 'Polite Introduction',
      line: `"Well met! My name is ${playerName}${titleBit}, a traveling ${addr.raceLabel}. And you are?"`,
      effectHint: '+Affinity · +Order',
    },
    {
      style: 'humble',
      label: 'Humble Wayfarer',
      line: `"Just call me ${playerName}. I'm passing through looking to lend a hand where I can."`,
      effectHint: '+Affinity · +Mercy',
    },
    {
      style: 'bold',
      label: 'Confident & Bold',
      line: `"Remember the name ${playerName}${titleBit}—before long every tavern will know it."`,
      effectHint: 'Strong reaction · Varies by faction',
    },
    {
      style: 'guarded',
      label: 'Brief & Guarded',
      line: `"You can call me ${playerName}. I prefer to keep my past to myself."`,
      effectHint: 'Neutral · Shadow respect',
    },
  ];
}

export function resolveNpcIntroduction(params: {
  npc: Pick<WorldNPC, 'name' | 'roleTitle' | 'occupation' | 'townName' | 'factionId'>;
  style: 'polite' | 'humble' | 'bold' | 'guarded';
  playerName: string;
  playerRace: RaceId;
  playerGender: CharacterGender;
  recognition: NpcRecognitionResult;
  worldBalance: WorldBalance;
}): {
  affinityDelta: number;
  balanceShift: Partial<WorldBalance>;
  introStyle: NpcIntroStyle;
  reply: string;
  mood: string;
} {
  const { npc, style, playerName, playerRace, playerGender, recognition, worldBalance } = params;
  const addr = getHeroAddressTokens(playerRace, playerGender);
  const isRoughFaction =
    npc.factionId === 'monster_horde' ||
    npc.factionId === 'shadow_veil' ||
    npc.factionId === 'iron_syndicate';
  const isCivic =
    npc.factionId === 'hearthwardens' ||
    npc.factionId === 'dawnblade' ||
    npc.factionId === 'guild';
  const mercyBonus = worldBalance.mercyRuthless >= 25 ? 2 : 0;
  const wildbornBonus =
    npc.factionId === 'monster_horde' && worldBalance.mortalWildborn <= -20 ? 3 : 0;

  let affinityDelta = 0;
  let balanceShift: Partial<WorldBalance> = {};
  let reply = '';
  let mood = 'friendly';

  if (style === 'polite') {
    affinityDelta = (isCivic ? 7 : 5) + mercyBonus + wildbornBonus;
    balanceShift = { orderChaos: 2 };
    mood = recognition.isInfamous ? 'cautious' : 'warm';
    reply = recognition.isInfamous
      ? `"Fair enough, ${playerName}. I'm ${npc.name}, ${npc.roleTitle}. Mind the local laws and I'll judge you by what you do today."`
      : `"A pleasure, ${playerName}! I'm ${npc.name}, ${npc.roleTitle} here. Good manners still mean something out on the frontier."`;
  } else if (style === 'humble') {
    affinityDelta = (recognition.isFamous ? 10 : recognition.isInfamous ? 6 : 6) + mercyBonus + wildbornBonus;
    balanceShift = { mercyRuthless: 2 };
    mood = 'warm';
    reply = recognition.isFamous
      ? `"Ha—a true ${addr.isFemale ? 'heroine' : 'hero'} with both boots on the ground! I'm ${npc.name}. Ask if you ever need work or supplies, ${playerName}."`
      : recognition.isInfamous
        ? `"*Exhales slowly.* Well... everyone deserves a chance to mend their name. I'm ${npc.name}. Help folks around here and the whispers will fade."`
        : `"We can always use another willing pair of hands, ${playerName}. I'm ${npc.name}, ${npc.roleTitle}. Make yourself welcome."`;
  } else if (style === 'bold') {
    if (recognition.isInfamous) {
      affinityDelta = npc.factionId === 'shadow_veil' || npc.factionId === 'monster_horde' ? 6 : -7;
      balanceShift = { mercyRuthless: -3 };
      mood = affinityDelta > 0 ? 'amused' : 'intimidated';
      reply =
        affinityDelta > 0
          ? `"*Chuckles low.* Sharp teeth—I like it. Name's ${npc.name}. Folks like you make coin move fast."`
          : `"*Swallows hard.* Understood... I'm ${npc.name}. Just take what you came for and spare the innocent."`;
    } else if (isRoughFaction || npc.occupation === 'guard') {
      affinityDelta = 7 + wildbornBonus;
      balanceShift = { orderChaos: -1, mortalWildborn: addr.isMonster || addr.isAnimal ? -2 : 0 };
      mood = 'impressed';
      reply = `"Hah! Spine like forged steel—that's what survives out here, ${addr.casual}. I'm ${npc.name}, ${npc.roleTitle}. Let's see if your blade matches your tongue!"`;
    } else {
      affinityDelta = recognition.isFamous ? 5 : 2;
      balanceShift = { mercyRuthless: -1 };
      mood = 'amused';
      reply = `"Big words, ${playerName}! Still, I'd rather have a confident ${addr.raceFlavorPrefix} at the gate than a coward. I'm ${npc.name}."`;
    }
  } else {
    // guarded
    affinityDelta = npc.factionId === 'shadow_veil' || npc.factionId === 'ashen_order' ? 5 : 1;
    balanceShift = { orderChaos: -2 };
    mood = 'neutral';
    reply =
      npc.factionId === 'shadow_veil'
        ? `"Smart. Loose tongues end up in the mire. Call me ${npc.name}, ${playerName}."`
        : `"Fair enough—plenty of folk carry scars out here. I'm ${npc.name}, ${npc.roleTitle}. Let me know if you need anything, ${playerName}."`;
  }

  const introStyle: NpcIntroStyle = recognition.recognizedOnSight
    ? recognition.isFamous
      ? 'recognized_fame'
      : 'recognized_infamy'
    : style;

  return { affinityDelta, balanceShift, introStyle, reply, mood };
}

// ============================================================================
// 5. BRANCHING QUEST RESOLUTION CHOICES & WORLD CONSEQUENCES
// ============================================================================

export function buildQuestResolutionChoices(params: {
  factionId: FactionId;
  objectiveType: Quest['objectiveType'];
  title: string;
  giverName: string;
  townName?: string;
  baseRep: number;
  playerRace?: RaceId;
  playerGender?: CharacterGender;
  isNpcPersonal?: boolean;
}): QuestResolutionChoice[] {
  const {
    factionId,
    objectiveType,
    giverName,
    townName,
    baseRep,
    playerRace = 'human',
    playerGender = 'male',
    isNpcPersonal = false,
  } = params;
  const f = FACTION_DETAILS[factionId];
  const ally = f?.ally;
  const rival = f?.rival;
  const addr = getHeroAddressTokens(playerRace, playerGender);
  const place = townName ?? f?.shortName ?? 'the frontier';
  const rivalPenalty = Math.max(4, Math.round(baseRep * 0.35));
  const allyBonus = Math.max(4, Math.round(baseRep * 0.3));
  const slug = params.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 26);

  // Wild animal instinct resolutions (authentic, no mortal coin hoarding)
  if (addr.isAnimal) {
    return [
      {
        id: 'share_territory',
        label: 'Share the Spoils with the Glade',
        summary: 'Leave a portion for wandering creatures and nearby watchposts.',
        tone: 'wild',
        goldMult: 0,
        xpMult: 1.12,
        repDeltas: {
          verdant_circle: Math.round(baseRep * 0.45),
          hearthwardens: 5,
        },
        npcAffinityDelta: isNpcPersonal ? 10 : 0,
        balanceShift: { mercyRuthless: 6, mortalWildborn: -3 },
        worldFlag: `wild_shared_${slug}`,
        epilogueLine: `The groves around ${place} quiet with gratitude; scouts speak softly of the merciful ${addr.raceLabel}.`,
      },
      {
        id: 'claim_apex',
        label: 'Claim Apex Dominion',
        summary: 'Mark the ground as yours alone—rivals yield, monsters respect strength.',
        tone: 'kindred',
        goldMult: 0,
        xpMult: 1.25,
        repDeltas: {
          monster_horde: 8,
          hearthwardens: -4,
        },
        npcAffinityDelta: isNpcPersonal ? 3 : 0,
        balanceShift: { orderChaos: -5, mercyRuthless: -5, mortalWildborn: -7 },
        worldFlag: `wild_apex_${slug}`,
        epilogueLine: `Your scent marks the ridge past ${place}; lesser beasts give wide berth and warren scouts nod in respect.`,
      },
    ];
  }

  // Tailored faction / objective moral dilemmas
  if (factionId === 'shadow_veil') {
    return [
      {
        id: 'honor_veil',
        label: 'Deliver Cleanly to the Veil',
        summary: `Seal the job by broker's code. Shifts world toward Chaos; annoys ${rival ? FACTION_DETAILS[rival].shortName : 'the Guild'}.`,
        tone: 'shadow',
        goldMult: 1.2,
        xpMult: 1.0,
        repDeltas: {
          shadow_veil: 6,
          ...(rival ? { [rival]: -rivalPenalty } : {}),
        },
        npcAffinityDelta: isNpcPersonal ? 8 : 0,
        balanceShift: { orderChaos: -7, mercyRuthless: -4 },
        worldFlag: `veil_clean_${slug}`,
        epilogueLine: `${giverName} pockets the ledger with a silent smile. "Quiet hands earn fat purses, ${addr.casual}."`,
      },
      {
        id: 'skim_and_share',
        label: 'Slip Aid to Struggling Townfolk',
        summary: 'Take less coin personally and quietly divert surplus goods to needy families.',
        tone: 'noble',
        goldMult: 0.72,
        xpMult: 1.15,
        repDeltas: {
          hearthwardens: 8,
          shadow_veil: -4,
        },
        npcAffinityDelta: isNpcPersonal ? 6 : 0,
        balanceShift: { mercyRuthless: 7, orderChaos: -2 },
        townTreasuryDelta: 120,
        worldFlag: `veil_robin_${slug}`,
        epilogueLine: `By dawn loaves and lantern oil sit on doorsteps across ${place}. Nobody knows who left them—except ${giverName}, who shakes their head in grudging amusement.`,
      },
      {
        id: 'sell_ledger_guild',
        label: 'Tip Off the Guild Watch',
        summary: 'Hand copies of the route to civic wardens. Major Order shift & bounty relief, harsh Shadow Veil backlash.',
        tone: 'pragmatic',
        goldMult: 0.95,
        xpMult: 1.2,
        repDeltas: {
          guild: Math.round(baseRep * 0.8),
          shadow_veil: -Math.round(baseRep * 0.9),
        },
        npcAffinityDelta: isNpcPersonal ? -14 : 0,
        balanceShift: { orderChaos: 9, mercyRuthless: 2, mortalWildborn: 4 },
        bountyDelta: -100,
        worldFlag: `veil_betrayed_${slug}`,
        epilogueLine: `Watch patrols intercept a smuggling crate before dusk. The Guild praises your loyalty—while Shadow Veil eyes narrow.`,
      },
    ];
  }

  if (factionId === 'monster_horde') {
    return [
      {
        id: 'feast_free_warrens',
        label: 'Raise the Banner of the Free Warrens',
        summary: 'Dedicate the deed to Ironfang independence. Strengthens Wildborn balance & angers kingdom hardliners.',
        tone: 'kindred',
        goldMult: 1.05,
        xpMult: 1.1,
        repDeltas: {
          monster_horde: 8,
          ...(rival ? { [rival]: -rivalPenalty } : {}),
        },
        npcAffinityDelta: isNpcPersonal ? 10 : 0,
        balanceShift: { mortalWildborn: -8, orderChaos: -3 },
        worldFlag: `horde_banner_${slug}`,
        epilogueLine: `War-horns thunder through ${place}! ${giverName} slams a fist to chest: "Free kin remember what you bled for, ${addr.kin}!"`,
      },
      {
        id: 'open_truce_trade',
        label: 'Extend a Peace & Trade Offer',
        summary: 'Share credit with mortal scouts to prove warrens want fair trade, not slaughter.',
        tone: 'noble',
        goldMult: 0.9,
        xpMult: 1.15,
        repDeltas: {
          hearthwardens: 7,
          guild: 5,
          monster_horde: 2,
        },
        npcAffinityDelta: isNpcPersonal ? 7 : 0,
        balanceShift: { mercyRuthless: 7, mortalWildborn: 2, orderChaos: 3 },
        worldFlag: `horde_truce_${slug}`,
        epilogueLine: `A battered truce pennant flies beside the border stones. Both warren and village caravans breathe a little easier.`,
      },
      {
        id: 'demand_war_spoils',
        label: 'Demand Double Tribute Spoils',
        summary: 'Assert dominance through might. Extra coin now, colder trust and sharper ruthlessness.',
        tone: 'shadow',
        goldMult: 1.38,
        xpMult: 0.92,
        repDeltas: {
          monster_horde: -4,
          shadow_veil: 5,
        },
        npcAffinityDelta: isNpcPersonal ? -4 : 0,
        balanceShift: { mercyRuthless: -8, mortalWildborn: -5 },
        worldFlag: `horde_tribute_${slug}`,
        epilogueLine: `${giverName} snorts and tosses a heavy pouch at your boots. "Strong take what they claim. Don't expect favors for free next time."`,
      },
    ];
  }

  if (factionId === 'ashen_order') {
    return [
      {
        id: 'bind_barrow_ward',
        label: 'Seal the Wards to Keep the Dead Still',
        summary: 'Use the yield to stabilize restless barrows—respects the Coven while tempering dark power.',
        tone: 'pragmatic',
        goldMult: 1.0,
        xpMult: 1.1,
        repDeltas: {
          ashen_order: 6,
          verdant_circle: 4,
          dawnblade: -4,
        },
        npcAffinityDelta: isNpcPersonal ? 8 : 0,
        balanceShift: { orderChaos: 3, mercyRuthless: 3 },
        worldFlag: `ash_sealed_${slug}`,
        epilogueLine: `Pale mist settles quietly into the stones. ${giverName} inclines their hood: "Even bone deserves discipline, ${addr.casual}."`,
      },
      {
        id: 'feed_coven_altar',
        label: 'Channel Power to the Ash Altar',
        summary: 'Unleash raw necrotic tithe for higher pay & Coven standing; enrages the Dawnblade.',
        tone: 'shadow',
        goldMult: 1.3,
        xpMult: 1.12,
        repDeltas: {
          ashen_order: 12,
          dawnblade: -Math.max(8, rivalPenalty + 4),
          verdant_circle: -5,
        },
        npcAffinityDelta: isNpcPersonal ? 6 : 0,
        balanceShift: { orderChaos: -7, mercyRuthless: -7 },
        worldFlag: `ash_empowered_${slug}`,
        epilogueLine: `Violet embers surge skyward over ${place}. The Coven exalts your name, though Dawnblade bells toll a warning afar.`,
      },
    ];
  }

  if (factionId === 'verdant_circle') {
    return [
      {
        id: 'restore_grove',
        label: 'Return Tribute to the Living Grove',
        summary: 'Forego extra coin to nourish the soil and heal scarred wilds.',
        tone: 'wild',
        goldMult: 0.78,
        xpMult: 1.2,
        repDeltas: {
          verdant_circle: 10,
          ...(ally ? { [ally]: allyBonus } : {}),
          ashen_order: -rivalPenalty,
        },
        npcAffinityDelta: isNpcPersonal ? 11 : 0,
        balanceShift: { mercyRuthless: 7, mortalWildborn: -4, orderChaos: 2 },
        worldFlag: `verdant_restored_${slug}`,
        epilogueLine: `Fresh sprouts unfurl beside the stone markers. ${giverName} smiles softly: "The roots will remember your kindness, ${addr.kin}."`,
      },
      {
        id: 'harvest_for_market',
        label: 'Sell Surplus Tonics at Market',
        summary: 'Practical trade that lines your purse and supplies town healers.',
        tone: 'pragmatic',
        goldMult: 1.32,
        xpMult: 0.98,
        repDeltas: {
          guild: 6,
          verdant_circle: -3,
        },
        npcAffinityDelta: isNpcPersonal ? 2 : 0,
        balanceShift: { mortalWildborn: 5, mercyRuthless: -2 },
        townTreasuryDelta: 150,
        worldFlag: `verdant_traded_${slug}`,
        epilogueLine: `Crates of salves fill the stalls of ${place}. Merchants cheer the coin, though elders sigh at the trimmed canopy.`,
      },
    ];
  }

  if (objectiveType === 'kill' || objectiveType === 'slay_boss') {
    return [
      {
        id: 'merciful_watch',
        label: 'Honor the Fallen & Donate Bounty Share',
        summary: `Share a cut with ${place}'s watch and families. Higher standing, trust, and Mercy.`,
        tone: 'noble',
        goldMult: 0.78,
        xpMult: 1.15,
        repDeltas: {
          [factionId]: 8,
          ...(ally ? { [ally]: allyBonus } : {}),
          ...(rival ? { [rival]: -Math.max(3, Math.round(rivalPenalty * 0.6)) } : {}),
        },
        npcAffinityDelta: isNpcPersonal ? 12 : 0,
        balanceShift: { orderChaos: 5, mercyRuthless: 7, mortalWildborn: 3 },
        bountyDelta: -60,
        townTreasuryDelta: 160,
        worldFlag: `hunt_noble_${slug}`,
        epilogueLine: `${giverName} presses your hand warmly. "${place} sleeps safer tonight because of you, ${addr.honorific}."`,
      },
      {
        id: 'standard_contract',
        label: 'Collect the Agreed Contract Pay',
        summary: `Fair steel for fair coin. Steady ${f?.shortName ?? 'faction'} standing and Order.`,
        tone: 'pragmatic',
        goldMult: 1.0,
        xpMult: 1.0,
        repDeltas: {
          ...(rival ? { [rival]: -rivalPenalty } : {}),
        },
        npcAffinityDelta: isNpcPersonal ? 6 : 0,
        balanceShift: { orderChaos: 4, mortalWildborn: 2 },
        epilogueLine: `${giverName} stamps the wax seal with a brisk nod. "Clean work, ${addr.casual}. Coin earned honestly."`,
      },
      {
        id: 'ruthless_example',
        label: 'Make a Grim Example & Demand Hazard Fee',
        summary: 'Display trophies to terrify raiders and squeeze extra coin. Shifts world toward Ruthless.',
        tone: 'shadow',
        goldMult: 1.38,
        xpMult: 0.95,
        repDeltas: {
          shadow_veil: 5,
          [factionId]: -3,
          ...(rival ? { [rival]: -(rivalPenalty + 4) } : {}),
        },
        npcAffinityDelta: isNpcPersonal ? -5 : 0,
        balanceShift: { mercyRuthless: -8, orderChaos: -3, mortalWildborn: 3 },
        worldFlag: `hunt_ruthless_${slug}`,
        epilogueLine: `Bystanders stare in uneasy silence as ${giverName} counts out extra silver. Raiders will think twice—yet fewer smile when you pass.`,
      },
    ];
  }

  // Gather / Build / Craft / Explore / Talk / Event civic quests
  return [
    {
      id: 'generous_gift',
      label: 'Gift the Work for the Good of the Town',
      summary: `Accept modest expenses so ${place} keeps the surplus. Big reputation, affinity & Mercy gain.`,
      tone: 'noble',
      goldMult: 0.72,
      xpMult: 1.18,
      repDeltas: {
        [factionId]: 9,
        ...(ally ? { [ally]: allyBonus } : {}),
      },
      npcAffinityDelta: isNpcPersonal ? 13 : 0,
      balanceShift: { orderChaos: 4, mercyRuthless: 8, mortalWildborn: 3 },
      townTreasuryDelta: 180,
      bountyDelta: -50,
      worldFlag: `civic_gift_${slug}`,
      epilogueLine: `${giverName}'s face brightens in genuine relief. "You've got a rare heart, ${addr.casual}. ${place} won't forget this."`,
    },
    {
      id: 'fair_ledger',
      label: 'Settle Strictly by the Ledger',
      summary: `Claim full agreed reward and keep ${f?.shortName ?? 'faction'} books balanced.`,
      tone: 'pragmatic',
      goldMult: 1.0,
      xpMult: 1.0,
      repDeltas: {
        ...(rival ? { [rival]: -Math.max(3, Math.round(rivalPenalty * 0.5)) } : {}),
      },
      npcAffinityDelta: isNpcPersonal ? 6 : 0,
      balanceShift: { orderChaos: 4, mortalWildborn: 1 },
      epilogueLine: `${giverName} marks the parchment and counts out your purse. "Dependable as ever, ${addr.formal}."`,
    },
    {
      id: 'leverage_shortage',
      label: 'Leverage Scarcity for a Steep Fee',
      summary: 'Charge a premium before handing over the shipment. Heavy coin boost, lower trust & Ruthless tilt.',
      tone: 'shadow',
      goldMult: 1.4,
      xpMult: 0.9,
      repDeltas: {
        [factionId]: -5,
        shadow_veil: 6,
      },
      npcAffinityDelta: isNpcPersonal ? -7 : 0,
      balanceShift: { mercyRuthless: -7, orderChaos: -4 },
      worldFlag: `civic_extort_${slug}`,
      epilogueLine: `${giverName}'s jaw tightens as they scrape extra coin together. "Fine. Take it. Word gets around when someone squeezes neighbors."`,
    },
  ];
}

// ============================================================================
// 6. LEVEL TIERS & PERSONALIZED NPC QUEST GENERATOR
// ============================================================================

export function getQuestTierForLevel(
  playerLevel: number
): { label: 'Novice' | 'Seasoned' | 'Veteran' | 'Apex'; minLevel: number } {
  if (playerLevel >= 16) return { label: 'Apex', minLevel: 15 };
  if (playerLevel >= 10) return { label: 'Veteran', minLevel: 10 };
  if (playerLevel >= 5) return { label: 'Seasoned', minLevel: 5 };
  return { label: 'Novice', minLevel: 1 };
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface NpcTaskSeed {
  id: string;
  title: string;
  objectiveType: Quest['objectiveType'];
  targetKey: string;
  baseCount: number;
  baseGold: number;
  baseXp: number;
  baseRep: number;
  noScaleCount?: boolean;
  minLevel?: number;
  maxLevel?: number;
  soulShards?: number;
  hint?: string;
  pitch: (ctx: {
    town: string;
    addr: HeroAddressTokens;
    npcName: string;
    relationTone: string;
    balanceNote: string;
  }) => string;
}

const OCCUPATION_TASKS: Record<string, NpcTaskSeed[]> = {
  blacksmith: [
    {
      id: 'smith_copper',
      title: 'Cold Anvil: Copper Seams',
      objectiveType: 'gather',
      targetKey: 'copper_ore',
      baseCount: 5,
      baseGold: 56,
      baseXp: 110,
      baseRep: 18,
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}My hearth is nearly bare of copper for nails and hinges in ${town}. Bring me fresh ore, ${addr.casual}, and I'll pay fair coin.`,
    },
    {
      id: 'smith_iron',
      title: 'Tempered Blades for the Gate',
      objectiveType: 'gather',
      targetKey: 'iron_ore',
      baseCount: 6,
      baseGold: 74,
      baseXp: 145,
      baseRep: 22,
      minLevel: 3,
      pitch: ({ town, addr, balanceNote }) =>
        `The guards of ${town} keep denting spears on the night-dead. ${balanceNote}Haul back raw iron ore, ${addr.raceFlavorPrefix}, and I'll forge a proper edge.`,
    },
    {
      id: 'smith_coal',
      title: 'Stoking the Deep Furnace',
      objectiveType: 'gather',
      targetKey: 'coal_ore',
      baseCount: 5,
      baseGold: 72,
      baseXp: 140,
      baseRep: 22,
      minLevel: 4,
      pitch: ({ addr }) =>
        `Wet pine won't melt runesteel, ${addr.casual}. Dig me good black coal seams from the crags so the furnace roars again.`,
    },
    {
      id: 'smith_craft',
      title: 'Apprentice Benchmark',
      objectiveType: 'craft',
      targetKey: 'any_craft',
      baseCount: 3,
      baseGold: 68,
      baseXp: 135,
      baseRep: 20,
      noScaleCount: true,
      pitch: ({ addr }) =>
        `Show me how a ${addr.raceFlavorPrefix} handles a bench! Craft 3 items at any workstation and bring back your proof.`,
    },
  ],
  guard: [
    {
      id: 'guard_corpses',
      title: 'Sweep the Outer Watch',
      objectiveType: 'kill',
      targetKey: 'corpse',
      baseCount: 4,
      baseGold: 58,
      baseXp: 120,
      baseRep: 20,
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}Shambling corpses have been scraping at ${town}'s lane markers after dusk. Thin their ranks for me, ${addr.casual}.`,
    },
    {
      id: 'guard_bandits',
      title: 'Drive Off the Road-Cutters',
      objectiveType: 'kill',
      targetKey: 'bandit_raider',
      baseCount: 3,
      baseGold: 82,
      baseXp: 165,
      baseRep: 25,
      minLevel: 4,
      pitch: ({ town, addr, balanceNote }) =>
        `${balanceNote}Highway bandits are taxing travelers a mile outside ${town}. You look like a ${addr.raceFlavorPrefix} who knows steel—clear them out.`,
    },
    {
      id: 'guard_crypt',
      title: 'Armored Dead on the Ridge',
      objectiveType: 'kill',
      targetKey: 'crypt_knight',
      baseCount: 2,
      baseGold: 118,
      baseXp: 235,
      baseRep: 32,
      minLevel: 8,
      pitch: ({ town, addr }) =>
        `Heavy Crypt Knights were spotted marching past the stones near ${town}. I wouldn't send a greenhorn—but a seasoned ${addr.raceLabel} like you can break their shields.`,
    },
  ],
  elder: [
    {
      id: 'elder_check',
      title: 'Pulse of the Settlement',
      objectiveType: 'talk',
      targetKey: 'any_npc',
      baseCount: 3,
      baseGold: 54,
      baseXp: 115,
      baseRep: 20,
      noScaleCount: true,
      hint: 'Speak with any 3 townsfolk using E.',
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}An elder cannot hear every quiet worry alone. Walk among the folk, ${addr.honorific}, speak with 3 neighbors, and bring word of how ${town} bears the season.`,
    },
    {
      id: 'elder_omen',
      title: 'Answer the Frontier Omen',
      objectiveType: 'event',
      targetKey: 'any_event',
      baseCount: 1,
      baseGold: 125,
      baseXp: 260,
      baseRep: 34,
      soulShards: 2,
      noScaleCount: true,
      minLevel: 5,
      pitch: ({ town, addr, balanceNote }) =>
        `${balanceNote}Our watchfires shivered at dawn—a World Event gathers beyond ${town}. Resolve it in our name, ${addr.honorific}, and the council shall record your deed.`,
    },
    {
      id: 'elder_night',
      title: 'Lantern Vigil Till Dawn',
      objectiveType: 'survive_night',
      targetKey: 'night',
      baseCount: 1,
      baseGold: 78,
      baseXp: 165,
      baseRep: 24,
      noScaleCount: true,
      pitch: ({ town, addr }) =>
        `Folk sleep easier knowing someone stands awake when the fog rolls over ${town}. Endure a full night alive, ${addr.casual}.`,
    },
  ],
  doctor: [
    {
      id: 'doc_sunleaf',
      title: 'Fever Poultices for the Ward',
      objectiveType: 'gather',
      targetKey: 'sunleaf_herb',
      baseCount: 5,
      baseGold: 60,
      baseXp: 125,
      baseRep: 22,
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}Winter coughs and blade scrapes have emptied my jars in ${town}. Gather fresh Sunleaf Herbs before the frost wilts them, ${addr.casual}.`,
    },
    {
      id: 'doc_glowcap',
      title: 'Luminescent Salve',
      objectiveType: 'gather',
      targetKey: 'glowcap_mushroom',
      baseCount: 4,
      baseGold: 82,
      baseXp: 160,
      baseRep: 26,
      minLevel: 5,
      pitch: ({ addr }) =>
        `Miasma fever laughs at ordinary tea, ${addr.formal}. Bring me Glowcap Shrooms from the damp marshes so I can distill proper tonic.`,
    },
  ],
  scholar: [
    {
      id: 'sch_runestone',
      title: 'Fragments of the Rift',
      objectiveType: 'gather',
      targetKey: 'runestone',
      baseCount: 3,
      baseGold: 92,
      baseXp: 185,
      baseRep: 26,
      soulShards: 1,
      minLevel: 4,
      pitch: ({ addr, balanceNote }) =>
        `${balanceNote}The ley-lines buzz strangely around an otherworlder like you, ${addr.raceLabel}. Retrieve Runestone Shards so I can measure how the realm shifts.`,
    },
    {
      id: 'sch_slime',
      title: 'Bottled Aether Condensate',
      objectiveType: 'gather',
      targetKey: 'mana_gel',
      baseCount: 3,
      baseGold: 78,
      baseXp: 155,
      baseRep: 24,
      pitch: ({ addr }) =>
        `Azure Mana Gel holds spell-ink longer than squid dye. Fetch a few fresh samples for my archive, ${addr.casual}.`,
    },
    {
      id: 'sch_explore',
      title: 'Borderland Waystone Survey',
      objectiveType: 'explore',
      targetKey: 'any_outer_region',
      baseCount: 1,
      baseGold: 105,
      baseXp: 225,
      baseRep: 30,
      noScaleCount: true,
      minLevel: 5,
      hint: 'Cross any N/S/E/W Waystone Gate on the province edge.',
      pitch: ({ addr }) =>
        `My maps stop at the border stones. Pass through a provincial Waystone Gate and confirm the outer roads still hold, ${addr.formal}.`,
    },
  ],
  hunter: [
    {
      id: 'hunt_hounds',
      title: 'Blight Hounds on the Trail',
      objectiveType: 'kill',
      targetKey: 'blight_hound',
      baseCount: 3,
      baseGold: 68,
      baseXp: 140,
      baseRep: 22,
      pitch: ({ town, addr }) =>
        `Rabid Blight Hounds have ruined my snare-lines east of ${town}. Put them down cleanly, ${addr.casual}.`,
    },
    {
      id: 'hunt_meat',
      title: 'Smokehouse Cuts',
      objectiveType: 'gather',
      targetKey: 'raw_meat',
      baseCount: 5,
      baseGold: 56,
      baseXp: 115,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `The smokehouse in ${town} is running thin. Bring back fresh Raw Meat from the wilds before the caravans arrive, ${addr.casual}.`,
    },
    {
      id: 'hunt_stalker',
      title: 'Shadow in the Tall Grass',
      objectiveType: 'kill',
      targetKey: 'fog_stalker',
      baseCount: 3,
      baseGold: 86,
      baseXp: 175,
      baseRep: 26,
      minLevel: 5,
      pitch: ({ town, addr }) =>
        `Fog Stalkers nearly took my cloak near ${town} last dusk. Hunt them down before they stalk a child, ${addr.raceFlavorPrefix}.`,
    },
  ],
  merchant: [
    {
      id: 'merch_spiders',
      title: 'Silk-Choked Wagon Pass',
      objectiveType: 'kill',
      targetKey: 'ash_spider',
      baseCount: 4,
      baseGold: 72,
      baseXp: 145,
      baseRep: 22,
      pitch: ({ town, addr }) =>
        `Crypt Weavers spun thick webs across the pack trail into ${town}. Clear them out and I'll cut you a share of the saved freight, ${addr.formal}.`,
    },
    {
      id: 'merch_talk',
      title: 'Market Rumors & Prices',
      objectiveType: 'talk',
      targetKey: 'any_npc',
      baseCount: 3,
      baseGold: 54,
      baseXp: 110,
      baseRep: 18,
      noScaleCount: true,
      pitch: ({ addr }) =>
        `Good coin follows good gossip, ${addr.casual}. Chat with 3 locals and tell me what folk are craving this week.`,
    },
    {
      id: 'merch_mimic',
      title: 'Teeth in the Strongbox',
      objectiveType: 'kill',
      targetKey: 'mimic_chest',
      baseCount: 1,
      baseGold: 115,
      baseXp: 230,
      baseRep: 30,
      minLevel: 7,
      pitch: ({ addr }) =>
        `One of my lost crates turned out to have a tongue and teeth! Smash a Treasure Mimic for me, ${addr.formal}, and keep whatever doesn't bite.`,
    },
  ],
  carpenter: [
    {
      id: 'carp_wood',
      title: 'Seasoned Beams for Roofs',
      objectiveType: 'gather',
      targetKey: 'wood',
      baseCount: 12,
      baseGold: 50,
      baseXp: 105,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `Rain's leaking straight through two gables in ${town}. Haul fresh Timber Logs for my saw-horse, ${addr.casual}.`,
    },
    {
      id: 'carp_palisade',
      title: 'Fresh Stakes on the Line',
      objectiveType: 'build',
      targetKey: 'wood_palisade',
      baseCount: 4,
      baseGold: 62,
      baseXp: 125,
      baseRep: 22,
      pitch: ({ addr }) =>
        `Help keep the frontier braced—raise 4 Wooden Palisades wherever the defenses sit thin, ${addr.casual}.`,
    },
  ],
  lumberjack: [
    {
      id: 'lumb_wood',
      title: 'Cordwood Before Nightfall',
      objectiveType: 'gather',
      targetKey: 'wood',
      baseCount: 14,
      baseGold: 52,
      baseXp: 108,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `My axe-arm's aching and ${town}'s ovens still need cordwood. Bring me fresh Timber Logs, ${addr.casual}.`,
    },
  ],
  miner: [
    {
      id: 'mine_stone',
      title: 'Quarry Cut-Blocks',
      objectiveType: 'gather',
      targetKey: 'stone',
      baseCount: 12,
      baseGold: 54,
      baseXp: 110,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `The masons of ${town} ordered cut stone faster than I can swing a pick. Lend a strong back, ${addr.raceFlavorPrefix}!`,
    },
    {
      id: 'mine_iron',
      title: 'Vein Sample Assay',
      objectiveType: 'gather',
      targetKey: 'iron_ore',
      baseCount: 5,
      baseGold: 72,
      baseXp: 145,
      baseRep: 22,
      minLevel: 3,
      pitch: ({ addr }) =>
        `Bring me 5 chunks of Raw Iron Ore from the high crags so I can weigh its purity, ${addr.casual}.`,
    },
  ],
  tavernkeeper: [
    {
      id: 'tav_berries',
      title: 'Bramble Cider Batch',
      objectiveType: 'gather',
      targetKey: 'berries',
      baseCount: 6,
      baseGold: 50,
      baseXp: 105,
      baseRep: 18,
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}My patrons in ${town} drank the cellar dry last night! Gather Wild Berries for a fresh cask of cider, ${addr.casual}.`,
    },
    {
      id: 'tav_meat',
      title: 'Evening Hearth Stew',
      objectiveType: 'gather',
      targetKey: 'raw_meat',
      baseCount: 5,
      baseGold: 58,
      baseXp: 120,
      baseRep: 20,
      pitch: ({ addr }) =>
        `Nothing keeps tavern tempers sweet like thick stew. Bring fresh Raw Meat to the kitchen, ${addr.casual}.`,
    },
    {
      id: 'tav_craft',
      title: 'Ration Tasting',
      objectiveType: 'craft',
      targetKey: 'any_craft',
      baseCount: 2,
      baseGold: 62,
      baseXp: 125,
      baseRep: 20,
      noScaleCount: true,
      pitch: ({ addr }) =>
        `Cook or craft 2 fresh supplies so we can test new road rations for travelers, ${addr.casual}.`,
    },
  ],
  farmer: [
    {
      id: 'farm_berries',
      title: 'Orchard Edge Foraging',
      objectiveType: 'gather',
      targetKey: 'berries',
      baseCount: 6,
      baseGold: 48,
      baseXp: 100,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `Birds are beating us to the hedgerows outside ${town}. Pick Wild Berries for the storehouse before dark, ${addr.casual}.`,
    },
    {
      id: 'farm_clay',
      title: 'Drainage Ditch Clay',
      objectiveType: 'gather',
      targetKey: 'river_clay',
      baseCount: 5,
      baseGold: 56,
      baseXp: 115,
      baseRep: 20,
      pitch: ({ town, addr }) =>
        `Spring rains flooded the south rows of ${town}. Dig Riverbank Clay so we can bake proper drainage tile, ${addr.casual}.`,
    },
  ],
  default: [
    {
      id: 'gen_berries',
      title: 'Storehouse Foraging',
      objectiveType: 'gather',
      targetKey: 'berries',
      baseCount: 6,
      baseGold: 48,
      baseXp: 100,
      baseRep: 18,
      pitch: ({ town, addr, relationTone }) =>
        `${relationTone}Could you spare a hand foraging Wild Berries for ${town}'s larder, ${addr.casual}?`,
    },
    {
      id: 'gen_wood',
      title: 'Hearthfire Kindling',
      objectiveType: 'gather',
      targetKey: 'wood',
      baseCount: 10,
      baseGold: 48,
      baseXp: 102,
      baseRep: 18,
      pitch: ({ town, addr }) =>
        `Nights bite harder around ${town} every turn. Bring back Timber Logs so the lanterns stay bright, ${addr.casual}.`,
    },
    {
      id: 'gen_corpse',
      title: 'Quiet the Grave-Path',
      objectiveType: 'kill',
      targetKey: 'corpse',
      baseCount: 4,
      baseGold: 62,
      baseXp: 128,
      baseRep: 20,
      pitch: ({ town, addr }) =>
        `Something dead wandered way too close to ${town}'s fence line. Could a brave ${addr.raceFlavorPrefix} put them back in the dirt?`,
    },
  ],
};

// Apex high-level NPC threat tasks injected when playerLevel >= 12
const APEX_NPC_TASKS: NpcTaskSeed[] = [
  {
    id: 'apex_wraith',
    title: 'Wailing Barrow Haunt',
    objectiveType: 'kill',
    targetKey: 'wraith',
    baseCount: 3,
    baseGold: 132,
    baseXp: 280,
    baseRep: 34,
    soulShards: 2,
    minLevel: 10,
    pitch: ({ town, addr }) =>
      `Only a veteran of your caliber could endure the chill—Barrow Wraiths have been circling the misty ridge beyond ${town}. Banish them, ${addr.honorific}.`,
  },
  {
    id: 'apex_boss',
    title: 'Champion’s Trial Against the Dark',
    objectiveType: 'slay_boss',
    targetKey: 'any_boss',
    baseCount: 1,
    baseGold: 195,
    baseXp: 420,
    baseRep: 44,
    soulShards: 4,
    noScaleCount: true,
    minLevel: 12,
    pitch: ({ town, addr }) =>
      `Folk in ${town} whisper that a nightmare stalks the outer province. Strike down any towering Boss monster and prove our realm still has teeth, ${addr.honorific}!`,
  },
];

// Wild animal NPC quest pool (never asks animals to craft/build mortal walls)
const ANIMAL_NPC_TASKS: NpcTaskSeed[] = [
  {
    id: 'ani_meat',
    title: 'Hunt for the Watchpost',
    objectiveType: 'gather',
    targetKey: 'raw_meat',
    baseCount: 4,
    baseGold: 0,
    baseXp: 145,
    baseRep: 24,
    soulShards: 2,
    pitch: ({ town, addr }) =>
      `If you understand my words, clever ${addr.raceLabel}... bring fresh wild game to the edge of ${town}, and our hunters will remember you as friend.`,
  },
  {
    id: 'ani_herb',
    title: 'Wild Herb Offering',
    objectiveType: 'gather',
    targetKey: 'sunleaf_herb',
    baseCount: 5,
    baseGold: 0,
    baseXp: 140,
    baseRep: 24,
    soulShards: 2,
    pitch: ({ town, addr }) =>
      `Wildfolk like you sniff out Sunleaf Herbs twice as fast as mortal eyes. Leave a bundle near ${town}'s hearth, gentle ${addr.raceLabel}.`,
  },
  {
    id: 'ani_hounds',
    title: 'Purge the Blighted Pack',
    objectiveType: 'kill',
    targetKey: 'blight_hound',
    baseCount: 3,
    baseGold: 0,
    baseXp: 165,
    baseRep: 28,
    soulShards: 2,
    pitch: ({ town, addr }) =>
      `Rot-soaked Blight Hounds threaten both ${town} and your forest kin, ${addr.raceLabel}. Drive their sickness from the hills.`,
  },
];

export interface NpcQuestOfferResult {
  available: boolean;
  reason?: string;
  quest?: Quest;
  requiresIntro?: boolean;
}

export function buildNpcQuestOffer(params: {
  npc: WorldNPC;
  character: CharacterSave;
  day: number;
  relation?: NpcRelationship;
  consequences?: WorldConsequences;
  lawRecord?: SettlementLawRecord;
  activeQuests: Quest[];
}): NpcQuestOfferResult {
  const { npc, character, day, relation, consequences, lawRecord, activeQuests } = params;

  if (npc.dead) {
    return { available: false, reason: 'This character has fallen.' };
  }

  // Must introduce yourself first (unless patron)
  if (!isNpcIntroduced(npc, relation)) {
    return {
      available: false,
      requiresIntro: true,
      reason: 'Introduce yourself first before asking for personal work.',
    };
  }

  // Already holding an active/unclaimed quest from this exact NPC?
  const existing = activeQuests.find((q) => !q.claimed && q.giverNpcId === npc.id);
  if (existing) {
    return {
      available: false,
      reason: existing.completed
        ? `Ready to turn in "${existing.title}" right below!`
        : `Finish "${existing.title}" before requesting another favor.`,
    };
  }

  // Cap 1 completed personal quest per NPC per day so it feels grounded
  if (relation?.lastQuestCompletedDay === day) {
    return {
      available: false,
      reason: `${npc.name} has no more errands today—check back tomorrow at dawn.`,
    };
  }

  const level = character.stats.level;
  const race = character.race;
  const gender = character.gender ?? 'male';
  const addr = getHeroAddressTokens(race, gender);
  const fRep = character.factions[npc.factionId] ?? 0;
  const affinity = relation?.affinity ?? 0;
  const bounty = lawRecord?.bountyCopper ?? 0;
  const isBanished = Boolean(lawRecord?.banishedUntilDay && lawRecord.banishedUntilDay > day);
  const town = npc.townName ?? 'the frontier';
  const balance = ensureWorldBalance(consequences);
  const balSummary = getWorldBalanceSummary(balance);
  const tier = getQuestTierForLevel(level);

  // Sworn Nemesis refuses unless Shadow Veil underworld
  if (affinity <= -60 && npc.factionId !== 'shadow_veil') {
    return {
      available: false,
      reason: `${npc.name} regards you as a Sworn Nemesis (Affinity ${affinity}) and refuses to trust you with work.`,
    };
  }

  // Redemption quest for Wanted/Hostile/Banished players!
  const needsRedemption = fRep < 0 || bounty >= 100 || isBanished;
  if (needsRedemption && npc.factionId !== 'shadow_veil') {
    const scale = 1 + Math.floor((day + level) / 5) * 0.22;
    const redCount = Math.max(3, Math.round(4 * scale));
    const title = `Penance of ${town.split(' ')[0]}: Clear the Dead`;
    const baseGold = addr.isAnimal ? 0 : Math.round(40 * 32 * scale);
    const baseXp = Math.round(140 * scale);
    const contextParts: string[] = [
      `Redemption Trial`,
      `Lv.${level} ${addr.raceLabel} (${gender === 'female' ? 'F' : 'M'})`,
    ];
    if (bounty > 0) contextParts.push(`Bounty ${bounty}c`);
    if (fRep < 0) contextParts.push(`${FACTION_DETAILS[npc.factionId]?.shortName} ${fRep} Rep`);

    const choices: QuestResolutionChoice[] = [
      {
        id: 'humble_penance',
        label: 'Accept No Coin — Seek Full Pardon',
        summary: `Clear up to 220c of local bounty in ${town} and restore faction standing & personal trust.`,
        tone: 'noble',
        goldMult: 0,
        xpMult: 1.25,
        repDeltas: { [npc.factionId]: 20 },
        npcAffinityDelta: 16,
        balanceShift: { orderChaos: 6, mercyRuthless: 7 },
        bountyDelta: -220,
        worldFlag: `penance_${town.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        epilogueLine: `${npc.name} signs the magistrate's slip with steady ink. "You answered debt with blood and sweat, ${character.name}. ${town} remembers grace."`,
      },
      {
        id: 'partial_settlement',
        label: 'Take Half Pay & Partial Leniency',
        summary: 'Reduce local bounty by 90c and keep modest coin for the road.',
        tone: 'pragmatic',
        goldMult: 0.65,
        xpMult: 1.0,
        repDeltas: { [npc.factionId]: 10 },
        npcAffinityDelta: 6,
        balanceShift: { orderChaos: 2 },
        bountyDelta: -90,
        epilogueLine: `${npc.name} nods coolly. "A fair step toward clearing your slate, ${addr.casual}."`,
      },
    ];

    return {
      available: true,
      quest: {
        id: `q_npc_${npc.id}_d${day}_penance`,
        title,
        giverName: npc.name,
        giverNpcId: npc.id,
        giverTownName: npc.townName,
        description: `Your name hangs heavy over ${town}, ${addr.casual}. Slay ${redCount} shambling corpses outside our walls to earn back a shred of trust and trim your ledger.`,
        category: 'side',
        factionId: npc.factionId,
        minLevel: 1,
        tierLabel: tier.label,
        contextNote: contextParts.join(' · '),
        hintText: `Return to ${npc.name} in ${town} (or claim in Journal) for branching pardon choices.`,
        returnToGiver: true,
        objectiveType: 'kill',
        targetKey: 'corpse',
        targetCount: redCount,
        progress: 0,
        rewardGold: baseGold,
        rewardXp: baseXp,
        rewardSoulShards: addr.isAnimal ? 2 : undefined,
        rewardRep: { faction: npc.factionId, amount: 18 },
        choices,
        completed: false,
        claimed: false,
      },
    };
  }

  // Pick pool based on animal vs occupation
  const occKey = npc.occupation ?? 'default';
  const occAlias =
    occKey === 'baker' || occKey === 'brewer' || occKey === 'butcher'
      ? 'tavernkeeper'
      : occKey === 'miller' || occKey === 'beekeeper'
        ? 'farmer'
        : occKey === 'tanner' || occKey === 'stablemaster'
          ? 'hunter'
          : occKey === 'fisherman'
            ? 'farmer'
            : occKey;

  let pool: NpcTaskSeed[] = addr.isAnimal
    ? [...ANIMAL_NPC_TASKS]
    : [...(OCCUPATION_TASKS[occAlias] ?? OCCUPATION_TASKS.default)];

  if (!addr.isAnimal && level >= 10 && (occKey === 'guard' || occKey === 'elder' || npc.faction === 'guild')) {
    pool = [...pool, ...APEX_NPC_TASKS];
  }

  const levelEligible = pool.filter(
    (s) => (s.minLevel ?? 1) <= level && (s.maxLevel ?? 99) >= level
  );
  const finalPool = levelEligible.length > 0 ? levelEligible : pool;

  const seedIdx =
    deterministicHash(`${npc.id}:${day}:${Math.floor(level / 3)}:${character.race}`) %
    finalPool.length;
  const seed = finalPool[seedIdx];

  // Build reactive flavor based on relation, race, gender, standing, balance
  let relationTone = '';
  if (relation?.married) {
    relationTone = `My love—`;
  } else if (affinity >= 50) {
    relationTone = `I trust few like I trust you, ${character.name}. `;
  } else if (affinity >= 20) {
    relationTone = `Good to see a friendly face, ${addr.casual}. `;
  } else if (fRep >= 80) {
    relationTone = `It's an honor asking an Honored name like yours, ${addr.honorific}. `;
  } else if (addr.isMonster && npc.factionId !== 'monster_horde') {
    relationTone = `Folk raised eyebrows when I said I'd hire a ${addr.raceLabel}, so prove them wrong. `;
  }

  let balanceNote = '';
  if (balance.orderChaos <= -25) {
    balanceNote = `With chaos creeping along every road, things are tense. `;
  } else if (balance.orderChaos >= 30) {
    balanceNote = `Even with Order holding steady, watchmen stay busy. `;
  } else if (balance.mortalWildborn <= -25 && npc.factionId === 'monster_horde') {
    balanceNote = `The free warrens are rising strong! `;
  }

  const scale = 1 + Math.floor((day + level) / 4) * 0.24;
  const targetCount = seed.noScaleCount
    ? seed.baseCount
    : Math.max(1, Math.round(seed.baseCount * scale));

  // Affinity & standing modestly improve payouts
  const trustMult = relation?.married ? 1.25 : affinity >= 50 ? 1.15 : fRep >= 80 ? 1.12 : 1.0;
  const rewardGold =
    addr.isAnimal || seed.baseGold === 0
      ? 0
      : Math.max(850, Math.round(seed.baseGold * 44 * scale * trustMult * balSummary.bountyGoldMult));
  const rewardXp = Math.round(seed.baseXp * scale * (addr.isAnimal ? 1.18 : 1) * (1 + Math.max(0, level - 1) * 0.03));
  const repAmount = Math.round(seed.baseRep * (character.allegianceFaction === npc.factionId ? 1.15 : 1));

  const contextTags: string[] = [
    `${tier.label} (Lv.${level})`,
    `${addr.raceLabel} · ${gender === 'female' ? 'Female' : 'Male'}`,
    `${FACTION_DETAILS[npc.factionId]?.shortName ?? npc.factionId} ${fRep >= 0 ? `+${fRep}` : fRep}`,
  ];
  if (relation?.married) contextTags.push('Spouse Favor (+25%)');
  else if (affinity >= 50) contextTags.push('Trusted Bond (+15%)');
  if (Math.abs(balance.orderChaos) >= 20 || Math.abs(balance.mercyRuthless) >= 20 || Math.abs(balance.mortalWildborn) >= 20) {
    contextTags.push(`World: ${balSummary.eraTag}`);
  }

  const choices = buildQuestResolutionChoices({
    factionId: npc.factionId,
    objectiveType: seed.objectiveType,
    title: seed.title,
    giverName: npc.name,
    townName: npc.townName,
    baseRep: repAmount,
    playerRace: race,
    playerGender: gender,
    isNpcPersonal: true,
  });

  return {
    available: true,
    quest: {
      id: `q_npc_${npc.id}_d${day}_${seed.id}`,
      title: seed.title,
      giverName: npc.name,
      giverNpcId: npc.id,
      giverTownName: npc.townName,
      description: seed.pitch({ town, addr, npcName: npc.name, relationTone, balanceNote }),
      category: 'side',
      factionId: npc.factionId,
      minLevel: seed.minLevel ?? 1,
      tierLabel: tier.label,
      contextNote: contextTags.join(' · '),
      hintText:
        seed.hint ??
        `Return to ${npc.name} in ${town} for +4 bonus affinity and a personal epilogue (or claim in Journal).`,
      returnToGiver: true,
      objectiveType: seed.objectiveType,
      targetKey: seed.targetKey,
      targetCount,
      progress: 0,
      rewardGold,
      rewardXp,
      rewardSoulShards: seed.soulShards ?? (addr.isAnimal ? 1 : undefined),
      rewardRep: { faction: npc.factionId, amount: repAmount },
      choices,
      completed: false,
      claimed: false,
    },
  };
}

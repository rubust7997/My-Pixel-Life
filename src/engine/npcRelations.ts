import {
  CharacterGender,
  CharacterSave,
  ChildGrowthStage,
  FamilyChild,
  NpcRelationship,
  NpcRelationStatus,
  RaceId,
  WorldNPC,
} from '../types/game';
import { ITEM_CATALOG } from './catalog';
import {
  buildGenderTokens,
  getGenderPairCamaraderieLines,
  getGenderPairFlirtPool,
  getNpcCharacterProfile,
  resolveNpcGender,
  resolvePlayerGender,
} from './npcProfiles';

export type SocialActionId =
  | 'chat_warm'
  | 'joke'
  | 'compliment'
  | 'deep_talk'
  | 'toast_drink'
  | 'flirt'
  | 'sweet_words'
  | 'embrace'
  | 'propose'
  | 'marry'
  | 'break_up'
  | 'insult'
  | 'mock'
  | 'apologize'
  | 'challenge_duel'
  | 'try_for_child'
  | 'adopt_child';

export type ChildCareActionId = 'feed' | 'play' | 'tell_story' | 'praise' | 'teach_craft';

export const MAX_FAMILY_CHILDREN = 3;

export const RELATION_STATUS_META: Record<
  NpcRelationStatus,
  { label: string; color: string; barColor: string }
> = {
  nemesis: { label: 'Sworn Nemesis', color: '#e05545', barColor: '#b32d24' },
  rival: { label: 'Rival', color: '#e08945', barColor: '#c96b2c' },
  stranger: { label: 'Stranger', color: '#b8b3a8', barColor: '#7a756c' },
  acquaintance: { label: 'Acquaintance', color: '#c7c29f', barColor: '#948f6b' },
  friend: { label: 'Friend', color: '#78d898', barColor: '#3f9960' },
  best_friend: { label: 'Best Friend', color: '#63e6be', barColor: '#2ba686' },
  crush: { label: 'Smitten', color: '#f093b8', barColor: '#c45b88' },
  sweetheart: { label: 'Sweetheart', color: '#ff7b9c', barColor: '#d94c73' },
  betrothed: { label: 'Betrothed', color: '#f7b2d9', barColor: '#d46a9e' },
  spouse: { label: 'Spouse', color: '#f7d66d', barColor: '#e88fb1' },
};

export function clampAffinity(val: number): number {
  return Math.max(-100, Math.min(100, Math.round(val)));
}

export function clampRomance(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function computeRelationStatus(
  affinity: number,
  romance: number,
  married: boolean
): NpcRelationStatus {
  if (married) return 'spouse';
  if (affinity <= -60) return 'nemesis';
  if (affinity <= -20) return 'rival';
  if (romance >= 80 && affinity >= 55) return 'betrothed';
  if (romance >= 50 && affinity >= 35) return 'sweetheart';
  if (romance >= 22 && affinity >= 15) return 'crush';
  if (affinity >= 70) return 'best_friend';
  if (affinity >= 35) return 'friend';
  if (affinity >= 12) return 'acquaintance';
  return 'stranger';
}

export function canRomanceNpc(
  npc: Pick<WorldNPC, 'faction' | 'factionId' | 'dead'>
): boolean {
  if (npc.dead) return false;
  if (npc.faction === 'patron') return false;
  return true;
}

const MORTAL_HUMANOID_RACES = new Set<RaceId>(['human', 'elf', 'dwarf', 'ashborn']);
const WARREN_GOBLINOID_RACES = new Set<RaceId>(['goblin', 'orc', 'kobold']);
const ANIMAL_RACES = new Set<RaceId>(['wolf', 'bear', 'deer', 'crow']);

export interface FamilyCompatibilityResult {
  canMarry: boolean;
  biologicallyCompatible: boolean;
  canAdopt: boolean;
  label: string;
  reason: string;
}

export function areRacesBiologicallyCompatible(
  playerRace: RaceId = 'human',
  npcRace: RaceId = 'human'
): FamilyCompatibilityResult {
  if (ANIMAL_RACES.has(playerRace) || ANIMAL_RACES.has(npcRace)) {
    return {
      canMarry: false,
      biologicallyCompatible: false,
      canAdopt: false,
      label: 'Wild Instinct Barrier',
      reason: 'Wild animal spirits live by territory and instinct rather than village marriage vows.',
    };
  }
  if (playerRace === 'skeleton' || npcRace === 'skeleton') {
    return {
      canMarry: true,
      biologicallyCompatible: false,
      canAdopt: true,
      label: 'Undead Vow (Adopt Only)',
      reason: 'An undead Risen Skeleton cannot sire or bear biological children — petition for Adoption after marrying!',
    };
  }
  if (playerRace === 'slime' || npcRace === 'slime') {
    return {
      canMarry: true,
      biologicallyCompatible: false,
      canAdopt: true,
      label: 'Ooze Lineage (Adopt Only)',
      reason: 'Azure Slimes differ biologically from mortal folk and cannot conceive naturally — raise an adopted child instead!',
    };
  }
  const pHuman = MORTAL_HUMANOID_RACES.has(playerRace);
  const nHuman = MORTAL_HUMANOID_RACES.has(npcRace);
  if (pHuman && nHuman) {
    return {
      canMarry: true,
      biologicallyCompatible: true,
      canAdopt: true,
      label: 'Biologically Compatible',
      reason: 'Mortal humanoid bloodlines are naturally compatible for marriage and family.',
    };
  }
  const pWarren = WARREN_GOBLINOID_RACES.has(playerRace);
  const nWarren = WARREN_GOBLINOID_RACES.has(npcRace);
  if (pWarren && nWarren) {
    return {
      canMarry: true,
      biologicallyCompatible: true,
      canAdopt: true,
      label: 'Warren Blood-Compatible',
      reason: 'Warren lineages are biologically compatible for marriage and children.',
    };
  }
  return {
    canMarry: true,
    biologicallyCompatible: false,
    canAdopt: true,
    label: 'Cross-Realm Bond (Adopt Only)',
    reason: 'Cross-realm humanoid and warren kin cannot conceive naturally — share vows and adopt an orphan into your hearth instead.',
  };
}

export const MAX_DAILY_MEANINGFUL_CHATS = 4;
export const MAX_DAILY_ROMANCE_GAIN = 22;
export const PREGNANCY_DAYS = 3;
export const ADOPTION_WAIT_DAYS = 2;

export function getOrInitRelationship(
  relations: Record<string, NpcRelationship>,
  npc: Pick<WorldNPC, 'id' | 'name' | 'occupation' | 'townName'>,
  day: number
): NpcRelationship {
  const existing = relations[npc.id];
  if (existing) {
    if (existing.metDay === undefined) {
      existing.metDay = Math.min(day, existing.lastInteractionDay || day);
    }
    if (existing.lastInteractionDay !== day) {
      existing.chatsToday = 0;
      existing.giftsToday = 0;
      existing.romanceToday = 0;
      existing.lastInteractionDay = day;
    }
    existing.status = computeRelationStatus(
      existing.affinity,
      existing.romance,
      existing.married
    );
    return existing;
  }

  const created: NpcRelationship = {
    npcId: npc.id,
    npcName: npc.name,
    occupation: npc.occupation,
    townName: npc.townName,
    affinity: 0,
    romance: 0,
    status: 'stranger',
    married: false,
    duelsWon: 0,
    duelsLost: 0,
    chatsToday: 0,
    giftsToday: 0,
    romanceToday: 0,
    lastInteractionDay: day,
    metDay: day,
    introduced: false,
    rememberedDeeds: [],
    questsCompletedForNpc: 0,
  };
  relations[npc.id] = created;
  return created;
}

const OCCUPATION_LOVED_GIFTS: Record<string, string[]> = {
  blacksmith: ['iron_ingot', 'steel_ingot', 'mythril_ingot', 'coal_ore', 'runestone', 'tavern_ale'],
  miner: ['coal_ore', 'silver_ore', 'runestone', 'torch_post', 'smoked_boar_ham', 'tavern_ale'],
  baker: ['honey_jar', 'churned_butter', 'wild_apple', 'fine_flour', 'berries', 'honey_cake'],
  brewer: ['hops_cone', 'barley_grain', 'honey_jar', 'honey_mead', 'berry_cider', 'spiced_ale'],
  tavernkeeper: ['honey_mead', 'tavern_ale', 'honey_cake', 'spiced_sausage', 'cheese', 'apple_tart'],
  beekeeper: ['lavender_herb', 'chamomile_herb', 'honey_jar', 'honey_cake', 'wild_apple'],
  doctor: ['sunleaf_herb', 'crimson_poppy', 'mandrake_root', 'glowcap_mushroom', 'lotus_petal', 'chamomile_herb'],
  scholar: ['runestone', 'raw_gem', 'glowcap_mushroom', 'fae_crystal', 'lotus_petal', 'arcane_powder'],
  butcher: ['garlic_bulb', 'smoked_boar_ham', 'seared_steak', 'tavern_ale', 'salted_rations'],
  hunter: ['wolf_pelt', 'griffin_feather', 'wyvern_scale', 'arrow_bundle', 'smoked_boar_ham'],
  fisherman: ['worm_bait', 'tavern_ale', 'grilled_fish', 'silver_perch', 'salted_rations'],
  farmer: ['wheat_grain', 'milk', 'egg', 'apple_tart', 'barley_loaf', 'lavender_herb'],
  miller: ['wheat_grain', 'barley_grain', 'churned_butter', 'honey_jar', 'cheese'],
  carpenter: ['ironwood_log', 'softwood_pine', 'pine_resin', 'apple_tart', 'tavern_ale'],
  tanner: ['cured_leather', 'pine_resin', 'dragonscale_leather', 'wolf_pelt', 'woven_cloth'],
  lumberjack: ['pine_resin', 'ironwood_log', 'smoked_boar_ham', 'honey_mead', 'bread'],
  stablemaster: ['wild_apple', 'wheat_grain', 'cured_leather', 'honey_jar', 'carrot'],
  guard: ['seared_steak', 'smoked_boar_ham', 'tavern_ale', 'iron_ingot', 'healing_salve'],
  elder: ['honey_mead', 'raw_gem', 'apple_tart', 'lavender_herb', 'runestone'],
  merchant: ['raw_gem', 'silver_ore', 'fae_nectar_mead', 'honey_cake', 'cheese'],
  villager: ['apple_tart', 'honey_cake', 'honey_mead', 'bread', 'lavender_herb', 'berries'],
};

const ROMANTIC_GIFT_ITEMS = new Set([
  'lavender_herb',
  'chamomile_herb',
  'honey_cake',
  'apple_tart',
  'honey_mead',
  'fae_nectar_mead',
  'raw_gem',
  'berry_jam',
  'lotus_petal',
]);

const DISLIKED_GIFT_ITEMS = new Set(['bone_shard', 'worm_bait', 'tallow']);

export interface GiftReactionResult {
  tier: 'loved' | 'liked' | 'neutral' | 'disliked';
  affinityDelta: number;
  romanceDelta: number;
  reply: string;
  mood: string;
}

export function getGiftReaction(
  npc: Pick<WorldNPC, 'name' | 'occupation' | 'faction' | 'factionId' | 'roleTitle'> &
    Partial<Pick<WorldNPC, 'id' | 'gender' | 'race'>>,
  itemId: string,
  relation: NpcRelationship,
  playerName: string,
  playerGender?: CharacterGender,
  rng: () => number = Math.random
): GiftReactionResult {
  const itemDef = ITEM_CATALOG[itemId];
  const itemName = itemDef?.name ?? itemId.replace(/_/g, ' ');
  const occ = npc.occupation || 'villager';
  const lovedList = OCCUPATION_LOVED_GIFTS[occ] ?? OCCUPATION_LOVED_GIFTS.villager;
  const npcGender = resolveNpcGender(npc.id, npc.name, npc.gender);
  const pGender = resolvePlayerGender(playerGender);
  const gt = buildGenderTokens({
    playerGender: pGender,
    npcGender,
    npcRace: npc.race,
    isSpouse: relation.married,
  });

  // Ashen Coven appreciates dark reagents like bone_shard!
  const isCoven =
    npc.factionId === 'ashen_order' ||
    npc.roleTitle.toLowerCase().includes('coven') ||
    npc.roleTitle.toLowerCase().includes('emissary');

  const isLoved =
    lovedList.includes(itemId) || (isCoven && (itemId === 'bone_shard' || itemId === 'shadow_herb'));
  const isRomanticGift = ROMANTIC_GIFT_ITEMS.has(itemId) && npc.faction !== 'patron';
  const isDisliked = !isLoved && !isCoven && DISLIKED_GIFT_ITEMS.has(itemId) && occ !== 'fisherman';

  // Making peace with a rival/nemesis through a favorite or good gift is extra impactful
  const amendsBoost = relation.affinity < 0 && (isLoved || isRomanticGift) ? 10 : 0;

  if (isDisliked) {
    const dislikedLines = [
      `Erm... ${itemName}? Thank you for thinking of me, ${playerName}, though I truly have no use for that around my bench.`,
      `${gt.nEmoteThink} Ah — ${itemName}. Kind thought, ${gt.pLad}, yet I am afraid this belongs in someone else’s crate!`,
      `Oh... ${itemName}. Not quite my cup of cider, ${playerName}, though I appreciate you stopping by.`,
    ];
    return {
      tier: 'disliked',
      affinityDelta: -5,
      romanceDelta: -2,
      mood: 'Uncertain',
      reply: pick(dislikedLines, rng),
    };
  }

  if (isLoved) {
    const lovedLines = relation.married
      ? [
          `By the Hearth — ${itemName}! Nobody knows my heart like my ${gt.pSpouse}, ${playerName}. Come here for a hug!`,
          `${gt.nEmoteLaugh} You actually remembered my favorite ${itemName}, ${gt.pDear}! Lucky to be wed to you.`,
        ]
      : [
          `By the Hearth — ${itemName}! You actually remembered what I prize most, ${playerName}. That warms my whole day, ${gt.pLad}!`,
          `${gt.nEmoteLaugh} ${itemName}?! Truly made for a ${occ}’s heart! You are far too generous, ${playerName}!`,
          `My eyes just lit right up — fine ${itemName}! Never met a more thoughtful ${gt.pMan} in these lanes, ${playerName}!`,
        ];
    return {
      tier: 'loved',
      affinityDelta: 20 + amendsBoost,
      romanceDelta: isRomanticGift ? 14 : relation.romance > 10 ? 6 : 2,
      mood: 'Delighted',
      reply: pick(lovedLines, rng),
    };
  }

  if (isRomanticGift) {
    const romLines = relation.married
      ? [
          `${gt.nEmoteBlush} Still spoiling your ${gt.nSpouse} with ${itemName}, ${playerName}? My heart belongs to you twice over, my ${gt.pSpouse}!`,
          `Oh, ${gt.pDear} — this ${itemName} is lovely! I will set it right beside our hearth tonight.`,
        ]
      : [
          `${gt.nEmoteBlush} For me? This ${itemName} smells wonderful, ${playerName} — you certainly know how to make a heart skip, ${gt.pPretty} ${gt.pLad}!`,
          `Oh! A gift of ${itemName} from someone as ${gt.pCharm} as you, ${playerName}? I shall treasure every bit of it.`,
          `${gt.nEmoteBlush} Careful spoiling me with ${itemName}, ${playerName}, or I will be smiling like a fool all evening!`,
        ];
    return {
      tier: 'liked',
      affinityDelta: 14 + amendsBoost,
      romanceDelta: 15,
      mood: 'Flattered',
      reply: pick(romLines, rng),
    };
  }

  const neutralLines = [
    `Why thank you, ${playerName}! Useful ${itemName} never sits idle long in my pack, ${gt.pLad}.`,
    `${gt.nEmoteNod} Mighty neighborly of you, ${playerName} — I will put this ${itemName} to good use straight away.`,
    `Always grateful for honest ${itemName}, ${gt.pGuy}. May the road return the favor tenfold!`,
  ];
  return {
    tier: 'neutral',
    affinityDelta: 9 + Math.floor(amendsBoost / 2),
    romanceDelta: relation.romance > 15 ? 3 : 0,
    mood: 'Grateful',
    reply: pick(neutralLines, rng),
  };
}

export interface SocialExecutionParams {
  npc: WorldNPC;
  relation: NpcRelationship;
  action: SocialActionId;
  day: number;
  playerName: string;
  playerGender?: CharacterGender;
  playerRace?: RaceId;
  currentSpouseNpcId?: string | null;
  childrenCount?: number;
  hasEnclosedHouse?: boolean;
  hasOwnedBed?: boolean;
  availableLivingSpace?: boolean;
  insufficientSpaceReason?: string;
  hasActivePregnancy?: boolean;
  hasPendingAdoption?: boolean;
  rng?: () => number;
}

export interface SocialExecutionResult {
  ok: boolean;
  reason?: string;
  affinityDelta: number;
  romanceDelta: number;
  prevStatus: NpcRelationStatus;
  newStatus: NpcRelationStatus;
  reply: string;
  mood: string;
  triggerDuel?: boolean;
  duelHonorMode?: 'friendly' | 'rivalry';
  triggerMarriage?: boolean;
  triggerDivorce?: boolean;
  triggerIntimacy?: boolean;
  triggerAdoptionRequest?: boolean;
  triggerChild?: boolean;
  childKind?: 'birth' | 'adopt';
  chronicleText?: string;
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function executeSocialInteraction(
  params: SocialExecutionParams
): SocialExecutionResult {
  const {
    npc,
    relation,
    action,
    day,
    playerName,
    playerGender,
    playerRace = 'human',
    currentSpouseNpcId,
    childrenCount = 0,
    hasEnclosedHouse = true,
    hasOwnedBed = true,
    availableLivingSpace = true,
    insufficientSpaceReason,
    hasActivePregnancy = false,
    hasPendingAdoption = false,
    rng = Math.random,
  } = params;

  const familyCompat = areRacesBiologicallyCompatible(playerRace, npc.race ?? 'human');

  const npcGender = resolveNpcGender(npc.id, npc.name, npc.gender);
  const pGender = resolvePlayerGender(playerGender);
  const gt = buildGenderTokens({
    playerGender: pGender,
    npcGender,
    npcRace: npc.race,
    isSpouse: relation.married,
  });
  const profile = getNpcCharacterProfile({
    npcId: npc.id,
    npcName: npc.name,
    occupation: npc.occupation,
    race: npc.race,
    gender: npcGender,
    townName: npc.townName,
    faction: npc.faction,
  });
  const townLabel = npc.townName || 'town';
  const expandSocial = (raw: string): string =>
    raw
      .replace(/\{player\}/g, playerName)
      .replace(/\{town\}/g, townLabel)
      .replace(/\{region\}/g, 'the frontier')
      .replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k: string) =>
        Object.prototype.hasOwnProperty.call(gt, k) ? gt[k] : ''
      )
      .replace(/\s{2,}/g, ' ')
      .trim();

  if (relation.metDay === undefined) {
    relation.metDay = Math.min(day, relation.lastInteractionDay || day);
  }
  if (relation.lastInteractionDay !== day) {
    relation.chatsToday = 0;
    relation.giftsToday = 0;
    relation.romanceToday = 0;
    relation.lastInteractionDay = day;
  }

  const prevStatus = relation.status;
  const firstName = npc.name.split(' ')[0] || npc.name;
  const isPatron = npc.faction === 'patron';
  const dimFactor = relation.chatsToday >= MAX_DAILY_MEANINGFUL_CHATS ? 0.25 : 1;
  const daysKnown = Math.max(0, day - (relation.metDay ?? day));

  const finalize = (
    affinityDelta: number,
    romanceDelta: number,
    reply: string,
    mood: string,
    extra: Partial<SocialExecutionResult> = {}
  ): SocialExecutionResult => {
    let appliedRomance = romanceDelta;
    if (appliedRomance > 0 && action !== 'propose' && action !== 'marry') {
      const usedToday = relation.romanceToday ?? 0;
      const remaining = Math.max(0, MAX_DAILY_ROMANCE_GAIN - usedToday);
      appliedRomance = Math.min(appliedRomance, remaining);
      relation.romanceToday = usedToday + appliedRomance;
    }

    relation.affinity = clampAffinity(relation.affinity + affinityDelta);
    relation.romance = clampRomance(relation.romance + appliedRomance);
    relation.chatsToday += 1;
    relation.status = computeRelationStatus(
      relation.affinity,
      relation.romance,
      relation.married
    );
    relation.moodTag = mood;
    return {
      ok: true,
      affinityDelta,
      romanceDelta: appliedRomance,
      prevStatus,
      newStatus: relation.status,
      reply,
      mood,
      ...extra,
    };
  };

  if (action === 'challenge_duel') {
    if (isPatron) {
      return {
        ok: false,
        reason: 'Patron Spirits cannot be dueled',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Solemn',
        reply: `My flame answers only to the Hearth, ${playerName}. Save your blade for the undead and beasts beyond the gate.`,
      };
    }
    const honorMode = relation.affinity < -10 ? 'rivalry' : 'friendly';
    const reply =
      honorMode === 'rivalry'
        ? `Gladly, ${playerName}! I have been itching to settle our bad blood steel-to-steel. Guard yourself!`
        : `Ha, a proper honor spar! Touch gloves or blades, ${playerName} — first yield wins, no hard feelings!`;
    return {
      ok: true,
      affinityDelta: 0,
      romanceDelta: 0,
      prevStatus,
      newStatus: prevStatus,
      mood: honorMode === 'rivalry' ? 'Fierce' : 'Eager',
      reply,
      triggerDuel: true,
      duelHonorMode: honorMode,
      chronicleText: `${playerName} challenged ${npc.name} to an honor duel!`,
    };
  }

  if (action === 'try_for_child') {
    if (!relation.married) {
      return {
        ok: false,
        reason: 'Marry this person first before starting a family together.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Thoughtful',
        reply: `Whoa now, ${playerName}! Let us court properly, speak vows, and build a shared home first before talking about children.`,
      };
    }
    if (!familyCompat.biologicallyCompatible) {
      return {
        ok: false,
        reason: familyCompat.reason,
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Gentle',
        reply: familyCompat.canAdopt
          ? `Our bodies follow different bloodlines, ${playerName}, so natural conception isn’t possible between us — yet we can gladly Adopt a Child into our hearth instead!`
          : familyCompat.reason,
      };
    }
    if (hasActivePregnancy) {
      return {
        ok: false,
        reason: 'A little one is already on the way!',
        affinityDelta: 2,
        romanceDelta: 1,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Gentle',
        reply: `Easy now, ${playerName} — our little babe is already growing safely! Let us prepare the cradle before asking for more.`,
      };
    }
    if (!hasEnclosedHouse) {
      return {
        ok: false,
        reason: 'Build an enclosed house (walls, roof & door) or purchase a town house first.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Practical',
        reply: `Not under open sky, ${playerName}! Build a proper enclosed house with walls, a roof, and a door — or buy a deeded cottage in town first.`,
      };
    }
    if (!hasOwnedBed) {
      return {
        ok: false,
        reason: 'Place or own a proper wooden bed inside your home first.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Practical',
        reply: `We need an actual wooden bed at home, ${playerName}! Craft or buy an oak bed before trying for a little one.`,
      };
    }
    if (childrenCount >= MAX_FAMILY_CHILDREN) {
      return {
        ok: false,
        reason: `Your household already has ${MAX_FAMILY_CHILDREN} children!`,
        affinityDelta: 2,
        romanceDelta: 2,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Warm',
        reply: `Our hearth is already bursting with ${MAX_FAMILY_CHILDREN} bright souls, my love! Let’s spoil the ones we have first.`,
      };
    }
    if (relation.affinity < 75 || relation.romance < 80) {
      return {
        ok: false,
        reason: 'Deepen spousal warmth (Affinity 75+, Romance 80+) first.',
        affinityDelta: 2,
        romanceDelta: 2,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Shy',
        reply: `Spend a little more sweet time together first, ${playerName} — let our marriage glow a bit warmer before trying for a baby.`,
      };
    }
    const intimacyLines = [
      `Come away from the doorway, my ${gt.pSpouse}... the hearth is warm and our bed is ready.`,
      `${gt.nEmoteBlush} Bolt the latch, ${gt.pDear} — tonight belongs only to the two of us.`,
      `Take my hand, ${playerName}. Let the frontier wait beyond our walls tonight.`,
    ];
    return finalize(
      6,
      8,
      pick(intimacyLines, rng),
      'Loving',
      {
        triggerIntimacy: true,
        chronicleText: `${playerName} and ${npc.name} shared a quiet evening together at home.`,
      }
    );
  }

  if (action === 'adopt_child') {
    if (!familyCompat.canAdopt) {
      return {
        ok: false,
        reason: familyCompat.reason,
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Thoughtful',
        reply: familyCompat.reason,
      };
    }
    if (!relation.married) {
      return {
        ok: false,
        reason: 'Marry this person first before adopting a child.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Thoughtful',
        reply: `Let us speak marriage vows and share a roof first, ${playerName}, before petitioning the elders to adopt.`,
      };
    }
    if (!hasEnclosedHouse || !hasOwnedBed) {
      return {
        ok: false,
        reason: 'Requires an enclosed house and an owned wooden bed before adoption.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Practical',
        reply: `The village elders will only approve an adoption once we have an enclosed home with walls, a roof, and a proper bed, ${playerName}.`,
      };
    }
    if (hasPendingAdoption) {
      return {
        ok: false,
        reason: 'An adoption placement is already underway.',
        affinityDelta: 1,
        romanceDelta: 1,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Hopeful',
        reply: `The elders already sealed our adoption parchment, ${playerName}! Their escort brings the child home soon.`,
      };
    }
    if (childrenCount >= MAX_FAMILY_CHILDREN) {
      return {
        ok: false,
        reason: `Your household already has ${MAX_FAMILY_CHILDREN} children!`,
        affinityDelta: 2,
        romanceDelta: 2,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Warm',
        reply: `Our hearth already shelters ${MAX_FAMILY_CHILDREN} children, ${playerName}!`,
      };
    }
    return finalize(
      8,
      8,
      `Yes, ${playerName} — let us send our adoption scroll to the elders today. They will escort the little one home in ${ADOPTION_WAIT_DAYS} days!`,
      'Overjoyed',
      {
        triggerAdoptionRequest: true,
        chronicleText: `${playerName} and ${npc.name} filed an adoption petition (${ADOPTION_WAIT_DAYS}-day arrival).`,
      }
    );
  }

  if (action === 'marry') {
    if (relation.married) {
      return finalize(4, 5, `We are already bound by hearth and vow, ${playerName}! Still, I’d say yes all over again.`, 'Adoring');
    }
    if (!familyCompat.canMarry) {
      return {
        ok: false,
        reason: familyCompat.reason,
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Solemn',
        reply: familyCompat.reason,
      };
    }
    if (isPatron) {
      return {
        ok: false,
        reason: 'The Ember Patron cannot marry mortals.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Solemn',
        reply: `A hearth spirit watches over all travelers, ${playerName}. Seek mortal warmth among the townsfolk!`,
      };
    }
    if (currentSpouseNpcId && currentSpouseNpcId !== npc.id) {
      return {
        ok: false,
        reason: 'You are already married to someone else.',
        affinityDelta: -4,
        romanceDelta: -8,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Hurt',
        reply: `Your vow is already pledged to another hearth, ${playerName}. Do not ask for two rings in one village.`,
      };
    }
    if (relation.status !== 'betrothed' && (relation.affinity < 65 || relation.romance < 80)) {
      return {
        ok: false,
        reason: 'Reach Betrothed (Affinity 65+, Romance 80+) and propose first.',
        affinityDelta: 2,
        romanceDelta: 2,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Shy',
        reply: `Wait a little longer, ${playerName}... earn my trust over time and propose betrothal before we speak wedding vows.`,
      };
    }
    const engagedDays = Math.max(0, day - (relation.betrothedDay ?? day));
    if (relation.status === 'betrothed' && engagedDays < 1) {
      return {
        ok: false,
        reason: 'Celebrate your engagement at least 1 day before the wedding.',
        affinityDelta: 1,
        romanceDelta: 2,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Flustered',
        reply: `We only just got betrothed today, ${playerName}! Let the village toast our engagement tonight and hold our wedding tomorrow.`,
      };
    }
    if (!hasEnclosedHouse || !hasOwnedBed) {
      return {
        ok: false,
        reason: 'Own an enclosed house (walls, roof & door) with a bed before wedding.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Practical',
        reply: `Where would we hang our coats after the vows, ${playerName}? Build an enclosed home with a wooden bed (or buy a village house) first!`,
      };
    }
    if (!availableLivingSpace) {
      return {
        ok: false,
        reason:
          insufficientSpaceReason ??
          'Your house lacks sufficient living space for your spouse. Expand it or add another bed first.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Practical',
        reply:
          insufficientSpaceReason ??
          `Your house has no free living space for both of us yet, ${playerName}! Expand your house with another bed or build a larger residence first.`,
      };
    }
    relation.married = true;
    relation.affinity = Math.max(relation.affinity, 85);
    relation.romance = 100;
    relation.status = 'spouse';
    relation.moodTag = 'Overjoyed';
    const vowLines = [
      `Before hearthfire and open sky, I take your hand as my ${gt.pSpouse}, ${playerName}! Where your roof and hearth stand, there our home shall be.`,
      `*${firstName} slips the ring over your finger, eyes shining bright.* Gladly I become your ${gt.nSpouse}, ${playerName} — through every frost, storm, and golden spring!`,
    ];
    return {
      ok: true,
      affinityDelta: 15,
      romanceDelta: 20,
      prevStatus,
      newStatus: 'spouse',
      mood: 'Overjoyed',
      triggerMarriage: true,
      reply: pick(vowLines, rng),
      chronicleText: `${playerName} and ${npc.name} were wed beneath the Hearth!`,
    };
  }

  if (action === 'propose') {
    if (relation.married) {
      return finalize(4, 4, `Forever already started, love — though I still smile whenever you ask.`, 'Affectionate');
    }
    if (!familyCompat.canMarry) {
      return {
        ok: false,
        reason: familyCompat.reason,
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Thoughtful',
        reply: familyCompat.reason,
      };
    }
    if (isPatron) {
      return {
        ok: false,
        reason: 'Patron spirits do not wed.',
        affinityDelta: 0,
        romanceDelta: 0,
        prevStatus,
        newStatus: prevStatus,
        mood: 'Solemn',
        reply: `Honored though my flame may feel, my oath belongs to the realm itself.`,
      };
    }
    if (currentSpouseNpcId && currentSpouseNpcId !== npc.id) {
      return finalize(-8, -15, `You’re already wed, ${playerName}! Keep your promises clean.`, 'Indignant');
    }
    if (daysKnown < 2) {
      return finalize(
        1,
        1,
        `Slow down, ${playerName}! We only just met recently — spend a few days getting to know me before asking for my hand.`,
        'Flustered'
      );
    }
    if (relation.affinity < 55 || relation.romance < 72) {
      return finalize(
        1,
        2,
        `Oh! That’s sudden, ${playerName}... I enjoy your company, truly, just court my heart a little longer first.`,
        'Flustered'
      );
    }
    relation.betrothedDay = day;
    const yesLines = [
      `${gt.nEmoteBlush} Yes — a thousand times yes, ${playerName}! I would be honored to become your ${gt.nSpouse} — let us hold our wedding tomorrow!`,
      `*${firstName} catches both your hands, beaming through happy tears.* Yes, my ${gt.pPretty} ${gt.pLad}! Let the whole village toast us tonight and wed us at dawn!`,
    ];
    return finalize(10, 18, pick(yesLines, rng), 'Delighted');
  }

  if (action === 'break_up') {
    if (!relation.married && relation.romance < 15) {
      return finalize(-6, -15, `Wait — there was barely anything between us to end, ${playerName}.`, 'Cold');
    }
    const wasMarried = relation.married;
    relation.married = false;
    relation.romance = 0;
    relation.betrothedDay = undefined;
    relation.affinity = clampAffinity(relation.affinity - (wasMarried ? 55 : 25));
    relation.status = computeRelationStatus(relation.affinity, 0, false);
    relation.moodTag = 'Heartbroken';
    return {
      ok: true,
      affinityDelta: wasMarried ? -55 : -25,
      romanceDelta: -100,
      prevStatus,
      newStatus: relation.status,
      mood: 'Heartbroken',
      triggerDivorce: wasMarried,
      reply: wasMarried
        ? `If the hearth between us has gone cold, ${playerName}, I won’t beg beside the ashes. Go your own road.`
        : `I see... better to speak plainly now than let false hopes linger. Take care, ${playerName}.`,
      chronicleText: wasMarried ? `${playerName} and ${npc.name} ended their marriage.` : undefined,
    };
  }

  if (action === 'insult') {
    const lines = [
      `Watch your mouth, ${playerName}! Talk like that again and we won’t be neighbors much longer, ${gt.pLad}.`,
      `Low blow — even goblins keep sharper manners than what just left your lips.`,
      `Keep walking before I lose my patience and fetch the gate watch, ${playerName}!`,
      `Bold words for a ${gt.pMan} hiding behind shiny boots. Step away from my door!`,
    ];
    return finalize(-14, -12, pick(lines, rng), 'Furious');
  }

  if (action === 'mock') {
    const lines = [
      `Laugh all you like, ${playerName}. Folks remember who sneered when trouble rolled in.`,
      `Clever tongue for a ${gt.pLad} still stumbling over tree roots out past the gate.`,
      `Keep grinning — next time you need a favor around ${townLabel}, remember that smirk.`,
      `Hmph. Easy to mock folks who keep the walls standing while you stroll by.`,
    ];
    return finalize(-10, -8, pick(lines, rng), 'Annoyed');
  }

  if (action === 'apologize') {
    if (relation.affinity >= 0) {
      const okLines = [
        `Nothing to forgive between us, ${playerName}, though I appreciate your gentle heart, ${gt.pLad}.`,
        `${gt.nEmoteNod} All clear on my ledger, ${gt.pGuy} — glad we look out for each other.`,
      ];
      return finalize(3, 1, pick(okLines, rng), 'Warm');
    }
    const lines = [
      `Takes backbone for a ${gt.pMan} to own a sharp word, ${playerName}. I’m still cautious, yet I respect the effort.`,
      `Alright, ${gt.pLad}... grudges rot the soul worse than frostbite. Let us start mending the fence between us.`,
      `${gt.nEmoteThink} Fair enough, ${playerName}. Show me patience going forward and we can leave old storms buried.`,
    ];
    return finalize(10, 0, pick(lines, rng), 'Measured');
  }

  if (relation.affinity <= -50 && (action === 'flirt' || action === 'sweet_words' || action === 'embrace')) {
    return finalize(
      -4,
      -5,
      `Save the sweet talk, ${playerName} — I have not forgotten how badly you crossed me!`,
      'Cold'
    );
  }

  if (action === 'flirt') {
    if (isPatron) {
      return finalize(2, 0, `Haha, mortal boldness never dims! Keep that spark for living hearts around town, ${gt.pLad}.`, 'Amused');
    }
    if (currentSpouseNpcId && currentSpouseNpcId !== npc.id) {
      return finalize(-6, 0, `Aren’t you already wed to another? Don’t tease trouble, ${playerName}.`, 'Guarded');
    }
    if (relation.affinity < 12) {
      return finalize(
        2,
        0,
        `Easy now, ${gt.pCharm} ${playerName}! We barely know each other yet — spend time talking as friends before trying to sweep me off my feet, ${gt.pLad}.`,
        'Amused'
      );
    }
    const usedRom = relation.romanceToday ?? 0;
    if (usedRom >= MAX_DAILY_ROMANCE_GAIN) {
      return finalize(
        1,
        0,
        `${gt.nEmoteBlush} Haha, you’ll turn my head completely if you keep that up today, ${playerName}! Save a wink for tomorrow, ${gt.pLad}.`,
        'Flattered'
      );
    }
    const pairPool = getGenderPairFlirtPool(npcGender, pGender, relation.married, relation.romance).map(expandSocial);
    const sigPool = (relation.married ? profile.spouse : profile.flirt).map(expandSocial);
    const lines = relation.married
      ? [
          ...pairPool,
          ...sigPool,
          `Still winking at your ${gt.nSpouse} across the apron, ${playerName}? Come here then, my ${gt.pSpouse}!`,
        ]
      : [
          ...pairPool,
          ...sigPool,
          `${gt.nEmoteBlush} Careful talking like that around ${townLabel}, ${gt.pPretty} ${playerName} — folk might start whispering about us!`,
        ];
    return finalize(Math.max(1, Math.round(3 * dimFactor)), Math.max(2, Math.round(7 * dimFactor)), pick(lines, rng), 'Flattered');
  }

  if (action === 'sweet_words') {
    if (isPatron || relation.romance < 15) {
      return finalize(3, relation.romance >= 15 ? 4 : 1, `Kind words carry far on a hard road, ${playerName}.`, 'Warm');
    }
    const lines = relation.married
      ? [
          `Whenever I hear your boots on the porch, my ${gt.pSpouse}, every ache in my shoulders melts away.`,
          `${gt.nEmoteBlush} Truly, ${gt.pDear} — building a life with you is the finest blessing this realm ever gave me.`,
          `I fell for your courage first, ${playerName}, yet it is your gentle voice that makes me glad to be your ${gt.nSpouse} every morning.`,
        ]
      : [
          `Whenever I hear your boots on the cobbles, the whole day shines a little brighter, ${gt.pPretty} ${playerName}.`,
          `${gt.nEmoteBlush} Truthfully, ${gt.pLad}? Knowing you’re out there watching over us makes every storm feel smaller.`,
          `You carry yourself with such warmth, ${playerName} — makes a ${gt.nMan} start imagining a shared hearth after dusk.`,
          `Nobody else in ${townLabel} makes me smile the way one quiet sentence from you does, ${gt.pCharm} ${playerName}.`,
        ];
    return finalize(Math.max(1, Math.round(4 * dimFactor)), Math.max(2, Math.round(8 * dimFactor)), pick(lines, rng), 'Affectionate');
  }

  if (action === 'embrace') {
    if (isPatron || relation.affinity < 25) {
      return finalize(2, 0, `Steady now, ${playerName} — a warm handshake will do just fine for today, ${gt.pLad}.`, 'Cordial');
    }
    const isRomantic = relation.romance >= 30 || relation.married;
    const romEmbraces = [
      `*${firstName} leans warmly into your embrace, resting ${gt.nHis} cheek lightly near your shoulder.* Stay safe out beyond the gates, ${relation.married ? `my ${gt.pSpouse}` : playerName}.`,
      `*${firstName} wraps ${gt.nHis} arms tight around you with a soft sigh.* Never realized how much I needed that until just now, ${relation.married ? gt.pDear : gt.pSweet}.`,
      `*${firstName} lingers a heartbeat longer before smiling up shyly.* Always come back whole to me, ${playerName}.`,
    ];
    const platonicEmbraces = [
      `*${firstName} clasps your shoulder with a hearty grin.* Good to know we’ve got each other’s backs, ${gt.pShield}!`,
      `*${firstName} gives you a brief, warm hug.* Always feels safer in ${townLabel} when you’re around, ${gt.pLad}!`,
    ];
    return finalize(
      Math.max(1, Math.round(5 * dimFactor)),
      isRomantic ? Math.max(2, Math.round(6 * dimFactor)) : 0,
      pick(isRomantic ? romEmbraces : platonicEmbraces, rng),
      isRomantic ? 'Adoring' : 'Warm'
    );
  }

  if (action === 'joke') {
    const jokes = [
      `${gt.nEmoteLaugh} Hah! Good one, ${gt.pLad} — I’m telling that at the tavern tonight before the brewer beats me to it!`,
      `*${firstName} laughs outright, wiping a tear from ${gt.nHis} eye.* Leave it to you to crack a joke with mud on your boots!`,
      `Haha, nearly dropped my tools! Come back with two more like that whenever the rain starts, ${playerName}.`,
      `Oh, dreadful pun — and somehow I’m still grinning like an apprentice! You’re dangerous company, ${gt.pLad}!`,
    ];
    return finalize(Math.max(1, Math.round(5 * dimFactor)), relation.romance >= 20 ? 1 : 0, pick(jokes, rng), 'Amused');
  }

  if (action === 'compliment') {
    const camLines = getGenderPairCamaraderieLines(npcGender, pGender).map(expandSocial);
    const lines = [
      `Well now, ${playerName} — nobody praised my work with half that warmth all week! Thank you, ${gt.pLad}.`,
      `Coming from a ${gt.pBlade} with your grit, that means a great deal. Always glad to see you!`,
      `${gt.nEmoteBlush} You’ve a kind eye, ${playerName}. Makes long hours in ${townLabel} feel light as feathers.`,
      ...camLines,
    ];
    return finalize(
      Math.max(1, Math.round(5 * dimFactor)),
      relation.romance >= 18 ? 1 : 0,
      pick(lines, rng),
      'Pleased'
    );
  }

  if (action === 'deep_talk') {
    const lines = [
      `${gt.nEmoteThink} Honestly, ${playerName}, my quiet worry at night is ${profile.nightFear}. Good talking with a ${gt.pMan} who truly listens.`,
      `Out here everyone asks for ore or bread — rarely does a friend sit down to hear how I unwind ${profile.hobby}. I trust you more after today, ${gt.pLad}.`,
      `Can I tell you a small memory? I still smile recalling ${profile.treasuredMemory}. Keeps my boots moving when frost hits hard.`,
      `Funny how fate works, ${playerName}: you stepped out of another world entirely, yet I feel like I’ve known you half my life.`,
      `Between the two of us, ${gt.pLad}: ${expandSocial(profile.secret)}`,
    ];
    return finalize(
      Math.max(1, Math.round(6 * dimFactor)),
      relation.romance >= 25 ? 2 : 0,
      pick(lines, rng),
      'Reflective'
    );
  }

  if (action === 'toast_drink') {
    const lines = [
      `Clink! To warm hearths, full bellies, and waking up with all fingers accounted for, ${playerName}!`,
      `Cheers, ${gt.pLad}! May our blades stay sharp, our ${profile.favoriteDish} stay hot, and our barrels never run dry!`,
      `${gt.nEmoteLaugh} Here’s to surviving another day in ${townLabel} — and to fine company like you, ${gt.pGuy}!`,
    ];
    return finalize(Math.max(1, Math.round(6 * dimFactor)), relation.romance >= 20 ? 2 : 0, pick(lines, rng), 'Merry');
  }

  // Default warm chat
  const warmLines = [
    `Always good sharing a quiet moment with you, ${playerName}. How are your packs holding up today, ${gt.pLad}?`,
    `${gt.nEmoteNod} Glad you stopped by! Even a five-minute chat beats staring at fence posts all afternoon.`,
    `You bring good energy wherever you walk, ${gt.pGuy}. Been daydreaming about ${profile.favoriteDish} all morning myself!`,
    `If you hear ${profile.musicTaste} drifting near my porch tonight, stop by and pull up a stool, ${playerName}!`,
  ];
  return finalize(Math.max(1, Math.round(4 * dimFactor)), relation.romance >= 25 ? 1 : 0, pick(warmLines, rng), 'Warm');
}

export function getSpouseDailyGiftItem(occupation?: WorldNPC['occupation'], day = 1): string {
  const bankByOcc: Record<string, string[]> = {
    baker: ['apple_tart', 'honey_cake', 'mushroom_pie', 'barley_loaf'],
    brewer: ['honey_mead', 'berry_cider', 'spiced_ale', 'tavern_ale'],
    butcher: ['smoked_boar_ham', 'seared_steak', 'spiced_sausage'],
    doctor: ['healing_salve', 'antidote_tonic', 'warmth_balm', 'linen_bandage'],
    blacksmith: ['field_repair_kit', 'iron_ingot', 'arrow_bundle'],
    farmer: ['cheese', 'churned_butter', 'berries', 'bread'],
    beekeeper: ['honey_jar', 'honey_cake', 'warmth_balm'],
    hunter: ['roast_venison', 'arrow_bundle', 'wolf_pelt'],
    fisherman: ['grilled_fish', 'smoked_fish', 'salted_fish'],
    scholar: ['glowcap_elixir', 'mana_vial', 'runestone'],
  };
  const pool = (occupation && bankByOcc[occupation]) || [
    'bread',
    'apple_tart',
    'honey_mead',
    'healing_salve',
    'roast_meat',
  ];
  return pool[Math.abs(day) % pool.length];
}

// ============================================================================
// FAMILY CHILDREN (SIMS-STYLE GROWTH & PARENTING)
// ============================================================================
const BOY_NAMES_BY_RACE: Record<RaceId, string[]> = {
  human: ['Rowan', 'Cedric', 'Arthur', 'Alden', 'Milo', 'Bram', 'Owen'],
  elf: ['Sylvar', 'Aelion', 'Theron', 'Lorian', 'Faelar', 'Caelum'],
  dwarf: ['Dain', 'Thorek', 'Bori', 'Krag', 'Brokk', 'Gimli'],
  ashborn: ['Ignis', 'Kaelen', 'Cinder', 'Pyre', 'Solan', 'Vesper'],
  goblin: ['Skritch', 'Nib', 'Grizzle', 'Snag', 'Pebble', 'Zik'],
  orc: ['Grokk', 'Thrak', 'Vrag', 'Morg', 'Krusk', 'Durok'],
  slime: ['Bloop', 'Pip', 'Dewdrop', 'Glim', 'Fizz', 'Plop'],
  kobold: ['Zikkit', 'Spark', 'Tink', 'Kip', 'Skitter', 'Flint'],
  skeleton: ['Marrow', 'Clack', 'Rattle', 'Vesper', 'Ossa', 'Grim'],
  wolf: ['Fang', 'Ashpaw', 'Timber', 'Fenris', 'Shade'],
  bear: ['Brumble', 'Koda', 'Oakclaw', 'Bramble', 'Boulders'],
  deer: ['Bramble', 'Hart', 'Fern', 'Gale', 'Willow'],
  crow: ['Quill', 'Cinderwing', 'Rook', 'Ink', 'Pip'],
};

const GIRL_NAMES_BY_RACE: Record<RaceId, string[]> = {
  human: ['Clara', 'Elora', 'Hazel', 'Maeve', 'Wren', 'Freya', 'Iris'],
  elf: ['Lyra', 'Seraphina', 'Elowen', 'Sylva', 'Naeris', 'Lirael'],
  dwarf: ['Hilda', 'Brynja', 'Sigrid', 'Astrid', 'Dagna', 'Runa'],
  ashborn: ['Ember', 'Sera', 'Vesta', 'Calida', 'Aurelia', 'Nyx'],
  goblin: ['Nixie', 'Bramble', 'Trix', 'Vex', 'Sprout', 'Zella'],
  orc: ['Ghorza', 'Urzul', 'Borka', 'Shautha', 'Mazoga', 'Kragga'],
  slime: ['Lumi', 'Bubbles', 'Ripple', 'Misty', 'Pearl', 'Puddle'],
  kobold: ['Sizz', 'Glimmer', 'Kiri', 'Vexi', 'Tinka', 'Amber'],
  skeleton: ['Ivory', 'Wisp', 'Rime', 'Sable', 'Noctis', 'Vela'],
  wolf: ['Luna', 'Silver', 'Frost', 'Briar', 'Frey'],
  bear: ['Maple', 'Honey', 'Clover', 'Ursa', 'Hazel'],
  deer: ['Fawn', 'Meadow', 'Daisy', 'Blossom', 'Star'],
  crow: ['Feather', 'Onyx', 'Echo', 'Nyx', 'Dusk'],
};

const CHILD_PERSONALITIES = [
  'Curious Stargazer',
  'Playful Scrapper',
  'Gentle Herbalist',
  'Bright Apprentice',
  'Bold Storyteller',
  'Cheerful Helper',
];

export function computeChildStage(birthDay: number, currentDay: number): ChildGrowthStage {
  const age = Math.max(0, currentDay - birthDay);
  if (age < 2) return 'baby';
  if (age < 5) return 'toddler';
  if (age < 9) return 'child';
  if (age < 13) return 'teen';
  return 'adult';
}

export function getChildStageLabel(stage: ChildGrowthStage | string): string {
  switch (stage) {
    case 'baby':
    case 'infant':
      return 'Baby';
    case 'toddler':
      return 'Toddler';
    case 'child':
      return 'Child';
    case 'teen':
      return 'Teenager';
    case 'adult':
      return 'Adult';
    default:
      return 'Child';
  }
}

export function getChildPaperDollScale(
  stage: ChildGrowthStage | string,
  race: RaceId
): { scaleX: number; scaleY: number } {
  const normalized: ChildGrowthStage = (stage as string) === 'infant' ? 'baby' : (stage as ChildGrowthStage);
  if (race === 'dwarf') {
    switch (normalized) {
      case 'baby':
        return { scaleX: 0.48, scaleY: 0.34 };
      case 'toddler':
        return { scaleX: 0.58, scaleY: 0.34 };
      case 'child':
        return { scaleX: 0.74, scaleY: 0.40 };
      case 'teen':
        return { scaleX: 0.92, scaleY: 0.47 };
      case 'adult':
        return { scaleX: 1.02, scaleY: 0.54 };
    }
  }
  switch (normalized) {
    case 'baby':
      return { scaleX: 0.38, scaleY: 0.38 };
    case 'toddler':
      return { scaleX: 0.48, scaleY: 0.46 };
    case 'child':
      return { scaleX: 0.64, scaleY: 0.62 };
    case 'teen':
      return { scaleX: 0.84, scaleY: 0.84 };
    case 'adult':
      return { scaleX: 1.0, scaleY: 1.0 };
  }
}

export function createFamilyChild(params: {
  player: Pick<CharacterSave, 'race' | 'name'>;
  spouse: WorldNPC;
  day: number;
  homeTx: number;
  homeTy: number;
  existingNames?: string[];
  kind?: 'birth' | 'adopt';
  rng?: () => number;
}): FamilyChild {
  const rng = params.rng ?? Math.random;
  const gender: CharacterGender = rng() < 0.5 ? 'female' : 'male';
  const spouseRace: RaceId = params.spouse.race ?? 'human';
  const adoptPool: RaceId[] =
    WARREN_GOBLINOID_RACES.has(params.player.race) && WARREN_GOBLINOID_RACES.has(spouseRace)
      ? ['goblin', 'orc', 'kobold']
      : ['human', 'elf', 'dwarf', 'ashborn'];
  const race: RaceId =
    params.kind === 'adopt'
      ? adoptPool[Math.floor(rng() * adoptPool.length)]
      : rng() < 0.5
        ? params.player.race
        : spouseRace;

  const namePool = gender === 'female' ? GIRL_NAMES_BY_RACE[race] : BOY_NAMES_BY_RACE[race];
  const used = new Set(params.existingNames ?? []);
  const available = namePool.filter((n) => !used.has(n));
  const name = pick(available.length > 0 ? available : namePool, rng);

  const skinMap: Record<RaceId, string[]> = {
    human: ['#f0c6a4', '#dfad86', '#f5d2b8', '#c68b61'],
    elf: ['#f2d6c4', '#e8c4b0', '#f7e1d1'],
    dwarf: ['#e5b493', '#d69e78', '#edc2a4'],
    ashborn: ['#c2846e', '#9c6457', '#d89b7e'],
    goblin: ['#6e9e46', '#5a8739', '#82b554'],
    orc: ['#4e7838', '#3f632d', '#5f8a47'],
    slime: ['#5ec4f2', '#44a8e0', '#7fd8ff'],
    kobold: ['#b85e37', '#9c4a2b', '#cf7446'],
    skeleton: ['#e3dfd3', '#cfc9b8', '#ede9dd'],
    wolf: ['#858a94', '#6d727d', '#a6abb5'],
    bear: ['#6e482b', '#573720', '#855a38'],
    deer: ['#b07b4a', '#99683c', '#c7925e'],
    crow: ['#252730', '#1d1f26', '#323542'],
  };
  const hairMap: Record<RaceId, string[]> = {
    human: ['#4d311f', '#8c5b32', '#261d19', '#c99345'],
    elf: ['#e7d288', '#d4d9e2', '#6a4628', '#8eb4d9'],
    dwarf: ['#a34824', '#5c3318', '#332419', '#c76c2a'],
    ashborn: ['#29181b', '#ff7b29', '#7d201c', '#f2b84b'],
    goblin: ['#262119', '#4a3520', '#1e2b18'],
    orc: ['#1c1816', '#3b2419', '#57524e'],
    slime: ['#a8ebff', '#7fd8ff', '#ffe27a'],
    kobold: ['#632717', '#c46c2b', '#2b1b16'],
    skeleton: ['#b8b2a2', '#d9d3c3', '#968f80'],
    wolf: ['#4a4e57', '#cfd4de', '#33363d'],
    bear: ['#422916', '#5e3c22', '#2e1c0f'],
    deer: ['#6e4726', '#8a5d34', '#d9c6a3'],
    crow: ['#14161c', '#2c3247', '#1a1c24'],
  };
  const eyeMap: Record<RaceId, string> = {
    human: '#2b4f78',
    elf: '#2f855a',
    dwarf: '#4d321c',
    ashborn: '#f7d66d',
    goblin: '#f2b838',
    orc: '#e0533c',
    slime: '#fff4a3',
    kobold: '#ffae33',
    skeleton: '#96e6ff',
    wolf: '#f2c14e',
    bear: '#3b2414',
    deer: '#2b1d12',
    crow: '#e8d9a8',
  };

  return {
    id: `child_${Date.now().toString(36)}_${Math.floor(rng() * 9999)}`,
    name,
    parentNpcId: params.spouse.id,
    parentNpcName: params.spouse.name,
    race,
    gender,
    skinColor: pick(skinMap[race], rng),
    hairColor: pick(hairMap[race], rng),
    eyeColor: eyeMap[race],
    stage: params.kind === 'adopt' ? 'toddler' : 'baby',
    birthDay: params.kind === 'adopt' ? Math.max(1, params.day - 2) : params.day,
    lastCareDay: params.day,
    affection: 72,
    playfulness: 68,
    learnedSkill: params.spouse.occupation ? `Little ${params.spouse.occupation}` : 'Hearthcraft',
    personality: pick(CHILD_PERSONALITIES, rng),
    x: params.homeTx * 32 + 24,
    y: params.homeTy * 32 + 24,
    facing: 1,
    walkPhase: 0,
    homeTx: params.homeTx,
    homeTy: params.homeTy,
    schedulePhase: 'play',
  };
}

export function performChildCareAction(
  child: FamilyChild,
  action: ChildCareActionId,
  day: number,
  playerName: string,
  playerGender?: CharacterGender,
  rng: () => number = Math.random
): {
  reply: string;
  affectionDelta: number;
  playfulnessDelta: number;
  mood: string;
  xpBonus: number;
} {
  child.lastCareDay = day;
  const stage: ChildGrowthStage = (child.stage as string) === 'infant' ? 'baby' : child.stage;
  const parentCall = playerGender === 'female' ? 'Mama' : playerGender === 'male' ? 'Papa' : playerName;
  const cHis = child.gender === 'female' ? 'her' : 'his';
  const cHe = child.gender === 'female' ? 'she' : 'he';
  const otherParentFirst = child.parentNpcName.split(' ')[0] || child.parentNpcName;
  let affectionDelta = 0;
  let playfulnessDelta = 0;
  let reply = '';
  let mood = 'Happy';
  let xpBonus = 8;

  if (action === 'feed') {
    affectionDelta = 10;
    playfulnessDelta = 4;
    mood = 'Content';
    reply =
      stage === 'baby'
        ? pick(
            [
              `*${child.name} coos happily from the cradle after a warm spoonful of honey milk, kicking ${cHis} tiny feet.*`,
              `*${child.name} curls ${cHis} little fingers around ${parentCall}’s sleeve and lets out a sleepy sigh.*`,
            ],
            rng
          )
        : stage === 'toddler'
          ? pick(
              [
                `"Yum-yum! More honey cake, ${parentCall}!" *${child.name} claps ${cHis} sticky hands.*`,
                `"Warm soup!" *${child.name} beams with a ring of porridge right across ${cHis} nose.*`,
              ],
              rng
            )
          : stage === 'adult'
            ? pick(
                [
                  `"Nothing beats a hot hearth meal together, ${parentCall}. Let me set bowls for ${otherParentFirst} too."`,
                  `"Still the finest supper in five provinces, ${parentCall} — missed eating by our own fire."`,
                ],
                rng
              )
            : pick(
                [
                  `"Mmm! Thank you, ${parentCall}! Can we save a crust of apple tart for ${otherParentFirst} too?"`,
                  `"Best berries ever, ${parentCall}!" *${child.name} grins wide and wipes crumbs off ${cHis} tunic.*`,
                ],
                rng
              );
  } else if (action === 'play') {
    affectionDelta = 9;
    playfulnessDelta = 14;
    mood = 'Delighted';
    xpBonus = 10;
    reply =
      stage === 'baby'
        ? pick(
            [
              `*${child.name} giggles inside the cradle and grabs onto your thumb with both tiny hands!*`,
              `*${child.name} bursts into bright bubbles of laughter whenever ${parentCall} wiggles ${cHis} wooden rattle!*`,
            ],
            rng
          )
        : stage === 'toddler'
          ? pick(
              [
                `"Up! Up, ${parentCall}!" *${child.name} wobbles excitedly around your boots, laughing nonstop!*`,
                `"Peek-a-boo!" *${child.name} hides behind ${cHis} tiny mittens, certain nobody can see ${child.gender === 'female' ? 'her' : 'him'}.*`,
              ],
              rng
            )
          : stage === 'adult'
            ? pick(
                [
                  `"Haha, still sparring or tossing horseshoes like old times, ${parentCall}? Don’t go easy on me!"`,
                  `"Careful, ${parentCall} — I grew faster than you remember!" *${child.name} laughs, tossing a pine-cone neatly into the bucket.*`,
                ],
                rng
              )
            : pick(
                [
                  `"Catch me if you can, ${parentCall}! Look how fast I can jump around the hearthstones!"`,
                  `*${child.name} strikes a heroic wooden-stick stance.* "I am guarding the cottage from three imaginary wyverns!"`,
                ],
                rng
              );
  } else if (action === 'tell_story') {
    affectionDelta = 11;
    playfulnessDelta = 6;
    mood = 'Awed';
    xpBonus = 12;
    reply =
      stage === 'baby'
        ? `*${child.name} yawns softly in the rocking cradle to the rhythm of ${parentCall}’s voice, ${cHis} eyes gleaming in the firelight.*`
        : stage === 'adult'
          ? pick(
              [
                `"Hearing how you walked out of another world never gets old, ${parentCall}. Every frontier needs songs like yours."`,
                `"One day I want to write down every road you and ${otherParentFirst} walked so nobody forgets."`,
              ],
              rng
            )
          : pick(
              [
                `"Tell the part about the Frostfang Wyvern and Aurelion’s ember again, ${parentCall}! One day I’m gonna explore every gate too!"`,
                `"Was the sky in your old world really full of glass towers, ${parentCall}?" *${child.name} rests ${cHis} chin on both hands, mesmerized.*`,
              ],
              rng
            );
  } else if (action === 'praise') {
    affectionDelta = 12;
    playfulnessDelta = 5;
    mood = 'Proud';
    reply =
      stage === 'baby'
        ? `*${child.name} beams proudly from the woven blanket and babbles a cheerful little tune while ${cHe} waves both arms.*`
        : stage === 'adult'
          ? `"Thank you, ${parentCall}. Everything I learned about ${child.learnedSkill} started right beside your hearth."`
          : pick(
              [
                `"Really, ${parentCall}?! ${otherParentFirst} let me sweep the doorstep all by myself today too!"`,
                `*${child.name} stands two inches taller, puffing out ${cHis} chest proudly.* "Just wait till you see what I help with tomorrow!"`,
              ],
              rng
            );
  } else {
    // teach_craft
    affectionDelta = 7;
    playfulnessDelta = 3;
    xpBonus = 16;
    mood = 'Focused';
    const skills = ['Whittling', 'Herb Sorting', 'Bread Kneading', 'Map Reading', 'Shield Stance', 'Runecraft'];
    if (stage !== 'baby') {
      child.learnedSkill = skills[(day + child.name.length) % skills.length];
    }
    reply =
      stage === 'baby'
        ? `*${child.name} watches ${parentCall}’s hands intently while tapping a tiny wooden rattle on the cradle rail.*`
        : stage === 'adult'
          ? `"Watch my form with ${child.learnedSkill} now, ${parentCall} — ready to pull my weight around the stronghold!"`
          : `"Look, ${parentCall}! I’m practicing ${child.learnedSkill} just like you showed me — ${cHe === 'she' ? 'am I a real apprentice yet' : 'just wait till I master it'}?"`;
  }

  child.affection = Math.min(100, child.affection + affectionDelta);
  child.playfulness = Math.min(100, child.playfulness + playfulnessDelta);
  return { reply, affectionDelta, playfulnessDelta, mood, xpBonus };
}

// ============================================================================
// NEIGHBOR GOSSIP & LIVE TOWN SOCIAL CHATTER
// ============================================================================
export function buildNpcNeighborGossip(
  speaker: Pick<WorldNPC, 'id' | 'name' | 'townName'>,
  townNpcs: Array<Pick<WorldNPC, 'id' | 'name' | 'roleTitle' | 'occupation'> & { gender?: CharacterGender }>,
  relations: Record<string, NpcRelationship>,
  rng: () => number = Math.random
): string | null {
  const peers = townNpcs.filter((n) => n.id !== speaker.id);
  if (peers.length === 0) return null;
  const peer = pick(peers, rng);
  const peerRel = relations[peer.id];
  const town = speaker.townName || 'town';
  const pG = resolveNpcGender(peer.id, peer.name, peer.gender);
  const he = pG === 'female' ? 'she' : 'he';
  const He = pG === 'female' ? 'She' : 'He';
  const him = pG === 'female' ? 'her' : 'him';
  const his = pG === 'female' ? 'her' : 'his';
  const peerProfile = getNpcCharacterProfile({
    npcId: peer.id,
    npcName: peer.name,
    occupation: peer.occupation,
    gender: pG,
    townName: town,
  });

  if (peerRel?.married) {
    const wedLines = [
      `Everyone in ${town} still smiles talking about your wedding with ${peer.name}! ${He} glows brighter every morning since you two shared vows.`,
      `Saw ${peer.name} whistling down the lane earlier — folks say marriage to you put a real spring in ${his} step!`,
    ];
    return pick(wedLines, rng);
  }
  if (peerRel && peerRel.affinity <= -35) {
    const tenseLines = [
      `Word around ${town} is there’s real tension between you and ${peer.name}. Watch your temper — or challenge ${him} to settle it clean.`,
      `${peer.name} grumbled under ${his} breath whenever your name came up at the square. A thoughtful gift or honest apology could mend that fence.`,
    ];
    return pick(tenseLines, rng);
  }
  if (peerRel && peerRel.romance >= 45) {
    const crushLines = [
      `You didn’t hear it from me, yet ${peer.name} turns bright pink every time someone mentions your name down the lane! ${He} clearly adores you.`,
      `Keep it quiet, alright? I caught ${peer.name} sneaking glances down the road waiting to see if you’d pass ${his} door today!`,
    ];
    return pick(crushLines, rng);
  }
  if (peerRel && (peerRel.duelsWon > 0 || peerRel.duelsLost > 0)) {
    return `Folks down at the tavern were still re-enacting your honor duel with ${peer.name} using wooden soup spoons — ${he} says you’ve got real grit!`;
  }
  const flavors = [
    `I saw ${peer.name} carrying fresh supplies past the square earlier — nobody works harder for ${town} than ${he} does.`,
    `Between you and me, ${peer.name} nearly burned supper last evening laughing too hard at a tavern riddle!`,
    `If you’ve a spare gift in your pack, ${peer.name} never forgets a thoughtful neighbor — word is ${he} has a huge soft spot for ${peerProfile.favoriteDish}.`,
    `Walked past ${peer.name}’s porch near dusk and caught ${him} peacefully ${peerProfile.hobby}. Nice seeing folks unwind.`,
    `${peer.name} told half the plaza ${he} can’t stand ${peerProfile.petPeeve} — honestly, I’m right on ${his} side!`,
    `Always heard ${peer.name} humming ${peerProfile.musicTaste} while tending ${his} chores as ${peer.roleTitle}.`,
  ];
  return pick(flavors, rng);
}

export function getNpcSocialAmbientLine(
  npcA: WorldNPC,
  npcB: WorldNPC,
  rng: () => number = Math.random
): string {
  const bFirst = npcB.name.split(' ')[0];
  const bGender = resolveNpcGender(npcB.id, npcB.name, npcB.gender);
  const bLad = bGender === 'female' ? 'lass' : 'lad';
  const aGender = resolveNpcGender(npcA.id, npcA.name, npcA.gender);
  const sameKin = aGender === bGender ? (aGender === 'female' ? 'sister' : 'brother') : bLad;

  if (npcA.schedulePhase === 'tavern' || npcB.schedulePhase === 'tavern') {
    const pub = [
      `Cheers, ${bFirst}!`,
      `Good ale tonight, ${bFirst}!`,
      `Haha, another round, ${bLad}!`,
      `Did you hear that tale, ${bFirst}?`,
      `Save a dumpling for me, ${bFirst}!`,
      `To dry roofs, ${sameKin}!`,
      `Sing the chorus again, ${bFirst}!`,
    ];
    return pick(pub, rng);
  }
  const lines = [
    `Morning, ${bFirst}!`,
    `Fair weather today, ${bFirst}.`,
    `Fine work there, ${bLad}!`,
    `How fares the shop, ${bFirst}?`,
    `Stay warm out there, ${sameKin}.`,
    `Did the caravan roll in, ${bFirst}?`,
    `Smells like fresh bread today!`,
    `Save me a tart later, ${bFirst}!`,
    `Keep your eyes sharp, ${bLad}.`,
    `See you at the hearth, ${bFirst}!`,
  ];
  return pick(lines, rng);
}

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
  npc: Pick<WorldNPC, 'name' | 'occupation' | 'faction' | 'factionId' | 'roleTitle'>,
  itemId: string,
  relation: NpcRelationship,
  playerName: string
): GiftReactionResult {
  const itemDef = ITEM_CATALOG[itemId];
  const itemName = itemDef?.name ?? itemId.replace(/_/g, ' ');
  const occ = npc.occupation || 'villager';
  const lovedList = OCCUPATION_LOVED_GIFTS[occ] ?? OCCUPATION_LOVED_GIFTS.villager;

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
    return {
      tier: 'disliked',
      affinityDelta: -5,
      romanceDelta: -2,
      mood: 'Uncertain',
      reply: `Erm... ${itemName}? Thank you for thinking of me, ${playerName}, though I truly have no use for that around my bench.`,
    };
  }

  if (isLoved) {
    return {
      tier: 'loved',
      affinityDelta: 20 + amendsBoost,
      romanceDelta: isRomanticGift ? 14 : relation.romance > 10 ? 6 : 2,
      mood: 'Delighted',
      reply: `By the Hearth — ${itemName}! You actually remembered what I prize most, ${playerName}. That warms my whole day!`,
    };
  }

  if (isRomanticGift) {
    return {
      tier: 'liked',
      affinityDelta: 14 + amendsBoost,
      romanceDelta: 15,
      mood: 'Flattered',
      reply: `For me? This ${itemName} smells wonderful, ${playerName}... you certainly know how to make a heart skip.`,
    };
  }

  return {
    tier: 'neutral',
    affinityDelta: 9 + Math.floor(amendsBoost / 2),
    romanceDelta: relation.romance > 15 ? 3 : 0,
    mood: 'Grateful',
    reply: `Why thank you, ${playerName}! Useful ${itemName} never sits idle long in my pack.`,
  };
}

export interface SocialExecutionParams {
  npc: WorldNPC;
  relation: NpcRelationship;
  action: SocialActionId;
  day: number;
  playerName: string;
  currentSpouseNpcId?: string | null;
  childrenCount?: number;
  hasEnclosedHouse?: boolean;
  hasOwnedBed?: boolean;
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
    currentSpouseNpcId,
    childrenCount = 0,
    hasEnclosedHouse = true,
    hasOwnedBed = true,
    hasActivePregnancy = false,
    hasPendingAdoption = false,
    rng = Math.random,
  } = params;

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
    return finalize(
      6,
      8,
      `Come away from the doorway, ${playerName}... the hearth is warm and our bed is ready.`,
      'Loving',
      {
        triggerIntimacy: true,
        chronicleText: `${playerName} and ${npc.name} shared a quiet evening together at home.`,
      }
    );
  }

  if (action === 'adopt_child') {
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
    relation.married = true;
    relation.affinity = Math.max(relation.affinity, 85);
    relation.romance = 100;
    relation.status = 'spouse';
    relation.moodTag = 'Overjoyed';
    return {
      ok: true,
      affinityDelta: 15,
      romanceDelta: 20,
      prevStatus,
      newStatus: 'spouse',
      mood: 'Overjoyed',
      triggerMarriage: true,
      reply: `Before hearthfire and open sky, I take your hand, ${playerName}! Where your roof and hearth stand, there our home shall be.`,
      chronicleText: `${playerName} and ${npc.name} were wed beneath the Hearth!`,
    };
  }

  if (action === 'propose') {
    if (relation.married) {
      return finalize(4, 4, `Forever already started, love — though I still smile whenever you ask.`, 'Affectionate');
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
    return finalize(
      10,
      18,
      `Yes — a thousand times yes, ${playerName}! Let us prepare our home and hold the wedding tomorrow!`,
      'Delighted'
    );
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
      `Watch your mouth, ${playerName}! Talk like that again and we won’t be neighbors much longer.`,
      `Low blow — even goblins keep sharper manners than what just left your lips.`,
      `Keep walking before my hammer finds better company than your shadow!`,
    ];
    return finalize(-14, -12, pick(lines, rng), 'Furious');
  }

  if (action === 'mock') {
    const lines = [
      `Laugh all you like, ${playerName}. Folks remember who sneered when trouble rolled in.`,
      `Clever tongue for someone still stumbling over tree roots out past the gate.`,
      `Keep grinning — next time you need a favor, remember that smirk.`,
    ];
    return finalize(-10, -8, pick(lines, rng), 'Annoyed');
  }

  if (action === 'apologize') {
    if (relation.affinity >= 0) {
      return finalize(3, 1, `Nothing to forgive between us, ${playerName}, though I appreciate your gentle heart.`, 'Warm');
    }
    const lines = [
      `Takes backbone to own a sharp word, ${playerName}. I’m still cautious, yet I respect the effort.`,
      `Alright... grudges rot the soul worse than frostbite. Let us start mending the fence between us.`,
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
      return finalize(2, 0, `Haha, mortal boldness never dims! Keep that spark for living hearts around town.`, 'Amused');
    }
    if (currentSpouseNpcId && currentSpouseNpcId !== npc.id) {
      return finalize(-6, 0, `Aren’t you married to another? Don’t tease trouble, ${playerName}.`, 'Guarded');
    }
    if (relation.affinity < 12) {
      return finalize(
        2,
        0,
        `Easy now, ${playerName}! We barely know each other yet — spend time talking as friends before trying to sweep me off my feet.`,
        'Amused'
      );
    }
    const usedRom = relation.romanceToday ?? 0;
    if (usedRom >= MAX_DAILY_ROMANCE_GAIN) {
      return finalize(
        1,
        0,
        `Haha, you’ll turn my head completely if you keep that up today, ${playerName}! Save a wink for tomorrow.`,
        'Flattered'
      );
    }
    const lines = relation.married
      ? [
          `Still winking at me across the apron after all these days, ${playerName}? Come here then!`,
          `Careful — one more look like that and chores are waiting till tomorrow, love.`,
        ]
      : [
          `Hah, my ears just turned warmer than the forge! You’ve a silver tongue, ${playerName}.`,
          `Careful talking like that around ${npc.townName ?? 'town'}, ${playerName} — folk might start whispering about us!`,
          `You always know right when to brighten a dreary shift, don’t you?`,
        ];
    return finalize(Math.max(1, Math.round(3 * dimFactor)), Math.max(2, Math.round(7 * dimFactor)), pick(lines, rng), 'Flattered');
  }

  if (action === 'sweet_words') {
    if (isPatron || relation.romance < 15) {
      return finalize(3, relation.romance >= 15 ? 4 : 1, `Kind words carry far on a hard road, ${playerName}.`, 'Warm');
    }
    const lines = [
      `Whenever I hear your boots on the cobbles, the whole day shines a little brighter, ${playerName}.`,
      `Truthfully? Knowing you’re out there watching over us makes every storm feel smaller.`,
    ];
    return finalize(Math.max(1, Math.round(4 * dimFactor)), Math.max(2, Math.round(8 * dimFactor)), pick(lines, rng), 'Affectionate');
  }

  if (action === 'embrace') {
    if (isPatron || relation.affinity < 25) {
      return finalize(2, 0, `Steady now, ${playerName} — a warm handshake will do just fine for today.`, 'Cordial');
    }
    const isRomantic = relation.romance >= 30 || relation.married;
    return finalize(
      Math.max(1, Math.round(5 * dimFactor)),
      isRomantic ? Math.max(2, Math.round(6 * dimFactor)) : 0,
      isRomantic
        ? `*${firstName} leans warmly into your embrace.* Stay safe out beyond the gates, ${playerName}.`
        : `*${firstName} clasps your shoulder with a hearty grin.* Good to know we’ve got each other’s backs!`,
      isRomantic ? 'Adoring' : 'Warm'
    );
  }

  if (action === 'joke') {
    const jokes = [
      `Hah! Good one — I’m telling that at the tavern tonight before the brewer beats me to it!`,
      `*${firstName} laughs outright.* Leave it to you to crack a joke with mud on your boots!`,
      `Haha, nearly dropped my mug! Come back with two more like that whenever the rain starts.`,
    ];
    return finalize(Math.max(1, Math.round(5 * dimFactor)), relation.romance >= 20 ? 1 : 0, pick(jokes, rng), 'Amused');
  }

  if (action === 'compliment') {
    const lines = [
      `Well now, ${playerName} — nobody praised my work with half that warmth all week! Thank you.`,
      `Coming from someone with your grit, that means a great deal. Always glad to see you!`,
      `You’ve a kind eye, ${playerName}. Makes long hours in {town} feel light as feathers.`.replace(
        '{town}',
        npc.townName || 'town'
      ),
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
      `Honestly, ${playerName}, sometimes I lie awake listening to the wind and wonder how calm the realm could be once the mist clears. Good talking with someone who truly listens.`,
      `Out here everyone asks for ore or bread — rarely does a friend just sit down and share what weighs on their heart. I trust you more after today.`,
      `Funny how fate works: you stepped out of another world entirely, yet I feel like I’ve known you half my life.`,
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
      `Cheers, friend! May our blades stay sharp and our barrels never run dry!`,
    ];
    return finalize(Math.max(1, Math.round(6 * dimFactor)), relation.romance >= 20 ? 2 : 0, pick(lines, rng), 'Merry');
  }

  // Default warm chat
  const warmLines = [
    `Always good sharing a quiet moment with you, ${playerName}. How are your packs holding up today?`,
    `Glad you stopped by! Even a five-minute chat beats staring at fence posts all afternoon.`,
    `You bring good energy wherever you walk, ${playerName}. Mind the woods after dusk!`,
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
};

const GIRL_NAMES_BY_RACE: Record<RaceId, string[]> = {
  human: ['Clara', 'Elora', 'Hazel', 'Maeve', 'Wren', 'Freya', 'Iris'],
  elf: ['Lyra', 'Seraphina', 'Elowen', 'Sylva', 'Naeris', 'Lirael'],
  dwarf: ['Hilda', 'Brynja', 'Sigrid', 'Astrid', 'Dagna', 'Runa'],
  ashborn: ['Ember', 'Sera', 'Vesta', 'Calida', 'Aurelia', 'Nyx'],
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
  const race: RaceId =
    params.kind === 'adopt'
      ? (['human', 'elf', 'dwarf', 'ashborn'][Math.floor(rng() * 4)] as RaceId)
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
  };
  const hairMap: Record<RaceId, string[]> = {
    human: ['#4d311f', '#8c5b32', '#261d19', '#c99345'],
    elf: ['#e7d288', '#d4d9e2', '#6a4628', '#8eb4d9'],
    dwarf: ['#a34824', '#5c3318', '#332419', '#c76c2a'],
    ashborn: ['#29181b', '#ff7b29', '#7d201c', '#f2b84b'],
  };
  const eyeMap: Record<RaceId, string> = {
    human: '#2b4f78',
    elf: '#2f855a',
    dwarf: '#4d321c',
    ashborn: '#f7d66d',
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
  playerName: string
): {
  reply: string;
  affectionDelta: number;
  playfulnessDelta: number;
  mood: string;
  xpBonus: number;
} {
  child.lastCareDay = day;
  const stage: ChildGrowthStage = (child.stage as string) === 'infant' ? 'baby' : child.stage;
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
        ? `*${child.name} coos happily from the cradle after a warm spoonful of honey milk.*`
        : stage === 'toddler'
          ? `"Yum-yum! More honey cake, ${playerName}!" *${child.name} claps sticky hands.*`
          : stage === 'adult'
            ? `"Nothing beats a hot hearth meal together, ${playerName}. Let me set bowls for ${child.parentNpcName} too."`
            : `"Mmm! Thank you, ${playerName}! Can we save a crust of apple tart for ${child.parentNpcName} too?"`;
  } else if (action === 'play') {
    affectionDelta = 9;
    playfulnessDelta = 14;
    mood = 'Delighted';
    xpBonus = 10;
    reply =
      stage === 'baby'
        ? `*${child.name} giggles inside the cradle and grabs onto your thumb with both tiny hands!*`
        : stage === 'toddler'
          ? `"Up! Up!" *${child.name} wobbles excitedly around your boots, laughing nonstop!*`
          : stage === 'adult'
            ? `"Haha, still sparring or tossing horseshoes like old times, ${playerName}? Don’t go easy on me!"`
            : `"Catch me if you can, ${playerName}! Look how fast I can jump around the hearthstones!"`;
  } else if (action === 'tell_story') {
    affectionDelta = 11;
    playfulnessDelta = 6;
    mood = 'Awed';
    xpBonus = 12;
    reply =
      stage === 'baby'
        ? `*${child.name} yawns softly in the rocking cradle to the rhythm of your voice, eyes gleaming in the firelight.*`
        : stage === 'adult'
          ? `"Hearing how you walked out of another world never gets old, ${playerName}. Every frontier needs songs like yours."`
          : `"Tell the part about the Frostfang Wyvern and Aurelion’s ember again! One day I’m gonna explore every gate too!"`;
  } else if (action === 'praise') {
    affectionDelta = 12;
    playfulnessDelta = 5;
    mood = 'Proud';
    reply =
      stage === 'baby'
        ? `*${child.name} beams proudly from the woven blanket and babbles a cheerful little tune.*`
        : stage === 'adult'
          ? `"Thank you, ${playerName}. Everything I learned about ${child.learnedSkill} started right beside your hearth."`
          : `"Really?! ${child.parentNpcName} let me sweep the doorstep all by myself today too!"`;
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
        ? `*${child.name} watches your hands intently while tapping a tiny wooden rattle on the cradle rail.*`
        : stage === 'adult'
          ? `"Watch my form with ${child.learnedSkill} now, ${playerName} — ready to pull my weight around the stronghold!"`
          : `"Look! I’m practicing ${child.learnedSkill} just like you showed me!"`;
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
  townNpcs: Pick<WorldNPC, 'id' | 'name' | 'roleTitle' | 'occupation'>[],
  relations: Record<string, NpcRelationship>,
  rng: () => number = Math.random
): string | null {
  const peers = townNpcs.filter((n) => n.id !== speaker.id);
  if (peers.length === 0) return null;
  const peer = pick(peers, rng);
  const peerRel = relations[peer.id];
  const town = speaker.townName || 'town';

  if (peerRel?.married) {
    return `Everyone in ${town} still smiles talking about your wedding with ${peer.name}! You two brought real warmth into these walls.`;
  }
  if (peerRel && peerRel.affinity <= -35) {
    return `Word around ${town} is there’s real tension between you and ${peer.name}. Watch your temper — or challenge them to settle it clean.`;
  }
  if (peerRel && peerRel.romance >= 45) {
    return `You didn’t hear it from me, yet ${peer.name} lights up every time someone mentions your name down the lane!`;
  }
  const flavors = [
    `I saw ${peer.name} carrying fresh supplies past the square earlier — nobody works harder for ${town}.`,
    `Between you and me, ${peer.name} nearly burned supper last evening laughing too hard at a tavern riddle!`,
    `If you’ve a spare gift in your pack, ${peer.name} never forgets a thoughtful neighbor.`,
  ];
  return pick(flavors, rng);
}

export function getNpcSocialAmbientLine(
  npcA: WorldNPC,
  npcB: WorldNPC,
  rng: () => number = Math.random
): string {
  const bFirst = npcB.name.split(' ')[0];
  if (npcA.schedulePhase === 'tavern' || npcB.schedulePhase === 'tavern') {
    const pub = [
      `Cheers, ${bFirst}!`,
      `Good ale tonight, ${bFirst}!`,
      `Haha, another round!`,
      `Did you hear that tale, ${bFirst}?`,
    ];
    return pick(pub, rng);
  }
  const lines = [
    `Morning, ${bFirst}!`,
    `Fair weather today, ${bFirst}.`,
    `Fine work, ${bFirst}!`,
    `How fares the shop, ${bFirst}?`,
    `Stay warm out there, ${bFirst}.`,
  ];
  return pick(lines, rng);
}

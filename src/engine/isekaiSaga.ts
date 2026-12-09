import {
  ActiveWorldEvent,
  EnemyKind,
  FactionId,
  MonsterSettlementInfo,
  PlayableOriginKind,
  Quest,
  RaceId,
  RegionId,
  ThreefoldEndingId,
  WorldConsequences,
  WorldEventKind,
} from '../types/game';

export const ALL_FACTION_IDS: FactionId[] = [
  'guild',
  'hearthwardens',
  'dawnblade',
  'iron_syndicate',
  'verdant_circle',
  'arcane_collegium',
  'shadow_veil',
  'ashen_order',
  'monster_horde',
];

export type FactionGroup = 'civic' | 'arcane_wild' | 'shadow_horde';

export interface FactionDetail {
  id: FactionId;
  name: string;
  shortName: string;
  group: FactionGroup;
  motto: string;
  seat: string;
  desc: string;
  oathEffect: string;
  standingNotes: string;
  ally?: FactionId;
  rival?: FactionId;
  sealVariant: 'gold' | 'emerald' | 'crimson';
  accentColor: string;
  borderColor: string;
  barColor: string;
  ranks: [string, string, string, string, string]; // Neutral, Friendly, Honored, Exalted, Hostile
}

export const FACTION_DETAILS: Record<FactionId, FactionDetail> = {
  guild: {
    id: 'guild',
    name: "Adventurers' Guild",
    shortName: 'Guild',
    group: 'civic',
    motto: 'Steel, Coin & Open Roads',
    seat: 'Oakhaven Guildhall & Frontier Outposts',
    desc: 'A chartered fellowship of otherworlders, scouts, and bounty hunters who keep the five provinces linked by road and blade.',
    oathEffect: '+15% quest gold & XP payouts and immediate merchant trust across Guild halls.',
    standingNotes: 'Raised by completing bounty contracts, aiding Guild citadels, and escorting or defending frontier roads.',
    ally: 'hearthwardens',
    rival: 'shadow_veil',
    sealVariant: 'gold',
    accentColor: '#f2cf78',
    borderColor: '#cfa15a',
    barColor: 'linear-gradient(90deg, #8a6220 0%, #e6be67 100%)',
    ranks: ['Guild Freelancer', 'Bronze Contractor', 'Silver Vanguard', 'Grand Guild Champion', 'Blacklisted Outcast'],
  },
  hearthwardens: {
    id: 'hearthwardens',
    name: 'The Hearthwardens',
    shortName: 'Hearthwardens',
    group: 'civic',
    motto: 'Keep the Ember Alight',
    seat: 'Sanctuary Hearth & Farming Villages',
    desc: 'Stoic builders, millers, smiths, and militia defending surviving farming settlements and lighting watchfires against the night.',
    oathEffect: '+15% max HP bastion vigor, +2 Defense, and steadfast village market goodwill.',
    standingNotes: 'Raised by slaying threats near town gates, fortifying palisades, supplying stalls, and building village homes.',
    ally: 'dawnblade',
    rival: 'monster_horde',
    sealVariant: 'emerald',
    accentColor: '#87d699',
    borderColor: '#5fa872',
    barColor: 'linear-gradient(90deg, #2b663b 0%, #71c986 100%)',
    ranks: ['Ember Watcher', 'Gate Sentinel', 'Bastion Captain', 'High Hearthlord', 'Oathbreaker'],
  },
  dawnblade: {
    id: 'dawnblade',
    name: 'Order of the Dawnblade',
    shortName: 'Dawnblade',
    group: 'civic',
    motto: 'By Sun and Sacred Steel',
    seat: 'Highcrown Citadel & Frostwatch Bastion',
    desc: 'Radiant paladins, sun-clerics, and demon-slayers sworn to break Demon King Malgorth and cleanse the Pale Sundering.',
    oathEffect: '+22% radiant smite damage against undead, necromancers, and demonic foes.',
    standingNotes: 'Raised by purging crypts, defeating Blood Moon bosses, closing Abyssal Rifts, and opposing the Demon King.',
    ally: 'hearthwardens',
    rival: 'ashen_order',
    sealVariant: 'gold',
    accentColor: '#ffe082',
    borderColor: '#e5b84b',
    barColor: 'linear-gradient(90deg, #a86c14 0%, #ffe082 100%)',
    ranks: ['Sunlit Squire', 'Dawn Initiate', 'Radiant Justiciar', 'Seraphic Paragon', 'Marked Heretic'],
  },
  iron_syndicate: {
    id: 'iron_syndicate',
    name: 'Ironhammer Syndicate',
    shortName: 'Ironhammer',
    group: 'civic',
    motto: 'From Furnace to Fortune',
    seat: 'Kraghammer Hold & Ashcrag Quarry',
    desc: 'Dwarven forge-barons, deep-vein prospectors, and master armorers controlling ore assays and runesteel craftsmanship.',
    oathEffect: '+25% bonus mining ore yield and +12% heavy melee impact with axes & maces.',
    standingNotes: 'Raised by extracting ores, smelting ingots, completing smithy commissions, and clearing deep mine vaults.',
    ally: 'guild',
    rival: 'monster_horde',
    sealVariant: 'gold',
    accentColor: '#e8a86b',
    borderColor: '#c47b3b',
    barColor: 'linear-gradient(90deg, #70411c 0%, #e8a86b 100%)',
    ranks: ['Ore Runner', 'Quarry Foreman', 'Master Smelter', 'High Thane of the Anvil', 'Grudge-Listed'],
  },
  verdant_circle: {
    id: 'verdant_circle',
    name: 'The Verdant Circle',
    shortName: 'Verdant Circle',
    group: 'arcane_wild',
    motto: 'Roots Outlast Crowns',
    seat: 'Mirewatch Abbey & Gloomwood Groves',
    desc: 'Elven druids, herbalists, and beast-wardens tending sacred groves, fen lotuses, and the fragile balance of wild magic.',
    oathEffect: '+25% herb & timber harvest yield and gentler stamina drain while traversing wilds.',
    standingNotes: 'Raised by gathering herbs and mushrooms, answering Sylvan Ley-Blooms, and preserving wilderness shrines.',
    ally: 'arcane_collegium',
    rival: 'ashen_order',
    sealVariant: 'emerald',
    accentColor: '#7be0a5',
    borderColor: '#3f9c68',
    barColor: 'linear-gradient(90deg, #1b5c3f 0%, #7be0a5 100%)',
    ranks: ['Sapling Walker', 'Grove Tender', 'Thornspeaker', 'Archdruid of the Canopy', 'Blight-Bearer'],
  },
  arcane_collegium: {
    id: 'arcane_collegium',
    name: 'Arcane Collegium',
    shortName: 'Collegium',
    group: 'arcane_wild',
    motto: 'Knowledge Binds the Rift',
    seat: 'Sunspire Vault & Cinderkeep Sanctuary',
    desc: 'Otherworlder lorekeepers, ley-cartographers, and spellweavers studying the summoning magic that binds heroes to this realm.',
    oathEffect: '-20% spell mana cost and +18% elemental & arcane spell damage.',
    standingNotes: 'Raised by harvesting runestones and mana gel, studying treatises, closing Abyssal Rifts, and exploring provinces.',
    ally: 'verdant_circle',
    rival: 'shadow_veil',
    sealVariant: 'gold',
    accentColor: '#7cc6f7',
    borderColor: '#4c94cc',
    barColor: 'linear-gradient(90deg, #1c4c7a 0%, #7cc6f7 100%)',
    ranks: ['Rift Acolyte', 'Ley Scholar', 'Spellwright Fellow', 'Archmagus of the Rift', 'Expelled Rogue'],
  },
  shadow_veil: {
    id: 'shadow_veil',
    name: 'The Shadow Veil',
    shortName: 'Shadow Veil',
    group: 'shadow_horde',
    motto: 'Unseen Hands Move Thrones',
    seat: "Skald's Haven, Reedport & Sunpier Back-Alleys",
    desc: 'Smugglers, highway brokers, spies, and night-runners trading whispered secrets and rare contraband across every port.',
    oathEffect: 'Highway Bandits leave you unharmed unless struck, +22% stealth strike damage & +20% coin drops.',
    standingNotes: 'Raised by stealth errands, night survival contracts, and clearing rival monsters from smuggling lanes.',
    ally: 'monster_horde',
    rival: 'guild',
    sealVariant: 'crimson',
    accentColor: '#d998a4',
    borderColor: '#8c4252',
    barColor: 'linear-gradient(90deg, #421a24 0%, #c96b7e 100%)',
    ranks: ['Alley Runner', 'Silent Cutpurse', 'Nightbroker', 'Whispering Sovereign', 'Marked for Silence'],
  },
  ashen_order: {
    id: 'ashen_order',
    name: 'The Ashen Order',
    shortName: 'Ashen Order',
    group: 'shadow_horde',
    motto: 'What Rises Shall Endure',
    seat: 'Duskwatch Coven & Ashcoven Altar',
    desc: 'Reclusive necromantic covens who bind drifting miasma within ancient barrows and command the risen host of the frontier.',
    oathEffect: 'Walk unharmed among risen corpses, bone archers, and Coven necromancers unless you strike first.',
    standingNotes: 'Slaying Coven undead while pledged loses standing (-8 Rep). Outlaws, goblins, and spiders are fair game.',
    ally: 'shadow_veil',
    rival: 'dawnblade',
    sealVariant: 'crimson',
    accentColor: '#c99df2',
    borderColor: '#9a63d6',
    barColor: 'linear-gradient(90deg, #522970 0%, #b178e6 100%)',
    ranks: ['Ash Neophyte', 'Barrow Binder', 'Grave Prelate', 'Lich-Sworn Archon', 'Profaner'],
  },
  monster_horde: {
    id: 'monster_horde',
    name: 'The Ironfang Horde',
    shortName: 'Ironfang Horde',
    group: 'shadow_horde',
    motto: 'Fang, Claw & Free Warrens',
    seat: 'Grotfang Warren, Bloodtusk Hold & Slimebrook Den',
    desc: 'An unruly confederation of goblins, orcs, kobolds, and sentient slimes carving independent monster settlements free from both Crown and Demon King.',
    oathEffect: 'Wild goblins, orcs, kobolds, and slimes treat you as kin unless attacked. Grants trade & shelter in all Monster Settlements.',
    standingNotes: 'Monster lineages begin Friendly here! Humanoids can still earn Horde favor through tribute quests and slaying Demon King agents.',
    ally: 'shadow_veil',
    rival: 'hearthwardens',
    sealVariant: 'emerald',
    accentColor: '#a3d95b',
    borderColor: '#6d9c30',
    barColor: 'linear-gradient(90deg, #3b5916 0%, #a3d95b 100%)',
    ranks: ['Camp Straggler', 'Warren Blood-Kin', 'Tusk-Sworn Raider', 'Warchief of the Five Dens', 'Hunted Prey'],
  },
};

export function getFactionRankTitle(factionId: FactionId, rep: number): string {
  const detail = FACTION_DETAILS[factionId];
  if (!detail) return 'Traveler';
  if (rep < 0) return detail.ranks[4];
  if (rep >= 150) return detail.ranks[3];
  if (rep >= 80) return detail.ranks[2];
  if (rep >= 30) return detail.ranks[1];
  return detail.ranks[0];
}

export interface FactionOathBonuses {
  questRewardMult: number;
  maxHpMult: number;
  defenseFlat: number;
  smiteUndeadDemonMult: number;
  miningYieldMult: number;
  heavyMeleeMult: number;
  herbWoodYieldMult: number;
  spellManaCostMult: number;
  spellDamageMult: number;
  stealthDamageMult: number;
  coinDropMult: number;
  banditTruce: boolean;
  covenTruce: boolean;
  monsterHordeTruce: boolean;
}

export function getFactionOathBonuses(
  allegiance: FactionId | null | undefined,
  factions: Partial<Record<FactionId, number>>
): FactionOathBonuses {
  const rep = allegiance ? (factions[allegiance] ?? 0) : 0;
  const active = allegiance && rep >= 0 ? allegiance : null;
  return {
    questRewardMult: active === 'guild' ? 1.15 : 1,
    maxHpMult: active === 'hearthwardens' ? 1.15 : 1,
    defenseFlat: active === 'hearthwardens' ? 2 : 0,
    smiteUndeadDemonMult: active === 'dawnblade' ? 1.22 : 1,
    miningYieldMult: active === 'iron_syndicate' ? 1.25 : 1,
    heavyMeleeMult: active === 'iron_syndicate' ? 1.12 : 1,
    herbWoodYieldMult: active === 'verdant_circle' ? 1.25 : 1,
    spellManaCostMult: active === 'arcane_collegium' ? 0.8 : 1,
    spellDamageMult: active === 'arcane_collegium' ? 1.18 : 1,
    stealthDamageMult: active === 'shadow_veil' ? 1.22 : 1,
    coinDropMult: active === 'shadow_veil' ? 1.2 : 1,
    banditTruce: active === 'shadow_veil' || (factions.shadow_veil ?? 0) >= 80,
    covenTruce: active === 'ashen_order' || (factions.ashen_order ?? 0) >= 80,
    monsterHordeTruce: active === 'monster_horde' || (factions.monster_horde ?? 0) >= 60,
  };
}

// ============================================================================
// PLAYABLE ORIGIN HELPERS (HUMANOID / MONSTER / ANIMAL)
// ============================================================================

export const HUMANOID_RACE_IDS: RaceId[] = ['human', 'elf', 'dwarf', 'ashborn'];
export const MONSTER_RACE_IDS: RaceId[] = ['goblin', 'orc', 'slime', 'kobold', 'skeleton'];
export const ANIMAL_RACE_IDS: RaceId[] = ['wolf', 'bear', 'deer', 'crow'];
export const ALL_RACE_IDS: RaceId[] = [...HUMANOID_RACE_IDS, ...MONSTER_RACE_IDS, ...ANIMAL_RACE_IDS];

export function getOriginKind(race: RaceId | undefined): PlayableOriginKind {
  if (!race) return 'humanoid';
  if (MONSTER_RACE_IDS.includes(race)) return 'monster';
  if (ANIMAL_RACE_IDS.includes(race)) return 'animal';
  return 'humanoid';
}

export function isMonsterRace(race: RaceId | undefined): boolean {
  return getOriginKind(race) === 'monster';
}

export function isAnimalRace(race: RaceId | undefined): boolean {
  return getOriginKind(race) === 'animal';
}

const HORDE_ENEMY_KINDS = new Set<EnemyKind>([
  'goblin_raider',
  'orc_brute',
  'kobold_scout',
  'mana_slime',
]);

const UNDEAD_ENEMY_KINDS = new Set<EnemyKind>([
  'corpse',
  'bone_archer',
  'fog_stalker',
  'crypt_knight',
  'necromancer',
  'wraith',
  'plague_rider',
  'bone_golem',
]);

const DEMONIC_ENEMY_KINDS = new Set<EnemyKind>(['demon_general', 'demon_king']);

export function isUndeadOrDemon(kind: EnemyKind): boolean {
  return UNDEAD_ENEMY_KINDS.has(kind) || DEMONIC_ENEMY_KINDS.has(kind);
}

export function isHordeMonsterKind(kind: EnemyKind): boolean {
  return HORDE_ENEMY_KINDS.has(kind);
}

/**
 * Returns true if a wild enemy accepts the player as kin/ally and should NOT
 * initiate hostile aggro unless the player strikes them first.
 * Demon King Malgorth & his Abyssal Lieutenants ALWAYS remain hostile bosses!
 */
export function isEnemyPeacefulTowardPlayer(params: {
  enemyKind: EnemyKind;
  enemyAggroed?: boolean;
  playerRace: RaceId;
  allegiance?: FactionId | null;
  factions: Partial<Record<FactionId, number>>;
}): boolean {
  if (params.enemyAggroed) return false;
  if (DEMONIC_ENEMY_KINDS.has(params.enemyKind) || params.enemyKind === 'mimic_chest') return false;

  const bonuses = getFactionOathBonuses(params.allegiance, params.factions);
  const origin = getOriginKind(params.playerRace);

  // Skeleton player & Ashen Order oath walk safely among undead
  if (UNDEAD_ENEMY_KINDS.has(params.enemyKind)) {
    if (params.playerRace === 'skeleton' && (params.factions.ashen_order ?? 0) >= 0) return true;
    if (bonuses.covenTruce) return true;
  }

  // Playable monsters & Ironfang Horde allies walk safely among goblins/orcs/kobolds/slimes
  if (HORDE_ENEMY_KINDS.has(params.enemyKind)) {
    if (origin === 'monster' && (params.factions.monster_horde ?? 0) >= 0) return true;
    if (bonuses.monsterHordeTruce) return true;
  }

  // Additional natural monster kinship: beasts tolerate animal/monster forms slightly better
  if (params.enemyKind === 'blight_hound' && params.playerRace === 'wolf') return true;
  if (params.enemyKind === 'dire_bat' && params.playerRace === 'crow') return true;
  if (params.enemyKind === 'forest_dryad' && origin === 'animal') return true;

  // Shadow Veil oath truce with highway bandits
  if (params.enemyKind === 'bandit_raider' && bonuses.banditTruce) return true;

  return false;
}

export function getInitialFactionStandings(race: RaceId): Record<FactionId, number> {
  const origin = getOriginKind(race);
  if (origin === 'monster') {
    const isUndead = race === 'skeleton';
    return {
      guild: -35,
      hearthwardens: -45,
      dawnblade: isUndead ? -65 : -45,
      iron_syndicate: -25,
      verdant_circle: -10,
      arcane_collegium: race === 'slime' ? 5 : -10,
      shadow_veil: 20,
      ashen_order: isUndead ? 65 : 15,
      monster_horde: 60,
    };
  }
  if (origin === 'animal') {
    return {
      guild: -15,
      hearthwardens: -10,
      dawnblade: 0,
      iron_syndicate: -15,
      verdant_circle: 45,
      arcane_collegium: 5,
      shadow_veil: 0,
      ashen_order: -10,
      monster_horde: 10,
    };
  }
  // Humanoid defaults (preserving existing guild=15, hearthwardens=25, ashen_order=10 for tests!)
  return {
    guild: 15,
    hearthwardens: 25,
    ashen_order: 10,
    dawnblade: race === 'ashborn' ? 0 : 15,
    verdant_circle: race === 'elf' ? 35 : 10,
    iron_syndicate: race === 'dwarf' ? 40 : 10,
    arcane_collegium: race === 'ashborn' || race === 'elf' ? 25 : 10,
    shadow_veil: 5,
    monster_horde: -30,
  };
}

export function getAnimalFactionStanding(
  factions: Partial<Record<FactionId, number>>,
  bonusFavor?: { kingdom?: number; monster?: number }
): {
  kingdomRep: number;
  monsterRep: number;
  kingdomTier: string;
  monsterTier: string;
  kingdomPerks: Array<{ threshold: number; title: string; desc: string; unlocked: boolean }>;
  monsterPerks: Array<{ threshold: number; title: string; desc: string; unlocked: boolean }>;
} {
  // Civic baseline averages around 15-40 when neutral/helpful; scale cleanly 0..100
  const civicAvg =
    ((factions.hearthwardens ?? 0) +
      (factions.guild ?? 0) +
      (factions.dawnblade ?? 0) +
      (factions.verdant_circle ?? 0) * 0.5) /
    3.5;
  const kingdomRep = Math.max(0, Math.min(100, Math.round(35 + civicAvg * 0.75 + (bonusFavor?.kingdom ?? 0))));

  const wildAvg =
    ((factions.monster_horde ?? 0) +
      (factions.ashen_order ?? 0) * 0.5 +
      (factions.verdant_circle ?? 0) * 0.4) /
    1.9;
  const monsterRep = Math.max(0, Math.min(100, Math.round(32 + wildAvg * 0.7 + (bonusFavor?.monster ?? 0))));

  const tierLabel = (v: number) =>
    v >= 90 ? 'Revered Kin' : v >= 75 ? 'Trusted Ally' : v >= 50 ? 'Welcomed' : v >= 25 ? 'Tolerated' : 'Wary';

  return {
    kingdomRep,
    monsterRep,
    kingdomTier: tierLabel(kingdomRep),
    monsterTier: tierLabel(monsterRep),
    kingdomPerks: [
      { threshold: 25, title: 'Safe Settlement Access', desc: 'Guards and villagers let you pass through settlements unharmed.', unlocked: kingdomRep >= 25 },
      { threshold: 50, title: 'Food & Shelter', desc: 'Welcome by village hearths, barns, and inns for warmth and rest.', unlocked: kingdomRep >= 50 },
      { threshold: 75, title: 'Traders & Merchants', desc: 'Trade pelts, herbs, and forageables with settlement vendors.', unlocked: kingdomRep >= 75 },
      { threshold: 90, title: 'Healing & Friendly Citizens', desc: 'Village healers tend your wounds and citizens defend you.', unlocked: kingdomRep >= 90 },
    ],
    monsterPerks: [
      { threshold: 25, title: 'Safe Monster Territory', desc: 'Walk freely inside Grotfang Warren, Bloodtusk Hold, and all dens.', unlocked: monsterRep >= 25 },
      { threshold: 50, title: 'Protection from Wildborn', desc: 'Wild goblins, orcs, kobolds, and slimes do not attack on sight.', unlocked: monsterRep >= 50 },
      { threshold: 75, title: 'Rare Creature Resources', desc: 'Warren shamans barter rare alchemical brews and monster spoils.', unlocked: monsterRep >= 75 },
      { threshold: 90, title: 'Monster Allies', desc: 'Wildborn raiders and den-kin respect you as an untouchable guardian.', unlocked: monsterRep >= 90 },
    ],
  };
}

export function isCivilizedSettlementHostile(
  race: RaceId,
  factionId: FactionId,
  factions: Partial<Record<FactionId, number>>,
  animalDualFavor?: { kingdom?: number; monster?: number }
): boolean {
  if (isAnimalRace(race)) {
    const dual = getAnimalFactionStanding(factions, animalDualFavor);
    if (factionId === 'monster_horde') return dual.monsterRep < 15;
    if (factionId === 'ashen_order' || factionId === 'shadow_veil') return (factions[factionId] ?? 0) < -25;
    return dual.kingdomRep < 25;
  }
  if (factionId === 'monster_horde' || factionId === 'ashen_order' || factionId === 'shadow_veil') {
    return (factions[factionId] ?? 0) < -20;
  }
  const rep = factions[factionId] ?? 0;
  if (isMonsterRace(race) && rep < 0) return true;
  return rep <= -40;
}

// ============================================================================
// MONSTER SETTLEMENTS (ONE PER PROVINCE — SAFE HAVENS FOR MONSTER HEROES)
// ============================================================================

export const MONSTER_SETTLEMENTS_BY_REGION: Record<RegionId, MonsterSettlementInfo> = {
  heartlands: {
    name: 'Grotfang Warren',
    regionId: 'heartlands',
    tx: 134,
    ty: 28,
    kind: 'goblin_warren',
    chiefName: 'Warchief Skritch',
    subtitle: 'Free Goblin & Kobold Trading Warren',
    factionId: 'monster_horde',
    radius: 11,
  },
  frostfang_reach: {
    name: 'Bloodtusk Hold',
    regionId: 'frostfang_reach',
    tx: 300,
    ty: 300,
    kind: 'orc_hold',
    chiefName: 'Chieftain Grokk Ironjaw',
    subtitle: 'Snow-Peak Orc Warhold & Smelter',
    factionId: 'monster_horde',
    radius: 11,
  },
  thornmire_fen: {
    name: 'Slimebrook Den',
    regionId: 'thornmire_fen',
    tx: 76,
    ty: 78,
    kind: 'slime_den',
    chiefName: 'Elder Bloop the Azure',
    subtitle: 'Sentient Slime & Bog-Goblin Sanctuary',
    factionId: 'monster_horde',
    radius: 11,
  },
  suncrest_highlands: {
    name: 'Scalepeak Roost',
    regionId: 'suncrest_highlands',
    tx: 62,
    ty: 68,
    kind: 'kobold_roost',
    chiefName: 'Tinker-Boss Zikkit',
    subtitle: 'Kobold Cliffside Bazaar & Ore Cache',
    factionId: 'monster_horde',
    radius: 11,
  },
  ashen_marches: {
    name: 'Cindermaw Kraal',
    regionId: 'ashen_marches',
    tx: 294,
    ty: 82,
    kind: 'kraal',
    chiefName: 'Warlord Vrag Ashhorn',
    subtitle: 'Renegade Horde Encampment Defying Malgorth',
    factionId: 'monster_horde',
    radius: 11,
  },
};

export function getMonsterSettlementForRegion(regionId: RegionId): MonsterSettlementInfo {
  return MONSTER_SETTLEMENTS_BY_REGION[regionId] ?? MONSTER_SETTLEMENTS_BY_REGION.heartlands;
}

// ============================================================================
// MULTI-ACT ISEKAI MAIN QUEST LINE — "CHRONICLE OF THE DEMON SOVEREIGN"
// ============================================================================

export interface MainQuestChapterDef {
  chapter: number;
  id: string;
  actLabel: string;
  title: string;
  giverName: string;
  description: string;
  prophecyLine: string;
  hintText: string;
  objectiveType: Quest['objectiveType'];
  targetKey: string;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  rewardSoulShards: number;
  rewardRep: { faction: FactionId; amount: number };
  rewardItem?: { id: string; count: number };
  unlocksBoss?: boolean;
}

export const MAIN_QUEST_CHAPTERS: MainQuestChapterDef[] = [
  {
    chapter: 1,
    id: 'mq_1_awakening',
    actLabel: 'Act I · The Summoned Spark',
    title: 'Chapter I: Anchor of Another World',
    giverName: 'Aurelion, Ember Patron',
    description:
      'Your soul arrived torn between realms. Gather 10 Timber Logs or forage wild stores to anchor your presence and prepare for your first night under the pale sky.',
    prophecyLine: 'When the old hearth flickers, a stranger’s spark kindles either a crown or a pyre.',
    hintText: 'Fell nearby trees or gather wood (wild animals can also forage or hunt—any gathered wood, berries, or raw meat advances Chapter I!).',
    objectiveType: 'gather',
    targetKey: 'any_starter_supply',
    targetCount: 10,
    rewardGold: 2200,
    rewardXp: 140,
    rewardSoulShards: 2,
    rewardRep: { faction: 'hearthwardens', amount: 25 },
    rewardItem: { id: 'bread', count: 4 },
  },
  {
    chapter: 2,
    id: 'mq_2_first_blood',
    actLabel: 'Act I · The Summoned Spark',
    title: 'Chapter II: Trial of the Frontier',
    giverName: 'Guildmaster Thorne',
    description:
      'Goblins, undead, bandits, and restless beasts prowl since the Demon King stirred in the west. Defeat 6 hostile foes to prove you can survive this world.',
    prophecyLine: 'No summoned traveler holds a destiny until steel, claw, or spell drinks ash.',
    hintText: 'Any hostile creature counts (goblins, corpses, bandits, slimes, beasts, or dungeon foes).',
    objectiveType: 'kill',
    targetKey: 'any_hostile',
    targetCount: 6,
    rewardGold: 3600,
    rewardXp: 240,
    rewardSoulShards: 3,
    rewardRep: { faction: 'guild', amount: 30 },
    rewardItem: { id: 'healing_salve', count: 3 },
  },
  {
    chapter: 3,
    id: 'mq_3_whispered_bonds',
    actLabel: 'Act I · The Summoned Spark',
    title: 'Chapter III: Voices of the Realm',
    giverName: 'Aurelion, Ember Patron',
    description:
      'Every war in this realm is won by alliances—whether with human citadels, druids, arcane scholars, or the free Monster Warrens. Speak with 3 townsfolk or warren-kin to learn of the Four Seals.',
    prophecyLine: 'Crown and warren alike bleed beneath an eclipse; listen before you swing.',
    hintText: 'Press E beside any NPC in a village, outpost, or Monster Settlement (like Grotfang Warren).',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    targetCount: 3,
    rewardGold: 4200,
    rewardXp: 280,
    rewardSoulShards: 4,
    rewardRep: { faction: 'dawnblade', amount: 25 },
  },
  {
    chapter: 4,
    id: 'mq_4_rift_shards',
    actLabel: 'Act II · Whispers of the Four Seals',
    title: 'Chapter IV: Shards of the Summoning Rift',
    giverName: 'Archivist Vesper (Collegium)',
    description:
      'The Arcane Collegium traced your summoning to a fracture leaking demonic power. Gather 4 Runestone Shards, Mana Gel, or Bone Shards to attune the Rift Compass.',
    prophecyLine: 'The same gate that calls a hero widens to let the sovereign step through.',
    hintText: 'Mine runestones in crags/ruins, defeat Azure Mana Slimes, Necromancers, or undead, or answer Starfall events.',
    objectiveType: 'gather',
    targetKey: 'any_arcane_relic',
    targetCount: 4,
    rewardGold: 5600,
    rewardXp: 380,
    rewardSoulShards: 6,
    rewardRep: { faction: 'arcane_collegium', amount: 35 },
  },
  {
    chapter: 5,
    id: 'mq_5_triggered_storm',
    actLabel: 'Act II · Whispers of the Four Seals',
    title: 'Chapter V: Answer the Frontier Omen',
    giverName: 'Order of the Dawnblade',
    description:
      'Malgorth’s scouts are triggering ambushes, mimic traps, and crimson rift tears across the roads. Resolve 1 Triggered World Event to shatter his outer scouts.',
    prophecyLine: 'Watch the horizon; the sky speaks before armies march.',
    hintText: 'Wait for a live World Event or open Journal (M) → Events → "Scout Frontier Event" to trigger one immediately.',
    objectiveType: 'event',
    targetKey: 'any_event',
    targetCount: 1,
    rewardGold: 7200,
    rewardXp: 500,
    rewardSoulShards: 8,
    rewardRep: { faction: 'iron_syndicate', amount: 35 },
  },
  {
    chapter: 6,
    id: 'mq_6_five_provinces',
    actLabel: 'Act III · Coalition of Five Provinces',
    title: 'Chapter VI: Beyond the Heartlands',
    giverName: 'Commander Lyra Briarbow',
    description:
      'Cross a provincial waystone gate into a distant land—Frostfang Reach, Thornmire Fen, Suncrest Highlands, or the Ashen Marches—to unite the realm against the Demon King.',
    prophecyLine: 'One valley cannot hold the dark; walk the frost, the fen, the terrace, and the cinder.',
    hintText: 'Travel through any cardinal Waystone Gate (or check the World Atlas with N) to enter a new province.',
    objectiveType: 'explore',
    targetKey: 'any_outer_region',
    targetCount: 1,
    rewardGold: 9500,
    rewardXp: 650,
    rewardSoulShards: 10,
    rewardRep: { faction: 'verdant_circle', amount: 40 },
  },
  {
    chapter: 7,
    id: 'mq_7_fall_of_generals',
    actLabel: 'Act III · Coalition of Five Provinces',
    title: 'Chapter VII: Fall of the Abyssal Lieutenants',
    giverName: 'Aurelion, Ember Patron',
    description:
      'Two great wardens anchor the Obsidian Seal protecting Demon King Malgorth. Slay 2 Boss Champions (Abyssal Lieutenants, Necromancers, Ossuary Colossi, Plague Riders, or Ashen Phoenixes).',
    prophecyLine: 'Break the lieutenants and the throne of obsidian bares its throat.',
    hintText: 'Hunt Abyssal Lieutenants during Crimson Rift / Blood Eclipse events, clear crypt/mine bosses, or invoke an Abyssal Rift from the Events tab.',
    objectiveType: 'slay_boss',
    targetKey: 'any_boss',
    targetCount: 2,
    rewardGold: 14000,
    rewardXp: 950,
    rewardSoulShards: 16,
    rewardRep: { faction: 'dawnblade', amount: 45 },
  },
  {
    chapter: 8,
    id: 'mq_8_demon_king',
    actLabel: 'Act IV · The Demon King’s Throne',
    title: 'Chapter VIII: Slay Demon King Malgorth',
    giverName: 'Aurelion, Ember Patron',
    description:
      'The Obsidian Seal is shattered! Confront and defeat Malgorth, the Ashen Demon King—either at the Ashcoven Altar in the Ashen Marches or by sounding the Sovereign’s Warhorn from your Chronicle Tome.',
    prophecyLine: 'Three crowns of flame he wears: Wrath, Shattered Sky, and the Eclipse. End his reign.',
    hintText: 'Prepare healing salves & strong gear (or maxed wild stats). Open Journal → Main Saga → "Sound the Warhorn" or march to the Ashen Marches (38, 104).',
    objectiveType: 'slay_boss',
    targetKey: 'demon_king',
    targetCount: 1,
    rewardGold: 35000,
    rewardXp: 2500,
    rewardSoulShards: 50,
    rewardRep: { faction: 'guild', amount: 60 },
    rewardItem: { id: 'phoenix_ash', count: 3 },
    unlocksBoss: true,
  },
];

// ============================================================================
// THE THREEFOLD WAR — THREE PERSPECTIVE CAMPAIGNS & THE FIRST FLAME
// ============================================================================

export const FIRST_FLAME_ASPECTS = {
  order: {
    id: 'order' as const,
    name: 'Order',
    pillar: 'Civilization',
    color: '#f2cf78',
    summary: 'Hearth, law, stone walls, and guild oaths—the aspect defended by the kingdoms.',
  },
  instinct: {
    id: 'instinct' as const,
    name: 'Instinct',
    pillar: 'The Wildborn',
    color: '#a3d95b',
    summary: 'Ancient territory, blood-memory, and fierce survival—the aspect embodied by monsters.',
  },
  balance: {
    id: 'balance' as const,
    name: 'Balance',
    pillar: 'The Wilds',
    color: '#7cc6f7',
    summary: 'Season, migration, and living breath—the silent third thread sensed by animals.',
  },
};

export interface ThreefoldEndingMeta {
  id: ThreefoldEndingId;
  title: string;
  subtitle: string;
  summary: string;
  rewardTitle: string;
  accentColor: string;
}

export const THREEFOLD_ENDINGS: Record<ThreefoldEndingId, ThreefoldEndingMeta> = {
  age_of_civilization: {
    id: 'age_of_civilization',
    title: 'The Age of Civilization',
    subtitle: 'Order Ascendant · Path of Crowns',
    summary:
      'You restore Order across the five provinces. Settlements raise tall stone keeps and trade roads flourish, while monster warrens retreat deeper beyond the frontier.',
    rewardTitle: 'Warden of the Golden Crown',
    accentColor: '#f2cf78',
  },
  age_of_wildborn: {
    id: 'age_of_wildborn',
    title: 'The Age of the Wildborn',
    subtitle: 'Instinct Unchained · Path of Fang & Warren',
    summary:
      'Monster clans reclaim their ancient forests, crags, and fens from encroaching armies. Kingdoms must now bargain as equals with a proud Wildborn realm.',
    rewardTitle: 'Sovereign of the Free Warrens',
    accentColor: '#a3d95b',
  },
  age_of_balance: {
    id: 'age_of_balance',
    title: 'The Age of Balance',
    subtitle: 'First Flame Restored · Order, Instinct & Nature',
    summary:
      'Uncovering the ancient catastrophe that fractured the First Flame, you bind Order, Instinct, and Balance once more—ending Malgorth’s war without either side erasing the other.',
    rewardTitle: 'Keeper of the First Flame',
    accentColor: '#7cc6f7',
  },
};

export const MONSTER_CAMPAIGN_CHAPTERS: MainQuestChapterDef[] = [
  {
    chapter: 1,
    id: 'mq_1_awakening',
    actLabel: 'Path B · Wildborn Campaign · Act I',
    title: 'Chapter I: Reclaim the Warren Stores',
    giverName: 'Warchief Skritch (Grotfang Warren)',
    description:
      'Kingdom lumberers and hunters push closer to Grotfang Warren every dawn. Gather 10 Timber Logs, herbs, or raw meat to fortify your kin before blood moons rise.',
    prophecyLine: 'They call us invaders of lands our grand-sires carved before their first wall stood.',
    hintText: 'Gather wood, berries, or wild game from the surrounding lands.',
    objectiveType: 'gather',
    targetKey: 'any_starter_supply',
    targetCount: 10,
    rewardGold: 2200,
    rewardXp: 140,
    rewardSoulShards: 2,
    rewardRep: { faction: 'monster_horde', amount: 30 },
    rewardItem: { id: 'roasted_meat', count: 4 },
  },
  {
    chapter: 2,
    id: 'mq_2_first_blood',
    actLabel: 'Path B · Wildborn Campaign · Act I',
    title: 'Chapter II: Defend the Territory',
    giverName: 'Warchief Skritch',
    description:
      'Blight beasts, rival raiders, and trespassers prowl the outer nests. Drive back 6 hostile threats to prove your right to stand beside the Ironfang Horde.',
    prophecyLine: 'Fang and iron answer those who mistake a warren for empty dirt.',
    hintText: 'Defeat any hostile enemies or encroaching raiders outside Monster Settlements.',
    objectiveType: 'kill',
    targetKey: 'any_hostile',
    targetCount: 6,
    rewardGold: 3600,
    rewardXp: 240,
    rewardSoulShards: 3,
    rewardRep: { faction: 'monster_horde', amount: 32 },
    rewardItem: { id: 'healing_salve', count: 3 },
  },
  {
    chapter: 3,
    id: 'mq_3_whispered_bonds',
    actLabel: 'Path B · Wildborn Campaign · Act I',
    title: 'Chapter III: Parley of Five Warrens',
    giverName: 'Elder Bloop & Warchief Skritch',
    description:
      'Listen to 3 warren-kin, shamans, or travelers—even across language barriers—to learn why the human kingdoms keep expanding into ancient monster groves.',
    prophecyLine: 'A chief who hears only roars misses the map drawn in the enemy’s hunger.',
    hintText: 'Speak with 3 NPCs (Grotfang Warren or frontier travelers) and practice their tongue.',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    targetCount: 3,
    rewardGold: 4200,
    rewardXp: 280,
    rewardSoulShards: 4,
    rewardRep: { faction: 'ashen_order', amount: 25 },
  },
  {
    chapter: 4,
    id: 'mq_4_rift_shards',
    actLabel: 'Path B · Wildborn Campaign · Act II',
    title: 'Chapter IV: Instinct of the First Flame',
    giverName: 'Shaman Grishnak (Ironfang)',
    description:
      'Before the Sundering, the First Flame gave monsters Instinct without madness. Gather 4 Runestone Shards, Mana Gel, or Bone Shards to read the fractured hearth-echo.',
    prophecyLine: 'We did not break the world—an old kingdom chained the Flame and blamed our claws.',
    hintText: 'Gather Runestones, Mana Gel, or Bone Shards from ruins, slimes, or crags.',
    objectiveType: 'gather',
    targetKey: 'any_arcane_relic',
    targetCount: 4,
    rewardGold: 5600,
    rewardXp: 380,
    rewardSoulShards: 6,
    rewardRep: { faction: 'monster_horde', amount: 35 },
  },
  {
    chapter: 5,
    id: 'mq_5_triggered_storm',
    actLabel: 'Path B · Wildborn Campaign · Act II',
    title: 'Chapter V: Flashpoint in the Canopy',
    giverName: 'Ironfang War-Council',
    description:
      'Expeditions and rift-storms strike monster nesting grounds alike. Resolve 1 Frontier Event (such as The Burning Forest) to defend the Wildborn homeland.',
    prophecyLine: 'Stand firm when axe and dark fire fall on the nests.',
    hintText: 'Open Journal (M) → Events to scout an event or join The Burning Forest.',
    objectiveType: 'event',
    targetKey: 'any_event',
    targetCount: 1,
    rewardGold: 7200,
    rewardXp: 500,
    rewardSoulShards: 8,
    rewardRep: { faction: 'monster_horde', amount: 38 },
  },
  {
    chapter: 6,
    id: 'mq_6_five_provinces',
    actLabel: 'Path B · Wildborn Campaign · Act III',
    title: 'Chapter VI: Unite the Five Dens',
    giverName: 'Warlord Vrag Ashhorn',
    description:
      'Journey through a provincial Waystone Gate to Frostfang Reach, Thornmire Fen, Suncrest Highlands, or the Ashen Marches to rally Bloodtusk Hold, Slimebrook, and Scalepeak.',
    prophecyLine: 'Five warrens under one banner—too proud to kneel to Malgorth or any king.',
    hintText: 'Walk through a provincial Waystone Gate (or use Realm Atlas N).',
    objectiveType: 'explore',
    targetKey: 'any_outer_region',
    targetCount: 1,
    rewardGold: 9500,
    rewardXp: 650,
    rewardSoulShards: 10,
    rewardRep: { faction: 'monster_horde', amount: 42 },
  },
  {
    chapter: 7,
    id: 'mq_7_fall_of_generals',
    actLabel: 'Path B · Wildborn Campaign · Act III',
    title: 'Chapter VII: Break Malgorth’s Chains',
    giverName: 'Warlord Vrag Ashhorn',
    description:
      'Malgorth tries to enslave free monster dens as cannon fodder. Slay 2 Boss Champions to shatter his dominion over Wildborn tribes.',
    prophecyLine: 'Free monsters serve no demon throne.',
    hintText: 'Defeat 2 Bosses during Abyssal Rifts, Blood Eclipses, or dungeon delves.',
    objectiveType: 'slay_boss',
    targetCount: 2,
    targetKey: 'any_boss',
    rewardGold: 14000,
    rewardXp: 950,
    rewardSoulShards: 16,
    rewardRep: { faction: 'monster_horde', amount: 45 },
  },
  {
    chapter: 8,
    id: 'mq_8_demon_king',
    actLabel: 'Path B · Wildborn Campaign · Act IV',
    title: 'Chapter VIII: Sovereignty of Instinct',
    giverName: 'Council of Five Warrens',
    description:
      'Defeat Demon King Malgorth and claim your truth of the First Flame—then decide whether to inaugurate the Age of the Wildborn or restore the Age of Balance.',
    prophecyLine: 'When Malgorth falls, five warrens and five kingdoms await your decree.',
    hintText: 'Confront Malgorth in the Ashen Marches or sound the Sovereign’s Warhorn in Journal → Saga.',
    objectiveType: 'slay_boss',
    targetKey: 'demon_king',
    targetCount: 1,
    rewardGold: 35000,
    rewardXp: 2500,
    rewardSoulShards: 50,
    rewardRep: { faction: 'monster_horde', amount: 60 },
    rewardItem: { id: 'phoenix_ash', count: 3 },
    unlocksBoss: true,
  },
];

export const ANIMAL_CAMPAIGN_CHAPTERS: MainQuestChapterDef[] = [
  {
    chapter: 1,
    id: 'mq_1_awakening',
    actLabel: 'Path C · The Wilds Campaign · Act I',
    title: 'Chapter I: Scent of Food & Shelter',
    giverName: 'Voice of the Living Forest',
    description:
      'Awakened in beast form, you care first for territory, food, and kin. Forage wild berries, herbs, or hunt 10 natural supplies to claim your home range.',
    prophecyLine: 'Before kingdoms drew borders, the seasons already knew every trail.',
    hintText: 'Use Forage (Z) or hunt wild prey for 10 natural provisions.',
    objectiveType: 'gather',
    targetKey: 'any_starter_supply',
    targetCount: 10,
    rewardGold: 0,
    rewardXp: 140,
    rewardSoulShards: 2,
    rewardRep: { faction: 'verdant_circle', amount: 30 },
  },
  {
    chapter: 2,
    id: 'mq_2_first_blood',
    actLabel: 'Path C · The Wilds Campaign · Act I',
    title: 'Chapter II: Teeth in the Thicket',
    giverName: 'Instinct of the Wilds',
    description:
      'Corrupted monsters and lurking horrors threaten burrows and migration paths. Drive off 6 hostile threats using natural claws, fangs, antlers, or wings.',
    prophecyLine: 'Even gentle deer must strike when blight stalks the fawns.',
    hintText: 'Use your Natural Skills (hotbar 1–4) to defeat 6 hostile threats.',
    objectiveType: 'kill',
    targetKey: 'any_hostile',
    targetCount: 6,
    rewardGold: 0,
    rewardXp: 240,
    rewardSoulShards: 3,
    rewardRep: { faction: 'verdant_circle', amount: 30 },
  },
  {
    chapter: 3,
    id: 'mq_3_whispered_bonds',
    actLabel: 'Path C · The Wilds Campaign · Act I',
    title: 'Chapter III: Bridge Between Two Worlds',
    giverName: 'Verdant Grove-Keepers',
    description:
      'Both kingdoms and monster dens need the Wilds to survive. Greet or observe 3 villagers, druids, or warren-kin—earning dual favor without surrendering your freedom.',
    prophecyLine: 'Neither crown nor fang can starve out the creatures that carry the forest’s seeds.',
    hintText: 'Approach friendly NPCs or warrens (press E) to build understanding and language fluency.',
    objectiveType: 'talk',
    targetKey: 'any_npc',
    targetCount: 3,
    rewardGold: 0,
    rewardXp: 280,
    rewardSoulShards: 4,
    rewardRep: { faction: 'hearthwardens', amount: 22 },
  },
  {
    chapter: 4,
    id: 'mq_4_rift_shards',
    actLabel: 'Path C · The Wilds Campaign · Act II',
    title: 'Chapter IV: Scent of the Broken Flame',
    giverName: 'Ancient Earth-Pulse',
    description:
      'Animals sense what scholars forgot: the ancient Balance of the First Flame is torn. Gather 4 Runestone Shards or Mana Gels where ley-roots bleed.',
    prophecyLine: 'The soil remembers when Order, Instinct, and Balance breathed as one hearth.',
    hintText: 'Forage or defeat blight creatures for 4 Runestones or Mana Gel.',
    objectiveType: 'gather',
    targetKey: 'any_arcane_relic',
    targetCount: 4,
    rewardGold: 0,
    rewardXp: 380,
    rewardSoulShards: 6,
    rewardRep: { faction: 'verdant_circle', amount: 35 },
  },
  {
    chapter: 5,
    id: 'mq_5_triggered_storm',
    actLabel: 'Path C · The Wilds Campaign · Act II',
    title: 'Chapter V: Rescue the Displaced',
    giverName: 'Call of the Canopy',
    description:
      'Fire, axes, and claws clash in the ancient woods. Resolve 1 World Event (such as The Burning Forest) to save wildlife and shelter your range.',
    prophecyLine: 'When two armies burn the woods, the wildling saves what both forgot.',
    hintText: 'Open Journal (M) → Events to enter a live Frontier Event.',
    objectiveType: 'event',
    targetKey: 'any_event',
    targetCount: 1,
    rewardGold: 0,
    rewardXp: 500,
    rewardSoulShards: 8,
    rewardRep: { faction: 'verdant_circle', amount: 40 },
  },
  {
    chapter: 6,
    id: 'mq_6_five_provinces',
    actLabel: 'Path C · The Wilds Campaign · Act III',
    title: 'Chapter VI: Safe Migration Trails',
    giverName: 'Winds of the Five Realms',
    description:
      'Blizzards, ash, and war cut old herd trails. Cross a Waystone Gate into a neighboring province to chart safe migration routes across the five regions.',
    prophecyLine: 'Across frost, fen, ridge, and ash, life finds a path.',
    hintText: 'Cross any regional Waystone Gate into another province.',
    objectiveType: 'explore',
    targetKey: 'any_outer_region',
    targetCount: 1,
    rewardGold: 0,
    rewardXp: 650,
    rewardSoulShards: 10,
    rewardRep: { faction: 'verdant_circle', amount: 42 },
  },
  {
    chapter: 7,
    id: 'mq_7_fall_of_generals',
    actLabel: 'Path C · The Wilds Campaign · Act III',
    title: 'Chapter VII: Hunt the Apex Corruptors',
    giverName: 'Spirit of Balance',
    description:
      'Abyssal warlords poison streams and drive packs mad. Overcome 2 Boss Champions tearing at the natural world.',
    prophecyLine: 'Strike down what poisons the river; spare the world’s breathing root.',
    hintText: 'Overcome 2 Bosses during Abyssal Rifts, Blood Eclipses, or dungeon delves.',
    objectiveType: 'slay_boss',
    targetKey: 'any_boss',
    targetCount: 2,
    rewardGold: 0,
    rewardXp: 950,
    rewardSoulShards: 16,
    rewardRep: { faction: 'verdant_circle', amount: 45 },
  },
  {
    chapter: 8,
    id: 'mq_8_demon_king',
    actLabel: 'Path C · The Wilds Campaign · Act IV',
    title: 'Chapter VIII: Restore the First Flame',
    giverName: 'Heart of the First Flame',
    description:
      'Overcome Demon King Malgorth, embodiment of the shattered Flame’s fury, and restore the Age of Balance between Civilization, the Wildborn, and Nature.',
    prophecyLine: 'No throne of stone or bone outlives the living Flame once Balance breathes again.',
    hintText: 'Confront Malgorth in the Ashen Marches or sound the Warhorn from Journal → Saga.',
    objectiveType: 'slay_boss',
    targetKey: 'demon_king',
    targetCount: 1,
    rewardGold: 0,
    rewardXp: 2500,
    rewardSoulShards: 50,
    rewardRep: { faction: 'verdant_circle', amount: 65 },
    unlocksBoss: true,
  },
];

export const THREEFOLD_CAMPAIGNS: Record<PlayableOriginKind, MainQuestChapterDef[]> = {
  humanoid: MAIN_QUEST_CHAPTERS,
  monster: MONSTER_CAMPAIGN_CHAPTERS,
  animal: ANIMAL_CAMPAIGN_CHAPTERS,
};

export function getCampaignChapters(originKind: PlayableOriginKind = 'humanoid'): MainQuestChapterDef[] {
  return THREEFOLD_CAMPAIGNS[originKind] ?? MAIN_QUEST_CHAPTERS;
}

export function createMainQuestForChapter(
  chapterNum: number,
  originKind: PlayableOriginKind = 'humanoid'
): Quest | null {
  const list = getCampaignChapters(originKind);
  const def = list.find((c) => c.chapter === chapterNum);
  if (!def) return null;
  return {
    id: def.id,
    title: def.title,
    giverName: def.giverName,
    description: def.description,
    category: 'main',
    actLabel: def.actLabel,
    chapterNum: def.chapter,
    factionId: def.rewardRep.faction,
    hintText: def.hintText,
    unlocksBoss: def.unlocksBoss,
    objectiveType: def.objectiveType,
    targetKey: def.targetKey,
    targetCount: def.targetCount,
    progress: 0,
    rewardGold: def.rewardGold,
    rewardXp: def.rewardXp,
    rewardSoulShards: def.rewardSoulShards,
    rewardRep: { ...def.rewardRep },
    rewardItem: def.rewardItem ? { ...def.rewardItem } : undefined,
    completed: false,
    claimed: false,
  };
}

export function createAscendedDemonKingQuest(defeatedCount: number): Quest {
  const tier = Math.max(1, defeatedCount) + 1;
  return {
    id: `mq_rematch_malgorth_${tier}`,
    title: `Epilogue: Ascended Malgorth (Cycle ${tier})`,
    giverName: 'Aurelion, Ember Patron',
    description: `Echoes of the Demon Sovereign reform across the rift. Sound the Sovereign's Warhorn whenever you wish to test your legend against Ascended Malgorth (Cycle ${tier}).`,
    category: 'main',
    actLabel: 'Epilogue · Endless Legend',
    chapterNum: 9,
    factionId: 'dawnblade',
    hintText: 'Optional repeatable endgame showdown via Journal → Main Saga → "Summon Demon King".',
    unlocksBoss: true,
    objectiveType: 'slay_boss',
    targetKey: 'demon_king',
    targetCount: 1,
    progress: 0,
    rewardGold: 28000 + tier * 8000,
    rewardXp: 2000 + tier * 600,
    rewardSoulShards: 35 + tier * 10,
    rewardRep: { faction: 'dawnblade', amount: 40 },
    rewardItem: { id: 'phoenix_ash', count: 2 },
    completed: false,
    claimed: false,
  };
}

export function ensureMainQuestActive(
  quests: Quest[],
  currentChapter = 1,
  demonKingDefeated = 0,
  originKind: PlayableOriginKind = 'humanoid'
): Quest[] {
  const hasActiveMain = quests.some((q) => q.category === 'main' && !q.claimed);
  if (hasActiveMain) return quests;
  const chapters = getCampaignChapters(originKind);
  const clamped = Math.max(1, currentChapter);
  if (clamped <= chapters.length) {
    const existingId = chapters[clamped - 1].id;
    const alreadyClaimed = quests.some((q) => q.id === existingId && q.claimed);
    if (!alreadyClaimed) {
      const nextQ = createMainQuestForChapter(clamped, originKind);
      if (nextQ) return [nextQ, ...quests];
    }
    // Find first unclaimed chapter
    for (const def of chapters) {
      if (!quests.some((q) => q.id === def.id)) {
        const nextQ = createMainQuestForChapter(def.chapter, originKind);
        if (nextQ) return [nextQ, ...quests];
      }
    }
  }
  if (demonKingDefeated > 0 && !quests.some((q) => q.id.startsWith('mq_rematch_malgorth_') && !q.claimed)) {
    return [createAscendedDemonKingQuest(demonKingDefeated), ...quests];
  }
  return quests;
}

export function getIsekaiHeroTitle(
  race: RaceId,
  chapter: number,
  demonKingDefeatedCount: number,
  level: number
): string {
  if (demonKingDefeatedCount >= 3) return 'Eternal Sovereign-Slayer';
  if (demonKingDefeatedCount >= 1) {
    if (isMonsterRace(race)) return 'Demon-Breaker Overlord';
    if (isAnimalRace(race)) return 'Apex Spirit of the Five Realms';
    return 'Hero of the Five Provinces';
  }
  if (chapter >= 8) return 'Breaker of the Obsidian Seal';
  if (chapter >= 6) return 'Banner-Bearer of the Rift';
  if (chapter >= 4) return 'Seeker of the Four Seals';
  if (level >= 10) return 'Mythic Otherworlder';
  if (isMonsterRace(race)) return 'Reborn Monster';
  if (isAnimalRace(race)) return 'Awakened Wildling';
  return 'Summoned Traveler';
}

export function getDemonKingPhaseInfo(hp: number, maxHp: number): {
  phase: 1 | 2 | 3;
  label: string;
  barGradient: string;
} {
  const ratio = maxHp > 0 ? hp / maxHp : 0;
  if (ratio <= 0.33) {
    return {
      phase: 3,
      label: 'Phase III · Eclipse Cataclysm',
      barGradient: 'linear-gradient(90deg, #5e0d4d 0%, #c92056 50%, #ff7a33 100%)',
    };
  }
  if (ratio <= 0.66) {
    return {
      phase: 2,
      label: 'Phase II · Shatter the Sky',
      barGradient: 'linear-gradient(90deg, #751212 0%, #d93624 55%, #f59b2d 100%)',
    };
  }
  return {
    phase: 1,
    label: 'Phase I · Sovereign’s Wrath',
    barGradient: 'linear-gradient(90deg, #691016 0%, #b82128 60%, #e06a2b 100%)',
  };
}

// ============================================================================
// TRIGGERED WORLD EVENTS (SKYRIM-STYLE LIVING ISEKAI ENCOUNTERS)
// ============================================================================

export interface WorldEventBlueprint {
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  description: string;
  tone: ActiveWorldEvent['tone'];
  durationSec: number;
  isCombat: boolean;
  objectiveLabel: string;
  spawns: Array<{ kind: EnemyKind; count: number; elite?: boolean; boss?: boolean }>;
  dropItems?: Array<{ id: string; count: number }>;
  baseGold: number;
  baseXp: number;
  soulShards?: number;
  faction: FactionId;
  repAmount: number;
  minDay?: number;
}

export const WORLD_EVENT_BLUEPRINTS: Record<WorldEventKind, WorldEventBlueprint> = {
  goblin_ambush: {
    kind: 'goblin_ambush',
    title: 'Goblin Warband Ambush',
    subtitle: 'Wild Skirmish',
    description: 'Shrill horn-blasts echo through the brush—a cackling pack of rogue Goblin Raiders and Kobold Scouts seeks plunder!',
    tone: 'danger',
    durationSec: 150,
    isCombat: true,
    objectiveLabel: 'Defeat rogue raiders',
    spawns: [
      { kind: 'goblin_raider', count: 3 },
      { kind: 'kobold_scout', count: 1 },
      { kind: 'goblin_raider', count: 1, elite: true },
    ],
    baseGold: 3200,
    baseXp: 210,
    faction: 'hearthwardens',
    repAmount: 18,
  },
  orc_warparty: {
    kind: 'orc_warparty',
    title: 'Blood-Iron Orc Warparty',
    subtitle: 'Heavy Raid',
    description: 'Heavy war-drums rattle the earth! Marauding Orc Brutes loyal to the western warlords stomp across the frontier.',
    tone: 'danger',
    durationSec: 170,
    isCombat: true,
    objectiveLabel: 'Break the orc warparty',
    spawns: [
      { kind: 'orc_brute', count: 2 },
      { kind: 'goblin_raider', count: 2 },
      { kind: 'orc_brute', count: 1, elite: true },
    ],
    baseGold: 4800,
    baseXp: 340,
    soulShards: 2,
    faction: 'iron_syndicate',
    repAmount: 24,
    minDay: 2,
  },
  crimson_rift: {
    kind: 'crimson_rift',
    title: 'Abyssal Rift Tear',
    subtitle: 'Demonic Incursion',
    description: 'The sky splits with violet-crimson lightning! One of Malgorth’s Abyssal Lieutenants steps through with a vanguard.',
    tone: 'boss',
    durationSec: 210,
    isCombat: true,
    objectiveLabel: 'Close the rift & slay the lieutenant',
    spawns: [
      { kind: 'wraith', count: 2 },
      { kind: 'demon_general', count: 1, boss: true },
    ],
    baseGold: 8200,
    baseXp: 580,
    soulShards: 7,
    faction: 'arcane_collegium',
    repAmount: 32,
    minDay: 2,
  },
  merchant_distress: {
    kind: 'merchant_distress',
    title: 'Highwaymen on the Road',
    subtitle: 'Caravan Distress',
    description: 'Scarlet-hooded bandits have sprung a roadblock nearby to ambush merchant wagons. Scatter them to earn Guild favor!',
    tone: 'danger',
    durationSec: 150,
    isCombat: true,
    objectiveLabel: 'Clear the highwaymen',
    spawns: [
      { kind: 'bandit_raider', count: 3 },
      { kind: 'bandit_raider', count: 1, elite: true },
    ],
    baseGold: 4100,
    baseXp: 240,
    faction: 'guild',
    repAmount: 24,
  },
  mimic_cache: {
    kind: 'mimic_cache',
    title: 'Cursed Reliquary Ambush',
    subtitle: 'Trap Encounter',
    description: 'Glittering brass chests appeared along the path—only to snap open with iron teeth! Treasure Mimics guard rich spoils.',
    tone: 'danger',
    durationSec: 140,
    isCombat: true,
    objectiveLabel: 'Destroy the Treasure Mimics',
    spawns: [
      { kind: 'mimic_chest', count: 2 },
      { kind: 'mimic_chest', count: 1, elite: true },
    ],
    baseGold: 6400,
    baseXp: 310,
    soulShards: 4,
    faction: 'shadow_veil',
    repAmount: 22,
  },
  blood_eclipse: {
    kind: 'blood_eclipse',
    title: 'Omen of the Demon King',
    subtitle: 'Eclipse Vanguard',
    description: 'Malgorth’s shadow sweeps overhead as a Dread Warband surges forth to hunt the summoned hero!',
    tone: 'boss',
    durationSec: 200,
    isCombat: true,
    objectiveLabel: 'Vanquish the Eclipse Vanguard',
    spawns: [
      { kind: 'crypt_knight', count: 2 },
      { kind: 'bone_archer', count: 1 },
      { kind: 'demon_general', count: 1, boss: true },
    ],
    baseGold: 9200,
    baseXp: 640,
    soulShards: 8,
    faction: 'dawnblade',
    repAmount: 36,
    minDay: 3,
  },
  meteor_blessing: {
    kind: 'meteor_blessing',
    title: 'Starfall of Aurelion',
    subtitle: 'Divine Phenomenon',
    description: 'Golden embers streak down across the province, scattering Runestones and Mana Gel while renewing your stamina and mana.',
    tone: 'blessing',
    durationSec: 28,
    isCombat: false,
    objectiveLabel: 'Collect fallen star-shards',
    spawns: [],
    dropItems: [
      { id: 'runestone', count: 2 },
      { id: 'mana_gel', count: 2 },
    ],
    baseGold: 1800,
    baseXp: 160,
    soulShards: 3,
    faction: 'arcane_collegium',
    repAmount: 14,
  },
  fae_bloom: {
    kind: 'fae_bloom',
    title: 'Sylvan Ley-Bloom',
    subtitle: 'Wilderness Wonder',
    description: 'Ancient roots pulse with emerald light—wild herbs burst into bloom and gentle Azure Mana Slimes bounce nearby.',
    tone: 'blessing',
    durationSec: 32,
    isCombat: false,
    objectiveLabel: 'Bask in the ley-bloom & gather gifts',
    spawns: [],
    dropItems: [
      { id: 'sunleaf_herb', count: 3 },
      { id: 'berries', count: 4 },
      { id: 'glowcap_mushroom', count: 2 },
    ],
    baseGold: 1400,
    baseXp: 145,
    faction: 'verdant_circle',
    repAmount: 20,
  },
  harvest_festival: {
    kind: 'harvest_festival',
    title: 'Realm Jubilee & Market Fair',
    subtitle: 'Festival Proclamation',
    description: 'Lanterns glow across the frontier villages as traveling couriers share hearty rations, coin purses, and festival cheer.',
    tone: 'festival',
    durationSec: 30,
    isCombat: false,
    objectiveLabel: 'Celebrate the frontier jubilee',
    spawns: [],
    dropItems: [
      { id: 'bread', count: 3 },
      { id: 'healing_salve', count: 1 },
    ],
    baseGold: 2600,
    baseXp: 180,
    faction: 'guild',
    repAmount: 16,
  },
  burning_forest: {
    kind: 'burning_forest',
    title: 'The Burning Forest',
    subtitle: 'Threefold Flashpoint',
    description:
      'A kingdom expedition enters the ancient woodland seeking fever-cure Ember-Sap—shattering monster nests and driving wildlife from the canopy.',
    tone: 'danger',
    durationSec: 180,
    isCombat: true,
    objectiveLabel: 'Resolve the Burning Forest clash',
    spawns: [
      { kind: 'goblin_raider', count: 2 },
      { kind: 'forest_dryad', count: 1 },
      { kind: 'orc_brute', count: 1, elite: true },
    ],
    dropItems: [
      { id: 'sunleaf_herb', count: 3 },
      { id: 'wood', count: 4 },
    ],
    baseGold: 5200,
    baseXp: 360,
    soulShards: 4,
    faction: 'hearthwardens',
    repAmount: 28,
  },
  demon_king_awakening: {
    kind: 'demon_king_awakening',
    title: 'Descent of Demon King Malgorth',
    subtitle: 'Final Boss Showdown',
    description: 'Obsidian thunder splits the heavens! Malgorth, Sovereign of Cinders, descends in person to claim your summoned ember.',
    tone: 'boss',
    durationSec: 480,
    isCombat: true,
    objectiveLabel: 'Slay Demon King Malgorth',
    spawns: [{ kind: 'demon_king', count: 1, boss: true }],
    baseGold: 30000,
    baseXp: 2400,
    soulShards: 45,
    faction: 'dawnblade',
    repAmount: 50,
  },
};

export interface WorldEventPerspectiveView {
  title: string;
  subtitle: string;
  description: string;
  objectiveLabel: string;
  faction: FactionId;
  repAmount: number;
  spawnOverride?: Array<{ kind: EnemyKind; count: number; elite?: boolean; boss?: boolean; customName?: string }>;
}

/**
 * Returns the perspective-specific framing, objectives, faction reward, and foes
 * for one shared world event across all 3 campaigns (Heroes / Monsters / Animals).
 */
export function getWorldEventPerspective(
  kind: WorldEventKind,
  originKind: PlayableOriginKind = 'humanoid'
): WorldEventPerspectiveView {
  const bp = WORLD_EVENT_BLUEPRINTS[kind];
  if (kind === 'burning_forest') {
    if (originKind === 'monster') {
      return {
        title: 'The Burning Forest: Defend the Nests',
        subtitle: 'Wildborn Perspective · Repel the Kingdom Expedition',
        description:
          'Human soldiers and axe-bearers march through your ancestral woodland to strip rare Ember-Sap, torching nests in their path. Drive out the invaders!',
        objectiveLabel: 'Repel the kingdom expedition',
        faction: 'monster_horde',
        repAmount: 34,
        spawnOverride: [
          { kind: 'bandit_raider', count: 3, customName: 'Crown Sap-Harvester' },
          { kind: 'bandit_raider', count: 1, elite: true, customName: 'Royal Expedition Captain' },
        ],
      };
    }
    if (originKind === 'animal') {
      return {
        title: 'The Burning Forest: Rescue the Wilds',
        subtitle: 'Animal Perspective · Save Displaced Wildlife',
        description:
          'Smoke chokes the woodland dens while kingdom axe-bearers and enraged monsters clash beneath burning boughs. Clear the torch-bearers and protect the glade!',
        objectiveLabel: 'Scatter threats & shelter displaced wildlife',
        faction: 'verdant_circle',
        repAmount: 36,
        spawnOverride: [
          { kind: 'bandit_raider', count: 2, customName: 'Expedition Torchbearer' },
          { kind: 'ash_spider', count: 2, customName: 'Cinder-Frenzied Weaver' },
        ],
      };
    }
    return {
      title: 'The Burning Forest: Escort the Expedition',
      subtitle: 'Hero Perspective · Secure Cure-Sap for the Villages',
      description:
        'A kingdom expedition entered the ancient forest to harvest rare Ember-Sap for a plague-stricken village, awakening furious monster defenders.',
      objectiveLabel: 'Secure the sap & defeat ambushing defenders',
      faction: 'hearthwardens',
      repAmount: 30,
      spawnOverride: [
        { kind: 'goblin_raider', count: 2, customName: 'Nest-Guard Skirmisher' },
        { kind: 'forest_dryad', count: 1 },
        { kind: 'orc_brute', count: 1, elite: true, customName: 'Canopy Warchief' },
      ],
    };
  }

  if (kind === 'merchant_distress') {
    if (originKind === 'monster') {
      return {
        title: 'Supply Convoy on the Frontier',
        subtitle: 'Wildborn Perspective · Seize Frontier Spoils',
        description:
          'Armed road-mercenaries guard steel shipments bound for new outposts bordering your warrens. Break their ambushers and claim the frontier.',
        objectiveLabel: 'Scatter the frontier mercenaries',
        faction: 'monster_horde',
        repAmount: 24,
      };
    }
    if (originKind === 'animal') {
      return {
        title: 'Wagons & Brigands by the Trail',
        subtitle: 'Animal Perspective · Keep the Forest Trail Clear',
        description:
          'Clattering steel and shouting brigands frighten herds away from the stream. Drive off the brigands to earn the gratitude of passing travelers.',
        objectiveLabel: 'Drive away road brigands',
        faction: 'hearthwardens',
        repAmount: 26,
      };
    }
  }

  if (kind === 'goblin_ambush' && originKind === 'monster') {
    return {
      title: 'Rogue Warren Renegades',
      subtitle: 'Wildborn Perspective · Discipline Oathbreakers',
      description:
        'Crazed rogue goblins under Malgorth’s whisper attack travelers indiscriminately, bringing crown reprisals onto peaceful warrens. Put down the renegades!',
      objectiveLabel: 'Defeat rogue warren renegades',
      faction: 'monster_horde',
      repAmount: 24,
    };
  }

  if (kind === 'orc_warparty' && originKind === 'monster') {
    return {
      title: 'Blood-Iron Trial of Might',
      subtitle: 'Wildborn Perspective · Subdue Malgorth’s Warband',
      description:
        'Frenzied brutes sworn to the Demon King march to force free dens into war. Defeat their champions to keep the Ironfang Horde independent.',
      objectiveLabel: 'Break Malgorth’s warband',
      faction: 'monster_horde',
      repAmount: 28,
    };
  }

  return {
    title: bp.title,
    subtitle: bp.subtitle,
    description: bp.description,
    objectiveLabel: bp.objectiveLabel,
    faction: bp.faction,
    repAmount: bp.repAmount,
  };
}

const RANDOM_EVENT_POOL: WorldEventKind[] = [
  'burning_forest',
  'goblin_ambush',
  'orc_warparty',
  'crimson_rift',
  'merchant_distress',
  'mimic_cache',
  'blood_eclipse',
  'meteor_blessing',
  'fae_bloom',
  'harvest_festival',
];

export function pickRandomWorldEventKind(
  day: number,
  recentKinds: WorldEventKind[] = [],
  rng: () => number = Math.random,
  preferCombat = false
): WorldEventKind {
  const eligible = RANDOM_EVENT_POOL.filter((k) => {
    const bp = WORLD_EVENT_BLUEPRINTS[k];
    if (bp.minDay && day < bp.minDay) return false;
    if (preferCombat && !bp.isCombat) return false;
    return true;
  });
  const fresh = eligible.filter((k) => !recentKinds.slice(-2).includes(k));
  const pool = fresh.length > 0 ? fresh : eligible.length > 0 ? eligible : ['burning_forest' as WorldEventKind];
  return pool[Math.floor(rng() * pool.length)];
}

export function createWorldEventInstance(params: {
  kind: WorldEventKind;
  regionId: RegionId;
  centerTx: number;
  centerTy: number;
  day: number;
  playerLevel: number;
  originKind?: PlayableOriginKind;
}): ActiveWorldEvent {
  const bp = WORLD_EVENT_BLUEPRINTS[params.kind];
  const view = getWorldEventPerspective(params.kind, params.originKind ?? 'humanoid');
  const scale = 1 + Math.max(0, params.playerLevel - 1) * 0.12;
  const spawns = view.spawnOverride ?? bp.spawns;
  const totalSpawns = spawns.reduce((sum, s) => sum + s.count, 0);
  return {
    id: `ev_${params.kind}_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
    kind: bp.kind,
    title: view.title,
    subtitle: view.subtitle,
    description: view.description,
    tone: bp.tone,
    regionId: params.regionId,
    centerTx: params.centerTx,
    centerTy: params.centerTy,
    startedDay: params.day,
    remainingSec: bp.durationSec,
    durationSec: bp.durationSec,
    objectiveLabel: view.objectiveLabel,
    progress: 0,
    targetCount: Math.max(1, totalSpawns),
    rewardGold: params.originKind === 'animal' ? 0 : Math.round(bp.baseGold * scale),
    rewardXp: Math.round(bp.baseXp * scale),
    rewardSoulShards: bp.soulShards,
    rewardRep: { faction: view.faction, amount: view.repAmount },
    isCombat: bp.isCombat,
  };
}

// ============================================================================
// LIVING WORLD CONSEQUENCES & POST-ENDING WORLD STATE
// ============================================================================
export function createDefaultWorldConsequences(): WorldConsequences {
  return {
    innocentsSlain: 0,
    livestockPoached: 0,
    settlementsProtected: 0,
    warrensDefended: 0,
    wildsSaved: 0,
    duelsWon: 0,
    duelsLost: 0,
    questsCompletedTotal: 0,
    cropsPlanted: 0,
    treesFelled: 0,
    demonKingSlain: 0,
    crimesCommitted: 0,
    swornPath: null,
    postEndingDay: null,
    worldBalance: { orderChaos: 0, mercyRuthless: 0, mortalWildborn: 0 },
    worldFlags: [],
    choiceHistory: [],
    defendedTownKills: {},
    defendedTownEvents: {},
    decreeAwardedTowns: [],
  };
}

export interface ConsequenceProfile {
  honorScore: number;
  alignmentTag: 'paragon' | 'balanced' | 'rogue' | 'tyrant';
  karmaTitle: string;
  shopPriceMult: number;
  guardAlertLevel: 'welcoming' | 'watchful' | 'hostile';
  recommendedEnding: ThreefoldEndingId;
  consequenceLines: string[];
}

export function getConsequenceProfile(
  consequences: WorldConsequences | undefined,
  factions: Partial<Record<FactionId, number>> | undefined,
  threefoldEnding?: ThreefoldEndingId | null
): ConsequenceProfile {
  const c = consequences ?? createDefaultWorldConsequences();
  const honorScore =
    c.settlementsProtected * 18 +
    c.warrensDefended * 18 +
    c.wildsSaved * 18 +
    c.questsCompletedTotal * 6 +
    c.duelsWon * 8 +
    c.demonKingSlain * 45 -
    c.innocentsSlain * 55 -
    c.livestockPoached * 16;

  let alignmentTag: ConsequenceProfile['alignmentTag'] = 'balanced';
  if (c.innocentsSlain >= 3 || honorScore <= -60) alignmentTag = 'tyrant';
  else if (c.innocentsSlain >= 1 || c.livestockPoached >= 3 || honorScore < 0) alignmentTag = 'rogue';
  else if (honorScore >= 90 && c.innocentsSlain === 0) alignmentTag = 'paragon';

  let karmaTitle = 'Balanced Wayfarer';
  if (threefoldEnding === 'age_of_civilization') {
    karmaTitle =
      alignmentTag === 'tyrant' || alignmentTag === 'rogue'
        ? 'Iron-Handed Sovereign'
        : 'Sovereign of the Dawn Crown';
  } else if (threefoldEnding === 'age_of_wildborn') {
    karmaTitle =
      alignmentTag === 'tyrant' || alignmentTag === 'rogue'
        ? 'Dread Warchief of Cinders'
        : 'Champion of Free Warrens';
  } else if (threefoldEnding === 'age_of_balance') {
    karmaTitle =
      alignmentTag === 'tyrant' || alignmentTag === 'rogue'
        ? 'Scarred Keeper of the Flame'
        : 'Restorer of the First Flame';
  } else if (alignmentTag === 'tyrant') {
    karmaTitle = 'Accursed Butcher';
  } else if (alignmentTag === 'rogue') {
    karmaTitle = 'Shadowed Marauder';
  } else if (alignmentTag === 'paragon') {
    karmaTitle = 'Paragon of the Living Realm';
  }

  const kingdomScore =
    (factions?.hearthwardens ?? 0) + (factions?.dawnblade ?? 0) + (factions?.guild ?? 0) + c.settlementsProtected * 25;
  const monsterScore = (factions?.monster_horde ?? 0) * 2 + c.warrensDefended * 30;
  const wildsScore = (factions?.verdant_circle ?? 0) * 2 + c.wildsSaved * 30;

  let recommendedEnding: ThreefoldEndingId = 'age_of_balance';
  if (kingdomScore >= monsterScore + 35 && kingdomScore >= wildsScore + 25) {
    recommendedEnding = 'age_of_civilization';
  } else if (monsterScore >= kingdomScore + 35 && monsterScore >= wildsScore + 25) {
    recommendedEnding = 'age_of_wildborn';
  }

  const wb = c.worldBalance;
  const mercyShift = wb?.mercyRuthless ?? 0;
  const orderShift = wb?.orderChaos ?? 0;
  const kinShift = wb?.mortalWildborn ?? 0;
  const wbPriceDelta =
    mercyShift >= 35 ? -0.08 : mercyShift >= 15 ? -0.04 : mercyShift <= -35 ? 0.1 : mercyShift <= -15 ? 0.05 : 0;

  const baseShopPriceMult =
    alignmentTag === 'tyrant' ? 1.4 : alignmentTag === 'rogue' ? 1.2 : alignmentTag === 'paragon' ? 0.9 : 1.0;
  const shopPriceMult = Number(Math.max(0.75, Math.min(1.6, baseShopPriceMult + wbPriceDelta)).toFixed(2));
  const guardAlertLevel: ConsequenceProfile['guardAlertLevel'] =
    c.innocentsSlain >= 2 ? 'hostile' : c.innocentsSlain >= 1 || c.livestockPoached >= 2 ? 'watchful' : 'welcoming';

  const consequenceLines: string[] = [];
  if (c.innocentsSlain > 0) {
    consequenceLines.push(`${c.innocentsSlain} villager(s) slain — townspeople flinch and merchants raise prices.`);
  }
  if (c.livestockPoached > 0) {
    consequenceLines.push(`${c.livestockPoached} town-owned livestock poached — watchmen keep closer tabs.`);
  }
  if (c.settlementsProtected > 0) {
    consequenceLines.push(`${c.settlementsProtected} settlement defense(s) honored across the kingdom.`);
  }
  if (c.warrensDefended > 0) {
    consequenceLines.push(`${c.warrensDefended} warren defense(s) celebrated by the Ironfang Horde.`);
  }
  if (c.wildsSaved > 0) {
    consequenceLines.push(`${c.wildsSaved} wildland crisis(es) healed — groves remember your care.`);
  }
  if (c.duelsWon > 0) {
    consequenceLines.push(`${c.duelsWon} honor duel(s) won without breaking peace.`);
  }
  if (Math.abs(orderShift) >= 15) {
    consequenceLines.push(
      orderShift > 0
        ? `World tilts toward Order (+${orderShift}) — steadier roads and calmer patrols.`
        : `World tilts toward Chaos (${orderShift}) — wilder frontier spawns and bold smugglers.`
    );
  }
  if (Math.abs(mercyShift) >= 15) {
    consequenceLines.push(
      mercyShift > 0
        ? `Merciful deeds (+${mercyShift}) ease market prices and soften stranger distrust.`
        : `Ruthless methods (${mercyShift}) inflate bounty pay while making villagers wary.`
    );
  }
  if (Math.abs(kinShift) >= 15) {
    consequenceLines.push(
      kinShift > 0
        ? `Mortal Crowns hold sway (+${kinShift}) across frontier settlements.`
        : `Free Warrens rise (${kinShift}) — monster kin warm faster to your banner.`
    );
  }
  if (consequenceLines.length === 0) {
    consequenceLines.push('Your ledger is clean — every choice ahead will etch your name into the living world.');
  }

  return {
    honorScore,
    alignmentTag,
    karmaTitle,
    shopPriceMult,
    guardAlertLevel,
    recommendedEnding,
    consequenceLines,
  };
}

export interface PostEndingWorldEffects {
  active: boolean;
  endingId: ThreefoldEndingId | null;
  headline: string;
  worldSummary: string;
  caravanMultiplier: number;
  hostileSpawnMult: number;
  regenBonusMult: number;
  bloodMoonDampened: boolean;
  monsterAggroTruce: boolean;
  shadowedReign: boolean;
}

export function getPostEndingWorldState(
  endingId: ThreefoldEndingId | null | undefined,
  consequences: WorldConsequences | undefined
): PostEndingWorldEffects {
  if (!endingId) {
    return {
      active: false,
      endingId: null,
      headline: 'The War of Three Worlds Continues',
      worldSummary: 'Civilization, Wildborn dens, and the Wilds await your decisive path.',
      caravanMultiplier: 1.0,
      hostileSpawnMult: 1.0,
      regenBonusMult: 1.0,
      bloodMoonDampened: false,
      monsterAggroTruce: false,
      shadowedReign: false,
    };
  }
  const c = consequences ?? createDefaultWorldConsequences();
  const shadowed = c.innocentsSlain >= 2;
  if (endingId === 'age_of_civilization') {
    return {
      active: true,
      endingId,
      headline: shadowed ? 'Age of Civilization (Iron Reign)' : 'Age of Civilization',
      worldSummary: shadowed
        ? 'Settlement walls tower and caravans prosper (+45%), though whispered fear lingers over villagers lost along your rise.'
        : 'Kingdom roads gleam with bustling trade caravans (+45%), fortified gates deter raiders (-35% hostiles), and order holds steady.',
      caravanMultiplier: 1.45,
      hostileSpawnMult: 0.65,
      regenBonusMult: 1.15,
      bloodMoonDampened: false,
      monsterAggroTruce: false,
      shadowedReign: shadowed,
    };
  }
  if (endingId === 'age_of_wildborn') {
    return {
      active: true,
      endingId,
      headline: shadowed ? 'Age of the Wildborn (Blood & Claw)' : 'Age of the Wildborn',
      worldSummary: shadowed
        ? 'Warrens claim the frontier unchallenged while villages bar their shutters against your dreaded name.'
        : 'Ancient warrens flourish across the frontier, free monsters honor a realm-wide truce, and wild stamina/mana surge (+35%).',
      caravanMultiplier: shadowed ? 0.75 : 0.9,
      hostileSpawnMult: 0.7,
      regenBonusMult: 1.35,
      bloodMoonDampened: false,
      monsterAggroTruce: true,
      shadowedReign: shadowed,
    };
  }
  return {
    active: true,
    endingId: 'age_of_balance',
    headline: shadowed ? 'Age of Balance (Scarred Peace)' : 'Age of Balance',
    worldSummary: shadowed
      ? 'The First Flame burns whole again, dampening Blood Moons and guarding roads, though old scars remain in town memory.'
      : 'Order, Instinct, and Balance breathe in harmony. Blood Moons weaken, roads thrive (+30%), and free monsters walk in peace.',
    caravanMultiplier: 1.3,
    hostileSpawnMult: 0.55,
    regenBonusMult: 1.25,
    bloodMoonDampened: true,
    monsterAggroTruce: true,
    shadowedReign: shadowed,
  };
}


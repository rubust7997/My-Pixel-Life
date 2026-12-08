import {
  ActiveClassBuffState,
  CharacterSave,
  ClassSkillId,
  DetectedClass,
  PixelGrid16,
  SpecializationId,
} from '../types/game';
import { CLASS_SKILL_SPRITES } from './classSkillSprites';

export const SPECIALIZATION_UNLOCK_LEVEL = 10;
export const MAX_CHARACTER_LEVEL = 40;
export const TALENT_TIER_THRESHOLDS: readonly number[] = [0, 3, 7, 11];
export const MAX_TREE_POINTS = 24;

export type ClassSkillKind = 'passive' | 'active';
export type ClassSkillResource = 'stamina' | 'mana' | 'none';

export interface ClassSkillNodeDef {
  id: ClassSkillId;
  specId: SpecializationId;
  name: string;
  shortName: string;
  kind: ClassSkillKind;
  isCapstone?: boolean;
  /** Row in the 4-tier talent tree (0..3) */
  row: 0 | 1 | 2 | 3;
  /** Column in the 3-column talent tree (0..2) */
  col: 0 | 1 | 2;
  /** Minimum total points spent in this tree before investing here */
  reqPointsInTree: number;
  /** Optional prerequisite parent node (requires at least 1 rank) */
  prereqId?: ClassSkillId;
  maxRank: number;
  resource: ClassSkillResource;
  resourceCost?: number;
  baseCooldownSec?: number;
  buffDurationSec?: number[];
  lore: string;
  /** Short 1-line identity for compact summaries */
  tagline: string;
  /** Exact rank-by-rank effect description (rank is 1-indexed) */
  describeRank: (rank: number) => string;
  sprite: PixelGrid16;
}

export interface ClassSkillTreeDef {
  id: SpecializationId;
  baseClass: DetectedClass;
  title: string;
  role: string;
  archetypeTag: string;
  accentColor: string;
  glowColor: string;
  bgTint: string;
  summary: string;
  nodes: ClassSkillNodeDef[];
}

export interface ActiveBuffTimerMap {
  [skillId: string]: { remaining: number; duration: number; rank: number };
}

export interface ClassTalentBonuses {
  maxHpFlat: number;
  maxManaFlat: number;
  mightFlat: number;
  agilityFlat: number;
  arcanaFlat: number;
  stealthFlat: number;
  defenseFlat: number;
  moveSpeedPct: number;
  carryWeightFlat: number;
  warmthFlat: number;
  xpMult: number;
  hpRegenPerSec: number;
  blockHpRegenPerSec: number;
  staminaRegenMult: number;
  manaRegenMult: number;
  hungerDrainMult: number;
  dashCooldownMult: number;
  meleeDamageMult: number;
  meleeAttackSpeedMult: number;
  weaponStaminaCostMult: number;
  executeBonusMult: number; // bonus vs enemies < 40% HP
  armorPierceBonus: number;
  poisonMeleeBonus: number;
  lifestealPct: number;
  onKillHeal: number;
  onKillMana: number;
  critChance: number;
  critMultBonus: number;
  stealthOpeningBonus: number;
  stealthOpeningStamRefund: number;
  rangedDamageMult: number;
  rangedAttackSpeedMult: number;
  arrowVelocityMult: number;
  rangedCritChance: number;
  rangedCritMultBonus: number;
  arrowPierceChance: number;
  arrowConserveChance: number;
  spellDamageMult: number;
  spellAttackSpeedMult: number;
  spellManaCostMult: number;
  spellCritChance: number;
  ignoreFireRainPenalty: boolean;
  evasionChance: number;
  damageTakenMult: number;
  lowHpDamageTakenMult: number; // applies below 50% HP
  blockMitigationBonus: number;
  parryWindowBonusSec: number;
  parryCounterMult: number;
  parryRestoreHpStam: number;
  thornsReflectPct: number;
  activeBuffs: ActiveClassBuffState[];
  forceStealthCloak: boolean;
}

/**
 * Balanced RPG XP curve replacing runaway exponential scaling (1.35^n).
 * Smooth quadratic progression from Lv.1 to Lv.40:
 *   Lv.1 -> 2:   100 XP
 *   Lv.5 -> 6:   540 XP
 *   Lv.9 -> 10:  1,440 XP
 *   Lv.10 -> 11: 1,730 XP
 *   Lv.15 -> 16: 3,610 XP
 *   Lv.20 -> 21: 6,200 XP
 *   Lv.25 -> 26: 9,480 XP
 *   Lv.30 -> 31: 13,470 XP
 */
export function getXpRequiredForLevel(level: number): number {
  const lv = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  if (lv === 1) return 100;
  const raw = 100 + (lv - 1) * 55 + Math.pow(lv - 1, 2) * 14;
  return Math.round(raw / 10) * 10;
}

/**
 * Total cumulative Talent Points unlocked at a given character level once specialized.
 *   Lv.10 (Ascension): 2 TP immediately (unlock signature active + 1 passive right away)
 *   Each level 11..40: +1 TP
 *   Milestone bonuses (+1 extra TP) at Lv.15, Lv.20, Lv.25
 *   Capped at MAX_TREE_POINTS (24) so late-game mastery lands cleanly at Lv.29.
 */
export function getTotalEarnedTalentPoints(level: number, isSpecialized: boolean): number {
  if (!isSpecialized || level < SPECIALIZATION_UNLOCK_LEVEL) return 0;
  const lv = Math.max(SPECIALIZATION_UNLOCK_LEVEL, Math.floor(level));
  const baseFromLevels = 2 + (lv - SPECIALIZATION_UNLOCK_LEVEL);
  const milestoneBonuses =
    (lv >= 15 ? 1 : 0) + (lv >= 20 ? 1 : 0) + (lv >= 25 ? 1 : 0);
  return Math.min(MAX_TREE_POINTS, baseFromLevels + milestoneBonuses);
}

/** Returns how many talent points are earned specifically upon reaching `newLevel`. */
export function getTalentPointsGainedAtLevel(newLevel: number, isSpecialized: boolean): number {
  if (!isSpecialized || newLevel < SPECIALIZATION_UNLOCK_LEVEL) return 0;
  const prev = getTotalEarnedTalentPoints(newLevel - 1, isSpecialized);
  const curr = getTotalEarnedTalentPoints(newLevel, isSpecialized);
  return Math.max(0, curr - prev);
}

/** Returns the next milestone bonus level (15, 20, or 25) or null if all passed. */
export function getNextTalentMilestone(level: number): number | null {
  for (const m of [15, 20, 25]) {
    if (level < m) return m;
  }
  return null;
}

/** Escalating copper respec cost (100c = 1s, capped at 10s = 1000c). */
export function getTalentRespecCost(respecCount = 0): number {
  const table = [100, 250, 500, 750, 1000];
  return table[Math.min(Math.max(0, Math.floor(respecCount)), table.length - 1)];
}

export function getSkillCooldownForRank(def: ClassSkillNodeDef, rank: number): number {
  if (!def.baseCooldownSec) return 0;
  const r = Math.max(1, Math.min(def.maxRank, rank));
  const mult = 1 - (r - 1) * 0.1;
  return Math.max(1.5, Number((def.baseCooldownSec * mult).toFixed(1)));
}

export function getSkillResourceCost(
  def: ClassSkillNodeDef,
  bonuses?: Pick<ClassTalentBonuses, 'spellManaCostMult' | 'weaponStaminaCostMult'>
): number {
  const base = def.resourceCost ?? 0;
  if (base <= 0) return 0;
  if (def.resource === 'mana' && bonuses) {
    return Math.max(4, Math.round(base * bonuses.spellManaCostMult));
  }
  if (def.resource === 'stamina' && bonuses) {
    return Math.max(4, Math.round(base * (1 - (1 - bonuses.weaponStaminaCostMult) * 0.5)));
  }
  return base;
}

export const CLASS_SKILL_TREES: Record<SpecializationId, ClassSkillTreeDef> = {
  hearth_vanguard: {
    id: 'hearth_vanguard',
    baseClass: 'Traveler',
    title: 'Hearth Vanguard',
    role: 'Versatile Warden & Survivalist',
    archetypeTag: 'Hybrid · Sustain · Rally',
    accentColor: '#e8bc5e',
    glowColor: 'rgba(232, 188, 94, 0.38)',
    bgTint: 'rgba(138, 92, 28, 0.16)',
    summary:
      'Adaptable frontier champions who endure harsh winters, rally allies with hearthfire horns, and strike with tireless poise.',
    nodes: [
      {
        id: 'hv_hardy_constitution',
        specId: 'hearth_vanguard',
        name: 'Hardy Constitution',
        shortName: 'Hardy',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Max HP & steady vitality regen',
        lore: 'Ashland winters cull the careless; those who endure grow roots deep as oak.',
        describeRank: (r) =>
          `Increases Max Health by +${r * 18} and restores +${(r * 0.6).toFixed(1)} HP/s whenever hunger and warmth are above 15.`,
        sprite: CLASS_SKILL_SPRITES.hv_hardy_constitution,
      },
      {
        id: 'hv_vanguard_strike',
        specId: 'hearth_vanguard',
        name: 'Vanguard Strike',
        shortName: 'Vanguard',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 16,
        baseCooldownSec: 5.5,
        tagline: 'Wide stagger slash that heals on hit',
        lore: 'Every frontier militia learns the sweeping turn that clears space to breathe.',
        describeRank: (r) => {
          const mult = [1.4, 1.7, 2.0][r - 1];
          const heal = [8, 13, 18][r - 1];
          return `Cleaves enemies in front for ${Math.round(mult * 100)}% weapon damage, staggering foes and restoring ${heal} HP per target hit.`;
        },
        sprite: CLASS_SKILL_SPRITES.hv_vanguard_strike,
      },
      {
        id: 'hv_trailblazers_pack',
        specId: 'hearth_vanguard',
        name: "Trailblazer's Stride",
        shortName: 'Stride',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Move Speed, Carry Cap & Stamina Regen',
        lore: 'Balance the buckle, tighten the strap, and a forty-pound pack feels like air.',
        describeRank: (r) =>
          `Grants +${r * 6}% movement speed, +${r * 15} lbs carry capacity, and +${r * 10}% stamina regeneration.`,
        sprite: CLASS_SKILL_SPRITES.hv_trailblazers_pack,
      },
      {
        id: 'hv_seasoned_allrounder',
        specId: 'hearth_vanguard',
        name: 'Seasoned Warden',
        shortName: 'Seasoned',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'hv_hardy_constitution',
        maxRank: 3,
        resource: 'none',
        tagline: '+Might, Agility, Defense & Cold Resist',
        lore: 'Trained in steel, trailcraft, and shieldwork across all five provinces.',
        describeRank: (r) =>
          `Grants +${r * 2} Might, +${r * 2} Agility, +${r * 2} Defense, and +${r * 6} Cold Resistance.`,
        sprite: CLASS_SKILL_SPRITES.hv_seasoned_allrounder,
      },
      {
        id: 'hv_hearthfire_resolve',
        specId: 'hearth_vanguard',
        name: 'Hearthfire Resolve',
        shortName: 'Resolve',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: '+XP Gain & slower hunger drain',
        lore: 'The ember in a wanderer’s chest turns every hardship into hard-won wisdom.',
        describeRank: (r) =>
          `Reduces hunger drain by ${r * 10}% and increases all XP gained by +${r * 8}%.`,
        sprite: CLASS_SKILL_SPRITES.hv_hearthfire_resolve,
      },
      {
        id: 'hv_wardens_rally',
        specId: 'hearth_vanguard',
        name: "Warden's Rally",
        shortName: 'Rally',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'hv_trailblazers_pack',
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 20,
        baseCooldownSec: 14,
        buffDurationSec: [10, 12, 14],
        tagline: 'Sound a rallying horn for Might, Def & Heal',
        lore: 'A single brass blast over dark hills reminds the dying why the flame stands.',
        describeRank: (r) => {
          const stat = [5, 8, 12][r - 1];
          const heal = [22, 34, 48][r - 1];
          const dur = [10, 12, 14][r - 1];
          return `Restores ${heal} HP immediately and grants +${stat} Might & +${stat} Defense for ${dur}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.hv_wardens_rally,
      },
      {
        id: 'hv_unflinching_poise',
        specId: 'hearth_vanguard',
        name: 'Unflinching Poise',
        shortName: 'Poise',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'hv_seasoned_allrounder',
        maxRank: 2,
        resource: 'none',
        tagline: 'Damage reduction at low HP & +Weapon DMG',
        lore: 'Cornered by wolves or wraiths, a vanguard plants both boots and never yields.',
        describeRank: (r) =>
          `Grants +${r * 10}% melee & ranged damage, and reduces damage taken by ${r === 1 ? 12 : 22}% while below 50% HP.`,
        sprite: CLASS_SKILL_SPRITES.hv_unflinching_poise,
      },
      {
        id: 'hv_flaming_bola',
        specId: 'hearth_vanguard',
        name: 'Ember Bola',
        shortName: 'Bola',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'hv_wardens_rally',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 18,
        baseCooldownSec: 9,
        tagline: 'Hurl twin piercing fire-weighted bolas',
        lore: 'Tar-soaked iron shot slung on braided chain—stops raiders mid-charge.',
        describeRank: (r) => {
          const count = r === 1 ? 3 : 5;
          const stag = r === 1 ? '1.8s' : '2.6s';
          return `Slings ${count} flaming piercing projectiles forward, searing foes and rattling nearby targets for ${stag}.`;
        },
        sprite: CLASS_SKILL_SPRITES.hv_flaming_bola,
      },
      {
        id: 'hv_beacon_of_hearth',
        specId: 'hearth_vanguard',
        name: 'Beacon of the Hearth',
        shortName: 'Beacon',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'hv_hearthfire_resolve',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 24,
        baseCooldownSec: 24,
        buffDurationSec: [10, 13],
        tagline: 'Sanctuary solar burst, massive heal & aura',
        lore: 'A spark borrowed from Aurelion’s first fire turns mortal ground into sacred ground.',
        describeRank: (r) => {
          const healPct = r === 1 ? 38 : 58;
          const allStat = r === 1 ? 8 : 13;
          const dur = r === 1 ? 10 : 13;
          return `Ignites a golden shockwave dealing heavy radiant AoE damage & knocking foes back. Restores ${healPct}% Max HP + full Stamina and grants +${allStat} to all combat stats for ${dur}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.hv_beacon_of_hearth,
      },
    ],
  },

  dreadknight_commander: {
    id: 'dreadknight_commander',
    baseClass: 'Bladewarden',
    title: 'Dreadknight Commander',
    role: 'Heavy Bruiser & Executioner',
    archetypeTag: 'Cleave · Lifesteal · Fury',
    accentColor: '#e0574d',
    glowColor: 'rgba(224, 87, 77, 0.38)',
    bgTint: 'rgba(130, 26, 26, 0.18)',
    summary:
      'Relentless warlords wielding sweeping steel arcs, punishing wounded foes, and drinking strength from every shattered line.',
    nodes: [
      {
        id: 'dk_cruel_edge',
        specId: 'dreadknight_commander',
        name: 'Cruel Edge',
        shortName: 'Cruel Edge',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Melee Damage & +Might',
        lore: 'Notched iron cuts uglier than mirrored steel when swung with malice.',
        describeRank: (r) =>
          `Increases melee damage by +${r * 8}% and adds +${r * 2} Might.`,
        sprite: CLASS_SKILL_SPRITES.dk_cruel_edge,
      },
      {
        id: 'dk_crimson_cleave',
        specId: 'dreadknight_commander',
        name: 'Crimson Cleave',
        shortName: 'Cleave',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 18,
        baseCooldownSec: 5,
        tagline: 'Wide blood-steel arc that shatters shields',
        lore: 'One sweeping swing to break three shields at once.',
        describeRank: (r) => {
          const mult = [1.55, 1.85, 2.2][r - 1];
          return `Sweeps a crimson arc hitting all enemies within 92px for ${Math.round(mult * 100)}% weapon damage, breaking frontal shields and applying knockback.`;
        },
        sprite: CLASS_SKILL_SPRITES.dk_crimson_cleave,
      },
      {
        id: 'dk_iron_grip',
        specId: 'dreadknight_commander',
        name: 'Iron Grip',
        shortName: 'Iron Grip',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Melee Attack Speed & lower Stamina cost',
        lore: 'Calloused palms hold greatswords as effortlessly as tavern mugs.',
        describeRank: (r) =>
          `Increases melee attack speed by +${r * 8}% and lowers weapon stamina cost by ${[10, 18, 26][r - 1]}%.`,
        sprite: CLASS_SKILL_SPRITES.dk_iron_grip,
      },
      {
        id: 'dk_executioners_decree',
        specId: 'dreadknight_commander',
        name: "Executioner's Decree",
        shortName: 'Execute',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'dk_cruel_edge',
        maxRank: 3,
        resource: 'none',
        tagline: 'Massive bonus DMG vs enemies under 40% HP',
        lore: 'Mercy wastes daylight. The wounded fall first.',
        describeRank: (r) =>
          `Melee hits deal +${[16, 30, 45][r - 1]}% bonus damage against enemies below 40% Health.`,
        sprite: CLASS_SKILL_SPRITES.dk_executioners_decree,
      },
      {
        id: 'dk_bloodthirst',
        specId: 'dreadknight_commander',
        name: 'Bloodthirst',
        shortName: 'Bloodthirst',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: 'Lifesteal on hit & heal on kill',
        lore: 'The hotter the fray runs, the harder a dreadknight refuses to bleed out.',
        describeRank: (r) =>
          `Restores ${[4, 7, 10][r - 1]}% of melee damage dealt as Health, plus +${[8, 14, 22][r - 1]} HP whenever you slay an enemy.`,
        sprite: CLASS_SKILL_SPRITES.dk_bloodthirst,
      },
      {
        id: 'dk_warlords_charge',
        specId: 'dreadknight_commander',
        name: "Warlord's Charge",
        shortName: 'Charge',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'dk_iron_grip',
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 20,
        baseCooldownSec: 8,
        tagline: 'Armored rush slam with stagger & i-frames',
        lore: 'Steel thunder closing forty paces in a single heartbeat.',
        describeRank: (r) => {
          const mult = [1.4, 1.75, 2.1][r - 1];
          const stun = [1.2, 1.6, 2.0][r - 1];
          return `Charges forward with brief invulnerability, slamming foes along impact for ${Math.round(mult * 100)}% weapon damage and staggering them for ${stun.toFixed(1)}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.dk_warlords_charge,
      },
      {
        id: 'dk_juggernaut_plate',
        specId: 'dreadknight_commander',
        name: 'Juggernaut Plate',
        shortName: 'Juggernaut',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'dk_executioners_decree',
        maxRank: 2,
        resource: 'none',
        tagline: '+Max HP, +Defense & Armor-Piercing blows',
        lore: 'Layered black-iron spaulders engineered to wade through halberd walls.',
        describeRank: (r) =>
          `Grants +${r * 26} Max HP, +${r * 4} Defense, and +${r * 10}% bonus melee damage against armored & boss enemies.`,
        sprite: CLASS_SKILL_SPRITES.dk_juggernaut_plate,
      },
      {
        id: 'dk_dread_warcry',
        specId: 'dreadknight_commander',
        name: 'Dread Warcry',
        shortName: 'Warcry',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'dk_warlords_charge',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 16,
        baseCooldownSec: 14,
        buffDurationSec: [10, 13],
        tagline: 'Terrifying shout rattling foes & boosting Might',
        lore: 'Even undead falter when a commander bellows the old siege oath.',
        describeRank: (r) => {
          const might = r === 1 ? 9 : 15;
          const dur = r === 1 ? 10 : 13;
          return `Rattles all enemies within 165px (${r === 1 ? '1.6s' : '2.3s'} stagger) and grants +${might} Might and +${r === 1 ? 15 : 25}% crit power for ${dur}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.dk_dread_warcry,
      },
      {
        id: 'dk_ashen_guillotine',
        specId: 'dreadknight_commander',
        name: 'Ashen Guillotine',
        shortName: 'Guillotine',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'dk_bloodthirst',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 28,
        baseCooldownSec: 20,
        tagline: 'Colossal 360° fiery cleave that drains life',
        lore: 'A blazing ring of executioner’s steel that leaves only cinders standing.',
        describeRank: (r) => {
          const mult = r === 1 ? 2.75 : 3.55;
          const drain = r === 1 ? 16 : 24;
          return `Unleashes a devastating 360° fiery shockwave dealing ${Math.round(mult * 100)}% weapon damage (guaranteed crit), shattering shields and draining ${drain}% of total damage as HP.`;
        },
        sprite: CLASS_SKILL_SPRITES.dk_ashen_guillotine,
      },
    ],
  },

  nightblade_assassin: {
    id: 'nightblade_assassin',
    baseClass: 'Shadowstalker',
    title: 'Nightblade Assassin',
    role: 'Burst Striker & Shadow Duelist',
    archetypeTag: 'Crit · Stealth · Venom',
    accentColor: '#b574f2',
    glowColor: 'rgba(181, 116, 242, 0.38)',
    bgTint: 'rgba(79, 34, 122, 0.2)',
    summary:
      'Lethal ghosts of the Shadow Veil who vanish into choking smoke, strike vital seams with venomous blades, and blink behind prey.',
    nodes: [
      {
        id: 'nb_lethality',
        specId: 'nightblade_assassin',
        name: 'Lethality',
        shortName: 'Lethality',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Critical Strike Chance & Crit Multiplier',
        lore: 'Know where the gorget meets the collarbone and any blade becomes fatal.',
        describeRank: (r) =>
          `Grants +${r * 6}% critical strike chance on all attacks and +${(r * 0.2).toFixed(1)}× critical damage multiplier.`,
        sprite: CLASS_SKILL_SPRITES.nb_lethality,
      },
      {
        id: 'nb_eviscerate',
        specId: 'nightblade_assassin',
        name: 'Eviscerate',
        shortName: 'Eviscerate',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 16,
        baseCooldownSec: 4.5,
        tagline: 'Twin shadow-blade ambush lunge',
        lore: 'Two flashes of pale steel before the victim realizes the first cut landed.',
        describeRank: (r) => {
          const mult = [1.65, 2.0, 2.35][r - 1];
          return `Dashes swiftly and rends foes for ${Math.round(mult * 100)}% weapon damage (guaranteed critical strike from stealth or flanking).`;
        },
        sprite: CLASS_SKILL_SPRITES.nb_eviscerate,
      },
      {
        id: 'nb_silent_footwork',
        specId: 'nightblade_assassin',
        name: 'Silent Footwork',
        shortName: 'Footwork',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Stealth, +Move Speed & faster Dash',
        lore: 'Soft-soled boots never wake gravel, glass, or sleeping watchmen.',
        describeRank: (r) =>
          `Grants +${r * 3} Stealth, +${r * 6}% movement speed, and -${r * 10}% dash cooldown.`,
        sprite: CLASS_SKILL_SPRITES.nb_silent_footwork,
      },
      {
        id: 'nb_vipers_coating',
        specId: 'nightblade_assassin',
        name: "Viper's Coating",
        shortName: 'Venom',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'nb_lethality',
        maxRank: 3,
        resource: 'none',
        tagline: 'Bonus toxic melee DMG that pierces guards',
        lore: 'Steeped from Thornmire nightshade and bog-lotus sap.',
        describeRank: (r) =>
          `Adds +${[10, 19, 28][r - 1]}% bonus venomous damage to melee strikes and lets critical hits slip past enemy shields.`,
        sprite: CLASS_SKILL_SPRITES.nb_vipers_coating,
      },
      {
        id: 'nb_fleet_reflexes',
        specId: 'nightblade_assassin',
        name: 'Fleet Reflexes',
        shortName: 'Reflexes',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: '+Agility, +Attack Speed & passive Evasion',
        lore: 'Turn a shoulder half an inch and a warhammer hits only wind.',
        describeRank: (r) =>
          `Grants +${r * 2} Agility, +${[9, 17, 25][r - 1]}% attack speed, and ${r * 6}% passive chance to evade incoming hits completely.`,
        sprite: CLASS_SKILL_SPRITES.nb_fleet_reflexes,
      },
      {
        id: 'nb_smoke_veil',
        specId: 'nightblade_assassin',
        name: 'Smoke Veil',
        shortName: 'Smoke Veil',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'nb_silent_footwork',
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 18,
        baseCooldownSec: 12,
        buffDurationSec: [6, 8, 10],
        tagline: 'Vanish in shadow smoke (+Stealth & Speed)',
        lore: 'Crushed ash-glass bursts into violet haze; when it clears, nobody is there.',
        describeRank: (r) => {
          const stl = [12, 18, 24][r - 1];
          const dur = [6, 8, 10][r - 1];
          return `Rattles nearby enemies (1.2s stagger) and wraps you in active stealth for ${dur}s with +${stl} Stealth and +24% movement speed.`;
        },
        sprite: CLASS_SKILL_SPRITES.nb_smoke_veil,
      },
      {
        id: 'nb_master_of_ambush',
        specId: 'nightblade_assassin',
        name: 'Master of Ambush',
        shortName: 'Ambush',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'nb_vipers_coating',
        maxRank: 2,
        resource: 'none',
        tagline: 'Devastating stealth openers + Stamina refund',
        lore: 'An assassination should end on the very first whisper of steel.',
        describeRank: (r) =>
          `Attacks from stealth or backstab deal +${r === 1 ? 25 : 45}% bonus damage and refund ${r === 1 ? 12 : 22} Stamina.`,
        sprite: CLASS_SKILL_SPRITES.nb_master_of_ambush,
      },
      {
        id: 'nb_fan_of_knives',
        specId: 'nightblade_assassin',
        name: 'Fan of Knives',
        shortName: 'Knives',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'nb_smoke_veil',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 20,
        baseCooldownSec: 7.5,
        tagline: 'Spiral ring of piercing shadow daggers',
        lore: 'A dozen balanced stilettos concealed within a single cloak hem.',
        describeRank: (r) => {
          const cnt = r === 1 ? 8 : 12;
          return `Flings a 360° ring of ${cnt} shadow-laced piercing knives that slice through surrounding foes.`;
        },
        sprite: CLASS_SKILL_SPRITES.nb_fan_of_knives,
      },
      {
        id: 'nb_shadowstep_dance',
        specId: 'nightblade_assassin',
        name: 'Shadowstep Dance',
        shortName: 'Shadowstep',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'nb_fleet_reflexes',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 24,
        baseCooldownSec: 18,
        buffDurationSec: [4, 6],
        tagline: 'Blink behind target for massive guaranteed crit',
        lore: 'Step through a shadow’s seam and emerge already sheathing your blade.',
        describeRank: (r) => {
          const mult = r === 1 ? 3.0 : 3.9;
          const dur = r === 1 ? 4 : 6;
          return `Teleports behind the nearest aimed enemy (up to 260px), unleashing a lethal guaranteed-crit execution for ${Math.round(mult * 100)}% weapon damage and cloaking you in shadow for ${dur}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.nb_shadowstep_dance,
      },
    ],
  },

  gloomwood_marksman: {
    id: 'gloomwood_marksman',
    baseClass: 'Deadeye',
    title: 'Gloomwood Marksman',
    role: 'Ranged Sniper & Skirmisher',
    archetypeTag: 'Volley · Pierce · Mobility',
    accentColor: '#5ec97e',
    glowColor: 'rgba(94, 201, 126, 0.38)',
    bgTint: 'rgba(26, 94, 48, 0.18)',
    summary:
      'Eagle-eyed archers of the deep canopy who loose piercing storms of yew shafts, vault away from danger, and never waste a fletching.',
    nodes: [
      {
        id: 'gm_hawk_eye',
        specId: 'gloomwood_marksman',
        name: 'Hawk Eye',
        shortName: 'Hawk Eye',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Bow/Crossbow DMG & +Agility',
        lore: 'Judge the gale by the highest pine needle, exhale, and loose.',
        describeRank: (r) =>
          `Increases bow & crossbow damage by +${r * 9}% and adds +${r * 2} Agility.`,
        sprite: CLASS_SKILL_SPRITES.gm_hawk_eye,
      },
      {
        id: 'gm_triple_volley',
        specId: 'gloomwood_marksman',
        name: 'Triple Volley',
        shortName: 'Volley',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 16,
        baseCooldownSec: 5,
        tagline: 'Spread of razor arrows (no ammo consumed)',
        lore: 'Three nocks nested between fingers—no beast dodges the full fan.',
        describeRank: (r) => {
          const cnt = [3, 4, 5][r - 1];
          const mult = [1.0, 1.15, 1.3][r - 1];
          return `Looses a cone of ${cnt} piercing arrows dealing ${Math.round(mult * 100)}% ranged power each without consuming ammo.`;
        },
        sprite: CLASS_SKILL_SPRITES.gm_triple_volley,
      },
      {
        id: 'gm_quickdraw',
        specId: 'gloomwood_marksman',
        name: 'Quickdraw',
        shortName: 'Quickdraw',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Ranged Attack Speed & Arrow Velocity',
        lore: 'The string sings again before the last feather stops humming.',
        describeRank: (r) =>
          `Increases bow & crossbow draw speed by +${r * 10}% and projectile velocity by +${r * 12}%.`,
        sprite: CLASS_SKILL_SPRITES.gm_quickdraw,
      },
      {
        id: 'gm_bodkin_tips',
        specId: 'gloomwood_marksman',
        name: 'Bodkin Tips',
        shortName: 'Bodkin',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'gm_hawk_eye',
        maxRank: 3,
        resource: 'none',
        tagline: '+Ranged Crit Chance & Piercing Arrows',
        lore: 'Needle-forged steel squares slip straight through riveted mail rings.',
        describeRank: (r) =>
          `Grants +${r * 7}% ranged critical chance and a ${[35, 68, 100][r - 1]}% chance for arrows to pierce through enemies.`,
        sprite: CLASS_SKILL_SPRITES.gm_bodkin_tips,
      },
      {
        id: 'gm_fletchers_thrift',
        specId: 'gloomwood_marksman',
        name: "Fletcher's Thrift",
        shortName: 'Thrift',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: 'Chance to conserve arrows & +Stealth',
        lore: 'Seasoned rangers draw twice the shots from half a quiver.',
        describeRank: (r) =>
          `Grants a ${[18, 34, 50][r - 1]}% chance not to consume arrows or bolts when shooting, plus +${r * 2} Stealth.`,
        sprite: CLASS_SKILL_SPRITES.gm_fletchers_thrift,
      },
      {
        id: 'gm_disengage_vault',
        specId: 'gloomwood_marksman',
        name: 'Disengage Vault',
        shortName: 'Vault',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'gm_quickdraw',
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 14,
        baseCooldownSec: 8.5,
        buffDurationSec: [4, 5, 6],
        tagline: 'Backflip evade + frost parting shot',
        lore: 'Leave only an arrow humming where you stood a moment prior.',
        describeRank: (r) => {
          const mult = [1.25, 1.55, 1.9][r - 1];
          const dur = [4, 5, 6][r - 1];
          return `Vaults swiftly backward with brief invulnerability, firing a frost-tipped parting arrow (${Math.round(mult * 100)}% power) and granting +20% speed for ${dur}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.gm_disengage_vault,
      },
      {
        id: 'gm_predators_focus',
        specId: 'gloomwood_marksman',
        name: "Predator's Focus",
        shortName: 'Focus',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'gm_bodkin_tips',
        maxRank: 2,
        resource: 'none',
        tagline: 'Massive ranged Crit Multiplier & velocity',
        lore: 'In the stillness before release, the target moves like honey.',
        describeRank: (r) =>
          `Increases ranged critical damage multiplier by +${(r * 0.35).toFixed(2)}× and adds +${r * 4} Agility.`,
        sprite: CLASS_SKILL_SPRITES.gm_predators_focus,
      },
      {
        id: 'gm_snare_arrow',
        specId: 'gloomwood_marksman',
        name: 'Briar Snare Shot',
        shortName: 'Snare',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'gm_disengage_vault',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 18,
        baseCooldownSec: 10,
        tagline: 'Root-binding shot that staggers nearby foes',
        lore: 'Hollow shafts packed with awakened thornmire seeds.',
        describeRank: (r) => {
          const stag = r === 1 ? '2.2s' : '3.2s';
          return `Fires briar-bound bolts along the target line, pinning enemies in range (${stag} stagger) for ${r === 1 ? 155 : 210}% ranged power.`;
        },
        sprite: CLASS_SKILL_SPRITES.gm_snare_arrow,
      },
      {
        id: 'gm_gloomwood_rain',
        specId: 'gloomwood_marksman',
        name: 'Gloomwood Rain',
        shortName: 'Arrow Rain',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'gm_fletchers_thrift',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 26,
        baseCooldownSec: 18,
        tagline: 'Storm of golden piercing arrows (ammo-free)',
        lore: 'Blot out the twilight sky in gilded shafts and green fletching.',
        describeRank: (r) => {
          const cnt = r === 1 ? 10 : 14;
          const mult = r === 1 ? 1.35 : 1.7;
          return `Unleashes a wide barrage of ${cnt} golden piercing crit arrows dealing ${Math.round(mult * 100)}% ranged power each without consuming ammo.`;
        },
        sprite: CLASS_SKILL_SPRITES.gm_gloomwood_rain,
      },
    ],
  },

  archon_of_ash: {
    id: 'archon_of_ash',
    baseClass: 'Spellweaver',
    title: 'Archon of Ash',
    role: 'Elemental Mage & Arcane Blaster',
    archetypeTag: 'Fire · Frost · Mana Surge',
    accentColor: '#f28b3c',
    glowColor: 'rgba(242, 139, 60, 0.4)',
    bgTint: 'rgba(138, 62, 18, 0.2)',
    summary:
      'Masters of elemental cataclysm who weave solar fire, shatter foes with frost novas, and bend vast reservoirs of mana.',
    nodes: [
      {
        id: 'aa_ashen_conduit',
        specId: 'archon_of_ash',
        name: 'Ashen Conduit',
        shortName: 'Conduit',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Spell Damage & +Arcana',
        lore: 'Cinder veins hum quietly beneath the skin of every rift-touched scholar.',
        describeRank: (r) =>
          `Increases all spell damage by +${r * 9}% and adds +${r * 3} Arcana.`,
        sprite: CLASS_SKILL_SPRITES.aa_ashen_conduit,
      },
      {
        id: 'aa_pyroblast',
        specId: 'archon_of_ash',
        name: 'Pyroblast',
        shortName: 'Pyroblast',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'mana',
        resourceCost: 22,
        baseCooldownSec: 5.5,
        tagline: 'Giant fiery cinder orb with scorching trail',
        lore: 'Compress a hearth’s worth of fury into a heartbeat of blazing light.',
        describeRank: (r) => {
          const mult = [2.0, 2.45, 2.95][r - 1];
          return `Hurls a colossal piercing fireball dealing ${Math.round(mult * 100)}% spell power alongside ${r} trailing ember sparks.`;
        },
        sprite: CLASS_SKILL_SPRITES.aa_pyroblast,
      },
      {
        id: 'aa_astral_flow',
        specId: 'archon_of_ash',
        name: 'Astral Flow',
        shortName: 'Astral Flow',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Max Mana & +Mana Regeneration',
        lore: 'The ley-lines never sleep for those who listen between breaths.',
        describeRank: (r) =>
          `Increases Max Mana by +${r * 20} and boosts Mana regeneration by +${r * 18}%.`,
        sprite: CLASS_SKILL_SPRITES.aa_astral_flow,
      },
      {
        id: 'aa_spellfire_surge',
        specId: 'archon_of_ash',
        name: 'Spellfire Surge',
        shortName: 'Spellfire',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'aa_ashen_conduit',
        maxRank: 3,
        resource: 'none',
        tagline: '+Spell Crit Chance & faster casting',
        lore: 'Overcharged syllables crackle blue before erupting into white gold.',
        describeRank: (r) =>
          `Grants +${r * 7}% spell critical chance (1.75× damage) and casts spells ${[10, 18, 26][r - 1]}% faster.`,
        sprite: CLASS_SKILL_SPRITES.aa_spellfire_surge,
      },
      {
        id: 'aa_runic_efficiency',
        specId: 'archon_of_ash',
        name: 'Runic Efficiency',
        shortName: 'Efficiency',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: 'Reduced Mana cost on all spells & skills',
        lore: 'Trim three stray glyphs from a sigil and double its longevity.',
        describeRank: (r) =>
          `Reduces the Mana cost of all spells and arcane class skills by ${[10, 18, 26][r - 1]}%.`,
        sprite: CLASS_SKILL_SPRITES.aa_runic_efficiency,
      },
      {
        id: 'aa_frost_nova',
        specId: 'archon_of_ash',
        name: 'Frost Nova',
        shortName: 'Frost Nova',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'aa_astral_flow',
        maxRank: 3,
        resource: 'mana',
        resourceCost: 20,
        baseCooldownSec: 10,
        tagline: 'Glacial ring blasting & freezing nearby foes',
        lore: 'Flash-freeze the air itself to punish any brute who closes the gap.',
        describeRank: (r) => {
          const stun = [1.8, 2.3, 2.8][r - 1];
          const shards = [8, 10, 12][r - 1];
          return `Shatters glacial runes around you, staggering foes within 135px for ${stun.toFixed(1)}s and radiating ${shards} piercing frost shards.`;
        },
        sprite: CLASS_SKILL_SPRITES.aa_frost_nova,
      },
      {
        id: 'aa_kindled_soul',
        specId: 'archon_of_ash',
        name: 'Kindled Soul',
        shortName: 'Kindled',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'aa_spellfire_surge',
        maxRank: 2,
        resource: 'none',
        tagline: 'Restore Mana/HP on kill & rain-proof fire',
        lore: 'Stormclouds cannot extinguish fire born beyond the mortal veil.',
        describeRank: (r) =>
          `Slaying an enemy restores ${r * 10} Mana and ${r * 6} HP. Fire spells ignore rain damage dampening.`,
        sprite: CLASS_SKILL_SPRITES.aa_kindled_soul,
      },
      {
        id: 'aa_arcane_aegis',
        specId: 'archon_of_ash',
        name: 'Arcane Aegis',
        shortName: 'Arcane Aegis',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'aa_frost_nova',
        maxRank: 2,
        resource: 'mana',
        resourceCost: 24,
        baseCooldownSec: 15,
        buffDurationSec: [10, 13],
        tagline: 'Shimmering mana barrier (+Def, +Arcana, +Regen)',
        lore: 'Fold raw starlight around your robes like crystalline mail.',
        describeRank: (r) => {
          const def = r === 1 ? 10 : 17;
          const arc = r === 1 ? 8 : 14;
          const dur = r === 1 ? 10 : 13;
          return `Surrounds you in an arcane ward for ${dur}s: +${def} Defense, +${arc} Arcana, and +35% Mana regeneration.`;
        },
        sprite: CLASS_SKILL_SPRITES.aa_arcane_aegis,
      },
      {
        id: 'aa_cataclysm_of_ash',
        specId: 'archon_of_ash',
        name: 'Cataclysm of Ash',
        shortName: 'Cataclysm',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'aa_runic_efficiency',
        maxRank: 2,
        resource: 'mana',
        resourceCost: 36,
        baseCooldownSec: 22,
        tagline: 'Solar nova + orbiting arcane cinder storm',
        lore: 'Speak the prohibited seventh verse and watch the horizon ignite.',
        describeRank: (r) => {
          const bolts = r === 1 ? 12 : 16;
          const orbs = r === 1 ? 4 : 6;
          return `Erupts with ${bolts} blazing piercing fire bolts in every direction plus ${orbs} orbiting solar cinder spheres, searing all nearby enemies.`;
        },
        sprite: CLASS_SKILL_SPRITES.aa_cataclysm_of_ash,
      },
    ],
  },

  ironclad_bulwark: {
    id: 'ironclad_bulwark',
    baseClass: 'Bastion Sentinel',
    title: 'Ironclad Bulwark',
    role: 'Unbreakable Tank & Riposte Master',
    archetypeTag: 'Shield · Thorns · Parry',
    accentColor: '#7eb2e8',
    glowColor: 'rgba(126, 178, 232, 0.38)',
    bgTint: 'rgba(32, 62, 102, 0.2)',
    summary:
      'Living fortresses who turn aside boss blows with towering steel, punish attackers with jagged thorns, and stagger legions.',
    nodes: [
      {
        id: 'ib_tower_plate',
        specId: 'ironclad_bulwark',
        name: 'Tower Plate',
        shortName: 'Tower Plate',
        kind: 'passive',
        row: 0,
        col: 0,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Defense & +Max Health',
        lore: 'Double-riveted pauldrons hammered thrice over quenched coal.',
        describeRank: (r) =>
          `Grants +${r * 4} Defense and +${r * 22} Max Health.`,
        sprite: CLASS_SKILL_SPRITES.ib_tower_plate,
      },
      {
        id: 'ib_shield_slam',
        specId: 'ironclad_bulwark',
        name: 'Shield Slam',
        shortName: 'Shield Slam',
        kind: 'active',
        row: 0,
        col: 1,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 15,
        baseCooldownSec: 5,
        tagline: 'Bash forward scaling with Defense + stun',
        lore: 'A kite-shield’s boss caves helms faster than any falchion.',
        describeRank: (r) => {
          const defScale = [1.4, 1.9, 2.5][r - 1];
          const stun = [1.4, 1.8, 2.2][r - 1];
          return `Bashes foes in front using your Defense (${defScale.toFixed(1)}× Defense + weapon power), hurling them back and staggering for ${stun.toFixed(1)}s.`;
        },
        sprite: CLASS_SKILL_SPRITES.ib_shield_slam,
      },
      {
        id: 'ib_deflection_mastery',
        specId: 'ironclad_bulwark',
        name: 'Deflection Mastery',
        shortName: 'Deflection',
        kind: 'passive',
        row: 0,
        col: 2,
        reqPointsInTree: 0,
        maxRank: 3,
        resource: 'none',
        tagline: '+Block Mitigation & wider Parry window',
        lore: 'Angle the rim ten degrees upward and let the striker’s own force break him.',
        describeRank: (r) =>
          `Increases block mitigation by +${[8, 15, 22][r - 1]}% and widens your Perfect Parry window by +${(r * 0.08).toFixed(2)}s.`,
        sprite: CLASS_SKILL_SPRITES.ib_deflection_mastery,
      },
      {
        id: 'ib_thorns_of_steel',
        specId: 'ironclad_bulwark',
        name: 'Thorns of Steel',
        shortName: 'Thorns',
        kind: 'passive',
        row: 1,
        col: 0,
        reqPointsInTree: 3,
        prereqId: 'ib_tower_plate',
        maxRank: 3,
        resource: 'none',
        tagline: 'Reflect damage onto melee attackers',
        lore: 'Every blow against serrated armor takes a tithe in blood.',
        describeRank: (r) =>
          `Reflects ${[22, 40, 60][r - 1]}% of incoming melee damage (+Defense bonus) right back onto the attacker.`,
        sprite: CLASS_SKILL_SPRITES.ib_thorns_of_steel,
      },
      {
        id: 'ib_stalwart_bastion',
        specId: 'ironclad_bulwark',
        name: 'Stalwart Bastion',
        shortName: 'Bastion',
        kind: 'passive',
        row: 1,
        col: 1,
        reqPointsInTree: 3,
        maxRank: 3,
        resource: 'none',
        tagline: 'Flat damage reduction & blocking HP regen',
        lore: 'Stand like the gatehouse of Oakhaven—weathering siege without tremor.',
        describeRank: (r) =>
          `Reduces all incoming damage by ${r * 5}% and restores +${r * 1.2} HP/s while holding block.`,
        sprite: CLASS_SKILL_SPRITES.ib_stalwart_bastion,
      },
      {
        id: 'ib_aegis_wall',
        specId: 'ironclad_bulwark',
        name: 'Aegis Wall',
        shortName: 'Aegis Wall',
        kind: 'active',
        row: 1,
        col: 2,
        reqPointsInTree: 3,
        prereqId: 'ib_deflection_mastery',
        maxRank: 3,
        resource: 'stamina',
        resourceCost: 18,
        baseCooldownSec: 14,
        buffDurationSec: [8, 10, 12],
        tagline: 'Fortify stance (+Def, -30% DMG taken, heal)',
        lore: 'Lock elbow to hip, raise the crest, and become immovable iron.',
        describeRank: (r) => {
          const def = [12, 19, 26][r - 1];
          const heal = [18, 30, 44][r - 1];
          const dur = [8, 10, 12][r - 1];
          return `Restores ${heal} HP and fortifies you for ${dur}s with +${def} Defense and -30% incoming damage.`;
        },
        sprite: CLASS_SKILL_SPRITES.ib_aegis_wall,
      },
      {
        id: 'ib_vengeful_riposte',
        specId: 'ironclad_bulwark',
        name: 'Vengeful Riposte',
        shortName: 'Riposte',
        kind: 'passive',
        row: 2,
        col: 0,
        reqPointsInTree: 7,
        prereqId: 'ib_thorns_of_steel',
        maxRank: 2,
        resource: 'none',
        tagline: 'Supercharged Perfect Parry counter + heal',
        lore: 'Turn a foe’s finest strike into his own downfall.',
        describeRank: (r) =>
          `Perfect Parries deal +${r * 55}% counter damage and restore ${r === 1 ? 16 : 30} HP & Stamina.`,
        sprite: CLASS_SKILL_SPRITES.ib_vengeful_riposte,
      },
      {
        id: 'ib_groundbreaker',
        specId: 'ironclad_bulwark',
        name: 'Groundbreaker',
        shortName: 'Quake',
        kind: 'active',
        row: 2,
        col: 2,
        reqPointsInTree: 7,
        prereqId: 'ib_aegis_wall',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 22,
        baseCooldownSec: 10,
        tagline: 'Seismic shockwave crushing & stunning foes',
        lore: 'Crack the flagstones hard enough to rattle bones inside mail.',
        describeRank: (r) => {
          const rad = r === 1 ? 130 : 160;
          const stun = r === 1 ? '2.0s' : '2.8s';
          return `Slams the earth across ${rad}px, dealing Defense-scaled armor-breaking damage, knocking back & staggering all nearby foes for ${stun}.`;
        },
        sprite: CLASS_SKILL_SPRITES.ib_groundbreaker,
      },
      {
        id: 'ib_indomitable_citadel',
        specId: 'ironclad_bulwark',
        name: 'Indomitable Citadel',
        shortName: 'Citadel',
        kind: 'active',
        isCapstone: true,
        row: 3,
        col: 1,
        reqPointsInTree: 11,
        prereqId: 'ib_stalwart_bastion',
        maxRank: 2,
        resource: 'stamina',
        resourceCost: 24,
        baseCooldownSec: 24,
        buffDurationSec: [10, 13],
        tagline: 'Immortal bastion aura, huge heal & shockwave',
        lore: 'When the walls fall, the bulwark becomes the fortress.',
        describeRank: (r) => {
          const def = r === 1 ? 24 : 36;
          const mgt = r === 1 ? 12 : 18;
          const healPct = r === 1 ? 45 : 65;
          const dur = r === 1 ? 10 : 13;
          return `Restores ${healPct}% Max HP, hurls surrounding enemies away, and invokes an immortal aura for ${dur}s granting +${def} Defense, +${mgt} Might, and +35% thorns reflection.`;
        },
        sprite: CLASS_SKILL_SPRITES.ib_indomitable_citadel,
      },
    ],
  },
};

export const ALL_SPECIALIZATION_IDS: SpecializationId[] = [
  'hearth_vanguard',
  'dreadknight_commander',
  'nightblade_assassin',
  'gloomwood_marksman',
  'archon_of_ash',
  'ironclad_bulwark',
];

export const CLASS_SKILL_BY_ID: Record<ClassSkillId, ClassSkillNodeDef> = (() => {
  const map = {} as Record<ClassSkillId, ClassSkillNodeDef>;
  for (const specId of ALL_SPECIALIZATION_IDS) {
    for (const node of CLASS_SKILL_TREES[specId].nodes) {
      map[node.id] = node;
    }
  }
  return map;
})();

const TITLE_TO_SPEC_ID: Record<string, SpecializationId> = {
  'Hearth Vanguard': 'hearth_vanguard',
  'Dreadknight Commander': 'dreadknight_commander',
  'Nightblade Assassin': 'nightblade_assassin',
  'Gloomwood Marksman': 'gloomwood_marksman',
  'Archon of Ash': 'archon_of_ash',
  'Ironclad Bulwark': 'ironclad_bulwark',
};

const BASE_CLASS_TO_SPEC_ID: Record<DetectedClass, SpecializationId> = {
  Traveler: 'hearth_vanguard',
  Bladewarden: 'dreadknight_commander',
  Shadowstalker: 'nightblade_assassin',
  Deadeye: 'gloomwood_marksman',
  Spellweaver: 'archon_of_ash',
  'Bastion Sentinel': 'ironclad_bulwark',
};

export function resolveSpecializationId(
  specializedClass: string | null | undefined
): SpecializationId | null {
  if (!specializedClass) return null;
  if (specializedClass in CLASS_SKILL_TREES) return specializedClass as SpecializationId;
  return TITLE_TO_SPEC_ID[specializedClass] ?? null;
}

export function getSpecIdForBaseClass(baseClass: DetectedClass): SpecializationId {
  return BASE_CLASS_TO_SPEC_ID[baseClass] ?? 'hearth_vanguard';
}

export function getTalentRank(
  character: Pick<CharacterSave, 'classTalents'>,
  skillId: ClassSkillId
): number {
  const def = CLASS_SKILL_BY_ID[skillId];
  if (!def) return 0;
  const raw = character.classTalents?.[skillId] ?? 0;
  return Math.max(0, Math.min(def.maxRank, Math.floor(raw)));
}

export function getSpentTalentPoints(
  character: Pick<CharacterSave, 'classTalents' | 'specializedClass'>,
  specIdOverride?: SpecializationId | null
): number {
  const specId = specIdOverride ?? resolveSpecializationId(character.specializedClass);
  if (!specId || !character.classTalents) return 0;
  let total = 0;
  for (const node of CLASS_SKILL_TREES[specId].nodes) {
    total += getTalentRank(character, node.id);
  }
  return total;
}

export function getAvailableTalentPoints(
  character: Pick<CharacterSave, 'stats' | 'specializedClass' | 'classTalents'>
): number {
  const specId = resolveSpecializationId(character.specializedClass);
  if (!specId) return 0;
  const earned = getTotalEarnedTalentPoints(character.stats.level, true);
  const spent = getSpentTalentPoints(character, specId);
  return Math.max(0, earned - spent);
}

export function sanitizeClassTalents(
  raw: Partial<Record<string, number>> | undefined,
  specializedClass: string | null | undefined
): Partial<Record<ClassSkillId, number>> {
  const specId = resolveSpecializationId(specializedClass);
  if (!specId || !raw) return {};
  const out: Partial<Record<ClassSkillId, number>> = {};
  for (const node of CLASS_SKILL_TREES[specId].nodes) {
    const val = Math.floor(Number(raw[node.id] ?? 0));
    if (val > 0) {
      out[node.id] = Math.min(node.maxRank, val);
    }
  }
  return out;
}

export function getTalentLearnStatus(
  character: Pick<CharacterSave, 'stats' | 'specializedClass' | 'classTalents'>,
  skillId: ClassSkillId
): { ok: boolean; reason?: string; currentRank: number; maxRank: number } {
  const def = CLASS_SKILL_BY_ID[skillId];
  if (!def) return { ok: false, reason: 'Unknown talent', currentRank: 0, maxRank: 1 };
  const currentRank = getTalentRank(character, skillId);
  const playerSpec = resolveSpecializationId(character.specializedClass);
  if (!playerSpec) {
    return {
      ok: false,
      reason:
        character.stats.level < SPECIALIZATION_UNLOCK_LEVEL
          ? `Reach Lv.${SPECIALIZATION_UNLOCK_LEVEL} & specialize first`
          : 'Choose a specialization first',
      currentRank,
      maxRank: def.maxRank,
    };
  }
  if (playerSpec !== def.specId) {
    return {
      ok: false,
      reason: `Requires ${CLASS_SKILL_TREES[def.specId].title} specialization`,
      currentRank,
      maxRank: def.maxRank,
    };
  }
  if (currentRank >= def.maxRank) {
    return { ok: false, reason: 'Mastered (Max Rank)', currentRank, maxRank: def.maxRank };
  }
  const spent = getSpentTalentPoints(character, playerSpec);
  if (spent < def.reqPointsInTree) {
    return {
      ok: false,
      reason: `Requires ${def.reqPointsInTree} pts in tree (${spent}/${def.reqPointsInTree})`,
      currentRank,
      maxRank: def.maxRank,
    };
  }
  if (def.prereqId) {
    const preRank = getTalentRank(character, def.prereqId);
    if (preRank < 1) {
      const preName = CLASS_SKILL_BY_ID[def.prereqId]?.name ?? def.prereqId;
      return {
        ok: false,
        reason: `Requires 1 rank in ${preName}`,
        currentRank,
        maxRank: def.maxRank,
      };
    }
  }
  const avail = getAvailableTalentPoints(character);
  if (avail <= 0) {
    return { ok: false, reason: 'No Talent Points available (level up)', currentRank, maxRank: def.maxRank };
  }
  return { ok: true, currentRank, maxRank: def.maxRank };
}

export function createEmptyTalentBonuses(): ClassTalentBonuses {
  return {
    maxHpFlat: 0,
    maxManaFlat: 0,
    mightFlat: 0,
    agilityFlat: 0,
    arcanaFlat: 0,
    stealthFlat: 0,
    defenseFlat: 0,
    moveSpeedPct: 0,
    carryWeightFlat: 0,
    warmthFlat: 0,
    xpMult: 1,
    hpRegenPerSec: 0,
    blockHpRegenPerSec: 0,
    staminaRegenMult: 1,
    manaRegenMult: 1,
    hungerDrainMult: 1,
    dashCooldownMult: 1,
    meleeDamageMult: 1,
    meleeAttackSpeedMult: 1,
    weaponStaminaCostMult: 1,
    executeBonusMult: 0,
    armorPierceBonus: 0,
    poisonMeleeBonus: 0,
    lifestealPct: 0,
    onKillHeal: 0,
    onKillMana: 0,
    critChance: 0,
    critMultBonus: 0,
    stealthOpeningBonus: 0,
    stealthOpeningStamRefund: 0,
    rangedDamageMult: 1,
    rangedAttackSpeedMult: 1,
    arrowVelocityMult: 1,
    rangedCritChance: 0,
    rangedCritMultBonus: 0,
    arrowPierceChance: 0,
    arrowConserveChance: 0,
    spellDamageMult: 1,
    spellAttackSpeedMult: 1,
    spellManaCostMult: 1,
    spellCritChance: 0,
    ignoreFireRainPenalty: false,
    evasionChance: 0,
    damageTakenMult: 1,
    lowHpDamageTakenMult: 1,
    blockMitigationBonus: 0,
    parryWindowBonusSec: 0,
    parryCounterMult: 1,
    parryRestoreHpStam: 0,
    thornsReflectPct: 0,
    activeBuffs: [],
    forceStealthCloak: false,
  };
}

/**
 * Aggregates every learned passive talent + currently active class buff into
 * deterministic, balanced gameplay modifiers.
 */
export function aggregateClassTalentBonuses(
  character: Pick<CharacterSave, 'specializedClass' | 'classTalents'>,
  buffTimers?: ActiveBuffTimerMap
): ClassTalentBonuses {
  const b = createEmptyTalentBonuses();
  const specId = resolveSpecializationId(character.specializedClass);
  if (!specId) return b;
  const rank = (id: ClassSkillId) => getTalentRank(character, id);

  if (specId === 'hearth_vanguard') {
    const rHardy = rank('hv_hardy_constitution');
    if (rHardy > 0) {
      b.maxHpFlat += rHardy * 18;
      b.hpRegenPerSec += rHardy * 0.6;
    }
    const rPack = rank('hv_trailblazers_pack');
    if (rPack > 0) {
      b.moveSpeedPct += rPack * 0.06;
      b.carryWeightFlat += rPack * 15;
      b.staminaRegenMult += rPack * 0.1;
    }
    const rSeas = rank('hv_seasoned_allrounder');
    if (rSeas > 0) {
      b.mightFlat += rSeas * 2;
      b.agilityFlat += rSeas * 2;
      b.defenseFlat += rSeas * 2;
      b.warmthFlat += rSeas * 6;
    }
    const rRes = rank('hv_hearthfire_resolve');
    if (rRes > 0) {
      b.hungerDrainMult *= 1 - rRes * 0.1;
      b.xpMult += rRes * 0.08;
    }
    const rPoise = rank('hv_unflinching_poise');
    if (rPoise > 0) {
      b.meleeDamageMult += rPoise * 0.1;
      b.rangedDamageMult += rPoise * 0.1;
      b.lowHpDamageTakenMult *= rPoise === 1 ? 0.88 : 0.78;
    }
  } else if (specId === 'dreadknight_commander') {
    const rCruel = rank('dk_cruel_edge');
    if (rCruel > 0) {
      b.meleeDamageMult += rCruel * 0.08;
      b.mightFlat += rCruel * 2;
    }
    const rGrip = rank('dk_iron_grip');
    if (rGrip > 0) {
      b.meleeAttackSpeedMult += rGrip * 0.08;
      b.weaponStaminaCostMult *= 1 - [0.1, 0.18, 0.26][rGrip - 1];
    }
    const rExec = rank('dk_executioners_decree');
    if (rExec > 0) {
      b.executeBonusMult += [0.16, 0.3, 0.45][rExec - 1];
    }
    const rBlood = rank('dk_bloodthirst');
    if (rBlood > 0) {
      b.lifestealPct += [0.04, 0.07, 0.1][rBlood - 1];
      b.onKillHeal += [8, 14, 22][rBlood - 1];
    }
    const rJug = rank('dk_juggernaut_plate');
    if (rJug > 0) {
      b.maxHpFlat += rJug * 26;
      b.defenseFlat += rJug * 4;
      b.armorPierceBonus += rJug * 0.1;
    }
  } else if (specId === 'nightblade_assassin') {
    const rLeth = rank('nb_lethality');
    if (rLeth > 0) {
      b.critChance += rLeth * 0.06;
      b.critMultBonus += rLeth * 0.2;
    }
    const rFoot = rank('nb_silent_footwork');
    if (rFoot > 0) {
      b.stealthFlat += rFoot * 3;
      b.moveSpeedPct += rFoot * 0.06;
      b.dashCooldownMult *= 1 - rFoot * 0.1;
    }
    const rVip = rank('nb_vipers_coating');
    if (rVip > 0) {
      b.poisonMeleeBonus += [0.1, 0.19, 0.28][rVip - 1];
    }
    const rFleet = rank('nb_fleet_reflexes');
    if (rFleet > 0) {
      b.agilityFlat += rFleet * 2;
      b.meleeAttackSpeedMult += [0.09, 0.17, 0.25][rFleet - 1];
      b.rangedAttackSpeedMult += [0.06, 0.12, 0.18][rFleet - 1];
      b.evasionChance += rFleet * 0.06;
    }
    const rAmb = rank('nb_master_of_ambush');
    if (rAmb > 0) {
      b.stealthOpeningBonus += rAmb === 1 ? 0.25 : 0.45;
      b.stealthOpeningStamRefund += rAmb === 1 ? 12 : 22;
    }
  } else if (specId === 'gloomwood_marksman') {
    const rHawk = rank('gm_hawk_eye');
    if (rHawk > 0) {
      b.rangedDamageMult += rHawk * 0.09;
      b.agilityFlat += rHawk * 2;
    }
    const rQuick = rank('gm_quickdraw');
    if (rQuick > 0) {
      b.rangedAttackSpeedMult += rQuick * 0.1;
      b.arrowVelocityMult += rQuick * 0.12;
    }
    const rBod = rank('gm_bodkin_tips');
    if (rBod > 0) {
      b.rangedCritChance += rBod * 0.07;
      b.arrowPierceChance += [0.35, 0.68, 1.0][rBod - 1];
    }
    const rThrift = rank('gm_fletchers_thrift');
    if (rThrift > 0) {
      b.arrowConserveChance += [0.18, 0.34, 0.5][rThrift - 1];
      b.stealthFlat += rThrift * 2;
    }
    const rFocus = rank('gm_predators_focus');
    if (rFocus > 0) {
      b.rangedCritMultBonus += rFocus * 0.35;
      b.agilityFlat += rFocus * 4;
    }
  } else if (specId === 'archon_of_ash') {
    const rCond = rank('aa_ashen_conduit');
    if (rCond > 0) {
      b.spellDamageMult += rCond * 0.09;
      b.arcanaFlat += rCond * 3;
    }
    const rFlow = rank('aa_astral_flow');
    if (rFlow > 0) {
      b.maxManaFlat += rFlow * 20;
      b.manaRegenMult += rFlow * 0.18;
    }
    const rSurge = rank('aa_spellfire_surge');
    if (rSurge > 0) {
      b.spellCritChance += rSurge * 0.07;
      b.spellAttackSpeedMult += [0.1, 0.18, 0.26][rSurge - 1];
    }
    const rEff = rank('aa_runic_efficiency');
    if (rEff > 0) {
      b.spellManaCostMult *= 1 - [0.1, 0.18, 0.26][rEff - 1];
    }
    const rKind = rank('aa_kindled_soul');
    if (rKind > 0) {
      b.onKillMana += rKind * 10;
      b.onKillHeal += rKind * 6;
      b.ignoreFireRainPenalty = true;
    }
  } else if (specId === 'ironclad_bulwark') {
    const rPlate = rank('ib_tower_plate');
    if (rPlate > 0) {
      b.defenseFlat += rPlate * 4;
      b.maxHpFlat += rPlate * 22;
    }
    const rDefl = rank('ib_deflection_mastery');
    if (rDefl > 0) {
      b.blockMitigationBonus += [0.08, 0.15, 0.22][rDefl - 1];
      b.parryWindowBonusSec += rDefl * 0.08;
    }
    const rThorn = rank('ib_thorns_of_steel');
    if (rThorn > 0) {
      b.thornsReflectPct += [0.22, 0.4, 0.6][rThorn - 1];
    }
    const rStal = rank('ib_stalwart_bastion');
    if (rStal > 0) {
      b.damageTakenMult *= 1 - rStal * 0.05;
      b.blockHpRegenPerSec += rStal * 1.2;
    }
    const rRip = rank('ib_vengeful_riposte');
    if (rRip > 0) {
      b.parryCounterMult += rRip * 0.55;
      b.parryRestoreHpStam += rRip === 1 ? 16 : 30;
    }
  }

  // Apply timed active class buffs
  if (buffTimers) {
    const rally = buffTimers.hv_wardens_rally;
    if (rally && rally.remaining > 0) {
      const stat = [5, 8, 12][Math.max(0, Math.min(2, rally.rank - 1))];
      b.mightFlat += stat;
      b.defenseFlat += stat;
      b.activeBuffs.push({
        skillId: 'hv_wardens_rally',
        label: `Rally (+${stat} Mgt/Def)`,
        color: '#e8bc5e',
        remainingSec: rally.remaining,
        durationSec: rally.duration,
      });
    }
    const beacon = buffTimers.hv_beacon_of_hearth;
    if (beacon && beacon.remaining > 0) {
      const stat = beacon.rank >= 2 ? 13 : 8;
      b.mightFlat += stat;
      b.agilityFlat += stat;
      b.arcanaFlat += stat;
      b.defenseFlat += stat;
      b.stealthFlat += stat;
      b.activeBuffs.push({
        skillId: 'hv_beacon_of_hearth',
        label: `Beacon (+${stat} All)`,
        color: '#ffe066',
        remainingSec: beacon.remaining,
        durationSec: beacon.duration,
      });
    }
    const warcry = buffTimers.dk_dread_warcry;
    if (warcry && warcry.remaining > 0) {
      const mgt = warcry.rank >= 2 ? 15 : 9;
      b.mightFlat += mgt;
      b.critMultBonus += warcry.rank >= 2 ? 0.25 : 0.15;
      b.activeBuffs.push({
        skillId: 'dk_dread_warcry',
        label: `Warcry (+${mgt} Mgt)`,
        color: '#e0574d',
        remainingSec: warcry.remaining,
        durationSec: warcry.duration,
      });
    }
    const smoke = buffTimers.nb_smoke_veil;
    if (smoke && smoke.remaining > 0) {
      const stl = [12, 18, 24][Math.max(0, Math.min(2, smoke.rank - 1))];
      b.stealthFlat += stl;
      b.moveSpeedPct += 0.24;
      b.forceStealthCloak = true;
      b.activeBuffs.push({
        skillId: 'nb_smoke_veil',
        label: `Smoke Veil (+${stl} Stl)`,
        color: '#b574f2',
        remainingSec: smoke.remaining,
        durationSec: smoke.duration,
      });
    }
    const shadowstep = buffTimers.nb_shadowstep_dance;
    if (shadowstep && shadowstep.remaining > 0) {
      b.stealthFlat += 14;
      b.moveSpeedPct += 0.18;
      b.forceStealthCloak = true;
      b.activeBuffs.push({
        skillId: 'nb_shadowstep_dance',
        label: 'Shadow Cloak',
        color: '#d09bf5',
        remainingSec: shadowstep.remaining,
        durationSec: shadowstep.duration,
      });
    }
    const vault = buffTimers.gm_disengage_vault;
    if (vault && vault.remaining > 0) {
      b.moveSpeedPct += 0.2;
      b.activeBuffs.push({
        skillId: 'gm_disengage_vault',
        label: 'Vault (+20% Spd)',
        color: '#5ec97e',
        remainingSec: vault.remaining,
        durationSec: vault.duration,
      });
    }
    const aegisArc = buffTimers.aa_arcane_aegis;
    if (aegisArc && aegisArc.remaining > 0) {
      const def = aegisArc.rank >= 2 ? 17 : 10;
      const arc = aegisArc.rank >= 2 ? 14 : 8;
      b.defenseFlat += def;
      b.arcanaFlat += arc;
      b.manaRegenMult += 0.35;
      b.activeBuffs.push({
        skillId: 'aa_arcane_aegis',
        label: `Aegis (+${def} Def/+${arc} Arc)`,
        color: '#5ec2f2',
        remainingSec: aegisArc.remaining,
        durationSec: aegisArc.duration,
      });
    }
    const aegisWall = buffTimers.ib_aegis_wall;
    if (aegisWall && aegisWall.remaining > 0) {
      const def = [12, 19, 26][Math.max(0, Math.min(2, aegisWall.rank - 1))];
      b.defenseFlat += def;
      b.damageTakenMult *= 0.7;
      b.activeBuffs.push({
        skillId: 'ib_aegis_wall',
        label: `Aegis Wall (+${def} Def)`,
        color: '#7eb2e8',
        remainingSec: aegisWall.remaining,
        durationSec: aegisWall.duration,
      });
    }
    const citadel = buffTimers.ib_indomitable_citadel;
    if (citadel && citadel.remaining > 0) {
      const def = citadel.rank >= 2 ? 36 : 24;
      const mgt = citadel.rank >= 2 ? 18 : 12;
      b.defenseFlat += def;
      b.mightFlat += mgt;
      b.thornsReflectPct += 0.35;
      b.damageTakenMult *= 0.75;
      b.activeBuffs.push({
        skillId: 'ib_indomitable_citadel',
        label: `Citadel (+${def} Def)`,
        color: '#ffe066',
        remainingSec: citadel.remaining,
        durationSec: citadel.duration,
      });
    }
  }

  return b;
}

/** Human-readable summary lines for the currently invested passive tree bonuses. */
export function summarizePassiveBonuses(b: ClassTalentBonuses): string[] {
  const lines: string[] = [];
  if (b.maxHpFlat > 0) lines.push(`+${b.maxHpFlat} Max HP`);
  if (b.maxManaFlat > 0) lines.push(`+${b.maxManaFlat} Max Mana`);
  if (b.mightFlat > 0) lines.push(`+${b.mightFlat} Might`);
  if (b.agilityFlat > 0) lines.push(`+${b.agilityFlat} Agility`);
  if (b.arcanaFlat > 0) lines.push(`+${b.arcanaFlat} Arcana`);
  if (b.stealthFlat > 0) lines.push(`+${b.stealthFlat} Stealth`);
  if (b.defenseFlat > 0) lines.push(`+${b.defenseFlat} Defense`);
  if (b.meleeDamageMult > 1) lines.push(`+${Math.round((b.meleeDamageMult - 1) * 100)}% Melee DMG`);
  if (b.meleeAttackSpeedMult > 1) lines.push(`+${Math.round((b.meleeAttackSpeedMult - 1) * 100)}% Melee Speed`);
  if (b.rangedDamageMult > 1) lines.push(`+${Math.round((b.rangedDamageMult - 1) * 100)}% Ranged DMG`);
  if (b.rangedAttackSpeedMult > 1) lines.push(`+${Math.round((b.rangedAttackSpeedMult - 1) * 100)}% Draw Speed`);
  if (b.spellDamageMult > 1) lines.push(`+${Math.round((b.spellDamageMult - 1) * 100)}% Spell DMG`);
  if (b.spellAttackSpeedMult > 1) lines.push(`+${Math.round((b.spellAttackSpeedMult - 1) * 100)}% Cast Speed`);
  if (b.spellManaCostMult < 1) lines.push(`-${Math.round((1 - b.spellManaCostMult) * 100)}% Mana Cost`);
  if (b.weaponStaminaCostMult < 1) lines.push(`-${Math.round((1 - b.weaponStaminaCostMult) * 100)}% Weapon Stm`);
  if (b.critChance > 0) lines.push(`+${Math.round(b.critChance * 100)}% Crit Chance`);
  if (b.rangedCritChance > 0) lines.push(`+${Math.round(b.rangedCritChance * 100)}% Ranged Crit`);
  if (b.spellCritChance > 0) lines.push(`+${Math.round(b.spellCritChance * 100)}% Spell Crit`);
  if (b.critMultBonus > 0) lines.push(`+${b.critMultBonus.toFixed(1)}× Crit Mult`);
  if (b.rangedCritMultBonus > 0) lines.push(`+${b.rangedCritMultBonus.toFixed(2)}× Bow Crit`);
  if (b.executeBonusMult > 0) lines.push(`+${Math.round(b.executeBonusMult * 100)}% Execute DMG`);
  if (b.poisonMeleeBonus > 0) lines.push(`+${Math.round(b.poisonMeleeBonus * 100)}% Venom DMG`);
  if (b.stealthOpeningBonus > 0) lines.push(`+${Math.round(b.stealthOpeningBonus * 100)}% Stealth Opener`);
  if (b.lifestealPct > 0) lines.push(`${Math.round(b.lifestealPct * 100)}% Melee Lifesteal`);
  if (b.onKillHeal > 0) lines.push(`+${b.onKillHeal} HP on Kill`);
  if (b.onKillMana > 0) lines.push(`+${b.onKillMana} Mana on Kill`);
  if (b.arrowPierceChance > 0) lines.push(`${Math.round(b.arrowPierceChance * 100)}% Arrow Pierce`);
  if (b.arrowConserveChance > 0) lines.push(`${Math.round(b.arrowConserveChance * 100)}% Ammo Save`);
  if (b.evasionChance > 0) lines.push(`${Math.round(b.evasionChance * 100)}% Evasion`);
  if (b.damageTakenMult < 1) lines.push(`-${Math.round((1 - b.damageTakenMult) * 100)}% DMG Taken`);
  if (b.lowHpDamageTakenMult < 1) lines.push(`-${Math.round((1 - b.lowHpDamageTakenMult) * 100)}% Low-HP DMG`);
  if (b.blockMitigationBonus > 0) lines.push(`+${Math.round(b.blockMitigationBonus * 100)}% Block Mit`);
  if (b.parryWindowBonusSec > 0) lines.push(`+${b.parryWindowBonusSec.toFixed(2)}s Parry Window`);
  if (b.parryCounterMult > 1) lines.push(`+${Math.round((b.parryCounterMult - 1) * 100)}% Parry Counter`);
  if (b.thornsReflectPct > 0) lines.push(`${Math.round(b.thornsReflectPct * 100)}% Thorns Reflect`);
  if (b.moveSpeedPct > 0) lines.push(`+${Math.round(b.moveSpeedPct * 100)}% Move Speed`);
  if (b.carryWeightFlat > 0) lines.push(`+${b.carryWeightFlat} lbs Carry`);
  if (b.warmthFlat > 0) lines.push(`+${b.warmthFlat} Cold Resist`);
  if (b.hpRegenPerSec > 0) lines.push(`+${b.hpRegenPerSec.toFixed(1)} HP/s`);
  if (b.blockHpRegenPerSec > 0) lines.push(`+${b.blockHpRegenPerSec.toFixed(1)} Block HP/s`);
  if (b.staminaRegenMult > 1) lines.push(`+${Math.round((b.staminaRegenMult - 1) * 100)}% Stm Regen`);
  if (b.manaRegenMult > 1) lines.push(`+${Math.round((b.manaRegenMult - 1) * 100)}% Mana Regen`);
  if (b.xpMult > 1) lines.push(`+${Math.round((b.xpMult - 1) * 100)}% XP Gain`);
  if (b.hungerDrainMult < 1) lines.push(`-${Math.round((1 - b.hungerDrainMult) * 100)}% Hunger Drain`);
  if (b.ignoreFireRainPenalty) lines.push('Rain-Proof Fire');
  return lines;
}

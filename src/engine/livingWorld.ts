import {
  Colonist,
  ColonistStance,
  RegionId,
  SeasonId,
  SurvivalBuffId,
  SurvivalBuffState,
  WeatherType,
  WorldEventKind,
  WorldNPC,
} from '../types/game';

export interface SurvivalBuffDef {
  id: SurvivalBuffId;
  label: string;
  shortLabel: string;
  summary: string;
  defaultDurationSec: number;
  xpMultBonus: number;
  regenMultBonus: number;
  hungerDrainMult: number;
  coldResistBonus: number;
  maxHpBonus: number;
  mightBonus: number;
  arcanaBonus: number;
  agilityBonus: number;
  defenseBonus: number;
  speedBonus: number;
  weaponDamageMultBonus: number;
  critChanceBonus: number;
  damageTakenMult: number;
  spellManaCostMult: number;
  hpRegenPerSec: number;
}

export const SURVIVAL_BUFF_DEFS: Record<SurvivalBuffId, SurvivalBuffDef> = {
  well_rested: {
    id: 'well_rested',
    label: 'Well Rested',
    shortLabel: 'Rested',
    summary: '+18% XP, +16% Stamina & Mana Regen, +15 Max HP, -15% Hunger Drain',
    defaultDurationSec: 240,
    xpMultBonus: 0.18,
    regenMultBonus: 0.16,
    hungerDrainMult: 0.85,
    coldResistBonus: 4,
    maxHpBonus: 15,
    mightBonus: 0,
    arcanaBonus: 0,
    agilityBonus: 0,
    defenseBonus: 0,
    speedBonus: 0,
    weaponDamageMultBonus: 0,
    critChanceBonus: 0,
    damageTakenMult: 1,
    spellManaCostMult: 1,
    hpRegenPerSec: 0,
  },
  hearth_warmth: {
    id: 'hearth_warmth',
    label: 'Hearth Warmth',
    shortLabel: 'Hearthfire',
    summary: '+18 Cold Resist, +15% Stamina & Mana Regen, steady warmth recovery',
    defaultDurationSec: 150,
    xpMultBonus: 0,
    regenMultBonus: 0.15,
    hungerDrainMult: 1.0,
    coldResistBonus: 18,
    maxHpBonus: 0,
    mightBonus: 0,
    arcanaBonus: 0,
    agilityBonus: 0,
    defenseBonus: 0,
    speedBonus: 0,
    weaponDamageMultBonus: 0,
    critChanceBonus: 0,
    damageTakenMult: 1,
    spellManaCostMult: 1,
    hpRegenPerSec: 0.75,
  },
  tavern_revelry: {
    id: 'tavern_revelry',
    label: 'Tavern Revelry',
    shortLabel: 'Revelry',
    summary: '+3 Might, +2 Arcana, +15% XP, +12% Regen from hearth song & ale',
    defaultDurationSec: 180,
    xpMultBonus: 0.15,
    regenMultBonus: 0.12,
    hungerDrainMult: 0.92,
    coldResistBonus: 6,
    maxHpBonus: 0,
    mightBonus: 3,
    arcanaBonus: 2,
    agilityBonus: 0,
    defenseBonus: 0,
    speedBonus: 0,
    weaponDamageMultBonus: 0,
    critChanceBonus: 0,
    damageTakenMult: 1,
    spellManaCostMult: 1,
    hpRegenPerSec: 0,
  },
  honed_edge: {
    id: 'honed_edge',
    label: 'Honed Edge',
    shortLabel: 'Honed',
    summary: '+18% Weapon Damage, +6% Crit Chance from tempered edge or blade oil',
    defaultDurationSec: 180,
    xpMultBonus: 0,
    regenMultBonus: 0,
    hungerDrainMult: 1,
    coldResistBonus: 0,
    maxHpBonus: 0,
    mightBonus: 2,
    arcanaBonus: 0,
    agilityBonus: 0,
    defenseBonus: 0,
    speedBonus: 0,
    weaponDamageMultBonus: 0.18,
    critChanceBonus: 0.06,
    damageTakenMult: 1,
    spellManaCostMult: 1,
    hpRegenPerSec: 0,
  },
  ironbark_ward: {
    id: 'ironbark_ward',
    label: 'Ironbark Ward',
    shortLabel: 'Ward',
    summary: '+10 Defense, +15 Max HP, -12% Incoming Damage',
    defaultDurationSec: 180,
    xpMultBonus: 0,
    regenMultBonus: 0,
    hungerDrainMult: 1,
    coldResistBonus: 6,
    maxHpBonus: 15,
    mightBonus: 0,
    arcanaBonus: 0,
    agilityBonus: 0,
    defenseBonus: 10,
    speedBonus: 0,
    weaponDamageMultBonus: 0,
    critChanceBonus: 0,
    damageTakenMult: 0.88,
    spellManaCostMult: 1,
    hpRegenPerSec: 0,
  },
  arcane_surge: {
    id: 'arcane_surge',
    label: 'Arcane Clarity',
    shortLabel: 'Clarity',
    summary: '+6 Arcana, +25% Mana & Stamina Regen, -15% Spell Mana Cost',
    defaultDurationSec: 180,
    xpMultBonus: 0.05,
    regenMultBonus: 0.25,
    hungerDrainMult: 1,
    coldResistBonus: 0,
    maxHpBonus: 0,
    mightBonus: 0,
    arcanaBonus: 6,
    agilityBonus: 0,
    defenseBonus: 0,
    speedBonus: 0,
    weaponDamageMultBonus: 0,
    critChanceBonus: 0.04,
    damageTakenMult: 1,
    spellManaCostMult: 0.85,
    hpRegenPerSec: 0,
  },
  hunters_focus: {
    id: 'hunters_focus',
    label: "Ranger's Stride",
    shortLabel: 'Stride',
    summary: '+3 Agility, +14 Move Speed, +18% Stamina Regen, +6 Cold Resist',
    defaultDurationSec: 180,
    xpMultBonus: 0,
    regenMultBonus: 0.18,
    hungerDrainMult: 0.94,
    coldResistBonus: 6,
    maxHpBonus: 0,
    mightBonus: 0,
    arcanaBonus: 0,
    agilityBonus: 3,
    defenseBonus: 0,
    speedBonus: 14,
    weaponDamageMultBonus: 0.05,
    critChanceBonus: 0.03,
    damageTakenMult: 1,
    spellManaCostMult: 1,
    hpRegenPerSec: 0,
  },
};

export interface AggregatedSurvivalBuffBonuses {
  xpMult: number;
  regenMult: number;
  hungerDrainMult: number;
  coldResistBonus: number;
  maxHpBonus: number;
  mightBonus: number;
  arcanaBonus: number;
  agilityBonus: number;
  defenseBonus: number;
  speedBonus: number;
  weaponDamageMult: number;
  critChanceBonus: number;
  damageTakenMult: number;
  spellManaCostMult: number;
  hpRegenPerSec: number;
}

export const TAVERN_BUFF_ITEMS = new Set([
  'tavern_ale',
  'honey_mead',
  'berry_cider',
  'table_ale',
  'roast_venison',
  'smoked_boar_ham',
  'smoked_pork_ham',
  'honey_cake',
  'grain_pottage',
  'spiced_berry_wine',
  'suncrest_roast',
  'fae_nectar_mead',
  'ember_spiced_ale',
]);

export const TACTICAL_BUFF_ITEM_EFFECTS: Record<string, SurvivalBuffId[]> = {
  blade_whetstone: ['honed_edge'],
  ember_blade_oil: ['honed_edge', 'hearth_warmth'],
  ironbark_draught: ['ironbark_ward'],
  starlight_philter: ['arcane_surge'],
  hunters_cordial: ['hunters_focus'],
};

export function grantSurvivalBuff(
  buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>>,
  id: SurvivalBuffId,
  durationOverride?: number
): SurvivalBuffState {
  const def = SURVIVAL_BUFF_DEFS[id];
  const durationSec = Math.max(15, durationOverride ?? def.defaultDurationSec);
  const existing = buffs[id];
  const remainingSec = existing ? Math.max(existing.remainingSec, durationSec) : durationSec;
  const next: SurvivalBuffState = {
    id,
    label: def.label,
    summary: def.summary,
    remainingSec,
    durationSec: Math.max(durationSec, existing?.durationSec ?? durationSec),
  };
  buffs[id] = next;
  return next;
}

export function tickSurvivalBuffs(
  buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>>,
  dt: number
): boolean {
  let changed = false;
  for (const id of Object.keys(buffs) as SurvivalBuffId[]) {
    const cur = buffs[id];
    if (!cur) continue;
    cur.remainingSec = Math.max(0, cur.remainingSec - dt);
    if (cur.remainingSec <= 0) {
      delete buffs[id];
      changed = true;
    }
  }
  return changed;
}

export function getActiveSurvivalBuffList(
  buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>>
): SurvivalBuffState[] {
  const order: SurvivalBuffId[] = [
    'well_rested',
    'tavern_revelry',
    'hearth_warmth',
    'honed_edge',
    'ironbark_ward',
    'arcane_surge',
    'hunters_focus',
  ];
  const list: SurvivalBuffState[] = [];
  for (const id of order) {
    const entry = buffs[id];
    if (entry && entry.remainingSec > 0) {
      list.push({ ...entry });
    }
  }
  return list;
}

export function aggregateSurvivalBuffBonuses(
  buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>>
): AggregatedSurvivalBuffBonuses {
  let xpMult = 1;
  let regenMult = 1;
  let hungerDrainMult = 1;
  let coldResistBonus = 0;
  let maxHpBonus = 0;
  let mightBonus = 0;
  let arcanaBonus = 0;
  let agilityBonus = 0;
  let defenseBonus = 0;
  let speedBonus = 0;
  let weaponDamageMult = 1;
  let critChanceBonus = 0;
  let damageTakenMult = 1;
  let spellManaCostMult = 1;
  let hpRegenPerSec = 0;

  for (const id of Object.keys(buffs) as SurvivalBuffId[]) {
    const state = buffs[id];
    if (!state || state.remainingSec <= 0) continue;
    const def = SURVIVAL_BUFF_DEFS[id];
    xpMult += def.xpMultBonus;
    regenMult += def.regenMultBonus;
    hungerDrainMult *= def.hungerDrainMult;
    coldResistBonus += def.coldResistBonus;
    maxHpBonus += def.maxHpBonus;
    mightBonus += def.mightBonus;
    arcanaBonus += def.arcanaBonus;
    agilityBonus += def.agilityBonus;
    defenseBonus += def.defenseBonus;
    speedBonus += def.speedBonus;
    weaponDamageMult += def.weaponDamageMultBonus;
    critChanceBonus += def.critChanceBonus;
    damageTakenMult *= def.damageTakenMult;
    spellManaCostMult *= def.spellManaCostMult;
    hpRegenPerSec += def.hpRegenPerSec;
  }

  return {
    xpMult: Number(xpMult.toFixed(2)),
    regenMult: Number(regenMult.toFixed(2)),
    hungerDrainMult: Number(hungerDrainMult.toFixed(2)),
    coldResistBonus,
    maxHpBonus,
    mightBonus,
    arcanaBonus,
    agilityBonus,
    defenseBonus,
    speedBonus,
    weaponDamageMult: Number(weaponDamageMult.toFixed(2)),
    critChanceBonus: Number(critChanceBonus.toFixed(3)),
    damageTakenMult: Number(damageTakenMult.toFixed(3)),
    spellManaCostMult: Number(spellManaCostMult.toFixed(3)),
    hpRegenPerSec,
  };
}

export function getColonistStance(col: Pick<Colonist, 'stance'>): ColonistStance {
  return col.stance ?? 'patrol_hearth';
}

export function computeCompanionFollowSlot(
  heroX: number,
  heroY: number,
  heroFacing: number,
  followerIndex: number,
  totalFollowers: number
): { x: number; y: number } {
  const count = Math.max(1, totalFollowers);
  const backSign = heroFacing >= 0 ? -1 : 1;
  const baseAngle = heroFacing >= 0 ? Math.PI : 0;
  const spread = count === 1 ? 0 : (followerIndex / (count - 1) - 0.5) * 1.45;
  const radius = 38 + Math.floor(followerIndex / 3) * 20;
  const angle = baseAngle + spread;
  return {
    x: heroX + Math.cos(angle) * radius + backSign * 6,
    y: heroY + Math.sin(angle) * radius,
  };
}

export function tickColonistFieldRecovery(
  col: Colonist,
  opts: { nearHeat: boolean; sheltered: boolean; inCombat: boolean; dt: number }
): void {
  const { nearHeat, sheltered, inCombat, dt } = opts;
  if (!inCombat && col.hp < col.maxHp) {
    const canNaturalHeal = nearHeat || (sheltered && col.hunger >= 45) || col.hunger >= 65;
    if (canNaturalHeal) {
      const rate = nearHeat ? 3.4 : sheltered ? 2.1 : 0.9;
      col.hp = Math.min(col.maxHp, col.hp + rate * dt);
    }
  }
  if (nearHeat && col.warmth >= 55 && col.hunger >= 45) {
    col.morale = Math.min(100, col.morale + 1.4 * dt);
  } else if (col.warmth < 15 || col.hunger < 15) {
    col.morale = Math.max(10, col.morale - 1.8 * dt);
  }
}

export function tendColonistWithSupplies(
  col: Colonist,
  supply: { hpGain: number; hungerGain: number; warmthGain: number; moraleGain: number }
): { hpAfter: number; hungerAfter: number; warmthAfter: number; moraleAfter: number } {
  col.hp = Math.min(col.maxHp, col.hp + supply.hpGain);
  col.hunger = Math.min(100, col.hunger + supply.hungerGain);
  col.warmth = Math.min(100, col.warmth + supply.warmthGain);
  col.morale = Math.min(100, col.morale + supply.moraleGain);
  return {
    hpAfter: Math.round(col.hp),
    hungerAfter: Math.round(col.hunger),
    warmthAfter: Math.round(col.warmth),
    moraleAfter: Math.round(col.morale),
  };
}

export interface AmbientNpcRemarkContext {
  npc: Pick<WorldNPC, 'occupation' | 'schedulePhase' | 'factionId' | 'townName' | 'isElder'>;
  weather: WeatherType;
  phase: 'Day' | 'Dusk' | 'Night' | 'Dawn';
  season: SeasonId;
  activeEventKind?: WorldEventKind | null;
  karma?: number;
  threefoldEnding?: string | null;
  roll?: number;
}

export function selectAmbientNpcRemark(ctx: AmbientNpcRemarkContext): string {
  const r = ctx.roll ?? Math.random();
  if (ctx.weather === 'blood_moon') {
    const lines = [
      'Bar the shutters—crimson mist walks tonight!',
      'Keep to the lantern ring till dawn breaks.',
      'Even the ravens refuse the Blood Moon sky.',
    ];
    return lines[Math.floor(r * lines.length) % lines.length];
  }
  if (ctx.weather === 'frost_gale') {
    const lines = [
      'Keep your cloak tight; this gale bites to the bone.',
      'More kindling for the braziers—frost creeps fast!',
      'Hot pottage waits inside by the tavern hearth.',
    ];
    return lines[Math.floor(r * lines.length) % lines.length];
  }
  if (ctx.activeEventKind === 'harvest_festival') {
    return 'Raise a tankard—the Harvest Festival brings good tidings!';
  }
  if (ctx.activeEventKind === 'merchant_distress') {
    return 'A caravan was ambushed on the high road—pray someone aids them!';
  }
  if (ctx.npc.schedulePhase === 'tavern' || ctx.npc.occupation === 'tavernkeeper' || ctx.npc.occupation === 'brewer') {
    const lines = [
      'Fresh honey mead and warm benches by the fire!',
      'Toast to sturdy shields and safe roads ahead.',
      'Song and stew mend what frost steals away.',
    ];
    return lines[Math.floor(r * lines.length) % lines.length];
  }
  if ((ctx.karma ?? 0) >= 60) {
    return 'Good fortune follows your banner, friend.';
  }
  if ((ctx.karma ?? 0) <= -50) {
    return 'Step carefully—word of your ruthlessness travels fast.';
  }
  if (ctx.threefoldEnding) {
    return 'The frontier breathes steadier since the First Flame turned.';
  }
  if (ctx.phase === 'Dawn') {
    return 'Fresh bread from the ovens—another dawn earned.';
  }
  if (ctx.phase === 'Dusk') {
    return 'Lanterns lit along the square before dark.';
  }
  const seasonPool: Record<SeasonId, string[]> = {
    spring: ['Thaw water swells the brook—good soil for sowing.', 'Blossoms along the palisade at last!'],
    summer: ['Long sunlit roads make for brisk trade.', 'Caravans are rolling steady under warm skies.'],
    autumn: ['Smoke-cure the harvest before the frost sets in.', 'Amber leaves herald brisk nights ahead.'],
    winter: ['Keep the forge coals banked against the deep freeze.', 'Furs and hearthfire keep the winter wolves at bay.'],
  };
  const pool = seasonPool[ctx.season] ?? seasonPool.spring;
  return pool[Math.floor(r * pool.length) % pool.length];
}

export interface RoadsideEncounter {
  id: 'injured_courier' | 'wandering_bard' | 'peddler_tea' | 'stray_cache';
  title: string;
  chronicleText: string;
  floatingText: string;
  goldDelta: number;
  xpDelta: number;
  karmaDelta: number;
  grantBuff?: SurvivalBuffId;
  rewardItemId?: string;
  rewardItemCount?: number;
}

export function rollRoadsideEncounter(
  regionId: RegionId,
  phase: 'Day' | 'Dusk' | 'Night' | 'Dawn',
  weather: WeatherType,
  roll = Math.random()
): RoadsideEncounter {
  if (weather === 'frost_gale' || phase === 'Dusk') {
    if (roll < 0.5) {
      return {
        id: 'peddler_tea',
        title: 'Roadside Kettle',
        chronicleText: 'Shared dried pine-needles and spice with a frosted caravan tinker along the road.',
        floatingText: 'Roadside Spice & Coin',
        goldDelta: 450,
        xpDelta: 22,
        karmaDelta: 3,
        grantBuff: 'hearth_warmth',
        rewardItemId: 'berries',
        rewardItemCount: 2,
      };
    }
  }
  if (roll < 0.34) {
    return {
      id: 'injured_courier',
      title: 'Stranded Guild Courier',
      chronicleText: `Splinted a sprained ankle for a courier riding out of ${regionId.replace('_', ' ')} (+Karma, +Coin).`,
      floatingText: 'Aided Road Courier! +XP',
      goldDelta: 650,
      xpDelta: 32,
      karmaDelta: 6,
    };
  }
  if (roll < 0.68) {
    return {
      id: 'wandering_bard',
      title: 'Wandering Lute-Singer',
      chronicleText: 'Crossed paths with a traveling bard singing old Isekai ballads by a milestone.',
      floatingText: 'Bard Ballad · Inspired!',
      goldDelta: 0,
      xpDelta: 28,
      karmaDelta: 2,
      grantBuff: 'tavern_revelry',
    };
  }
  return {
    id: 'stray_cache',
    title: 'Milepost Supply Satchel',
    chronicleText: 'Found a forgotten watch-cache tucked beside a mossy frontier milestone.',
    floatingText: 'Road Cache Found!',
    goldDelta: 380,
    xpDelta: 18,
    karmaDelta: 0,
    rewardItemId: 'bread',
    rewardItemCount: 1,
  };
}

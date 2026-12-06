import {
  ArmorClassTier,
  ArmorDef,
  ArmorSlot,
  CraftQuality,
  ForgedComponentEntry,
  PixelGrid16,
  ShieldDef,
  WeaponDef,
  WeaponKind,
  WeaponMaterial,
} from '../types/game';

export type MaterialTag =
  | 'metal'
  | 'heavy_metal'
  | 'trim_metal'
  | 'leather'
  | 'strap'
  | 'cloth'
  | 'padding'
  | 'fur'
  | 'wood'
  | 'cord'
  | 'bone'
  | 'stone'
  | 'arcane'
  | 'hardware';

export type MaterialDensityClass =
  | 'cloth'
  | 'leather'
  | 'wood'
  | 'bone'
  | 'soft_metal'
  | 'iron'
  | 'steel'
  | 'arcane';

export interface ForgeMaterialSpec {
  id: string;
  name: string;
  shortName: string;
  tags: MaterialTag[];
  densityClass: MaterialDensityClass;
  weaponMaterial: WeaponMaterial;
  damageRating: number; // ~0.4 to 1.65
  defenseRating: number; // ~0.35 to 1.7
  weightPerUnit: number; // lbs per inserted unit
  speedMod: number; // additive % speed tweak
  critMod: number; // additive crit multiplier tweak
  durabilityRating: number; // base durability points contributed
  warmth: number; // cold resistance bonus
  arcana: number; // arcana bonus
  stealth: number; // stealth bonus (negative for clanking plate)
  hpBonus: number;
  carryBonus: number;
  valueCopper: number;
  palette: {
    dark: string;
    main: string;
    hi: string;
  };
  note: string;
}

export const FORGE_MATERIALS: Record<string, ForgeMaterialSpec> = {
  // Metals
  copper_ingot: {
    id: 'copper_ingot',
    name: 'Copper Ingot',
    shortName: 'Copper',
    tags: ['metal', 'trim_metal'],
    densityClass: 'soft_metal',
    weaponMaterial: 'iron',
    damageRating: 0.84,
    defenseRating: 0.78,
    weightPerUnit: 2.1,
    speedMod: 0.02,
    critMod: 0,
    durabilityRating: 58,
    warmth: 0,
    arcana: 1,
    stealth: -1,
    hpBonus: 3,
    carryBonus: 0,
    valueCopper: 12,
    palette: { dark: '#6b3620', main: '#c26b3f', hi: '#eba070' },
    note: 'Soft conductive metal; modest protection with slight arcane resonance.',
  },
  bronze_ingot: {
    id: 'bronze_ingot',
    name: 'Bronze Ingot',
    shortName: 'Bronze',
    tags: ['metal', 'heavy_metal', 'trim_metal'],
    densityClass: 'soft_metal',
    weaponMaterial: 'iron',
    damageRating: 0.98,
    defenseRating: 0.96,
    weightPerUnit: 2.3,
    speedMod: 0.0,
    critMod: 0.05,
    durabilityRating: 78,
    warmth: 0,
    arcana: 0,
    stealth: -1,
    hpBonus: 6,
    carryBonus: 0,
    valueCopper: 18,
    palette: { dark: '#5e3c14', main: '#c48d3f', hi: '#f0ca7d' },
    note: 'Resilient golden alloy prized for shoulder pads, guards, and medium plate.',
  },
  iron_ingot: {
    id: 'iron_ingot',
    name: 'Iron Ingot',
    shortName: 'Iron',
    tags: ['metal', 'heavy_metal', 'trim_metal'],
    densityClass: 'iron',
    weaponMaterial: 'iron',
    damageRating: 1.12,
    defenseRating: 1.16,
    weightPerUnit: 2.9,
    speedMod: -0.04,
    critMod: 0.05,
    durabilityRating: 95,
    warmth: 0,
    arcana: 0,
    stealth: -2,
    hpBonus: 9,
    carryBonus: 0,
    valueCopper: 16,
    palette: { dark: '#303640', main: '#6f7987', hi: '#adb7c4' },
    note: 'Stalwart medieval iron; heavy, dependable edge and plate protection.',
  },
  steel_ingot: {
    id: 'steel_ingot',
    name: 'Tempered Steel Ingot',
    shortName: 'Steel',
    tags: ['metal', 'heavy_metal', 'trim_metal'],
    densityClass: 'steel',
    weaponMaterial: 'iron',
    damageRating: 1.32,
    defenseRating: 1.38,
    weightPerUnit: 2.6,
    speedMod: 0.03,
    critMod: 0.14,
    durabilityRating: 135,
    warmth: 0,
    arcana: 0,
    stealth: -2,
    hpBonus: 13,
    carryBonus: 0,
    valueCopper: 28,
    palette: { dark: '#323c4a', main: '#8ea0b5', hi: '#e3ecf7' },
    note: 'Lighter yet far stronger than raw iron; holds a razor edge and shrugs off blows.',
  },
  silver_ingot: {
    id: 'silver_ingot',
    name: 'Silver Ingot',
    shortName: 'Silver',
    tags: ['metal', 'trim_metal', 'arcane'],
    densityClass: 'soft_metal',
    weaponMaterial: 'runesteel',
    damageRating: 1.16,
    defenseRating: 1.05,
    weightPerUnit: 2.4,
    speedMod: 0.04,
    critMod: 0.18,
    durabilityRating: 82,
    warmth: 1,
    arcana: 3,
    stealth: 0,
    hpBonus: 8,
    carryBonus: 0,
    valueCopper: 32,
    palette: { dark: '#4f5a69', main: '#b9c6d6', hi: '#f5f9ff' },
    note: 'Luminous metal feared by undead; boosts critical strikes and arcana.',
  },
  runesteel_ingot: {
    id: 'runesteel_ingot',
    name: 'Runesteel Ingot',
    shortName: 'Runesteel',
    tags: ['metal', 'heavy_metal', 'trim_metal', 'arcane'],
    densityClass: 'arcane',
    weaponMaterial: 'runesteel',
    damageRating: 1.56,
    defenseRating: 1.62,
    weightPerUnit: 2.5,
    speedMod: 0.06,
    critMod: 0.25,
    durabilityRating: 175,
    warmth: 2,
    arcana: 4,
    stealth: -1,
    hpBonus: 18,
    carryBonus: 0,
    valueCopper: 54,
    palette: { dark: '#272042', main: '#6952ad', hi: '#c9a6ff' },
    note: 'Rune-infused steel of exceptional hardness, balance, and warded power.',
  },
  iron_hardware: {
    id: 'iron_hardware',
    name: 'Iron Fittings & Rivets',
    shortName: 'Riveted Iron',
    tags: ['hardware', 'trim_metal', 'strap'],
    densityClass: 'iron',
    weaponMaterial: 'iron',
    damageRating: 0.92,
    defenseRating: 1.08,
    weightPerUnit: 1.4,
    speedMod: -0.02,
    critMod: 0.02,
    durabilityRating: 105,
    warmth: 0,
    arcana: 0,
    stealth: -1,
    hpBonus: 4,
    carryBonus: 2,
    valueCopper: 10,
    palette: { dark: '#292c33', main: '#5b6270', hi: '#9aa2b0' },
    note: 'Hand-forged buckles, hinges, and rivets for sturdy bindings.',
  },

  // Leather, Hides & Straps
  leather_straps: {
    id: 'leather_straps',
    name: 'Leather Straps',
    shortName: 'Strapped',
    tags: ['strap', 'leather', 'cord'],
    densityClass: 'leather',
    weaponMaterial: 'wood',
    damageRating: 0.85,
    defenseRating: 0.72,
    weightPerUnit: 0.45,
    speedMod: 0.05,
    critMod: 0.06,
    durabilityRating: 82,
    warmth: 1,
    arcana: 0,
    stealth: 2,
    hpBonus: 2,
    carryBonus: 5,
    valueCopper: 6,
    palette: { dark: '#452812', main: '#8f5930', hi: '#c78c56' },
    note: 'Buckled leather straps for tight armor fit, superior grip, and extra pack load.',
  },
  cured_leather: {
    id: 'cured_leather',
    name: 'Cured Leather',
    shortName: 'Leather',
    tags: ['leather', 'strap', 'padding'],
    densityClass: 'leather',
    weaponMaterial: 'wood',
    damageRating: 0.78,
    defenseRating: 0.76,
    weightPerUnit: 0.9,
    speedMod: 0.04,
    critMod: 0.04,
    durabilityRating: 85,
    warmth: 3,
    arcana: 0,
    stealth: 2,
    hpBonus: 5,
    carryBonus: 6,
    valueCopper: 16,
    palette: { dark: '#3d2414', main: '#7a4b2a', hi: '#ad7245' },
    note: 'Supple oak-tanned leather balancing agility, stealth, and slash protection.',
  },
  raw_hide: {
    id: 'raw_hide',
    name: 'Raw Animal Hide',
    shortName: 'Rawhide',
    tags: ['leather', 'strap', 'padding'],
    densityClass: 'leather',
    weaponMaterial: 'wood',
    damageRating: 0.62,
    defenseRating: 0.56,
    weightPerUnit: 1.0,
    speedMod: 0.01,
    critMod: 0,
    durabilityRating: 52,
    warmth: 2,
    arcana: 0,
    stealth: 1,
    hpBonus: 2,
    carryBonus: 2,
    valueCopper: 7,
    palette: { dark: '#4f3a2a', main: '#8c6e54', hi: '#bda084' },
    note: 'Untreated frontier hide; inexpensive but stiffer and less durable.',
  },
  wolf_pelt: {
    id: 'wolf_pelt',
    name: 'Thick Fur Pelt',
    shortName: 'Fur-Lined',
    tags: ['fur', 'padding', 'leather'],
    densityClass: 'leather',
    weaponMaterial: 'wood',
    damageRating: 0.72,
    defenseRating: 0.68,
    weightPerUnit: 0.85,
    speedMod: 0.02,
    critMod: 0.03,
    durabilityRating: 72,
    warmth: 7,
    arcana: 0,
    stealth: 2,
    hpBonus: 6,
    carryBonus: 2,
    valueCopper: 18,
    palette: { dark: '#38363b', main: '#757178', hi: '#c2bec4' },
    note: 'Dense insulating winter fur; dramatically boosts cold resistance.',
  },

  // Textiles & Cordage
  woven_cloth: {
    id: 'woven_cloth',
    name: 'Woven Cloth',
    shortName: 'Linen',
    tags: ['cloth', 'padding', 'strap'],
    densityClass: 'cloth',
    weaponMaterial: 'wood',
    damageRating: 0.6,
    defenseRating: 0.48,
    weightPerUnit: 0.4,
    speedMod: 0.06,
    critMod: 0.02,
    durabilityRating: 55,
    warmth: 3,
    arcana: 2,
    stealth: 3,
    hpBonus: 3,
    carryBonus: 3,
    valueCopper: 12,
    palette: { dark: '#5e503d', main: '#a8967a', hi: '#e3d5bc' },
    note: 'Breathable loomed cloth for gambesons, padded liners, and silent movement.',
  },
  wool: {
    id: 'wool',
    name: 'Raw Fleece',
    shortName: 'Wool',
    tags: ['cloth', 'padding', 'fur'],
    densityClass: 'cloth',
    weaponMaterial: 'wood',
    damageRating: 0.55,
    defenseRating: 0.44,
    weightPerUnit: 0.45,
    speedMod: 0.04,
    critMod: 0,
    durabilityRating: 48,
    warmth: 5,
    arcana: 1,
    stealth: 2,
    hpBonus: 2,
    carryBonus: 1,
    valueCopper: 8,
    palette: { dark: '#6b6458', main: '#c4baa8', hi: '#f2ece0' },
    note: 'Soft quilted stuffing that cushions blunt impact and retains body warmth.',
  },
  flax_fiber: {
    id: 'flax_fiber',
    name: 'Flax Fiber',
    shortName: 'Flax Cord',
    tags: ['cord', 'strap', 'cloth'],
    densityClass: 'cloth',
    weaponMaterial: 'wood',
    damageRating: 0.72,
    defenseRating: 0.36,
    weightPerUnit: 0.25,
    speedMod: 0.05,
    critMod: 0.05,
    durabilityRating: 52,
    warmth: 1,
    arcana: 1,
    stealth: 2,
    hpBonus: 0,
    carryBonus: 2,
    valueCopper: 4,
    palette: { dark: '#5e4f28', main: '#a68f4d', hi: '#dec983' },
    note: 'Twisted linen twine ideal for bowstrings, lashings, and light ties.',
  },

  // Timbers
  wood: {
    id: 'wood',
    name: 'Timber Log',
    shortName: 'Oak',
    tags: ['wood'],
    densityClass: 'wood',
    weaponMaterial: 'wood',
    damageRating: 0.82,
    defenseRating: 0.65,
    weightPerUnit: 1.2,
    speedMod: 0.02,
    critMod: 0,
    durabilityRating: 66,
    warmth: 0,
    arcana: 0,
    stealth: 0,
    hpBonus: 2,
    carryBonus: 0,
    valueCopper: 3,
    palette: { dark: '#3d2817', main: '#7a5230', hi: '#ad7a4d' },
    note: 'Seasoned frontier oak for hafts, poles, stocks, and shield planks.',
  },
  softwood_pine: {
    id: 'softwood_pine',
    name: 'Gloomwood Pine',
    shortName: 'Pine',
    tags: ['wood'],
    densityClass: 'wood',
    weaponMaterial: 'wood',
    damageRating: 0.76,
    defenseRating: 0.56,
    weightPerUnit: 0.85,
    speedMod: 0.08,
    critMod: 0.05,
    durabilityRating: 56,
    warmth: 0,
    arcana: 1,
    stealth: 1,
    hpBonus: 1,
    carryBonus: 0,
    valueCopper: 5,
    palette: { dark: '#4a3520', main: '#966d42', hi: '#cfa26d' },
    note: 'Springy, lightweight pine that speeds weapon swings and flexes cleanly in bows.',
  },
  ironwood_log: {
    id: 'ironwood_log',
    name: 'Ironwood Heartlog',
    shortName: 'Ironwood',
    tags: ['wood', 'heavy_metal'],
    densityClass: 'wood',
    weaponMaterial: 'iron',
    damageRating: 1.18,
    defenseRating: 1.04,
    weightPerUnit: 1.75,
    speedMod: 0.01,
    critMod: 0.1,
    durabilityRating: 122,
    warmth: 1,
    arcana: 2,
    stealth: 0,
    hpBonus: 8,
    carryBonus: 0,
    valueCopper: 18,
    palette: { dark: '#211c19', main: '#4d413b', hi: '#826e64' },
    note: 'Dense dark heartwood rivaling bronze in toughness; premier bow & polearm timber.',
  },

  // Bone, Horn, Stone & Arcane
  bone_shard: {
    id: 'bone_shard',
    name: 'Bleached Bone Shard',
    shortName: 'Bone',
    tags: ['bone', 'trim_metal'],
    densityClass: 'bone',
    weaponMaterial: 'blightbone',
    damageRating: 0.94,
    defenseRating: 0.72,
    weightPerUnit: 0.75,
    speedMod: 0.06,
    critMod: 0.12,
    durabilityRating: 60,
    warmth: 0,
    arcana: 2,
    stealth: 1,
    hpBonus: 2,
    carryBonus: 0,
    valueCopper: 6,
    palette: { dark: '#6e6656', main: '#cfc6b0', hi: '#f7f1e1' },
    note: 'Lightweight carved bone with jagged critical potential and eerie wardings.',
  },
  antler_horn: {
    id: 'antler_horn',
    name: 'Stag Antler',
    shortName: 'Antler',
    tags: ['bone', 'wood', 'trim_metal'],
    densityClass: 'bone',
    weaponMaterial: 'blightbone',
    damageRating: 1.04,
    defenseRating: 0.8,
    weightPerUnit: 0.8,
    speedMod: 0.05,
    critMod: 0.14,
    durabilityRating: 78,
    warmth: 1,
    arcana: 2,
    stealth: 1,
    hpBonus: 4,
    carryBonus: 0,
    valueCopper: 14,
    palette: { dark: '#544230', main: '#a88c6c', hi: '#dfd0ba' },
    note: 'Springy recurve horn ideal for composite bows, pommels, and crested helms.',
  },
  fang_trophy: {
    id: 'fang_trophy',
    name: 'Predator Fang',
    shortName: 'Fanged',
    tags: ['bone', 'trim_metal'],
    densityClass: 'bone',
    weaponMaterial: 'blightbone',
    damageRating: 1.16,
    defenseRating: 0.68,
    weightPerUnit: 0.55,
    speedMod: 0.07,
    critMod: 0.22,
    durabilityRating: 74,
    warmth: 0,
    arcana: 1,
    stealth: 1,
    hpBonus: 3,
    carryBonus: 0,
    valueCopper: 16,
    palette: { dark: '#695d4c', main: '#dfd5c0', hi: '#fffcf2' },
    note: 'Wicked serrated beast fangs that spike critical damage.',
  },
  stone: {
    id: 'stone',
    name: 'Granite Block',
    shortName: 'Stone',
    tags: ['stone'],
    densityClass: 'bone',
    weaponMaterial: 'wood',
    damageRating: 0.72,
    defenseRating: 0.62,
    weightPerUnit: 3.1,
    speedMod: -0.09,
    critMod: 0,
    durabilityRating: 48,
    warmth: 0,
    arcana: 0,
    stealth: -2,
    hpBonus: 1,
    carryBonus: 0,
    valueCopper: 2,
    palette: { dark: '#3d4047', main: '#7a7f8a', hi: '#b5bac4' },
    note: 'Crude heavy stone; serviceable only for rough mauls or starter blades.',
  },
  runestone: {
    id: 'runestone',
    name: 'Runestone Shard',
    shortName: 'Runic',
    tags: ['arcane', 'trim_metal'],
    densityClass: 'arcane',
    weaponMaterial: 'runesteel',
    damageRating: 1.38,
    defenseRating: 1.24,
    weightPerUnit: 0.9,
    speedMod: 0.04,
    critMod: 0.2,
    durabilityRating: 115,
    warmth: 1,
    arcana: 6,
    stealth: 0,
    hpBonus: 10,
    carryBonus: 0,
    valueCopper: 34,
    palette: { dark: '#2e1d52', main: '#7e4ce0', hi: '#d9b8ff' },
    note: 'Etched ley-stone inlay that channels potent arcana and critical strikes.',
  },
  mythril_ingot: {
    id: 'mythril_ingot',
    name: 'Fae-Tempered Alloy',
    shortName: 'Fae-Steel',
    tags: ['metal', 'heavy_metal', 'trim_metal', 'arcane'],
    densityClass: 'arcane',
    weaponMaterial: 'runesteel',
    damageRating: 1.58,
    defenseRating: 1.62,
    weightPerUnit: 1.75,
    speedMod: 0.08,
    critMod: 0.24,
    durabilityRating: 175,
    warmth: 2,
    arcana: 6,
    stealth: 1,
    hpBonus: 18,
    carryBonus: 0,
    valueCopper: 76,
    palette: { dark: '#1e4d4a', main: '#64c7ba', hi: '#d4fff8' },
    note: 'Featherlight silver-steel alloy infused with Sylvan Fae Crystal; swift, radiant, and extraordinarily strong.',
  },
  dragonscale_leather: {
    id: 'dragonscale_leather',
    name: 'Scale-Bound Leather',
    shortName: 'Scalehide',
    tags: ['leather', 'strap', 'padding', 'fur'],
    densityClass: 'leather',
    weaponMaterial: 'runesteel',
    damageRating: 1.18,
    defenseRating: 1.44,
    weightPerUnit: 1.45,
    speedMod: 0.05,
    critMod: 0.1,
    durabilityRating: 145,
    warmth: 5,
    arcana: 3,
    stealth: 2,
    hpBonus: 15,
    carryBonus: 6,
    valueCopper: 64,
    palette: { dark: '#18334a', main: '#3c7da8', hi: '#a3dcf5' },
    note: 'Cured leather laminated with Frost Wyvern scales; offers near-plate protection at agile leather weight.',
  },
  wyvern_scale: {
    id: 'wyvern_scale',
    name: 'Frost Wyvern Scale',
    shortName: 'Wyvern',
    tags: ['heavy_metal', 'trim_metal', 'leather', 'bone'],
    densityClass: 'steel',
    weaponMaterial: 'runesteel',
    damageRating: 1.38,
    defenseRating: 1.5,
    weightPerUnit: 1.9,
    speedMod: 0.02,
    critMod: 0.16,
    durabilityRating: 155,
    warmth: 6,
    arcana: 3,
    stealth: 0,
    hpBonus: 14,
    carryBonus: 0,
    valueCopper: 48,
    palette: { dark: '#1c3a54', main: '#4f90bf', hi: '#bfeaff' },
    note: 'Glacial drake plate prized for cold-warded pauldrons, shields, and serrated frost blades.',
  },
  basilisk_fang: {
    id: 'basilisk_fang',
    name: 'Basilisk Venom Fang',
    shortName: 'Basilisk',
    tags: ['bone', 'trim_metal', 'arcane'],
    densityClass: 'bone',
    weaponMaterial: 'blightbone',
    damageRating: 1.42,
    defenseRating: 0.92,
    weightPerUnit: 0.55,
    speedMod: 0.09,
    critMod: 0.34,
    durabilityRating: 112,
    warmth: 0,
    arcana: 4,
    stealth: 2,
    hpBonus: 6,
    carryBonus: 0,
    valueCopper: 44,
    palette: { dark: '#1d4528', main: '#58b86a', hi: '#d9ff99' },
    note: 'Venom-etched serpent fang granting lethal critical strikes on daggers, spears, and guards.',
  },
  griffin_feather: {
    id: 'griffin_feather',
    name: 'Suncrest Griffin Plume',
    shortName: 'Griffin',
    tags: ['cloth', 'padding', 'cord', 'arcane'],
    densityClass: 'cloth',
    weaponMaterial: 'iron',
    damageRating: 1.08,
    defenseRating: 0.88,
    weightPerUnit: 0.2,
    speedMod: 0.12,
    critMod: 0.2,
    durabilityRating: 96,
    warmth: 4,
    arcana: 4,
    stealth: 4,
    hpBonus: 8,
    carryBonus: 4,
    valueCopper: 42,
    palette: { dark: '#784c14', main: '#e6b245', hi: '#fff4c4' },
    note: 'Wind-blessed golden plume that dramatically lifts swing speed, agility, and stealth.',
  },
  fae_crystal: {
    id: 'fae_crystal',
    name: 'Sylvan Fae Crystal',
    shortName: 'Fae',
    tags: ['arcane', 'trim_metal'],
    densityClass: 'arcane',
    weaponMaterial: 'runesteel',
    damageRating: 1.4,
    defenseRating: 1.24,
    weightPerUnit: 0.65,
    speedMod: 0.07,
    critMod: 0.24,
    durabilityRating: 128,
    warmth: 2,
    arcana: 8,
    stealth: 1,
    hpBonus: 12,
    carryBonus: 0,
    valueCopper: 52,
    palette: { dark: '#1c5439', main: '#52d68d', hi: '#d4ffe6' },
    note: 'Living nature crystal that channels abundant arcana and swift recovery into any inlaid piece.',
  },
  phoenix_ash: {
    id: 'phoenix_ash',
    name: 'Radiant Phoenix Ash',
    shortName: 'Phoenix',
    tags: ['arcane', 'trim_metal'],
    densityClass: 'arcane',
    weaponMaterial: 'runesteel',
    damageRating: 1.65,
    defenseRating: 1.48,
    weightPerUnit: 0.35,
    speedMod: 0.08,
    critMod: 0.36,
    durabilityRating: 165,
    warmth: 10,
    arcana: 9,
    stealth: -1,
    hpBonus: 22,
    carryBonus: 0,
    valueCopper: 88,
    palette: { dark: '#7a1c0a', main: '#ff6f1f', hi: '#fff08a' },
    note: 'Eternal solar cinders echoing Aurelion’s flame; unmatched heat-ward, arcana, and lethal edge.',
  },
};

export interface TemplateSlotDef {
  id: string;
  label: string;
  zone: 1 | 2 | 3 | 4; // maps to pixel mask characters: 1/a/A, 2/b/B, 3/c/C, 4/d/D
  count: number;
  weightShare: number; // contribution to damage/defense weighting
  allowedTags: MaterialTag[];
  defaultMaterialId: string;
  hint: string;
}

export interface ModularTemplate {
  id: string;
  name: string;
  category: 'weapon' | 'armor' | 'shield';
  description: string;
  weaponKind?: WeaponKind;
  twoHanded?: boolean;
  armorSlot?: ArmorSlot;
  baseDamage?: number;
  baseSpeed?: number;
  baseRange?: number;
  baseStamina?: number;
  baseCrit?: number;
  baseDefense?: number;
  baseHp?: number;
  baseBlock?: number;
  baseParry?: number;
  baseWeight: number;
  /**
   * 16x16 zone mask:
   * '.' transparent, 'O' dark outline
   * '1'/'a'/'A' -> slot zone 1 (main / dark / hi)
   * '2'/'b'/'B' -> slot zone 2 (main / dark / hi)
   * '3'/'c'/'C' -> slot zone 3 (main / dark / hi)
   * '4'/'d'/'D' -> slot zone 4 (main / dark / hi)
   */
  mask: string[];
  slots: TemplateSlotDef[];
}

export const ARMOR_CLASS_META: Record<
  ArmorClassTier,
  { label: string; color: string; speedDelta: number; stealthDelta: number; summary: string }
> = {
  cloth: {
    label: 'Cloth',
    color: 'text-[#89cff0]',
    speedDelta: 4,
    stealthDelta: 3,
    summary: 'Featherweight woven protection; boosts mobility, stealth, and spellcasting.',
  },
  light: {
    label: 'Light',
    color: 'text-[#87d699]',
    speedDelta: 2,
    stealthDelta: 2,
    summary: 'Supple leather or hide armor; preserves agility and quiet footsteps.',
  },
  medium: {
    label: 'Medium',
    color: 'text-[#f2cf78]',
    speedDelta: 0,
    stealthDelta: 0,
    summary: 'Balanced brigandine, bronze, or layered mail; reliable ward without heavy drag.',
  },
  heavy: {
    label: 'Heavy',
    color: 'text-[#f09d51]',
    speedDelta: -3,
    stealthDelta: -2,
    summary: 'Thick iron-plated armor; absorbs strong blows at a modest agility cost.',
  },
  plate: {
    label: 'Plate',
    color: 'text-[#d4a5ff]',
    speedDelta: -5,
    stealthDelta: -4,
    summary: 'Full heavy steel or runesteel harness; maximum defense and vitality.',
  },
};

export function classifyArmorClass(
  slot: ArmorSlot,
  totalWeightLbs: number,
  primaryDensity: MaterialDensityClass
): ArmorClassTier {
  if (slot === 'ring' || slot === 'belt') {
    if (primaryDensity === 'cloth') return 'cloth';
    if (primaryDensity === 'leather') return 'light';
    if (primaryDensity === 'soft_metal' || primaryDensity === 'bone' || primaryDensity === 'wood') return 'medium';
    return 'heavy';
  }
  const slotNorm =
    slot === 'chest' ? 1.0 : slot === 'legs' ? 0.72 : slot === 'helm' ? 0.48 : 0.42;
  const effW = totalWeightLbs / slotNorm;

  if (primaryDensity === 'cloth' && effW < 6.5) return 'cloth';
  if ((primaryDensity === 'leather' || primaryDensity === 'cloth') && effW < 10) return 'light';
  if (effW >= 15.5 || ((primaryDensity === 'steel' || primaryDensity === 'arcane') && effW >= 12.5)) {
    return 'plate';
  }
  if (effW >= 11.8 || (primaryDensity === 'iron' && effW >= 9.5)) {
    return 'heavy';
  }
  if (effW >= 7.0 || primaryDensity === 'soft_metal' || primaryDensity === 'bone' || primaryDensity === 'wood') {
    return 'medium';
  }
  return 'light';
}

export function inferArmorPieceClass(armor: ArmorDef): ArmorClassTier {
  if (armor.armorClass) return armor.armorClass;
  const w = armor.weight ?? 4;
  const lower = armor.name.toLowerCase();
  if (/robe|tunic|gambeson|linen|cloth|hood|cowl/.test(lower)) return 'cloth';
  if (/leather|hide|pelt|fur|mantle|cloak|scout/.test(lower)) return 'light';
  if (/plate|cuirass|aegis|sovereign|runesteel|bulwark/.test(lower)) return 'plate';
  if (/iron|mail|hauberk|great helm|greaves/.test(lower)) return 'heavy';
  if (/bronze|brigandine|scale|studded|chain/.test(lower)) return 'medium';
  const density: MaterialDensityClass =
    armor.material === 'runesteel' ? 'arcane' : armor.material === 'iron' ? 'iron' : armor.material === 'blightbone' ? 'bone' : 'leather';
  return classifyArmorClass(armor.slot, w, density);
}

export function computeEquippedArmorProfile(armors: ArmorDef[]): {
  overallClass: ArmorClassTier | 'unarmored';
  totalArmorWeight: number;
  totalArmorDef: number;
  counts: Record<ArmorClassTier, number>;
} {
  const bodyPieces = armors.filter((a) => a.slot !== 'ring' && a.slot !== 'belt');
  const counts: Record<ArmorClassTier, number> = { cloth: 0, light: 0, medium: 0, heavy: 0, plate: 0 };
  let totalArmorWeight = 0;
  let totalArmorDef = 0;
  for (const a of armors) {
    totalArmorWeight += a.weight ?? 2;
    totalArmorDef += a.defense ?? 0;
  }
  if (bodyPieces.length === 0) {
    return {
      overallClass: 'unarmored',
      totalArmorWeight: Number(totalArmorWeight.toFixed(1)),
      totalArmorDef,
      counts,
    };
  }
  const tierScore: Record<ArmorClassTier, number> = { cloth: 1, light: 2, medium: 3, heavy: 4, plate: 5 };
  let scoreSum = 0;
  let wSum = 0;
  for (const a of bodyPieces) {
    const cls = inferArmorPieceClass(a);
    counts[cls] += 1;
    const slotW = a.slot === 'chest' ? 2.0 : a.slot === 'legs' ? 1.4 : 1.0;
    scoreSum += tierScore[cls] * slotW;
    wSum += slotW;
  }
  const avg = scoreSum / Math.max(1, wSum);
  const overallClass: ArmorClassTier =
    avg >= 4.4 ? 'plate' : avg >= 3.5 ? 'heavy' : avg >= 2.5 ? 'medium' : avg >= 1.6 ? 'light' : 'cloth';

  return {
    overallClass,
    totalArmorWeight: Number(totalArmorWeight.toFixed(1)),
    totalArmorDef,
    counts,
  };
}

export const MODULAR_TEMPLATES: ModularTemplate[] = [
  // ==================== ARMOR TEMPLATES ====================
  {
    id: 'tpl_breastplate',
    name: 'Breastplate',
    category: 'armor',
    armorSlot: 'chest',
    description: 'Sculpted medieval cuirass with fitted shoulder pads, buckled fastening straps, and padded backing.',
    baseDefense: 11,
    baseHp: 22,
    baseWeight: 2.2,
    mask: [
      '................',
      '..OOOO....OOOO..',
      '.OBBB2O..O2BBBO.',
      '.O2222OOOO2222O.',
      '.Ob2334dd4332bO.',
      '..OO3OAAAAO3OO..',
      '...O3A1111A3O...',
      '...OA11AA11AO...',
      '...O11111111O...',
      '...O111aa111O...',
      '...O33333333O...',
      '...Oa111111aO...',
      '...Oaa1111aaO...',
      '....OOaaaaOO....',
      '......OOOO......',
      '................',
    ],
    slots: [
      {
        id: 'core',
        label: 'Breastplate Core',
        zone: 1,
        count: 3,
        weightShare: 0.52,
        allowedTags: ['heavy_metal', 'metal', 'leather'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Primary torso shell — sets armor density & core defense.',
      },
      {
        id: 'shoulders',
        label: 'Shoulder Pads',
        zone: 2,
        count: 2,
        weightShare: 0.24,
        allowedTags: ['metal', 'trim_metal', 'leather', 'fur', 'bone'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Pauldrons protecting upper arms and collarbone.',
      },
      {
        id: 'straps',
        label: 'Straps & Buckles',
        zone: 3,
        count: 2,
        weightShare: 0.12,
        allowedTags: ['strap', 'leather', 'hardware', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Fastening harness improving agility, fit, and durability.',
      },
      {
        id: 'lining',
        label: 'Inner Padding',
        zone: 4,
        count: 1,
        weightShare: 0.12,
        allowedTags: ['padding', 'cloth', 'fur'],
        defaultMaterialId: 'woven_cloth',
        hint: 'Cushions blows and adds warmth or stealth.',
      },
    ],
  },
  {
    id: 'tpl_brigandine',
    name: 'Brigandine Vest',
    category: 'armor',
    armorSlot: 'chest',
    description: 'Flexible leather or heavy cloth doublet lined with overlapping riveted metal plates.',
    baseDefense: 8,
    baseHp: 15,
    baseWeight: 1.6,
    mask: [
      '................',
      '....OO....OO....',
      '...OAAO..OAAO...',
      '..OA11OOOO11AO..',
      '..O1214dd4121O..',
      '..O1111111111O..',
      '..O1211331121O..',
      '...O11133111O...',
      '...O12133121O...',
      '...O11133111O...',
      '...O33322333O...',
      '...O12111121O...',
      '...Oa111111aO...',
      '...OaaaaaaaaO...',
      '....OOOOOOOO....',
      '................',
    ],
    slots: [
      {
        id: 'shell',
        label: 'Backing Coat',
        zone: 1,
        count: 2,
        weightShare: 0.35,
        allowedTags: ['leather', 'cloth', 'fur'],
        defaultMaterialId: 'cured_leather',
        hint: 'Outer jacket holding the riveted scales.',
      },
      {
        id: 'plates',
        label: 'Riveted Plates',
        zone: 2,
        count: 2,
        weightShare: 0.45,
        allowedTags: ['metal', 'hardware', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Internal metal studs and splints.',
      },
      {
        id: 'straps',
        label: 'Front Straps',
        zone: 3,
        count: 2,
        weightShare: 0.2,
        allowedTags: ['strap', 'cord', 'leather'],
        defaultMaterialId: 'leather_straps',
        hint: 'Buckled lacing down the front and waist.',
      },
    ],
  },
  {
    id: 'tpl_gambeson',
    name: 'Quilted Gambeson',
    category: 'armor',
    armorSlot: 'chest',
    description: 'Layered medieval padded arming coat; light, warm, quiet, and friendly to spellcasters.',
    baseDefense: 5,
    baseHp: 10,
    baseWeight: 1.1,
    mask: [
      '................',
      '....OO....OO....',
      '...OAAOOOOAAO...',
      '..OAA14DD41AAO..',
      '.OA1111221111AO.',
      '.O1a11122111a1O.',
      '.OaO1a1331a1OaO.',
      '..OO1a1221a1OO..',
      '...O1a1331a1O...',
      '...O1a1221a1O...',
      '...O33333333O...',
      '...O1a1221a1O...',
      '...O1a1221a1O...',
      '...OaaaOOaaaO...',
      '....OOO..OOO....',
      '................',
    ],
    slots: [
      {
        id: 'outer',
        label: 'Outer Cloth',
        zone: 1,
        count: 2,
        weightShare: 0.45,
        allowedTags: ['cloth', 'leather', 'fur'],
        defaultMaterialId: 'woven_cloth',
        hint: 'Main stitched fabric body.',
      },
      {
        id: 'stuffing',
        label: 'Quilted Stuffing',
        zone: 2,
        count: 2,
        weightShare: 0.35,
        allowedTags: ['padding', 'cloth', 'fur'],
        defaultMaterialId: 'wool',
        hint: 'Adds cold warmth and blunt shock absorption.',
      },
      {
        id: 'ties',
        label: 'Cord & Belt Ties',
        zone: 3,
        count: 1,
        weightShare: 0.2,
        allowedTags: ['strap', 'cord', 'leather'],
        defaultMaterialId: 'leather_straps',
        hint: 'Fastens the chest and waist.',
      },
    ],
  },
  {
    id: 'tpl_great_helm',
    name: 'Knightly Helm',
    category: 'armor',
    armorSlot: 'helm',
    description: 'Enclosed medieval visor helm with ornamental trim crest and buckled chinstrap.',
    baseDefense: 6,
    baseHp: 12,
    baseWeight: 1.2,
    mask: [
      '................',
      '......OOOO......',
      '....OOBBBBOO....',
      '...OAA1221AAO...',
      '..OA11122111AO..',
      '..O1111221111O..',
      '..O1112BB2111O..',
      '..O1OOBBBBOO1O..',
      '..O1111221111O..',
      '..Oa1O1221O1aO..',
      '..Oa11122111aO..',
      '...Oaa1221aaO...',
      '...O33OOOO33O...',
      '....OO3333OO....',
      '......OOOO......',
      '................',
    ],
    slots: [
      {
        id: 'shell',
        label: 'Helm Dome',
        zone: 1,
        count: 2,
        weightShare: 0.6,
        allowedTags: ['metal', 'heavy_metal', 'leather', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Main skull protection.',
      },
      {
        id: 'trim',
        label: 'Visor & Crest Trim',
        zone: 2,
        count: 1,
        weightShare: 0.25,
        allowedTags: ['trim_metal', 'metal', 'bone', 'arcane'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Reinforced face cross & crest.',
      },
      {
        id: 'strap',
        label: 'Chinstrap & Liner',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'padding', 'leather', 'cloth'],
        defaultMaterialId: 'leather_straps',
        hint: 'Keeps the helm snug and cushioned.',
      },
    ],
  },
  {
    id: 'tpl_kettle_hat',
    name: 'Brimmed Kettle Hat',
    category: 'armor',
    armorSlot: 'helm',
    description: 'Wide-brimmed infantry hat deflecting overhead arrows and rain with clear visibility.',
    baseDefense: 4,
    baseHp: 8,
    baseWeight: 0.9,
    mask: [
      '................',
      '................',
      '.....OOOOOO.....',
      '....OAA11AAO....',
      '...OA111111AO...',
      '...O11111111O...',
      '..O1111111111O..',
      '..O2222222222O..',
      '.OBBBBB22BBBBBO.',
      'O22222222222222O',
      '.OOOOOO33OOOOOO.',
      '....O3O..O3O....',
      '.....O3333O.....',
      '......OOOO......',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'crown',
        label: 'Crown Bowl',
        zone: 1,
        count: 1,
        weightShare: 0.5,
        allowedTags: ['metal', 'leather', 'cloth'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Upper dome of the hat.',
      },
      {
        id: 'brim',
        label: 'Wide Brim',
        zone: 2,
        count: 1,
        weightShare: 0.35,
        allowedTags: ['metal', 'trim_metal', 'leather', 'wood'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Deflects arrows and sleet.',
      },
      {
        id: 'strap',
        label: 'Chinstrap',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'cord', 'leather'],
        defaultMaterialId: 'leather_straps',
        hint: 'Ties beneath the jaw.',
      },
    ],
  },
  {
    id: 'tpl_greaves',
    name: 'Leg Greaves',
    category: 'armor',
    armorSlot: 'legs',
    description: 'Articulated thigh and shin armor paired with reinforced knee cops and calf straps.',
    baseDefense: 8,
    baseHp: 14,
    baseWeight: 1.7,
    mask: [
      '................',
      '...OOOOOOOOOO...',
      '..O3333223333O..',
      '..OA11111111AO..',
      '..O1111OO1111O..',
      '..O111aOOa111O..',
      '..OB22O..O22BO..',
      '..O222O..O222O..',
      '..O333O..O333O..',
      '..OA11O..O11AO..',
      '..O11aO..Oa11O..',
      '..O333O..O333O..',
      '..O11aO..Oa11O..',
      '..OaaaO..OaaaO..',
      '...OOO....OOO...',
      '................',
    ],
    slots: [
      {
        id: 'plates',
        label: 'Leg Plates',
        zone: 1,
        count: 2,
        weightShare: 0.55,
        allowedTags: ['metal', 'heavy_metal', 'leather', 'cloth'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Primary cuisse and shin guards.',
      },
      {
        id: 'knees',
        label: 'Knee Cops',
        zone: 2,
        count: 1,
        weightShare: 0.25,
        allowedTags: ['metal', 'trim_metal', 'leather', 'bone'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Articulated joint shields.',
      },
      {
        id: 'straps',
        label: 'Buckle Straps',
        zone: 3,
        count: 2,
        weightShare: 0.2,
        allowedTags: ['strap', 'leather', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Secures plates behind the legs.',
      },
    ],
  },
  {
    id: 'tpl_boots',
    name: 'War Boots',
    category: 'armor',
    armorSlot: 'boots',
    description: 'Sturdy marching sabatons or riding boots with reinforced toes and laced cuffs.',
    baseDefense: 4,
    baseHp: 6,
    baseWeight: 0.9,
    mask: [
      '................',
      '................',
      '..OOOO....OOOO..',
      '..O33O....O33O..',
      '..OA1O....O1AO..',
      '..O11O....O11O..',
      '..O33O....O33O..',
      '..O11O....O11O..',
      '..O11O....O11O..',
      '.O211O....O112O.',
      'OB211O....O112BO',
      'O221aO....Oa122O',
      'OaaaaO....OaaaaO',
      '.OOOO......OOOO.',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'upper',
        label: 'Boot Uppers',
        zone: 1,
        count: 2,
        weightShare: 0.5,
        allowedTags: ['leather', 'metal', 'fur', 'cloth'],
        defaultMaterialId: 'cured_leather',
        hint: 'Soft leather keeps swift stride; metal adds heavy ward.',
      },
      {
        id: 'toe',
        label: 'Toe Cap & Sole',
        zone: 2,
        count: 1,
        weightShare: 0.3,
        allowedTags: ['metal', 'trim_metal', 'leather', 'wood'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Reinforced forefoot and tread.',
      },
      {
        id: 'laces',
        label: 'Cuff Straps',
        zone: 3,
        count: 1,
        weightShare: 0.2,
        allowedTags: ['strap', 'cord', 'fur'],
        defaultMaterialId: 'leather_straps',
        hint: 'Ankle fit or warm fur cuff.',
      },
    ],
  },
  {
    id: 'tpl_war_belt',
    name: 'Quartermaster Belt',
    category: 'armor',
    armorSlot: 'belt',
    description: 'Heavy load-bearing sword belt with forged buckle and stitched utility pouches (+Carry Capacity).',
    baseDefense: 2,
    baseHp: 4,
    baseWeight: 0.5,
    mask: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '.OOOOOOOOOOOOOO.',
      'OA1133OBBO3311AO',
      'O11133O2cO33111O',
      'O11133OBBO33111O',
      'Oaaa33OOOO33aaaO',
      '.OO.OO....OO.OO.',
      '...O3cO..O3cO...',
      '....OO....OO....',
      '................',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'band',
        label: 'Belt Band',
        zone: 1,
        count: 1,
        weightShare: 0.45,
        allowedTags: ['leather', 'strap', 'cloth'],
        defaultMaterialId: 'cured_leather',
        hint: 'Supports carried weight and scabbards.',
      },
      {
        id: 'buckle',
        label: 'Forged Buckle',
        zone: 2,
        count: 1,
        weightShare: 0.3,
        allowedTags: ['trim_metal', 'metal', 'hardware', 'bone'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Clasp strength and defense.',
      },
      {
        id: 'pouches',
        label: 'Side Pouches',
        zone: 3,
        count: 1,
        weightShare: 0.25,
        allowedTags: ['strap', 'leather', 'cloth', 'fur'],
        defaultMaterialId: 'leather_straps',
        hint: 'Expands carry capacity.',
      },
    ],
  },
  {
    id: 'tpl_signet_ring',
    name: 'Forged Signet Ring',
    category: 'armor',
    armorSlot: 'ring',
    description: 'Crafted band inset with a protective crest or rune shard.',
    baseDefense: 1,
    baseHp: 5,
    baseWeight: 0.1,
    mask: [
      '................',
      '................',
      '......OOOO......',
      '.....OBBBBO.....',
      '.....OB22BO.....',
      '....OAO22OAO....',
      '...OA1OOOO1AO...',
      '...O11O..O11O...',
      '...O11O..O11O...',
      '...Oa1O..O1aO...',
      '....OaOOOOaO....',
      '.....OaaaaO.....',
      '......OOOO......',
      '................',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'band',
        label: 'Ring Band',
        zone: 1,
        count: 1,
        weightShare: 0.5,
        allowedTags: ['trim_metal', 'metal', 'bone'],
        defaultMaterialId: 'silver_ingot',
        hint: 'Base band alloy.',
      },
      {
        id: 'inlay',
        label: 'Crest / Rune Inlay',
        zone: 2,
        count: 1,
        weightShare: 0.5,
        allowedTags: ['arcane', 'trim_metal', 'bone'],
        defaultMaterialId: 'runestone',
        hint: 'Sets arcane or defensive power.',
      },
    ],
  },

  // ==================== SHIELD TEMPLATES ====================
  {
    id: 'tpl_kite_shield',
    name: 'Kite Shield',
    category: 'shield',
    description: 'Classic Norman heater/kite shield with banded rim, boss, and leather arm straps.',
    baseDefense: 5,
    baseBlock: 0.56,
    baseParry: 0.28,
    baseWeight: 2.0,
    mask: [
      '................',
      '..OOOOOOOOOOOO..',
      '.OB2222222222BO.',
      '.O2AA111111AA2O.',
      '.O2A11122111A2O.',
      '.O21112BB21112O.',
      '.O21112BB21112O.',
      '.O211112211112O.',
      '..O2111331112O..',
      '..O2a113311a2O..',
      '...O2a1111a2O...',
      '....O2aaaa2O....',
      '.....O2aa2O.....',
      '......O22O......',
      '.......OO.......',
      '................',
    ],
    slots: [
      {
        id: 'face',
        label: 'Shield Face',
        zone: 1,
        count: 2,
        weightShare: 0.55,
        allowedTags: ['wood', 'metal', 'heavy_metal'],
        defaultMaterialId: 'wood',
        hint: 'Oak planks stay light; iron/steel face maximizes block.',
      },
      {
        id: 'rim',
        label: 'Rim & Center Boss',
        zone: 2,
        count: 2,
        weightShare: 0.3,
        allowedTags: ['metal', 'trim_metal', 'hardware', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Prevents splitting against axes and maces.',
      },
      {
        id: 'straps',
        label: 'Arm Straps',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Improves parry window and handling.',
      },
    ],
  },
  {
    id: 'tpl_buckler',
    name: 'Round Buckler',
    category: 'shield',
    description: 'Nimble parrying targe with a forgiving riposte timing window.',
    baseDefense: 3,
    baseBlock: 0.44,
    baseParry: 0.38,
    baseWeight: 1.0,
    mask: [
      '................',
      '................',
      '.....OOOOOO.....',
      '...OOB2222BOO...',
      '..OB2AA11AA2BO..',
      '..O2A111111A2O..',
      '.O21112BB21112O.',
      '.O2112B33B2112O.',
      '.O2112B33B2112O.',
      '.O211122221112O.',
      '..O2a111111a2O..',
      '..Ob2aa11aa2bO..',
      '...OOb2222bOO...',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'face',
        label: 'Buckler Plate',
        zone: 1,
        count: 1,
        weightShare: 0.5,
        allowedTags: ['wood', 'metal', 'leather'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Center disc material.',
      },
      {
        id: 'rim',
        label: 'Outer Rim',
        zone: 2,
        count: 1,
        weightShare: 0.35,
        allowedTags: ['metal', 'trim_metal', 'hardware'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Catches incoming blades during parry.',
      },
      {
        id: 'grip',
        label: 'Fist Grip',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'wood'],
        defaultMaterialId: 'leather_straps',
        hint: 'Widens parry window.',
      },
    ],
  },

  // ==================== WEAPON TEMPLATES ====================
  {
    id: 'tpl_dagger',
    name: 'Dirk Dagger',
    category: 'weapon',
    weaponKind: 'dagger',
    twoHanded: false,
    description: 'Swift close-quarters stabbing blade ideal for stealth ambushes and dual-wielding.',
    baseDamage: 12,
    baseSpeed: 2.85,
    baseRange: 40,
    baseStamina: 6,
    baseCrit: 2.25,
    baseWeight: 0.8,
    mask: [
      '................',
      '................',
      '...........OOO..',
      '..........OAAO..',
      '.........OA1aO..',
      '........OA1aO...',
      '.......OA1aO....',
      '......OA1aO.....',
      '....OOA1aO......',
      '...OB222O.......',
      '....O332BO......',
      '...O3c3OO.......',
      '..O2c3O.........',
      '..OB2O..........',
      '...OO...........',
      '................',
    ],
    slots: [
      {
        id: 'blade',
        label: 'Blade',
        zone: 1,
        count: 1,
        weightShare: 0.6,
        allowedTags: ['metal', 'bone', 'stone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Sets cutting edge and critical lethality.',
      },
      {
        id: 'guard',
        label: 'Guard & Pommel',
        zone: 2,
        count: 1,
        weightShare: 0.25,
        allowedTags: ['trim_metal', 'metal', 'bone', 'wood'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Balances the dagger in hand.',
      },
      {
        id: 'grip',
        label: 'Grip Wrap',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'cloth', 'wood'],
        defaultMaterialId: 'leather_straps',
        hint: 'Improves swing speed and comfort.',
      },
    ],
  },
  {
    id: 'tpl_shortsword',
    name: 'Arming Shortsword',
    category: 'weapon',
    weaponKind: 'sword',
    twoHanded: false,
    description: 'Balanced one-handed sidearm suited for pairing with a shield or offhand blade.',
    baseDamage: 18,
    baseSpeed: 2.2,
    baseRange: 54,
    baseStamina: 9,
    baseCrit: 1.85,
    baseWeight: 1.8,
    mask: [
      '................',
      '.............OO.',
      '............OAAO',
      '...........OA1AO',
      '..........OA1aO.',
      '.........OA1aO..',
      '........OA1aO...',
      '.......OA1aO....',
      '......OA1aO.....',
      '...OOOA1aO......',
      '..OB2222O.......',
      '...OO3322BO.....',
      '...O3c3OOO......',
      '..O3c3O.........',
      '.OB22O..........',
      '..OOO...........',
    ],
    slots: [
      {
        id: 'blade',
        label: 'Sword Blade',
        zone: 1,
        count: 2,
        weightShare: 0.62,
        allowedTags: ['metal', 'heavy_metal', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Primary edge & striking power.',
      },
      {
        id: 'guard',
        label: 'Crossguard & Pommel',
        zone: 2,
        count: 1,
        weightShare: 0.23,
        allowedTags: ['trim_metal', 'metal', 'bone'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Counterweight & hand protection.',
      },
      {
        id: 'grip',
        label: 'Hilt Wrap',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'cloth', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Secures sweaty gauntlets in battle.',
      },
    ],
  },
  {
    id: 'tpl_greatsword',
    name: 'Two-Handed Greatsword',
    category: 'weapon',
    weaponKind: 'sword',
    twoHanded: true,
    description: 'Sweeping two-handed war blade delivering wide, crushing arcs (locks offhand).',
    baseDamage: 29,
    baseSpeed: 1.45,
    baseRange: 72,
    baseStamina: 15,
    baseCrit: 2.05,
    baseWeight: 4.2,
    mask: [
      '.............OOO',
      '............OAAO',
      '...........OA1AO',
      '..........OA11aO',
      '.........OA11aO.',
      '........OA11aO..',
      '.......OA11aO...',
      '......OA11aO....',
      '..OO.OA11aO.....',
      '.OB2OO11aO......',
      '..OB2222OO......',
      '...O33222BO.....',
      '..O3c3OOB2O.....',
      '.O3c3O..OO......',
      'OB22O...........',
      '.OOO............',
    ],
    slots: [
      {
        id: 'blade',
        label: 'Heavy Blade',
        zone: 1,
        count: 4,
        weightShare: 0.65,
        allowedTags: ['heavy_metal', 'metal'],
        defaultMaterialId: 'steel_ingot',
        hint: 'Long forged fuller blade.',
      },
      {
        id: 'guard',
        label: 'Wide Crossguard',
        zone: 2,
        count: 2,
        weightShare: 0.2,
        allowedTags: ['metal', 'trim_metal', 'arcane'],
        defaultMaterialId: 'bronze_ingot',
        hint: 'Broad quillons & heavy wheel pommel.',
      },
      {
        id: 'grip',
        label: 'Long Hilt Wrap',
        zone: 3,
        count: 2,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'fur', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Two-handed grip for leverage.',
      },
    ],
  },
  {
    id: 'tpl_hand_axe',
    name: 'Bearded Hand Axe',
    category: 'weapon',
    weaponKind: 'axe',
    twoHanded: false,
    description: 'Hooked one-handed war axe that cleaves right through heavy plate (+25% vs armored foes).',
    baseDamage: 20,
    baseSpeed: 1.9,
    baseRange: 52,
    baseStamina: 10,
    baseCrit: 1.95,
    baseWeight: 2.2,
    mask: [
      '................',
      '.......OOOO.....',
      '......OAA11O....',
      '.....OA1111aO...',
      '....OA11331aO...',
      '....OA11321O....',
      '....Oaa322O.....',
      '.....OO2b2O.....',
      '......O2bO......',
      '.....O2bO.......',
      '....O2bO........',
      '...O3cO.........',
      '..O3cO..........',
      '..O2bO..........',
      '...OO...........',
      '................',
    ],
    slots: [
      {
        id: 'head',
        label: 'Axe Head',
        zone: 1,
        count: 2,
        weightShare: 0.6,
        allowedTags: ['metal', 'heavy_metal', 'stone', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Cleaving forged bit.',
      },
      {
        id: 'haft',
        label: 'Timber Haft',
        zone: 2,
        count: 2,
        weightShare: 0.25,
        allowedTags: ['wood'],
        defaultMaterialId: 'wood',
        hint: 'Absorbs chop vibration.',
      },
      {
        id: 'binding',
        label: 'Collar & Wrap',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'hardware', 'leather', 'cord'],
        defaultMaterialId: 'leather_straps',
        hint: 'Secures head and lower grip.',
      },
    ],
  },
  {
    id: 'tpl_battleaxe',
    name: 'Two-Handed Battleaxe',
    category: 'weapon',
    weaponKind: 'axe',
    twoHanded: true,
    description: 'Devastating double-bit war axe built to split Crypt Knights and Ossuary Colossi.',
    baseDamage: 32,
    baseSpeed: 1.32,
    baseRange: 66,
    baseStamina: 16,
    baseCrit: 2.15,
    baseWeight: 4.8,
    mask: [
      '................',
      '...OOOO..OOOO...',
      '..OAA11OO11AAO..',
      '.OA1111331111AO.',
      '.OA111a33a111AO.',
      '.Oaa11O22O11aaO.',
      '..OOOOO2bOOOOO..',
      '......O2bO......',
      '......O2bO......',
      '......O2bO......',
      '......O3cO......',
      '......O3cO......',
      '......O2bO......',
      '......O3cO......',
      '......O2bO......',
      '.......OO.......',
    ],
    slots: [
      {
        id: 'head',
        label: 'Twin Axe Blades',
        zone: 1,
        count: 4,
        weightShare: 0.65,
        allowedTags: ['heavy_metal', 'metal'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Massive twin cleaving heads.',
      },
      {
        id: 'haft',
        label: 'Heavy Shaft',
        zone: 2,
        count: 2,
        weightShare: 0.2,
        allowedTags: ['wood'],
        defaultMaterialId: 'ironwood_log',
        hint: 'Hardwood shaft prevents snapping.',
      },
      {
        id: 'binding',
        label: 'Collar Binding',
        zone: 3,
        count: 2,
        weightShare: 0.15,
        allowedTags: ['hardware', 'strap', 'trim_metal'],
        defaultMaterialId: 'leather_straps',
        hint: 'Reinforces the eye and dual grips.',
      },
    ],
  },
  {
    id: 'tpl_war_mace',
    name: 'Flanged War Mace',
    category: 'weapon',
    weaponKind: 'mace',
    twoHanded: false,
    description: 'Heavy flanged crushing mace designed to stagger foes and dent steel helms.',
    baseDamage: 22,
    baseSpeed: 1.75,
    baseRange: 50,
    baseStamina: 11,
    baseCrit: 1.8,
    baseWeight: 2.8,
    mask: [
      '................',
      '...........OO...',
      '.........OOAAO..',
      '........OAA11AO.',
      '........OA1aa1O.',
      '.......O11a11aO.',
      '........Oa11aO..',
      '.......O33aaOO..',
      '......O2b3O.....',
      '.....O2bO.......',
      '....O2bO........',
      '...O3cO.........',
      '..O3cO..........',
      '.O3cO...........',
      '.O2O............',
      '..O.............',
    ],
    slots: [
      {
        id: 'head',
        label: 'Flanged Head',
        zone: 1,
        count: 2,
        weightShare: 0.62,
        allowedTags: ['metal', 'heavy_metal', 'stone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Heavier dense alloys hit harder.',
      },
      {
        id: 'shaft',
        label: 'Mace Shaft',
        zone: 2,
        count: 1,
        weightShare: 0.23,
        allowedTags: ['wood', 'metal'],
        defaultMaterialId: 'wood',
        hint: 'Timber or solid metal rod.',
      },
      {
        id: 'grip',
        label: 'Shock Grip',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'cloth'],
        defaultMaterialId: 'leather_straps',
        hint: 'Reduces hand fatigue on impact.',
      },
    ],
  },
  {
    id: 'tpl_spear',
    name: 'War Spear',
    category: 'weapon',
    weaponKind: 'spear',
    twoHanded: true,
    description: 'Long-reach thrusting polearm ideal for keeping wolves, spiders, and hounds at bay.',
    baseDamage: 21,
    baseSpeed: 1.85,
    baseRange: 80,
    baseStamina: 11,
    baseCrit: 2.0,
    baseWeight: 2.6,
    mask: [
      '.............OOO',
      '............OAAO',
      '...........OA1AO',
      '..........OA1aO.',
      '.........Oaa3O..',
      '.........O332O..',
      '........O2bOO...',
      '.......O2bO.....',
      '......O2bO......',
      '.....O2bO.......',
      '....O3cO........',
      '...O2bO.........',
      '..O2bO..........',
      '.O2bO...........',
      'O2bO............',
      'OO..............',
    ],
    slots: [
      {
        id: 'head',
        label: 'Spearhead',
        zone: 1,
        count: 2,
        weightShare: 0.55,
        allowedTags: ['metal', 'bone', 'stone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Leaf-shaped piercing point.',
      },
      {
        id: 'pole',
        label: 'Long Ash Pole',
        zone: 2,
        count: 3,
        weightShare: 0.3,
        allowedTags: ['wood'],
        defaultMaterialId: 'wood',
        hint: 'Sets reach balance and swing pace.',
      },
      {
        id: 'lashing',
        label: 'Socket Lashings',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'cord', 'hardware', 'trim_metal'],
        defaultMaterialId: 'leather_straps',
        hint: 'Binds spearhead tightly to shaft.',
      },
    ],
  },
  {
    id: 'tpl_bow',
    name: 'Recurve Warbow',
    category: 'weapon',
    weaponKind: 'bow',
    twoHanded: true,
    description: 'Flexible long-range bow loosing arrows across clearings; uses Arrow Bundles.',
    baseDamage: 19,
    baseSpeed: 1.65,
    baseRange: 270,
    baseStamina: 9,
    baseCrit: 2.15,
    baseWeight: 1.4,
    mask: [
      '................',
      '.....OOOO.......',
      '....OA112O......',
      '...OA1aO2O......',
      '...O1aO.2O......',
      '..OA1O..2O......',
      '..O33O..2O......',
      '..O3cO..2O......',
      '..O33O..2O......',
      '..O1aO..2O......',
      '...O1aO.2O......',
      '...Oa1aO2O......',
      '....Oaa12O......',
      '.....OOOO.......',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'limbs',
        label: 'Bow Limbs',
        zone: 1,
        count: 3,
        weightShare: 0.6,
        allowedTags: ['wood', 'bone'],
        defaultMaterialId: 'softwood_pine',
        hint: 'Pine for quick draw, Antler or Ironwood for high draw weight.',
      },
      {
        id: 'string',
        label: 'Bowstring',
        zone: 2,
        count: 2,
        weightShare: 0.25,
        allowedTags: ['cord', 'strap', 'cloth'],
        defaultMaterialId: 'flax_fiber',
        hint: 'Twisted linen or leather cord.',
      },
      {
        id: 'riser',
        label: 'Riser Grip',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['strap', 'leather', 'fur'],
        defaultMaterialId: 'leather_straps',
        hint: 'Steadies aim for crisp crits.',
      },
    ],
  },
  {
    id: 'tpl_crossbow',
    name: 'Heavy Crossbow',
    category: 'weapon',
    weaponKind: 'crossbow',
    twoHanded: true,
    description: 'High-draw arbalest punching heavy bolts through armor plating.',
    baseDamage: 27,
    baseSpeed: 1.18,
    baseRange: 300,
    baseStamina: 11,
    baseCrit: 2.25,
    baseWeight: 3.4,
    mask: [
      '................',
      '........OO......',
      '.......OA1O.....',
      '......OA1O3O....',
      '.....OA1O.3O....',
      '....OA1O..3O....',
      '..OOO1222232OO..',
      '.OB2222222222BO.',
      '..OOO1222232OO..',
      '....Oa1O..3O....',
      '.....Oa1O.3O....',
      '......Oa1O3O....',
      '.......Oa1O.....',
      '........OO......',
      '................',
      '................',
    ],
    slots: [
      {
        id: 'prod',
        label: 'Bow Prod',
        zone: 1,
        count: 2,
        weightShare: 0.55,
        allowedTags: ['metal', 'wood', 'bone'],
        defaultMaterialId: 'iron_ingot',
        hint: 'Steel/iron prod delivers devastating bolt velocity.',
      },
      {
        id: 'tiller',
        label: 'Tiller Stock',
        zone: 2,
        count: 2,
        weightShare: 0.28,
        allowedTags: ['wood'],
        defaultMaterialId: 'wood',
        hint: 'Carved wooden body and trigger channel.',
      },
      {
        id: 'string',
        label: 'Cord & Stirrup',
        zone: 3,
        count: 2,
        weightShare: 0.17,
        allowedTags: ['cord', 'strap', 'hardware'],
        defaultMaterialId: 'flax_fiber',
        hint: 'Heavy drawstring and loading loop.',
      },
    ],
  },
  {
    id: 'tpl_staff',
    name: 'Runic Quarterstaff',
    category: 'weapon',
    weaponKind: 'staff',
    twoHanded: true,
    description: 'Channeling staff combining sweeping reach with arcane focus (+2 Arcana when wielded).',
    baseDamage: 16,
    baseSpeed: 1.75,
    baseRange: 68,
    baseStamina: 9,
    baseCrit: 1.9,
    baseWeight: 2.0,
    mask: [
      '...........OOOO.',
      '..........OB22BO',
      '..........O2BB2O',
      '.........O3O22O.',
      '........O1a3OO..',
      '.......O1aO.....',
      '......OA1O......',
      '.....O3cO.......',
      '....O3cO........',
      '...OA1O.........',
      '..O1aO..........',
      '.O1aO...........',
      'OA1O............',
      'O2O.............',
      '.O..............',
      '................',
    ],
    slots: [
      {
        id: 'shaft',
        label: 'Staff Shaft',
        zone: 1,
        count: 3,
        weightShare: 0.42,
        allowedTags: ['wood'],
        defaultMaterialId: 'wood',
        hint: 'Seasoned timber conduit.',
      },
      {
        id: 'focus',
        label: 'Arcane Finial',
        zone: 2,
        count: 1,
        weightShare: 0.43,
        allowedTags: ['arcane', 'trim_metal', 'bone'],
        defaultMaterialId: 'runestone',
        hint: 'Channels arcane potency into strikes & spells.',
      },
      {
        id: 'wrap',
        label: 'Grip Binding',
        zone: 3,
        count: 1,
        weightShare: 0.15,
        allowedTags: ['cloth', 'strap', 'leather', 'cord'],
        defaultMaterialId: 'woven_cloth',
        hint: 'Inscribed handle wrap.',
      },
    ],
  },
];

export function getAllowedMaterialsForSlot(slot: TemplateSlotDef): ForgeMaterialSpec[] {
  return Object.values(FORGE_MATERIALS).filter((mat) =>
    slot.allowedTags.some((tag) => mat.tags.includes(tag))
  );
}

export function synthesizeModularSprite(
  template: ModularTemplate,
  selections: Record<string, string>
): PixelGrid16 {
  const zonePalettes: Record<1 | 2 | 3 | 4, { dark: string; main: string; hi: string }> = {
    1: FORGE_MATERIALS.iron_ingot.palette,
    2: FORGE_MATERIALS.bronze_ingot.palette,
    3: FORGE_MATERIALS.leather_straps.palette,
    4: FORGE_MATERIALS.woven_cloth.palette,
  };
  for (const slot of template.slots) {
    const matId = selections[slot.id] || slot.defaultMaterialId;
    const mat = FORGE_MATERIALS[matId];
    if (mat) zonePalettes[slot.zone] = mat.palette;
  }

  const grid: PixelGrid16 = new Array(256).fill('');
  for (let y = 0; y < 16; y++) {
    const row = template.mask[y] ?? '';
    for (let x = 0; x < 16; x++) {
      const ch = row[x] ?? '.';
      const idx = y * 16 + x;
      if (ch === '.' || ch === ' ') continue;
      if (ch === 'O') grid[idx] = '#141010';
      else if (ch === '1') grid[idx] = zonePalettes[1].main;
      else if (ch === 'a') grid[idx] = zonePalettes[1].dark;
      else if (ch === 'A') grid[idx] = zonePalettes[1].hi;
      else if (ch === '2') grid[idx] = zonePalettes[2].main;
      else if (ch === 'b') grid[idx] = zonePalettes[2].dark;
      else if (ch === 'B') grid[idx] = zonePalettes[2].hi;
      else if (ch === '3') grid[idx] = zonePalettes[3].main;
      else if (ch === 'c') grid[idx] = zonePalettes[3].dark;
      else if (ch === 'C') grid[idx] = zonePalettes[3].hi;
      else if (ch === '4') grid[idx] = zonePalettes[4].main;
      else if (ch === 'd') grid[idx] = zonePalettes[4].dark;
      else if (ch === 'D') grid[idx] = zonePalettes[4].hi;
    }
  }
  return grid;
}

export interface ModularCraftPreview {
  template: ModularTemplate;
  suggestedName: string;
  quality: CraftQuality;
  qualityLabel: string;
  qualityMult: number;
  forgeBonusPct: number;
  weight: number;
  durability: number;
  valueGold: number;
  primaryMaterial: WeaponMaterial;
  armorClass?: ArmorClassTier;
  // Weapon stats
  damage?: number;
  speed?: number;
  range?: number;
  staminaCost?: number;
  critMultiplier?: number;
  // Armor stats
  defense?: number;
  hpBonus?: number;
  warmthBonus?: number;
  arcanaBonus?: number;
  stealthBonus?: number;
  speedBonus?: number;
  carryBonus?: number;
  // Shield stats
  blockMitigation?: number;
  parryWindow?: number;
  armorBonus?: number;
  // Shared
  components: ForgedComponentEntry[];
  requiredTotals: Array<{ id: string; name: string; count: number }>;
  sprite: PixelGrid16;
}

export function determineForgeQuality(forgingSkill: number, smithProfLevel: number, avgRating: number): {
  quality: CraftQuality;
  label: string;
  mult: number;
} {
  const effectiveSkill = forgingSkill + smithProfLevel * 0.75 + (avgRating - 0.9) * 3;
  if (effectiveSkill >= 11) return { quality: 'masterwork', label: 'Masterwork', mult: 1.24 };
  if (effectiveSkill >= 6.5) return { quality: 'fine', label: 'Fine', mult: 1.12 };
  if (effectiveSkill >= 2.5) return { quality: 'standard', label: 'Standard', mult: 1.0 };
  return { quality: 'crude', label: 'Crude', mult: 0.9 };
}

export function previewModularCraft(
  template: ModularTemplate,
  selections: Record<string, string>,
  forgingSkill: number,
  smithProfLevel = 1
): ModularCraftPreview {
  const components: ForgedComponentEntry[] = [];
  const totalsMap = new Map<string, { id: string; name: string; count: number }>();

  let weightedDmg = 0;
  let weightedDef = 0;
  let totalWeight = template.baseWeight;
  let speedModSum = 0;
  let critModSum = 0;
  let durSum = 0;
  let warmthSum = 0;
  let arcanaSum = 0;
  let stealthSum = 0;
  let hpSum = 0;
  let carrySum = 0;
  let matValue = 0;

  let primarySpec: ForgeMaterialSpec = FORGE_MATERIALS.iron_ingot;
  let secondarySpec: ForgeMaterialSpec | null = null;

  for (let idx = 0; idx < template.slots.length; idx++) {
    const slot = template.slots[idx];
    const chosenId = selections[slot.id] || slot.defaultMaterialId;
    const spec = FORGE_MATERIALS[chosenId] ?? FORGE_MATERIALS[slot.defaultMaterialId] ?? FORGE_MATERIALS.iron_ingot;
    if (idx === 0) primarySpec = spec;
    if (idx === 1) secondarySpec = spec;

    components.push({
      slotId: slot.id,
      slotLabel: slot.label,
      materialId: spec.id,
      materialName: spec.name,
      count: slot.count,
    });
    const prev = totalsMap.get(spec.id);
    if (prev) prev.count += slot.count;
    else totalsMap.set(spec.id, { id: spec.id, name: spec.name, count: slot.count });

    weightedDmg += spec.damageRating * slot.weightShare;
    weightedDef += spec.defenseRating * slot.weightShare;
    totalWeight += spec.weightPerUnit * slot.count;
    speedModSum += spec.speedMod * slot.weightShare;
    critModSum += spec.critMod * slot.weightShare;
    durSum += spec.durabilityRating * slot.weightShare;
    warmthSum += spec.warmth * (slot.weightShare >= 0.35 ? 1.15 : 0.75);
    arcanaSum += spec.arcana * (slot.weightShare >= 0.35 ? 1.1 : 0.65);
    stealthSum += spec.stealth * slot.weightShare;
    hpSum += spec.hpBonus * slot.weightShare;
    carrySum += spec.carryBonus * (template.armorSlot === 'belt' ? 2.2 : 0.35);
    matValue += spec.valueCopper * slot.count;
  }

  const skillBonus = 1 + Math.max(0, forgingSkill - 1) * 0.045 + Math.max(0, smithProfLevel - 1) * 0.03;
  const avgRating = template.category === 'weapon' ? weightedDmg : weightedDef;
  const qual = determineForgeQuality(forgingSkill, smithProfLevel, avgRating);
  const totalMult = skillBonus * qual.mult;
  const weight = Number(Math.max(0.1, totalWeight).toFixed(1));
  const durability = Math.max(30, Math.round(durSum * (0.9 + forgingSkill * 0.05) * qual.mult));
  const valueGold = Math.max(15, Math.round((matValue * 1.45 + 14) * totalMult));

  const trimWord =
    secondarySpec && secondarySpec.id !== primarySpec.id && secondarySpec.tags.includes('trim_metal')
      ? `${secondarySpec.shortName}-Trimmed `
      : '';
  const suggestedName = `${qual.quality === 'masterwork' ? 'Masterwork ' : ''}${trimWord}${primarySpec.shortName} ${template.name}`.trim();

  const sprite = synthesizeModularSprite(template, selections);
  const base: ModularCraftPreview = {
    template,
    suggestedName,
    quality: qual.quality,
    qualityLabel: qual.label,
    qualityMult: qual.mult,
    forgeBonusPct: Math.round((totalMult - 1) * 100),
    weight,
    durability,
    valueGold,
    primaryMaterial: primarySpec.weaponMaterial,
    components,
    requiredTotals: Array.from(totalsMap.values()),
    sprite,
  };

  if (template.category === 'weapon') {
    const rawDmg = (template.baseDamage ?? 16) * weightedDmg * totalMult;
    const rawSpd = (template.baseSpeed ?? 1.8) * (1 + speedModSum + Math.min(0.12, (forgingSkill - 1) * 0.01));
    const rawCrit = (template.baseCrit ?? 1.85) + critModSum + (qual.quality === 'masterwork' ? 0.15 : 0);
    return {
      ...base,
      damage: Math.max(6, Math.round(rawDmg)),
      speed: Number(Math.max(0.85, Math.min(3.5, rawSpd)).toFixed(2)),
      range: template.baseRange ?? 54,
      staminaCost: Math.max(4, Math.round((template.baseStamina ?? 9) + (weight - template.baseWeight - 3) * 0.45)),
      critMultiplier: Number(Math.max(1.5, rawCrit).toFixed(2)),
    };
  }

  if (template.category === 'shield') {
    const rawBlock = (template.baseBlock ?? 0.48) + (weightedDef - 0.85) * 0.18 + (totalMult - 1) * 0.14;
    const rawParry = (template.baseParry ?? 0.28) + speedModSum * 0.4 + (qual.quality === 'masterwork' ? 0.05 : 0);
    const rawArmor = (template.baseDefense ?? 4) * weightedDef * totalMult;
    return {
      ...base,
      blockMitigation: Number(Math.max(0.32, Math.min(0.86, rawBlock)).toFixed(2)),
      parryWindow: Number(Math.max(0.18, Math.min(0.55, rawParry)).toFixed(2)),
      armorBonus: Math.max(2, Math.round(rawArmor)),
    };
  }

  // Armor
  const slot = template.armorSlot ?? 'chest';
  const armorClass = classifyArmorClass(slot, weight, primarySpec.densityClass);
  const acMeta = ARMOR_CLASS_META[armorClass];
  const rawDef = (template.baseDefense ?? 6) * weightedDef * totalMult;
  const rawHp = ((template.baseHp ?? 10) + hpSum) * (0.88 + (totalMult - 0.9) * 0.7);
  const speedBonus = Math.round(
    (slot === 'boots' ? 6 : 0) + acMeta.speedDelta + speedModSum * 18
  );
  const stealthBonus = Math.round(acMeta.stealthDelta + stealthSum * 1.4);
  const warmthBonus = Math.max(0, Math.round(warmthSum));
  const arcanaBonus = Math.max(0, Math.round(arcanaSum + (armorClass === 'cloth' ? 2 : 0)));
  const carryBonus = Math.max(0, Math.round(carrySum + (slot === 'belt' ? 14 : 0)));

  return {
    ...base,
    armorClass,
    defense: Math.max(1, Math.round(rawDef)),
    hpBonus: Math.max(0, Math.round(rawHp)),
    warmthBonus,
    arcanaBonus,
    stealthBonus,
    speedBonus,
    carryBonus,
  };
}

export function createForgedWeapon(
  preview: ModularCraftPreview,
  customName: string,
  crafter: { name: string; level: number; town: string; day: number }
): WeaponDef {
  return {
    id: `wep_mod_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName.trim() || preview.suggestedName,
    kind: preview.template.weaponKind ?? 'sword',
    material: preview.primaryMaterial,
    twoHanded: preview.template.twoHanded,
    damage: preview.damage ?? 14,
    speed: preview.speed ?? 1.8,
    range: preview.range ?? 54,
    staminaCost: preview.staminaCost ?? 9,
    critMultiplier: preview.critMultiplier ?? 1.85,
    weight: preview.weight,
    quality: preview.quality,
    valueGold: preview.valueGold,
    sprite: [...preview.sprite],
    crafted: true,
    templateId: preview.template.id,
    templateName: preview.template.name,
    components: preview.components.map((c) => ({ ...c })),
    durability: preview.durability,
    maxDurability: preview.durability,
    craftHistory: {
      craftedBy: crafter.name,
      qualityLabel: preview.qualityLabel,
      originTown: crafter.town,
      crafterLevel: crafter.level,
      material: preview.components.map((c) => c.materialName.replace(' Ingot', '')).join(' / '),
      craftedDay: crafter.day,
    },
  };
}

export function createForgedArmor(
  preview: ModularCraftPreview,
  customName: string,
  crafter: { name: string; level: number; town: string; day: number }
): ArmorDef {
  return {
    id: `arm_mod_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName.trim() || preview.suggestedName,
    slot: preview.template.armorSlot ?? 'chest',
    material: preview.primaryMaterial,
    armorClass: preview.armorClass,
    defense: preview.defense ?? 4,
    hpBonus: preview.hpBonus ?? 6,
    arcanaBonus: preview.arcanaBonus ?? 0,
    stealthBonus: preview.stealthBonus ?? 0,
    speedBonus: preview.speedBonus ?? 0,
    carryBonus: preview.carryBonus ?? 0,
    warmthBonus: preview.warmthBonus ?? 0,
    weight: preview.weight,
    quality: preview.quality,
    valueGold: preview.valueGold,
    sprite: [...preview.sprite],
    crafted: true,
    templateId: preview.template.id,
    templateName: preview.template.name,
    components: preview.components.map((c) => ({ ...c })),
    durability: preview.durability,
    maxDurability: preview.durability,
    craftHistory: {
      craftedBy: crafter.name,
      qualityLabel: preview.qualityLabel,
      originTown: crafter.town,
      crafterLevel: crafter.level,
      material: preview.components.map((c) => c.materialName.replace(' Ingot', '')).join(' / '),
      craftedDay: crafter.day,
    },
  };
}

export function createForgedShield(
  preview: ModularCraftPreview,
  customName: string,
  crafter: { name: string; level: number; town: string; day: number }
): ShieldDef {
  return {
    id: `shd_mod_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName.trim() || preview.suggestedName,
    material: preview.primaryMaterial,
    blockMitigation: preview.blockMitigation ?? 0.5,
    parryWindow: preview.parryWindow ?? 0.28,
    armorBonus: preview.armorBonus ?? 4,
    weight: preview.weight,
    quality: preview.quality,
    valueGold: preview.valueGold,
    sprite: [...preview.sprite],
    crafted: true,
    templateId: preview.template.id,
    templateName: preview.template.name,
    components: preview.components.map((c) => ({ ...c })),
    durability: preview.durability,
    maxDurability: preview.durability,
    craftHistory: {
      craftedBy: crafter.name,
      qualityLabel: preview.qualityLabel,
      originTown: crafter.town,
      crafterLevel: crafter.level,
      material: preview.components.map((c) => c.materialName.replace(' Ingot', '')).join(' / '),
      craftedDay: crafter.day,
    },
  };
}

import {
  ArmorDef,
  BackpackId,
  CaravanEscort,
  CharacterSave,
  CraftQuality,
  FactionId,
  MountId,
  SettlementEconomy,
  ShieldDef,
  StrongholdMarker,
  SupplyRequest,
  TileType,
  TownInfo,
  TownSpecialization,
  TradeCaravan,
  WeaponDef,
  WeatherType,
  WorldNPC,
  WorldSave,
} from '../types/game';
import { getFactionStanding, getSeasonForDay, SEASON_META } from './catalog';
import { isLanguageStudyItem, LANGUAGE_STUDY_ITEMS } from './languages';

export interface BlueprintDef {
  id: string;
  name: string;
  teacherOccupation: 'blacksmith' | 'scholar' | 'elder' | 'miller' | 'merchant';
  requiredFaction: FactionId;
  requiredRep: number;
  studyGold: number;
  description: string;
}

export const BLUEPRINT_DEFS: Record<string, BlueprintDef> = {
  bp_runesteel: {
    id: 'bp_runesteel',
    name: 'Runesteel Metallurgy',
    teacherOccupation: 'blacksmith',
    requiredFaction: 'hearthwardens',
    requiredRep: 30,
    studyGold: 5500,
    description: 'Unlocks Runesteel smelting and forging Runesteel/Blightbone weapons & armor.',
  },
  bp_siege_masonry: {
    id: 'bp_siege_masonry',
    name: 'Bastion Siege Masonry',
    teacherOccupation: 'elder',
    requiredFaction: 'hearthwardens',
    requiredRep: 30,
    studyGold: 4500,
    description: 'Unlocks Sentry Brazier Towers and fortified Stone Roof construction.',
  },
  bp_arcane_alchemy: {
    id: 'bp_arcane_alchemy',
    name: 'Aether Distillation',
    teacherOccupation: 'scholar',
    requiredFaction: 'ashen_order',
    requiredRep: 25,
    studyGold: 5000,
    description: 'Unlocks Arcane Lecterns, Aether Mana Vials, and arcane bolt weaving.',
  },
  bp_expedition_pack: {
    id: 'bp_expedition_pack',
    name: 'Expedition Saddlery',
    teacherOccupation: 'merchant',
    requiredFaction: 'guild',
    requiredRep: 30,
    studyGold: 4000,
    description: 'Unlocks Heavy Rucksacks, Warhorse tack, and long-haul caravan contracts.',
  },
};

export interface MarketItemMeta {
  id: string;
  baseValue: number;
  targetStock: number;
  category: 'raw' | 'food' | 'processed' | 'tool' | 'structure' | 'medical' | 'arcane';
  producedBy: TownSpecialization[];
  consumedBy: TownSpecialization[];
  requiredRep?: number;
  requiredGuildPoints?: number;
  requiredBlueprint?: string;
}

export const MARKET_ITEM_META: Record<string, MarketItemMeta> = {
  wood: {
    id: 'wood',
    baseValue: 3,
    targetStock: 18,
    category: 'raw',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  stone: {
    id: 'stone',
    baseValue: 4,
    targetStock: 14,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill', 'marsh_apothecary'],
  },
  iron_ore: {
    id: 'iron_ore',
    baseValue: 7,
    targetStock: 10,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  iron_ingot: {
    id: 'iron_ingot',
    baseValue: 16,
    targetStock: 8,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill', 'marsh_apothecary'],
  },
  runestone: {
    id: 'runestone',
    baseValue: 26,
    targetStock: 4,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge'],
    requiredRep: 20,
  },
  runesteel_ingot: {
    id: 'runesteel_ingot',
    baseValue: 48,
    targetStock: 3,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
    requiredRep: 40,
    requiredBlueprint: 'bp_runesteel',
  },
  shadow_herb: {
    id: 'shadow_herb',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  arcane_powder: {
    id: 'arcane_powder',
    baseValue: 15,
    targetStock: 6,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 15,
  },
  bone_shard: {
    id: 'bone_shard',
    baseValue: 4,
    targetStock: 12,
    category: 'raw',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  wheat_grain: {
    id: 'wheat_grain',
    baseValue: 3,
    targetStock: 18,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge', 'marsh_apothecary'],
  },
  fine_flour: {
    id: 'fine_flour',
    baseValue: 7,
    targetStock: 12,
    category: 'processed',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge', 'marsh_apothecary'],
  },
  wool: {
    id: 'wool',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  woven_cloth: {
    id: 'woven_cloth',
    baseValue: 16,
    targetStock: 6,
    category: 'processed',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  animal_fat: {
    id: 'animal_fat',
    baseValue: 6,
    targetStock: 8,
    category: 'raw',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  wolf_pelt: {
    id: 'wolf_pelt',
    baseValue: 18,
    targetStock: 6,
    category: 'raw',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  antler_horn: {
    id: 'antler_horn',
    baseValue: 22,
    targetStock: 4,
    category: 'raw',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
  },
  fang_trophy: {
    id: 'fang_trophy',
    baseValue: 16,
    targetStock: 5,
    category: 'raw',
    producedBy: [],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  berries: {
    id: 'berries',
    baseValue: 3,
    targetStock: 14,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  raw_fish: {
    id: 'raw_fish',
    baseValue: 5,
    targetStock: 10,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  raw_pike: {
    id: 'raw_pike',
    baseValue: 7,
    targetStock: 8,
    category: 'raw',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  raw_perch: {
    id: 'raw_perch',
    baseValue: 6,
    targetStock: 8,
    category: 'raw',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  raw_carp: {
    id: 'raw_carp',
    baseValue: 6,
    targetStock: 8,
    category: 'raw',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  grilled_fish: {
    id: 'grilled_fish',
    baseValue: 13,
    targetStock: 6,
    category: 'food',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  smoked_fish: {
    id: 'smoked_fish',
    baseValue: 10,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  dried_fish: {
    id: 'dried_fish',
    baseValue: 9,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  raw_meat: {
    id: 'raw_meat',
    baseValue: 6,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  roast_meat: {
    id: 'roast_meat',
    baseValue: 15,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  cured_jerky: {
    id: 'cured_jerky',
    baseValue: 17,
    targetStock: 8,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  warmth_balm: {
    id: 'warmth_balm',
    baseValue: 14,
    targetStock: 6,
    category: 'medical',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  spoiled_food: {
    id: 'spoiled_food',
    baseValue: 1,
    targetStock: 2,
    category: 'raw',
    producedBy: [],
    consumedBy: ['agrarian_mill'],
  },
  egg: {
    id: 'egg',
    baseValue: 4,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  bread: {
    id: 'bread',
    baseValue: 13,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  healing_salve: {
    id: 'healing_salve',
    baseValue: 22,
    targetStock: 5,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  mana_vial: {
    id: 'mana_vial',
    baseValue: 28,
    targetStock: 4,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 20,
    requiredBlueprint: 'bp_arcane_alchemy',
  },
  arrow_bundle: {
    id: 'arrow_bundle',
    baseValue: 3,
    targetStock: 30,
    category: 'tool',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  bolt_bundle: {
    id: 'bolt_bundle',
    baseValue: 4,
    targetStock: 24,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'marsh_apothecary'],
    requiredGuildPoints: 15,
  },
  wheat_seed: {
    id: 'wheat_seed',
    baseValue: 4,
    targetStock: 14,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  sunroot_seed: {
    id: 'sunroot_seed',
    baseValue: 6,
    targetStock: 8,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  nightshade_seed: {
    id: 'nightshade_seed',
    baseValue: 8,
    targetStock: 6,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 15,
  },
  torch_post: {
    id: 'torch_post',
    baseValue: 8,
    targetStock: 8,
    category: 'structure',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['marsh_apothecary'],
  },
  campfire: {
    id: 'campfire',
    baseValue: 10,
    targetStock: 5,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  wood_wall: {
    id: 'wood_wall',
    baseValue: 7,
    targetStock: 10,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  wood_palisade: {
    id: 'wood_palisade',
    baseValue: 8,
    targetStock: 10,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  stone_wall: {
    id: 'stone_wall',
    baseValue: 12,
    targetStock: 8,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  wood_roof: {
    id: 'wood_roof',
    baseValue: 8,
    targetStock: 8,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  stone_roof: {
    id: 'stone_roof',
    baseValue: 13,
    targetStock: 6,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: [],
    requiredBlueprint: 'bp_siege_masonry',
  },
  cobble_path: {
    id: 'cobble_path',
    baseValue: 6,
    targetStock: 12,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  wood_bridge: {
    id: 'wood_bridge',
    baseValue: 10,
    targetStock: 6,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  bed: {
    id: 'bed',
    baseValue: 26,
    targetStock: 3,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  wood_table: {
    id: 'wood_table',
    baseValue: 14,
    targetStock: 4,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: [],
  },
  deed_sign: {
    id: 'deed_sign',
    baseValue: 18,
    targetStock: 4,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: [],
  },
  profession_sign: {
    id: 'profession_sign',
    baseValue: 12,
    targetStock: 5,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  town_gate: {
    id: 'town_gate',
    baseValue: 28,
    targetStock: 3,
    category: 'structure',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  repair_hammer: {
    id: 'repair_hammer',
    baseValue: 18,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  axe: {
    id: 'axe',
    baseValue: 16,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  pickaxe: {
    id: 'pickaxe',
    baseValue: 20,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  hoe: {
    id: 'hoe',
    baseValue: 14,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  shovel: {
    id: 'shovel',
    baseValue: 16,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  fishing_rod: {
    id: 'fishing_rod',
    baseValue: 12,
    targetStock: 3,
    category: 'tool',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: [],
  },
  fishing_bait: {
    id: 'fishing_bait',
    baseValue: 2,
    targetStock: 12,
    category: 'processed',
    producedBy: [],
    consumedBy: [],
  },
  stronghold_banner: {
    id: 'stronghold_banner',
    baseValue: 34,
    targetStock: 2,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: [],
    requiredRep: 20,
  },
  copper_ore: {
    id: 'copper_ore',
    baseValue: 5,
    targetStock: 12,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  copper_ingot: {
    id: 'copper_ingot',
    baseValue: 11,
    targetStock: 8,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  coal_ore: {
    id: 'coal_ore',
    baseValue: 6,
    targetStock: 12,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  silver_ore: {
    id: 'silver_ore',
    baseValue: 16,
    targetStock: 5,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary'],
    requiredRep: 15,
  },
  silver_ingot: {
    id: 'silver_ingot',
    baseValue: 32,
    targetStock: 4,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
    requiredRep: 20,
  },
  bronze_ingot: {
    id: 'bronze_ingot',
    baseValue: 18,
    targetStock: 8,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  steel_ingot: {
    id: 'steel_ingot',
    baseValue: 28,
    targetStock: 6,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
    requiredRep: 10,
  },
  raw_gem: {
    id: 'raw_gem',
    baseValue: 38,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
    requiredRep: 25,
  },
  softwood_pine: {
    id: 'softwood_pine',
    baseValue: 4,
    targetStock: 14,
    category: 'raw',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  ironwood_log: {
    id: 'ironwood_log',
    baseValue: 9,
    targetStock: 8,
    category: 'raw',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  pine_resin: {
    id: 'pine_resin',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['agrarian_mill', 'mining_forge'],
  },
  reeds: {
    id: 'reeds',
    baseValue: 3,
    targetStock: 14,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['agrarian_mill', 'hearth_trade'],
  },
  slate_stone: {
    id: 'slate_stone',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  river_clay: {
    id: 'river_clay',
    baseValue: 4,
    targetStock: 12,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  fired_brick: {
    id: 'fired_brick',
    baseValue: 9,
    targetStock: 10,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  brick_wall: {
    id: 'brick_wall',
    baseValue: 14,
    targetStock: 8,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  wood_fence: {
    id: 'wood_fence',
    baseValue: 5,
    targetStock: 10,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  pen_gate: {
    id: 'pen_gate',
    baseValue: 9,
    targetStock: 4,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  sunleaf_herb: {
    id: 'sunleaf_herb',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
  },
  mire_cap: {
    id: 'mire_cap',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  glowcap_mushroom: {
    id: 'glowcap_mushroom',
    baseValue: 12,
    targetStock: 6,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  flax_fiber: {
    id: 'flax_fiber',
    baseValue: 5,
    targetStock: 12,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  flax_seed: {
    id: 'flax_seed',
    baseValue: 5,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  milk: {
    id: 'milk',
    baseValue: 5,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  cheese: {
    id: 'cheese',
    baseValue: 14,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge', 'marsh_apothecary'],
  },
  raw_hide: {
    id: 'raw_hide',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  cured_leather: {
    id: 'cured_leather',
    baseValue: 16,
    targetStock: 6,
    category: 'processed',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  leather_straps: {
    id: 'leather_straps',
    baseValue: 6,
    targetStock: 12,
    category: 'processed',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  feathers: {
    id: 'feathers',
    baseValue: 3,
    targetStock: 16,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  mushroom_stew: {
    id: 'mushroom_stew',
    baseValue: 18,
    targetStock: 5,
    category: 'food',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  antidote_tonic: {
    id: 'antidote_tonic',
    baseValue: 26,
    targetStock: 4,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  glowcap_elixir: {
    id: 'glowcap_elixir',
    baseValue: 32,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 15,
  },
  winter_cabbage: {
    id: 'winter_cabbage',
    baseValue: 5,
    targetStock: 12,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  garlic_bulb: {
    id: 'garlic_bulb',
    baseValue: 5,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  crimson_poppy: {
    id: 'crimson_poppy',
    baseValue: 8,
    targetStock: 8,
    category: 'medical',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  mandrake_root: {
    id: 'mandrake_root',
    baseValue: 18,
    targetStock: 4,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 10,
  },
  cabbage_seed: {
    id: 'cabbage_seed',
    baseValue: 4,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  garlic_seed: {
    id: 'garlic_seed',
    baseValue: 5,
    targetStock: 8,
    category: 'raw',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  poppy_seed: {
    id: 'poppy_seed',
    baseValue: 6,
    targetStock: 8,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  mandrake_seed: {
    id: 'mandrake_seed',
    baseValue: 12,
    targetStock: 4,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
    requiredRep: 15,
  },
  salted_rations: {
    id: 'salted_rations',
    baseValue: 18,
    targetStock: 8,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  pickled_greens: {
    id: 'pickled_greens',
    baseValue: 15,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  garlic_broth: {
    id: 'garlic_broth',
    baseValue: 19,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  chirurgeon_poultice: {
    id: 'chirurgeon_poultice',
    baseValue: 30,
    targetStock: 4,
    category: 'medical',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  mandrake_elixir: {
    id: 'mandrake_elixir',
    baseValue: 38,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
    requiredRep: 15,
  },
  salting_barrel: {
    id: 'salting_barrel',
    baseValue: 18,
    targetStock: 3,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  market_stall: {
    id: 'market_stall',
    baseValue: 26,
    targetStock: 2,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: [],
  },
  bookshelf: {
    id: 'bookshelf',
    baseValue: 20,
    targetStock: 3,
    category: 'structure',
    producedBy: ['hearth_trade'],
    consumedBy: [],
  },
  oak_bench: {
    id: 'oak_bench',
    baseValue: 10,
    targetStock: 4,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  butcher_block: {
    id: 'butcher_block',
    baseValue: 22,
    targetStock: 2,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  deer_carcass: {
    id: 'deer_carcass',
    baseValue: 18,
    targetStock: 4,
    category: 'raw',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  boar_carcass: {
    id: 'boar_carcass',
    baseValue: 21,
    targetStock: 4,
    category: 'raw',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  pork_carcass: {
    id: 'pork_carcass',
    baseValue: 19,
    targetStock: 4,
    category: 'raw',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  hare_carcass: {
    id: 'hare_carcass',
    baseValue: 9,
    targetStock: 6,
    category: 'raw',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  fowl_carcass: {
    id: 'fowl_carcass',
    baseValue: 8,
    targetStock: 6,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  beef_carcass: {
    id: 'beef_carcass',
    baseValue: 28,
    targetStock: 3,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  mutton_carcass: {
    id: 'mutton_carcass',
    baseValue: 18,
    targetStock: 4,
    category: 'raw',
    producedBy: ['agrarian_mill', 'mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  wolf_carcass: {
    id: 'wolf_carcass',
    baseValue: 22,
    targetStock: 3,
    category: 'raw',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  bear_carcass: {
    id: 'bear_carcass',
    baseValue: 34,
    targetStock: 2,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  croc_carcass: {
    id: 'croc_carcass',
    baseValue: 24,
    targetStock: 2,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  raw_venison: {
    id: 'raw_venison',
    baseValue: 8,
    targetStock: 8,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  raw_boar: {
    id: 'raw_boar',
    baseValue: 8,
    targetStock: 7,
    category: 'food',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  raw_pork: {
    id: 'raw_pork',
    baseValue: 7,
    targetStock: 8,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  raw_beef: {
    id: 'raw_beef',
    baseValue: 10,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  raw_mutton: {
    id: 'raw_mutton',
    baseValue: 8,
    targetStock: 8,
    category: 'food',
    producedBy: ['agrarian_mill', 'mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  raw_poultry: {
    id: 'raw_poultry',
    baseValue: 6,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  roast_venison: {
    id: 'roast_venison',
    baseValue: 19,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  roast_boar: {
    id: 'roast_boar',
    baseValue: 20,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  roast_pork: {
    id: 'roast_pork',
    baseValue: 18,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  smoked_boar_ham: {
    id: 'smoked_boar_ham',
    baseValue: 23,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill', 'marsh_apothecary'],
  },
  smoked_pork_ham: {
    id: 'smoked_pork_ham',
    baseValue: 21,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  seared_steak: {
    id: 'seared_steak',
    baseValue: 24,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  mutton_stew: {
    id: 'mutton_stew',
    baseValue: 22,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  herb_roast_fowl: {
    id: 'herb_roast_fowl',
    baseValue: 15,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  bone_meal: {
    id: 'bone_meal',
    baseValue: 9,
    targetStock: 8,
    category: 'arcane',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  antler_powder: {
    id: 'antler_powder',
    baseValue: 14,
    targetStock: 5,
    category: 'arcane',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  grilled_pike: {
    id: 'grilled_pike',
    baseValue: 16,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  grilled_perch: {
    id: 'grilled_perch',
    baseValue: 14,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  grilled_carp: {
    id: 'grilled_carp',
    baseValue: 14,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  smoked_pike: {
    id: 'smoked_pike',
    baseValue: 13,
    targetStock: 5,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  smoked_perch: {
    id: 'smoked_perch',
    baseValue: 11,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  smoked_carp: {
    id: 'smoked_carp',
    baseValue: 11,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  dried_pike: {
    id: 'dried_pike',
    baseValue: 12,
    targetStock: 5,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  dried_perch: {
    id: 'dried_perch',
    baseValue: 10,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  dried_carp: {
    id: 'dried_carp',
    baseValue: 10,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  smoked_venison_jerky: {
    id: 'smoked_venison_jerky',
    baseValue: 20,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  smoked_beef_jerky: {
    id: 'smoked_beef_jerky',
    baseValue: 23,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  smoked_mutton_jerky: {
    id: 'smoked_mutton_jerky',
    baseValue: 20,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  smoked_fowl_strips: {
    id: 'smoked_fowl_strips',
    baseValue: 16,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  dried_venison: {
    id: 'dried_venison',
    baseValue: 19,
    targetStock: 6,
    category: 'processed',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  dried_meat: {
    id: 'dried_meat',
    baseValue: 16,
    targetStock: 7,
    category: 'processed',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  dried_fowl: {
    id: 'dried_fowl',
    baseValue: 15,
    targetStock: 7,
    category: 'processed',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  dried_boar: {
    id: 'dried_boar',
    baseValue: 18,
    targetStock: 6,
    category: 'processed',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  dried_pork: {
    id: 'dried_pork',
    baseValue: 17,
    targetStock: 6,
    category: 'processed',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  salt_cured_venison: {
    id: 'salt_cured_venison',
    baseValue: 21,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  salt_cured_boar: {
    id: 'salt_cured_boar',
    baseValue: 20,
    targetStock: 6,
    category: 'food',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  salt_cured_pork: {
    id: 'salt_cured_pork',
    baseValue: 19,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  salt_cured_beef: {
    id: 'salt_cured_beef',
    baseValue: 24,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  salt_cured_mutton: {
    id: 'salt_cured_mutton',
    baseValue: 20,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  brine_cured_trout: {
    id: 'brine_cured_trout',
    baseValue: 15,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  brine_cured_pike: {
    id: 'brine_cured_pike',
    baseValue: 18,
    targetStock: 5,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  brine_cured_perch: {
    id: 'brine_cured_perch',
    baseValue: 16,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  brine_cured_carp: {
    id: 'brine_cured_carp',
    baseValue: 16,
    targetStock: 6,
    category: 'processed',
    producedBy: [],
    consumedBy: ['hearth_trade'],
  },
  bakery_oven: {
    id: 'bakery_oven',
    baseValue: 22,
    targetStock: 2,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  garlic_flatbread: {
    id: 'garlic_flatbread',
    baseValue: 16,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  berry_tart: {
    id: 'berry_tart',
    baseValue: 17,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['marsh_apothecary'],
  },
  cheese_pastry: {
    id: 'cheese_pastry',
    baseValue: 20,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  meat_pie: {
    id: 'meat_pie',
    baseValue: 24,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  venison_pasty: {
    id: 'venison_pasty',
    baseValue: 25,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  boar_pasty: {
    id: 'boar_pasty',
    baseValue: 26,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  pork_pie: {
    id: 'pork_pie',
    baseValue: 24,
    targetStock: 4,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  boar_sausage: {
    id: 'boar_sausage',
    baseValue: 21,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  honeycomb: {
    id: 'honeycomb',
    baseValue: 11,
    targetStock: 8,
    category: 'raw',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  honey_jar: {
    id: 'honey_jar',
    baseValue: 18,
    targetStock: 7,
    category: 'processed',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  beeswax: {
    id: 'beeswax',
    baseValue: 12,
    targetStock: 8,
    category: 'processed',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  beeswax_candle: {
    id: 'beeswax_candle',
    baseValue: 16,
    targetStock: 8,
    category: 'processed',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  barley_grain: {
    id: 'barley_grain',
    baseValue: 6,
    targetStock: 16,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  barley_seed: {
    id: 'barley_seed',
    baseValue: 6,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  barley_malt: {
    id: 'barley_malt',
    baseValue: 11,
    targetStock: 10,
    category: 'processed',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  wild_hops: {
    id: 'wild_hops',
    baseValue: 8,
    targetStock: 10,
    category: 'raw',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  hops_seed: {
    id: 'hops_seed',
    baseValue: 7,
    targetStock: 8,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  ceramic_crock: {
    id: 'ceramic_crock',
    baseValue: 10,
    targetStock: 9,
    category: 'processed',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill', 'marsh_apothecary'],
  },
  table_ale: {
    id: 'table_ale',
    baseValue: 14,
    targetStock: 9,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  tavern_ale: {
    id: 'tavern_ale',
    baseValue: 20,
    targetStock: 8,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  honey_mead: {
    id: 'honey_mead',
    baseValue: 24,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  spiced_mead: {
    id: 'spiced_mead',
    baseValue: 30,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  berry_cider: {
    id: 'berry_cider',
    baseValue: 16,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  chamomile_herb: {
    id: 'chamomile_herb',
    baseValue: 8,
    targetStock: 10,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  chamomile_seed: {
    id: 'chamomile_seed',
    baseValue: 8,
    targetStock: 8,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  yarrow_herb: {
    id: 'yarrow_herb',
    baseValue: 9,
    targetStock: 9,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  willow_bark: {
    id: 'willow_bark',
    baseValue: 9,
    targetStock: 8,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  lavender_herb: {
    id: 'lavender_herb',
    baseValue: 10,
    targetStock: 8,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  chamomile_tea: {
    id: 'chamomile_tea',
    baseValue: 16,
    targetStock: 6,
    category: 'medical',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  willow_draught: {
    id: 'willow_draught',
    baseValue: 22,
    targetStock: 5,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  yarrow_poultice: {
    id: 'yarrow_poultice',
    baseValue: 24,
    targetStock: 5,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  lavender_perfume: {
    id: 'lavender_perfume',
    baseValue: 28,
    targetStock: 4,
    category: 'processed',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['hearth_trade'],
  },
  linen_bandage: {
    id: 'linen_bandage',
    baseValue: 14,
    targetStock: 8,
    category: 'medical',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge'],
  },
  sickle: {
    id: 'sickle',
    baseValue: 22,
    targetStock: 3,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['agrarian_mill'],
  },
  hunting_trap: {
    id: 'hunting_trap',
    baseValue: 24,
    targetStock: 4,
    category: 'tool',
    producedBy: ['mining_forge', 'hearth_trade'],
    consumedBy: ['agrarian_mill'],
  },
  repair_kit: {
    id: 'repair_kit',
    baseValue: 26,
    targetStock: 4,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  iron_lantern: {
    id: 'iron_lantern',
    baseValue: 24,
    targetStock: 4,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'marsh_apothecary'],
  },
  charcoal: {
    id: 'charcoal',
    baseValue: 8,
    targetStock: 14,
    category: 'processed',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  lime_mortar: {
    id: 'lime_mortar',
    baseValue: 10,
    targetStock: 10,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  clay_roof_tile: {
    id: 'clay_roof_tile',
    baseValue: 12,
    targetStock: 8,
    category: 'structure',
    producedBy: ['mining_forge', 'marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  iron_hardware: {
    id: 'iron_hardware',
    baseValue: 15,
    targetStock: 8,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  oak_stool: {
    id: 'oak_stool',
    baseValue: 10,
    targetStock: 4,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  cupboard: {
    id: 'cupboard',
    baseValue: 22,
    targetStock: 3,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  rush_mat: {
    id: 'rush_mat',
    baseValue: 9,
    targetStock: 5,
    category: 'structure',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: [],
  },
  pelt_mat: {
    id: 'pelt_mat',
    baseValue: 26,
    targetStock: 3,
    category: 'structure',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: [],
  },
  barley_loaf: {
    id: 'barley_loaf',
    baseValue: 14,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  honey_cake: {
    id: 'honey_cake',
    baseValue: 22,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  hardtack: {
    id: 'hardtack',
    baseValue: 12,
    targetStock: 9,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  churned_butter: {
    id: 'churned_butter',
    baseValue: 14,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  spiced_sausage: {
    id: 'spiced_sausage',
    baseValue: 22,
    targetStock: 6,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  grain_pottage: {
    id: 'grain_pottage',
    baseValue: 15,
    targetStock: 7,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  mason_bench: {
    id: 'mason_bench',
    baseValue: 26,
    targetStock: 2,
    category: 'structure',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  loom_bench: {
    id: 'loom_bench',
    baseValue: 24,
    targetStock: 2,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  brewing_vat: {
    id: 'brewing_vat',
    baseValue: 28,
    targetStock: 2,
    category: 'structure',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  apiary: {
    id: 'apiary',
    baseValue: 24,
    targetStock: 2,
    category: 'structure',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade'],
  },
  cookbook_bakery: {
    id: 'cookbook_bakery',
    baseValue: 34,
    targetStock: 2,
    category: 'processed',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: [],
  },
  manual_brewing: {
    id: 'manual_brewing',
    baseValue: 38,
    targetStock: 2,
    category: 'processed',
    producedBy: ['hearth_trade'],
    consumedBy: [],
  },
  herbal_compendium: {
    id: 'herbal_compendium',
    baseValue: 40,
    targetStock: 2,
    category: 'processed',
    producedBy: ['marsh_apothecary'],
    consumedBy: [],
  },
  smithing_codex: {
    id: 'smithing_codex',
    baseValue: 44,
    targetStock: 2,
    category: 'processed',
    producedBy: ['mining_forge'],
    consumedBy: [],
  },
  ...Object.fromEntries(
    Object.values(LANGUAGE_STUDY_ITEMS).map((book) => {
      const producedBy: TownSpecialization[] =
        book.tier === 'phrasebook'
          ? ['hearth_trade', 'agrarian_mill', 'mining_forge', 'marsh_apothecary']
          : book.languageId === 'dwarvish'
            ? ['mining_forge', 'hearth_trade']
            : book.languageId === 'elvish'
              ? ['agrarian_mill', 'marsh_apothecary']
              : book.languageId === 'ashen'
                ? ['marsh_apothecary', 'hearth_trade']
                : book.languageId === 'wildborn'
                  ? ['hearth_trade', 'marsh_apothecary']
                  : book.languageId === 'beast'
                    ? ['agrarian_mill', 'hearth_trade']
                    : ['hearth_trade', 'agrarian_mill'];
      return [
        book.id,
        {
          id: book.id,
          baseValue: book.baseCopper,
          targetStock: book.tier === 'phrasebook' ? 5 : book.tier === 'primer' ? 3 : 2,
          category: 'processed' as const,
          producedBy,
          consumedBy: [],
        },
      ];
    })
  ),
  boat_rowboat: {
    id: 'boat_rowboat',
    baseValue: 48,
    targetStock: 2,
    category: 'tool',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: [],
  },
  boat_longship: {
    id: 'boat_longship',
    baseValue: 115,
    targetStock: 1,
    category: 'tool',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: [],
    requiredRep: 15,
  },
  boat_cog: {
    id: 'boat_cog',
    baseValue: 165,
    targetStock: 1,
    category: 'tool',
    producedBy: ['hearth_trade'],
    consumedBy: [],
    requiredRep: 25,
  },
  wild_apple: {
    id: 'wild_apple',
    baseValue: 6,
    targetStock: 10,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  juniper_berry: {
    id: 'juniper_berry',
    baseValue: 7,
    targetStock: 9,
    category: 'food',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
  },
  frostbloom_herb: {
    id: 'frostbloom_herb',
    baseValue: 16,
    targetStock: 6,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
  },
  lotus_petal: {
    id: 'lotus_petal',
    baseValue: 15,
    targetStock: 6,
    category: 'raw',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  saffron_threads: {
    id: 'saffron_threads',
    baseValue: 26,
    targetStock: 4,
    category: 'raw',
    producedBy: ['agrarian_mill'],
    consumedBy: ['hearth_trade', 'mining_forge', 'marsh_apothecary'],
  },
  ember_frond: {
    id: 'ember_frond',
    baseValue: 18,
    targetStock: 5,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['marsh_apothecary'],
  },
  blood_thistle: {
    id: 'blood_thistle',
    baseValue: 14,
    targetStock: 6,
    category: 'raw',
    producedBy: ['marsh_apothecary', 'mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  birch_bark: {
    id: 'birch_bark',
    baseValue: 5,
    targetStock: 12,
    category: 'raw',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  baked_apple: {
    id: 'baked_apple',
    baseValue: 15,
    targetStock: 6,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  frostbloom_tonic: {
    id: 'frostbloom_tonic',
    baseValue: 32,
    targetStock: 4,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  saffron_loaf: {
    id: 'saffron_loaf',
    baseValue: 36,
    targetStock: 4,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  lotus_elixir: {
    id: 'lotus_elixir',
    baseValue: 34,
    targetStock: 4,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade'],
  },
  juniper_cordial: {
    id: 'juniper_cordial',
    baseValue: 28,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill', 'marsh_apothecary'],
  },
  snowball: {
    id: 'snowball',
    baseValue: 2,
    targetStock: 12,
    category: 'raw',
    producedBy: [],
    consumedBy: ['marsh_apothecary'],
  },
  mana_gel: {
    id: 'mana_gel',
    baseValue: 18,
    targetStock: 5,
    category: 'arcane',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'hearth_trade'],
  },
  wyvern_scale: {
    id: 'wyvern_scale',
    baseValue: 48,
    targetStock: 3,
    category: 'raw',
    producedBy: [],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  basilisk_fang: {
    id: 'basilisk_fang',
    baseValue: 44,
    targetStock: 3,
    category: 'arcane',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  griffin_feather: {
    id: 'griffin_feather',
    baseValue: 42,
    targetStock: 4,
    category: 'raw',
    producedBy: [],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  phoenix_ash: {
    id: 'phoenix_ash',
    baseValue: 88,
    targetStock: 2,
    category: 'arcane',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  fae_crystal: {
    id: 'fae_crystal',
    baseValue: 52,
    targetStock: 3,
    category: 'arcane',
    producedBy: [],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  mythril_ingot: {
    id: 'mythril_ingot',
    baseValue: 78,
    targetStock: 3,
    category: 'raw',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade'],
  },
  dragonscale_leather: {
    id: 'dragonscale_leather',
    baseValue: 64,
    targetStock: 3,
    category: 'raw',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  mana_slime_jelly: {
    id: 'mana_slime_jelly',
    baseValue: 26,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['marsh_apothecary', 'mining_forge'],
  },
  aether_draught: {
    id: 'aether_draught',
    baseValue: 68,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  phoenix_elixir: {
    id: 'phoenix_elixir',
    baseValue: 120,
    targetStock: 2,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  basilisk_antivenom: {
    id: 'basilisk_antivenom',
    baseValue: 58,
    targetStock: 3,
    category: 'medical',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  wyvern_broth: {
    id: 'wyvern_broth',
    baseValue: 62,
    targetStock: 3,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  apple_tart: {
    id: 'apple_tart',
    baseValue: 34,
    targetStock: 4,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  mushroom_pie: {
    id: 'mushroom_pie',
    baseValue: 36,
    targetStock: 4,
    category: 'food',
    producedBy: ['agrarian_mill', 'marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  shepherds_stew: {
    id: 'shepherds_stew',
    baseValue: 38,
    targetStock: 4,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge'],
  },
  berry_jam: {
    id: 'berry_jam',
    baseValue: 28,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  fae_nectar_mead: {
    id: 'fae_nectar_mead',
    baseValue: 74,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  ember_spiced_ale: {
    id: 'ember_spiced_ale',
    baseValue: 32,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'mining_forge'],
    consumedBy: ['agrarian_mill', 'marsh_apothecary'],
  },
  smoked_cheese_wheel: {
    id: 'smoked_cheese_wheel',
    baseValue: 26,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  trail_mix: {
    id: 'trail_mix',
    baseValue: 12,
    targetStock: 8,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  blade_whetstone: {
    id: 'blade_whetstone',
    baseValue: 34,
    targetStock: 4,
    category: 'tool',
    producedBy: ['mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill', 'marsh_apothecary'],
  },
  ember_blade_oil: {
    id: 'ember_blade_oil',
    baseValue: 52,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary', 'mining_forge'],
    consumedBy: ['hearth_trade', 'agrarian_mill'],
  },
  ironbark_draught: {
    id: 'ironbark_draught',
    baseValue: 58,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['mining_forge', 'hearth_trade'],
  },
  starlight_philter: {
    id: 'starlight_philter',
    baseValue: 64,
    targetStock: 3,
    category: 'arcane',
    producedBy: ['marsh_apothecary'],
    consumedBy: ['hearth_trade', 'mining_forge'],
  },
  hunters_cordial: {
    id: 'hunters_cordial',
    baseValue: 44,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade', 'marsh_apothecary'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  travellers_hard_ration: {
    id: 'travellers_hard_ration',
    baseValue: 38,
    targetStock: 5,
    category: 'food',
    producedBy: ['agrarian_mill', 'hearth_trade'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  spiced_berry_wine: {
    id: 'spiced_berry_wine',
    baseValue: 48,
    targetStock: 4,
    category: 'food',
    producedBy: ['hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
  suncrest_roast: {
    id: 'suncrest_roast',
    baseValue: 56,
    targetStock: 3,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge'],
  },
  smoked_venison_sausage: {
    id: 'smoked_venison_sausage',
    baseValue: 34,
    targetStock: 5,
    category: 'food',
    producedBy: ['hearth_trade', 'agrarian_mill'],
    consumedBy: ['mining_forge', 'marsh_apothecary'],
  },
  salve_bandage: {
    id: 'salve_bandage',
    baseValue: 36,
    targetStock: 5,
    category: 'medical',
    producedBy: ['marsh_apothecary', 'hearth_trade'],
    consumedBy: ['mining_forge', 'agrarian_mill'],
  },
};

export function getTownSpecialization(town: TownInfo): TownSpecialization {
  if (town.kind === 'guild_citadel') return 'mining_forge';
  if (town.kind === 'marsh_haven') return 'marsh_apothecary';
  const hash = Math.abs(town.tx * 17 + town.ty * 31);
  return hash % 2 === 1 ? 'agrarian_mill' : 'hearth_trade';
}

export function createSettlementEconomy(town: TownInfo, day: number): SettlementEconomy {
  const spec = getTownSpecialization(town);
  const stock: Record<string, number> = {};
  for (const [id, meta] of Object.entries(MARKET_ITEM_META)) {
    let base = Math.max(1, Math.round(meta.targetStock * 0.65));
    if (meta.producedBy.includes(spec)) {
      base = Math.round(meta.targetStock * 1.45);
    } else if (meta.consumedBy.includes(spec)) {
      base = Math.max(1, Math.round(meta.targetStock * 0.45));
    }
    stock[id] = base;
  }

  return {
    townName: town.name,
    kind: town.kind,
    specialization: spec,
    treasuryGold:
      town.kind === 'guild_citadel'
        ? 54000
        : spec === 'hearth_trade'
          ? 36000
          : spec === 'mining_forge'
            ? 31500
            : 22500,
    population: town.kind === 'guild_citadel' ? 9 : town.kind === 'outpost' ? 7 : 6,
    housingDemand: spec === 'hearth_trade' ? 1.15 : 1.0,
    roadScore: town.kind === 'outpost' ? 1.0 : 0.8,
    stock,
    lastTickDay: day,
  };
}

export function getSettlementGuardPlan(
  econ: SettlementEconomy | undefined,
  townKind: TownInfo['kind']
): { spearmen: number; archers: number; tierLabel: string } {
  const gold = econ?.treasuryGold ?? (townKind === 'guild_citadel' ? 54000 : townKind === 'outpost' ? 31500 : 22500);
  if (gold >= 50000 || (townKind === 'guild_citadel' && gold >= 42000)) {
    return { spearmen: 3, archers: 3, tierLabel: 'Wealthy Citadel' };
  }
  if (gold >= 31000) {
    return { spearmen: 2, archers: 2, tierLabel: 'Prosperous Town' };
  }
  return { spearmen: 1, archers: 1, tierLabel: 'Modest Outpost' };
}

export function ensureAllSettlementEconomies(worldSave: WorldSave, towns: TownInfo[]): Record<string, SettlementEconomy> {
  if (!worldSave.economyState) worldSave.economyState = {};
  for (const t of towns) {
    if (!worldSave.economyState[t.name]) {
      worldSave.economyState[t.name] = createSettlementEconomy(t, worldSave.day);
    } else {
      // Backfill newly added language study books into existing saved settlement stocks
      const econ = worldSave.economyState[t.name];
      for (const book of Object.values(LANGUAGE_STUDY_ITEMS)) {
        if (econ.stock[book.id] === undefined) {
          const meta = MARKET_ITEM_META[book.id];
          const base = meta?.producedBy.includes(econ.specialization)
            ? Math.max(2, Math.round((meta.targetStock ?? 2) * 1.25))
            : Math.max(1, Math.round((meta?.targetStock ?? 2) * 0.65));
          econ.stock[book.id] = base;
        }
      }
    }
  }
  return worldSave.economyState;
}

export function computeRoadScoreForTown(
  town: TownInfo,
  getTile: (tx: number, ty: number) => string
): number {
  let pathTiles = 0;
  for (let dy = -18; dy <= 18; dy++) {
    for (let dx = -18; dx <= 18; dx++) {
      const t = getTile(town.tx + dx, town.ty + dy);
      if (t === 'cobble_path') pathTiles += 1.4;
      else if (t === 'dirt_path') pathTiles += 0.8;
      else if (t === 'wood_bridge') pathTiles += 1.6;
    }
  }
  return Number(Math.min(1.8, Math.max(0.55, 0.5 + pathTiles / 60)).toFixed(2));
}

export interface StructureRepairCost {
  itemId: 'wood' | 'stone' | 'fired_brick';
  count: number;
  rebuildCostCount: number;
  repairAmount: number;
  label: string;
}

export function getStructureRepairCost(tile: TileType): StructureRepairCost {
  if (tile === 'brick_wall') {
    return { itemId: 'fired_brick', count: 1, rebuildCostCount: 2, repairAmount: 65, label: 'Kiln Brick' };
  }
  if (
    tile === 'stone_wall' ||
    tile === 'stone_roof' ||
    tile === 'watchtower' ||
    tile === 'town_gate' ||
    tile === 'smelter' ||
    tile === 'forge' ||
    tile === 'anvil' ||
    tile === 'mill' ||
    tile === 'guild_board' ||
    tile === 'alchemy_altar' ||
    tile === 'mason_bench' ||
    tile === 'stairs_up' ||
    tile === 'stairs_down'
  ) {
    return { itemId: 'stone', count: 1, rebuildCostCount: 2, repairAmount: 52, label: 'Granite Stone' };
  }
  return { itemId: 'wood', count: 1, rebuildCostCount: 2, repairAmount: 45, label: 'Timber Plank' };
}

export function tickSettlementEconomiesForDawn(
  worldSave: WorldSave,
  towns: TownInfo[],
  weather: WeatherType,
  getTile?: (tx: number, ty: number) => string,
  npcs: WorldNPC[] = []
) {
  const econMap = ensureAllSettlementEconomies(worldSave, towns);
  const weatherDisrupt = weather === 'blood_moon' ? 0.72 : weather === 'frost_gale' ? 0.78 : weather === 'fog' ? 0.85 : 1.0;

  for (const town of towns) {
    const econ = econMap[town.name];
    if (!econ || econ.lastTickDay >= worldSave.day) continue;
    const daysElapsed = Math.min(5, Math.max(1, worldSave.day - econ.lastTickDay));
    econ.lastTickDay = worldSave.day;

    if (getTile) {
      econ.roadScore = computeRoadScoreForTown(town, getTile);
    }

    const builtHomes = (worldSave.buildings || []).filter(
      (b) => b.townName === town.name && (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated')
    ).length;
    econ.population = Math.min(18, (town.kind === 'guild_citadel' ? 10 : 8) + builtHomes);
    econ.housingDemand = Number(Math.max(0.65, 1.25 - builtHomes * 0.14).toFixed(2));

    const season = getSeasonForDay(worldSave.day);
    const seasonMeta = SEASON_META[season];
    const farmSeasonMult = season === 'winter' ? 0.45 : season === 'autumn' ? 1.25 : 1.0;

    for (let d = 0; d < daysElapsed; d++) {
      // Stage 1: Raw Extraction (Lumber Camp, Quarry/Mine, Farms, Apiaries & Pastures)
      const addStock = (id: string, amt: number, cap = 60) => {
        econ.stock[id] = Math.max(0, Math.min(cap, (econ.stock[id] ?? 0) + amt));
      };
      const takeStock = (id: string, want: number): number => {
        const have = econ.stock[id] ?? 0;
        const used = Math.min(have, want);
        econ.stock[id] = have - used;
        return used;
      };

      const isForge = econ.specialization === 'mining_forge';
      const isFarm = econ.specialization === 'agrarian_mill';
      const isMarsh = econ.specialization === 'marsh_apothecary';
      const hasFisherman = npcs.some(
        (npc) => npc.townName === town.name && npc.occupation === 'fisherman' && !npc.dead && !npc.recruited
      );
      const hasBeekeeper = npcs.some(
        (npc) => npc.townName === town.name && npc.occupation === 'beekeeper' && !npc.dead && !npc.recruited
      );
      const hasBrewer = npcs.some(
        (npc) => npc.townName === town.name && npc.occupation === 'brewer' && !npc.dead && !npc.recruited
      );

      addStock('wood', Math.max(1, Math.round((isForge ? 2 : 4) * weatherDisrupt)));
      addStock('softwood_pine', Math.max(1, Math.round(2 * weatherDisrupt)));
      addStock('pine_resin', weather === 'frost_gale' ? 1 : 2);
      addStock('stone', Math.max(1, Math.round((isForge ? 4 : 2) * weatherDisrupt)));
      addStock('river_clay', isMarsh || isForge ? 3 : 2);
      addStock('coal_ore', Math.max(1, Math.round((isForge ? 3 : 2) * weatherDisrupt)));
      addStock('copper_ore', Math.max(1, Math.round((isForge ? 2 : 1) * weatherDisrupt)));
      addStock('iron_ore', Math.max(1, Math.round((isForge ? 3 : 1) * weatherDisrupt)));
      addStock('wheat_grain', Math.max(1, Math.round((isFarm ? 5 : 3) * weatherDisrupt * farmSeasonMult)));
      addStock('barley_grain', Math.max(1, Math.round((isFarm ? 4 : 2) * weatherDisrupt * farmSeasonMult)));
      addStock('wild_hops', Math.max(0, Math.round((isFarm || isMarsh ? 2 : 1) * weatherDisrupt * farmSeasonMult)));
      if (hasFisherman) {
        addStock('raw_fish', Math.max(1, Math.round(2 * weatherDisrupt)));
        addStock('raw_pike', Math.max(1, Math.round(1 * weatherDisrupt)));
        addStock('raw_perch', Math.max(1, Math.round(1 * weatherDisrupt)));
        addStock('raw_carp', Math.max(1, Math.round(1 * weatherDisrupt)));
        if (takeStock('raw_fish', 1) > 0) addStock('fishing_bait', 2);
        if ((econ.stock.softwood_pine ?? 0) > 0 && (econ.stock.flax_fiber ?? 0) > 0) {
          takeStock('softwood_pine', 1);
          takeStock('flax_fiber', 1);
          addStock('fishing_rod', 1);
        }
      }
      if (hasBeekeeper && seasonMeta.apiaryActive) {
        addStock('honeycomb', Math.max(1, Math.round((season === 'summer' ? 3 : 2) * weatherDisrupt)));
      }
      addStock('winter_cabbage', Math.max(1, Math.round((isFarm ? 4 : 2) * weatherDisrupt * farmSeasonMult)));
      addStock('garlic_bulb', Math.max(1, Math.round((isFarm || isMarsh ? 3 : 2) * weatherDisrupt * farmSeasonMult)));
      addStock('crimson_poppy', Math.max(1, Math.round((isMarsh ? 3 : 2) * weatherDisrupt * farmSeasonMult)));
      addStock('chamomile_herb', Math.max(0, Math.round((isMarsh || isFarm ? 2 : 1) * farmSeasonMult)));
      addStock('yarrow_herb', Math.max(0, Math.round((isMarsh ? 2 : 1) * farmSeasonMult)));
      addStock('willow_bark', isMarsh ? 2 : 1);
      addStock('lavender_herb', Math.max(0, Math.round((isMarsh || isFarm ? 2 : 1) * farmSeasonMult)));
      if (isMarsh) addStock('mandrake_root', 1);
      addStock('flax_fiber', Math.max(1, Math.round((isFarm ? 3 : 2) * weatherDisrupt)));
      addStock('milk', isFarm ? 3 : 1);
      addStock('wool', isFarm ? 3 : 1);
      addStock('raw_hide', isFarm || econ.specialization === 'hearth_trade' ? 2 : 1);
      // Village Hunters & Pastures bring in carcasses
      addStock('hare_carcass', Math.max(1, Math.round(2 * weatherDisrupt)));
      addStock('deer_carcass', weather === 'blood_moon' ? 1 : 2);
      addStock('boar_carcass', isForge || econ.specialization === 'hearth_trade' ? 2 : 1);
      addStock('pork_carcass', isFarm || econ.specialization === 'hearth_trade' ? 2 : 1);
      addStock('fowl_carcass', isFarm ? 3 : 1);
      if (isFarm) addStock('beef_carcass', 1);
      addStock('mutton_carcass', isFarm || isForge ? 2 : 1);
      if (isMarsh) addStock('croc_carcass', 1);

      // Stage 2: Processing Workshops (Mill House, Bakery, Apiary, Brewery, Smithy/Kiln/Mason, Sawmill, Tannery/Loom, Butchery & Apothecary)
      // 2a. Mill House, Bakery & Dairy
      const grainUsed = takeStock('wheat_grain', isFarm ? 4 : 2);
      if (grainUsed > 0) addStock('fine_flour', grainUsed);
      const flourUsed = takeStock('fine_flour', Math.max(1, Math.ceil(econ.population / 5)));
      if (flourUsed > 0) {
        addStock('bread', flourUsed * 2);
        addStock('hardtack', 1);
        if ((econ.stock.garlic_bulb ?? 0) >= 1 && takeStock('garlic_bulb', 1) > 0) addStock('garlic_flatbread', 1);
        if ((econ.stock.honey_jar ?? 0) >= 1 && takeStock('honey_jar', 1) > 0) addStock('honey_cake', 1);
      }
      const barleyForBread = takeStock('barley_grain', 2);
      if (barleyForBread >= 2) {
        addStock('barley_loaf', 1);
        addStock('grain_pottage', 1);
      } else if (barleyForBread > 0) {
        addStock('barley_grain', barleyForBread);
      }
      const milkUsed = takeStock('milk', 2);
      if (milkUsed >= 2) {
        addStock('cheese', 1);
        addStock('churned_butter', 1);
      }
      const cabbageUsed = takeStock('winter_cabbage', 2);
      const garlicForPickle = takeStock('garlic_bulb', 1);
      if (cabbageUsed >= 2 && garlicForPickle >= 1) {
        addStock('pickled_greens', 2);
      } else {
        if (cabbageUsed > 0) addStock('winter_cabbage', cabbageUsed);
        if (garlicForPickle > 0) addStock('garlic_bulb', garlicForPickle);
      }
      const meatToCure = takeStock('raw_meat', 2);
      if (meatToCure >= 2) addStock('salted_rations', 2);
      else if (meatToCure > 0) addStock('raw_meat', meatToCure);

      // 2a-bis. Apiary Rendering & Chandler
      const combUsed = takeStock('honeycomb', 2);
      if (combUsed > 0) {
        addStock('honey_jar', combUsed);
        addStock('beeswax', combUsed);
        if (takeStock('beeswax', 1) > 0) addStock('beeswax_candle', 2);
      }

      // 2a-ter. Brewery & Maltster (Barley -> Malt -> Ale, Honey -> Mead, Berries -> Cider)
      const barleyForMalt = takeStock('barley_grain', hasBrewer ? 3 : 1);
      if (barleyForMalt > 0) {
        addStock('barley_malt', barleyForMalt);
      }
      if (hasBrewer || (econ.stock.barley_malt ?? 0) >= 2) {
        const maltUsed = takeStock('barley_malt', 2);
        if (maltUsed >= 2) {
          addStock('table_ale', 2);
          if (takeStock('wild_hops', 1) > 0) {
            addStock('tavern_ale', 2);
          }
        } else if (maltUsed > 0) {
          addStock('barley_malt', maltUsed);
        }
        if ((econ.stock.honey_jar ?? 0) >= 1 && takeStock('honey_jar', 1) > 0) {
          addStock('honey_mead', 1);
          if ((econ.stock.wild_hops ?? 0) >= 1 && takeStock('wild_hops', 1) > 0) {
            addStock('spiced_mead', 1);
          }
        }
        if ((econ.stock.berries ?? 0) >= 2 && takeStock('berries', 2) > 0) {
          addStock('berry_cider', 1);
        }
      }

      // 2b. Smithy, Kiln & Stonemason
      const woodForCharcoal = takeStock('wood', 2);
      if (woodForCharcoal >= 2) addStock('charcoal', 2);
      else if (woodForCharcoal > 0) addStock('wood', woodForCharcoal);

      const ironOreUsed = takeStock('iron_ore', isForge ? 3 : 1);
      const coalForIron = takeStock('coal_ore', ironOreUsed) || takeStock('charcoal', ironOreUsed);
      if (ironOreUsed > 0 && coalForIron > 0) {
        const smelted = Math.min(ironOreUsed, coalForIron);
        addStock('iron_ingot', smelted);
        addStock('arrow_bundle', 3);
        if (takeStock('iron_ingot', 1) > 0) {
          addStock('iron_hardware', 2);
        }
      } else if (ironOreUsed > 0) {
        addStock('iron_ore', ironOreUsed);
      }
      const copperUsed = takeStock('copper_ore', 1);
      if (copperUsed > 0) addStock('copper_ingot', copperUsed);

      const clayUsed = takeStock('river_clay', 3);
      if (clayUsed >= 2) {
        const kilnFuel = takeStock('coal_ore', 1) || takeStock('charcoal', 1) || takeStock('wood', 1);
        if (kilnFuel > 0) {
          addStock('fired_brick', 2);
          addStock('ceramic_crock', 1);
          addStock('clay_roof_tile', 1);
        } else {
          addStock('river_clay', clayUsed);
        }
      }
      const stoneForBlocks = takeStock('stone', 3);
      if (stoneForBlocks >= 2) {
        addStock('stone_wall', 1);
        addStock('lime_mortar', 1);
      }

      // 2c. Sawmill & Carpentry
      const woodForMill = takeStock('wood', 2);
      if (woodForMill >= 2) {
        addStock('wood_wall', 1);
        addStock('wood_palisade', 1);
        addStock('wood_fence', 1);
      }

      // 2d. Tannery & Loom Weaver
      const hideUsed = takeStock('raw_hide', 2);
      const resinUsed = takeStock('pine_resin', hideUsed);
      if (hideUsed > 0 && resinUsed > 0) {
        addStock('cured_leather', Math.min(hideUsed, resinUsed));
      } else if (hideUsed > 0) {
        addStock('raw_hide', hideUsed);
      }
      const fiberUsed = takeStock('wool', 2) || takeStock('flax_fiber', 2);
      if (fiberUsed >= 2) {
        addStock('woven_cloth', 1);
        if (takeStock('flax_fiber', 1) > 0) addStock('linen_bandage', 1);
      }

      // 2e. Chirurgeon & Apothecary
      const poppyUsed = takeStock('crimson_poppy', 2);
      const garlicForMed = takeStock('garlic_bulb', 1);
      if (poppyUsed >= 2 && garlicForMed >= 1) {
        addStock('chirurgeon_poultice', 1);
        addStock('healing_salve', 1);
      } else {
        if (poppyUsed > 0) addStock('crimson_poppy', poppyUsed);
        if (garlicForMed > 0) addStock('garlic_bulb', garlicForMed);
      }
      if (takeStock('chamomile_herb', 2) >= 2) addStock('chamomile_tea', 1);
      if (takeStock('willow_bark', 2) >= 2) addStock('willow_draught', 1);
      if (takeStock('yarrow_herb', 2) >= 2) addStock('yarrow_poultice', 1);
      if (takeStock('lavender_herb', 2) >= 2) addStock('lavender_perfume', 1);
      const mandrakeUsed = takeStock('mandrake_root', 2);
      if (mandrakeUsed >= 2) addStock('mandrake_elixir', 1);
      else if (mandrakeUsed > 0) addStock('mandrake_root', mandrakeUsed);

      // 2f. Butchery & Smokehouse
      if (takeStock('deer_carcass', 1) > 0) {
        addStock('raw_venison', 3);
        addStock('wolf_pelt', 1);
        addStock('antler_horn', 1);
      }
      if (takeStock('boar_carcass', 1) > 0) {
        addStock('raw_boar', 3);
        addStock('raw_hide', 1);
        addStock('animal_fat', 1);
      }
      if (takeStock('pork_carcass', 1) > 0) {
        addStock('raw_pork', 3);
        addStock('raw_hide', 1);
        addStock('animal_fat', 2);
      }
      if (takeStock('hare_carcass', 1) > 0) {
        addStock('raw_poultry', 2);
        addStock('raw_hide', 1);
      }
      if (takeStock('fowl_carcass', 1) > 0) {
        addStock('raw_poultry', 2);
        addStock('feathers', 2);
      }
      if (takeStock('beef_carcass', 1) > 0) {
        addStock('raw_beef', 4);
        addStock('raw_hide', 2);
        addStock('animal_fat', 1);
      }
      if (takeStock('mutton_carcass', 1) > 0) {
        addStock('raw_mutton', 3);
        addStock('wool', 1);
      }
      if (takeStock('wolf_carcass', 1) > 0) {
        addStock('wolf_pelt', 2);
        addStock('fang_trophy', 1);
      }
      if (takeStock('raw_venison', 1) > 0) addStock('roast_venison', 1);
      if (takeStock('raw_boar', 2) >= 2) {
        addStock('smoked_boar_ham', 1);
        addStock('boar_sausage', 1);
      }
      if (takeStock('raw_pork', 2) >= 2) {
        addStock('smoked_pork_ham', 1);
        addStock('spiced_sausage', 1);
      }
      if (takeStock('raw_beef', 1) > 0) addStock('seared_steak', 1);
      const muttonCut = takeStock('raw_mutton', 1);
      if (muttonCut > 0) addStock('mutton_stew', 1);
      if (takeStock('raw_poultry', 1) > 0) addStock('herb_roast_fowl', 1);

      // Stage 3: Citizen Upkeep, Tavern & Market Distribution
      const winterConsumptionMult = season === 'winter' ? 1.35 : 1.0;
      for (const [id, meta] of Object.entries(MARKET_ITEM_META)) {
        let qty = econ.stock[id] ?? Math.round(meta.targetStock * 0.6);
        if (
          meta.producedBy.includes(econ.specialization) &&
          (id !== 'raw_fish' || hasFisherman)
        ) {
          const bonus = Math.max(0, Math.round(meta.targetStock * 0.12 * weatherDisrupt));
          qty += bonus;
        }
        if (meta.category === 'food') {
          const mealsNeeded = Math.max(1, Math.floor((econ.population / 6) * winterConsumptionMult));
          qty = Math.max(0, qty - mealsNeeded);
        }
        econ.stock[id] = Math.max(0, Math.min(meta.targetStock * 3, qty));
      }

      const workshopBonus =
        (econ.stock.iron_ingot ?? 0) > 2 &&
        (econ.stock.bread ?? 0) > 2 &&
        ((econ.stock.table_ale ?? 0) > 1 || (econ.stock.tavern_ale ?? 0) > 1)
          ? 7
          : 2;
      const taxIncome = Math.round((14 + econ.population * 3.5 + workshopBonus) * econ.roadScore * weatherDisrupt) * 100;
      econ.treasuryGold = Math.min(9500000, Math.max(4000, econ.treasuryGold + taxIncome));
    }
  }
}

export interface PriceQuote {
  buyPrice: number;
  sellPrice: number;
  stock: number;
  demandTag: 'Surplus' | 'Balanced' | 'Tight' | 'Shortage';
  weatherNote: string | null;
  transportPct: number;
  lockedReason: string | null;
}

export interface SaleBatchQuote {
  count: number;
  totalPayout: number;
}

export function getTownDistanceTiles(a: TownInfo, b: TownInfo): number {
  return Math.hypot(a.tx - b.tx, a.ty - b.ty);
}

export function quoteItemInSettlement(
  itemId: string,
  settlement: SettlementEconomy,
  towns: TownInfo[],
  currentTown: TownInfo,
  weather: WeatherType,
  character: CharacterSave,
  factionId: FactionId,
  freshness = 100
): PriceQuote {
  const meta = MARKET_ITEM_META[itemId] ?? {
    id: itemId,
    baseValue: 10,
    targetStock: 8,
    category: 'raw',
    producedBy: [],
    consumedBy: [],
  };

  const stock = settlement.stock[itemId] ?? 0;
  const ratio = meta.targetStock / Math.max(1, stock);
  const scarcityMult = Math.max(0.58, Math.min(2.15, Math.pow(ratio, 0.58)));

  let demandTag: PriceQuote['demandTag'] = 'Balanced';
  if (stock >= meta.targetStock * 1.4) demandTag = 'Surplus';
  else if (stock <= Math.max(1, Math.floor(meta.targetStock * 0.35))) demandTag = 'Shortage';
  else if (stock < meta.targetStock * 0.75) demandTag = 'Tight';

  // Distance & transport cost from nearest specialization hub that produces this good
  let transportMult = 1.0;
  if (!meta.producedBy.includes(settlement.specialization) && meta.producedBy.length > 0) {
    let minDist = 80;
    for (const t of towns) {
      if (meta.producedBy.includes(getTownSpecialization(t))) {
        minDist = Math.min(minDist, getTownDistanceTiles(currentTown, t));
      }
    }
    const routeMitigation = Math.max(0.45, 1.4 - settlement.roadScore * 0.45);
    transportMult = 1 + Math.min(0.45, (minDist / 160) * routeMitigation);
  }

  let weatherMult = 1.0;
  let weatherNote: string | null = null;
  if (weather === 'blood_moon' && (meta.category === 'medical' || meta.category === 'tool' || meta.id === 'torch_post' || meta.id === 'stone_wall' || meta.id === 'brick_wall')) {
    weatherMult = 1.3;
    weatherNote = 'Blood Moon Demand';
  } else if (weather === 'frost_gale' && (meta.category === 'food' || meta.id === 'wood' || meta.id === 'coal_ore' || meta.id === 'cured_leather' || meta.id === 'woven_cloth' || meta.id === 'healing_salve')) {
    weatherMult = 1.25;
    weatherNote = 'Frost Shortage';
  } else if (weather === 'rain' && (meta.id === 'river_clay' || meta.id === 'mire_cap' || meta.id === 'reeds')) {
    weatherMult = 0.84;
    weatherNote = 'Rain Harvest';
  } else if (weather === 'fog') {
    if (meta.id === 'shadow_herb' || meta.id === 'glowcap_mushroom') {
      weatherMult = 0.82;
      weatherNote = 'Fog Bloom';
    } else if (!meta.producedBy.includes(settlement.specialization)) {
      weatherMult = 1.15;
      weatherNote = 'Fog Route Delay';
    }
  }

  const rep = character.factions[factionId] ?? 0;
  const repDiscount = rep >= 150 ? 0.78 : rep >= 80 ? 0.86 : rep >= 30 ? 0.93 : 1.0;

  // Convert legacy integer baseValue units to copper (1 legacy coin = 100c = 1s)
  const baseCopper = meta.baseValue < 100 ? meta.baseValue * 100 : meta.baseValue;
  const marketVal = baseCopper * scarcityMult * transportMult * weatherMult;
  const buyPrice = Math.max(50, Math.round(marketVal * repDiscount));
  const sellBonus = demandTag === 'Shortage' ? 0.78 : demandTag === 'Tight' ? 0.66 : demandTag === 'Surplus' ? 0.42 : 0.56;
  const freshnessMult = freshness < 35 ? 0.55 : freshness < 65 ? 0.8 : 1.0;
  const sellPrice = Math.max(1, Math.round(Math.max(25, marketVal * sellBonus) * freshnessMult));

  let lockedReason: string | null = null;
  if (rep < 0 && !(isLanguageStudyItem(itemId) && rep >= -25)) {
    lockedReason = `Unfriendly (${getFactionStanding(rep)})`;
  } else if (meta.requiredRep && rep < meta.requiredRep) {
    lockedReason = `Requires ${meta.requiredRep} ${factionId} Rep`;
  } else if (meta.requiredGuildPoints && character.guildPoints < meta.requiredGuildPoints) {
    lockedReason = `Requires ${meta.requiredGuildPoints} Guild Pts`;
  } else if (meta.requiredBlueprint && !(character.knownBlueprints || []).includes(meta.requiredBlueprint)) {
    const bp = BLUEPRINT_DEFS[meta.requiredBlueprint];
    lockedReason = `Blueprint: ${bp?.name || meta.requiredBlueprint}`;
  }

  return {
    buyPrice,
    sellPrice,
    stock,
    demandTag,
    weatherNote,
    transportPct: Math.round((transportMult - 1) * 100),
    lockedReason,
  };
}

export function computeCraftQuality(forgingSkill: number, bonus = 0): CraftQuality {
  const score = forgingSkill + bonus;
  if (score >= 9) return 'masterwork';
  if (score >= 5) return 'fine';
  if (score >= 2) return 'standard';
  return 'crude';
}

export function quoteSaleBatch(
  itemId: string,
  requestedCount: number,
  settlement: SettlementEconomy,
  towns: TownInfo[],
  currentTown: TownInfo,
  weather: WeatherType,
  character: CharacterSave,
  factionId: FactionId,
  freshness = 100
): SaleBatchQuote {
  const meta = MARKET_ITEM_META[itemId] ?? { targetStock: 8 };
  const maxStock = meta.targetStock * 3;
  const startingStock = settlement.stock[itemId] ?? 0;
  const countLimit = Math.min(
    Math.max(0, Math.floor(requestedCount)),
    Math.max(0, maxStock - startingStock)
  );
  const simulatedSettlement = { ...settlement, stock: { ...settlement.stock } };
  let totalPayout = 0;
  let count = 0;

  while (count < countLimit) {
    const quote = quoteItemInSettlement(
      itemId,
      simulatedSettlement,
      towns,
      currentTown,
      weather,
      character,
      factionId,
      freshness
    );
    if (totalPayout + quote.sellPrice > settlement.treasuryGold) break;
    totalPayout += quote.sellPrice;
    simulatedSettlement.stock[itemId] = (simulatedSettlement.stock[itemId] ?? 0) + 1;
    count += 1;
  }

  return { count, totalPayout };
}

export function getQualityLabel(q?: CraftQuality): { label: string; statMult: number; priceMult: number; color: string } {
  switch (q) {
    case 'masterwork':
      return { label: 'Masterwork', statMult: 1.28, priceMult: 1.95, color: '#f7d66d' };
    case 'fine':
      return { label: 'Fine', statMult: 1.14, priceMult: 1.4, color: '#63e6be' };
    case 'crude':
      return { label: 'Crude', statMult: 0.88, priceMult: 0.72, color: '#9fa4b5' };
    default:
      return { label: 'Standard', statMult: 1.0, priceMult: 1.0, color: '#e5e1d8' };
  }
}

export function appraiseEquipmentValue(
  gear: Pick<WeaponDef | ShieldDef | ArmorDef, 'material' | 'quality' | 'temperLevel' | 'isUnique' | 'valueGold'>,
  kind: 'weapon' | 'shield' | 'armor'
): number {
  if (gear.valueGold && gear.valueGold > 0) {
    return gear.valueGold < 300 ? gear.valueGold * 100 : gear.valueGold;
  }
  const matBase =
    gear.material === 'wood' ? 1600 : gear.material === 'iron' ? 3200 : gear.material === 'runesteel' ? 7800 : 9600;
  const kindMult = kind === 'weapon' ? 1.15 : kind === 'armor' ? 1.05 : 0.95;
  const qMult = getQualityLabel(gear.quality).priceMult;
  const temperMult = 1 + (gear.temperLevel ?? 0) * 0.25;
  const uniqMult = gear.isUnique ? 1.8 : 1;
  return Math.max(800, Math.round(matBase * kindMult * qMult * temperMult * uniqMult));
}

export interface SalvageYieldItem {
  id: string;
  count: number;
}

export function computeGearSalvageYield(target: {
  kind: 'weapon' | 'shield' | 'armor';
  weapon?: WeaponDef;
  shield?: ShieldDef;
  armor?: ArmorDef;
}): SalvageYieldItem[] {
  const gear = target.kind === 'weapon' ? target.weapon : target.kind === 'shield' ? target.shield : target.armor;
  if (!gear || gear.isUnique) return [];

  const yields = new Map<string, number>();
  const addYield = (id: string, count: number) => {
    if (!id || count <= 0) return;
    yields.set(id, (yields.get(id) ?? 0) + count);
  };

  if (gear.components && gear.components.length > 0) {
    const totals = new Map<string, number>();
    for (const comp of gear.components) {
      if (!comp.materialId || comp.count <= 0) continue;
      totals.set(comp.materialId, (totals.get(comp.materialId) ?? 0) + comp.count);
    }
    const entries = [...totals.entries()].sort((a, b) => b[1] - a[1]);
    entries.forEach(([matId, total], idx) => {
      const recovered = idx === 0 ? Math.max(1, Math.floor(total * 0.5)) : Math.floor(total * 0.5);
      if (recovered > 0) addYield(matId, recovered);
    });
  } else {
    const temperBonus = (gear.temperLevel ?? 0) >= 2 ? 1 : 0;
    const isFine = gear.quality === 'fine' || gear.quality === 'masterwork';
    if (gear.material === 'wood') {
      addYield('wood', 1 + (target.kind === 'shield' ? 1 : 0) + (isFine ? 1 : 0));
      if (target.kind === 'armor') addYield('cured_leather', 1);
      if (target.weapon?.kind === 'staff') addYield('runestone', 1);
    } else if (gear.material === 'runesteel') {
      addYield('runesteel_ingot', 1 + (isFine ? 1 : 0));
      addYield('runestone', 1);
      if (target.kind === 'weapon') addYield('wood', 1);
    } else if (gear.material === 'blightbone') {
      addYield('bone_shard', 2 + (isFine ? 1 : 0));
      addYield('runestone', 1);
    } else {
      // iron or armorClass cloth/light/medium/heavy/plate fallback
      const cls = target.armor?.armorClass;
      if (target.kind === 'armor' && cls === 'cloth') {
        addYield('woven_cloth', 1 + (isFine ? 1 : 0));
        addYield('leather_straps', 1);
      } else if (target.kind === 'armor' && cls === 'light') {
        addYield('cured_leather', 1 + (isFine ? 1 : 0));
        addYield('leather_straps', 1);
      } else {
        addYield('iron_ingot', 1 + (target.kind === 'armor' && target.armor?.slot === 'chest' ? 1 : 0) + temperBonus);
        if (target.kind === 'weapon') addYield('wood', 1);
        if (target.kind === 'armor') addYield('leather_straps', 1);
      }
    }
  }

  return [...yields.entries()].map(([id, count]) => ({ id, count }));
}

export function getMountAccessGate(
  mountId: Exclude<MountId, 'none'>,
  character: CharacterSave
): string | null {
  if (mountId === 'warhorse') {
    if ((character.factions.hearthwardens ?? 0) < 30 && character.guildPoints < 50) {
      return 'Requires Hearthwardens Friendly (30 Rep) or D-Rank Guild (50 Pts)';
    }
  }
  if (mountId === 'shadow_worg') {
    if ((character.factions.ashen_order ?? 0) < 35 && (character.factions.guild ?? 0) < 60) {
      return 'Requires Ashen Order Friendly (35 Rep) or Guild 60 Rep';
    }
  }
  return null;
}

export function getBackpackAccessGate(packId: BackpackId, character: CharacterSave): string | null {
  if (packId === 'traveler_rucksack') {
    if (character.guildPoints < 35 && !(character.knownBlueprints || []).includes('bp_expedition_pack')) {
      return 'Requires 35 Guild Pts or Expedition Saddlery Blueprint';
    }
  }
  if (packId === 'ironbound_pack') {
    if (character.guildPoints < 90 && (character.factions.hearthwardens ?? 0) < 60) {
      return 'Requires 90 Guild Pts or 60 Hearthwardens Rep';
    }
  }
  return null;
}

// ---------------- MERCHANTS' GUILD CARAVAN & STRONGHOLD SUPPLY ENGINE ----------------

export const CARAVAN_CAPACITY = 20;

export const STRONGHOLD_SUPPORT_TARGETS: Record<string, number> = {
  bread: 8,
  salted_rations: 6,
  cheese: 5,
  roast_venison: 4,
  wood: 10,
  stone: 8,
  iron_ingot: 5,
  arrow_bundle: 6,
  healing_salve: 5,
  cured_leather: 4,
  woven_cloth: 4,
};

const CARAVAN_OVERSEER_NAMES = [
  'Factor Cedric',
  'Wagoner Maren',
  'Quartermaster Drogan',
  'Caravaneer Astrid',
  'Guild Factor Thorne',
  'Drover Halvor',
];

export function getCaravanCargoTotal(cargo: Record<string, number>): number {
  let total = 0;
  for (const qty of Object.values(cargo)) {
    if (qty > 0) total += qty;
  }
  return total;
}

const ESCORT_GUARD_NAMES = [
  'Warden Bram',
  'Crossbowman Tamsin',
  'Spearman Edric',
  'Halberdier Roric',
  'Arbalest Lyra',
  'Sentinel Garrick',
];

export function getTownRoadAnchor(town: TownInfo): { tx: number; ty: number } {
  // South edge of the central 5x5 cobble plaza — guaranteed cobble_path and clear of props/water
  return { tx: town.tx, ty: town.ty + 2 };
}

export function ensureCaravanEscorts(
  caravan: TradeCaravan,
  towns: TownInfo[],
  tileSize = 32
): CaravanEscort[] {
  const homeTown = towns.find((t) => t.name === caravan.homeTownName);
  const desiredCount = homeTown?.kind === 'guild_citadel' ? 3 : 2;
  if (!Array.isArray(caravan.escorts)) caravan.escorts = [];
  if (caravan.escorts.length < desiredCount) {
    const hashSeed = Array.from(caravan.id).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const kinds: Array<CaravanEscort['kind']> = ['mounted_warden', 'archer', 'spearman'];
    for (let idx = caravan.escorts.length; idx < desiredCount; idx++) {
      const kind = kinds[idx % kinds.length];
      const maxHp = kind === 'mounted_warden' ? 165 : kind === 'spearman' ? 135 : 110;
      const offsetX = idx === 0 ? 28 : idx === 1 ? -28 : 0;
      const offsetY = idx === 2 ? -22 : 12;
      caravan.escorts.push({
        id: `${caravan.id}_esc_${idx}`,
        name: ESCORT_GUARD_NAMES[(hashSeed + idx * 3) % ESCORT_GUARD_NAMES.length],
        kind,
        x: caravan.x + offsetX,
        y: caravan.y + offsetY,
        facing: caravan.facing || 1,
        hp: maxHp,
        maxHp,
        hitFlash: 0,
        attackCooldown: 0,
        swingTimer: 0,
      });
    }
  }
  for (const esc of caravan.escorts) {
    if (!Number.isFinite(esc.x) || !Number.isFinite(esc.y)) {
      esc.x = caravan.x + 22;
      esc.y = caravan.y + 10;
    }
    esc.hitFlash = esc.hitFlash ?? 0;
    esc.attackCooldown = esc.attackCooldown ?? 0;
    esc.swingTimer = esc.swingTimer ?? 0;
    if (!esc.maxHp || esc.maxHp <= 0) esc.maxHp = 135;
    if (esc.hp === undefined) esc.hp = esc.maxHp;
  }
  void tileSize;
  return caravan.escorts;
}

export function ensureSettlementCaravans(
  worldSave: WorldSave,
  towns: TownInfo[],
  tileSize = 32
): TradeCaravan[] {
  if (!Array.isArray(worldSave.caravans)) worldSave.caravans = [];
  if (!Array.isArray(worldSave.supplyRequests)) worldSave.supplyRequests = [];
  if (!worldSave.strongholdSupplies) worldSave.strongholdSupplies = {};

  // Strictly 1 caravan per settlement (deduplicate by homeTownName)
  const seenTowns = new Set<string>();
  const validTownNames = new Set(towns.map((t) => t.name));
  const townByName = new Map(towns.map((t) => [t.name, t]));
  worldSave.caravans = worldSave.caravans.filter((c) => {
    if (!validTownNames.has(c.homeTownName) || seenTowns.has(c.homeTownName)) return false;
    seenTowns.add(c.homeTownName);
    c.capacity = CARAVAN_CAPACITY;
    if (!c.cargo) c.cargo = {};
    const homeTown = townByName.get(c.homeTownName);
    if (homeTown && c.status === 'loading') {
      const anchor = getTownRoadAnchor(homeTown);
      c.targetTx = anchor.tx;
      c.targetTy = anchor.ty;
      // Snap legacy off-road/water staging saves back to plaza cobble road
      if (Math.hypot(c.x - (anchor.tx * tileSize + 16), c.y - (anchor.ty * tileSize + 16)) > tileSize * 5) {
        c.x = anchor.tx * tileSize + 16;
        c.y = anchor.ty * tileSize + 16;
      }
    } else if (c.targetKind === 'town') {
      const destTown = townByName.get(c.targetName);
      if (destTown) {
        const destAnchor = getTownRoadAnchor(destTown);
        c.targetTx = destAnchor.tx;
        c.targetTy = destAnchor.ty;
      }
    }
    ensureCaravanEscorts(c, towns, tileSize);
    return true;
  });

  towns.forEach((town, idx) => {
    if (seenTowns.has(town.name)) return;
    seenTowns.add(town.name);
    const anchor = getTownRoadAnchor(town);
    const created: TradeCaravan = {
      id: `caravan_${town.name.replace(/\W+/g, '_')}`,
      homeTownName: town.name,
      guildOverseerName: CARAVAN_OVERSEER_NAMES[idx % CARAVAN_OVERSEER_NAMES.length],
      status: 'loading',
      targetKind: 'town',
      targetName: town.name,
      targetTx: anchor.tx,
      targetTy: anchor.ty,
      x: anchor.tx * tileSize + 16,
      y: anchor.ty * tileSize + 16,
      facing: 1,
      cargo: {},
      capacity: CARAVAN_CAPACITY,
      goldCarried: 0,
      waitTimer: 2,
    };
    ensureCaravanEscorts(created, towns, tileSize);
    worldSave.caravans!.push(created);
  });

  return worldSave.caravans;
}

export function getTownShortages(
  settlement: SettlementEconomy,
  limit = 6
): Array<{ itemId: string; stock: number; target: number; deficit: number }> {
  const out: Array<{ itemId: string; stock: number; target: number; deficit: number }> = [];
  for (const [itemId, meta] of Object.entries(MARKET_ITEM_META)) {
    if (meta.requiredGuildPoints || meta.requiredRep) continue;
    const stock = settlement.stock[itemId] ?? 0;
    const deficit = meta.targetStock - stock;
    if (deficit >= 2) {
      out.push({ itemId, stock, target: meta.targetStock, deficit });
    }
  }
  out.sort((a, b) => b.deficit - a.deficit);
  return out.slice(0, limit);
}

export function getTownSurpluses(
  settlement: SettlementEconomy,
  limit = 8
): Array<{ itemId: string; stock: number; target: number; surplus: number }> {
  const out: Array<{ itemId: string; stock: number; target: number; surplus: number }> = [];
  for (const [itemId, meta] of Object.entries(MARKET_ITEM_META)) {
    if (meta.requiredGuildPoints || meta.requiredRep) continue;
    const stock = settlement.stock[itemId] ?? 0;
    const reserve = Math.max(2, Math.floor(meta.targetStock * 0.65));
    const surplus = stock - reserve;
    if (surplus >= 2) {
      out.push({ itemId, stock, target: meta.targetStock, surplus });
    }
  }
  out.sort((a, b) => b.surplus - a.surplus);
  return out.slice(0, limit);
}

export function stageAndTryLaunchCaravan(
  worldSave: WorldSave,
  caravan: TradeCaravan,
  towns: TownInfo[],
  tileSize = 32
): { loadedCount: number; departed: boolean; destinationName?: string } {
  if (caravan.status !== 'loading') {
    return { loadedCount: 0, departed: false };
  }
  const econMap = ensureAllSettlementEconomies(worldSave, towns);
  const homeTown = towns.find((t) => t.name === caravan.homeTownName);
  const homeEcon = econMap[caravan.homeTownName];
  if (!homeTown || !homeEcon) return { loadedCount: 0, departed: false };

  const strongholds: StrongholdMarker[] = worldSave.strongholds ?? [];
  if (!worldSave.strongholdSupplies) worldSave.strongholdSupplies = {};
  if (!worldSave.supplyRequests) worldSave.supplyRequests = [];

  let currentTotal = getCaravanCargoTotal(caravan.cargo);
  let loadedThisPass = 0;

  // 1. Choose preferred route: active SupplyRequest from this settlement first, else highest deficit town/stronghold
  const activeReq = worldSave.supplyRequests.find(
    (r) =>
      r.fromTownName === caravan.homeTownName &&
      (r.status === 'pending' || r.status === 'loading') &&
      r.deliveredCount < r.count
  );

  type DestCandidate = {
    kind: 'town' | 'stronghold';
    id?: string;
    name: string;
    tx: number;
    ty: number;
    deficits: Record<string, number>;
    totalNeedScore: number;
    requestId?: string;
  };
  const candidates: DestCandidate[] = [];

  for (const t of towns) {
    if (t.name === caravan.homeTownName) continue;
    const destEcon = econMap[t.name];
    if (!destEcon) continue;
    const deficits: Record<string, number> = {};
    let totalNeedScore = 0;
    for (const [itemId, meta] of Object.entries(MARKET_ITEM_META)) {
      if (meta.requiredGuildPoints || meta.requiredRep) continue;
      const destQty = destEcon.stock[itemId] ?? 0;
      const homeQty = homeEcon.stock[itemId] ?? 0;
      const need = Math.max(0, meta.targetStock - destQty);
      const canSpare = Math.max(0, homeQty - Math.max(2, Math.floor(meta.targetStock * 0.55)));
      if (need > 0 && canSpare > 0) {
        const transferable = Math.min(need, canSpare);
        deficits[itemId] = transferable;
        totalNeedScore += transferable * (destQty <= 2 ? 2.5 : 1);
      }
    }
    if (activeReq && activeReq.targetKind === 'town' && activeReq.toTownName === t.name) {
      totalNeedScore += 80;
    }
    const destAnchor = getTownRoadAnchor(t);
    candidates.push({
      kind: 'town',
      name: t.name,
      tx: destAnchor.tx,
      ty: destAnchor.ty,
      deficits,
      totalNeedScore,
      requestId: activeReq && activeReq.targetKind === 'town' && activeReq.toTownName === t.name ? activeReq.id : undefined,
    });
  }

  for (const sh of strongholds) {
    const shStock = worldSave.strongholdSupplies[sh.id] ?? {};
    const deficits: Record<string, number> = {};
    let totalNeedScore = 0;
    for (const [itemId, targetQty] of Object.entries(STRONGHOLD_SUPPORT_TARGETS)) {
      const cur = shStock[itemId] ?? 0;
      const need = Math.max(0, targetQty - cur);
      const homeQty = homeEcon.stock[itemId] ?? 0;
      const canSpare = Math.max(0, homeQty - 3);
      if (need > 0 && canSpare > 0) {
        const transferable = Math.min(need, canSpare);
        deficits[itemId] = transferable;
        totalNeedScore += transferable * 1.65;
      }
    }
    if (
      activeReq &&
      activeReq.targetKind === 'stronghold' &&
      (activeReq.targetStrongholdId === sh.id || activeReq.toTownName === sh.name)
    ) {
      totalNeedScore += 95;
    }
    candidates.push({
      kind: 'stronghold',
      id: sh.id,
      name: sh.name,
      tx: sh.tx,
      ty: sh.ty + 1,
      deficits,
      totalNeedScore,
      requestId:
        activeReq &&
        activeReq.targetKind === 'stronghold' &&
        (activeReq.targetStrongholdId === sh.id || activeReq.toTownName === sh.name)
          ? activeReq.id
          : undefined,
    });
  }

  candidates.sort((a, b) => b.totalNeedScore - a.totalNeedScore);
  const chosen = candidates[0];

  // 2. Load requested goods first if matching active request
  if (activeReq && currentTotal < caravan.capacity) {
    activeReq.status = 'loading';
    caravan.activeRequestId = activeReq.id;
    const alreadyLoadedForReq = caravan.cargo[activeReq.itemId] ?? 0;
    const remainingNeeded = Math.max(0, activeReq.count - activeReq.deliveredCount - alreadyLoadedForReq);
    const available = Math.max(0, (homeEcon.stock[activeReq.itemId] ?? 0) - 1);
    const room = caravan.capacity - currentTotal;
    const loadAmt = Math.min(remainingNeeded, available, room, 6);
    if (loadAmt > 0) {
      homeEcon.stock[activeReq.itemId] = (homeEcon.stock[activeReq.itemId] ?? 0) - loadAmt;
      caravan.cargo[activeReq.itemId] = (caravan.cargo[activeReq.itemId] ?? 0) + loadAmt;
      currentTotal += loadAmt;
      loadedThisPass += loadAmt;
    }
  }

  // 3. Load deficit goods for chosen target, then any town surpluses to fill the caravan up to capacity
  if (chosen && currentTotal < caravan.capacity) {
    const deficitItems = Object.entries(chosen.deficits).sort((a, b) => b[1] - a[1]);
    for (const [itemId, want] of deficitItems) {
      if (currentTotal >= caravan.capacity) break;
      const available = Math.max(0, (homeEcon.stock[itemId] ?? 0) - 2);
      const room = caravan.capacity - currentTotal;
      const loadAmt = Math.min(want, available, room, 5);
      if (loadAmt > 0) {
        homeEcon.stock[itemId] = (homeEcon.stock[itemId] ?? 0) - loadAmt;
        caravan.cargo[itemId] = (caravan.cargo[itemId] ?? 0) + loadAmt;
        currentTotal += loadAmt;
        loadedThisPass += loadAmt;
      }
    }
  }

  if (currentTotal < caravan.capacity) {
    const surpluses = getTownSurpluses(homeEcon, 10);
    for (const s of surpluses) {
      if (currentTotal >= caravan.capacity) break;
      const room = caravan.capacity - currentTotal;
      const loadAmt = Math.min(s.surplus, room, 4);
      if (loadAmt > 0) {
        homeEcon.stock[s.itemId] = (homeEcon.stock[s.itemId] ?? 0) - loadAmt;
        caravan.cargo[s.itemId] = (caravan.cargo[s.itemId] ?? 0) + loadAmt;
        currentTotal += loadAmt;
        loadedThisPass += loadAmt;
      }
    }
  }

  // STRICT RULE: Only a FULL caravan may depart! Under-filled caravans wait until full.
  if (currentTotal < caravan.capacity || !chosen) {
    return { loadedCount: loadedThisPass, departed: false };
  }

  const homeAnchor = getTownRoadAnchor(homeTown);
  caravan.targetKind = chosen.kind;
  caravan.targetId = chosen.id;
  caravan.targetName = chosen.name;
  caravan.targetTx = chosen.tx;
  caravan.targetTy = chosen.ty;
  caravan.activeRequestId = chosen.requestId ?? caravan.activeRequestId;
  caravan.status = 'traveling_outbound';
  caravan.lastDepartDay = worldSave.day;
  caravan.x = homeAnchor.tx * tileSize + 16;
  caravan.y = homeAnchor.ty * tileSize + 16;
  ensureCaravanEscorts(caravan, towns, tileSize);

  if (caravan.activeRequestId) {
    const req = worldSave.supplyRequests.find((r) => r.id === caravan.activeRequestId);
    if (req) req.status = 'in_transit';
  }

  return { loadedCount: loadedThisPass, departed: true, destinationName: chosen.name };
}

export function settleCaravanArrivalAtTarget(
  worldSave: WorldSave,
  caravan: TradeCaravan,
  towns: TownInfo[]
): {
  deliveredTotal: number;
  summary: string;
  goldSettled: number;
  fulfilledRequest?: SupplyRequest;
} {
  const econMap = ensureAllSettlementEconomies(worldSave, towns);
  const homeEcon = econMap[caravan.homeTownName];
  if (!worldSave.strongholdSupplies) worldSave.strongholdSupplies = {};
  if (!worldSave.supplyRequests) worldSave.supplyRequests = [];

  let deliveredTotal = 0;
  let tradeValueCopper = 0;
  let fulfilledRequest: SupplyRequest | undefined;

  if (caravan.targetKind === 'town') {
    const destEcon = econMap[caravan.targetName];
    if (destEcon) {
      for (const [itemId, qty] of Object.entries(caravan.cargo)) {
        if (qty <= 0) continue;
        const meta = MARKET_ITEM_META[itemId];
        const unitVal = meta ? (meta.baseValue < 100 ? meta.baseValue * 100 : meta.baseValue) : 400;
        destEcon.stock[itemId] = Math.min(80, (destEcon.stock[itemId] ?? 0) + qty);
        tradeValueCopper += Math.round(unitVal * 0.72 * qty);
        deliveredTotal += qty;
      }
      const payable = Math.min(tradeValueCopper, Math.max(0, destEcon.treasuryGold - 2500));
      if (payable > 0 && homeEcon) {
        destEcon.treasuryGold -= payable;
        caravan.goldCarried += payable;
      }
      tradeValueCopper = payable;
    }
  } else if (caravan.targetKind === 'stronghold' && caravan.targetId) {
    const shStock = worldSave.strongholdSupplies[caravan.targetId] ?? {};
    for (const [itemId, qty] of Object.entries(caravan.cargo)) {
      if (qty <= 0) continue;
      shStock[itemId] = Math.min(60, (shStock[itemId] ?? 0) + qty);
      deliveredTotal += qty;
    }
    worldSave.strongholdSupplies[caravan.targetId] = shStock;
    caravan.goldCarried += Math.max(400, deliveredTotal * 120);
    tradeValueCopper = caravan.goldCarried;
  }

  for (const req of worldSave.supplyRequests) {
    if (req.status === 'fulfilled') continue;
    const destMatch =
      req.targetKind === caravan.targetKind &&
      (req.toTownName === caravan.targetName ||
        (req.targetKind === 'stronghold' && req.targetStrongholdId === caravan.targetId));
    const deliveredAmt = caravan.cargo[req.itemId] ?? 0;
    if (destMatch && deliveredAmt > 0 && req.fromTownName === caravan.homeTownName) {
      req.deliveredCount = Math.min(req.count, req.deliveredCount + deliveredAmt);
      if (req.deliveredCount >= req.count) {
        req.status = 'fulfilled';
        fulfilledRequest = req;
      }
    }
  }

  caravan.cargo = {};
  if (caravan.targetKind === 'town') {
    const destEcon = econMap[caravan.targetName];
    if (destEcon) {
      const returnSurplus = getTownSurpluses(destEcon, 10);
      let loadedBack = 0;
      for (const s of returnSurplus) {
        if (loadedBack >= caravan.capacity) break;
        const take = Math.min(s.surplus, caravan.capacity - loadedBack, 5);
        if (take > 0) {
          destEcon.stock[s.itemId] = (destEcon.stock[s.itemId] ?? 0) - take;
          caravan.cargo[s.itemId] = (caravan.cargo[s.itemId] ?? 0) + take;
          loadedBack += take;
        }
      }
    }
  }

  caravan.activeRequestId = undefined;
  caravan.status = 'traveling_return';
  const homeTown = towns.find((t) => t.name === caravan.homeTownName);
  if (homeTown) {
    const homeAnchor = getTownRoadAnchor(homeTown);
    caravan.targetTx = homeAnchor.tx;
    caravan.targetTy = homeAnchor.ty;
  }

  return {
    deliveredTotal,
    goldSettled: tradeValueCopper,
    fulfilledRequest,
    summary: `${caravan.guildOverseerName} delivered ${deliveredTotal} supplies from ${caravan.homeTownName} to ${caravan.targetName}.`,
  };
}

export function settleCaravanReturnHome(
  worldSave: WorldSave,
  caravan: TradeCaravan,
  towns: TownInfo[]
): number {
  const econMap = ensureAllSettlementEconomies(worldSave, towns);
  const homeEcon = econMap[caravan.homeTownName];
  let returnDelivered = 0;
  if (homeEcon) {
    for (const [itemId, qty] of Object.entries(caravan.cargo)) {
      if (qty <= 0) continue;
      homeEcon.stock[itemId] = Math.min(80, (homeEcon.stock[itemId] ?? 0) + qty);
      returnDelivered += qty;
    }
    if (caravan.goldCarried > 0) {
      homeEcon.treasuryGold = Math.min(9500000, homeEcon.treasuryGold + caravan.goldCarried);
    }
  }
  caravan.cargo = {};
  caravan.goldCarried = 0;
  caravan.targetKind = 'town';
  caravan.targetId = undefined;
  caravan.targetName = caravan.homeTownName;
  caravan.status = 'loading';
  caravan.waitTimer = 3.5;
  for (const esc of caravan.escorts ?? []) {
    esc.hp = esc.maxHp;
    esc.downedTimer = 0;
    esc.hitFlash = 0;
  }
  return returnDelivered;
}

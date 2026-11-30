import {
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterSave,
  CombatStyleUsage,
  DetectedClass,
  EnemyKind,
  FactionId,
  InventoryItem,
  MountDef,
  MountId,
  PixelGrid16,
  RaceDef,
  RaceId,
  ShieldDef,
  SpellDef,
  SpellDelivery,
  SpellElement,
  SpellModifier,
  TileType,
  WeaponDef,
  WeaponKind,
  WeaponMaterial,
} from '../types/game';
import {
  DEFAULT_HERO_SPRITE,
  ITEM_SPRITES,
  NAMED_SPRITES,
  SPRITE_ASHBORN_HERO,
  SPRITE_BATTLEAXE,
  SPRITE_BOW,
  SPRITE_CHESTPLATE,
  SPRITE_CROSSBOW,
  SPRITE_CROWN_EMBER,
  SPRITE_DAGGER,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
  SPRITE_FIREBALL,
  SPRITE_GREAVES,
  SPRITE_HELM,
  SPRITE_KNUCKLES,
  SPRITE_MACE,
  SPRITE_SHADOWBOLT,
  SPRITE_SHIELD,
  SPRITE_SPEAR,
  SPRITE_STAFF,
  SPRITE_SUNBLADE,
  SPRITE_SWORD,
} from './pixelArt';
import { getDefaultWeaponSprite } from './customDefaults';

export const RACES: Record<RaceId, RaceDef> = {
  human: {
    id: 'human',
    name: 'Human',
    lore: 'Adaptable frontier folk forged by hard winters and endless sieges.',
    bonuses: '+2 Forging · +1 Might · +1 Agility',
    mightBonus: 1,
    agilityBonus: 1,
    arcanaBonus: 0,
    stealthBonus: 0,
    defenseBonus: 0,
    forgingBonus: 2,
    hpBonus: 10,
  },
  elf: {
    id: 'elf',
    name: 'Gloomwood Elf',
    lore: 'Keen-eyed archers and mist-walkers attuned to ancient forest wards.',
    bonuses: '+3 Agility · +2 Arcana · +2 Stealth',
    mightBonus: 0,
    agilityBonus: 3,
    arcanaBonus: 2,
    stealthBonus: 2,
    defenseBonus: 0,
    forgingBonus: 0,
    hpBonus: 0,
  },
  dwarf: {
    id: 'dwarf',
    name: 'Crag Dwarf',
    lore: 'Master metalsmiths of the Shattered Crags whose anvils never cool.',
    bonuses: '+4 Forging · +3 Might · +2 Def · +25 HP',
    mightBonus: 3,
    agilityBonus: 0,
    arcanaBonus: 0,
    stealthBonus: 0,
    defenseBonus: 2,
    forgingBonus: 4,
    hpBonus: 25,
  },
  ashborn: {
    id: 'ashborn',
    name: 'Ashborn Tiefling',
    lore: 'Ember-touched descendants bound to shadow and flame magic.',
    bonuses: '+4 Arcana · +3 Stealth · +15 MP',
    mightBonus: 0,
    agilityBonus: 1,
    arcanaBonus: 4,
    stealthBonus: 3,
    defenseBonus: 0,
    forgingBonus: 1,
    hpBonus: 5,
  },
};

export const MOUNTS: Record<MountId, MountDef> = {
  none: {
    id: 'none',
    name: 'On Foot',
    speedBonus: 0,
    armorBonus: 0,
    stealthBonus: 0,
    costGold: 0,
    spriteKey: 'ashwood_steed',
  },
  ashwood_steed: {
    id: 'ashwood_steed',
    name: 'Ashwood Steed',
    speedBonus: 72,
    armorBonus: 1,
    stealthBonus: 0,
    costGold: 60,
    spriteKey: 'ashwood_steed',
  },
  warhorse: {
    id: 'warhorse',
    name: 'Armored Warhorse',
    speedBonus: 82,
    armorBonus: 6,
    stealthBonus: 0,
    costGold: 160,
    spriteKey: 'warhorse',
  },
  shadow_worg: {
    id: 'shadow_worg',
    name: 'Shadow Worg',
    speedBonus: 95,
    armorBonus: 2,
    stealthBonus: 5,
    costGold: 220,
    spriteKey: 'shadow_worg',
  },
};

export const ITEM_CATALOG: Record<string, Omit<InventoryItem, 'count'>> = {
  wood: {
    id: 'wood',
    name: 'Timber Log',
    category: 'resource',
    description: 'Felled from oaks & gloomwood pines. Used for palisades, tools, and fuel.',
  },
  stone: {
    id: 'stone',
    name: 'Granite Block',
    category: 'resource',
    description: 'Quarried stone for fortified bastions, smelters, and mills.',
  },
  iron_ore: {
    id: 'iron_ore',
    name: 'Raw Iron Ore',
    category: 'resource',
    description: 'Mined with a Pickaxe in Shattered Crags. Smelt into Iron Ingots.',
  },
  iron_ingot: {
    id: 'iron_ingot',
    name: 'Iron Ingot',
    category: 'resource',
    description: 'Smelted metal bars used at the Forge and Anvil for weapons and armor.',
  },
  runestone: {
    id: 'runestone',
    name: 'Runestone Shard',
    category: 'resource',
    description: 'Arcane mineral humming with ancient light. Powers spells and runesteel.',
  },
  runesteel_ingot: {
    id: 'runesteel_ingot',
    name: 'Runesteel Ingot',
    category: 'resource',
    description: 'Masterwork alloy smelted from Iron Ingots and Runestone Shards.',
  },
  shadow_herb: {
    id: 'shadow_herb',
    name: 'Night-Moss Herb',
    category: 'resource',
    description: 'Thrives in thick fog & marshes. Milled into Arcane Powder or brewed.',
  },
  fine_flour: {
    id: 'fine_flour',
    name: 'Milled Flour',
    category: 'resource',
    description: 'Ground at a Grain Mill. Bakes rich Hearth Rations.',
  },
  arcane_powder: {
    id: 'arcane_powder',
    name: 'Arcane Powder',
    category: 'resource',
    description: 'Milled Night-Moss reagent for Mana Vials and enchanted gear.',
  },
  bone_shard: {
    id: 'bone_shard',
    name: 'Bleached Bone Shard',
    category: 'resource',
    description: 'Splintered undead bone dropped in combat. Fletched into arrows or ground at a mill.',
  },
  berries: {
    id: 'berries',
    name: 'Wild Berries',
    category: 'consumable',
    description: 'Foraged sustenance. Restores 12 HP and 20 Food.',
    healHp: 12,
    restoreFood: 20,
  },
  raw_fish: {
    id: 'raw_fish',
    name: 'Mire Trout',
    category: 'consumable',
    description: 'Caught from dark waters. Restores 22 HP and 35 Food.',
    healHp: 22,
    restoreFood: 35,
  },
  bread: {
    id: 'bread',
    name: 'Hearth Ration',
    category: 'consumable',
    description: 'Hearty provision. Restores 35 HP, 50 Food, and 25 Warmth.',
    healHp: 35,
    restoreFood: 50,
    restoreWarmth: 25,
  },
  healing_salve: {
    id: 'healing_salve',
    name: 'Sunroot Salve',
    category: 'consumable',
    description: 'Golden herbal poultice. Restores 60 HP immediately.',
    healHp: 60,
  },
  mana_vial: {
    id: 'mana_vial',
    name: 'Aether Vial',
    category: 'consumable',
    description: 'Distilled arcane elixir. Restores 55 Mana.',
    restoreMana: 55,
  },
  arrow_bundle: {
    id: 'arrow_bundle',
    name: 'Iron Arrows',
    category: 'ammo',
    description: 'Fletched ammunition for bows.',
  },
  bolt_bundle: {
    id: 'bolt_bundle',
    name: 'Steel Crossbow Bolts',
    category: 'ammo',
    description: 'Heavy armor-piercing quarrels fired by crossbows.',
  },
  axe: {
    id: 'axe',
    name: "Woodcutter's Axe",
    category: 'tool',
    description: 'Specialized felling tool. Harvests Oak & Pine trees at 2x speed.',
  },
  pickaxe: {
    id: 'pickaxe',
    name: 'Iron Pickaxe',
    category: 'tool',
    description: 'Mining tool for Granite, Iron Ore, and Runestone veins.',
  },
  shovel: {
    id: 'shovel',
    name: 'Iron Spade',
    category: 'tool',
    description: 'Digs trenches & irrigation channels. Connect to water to auto-irrigate nearby crops.',
  },
  repair_hammer: {
    id: 'repair_hammer',
    name: 'Mason Hammer',
    category: 'tool',
    description: 'Click damaged walls, gates, or towers to repair them with timber/stone.',
  },
  fishing_rod: {
    id: 'fishing_rod',
    name: 'Ashwood Rod',
    category: 'tool',
    description: 'Cast into water tiles to fish for Mire Trout and sunken runestones.',
  },
  hoe: {
    id: 'hoe',
    name: 'Iron Hoe',
    category: 'tool',
    description: 'Tills fertile soil in meadows & marshes for planting crops.',
  },
  wheat_seed: {
    id: 'wheat_seed',
    name: 'Hearty Wheat Seeds',
    category: 'seed',
    description: 'Grows into wheat for milling into Hearth Rations.',
    cropToPlant: 'wheat',
  },
  sunroot_seed: {
    id: 'sunroot_seed',
    name: 'Sunroot Spores',
    category: 'seed',
    description: 'Grows medicinal Sunroot for potent healing salves.',
    cropToPlant: 'sunroot',
  },
  nightshade_seed: {
    id: 'nightshade_seed',
    name: 'Nightshade Seeds',
    category: 'seed',
    description: 'Arcane flora harvested for Mana Vials and shadow reagents.',
    cropToPlant: 'nightshade',
  },
  dirt_path: {
    id: 'dirt_path',
    name: 'Packed Dirt Path',
    category: 'structure',
    description: 'Tamped frontier road (+12% movement speed). Bridges mud & clears grass.',
    tileToPlace: 'dirt_path',
  },
  cobble_path: {
    id: 'cobble_path',
    name: 'Cobblestone Road',
    category: 'structure',
    description: 'Fitted flagstone highway (+20% movement speed).',
    tileToPlace: 'cobble_path',
  },
  wood_bridge: {
    id: 'wood_bridge',
    name: 'Timber Bridge',
    category: 'structure',
    description: 'Span across water, trenches, or marshland safely (+8% speed).',
    tileToPlace: 'wood_bridge',
  },
  wood_wall: {
    id: 'wood_wall',
    name: 'Timber Palisade',
    category: 'structure',
    description: 'Defensive wooden wall that blocks undead hordes.',
    tileToPlace: 'wood_wall',
  },
  stone_wall: {
    id: 'stone_wall',
    name: 'Bastion Stone Wall',
    category: 'structure',
    description: 'Heavy fortified masonry capable of withstanding siege.',
    tileToPlace: 'stone_wall',
  },
  gate_closed: {
    id: 'gate_closed',
    name: 'Reinforced Gate',
    category: 'structure',
    description: 'Press E to open/close; blocks undead when shut.',
    tileToPlace: 'gate_closed',
  },
  wood_floor: {
    id: 'wood_floor',
    name: 'Timber Flooring',
    category: 'structure',
    description: 'Interior floor that increases movement speed.',
    tileToPlace: 'wood_floor',
  },
  torch_post: {
    id: 'torch_post',
    name: 'Brazier Torch',
    category: 'structure',
    description: 'Pushes back the dark fog of war and warms nearby allies.',
    tileToPlace: 'torch_post',
  },
  watchtower: {
    id: 'watchtower',
    name: 'Sentry Brazier Tower',
    category: 'structure',
    description: 'Automated defense tower that fires flaming bolts at undead in range.',
    tileToPlace: 'watchtower',
  },
  bedroll: {
    id: 'bedroll',
    name: 'Colonist Bedroll',
    category: 'structure',
    description: 'Allows recruited colonists to recover stamina and morale.',
    tileToPlace: 'bedroll',
  },
  smelter: {
    id: 'smelter',
    name: 'Stone Smelter',
    category: 'structure',
    description: 'Functional furnace. Press E nearby to smelt ore into Iron & Runesteel Ingots.',
    tileToPlace: 'smelter',
  },
  forge: {
    id: 'forge',
    name: 'Bastion Forge',
    category: 'structure',
    description: 'Functional smithy hearth. Press E nearby to heat ingots & forge gear.',
    tileToPlace: 'forge',
  },
  anvil: {
    id: 'anvil',
    name: 'Runic Anvil',
    category: 'structure',
    description: 'Functional anvil. Press E nearby to craft custom pixel weapons & armor.',
    tileToPlace: 'anvil',
  },
  mill: {
    id: 'mill',
    name: 'Granite Millstone',
    category: 'structure',
    description: 'Carved granite rotary millstone. Press E nearby to grind grain & herbs into flour & powders.',
    tileToPlace: 'mill',
  },
  mirror: {
    id: 'mirror',
    name: 'Standing Mirror',
    category: 'structure',
    description: 'Polished silver-glass mirror. Press E nearby to customize your Hero appearance sprite.',
    tileToPlace: 'mirror',
  },
  beast_groomer: {
    id: 'beast_groomer',
    name: 'Beast Groomer Post',
    category: 'structure',
    description: 'Saddler & brush post. Press E nearby to customize your mount sprite.',
    tileToPlace: 'beast_groomer',
  },
  alchemy_altar: {
    id: 'alchemy_altar',
    name: 'Arcane Lectern',
    category: 'structure',
    description: 'Runic spellwriting altar. Press E nearby to paint & weave custom spell projectiles.',
    tileToPlace: 'alchemy_altar',
  },
  deed_sign: {
    id: 'deed_sign',
    name: 'Village Deed Sign',
    category: 'structure',
    description: 'Place beside a village home you built to Sell, Rent to villagers, or Donate to the town.',
    tileToPlace: 'deed_sign',
  },
  door: {
    id: 'door',
    name: 'Timber Door',
    category: 'structure',
    description: 'Press E to enter a multi-floor building interior.',
    tileToPlace: 'door',
  },
  stairs_up: {
    id: 'stairs_up',
    name: 'Timber Stairwell',
    category: 'structure',
    description: 'Place inside a building interior to add and climb an upper floor (2F, 3F+).',
    tileToPlace: 'stairs_up',
  },
  chest: {
    id: 'chest',
    name: 'Wood Chest',
    category: 'structure',
    description: 'Iron-banded storage chest for your home or stronghold.',
    tileToPlace: 'chest',
  },
  stronghold_banner: {
    id: 'stronghold_banner',
    name: 'Stronghold Banner',
    category: 'structure',
    weight: 2.5,
    description: 'Claims an 18-tile stronghold zone, displays your bastion name, and rallies colonists.',
    tileToPlace: 'stronghold_banner',
  },
};

export interface CraftingRecipe {
  id: string;
  outputId: string;
  outputCount: number;
  category: 'defense' | 'survival' | 'farming' | 'alchemy' | 'stations' | 'tools';
  station?: 'smelter' | 'forge' | 'mill' | 'anvil';
  ingredients: { id: string; count: number }[];
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Workstations
  { id: 'r_smelter', outputId: 'smelter', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 8 }, { id: 'wood', count: 3 }] },
  { id: 'r_forge', outputId: 'forge', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 6 }, { id: 'iron_ore', count: 4 }] },
  { id: 'r_anvil', outputId: 'anvil', outputCount: 1, category: 'stations', ingredients: [{ id: 'iron_ingot', count: 3 }, { id: 'stone', count: 4 }] },
  { id: 'r_mill', outputId: 'mill', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 8 }, { id: 'stone', count: 6 }] },
  { id: 'r_mirror', outputId: 'mirror', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_groomer', outputId: 'beast_groomer', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 2 }] },
  { id: 'r_altar', outputId: 'alchemy_altar', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 5 }, { id: 'runestone', count: 2 }] },
  { id: 'r_deed_sign', outputId: 'deed_sign', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ore', count: 1 }] },
  // Smelter Recipes
  { id: 'r_smelt_iron', outputId: 'iron_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smelt_rune', outputId: 'runesteel_ingot', outputCount: 1, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 2 }] },
  // Mill Recipes
  { id: 'r_mill_flour', outputId: 'fine_flour', outputCount: 3, category: 'farming', station: 'mill', ingredients: [{ id: 'berries', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_mill_powder', outputId: 'arcane_powder', outputCount: 2, category: 'alchemy', station: 'mill', ingredients: [{ id: 'shadow_herb', count: 2 }] },
  // Forge & Tools
  { id: 'r_axe', outputId: 'axe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_pickaxe', outputId: 'pickaxe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 2 }] },
  { id: 'r_shovel', outputId: 'shovel', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hammer', outputId: 'repair_hammer', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hoe', outputId: 'hoe', outputCount: 1, category: 'tools', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_rod', outputId: 'fishing_rod', outputCount: 1, category: 'tools', ingredients: [{ id: 'wood', count: 3 }] },
  // Infrastructure & Defense
  { id: 'r_dirt_path', outputId: 'dirt_path', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 1 }, { id: 'stone', count: 1 }] },
  { id: 'r_cobble_path', outputId: 'cobble_path', outputCount: 4, category: 'defense', ingredients: [{ id: 'stone', count: 3 }] },
  { id: 'r_wood_bridge', outputId: 'wood_bridge', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_wood_wall', outputId: 'wood_wall', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_stone_wall', outputId: 'stone_wall', outputCount: 2, category: 'defense', ingredients: [{ id: 'stone', count: 4 }] },
  { id: 'r_gate', outputId: 'gate_closed', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_floor', outputId: 'wood_floor', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 2 }] },
  { id: 'r_door', outputId: 'door', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_stairs', outputId: 'stairs_up', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 6 }] },
  { id: 'r_torch', outputId: 'torch_post', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'stone', count: 1 }] },
  { id: 'r_tower', outputId: 'watchtower', outputCount: 1, category: 'defense', ingredients: [{ id: 'stone', count: 6 }, { id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 1 }] },
  { id: 'r_bedroll', outputId: 'bedroll', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 3 }, { id: 'berries', count: 2 }] },
  { id: 'r_chest', outputId: 'chest', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 6 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_stronghold_banner', outputId: 'stronghold_banner', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }, { id: 'berries', count: 2 }] },
  // Survival & Alchemy
  { id: 'r_arrows', outputId: 'arrow_bundle', outputCount: 14, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_bone_arrows', outputId: 'arrow_bundle', outputCount: 10, category: 'survival', ingredients: [{ id: 'wood', count: 2 }, { id: 'bone_shard', count: 2 }] },
  { id: 'r_bolts', outputId: 'bolt_bundle', outputCount: 12, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_bread', outputId: 'bread', outputCount: 2, category: 'survival', ingredients: [{ id: 'berries', count: 3 }, { id: 'wood', count: 1 }] },
  { id: 'r_bread_flour', outputId: 'bread', outputCount: 4, category: 'survival', station: 'forge', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salve', outputId: 'healing_salve', outputCount: 1, category: 'alchemy', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_mana', outputId: 'mana_vial', outputCount: 1, category: 'alchemy', ingredients: [{ id: 'arcane_powder', count: 1 }, { id: 'runestone', count: 1 }] },
  // Seeds
  { id: 'r_wheat', outputId: 'wheat_seed', outputCount: 3, category: 'farming', ingredients: [{ id: 'berries', count: 2 }] },
  { id: 'r_sunroot', outputId: 'sunroot_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_nightshade', outputId: 'nightshade_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'shadow_herb', count: 2 }] },
];

export const STRUCTURE_HP: Partial<Record<TileType, number>> = {
  dirt_path: 120,
  cobble_path: 200,
  wood_bridge: 140,
  wood_wall: 95,
  stone_wall: 240,
  gate_closed: 130,
  gate_open: 130,
  torch_post: 55,
  watchtower: 190,
  bedroll: 50,
  chest: 120,
  forge: 160,
  anvil: 180,
  smelter: 180,
  mill: 160,
  guild_board: 200,
  alchemy_altar: 150,
  mirror: 90,
  beast_groomer: 110,
  deed_sign: 90,
  door: 140,
  stairs_up: 140,
  stairs_down: 140,
  stronghold_banner: 180,
  hearth: 9999,
};

export function getForgingPixelBudget(forgingSkill: number): number {
  return Math.min(256, 48 + Math.max(1, forgingSkill) * 10);
}

export function computeWeaponStats(
  kind: WeaponKind,
  material: WeaponMaterial,
  playerLevel = 1,
  forgingSkill = 1
) {
  const matMult: Record<WeaponMaterial, number> = {
    wood: 0.85,
    iron: 1.2,
    runesteel: 1.65,
    blightbone: 1.9,
  };
  const scale = matMult[material] * (1 + (playerLevel - 1) * 0.06 + (forgingSkill - 1) * 0.035);
  if (kind === 'knuckles') {
    return {
      damage: Math.round(11 * scale),
      speed: 4.1,
      range: 36,
      staminaCost: 4,
      critMultiplier: 2.2,
    };
  }
  if (kind === 'dagger') {
    return {
      damage: Math.round(13 * scale),
      speed: 3.3,
      range: 42,
      staminaCost: 6,
      critMultiplier: 2.8,
    };
  }
  if (kind === 'axe') {
    return {
      damage: Math.round(26 * scale),
      speed: 1.45,
      range: 54,
      staminaCost: 13,
      critMultiplier: 1.85,
    };
  }
  if (kind === 'sword') {
    return {
      damage: Math.round(22 * scale),
      speed: 1.9,
      range: 56,
      staminaCost: 11,
      critMultiplier: 1.7,
    };
  }
  if (kind === 'mace') {
    return {
      damage: Math.round(25 * scale),
      speed: 1.35,
      range: 52,
      staminaCost: 13,
      critMultiplier: 1.6,
    };
  }
  if (kind === 'spear') {
    return {
      damage: Math.round(20 * scale),
      speed: 1.7,
      range: 84,
      staminaCost: 10,
      critMultiplier: 1.85,
    };
  }
  if (kind === 'bow') {
    return {
      damage: Math.round(19 * scale),
      speed: 1.6,
      range: 360,
      staminaCost: 9,
      critMultiplier: 2.0,
    };
  }
  if (kind === 'crossbow') {
    return {
      damage: Math.round(30 * scale),
      speed: 1.05,
      range: 410,
      staminaCost: 11,
      critMultiplier: 2.35,
    };
  }
  return {
    damage: Math.round(15 * scale),
    speed: 1.5,
    range: 52,
    staminaCost: 8,
    critMultiplier: 1.5,
  };
}

export function computeArmorStats(
  slot: ArmorSlot,
  material: WeaponMaterial,
  playerLevel = 1,
  forgingSkill = 1
) {
  const matBase: Record<WeaponMaterial, number> = {
    wood: 2,
    iron: 4,
    runesteel: 7,
    blightbone: 9,
  };
  const slotMult = slot === 'chest' ? 1.5 : slot === 'legs' ? 1.15 : 1;
  const lvlScale = 1 + (playerLevel - 1) * 0.07 + (forgingSkill - 1) * 0.04;
  return {
    defense: Math.max(1, Math.round(matBase[material] * slotMult * lvlScale)),
    hpBonus: Math.round((material === 'wood' ? 6 : material === 'iron' ? 14 : 24) * slotMult * lvlScale),
    arcanaBonus: material === 'runesteel' ? 3 : material === 'blightbone' ? 4 : 0,
    stealthBonus: material === 'wood' ? 2 : material === 'blightbone' ? 3 : 0,
  };
}

export function computeSpellStats(
  element: SpellElement,
  delivery: SpellDelivery,
  modifiers: SpellModifier[]
) {
  const baseDmg =
    delivery === 'bolt' ? 28 : delivery === 'spread' ? 16 : delivery === 'orbit' ? 14 : 20;
  const elemBonus = element === 'fire' ? 4 : element === 'shadow' ? 3 : element === 'frost' ? 1 : 2;
  const modCost = modifiers.length * 4;
  const baseMana = delivery === 'bolt' ? 12 : delivery === 'spread' ? 20 : delivery === 'orbit' ? 24 : 28;
  return {
    damage: baseDmg + elemBonus + modifiers.length * 2,
    manaCost: baseMana + modCost,
    speed: delivery === 'bolt' ? 340 : 250,
    range: delivery === 'nova' ? 160 : 320,
  };
}

export function detectFightingStyle(usage: CombatStyleUsage): DetectedClass {
  const entries: { cls: DetectedClass; val: number }[] = [
    { cls: 'Bladewarden', val: usage.bladeHits },
    { cls: 'Shadowstalker', val: usage.daggerStealthHits * 1.4 },
    { cls: 'Deadeye', val: usage.bowShots },
    { cls: 'Spellweaver', val: usage.spellCasts * 1.2 },
    { cls: 'Bastion Sentinel', val: usage.shieldBlocks * 1.5 },
  ];
  entries.sort((a, b) => b.val - a.val);
  if (entries[0].val < 3) return 'Traveler';
  return entries[0].cls;
}

export const LEVEL10_SPECIALIZATIONS: Record<
  DetectedClass,
  { title: string; bonusDesc: string; statBoost: { might?: number; agility?: number; arcana?: number; stealth?: number; defense?: number } }
> = {
  Traveler: {
    title: 'Hearth Vanguard',
    bonusDesc: '+4 Might · +4 Defense · All-round survival mastery',
    statBoost: { might: 4, defense: 4 },
  },
  Bladewarden: {
    title: 'Dreadknight Commander',
    bonusDesc: '+7 Might · +4 Defense · Heavy cleaving mastery',
    statBoost: { might: 7, defense: 4 },
  },
  Shadowstalker: {
    title: 'Nightblade Assassin',
    bonusDesc: '+7 Stealth · +5 Agility · Lethal ambush crits',
    statBoost: { stealth: 7, agility: 5 },
  },
  Deadeye: {
    title: 'Gloomwood Marksman',
    bonusDesc: '+7 Agility · +4 Stealth · Swift precision volleys',
    statBoost: { agility: 7, stealth: 4 },
  },
  Spellweaver: {
    title: 'Archon of Ash',
    bonusDesc: '+8 Arcana · +3 Agility · Arcane overload mastery',
    statBoost: { arcana: 8, agility: 3 },
  },
  'Bastion Sentinel': {
    title: 'Ironclad Bulwark',
    bonusDesc: '+8 Defense · +4 Might · Unbreakable shield wall',
    statBoost: { defense: 8, might: 4 },
  },
};

export function getGuildRankLabel(points: number): string {
  if (points >= 500) return 'S-Rank Grandmaster';
  if (points >= 320) return 'A-Rank Champion';
  if (points >= 200) return 'B-Rank Veteran';
  if (points >= 110) return 'C-Rank Warden';
  if (points >= 50) return 'D-Rank Ranger';
  if (points >= 15) return 'E-Rank Initiate';
  return 'F-Rank Aspirant';
}

export const FACTION_META: Record<
  FactionId,
  { id: FactionId; name: string; shortName: string; desc: string }
> = {
  guild: {
    id: 'guild',
    name: "Adventurers' Guild",
    shortName: 'Guild',
    desc: 'Bounty contracts, guild relics, and frontier monster hunting.',
  },
  hearthwardens: {
    id: 'hearthwardens',
    name: 'The Hearthwardens',
    shortName: 'Hearthwardens',
    desc: 'Bastion builders, smiths, and defenders of surviving towns.',
  },
  ashen_order: {
    id: 'ashen_order',
    name: 'The Ashen Order',
    shortName: 'Ashen Order',
    desc: 'Scholars of runestones and banes of the necromancer covens.',
  },
};

export function getFactionStanding(rep: number): string {
  if (rep >= 150) return 'Exalted';
  if (rep >= 80) return 'Honored';
  if (rep >= 30) return 'Friendly';
  if (rep >= 0) return 'Neutral';
  return 'Unfriendly';
}

export function getFactionDiscount(rep: number): { mult: number; label: string; hostile: boolean } {
  if (rep < 0) return { mult: Infinity, label: 'Unfriendly (Refuses Trade)', hostile: true };
  if (rep >= 150) return { mult: 0.7, label: 'Exalted (-30% Cost)', hostile: false };
  if (rep >= 80) return { mult: 0.8, label: 'Honored (-20% Cost)', hostile: false };
  if (rep >= 30) return { mult: 0.9, label: 'Friendly (-10% Cost)', hostile: false };
  return { mult: 1.0, label: 'Neutral', hostile: false };
}

export interface BestiaryDef {
  name: string;
  threat: 'Low' | 'Moderate' | 'High' | 'Boss';
  lore: string;
  behavior: string;
  weakness: string;
  drops: string[];
}

export const BESTIARY_DEFS: Record<EnemyKind, BestiaryDef> = {
  corpse: {
    name: 'Shambling Corpse',
    threat: 'Low',
    lore: 'Risen villagers and fallen scouts animated by drifting necromantic miasma.',
    behavior: 'Relentlessly marches toward the Hearth or nearest defender, bashing wooden palisades.',
    weakness: 'Slow windup; easily staggered by maces, parries, or slowed in flooded trenches.',
    drops: ['gold_coin', 'bone_shard'],
  },
  bone_archer: {
    name: 'Bone Archer',
    threat: 'Moderate',
    lore: 'Ancient frontier marksmen whose hollow eye-sockets still track torchlight.',
    behavior: 'Keeps mid-range distance and looses jagged bone arrows over low barricades.',
    weakness: 'Fragile frame; shield blocks negate bolts and crossbows pierce cleanly.',
    drops: ['gold_coin', 'bone_shard', 'arrow_bundle'],
  },
  fog_stalker: {
    name: 'Fog Stalker',
    threat: 'High',
    lore: 'Gaunt mist-bound predators that prowl thick fog banks and ambush careless travelers.',
    behavior: 'Dashes rapidly with short attack windups; thrives during Miasma Fog.',
    weakness: 'Reveal with Brazier Torches; punish fast lunges with knuckles or parries.',
    drops: ['gold_coin', 'shadow_herb', 'bone_shard'],
  },
  blight_hound: {
    name: 'Blight Hound',
    threat: 'Moderate',
    lore: 'Feral pack beasts twisted by blighted ruins into tireless night-runners.',
    behavior: 'Fast flanking rushers that pressure archers and breach open gates.',
    weakness: 'Low poise; spears hold them at bay and irrigated trenches bog them down.',
    drops: ['gold_coin', 'bone_shard', 'berries'],
  },
  crypt_knight: {
    name: 'Crypt Knight',
    threat: 'High',
    lore: 'Oath-broken garrison champions entombed in corroded plate and bound by violet runes.',
    behavior: 'Heavily armored vanguard capable of smashing stone walls if left unchecked.',
    weakness: 'Battleaxes cleave armor and crossbows punch through plate; stagger with heavy maces.',
    drops: ['gold_coin', 'iron_ore', 'bone_shard'],
  },
  necromancer: {
    name: 'Necromancer',
    threat: 'Boss',
    lore: 'Coven cultists channeling the dying world’s rot to raise endless waves of corpses.',
    behavior: 'Fires dark soul bolts from afar and summons Shambling Corpses mid-battle.',
    weakness: 'Close the gap quickly with mounts or spears; drops Soul Shards & Runestones.',
    drops: ['gold_coin', 'soul_shard', 'runestone'],
  },
  wraith: {
    name: 'Barrow Wraith',
    threat: 'High',
    lore: 'Spectral guardians of ancient barrows, drifting through walls to drain the living.',
    behavior: 'Phases through fortifications at night, draining warmth and health on touch.',
    weakness: 'Holy spells and runesteel weapons disrupt their ethereal form; torchlight repels.',
    drops: ['gold_coin', 'soul_shard', 'shadow_herb'],
  },
  dire_bat: {
    name: 'Dire Bat',
    threat: 'Moderate',
    lore: 'Twine-winged abominations nesting in ruined towers, emerging at dusk to hunt.',
    behavior: 'Swoops from above in erratic patterns, striking then retreating to regroup.',
    weakness: 'Crossbows and spells punish their approach; netted trenches ground them.',
    drops: ['gold_coin', 'bone_shard', 'berries'],
  },
  plague_rider: {
    name: 'Plague Rider',
    threat: 'Boss',
    lore: 'Fallen knights mounted on undead steeds, spreading contagion across the frontier.',
    behavior: 'Charges at high speed, trampling walls and colonists; leaves a toxic trail.',
    weakness: 'Stone walls slow their charge; fire spells ignite their plague shroud.',
    drops: ['gold_coin', 'soul_shard', 'iron_ore', 'runestone'],
  },
};

export const UNIQUE_ITEMS: { weapons: WeaponDef[]; armors: ArmorDef[] } = {
  weapons: [
    {
      id: 'uniq_sunblade',
      name: "Aurelion's Sunblade",
      kind: 'sword',
      material: 'runesteel',
      damage: 46,
      speed: 2.15,
      range: 64,
      staminaCost: 9,
      critMultiplier: 2.1,
      sprite: [...SPRITE_SUNBLADE],
      crafted: false,
      isUnique: true,
      uniqueEffect: 'Blessed Relic · Cannot be reshaped · +15% Radiant Cleave',
    },
  ],
  armors: [
    {
      id: 'uniq_ember_crown',
      name: 'Crown of the Last Ember',
      slot: 'helm',
      material: 'runesteel',
      defense: 11,
      hpBonus: 35,
      arcanaBonus: 5,
      stealthBonus: 0,
      sprite: [...SPRITE_CROWN_EMBER],
      crafted: false,
      isUnique: true,
      uniqueEffect: 'Unique Relic · Cannot be reshaped · +5 Arcana & +35 HP',
    },
  ],
};

export function getWeaponGridSize(kind: WeaponKind): { w: number; h: number } {
  if (kind === 'knuckles') return { w: 1, h: 1 };
  if (kind === 'dagger') return { w: 1, h: 2 };
  if (kind === 'bow' || kind === 'crossbow') return { w: 2, h: 2 };
  if (kind === 'axe' || kind === 'mace') return { w: 2, h: 3 };
  return { w: 1, h: 3 };
}

export function getArmorGridSize(slot: ArmorSlot): { w: number; h: number } {
  if (slot === 'legs') return { w: 1, h: 2 };
  return { w: 2, h: 2 };
}

export function getItemGridSize(item: InventoryItem): { w: number; h: number } {
  if (item.gridW && item.gridH) return { w: item.gridW, h: item.gridH };
  if (item.category === 'tool') return { w: 1, h: 2 };
  if (item.category === 'structure') return { w: 1, h: 1 };
  return { w: 1, h: 1 };
}

export function getWeaponWeight(w: WeaponDef): number {
  if (w.weight !== undefined) return w.weight;
  const base =
    w.kind === 'knuckles'
      ? 1.2
      : w.kind === 'dagger'
        ? 1.8
        : w.kind === 'bow'
          ? 3.2
          : w.kind === 'staff'
            ? 3.8
            : w.kind === 'spear'
              ? 4.4
              : w.kind === 'crossbow'
                ? 5.2
                : w.kind === 'axe' || w.kind === 'mace'
                  ? 5.8
                  : 4.6;
  const mat = w.material === 'wood' ? 0.75 : w.material === 'iron' ? 1.15 : 1.0;
  return Number((base * mat).toFixed(1));
}

export function getShieldWeight(s: ShieldDef): number {
  if (s.weight !== undefined) return s.weight;
  const mat = s.material === 'wood' ? 4.2 : s.material === 'iron' ? 7.5 : 6.4;
  return Number(mat.toFixed(1));
}

export function getArmorWeight(a: ArmorDef): number {
  if (a.weight !== undefined) return a.weight;
  const slotBase = a.slot === 'chest' ? 12.0 : a.slot === 'legs' ? 7.5 : 5.2;
  const mat = a.material === 'wood' ? 0.55 : a.material === 'iron' ? 1.15 : 0.9;
  return Number((slotBase * mat).toFixed(1));
}

export function getItemWeight(item: InventoryItem): number {
  if (item.weight !== undefined) return item.weight * item.count;
  const unit =
    item.category === 'resource'
      ? item.id === 'stone' || item.id === 'iron_ore'
        ? 1.2
        : 0.7
      : item.category === 'tool'
        ? 3.2
        : item.category === 'structure'
          ? 2.0
          : item.category === 'ammo'
            ? 0.08
            : 0.35;
  return Number((unit * item.count).toFixed(1));
}

export interface BackpackDef {
  id: BackpackId;
  name: string;
  cols: number;
  rows: number;
  carryBonus: number;
  costGold: number;
  description: string;
}

export const BACKPACK_ORDER: BackpackId[] = [
  'satchel',
  'leather_pack',
  'traveler_rucksack',
  'ironbound_pack',
];

export const BACKPACK_DEFS: Record<BackpackId, BackpackDef> = {
  satchel: {
    id: 'satchel',
    name: "Adventurer's Satchel",
    cols: 10,
    rows: 7,
    carryBonus: 35,
    costGold: 0,
    description: 'Standard cloth-and-leather starter satchel (10x7 grid, +35 lbs capacity).',
  },
  leather_pack: {
    id: 'leather_pack',
    name: "Trader's Leather Pack",
    cols: 11,
    rows: 8,
    carryBonus: 65,
    costGold: 65,
    description: 'Stitched saddle-leather pack with side straps (11x8 grid, +65 lbs capacity).',
  },
  traveler_rucksack: {
    id: 'traveler_rucksack',
    name: "Traveler's Rucksack",
    cols: 12,
    rows: 9,
    carryBonus: 105,
    costGold: 135,
    description: 'Reinforced expedition rucksack built for long raids (12x9 grid, +105 lbs capacity).',
  },
  ironbound_pack: {
    id: 'ironbound_pack',
    name: 'Ironbound Expedition Pack',
    cols: 14,
    rows: 10,
    carryBonus: 165,
    costGold: 245,
    description: 'Iron-framed quartermaster haul pack (14x10 grid, +165 lbs capacity).',
  },
};

export function getBackpackDef(id?: BackpackId): BackpackDef {
  return (id && BACKPACK_DEFS[id]) ? BACKPACK_DEFS[id] : BACKPACK_DEFS.satchel;
}

export function getCarryCapacity(might: number, backpackId?: BackpackId): number {
  const pack = getBackpackDef(backpackId);
  return 110 + might * 5 + pack.carryBonus;
}

export function getTotalCarriedWeight(character: CharacterSave): number {
  let total = 0;
  for (const w of character.weapons) total += getWeaponWeight(w);
  for (const s of character.shields) total += getShieldWeight(s);
  for (const a of character.armors) total += getArmorWeight(a);
  for (const item of character.inventory) {
    if (item.count > 0) total += getItemWeight(item);
  }
  return Number(total.toFixed(1));
}

export interface PackLayoutEntry {
  key: string;
  kind: 'weapon' | 'shield' | 'armor' | 'item';
  id: string;
  name: string;
  w: number;
  h: number;
  gx: number;
  gy: number;
  weight: number;
  sprite: PixelGrid16;
  count?: number;
  subtitle: string;
  weapon?: WeaponDef;
  shield?: ShieldDef;
  armor?: ArmorDef;
  item?: InventoryItem;
}

function collectPackEntries(character: CharacterSave): Omit<PackLayoutEntry, 'gx' | 'gy'>[] {
  const list: Omit<PackLayoutEntry, 'gx' | 'gy'>[] = [];
  for (const w of character.weapons) {
    if (w.id === character.equippedWeaponId) continue;
    const sz = getWeaponGridSize(w.kind);
    list.push({
      key: `weapon:${w.id}`,
      kind: 'weapon',
      id: w.id,
      name: w.name,
      w: sz.w,
      h: sz.h,
      weight: getWeaponWeight(w),
      sprite: w.sprite,
      subtitle: `${w.material} ${w.kind} · ${w.damage} DMG`,
      weapon: w,
    });
  }
  for (const s of character.shields) {
    if (s.id === character.equippedShieldId) continue;
    list.push({
      key: `shield:${s.id}`,
      kind: 'shield',
      id: s.id,
      name: s.name,
      w: 2,
      h: 2,
      weight: getShieldWeight(s),
      sprite: s.sprite,
      subtitle: `${s.material} shield · +${s.armorBonus} DEF`,
      shield: s,
    });
  }
  for (const a of character.armors) {
    if (
      a.id === character.equippedArmor.helm ||
      a.id === character.equippedArmor.chest ||
      a.id === character.equippedArmor.legs
    ) {
      continue;
    }
    const sz = getArmorGridSize(a.slot);
    list.push({
      key: `armor:${a.id}`,
      kind: 'armor',
      id: a.id,
      name: a.name,
      w: sz.w,
      h: sz.h,
      weight: getArmorWeight(a),
      sprite: a.sprite,
      subtitle: `${a.material} ${a.slot} · +${a.defense} DEF`,
      armor: a,
    });
  }
  for (const it of character.inventory) {
    if (it.count <= 0) continue;
    const sz = getItemGridSize(it);
    list.push({
      key: `item:${it.id}`,
      kind: 'item',
      id: it.id,
      name: it.name,
      w: sz.w,
      h: sz.h,
      weight: getItemWeight(it),
      sprite: ITEM_SPRITES[it.id] || NAMED_SPRITES.wood,
      count: it.count,
      subtitle: `${it.category} · x${it.count}`,
      item: it,
    });
  }
  return list;
}

export function canPlaceRectInGrid(
  grid: (string | null)[][],
  cols: number,
  rows: number,
  x: number,
  y: number,
  w: number,
  h: number
): boolean {
  if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
  for (let cy = y; cy < y + h; cy++) {
    for (let cx = x; cx < x + w; cx++) {
      if (grid[cy][cx] !== null) return false;
    }
  }
  return true;
}

export function solveBackpackLayout(
  character: CharacterSave,
  customPositions?: Record<string, { x: number; y: number }>
): {
  cols: number;
  rows: number;
  placed: PackLayoutEntry[];
  overflow: PackLayoutEntry[];
  grid: (string | null)[][];
} {
  const packDef = getBackpackDef(character.equippedBackpackId);
  const cols = packDef.cols;
  const rows = packDef.rows;
  const occ: (string | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));
  const savedPos = customPositions ?? character.backpackGrid ?? {};
  const rawEntries = collectPackEntries(character);

  const canPlace = (x: number, y: number, w: number, h: number) =>
    canPlaceRectInGrid(occ, cols, rows, x, y, w, h);

  const occupy = (key: string, x: number, y: number, w: number, h: number) => {
    for (let cy = y; cy < y + h; cy++) {
      for (let cx = x; cx < x + w; cx++) {
        occ[cy][cx] = key;
      }
    }
  };

  const placed: PackLayoutEntry[] = [];
  const unplaced: Omit<PackLayoutEntry, 'gx' | 'gy'>[] = [];

  for (const e of rawEntries) {
    const pos = savedPos[e.key];
    if (pos && canPlace(pos.x, pos.y, e.w, e.h)) {
      occupy(e.key, pos.x, pos.y, e.w, e.h);
      placed.push({ ...e, gx: pos.x, gy: pos.y });
    } else {
      unplaced.push(e);
    }
  }

  unplaced.sort((a, b) => b.w * b.h - a.w * a.h || b.h - a.h);
  const overflow: PackLayoutEntry[] = [];

  for (const e of unplaced) {
    let found = false;
    for (let y = 0; y <= rows - e.h && !found; y++) {
      for (let x = 0; x <= cols - e.w && !found; x++) {
        if (canPlace(x, y, e.w, e.h)) {
          occupy(e.key, x, y, e.w, e.h);
          placed.push({ ...e, gx: x, gy: y });
          found = true;
        }
      }
    }
    if (!found) {
      overflow.push({ ...e, gx: -1, gy: -1 });
    }
  }

  return { cols, rows, placed, overflow, grid: occ };
}

export function canFitRectInPack(character: CharacterSave, w: number, h: number): boolean {
  const layout = solveBackpackLayout(character);
  for (let y = 0; y <= layout.rows - h; y++) {
    for (let x = 0; x <= layout.cols - w; x++) {
      if (canPlaceRectInGrid(layout.grid, layout.cols, layout.rows, x, y, w, h)) {
        return true;
      }
    }
  }
  return false;
}

export function canFitItemInPack(character: CharacterSave, itemId: string): boolean {
  const existing = character.inventory.find((i) => i.id === itemId && i.count > 0);
  if (existing) return true;
  const def = ITEM_CATALOG[itemId];
  if (!def) return false;
  const sz = getItemGridSize({ ...def, count: 1 });
  return canFitRectInPack(character, sz.w, sz.h);
}

export function createDefaultCharacter(
  name = 'Alden',
  title = 'Hearthbound',
  race: RaceId = 'human'
): CharacterSave {
  const rDef = RACES[race];
  const raceSprite =
    race === 'elf'
      ? [...SPRITE_ELF_HERO]
      : race === 'dwarf'
        ? [...SPRITE_DWARF_HERO]
        : race === 'ashborn'
          ? [...SPRITE_ASHBORN_HERO]
          : [...DEFAULT_HERO_SPRITE];

  const starterDagger: WeaponDef = {
    id: 'w_iron_dagger',
    name: 'Shadowfang Dagger',
    kind: 'dagger',
    material: 'iron',
    damage: 14,
    speed: 3.1,
    range: 40,
    staminaCost: 6,
    critMultiplier: 2.6,
    sprite: [...SPRITE_DAGGER],
    crafted: false,
  };

  const starterSword: WeaponDef = {
    id: 'w_broad_sword',
    name: 'Hearthguard Blade',
    kind: 'sword',
    material: 'iron',
    damage: 24,
    speed: 1.85,
    range: 54,
    staminaCost: 11,
    critMultiplier: 1.65,
    sprite: [...SPRITE_SWORD],
    crafted: false,
  };

  const starterBow: WeaponDef = {
    id: 'w_yew_bow',
    name: 'Gloomwood Bow',
    kind: 'bow',
    material: 'wood',
    damage: 20,
    speed: 1.5,
    range: 340,
    staminaCost: 9,
    critMultiplier: 1.9,
    sprite: [...SPRITE_BOW],
    crafted: false,
  };

  const starterKnuckles: WeaponDef = {
    id: 'w_brass_knuckles',
    name: 'Brass Cestus',
    kind: 'knuckles',
    material: 'iron',
    damage: 13,
    speed: 4.1,
    range: 36,
    staminaCost: 4,
    critMultiplier: 2.2,
    sprite: getDefaultWeaponSprite('knuckles'),
    crafted: false,
  };

  const starterAxe: WeaponDef = {
    id: 'w_iron_axe',
    name: 'Bastion Battleaxe',
    kind: 'axe',
    material: 'iron',
    damage: 30,
    speed: 1.45,
    range: 54,
    staminaCost: 13,
    critMultiplier: 1.85,
    sprite: [...SPRITE_BATTLEAXE],
    crafted: false,
  };

  const starterMace: WeaponDef = {
    id: 'w_iron_mace',
    name: 'Cragbreaker Mace',
    kind: 'mace',
    material: 'iron',
    damage: 29,
    speed: 1.35,
    range: 52,
    staminaCost: 13,
    critMultiplier: 1.6,
    sprite: [...SPRITE_MACE],
    crafted: false,
  };

  const starterSpear: WeaponDef = {
    id: 'w_iron_spear',
    name: 'Warden Pike',
    kind: 'spear',
    material: 'iron',
    damage: 24,
    speed: 1.7,
    range: 84,
    staminaCost: 10,
    critMultiplier: 1.85,
    sprite: [...SPRITE_SPEAR],
    crafted: false,
  };

  const starterCrossbow: WeaponDef = {
    id: 'w_light_crossbow',
    name: 'Frontier Arbalest',
    kind: 'crossbow',
    material: 'iron',
    damage: 36,
    speed: 1.05,
    range: 410,
    staminaCost: 11,
    critMultiplier: 2.35,
    sprite: [...SPRITE_CROSSBOW],
    crafted: false,
  };

  const starterStaff: WeaponDef = {
    id: 'w_ash_staff',
    name: 'Runed Ash Staff',
    kind: 'staff',
    material: 'wood',
    damage: 15,
    speed: 1.5,
    range: 52,
    staminaCost: 8,
    critMultiplier: 1.5,
    sprite: [...SPRITE_STAFF],
    crafted: false,
  };

  const starterShield: ShieldDef = {
    id: 's_oak_buckler',
    name: 'Ironbound Kite Shield',
    material: 'iron',
    blockMitigation: 0.72,
    parryWindow: 0.24,
    armorBonus: 4,
    sprite: [...SPRITE_SHIELD],
    crafted: false,
  };

  const starterHelm: ArmorDef = {
    id: 'a_iron_helm',
    name: 'Iron Visor Helm',
    slot: 'helm',
    material: 'iron',
    defense: 3,
    hpBonus: 10,
    arcanaBonus: 0,
    stealthBonus: 0,
    sprite: [...SPRITE_HELM],
    crafted: false,
  };

  const starterChest: ArmorDef = {
    id: 'a_leather_chest',
    name: 'Hearthguard Cuirass',
    slot: 'chest',
    material: 'iron',
    defense: 5,
    hpBonus: 18,
    arcanaBonus: 0,
    stealthBonus: 0,
    sprite: [...SPRITE_CHESTPLATE],
    crafted: false,
  };

  const starterLegs: ArmorDef = {
    id: 'a_scout_greaves',
    name: 'Warden Greaves',
    slot: 'legs',
    material: 'wood',
    defense: 2,
    hpBonus: 8,
    arcanaBonus: 0,
    stealthBonus: 1,
    sprite: [...SPRITE_GREAVES],
    crafted: false,
  };

  const starterSpell: SpellDef = {
    id: 'sp_ember_bolt',
    name: 'Ember Bolt',
    element: 'fire',
    delivery: 'bolt',
    modifiers: ['piercing'],
    damage: 26,
    manaCost: 14,
    speed: 320,
    range: 310,
    sprite: [...SPRITE_FIREBALL],
  };

  const secondSpell: SpellDef = {
    id: 'sp_shadow_orb',
    name: 'Seeking Soul Orb',
    element: 'shadow',
    delivery: 'spread',
    modifiers: ['homing', 'vampiric'],
    damage: 16,
    manaCost: 22,
    speed: 240,
    range: 280,
    sprite: [...SPRITE_SHADOWBOLT],
  };

  const makeItem = (id: string, count: number): InventoryItem => ({
    ...ITEM_CATALOG[id],
    count,
  });

  const factions: Record<FactionId, number> = {
    guild: 15,
    hearthwardens: 25,
    ashen_order: 10,
  };

  return {
    id: `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    title,
    race,
    specializedClass: null,
    combatStyle: {
      bladeHits: 0,
      daggerStealthHits: 0,
      bowShots: 0,
      spellCasts: 0,
      shieldBlocks: 0,
    },
    sprite: raceSprite,
    stats: {
      level: 1,
      xp: 0,
      xpToNext: 100,
      skillPoints: 3,
      maxHp: 120 + rDef.hpBonus,
      maxStamina: 100,
      maxMana: 80 + (race === 'ashborn' ? 15 : 0),
      might: 10 + rDef.mightBonus,
      agility: 10 + rDef.agilityBonus,
      arcana: 10 + rDef.arcanaBonus,
      stealth: 10 + rDef.stealthBonus,
      defense: 6 + rDef.defenseBonus,
      forging: 2 + rDef.forgingBonus,
    },
    weapons: [
      starterSword,
      starterDagger,
      starterAxe,
      starterKnuckles,
      starterMace,
      starterSpear,
      starterBow,
      starterCrossbow,
      starterStaff,
    ],
    shields: [starterShield],
    armors: [starterHelm, starterChest, starterLegs],
    spells: [starterSpell, secondSpell],
    unlockedMounts: [],
    activeMount: 'none',
    activeMountEntityId: null,
    equippedWeaponId: starterSword.id,
    equippedShieldId: starterShield.id,
    equippedSpellId: starterSpell.id,
    equippedArmor: {
      helm: starterHelm.id,
      chest: starterChest.id,
      legs: starterLegs.id,
    },
    inventory: [
      makeItem('wood', 20),
      makeItem('stone', 14),
      makeItem('iron_ore', 6),
      makeItem('iron_ingot', 2),
      makeItem('wood_wall', 6),
      makeItem('dirt_path', 6),
      makeItem('wood_bridge', 2),
      makeItem('torch_post', 3),
      makeItem('gate_closed', 1),
      makeItem('arrow_bundle', 24),
      makeItem('bolt_bundle', 16),
      makeItem('bread', 3),
      makeItem('healing_salve', 2),
      makeItem('axe', 1),
      makeItem('pickaxe', 1),
      makeItem('shovel', 1),
      makeItem('hoe', 1),
      makeItem('fishing_rod', 1),
      makeItem('repair_hammer', 1),
      makeItem('wheat_seed', 4),
    ],
    equippedBackpackId: 'satchel',
    ownedBackpacks: ['satchel'],
    hotbar: [
      { kind: 'weapon', refId: starterSword.id },
      { kind: 'weapon', refId: starterAxe.id },
      { kind: 'weapon', refId: starterCrossbow.id },
      { kind: 'spell', refId: starterSpell.id },
      { kind: 'item', itemId: 'axe' },
      { kind: 'item', itemId: 'pickaxe' },
      { kind: 'item', itemId: 'shovel' },
      { kind: 'item', itemId: 'wood_wall' },
      { kind: 'item', itemId: 'bread' },
    ],
    bestiary: {},
    gold: 65,
    soulShards: 2,
    guildPoints: 15,
    factions,
    createdAt: Date.now(),
  };
}

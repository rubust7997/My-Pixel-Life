import {
  AnimalKind,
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
  SPRITE_BELT,
  SPRITE_BOOTS,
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
  SPRITE_ITEM_FUR_COAT,
  SPRITE_ITEM_FUR_HOOD,
  SPRITE_KNUCKLES,
  SPRITE_MACE,
  SPRITE_RING,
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
    costGold: 6000,
    spriteKey: 'ashwood_steed',
  },
  warhorse: {
    id: 'warhorse',
    name: 'Armored Warhorse',
    speedBonus: 82,
    armorBonus: 6,
    stealthBonus: 0,
    costGold: 16000,
    spriteKey: 'warhorse',
  },
  shadow_worg: {
    id: 'shadow_worg',
    name: 'Shadow Worg',
    speedBonus: 95,
    armorBonus: 2,
    stealthBonus: 5,
    costGold: 22000,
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
  wheat_grain: {
    id: 'wheat_grain',
    name: 'Harvested Wheat',
    category: 'resource',
    description: 'Raw grain stalks. Grind at a Granite Millstone into Milled Flour.',
  },
  fine_flour: {
    id: 'fine_flour',
    name: 'Milled Flour',
    category: 'resource',
    description: 'Ground at a Grain Mill. Bakes rich Hearth Rations worth far more than raw grain.',
  },
  wool: {
    id: 'wool',
    name: 'Raw Fleece',
    category: 'resource',
    description: 'Sheared from sheep. Weave into bolts of cloth for bedding, packs, and banners.',
  },
  woven_cloth: {
    id: 'woven_cloth',
    name: 'Woven Cloth',
    category: 'resource',
    description: 'Loomed woolen bolt used for beds, bedrolls, stronghold banners, and field packs.',
  },
  arcane_powder: {
    id: 'arcane_powder',
    name: 'Arcane Powder',
    category: 'resource',
    description: 'Milled Night-Moss or Runestone dust for Mana Vials and enchanted gear.',
  },
  bone_meal: {
    id: 'bone_meal',
    name: 'Ground Bone Meal',
    category: 'resource',
    weight: 0.25,
    description: 'Pale milled bone powder used in apothecary tonics and seed compost.',
  },
  antler_powder: {
    id: 'antler_powder',
    name: 'Ground Antler Powder',
    category: 'resource',
    weight: 0.25,
    description: 'Finely ground stag antler reagent for restorative apothecary salves.',
  },
  bone_shard: {
    id: 'bone_shard',
    name: 'Bleached Bone Shard',
    category: 'resource',
    description: 'Splintered undead bone dropped in combat. Fletched into arrows or ground at a mill.',
  },
  copper_ore: {
    id: 'copper_ore',
    name: 'Raw Copper Ore',
    category: 'resource',
    weight: 1.0,
    description: 'Oxidized green-orange ore mined in meadows & crags. Smelt into Copper Ingots.',
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: 'Copper Ingot',
    category: 'resource',
    weight: 0.9,
    description: 'Malleable bronze-toned metal for tools, fittings, and early armor.',
  },
  coal_ore: {
    id: 'coal_ore',
    name: 'Black Coal Seam',
    category: 'resource',
    weight: 0.8,
    description: 'Dense coking coal mined alongside iron veins. Fires high-heat smelting & brick kilns.',
  },
  silver_ore: {
    id: 'silver_ore',
    name: 'Raw Silver Ore',
    category: 'resource',
    weight: 1.1,
    description: 'Rare luminous ore prized by smiths & scholars for warded alloys.',
  },
  silver_ingot: {
    id: 'silver_ingot',
    name: 'Silver Ingot',
    category: 'resource',
    weight: 1.0,
    description: 'Refined silver bar prized by the Ashen Order and high-tier smiths.',
  },
  raw_gem: {
    id: 'raw_gem',
    name: 'Uncut Frontier Gem',
    category: 'resource',
    weight: 0.3,
    description: 'Crystalline mineral occasionally uncovered in deep silver & runestone veins.',
  },
  softwood_pine: {
    id: 'softwood_pine',
    name: 'Gloomwood Pine Log',
    category: 'resource',
    weight: 0.7,
    description: 'Resinous straight timber from Gloomwood forests. Ideal for fletching, roofs, and fences.',
  },
  ironwood_log: {
    id: 'ironwood_log',
    name: 'Ironwood Heartlog',
    category: 'resource',
    weight: 1.1,
    description: 'Dense ancient hardwood yielding twice the structural strength of standard timber.',
  },
  pine_resin: {
    id: 'pine_resin',
    name: 'Amber Pine Resin',
    category: 'resource',
    weight: 0.3,
    description: 'Sticky tree sap tapped from pines. Cures hides into leather and seals torches.',
  },
  reeds: {
    id: 'reeds',
    name: 'Marsh Reeds',
    category: 'resource',
    weight: 0.35,
    description: 'Hollow river rushes harvested along marshes. Useful for thatch, paper, and wicks.',
  },
  slate_stone: {
    id: 'slate_stone',
    name: 'Split Slate Slab',
    category: 'resource',
    weight: 1.1,
    description: 'Layered crag stone that splits cleanly into fortified slate roofing.',
  },
  river_clay: {
    id: 'river_clay',
    name: 'Riverbank Clay',
    category: 'resource',
    weight: 0.9,
    description: 'Dense wet clay dug from marshy banks. Fire in a smelter to produce Fired Bricks.',
  },
  fired_brick: {
    id: 'fired_brick',
    name: 'Kiln-Fired Brick',
    category: 'resource',
    weight: 0.85,
    description: 'Hardened masonry brick forged from River Clay & Coal for sturdy Brick Walls.',
  },
  sunleaf_herb: {
    id: 'sunleaf_herb',
    name: 'Sunleaf Herb',
    category: 'resource',
    weight: 0.25,
    description: 'Warm golden meadow herb that strengthens healing poultices and tonics.',
  },
  mire_cap: {
    id: 'mire_cap',
    name: 'Mire Cap Mushroom',
    category: 'resource',
    weight: 0.3,
    description: 'Earthy marsh fungus cooked into hearty stews or distilled into antidote tonics.',
  },
  glowcap_mushroom: {
    id: 'glowcap_mushroom',
    name: 'Glowcap Shroom',
    category: 'resource',
    weight: 0.3,
    description: 'Bioluminescent fungus thriving near blighted ruins & marshes. Fuels arcane elixirs.',
  },
  flax_fiber: {
    id: 'flax_fiber',
    name: 'Flax Fiber',
    category: 'resource',
    weight: 0.3,
    description: 'Strong golden plant fibers spun into woven cloth and taut bowstrings.',
  },
  crimson_poppy: {
    id: 'crimson_poppy',
    name: 'Crimson Poppy',
    category: 'resource',
    weight: 0.25,
    description: 'Scarlet medicinal blossoms tended by chirurgeons for pain-numbing poultices.',
  },
  mandrake_root: {
    id: 'mandrake_root',
    name: 'Mandrake Root',
    category: 'resource',
    weight: 0.35,
    description: 'Gnarled arcane taproot distilled by apothecaries into potent restorative elixirs.',
  },
  raw_hide: {
    id: 'raw_hide',
    name: 'Raw Animal Hide',
    category: 'resource',
    weight: 0.8,
    description: 'Untreated pelt from livestock or hounds. Cure with Pine Resin into Cured Leather.',
  },
  cured_leather: {
    id: 'cured_leather',
    name: 'Cured Leather',
    category: 'resource',
    weight: 0.7,
    description: 'Supple treated hide essential for packs, armor straps, and saddles.',
  },
  feathers: {
    id: 'feathers',
    name: 'Pluck Feathers',
    category: 'resource',
    weight: 0.1,
    description: 'Light fletching plumes from hens and wild birds for true-flying arrows & bolts.',
  },
  animal_fat: {
    id: 'animal_fat',
    name: 'Tallow Fat',
    category: 'resource',
    weight: 0.35,
    description: 'Rendered animal tallow for long-burning torches, waterproofing, and hearty rations.',
  },
  wolf_pelt: {
    id: 'wolf_pelt',
    name: 'Thick Fur Pelt',
    category: 'resource',
    weight: 0.85,
    description: 'Dense wild fur pelt hunted from wolves, bears, and deer. Cures into leather or cold-weather lining.',
  },
  antler_horn: {
    id: 'antler_horn',
    name: 'Stag Antler',
    category: 'resource',
    weight: 0.55,
    description: 'Tined horn from stags and crag goats. Ground into bone-meal alchemicals or carved into tools.',
  },
  fang_trophy: {
    id: 'fang_trophy',
    name: 'Predator Fang',
    category: 'resource',
    weight: 0.25,
    description: 'Razor-edged fang from frontier predators. Valued by guilds and tipped onto barbed arrows.',
  },
  berries: {
    id: 'berries',
    name: 'Wild Berries',
    category: 'consumable',
    description: 'Foraged sustenance. Restores 12 HP and 18 Food. Spoils in ~2.5 days.',
    healHp: 12,
    restoreFood: 18,
    perishDays: 2.5,
  },
  raw_fish: {
    id: 'raw_fish',
    name: 'Mire Trout',
    category: 'consumable',
    description: 'Caught from dark waters. Restores 18 HP and 28 Food. Spoils in ~1.5 days.',
    healHp: 18,
    restoreFood: 28,
    perishDays: 1.5,
  },
  raw_pike: {
    id: 'raw_pike',
    name: 'River Pike',
    category: 'consumable',
    description: 'A lean, toothy river catch. Restores 20 HP and 30 Food. Spoils in ~1.5 days.',
    healHp: 20,
    restoreFood: 30,
    perishDays: 1.5,
  },
  raw_perch: {
    id: 'raw_perch',
    name: 'Silver Perch',
    category: 'consumable',
    description: 'A mild-scaled freshwater catch. Restores 18 HP and 28 Food. Spoils in ~1.5 days.',
    healHp: 18,
    restoreFood: 28,
    perishDays: 1.5,
  },
  raw_carp: {
    id: 'raw_carp',
    name: 'Marsh Carp',
    category: 'consumable',
    description: 'A hearty fish from reed-choked waters. Restores 22 HP and 32 Food. Spoils in ~1.5 days.',
    healHp: 22,
    restoreFood: 32,
    perishDays: 1.5,
  },
  grilled_fish: {
    id: 'grilled_fish',
    name: 'Grilled Trout',
    category: 'consumable',
    weight: 0.4,
    description: 'Mire trout charred over campfire coals. Restores 36 HP, 50 Food, and 22 Warmth. Keeps ~4 days.',
    healHp: 36,
    restoreFood: 50,
    restoreWarmth: 22,
    perishDays: 4.0,
  },
  grilled_pike: {
    id: 'grilled_pike',
    name: 'Grilled Pike',
    category: 'consumable',
    weight: 0.45,
    description: 'River pike seared over hot embers. Restores 39 HP, 54 Food, and 22 Warmth. Keeps ~4 days.',
    healHp: 39,
    restoreFood: 54,
    restoreWarmth: 22,
    perishDays: 4.0,
  },
  grilled_perch: {
    id: 'grilled_perch',
    name: 'Grilled Perch',
    category: 'consumable',
    weight: 0.4,
    description: 'Crisp roasted silver perch. Restores 36 HP, 50 Food, and 22 Warmth. Keeps ~4 days.',
    healHp: 36,
    restoreFood: 50,
    restoreWarmth: 22,
    perishDays: 4.0,
  },
  grilled_carp: {
    id: 'grilled_carp',
    name: 'Grilled Carp',
    category: 'consumable',
    weight: 0.45,
    description: 'Marsh carp roasted crisp over coals. Restores 40 HP, 56 Food, and 24 Warmth. Keeps ~4 days.',
    healHp: 40,
    restoreFood: 56,
    restoreWarmth: 24,
    perishDays: 4.0,
  },
  smoked_fish: {
    id: 'smoked_fish',
    name: 'Smoked Trout',
    category: 'consumable',
    weight: 0.4,
    description: 'Mire trout cured slowly over hardwood smoke. Restores 30 HP, 46 Food, and 12 Warmth. Keeps ~12 days.',
    healHp: 30,
    restoreFood: 46,
    restoreWarmth: 12,
    perishDays: 12,
  },
  smoked_pike: {
    id: 'smoked_pike',
    name: 'Smoked Pike',
    category: 'consumable',
    weight: 0.4,
    description: 'River pike cured over hardwood smoke. Restores 32 HP, 48 Food, and 12 Warmth. Keeps ~12 days.',
    healHp: 32,
    restoreFood: 48,
    restoreWarmth: 12,
    perishDays: 12,
  },
  smoked_perch: {
    id: 'smoked_perch',
    name: 'Smoked Perch',
    category: 'consumable',
    weight: 0.4,
    description: 'Silver perch cured in sweet smoke. Restores 30 HP, 46 Food, and 12 Warmth. Keeps ~12 days.',
    healHp: 30,
    restoreFood: 46,
    restoreWarmth: 12,
    perishDays: 12,
  },
  smoked_carp: {
    id: 'smoked_carp',
    name: 'Smoked Carp',
    category: 'consumable',
    weight: 0.45,
    description: 'Marsh carp cured in dense oak smoke. Restores 34 HP, 50 Food, and 14 Warmth. Keeps ~12 days.',
    healHp: 34,
    restoreFood: 50,
    restoreWarmth: 14,
    perishDays: 12,
  },
  dried_fish: {
    id: 'dried_fish',
    name: 'Sun-Dried Trout',
    category: 'consumable',
    weight: 0.3,
    description: 'Wind-dried mire trout for long journeys. Restores 24 HP and 42 Food. Keeps ~20 days.',
    healHp: 24,
    restoreFood: 42,
    perishDays: 20,
  },
  dried_pike: {
    id: 'dried_pike',
    name: 'Sun-Dried Pike',
    category: 'consumable',
    weight: 0.3,
    description: 'Wind-dried river pike for trail packs. Restores 26 HP and 44 Food. Keeps ~20 days.',
    healHp: 26,
    restoreFood: 44,
    perishDays: 20,
  },
  dried_perch: {
    id: 'dried_perch',
    name: 'Sun-Dried Perch',
    category: 'consumable',
    weight: 0.3,
    description: 'Wind-dried silver perch fillets. Restores 24 HP and 42 Food. Keeps ~20 days.',
    healHp: 24,
    restoreFood: 42,
    perishDays: 20,
  },
  dried_carp: {
    id: 'dried_carp',
    name: 'Sun-Dried Carp',
    category: 'consumable',
    weight: 0.35,
    description: 'Wind-dried marsh carp for winter travel. Restores 27 HP and 46 Food. Keeps ~20 days.',
    healHp: 27,
    restoreFood: 46,
    perishDays: 20,
  },
  deer_carcass: {
    id: 'deer_carcass',
    name: 'Stag Carcass',
    category: 'resource',
    weight: 3.4,
    perishDays: 3.0,
    description: 'Whole dressed frontier stag. Carve on a Butcher Block into Venison, Pelt & Antlers.',
  },
  boar_carcass: {
    id: 'boar_carcass',
    name: 'Boar & Hog Carcass',
    category: 'resource',
    weight: 3.6,
    perishDays: 3.0,
    description: 'Heavy bristleback carcass. Carve into Pork Cuts, Raw Hide & Tallow Fat.',
  },
  hare_carcass: {
    id: 'hare_carcass',
    name: 'Meadow Hare Carcass',
    category: 'resource',
    weight: 1.1,
    perishDays: 2.5,
    description: 'Fresh hunted hare. Dress into Poultry/Small Game meat and soft Hide.',
  },
  fowl_carcass: {
    id: 'fowl_carcass',
    name: 'Plucked Fowl Carcass',
    category: 'resource',
    weight: 1.0,
    perishDays: 2.5,
    description: 'Farm or wild bird carcass. Carve into Raw Poultry and Fletching Feathers.',
  },
  beef_carcass: {
    id: 'beef_carcass',
    name: 'Steer Carcass',
    category: 'resource',
    weight: 4.5,
    perishDays: 3.0,
    description: 'Prime cattle carcass. Carve into Prime Beef Cuts, Raw Hide & Tallow Fat.',
  },
  mutton_carcass: {
    id: 'mutton_carcass',
    name: 'Mutton Carcass',
    category: 'resource',
    weight: 3.0,
    perishDays: 3.0,
    description: 'Sheep or crag ibex carcass. Carve into Raw Mutton, Wool & Raw Hide.',
  },
  wolf_carcass: {
    id: 'wolf_carcass',
    name: 'Timber Wolf Carcass',
    category: 'resource',
    weight: 2.8,
    perishDays: 3.0,
    description: 'Fresh wolf kill. Skin on a Butcher Block for Thick Fur Pelts, Fangs & Meat.',
  },
  bear_carcass: {
    id: 'bear_carcass',
    name: 'Grizzly Carcass',
    category: 'resource',
    weight: 4.8,
    perishDays: 3.5,
    description: 'Massive bear carcass. Butcher for Thick Pelts, rich Tallow Fat & Hearth Cuts.',
  },
  croc_carcass: {
    id: 'croc_carcass',
    name: 'Mire Lurker Carcass',
    category: 'resource',
    weight: 3.5,
    perishDays: 3.0,
    description: 'Armored marsh reptile carcass. Skin for scaly Hide, Fangs & Tough Meat.',
  },
  raw_meat: {
    id: 'raw_meat',
    name: 'Raw Cuts',
    category: 'consumable',
    description: 'Uncooked meat from hunts or livestock. Spoils in ~1.5 days unless cooked or smoked.',
    healHp: 8,
    restoreFood: 15,
    perishDays: 1.5,
  },
  raw_venison: {
    id: 'raw_venison',
    name: 'Raw Venison Loin',
    category: 'consumable',
    weight: 0.6,
    description: 'Lean woodland stag cut. Sear over coals or cure in a smoke rack. Spoils in ~2 days.',
    healHp: 10,
    restoreFood: 18,
    perishDays: 2.0,
  },
  raw_pork: {
    id: 'raw_pork',
    name: 'Raw Boar & Pork Cut',
    category: 'consumable',
    weight: 0.7,
    description: 'Marbled boar & hog flank. Smoke into Boar Ham or brine in barrels. Spoils in ~1.5 days.',
    healHp: 9,
    restoreFood: 17,
    perishDays: 1.5,
  },
  raw_beef: {
    id: 'raw_beef',
    name: 'Prime Raw Beef',
    category: 'consumable',
    weight: 0.8,
    description: 'Rich red cattle cut ideal for hearth-seared steaks or barrel rations. Spoils in ~2 days.',
    healHp: 11,
    restoreFood: 20,
    perishDays: 2.0,
  },
  raw_mutton: {
    id: 'raw_mutton',
    name: 'Raw Mutton Chops',
    category: 'consumable',
    weight: 0.65,
    description: 'Savory sheep & ibex chops. Simmer with garlic & cabbage into Mutton Stew. Spoils in ~2 days.',
    healHp: 9,
    restoreFood: 17,
    perishDays: 2.0,
  },
  raw_poultry: {
    id: 'raw_poultry',
    name: 'Raw Dressed Poultry',
    category: 'consumable',
    weight: 0.45,
    description: 'Light hare & fowl cut. Roast with herbs for quick camp rations. Spoils in ~1.5 days.',
    healHp: 7,
    restoreFood: 14,
    perishDays: 1.5,
  },
  roast_meat: {
    id: 'roast_meat',
    name: 'Roast Haunch',
    category: 'consumable',
    description: 'Seared over hearth coals. Restores 48 HP, 65 Food, and 30 Warmth. Keeps ~4.5 days.',
    healHp: 48,
    restoreFood: 65,
    restoreWarmth: 30,
    perishDays: 4.5,
  },
  roast_venison: {
    id: 'roast_venison',
    name: 'Herb-Seared Venison',
    category: 'consumable',
    weight: 0.5,
    description: 'Tender stag loin seared with garlic. Restores 54 HP, 68 Food & 34 Warmth. Keeps ~5 days.',
    healHp: 54,
    restoreFood: 68,
    restoreWarmth: 34,
    perishDays: 5.0,
  },
  smoked_boar_ham: {
    id: 'smoked_boar_ham',
    name: 'Hickory-Smoked Boar Ham',
    category: 'consumable',
    weight: 0.65,
    description: 'Slow-smoked cured boar ham. Restores 44 HP, 72 Food & 24 Warmth. Keeps 16 days.',
    healHp: 44,
    restoreFood: 72,
    restoreWarmth: 24,
    perishDays: 16.0,
  },
  seared_steak: {
    id: 'seared_steak',
    name: 'Bastion Seared Steak',
    category: 'consumable',
    weight: 0.6,
    description: 'Thick hearth-seared prime beef. Restores 62 HP, 78 Food & 32 Warmth. Keeps ~5 days.',
    healHp: 62,
    restoreFood: 78,
    restoreWarmth: 32,
    perishDays: 5.0,
  },
  mutton_stew: {
    id: 'mutton_stew',
    name: 'Spiced Mutton Stew',
    category: 'consumable',
    weight: 0.6,
    description: 'Hearty iron-kettle mutton, cabbage & garlic stew. Restores 56 HP, 70 Food & 42 Warmth. Keeps ~5 days.',
    healHp: 56,
    restoreFood: 70,
    restoreWarmth: 42,
    perishDays: 5.0,
  },
  herb_roast_fowl: {
    id: 'herb_roast_fowl',
    name: 'Sunleaf Roast Fowl',
    category: 'consumable',
    weight: 0.4,
    description: 'Crisp herb-basted poultry. Restores 38 HP, 52 Food & 22 Warmth. Keeps ~4.5 days.',
    healHp: 38,
    restoreFood: 52,
    restoreWarmth: 22,
    perishDays: 4.5,
  },
  cured_jerky: {
    id: 'cured_jerky',
    name: 'Smoked Trail Jerky',
    category: 'consumable',
    weight: 0.35,
    description: 'Tallow-sealed smoked meat rations. Restores 34 HP, 54 Food & 22 Warmth. Keeps 24 days.',
    healHp: 34,
    restoreFood: 54,
    restoreWarmth: 22,
    perishDays: 24,
  },
  smoked_venison_jerky: {
    id: 'smoked_venison_jerky',
    name: 'Smoked Venison Jerky',
    category: 'consumable',
    weight: 0.35,
    description: 'Lean smoked stag strips. Restores 38 HP, 58 Food & 24 Warmth. Keeps 24 days.',
    healHp: 38,
    restoreFood: 58,
    restoreWarmth: 24,
    perishDays: 24,
  },
  smoked_beef_jerky: {
    id: 'smoked_beef_jerky',
    name: 'Smoked Beef Jerky',
    category: 'consumable',
    weight: 0.4,
    description: 'Rich hickory-smoked beef strips. Restores 40 HP, 62 Food & 24 Warmth. Keeps 24 days.',
    healHp: 40,
    restoreFood: 62,
    restoreWarmth: 24,
    perishDays: 24,
  },
  smoked_mutton_jerky: {
    id: 'smoked_mutton_jerky',
    name: 'Smoked Mutton Jerky',
    category: 'consumable',
    weight: 0.35,
    description: 'Savory smoked mutton strips. Restores 36 HP, 56 Food & 24 Warmth. Keeps 24 days.',
    healHp: 36,
    restoreFood: 56,
    restoreWarmth: 24,
    perishDays: 24,
  },
  smoked_fowl_strips: {
    id: 'smoked_fowl_strips',
    name: 'Smoked Fowl Strips',
    category: 'consumable',
    weight: 0.3,
    description: 'Crisp wood-smoked poultry strips. Restores 28 HP, 46 Food & 18 Warmth. Keeps 20 days.',
    healHp: 28,
    restoreFood: 46,
    restoreWarmth: 18,
    perishDays: 20,
  },
  dried_venison: {
    id: 'dried_venison',
    name: 'Wind-Dried Venison',
    category: 'consumable',
    weight: 0.3,
    description: 'Sun-and-wind cured venison strips. Restores 32 HP, 50 Food & 14 Warmth. Keeps 22 days.',
    healHp: 32,
    restoreFood: 50,
    restoreWarmth: 14,
    perishDays: 22,
  },
  dried_meat: {
    id: 'dried_meat',
    name: 'Wind-Dried Cuts',
    category: 'consumable',
    weight: 0.3,
    description: 'Air-dried trail meat strips. Restores 28 HP, 46 Food & 12 Warmth. Keeps 22 days.',
    healHp: 28,
    restoreFood: 46,
    restoreWarmth: 12,
    perishDays: 22,
  },
  dried_fowl: {
    id: 'dried_fowl',
    name: 'Sun-Dried Fowl',
    category: 'consumable',
    weight: 0.25,
    description: 'Light air-dried poultry strips for foraging marches. Restores 24 HP, 40 Food & 10 Warmth. Keeps 20 days.',
    healHp: 24,
    restoreFood: 40,
    restoreWarmth: 10,
    perishDays: 20,
  },
  egg: {
    id: 'egg',
    name: 'Fresh Egg',
    category: 'consumable',
    description: 'Laid by village hens. Restores 14 HP and 22 Food. Keeps ~3 days.',
    healHp: 14,
    restoreFood: 22,
    perishDays: 3.0,
  },
  bread: {
    id: 'bread',
    name: 'Hearth Ration',
    category: 'consumable',
    description: 'Baked from milled flour in a brick bakery oven. Restores 35 HP, 50 Food, and 25 Warmth. Keeps ~7 days.',
    healHp: 35,
    restoreFood: 50,
    restoreWarmth: 25,
    perishDays: 7.0,
  },
  garlic_flatbread: {
    id: 'garlic_flatbread',
    name: 'Garlic Herb Flatbread',
    category: 'consumable',
    weight: 0.35,
    description: 'Crisp oven-baked flatbread brushed with crushed garlic. Restores 38 HP, 54 Food & 28 Warmth. Keeps ~6 days.',
    healHp: 38,
    restoreFood: 54,
    restoreWarmth: 28,
    perishDays: 6.0,
  },
  berry_tart: {
    id: 'berry_tart',
    name: 'Meadow Berry Galette',
    category: 'consumable',
    weight: 0.35,
    description: 'Sweet oven-baked pastry filled with wild berries. Restores 42 HP, 48 Food & 18 Warmth. Keeps ~5 days.',
    healHp: 42,
    restoreFood: 48,
    restoreWarmth: 18,
    perishDays: 5.0,
  },
  cheese_pastry: {
    id: 'cheese_pastry',
    name: 'Baked Cheese Pasties',
    category: 'consumable',
    weight: 0.4,
    description: 'Flaky golden crust stuffed with melted village cheese. Restores 46 HP, 62 Food & 24 Warmth. Keeps ~7 days.',
    healHp: 46,
    restoreFood: 62,
    restoreWarmth: 24,
    perishDays: 7.0,
  },
  meat_pie: {
    id: 'meat_pie',
    name: "Baker's Meat Pie",
    category: 'consumable',
    weight: 0.55,
    description: 'Rich crust pie filled with seasoned butchered cuts. Restores 56 HP, 76 Food & 32 Warmth. Keeps ~6 days.',
    healHp: 56,
    restoreFood: 76,
    restoreWarmth: 32,
    perishDays: 6.0,
  },
  venison_pasty: {
    id: 'venison_pasty',
    name: 'Savory Venison Pasty',
    category: 'consumable',
    weight: 0.5,
    description: 'Crimped traveler pastry packed with spiced stag venison & garlic. Restores 58 HP, 74 Food & 34 Warmth. Keeps ~7 days.',
    healHp: 58,
    restoreFood: 74,
    restoreWarmth: 34,
    perishDays: 7.0,
  },
  warmth_balm: {
    id: 'warmth_balm',
    name: 'Tallow Warmth Balm',
    category: 'consumable',
    weight: 0.3,
    description: 'Spiced tallow & sunleaf salve. Restores 48 Warmth, 15 HP & sheds soaking wetness.',
    healHp: 15,
    restoreWarmth: 48,
  },
  spoiled_food: {
    id: 'spoiled_food',
    name: 'Spoiled Scraps',
    category: 'consumable',
    weight: 0.35,
    description: 'Rotting rations. Unsafe to eat (-6 HP), but composts into hearty Wheat Seeds.',
    healHp: -6,
    restoreFood: 10,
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
  milk: {
    id: 'milk',
    name: 'Fresh Milk',
    category: 'consumable',
    weight: 0.5,
    description: 'Rich milk from village cows. Restores 16 HP & 20 Food. Spoils in ~2 days unless aged into Cheese.',
    healHp: 16,
    restoreFood: 20,
    perishDays: 2.0,
  },
  cheese: {
    id: 'cheese',
    name: 'Aged Village Cheese',
    category: 'consumable',
    weight: 0.45,
    description: 'Cured farmstead wheel. Restores 36 HP, 48 Food, and 15 Warmth. Keeps ~10 days.',
    healHp: 36,
    restoreFood: 48,
    restoreWarmth: 15,
    perishDays: 10.0,
  },
  mushroom_stew: {
    id: 'mushroom_stew',
    name: 'Forager Mushroom Stew',
    category: 'consumable',
    weight: 0.55,
    description: 'Savory broth of Mire Caps and wild cuts. Restores 45 HP, 58 Food, and 32 Warmth. Keeps ~4 days.',
    healHp: 45,
    restoreFood: 58,
    restoreWarmth: 32,
    perishDays: 4.0,
  },
  antidote_tonic: {
    id: 'antidote_tonic',
    name: 'Sunleaf Tonic',
    category: 'consumable',
    weight: 0.35,
    description: 'Potent herbal draught restoring 78 HP and 20 Stamina.',
    healHp: 78,
  },
  glowcap_elixir: {
    id: 'glowcap_elixir',
    name: 'Glowcap Elixir',
    category: 'consumable',
    weight: 0.35,
    description: 'Luminous mushroom draught restoring 75 Mana and 25 HP.',
    healHp: 25,
    restoreMana: 75,
  },
  winter_cabbage: {
    id: 'winter_cabbage',
    name: 'Hearty Winter Cabbage',
    category: 'consumable',
    weight: 0.5,
    description: 'Dense frost-hardy cabbage. Restores 14 HP & 24 Food; keeps ~6 days or pickle for a month.',
    healHp: 14,
    restoreFood: 24,
    perishDays: 6.0,
  },
  garlic_bulb: {
    id: 'garlic_bulb',
    name: 'Braided Garlic Bulb',
    category: 'consumable',
    weight: 0.25,
    description: 'Pungent ward-herb & spice. Restores 10 HP, 12 Food & 10 Warmth; keeps 14 days.',
    healHp: 10,
    restoreFood: 12,
    restoreWarmth: 10,
    perishDays: 14.0,
  },
  salted_rations: {
    id: 'salted_rations',
    name: 'Salt-Cured Meat',
    category: 'consumable',
    weight: 0.45,
    description: 'Coarse-salted meat cuts cured in brine. Restores 38 HP, 58 Food & 18 Warmth. Keeps 30 days.',
    healHp: 38,
    restoreFood: 58,
    restoreWarmth: 18,
    perishDays: 30.0,
  },
  salt_cured_venison: {
    id: 'salt_cured_venison',
    name: 'Salt-Cured Venison',
    category: 'consumable',
    weight: 0.45,
    description: 'Brine-cured woodland venison loin dusted in salt. Restores 42 HP, 62 Food & 20 Warmth. Keeps 30 days.',
    healHp: 42,
    restoreFood: 62,
    restoreWarmth: 20,
    perishDays: 30.0,
  },
  salt_cured_pork: {
    id: 'salt_cured_pork',
    name: 'Salt-Cured Pork',
    category: 'consumable',
    weight: 0.5,
    description: 'Rich salt-pork slab cured in a brine cask. Restores 40 HP, 64 Food & 20 Warmth. Keeps 30 days.',
    healHp: 40,
    restoreFood: 64,
    restoreWarmth: 20,
    perishDays: 30.0,
  },
  salt_cured_beef: {
    id: 'salt_cured_beef',
    name: 'Salt-Cured Beef',
    category: 'consumable',
    weight: 0.55,
    description: 'Corned prime beef brisket cured in brine. Restores 46 HP, 68 Food & 22 Warmth. Keeps 30 days.',
    healHp: 46,
    restoreFood: 68,
    restoreWarmth: 22,
    perishDays: 30.0,
  },
  salt_cured_mutton: {
    id: 'salt_cured_mutton',
    name: 'Salt-Cured Mutton',
    category: 'consumable',
    weight: 0.45,
    description: 'Bone-in salt-cured mutton chop. Restores 40 HP, 60 Food & 20 Warmth. Keeps 30 days.',
    healHp: 40,
    restoreFood: 60,
    restoreWarmth: 20,
    perishDays: 30.0,
  },
  brine_cured_trout: {
    id: 'brine_cured_trout',
    name: 'Brine-Cured Trout',
    category: 'consumable',
    weight: 0.4,
    description: 'Mire trout preserved in coarse salt brine. Restores 34 HP, 52 Food & 14 Warmth. Keeps 28 days.',
    healHp: 34,
    restoreFood: 52,
    restoreWarmth: 14,
    perishDays: 28.0,
  },
  brine_cured_pike: {
    id: 'brine_cured_pike',
    name: 'Brine-Cured Pike',
    category: 'consumable',
    weight: 0.4,
    description: 'River pike cured firm in salt brine. Restores 36 HP, 56 Food & 14 Warmth. Keeps 28 days.',
    healHp: 36,
    restoreFood: 56,
    restoreWarmth: 14,
    perishDays: 28.0,
  },
  brine_cured_perch: {
    id: 'brine_cured_perch',
    name: 'Brine-Cured Perch',
    category: 'consumable',
    weight: 0.35,
    description: 'Silver perch pickled and salted in brine. Restores 34 HP, 52 Food & 14 Warmth. Keeps 28 days.',
    healHp: 34,
    restoreFood: 52,
    restoreWarmth: 14,
    perishDays: 28.0,
  },
  brine_cured_carp: {
    id: 'brine_cured_carp',
    name: 'Brine-Cured Carp',
    category: 'consumable',
    weight: 0.45,
    description: 'Marsh carp cured deep in salt brine. Restores 38 HP, 58 Food & 16 Warmth. Keeps 28 days.',
    healHp: 38,
    restoreFood: 58,
    restoreWarmth: 16,
    perishDays: 28.0,
  },
  pickled_greens: {
    id: 'pickled_greens',
    name: 'Pickled Cabbage Jar',
    category: 'consumable',
    weight: 0.45,
    description: 'Stoneware jar of garlic-pickled greens. Restores 28 HP, 42 Food & 10 Warmth. Keeps 28 days.',
    healHp: 28,
    restoreFood: 42,
    restoreWarmth: 10,
    perishDays: 28.0,
  },
  garlic_broth: {
    id: 'garlic_broth',
    name: 'Steaming Garlic Broth',
    category: 'consumable',
    weight: 0.55,
    description: 'Hearth-simmered medicinal stew. Restores 46 HP, 54 Food & 38 Warmth. Keeps ~5 days.',
    healHp: 46,
    restoreFood: 54,
    restoreWarmth: 38,
    perishDays: 5.0,
  },
  chirurgeon_poultice: {
    id: 'chirurgeon_poultice',
    name: 'Chirurgeon Poppy Poultice',
    category: 'consumable',
    weight: 0.3,
    description: 'Linen-bound scarlet poppy & garlic dressing. Restores 90 HP and 12 Warmth immediately.',
    healHp: 90,
    restoreWarmth: 12,
  },
  mandrake_elixir: {
    id: 'mandrake_elixir',
    name: 'Mandrake Phial',
    category: 'consumable',
    weight: 0.35,
    description: 'Violet apothecary cordial restoring 55 HP and 85 Mana at once.',
    healHp: 55,
    restoreMana: 85,
  },
  fur_mantle: {
    id: 'fur_mantle',
    name: 'Fur-Lined Pelt Coat',
    category: 'resource',
    weight: 5.5,
    description: 'Heavy wolfskin chest coat (+6 Def, +16 HP, +24 Cold Resist) against frost gales.',
  },
  wolf_hood: {
    id: 'wolf_hood',
    name: 'Wolfskin Hood',
    category: 'resource',
    weight: 2.2,
    description: 'Insulated fur hood (+4 Def, +10 HP, +14 Cold Resist, +2 Stealth) for mountain hunts.',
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
    description: 'Cast into water tiles to catch freshwater fish and sunken runestones.',
  },
  fishing_bait: {
    id: 'fishing_bait',
    name: 'Worm Bait',
    category: 'resource',
    weight: 0.1,
    description: 'A bundle of river worms and larvae. Use it while fishing to widen the strike zone.',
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
  flax_seed: {
    id: 'flax_seed',
    name: 'Frontier Flax Seeds',
    category: 'seed',
    description: 'Grows tall blue-flowering flax for spinning Woven Cloth and bowstrings.',
    cropToPlant: 'flax',
  },
  cabbage_seed: {
    id: 'cabbage_seed',
    name: 'Winter Cabbage Seeds',
    category: 'seed',
    description: 'Grows broad leafy Winter Cabbage ideal for long winter cellars and pickling.',
    cropToPlant: 'cabbage',
  },
  garlic_seed: {
    id: 'garlic_seed',
    name: 'Garlic Clove Sets',
    category: 'seed',
    description: 'Plantable cloves yielding fragrant Garlic Bulbs for broths, curing, and medicine.',
    cropToPlant: 'garlic',
  },
  poppy_seed: {
    id: 'poppy_seed',
    name: 'Crimson Poppy Seeds',
    category: 'seed',
    description: 'Cultivates scarlet poppies harvested by chirurgeons for potent healing poultices.',
    cropToPlant: 'poppy',
  },
  mandrake_seed: {
    id: 'mandrake_seed',
    name: 'Mandrake Spores',
    category: 'seed',
    description: 'Rare arcane root seeds prized by apothecaries for Mandrake Phials.',
    cropToPlant: 'mandrake',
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
    name: 'Wooden Plank Wall',
    category: 'structure',
    description: 'Fitted oak plank wall meant for enclosing cottages, halls, and workshops.',
    tileToPlace: 'wood_wall',
  },
  wood_palisade: {
    id: 'wood_palisade',
    name: 'Wooden Palisade',
    category: 'structure',
    weight: 1.8,
    description: 'Sharpened logs stood upright and lashed together to fortify settlements and camps.',
    tileToPlace: 'wood_palisade',
  },
  stone_wall: {
    id: 'stone_wall',
    name: 'Bastion Stone Wall',
    category: 'structure',
    description: 'Heavy fortified masonry capable of withstanding siege and enclosing stone homes.',
    tileToPlace: 'stone_wall',
  },
  wood_roof: {
    id: 'wood_roof',
    name: 'Shingle Roof Tile',
    category: 'structure',
    description: 'Timber roofing tiles. Attach with Wooden Plank Walls & a Door to enclose a home.',
    tileToPlace: 'wood_roof',
  },
  stone_roof: {
    id: 'stone_roof',
    name: 'Slate Stone Roof',
    category: 'structure',
    description: 'Heavy slate roofing. Pair with Stone Walls & a Door to enclose a stone hall.',
    tileToPlace: 'stone_roof',
  },
  brick_wall: {
    id: 'brick_wall',
    name: 'Fired Brick Wall',
    category: 'structure',
    weight: 2.2,
    description: 'Kiln-hardened masonry wall stronger than timber and sleek in village builds.',
    tileToPlace: 'brick_wall',
  },
  wood_fence: {
    id: 'wood_fence',
    name: 'Split-Rail Fence',
    category: 'structure',
    weight: 1.2,
    description: 'Sturdy timber enclosure rail for livestock pens, paddocks, and gardens.',
    tileToPlace: 'wood_fence',
  },
  pen_gate: {
    id: 'pen_gate',
    name: 'Paddock Pen Gate',
    category: 'structure',
    weight: 1.4,
    description: 'Walkable livestock gate that lets keepers pass while keeping penned beasts inside.',
    tileToPlace: 'pen_gate',
  },
  gate_closed: {
    id: 'gate_closed',
    name: 'Reinforced Gate',
    category: 'structure',
    description: 'Press E to open/close; blocks undead when shut.',
    tileToPlace: 'gate_closed',
  },
  town_gate: {
    id: 'town_gate',
    name: 'Main Settlement Gate',
    category: 'structure',
    weight: 2.2,
    description: 'Walkable fortified town archway that lets citizens and allies pass while barring undead outside.',
    tileToPlace: 'town_gate',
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
  campfire: {
    id: 'campfire',
    name: 'Campfire',
    category: 'structure',
    weight: 1.5,
    description: 'Stone-ringed wood fire for outdoor warmth, night light, and cooking meats & stews (press E).',
    tileToPlace: 'campfire',
  },
  watchtower: {
    id: 'watchtower',
    name: 'Sentry Brazier Tower',
    category: 'structure',
    description: 'Automated defense tower that fires flaming bolts at undead in range.',
    tileToPlace: 'watchtower',
  },
  raven_coop: {
    id: 'raven_coop',
    name: 'Raven & Pigeon Coop',
    category: 'structure',
    weight: 2.8,
    description: 'Roosting dovecote tower for messenger ravens and carrier pigeons. Press E to dispatch scrolls or request supply caravans.',
    tileToPlace: 'raven_coop',
  },
  bedroll: {
    id: 'bedroll',
    name: 'Colonist Bedroll',
    category: 'structure',
    description: 'Camp bedding for colonists or resting in your stronghold until dawn.',
    tileToPlace: 'bedroll',
  },
  bed: {
    id: 'bed',
    name: 'Oak Canopy Bed',
    category: 'structure',
    description: 'Furnish a home interior. Press E on your own bed to sleep until Dawn.',
    tileToPlace: 'bed',
  },
  wood_table: {
    id: 'wood_table',
    name: 'Oak Dining Table',
    category: 'structure',
    description: 'Home furnishing that raises a house’s comfort and appraised deed value.',
    tileToPlace: 'wood_table',
  },
  smelter: {
    id: 'smelter',
    name: 'Stone Smelter',
    category: 'structure',
    description: 'Functional furnace. Press E nearby to smelt ore into Iron & Runesteel Ingots or fire bricks.',
    tileToPlace: 'smelter',
  },
  bakery_oven: {
    id: 'bakery_oven',
    name: 'Medieval Bakery Oven',
    category: 'structure',
    weight: 3.2,
    description: 'Domed brick bread oven for bakeries & homesteads. Press E nearby to bake loaves, tarts, pasties & meat pies.',
    tileToPlace: 'bakery_oven',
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
  profession_sign: {
    id: 'profession_sign',
    name: 'Profession Workshop Sign',
    category: 'structure',
    weight: 0.8,
    description: 'Marks a shop, workshop, farmstead, or lumber camp. Press E to read or cycle shop trade badge.',
    tileToPlace: 'profession_sign',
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
  candelabra: {
    id: 'candelabra',
    name: 'Brass Candelabra',
    category: 'structure',
    weight: 1.1,
    description: 'Standing three-flame tallow candelabra. Illuminates halls and gently warms nearby folk.',
    tileToPlace: 'candelabra',
  },
  woven_rug: {
    id: 'woven_rug',
    name: 'Tapestry Floor Rug',
    category: 'structure',
    weight: 0.9,
    description: 'Walkable crimson-and-gold woven carpet that elevates any hall or cottage interior.',
    tileToPlace: 'woven_rug',
  },
  oak_bench: {
    id: 'oak_bench',
    name: 'Carved Oak Bench',
    category: 'structure',
    weight: 1.4,
    description: 'Sturdy hall and market-square seating that boosts home & tavern comfort.',
    tileToPlace: 'oak_bench',
  },
  bookshelf: {
    id: 'bookshelf',
    name: 'Archive Bookshelf',
    category: 'structure',
    weight: 2.0,
    description: 'Oak shelving stacked with ledgers & herbals. Press E to study village wisdom.',
    tileToPlace: 'bookshelf',
  },
  salting_barrel: {
    id: 'salting_barrel',
    name: 'Brine Preservation Barrel',
    category: 'structure',
    weight: 1.8,
    description: 'Oak curing cask. Press E to salt raw meat/fish into long-keeping rations or pickle cabbage.',
    tileToPlace: 'salting_barrel',
  },
  smoke_rack: {
    id: 'smoke_rack',
    name: 'Timber Smoke Rack',
    category: 'structure',
    weight: 1.6,
    description: 'Hanging frame for curing meats & fish. Press E to smoke fresh catches into long-keeping food.',
    tileToPlace: 'smoke_rack',
  },
  drying_rack: {
    id: 'drying_rack',
    name: 'Timber Drying Rack',
    category: 'structure',
    weight: 1.5,
    description: 'Open timber frame for air-drying fresh fish into long-keeping travel food.',
    tileToPlace: 'drying_rack',
  },
  market_stall: {
    id: 'market_stall',
    name: 'Guild Market Stall',
    category: 'structure',
    weight: 2.6,
    description: 'Canopied merchant booth for town squares. Press E to inspect regional market stock.',
    tileToPlace: 'market_stall',
  },
  apothecary_bench: {
    id: 'apothecary_bench',
    name: 'Apothecary Herb Bench',
    category: 'structure',
    weight: 2.0,
    description: 'Mortar, phials, and drying trays. Press E to compound poppies into Chirurgeon Poultices.',
    tileToPlace: 'apothecary_bench',
  },
  weapon_rack: {
    id: 'weapon_rack',
    name: 'Armory Weapon Rack',
    category: 'structure',
    weight: 1.8,
    description: 'Iron-pegged rack displaying blades and polearms for smithies, guardhouses, and halls.',
    tileToPlace: 'weapon_rack',
  },
  carpenter_bench: {
    id: 'carpenter_bench',
    name: 'Joiner Sawhorse Bench',
    category: 'structure',
    weight: 2.0,
    description: 'Woodworker planing table with planes & saws for sawmills and workshops.',
    tileToPlace: 'carpenter_bench',
  },
  tanning_vat: {
    id: 'tanning_vat',
    name: 'Bark Tanning Vat',
    category: 'structure',
    weight: 2.2,
    description: 'Oak-bark soaking trough for curing pelts and hides inside a tannery.',
    tileToPlace: 'tanning_vat',
  },
  grain_sacks: {
    id: 'grain_sacks',
    name: 'Stacked Grain Sacks',
    category: 'structure',
    weight: 1.5,
    description: 'Bundled burlap sacks of milled flour & dry stores for granaries, mills, and storehouses.',
    tileToPlace: 'grain_sacks',
  },
  butcher_block: {
    id: 'butcher_block',
    name: 'Oak Butcher Block',
    category: 'structure',
    weight: 2.2,
    description: 'Heavy cleaver chopping block. Press E with a hunted carcass to dress it into meat cuts, hides & tallow.',
    tileToPlace: 'butcher_block',
  },
};

export const FISH_SPECIES = ['raw_fish', 'raw_pike', 'raw_perch', 'raw_carp'] as const;
export type FishSpeciesId = (typeof FISH_SPECIES)[number];

export function getRandomFishSpecies(random: () => number = Math.random): FishSpeciesId {
  return FISH_SPECIES[Math.min(FISH_SPECIES.length - 1, Math.floor(random() * FISH_SPECIES.length))];
}

export type CraftingStationId =
  | 'campfire'
  | 'bakery_oven'
  | 'smelter'
  | 'forge'
  | 'mill'
  | 'anvil'
  | 'carpenter_bench'
  | 'tanning_vat'
  | 'butcher_block'
  | 'smoke_rack'
  | 'drying_rack'
  | 'salting_barrel'
  | 'apothecary_bench';

export interface CraftingRecipe {
  id: string;
  outputId: string;
  outputCount: number;
  category: 'defense' | 'survival' | 'farming' | 'alchemy' | 'stations' | 'tools';
  station?: CraftingStationId;
  requiredBlueprint?: string;
  ingredients: { id: string; count: number }[];
  bonusOutputs?: { id: string; count: number; chance?: number }[];
  outputArmor?: {
    name: string;
    slot: ArmorSlot;
    material: WeaponMaterial;
    defense: number;
    hpBonus: number;
    warmthBonus: number;
    stealthBonus: number;
    sprite: PixelGrid16;
  };
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Hand-Assembled Field Stations & Campfires (buildable in the field)
  { id: 'r_campfire', outputId: 'campfire', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 3 }] },
  { id: 'r_bakery_oven', outputId: 'bakery_oven', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 6 }, { id: 'river_clay', count: 4 }, { id: 'wood', count: 2 }] },
  { id: 'r_smelter', outputId: 'smelter', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 8 }, { id: 'wood', count: 3 }] },
  { id: 'r_forge', outputId: 'forge', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 6 }, { id: 'iron_ore', count: 4 }] },
  { id: 'r_anvil', outputId: 'anvil', outputCount: 1, category: 'stations', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 3 }, { id: 'stone', count: 4 }] },
  { id: 'r_mill', outputId: 'mill', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 8 }, { id: 'stone', count: 6 }] },
  { id: 'r_carpenter_bench', outputId: 'carpenter_bench', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 5 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_tanning_vat', outputId: 'tanning_vat', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 5 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_butcher_block', outputId: 'butcher_block', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_smoke_rack', outputId: 'smoke_rack', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 1 }] },
  { id: 'r_drying_rack', outputId: 'drying_rack', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 3 }, { id: 'flax_fiber', count: 1 }] },
  { id: 'r_salting_barrel', outputId: 'salting_barrel', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_apothecary_bench', outputId: 'apothecary_bench', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 2 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_mirror', outputId: 'mirror', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_groomer', outputId: 'beast_groomer', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 2 }] },
  { id: 'r_altar', outputId: 'alchemy_altar', outputCount: 1, category: 'stations', station: 'apothecary_bench', requiredBlueprint: 'bp_arcane_alchemy', ingredients: [{ id: 'stone', count: 5 }, { id: 'runestone', count: 2 }] },
  { id: 'r_deed_sign', outputId: 'deed_sign', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_profession_sign', outputId: 'profession_sign', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 1 }] },

  // Smelter Recipes
  { id: 'r_smelt_copper', outputId: 'copper_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'copper_ore', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smelt_iron', outputId: 'iron_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'wood', count: 2 }] },
  { id: 'r_smelt_iron_coal', outputId: 'iron_ingot', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_smelt_silver', outputId: 'silver_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'silver_ore', count: 2 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_fire_brick', outputId: 'fired_brick', outputCount: 4, category: 'defense', station: 'smelter', ingredients: [{ id: 'river_clay', count: 3 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_smelt_rune', outputId: 'runesteel_ingot', outputCount: 1, category: 'survival', station: 'smelter', requiredBlueprint: 'bp_runesteel', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 2 }, { id: 'wood', count: 2 }] },
  { id: 'r_smelt_rune_silver', outputId: 'runesteel_ingot', outputCount: 2, category: 'survival', station: 'smelter', requiredBlueprint: 'bp_runesteel', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'silver_ingot', count: 1 }, { id: 'runestone', count: 2 }, { id: 'coal_ore', count: 1 }] },

  // Millstone Recipes
  { id: 'r_mill_grain', outputId: 'fine_flour', outputCount: 3, category: 'farming', station: 'mill', ingredients: [{ id: 'wheat_grain', count: 2 }] },
  { id: 'r_mill_powder', outputId: 'arcane_powder', outputCount: 2, category: 'alchemy', station: 'mill', ingredients: [{ id: 'shadow_herb', count: 2 }] },
  {
    id: 'r_mill_bone',
    outputId: 'bone_meal',
    outputCount: 2,
    category: 'alchemy',
    station: 'mill',
    ingredients: [{ id: 'bone_shard', count: 2 }],
    bonusOutputs: [{ id: 'wheat_seed', count: 1 }],
  },
  { id: 'r_mill_antler', outputId: 'antler_powder', outputCount: 2, category: 'alchemy', station: 'mill', ingredients: [{ id: 'antler_horn', count: 1 }] },
  { id: 'r_mill_runestone', outputId: 'arcane_powder', outputCount: 3, category: 'alchemy', station: 'mill', ingredients: [{ id: 'runestone', count: 1 }] },

  // Tanning Vat & Loom Recipes
  { id: 'r_weave_cloth', outputId: 'woven_cloth', outputCount: 1, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'wool', count: 2 }] },
  { id: 'r_spin_flax', outputId: 'woven_cloth', outputCount: 1, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'flax_fiber', count: 3 }] },
  { id: 'r_cure_leather', outputId: 'cured_leather', outputCount: 2, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'raw_hide', count: 2 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_cure_pelt', outputId: 'cured_leather', outputCount: 2, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'wolf_pelt', count: 1 }, { id: 'pine_resin', count: 1 }] },
  {
    id: 'r_fur_mantle',
    outputId: 'fur_mantle',
    outputCount: 1,
    category: 'survival',
    station: 'tanning_vat',
    ingredients: [{ id: 'wolf_pelt', count: 2 }, { id: 'cured_leather', count: 1 }, { id: 'pine_resin', count: 1 }],
    outputArmor: {
      name: 'Fur-Lined Pelt Coat',
      slot: 'chest',
      material: 'wood',
      defense: 6,
      hpBonus: 16,
      warmthBonus: 24,
      stealthBonus: 1,
      sprite: SPRITE_ITEM_FUR_COAT,
    },
  },
  {
    id: 'r_wolf_hood',
    outputId: 'wolf_hood',
    outputCount: 1,
    category: 'survival',
    station: 'tanning_vat',
    ingredients: [{ id: 'wolf_pelt', count: 1 }, { id: 'cured_leather', count: 1 }],
    outputArmor: {
      name: 'Wolfskin Hood',
      slot: 'helm',
      material: 'wood',
      defense: 4,
      hpBonus: 10,
      warmthBonus: 14,
      stealthBonus: 2,
      sprite: SPRITE_ITEM_FUR_HOOD,
    },
  },

  // Hand-Craftable Medieval Field Woodwork, Torches, Arrows & Survival
  { id: 'r_split_pine', outputId: 'wood', outputCount: 2, category: 'survival', ingredients: [{ id: 'softwood_pine', count: 1 }] },
  { id: 'r_split_ironwood', outputId: 'wood', outputCount: 3, category: 'survival', ingredients: [{ id: 'ironwood_log', count: 1 }] },
  { id: 'r_torch', outputId: 'torch_post', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'stone', count: 1 }] },
  { id: 'r_resin_torch', outputId: 'torch_post', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_tallow_torch', outputId: 'torch_post', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'animal_fat', count: 1 }] },
  { id: 'r_bone_arrows', outputId: 'arrow_bundle', outputCount: 8, category: 'survival', ingredients: [{ id: 'wood', count: 2 }, { id: 'bone_shard', count: 2 }] },
  { id: 'r_fang_arrows', outputId: 'arrow_bundle', outputCount: 14, category: 'survival', ingredients: [{ id: 'wood', count: 2 }, { id: 'fang_trophy', count: 1 }, { id: 'feathers', count: 1 }] },
  { id: 'r_rod', outputId: 'fishing_rod', outputCount: 1, category: 'tools', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_dirt_path', outputId: 'dirt_path', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 1 }, { id: 'stone', count: 1 }] },
  { id: 'r_cobble_path', outputId: 'cobble_path', outputCount: 4, category: 'defense', ingredients: [{ id: 'stone', count: 3 }] },
  { id: 'r_wood_palisade', outputId: 'wood_palisade', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_wood_fence', outputId: 'wood_fence', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_bedroll', outputId: 'bedroll', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 3 }, { id: 'woven_cloth', count: 1 }] },
  { id: 'r_stronghold_banner', outputId: 'stronghold_banner', outputCount: 1, category: 'defense', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }, { id: 'woven_cloth', count: 1 }] },

  // Forge Tools, Metal Ammo & Castings
  { id: 'r_axe', outputId: 'axe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_copper_axe', outputId: 'axe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 2 }] },
  { id: 'r_pickaxe', outputId: 'pickaxe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 2 }] },
  { id: 'r_copper_pick', outputId: 'pickaxe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 2 }] },
  { id: 'r_shovel', outputId: 'shovel', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hammer', outputId: 'repair_hammer', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hoe', outputId: 'hoe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_arrows', outputId: 'arrow_bundle', outputCount: 12, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_fletched_arrows', outputId: 'arrow_bundle', outputCount: 16, category: 'survival', station: 'forge', ingredients: [{ id: 'softwood_pine', count: 1 }, { id: 'feathers', count: 2 }, { id: 'copper_ingot', count: 1 }] },
  { id: 'r_bolts', outputId: 'bolt_bundle', outputCount: 10, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_candelabra', outputId: 'candelabra', outputCount: 1, category: 'defense', station: 'forge', ingredients: [{ id: 'copper_ingot', count: 1 }, { id: 'animal_fat', count: 2 }] },

  // Carpenter & Builder Bench: Plank Building Walls, Roofs, Masonry, Gates & Furnishings
  { id: 'r_wood_wall', outputId: 'wood_wall', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_wood_roof', outputId: 'wood_roof', outputCount: 4, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_floor', outputId: 'wood_floor', outputCount: 4, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 2 }] },
  { id: 'r_wood_bridge', outputId: 'wood_bridge', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_pen_gate', outputId: 'pen_gate', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }, { id: 'copper_ingot', count: 1 }] },
  { id: 'r_gate', outputId: 'gate_closed', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_door', outputId: 'door', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_stairs', outputId: 'stairs_up', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }] },
  { id: 'r_bed', outputId: 'bed', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'woven_cloth', count: 2 }] },
  { id: 'r_wood_table', outputId: 'wood_table', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_oak_bench', outputId: 'oak_bench', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_bookshelf', outputId: 'bookshelf', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 5 }, { id: 'reeds', count: 2 }] },
  { id: 'r_chest', outputId: 'chest', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'iron_ore', count: 1 }] },
  { id: 'r_market_stall', outputId: 'market_stall', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'woven_cloth', count: 2 }] },
  { id: 'r_weapon_rack', outputId: 'weapon_rack', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_woven_rug', outputId: 'woven_rug', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'woven_cloth', count: 2 }] },
  { id: 'r_grain_sacks', outputId: 'grain_sacks', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'woven_cloth', count: 1 }, { id: 'wheat_grain', count: 2 }] },
  { id: 'r_stone_wall', outputId: 'stone_wall', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'stone', count: 4 }] },
  { id: 'r_brick_wall', outputId: 'brick_wall', outputCount: 3, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'fired_brick', count: 4 }] },
  { id: 'r_stone_roof', outputId: 'stone_roof', outputCount: 4, category: 'defense', station: 'carpenter_bench', requiredBlueprint: 'bp_siege_masonry', ingredients: [{ id: 'stone', count: 5 }] },
  { id: 'r_slate_roof', outputId: 'stone_roof', outputCount: 6, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'slate_stone', count: 4 }] },
  { id: 'r_town_gate', outputId: 'town_gate', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'stone', count: 4 }, { id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_raven_coop', outputId: 'raven_coop', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'stone', count: 3 }, { id: 'feathers', count: 2 }] },
  { id: 'r_tower', outputId: 'watchtower', outputCount: 1, category: 'defense', station: 'carpenter_bench', requiredBlueprint: 'bp_siege_masonry', ingredients: [{ id: 'stone', count: 6 }, { id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 1 }] },

  // Campfire & Hearth Cooking Recipes
  { id: 'r_roast_meat', outputId: 'roast_meat', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_meat', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_fish', outputId: 'grilled_fish', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_fish', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_pike', outputId: 'grilled_pike', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_pike', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_perch', outputId: 'grilled_perch', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_perch', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_carp', outputId: 'grilled_carp', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_carp', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_venison', outputId: 'roast_venison', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_venison', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_seared_steak', outputId: 'seared_steak', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_beef', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_herb_roast_fowl', outputId: 'herb_roast_fowl', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_poultry', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_mutton_stew', outputId: 'mutton_stew', outputCount: 2, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_mutton', count: 1 }, { id: 'winter_cabbage', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_mushroom_stew', outputId: 'mushroom_stew', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'mire_cap', count: 2 }, { id: 'raw_meat', count: 1 }] },
  { id: 'r_garlic_broth', outputId: 'garlic_broth', outputCount: 2, category: 'survival', station: 'campfire', ingredients: [{ id: 'garlic_bulb', count: 2 }, { id: 'winter_cabbage', count: 1 }, { id: 'raw_meat', count: 1 }] },
  { id: 'r_warmth_balm', outputId: 'warmth_balm', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'animal_fat', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },

  // Medieval Bakery Oven Recipes (loaves, flatbreads, pastries, and savory pies)
  { id: 'r_bread_flour', outputId: 'bread', outputCount: 3, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_trail_bread', outputId: 'bread', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 1 }, { id: 'egg', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_garlic_flatbread', outputId: 'garlic_flatbread', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'garlic_bulb', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_berry_tart', outputId: 'berry_tart', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 1 }, { id: 'berries', count: 3 }, { id: 'egg', count: 1 }] },
  { id: 'r_cheese_pastry', outputId: 'cheese_pastry', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'cheese', count: 1 }, { id: 'milk', count: 1 }] },
  { id: 'r_meat_pie', outputId: 'meat_pie', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_meat', count: 1 }, { id: 'egg', count: 1 }] },
  { id: 'r_venison_pasty', outputId: 'venison_pasty', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_venison', count: 1 }, { id: 'garlic_bulb', count: 1 }] },

  // Smoke Rack, Drying Rack & Brine Barrel Food Preservation
  { id: 'r_smoked_boar_ham', outputId: 'smoked_boar_ham', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_pork', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_cured_jerky', outputId: 'cured_jerky', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_meat', count: 2 }, { id: 'animal_fat', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_venison', outputId: 'smoked_venison_jerky', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_venison', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_beef', outputId: 'smoked_beef_jerky', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_beef', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_mutton', outputId: 'smoked_mutton_jerky', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_mutton', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_poultry', outputId: 'smoked_fowl_strips', outputCount: 1, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_poultry', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_fish', outputId: 'smoked_fish', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_fish', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_pike', outputId: 'smoked_pike', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_pike', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_perch', outputId: 'smoked_perch', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_perch', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoke_carp', outputId: 'smoked_carp', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_carp', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_dry_fish', outputId: 'dried_fish', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_fish', count: 2 }] },
  { id: 'r_dry_pike', outputId: 'dried_pike', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_pike', count: 2 }] },
  { id: 'r_dry_perch', outputId: 'dried_perch', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_perch', count: 2 }] },
  { id: 'r_dry_carp', outputId: 'dried_carp', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_carp', count: 2 }] },
  { id: 'r_dry_venison', outputId: 'dried_venison', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_venison', count: 2 }] },
  { id: 'r_dry_meat', outputId: 'dried_meat', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_meat', count: 2 }] },
  { id: 'r_dry_poultry', outputId: 'dried_fowl', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_poultry', count: 2 }] },
  { id: 'r_dry_hide', outputId: 'cured_leather', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_hide', count: 2 }] },
  { id: 'r_salted_meat', outputId: 'salted_rations', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_meat', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_venison', outputId: 'salt_cured_venison', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_venison', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_pork', outputId: 'salt_cured_pork', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_pork', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_beef', outputId: 'salt_cured_beef', outputCount: 3, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_beef', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_mutton', outputId: 'salt_cured_mutton', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_mutton', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_fish', outputId: 'brine_cured_trout', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_fish', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_pike', outputId: 'brine_cured_pike', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_pike', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_perch', outputId: 'brine_cured_perch', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_perch', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_carp', outputId: 'brine_cured_carp', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_carp', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_pickled_greens', outputId: 'pickled_greens', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'winter_cabbage', count: 2 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_cheese', outputId: 'cheese', outputCount: 1, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'milk', count: 2 }] },

  // Apothecary & Field First Aid
  { id: 'r_salve', outputId: 'healing_salve', outputCount: 1, category: 'alchemy', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_apothecary_salve', outputId: 'healing_salve', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'sunleaf_herb', count: 2 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_antler_powder_salve', outputId: 'healing_salve', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'antler_powder', count: 1 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_antidote_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'sunleaf_herb', count: 2 }, { id: 'mire_cap', count: 1 }] },
  { id: 'r_bone_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'bone_meal', count: 2 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_antler_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'antler_horn', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_chirurgeon_poultice', outputId: 'chirurgeon_poultice', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'crimson_poppy', count: 2 }, { id: 'garlic_bulb', count: 1 }, { id: 'woven_cloth', count: 1 }] },
  { id: 'r_mana', outputId: 'mana_vial', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', requiredBlueprint: 'bp_arcane_alchemy', ingredients: [{ id: 'arcane_powder', count: 1 }, { id: 'runestone', count: 1 }] },
  { id: 'r_glowcap_elixir', outputId: 'glowcap_elixir', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'glowcap_mushroom', count: 2 }, { id: 'arcane_powder', count: 1 }] },
  { id: 'r_mandrake_elixir', outputId: 'mandrake_elixir', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'mandrake_root', count: 2 }, { id: 'glowcap_mushroom', count: 1 }] },

  // Seeds & Composting (Hand-extracted from crops/spoiled food)
  { id: 'r_wheat', outputId: 'wheat_seed', outputCount: 3, category: 'farming', ingredients: [{ id: 'wheat_grain', count: 1 }] },
  { id: 'r_compost_seeds', outputId: 'wheat_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'spoiled_food', count: 2 }] },
  { id: 'r_sunroot', outputId: 'sunroot_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_nightshade', outputId: 'nightshade_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'shadow_herb', count: 2 }] },
  { id: 'r_flax_seed', outputId: 'flax_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'flax_fiber', count: 2 }] },
  { id: 'r_cabbage_seed', outputId: 'cabbage_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'winter_cabbage', count: 1 }] },
  { id: 'r_garlic_seed', outputId: 'garlic_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'garlic_bulb', count: 1 }] },
  { id: 'r_poppy_seed', outputId: 'poppy_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'crimson_poppy', count: 1 }] },
  { id: 'r_mandrake_seed', outputId: 'mandrake_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'mandrake_root', count: 1 }, { id: 'arcane_powder', count: 1 }] },

  // Butcher Block Carcass Dressing
  {
    id: 'r_dress_deer',
    outputId: 'raw_venison',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'deer_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'wolf_pelt', count: 1 },
      { id: 'antler_horn', count: 1, chance: 0.65 },
    ],
  },
  {
    id: 'r_dress_boar',
    outputId: 'raw_pork',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'boar_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'raw_hide', count: 1 },
      { id: 'animal_fat', count: 1 },
    ],
  },
  {
    id: 'r_dress_hare',
    outputId: 'raw_poultry',
    outputCount: 2,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'hare_carcass', count: 1 }],
    bonusOutputs: [{ id: 'raw_hide', count: 1 }],
  },
  {
    id: 'r_dress_fowl',
    outputId: 'raw_poultry',
    outputCount: 2,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'fowl_carcass', count: 1 }],
    bonusOutputs: [{ id: 'feathers', count: 2 }],
  },
  {
    id: 'r_dress_beef',
    outputId: 'raw_beef',
    outputCount: 4,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'beef_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'raw_hide', count: 2 },
      { id: 'animal_fat', count: 1 },
    ],
  },
  {
    id: 'r_dress_mutton',
    outputId: 'raw_mutton',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'mutton_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'wool', count: 1 },
      { id: 'raw_hide', count: 1, chance: 0.6 },
    ],
  },
  {
    id: 'r_dress_wolf',
    outputId: 'wolf_pelt',
    outputCount: 2,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'wolf_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'fang_trophy', count: 1 },
      { id: 'raw_meat', count: 1 },
    ],
  },
  {
    id: 'r_dress_bear',
    outputId: 'raw_meat',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'bear_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'wolf_pelt', count: 2 },
      { id: 'animal_fat', count: 2 },
      { id: 'fang_trophy', count: 1 },
    ],
  },
  {
    id: 'r_dress_croc',
    outputId: 'raw_meat',
    outputCount: 2,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'croc_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'raw_hide', count: 2 },
      { id: 'fang_trophy', count: 1 },
    ],
  },
];

export const STRUCTURE_HP: Partial<Record<TileType, number>> = {
  dirt_path: 120,
  cobble_path: 200,
  wood_bridge: 140,
  wood_fence: 75,
  pen_gate: 85,
  wood_wall: 95,
  wood_palisade: 140,
  stone_wall: 240,
  brick_wall: 290,
  wood_roof: 85,
  stone_roof: 190,
  wood_floor: 85,
  gate_closed: 130,
  gate_open: 130,
  town_gate: 220,
  torch_post: 55,
  campfire: 70,
  watchtower: 190,
  raven_coop: 130,
  bedroll: 50,
  bed: 90,
  wood_table: 80,
  chest: 120,
  forge: 160,
  anvil: 180,
  smelter: 180,
  bakery_oven: 170,
  mill: 160,
  guild_board: 200,
  alchemy_altar: 150,
  mirror: 90,
  beast_groomer: 110,
  deed_sign: 90,
  profession_sign: 75,
  door: 140,
  stairs_up: 140,
  stairs_down: 140,
  stronghold_banner: 180,
  hearth: 9999,
  candelabra: 65,
  woven_rug: 55,
  oak_bench: 70,
  bookshelf: 95,
  salting_barrel: 95,
  smoke_rack: 85,
  drying_rack: 85,
  market_stall: 120,
  apothecary_bench: 110,
  weapon_rack: 105,
  carpenter_bench: 110,
  tanning_vat: 110,
  grain_sacks: 70,
  butcher_block: 105,
};

export function getForgingPixelBudget(forgingSkill: number, gridSize: 16 | 32 = 32): number {
  const base16 = Math.min(256, 48 + Math.max(1, forgingSkill) * 10);
  return gridSize === 32 ? Math.min(1024, base16 * 4) : base16;
}

export function isTwoHandedWeapon(w?: Pick<WeaponDef, 'kind' | 'twoHanded'> | null): boolean {
  if (!w) return false;
  if (w.twoHanded !== undefined) return w.twoHanded;
  return w.kind === 'bow' || w.kind === 'crossbow' || w.kind === 'spear' || w.kind === 'staff';
}

export function canDualWieldWeapon(w?: Pick<WeaponDef, 'kind' | 'twoHanded'> | null): boolean {
  if (!w || isTwoHandedWeapon(w)) return false;
  return (
    w.kind === 'knuckles' ||
    w.kind === 'dagger' ||
    w.kind === 'sword' ||
    w.kind === 'axe' ||
    w.kind === 'mace'
  );
}

export function isWeaponEquipped(character: CharacterSave, weaponId: string): boolean {
  return (
    character.equippedWeaponId === weaponId ||
    character.equippedOffhandWeaponId === weaponId
  );
}

export function isArmorEquipped(character: CharacterSave, armorId: string): boolean {
  const ea = character.equippedArmor;
  return (
    ea.helm === armorId ||
    ea.chest === armorId ||
    ea.legs === armorId ||
    ea.boots === armorId ||
    ea.belt === armorId ||
    ea.ring === armorId ||
    ea.ring2 === armorId
  );
}

export function getEquippedArmorList(character: CharacterSave): ArmorDef[] {
  const ea = character.equippedArmor;
  const ids = [ea.helm, ea.chest, ea.legs, ea.boots, ea.belt, ea.ring, ea.ring2].filter(
    (id): id is string => Boolean(id)
  );
  const out: ArmorDef[] = [];
  for (const id of ids) {
    const found = character.armors.find((a) => a.id === id);
    if (found) out.push(found);
  }
  return out;
}

export function computeWeaponStats(
  kind: WeaponKind,
  material: WeaponMaterial,
  playerLevel = 1,
  forgingSkill = 1,
  twoHanded = false
) {
  const matMult: Record<WeaponMaterial, number> = {
    wood: 0.85,
    iron: 1.2,
    runesteel: 1.65,
    blightbone: 1.9,
  };
  const scale = matMult[material] * (1 + (playerLevel - 1) * 0.06 + (forgingSkill - 1) * 0.035);
  let stats: {
    damage: number;
    speed: number;
    range: number;
    staminaCost: number;
    critMultiplier: number;
  };
  if (kind === 'knuckles') {
    stats = {
      damage: Math.round(11 * scale),
      speed: 4.1,
      range: 36,
      staminaCost: 4,
      critMultiplier: 2.2,
    };
  } else if (kind === 'dagger') {
    stats = {
      damage: Math.round(13 * scale),
      speed: 3.3,
      range: 42,
      staminaCost: 6,
      critMultiplier: 2.8,
    };
  } else if (kind === 'axe') {
    stats = {
      damage: Math.round(26 * scale),
      speed: 1.45,
      range: 54,
      staminaCost: 13,
      critMultiplier: 1.85,
    };
  } else if (kind === 'sword') {
    stats = {
      damage: Math.round(22 * scale),
      speed: 1.9,
      range: 56,
      staminaCost: 11,
      critMultiplier: 1.7,
    };
  } else if (kind === 'mace') {
    stats = {
      damage: Math.round(25 * scale),
      speed: 1.35,
      range: 52,
      staminaCost: 13,
      critMultiplier: 1.6,
    };
  } else if (kind === 'spear') {
    stats = {
      damage: Math.round(20 * scale),
      speed: 1.7,
      range: 84,
      staminaCost: 10,
      critMultiplier: 1.85,
    };
  } else if (kind === 'bow') {
    stats = {
      damage: Math.round(19 * scale),
      speed: 1.6,
      range: 360,
      staminaCost: 9,
      critMultiplier: 2.0,
    };
  } else if (kind === 'crossbow') {
    stats = {
      damage: Math.round(30 * scale),
      speed: 1.05,
      range: 410,
      staminaCost: 11,
      critMultiplier: 2.35,
    };
  } else {
    stats = {
      damage: Math.round(15 * scale),
      speed: 1.5,
      range: 52,
      staminaCost: 8,
      critMultiplier: 1.5,
    };
  }

  if (twoHanded && (kind === 'sword' || kind === 'axe' || kind === 'mace')) {
    stats = {
      damage: Math.round(stats.damage * 1.35),
      speed: Number((stats.speed * 0.84).toFixed(2)),
      range: stats.range + 12,
      staminaCost: stats.staminaCost + 3,
      critMultiplier: Number((stats.critMultiplier + 0.15).toFixed(2)),
    };
  }
  return stats;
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
  const slotMult =
    slot === 'chest'
      ? 1.5
      : slot === 'legs'
        ? 1.15
        : slot === 'helm'
          ? 1.0
          : slot === 'boots'
            ? 0.72
            : slot === 'belt'
              ? 0.45
              : 0.25;
  const lvlScale = 1 + (playerLevel - 1) * 0.07 + (forgingSkill - 1) * 0.04;
  const matTier = material === 'wood' ? 1 : material === 'iron' ? 2 : material === 'runesteel' ? 3 : 4;

  const speedBonus =
    slot === 'boots'
      ? material === 'wood'
        ? 12
        : material === 'iron'
          ? 6
          : material === 'runesteel'
            ? 16
            : 20
      : slot === 'ring'
        ? matTier * 2
        : 0;

  const carryBonus =
    slot === 'belt'
      ? Math.round((material === 'wood' ? 15 : material === 'iron' ? 24 : material === 'runesteel' ? 34 : 40) * (1 + (forgingSkill - 1) * 0.03))
      : 0;

  const mightBonus =
    slot === 'belt'
      ? material === 'runesteel' || material === 'blightbone'
        ? 2
        : 1
      : slot === 'ring'
        ? matTier >= 3
          ? 2
          : 1
        : 0;

  const agilityBonus =
    slot === 'boots'
      ? material === 'wood'
        ? 2
        : material === 'runesteel' || material === 'blightbone'
          ? 3
          : 1
      : slot === 'ring'
        ? matTier >= 2
          ? 2
          : 1
        : 0;

  const warmthBase = material === 'wood' ? 9 : material === 'runesteel' ? 7 : material === 'blightbone' ? 5 : 4;
  const warmthBonus =
    slot === 'chest'
      ? Math.round(warmthBase * 1.35)
      : slot === 'legs'
        ? warmthBase
        : slot === 'helm'
          ? Math.round(warmthBase * 0.85)
          : slot === 'boots'
            ? Math.round(warmthBase * 0.8)
            : slot === 'belt'
              ? 2
              : 0;

  return {
    defense: slot === 'ring' ? (matTier >= 3 ? 2 : 1) : Math.max(1, Math.round(matBase[material] * slotMult * lvlScale)),
    hpBonus: Math.round((material === 'wood' ? 6 : material === 'iron' ? 14 : 24) * slotMult * lvlScale),
    arcanaBonus:
      (material === 'runesteel' ? 3 : material === 'blightbone' ? 4 : 0) +
      (slot === 'ring' ? matTier + 1 : 0),
    stealthBonus:
      (material === 'wood' ? 2 : material === 'blightbone' ? 3 : 0) +
      (slot === 'boots' && material === 'wood' ? 2 : 0) +
      (slot === 'ring' && material === 'blightbone' ? 2 : 0),
    speedBonus,
    carryBonus,
    mightBonus,
    agilityBonus,
    warmthBonus,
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
    desc: 'Occult scholars & necromantic covens of the Ashen Keeps. Pledge allegiance to walk unharmed among the risen.',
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

export interface WildlifeBestiaryDef {
  name: string;
  habitat: string;
  temperament: 'Passive' | 'Skittish' | 'Territorial' | 'Predator';
  lore: string;
  behavior: string;
  drops: string[];
}

export const WILDLIFE_BESTIARY_DEFS: Record<AnimalKind, WildlifeBestiaryDef> = {
  deer: {
    name: 'Frontier Stag',
    habitat: 'Ashen Meadow & Gloomwood',
    temperament: 'Skittish',
    lore: 'Fleet-footed woodland stags with branched antlers that graze near clearings and streams.',
    behavior: 'Drinks at rivers, forages berry bushes, rests by night, and bolts when startled.',
    drops: ['deer_carcass', 'antler_horn'],
  },
  boar: {
    name: 'Bristleback Boar',
    habitat: 'Gloomwood & Mire Marsh',
    temperament: 'Territorial',
    lore: 'Thick-hided tusked swine rooting through fallen timber and mushroom glades.',
    behavior: 'Forages mushrooms & roots; charges if cornered or provoked.',
    drops: ['boar_carcass'],
  },
  wolf: {
    name: 'Timber Wolf',
    habitat: 'Gloomwood, Crags & Ruins',
    temperament: 'Predator',
    lore: 'Keen-scented pack hunters patrolling dusk-lit woods and rocky passes.',
    behavior: 'Hunts rabbits and deer; stalks encroaching travelers in small packs, shy of bright torches.',
    drops: ['wolf_carcass', 'fang_trophy'],
  },
  bear: {
    name: 'Crag Grizzly',
    habitat: 'Gloomwood & Shattered Crags',
    temperament: 'Territorial',
    lore: 'Massive frontier bears that claim boulder dens and berry thickets.',
    behavior: 'Forages berries and drinks at streams; fiercely defends territory when approached closely.',
    drops: ['bear_carcass', 'fang_trophy'],
  },
  rabbit: {
    name: 'Meadow Hare',
    habitat: 'Ashen Meadow',
    temperament: 'Skittish',
    lore: 'Quick burrowing hares grazing clover and wild herbs across open meadows.',
    behavior: 'Active by day, sleeps at night, flees swiftly from predators and footsteps.',
    drops: ['hare_carcass'],
  },
  goat: {
    name: 'Crag Ibex',
    habitat: 'Shattered Crags',
    temperament: 'Skittish',
    lore: 'Sure-footed horned goats traversing scree ridges and stony outcrops.',
    behavior: 'Grazes high stone terraces and sleeps near shelter rocks at night.',
    drops: ['mutton_carcass', 'antler_horn'],
  },
  crow: {
    name: 'Carrion Crow',
    habitat: 'Gloomwood, Crags, Marsh & Ruins',
    temperament: 'Skittish',
    lore: 'Watchful black scavengers circling ruined towers and marsh trees.',
    behavior: 'Glides between clearings day and night, scattering when danger nears.',
    drops: ['feathers', 'bone_shard'],
  },
  mire_croc: {
    name: 'Mire Lurker',
    habitat: 'Mire Marsh',
    temperament: 'Predator',
    lore: 'Armored marsh reptiles lurking along reed-choked bog channels.',
    behavior: 'Basks near marsh water and snaps at prey wading too close.',
    drops: ['croc_carcass', 'fang_trophy'],
  },
  cow: {
    name: 'Dairy Cow',
    habitat: 'Village Pens',
    temperament: 'Passive',
    lore: 'Docile settlement cattle tended in timber paddocks for milk and hides.',
    behavior: 'Grazes calmly within village pens and sleeps after dusk.',
    drops: ['beef_carcass'],
  },
  sheep: {
    name: 'Woolly Sheep',
    habitat: 'Village Pens & Meadows',
    temperament: 'Passive',
    lore: 'Thick-fleeced ewes raised for warm wool and frontier cloth.',
    behavior: 'Grazes peacefully in flocks and rests under nightfall.',
    drops: ['mutton_carcass', 'wool'],
  },
  pig: {
    name: 'Village Hog',
    habitat: 'Village Pens',
    temperament: 'Passive',
    lore: 'Stout farmstead hogs rooting in settlement pens.',
    behavior: 'Trots around troughs and roots for scraps.',
    drops: ['boar_carcass'],
  },
  chicken: {
    name: 'Farm Fowl',
    habitat: 'Village Pens',
    temperament: 'Passive',
    lore: 'Clucking hens and roosters providing fresh eggs and fletching feathers.',
    behavior: 'Pecks for grain by day and roosts quietly at night.',
    drops: ['fowl_carcass', 'feathers'],
  },
  cat: {
    name: 'Barn Cat',
    habitat: 'Villages & Strongholds',
    temperament: 'Passive',
    lore: 'Alert mousers keeping village granaries free of cellar rats.',
    behavior: 'Prowls around cottages and hunts nearby rats.',
    drops: ['wool'],
  },
  rat: {
    name: 'Cellar Rat',
    habitat: 'Alleys, Ruins & Marshes',
    temperament: 'Skittish',
    lore: 'Scurrying vermin drawn to grain stores and damp ruins.',
    behavior: 'Darts along walls and flees barn cats.',
    drops: ['bone_shard'],
  },
  bird: {
    name: 'Songbird',
    habitat: 'Ashen Meadow & Villages',
    temperament: 'Skittish',
    lore: 'Small frontier thrushes fluttering above clearings and eaves.',
    behavior: 'Flits in short arcs by day and perches quietly at night.',
    drops: ['feathers'],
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
    {
      id: 'uniq_coven_staff',
      name: 'Blightspire Sepulcher Staff',
      kind: 'staff',
      material: 'blightbone',
      damage: 42,
      speed: 1.85,
      range: 68,
      staminaCost: 8,
      critMultiplier: 1.9,
      sprite: [...SPRITE_STAFF],
      crafted: false,
      isUnique: true,
      uniqueEffect: 'Ashen Coven Relic · Cannot be reshaped · Soul-channeling focus',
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
    {
      id: 'uniq_coven_vestment',
      name: 'Shroud of the Ashen Coven',
      slot: 'chest',
      material: 'blightbone',
      defense: 10,
      hpBonus: 30,
      arcanaBonus: 6,
      stealthBonus: 4,
      sprite: [...SPRITE_CHESTPLATE],
      crafted: false,
      isUnique: true,
      uniqueEffect: 'Ashen Coven Relic · +6 Arcana, +4 Stealth & +30 HP',
    },
  ],
};

export function getWeaponGridSize(kind: WeaponKind, twoHanded = false): { w: number; h: number } {
  if (kind === 'knuckles') return { w: 1, h: 1 };
  if (kind === 'dagger') return { w: 1, h: 2 };
  if (kind === 'bow' || kind === 'crossbow') return { w: 2, h: 2 };
  if (kind === 'axe' || kind === 'mace') return { w: 2, h: 3 };
  if (twoHanded) return { w: 2, h: 3 };
  return { w: 1, h: 3 };
}

export function getArmorGridSize(slot: ArmorSlot): { w: number; h: number } {
  if (slot === 'ring') return { w: 1, h: 1 };
  if (slot === 'boots' || slot === 'belt') return { w: 2, h: 1 };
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
  const grip = w.twoHanded && (w.kind === 'sword' || w.kind === 'axe' || w.kind === 'mace') ? 1.35 : 1.0;
  return Number((base * mat * grip).toFixed(1));
}

export function getShieldWeight(s: ShieldDef): number {
  if (s.weight !== undefined) return s.weight;
  const mat = s.material === 'wood' ? 4.2 : s.material === 'iron' ? 7.5 : 6.4;
  return Number(mat.toFixed(1));
}

export function getArmorWeight(a: ArmorDef): number {
  if (a.weight !== undefined) return a.weight;
  const slotBase =
    a.slot === 'chest'
      ? 12.0
      : a.slot === 'legs'
        ? 7.5
        : a.slot === 'helm'
          ? 5.2
          : a.slot === 'boots'
            ? 3.8
            : a.slot === 'belt'
              ? 2.2
              : 0.2;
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
    costGold: 6500,
    description: 'Stitched saddle-leather pack with side straps (11x8 grid, +65 lbs capacity).',
  },
  traveler_rucksack: {
    id: 'traveler_rucksack',
    name: "Traveler's Rucksack",
    cols: 12,
    rows: 9,
    carryBonus: 105,
    costGold: 13500,
    description: 'Reinforced expedition rucksack built for long raids (12x9 grid, +105 lbs capacity).',
  },
  ironbound_pack: {
    id: 'ironbound_pack',
    name: 'Ironbound Expedition Pack',
    cols: 14,
    rows: 10,
    carryBonus: 165,
    costGold: 24500,
    description: 'Iron-framed quartermaster haul pack (14x10 grid, +165 lbs capacity).',
  },
};

export function getBackpackDef(id?: BackpackId): BackpackDef {
  return (id && BACKPACK_DEFS[id]) ? BACKPACK_DEFS[id] : BACKPACK_DEFS.satchel;
}

export function getCarryCapacity(might: number, backpackId?: BackpackId, extraCarryBonus = 0): number {
  const pack = getBackpackDef(backpackId);
  return 110 + might * 5 + pack.carryBonus + extraCarryBonus;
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
    if (isWeaponEquipped(character, w.id)) continue;
    const sz = getWeaponGridSize(w.kind, isTwoHandedWeapon(w));
    list.push({
      key: `weapon:${w.id}`,
      kind: 'weapon',
      id: w.id,
      name: w.name,
      w: sz.w,
      h: sz.h,
      weight: getWeaponWeight(w),
      sprite: w.sprite,
      subtitle: `${w.material} ${isTwoHandedWeapon(w) ? '2H ' : ''}${w.kind} · ${w.damage} DMG`,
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
    if (isArmorEquipped(character, a.id)) {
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
    warmthBonus: 5,
    sprite: [...SPRITE_GREAVES],
    crafted: false,
  };

  const starterBoots: ArmorDef = {
    id: 'a_traveler_boots',
    name: 'Trailblazer Boots',
    slot: 'boots',
    material: 'wood',
    defense: 1,
    hpBonus: 4,
    arcanaBonus: 0,
    stealthBonus: 1,
    speedBonus: 12,
    agilityBonus: 1,
    warmthBonus: 5,
    sprite: [...SPRITE_BOOTS],
    crafted: false,
  };

  const starterBelt: ArmorDef = {
    id: 'a_traveler_belt',
    name: 'Saddle-Leather Belt',
    slot: 'belt',
    material: 'wood',
    defense: 1,
    hpBonus: 3,
    arcanaBonus: 0,
    stealthBonus: 0,
    carryBonus: 15,
    mightBonus: 1,
    warmthBonus: 2,
    sprite: [...SPRITE_BELT],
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
    ...(ITEM_CATALOG[id].perishDays ? { freshness: 100 } : {}),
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
      gathering: 2 + (race === 'elf' ? 1 : race === 'dwarf' ? 1 : 0),
    },
    weapons: [
      starterSword,
      starterKnuckles,
      starterDagger,
    ],
    shields: [starterShield],
    armors: [
      {
        ...starterChest,
        name: 'Traveler Jerkin',
        material: 'wood',
        defense: 3,
        hpBonus: 10,
        stealthBonus: 1,
        warmthBonus: 8,
        quality: 'standard',
      },
      starterLegs,
      starterBoots,
      starterBelt,
    ],
    spells: [starterSpell],
    unlockedMounts: [],
    activeMount: 'none',
    activeMountEntityId: null,
    equippedWeaponId: starterSword.id,
    equippedShieldId: starterShield.id,
    equippedOffhandWeaponId: null,
    equippedSpellId: starterSpell.id,
    equippedArmor: {
      helm: null,
      chest: starterChest.id,
      legs: starterLegs.id,
      boots: starterBoots.id,
      belt: starterBelt.id,
      ring: null,
      ring2: null,
    },
    inventory: [
      makeItem('wood', 12),
      makeItem('stone', 6),
      makeItem('iron_ore', 2),
      makeItem('wood_palisade', 4),
      makeItem('dirt_path', 4),
      makeItem('torch_post', 2),
      makeItem('bread', 2),
      makeItem('berries', 3),
      makeItem('healing_salve', 1),
      makeItem('axe', 1),
      makeItem('pickaxe', 1),
      makeItem('shovel', 1),
      makeItem('hoe', 1),
      makeItem('fishing_rod', 1),
      makeItem('repair_hammer', 1),
      makeItem('wheat_seed', 3),
    ],
    equippedBackpackId: 'satchel',
    ownedBackpacks: ['satchel'],
    hotbar: [
      { kind: 'weapon', refId: starterSword.id },
      { kind: 'weapon', refId: starterKnuckles.id },
      { kind: 'spell', refId: starterSpell.id },
      { kind: 'item', itemId: 'axe' },
      { kind: 'item', itemId: 'pickaxe' },
      { kind: 'item', itemId: 'shovel' },
      { kind: 'item', itemId: 'wood_palisade' },
      { kind: 'item', itemId: 'bread' },
      null,
    ],
    bestiary: {},
    knownBlueprints: [],
    gold: 1800,
    currencyVersion: 2,
    soulShards: 1,
    guildPoints: 10,
    factions,
    allegianceFaction: null,
    createdAt: Date.now(),
  };
}

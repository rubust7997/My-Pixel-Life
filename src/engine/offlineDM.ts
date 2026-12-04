import { BackpackId, CharacterSave, DMDialogueResponse, FactionId, Quest, WorldNPC } from '../types/game';
import { BACKPACK_DEFS, CRAFTING_RECIPES, CraftingRecipe, DISCOVERABLE_RECIPE_HINTS, isRecipeDiscovered } from './catalog';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function chance(p: number): boolean {
  return Math.random() < p;
}

function clampInt(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export interface DialogueContext {
  npcName: string;
  npcRole: string;
  npcPersona: string;
  occupation?: WorldNPC['occupation'];
  faction: string;
  factionName: string;
  factionStanding: string;
  factionRep: number;
  canTrade: boolean;
  canRecruit: boolean;
  playerName: string;
  playerLevel: number;
  playerMessage: string;
  worldContext: {
    day: number;
    phase: string;
    weather: string;
    biome: string;
    structures: number;
    colonists: number;
    kills: number;
  };
}

const KILL_TARGETS = ['corpse', 'bone_archer', 'fog_stalker', 'blight_hound', 'crypt_knight', 'necromancer'];
const KILL_LABELS: Record<string, string> = {
  corpse: 'Shambling Corpses',
  bone_archer: 'Bone Archers',
  fog_stalker: 'Fog Stalkers',
  blight_hound: 'Blight Hounds',
  crypt_knight: 'Crypt Knights',
  necromancer: 'Necromancers',
};
const GATHER_TARGETS: Record<string, string> = {
  wood: 'Timber Logs',
  stone: 'Granite Blocks',
  copper_ore: 'Raw Copper Ore',
  iron_ore: 'Raw Iron Ore',
  coal_ore: 'Black Coal Seams',
  silver_ore: 'Raw Silver Ore',
  runestone: 'Runestone Shards',
  river_clay: 'Riverbank Clay',
  berries: 'Wild Berries',
  sunleaf_herb: 'Sunleaf Herbs',
  shadow_herb: 'Night-Moss Herbs',
  mire_cap: 'Mire Cap Mushrooms',
  glowcap_mushroom: 'Glowcap Shrooms',
  flax_fiber: 'Flax Fibers',
  winter_cabbage: 'Winter Cabbages',
  garlic_bulb: 'Garlic Bulbs',
  crimson_poppy: 'Crimson Poppies',
  mandrake_root: 'Mandrake Roots',
  bone_shard: 'Bleached Bone Shards',
};
const BUILD_TARGETS: Record<string, string> = {
  wood_wall: 'Wooden Plank walls',
  wood_palisade: 'Wooden Palisades',
  stone_wall: 'Bastion Stone walls',
  torch_post: 'Brazier Torches',
  watchtower: 'Watchtowers',
  cobble_path: 'Cobblestone paths',
  wood_bridge: 'Timber Bridges',
};

export interface ProfessionTradeItem {
  id: string;
  label: string;
  baseCost: number;
  defaultCount: number;
  maxCount: number;
  kind?: 'item' | 'backpack';
  backpackId?: BackpackId;
  summary?: string;
}

export function getProfessionTradeCatalog(npc: {
  occupation?: WorldNPC['occupation'];
  faction?: string;
  roleTitle?: string;
  canTrade?: boolean;
}): ProfessionTradeItem[] {
  if (npc.faction === 'patron') return [];
  const occ = npc.occupation;
  const role = (npc.roleTitle ?? '').toLowerCase();

  if (role.includes('emissary') || role.includes('coven') || role.includes('necromancer')) {
    return [
      { id: 'bone_shard', label: 'Bleached Bone Shard', baseCost: 350, defaultCount: 3, maxCount: 6, summary: 'Necromantic focus shard' },
      { id: 'shadow_herb', label: 'Night-Moss Herb', baseCost: 600, defaultCount: 2, maxCount: 5, summary: 'Dark alchemy reagent' },
      { id: 'arcane_powder', label: 'Arcane Powder', baseCost: 1500, defaultCount: 2, maxCount: 4, summary: 'Spell reagent' },
      { id: 'glowcap_mushroom', label: 'Glowcap Shroom', baseCost: 1200, defaultCount: 2, maxCount: 4, summary: 'Luminous mana fungus' },
      { id: 'runestone', label: 'Runestone Shard', baseCost: 2600, defaultCount: 1, maxCount: 3, summary: 'Runic ward stone' },
      { id: 'mana_vial', label: 'Aether Vial', baseCost: 2800, defaultCount: 1, maxCount: 3, summary: 'Restores +55 Mana' },
      { id: 'glowcap_elixir', label: 'Glowcap Elixir', baseCost: 3200, defaultCount: 1, maxCount: 2, summary: 'Restores +75 Mana & +25 HP' },
    ];
  }

  if (occ === 'fisherman' || role.includes('fisherman') || role.includes('fisher')) {
    return [
      { id: 'raw_fish', label: 'Fresh Mire Trout', baseCost: 500, defaultCount: 2, maxCount: 6, summary: 'Fresh-caught local fish' },
      { id: 'raw_pike', label: 'River Pike', baseCost: 700, defaultCount: 1, maxCount: 4, summary: 'Fresh-caught river fish' },
      { id: 'raw_perch', label: 'Silver Perch', baseCost: 600, defaultCount: 1, maxCount: 4, summary: 'Fresh-caught freshwater fish' },
      { id: 'raw_carp', label: 'Marsh Carp', baseCost: 600, defaultCount: 1, maxCount: 4, summary: 'Fresh-caught marsh fish' },
      { id: 'fishing_bait', label: 'Worm Bait', baseCost: 200, defaultCount: 3, maxCount: 8, summary: 'Widens the fishing strike zone' },
      { id: 'fishing_rod', label: 'Ashwood Rod', baseCost: 1200, defaultCount: 1, maxCount: 2, summary: 'A practical rod for catching fish' },
    ];
  }

  if (occ === 'blacksmith' || role.includes('blacksmith') || role.includes('smith')) {
    return [
      { id: 'copper_ore', label: 'Raw Copper Ore', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Early bronze/copper ore' },
      { id: 'iron_ore', label: 'Raw Iron Ore', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Smelting ore' },
      { id: 'coal_ore', label: 'Black Coal Seam', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'High-heat smelter fuel' },
      { id: 'iron_ingot', label: 'Iron Ingot', baseCost: 1600, defaultCount: 2, maxCount: 4, summary: 'Forged iron bar' },
      { id: 'iron_hardware', label: 'Nails & Iron Hinges', baseCost: 1500, defaultCount: 2, maxCount: 5, summary: 'Structural doors, chests & gates' },
      { id: 'silver_ingot', label: 'Silver Ingot', baseCost: 3200, defaultCount: 1, maxCount: 2, summary: 'Warded silver alloy' },
      { id: 'runesteel_ingot', label: 'Runesteel Ingot', baseCost: 4800, defaultCount: 1, maxCount: 2, summary: 'Blueprint + Rep alloy' },
      { id: 'fired_brick', label: 'Kiln-Fired Brick', baseCost: 900, defaultCount: 4, maxCount: 8, summary: 'Brick wall masonry' },
      { id: 'lime_mortar', label: 'Lime Mortar', baseCost: 1000, defaultCount: 3, maxCount: 6, summary: 'Mason mortar for walls & arches' },
      { id: 'charcoal', label: 'Kiln Charcoal', baseCost: 800, defaultCount: 4, maxCount: 8, summary: 'Hot forge & kiln fuel' },
      { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 275, defaultCount: 8, maxCount: 12, summary: 'Bow ammunition' },
      { id: 'bolt_bundle', label: 'Steel Bolts', baseCost: 400, defaultCount: 6, maxCount: 10, summary: 'Crossbow bolts' },
      { id: 'pickaxe', label: 'Iron Pickaxe', baseCost: 2000, defaultCount: 1, maxCount: 1, summary: 'Ore mining tool' },
      { id: 'axe', label: "Woodcutter's Axe", baseCost: 1600, defaultCount: 1, maxCount: 1, summary: 'Logging tool' },
      { id: 'sickle', label: 'Steel Harvest Sickle', baseCost: 2200, defaultCount: 1, maxCount: 1, summary: 'Reaps ripe crops & wild herbs' },
      { id: 'repair_hammer', label: 'Mason Hammer', baseCost: 1800, defaultCount: 1, maxCount: 1, summary: 'Repairs walls' },
      { id: 'repair_kit', label: 'Field Repair Kit', baseCost: 2600, defaultCount: 1, maxCount: 2, summary: 'Restores gear & structures in the field' },
      { id: 'iron_lantern', label: 'Wrought Iron Lantern', baseCost: 2400, defaultCount: 1, maxCount: 2, summary: 'Stormproof brass & iron light' },
      { id: 'smithing_codex', label: 'Guild Smithing Codex', baseCost: 4400, defaultCount: 1, maxCount: 1, summary: 'Teaches Iron Hardware, Lanterns & Traps' },
    ];
  }

  if (occ === 'tavernkeeper' || occ === 'baker' || role.includes('tavern') || role.includes('innkeeper') || role.includes('baker')) {
    return [
      { id: 'tavern_ale', label: 'Flagon of Tavern Ale', baseCost: 2000, defaultCount: 1, maxCount: 4, summary: 'Hearth ale brewed with hops' },
      { id: 'table_ale', label: 'Small Table Ale', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Light daily tavern brew' },
      { id: 'honey_mead', label: 'Golden Honey Mead', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Warming apiary mead' },
      { id: 'berry_cider', label: 'Orchard Berry Cider', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: 'Crisp fermented berry cider' },
      { id: 'barley_loaf', label: 'Crusty Barley Loaf', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Dense medieval hearth loaf' },
      { id: 'honey_cake', label: 'Glazed Honey Cake', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: 'Sweet festival pastry' },
      { id: 'spiced_sausage', label: 'Spiced Tavern Sausage', baseCost: 2200, defaultCount: 1, maxCount: 4, summary: 'Garlic-seasoned cured links' },
      { id: 'grain_pottage', label: 'Hearth Grain Pottage', baseCost: 1500, defaultCount: 1, maxCount: 4, summary: 'Steaming thick barley & veg stew' },
      { id: 'mutton_stew', label: 'Spiced Mutton Stew', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: 'Hearty tavern bowl' },
      { id: 'meat_pie', label: 'Savory Meat Pie', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Golden pastry supper' },
      { id: 'cookbook_bakery', label: 'Hearth & Oven Cookbook', baseCost: 3400, defaultCount: 1, maxCount: 1, summary: 'Teaches Honey Cake, Pastries & Pottage' },
      { id: 'manual_brewing', label: "Cooper's Brewing Manual", baseCost: 3800, defaultCount: 1, maxCount: 1, summary: 'Teaches Tavern Ale, Mead & Cider' },
    ];
  }

  if (occ === 'brewer' || role.includes('brewer') || role.includes('maltster')) {
    return [
      { id: 'barley_malt', label: 'Kilned Barley Malt', baseCost: 1100, defaultCount: 3, maxCount: 6, summary: 'Malted grain for ale vats' },
      { id: 'wild_hops', label: 'Dried Hops Cones', baseCost: 800, defaultCount: 3, maxCount: 6, summary: 'Bittering flower for tavern ale' },
      { id: 'ceramic_crock', label: 'Glazed Ceramic Crock', baseCost: 1000, defaultCount: 2, maxCount: 5, summary: 'Fermenting vessel for brews & salves' },
      { id: 'table_ale', label: 'Small Table Ale', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Daily fermented malt ale' },
      { id: 'tavern_ale', label: 'Flagon of Tavern Ale', baseCost: 2000, defaultCount: 1, maxCount: 4, summary: 'Hop-spiced ale (+45 Stamina)' },
      { id: 'honey_mead', label: 'Golden Honey Mead', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Sweet fermented honey wine' },
      { id: 'spiced_mead', label: 'Spiced Metheglin Mead', baseCost: 3000, defaultCount: 1, maxCount: 2, summary: 'Restores +40 HP, +55 Stamina & +45 Warmth' },
      { id: 'berry_cider', label: 'Orchard Berry Cider', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: 'Pressed woodland berry cider' },
      { id: 'brewing_vat', label: 'Oak Brewing Vat', baseCost: 2800, defaultCount: 1, maxCount: 1, summary: 'Ferments malt, hops & honey at home' },
      { id: 'barley_seed', label: 'Barley Seeds', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Plant barley for malting & bread' },
      { id: 'hops_seed', label: 'Hops Bine Cuttings', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Grow trellised hops for ale' },
      { id: 'manual_brewing', label: "Cooper's Brewing Manual", baseCost: 3800, defaultCount: 1, maxCount: 1, summary: 'Teaches Tavern Ale, Mead & Cider' },
    ];
  }

  if (occ === 'beekeeper' || role.includes('beekeeper') || role.includes('apiarist')) {
    return [
      { id: 'honeycomb', label: 'Fresh Honeycomb', baseCost: 1100, defaultCount: 2, maxCount: 6, summary: 'Press for honey & beeswax' },
      { id: 'honey_jar', label: 'Sealed Honey Jar', baseCost: 1800, defaultCount: 2, maxCount: 5, summary: 'For mead, honey cake & salves' },
      { id: 'beeswax', label: 'Rendered Beeswax', baseCost: 1200, defaultCount: 2, maxCount: 6, summary: 'For candles, poultices & balm' },
      { id: 'beeswax_candle', label: 'Dipped Beeswax Candle', baseCost: 1600, defaultCount: 2, maxCount: 5, summary: 'Clean-burning lantern fuel' },
      { id: 'honey_mead', label: 'Golden Honey Mead', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Aged apiary mead' },
      { id: 'chamomile_herb', label: 'Dried Chamomile', baseCost: 800, defaultCount: 2, maxCount: 6, summary: 'For calming teas & bees' },
      { id: 'lavender_herb', label: 'Fragrant Lavender', baseCost: 1000, defaultCount: 2, maxCount: 5, summary: 'For perfume & linens' },
      { id: 'chamomile_seed', label: 'Chamomile Seeds', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Plant nectar-rich chamomile' },
      { id: 'apiary', label: 'Woven Straw Apiary Skep', baseCost: 2400, defaultCount: 1, maxCount: 1, summary: 'Produces honeycomb in Spring–Autumn' },
    ];
  }

  if (occ === 'doctor' || role.includes('doctor') || role.includes('chirurgeon') || role.includes('apothecary') || role.includes('physician')) {
    return [
      { id: 'chirurgeon_poultice', label: 'Chirurgeon Poultice', baseCost: 3000, defaultCount: 1, maxCount: 3, summary: 'Restores +90 HP & +12 Warmth' },
      { id: 'healing_salve', label: 'Sunroot Salve', baseCost: 2200, defaultCount: 1, maxCount: 4, summary: 'Restores +60 HP' },
      { id: 'linen_bandage', label: 'Woven Linen Bandage', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Restores +42 HP cleanly' },
      { id: 'chamomile_tea', label: 'Steaming Chamomile Tea', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: 'Restores +30 HP, +35 Stamina & +30 Warmth' },
      { id: 'willow_draught', label: 'Willow-Bark Draught', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: 'Pain & fever tonic (+65 HP & +25 Stamina)' },
      { id: 'yarrow_poultice', label: 'Yarrow Field Poultice', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Traditional wound wrap (+75 HP)' },
      { id: 'antidote_tonic', label: 'Sunleaf Tonic', baseCost: 2600, defaultCount: 1, maxCount: 3, summary: 'Restores +78 HP & +20 Stamina' },
      { id: 'warmth_balm', label: 'Tallow Warmth Balm', baseCost: 1400, defaultCount: 1, maxCount: 4, summary: 'Restores +48 Warmth & sheds wet' },
      { id: 'garlic_broth', label: 'Steaming Garlic Broth', baseCost: 1900, defaultCount: 1, maxCount: 3, summary: 'Restores +46 HP, +54 Food, +38 Warmth' },
      { id: 'mandrake_elixir', label: 'Mandrake Phial', baseCost: 3800, defaultCount: 1, maxCount: 2, summary: 'Restores +55 HP & +85 Mana' },
      { id: 'mana_vial', label: 'Aether Vial', baseCost: 2800, defaultCount: 1, maxCount: 3, summary: 'Restores +55 Mana' },
      { id: 'poppy_seed', label: 'Crimson Poppy Seeds', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Grow scarlet medicinal poppies' },
      { id: 'garlic_seed', label: 'Garlic Clove Sets', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Grow garlic bulbs for broths' },
      { id: 'chamomile_seed', label: 'Chamomile Seeds', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Grow soothing chamomile blossoms' },
      { id: 'sunroot_seed', label: 'Sunroot Spores', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Grow medicinal sunroot' },
      { id: 'mandrake_seed', label: 'Mandrake Spores', baseCost: 1200, defaultCount: 2, maxCount: 4, summary: 'Grow rare arcane mandrake' },
      { id: 'apothecary_bench', label: 'Apothecary Herb Bench', baseCost: 2800, defaultCount: 1, maxCount: 1, summary: 'Compounds poultices at home' },
      { id: 'herbal_compendium', label: 'Monastery Herbal Compendium', baseCost: 4000, defaultCount: 1, maxCount: 1, summary: 'Teaches Salves, Draughts & Poultices' },
    ];
  }

  if (occ === 'butcher' || role.includes('butcher') || role.includes('abattoir')) {
    return [
      { id: 'raw_venison', label: 'Raw Venison Loin', baseCost: 800, defaultCount: 2, maxCount: 5, summary: 'Lean woodland venison cut' },
      { id: 'raw_boar', label: 'Raw Boar Cut', baseCost: 750, defaultCount: 2, maxCount: 5, summary: 'Savory wild boar shoulder & loin' },
      { id: 'raw_pork', label: 'Raw Pork Cut', baseCost: 700, defaultCount: 2, maxCount: 6, summary: 'Marbled village hog flank & chop' },
      { id: 'raw_beef', label: 'Prime Raw Beef', baseCost: 1000, defaultCount: 2, maxCount: 5, summary: 'Rich cattle cut for steaks' },
      { id: 'raw_mutton', label: 'Raw Mutton Chops', baseCost: 800, defaultCount: 2, maxCount: 5, summary: 'Sheep & ibex stew chops' },
      { id: 'raw_poultry', label: 'Raw Dressed Poultry', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Dressed hare & fowl cuts' },
      { id: 'smoked_boar_ham', label: 'Smoked Boar Ham', baseCost: 2250, defaultCount: 1, maxCount: 3, summary: '16-day hickory smoked wild boar ham' },
      { id: 'smoked_pork_ham', label: 'Oak-Smoked Pork Bacon', baseCost: 2100, defaultCount: 1, maxCount: 3, summary: '16-day oak smoked farmstead bacon' },
      { id: 'seared_steak', label: 'Bastion Seared Steak', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: '+62 HP & +78 Food meal' },
      { id: 'roast_venison', label: 'Herb-Seared Venison', baseCost: 1900, defaultCount: 1, maxCount: 3, summary: '+54 HP & +68 Food meal' },
      { id: 'mutton_stew', label: 'Spiced Mutton Stew', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: '+56 HP, +70 Food & +42 Warmth' },
      { id: 'herb_roast_fowl', label: 'Sunleaf Roast Fowl', baseCost: 1500, defaultCount: 1, maxCount: 4, summary: 'Light herb-roasted bird' },
      { id: 'salted_rations', label: 'Brine-Cured Rations', baseCost: 1800, defaultCount: 1, maxCount: 4, summary: '30-day preserved barrel meat' },
      { id: 'animal_fat', label: 'Tallow Fat', baseCost: 450, defaultCount: 3, maxCount: 6, summary: 'Rendered tallow for balm & torches' },
      { id: 'raw_hide', label: 'Raw Animal Hide', baseCost: 600, defaultCount: 2, maxCount: 5, summary: 'Fresh hide from dressed game' },
      { id: 'butcher_block', label: 'Oak Butcher Block', baseCost: 2200, defaultCount: 1, maxCount: 1, summary: 'Dresses hunted carcasses into cuts' },
      { id: 'smoke_rack', label: 'Timber Smoke Rack', baseCost: 1600, defaultCount: 1, maxCount: 1, summary: 'Smokes boar, pork & meat into rations' },
      { id: 'salting_barrel', label: 'Brine Preservation Barrel', baseCost: 1800, defaultCount: 1, maxCount: 1, summary: 'Salts meats & pickles greens' },
    ];
  }

  if (occ === 'hunter' || role.includes('hunter') || role.includes('tracker') || role.includes('trapper')) {
    return [
      { id: 'deer_carcass', label: 'Stag Carcass', baseCost: 1800, defaultCount: 1, maxCount: 3, summary: 'Carve for Venison, Pelt & Antlers' },
      { id: 'boar_carcass', label: 'Wild Boar Carcass', baseCost: 2050, defaultCount: 1, maxCount: 3, summary: 'Carve for Wild Boar, Hide & Tusks' },
      { id: 'hare_carcass', label: 'Meadow Hare Carcass', baseCost: 900, defaultCount: 2, maxCount: 4, summary: 'Carve for Poultry & Soft Hide' },
      { id: 'wolf_pelt', label: 'Thick Fur Pelt', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Warm fur for coats & leather' },
      { id: 'raw_hide', label: 'Raw Animal Hide', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Uncured frontier hide' },
      { id: 'antler_horn', label: 'Stag Antler', baseCost: 1100, defaultCount: 1, maxCount: 3, summary: 'Alchemical & carving horn' },
      { id: 'fang_trophy', label: 'Predator Fang', baseCost: 1200, defaultCount: 2, maxCount: 4, summary: 'Tips heavy barbed arrows' },
      { id: 'feathers', label: 'Pluck Feathers', baseCost: 250, defaultCount: 4, maxCount: 8, summary: 'Fletching plumes for arrows' },
      { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 275, defaultCount: 8, maxCount: 12, summary: 'Hunting bow ammunition' },
      { id: 'hunting_trap', label: 'Iron Jaw Snare Trap', baseCost: 2400, defaultCount: 1, maxCount: 2, summary: 'Deployable snare for wild hares & fowl' },
      { id: 'roast_venison', label: 'Herb-Seared Venison', baseCost: 1900, defaultCount: 1, maxCount: 3, summary: 'Campfire hunter rations' },
      { id: 'cured_jerky', label: 'Smoked Trail Jerky', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: '24-day smoked trail rations' },
      { id: 'warmth_balm', label: 'Tallow Warmth Balm', baseCost: 1400, defaultCount: 1, maxCount: 3, summary: 'Guards against frost & sleet' },
      { id: 'campfire', label: 'Campfire Kit', baseCost: 1000, defaultCount: 1, maxCount: 2, summary: 'Stone-ringed fire for cooking & warmth' },
    ];
  }

  if (occ === 'farmer' || role.includes('farmer') || role.includes('field tender')) {
    return [
      { id: 'wheat_seed', label: 'Wheat Seeds', baseCost: 400, defaultCount: 4, maxCount: 8, summary: 'Tilled soil crop' },
      { id: 'barley_seed', label: 'Barley Seeds', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Hardy malting & loaf grain' },
      { id: 'hops_seed', label: 'Hops Bine Cuttings', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Trellised brewing hops' },
      { id: 'chamomile_seed', label: 'Chamomile Seeds', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Soothing tea & nectar blossom' },
      { id: 'cabbage_seed', label: 'Winter Cabbage Seeds', baseCost: 400, defaultCount: 4, maxCount: 8, summary: 'Hardy cellar & pickling green' },
      { id: 'garlic_seed', label: 'Garlic Clove Sets', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Spice & apothecary ward bulb' },
      { id: 'poppy_seed', label: 'Crimson Poppy Seeds', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Medical blossom for chirurgeons' },
      { id: 'flax_seed', label: 'Flax Seeds', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Fiber & cloth crop' },
      { id: 'wheat_grain', label: 'Harvested Wheat', baseCost: 275, defaultCount: 4, maxCount: 8, summary: 'Mill into flour' },
      { id: 'barley_grain', label: 'Harvested Barley', baseCost: 300, defaultCount: 4, maxCount: 8, summary: 'Malt for ale or bake into barley loaves' },
      { id: 'winter_cabbage', label: 'Winter Cabbage', baseCost: 500, defaultCount: 2, maxCount: 6, summary: 'Crisp field vegetable' },
      { id: 'garlic_bulb', label: 'Braided Garlic Bulb', baseCost: 500, defaultCount: 2, maxCount: 6, summary: 'Broth & pickling bulb' },
      { id: 'sunroot_seed', label: 'Sunroot Spores', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Healing crop seed' },
      { id: 'nightshade_seed', label: 'Nightshade Seeds', baseCost: 800, defaultCount: 2, maxCount: 5, summary: 'Alchemy herb seed' },
      { id: 'milk', label: 'Fresh Milk', baseCost: 500, defaultCount: 2, maxCount: 5, summary: 'Drink or age into cheese' },
      { id: 'churned_butter', label: 'Churned Crock Butter', baseCost: 1400, defaultCount: 1, maxCount: 4, summary: 'Salted dairy butter' },
      { id: 'cheese', label: 'Aged Cheese', baseCost: 1400, defaultCount: 1, maxCount: 4, summary: 'Rich farmstead food' },
      { id: 'pickled_greens', label: 'Pickled Cabbage Jar', baseCost: 1500, defaultCount: 1, maxCount: 4, summary: '28-day preserved greens' },
      { id: 'wool', label: 'Raw Fleece', baseCost: 600, defaultCount: 2, maxCount: 6, summary: 'Weave into cloth' },
      { id: 'raw_hide', label: 'Raw Animal Hide', baseCost: 600, defaultCount: 2, maxCount: 5, summary: 'Cure with pine resin' },
      { id: 'feathers', label: 'Pluck Feathers', baseCost: 250, defaultCount: 4, maxCount: 8, summary: 'Fletching plumes' },
      { id: 'egg', label: 'Fresh Egg', baseCost: 350, defaultCount: 3, maxCount: 6, summary: 'Farm provision' },
      { id: 'wood_fence', label: 'Split-Rail Fence', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Livestock pen rail' },
      { id: 'pen_gate', label: 'Paddock Pen Gate', baseCost: 900, defaultCount: 1, maxCount: 2, summary: 'Walkable livestock gate' },
      { id: 'hoe', label: 'Farmer Hoe', baseCost: 1400, defaultCount: 1, maxCount: 1, summary: 'Tills & tends crops' },
      { id: 'sickle', label: 'Steel Harvest Sickle', baseCost: 2200, defaultCount: 1, maxCount: 1, summary: 'Reaps crops & wild herbs with extra seeds' },
      { id: 'shovel', label: 'Iron Spade', baseCost: 1600, defaultCount: 1, maxCount: 1, summary: 'Digs trenches' },
    ];
  }

  if (occ === 'miller' || role.includes('miller')) {
    return [
      { id: 'wheat_grain', label: 'Harvested Wheat', baseCost: 275, defaultCount: 4, maxCount: 8, summary: 'Raw grain' },
      { id: 'barley_grain', label: 'Harvested Barley', baseCost: 300, defaultCount: 4, maxCount: 8, summary: 'Raw barley for loaves & malt' },
      { id: 'fine_flour', label: 'Milled Flour', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Stone-milled grain' },
      { id: 'bread', label: 'Hearth Ration', baseCost: 1300, defaultCount: 2, maxCount: 5, summary: 'Baked hearth loaf' },
      { id: 'barley_loaf', label: 'Crusty Barley Loaf', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Hearty rustic barley bread' },
      { id: 'hardtack', label: 'Baked Ship Hardtack', baseCost: 1200, defaultCount: 2, maxCount: 6, summary: '30-day travel biscuit' },
      { id: 'salted_rations', label: 'Brine-Cured Rations', baseCost: 1800, defaultCount: 1, maxCount: 4, summary: '30-day preserved cask food' },
      { id: 'pickled_greens', label: 'Pickled Cabbage Jar', baseCost: 1500, defaultCount: 1, maxCount: 4, summary: '28-day preserved greens' },
      { id: 'cheese', label: 'Aged Cheese', baseCost: 1400, defaultCount: 1, maxCount: 3, summary: 'Aged dairy wedge' },
      { id: 'grain_sacks', label: 'Stacked Grain Sacks', baseCost: 1200, defaultCount: 1, maxCount: 2, summary: 'Granary storage decor' },
      { id: 'salting_barrel', label: 'Brine Preservation Barrel', baseCost: 1800, defaultCount: 1, maxCount: 1, summary: 'Preserves meat, fish & cabbage' },
      { id: 'wheat_seed', label: 'Wheat Seeds', baseCost: 400, defaultCount: 4, maxCount: 8, summary: 'Planting seed' },
      { id: 'flax_fiber', label: 'Flax Fiber', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Spin into cloth' },
      { id: 'cookbook_bakery', label: 'Hearth & Oven Cookbook', baseCost: 3400, defaultCount: 1, maxCount: 1, summary: 'Teaches Honey Cake, Pastries & Pottage' },
    ];
  }

  if (occ === 'carpenter' || role.includes('carpenter') || role.includes('sawyer') || role.includes('joiner')) {
    return [
      { id: 'wood', label: 'Timber Log', baseCost: 250, defaultCount: 6, maxCount: 12, summary: 'Seasoned lumber planks' },
      { id: 'softwood_pine', label: 'Softwood Pine', baseCost: 375, defaultCount: 4, maxCount: 10, summary: 'Structural pine beams' },
      { id: 'wood_wall', label: 'Wooden Plank Wall', baseCost: 700, defaultCount: 4, maxCount: 8, summary: 'Sawn plank wall for buildings' },
      { id: 'wood_palisade', label: 'Wooden Palisade', baseCost: 800, defaultCount: 4, maxCount: 8, summary: 'Sharpened upright fortification logs' },
      { id: 'wood_roof', label: 'Shingle Roof Tile', baseCost: 800, defaultCount: 4, maxCount: 8, summary: 'Encloses timber roofs' },
      { id: 'wood_fence', label: 'Split-Rail Fence', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Livestock & garden fence' },
      { id: 'wood_bridge', label: 'Timber Bridge', baseCost: 1000, defaultCount: 2, maxCount: 4, summary: 'Stream crossing planks' },
      { id: 'wood_table', label: 'Oak Dining Table', baseCost: 1400, defaultCount: 1, maxCount: 2, summary: 'Cottage furniture' },
      { id: 'oak_stool', label: 'Turned Oak Stool', baseCost: 900, defaultCount: 1, maxCount: 4, summary: 'Tavern & hearth stool' },
      { id: 'oak_bench', label: 'Carved Oak Bench', baseCost: 1000, defaultCount: 1, maxCount: 3, summary: 'Hall & tavern seating' },
      { id: 'cupboard', label: 'Joiner Pantry Cupboard', baseCost: 2200, defaultCount: 1, maxCount: 2, summary: 'Cottage larder cupboard' },
      { id: 'bookshelf', label: 'Archive Bookshelf', baseCost: 2000, defaultCount: 1, maxCount: 2, summary: 'Oak study shelving' },
      { id: 'carpenter_bench', label: 'Joiner Sawhorse Bench', baseCost: 2200, defaultCount: 1, maxCount: 1, summary: 'Woodworker workshop bench' },
      { id: 'mason_bench', label: 'Stonemason Banker Bench', baseCost: 2600, defaultCount: 1, maxCount: 1, summary: 'Shapes cut stone, mortar & clay roof tiles' },
      { id: 'market_stall', label: 'Guild Market Stall', baseCost: 2600, defaultCount: 1, maxCount: 1, summary: 'Canopied merchant stall' },
      { id: 'repair_hammer', label: 'Mason Hammer', baseCost: 1800, defaultCount: 1, maxCount: 1, summary: 'Repairs damaged buildings' },
    ];
  }

  if (occ === 'tanner' || role.includes('tanner') || role.includes('weaver') || role.includes('clothier')) {
    return [
      { id: 'raw_hide', label: 'Raw Animal Hide', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Uncured hide' },
      { id: 'pine_resin', label: 'Pine Resin', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Tanning pitch' },
      { id: 'cured_leather', label: 'Cured Leather', baseCost: 1600, defaultCount: 2, maxCount: 5, summary: 'Armor & saddle leather' },
      { id: 'wool', label: 'Raw Fleece', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Spun into cloth' },
      { id: 'flax_fiber', label: 'Flax Fiber', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Linen weave fiber' },
      { id: 'woven_cloth', label: 'Woven Cloth', baseCost: 1600, defaultCount: 2, maxCount: 5, summary: 'Tailored fabric bolt' },
      { id: 'linen_bandage', label: 'Woven Linen Bandage', baseCost: 1400, defaultCount: 2, maxCount: 5, summary: 'Restores +42 HP cleanly' },
      { id: 'loom_bench', label: "Weaver's Loom Bench", baseCost: 2400, defaultCount: 1, maxCount: 1, summary: 'Spins cloth, bandages & gambesons' },
      { id: 'warmth_balm', label: 'Hearth Tallow Balm', baseCost: 1500, defaultCount: 2, maxCount: 4, summary: 'Restores +45 Warmth' },
      {
        id: 'leather_pack',
        label: BACKPACK_DEFS.leather_pack.name,
        baseCost: BACKPACK_DEFS.leather_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'leather_pack',
        summary: `${BACKPACK_DEFS.leather_pack.cols}x${BACKPACK_DEFS.leather_pack.rows} grid · +${BACKPACK_DEFS.leather_pack.carryBonus} lbs`,
      },
    ];
  }

  if (occ === 'scholar' || role.includes('scholar') || role.includes('hermit') || role.includes('archivist')) {
    return [
      { id: 'runestone', label: 'Runestone Shard', baseCost: 2600, defaultCount: 1, maxCount: 3, summary: 'Arcane catalyst' },
      { id: 'raw_gem', label: 'Uncut Gem', baseCost: 3800, defaultCount: 1, maxCount: 2, summary: 'Rare crystalline focus' },
      { id: 'arcane_powder', label: 'Arcane Powder', baseCost: 1500, defaultCount: 2, maxCount: 4, summary: 'Spell reagent' },
      { id: 'shadow_herb', label: 'Night-Moss Herb', baseCost: 600, defaultCount: 2, maxCount: 5, summary: 'Alchemical herb' },
      { id: 'mire_cap', label: 'Mire Cap Mushroom', baseCost: 600, defaultCount: 2, maxCount: 5, summary: 'Antidote & stew cap' },
      { id: 'glowcap_mushroom', label: 'Glowcap Shroom', baseCost: 1200, defaultCount: 2, maxCount: 4, summary: 'Luminous mana fungus' },
      { id: 'glowcap_elixir', label: 'Glowcap Elixir', baseCost: 3200, defaultCount: 1, maxCount: 2, summary: 'Restores +75 Mana & +25 HP' },
      { id: 'mana_vial', label: 'Aether Vial', baseCost: 2800, defaultCount: 1, maxCount: 3, summary: 'Restores +55 Mana' },
    ];
  }

  if (occ === 'elder' || role.includes('elder') || role.includes('commander')) {
    return [
      { id: 'stronghold_banner', label: 'Stronghold Banner', baseCost: 3400, defaultCount: 1, maxCount: 1, summary: 'Claims stronghold zone' },
      { id: 'deed_sign', label: 'Property Deed Sign', baseCost: 1800, defaultCount: 1, maxCount: 2, summary: 'Sell/rent built homes' },
      { id: 'stone_wall', label: 'Bastion Stone Wall', baseCost: 1200, defaultCount: 4, maxCount: 8, summary: 'Heavy fortification' },
      { id: 'brick_wall', label: 'Fired Brick Wall', baseCost: 1400, defaultCount: 4, maxCount: 8, summary: 'Kiln masonry wall' },
      { id: 'stone_roof', label: 'Slate Stone Roof', baseCost: 1300, defaultCount: 4, maxCount: 8, summary: 'Blueprint roofing' },
      { id: 'torch_post', label: 'Brazier Torch', baseCost: 800, defaultCount: 3, maxCount: 6, summary: 'Lights night fog' },
      {
        id: 'leather_pack',
        label: BACKPACK_DEFS.leather_pack.name,
        baseCost: BACKPACK_DEFS.leather_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'leather_pack',
        summary: `${BACKPACK_DEFS.leather_pack.cols}x${BACKPACK_DEFS.leather_pack.rows} grid · +${BACKPACK_DEFS.leather_pack.carryBonus} lbs`,
      },
    ];
  }

  if (occ === 'merchant' || npc.faction === 'merchant' || role.includes('quartermaster') || role.includes('merchant')) {
    return [
      {
        id: 'leather_pack',
        label: BACKPACK_DEFS.leather_pack.name,
        baseCost: BACKPACK_DEFS.leather_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'leather_pack',
        summary: `${BACKPACK_DEFS.leather_pack.cols}x${BACKPACK_DEFS.leather_pack.rows} grid · +${BACKPACK_DEFS.leather_pack.carryBonus} lbs`,
      },
      {
        id: 'traveler_rucksack',
        label: BACKPACK_DEFS.traveler_rucksack.name,
        baseCost: BACKPACK_DEFS.traveler_rucksack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'traveler_rucksack',
        summary: `${BACKPACK_DEFS.traveler_rucksack.cols}x${BACKPACK_DEFS.traveler_rucksack.rows} grid · +${BACKPACK_DEFS.traveler_rucksack.carryBonus} lbs`,
      },
      {
        id: 'ironbound_pack',
        label: BACKPACK_DEFS.ironbound_pack.name,
        baseCost: BACKPACK_DEFS.ironbound_pack.costGold,
        defaultCount: 1,
        maxCount: 1,
        kind: 'backpack',
        backpackId: 'ironbound_pack',
        summary: `${BACKPACK_DEFS.ironbound_pack.cols}x${BACKPACK_DEFS.ironbound_pack.rows} grid · +${BACKPACK_DEFS.ironbound_pack.carryBonus} lbs`,
      },
      { id: 'woven_cloth', label: 'Woven Cloth', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: 'Tailored fabric bolt' },
      { id: 'woven_rug', label: 'Tapestry Floor Rug', baseCost: 1800, defaultCount: 1, maxCount: 2, summary: 'Walkable crimson floor rug' },
      { id: 'candelabra', label: 'Brass Candelabra', baseCost: 1500, defaultCount: 1, maxCount: 2, summary: 'Warm interior lighting' },
      { id: 'cured_leather', label: 'Cured Leather', baseCost: 1600, defaultCount: 1, maxCount: 4, summary: 'Treated saddle leather' },
      { id: 'bed', label: 'Oak Canopy Bed', baseCost: 2600, defaultCount: 1, maxCount: 2, summary: 'Owned sleep bed' },
      { id: 'wood_table', label: 'Oak Dining Table', baseCost: 1400, defaultCount: 1, maxCount: 2, summary: 'Home furnishing' },
      { id: 'market_stall', label: 'Guild Market Stall', baseCost: 2600, defaultCount: 1, maxCount: 1, summary: 'Trade booth for town squares' },
      { id: 'salting_barrel', label: 'Brine Preservation Barrel', baseCost: 1800, defaultCount: 1, maxCount: 2, summary: 'Salts meat/fish & pickles greens' },
      { id: 'wood_roof', label: 'Shingle Roof Tile', baseCost: 800, defaultCount: 4, maxCount: 8, summary: 'Encloses wood homes' },
      { id: 'healing_salve', label: 'Sunroot Salve', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: 'Restores +60 HP' },
      { id: 'antidote_tonic', label: 'Sunleaf Tonic', baseCost: 2600, defaultCount: 1, maxCount: 3, summary: 'Restores +78 HP' },
      { id: 'salted_rations', label: 'Brine-Cured Rations', baseCost: 1800, defaultCount: 1, maxCount: 4, summary: '30-day preserved trail food' },
      { id: 'smoked_boar_ham', label: 'Smoked Boar Ham', baseCost: 2200, defaultCount: 1, maxCount: 3, summary: '16-day hickory smoked ham' },
      { id: 'seared_steak', label: 'Bastion Seared Steak', baseCost: 2400, defaultCount: 1, maxCount: 3, summary: 'Prime seared hearth steak' },
      { id: 'bread', label: 'Hearth Rations', baseCost: 1300, defaultCount: 2, maxCount: 4, summary: 'Travel food' },
      { id: 'roast_meat', label: 'Roast Haunch', baseCost: 1500, defaultCount: 1, maxCount: 3, summary: 'Hearty meal' },
      { id: 'torch_post', label: 'Brazier Torch', baseCost: 800, defaultCount: 2, maxCount: 5, summary: 'Night illumination' },
      { id: 'arrow_bundle', label: 'Iron Arrows', baseCost: 275, defaultCount: 6, maxCount: 10, summary: 'Bow ammo' },
    ];
  }

  if (occ === 'stablemaster' || npc.faction === 'stablemaster') {
    return [
      { id: 'wood_bridge', label: 'Timber Bridge', baseCost: 1000, defaultCount: 2, maxCount: 4, summary: 'Stream crossing' },
      { id: 'cobble_path', label: 'Cobble Road', baseCost: 600, defaultCount: 4, maxCount: 8, summary: '+20% travel speed' },
      { id: 'wood_fence', label: 'Split-Rail Fence', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Paddock fencing' },
      { id: 'cured_leather', label: 'Cured Leather', baseCost: 1600, defaultCount: 1, maxCount: 3, summary: 'Tack & bridle leather' },
      { id: 'roast_meat', label: 'Roast Haunch', baseCost: 1500, defaultCount: 1, maxCount: 3, summary: 'Rider provisions' },
    ];
  }

  if (occ === 'lumberjack' || role.includes('lumber') || role.includes('woodcutter') || role.includes('logger')) {
    return [
      { id: 'wood', label: 'Timber Log', baseCost: 250, defaultCount: 6, maxCount: 14, summary: 'Seasoned lumber planks' },
      { id: 'softwood_pine', label: 'Softwood Pine', baseCost: 375, defaultCount: 4, maxCount: 10, summary: 'Split-rail & arrow wood' },
      { id: 'ironwood_log', label: 'Ironwood Log', baseCost: 900, defaultCount: 2, maxCount: 5, summary: 'Dense hardwood timber' },
      { id: 'pine_resin', label: 'Pine Resin', baseCost: 600, defaultCount: 3, maxCount: 6, summary: 'Torch pitch & leather cure' },
      { id: 'reeds', label: 'Marsh Reeds', baseCost: 250, defaultCount: 4, maxCount: 8, summary: 'Thatch & cordage' },
      { id: 'wood_fence', label: 'Split-Rail Fence', baseCost: 500, defaultCount: 4, maxCount: 8, summary: 'Paddock fencing' },
      { id: 'wood_bridge', label: 'Timber Bridge', baseCost: 1000, defaultCount: 2, maxCount: 4, summary: 'Stream crossing' },
      { id: 'profession_sign', label: 'Workshop Sign', baseCost: 1200, defaultCount: 1, maxCount: 2, summary: 'Labels shops & camps' },
      { id: 'axe', label: "Woodcutter's Axe", baseCost: 1600, defaultCount: 1, maxCount: 1, summary: 'Fells timber & ironwood' },
    ];
  }

  if (occ === 'miner' || role.includes('miner') || role.includes('quarry') || role.includes('prospector')) {
    return [
      { id: 'stone', label: 'Granite Block', baseCost: 300, defaultCount: 6, maxCount: 14, summary: 'Quarried masonry stone' },
      { id: 'slate_stone', label: 'Split Slate Slab', baseCost: 600, defaultCount: 4, maxCount: 8, summary: 'Roofing slate & flagstones' },
      { id: 'river_clay', label: 'Riverbank Clay', baseCost: 400, defaultCount: 4, maxCount: 10, summary: 'Kiln clay for bricks' },
      { id: 'coal_ore', label: 'Black Coal Seam', baseCost: 600, defaultCount: 4, maxCount: 8, summary: 'Smelter & kiln fuel' },
      { id: 'copper_ore', label: 'Raw Copper Ore', baseCost: 500, defaultCount: 3, maxCount: 6, summary: 'Early bronze ore' },
      { id: 'iron_ore', label: 'Raw Iron Ore', baseCost: 700, defaultCount: 3, maxCount: 6, summary: 'Crag iron seam' },
      { id: 'silver_ore', label: 'Raw Silver Ore', baseCost: 1800, defaultCount: 1, maxCount: 3, summary: 'Deep vein silver' },
      { id: 'runestone', label: 'Runestone Shard', baseCost: 2400, defaultCount: 1, maxCount: 2, summary: 'Arcane quarry crystal' },
      { id: 'stone_wall', label: 'Bastion Stone Wall', baseCost: 1200, defaultCount: 3, maxCount: 6, summary: 'Quarried stone barricade' },
      { id: 'torch_post', label: 'Brazier Torch', baseCost: 800, defaultCount: 2, maxCount: 5, summary: 'Mine shaft light' },
      { id: 'smelter', label: 'Ore Smelter', baseCost: 2800, defaultCount: 1, maxCount: 1, summary: 'Smelts ore & clay' },
      { id: 'pickaxe', label: 'Iron Pickaxe', baseCost: 2000, defaultCount: 1, maxCount: 1, summary: 'Quarry mining pick' },
    ];
  }

  return [];
}

const MOODS = [
  'Weary', 'Watchful', 'Guarded', 'Hopeful', 'Bitter', 'Resolved',
  'Grave', 'Wary', 'Grim', 'Stern', 'Relieved', 'Anxious',
];

function standingTier(rep: number): 'hostile' | 'neutral' | 'friendly' | 'honored' | 'exalted' {
  if (rep < 0) return 'hostile';
  if (rep >= 150) return 'exalted';
  if (rep >= 80) return 'honored';
  if (rep >= 30) return 'friendly';
  return 'neutral';
}

const OPENERS: Record<string, string[]> = {
  hostile: [
    'Your kind is not welcome here,',
    'I have nothing to say to the likes of you,',
    'Cross not my threshold again,',
    'Keep your coin and your lies,',
  ],
  neutral: [
    'Hm. You wear the look of one who has seen things,',
    'Step closer to the fire,',
    'The fog parts for you, it seems,',
    'A traveler of the Ember God, are you?',
    'Speak plainly,',
  ],
  friendly: [
    'Good to see a friendly face,',
    'The Hearth burns brighter with you near,',
    'Ah, a true friend of the order,',
    'Your deeds carry weight here,',
  ],
  honored: [
    'You honor us with your presence,',
    'The bards already sing of you,',
    'We are in your debt, as always,',
    'Stand proud, champion — you have earned it,',
  ],
  exalted: [
    'Legend walks among us! Welcome,',
    'By the Ember, it is an honor to address you,',
    'Your name is etched in the very walls of this place,',
  ],
};

const QUEST_LEADS: string[] = [
  'There is something that needs doing, if you have the stomach for it.',
  'I would ask a boon of you — dangerous work, but the coin is fair.',
  'A matter has been pressing on my mind. Will you aid us?',
  'The roads grow darker by the hour. I have a task that suits your blade.',
  'If you seek purpose, I can provide it — for the right price.',
];

const TRADE_LEADS: string[] = [
  'I have supplies to spare, if your purse is heavy enough.',
  'Goods for sale — fair prices, no haggling.',
  'Take a look at my stores. Everything has a cost.',
];

const RECRUIT_LEADS: string[] = [
  'If your stronghold needs hands, I could be persuaded to join.',
  'I have skills that would serve a bastion well. Ask, and I will come.',
  'A place by a warm hearth... I would not refuse such an offer.',
];

const REFUSE_TRADE: string[] = [
  'I trade with friends, not strangers. Improve your standing and return.',
  'No goods for those the order distrusts.',
  'Come back when your name carries less ill weight.',
];

const REFUSE_RECRUIT: string[] = [
  'Follow you? I think not. Not until your reputation improves.',
  'I do not pledge myself to the unproven.',
];

const GENERIC_REPLIES: string[] = [
  'The nights grow longer. Each dusk brings more of the dead.',
  'Keep your blade sharp and your braziers lit. That is the only advice I have.',
  'I have seen things in the fog that would freeze your blood.',
  'Aurelion\'s ember fades. We must hold what we can for as long as we can.',
  'The land does not forgive the careless. Tend your crops, mend your walls.',
  'I heard screams from the ruins last night. None who went to look returned.',
  'Every soul out here is one bad night from the grave. Act accordingly.',
  'Stone and iron and fire — that is what stands between us and the dark.',
];

const WEATHER_REPLIES: Record<string, string[]> = {
  rain: [
    'The rain washes the blood from the paths, but it also hides the stalkers.',
    'A cold drizzle. At least the dead move slower in the muck.',
  ],
  fog: [
    'The fog thickens. I do not like what it brings.',
    'Stay close to the torchlight when the mist rolls in. Things hunt in it.',
  ],
  frost_gale: [
    'The gale cuts to the bone. Light more fires or you will not see morning.',
    'A killing frost. Your colonists will need warmth tonight.',
  ],
  blood_moon: [
    'The Blood Moon rises! Bar your gates and pray to whatever still listens.',
    'Red skies mean the necromancers walk openly. Be ready for anything.',
  ],
  clear: [
    'A rare clear sky. Make the most of it before the dark returns.',
    'The horizon is clean today. Gather what you can while it lasts.',
  ],
};

const PHASE_REPLIES: Record<string, string[]> = {
  Day: [
    'Daylight is precious. Use it to gather and build, not to linger.',
    'While the sun holds, venture out for resources. Night is not forgiving.',
  ],
  Dusk: [
    'Dusk comes. Light your braziers and shutter your gates.',
    'The shadows lengthen. If you are not behind walls soon, you may never be.',
  ],
  Night: [
    'You should not be out at this hour. The dead do not rest.',
    'Night is when they come. Keep your weapons ready and your allies close.',
  ],
  Dawn: [
    'You survived the night. Count yourself fortunate.',
    'Dawn breaks. Tend your wounded and repair what the dark has broken.',
  ],
};

const PLAYER_KEYWORDS: { match: RegExp; replies: string[] }[] = [
  {
    match: /\b(quest|task|job|work|contract|bounty)\b/i,
    replies: QUEST_LEADS,
  },
  {
    match: /\b(trade|buy|sell|shop|goods|supplies|merchant|wares?)\b/i,
    replies: TRADE_LEADS,
  },
  {
    match: /\b(join|recruit|follow|come with|stronghold|garrison|settlement)\b/i,
    replies: RECRUIT_LEADS,
  },
  {
    match: /\b(hello|greetings|hail|hi|who are you|your name)\b/i,
    replies: [
      'I am who you see before you. What matters is what you need.',
      'Names are cheap in these times. Actions are the only currency that counts.',
      'You know my face and my faction. That is enough.',
    ],
  },
  {
    match: /\b(weather|fog|rain|storm|moon|sky)\b/i,
    replies: [
      'The skies here are never kind. Read them well or perish.',
      'I have stopped trusting clear skies. They never last.',
    ],
  },
  {
    match: /\b(danger|threat|enemy|undead|corpse|monster|beast|necromancer)\b/i,
    replies: [
      'The dead do not care about courage. Only steel and fire turn them.',
      'If you seek a fight, the night will find you soon enough.',
      'Every creature out there has a weakness. Learn it or die.',
    ],
  },
  {
    match: /\b(build|wall|fortif|tower|gate|barricade|palisade)\b/i,
    replies: [
      'Walls save lives. I have seen too many die for lack of timber.',
      'Fortify what you can. The dead test every weakness.',
    ],
  },
  {
    match: /\b(help|aid|assist|save|protect|defend)\b/i,
    replies: [
      'Help is earned, not given. Prove yourself and the order stands with you.',
      'We all need aid in these times. What can you offer in return?',
    ],
  },
  {
    match: /\b(thank|appreciate|grateful)\b/i,
    replies: [
      'Save your thanks. Survive the night — that is gratitude enough.',
      'Words cost nothing. Deeds are what I remember.',
    ],
  },
  {
    match: /\b(die|death|doom|end|hopeless|lost|give up)\b/i,
    replies: [
      'Despair is a luxury the living cannot afford. Get up and fight.',
      'We all feel it. The difference is who keeps standing.',
    ],
  },
];

function generateQuest(ctx: DialogueContext): NonNullable<DMDialogueResponse['questOffer']> {
  const scale = 1 + Math.floor((ctx.worldContext.day + ctx.playerLevel) / 4) * 0.25;
  const role = `${ctx.npcRole} ${ctx.faction}`.toLowerCase();
  const biomeLabel = ctx.worldContext.biome.replace('_', ' ');

  // 1. Stablemasters & Ostlers -> road clearing, predator culling, paddock timber & bridges
  if (role.includes('stable') || role.includes('ostler') || role.includes('mount')) {
    const r = Math.random();
    if (r < 0.45) {
      const target = Math.random() < 0.6 ? 'blight_hound' : 'dire_bat';
      const count = clampInt(3 * scale, 2, 10);
      return {
        title: `Clear the Bridle Roads`,
        description: `My steeds refuse to bolt near ${KILL_LABELS[target].toLowerCase()}. Cull ${count} of them around the ${biomeLabel} approaches.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(5500 * scale, 2500, 21000),
        rewardXp: clampInt(95 * scale, 45, 380),
      };
    }
    if (r < 0.75) {
      const count = clampInt(4 * scale, 2, 12);
      return {
        title: `Repair Rider Roads`,
        description: `Lay ${count} Cobblestone paths or Timber Bridges so mounts can gallop cleanly across the frontier.`,
        objectiveType: 'build',
        targetKey: Math.random() < 0.65 ? 'cobble_path' : 'wood_bridge',
        targetCount: count,
        rewardGold: clampInt(4800 * scale, 2000, 17500),
        rewardXp: clampInt(85 * scale, 35, 320),
      };
    }
    const count = clampInt(8 * scale, 4, 22);
    return {
      title: `Paddock Timber & Fodder`,
      description: `Bring ${count} Timber Logs so I can shore up the stable stalls before nightfall.`,
      objectiveType: 'gather',
      targetKey: 'wood',
      targetCount: count,
      rewardGold: clampInt(4000 * scale, 1800, 15000),
      rewardXp: clampInt(75 * scale, 30, 280),
    };
  }

  // 1b. Lumberjacks & Woodcutters -> timber, softwood pine, pine resin, wooden palisades
  if (ctx.occupation === 'lumberjack' || role.includes('lumber') || role.includes('woodcutter')) {
    const lumberChoices: Array<[string, string, number]> = [
      ['wood', 'Timber Logs', 12],
      ['pine_resin', 'Pine Resin', 5],
      ['wood_palisade', 'Wooden Palisades', 6],
    ];
    const [key, label, baseQty] = pick(lumberChoices);
    const count = clampInt(baseQty * scale, 4, 24);
    if (key === 'wood_palisade') {
      return {
        title: `Shore Up the Timber Yard`,
        description: `The logging perimeter needs ${count} upright Wooden Palisades before wolves or undead slip through.`,
        objectiveType: 'build',
        targetKey: 'wood_palisade',
        targetCount: count,
        rewardGold: clampInt(4500 * scale, 1800, 17500),
        rewardXp: clampInt(85 * scale, 35, 310),
      };
    }
    return {
      title: `Lumber Camp Tally: ${label}`,
      description: `Chop pines and oaks around the ${biomeLabel} to stack ${count} ${label.toLowerCase()} for town carpenters.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(4400 * scale, 1800, 17000),
      rewardXp: clampInt(80 * scale, 35, 300),
    };
  }

  // 1c. Miners & Quarrymasters -> stone, coal, iron, silver, stone fortifications
  if (ctx.occupation === 'miner' || role.includes('miner') || role.includes('quarry') || role.includes('prospector')) {
    const quarryChoices: Array<[string, string, number]> = [
      ['stone', 'Granite Blocks', 10],
      ['coal_ore', 'Black Coal Seams', 5],
      ['iron_ore', 'Raw Iron Ore', 6],
      ['silver_ore', 'Raw Silver Ore', 3],
      ['stone_wall', 'Bastion Stone Walls', 4],
    ];
    const [key, label, baseQty] = pick(quarryChoices);
    const count = clampInt(baseQty * scale, 3, 22);
    if (key === 'stone_wall') {
      return {
        title: `Fortify the Mine Head`,
        description: `Brace the quarry approaches with ${count} Bastion Stone walls before crawlers ambush the shift.`,
        objectiveType: 'build',
        targetKey: 'stone_wall',
        targetCount: count,
        rewardGold: clampInt(5200 * scale, 2200, 19500),
        rewardXp: clampInt(92 * scale, 38, 330),
      };
    }
    return {
      title: `Quarry Seam: ${label}`,
      description: `Delve the crag veins of the ${biomeLabel} and haul ${count} ${label.toLowerCase()} to the mine yard.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt((key === 'silver_ore' ? 6800 : 4800) * scale, 2000, 21000),
      rewardXp: clampInt(90 * scale, 38, 325),
    };
  }

  // 1d. Chirurgeons & Apothecaries -> medicinal herbs, poppy, garlic, mandrake, fever/plague culling
  if (ctx.occupation === 'doctor' || role.includes('doctor') || role.includes('chirurgeon') || role.includes('apothecary') || role.includes('physician')) {
    const medRoll = Math.random();
    if (medRoll < 0.72) {
      const medChoices: Array<[string, string, number]> = [
        ['crimson_poppy', 'Crimson Poppies', 4],
        ['garlic_bulb', 'Garlic Bulbs', 4],
        ['sunleaf_herb', 'Sunleaf Herbs', 5],
        ['mire_cap', 'Mire Cap Mushrooms', 5],
        ['mandrake_root', 'Mandrake Roots', 2],
      ];
      const [key, label, baseQty] = pick(medChoices);
      const count = clampInt(baseQty * scale, 2, 14);
      return {
        title: `Infirmary Stock: ${label}`,
        description: `The clinic bandages and tincture shelves are running low. Bring ${count} ${label.toLowerCase()} so the settlement stays hale.`,
        objectiveType: 'gather',
        targetKey: key,
        targetCount: count,
        rewardGold: clampInt((key === 'mandrake_root' ? 6800 : 5000) * scale, 2200, 22000),
        rewardXp: clampInt(95 * scale, 40, 340),
      };
    }
    const target = Math.random() < 0.5 ? 'blight_hound' : 'corpse';
    const count = clampInt(4 * scale, 2, 10);
    return {
      title: `Contain the Rot Vector`,
      description: `Put down ${count} plague-ridden ${KILL_LABELS[target].toLowerCase()} before sickness spreads to the infirmary.`,
      objectiveType: 'kill',
      targetKey: target,
      targetCount: count,
      rewardGold: clampInt(5400 * scale, 2200, 20000),
      rewardXp: clampInt(100 * scale, 40, 360),
    };
  }

  // 1e. Village Butchers -> animal carcasses, curing garlic, tallow & smoke racks
  if (ctx.occupation === 'butcher' || role.includes('butcher') || role.includes('abattoir')) {
    const butcherRoll = Math.random();
    if (butcherRoll < 0.78) {
      const butcherChoices: Array<[string, string, number]> = [
        ['deer_carcass', 'Stag Carcasses', 2],
        ['boar_carcass', 'Wild Boar Carcasses', 2],
        ['pork_carcass', 'Village Hog Carcasses', 2],
        ['hare_carcass', 'Meadow Hare Carcasses', 3],
        ['garlic_bulb', 'Braided Garlic Bulbs', 4],
        ['wood', 'Hickory & Oak Logs', 8],
      ];
      const [key, label, baseQty] = pick(butcherChoices);
      const count = clampInt(baseQty * scale, 2, 16);
      return {
        title: `Abattoir Provision: ${label}`,
        description: `The town larder hooks are nearly bare. Deliver ${count} ${label.toLowerCase()} so the butchery can stock fresh cuts and smoked ham.`,
        objectiveType: 'gather',
        targetKey: key,
        targetCount: count,
        rewardGold: clampInt((key.endsWith('_carcass') ? 5800 : 4400) * scale, 2200, 21000),
        rewardXp: clampInt(92 * scale, 38, 330),
      };
    }
    const count = clampInt(2 * scale, 1, 5);
    return {
      title: `Expand the Smokehouse Racks`,
      description: `Raise ${count} Timber Smoke Racks or Preservation Barrels so our cuts last through frost gales.`,
      objectiveType: 'build',
      targetKey: 'smoke_rack',
      targetCount: count,
      rewardGold: clampInt(5200 * scale, 2200, 19000),
      rewardXp: clampInt(90 * scale, 38, 320),
    };
  }

  // 1f. Frontier Hunters & Trackers -> wild carcasses, wolf pelts, fangs, antlers, blight hounds
  if (ctx.occupation === 'hunter' || role.includes('hunter') || role.includes('tracker') || role.includes('trapper')) {
    const huntRoll = Math.random();
    if (huntRoll < 0.7) {
      const huntChoices: Array<[string, string, number]> = [
        ['wolf_pelt', 'Thick Fur Pelts', 3],
        ['fang_trophy', 'Predator Fangs', 3],
        ['antler_horn', 'Stag Antlers', 2],
        ['deer_carcass', 'Stag Carcasses', 2],
        ['boar_carcass', 'Wild Boar Carcasses', 2],
      ];
      const [key, label, baseQty] = pick(huntChoices);
      const count = clampInt(baseQty * scale, 2, 12);
      return {
        title: `Frontier Hunt: ${label}`,
        description: `Track wild game through the ${biomeLabel} and haul back ${count} ${label.toLowerCase()} for the village larder.`,
        objectiveType: 'gather',
        targetKey: key,
        targetCount: count,
        rewardGold: clampInt(5600 * scale, 2400, 22000),
        rewardXp: clampInt(98 * scale, 42, 350),
      };
    }
    const target = Math.random() < 0.65 ? 'blight_hound' : 'fog_stalker';
    const count = clampInt(4 * scale, 2, 10);
    return {
      title: `Thin the Pack Beyond the Gate`,
      description: `Drive off ${count} ${KILL_LABELS[target].toLowerCase()} stalking our hunting trails beyond the south wall.`,
      objectiveType: 'kill',
      targetKey: target,
      targetCount: count,
      rewardGold: clampInt(5800 * scale, 2400, 21000),
      rewardXp: clampInt(105 * scale, 45, 360),
    };
  }

  // 2. Merchants, Quartermasters, Blacksmiths & Millhands -> ore/coal/clay/herbs/wood supply runs & bridge logistics
  if (role.includes('smith') || role.includes('blacksmith')) {
    const smithChoices: Array<[string, string]> = [
      ['copper_ore', 'Raw Copper Ore'],
      ['iron_ore', 'Raw Iron Ore'],
      ['coal_ore', 'Black Coal Seams'],
      ['silver_ore', 'Raw Silver Ore'],
      ['river_clay', 'Riverbank Clay'],
    ];
    const [key, label] = pick(smithChoices);
    const count = clampInt((key === 'silver_ore' ? 3 : 6) * scale, 2, 16);
    return {
      title: `Smithy Requisition: ${label}`,
      description: `The crucibles run low on ${label.toLowerCase()}. Mine and deliver ${count} from the frontier.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt((key === 'silver_ore' ? 6800 : 5400) * scale, 2400, 22000),
      rewardXp: clampInt(95 * scale, 40, 340),
    };
  }

  if (role.includes('merchant') || role.includes('quartermaster') || role.includes('mill') || role.includes('farmer')) {
    const r = Math.random();
    if (r < 0.72) {
      const choices: Array<[string, string]> = [
        ['copper_ore', 'Raw Copper Ore'],
        ['iron_ore', 'Raw Iron Ore'],
        ['wood', 'Timber Logs'],
        ['berries', 'Wild Berries'],
        ['sunleaf_herb', 'Sunleaf Herbs'],
        ['mire_cap', 'Mire Cap Mushrooms'],
        ['river_clay', 'Riverbank Clay'],
        ['stone', 'Granite Blocks'],
      ];
      const [key, label] = pick(choices);
      const count = clampInt((key === 'iron_ore' || key === 'copper_ore' ? 5 : 8) * scale, 3, 20);
      return {
        title: `Caravan Ledger: ${label}`,
        description: `Trade stockpiles are running thin. Supply ${count} ${label.toLowerCase()} for the village stores.`,
        objectiveType: 'gather',
        targetKey: key,
        targetCount: count,
        rewardGold: clampInt(5200 * scale, 2200, 19000),
        rewardXp: clampInt(80 * scale, 35, 310),
      };
    }
    const count = clampInt(3 * scale, 2, 8);
    return {
      title: `Open the Trade Crossing`,
      description: `Build ${count} Timber Bridges or stone paths so supply wagons can cross safely.`,
      objectiveType: 'build',
      targetKey: 'wood_bridge',
      targetCount: count,
      rewardGold: clampInt(5000 * scale, 2000, 18000),
      rewardXp: clampInt(85 * scale, 35, 320),
    };
  }

  // 2b. Ashen Emissaries & Coven Contacts -> dark reagents, bone shards, runestones (no friendly fire quests)
  if (role.includes('emissary') || role.includes('coven') || role.includes('necromancer')) {
    const darkChoices = pick<[string, string, number]>([
      ['bone_shard', 'Bones for the Keep', 6],
      ['shadow_herb', 'Night-Moss Tithe', 5],
      ['runestone', 'Resonating Runestones', 3],
      ['glowcap_mushroom', 'Cavern Glowcaps', 4],
    ]);
    const [key, title, baseQty] = darkChoices;
    const count = clampInt(baseQty * scale, 2, 16);
    return {
      title,
      description: `Bring ${count} ${GATHER_TARGETS[key].toLowerCase()} to the Ashen Keep altar to strengthen the Coven before the next Blood Moon.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(6800 * scale, 2500, 26000),
      rewardXp: clampInt(115 * scale, 45, 390),
    };
  }

  // 3. Scholars, Hermits, Archivists & Acolytes -> runestones, shadow_herb, glowcaps, necromancers & wraiths
  if (role.includes('scholar') || role.includes('hermit') || role.includes('archivist') || role.includes('acolyte') || role.includes('patron')) {
    const r = Math.random();
    if (r < 0.5) {
      const target = Math.random() < 0.45 ? 'wraith' : Math.random() < 0.5 ? 'necromancer' : 'fog_stalker';
      const count = target === 'necromancer' ? clampInt(1 * scale, 1, 3) : clampInt(3 * scale, 2, 8);
      return {
        title: `Purge the Unholy Tether`,
        description: `The wards shudder. Banish ${count} ${KILL_LABELS[target]?.toLowerCase() ?? target.replace('_', ' ')} feeding on the ${biomeLabel}.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(7500 * scale, 3000, 26000),
        rewardXp: clampInt(135 * scale, 55, 450),
      };
    }
    const scholarGather = pick<[string, string, number]>([
      ['runestone', 'Resonating Runestones', 3],
      ['shadow_herb', 'Miasma Reagent Harvest', 5],
      ['glowcap_mushroom', 'Luminous Glowcaps', 4],
      ['mire_cap', 'Marsh Fungus Samples', 5],
    ]);
    const [key, title, baseQty] = scholarGather;
    const count = clampInt(baseQty * scale, 2, 14);
    return {
      title,
      description: `Collect ${count} ${GATHER_TARGETS[key].toLowerCase()} so our wards hold against the Blood Moon.`,
      objectiveType: 'gather',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(6200 * scale, 2500, 22000),
      rewardXp: clampInt(110 * scale, 45, 390),
    };
  }

  // 4. Guild Commanders, Militiamen, Scouts & Rangers -> high-value combat bounties & watchtowers
  if (
    role.includes('guild') ||
    role.includes('commander') ||
    role.includes('knight') ||
    role.includes('militia') ||
    role.includes('scout') ||
    role.includes('tracker') ||
    role.includes('herbalist')
  ) {
    const r = Math.random();
    if (r < 0.65) {
      const martialPool = role.includes('scout') || role.includes('tracker')
        ? ['bone_archer', 'fog_stalker', 'blight_hound']
        : ['crypt_knight', 'bone_archer', 'corpse', 'fog_stalker'];
      const target = pick(martialPool);
      const count = clampInt((target === 'crypt_knight' ? 2 : 4) * scale, 1, 12);
      return {
        title: `Bounty: ${KILL_LABELS[target] ?? target}`,
        description: `Eliminate ${count} ${(KILL_LABELS[target] ?? target).toLowerCase()} menacing the ${biomeLabel} patrol routes.`,
        objectiveType: 'kill',
        targetKey: target,
        targetCount: count,
        rewardGold: clampInt(6500 * scale, 2800, 24000),
        rewardXp: clampInt(120 * scale, 50, 420),
      };
    }
    if (r < 0.85) {
      const count = clampInt(2 * scale, 1, 5);
      return {
        title: `Raise Perimeter Sentries`,
        description: `Erect ${count} Sentry Brazier Watchtowers to bolster frontier fire lines.`,
        objectiveType: 'build',
        targetKey: 'watchtower',
        targetCount: count,
        rewardGold: clampInt(7000 * scale, 3000, 23000),
        rewardXp: clampInt(115 * scale, 45, 380),
      };
    }
    return {
      title: 'Hold the Night Watch',
      description: 'Stand unbroken through a full night cycle and report back at dawn.',
      objectiveType: 'survive_night',
      targetKey: 'night',
      targetCount: 1,
      rewardGold: clampInt(8000 * scale, 3500, 26000),
      rewardXp: clampInt(155 * scale, 65, 500),
    };
  }

  // 5. Village Elders, Stewards & Townfolk -> housing, walls, torches, stone & local defense
  const roll = Math.random();
  if (roll < 0.45) {
    const buildChoices: Array<[string, string]> = [
      ['wood_palisade', 'Wooden Palisades'],
      ['wood_wall', 'Wooden Plank walls'],
      ['stone_wall', 'Bastion Stone walls'],
      ['torch_post', 'Brazier Torches'],
      ['door', 'Timber Doors'],
    ];
    const [key, label] = pick(buildChoices);
    const count = clampInt((key === 'door' ? 2 : 4) * scale, 1, 10);
    return {
      title: `Village Upkeep: ${label}`,
      description: `Help our settlement endure by raising ${count} ${label} around town or your stronghold.`,
      objectiveType: 'build',
      targetKey: key,
      targetCount: count,
      rewardGold: clampInt(4800 * scale, 2000, 18500),
      rewardXp: clampInt(90 * scale, 35, 340),
    };
  }
  if (roll < 0.78) {
    const target = pick(['corpse', 'blight_hound', 'bone_archer']);
    const count = clampInt(4 * scale, 2, 10);
    return {
      title: `Defend the Village Outskirts`,
      description: `Drive off ${count} ${KILL_LABELS[target].toLowerCase()} prowling outside our gates.`,
      objectiveType: 'kill',
      targetKey: target,
      targetCount: count,
      rewardGold: clampInt(5000 * scale, 2200, 19500),
      rewardXp: clampInt(95 * scale, 40, 360),
    };
  }
  const [gKey, gLabel] = pick(Object.entries(GATHER_TARGETS));
  const count = clampInt(6 * scale, 2, 18);
  return {
    title: `Town Requisition: ${gLabel}`,
    description: `Gather ${count} ${gLabel.toLowerCase()} to aid the village households.`,
    objectiveType: 'gather',
    targetKey: gKey,
    targetCount: count,
    rewardGold: clampInt(4200 * scale, 1800, 16500),
    rewardXp: clampInt(80 * scale, 30, 300),
  };
}

function generateTrade(ctx: DialogueContext): DMDialogueResponse['tradeOffer'] {
  const catalog = getProfessionTradeCatalog({
    occupation: ctx.occupation,
    faction: ctx.faction,
    roleTitle: ctx.npcRole,
    canTrade: ctx.canTrade,
  }).filter((it) => it.kind !== 'backpack');
  if (catalog.length === 0) return null;
  const item = pick(catalog);
  const count = 1 + Math.floor(Math.random() * item.maxCount);
  const cost = clampInt(item.baseCost * count * (0.9 + Math.random() * 0.25), 100, 26000);
  return {
    giveItemId: item.id,
    giveCount: count,
    costGold: cost,
    label: item.label,
  };
}

export function generateDialogue(ctx: DialogueContext): DMDialogueResponse {
  const tier = standingTier(ctx.factionRep);
  const msg = ctx.playerMessage.toLowerCase().trim();
  const hostile = tier === 'hostile';

  let replyText: string;
  let mood = pick(MOODS);

  if (hostile) {
    if (/\b(trade|buy|sell|shop|goods|wares?)\b/i.test(msg)) {
      replyText = pick(REFUSE_TRADE);
      mood = 'Cold';
    } else if (/\b(join|recruit|follow|come with)\b/i.test(msg)) {
      replyText = pick(REFUSE_RECRUIT);
      mood = 'Cold';
    } else {
      replyText = `${pick(OPENERS.hostile)} ${pick(GENERIC_REPLIES)}`;
      mood = 'Cold';
    }

    return {
      reply: replyText,
      mood,
      willingToJoin: false,
      questOffer: null,
      tradeOffer: null,
    };
  }

  const opener = pick(OPENERS[tier]);
  let body = pick(GENERIC_REPLIES);
  let shouldOfferQuest = false;
  let shouldOfferTrade = false;
  let willingToJoin = false;

  const matched = PLAYER_KEYWORDS.find((k) => k.match.test(msg));
  if (matched) {
    body = pick(matched.replies);
    if (matched === PLAYER_KEYWORDS[0]) shouldOfferQuest = true;
    if (matched === PLAYER_KEYWORDS[1] && ctx.canTrade) shouldOfferTrade = true;
    if (matched === PLAYER_KEYWORDS[2] && ctx.canRecruit) willingToJoin = true;
  } else {
    const weatherKey = Object.keys(WEATHER_REPLIES).find((w) => msg.includes(w));
    if (weatherKey && WEATHER_REPLIES[weatherKey]) {
      body = pick(WEATHER_REPLIES[weatherKey]);
    }

    const phaseKey = Object.keys(PHASE_REPLIES).find((p) => msg.includes(p.toLowerCase()));
    if (phaseKey && PHASE_REPLIES[phaseKey]) {
      body = pick(PHASE_REPLIES[phaseKey]);
    }
  }

  if (chance(0.12)) shouldOfferQuest = true;
  if (ctx.canTrade && chance(0.1)) shouldOfferTrade = true;
  if (ctx.canRecruit && chance(0.08)) willingToJoin = true;

  if (tier === 'friendly' || tier === 'honored' || tier === 'exalted') {
    if (chance(0.15)) willingToJoin = ctx.canRecruit ? true : willingToJoin;
  }

  const questLead = shouldOfferQuest ? ' ' + pick(QUEST_LEADS) : '';
  const tradeLead = shouldOfferTrade ? ' ' + pick(TRADE_LEADS) : '';

  replyText = `${opener} ${body}${questLead}${tradeLead}`;

  if (replyText.length > 280) {
    replyText = replyText.slice(0, 277) + '...';
  }

  const qOffer = shouldOfferQuest ? generateQuest(ctx) : null;
  if (qOffer) {
    qOffer.rewardGold = Math.max(1200, Math.round(qOffer.rewardGold * 0.72));
  }

  return {
    reply: replyText,
    mood,
    willingToJoin,
    questOffer: qOffer,
    tradeOffer: shouldOfferTrade ? generateTrade(ctx) : null,
  };
}

const CHRONICLE_TEMPLATES: Record<string, string[]> = {
  dawn: [
    'Day {day} breaks grey and cold over the {biome}. The dead retreat into shadow.',
    'Pale light touches the {biome}. You have survived another night, {name}.',
    'The Ember flickers — day {day} begins. The fog does not fully recede.',
  ],
  dusk: [
    'The sun bleeds into the horizon. Shadows crawl longer across the {biome}.',
    'Dusk bells echo. Whatever you have not built, it is too late now.',
    'The light dies. Light your braziers, {name}. The dead are stirring.',
  ],
  night: [
    'Night falls on the {biome}. The fog breathes with hunger.',
    'Darkness swallows the land. You hear shuffling beyond the walls.',
    'The long night begins. Hold fast, {name} — dawn is far away.',
  ],
  weather: [
    'The sky shifts. {weather} settles over the {biome} like a shroud.',
    'A change in the air — {weather} now grips the {biome}.',
    'The elements turn. {weather} will test your preparations, {name}.',
  ],
  level: [
    '{name} grows stronger. The Ember God watches with fading pride.',
    'Power flows through your veins. Day {day}, and you endure still.',
  ],
  death: [
    'The Hearth pulls you back from the void. Rise, {name} — your work is unfinished.',
    'Death releases its grip. Aurelion\'s ember burns low to save you once more.',
  ],
  fallback: [
    'The world turns. Day {day}, {weather}, and the dead wait patiently.',
    'A moment of stillness in the {biome}. Use it well, {name}.',
    'The Ember pulses. {structures} structures stand. {colonists} souls depend on you.',
  ],
};

export function generateChronicle(params: {
  eventType: string;
  day: number;
  weather: string;
  biome: string;
  colonists: number;
  kills: number;
  playerHpPct?: number;
  playerName?: string;
  structures?: number;
}): string {
  const { eventType, day, weather, biome, colonists, kills, playerHpPct, playerName, structures } = params;
  const key = eventType.toLowerCase().includes('dawn') || eventType === 'dawn'
    ? 'dawn'
    : eventType.toLowerCase().includes('dusk')
      ? 'dusk'
      : eventType.toLowerCase().includes('night')
        ? 'night'
        : eventType.toLowerCase().includes('weather')
          ? 'weather'
          : eventType.toLowerCase().includes('level')
            ? 'level'
            : eventType.toLowerCase().includes('death') || eventType.toLowerCase().includes('respawn')
              ? 'death'
              : 'fallback';

  const templates = CHRONICLE_TEMPLATES[key] || CHRONICLE_TEMPLATES.fallback;
  let text = pick(templates);

  text = text
    .replace(/\{day\}/g, String(day))
    .replace(/\{weather\}/g, weather.replace(/_/g, ' '))
    .replace(/\{biome\}/g, biome.replace(/_/g, ' '))
    .replace(/\{colonists\}/g, String(colonists))
    .replace(/\{kills\}/g, String(kills))
    .replace(/\{structures\}/g, String(structures ?? 0))
    .replace(/\{hp\}/g, String(playerHpPct ?? 100))
    .replace(/\{name\}/g, playerName ?? 'Traveler');

  if (playerHpPct !== undefined && playerHpPct < 30 && key === 'fallback') {
    text += ' Your wounds are grievous — seek healing or the Hearth.';
  }

  return text;
}

export function generateNpcGreeting(ctx: DialogueContext): { text: string; mood: string } {
  const tier = standingTier(ctx.factionRep);
  if (tier === 'hostile') {
    return {
      text: `Keep your distance, outsider. Your standing with ${ctx.factionName} is poor — earn our trust or offer tribute before asking favors.`,
      mood: 'Guarded',
    };
  }
  if (ctx.faction === 'patron') {
    return { text: 'The ember flickers, child of another world. What burdens your spirit before the dark closes in?', mood: 'Watchful' };
  }
  if (ctx.occupation === 'doctor') {
    return {
      text: `Step inside the infirmary and mind the simmering tinctures. Need poultices, medicinal seeds, or a chirurgeon’s dressing for your wounds?`,
      mood: 'Watchful',
    };
  }
  if (ctx.occupation === 'tavernkeeper') {
    return {
      text: `Pull up an oak stool by the hearth! We’ve foaming ale on tap, golden honey mead, and hot pottage fresh from the kettle.`,
      mood: 'Cordial',
    };
  }
  if (ctx.occupation === 'brewer') {
    return {
      text: `Mind the steam rising off the copper kettles — we’re mashing barley malt and hops today. Seeking casks, seed cuttings, or brewing lore?`,
      mood: 'Cordial',
    };
  }
  if (ctx.occupation === 'beekeeper') {
    return {
      text: `Move gently past the woven skeps and the bees won’t mind you. I’ve raw honeycomb, sealed honey jars, and clean beeswax candles for trade.`,
      mood: 'Watchful',
    };
  }
  if (ctx.occupation === 'baker') {
    return {
      text: `Fresh loaves are just coming off the brick hearth. Care for barley bread, glazed honey cake, or baking lore?`,
      mood: 'Cordial',
    };
  }
  if (ctx.faction === 'merchant' || ctx.faction === 'guild') {
    return { text: `Well met under ${ctx.factionName} banners. Looking to trade, take a contract, or hear news of the roads?`, mood: 'Cordial' };
  }
  return { text: 'Keep your lantern low. What brings you out past the palisades?', mood: 'Watchful' };
}

export function getTeachableRecipesForNpc(
  npc: Pick<WorldNPC, 'occupation' | 'faction'>,
  character: CharacterSave
): Array<{ recipe: CraftingRecipe; costGold: number; hint: string }> {
  const occ = npc.occupation;
  if (!occ) return [];
  const results: Array<{ recipe: CraftingRecipe; costGold: number; hint: string }> = [];
  for (const recipe of CRAFTING_RECIPES) {
    if (isRecipeDiscovered(character, recipe.id)) continue;
    const hintMeta = DISCOVERABLE_RECIPE_HINTS[recipe.id];
    const allowedTeachers = hintMeta?.teacherOccupations ?? [];
    if (!allowedTeachers.includes(occ)) continue;
    const baseGold = Math.max(600, Math.min(3500, 750 + recipe.ingredients.length * 350));
    results.push({
      recipe,
      costGold: baseGold,
      hint: hintMeta?.hint ?? `Mastered under ${occ} tutelage`,
    });
  }
  return results;
}

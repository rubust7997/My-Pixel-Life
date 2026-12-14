import {
  AnimalKind,
  AnimalSkillDef,
  AnimalSkillId,
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterSave,
  CombatStyleUsage,
  CropType,
  DetectedClass,
  DietKind,
  EnemyKind,
  FactionId,
  FoodQuality,
  InventoryItem,
  MountDef,
  MountId,
  PixelGrid16,
  ProfessionSkillKey,
  RaceDef,
  RaceId,
  SeasonId,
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
import { getInitialFactionStandings, isAnimalRace, isMonsterRace } from './isekaiSaga';
export { getOriginKind as getOriginKindForRace, isAnimalRace, isMonsterRace } from './isekaiSaga';
import {
  getInitialLanguageProficiencies,
  getStarterPhrasebookForRace,
  isLanguageStudyItem,
  LANGUAGE_STUDY_ITEMS,
} from './languages';

export const RACES: Record<RaceId, RaceDef> = {
  // ---- HUMANOID LINEAGES ----
  human: {
    id: 'human',
    name: 'Human',
    originKind: 'humanoid',
    lore: 'Adaptable frontier folk forged by hard winters and endless sieges.',
    bonuses: '+2 Forging · +1 Might · +1 Agility · +10 HP',
    traitSummary: 'Welcomed in human settlements · Full gear & crafting',
    mightBonus: 1,
    agilityBonus: 1,
    arcanaBonus: 0,
    stealthBonus: 0,
    defenseBonus: 0,
    forgingBonus: 2,
    hpBonus: 10,
    canEquipHumanGear: true,
    canTradeHumanTowns: true,
    canForageLand: false,
  },
  elf: {
    id: 'elf',
    name: 'Gloomwood Elf',
    originKind: 'humanoid',
    lore: 'Keen-eyed archers and mist-walkers attuned to ancient forest wards.',
    bonuses: '+3 Agility · +2 Arcana · +2 Stealth · +10 MP',
    traitSummary: 'Verdant Circle favor · Swift ranged & magic aptitude',
    mightBonus: 0,
    agilityBonus: 3,
    arcanaBonus: 2,
    stealthBonus: 2,
    defenseBonus: 0,
    forgingBonus: 0,
    hpBonus: 0,
    manaBonus: 10,
    speedBonus: 8,
    canEquipHumanGear: true,
    canTradeHumanTowns: true,
    canForageLand: false,
  },
  dwarf: {
    id: 'dwarf',
    name: 'Crag Dwarf',
    originKind: 'humanoid',
    lore: 'Master metalsmiths of the Shattered Crags whose anvils never cool.',
    bonuses: '+4 Forging · +3 Might · +2 Def · +25 HP',
    traitSummary: 'Ironhammer Syndicate favor · High poise & armor craft',
    mightBonus: 3,
    agilityBonus: 0,
    arcanaBonus: 0,
    stealthBonus: 0,
    defenseBonus: 2,
    forgingBonus: 4,
    hpBonus: 25,
    coldResistBonus: 8,
    canEquipHumanGear: true,
    canTradeHumanTowns: true,
    canForageLand: false,
  },
  ashborn: {
    id: 'ashborn',
    name: 'Ashborn Tiefling',
    originKind: 'humanoid',
    lore: 'Ember-touched descendants bound to shadow and flame magic.',
    bonuses: '+4 Arcana · +3 Stealth · +15 MP · +5 HP',
    traitSummary: 'Collegium & ember affinity · Natural cold warmth',
    mightBonus: 0,
    agilityBonus: 1,
    arcanaBonus: 4,
    stealthBonus: 3,
    defenseBonus: 0,
    forgingBonus: 1,
    hpBonus: 5,
    manaBonus: 15,
    coldResistBonus: 10,
    canEquipHumanGear: true,
    canTradeHumanTowns: true,
    canForageLand: false,
  },

  // ---- PLAYABLE MONSTER LINEAGES ----
  goblin: {
    id: 'goblin',
    name: 'Goblin Scrapper',
    originKind: 'monster',
    lore: 'Clever green-skinned survivor reborn at the bottom of the food chain—nimble, resourceful, and fiercely cunning.',
    bonuses: '+4 Stealth · +4 Agility · +18 Speed',
    traitSummary: 'Wild monsters accept you as kin · Safe in Monster Settlements',
    limitations: 'Human towns start Hostile (-35 to -45 Rep); guards distrust you until redeemed.',
    mightBonus: 0,
    agilityBonus: 4,
    arcanaBonus: 1,
    stealthBonus: 4,
    defenseBonus: 0,
    forgingBonus: 2,
    hpBonus: -10,
    speedBonus: 18,
    canEquipHumanGear: true,
    canTradeHumanTowns: false,
    canForageLand: true,
  },
  orc: {
    id: 'orc',
    name: 'Ironfang Orc',
    originKind: 'monster',
    lore: 'Towering tusked warrior born for blood, iron, and roaring war-bonfires. Commands instant respect across every warren.',
    bonuses: '+6 Might · +3 Def · +50 HP',
    traitSummary: 'Monster kin truce · Massive melee power & Monster Settlement trade',
    limitations: 'Civilized human towns despise you on sight until standing is rebuilt.',
    mightBonus: 6,
    agilityBonus: 0,
    arcanaBonus: -2,
    stealthBonus: -2,
    defenseBonus: 3,
    forgingBonus: 2,
    hpBonus: 50,
    coldResistBonus: 6,
    canEquipHumanGear: true,
    canTradeHumanTowns: false,
    canForageLand: true,
  },
  slime: {
    id: 'slime',
    name: 'Azure Slime',
    originKind: 'monster',
    lore: 'Classic otherworlder reincarnation! A translucent sphere of living mana with a golden core and boundless potential.',
    bonuses: '+6 Arcana · +4 Def · +45 MP · +15 HP',
    traitSummary: 'Accepted by monsters · Safe raw foraging · High magic & bounce',
    limitations: 'Human towns start Hostile; relies on spells, agility, and Monster Warrens.',
    mightBonus: 1,
    agilityBonus: 2,
    arcanaBonus: 6,
    stealthBonus: 2,
    defenseBonus: 4,
    forgingBonus: 0,
    hpBonus: 15,
    manaBonus: 45,
    speedBonus: 12,
    coldResistBonus: 15,
    canEquipHumanGear: true,
    canTradeHumanTowns: false,
    canForageLand: true,
    naturalAttackName: 'Aether Slam',
    naturalAttackDamage: 20,
    naturalAttackRange: 44,
  },
  kobold: {
    id: 'kobold',
    name: 'Scalepeak Kobold',
    originKind: 'monster',
    lore: 'Nimble dragon-blooded tunneler obsessed with shiny ore, traps, and clever tinker-smithing.',
    bonuses: '+4 Forging · +3 Agility · +3 Stealth · +14 Speed',
    traitSummary: 'Monster kin truce · Natural miner & crafter in Monster Dens',
    limitations: 'Human settlements start Hostile unless you earn their trust.',
    mightBonus: 1,
    agilityBonus: 3,
    arcanaBonus: 1,
    stealthBonus: 3,
    defenseBonus: 1,
    forgingBonus: 4,
    hpBonus: 0,
    speedBonus: 14,
    canEquipHumanGear: true,
    canTradeHumanTowns: false,
    canForageLand: true,
  },
  skeleton: {
    id: 'skeleton',
    name: 'Risen Skeleton',
    originKind: 'monster',
    lore: 'An awakened ossuary knight refusing to stay buried—immune to frostbite and honored by the Ashen Coven.',
    bonuses: '+3 Arcana · +3 Def · +30 Cold Resist · +20 MP',
    traitSummary: 'Both Undead & Monster Horde respect you · Minimal hunger & frost resist',
    limitations: 'Deeply hated by Order of the Dawnblade & human villages (-45 to -65 Rep).',
    mightBonus: 2,
    agilityBonus: 1,
    arcanaBonus: 3,
    stealthBonus: 2,
    defenseBonus: 3,
    forgingBonus: 1,
    hpBonus: 5,
    manaBonus: 20,
    coldResistBonus: 30,
    canEquipHumanGear: true,
    canTradeHumanTowns: false,
    canForageLand: false,
  },

  // ---- PLAYABLE WILD ANIMAL FORMS (LIVE OFF THE LAND) ----
  wolf: {
    id: 'wolf',
    name: 'Timber Wolf',
    originKind: 'animal',
    lore: 'Reborn as a silver-furred pack hunter of the misty wilds. Fast, keen-eyed, and deadly with savage lunging fangs.',
    bonuses: '+5 Agility · +4 Stealth · +34 Speed · Natural Fangs',
    traitSummary: 'Live off the land (Forage [F]) · Raw meat safe · Wolves & hounds accept you',
    limitations: 'Animal form: Cannot wield forged weapons, shields, metal armor, or trade in town shops.',
    mightBonus: 4,
    agilityBonus: 5,
    arcanaBonus: 0,
    stealthBonus: 4,
    defenseBonus: 2,
    forgingBonus: 0,
    hpBonus: 15,
    speedBonus: 34,
    coldResistBonus: 18,
    canEquipHumanGear: false,
    canTradeHumanTowns: false,
    canForageLand: true,
    naturalAttackName: 'Savage Fangs',
    naturalAttackDamage: 24,
    naturalAttackRange: 46,
  },
  bear: {
    id: 'bear',
    name: 'Grizzly Bear',
    originKind: 'animal',
    lore: 'A towering apex forest guardian with crushing paws, thick winter pelt, and unshakable endurance.',
    bonuses: '+8 Might · +6 Def · +85 HP · +28 Cold Resist',
    traitSummary: 'Live off the land (Forage [F]) · Crushing Claws · Thrives in snow & rain',
    limitations: 'Animal form: Cannot wield forged weapons, shields, metal armor, or use town shops.',
    mightBonus: 8,
    agilityBonus: 0,
    arcanaBonus: 0,
    stealthBonus: -2,
    defenseBonus: 6,
    forgingBonus: 0,
    hpBonus: 85,
    speedBonus: 14,
    coldResistBonus: 28,
    canEquipHumanGear: false,
    canTradeHumanTowns: false,
    canForageLand: true,
    naturalAttackName: 'Crushing Claws',
    naturalAttackDamage: 32,
    naturalAttackRange: 52,
  },
  deer: {
    id: 'deer',
    name: 'Highland Stag',
    originKind: 'animal',
    lore: 'A swift crowned stag gliding across wildflower meadows and snow ridges faster than any rider.',
    bonuses: '+7 Agility · +3 Stealth · +48 Speed · Crowned Antlers',
    traitSummary: 'Fastest land runner · Graze anywhere with [F] · Instinct Skills only (No Mana)',
    limitations: 'Animal form: No magic or mana; cannot wield forged weapons, shields, metal armor, or tools.',
    mightBonus: 2,
    agilityBonus: 7,
    arcanaBonus: 0,
    stealthBonus: 3,
    defenseBonus: 1,
    forgingBonus: 0,
    hpBonus: 14,
    manaBonus: 0,
    speedBonus: 48,
    coldResistBonus: 14,
    canEquipHumanGear: false,
    canTradeHumanTowns: false,
    canForageLand: true,
    naturalAttackName: 'Antler Charge',
    naturalAttackDamage: 22,
    naturalAttackRange: 50,
  },
  crow: {
    id: 'crow',
    name: 'Omen Raven',
    originKind: 'animal',
    lore: 'A keen black-feathered corvid carrying an otherworlder soul—quick, shadowy, and sharp-taloned.',
    bonuses: '+6 Agility · +6 Stealth · +44 Speed · Razor Talons',
    traitSummary: 'Swift darting flight-glide · Forage [F] · Instinct Skills only (No Mana)',
    limitations: 'Animal form: Fragile (-20 HP); no magic/mana; cannot equip forged weapons, armor, or tools.',
    mightBonus: 1,
    agilityBonus: 6,
    arcanaBonus: 0,
    stealthBonus: 6,
    defenseBonus: 0,
    forgingBonus: 0,
    hpBonus: -20,
    manaBonus: 0,
    speedBonus: 44,
    coldResistBonus: 10,
    canEquipHumanGear: false,
    canTradeHumanTowns: false,
    canForageLand: true,
    naturalAttackName: 'Razor Talons',
    naturalAttackDamage: 19,
    naturalAttackRange: 44,
  },
};

export const ANIMAL_SKILLS: Record<AnimalSkillId, AnimalSkillDef> = {
  wolf_pounce: {
    id: 'wolf_pounce',
    name: 'Shadow Pounce',
    species: 'wolf',
    summary: 'Lunges swiftly at prey, dealing heavy bite damage and staggering targets.',
    staminaCost: 16,
    cooldownSec: 4.5,
    kind: 'lunge',
  },
  wolf_howl: {
    id: 'wolf_howl',
    name: 'Pack Howl',
    species: 'wolf',
    summary: 'Rallying howl boosting Might & Agility for 14s while intimidating nearby foes.',
    staminaCost: 18,
    cooldownSec: 16,
    kind: 'aoe_buff',
  },
  wolf_rend: {
    id: 'wolf_rend',
    name: 'Tendon Rend',
    species: 'wolf',
    summary: 'Wide tearing claw slash that cleaves nearby threats and slows prey.',
    staminaCost: 14,
    cooldownSec: 6.5,
    kind: 'cleave',
  },
  bear_maul: {
    id: 'bear_maul',
    name: 'Crushing Maul',
    species: 'bear',
    summary: 'Sweeping two-paw slam shattering guards and knocking back surrounding foes.',
    staminaCost: 20,
    cooldownSec: 5.5,
    kind: 'cleave',
  },
  bear_roar: {
    id: 'bear_roar',
    name: 'Terrifying Roar',
    species: 'bear',
    summary: 'Deafening bellow that staggers and pushes back hostile attackers nearby.',
    staminaCost: 18,
    cooldownSec: 12,
    kind: 'aoe_buff',
  },
  bear_brace: {
    id: 'bear_brace',
    name: 'Iron Pelt',
    species: 'bear',
    summary: 'Harden hide & stance for 14s, boosting Defense and recovering vitality.',
    staminaCost: 16,
    cooldownSec: 16,
    kind: 'stealth',
  },
  deer_dash: {
    id: 'deer_dash',
    name: 'Gale Bound',
    species: 'deer',
    summary: 'Explosive hoofed sprint forward that evades hazards and restores momentum.',
    staminaCost: 12,
    cooldownSec: 4,
    kind: 'evade',
  },
  deer_sweep: {
    id: 'deer_sweep',
    name: 'Antler Sweep',
    species: 'deer',
    summary: 'Full-crown horn arc tossing surrounding predators cleanly backward.',
    staminaCost: 16,
    cooldownSec: 6,
    kind: 'cleave',
  },
  deer_camo: {
    id: 'deer_camo',
    name: 'Thicket Veil',
    species: 'deer',
    summary: 'Drop low into brush for 12s, raising Stealth & soothing natural wounds.',
    staminaCost: 14,
    cooldownSec: 14,
    kind: 'stealth',
  },
  crow_dive: {
    id: 'crow_dive',
    name: 'Razor Dive',
    species: 'crow',
    summary: 'Fast swooping talon strike toward the cursor that slices foes at range.',
    staminaCost: 12,
    cooldownSec: 3.5,
    kind: 'dive',
  },
  crow_shriek: {
    id: 'crow_shriek',
    name: 'Omen Shriek',
    species: 'crow',
    summary: 'Piercing corvid cry rattling nearby enemies and exposing weak points.',
    staminaCost: 14,
    cooldownSec: 10,
    kind: 'aoe_buff',
  },
  crow_gust: {
    id: 'crow_gust',
    name: 'Tempest Wing',
    species: 'crow',
    summary: 'Fierce wingbeat gale pushing back enemies while granting 10s evasion.',
    staminaCost: 15,
    cooldownSec: 11,
    kind: 'evade',
  },
};

export function getAnimalSkillsForRace(race: RaceId): AnimalSkillDef[] {
  if (race !== 'wolf' && race !== 'bear' && race !== 'deer' && race !== 'crow') return [];
  return (Object.values(ANIMAL_SKILLS) as AnimalSkillDef[]).filter((s) => s.species === race);
}

export interface RaceDietProfile {
  kind: DietKind;
  label: string;
  summary: string;
}

export const RACE_DIET_PROFILES: Record<RaceId, RaceDietProfile> = {
  human: {
    kind: 'omnivore',
    label: 'Mortal Omnivore',
    summary: 'Thrives on cooked meats, bread, fruits, dairy & veggies. Raw meat & carcasses require hearth prep.',
  },
  elf: {
    kind: 'omnivore',
    label: 'Sylvan Epicure',
    summary: '+30% nourishment from berries, apples, herbs, mushroom dishes & fae mead; raw meat upsets an elf stomach.',
  },
  dwarf: {
    kind: 'omnivore',
    label: 'Stout Delver',
    summary: '+30% nourishment from roasted meats, ales, meads & hearty loaves; dislikes raw meat & uncooked fish.',
  },
  ashborn: {
    kind: 'omnivore',
    label: 'Ember-Blooded Gourmet',
    summary: '+30% nourishment & warmth from garlic, spiced stews, hot meats & ember brews; cold raw flesh chills the ember.',
  },
  goblin: {
    kind: 'omnivore',
    label: 'Warren Scavenger',
    summary: 'Gnaws small carcasses (hare/fowl), raw meat, mushrooms & camp rations cleanly with strong warren digestion.',
  },
  orc: {
    kind: 'omnivore',
    label: 'Ironfang Carnivore-Leaning',
    summary: 'Devours whole game carcasses, raw/cooked meats & ales (+30% yield) like a true frontier war-leader.',
  },
  kobold: {
    kind: 'omnivore',
    label: 'Crag Omnivore',
    summary: 'Eats small carcasses, raw/cooked meat, roasted bugs/bait, mushrooms & honeyed treats comfortably.',
  },
  slime: {
    kind: 'slime_absorb',
    label: 'Mana-Gel Absorber',
    summary: 'Absorbs Azure Mana Gel, glowcaps, herbs, honey, berries, apples & even spoiled scraps cleanly; rejects tough breads/meats.',
  },
  skeleton: {
    kind: 'undead_ascetic',
    label: 'Undead Osseous Ascetic',
    summary: 'Almost no mortal hunger. Repairs bone & spirit via Bleached Bone Shards, Night-Moss, Glowcaps & Mana Vials; rejects mortal food.',
  },
  wolf: {
    kind: 'carnivore',
    label: 'Obligate Carnivore',
    summary: 'Feasts on whole hunted carcasses, raw cuts & seared meats. Rejects bread, grain, fruit, herbs & sweets.',
  },
  bear: {
    kind: 'omnivore',
    label: 'Apex Predator & Honey Forager',
    summary: 'Devours whole carcasses, raw/cooked meats, fish, berries & apples — gains double nourishment from honeycomb & honey!',
  },
  deer: {
    kind: 'herbivore',
    label: 'Strict Herbivore',
    summary: 'Grazes on wild berries, orchard apples, winter cabbages, sunleaf herbs, raw wheat/barley & mushrooms. Refuses all meat, fish & carcasses.',
  },
  crow: {
    kind: 'scavenger',
    label: 'Corvid Omnivore Scavenger',
    summary: 'Pecks small carcasses (hare/fowl), meat scraps, berries, wheat/barley grains, worm bait & spoiled scraps cleanly.',
  },
};

export function getRaceDietProfile(race: RaceId = 'human'): RaceDietProfile {
  return RACE_DIET_PROFILES[race] ?? RACE_DIET_PROFILES.human;
}

const CARCASS_NUTRITION: Record<
  string,
  { food: number; hp: number; warmth: number; stamina: number; small?: boolean }
> = {
  hare_carcass: { food: 42, hp: 22, warmth: 8, stamina: 18, small: true },
  fowl_carcass: { food: 38, hp: 20, warmth: 8, stamina: 16, small: true },
  deer_carcass: { food: 82, hp: 42, warmth: 16, stamina: 26 },
  boar_carcass: { food: 86, hp: 44, warmth: 18, stamina: 28 },
  pork_carcass: { food: 84, hp: 40, warmth: 16, stamina: 26 },
  mutton_carcass: { food: 78, hp: 38, warmth: 16, stamina: 24 },
  wolf_carcass: { food: 68, hp: 32, warmth: 14, stamina: 22 },
  beef_carcass: { food: 94, hp: 48, warmth: 18, stamina: 30 },
  bear_carcass: { food: 98, hp: 52, warmth: 24, stamina: 32 },
  croc_carcass: { food: 74, hp: 34, warmth: 10, stamina: 24 },
};

const RAW_MEAT_IDS = new Set([
  'raw_meat',
  'raw_venison',
  'raw_boar',
  'raw_pork',
  'raw_beef',
  'raw_mutton',
  'raw_poultry',
  'raw_fish',
  'raw_pike',
  'raw_perch',
  'raw_carp',
  'egg',
]);

const COOKED_MEAT_IDS = new Set([
  'roast_meat',
  'roast_venison',
  'roast_boar',
  'roast_pork',
  'seared_steak',
  'herb_roast_fowl',
  'smoked_boar_ham',
  'smoked_pork_ham',
  'smoked_sausage',
  'boar_sausage',
  'spiced_sausage',
  'cured_jerky',
  'smoked_venison_jerky',
  'smoked_beef_jerky',
  'smoked_mutton_jerky',
  'smoked_fowl_strips',
  'dried_venison',
  'dried_meat',
  'dried_fowl',
  'dried_boar',
  'dried_pork',
  'salted_rations',
  'salt_cured_venison',
  'salt_cured_boar',
  'salt_cured_pork',
  'salt_cured_beef',
  'salt_cured_mutton',
  'grilled_fish',
  'grilled_pike',
  'grilled_perch',
  'grilled_carp',
  'smoked_fish',
  'smoked_pike',
  'smoked_perch',
  'smoked_carp',
  'dried_fish',
  'dried_pike',
  'dried_perch',
  'dried_carp',
  'brine_cured_trout',
  'brine_cured_pike',
  'brine_cured_perch',
  'brine_cured_carp',
  'meat_pie',
  'venison_pasty',
  'boar_pasty',
  'pork_pie',
  'mutton_stew',
  'mushroom_stew',
  'shepherds_stew',
  'wyvern_broth',
  'garlic_broth',
  'suncrest_roast',
  'smoked_venison_sausage',
]);

const HERB_PLANT_IDS = new Set([
  'berries',
  'wild_apple',
  'juniper_berry',
  'winter_cabbage',
  'garlic_bulb',
  'sunleaf_herb',
  'chamomile_herb',
  'lavender_herb',
  'crimson_poppy',
  'mire_cap',
  'glowcap_mushroom',
  'wheat_grain',
  'barley_grain',
]);

const PLANT_COOKED_IDS = new Set([
  'bread',
  'barley_loaf',
  'hardtack',
  'garlic_flatbread',
  'berry_tart',
  'apple_tart',
  'baked_apple',
  'mushroom_pie',
  'grain_pottage',
  'saffron_loaf',
  'honey_cake',
  'berry_jam',
  'trail_mix',
  'travellers_hard_ration',
]);

const DAIRY_HONEY_IDS = new Set([
  'milk',
  'cheese',
  'cheese_pastry',
  'smoked_cheese_wheel',
  'honeycomb',
  'honey_jar',
  'churned_butter',
]);

const BREW_IDS = new Set([
  'table_ale',
  'tavern_ale',
  'honey_mead',
  'spiced_mead',
  'berry_cider',
  'fae_nectar_mead',
  'ember_spiced_ale',
  'juniper_cordial',
  'chamomile_tea',
  'spiced_berry_wine',
  'hunters_cordial',
]);

const REMEDY_ITEM_IDS = new Set([
  'healing_salve',
  'antidote_tonic',
  'warmth_balm',
  'linen_bandage',
  'chirurgeon_poultice',
  'willow_draught',
  'frostbloom_tonic',
  'salve_bandage',
  'ironbark_draught',
]);

const ARCANE_REMEDY_IDS = new Set([
  'mana_vial',
  'glowcap_elixir',
  'aether_draught',
  'lotus_elixir',
  'phoenix_elixir',
  'basilisk_antivenom',
  'starlight_philter',
]);

const GEAR_CONSUMABLE_IDS = new Set([
  'blade_whetstone',
  'ember_blade_oil',
]);

const UNDEAD_SUSTENANCE_IDS = new Set([
  'bone_shard',
  'shadow_herb',
  'glowcap_mushroom',
  'phoenix_ash',
  'runestone',
]);

export interface EvaluatedFoodResult {
  allowed: boolean;
  isDietaryItem: boolean;
  label: string;
  foodDelta: number;
  hpDelta: number;
  manaDelta: number;
  warmthDelta: number;
  staminaDelta: number;
  bonusBoneScrap?: boolean;
  refuseReason?: string;
  flavorNote?: string;
}

export function evaluateFoodForRace(race: RaceId = 'human', itemId: string): EvaluatedFoodResult {
  const item = ITEM_CATALOG[itemId];
  const label = item?.name ?? itemId.replace(/_/g, ' ');
  const carcass = CARCASS_NUTRITION[itemId];

  // Books, scrolls, blueprints, tools, materials are handled separately
  if (item?.unlocksRecipeIds || isLanguageStudyItem(itemId) || itemId.startsWith('bp_')) {
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
    };
  }

  // Whetstones & blade oils apply to weapons rather than digestion
  if (GEAR_CONSUMABLE_IDS.has(itemId)) {
    if (isAnimalRace(race) || race === 'slime') {
      return {
        allowed: false,
        isDietaryItem: false,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'Wild beasts and slimes cannot hone or coat forged weapons.',
      };
    }
    return {
      allowed: true,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: item?.restoreWarmth ?? 0,
      staminaDelta: 0,
      flavorNote:
        itemId === 'blade_whetstone'
          ? 'Sparks kiss the edge — +18% Weapon DMG & +6% Crit (3m), +25 Weapon Durability.'
          : 'Crimson ember resin seals along the steel — Honed Edge + Hearth Warmth (3m).',
    };
  }

  // Arcane vials/elixirs: usable across almost all lineages (and nourish skeletons/slimes!)
  if (ARCANE_REMEDY_IDS.has(itemId)) {
    const baseHp = item?.healHp ?? 0;
    const baseMana = item?.restoreMana ?? 0;
    const baseWarmth = item?.restoreWarmth ?? 0;
    if (race === 'skeleton') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 25,
        hpDelta: Math.max(18, baseHp),
        manaDelta: baseMana + 12,
        warmthDelta: baseWarmth,
        staminaDelta: 20,
        flavorNote: 'Aether binds cleanly through marrow and runic joints.',
      };
    }
    return {
      allowed: true,
      isDietaryItem: false,
      label,
      foodDelta: item?.restoreFood ?? 0,
      hpDelta: baseHp,
      manaDelta: baseMana,
      warmthDelta: baseWarmth,
      staminaDelta: item?.restoreStamina ?? 0,
    };
  }

  // Undead bone/shadow sustenance
  if (UNDEAD_SUSTENANCE_IDS.has(itemId)) {
    if (race === 'skeleton') {
      const map: Record<string, { hp: number; food: number; mana: number; stam: number }> = {
        bone_shard: { hp: 34, food: 35, mana: 8, stam: 25 },
        shadow_herb: { hp: 22, food: 25, mana: 24, stam: 18 },
        glowcap_mushroom: { hp: 24, food: 24, mana: 30, stam: 20 },
        phoenix_ash: { hp: 60, food: 40, mana: 36, stam: 35 },
        runestone: { hp: 18, food: 20, mana: 42, stam: 20 },
      };
      const v = map[itemId] ?? { hp: 20, food: 20, mana: 15, stam: 15 };
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: v.food,
        hpDelta: v.hp,
        manaDelta: v.mana,
        warmthDelta: itemId === 'phoenix_ash' ? 35 : 0,
        staminaDelta: v.stam,
        flavorNote: 'Ossuary vitality mends seamlessly.',
      };
    }
    if (race === 'slime' && (itemId === 'shadow_herb' || itemId === 'glowcap_mushroom')) {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 24,
        hpDelta: 18,
        manaDelta: 26,
        warmthDelta: 0,
        staminaDelta: 16,
        flavorNote: 'Absorbed luminescent spores into your gel core.',
      };
    }
    if (race === 'deer' && itemId === 'glowcap_mushroom') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 18,
        hpDelta: 12,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 12,
      };
    }
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason:
        itemId === 'bone_shard'
          ? 'Only an undead Skeleton can mend itself by absorbing raw bones.'
          : `${label} must be brewed or milled before mortals can digest it.`,
    };
  }

  // Mana Gel absorption (slimes eat it directly; others brew with it)
  if (itemId === 'mana_gel') {
    if (race === 'slime') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 46,
        hpDelta: 28,
        manaDelta: 45,
        warmthDelta: 8,
        staminaDelta: 22,
        flavorNote: 'Azure Mana Gel merges effortlessly with your core!',
      };
    }
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: 'Raw Mana Gel must be cooked into Mana Jelly or distilled at an Apothecary Bench.',
    };
  }

  // Worm bait (crows & bears can eat insects/worms; others reject)
  if (itemId === 'fishing_bait') {
    if (race === 'crow' || race === 'kobold') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 16,
        hpDelta: 8,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 10,
        flavorNote: 'A plump wriggling treat!',
      };
    }
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: 'Bait worms belong on a fishing hook, not on your supper plate.',
    };
  }

  // Bandages / salves (medical, not food; skeleton doesn't have living flesh for bandages/herbs except arcane)
  if (REMEDY_ITEM_IDS.has(itemId)) {
    if (race === 'skeleton') {
      return {
        allowed: false,
        isDietaryItem: false,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'No living flesh remains to salve — mend your frame with Bone Shards or Mana Vials.',
      };
    }
    return {
      allowed: true,
      isDietaryItem: false,
      label,
      foodDelta: item?.restoreFood ?? 0,
      hpDelta: item?.healHp ?? 0,
      manaDelta: item?.restoreMana ?? 0,
      warmthDelta: item?.restoreWarmth ?? 0,
      staminaDelta: item?.restoreStamina ?? 0,
    };
  }

  // Whole animal carcasses!
  if (carcass) {
    if (race === 'wolf' || race === 'bear' || race === 'orc') {
      const mult = race === 'wolf' ? 1.15 : 1.0;
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: Math.round(carcass.food * mult),
        hpDelta: Math.round(carcass.hp * mult),
        manaDelta: 0,
        warmthDelta: carcass.warmth,
        staminaDelta: carcass.stamina,
        bonusBoneScrap: !carcass.small,
        flavorNote: `Tore straight into fresh ${label} with predator fangs!`,
      };
    }
    if ((race === 'crow' || race === 'goblin' || race === 'kobold') && carcass.small) {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: carcass.food,
        hpDelta: carcass.hp,
        manaDelta: 0,
        warmthDelta: carcass.warmth,
        staminaDelta: carcass.stamina,
        flavorNote: `Made short work of the whole ${label}.`,
      };
    }
    if (race === 'crow' || race === 'goblin' || race === 'kobold') {
      return {
        allowed: false,
        isDietaryItem: true,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: `Too large to swallow whole — dress big game carcasses on a Butcher Block or eat small game like hares/fowl.`,
      };
    }
    if (race === 'deer') {
      return {
        allowed: false,
        isDietaryItem: true,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'Herbivores recoil from meat and carcasses! Seek berries, apples, herbs, cabbages, or grain.',
      };
    }
    return {
      allowed: false,
      isDietaryItem: true,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: `A ${RACES[race]?.name ?? race} cannot eat a whole raw carcass — butcher it at a Butcher Block first.`,
    };
  }

  // Raw grains & herbs as herbivore/scavenger/slime forage
  if (itemId === 'wheat_grain' || itemId === 'barley_grain' || itemId === 'sunleaf_herb' || itemId === 'chamomile_herb' || itemId === 'lavender_herb' || itemId === 'crimson_poppy' || itemId === 'mire_cap') {
    if (race === 'deer') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: itemId.includes('grain') ? 26 : 18,
        hpDelta: itemId === 'sunleaf_herb' || itemId === 'crimson_poppy' ? 18 : 10,
        manaDelta: 0,
        warmthDelta: 4,
        staminaDelta: 14,
        flavorNote: 'Crisp wild forage grazed straight from the earth.',
      };
    }
    if ((race === 'crow' || race === 'bear' || race === 'goblin') && (itemId.includes('grain') || itemId === 'mire_cap')) {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 18,
        hpDelta: 8,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 10,
      };
    }
    if (race === 'slime' && (itemId.includes('herb') || itemId === 'mire_cap' || itemId === 'crimson_poppy')) {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 18,
        hpDelta: 14,
        manaDelta: 12,
        warmthDelta: 0,
        staminaDelta: 10,
      };
    }
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: `${label} should be milled, baked, or brewed before mortal consumption.`,
    };
  }

  // Spoiled food
  if (itemId === 'spoiled_food') {
    if (race === 'crow' || race === 'slime' || race === 'goblin') {
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: 18,
        hpDelta: 2,
        manaDelta: race === 'slime' ? 8 : 0,
        warmthDelta: 0,
        staminaDelta: 6,
        flavorNote: 'Strong scavenger stomach turns spoiled scraps into quick energy.',
      };
    }
    if (race === 'skeleton') {
      return {
        allowed: false,
        isDietaryItem: true,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'Skeletons cannot digest mortal food or rot.',
      };
    }
    return {
      allowed: true,
      isDietaryItem: true,
      label,
      foodDelta: item?.restoreFood ?? 10,
      hpDelta: item?.healHp ?? -6,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      flavorNote: 'Grim, sour scraps upset your stomach (-6 HP).',
    };
  }

  // Standard edible consumables in ITEM_CATALOG
  const isNormalFood =
    Boolean(item) &&
    item.category === 'consumable' &&
    ((item.restoreFood ?? 0) > 0 || (item.healHp ?? 0) !== 0 || (item.restoreWarmth ?? 0) > 0 || (item.restoreStamina ?? 0) > 0);

  if (!isNormalFood) {
    return {
      allowed: false,
      isDietaryItem: false,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
    };
  }

  const baseFood = item.restoreFood ?? 0;
  const baseHp = item.healHp ?? 0;
  const baseMana = item.restoreMana ?? 0;
  const baseWarmth = item.restoreWarmth ?? 0;
  const baseStam = item.restoreStamina ?? 0;
  const isRawMeat = RAW_MEAT_IDS.has(itemId);
  const isCookedMeat = COOKED_MEAT_IDS.has(itemId);
  const isPlant = HERB_PLANT_IDS.has(itemId) || PLANT_COOKED_IDS.has(itemId);
  const isDairyOrHoney = DAIRY_HONEY_IDS.has(itemId);
  const isBrew = BREW_IDS.has(itemId);
  const isHoney = itemId === 'honeycomb' || itemId === 'honey_jar' || itemId === 'honey_cake';

  // Skeleton rejects mortal foods
  if (race === 'skeleton') {
    return {
      allowed: false,
      isDietaryItem: true,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: 'Undead bones cannot savor mortal food — absorb Bleached Bone Shards, Night-Moss, or Mana Vials.',
    };
  }

  // Obligate carnivore: Wolf
  if (race === 'wolf') {
    if (isRawMeat || isCookedMeat) {
      const mult = isRawMeat ? 1.45 : 1.05;
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: Math.round(baseFood * mult),
        hpDelta: Math.round(baseHp * mult),
        manaDelta: 0,
        warmthDelta: baseWarmth,
        staminaDelta: Math.max(8, baseStam),
        flavorNote: isRawMeat ? 'Fresh bloody meat fills a wolf with savage vigor!' : undefined,
      };
    }
    return {
      allowed: false,
      isDietaryItem: true,
      label,
      foodDelta: 0,
      hpDelta: 0,
      manaDelta: 0,
      warmthDelta: 0,
      staminaDelta: 0,
      refuseReason: `Wolves are strict carnivores and spit out ${label} — eat carcasses, raw cuts, or cooked meats!`,
    };
  }

  // Strict herbivore: Deer
  if (race === 'deer') {
    if (isRawMeat || isCookedMeat) {
      return {
        allowed: false,
        isDietaryItem: true,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'Stags are strict herbivores and refuse all meat, fish, and carcasses!',
      };
    }
    const mult = isPlant ? 1.35 : 1.0;
    return {
      allowed: true,
      isDietaryItem: true,
      label,
      foodDelta: Math.round(baseFood * mult),
      hpDelta: Math.round(baseHp * mult),
      manaDelta: baseMana,
      warmthDelta: baseWarmth,
      staminaDelta: Math.max(8, baseStam),
    };
  }

  // Bear: loves carcasses, raw fish/meat, berries, and DOUBLE honey!
  if (race === 'bear') {
    const mult = isHoney ? 2.0 : isRawMeat ? 1.3 : itemId === 'berries' || itemId === 'wild_apple' ? 1.25 : 1.0;
    return {
      allowed: true,
      isDietaryItem: true,
      label,
      foodDelta: Math.round(baseFood * mult),
      hpDelta: Math.round(baseHp * mult),
      manaDelta: baseMana,
      warmthDelta: baseWarmth + (isHoney ? 10 : 0),
      staminaDelta: baseStam + (isHoney ? 20 : 0),
      flavorNote: isHoney ? 'A bear’s favorite feast — rich golden honey!' : undefined,
    };
  }

  // Slime: absorbs sweets, honey, berries, fruit, jellies, herbal teas, milk; dislikes dry loaves & heavy meats
  if (race === 'slime') {
    if (isRawMeat || isCookedMeat) {
      return {
        allowed: false,
        isDietaryItem: true,
        label,
        foodDelta: 0,
        hpDelta: 0,
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 0,
        refuseReason: 'Azure Slimes dissolve sweets, fruit, honey, herbs, and Mana Gel rather than heavy meats.',
      };
    }
    const mult = itemId === 'mana_slime_jelly' || isHoney || isPlant ? 1.25 : 0.9;
    return {
      allowed: true,
      isDietaryItem: true,
      label,
      foodDelta: Math.round(baseFood * mult),
      hpDelta: Math.round(baseHp * mult),
      manaDelta: baseMana + (isHoney ? 14 : 6),
      warmthDelta: baseWarmth,
      staminaDelta: baseStam,
    };
  }

  // Humanoids & warren monsters
  if (isRawMeat) {
    if (race === 'orc' || race === 'goblin' || race === 'kobold' || race === 'crow') {
      const mult = race === 'orc' ? 1.35 : 1.15;
      return {
        allowed: true,
        isDietaryItem: true,
        label,
        foodDelta: Math.round(baseFood * mult),
        hpDelta: Math.round(baseHp * mult),
        manaDelta: 0,
        warmthDelta: 0,
        staminaDelta: 8,
      };
    }
    // Mortal humanoids take minor indigestion on raw meat/fish
    return {
      allowed: true,
      isDietaryItem: true,
      label,
      foodDelta: Math.max(6, Math.round(baseFood * 0.75)),
      hpDelta: -4,
      manaDelta: 0,
      warmthDelta: -4,
      staminaDelta: 0,
      flavorNote: 'Uncooked meat gives your mortal stomach a rough ache (-4 HP). Cook over a campfire first!',
    };
  }

  // Racial cuisine affinities
  let mult = 1.0;
  let extraWarmth = 0;
  let extraMana = 0;
  if (race === 'elf' && (isPlant || itemId === 'fae_nectar_mead' || itemId === 'chamomile_tea')) {
    mult = 1.3;
    extraMana = 8;
  } else if (race === 'dwarf' && (isCookedMeat || isBrew || itemId === 'bread' || itemId === 'barley_loaf')) {
    mult = 1.3;
  } else if (race === 'ashborn' && (itemId.includes('spiced') || itemId.includes('garlic') || itemId.includes('ember') || itemId.includes('roast') || isDairyOrHoney)) {
    mult = 1.25;
    extraWarmth = 12;
  } else if (race === 'orc' && (isCookedMeat || isBrew)) {
    mult = 1.3;
  }

  return {
    allowed: true,
    isDietaryItem: true,
    label,
    foodDelta: Math.round(baseFood * mult),
    hpDelta: Math.round(baseHp * mult),
    manaDelta: baseMana + extraMana,
    warmthDelta: baseWarmth + extraWarmth,
    staminaDelta: baseStam,
  };
}

export function canRaceEatItem(race: RaceId = 'human', itemId: string): boolean {
  return evaluateFoodForRace(race, itemId).allowed;
}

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
  bronze_ingot: {
    id: 'bronze_ingot',
    name: 'Bronze Ingot',
    category: 'resource',
    weight: 1.0,
    description: 'Warm hardened copper alloy cast in a smelter. Ideal for shoulder pads, guards, and medium armor.',
  },
  steel_ingot: {
    id: 'steel_ingot',
    name: 'Tempered Steel Ingot',
    category: 'resource',
    weight: 1.1,
    description: 'High-carbon forged steel smelted from iron and charcoal/coal for superior blades and plate.',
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
  leather_straps: {
    id: 'leather_straps',
    name: 'Leather Straps',
    category: 'resource',
    weight: 0.25,
    description: 'Cut and punched leather fastening straps with brass buckles for armor plates, shields, and weapon grips.',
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
    name: 'Wild Boar Carcass',
    category: 'resource',
    weight: 3.6,
    perishDays: 3.0,
    description: 'Thick-hided tusked boar carcass. Carve on a Butcher Block into Wild Boar Cuts, Raw Hide & Tallow Fat.',
  },
  pork_carcass: {
    id: 'pork_carcass',
    name: 'Village Hog Carcass',
    category: 'resource',
    weight: 3.5,
    perishDays: 3.0,
    description: 'Plump farmstead hog carcass. Carve on a Butcher Block into Fresh Pork Cuts, Raw Hide & rich Lard.',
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
  raw_boar: {
    id: 'raw_boar',
    name: 'Raw Boar Cut',
    category: 'consumable',
    weight: 0.75,
    description: 'Dark, savory wild boar shoulder & loin. Roast with garlic, smoke into Boar Ham, or salt-cure. Spoils in ~1.5 days.',
    healHp: 9,
    restoreFood: 18,
    perishDays: 1.5,
  },
  raw_pork: {
    id: 'raw_pork',
    name: 'Raw Pork Cut',
    category: 'consumable',
    weight: 0.7,
    description: 'Marbled farmstead pork flank & chop. Roast over coals, cure into Pork Bacon, or grind into Sausage. Spoils in ~1.5 days.',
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
  roast_boar: {
    id: 'roast_boar',
    name: 'Garlic-Seared Boar Haunch',
    category: 'consumable',
    weight: 0.55,
    description: 'Wild boar haunch roasted crisp with crushed garlic. Restores 50 HP, 68 Food & 30 Warmth. Keeps ~4.5 days.',
    healHp: 50,
    restoreFood: 68,
    restoreWarmth: 30,
    perishDays: 4.5,
  },
  roast_pork: {
    id: 'roast_pork',
    name: 'Hearth-Roasted Pork Chop',
    category: 'consumable',
    weight: 0.5,
    description: 'Juicy domestic pork chop seared over hearth embers. Restores 46 HP, 64 Food & 28 Warmth. Keeps ~4.5 days.',
    healHp: 46,
    restoreFood: 64,
    restoreWarmth: 28,
    perishDays: 4.5,
  },
  smoked_boar_ham: {
    id: 'smoked_boar_ham',
    name: 'Hickory-Smoked Boar Ham',
    category: 'consumable',
    weight: 0.65,
    description: 'Slow-smoked cured wild boar ham. Restores 44 HP, 72 Food & 24 Warmth. Keeps 16 days.',
    healHp: 44,
    restoreFood: 72,
    restoreWarmth: 24,
    perishDays: 16.0,
  },
  smoked_pork_ham: {
    id: 'smoked_pork_ham',
    name: 'Oak-Smoked Pork Bacon',
    category: 'consumable',
    weight: 0.6,
    description: 'Streaky farmstead pork smoked sweet over oak coals. Restores 42 HP, 68 Food & 22 Warmth. Keeps 16 days.',
    healHp: 42,
    restoreFood: 68,
    restoreWarmth: 22,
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
  dried_boar: {
    id: 'dried_boar',
    name: 'Wind-Dried Boar Jerky',
    category: 'consumable',
    weight: 0.35,
    description: 'Tough air-cured wild boar strips for deep-wood hunts. Restores 34 HP, 54 Food & 14 Warmth. Keeps 22 days.',
    healHp: 34,
    restoreFood: 54,
    restoreWarmth: 14,
    perishDays: 22,
  },
  dried_pork: {
    id: 'dried_pork',
    name: 'Air-Cured Pork Strips',
    category: 'consumable',
    weight: 0.3,
    description: 'Savory rack-dried pork strips for long marches. Restores 32 HP, 52 Food & 14 Warmth. Keeps 22 days.',
    healHp: 32,
    restoreFood: 52,
    restoreWarmth: 14,
    perishDays: 22,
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
  salt_cured_boar: {
    id: 'salt_cured_boar',
    name: 'Salt-Cured Wild Boar',
    category: 'consumable',
    weight: 0.55,
    description: 'Coarse-brined wild boar shoulder packed in cask salt. Restores 42 HP, 66 Food & 20 Warmth. Keeps 30 days.',
    healHp: 42,
    restoreFood: 66,
    restoreWarmth: 20,
    perishDays: 30.0,
  },
  salt_cured_pork: {
    id: 'salt_cured_pork',
    name: 'Salt-Cured Pork',
    category: 'consumable',
    weight: 0.5,
    description: 'Rich domestic salt-pork slab cured in a brine cask. Restores 40 HP, 64 Food & 20 Warmth. Keeps 30 days.',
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
    description: 'Claims a 24x24 frontier land chunk, flies your custom heraldic crest, founds your player faction, and serves as a Respawn Beacon.',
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
  rush_mat: {
    id: 'rush_mat',
    name: 'Woven Rush Mat',
    category: 'structure',
    weight: 0.5,
    description: 'Walkable braided marsh-reed floor mat bound in flax cord. Keeps cold stone and wooden thresholds warm.',
    tileToPlace: 'rush_mat',
  },
  pelt_mat: {
    id: 'pelt_mat',
    name: 'Fur Hearth Mat',
    category: 'structure',
    weight: 1.0,
    description: 'Walkable tanned wolf-pelt floor mat trimmed in stitched leather for hearths and bedchambers.',
    tileToPlace: 'pelt_mat',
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
    description: 'Oak shelving stacked with ledgers & herbals. Press E to study treatises or store books and items.',
    tileToPlace: 'bookshelf',
  },
  salting_barrel: {
    id: 'salting_barrel',
    name: 'Brine Preservation Barrel',
    category: 'structure',
    weight: 1.8,
    description: 'Oak curing cask. Press E to brine meat, fish, and cabbage or open the barrel inventory.',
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
    description: 'Iron-pegged rack for honing arms, swapping hands, and storing unequipped weapons, shields, and supplies.',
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
    description: 'Bundled burlap sacks for winnowing harvests into planting seeds and storing dry goods.',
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
  mason_bench: {
    id: 'mason_bench',
    name: "Stonemason's Banker Bench",
    category: 'structure',
    weight: 3.0,
    description: 'Chisel & plumb-line masonry bench. Press E to dress stone walls, brick walls, town gates, and slate roofs.',
    tileToPlace: 'mason_bench',
  },
  loom_bench: {
    id: 'loom_bench',
    name: "Weaver's Loom & Tailor Bench",
    category: 'structure',
    weight: 2.6,
    description: 'Upright timber loom and tailor table. Press E to weave wool or flax, stitch bandages, rugs, and padded armor.',
    tileToPlace: 'loom_bench',
  },
  brewing_vat: {
    id: 'brewing_vat',
    name: 'Copper-Banded Brewing Vat',
    category: 'structure',
    weight: 2.8,
    description: 'Oak mash tun and fermenting vat. Press E to malt barley and brew table ale, hopped ale, mead, and cider.',
    tileToPlace: 'brewing_vat',
  },
  apiary: {
    id: 'apiary',
    name: 'Woven Straw Apiary Skep',
    category: 'structure',
    weight: 2.4,
    description: 'Covered bee skep on oak legs. Press E seasonally to harvest Honeycomb, render Honey Jars, and dip Beeswax Candles.',
    tileToPlace: 'apiary',
  },
  oak_stool: {
    id: 'oak_stool',
    name: 'Turned Oak Tavern Stool',
    category: 'structure',
    weight: 1.1,
    description: 'Three-legged oak stool for taverns, workshops, and cottage hearths.',
    tileToPlace: 'oak_stool',
  },
  cupboard: {
    id: 'cupboard',
    name: 'Oak Kitchen Cupboard',
    category: 'structure',
    weight: 2.2,
    description: 'Paneled pantry cupboard that raises household comfort. Press E to store and retrieve dry goods and household items.',
    tileToPlace: 'cupboard',
  },
  iron_lantern: {
    id: 'iron_lantern',
    name: 'Wrought-Iron Storm Lantern',
    category: 'structure',
    weight: 1.6,
    description: 'Glass-and-iron beeswax lantern casting steady golden warmth through rain and dark nights.',
    tileToPlace: 'iron_lantern',
  },
  hunting_trap: {
    id: 'hunting_trap',
    name: 'Iron Snare Trap',
    category: 'structure',
    weight: 2.4,
    description: 'Spring-jawed frontier trap. Place in meadows or woods and check (E) later for snared hare or fowl.',
    tileToPlace: 'hunting_trap',
  },
  sickle: {
    id: 'sickle',
    name: 'Curved Iron Sickle',
    category: 'tool',
    weight: 1.8,
    description: 'Crescent reaping blade. Harvests ripe crops and wild herbs cleanly with bonus seed and herb yields.',
  },
  repair_kit: {
    id: 'repair_kit',
    name: 'Artisan Repair Kit',
    category: 'tool',
    weight: 1.5,
    description: 'Oiled leather roll of whetstone, awl, and pitch. Click damaged structures to mend them in the field.',
  },
  honeycomb: {
    id: 'honeycomb',
    name: 'Golden Honeycomb',
    category: 'resource',
    weight: 0.25,
    description: 'Waxen comb dripping with wildflower honey. Press at an Apiary into Honey Jars and Beeswax.',
  },
  honey_jar: {
    id: 'honey_jar',
    name: 'Glazed Honey Jar',
    category: 'consumable',
    weight: 0.4,
    description: 'Pure strained meadow honey sealed in stoneware. Restores 28 HP, 32 Food & 18 Stamina. Keeps 45 days.',
    healHp: 28,
    restoreFood: 32,
    restoreStamina: 18,
    perishDays: 45,
  },
  beeswax: {
    id: 'beeswax',
    name: 'Refined Beeswax',
    category: 'resource',
    weight: 0.25,
    description: 'Fragrant rendered wax for dipping long-burning candles, sealing casks, and compounding herbal salves.',
  },
  beeswax_candle: {
    id: 'beeswax_candle',
    name: 'Dipped Beeswax Candle',
    category: 'resource',
    weight: 0.2,
    description: 'Smokeless golden candle crafted from beeswax and flax wick for candelabras and storm lanterns.',
  },
  barley_grain: {
    id: 'barley_grain',
    name: 'Harvested Barley',
    category: 'resource',
    weight: 0.35,
    description: 'Hearty bearded barley stalks. Steep at a Brewing Vat for Barley Malt or simmer into pottage.',
  },
  barley_seed: {
    id: 'barley_seed',
    name: 'Hearty Barley Seeds',
    category: 'seed',
    weight: 0.1,
    description: 'Spring-and-summer malting grain seeds for Brewing Vats and country loaves.',
    cropToPlant: 'barley',
  },
  barley_malt: {
    id: 'barley_malt',
    name: 'Kilned Barley Malt',
    category: 'resource',
    weight: 0.35,
    description: 'Sprouted, kiln-dried barley ready for mashing into Table Ale and Tavern Ale.',
  },
  wild_hops: {
    id: 'wild_hops',
    name: 'Aromatic Hop Cones',
    category: 'resource',
    weight: 0.2,
    description: 'Bitter resinous hop cones that flavor and preserve rich Tavern Ale.',
  },
  hops_seed: {
    id: 'hops_seed',
    name: 'Hop Bine Cuttings',
    category: 'seed',
    weight: 0.1,
    description: 'Trellis cuttings yielding Wild Hops across warm summer and autumn days.',
    cropToPlant: 'hops',
  },
  ceramic_crock: {
    id: 'ceramic_crock',
    name: 'Stoneware Brewing Crock',
    category: 'resource',
    weight: 0.45,
    description: 'Kiln-fired clay jug used to seal ales, mead, honey, and cider.',
  },
  table_ale: {
    id: 'table_ale',
    name: 'Peasant Table Ale',
    category: 'consumable',
    weight: 0.45,
    description: 'Mild everyday small-beer brewed from malted barley. Restores 14 HP, 22 Food, 24 Stamina & 12 Warmth.',
    healHp: 14,
    restoreFood: 22,
    restoreStamina: 24,
    restoreWarmth: 12,
    perishDays: 14,
  },
  tavern_ale: {
    id: 'tavern_ale',
    name: 'Hopped Tavern Ale',
    category: 'consumable',
    weight: 0.5,
    description: 'Full-bodied oak-aged hopped amber ale. Restores 22 HP, 28 Food, 34 Stamina & 18 Warmth.',
    healHp: 22,
    restoreFood: 28,
    restoreStamina: 34,
    restoreWarmth: 18,
    perishDays: 21,
  },
  honey_mead: {
    id: 'honey_mead',
    name: 'Golden Honey Mead',
    category: 'consumable',
    weight: 0.5,
    description: 'Sweet fermented honey wine prized in halls and feasts. Restores 28 HP, 26 Food, 36 Stamina & 22 Warmth.',
    healHp: 28,
    restoreFood: 26,
    restoreStamina: 36,
    restoreWarmth: 22,
    perishDays: 40,
  },
  spiced_mead: {
    id: 'spiced_mead',
    name: 'Spiced Metheglin Mead',
    category: 'consumable',
    weight: 0.5,
    description: 'Aromatic honey mead infused with sunleaf and chamomile. Restores 36 HP, 30 Food, 42 Stamina & 30 Warmth.',
    healHp: 36,
    restoreFood: 30,
    restoreStamina: 42,
    restoreWarmth: 30,
    perishDays: 45,
  },
  berry_cider: {
    id: 'berry_cider',
    name: 'Spiced Berry Cider',
    category: 'consumable',
    weight: 0.45,
    description: 'Crisp fermented woodland berry draught. Restores 20 HP, 24 Food, 28 Stamina & 14 Warmth.',
    healHp: 20,
    restoreFood: 24,
    restoreStamina: 28,
    restoreWarmth: 14,
    perishDays: 18,
  },
  chamomile_herb: {
    id: 'chamomile_herb',
    name: 'Chamomile Blossoms',
    category: 'resource',
    weight: 0.2,
    description: 'Apple-scented meadow flowers steeped into soothing tea and spiced metheglin.',
  },
  chamomile_seed: {
    id: 'chamomile_seed',
    name: 'Chamomile Seeds',
    category: 'seed',
    weight: 0.1,
    description: 'Sow in tilled soil for fragrant medicinal Chamomile Blossoms.',
    cropToPlant: 'chamomile',
  },
  yarrow_herb: {
    id: 'yarrow_herb',
    name: 'Wild Yarrow Sprig',
    category: 'resource',
    weight: 0.2,
    description: 'Traditional field-surgeon herb gathered in meadows to bind and stanch wounds.',
  },
  willow_bark: {
    id: 'willow_bark',
    name: 'Marsh Willow Bark',
    category: 'resource',
    weight: 0.3,
    description: 'Stripped pale inner bark from marsh willows brewed into fever-easing pain draughts.',
  },
  lavender_herb: {
    id: 'lavender_herb',
    name: 'Highland Lavender',
    category: 'resource',
    weight: 0.2,
    description: 'Fragrant purple spikes distilled into luxury perfumes and apothecary sachets.',
  },
  chamomile_tea: {
    id: 'chamomile_tea',
    name: 'Steaming Chamomile Tea',
    category: 'consumable',
    weight: 0.3,
    description: 'Calming honeyed infusion restoring 26 HP, 20 MP, 25 Stamina & 24 Warmth.',
    healHp: 26,
    restoreMana: 20,
    restoreStamina: 25,
    restoreWarmth: 24,
    perishDays: 4,
  },
  willow_draught: {
    id: 'willow_draught',
    name: 'Willow-Bark Draught',
    category: 'consumable',
    weight: 0.35,
    description: 'Bitter apothecary tonic easing bruises and exhaustion. Restores 52 HP & 30 Stamina.',
    healHp: 52,
    restoreStamina: 30,
    perishDays: 12,
  },
  yarrow_poultice: {
    id: 'yarrow_poultice',
    name: 'Yarrow & Beeswax Poultice',
    category: 'consumable',
    weight: 0.3,
    description: 'Clean linen dressing coated with yarrow and warm beeswax. Restores 72 HP & 10 Warmth.',
    healHp: 72,
    restoreWarmth: 10,
  },
  lavender_perfume: {
    id: 'lavender_perfume',
    name: 'Distilled Lavender Phial',
    category: 'resource',
    weight: 0.25,
    description: 'Fine aromatic oil sealed in glass. Fetches handsome silver from town merchants and guild patrons.',
  },
  linen_bandage: {
    id: 'linen_bandage',
    name: 'Linen Field Bandage',
    category: 'consumable',
    weight: 0.2,
    description: 'Woven flax strip rolled cleanly for dressing cuts in combat. Restores 34 HP immediately.',
    healHp: 34,
  },
  charcoal: {
    id: 'charcoal',
    name: 'Kiln Hardwood Charcoal',
    category: 'resource',
    weight: 0.45,
    description: 'Clean-burning charred timber used by smelters and smiths in place of raw coal seams.',
  },
  lime_mortar: {
    id: 'lime_mortar',
    name: 'Slaked Lime Mortar',
    category: 'resource',
    weight: 0.75,
    description: 'Kiln-slaked stone and river-clay binder required by stonemasons to set walls and roofs.',
  },
  clay_roof_tile: {
    id: 'clay_roof_tile',
    name: 'Terracotta Roof Tiles',
    category: 'resource',
    weight: 0.7,
    description: 'Curved kiln-fired clay roof tiles weatherproofing brick and stone cottages.',
  },
  iron_hardware: {
    id: 'iron_hardware',
    name: 'Forged Nails & Hinges',
    category: 'resource',
    weight: 0.6,
    description: 'Smithed iron hinges, nails, and clasps required by joiners for doors, gates, chests, and cupboards.',
  },
  barley_loaf: {
    id: 'barley_loaf',
    name: 'Rustic Barley Loaf',
    category: 'consumable',
    weight: 0.4,
    description: 'Dense peasant hearth loaf baked from barley and wheat flour. Restores 28 HP, 44 Food & 16 Warmth.',
    healHp: 28,
    restoreFood: 44,
    restoreWarmth: 16,
    perishDays: 7,
  },
  honey_cake: {
    id: 'honey_cake',
    name: 'Glazed Honey Feast Cake',
    category: 'consumable',
    weight: 0.35,
    description: 'Sweet oven-baked cake drizzled with wildflower honey. Restores 44 HP, 46 Food, 28 Stamina & 18 Warmth.',
    healHp: 44,
    restoreFood: 46,
    restoreStamina: 28,
    restoreWarmth: 18,
    perishDays: 10,
  },
  hardtack: {
    id: 'hardtack',
    name: 'Twice-Baked Hardtack',
    category: 'consumable',
    weight: 0.3,
    description: 'Dry campaign biscuit baked crisp so it lasts 45 days on caravans and winter marches.',
    healHp: 16,
    restoreFood: 38,
    perishDays: 45,
  },
  churned_butter: {
    id: 'churned_butter',
    name: 'Salted Cask Butter',
    category: 'consumable',
    weight: 0.3,
    description: 'Creamy farmstead butter churned in oak casks. Restores 14 HP & 24 Food.',
    healHp: 14,
    restoreFood: 24,
    perishDays: 8,
  },
  spiced_sausage: {
    id: 'spiced_sausage',
    name: 'Garlic Pork Sausage',
    category: 'consumable',
    weight: 0.4,
    description: 'Seasoned domestic pork-and-lard links cured over oak smoke. Restores 38 HP, 58 Food & 18 Warmth.',
    healHp: 38,
    restoreFood: 58,
    restoreWarmth: 18,
    perishDays: 18,
  },
  boar_sausage: {
    id: 'boar_sausage',
    name: 'Wild Boar Link Sausage',
    category: 'consumable',
    weight: 0.45,
    description: 'Hearty sunleaf-spiced wild boar sausage cured over hickory smoke. Restores 40 HP, 62 Food & 20 Warmth.',
    healHp: 40,
    restoreFood: 62,
    restoreWarmth: 20,
    perishDays: 18,
  },
  boar_pasty: {
    id: 'boar_pasty',
    name: 'Savory Boar Pie',
    category: 'consumable',
    weight: 0.6,
    description: 'Thick-crusted tavern pie filled with braised wild boar and garlic. Restores 54 HP, 74 Food & 36 Warmth.',
    healHp: 54,
    restoreFood: 74,
    restoreWarmth: 36,
    perishDays: 5.0,
  },
  pork_pie: {
    id: 'pork_pie',
    name: 'Crusty Village Pork Pie',
    category: 'consumable',
    weight: 0.55,
    description: 'Golden glazed shortcrust pie baked with seasoned village pork. Restores 50 HP, 70 Food & 32 Warmth.',
    healHp: 50,
    restoreFood: 70,
    restoreWarmth: 32,
    perishDays: 5.0,
  },
  grain_pottage: {
    id: 'grain_pottage',
    name: 'Hearth Barley Pottage',
    category: 'consumable',
    weight: 0.5,
    description: 'Simmered pot of barley, winter cabbage, and garlic. Restores 34 HP, 56 Food & 34 Warmth.',
    healHp: 34,
    restoreFood: 56,
    restoreWarmth: 34,
    perishDays: 4,
  },
  cookbook_bakery: {
    id: 'cookbook_bakery',
    name: "Guild Baker's Cookbook",
    category: 'consumable',
    weight: 0.4,
    description: 'Illustrated parchment cookbook. Use to learn Barley Loaf, Honey Cake, Berry Galette, Cheese Pasty & Meat Pies.',
    unlocksRecipeIds: ['r_barley_loaf', 'r_honey_cake', 'r_berry_tart', 'r_cheese_pastry', 'r_meat_pie', 'r_venison_pasty', 'r_boar_pasty', 'r_pork_pie'],
  },
  manual_brewing: {
    id: 'manual_brewing',
    name: "Cooper & Brewer's Ledger",
    category: 'consumable',
    weight: 0.4,
    description: 'Monastic cellar ledger. Use to unlock Hopped Tavern Ale, Golden Mead, Spiced Metheglin & Berry Cider.',
    unlocksRecipeIds: ['r_tavern_ale', 'r_honey_mead', 'r_spiced_mead', 'r_berry_cider'],
  },
  herbal_compendium: {
    id: 'herbal_compendium',
    name: 'Monastic Herbal Compendium',
    category: 'consumable',
    weight: 0.4,
    description: 'Botanical codex. Use to unlock Chamomile Tea, Willow Draught, Yarrow Poultice, Lavender Perfume & Chirurgeon Tonics.',
    unlocksRecipeIds: [
      'r_chamomile_tea',
      'r_willow_draught',
      'r_yarrow_poultice',
      'r_lavender_perfume',
      'r_chirurgeon_poultice',
      'r_antidote_tonic',
    ],
  },
  smithing_codex: {
    id: 'smithing_codex',
    name: 'Master Builder & Ironwright Codex',
    category: 'consumable',
    weight: 0.4,
    description: 'Guild architectural manual. Use to learn Iron Snare Traps, Storm Lanterns, Slate Roofs, Town Gates & Sentry Towers.',
    unlocksRecipeIds: ['r_hunting_trap', 'r_iron_lantern', 'r_stone_roof', 'r_slate_roof', 'r_town_gate', 'r_tower'],
  },
  wild_apple: {
    id: 'wild_apple',
    name: 'Orchard Wild Apple',
    category: 'consumable',
    weight: 0.25,
    description: 'Crisp russet-red apple plucked from woodland orchard trees. Restores 10 HP & 18 Food. Keeps ~9 days.',
    healHp: 10,
    restoreFood: 18,
    perishDays: 9,
  },
  juniper_berry: {
    id: 'juniper_berry',
    name: 'Boreal Juniper Berries',
    category: 'consumable',
    weight: 0.15,
    description: 'Resinous indigo berries foraged in northern snow-woods. Restores 8 HP, 12 Food & 8 Warmth.',
    healHp: 8,
    restoreFood: 12,
    restoreWarmth: 8,
    perishDays: 14,
  },
  frostbloom_herb: {
    id: 'frostbloom_herb',
    name: 'Frostbloom Blossom',
    category: 'resource',
    weight: 0.15,
    description: 'Ice-petaled alpine flower harvested in Frostfang Reach. Brewed into warming and restorative tonics.',
  },
  lotus_petal: {
    id: 'lotus_petal',
    name: 'Thornmire Bog Lotus',
    category: 'resource',
    weight: 0.15,
    description: 'Fragrant fen blossom prized by monastic apothecaries for clarity elixirs.',
  },
  saffron_threads: {
    id: 'saffron_threads',
    name: 'Highland Saffron',
    category: 'resource',
    weight: 0.1,
    description: 'Precious crimson crocus stigmas gathered on Suncrest terraces for gilded breads and royal stews.',
  },
  ember_frond: {
    id: 'ember_frond',
    name: 'Ashen Ember Frond',
    category: 'resource',
    weight: 0.2,
    description: 'Heat-kissed fern frond growing near basalt vents. Infuses warming salves and arcane oils.',
  },
  blood_thistle: {
    id: 'blood_thistle',
    name: 'Blood Thistle',
    category: 'resource',
    weight: 0.15,
    description: 'Thorny crimson weed native to the Ashen Marches. Potent in apothecary draughts.',
  },
  birch_bark: {
    id: 'birch_bark',
    name: 'Silver Birch Bark',
    category: 'resource',
    weight: 0.3,
    description: 'Oily white bark stripped from silver birch trunks. Burns cleanly and strengthens tanning vats.',
  },
  baked_apple: {
    id: 'baked_apple',
    name: 'Honey-Baked Apple',
    category: 'consumable',
    weight: 0.35,
    description: 'Orchard apple roasted in stoneware with sweet honey. Restores 28 HP, 38 Food & 24 Warmth.',
    healHp: 28,
    restoreFood: 38,
    restoreWarmth: 24,
    perishDays: 6,
  },
  frostbloom_tonic: {
    id: 'frostbloom_tonic',
    name: 'Frostbloom Warming Tonic',
    category: 'consumable',
    weight: 0.3,
    description: 'Alchemical alpine cordial that chases away frostbite. Restores 42 HP, 28 Mana & 48 Warmth.',
    healHp: 42,
    restoreMana: 28,
    restoreWarmth: 48,
  },
  saffron_loaf: {
    id: 'saffron_loaf',
    name: 'Royal Saffron Bread',
    category: 'consumable',
    weight: 0.5,
    description: 'Fragrant golden boule baked with highland saffron. Restores 46 HP, 66 Food & 22 Warmth.',
    healHp: 46,
    restoreFood: 66,
    restoreWarmth: 22,
    perishDays: 7,
  },
  lotus_elixir: {
    id: 'lotus_elixir',
    name: 'Cloister Lotus Elixir',
    category: 'consumable',
    weight: 0.3,
    description: 'Clarified fen lotus distillate. Restores 36 HP & 56 Mana.',
    healHp: 36,
    restoreMana: 56,
  },
  juniper_cordial: {
    id: 'juniper_cordial',
    name: 'Spiced Juniper Cordial',
    category: 'consumable',
    weight: 0.45,
    description: 'Aged boreal juniper cordial steeped in oak casks. Restores 32 HP, 26 Food & 40 Warmth.',
    healHp: 32,
    restoreFood: 26,
    restoreWarmth: 40,
  },
  snowball: {
    id: 'snowball',
    name: 'Packed Snowball',
    category: 'resource',
    weight: 0.2,
    description: 'Dense packed winter snow cleared with a shovel. Cools feverish brews or chills marsh tonics.',
  },
  // Mythical Creature Drops & Refined Mythic Materials
  mana_gel: {
    id: 'mana_gel',
    name: 'Azure Mana Gel',
    category: 'resource',
    weight: 0.25,
    description: 'Quivering luminous slime gel humming with raw aether. Dropped by Azure Mana Slimes for elixirs, sweets, and arcane infusions.',
  },
  wyvern_scale: {
    id: 'wyvern_scale',
    name: 'Frost Wyvern Scale',
    category: 'resource',
    weight: 0.9,
    description: 'Razor-edged glacial plate shed by Frostfang Wyverns. Wards off bitter cold in modular armor and hearty broths.',
  },
  basilisk_fang: {
    id: 'basilisk_fang',
    name: 'Basilisk Venom Fang',
    category: 'resource',
    weight: 0.45,
    description: 'Hollow emerald-stained fang from a Fen Basilisk. Prized for venomous blades, bolts, and potent antivenoms.',
  },
  griffin_feather: {
    id: 'griffin_feather',
    name: 'Suncrest Griffin Plume',
    category: 'resource',
    weight: 0.15,
    description: 'Gilded wind-blessed flight feather from a Suncrest Griffin. Lightens modular gear and fletches swift arrows.',
  },
  phoenix_ash: {
    id: 'phoenix_ash',
    name: 'Radiant Phoenix Ash',
    category: 'resource',
    weight: 0.2,
    description: 'Warm, ever-glowing cinders left by an Ashen Phoenix. Echoes Aurelion’s fire in legendary elixirs and solar-forged steel.',
  },
  fae_crystal: {
    id: 'fae_crystal',
    name: 'Sylvan Fae Crystal',
    category: 'resource',
    weight: 0.35,
    description: 'Heart-gem of an awakened Sylvan Dryad pulsing with living emerald mana. Shapes fae alloys, runestones, and nectar mead.',
  },
  mythril_ingot: {
    id: 'mythril_ingot',
    name: 'Fae-Tempered Alloy',
    category: 'resource',
    weight: 1.7,
    description: 'Featherlight silver-steel alloy smelted with Sylvan Fae Crystal. Excels in masterwork weapons and radiant armor.',
  },
  dragonscale_leather: {
    id: 'dragonscale_leather',
    name: 'Scale-Bound Leather',
    category: 'resource',
    weight: 1.4,
    description: 'Supple cured leather laminated with Frost Wyvern scales and mana gel. Exceptional defense without heavy plate clank.',
  },
  // Mythical & Medieval Culinary, Alchemy & Brewing Recipes
  mana_slime_jelly: {
    id: 'mana_slime_jelly',
    name: 'Crystallized Mana Jelly',
    category: 'consumable',
    weight: 0.3,
    description: 'Chilled blue jelly sweetened with forest berries and honey. Restores 24 HP, 44 Mana & 26 Food.',
    healHp: 24,
    restoreMana: 44,
    restoreFood: 26,
    perishDays: 9,
  },
  aether_draught: {
    id: 'aether_draught',
    name: 'Aether Surge Draught',
    category: 'consumable',
    weight: 0.3,
    description: 'Distilled mana gel, fae crystal, and bog lotus in a stoppered flask. Restores 50 HP & 95 Mana.',
    healHp: 50,
    restoreMana: 95,
  },
  phoenix_elixir: {
    id: 'phoenix_elixir',
    name: 'Elixir of the Rising Ember',
    category: 'consumable',
    weight: 0.35,
    description: 'Golden-crimson draft infused with Radiant Phoenix Ash. Restores 115 HP, 70 Mana & 75 Warmth.',
    healHp: 115,
    restoreMana: 70,
    restoreWarmth: 75,
  },
  basilisk_antivenom: {
    id: 'basilisk_antivenom',
    name: 'Basilisk Antivenom',
    category: 'consumable',
    weight: 0.25,
    description: 'Purified venom-derived apothecary draught tempered with yarrow and chamomile. Restores 62 HP & 24 Mana.',
    healHp: 62,
    restoreMana: 24,
  },
  wyvern_broth: {
    id: 'wyvern_broth',
    name: 'Frostfang Wyvern Broth',
    category: 'consumable',
    weight: 0.6,
    description: 'Slow-simmered alpine stew steeped over a shimmering wyvern scale. Restores 58 HP, 54 Food & 68 Warmth.',
    healHp: 58,
    restoreFood: 54,
    restoreWarmth: 68,
    perishDays: 6,
  },
  apple_tart: {
    id: 'apple_tart',
    name: 'Orchard Apple Tart',
    category: 'consumable',
    weight: 0.45,
    description: 'Flaky butter pastry filled with honey-glazed orchard apples. Restores 44 HP, 62 Food & 20 Warmth.',
    healHp: 44,
    restoreFood: 62,
    restoreWarmth: 20,
    perishDays: 6,
  },
  mushroom_pie: {
    id: 'mushroom_pie',
    name: 'Forager’s Mushroom Pie',
    category: 'consumable',
    weight: 0.5,
    description: 'Savory hearth-baked crust bursting with glowcap mushrooms and egg custard. Restores 40 HP, 56 Food & 32 Mana.',
    healHp: 40,
    restoreFood: 56,
    restoreMana: 32,
    perishDays: 6,
  },
  shepherds_stew: {
    id: 'shepherds_stew',
    name: 'Heartlands Shepherd’s Stew',
    category: 'consumable',
    weight: 0.65,
    description: 'Thick village cauldron stew of tender mutton, winter cabbage, and pearl barley. Restores 48 HP, 72 Food & 42 Warmth.',
    healHp: 48,
    restoreFood: 72,
    restoreWarmth: 42,
    perishDays: 5,
  },
  berry_jam: {
    id: 'berry_jam',
    name: 'Sweet Berry Jam',
    category: 'consumable',
    weight: 0.45,
    description: 'Sealed stoneware crock of wild berries simmered down in golden honey. Keeps long and restores 26 HP & 46 Food.',
    healHp: 26,
    restoreFood: 46,
    perishDays: 18,
  },
  fae_nectar_mead: {
    id: 'fae_nectar_mead',
    name: 'Fae-Nectar Mead',
    category: 'consumable',
    weight: 0.5,
    description: 'Luminous emerald-gold mead fermented with fae crystal and lotus petals. Restores 56 HP, 64 Mana & 30 Warmth.',
    healHp: 56,
    restoreMana: 64,
    restoreWarmth: 30,
  },
  ember_spiced_ale: {
    id: 'ember_spiced_ale',
    name: 'Ember-Spiced Ale',
    category: 'consumable',
    weight: 0.5,
    description: 'Tavern ale warmed with Ashen Ember Fronds and crushed juniper. Restores 38 HP, 32 Food & 58 Warmth.',
    healHp: 38,
    restoreFood: 32,
    restoreWarmth: 58,
  },
  smoked_cheese_wheel: {
    id: 'smoked_cheese_wheel',
    name: 'Smoked Farmstead Cheese',
    category: 'consumable',
    weight: 0.5,
    description: 'Oak-smoked golden cheese rind that travels well on long frontier expeditions. Restores 30 HP & 54 Food.',
    healHp: 30,
    restoreFood: 54,
    perishDays: 16,
  },
  trail_mix: {
    id: 'trail_mix',
    name: 'Ranger’s Trail Mix',
    category: 'consumable',
    weight: 0.25,
    description: 'Quick hand-packed pouch of crushed wild berries and sliced orchard apple. Restores 16 HP & 30 Food.',
    healHp: 16,
    restoreFood: 30,
    perishDays: 10,
  },
  blade_whetstone: {
    id: 'blade_whetstone',
    name: 'Tempered Blade Whetstone',
    category: 'consumable',
    weight: 0.35,
    description: 'Fine-grit oiled honing stone. Restores +25 Weapon Durability and grants Honed Edge (+18% Weapon DMG, +6% Crit, +2 Might) for 3m.',
  },
  ember_blade_oil: {
    id: 'ember_blade_oil',
    name: 'Ashen Ember Blade Oil',
    category: 'consumable',
    weight: 0.3,
    description: 'Resinous fire-oil rubbed onto steel. Restores 24 Warmth, +15 Weapon Durability, and grants Honed Edge + Hearth Warmth for 3m.',
    restoreWarmth: 24,
  },
  ironbark_draught: {
    id: 'ironbark_draught',
    name: 'Ironbark Ward Tonic',
    category: 'consumable',
    weight: 0.35,
    description: 'Bitter bark decoction that hardens flesh and guard. Restores 35 HP and grants Ironbark Ward (+10 Defense, +15 Max HP, -12% Incoming DMG) for 3m.',
    healHp: 35,
  },
  starlight_philter: {
    id: 'starlight_philter',
    name: 'Glowcap Clarity Philter',
    category: 'consumable',
    weight: 0.3,
    description: 'Silver-blue distillation of cave spores and lotus nectar. Restores 22 HP, 65 Mana, and grants Arcane Clarity (+6 Arcana, +25% Regen, -15% Spell Cost) for 3m.',
    healHp: 22,
    restoreMana: 65,
  },
  hunters_cordial: {
    id: 'hunters_cordial',
    name: "Staghorn Hunter's Cordial",
    category: 'consumable',
    weight: 0.35,
    description: 'Brisk spiced juniper-and-sunleaf tonic. Restores 60 Stamina, 24 Food, 20 Warmth, and grants Ranger’s Stride (+3 Agility, +14 Speed, +18% Regen) for 3m.',
    restoreFood: 24,
    restoreWarmth: 20,
    restoreStamina: 60,
  },
  travellers_hard_ration: {
    id: 'travellers_hard_ration',
    name: 'Wax-Sealed Waybread Pack',
    category: 'consumable',
    weight: 0.4,
    description: 'Beeswax-wrapped hardtack and cured jerky made for frontier campaigns. Keeps 35 days; restores 42 HP, 74 Food, 35 Stamina & 18 Warmth.',
    healHp: 42,
    restoreFood: 74,
    restoreWarmth: 18,
    restoreStamina: 35,
    perishDays: 35,
  },
  spiced_berry_wine: {
    id: 'spiced_berry_wine',
    name: 'Suncrest Mulled Wine',
    category: 'consumable',
    weight: 0.5,
    description: 'Warm saffron-steeped tavern vintage. Restores 44 HP, 28 Mana, 48 Warmth, and grants Tavern Revelry (+3 Might, +2 Arcana, +15% XP).',
    healHp: 44,
    restoreMana: 28,
    restoreWarmth: 48,
  },
  suncrest_roast: {
    id: 'suncrest_roast',
    name: 'Saffron-Glazed Feast Roast',
    category: 'consumable',
    weight: 0.65,
    description: 'Golden honey-basted roast spiced with rare saffron. Restores 64 HP, 78 Food, 38 Warmth, 25 Stamina, and grants Tavern Revelry.',
    healHp: 64,
    restoreFood: 78,
    restoreWarmth: 38,
    restoreStamina: 25,
    perishDays: 5,
  },
  smoked_venison_sausage: {
    id: 'smoked_venison_sausage',
    name: 'Garlic Venison Links',
    category: 'consumable',
    weight: 0.45,
    description: 'Savory hardwood-smoked stag links studded with garlic. Keeps 18 days; restores 46 HP, 66 Food, 20 Warmth & 18 Stamina.',
    healHp: 46,
    restoreFood: 66,
    restoreWarmth: 20,
    restoreStamina: 18,
    perishDays: 18,
  },
  salve_bandage: {
    id: 'salve_bandage',
    name: 'Honeyed Field Dressing',
    category: 'consumable',
    weight: 0.25,
    description: 'Quick-wrapping linen bandage steeped in sunleaf and raw honey. Fast field use: restores 72 HP & 22 Stamina.',
    healHp: 72,
    restoreStamina: 22,
  },
  boat_rowboat: {
    id: 'boat_rowboat',
    name: 'Oak Timber Rowboat',
    category: 'tool',
    weight: 6.5,
    description: 'Clinker-built oak skiff with ash oars. Use near water or a wharf to launch, board ([E]/[V]), and row coastal waters.',
  },
  boat_longship: {
    id: 'boat_longship',
    name: 'Nordic Pine Longship',
    category: 'tool',
    weight: 9.0,
    description: 'Swift dragon-prowed galley built for Frostfang fjords and rough seas. Faster ocean speed & sturdy hull.',
  },
  boat_cog: {
    id: 'boat_cog',
    name: 'Guild Merchant Cog',
    category: 'tool',
    weight: 11.0,
    description: 'Broad-beamed square-rigged medieval carrack flying your faction banner. Built for long coastal voyages.',
  },
  ...Object.fromEntries(
    Object.values(LANGUAGE_STUDY_ITEMS).map((book) => [
      book.id,
      {
        id: book.id,
        name: book.name,
        category: 'consumable' as const,
        weight: book.weight,
        description: book.description,
      },
    ])
  ),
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
  | 'mason_bench'
  | 'tanning_vat'
  | 'loom_bench'
  | 'butcher_block'
  | 'smoke_rack'
  | 'drying_rack'
  | 'salting_barrel'
  | 'brewing_vat'
  | 'apiary'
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
  // Hand-Assembled Field Camps & Starter Benches (realistic bare-handed builds)
  { id: 'r_campfire', outputId: 'campfire', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 3 }] },
  { id: 'r_smelter', outputId: 'smelter', outputCount: 1, category: 'stations', ingredients: [{ id: 'stone', count: 8 }, { id: 'wood', count: 3 }] },
  { id: 'r_carpenter_bench', outputId: 'carpenter_bench', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 6 }, { id: 'stone', count: 2 }] },
  { id: 'r_smoke_rack', outputId: 'smoke_rack', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 1 }] },
  { id: 'r_drying_rack', outputId: 'drying_rack', outputCount: 1, category: 'stations', ingredients: [{ id: 'wood', count: 3 }, { id: 'flax_fiber', count: 1 }] },

  // Refined Workstations (must be built at Carpenter Bench, Stonemason Bench, Forge, or Apothecary)
  { id: 'r_mason_bench', outputId: 'mason_bench', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 5 }, { id: 'stone', count: 3 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_bakery_oven', outputId: 'bakery_oven', outputCount: 1, category: 'stations', station: 'mason_bench', ingredients: [{ id: 'stone', count: 6 }, { id: 'river_clay', count: 4 }, { id: 'wood', count: 2 }] },
  { id: 'r_forge', outputId: 'forge', outputCount: 1, category: 'stations', station: 'mason_bench', ingredients: [{ id: 'stone', count: 6 }, { id: 'iron_ore', count: 4 }] },
  { id: 'r_anvil', outputId: 'anvil', outputCount: 1, category: 'stations', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 3 }, { id: 'stone', count: 4 }] },
  { id: 'r_mill', outputId: 'mill', outputCount: 1, category: 'stations', station: 'mason_bench', ingredients: [{ id: 'wood', count: 8 }, { id: 'stone', count: 6 }] },
  { id: 'r_loom_bench', outputId: 'loom_bench', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'flax_fiber', count: 2 }] },
  { id: 'r_tanning_vat', outputId: 'tanning_vat', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 5 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_brewing_vat', outputId: 'brewing_vat', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'copper_ingot', count: 2 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_apiary', outputId: 'apiary', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'reeds', count: 4 }] },
  { id: 'r_butcher_block', outputId: 'butcher_block', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_salting_barrel', outputId: 'salting_barrel', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_apothecary_bench', outputId: 'apothecary_bench', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'stone', count: 2 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_mirror', outputId: 'mirror', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_groomer', outputId: 'beast_groomer', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_altar', outputId: 'alchemy_altar', outputCount: 1, category: 'stations', station: 'apothecary_bench', requiredBlueprint: 'bp_arcane_alchemy', ingredients: [{ id: 'stone', count: 5 }, { id: 'runestone', count: 2 }] },
  { id: 'r_deed_sign', outputId: 'deed_sign', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_profession_sign', outputId: 'profession_sign', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 1 }] },

  // Smelter & Kiln Recipes
  { id: 'r_charcoal', outputId: 'charcoal', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_charcoal_pine', outputId: 'charcoal', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'softwood_pine', count: 3 }] },
  { id: 'r_smelt_copper', outputId: 'copper_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'copper_ore', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smelt_bronze', outputId: 'bronze_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'copper_ingot', count: 2 }, { id: 'charcoal', count: 1 }] },
  { id: 'r_smelt_bronze_ore', outputId: 'bronze_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'copper_ore', count: 2 }, { id: 'stone', count: 1 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_smelt_iron', outputId: 'iron_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'wood', count: 2 }] },
  { id: 'r_smelt_iron_charcoal', outputId: 'iron_ingot', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'charcoal', count: 1 }] },
  { id: 'r_smelt_iron_coal', outputId: 'iron_ingot', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ore', count: 2 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_smelt_steel_coal', outputId: 'steel_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_smelt_steel_charcoal', outputId: 'steel_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'charcoal', count: 2 }] },
  { id: 'r_smelt_silver', outputId: 'silver_ingot', outputCount: 2, category: 'survival', station: 'smelter', ingredients: [{ id: 'silver_ore', count: 2 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_fire_brick', outputId: 'fired_brick', outputCount: 4, category: 'defense', station: 'smelter', ingredients: [{ id: 'river_clay', count: 3 }, { id: 'coal_ore', count: 1 }] },
  { id: 'r_fire_brick_charcoal', outputId: 'fired_brick', outputCount: 4, category: 'defense', station: 'smelter', ingredients: [{ id: 'river_clay', count: 3 }, { id: 'charcoal', count: 1 }] },
  { id: 'r_lime_mortar', outputId: 'lime_mortar', outputCount: 4, category: 'defense', station: 'smelter', ingredients: [{ id: 'stone', count: 2 }, { id: 'river_clay', count: 1 }] },
  { id: 'r_clay_roof_tile', outputId: 'clay_roof_tile', outputCount: 4, category: 'defense', station: 'smelter', ingredients: [{ id: 'river_clay', count: 3 }, { id: 'wood', count: 1 }] },
  { id: 'r_ceramic_crock', outputId: 'ceramic_crock', outputCount: 3, category: 'survival', station: 'smelter', ingredients: [{ id: 'river_clay', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smelt_rune', outputId: 'runesteel_ingot', outputCount: 1, category: 'survival', station: 'smelter', requiredBlueprint: 'bp_runesteel', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 2 }, { id: 'wood', count: 2 }] },
  { id: 'r_smelt_rune_silver', outputId: 'runesteel_ingot', outputCount: 2, category: 'survival', station: 'smelter', requiredBlueprint: 'bp_runesteel', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'silver_ingot', count: 1 }, { id: 'runestone', count: 2 }, { id: 'coal_ore', count: 1 }] },

  // Millstone Recipes
  { id: 'r_mill_grain', outputId: 'fine_flour', outputCount: 3, category: 'farming', station: 'mill', ingredients: [{ id: 'wheat_grain', count: 2 }] },
  { id: 'r_mill_barley', outputId: 'fine_flour', outputCount: 2, category: 'farming', station: 'mill', ingredients: [{ id: 'barley_grain', count: 2 }] },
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

  // Bark Tanning Vat (Hides, Pelts & Leatherwork)
  { id: 'r_cure_leather', outputId: 'cured_leather', outputCount: 2, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'raw_hide', count: 2 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_cure_pelt', outputId: 'cured_leather', outputCount: 2, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'wolf_pelt', count: 1 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_pelt_mat', outputId: 'pelt_mat', outputCount: 1, category: 'defense', station: 'tanning_vat', ingredients: [{ id: 'wolf_pelt', count: 1 }, { id: 'cured_leather', count: 1 }] },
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

  // Weaver's Loom & Tailor Bench (Spinning, Weaving, Bandages, Bedding & Cloth Armor)
  { id: 'r_weave_cloth', outputId: 'woven_cloth', outputCount: 1, category: 'survival', station: 'loom_bench', ingredients: [{ id: 'wool', count: 2 }] },
  { id: 'r_spin_flax', outputId: 'woven_cloth', outputCount: 1, category: 'survival', station: 'loom_bench', ingredients: [{ id: 'flax_fiber', count: 3 }] },
  { id: 'r_linen_bandage', outputId: 'linen_bandage', outputCount: 2, category: 'alchemy', station: 'loom_bench', ingredients: [{ id: 'woven_cloth', count: 1 }] },
  { id: 'r_rush_mat', outputId: 'rush_mat', outputCount: 1, category: 'defense', ingredients: [{ id: 'reeds', count: 3 }, { id: 'flax_fiber', count: 1 }] },
  { id: 'r_rush_mat_loom', outputId: 'rush_mat', outputCount: 2, category: 'defense', station: 'loom_bench', ingredients: [{ id: 'reeds', count: 2 }, { id: 'flax_fiber', count: 1 }] },
  { id: 'r_woven_rug', outputId: 'woven_rug', outputCount: 1, category: 'defense', station: 'loom_bench', ingredients: [{ id: 'woven_cloth', count: 2 }] },
  { id: 'r_bedroll', outputId: 'bedroll', outputCount: 1, category: 'defense', station: 'loom_bench', ingredients: [{ id: 'wood', count: 2 }, { id: 'woven_cloth', count: 2 }] },
  {
    id: 'r_quilted_gambeson',
    outputId: 'quilted_gambeson',
    outputCount: 1,
    category: 'survival',
    station: 'loom_bench',
    ingredients: [{ id: 'woven_cloth', count: 3 }, { id: 'flax_fiber', count: 2 }],
    outputArmor: {
      name: 'Quilted Linen Gambeson',
      slot: 'chest',
      material: 'wood',
      defense: 5,
      hpBonus: 14,
      warmthBonus: 16,
      stealthBonus: 1,
      sprite: SPRITE_CHESTPLATE,
    },
  },
  {
    id: 'r_padded_coif',
    outputId: 'padded_coif',
    outputCount: 1,
    category: 'survival',
    station: 'loom_bench',
    ingredients: [{ id: 'woven_cloth', count: 2 }, { id: 'wool', count: 1 }],
    outputArmor: {
      name: 'Padded Linen Coif',
      slot: 'helm',
      material: 'wood',
      defense: 3,
      hpBonus: 8,
      warmthBonus: 10,
      stealthBonus: 1,
      sprite: SPRITE_HELM,
    },
  },

  // Hand-Craftable Medieval Field Woodwork, Leather Straps, Torches, Arrows & Survival
  { id: 'r_split_pine', outputId: 'wood', outputCount: 2, category: 'survival', ingredients: [{ id: 'softwood_pine', count: 1 }] },
  { id: 'r_split_ironwood', outputId: 'wood', outputCount: 3, category: 'survival', ingredients: [{ id: 'ironwood_log', count: 1 }] },
  { id: 'r_leather_straps_hand', outputId: 'leather_straps', outputCount: 2, category: 'survival', ingredients: [{ id: 'cured_leather', count: 1 }] },
  { id: 'r_leather_straps_vat', outputId: 'leather_straps', outputCount: 4, category: 'survival', station: 'tanning_vat', ingredients: [{ id: 'cured_leather', count: 1 }] },
  { id: 'r_torch', outputId: 'torch_post', outputCount: 2, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'stone', count: 1 }] },
  { id: 'r_resin_torch', outputId: 'torch_post', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'pine_resin', count: 1 }] },
  { id: 'r_tallow_torch', outputId: 'torch_post', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 2 }, { id: 'animal_fat', count: 1 }] },
  { id: 'r_bone_arrows', outputId: 'arrow_bundle', outputCount: 8, category: 'survival', ingredients: [{ id: 'wood', count: 2 }, { id: 'bone_shard', count: 2 }] },
  { id: 'r_fang_arrows', outputId: 'arrow_bundle', outputCount: 14, category: 'survival', ingredients: [{ id: 'wood', count: 2 }, { id: 'fang_trophy', count: 1 }, { id: 'feathers', count: 1 }] },
  { id: 'r_rod', outputId: 'fishing_rod', outputCount: 1, category: 'tools', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_dirt_path', outputId: 'dirt_path', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 1 }, { id: 'stone', count: 1 }] },
  { id: 'r_wood_fence', outputId: 'wood_fence', outputCount: 4, category: 'defense', ingredients: [{ id: 'wood', count: 3 }] },
  // Dressed masonry & heavy fortified timber moved to proper workbenches
  { id: 'r_cobble_path', outputId: 'cobble_path', outputCount: 4, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'stone', count: 3 }] },
  { id: 'r_wood_palisade', outputId: 'wood_palisade', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_stronghold_banner', outputId: 'stronghold_banner', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }, { id: 'woven_cloth', count: 1 }] },

  // Forge Tools, Hardware, Traps, Lighting & Metal Ammo (requires smelted ingots, never raw ore)
  { id: 'r_iron_hardware', outputId: 'iron_hardware', outputCount: 4, category: 'survival', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 1 }, { id: 'charcoal', count: 1 }] },
  { id: 'r_iron_hardware_wood', outputId: 'iron_hardware', outputCount: 3, category: 'survival', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_axe', outputId: 'axe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_copper_axe', outputId: 'axe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 2 }] },
  { id: 'r_pickaxe', outputId: 'pickaxe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 2 }] },
  { id: 'r_copper_pick', outputId: 'pickaxe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'copper_ingot', count: 2 }] },
  { id: 'r_shovel', outputId: 'shovel', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hammer', outputId: 'repair_hammer', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hoe', outputId: 'hoe', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_sickle', outputId: 'sickle', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'wood', count: 1 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_hunting_trap', outputId: 'hunting_trap', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_repair_kit', outputId: 'repair_kit', outputCount: 1, category: 'tools', station: 'forge', ingredients: [{ id: 'cured_leather', count: 1 }, { id: 'iron_hardware', count: 1 }, { id: 'stone', count: 1 }] },
  { id: 'r_arrows', outputId: 'arrow_bundle', outputCount: 12, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_fletched_arrows', outputId: 'arrow_bundle', outputCount: 16, category: 'survival', station: 'forge', ingredients: [{ id: 'softwood_pine', count: 1 }, { id: 'feathers', count: 2 }, { id: 'copper_ingot', count: 1 }] },
  { id: 'r_bolts', outputId: 'bolt_bundle', outputCount: 10, category: 'survival', station: 'forge', ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_candelabra', outputId: 'candelabra', outputCount: 1, category: 'defense', station: 'forge', ingredients: [{ id: 'copper_ingot', count: 1 }, { id: 'animal_fat', count: 2 }] },
  { id: 'r_candelabra_wax', outputId: 'candelabra', outputCount: 1, category: 'defense', station: 'forge', ingredients: [{ id: 'copper_ingot', count: 1 }, { id: 'beeswax_candle', count: 2 }] },
  { id: 'r_iron_lantern', outputId: 'iron_lantern', outputCount: 1, category: 'defense', station: 'forge', ingredients: [{ id: 'iron_ingot', count: 1 }, { id: 'iron_hardware', count: 1 }, { id: 'beeswax_candle', count: 1 }] },

  // Carpenter & Joiner Bench: Timber Walls, Shingles, Bridges, Doors & Furnishings
  { id: 'r_wood_wall', outputId: 'wood_wall', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_wood_roof', outputId: 'wood_roof', outputCount: 4, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_floor', outputId: 'wood_floor', outputCount: 4, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 2 }] },
  { id: 'r_wood_bridge', outputId: 'wood_bridge', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_pen_gate', outputId: 'pen_gate', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }, { id: 'copper_ingot', count: 1 }] },
  { id: 'r_gate', outputId: 'gate_closed', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_door', outputId: 'door', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_stairs', outputId: 'stairs_up', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }] },
  { id: 'r_bed', outputId: 'bed', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'woven_cloth', count: 2 }] },
  { id: 'r_wood_table', outputId: 'wood_table', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }] },
  { id: 'r_oak_bench', outputId: 'oak_bench', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 3 }] },
  { id: 'r_oak_stool', outputId: 'oak_stool', outputCount: 2, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 2 }] },
  { id: 'r_cupboard', outputId: 'cupboard', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 5 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_bookshelf', outputId: 'bookshelf', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 5 }, { id: 'reeds', count: 2 }] },
  { id: 'r_chest', outputId: 'chest', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_market_stall', outputId: 'market_stall', outputCount: 1, category: 'stations', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'woven_cloth', count: 2 }] },
  { id: 'r_weapon_rack', outputId: 'weapon_rack', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 4 }, { id: 'iron_ingot', count: 1 }] },
  { id: 'r_grain_sacks', outputId: 'grain_sacks', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'woven_cloth', count: 1 }, { id: 'wheat_grain', count: 2 }] },
  { id: 'r_raven_coop', outputId: 'raven_coop', outputCount: 1, category: 'defense', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 6 }, { id: 'stone', count: 3 }, { id: 'feathers', count: 2 }] },
  { id: 'r_boat_rowboat', outputId: 'boat_rowboat', outputCount: 1, category: 'tools', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 12 }, { id: 'pine_resin', count: 3 }, { id: 'iron_hardware', count: 2 }] },
  { id: 'r_boat_longship', outputId: 'boat_longship', outputCount: 1, category: 'tools', station: 'carpenter_bench', ingredients: [{ id: 'softwood_pine', count: 16 }, { id: 'pine_resin', count: 5 }, { id: 'woven_cloth', count: 4 }, { id: 'iron_ingot', count: 3 }] },
  { id: 'r_boat_cog', outputId: 'boat_cog', outputCount: 1, category: 'tools', station: 'carpenter_bench', ingredients: [{ id: 'wood', count: 20 }, { id: 'ironwood_log', count: 6 }, { id: 'woven_cloth', count: 6 }, { id: 'iron_hardware', count: 4 }] },

  // Stonemason's Banker Bench: Stone Walls, Fired Brick Masonry, Slate & Clay Roofs, Gates & Towers
  { id: 'r_stone_wall', outputId: 'stone_wall', outputCount: 2, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'stone', count: 4 }, { id: 'lime_mortar', count: 1 }] },
  { id: 'r_brick_wall', outputId: 'brick_wall', outputCount: 3, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'fired_brick', count: 4 }, { id: 'lime_mortar', count: 1 }] },
  { id: 'r_stone_roof', outputId: 'stone_roof', outputCount: 4, category: 'defense', station: 'mason_bench', requiredBlueprint: 'bp_siege_masonry', ingredients: [{ id: 'stone', count: 4 }, { id: 'lime_mortar', count: 1 }] },
  { id: 'r_slate_roof', outputId: 'stone_roof', outputCount: 6, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'slate_stone', count: 4 }, { id: 'lime_mortar', count: 1 }] },
  { id: 'r_clay_tile_roof', outputId: 'stone_roof', outputCount: 4, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'clay_roof_tile', count: 4 }, { id: 'wood', count: 2 }] },
  { id: 'r_town_gate', outputId: 'town_gate', outputCount: 1, category: 'defense', station: 'mason_bench', ingredients: [{ id: 'stone', count: 4 }, { id: 'wood', count: 4 }, { id: 'iron_hardware', count: 1 }] },
  { id: 'r_tower', outputId: 'watchtower', outputCount: 1, category: 'defense', station: 'mason_bench', requiredBlueprint: 'bp_siege_masonry', ingredients: [{ id: 'stone', count: 6 }, { id: 'lime_mortar', count: 2 }, { id: 'iron_ingot', count: 2 }, { id: 'runestone', count: 1 }] },

  // Campfire & Hearth Cooking Recipes
  { id: 'r_roast_meat', outputId: 'roast_meat', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_meat', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_fish', outputId: 'grilled_fish', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_fish', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_pike', outputId: 'grilled_pike', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_pike', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_perch', outputId: 'grilled_perch', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_perch', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_carp', outputId: 'grilled_carp', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_carp', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_venison', outputId: 'roast_venison', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_venison', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_roast_boar', outputId: 'roast_boar', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_boar', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_roast_pork', outputId: 'roast_pork', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_pork', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_seared_steak', outputId: 'seared_steak', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_beef', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_herb_roast_fowl', outputId: 'herb_roast_fowl', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_poultry', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_grain_pottage', outputId: 'grain_pottage', outputCount: 2, category: 'survival', station: 'campfire', ingredients: [{ id: 'barley_grain', count: 1 }, { id: 'winter_cabbage', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_mutton_stew', outputId: 'mutton_stew', outputCount: 2, category: 'survival', station: 'campfire', ingredients: [{ id: 'raw_mutton', count: 1 }, { id: 'winter_cabbage', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_mushroom_stew', outputId: 'mushroom_stew', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'mire_cap', count: 2 }, { id: 'raw_meat', count: 1 }] },
  { id: 'r_garlic_broth', outputId: 'garlic_broth', outputCount: 2, category: 'survival', station: 'campfire', ingredients: [{ id: 'garlic_bulb', count: 2 }, { id: 'winter_cabbage', count: 1 }, { id: 'raw_meat', count: 1 }] },
  { id: 'r_warmth_balm', outputId: 'warmth_balm', outputCount: 1, category: 'survival', station: 'campfire', ingredients: [{ id: 'animal_fat', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },

  // Medieval Bakery Oven Recipes (loaves, hardtack, honey cakes, flatbreads, pastries, and savory pies)
  { id: 'r_bread_flour', outputId: 'bread', outputCount: 3, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_trail_bread', outputId: 'bread', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 1 }, { id: 'egg', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_barley_loaf', outputId: 'barley_loaf', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'barley_grain', count: 2 }, { id: 'fine_flour', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_hardtack', outputId: 'hardtack', outputCount: 4, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_honey_cake', outputId: 'honey_cake', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'honey_jar', count: 1 }, { id: 'egg', count: 1 }] },
  { id: 'r_garlic_flatbread', outputId: 'garlic_flatbread', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'garlic_bulb', count: 1 }, { id: 'wood', count: 1 }] },
  { id: 'r_berry_tart', outputId: 'berry_tart', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 1 }, { id: 'berries', count: 3 }, { id: 'egg', count: 1 }] },
  { id: 'r_cheese_pastry', outputId: 'cheese_pastry', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'cheese', count: 1 }, { id: 'milk', count: 1 }] },
  { id: 'r_meat_pie', outputId: 'meat_pie', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_meat', count: 1 }, { id: 'egg', count: 1 }] },
  { id: 'r_venison_pasty', outputId: 'venison_pasty', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_venison', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_boar_pasty', outputId: 'boar_pasty', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_boar', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_pork_pie', outputId: 'pork_pie', outputCount: 2, category: 'survival', station: 'bakery_oven', ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'raw_pork', count: 1 }, { id: 'egg', count: 1 }] },

  // Copper-Banded Brewing Vat (Malt, Table Ale, Hopped Ale, Honey Mead, Spiced Metheglin, Berry Cider)
  { id: 'r_barley_malt', outputId: 'barley_malt', outputCount: 3, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'barley_grain', count: 3 }, { id: 'wood', count: 1 }] },
  { id: 'r_table_ale', outputId: 'table_ale', outputCount: 2, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'barley_malt', count: 2 }, { id: 'ceramic_crock', count: 1 }] },
  { id: 'r_tavern_ale', outputId: 'tavern_ale', outputCount: 2, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'barley_malt', count: 2 }, { id: 'wild_hops', count: 2 }, { id: 'ceramic_crock', count: 1 }] },
  { id: 'r_honey_mead', outputId: 'honey_mead', outputCount: 2, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'honey_jar', count: 2 }, { id: 'ceramic_crock', count: 1 }] },
  { id: 'r_spiced_mead', outputId: 'spiced_mead', outputCount: 2, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'honey_jar', count: 2 }, { id: 'chamomile_herb', count: 1 }, { id: 'sunleaf_herb', count: 1 }, { id: 'ceramic_crock', count: 1 }] },
  { id: 'r_berry_cider', outputId: 'berry_cider', outputCount: 2, category: 'survival', station: 'brewing_vat', ingredients: [{ id: 'berries', count: 4 }, { id: 'honey_jar', count: 1 }, { id: 'ceramic_crock', count: 1 }] },

  // Apiary Skep Rendering & Candle Dipping
  {
    id: 'r_render_honey',
    outputId: 'honey_jar',
    outputCount: 2,
    category: 'survival',
    station: 'apiary',
    ingredients: [{ id: 'honeycomb', count: 2 }, { id: 'ceramic_crock', count: 1 }],
    bonusOutputs: [{ id: 'beeswax', count: 1 }],
  },
  { id: 'r_beeswax_candle', outputId: 'beeswax_candle', outputCount: 3, category: 'survival', station: 'apiary', ingredients: [{ id: 'beeswax', count: 2 }, { id: 'flax_fiber', count: 1 }] },

  // Smoke Rack, Drying Rack & Brine Barrel Food Preservation
  { id: 'r_smoked_boar_ham', outputId: 'smoked_boar_ham', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_boar', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_smoked_pork_ham', outputId: 'smoked_pork_ham', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_pork', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_boar_sausage', outputId: 'boar_sausage', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_boar', count: 1 }, { id: 'animal_fat', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_spiced_sausage', outputId: 'spiced_sausage', outputCount: 2, category: 'survival', station: 'smoke_rack', ingredients: [{ id: 'raw_pork', count: 1 }, { id: 'animal_fat', count: 1 }, { id: 'garlic_bulb', count: 1 }] },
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
  { id: 'r_dry_boar', outputId: 'dried_boar', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_boar', count: 2 }] },
  { id: 'r_dry_pork', outputId: 'dried_pork', outputCount: 2, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_pork', count: 2 }] },
  { id: 'r_dry_meat', outputId: 'dried_meat', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_meat', count: 2 }] },
  { id: 'r_dry_poultry', outputId: 'dried_fowl', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_poultry', count: 2 }] },
  { id: 'r_dry_hide', outputId: 'cured_leather', outputCount: 1, category: 'survival', station: 'drying_rack', ingredients: [{ id: 'raw_hide', count: 2 }] },
  { id: 'r_salted_meat', outputId: 'salted_rations', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_meat', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_venison', outputId: 'salt_cured_venison', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_venison', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_boar', outputId: 'salt_cured_boar', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_boar', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_pork', outputId: 'salt_cured_pork', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_pork', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_beef', outputId: 'salt_cured_beef', outputCount: 3, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_beef', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_mutton', outputId: 'salt_cured_mutton', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_mutton', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_fish', outputId: 'brine_cured_trout', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_fish', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_pike', outputId: 'brine_cured_pike', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_pike', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_perch', outputId: 'brine_cured_perch', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_perch', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_salted_carp', outputId: 'brine_cured_carp', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'raw_carp', count: 2 }, { id: 'wood', count: 1 }] },
  { id: 'r_pickled_greens', outputId: 'pickled_greens', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'winter_cabbage', count: 2 }, { id: 'garlic_bulb', count: 1 }] },
  { id: 'r_cheese', outputId: 'cheese', outputCount: 1, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'milk', count: 2 }] },
  { id: 'r_churned_butter', outputId: 'churned_butter', outputCount: 2, category: 'survival', station: 'salting_barrel', ingredients: [{ id: 'milk', count: 2 }] },

  // Apothecary & Field First Aid
  { id: 'r_salve', outputId: 'healing_salve', outputCount: 1, category: 'alchemy', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_apothecary_salve', outputId: 'healing_salve', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'sunleaf_herb', count: 2 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_wax_salve', outputId: 'healing_salve', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'honey_jar', count: 1 }, { id: 'beeswax', count: 1 }, { id: 'yarrow_herb', count: 1 }] },
  { id: 'r_antler_powder_salve', outputId: 'healing_salve', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'antler_powder', count: 1 }, { id: 'crimson_poppy', count: 1 }] },
  { id: 'r_chamomile_tea', outputId: 'chamomile_tea', outputCount: 2, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'chamomile_herb', count: 2 }, { id: 'honey_jar', count: 1 }] },
  { id: 'r_willow_draught', outputId: 'willow_draught', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'willow_bark', count: 2 }, { id: 'honey_jar', count: 1 }] },
  { id: 'r_yarrow_poultice', outputId: 'yarrow_poultice', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'yarrow_herb', count: 2 }, { id: 'beeswax', count: 1 }, { id: 'linen_bandage', count: 1 }] },
  { id: 'r_lavender_perfume', outputId: 'lavender_perfume', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'lavender_herb', count: 3 }, { id: 'honey_jar', count: 1 }] },
  { id: 'r_antidote_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'sunleaf_herb', count: 2 }, { id: 'mire_cap', count: 1 }] },
  { id: 'r_bone_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'bone_meal', count: 2 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_antler_tonic', outputId: 'antidote_tonic', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'antler_horn', count: 1 }, { id: 'sunleaf_herb', count: 1 }] },
  { id: 'r_chirurgeon_poultice', outputId: 'chirurgeon_poultice', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'crimson_poppy', count: 2 }, { id: 'garlic_bulb', count: 1 }, { id: 'woven_cloth', count: 1 }] },
  { id: 'r_mana', outputId: 'mana_vial', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', requiredBlueprint: 'bp_arcane_alchemy', ingredients: [{ id: 'arcane_powder', count: 1 }, { id: 'runestone', count: 1 }] },
  { id: 'r_glowcap_elixir', outputId: 'glowcap_elixir', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'glowcap_mushroom', count: 2 }, { id: 'arcane_powder', count: 1 }] },
  { id: 'r_mandrake_elixir', outputId: 'mandrake_elixir', outputCount: 1, category: 'alchemy', station: 'apothecary_bench', ingredients: [{ id: 'mandrake_root', count: 2 }, { id: 'glowcap_mushroom', count: 1 }] },

  // Seeds & Composting (Hand-extracted from crops/spoiled food)
  { id: 'r_wheat', outputId: 'wheat_seed', outputCount: 3, category: 'farming', ingredients: [{ id: 'wheat_grain', count: 1 }] },
  { id: 'r_barley_seed', outputId: 'barley_seed', outputCount: 3, category: 'farming', ingredients: [{ id: 'barley_grain', count: 1 }] },
  { id: 'r_hops_seed', outputId: 'hops_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'wild_hops', count: 1 }] },
  { id: 'r_chamomile_seed', outputId: 'chamomile_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'chamomile_herb', count: 1 }] },
  { id: 'r_compost_seeds', outputId: 'wheat_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'spoiled_food', count: 2 }] },
  { id: 'r_sunroot', outputId: 'sunroot_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'berries', count: 2 }, { id: 'shadow_herb', count: 1 }] },
  { id: 'r_nightshade', outputId: 'nightshade_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'shadow_herb', count: 2 }] },
  { id: 'r_flax_seed', outputId: 'flax_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'flax_fiber', count: 2 }] },
  { id: 'r_cabbage_seed', outputId: 'cabbage_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'winter_cabbage', count: 1 }] },
  { id: 'r_garlic_seed', outputId: 'garlic_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'garlic_bulb', count: 1 }] },
  { id: 'r_poppy_seed', outputId: 'poppy_seed', outputCount: 2, category: 'farming', ingredients: [{ id: 'crimson_poppy', count: 1 }] },
  { id: 'r_mandrake_seed', outputId: 'mandrake_seed', outputCount: 2, category: 'farming', station: 'apothecary_bench', ingredients: [{ id: 'mandrake_root', count: 1 }, { id: 'arcane_powder', count: 1 }] },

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
    outputId: 'raw_boar',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'boar_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'raw_hide', count: 1 },
      { id: 'animal_fat', count: 1 },
      { id: 'fang_trophy', count: 1, chance: 0.45 },
    ],
  },
  {
    id: 'r_dress_hog',
    outputId: 'raw_pork',
    outputCount: 3,
    category: 'survival',
    station: 'butcher_block',
    ingredients: [{ id: 'pork_carcass', count: 1 }],
    bonusOutputs: [
      { id: 'raw_hide', count: 1 },
      { id: 'animal_fat', count: 2 },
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
  // Regional Heritage Recipes
  {
    id: 'r_baked_apple',
    outputId: 'baked_apple',
    outputCount: 1,
    category: 'survival',
    station: 'bakery_oven',
    ingredients: [{ id: 'wild_apple', count: 2 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_campfire_apple',
    outputId: 'baked_apple',
    outputCount: 1,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'wild_apple', count: 2 }],
  },
  {
    id: 'r_saffron_loaf',
    outputId: 'saffron_loaf',
    outputCount: 1,
    category: 'survival',
    station: 'bakery_oven',
    ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'saffron_threads', count: 1 }, { id: 'churned_butter', count: 1 }],
  },
  {
    id: 'r_frostbloom_tonic',
    outputId: 'frostbloom_tonic',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'frostbloom_herb', count: 2 }, { id: 'juniper_berry', count: 1 }, { id: 'pine_resin', count: 1 }],
  },
  {
    id: 'r_lotus_elixir',
    outputId: 'lotus_elixir',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'lotus_petal', count: 2 }, { id: 'glowcap_mushroom', count: 1 }],
  },
  {
    id: 'r_ember_salve',
    outputId: 'healing_salve',
    outputCount: 2,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'ember_frond', count: 1 }, { id: 'blood_thistle', count: 1 }, { id: 'animal_fat', count: 1 }],
  },
  {
    id: 'r_juniper_cordial',
    outputId: 'juniper_cordial',
    outputCount: 1,
    category: 'survival',
    station: 'brewing_vat',
    ingredients: [{ id: 'juniper_berry', count: 3 }, { id: 'honey_jar', count: 1 }, { id: 'ceramic_crock', count: 1 }],
  },
  {
    id: 'r_birch_charcoal',
    outputId: 'charcoal',
    outputCount: 3,
    category: 'tools',
    station: 'smelter',
    ingredients: [{ id: 'birch_bark', count: 2 }, { id: 'wood', count: 2 }],
  },
  {
    id: 'r_birch_tanning_leather',
    outputId: 'cured_leather',
    outputCount: 2,
    category: 'tools',
    station: 'tanning_vat',
    ingredients: [{ id: 'raw_hide', count: 2 }, { id: 'birch_bark', count: 2 }],
  },
  {
    id: 'r_chilled_lotus_mana',
    outputId: 'mana_vial',
    outputCount: 2,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'snowball', count: 2 }, { id: 'frostbloom_herb', count: 1 }, { id: 'arcane_powder', count: 1 }],
  },
  // Bare-Handed Fieldcraft Snack
  {
    id: 'r_trail_mix',
    outputId: 'trail_mix',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'berries', count: 2 }, { id: 'wild_apple', count: 1 }],
  },
  // Mythical Metallurgy, Leathercraft & Fletching
  {
    id: 'r_mythril_ingot',
    outputId: 'mythril_ingot',
    outputCount: 2,
    category: 'tools',
    station: 'smelter',
    ingredients: [{ id: 'silver_ingot', count: 1 }, { id: 'steel_ingot', count: 1 }, { id: 'fae_crystal', count: 1 }],
  },
  {
    id: 'r_phoenix_steel',
    outputId: 'steel_ingot',
    outputCount: 2,
    category: 'tools',
    station: 'smelter',
    ingredients: [{ id: 'iron_ingot', count: 2 }, { id: 'phoenix_ash', count: 1 }],
  },
  {
    id: 'r_dragonscale_leather',
    outputId: 'dragonscale_leather',
    outputCount: 2,
    category: 'tools',
    station: 'tanning_vat',
    ingredients: [{ id: 'cured_leather', count: 2 }, { id: 'wyvern_scale', count: 2 }, { id: 'mana_gel', count: 1 }],
  },
  {
    id: 'r_griffin_arrows',
    outputId: 'arrow_bundle',
    outputCount: 4,
    category: 'tools',
    station: 'carpenter_bench',
    ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }, { id: 'griffin_feather', count: 1 }],
  },
  {
    id: 'r_basilisk_bolts',
    outputId: 'bolt_bundle',
    outputCount: 3,
    category: 'tools',
    station: 'carpenter_bench',
    ingredients: [{ id: 'wood', count: 2 }, { id: 'iron_ingot', count: 1 }, { id: 'basilisk_fang', count: 1 }],
  },
  {
    id: 'r_wyvern_repair_kit',
    outputId: 'repair_kit',
    outputCount: 3,
    category: 'tools',
    station: 'anvil',
    ingredients: [{ id: 'iron_ingot', count: 1 }, { id: 'wyvern_scale', count: 1 }, { id: 'cured_leather', count: 1 }],
  },
  // Mythical Alchemy & Apothecary
  {
    id: 'r_aether_draught',
    outputId: 'aether_draught',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'mana_gel', count: 2 }, { id: 'fae_crystal', count: 1 }, { id: 'lotus_petal', count: 1 }],
  },
  {
    id: 'r_phoenix_elixir',
    outputId: 'phoenix_elixir',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'phoenix_ash', count: 1 }, { id: 'sunleaf_herb', count: 2 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_fae_runestone',
    outputId: 'runestone',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'stone', count: 2 }, { id: 'fae_crystal', count: 1 }, { id: 'mana_gel', count: 1 }],
  },
  {
    id: 'r_mana_gel_powder',
    outputId: 'arcane_powder',
    outputCount: 3,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'mana_gel', count: 2 }, { id: 'glowcap_mushroom', count: 1 }],
  },
  {
    id: 'r_basilisk_antivenom',
    outputId: 'basilisk_antivenom',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'basilisk_fang', count: 1 }, { id: 'yarrow_herb', count: 2 }, { id: 'chamomile_herb', count: 1 }],
  },
  {
    id: 'r_fae_bandage',
    outputId: 'linen_bandage',
    outputCount: 4,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'woven_cloth', count: 2 }, { id: 'fae_crystal', count: 1 }, { id: 'lavender_herb', count: 1 }],
  },
  // Hearth, Campfire, Bakery, Smokehouse & Brewery Recipes
  {
    id: 'r_mana_slime_jelly',
    outputId: 'mana_slime_jelly',
    outputCount: 2,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'mana_gel', count: 1 }, { id: 'berries', count: 2 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_wyvern_broth',
    outputId: 'wyvern_broth',
    outputCount: 1,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'wyvern_scale', count: 1 }, { id: 'raw_meat', count: 2 }, { id: 'frostbloom_herb', count: 1 }],
  },
  {
    id: 'r_shepherds_stew',
    outputId: 'shepherds_stew',
    outputCount: 1,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'raw_mutton', count: 2 }, { id: 'winter_cabbage', count: 1 }, { id: 'barley_grain', count: 1 }],
  },
  {
    id: 'r_berry_jam',
    outputId: 'berry_jam',
    outputCount: 1,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'berries', count: 3 }, { id: 'honey_jar', count: 1 }, { id: 'ceramic_crock', count: 1 }],
  },
  {
    id: 'r_apple_tart',
    outputId: 'apple_tart',
    outputCount: 1,
    category: 'survival',
    station: 'bakery_oven',
    ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'wild_apple', count: 2 }, { id: 'churned_butter', count: 1 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_mushroom_pie',
    outputId: 'mushroom_pie',
    outputCount: 1,
    category: 'survival',
    station: 'bakery_oven',
    ingredients: [{ id: 'fine_flour', count: 2 }, { id: 'glowcap_mushroom', count: 2 }, { id: 'churned_butter', count: 1 }, { id: 'egg', count: 1 }],
  },
  {
    id: 'r_fae_nectar_mead',
    outputId: 'fae_nectar_mead',
    outputCount: 1,
    category: 'survival',
    station: 'brewing_vat',
    ingredients: [{ id: 'honey_jar', count: 2 }, { id: 'fae_crystal', count: 1 }, { id: 'lotus_petal', count: 1 }, { id: 'ceramic_crock', count: 1 }],
  },
  {
    id: 'r_ember_spiced_ale',
    outputId: 'ember_spiced_ale',
    outputCount: 1,
    category: 'survival',
    station: 'brewing_vat',
    ingredients: [{ id: 'table_ale', count: 1 }, { id: 'ember_frond', count: 1 }, { id: 'juniper_berry', count: 2 }],
  },
  {
    id: 'r_smoked_cheese_wheel',
    outputId: 'smoked_cheese_wheel',
    outputCount: 1,
    category: 'survival',
    station: 'smoke_rack',
    ingredients: [{ id: 'cheese', count: 1 }, { id: 'wood', count: 1 }],
  },
  {
    id: 'r_blade_whetstone',
    outputId: 'blade_whetstone',
    outputCount: 1,
    category: 'tools',
    station: 'forge',
    ingredients: [{ id: 'stone', count: 2 }, { id: 'iron_ingot', count: 1 }, { id: 'animal_fat', count: 1 }],
  },
  {
    id: 'r_ember_blade_oil',
    outputId: 'ember_blade_oil',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'ember_frond', count: 1 }, { id: 'pine_resin', count: 2 }, { id: 'animal_fat', count: 1 }],
  },
  {
    id: 'r_ironbark_draught',
    outputId: 'ironbark_draught',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'ironwood_log', count: 1 }, { id: 'yarrow_herb', count: 2 }, { id: 'mandrake_root', count: 1 }],
  },
  {
    id: 'r_starlight_philter',
    outputId: 'starlight_philter',
    outputCount: 1,
    category: 'alchemy',
    station: 'apothecary_bench',
    ingredients: [{ id: 'glowcap_mushroom', count: 2 }, { id: 'arcane_powder', count: 1 }, { id: 'lotus_petal', count: 1 }],
  },
  {
    id: 'r_hunters_cordial',
    outputId: 'hunters_cordial',
    outputCount: 1,
    category: 'survival',
    station: 'brewing_vat',
    ingredients: [{ id: 'juniper_berry', count: 2 }, { id: 'sunleaf_herb', count: 2 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_travellers_hard_ration',
    outputId: 'travellers_hard_ration',
    outputCount: 1,
    category: 'survival',
    station: 'bakery_oven',
    ingredients: [{ id: 'hardtack', count: 2 }, { id: 'cured_jerky', count: 1 }, { id: 'beeswax', count: 1 }],
  },
  {
    id: 'r_spiced_berry_wine',
    outputId: 'spiced_berry_wine',
    outputCount: 1,
    category: 'survival',
    station: 'brewing_vat',
    ingredients: [{ id: 'berry_cider', count: 1 }, { id: 'saffron_threads', count: 1 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_suncrest_roast',
    outputId: 'suncrest_roast',
    outputCount: 1,
    category: 'survival',
    station: 'campfire',
    ingredients: [{ id: 'raw_meat', count: 2 }, { id: 'saffron_threads', count: 1 }, { id: 'honey_jar', count: 1 }],
  },
  {
    id: 'r_smoked_venison_sausage',
    outputId: 'smoked_venison_sausage',
    outputCount: 1,
    category: 'survival',
    station: 'smoke_rack',
    ingredients: [{ id: 'raw_venison', count: 1 }, { id: 'garlic_bulb', count: 1 }, { id: 'animal_fat', count: 1 }],
  },
  {
    id: 'r_salve_bandage',
    outputId: 'salve_bandage',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'linen_bandage', count: 1 }, { id: 'sunleaf_herb', count: 1 }, { id: 'honey_jar', count: 1 }],
  },
  // ---- CRAFTABLE LANGUAGE STUDY MATERIALS (Pocket Phrasebooks & Field Flashcards) ----
  {
    id: 'r_phrasebook_common',
    outputId: 'phrasebook_common',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'wood', count: 2 }, { id: 'charcoal', count: 1 }],
  },
  {
    id: 'r_phrasebook_elvish',
    outputId: 'phrasebook_elvish',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'birch_bark', count: 2 }, { id: 'sunleaf_herb', count: 1 }],
  },
  {
    id: 'r_phrasebook_dwarvish',
    outputId: 'phrasebook_dwarvish',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'stone', count: 2 }, { id: 'charcoal', count: 1 }],
  },
  {
    id: 'r_phrasebook_wildborn',
    outputId: 'phrasebook_wildborn',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'raw_hide', count: 1 }, { id: 'charcoal', count: 1 }],
  },
  {
    id: 'r_phrasebook_ashen',
    outputId: 'phrasebook_ashen',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'shadow_herb', count: 1 }, { id: 'bone_shard', count: 1 }, { id: 'wood', count: 1 }],
  },
  {
    id: 'r_phrasebook_beast',
    outputId: 'phrasebook_beast',
    outputCount: 1,
    category: 'survival',
    ingredients: [{ id: 'raw_hide', count: 1 }, { id: 'wood', count: 2 }],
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
  rush_mat: 40,
  pelt_mat: 60,
  oak_bench: 70,
  bookshelf: 95,
  salting_barrel: 95,
  smoke_rack: 85,
  drying_rack: 85,
  market_stall: 120,
  apothecary_bench: 110,
  weapon_rack: 105,
  carpenter_bench: 110,
  mason_bench: 130,
  loom_bench: 95,
  brewing_vat: 120,
  apiary: 85,
  oak_stool: 55,
  cupboard: 100,
  iron_lantern: 75,
  hunting_trap: 65,
  tanning_vat: 110,
  grain_sacks: 70,
  butcher_block: 105,
};

// =====================================================================
// SEASONS, FOOD/CRAFT QUALITY, PROFESSION SKILLS & RECIPE DISCOVERY
// =====================================================================

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
export const DAYS_PER_SEASON = 7;

export interface SeasonMeta {
  id: SeasonId;
  label: string;
  desc: string;
  tempOffset: number;
  cropGrowthMult: number;
  apiaryActive: boolean;
  forageBonus: number;
}

export const SEASON_META: Record<SeasonId, SeasonMeta> = {
  spring: {
    id: 'spring',
    label: 'Spring',
    desc: 'Planting rains, clover honey flow, and lambing meadows.',
    tempOffset: 2,
    cropGrowthMult: 1.15,
    apiaryActive: true,
    forageBonus: 1,
  },
  summer: {
    id: 'summer',
    label: 'Summer',
    desc: 'Long sun, brisk crop ripening, and peak honeycomb harvests.',
    tempOffset: 8,
    cropGrowthMult: 1.35,
    apiaryActive: true,
    forageBonus: 1.25,
  },
  autumn: {
    id: 'autumn',
    label: 'Autumn',
    desc: 'Golden harvest & brewing season before early frost settles.',
    tempOffset: -2,
    cropGrowthMult: 1.0,
    apiaryActive: true,
    forageBonus: 1.15,
  },
  winter: {
    id: 'winter',
    label: 'Winter',
    desc: 'Frozen soil slows outdoor crops and quiets apiaries; rely on cured stores & hearths.',
    tempOffset: -14,
    cropGrowthMult: 0.25,
    apiaryActive: false,
    forageBonus: 0.45,
  },
};

export function getSeasonForDay(day: number): SeasonId {
  const safeDay = Math.max(1, Math.floor(day));
  const idx = Math.floor((safeDay - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
  return SEASON_ORDER[idx];
}

export function getSeasonDayNumber(day: number): number {
  const safeDay = Math.max(1, Math.floor(day));
  return ((safeDay - 1) % DAYS_PER_SEASON) + 1;
}

export function getSeasonLabel(day: number): string {
  const s = getSeasonForDay(day);
  return `${SEASON_META[s].label} (${getSeasonDayNumber(day)}/${DAYS_PER_SEASON})`;
}

export function getSeasonalCropMultiplier(crop: CropType, season: SeasonId): number {
  const base = SEASON_META[season].cropGrowthMult;
  if (season === 'winter') {
    if (crop === 'cabbage' || crop === 'garlic' || crop === 'ironbark') return 0.55;
    return base;
  }
  if (season === 'spring' && (crop === 'wheat' || crop === 'barley' || crop === 'flax' || crop === 'chamomile')) {
    return base * 1.15;
  }
  if (season === 'summer' && (crop === 'hops' || crop === 'sunroot' || crop === 'poppy')) {
    return base * 1.15;
  }
  if (season === 'autumn' && (crop === 'cabbage' || crop === 'garlic' || crop === 'mandrake' || crop === 'nightshade')) {
    return base * 1.2;
  }
  return base;
}

export const FOOD_QUALITY_META: Record<
  FoodQuality,
  { label: string; statMultiplier: number; valueMultiplier: number; badgeColor: string }
> = {
  poor: { label: 'Poor', statMultiplier: 0.75, valueMultiplier: 0.72, badgeColor: 'text-stone-400 border-stone-600/50 bg-stone-900/60' },
  common: { label: 'Common', statMultiplier: 1.0, valueMultiplier: 1.0, badgeColor: 'text-slate-200 border-slate-600/50 bg-slate-900/60' },
  good: { label: 'Good', statMultiplier: 1.2, valueMultiplier: 1.25, badgeColor: 'text-emerald-300 border-emerald-600/50 bg-emerald-950/60' },
  excellent: { label: 'Excellent', statMultiplier: 1.4, valueMultiplier: 1.55, badgeColor: 'text-sky-300 border-sky-600/50 bg-sky-950/60' },
  masterwork: { label: 'Masterwork', statMultiplier: 1.65, valueMultiplier: 1.95, badgeColor: 'text-amber-300 border-amber-500/60 bg-amber-950/60' },
};

export function getQualityStatMultiplier(quality?: FoodQuality): number {
  return quality ? FOOD_QUALITY_META[quality].statMultiplier : 1.0;
}

export function getQualityValueMultiplier(quality?: FoodQuality): number {
  return quality ? FOOD_QUALITY_META[quality].valueMultiplier : 1.0;
}

export function getQualityLabel(quality?: FoodQuality): string {
  return quality ? FOOD_QUALITY_META[quality].label : 'Common';
}

export const PROFESSION_META: Record<ProfessionSkillKey, { label: string; desc: string }> = {
  cooking: { label: 'Cookery & Baking', desc: 'Improves hearth stews, roasts, smoked meats, and bakery loaves.' },
  brewing: { label: 'Brewing & Cooperage', desc: 'Improves table ales, hopped ales, honey mead, and berry cider.' },
  beekeeping: { label: 'Apiculture', desc: 'Improves apiary honeycomb yields, honey jars, and beeswax rendering.' },
  carpentry: { label: 'Carpentry & Masonry', desc: 'Improves woodwork, furnishings, and fortified stone masonry.' },
  tailoring: { label: 'Weaving & Leathercraft', desc: 'Improves loomed cloth, bandages, tanned leather, and padded armor.' },
  alchemy: { label: 'Apothecary & Herbalism', desc: 'Improves salves, chamomile teas, willow draughts, poultices, and elixirs.' },
  farming: { label: 'Husbandry & Agronomy', desc: 'Improves seed yields, soil tending, sickle harvests, and milled grain.' },
};

export const DEFAULT_PROFESSIONS: Record<ProfessionSkillKey, number> = {
  cooking: 1,
  brewing: 1,
  beekeeping: 1,
  carpentry: 1,
  tailoring: 1,
  alchemy: 1,
  farming: 1,
};

export function getProfessionLevelFromXp(xp: number): number {
  return Math.min(10, 1 + Math.floor(Math.max(0, xp) / 50));
}

export function getProfessionLevel(character: CharacterSave, key: ProfessionSkillKey): number {
  return Math.max(1, character.professions?.[key] ?? 1);
}

export function getRecipeProfessionSkill(recipe: CraftingRecipe): ProfessionSkillKey {
  const st = recipe.station;
  if (st === 'brewing_vat') return 'brewing';
  if (st === 'apiary') return 'beekeeping';
  if (st === 'loom_bench' || st === 'tanning_vat') return 'tailoring';
  if (st === 'apothecary_bench') return 'alchemy';
  if (st === 'carpenter_bench' || st === 'mason_bench') return 'carpentry';
  if (st === 'mill' || recipe.category === 'farming') return 'farming';
  if (st === 'campfire' || st === 'bakery_oven' || st === 'smoke_rack' || st === 'drying_rack' || st === 'salting_barrel' || st === 'butcher_block') {
    return 'cooking';
  }
  return 'carpentry';
}

export function computeFoodCraftQuality(params: {
  skillLevel: number;
  avgIngredientFreshness?: number;
  usedWorkstation?: boolean;
  bonusScore?: number;
}): FoodQuality {
  const fresh = params.avgIngredientFreshness ?? 100;
  const freshOffset = fresh >= 85 ? 12 : fresh >= 60 ? 4 : fresh >= 35 ? -8 : -22;
  const stationOffset = params.usedWorkstation ? 10 : 0;
  const score =
    25 +
    Math.min(45, Math.max(0, params.skillLevel - 1) * 7) +
    freshOffset +
    stationOffset +
    (params.bonusScore ?? 0);
  if (score >= 88) return 'masterwork';
  if (score >= 70) return 'excellent';
  if (score >= 50) return 'good';
  if (score >= 28) return 'common';
  return 'poor';
}

export const DISCOVERABLE_RECIPE_HINTS: Record<string, { hint: string; teacherOccupations: string[]; bookId?: string }> = {
  r_barley_loaf: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Tavernkeeper.", teacherOccupations: ['baker', 'tavernkeeper', 'miller'], bookId: 'cookbook_bakery' },
  r_honey_cake: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Beekeeper.", teacherOccupations: ['baker', 'beekeeper', 'tavernkeeper'], bookId: 'cookbook_bakery' },
  r_berry_tart: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Tavernkeeper.", teacherOccupations: ['baker', 'tavernkeeper'], bookId: 'cookbook_bakery' },
  r_cheese_pastry: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Miller.", teacherOccupations: ['baker', 'miller'], bookId: 'cookbook_bakery' },
  r_meat_pie: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Tavernkeeper.", teacherOccupations: ['baker', 'tavernkeeper', 'butcher'], bookId: 'cookbook_bakery' },
  r_venison_pasty: { hint: "Read Guild Baker's Cookbook or learn from a Tavernkeeper / Hunter.", teacherOccupations: ['tavernkeeper', 'baker', 'hunter'], bookId: 'cookbook_bakery' },
  r_boar_pasty: { hint: "Read Guild Baker's Cookbook or learn from a Hunter / Baker / Tavernkeeper.", teacherOccupations: ['baker', 'tavernkeeper', 'hunter'], bookId: 'cookbook_bakery' },
  r_pork_pie: { hint: "Read Guild Baker's Cookbook or learn from a Baker / Butcher / Tavernkeeper.", teacherOccupations: ['baker', 'butcher', 'tavernkeeper'], bookId: 'cookbook_bakery' },
  r_tavern_ale: { hint: "Read Cooper & Brewer's Ledger or apprentice with a Brewer / Tavernkeeper.", teacherOccupations: ['brewer', 'tavernkeeper'], bookId: 'manual_brewing' },
  r_honey_mead: { hint: "Read Cooper & Brewer's Ledger or learn from a Brewer / Beekeeper.", teacherOccupations: ['brewer', 'beekeeper', 'tavernkeeper'], bookId: 'manual_brewing' },
  r_spiced_mead: { hint: "Read Cooper & Brewer's Ledger or learn from a Brewer / Beekeeper.", teacherOccupations: ['brewer', 'beekeeper'], bookId: 'manual_brewing' },
  r_berry_cider: { hint: "Read Cooper & Brewer's Ledger or learn from a Brewer / Tavernkeeper.", teacherOccupations: ['brewer', 'tavernkeeper'], bookId: 'manual_brewing' },
  r_chamomile_tea: { hint: 'Study Monastic Herbal Compendium or consult a Doctor / Scholar.', teacherOccupations: ['doctor', 'scholar', 'beekeeper'], bookId: 'herbal_compendium' },
  r_willow_draught: { hint: 'Study Monastic Herbal Compendium or learn from a Village Doctor.', teacherOccupations: ['doctor', 'scholar'], bookId: 'herbal_compendium' },
  r_yarrow_poultice: { hint: 'Study Monastic Herbal Compendium or learn from a Doctor / Beekeeper.', teacherOccupations: ['doctor', 'beekeeper'], bookId: 'herbal_compendium' },
  r_lavender_perfume: { hint: 'Study Monastic Herbal Compendium or consult a Merchant / Doctor.', teacherOccupations: ['doctor', 'merchant', 'scholar'], bookId: 'herbal_compendium' },
  r_chirurgeon_poultice: { hint: 'Study Monastic Herbal Compendium or train with a Village Doctor.', teacherOccupations: ['doctor'], bookId: 'herbal_compendium' },
  r_antidote_tonic: { hint: 'Study Monastic Herbal Compendium or train with a Village Doctor.', teacherOccupations: ['doctor', 'scholar'], bookId: 'herbal_compendium' },
  r_spiced_sausage: { hint: 'Learn domestic pork curing from a Village Butcher or Tavernkeeper.', teacherOccupations: ['butcher', 'tavernkeeper'] },
  r_boar_sausage: { hint: 'Learn wild boar curing from a Village Butcher or Frontier Hunter.', teacherOccupations: ['butcher', 'hunter'] },
  r_quilted_gambeson: { hint: 'Learn padded tailoring from a Tanner, Guard, or Merchant.', teacherOccupations: ['tanner', 'merchant', 'guard'] },
  r_hunting_trap: { hint: 'Read Master Builder Codex or learn from a Hunter / Blacksmith.', teacherOccupations: ['hunter', 'blacksmith'], bookId: 'smithing_codex' },
  r_iron_lantern: { hint: 'Read Master Builder Codex or learn from a Blacksmith / Beekeeper.', teacherOccupations: ['blacksmith', 'beekeeper'], bookId: 'smithing_codex' },
  r_stone_roof: { hint: 'Read Master Builder Codex or learn from a Carpenter / Elder.', teacherOccupations: ['carpenter', 'elder'], bookId: 'smithing_codex' },
  r_slate_roof: { hint: 'Read Master Builder Codex or learn from a Carpenter / Miner.', teacherOccupations: ['carpenter', 'miner'], bookId: 'smithing_codex' },
  r_town_gate: { hint: 'Read Master Builder Codex or consult an Elder / Carpenter.', teacherOccupations: ['elder', 'carpenter'], bookId: 'smithing_codex' },
  r_tower: { hint: 'Read Master Builder Codex or consult an Elder / Guard.', teacherOccupations: ['elder', 'guard'], bookId: 'smithing_codex' },
};

export function isRecipeDiscovered(character: CharacterSave, recipeId: string): boolean {
  if (!DISCOVERABLE_RECIPE_HINTS[recipeId]) return true;
  if (!character.discoveredRecipes) {
    return false;
  }
  return character.discoveredRecipes.includes(recipeId);
}

export function getDiscoveredStarterRecipes(): string[] {
  return CRAFTING_RECIPES.filter((r) => !DISCOVERABLE_RECIPE_HINTS[r.id]).map((r) => r.id);
}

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
    desc: 'Bounty contracts, guild relics, and frontier monster hunting (+15% quest gold & XP when sworn).',
  },
  hearthwardens: {
    id: 'hearthwardens',
    name: 'The Hearthwardens',
    shortName: 'Hearthwardens',
    desc: 'Bastion builders, smiths, and defenders of surviving towns (+15% max HP & +2 Def when sworn).',
  },
  dawnblade: {
    id: 'dawnblade',
    name: 'Order of the Dawnblade',
    shortName: 'Dawnblade',
    desc: 'Radiant paladins and demon-slayers sworn to fell Demon King Malgorth (+22% smite vs. undead & demons).',
  },
  iron_syndicate: {
    id: 'iron_syndicate',
    name: 'Ironhammer Syndicate',
    shortName: 'Ironhammer',
    desc: 'Dwarven forge-barons and deep-vein prospectors (+25% mining yield & +12% heavy axe/mace impact).',
  },
  verdant_circle: {
    id: 'verdant_circle',
    name: 'The Verdant Circle',
    shortName: 'Verdant Circle',
    desc: 'Elven druids, herbalists, and beast-wardens tending sacred groves (+25% herb & timber yield).',
  },
  arcane_collegium: {
    id: 'arcane_collegium',
    name: 'Arcane Collegium',
    shortName: 'Collegium',
    desc: 'Dimensional researchers and spellweavers studying the summoning rifts (-20% mana cost & +18% spell dmg).',
  },
  shadow_veil: {
    id: 'shadow_veil',
    name: 'The Shadow Veil',
    shortName: 'Shadow Veil',
    desc: 'Smugglers, spies, and highway brokers (bandit truce, +22% stealth dmg & +20% coin drops).',
  },
  ashen_order: {
    id: 'ashen_order',
    name: 'The Ashen Order',
    shortName: 'Ashen Order',
    desc: 'Occult scholars & necromantic covens of the Ashen Keeps. Pledge allegiance to walk unharmed among the risen.',
  },
  monster_horde: {
    id: 'monster_horde',
    name: 'The Ironfang Horde',
    shortName: 'Ironfang Horde',
    desc: 'Free confederation of goblins, orcs, kobolds, and sentient slimes across the five Monster Settlements.',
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
  category?: 'Undead' | 'Outlaw' | 'Beast' | 'Construct' | 'Coven' | 'Mythical' | 'Monster' | 'Demonic';
  habitat?: string;
  baseHp?: number;
  baseDamage?: number;
  baseSpeed?: number;
  variants?: string[];
  lore: string;
  behavior: string;
  weakness: string;
  drops: string[];
}

export const BESTIARY_DEFS: Record<EnemyKind, BestiaryDef> = {
  corpse: {
    name: 'Shambling Corpse',
    threat: 'Low',
    category: 'Undead',
    habitat: 'All Biomes · Night Sieges',
    baseHp: 46,
    baseDamage: 12,
    baseSpeed: 60,
    variants: ['Shambling Corpse', 'Risen Corpse', 'Risen Thrall', 'Dread Shambling Corpse'],
    lore: 'Risen villagers and fallen scouts animated by drifting necromantic miasma.',
    behavior: 'Relentlessly marches toward the Hearth or nearest defender, bashing wooden palisades.',
    weakness: 'Slow windup; easily staggered by maces, parries, or slowed in flooded trenches.',
    drops: ['gold_coin', 'bone_shard'],
  },
  bone_archer: {
    name: 'Bone Archer',
    threat: 'Moderate',
    category: 'Undead',
    habitat: 'Crypts · Night Sieges',
    baseHp: 36,
    baseDamage: 14,
    baseSpeed: 66,
    variants: ['Bone Archer', 'Dread Bone Archer'],
    lore: 'Ancient frontier marksmen whose hollow eye-sockets still track torchlight.',
    behavior: 'Keeps mid-range distance and looses jagged bone arrows over low barricades.',
    weakness: 'Fragile frame; shield blocks negate bolts and crossbows pierce cleanly.',
    drops: ['gold_coin', 'bone_shard', 'arrow_bundle'],
  },
  bandit_raider: {
    name: 'Highway Bandit',
    threat: 'Moderate',
    category: 'Outlaw',
    habitat: 'Frontier Roads, Shattered Crags & Deep Mines',
    baseHp: 62,
    baseDamage: 17,
    baseSpeed: 86,
    variants: ['Highway Bandit', 'Mine Cutthroat', 'Dread Highway Bandit'],
    lore: 'Deserters and road cutthroats draped in scarlet hoods and patched leather brigandine, preying on unguarded caravans.',
    behavior: 'Aggressive melee skirmishers armed with notched cleavers and studded bucklers. Not aligned with the Ashen Order.',
    weakness: 'Predictable heavy swings open to parries; ranged fire forces them to close distance over open ground.',
    drops: ['gold_coin', 'cured_leather', 'iron_ingot', 'bread'],
  },
  ash_spider: {
    name: 'Crypt Weaver',
    threat: 'Moderate',
    category: 'Beast',
    habitat: 'Gloomwood, Mire Marsh, Mines & Crypts',
    baseHp: 48,
    baseDamage: 15,
    baseSpeed: 108,
    variants: ['Crypt Weaver', 'Dread Crypt Weaver'],
    lore: 'Chitin-armored subterranean arachnids marked with crimson hourglass chevrons, spinning tough silvered silk in damp hollows.',
    behavior: 'Scuttles rapidly in flanking arcs and strikes with venomous mandibles. Hunts day and night.',
    weakness: 'Light carapace cracks under spears, fire spells, or quick dagger ripostes.',
    drops: ['gold_coin', 'flax_fiber', 'fang_trophy', 'shadow_herb'],
  },
  fog_stalker: {
    name: 'Fog Stalker',
    threat: 'High',
    category: 'Undead',
    habitat: 'Mire Marsh, Deep Mines & Miasma Fog',
    baseHp: 52,
    baseDamage: 16,
    baseSpeed: 96,
    variants: ['Fog Stalker', 'Tunnel Crawler', 'Dread Fog Stalker'],
    lore: 'Gaunt mist-bound predators that prowl thick fog banks and ambush careless travelers.',
    behavior: 'Dashes rapidly with short attack windups; thrives during Miasma Fog.',
    weakness: 'Reveal with Brazier Torches; punish fast lunges with daggers or parries.',
    drops: ['gold_coin', 'shadow_herb', 'bone_shard'],
  },
  blight_hound: {
    name: 'Blight Hound',
    threat: 'Moderate',
    category: 'Beast',
    habitat: 'Ashen Meadow & Blighted Ruins',
    baseHp: 40,
    baseDamage: 13,
    baseSpeed: 112,
    variants: ['Blight Hound', 'Dread Blight Hound'],
    lore: 'Feral pack beasts twisted by blighted ruins into tireless night-runners.',
    behavior: 'Fast flanking rushers that pressure archers and breach open gates.',
    weakness: 'Low poise; spears hold them at bay and irrigated trenches bog them down.',
    drops: ['gold_coin', 'bone_shard', 'raw_meat', 'fang_trophy'],
  },
  crypt_knight: {
    name: 'Crypt Knight',
    threat: 'High',
    category: 'Undead',
    habitat: 'Blighted Ruins, Shattered Crags & Crypts',
    baseHp: 82,
    baseDamage: 20,
    baseSpeed: 54,
    variants: ['Crypt Knight', "Elder's Trial Warden", 'Dread Crypt Knight'],
    lore: 'Oath-broken garrison champions entombed in corroded plate and bound by violet runes.',
    behavior: 'Heavily armored vanguard capable of smashing stone walls if left unchecked.',
    weakness: 'Battleaxes cleave armor (+25% dmg) and crossbows punch through plate; stagger with heavy maces.',
    drops: ['gold_coin', 'iron_ore', 'coal_ore', 'bone_shard'],
  },
  necromancer: {
    name: 'Necromancer',
    threat: 'Boss',
    category: 'Coven',
    habitat: 'Blighted Ruins, Deep Crypts & Night Sieges',
    baseHp: 98,
    baseDamage: 19,
    baseSpeed: 52,
    variants: ['Necromancer', 'Crypt Warden Malakor', 'Dread Necromancer'],
    lore: 'Coven cultists channeling the dying world’s rot to raise endless waves of corpses.',
    behavior: 'Fires dark soul bolts from afar and summons Risen Corpses & Risen Thralls mid-battle.',
    weakness: 'Close the gap quickly with mounts or spears; drops Soul Shards & Runestones.',
    drops: ['gold_coin', 'soul_shard', 'runestone', 'bone_shard'],
  },
  wraith: {
    name: 'Barrow Wraith',
    threat: 'High',
    category: 'Undead',
    habitat: 'Mire Marsh, Blighted Ruins & Crypts',
    baseHp: 64,
    baseDamage: 17,
    baseSpeed: 78,
    variants: ['Barrow Wraith', 'Dread Barrow Wraith'],
    lore: 'Spectral guardians of ancient barrows, drifting through walls to drain the living.',
    behavior: 'Phases through fortifications at night, draining warmth and health on touch.',
    weakness: 'Holy spells and runesteel weapons disrupt their ethereal form; torchlight repels.',
    drops: ['gold_coin', 'soul_shard', 'shadow_herb'],
  },
  dire_bat: {
    name: 'Dire Bat',
    threat: 'Moderate',
    category: 'Beast',
    habitat: 'Shattered Crags, Mines & Night Skies',
    baseHp: 38,
    baseDamage: 12,
    baseSpeed: 124,
    variants: ['Dire Bat', 'Cavern Bat', 'Dread Dire Bat'],
    lore: 'Twine-winged abominations nesting in ruined towers and mine shafts, emerging at dusk to hunt.',
    behavior: 'Swoops from above in erratic patterns, striking then retreating to regroup.',
    weakness: 'Crossbows and spells punish their approach; keep shields angled overhead.',
    drops: ['gold_coin', 'bone_shard'],
  },
  plague_rider: {
    name: 'Plague Rider',
    threat: 'Boss',
    category: 'Coven',
    habitat: 'Blood Moon Sieges · Ashen Keep Warbands',
    baseHp: 140,
    baseDamage: 24,
    baseSpeed: 104,
    variants: ['Plague Rider', 'Dread Plague Rider'],
    lore: 'Fallen knights mounted on undead steeds, spreading contagion across the frontier.',
    behavior: 'Charges at high speed, trampling walls and colonists with a sweeping plague glaive.',
    weakness: 'Stone walls slow their charge; fire spells ignite their plague shroud.',
    drops: ['gold_coin', 'soul_shard', 'iron_ore', 'runestone'],
  },
  bone_golem: {
    name: 'Ossuary Colossus',
    threat: 'Boss',
    category: 'Construct',
    habitat: 'Deep Mine Vaults & Blighted Ruins',
    baseHp: 175,
    baseDamage: 28,
    baseSpeed: 46,
    variants: ['Ossuary Colossus', 'Ossuary Overseer', 'Dread Ossuary Colossus'],
    lore: 'A towering reliquary of fused skulls, granite slabs, and iron bands ignited by a smoldering ember furnace within its ribcage.',
    behavior: 'Slow, unstoppable juggernaut wielding a colossal stone-bound bone maul that shatters shields and palisades.',
    weakness: 'Battleaxes cleave its heavy plating (+25% dmg); kite its sluggish swings with arrows or frost bolts.',
    drops: ['gold_coin', 'bone_shard', 'stone', 'iron_ore', 'runestone', 'soul_shard'],
  },
  mana_slime: {
    name: 'Azure Mana Slime',
    threat: 'Moderate',
    category: 'Mythical',
    habitat: 'Heartlands Glades, Ley Springs & Suncrest Meadows',
    baseHp: 54,
    baseDamage: 14,
    baseSpeed: 74,
    variants: ['Azure Mana Slime', 'Dread Azure Mana Slime'],
    lore: 'A glistening blob of condensed world-aether drawn from Aurelion’s ley lines, housing a warm golden mana core within its translucent body.',
    behavior: 'Bounds eagerly toward spells and adventurers, slamming with elastic force while shedding shimmering droplets.',
    weakness: 'Blunt maces and fire disrupt its core; harvest its gel for sweet jellies and Aether Surge Draughts.',
    drops: ['gold_coin', 'mana_gel', 'arcane_powder'],
  },
  forest_dryad: {
    name: 'Sylvan Dryad',
    threat: 'Moderate',
    category: 'Mythical',
    habitat: 'Gloomwood Groves & Thornmire Border Woods',
    baseHp: 76,
    baseDamage: 18,
    baseSpeed: 84,
    variants: ['Sylvan Dryad', 'Grove Dryad', 'Dread Sylvan Dryad'],
    lore: 'An ancient spirit of living bark, moss, and star-blossoms crowned with budding antlers, awakened wherever old woods drink raw magic.',
    behavior: 'Glides above undergrowth casting piercing emerald fae-bolts, keeping range when pressed.',
    weakness: 'Woodcutter axes and fire sear its bark mantle; yields prized Sylvan Fae Crystals.',
    drops: ['gold_coin', 'fae_crystal', 'sunleaf_herb', 'shadow_herb'],
  },
  mire_basilisk: {
    name: 'Fen Basilisk',
    threat: 'High',
    category: 'Mythical',
    habitat: 'Thornmire Fen Deep Bogs & Mire Marshes',
    baseHp: 106,
    baseDamage: 21,
    baseSpeed: 82,
    variants: ['Fen Basilisk', 'Dread Fen Basilisk'],
    lore: 'A crested serpent-drake veiled in emerald scales and a flared golden hood that stalks misty fen channels beneath the lotus blooms.',
    behavior: 'Rears its gilded hood to spit virulent emerald venom bolts before lunging in with fang-first strikes.',
    weakness: 'Side-step its telegraphed venom spit and strike its pale underbelly with spears or arrows.',
    drops: ['gold_coin', 'basilisk_fang', 'lotus_petal', 'raw_hide'],
  },
  sun_griffin: {
    name: 'Suncrest Griffin',
    threat: 'High',
    category: 'Mythical',
    habitat: 'Suncrest Highlands Ridges & Gilded Cliffs',
    baseHp: 112,
    baseDamage: 23,
    baseSpeed: 114,
    variants: ['Suncrest Griffin', 'Dread Suncrest Griffin'],
    lore: 'Noble yet fiercely territorial half-eagle, half-lion guardians nesting on sunlit saffron terraces across the eastern highlands.',
    behavior: 'Soars unobstructed over fences and walls, diving rapidly with razor talons before banking around to strike again.',
    weakness: 'Timed shield parries stagger its diving charge; arrows ground it from afar.',
    drops: ['gold_coin', 'griffin_feather', 'raw_meat', 'saffron_threads'],
  },
  frost_wyvern: {
    name: 'Frostfang Wyvern',
    threat: 'High',
    category: 'Mythical',
    habitat: 'Frostfang Reach Snow Peaks & Shattered Crags',
    baseHp: 118,
    baseDamage: 22,
    baseSpeed: 102,
    variants: ['Frostfang Wyvern', 'Dread Frostfang Wyvern'],
    lore: 'A horned lesser dragon armored in glacial slate scales that circles frozen fjords and high crag spires when winter gales howl.',
    behavior: 'Beats overhead across obstacles and unleashes shards of piercing frost breath before sweeping down to rend.',
    weakness: 'Fire spells and heavy battleaxes crack its glacial plates (+25% axe cleave).',
    drops: ['gold_coin', 'wyvern_scale', 'frostbloom_herb', 'bone_shard'],
  },
  ember_phoenix: {
    name: 'Ashen Phoenix',
    threat: 'Boss',
    category: 'Mythical',
    habitat: 'Ashen Marches Volcanic Wastes, Blighted Ruins & Blood Moon Skies',
    baseHp: 192,
    baseDamage: 30,
    baseSpeed: 98,
    variants: ['Ashen Phoenix', 'Dread Ashen Phoenix'],
    lore: 'A mythic solar firebird born from stray sparks of Aurelion’s eternal pact, trailing ribbons of liquid flame across cinder-choked skies.',
    behavior: 'Circles high above fortifications launching blazing ember-volleys and explosive triple-bolt surges when wounded.',
    weakness: 'Dodge through its telegraphed fireballs and counter with frost magic, runesteel, or Fae-Tempered weapons.',
    drops: ['gold_coin', 'phoenix_ash', 'soul_shard', 'runestone', 'ember_frond'],
  },
  goblin_raider: {
    name: 'Goblin Raider',
    threat: 'Low',
    category: 'Monster',
    habitat: 'Meadows, Forest Roads, Goblin Ambushes & Outskirts',
    baseHp: 42,
    baseDamage: 12,
    baseSpeed: 102,
    variants: ['Goblin Raider', 'Goblin Cutpurse', 'Dread Goblin Chief'],
    lore: 'Cackling green-skinned scavengers with jagged scrap-cleavers and pointed ears—a staple menace along every otherworld frontier road. Friendly to Monster-born heroes and Ironfang Horde allies.',
    behavior: 'Scurries in agile flanking packs, lunging quickly before retreating when outnumbered.',
    weakness: 'Light frame falls swiftly to sweeping sword arcs, bows, or shield ripostes. Peaceful toward Monster players!',
    drops: ['gold_coin', 'copper_ore', 'raw_meat', 'wood'],
  },
  orc_brute: {
    name: 'Orc Brute',
    threat: 'High',
    category: 'Monster',
    habitat: 'Shattered Crags, Frostfang Passes & Warparty Raids',
    baseHp: 112,
    baseDamage: 24,
    baseSpeed: 74,
    variants: ['Orc Brute', 'Blood-Iron Berserker', 'Dread Orc Warboss'],
    lore: 'Massive emerald-hide warriors crowned with jutting tusks and iron shoulder plates. Fierce in battle yet fiercely loyal to their own warrens and kin.',
    behavior: 'Charges straight through barricades swinging a heavy notched war-cleaver.',
    weakness: 'Heavy windups invite shield parries and ranged kiting. Respects Monster-born players and Ironfang Horde oath!',
    drops: ['gold_coin', 'iron_ore', 'raw_meat', 'cured_leather'],
  },
  kobold_scout: {
    name: 'Kobold Scout',
    threat: 'Moderate',
    category: 'Monster',
    habitat: 'Highland Ridges, Quarries, Deep Mines & Caves',
    baseHp: 48,
    baseDamage: 14,
    baseSpeed: 112,
    variants: ['Kobold Scout', 'Kobold Sapper', 'Dread Kobold Trapper'],
    lore: 'Scaled, snouted draconic burrowers carrying copper-tipped spears and pouches of shiny pebbles.',
    behavior: 'Darts briskly around targets and pelts adventurers from mid-range with makeshift throwing darts.',
    weakness: 'Fragile carapace cracks under blunt maces and frost magic. Peaceful toward Monster players.',
    drops: ['gold_coin', 'copper_ore', 'stone', 'coal_ore'],
  },
  mimic_chest: {
    name: 'Treasure Mimic',
    threat: 'High',
    category: 'Monster',
    habitat: 'Ruins, Crypts, Dungeons & Cursed Reliquary Events',
    baseHp: 96,
    baseDamage: 25,
    baseSpeed: 68,
    variants: ['Treasure Mimic', 'Gilded Reliquary Mimic', 'Dread Mimic'],
    lore: 'An infamous shapeshifting predator disguised as an iron-bound loot chest—complete with dripping crimson tongue and razor-sharp oak fangs.',
    behavior: 'Snaps violently with sudden lunging bites and never retreats once disturbed.',
    weakness: 'Slow chase speed; fire spells and axes split its timber lid (+25% axe cleave). Rich coin & rune drops!',
    drops: ['gold_coin', 'iron_ingot', 'runestone', 'soul_shard'],
  },
  demon_general: {
    name: 'Abyssal Lieutenant',
    threat: 'Boss',
    category: 'Demonic',
    habitat: 'Crimson Rift Tears, Blood Eclipses & Ashen Marches',
    baseHp: 240,
    baseDamage: 30,
    baseSpeed: 84,
    variants: ['Abyssal Lieutenant', 'General Xaroth', 'Dread Abyssal Lieutenant'],
    lore: 'Horned obsidian warlords dispatched through dimensional fractures by Demon King Malgorth to enforce the Obsidian Seal across the five provinces.',
    behavior: 'Hurls twin hellfire orbs from afar, sweeps a flaming greatsword up close, and never yields—even to Monster-born heroes.',
    weakness: 'Order of the Dawnblade oath deals +22% radiant smite damage! Dodge lateral hellfire fans between combos.',
    drops: ['gold_coin', 'soul_shard', 'runestone', 'phoenix_ash', 'iron_ingot'],
  },
  demon_king: {
    name: 'Demon King Malgorth',
    threat: 'Boss',
    category: 'Demonic',
    habitat: 'Ashcoven Altar (Ashen Marches) · Sovereign’s Warhorn Showdown',
    baseHp: 680,
    baseDamage: 38,
    baseSpeed: 86,
    variants: ['Demon King Malgorth', 'Ascended Malgorth'],
    lore: 'The Sovereign of Cinders who orchestrated the Pale Sundering and widened the rift that dragged your soul into this world. Feared by humans and free monsters alike.',
    behavior: 'Three-phase raid boss: (I) triple hellfire fans & sweeping greatsword, (II) 8-way meteor rings & obsidian thrall summons, (III) Eclipse Cataclysm 12-way hellfire novas & rapid enrage volleys.',
    weakness: 'Prepare healing salves, high-tier armor (or maxed wild agility), and Dawnblade radiant smite (+22%). Strafe perpendicularly around meteor rings!',
    drops: ['gold_coin', 'soul_shard', 'phoenix_ash', 'runestone', 'iron_ingot'],
  },
};

export type ChampionBestiaryId =
  | 'demon_king_malgorth'
  | 'crypt_warden_malakor'
  | 'ossuary_overseer'
  | 'trial_warden'
  | 'dread_elite'
  | 'risen_thrall';

export interface ChampionBestiaryDef {
  id: ChampionBestiaryId;
  name: string;
  title: string;
  baseKind: EnemyKind;
  rank: 'World Boss' | 'Dungeon Boss' | 'Trial Boss' | 'Elite Variant' | 'Summoned';
  aura: 'boss' | 'elite' | 'summon';
  habitat: string;
  baseHp: number;
  baseDamage: number;
  baseSpeed: number;
  statNote?: string;
  variants?: string[];
  lore: string;
  behavior: string;
  weakness: string;
  drops: string[];
}

export const CHAMPION_BESTIARY_DEFS: Record<ChampionBestiaryId, ChampionBestiaryDef> = {
  demon_king_malgorth: {
    id: 'demon_king_malgorth',
    name: 'Malgorth, Ashen Demon King',
    title: 'Sovereign of Cinders & Lord of the Eclipse',
    baseKind: 'demon_king',
    rank: 'World Boss',
    aura: 'boss',
    habitat: 'Ashen Marches · Ashcoven Altar / Sovereign’s Warhorn',
    baseHp: 680,
    baseDamage: 38,
    baseSpeed: 86,
    statNote: '3 Combat Phases · Scales with Ascension Cycle & Hero Level',
    lore: 'Crowned in molten ash and draped in ruined royal crimson, Malgorth shattered the Crown during the Pale Sundering. Defeating him fulfills the Main Saga and crowns you Hero of the Five Provinces.',
    behavior: 'Transitions at 66% HP (Shatter the Sky: 8-way meteor rings + thrall call) and 33% HP (Eclipse Cataclysm: enraged 5-orb spreads + 12-way novas).',
    weakness: 'Bring healing salves, dodge wide on phase transitions, and swear to the Order of the Dawnblade for +22% radiant smite damage.',
    drops: ['gold_coin', 'soul_shard', 'phoenix_ash', 'runestone'],
  },
  crypt_warden_malakor: {
    id: 'crypt_warden_malakor',
    name: 'Crypt Warden Malakor',
    title: 'Keeper of the Deep Catacombs',
    baseKind: 'necromancer',
    rank: 'Dungeon Boss',
    aura: 'boss',
    habitat: 'Crypt Dungeon · Depth 3 Sanctum',
    baseHp: 145,
    baseDamage: 22,
    baseSpeed: 62,
    statNote: 'Scales with level & dungeon depth (+20%/lv)',
    lore: 'Once the arch-curate tasked with sealing the barrow vaults, Malakor broke his own wards to command the dead resting beneath the frontier.',
    behavior: 'Refuses to retreat. Hurls long-range soul bolts while raising Risen Corpses, and calls two emergency Risen Thralls once driven below 35% HP.',
    weakness: 'Break line of sight behind crypt pillars, clear his thrall screen quickly, and interrupt casting with fast melee pressure.',
    drops: ['gold_coin', 'soul_shard', 'runestone', 'bone_shard'],
  },
  ossuary_overseer: {
    id: 'ossuary_overseer',
    name: 'Ossuary Overseer',
    title: 'Reliquary Juggernaut of the Deep Shafts',
    baseKind: 'bone_golem',
    rank: 'Dungeon Boss',
    aura: 'boss',
    habitat: 'Abandoned Mine · Depth 3 Vault',
    baseHp: 185,
    baseDamage: 28,
    baseSpeed: 62,
    statNote: 'Highest base HP & melee impact in the realm',
    lore: 'Forged from collapsed mine timbers, iron ore carts, and the bones of trapped miners fused together by subterranean ember-runes.',
    behavior: 'Stalks faster than surface Ossuary Colossi and never flees. Punishes tight tunnels with crushing maul sweeps.',
    weakness: 'Battleaxes cleave its heavy plating (+25% dmg). Lure it into wide caverns before trading blows with spears, bows, or crossbows.',
    drops: ['gold_coin', 'bone_shard', 'stone', 'iron_ore', 'runestone', 'soul_shard'],
  },
  trial_warden: {
    id: 'trial_warden',
    name: "Elder's Trial Warden",
    title: 'Champion of the Plaza Ordeal',
    baseKind: 'crypt_knight',
    rank: 'Trial Boss',
    aura: 'boss',
    habitat: 'Settlement Plazas · Trial by Combat',
    baseHp: 135,
    baseDamage: 22,
    baseSpeed: 82,
    statNote: 'Spawns 2 levels above the accused (+22%/lv)',
    lore: 'When a traveler demands Trial by Combat before a village Elder after bloodshed within the walls, the Elder summons their sworn plaza champion in full blackened plate.',
    behavior: 'Far swifter than ordinary Crypt Knights and unyielding in melee; wields extended reach (42 px) to punish backpedaling.',
    weakness: 'Time shield parries against heavy lunges or cleave through plate with battleaxes and crossbows. Alternatively pay the blood-wergild fine.',
    drops: ['gold_coin', 'iron_ore', 'coal_ore', 'bone_shard'],
  },
  dread_elite: {
    id: 'dread_elite',
    name: 'Dread Elite',
    title: 'Blood-Touched Warband Captain',
    baseKind: 'crypt_knight',
    rank: 'Elite Variant',
    aura: 'elite',
    habitat: 'Night Raid Vanguards · Blood Moons · High-Tier Biomes',
    baseHp: 112,
    baseDamage: 24,
    baseSpeed: 62,
    statNote: '+32–38% HP · +15–18% DMG · +6–8 Speed · +55% Coins & +45% XP',
    variants: [
      'Dread Shambling Corpse',
      'Dread Bone Archer',
      'Dread Highway Bandit',
      'Dread Crypt Weaver',
      'Dread Fog Stalker',
      'Dread Blight Hound',
      'Dread Barrow Wraith',
      'Dread Crypt Knight',
      'Dread Necromancer',
      'Dread Plague Rider',
      'Dread Ossuary Colossus',
    ],
    lore: 'Any hostile mob touched by the Blood Moon or promoted to lead a frontier raid squad rises under the "Dread" prefix, radiating heightened vigor and malice.',
    behavior: 'Leads raid columns with accelerated movement. Dread Bone Archers fire faster projectiles (300 px/s) and loose double-shot salvos.',
    weakness: 'Isolate the Dread captain from its pack using barricades or archers; defeating one grants guaranteed bonus gold, arrows, and rare rune drops.',
    drops: ['gold_coin', 'runestone', 'soul_shard', 'arrow_bundle', 'bone_shard'],
  },
  risen_thrall: {
    id: 'risen_thrall',
    name: 'Risen Thrall',
    title: 'Necromancer Summoned Undead',
    baseKind: 'corpse',
    rank: 'Summoned',
    aura: 'summon',
    habitat: 'Summoned in Combat by Necromancers & Malakor',
    baseHp: 34,
    baseDamage: 11,
    baseSpeed: 70,
    statNote: 'Spawns 1 level below its summoner (+16%/lv)',
    variants: ['Risen Thrall', 'Risen Corpse'],
    lore: 'Hastily knit cadavers dragged up from ash and gravesoil when a Necromancer channels dark rites or panics beneath a hero’s blade.',
    behavior: 'Slightly quicker and frailer than wandering Shambling Corpses; immediately enters hunt state to screen its master from melee attackers.',
    weakness: 'Slaying their Necromancer stops further reinforcements. Wide sword or spear sweeps drop multiple thralls before they box you in.',
    drops: ['gold_coin', 'bone_shard'],
  },
};

export interface WildlifeBestiaryDef {
  name: string;
  habitat: string;
  temperament: 'Passive' | 'Skittish' | 'Territorial' | 'Predator';
  variants?: string[];
  lore: string;
  behavior: string;
  drops: string[];
}

export const WILDLIFE_BESTIARY_DEFS: Record<AnimalKind, WildlifeBestiaryDef> = {
  deer: {
    name: 'Frontier Stag',
    habitat: 'Ashen Meadow & Gloomwood',
    temperament: 'Skittish',
    variants: ['Frontier Stag', 'Woodland Stag'],
    lore: 'Fleet-footed woodland stags with branched antlers that graze near clearings and streams.',
    behavior: 'Drinks at rivers, forages berry bushes, rests by night, and bolts when startled.',
    drops: ['deer_carcass', 'antler_horn'],
  },
  boar: {
    name: 'Bristleback Boar',
    habitat: 'Gloomwood & Mire Marsh',
    temperament: 'Territorial',
    variants: ['Bristleback Boar', 'Bog Boar'],
    lore: 'Thick-hided tusked wild swine rooting through fallen timber and mushroom glades — distinct from domesticated village hogs.',
    behavior: 'Forages mushrooms & roots; charges if cornered or provoked.',
    drops: ['boar_carcass'],
  },
  wolf: {
    name: 'Timber Wolf',
    habitat: 'Gloomwood, Crags & Ruins',
    temperament: 'Predator',
    variants: ['Timber Wolf', 'Crag Wolf', 'Ashen Wolf'],
    lore: 'Keen-scented pack hunters patrolling dusk-lit woods, rocky passes, and ash-choked ruins.',
    behavior: 'Hunts rabbits and deer; stalks encroaching travelers in small packs, shy of bright torches.',
    drops: ['wolf_carcass', 'fang_trophy'],
  },
  bear: {
    name: 'Crag Grizzly',
    habitat: 'Gloomwood & Shattered Crags',
    temperament: 'Territorial',
    variants: ['Crag Grizzly'],
    lore: 'Massive frontier bears that claim boulder dens and berry thickets.',
    behavior: 'Forages berries and drinks at streams; fiercely defends territory when approached closely.',
    drops: ['bear_carcass', 'fang_trophy'],
  },
  rabbit: {
    name: 'Meadow Hare',
    habitat: 'Ashen Meadow',
    temperament: 'Skittish',
    variants: ['Meadow Hare'],
    lore: 'Quick burrowing hares grazing clover and wild herbs across open meadows.',
    behavior: 'Active by day, sleeps at night, flees swiftly from predators and footsteps.',
    drops: ['hare_carcass'],
  },
  goat: {
    name: 'Crag Ibex',
    habitat: 'Shattered Crags',
    temperament: 'Skittish',
    variants: ['Crag Ibex'],
    lore: 'Sure-footed horned goats traversing scree ridges and stony outcrops.',
    behavior: 'Grazes high stone terraces and sleeps near shelter rocks at night.',
    drops: ['mutton_carcass', 'antler_horn'],
  },
  crow: {
    name: 'Carrion Crow',
    habitat: 'Gloomwood, Crags, Marsh & Ruins',
    temperament: 'Skittish',
    variants: ['Carrion Crow', 'Gloomwood Crow', 'Crag Raven', 'Mire Crow'],
    lore: 'Watchful black scavengers circling ruined towers, crag cliffs, and marsh trees.',
    behavior: 'Glides between clearings day and night, scattering when danger nears.',
    drops: ['feathers', 'bone_shard'],
  },
  mire_croc: {
    name: 'Mire Lurker',
    habitat: 'Mire Marsh',
    temperament: 'Predator',
    variants: ['Mire Lurker'],
    lore: 'Armored marsh reptiles lurking along reed-choked bog channels.',
    behavior: 'Basks near marsh water and snaps at prey wading too close.',
    drops: ['croc_carcass', 'fang_trophy'],
  },
  cow: {
    name: 'Dairy Cow',
    habitat: 'Village Pens',
    temperament: 'Passive',
    variants: ['Dairy Cow', 'Town Bull', 'Bull Calf', 'Heifer Calf'],
    lore: 'Docile settlement cattle tended in timber paddocks for milk, beef, and hides.',
    behavior: 'Grazes calmly within village pens, breeds calves in pairs, and sleeps after dusk.',
    drops: ['beef_carcass'],
  },
  sheep: {
    name: 'Woolly Sheep',
    habitat: 'Village Pens & Meadows',
    temperament: 'Passive',
    variants: ['Woolly Ewe', 'Woolly Ram', 'Wild Ewe', 'Wild Ram', 'Ram Lamb', 'Ewe Lamb'],
    lore: 'Thick-fleeced flocks raised for warm wool and frontier cloth, with hardy feral ewes near meadows.',
    behavior: 'Grazes peacefully in flocks and rests under nightfall.',
    drops: ['mutton_carcass', 'wool'],
  },
  pig: {
    name: 'Village Hog',
    habitat: 'Village Pens & Frontier Clearings',
    temperament: 'Passive',
    variants: ['Village Sow', 'Breeding Boar', 'Foraging Sow', 'Tusker Boarlet', 'Boar Piglet', 'Sow Piglet'],
    lore: 'Stout farmstead hogs raised in settlement pens for pork, kept distinct from wild bristleback boars.',
    behavior: 'Trots around troughs and roots for scraps and acorns.',
    drops: ['pork_carcass'],
  },
  chicken: {
    name: 'Farm Fowl',
    habitat: 'Village Pens',
    temperament: 'Passive',
    variants: ['Town Hen', 'Farm Rooster', 'Cockerel Chick', 'Pullet Chick'],
    lore: 'Clucking hens and roosters providing fresh eggs and fletching feathers.',
    behavior: 'Pecks for grain by day and roosts quietly at night.',
    drops: ['fowl_carcass', 'feathers'],
  },
  cat: {
    name: 'Barn Cat',
    habitat: 'Villages & Strongholds',
    temperament: 'Passive',
    variants: ['Barn Cat'],
    lore: 'Alert mousers keeping village granaries free of cellar rats.',
    behavior: 'Prowls around cottages and hunts nearby rats.',
    drops: ['wool'],
  },
  rat: {
    name: 'Cellar Rat',
    habitat: 'Alleys, Ruins & Marshes',
    temperament: 'Skittish',
    variants: ['Cellar Rat', 'Field Rat', 'Marsh Rat', 'Ruin Rat'],
    lore: 'Scurrying vermin drawn to grain stores, crop fields, marshes, and damp ruins.',
    behavior: 'Darts along walls and flees barn cats.',
    drops: ['bone_shard'],
  },
  bird: {
    name: 'Songbird',
    habitat: 'Ashen Meadow & Villages',
    temperament: 'Skittish',
    variants: ['Songbird', 'Meadow Thrush'],
    lore: 'Small frontier thrushes fluttering above clearings and eaves.',
    behavior: 'Flits in short arcs by day and perches quietly at night.',
    drops: ['feathers'],
  },
};

export type FaunaBestiaryId =
  | 'ashwood_steed'
  | 'warhorse'
  | 'shadow_worg'
  | 'messenger_raven'
  | 'carrier_pigeon'
  | 'honeybee_swarm';

export interface FaunaBestiaryDef {
  id: FaunaBestiaryId;
  name: string;
  role: 'Mount' | 'Courier Bird' | 'Apiary Fauna';
  mountId?: Exclude<MountId, 'none'>;
  habitat: string;
  baseHp?: number;
  speedBonus?: number;
  armorBonus?: number;
  stealthBonus?: number;
  costGold?: number;
  variants?: string[];
  lore: string;
  behavior: string;
  utility: string;
  yields: string[];
}

export const FAUNA_BESTIARY_DEFS: Record<FaunaBestiaryId, FaunaBestiaryDef> = {
  ashwood_steed: {
    id: 'ashwood_steed',
    name: 'Ashwood Steed',
    role: 'Mount',
    mountId: 'ashwood_steed',
    habitat: 'Settlement Stables · Guild Trade Roads',
    baseHp: 160,
    speedBonus: MOUNTS.ashwood_steed.speedBonus,
    armorBonus: MOUNTS.ashwood_steed.armorBonus,
    stealthBonus: MOUNTS.ashwood_steed.stealthBonus,
    costGold: MOUNTS.ashwood_steed.costGold,
    variants: ['Ashwood Steed', 'Caravan Draft Horse'],
    lore: 'Sure-footed frontier horses bred along the Ashwood borderlands. They serve both as swift riding mounts and as the tireless draft teams pulling covered guild trade wagons between settlements.',
    behavior: 'Waits calmly where hitched or grazes beside stable posts until whistled or mounted.',
    utility: 'Grants +72 travel speed and +1 armor while ridden. Can be purchased from town stablemasters or tethered inside fenced paddocks.',
    yields: [],
  },
  warhorse: {
    id: 'warhorse',
    name: 'Armored Warhorse',
    role: 'Mount',
    mountId: 'warhorse',
    habitat: 'Stronghold Stables · Guard Garrisons',
    baseHp: 260,
    speedBonus: MOUNTS.warhorse.speedBonus,
    armorBonus: MOUNTS.warhorse.armorBonus,
    stealthBonus: MOUNTS.warhorse.stealthBonus,
    costGold: MOUNTS.warhorse.costGold,
    variants: ['Armored Warhorse', 'Garrison Charger'],
    lore: 'Heavy destriers clad in riveted steel barding and caparisons, trained to hold their stride when undead warbands hammer the gates.',
    behavior: 'Unflinching near combat and torchlight; ridden by stronghold patrols and veteran frontier knights.',
    utility: 'Grants +82 travel speed and +6 heavy armor while mounted, with 260 mount vitality for breaching siege lines.',
    yields: [],
  },
  shadow_worg: {
    id: 'shadow_worg',
    name: 'Shadow Worg',
    role: 'Mount',
    mountId: 'shadow_worg',
    habitat: 'Ashborn & Frontier Beastmasters · Night Roads',
    baseHp: 200,
    speedBonus: MOUNTS.shadow_worg.speedBonus,
    armorBonus: MOUNTS.shadow_worg.armorBonus,
    stealthBonus: MOUNTS.shadow_worg.stealthBonus,
    costGold: MOUNTS.shadow_worg.costGold,
    variants: ['Shadow Worg'],
    lore: 'A massive obsidian-pelted dire wolf broken to saddle by frontier outriders. Its padded paws carry riders across ash and bog faster than any horse.',
    behavior: 'Prowls quietly when dismounted; low-slung stride masks its rider inside dusk shadows and fog banks.',
    utility: 'Fastest mount in the realm (+95 speed, +2 armor, +5 stealth), ideal for scouting Blighted Ruins and slipping past night patrols.',
    yields: [],
  },
  messenger_raven: {
    id: 'messenger_raven',
    name: 'Messenger Raven',
    role: 'Courier Bird',
    habitat: 'Raven Coops · Overworld Skies',
    variants: ['Messenger Raven'],
    lore: 'Trained jet-black ravens housed inside timber village coops, sworn to bear urgent frontier decrees, raid warnings, and faction dispatches over hostile terrain.',
    behavior: 'Launches from Raven Coops in high arcing flights clutching a wax-sealed scroll, ignoring ground walls and fog.',
    utility: 'Dispatches faction orders, stronghold supply calls, and urgent warnings directly through any Settlement Raven Coop.',
    yields: [],
  },
  carrier_pigeon: {
    id: 'carrier_pigeon',
    name: 'Carrier Pigeon',
    role: 'Courier Bird',
    habitat: 'Raven Coops · Settlement Eaves',
    variants: ['Carrier Pigeon'],
    lore: 'Snow-plumed homing birds raised by guild clerks and innkeepers to carry trade ledgers, market quotes, and personal correspondence between towns.',
    behavior: 'Flies swiftly from coop to coop with bright white wings and a scarlet-sealed parchment tied to its leg.',
    utility: 'Delivers inter-town trade letters and supply requests via Settlement Raven Coops.',
    yields: [],
  },
  honeybee_swarm: {
    id: 'honeybee_swarm',
    name: 'Apiary Honeybee',
    role: 'Apiary Fauna',
    habitat: 'Meadow Apiaries · Woven Straw Skeps',
    variants: ['Golden Honeybee Swarm'],
    lore: 'Docile golden bees kept in domed coiled-straw skeps beside orchards and herb plots. Their tireless humming marks a thriving frontier homestead.',
    behavior: 'Orbits woven apiary entrances by day gathering meadow nectar, sealing comb cells with fragrant golden wax.',
    utility: 'Maintained at built Apiary stations to yield raw honeycomb, processed into jarred honey, mead, cakes, and beeswax.',
    yields: ['honeycomb', 'honey_jar', 'beeswax'],
  },
};

export interface FishBestiaryDef {
  id: FishSpeciesId;
  name: string;
  rarity: 'Common' | 'Uncommon';
  habitat: string;
  rawHp: number;
  rawFood: number;
  perishDays: number;
  lore: string;
  behavior: string;
  culinaryUses: string[];
}

export const FISH_BESTIARY_DEFS: Record<FishSpeciesId, FishBestiaryDef> = {
  raw_fish: {
    id: 'raw_fish',
    name: 'Mire Trout',
    rarity: 'Common',
    habitat: 'Frontier Streams · Dark Ponds & Bridges',
    rawHp: 18,
    rawFood: 28,
    perishDays: 1.5,
    lore: 'Sleek speckled trout prized by village anglers for its sweet flesh that holds up well over campfire embers or inside smokehouses.',
    behavior: 'Rises eagerly along shaded banks and rain-rippled shallows; rain widens the bite window when angling.',
    culinaryUses: ['grilled_fish', 'smoked_fish', 'dried_fish'],
  },
  raw_pike: {
    id: 'raw_pike',
    name: 'River Pike',
    rarity: 'Uncommon',
    habitat: 'Deep Rivers · Fast Channels',
    rawHp: 20,
    rawFood: 30,
    perishDays: 1.5,
    lore: 'A lean, toothy ambush predator with olive-silver flanks that patrols sunken logs and dock pilings.',
    behavior: 'Strikes aggressively at worm bait and drags lines fast across the current; rewards steady reeling.',
    culinaryUses: ['grilled_pike', 'smoked_fish', 'dried_fish'],
  },
  raw_perch: {
    id: 'raw_perch',
    name: 'Silver Perch',
    rarity: 'Common',
    habitat: 'Clear Shallows · Village Docks',
    rawHp: 18,
    rawFood: 28,
    perishDays: 1.5,
    lore: 'Bright-scaled schooling fish netted daily by settlement fishermen to keep tavern pantries stocked.',
    behavior: 'Gathers in calm eddies near reeds and timber piers, biting reliably throughout daylight hours.',
    culinaryUses: ['grilled_perch', 'smoked_fish', 'dried_fish'],
  },
  raw_carp: {
    id: 'raw_carp',
    name: 'Marsh Carp',
    rarity: 'Uncommon',
    habitat: 'Reed-Choked Bogs · Mire Marsh Pools',
    rawHp: 22,
    rawFood: 32,
    perishDays: 1.5,
    lore: 'Broad-bodied bronze carp thriving in muddy marsh waters; the heartiest freshwater catch on the frontier.',
    behavior: 'Forages along silty bottoms near lily pads and cattails; favors warm rainstorms and baited hooks.',
    culinaryUses: ['grilled_carp', 'smoked_fish', 'dried_fish'],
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

export function getBackpackInventoryUsage(character: CharacterSave): {
  usedCells: number;
  totalCells: number;
} {
  const layout = solveBackpackLayout(character);
  const usedCells = layout.placed.reduce((sum, entry) => sum + entry.w * entry.h, 0);
  return {
    usedCells,
    totalCells: layout.cols * layout.rows,
  };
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
  race: RaceId = 'human',
  gender: 'male' | 'female' = 'male'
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

  const factions: Record<FactionId, number> = getInitialFactionStandings(race);
  const animalForm = isAnimalRace(race);
  const monsterForm = isMonsterRace(race);
  const animalSkills = getAnimalSkillsForRace(race);
  const animalSkillLevels: Partial<Record<AnimalSkillId, number>> = {};
  for (const sk of animalSkills) {
    animalSkillLevels[sk.id] = 1;
  }
  const initialLanguages = getInitialLanguageProficiencies(race);

  const naturalWeapon: WeaponDef = {
    id: `w_natural_${race}`,
    name: rDef.naturalAttackName ?? 'Natural Strike',
    kind: 'knuckles',
    material: 'blightbone',
    damage: rDef.naturalAttackDamage ?? 22,
    speed: race === 'wolf' || race === 'crow' ? 2.6 : race === 'deer' ? 2.2 : 1.75,
    range: rDef.naturalAttackRange ?? 46,
    staminaCost: 7,
    critMultiplier: 2.0,
    sprite: [...SPRITE_KNUCKLES],
    crafted: false,
  };

  return {
    id: `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    title,
    race,
    gender,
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
      maxHp: Math.max(80, 120 + rDef.hpBonus),
      maxStamina: 100 + (animalForm ? 30 : 0),
      maxMana: animalForm ? 0 : 80 + (rDef.manaBonus ?? 0),
      might: Math.max(4, 10 + rDef.mightBonus),
      agility: Math.max(4, 10 + rDef.agilityBonus),
      arcana: animalForm ? 0 : Math.max(4, 10 + rDef.arcanaBonus),
      stealth: Math.max(4, 10 + rDef.stealthBonus),
      defense: Math.max(2, 6 + rDef.defenseBonus),
      forging: animalForm ? 0 : Math.max(0, 2 + rDef.forgingBonus),
      gathering: 2 + (race === 'elf' || race === 'dwarf' || race === 'kobold' || animalForm ? 2 : 0),
    },
    professions: { ...DEFAULT_PROFESSIONS },
    professionXp: {},
    discoveredRecipes: animalForm ? [] : getDiscoveredStarterRecipes(),
    weapons: animalForm
      ? [naturalWeapon]
      : [
          starterSword,
          starterKnuckles,
          starterDagger,
        ],
    shields: animalForm ? [] : [starterShield],
    armors: animalForm
      ? []
      : [
          {
            ...starterChest,
            name: monsterForm ? 'Warren Hide Jerkin' : 'Traveler Jerkin',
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
    spells: animalForm ? [] : [starterSpell],
    unlockedMounts: [],
    activeMount: 'none',
    activeMountEntityId: null,
    equippedWeaponId: animalForm ? naturalWeapon.id : starterSword.id,
    equippedShieldId: animalForm ? null : starterShield.id,
    equippedOffhandWeaponId: null,
    equippedSpellId: animalForm ? '' : starterSpell.id,
    equippedArmor: animalForm
      ? {
          helm: null,
          chest: null,
          legs: null,
          boots: null,
          belt: null,
          ring: null,
          ring2: null,
        }
      : {
          helm: null,
          chest: starterChest.id,
          legs: starterLegs.id,
          boots: starterBoots.id,
          belt: starterBelt.id,
          ring: null,
          ring2: null,
        },
    inventory: animalForm
      ? race === 'wolf'
        ? [makeItem('raw_meat', 4), makeItem('hare_carcass', 1)]
        : race === 'bear'
          ? [makeItem('berries', 4), makeItem('raw_meat', 3), makeItem('honeycomb', 2)]
          : race === 'deer'
            ? [makeItem('berries', 6), makeItem('wild_apple', 3), makeItem('sunleaf_herb', 4)]
            : [makeItem('berries', 4), makeItem('hare_carcass', 1), makeItem('wheat_grain', 4)]
      : race === 'skeleton'
        ? [
            makeItem('wood', 12),
            makeItem('stone', 6),
            makeItem('iron_ore', 2),
            makeItem('wood_palisade', 4),
            makeItem('dirt_path', 4),
            makeItem('torch_post', 2),
            makeItem('bone_shard', 5),
            makeItem('shadow_herb', 3),
            makeItem('mana_vial', 2),
            makeItem('axe', 1),
            makeItem('pickaxe', 1),
            makeItem('shovel', 1),
            makeItem('hoe', 1),
            makeItem('fishing_rod', 1),
            makeItem('repair_hammer', 1),
            makeItem('wheat_seed', 3),
            ...(getStarterPhrasebookForRace(race) ? [makeItem(getStarterPhrasebookForRace(race)!, 1)] : []),
          ]
        : [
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
            ...(getStarterPhrasebookForRace(race) ? [makeItem(getStarterPhrasebookForRace(race)!, 1)] : []),
          ],
    equippedBackpackId: 'satchel',
    ownedBackpacks: ['satchel'],
    hotbar: animalForm
      ? [
          { kind: 'weapon', refId: naturalWeapon.id },
          animalSkills[0] ? { kind: 'animal_skill', skillId: animalSkills[0].id } : null,
          animalSkills[1] ? { kind: 'animal_skill', skillId: animalSkills[1].id } : null,
          animalSkills[2] ? { kind: 'animal_skill', skillId: animalSkills[2].id } : null,
          { kind: 'item', itemId: race === 'wolf' ? 'raw_meat' : 'berries' },
          { kind: 'item', itemId: race === 'deer' ? 'wild_apple' : race === 'wolf' ? 'hare_carcass' : 'raw_meat' },
          { kind: 'item', itemId: race === 'bear' ? 'honeycomb' : race === 'crow' ? 'wheat_grain' : 'sunleaf_herb' },
          null,
          null,
        ]
      : [
          { kind: 'weapon', refId: starterSword.id },
          { kind: 'weapon', refId: starterKnuckles.id },
          { kind: 'spell', refId: starterSpell.id },
          { kind: 'item', itemId: 'axe' },
          { kind: 'item', itemId: 'pickaxe' },
          { kind: 'item', itemId: 'shovel' },
          { kind: 'item', itemId: 'wood_palisade' },
          { kind: 'item', itemId: race === 'skeleton' ? 'bone_shard' : 'bread' },
          null,
        ],
    bestiary: {},
    knownBlueprints: [],
    gold: animalForm ? 0 : 1800,
    currencyVersion: 2,
    soulShards: 1,
    guildPoints: 10,
    factions,
    allegianceFaction:
      race === 'skeleton'
        ? 'ashen_order'
        : monsterForm
          ? 'monster_horde'
          : animalForm
            ? 'verdant_circle'
            : null,
    languages: initialLanguages,
    animalSkillLevels: animalForm ? animalSkillLevels : undefined,
    animalDualFavor: animalForm ? { kingdom: 10, monster: 10 } : undefined,
    firstFlameShards: { order: 0, instinct: 0, balance: 0 },
    threefoldEnding: null,
    createdAt: Date.now(),
  };
}

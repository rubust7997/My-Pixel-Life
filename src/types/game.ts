export type RegionId =
  | 'heartlands'
  | 'frostfang_reach'
  | 'thornmire_fen'
  | 'suncrest_highlands'
  | 'ashen_marches';

export type BiomeType =
  | 'ashen_meadow'
  | 'gloomwood'
  | 'shattered_crags'
  | 'mire_marsh'
  | 'blighted_ruins';

export type WeatherType = 'clear' | 'rain' | 'fog' | 'frost_gale' | 'blood_moon';

export type TileType =
  | 'grass'
  | 'forest_floor'
  | 'stone_ground'
  | 'marsh'
  | 'ruin_floor'
  | 'water'
  | 'trench'
  | 'irrigated_trench'
  | 'tilled_soil'
  | 'dirt_path'
  | 'cobble_path'
  | 'wood_bridge'
  | 'wood_floor'
  | 'stone_floor'
  | 'wood_wall'
  | 'wood_palisade'
  | 'stone_wall'
  | 'brick_wall'
  | 'wood_roof'
  | 'stone_roof'
  | 'wood_fence'
  | 'pen_gate'
  | 'town_gate'
  | 'gate_closed'
  | 'gate_open'
  | 'profession_sign'
  | 'torch_post'
  | 'campfire'
  | 'hearth'
  | 'forge'
  | 'anvil'
  | 'smelter'
  | 'mill'
  | 'guild_board'
  | 'alchemy_altar'
  | 'watchtower'
  | 'raven_coop'
  | 'bedroll'
  | 'bed'
  | 'wood_table'
  | 'chest'
  | 'mirror'
  | 'beast_groomer'
  | 'deed_sign'
  | 'door'
  | 'stairs_up'
  | 'stairs_down'
  | 'dungeon_entrance'
  | 'dungeon_chest'
  | 'stronghold_banner'
  | 'candelabra'
  | 'woven_rug'
  | 'rush_mat'
  | 'pelt_mat'
  | 'oak_bench'
  | 'bookshelf'
  | 'salting_barrel'
  | 'smoke_rack'
  | 'drying_rack'
  | 'market_stall'
  | 'apothecary_bench'
  | 'weapon_rack'
  | 'carpenter_bench'
  | 'tanning_vat'
  | 'grain_sacks'
  | 'butcher_block'
  | 'bakery_oven'
  | 'mason_bench'
  | 'loom_bench'
  | 'brewing_vat'
  | 'apiary'
  | 'oak_stool'
  | 'cupboard'
  | 'iron_lantern'
  | 'hunting_trap'
  | 'wildflower_turf'
  | 'snow_ground'
  | 'snow_path'
  | 'frost_marsh'
  | 'ice_sheet'
  | 'alpine_slate'
  | 'moss_stone'
  | 'peat_bog'
  | 'amber_turf'
  | 'limestone_ground'
  | 'ash_sand'
  | 'basalt_ground'
  | 'region_gate'
  | 'deep_ocean'
  | 'dock_plank'
  | 'mooring_post';

export type WorkstationKind =
  | 'campfire'
  | 'hearth'
  | 'bakery_oven'
  | 'smelter'
  | 'forge'
  | 'anvil'
  | 'mill'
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
  | 'apothecary_bench'
  | 'market_stall'
  | 'bookshelf'
  | 'weapon_rack'
  | 'grain_sacks'
  | 'guild_board'
  | 'mirror'
  | 'beast_groomer'
  | 'alchemy_altar'
  | 'raven_coop';

export type ResourceNodeType =
  | 'oak_tree'
  | 'pine_tree'
  | 'ironwood_tree'
  | 'marsh_willow'
  | 'birch_tree'
  | 'frost_cedar'
  | 'cypress_tree'
  | 'maple_tree'
  | 'apple_tree'
  | 'charred_oak'
  | 'stone_outcrop'
  | 'clay_bank'
  | 'copper_vein'
  | 'iron_vein'
  | 'silver_vein'
  | 'runestone_vein'
  | 'berry_bush'
  | 'juniper_bush'
  | 'shadow_herb'
  | 'sunleaf_herb'
  | 'frostbloom_herb'
  | 'bog_lotus'
  | 'saffron_crocus'
  | 'ember_fern'
  | 'blood_thistle'
  | 'mire_mushroom'
  | 'glowcap_shroom'
  | 'crypt_obelisk';

export type ResourceQuality = 'poor' | 'standard' | 'rich' | 'pristine';
export type TreeSizeVariant = 'sapling' | 'standard' | 'tall' | 'ancient';

export interface ResourceNode {
  id: string;
  type: ResourceNodeType;
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  biome: BiomeType;
  hitFlash: number;
  quality?: ResourceQuality;
  sizeVariant?: TreeSizeVariant;
}

export type CropType =
  | 'wheat'
  | 'barley'
  | 'hops'
  | 'sunroot'
  | 'nightshade'
  | 'ironbark'
  | 'flax'
  | 'cabbage'
  | 'garlic'
  | 'poppy'
  | 'chamomile'
  | 'mandrake';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export interface CropPlot {
  tx: number;
  ty: number;
  type: CropType;
  stage: number;
  growthProgress: number;
  watered: boolean;
}

export type PixelGrid16 = string[];

export type PlayableOriginKind = 'humanoid' | 'monster' | 'animal';

export type RaceId =
  | 'human'
  | 'elf'
  | 'dwarf'
  | 'ashborn'
  | 'goblin'
  | 'orc'
  | 'slime'
  | 'kobold'
  | 'skeleton'
  | 'wolf'
  | 'bear'
  | 'deer'
  | 'crow';

export interface RaceDef {
  id: RaceId;
  name: string;
  originKind: PlayableOriginKind;
  lore: string;
  bonuses: string;
  traitSummary?: string;
  limitations?: string;
  mightBonus: number;
  agilityBonus: number;
  arcanaBonus: number;
  stealthBonus: number;
  defenseBonus: number;
  forgingBonus: number;
  hpBonus: number;
  manaBonus?: number;
  speedBonus?: number;
  coldResistBonus?: number;
  canEquipHumanGear: boolean;
  canTradeHumanTowns: boolean;
  canForageLand: boolean;
  naturalAttackName?: string;
  naturalAttackDamage?: number;
  naturalAttackRange?: number;
}

export type MountId = 'none' | 'ashwood_steed' | 'warhorse' | 'shadow_worg';

export type BackpackId = 'satchel' | 'leather_pack' | 'traveler_rucksack' | 'ironbound_pack';

export interface MountDef {
  id: MountId;
  name: string;
  speedBonus: number;
  armorBonus: number;
  stealthBonus: number;
  costGold: number;
  spriteKey: string;
}

export type WeaponKind =
  | 'knuckles'
  | 'dagger'
  | 'axe'
  | 'sword'
  | 'mace'
  | 'spear'
  | 'bow'
  | 'crossbow'
  | 'staff';
export type WeaponMaterial = 'wood' | 'iron' | 'runesteel' | 'blightbone';

export type CraftQuality = 'crude' | 'standard' | 'fine' | 'masterwork';
export type FoodQuality = 'poor' | 'common' | 'good' | 'excellent' | 'masterwork';

export interface CraftHistory {
  craftedBy: string;
  qualityLabel: string;
  originTown: string;
  crafterLevel: number;
  material?: string;
  craftedDay?: number;
}

export type ArmorClassTier = 'cloth' | 'light' | 'medium' | 'heavy' | 'plate';

export interface ForgedComponentEntry {
  slotId: string;
  slotLabel: string;
  materialId: string;
  materialName: string;
  count: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  material: WeaponMaterial;
  damage: number;
  speed: number;
  range: number;
  staminaCost: number;
  critMultiplier: number;
  sprite: PixelGrid16;
  crafted: boolean;
  quality?: CraftQuality;
  valueGold?: number;
  temperLevel?: number;
  weight?: number;
  twoHanded?: boolean;
  isUnique?: boolean;
  uniqueEffect?: string;
  craftHistory?: CraftHistory;
  templateId?: string;
  templateName?: string;
  components?: ForgedComponentEntry[];
  durability?: number;
  maxDurability?: number;
}

export interface ShieldDef {
  id: string;
  name: string;
  material: WeaponMaterial;
  blockMitigation: number;
  parryWindow: number;
  armorBonus: number;
  sprite: PixelGrid16;
  crafted: boolean;
  quality?: CraftQuality;
  valueGold?: number;
  temperLevel?: number;
  weight?: number;
  isUnique?: boolean;
  craftHistory?: CraftHistory;
  templateId?: string;
  templateName?: string;
  components?: ForgedComponentEntry[];
  durability?: number;
  maxDurability?: number;
}

export type ArmorSlot = 'helm' | 'chest' | 'legs' | 'boots' | 'belt' | 'ring';

export interface ArmorDef {
  id: string;
  name: string;
  slot: ArmorSlot;
  material: WeaponMaterial;
  armorClass?: ArmorClassTier;
  defense: number;
  hpBonus: number;
  arcanaBonus: number;
  stealthBonus: number;
  speedBonus?: number;
  carryBonus?: number;
  mightBonus?: number;
  agilityBonus?: number;
  warmthBonus?: number;
  sprite: PixelGrid16;
  crafted: boolean;
  quality?: CraftQuality;
  valueGold?: number;
  temperLevel?: number;
  weight?: number;
  isUnique?: boolean;
  uniqueEffect?: string;
  craftHistory?: CraftHistory;
  templateId?: string;
  templateName?: string;
  components?: ForgedComponentEntry[];
  durability?: number;
  maxDurability?: number;
}

export type SpellElement = 'fire' | 'frost' | 'shadow' | 'holy';
export type SpellDelivery = 'bolt' | 'spread' | 'orbit' | 'nova';
export type SpellModifier = 'piercing' | 'homing' | 'ricochet' | 'vampiric' | 'chain';

export interface SpellDef {
  id: string;
  name: string;
  element: SpellElement;
  delivery: SpellDelivery;
  modifiers: SpellModifier[];
  damage: number;
  manaCost: number;
  speed: number;
  range: number;
  sprite: PixelGrid16;
  isUnique?: boolean;
}

export type ItemCategory = 'resource' | 'consumable' | 'ammo' | 'structure' | 'seed' | 'tool';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  count: number;
  description: string;
  weight?: number;
  gridW?: number;
  gridH?: number;
  tileToPlace?: TileType;
  cropToPlant?: CropType;
  healHp?: number;
  restoreFood?: number;
  restoreMana?: number;
  restoreWarmth?: number;
  restoreStamina?: number;
  freshness?: number;
  perishDays?: number;
  quality?: FoodQuality;
  craftHistory?: CraftHistory;
  unlocksRecipeIds?: string[];
}

export type LanguageId = 'common' | 'elvish' | 'dwarvish' | 'wildborn' | 'ashen' | 'beast';

export type ThreefoldEndingId = 'age_of_civilization' | 'age_of_wildborn' | 'age_of_balance';

export type AnimalSkillId =
  | 'wolf_pounce'
  | 'wolf_howl'
  | 'wolf_rend'
  | 'bear_maul'
  | 'bear_roar'
  | 'bear_brace'
  | 'deer_dash'
  | 'deer_sweep'
  | 'deer_camo'
  | 'crow_dive'
  | 'crow_shriek'
  | 'crow_gust';

export interface AnimalSkillDef {
  id: AnimalSkillId;
  name: string;
  species: 'wolf' | 'bear' | 'deer' | 'crow';
  summary: string;
  staminaCost: number;
  cooldownSec: number;
  kind: 'lunge' | 'aoe_buff' | 'cleave' | 'evade' | 'stealth' | 'dive';
  powerMult?: number;
  rangePx?: number;
  spriteKey?: string;
}

export type SpecializationId =
  | 'hearth_vanguard'
  | 'dreadknight_commander'
  | 'nightblade_assassin'
  | 'gloomwood_marksman'
  | 'archon_of_ash'
  | 'ironclad_bulwark';

export type ClassSkillId =
  // Hearth Vanguard (Traveler)
  | 'hv_hardy_constitution'
  | 'hv_vanguard_strike'
  | 'hv_trailblazers_pack'
  | 'hv_seasoned_allrounder'
  | 'hv_hearthfire_resolve'
  | 'hv_wardens_rally'
  | 'hv_unflinching_poise'
  | 'hv_flaming_bola'
  | 'hv_beacon_of_hearth'
  // Dreadknight Commander (Bladewarden)
  | 'dk_cruel_edge'
  | 'dk_crimson_cleave'
  | 'dk_iron_grip'
  | 'dk_executioners_decree'
  | 'dk_bloodthirst'
  | 'dk_warlords_charge'
  | 'dk_juggernaut_plate'
  | 'dk_dread_warcry'
  | 'dk_ashen_guillotine'
  // Nightblade Assassin (Shadowstalker)
  | 'nb_lethality'
  | 'nb_eviscerate'
  | 'nb_silent_footwork'
  | 'nb_vipers_coating'
  | 'nb_fleet_reflexes'
  | 'nb_smoke_veil'
  | 'nb_master_of_ambush'
  | 'nb_fan_of_knives'
  | 'nb_shadowstep_dance'
  // Gloomwood Marksman (Deadeye)
  | 'gm_hawk_eye'
  | 'gm_triple_volley'
  | 'gm_quickdraw'
  | 'gm_bodkin_tips'
  | 'gm_fletchers_thrift'
  | 'gm_disengage_vault'
  | 'gm_predators_focus'
  | 'gm_snare_arrow'
  | 'gm_gloomwood_rain'
  // Archon of Ash (Spellweaver)
  | 'aa_ashen_conduit'
  | 'aa_pyroblast'
  | 'aa_astral_flow'
  | 'aa_spellfire_surge'
  | 'aa_runic_efficiency'
  | 'aa_frost_nova'
  | 'aa_kindled_soul'
  | 'aa_arcane_aegis'
  | 'aa_cataclysm_of_ash'
  // Ironclad Bulwark (Bastion Sentinel)
  | 'ib_tower_plate'
  | 'ib_shield_slam'
  | 'ib_deflection_mastery'
  | 'ib_thorns_of_steel'
  | 'ib_stalwart_bastion'
  | 'ib_aegis_wall'
  | 'ib_vengeful_riposte'
  | 'ib_groundbreaker'
  | 'ib_indomitable_citadel';

export interface ActiveClassBuffState {
  skillId: ClassSkillId;
  label: string;
  color: string;
  remainingSec: number;
  durationSec: number;
}

export type HotbarSlot =
  | { kind: 'weapon'; refId: string }
  | { kind: 'shield'; refId: string }
  | { kind: 'spell'; refId: string }
  | { kind: 'animal_skill'; skillId: AnimalSkillId }
  | { kind: 'class_skill'; skillId: ClassSkillId }
  | { kind: 'item'; itemId: string }
  | null;

export interface PlayerStats {
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  maxHp: number;
  maxStamina: number;
  maxMana: number;
  might: number;
  agility: number;
  arcana: number;
  stealth: number;
  defense: number;
  forging: number;
  gathering: number;
}

export interface CombatStyleUsage {
  bladeHits: number;
  daggerStealthHits: number;
  bowShots: number;
  spellCasts: number;
  shieldBlocks: number;
}

export type DetectedClass =
  | 'Traveler'
  | 'Bladewarden'
  | 'Shadowstalker'
  | 'Deadeye'
  | 'Spellweaver'
  | 'Bastion Sentinel';

export type FactionId =
  | 'guild'
  | 'hearthwardens'
  | 'ashen_order'
  | 'dawnblade'
  | 'verdant_circle'
  | 'iron_syndicate'
  | 'arcane_collegium'
  | 'shadow_veil'
  | 'monster_horde';

export interface BestiaryEntry {
  kills: number;
  firstSeenDay: number;
  highestLevel: number;
}

export type PaperDollView = 'left' | 'center' | 'right';
export type CharacterGender = 'male' | 'female';

export type ProfessionSkillKey =
  | 'cooking'
  | 'brewing'
  | 'beekeeping'
  | 'carpentry'
  | 'tailoring'
  | 'alchemy'
  | 'farming';

export interface CharacterSave {
  id: string;
  name: string;
  title: string;
  race: RaceId;
  gender?: CharacterGender;
  specializedClass: string | null;
  combatStyle: CombatStyleUsage;
  sprite: PixelGrid16;
  paperDollViews?: {
    left?: PixelGrid16;
    center?: PixelGrid16;
    right?: PixelGrid16;
  };
  stats: PlayerStats;
  professions?: Record<ProfessionSkillKey, number>;
  professionXp?: Partial<Record<ProfessionSkillKey, number>>;
  discoveredRecipes?: string[];
  weapons: WeaponDef[];
  shields: ShieldDef[];
  armors: ArmorDef[];
  spells: SpellDef[];
  unlockedMounts: MountId[];
  activeMount: MountId;
  activeMountEntityId?: string | null;
  mountSprites?: Partial<Record<Exclude<MountId, 'none'>, PixelGrid16>>;
  equippedWeaponId: string;
  equippedShieldId: string | null;
  equippedOffhandWeaponId?: string | null;
  equippedSpellId: string;
  equippedArmor: {
    helm: string | null;
    chest: string | null;
    legs: string | null;
    boots?: string | null;
    belt?: string | null;
    ring?: string | null;
    ring2?: string | null;
  };
  inventory: InventoryItem[];
  backpackGrid?: Record<string, { x: number; y: number }>;
  equippedBackpackId?: BackpackId;
  ownedBackpacks?: BackpackId[];
  hotbar: HotbarSlot[];
  bestiary?: Partial<Record<EnemyKind, BestiaryEntry>>;
  wildlifeBestiary?: Partial<Record<AnimalKind, BestiaryEntry>>;
  championBestiary?: Partial<Record<string, BestiaryEntry>>;
  fishBestiary?: Partial<Record<string, BestiaryEntry>>;
  knownBlueprints?: string[];
  studiedTreatises?: string[];
  gold: number;
  currencyVersion?: number;
  soulShards: number;
  guildPoints: number;
  factions: Record<FactionId, number>;
  allegianceFaction?: FactionId | null;
  languages?: Partial<Record<LanguageId, number>>;
  languageStudyCharges?: Partial<Record<LanguageId, number>>;
  languageStudyLastDay?: Partial<Record<LanguageId, number>>;
  animalSkillLevels?: Partial<Record<AnimalSkillId, number>>;
  classTalents?: Partial<Record<ClassSkillId, number>>;
  talentRespecCount?: number;
  animalDualFavor?: { kingdom: number; monster: number };
  firstFlameShards?: { order: number; instinct: number; balance: number };
  threefoldEnding?: ThreefoldEndingId | null;
  createdAt: number;
}

export type ColonistRole = 'vanguard' | 'ranger' | 'acolyte' | 'artisan' | 'farmer';
export type ColonistState = 'idle' | 'gather' | 'repair' | 'eat' | 'warm' | 'rest' | 'combat' | 'farm';

export type ColonistStance = 'patrol_hearth' | 'follow_hero' | 'guard_stronghold';

export type SettlementProfession =
  | 'unassigned'
  | 'farmer'
  | 'blacksmith'
  | 'hunter'
  | 'guard'
  | 'merchant'
  | 'carpenter';

export type NpcPersonalityTrait =
  | 'diligent'
  | 'proud'
  | 'cautious'
  | 'greedy'
  | 'gentle'
  | 'brave'
  | 'lazy'
  | 'scholarly';

export interface NpcPersonalityProfile {
  traits: NpcPersonalityTrait[];
  preferredProfessions: SettlementProfession[];
  dislikedProfessions: SettlementProfession[];
  preferredFoods: string[];
  ambition: 'wealth' | 'craft' | 'duty' | 'hearth' | 'knowledge';
  sociability: number;
}

export interface NpcNeedsState {
  hunger: number;
  thirst: number;
  energy: number;
  sleep: number;
  shelter: number;
  safety: number;
  social: number;
}

export interface NpcSkillsState {
  farming: number;
  smithing: number;
  hunting: number;
  combat: number;
  trading: number;
  carpentry: number;
}

export interface NpcMemoryEntry {
  day: number;
  kind:
    | 'recruit'
    | 'assignment'
    | 'refusal'
    | 'housing'
    | 'marriage'
    | 'shortage'
    | 'work'
    | 'social'
    | 'threat';
  summary: string;
  sentiment: number;
}

export type SettlementSchedulePhase =
  | 'wake_eat'
  | 'travel_work'
  | 'work'
  | 'haul_deposit'
  | 'return_home'
  | 'socialize'
  | 'sleep'
  | 'seek_food'
  | 'seek_water'
  | 'seek_shelter'
  | 'flee_threat'
  | 'blocked';

export type StorageBuildingCategory =
  | 'general_warehouse'
  | 'food_storage'
  | 'agricultural_storage'
  | 'material_storage'
  | 'trade_warehouse';

export interface SettlementHouseRecord {
  id: string;
  name: string;
  zoneId: string;
  anchorTx: number;
  anchorTy: number;
  doorTx: number;
  doorTy: number;
  usableDoorCount: number;
  doorAccessible: boolean;
  doorBlockedReason?: string | null;
  bedCount: number;
  maxOccupancy: number;
  residentIds: string[];
  isPlayerHousehold: boolean;
}

export interface SettlementStorageBuilding {
  id: string;
  name: string;
  category: StorageBuildingCategory;
  tx: number;
  ty: number;
  doorTx?: number;
  doorTy?: number;
  zoneId?: string;
  maxCapacity: number;
  items: ChestItemEntry[];
  accessible: boolean;
  blockedReason?: string | null;
}

export interface ResourceReservation {
  id: string;
  targetKind: 'storage_item' | 'storage_space' | 'crop_tile' | 'workstation' | 'bed' | 'food' | 'water';
  resourceKey: string;
  itemId?: string;
  count: number;
  holderId: string;
  expiresAtSec: number;
}

export interface HouseholdState {
  houseId: string | null;
  memberIds: string[];
  pantryItems: ChestItemEntry[];
  maxCapacity: number;
  silverCopper: number;
  dailyFoodConsumed: number;
  contributionsLog: Array<{ day: number; memberName: string; summary: string }>;
}

export interface SettlementProblemReport {
  id: string;
  kind:
    | 'homeless'
    | 'blocked_door'
    | 'multi_door'
    | 'unreachable'
    | 'food_shortage'
    | 'water_shortage'
    | 'missing_seeds'
    | 'missing_tools'
    | 'missing_materials'
    | 'storage_full'
    | 'assignment_refused'
    | 'no_forge'
    | 'no_equipment'
    | 'unprotected';
  severity: 'warning' | 'critical';
  residentId?: string;
  residentName?: string;
  summary: string;
  day: number;
}

export interface SettlementProductionRecord {
  day: number;
  residentId: string;
  residentName: string;
  profession: SettlementProfession;
  itemId: string;
  count: number;
  action: 'produced' | 'harvested' | 'hunted' | 'crafted' | 'stored' | 'consumed' | 'traded';
}

export interface SettlementSimulationState {
  houses: SettlementHouseRecord[];
  storages: SettlementStorageBuilding[];
  household: HouseholdState;
  reservations: ResourceReservation[];
  problems: SettlementProblemReport[];
  productionLog: SettlementProductionRecord[];
  treasuryGold: number;
  lastSimulatedDay: number;
  lastSimulatedTimeOfDay: number;
}

export type SurvivalBuffId =
  | 'well_rested'
  | 'hearth_warmth'
  | 'tavern_revelry'
  | 'honed_edge'
  | 'ironbark_ward'
  | 'arcane_surge'
  | 'hunters_focus';

export interface SurvivalBuffState {
  id: SurvivalBuffId;
  label: string;
  summary: string;
  remainingSec: number;
  durationSec: number;
}

export interface Colonist {
  id: string;
  name: string;
  role: ColonistRole;
  stance?: ColonistStance;
  strongholdId?: string;
  state: ColonistState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  lookAngle?: number;
  walkPhase?: number;
  hp: number;
  maxHp: number;
  hunger: number;
  stamina: number;
  warmth: number;
  morale: number;
  attackCooldown: number;
  hitFlash: number;
  spriteKey: string;
  race?: RaceId;
  gender?: CharacterGender;
  personality: string;
  targetId?: string;
  profession?: SettlementProfession;
  assignmentStatus?: 'unassigned' | 'accepted' | 'refused' | 'blocked';
  refusalReason?: string | null;
  loyalty?: number;
  skills?: NpcSkillsState;
  needs?: NpcNeedsState;
  personalityProfile?: NpcPersonalityProfile;
  memories?: NpcMemoryEntry[];
  personalInventory?: ChestItemEntry[];
  carryItem?: { itemId: string; count: number; targetStorageId?: string; freshness?: number } | null;
  homeHouseId?: string | null;
  bedSlotIndex?: number | null;
  schedulePhase?: SettlementSchedulePhase;
  activeTaskLabel?: string;
  reportedProblem?: string | null;
  blockedTarget?: string | null;
  expeditionInvited?: boolean;
  isSpouse?: boolean;
  workCooldown?: number;
  dailyProducedCount?: number;
  insideZoneId?: string | null;
  insideFloor?: number;
  lastActionDay?: number;
  equippedToolId?: string | null;
  equippedWeaponName?: string | null;
  equippedArmorDef?: number;
}

export type EnemyKind =
  | 'corpse'
  | 'bone_archer'
  | 'fog_stalker'
  | 'blight_hound'
  | 'crypt_knight'
  | 'necromancer'
  | 'wraith'
  | 'dire_bat'
  | 'plague_rider'
  | 'bandit_raider'
  | 'ash_spider'
  | 'bone_golem'
  | 'mana_slime'
  | 'forest_dryad'
  | 'frost_wyvern'
  | 'mire_basilisk'
  | 'sun_griffin'
  | 'ember_phoenix'
  | 'goblin_raider'
  | 'orc_brute'
  | 'kobold_scout'
  | 'mimic_chest'
  | 'demon_general'
  | 'demon_king';

export type EnemyAIState = 'patrol' | 'stalk' | 'hunt' | 'flee' | 'bash';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  name: string;
  level: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  lookAngle?: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  range: number;
  attackCooldown: number;
  windupTimer: number;
  staggerTimer: number;
  hitFlash: number;
  isBoss?: boolean;
  isElite?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossTitle?: string;
  eventId?: string;
  specialCooldown?: number;
  summonedPhase2?: boolean;
  aiState?: EnemyAIState;
  patrolX?: number;
  patrolY?: number;
  patrolTimer?: number;
  detectRange?: number;
  lastKnownX?: number;
  lastKnownY?: number;
  alertTimer?: number;
  evadeTimer?: number;
  lungeVx?: number;
  lungeVy?: number;
  lungeTimer?: number;
  summonedEmergencyCorpse?: boolean;
  flankSign?: 1 | -1;
  raidTargetTx?: number;
  raidTargetTy?: number;
  raidTownName?: string;
  aggroedByPlayer?: boolean;
}

export interface WorldDrop {
  id: string;
  kind: 'item' | 'gold' | 'soul_shard';
  itemId?: string;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  spriteKey: string;
  label: string;
}

export type ProjectileKind =
  | 'arrow'
  | 'crit_arrow'
  | 'bolt'
  | 'crit_bolt'
  | 'bone_arrow'
  | 'fire_arrow'
  | 'spell';

export interface Projectile {
  id: string;
  kind?: ProjectileKind;
  owner: 'player' | 'colonist' | 'enemy';
  killSource?: 'player' | 'colonist' | 'player_tower' | 'village_tower';
  hunterNpcId?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  element?: SpellElement;
  modifiers?: SpellModifier[];
  sprite?: PixelGrid16;
  piercedIds: string[];
  bouncesLeft: number;
  elevated?: boolean;
  orbitAngle?: number;
  orbitRadius?: number;
}

export type AnimalKind =
  | 'pig'
  | 'chicken'
  | 'sheep'
  | 'cow'
  | 'cat'
  | 'rat'
  | 'bird'
  | 'deer'
  | 'boar'
  | 'wolf'
  | 'bear'
  | 'rabbit'
  | 'goat'
  | 'crow'
  | 'mire_croc';

export type AnimalBehaviorState = 'roam' | 'graze' | 'drink' | 'sleep' | 'flee' | 'hunt' | 'forage';

export interface WorldAnimal {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  homeTx: number;
  homeTy: number;
  biome?: BiomeType;
  habitatKey?: string;
  behaviorState?: AnimalBehaviorState;
  behaviorTimer?: number;
  targetEntityId?: string;
  hostile?: boolean;
  attackCooldown?: number;
  walkPhase?: number;
  penBounds?: { minTx: number; maxTx: number; minTy: number; maxTy: number };
  townName?: string;
  townOwned?: boolean;
  sex?: 'male' | 'female';
  ageStage?: 'young' | 'adult';
  growthTimer?: number;
  breedCooldown?: number;
  excessSlaughterMarked?: boolean;
  produceCooldown?: number;
  tendedCooldown?: number;
  wanderTimer: number;
  flying?: boolean;
  dead?: boolean;
}

export interface WorldMount {
  id: string;
  mountId: Exclude<MountId, 'none'>;
  name: string;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  ownerId: string | null;
  hitched: boolean;
}

export interface WorldNPC {
  id: string;
  name: string;
  roleTitle: string;
  x: number;
  y: number;
  spriteKey: string;
  persona: string;
  canTrade: boolean;
  canRecruit: boolean;
  recruited: boolean;
  faction: 'patron' | 'refugee' | 'merchant' | 'hermit' | 'guild' | 'stablemaster';
  factionId: FactionId;
  occupation?:
    | 'farmer'
    | 'fisherman'
    | 'blacksmith'
    | 'miller'
    | 'carpenter'
    | 'tanner'
    | 'guard'
    | 'elder'
    | 'merchant'
    | 'stablemaster'
    | 'scholar'
    | 'villager'
    | 'lumberjack'
    | 'miner'
    | 'doctor'
    | 'hunter'
    | 'butcher'
    | 'tavernkeeper'
    | 'brewer'
    | 'beekeeper'
    | 'baker';
  race?: RaceId;
  gender?: CharacterGender;
  guardKind?: 'spearman' | 'archer';
  townName?: string;
  attackCooldown?: number;
  swingTimer?: number;
  isElder?: boolean;
  homeTx?: number;
  homeTy?: number;
  workTx?: number;
  workTy?: number;
  workCooldown?: number;
  homeDoorTx?: number;
  homeDoorTy?: number;
  workDoorTx?: number;
  workDoorTy?: number;
  insideZoneId?: string;
  insideFloor?: number;
  hp?: number;
  maxHp?: number;
  hitFlash?: number;
  downedTimer?: number;
  dead?: boolean;
  homeBuildingId?: string;
  schedulePhase?: 'wander' | 'eat' | 'rest' | 'work' | 'tavern';
  scheduleTimer?: number;
  walkPhase?: number;
  vx?: number;
  vy?: number;
  facing?: number;
  lookAngle?: number;
  carryItem?: string;
  fishingSpotTx?: number;
  fishingSpotTy?: number;
  fishingWaterTx?: number;
  fishingWaterTy?: number;
  fishingTimer?: number;
  mineWorkTimer?: number;
  repairCooldown?: number;
}

export type QuestCategory = 'main' | 'faction' | 'bounty' | 'side' | 'event';

export interface WorldBalance {
  /** +100 Crown/Order/Law  <--->  -100 Chaos/Shadow/Wild */
  orderChaos: number;
  /** +100 Mercy/Light/Compassion  <--->  -100 Ruthless/Dominion */
  mercyRuthless: number;
  /** +100 Mortal Kingdoms  <--->  -100 Free Warrens / Wildborn */
  mortalWildborn: number;
}

export type QuestChoiceTone = 'noble' | 'pragmatic' | 'shadow' | 'kindred' | 'wild';

export interface QuestResolutionChoice {
  id: string;
  label: string;
  summary: string;
  tone: QuestChoiceTone;
  goldMult?: number;
  xpMult?: number;
  repDeltas?: Partial<Record<FactionId, number>>;
  npcAffinityDelta?: number;
  balanceShift?: Partial<WorldBalance>;
  bountyDelta?: number;
  townTreasuryDelta?: number;
  worldFlag?: string;
  epilogueLine: string;
}

export interface Quest {
  id: string;
  title: string;
  giverName: string;
  giverNpcId?: string;
  giverTownName?: string;
  description: string;
  category?: QuestCategory;
  actLabel?: string;
  chapterNum?: number;
  factionId?: FactionId;
  minLevel?: number;
  minRep?: number;
  tierLabel?: 'Novice' | 'Seasoned' | 'Veteran' | 'Apex';
  contextNote?: string;
  hintText?: string;
  unlocksBoss?: boolean;
  returnToGiver?: boolean;
  objectiveType:
    | 'kill'
    | 'gather'
    | 'build'
    | 'survive_night'
    | 'craft'
    | 'explore'
    | 'talk'
    | 'event'
    | 'slay_boss';
  targetKey: string;
  targetCount: number;
  progress: number;
  rewardGold: number;
  rewardXp: number;
  rewardSoulShards?: number;
  rewardRep?: { faction: FactionId; amount: number };
  rewardItem?: { id: string; count: number };
  choices?: QuestResolutionChoice[];
  chosenResolutionId?: string;
  chosenResolutionLabel?: string;
  chosenEpilogue?: string;
  worldImpactSummary?: string;
  completed: boolean;
  claimed: boolean;
}

export type WorldEventKind =
  | 'goblin_ambush'
  | 'orc_warparty'
  | 'crimson_rift'
  | 'merchant_distress'
  | 'burning_forest'
  | 'meteor_blessing'
  | 'blood_eclipse'
  | 'fae_bloom'
  | 'mimic_cache'
  | 'harvest_festival'
  | 'demon_king_awakening';

export interface ActiveWorldEvent {
  id: string;
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  description: string;
  tone: 'danger' | 'blessing' | 'boss' | 'festival';
  regionId: RegionId;
  centerTx: number;
  centerTy: number;
  startedDay: number;
  remainingSec: number;
  durationSec: number;
  objectiveLabel: string;
  progress: number;
  targetCount: number;
  rewardGold: number;
  rewardXp: number;
  rewardSoulShards?: number;
  rewardRep?: { faction: FactionId; amount: number };
  isCombat: boolean;
}

export interface CompletedWorldEventRecord {
  id: string;
  kind: WorldEventKind;
  title: string;
  day: number;
  outcome: 'cleared' | 'expired' | 'blessed';
}

export interface MonsterSettlementInfo {
  name: string;
  regionId: RegionId;
  tx: number;
  ty: number;
  kind: 'goblin_warren' | 'orc_hold' | 'slime_den' | 'kobold_roost' | 'kraal';
  chiefName: string;
  subtitle: string;
  factionId: FactionId;
  radius: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export type SkillEffectKind =
  | 'smoke_cloud'
  | 'frost_zone'
  | 'snare_zone'
  | 'quake_zone'
  | 'beacon_zone'
  | 'scorch_zone'
  | 'shockwave'
  | 'slash_arc'
  | 'dash_trail'
  | 'cross_slash';

export interface SkillEffect {
  id: string;
  kind: SkillEffectKind;
  x: number;
  y: number;
  toX?: number;
  toY?: number;
  radius: number;
  angle?: number;
  halfArc?: number;
  color: string;
  secondaryColor?: string;
  age: number;
  duration: number;
  expandSec?: number;
  seed: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  stealthing: boolean;
  blocking: boolean;
  sprite: PixelGrid16;
  race?: RaceId;
  gender?: CharacterGender;
  swingTimer: number;
  lastSeen: number;
}

export interface TileOverride {
  tx: number;
  ty: number;
  tile: TileType;
  hp?: number;
  maxHp?: number;
  /** True when placed directly by the player (allows full clean demolition & salvage). */
  playerBuilt?: boolean;
  /** Underlying tile preserved when placing furniture/benches over player floors or paths. */
  replacedTile?: TileType;
}

export interface TownInfo {
  name: string;
  tx: number;
  ty: number;
  kind: 'outpost' | 'guild_citadel' | 'marsh_haven';
}

export interface ZoneLocation {
  kind: 'overworld' | 'interior' | 'dungeon';
  id: string;
  name: string;
  floor: number;
  returnTx: number;
  returnTy: number;
}

export interface FloorMapData {
  width: number;
  height: number;
  tiles: TileType[];
  wallTile?: TileType;
  floorTile?: TileType;
  zoneTheme?: 'crypt' | 'mine' | 'quarry';
  nodes?: ResourceNode[];
  openedChests?: string[];
  cleared?: boolean;
  layoutVersion?: number;
  playerModified?: boolean;
  /** Coordinate keys ("tx,ty") placed by the player inside this interior floor. */
  playerPlacedTiles?: string[];
}

export interface ChestItemEntry {
  id: string;
  count: number;
  freshness?: number;
}

export interface ChestContainer {
  key: string;
  seeded: boolean;
  items: ChestItemEntry[];
  goldCopper: number;
  weapons?: WeaponDef[];
  shields?: ShieldDef[];
}

export interface VillageBuilding {
  id: string;
  townName: string;
  factionId: FactionId;
  anchorTx: number;
  anchorTy: number;
  signTx: number;
  signTy: number;
  tileCount: number;
  floors: number;
  mode: 'unlisted' | 'for_sale' | 'for_rent' | 'sold' | 'rented' | 'donated';
  priceGold: number;
  rentPerDay: number;
  buyerOrTenantName?: string;
  buyerNpcId?: string;
}

export type SettlementLawRuleId =
  | 'no_unauthorized_building'
  | 'no_open_magic'
  | 'night_curfew'
  | 'no_logging_mining'
  | 'crop_protection'
  | 'sacred_flora_fauna'
  | 'open_blade_ban'
  | 'guild_tariff'
  | 'strict_contraband'
  | 'might_makes_right'
  | 'blood_wergild'
  | 'no_vandalism';

export type SettlementCrimeType =
  | 'assault'
  | 'murder'
  | 'theft'
  | 'vandalism'
  | 'livestock_poaching'
  | 'crop_theft'
  | 'illegal_logging_mining'
  | 'unauthorized_building'
  | 'open_magic'
  | 'curfew_violation'
  | 'open_blade'
  | 'exile_trespass';

export interface SettlementOffenseEntry {
  id: string;
  crime: SettlementCrimeType;
  statuteTitle: string;
  fineCopper: number;
  repLoss: number;
  day: number;
  witnessName?: string;
  detail: string;
}

export interface SettlementLawRecord {
  townName: string;
  bountyCopper: number;
  totalOffenses: number;
  banishedUntilDay: number;
  lastCrimeDay: number;
  offenses: SettlementOffenseEntry[];
}

export interface ScriptedEventState {
  type: 'village_trial' | 'elder_decree';
  townName: string;
  factionId: FactionId;
  elderName: string;
  elderSpriteKey: string;
  victimName?: string;
  witnessCount?: number;
  fineGold?: number;
  rewardGold?: number;
  summary: string;
  crimeType?: SettlementCrimeType;
  statuteTitle?: string;
  charterMotto?: string;
  banishDays?: number;
  canServeStockade?: boolean;
  allowsTrialByCombat?: boolean;
  isMonsterSettlement?: boolean;
}

export type BannerShape = 'pennant' | 'heater' | 'swallowtail' | 'gonfalon';
export type BannerPattern = 'solid' | 'halved' | 'quartered' | 'chevron' | 'cross';
export type BannerSigil = 'crown' | 'flame' | 'sword' | 'anchor' | 'oak' | 'wolf' | 'sun' | 'star';

export interface BannerCrest {
  shape: BannerShape;
  pattern: BannerPattern;
  primaryColor: string;
  secondaryColor: string;
  sigil: BannerSigil;
  sigilColor: string;
}

export interface StrongholdClaimBounds {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
  chunkSize: number;
}

export interface PlayerFactionProfile {
  id: string;
  name: string;
  motto?: string;
  crest: BannerCrest;
  foundedDay: number;
  capitalStrongholdId?: string;
}

export type BoatKind = 'rowboat' | 'longship' | 'cog';

export interface WorldBoat {
  id: string;
  boatKind: BoatKind;
  name: string;
  x: number;
  y: number;
  facing: number;
  hullColor?: string;
  ownerId?: string;
  mooredAtDock?: boolean;
  regionId?: RegionId;
}

export interface SavedPlayerPosition {
  x: number;
  y: number;
  tx: number;
  ty: number;
  regionId: RegionId;
  facing: number;
  facingView?: PaperDollView;
  zoneKind?: 'overworld' | 'interior' | 'dungeon';
  zoneId?: string;
  zoneFloor?: number;
  returnTx?: number;
  returnTy?: number;
  activeBoatId?: string | null;
}

export interface StrongholdMarker {
  id: string;
  name: string;
  tx: number;
  ty: number;
  regionId?: RegionId;
  factionId?: string;
  factionName?: string;
  motto?: string;
  crest?: BannerCrest;
  claimBounds?: StrongholdClaimBounds;
  isRespawnDefault?: boolean;
  foundedDay?: number;
}

export type TownSpecialization = 'hearth_trade' | 'mining_forge' | 'agrarian_mill' | 'marsh_apothecary';

export interface SettlementEconomy {
  townName: string;
  kind: TownInfo['kind'];
  specialization: TownSpecialization;
  treasuryGold: number;
  population: number;
  housingDemand: number;
  roadScore: number;
  stock: Record<string, number>;
  lastTickDay: number;
}

export type TradeCaravanStatus = 'loading' | 'traveling_outbound' | 'unloading' | 'traveling_return';

export interface CaravanEscort {
  id: string;
  name: string;
  kind: 'spearman' | 'archer' | 'mounted_warden';
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  attackCooldown: number;
  swingTimer: number;
  downedTimer?: number;
}

export interface TradeCaravan {
  id: string;
  homeTownName: string;
  guildOverseerName: string;
  status: TradeCaravanStatus;
  targetKind: 'town' | 'stronghold';
  targetId?: string;
  targetName: string;
  targetTx: number;
  targetTy: number;
  x: number;
  y: number;
  facing: number;
  cargo: Record<string, number>;
  capacity: number;
  goldCarried: number;
  waitTimer: number;
  activeRequestId?: string;
  lastDepartDay?: number;
  escorts?: CaravanEscort[];
  virtualized?: boolean;
  virtualUpdateTimer?: number;
  virtualBlockX?: number;
  virtualBlockY?: number;
}

export interface SupplyRequest {
  id: string;
  fromTownName: string;
  fromElderName: string;
  toTownName: string;
  toElderName: string;
  targetKind: 'town' | 'stronghold';
  targetStrongholdId?: string;
  itemId: string;
  count: number;
  deliveredCount: number;
  status: 'pending' | 'loading' | 'in_transit' | 'fulfilled';
  createdDay: number;
  autoIssued?: boolean;
}

export interface MessengerBirdFlight {
  id: string;
  birdKind: 'raven' | 'pigeon';
  kindType: 'elder_chat' | 'supply_request' | 'player_missive';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  x: number;
  y: number;
  progress: number;
  duration: number;
  senderName: string;
  recipientName: string;
  summary: string;
  targetTownName?: string;
  pendingSupplyRequest?: {
    fromTownName: string;
    fromElderName: string;
    toTownName: string;
    toElderName: string;
    targetKind: 'town' | 'stronghold';
    targetStrongholdId?: string;
    itemId: string;
    count: number;
  };
}

export interface RemoteMissive {
  id: string;
  day: number;
  timestamp: string;
  birdKind: 'raven' | 'pigeon';
  kindType: 'elder_chat' | 'supply_request' | 'player_missive';
  senderName: string;
  recipientName: string;
  message: string;
  reply?: string;
}

export interface SnowTileBackup {
  tx: number;
  ty: number;
  tile: TileType;
  snowTile: TileType;
}

export interface RegionWorldState {
  regionId: RegionId;
  tileOverrides: TileOverride[];
  breachedStructures?: Array<{ tx: number; ty: number; tile: TileType; maxHp: number; townName: string }>;
  harvestedNodeIds?: string[];
  depletedNodes?: Record<string, number>;
  crops: CropPlot[];
  mounts?: WorldMount[];
  animals?: WorldAnimal[];
  buildings?: VillageBuilding[];
  strongholds?: StrongholdMarker[];
  strongholdSupplies?: Record<string, Record<string, number>>;
  caravans?: TradeCaravan[];
  openedChests?: string[];
  chestContainers?: Record<string, ChestContainer>;
  villageFarmsSeeded?: boolean;
  economyState?: Record<string, SettlementEconomy>;
  signLabels?: Record<string, { title: string; profession: string }>;
  apiaryReadyDay?: Record<string, number>;
  snareTrapReadyDay?: Record<string, number>;
  snowPreTiles?: SnowTileBackup[];
  playerSpawn?: { tx: number; ty: number };
  boats?: WorldBoat[];
  exactPlayerPos?: {
    x: number;
    y: number;
    facing: number;
    facingView?: PaperDollView;
    activeBoatId?: string | null;
  };
}

export type NpcRelationStatus =
  | 'nemesis'
  | 'rival'
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'best_friend'
  | 'crush'
  | 'sweetheart'
  | 'betrothed'
  | 'spouse';

export type NpcIntroStyle =
  | 'polite'
  | 'humble'
  | 'bold'
  | 'guarded'
  | 'recognized_fame'
  | 'recognized_infamy';

export type NpcRecognitionTier =
  | 'legend'
  | 'famed'
  | 'rumored'
  | 'unknown'
  | 'suspect'
  | 'notorious'
  | 'dreaded';

export interface NpcRelationship {
  npcId: string;
  npcName: string;
  occupation?: WorldNPC['occupation'];
  townName?: string;
  affinity: number; // -100..100
  romance: number; // 0..100
  status: NpcRelationStatus;
  married: boolean;
  duelsWon: number;
  duelsLost: number;
  chatsToday: number;
  giftsToday: number;
  romanceToday?: number;
  lastInteractionDay: number;
  metDay?: number;
  betrothedDay?: number;
  lastGiftItemId?: string;
  moodTag?: string;
  /** True once the player has formally introduced themselves to this character. */
  introduced?: boolean;
  introStyle?: NpcIntroStyle;
  recognitionTier?: NpcRecognitionTier;
  rememberedDeeds?: string[];
  questsCompletedForNpc?: number;
  lastQuestCompletedDay?: number;
}

export type ChildGrowthStage = 'baby' | 'toddler' | 'child' | 'teen' | 'adult';

export interface FamilyChild {
  id: string;
  name: string;
  parentNpcId: string;
  parentNpcName: string;
  race: RaceId;
  gender: CharacterGender;
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  stage: ChildGrowthStage;
  birthDay: number;
  lastCareDay: number;
  affection: number; // 0..100
  playfulness: number; // 0..100
  learnedSkill: string;
  personality: string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  facing?: number;
  walkPhase?: number;
  homeTx: number;
  homeTy: number;
  insideZoneId?: string;
  schedulePhase?: 'play' | 'rest' | 'learn';
}

export interface PregnancyState {
  spouseNpcId: string;
  spouseNpcName: string;
  conceivedDay: number;
  dueDay: number;
  trimester: 1 | 2 | 3;
  cravingsFulfilled: number;
}

export interface AdoptionPendingState {
  spouseNpcId: string;
  spouseNpcName: string;
  appliedDay: number;
  arrivalDay: number;
}

export type TimedActionKind = 'eat' | 'drink' | 'remedy' | 'study' | 'sleep' | 'intimacy';

export interface PlayerTimedAction {
  kind: TimedActionKind;
  label: string;
  itemId?: string;
  duration: number;
  elapsed: number;
  accentColor: string;
}

export interface ActiveDuelState {
  npcId: string;
  npcName: string;
  startedAt: number;
  npcStartHp: number;
  npcMaxHp: number;
  honorMode: 'friendly' | 'rivalry';
  wagerGold: number;
}

export type DietKind =
  | 'omnivore'
  | 'herbivore'
  | 'carnivore'
  | 'scavenger'
  | 'slime_absorb'
  | 'undead_ascetic';

export interface QuestChoiceRecord {
  day: number;
  questTitle: string;
  choiceLabel: string;
  factionId?: FactionId;
  townName?: string;
  giverName?: string;
  summary: string;
}

export interface WorldConsequences {
  innocentsSlain: number;
  livestockPoached: number;
  settlementsProtected: number;
  warrensDefended: number;
  wildsSaved: number;
  duelsWon: number;
  duelsLost: number;
  questsCompletedTotal: number;
  cropsPlanted: number;
  treesFelled: number;
  demonKingSlain: number;
  crimesCommitted?: number;
  swornPath?: ThreefoldEndingId | null;
  postEndingDay?: number | null;
  /** Living 3-axis realm balance shifted by quest choices, oaths, and introductions. */
  worldBalance?: WorldBalance;
  /** Permanent consequence flags recorded from branching quest resolutions. */
  worldFlags?: string[];
  /** Recent consequential quest decisions remembered across the realm. */
  choiceHistory?: QuestChoiceRecord[];
  /** Weighted hostile kills made directly defending each specific settlement (key = town.name). */
  defendedTownKills?: Record<string, number>;
  /** Number of raids, world events, or settlement quests resolved directly for each town. */
  defendedTownEvents?: Record<string, number>;
  /** Towns that have already granted their one-time Honored Protector defender stipend. */
  decreeAwardedTowns?: string[];
}

export interface WorldSave {
  id: string;
  name: string;
  seed: number;
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  weatherTimer: number;
  activeRegionId?: RegionId;
  discoveredRegions?: RegionId[];
  regions?: Partial<Record<RegionId, RegionWorldState>>;
  snowPreTiles?: SnowTileBackup[];
  tileOverrides: TileOverride[];
  breachedStructures?: Array<{ tx: number; ty: number; tile: TileType; maxHp: number; townName: string }>;
  harvestedNodeIds?: string[];
  depletedNodes?: Record<string, number>;
  crops: CropPlot[];
  colonists: Colonist[];
  mounts?: WorldMount[];
  animals?: WorldAnimal[];
  quests: Quest[];
  guildContracts: Quest[];
  buildings?: VillageBuilding[];
  strongholds?: StrongholdMarker[];
  strongholdSupplies?: Record<string, Record<string, number>>;
  caravans?: TradeCaravan[];
  supplyRequests?: SupplyRequest[];
  missives?: RemoteMissive[];
  interiorMaps?: Record<string, FloorMapData>;
  dungeonMaps?: Record<string, FloorMapData>;
  openedChests?: string[];
  chestContainers?: Record<string, ChestContainer>;
  villageFarmsSeeded?: boolean;
  economyState?: Record<string, SettlementEconomy>;
  signLabels?: Record<string, { title: string; profession: string }>;
  apiaryReadyDay?: Record<string, number>;
  snareTrapReadyDay?: Record<string, number>;
  npcRelations?: Record<string, NpcRelationship>;
  spouseNpcId?: string | null;
  children?: FamilyChild[];
  pregnancy?: PregnancyState | null;
  pendingAdoption?: AdoptionPendingState | null;
  currencyVersion?: number;
  introSeen?: boolean;
  mainQuestChapter?: number;
  demonKingDefeatedCount?: number;
  activeWorldEvent?: ActiveWorldEvent | null;
  completedEvents?: CompletedWorldEventRecord[];
  firstFlameTruthRevealed?: boolean;
  threefoldEnding?: ThreefoldEndingId | null;
  consequences?: WorldConsequences;
  territoryClaimedRegions?: RegionId[];
  migrationRoutesMarked?: RegionId[];
  survivalBuffs?: Partial<Record<SurvivalBuffId, SurvivalBuffState>>;
  /** Per-settlement bounty, banishment, and crime history ledger. */
  settlementLawState?: Record<string, SettlementLawRecord>;
  settlementState?: SettlementSimulationState;
  boats?: WorldBoat[];
  playerFaction?: PlayerFactionProfile | null;
  savedPlayerPos?: SavedPlayerPosition | null;
  killsTotal: number;
  updatedAt: number;
}

export interface ChronicleEntry {
  id: string;
  timestamp: string;
  speaker: string;
  text: string;
  tone: 'omen' | 'god' | 'npc' | 'coop' | 'system';
}

export type DialoguePromptCategory = 'suggested' | 'social' | 'world' | 'craft' | 'personal' | 'action';

export interface DialoguePromptOption {
  id: string;
  label: string;
  text: string;
  category: DialoguePromptCategory;
  topicHint?: string;
}

export interface DMDialogueResponse {
  reply: string;
  mood: string;
  topicId?: string;
  replyId?: string;
  npcAskedQuestion?: boolean;
  suggestedQuestions?: DialoguePromptOption[];
  questOffer?: {
    title: string;
    description: string;
    objectiveType: 'kill' | 'gather' | 'build' | 'survive_night';
    targetKey: string;
    targetCount: number;
    rewardGold: number;
    rewardXp: number;
  } | null;
  tradeOffer?: {
    giveItemId: string;
    giveCount: number;
    costGold: number;
    label: string;
  } | null;
  willingToJoin?: boolean;
  relationshipDelta?: {
    affinity: number;
    romance: number;
    statusLabel?: string;
  };
  languageMeta?: {
    languageId: LanguageId;
    languageName: string;
    fluency: number;
    obscured: boolean;
  };
}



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
  | 'stone_wall'
  | 'wood_roof'
  | 'stone_roof'
  | 'gate_closed'
  | 'gate_open'
  | 'torch_post'
  | 'hearth'
  | 'forge'
  | 'anvil'
  | 'smelter'
  | 'mill'
  | 'guild_board'
  | 'alchemy_altar'
  | 'watchtower'
  | 'bedroll'
  | 'chest'
  | 'mirror'
  | 'beast_groomer'
  | 'deed_sign'
  | 'door'
  | 'stairs_up'
  | 'stairs_down'
  | 'dungeon_entrance'
  | 'dungeon_chest'
  | 'stronghold_banner';

export type WorkstationKind =
  | 'smelter'
  | 'forge'
  | 'anvil'
  | 'mill'
  | 'guild_board'
  | 'mirror'
  | 'beast_groomer'
  | 'alchemy_altar';

export type ResourceNodeType =
  | 'oak_tree'
  | 'pine_tree'
  | 'stone_outcrop'
  | 'iron_vein'
  | 'runestone_vein'
  | 'berry_bush'
  | 'shadow_herb'
  | 'crypt_obelisk';

export interface ResourceNode {
  id: string;
  type: ResourceNodeType;
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  biome: BiomeType;
  hitFlash: number;
}

export type CropType = 'wheat' | 'sunroot' | 'nightshade' | 'ironbark';

export interface CropPlot {
  tx: number;
  ty: number;
  type: CropType;
  stage: number;
  growthProgress: number;
  watered: boolean;
}

export type PixelGrid16 = string[];

export type RaceId = 'human' | 'elf' | 'dwarf' | 'ashborn';

export interface RaceDef {
  id: RaceId;
  name: string;
  lore: string;
  bonuses: string;
  mightBonus: number;
  agilityBonus: number;
  arcanaBonus: number;
  stealthBonus: number;
  defenseBonus: number;
  forgingBonus: number;
  hpBonus: number;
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
  temperLevel?: number;
  weight?: number;
  isUnique?: boolean;
  uniqueEffect?: string;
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
  temperLevel?: number;
  weight?: number;
  isUnique?: boolean;
}

export type ArmorSlot = 'helm' | 'chest' | 'legs';

export interface ArmorDef {
  id: string;
  name: string;
  slot: ArmorSlot;
  material: WeaponMaterial;
  defense: number;
  hpBonus: number;
  arcanaBonus: number;
  stealthBonus: number;
  sprite: PixelGrid16;
  crafted: boolean;
  temperLevel?: number;
  weight?: number;
  isUnique?: boolean;
  uniqueEffect?: string;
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
}

export type HotbarSlot =
  | { kind: 'weapon'; refId: string }
  | { kind: 'shield'; refId: string }
  | { kind: 'spell'; refId: string }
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

export type FactionId = 'guild' | 'hearthwardens' | 'ashen_order';

export interface BestiaryEntry {
  kills: number;
  firstSeenDay: number;
  highestLevel: number;
}

export interface CharacterSave {
  id: string;
  name: string;
  title: string;
  race: RaceId;
  specializedClass: string | null;
  combatStyle: CombatStyleUsage;
  sprite: PixelGrid16;
  stats: PlayerStats;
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
  equippedSpellId: string;
  equippedArmor: {
    helm: string | null;
    chest: string | null;
    legs: string | null;
  };
  inventory: InventoryItem[];
  backpackGrid?: Record<string, { x: number; y: number }>;
  equippedBackpackId?: BackpackId;
  ownedBackpacks?: BackpackId[];
  hotbar: HotbarSlot[];
  bestiary?: Partial<Record<EnemyKind, BestiaryEntry>>;
  gold: number;
  soulShards: number;
  guildPoints: number;
  factions: Record<FactionId, number>;
  createdAt: number;
}

export type ColonistRole = 'vanguard' | 'ranger' | 'acolyte' | 'artisan' | 'farmer';
export type ColonistState = 'idle' | 'gather' | 'repair' | 'eat' | 'warm' | 'rest' | 'combat' | 'farm';

export interface Colonist {
  id: string;
  name: string;
  role: ColonistRole;
  state: ColonistState;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  hunger: number;
  stamina: number;
  warmth: number;
  morale: number;
  attackCooldown: number;
  hitFlash: number;
  spriteKey: string;
  personality: string;
  targetId?: string;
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
  | 'plague_rider';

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
  aiState?: EnemyAIState;
  patrolX?: number;
  patrolY?: number;
  patrolTimer?: number;
  detectRange?: number;
  lastKnownX?: number;
  lastKnownY?: number;
  alertTimer?: number;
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

export interface Projectile {
  id: string;
  owner: 'player' | 'colonist' | 'enemy';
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
  orbitAngle?: number;
  orbitRadius?: number;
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
  occupation?: 'farmer' | 'blacksmith' | 'miller' | 'guard' | 'elder' | 'merchant' | 'stablemaster' | 'scholar' | 'villager';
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
  dead?: boolean;
  homeBuildingId?: string;
  schedulePhase?: 'wander' | 'eat' | 'rest' | 'work';
  scheduleTimer?: number;
  walkPhase?: number;
  vx?: number;
  vy?: number;
  facing?: number;
  lookAngle?: number;
}

export interface Quest {
  id: string;
  title: string;
  giverName: string;
  description: string;
  objectiveType: 'kill' | 'gather' | 'build' | 'survive_night' | 'craft';
  targetKey: string;
  targetCount: number;
  progress: number;
  rewardGold: number;
  rewardXp: number;
  rewardRep?: { faction: FactionId; amount: number };
  rewardItem?: { id: string; count: number };
  completed: boolean;
  claimed: boolean;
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
  swingTimer: number;
  lastSeen: number;
}

export interface TileOverride {
  tx: number;
  ty: number;
  tile: TileType;
  hp?: number;
  maxHp?: number;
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
  openedChests?: string[];
  cleared?: boolean;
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
}

export interface StrongholdMarker {
  id: string;
  name: string;
  tx: number;
  ty: number;
}

export interface WorldSave {
  id: string;
  name: string;
  seed: number;
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  weatherTimer: number;
  tileOverrides: TileOverride[];
  harvestedNodeIds?: string[];
  crops: CropPlot[];
  colonists: Colonist[];
  mounts?: WorldMount[];
  quests: Quest[];
  guildContracts: Quest[];
  buildings?: VillageBuilding[];
  strongholds?: StrongholdMarker[];
  interiorMaps?: Record<string, FloorMapData>;
  dungeonMaps?: Record<string, FloorMapData>;
  openedChests?: string[];
  villageFarmsSeeded?: boolean;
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

export interface DMDialogueResponse {
  reply: string;
  mood: string;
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
}

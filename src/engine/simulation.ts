import {
  ActiveClassBuffState,
  ActiveDuelState,
  ActiveWorldEvent,
  AdoptionPendingState,
  AnimalKind,
  AnimalSkillId,
  ArmorDef,
  ArmorSlot,
  BannerCrest,
  BiomeType,
  BoatKind,
  CaravanEscort,
  CharacterSave,
  ChestContainer,
  ChestItemEntry,
  ClassSkillId,
  Colonist,
  ColonistRole,
  ColonistStance,
  CraftHistory,
  CropPlot,
  Enemy,
  EnemyKind,
  FactionId,
  FamilyChild,
  FloatingText,
  FloorMapData,
  FoodQuality,
  HotbarSlot,
  InventoryItem,
  LanguageId,
  MessengerBirdFlight,
  MountId,
  NpcRelationship,
  PaperDollView,
  Particle,
  PlayableOriginKind,
  PlayerFactionProfile,
  PlayerTimedAction,
  PregnancyState,
  ProfessionSkillKey,
  Projectile,
  Quest,
  RaceId,
  RegionId,
  RegionWorldState,
  RemoteMissive,
  RemotePlayer,
  ResourceNode,
  SavedPlayerPosition,
  ScriptedEventState,
  SeasonId,
  SettlementCrimeType,
  SettlementEconomy,
  SettlementHouseRecord,
  SettlementLawRecord,
  SettlementProfession,
  SettlementSimulationState,
  SettlementStorageBuilding,
  ShieldDef,
  SkillEffect,
  SpellDef,
  StorageBuildingCategory,
  StrongholdMarker,
  SupplyRequest,
  SurvivalBuffId,
  SurvivalBuffState,
  ThreefoldEndingId,
  TileOverride,
  TileType,
  TownInfo,
  TradeCaravan,
  VillageBuilding,
  WeaponDef,
  WeaponKind,
  WeaponMaterial,
  WeatherType,
  WorkstationKind,
  WorldAnimal,
  WorldBoat,
  WorldConsequences,
  WorldDrop,
  WorldEventKind,
  WorldMount,
  WorldNPC,
  WorldSave,
  ZoneLocation,
} from '../types/game';
import {
  BOAT_ITEM_SPECS,
  computeStrongholdClaimBounds,
  createDefaultBannerCrest,
  getBoatSpeedForKind,
  isBoatInventoryItemId,
  isTileInClaimBounds,
} from './strongholdFactions';
import { MusicMood, sfx } from './audio';
import { isPlayerKillSource, type EnemyKillSource } from './combatRewards';
import {
  ActiveBuffTimerMap,
  aggregateClassTalentBonuses,
  CLASS_SKILL_BY_ID,
  CLASS_SKILL_TREES,
  ClassTalentBonuses,
  getAvailableTalentPoints,
  getSkillCooldownForRank,
  getSkillResourceCost,
  getSpentTalentPoints,
  getTalentLearnStatus,
  getTalentPointsGainedAtLevel,
  getTalentRank,
  getTalentRespecCost,
  getXpRequiredForLevel,
  MAX_CHARACTER_LEVEL,
  resolveSpecializationId,
} from './classSkillTrees';
import {
  ADOPTION_WAIT_DAYS,
  ChildCareActionId,
  computeChildStage,
  computeRelationStatus,
  createFamilyChild,
  executeSocialInteraction,
  getChildStageLabel,
  getGiftReaction,
  getNpcSocialAmbientLine,
  getOrInitRelationship,
  MAX_FAMILY_CHILDREN,
  performChildCareAction,
  PREGNANCY_DAYS,
  RELATION_STATUS_META,
  SocialActionId,
  SocialExecutionResult,
} from './npcRelations';
import { getConsumableTimingMeta } from './craftingTiming';
import {
  advanceVirtualCaravanPosition,
  CARAVAN_VIRTUAL_UPDATE_SECONDS,
  getNearbyCaravanToMaterialize,
  getCaravanVirtualBlock,
} from './caravanSimulation';
import {
  ANIMAL_SKILLS,
  BACKPACK_DEFS,
  BESTIARY_DEFS,
  canDualWieldWeapon,
  canFitItemInPack,
  canFitRectInPack,
  canRaceEatItem,
  computeArmorStats,
  DEFAULT_PROFESSIONS,
  detectFightingStyle,
  evaluateFoodForRace,
  FACTION_META,
  FISH_SPECIES,
  getAnimalSkillsForRace,
  getArmorGridSize,
  getCarryCapacity,
  getDiscoveredStarterRecipes,
  getEquippedArmorList,
  getFactionDiscount,
  getItemWeight,
  getProfessionLevelFromXp,
  getQualityStatMultiplier,
  getRandomFishSpecies,
  getSeasonalCropMultiplier,
  getSeasonForDay,
  getSeasonLabel,
  getTotalCarriedWeight,
  getWeaponGridSize,
  isArmorEquipped,
  isTwoHandedWeapon,
  isWeaponEquipped,
  ITEM_CATALOG,
  MOUNTS,
  PROFESSION_META,
  RACES,
  SEASON_META,
  STRUCTURE_HP,
  WILDLIFE_BESTIARY_DEFS,
} from './catalog';
import {
  createDefaultWorldConsequences,
  createWorldEventInstance,
  FACTION_DETAILS,
  FIRST_FLAME_ASPECTS,
  getConsequenceProfile,
  getDemonKingPhaseInfo,
  getFactionOathBonuses,
  getIsekaiHeroTitle,
  getMonsterSettlementForRegion,
  getOriginKind,
  getPostEndingWorldState,
  getWorldEventPerspective,
  isAnimalRace,
  isCivilizedSettlementHostile,
  isEnemyPeacefulTowardPlayer,
  isHordeMonsterKind,
  isMonsterRace,
  isUndeadOrDemon,
  pickRandomWorldEventKind,
  stripUnsolicitedChapterQuests,
  THREEFOLD_ENDINGS,
  WORLD_EVENT_BLUEPRINTS,
} from './isekaiSaga';
import {
  getComprehensionTier,
  getLanguageStudyItemMeta,
  getLanguageTradeModifier,
  getNpcSpokenLanguage,
  getPracticeFluencyGain,
  getSettlementLanguage,
  isLanguageStudyItem,
  LANGUAGE_META,
  normalizeLanguageMap,
  translateCompactSpeech,
  translateTextForLanguageFluency,
} from './languages';
import { generateFactionQuest, QuestHeroContext } from './questGen';
import {
  applyWorldBalanceShift,
  buildNpcQuestOffer,
  createDefaultWorldBalance,
  DEFENDER_STIPEND_MIN_REP,
  ensureWorldBalance,
  evaluateNpcRecognition,
  formatBalanceShiftTags,
  getTownDefenseStatus,
  getWorldBalanceSummary,
  hasPlayerDefendedTown,
  isNpcIntroduced,
  NpcQuestOfferResult,
  resolveNpcIntroduction,
  TownDefenseStatus,
} from './questConsequences';
import {
  computeDemolishSalvage,
  formatSalvageSummary,
  getStructureDisplayName,
  isTileDemolishable,
  SalvageDrop,
  UNDERLAY_FLOOR_TILES,
} from './demolition';
import {
  appendOffenseRecord,
  computeCrimePenalty,
  createEmptyLawRecord,
  getSettlementLawCharter,
  getSettlementLegalTier,
  getSettlementPriceMultiplier,
  hasLawRule,
  LAW_STATUTE_DEFS,
  LawStrictness,
  OUTLAW_THRESHOLD_COPPER,
  SettlementLawCharter,
  SettlementLegalTier,
  WANTED_THRESHOLD_COPPER,
} from './settlementLaws';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  computeGearSalvageYield,
  ensureAllSettlementEconomies,
  ensureCaravanEscorts,
  ensureSettlementCaravans,
  getCaravanCargoTotal,
  MARKET_ITEM_META,
  getSettlementGuardPlan,
  getStructureRepairCost,
  getTownRoadAnchor,
  getTownShortages,
  getTownSurpluses,
  quoteItemInSettlement,
  quoteSaleBatch,
  settleCaravanArrivalAtTarget,
  settleCaravanReturnHome,
  stageAndTryLaunchCaravan,
  tickSettlementEconomiesForDawn,
} from './economy';
import { formatCurrency } from './currency';
import { findNearestWalkableAdjacentTile } from './floorNavigation';
import {
  detectExteriorBuildingWall,
  generateBuildingFloorLayout,
  getBuildingInteriorSpec,
  INTERIOR_LAYOUT_VERSION,
  InteriorBuildingKind,
  syncInteriorFloorWalls,
} from './interiorLayouts';
import {
  computeOffMapBearings,
  formatCompassDirection,
  getMinimapTileColor,
  MinimapClaimZone,
  MinimapMarker,
  MinimapSnapshot,
} from './minimap';
import { generateDialogue } from './offlineDM';
import { NAMED_SPRITES } from './pixelArt';
import { getRegionDef, isInsideRegionBounds, REGION_DEFS } from './regions';
import { renderGameWorld, RenderState, WORLD_RENDER_ZOOM } from './renderer';
import {
  canNpcVisitTavern,
  collectTavernTaproomSpots,
  getTavernVisitChance,
  isTavernCurfew,
  isTavernDrinkItem,
  isTavernSocialWindow,
  pickTavernGreeting,
  pickTavernRevelryLine,
  pickTavernSpotForNpc,
  TAVERN_DRINK_IDS,
  TAVERN_SNACK_IDS,
  TavernTaproomSpot,
} from './tavernSocial';
import {
  angleDiff,
  getEnemyVisionParams,
  getNpcVisionParams,
  hasLineOfSight,
  isPointInVisionCone,
  normalizeAngle,
  rotateTowardsAngle,
} from './vision';
import {
  CHUNK_SIZE,
  createStarterColonist,
  getBiomeLabel,
  HEARTH_TX,
  HEARTH_TY,
  InfiniteWorldStore,
  isTileSolid,
  TILE_SIZE,
} from './worldGen';
import {
  findNearestCliffStair,
  isCliffMoveBlocked,
  NearestCliffStair,
} from './terrainLandscape';
import {
  aggregateSurvivalBuffBonuses,
  computeCompanionFollowSlot,
  getActiveSurvivalBuffList,
  getColonistStance,
  grantSurvivalBuff,
  rollRoadsideEncounter,
  selectAmbientNpcRemark,
  TACTICAL_BUFF_ITEM_EFFECTS,
  TAVERN_BUFF_ITEMS,
  tendColonistWithSupplies,
  tickColonistFieldRecovery,
  tickSurvivalBuffs,
} from './livingWorld';
import { PERMANENT_NPC_PORTRAIT_REGISTRY, resolveAnimePortraitSpec } from './animePortraitSpecs';
import { inferNpcGender } from './paperDoll';
import {
  addItemToChestList,
  assignResidentToHouse,
  buildSettlementOverviewSnapshot,
  collectSettlementProblems,
  createEmptySettlementState,
  depositToStorage,
  discussAndAssignProfession,
  evaluateMarriageHousing,
  hydrateSettlementResident,
  integrateSpouseIntoHousehold,
  mapOccupationToProfession,
  professionToColonistRole,
  removeItemFromChestList,
  scanCustomBuildingAtDoor,
  SETTLEMENT_PROFESSION_LABELS,
  SettlementWorldContext,
  simulateSettlementAwaySeconds,
  stepResidentAutonomousBehavior,
  tradeBuyFromSettlementStorage,
  tradeSellToSettlementStorage,
  withdrawFromStorage,
} from './settlementSimulation';

export const DAY_CYCLE_SECONDS = 600;

export function doesNpcJobRequireOutdoors(occupation?: WorldNPC['occupation']): boolean {
  return (
    occupation === 'guard' ||
    occupation === 'farmer' ||
    occupation === 'fisherman' ||
    occupation === 'lumberjack' ||
    occupation === 'miner' ||
    occupation === 'hunter' ||
    occupation === 'stablemaster' ||
    occupation === 'beekeeper'
  );
}

export type StorageContainerTile =
  | 'chest'
  | 'dungeon_chest'
  | 'cupboard'
  | 'bookshelf'
  | 'weapon_rack'
  | 'grain_sacks'
  | 'salting_barrel';

export function isStorageContainerTile(tile?: TileType | null): tile is StorageContainerTile {
  return (
    tile === 'chest' ||
    tile === 'dungeon_chest' ||
    tile === 'cupboard' ||
    tile === 'bookshelf' ||
    tile === 'weapon_rack' ||
    tile === 'grain_sacks' ||
    tile === 'salting_barrel'
  );
}

export function getStorageContainerMeta(tile?: TileType | null): {
  noun: string;
  storageHeading: string;
  emptyText: string;
  supportsGearStorage: boolean;
  supportsCoins: boolean;
} {
  switch (tile) {
    case 'cupboard':
      return {
        noun: 'Cupboard',
        storageHeading: 'Cupboard Pantry',
        emptyText: 'This cupboard is empty. Select food, crockery, or supplies in your backpack to store inside.',
        supportsGearStorage: false,
        supportsCoins: true,
      };
    case 'bookshelf':
      return {
        noun: 'Bookshelf',
        storageHeading: 'Shelf Inventory',
        emptyText: 'These shelves are clear. Store cookbooks, codices, herbs, scrolls, or items from your backpack.',
        supportsGearStorage: false,
        supportsCoins: true,
      };
    case 'weapon_rack':
      return {
        noun: 'Weapon Rack',
        storageHeading: 'Armory Rack',
        emptyText: 'This rack holds no spare ammo or supplies. Rack unequipped weapons, shields, or ammo below.',
        supportsGearStorage: true,
        supportsCoins: false,
      };
    case 'grain_sacks':
      return {
        noun: 'Grain Sacks',
        storageHeading: 'Sack Storage',
        emptyText: 'These burlap sacks are empty. Store grain, flour, seeds, herbs, or dry rations inside.',
        supportsGearStorage: false,
        supportsCoins: false,
      };
    case 'salting_barrel':
      return {
        noun: 'Brine Barrel',
        storageHeading: 'Cask Storage',
        emptyText: 'This brine barrel holds no stored goods. Tuck cured meat, fish, cheese, or provisions inside.',
        supportsGearStorage: false,
        supportsCoins: false,
      };
    case 'dungeon_chest':
      return {
        noun: 'Crypt Chest',
        storageHeading: 'Crypt Chest',
        emptyText: 'This crypt chest holds no items. Select an item in your backpack to store it here.',
        supportsGearStorage: true,
        supportsCoins: true,
      };
    default:
      return {
        noun: 'Chest',
        storageHeading: 'Chest Storage',
        emptyText: 'This chest holds no items. Select an item in your backpack to store it here.',
        supportsGearStorage: true,
        supportsCoins: true,
      };
  }
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  hunger: number;
  warmth: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  soulShards: number;
  day: number;
  season: SeasonId;
  seasonLabel: string;
  timeOfDay: number;
  phaseLabel: string;
  weather: WeatherType;
  biomeLabel: string;
  coords: { tx: number; ty: number };
  stealthing: boolean;
  blocking: boolean;
  activeHotbarIndex: number;
  enemyCount: number;
  colonistCount: number;
  structuresCount: number;
  killsTotal: number;
  nearestNpcName: string | null;
  nearestNpcRole: string | null;
  nearestStationLabel: string | null;
  detectedClass: string;
  skillPoints: number;
  guildPoints: number;
  activeMount: string;
  townHint: string | null;
  zoneLabel: string | null;
  zoneKind: 'overworld' | 'interior' | 'dungeon';
  carryWeight: number;
  carryCapacity: number;
  overEncumbered: boolean;
  activeStrongholdName: string | null;
  ambientTemp: number;
  wetness: number;
  sheltered: boolean;
  coldResist: number;
  isDead: boolean;
  activeRegionId: RegionId;
  regionName: string;
  regionSubtitle: string;
  regionClimate: string;
  discoveredRegions: RegionId[];
  snowyTileCount: number;
  timedAction: PlayerTimedAction | null;
  hasHouse: boolean;
  hasBed: boolean;
  pregnancy: PregnancyState | null;
  pendingAdoption: AdoptionPendingState | null;
  activeBoss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase?: 1 | 2 | 3;
    phaseLabel?: string;
    barGradient?: string;
    level: number;
    kind: EnemyKind;
  } | null;
  activeWorldEvent: ActiveWorldEvent | null;
  eventDistanceTiles: number | null;
  eventDirection: string | null;
  activeMainQuest: {
    id: string;
    title: string;
    actLabel?: string;
    progress: number;
    targetCount: number;
    completed: boolean;
  } | null;
  activeTrackedQuest: {
    id: string;
    title: string;
    categoryLabel: string;
    giverName?: string;
    progress: number;
    targetCount: number;
    completed: boolean;
  } | null;
  originKind: PlayableOriginKind;
  isAnimal: boolean;
  heroTitle: string;
  monsterTownHint: string | null;
  demonKingDefeatedCount: number;
  forageCooldown: number;
  canForageLand: boolean;
  animalDualFavor?: { kingdom: number; monster: number };
  animalSkillCooldowns?: Record<string, number>;
  talentPoints: number;
  classSkillCooldowns?: Record<string, number>;
  activeClassBuffs?: ActiveClassBuffState[];
  firstFlameShards?: { order: number; instinct: number; balance: number };
  threefoldEnding?: ThreefoldEndingId | null;
  consequences?: WorldConsequences;
  followerCount: number;
  survivalBuffs: SurvivalBuffState[];
  demolishMode?: boolean;
  activeLawSettlement?: {
    townName: string;
    strictness: LawStrictness;
    bountyCopper: number;
    tier: SettlementLegalTier;
    banishedDaysLeft: number;
    isMonsterSettlement?: boolean;
    ruleCount: number;
  } | null;
  totalRealmBounty?: number;
  activeBoat?: { id: string; name: string; kind: BoatKind } | null;
  nearestBoatName?: string | null;
  playerFaction?: PlayerFactionProfile | null;
  activeTerritoryName?: string | null;
  respawnTargets?: RespawnTarget[];
  characterRevision?: number;
  musicTrack?: {
    id: string;
    title: string;
    subtitle: string;
    index: number;
    total: number;
  };
}

export interface RespawnTarget {
  kind: 'hearth' | 'stronghold';
  id: string;
  name: string;
  regionId: RegionId;
  regionName: string;
  tx: number;
  ty: number;
  factionName?: string;
  isDefault?: boolean;
  crest?: BannerCrest;
}

export interface SimulationCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenNpc: (npc: WorldNPC) => void;
  onOpenChild?: (child: FamilyChild) => void;
  onOpenWorkstation: (kind: WorkstationKind, tile?: { tx: number; ty: number }) => void;
  onOpenChest?: (chestKey: string) => void;
  onOpenDeedSign?: (building: VillageBuilding, townName: string, factionId: FactionId) => void;
  onOpenStrongholdBanner?: (marker: StrongholdMarker) => void;
  onOpenAtlas?: () => void;
  onScriptedEvent?: (ev: ScriptedEventState) => void;
  onStartFishing: () => void;
  onChronicle: (speaker: string, text: string, tone: 'omen' | 'god' | 'npc' | 'coop' | 'system') => void;
  onSyncTile?: (ov: TileOverride) => void;
  onSyncCrop?: (crop: CropPlot, remove?: boolean) => void;
  onDepleteNode?: (data: { nodeId: string; tx: number; ty: number; readyDay: number }) => void;
  onSyncPlayer?: (payload: {
    x: number;
    y: number;
    facing: number;
    hp: number;
    maxHp: number;
    stealthing: boolean;
    blocking: boolean;
    swingTimer: number;
  }) => void;
  onSyncClock?: (day: number, timeOfDay: number, weather: WeatherType) => void;
  onSaveProgress?: () => void;
}

export class GameSimulation {
  public character: CharacterSave;
  public worldSave: WorldSave;
  public callbacks: SimulationCallbacks;
  public characterRevision = 0;
  private cachedHomeStatus: {
    hasHouse: boolean;
    hasBed: boolean;
    overridesSize: number;
    buildingsCount: number;
    strongholdsCount: number;
    interiorMapsSize: number;
    time: number;
  } | null = null;

  public markCharacterDirty() {
    this.characterRevision += 1;
  }

  public invalidateHomeStatusCache() {
    this.cachedHomeStatus = null;
  }

  public worldStore!: InfiniteWorldStore;
  public tileOverrides = new Map<string, TileOverride>();
  public crops = new Map<string, CropPlot>();
  public colonists: Colonist[] = [];
  private settlementInfraSyncTimer = 0;
  public mounts: WorldMount[] = [];
  public boats: WorldBoat[] = [];
  public activeBoatId: string | null = null;
  public nearestBoatId: string | null = null;
  private boatWakeTimer = 0;
  public animals: WorldAnimal[] = [];
  public drops: WorldDrop[] = [];
  public enemies: Enemy[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public remotePlayers = new Map<string, RemotePlayer>();
  public interiorMaps = new Map<string, FloorMapData>();
  public dungeonMaps = new Map<string, FloorMapData>();
  public buildings: VillageBuilding[] = [];
  public strongholds: StrongholdMarker[] = [];
  public signLabels = new Map<string, { title: string; profession: string }>();

  public activeRegionId: RegionId = 'heartlands';
  public currentZone: ZoneLocation = {
    kind: 'overworld',
    id: 'overworld',
    name: 'Ashen Heartlands',
    floor: 0,
    returnTx: HEARTH_TX,
    returnTy: HEARTH_TY + 2,
  };
  private currentInteriorBuildingKind: string | null = null;
  private inTavernMusicZone = false;
  private savedOverworldEntities: { enemies: Enemy[]; drops: WorldDrop[] } | null = null;
  private overworldReturnPos = { x: HEARTH_TX * TILE_SIZE + 16, y: (HEARTH_TY + 2) * TILE_SIZE + 16 };
  private triggeredDecrees = new Set<string>();
  private openedOverworldChests = new Set<string>();
  public chestContainers = new Map<string, ChestContainer>();
  private breachedStructures: Array<{ tx: number; ty: number; tile: TileType; maxHp: number; townName: string }> = [];
  private bloodMoonRaidTimer = 2.0;
  private wildlifeHabitatTimer = 14.0;
  private animalBreedTickTimer = 6.0;
  private husbandryTickTimer = 9.0;
  private isUpdatingAnimals = false;
  public animalSkillCooldowns: Record<string, number> = {};
  private animalBuffTimers = { howl: 0, brace: 0, camo: 0, gust: 0 };
  public classSkillCooldowns: Record<string, number> = {};
  private classBuffTimers: ActiveBuffTimerMap = {};
  public skillEffects: SkillEffect[] = [];
  private caravanStageTimer = 2.5;
  private elderDiplomacyTimer = 22.0;
  public messengerBirds: MessengerBirdFlight[] = [];

  public spawnSkillEffect(
    fx: Omit<SkillEffect, 'id' | 'age' | 'seed'> & { seed?: number }
  ): SkillEffect {
    const entry: SkillEffect = {
      ...fx,
      id: `sfx_${Math.random().toString(36).slice(2, 8)}`,
      age: 0,
      seed: fx.seed ?? Math.random() * Math.PI * 2,
    };
    this.skillEffects.push(entry);
    if (this.skillEffects.length > 48) {
      this.skillEffects.shift();
    }
    return entry;
  }

  public isPointInsideSmokeCloud(x: number, y: number): boolean {
    for (const fx of this.skillEffects) {
      if (fx.kind !== 'smoke_cloud' || fx.age >= fx.duration) continue;
      const expSec = fx.expandSec ?? 0.48;
      const expT = expSec > 0 ? Math.max(0, Math.min(1, fx.age / expSec)) : 1;
      const easeOut = 1 - Math.pow(1 - expT, 3);
      const curR = Math.max(12, fx.radius * (0.18 + 0.82 * easeOut));
      if (Math.hypot(x - fx.x, y - fx.y) <= curR) return true;
    }
    return false;
  }

  public isAnimalPlayer(): boolean {
    return isAnimalRace(this.character.race);
  }

  public get tileHp() {
    return this.worldStore.tileHp;
  }
  public get nodes() {
    return this.worldStore.nodes;
  }
  public get npcs() {
    return this.worldStore.npcs;
  }
  public get towns() {
    return this.worldStore.towns;
  }

  private getActiveFloorMap(): FloorMapData | null {
    if (this.currentZone.kind === 'interior') {
      return this.interiorMaps.get(`${this.currentZone.id}:${this.currentZone.floor}`) ?? null;
    }
    if (this.currentZone.kind === 'dungeon') {
      return this.dungeonMaps.get(`${this.currentZone.id}:${this.currentZone.floor}`) ?? null;
    }
    return null;
  }

  public getTile(tx: number, ty: number): TileType {
    if (this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      if (!fm || tx < 0 || ty < 0 || tx >= fm.width || ty >= fm.height) return 'stone_wall';
      return fm.tiles[ty * fm.width + tx] ?? 'stone_wall';
    }
    return this.worldStore.getTile(tx, ty);
  }
  public getBaseTile(tx: number, ty: number): TileType {
    if (this.currentZone.kind === 'interior') return 'wood_floor';
    if (this.currentZone.kind === 'dungeon') return 'ruin_floor';
    return this.worldStore.getBaseTile(tx, ty);
  }
  public getBiome(tx: number, ty: number): BiomeType {
    if (this.currentZone.kind === 'dungeon') return 'blighted_ruins';
    return this.worldStore.getBiome(tx, ty);
  }

  public player = {
    x: HEARTH_TX * TILE_SIZE + 16,
    y: (HEARTH_TY + 2) * TILE_SIZE + 16,
    vx: 0,
    vy: 0,
    facing: 1,
    facingView: 'center' as PaperDollView,
    aimAngle: 0,
    hp: 120,
    stamina: 100,
    mana: 80,
    hunger: 92,
    warmth: 92,
    wetness: 0,
    stealthing: false,
    blocking: false,
    parryWindow: 0,
    attackCooldown: 0,
    swingTimer: 0,
    swingDuration: 0.2,
    dashCooldown: 0,
    dodgeIframes: 0,
    hitFlash: 0,
    walkPhase: 0,
    isMoving: false,
  };

  public camera = {
    x: HEARTH_TX * TILE_SIZE + 16,
    y: (HEARTH_TY + 2) * TILE_SIZE + 16,
    shake: 0,
  };

  public activeHotbarIndex = 0;
  public demolishMode = false;
  public paused = false;
  public isDead = false;
  public isMultiplayerHost = true;
  private lawCurfewTimer = 4;
  private lawArrestCooldown = 0;
  private lawMinorWarnCooldown = 0;
  private activeTrialTownName: string | null = null;

  // Input state
  public keys = new Set<string>();
  public mouse = { screenX: 0, screenY: 0, worldX: 0, worldY: 0, leftDown: false, rightDown: false };

  private simTime = 0;
  private renderTargetsRefreshedAt = Number.NEGATIVE_INFINITY;
  private renderTargetsCacheKey = '';
  private renderNearestNpc: WorldNPC | null = null;
  private renderNearestChild: FamilyChild | null = null;
  private renderNearestMount: WorldMount | null = null;
  private renderNearestAnimal: WorldAnimal | null = null;
  private renderNearestStation: { label: string; x: number; y: number } | null = null;
  private renderVisibleNpcs: WorldNPC[] = [];
  private npcRenderInterpolationTime = 0;
  public activeDuel: ActiveDuelState | null = null;
  public timedAction: PlayerTimedAction | null = null;
  private timedActionMeta: {
    kind: PlayerTimedAction['kind'];
    itemId?: string;
    sleepQuality?: number;
    innTown?: TownInfo;
    coinCost?: number;
    spouseNpcId?: string;
    particleTimer: number;
  } | null = null;
  private npcSocialAmbientTimer = 5.5;
  private enemyTauntCooldown = 0;
  private hitstopTimer = 0;
  private hudThrottle = 0;
  private aiTickAccumulator = 0;
  private readonly aiTickInterval = 1 / 20;
  private syncThrottle = 0;
  private saveThrottle = 0;
  private spawnTimer = 2;
  private watchtowerTimers = new Map<string, number>();
  private lastPhase: 'Day' | 'Dusk' | 'Night' | 'Dawn' = 'Day';
  private mountStealthWarned = false;
  private lastChunkKey = '';
  private syncedVillageCropKeys = new Set<string>();
  private doorCooldown = 0;
  private doorBumpTimer = 0;
  public showHillStairIndicators = true;
  private cliffBumpTimer = 0;
  private cliffBumpStair: NearestCliffStair | null = null;
  private cliffBumpRequeryTimer = 0;
  private packFullWarnTimer = 0;
  private encumberedWarnTimer = 0;
  private nodeRespawnTimer = 0;
  private snowMeltTimer = 0;
  private freshnessDecayTimer = 0;
  private worldEventTimer = 115;
  private forageCooldown = 0;
  private hostileTownWarnTimer = 0;
  private hostileGuardStrikeTimer = 0;
  private playerNoiseTimer = 0;
  private bufferedPrimaryActionTimer = 0;
  private bufferedPrimaryActionShift = false;
  private playerNoiseRadius = 48;
  private caravanPaths = new Map<string, Array<{ tx: number; ty: number }>>();
  private caravanPathRetryAt = new Map<string, number>();
  private caravanStuckTimers = new Map<string, number>();
  private caravanLastPos = new Map<string, { x: number; y: number }>();
  private readonly enemySpatialCellSize = 280;
  private enemySpatialIndex = new Map<string, Enemy[]>();
  private enemySpatialCells = new Map<Enemy, string>();
  private npcDoorCooldowns = new Map<string, number>();
  private npcSiegeHoldTimers = new Map<string, number>();
  private npcPaths = new Map<
    string,
    {
      goalKey: string;
      path: Array<{ tx: number; ty: number }>;
      stuckTimer: number;
      retryAt: number;
      lastX: number;
      lastY: number;
    }
  >();
  private npcLineOfSightCache = new WeakMap<object, { key: string; directClear: boolean; checkedAt: number }>();
  private npcWanderGoals = new Map<string, { tx: number; ty: number; pauseTimer: number }>();
  private npcTavernCooldowns = new Map<string, number>();
  private townTavernDoorCache = new Map<string, { tx: number; ty: number }>();
  private tavernTaproomSpotsCache = new Map<string, TavernTaproomSpot[]>();
  private survivalBuffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>> = {};
  private hearthWarmTimer = 0;
  private roadsideEncounterTimer = 115;

  private emitPlayerNoise(radius: number, duration = 1.6) {
    if (this.player.stealthing) {
      this.playerNoiseRadius = Math.max(this.playerNoiseRadius, Math.round(radius * 0.45));
      this.playerNoiseTimer = Math.max(this.playerNoiseTimer, duration * 0.65);
    } else {
      this.playerNoiseRadius = Math.max(this.playerNoiseRadius, radius);
      this.playerNoiseTimer = Math.max(this.playerNoiseTimer, duration);
    }
  }

  private getBiomeDangerTier(biome: BiomeType): number {
    switch (biome) {
      case 'blighted_ruins':
        return 3;
      case 'shattered_crags':
        return 2;
      case 'gloomwood':
      case 'mire_marsh':
        return 1;
      default:
        return 0;
    }
  }

  constructor(
    character: CharacterSave,
    worldSave: WorldSave,
    callbacks: SimulationCallbacks
  ) {
    this.character = character;
    this.worldSave = worldSave;
    this.callbacks = callbacks;
    this.initFromSaves();
  }

  public initFromSaves() {
    if (!this.character.bestiary) this.character.bestiary = {};
    if (!this.character.knownBlueprints) this.character.knownBlueprints = [];
    if (!this.character.equippedBackpackId) this.character.equippedBackpackId = 'satchel';
    if (!this.character.ownedBackpacks || this.character.ownedBackpacks.length === 0) {
      this.character.ownedBackpacks = ['satchel'];
    }
    this.character.professions = {
      ...DEFAULT_PROFESSIONS,
      ...(this.character.professions ?? {}),
    };
    if (!this.character.professionXp) this.character.professionXp = {};
    const animalForm = isAnimalRace(this.character.race);
    this.character.languages = normalizeLanguageMap(this.character.race, this.character.languages);
    if (!this.character.firstFlameShards) {
      this.character.firstFlameShards = { order: 0, instinct: 0, balance: 0 };
    }
    if (animalForm) {
      this.character.stats.maxMana = 0;
      this.character.stats.arcana = 0;
      this.character.stats.forging = 0;
      this.character.spells = [];
      this.character.equippedSpellId = '';
      this.character.shields = [];
      this.character.armors = [];
      this.character.equippedShieldId = null;
      this.character.equippedOffhandWeaponId = null;
      this.character.equippedArmor = {
        helm: null,
        chest: null,
        legs: null,
        boots: null,
        belt: null,
        ring: null,
        ring2: null,
      };
      this.character.discoveredRecipes = [];
      const naturalWep = this.character.weapons.find((w) => w.id.startsWith('w_natural_'));
      if (naturalWep) {
        this.character.weapons = [naturalWep];
        this.character.equippedWeaponId = naturalWep.id;
      }
      const speciesSkills = getAnimalSkillsForRace(this.character.race);
      if (!this.character.animalSkillLevels) this.character.animalSkillLevels = {};
      for (const sk of speciesSkills) {
        if (!this.character.animalSkillLevels[sk.id]) {
          this.character.animalSkillLevels[sk.id] = 1;
        }
      }
      if (!this.character.animalDualFavor) {
        this.character.animalDualFavor = { kingdom: 10, monster: 10 };
      }
      this.character.hotbar = this.character.hotbar.map((sl) => {
        if (!sl) return null;
        if (sl.kind === 'spell' || sl.kind === 'shield') return null;
        if (sl.kind === 'weapon' && !sl.refId.startsWith('w_natural_')) {
          return naturalWep ? { kind: 'weapon', refId: naturalWep.id } : null;
        }
        return sl;
      });
      const boundSkillIds = new Set(
        this.character.hotbar
          .filter((s): s is Extract<HotbarSlot, { kind: 'animal_skill' }> => Boolean(s && s.kind === 'animal_skill'))
          .map((s) => s.skillId)
      );
      for (const sk of speciesSkills) {
        if (!boundSkillIds.has(sk.id)) {
          const emptyIdx = this.character.hotbar.findIndex((s) => s === null);
          if (emptyIdx >= 0) {
            this.character.hotbar[emptyIdx] = { kind: 'animal_skill', skillId: sk.id };
            boundSkillIds.add(sk.id);
          }
        }
      }
    } else if (!this.character.discoveredRecipes || this.character.discoveredRecipes.length === 0) {
      this.character.discoveredRecipes = getDiscoveredStarterRecipes();
    }

    this.worldSave.quests = stripUnsolicitedChapterQuests(this.worldSave.quests);

    if (!this.worldSave.apiaryReadyDay) this.worldSave.apiaryReadyDay = {};
    if (!this.worldSave.snareTrapReadyDay) this.worldSave.snareTrapReadyDay = {};
    if (!this.worldSave.npcRelations) this.worldSave.npcRelations = {};
    if (this.worldSave.spouseNpcId === undefined) this.worldSave.spouseNpcId = null;
    if (!Array.isArray(this.worldSave.children)) this.worldSave.children = [];
    this.ensureSettlementState();
    if (!this.worldSave.consequences) {
      this.worldSave.consequences = createDefaultWorldConsequences();
    }
    const initConseq = this.ensureWorldConsequences();
    this.triggeredDecrees = new Set(initConseq.decreeAwardedTowns ?? []);
    if (!Array.isArray(this.worldSave.territoryClaimedRegions)) {
      this.worldSave.territoryClaimedRegions = [this.worldSave.activeRegionId ?? 'heartlands'];
    }
    if (!Array.isArray(this.worldSave.migrationRoutesMarked)) {
      this.worldSave.migrationRoutesMarked = [];
    }
    this.activeDuel = null;
    for (const item of this.character.inventory) {
      const catDef = ITEM_CATALOG[item.id];
      if (catDef?.perishDays && item.freshness === undefined) {
        item.perishDays = catDef.perishDays;
        item.freshness = 100;
      }
    }
    this.survivalBuffs = {};
    if (this.worldSave.survivalBuffs) {
      for (const [k, v] of Object.entries(this.worldSave.survivalBuffs)) {
        if (v && v.remainingSec > 0) {
          this.survivalBuffs[k as SurvivalBuffId] = { ...v };
        }
      }
    }
    const eff = this.getEffectiveStats();
    this.player.hp = eff.maxHp;
    this.player.stamina = this.character.stats.maxStamina;
    this.player.mana = animalForm ? 0 : this.character.stats.maxMana;
    this.player.hunger = 95;
    this.player.warmth = 95;
    this.player.wetness = 0;
    this.isDead = false;

    this.activeRegionId =
      this.worldSave.savedPlayerPos?.regionId ?? this.worldSave.activeRegionId ?? 'heartlands';
    this.activeBoatId = null;
    this.nearestBoatId = null;
    if (!this.worldSave.regions) this.worldSave.regions = {};
    if (!Array.isArray(this.worldSave.discoveredRegions) || this.worldSave.discoveredRegions.length === 0) {
      this.worldSave.discoveredRegions = [this.activeRegionId];
    } else if (!this.worldSave.discoveredRegions.includes(this.activeRegionId)) {
      this.worldSave.discoveredRegions.push(this.activeRegionId);
    }

    this.applyRegionSnapshotToSimulation(this.activeRegionId, undefined, true);
    this.emitHud();
  }

  private getRegionStorageState(regionId: RegionId): RegionWorldState | null {
    return this.worldSave.regions?.[regionId] ?? null;
  }

  private snapshotCurrentRegionState(): RegionWorldState {
    const chestObj: Record<string, ChestContainer> = {};
    for (const [k, c] of this.chestContainers.entries()) {
      chestObj[k] = {
        key: c.key,
        seeded: c.seeded,
        goldCopper: c.goldCopper,
        items: c.items.map((it) => ({ ...it })),
        ...(c.weapons && c.weapons.length > 0
          ? { weapons: c.weapons.map((w) => ({ ...w, sprite: [...w.sprite] })) }
          : {}),
        ...(c.shields && c.shields.length > 0
          ? { shields: c.shields.map((s) => ({ ...s, sprite: [...s.sprite] })) }
          : {}),
      };
    }
    const signObj: Record<string, { title: string; profession: string }> = {};
    for (const [k, v] of this.signLabels.entries()) {
      signObj[k] = { ...v };
    }
    const depletedRecord: Record<string, number> = {};
    for (const [id, readyDay] of this.worldStore.depletedNodes.entries()) {
      depletedRecord[id] = readyDay;
    }
    return {
      regionId: this.activeRegionId,
      tileOverrides: Array.from(this.tileOverrides.values()),
      breachedStructures: this.breachedStructures.map((b) => ({ ...b })),
      harvestedNodeIds: Array.from(this.worldStore.harvestedNodeIds),
      depletedNodes: depletedRecord,
      crops: Array.from(this.crops.values()),
      mounts: this.mounts.map((m) => ({ ...m })),
      animals: this.animals.filter((a) => !a.dead).map((a) => ({ ...a })),
      buildings: this.buildings.map((b) => ({ ...b })),
      strongholds: this.strongholds.map((s) => ({ ...s })),
      strongholdSupplies: this.worldSave.strongholdSupplies ? { ...this.worldSave.strongholdSupplies } : {},
      caravans: (this.worldSave.caravans ?? []).map((c) => ({ ...c, cargo: { ...c.cargo } })),
      openedChests: Array.from(this.openedOverworldChests),
      chestContainers: chestObj,
      villageFarmsSeeded: Boolean(this.worldSave.villageFarmsSeeded),
      economyState: this.worldSave.economyState ? { ...this.worldSave.economyState } : {},
      signLabels: signObj,
      apiaryReadyDay: this.worldSave.apiaryReadyDay ? { ...this.worldSave.apiaryReadyDay } : {},
      snareTrapReadyDay: this.worldSave.snareTrapReadyDay ? { ...this.worldSave.snareTrapReadyDay } : {},
      snowPreTiles: this.worldStore.exportSnowPreTiles(),
      boats: this.boats.map((b) => ({ ...b })),
      exactPlayerPos:
        this.currentZone.kind === 'overworld'
          ? {
              x: this.player.x,
              y: this.player.y,
              facing: this.player.facing,
              facingView: this.player.facingView,
              activeBoatId: this.activeBoatId,
            }
          : {
              x: this.overworldReturnPos.x,
              y: this.overworldReturnPos.y,
              facing: this.player.facing,
              facingView: this.player.facingView,
              activeBoatId: null,
            },
      playerSpawn: {
        tx: Math.floor(
          (this.currentZone.kind === 'overworld' ? this.player.x : this.overworldReturnPos.x) / TILE_SIZE
        ),
        ty: Math.floor(
          (this.currentZone.kind === 'overworld' ? this.player.y : this.overworldReturnPos.y) / TILE_SIZE
        ),
      },
    };
  }

  private captureSavedPlayerPosition(): SavedPlayerPosition {
    return {
      x: this.player.x,
      y: this.player.y,
      tx: Math.floor(this.player.x / TILE_SIZE),
      ty: Math.floor(this.player.y / TILE_SIZE),
      regionId: this.activeRegionId,
      facing: this.player.facing,
      facingView: this.player.facingView,
      zoneKind: this.currentZone.kind,
      zoneId: this.currentZone.id,
      zoneFloor: this.currentZone.floor,
      returnTx: this.currentZone.returnTx,
      returnTy: this.currentZone.returnTy,
      activeBoatId: this.activeBoatId,
    };
  }

  private applyRegionSnapshotToSimulation(
    regionId: RegionId,
    arrivalGateId?: string,
    isInitialLoad = false
  ) {
    const regionDef = getRegionDef(regionId);
    const savedRegion = this.getRegionStorageState(regionId);
    const useTopLevelFallback = isInitialLoad && !savedRegion;

    const rawOverrides = savedRegion
      ? savedRegion.tileOverrides
      : useTopLevelFallback
        ? (this.worldSave.tileOverrides ?? [])
        : [];
    const sanitizedOverrides = rawOverrides.filter((ov) => (ov.tile as string) !== 'fishery');
    const harvestedNodeIds = savedRegion
      ? savedRegion.harvestedNodeIds ?? []
      : useTopLevelFallback
        ? this.worldSave.harvestedNodeIds ?? []
        : [];
    const depletedNodes = savedRegion
      ? savedRegion.depletedNodes ?? {}
      : useTopLevelFallback
        ? this.worldSave.depletedNodes ?? {}
        : {};
    const snowPreTiles = savedRegion
      ? savedRegion.snowPreTiles ?? []
      : useTopLevelFallback
        ? this.worldSave.snowPreTiles ?? []
        : [];

    const recruitedIds = new Set(this.worldSave.colonists.map((c) => c.id));
    this.worldStore = new InfiniteWorldStore(
      this.worldSave.seed,
      sanitizedOverrides,
      harvestedNodeIds,
      recruitedIds,
      depletedNodes,
      this.worldSave.day + this.worldSave.timeOfDay,
      regionId,
      snowPreTiles
    );

    this.tileOverrides.clear();
    for (const ov of sanitizedOverrides) {
      this.tileOverrides.set(`${ov.tx},${ov.ty}`, ov);
    }

    const savedCrops = savedRegion ? savedRegion.crops : useTopLevelFallback ? this.worldSave.crops : [];
    this.crops.clear();
    this.syncedVillageCropKeys.clear();
    let prunedLegacyCrop = false;
    for (const c of savedCrops) {
      // Ignore stale crops from older village layouts whose tiles are no longer tilled soil
      if (this.worldStore.getTile(c.tx, c.ty) !== 'tilled_soil') {
        prunedLegacyCrop = true;
        continue;
      }
      const k = `${c.tx},${c.ty}`;
      this.crops.set(k, { ...c });
      this.syncedVillageCropKeys.add(k);
    }
    const farmsSeeded = savedRegion
      ? Boolean(savedRegion.villageFarmsSeeded)
      : useTopLevelFallback
        ? Boolean(this.worldSave.villageFarmsSeeded)
        : false;
    for (const [k, vc] of this.worldStore.villageCrops.entries()) {
      this.syncedVillageCropKeys.add(k);
      if ((!farmsSeeded || prunedLegacyCrop) && !this.crops.has(k) && this.worldStore.getTile(vc.tx, vc.ty) === 'tilled_soil') {
        this.crops.set(k, { ...vc });
      }
    }
    this.worldSave.villageFarmsSeeded = true;

    const rawMounts = savedRegion ? savedRegion.mounts ?? [] : useTopLevelFallback ? this.worldSave.mounts ?? [] : [];
    this.mounts = Array.isArray(rawMounts) ? rawMounts.map((m) => ({ ...m })) : [];
    if (regionId === 'heartlands') {
      const oakFp = this.worldStore.townFootprints.get('Oakhaven Guildhall');
      const slot0 = oakFp?.stablesPaddock.slots[0] ?? { tx: 17, ty: 22 };
      const slot1 = oakFp?.stablesPaddock.slots[1] ?? { tx: 19, ty: 22 };
      const hasUnownedOak = this.mounts.some((m) => m.ownerId === null && (m.id === 'stable_oak_1' || m.id === 'stable_oak_2'));
      if (!this.mounts.some((m) => m.ownerId === null) && !hasUnownedOak) {
        this.mounts.push(
          {
            id: 'stable_oak_1',
            mountId: 'ashwood_steed',
            name: 'Ashwood Steed',
            x: slot0.tx * TILE_SIZE + 16,
            y: slot0.ty * TILE_SIZE + 16,
            facing: -1,
            hp: 160,
            maxHp: 160,
            ownerId: null,
            hitched: true,
          },
          {
            id: 'stable_oak_2',
            mountId: 'warhorse',
            name: 'Armored Warhorse',
            x: slot1.tx * TILE_SIZE + 16,
            y: slot1.ty * TILE_SIZE + 16,
            facing: -1,
            hp: 260,
            maxHp: 260,
            ownerId: null,
            hitched: true,
          }
        );
      } else if (oakFp) {
        // Relocate legacy starter display horses that were saved at the old Oakhaven (42,39) map coordinates
        const pb = oakFp.stablesPaddock;
        const legacyIds: Array<{ id: string; slot: { tx: number; ty: number } }> = [
          { id: 'stable_oak_1', slot: slot0 },
          { id: 'stable_oak_2', slot: slot1 },
        ];
        for (const item of legacyIds) {
          const m = this.mounts.find((cand) => cand.ownerId === null && cand.id === item.id);
          if (!m) continue;
          const mtx = Math.floor(m.x / TILE_SIZE);
          const mty = Math.floor(m.y / TILE_SIZE);
          if (mtx < pb.minTx || mtx > pb.maxTx || mty < pb.minTy || mty > pb.maxTy) {
            m.x = item.slot.tx * TILE_SIZE + 16;
            m.y = item.slot.ty * TILE_SIZE + 16;
            m.hitched = true;
          }
        }
      }
    }
    for (const m of this.mounts) {
      this.ensureNotStuck(m, 9, (tx, ty) => this.worldStore.getTile(tx, ty));
    }

    const rawBuildings = savedRegion ? savedRegion.buildings ?? [] : useTopLevelFallback ? this.worldSave.buildings ?? [] : [];
    this.buildings = Array.isArray(rawBuildings) ? rawBuildings.map((b) => ({ ...b })) : [];

    const rawStrongholds = savedRegion
      ? savedRegion.strongholds ?? []
      : useTopLevelFallback
        ? this.worldSave.strongholds ?? []
        : [];
    this.strongholds = Array.isArray(rawStrongholds)
      ? rawStrongholds.map((s) => this.ensureStrongholdDefaults({ ...s }, regionId))
      : [];

    const rawBoats = savedRegion
      ? savedRegion.boats ?? []
      : useTopLevelFallback
        ? this.worldSave.boats ?? []
        : [];
    const hydratedBoats: WorldBoat[] = Array.isArray(rawBoats) ? rawBoats.map((b) => ({ ...b })) : [];
    const seenBoatIds = new Set(hydratedBoats.map((b) => b.id));
    for (const starterBoat of this.worldStore.boats) {
      if (!seenBoatIds.has(starterBoat.id)) {
        hydratedBoats.push({ ...starterBoat });
        seenBoatIds.add(starterBoat.id);
      }
    }
    for (const boat of hydratedBoats) {
      this.ensureBoatOnWater(boat);
    }
    this.boats = hydratedBoats;

    const rawAnimals = savedRegion ? savedRegion.animals ?? [] : useTopLevelFallback ? this.worldSave.animals ?? [] : [];
    this.animals = Array.isArray(rawAnimals) ? rawAnimals.filter((a) => !a.dead).map((a) => ({ ...a })) : [];

    this.signLabels.clear();
    for (const [k, v] of this.worldStore.signLabels.entries()) {
      this.signLabels.set(k, { ...v });
    }
    const savedSigns = savedRegion ? savedRegion.signLabels : useTopLevelFallback ? this.worldSave.signLabels : undefined;
    if (savedSigns) {
      for (const [k, v] of Object.entries(savedSigns)) {
        const comma = k.indexOf(',');
        if (comma < 0) continue;
        const stx = Number(k.slice(0, comma));
        const sty = Number(k.slice(comma + 1));
        const tile = this.worldStore.getTile(stx, sty);
        // Only carry over saved sign labels that still match a real sign tile (prevents ghost tooltips from old layouts)
        if (tile === 'profession_sign' || tile === 'deed_sign') {
          this.signLabels.set(k, { ...v });
        }
      }
    }

    this.worldSave.economyState = savedRegion
      ? { ...(savedRegion.economyState ?? {}) }
      : useTopLevelFallback
        ? { ...(this.worldSave.economyState ?? {}) }
        : {};
    this.worldSave.caravans = savedRegion
      ? (savedRegion.caravans ?? []).map((c) => ({ ...c, cargo: { ...c.cargo } }))
      : useTopLevelFallback
        ? (this.worldSave.caravans ?? []).map((c) => ({ ...c, cargo: { ...c.cargo } }))
        : [];
    this.worldSave.apiaryReadyDay = savedRegion
      ? { ...(savedRegion.apiaryReadyDay ?? {}) }
      : useTopLevelFallback
        ? { ...(this.worldSave.apiaryReadyDay ?? {}) }
        : {};
    this.worldSave.snareTrapReadyDay = savedRegion
      ? { ...(savedRegion.snareTrapReadyDay ?? {}) }
      : useTopLevelFallback
        ? { ...(this.worldSave.snareTrapReadyDay ?? {}) }
        : {};

    ensureAllSettlementEconomies(this.worldSave, this.towns);
    const syncedCaravans = ensureSettlementCaravans(this.worldSave, this.towns, TILE_SIZE);
    this.caravanPaths.clear();
    this.caravanPathRetryAt.clear();
    this.caravanStuckTimers.clear();
    this.caravanLastPos.clear();
    this.npcDoorCooldowns.clear();
    this.npcSiegeHoldTimers.clear();
    this.npcPaths.clear();
    this.npcLineOfSightCache = new WeakMap();
    this.npcWanderGoals.clear();
    this.npcTavernCooldowns.clear();
    this.townTavernDoorCache.clear();
    this.tavernTaproomSpotsCache.clear();
    for (const c of syncedCaravans) {
      c.virtualized = false;
      c.virtualUpdateTimer = 0;
      this.updateCaravanVirtualBlock(c);
      this.relocateCaravanToWalkable(c);
    }
    this.backfillLegacyNpcTowns();
    for (const npc of this.npcs) {
      if (npc.dead || npc.recruited || npc.insideZoneId) continue;
      const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);
      if (npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined) {
        const outside = this.getDoorOutsideTile(npc.homeDoorTx, npc.homeDoorTy);
        const curHome = npc.homeTx !== undefined && npc.homeTy !== undefined ? owTile(npc.homeTx, npc.homeTy) : 'stone_wall';
        if (isTileSolid(curHome) || curHome === 'wood_floor' || curHome === 'stone_floor') {
          npc.homeTx = outside.tx;
          npc.homeTy = outside.ty;
        }
      }
      this.ensureNotStuck(npc, 9, owTile);
    }
    this.ensureTownAndWildAnimals();
    this.ensureSettlementCoops();
    this.ensureSettlementDoctors();
    this.ensureSettlementGuards();

    if (isInitialLoad) {
      this.interiorMaps.clear();
      if (this.worldSave.interiorMaps) {
        for (const [k, v] of Object.entries(this.worldSave.interiorMaps)) {
          const isCustomHouse = k.startsWith('house_');
          if (!isCustomHouse && !v.playerModified && (v.layoutVersion ?? 1) < INTERIOR_LAYOUT_VERSION) {
            continue;
          }
          const cleanedTiles = v.tiles.map((t) =>
            t === 'dungeon_chest' ? 'chest' : (t as string) === 'fishery' ? 'drying_rack' : t
          );
          this.interiorMaps.set(k, { ...v, tiles: cleanedTiles, openedChests: [...(v.openedChests ?? [])] });
        }
      }

      this.dungeonMaps.clear();
      if (this.worldSave.dungeonMaps) {
        for (const [k, v] of Object.entries(this.worldSave.dungeonMaps)) {
          this.dungeonMaps.set(k, { ...v, tiles: [...v.tiles], openedChests: [...(v.openedChests ?? [])] });
        }
      }
    }

    const rawOpenedChests = savedRegion
      ? savedRegion.openedChests ?? []
      : useTopLevelFallback
        ? this.worldSave.openedChests ?? []
        : [];
    this.openedOverworldChests = new Set(rawOpenedChests);
    this.chestContainers.clear();
    const rawContainers = savedRegion
      ? savedRegion.chestContainers
      : useTopLevelFallback
        ? this.worldSave.chestContainers
        : undefined;
    if (rawContainers) {
      for (const [k, v] of Object.entries(rawContainers)) {
        this.chestContainers.set(k, {
          key: v.key ?? k,
          seeded: Boolean(v.seeded),
          goldCopper: Math.max(0, Math.round(v.goldCopper ?? 0)),
          items: Array.isArray(v.items)
            ? v.items.filter((it) => it && it.id && it.count > 0).map((it) => ({ ...it }))
            : [],
          ...(Array.isArray(v.weapons) && v.weapons.length > 0
            ? { weapons: v.weapons.map((w) => ({ ...w, sprite: [...w.sprite] })) }
            : {}),
          ...(Array.isArray(v.shields) && v.shields.length > 0
            ? { shields: v.shields.map((s) => ({ ...s, sprite: [...s.sprite] })) }
            : {}),
        });
      }
    }
    const rawBreached = savedRegion
      ? savedRegion.breachedStructures
      : useTopLevelFallback
        ? this.worldSave.breachedStructures
        : [];
    this.breachedStructures = Array.isArray(rawBreached) ? rawBreached.map((b) => ({ ...b })) : [];

    // Resolve arrival coordinates safely inside bounds (restores exact logout/relog block & zone when available)
    const savedPos =
      isInitialLoad && !arrivalGateId && this.worldSave.savedPlayerPos?.regionId === regionId
        ? this.worldSave.savedPlayerPos
        : null;
    const regionExact = !arrivalGateId ? savedRegion?.exactPlayerPos : null;

    let spawnTx = regionDef.defaultSpawn.tx;
    let spawnTy = regionDef.defaultSpawn.ty;
    if (arrivalGateId) {
      const gate = regionDef.gates.find((g) => g.id === arrivalGateId);
      if (gate) {
        const inwardDx = gate.cardinal === 'W' ? 2 : gate.cardinal === 'E' ? -2 : 0;
        const inwardDy = gate.cardinal === 'N' ? 2 : gate.cardinal === 'S' ? -2 : 0;
        spawnTx = gate.tx + inwardDx;
        spawnTy = gate.ty + inwardDy;
      }
    } else if (savedPos) {
      spawnTx = savedPos.returnTx ?? savedPos.tx ?? spawnTx;
      spawnTy = savedPos.returnTy ?? savedPos.ty ?? spawnTy;
    } else if (regionExact) {
      spawnTx = Math.floor(regionExact.x / TILE_SIZE);
      spawnTy = Math.floor(regionExact.y / TILE_SIZE);
    } else if (savedRegion?.playerSpawn) {
      spawnTx = savedRegion.playerSpawn.tx;
      spawnTy = savedRegion.playerSpawn.ty;
    } else if (isInitialLoad && regionId === 'heartlands') {
      spawnTx = HEARTH_TX;
      spawnTy = HEARTH_TY + 2;
    }

    this.currentZone = {
      kind: 'overworld',
      id: 'overworld',
      name: regionDef.name,
      floor: 0,
      returnTx: spawnTx,
      returnTy: spawnTy,
    };
    this.currentInteriorBuildingKind = null;
    this.inTavernMusicZone = false;
    this.savedOverworldEntities = null;

    this.drops = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.skillEffects = [];
    this.floatingTexts = [];
    this.activeBoatId = null;

    let restoredExactInsideZone = false;
    if (savedPos && savedPos.zoneKind === 'interior' && savedPos.zoneId) {
      const floorNum = savedPos.zoneFloor ?? 1;
      const rTx = savedPos.returnTx ?? spawnTx;
      const rTy = savedPos.returnTy ?? spawnTy;
      const key = `${savedPos.zoneId}:${floorNum}`;
      const existingInterior = this.interiorMaps.get(key);
      if (existingInterior) {
        const bInfo = this.getBuildingInfoForDoor(rTx, rTy);
        this.currentInteriorBuildingKind = bInfo.kind;
        this.overworldReturnPos = { x: rTx * TILE_SIZE + 16, y: rTy * TILE_SIZE + 16 };
        this.currentZone = {
          kind: 'interior',
          id: savedPos.zoneId,
          name: bInfo.label,
          floor: floorNum,
          returnTx: rTx,
          returnTy: rTy,
        };
        this.player.x = savedPos.x;
        this.player.y = savedPos.y;
        this.player.facing = savedPos.facing ?? 1;
        this.player.facingView = savedPos.facingView ?? 'center';
        this.ensureNotStuck(this.player, 10, (tx, ty) => this.getTile(tx, ty));
        restoredExactInsideZone = true;
      }
    } else if (savedPos && savedPos.zoneKind === 'dungeon' && savedPos.zoneId) {
      const floorNum = savedPos.zoneFloor ?? 1;
      const rTx = savedPos.returnTx ?? spawnTx;
      const rTy = savedPos.returnTy ?? spawnTy;
      const key = `${savedPos.zoneId}:${floorNum}`;
      const existingDungeon = this.dungeonMaps.get(key);
      if (existingDungeon) {
        this.overworldReturnPos = { x: rTx * TILE_SIZE + 16, y: rTy * TILE_SIZE + 16 };
        this.currentZone = {
          kind: 'dungeon',
          id: savedPos.zoneId,
          name: savedPos.zoneId.startsWith('mine_') ? 'Ironvein Mine' : 'Ashen Crypt',
          floor: floorNum,
          returnTx: rTx,
          returnTy: rTy,
        };
        this.player.x = savedPos.x;
        this.player.y = savedPos.y;
        this.player.facing = savedPos.facing ?? 1;
        this.player.facingView = savedPos.facingView ?? 'center';
        this.ensureNotStuck(this.player, 10, (tx, ty) => this.getTile(tx, ty));
        restoredExactInsideZone = true;
      }
    }

    if (!restoredExactInsideZone) {
      const targetPos = savedPos && (!savedPos.zoneKind || savedPos.zoneKind === 'overworld')
        ? savedPos
        : regionExact ?? null;
      if (targetPos && typeof targetPos.x === 'number' && typeof targetPos.y === 'number') {
        this.player.x = targetPos.x;
        this.player.y = targetPos.y;
        this.player.facing = targetPos.facing ?? 1;
        this.player.facingView = targetPos.facingView ?? 'center';
        const boatMatch = targetPos.activeBoatId
          ? this.boats.find((b) => b.id === targetPos.activeBoatId)
          : undefined;
        if (boatMatch) {
          this.activeBoatId = boatMatch.id;
          boatMatch.mooredAtDock = false;
          boatMatch.x = this.player.x;
          boatMatch.y = this.player.y;
          this.ensureBoatOnWater(boatMatch);
          this.player.x = boatMatch.x;
          this.player.y = boatMatch.y;
        } else {
          this.ensureNotStuck(this.player, 10, (tx, ty) => this.worldStore.getTile(tx, ty));
        }
      } else {
        this.player.x = spawnTx * TILE_SIZE + 16;
        this.player.y = spawnTy * TILE_SIZE + 16;
        this.ensureNotStuck(this.player, 10, (tx, ty) => this.worldStore.getTile(tx, ty));
      }
    }

    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    const camTx = Math.floor(this.player.x / TILE_SIZE);
    const camTy = Math.floor(this.player.y / TILE_SIZE);
    this.lastChunkKey = `${Math.floor(camTx / CHUNK_SIZE)},${Math.floor(camTy / CHUNK_SIZE)}`;

    this.colonists = (isInitialLoad ? this.worldSave.colonists : this.colonists).map((c, idx) => {
      const copy = { ...c };
      const sourceNpc = this.npcs.find((n) => n.id === copy.id) ?? null;
      hydrateSettlementResident(copy, sourceNpc, this.worldSave.day);
      if (!isInitialLoad && getColonistStance(copy) === 'follow_hero') {
        const angle = (idx / Math.max(1, this.colonists.length)) * Math.PI * 2;
        copy.x = this.player.x + Math.cos(angle) * 42;
        copy.y = this.player.y + Math.sin(angle) * 42;
        this.ensureNotStuck(copy, 9, (tx, ty) => this.worldStore.getTile(tx, ty));
      } else if (!copy.insideZoneId) {
        this.ensureNotStuck(copy, 9, (tx, ty) => this.worldStore.getTile(tx, ty));
      }
      return copy;
    });

    this.syncSettlementInfrastructure();
    if (isInitialLoad && this.worldSave.settlementState) {
      const ss = this.worldSave.settlementState;
      const lastDays = (ss.lastSimulatedDay ?? this.worldSave.day) + (ss.lastSimulatedTimeOfDay ?? this.worldSave.timeOfDay);
      const nowDays = this.worldSave.day + this.worldSave.timeOfDay;
      const deltaDays = Math.max(0, nowDays - lastDays);
      if (deltaDays > 0.05 && this.colonists.length > 0) {
        simulateSettlementAwaySeconds(
          ss,
          this.colonists,
          this.crops,
          Math.min(DAY_CYCLE_SECONDS * 3, deltaDays * DAY_CYCLE_SECONDS),
          ss.lastSimulatedDay ?? this.worldSave.day,
          this.worldSave.weather,
          this.callbacks.onSyncCrop
        );
      }
      ss.lastSimulatedDay = this.worldSave.day;
      ss.lastSimulatedTimeOfDay = this.worldSave.timeOfDay;
    }
    if (isInitialLoad) {
      this.syncMusicContext();
    }
  }

  public travelToRegion(targetRegionId: RegionId, arrivalGateId?: string): boolean {
    if (this.isDead) return false;
    if (targetRegionId === this.activeRegionId && !arrivalGateId) {
      return false;
    }
    if (this.currentZone.kind !== 'overworld') {
      this.exitToOverworld();
    }
    if (!this.worldSave.regions) this.worldSave.regions = {};
    this.worldSave.regions[this.activeRegionId] = this.snapshotCurrentRegionState();

    this.activeRegionId = targetRegionId;
    this.worldSave.activeRegionId = targetRegionId;
    const discovered = this.worldSave.discoveredRegions ?? ['heartlands'];
    const isNewDiscovery = !discovered.includes(targetRegionId);
    if (isNewDiscovery) {
      discovered.push(targetRegionId);
    }
    this.worldSave.discoveredRegions = discovered;

    this.applyRegionSnapshotToSimulation(targetRegionId, arrivalGateId, false);
    this.syncMusicContext();
    const regionDef = getRegionDef(targetRegionId);
    sfx.build();
    this.spawnFloatingText(this.player.x, this.player.y - 26, `${regionDef.name}`, '#f7d66d', 1.35);
    if (isNewDiscovery) {
      this.callbacks.onChronicle(
        'Region Discovered',
        `Crossed into ${regionDef.name} — ${regionDef.subtitle}.`,
        'god'
      );
      if (this.isAnimalPlayer()) {
        if (!Array.isArray(this.worldSave.migrationRoutesMarked)) {
          this.worldSave.migrationRoutesMarked = [];
        }
        if (!this.worldSave.migrationRoutesMarked.includes(targetRegionId)) {
          this.worldSave.migrationRoutesMarked.push(targetRegionId);
          this.adjustAnimalDualFavor(6, 6, `Mapped Safe Migration Route to ${regionDef.name}`);
          this.addFirstFlameProgress('balance', 1);
        }
      }
    } else {
      this.callbacks.onChronicle('Region Travel', `Arrived in ${regionDef.name}.`, 'system');
    }
    this.advanceQuestProgress('explore', targetRegionId, 1);
    this.callbacks.onSaveProgress?.();
    this.emitHud();
    return true;
  }

  public clearInputs() {
    this.keys.clear();
    this.mouse.leftDown = false;
    this.mouse.rightDown = false;
    this.player.blocking = false;
  }

  public getPhase(): 'Day' | 'Dusk' | 'Night' | 'Dawn' {
    const t = this.worldSave.timeOfDay;
    if (t >= 0.54 && t < 0.64) return 'Dusk';
    if (t >= 0.64 && t < 0.94) return 'Night';
    if (t >= 0.94 || t < 0.08) return 'Dawn';
    return 'Day';
  }

  public addItem(
    itemId: string,
    count: number,
    incomingFreshness?: number,
    quality?: FoodQuality,
    craftHistory?: CraftHistory
  ): boolean {
    const def = ITEM_CATALOG[itemId];
    if (!def || count <= 0) return false;
    const rankQuality = (q?: FoodQuality): number =>
      q === 'masterwork' ? 4 : q === 'excellent' ? 3 : q === 'good' ? 2 : q === 'poor' ? 0 : 1;
    const existing = this.character.inventory.find((i) => i.id === itemId && i.count > 0);
    if (existing) {
      let nextFreshness = existing.freshness;
      let nextPerishDays = existing.perishDays;
      if (def.perishDays) {
        const curFresh = existing.freshness ?? 100;
        const addFresh = incomingFreshness ?? 100;
        const total = existing.count + count;
        nextPerishDays = def.perishDays;
        nextFreshness = Math.min(100, Math.round((curFresh * existing.count + addFresh * count) / total));
      }
      const nextQuality =
        quality && rankQuality(quality) >= rankQuality(existing.quality)
          ? quality
          : existing.quality;
      const nextCraftHistory = craftHistory ?? existing.craftHistory;
      this.character.inventory = this.character.inventory.map((i) =>
        i === existing
          ? {
              ...i,
              count: i.count + count,
              ...(nextPerishDays !== undefined ? { perishDays: nextPerishDays, freshness: nextFreshness } : {}),
              ...(nextQuality !== undefined ? { quality: nextQuality } : {}),
              ...(nextCraftHistory !== undefined ? { craftHistory: nextCraftHistory } : {}),
            }
          : i
      );
      this.characterRevision += 1;
      this.advanceQuestProgress('gather', itemId, count);
      return true;
    }
    if (!canFitItemInPack(this.character, itemId)) {
      const dx = this.player ? this.player.facing * 20 : 20;
      if (this.player) {
        this.spawnDrop(this.player.x + dx, this.player.y + 10, itemId, count);
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 26,
          `Pack Full! Dropped ${def.name}`,
          '#fb923c',
          0.95
        );
      }
      return false;
    }
    this.character.inventory = [
      ...this.character.inventory,
      {
        ...def,
        count,
        ...(def.perishDays ? { freshness: incomingFreshness ?? 100 } : {}),
        ...(quality ? { quality } : {}),
        ...(craftHistory ? { craftHistory } : {}),
      },
    ];
    this.characterRevision += 1;
    this.advanceQuestProgress('gather', itemId, count);
    return true;
  }

  public grantProfessionXp(
    skill: ProfessionSkillKey,
    xp: number
  ): { skill: ProfessionSkillKey; leveledUp: boolean; level: number } {
    if (!this.character.professions) {
      this.character.professions = { ...DEFAULT_PROFESSIONS };
    }
    if (!this.character.professionXp) {
      this.character.professionXp = {};
    }
    const prevLevel = this.character.professions[skill] ?? 1;
    const nextXp = (this.character.professionXp[skill] ?? 0) + Math.max(1, Math.round(xp));
    this.character.professionXp = { ...this.character.professionXp, [skill]: nextXp };
    const nextLevel = Math.max(prevLevel, getProfessionLevelFromXp(nextXp));
    this.character.professions = { ...this.character.professions, [skill]: nextLevel };
    this.characterRevision += 1;
    const leveledUp = nextLevel > prevLevel;
    if (leveledUp) {
      const label = PROFESSION_META[skill]?.label ?? skill;
      sfx.levelUp();
      this.spawnFloatingText(this.player.x, this.player.y - 24, `${label} Lv.${nextLevel}!`, '#f7d66d', 1.15);
      this.callbacks.onChronicle('Craft Mastery', `${label} reached Level ${nextLevel}, improving craft quality.`, 'system');
    }
    return { skill, leveledUp, level: nextLevel };
  }

  public discoverRecipe(recipeId: string, sourceLabel?: string): boolean {
    if (!this.character.discoveredRecipes) {
      this.character.discoveredRecipes = getDiscoveredStarterRecipes();
    }
    if (this.character.discoveredRecipes.includes(recipeId)) return false;
    this.character.discoveredRecipes = [...this.character.discoveredRecipes, recipeId];
    this.characterRevision += 1;
    sfx.levelUp();
    this.spawnFloatingText(this.player.x, this.player.y - 22, 'New Recipe Learned!', '#f7d66d', 1.1);
    if (sourceLabel) {
      this.callbacks.onChronicle('Recipe Discovered', `${sourceLabel}: unlocked recipe ${recipeId.replace(/^r_/, '').replace(/_/g, ' ')}.`, 'system');
    }
    return true;
  }

  public learnRecipeFromNpc(
    npc: WorldNPC,
    recipeId: string,
    costGold: number
  ): { ok: boolean; message: string } {
    if (!this.character.discoveredRecipes) {
      this.character.discoveredRecipes = getDiscoveredStarterRecipes();
    }
    if (this.character.discoveredRecipes.includes(recipeId)) {
      return { ok: false, message: 'Already learned this recipe.' };
    }
    const npcLang = getNpcSpokenLanguage(npc);
    const fluency = this.getPlayerLanguageFluency(npcLang);
    if (npc.faction !== 'patron' && fluency < 40) {
      const lm = LANGUAGE_META[npcLang];
      return {
        ok: false,
        message: `Language Barrier: Requires 40% ${lm.shortName} (have ${fluency}%) to follow ${npc.name.split(' ')[0]}'s recipe lesson. Study a ${lm.shortName} phrasebook or primer first!`,
      };
    }
    if (this.character.gold < costGold) {
      return { ok: false, message: `Need ${formatCurrency(costGold)}.` };
    }
    this.character.gold -= costGold;
    this.character.discoveredRecipes = [...this.character.discoveredRecipes, recipeId];
    this.characterRevision += 1;
    sfx.levelUp();
    this.spawnFloatingText(this.player.x, this.player.y - 22, 'Recipe Learned!', '#63e6be', 1.1);
    this.callbacks.onChronicle(
      npc.name,
      `Taught you the guild technique for ${recipeId.replace(/^r_/, '').replace(/_/g, ' ')}.`,
      'npc'
    );
    this.emitHud();
    return { ok: true, message: 'Recipe learned!' };
  }

  public consumeItem(itemId: string, count: number): boolean {
    if (count <= 0) return true;
    const idx = this.character.inventory.findIndex((i) => i.id === itemId);
    if (idx < 0) return false;
    const existing = this.character.inventory[idx];
    if (!existing || existing.count < count) return false;
    const remaining = existing.count - count;
    if (remaining <= 0) {
      this.character.inventory = this.character.inventory.filter((_, i) => i !== idx);
    } else {
      this.character.inventory = this.character.inventory.map((it, i) =>
        i === idx ? { ...it, count: remaining } : it
      );
    }
    this.characterRevision += 1;
    return true;
  }

  public getItemCount(itemId: string): number {
    return this.character.inventory.find((i) => i.id === itemId)?.count ?? 0;
  }

  public getPlayerHomeStatus(): { hasHouse: boolean; hasBed: boolean } {
    const cached = this.cachedHomeStatus;
    if (
      cached &&
      cached.overridesSize === this.tileOverrides.size &&
      cached.buildingsCount === this.buildings.length &&
      cached.strongholdsCount === this.strongholds.length &&
      cached.interiorMapsSize === this.interiorMaps.size &&
      this.simTime - cached.time < 1.5
    ) {
      return { hasHouse: cached.hasHouse, hasBed: cached.hasBed };
    }

    let hasHouse = false;
    let hasBed = false;

    const isDeededToVillagers = (tx: number, ty: number, radius = 8) =>
      this.buildings.some(
        (b) =>
          (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
          Math.hypot(b.anchorTx - tx, b.anchorTy - ty) <= radius
      );

    for (const ov of this.tileOverrides.values()) {
      if (ov.tile === 'door' && !hasHouse && !isDeededToVillagers(ov.tx, ov.ty, 8)) {
        const info = this.getBuildingInfoForDoor(ov.tx, ov.ty);
        if (info.isCustom && info.enclosed) {
          hasHouse = true;
        }
      }
      if (ov.tile === 'bed' && !hasBed && !isDeededToVillagers(ov.tx, ov.ty, 6)) {
        hasBed = true;
      }
      if (hasHouse && hasBed) break;
    }

    if (!hasHouse) {
      const wallTiles = new Set<TileType>(['wood_wall', 'stone_wall', 'brick_wall', 'wood_palisade']);
      const roofTiles = new Set<TileType>(['wood_roof', 'stone_roof']);
      for (const s of this.strongholds) {
        if (isDeededToVillagers(s.tx, s.ty, 8)) continue;
        let walls = 0;
        let roofs = 0;
        for (let dy = -12; dy <= 12; dy++) {
          for (let dx = -12; dx <= 12; dx++) {
            const tile = this.worldStore.getTile(s.tx + dx, s.ty + dy);
            if (wallTiles.has(tile)) walls += 1;
            if (roofTiles.has(tile)) roofs += 1;
          }
        }
        if (walls >= 6 && roofs >= 1) {
          hasHouse = true;
          break;
        }
      }
    }

    if (!hasHouse || !hasBed) {
      for (const [k, fm] of this.interiorMaps.entries()) {
        if (k.startsWith('house_')) {
          hasHouse = true;
          if (!hasBed && fm.tiles.some((t) => t === 'bed')) {
            hasBed = true;
          }
        }
      }
    }

    this.cachedHomeStatus = {
      hasHouse,
      hasBed,
      overridesSize: this.tileOverrides.size,
      buildingsCount: this.buildings.length,
      strongholdsCount: this.strongholds.length,
      interiorMapsSize: this.interiorMaps.size,
      time: this.simTime,
    };
    return { hasHouse, hasBed };
  }

  public ensureSettlementState(): SettlementSimulationState {
    if (!this.worldSave.settlementState) {
      this.worldSave.settlementState = createEmptySettlementState(
        this.worldSave.day,
        this.worldSave.timeOfDay
      );
    }
    const ss = this.worldSave.settlementState;
    if (!Array.isArray(ss.houses)) ss.houses = [];
    if (!Array.isArray(ss.storages)) ss.storages = [];
    if (!ss.household) {
      ss.household = createEmptySettlementState(this.worldSave.day, this.worldSave.timeOfDay).household;
    }
    if (!Array.isArray(ss.household.memberIds)) ss.household.memberIds = [];
    if (!Array.isArray(ss.household.pantryItems)) ss.household.pantryItems = [];
    if (!Array.isArray(ss.household.contributionsLog)) ss.household.contributionsLog = [];
    if (!Array.isArray(ss.reservations)) ss.reservations = [];
    if (!Array.isArray(ss.problems)) ss.problems = [];
    if (!Array.isArray(ss.productionLog)) ss.productionLog = [];
    if (typeof ss.treasuryGold !== 'number') ss.treasuryGold = 1500;
    return ss;
  }

  private inferStorageCategoryFromLocation(tx: number, ty: number): { category: StorageBuildingCategory; name: string } {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const lbl = this.signLabels.get(`${tx + dx},${ty + dy}`);
        if (!lbl) continue;
        const text = `${lbl.title} ${lbl.profession}`.toLowerCase();
        if (text.includes('food') || text.includes('pantry') || text.includes('granary')) {
          return { category: 'food_storage', name: lbl.title || 'Food Storage' };
        }
        if (text.includes('agri') || text.includes('seed') || text.includes('farm') || text.includes('barn')) {
          return { category: 'agricultural_storage', name: lbl.title || 'Agricultural Storage' };
        }
        if (text.includes('material') || text.includes('forge') || text.includes('ore') || text.includes('lumber')) {
          return { category: 'material_storage', name: lbl.title || 'Material Storage' };
        }
        if (text.includes('trade') || text.includes('market') || text.includes('merchant')) {
          return { category: 'trade_warehouse', name: lbl.title || 'Trade Warehouse' };
        }
      }
    }
    return { category: 'general_warehouse', name: `General Warehouse (${tx}, ${ty})` };
  }

  private isDoorwayAccessibleForEntity(
    tx: number,
    ty: number,
    allowStorageAnchor = false
  ): { ok: boolean; reason?: string } {
    const t = this.worldStore.getTile(tx, ty);
    if (allowStorageAnchor) {
      if (t !== 'door' && t !== 'chest' && (isTileSolid(t) || this.isBlockingNodeAt(tx, ty))) {
        return { ok: false, reason: 'Storage building entrance or container is blocked.' };
      }
    } else if (t !== 'door' && t !== 'chest') {
      return { ok: false, reason: 'Entrance or container missing.' };
    }
    const cardinals: Array<[number, number]> = [
      [tx, ty + 1],
      [tx, ty - 1],
      [tx - 1, ty],
      [tx + 1, ty],
    ];
    for (const [nx, ny] of cardinals) {
      const nt = this.worldStore.getTile(nx, ny);
      if (!isTileSolid(nt) && nt !== 'trench' && nt !== 'irrigated_trench' && !this.isBlockingNodeAt(nx, ny)) {
        return { ok: true };
      }
    }
    return { ok: false, reason: 'Entrance is blocked on all sides.' };
  }

  public syncSettlementInfrastructure(): void {
    const ss = this.ensureSettlementState();
    const isDeededToVillagers = (tx: number, ty: number, radius = 8) =>
      this.buildings.some(
        (b) =>
          (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
          Math.hypot(b.anchorTx - tx, b.anchorTy - ty) <= radius
      );

    const prevHousesById = new Map(ss.houses.map((h) => [h.id, h]));
    const scannedByZone = new Map<string, SettlementHouseRecord>();

    for (const ov of this.tileOverrides.values()) {
      if (ov.tile !== 'door' || isDeededToVillagers(ov.tx, ov.ty, 8)) continue;
      const scan = scanCustomBuildingAtDoor(
        ov.tx,
        ov.ty,
        (x, y) => this.worldStore.getTile(x, y),
        isTileSolid,
        this.interiorMaps,
        (x, y) => this.isBlockingNodeAt(x, y)
      );
      if (!scan.enclosed) continue;
      if (scannedByZone.has(scan.zoneId)) continue;
      const prev = prevHousesById.get(scan.zoneId);
      const validResidentIds = (prev?.residentIds ?? []).filter((rid) =>
        this.colonists.some((c) => c.id === rid)
      );
      scannedByZone.set(scan.zoneId, {
        id: scan.zoneId,
        name: prev?.name ?? `Homestead (${scan.doorTx}, ${scan.doorTy})`,
        zoneId: scan.zoneId,
        anchorTx: scan.anchorTx,
        anchorTy: scan.anchorTy,
        doorTx: scan.doorTx,
        doorTy: scan.doorTy,
        usableDoorCount: scan.usableDoorCount,
        doorAccessible: scan.doorAccessible,
        doorBlockedReason: scan.doorBlockedReason,
        bedCount: scan.bedCount,
        maxOccupancy: scan.maxOccupancy,
        residentIds: validResidentIds,
        isPlayerHousehold: prev?.isPlayerHousehold ?? ss.household.houseId === scan.zoneId,
      });
    }

    // Preserve explicitly registered custom houses if their door tile still exists
    for (const prev of ss.houses) {
      if (!scannedByZone.has(prev.id) && this.worldStore.getTile(prev.doorTx, prev.doorTy) === 'door') {
        const scan = scanCustomBuildingAtDoor(
          prev.doorTx,
          prev.doorTy,
          (x, y) => this.worldStore.getTile(x, y),
          isTileSolid,
          this.interiorMaps,
          (x, y) => this.isBlockingNodeAt(x, y)
        );
        if (scan.enclosed) {
          scannedByZone.set(prev.id, {
            ...prev,
            usableDoorCount: scan.usableDoorCount,
            doorAccessible: scan.doorAccessible,
            doorBlockedReason: scan.doorBlockedReason,
            bedCount: Math.max(prev.bedCount, scan.bedCount),
            maxOccupancy: Math.max(scan.maxOccupancy, prev.bedCount),
            residentIds: prev.residentIds.filter((rid) => this.colonists.some((c) => c.id === rid)),
          });
        }
      }
    }

    const updatedHouses = Array.from(scannedByZone.values());
    if (updatedHouses.length > 0 && !updatedHouses.some((h) => h.isPlayerHousehold)) {
      const preferred =
        updatedHouses.find((h) => h.doorAccessible && h.maxOccupancy > 0) ?? updatedHouses[0];
      preferred.isPlayerHousehold = true;
      ss.household.houseId = preferred.id;
    } else {
      const ph = updatedHouses.find((h) => h.isPlayerHousehold);
      ss.household.houseId = ph ? ph.id : null;
    }
    ss.houses = updatedHouses;

    // Reconcile resident -> house links
    const validHouseIds = new Set(ss.houses.map((h) => h.id));
    for (const col of this.colonists) {
      hydrateSettlementResident(col, this.npcs.find((n) => n.id === col.id) ?? null, this.worldSave.day);
      if (col.homeHouseId && !validHouseIds.has(col.homeHouseId)) {
        col.homeHouseId = null;
        col.bedSlotIndex = null;
      } else if (col.homeHouseId) {
        const h = ss.houses.find((x) => x.id === col.homeHouseId);
        if (h && !h.residentIds.includes(col.id)) {
          const reservedPlayer = h.isPlayerHousehold ? 1 : 0;
          if (h.residentIds.length + reservedPlayer < h.maxOccupancy) {
            h.residentIds.push(col.id);
          } else {
            col.homeHouseId = null;
            col.bedSlotIndex = null;
          }
        }
      }
    }

    // Revalidate registered storage buildings & discover player-placed storage chests
    const knownStorageCoords = new Set<string>();
    for (const st of ss.storages) {
      knownStorageCoords.add(`${st.tx},${st.ty}`);
      const checkTx = st.doorTx ?? st.tx;
      const checkTy = st.doorTy ?? st.ty;
      if (st.doorTx !== undefined && st.doorTy !== undefined) {
        const doorScan = scanCustomBuildingAtDoor(
          st.doorTx,
          st.doorTy,
          (x, y) => this.worldStore.getTile(x, y),
          isTileSolid,
          this.interiorMaps,
          (x, y) => this.isBlockingNodeAt(x, y)
        );
        st.accessible = doorScan.doorAccessible;
        st.blockedReason = doorScan.doorBlockedReason;
      } else {
        const access = this.isDoorwayAccessibleForEntity(checkTx, checkTy, true);
        st.accessible = access.ok;
        st.blockedReason = access.reason ?? null;
      }
    }

    for (const ov of this.tileOverrides.values()) {
      if (ov.tile !== 'chest' || isDeededToVillagers(ov.tx, ov.ty, 6)) continue;
      if (knownStorageCoords.has(`${ov.tx},${ov.ty}`)) continue;
      const inferred = this.inferStorageCategoryFromLocation(ov.tx, ov.ty);
      const access = this.isDoorwayAccessibleForEntity(ov.tx, ov.ty);
      const id = `store_${ov.tx}_${ov.ty}`;
      if (!ss.storages.some((s) => s.id === id)) {
        ss.storages.push({
          id,
          name: inferred.name,
          category: inferred.category,
          tx: ov.tx,
          ty: ov.ty,
          maxCapacity: 60,
          items: [],
          accessible: access.ok,
          blockedReason: access.reason ?? null,
        });
      }
    }

    collectSettlementProblems(ss, this.colonists, this.worldSave.day);
  }

  public registerStorageBuilding(input: {
    id?: string;
    name: string;
    category: StorageBuildingCategory;
    tx: number;
    ty: number;
    maxCapacity: number;
    doorTx?: number;
    doorTy?: number;
  }): SettlementStorageBuilding {
    const ss = this.ensureSettlementState();
    const id = input.id ?? `store_${input.category}_${input.tx}_${input.ty}`;
    const existing = ss.storages.find((s) => s.id === id);
    if (existing) {
      existing.name = input.name;
      existing.category = input.category;
      existing.maxCapacity = Math.max(10, input.maxCapacity);
      existing.doorTx = input.doorTx;
      existing.doorTy = input.doorTy;
      this.syncSettlementInfrastructure();
      return existing;
    }
    const created: SettlementStorageBuilding = {
      id,
      name: input.name,
      category: input.category,
      tx: input.tx,
      ty: input.ty,
      doorTx: input.doorTx,
      doorTy: input.doorTy,
      maxCapacity: Math.max(10, input.maxCapacity),
      items: [],
      accessible: true,
      blockedReason: null,
    };
    ss.storages.push(created);
    this.syncSettlementInfrastructure();
    return created;
  }

  public designatePlayerHousehold(houseId: string): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    const target = ss.houses.find((h) => h.id === houseId);
    if (!target) return { ok: false, message: 'House not found.' };
    for (const h of ss.houses) {
      h.isPlayerHousehold = h.id === houseId;
    }
    ss.household.houseId = houseId;
    this.emitHud();
    return { ok: true, message: `${target.name} set as your personal household.` };
  }

  public assignSettlementWork(
    residentId: string,
    profession: SettlementProfession
  ): { ok: boolean; accepted: boolean; reason: string; loyaltyDelta: number } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    const col = this.colonists.find((c) => c.id === residentId);
    if (!col) {
      return { ok: false, accepted: false, reason: 'Resident is not part of the settlement yet.', loyaltyDelta: 0 };
    }
    const rel = this.worldSave.npcRelations?.[residentId];
    const result = discussAndAssignProfession(ss, col, profession, {
      day: this.worldSave.day,
      relationAffinity: rel?.affinity ?? 20,
    });
    if (result.accepted) {
      this.callbacks.onChronicle(col.name, `${SETTLEMENT_PROFESSION_LABELS[profession]} duty accepted.`, 'npc');
    } else {
      this.callbacks.onChronicle(col.name, `Refused ${SETTLEMENT_PROFESSION_LABELS[profession]} assignment: ${result.reason}`, 'npc');
    }
    this.emitHud();
    return result;
  }

  public assignResidentHousing(residentId: string, houseId: string): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    const col = this.colonists.find((c) => c.id === residentId);
    if (!col) return { ok: false, message: 'Resident not found.' };
    const res = assignResidentToHouse(ss, col, houseId, this.worldSave.day);
    if (res.ok) {
      this.callbacks.onChronicle(col.name, res.message, 'npc');
    }
    this.emitHud();
    return res;
  }

  public inviteResidentToExpedition(residentId: string, invited: boolean): { ok: boolean; message: string } {
    const col = this.colonists.find((c) => c.id === residentId);
    if (!col) return { ok: false, message: 'Resident not found.' };
    col.expeditionInvited = invited;
    col.stance = invited ? 'follow_hero' : 'patrol_hearth';
    col.activeTaskLabel = invited ? 'Joining your expedition' : 'Returning to settlement routine';
    this.emitHud();
    return {
      ok: true,
      message: invited
        ? `${col.name} agreed to accompany you on your expedition.`
        : `${col.name} will remain in the settlement and tend to daily life.`,
    };
  }

  public depositToSettlementStorage(storageId: string, itemId: string, count: number): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    if (this.getItemCount(itemId) < count) {
      return { ok: false, message: `You do not carry ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId}.` };
    }
    const invItem = this.character.inventory.find((i) => i.id === itemId);
    const dep = depositToStorage(ss, storageId, itemId, count, invItem?.freshness);
    if (dep.deposited <= 0) {
      return { ok: false, message: dep.reason ?? 'Storage cannot accept items.' };
    }
    this.consumeItem(itemId, dep.deposited);
    this.emitHud();
    return { ok: true, message: `Stored ${dep.deposited}x ${ITEM_CATALOG[itemId]?.name ?? itemId}.` };
  }

  public withdrawFromSettlementStorage(storageId: string, itemId: string, count: number): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    if (!canFitItemInPack(this.character, itemId)) {
      return { ok: false, message: 'Your pack is full.' };
    }
    const wd = withdrawFromStorage(ss, storageId, itemId, count);
    if (!wd.ok) return { ok: false, message: wd.reason ?? 'Could not withdraw item.' };
    this.addItem(itemId, wd.count);
    this.emitHud();
    return { ok: true, message: `Withdrew ${wd.count}x ${ITEM_CATALOG[itemId]?.name ?? itemId}.` };
  }

  public depositToHouseholdPantry(itemId: string, count: number): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    if (count <= 0 || this.getItemCount(itemId) < count) {
      return { ok: false, message: 'Insufficient items in pack.' };
    }
    const used = ss.household.pantryItems.reduce((s, it) => s + it.count, 0);
    if (used + count > ss.household.maxCapacity) {
      return { ok: false, message: `Household pantry is full (${used}/${ss.household.maxCapacity}).` };
    }
    const invItem = this.character.inventory.find((i) => i.id === itemId);
    this.consumeItem(itemId, count);
    addItemToChestList(ss.household.pantryItems, itemId, count, invItem?.freshness);
    this.emitHud();
    return { ok: true, message: `Placed ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} in household pantry.` };
  }

  public withdrawFromHouseholdPantry(itemId: string, count: number): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    if (!canFitItemInPack(this.character, itemId)) {
      return { ok: false, message: 'Your pack is full.' };
    }
    if (!removeItemFromChestList(ss.household.pantryItems, itemId, count)) {
      return { ok: false, message: 'Item not available in household pantry.' };
    }
    this.addItem(itemId, count);
    this.emitHud();
    return { ok: true, message: `Took ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} from household pantry.` };
  }

  public tradeWithSettlementMerchant(
    mode: 'buy' | 'sell',
    itemId: string,
    count: number,
    unitPriceCopper: number
  ): { ok: boolean; message: string } {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    if (mode === 'buy') {
      if (!canFitItemInPack(this.character, itemId)) {
        return { ok: false, message: 'Pack is full.' };
      }
      const res = tradeBuyFromSettlementStorage(ss, itemId, count, unitPriceCopper, this.character.gold);
      if (!res.ok) return { ok: false, message: res.message };
      this.character.gold -= res.costCopper;
      this.addItem(itemId, count);
      this.emitHud();
      return { ok: true, message: res.message };
    } else {
      if (this.getItemCount(itemId) < count) {
        return { ok: false, message: 'Insufficient items in pack.' };
      }
      const res = tradeSellToSettlementStorage(ss, itemId, count, unitPriceCopper);
      if (!res.ok) return { ok: false, message: res.message };
      this.consumeItem(itemId, count);
      this.character.gold += res.payoutCopper;
      this.emitHud();
      return { ok: true, message: res.message };
    }
  }

  public getResidentForNpc(npcId: string): Colonist | null {
    return this.colonists.find((c) => c.id === npcId) ?? null;
  }

  public getSettlementOverview() {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    return buildSettlementOverviewSnapshot(
      ss,
      this.colonists,
      this.worldSave.npcRelations ?? {},
      this.worldSave.day
    );
  }

  public fastForwardSettlementAway(secondsElapsed: number) {
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    const res = simulateSettlementAwaySeconds(
      ss,
      this.colonists,
      this.crops,
      secondsElapsed,
      this.worldSave.day,
      this.worldSave.weather,
      this.callbacks.onSyncCrop
    );
    const totalDays = (this.worldSave.timeOfDay + secondsElapsed / DAY_CYCLE_SECONDS);
    const crossedDays = Math.floor(totalDays);
    this.worldSave.timeOfDay = totalDays - crossedDays;
    this.worldSave.day += crossedDays;
    ss.lastSimulatedDay = this.worldSave.day;
    ss.lastSimulatedTimeOfDay = this.worldSave.timeOfDay;
    this.syncSettlementInfrastructure();
    this.emitHud();
    return res;
  }

  public cancelTimedAction(silent = false): boolean {
    if (!this.timedAction) return false;
    const prev = this.timedAction;
    this.timedAction = null;
    this.timedActionMeta = null;
    if (!silent) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, `Cancelled ${prev.kind}`, '#b8b3a8', 0.9);
    }
    this.emitHud();
    return true;
  }

  private finishTimedAction() {
    const action = this.timedAction;
    const meta = this.timedActionMeta;
    this.timedAction = null;
    this.timedActionMeta = null;
    if (!action || !meta) return;

    if (meta.kind === 'sleep') {
      const innTown = meta.innTown;
      const coinCost = meta.coinCost ?? 0;
      if (innTown && coinCost > 0) {
        if (this.character.gold < coinCost) return;
        this.character.gold -= coinCost;
        const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
        if (econMap[innTown.name]) {
          econMap[innTown.name].treasuryGold += coinCost;
        }
      }
      this.lastPhase = 'Day';
      this.advanceToNextDawn(meta.sleepQuality ?? 1.0, 0.09);
      this.syncMusicContext();
      sfx.catchFish();
      this.spawnParticles(this.player.x, this.player.y, '#f7d66d', 12, 55);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 24,
        innTown ? `Rested at ${innTown.name.split(' ')[0]} Inn` : 'Slept Until Dawn',
        '#63e6be',
        1.15
      );
      this.emitHud();
      return;
    }

    if (meta.kind === 'intimacy') {
      const spouse = this.npcs.find((n) => n.id === meta.spouseNpcId && !n.dead);
      this.worldSave.timeOfDay = (this.worldSave.timeOfDay + 0.08) % 1;
      if (spouse && !this.worldSave.pregnancy) {
        this.worldSave.pregnancy = {
          spouseNpcId: spouse.id,
          spouseNpcName: spouse.name,
          conceivedDay: this.worldSave.day,
          dueDay: this.worldSave.day + PREGNANCY_DAYS,
          trimester: 1,
          cravingsFulfilled: 0,
        };
        sfx.levelUp();
        this.spawnParticles(this.player.x, this.player.y - 10, '#ff7b9c', 18, 70);
        this.spawnFloatingText(this.player.x, this.player.y - 28, 'Expecting a Child!', '#f7b2d9', 1.25);
        this.callbacks.onChronicle(
          spouse.name,
          `${spouse.name} is now with child! Trimester 1 has begun — little one expected on Day ${this.worldSave.day + PREGNANCY_DAYS}.`,
          'npc'
        );
      }
      this.emitHud();
      return;
    }

    const itemId = meta.itemId;
    if (!itemId) return;
    const item = this.character.inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return;

    if (isLanguageStudyItem(itemId) && item.category === 'consumable') {
      this.studyLanguageItem(itemId);
      return;
    }

    const unlockIds = item.unlocksRecipeIds ?? ITEM_CATALOG[item.id]?.unlocksRecipeIds;
    if (unlockIds && unlockIds.length > 0 && item.category === 'consumable') {
      if (this.isAnimalPlayer()) {
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Animals cannot study smithing/craft codices', '#e8a86b', 0.95);
        return;
      }
      if (!this.character.discoveredRecipes) {
        this.character.discoveredRecipes = getDiscoveredStarterRecipes();
      }
      const newIds = unlockIds.filter((rid) => !this.character.discoveredRecipes!.includes(rid));
      if (newIds.length === 0) return;
      if (!this.consumeItem(itemId, 1)) return;
      this.character.discoveredRecipes = [...this.character.discoveredRecipes, ...newIds];
      sfx.levelUp();
      this.spawnFloatingText(this.player.x, this.player.y - 22, `Studied ${item.name} (+${newIds.length} Recipes!)`, '#f7d66d', 1.15);
      this.callbacks.onChronicle('Codex Studied', `Read ${item.name} and unlocked ${newIds.length} medieval recipes.`, 'system');
      this.callbacks.onSaveProgress?.();
      this.emitHud();
      return;
    }

    const dietEval = evaluateFoodForRace(this.character.race, itemId);
    if (!dietEval.allowed) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 20,
        dietEval.refuseReason ?? `${item.name} disagrees with your nature`,
        '#e8a86b',
        1.0
      );
      return;
    }

    const freshness = item.freshness ?? 100;
    const eff = this.getEffectiveStats();
    if (!this.consumeItem(itemId, 1)) return;

    const freshMult = item.perishDays ? (freshness < 35 ? 0.55 : freshness < 65 ? 0.8 : 1.0) : 1.0;
    const qualMult = getQualityStatMultiplier(item.quality);
    const totalMult = freshMult * qualMult;
    if (dietEval.hpDelta !== 0) {
      const gain = dietEval.hpDelta > 0 ? Math.max(1, Math.round(dietEval.hpDelta * totalMult)) : dietEval.hpDelta;
      this.player.hp = Math.max(1, Math.min(eff.maxHp, this.player.hp + gain));
    }
    if (dietEval.foodDelta > 0) {
      this.player.hunger = Math.min(100, this.player.hunger + Math.max(1, Math.round(dietEval.foodDelta * totalMult)));
    }
    if (dietEval.staminaDelta > 0) {
      this.player.stamina = Math.min(
        this.character.stats.maxStamina,
        this.player.stamina + Math.max(1, Math.round(dietEval.staminaDelta * qualMult))
      );
    }
    if (dietEval.manaDelta > 0 && !this.isAnimalPlayer()) {
      this.player.mana = Math.min(
        this.character.stats.maxMana,
        this.player.mana + Math.round(dietEval.manaDelta * qualMult)
      );
    }
    if (dietEval.warmthDelta !== 0) {
      this.player.warmth = Math.max(0, Math.min(100, this.player.warmth + Math.round(dietEval.warmthDelta * qualMult)));
    }
    if (itemId === 'warmth_balm') {
      this.player.wetness = Math.max(0, this.player.wetness - 65);
    }
    let weaponRepairNote = '';
    if (itemId === 'blade_whetstone' || itemId === 'ember_blade_oil') {
      const repairAmt = itemId === 'blade_whetstone' ? 25 : 15;
      const equippedWep = this.character.weapons.find((w) => w.id === this.character.equippedWeaponId);
      if (equippedWep && typeof equippedWep.maxDurability === 'number' && equippedWep.maxDurability > 0) {
        const curDur = equippedWep.durability ?? equippedWep.maxDurability;
        equippedWep.durability = Math.min(equippedWep.maxDurability, curDur + repairAmt);
        weaponRepairNote = ` (+${repairAmt} Dur)`;
      }
    }
    if (dietEval.bonusBoneScrap) {
      if (canFitItemInPack(this.character, 'bone_shard')) {
        this.addItem('bone_shard', 1);
      } else {
        this.spawnDrop(this.player.x, this.player.y, 'bone_shard', 1);
      }
    }
    const staleNote = item.perishDays && freshness < 40 ? ' (Stale)' : '';
    const qualNote = item.quality && item.quality !== 'common' ? ` [${item.quality.charAt(0).toUpperCase() + item.quality.slice(1)}]` : '';
    if (dietEval.hpDelta < 0) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 18,
        `${item.name}: ${dietEval.hpDelta} HP`,
        '#e05545'
      );
      sfx.hit(false);
    } else {
      if (TAVERN_BUFF_ITEMS.has(itemId)) {
        grantSurvivalBuff(this.survivalBuffs, 'tavern_revelry');
      }
      const tacticalBuffs = TACTICAL_BUFF_ITEM_EFFECTS[itemId];
      if (tacticalBuffs) {
        for (const buffId of tacticalBuffs) {
          grantSurvivalBuff(this.survivalBuffs, buffId);
        }
      }
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 18,
        dietEval.flavorNote ?? `Finished ${item.name}${qualNote}${staleNote}${weaponRepairNote}`,
        '#63e6be'
      );
      sfx.catchFish();
    }
    this.callbacks.onSaveProgress?.();
    this.emitHud();
  }

  public useConsumableItem(itemId: string): boolean {
    if (isBoatInventoryItemId(itemId)) {
      return this.deployBoatItem(itemId);
    }
    if (this.timedAction) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Finish current action first', '#f7d66d', 0.9);
      return false;
    }
    const item = this.character.inventory.find((i) => i.id === itemId);
    if (!item || item.count <= 0) return false;

    const unlockIds = item.unlocksRecipeIds ?? ITEM_CATALOG[item.id]?.unlocksRecipeIds;
    const isCodex = item.category === 'consumable' && Boolean(unlockIds && unlockIds.length > 0);
    const studyBookMeta = item.category === 'consumable' ? getLanguageStudyItemMeta(itemId) : null;
    const isPrimer = Boolean(studyBookMeta);

    if (studyBookMeta) {
      const curFluency = this.getPlayerLanguageFluency(studyBookMeta.languageId);
      const curCharges = this.character.languageStudyCharges?.[studyBookMeta.languageId] ?? 0;
      const lm = LANGUAGE_META[studyBookMeta.languageId];
      if (curFluency >= 100) {
        this.spawnFloatingText(this.player.x, this.player.y - 18, `Already Fluent in ${lm.shortName}!`, '#87d699', 0.95);
        return false;
      }
      if (curFluency >= studyBookMeta.maxFluency && curCharges >= 3) {
        const nextTier =
          studyBookMeta.tier === 'phrasebook'
            ? `an Illustrated Primer (${lm.primerName})`
            : `a Master ${lm.shortName} Tome`;
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 18,
          `Outgrew ${studyBookMeta.tierLabel} (cap ${studyBookMeta.maxFluency}%) — seek ${nextTier}!`,
          '#f0cf7b',
          0.95
        );
        return false;
      }
    }

    if (isCodex) {
      if (this.isAnimalPlayer()) {
        this.spawnFloatingText(this.player.x, this.player.y - 18, 'Wild animals cannot study craft codices', '#e8a86b', 0.95);
        return false;
      }
      if (!this.character.discoveredRecipes) {
        this.character.discoveredRecipes = getDiscoveredStarterRecipes();
      }
      const newIds = unlockIds!.filter((rid) => !this.character.discoveredRecipes!.includes(rid));
      if (newIds.length === 0) {
        this.spawnFloatingText(this.player.x, this.player.y - 18, 'Already Mastered These Recipes', '#b8b3a8', 0.95);
        return false;
      }
    }

    let dietEval: ReturnType<typeof evaluateFoodForRace> | null = null;
    if (!isCodex && !isPrimer) {
      dietEval = evaluateFoodForRace(this.character.race, itemId);
      if (!dietEval.allowed) {
        if (dietEval.refuseReason) {
          this.spawnFloatingText(this.player.x, this.player.y - 20, dietEval.refuseReason, '#f29d38', 1.0);
        }
        return false;
      }
    }

    const meta = getConsumableTimingMeta(itemId, item.name, {
      isRecipeBook: isCodex || isPrimer,
      restoreMana: dietEval?.manaDelta ?? item.restoreMana,
      healHp: dietEval?.hpDelta ?? item.healHp,
      restoreFood: dietEval?.foodDelta ?? item.restoreFood,
      restoreWarmth: dietEval?.warmthDelta ?? item.restoreWarmth,
    });

    this.timedAction = {
      kind: meta.kind,
      label: meta.label,
      elapsed: 0,
      duration: meta.durationSec,
      itemId,
      accentColor: meta.accentColor,
    };
    this.timedActionMeta = {
      kind: meta.kind,
      itemId,
      particleTimer: 0,
    };
    this.emitHud();
    return true;
  }

  public quickUseProvision(): boolean {
    if (this.paused || this.isDead) return false;
    const eff = this.getEffectiveStats();
    const candidates = this.character.inventory
      .filter(
        (i) =>
          i.count > 0 &&
          i.id !== 'spoiled_food' &&
          !TACTICAL_BUFF_ITEM_EFFECTS[i.id] &&
          !(i.unlocksRecipeIds && i.unlocksRecipeIds.length > 0) &&
          !(ITEM_CATALOG[i.id]?.unlocksRecipeIds && ITEM_CATALOG[i.id].unlocksRecipeIds!.length > 0)
      )
      .map((item) => ({ item, evalRes: evaluateFoodForRace(this.character.race, item.id) }))
      .filter((entry) => entry.evalRes.allowed);

    if (candidates.length === 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 20, 'No suitable remedies or rations in pack', '#bfa989', 0.9);
      return false;
    }

    let chosen = null as (typeof candidates)[number]['item'] | null;
    if (this.player.hp < eff.maxHp * 0.78) {
      const healers = candidates
        .filter((e) => e.evalRes.hpDelta > 0)
        .sort((a, b) => b.evalRes.hpDelta - a.evalRes.hpDelta);
      chosen = healers[0]?.item ?? null;
    }
    if (!chosen && !this.isAnimalPlayer() && this.player.mana < this.character.stats.maxMana * 0.45) {
      const manaVials = candidates
        .filter((e) => e.evalRes.manaDelta > 0)
        .sort((a, b) => b.evalRes.manaDelta - a.evalRes.manaDelta);
      chosen = manaVials[0]?.item ?? null;
    }
    if (!chosen && this.player.hunger < 78) {
      const foods = candidates
        .filter((e) => e.evalRes.foodDelta > 0)
        .sort((a, b) => b.evalRes.foodDelta - a.evalRes.foodDelta);
      chosen = foods[0]?.item ?? null;
    }
    if (!chosen && this.player.warmth < 45) {
      const warmers = candidates
        .filter((e) => e.evalRes.warmthDelta > 0)
        .sort((a, b) => b.evalRes.warmthDelta - a.evalRes.warmthDelta);
      chosen = warmers[0]?.item ?? null;
    }
    if (!chosen && this.player.hp < eff.maxHp - 3) {
      const healers = candidates
        .filter((e) => e.evalRes.hpDelta > 0)
        .sort((a, b) => b.evalRes.hpDelta - a.evalRes.hpDelta);
      chosen = healers[0]?.item ?? null;
    }
    if (!chosen && this.player.hunger < 92) {
      const foods = candidates
        .filter((e) => e.evalRes.foodDelta > 0)
        .sort((a, b) => b.evalRes.foodDelta - a.evalRes.foodDelta);
      chosen = foods[0]?.item ?? null;
    }
    if (!chosen) {
      this.spawnFloatingText(this.player.x, this.player.y - 20, 'Vitals healthy — no remedy used', '#bfa989', 0.9);
      return false;
    }
    return this.useConsumableItem(chosen.id);
  }

  private decayInventoryFreshness(elapsedDays: number) {
    if (elapsedDays <= 0) return;
    const env = this.getEnvironmentSurvivalInfo();
    // Chilly ambient weather gently slows food spoilage
    const spoilRateMult = env.ambientTemp <= 3 ? 0.65 : env.ambientTemp >= 20 ? 1.15 : 1.0;
    const spoiledAdded: { name: string; count: number }[] = [];
    let changed = false;
    const nextInventory = this.character.inventory.reduce<InventoryItem[]>((acc, item) => {
      const perishDays = item.perishDays ?? ITEM_CATALOG[item.id]?.perishDays;
      if (!perishDays || perishDays <= 0) {
        acc.push(item);
        return acc;
      }
      const prev = item.freshness ?? 100;
      const next = prev - (elapsedDays / perishDays) * 100 * spoilRateMult;
      if (next <= 0) {
        spoiledAdded.push({ name: item.name, count: item.count });
        changed = true;
        return acc;
      }
      const rounded = Math.max(1, Math.round(next * 10) / 10);
      if (rounded !== item.freshness || item.perishDays !== perishDays) {
        changed = true;
        acc.push({ ...item, perishDays, freshness: rounded });
      } else {
        acc.push(item);
      }
      return acc;
    }, []);

    if (spoiledAdded.length > 0) {
      const totalSpoiled = spoiledAdded.reduce((acc, s) => acc + s.count, 0);
      const existingIdx = nextInventory.findIndex((i) => i.id === 'spoiled_food');
      if (existingIdx >= 0) {
        const cur = nextInventory[existingIdx];
        nextInventory[existingIdx] = { ...cur, count: cur.count + totalSpoiled };
      } else if (ITEM_CATALOG.spoiled_food) {
        nextInventory.push({ ...ITEM_CATALOG.spoiled_food, count: totalSpoiled });
      }
      const names = spoiledAdded.map((s) => `${s.count}x ${s.name}`).join(', ');
      this.callbacks.onChronicle('Provisions Spoiled', `${names} spoiled into Scraps (compost into Wheat Seeds).`, 'system');
    }

    if (changed) {
      this.character.inventory = nextInventory;
      this.characterRevision += 1;
      if (spoiledAdded.length > 0) {
        this.emitHud();
      }
    }
  }

  public getEffectiveStats() {
    const s = this.character.stats;
    const armors = getEquippedArmorList(this.character);
    const armorDef = armors.reduce((acc, a) => acc + (a.defense ?? 0), 0);
    const armorHp = armors.reduce((acc, a) => acc + (a.hpBonus ?? 0), 0);
    const armorArcana = armors.reduce((acc, a) => acc + (a.arcanaBonus ?? 0), 0);
    const armorStealth = armors.reduce((acc, a) => acc + (a.stealthBonus ?? 0), 0);
    const armorSpeed = armors.reduce((acc, a) => acc + (a.speedBonus ?? 0), 0);
    const armorCarry = armors.reduce((acc, a) => acc + (a.carryBonus ?? 0), 0);
    const armorMight = armors.reduce((acc, a) => acc + (a.mightBonus ?? 0), 0);
    const armorAgility = armors.reduce((acc, a) => acc + (a.agilityBonus ?? 0), 0);
    const armorWarmth = armors.reduce((acc, a) => acc + (a.warmthBonus ?? 0), 0);
    const mount = MOUNTS[this.character.activeMount] ?? MOUNTS.none;
    const slot = this.getActiveHotbarSlot();
    const activeWep =
      slot && slot.kind === 'weapon'
        ? this.character.weapons.find((w) => w.id === slot.refId)
        : this.character.weapons.find((w) => w.id === this.character.equippedWeaponId);
    const staffArcana = activeWep?.kind === 'staff' ? 2 : 0;
    const twoHanded = isTwoHandedWeapon(activeWep);
    const activeShield = !twoHanded
      ? this.character.shields.find((sh) => sh.id === this.character.equippedShieldId)
      : undefined;
    const offhandWep =
      !twoHanded && !activeShield && canDualWieldWeapon(activeWep) && this.character.equippedOffhandWeaponId
        ? this.character.weapons.find((w) => w.id === this.character.equippedOffhandWeaponId)
        : undefined;
    const dualWielding = Boolean(offhandWep && canDualWieldWeapon(offhandWep));

    const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
    const raceDef = RACES[this.character.race] ?? RACES.human;
    const isAnimal = isAnimalRace(this.character.race);
    const endingBonus = this.worldSave.threefoldEnding ? 3 : 0;
    const howlBonus = isAnimal && this.animalBuffTimers.howl > 0 ? 4 : 0;
    const braceBonus = isAnimal && this.animalBuffTimers.brace > 0 ? 7 : 0;
    const camoBonus = isAnimal && this.animalBuffTimers.camo > 0 ? 9 : 0;
    const gustBonus = isAnimal && this.animalBuffTimers.gust > 0 ? 32 : 0;
    const buffBonuses = aggregateSurvivalBuffBonuses(this.survivalBuffs);
    const talent = isAnimal ? null : aggregateClassTalentBonuses(this.character, this.classBuffTimers);
    const rawMaxHp =
      s.maxHp +
      armorHp +
      (this.worldSave.threefoldEnding ? 25 : 0) +
      buffBonuses.maxHpBonus +
      (talent?.maxHpFlat ?? 0);
    const rawMaxMana = isAnimal ? 0 : s.maxMana + (talent?.maxManaFlat ?? 0);
    const baseSpeedAdd =
      armorSpeed +
      (raceDef.speedBonus ?? 0) +
      (this.animalBuffTimers.howl > 0 ? 18 : 0) +
      gustBonus +
      buffBonuses.speedBonus;
    const talentSpeedAdd = talent ? Math.round(138 * talent.moveSpeedPct) : 0;

    return {
      maxHp: Math.round(rawMaxHp * oath.maxHpMult),
      maxMana: rawMaxMana,
      defense:
        s.defense +
        armorDef +
        (activeShield?.armorBonus ?? 0) +
        mount.armorBonus +
        oath.defenseFlat +
        braceBonus +
        endingBonus +
        buffBonuses.defenseBonus +
        (talent?.defenseFlat ?? 0),
      arcana: isAnimal
        ? 0
        : s.arcana +
          armorArcana +
          staffArcana +
          endingBonus +
          buffBonuses.arcanaBonus +
          (talent?.arcanaFlat ?? 0),
      stealth:
        s.stealth +
        armorStealth +
        mount.stealthBonus +
        camoBonus +
        endingBonus +
        (talent?.stealthFlat ?? 0),
      mountSpeed: isAnimal ? 0 : mount.speedBonus,
      speedBonus: baseSpeedAdd + talentSpeedAdd,
      carryBonus: armorCarry + (talent?.carryWeightFlat ?? 0),
      might:
        s.might +
        armorMight +
        howlBonus +
        endingBonus +
        buffBonuses.mightBonus +
        (talent?.mightFlat ?? 0),
      agility:
        s.agility +
        armorAgility +
        howlBonus +
        (this.animalBuffTimers.gust > 0 ? 3 : 0) +
        endingBonus +
        buffBonuses.agilityBonus +
        (talent?.agilityFlat ?? 0),
      warmthBonus:
        armorWarmth +
        (raceDef.coldResistBonus ?? 0) +
        (braceBonus > 0 ? 14 : 0) +
        buffBonuses.coldResistBonus +
        (talent?.warmthFlat ?? 0),
      twoHanded,
      dualWielding,
    };
  }

  public getClassTalentBonuses(): ClassTalentBonuses {
    if (this.isAnimalPlayer()) {
      return aggregateClassTalentBonuses({ specializedClass: null, classTalents: {} });
    }
    return aggregateClassTalentBonuses(this.character, this.classBuffTimers);
  }

  public getEncumbranceState() {
    const eff = this.getEffectiveStats();
    const weight = getTotalCarriedWeight(this.character);
    const capacity = getCarryCapacity(eff.might, this.character.equippedBackpackId, eff.carryBonus);
    return {
      weight,
      capacity,
      overEncumbered: weight > capacity,
    };
  }

  public dropPackEntry(kind: 'weapon' | 'shield' | 'armor' | 'item', id: string): boolean {
    const dx = this.player.facing * 26;
    const dy = 8;
    if (kind === 'item') {
      const idx = this.character.inventory.findIndex((i) => i.id === id);
      if (idx < 0) return false;
      const item = this.character.inventory[idx];
      this.character.inventory = this.character.inventory.filter((_, i) => i !== idx);
      if (this.character.backpackGrid) {
        const nextGrid = { ...this.character.backpackGrid };
        delete nextGrid[`item:${id}`];
        this.character.backpackGrid = nextGrid;
      }
      this.spawnDrop(this.player.x + dx, this.player.y + dy, id, item.count);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Dropped ${item.name}`, '#b8b3a8', 0.9);
      this.characterRevision += 1;
      this.emitHud();
      return true;
    }
    if (kind === 'weapon') {
      if (isWeaponEquipped(this.character, id)) return false;
      const w = this.character.weapons.find((x) => x.id === id);
      if (!w) return false;
      this.character.weapons = this.character.weapons.filter((x) => x.id !== id);
      if (this.character.backpackGrid) {
        const nextGrid = { ...this.character.backpackGrid };
        delete nextGrid[`weapon:${id}`];
        this.character.backpackGrid = nextGrid;
      }
      this.character.hotbar = this.character.hotbar.map((s) =>
        s && s.kind === 'weapon' && s.refId === id ? null : s
      );
      const scrapId = w.material === 'wood' ? 'wood' : 'iron_ingot';
      this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${w.name}`, '#b8b3a8', 0.9);
      this.characterRevision += 1;
      this.emitHud();
      return true;
    }
    if (kind === 'shield') {
      if (id === this.character.equippedShieldId) return false;
      const s = this.character.shields.find((x) => x.id === id);
      if (!s) return false;
      this.character.shields = this.character.shields.filter((x) => x.id !== id);
      if (this.character.backpackGrid) {
        const nextGrid = { ...this.character.backpackGrid };
        delete nextGrid[`shield:${id}`];
        this.character.backpackGrid = nextGrid;
      }
      this.character.hotbar = this.character.hotbar.map((slot) =>
        slot && slot.kind === 'shield' && slot.refId === id ? null : slot
      );
      const scrapId = s.material === 'wood' ? 'wood' : 'iron_ingot';
      this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${s.name}`, '#b8b3a8', 0.9);
      this.characterRevision += 1;
      this.emitHud();
      return true;
    }
    if (isArmorEquipped(this.character, id)) {
      return false;
    }
    const a = this.character.armors.find((x) => x.id === id);
    if (!a) return false;
    this.character.armors = this.character.armors.filter((x) => x.id !== id);
    if (this.character.backpackGrid) {
      const nextGrid = { ...this.character.backpackGrid };
      delete nextGrid[`armor:${id}`];
      this.character.backpackGrid = nextGrid;
    }
    const scrapId = a.material === 'wood' ? 'wood' : 'iron_ingot';
    this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
    this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${a.name}`, '#b8b3a8', 0.9);
    this.characterRevision += 1;
    this.emitHud();
    return true;
  }

  public salvageGear(
    kind: 'weapon' | 'shield' | 'armor',
    id: string
  ): { ok: boolean; message: string } {
    if (kind === 'weapon') {
      if (isWeaponEquipped(this.character, id)) {
        return { ok: false, message: 'Unequip the weapon before salvaging it.' };
      }
      const w = this.character.weapons.find((x) => x.id === id);
      if (!w) return { ok: false, message: 'Weapon not found in pack.' };
      if (w.isUnique) return { ok: false, message: 'Unique relics cannot be salvaged.' };
      const yields = computeGearSalvageYield({ kind: 'weapon', weapon: w });
      this.character.weapons = this.character.weapons.filter((x) => x.id !== id);
      if (this.character.backpackGrid) {
        const nextGrid = { ...this.character.backpackGrid };
        delete nextGrid[`weapon:${id}`];
        this.character.backpackGrid = nextGrid;
      }
      this.character.hotbar = this.character.hotbar.map((s) =>
        s && s.kind === 'weapon' && s.refId === id ? null : s
      );
      for (const y of yields) this.addItem(y.id, y.count);
      this.addXp(15);
      sfx.chopOrMine(true);
      this.characterRevision += 1;
      this.emitHud();
      const summary = yields.map((y) => `${ITEM_CATALOG[y.id]?.name ?? y.id} x${y.count}`).join(', ');
      return { ok: true, message: `Salvaged ${w.name} -> ${summary}.` };
    }

    if (kind === 'shield') {
      if (id === this.character.equippedShieldId) {
        return { ok: false, message: 'Unequip the shield before salvaging it.' };
      }
      const s = this.character.shields.find((x) => x.id === id);
      if (!s) return { ok: false, message: 'Shield not found in pack.' };
      if (s.isUnique) return { ok: false, message: 'Unique relics cannot be salvaged.' };
      const yields = computeGearSalvageYield({ kind: 'shield', shield: s });
      this.character.shields = this.character.shields.filter((x) => x.id !== id);
      if (this.character.backpackGrid) {
        const nextGrid = { ...this.character.backpackGrid };
        delete nextGrid[`shield:${id}`];
        this.character.backpackGrid = nextGrid;
      }
      this.character.hotbar = this.character.hotbar.map((slot) =>
        slot && slot.kind === 'shield' && slot.refId === id ? null : slot
      );
      for (const y of yields) this.addItem(y.id, y.count);
      this.addXp(15);
      sfx.chopOrMine(true);
      this.characterRevision += 1;
      this.emitHud();
      const summary = yields.map((y) => `${ITEM_CATALOG[y.id]?.name ?? y.id} x${y.count}`).join(', ');
      return { ok: true, message: `Salvaged ${s.name} -> ${summary}.` };
    }

    if (isArmorEquipped(this.character, id)) {
      return { ok: false, message: 'Unequip the armor piece before salvaging it.' };
    }
    const a = this.character.armors.find((x) => x.id === id);
    if (!a) return { ok: false, message: 'Armor piece not found in pack.' };
    if (a.isUnique) return { ok: false, message: 'Unique relics cannot be salvaged.' };
    const yields = computeGearSalvageYield({ kind: 'armor', armor: a });
    this.character.armors = this.character.armors.filter((x) => x.id !== id);
    if (this.character.backpackGrid) {
      const nextGrid = { ...this.character.backpackGrid };
      delete nextGrid[`armor:${id}`];
      this.character.backpackGrid = nextGrid;
    }
    for (const y of yields) this.addItem(y.id, y.count);
    if (a.armorClass === 'cloth') {
      this.grantProfessionXp('tailoring', 10);
    }
    this.addXp(15);
    sfx.chopOrMine(true);
    this.characterRevision += 1;
    this.emitHud();
    const summary = yields.map((y) => `${ITEM_CATALOG[y.id]?.name ?? y.id} x${y.count}`).join(', ');
    return { ok: true, message: `Salvaged ${a.name} -> ${summary}.` };
  }

  public getMinimapSnapshot(tileRadius = 24): MinimapSnapshot {
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const gridSize = tileRadius * 2 + 1;
    const colors: string[] = new Array(gridSize * gridSize);
    const markers: MinimapMarker[] = [];

    for (let dy = -tileRadius; dy <= tileRadius; dy++) {
      for (let dx = -tileRadius; dx <= tileRadius; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const tile = this.getTile(tx, ty);
        const biome = this.getBiome(tx, ty);
        let elev = 0;
        let isSouthCliff = false;
        let isRamp = false;
        if (this.currentZone.kind === 'overworld') {
          elev = this.worldStore.getElevation(tx, ty);
          if (elev > 0) {
            const southElev = this.worldStore.getElevation(tx, ty + 1);
            if (southElev < elev) {
              const hasSouthStair = this.worldStore.hasCliffStair(tx, ty, 'S');
              isRamp = this.showHillStairIndicators && hasSouthStair;
              isSouthCliff = !hasSouthStair;
            } else if (
              this.showHillStairIndicators &&
              (this.worldStore.hasCliffStair(tx, ty, 'N') ||
                this.worldStore.hasCliffStair(tx, ty, 'W') ||
                this.worldStore.hasCliffStair(tx, ty, 'E'))
            ) {
              isRamp = true;
            }
          }
        }
        colors[(dy + tileRadius) * gridSize + (dx + tileRadius)] = getMinimapTileColor(
          tile,
          biome,
          this.currentZone.kind,
          elev,
          isSouthCliff,
          isRamp
        );
        if (tile === 'dungeon_entrance') {
          markers.push({ tx, ty, kind: 'crypt', label: 'Crypt' });
        } else if (tile === 'region_gate') {
          const gate = this.worldStore.gates.find((g) => g.tx === tx && g.ty === ty);
          markers.push({ tx, ty, kind: 'gate', label: gate?.label?.split(' (')[0] ?? 'Region Gate' });
        } else if (tile === 'stairs_up' || tile === 'stairs_down') {
          markers.push({ tx, ty, kind: 'stair' });
        } else if (tile === 'chest' || tile === 'dungeon_chest') {
          markers.push({ tx, ty, kind: 'chest' });
        } else if (tile === 'hearth') {
          markers.push({ tx, ty, kind: 'hearth', label: 'Hearth' });
        }
      }
    }

    const inRange = (mx: number, my: number) =>
      Math.abs(mx - ptx) <= tileRadius && Math.abs(my - pty) <= tileRadius;

    if (this.currentZone.kind === 'overworld') {
      for (const town of this.towns) {
        if (inRange(town.tx, town.ty)) {
          markers.push({ tx: town.tx, ty: town.ty, kind: 'town', label: town.name });
        }
      }
      for (const warren of this.worldStore.monsterSettlements) {
        if (inRange(warren.tx, warren.ty)) {
          markers.push({ tx: warren.tx, ty: warren.ty, kind: 'monster_town', label: warren.name });
        }
      }
      const ev = this.worldSave.activeWorldEvent;
      if (ev && ev.regionId === this.activeRegionId && inRange(ev.centerTx, ev.centerTy)) {
        markers.push({ tx: ev.centerTx, ty: ev.centerTy, kind: 'event', label: ev.title });
      }
      for (const gate of this.worldStore.gates) {
        if (inRange(gate.tx, gate.ty)) {
          markers.push({ tx: gate.tx, ty: gate.ty, kind: 'gate', label: gate.label.split(' (')[0] });
        }
      }
      for (const sh of this.strongholds) {
        if (inRange(sh.tx, sh.ty)) {
          markers.push({
            tx: sh.tx,
            ty: sh.ty,
            kind: 'stronghold',
            label: sh.factionName ? `${sh.name} (${sh.factionName})` : sh.name,
            accentColor: sh.crest?.primaryColor ?? this.worldSave.playerFaction?.crest.primaryColor,
          });
        }
      }
      for (const boat of this.boats) {
        const btx = Math.floor(boat.x / TILE_SIZE);
        const bty = Math.floor(boat.y / TILE_SIZE);
        if (inRange(btx, bty)) {
          markers.push({
            tx: btx,
            ty: bty,
            kind: 'boat',
            label: boat.name,
            accentColor: boat.hullColor,
          });
        }
      }
      for (const col of this.colonists) {
        const ctx = Math.floor(col.x / TILE_SIZE);
        const cty = Math.floor(col.y / TILE_SIZE);
        if (inRange(ctx, cty)) {
          markers.push({ tx: ctx, ty: cty, kind: 'colonist', label: col.name });
        }
      }
      for (const car of this.worldSave.caravans ?? []) {
        const ctx = Math.floor(car.x / TILE_SIZE);
        const cty = Math.floor(car.y / TILE_SIZE);
        if (inRange(ctx, cty)) {
          markers.push({ tx: ctx, ty: cty, kind: 'caravan', label: car.homeTownName });
        }
      }
    }

    for (const npc of this.npcs) {
      if (this.currentZone.kind === 'overworld') {
        if (npc.insideZoneId) continue;
      } else if (this.currentZone.kind === 'interior') {
        if (npc.insideZoneId !== this.currentZone.id || (npc.insideFloor ?? 1) !== this.currentZone.floor) {
          continue;
        }
      } else {
        continue;
      }
      const ntx = Math.floor(npc.x / TILE_SIZE);
      const nty = Math.floor(npc.y / TILE_SIZE);
      if (inRange(ntx, nty)) {
        markers.push({ tx: ntx, ty: nty, kind: 'npc', label: npc.name });
      }
    }

    for (const en of this.enemies) {
      const etx = Math.floor(en.x / TILE_SIZE);
      const ety = Math.floor(en.y / TILE_SIZE);
      if (inRange(etx, ety)) {
        markers.push({ tx: etx, ty: ety, kind: 'enemy' });
      }
    }

    const activeEv = this.worldSave.activeWorldEvent;
    const bearings =
      this.currentZone.kind === 'overworld'
        ? computeOffMapBearings(
            ptx,
            pty,
            tileRadius,
            [
              ...(activeEv && activeEv.regionId === this.activeRegionId && activeEv.isCombat
                ? [{ label: 'Event', kind: 'event' as const, tx: activeEv.centerTx, ty: activeEv.centerTy }]
                : []),
              ...(this.activeRegionId === 'heartlands'
                ? [{ label: 'Hearth', kind: 'hearth' as const, tx: HEARTH_TX, ty: HEARTH_TY }]
                : []),
              ...this.worldStore.monsterSettlements.map((w) => ({
                label: w.name.split(' ')[0],
                kind: 'monster_town' as const,
                tx: w.tx,
                ty: w.ty,
              })),
              ...this.towns.map((t) => ({
                label: t.name.split(' ')[0],
                kind: 'town' as const,
                tx: t.tx,
                ty: t.ty,
              })),
              ...this.strongholds.map((s) => ({
                label: s.name.split(' ')[0],
                kind: 'stronghold' as const,
                tx: s.tx,
                ty: s.ty,
              })),
            ],
            5
          )
        : [];

    const nearTown =
      this.currentZone.kind === 'overworld'
        ? this.towns.find((t) => Math.hypot(t.tx - ptx, t.ty - pty) <= 12)
        : undefined;
    const nearWarren =
      this.currentZone.kind === 'overworld'
        ? this.worldStore.monsterSettlements.find((w) => Math.hypot(w.tx - ptx, w.ty - pty) <= 11)
        : undefined;
    const zoneName =
      this.currentZone.kind === 'overworld'
        ? nearWarren
          ? nearWarren.name
          : nearTown
            ? nearTown.name
            : getBiomeLabel(this.getBiome(ptx, pty))
        : this.currentZone.name;

    const claimZones: MinimapClaimZone[] =
      this.currentZone.kind === 'overworld'
        ? this.strongholds
            .filter((sh) => sh.claimBounds)
            .map((sh) => ({
              minTx: sh.claimBounds!.minTx,
              minTy: sh.claimBounds!.minTy,
              maxTx: sh.claimBounds!.maxTx,
              maxTy: sh.claimBounds!.maxTy,
              primaryColor:
                sh.crest?.primaryColor ?? this.worldSave.playerFaction?.crest.primaryColor ?? '#c84b36',
              secondaryColor:
                sh.crest?.secondaryColor ?? this.worldSave.playerFaction?.crest.secondaryColor ?? '#f0cf7b',
              label: sh.factionName ?? sh.name,
            }))
        : [];

    return {
      zoneKind: this.currentZone.kind,
      zoneName,
      centerTx: ptx,
      centerTy: pty,
      radius: tileRadius,
      gridSize,
      colors,
      markers,
      bearings,
      claimZones,
      playerFacingAngle: this.player.aimAngle,
    };
  }

  public getStealthVisionMult(): number {
    if (!this.player.stealthing) return 1;
    const eff = this.getEffectiveStats();
    return Math.max(0.44, 0.78 - eff.stealth * 0.014);
  }

  public getNearestMount(maxDist = 68, ownedOnly = false): WorldMount | null {
    let best: WorldMount | null = null;
    let bestDist = maxDist;
    for (const m of this.mounts) {
      if (ownedOnly && m.ownerId !== this.character.id) continue;
      const d = Math.hypot(m.x - this.player.x, m.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
    }
    return best;
  }

  public buyMountFromVendor(mountId: Exclude<MountId, 'none'>, vendor: WorldNPC): boolean {
    const rep = this.character.factions[vendor.factionId] ?? 0;
    const discount = getFactionDiscount(rep);
    const personalRel = this.getNpcRelationship(vendor);
    if (discount.hostile || personalRel.affinity <= -35) {
      this.spawnFloatingText(
        vendor.x,
        vendor.y - 20,
        personalRel.affinity <= -35 ? 'Personal Feud — Refused!' : 'Hostile Faction — Refused!',
        '#e05545',
        1
      );
      this.callbacks.onChronicle(
        vendor.name,
        personalRel.affinity <= -35
          ? `Refuses to deal with you over personal animosity (Affinity ${personalRel.affinity}). Make amends or give a thoughtful gift first.`
          : `Refuses to sell mounts while your ${FACTION_META[vendor.factionId].name} standing is Unfriendly.`,
        'npc'
      );
      return false;
    }
    const def = MOUNTS[mountId];
    const finalCost = Math.round(def.costGold * discount.mult);
    if (!def || this.character.gold < finalCost) return false;
    this.character.gold -= finalCost;
    if (!this.character.unlockedMounts.includes(mountId)) {
      this.character.unlockedMounts.push(mountId);
    }
    const newMount: WorldMount = {
      id: `mnt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      mountId,
      name: def.name,
      x: vendor.x + 28,
      y: vendor.y + 18,
      facing: -1,
      hp: mountId === 'warhorse' ? 260 : 170,
      maxHp: mountId === 'warhorse' ? 260 : 170,
      ownerId: this.character.id,
      hitched: false,
    };
    this.mounts.push(newMount);
    sfx.levelUp();
    this.spawnParticles(newMount.x, newMount.y, '#f7d66d', 12, 80);
    this.spawnFloatingText(newMount.x, newMount.y - 20, `${def.name} stabled!`, '#f7d66d', 1.1);
    this.callbacks.onChronicle(
      vendor.name,
      `Sold you a ${def.name} for ${formatCurrency(finalCost)}. Walk beside it and press V or E to mount.`,
      'npc'
    );
    this.emitHud();
    return true;
  }

  public isBoatWaterTile(t: TileType): boolean {
    return t === 'water' || t === 'deep_ocean';
  }

  public getNearestBoat(maxDist = 108): WorldBoat | null {
    if (this.currentZone.kind !== 'overworld') return null;
    let best: WorldBoat | null = null;
    let bestDist = maxDist;
    for (const b of this.boats) {
      const d = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    }
    return best;
  }

  private collidesAtBoat(x: number, y: number, r = 7): boolean {
    const minTx = Math.floor((x - r) / TILE_SIZE);
    const maxTx = Math.floor((x + r) / TILE_SIZE);
    const minTy = Math.floor((y - r) / TILE_SIZE);
    const maxTy = Math.floor((y + r) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (!isInsideRegionBounds(tx, ty, this.activeRegionId, 1)) return true;
        const t = this.getTile(tx, ty);
        if (!this.isBoatWaterTile(t)) return true;
      }
    }
    return false;
  }

  private ensureBoatOnWater(boat: WorldBoat) {
    if (!this.collidesAtBoat(boat.x, boat.y, 7)) return;
    const baseTx = Math.floor(boat.x / TILE_SIZE);
    const baseTy = Math.floor(boat.y / TILE_SIZE);
    for (let r = 0; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const cx = (baseTx + dx) * TILE_SIZE + 16;
          const cy = (baseTy + dy) * TILE_SIZE + 16;
          if (!this.collidesAtBoat(cx, cy, 7)) {
            boat.x = cx;
            boat.y = cy;
            return;
          }
        }
      }
    }
  }

  private tryMoveEntityBoat(ent: { x: number; y: number }, mx: number, my: number, radius = 7) {
    const dist = Math.hypot(mx, my);
    const steps = Math.max(1, Math.ceil(dist / 6));
    const sx = mx / steps;
    const sy = my / steps;
    for (let i = 0; i < steps; i++) {
      let moved = false;
      const nx = ent.x + sx;
      if (!this.collidesAtBoat(nx, ent.y, radius)) {
        ent.x = nx;
        moved = true;
      }
      const ny = ent.y + sy;
      if (!this.collidesAtBoat(ent.x, ny, radius)) {
        ent.y = ny;
        moved = true;
      }
      if (!moved) break;
    }
  }

  public deployBoatItem(itemId: string, targetTx?: number, targetTy?: number): boolean {
    const spec = BOAT_ITEM_SPECS[itemId];
    if (!spec) return false;
    if (this.currentZone.kind !== 'overworld') {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Sail boats only on overworld seas & rivers!', '#e05545', 0.95);
      return false;
    }
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const originTx =
      targetTx !== undefined && Math.hypot(targetTx - ptx, (targetTy ?? pty) - pty) <= 5 ? targetTx : ptx;
    const originTy =
      targetTy !== undefined && Math.hypot(originTx - ptx, targetTy - pty) <= 5 ? targetTy : pty;

    let waterSpot: { tx: number; ty: number } | null = null;
    for (let r = 0; r <= 4 && !waterSpot; r++) {
      for (let dy = -r; dy <= r && !waterSpot; dy++) {
        for (let dx = -r; dx <= r && !waterSpot; dx++) {
          const cx = originTx + dx;
          const cy = originTy + dy;
          if (!isInsideRegionBounds(cx, cy, this.activeRegionId, 2)) continue;
          const t = this.getTile(cx, cy);
          if (this.isBoatWaterTile(t)) {
            waterSpot = { tx: cx, ty: cy };
          }
        }
      }
    }
    if (!waterSpot) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Launch near deep sea, river water, or a wharf!', '#e05545', 1.0);
      return false;
    }
    if (!this.consumeItem(itemId, 1)) return false;

    const boat: WorldBoat = {
      id: `boat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      boatKind: spec.kind,
      name: spec.name,
      x: waterSpot.tx * TILE_SIZE + 16,
      y: waterSpot.ty * TILE_SIZE + 16,
      facing: this.player.facing,
      hullColor: this.worldSave.playerFaction?.crest.primaryColor ?? spec.hullColor,
      ownerId: this.character.id,
      mooredAtDock: true,
      regionId: this.activeRegionId,
    };
    this.ensureBoatOnWater(boat);
    this.boats.push(boat);
    sfx.build();
    this.spawnParticles(boat.x, boat.y, '#a8e1ff', 12, 65);
    this.spawnFloatingText(boat.x, boat.y - 20, `${boat.name} Launched! ([E]/[V] Board)`, '#8de0ff', 1.1);
    this.callbacks.onChronicle('Harbourmaster', `Launched ${boat.name} into the water near (${waterSpot.tx}, ${waterSpot.ty}).`, 'system');
    this.emitHud();
    return true;
  }

  public boardOrDisembarkBoat(preferredBoatId?: string): boolean {
    if (this.paused || this.isDead || this.currentZone.kind !== 'overworld') return false;

    if (this.activeBoatId) {
      const boat = this.boats.find((b) => b.id === this.activeBoatId);
      const btx = Math.floor(this.player.x / TILE_SIZE);
      const bty = Math.floor(this.player.y / TILE_SIZE);
      let dockLanding: { tx: number; ty: number } | null = null;
      let shoreLanding: { tx: number; ty: number } | null = null;

      for (let r = 1; r <= 3; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            const cx = btx + dx;
            const cy = bty + dy;
            if (!isInsideRegionBounds(cx, cy, this.activeRegionId, 2)) continue;
            const t = this.getTile(cx, cy);
            if (isTileSolid(t) || t === 'water' || t === 'deep_ocean' || t === 'trench' || t === 'irrigated_trench') {
              continue;
            }
            if (this.worldStore.getElevation(cx, cy) >= 2) continue;
            if (t === 'dock_plank') {
              if (!dockLanding) dockLanding = { tx: cx, ty: cy };
            } else if (!shoreLanding) {
              shoreLanding = { tx: cx, ty: cy };
            }
          }
        }
        if (dockLanding) break;
      }

      const landing = dockLanding ?? shoreLanding;
      if (!landing) {
        this.spawnFloatingText(this.player.x, this.player.y - 24, 'Steer beside a wooden dock or shoreline to disembark!', '#f0a856', 1.0);
        return false;
      }
      if (boat) {
        boat.mooredAtDock = true;
      }
      this.activeBoatId = null;
      this.player.x = landing.tx * TILE_SIZE + 16;
      this.player.y = landing.ty * TILE_SIZE + 16;
      this.ensureNotStuck(this.player, 10, (tx, ty) => this.worldStore.getTile(tx, ty));
      sfx.build();
      this.spawnFloatingText(this.player.x, this.player.y - 18, dockLanding ? 'Stepped onto Wharf' : 'Stepped Ashore', '#9be3b5', 0.95);
      this.emitHud();
      return true;
    }

    const boat = preferredBoatId
      ? this.boats.find((b) => b.id === preferredBoatId) ?? this.getNearestBoat(108)
      : this.getNearestBoat(108);
    if (!boat) return false;

    if (this.character.activeMount !== 'none') {
      const mId = this.character.activeMount as Exclude<MountId, 'none'>;
      const def = MOUNTS[mId] ?? MOUNTS.ashwood_steed;
      this.mounts.push({
        id: this.character.activeMountEntityId || `mnt_${Date.now().toString(36)}`,
        mountId: mId,
        name: def.name,
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        hp: mId === 'warhorse' ? 260 : 170,
        maxHp: mId === 'warhorse' ? 260 : 170,
        ownerId: this.character.id,
        hitched: false,
      });
      this.character.activeMount = 'none';
      this.character.activeMountEntityId = null;
    }

    this.activeBoatId = boat.id;
    boat.mooredAtDock = false;
    this.ensureBoatOnWater(boat);
    this.player.x = boat.x;
    this.player.y = boat.y;
    this.player.stealthing = false;
    sfx.build();
    this.spawnFloatingText(boat.x, boat.y - 22, `Aboard ${boat.name} ([E]/[V] Disembark)`, '#8de0ff', 1.0);
    this.emitHud();
    return true;
  }

  public toggleMount() {
    if (this.paused || this.isDead) return;
    if (this.activeBoatId) {
      this.boardOrDisembarkBoat();
      return;
    }
    if (this.character.activeMount !== 'none') {
      const mId = this.character.activeMount as Exclude<MountId, 'none'>;
      const def = MOUNTS[mId] ?? MOUNTS.ashwood_steed;
      const placedX = this.player.x + this.player.facing * 22;
      const placedY = this.player.y + 6;
      this.mounts.push({
        id: this.character.activeMountEntityId || `mnt_${Date.now().toString(36)}`,
        mountId: mId,
        name: def.name,
        x: placedX,
        y: placedY,
        facing: this.player.facing,
        hp: mId === 'warhorse' ? 260 : 170,
        maxHp: mId === 'warhorse' ? 260 : 170,
        ownerId: this.character.id,
        hitched: false,
      });
      this.character.activeMount = 'none';
      this.character.activeMountEntityId = null;
      this.spawnFloatingText(this.player.x, this.player.y - 18, 'Dismounted (steed waits here)', '#b8b3a8', 0.95);
    } else {
      const nearbyMount = this.getNearestMount(72, true);
      const nearbyBoat = this.getNearestBoat(108);
      if (nearbyBoat && (!nearbyMount || Math.hypot(nearbyBoat.x - this.player.x, nearbyBoat.y - this.player.y) < Math.hypot(nearbyMount.x - this.player.x, nearbyMount.y - this.player.y))) {
        this.boardOrDisembarkBoat(nearbyBoat.id);
        return;
      }
      if (!nearbyMount) {
        if (nearbyBoat) {
          this.boardOrDisembarkBoat(nearbyBoat.id);
          return;
        }
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 22,
          'No owned mount or boat nearby!',
          '#e05545',
          0.95
        );
        return;
      }
      this.mounts = this.mounts.filter((m) => m.id !== nearbyMount.id);
      this.character.activeMount = nearbyMount.mountId;
      this.character.activeMountEntityId = nearbyMount.id;
      this.player.stealthing = false;
      this.spawnFloatingText(this.player.x, this.player.y - 18, `Mounted ${nearbyMount.name}`, '#f7d66d', 1);
      sfx.build();
    }
    this.emitHud();
  }

  public addXp(amount: number) {
    if (this.character.stats.level >= MAX_CHARACTER_LEVEL) {
      this.character.stats = {
        ...this.character.stats,
        xp: 0,
        xpToNext: getXpRequiredForLevel(MAX_CHARACTER_LEVEL),
      };
      this.characterRevision += 1;
      return;
    }
    const talentXpMult = amount > 0 ? this.getClassTalentBonuses().xpMult : 1;
    const xpMult = amount > 0 ? aggregateSurvivalBuffBonuses(this.survivalBuffs).xpMult * talentXpMult : 1;
    const scaled = amount > 0 ? Math.max(1, Math.round(amount * xpMult)) : amount;
    this.character.stats = {
      ...this.character.stats,
      xp: this.character.stats.xp + scaled,
    };
    this.characterRevision += 1;
    while (
      this.character.stats.level < MAX_CHARACTER_LEVEL &&
      this.character.stats.xp >= this.character.stats.xpToNext
    ) {
      this.character.stats.xp -= this.character.stats.xpToNext;
      this.character.stats.level += 1;
      const newLv = this.character.stats.level;
      this.character.stats.skillPoints += 3;
      this.character.stats.xpToNext = getXpRequiredForLevel(newLv);
      this.character.stats.maxHp += 12;
      this.character.stats.maxStamina += 6;
      const effAfter = this.getEffectiveStats();
      if (!this.isAnimalPlayer()) {
        this.character.stats.maxMana += 8;
        this.player.mana = effAfter.maxMana + 8;
      } else {
        this.character.stats.maxMana = 0;
        this.player.mana = 0;
      }
      this.player.hp = effAfter.maxHp;
      this.player.stamina = this.character.stats.maxStamina;
      sfx.levelUp();
      const isSpec = Boolean(resolveSpecializationId(this.character.specializedClass));
      const gainedTp = getTalentPointsGainedAtLevel(newLv, isSpec);
      const tpTag = gainedTp > 0 ? ` · +${gainedTp} TP` : '';
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 24,
        `LEVEL ${newLv}! (+3 SP${tpTag})`,
        '#f7d66d',
        1.35
      );
      if (newLv === 10 && !isSpec && !this.isAnimalPlayer()) {
        this.callbacks.onChronicle(
          'Ascension Ready',
          `Level 10 reached! Open Character [I] or Talents [T] to specialize a class and unlock your Class Skill Tree (+2 TP).`,
          'god'
        );
      } else if (gainedTp > 0) {
        this.callbacks.onChronicle(
          'Aurelion',
          `Level ${newLv} reached! Gained +3 Skill Points and +${gainedTp} Class Talent Point${gainedTp > 1 ? 's (Milestone Bonus!)' : ''}. Press [T] to open your Skill Tree.`,
          'god'
        );
      } else {
        this.callbacks.onChronicle('Aurelion', `Level ${newLv} reached! Spend +3 Skill Points in Character & Skills.`, 'god');
      }
      if (newLv >= MAX_CHARACTER_LEVEL) {
        this.character.stats.xp = 0;
        break;
      }
    }
  }

  public advanceQuestProgress(
    type: Quest['objectiveType'],
    targetKey: string,
    amount: number
  ) {
    const allLists = [this.worldSave.quests, this.worldSave.guildContracts];
    for (const list of allLists) {
      for (const q of list) {
        if (q.completed) continue;
        if (q.objectiveType !== type) continue;
        const matches =
          q.targetKey === targetKey ||
          (q.id === 'q_starter_hearth' &&
            type === 'build' &&
            (targetKey === 'wood_palisade' || targetKey === 'wood_wall')) ||
          (type === 'kill' && (q.targetKey === 'any_undead' || q.targetKey === 'any_hostile')) ||
          (type === 'gather' &&
            q.targetKey === 'any_starter_supply' &&
            (targetKey === 'wood' ||
              targetKey === 'berries' ||
              targetKey === 'raw_meat' ||
              targetKey === 'stone' ||
              targetKey === 'sunleaf_herb')) ||
          (type === 'gather' &&
            q.targetKey === 'any_arcane_relic' &&
            (targetKey === 'runestone' ||
              targetKey === 'mana_gel' ||
              targetKey === 'bone_shard' ||
              targetKey === 'fae_crystal')) ||
          (type === 'talk' && q.targetKey === 'any_npc') ||
          (type === 'event' && q.targetKey === 'any_event') ||
          (type === 'explore' && q.targetKey === 'any_outer_region' && targetKey !== 'heartlands') ||
          (type === 'slay_boss' && q.targetKey === 'any_boss') ||
          (type === 'craft' && q.targetKey === 'any_craft');
        if (matches) {
          q.progress = Math.min(q.targetCount, q.progress + amount);
          if (q.progress >= q.targetCount) {
            q.completed = true;
            this.spawnFloatingText(
              this.player.x,
              this.player.y - 30,
              q.category === 'main' ? `Saga Ready: ${q.title}` : `Quest Ready: ${q.title}`,
              q.category === 'main' ? '#f7d66d' : '#63e6be',
              1.15
            );
            this.callbacks.onChronicle(
              q.category === 'main' ? 'Main Saga Ready' : 'Quest Complete',
              `${q.title} is ready to claim in your Journal!`,
              q.category === 'main' ? 'god' : 'system'
            );
          }
        }
      }
    }
  }

  public recruitNpc(npcId: string): boolean {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc || npc.recruited || !npc.canRecruit) return false;
    const rep = this.character.factions[npc.factionId] ?? 0;
    const personalRel = this.getNpcRelationship(npc);
    if (rep < 0 || personalRel.affinity <= -35) {
      this.spawnFloatingText(
        npc.x,
        npc.y - 20,
        personalRel.affinity <= -35 ? 'Personal Rivalry Too Deep!' : 'Faction Standing Too Low!',
        '#e05545',
        1
      );
      this.callbacks.onChronicle(
        npc.name,
        personalRel.affinity <= -35
          ? `Refuses to follow a rival until peace is made between you.`
          : `Refuses to follow you until your ${FACTION_META[npc.factionId].name} standing improves.`,
        'npc'
      );
      return false;
    }
    npc.recruited = true;
    this.worldStore.recruitedIds.add(npc.id);
    const colonist = createStarterColonist(npc);
    hydrateSettlementResident(colonist, npc, this.worldSave.day);
    // Recruitment does NOT grant immediate obedience — player speaks with them to assign work
    colonist.profession = 'unassigned';
    colonist.assignmentStatus = 'unassigned';
    colonist.expeditionInvited = false;
    colonist.stance = 'patrol_hearth';
    colonist.activeTaskLabel = 'Joined settlement — speak to discuss duties';
    this.colonists.push(colonist);
    this.syncSettlementInfrastructure();
    this.character.factions[npc.factionId] = (this.character.factions[npc.factionId] ?? 0) + 5;
    personalRel.affinity = Math.min(100, personalRel.affinity + 10);
    personalRel.status = computeRelationStatus(personalRel.affinity, personalRel.romance, personalRel.married);
    this.spawnFloatingText(npc.x, npc.y - 20, `${npc.name.split(' ')[0]} joined!`, '#63e6be', 1.15);
    this.callbacks.onChronicle(
      npc.name,
      `Joined your settlement! Speak with ${npc.name.split(' ')[0]} directly to assign housing and duties.`,
      'npc'
    );
    return true;
  }

  public setColonistRole(colonistId: string, role: ColonistRole): boolean {
    const col = this.colonists.find((c) => c.id === colonistId);
    if (!col) return false;
    col.role = role;
    col.spriteKey = role;
    const mappedProf = mapOccupationToProfession(undefined, role);
    if (mappedProf !== 'unassigned') {
      col.profession = mappedProf;
      col.assignmentStatus = 'accepted';
    }
    this.emitHud();
    return true;
  }

  public setColonistStance(colonistId: string, stance: ColonistStance, strongholdId?: string): boolean {
    const col = this.colonists.find((c) => c.id === colonistId);
    if (!col) return false;
    col.stance = stance;
    col.expeditionInvited = stance === 'follow_hero';
    if (strongholdId !== undefined) {
      col.strongholdId = strongholdId || undefined;
    } else if (stance === 'guard_stronghold' && !col.strongholdId && this.strongholds.length > 0) {
      let nearestSh = this.strongholds[0];
      let bestDist = Infinity;
      for (const sh of this.strongholds) {
        const d = Math.hypot(sh.tx * TILE_SIZE + 16 - col.x, sh.ty * TILE_SIZE + 16 - col.y);
        if (d < bestDist) {
          bestDist = d;
          nearestSh = sh;
        }
      }
      col.strongholdId = nearestSh.id;
    }
    if (stance === 'follow_hero') {
      this.spawnFloatingText(col.x, col.y - 20, `${col.name.split(' ')[0]} Following`, '#63e6be', 0.9);
    } else if (stance === 'guard_stronghold') {
      this.spawnFloatingText(col.x, col.y - 20, `${col.name.split(' ')[0]} Guarding Stronghold`, '#f7d66d', 0.9);
    } else {
      this.spawnFloatingText(col.x, col.y - 20, `${col.name.split(' ')[0]} Stationed at Settlement`, '#d4c3a3', 0.9);
    }
    this.emitHud();
    return true;
  }

  public tendColonist(colonistId: string): { ok: boolean; message: string } {
    const col = this.colonists.find((c) => c.id === colonistId);
    if (!col) return { ok: false, message: 'Companion not found.' };
    if (col.hp >= col.maxHp && col.hunger >= 95 && col.warmth >= 95 && col.morale >= 95) {
      return { ok: true, message: `${col.name} is already hale, fed, and high in spirits.` };
    }
    let hpGain = 14;
    let hungerGain = 20;
    let warmthGain = 22;
    let moraleGain = 10;
    let usedSupply = 'camp encouragement';
    if (this.consumeItem('healing_salve', 1)) {
      hpGain = 55;
      moraleGain = 16;
      usedSupply = 'Healing Salve';
    } else if (this.consumeItem('bread', 1)) {
      hpGain = 24;
      hungerGain = 52;
      warmthGain = 24;
      moraleGain = 14;
      usedSupply = 'Bread Loaf';
    } else if (this.consumeItem('berries', 1)) {
      hpGain = 18;
      hungerGain = 36;
      warmthGain = 18;
      moraleGain = 12;
      usedSupply = 'Foraged Berries';
    }
    tendColonistWithSupplies(col, { hpGain, hungerGain, warmthGain, moraleGain });
    sfx.catchFish();
    this.spawnParticles(col.x, col.y - 8, '#63e6be', 6, 36);
    this.spawnFloatingText(col.x, col.y - 20, `Tended (${usedSupply})`, '#63e6be', 0.85);
    this.emitHud();
    return {
      ok: true,
      message: `Tended ${col.name} using ${usedSupply} (HP ${Math.round(col.hp)}/${col.maxHp}).`,
    };
  }

  public dismissColonist(colonistId: string): boolean {
    const idx = this.colonists.findIndex((c) => c.id === colonistId);
    if (idx < 0) return false;
    const [col] = this.colonists.splice(idx, 1);
    const matchingNpc = this.npcs.find((n) => n.name === col.name && n.recruited);
    if (matchingNpc) {
      matchingNpc.recruited = false;
      matchingNpc.insideZoneId = undefined;
      matchingNpc.x = col.x;
      matchingNpc.y = col.y;
    }
    this.callbacks.onChronicle(col.name, 'Stepped down from active garrison duty.', 'npc');
    this.emitHud();
    return true;
  }

  public spawnDrop(x: number, y: number, itemId: string, count: number) {
    if (count <= 0) return;
    const angle = Math.random() * Math.PI * 2;
    const speed = 42 + Math.random() * 52;
    const kind: WorldDrop['kind'] =
      itemId === 'gold_coin' ? 'gold' : itemId === 'soul_shard' ? 'soul_shard' : 'item';
    const label =
      kind === 'gold'
        ? 'Gold'
        : kind === 'soul_shard'
          ? 'Soul Shard'
          : ITEM_CATALOG[itemId]?.name ?? itemId;
    this.drops.push({
      id: `dr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      itemId: kind === 'item' ? itemId : undefined,
      count,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 95,
      spriteKey: itemId,
      label,
    });
    if (this.drops.length > 140) {
      this.drops.shift();
    }
  }

  public spawnParticles(x: number, y: number, color: string, count: number, speed = 80) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2 + Math.floor(Math.random() * 2),
        color,
        life: 0.25 + Math.random() * 0.3,
        maxLife: 0.55,
      });
    }
    if (this.particles.length > 350) {
      this.particles.splice(0, this.particles.length - 350);
    }
  }

  public spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatingTexts.push({
      id: `ft_${Math.random()}`,
      x,
      y,
      vy: -26,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      scale,
    });
  }

  public applyRemoteTileOverride(ov: TileOverride) {
    this.worldStore.setTile(ov.tx, ov.ty, ov.tile, ov.hp, ov.maxHp);
    this.tileOverrides.set(`${ov.tx},${ov.ty}`, ov);
  }

  public applyRemoteNodeDepletion(nodeId: string, tx: number, ty: number, readyDay: number) {
    this.worldStore.depletedNodes.set(nodeId, readyDay);
    this.worldStore.nodeMap.delete(`${tx},${ty}`);
    const idx = this.nodes.findIndex((n) => n.id === nodeId || (n.tx === tx && n.ty === ty));
    if (idx !== -1) {
      this.nodes.splice(idx, 1);
    }
  }

  private spillChestContainerAt(zoneId: string, floor: number, tx: number, ty: number) {
    const key = this.getChestContainerKey(zoneId, floor, tx, ty);
    const container = this.chestContainers.get(key);
    if (!container) return;
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    if (container.goldCopper > 0) {
      this.spawnDrop(cx, cy, 'gold_coin', container.goldCopper);
    }
    for (const entry of container.items) {
      if (entry.count > 0) {
        this.spawnDrop(cx, cy, entry.id, entry.count);
      }
    }
    if (container.weapons && container.weapons.length > 0) {
      for (const w of container.weapons) {
        if (!this.character.weapons.some((cw) => cw.id === w.id)) {
          this.character.weapons.push({ ...w, sprite: [...w.sprite] });
        }
      }
      this.spawnFloatingText(cx, cy - 16, `Recovered ${container.weapons.length} weapon(s)`, '#f7d66d', 0.95);
    }
    if (container.shields && container.shields.length > 0) {
      for (const s of container.shields) {
        if (!this.character.shields.some((cs) => cs.id === s.id)) {
          this.character.shields.push({ ...s, sprite: [...s.sprite] });
        }
      }
      this.spawnFloatingText(cx, cy - 28, `Recovered ${container.shields.length} shield(s)`, '#f7d66d', 0.95);
    }
    this.chestContainers.delete(key);
  }

  public setTileAndSync(
    tx: number,
    ty: number,
    tile: TileType,
    hp?: number,
    maxHp?: number,
    opts?: { playerBuilt?: boolean; preserveUnderlay?: boolean }
  ) {
    if (this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      if (fm && tx >= 0 && ty >= 0 && tx < fm.width && ty < fm.height) {
        const prevTile = fm.tiles[ty * fm.width + tx];
        if (isStorageContainerTile(prevTile) && tile !== prevTile) {
          this.spillChestContainerAt(this.currentZone.id, this.currentZone.floor, tx, ty);
        }
        fm.tiles[ty * fm.width + tx] = tile;
        fm.playerModified = true;
        const pKey = `${tx},${ty}`;
        if (opts?.playerBuilt === true) {
          if (!fm.playerPlacedTiles) fm.playerPlacedTiles = [];
          if (!fm.playerPlacedTiles.includes(pKey)) fm.playerPlacedTiles.push(pKey);
        } else if (opts?.playerBuilt === false && fm.playerPlacedTiles) {
          fm.playerPlacedTiles = fm.playerPlacedTiles.filter((k) => k !== pKey);
        }
      }
      return;
    }
    const key = `${tx},${ty}`;
    const prevOv = this.tileOverrides.get(key);
    const prevTile = this.getTile(tx, ty);
    if (isStorageContainerTile(prevTile) && tile !== prevTile) {
      this.spillChestContainerAt('overworld', 0, tx, ty);
    }
    if (prevTile === 'stronghold_banner' && tile !== 'stronghold_banner') {
      this.strongholds = this.strongholds.filter((s) => !(s.tx === tx && s.ty === ty));
    }
    if (prevTile === 'profession_sign' && tile !== 'profession_sign') {
      this.signLabels.delete(key);
    }
    if (tile === 'profession_sign' && !this.signLabels.has(key)) {
      this.signLabels.set(key, { title: 'Guild Workshop', profession: 'Blacksmith & Forge' });
      this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 12, 'Shop Sign Posted ([E] to cycle)', '#f7d66d', 1.0);
    }
    if (tile === 'stronghold_banner' && !this.strongholds.some((s) => s.tx === tx && s.ty === ty)) {
      const defaultNames = [
        'Emberhold',
        'Ashen Bastion',
        'Ironwatch Keep',
        'Hearthspire',
        'Cinderwall',
        'Dawnwatch Citadel',
      ];
      const baseName = defaultNames[this.strongholds.length % defaultNames.length];
      const suffix = this.strongholds.length >= defaultNames.length ? ` #${this.strongholds.length + 1}` : '';
      const name = `${baseName}${suffix}`;
      const marker = this.ensureStrongholdDefaults(
        {
          id: `sh_${tx}_${ty}_${Date.now().toString(36)}`,
          name,
          tx,
          ty,
          foundedDay: this.worldSave.day,
        },
        this.activeRegionId
      );
      this.strongholds.push(marker);
      this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 14, `★ ${name} Land Claimed!`, '#f7d66d', 1.15);
      const cb = marker.claimBounds;
      this.callbacks.onChronicle(
        'Stronghold Banner',
        cb
          ? `Planted ${name} at (${tx}, ${ty}), claiming territory (${cb.minTx}..${cb.maxTx}, ${cb.minTy}..${cb.maxTy}). Customize its crest and found your faction!`
          : `Raised ${name} at (${tx}, ${ty}).`,
        'system'
      );
    }
    const playerBuilt = opts?.playerBuilt !== undefined ? opts.playerBuilt : prevOv?.playerBuilt;
    const replacedTile =
      opts?.preserveUnderlay && UNDERLAY_FLOOR_TILES.has(prevTile) && prevTile !== tile
        ? prevTile
        : prevTile === tile
          ? prevOv?.replacedTile
          : undefined;

    this.worldStore.setTile(tx, ty, tile, hp, maxHp);
    const ov: TileOverride = {
      tx,
      ty,
      tile,
      hp,
      maxHp,
      ...(playerBuilt !== undefined ? { playerBuilt } : {}),
      ...(replacedTile ? { replacedTile } : {}),
    };
    this.worldStore.overrides.set(key, ov);
    this.tileOverrides.set(key, ov);
    this.callbacks.onSyncTile?.(ov);
  }

  private syncTileHpState(tx: number, ty: number, tile: TileType, hp: number, maxHp: number) {
    if (this.currentZone.kind !== 'overworld') return;
    const key = `${tx},${ty}`;
    const prevOv = this.tileOverrides.get(key);
    const clamped = Math.max(1, Math.min(maxHp, Math.round(hp)));
    this.tileHp.set(key, { hp: clamped, maxHp });
    const ov: TileOverride = {
      tx,
      ty,
      tile,
      hp: clamped,
      maxHp,
      playerBuilt: prevOv?.playerBuilt ?? false,
      ...(prevOv?.replacedTile ? { replacedTile: prevOv.replacedTile } : {}),
    };
    this.worldStore.overrides.set(key, ov);
    this.tileOverrides.set(key, ov);
    this.callbacks.onSyncTile?.(ov);
  }

  private getTownForPoint(tx: number, ty: number, maxTiles = 25): TownInfo | null {
    let best: TownInfo | null = null;
    let bestD = maxTiles;
    for (const t of this.towns) {
      const d = Math.hypot(t.tx - tx, t.ty - ty);
      if (d <= bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  public handleDash() {
    if (this.paused || this.isDead || this.player.dashCooldown > 0) return;
    if (this.timedAction) {
      if (this.timedAction.kind === 'sleep' || this.timedAction.kind === 'intimacy') return;
      this.cancelTimedAction(false);
    }
    if (this.getEncumbranceState().overEncumbered) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Overencumbered — too heavy to dash!', '#e05545', 0.95);
      return;
    }
    if (this.player.stamina < 16) return;
    this.player.stamina -= 16;
    const dashMult = this.getClassTalentBonuses().dashCooldownMult;
    this.player.dashCooldown = Math.max(0.35, 0.75 * dashMult);
    this.player.dodgeIframes = 0.26;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.player.aimAngle);
      dy = Math.sin(this.player.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    this.spawnParticles(this.player.x, this.player.y, '#e8d49c', 7, 75);
    this.tryMoveEntity(this.player, dx * 68, dy * 68, 10);
    this.spawnParticles(this.player.x, this.player.y, '#b4b7c4', 9, 105);
    sfx.swing(true);
  }

  public getNearestInteractTile(): {
    tile: TileType;
    tx: number;
    ty: number;
    label: string;
    x: number;
    y: number;
    stationKind?: WorkstationKind;
  } | null {
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const labels: Partial<Record<TileType, string>> = {
      campfire: 'Cook at Campfire',
      hearth: 'Cook at Hearth',
      bakery_oven: 'Bake at Bakery Oven',
      smelter: 'Use Smelter',
      forge: 'Use Forge',
      anvil: 'Use Anvil',
      mill: 'Use Millstone',
      carpenter_bench: 'Use Carpenter Bench',
      mason_bench: 'Use Stonemason Bench',
      loom_bench: 'Use Weaving Loom',
      brewing_vat: 'Use Brewing Vat',
      apiary: 'Tend Apiary',
      tanning_vat: 'Use Tanning Vat',
      guild_board: 'Guild Board',
      mirror: 'Standing Mirror',
      beast_groomer: 'Beast Groomer',
      alchemy_altar: 'Arcane Lectern',
      raven_coop: 'Raven & Pigeon Coop',
      salting_barrel: 'Use Brine Barrel',
      smoke_rack: 'Use Smoke Rack',
      drying_rack: 'Use Drying Rack',
      apothecary_bench: 'Use Apothecary Bench',
      bookshelf: 'Consult Bookshelf',
      market_stall: 'Open Market Stall',
      weapon_rack: 'Use Weapon Rack',
      grain_sacks: 'Inspect Grain Sacks',
      oak_bench: 'Sit on Oak Bench',
      oak_stool: 'Sit on Oak Stool',
      cupboard: 'Inspect Cupboard',
      hunting_trap: 'Check Snare Trap',
      butcher_block: 'Use Butcher Block',
      deed_sign: 'Property Deed Sign',
      stronghold_banner: 'Stronghold Banner',
      bed: 'Sleep in Bed',
      bedroll: 'Rest at Bedroll',
      door: this.currentZone.kind === 'interior' ? 'Exit Building' : 'Enter Building',
      stairs_up:
        this.currentZone.kind === 'dungeon'
          ? this.currentZone.floor <= 1
            ? 'Exit to Surface'
            : 'Ascend Level'
          : 'Go Upstairs',
      stairs_down: this.currentZone.kind === 'dungeon' ? 'Descend Deeper' : 'Go Downstairs',
      dungeon_entrance: 'Enter Crypt',
      dungeon_chest: 'Open Crypt Chest',
    };
    const stationKinds = new Set<WorkstationKind>([
      'campfire',
      'hearth',
      'bakery_oven',
      'smelter',
      'forge',
      'anvil',
      'mill',
      'carpenter_bench',
      'mason_bench',
      'loom_bench',
      'brewing_vat',
      'apiary',
      'tanning_vat',
      'butcher_block',
      'smoke_rack',
      'drying_rack',
      'salting_barrel',
      'apothecary_bench',
      'guild_board',
      'mirror',
      'beast_groomer',
      'alchemy_altar',
      'raven_coop',
      'market_stall',
      'bookshelf',
      'weapon_rack',
      'grain_sacks',
    ]);

    let best: {
      tile: TileType;
      tx: number;
      ty: number;
      label: string;
      x: number;
      y: number;
      stationKind?: WorkstationKind;
    } | null = null;
    let bestDist = Infinity;
    const consider = (candidate: {
      tile: TileType;
      tx: number;
      ty: number;
      label: string;
      x: number;
      y: number;
      stationKind?: WorkstationKind;
    }) => {
      const d = Math.hypot(candidate.x - this.player.x, candidate.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    };

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const t = this.getTile(tx, ty);
        const cx = tx * TILE_SIZE + 16;
        const cy = ty * TILE_SIZE + 16;
        if (t === 'region_gate' && this.currentZone.kind === 'overworld') {
          const gate = this.worldStore.gates.find((g) => g.tx === tx && g.ty === ty);
          consider({
            tile: t,
            tx,
            ty,
            label: gate ? `Travel: ${gate.label}` : 'Region Waystone Gate',
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'dungeon_entrance' && this.currentZone.kind === 'overworld') {
          const quarry = this.worldStore.getQuarryAtEntrance(tx, ty);
          consider({
            tile: t,
            tx,
            ty,
            label: quarry ? `Enter ${quarry.title}` : 'Enter Crypt',
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'stronghold_banner') {
          const marker = this.strongholds.find((s) => s.tx === tx && s.ty === ty);
          consider({
            tile: t,
            tx,
            ty,
            label: marker ? `Banner: ${marker.name}` : 'Stronghold Banner',
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'profession_sign') {
          const info = this.signLabels.get(`${tx},${ty}`);
          consider({
            tile: t,
            tx,
            ty,
            label: info ? `${info.title} (${info.profession})` : 'Profession Sign',
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'door' && this.currentZone.kind === 'overworld') {
          const info = this.getBuildingInfoForDoor(tx, ty);
          consider({
            tile: t,
            tx,
            ty,
            label: info.isCustom && !info.enclosed ? 'Door (Needs Walls & Roof)' : `Enter ${info.label}`,
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'bed' || t === 'bedroll') {
          const owned = this.isBedOwnedByPlayer(tx, ty);
          consider({
            tile: t,
            tx,
            ty,
            label: owned ? (t === 'bed' ? 'Sleep in Bed' : 'Sleep on Bedroll') : 'Bed (Owned by Villager)',
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'chest' || t === 'dungeon_chest' || t === 'cupboard') {
          const key = this.getChestContainerKey(this.currentZone.id, this.currentZone.floor, tx, ty);
          const container = this.chestContainers.get(key);
          const isEmpty = container
            ? container.items.length === 0 &&
              container.goldCopper <= 0 &&
              (container.weapons?.length ?? 0) === 0 &&
              (container.shields?.length ?? 0) === 0
            : this.isRegularChestOpened(tx, ty);
          if (t === 'dungeon_chest') {
            consider({
              tile: t,
              tx,
              ty,
              label: isEmpty ? 'Crypt Chest (Empty)' : 'Open Crypt Chest',
              x: cx,
              y: cy,
            });
            continue;
          }
          const noun = t === 'cupboard' ? 'Cupboard' : 'Chest';
          const prop = this.getChestPropertyInfo(tx, ty);
          const chestLabel = prop.isPlayerChest
            ? isEmpty
              ? `Your ${noun} (Empty)`
              : `Your ${noun}`
            : isEmpty
              ? `${noun} (Empty)`
              : prop.isOwned
                ? `Open ${noun} (Steal)`
                : `Open ${noun}`;
          consider({
            tile: t,
            tx,
            ty,
            label: chestLabel,
            x: cx,
            y: cy,
          });
          continue;
        }
        if (t === 'apiary') {
          const season = getSeasonForDay(this.worldSave.day);
          const apiaryActive = SEASON_META[season].apiaryActive;
          const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
          const readyDay = this.worldSave.apiaryReadyDay?.[`${tx},${ty}`] ?? 0;
          const label = !apiaryActive
            ? 'Apiary (Winter Dormant)'
            : nowDay >= readyDay
              ? 'Harvest Apiary Honey'
              : 'Use Apiary Bench';
          consider({
            tile: t,
            tx,
            ty,
            label,
            x: cx,
            y: cy,
            stationKind: 'apiary',
          });
          continue;
        }
        if (t === 'hunting_trap') {
          const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
          const readyDay = this.worldSave.snareTrapReadyDay?.[`${tx},${ty}`] ?? 0;
          consider({
            tile: t,
            tx,
            ty,
            label: nowDay >= readyDay ? 'Collect Snare Catch' : 'Snare Trap (Armed)',
            x: cx,
            y: cy,
          });
          continue;
        }
        const label = labels[t];
        if (label) {
          consider({
            tile: t,
            tx,
            ty,
            label,
            x: cx,
            y: cy,
            stationKind: stationKinds.has(t as WorkstationKind) ? (t as WorkstationKind) : undefined,
          });
        }
      }
    }
    return best;
  }

  public getActiveNodes(): ResourceNode[] {
    if (this.currentZone.kind === 'dungeon') {
      return this.getActiveFloorMap()?.nodes ?? [];
    }
    if (this.currentZone.kind === 'overworld') {
      return this.nodes;
    }
    return [];
  }

  public getNearestWorkstation(): { kind: WorkstationKind; label: string; x: number; y: number } | null {
    const hit = this.getNearestInteractTile();
    if (!hit || !hit.stationKind) return null;
    return { kind: hit.stationKind, label: hit.label, x: hit.x, y: hit.y };
  }

  public handleInteract() {
    if (this.paused || this.isDead) return;
    // 1. Check nearest NPC or family child in current zone
    if (this.currentZone.kind === 'overworld' || this.currentZone.kind === 'interior') {
      const nearest = this.getNearestNpc(68);
      const nearestChild = this.currentZone.kind === 'overworld' ? this.getNearestChild(54) : null;
      if (nearestChild && (!nearest || Math.hypot(nearestChild.x - this.player.x, nearestChild.y - this.player.y) < Math.hypot(nearest.x - this.player.x, nearest.y - this.player.y))) {
        this.callbacks.onOpenChild?.(nearestChild);
        return;
      }
      if (nearest) {
        this.advanceQuestProgress('talk', 'any_npc', 1);
        this.callbacks.onOpenNpc(nearest);
        return;
      }
      if (nearestChild) {
        this.callbacks.onOpenChild?.(nearestChild);
        return;
      }
    }

    // 2. Check nearest Station, Door, Stairs, Dungeon Portal, Chest, or Deed Sign
    const inter = this.getNearestInteractTile();
    if (inter) {
      if (inter.stationKind) {
        if (
          this.isAnimalPlayer() &&
          inter.stationKind !== 'guild_board' &&
          inter.stationKind !== 'mirror' &&
          inter.stationKind !== 'beast_groomer'
        ) {
          this.spawnFloatingText(
            inter.x,
            inter.y - 18,
            'Wild animals use natural forage & Instinct Skills — no forged tools or stations!',
            '#e8a86b',
            0.95
          );
          return;
        }
        if (inter.tile === 'apiary') {
          const season = getSeasonForDay(this.worldSave.day);
          const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
          const readyDay = this.worldSave.apiaryReadyDay?.[`${inter.tx},${inter.ty}`] ?? 0;
          if (SEASON_META[season].apiaryActive && nowDay >= readyDay) {
            if (!this.worldSave.apiaryReadyDay) this.worldSave.apiaryReadyDay = {};
            this.worldSave.apiaryReadyDay[`${inter.tx},${inter.ty}`] = nowDay + 1.5;
            this.spawnDrop(inter.x, inter.y, 'honeycomb', 2);
            this.spawnDrop(inter.x, inter.y, 'beeswax', 1);
            this.grantProfessionXp('farming', 12);
            this.spawnParticles(inter.x, inter.y, '#f7d66d', 8, 50);
            this.spawnFloatingText(inter.x, inter.y - 18, '+2 Honeycomb & Beeswax!', '#f7d66d');
            sfx.catchFish();
            return;
          }
        }
        this.callbacks.onOpenWorkstation(inter.stationKind, { tx: inter.tx, ty: inter.ty });
        return;
      }
      if (inter.tile === 'hunting_trap') {
        const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
        const readyDay = this.worldSave.snareTrapReadyDay?.[`${inter.tx},${inter.ty}`] ?? 0;
        if (nowDay >= readyDay) {
          if (!this.worldSave.snareTrapReadyDay) this.worldSave.snareTrapReadyDay = {};
          this.worldSave.snareTrapReadyDay[`${inter.tx},${inter.ty}`] = nowDay + 1.1;
          const catchId = Math.random() < 0.62 ? 'hare_carcass' : 'fowl_carcass';
          this.spawnDrop(inter.x, inter.y, catchId, 1);
          this.spawnDrop(inter.x, inter.y, 'feathers', 1);
          this.grantProfessionXp('farming', 10);
          this.spawnParticles(inter.x, inter.y, '#d9a066', 6, 40);
          this.spawnFloatingText(inter.x, inter.y - 16, 'Snare Yielded Game!', '#f7d66d');
          sfx.catchFish();
        } else {
          this.spawnFloatingText(inter.x, inter.y - 16, 'Trap Armed — Check Later', '#b8b3a8', 0.9);
        }
        return;
      }
      if (inter.tile === 'deed_sign') {
        this.openDeedSignAt(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'stronghold_banner') {
        this.openStrongholdBannerAt(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'profession_sign') {
        const key = `${inter.tx},${inter.ty}`;
        if (this.tileOverrides.has(key)) {
          const presets: Array<{ title: string; profession: string }> = [
            { title: 'Guild Workshop', profession: 'Blacksmith & Forge' },
            { title: 'Mill & Bakery', profession: 'Miller' },
            { title: 'Lumber Camp', profession: 'Lumberjack' },
            { title: 'General Goods', profession: 'Merchant' },
            { title: 'Village Stables', profession: 'Stable Master' },
            { title: 'Alchemist Shop', profession: 'Alchemist' },
            { title: 'Town Farmstead', profession: 'Farmer' },
            { title: 'Butchery & Meats', profession: 'Butcher' },
            { title: "Hunter's Post", profession: 'Tracker' },
          ];
          const cur = this.signLabels.get(key);
          const curIdx = presets.findIndex((p) => p.title === cur?.title);
          const next = presets[(curIdx + 1) % presets.length];
          this.signLabels.set(key, next);
          this.spawnFloatingText(inter.x, inter.y - 18, `${next.title} (${next.profession})`, '#f7d66d', 1.0);
        } else {
          const info = this.signLabels.get(key);
          this.spawnFloatingText(
            inter.x,
            inter.y - 18,
            info ? `${info.title} · ${info.profession}` : 'Workshop Sign',
            '#f5efe4',
            1.0
          );
          if (info) {
            this.callbacks.onChronicle('Signpost', `${info.title} — ${info.profession}.`, 'system');
          }
        }
        return;
      }
      if (inter.tile === 'door') {
        if (this.currentZone.kind === 'interior') {
          this.exitToOverworld();
        } else {
          this.enterBuildingDoor(inter.tx, inter.ty);
        }
        return;
      }
      if (inter.tile === 'stairs_up') {
        this.useStairs('up', inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'stairs_down') {
        this.useStairs('down', inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'region_gate') {
        const gate = this.worldStore.gates.find((g) => g.tx === inter.tx && g.ty === inter.ty);
        if (gate) {
          this.travelToRegion(gate.targetRegionId, gate.targetGateId);
        } else {
          this.callbacks.onOpenAtlas?.();
        }
        return;
      }
      if (inter.tile === 'dungeon_entrance') {
        this.enterDungeonEntrance(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'dungeon_chest') {
        this.openDungeonChest(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'chest' || inter.tile === 'cupboard') {
        this.openRegularChest(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'bed' || inter.tile === 'bedroll') {
        this.sleepAtTile(inter.tx, inter.ty, inter.tile);
        return;
      }
      if (inter.tile === 'oak_bench' || inter.tile === 'oak_stool') {
        this.restOnBenchAt(inter.tx, inter.ty, inter.tile);
        return;
      }
    }

    // 2a. Board nearby boat OR disembark active boat (overworld only)
    if (this.currentZone.kind === 'overworld') {
      if (this.activeBoatId) {
        this.boardOrDisembarkBoat();
        return;
      }
      const nearBoat = this.getNearestBoat(108);
      if (nearBoat) {
        this.boardOrDisembarkBoat(nearBoat.id);
        return;
      }
    }

    // 2b. Check nearest owned WorldMount to mount/dismount (overworld only)
    if (this.currentZone.kind === 'overworld' && this.character.activeMount === 'none' && this.getNearestMount(64, true)) {
      this.toggleMount();
      return;
    }

    // 2c. Check nearest interactable animal (sheep/chicken/cat/pig)
    if (this.currentZone.kind === 'overworld') {
      const an = this.getNearestAnimal(54);
      if (an) {
        this.interactWithAnimal(an);
        return;
      }
    }

    // 3. Check nearby gate toggle or mature crop harvest
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        if (this.currentZone.kind === 'overworld') {
          const crop = this.crops.get(`${tx},${ty}`);
          if (crop && crop.stage >= 3) {
            this.harvestCrop(tx, ty, crop);
            return;
          }
        }
        const t = this.getTile(tx, ty);
        if (t === 'gate_closed') {
          this.setTileAndSync(tx, ty, 'gate_open', 120, 120);
          sfx.build();
          return;
        } else if (t === 'gate_open') {
          this.setTileAndSync(tx, ty, 'gate_closed', 120, 120);
          sfx.build();
          return;
        }
      }
    }
  }

  private harvestCrop(tx: number, ty: number, crop: CropPlot) {
    const key = `${tx},${ty}`;
    const isPlayerTilled = this.tileOverrides.get(key)?.playerBuilt === true;
    this.crops.delete(key);
    this.callbacks.onSyncCrop?.(crop, true);
    if (!isPlayerTilled && this.currentZone.kind === 'overworld') {
      const jur = this.getSettlementJurisdictionAt(tx, ty);
      if (jur && hasLawRule(jur.charter, 'crop_protection')) {
        const rep = this.character.factions[jur.charter.factionId] ?? 0;
        const exempt = LAW_STATUTE_DEFS.crop_protection.exemptRep ?? 40;
        if (rep < exempt) {
          this.recordSettlementCrime(jur.townName, 'crop_theft', {
            requireWitness: true,
            detail: `Harvested village-tended ${crop.type} inside ${jur.townName}`,
          });
        }
      }
    }
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const gatherBonus = Math.random() < (this.character.stats.gathering ?? 2) * 0.06 ? 1 : 0;
    if (crop.type === 'wheat') {
      this.spawnDrop(cx, cy, 'wheat_grain', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'wheat_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Grain!', '#f7d66d');
    } else if (crop.type === 'barley') {
      this.spawnDrop(cx, cy, 'barley_grain', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'barley_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Barley!', '#e3bf59');
    } else if (crop.type === 'hops') {
      this.spawnDrop(cx, cy, 'wild_hops', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'hops_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Hops!', '#8ed156');
    } else if (crop.type === 'chamomile') {
      this.spawnDrop(cx, cy, 'chamomile_herb', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'chamomile_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Chamomile!', '#f5f2e6');
    } else if (crop.type === 'sunroot') {
      this.spawnDrop(cx, cy, 'berries', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'sunroot_seed', 1);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Sunroot!', '#f7d66d');
    } else if (crop.type === 'nightshade') {
      this.spawnDrop(cx, cy, 'shadow_herb', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'nightshade_seed', 1);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Nightshade!', '#b678db');
    } else if (crop.type === 'flax') {
      this.spawnDrop(cx, cy, 'flax_fiber', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'flax_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Flax!', '#63a6c9');
    } else if (crop.type === 'cabbage') {
      this.spawnDrop(cx, cy, 'winter_cabbage', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'cabbage_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Cabbage!', '#7fb858');
    } else if (crop.type === 'garlic') {
      this.spawnDrop(cx, cy, 'garlic_bulb', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'garlic_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Garlic!', '#f2ead8');
    } else if (crop.type === 'poppy') {
      this.spawnDrop(cx, cy, 'crimson_poppy', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'poppy_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Poppy!', '#e05545');
    } else if (crop.type === 'mandrake') {
      this.spawnDrop(cx, cy, 'mandrake_root', 1 + gatherBonus);
      this.spawnDrop(cx, cy, 'mandrake_seed', 1);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Mandrake!', '#9b6bc7');
    } else {
      this.spawnDrop(cx, cy, 'wood', 5 + gatherBonus);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Timber!', '#9c6137');
    }
    this.grantProfessionXp('farming', 8);
    sfx.catchFish();
  }

  public getNearestNpc(maxDist = 64): WorldNPC | null {
    if (this.currentZone.kind === 'dungeon') return null;
    const isInterior = this.currentZone.kind === 'interior';
    let best: WorldNPC | null = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      if (npc.recruited || npc.dead) continue;
      if (isInterior) {
        if (npc.insideZoneId !== this.currentZone.id || (npc.insideFloor ?? 1) !== this.currentZone.floor) {
          continue;
        }
      } else {
        if (npc.insideZoneId) continue;
      }
      const d = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    // Also allow direct dialogue interaction (E) with recruited residents & married spouses
    for (const col of this.colonists) {
      if (isInterior) {
        const sameZone = col.insideZoneId === this.currentZone.id && (col.insideFloor ?? 1) === this.currentZone.floor;
        const followingInZone = getColonistStance(col) === 'follow_hero';
        if (!sameZone && !followingInZone) continue;
      } else {
        if (col.insideZoneId) continue;
      }
      const d = Math.hypot(col.x - this.player.x, col.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        const baseNpc = this.npcs.find((n) => n.id === col.id);
        if (baseNpc) {
          baseNpc.x = col.x;
          baseNpc.y = col.y;
          baseNpc.insideZoneId = col.insideZoneId ?? undefined;
          baseNpc.insideFloor = col.insideFloor;
          best = baseNpc;
        } else {
          const prof = col.profession && col.profession !== 'unassigned' ? col.profession : 'villager';
          best = {
            id: col.id,
            name: col.name,
            roleTitle:
              col.isSpouse
                ? `Spouse · ${SETTLEMENT_PROFESSION_LABELS[col.profession ?? 'unassigned']}`
                : SETTLEMENT_PROFESSION_LABELS[col.profession ?? 'unassigned'],
            x: col.x,
            y: col.y,
            homeTx: Math.floor(col.x / TILE_SIZE),
            homeTy: Math.floor(col.y / TILE_SIZE),
            spriteKey: col.spriteKey,
            faction: 'refugee',
            factionId: 'hearthwardens',
            persona: col.personalityProfile?.traits.join(', ') ?? 'Steadfast settler',
            occupation:
              prof === 'farmer' || prof === 'blacksmith' || prof === 'hunter' || prof === 'guard' || prof === 'merchant' || prof === 'carpenter'
                ? prof
                : 'villager',
            race: col.race ?? 'human',
            gender: col.gender,
            canTrade: col.profession === 'merchant',
            canRecruit: false,
            recruited: true,
            facing: col.facing,
            hp: col.hp,
            maxHp: col.maxHp,
          };
        }
      }
    }
    return best;
  }

  public getActiveHotbarSlot(): HotbarSlot {
    return this.character.hotbar[this.activeHotbarIndex] ?? null;
  }

  private isRepeatablePrimarySlot(slot: HotbarSlot): boolean {
    if (this.demolishMode || !slot) return true;
    if (slot.kind === 'weapon' || slot.kind === 'spell' || slot.kind === 'class_skill' || slot.kind === 'animal_skill') {
      return true;
    }
    if (slot.kind === 'item') {
      return (
        slot.itemId === 'axe' ||
        slot.itemId === 'pickaxe' ||
        slot.itemId === 'shovel' ||
        slot.itemId === 'sickle'
      );
    }
    return false;
  }

  public triggerPrimaryAction(worldX: number, worldY: number, shiftKey = false) {
    if (this.paused || this.isDead) return;
    if (this.timedAction && (this.timedAction.kind === 'sleep' || this.timedAction.kind === 'intimacy')) {
      return;
    }
    const slot = this.getActiveHotbarSlot();
    if (this.player.attackCooldown > 0 && this.isRepeatablePrimarySlot(slot)) {
      this.bufferedPrimaryActionTimer = 0.16;
      this.bufferedPrimaryActionShift = shiftKey;
      return;
    }
    const tx = Math.floor(worldX / TILE_SIZE);
    const ty = Math.floor(worldY / TILE_SIZE);
    const distToCursor = Math.hypot(worldX - this.player.x, worldY - this.player.y);

    if (this.demolishMode) {
      this.player.attackCooldown = 0.22;
      this.player.swingTimer = 0.14;
      this.player.swingDuration = 0.14;
      this.demolishStructureAt(tx, ty, { allowVandalism: shiftKey || this.keys.has('shift') });
      return;
    }

    if (slot && slot.kind === 'animal_skill') {
      const cd = this.animalSkillCooldowns[slot.skillId] ?? 0;
      if (cd <= 0) {
        const fired = this.performAnimalSkill(slot.skillId, worldX, worldY);
        if (!fired) {
          this.player.attackCooldown = Math.max(this.player.attackCooldown, 0.25);
        }
        return;
      }
      // Skill is on cooldown -> seamlessly fall through to equipped weapon's default attack
    }

    if (slot && slot.kind === 'class_skill') {
      const cd = this.classSkillCooldowns[slot.skillId] ?? 0;
      if (cd <= 0) {
        const fired = this.performClassSkill(slot.skillId, worldX, worldY);
        if (!fired) {
          this.player.attackCooldown = Math.max(this.player.attackCooldown, 0.25);
        }
        return;
      }
      // Skill is on cooldown -> seamlessly fall through to equipped weapon's default attack
    }

    // Handle Item Slot (Build / Tool / Seed / Food)
    if (slot && slot.kind === 'item') {
      const item = this.character.inventory.find((i) => i.id === slot.itemId);
      if (!item || item.count <= 0) return;

      // Consumable food/potion/primer/race-edible carcass or reagent
      if (item.category === 'consumable' || canRaceEatItem(this.character.race, item.id)) {
        this.useConsumableItem(item.id);
        return;
      }
      if (this.timedAction) {
        this.cancelTimedAction(false);
      }

      if (this.isAnimalPlayer()) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 22,
          'Wild beasts use natural fangs, claws & Forage [Z] — no forged tools or structures!',
          '#e8a86b',
          0.95
        );
        return;
      }

      // Hoe -> tend existing crop or till soil
      if (item.id === 'hoe' && distToCursor <= 115) {
        const existingCrop = this.crops.get(`${tx},${ty}`);
        if (existingCrop) {
          if (existingCrop.stage >= 3) {
            this.harvestCrop(tx, ty, existingCrop);
            return;
          }
          if (!existingCrop.watered) {
            existingCrop.watered = true;
            this.callbacks.onSyncCrop?.(existingCrop, false);
            sfx.catchFish();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#63a6c9', 7, 45);
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 8, 'Watered!', '#63a6c9');
            return;
          }
        }
        const t = this.getTile(tx, ty);
        if (
          t === 'grass' ||
          t === 'forest_floor' ||
          t === 'marsh' ||
          t === 'wildflower_turf' ||
          t === 'amber_turf' ||
          t === 'peat_bog'
        ) {
          this.setTileAndSync(tx, ty, 'tilled_soil', undefined, undefined, { playerBuilt: true });
          sfx.chopOrMine(false);
          this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#693c21', 6, 40);
        }
        return;
      }

      // Iron Spade -> clear snow, harvest clay banks, or dig trench / irrigation line
      if (item.id === 'shovel' && distToCursor <= 115) {
        const activeNodes = this.getActiveNodes();
        for (let i = activeNodes.length - 1; i >= 0; i--) {
          const node = activeNodes[i];
          if (node.type !== 'clay_bank') continue;
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 36) {
            this.player.attackCooldown = 0.34;
            this.player.swingTimer = 0.15;
            this.player.swingDuration = 0.15;
            this.hitResourceNode(i, 24 + (this.character.stats.gathering ?? 2) * 2, 'shovel');
            return;
          }
        }
        if (this.currentZone.kind === 'overworld') {
          if (this.worldStore.isSnowCoveredTile(tx, ty)) {
            this.player.attackCooldown = 0.24;
            this.player.swingTimer = 0.13;
            this.player.swingDuration = 0.13;
            this.worldStore.meltSnowAt(tx, ty);
            this.addItem('snowball', 1);
            sfx.chopOrMine(false);
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#d9eef8', 7, 50);
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 10, '+1 Snowball', '#c9ecff', 0.9);
            this.emitHud();
            return;
          }
          this.digTrenchAt(tx, ty);
        }
        return;
      }

      // Woodcutter's Axe -> fell oak, pine, birch, frost cedar, cypress, maple, apple & charred trees fast!
      if (item.id === 'axe' && distToCursor <= 76) {
        this.player.attackCooldown = 0.34;
        this.player.swingTimer = 0.16;
        this.player.swingDuration = 0.16;
        const activeNodes = this.getActiveNodes();
        let hitAny = false;
        for (let i = activeNodes.length - 1; i >= 0; i--) {
          const node = activeNodes[i];
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 36) {
            const isTree =
              node.type === 'oak_tree' ||
              node.type === 'pine_tree' ||
              node.type === 'ironwood_tree' ||
              node.type === 'marsh_willow' ||
              node.type === 'birch_tree' ||
              node.type === 'frost_cedar' ||
              node.type === 'cypress_tree' ||
              node.type === 'maple_tree' ||
              node.type === 'apple_tree' ||
              node.type === 'charred_oak';
            const gBonus = (this.character.stats.gathering ?? 2) * 1.5;
            this.hitResourceNode(i, Math.round((isTree ? 28 : 11) + gBonus), 'axe');
            hitAny = true;
            break;
          }
        }
        if (!hitAny && this.isTilePlayerBuilt(tx, ty) && isTileDemolishable(this.getTile(tx, ty), true)) {
          if (shiftKey || this.keys.has('shift')) {
            this.demolishStructureAt(tx, ty);
          } else {
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 8, 'Shift+Click or [X] to dismantle', '#f0cf7b', 0.8);
          }
        }
        return;
      }

      // Iron Pickaxe -> mine stone, copper, iron, silver & runestones fast!
      if (item.id === 'pickaxe' && distToCursor <= 76) {
        this.player.attackCooldown = 0.36;
        this.player.swingTimer = 0.16;
        this.player.swingDuration = 0.16;
        const activeNodes = this.getActiveNodes();
        let hitAny = false;
        for (let i = activeNodes.length - 1; i >= 0; i--) {
          const node = activeNodes[i];
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 36) {
            const isOre =
              node.type === 'stone_outcrop' ||
              node.type === 'copper_vein' ||
              node.type === 'iron_vein' ||
              node.type === 'silver_vein' ||
              node.type === 'runestone_vein' ||
              node.type === 'crypt_obelisk';
            const gBonus = (this.character.stats.gathering ?? 2) * 1.6;
            this.hitResourceNode(i, Math.round((isOre ? 32 : 11) + gBonus), 'pickaxe');
            hitAny = true;
            break;
          }
        }
        if (!hitAny && this.isTilePlayerBuilt(tx, ty) && isTileDemolishable(this.getTile(tx, ty), true)) {
          if (shiftKey || this.keys.has('shift')) {
            this.demolishStructureAt(tx, ty);
          } else {
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 8, 'Shift+Click or [X] to dismantle', '#f0cf7b', 0.8);
          }
        }
        return;
      }

      // Farming Sickle -> cleanly reap ripe crops and wild herbs
      if (item.id === 'sickle' && distToCursor <= 105) {
        this.player.attackCooldown = 0.26;
        this.player.swingTimer = 0.14;
        this.player.swingDuration = 0.14;
        sfx.swing(true);
        let reaped = false;
        if (this.currentZone.kind === 'overworld') {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const crop = this.crops.get(`${tx + dx},${ty + dy}`);
              if (crop && crop.stage >= 3) {
                this.harvestCrop(tx + dx, ty + dy, crop);
                reaped = true;
              }
            }
          }
        }
        const activeNodes = this.getActiveNodes();
        for (let i = activeNodes.length - 1; i >= 0; i--) {
          const node = activeNodes[i];
          if (
            node.type !== 'berry_bush' &&
            node.type !== 'sunleaf_herb' &&
            node.type !== 'shadow_herb' &&
            node.type !== 'mire_mushroom' &&
            node.type !== 'glowcap_shroom' &&
            node.type !== 'juniper_bush' &&
            node.type !== 'frostbloom_herb' &&
            node.type !== 'bog_lotus' &&
            node.type !== 'saffron_crocus' &&
            node.type !== 'ember_fern' &&
            node.type !== 'blood_thistle'
          ) {
            continue;
          }
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 44) {
            this.hitResourceNode(i, 99, 'weapon');
            this.grantProfessionXp('farming', 6);
            reaped = true;
            break;
          }
        }
        if (reaped) return;
      }

      // Field Repair Kit -> mend damaged walls/stations cleanly without raw resource stacks
      if (item.id === 'repair_kit' && distToCursor <= 95) {
        const hpObj = this.tileHp.get(`${tx},${ty}`);
        const tile = this.getTile(tx, ty);
        if (hpObj && hpObj.hp < hpObj.maxHp) {
          if (this.consumeItem('repair_kit', 1)) {
            const nextHp = Math.min(hpObj.maxHp, hpObj.hp + 160);
            this.syncTileHpState(tx, ty, tile, nextHp, hpObj.maxHp);
            this.grantProfessionXp('carpentry', 10);
            sfx.build();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#63e6be', 7, 45);
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE, 'Field Mended (+160 HP)', '#63e6be');
            this.emitHud();
          }
        } else {
          this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE, 'Target Structure Intact', '#b8b3a8', 0.85);
        }
        return;
      }

      // Mason Repair Hammer -> repair damaged walls, gates, towers using matching materials
      if (item.id === 'repair_hammer' && distToCursor <= 95) {
        this.player.attackCooldown = 0.35;
        const hpObj = this.tileHp.get(`${tx},${ty}`);
        const tile = this.getTile(tx, ty);
        if (hpObj && hpObj.hp < hpObj.maxHp) {
          const cost = getStructureRepairCost(tile);
          if (this.consumeItem(cost.itemId, cost.count)) {
            const nextHp = Math.min(hpObj.maxHp, hpObj.hp + cost.repairAmount);
            this.syncTileHpState(tx, ty, tile, nextHp, hpObj.maxHp);
            this.grantProfessionXp('carpentry', 8);
            sfx.build();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#f7d66d', 6, 45);
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE, `Repaired (-1 ${cost.label})`, '#63e6be');
            this.emitHud();
          } else {
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE, `Need ${cost.count} ${cost.label}`, '#e05545', 0.85);
          }
        }
        return;
      }

      // Fishing rod -> fish water
      if (item.id === 'fishing_rod' && distToCursor <= 145) {
        if (this.getTile(tx, ty) === 'water') {
          this.callbacks.onStartFishing();
          return;
        }
      }

      // Seed -> plant on tilled soil
      if (item.cropToPlant && distToCursor <= 115) {
        if (this.getTile(tx, ty) === 'tilled_soil' && !this.crops.has(`${tx},${ty}`)) {
          if (this.consumeItem(item.id, 1)) {
            const crop: CropPlot = {
              tx,
              ty,
              type: item.cropToPlant,
              stage: 0,
              growthProgress: 0,
              watered: this.worldSave.weather === 'rain' || this.isTileIrrigated(tx, ty),
            };
            this.crops.set(`${tx},${ty}`, crop);
            this.callbacks.onSyncCrop?.(crop, false);
            sfx.build();
            this.emitHud();
          }
        }
        return;
      }

      // Launch boat into coastal sea, river water, or beside a wharf
      if (isBoatInventoryItemId(item.id) && distToCursor <= 165) {
        this.deployBoatItem(item.id, tx, ty);
        return;
      }

      // Structure / path / bridge placement
      if (item.tileToPlace && distToCursor <= 165) {
        if (this.canPlaceStructureAt(tx, ty, item.tileToPlace)) {
          if (this.consumeItem(item.id, 1)) {
            const hp = STRUCTURE_HP[item.tileToPlace] ?? 100;
            this.setTileAndSync(tx, ty, item.tileToPlace, hp, hp, {
              playerBuilt: true,
              preserveUnderlay: true,
            });
            if (item.tileToPlace === 'hunting_trap') {
              if (!this.worldSave.snareTrapReadyDay) this.worldSave.snareTrapReadyDay = {};
              this.worldSave.snareTrapReadyDay[`${tx},${ty}`] = this.worldSave.day + this.worldSave.timeOfDay + 0.85;
            } else if (item.tileToPlace === 'apiary') {
              if (!this.worldSave.apiaryReadyDay) this.worldSave.apiaryReadyDay = {};
              this.worldSave.apiaryReadyDay[`${tx},${ty}`] = this.worldSave.day + this.worldSave.timeOfDay + 1.0;
            }
            this.advanceQuestProgress('build', item.tileToPlace, 1);
            sfx.build();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#cfa16b', 7, 50);

            if (item.tileToPlace === 'stronghold_banner') {
              this.openStrongholdBannerAt(tx, ty);
            }

            // Settlement Law: Chartered Building Permit check (overworld inside town bounds)
            if (this.currentZone.kind === 'overworld' && this.lawMinorWarnCooldown <= 0) {
              const jur = this.getSettlementJurisdictionAt(tx, ty);
              if (jur && hasLawRule(jur.charter, 'no_unauthorized_building')) {
                const rep = this.character.factions[jur.charter.factionId] ?? 0;
                const exempt = LAW_STATUTE_DEFS.no_unauthorized_building.exemptRep ?? 20;
                const nearPlayerStronghold = Boolean(this.isTileClaimedByPlayer(tx, ty));
                if (rep < exempt && !nearPlayerStronghold) {
                  const res = this.recordSettlementCrime(jur.townName, 'unauthorized_building', {
                    requireWitness: true,
                    detail: `Built ${item.name} inside ${jur.townName} without permit (requires Rep ≥ ${exempt})`,
                  });
                  if (res.recorded) this.lawMinorWarnCooldown = 8;
                }
              }
            }
            this.emitHud();
          }
        }
        return;
      }
    }

    // Handle Spell Slot
    if (slot && slot.kind === 'spell') {
      if (this.isAnimalPlayer()) {
        this.spawnFloatingText(this.player.x, this.player.y - 22, 'Wild animals cannot cast spells — use Instinct Skills!', '#e8a86b', 0.95);
        return;
      }
      const spell = this.character.spells.find((s) => s.id === slot.refId);
      if (spell) {
        this.castSpell(spell, worldX, worldY);
      }
      return;
    }

    // Handle Weapon Slot (or default equipped weapon, including when a selected skill is on cooldown)
    const weapon =
      slot && slot.kind === 'weapon'
        ? this.character.weapons.find((w) => w.id === slot.refId)
        : this.character.weapons.find((w) => w.id === this.character.equippedWeaponId) ??
          (this.isAnimalPlayer()
            ? this.character.weapons.find((w) => w.id.startsWith('w_natural_'))
            : undefined);

    if (weapon) {
      if (this.isAnimalPlayer() && !weapon.id.startsWith('w_natural_')) {
        this.spawnFloatingText(this.player.x, this.player.y - 22, 'Animal form fights with natural limbs only!', '#e8a86b', 0.95);
        return;
      }
      this.performWeaponAttack(weapon, worldX, worldY);
    }
  }

  private isTileIrrigated(tx: number, ty: number): boolean {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.hypot(dx, dy) > 2.5) continue;
        const t = this.getTile(tx + dx, ty + dy);
        if (t === 'water' || t === 'irrigated_trench') return true;
      }
    }
    return false;
  }

  private digTrenchAt(tx: number, ty: number) {
    const cur = this.getTile(tx, ty);
    const diggable =
      cur === 'grass' ||
      cur === 'forest_floor' ||
      cur === 'stone_ground' ||
      cur === 'marsh' ||
      cur === 'dirt_path' ||
      cur === 'tilled_soil' ||
      cur === 'ruin_floor' ||
      cur === 'wildflower_turf' ||
      cur === 'amber_turf' ||
      cur === 'limestone_ground' ||
      cur === 'alpine_slate' ||
      cur === 'moss_stone' ||
      cur === 'peat_bog' ||
      cur === 'ash_sand' ||
      cur === 'basalt_ground';
    if (!diggable) return;
    if (this.nodes.some((n) => n.tx === tx && n.ty === ty)) return;

    this.player.attackCooldown = 0.28;
    this.player.swingTimer = 0.14;
    this.player.swingDuration = 0.14;
    sfx.chopOrMine(false);
    this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#5c4938', 7, 45);

    this.setTileAndSync(tx, ty, 'trench', undefined, undefined, { playerBuilt: true });

    // Check if any orthogonal neighbor is water or irrigated_trench; if so, BFS flood connected trenches
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let touchesWater = false;
    for (const [dx, dy] of dirs) {
      const nt = this.getTile(tx + dx, ty + dy);
      if (nt === 'water' || nt === 'irrigated_trench') {
        touchesWater = true;
        break;
      }
    }

    if (touchesWater) {
      const queue: Array<[number, number]> = [[tx, ty]];
      const visited = new Set<string>([`${tx},${ty}`]);
      let flooded = 0;
      while (queue.length > 0 && flooded < 120) {
        const [cx, cy] = queue.shift()!;
        if (this.getTile(cx, cy) === 'trench') {
          this.setTileAndSync(cx, cy, 'irrigated_trench');
          flooded += 1;
          for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            const k = `${nx},${ny}`;
            if (!visited.has(k) && this.getTile(nx, ny) === 'trench') {
              visited.add(k);
              queue.push([nx, ny]);
            }
          }
        }
      }
      if (flooded > 0) {
        this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 8, 'Irrigation Flooded!', '#63a6c9', 0.95);
      }
    } else {
      this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 8, 'Trench Dug', '#b8b3a8', 0.85);
    }
  }

  public canPlaceStructureAt(tx: number, ty: number, tileToPlace?: TileType): boolean {
    if (this.currentZone.kind === 'dungeon') return false;
    const t = this.getTile(tx, ty);
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    if (this.currentZone.kind === 'interior') {
      if (
        tileToPlace === 'stronghold_banner' ||
        tileToPlace === 'wood_palisade' ||
        tileToPlace === 'campfire' ||
        tileToPlace === 'apiary' ||
        tileToPlace === 'hunting_trap'
      ) {
        return false;
      }
      const fm = this.getActiveFloorMap();
      if (!fm || tx <= 0 || ty <= 0 || tx >= fm.width - 1 || ty >= fm.height - 1) return false;
      if (
        t === 'door' ||
        t === 'stairs_up' ||
        t === 'stairs_down' ||
        t === 'wood_wall' ||
        t === 'wood_palisade' ||
        t === 'stone_wall' ||
        t === 'brick_wall'
      ) {
        return false;
      }
      if (tx === ptx && ty === pty) return false;
      return true;
    }
    if (tileToPlace === 'wood_bridge') {
      return (
        t === 'water' ||
        t === 'marsh' ||
        t === 'peat_bog' ||
        t === 'frost_marsh' ||
        t === 'ice_sheet' ||
        t === 'trench' ||
        t === 'irrigated_trench'
      );
    }
    if (tileToPlace === 'dirt_path' || tileToPlace === 'cobble_path') {
      if (
        t === 'water' ||
        t === 'deep_ocean' ||
        t === 'dock_plank' ||
        t === 'mooring_post' ||
        t === 'hearth' ||
        t === 'campfire' ||
        t === 'wood_wall' ||
        t === 'wood_palisade' ||
        t === 'stone_wall' ||
        t === 'brick_wall' ||
        t === 'watchtower' ||
        t === 'region_gate'
      ) {
        return false;
      }
      return !this.nodes.some((n) => n.tx === tx && n.ty === ty);
    }
    if (
      t === 'water' ||
      t === 'trench' ||
      t === 'irrigated_trench' ||
      t === 'hearth' ||
      t === 'campfire' ||
      t === 'wood_wall' ||
      t === 'wood_palisade' ||
      t === 'stone_wall' ||
      t === 'brick_wall' ||
      t === 'watchtower' ||
      t === 'town_gate' ||
      t === 'region_gate' ||
      t === 'dungeon_entrance'
    ) {
      return false;
    }
    if (tx === ptx && ty === pty) return false;
    return !this.nodes.some((n) => n.tx === tx && n.ty === ty);
  }

  public castSpell(spell: SpellDef, worldX: number, worldY: number) {
    if (this.isAnimalPlayer()) {
      this.spawnFloatingText(this.player.x, this.player.y - 20, 'Wild beasts cannot weave magic — use Instinct Skills!', '#e8a86b', 0.95);
      return;
    }
    if (this.player.attackCooldown > 0) return;
    const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
    const talent = this.getClassTalentBonuses();
    const buffBonuses = aggregateSurvivalBuffBonuses(this.survivalBuffs);
    const actualManaCost = Math.max(
      1,
      Math.round(spell.manaCost * oath.spellManaCostMult * talent.spellManaCostMult * buffBonuses.spellManaCostMult)
    );
    if (this.player.mana < actualManaCost) {
      this.spawnFloatingText(this.player.x, this.player.y - 20, 'Low Mana', '#63a6c9', 0.9);
      return;
    }
    this.player.mana -= actualManaCost;
    this.player.attackCooldown = Math.max(0.18, 0.42 / talent.spellAttackSpeedMult);
    this.player.swingTimer = 0.18;
    this.player.swingDuration = 0.18;
    this.character.combatStyle.spellCasts += 1;
    this.checkSettlementOpenMagicLaw();

    const eff = this.getEffectiveStats();
    const angle = Math.atan2(worldY - this.player.y, worldX - this.player.x);
    const elemColor =
      spell.element === 'fire'
        ? '#f29d38'
        : spell.element === 'frost'
          ? '#63a6c9'
          : spell.element === 'shadow'
            ? '#b678db'
            : '#f7d66d';
    const rainDampen =
      spell.element === 'fire' && this.worldSave.weather === 'rain' && !talent.ignoreFireRainPenalty ? 0.85 : 1;
    const arcanaBonus = 1 + (eff.arcana - 10) * 0.045;
    const spellCritRoll = talent.spellCritChance + talent.critChance + buffBonuses.critChanceBonus;
    const isSpellCrit = spellCritRoll > 0 && Math.random() < spellCritRoll;
    const spellCritMult = isSpellCrit ? 1.75 + talent.critMultBonus : 1;
    const dmg = Math.round(
      spell.damage * arcanaBonus * rainDampen * oath.spellDamageMult * talent.spellDamageMult * spellCritMult
    );
    if (isSpellCrit) {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'ARCANE SURGE!', '#ffe066', 0.9);
    }

    const spawnProj = (ang: number, orbitAngle?: number) => {
      this.projectiles.push({
        id: `pr_${Math.random()}`,
        kind: 'spell',
        owner: 'player',
        x: this.player.x + Math.cos(ang) * 14,
        y: this.player.y + Math.sin(ang) * 14,
        vx: Math.cos(ang) * spell.speed,
        vy: Math.sin(ang) * spell.speed,
        damage: dmg,
        radius: 8,
        life: spell.range / Math.max(100, spell.speed),
        maxLife: spell.range / Math.max(100, spell.speed),
        color: elemColor,
        element: spell.element,
        modifiers: spell.modifiers,
        sprite: spell.sprite,
        piercedIds: [],
        bouncesLeft: spell.modifiers.includes('ricochet') ? 2 : 0,
        orbitAngle,
        orbitRadius: orbitAngle !== undefined ? 48 : undefined,
      });
    };

    if (spell.delivery === 'bolt') {
      spawnProj(angle);
    } else if (spell.delivery === 'spread') {
      spawnProj(angle - 0.22);
      spawnProj(angle);
      spawnProj(angle + 0.22);
    } else if (spell.delivery === 'nova') {
      for (let i = 0; i < 8; i++) {
        spawnProj((Math.PI * 2 * i) / 8);
      }
    } else if (spell.delivery === 'orbit') {
      for (let i = 0; i < 3; i++) {
        spawnProj(angle, (Math.PI * 2 * i) / 3);
      }
    }

    sfx.spell(spell.element);
    this.emitPlayerNoise(155, 1.8);
  }

  private performWeaponAttack(weapon: CharacterSave['weapons'][number], worldX: number, worldY: number) {
    if (this.player.attackCooldown > 0) return;
    const talent = this.getClassTalentBonuses();
    const buffBonuses = aggregateSurvivalBuffBonuses(this.survivalBuffs);
    const stamCost = Math.max(2, Math.round(weapon.staminaCost * talent.weaponStaminaCostMult));
    if (this.player.stamina < stamCost) return;

    const eff = this.getEffectiveStats();
    const offhand =
      !isTwoHandedWeapon(weapon) &&
      canDualWieldWeapon(weapon) &&
      !this.character.equippedShieldId &&
      this.character.equippedOffhandWeaponId
        ? this.character.weapons.find((w) => w.id === this.character.equippedOffhandWeaponId)
        : undefined;
    const isDual = Boolean(offhand && canDualWieldWeapon(offhand));
    const isRangedWep = weapon.kind === 'bow' || weapon.kind === 'crossbow';
    const hasteMult = isRangedWep ? talent.rangedAttackSpeedMult : talent.meleeAttackSpeedMult;

    this.player.stamina -= stamCost;
    this.player.attackCooldown = Math.max(0.14, ((1 / weapon.speed) * (isDual ? 0.8 : 1)) / hasteMult);
    this.player.swingDuration = Math.min(0.24, 0.85 / (weapon.speed * hasteMult));
    this.player.swingTimer = this.player.swingDuration;

    const angle = Math.atan2(worldY - this.player.y, worldX - this.player.x);
    this.player.aimAngle = angle;
    this.checkSettlementOpenBladeLaw();

    // Bow fires arrow projectile
    if (weapon.kind === 'bow') {
      const saveAmmo = talent.arrowConserveChance > 0 && Math.random() < talent.arrowConserveChance;
      const hasArrow = this.character.inventory.some((i) => i.id === 'arrow_bundle' && i.count > 0);
      if (!hasArrow) {
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Out of Arrows!', '#e05545', 0.9);
        return;
      }
      if (!saveAmmo) this.consumeItem('arrow_bundle', 1);
      this.character.combatStyle.bowShots += 1;
      const agiBonus = 1 + (eff.agility - 10) * 0.04;
      const isStealthCrit = this.player.stealthing;
      const isCrit =
        isStealthCrit || Math.random() < talent.critChance + talent.rangedCritChance + buffBonuses.critChanceBonus;
      const cMult = isCrit
        ? weapon.critMultiplier + talent.critMultBonus + talent.rangedCritMultBonus
        : 1;
      const openerBonus = isStealthCrit ? 1 + talent.stealthOpeningBonus : 1;
      if (isStealthCrit && talent.stealthOpeningStamRefund > 0) {
        this.player.stamina = Math.min(
          this.character.stats.maxStamina,
          this.player.stamina + talent.stealthOpeningStamRefund
        );
      }
      const dmg = Math.round(
        weapon.damage * agiBonus * buffBonuses.weaponDamageMult * talent.rangedDamageMult * openerBonus * cMult
      );
      const speedPx = 430 * talent.arrowVelocityMult;
      const doesPierce = talent.arrowPierceChance > 0 && Math.random() < talent.arrowPierceChance;
      this.projectiles.push({
        id: `arr_${Math.random()}`,
        kind: isCrit ? 'crit_arrow' : 'arrow',
        owner: 'player',
        x: this.player.x + Math.cos(angle) * 14,
        y: this.player.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speedPx,
        vy: Math.sin(angle) * speedPx,
        damage: dmg,
        radius: 4,
        life: 0.85,
        maxLife: 0.85,
        color: isCrit ? '#f7d66d' : '#e8e6e1',
        modifiers: doesPierce ? ['piercing'] : undefined,
        piercedIds: [],
        bouncesLeft: 0,
      });
      sfx.bowRelease();
      this.emitPlayerNoise(105, 1.3);
      return;
    }

    // Crossbow fires heavy piercing steel bolt
    if (weapon.kind === 'crossbow') {
      const saveAmmo = talent.arrowConserveChance > 0 && Math.random() < talent.arrowConserveChance;
      const hasBolt = this.character.inventory.some((i) => i.id === 'bolt_bundle' && i.count > 0);
      if (!hasBolt) {
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Out of Bolts!', '#e05545', 0.9);
        return;
      }
      if (!saveAmmo) this.consumeItem('bolt_bundle', 1);
      this.character.combatStyle.bowShots += 1;
      const agiBonus = 1 + (eff.agility - 10) * 0.035;
      const isStealthCrit = this.player.stealthing;
      const isCrit =
        isStealthCrit || Math.random() < talent.critChance + talent.rangedCritChance + buffBonuses.critChanceBonus;
      const cMult = isCrit
        ? weapon.critMultiplier + talent.critMultBonus + talent.rangedCritMultBonus
        : 1;
      const openerBonus = isStealthCrit ? 1 + talent.stealthOpeningBonus : 1;
      const dmg = Math.round(
        weapon.damage * agiBonus * buffBonuses.weaponDamageMult * talent.rangedDamageMult * openerBonus * cMult
      );
      const speedPx = 560 * talent.arrowVelocityMult;
      this.projectiles.push({
        id: `blt_${Math.random()}`,
        kind: isCrit ? 'crit_bolt' : 'bolt',
        owner: 'player',
        x: this.player.x + Math.cos(angle) * 14,
        y: this.player.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speedPx,
        vy: Math.sin(angle) * speedPx,
        damage: dmg,
        radius: 4.5,
        life: 0.78,
        maxLife: 0.78,
        color: isCrit ? '#f7d66d' : '#b4c2d4',
        modifiers: ['piercing'],
        piercedIds: [],
        bouncesLeft: 0,
      });
      sfx.bowRelease();
      this.emitPlayerNoise(140, 1.6);
      return;
    }

    // Melee strike across remaining 7 melee/arcane kinds (+ offhand dual-wield bonus!)
    sfx.swing(weapon.kind === 'dagger' || weapon.kind === 'knuckles');
    this.emitPlayerNoise(130, 1.5);
    if (!this.player.blocking && this.character.activeMount === 'none') {
      this.tryMoveEntity(this.player, Math.cos(angle) * 6, Math.sin(angle) * 6, 10);
    }
    const mightBonus = 1 + (eff.might - 10) * 0.045;
    const offhandDmgBonus = isDual && offhand ? offhand.damage * 0.45 : 0;
    const arc =
      weapon.kind === 'axe'
        ? 1.35
        : weapon.kind === 'sword'
          ? 1.25
          : weapon.kind === 'mace'
            ? 1.15
            : weapon.kind === 'spear'
              ? 0.55
              : 0.95;
    const reachDist = weapon.kind === 'spear' ? weapon.range + 16 : weapon.range + 14;
    const isAxeCleave = weapon.kind === 'axe' || (isDual && offhand?.kind === 'axe');

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      const dx = en.x - this.player.x;
      const dy = en.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reachDist) {
        const angDiff = Math.abs(
          Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle))
        );
        if (angDiff <= arc || dist < 24) {
          const angFromEnemyToPlayer = Math.atan2(this.player.y - en.y, this.player.x - en.x);
          const enemyLook = en.lookAngle ?? (en.facing >= 0 ? 0 : Math.PI);
          const isFlankStrike = Math.abs(angleDiff(angFromEnemyToPlayer, enemyLook)) > 2.0;
          const isBackstab = this.player.stealthing || (isFlankStrike && en.staggerTimer <= 0 && (weapon.kind === 'dagger' || weapon.kind === 'knuckles'));
          if (weapon.kind === 'dagger' || weapon.kind === 'knuckles' || isBackstab) {
            this.character.combatStyle.daggerStealthHits += 1;
          } else {
            this.character.combatStyle.bladeHits += 1;
          }
          const armorBreaker =
            isAxeCleave &&
            (en.kind === 'crypt_knight' ||
              en.kind === 'bone_golem' ||
              en.kind === 'frost_wyvern' ||
              en.kind === 'forest_dryad')
              ? 1.25
              : 1;
          const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
          const naturalLvBonus = weapon.id.startsWith('w_natural_')
            ? Math.max(0, this.character.stats.level - 1) * 3
            : 0;
          const heavyOathMult =
            weapon.kind === 'axe' || weapon.kind === 'mace' ? oath.heavyMeleeMult : 1;
          const stealthOathMult = isBackstab ? oath.stealthDamageMult : 1;
          const flankBonus = !isBackstab && isFlankStrike ? 1.2 : 1;
          const rolledCrit =
            !isBackstab &&
            talent.critChance + buffBonuses.critChanceBonus > 0 &&
            Math.random() < talent.critChance + buffBonuses.critChanceBonus;
          const isCritHit = isBackstab || rolledCrit;
          const critMult = isCritHit
            ? weapon.critMultiplier + (isDual && offhand?.kind === 'dagger' ? 0.25 : 0) + talent.critMultBonus
            : 1;
          const execMult =
            talent.executeBonusMult > 0 && en.hp / Math.max(1, en.maxHp) < 0.4
              ? 1 + talent.executeBonusMult
              : 1;
          const armorBossMult =
            talent.armorPierceBonus > 0 &&
            (en.isBoss ||
              en.isElite ||
              en.kind === 'crypt_knight' ||
              en.kind === 'bone_golem' ||
              en.kind === 'frost_wyvern')
              ? 1 + talent.armorPierceBonus
              : 1;
          const poisonMult = 1 + talent.poisonMeleeBonus;
          const ambushMult = isBackstab ? 1 + talent.stealthOpeningBonus : 1;
          const dmg = Math.round(
            (weapon.damage + naturalLvBonus + offhandDmgBonus) *
              mightBonus *
              buffBonuses.weaponDamageMult *
              talent.meleeDamageMult *
              armorBreaker *
              armorBossMult *
              heavyOathMult *
              stealthOathMult *
              ambushMult *
              poisonMult *
              execMult *
              flankBonus *
              critMult
          );
          const knockForce = weapon.kind === 'mace' ? 170 : weapon.kind === 'axe' ? 140 : 115;
          if (weapon.kind === 'mace' || (isDual && offhand?.kind === 'mace')) {
            en.staggerTimer = Math.max(en.staggerTimer, 0.55);
          }
          if (isBackstab && talent.stealthOpeningStamRefund > 0) {
            this.player.stamina = Math.min(
              this.character.stats.maxStamina,
              this.player.stamina + talent.stealthOpeningStamRefund
            );
          }
          if (talent.lifestealPct > 0 && dmg > 0) {
            const leech = Math.max(1, Math.round(dmg * talent.lifestealPct));
            this.player.hp = Math.min(eff.maxHp, this.player.hp + leech);
          }
          this.damageEnemy(
            en,
            dmg,
            isCritHit,
            Math.cos(angle) * knockForce,
            Math.sin(angle) * knockForce,
            'player',
            {
              isArmorBreaker: isAxeCleave,
              attackerX: this.player.x,
              attackerY: this.player.y,
            }
          );
        }
      }
    }

    // Check melee hits against overworld non-patron villagers/Elders (or active honor duelists) & animals
    if (this.currentZone.kind === 'overworld' || this.activeDuel) {
      for (const npc of this.npcs) {
        const isDuelTarget = this.activeDuel?.npcId === npc.id;
        if (!isDuelTarget && (this.currentZone.kind !== 'overworld' || npc.recruited || npc.dead || npc.insideZoneId || npc.faction === 'patron')) {
          continue;
        }
        if (isDuelTarget && npc.insideZoneId !== (this.currentZone.kind === 'interior' ? this.currentZone.id : undefined)) {
          continue;
        }
        const dx = npc.x - this.player.x;
        const dy = npc.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= reachDist) {
          const angDiff = Math.abs(
            Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle))
          );
          if (angDiff <= arc || dist < 24) {
            const isBackstab = !isDuelTarget && this.player.stealthing;
            const dmg = Math.round((weapon.damage + offhandDmgBonus) * mightBonus * (isBackstab ? weapon.critMultiplier : 1));
            this.damageNpc(npc, dmg, isBackstab);
          }
        }
      }
    }
    if (this.currentZone.kind === 'overworld') {
      for (let ai = this.animals.length - 1; ai >= 0; ai--) {
        const an = this.animals[ai];
        if (an.dead) continue;
        const dx = an.x - this.player.x;
        const dy = an.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= reachDist) {
          const angDiff = Math.abs(
            Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle))
          );
          if (angDiff <= arc || dist < 24) {
            const dmg = Math.round((weapon.damage + offhandDmgBonus) * mightBonus);
            this.damageAnimal(an, dmg, { kind: 'player' });
          }
        }
      }
    }

    // Harvest resource nodes within melee reach (overworld & underground mines/quarries)
    if (this.currentZone.kind === 'overworld' || this.currentZone.kind === 'dungeon') {
      const reach = Math.max(46, weapon.range + 6);
      const activeNodes = this.getActiveNodes();
      for (let i = activeNodes.length - 1; i >= 0; i--) {
        const node = activeNodes[i];
        const nx = node.tx * TILE_SIZE + 16;
        const ny = node.ty * TILE_SIZE + 16;
        if (Math.hypot(nx - this.player.x, ny - this.player.y) <= reach && Math.hypot(nx - worldX, ny - worldY) <= 44) {
          this.hitResourceNode(i, Math.round(weapon.damage * 0.65), 'weapon');
          break;
        }
      }
    }
  }

  private hitResourceNode(index: number, dmg: number, usedTool: 'axe' | 'pickaxe' | 'shovel' | 'weapon' = 'weapon') {
    const activeNodes = this.getActiveNodes();
    const node = activeNodes[index];
    if (!node) return;
    const isStone =
      node.type === 'stone_outcrop' ||
      node.type === 'copper_vein' ||
      node.type === 'iron_vein' ||
      node.type === 'silver_vein' ||
      node.type === 'runestone_vein' ||
      node.type === 'crypt_obelisk';
    const isClay = node.type === 'clay_bank';
    const isSoftFlora =
      node.type === 'berry_bush' ||
      node.type === 'sunleaf_herb' ||
      node.type === 'shadow_herb' ||
      node.type === 'mire_mushroom' ||
      node.type === 'glowcap_shroom' ||
      node.type === 'juniper_bush' ||
      node.type === 'frostbloom_herb' ||
      node.type === 'bog_lotus' ||
      node.type === 'saffron_crocus' ||
      node.type === 'ember_fern' ||
      node.type === 'blood_thistle';

    const gatherSkill = this.character.stats.gathering ?? 2;
    let finalDmg = dmg + (usedTool === 'weapon' ? Math.round(gatherSkill * 0.9) : 0);
    if (isStone && usedTool !== 'pickaxe') {
      finalDmg = Math.max(4, Math.round(finalDmg * 0.48));
      if (node.type === 'iron_vein' || node.type === 'silver_vein' || node.type === 'runestone_vein') {
        this.spawnFloatingText(node.tx * TILE_SIZE + 16, node.ty * TILE_SIZE - 8, 'Pickaxe faster!', '#9fa4b5', 0.8);
      }
    } else if (isClay && usedTool !== 'shovel' && usedTool !== 'pickaxe') {
      finalDmg = Math.max(5, Math.round(finalDmg * 0.65));
    } else if (isSoftFlora) {
      finalDmg = Math.max(finalDmg, node.hp);
    }

    node.hp -= finalDmg;
    node.hitFlash = 0.14;
    sfx.chopOrMine(isStone);
    this.emitPlayerNoise(isStone ? 165 : 135, 1.5);
    this.spawnParticles(
      node.tx * TILE_SIZE + 16,
      node.ty * TILE_SIZE + 16,
      isStone ? '#9aa0b0' : isClay ? '#b86c4d' : isSoftFlora ? '#63e6be' : '#8a522e',
      6,
      70
    );

    if (node.hp <= 0) {
      activeNodes.splice(index, 1);
      if (this.currentZone.kind === 'overworld') {
        const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
        const regenDays = isSoftFlora
          ? 1.35
          : isClay ||
              node.type === 'marsh_willow' ||
              node.type === 'oak_tree' ||
              node.type === 'pine_tree' ||
              node.type === 'birch_tree' ||
              node.type === 'apple_tree' ||
              node.type === 'maple_tree' ||
              node.type === 'cypress_tree'
            ? 2.1
            : node.type === 'stone_outcrop' ||
                node.type === 'copper_vein' ||
                node.type === 'ironwood_tree' ||
                node.type === 'frost_cedar' ||
                node.type === 'charred_oak'
              ? 2.8
              : node.type === 'iron_vein'
                ? 3.5
                : node.type === 'silver_vein'
                  ? 4.5
                  : 5.5;
        const readyDay = nowDay + regenDays;
        this.worldStore.depletedNodes.set(node.id, readyDay);
        this.worldStore.nodeMap.delete(`${node.tx},${node.ty}`);
        this.callbacks.onDepleteNode?.({ nodeId: node.id, tx: node.tx, ty: node.ty, readyDay });
        // Settlement Law: Protected Timber & Ore Charter
        if (!isSoftFlora) {
          const jur = this.getSettlementJurisdictionAt(node.tx, node.ty);
          if (jur && hasLawRule(jur.charter, 'no_logging_mining')) {
            const rep = this.character.factions[jur.charter.factionId] ?? 0;
            const exempt = LAW_STATUTE_DEFS.no_logging_mining.exemptRep ?? 30;
            if (rep < exempt) {
              this.recordSettlementCrime(jur.townName, 'illegal_logging_mining', {
                requireWitness: true,
                detail: `${isStone ? 'Mined' : 'Felled'} ${node.type.replace(/_/g, ' ')} inside ${jur.townName} borders`,
              });
            }
          }
        }
      }

      const nx = node.tx * TILE_SIZE + 16;
      const ny = node.ty * TILE_SIZE + 16;
      const quality = node.quality ?? 'standard';
      const qualMult = quality === 'pristine' ? 1.85 : quality === 'rich' ? 1.45 : quality === 'poor' ? 0.75 : 1.0;
      const sizeMult =
        node.sizeVariant === 'ancient'
          ? 1.75
          : node.sizeVariant === 'tall'
            ? 1.35
            : node.sizeVariant === 'sapling'
              ? 0.7
              : 1.0;
      const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
      const oathYieldMult = isStone
        ? oath.miningYieldMult
        : isSoftFlora || usedTool === 'axe'
          ? oath.herbWoodYieldMult
          : 1;
      const skillBonus = Math.random() < gatherSkill * 0.065 ? 1 : 0;
      const rareChance = 0.08 + gatherSkill * 0.025 + (quality === 'pristine' ? 0.18 : quality === 'rich' ? 0.08 : 0);
      const scaleAmt = (base: number) =>
        Math.max(1, Math.round(base * qualMult * sizeMult * oathYieldMult) + skillBonus);

      const weatherYield =
        this.worldSave.weather === 'fog' && (node.type === 'shadow_herb' || node.type === 'glowcap_shroom' || node.type === 'bog_lotus')
          ? 2
          : this.worldSave.weather === 'frost_gale' && (node.type === 'runestone_vein' || node.type === 'frostbloom_herb')
            ? 2
            : 1;

      if (node.type === 'oak_tree') {
        const amt = scaleAmt(4);
        this.spawnDrop(nx, ny, 'wood', amt);
        if (Math.random() < rareChance * 0.8) this.spawnDrop(nx, ny, 'feathers', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Oak Timber`, '#cfa16b');
      } else if (node.type === 'pine_tree') {
        const pineAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'softwood_pine', pineAmt);
        this.spawnDrop(nx, ny, 'wood', 1);
        if (Math.random() < 0.34 + gatherSkill * 0.04) this.spawnDrop(nx, ny, 'pine_resin', 1);
        this.spawnFloatingText(nx, ny - 10, `+${pineAmt} Pine Timber`, '#cfa16b');
      } else if (node.type === 'ironwood_tree') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'ironwood_log', amt);
        if (Math.random() < 0.45 + gatherSkill * 0.03) this.spawnDrop(nx, ny, 'pine_resin', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Ironwood`, '#63e6be');
      } else if (node.type === 'marsh_willow') {
        const reedsAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'reeds', reedsAmt);
        this.spawnDrop(nx, ny, 'wood', 1);
        if (Math.random() < 0.55 + gatherSkill * 0.04) this.spawnDrop(nx, ny, 'willow_bark', 1);
        this.spawnFloatingText(nx, ny - 10, `+${reedsAmt} Marsh Reeds`, '#99c94f');
      } else if (node.type === 'birch_tree') {
        const woodAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'wood', woodAmt);
        this.spawnDrop(nx, ny, 'birch_bark', Math.max(1, Math.round(sizeMult)));
        if (Math.random() < rareChance * 0.7) this.spawnDrop(nx, ny, 'feathers', 1);
        this.spawnFloatingText(nx, ny - 10, `+${woodAmt} Birch & Bark`, '#e8dfd1');
      } else if (node.type === 'frost_cedar') {
        const pineAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'softwood_pine', pineAmt);
        this.spawnDrop(nx, ny, 'pine_resin', node.sizeVariant === 'ancient' ? 2 : 1);
        this.spawnFloatingText(nx, ny - 10, `+${pineAmt} Frost Cedar`, '#9ad2eb');
      } else if (node.type === 'cypress_tree') {
        const woodAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'wood', woodAmt);
        this.spawnDrop(nx, ny, 'reeds', 2);
        if (Math.random() < 0.4 + gatherSkill * 0.04) this.spawnDrop(nx, ny, 'willow_bark', 1);
        this.spawnFloatingText(nx, ny - 10, `+${woodAmt} Cypress Timber`, '#87c496');
      } else if (node.type === 'maple_tree') {
        const woodAmt = scaleAmt(4);
        this.spawnDrop(nx, ny, 'wood', woodAmt);
        if (Math.random() < 0.38 + gatherSkill * 0.04) this.spawnDrop(nx, ny, 'pine_resin', 1);
        this.spawnFloatingText(nx, ny - 10, `+${woodAmt} Red Maple`, '#eb8c54');
      } else if (node.type === 'apple_tree') {
        const woodAmt = scaleAmt(3);
        const appleAmt = node.sizeVariant === 'sapling' ? 1 : node.sizeVariant === 'ancient' ? 4 : 2;
        this.spawnDrop(nx, ny, 'wood', woodAmt);
        this.spawnDrop(nx, ny, 'wild_apple', appleAmt);
        this.spawnFloatingText(nx, ny - 10, `+${appleAmt} Apples & Timber`, '#f07167');
      } else if (node.type === 'charred_oak') {
        const woodAmt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'ironwood_log', woodAmt);
        this.spawnDrop(nx, ny, 'charcoal', Math.max(2, Math.round(2 * sizeMult)));
        this.spawnFloatingText(nx, ny - 10, `+${woodAmt} Charred Ironwood`, '#e88b48');
      } else if (node.type === 'clay_bank') {
        const clayAmt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'river_clay', clayAmt);
        if (Math.random() < rareChance * 0.65) this.spawnDrop(nx, ny, 'copper_ore', 1);
        this.spawnFloatingText(nx, ny - 10, `+${clayAmt} River Clay`, '#d98a5f');
      } else if (node.type === 'stone_outcrop') {
        const amt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'stone', amt);
        const slateChance = node.biome === 'shattered_crags' || node.biome === 'blighted_ruins' ? 0.45 : 0.16;
        if (Math.random() < slateChance + gatherSkill * 0.03) this.spawnDrop(nx, ny, 'slate_stone', 1);
        if (Math.random() < rareChance * 0.7) this.spawnDrop(nx, ny, 'coal_ore', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Granite`, '#b4b7c4');
      } else if (node.type === 'copper_vein') {
        const amt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'copper_ore', amt);
        this.spawnDrop(nx, ny, 'stone', 1);
        if (Math.random() < 0.25 + rareChance * 0.5) this.spawnDrop(nx, ny, 'coal_ore', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Copper Ore`, '#e88b48');
      } else if (node.type === 'iron_vein') {
        const amt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'iron_ore', amt);
        this.spawnDrop(nx, ny, 'coal_ore', 1);
        this.spawnDrop(nx, ny, 'stone', 1);
        if (Math.random() < rareChance) this.spawnDrop(nx, ny, 'raw_gem', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Iron Ore`, '#f29d38');
      } else if (node.type === 'silver_vein') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'silver_ore', amt);
        this.spawnDrop(nx, ny, 'stone', 2);
        if (Math.random() < rareChance * 1.4) this.spawnDrop(nx, ny, 'raw_gem', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Silver Ore`, '#d4e2ed');
      } else if (node.type === 'runestone_vein') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'runestone', amt);
        if (Math.random() < rareChance * 1.2) this.spawnDrop(nx, ny, 'raw_gem', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Runestone`, '#63a6c9');
      } else if (node.type === 'berry_bush') {
        const amt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'berries', amt);
        if (Math.random() < rareChance) this.spawnDrop(nx, ny, 'sunleaf_herb', 1);
        if (Math.random() < 0.14 + rareChance * 0.5) {
          this.spawnDrop(nx, ny, Math.random() < 0.55 ? 'cabbage_seed' : 'hops_seed', 1);
        }
        this.spawnFloatingText(nx, ny - 10, `+${amt} Berries`, '#e05545');
      } else if (node.type === 'sunleaf_herb') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'sunleaf_herb', amt);
        const wildHerbs = ['chamomile_herb', 'yarrow_herb', 'lavender_herb'] as const;
        if (Math.random() < 0.45 + rareChance) {
          this.spawnDrop(nx, ny, wildHerbs[Math.floor(Math.random() * wildHerbs.length)], 1);
        }
        if (Math.random() < rareChance) this.spawnDrop(nx, ny, Math.random() < 0.5 ? 'flax_seed' : 'barley_seed', 1);
        if (Math.random() < 0.25 + rareChance * 0.5) {
          const seeds = ['poppy_seed', 'garlic_seed', 'chamomile_seed'] as const;
          this.spawnDrop(nx, ny, seeds[Math.floor(Math.random() * seeds.length)], 1);
        }
        this.spawnFloatingText(nx, ny - 10, `+${amt} Meadow Herbs`, '#a8e05f');
      } else if (node.type === 'shadow_herb') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'shadow_herb', amt);
        if (Math.random() < 0.2 + rareChance * 0.6) this.spawnDrop(nx, ny, 'mandrake_seed', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Night-Moss`, '#b678db');
      } else if (node.type === 'mire_mushroom') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'mire_cap', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Mire Cap`, '#d6b68d');
      } else if (node.type === 'glowcap_shroom') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'glowcap_mushroom', amt);
        if (Math.random() < 0.35) this.spawnDrop(nx, ny, 'shadow_herb', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Glowcap`, '#38d9a9');
      } else if (node.type === 'juniper_bush') {
        const amt = scaleAmt(3);
        this.spawnDrop(nx, ny, 'juniper_berry', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Juniper Berries`, '#78b8de');
      } else if (node.type === 'frostbloom_herb') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'frostbloom_herb', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Frostbloom`, '#8fe6ff');
      } else if (node.type === 'bog_lotus') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'lotus_petal', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Bog Lotus`, '#e69cd6');
      } else if (node.type === 'saffron_crocus') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'saffron_threads', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Saffron Crocus`, '#f2b84b');
      } else if (node.type === 'ember_fern') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'ember_frond', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Ember Frond`, '#f07143');
      } else if (node.type === 'blood_thistle') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'blood_thistle', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Blood Thistle`, '#d9534f');
      } else if (node.type === 'crypt_obelisk') {
        this.spawnDrop(nx, ny, 'soul_shard', 2);
        this.spawnDrop(nx, ny, 'runestone', scaleAmt(2));
        if (Math.random() < 0.4) this.spawnDrop(nx, ny, 'raw_gem', 1);
        this.spawnFloatingText(nx, ny - 10, '+2 Soul Shards', '#b678db');
      }

      if (quality === 'pristine' || quality === 'rich') {
        this.spawnFloatingText(nx, ny - 24, `${quality === 'pristine' ? 'Pristine' : 'Rich'} Vein!`, '#7df9ff', 0.82);
      }
      this.addXp(quality === 'pristine' ? 20 : quality === 'rich' ? 16 : 12);
    }
  }

  private isPlayerAlliedWithAshenCoven(): boolean {
    const rep = this.character.factions.ashen_order ?? 0;
    return (this.character.allegianceFaction === 'ashen_order' && rep >= 0) || rep >= 80;
  }

  private damageNpcFromEnemy(npc: WorldNPC, dmg: number) {
    if (npc.dead || npc.recruited || (npc.downedTimer ?? 0) > 0 || npc.faction === 'patron') return;
    if (npc.hp === undefined) npc.hp = npc.occupation === 'guard' ? 140 : npc.isElder ? 160 : 80;
    if (npc.maxHp === undefined) npc.maxHp = npc.occupation === 'guard' ? 140 : npc.isElder ? 160 : 80;

    npc.hp -= dmg;
    npc.hitFlash = 0.2;
    this.spawnParticles(npc.x, npc.y, '#a62b2b', 5, 65);
    if (npc.hp <= 0) {
      npc.hp = 0;
      npc.downedTimer = npc.occupation === 'guard' ? 28 : 36;
      this.spawnFloatingText(npc.x, npc.y - 16, 'Knocked Down!', '#e05545', 0.9);
    }
  }

  private damageEscortFromEnemy(esc: CaravanEscort, dmg: number) {
    if ((esc.downedTimer ?? 0) > 0) return;
    esc.hp -= dmg;
    esc.hitFlash = 0.2;
    this.spawnParticles(esc.x, esc.y, '#a62b2b', 5, 65);
    if (esc.hp <= 0) {
      esc.hp = 0;
      esc.downedTimer = 32;
      this.spawnFloatingText(esc.x, esc.y - 16, 'Escort Down!', '#e05545', 0.85);
    }
  }

  public damageEnemy(
    en: Enemy,
    dmg: number,
    isCrit: boolean,
    knockX = 0,
    knockY = 0,
    source: EnemyKillSource = 'player',
    options?: { bypassShield?: boolean; isArmorBreaker?: boolean; isRanged?: boolean; attackerX?: number; attackerY?: number }
  ) {
    let finalDmg = dmg;
    if (isPlayerKillSource(source) && isUndeadOrDemon(en.kind)) {
      const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
      if (oath.smiteUndeadDemonMult > 1) {
        finalDmg = Math.round(finalDmg * oath.smiteUndeadDemonMult);
      }
    }
    let finalKnockX = knockX;
    let finalKnockY = knockY;
    let blockedByShield = false;
    let shieldCleaved = false;

    // Crypt Knight frontal kite-shield block (bypassed by flank/backstab, stagger, or spells)
    if (
      en.kind === 'crypt_knight' &&
      en.staggerTimer <= 0 &&
      !options?.bypassShield &&
      !isCrit
    ) {
      const attX = options?.attackerX ?? this.player.x;
      const attY = options?.attackerY ?? this.player.y;
      const angToAttacker = Math.atan2(attY - en.y, attX - en.x);
      const look = en.lookAngle ?? (en.facing >= 0 ? 0 : Math.PI);
      if (Math.abs(angleDiff(angToAttacker, look)) <= 1.05) {
        if (options?.isArmorBreaker) {
          finalDmg = Math.max(2, Math.round(dmg * 0.8));
          en.staggerTimer = Math.max(en.staggerTimer, 0.28);
          shieldCleaved = true;
        } else {
          finalDmg = Math.max(1, Math.round(dmg * 0.5));
          finalKnockX *= 0.3;
          finalKnockY *= 0.3;
          blockedByShield = true;
        }
      }
    }

    en.hp -= finalDmg;
    en.hitFlash = 0.14;
    if (source === 'player' || source === 'colonist' || source === 'player_tower') {
      const wasUnaggroed = !en.aggroedByPlayer;
      en.aggroedByPlayer = true;
      if (source === 'player') {
        for (const other of this.enemies) {
          if (other !== en && Math.hypot(other.x - en.x, other.y - en.y) <= 185) {
            other.aggroedByPlayer = true;
            other.lastKnownX = this.player.x;
            other.lastKnownY = this.player.y;
            other.alertTimer = Math.max(other.alertTimer ?? 0, 4.0);
          }
        }
        if (wasUnaggroed && this.character.allegianceFaction === 'ashen_order' && isUndeadOrDemon(en.kind) && en.kind !== 'demon_king' && en.kind !== 'demon_general') {
          this.character.factions.ashen_order = (this.character.factions.ashen_order ?? 0) - 2;
          this.spawnFloatingText(en.x, en.y - 28, 'Coven Provoked! (-2 Rep)', '#b678db', 0.85);
        } else if (wasUnaggroed && !en.eventId && this.character.allegianceFaction === 'monster_horde' && isHordeMonsterKind(en.kind)) {
          this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) - 2;
          this.spawnFloatingText(en.x, en.y - 28, 'Horde Kin Provoked! (-2 Rep)', '#a3d95b', 0.85);
        }
      }
    }
    const isPhasingOrFlying =
      en.kind === 'wraith' ||
      en.kind === 'dire_bat' ||
      en.kind === 'frost_wyvern' ||
      en.kind === 'sun_griffin' ||
      en.kind === 'ember_phoenix';
    if (isPhasingOrFlying) {
      en.x += finalKnockX * 0.08;
      en.y += finalKnockY * 0.08;
    } else {
      this.tryMoveEntity(en, finalKnockX * 0.08, finalKnockY * 0.08, 9, undefined, true);
    }
    this.updateEnemySpatialIndex(en);
    en.aiState = 'hunt';
    en.alertTimer = 4.5;
    en.lastKnownX = options?.attackerX ?? this.player.x;
    en.lastKnownY = options?.attackerY ?? this.player.y;
    en.lookAngle = Math.atan2(en.lastKnownY - en.y, en.lastKnownX - en.x);
    en.facing = en.lastKnownX >= en.x ? 1 : -1;

    if (blockedByShield) {
      sfx.block();
      this.spawnParticles(en.x + Math.cos(en.lookAngle) * 8, en.y, '#b4b7c4', 8, 90);
      this.spawnFloatingText(en.x, en.y - 18, `BLOCKED ${finalDmg}`, '#b4b7c4', 0.95);
    } else {
      sfx.hit(isCrit);
      this.spawnParticles(en.x, en.y, isCrit ? '#f7d66d' : shieldCleaved ? '#f29d38' : '#a62b2b', isCrit ? 12 : 7, 110);
      this.spawnFloatingText(
        en.x,
        en.y - 16,
        isCrit ? `AMBUSH ${finalDmg}!` : shieldCleaved ? `CLEAVED ${finalDmg}!` : `${finalDmg}`,
        isCrit ? '#f7d66d' : shieldCleaved ? '#f29d38' : '#e8e6e1',
        isCrit ? 1.25 : 1
      );
    }
    if (isCrit) {
      this.hitstopTimer = 0.045;
      this.camera.shake = Math.max(this.camera.shake, 0.5);
    }

    if (en.hp <= 0) {
      const idx = this.enemies.indexOf(en);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.removeEnemyFromSpatialIndex(en);
      this.worldSave.killsTotal += 1;

      if (isPlayerKillSource(source)) {
        if (!this.character.bestiary) this.character.bestiary = {};
        const prevEntry = this.character.bestiary[en.kind];
        const isNewDiscovery = !prevEntry || prevEntry.kills === 0;
        this.character.bestiary[en.kind] = {
          kills: (prevEntry?.kills ?? 0) + 1,
          firstSeenDay: prevEntry?.firstSeenDay ?? this.worldSave.day,
          highestLevel: Math.max(prevEntry?.highestLevel ?? 0, en.level),
        };
        if (isNewDiscovery) {
          const bDef = BESTIARY_DEFS[en.kind];
          this.callbacks.onChronicle('Bestiary Updated', `Recorded ${bDef.name} (${bDef.threat} Threat) in your Bestiary.`, 'system');
        }
        const champKeys: string[] = [];
        if (en.kind === 'demon_king') champKeys.push('demon_king_malgorth');
        else if (en.isBoss && en.name === 'Crypt Warden Malakor') champKeys.push('crypt_warden_malakor');
        else if (en.isBoss && en.name === 'Ossuary Overseer') champKeys.push('ossuary_overseer');
        else if (en.isBoss && en.id.startsWith('trial_champ_')) {
          champKeys.push('trial_warden');
          if (this.activeTrialTownName) {
            const rec = this.ensureSettlementLawRecord(this.activeTrialTownName);
            const charter = getSettlementLawCharter(this.activeTrialTownName);
            rec.bountyCopper = 0;
            rec.banishedUntilDay = 0;
            this.character.factions[charter.factionId] = Math.max(0, this.character.factions[charter.factionId] ?? 0);
            this.spawnFloatingText(this.player.x, this.player.y - 34, `Absolved in ${this.activeTrialTownName}!`, '#86e09c', 1.25);
            this.callbacks.onChronicle(
              `${this.activeTrialTownName} Court`,
              `Victory in Trial by Combat cleared your bounty and restored your standing in ${this.activeTrialTownName}.`,
              'god'
            );
            this.activeTrialTownName = null;
          }
        }
        if (en.isElite) champKeys.push('dread_elite');
        if (en.name === 'Risen Thrall' || en.name === 'Risen Corpse') champKeys.push('risen_thrall');
        if (champKeys.length > 0) {
          if (!this.character.championBestiary) this.character.championBestiary = {};
          for (const ck of champKeys) {
            const prevChamp = this.character.championBestiary[ck];
            this.character.championBestiary[ck] = {
              kills: (prevChamp?.kills ?? 0) + 1,
              firstSeenDay: prevChamp?.firstSeenDay ?? this.worldSave.day,
              highestLevel: Math.max(prevChamp?.highestLevel ?? 0, en.level),
            };
          }
        }
      }

      // Physical ground drops (copper-standardized economy: 100c = 1s, 100s = 1g)
      const baseGold =
        en.kind === 'demon_king'
          ? 6500
          : en.kind === 'demon_general'
            ? 420
            : en.kind === 'mimic_chest'
              ? 360
              : en.kind === 'ember_phoenix'
                ? 210
                : en.kind === 'necromancer'
                  ? 150
                  : en.kind === 'bone_golem'
                    ? 145
                    : en.kind === 'plague_rider'
                      ? 120
                      : en.kind === 'frost_wyvern'
                        ? 98
                        : en.kind === 'sun_griffin'
                          ? 92
                          : en.kind === 'mire_basilisk'
                            ? 88
                            : en.kind === 'orc_brute'
                              ? 76
                              : en.kind === 'crypt_knight'
                                ? 65
                                : en.kind === 'forest_dryad'
                                  ? 54
                                  : en.kind === 'bandit_raider'
                                    ? 48
                                    : en.kind === 'kobold_scout'
                                      ? 44
                                      : en.kind === 'goblin_raider'
                                        ? 36
                                        : en.kind === 'mana_slime'
                                          ? 34
                                          : en.kind === 'fog_stalker'
                                            ? 30
                                            : en.kind === 'ash_spider'
                                              ? 16
                                              : Math.random() < 0.45
                                                ? 4 + Math.floor(Math.random() * 8)
                                                : 0;
      const oathKill = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
      const eliteBonusMult = en.isElite ? 1.55 : 1;
      const goldDrop =
        baseGold > 0
          ? Math.max(1, Math.round(baseGold * (1 + (en.level - 1) * 0.18) * eliteBonusMult * (isPlayerKillSource(source) ? oathKill.coinDropMult : 1)))
          : 0;
      if (goldDrop > 0) this.spawnDrop(en.x, en.y, 'gold_coin', goldDrop);
      const isMythical =
        en.kind === 'mana_slime' ||
        en.kind === 'forest_dryad' ||
        en.kind === 'mire_basilisk' ||
        en.kind === 'sun_griffin' ||
        en.kind === 'frost_wyvern' ||
        en.kind === 'ember_phoenix';
      const isIsekaiNonUndead =
        en.kind === 'goblin_raider' ||
        en.kind === 'orc_brute' ||
        en.kind === 'kobold_scout' ||
        en.kind === 'mimic_chest';
      if (
        en.kind !== 'bandit_raider' &&
        en.kind !== 'ash_spider' &&
        !isIsekaiNonUndead &&
        (!isMythical || en.kind === 'frost_wyvern')
      ) {
        this.spawnDrop(en.x, en.y, 'bone_shard', en.kind === 'bone_golem' || en.kind === 'demon_king' ? 3 : en.kind === 'crypt_knight' || en.kind === 'frost_wyvern' || en.kind === 'demon_general' ? 2 : 1);
      }
      if (en.kind === 'bone_archer') this.spawnDrop(en.x, en.y, 'arrow_bundle', en.isElite ? 3 : 2);
      else if (en.kind === 'goblin_raider') {
        if (Math.random() < 0.65) this.spawnDrop(en.x, en.y, 'raw_hide', 1);
        if (Math.random() < 0.45) this.spawnDrop(en.x, en.y, 'iron_ore', 1);
        if (Math.random() < 0.35) this.spawnDrop(en.x, en.y, 'berries', 2);
      } else if (en.kind === 'orc_brute') {
        this.spawnDrop(en.x, en.y, 'iron_ingot', en.isElite ? 2 : 1);
        this.spawnDrop(en.x, en.y, 'raw_meat', 2);
        if (Math.random() < 0.55) this.spawnDrop(en.x, en.y, 'fang_trophy', 1);
      } else if (en.kind === 'kobold_scout') {
        this.spawnDrop(en.x, en.y, 'copper_ore', 2);
        if (Math.random() < 0.5) this.spawnDrop(en.x, en.y, 'arrow_bundle', 1);
        if (Math.random() < 0.35) this.spawnDrop(en.x, en.y, 'coal_ore', 1);
      } else if (en.kind === 'mimic_chest') {
        this.spawnDrop(en.x, en.y, 'silver_ingot', 1);
        this.spawnDrop(en.x, en.y, 'runestone', 1);
        this.spawnDrop(en.x, en.y, 'soul_shard', 2);
      } else if (en.kind === 'demon_general') {
        this.spawnDrop(en.x, en.y, 'runestone', 2);
        this.spawnDrop(en.x, en.y, 'phoenix_ash', 1);
        this.spawnDrop(en.x, en.y, 'soul_shard', 4);
      } else if (en.kind === 'demon_king') {
        this.spawnDrop(en.x, en.y, 'phoenix_ash', 4);
        this.spawnDrop(en.x, en.y, 'runestone', 4);
        this.spawnDrop(en.x, en.y, 'soul_shard', 12);
      } else if (en.kind === 'fog_stalker') this.spawnDrop(en.x, en.y, 'shadow_herb', 1);
      else if (en.kind === 'blight_hound') {
        this.spawnDrop(en.x, en.y, 'raw_meat', 1);
        this.spawnDrop(en.x, en.y, 'fang_trophy', Math.random() < 0.55 ? 1 : 0);
      } else if (en.kind === 'crypt_knight') {
        this.spawnDrop(en.x, en.y, 'iron_ore', 1);
        if (Math.random() < 0.45) this.spawnDrop(en.x, en.y, 'coal_ore', 1);
      } else if (en.kind === 'bandit_raider') {
        this.spawnDrop(en.x, en.y, 'cured_leather', 1);
        if (Math.random() < 0.45) this.spawnDrop(en.x, en.y, 'iron_ingot', 1);
        if (Math.random() < 0.35) this.spawnDrop(en.x, en.y, 'bread', 1);
      } else if (en.kind === 'ash_spider') {
        this.spawnDrop(en.x, en.y, 'flax_fiber', 2);
        if (Math.random() < 0.6) this.spawnDrop(en.x, en.y, 'fang_trophy', 1);
        if (Math.random() < 0.35) this.spawnDrop(en.x, en.y, 'shadow_herb', 1);
      } else if (en.kind === 'bone_golem') {
        this.spawnDrop(en.x, en.y, 'stone', 2);
        this.spawnDrop(en.x, en.y, 'iron_ore', 2);
        if (Math.random() < 0.65) this.spawnDrop(en.x, en.y, 'runestone', 1);
      } else if (en.kind === 'mana_slime') {
        this.spawnDrop(en.x, en.y, 'mana_gel', en.isElite ? 3 : 2);
        if (Math.random() < 0.45) this.spawnDrop(en.x, en.y, 'arcane_powder', 1);
      } else if (en.kind === 'forest_dryad') {
        this.spawnDrop(en.x, en.y, 'fae_crystal', en.isElite ? 2 : 1);
        this.spawnDrop(en.x, en.y, 'sunleaf_herb', 1);
        if (Math.random() < 0.4) this.spawnDrop(en.x, en.y, 'shadow_herb', 1);
      } else if (en.kind === 'mire_basilisk') {
        this.spawnDrop(en.x, en.y, 'basilisk_fang', en.isElite ? 2 : 1);
        this.spawnDrop(en.x, en.y, 'raw_hide', 1);
        if (Math.random() < 0.55) this.spawnDrop(en.x, en.y, 'lotus_petal', 1);
      } else if (en.kind === 'sun_griffin') {
        this.spawnDrop(en.x, en.y, 'griffin_feather', en.isElite ? 3 : 2);
        this.spawnDrop(en.x, en.y, 'raw_meat', 2);
        if (Math.random() < 0.5) this.spawnDrop(en.x, en.y, 'saffron_threads', 1);
      } else if (en.kind === 'frost_wyvern') {
        this.spawnDrop(en.x, en.y, 'wyvern_scale', en.isElite ? 3 : 2);
        if (Math.random() < 0.6) this.spawnDrop(en.x, en.y, 'frostbloom_herb', 1);
      } else if (en.kind === 'ember_phoenix') {
        this.spawnDrop(en.x, en.y, 'phoenix_ash', en.isElite ? 3 : 2);
        this.spawnDrop(en.x, en.y, 'ember_frond', 2);
        this.spawnDrop(en.x, en.y, 'runestone', 1);
      }
      if (en.kind === 'necromancer' || en.kind === 'bone_golem' || en.kind === 'ember_phoenix' || en.isElite || this.worldSave.weather === 'blood_moon') {
        if (en.kind === 'necromancer' || en.kind === 'bone_golem' || en.kind === 'ember_phoenix' || Math.random() < 0.5) {
          this.spawnDrop(en.x, en.y, 'soul_shard', 1);
        }
        if (en.kind === 'necromancer') this.spawnDrop(en.x, en.y, 'runestone', 1);
      }

      // Cultural language books & study material drops
      if (!this.isAnimalPlayer()) {
        const dropRoll = Math.random();
        if (en.kind === 'goblin_raider' || en.kind === 'kobold_scout' || en.kind === 'orc_brute') {
          if (en.isElite && dropRoll < 0.24) this.spawnDrop(en.x, en.y, 'primer_wildborn', 1);
          else if (dropRoll < 0.14) this.spawnDrop(en.x, en.y, 'phrasebook_wildborn', 1);
        } else if (en.kind === 'bandit_raider') {
          if (en.isElite && dropRoll < 0.22) this.spawnDrop(en.x, en.y, 'primer_common', 1);
          else if (dropRoll < 0.14) this.spawnDrop(en.x, en.y, 'phrasebook_common', 1);
        } else if (en.kind === 'necromancer') {
          if (dropRoll < 0.28) this.spawnDrop(en.x, en.y, 'primer_ashen', 1);
          else if (dropRoll < 0.52) this.spawnDrop(en.x, en.y, 'phrasebook_ashen', 1);
        } else if (en.kind === 'crypt_knight' || en.kind === 'bone_archer') {
          if (dropRoll < 0.09) this.spawnDrop(en.x, en.y, 'phrasebook_ashen', 1);
        } else if (en.kind === 'forest_dryad') {
          if (en.isElite && dropRoll < 0.26) this.spawnDrop(en.x, en.y, 'primer_elvish', 1);
          else if (dropRoll < 0.18) this.spawnDrop(en.x, en.y, 'phrasebook_elvish', 1);
        } else if (en.kind === 'bone_golem') {
          if (dropRoll < 0.22) this.spawnDrop(en.x, en.y, 'primer_dwarvish', 1);
          else if (dropRoll < 0.36) this.spawnDrop(en.x, en.y, 'phrasebook_dwarvish', 1);
        } else if (en.kind === 'blight_hound' || en.kind === 'sun_griffin') {
          if (dropRoll < 0.12) this.spawnDrop(en.x, en.y, 'phrasebook_beast', 1);
        } else if (en.kind === 'mimic_chest') {
          const primers = ['primer_common', 'primer_elvish', 'primer_dwarvish', 'primer_wildborn', 'primer_ashen', 'primer_beast'];
          if (dropRoll < 0.45) this.spawnDrop(en.x, en.y, primers[Math.floor(Math.random() * primers.length)], 1);
        } else if (en.kind === 'demon_general' || en.kind === 'ember_phoenix' || en.kind === 'frost_wyvern') {
          if (dropRoll < 0.35) this.spawnDrop(en.x, en.y, en.kind === 'frost_wyvern' ? 'tome_beast' : 'tome_ashen', 1);
        } else if (en.kind === 'demon_king') {
          this.spawnDrop(en.x, en.y, 'tome_ashen', 1);
        }
      }

      // Active world event progress tracking
      const activeEv = this.worldSave.activeWorldEvent;
      if (activeEv && en.eventId && en.eventId === activeEv.id) {
        activeEv.progress = Math.min(activeEv.targetCount, activeEv.progress + 1);
        if (activeEv.progress >= activeEv.targetCount) {
          this.completeActiveWorldEvent(true);
        }
      }

      // Player progression belongs to player-attributed kills, not autonomous kills.
      if (isPlayerKillSource(source)) {
        const isCovenForce =
          en.kind !== 'bandit_raider' &&
          en.kind !== 'ash_spider' &&
          !isMythical &&
          !isIsekaiNonUndead &&
          en.kind !== 'demon_general' &&
          en.kind !== 'demon_king';
        if (this.character.allegianceFaction === 'ashen_order' && isCovenForce) {
          this.character.factions.ashen_order = (this.character.factions.ashen_order ?? 0) - 8;
          this.callbacks.onChronicle('Ashen Coven', 'Slaying Coven forces angered your allies (-8 Ashen Order Rep).', 'omen');
        } else if (this.character.allegianceFaction === 'monster_horde' && !en.eventId && isHordeMonsterKind(en.kind)) {
          this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) - 6;
          this.callbacks.onChronicle('Ironfang Horde', 'Slaying free warren kin lowered your Horde standing (-6 Rep).', 'omen');
        } else {
          let rewardedFaction: FactionId | null = null;
          for (const npc of this.npcs) {
            if (!npc.recruited && !npc.insideZoneId && npc.factionId !== 'ashen_order' && Math.hypot(npc.x - en.x, npc.y - en.y) <= 320) {
              rewardedFaction = npc.factionId;
              break;
            }
          }
          if (!rewardedFaction && Math.hypot(HEARTH_TX * TILE_SIZE - en.x, HEARTH_TY * TILE_SIZE - en.y) <= 320) {
            rewardedFaction = 'hearthwardens';
          }
          if (rewardedFaction) {
            this.character.factions[rewardedFaction] = (this.character.factions[rewardedFaction] ?? 0) + 2;
          }
        }

        // Record genuine per-settlement defense credit (prevents unearned defender stipends in unvisited/undefended towns)
        if (this.currentZone.kind === 'overworld') {
          const killWeight = en.isBoss ? 3 : en.isElite ? 2 : en.raidTownName ? 2 : 1;
          const creditedTowns = new Set<string>();
          if (en.raidTownName && en.raidTownName !== 'Hearth') {
            creditedTowns.add(en.raidTownName);
          }
          for (const t of this.towns) {
            if (Math.hypot(t.tx * TILE_SIZE - en.x, t.ty * TILE_SIZE - en.y) <= 16 * TILE_SIZE) {
              creditedTowns.add(t.name);
            }
          }
          for (const w of this.worldStore.monsterSettlements) {
            if (
              (en.kind === 'bandit_raider' || isUndeadOrDemon(en.kind)) &&
              Math.hypot(w.tx * TILE_SIZE - en.x, w.ty * TILE_SIZE - en.y) <= 16 * TILE_SIZE
            ) {
              creditedTowns.add(w.name);
            }
          }
          for (const tName of creditedTowns) {
            this.recordTownDefenseKill(tName, killWeight);
          }
        }

        const baseXp =
          en.kind === 'demon_king'
            ? 880
            : en.kind === 'demon_general'
              ? 185
              : en.kind === 'mimic_chest'
                ? 86
                : en.kind === 'ember_phoenix'
                  ? 64
                  : en.kind === 'necromancer' || en.kind === 'bone_golem'
                    ? 48
                    : en.kind === 'plague_rider'
                      ? 42
                      : en.kind === 'frost_wyvern' || en.kind === 'sun_griffin' || en.kind === 'mire_basilisk'
                        ? 38
                        : en.kind === 'orc_brute'
                          ? 36
                          : en.kind === 'crypt_knight'
                            ? 32
                            : en.kind === 'forest_dryad'
                              ? 28
                              : en.kind === 'bandit_raider' || en.kind === 'kobold_scout'
                                ? 26
                                : en.kind === 'goblin_raider' || en.kind === 'mana_slime' || en.kind === 'ash_spider'
                                  ? 22
                                  : 18;
        this.addXp(Math.round(baseXp * (1 + (en.level - 1) * 0.14) * (en.isElite ? 1.45 : 1)));
        if (isPlayerKillSource(source) && !this.isAnimalPlayer()) {
          const killTalent = this.getClassTalentBonuses();
          if (killTalent.onKillHeal > 0 || killTalent.onKillMana > 0) {
            const effKill = this.getEffectiveStats();
            if (killTalent.onKillHeal > 0) {
              this.player.hp = Math.min(effKill.maxHp, this.player.hp + killTalent.onKillHeal);
            }
            if (killTalent.onKillMana > 0) {
              this.player.mana = Math.min(effKill.maxMana, this.player.mana + killTalent.onKillMana);
            }
          }
        }
        if (this.isAnimalPlayer()) {
          const nearCivilized = this.towns.some((t) => Math.hypot(t.tx * TILE_SIZE - en.x, t.ty * TILE_SIZE - en.y) <= 360);
          const nearWarren = this.worldStore.monsterSettlements.some(
            (w) => Math.hypot(w.tx * TILE_SIZE - en.x, w.ty * TILE_SIZE - en.y) <= 360
          );
          if (nearCivilized && !isHordeMonsterKind(en.kind)) {
            this.adjustAnimalDualFavor(2, 0);
          } else if (nearWarren && (en.kind === 'bandit_raider' || isUndeadOrDemon(en.kind))) {
            this.adjustAnimalDualFavor(0, 2);
          }
        }
        this.advanceQuestProgress('kill', en.kind, 1);
        if (en.isBoss) {
          this.advanceQuestProgress('slay_boss', en.kind, 1);
        }

        if (en.kind === 'demon_king') {
          this.worldSave.demonKingDefeatedCount = (this.worldSave.demonKingDefeatedCount ?? 0) + 1;
          this.ensureWorldConsequences().demonKingSlain += 1;
          this.character.factions.dawnblade = (this.character.factions.dawnblade ?? 0) + 50;
          this.character.factions.guild = (this.character.factions.guild ?? 0) + 50;
          this.character.factions.hearthwardens = (this.character.factions.hearthwardens ?? 0) + 50;
          this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) + 25;
          const okOrigin = getOriginKind(this.character.race);
          this.addFirstFlameProgress(okOrigin === 'monster' ? 'instinct' : okOrigin === 'animal' ? 'balance' : 'order', 1);
          this.addFirstFlameProgress('balance', 1);
          if (this.isAnimalPlayer()) {
            this.adjustAnimalDualFavor(18, 18, 'Vanquished Malgorth for both worlds');
          }
          sfx.levelUp();
          this.camera.shake = 1.4;
          this.spawnParticles(en.x, en.y, '#ffd166', 42, 240);
          this.spawnParticles(en.x, en.y, '#ff4d2e', 36, 200);
          this.spawnFloatingText(en.x, en.y - 44, 'DEMON KING VANQUISHED!', '#ffe082', 1.65);
          this.callbacks.onChronicle(
            'Aurelion, Ember Patron',
            `The Obsidian Crown shatters! ${this.character.name} has vanquished Demon King Malgorth (Victory #${this.worldSave.demonKingDefeatedCount})! Open Journal → Realm Fate to choose the Fate of the First Flame.`,
            'god'
          );
          this.emitHud();
        }
      }
      this.spawnParticles(en.x, en.y, en.kind === 'demon_king' ? '#ff6b35' : '#6b3e82', en.kind === 'demon_king' ? 30 : 14, 130);
    }
  }

  private updateDrops(dt: number) {
    this.packFullWarnTimer = Math.max(0, this.packFullWarnTimer - dt);
    this.encumberedWarnTimer = Math.max(0, this.encumberedWarnTimer - dt);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.life -= dt;
      if (dr.life <= 0) {
        this.drops.splice(i, 1);
        continue;
      }
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;
      dr.vx *= Math.pow(0.06, dt);
      dr.vy *= Math.pow(0.06, dt);

      const dx = this.player.x - dr.x;
      const dy = this.player.y - dr.y;
      const dist = Math.hypot(dx, dy);
      const canPickup =
        dr.kind !== 'item' || !dr.itemId || canFitItemInPack(this.character, dr.itemId);
      if (canPickup && dist < 96 && dist > 1) {
        const pull = (1 - dist / 96) * 320;
        dr.x += (dx / dist) * pull * dt;
        dr.y += (dy / dist) * pull * dt;
      }
      if (dist <= 22) {
        if (!canPickup) {
          if (this.packFullWarnTimer <= 0) {
            this.packFullWarnTimer = 2.6;
            this.spawnFloatingText(
              this.player.x,
              this.player.y - 24,
              'Pack Full! Drop items or buy a bigger Pack',
              '#e05545',
              0.95
            );
          }
          continue;
        }
        if (dr.kind === 'gold') {
          this.character.gold += dr.count;
          this.spawnFloatingText(dr.x, dr.y - 12, `+${formatCurrency(dr.count)}`, '#f7d66d', 0.9);
        } else if (dr.kind === 'soul_shard') {
          this.character.soulShards += dr.count;
          this.spawnFloatingText(dr.x, dr.y - 12, `+${dr.count} Soul Shard`, '#b678db', 0.95);
        } else if (dr.itemId) {
          this.addItem(dr.itemId, dr.count);
          const def = ITEM_CATALOG[dr.itemId];
          this.spawnFloatingText(dr.x, dr.y - 12, `+${dr.count} ${def?.name ?? dr.label}`, '#e8e6e1', 0.85);
        }
        sfx.catchFish();
        this.drops.splice(i, 1);
      }
    }
  }

  public step(rawDt: number, canvas: HTMLCanvasElement | null) {
    const dt = Math.min(rawDt, 0.05);
    this.simTime += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      if (canvas) this.draw(canvas);
      return;
    }

    if (!this.paused && !this.isDead) {
      if (this.playerNoiseTimer > 0) {
        this.playerNoiseTimer = Math.max(0, this.playerNoiseTimer - dt);
        if (this.playerNoiseTimer <= 0) this.playerNoiseRadius = 48;
      }
      for (const skId of Object.keys(this.animalSkillCooldowns)) {
        const nextCd = Math.max(0, (this.animalSkillCooldowns[skId] ?? 0) - dt);
        if (nextCd <= 0) delete this.animalSkillCooldowns[skId];
        else this.animalSkillCooldowns[skId] = nextCd;
      }
      for (const csId of Object.keys(this.classSkillCooldowns)) {
        const nextCd = Math.max(0, (this.classSkillCooldowns[csId] ?? 0) - dt);
        if (nextCd <= 0) delete this.classSkillCooldowns[csId];
        else this.classSkillCooldowns[csId] = nextCd;
      }
      for (const bId of Object.keys(this.classBuffTimers)) {
        const entry = this.classBuffTimers[bId];
        if (!entry) continue;
        entry.remaining = Math.max(0, entry.remaining - dt);
        if (entry.remaining <= 0) delete this.classBuffTimers[bId];
      }
      this.animalBuffTimers.howl = Math.max(0, this.animalBuffTimers.howl - dt);
      this.animalBuffTimers.brace = Math.max(0, this.animalBuffTimers.brace - dt);
      this.animalBuffTimers.camo = Math.max(0, this.animalBuffTimers.camo - dt);
      this.animalBuffTimers.gust = Math.max(0, this.animalBuffTimers.gust - dt);
      this.updateClockAndWeather(dt);
      this.tickLivingWorldSystems(dt);
      this.updatePlayer(dt, canvas);
      this.updateCrops(dt);
      this.aiTickAccumulator += dt;
      if (this.aiTickAccumulator >= this.aiTickInterval) {
        const aiDt = this.aiTickAccumulator;
        this.aiTickAccumulator = 0;
        this.rebuildEnemySpatialIndex();
        this.updateColonists(aiDt);
        this.updateNpcs(aiDt);
        this.updateAnimals(aiDt);
        this.updateFamilyChildren(aiDt);
        this.updateCaravans(aiDt);
        this.npcRenderInterpolationTime = 0;
      } else {
        this.npcRenderInterpolationTime = this.aiTickAccumulator;
      }
      this.updateActiveDuelMonitor(dt);
      this.updateMessengerBirds(dt);
      this.updateWatchtowers(dt);
      this.updateEnemies(dt);
      this.updateWorldEventsAndBosses(dt);
      this.updateProjectiles(dt);
      this.updateDrops(dt);
    }

    this.updateEffects(dt);
    this.camera.x += (this.player.x - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (this.player.y - this.camera.y) * Math.min(1, dt * 8);
    this.camera.shake = Math.max(0, this.camera.shake - dt * 3.5);

    if (canvas) {
      this.draw(canvas);
    }

    // Periodic HUD + multiplayer + autosave sync
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.1) {
      this.hudThrottle = 0;
      this.emitHud();
    }

    this.syncThrottle += dt;
    if (this.syncThrottle >= 0.065) {
      this.syncThrottle = 0;
      this.callbacks.onSyncPlayer?.({
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        hp: this.player.hp,
        maxHp: this.character.stats.maxHp,
        stealthing: this.player.stealthing,
        blocking: this.player.blocking,
        swingTimer: this.player.swingTimer,
      });
    }

    this.saveThrottle += dt;
    if (this.saveThrottle >= 6) {
      this.saveThrottle = 0;
      this.callbacks.onSaveProgress?.();
    }
  }

  private advanceToNextDawn(sleepQuality = 0, newTimeOfDay?: number) {
    const prevSeason = getSeasonForDay(this.worldSave.day);
    this.worldSave.day += 1;
    if (newTimeOfDay !== undefined) {
      this.worldSave.timeOfDay = newTimeOfDay;
    }
    const nextSeason = getSeasonForDay(this.worldSave.day);
    if ((nextSeason === 'spring' || nextSeason === 'summer') && this.worldSave.weather === 'frost_gale') {
      this.worldSave.weather = 'clear';
    }
    this.advanceQuestProgress('survive_night', 'night', 1);
    this.callbacks.onChronicle('Dawn Breaks', `Day ${this.worldSave.day} (${getSeasonLabel(this.worldSave.day)}) dawns over the frontier.`, 'omen');
    if (nextSeason !== prevSeason) {
      const meta = SEASON_META[nextSeason];
      this.callbacks.onChronicle('Season Turned', `${meta.label} has arrived — ${meta.desc}`, 'god');
      this.spawnFloatingText(this.player.x, this.player.y - 34, `Season of ${meta.label}!`, '#f7d66d', 1.3);
    }

    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    tickSettlementEconomiesForDawn(
      this.worldSave,
      this.towns,
      this.worldSave.weather,
      (x, y) => this.worldStore.getTile(x, y),
      this.npcs
    );

    // Collect daily rent funded by settlement treasuries
    let totalRent = 0;
    for (const b of this.buildings) {
      if (b.mode === 'rented') {
        const econ = econMap[b.townName];
        const payable = econ ? Math.min(b.rentPerDay, Math.max(400, econ.treasuryGold - 2000)) : b.rentPerDay;
        if (payable > 0) {
          totalRent += payable;
          if (econ) econ.treasuryGold = Math.max(2000, econ.treasuryGold - payable);
        }
      }
    }
    if (totalRent > 0) {
      this.character.gold += totalRent;
      this.spawnFloatingText(this.player.x, this.player.y - 26, `+${formatCurrency(totalRent)} Village Rent`, '#f7d66d', 1.05);
      this.callbacks.onChronicle('Village Steward', `Tenants paid ${formatCurrency(totalRent)} in morning house rent.`, 'system');
    }

    if (sleepQuality > 0) {
      const eff = this.getEffectiveStats();
      this.player.hp = Math.min(eff.maxHp, Math.max(this.player.hp, Math.round(eff.maxHp * sleepQuality)));
      this.player.stamina = this.character.stats.maxStamina;
      this.player.mana = this.character.stats.maxMana;
      this.player.warmth = 100;
      this.player.hunger = Math.max(20, this.player.hunger - 6);
      for (const crop of this.crops.values()) {
        if (crop.stage < 3 && (crop.watered || this.worldSave.weather === 'rain')) {
          crop.stage = Math.min(3, crop.stage + 1);
          crop.growthProgress = 0;
          this.callbacks.onSyncCrop?.(crop, false);
        }
      }
      this.decayInventoryFreshness(0.55);
      if (sleepQuality >= 0.75) {
        grantSurvivalBuff(this.survivalBuffs, 'well_rested', sleepQuality >= 1.0 ? 300 : 210);
      }
    }

    for (const npc of this.npcs) {
      if (npc.downedTimer && npc.downedTimer > 0) {
        npc.downedTimer = 0;
        npc.hp = npc.maxHp ?? (npc.occupation === 'guard' ? 140 : 80);
      }
    }
    this.ensureSettlementDoctors();
    this.ensureSettlementGuards();
    this.reconcileVillageBreedingPairs();
    this.runVillageHusbandryCycle(true);
    this.runAutonomousElderSupplyCheck();
    this.checkPositiveDecrees();

    // Pregnancy & pending adoption progression
    const activePreg = this.worldSave.pregnancy;
    if (activePreg) {
      const spouse = this.npcs.find((n) => n.id === activePreg.spouseNpcId && !n.dead);
      if (!spouse) {
        this.worldSave.pregnancy = null;
      } else if (this.worldSave.day >= activePreg.dueDay) {
        const beforeCount = this.getChildren().length;
        this.spawnFamilyChild(spouse, 'birth');
        const kids = this.getChildren();
        const newborn = kids.length > beforeCount ? kids[kids.length - 1] : null;
        this.worldSave.pregnancy = null;
        this.callbacks.onChronicle(
          spouse.name,
          newborn
            ? `Joyous Tidings! ${spouse.name} brought ${newborn.name} safely into the world!`
            : `Joyous Tidings! A healthy child was born to your household!`,
          'npc'
        );
      } else {
        const elapsed = Math.max(0, this.worldSave.day - activePreg.conceivedDay);
        const nextTri: 1 | 2 | 3 = elapsed >= 2 ? 3 : elapsed >= 1 ? 2 : 1;
        if (nextTri !== activePreg.trimester) {
          activePreg.trimester = nextTri;
          this.callbacks.onChronicle(
            spouse.name,
            `${spouse.name} entered Trimester ${nextTri} — the little one is due on Day ${activePreg.dueDay}.`,
            'npc'
          );
        }
      }
    }

    const pendingAdopt = this.worldSave.pendingAdoption;
    if (pendingAdopt && this.worldSave.day >= pendingAdopt.arrivalDay) {
      const spouse = this.npcs.find((n) => n.id === pendingAdopt.spouseNpcId && !n.dead);
      if (spouse) {
        const beforeCount = this.getChildren().length;
        this.spawnFamilyChild(spouse, 'adopt');
        const kids = this.getChildren();
        const arrived = kids.length > beforeCount ? kids[kids.length - 1] : null;
        this.callbacks.onChronicle(
          spouse.name,
          arrived
            ? `Adoption Complete! Guild escorts brought ${arrived.name} safely to your home.`
            : `Adoption Complete! Your newly adopted child has arrived home.`,
          'npc'
        );
      }
      this.worldSave.pendingAdoption = null;
    }

    // Family growth & daily spouse hearth moment
    for (const child of this.worldSave.children ?? []) {
      const nextStage = computeChildStage(child.birthDay, this.worldSave.day);
      if (nextStage !== child.stage) {
        child.stage = nextStage;
        this.callbacks.onChronicle(
          child.name,
          `${child.name} has grown into a ${getChildStageLabel(nextStage)}!`,
          'npc'
        );
      }
    }
    if (this.worldSave.spouseNpcId) {
      const spouse = this.npcs.find((n) => n.id === this.worldSave.spouseNpcId && !n.dead);
      if (spouse) {
        const sRel = this.getNpcRelationship(spouse);
        sRel.affinity = Math.min(100, sRel.affinity + 1);
      }
    }
    const ss = this.ensureSettlementState();
    ss.household.dailyFoodConsumed = 0;
    ss.lastSimulatedDay = this.worldSave.day;
    ss.lastSimulatedTimeOfDay = this.worldSave.timeOfDay;
    this.syncSettlementInfrastructure();
  }

  private updateClockAndWeather(dt: number) {
    // Full day-night cycle takes 600 seconds (10 minutes) for relaxed exploration
    this.worldSave.timeOfDay += dt / DAY_CYCLE_SECONDS;
    if (this.worldSave.timeOfDay >= 1) {
      this.worldSave.timeOfDay -= 1;
      this.advanceToNextDawn(0);
    }

    const phase = this.getPhase();
    if (phase !== this.lastPhase) {
      if (phase === 'Dusk') {
        sfx.duskBell();
        this.callbacks.onChronicle('Dusk Bell', 'Lanterns kindle along the eaves as golden dusk settles over the realm.', 'system');
      } else if (phase === 'Night') {
        if (this.worldSave.weather === 'blood_moon') {
          this.callbacks.onChronicle('Nightfall', 'Crimson mist gathers beneath the Blood Moon!', 'omen');
        } else {
          this.callbacks.onChronicle('Nightfall', 'Starlight blankets the frontier in a quiet medieval night.', 'system');
        }
      }
      this.lastPhase = phase;
    }

    this.syncMusicContext();

    // Weather transitions (spring and summer never roll frost_gale)
    const currentSeason = getSeasonForDay(this.worldSave.day);
    if ((currentSeason === 'spring' || currentSeason === 'summer') && this.worldSave.weather === 'frost_gale') {
      this.worldSave.weather = 'clear';
    }
    this.worldSave.weatherTimer -= dt;
    if (this.worldSave.weatherTimer <= 0) {
      this.worldSave.weatherTimer = 95 + Math.random() * 65;
      const roll = Math.random();
      const canSnowSeason = currentSeason === 'autumn' || currentSeason === 'winter';
      const postWorld = getPostEndingWorldState(this.worldSave.threefoldEnding, this.worldSave.consequences);
      const bloodMoonChance = postWorld.bloodMoonDampened ? 0.06 : 0.22;
      let nextW: WeatherType = 'clear';
      if (phase === 'Night' && roll < bloodMoonChance) nextW = 'blood_moon';
      else if (roll < 0.44) nextW = 'rain';
      else if (roll < 0.72) nextW = 'fog';
      else if (canSnowSeason && roll < 0.88) nextW = 'frost_gale';
      this.worldSave.weather = nextW;
      if (nextW === 'blood_moon') {
        this.bloodMoonRaidTimer = 1.5;
        this.callbacks.onChronicle(
          'Blood Moon',
          'A Blood Moon bleeds over the sky! Ashen Coven warbands march from their keeps toward nearby villages!',
          'omen'
        );
      } else {
        this.callbacks.onChronicle('Weather Shift', `The skies shift into ${nextW.replace('_', ' ')}.`, 'system');
      }
    }

    // Periodically regenerate depleted resource nodes, accumulate/melt dynamic snow tiles & decay perishable rations
    if (this.currentZone.kind === 'overworld') {
      this.nodeRespawnTimer += dt;
      if (this.nodeRespawnTimer >= 4.0) {
        this.nodeRespawnTimer = 0;
        this.worldStore.tryRespawnDepletedNodes(this.worldSave.day + this.worldSave.timeOfDay);
      }

      this.snowMeltTimer += dt;
      if (this.snowMeltTimer >= 0.9) {
        this.snowMeltTimer = 0;
        const season = getSeasonForDay(this.worldSave.day);
        const regionDef = getRegionDef(this.activeRegionId);
        const weather = this.worldSave.weather;
        const allowSnowSeason = season === 'autumn' || season === 'winter';
        const shouldAccumulate =
          allowSnowSeason &&
          (weather === 'frost_gale' ||
            (season === 'winter' && weather !== 'rain') ||
            (regionDef.climate === 'frigid' && weather !== 'rain'));
        const shouldMelt =
          !shouldAccumulate &&
          (season === 'spring' ||
            season === 'summer' ||
            weather === 'rain' ||
            regionDef.climate !== 'frigid' ||
            this.getPhase() === 'Day');
        const allowWaterFreeze =
          allowSnowSeason && (weather === 'frost_gale' || (regionDef.climate === 'frigid' && season === 'winter'));
        this.worldStore.tickSnowAndMelt({
          shouldAccumulate,
          shouldMelt,
          allowWaterFreeze,
          accumulateCount: weather === 'frost_gale' ? 48 : regionDef.climate === 'frigid' ? 28 : 18,
          meltCount: weather === 'rain' ? 64 : season === 'spring' || season === 'summer' ? 56 : 34,
          centerTx: Math.floor(this.player.x / TILE_SIZE),
          centerTy: Math.floor(this.player.y / TILE_SIZE),
        });
      }
    }
    this.freshnessDecayTimer += dt;
    if (this.freshnessDecayTimer >= 6.0) {
      const elapsedDays = this.freshnessDecayTimer / DAY_CYCLE_SECONDS;
      this.freshnessDecayTimer = 0;
      this.decayInventoryFreshness(elapsedDays);
    }

    if (this.isMultiplayerHost && Math.floor(this.simTime * 2) !== Math.floor((this.simTime - dt) * 2)) {
      this.callbacks.onSyncClock?.(this.worldSave.day, this.worldSave.timeOfDay, this.worldSave.weather);
    }
  }

  private updatePlayer(dt: number, canvas: HTMLCanvasElement | null) {
    const p = this.player;
    const eff = this.getEffectiveStats();
    p.attackCooldown = Math.max(0, p.attackCooldown - dt);
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.dodgeIframes = Math.max(0, p.dodgeIframes - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.parryWindow = Math.max(0, p.parryWindow - dt);
    this.doorCooldown = Math.max(0, this.doorCooldown - dt);
    this.bufferedPrimaryActionTimer = Math.max(0, this.bufferedPrimaryActionTimer - dt);

    // Update aim angle toward mouse
    if (canvas) {
      const zoom = WORLD_RENDER_ZOOM;
      const camX = Math.round(this.camera.x - canvas.width / (2 * zoom));
      const camY = Math.round(this.camera.y - canvas.height / (2 * zoom));
      this.mouse.worldX = this.mouse.screenX / zoom + camX;
      this.mouse.worldY = this.mouse.screenY / zoom + camY;
      p.aimAngle = Math.atan2(this.mouse.worldY - p.y, this.mouse.worldX - p.x);
      p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    }

    // Stealth & Block (Cannot stealth while mounted!)
    const talentPlayer = this.getClassTalentBonuses();
    const wantsStealth = this.keys.has('c') || this.keys.has('shift') || talentPlayer.forceStealthCloak;
    if (this.character.activeMount !== 'none') {
      if ((this.keys.has('c') || this.keys.has('shift')) && !this.mountStealthWarned) {
        this.mountStealthWarned = true;
        this.spawnFloatingText(p.x, p.y - 24, 'Cannot stealth on a mount!', '#e05545', 0.95);
      }
      if (!this.keys.has('c') && !this.keys.has('shift')) this.mountStealthWarned = false;
      p.stealthing = false;
    } else {
      p.stealthing = wantsStealth;
      this.mountStealthWarned = false;
    }
    const wantsBlock = this.mouse.rightDown || this.keys.has('f');
    if (wantsBlock && !p.blocking) {
      const shield = !eff.twoHanded
        ? this.character.shields.find((s) => s.id === this.character.equippedShieldId)
        : undefined;
      p.parryWindow = (shield?.parryWindow ?? (eff.dualWielding ? 0.17 : 0.12)) + talentPlayer.parryWindowBonusSec;
    }
    p.blocking = wantsBlock;

    // Active timed action progression (eating, drinking, remedies, studying, sleeping, intimacy)
    if (this.timedAction && this.timedActionMeta) {
      this.timedAction.elapsed += dt;
      this.timedActionMeta.particleTimer += dt;
      if (this.timedActionMeta.particleTimer >= 0.34) {
        this.timedActionMeta.particleTimer = 0;
        const k = this.timedAction.kind;
        const pCol =
          k === 'remedy'
            ? '#63e6be'
            : k === 'drink'
              ? '#63a6c9'
              : k === 'study'
                ? '#f7d66d'
                : k === 'intimacy'
                  ? '#ff7b9c'
                  : k === 'sleep'
                    ? '#818cf8'
                    : '#d69754';
        this.spawnParticles(p.x, p.y - 12, pCol, 2, 22);
      }
      if (this.timedAction.elapsed >= this.timedAction.duration) {
        this.finishTimedAction();
      }
    }

    // Movement (includes Mount Speed Bonus + Boots/Ring Speed Bonus!)
    let dx = 0;
    let dy = 0;
    if (!this.timedAction || (this.timedAction.kind !== 'sleep' && this.timedAction.kind !== 'intimacy')) {
      if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    }

    const agiSpeed = 138 + (eff.agility - 10) * 3 + eff.mountSpeed + eff.speedBonus;
    let speed = agiSpeed;
    if (this.timedAction) {
      speed *= this.timedAction.kind === 'sleep' || this.timedAction.kind === 'intimacy' ? 0.1 : 0.56;
    }
    if (p.stealthing) speed *= 0.6;
    if (p.blocking) speed *= 0.55;
    const ptxPre = Math.floor(p.x / TILE_SIZE);
    const ptyPre = Math.floor(p.y / TILE_SIZE);
    const isShelteredNow = this.isShelteredAt(ptxPre, ptyPre);
    const nearHeatNow = this.isNearHeat(p.x, p.y);
    if (this.worldSave.weather === 'frost_gale' && !nearHeatNow && !isShelteredNow) {
      speed *= (eff.warmthBonus ?? 0) >= 20 ? 0.94 : 0.88;
    }

    const enc = this.getEncumbranceState();
    if (enc.overEncumbered) {
      const overRatio = enc.weight / Math.max(1, enc.capacity);
      speed *= Math.max(0.28, 0.56 - (overRatio - 1) * 0.65);
      if ((dx !== 0 || dy !== 0) && this.encumberedWarnTimer <= 0) {
        this.encumberedWarnTimer = 4.8;
        this.spawnFloatingText(p.x, p.y - 26, 'Overencumbered! Movement Slowed', '#e05545', 0.95);
      }
    }

    const tx = Math.floor(p.x / TILE_SIZE);
    const ty = Math.floor(p.y / TILE_SIZE);

    // Infinite chunk streaming around player (overworld only)
    if (this.currentZone.kind === 'overworld') {
      const chunkKey = `${Math.floor(tx / CHUNK_SIZE)},${Math.floor(ty / CHUNK_SIZE)}`;
      if (chunkKey !== this.lastChunkKey) {
        this.lastChunkKey = chunkKey;
        const discovered = this.worldStore.ensureChunksAround(tx, ty, 3);
        if (discovered.length > 0) {
          for (const [ck, vc] of this.worldStore.villageCrops.entries()) {
            if (!this.syncedVillageCropKeys.has(ck)) {
              this.syncedVillageCropKeys.add(ck);
              if (!this.crops.has(ck)) {
                this.crops.set(ck, { ...vc });
              }
            }
          }
          const newestTown = this.towns[this.towns.length - 1];
          if (newestTown) {
            this.callbacks.onChronicle('Frontier Mapped', `Sighted ${newestTown.name} in the outer wilds.`, 'system');
          }
          for (const [sk, sv] of this.worldStore.signLabels.entries()) {
            if (!this.signLabels.has(sk)) {
              this.signLabels.set(sk, { ...sv });
            }
          }
          ensureAllSettlementEconomies(this.worldSave, this.towns);
          this.ensureTownAndWildAnimals();
          this.ensureSettlementCoops();
          this.ensureSettlementDoctors();
          this.ensureSettlementGuards();
        }
      }
    }

    const currentTile = this.getTile(tx, ty);
    if (currentTile === 'cobble_path') speed *= 1.2;
    else if (
      currentTile === 'dirt_path' ||
      currentTile === 'snow_path' ||
      currentTile === 'wood_floor' ||
      currentTile === 'stone_floor' ||
      currentTile === 'woven_rug' ||
      currentTile === 'rush_mat' ||
      currentTile === 'pelt_mat'
    ) {
      speed *= 1.12;
    } else if (currentTile === 'wood_bridge') speed *= 1.08;
    else if (currentTile === 'ice_sheet') speed *= 1.14;
    else if (currentTile === 'peat_bog' || currentTile === 'frost_marsh') speed *= 0.84;
    else if (currentTile === 'trench' || currentTile === 'irrigated_trench') speed *= 0.68;

    const activeBoat =
      this.currentZone.kind === 'overworld' && this.activeBoatId
        ? this.boats.find((b) => b.id === this.activeBoatId) ?? null
        : null;
    if (this.activeBoatId && !activeBoat) {
      this.activeBoatId = null;
    }
    this.nearestBoatId =
      this.currentZone.kind === 'overworld' && !activeBoat ? this.getNearestBoat(108)?.id ?? null : null;

    if (activeBoat) {
      speed = getBoatSpeedForKind(activeBoat.boatKind) * (enc.overEncumbered ? 0.72 : 1);
      if (this.timedAction) speed *= 0.5;
    }

    if (dx !== 0 || dy !== 0) {
      p.isMoving = true;
      if (dx < 0) p.facingView = 'left';
      else if (dx > 0) p.facingView = 'right';
      else if (dy > 0) p.facingView = 'center';
      else {
        p.facingView =
          Math.sin(p.aimAngle) > 0.78 && Math.abs(Math.cos(p.aimAngle)) < 0.62
            ? 'center'
            : p.facing < 0
              ? 'left'
              : 'right';
      }
      const len = Math.hypot(dx, dy);
      const stepX = (dx / len) * speed * dt;
      const stepY = (dy / len) * speed * dt;
      const prevPx = p.x;
      const prevPy = p.y;
      if (activeBoat) {
        this.tryMoveEntityBoat(p, stepX, stepY, 7);
        activeBoat.x = p.x;
        activeBoat.y = p.y;
        activeBoat.facing = p.facing;
        this.boatWakeTimer -= dt;
        if (this.boatWakeTimer <= 0 && Math.hypot(p.x - prevPx, p.y - prevPy) > 0.25) {
          this.boatWakeTimer = 0.14;
          const wakeX = p.x - (dx / len) * 14;
          const wakeY = p.y - (dy / len) * 10;
          this.spawnParticles(wakeX, wakeY, '#cfefff', 2, 24);
        }
      } else {
        this.tryMoveEntity(p, stepX, stepY, 10);
      }
      p.walkPhase += dt * (p.stealthing ? 0.6 : enc.overEncumbered ? 0.65 : 1);

      // Briefly point toward the nearest staircase when player bumps against an un-staired cliff
      if (!activeBoat && this.currentZone.kind === 'overworld' && this.showHillStairIndicators) {
        const blockedX =
          Math.abs(stepX) > 0.05 &&
          Math.abs(p.x - prevPx) < Math.abs(stepX) * 0.25 &&
          !this.collidesAt(prevPx + Math.sign(stepX) * 6, prevPy, 10) &&
          this.isCliffBlockedBetween(prevPx, prevPy, prevPx + Math.sign(stepX) * 6, prevPy, 10);
        const blockedY =
          Math.abs(stepY) > 0.05 &&
          Math.abs(p.y - prevPy) < Math.abs(stepY) * 0.25 &&
          !this.collidesAt(prevPx, prevPy + Math.sign(stepY) * 6, 10) &&
          this.isCliffBlockedBetween(prevPx, prevPy, prevPx, prevPy + Math.sign(stepY) * 6, 10);
        const hitCliff = blockedX || blockedY;
        if (hitCliff) {
          this.cliffBumpTimer = 2.2;
          this.cliffBumpRequeryTimer -= dt;
          if (!this.cliffBumpStair || this.cliffBumpRequeryTimer <= 0) {
            const ptx = Math.floor(p.x / TILE_SIZE);
            const pty = Math.floor(p.y / TILE_SIZE);
            const aheadTx = Math.floor((p.x + (dx / len) * 18) / TILE_SIZE);
            const aheadTy = Math.floor((p.y + (dy / len) * 18) / TILE_SIZE);
            const curElev = this.worldStore.getElevation(ptx, pty);
            const aheadElev = this.worldStore.getElevation(aheadTx, aheadTy);
            const preferred = aheadElev !== curElev ? aheadElev : null;
            this.cliffBumpStair = findNearestCliffStair(
              ptx,
              pty,
              (tx, ty) => this.worldStore.getElevation(tx, ty),
              (tx, ty, dir) => this.worldStore.hasCliffStair(tx, ty, dir),
              preferred,
              22
            );
            this.cliffBumpRequeryTimer = 0.25;
          }
        } else if (this.cliffBumpTimer > 0) {
          this.cliffBumpTimer = Math.max(0, this.cliffBumpTimer - dt);
          if (this.cliffBumpTimer === 0) this.cliffBumpStair = null;
        }
      } else {
        this.cliffBumpTimer = 0;
        this.cliffBumpStair = null;
      }

      // Walk-into-door transition (prevents walking over doors; smoothly enters/exits)
      if (this.doorCooldown <= 0 && (this.currentZone.kind === 'overworld' || this.currentZone.kind === 'interior')) {
        const probeX = p.x + (dx / len) * 16;
        const probeY = p.y + (dy / len) * 16;
        const dtx = Math.floor(probeX / TILE_SIZE);
        const dty = Math.floor(probeY / TILE_SIZE);
        if (this.getTile(dtx, dty) === 'door') {
          this.doorBumpTimer += dt;
          if (this.doorBumpTimer >= 0.14) {
            this.doorBumpTimer = 0;
            if (this.currentZone.kind === 'interior') {
              this.exitToOverworld();
            } else {
              this.enterBuildingDoor(dtx, dty);
            }
            return;
          }
        } else {
          this.doorBumpTimer = 0;
        }
      }
    } else {
      p.isMoving = false;
      p.facingView =
        Math.sin(p.aimAngle) > 0.78 && Math.abs(Math.cos(p.aimAngle)) < 0.62
          ? 'center'
          : p.facing < 0
            ? 'left'
            : 'right';
      this.doorBumpTimer = 0;
      if (this.cliffBumpTimer > 0) {
        this.cliffBumpTimer = Math.max(0, this.cliffBumpTimer - dt * 0.85);
        if (this.cliffBumpTimer === 0) this.cliffBumpStair = null;
      }
    }

    // Buffered click or hold left click for continuous repeatable attack/gather
    if (p.attackCooldown <= 0) {
      const activeSlot = this.getActiveHotbarSlot();
      if (this.bufferedPrimaryActionTimer > 0 && this.isRepeatablePrimarySlot(activeSlot)) {
        const shift = this.bufferedPrimaryActionShift;
        this.bufferedPrimaryActionTimer = 0;
        this.triggerPrimaryAction(this.mouse.worldX, this.mouse.worldY, shift);
      } else if (this.mouse.leftDown && this.isRepeatablePrimarySlot(activeSlot)) {
        this.triggerPrimaryAction(this.mouse.worldX, this.mouse.worldY);
      }
    }

    // Regen & Survival meters (wetness, ambient temperature, shelter, insulation)
    const postWorld = getPostEndingWorldState(this.worldSave.threefoldEnding, this.worldSave.consequences);
    const buffBonuses = aggregateSurvivalBuffBonuses(this.survivalBuffs);
    const stamRegen =
      (this.character.allegianceFaction === 'verdant_circle' ? 23 : 19) *
      postWorld.regenBonusMult *
      buffBonuses.regenMult *
      talentPlayer.staminaRegenMult;
    p.stamina = Math.min(this.character.stats.maxStamina, p.stamina + (p.blocking ? 6 * talentPlayer.staminaRegenMult : stamRegen) * dt);
    if (this.isAnimalPlayer()) {
      p.mana = 0;
      if (this.animalBuffTimers.camo > 0) {
        p.hp = Math.min(eff.maxHp, p.hp + 2.2 * dt);
      }
    } else {
      p.mana = Math.min(
        eff.maxMana,
        p.mana +
          (4.5 + eff.arcana * 0.25) *
            postWorld.regenBonusMult *
            buffBonuses.regenMult *
            talentPlayer.manaRegenMult *
            dt
      );
    }
    const totalHpRegen =
      buffBonuses.hpRegenPerSec +
      talentPlayer.hpRegenPerSec +
      (p.blocking ? talentPlayer.blockHpRegenPerSec : 0);
    if (totalHpRegen > 0 && p.hunger > 15 && p.warmth > 15) {
      p.hp = Math.min(eff.maxHp, p.hp + totalHpRegen * dt);
    }
    const hungerDrain =
      (this.character.race === 'skeleton' ? 0.045 : 0.14) *
      buffBonuses.hungerDrainMult *
      talentPlayer.hungerDrainMult;
    p.hunger = Math.max(0, p.hunger - hungerDrain * dt);

    const env = this.getEnvironmentSurvivalInfo();
    const wadingWater = currentTile === 'water' && !activeBoat;
    const wadingMarsh = !activeBoat && (currentTile === 'marsh' || currentTile === 'peat_bog' || currentTile === 'frost_marsh');
    const exposedRain = !env.sheltered && this.currentZone.kind === 'overworld' && this.worldSave.weather === 'rain';

    if (wadingWater) {
      p.wetness = Math.min(100, p.wetness + 8.5 * dt);
    } else if (exposedRain || wadingMarsh) {
      p.wetness = Math.min(100, p.wetness + (exposedRain ? 3.8 : 2.2) * dt);
    } else if (env.nearHeat) {
      p.wetness = Math.max(0, p.wetness - 13 * dt);
    } else if (env.sheltered) {
      p.wetness = Math.max(0, p.wetness - 3.2 * dt);
    } else {
      p.wetness = Math.max(0, p.wetness - (this.getPhase() === 'Day' ? 1.8 : 0.9) * dt);
    }

    if (env.nearHeat) {
      p.warmth = Math.min(100, p.warmth + 14.5 * dt);
      if (this.getPhase() === 'Day' || env.sheltered) {
        p.hp = Math.min(eff.maxHp, p.hp + 1.5 * dt);
      }
    } else {
      const effectiveTemp = env.feelsLikeTemp + env.coldResist * 0.45;
      if (effectiveTemp >= 9) {
        p.warmth = Math.min(100, p.warmth + 2.2 * dt);
      } else {
        const deficit = Math.max(0.5, 9 - effectiveTemp);
        const chillMitigation = Math.max(0.35, 1 - env.coldResist * 0.014);
        const wetFactor = 1 + (p.wetness / 100) * 0.65;
        const chill = Math.min(2.6, Math.max(0.14, deficit * 0.12 * chillMitigation * wetFactor));
        p.warmth = Math.max(0, p.warmth - chill * dt);
      }
    }

    if (p.hunger <= 0 || p.warmth <= 0) {
      p.hp = Math.max(1, p.hp - 1.5 * dt);
    }
  }

  public isShelteredAt(tx: number, ty: number): boolean {
    if (this.currentZone.kind === 'interior') return true;
    const tile = this.getTile(tx, ty);
    if (tile === 'wood_roof' || tile === 'stone_roof') return true;
    if (this.currentZone.kind === 'dungeon') return false;

    const isEnclosing = (t: TileType) =>
      t === 'wood_wall' ||
      t === 'stone_wall' ||
      t === 'brick_wall' ||
      t === 'door' ||
      t === 'gate_closed' ||
      t === 'wood_roof' ||
      t === 'stone_roof';

    const dirs: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let enclosedSides = 0;
    for (const [dx, dy] of dirs) {
      for (let step = 1; step <= 5; step++) {
        if (isEnclosing(this.getTile(tx + dx * step, ty + dy * step))) {
          enclosedSides += 1;
          break;
        }
      }
    }
    const onFloor = tile === 'wood_floor' || tile === 'stone_floor';
    return enclosedSides >= 4 || (onFloor && enclosedSides >= 3);
  }

  public getEnvironmentSurvivalInfo() {
    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);
    const sheltered = this.isShelteredAt(tx, ty);
    const nearHeat = this.isNearHeat(this.player.x, this.player.y);
    const eff = this.getEffectiveStats();
    const coldResist = eff.warmthBonus ?? 0;

    let baseTemp = 13;
    if (this.currentZone.kind === 'interior') {
      baseTemp = 18;
    } else if (this.currentZone.kind === 'dungeon') {
      baseTemp = 6;
    } else {
      const biome = this.getBiome(tx, ty);
      const regionDef = getRegionDef(this.activeRegionId);
      const regionTempBias = Math.round(regionDef.baseTempOffset * 0.55);
      baseTemp =
        (biome === 'shattered_crags'
          ? 2
          : biome === 'blighted_ruins'
            ? 5
            : biome === 'gloomwood'
              ? 10
              : biome === 'mire_marsh'
                ? 11
                : 14) + regionTempBias;
    }

    const phase = this.getPhase();
    const timeMod =
      this.currentZone.kind === 'interior'
        ? 0
        : phase === 'Day'
          ? 4
          : phase === 'Night'
            ? -8
            : -2;

    const w = this.worldSave.weather;
    const rawWeatherMod =
      this.currentZone.kind !== 'overworld'
        ? 0
        : w === 'frost_gale'
          ? -14
          : w === 'rain'
            ? -5
            : w === 'blood_moon'
              ? -4
              : w === 'fog'
                ? -2
                : 0;
    const weatherMod = sheltered ? Math.round(rawWeatherMod * 0.35) : rawWeatherMod;
    const season = getSeasonForDay(this.worldSave.day);
    const seasonTempMod =
      this.currentZone.kind === 'overworld'
        ? SEASON_META[season].tempOffset
        : Math.round(SEASON_META[season].tempOffset * 0.35);
    const shelterMod = sheltered && this.currentZone.kind === 'overworld' ? 6 : 0;
    const heatMod = nearHeat ? 16 : 0;
    const wetMod = -Math.round(this.player.wetness * 0.08);

    const ambientTemp = Math.round(baseTemp + seasonTempMod + timeMod + weatherMod + shelterMod + heatMod);
    const feelsLikeTemp = Math.round(ambientTemp + wetMod);

    return {
      ambientTemp,
      feelsLikeTemp,
      sheltered,
      nearHeat,
      wetness: Math.round(this.player.wetness),
      coldResist,
    };
  }

  private isNearHeat(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const t = this.getTile(tx + dx, ty + dy);
        if (
          t === 'hearth' ||
          t === 'campfire' ||
          t === 'bakery_oven' ||
          t === 'torch_post' ||
          t === 'forge' ||
          t === 'smelter' ||
          t === 'candelabra' ||
          t === 'iron_lantern'
        )
          return true;
      }
    }
    return false;
  }

  private isCliffBlockedBetween(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    radius: number
  ): boolean {
    return isCliffMoveBlocked(
      fromX,
      fromY,
      toX,
      toY,
      radius,
      (tx, ty) => this.worldStore.getElevation(tx, ty),
      (tx, ty) => this.worldStore.getTile(tx, ty),
      this.worldStore.seed,
      TILE_SIZE
    );
  }

  private tryMoveEntity(
    ent: { x: number; y: number },
    mx: number,
    my: number,
    radius: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    blockGates = false,
    checkCliffs = !tileLookup && this.currentZone.kind === 'overworld'
  ) {
    // Sub-step large impulses (dashes/knockback) so entities cannot tunnel across 32px signs, fences, walls, or cliff edges
    const dist = Math.hypot(mx, my);
    const steps = Math.max(1, Math.ceil(dist / 8));
    const sx = mx / steps;
    const sy = my / steps;
    for (let i = 0; i < steps; i++) {
      let moved = false;
      const nx = ent.x + sx;
      if (
        !this.collidesAt(nx, ent.y, radius, tileLookup, blockGates) &&
        (!checkCliffs || !this.isCliffBlockedBetween(ent.x, ent.y, nx, ent.y, radius))
      ) {
        ent.x = nx;
        moved = true;
      }
      const ny = ent.y + sy;
      if (
        !this.collidesAt(ent.x, ny, radius, tileLookup, blockGates) &&
        (!checkCliffs || !this.isCliffBlockedBetween(ent.x, ent.y, ent.x, ny, radius))
      ) {
        ent.y = ny;
        moved = true;
      }
      if (!moved) break;
    }
  }

  private ensureNotStuck(
    ent: { x: number; y: number },
    radius: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    blockGates = false
  ) {
    if (!this.collidesAt(ent.x, ent.y, radius, tileLookup, blockGates)) return;
    const baseTx = Math.floor(ent.x / TILE_SIZE);
    const baseTy = Math.floor(ent.y / TILE_SIZE);
    for (let r = 1; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const cx = (baseTx + dx) * TILE_SIZE + 16;
          const cy = (baseTy + dy) * TILE_SIZE + 16;
          if (!this.collidesAt(cx, cy, radius, tileLookup, blockGates)) {
            ent.x = cx;
            ent.y = cy;
            return;
          }
        }
      }
    }
  }

  private collidesAt(
    x: number,
    y: number,
    r: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    blockGates = false
  ): boolean {
    const minTx = Math.floor((x - r) / TILE_SIZE);
    const maxTx = Math.floor((x + r) / TILE_SIZE);
    const minTy = Math.floor((y - r) / TILE_SIZE);
    const maxTy = Math.floor((y + r) / TILE_SIZE);
    const readTile = tileLookup ?? ((tx: number, ty: number) => this.getTile(tx, ty));
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = readTile(tx, ty);
        if (isTileSolid(t) || (blockGates && (t === 'town_gate' || t === 'pen_gate'))) return true;
      }
    }
    return false;
  }

  private getDoorOutsideTile(doorTx: number, doorTy: number): { tx: number; ty: number } {
    const candidates: Array<[number, number]> = [
      [doorTx, doorTy + 1],
      [doorTx, doorTy - 1],
      [doorTx - 1, doorTy],
      [doorTx + 1, doorTy],
    ];
    const isInteriorFloor = (t: TileType) =>
      t === 'wood_floor' || t === 'stone_floor' || t === 'woven_rug' || t === 'rush_mat' || t === 'pelt_mat' || t === 'ruin_floor';
    for (const [cx, cy] of candidates) {
      const t = this.worldStore.getTile(cx, cy);
      if (
        !isTileSolid(t) &&
        t !== 'trench' &&
        t !== 'irrigated_trench' &&
        !isInteriorFloor(t) &&
        !this.isBlockingNodeAt(cx, cy)
      ) {
        return { tx: cx, ty: cy };
      }
    }
    for (const [cx, cy] of candidates) {
      const t = this.worldStore.getTile(cx, cy);
      if (!isTileSolid(t) && t !== 'trench' && t !== 'irrigated_trench') {
        return { tx: cx, ty: cy };
      }
    }
    return { tx: doorTx, ty: doorTy + 1 };
  }

  private getBuildingInfoForDoor(tx: number, ty: number): {
    kind:
      | 'hall'
      | 'smithy'
      | 'millhouse'
      | 'cottage'
      | 'sawmill'
      | 'tannery'
      | 'storehouse'
      | 'apothecary'
      | 'butchery'
      | 'fishery'
      | 'tavern'
      | 'brewery'
      | 'house';
    zoneId: string;
    label: string;
    width: number;
    height: number;
    wallTile: TileType;
    floorTile: TileType;
    isCustom: boolean;
    enclosed: boolean;
  } {
    const knownKind = this.worldStore.buildingKinds.get(`${tx},${ty}`);
    const nearTown = this.towns.find((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 26);

    if (knownKind) {
      const townPrefix = nearTown ? `${nearTown.name} ` : 'Frontier ';
      const spec = getBuildingInteriorSpec(knownKind);
      const recordedWall = this.worldStore.buildingWalls.get(`${tx},${ty}`);
      const exteriorWall = detectExteriorBuildingWall(
        tx,
        ty,
        (wx, wy) => this.worldStore.getTile(wx, wy),
        recordedWall,
        spec.wallTile
      );
      return {
        kind: knownKind,
        zoneId: `${knownKind}_${tx}_${ty}`,
        label:
          knownKind === 'hall'
            ? `${townPrefix}Hall`
            : knownKind === 'smithy'
              ? `${townPrefix}Smithy`
              : knownKind === 'millhouse'
                ? `${townPrefix}Mill House`
                : knownKind === 'sawmill'
                  ? `${townPrefix}Sawmill`
                  : knownKind === 'tannery'
                    ? `${townPrefix}Tannery`
                    : knownKind === 'storehouse'
                      ? `${townPrefix}Storehouse`
                      : knownKind === 'apothecary'
                        ? `${townPrefix}Apothecary`
                        : knownKind === 'butchery'
                          ? `${townPrefix}Butchery`
                          : knownKind === 'fishery'
                            ? `${townPrefix}Fishery`
                            : knownKind === 'tavern'
                              ? `${townPrefix}Tavern`
                              : knownKind === 'brewery'
                                ? `${townPrefix}Brewery`
                                : `${townPrefix}Cottage`,
        width: spec.width,
        height: spec.height,
        wallTile: exteriorWall,
        floorTile: spec.floorTile,
        isCustom: false,
        enclosed: true,
      };
    }

    // Survey player-built structure around door by connected same-material walls & roofs
    let stoneAdj = 0;
    let brickAdj = 0;
    let woodAdj = 0;
    let palisadeAdj = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nt = this.worldStore.getTile(tx + dx, ty + dy);
        if (nt === 'stone_wall' || nt === 'stone_roof') stoneAdj += 1;
        else if (nt === 'brick_wall') brickAdj += 1;
        else if (nt === 'wood_palisade') palisadeAdj += 1;
        else if (nt === 'wood_wall' || nt === 'wood_roof') woodAdj += 1;
      }
    }
    const useBrick = brickAdj > stoneAdj && brickAdj >= woodAdj && brickAdj >= palisadeAdj;
    const useStone = !useBrick && stoneAdj > woodAdj && stoneAdj >= palisadeAdj;
    const usePalisade = !useBrick && !useStone && palisadeAdj > woodAdj;
    const matchWall: TileType = useBrick
      ? 'brick_wall'
      : useStone
        ? 'stone_wall'
        : usePalisade
          ? 'wood_palisade'
          : 'wood_wall';
    const matchRoof: TileType = useBrick || useStone ? 'stone_roof' : 'wood_roof';
    const matchFloor: TileType = useBrick || useStone ? 'stone_floor' : 'wood_floor';

    const visited = new Set<string>([`${tx},${ty}`]);
    const queue: Array<[number, number]> = [[tx, ty]];
    let minX = tx;
    let maxX = tx;
    let minY = ty;
    let maxY = ty;
    let wallCount = 0;
    let roofCount = 0;

    while (queue.length > 0 && visited.size < 260) {
      const [cx, cy] = queue.shift()!;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (Math.abs(nx - tx) > 12 || Math.abs(ny - ty) > 10) continue;
          const k = `${nx},${ny}`;
          if (visited.has(k)) continue;
          const nt = this.worldStore.getTile(nx, ny);
          if (
            nt === matchWall ||
            nt === matchRoof ||
            nt === 'door' ||
            nt === 'wood_floor' ||
            nt === 'stone_floor'
          ) {
            visited.add(k);
            queue.push([nx, ny]);
            if (nt === matchWall) wallCount += 1;
            if (nt === matchRoof) roofCount += 1;
            minX = Math.min(minX, nx);
            maxX = Math.max(maxX, nx);
            minY = Math.min(minY, ny);
            maxY = Math.max(maxY, ny);
          }
        }
      }
    }

    const enclosed = wallCount >= 6 && roofCount >= 1;
    const width = Math.max(5, Math.min(19, maxX - minX + 1));
    const height = Math.max(5, Math.min(15, maxY - minY + 1));
    const townPrefix = nearTown ? `${nearTown.name} ` : 'Frontier ';
    return {
      kind: 'house',
      zoneId: `house_${tx}_${ty}`,
      label: `${townPrefix}Homestead`,
      width,
      height,
      wallTile: matchWall,
      floorTile: matchFloor,
      isCustom: true,
      enclosed,
    };
  }

  private updateCrops(dt: number) {
    const isRaining = this.worldSave.weather === 'rain';
    const season = getSeasonForDay(this.worldSave.day);
    for (const crop of this.crops.values()) {
      if (isRaining || (!crop.watered && this.isTileIrrigated(crop.tx, crop.ty))) {
        crop.watered = true;
      }
      if (crop.stage >= 3) continue;
      const baseRate = crop.watered ? 6.5 : 2.2;
      const seasonMult = Math.max(0.25, getSeasonalCropMultiplier(crop.type, season));
      crop.growthProgress += baseRate * seasonMult * dt;
      if (crop.growthProgress >= 100) {
        crop.growthProgress = 0;
        crop.stage = Math.min(3, crop.stage + 1);
        this.callbacks.onSyncCrop?.(crop, false);
      }
    }
  }

  private rebuildEnemySpatialIndex() {
    this.enemySpatialIndex.clear();
    this.enemySpatialCells.clear();
    for (const enemy of this.enemies) {
      this.addEnemyToSpatialIndex(enemy);
    }
  }

  private addEnemyToSpatialIndex(enemy: Enemy) {
    const cellX = Math.floor(enemy.x / this.enemySpatialCellSize);
    const cellY = Math.floor(enemy.y / this.enemySpatialCellSize);
    const key = `${cellX},${cellY}`;
    const bucket = this.enemySpatialIndex.get(key);
    if (bucket) bucket.push(enemy);
    else this.enemySpatialIndex.set(key, [enemy]);
    this.enemySpatialCells.set(enemy, key);
  }

  private updateEnemySpatialIndex(enemy: Enemy) {
    const cellX = Math.floor(enemy.x / this.enemySpatialCellSize);
    const cellY = Math.floor(enemy.y / this.enemySpatialCellSize);
    const nextKey = `${cellX},${cellY}`;
    const previousKey = this.enemySpatialCells.get(enemy);
    if (previousKey === nextKey) return;

    if (previousKey) {
      const previousBucket = this.enemySpatialIndex.get(previousKey);
      if (previousBucket) {
        const index = previousBucket.indexOf(enemy);
        if (index >= 0) previousBucket.splice(index, 1);
        if (previousBucket.length === 0) this.enemySpatialIndex.delete(previousKey);
      }
    }
    this.addEnemyToSpatialIndex(enemy);
  }

  private removeEnemyFromSpatialIndex(enemy: Enemy) {
    const key = this.enemySpatialCells.get(enemy);
    if (!key) return;
    const bucket = this.enemySpatialIndex.get(key);
    if (bucket) {
      const index = bucket.indexOf(enemy);
      if (index >= 0) bucket.splice(index, 1);
      if (bucket.length === 0) this.enemySpatialIndex.delete(key);
    }
    this.enemySpatialCells.delete(enemy);
  }

  private findNearestEnemy(
    x: number,
    y: number,
    radius: number,
    isEligible: (enemy: Enemy) => boolean = () => true
  ): Enemy | null {
    const minCellX = Math.floor((x - radius) / this.enemySpatialCellSize);
    const maxCellX = Math.floor((x + radius) / this.enemySpatialCellSize);
    const minCellY = Math.floor((y - radius) / this.enemySpatialCellSize);
    const maxCellY = Math.floor((y + radius) / this.enemySpatialCellSize);
    const radiusSquared = radius * radius;
    let nearest: Enemy | null = null;
    let nearestDistanceSquared = radiusSquared;

    for (let cellY = minCellY; cellY <= maxCellY; cellY++) {
      for (let cellX = minCellX; cellX <= maxCellX; cellX++) {
        const bucket = this.enemySpatialIndex.get(`${cellX},${cellY}`);
        if (!bucket) continue;
        for (const enemy of bucket) {
          if (!isEligible(enemy)) continue;
          const dx = enemy.x - x;
          const dy = enemy.y - y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared < nearestDistanceSquared) {
            nearest = enemy;
            nearestDistanceSquared = distanceSquared;
          }
        }
      }
    }

    return nearest;
  }

  private hasEnemyWithin(x: number, y: number, radius: number): boolean {
    return this.findNearestEnemy(x, y, radius, (enemy) => enemy.hp > 0) !== null;
  }

  private tickLivingWorldSystems(dt: number) {
    tickSurvivalBuffs(this.survivalBuffs, dt);

    const nearHeat = this.isNearHeat(this.player.x, this.player.y);
    if (nearHeat) {
      this.hearthWarmTimer += dt;
      if (this.hearthWarmTimer >= 3.2) {
        this.hearthWarmTimer = 0;
        const hadBuff = Boolean(this.survivalBuffs.hearth_warmth);
        grantSurvivalBuff(this.survivalBuffs, 'hearth_warmth');
        if (!hadBuff) {
          this.spawnFloatingText(this.player.x, this.player.y - 24, 'Hearth Warmth Granted', '#f7b267', 0.92);
        }
      }
    } else {
      this.hearthWarmTimer = Math.max(0, this.hearthWarmTimer - dt * 0.5);
    }

    if (
      this.currentZone.kind === 'overworld' &&
      !this.timedAction &&
      this.getPhase() !== 'Night' &&
      this.player.isMoving &&
      this.worldSave.weather !== 'blood_moon'
    ) {
      this.roadsideEncounterTimer -= dt;
      if (this.roadsideEncounterTimer <= 0) {
        this.roadsideEncounterTimer = 115 + Math.random() * 75;
        const tx = Math.floor(this.player.x / TILE_SIZE);
        const ty = Math.floor(this.player.y / TILE_SIZE);
        const onRoadOrWilds = !this.getTownForPoint(tx, ty, 14) && !this.hasEnemyWithin(this.player.x, this.player.y, 240);
        if (onRoadOrWilds) {
          const enc = rollRoadsideEncounter(this.activeRegionId, this.getPhase(), this.worldSave.weather);
          if (enc.goldDelta > 0) this.character.gold += enc.goldDelta;
          if (enc.xpDelta > 0) this.addXp(enc.xpDelta);
          if (enc.karmaDelta > 0) {
            this.character.factions.hearthwardens = (this.character.factions.hearthwardens ?? 0) + enc.karmaDelta;
            const conseq = this.ensureWorldConsequences();
            conseq.settlementsProtected += 1;
          }
          if (enc.grantBuff) {
            grantSurvivalBuff(this.survivalBuffs, enc.grantBuff);
          }
          if (enc.rewardItemId && enc.rewardItemCount) {
            this.addItem(enc.rewardItemId, enc.rewardItemCount);
          }
          this.spawnParticles(this.player.x, this.player.y - 10, '#f7d66d', 10, 50);
          this.spawnFloatingText(this.player.x, this.player.y - 28, enc.floatingText, '#f7d66d', 1.05);
          this.callbacks.onChronicle(enc.title, enc.chronicleText, 'npc');
        }
      }
    }
  }

  private relocateFollowerColonistsNearPlayer() {
    const followers = this.colonists.filter((c) => getColonistStance(c) === 'follow_hero');
    followers.forEach((col, idx) => {
      const slot = computeCompanionFollowSlot(this.player.x, this.player.y, this.player.facing, idx, followers.length);
      col.x = slot.x;
      col.y = slot.y;
      col.vx = 0;
      col.vy = 0;
      this.ensureNotStuck(col, 9);
    });
  }

  private canNpcReachTileStrict(fromTx: number, fromTy: number, toTx: number, toTy: number): boolean {
    if (fromTx === toTx && fromTy === toTy) return true;
    const goalTile = this.worldStore.getTile(toTx, toTy);
    const goalIsInteractable =
      goalTile === 'door' || goalTile === 'chest' || goalTile === 'forge' || goalTile === 'anvil' || goalTile === 'smelter' || goalTile === 'carpenter_bench' || isTileSolid(goalTile);

    const isGoalReached = (cx: number, cy: number) => {
      if (cx === toTx && cy === toTy) return true;
      if (goalIsInteractable && Math.abs(cx - toTx) + Math.abs(cy - toTy) === 1) return true;
      return false;
    };

    const visited = new Set<string>([`${fromTx},${fromTy}`]);
    const queue: Array<[number, number]> = [[fromTx, fromTy]];
    let steps = 0;
    const dirs: Array<[number, number]> = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    while (queue.length > 0 && steps < 900) {
      const [cx, cy] = queue.shift()!;
      if (isGoalReached(cx, cy)) return true;
      steps++;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (Math.abs(nx - fromTx) > 28 || Math.abs(ny - fromTy) > 28) continue;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        if (this.isTileBlockedForNpc(nx, ny)) continue;
        if (!this.worldStore.canTraverseElevation(cx, cy, nx, ny)) continue;
        visited.add(key);
        queue.push([nx, ny]);
      }
    }
    return false;
  }

  private updateColonists(dt: number) {
    const isOverworld = this.currentZone.kind === 'overworld';
    const hearthX = HEARTH_TX * TILE_SIZE + 16;
    const hearthY = HEARTH_TY * TILE_SIZE + 16;
    const covenAllied = this.isPlayerAlliedWithAshenCoven();
    const followers = this.colonists.filter((c) => getColonistStance(c) === 'follow_hero');
    const ss = this.ensureSettlementState();

    this.settlementInfraSyncTimer -= dt;
    if (this.settlementInfraSyncTimer <= 0) {
      this.settlementInfraSyncTimer = 1.5;
      this.syncSettlementInfrastructure();
    }

    const tileLookup = (tx: number, ty: number) => this.getTile(tx, ty);
    const settlementCtx: SettlementWorldContext = {
      day: this.worldSave.day,
      timeOfDay: this.worldSave.timeOfDay,
      weather: this.worldSave.weather,
      simTimeSec: this.simTime,
      crops: this.crops,
      animals: this.animals,
      hearthTx: HEARTH_TX,
      hearthTy: HEARTH_TY,
      tileSize: TILE_SIZE,
      getTile: (tx, ty) => this.worldStore.getTile(tx, ty),
      isTileSolid,
      canReachTile: (fromTx, fromTy, toTx, toTy) => this.canNpcReachTileStrict(fromTx, fromTy, toTx, toTy),
      moveTowardPoint: (resident, targetX, targetY, speed, stepDt, reachDist = 26) => {
        const dist = Math.hypot(targetX - resident.x, targetY - resident.y);
        if (dist <= reachDist) {
          this.npcPaths.delete(resident.id);
          return { arrived: true, blocked: false };
        }
        const proxyNpc = {
          id: resident.id,
          name: resident.name,
          roleTitle: resident.role,
          x: resident.x,
          y: resident.y,
          homeTx: HEARTH_TX,
          homeTy: HEARTH_TY,
          spriteKey: resident.spriteKey,
          faction: 'refugee' as const,
          factionId: 'hearthwardens' as const,
          persona: '',
          canTrade: false,
          canRecruit: false,
          recruited: true,
          facing: resident.facing,
          lookAngle: resident.lookAngle,
          walkPhase: resident.walkPhase,
          insideZoneId: resident.insideZoneId ?? undefined,
          insideFloor: resident.insideFloor,
        };
        const arrived = this.moveNpcToward(proxyNpc, targetX, targetY, speed, stepDt, reachDist, tileLookup, 0.72);
        resident.x = proxyNpc.x;
        resident.y = proxyNpc.y;
        resident.facing = proxyNpc.facing;
        resident.lookAngle = proxyNpc.lookAngle;
        resident.walkPhase = proxyNpc.walkPhase;
        const pState = this.npcPaths.get(resident.id);
        const blocked = Boolean(pState && pState.stuckTimer > 0.48 && !arrived);
        return { arrived, blocked };
      },
      findNearbyTiles: (cx, cy, radius, predicate) => {
        const out: Array<{ tx: number; ty: number; tile: TileType }> = [];
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const tx = cx + dx;
            const ty = cy + dy;
            const tile = this.worldStore.getTile(tx, ty);
            if (predicate(tile, tx, ty)) {
              out.push({ tx, ty, tile });
            }
          }
        }
        return out;
      },
      syncCrop: this.callbacks.onSyncCrop,
      spawnFx: (x, y, text, color) => this.spawnFloatingText(x, y, text, color, 0.85),
      nearbyEnemyDanger: (resident) =>
        Boolean(
          this.findNearestEnemy(
            resident.x,
            resident.y,
            240,
            (enemy) => !covenAllied || enemy.aggroedByPlayer || enemy.raidTownName === 'Hearth'
          )
        ),
    };

    for (const col of this.colonists) {
      const stance = getColonistStance(col);
      if (!isOverworld && stance !== 'follow_hero') {
        col.vx = 0;
        col.vy = 0;
        // Residents sheltered indoors still advance their needs/sleep smoothly
        if (this.activeRegionId === 'heartlands') {
          stepResidentAutonomousBehavior(ss, col, settlementCtx, dt);
        }
        continue;
      }
      if (isOverworld && stance !== 'follow_hero' && this.activeRegionId !== 'heartlands') {
        col.vx = 0;
        col.vy = 0;
        continue;
      }

      const prevColX = col.x;
      const prevColY = col.y;
      if (!col.insideZoneId) {
        this.ensureNotStuck(col, 9);
      }
      col.attackCooldown = Math.max(0, col.attackCooldown - dt);
      col.hitFlash = Math.max(0, col.hitFlash - dt);
      const nearHeat = this.isNearHeat(col.x, col.y);
      col.warmth =
        nearHeat || this.currentZone.kind === 'interior' || Boolean(col.insideZoneId)
          ? Math.min(100, col.warmth + 12 * dt)
          : Math.max(0, col.warmth - (this.worldSave.weather === 'frost_gale' ? 1.4 : 0.35) * dt);

      // Run grounded autonomous settlement survival & work engine
      stepResidentAutonomousBehavior(ss, col, settlementCtx, dt);

      // Combat engagement for invited expedition followers or active Guards
      const isGuardOrFollower = stance === 'follow_hero' || col.profession === 'guard';
      let nearestEnemy = isGuardOrFollower
        ? this.findNearestEnemy(
            col.x,
            col.y,
            260,
            (enemy) => !covenAllied || enemy.aggroedByPlayer || enemy.raidTownName === 'Hearth'
          )
        : null;
      if (!nearestEnemy && stance === 'follow_hero') {
        nearestEnemy = this.findNearestEnemy(
          this.player.x,
          this.player.y,
          240,
          (enemy) => !covenAllied || enemy.aggroedByPlayer || enemy.raidTownName === 'Hearth'
        );
      }

      tickColonistFieldRecovery(col, {
        nearHeat,
        sheltered: this.currentZone.kind === 'interior' || Boolean(col.insideZoneId),
        inCombat: Boolean(nearestEnemy),
        dt,
      });

      if (nearestEnemy && !col.insideZoneId) {
        col.state = 'combat';
        const dx = nearestEnemy.x - col.x;
        const dy = nearestEnemy.y - col.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        col.facing = dx >= 0 ? 1 : -1;

        if (col.role === 'vanguard' || col.profession === 'guard') {
          if (dist > 34) {
            this.tryMoveEntity(col, (dx / dist) * 94 * dt, (dy / dist) * 94 * dt, 9);
          } else if (col.attackCooldown <= 0) {
            col.attackCooldown = 0.85;
            this.damageEnemy(nearestEnemy, 18, false, (dx / dist) * 90, (dy / dist) * 90, 'colonist');
          }
        } else if (col.role === 'ranger' || col.role === 'acolyte') {
          if (dist < 110) {
            this.tryMoveEntity(col, (-dx / dist) * 74 * dt, (-dy / dist) * 74 * dt, 9);
          } else if (dist > 200) {
            this.tryMoveEntity(col, (dx / dist) * 74 * dt, (dy / dist) * 74 * dt, 9);
          }
          if (col.attackCooldown <= 0) {
            col.attackCooldown = col.role === 'ranger' ? 1.1 : 1.3;
            const ang = Math.atan2(dy, dx);
            this.projectiles.push({
              id: `cp_${Math.random()}`,
              kind: col.role === 'acolyte' ? 'spell' : 'arrow',
              owner: 'colonist',
              x: col.x,
              y: col.y,
              vx: Math.cos(ang) * 320,
              vy: Math.sin(ang) * 320,
              damage: col.role === 'acolyte' ? 20 : 16,
              radius: 5,
              life: 0.9,
              maxLife: 0.9,
              color: col.role === 'acolyte' ? '#b678db' : '#e8e6e1',
              piercedIds: [],
              bouncesLeft: 0,
            });
            const heroEff = this.getEffectiveStats();
            if (col.role === 'acolyte' && this.player.hp < heroEff.maxHp) {
              this.player.hp = Math.min(heroEff.maxHp, this.player.hp + 5);
            }
          }
        } else {
          if (dist < 42 && col.attackCooldown <= 0) {
            col.attackCooldown = 1.2;
            this.damageEnemy(nearestEnemy, 10, false, 0, 0, 'colonist');
          }
        }
      } else if (stance === 'follow_hero') {
        col.state = 'idle';
        const followerIdx = Math.max(0, followers.indexOf(col));
        const slot = computeCompanionFollowSlot(this.player.x, this.player.y, this.player.facing, followerIdx, followers.length);
        const dx = slot.x - col.x;
        const dy = slot.y - col.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 16) {
          const speed = dist > 140 ? 132 : 102;
          settlementCtx.moveTowardPoint(col, slot.x, slot.y, speed, dt, 16);
        } else {
          col.facing = this.player.facing;
        }
        const heroEff = this.getEffectiveStats();
        if (col.role === 'acolyte' && this.player.hp < heroEff.maxHp && col.attackCooldown <= 0) {
          col.attackCooldown = 3.2;
          this.player.hp = Math.min(heroEff.maxHp, this.player.hp + 6);
          this.spawnParticles(this.player.x, this.player.y - 8, '#63e6be', 4, 24);
        }
      } else if (col.warmth < 35 && !col.insideZoneId) {
        const dx = hearthX - col.x;
        const dy = hearthY - col.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 48) {
          this.tryMoveEntity(col, (dx / dist) * 72 * dt, (dy / dist) * 72 * dt, 9);
        }
      }

      const invDt = 1 / Math.max(dt, 0.0001);
      col.vx = (col.x - prevColX) * invDt;
      col.vy = (col.y - prevColY) * invDt;
    }
  }

  private adjustTownEconomyStock(
    npc: WorldNPC,
    deltas: Record<string, number>,
    treasuryDelta = 0
  ) {
    const { settlement } = this.getSettlementEconomyForNpc(npc);
    if (!settlement) return;
    for (const [itemId, amt] of Object.entries(deltas)) {
      settlement.stock[itemId] = Math.max(0, Math.min(80, (settlement.stock[itemId] ?? 0) + amt));
    }
    if (treasuryDelta !== 0) {
      settlement.treasuryGold = Math.max(1000, settlement.treasuryGold + treasuryDelta);
    }
  }

  private npcGreetTimer = 0;
  private hasGreetedOnEntry = false;

  private isTileBlockedForNpc(
    tx: number,
    ty: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    checkBlockingNodes = !tileLookup
  ): boolean {
    const t = tileLookup ? tileLookup(tx, ty) : this.worldStore.getTile(tx, ty);
    if (isTileSolid(t) || t === 'trench' || t === 'irrigated_trench') return true;
    if (checkBlockingNodes && this.isBlockingNodeAt(tx, ty)) return true;
    return false;
  }

  private hasClearNpcLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tileLookup?: (tx: number, ty: number) => TileType
  ): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist > 320) return false;
    const steps = Math.max(2, Math.ceil(dist / 12));
    let prevX = x1;
    let prevY = y1;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      if (this.collidesAt(sx, sy, 8, tileLookup)) return false;
      if (!tileLookup && this.isCliffBlockedBetween(prevX, prevY, sx, sy, 8)) {
        return false;
      }
      if (!tileLookup && this.isBlockingNodeAt(Math.floor(sx / TILE_SIZE), Math.floor(sy / TILE_SIZE))) {
        return false;
      }
      prevX = sx;
      prevY = sy;
    }
    return true;
  }

  private findClosestWalkableNpcTile(
    tx: number,
    ty: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    maxRadius = 4,
    checkBlockingNodes = !tileLookup
  ): { tx: number; ty: number } {
    if (!this.isTileBlockedForNpc(tx, ty, tileLookup, checkBlockingNodes)) return { tx, ty };
    for (let r = 1; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          if (!this.isTileBlockedForNpc(tx + dx, ty + dy, tileLookup, checkBlockingNodes)) {
            return { tx: tx + dx, ty: ty + dy };
          }
        }
      }
    }
    return { tx, ty };
  }

  private findNpcGridPath(
    startTx: number,
    startTy: number,
    rawGoalTx: number,
    rawGoalTy: number,
    tileLookup?: (tx: number, ty: number) => TileType
  ): Array<{ tx: number; ty: number }> {
    const tileCache = new Map<string, TileType>();
    const cachedTileLookup = (tx: number, ty: number): TileType => {
      const key = `${tx},${ty}`;
      const cached = tileCache.get(key);
      if (cached !== undefined) return cached;
      const tile = tileLookup ? tileLookup(tx, ty) : this.worldStore.getTile(tx, ty);
      tileCache.set(key, tile);
      return tile;
    };
    const checkBlockingNodes = !tileLookup;
    const goal = this.findClosestWalkableNpcTile(
      rawGoalTx,
      rawGoalTy,
      cachedTileLookup,
      3,
      checkBlockingNodes
    );
    const sx = startTx;
    const sy = startTy;
    const gx = goal.tx;
    const gy = goal.ty;
    if (sx === gx && sy === gy) return [];

    const pad = 16;
    const minX = Math.min(sx, gx) - pad;
    const maxX = Math.max(sx, gx) + pad;
    const minY = Math.min(sy, gy) - pad;
    const maxY = Math.max(sy, gy) + pad;

    const startKey = `${sx},${sy}`;
    const goalKey = `${gx},${gy}`;
    const gScore = new Map<string, number>([[startKey, 0]]);
    const cameFrom = new Map<string, { x: number; y: number }>();
    const closed = new Set<string>();
    const heap: Array<{ x: number; y: number; f: number; k: string }> = [
      { x: sx, y: sy, f: Math.hypot(gx - sx, gy - sy), k: startKey },
    ];
    const pushHeap = (node: { x: number; y: number; f: number; k: string }) => {
      heap.push(node);
      let idx = heap.length - 1;
      while (idx > 0) {
        const parent = (idx - 1) >> 1;
        if (heap[parent].f <= heap[idx].f) break;
        const tmp = heap[parent];
        heap[parent] = heap[idx];
        heap[idx] = tmp;
        idx = parent;
      }
    };
    const popHeap = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        let idx = 0;
        while (true) {
          const left = idx * 2 + 1;
          const right = left + 1;
          let smallest = idx;
          if (left < heap.length && heap[left].f < heap[smallest].f) smallest = left;
          if (right < heap.length && heap[right].f < heap[smallest].f) smallest = right;
          if (smallest === idx) break;
          const tmp = heap[idx];
          heap[idx] = heap[smallest];
          heap[smallest] = tmp;
          idx = smallest;
        }
      }
      return top;
    };

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [1, -1, 1.414],
      [-1, 1, 1.414],
      [-1, -1, 1.414],
    ];
    let bestClosest = { x: sx, y: sy, h: Math.hypot(gx - sx, gy - sy) };
    let expansions = 0;
    let reached = false;

    while (heap.length > 0 && expansions < 650) {
      const cur = popHeap();
      if (cur.k === goalKey) {
        reached = true;
        break;
      }
      if (closed.has(cur.k)) continue;
      closed.add(cur.k);
      expansions++;

      const curH = Math.hypot(gx - cur.x, gy - cur.y);
      if (curH < bestClosest.h && !(cur.x === sx && cur.y === sy)) {
        bestClosest = { x: cur.x, y: cur.y, h: curH };
      }

      const curG = gScore.get(cur.k) ?? Infinity;
      for (const [dx, dy, distMult] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
        const nk = `${nx},${ny}`;
        if (closed.has(nk)) continue;
        if (this.isTileBlockedForNpc(nx, ny, cachedTileLookup, checkBlockingNodes)) continue;
        if (!tileLookup && !this.worldStore.canTraverseElevation(cur.x, cur.y, nx, ny)) continue;
        if (dx !== 0 && dy !== 0) {
          if (
            this.isTileBlockedForNpc(cur.x + dx, cur.y, cachedTileLookup, checkBlockingNodes) ||
            this.isTileBlockedForNpc(cur.x, cur.y + dy, cachedTileLookup, checkBlockingNodes)
          ) {
            continue;
          }
        }
        const tt = cachedTileLookup(nx, ny);
        const terrainCost =
          tt === 'cobble_path' ||
          tt === 'wood_bridge' ||
          tt === 'town_gate' ||
          tt === 'pen_gate' ||
          tt === 'gate_open' ||
          tt === 'wood_floor' ||
          tt === 'stone_floor'
            ? 1.0
            : tt === 'dirt_path'
              ? 1.1
              : tt === 'grass' || tt === 'tilled_soil'
                ? 1.3
                : 1.5;
        const tentG = curG + distMult * terrainCost;
        if (tentG < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, tentG);
          cameFrom.set(nk, { x: cur.x, y: cur.y });
          pushHeap({ x: nx, y: ny, f: tentG + Math.hypot(gx - nx, gy - ny), k: nk });
        }
      }
    }

    const endPt = reached ? { x: gx, y: gy } : { x: bestClosest.x, y: bestClosest.y };
    const rev: Array<{ tx: number; ty: number }> = [];
    let traceKey = `${endPt.x},${endPt.y}`;
    let guard = 0;
    while (traceKey !== startKey && guard < 180) {
      const [px, py] = traceKey.split(',').map(Number);
      rev.push({ tx: px, ty: py });
      const prev = cameFrom.get(traceKey);
      if (!prev) break;
      traceKey = `${prev.x},${prev.y}`;
      guard++;
    }
    rev.reverse();
    return rev;
  }

  private moveNpcToward(
    npc: WorldNPC,
    targetX: number,
    targetY: number,
    speed: number,
    dt: number,
    reachDist: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    walkAnimRate = 0.72
  ): boolean {
    const dist = Math.hypot(targetX - npc.x, targetY - npc.y);
    if (dist <= reachDist) {
      this.npcPaths.delete(npc.id);
      this.npcLineOfSightCache.delete(npc);
      return true;
    }

    let stepTargetX = targetX;
    let stepTargetY = targetY;

    const goalTx = Math.floor(targetX / TILE_SIZE);
    const goalTy = Math.floor(targetY / TILE_SIZE);
    const goalKey = `${goalTx},${goalTy}`;

    const startTileKey = `${Math.floor(npc.x / TILE_SIZE)},${Math.floor(npc.y / TILE_SIZE)}`;
    const lineCheckKey = `${this.currentZone.kind}:${this.currentZone.id}:${this.currentZone.floor}:${startTileKey}:${goalKey}`;
    const cachedLineCheck = this.npcLineOfSightCache.get(npc);
    const lineCheckStillFresh =
      cachedLineCheck?.key === lineCheckKey && this.simTime - cachedLineCheck.checkedAt < 0.12;
    let directClear: boolean;
    if (lineCheckStillFresh) {
      directClear = cachedLineCheck.directClear;
    } else {
      directClear =
        !this.isTileBlockedForNpc(goalTx, goalTy, tileLookup) &&
        this.hasClearNpcLine(npc.x, npc.y, targetX, targetY, tileLookup);
      this.npcLineOfSightCache.set(npc, {
        key: lineCheckKey,
        directClear,
        checkedAt: this.simTime,
      });
    }

    if (directClear) {
      this.npcPaths.delete(npc.id);
    } else {
      let state = this.npcPaths.get(npc.id);
      if (
        !state ||
        state.goalKey !== goalKey ||
        (this.simTime >= state.retryAt && (state.path.length === 0 || state.stuckTimer > 0.45))
      ) {
        const startTx = Math.floor(npc.x / TILE_SIZE);
        const startTy = Math.floor(npc.y / TILE_SIZE);
        const path = this.findNpcGridPath(startTx, startTy, goalTx, goalTy, tileLookup);
        state = {
          goalKey,
          path,
          stuckTimer: 0,
          retryAt: this.simTime + 0.8,
          lastX: npc.x,
          lastY: npc.y,
        };
        this.npcPaths.set(npc.id, state);
      }
      while (state.path.length > 0) {
        const wpx = state.path[0].tx * TILE_SIZE + 16;
        const wpy = state.path[0].ty * TILE_SIZE + 16;
        if (Math.hypot(wpx - npc.x, wpy - npc.y) <= 10) {
          state.path.shift();
        } else {
          break;
        }
      }
      if (state.path.length > 0) {
        stepTargetX = state.path[0].tx * TILE_SIZE + 16;
        stepTargetY = state.path[0].ty * TILE_SIZE + 16;
      }
    }

    const dx = stepTargetX - npc.x;
    const dy = stepTargetY - npc.y;
    const sDist = Math.max(0.001, Math.hypot(dx, dy));
    const step = Math.min(sDist, speed * dt);
    const prevX = npc.x;
    const prevY = npc.y;

    const checkNpcCliffs = !npc.insideZoneId;
    this.tryMoveEntity(npc, (dx / sDist) * step, (dy / sDist) * step, 9, tileLookup, false, checkNpcCliffs);

    const moved = Math.hypot(npc.x - prevX, npc.y - prevY);
    const cached = this.npcPaths.get(npc.id);
    if (moved < 0.2 * step) {
      // Gentle perpendicular corner slide before forcing repath
      const slideSign = npc.id.charCodeAt(npc.id.length - 1) % 2 === 0 ? 1 : -1;
      this.tryMoveEntity(
        npc,
        (-dy / sDist) * speed * 0.55 * dt * slideSign,
        (dx / sDist) * speed * 0.55 * dt * slideSign,
        9,
        tileLookup,
        false,
        checkNpcCliffs
      );
    }

    const totalMoved = Math.hypot(npc.x - prevX, npc.y - prevY);
    if (cached) {
      if (totalMoved < 0.25 * step) {
        cached.stuckTimer += dt;
        if (cached.stuckTimer > 0.5) {
          this.npcWanderGoals.delete(npc.id);
        }
      } else {
        cached.stuckTimer = 0;
        cached.lastX = npc.x;
        cached.lastY = npc.y;
      }
    }

    if (totalMoved > 0.05) {
      npc.walkPhase = (npc.walkPhase ?? 0) + dt * walkAnimRate;
      npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.8);
      npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
    }

    return Math.hypot(targetX - npc.x, targetY - npc.y) <= reachDist;
  }

  private pickNpcWanderGoal(
    npc: WorldNPC,
    anchorTx: number,
    anchorTy: number,
    minR: number,
    maxR: number,
    tileLookup?: (tx: number, ty: number) => TileType
  ): { tx: number; ty: number } {
    for (let attempt = 0; attempt < 16; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = minR + Math.random() * (maxR - minR);
      const tx = Math.round(anchorTx + Math.cos(ang) * rad);
      const ty = Math.round(anchorTy + Math.sin(ang) * rad);
      if (this.isTileBlockedForNpc(tx, ty, tileLookup)) continue;
      const t = tileLookup ? tileLookup(tx, ty) : this.worldStore.getTile(tx, ty);
      if (t === 'pen_gate' && npc.occupation !== 'farmer') continue;
      if (!this.collidesAt(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 9, tileLookup)) {
        return { tx, ty };
      }
    }
    return this.findClosestWalkableNpcTile(anchorTx, anchorTy, tileLookup, 3);
  }

  private findWalkableInteriorSpot(
    fm: FloorMapData,
    npc: WorldNPC,
    isWorkshopNpc: boolean
  ): { tx: number; ty: number } {
    let h = 0;
    for (let i = 0; i < npc.id.length; i++) h = (h * 31 + npc.id.charCodeAt(i)) | 0;
    const baseTx = isWorkshopNpc
      ? Math.max(2, Math.min(fm.width - 3, Math.floor(fm.width / 2) + ((Math.abs(h) % 3) - 1)))
      : Math.max(2, Math.min(fm.width - 3, 2 + (Math.abs(h) % Math.max(1, fm.width - 4))));
    const baseTy = Math.max(2, Math.min(fm.height - 3, 3 + (Math.abs(h >> 3) % Math.max(1, fm.height - 5))));

    const interiorRead = (tx: number, ty: number): TileType => {
      if (tx < 0 || ty < 0 || tx >= fm.width || ty >= fm.height) return 'stone_wall';
      return fm.tiles[ty * fm.width + tx] ?? 'stone_wall';
    };
    const safeTile = (tx: number, ty: number) => {
      const t = interiorRead(tx, ty);
      return !isTileSolid(t) && t !== 'door' && t !== 'stairs_up' && t !== 'stairs_down';
    };
    if (safeTile(baseTx, baseTy)) return { tx: baseTx, ty: baseTy };
    for (let r = 1; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = baseTx + dx;
          const cy = baseTy + dy;
          if (cx >= 1 && cx < fm.width - 1 && cy >= 1 && cy < fm.height - 1 && safeTile(cx, cy)) {
            return { tx: cx, ty: cy };
          }
        }
      }
    }
    return { tx: Math.floor(fm.width / 2), ty: Math.max(2, fm.height - 3) };
  }

  private getTownHallDoor(npc: WorldNPC): { tx: number; ty: number } | null {
    if (!npc.townName) return null;
    const town = this.towns.find((t) => t.name === npc.townName);
    if (!town) return null;
    const classicTx = town.tx;
    const classicTy = town.ty - 4;
    if (
      this.worldStore.buildingKinds.get(`${classicTx},${classicTy}`) === 'hall' &&
      this.worldStore.getTile(classicTx, classicTy) === 'door'
    ) {
      return { tx: classicTx, ty: classicTy };
    }
    let best: { tx: number; ty: number } | null = null;
    let bestDist = 34;
    for (const [doorKey, kind] of this.worldStore.buildingKinds.entries()) {
      if (kind !== 'hall') continue;
      const comma = doorKey.indexOf(',');
      if (comma < 0) continue;
      const tx = Number(doorKey.slice(0, comma));
      const ty = Number(doorKey.slice(comma + 1));
      const dist = Math.hypot(tx - town.tx, ty - town.ty);
      if (dist < bestDist && this.worldStore.getTile(tx, ty) === 'door') {
        bestDist = dist;
        best = { tx, ty };
      }
    }
    return best;
  }

  private getTownTavernDoor(npc: WorldNPC): { tx: number; ty: number } | null {
    const townName = npc.townName;
    if (!townName) return null;
    const cached = this.townTavernDoorCache.get(townName);
    if (cached) {
      if (this.worldStore.getTile(cached.tx, cached.ty) === 'door') return cached;
      this.townTavernDoorCache.delete(townName);
    }
    const town = this.towns.find((t) => t.name === townName);
    if (!town) return null;
    let best: { tx: number; ty: number } | null = null;
    let bestDist = 30;
    for (const [doorKey, kind] of this.worldStore.buildingKinds.entries()) {
      if (kind !== 'tavern') continue;
      const comma = doorKey.indexOf(',');
      if (comma < 0) continue;
      const dtx = Number(doorKey.slice(0, comma));
      const dty = Number(doorKey.slice(comma + 1));
      const dist = Math.hypot(dtx - town.tx, dty - town.ty);
      if (dist <= bestDist && this.worldStore.getTile(dtx, dty) === 'door') {
        bestDist = dist;
        best = { tx: dtx, ty: dty };
      }
    }
    if (best) {
      this.townTavernDoorCache.set(townName, best);
    }
    return best;
  }

  private getTavernTaproomSpots(zoneId: string, fm: FloorMapData): TavernTaproomSpot[] {
    let spots = this.tavernTaproomSpotsCache.get(zoneId);
    if (!spots) {
      spots = collectTavernTaproomSpots(fm);
      this.tavernTaproomSpotsCache.set(zoneId, spots);
    }
    return spots;
  }

  private updateNpcs(dt: number) {
    const phase = this.getPhase();
    const timeOfDay = this.worldSave.timeOfDay;
    const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);

    // Greeting on world entry — find nearest overworld NPC within range and have them speak
    if (!this.hasGreetedOnEntry && this.currentZone.kind === 'overworld') {
      this.npcGreetTimer += dt;
      if (this.npcGreetTimer > 1.5) {
        this.hasGreetedOnEntry = true;
        const nearest = this.getNearestNpc(400);
        if (nearest) {
          const rep = this.character.factions[nearest.factionId] ?? 0;
          const standing = rep < 0 ? 'Unfriendly' : rep >= 150 ? 'Exalted' : rep >= 80 ? 'Honored' : rep >= 30 ? 'Friendly' : 'Neutral';
          const greeting = this.generateNpcGreeting(nearest, standing);
          this.callbacks.onChronicle(nearest.name, greeting, 'npc');
          this.spawnFloatingText(nearest.x, nearest.y - 24, greeting.slice(0, 40) + (greeting.length > 40 ? '...' : ''), '#f5efe4', 2.5);
        }
      }
    }

    const openListings = this.buildings.filter((b) => b.mode === 'for_sale' || b.mode === 'for_rent');
    const harshWeather =
      this.worldSave.weather === 'rain' ||
      this.worldSave.weather === 'frost_gale' ||
      this.worldSave.weather === 'blood_moon';

    for (const npc of this.npcs) {
      if (npc.recruited || npc.dead) {
        this.npcLineOfSightCache.delete(npc);
        continue;
      }
      if (npc.downedTimer && npc.downedTimer > 0) {
        npc.downedTimer = Math.max(0, npc.downedTimer - dt);
        if (npc.downedTimer <= 0) {
          npc.hp = npc.maxHp ?? (npc.occupation === 'guard' ? 140 : 80);
        }
        continue;
      }
      const prevNpcX = npc.x;
      const prevNpcY = npc.y;
      const prevNpcZone = npc.insideZoneId;
      try {
      if (npc.hitFlash && npc.hitFlash > 0) {
        npc.hitFlash = Math.max(0, npc.hitFlash - dt);
      }

      const prevDoorCd = this.npcDoorCooldowns.get(npc.id) ?? 0;
      if (prevDoorCd > 0) {
        this.npcDoorCooldowns.set(npc.id, Math.max(0, prevDoorCd - dt));
      }
      const prevTavernCd = this.npcTavernCooldowns.get(npc.id) ?? 0;
      if (prevTavernCd > 0) {
        this.npcTavernCooldowns.set(npc.id, Math.max(0, prevTavernCd - dt));
      }

      const isActiveGuard = npc.occupation === 'guard' && !npc.canRecruit;
      const jobRequiresOutdoors = doesNpcJobRequireOutdoors(npc.occupation);
      const underBloodMoon = this.worldSave.weather === 'blood_moon';
      const rawThreat =
        !isActiveGuard &&
        npc.faction !== 'patron' &&
        !npc.canRecruit &&
        npc.factionId !== 'ashen_order' &&
        (underBloodMoon || this.hasEnemyWithin(npc.x, npc.y, 280));
      let siegeHold = this.npcSiegeHoldTimers.get(npc.id) ?? 0;
      if (rawThreat) {
        siegeHold = 18.0;
      } else if (siegeHold > 0) {
        siegeHold = Math.max(0, siegeHold - dt);
      }
      this.npcSiegeHoldTimers.set(npc.id, siegeHold);
      const localSiegeThreat = siegeHold > 0;

      const hasOpenTownListing =
        npc.occupation === 'villager' &&
        !npc.homeBuildingId &&
        !localSiegeThreat &&
        phase !== 'Night' &&
        (this.character.factions[npc.factionId] ?? 0) >= 0 &&
        !!npc.townName &&
        openListings.some((b) => b.townName === npc.townName);

      // Initialize schedule fields while keeping indoor-job NPCs sheltered inside their buildings
      const justInitialized = !npc.schedulePhase;
      if (!npc.schedulePhase) {
        npc.schedulePhase =
          localSiegeThreat || phase === 'Night'
            ? 'rest'
            : phase === 'Dawn' || phase === 'Dusk'
              ? 'eat'
              : 'work';
        npc.scheduleTimer =
          npc.schedulePhase === 'work' && !jobRequiresOutdoors
            ? 24 + Math.random() * 16
            : 12 + Math.random() * 12;
        npc.walkPhase = 0;
        npc.vx = 0;
        npc.vy = 0;
        npc.facing = 1;
        npc.lookAngle = 0;
        npc.homeTx ??= Math.floor(npc.x / TILE_SIZE);
        npc.homeTy ??= Math.floor(npc.y / TILE_SIZE);
      }
      if (npc.lookAngle === undefined) {
        npc.lookAngle = (npc.facing ?? 1) >= 0 ? 0 : Math.PI;
      }

      if (npc.workCooldown && npc.workCooldown > 0) {
        npc.workCooldown = Math.max(0, npc.workCooldown - dt);
      }
      if (npc.repairCooldown && npc.repairCooldown > 0) {
        npc.repairCooldown = Math.max(0, npc.repairCooldown - dt);
      }
      if (npc.attackCooldown && npc.attackCooldown > 0) {
        npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
      }
      if (npc.swingTimer && npc.swingTimer > 0) {
        npc.swingTimer = Math.max(0, npc.swingTimer - dt);
      }

      // Live Non-Lethal Honor Duel Combat Behavior
      if (this.activeDuel && this.activeDuel.npcId === npc.id) {
        const dx = this.player.x - npc.x;
        const dy = this.player.y - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const aimAng = Math.atan2(dy, dx);
        npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, aimAng, dt * 10);
        npc.facing = dx >= 0 ? 1 : -1;
        const zoneTileFn = this.currentZone.kind === 'overworld' ? owTile : (tx: number, ty: number) => this.getTile(tx, ty);
        if (dist > 38) {
          this.moveNpcToward(npc, this.player.x, this.player.y, 84, dt, 34, zoneTileFn, 1.05);
        } else if ((npc.attackCooldown ?? 0) <= 0) {
          npc.attackCooldown = 1.05;
          npc.swingTimer = 0.25;
          const baseDuelDmg = npc.occupation === 'guard' || npc.occupation === 'hunter' ? 17 : 12;
          this.applyDuelDamageToPlayer(baseDuelDmg, npc);
        }
        continue;
      }

      // Rival / Nemesis personal grudge reaction near player
      const personalRel = this.worldSave.npcRelations?.[npc.id];
      if (
        personalRel &&
        personalRel.affinity <= -55 &&
        this.enemyTauntCooldown <= 0 &&
        ((this.currentZone.kind === 'overworld' && !npc.insideZoneId) ||
          (this.currentZone.kind === 'interior' && npc.insideZoneId === this.currentZone.id))
      ) {
        const dPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (dPlayer < 105) {
          this.enemyTauntCooldown = 14;
          const glares = ['Keep walking.', 'Do not press your luck.', 'We have nothing to discuss.'];
          this.spawnFloatingText(npc.x, npc.y - 24, glares[Math.floor(Math.random() * glares.length)], '#e08945', 0.85);
        }
      }

      // Miner temporarily working underground inside a quarry mine shaft
      if (npc.mineWorkTimer && npc.mineWorkTimer > 0) {
        npc.mineWorkTimer = Math.max(0, npc.mineWorkTimer - dt);
        npc.vx = 0;
        npc.vy = 0;
        if (npc.mineWorkTimer <= 0) {
          npc.carryItem = Math.random() < 0.25 ? 'silver_ore' : Math.random() < 0.7 ? 'iron_ore' : 'coal_ore';
          if (this.currentZone.kind === 'overworld') {
            this.spawnParticles(npc.x, npc.y, '#b4b7c4', 5, 32);
            if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 260) {
              this.spawnFloatingText(npc.x, npc.y - 18, 'Emerged with Ore!', '#b4b7c4', 0.85);
            }
          }
        }
        continue;
      }

      npc.scheduleTimer = (npc.scheduleTimer ?? 0) - dt;
      if (localSiegeThreat) {
        if (npc.schedulePhase === 'tavern' && isTavernDrinkItem(npc.carryItem)) {
          npc.carryItem = undefined;
        }
        npc.schedulePhase = 'rest';
      } else if (npc.schedulePhase === 'tavern' && isTavernCurfew(timeOfDay, phase)) {
        if (isTavernDrinkItem(npc.carryItem)) {
          npc.carryItem = undefined;
        }
        npc.schedulePhase = 'rest';
        npc.scheduleTimer = 14 + Math.random() * 10;
      } else if (
        npc.schedulePhase === 'wander' &&
        !jobRequiresOutdoors &&
        !hasOpenTownListing &&
        (phase === 'Night' || harshWeather)
      ) {
        npc.schedulePhase = phase === 'Night' ? 'rest' : 'work';
        npc.scheduleTimer = 26 + Math.random() * 14;
      } else if ((npc.scheduleTimer ?? 0) <= 0) {
        this.npcWanderGoals.delete(npc.id);
        this.npcPaths.delete(npc.id);
        const wasAtTavern = npc.schedulePhase === 'tavern';
        if (wasAtTavern && isTavernDrinkItem(npc.carryItem)) {
          npc.carryItem = undefined;
        }
        const canDropByTavern =
          !wasAtTavern &&
          (this.npcTavernCooldowns.get(npc.id) ?? 0) <= 0 &&
          canNpcVisitTavern(npc, isActiveGuard, localSiegeThreat, hasOpenTownListing) &&
          this.getTownTavernDoor(npc) !== null;
        const tavernChance = canDropByTavern
          ? getTavernVisitChance(timeOfDay, phase, this.worldSave.weather, npc.occupation)
          : 0;

        if (isActiveGuard) {
          // Town guards patrol gates & ramparts round the clock
          npc.schedulePhase = Math.random() < 0.75 ? 'work' : 'wander';
          npc.scheduleTimer = 12 + Math.random() * 10;
        } else if (npc.occupation === 'fisherman' && ((npc.fishingTimer ?? 0) > 0 || npc.carryItem)) {
          npc.schedulePhase = 'work';
          npc.scheduleTimer = 8;
        } else if (
          npc.occupation === 'tavernkeeper' &&
          this.worldSave.weather !== 'blood_moon' &&
          isTavernSocialWindow(timeOfDay, phase)
        ) {
          // Tavernkeeper stays behind the taproom bar while townsfolk gather for evening ale
          npc.schedulePhase = 'work';
          npc.scheduleTimer = 16 + Math.random() * 10;
        } else if (tavernChance > 0 && Math.random() < tavernChance) {
          npc.schedulePhase = 'tavern';
          npc.scheduleTimer = 42 + Math.random() * 28;
          this.npcTavernCooldowns.set(npc.id, 65 + Math.random() * 45);
        } else if (phase === 'Night') {
          npc.schedulePhase = 'rest';
          npc.scheduleTimer = 14 + Math.random() * 10;
        } else if (phase === 'Dawn' || (timeOfDay >= 0.08 && timeOfDay < 0.12)) {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 10 + Math.random() * 6;
        } else if (phase === 'Dusk') {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 10 + Math.random() * 6;
        } else {
          const workChance = !jobRequiresOutdoors
            ? harshWeather
              ? 1.0
              : 0.94
            : 0.9;
          const nextPhase = Math.random() < workChance ? 'work' : 'wander';
          npc.schedulePhase = nextPhase;
          npc.scheduleTimer =
            nextPhase === 'work'
              ? !jobRequiresOutdoors
                ? 30 + Math.random() * 16
                : 24 + Math.random() * 14
              : !jobRequiresOutdoors
                ? 7 + Math.random() * 4
                : 12 + Math.random() * 10;
        }
      }

      // Determine which interior building (if any) this NPC wants to be inside right now
      let desiredDoor: { tx: number; ty: number } | null = null;
      if (!isActiveGuard) {
        if (localSiegeThreat) {
          desiredDoor =
            npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined
              ? { tx: npc.homeDoorTx, ty: npc.homeDoorTy }
              : npc.workDoorTx !== undefined && npc.workDoorTy !== undefined
                ? { tx: npc.workDoorTx, ty: npc.workDoorTy }
                : this.getTownHallDoor(npc);
        } else if (npc.schedulePhase === 'rest') {
          if (npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined) {
            desiredDoor = { tx: npc.homeDoorTx, ty: npc.homeDoorTy };
          } else if (!jobRequiresOutdoors) {
            desiredDoor =
              npc.workDoorTx !== undefined && npc.workDoorTy !== undefined
                ? { tx: npc.workDoorTx, ty: npc.workDoorTy }
                : this.getTownHallDoor(npc);
          }
        } else if (npc.schedulePhase === 'eat') {
          if (npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined) {
            desiredDoor = { tx: npc.homeDoorTx, ty: npc.homeDoorTy };
          } else if (!jobRequiresOutdoors) {
            desiredDoor =
              npc.workDoorTx !== undefined && npc.workDoorTy !== undefined
                ? { tx: npc.workDoorTx, ty: npc.workDoorTy }
                : this.getTownHallDoor(npc);
          }
        } else if (npc.schedulePhase === 'tavern') {
          desiredDoor = this.getTownTavernDoor(npc);
        } else if (npc.schedulePhase === 'work' && !jobRequiresOutdoors && !hasOpenTownListing) {
          if (npc.workDoorTx !== undefined && npc.workDoorTy !== undefined) {
            desiredDoor = { tx: npc.workDoorTx, ty: npc.workDoorTy };
          } else if (npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined) {
            desiredDoor = { tx: npc.homeDoorTx, ty: npc.homeDoorTy };
          } else {
            desiredDoor = this.getTownHallDoor(npc);
          }
        }
      }
      const rawDesiredBuilding = desiredDoor ? this.getBuildingInfoForDoor(desiredDoor.tx, desiredDoor.ty) : null;
      const desiredBuilding =
        rawDesiredBuilding && (!rawDesiredBuilding.isCustom || rawDesiredBuilding.enclosed) ? rawDesiredBuilding : null;
      const doorOnCooldown = (this.npcDoorCooldowns.get(npc.id) ?? 0) > 0;

      // Spawn non-outdoor NPCs directly inside their building at startup / chunk discovery when out of player view
      if (
        justInitialized &&
        !npc.insideZoneId &&
        desiredBuilding &&
        (this.currentZone.kind !== 'overworld' || Math.hypot(npc.x - this.player.x, npc.y - this.player.y) > 160)
      ) {
        const existingFm = this.interiorMaps.get(`${desiredBuilding.zoneId}:1`);
        const fm =
          existingFm ??
          this.buildBuildingFloor(desiredBuilding.zoneId, 1, desiredBuilding.kind, {
            width: desiredBuilding.width,
            height: desiredBuilding.height,
            wallTile: desiredBuilding.wallTile,
            floorTile: desiredBuilding.floorTile,
          });
        if (existingFm && !existingFm.playerModified && existingFm.wallTile !== desiredBuilding.wallTile) {
          syncInteriorFloorWalls(existingFm, desiredBuilding.wallTile);
        }
        const spot = this.findWalkableInteriorSpot(
          fm,
          npc,
          npc.occupation === 'blacksmith' ||
            npc.occupation === 'miller' ||
            npc.occupation === 'carpenter' ||
            npc.occupation === 'tanner' ||
            npc.occupation === 'doctor' ||
            npc.occupation === 'butcher' ||
            npc.occupation === 'merchant' ||
            npc.occupation === 'elder' ||
            npc.occupation === 'scholar' ||
            npc.occupation === 'tavernkeeper' ||
            npc.occupation === 'brewer' ||
            npc.occupation === 'baker'
        );
        npc.insideZoneId = desiredBuilding.zoneId;
        npc.insideFloor = 1;
        npc.x = spot.tx * TILE_SIZE + 16;
        npc.y = spot.ty * TILE_SIZE + 16;
        npc.lookAngle = Math.PI / 2;
        npc.facing = 1;
      }

      // 1. NPC is currently INSIDE a building interior instance
      if (npc.insideZoneId) {
        const floor = npc.insideFloor ?? 1;
        const fm = this.interiorMaps.get(`${npc.insideZoneId}:${floor}`);
        if (!fm) {
          npc.insideZoneId = undefined;
          npc.insideFloor = undefined;
          this.npcPaths.delete(npc.id);
          continue;
        }
        const interiorTile = (tx: number, ty: number): TileType => {
          if (tx < 0 || ty < 0 || tx >= fm.width || ty >= fm.height) return 'stone_wall';
          return fm.tiles[ty * fm.width + tx] ?? 'stone_wall';
        };
        const exitDoorX = Math.floor(fm.width / 2) * TILE_SIZE + 16;
        const exitDoorY = (fm.height - 2) * TILE_SIZE + 16;

        // Only exit when door cooldown has elapsed so NPCs never ping-pong back and forth through the same door
        if ((!desiredBuilding || desiredBuilding.zoneId !== npc.insideZoneId) && !doorOnCooldown) {
          const arrivedExit = this.moveNpcToward(npc, exitDoorX, exitDoorY, 44, dt, 14, interiorTile, 0.7);
          if (arrivedExit) {
            // Step out through the exterior door onto the overworld doorstep
            const doorMatch = npc.insideZoneId.match(/_(-?\d+)_(-?\d+)$/);
            const dTx = doorMatch ? Number(doorMatch[1]) : (npc.homeDoorTx ?? npc.homeTx ?? HEARTH_TX);
            const dTy = doorMatch ? Number(doorMatch[2]) : (npc.homeDoorTy ?? npc.homeTy ?? HEARTH_TY);
            const outside = this.getDoorOutsideTile(dTx, dTy);
            if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
              this.spawnParticles(npc.x, npc.y, '#cfa16b', 4, 24);
              sfx.build();
            }
            npc.insideZoneId = undefined;
            npc.insideFloor = undefined;
            npc.x = outside.tx * TILE_SIZE + 16;
            npc.y = outside.ty * TILE_SIZE + 16;
            npc.lookAngle = Math.PI / 2;
            npc.facing = 1;
            this.npcDoorCooldowns.set(npc.id, 14.0);
            this.npcPaths.delete(npc.id);
            this.npcWanderGoals.delete(npc.id);
            if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 220) {
              this.spawnParticles(npc.x, npc.y, '#cfa16b', 4, 24);
            }
          }
          continue;
        }

        // Stay inside building at a static verified walkable interior spot (no self-referential sin oscillation!)
        const isWorkshopNpc =
          npc.occupation === 'blacksmith' ||
          npc.occupation === 'miller' ||
          npc.occupation === 'carpenter' ||
          npc.occupation === 'tanner' ||
          npc.occupation === 'doctor' ||
          npc.occupation === 'butcher' ||
          npc.occupation === 'merchant' ||
          npc.occupation === 'elder' ||
          npc.occupation === 'scholar' ||
          npc.occupation === 'tavernkeeper' ||
          npc.occupation === 'brewer' ||
          npc.occupation === 'baker';
        const isTavernGuest = npc.schedulePhase === 'tavern';
        const tavernSpot = isTavernGuest
          ? pickTavernSpotForNpc(this.getTavernTaproomSpots(npc.insideZoneId, fm), npc.id, this.worldSave.day)
          : null;
        const spotValid =
          tavernSpot &&
          !isTileSolid(interiorTile(tavernSpot.tx, tavernSpot.ty)) &&
          interiorTile(tavernSpot.tx, tavernSpot.ty) !== 'door';
        const spot = spotValid
          ? { tx: tavernSpot.tx, ty: tavernSpot.ty }
          : this.findWalkableInteriorSpot(fm, npc, isWorkshopNpc);
        const targetX = spot.tx * TILE_SIZE + 16;
        const targetY = spot.ty * TILE_SIZE + 16;
        const arrivedSpot = this.moveNpcToward(npc, targetX, targetY, 34, dt, 10, interiorTile, 0.5);
        if (arrivedSpot) {
          if (isTavernGuest && spotValid && tavernSpot) {
            const baseFace = Math.atan2(
              tavernSpot.faceTy * TILE_SIZE + 16 - npc.y,
              tavernSpot.faceTx * TILE_SIZE + 16 - npc.x
            );
            const chatSway = Math.sin(this.simTime * 1.35 + (npc.homeTx ?? 1) * 1.7) * 0.45;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? baseFace, baseFace + chatSway, dt * 2.0);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
            npc.walkPhase = (npc.walkPhase ?? 0) + dt * 1.4;
          } else {
            const sweepTarget = Math.PI / 2 + Math.sin(this.simTime * 0.55 + (npc.homeTx ?? 1)) * 0.7;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? Math.PI / 2, sweepTarget, dt * 1.3);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          }
          if (isTavernGuest && (npc.workCooldown ?? 0) <= 0) {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            const stockedDrink = TAVERN_DRINK_IDS.find((id) => (settlement.stock[id] ?? 0) > 0);
            const stockedSnack =
              !stockedDrink || Math.random() < 0.25
                ? TAVERN_SNACK_IDS.find((id) => (settlement.stock[id] ?? 0) > 0)
                : undefined;
            let boughtDrinkName: string | undefined;
            let boughtSnackName: string | undefined;
            if (stockedDrink && (!stockedSnack || Math.random() < 0.7)) {
              this.adjustTownEconomyStock(npc, { [stockedDrink]: -1 }, 240);
              if (!npc.carryItem || isTavernDrinkItem(npc.carryItem)) {
                npc.carryItem = stockedDrink;
              }
              boughtDrinkName = ITEM_CATALOG[stockedDrink]?.name ?? stockedDrink;
            } else if (stockedSnack) {
              this.adjustTownEconomyStock(npc, { [stockedSnack]: -1 }, 260);
              boughtSnackName = ITEM_CATALOG[stockedSnack]?.name ?? stockedSnack;
            } else if (!npc.carryItem) {
              // House mug of small table ale while enjoying the music & hearth
              npc.carryItem = 'table_ale';
            }
            if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
              const line = pickTavernRevelryLine(boughtDrinkName, boughtSnackName);
              this.spawnParticles(npc.x, npc.y - 10, '#f7d66d', 3, 20);
              this.spawnFloatingText(npc.x, npc.y - 18, line, '#f7d66d', 0.76);
            }
            npc.workCooldown = 8.5 + Math.random() * 5.5;
          } else if (npc.schedulePhase === 'eat' && (npc.workCooldown ?? 0) <= 0 && npc.faction !== 'patron') {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            const mealPool = [
              'bread',
              'roast_venison',
              'smoked_boar_ham',
              'seared_steak',
              'mutton_stew',
              'herb_roast_fowl',
              'roast_meat',
              'raw_fish',
              'raw_pike',
              'raw_perch',
              'raw_carp',
              'grilled_fish',
              'smoked_fish',
              'dried_fish',
              'cheese',
              'berries',
            ];
            const bought = mealPool.find((id) => (settlement.stock[id] ?? 0) > 0);
            if (bought) {
              this.adjustTownEconomyStock(npc, { [bought]: -1 }, 320);
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnFloatingText(npc.x, npc.y - 16, `Supped on ${ITEM_CATALOG[bought]?.name ?? bought}`, '#b8b3a8', 0.68);
              }
            }
            npc.workCooldown = 14;
          } else if (npc.schedulePhase === 'work' && (npc.workCooldown ?? 0) <= 0) {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            if (npc.occupation === 'blacksmith') {
              if ((settlement.stock.iron_ore ?? 0) > 0 && (settlement.stock.coal_ore ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { iron_ore: -1, coal_ore: -1, iron_ingot: 1, arrow_bundle: 2 }, 320);
              } else if ((settlement.stock.river_clay ?? 0) >= 2 && ((settlement.stock.coal_ore ?? 0) > 0 || (settlement.stock.wood ?? 0) > 0)) {
                const fuelKey = (settlement.stock.coal_ore ?? 0) > 0 ? 'coal_ore' : 'wood';
                this.adjustTownEconomyStock(npc, { river_clay: -2, [fuelKey]: -1, fired_brick: 2 }, 220);
              } else if ((settlement.stock.copper_ore ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { copper_ore: -1, copper_ingot: 1, arrow_bundle: 1 }, 200);
              } else if ((settlement.stock.stone ?? 0) >= 2) {
                this.adjustTownEconomyStock(npc, { stone: -2, stone_wall: 1 }, 160);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#f29d38', 4, 30);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Forged Wares & Brick', '#f29d38', 0.72);
              }
              npc.workCooldown = 6.2;
            } else if (npc.occupation === 'miller') {
              if ((settlement.stock.wheat_grain ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { wheat_grain: -1, fine_flour: 1, bread: 1 }, 240);
              } else if ((settlement.stock.milk ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { milk: -1, cheese: 1 }, 180);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#f5efe4', 4, 22);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Milled Grain', '#f5efe4', 0.72);
              }
              npc.workCooldown = 6.2;
            } else if (npc.occupation === 'carpenter') {
              if ((settlement.stock.wood ?? 0) >= 2) {
                this.adjustTownEconomyStock(npc, { wood: -2, wood_wall: 1, wood_palisade: 1, wood_fence: 1 }, 190);
              } else if ((settlement.stock.softwood_pine ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { softwood_pine: -1, arrow_bundle: 2 }, 150);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#cfa16b', 4, 24);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Sawed Timber', '#cfa16b', 0.72);
              }
              npc.workCooldown = 6.2;
            } else if (npc.occupation === 'tanner') {
              if ((settlement.stock.raw_hide ?? 0) > 0 && (settlement.stock.pine_resin ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_hide: -1, pine_resin: -1, cured_leather: 1 }, 220);
              } else if ((settlement.stock.wool ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { wool: -1, woven_cloth: 1 }, 180);
              } else if ((settlement.stock.flax_fiber ?? 0) >= 2) {
                this.adjustTownEconomyStock(npc, { flax_fiber: -2, woven_cloth: 1 }, 190);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#d9a066', 4, 24);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Cured Leather & Cloth', '#d9a066', 0.72);
              }
              npc.workCooldown = 6.2;
            } else if (npc.occupation === 'doctor') {
              if ((settlement.stock.crimson_poppy ?? 0) > 0 && (settlement.stock.sunleaf_herb ?? 0) > 0) {
                this.adjustTownEconomyStock(
                  npc,
                  { crimson_poppy: -1, sunleaf_herb: -1, chirurgeon_poultice: 1 },
                  250
                );
              } else if ((settlement.stock.mandrake_root ?? 0) > 0 && (settlement.stock.shadow_herb ?? 0) > 0) {
                this.adjustTownEconomyStock(
                  npc,
                  { mandrake_root: -1, shadow_herb: -1, mandrake_elixir: 1 },
                  300
                );
              } else if ((settlement.stock.garlic_bulb ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { garlic_bulb: -1, garlic_broth: 1 }, 180);
              } else if ((settlement.stock.sunleaf_herb ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { sunleaf_herb: -1, healing_salve: 1 }, 170);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#e05545', 4, 24);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Compounded Remedies', '#e05545', 0.72);
              }
              npc.workCooldown = 6.5;
            } else if (npc.occupation === 'butcher') {
              let dressed = false;
              if ((settlement.stock.deer_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { deer_carcass: -1, raw_venison: 3, wolf_pelt: 1, antler_horn: 1 }, 260);
                dressed = true;
              } else if ((settlement.stock.boar_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { boar_carcass: -1, raw_boar: 3, raw_hide: 1, animal_fat: 1 }, 250);
                dressed = true;
              } else if ((settlement.stock.pork_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { pork_carcass: -1, raw_pork: 3, raw_hide: 1, animal_fat: 2 }, 240);
                dressed = true;
              } else if ((settlement.stock.beef_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { beef_carcass: -1, raw_beef: 4, raw_hide: 2, animal_fat: 1 }, 320);
                dressed = true;
              } else if ((settlement.stock.mutton_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { mutton_carcass: -1, raw_mutton: 3, wool: 1, raw_hide: 1 }, 240);
                dressed = true;
              } else if ((settlement.stock.hare_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { hare_carcass: -1, raw_poultry: 2, raw_hide: 1 }, 160);
                dressed = true;
              } else if ((settlement.stock.fowl_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { fowl_carcass: -1, raw_poultry: 2, feathers: 2 }, 150);
                dressed = true;
              } else if ((settlement.stock.wolf_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { wolf_carcass: -1, wolf_pelt: 2, fang_trophy: 1, raw_meat: 1 }, 260);
                dressed = true;
              } else if ((settlement.stock.bear_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(
                  npc,
                  { bear_carcass: -1, raw_meat: 3, wolf_pelt: 2, animal_fat: 2, fang_trophy: 1 },
                  360
                );
                dressed = true;
              } else if ((settlement.stock.croc_carcass ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { croc_carcass: -1, raw_meat: 2, raw_hide: 2, fang_trophy: 1 }, 290);
                dressed = true;
              } else if ((settlement.stock.raw_boar ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_boar: -1, smoked_boar_ham: 1 }, 220);
              } else if ((settlement.stock.raw_pork ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_pork: -1, smoked_pork_ham: 1 }, 215);
              } else if ((settlement.stock.raw_venison ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_venison: -1, roast_venison: 1 }, 220);
              } else if ((settlement.stock.raw_beef ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_beef: -1, seared_steak: 1 }, 240);
              } else if ((settlement.stock.raw_mutton ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_mutton: -1, mutton_stew: 1 }, 220);
              } else if ((settlement.stock.raw_poultry ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_poultry: -1, herb_roast_fowl: 1 }, 190);
              } else if ((settlement.stock.raw_meat ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_meat: -1, salted_rations: 1 }, 170);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#c95149', 4, 24);
                this.spawnFloatingText(
                  npc.x,
                  npc.y - 18,
                  dressed ? 'Dressed Carcass' : 'Smoked & Cured Meats',
                  '#e8c49a',
                  0.72
                );
              }
              npc.workCooldown = 6.0;
            } else if (npc.occupation === 'merchant') {
              const goodsPool = ['iron_ingot', 'fine_flour', 'cured_leather', 'woven_cloth', 'smoked_boar_ham', 'smoked_pork_ham', 'roast_venison'];
              const tradeItem = goodsPool.find((id) => (settlement.stock[id] ?? 0) > 0);
              if (tradeItem) {
                this.adjustTownEconomyStock(npc, { [tradeItem]: -1 }, 480);
              }
              npc.workCooldown = 14.0;
            } else if (npc.occupation === 'brewer') {
              if ((settlement.stock.barley_grain ?? 0) >= 2 && (settlement.stock.wild_hops ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { barley_grain: -2, wild_hops: -1, tavern_ale: 2 }, 250);
              } else if ((settlement.stock.honey_jar ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { honey_jar: -1, honey_mead: 1 }, 270);
              } else if ((settlement.stock.berries ?? 0) >= 2) {
                this.adjustTownEconomyStock(npc, { berries: -2, berry_cider: 1 }, 200);
              } else if ((settlement.stock.barley_grain ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { barley_grain: -1, barley_malt: 1 }, 170);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#e3bf59', 4, 24);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Brewed Ale & Mead', '#e3bf59', 0.72);
              }
              npc.workCooldown = 6.4;
            } else if (npc.occupation === 'tavernkeeper') {
              if ((settlement.stock.table_ale ?? 0) > 0 || (settlement.stock.tavern_ale ?? 0) > 0) {
                const aleKey = (settlement.stock.tavern_ale ?? 0) > 0 ? 'tavern_ale' : 'table_ale';
                this.adjustTownEconomyStock(npc, { [aleKey]: -1 }, 210);
              } else if ((settlement.stock.raw_meat ?? 0) > 0 && (settlement.stock.barley_grain ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { raw_meat: -1, barley_grain: -1, grain_pottage: 1 }, 190);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#f29d38', 4, 22);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Tended Taproom', '#f29d38', 0.72);
              }
              npc.workCooldown = 7.2;
            } else if (npc.occupation === 'baker') {
              if ((settlement.stock.fine_flour ?? 0) > 0 && (settlement.stock.honey_jar ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { fine_flour: -1, honey_jar: -1, honey_cake: 1 }, 220);
              } else if ((settlement.stock.fine_flour ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { fine_flour: -1, bread: 2 }, 190);
              }
              if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
                this.spawnParticles(npc.x, npc.y - 6, '#f5dea6', 4, 22);
                this.spawnFloatingText(npc.x, npc.y - 18, 'Baked Fresh Loaves', '#f5dea6', 0.72);
              }
              npc.workCooldown = 6.4;
            }
          }
        }
        continue;
      }

      // 2. NPC is on OVERWORLD — ensure never wedged inside a building wall/roof
      this.ensureNotStuck(npc, 9, owTile);
      if (!npc.isElder && npc.faction !== 'patron' && !npc.homeBuildingId && openListings.length > 0) {
        const rep = this.character.factions[npc.factionId] ?? 0;
        if (rep >= 0) {
          let targetBuilding: VillageBuilding | null = null;
          let bestDist = 420;
          for (const b of openListings) {
            if (b.mode !== 'for_sale' && b.mode !== 'for_rent') continue;
            const d = Math.hypot(b.signTx * TILE_SIZE + 16 - npc.x, b.signTy * TILE_SIZE + 16 - npc.y);
            if (d < bestDist) {
              bestDist = d;
              targetBuilding = b;
            }
          }
          if (targetBuilding) {
            const sx = targetBuilding.signTx * TILE_SIZE + 16;
            const sy = targetBuilding.signTy * TILE_SIZE + 16;
            const arrivedSign = this.moveNpcToward(npc, sx, sy, 52, dt, 36, owTile, 1.0);
            if (arrivedSign) {
              // Claim property only if town treasury & appraised fair price allow it
              const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
              const econ = econMap[targetBuilding.townName];
              const fairAppraisal = Math.max(
                4000,
                Math.round((targetBuilding.tileCount * 500 + targetBuilding.floors * 2800) * (econ?.housingDemand ?? 1))
              );
              if (targetBuilding.mode === 'for_sale') {
                if (
                  targetBuilding.priceGold > fairAppraisal * 1.45 ||
                  (econ && econ.treasuryGold < Math.min(targetBuilding.priceGold, 4500))
                ) {
                  continue;
                }
                targetBuilding.mode = 'sold';
                targetBuilding.buyerOrTenantName = npc.name;
                targetBuilding.buyerNpcId = npc.id;
                this.character.gold += targetBuilding.priceGold;
                if (econ) {
                  econ.treasuryGold = Math.max(2500, econ.treasuryGold - Math.min(targetBuilding.priceGold, Math.max(0, econ.treasuryGold - 2500)));
                  econ.housingDemand = Number(Math.max(0.65, econ.housingDemand - 0.12).toFixed(2));
                }
                this.character.factions[targetBuilding.factionId] =
                  (this.character.factions[targetBuilding.factionId] ?? 0) + 12;
                this.spawnFloatingText(sx, sy - 22, `Sold! +${formatCurrency(targetBuilding.priceGold)}`, '#f7d66d', 1.15);
                this.callbacks.onChronicle(
                  npc.name,
                  `Inspected your deed sign in ${targetBuilding.townName} and purchased the home for ${formatCurrency(targetBuilding.priceGold)}!`,
                  'npc'
                );
              } else {
                if (targetBuilding.rentPerDay > Math.max(2000, Math.round(fairAppraisal * 0.4))) {
                  continue;
                }
                targetBuilding.mode = 'rented';
                targetBuilding.buyerOrTenantName = npc.name;
                targetBuilding.buyerNpcId = npc.id;
                this.character.gold += targetBuilding.rentPerDay;
                if (econ) {
                  econ.treasuryGold = Math.max(2000, econ.treasuryGold - Math.min(targetBuilding.rentPerDay, Math.max(0, econ.treasuryGold - 2000)));
                  econ.housingDemand = Number(Math.max(0.65, econ.housingDemand - 0.1).toFixed(2));
                }
                this.character.factions[targetBuilding.factionId] =
                  (this.character.factions[targetBuilding.factionId] ?? 0) + 8;
                this.spawnFloatingText(sx, sy - 22, `Rented! +${formatCurrency(targetBuilding.rentPerDay)}/day`, '#63e6be', 1.1);
                this.callbacks.onChronicle(
                  npc.name,
                  `Signed the lease at ${targetBuilding.townName} (${formatCurrency(targetBuilding.rentPerDay)} daily rent).`,
                  'npc'
                );
              }
              npc.homeBuildingId = targetBuilding.id;
              npc.homeTx = targetBuilding.anchorTx;
              npc.homeTy = targetBuilding.anchorTy;
              for (let ddy = -5; ddy <= 5; ddy++) {
                for (let ddx = -5; ddx <= 5; ddx++) {
                  const dtx = targetBuilding.signTx + ddx;
                  const dty = targetBuilding.signTy + ddy;
                  if (this.worldStore.getTile(dtx, dty) === 'door') {
                    npc.homeDoorTx = dtx;
                    npc.homeDoorTy = dty;
                    const outside = this.getDoorOutsideTile(dtx, dty);
                    npc.homeTx = outside.tx;
                    npc.homeTy = outside.ty;
                    break;
                  }
                }
                if (npc.homeDoorTx !== undefined) break;
              }
              sfx.levelUp();
            }
            continue;
          }
        }
      }

      // Town Structure Repair & Breach Rebuilding AI (uses settlement stock materials when safe)
      if (
        this.currentZone.kind === 'overworld' &&
        !localSiegeThreat &&
        !isActiveGuard &&
        npc.faction !== 'patron' &&
        !npc.canRecruit &&
        npc.factionId !== 'ashen_order' &&
        (npc.occupation === 'carpenter' ||
          npc.occupation === 'blacksmith' ||
          npc.occupation === 'villager' ||
          npc.occupation === 'tanner' ||
          npc.occupation === 'miller' ||
          npc.occupation === 'elder')
      ) {
        const { town, settlement } = this.getSettlementEconomyForNpc(npc);
        if (Math.hypot(npc.x - (town.tx * TILE_SIZE + 16), npc.y - (town.ty * TILE_SIZE + 16)) <= 27 * TILE_SIZE) {
          let repairTarget: {
            tx: number;
            ty: number;
            tile: TileType;
            isBreach: boolean;
            maxHp: number;
          } | null = null;
          let bestRepairScore = Infinity;

          const rolePrefers = (t: TileType) => {
            const c = getStructureRepairCost(t);
            if (npc.occupation === 'carpenter') return c.itemId === 'wood' ? 0 : 120;
            if (npc.occupation === 'blacksmith') return c.itemId === 'stone' || c.itemId === 'fired_brick' ? 0 : 120;
            return 45;
          };

          for (const b of this.breachedStructures) {
            if (b.townName !== town.name) continue;
            const cost = getStructureRepairCost(b.tile);
            if ((settlement.stock[cost.itemId] ?? 0) < cost.rebuildCostCount) continue;
            const cur = owTile(b.tx, b.ty);
            if (cur === 'water' || isTileSolid(cur)) continue;
            const d = Math.hypot(b.tx * TILE_SIZE + 16 - npc.x, b.ty * TILE_SIZE + 16 - npc.y) + rolePrefers(b.tile);
            if (d < bestRepairScore) {
              bestRepairScore = d;
              repairTarget = { tx: b.tx, ty: b.ty, tile: b.tile, isBreach: true, maxHp: b.maxHp };
            }
          }

          if (!repairTarget) {
            for (const [k, hpObj] of this.tileHp.entries()) {
              if (hpObj.hp >= hpObj.maxHp || hpObj.maxHp >= 9000) continue;
              const [rtx, rty] = k.split(',').map(Number);
              if (Math.hypot(rtx - town.tx, rty - town.ty) > 24) continue;
              const rTile = owTile(rtx, rty);
              if (rTile === 'grass' || rTile === 'dirt_path' || rTile === 'cobble_path' || rTile === 'stone_ground') continue;
              const cost = getStructureRepairCost(rTile);
              if ((settlement.stock[cost.itemId] ?? 0) < cost.count) continue;
              const d = Math.hypot(rtx * TILE_SIZE + 16 - npc.x, rty * TILE_SIZE + 16 - npc.y) + rolePrefers(rTile);
              if (d < bestRepairScore) {
                bestRepairScore = d;
                repairTarget = { tx: rtx, ty: rty, tile: rTile, isBreach: false, maxHp: hpObj.maxHp };
              }
            }
          }

          if (repairTarget) {
            const cost = getStructureRepairCost(repairTarget.tile);
            npc.carryItem = cost.itemId;
            const rxPx = repairTarget.tx * TILE_SIZE + 16;
            const ryPx = repairTarget.ty * TILE_SIZE + 16;
            const arrivedRepair = this.moveNpcToward(npc, rxPx, ryPx, 46, dt, 42, owTile, 0.78);
            if (arrivedRepair) {
              const rdx = rxPx - npc.x;
              const rdy = ryPx - npc.y;
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(rdy, rdx), dt * 5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              if ((npc.repairCooldown ?? 0) <= 0) {
                npc.swingTimer = 0.28;
                npc.repairCooldown = 2.4;
                if (repairTarget.isBreach) {
                  this.adjustTownEconomyStock(npc, { [cost.itemId]: -cost.rebuildCostCount });
                  this.setTileAndSync(
                    repairTarget.tx,
                    repairTarget.ty,
                    repairTarget.tile,
                    Math.round(repairTarget.maxHp * 0.65),
                    repairTarget.maxHp
                  );
                  this.breachedStructures = this.breachedStructures.filter(
                    (b) => !(b.tx === repairTarget!.tx && b.ty === repairTarget!.ty)
                  );
                  npc.carryItem = undefined;
                  sfx.build();
                  this.spawnParticles(rxPx, ryPx, '#f7d66d', 6, 40);
                  if (Math.hypot(rxPx - this.player.x, ryPx - this.player.y) < 280) {
                    this.spawnFloatingText(rxPx, ryPx - 14, `Rebuilt (-${cost.rebuildCostCount} ${cost.label})`, '#63e6be', 0.85);
                  }
                } else {
                  const hpObj = this.tileHp.get(`${repairTarget.tx},${repairTarget.ty}`);
                  if (hpObj && hpObj.hp < hpObj.maxHp) {
                    this.adjustTownEconomyStock(npc, { [cost.itemId]: -cost.count });
                    const healed = Math.min(hpObj.maxHp, hpObj.hp + cost.repairAmount);
                    this.syncTileHpState(repairTarget.tx, repairTarget.ty, repairTarget.tile, healed, hpObj.maxHp);
                    if (healed >= hpObj.maxHp) npc.carryItem = undefined;
                    sfx.build();
                    this.spawnParticles(rxPx, ryPx, '#f7d66d', 5, 34);
                    if (Math.hypot(rxPx - this.player.x, ryPx - this.player.y) < 260) {
                      this.spawnFloatingText(rxPx, ryPx - 12, `Repaired (-1 ${cost.label})`, '#63e6be', 0.75);
                    }
                  }
                }
              }
            }
            continue;
          }
        }
      }

      // If NPC wants to enter a building via its front door (and door is not on cooldown), path to outside doorstep & enter!
      if (desiredDoor && desiredBuilding && !doorOnCooldown) {
        const outside = this.getDoorOutsideTile(desiredDoor.tx, desiredDoor.ty);
        const outX = outside.tx * TILE_SIZE + 16;
        const outY = outside.ty * TILE_SIZE + 16;
        const arrivedDoor = this.moveNpcToward(npc, outX, outY, 46, dt, 18, owTile, 0.7);
        if (arrivedDoor) {
          // Use the door to enter the building interior map instance
          const existingFm = this.interiorMaps.get(`${desiredBuilding.zoneId}:1`);
          const fm =
            existingFm ??
            this.buildBuildingFloor(desiredBuilding.zoneId, 1, desiredBuilding.kind, {
              width: desiredBuilding.width,
              height: desiredBuilding.height,
              wallTile: desiredBuilding.wallTile,
              floorTile: desiredBuilding.floorTile,
            });
          if (existingFm && !existingFm.playerModified && existingFm.wallTile !== desiredBuilding.wallTile) {
            syncInteriorFloorWalls(existingFm, desiredBuilding.wallTile);
          }
          if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 220) {
            this.spawnParticles(desiredDoor.tx * TILE_SIZE + 16, desiredDoor.ty * TILE_SIZE + 16, '#cfa16b', 4, 24);
          }
          npc.insideZoneId = desiredBuilding.zoneId;
          npc.insideFloor = 1;
          npc.x = Math.floor(fm.width / 2) * TILE_SIZE + 16;
          npc.y = (fm.height - 2) * TILE_SIZE + 16;
          npc.lookAngle = -Math.PI / 2;
          this.npcDoorCooldowns.set(npc.id, 14.0);
          if (npc.schedulePhase === 'tavern' && desiredBuilding.kind === 'tavern') {
            npc.scheduleTimer = Math.max(npc.scheduleTimer ?? 0, 24 + Math.random() * 14);
            npc.workCooldown = Math.min(npc.workCooldown ?? 2.5, 2.5);
          }
          this.npcPaths.delete(npc.id);
          this.npcWanderGoals.delete(npc.id);
          if (this.currentZone.kind === 'interior' && this.currentZone.id === desiredBuilding.zoneId) {
            this.spawnParticles(npc.x, npc.y, '#cfa16b', 4, 24);
            sfx.build();
          }
        }
        continue;
      }

      const homeTile = this.findClosestWalkableNpcTile(
        npc.homeTx ?? Math.floor(npc.x / TILE_SIZE),
        npc.homeTy ?? Math.floor(npc.y / TILE_SIZE),
        owTile,
        3
      );
      const homeX = homeTile.tx * TILE_SIZE + 16;
      const homeY = homeTile.ty * TILE_SIZE + 16;

      // Active settlement guard defense against nearby hostile enemies
      if (this.currentZone.kind === 'overworld' && npc.occupation === 'guard' && this.enemies.length > 0) {
        const isArcher =
          npc.guardKind === 'archer' || npc.spriteKey === 'guard_archer' || npc.spriteKey === 'ranger';
        const isBloodMoon = this.worldSave.weather === 'blood_moon';
        const detectRange = isArcher ? (isBloodMoon ? 350 : 295) : isBloodMoon ? 225 : 165;
        const leashDist = isBloodMoon ? 270 : 210;
        let target: Enemy | null = null;
        let bestDist = detectRange;
        for (const en of this.enemies) {
          if (en.hp <= 0) continue;
          const d = Math.hypot(en.x - npc.x, en.y - npc.y);
          if (d < bestDist) {
            bestDist = d;
            target = en;
          }
        }
        if (target) {
          const dx = target.x - npc.x;
          const dy = target.y - npc.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          const aimAng = Math.atan2(dy, dx);
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, aimAng, dt * 8);
          npc.facing = dx >= 0 ? 1 : -1;

          if (isArcher) {
            if (dist < 90 && Math.hypot(npc.x - homeX, npc.y - homeY) < 160) {
              this.tryMoveEntity(npc, (-dx / dist) * 42 * dt, (-dy / dist) * 42 * dt, 9, owTile, false, true);
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.6;
            }
            if ((npc.attackCooldown ?? 0) <= 0 && dist <= (isBloodMoon ? 340 : 290)) {
              npc.attackCooldown = 1.2;
              const spd = 365;
              this.projectiles.push({
                id: `gproj_${Date.now()}_${Math.random()}`,
                kind: 'arrow',
                owner: 'colonist',
                killSource: 'village_tower',
                x: npc.x + Math.cos(aimAng) * 14,
                y: npc.y + Math.sin(aimAng) * 14,
                vx: Math.cos(aimAng) * spd,
                vy: Math.sin(aimAng) * spd,
                radius: 4,
                damage: 22,
                color: '#e8e6e1',
                life: 1.0,
                maxLife: 1.0,
                elevated: true,
                piercedIds: [],
                bouncesLeft: 0,
              });
              sfx.swing(true);
            }
            continue;
          } else {
            const distFromPost = Math.hypot(npc.x - homeX, npc.y - homeY);
            if (dist > 40 && distFromPost < leashDist) {
              this.moveNpcToward(npc, target.x, target.y, 68, dt, 38, owTile, 0.95);
            }
            if (dist <= 44 && (npc.attackCooldown ?? 0) <= 0) {
              npc.attackCooldown = 1.0;
              npc.swingTimer = 0.22;
              this.damageEnemy(target, 22, false, (dx / dist) * 120, (dy / dist) * 120, 'village_tower');
              sfx.swing(false);
            }
            continue;
          }
        }
      }

      if (npc.schedulePhase === 'rest') {
        const arrivedHome = this.moveNpcToward(npc, homeX, homeY, 32, dt, 22, owTile, 0.45);
        if (arrivedHome) {
          const restGaze = Math.sin(this.simTime * 0.35 + (npc.homeTx ?? 0)) * 0.7;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, restGaze, dt * 1.1);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'tavern') {
        const tavernDoor = this.getTownTavernDoor(npc);
        const porch = tavernDoor ? this.getDoorOutsideTile(tavernDoor.tx, tavernDoor.ty) : homeTile;
        const arrivedPorch = this.moveNpcToward(
          npc,
          porch.tx * TILE_SIZE + 16,
          porch.ty * TILE_SIZE + 16,
          42,
          dt,
          24,
          owTile,
          0.6
        );
        if (arrivedPorch) {
          const chatGaze = -Math.PI / 2 + Math.sin(this.simTime * 0.9 + (npc.homeTx ?? 0)) * 0.65;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, chatGaze, dt * 1.5);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'eat') {
        const arrivedEat = this.moveNpcToward(npc, homeX, homeY, 40, dt, 20, owTile, 0.55);
        if (arrivedEat) {
          const eatGaze = Math.PI / 2 + Math.sin(this.simTime * 0.6 + (npc.homeTy ?? 0)) * 0.8;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, eatGaze, dt * 1.4);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          if ((npc.workCooldown ?? 0) <= 0 && npc.faction !== 'patron' && npc.occupation !== 'guard') {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            const mealPool = [
              'bread',
              'roast_venison',
              'smoked_boar_ham',
              'seared_steak',
              'mutton_stew',
              'herb_roast_fowl',
              'roast_meat',
              'raw_fish',
              'raw_pike',
              'raw_perch',
              'raw_carp',
              'grilled_fish',
              'smoked_fish',
              'dried_fish',
              'cheese',
              'berries',
            ];
            const bought = mealPool.find((id) => (settlement.stock[id] ?? 0) > 0);
            if (bought) {
              this.adjustTownEconomyStock(npc, { [bought]: -1 }, 320);
              if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 180) {
                this.spawnFloatingText(npc.x, npc.y - 16, `Bought ${ITEM_CATALOG[bought]?.name ?? bought}`, '#b8b3a8', 0.68);
              }
            }
            npc.workCooldown = 14;
          }
        }
      } else if (npc.schedulePhase === 'wander') {
        let wg = this.npcWanderGoals.get(npc.id);
        if (!wg) {
          const picked = this.pickNpcWanderGoal(npc, homeTile.tx, homeTile.ty, 1.5, 4.5, owTile);
          wg = { tx: picked.tx, ty: picked.ty, pauseTimer: 0 };
          this.npcWanderGoals.set(npc.id, wg);
        }
        if (wg.pauseTimer > 0) {
          wg.pauseTimer -= dt;
          npc.lookAngle = normalizeAngle((npc.lookAngle ?? 0) + dt * 0.55);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          if ((npc.workCooldown ?? 0) <= 0 && (npc.occupation === 'merchant' || npc.occupation === 'villager')) {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            const goodsPool =
              npc.occupation === 'merchant'
                ? ['iron_ingot', 'fine_flour', 'cured_leather', 'woven_cloth', 'smoked_boar_ham', 'roast_venison']
                : ['woven_cloth', 'torch_post', 'bread', 'mutton_stew'];
            const tradeItem = goodsPool.find((id) => (settlement.stock[id] ?? 0) > 0);
            if (tradeItem) {
              this.adjustTownEconomyStock(npc, { [tradeItem]: -1 }, 480);
            }
            npc.workCooldown = 16;
          }
          if (wg.pauseTimer <= 0) {
            this.npcWanderGoals.delete(npc.id);
          }
        } else {
          const targetX = wg.tx * TILE_SIZE + 16;
          const targetY = wg.ty * TILE_SIZE + 16;
          const arrived = this.moveNpcToward(npc, targetX, targetY, 34, dt, 10, owTile, 0.6);
          if (arrived) {
            wg.pauseTimer = 2.5 + Math.random() * 3.0;
          }
        }
      } else if (npc.schedulePhase === 'work') {
        if (npc.occupation === 'fisherman') {
          const fishingSpotTx = npc.fishingSpotTx ?? npc.workTx ?? npc.homeTx ?? Math.floor(npc.x / TILE_SIZE);
          const fishingSpotTy = npc.fishingSpotTy ?? npc.workTy ?? npc.homeTy ?? Math.floor(npc.y / TILE_SIZE);
          const fishingX = fishingSpotTx * TILE_SIZE + 16;
          const fishingY = fishingSpotTy * TILE_SIZE + 16;
          const waterX = (npc.fishingWaterTx ?? fishingSpotTx) * TILE_SIZE + 16;
          const waterY = (npc.fishingWaterTy ?? fishingSpotTy) * TILE_SIZE + 16;
          const faceWater = () => {
            const aim = Math.atan2(waterY - npc.y, waterX - npc.x);
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? aim, aim, dt * 5);
            npc.facing = Math.cos(aim) >= 0 ? 1 : -1;
          };

          if (npc.carryItem) {
            const fishId = FISH_SPECIES.find((id) => id === npc.carryItem);
            if (!fishId) {
              npc.carryItem = undefined;
            } else {
              const shopX = (npc.homeTx ?? npc.workTx ?? fishingSpotTx) * TILE_SIZE + 16;
              const shopY = (npc.homeTy ?? npc.workTy ?? fishingSpotTy) * TILE_SIZE + 16;
              const arrivedAtFishery = this.moveNpcToward(npc, shopX, shopY, 42, dt, 28, owTile, 0.72);
              if (arrivedAtFishery) {
                this.adjustTownEconomyStock(npc, { [fishId]: 1 });
                npc.carryItem = undefined;
                if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 240) {
                  this.spawnFloatingText(npc.x, npc.y - 18, `Delivered ${ITEM_CATALOG[fishId]?.name} to Market`, '#63a6c9', 0.78);
                }
              }
            }
          } else if ((npc.fishingTimer ?? 0) > 0) {
            npc.fishingTimer = Math.max(0, (npc.fishingTimer ?? 0) - dt);
            npc.vx = 0;
            npc.vy = 0;
            faceWater();
            if (npc.fishingTimer <= 0) {
              npc.carryItem = getRandomFishSpecies();
              this.spawnParticles(waterX, waterY, '#63a6c9', 5, 28);
              if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 260) {
                this.spawnFloatingText(npc.x, npc.y - 18, `Caught ${ITEM_CATALOG[npc.carryItem]?.name}`, '#63a6c9', 0.78);
              }
            }
          } else {
            const arrivedAtShore = this.moveNpcToward(npc, fishingX, fishingY, 38, dt, 16, owTile, 0.65);
            if (arrivedAtShore) {
              faceWater();
              if ((npc.workCooldown ?? 0) <= 0) {
                npc.fishingTimer = 3.5;
                npc.swingTimer = 0.35;
                npc.workCooldown = 15 + Math.random() * 6;
              }
            }
          }
        } else if (npc.occupation === 'farmer') {
          const fieldCx = npc.workTx ?? npc.homeTx ?? Math.floor(npc.x / TILE_SIZE);
          const fieldCy = npc.workTy ?? npc.homeTy ?? Math.floor(npc.y / TILE_SIZE);
          let targetTx: number | null = null;
          let targetTy: number | null = null;
          let taskKind: 'harvest' | 'water' | 'plant' | null = null;
          let bestScore = 9999;

          for (let dy = -5; dy <= 5; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
              const ftx = fieldCx + dx;
              const fty = fieldCy + dy;
              if (owTile(ftx, fty) !== 'tilled_soil') continue;
              const crop = this.crops.get(`${ftx},${fty}`);
              const tileDist = Math.hypot(ftx * TILE_SIZE + 16 - npc.x, fty * TILE_SIZE + 16 - npc.y);

              if (crop && crop.stage >= 3) {
                const score = tileDist * 0.5;
                if (score < bestScore) {
                  bestScore = score;
                  targetTx = ftx;
                  targetTy = fty;
                  taskKind = 'harvest';
                }
              } else if (crop && !crop.watered) {
                const score = 160 + tileDist * 0.7;
                if (score < bestScore) {
                  bestScore = score;
                  targetTx = ftx;
                  targetTy = fty;
                  taskKind = 'water';
                }
              } else if (!crop) {
                const score = 300 + tileDist;
                if (score < bestScore) {
                  bestScore = score;
                  targetTx = ftx;
                  targetTy = fty;
                  taskKind = 'plant';
                }
              }
            }
          }

          let tendAnimal: WorldAnimal | null = null;
          for (const an of this.animals) {
            if (
              an.dead ||
              an.flying ||
              (an.tendedCooldown ?? 0) > 0 ||
              (an.kind !== 'cow' && an.kind !== 'sheep' && an.kind !== 'chicken' && an.kind !== 'pig')
            ) {
              continue;
            }
            const ad = Math.hypot(an.x - npc.x, an.y - npc.y);
            if (ad > 520) continue;
            const score = 95 + ad * 0.65;
            if (score < bestScore) {
              bestScore = score;
              tendAnimal = an;
              targetTx = null;
              targetTy = null;
              taskKind = null;
            }
          }

          if (tendAnimal) {
            const arrivedAnimal = this.moveNpcToward(npc, tendAnimal.x, tendAnimal.y, 48, dt, 32, owTile, 0.75);
            if (arrivedAnimal && (npc.workCooldown ?? 0) <= 0) {
              const dxA = tendAnimal.x - npc.x;
              const dyA = tendAnimal.y - npc.y;
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dyA, dxA), dt * 5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              tendAnimal.hp = Math.min(tendAnimal.maxHp, tendAnimal.hp + 12);
              tendAnimal.produceCooldown = Math.max(0, (tendAnimal.produceCooldown ?? 0) - 20);
              tendAnimal.tendedCooldown = 28;
              npc.workCooldown = 2.6;
              if (tendAnimal.excessSlaughterMarked && tendAnimal.ageStage !== 'young') {
                // Slaughter excess adult beyond the protected breeding pair into town's economic chain
                const carcassId =
                  tendAnimal.kind === 'cow'
                    ? 'beef_carcass'
                    : tendAnimal.kind === 'sheep'
                      ? 'mutton_carcass'
                      : tendAnimal.kind === 'pig'
                        ? 'boar_carcass'
                        : 'fowl_carcass';
                tendAnimal.dead = true;
                this.adjustTownEconomyStock(npc, { [carcassId]: 1 }, 240);
                npc.carryItem = carcassId;
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(tendAnimal.x, tendAnimal.y, '#c95149', 7, 36);
                  if (Math.hypot(tendAnimal.x - this.player.x, tendAnimal.y - this.player.y) < 260) {
                    this.spawnFloatingText(
                      tendAnimal.x,
                      tendAnimal.y - 18,
                      `Husbandry Cull -> ${ITEM_CATALOG[carcassId]?.name ?? carcassId}`,
                      '#e8c49a',
                      0.82
                    );
                  }
                }
              } else if (tendAnimal.kind === 'cow') {
                this.adjustTownEconomyStock(npc, { milk: 1 }, 95);
                npc.carryItem = 'milk';
              } else if (tendAnimal.kind === 'sheep') {
                this.adjustTownEconomyStock(npc, { wool: 1 }, 110);
                npc.carryItem = 'wool';
              } else if (tendAnimal.kind === 'chicken') {
                this.adjustTownEconomyStock(npc, { egg: 1, feathers: 1 }, 75);
                npc.carryItem = 'egg';
              } else if (tendAnimal.kind === 'pig') {
                this.adjustTownEconomyStock(npc, { truffle_mushroom: 0 }, 50);
              }
              if (!tendAnimal.dead && this.currentZone.kind === 'overworld') {
                this.spawnParticles(tendAnimal.x, tendAnimal.y - 6, '#e89ba3', 4, 24);
                this.spawnParticles(tendAnimal.x, tendAnimal.y, '#f7d66d', 3, 20);
                if (Math.hypot(tendAnimal.x - this.player.x, tendAnimal.y - this.player.y) < 220) {
                  this.spawnFloatingText(tendAnimal.x, tendAnimal.y - 16, 'Livestock Tended', '#e89ba3', 0.7);
                }
              }
            }
          } else if (targetTx !== null && targetTy !== null && taskKind) {
            const txPx = targetTx * TILE_SIZE + 16;
            const tyPx = targetTy * TILE_SIZE + 16;
            const arrivedCrop = this.moveNpcToward(npc, txPx, tyPx, 48, dt, 26, owTile, 0.75);
            if (arrivedCrop && (npc.workCooldown ?? 0) <= 0) {
              const dx = txPx - npc.x;
              const dy = tyPx - npc.y;
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              const key = `${targetTx},${targetTy}`;
              const crop = this.crops.get(key);
              if (taskKind === 'harvest' && crop && crop.stage >= 3) {
                const replanted: CropPlot = {
                  tx: targetTx,
                  ty: targetTy,
                  type: crop.type,
                  stage: 0,
                  growthProgress: 0,
                  watered: true,
                };
                this.crops.set(key, replanted);
                this.callbacks.onSyncCrop?.(replanted, false);
                if (crop.type === 'wheat') {
                  this.adjustTownEconomyStock(npc, { wheat_grain: 2 }, 120);
                  npc.carryItem = 'wheat_grain';
                } else if (crop.type === 'sunroot') {
                  this.adjustTownEconomyStock(npc, { berries: 2, sunleaf_herb: 1 }, 140);
                  npc.carryItem = 'berries';
                } else if (crop.type === 'flax') {
                  this.adjustTownEconomyStock(npc, { flax_fiber: 2 }, 130);
                  npc.carryItem = 'flax_fiber';
                } else if (crop.type === 'nightshade') {
                  this.adjustTownEconomyStock(npc, { shadow_herb: 1 }, 150);
                  npc.carryItem = 'shadow_herb';
                } else if (crop.type === 'cabbage') {
                  this.adjustTownEconomyStock(npc, { winter_cabbage: 2 }, 135);
                  npc.carryItem = 'winter_cabbage';
                } else if (crop.type === 'garlic') {
                  this.adjustTownEconomyStock(npc, { garlic_bulb: 2 }, 140);
                  npc.carryItem = 'garlic_bulb';
                } else if (crop.type === 'poppy') {
                  this.adjustTownEconomyStock(npc, { crimson_poppy: 2 }, 160);
                  npc.carryItem = 'crimson_poppy';
                } else if (crop.type === 'mandrake') {
                  this.adjustTownEconomyStock(npc, { mandrake_root: 1 }, 190);
                  npc.carryItem = 'mandrake_root';
                }
                if (this.currentZone.kind === 'overworld') {
                  if (Math.random() < 0.35 && this.drops.length < 40) {
                    const seedDrop =
                      crop.type === 'wheat'
                        ? 'wheat_seed'
                        : crop.type === 'flax'
                          ? 'flax_seed'
                          : crop.type === 'cabbage'
                            ? 'cabbage_seed'
                            : crop.type === 'garlic'
                              ? 'garlic_seed'
                              : crop.type === 'poppy'
                                ? 'poppy_seed'
                                : crop.type === 'mandrake'
                                  ? 'mandrake_seed'
                                  : 'sunroot_seed';
                    this.spawnDrop(txPx, tyPx, seedDrop, 1);
                  }
                  this.spawnParticles(txPx, tyPx, '#f7d66d', 5, 30);
                  if (Math.hypot(txPx - this.player.x, tyPx - this.player.y) < 220) {
                    this.spawnFloatingText(txPx, tyPx - 14, 'Field Harvested & Sown', '#f7d66d', 0.75);
                  }
                }
                npc.workCooldown = 2.6;
              } else if (taskKind === 'water' && crop && !crop.watered) {
                crop.watered = true;
                this.callbacks.onSyncCrop?.(crop, false);
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(txPx, tyPx, '#63a6c9', 4, 26);
                }
                npc.workCooldown = 2.0;
              } else if (taskKind === 'plant' && !crop) {
                const mod = Math.abs(targetTx + targetTy * 3) % 8;
                const cType =
                  mod === 0 || mod === 1
                    ? 'wheat'
                    : mod === 2
                      ? 'cabbage'
                      : mod === 3
                        ? 'garlic'
                        : mod === 4
                          ? 'sunroot'
                          : mod === 5
                            ? 'flax'
                            : mod === 6
                              ? 'poppy'
                              : 'nightshade';
                const planted: CropPlot = {
                  tx: targetTx,
                  ty: targetTy,
                  type: cType,
                  stage: 0,
                  growthProgress: 0,
                  watered: this.worldSave.weather === 'rain' || this.isTileIrrigated(targetTx, targetTy),
                };
                this.crops.set(key, planted);
                this.callbacks.onSyncCrop?.(planted, false);
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(txPx, tyPx, '#99b84f', 4, 24);
                }
                npc.workCooldown = 2.4;
              }
            }
          } else {
            npc.carryItem = undefined;
            let fg = this.npcWanderGoals.get(npc.id);
            if (!fg) {
              const picked = this.pickNpcWanderGoal(npc, fieldCx, fieldCy, 1.0, 3.0, owTile);
              fg = { tx: picked.tx, ty: picked.ty, pauseTimer: 0 };
              this.npcWanderGoals.set(npc.id, fg);
            }
            if (fg.pauseTimer > 0) {
              fg.pauseTimer -= dt;
              if (fg.pauseTimer <= 0) this.npcWanderGoals.delete(npc.id);
            } else {
              const arrivedF = this.moveNpcToward(
                npc,
                fg.tx * TILE_SIZE + 16,
                fg.ty * TILE_SIZE + 16,
                38,
                dt,
                10,
                owTile,
                0.65
              );
              if (arrivedF) fg.pauseTimer = 2.2 + Math.random() * 2.5;
            }
          }
        } else if (npc.occupation === 'lumberjack' || npc.occupation === 'miner') {
          const workTx = npc.workTx ?? npc.homeTx ?? Math.floor(npc.x / TILE_SIZE);
          const workTy = npc.workTy ?? npc.homeTy ?? Math.floor(npc.y / TILE_SIZE);
          const workSpot = this.findClosestWalkableNpcTile(workTx, workTy, owTile, 3);
          const workCx = workSpot.tx * TILE_SIZE + 16;
          const workCy = workSpot.ty * TILE_SIZE + 16;
          const isWood = npc.occupation === 'lumberjack';

          // Step 1: Hauling felled logs or mined ore back to camp/smelter stock
          if (npc.carryItem) {
            const arrivedCamp = this.moveNpcToward(npc, workCx, workCy, 42, dt, 30, owTile, 0.72);
            if (arrivedCamp) {
              if (isWood) {
                this.adjustTownEconomyStock(npc, { wood: 2, softwood_pine: 1, pine_resin: Math.random() < 0.45 ? 1 : 0 }, 140);
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(workCx, workCy, '#cfa16b', 5, 30);
                  if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 240) {
                    this.spawnFloatingText(npc.x, npc.y - 18, 'Delivered Timber -> Town Stock', '#cfa16b', 0.78);
                  }
                }
              } else {
                const rareSilver = npc.carryItem === 'silver_ore' ? 1 : 0;
                this.adjustTownEconomyStock(
                  npc,
                  {
                    stone: 2,
                    coal_ore: 1,
                    copper_ore: 1,
                    iron_ore: npc.carryItem === 'iron_ore' || Math.random() < 0.55 ? 1 : 0,
                    river_clay: Math.random() < 0.5 ? 1 : 0,
                    silver_ore: rareSilver,
                  },
                  185
                );
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(workCx, workCy, '#f29d38', 5, 34);
                  if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 240) {
                    this.spawnFloatingText(npc.x, npc.y - 18, 'Delivered Ore -> Town Stock', '#b4b7c4', 0.78);
                  }
                }
              }
              npc.carryItem = undefined;
              npc.workCooldown = 2.0;
            }
          } else {
            // Step 2: Locate surface resource node OR nearby quarry mine entrance
            let targetNodeIdx = -1;
            let bestDist = 460;
            for (let i = 0; i < this.nodes.length; i++) {
              const nd = this.nodes[i];
              const matches = isWood
                ? nd.type === 'oak_tree' ||
                  nd.type === 'pine_tree' ||
                  nd.type === 'ironwood_tree' ||
                  nd.type === 'marsh_willow' ||
                  nd.type === 'birch_tree' ||
                  nd.type === 'frost_cedar' ||
                  nd.type === 'cypress_tree' ||
                  nd.type === 'maple_tree' ||
                  nd.type === 'apple_tree' ||
                  nd.type === 'charred_oak'
                : nd.type === 'stone_outcrop' || nd.type === 'copper_vein' || nd.type === 'iron_vein' || nd.type === 'silver_vein' || nd.type === 'clay_bank';
              if (!matches) continue;
              const nx = nd.tx * TILE_SIZE + 16;
              const ny = nd.ty * TILE_SIZE + 16;
              if (Math.hypot(nx - workCx, ny - workCy) > 480) continue;
              const d = Math.hypot(nx - npc.x, ny - npc.y);
              if (d < bestDist) {
                bestDist = d;
                targetNodeIdx = i;
              }
            }

            const nearbyQuarry = !isWood
              ? this.worldStore.quarryZones.find((q) => Math.hypot(q.tx - workTx, q.ty - workTy) <= 6)
              : undefined;
            const preferMineShaft = !isWood && nearbyQuarry && (targetNodeIdx === -1 || Math.sin(this.simTime * 0.25 + workTx) > 0.35);

            if (preferMineShaft && nearbyQuarry) {
              const entX = nearbyQuarry.entranceTx * TILE_SIZE + 16;
              const entY = (nearbyQuarry.entranceTy + 1) * TILE_SIZE + 16;
              const arrivedMine = this.moveNpcToward(npc, entX, entY, 44, dt, 22, owTile, 0.72);
              if (arrivedMine) {
                npc.mineWorkTimer = 4.4;
                if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 260) {
                  this.spawnFloatingText(entX, entY - 22, 'Entered Mine Shaft', '#f7d66d', 0.85);
                }
              }
            } else if (targetNodeIdx !== -1) {
              const nd = this.nodes[targetNodeIdx];
              const destX = nd.tx * TILE_SIZE + 16;
              const destY = nd.ty * TILE_SIZE + 16;
              const arrivedNode = this.moveNpcToward(npc, destX, destY, 44, dt, 36, owTile, 0.72);
              if (arrivedNode && (npc.workCooldown ?? 0) <= 0) {
                const dx = destX - npc.x;
                const dy = destY - npc.y;
                npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
                npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
                npc.swingTimer = 0.24;
                npc.workCooldown = 2.2;
                nd.hp -= 16;
                nd.hitFlash = 0.12;
                if (this.currentZone.kind === 'overworld') {
                  this.spawnParticles(destX, destY, isWood ? '#9c6137' : '#9aa0b0', 4, 34);
                  if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 280) {
                    sfx.chopOrMine(!isWood);
                  }
                }
                if (nd.hp <= 0) {
                  this.nodes.splice(targetNodeIdx, 1);
                  const readyDay = this.worldSave.day + this.worldSave.timeOfDay + (isWood ? 2.1 : 2.8);
                  this.worldStore.depletedNodes.set(nd.id, readyDay);
                  this.worldStore.nodeMap.delete(`${nd.tx},${nd.ty}`);
                  this.callbacks.onDepleteNode?.({ nodeId: nd.id, tx: nd.tx, ty: nd.ty, readyDay });
                  npc.carryItem = isWood
                    ? 'wood'
                    : nd.type === 'iron_vein'
                      ? 'iron_ore'
                      : nd.type === 'copper_vein'
                        ? 'copper_ore'
                        : nd.type === 'silver_vein'
                          ? 'silver_ore'
                          : 'stone';
                  if (this.currentZone.kind === 'overworld' && Math.hypot(destX - this.player.x, destY - this.player.y) < 240) {
                    this.spawnFloatingText(destX, destY - 14, isWood ? 'Tree Felled!' : 'Vein Mined!', '#f7d66d', 0.78);
                  }
                }
              }
            } else {
              let wg = this.npcWanderGoals.get(npc.id);
              if (!wg) {
                const picked = this.pickNpcWanderGoal(npc, workSpot.tx, workSpot.ty, 1.0, 2.8, owTile);
                wg = { tx: picked.tx, ty: picked.ty, pauseTimer: 0 };
                this.npcWanderGoals.set(npc.id, wg);
              }
              if (wg!.pauseTimer > 0) {
                wg!.pauseTimer -= dt;
                if (wg!.pauseTimer <= 0) this.npcWanderGoals.delete(npc.id);
              } else {
                const arrived = this.moveNpcToward(
                  npc,
                  wg!.tx * TILE_SIZE + 16,
                  wg!.ty * TILE_SIZE + 16,
                  38,
                  dt,
                  10,
                  owTile,
                  0.65
                );
                if (arrived) wg!.pauseTimer = 2.0 + Math.random() * 2.5;
              }
            }
          }
        } else if (npc.occupation === 'merchant' && npc.workTx !== undefined && npc.workTy !== undefined) {
          // Distribution Merchant walks between Town Storehouse and Central Plaza stall carrying goods
          const carryingToPlaza = Boolean(npc.carryItem);
          const rawDestTx = carryingToPlaza ? (npc.homeTx ?? npc.workTx) : npc.workTx;
          const rawDestTy = carryingToPlaza ? (npc.homeTy ?? npc.workTy) : npc.workTy;
          const destTile = this.findClosestWalkableNpcTile(rawDestTx, rawDestTy, owTile, 3);
          const destX = destTile.tx * TILE_SIZE + 16;
          const destY = destTile.ty * TILE_SIZE + 16;
          const arrivedMerch = this.moveNpcToward(npc, destX, destY, 42, dt, 24, owTile, 0.7);
          if (arrivedMerch && (npc.workCooldown ?? 0) <= 0) {
            const { settlement } = this.getSettlementEconomyForNpc(npc);
            if (carryingToPlaza) {
              const soldId = npc.carryItem!;
              if ((settlement.stock[soldId] ?? 0) > 0) {
                this.adjustTownEconomyStock(npc, { [soldId]: -1 }, 420);
              }
              npc.carryItem = undefined;
              if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 220) {
                this.spawnFloatingText(npc.x, npc.y - 18, 'Distributed Market Goods', '#f7d66d', 0.72);
              }
            } else {
              const distGoods = [
                'bread',
                'smoked_boar_ham',
                'roast_venison',
                'seared_steak',
                'cured_leather',
                'iron_ingot',
                'woven_cloth',
                'fired_brick',
              ];
              const picked = distGoods.find((id) => (settlement.stock[id] ?? 0) > 1);
              npc.carryItem = picked ?? 'bread';
            }
            npc.workCooldown = 5.5;
          }
        } else if (npc.occupation === 'hunter') {
          const town = this.getTownForNpc(npc);
          const townFp = this.worldStore.townFootprints.get(town.name);
          const butchery = townFp?.buildings.find((b) => b.kind === 'butchery');
          const dropSpot = this.findClosestWalkableNpcTile(
            npc.workTx ?? butchery?.outsideTx ?? town.tx - 11,
            npc.workTy ?? butchery?.outsideTy ?? town.ty + 14,
            owTile,
            3
          );
          const dropX = dropSpot.tx * TILE_SIZE + 16;
          const dropY = dropSpot.ty * TILE_SIZE + 16;

          // Step 1: Haul claimed carcass/pelt back inside the south gate to the Town Butchery
          if (npc.carryItem) {
            const arrivedDrop = this.moveNpcToward(npc, dropX, dropY, 52, dt, 32, owTile, 0.85);
            if (arrivedDrop) {
              const deliveredId = npc.carryItem;
              this.adjustTownEconomyStock(npc, { [deliveredId]: 1 }, 210);
              if (this.currentZone.kind === 'overworld') {
                this.spawnParticles(dropX, dropY, '#c95149', 5, 32);
                if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 280) {
                  this.spawnFloatingText(
                    npc.x,
                    npc.y - 18,
                    `Delivered ${ITEM_CATALOG[deliveredId]?.name ?? 'Carcass'} -> Butchery`,
                    '#e8c49a',
                    0.82
                  );
                }
              }
              npc.carryItem = undefined;
              npc.workCooldown = 1.8;
            }
          } else if (this.currentZone.kind === 'overworld') {
            // Step 2: Track wild game outside town walls & loose hunting arrows
            let targetPrey: WorldAnimal | null = null;
            let bestDist = 580;
            for (const an of this.animals) {
              if (an.dead || an.townOwned || an.flying || an.kind === 'rat' || an.kind === 'cat') continue;
              const d = Math.hypot(an.x - npc.x, an.y - npc.y);
              if (d < bestDist && Math.hypot(an.x - (town.tx * TILE_SIZE + 16), an.y - (town.ty * TILE_SIZE + 16)) < 1150) {
                bestDist = d;
                targetPrey = an;
              }
            }
            if (targetPrey) {
              const dx = targetPrey.x - npc.x;
              const dy = targetPrey.y - npc.y;
              const dist = Math.max(1, Math.hypot(dx, dy));
              const aimAng = Math.atan2(dy, dx);
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, aimAng, dt * 6.5);
              npc.facing = dx >= 0 ? 1 : -1;
              if (dist > 140) {
                this.moveNpcToward(npc, targetPrey.x, targetPrey.y, 54, dt, 138, owTile, 0.85);
              }
              if (dist <= 185 && (npc.attackCooldown ?? 0) <= 0) {
                npc.attackCooldown = 1.35;
                npc.swingTimer = 0.24;
                const spd = 355;
                this.projectiles.push({
                  id: `hproj_${Date.now()}_${Math.random()}`,
                  kind: 'arrow',
                  owner: 'colonist',
                  hunterNpcId: npc.id,
                  x: npc.x + Math.cos(aimAng) * 14,
                  y: npc.y + Math.sin(aimAng) * 14,
                  vx: Math.cos(aimAng) * spd,
                  vy: Math.sin(aimAng) * spd,
                  radius: 4,
                  damage: 16,
                  color: '#e8e6e1',
                  life: 0.9,
                  maxLife: 0.9,
                  piercedIds: [],
                  bouncesLeft: 0,
                });
                if (Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 320) {
                  sfx.swing(true);
                }
              }
            } else {
              // Patrol hunting grounds outside the south gate using discrete reachable waypoints
              let hg = this.npcWanderGoals.get(npc.id);
              if (!hg) {
                const huntX = townFp ? townFp.gates.south.padTx : town.tx;
                const huntY = townFp ? townFp.gates.south.padTy + 5 : town.ty + 26;
                const picked = this.pickNpcWanderGoal(npc, huntX, huntY, 2.0, 9.0, owTile);
                hg = { tx: picked.tx, ty: picked.ty, pauseTimer: 0 };
                this.npcWanderGoals.set(npc.id, hg);
              }
              if (hg.pauseTimer > 0) {
                hg.pauseTimer -= dt;
                if (hg.pauseTimer <= 0) this.npcWanderGoals.delete(npc.id);
              } else {
                const arrivedH = this.moveNpcToward(
                  npc,
                  hg.tx * TILE_SIZE + 16,
                  hg.ty * TILE_SIZE + 16,
                  46,
                  dt,
                  14,
                  owTile,
                  0.72
                );
                if (arrivedH) hg.pauseTimer = 2.0 + Math.random() * 2.5;
              }
            }
          }
        } else {
          let wg = this.npcWanderGoals.get(npc.id);
          if (!wg) {
            const picked = this.pickNpcWanderGoal(npc, homeTile.tx, homeTile.ty, 1.5, 4.5, owTile);
            wg = { tx: picked.tx, ty: picked.ty, pauseTimer: 0 };
            this.npcWanderGoals.set(npc.id, wg);
          }
          if (wg.pauseTimer > 0) {
            wg.pauseTimer -= dt;
            const guardSweep = Math.sin(this.simTime * 0.65 + (npc.homeTx ?? 0)) * 0.85;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, guardSweep, dt * 1.2);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
            if (wg.pauseTimer <= 0) this.npcWanderGoals.delete(npc.id);
          } else {
            const arrivedW = this.moveNpcToward(
              npc,
              wg.tx * TILE_SIZE + 16,
              wg.ty * TILE_SIZE + 16,
              42,
              dt,
              12,
              owTile,
              0.7
            );
            if (arrivedW) wg.pauseTimer = 3.0 + Math.random() * 3.5;
          }
        }
      }
      } finally {
        if (npc.insideZoneId !== prevNpcZone) {
          npc.vx = 0;
          npc.vy = 0;
        } else {
          const invDt = 1 / Math.max(dt, 0.0001);
          npc.vx = (npc.x - prevNpcX) * invDt;
          npc.vy = (npc.y - prevNpcY) * invDt;
        }
      }
    }

    if (this.enemyTauntCooldown > 0) {
      this.enemyTauntCooldown = Math.max(0, this.enemyTauntCooldown - dt);
    }
    this.npcSocialAmbientTimer -= dt;
    if (this.npcSocialAmbientTimer <= 0 && !this.activeDuel) {
      this.npcSocialAmbientTimer = 8.5 + Math.random() * 5.0;
      const nearby = this.npcs.filter(
        (n) =>
          !n.dead &&
          !n.recruited &&
          n.faction !== 'patron' &&
          (this.currentZone.kind === 'overworld'
            ? !n.insideZoneId
            : n.insideZoneId === this.currentZone.id && (n.insideFloor ?? 1) === this.currentZone.floor) &&
          Math.hypot(n.x - this.player.x, n.y - this.player.y) < 250
      );
      let emitted = false;
      for (let i = 0; i < nearby.length; i++) {
        const a = nearby[i];
        const b = nearby.find((other, idx) => idx !== i && Math.hypot(other.x - a.x, other.y - a.y) < 92);
        if (b) {
          const rawLine = getNpcSocialAmbientLine(a, b);
          const spLang = getNpcSpokenLanguage(a);
          const flu = this.getPlayerLanguageFluency(spLang);
          const tr = translateCompactSpeech(rawLine, spLang, flu);
          this.spawnFloatingText(
            a.x,
            a.y - 24,
            tr.obscured ? `[${LANGUAGE_META[spLang].shortName}] ${tr.text}` : tr.text,
            tr.obscured ? LANGUAGE_META[spLang].accentColor : '#efe5d1',
            0.78
          );
          if (flu < 20 && Math.random() < 0.25) {
            this.learnLanguage(spLang, 1, 'listening nearby');
          }
          emitted = true;
          break;
        }
      }
      if (!emitted && nearby.length > 0) {
        const speaker = nearby[Math.floor(Math.random() * nearby.length)];
        const conseq = this.ensureWorldConsequences();
        const karmaScore = (this.character.factions[speaker.factionId] ?? 0) - conseq.innocentsSlain * 25;
        const rawRemark = selectAmbientNpcRemark({
          npc: speaker,
          weather: this.worldSave.weather,
          phase,
          season: getSeasonForDay(this.worldSave.day),
          activeEventKind: this.worldSave.activeWorldEvent?.kind ?? null,
          karma: karmaScore,
          threefoldEnding: this.worldSave.threefoldEnding ?? null,
        });
        const spLang = getNpcSpokenLanguage(speaker);
        const flu = this.getPlayerLanguageFluency(spLang);
        const tr = translateCompactSpeech(rawRemark, spLang, flu);
        this.spawnFloatingText(
          speaker.x,
          speaker.y - 24,
          tr.obscured ? `[${LANGUAGE_META[spLang].shortName}] ${tr.text}` : tr.text,
          tr.obscured ? LANGUAGE_META[spLang].accentColor : '#e8dcc4',
          0.76
        );
      }
    }
  }

  private generateNpcGreeting(npc: WorldNPC, standing: string): string {
    const pIsF = (this.character.gender ?? 'male') === 'female';
    const pLad = pIsF ? 'lass' : 'lad';
    const pLord = pIsF ? 'my lady' : 'my lord';
    const pSpouse = pIsF ? 'wife' : 'husband';
    const isSpouse = this.worldSave.spouseNpcId === npc.id;

    const finalizeGreeting = (raw: string): string => {
      const lang = getNpcSpokenLanguage(npc);
      const flu = this.getPlayerLanguageFluency(lang);
      const tr = translateCompactSpeech(raw, lang, flu);
      if (!tr.obscured) return raw;
      return `[${LANGUAGE_META[lang].shortName} ${flu}%] ${tr.text}`;
    };

    if (isSpouse) {
      return finalizeGreeting(`Welcome back, my ${pSpouse}! Stay safe out past the walls, ${this.character.name}.`);
    }

    const rel = this.worldSave.npcRelations?.[npc.id];
    const introduced = isNpcIntroduced(npc, rel);
    const lawRec = npc.townName ? this.worldSave.settlementLawState?.[npc.townName] : undefined;
    const recognition = evaluateNpcRecognition({
      npc,
      character: this.character,
      consequences: this.worldSave.consequences,
      lawRecord: lawRec,
      day: this.worldSave.day,
    });

    // Unintroduced strangers don't treat you like an old friend unless your fame/infamy precedes you!
    if (!introduced && npc.faction !== 'patron') {
      if (recognition.recognizedOnSight) {
        if (recognition.tier === 'dreaded') {
          return finalizeGreeting(`*Steps back in alarm.* Wait—that's ${this.character.name}! ${recognition.reason}!`);
        }
        if (recognition.tier === 'notorious') {
          return finalizeGreeting(`Hold on... I know that face. ${this.character.name}, isn't it? Keep your hands clear.`);
        }
        if (recognition.tier === 'legend') {
          return finalizeGreeting(`Wait—are you ${this.character.name}?! ${recognition.reason}! An honor, ${pLord}!`);
        }
        return finalizeGreeting(`Wait—you're ${this.character.name}! Word of your deeds reached ${npc.townName ?? 'us'}, ${pLad}!`);
      }
      return finalizeGreeting(`Hail, stranger—don't believe we've met yet. Speak with me [E] to introduce yourself.`);
    }

    const greetings: Record<string, string[]> = {
      patron: [
        `The ember flickers, ${pIsF ? 'daughter' : 'son'} of another world. I pulled you through the veil — now prove your worth.`,
        'You walk again, Hearthbound. The fog grows restless. Fortify before dusk.',
      ],
      merchant: [
        `Well met, ${pLad}! Step closer to the fire. I have goods and news of the roads — if your coin holds.`,
        'Good to see you back. Trade, talk, or ask if I have work.',
      ],
      guild: [
        `Back from the roads, ${pLad}? Good. We need every steady blade we can get.`,
        'Well met. The Guild has work for those willing to bleed for it.',
      ],
      refugee: [
        `You look like a ${pIsF ? 'woman' : 'man'} who can handle danger. Stay sharp out there, ${this.character.name}.`,
        'The roads are not safe. But together, perhaps we can hold back the dark.',
      ],
      hermit: [
        'The runestones hum with warning. You feel it too, do you not?',
        'The veil shifts with every choice you make, traveler. Tread carefully.',
      ],
      stablemaster: [
        `Looking for a mount, ${pLad}? I have steeds that can outrun the fog itself.`,
        'Good to see you riding strong. Come check my stock.',
      ],
    };

    const pool = greetings[npc.faction] || greetings.refugee;
    let g = pool[Math.floor(Math.random() * pool.length)];

    if (recognition.tier === 'dreaded' || standing === 'Unfriendly') {
      g = `Hold, ${this.character.name}. Your standing here is grim. Earn trust before asking favors.`;
    } else if (npc.schedulePhase === 'tavern') {
      g = pickTavernGreeting(npc.name);
    } else if (standing === 'Exalted') {
      g = `Honor walks among us, ${pLord}! ${npc.name} bows deeply. The bastion stands behind you.`;
    } else if (standing === 'Honored') {
      g = `${npc.name} nods with respect. "Your deeds echo through the frontier, ${pLad}. How can I serve?"`;
    }
    return finalizeGreeting(g);
  }

  private updateWatchtowers(dt: number) {
    if (this.enemies.length === 0) return;
    const checkedKeys = new Set<string>();
    const pulseTower = (tx: number, ty: number) => {
      const key = `${tx},${ty}`;
      if (checkedKeys.has(key)) return;
      checkedKeys.add(key);
      if (this.getTile(tx, ty) !== 'watchtower') return;
      const cd = (this.watchtowerTimers.get(key) ?? 0) - dt;
      if (cd <= 0) {
        const wx = tx * TILE_SIZE + 16;
        const wy = ty * TILE_SIZE + 16;
        const target = this.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - wx, e.y - wy) < 275);
        if (target) {
          this.watchtowerTimers.set(key, 1.35);
          const ang = Math.atan2(target.y - wy, target.x - wx);
          const isPlayerBuilt = this.tileOverrides.has(key);
          this.projectiles.push({
            id: `wt_${Math.random()}`,
            kind: 'fire_arrow',
            owner: 'colonist',
            killSource: isPlayerBuilt ? 'player_tower' : 'village_tower',
            x: wx,
            y: wy,
            vx: Math.cos(ang) * 350,
            vy: Math.sin(ang) * 350,
            damage: 24,
            radius: 5,
            life: 0.9,
            maxLife: 0.9,
            color: '#f29d38',
            element: 'fire',
            elevated: true,
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
      } else {
        this.watchtowerTimers.set(key, cd);
      }
    };

    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    for (let ty = pty - 24; ty <= pty + 24; ty++) {
      for (let tx = ptx - 24; tx <= ptx + 24; tx++) {
        pulseTower(tx, ty);
      }
    }

    if (this.currentZone.kind === 'overworld') {
      for (const tw of this.towns) {
        if (Math.hypot(tw.tx - ptx, tw.ty - pty) > 52) continue;
        const fp = this.worldStore.townFootprints.get(tw.name);
        const minTx = fp ? fp.minWx : tw.tx - 20;
        const maxTx = fp ? fp.maxWx : tw.tx + 20;
        const minTy = fp ? fp.minWy : tw.ty - 20;
        const maxTy = fp ? fp.maxWy : tw.ty + 20;
        for (let ty = minTy; ty <= maxTy; ty++) {
          for (let tx = minTx; tx <= maxTx; tx++) {
            pulseTower(tx, ty);
          }
        }
      }
    }
  }

  private spawnBloodMoonRaid() {
    if (this.currentZone.kind !== 'overworld' || this.worldSave.weather !== 'blood_moon') return;
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);

    // Pick a target settlement near player (exclude Ashen Order havens unless no other town exists)
    const candidateTowns = this.towns
      .filter((t) => Math.hypot(t.tx - ptx, t.ty - pty) < 75)
      .sort((a, b) => Math.hypot(a.tx - ptx, a.ty - pty) - Math.hypot(b.tx - ptx, b.ty - pty));
    const nonAshenTown = candidateTowns.find((t) => this.getTownFaction(t) !== 'ashen_order');
    const targetTown = nonAshenTown ?? candidateTowns[0] ?? null;

    const targetTx = targetTown ? targetTown.tx : HEARTH_TX;
    const targetTy = targetTown ? targetTown.ty + 9 : HEARTH_TY;
    const targetName = targetTown ? targetTown.name : 'Hearth';

    // Pick closest Necromancer Keep on the frontier (fallback to keep-ward edge if all keeps are very far)
    const keeps = this.worldStore.necroKeeps;
    let spawnTx = ptx + (Math.random() < 0.5 ? -20 : 20);
    let spawnTy = pty + (Math.random() < 0.5 ? -18 : 18);
    let keepName = 'Ashen Keep';
    if (keeps.length > 0) {
      let bestKeep = keeps[0];
      let bestDist = Infinity;
      for (const k of keeps) {
        const d = Math.hypot(k.tx - targetTx, k.ty - targetTy);
        if (d < bestDist) {
          bestDist = d;
          bestKeep = k;
        }
      }
      keepName = bestKeep.name;
      if (Math.hypot(bestKeep.tx - ptx, bestKeep.ty - pty) <= 68) {
        spawnTx = bestKeep.tx;
        spawnTy = bestKeep.ty + 5;
      } else {
        const ang = Math.atan2(bestKeep.ty - targetTy, bestKeep.tx - targetTx);
        spawnTx = Math.round(targetTx + Math.cos(ang) * 26);
        spawnTy = Math.round(targetTy + Math.sin(ang) * 26);
      }
    }

    const enemyLevel = Math.max(2, Math.round(this.character.stats.level * 0.9 + this.worldSave.day * 0.45));
    const scale = 1 + (enemyLevel - 1) * 0.19;
    const squad: EnemyKind[] = [
      this.worldSave.day >= 3 ? 'plague_rider' : 'necromancer',
      'crypt_knight',
      'bone_archer',
      'corpse',
    ];
    const statsByKind: Record<EnemyKind, { name: string; hp: number; speed: number; dmg: number; range: number }> = {
      corpse: { name: 'Shambling Corpse', hp: 46, speed: 64, dmg: 12, range: 34 },
      bone_archer: { name: 'Bone Archer', hp: 36, speed: 68, dmg: 14, range: 210 },
      fog_stalker: { name: 'Fog Stalker', hp: 52, speed: 96, dmg: 16, range: 36 },
      blight_hound: { name: 'Blight Hound', hp: 40, speed: 112, dmg: 13, range: 34 },
      crypt_knight: { name: 'Crypt Knight', hp: 84, speed: 58, dmg: 20, range: 38 },
      necromancer: { name: 'Necromancer', hp: 98, speed: 56, dmg: 19, range: 230 },
      wraith: { name: 'Barrow Wraith', hp: 64, speed: 78, dmg: 17, range: 32 },
      dire_bat: { name: 'Dire Bat', hp: 38, speed: 124, dmg: 12, range: 30 },
      plague_rider: { name: 'Plague Rider', hp: 140, speed: 104, dmg: 24, range: 42 },
      bandit_raider: { name: 'Highway Bandit', hp: 62, speed: 86, dmg: 17, range: 36 },
      ash_spider: { name: 'Crypt Weaver', hp: 48, speed: 108, dmg: 15, range: 34 },
      bone_golem: { name: 'Ossuary Colossus', hp: 175, speed: 46, dmg: 28, range: 44 },
      mana_slime: { name: 'Azure Mana Slime', hp: 54, speed: 74, dmg: 14, range: 34 },
      forest_dryad: { name: 'Sylvan Dryad', hp: 76, speed: 84, dmg: 18, range: 195 },
      frost_wyvern: { name: 'Frostfang Wyvern', hp: 118, speed: 102, dmg: 22, range: 185 },
      mire_basilisk: { name: 'Fen Basilisk', hp: 106, speed: 82, dmg: 21, range: 170 },
      sun_griffin: { name: 'Suncrest Griffin', hp: 112, speed: 114, dmg: 23, range: 40 },
      ember_phoenix: { name: 'Ashen Phoenix', hp: 192, speed: 98, dmg: 30, range: 220 },
      goblin_raider: { name: 'Goblin Raider', hp: 44, speed: 98, dmg: 13, range: 34 },
      orc_brute: { name: 'Orc Brute', hp: 112, speed: 68, dmg: 23, range: 40 },
      kobold_scout: { name: 'Kobold Scout', hp: 50, speed: 102, dmg: 15, range: 175 },
      mimic_chest: { name: 'Treasure Mimic', hp: 118, speed: 80, dmg: 24, range: 38 },
      demon_general: { name: 'Abyssal Lieutenant', hp: 310, speed: 84, dmg: 32, range: 225 },
      demon_king: { name: 'Demon King Malgorth', hp: 1450, speed: 88, dmg: 44, range: 260 },
    };

    for (let idx = 0; idx < squad.length; idx++) {
      const kind = squad[idx];
      const st = statsByKind[kind];
      const isElite = idx === 0 && (this.worldSave.day >= 2 || Math.random() < 0.4);
      const eliteHpMult = isElite ? 1.32 : 1;
      const eliteDmgMult = isElite ? 1.15 : 1;
      const sx = (spawnTx + (idx - 1.5) * 1.4) * TILE_SIZE + 16;
      const sy = (spawnTy + (idx % 2) * 1.3) * TILE_SIZE + 16;
      const pt = { x: sx, y: sy };
      this.ensureNotStuck(pt, 9);
      this.enemies.push({
        id: `raid_${Date.now()}_${idx}_${Math.random()}`,
        kind,
        name: isElite ? `Dread ${st.name}` : st.name,
        level: enemyLevel,
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: Math.round(st.hp * scale * eliteHpMult),
        maxHp: Math.round(st.hp * scale * eliteHpMult),
        speed: st.speed + Math.min(18, (enemyLevel - 1) * 1.4) + (isElite ? 6 : 0),
        damage: Math.round(st.dmg * scale * eliteDmgMult),
        range: st.range,
        attackCooldown: 0.7,
        windupTimer: 0,
        staggerTimer: 0,
        hitFlash: 0,
        isBoss: kind === 'necromancer' || kind === 'plague_rider',
        isElite,
        flankSign: idx % 2 === 0 ? 1 : -1,
        aiState: 'hunt',
        raidTargetTx: targetTx,
        raidTargetTy: targetTy,
        raidTownName: targetName,
      });
    }
    this.callbacks.onChronicle(
      'Blood Moon Siege',
      `A warband from ${keepName} marches toward ${targetName}!`,
      'omen'
    );
  }

  private updateEnemies(dt: number) {
    if (this.currentZone.kind === 'interior') return;
    const phase = this.getPhase();
    const isBloodMoon = this.worldSave.weather === 'blood_moon';
    const isNight = phase === 'Night' || phase === 'Dusk' || isBloodMoon;
    const postWorld = getPostEndingWorldState(this.worldSave.threefoldEnding, this.worldSave.consequences);
    // Relaxing daytime & normal night exploration; Blood Moon unleashes full danger (dampened after Age of Balance)
    const baseMaxEnemies = isBloodMoon
      ? Math.min(32, 10 + this.worldSave.day * 3)
      : isNight && phase === 'Night'
        ? 2
        : 0;
    const balanceSpawnMult = getWorldBalanceSummary(this.worldSave.consequences?.worldBalance).hostileSpawnMult;
    const effectiveSpawnMult = postWorld.hostileSpawnMult * balanceSpawnMult;
    const maxEnemies =
      baseMaxEnemies <= 0
        ? 0
        : isBloodMoon && postWorld.bloodMoonDampened
          ? Math.max(3, Math.round(baseMaxEnemies * 0.45))
          : Math.max(1, Math.round(baseMaxEnemies * effectiveSpawnMult));

    if (this.currentZone.kind === 'overworld') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
        const baseSpawnInterval = isBloodMoon ? Math.max(2.0, 5.2 - this.worldSave.day * 0.28) : 26;
        this.spawnTimer = baseSpawnInterval / Math.max(0.4, effectiveSpawnMult);
        this.spawnWaveEnemy(isNight, isBloodMoon);
      }
      if (isBloodMoon) {
        this.bloodMoonRaidTimer -= dt;
        if (this.bloodMoonRaidTimer <= 0 && this.enemies.length < maxEnemies) {
          this.bloodMoonRaidTimer = postWorld.bloodMoonDampened ? 42 : 22;
          this.spawnBloodMoonRaid();
        }
      }
    }

    const hearthX = HEARTH_TX * TILE_SIZE + 16;
    const hearthY = HEARTH_TY * TILE_SIZE + 16;
    const playerLitAtNight = isNight && !this.player.stealthing && this.isNearHeat(this.player.x, this.player.y);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.hitFlash = Math.max(0, en.hitFlash - dt);
      en.attackCooldown = Math.max(0, en.attackCooldown - dt);
      if (en.evadeTimer && en.evadeTimer > 0) en.evadeTimer = Math.max(0, en.evadeTimer - dt);

      if (en.staggerTimer > 0) {
        en.staggerTimer -= dt;
        continue;
      }

      // Initialize AI state, patrol point, flank polarity, and vision cone angle
      if (!en.aiState) {
        en.aiState = 'patrol';
        en.patrolX = en.x;
        en.patrolY = en.y;
        en.patrolTimer = 2 + Math.random() * 4;
        en.detectRange = en.kind === 'fog_stalker' || en.kind === 'dire_bat' || en.kind === 'sun_griffin' ? 295
          : en.kind === 'frost_wyvern' || en.kind === 'ember_phoenix' ? 320
          : en.kind === 'wraith' || en.kind === 'mire_basilisk' ? 265
          : en.kind === 'necromancer' || en.kind === 'bone_archer' || en.kind === 'forest_dryad' ? 275
          : en.kind === 'plague_rider' ? 310
          : 225;
      }
      if (!en.flankSign) {
        en.flankSign = Math.random() < 0.5 ? 1 : -1;
      }
      if (en.lookAngle === undefined) {
        en.lookAngle = en.facing >= 0 ? 0 : Math.PI;
      }

      // Wraiths phase through walls; Bats, Wyverns, Griffins, and Phoenixes fly
      const isPhasing = en.kind === 'wraith';
      const isFlying =
        en.kind === 'dire_bat' ||
        en.kind === 'frost_wyvern' ||
        en.kind === 'sun_griffin' ||
        en.kind === 'ember_phoenix';
      if (!isPhasing && !isFlying) {
        this.ensureNotStuck(en, 9);
      }

      // Active lunge impulse (hounds, stalkers, plague riders)
      if (en.lungeTimer && en.lungeTimer > 0) {
        en.lungeTimer = Math.max(0, en.lungeTimer - dt);
        const lStepX = (en.lungeVx ?? 0) * dt;
        const lStepY = (en.lungeVy ?? 0) * dt;
        if (isPhasing || isFlying) {
          en.x += lStepX;
          en.y += lStepY;
        } else {
          this.tryMoveEntity(en, lStepX, lStepY, 9, undefined, true);
        }
      }

      const getZoneTile = (tx: number, ty: number) => this.getTile(tx, ty);
      const stealthMult = this.getStealthVisionMult();
      const fogFactor = this.worldSave.weather === 'fog' ? 0.72 : 1;
      const inSmokeVeil =
        this.isPointInsideSmokeCloud(this.player.x, this.player.y) ||
        this.isPointInsideSmokeCloud(en.x, en.y);
      const smokeFactor = inSmokeVeil ? 0.28 : 1;
      const fireLightMult = playerLitAtNight ? 1.22 : 1;
      const vision = getEnemyVisionParams(en);
      const coneRange = vision.range * stealthMult * fogFactor * smokeFactor * fireLightMult;
      const distPlayer = Math.hypot(this.player.x - en.x, this.player.y - en.y);
      const baseHear = this.player.stealthing ? 18 : 48;
      const noiseHear = this.playerNoiseTimer > 0 ? this.playerNoiseRadius : baseHear;
      const hearRadius = Math.max(baseHear, noiseHear);
      const covenAllied =
        isEnemyPeacefulTowardPlayer({
          enemyKind: en.kind,
          enemyAggroed: en.aggroedByPlayer,
          playerRace: this.character.race,
          allegiance: this.character.allegianceFaction,
          factions: this.character.factions,
        }) ||
        (postWorld.monsterAggroTruce && !en.aggroedByPlayer && isHordeMonsterKind(en.kind));

      const seesPlayer =
        !covenAllied &&
        isPointInVisionCone(
          en.x,
          en.y,
          en.lookAngle,
          vision.halfAngle,
          coneRange,
          this.player.x,
          this.player.y,
          getZoneTile
        );
      const hearsPlayer =
        !covenAllied &&
        distPlayer <= hearRadius &&
        (this.playerNoiseTimer > 0 || hasLineOfSight(en.x, en.y, this.player.x, this.player.y, getZoneTile));

      // Determine target based on vision cones + LoS + noise + Blood Moon raid march
      let targetX = en.patrolX ?? en.x;
      let targetY = en.patrolY ?? en.y;
      let targetKind: 'player' | 'colonist' | 'npc' | 'escort' | 'hearth' | 'patrol' = 'patrol';
      let targetCol: Colonist | null = null;
      let targetNpc: WorldNPC | null = null;
      let targetEscort: CaravanEscort | null = null;

      const distHearth = Math.hypot(hearthX - en.x, hearthY - en.y);
      const hearthDetectRange = isNight ? 200 : 120;

      if (seesPlayer || hearsPlayer) {
        const newlyAlerted = (en.alertTimer ?? 0) <= 0.1;
        targetX = this.player.x;
        targetY = this.player.y;
        targetKind = 'player';
        en.aiState = 'hunt';
        en.lastKnownX = this.player.x;
        en.lastKnownY = this.player.y;
        en.alertTimer = 3.2;

        // Pack/squad alert propagation when spotting/hearing threat
        if (newlyAlerted) {
          for (const ally of this.enemies) {
            if (ally !== en && (ally.alertTimer ?? 0) <= 0.5 && Math.hypot(ally.x - en.x, ally.y - en.y) <= 175) {
              ally.lastKnownX = this.player.x;
              ally.lastKnownY = this.player.y;
              ally.alertTimer = 2.8;
              ally.aiState = 'hunt';
            }
          }
        }
      } else if ((en.alertTimer ?? 0) > 0) {
        en.alertTimer = Math.max(0, (en.alertTimer ?? 0) - dt);
        targetX = en.lastKnownX ?? en.x;
        targetY = en.lastKnownY ?? en.y;
        targetKind = 'patrol';
        en.aiState = 'hunt';
      } else {
        let foundTarget = false;
        if (!covenAllied || en.raidTownName === 'Hearth') {
          for (const col of this.colonists) {
            const colSeen = isPointInVisionCone(
              en.x,
              en.y,
              en.lookAngle,
              vision.halfAngle,
              vision.range * fogFactor,
              col.x,
              col.y,
              getZoneTile
            );
            const colClose =
              Math.hypot(col.x - en.x, col.y - en.y) < 90 &&
              hasLineOfSight(en.x, en.y, col.x, col.y, getZoneTile);
            if (colSeen || colClose) {
              targetX = col.x;
              targetY = col.y;
              targetKind = 'colonist';
              targetCol = col;
              en.aiState = 'hunt';
              foundTarget = true;
              break;
            }
          }
        }

        if (!foundTarget && this.currentZone.kind === 'overworld' && (isBloodMoon || en.raidTargetTx !== undefined)) {
          const npcDetect = 260;
          let bestNpcDist = npcDetect;
          for (const npc of this.npcs) {
            if (npc.recruited || npc.dead || npc.insideZoneId || (npc.downedTimer ?? 0) > 0) continue;
            if (npc.faction === 'patron' || npc.factionId === 'ashen_order') continue;
            const nd = Math.hypot(npc.x - en.x, npc.y - en.y);
            if (nd < bestNpcDist) {
              bestNpcDist = nd;
              targetNpc = npc;
            }
          }
          if (targetNpc) {
            targetX = targetNpc.x;
            targetY = targetNpc.y;
            targetKind = 'npc';
            en.aiState = 'hunt';
            foundTarget = true;
          }
        }

        if (!foundTarget && this.currentZone.kind === 'overworld' && (isBloodMoon || en.raidTargetTx !== undefined)) {
          const escortDetect = 215;
          let bestEscortDist = escortDetect;
          for (const c of this.worldSave.caravans ?? []) {
            for (const esc of c.escorts ?? []) {
              if ((esc.downedTimer ?? 0) > 0) continue;
              const ed = Math.hypot(esc.x - en.x, esc.y - en.y);
              if (ed < bestEscortDist) {
                bestEscortDist = ed;
                targetEscort = esc;
              }
            }
          }
          if (targetEscort) {
            targetX = targetEscort.x;
            targetY = targetEscort.y;
            targetKind = 'escort';
            en.aiState = 'hunt';
            foundTarget = true;
          }
        }

        if (!isBloodMoon && en.raidTargetTx !== undefined) {
          en.raidTargetTx = undefined;
          en.raidTargetTy = undefined;
          en.raidTownName = undefined;
        }

        if (!foundTarget) {
          if (en.raidTargetTx !== undefined && en.raidTargetTy !== undefined && isBloodMoon) {
            const rtx = en.raidTargetTx * TILE_SIZE + 16;
            const rty = en.raidTargetTy * TILE_SIZE + 16;
            targetX = rtx;
            targetY = rty;
            targetKind = 'patrol';
            en.aiState = 'hunt';
          } else if (!covenAllied && distHearth < hearthDetectRange && isBloodMoon) {
            targetX = hearthX;
            targetY = hearthY;
            targetKind = 'hearth';
            en.aiState = 'hunt';
          } else {
            // Patrol behavior — wander around spawn area
            en.aiState = 'patrol';
            en.patrolTimer = (en.patrolTimer ?? 0) - dt;
            if ((en.patrolTimer ?? 0) <= 0) {
              en.patrolTimer = 3 + Math.random() * 5;
              const wanderRadius = 80 + Math.random() * 120;
              const wanderAngle = Math.random() * Math.PI * 2;
              en.patrolX = en.x + Math.cos(wanderAngle) * wanderRadius;
              en.patrolY = en.y + Math.sin(wanderAngle) * wanderRadius;
            }
            targetX = en.patrolX ?? en.x;
            targetY = en.patrolY ?? en.y;
            targetKind = 'patrol';
          }
        }
      }

      // Necromancer emergency corpse screen once below 35% HP
      if (en.kind === 'necromancer' && en.hp < en.maxHp * 0.35 && !en.summonedEmergencyCorpse && this.enemies.length < 30) {
        en.summonedEmergencyCorpse = true;
        for (let sc = 0; sc < 2; sc++) {
          const ang = Math.random() * Math.PI * 2;
          const sumPt = { x: en.x + Math.cos(ang) * 34, y: en.y + Math.sin(ang) * 34 };
          this.ensureNotStuck(sumPt, 9);
          const summonLv = Math.max(1, en.level - 1);
          const summonScale = 1 + (summonLv - 1) * 0.16;
          this.enemies.push({
            id: `en_guard_${Date.now()}_${sc}_${Math.random()}`,
            kind: 'corpse',
            name: 'Risen Thrall',
            level: summonLv,
            x: sumPt.x,
            y: sumPt.y,
            vx: 0, vy: 0, facing: 1,
            hp: Math.round(34 * summonScale),
            maxHp: Math.round(34 * summonScale),
            speed: 70,
            damage: Math.round(11 * summonScale),
            range: 34,
            attackCooldown: 0.6,
            windupTimer: 0,
            staggerTimer: 0,
            hitFlash: 0,
            aiState: 'hunt',
            lastKnownX: targetX,
            lastKnownY: targetY,
            alertTimer: 4,
            aggroedByPlayer: en.aggroedByPlayer,
          });
          this.spawnParticles(sumPt.x, sumPt.y, '#7ce86b', 9, 75);
        }
        this.spawnFloatingText(en.x, en.y - 24, 'Arise, Thralls!', '#b678db', 0.95);
      }

      // Retreat / disengage when severely wounded (smart/skittish foes)
      const retreatThreshold =
        en.kind === 'bone_archer' ||
        en.kind === 'fog_stalker' ||
        en.kind === 'blight_hound' ||
        en.kind === 'dire_bat' ||
        en.kind === 'forest_dryad'
          ? 0.28
          : 0;
      if (retreatThreshold > 0 && en.hp < en.maxHp * retreatThreshold && !en.isBoss) {
        en.aiState = 'flee';
        const fleeDx = en.x - this.player.x;
        const fleeDy = en.y - this.player.y;
        const fleeDist = Math.max(1, Math.hypot(fleeDx, fleeDy));
        targetX = en.x + (fleeDx / fleeDist) * 220;
        targetY = en.y + (fleeDy / fleeDist) * 220;
        targetKind = 'patrol';
      }

      const dx = targetX - en.x;
      const dy = targetY - en.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      if (dist > 10) {
        const turnSpeed = en.aiState === 'hunt' ? 4.6 : 2.3;
        en.lookAngle = rotateTowardsAngle(en.lookAngle, Math.atan2(dy, dx), dt * turnSpeed);
      } else if (en.aiState === 'patrol' || (en.alertTimer ?? 0) > 0) {
        const sweepSpeed = (en.alertTimer ?? 0) > 0 ? 2.1 : 0.75;
        en.lookAngle = normalizeAngle(en.lookAngle + Math.sin(this.simTime * sweepSpeed + en.x * 0.02) * dt * 1.3);
      }
      en.facing = Math.cos(en.lookAngle) >= 0 ? 1 : -1;

      // Attack windup telegraph -> strike
      if (en.windupTimer > 0) {
        en.windupTimer -= dt;
        if (en.windupTimer <= 0) {
          const isMythicCaster =
            en.kind === 'forest_dryad' ||
            en.kind === 'mire_basilisk' ||
            en.kind === 'frost_wyvern' ||
            en.kind === 'ember_phoenix' ||
            en.kind === 'kobold_scout' ||
            en.kind === 'demon_general' ||
            en.kind === 'demon_king';
          if (en.kind === 'bone_archer' || en.kind === 'necromancer' || isMythicCaster) {
            const ang = Math.atan2(dy, dx);
            const shotSpeed =
              en.kind === 'demon_king'
                ? 275
                : en.kind === 'demon_general'
                  ? 250
                  : en.kind === 'ember_phoenix'
                    ? 245
                    : en.kind === 'frost_wyvern'
                      ? 255
                      : en.kind === 'mire_basilisk'
                        ? 235
                        : en.kind === 'forest_dryad'
                          ? 225
                          : en.kind === 'kobold_scout'
                            ? 265
                            : en.kind === 'necromancer'
                              ? 215
                              : en.isElite
                                ? 300
                                : 270;
            const shotColor =
              en.kind === 'demon_king'
                ? '#ff3b2f'
                : en.kind === 'demon_general'
                  ? '#ff6b35'
                  : en.kind === 'kobold_scout'
                    ? '#d9c08c'
                    : en.kind === 'ember_phoenix'
                      ? '#ff8b2b'
                      : en.kind === 'frost_wyvern'
                        ? '#82f4ff'
                        : en.kind === 'mire_basilisk'
                          ? '#6be854'
                          : en.kind === 'forest_dryad'
                            ? '#6ef0b4'
                            : en.kind === 'necromancer'
                              ? '#b678db'
                              : '#e05545';
            const spawnEnemyShot = (shotAng: number, dmgMult = 1, customColor?: string, customRadius?: number) => {
              this.projectiles.push({
                id: `ep_${Math.random()}`,
                kind: en.kind === 'bone_archer' || en.kind === 'kobold_scout' ? 'bone_arrow' : 'spell',
                owner: 'enemy',
                x: en.x,
                y: en.y,
                vx: Math.cos(shotAng) * shotSpeed,
                vy: Math.sin(shotAng) * shotSpeed,
                damage: Math.max(4, Math.round(en.damage * dmgMult)),
                radius:
                  customRadius ??
                  (en.kind === 'demon_king'
                    ? 9.5
                    : en.kind === 'ember_phoenix' || en.kind === 'demon_general'
                      ? 8
                      : en.kind === 'bone_archer' || en.kind === 'kobold_scout'
                        ? 4
                        : 6.5),
                life: en.kind === 'demon_king' ? 1.9 : 1.5,
                maxLife: en.kind === 'demon_king' ? 1.9 : 1.5,
                color: customColor ?? shotColor,
                piercedIds: [],
                bouncesLeft: 0,
              });
            };
            if (en.kind === 'demon_king') {
              const phaseInfo = getDemonKingPhaseInfo(en.hp, en.maxHp);
              if (en.bossPhase !== phaseInfo.phase) {
                en.bossPhase = phaseInfo.phase;
                if (phaseInfo.phase === 2) {
                  this.camera.shake = Math.max(this.camera.shake, 1.0);
                  this.spawnFloatingText(en.x, en.y - 52, 'PHASE II: SHATTER THE SKY!', '#ff9b3d', 1.4);
                  this.callbacks.onChronicle('Demon King Malgorth', 'Malgorth shatters the sky! Obsidian Guards answer his call!', 'omen');
                  if (!en.summonedPhase2 && this.enemies.length < 28) {
                    en.summonedPhase2 = true;
                    for (let s = 0; s < 2; s++) {
                      const guardPt = { x: en.x + (s === 0 ? -52 : 52), y: en.y + 18 };
                      this.ensureNotStuck(guardPt, 9);
                      const glv = Math.max(2, en.level - 2);
                      const gsc = 1 + (glv - 1) * 0.16;
                      this.enemies.push({
                        id: `dk_guard_${Date.now()}_${s}`,
                        kind: 'crypt_knight',
                        name: 'Obsidian Royal Guard',
                        level: glv,
                        x: guardPt.x,
                        y: guardPt.y,
                        vx: 0, vy: 0, facing: 1,
                        hp: Math.round(78 * gsc),
                        maxHp: Math.round(78 * gsc),
                        speed: 62,
                        damage: Math.round(18 * gsc),
                        range: 38,
                        attackCooldown: 0.9,
                        windupTimer: 0,
                        staggerTimer: 0,
                        hitFlash: 0,
                        aiState: 'hunt',
                        aggroedByPlayer: true,
                      });
                      this.spawnParticles(guardPt.x, guardPt.y, '#ff4d2e', 14, 110);
                    }
                  }
                } else if (phaseInfo.phase === 3) {
                  en.speed = Math.round(en.speed * 1.22);
                  this.camera.shake = Math.max(this.camera.shake, 1.2);
                  this.spawnFloatingText(en.x, en.y - 52, 'PHASE III: ECLIPSE CATACLYSM!', '#ff4d94', 1.5);
                  this.callbacks.onChronicle('Demon King Malgorth', 'The sky turns eclipse-crimson! Malgorth unleashes Cataclysm!', 'omen');
                }
              }
              if (phaseInfo.phase === 1) {
                spawnEnemyShot(ang - 0.24, 0.85);
                spawnEnemyShot(ang, 1.0);
                spawnEnemyShot(ang + 0.24, 0.85);
              } else if (phaseInfo.phase === 2) {
                spawnEnemyShot(ang - 0.28, 0.85);
                spawnEnemyShot(ang, 1.0);
                spawnEnemyShot(ang + 0.28, 0.85);
                if (Math.random() < 0.48) {
                  for (let k = 0; k < 8; k++) {
                    spawnEnemyShot((Math.PI * 2 * k) / 8, 0.72, '#ffae3b', 7.5);
                  }
                }
              } else {
                for (let k = -2; k <= 2; k++) {
                  spawnEnemyShot(ang + k * 0.2, 0.82, '#ff3366', 8.5);
                }
                if (Math.random() < 0.55) {
                  const rot = (this.simTime * 0.7) % Math.PI;
                  for (let k = 0; k < 12; k++) {
                    spawnEnemyShot(rot + (Math.PI * 2 * k) / 12, 0.68, '#ff7733', 7);
                  }
                }
              }
              if (dist <= 62 && targetKind === 'player') {
                this.applyDamageToPlayer(Math.round(en.damage * 1.15), en);
                this.camera.shake = Math.max(this.camera.shake, 0.75);
              }
            } else if (en.kind === 'demon_general') {
              spawnEnemyShot(ang - 0.16, 0.88);
              spawnEnemyShot(ang + 0.16, 0.88);
              if (dist <= 52 && targetKind === 'player') {
                this.applyDamageToPlayer(en.damage, en);
              }
            } else {
              spawnEnemyShot(ang);
              if (en.isElite && (en.kind === 'bone_archer' || en.kind === 'frost_wyvern' || en.kind === 'kobold_scout')) {
                spawnEnemyShot(ang + 0.14);
              }
              if (en.kind === 'ember_phoenix' && (en.hp < en.maxHp * 0.55 || en.isElite)) {
                spawnEnemyShot(ang - 0.22);
                spawnEnemyShot(ang + 0.22);
              }
            }
            if (en.kind === 'necromancer' && this.enemies.length < 32 && Math.random() < 0.45) {
              const summonLv = Math.max(1, en.level - 1);
              const summonScale = 1 + (summonLv - 1) * 0.16;
              const sumPt = {
                x: en.x + (Math.random() - 0.5) * 40,
                y: en.y + (Math.random() - 0.5) * 40,
              };
              this.ensureNotStuck(sumPt, 9);
              this.enemies.push({
                id: `en_${Math.random()}`,
                kind: 'corpse',
                name: 'Risen Corpse',
                level: summonLv,
                x: sumPt.x,
                y: sumPt.y,
                vx: 0, vy: 0, facing: 1,
                hp: Math.round(36 * summonScale),
                maxHp: Math.round(36 * summonScale),
                speed: 62,
                damage: Math.round(11 * summonScale),
                range: 34,
                attackCooldown: 1,
                windupTimer: 0,
                staggerTimer: 0,
                hitFlash: 0,
                aiState: 'hunt',
                raidTargetTx: en.raidTargetTx,
                raidTargetTy: en.raidTargetTy,
                raidTownName: en.raidTownName,
                aggroedByPlayer: en.aggroedByPlayer,
              });
              this.spawnParticles(sumPt.x, sumPt.y, '#7ce86b', 10, 80);
            }
          } else {
            // Lunge forward burst on strike for predatory/mounted beasts
            if (en.kind === 'blight_hound' || en.kind === 'fog_stalker' || en.kind === 'plague_rider') {
              const lungeSpeed = en.kind === 'plague_rider' ? 230 : 195;
              en.lungeVx = (dx / dist) * lungeSpeed;
              en.lungeVy = (dy / dist) * lungeSpeed;
              en.lungeTimer = 0.16;
            }
            if (en.kind === 'wraith') {
              if (dist <= en.range + 18) {
                if (targetKind === 'player') {
                  this.applyDamageToPlayer(en.damage, en);
                  this.player.warmth = Math.max(0, this.player.warmth - 8);
                  this.spawnParticles(this.player.x, this.player.y, '#63a6c9', 8, 60);
                } else if (targetKind === 'colonist' && targetCol) {
                  targetCol.hp -= en.damage;
                  targetCol.hitFlash = 0.15;
                  if (targetCol.hp <= 0) {
                    this.colonists = this.colonists.filter((c) => c.id !== targetCol!.id);
                    this.callbacks.onChronicle('Fallen Ally', `${targetCol.name} has fallen to a wraith!`, 'omen');
                  }
                } else if (targetKind === 'npc' && targetNpc) {
                  this.damageNpcFromEnemy(targetNpc, en.damage);
                } else if (targetKind === 'escort' && targetEscort) {
                  this.damageEscortFromEnemy(targetEscort, en.damage);
                }
              }
            } else if (en.kind === 'plague_rider') {
              if (dist <= en.range + 22) {
                if (targetKind === 'player') {
                  this.applyDamageToPlayer(en.damage * 1.4, en);
                  this.camera.shake = Math.max(this.camera.shake, 0.7);
                } else if (targetKind === 'colonist' && targetCol) {
                  targetCol.hp -= en.damage * 1.4;
                  targetCol.hitFlash = 0.15;
                  if (targetCol.hp <= 0) {
                    this.colonists = this.colonists.filter((c) => c.id !== targetCol!.id);
                    this.callbacks.onChronicle('Fallen Ally', `${targetCol.name} was trampled by a Plague Rider!`, 'omen');
                  }
                } else if (targetKind === 'npc' && targetNpc) {
                  this.damageNpcFromEnemy(targetNpc, Math.round(en.damage * 1.3));
                } else if (targetKind === 'escort' && targetEscort) {
                  this.damageEscortFromEnemy(targetEscort, Math.round(en.damage * 1.3));
                }
              }
              this.spawnParticles(en.x, en.y, '#5e8b3a', 8, 50);
            } else if (dist <= en.range + 18) {
              if (targetKind === 'player') {
                this.applyDamageToPlayer(en.damage, en);
              } else if (targetKind === 'colonist' && targetCol) {
                targetCol.hp -= en.damage;
                targetCol.hitFlash = 0.15;
                if (targetCol.hp <= 0) {
                  this.colonists = this.colonists.filter((c) => c.id !== targetCol!.id);
                  this.callbacks.onChronicle('Fallen Ally', `${targetCol.name} has fallen defending the stronghold!`, 'omen');
                }
              } else if (targetKind === 'npc' && targetNpc) {
                this.damageNpcFromEnemy(targetNpc, en.damage);
              } else if (targetKind === 'escort' && targetEscort) {
                this.damageEscortFromEnemy(targetEscort, en.damage);
              }
            }
            if (en.kind === 'dire_bat') {
              en.evadeTimer = 0.75;
              en.flankSign = en.flankSign === 1 ? -1 : 1;
            }
          }
        }
        continue;
      }

      // Tactical movement & positioning
      const enTile = this.getTile(Math.floor(en.x / TILE_SIZE), Math.floor(en.y / TILE_SIZE));
      const tileSlow = enTile === 'trench' || enTile === 'irrigated_trench' ? 0.55 : enTile === 'cobble_path' ? 1.08 : 1;
      const speedMult = en.aiState === 'patrol' ? 0.4 : en.aiState === 'flee' ? 1.32 : 1;

      const isRangedKiter = en.kind === 'bone_archer' || en.kind === 'necromancer';
      const kiteDist = en.kind === 'necromancer' ? (en.hp < en.maxHp * 0.35 ? 165 : 120) : 95;
      const shouldKiteAway = isRangedKiter && targetKind !== 'patrol' && en.aiState === 'hunt' && dist < kiteDist;
      const shouldBatEvade = en.kind === 'dire_bat' && (en.evadeTimer ?? 0) > 0 && targetKind !== 'patrol';

      if (shouldBatEvade) {
        // Swoop back and laterally after biting
        const awayX = -(dx / dist);
        const awayY = -(dy / dist);
        const perpX = -awayY * (en.flankSign ?? 1);
        const perpY = awayX * (en.flankSign ?? 1);
        en.x += (awayX * 0.75 + perpX * 0.65) * en.speed * 0.85 * dt;
        en.y += (awayY * 0.75 + perpY * 0.65) * en.speed * 0.85 * dt;
      } else if (shouldKiteAway) {
        const awayX = -(dx / dist);
        const awayY = -(dy / dist);
        const strafeX = -awayY * (en.flankSign ?? 1) * 0.45;
        const strafeY = awayX * (en.flankSign ?? 1) * 0.45;
        const kx = (awayX + strafeX) * en.speed * tileSlow * 0.88 * dt;
        const ky = (awayY + strafeY) * en.speed * tileSlow * 0.88 * dt;
        this.tryMoveEntity(en, kx, ky, 9, undefined, true);
        if (en.attackCooldown <= 0 && hasLineOfSight(en.x, en.y, targetX, targetY, getZoneTile)) {
          en.windupTimer = 0.32;
          en.attackCooldown = en.kind === 'necromancer' ? 2.2 : 1.35;
        }
      } else if (dist > en.range) {
        let dirX = dx / dist;
        let dirY = dy / dist;

        // Flanking curve for fast ambush beasts during close-in hunt
        if ((en.kind === 'fog_stalker' || en.kind === 'blight_hound') && en.aiState === 'hunt' && dist > en.range + 16 && dist < 170) {
          const sign = en.flankSign ?? 1;
          const px = -dirY * sign * 0.42;
          const py = dirX * sign * 0.42;
          const len = Math.hypot(dirX + px, dirY + py) || 1;
          dirX = (dirX + px) / len;
          dirY = (dirY + py) / len;
        }

        const stepX = dirX * en.speed * tileSlow * speedMult * dt;
        const stepY = dirY * en.speed * tileSlow * speedMult * dt;

        if (isPhasing || isFlying) {
          en.x += stepX;
          en.y += stepY;
        } else {
          const prevX = en.x;
          const prevY = en.y;
          this.tryMoveEntity(en, stepX, stepY, 9, undefined, true);

          if (Math.hypot(en.x - prevX, en.y - prevY) < 0.15 && en.attackCooldown <= 0 && en.aiState === 'hunt') {
            const checkTx = Math.floor((en.x + (dx / dist) * 20) / TILE_SIZE);
            const checkTy = Math.floor((en.y + (dy / dist) * 20) / TILE_SIZE);
            const bt = this.getTile(checkTx, checkTy);
            if (
              bt === 'wood_wall' ||
              bt === 'wood_palisade' ||
              bt === 'stone_wall' ||
              bt === 'brick_wall' ||
              bt === 'wood_fence' ||
              bt === 'gate_closed' ||
              bt === 'town_gate' ||
              bt === 'pen_gate' ||
              bt === 'watchtower' ||
              bt === 'door' ||
              bt === 'torch_post' ||
              bt === 'campfire' ||
              bt === 'bakery_oven' ||
              bt === 'smelter' ||
              bt === 'forge' ||
              bt === 'mill' ||
              bt === 'carpenter_bench' ||
              bt === 'mason_bench' ||
              bt === 'loom_bench' ||
              bt === 'brewing_vat' ||
              bt === 'apiary' ||
              bt === 'oak_stool' ||
              bt === 'cupboard' ||
              bt === 'iron_lantern' ||
              bt === 'tanning_vat' ||
              bt === 'butcher_block' ||
              bt === 'smoke_rack' ||
              bt === 'drying_rack' ||
              bt === 'salting_barrel' ||
              bt === 'apothecary_bench' ||
              bt === 'chest'
            ) {
              en.aiState = 'bash';
              en.attackCooldown = en.kind === 'crypt_knight' || en.kind === 'plague_rider' ? 0.9 : 1.25;
              const hpObj = this.tileHp.get(`${checkTx},${checkTy}`);
              if (hpObj) {
                const wallDmg = en.kind === 'crypt_knight' || en.kind === 'plague_rider' ? en.damage * 1.5 : en.damage;
                hpObj.hp -= wallDmg;
                this.spawnParticles(checkTx * TILE_SIZE + 16, checkTy * TILE_SIZE + 16, '#9c6137', 5, 60);
                sfx.chopOrMine(bt === 'stone_wall' || bt === 'brick_wall' || bt === 'town_gate');
                if (hpObj.hp <= 0) {
                  const nearTown = this.getTownForPoint(checkTx, checkTy, 24);
                  if (nearTown && !this.breachedStructures.some((b) => b.tx === checkTx && b.ty === checkTy)) {
                    this.breachedStructures.push({
                      tx: checkTx,
                      ty: checkTy,
                      tile: bt,
                      maxHp: hpObj.maxHp,
                      townName: nearTown.name,
                    });
                  }
                  this.setTileAndSync(checkTx, checkTy, this.getBaseTile(checkTx, checkTy));
                  this.spawnFloatingText(checkTx * TILE_SIZE + 16, checkTy * TILE_SIZE, 'Breached!', '#e05545');
                } else {
                  this.syncTileHpState(checkTx, checkTy, bt, hpObj.hp, hpObj.maxHp);
                }
              }
            }
          }
        }
      } else if (en.attackCooldown <= 0 && targetKind !== 'patrol' && en.aiState !== 'flee') {
        const canShootRanged = !isRangedKiter || hasLineOfSight(en.x, en.y, targetX, targetY, getZoneTile);
        if (canShootRanged) {
          en.windupTimer = en.kind === 'fog_stalker' || en.kind === 'dire_bat' ? 0.22 : en.kind === 'plague_rider' ? 0.35 : 0.4;
          en.attackCooldown = en.kind === 'necromancer' ? 2.4 : en.kind === 'plague_rider' ? 1.6 : 1.35;
        } else {
          // Strafe sideways to clear LoS around corners for ranged foes
          const sx = (-dy / dist) * (en.flankSign ?? 1) * en.speed * 0.7 * dt;
          const sy = (dx / dist) * (en.flankSign ?? 1) * en.speed * 0.7 * dt;
          this.tryMoveEntity(en, sx, sy, 9, undefined, true);
        }
      }

      // Despawn enemies that wandered too far from player
      const despawnLimit = en.raidTargetTx !== undefined ? 2400 : 1600;
      if (distPlayer > despawnLimit) {
        this.enemies.splice(i, 1);
      }
    }
  }

  private spawnWaveEnemy(isNight: boolean, isBloodMoon = false) {
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let foundSpot = false;
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = isBloodMoon ? 360 + Math.random() * 140 : 460 + Math.random() * 140;
      const cx = this.player.x + Math.cos(angle) * dist;
      const cy = this.player.y + Math.sin(angle) * dist;
      const ctx = Math.floor(cx / TILE_SIZE);
      const cty = Math.floor(cy / TILE_SIZE);
      const t = this.getTile(ctx, cty);
      const biomeCheck = this.getBiome(ctx, cty);
      const insideWalledTown = this.worldStore.isTileInsideAnyTown(ctx, cty, 2);
      const insidePlayerClaim = Boolean(this.isTileClaimedByPlayer(ctx, cty));
      const nearHearth = Math.hypot(ctx - HEARTH_TX, cty - HEARTH_TY) < 22;
      const onRoad = t === 'cobble_path' || t === 'dirt_path' || t === 'snow_path' || t === 'wood_bridge' || t === 'dock_plank';
      const wildDangerBiome = biomeCheck === 'blighted_ruins' || biomeCheck === 'shattered_crags' || biomeCheck === 'mire_marsh';
      if (
        !insideWalledTown &&
        !insidePlayerClaim &&
        (isBloodMoon || (!nearHearth && !onRoad && wildDangerBiome)) &&
        !isTileSolid(t) &&
        t !== 'town_gate' &&
        t !== 'pen_gate' &&
        t !== 'wood_floor' &&
        t !== 'stone_floor' &&
        !this.collidesAt(cx, cy, 11, undefined, true)
      ) {
        x = cx;
        y = cy;
        tx = ctx;
        ty = cty;
        foundSpot = true;
        break;
      }
    }
    if (!foundSpot) return;

    const biome = this.getBiome(tx, ty);
    const biomeTier = this.getBiomeDangerTier(biome);
    const distChunks = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY) / 16;
    const enemyLevel = Math.max(
      1,
      Math.round(this.character.stats.level * 0.8 + (this.worldSave.day - 1) * 0.4 + distChunks * 0.3 + biomeTier * 0.75)
    );
    const scale = 1 + (enemyLevel - 1) * 0.19;

    const r = Math.random();
    const mythRoll = Math.random();
    let kind: EnemyKind = 'corpse';
    // Province-signature mythical encounters (~18-26% chance away from starter threshold)
    if (this.activeRegionId === 'ashen_marches' && (this.worldSave.day >= 2 || enemyLevel >= 4) && mythRoll < 0.14) {
      kind = 'ember_phoenix';
    } else if (this.activeRegionId === 'frostfang_reach' && mythRoll < 0.22) {
      kind = mythRoll < 0.16 ? 'frost_wyvern' : 'mana_slime';
    } else if (this.activeRegionId === 'thornmire_fen' && mythRoll < 0.24) {
      kind = mythRoll < 0.14 ? 'mire_basilisk' : 'forest_dryad';
    } else if (this.activeRegionId === 'suncrest_highlands' && mythRoll < 0.24) {
      kind = mythRoll < 0.16 ? 'sun_griffin' : 'mana_slime';
    } else if (this.activeRegionId === 'heartlands' && mythRoll < 0.20) {
      kind = biome === 'gloomwood' ? 'forest_dryad' : biome === 'mire_marsh' ? 'mire_basilisk' : 'mana_slime';
    } else if (biome === 'blighted_ruins' && r > 0.66) {
      kind = r > 0.94 ? 'ember_phoenix' : r > 0.89 ? 'mimic_chest' : r > 0.84 ? 'bone_golem' : r > 0.78 ? 'necromancer' : r > 0.72 ? 'wraith' : 'crypt_knight';
    } else if (biome === 'shattered_crags' && r > 0.58) {
      kind = r > 0.91 ? 'frost_wyvern' : r > 0.82 ? 'orc_brute' : r > 0.73 ? 'kobold_scout' : r > 0.66 ? 'crypt_knight' : 'dire_bat';
    } else if (biome === 'mire_marsh' && r > 0.58) {
      kind = r > 0.89 ? 'mire_basilisk' : r > 0.80 ? 'mana_slime' : r > 0.70 ? 'goblin_raider' : r > 0.63 ? 'ash_spider' : 'fog_stalker';
    } else if (!isNight && r > 0.68) {
      kind = biome === 'gloomwood' ? (r > 0.90 ? 'forest_dryad' : r > 0.79 ? 'goblin_raider' : 'ash_spider') : r > 0.90 ? 'mana_slime' : r > 0.78 ? 'goblin_raider' : 'bandit_raider';
    } else if (isNight && (this.worldSave.day >= 4 || enemyLevel >= 5) && r > 0.92) {
      kind = isBloodMoon && r > 0.96 ? 'ember_phoenix' : 'bone_golem';
    } else if (isNight && (this.worldSave.day >= 2 || enemyLevel >= 4) && r > 0.86) {
      kind = 'necromancer';
    } else if (isNight && this.worldSave.day >= 3 && r > 0.82 && r <= 0.86) {
      kind = 'plague_rider';
    } else if (isNight && enemyLevel >= 3 && r > 0.76 && r <= 0.82) {
      kind = 'wraith';
    } else if ((isNight || this.worldSave.weather === 'fog') && enemyLevel >= 2 && r > 0.70 && r <= 0.76) {
      kind = 'orc_brute';
    } else if ((isNight || biomeTier >= 2) && enemyLevel >= 2 && r > 0.60 && r <= 0.70) {
      kind = r > 0.65 ? 'crypt_knight' : 'kobold_scout';
    } else if (isNight && r > 0.48 && r <= 0.60) {
      kind = r > 0.54 ? 'bone_archer' : 'goblin_raider';
    } else if (r > 0.40 && r <= 0.48) {
      kind = 'bandit_raider';
    } else if (r > 0.30 && r <= 0.40) {
      kind = 'goblin_raider';
    } else if (r > 0.22 && r <= 0.30) {
      kind = 'blight_hound';
    } else if (r > 0.14 || this.worldSave.weather === 'fog') {
      kind = 'fog_stalker';
    }

    const isElite =
      (isBloodMoon || enemyLevel >= 4 || biomeTier >= 2) &&
      Math.random() < (isBloodMoon ? 0.25 : 0.12 + biomeTier * 0.03);

    const statsByKind: Record<EnemyKind, { name: string; hp: number; speed: number; dmg: number; range: number }> = {
      corpse: { name: 'Shambling Corpse', hp: 46, speed: 60, dmg: 12, range: 34 },
      bone_archer: { name: 'Bone Archer', hp: 36, speed: 66, dmg: 14, range: 210 },
      fog_stalker: { name: 'Fog Stalker', hp: 52, speed: 96, dmg: 16, range: 36 },
      blight_hound: { name: 'Blight Hound', hp: 40, speed: 112, dmg: 13, range: 34 },
      crypt_knight: { name: 'Crypt Knight', hp: 82, speed: 54, dmg: 20, range: 38 },
      necromancer: { name: 'Necromancer', hp: 98, speed: 52, dmg: 19, range: 230 },
      wraith: { name: 'Barrow Wraith', hp: 64, speed: 78, dmg: 17, range: 32 },
      dire_bat: { name: 'Dire Bat', hp: 38, speed: 124, dmg: 12, range: 30 },
      plague_rider: { name: 'Plague Rider', hp: 140, speed: 104, dmg: 24, range: 42 },
      bandit_raider: { name: 'Highway Bandit', hp: 62, speed: 86, dmg: 17, range: 36 },
      ash_spider: { name: 'Crypt Weaver', hp: 48, speed: 108, dmg: 15, range: 34 },
      bone_golem: { name: 'Ossuary Colossus', hp: 175, speed: 46, dmg: 28, range: 44 },
      mana_slime: { name: 'Azure Mana Slime', hp: 54, speed: 74, dmg: 14, range: 34 },
      forest_dryad: { name: 'Sylvan Dryad', hp: 76, speed: 84, dmg: 18, range: 195 },
      frost_wyvern: { name: 'Frostfang Wyvern', hp: 118, speed: 102, dmg: 22, range: 185 },
      mire_basilisk: { name: 'Fen Basilisk', hp: 106, speed: 82, dmg: 21, range: 170 },
      sun_griffin: { name: 'Suncrest Griffin', hp: 112, speed: 114, dmg: 23, range: 40 },
      ember_phoenix: { name: 'Ashen Phoenix', hp: 192, speed: 98, dmg: 30, range: 220 },
      goblin_raider: { name: 'Goblin Raider', hp: 44, speed: 98, dmg: 13, range: 34 },
      orc_brute: { name: 'Orc Brute', hp: 112, speed: 68, dmg: 23, range: 40 },
      kobold_scout: { name: 'Kobold Scout', hp: 50, speed: 102, dmg: 15, range: 175 },
      mimic_chest: { name: 'Treasure Mimic', hp: 118, speed: 80, dmg: 24, range: 38 },
      demon_general: { name: 'Abyssal Lieutenant', hp: 310, speed: 84, dmg: 32, range: 225 },
      demon_king: { name: 'Demon King Malgorth', hp: 1450, speed: 88, dmg: 44, range: 260 },
    };
    const st = statsByKind[kind];
    const hpMult = isElite ? 1.38 : 1;
    const dmgMult = isElite ? 1.18 : 1;
    this.enemies.push({
      id: `en_${Date.now()}_${Math.random()}`,
      kind,
      name: isElite ? `Dread ${st.name}` : st.name,
      level: enemyLevel,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: Math.round(st.hp * scale * hpMult),
      maxHp: Math.round(st.hp * scale * hpMult),
      speed: st.speed + Math.min(18, (enemyLevel - 1) * 1.4) + (isElite ? 8 : 0),
      damage: Math.round(st.dmg * scale * dmgMult),
      range: st.range,
      attackCooldown: 0.8,
      windupTimer: 0,
      staggerTimer: 0,
      hitFlash: 0,
      isBoss:
        kind === 'necromancer' ||
        kind === 'bone_golem' ||
        kind === 'plague_rider' ||
        kind === 'ember_phoenix' ||
        (kind as EnemyKind) === 'demon_general' ||
        (kind as EnemyKind) === 'demon_king',
      isElite,
      flankSign: Math.random() < 0.5 ? 1 : -1,
    });
  }

  public forageWildLand(): boolean {
    if (this.paused || this.isDead) return false;
    const raceDef = RACES[this.character.race] ?? RACES.human;
    if (!raceDef.canForageLand) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Only wild or monster forms can forage bare land', '#d6c29d', 0.9);
      return false;
    }
    if (this.forageCooldown > 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, `Forage ready in ${Math.ceil(this.forageCooldown)}s`, '#f7d66d', 0.85);
      return false;
    }
    if (this.currentZone.kind !== 'overworld') {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Step outdoors to forage off the land!', '#f29d38', 0.9);
      return false;
    }
    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);
    const tile = this.getTile(tx, ty);
    const isWildTile =
      tile === 'grass' ||
      tile === 'forest_floor' ||
      tile === 'wildflower_turf' ||
      tile === 'marsh' ||
      tile === 'peat_bog' ||
      tile === 'frost_marsh' ||
      tile === 'snow_ground' ||
      tile === 'amber_turf' ||
      tile === 'moss_stone' ||
      tile === 'ash_sand';
    if (!isWildTile) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Move onto wild grass, forest, or marsh to forage!', '#f29d38', 0.9);
      return false;
    }

    this.forageCooldown = 6;
    const isCarnivore = this.character.race === 'wolf' || this.character.race === 'bear';
    const roll = Math.random();
    let itemId = 'berries';
    let count = 2;
    if (isCarnivore && roll < 0.42) {
      itemId = 'raw_meat';
      count = 1;
    } else if (tile === 'marsh' || tile === 'peat_bog' || roll < 0.25) {
      itemId = 'glowcap_mushroom';
      count = 2;
    } else if (roll < 0.58) {
      itemId = 'berries';
      count = 3;
    } else {
      itemId = 'sunleaf_herb';
      count = 2;
    }

    const eff = this.getEffectiveStats();
    this.player.hunger = Math.min(100, this.player.hunger + 14);
    this.player.stamina = Math.min(this.character.stats.maxStamina, this.player.stamina + 22);
    this.player.hp = Math.min(eff.maxHp, this.player.hp + 8);
    if (canFitItemInPack(this.character, itemId)) {
      this.addItem(itemId, count);
    } else {
      this.spawnDrop(this.player.x, this.player.y, itemId, count);
    }
    sfx.chopOrMine(false);
    this.spawnParticles(this.player.x, this.player.y, '#7be0a5', 10, 65);
    const label = ITEM_CATALOG[itemId]?.name ?? itemId;
    this.spawnFloatingText(this.player.x, this.player.y - 24, `Foraged +${count} ${label} (+14 Food)`, '#7be0a5', 1.05);
    this.emitHud();
    return true;
  }

  public triggerWorldEvent(forcedKind?: WorldEventKind): ActiveWorldEvent | null {
    if (this.currentZone.kind !== 'overworld') {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'Head outdoors for Frontier Events!', '#f29d38', 0.95);
      return null;
    }
    if (this.worldSave.activeWorldEvent && forcedKind !== 'demon_king_awakening') {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'An event is already active!', '#f7d66d', 0.95);
      return this.worldSave.activeWorldEvent;
    }
    const recent = (this.worldSave.completedEvents ?? []).map((e) => e.kind);
    const kind = forcedKind ?? pickRandomWorldEventKind(this.worldSave.day, recent, Math.random, false);
    const bp = WORLD_EVENT_BLUEPRINTS[kind];
    if (!bp) return null;

    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    let cx = ptx + 9;
    let cy = pty;
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = (attempt / 24) * Math.PI * 2 + Math.random() * 0.4;
      const dist = bp.isCombat ? (kind === 'demon_king_awakening' ? 10 : 9 + Math.random() * 4) : 2;
      const tx = Math.round(ptx + Math.cos(ang) * dist);
      const ty = Math.round(pty + Math.sin(ang) * dist);
      if (!isInsideRegionBounds(tx, ty, this.activeRegionId, 4)) continue;
      const t = this.getTile(tx, ty);
      if (t !== 'water' && !isTileSolid(t)) {
        cx = tx;
        cy = ty;
        break;
      }
    }

    const originKind = getOriginKind(this.character.race);
    const perspective = getWorldEventPerspective(kind, originKind);
    const ev = createWorldEventInstance({
      kind,
      regionId: this.activeRegionId,
      centerTx: cx,
      centerTy: cy,
      day: this.worldSave.day,
      playerLevel: this.character.stats.level,
      originKind,
    });
    this.worldSave.activeWorldEvent = ev;
    this.worldEventTimer = 185 + Math.random() * 60;

    if (bp.isCombat) {
      const enemyLevel = Math.max(
        kind === 'demon_king_awakening' ? 8 : 1,
        Math.round(this.character.stats.level + (kind === 'demon_king_awakening' ? (this.worldSave.demonKingDefeatedCount ?? 0) * 3 : 0))
      );
      const scale = 1 + Math.max(0, enemyLevel - 1) * 0.18;
      const baseTable: Record<EnemyKind, { name: string; hp: number; speed: number; dmg: number; range: number }> = {
        corpse: { name: 'Shambling Corpse', hp: 46, speed: 64, dmg: 12, range: 34 },
        bone_archer: { name: 'Bone Archer', hp: 38, speed: 68, dmg: 14, range: 210 },
        fog_stalker: { name: 'Fog Stalker', hp: 52, speed: 96, dmg: 16, range: 36 },
        blight_hound: { name: 'Blight Hound', hp: 40, speed: 112, dmg: 13, range: 34 },
        crypt_knight: { name: 'Crypt Knight', hp: 82, speed: 58, dmg: 20, range: 38 },
        necromancer: { name: 'Necromancer', hp: 98, speed: 56, dmg: 19, range: 230 },
        wraith: { name: 'Barrow Wraith', hp: 64, speed: 78, dmg: 17, range: 32 },
        dire_bat: { name: 'Dire Bat', hp: 38, speed: 124, dmg: 12, range: 30 },
        plague_rider: { name: 'Plague Rider', hp: 140, speed: 104, dmg: 24, range: 42 },
        bandit_raider: { name: 'Highway Bandit', hp: 62, speed: 86, dmg: 17, range: 36 },
        ash_spider: { name: 'Crypt Weaver', hp: 48, speed: 108, dmg: 15, range: 34 },
        bone_golem: { name: 'Ossuary Colossus', hp: 175, speed: 46, dmg: 28, range: 44 },
        mana_slime: { name: 'Azure Mana Slime', hp: 54, speed: 74, dmg: 14, range: 34 },
        forest_dryad: { name: 'Sylvan Dryad', hp: 76, speed: 84, dmg: 18, range: 195 },
        frost_wyvern: { name: 'Frostfang Wyvern', hp: 118, speed: 102, dmg: 22, range: 185 },
        mire_basilisk: { name: 'Fen Basilisk', hp: 106, speed: 82, dmg: 21, range: 170 },
        sun_griffin: { name: 'Suncrest Griffin', hp: 112, speed: 114, dmg: 23, range: 40 },
        ember_phoenix: { name: 'Ashen Phoenix', hp: 192, speed: 98, dmg: 30, range: 220 },
        goblin_raider: { name: 'Goblin Raider', hp: 44, speed: 98, dmg: 13, range: 34 },
        orc_brute: { name: 'Orc Brute', hp: 112, speed: 68, dmg: 23, range: 40 },
        kobold_scout: { name: 'Kobold Scout', hp: 50, speed: 102, dmg: 15, range: 175 },
        mimic_chest: { name: 'Treasure Mimic', hp: 118, speed: 80, dmg: 24, range: 38 },
        demon_general: { name: 'Abyssal Lieutenant', hp: 310, speed: 84, dmg: 32, range: 225 },
        demon_king: { name: 'Demon King Malgorth', hp: 1450, speed: 88, dmg: 44, range: 260 },
      };
      const spawnGroups: Array<{ kind: EnemyKind; count: number; elite?: boolean; boss?: boolean; customName?: string }> =
        perspective.spawnOverride ?? bp.spawns;
      let spawnIdx = 0;
      for (const group of spawnGroups) {
        const st = baseTable[group.kind];
        for (let c = 0; c < group.count; c++) {
          const ang = spawnIdx * 1.4;
          const rad = group.kind === 'demon_king' ? 0 : 1.8 * TILE_SIZE;
          const pt = {
            x: cx * TILE_SIZE + 16 + Math.cos(ang) * rad,
            y: cy * TILE_SIZE + 16 + Math.sin(ang) * rad,
          };
          this.ensureNotStuck(pt, 9);
          const isDk = group.kind === 'demon_king';
          const cycleBonus = isDk ? 1 + (this.worldSave.demonKingDefeatedCount ?? 0) * 0.45 : 1;
          const hp = Math.round(st.hp * scale * (group.elite ? 1.32 : 1) * cycleBonus);
          const dmg = Math.round(st.dmg * scale * (group.elite ? 1.15 : 1) * (isDk ? 1 + (this.worldSave.demonKingDefeatedCount ?? 0) * 0.25 : 1));
          this.enemies.push({
            id: `evmob_${ev.id}_${spawnIdx++}`,
            kind: group.kind,
            name: isDk
              ? (this.worldSave.demonKingDefeatedCount ?? 0) > 0
                ? `Ascended Malgorth (Cycle ${(this.worldSave.demonKingDefeatedCount ?? 0) + 1})`
                : 'Demon King Malgorth'
              : group.customName
                ? group.customName
                : group.elite
                  ? `Dread ${st.name}`
                  : st.name,
            bossTitle: isDk ? 'Sovereign of the Ashen Eclipse' : group.kind === 'demon_general' ? 'Vanguard of Malgorth' : undefined,
            bossPhase: isDk ? 1 : undefined,
            eventId: ev.id,
            level: enemyLevel,
            x: pt.x,
            y: pt.y,
            vx: 0, vy: 0, facing: 1,
            hp,
            maxHp: hp,
            speed: st.speed + (group.elite ? 6 : 0),
            damage: dmg,
            range: st.range,
            attackCooldown: 0.9,
            windupTimer: 0,
            staggerTimer: 0,
            hitFlash: 0,
            isBoss: Boolean(group.boss || isDk || group.kind === 'demon_general'),
            isElite: Boolean(group.elite),
            aiState: 'hunt',
            aggroedByPlayer: true,
            lastKnownX: this.player.x,
            lastKnownY: this.player.y,
            alertTimer: 12,
            flankSign: spawnIdx % 2 === 0 ? 1 : -1,
          });
          this.spawnParticles(pt.x, pt.y, isDk ? '#ff3b2f' : '#c978ff', isDk ? 28 : 12, 120);
        }
      }
      const dir = formatCompassDirection(cx - ptx, cy - pty);
      const distM = Math.round(Math.hypot(cx - ptx, cy - pty));
      this.camera.shake = Math.max(this.camera.shake, kind === 'demon_king_awakening' ? 1.2 : 0.45);
      this.spawnFloatingText(this.player.x, this.player.y - 34, `${perspective.title} (${dir} ${distM}m)!`, kind === 'demon_king_awakening' ? '#ff6b52' : '#f7d66d', 1.3);
      this.callbacks.onChronicle(perspective.subtitle, `${perspective.title} triggered ${distM}m ${dir}! ${perspective.description}`, 'omen');
    } else {
      // Blessing / Festival event: grant immediate drops, vitality boost, and resolve!
      const eff = this.getEffectiveStats();
      this.player.stamina = this.character.stats.maxStamina;
      this.player.mana = this.isAnimalPlayer() ? 0 : this.character.stats.maxMana;
      this.player.warmth = Math.min(100, this.player.warmth + 25);
      this.player.hp = Math.min(eff.maxHp, this.player.hp + Math.round(eff.maxHp * 0.25));
      for (const drop of bp.dropItems ?? []) {
        this.spawnDrop(this.player.x + (Math.random() - 0.5) * 44, this.player.y + (Math.random() - 0.5) * 44, drop.id, drop.count);
      }
      this.spawnParticles(this.player.x, this.player.y, '#ffe082', 26, 150);
      sfx.levelUp();
      this.callbacks.onChronicle(perspective.subtitle, `${perspective.title}! ${perspective.description}`, 'god');
      this.completeActiveWorldEvent(true);
    }
    this.emitHud();
    return ev;
  }

  private completeActiveWorldEvent(succeeded: boolean) {
    const ev = this.worldSave.activeWorldEvent;
    if (!ev) return;
    this.worldSave.activeWorldEvent = null;
    if (!this.worldSave.completedEvents) this.worldSave.completedEvents = [];
    this.worldSave.completedEvents.unshift({
      id: ev.id,
      kind: ev.kind,
      title: ev.title,
      day: this.worldSave.day,
      outcome: succeeded ? (ev.isCombat ? 'cleared' : 'blessed') : 'expired',
    });
    if (this.worldSave.completedEvents.length > 12) {
      this.worldSave.completedEvents = this.worldSave.completedEvents.slice(0, 12);
    }
    if (succeeded) {
      this.character.gold += ev.rewardGold;
      if (ev.rewardSoulShards) this.character.soulShards += ev.rewardSoulShards;
      if (ev.rewardRep) {
        this.character.factions[ev.rewardRep.faction] =
          (this.character.factions[ev.rewardRep.faction] ?? 0) + ev.rewardRep.amount;
      }
      const conseq = this.ensureWorldConsequences();
      const evTx = Math.floor(this.player.x / TILE_SIZE);
      const evTy = Math.floor(this.player.y / TILE_SIZE);
      const closestTown = this.getTownForPoint(evTx, evTy, 26);
      if (ev.kind === 'burning_forest' || ev.kind === 'fae_bloom' || ev.kind === 'meteor_blessing') {
        conseq.wildsSaved += 1;
        conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), {
          mercyRuthless: 4,
          mortalWildborn: -3,
        });
      } else if (ev.kind === 'orc_warparty' || ev.kind === 'goblin_ambush') {
        if (isMonsterRace(this.character.race)) {
          conseq.warrensDefended += 1;
          conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), {
            mortalWildborn: -5,
          });
        } else {
          conseq.settlementsProtected += 1;
          conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), {
            orderChaos: 4,
            mortalWildborn: 4,
          });
        }
        if (closestTown) this.recordTownDefenseEvent(closestTown.name);
      } else {
        conseq.settlementsProtected += 1;
        conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), {
          orderChaos: 5,
          mercyRuthless: 3,
        });
        if (closestTown) this.recordTownDefenseEvent(closestTown.name);
      }
      if (this.isAnimalPlayer()) {
        if (ev.kind === 'burning_forest') {
          this.adjustAnimalDualFavor(8, 8, 'Rescued the Burning Forest');
        } else if (ev.kind === 'merchant_distress' || ev.kind === 'goblin_ambush') {
          this.adjustAnimalDualFavor(10, 0, 'Aided Kingdom Travelers');
        } else if (ev.kind === 'fae_bloom' || ev.kind === 'orc_warparty') {
          this.adjustAnimalDualFavor(0, 8, 'Preserved Wild Balance');
        } else {
          this.adjustAnimalDualFavor(5, 5, ev.title);
        }
      }
      if (ev.kind === 'burning_forest') {
        const ok = getOriginKind(this.character.race);
        this.addFirstFlameProgress(ok === 'monster' ? 'instinct' : ok === 'animal' ? 'balance' : 'order', 1);
      } else if (ev.kind === 'crimson_rift' || ev.kind === 'blood_eclipse') {
        this.addFirstFlameProgress(getOriginKind(this.character.race) === 'monster' ? 'instinct' : 'order', 1);
      } else if (ev.kind === 'fae_bloom' || ev.kind === 'meteor_blessing') {
        this.addFirstFlameProgress('balance', 1);
      }
      this.addXp(ev.rewardXp);
      this.advanceQuestProgress('event', ev.kind, 1);
      sfx.levelUp();
      const goldNote = ev.rewardGold > 0 ? `+${formatCurrency(ev.rewardGold)}` : `+${ev.rewardXp} XP`;
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 36,
        `Event Cleared! ${goldNote}`,
        '#7be0a5',
        1.25
      );
      const repSummary = ev.rewardRep
        ? `, and +${ev.rewardRep.amount} ${FACTION_DETAILS[ev.rewardRep.faction]?.shortName ?? ev.rewardRep.faction} Rep`
        : '';
      this.callbacks.onChronicle(
        'Event Resolved',
        `${ev.title} resolved! Earned ${ev.rewardGold > 0 ? `${formatCurrency(ev.rewardGold)}, ` : ''}+${ev.rewardXp} XP${repSummary}${ev.rewardSoulShards ? `, +${ev.rewardSoulShards} Soul Shards` : ''}.`,
        'god'
      );
    } else {
      this.callbacks.onChronicle('Event Passed', `${ev.title} faded from the frontier.`, 'system');
    }
    this.emitHud();
  }

  public summonDemonKingShowdown(): boolean {
    if (this.currentZone.kind !== 'overworld') {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'Step outdoors to sound the Warhorn!', '#f29d38', 1.0);
      return false;
    }
    if (this.enemies.some((e) => e.kind === 'demon_king')) {
      this.spawnFloatingText(this.player.x, this.player.y - 24, 'Demon King Malgorth already stands before you!', '#ff6b52', 1.0);
      return false;
    }
    this.worldSave.activeWorldEvent = null;
    const ev = this.triggerWorldEvent('demon_king_awakening');
    return Boolean(ev);
  }

  public buildQuestHeroContext(townName?: string): QuestHeroContext {
    const conseq = this.ensureWorldConsequences();
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const resolvedTown =
      townName ??
      (this.currentZone.kind === 'overworld' ? this.getTownForPoint(ptx, pty, 16)?.name : undefined);
    const lawRec = resolvedTown ? this.worldSave.settlementLawState?.[resolvedTown] : undefined;
    return {
      playerRace: this.character.race,
      playerGender: this.character.gender ?? 'male',
      playerName: this.character.name,
      factions: { ...this.character.factions },
      allegianceFaction: this.character.allegianceFaction ?? null,
      worldBalance: ensureWorldBalance(conseq),
      bountyCopper: lawRec?.bountyCopper ?? 0,
      townName: resolvedTown,
    };
  }

  public recordTownDefenseKill(townName: string, weight = 1) {
    if (!townName) return;
    const conseq = this.ensureWorldConsequences();
    if (!conseq.defendedTownKills) conseq.defendedTownKills = {};
    conseq.defendedTownKills[townName] = (conseq.defendedTownKills[townName] ?? 0) + Math.max(1, Math.round(weight));
  }

  public recordTownDefenseEvent(townName: string) {
    if (!townName) return;
    const conseq = this.ensureWorldConsequences();
    if (!conseq.defendedTownEvents) conseq.defendedTownEvents = {};
    conseq.defendedTownEvents[townName] = (conseq.defendedTownEvents[townName] ?? 0) + 1;
  }

  public getTownDefenseInfo(townName: string): TownDefenseStatus {
    return getTownDefenseStatus(townName, this.ensureWorldConsequences());
  }

  public getNpcQuestOffer(npc: WorldNPC): NpcQuestOfferResult {
    const rel = this.worldSave.npcRelations?.[npc.id];
    const lawRec = npc.townName ? this.worldSave.settlementLawState?.[npc.townName] : undefined;
    return buildNpcQuestOffer({
      npc,
      character: this.character,
      day: this.worldSave.day,
      relation: rel,
      consequences: this.ensureWorldConsequences(),
      lawRecord: lawRec,
      activeQuests: this.worldSave.quests,
    });
  }

  public acceptNpcQuest(npc: WorldNPC, quest: Quest): { ok: boolean; message: string } {
    const alreadyFromNpc = this.worldSave.quests.find(
      (q) => !q.claimed && q.giverNpcId === npc.id
    );
    if (alreadyFromNpc) {
      return { ok: false, message: `Already holding "${alreadyFromNpc.title}" from ${npc.name}.` };
    }
    const stored: Quest = {
      ...quest,
      giverNpcId: npc.id,
      giverName: npc.name,
      giverTownName: quest.giverTownName ?? npc.townName,
      returnToGiver: true,
    };
    this.worldSave.quests.unshift(stored);
    this.spawnFloatingText(this.player.x, this.player.y - 26, `Quest: ${stored.title}`, '#f0cf7b', 1.05);
    this.callbacks.onChronicle(
      npc.name,
      `Accepted personal quest "${stored.title}"${npc.townName ? ` in ${npc.townName}` : ''}: ${stored.description}`,
      'npc'
    );
    this.emitHud();
    return { ok: true, message: `Accepted "${stored.title}" from ${npc.name}.` };
  }

  public introduceToNpc(
    npc: WorldNPC,
    style: 'polite' | 'humble' | 'bold' | 'guarded'
  ): {
    ok: boolean;
    reply: string;
    mood: string;
    affinityDelta: number;
    balanceTags: string[];
    recognitionBadge: string;
    relationship: NpcRelationship;
  } {
    if (!this.worldSave.npcRelations) this.worldSave.npcRelations = {};
    const rel = getOrInitRelationship(this.worldSave.npcRelations, npc, this.worldSave.day);
    const conseq = this.ensureWorldConsequences();
    const lawRec = npc.townName ? this.worldSave.settlementLawState?.[npc.townName] : undefined;
    const recognition = evaluateNpcRecognition({
      npc,
      character: this.character,
      consequences: conseq,
      lawRecord: lawRec,
      day: this.worldSave.day,
    });

    const npcLang = getNpcSpokenLanguage(npc);
    const curFluency = this.getPlayerLanguageFluency(npcLang);
    if (npc.faction !== 'patron' && curFluency < 25) {
      const barrierLine = `I cannot understand your tongue well enough to share names yet. Study a ${LANGUAGE_META[npcLang].name} phrasebook or reach 25% fluency before we formally introduce ourselves.`;
      const translatedBarrier = translateTextForLanguageFluency(barrierLine, npcLang, curFluency, {
        isPatron: false,
        speakerName: npc.name,
      });
      this.learnLanguage(npcLang, 2, `listening to ${npc.name}`);
      const newFluency = this.getPlayerLanguageFluency(npcLang);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 24,
        `${LANGUAGE_META[npcLang].shortName} ${newFluency}% / 25% to introduce`,
        '#e8b468',
        1.0
      );
      this.emitHud();
      return {
        ok: false,
        reply: `${translatedBarrier.text} [${LANGUAGE_META[npcLang].shortName} ${curFluency}% — Need 25% to introduce yourself]`,
        mood: 'wary',
        affinityDelta: 0,
        balanceTags: [],
        recognitionBadge: recognition.badgeLabel,
        relationship: { ...rel },
      };
    }

    const outcome = resolveNpcIntroduction({
      npc,
      style,
      playerName: this.character.name,
      playerRace: this.character.race,
      playerGender: this.character.gender ?? 'male',
      recognition,
      worldBalance: ensureWorldBalance(conseq),
    });

    rel.introduced = true;
    rel.introStyle = outcome.introStyle;
    rel.recognitionTier = recognition.tier;
    rel.metDay = rel.metDay ?? this.worldSave.day;
    rel.affinity = Math.max(-100, Math.min(100, Math.round(rel.affinity + outcome.affinityDelta)));
    rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);
    rel.moodTag = outcome.mood;

    conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), outcome.balanceShift);
    const balanceTags = formatBalanceShiftTags(outcome.balanceShift);

    if (recognition.recognizedOnSight) {
      const note = `Met ${npc.name}${npc.townName ? ` (${npc.townName})` : ''} — ${recognition.badgeLabel}: ${recognition.reason}.`;
      this.callbacks.onChronicle('Reputation Precedes You', note, recognition.isInfamous ? 'omen' : 'npc');
    }

    this.spawnFloatingText(
      this.player.x,
      this.player.y - 24,
      `Met ${npc.name} (${outcome.affinityDelta >= 0 ? `+${outcome.affinityDelta}` : outcome.affinityDelta})`,
      outcome.affinityDelta >= 0 ? '#86e09c' : '#ef8a7e',
      0.95
    );
    const translatedReply = translateTextForLanguageFluency(outcome.reply, npcLang, curFluency, {
      isPatron: npc.faction === 'patron',
      speakerName: npc.name,
    });
    if (curFluency < 100) {
      this.learnLanguage(npcLang, 2, `meeting ${npc.name}`);
    }
    const finalReply = translatedReply.obscured
      ? `${translatedReply.text} [${LANGUAGE_META[npcLang].shortName} ${curFluency}% — ${translatedReply.comprehensionLabel}]`
      : outcome.reply;

    this.emitHud();
    return {
      ok: true,
      reply: finalReply,
      mood: outcome.mood,
      affinityDelta: outcome.affinityDelta,
      balanceTags,
      recognitionBadge: recognition.badgeLabel,
      relationship: { ...rel },
    };
  }

  public acceptFactionContract(factionId: FactionId, preferredTitle?: string): Quest | null {
    const activeForFaction = this.worldSave.quests.filter(
      (q) => !q.claimed && q.category === 'faction' && q.factionId === factionId
    );
    if (activeForFaction.length >= 2) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Finish an active contract for this faction first!', '#f7d66d', 0.9);
      return null;
    }
    const existingTitles = this.worldSave.quests.filter((q) => !q.claimed).map((q) => q.title);
    if (preferredTitle && existingTitles.includes(preferredTitle)) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'You already hold that contract!', '#f7d66d', 0.9);
      return null;
    }
    const heroCtx = this.buildQuestHeroContext();
    const q = generateFactionQuest(
      factionId,
      this.worldSave.day,
      this.character.stats.level,
      existingTitles,
      this.character.race,
      heroCtx,
      preferredTitle
    );
    this.worldSave.quests.push(q);
    this.spawnFloatingText(this.player.x, this.player.y - 26, `Contract Accepted: ${q.title}`, '#f0cf7b', 1.05);
    this.callbacks.onChronicle(
      FACTION_DETAILS[factionId]?.name ?? factionId,
      `Issued contract: ${q.title} — ${q.description}`,
      'system'
    );
    this.emitHud();
    return q;
  }

  public pledgeFactionAllegiance(factionId: FactionId): { ok: boolean; message: string } {
    if (this.character.allegianceFaction === factionId) {
      return { ok: false, message: 'Already pledged to this faction.' };
    }
    const detail = FACTION_DETAILS[factionId];
    if (!detail) return { ok: false, message: 'Unknown faction.' };
    this.character.allegianceFaction = factionId;
    this.character.factions[factionId] = (this.character.factions[factionId] ?? 0) + 15;
    let rivalNote = '';
    if (detail.rival) {
      this.character.factions[detail.rival] = (this.character.factions[detail.rival] ?? 0) - 8;
      rivalNote = ` (${FACTION_DETAILS[detail.rival]?.shortName ?? detail.rival} -8 Rep)`;
    }
    // Shift World Balance to reflect the oath taken
    const oathShiftMap: Record<FactionId, { orderChaos?: number; mercyRuthless?: number; mortalWildborn?: number }> = {
      guild: { orderChaos: 5, mortalWildborn: 4 },
      hearthwardens: { orderChaos: 6, mercyRuthless: 5, mortalWildborn: 6 },
      dawnblade: { orderChaos: 8, mercyRuthless: 6, mortalWildborn: 6 },
      iron_syndicate: { orderChaos: 4, mortalWildborn: 5 },
      verdant_circle: { mercyRuthless: 5, mortalWildborn: -5 },
      arcane_collegium: { orderChaos: 3 },
      shadow_veil: { orderChaos: -8, mercyRuthless: -5 },
      ashen_order: { orderChaos: -6, mercyRuthless: -6 },
      monster_horde: { orderChaos: -4, mortalWildborn: -10 },
    };
    const conseq = this.ensureWorldConsequences();
    const oShift = oathShiftMap[factionId];
    conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), oShift);
    const balNote = formatBalanceShiftTags(oShift);
    const msg = `Pledged allegiance to ${detail.name}! (+15 Rep)${rivalNote}${balNote.length ? ` [${balNote.join(', ')}]` : ''}. ${detail.oathEffect}`;
    this.callbacks.onChronicle('Allegiance Pledged', msg, 'god');
    this.spawnFloatingText(this.player.x, this.player.y - 26, `Oath: ${detail.shortName}!`, detail.accentColor, 1.15);
    this.emitHud();
    return { ok: true, message: msg };
  }

  public claimQuestById(
    questId: string,
    choiceId?: string,
    turnedInToNpcId?: string
  ): {
    ok: boolean;
    message: string;
    isMain?: boolean;
    epilogueLine?: string;
    impactSummary?: string;
    npcAffinityDelta?: number;
  } {
    const q =
      this.worldSave.quests.find((item) => item.id === questId) ??
      this.worldSave.guildContracts.find((item) => item.id === questId);
    if (!q || !q.completed || q.claimed) {
      return { ok: false, message: 'Quest is not ready to claim.' };
    }

    const chosen =
      q.choices && q.choices.length > 0
        ? q.choices.find((c) => c.id === choiceId) ??
          q.choices.find((c) => c.tone === 'pragmatic') ??
          q.choices[0]
        : undefined;

    const conseq = this.ensureWorldConsequences();
    const oath = getFactionOathBonuses(this.character.allegianceFaction, this.character.factions);
    const goldMult = chosen?.goldMult ?? 1.0;
    const xpMult = chosen?.xpMult ?? 1.0;
    const goldGain = this.isAnimalPlayer()
      ? 0
      : Math.round(q.rewardGold * oath.questRewardMult * goldMult);
    const xpGain = Math.round(q.rewardXp * oath.questRewardMult * xpMult);
    q.claimed = true;
    conseq.questsCompletedTotal += 1;
    this.character.gold += goldGain;
    if (q.rewardSoulShards) {
      this.character.soulShards += q.rewardSoulShards;
    }

    const impactParts: string[] = [];

    // Aggregate base + branching choice faction reputation changes
    const repTally: Partial<Record<FactionId, number>> = {};
    if (q.rewardRep) {
      repTally[q.rewardRep.faction] = (repTally[q.rewardRep.faction] ?? 0) + q.rewardRep.amount;
    }
    if (chosen?.repDeltas) {
      for (const [fidKey, delta] of Object.entries(chosen.repDeltas)) {
        if (!delta) continue;
        const fid = fidKey as FactionId;
        repTally[fid] = (repTally[fid] ?? 0) + delta;
      }
    }
    for (const [fidKey, delta] of Object.entries(repTally)) {
      if (!delta) continue;
      const fid = fidKey as FactionId;
      this.character.factions[fid] = (this.character.factions[fid] ?? 0) + delta;
      const short = FACTION_DETAILS[fid]?.shortName ?? fid;
      impactParts.push(`${delta > 0 ? `+${delta}` : delta} ${short}`);
    }

    // Apply World Balance shift
    if (chosen?.balanceShift) {
      conseq.worldBalance = applyWorldBalanceShift(ensureWorldBalance(conseq), chosen.balanceShift);
      const bTags = formatBalanceShiftTags(chosen.balanceShift);
      impactParts.push(...bTags);
    }

    // Apply permanent World Flag
    if (chosen?.worldFlag) {
      if (!Array.isArray(conseq.worldFlags)) conseq.worldFlags = [];
      if (!conseq.worldFlags.includes(chosen.worldFlag)) {
        conseq.worldFlags.push(chosen.worldFlag);
      }
    }

    // Apply local town bounty relief & treasury boost when tied to a town
    const targetTown = q.giverTownName;
    if (targetTown) {
      // Completing a quest for a settlement counts as genuine service toward that town!
      if (q.giverNpcId && (!chosen || chosen.tone !== 'shadow')) {
        this.recordTownDefenseEvent(targetTown);
      }
      if (chosen?.bountyDelta && chosen.bountyDelta !== 0) {
        const lawRec = this.ensureSettlementLawRecord(targetTown);
        const before = lawRec.bountyCopper;
        lawRec.bountyCopper = Math.max(0, lawRec.bountyCopper + chosen.bountyDelta);
        const diff = lawRec.bountyCopper - before;
        if (diff < 0) {
          if (lawRec.bountyCopper === 0) lawRec.banishedUntilDay = 0;
          impactParts.push(`${diff}c ${targetTown.split(' ')[0]} bounty`);
        } else if (diff > 0) {
          impactParts.push(`+${diff}c bounty`);
        }
      }
      if (chosen?.townTreasuryDelta && chosen.townTreasuryDelta !== 0) {
        const econ = this.worldSave.economyState?.[targetTown];
        if (econ) {
          econ.treasuryGold = Math.max(1000, econ.treasuryGold + chosen.townTreasuryDelta);
          impactParts.push(`+${formatCurrency(chosen.townTreasuryDelta)} town treasury`);
        }
      }
    }

    // Personal NPC impact & remembered deed
    let totalAffinityDelta = 0;
    const giverId = q.giverNpcId ?? turnedInToNpcId;
    if (giverId) {
      const giverNpc = this.npcs.find((n) => n.id === giverId);
      if (!this.worldSave.npcRelations) this.worldSave.npcRelations = {};
      const existingRel = this.worldSave.npcRelations[giverId];
      const rel =
        existingRel ??
        (giverNpc ? getOrInitRelationship(this.worldSave.npcRelations, giverNpc, this.worldSave.day) : undefined);
      if (rel) {
        rel.introduced = true;
        const inPersonBonus = turnedInToNpcId && turnedInToNpcId === giverId ? 4 : 0;
        const baseAff = chosen?.npcAffinityDelta ?? 6;
        totalAffinityDelta = baseAff + inPersonBonus;
        rel.affinity = Math.max(-100, Math.min(100, Math.round(rel.affinity + totalAffinityDelta)));
        rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);
        rel.questsCompletedForNpc = (rel.questsCompletedForNpc ?? 0) + 1;
        rel.lastQuestCompletedDay = this.worldSave.day;
        if (!Array.isArray(rel.rememberedDeeds)) rel.rememberedDeeds = [];
        const deedLine = chosen
          ? `Day ${this.worldSave.day}: ${q.title} — "${chosen.label}"`
          : `Day ${this.worldSave.day}: Completed "${q.title}"`;
        rel.rememberedDeeds = [deedLine, ...rel.rememberedDeeds].slice(0, 6);
        impactParts.push(
          `${totalAffinityDelta >= 0 ? `+${totalAffinityDelta}` : totalAffinityDelta} ${rel.npcName} trust${inPersonBonus ? ' (in-person)' : ''}`
        );
      }
    }

    // Record chosen resolution directly on quest & in global consequence ledger
    const impactSummary = impactParts.join(' · ');
    if (chosen) {
      q.chosenResolutionId = chosen.id;
      q.chosenResolutionLabel = chosen.label;
      q.chosenEpilogue = chosen.epilogueLine;
      q.worldImpactSummary = impactSummary;
      if (!Array.isArray(conseq.choiceHistory)) conseq.choiceHistory = [];
      conseq.choiceHistory.unshift({
        day: this.worldSave.day,
        questTitle: q.title,
        choiceLabel: chosen.label,
        factionId: q.factionId,
        townName: q.giverTownName,
        giverName: q.giverName,
        summary: impactSummary || chosen.summary,
      });
      if (conseq.choiceHistory.length > 24) {
        conseq.choiceHistory = conseq.choiceHistory.slice(0, 24);
      }
      this.callbacks.onChronicle(
        `Decision · ${q.title}`,
        `${chosen.label}: ${chosen.epilogueLine}${impactSummary ? ` (${impactSummary})` : ''}`,
        chosen.tone === 'shadow' ? 'omen' : 'npc'
      );
    }

    if (q.rewardItem && !this.isAnimalPlayer()) {
      if (canFitItemInPack(this.character, q.rewardItem.id)) {
        this.addItem(q.rewardItem.id, q.rewardItem.count);
      } else {
        this.spawnDrop(this.player.x, this.player.y, q.rewardItem.id, q.rewardItem.count);
      }
    }
    this.addXp(xpGain);
    sfx.levelUp();
    this.emitHud();
    return {
      ok: true,
      isMain: q.category === 'main',
      epilogueLine: chosen?.epilogueLine,
      impactSummary,
      npcAffinityDelta: totalAffinityDelta || undefined,
      message: `Resolved ${q.title}${chosen ? ` (${chosen.label})` : ''}: ${goldGain > 0 ? `+${formatCurrency(goldGain)}, ` : ''}+${xpGain} XP${q.rewardSoulShards ? `, +${q.rewardSoulShards} Soul Shards` : ''}${impactSummary ? ` · ${impactSummary}` : ''}.`,
    };
  }

  private updateWorldEventsAndBosses(dt: number) {
    if (this.forageCooldown > 0) this.forageCooldown = Math.max(0, this.forageCooldown - dt);
    if (this.hostileTownWarnTimer > 0) this.hostileTownWarnTimer = Math.max(0, this.hostileTownWarnTimer - dt);
    if (this.hostileGuardStrikeTimer > 0) this.hostileGuardStrikeTimer = Math.max(0, this.hostileGuardStrikeTimer - dt);

    if (this.currentZone.kind !== 'overworld') return;

    // Active world event countdown
    const ev = this.worldSave.activeWorldEvent;
    if (ev) {
      ev.remainingSec -= dt;
      if (ev.remainingSec <= 0) {
        this.completeActiveWorldEvent(false);
      }
    } else {
      this.worldEventTimer -= dt;
      if (this.worldEventTimer <= 0) {
        this.worldEventTimer = 175 + Math.random() * 65;
        this.triggerWorldEvent();
      }
    }

    // Proximity awakening of Demon King Malgorth at Ashcoven Altar (38, 104) in Ashen Marches
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    if (
      this.activeRegionId === 'ashen_marches' &&
      Math.hypot(ptx - 38, pty - 104) <= 13 &&
      !this.enemies.some((e) => e.kind === 'demon_king') &&
      (this.worldSave.demonKingDefeatedCount ?? 0) === 0
    ) {
      this.summonDemonKingShowdown();
    }

    // Hostile civilized town guard deterrence for Monster origins with negative standing
    if (isMonsterRace(this.character.race) || isAnimalRace(this.character.race)) {
      const nearTown = this.towns.find((t) => Math.hypot(t.tx - ptx, t.ty - pty) <= 10.5);
      if (nearTown) {
        const tf = this.getTownFaction(nearTown);
        if (isCivilizedSettlementHostile(this.character.race, tf, this.character.factions, this.character.animalDualFavor)) {
          if (this.hostileTownWarnTimer <= 0) {
            this.hostileTownWarnTimer = 9;
            this.spawnFloatingText(
              this.player.x,
              this.player.y - 32,
              `${nearTown.name} despises outsiders!`,
              '#ff6b52',
              1.1
            );
            const warren = getMonsterSettlementForRegion(this.activeRegionId);
            this.callbacks.onChronicle(
              `${nearTown.name} Watch`,
              `Guards shout: "Keep clear of the gate!" (Raise standing >= 0, or visit ${warren.name}.)`,
              'omen'
            );
          }
          const nearGuard = this.npcs.find(
            (n) =>
              !n.recruited &&
              !n.dead &&
              !n.insideZoneId &&
              n.occupation === 'guard' &&
              n.factionId !== 'monster_horde' &&
              Math.hypot(n.x - this.player.x, n.y - this.player.y) <= 165
          );
          if (nearGuard && this.hostileGuardStrikeTimer <= 0 && !this.player.stealthing) {
            const distG = Math.hypot(nearGuard.x - this.player.x, nearGuard.y - this.player.y);
            const ang = Math.atan2(this.player.y - nearGuard.y, this.player.x - nearGuard.x);
            if (distG > 42) {
              this.tryMoveEntity(nearGuard, Math.cos(ang) * 95 * dt, Math.sin(ang) * 95 * dt, 9, undefined, true);
              nearGuard.facing = Math.cos(ang) >= 0 ? 1 : -1;
            } else {
              this.hostileGuardStrikeTimer = 1.6;
              this.applyDamageToPlayer(8 + Math.floor(this.character.stats.level * 1.2));
              this.spawnFloatingText(nearGuard.x, nearGuard.y - 22, 'Be gone, beast!', '#ff8b6b', 0.9);
            }
          }
        }
      }
    }

    // Active per-settlement law enforcement: Night Curfew, Exile Trespass & Wanted Guard Arrests
    this.tickSettlementLawEnforcement(dt, ptx, pty);
  }

  private applyDamageToPlayer(rawDmg: number, attacker?: Enemy) {
    const p = this.player;
    if (p.dodgeIframes > 0) {
      this.spawnParticles(p.x, p.y, '#f7d66d', 8, 95);
      this.spawnFloatingText(p.x, p.y - 22, 'DODGED!', '#78e0c8', 1.15);
      sfx.swing(true);
      return;
    }
    const eff = this.getEffectiveStats();
    const talent = this.getClassTalentBonuses();
    if (talent.evasionChance > 0 && Math.random() < talent.evasionChance) {
      this.spawnParticles(p.x, p.y, '#c084fc', 8, 95);
      this.spawnFloatingText(p.x, p.y - 22, 'EVADED!', '#d8b4fe', 1.1);
      sfx.swing(true);
      return;
    }
    const shield = !eff.twoHanded
      ? this.character.shields.find((s) => s.id === this.character.equippedShieldId)
      : undefined;
    const armor = eff.defense;
    let dmg = Math.max(2, rawDmg - Math.floor(armor * 0.45));
    const buffBonuses = aggregateSurvivalBuffBonuses(this.survivalBuffs);
    const lowHpMult = p.hp / Math.max(1, eff.maxHp) < 0.5 ? talent.lowHpDamageTakenMult : 1;
    dmg = Math.max(1, Math.round(dmg * talent.damageTakenMult * lowHpMult * buffBonuses.damageTakenMult));

    if (p.blocking) {
      this.character.combatStyle.shieldBlocks += 1;
      if (p.parryWindow > 0 && attacker) {
        // Perfect Parry!
        sfx.parry();
        this.hitstopTimer = 0.055;
        this.camera.shake = Math.max(this.camera.shake, 0.6);
        attacker.staggerTimer = 1.6;
        const counterDmg = Math.round((12 + eff.might * 0.8 + eff.defense * 0.35) * talent.parryCounterMult);
        this.damageEnemy(attacker, counterDmg, talent.parryCounterMult > 1);
        const stamRefund = 18 + talent.parryRestoreHpStam;
        p.stamina = Math.min(this.character.stats.maxStamina, p.stamina + stamRefund);
        p.attackCooldown = Math.min(p.attackCooldown, 0.06);
        if (talent.parryRestoreHpStam > 0) {
          p.hp = Math.min(eff.maxHp, p.hp + talent.parryRestoreHpStam);
        }
        this.spawnParticles(p.x, p.y, '#ffe680', 18, 160);
        this.spawnFloatingText(
          p.x,
          p.y - 24,
          talent.parryCounterMult > 1 ? `RIPOSTE! (${counterDmg})` : 'PARRY! +18 Stamina',
          '#f7d66d',
          1.3
        );
        return;
      }
      const baseMit = shield?.blockMitigation ?? (eff.dualWielding ? 0.42 : 0.3);
      const mit = Math.min(0.88, baseMit + talent.blockMitigationBonus);
      dmg = Math.max(1, Math.round(dmg * (1 - mit)));
      sfx.block();
      this.spawnFloatingText(p.x, p.y - 18, `Blocked (-${dmg})`, '#b4b7c4', 0.9);
    } else {
      sfx.hit(false);
      this.camera.shake = Math.max(this.camera.shake, 0.4);
      this.spawnFloatingText(p.x, p.y - 18, `-${dmg}`, '#e05545', 1.05);
    }

    if (attacker && talent.thornsReflectPct > 0 && attacker.hp > 0) {
      const refl = Math.max(2, Math.round(rawDmg * talent.thornsReflectPct + eff.defense * 0.25));
      this.damageEnemy(attacker, refl, false, 0, 0, 'player');
      this.spawnParticles(attacker.x, attacker.y, '#a4c8f0', 6, 70);
    }

    p.hp -= dmg;
    p.hitFlash = 0.2;
    if (p.hp <= 0) {
      p.hp = 0;
      this.isDead = true;
      this.emitHud();
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.orbitAngle !== undefined && pr.orbitRadius !== undefined && pr.owner === 'player') {
        pr.orbitAngle += dt * 4.8;
        pr.x = this.player.x + Math.cos(pr.orbitAngle) * pr.orbitRadius;
        pr.y = this.player.y + Math.sin(pr.orbitAngle) * pr.orbitRadius;
      } else {
        // Homing spell modifier
        if (pr.modifiers?.includes('homing') && pr.owner === 'player' && this.enemies.length > 0) {
          const target = this.enemies[0];
          const ang = Math.atan2(target.y - pr.y, target.x - pr.x);
          const speed = Math.hypot(pr.vx, pr.vy);
          pr.vx += (Math.cos(ang) * speed - pr.vx) * Math.min(1, dt * 4.5);
          pr.vy += (Math.sin(ang) * speed - pr.vy) * Math.min(1, dt * 4.5);
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
      }

      // Check solid wall collision (elevated watchtower/rampart bolts arc over overworld walls)
      const tx = Math.floor(pr.x / TILE_SIZE);
      const ty = Math.floor(pr.y / TILE_SIZE);
      const tile = this.getTile(tx, ty);
      const isPerimeterWall =
        tile === 'wood_wall' ||
        tile === 'wood_palisade' ||
        tile === 'stone_wall' ||
        tile === 'brick_wall' ||
        tile === 'gate_closed' ||
        (tile === 'town_gate' && pr.owner === 'enemy');
      const blockedByWall = isPerimeterWall && !(pr.elevated && this.currentZone.kind === 'overworld');
      if (blockedByWall) {
        if (pr.bouncesLeft > 0) {
          pr.bouncesLeft -= 1;
          pr.vx = -pr.vx;
          pr.vy = -pr.vy;
        } else {
          this.spawnParticles(pr.x, pr.y, pr.color, 4, 50);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.owner === 'player' || pr.owner === 'colonist') {
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const en = this.enemies[ei];
          if (pr.piercedIds.includes(en.id)) continue;
          if (Math.hypot(en.x - pr.x, en.y - pr.y) <= pr.radius + 13) {
            pr.piercedIds.push(en.id);
            const killSource = pr.killSource ?? (pr.owner === 'colonist' ? 'colonist' : 'player');
            this.damageEnemy(en, pr.damage, false, pr.vx * 0.25, pr.vy * 0.25, killSource, {
              bypassShield: Boolean(pr.element),
              isRanged: true,
              attackerX: pr.x - pr.vx * 0.06,
              attackerY: pr.y - pr.vy * 0.06,
            });

            // Vampiric spell modifier
            if (pr.modifiers?.includes('vampiric')) {
              this.player.hp = Math.min(this.character.stats.maxHp, this.player.hp + 4);
            }

            // Chain spell modifier
            if (pr.modifiers?.includes('chain')) {
              const other = this.enemies.find((o) => o.id !== en.id && Math.hypot(o.x - en.x, o.y - en.y) < 110);
              if (other) {
                this.damageEnemy(other, Math.round(pr.damage * 0.65), false, 0, 0, killSource, {
                  bypassShield: true,
                  isRanged: true,
                  attackerX: en.x,
                  attackerY: en.y,
                });
                this.spawnParticles(other.x, other.y, '#63a6c9', 5, 70);
              }
            }

            if (!pr.modifiers?.includes('piercing') || (pr.id.startsWith('blt_') && pr.piercedIds.length >= 2)) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
        // Player/Colonist/Hunter projectile hits against overworld villagers/Elders & animals
        if ((pr.owner === 'player' || pr.owner === 'colonist') && this.currentZone.kind === 'overworld' && this.projectiles[i] === pr) {
          let hitEntity = false;
          if (pr.owner === 'player') {
            for (const npc of this.npcs) {
              if (npc.recruited || npc.dead || npc.insideZoneId || npc.faction === 'patron') continue;
              if (pr.piercedIds.includes(npc.id)) continue;
              if (Math.hypot(npc.x - pr.x, npc.y - pr.y) <= pr.radius + 13) {
                pr.piercedIds.push(npc.id);
                this.damageNpc(npc, pr.damage, false);
                this.projectiles.splice(i, 1);
                hitEntity = true;
                break;
              }
            }
          }
          if (!hitEntity) {
            const hunterNpc = pr.hunterNpcId ? this.npcs.find((n) => n.id === pr.hunterNpcId) : undefined;
            for (const an of this.animals) {
              if (an.dead || pr.piercedIds.includes(an.id)) continue;
              if (pr.owner === 'colonist' && an.townOwned) continue;
              if (Math.hypot(an.x - pr.x, an.y - pr.y) <= pr.radius + 12) {
                pr.piercedIds.push(an.id);
                const killer = hunterNpc
                  ? ({ kind: 'hunter', npc: hunterNpc } as const)
                  : pr.owner === 'colonist'
                    ? ({ kind: 'colonist' } as const)
                    : ({ kind: 'player' } as const);
                this.damageAnimal(an, pr.damage, killer);
                this.projectiles.splice(i, 1);
                break;
              }
            }
          }
        }
      } else {
        if (Math.hypot(this.player.x - pr.x, this.player.y - pr.y) <= pr.radius + 11) {
          this.applyDamageToPlayer(pr.damage);
          this.projectiles.splice(i, 1);
          continue;
        }
        let hitDefender = false;
        for (let ci = this.colonists.length - 1; ci >= 0; ci--) {
          const col = this.colonists[ci];
          if (Math.hypot(col.x - pr.x, col.y - pr.y) <= pr.radius + 12) {
            col.hp -= pr.damage;
            col.hitFlash = 0.15;
            this.spawnParticles(col.x, col.y, '#a62b2b', 4, 50);
            if (col.hp <= 0) {
              this.colonists.splice(ci, 1);
              this.callbacks.onChronicle('Fallen Ally', `${col.name} has fallen defending the stronghold!`, 'omen');
            }
            this.projectiles.splice(i, 1);
            hitDefender = true;
            break;
          }
        }
        if (!hitDefender && this.currentZone.kind === 'overworld') {
          for (const npc of this.npcs) {
            if (
              npc.recruited ||
              npc.dead ||
              npc.insideZoneId ||
              (npc.downedTimer ?? 0) > 0 ||
              npc.faction === 'patron' ||
              npc.factionId === 'ashen_order'
            ) {
              continue;
            }
            if (Math.hypot(npc.x - pr.x, npc.y - pr.y) <= pr.radius + 12) {
              this.damageNpcFromEnemy(npc, pr.damage);
              this.projectiles.splice(i, 1);
              hitDefender = true;
              break;
            }
          }
          if (!hitDefender) {
            outerEscort: for (const c of this.worldSave.caravans ?? []) {
              for (const esc of c.escorts ?? []) {
                if ((esc.downedTimer ?? 0) > 0) continue;
                if (Math.hypot(esc.x - pr.x, esc.y - pr.y) <= pr.radius + 12) {
                  this.damageEscortFromEnemy(esc, pr.damage);
                  this.projectiles.splice(i, 1);
                  break outerEscort;
                }
              }
            }
          }
        }
      }
    }
  }

  private updateEffects(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.skillEffects.length - 1; i >= 0; i--) {
      const fx = this.skillEffects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        this.skillEffects.splice(i, 1);
        continue;
      }
      if (fx.kind === 'smoke_cloud' && fx.duration - fx.age > 0.6 && Math.random() < dt * 14) {
        const expSec = fx.expandSec ?? 0.48;
        const expT = Math.min(1, fx.age / expSec);
        const curR = fx.radius * (0.18 + 0.82 * (1 - Math.pow(1 - expT, 3)));
        const a = Math.random() * Math.PI * 2;
        const d = curR * (0.3 + Math.random() * 0.7);
        this.particles.push({
          x: fx.x + Math.cos(a) * d,
          y: fx.y + Math.sin(a) * d,
          vx: Math.cos(a) * (6 + Math.random() * 14),
          vy: -10 - Math.random() * 14,
          size: 3 + Math.floor(Math.random() * 4),
          color: Math.random() < 0.45 ? '#b99be6' : '#655085',
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
        });
      }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (const node of this.getActiveNodes()) {
      node.hitFlash = Math.max(0, node.hitFlash - dt);
    }
  }

  public getRespawnTargets(): RespawnTarget[] {
    const heartDef = getRegionDef('heartlands');
    const collected: RespawnTarget[] = [];
    const seenIds = new Set<string>();

    for (const sh of this.strongholds) {
      if (seenIds.has(sh.id)) continue;
      seenIds.add(sh.id);
      collected.push({
        kind: 'stronghold',
        id: sh.id,
        name: sh.name,
        regionId: sh.regionId ?? this.activeRegionId,
        regionName: getRegionDef(sh.regionId ?? this.activeRegionId).name,
        tx: sh.tx,
        ty: sh.ty,
        factionName: sh.factionName ?? this.worldSave.playerFaction?.name,
        isDefault: Boolean(sh.isRespawnDefault),
        crest: sh.crest ?? this.worldSave.playerFaction?.crest,
      });
    }
    if (this.worldSave.regions) {
      for (const [rKey, rState] of Object.entries(this.worldSave.regions)) {
        const rId = rKey as RegionId;
        if (rId === this.activeRegionId || !rState?.strongholds) continue;
        const rName = getRegionDef(rId).name;
        for (const sh of rState.strongholds) {
          if (seenIds.has(sh.id)) continue;
          seenIds.add(sh.id);
          collected.push({
            kind: 'stronghold',
            id: sh.id,
            name: sh.name,
            regionId: sh.regionId ?? rId,
            regionName: rName,
            tx: sh.tx,
            ty: sh.ty,
            factionName: sh.factionName ?? this.worldSave.playerFaction?.name,
            isDefault: Boolean(sh.isRespawnDefault),
            crest: sh.crest ?? this.worldSave.playerFaction?.crest,
          });
        }
      }
    }

    const hasDefaultBanner = collected.some((t) => t.isDefault);
    const hearthTarget: RespawnTarget = {
      kind: 'hearth',
      id: 'hearth',
      name: "Aurelion's Hearth",
      regionId: 'heartlands',
      regionName: heartDef.name,
      tx: HEARTH_TX,
      ty: HEARTH_TY + 2,
      isDefault: !hasDefaultBanner,
    };

    return [hearthTarget, ...collected];
  }

  public reviveAtTarget(targetId?: string): boolean {
    const targets = this.getRespawnTargets();
    const chosen =
      (targetId ? targets.find((t) => t.id === targetId) : targets.find((t) => t.isDefault)) ?? targets[0];

    this.isDead = false;
    this.activeBoatId = null;

    if (chosen.regionId !== this.activeRegionId) {
      if (!this.worldSave.regions) this.worldSave.regions = {};
      this.worldSave.regions[this.activeRegionId] = this.snapshotCurrentRegionState();
      this.activeRegionId = chosen.regionId;
      this.worldSave.activeRegionId = chosen.regionId;
      this.applyRegionSnapshotToSimulation(chosen.regionId, undefined, false);
    }

    const regionDef = getRegionDef(this.activeRegionId);
    const destTx = chosen.tx;
    const destTy = chosen.kind === 'stronghold' ? chosen.ty + 1 : chosen.ty;

    this.currentInteriorBuildingKind = null;
    this.inTavernMusicZone = false;
    this.syncMusicContext();
    this.currentZone = {
      kind: 'overworld',
      id: 'overworld',
      name: regionDef.name,
      floor: 0,
      returnTx: destTx,
      returnTy: destTy,
    };
    this.enemies = [];
    this.drops = [];
    this.projectiles = [];
    this.skillEffects = [];
    this.savedOverworldEntities = null;

    const eff = this.getEffectiveStats();
    this.player.hp = Math.round(eff.maxHp * 0.85);
    this.player.stamina = this.character.stats.maxStamina;
    this.player.mana = this.isAnimalPlayer() ? 0 : eff.maxMana;
    this.player.hunger = Math.max(75, this.player.hunger);
    this.player.warmth = 95;
    this.player.wetness = 0;
    this.player.x = destTx * TILE_SIZE + 16;
    this.player.y = destTy * TILE_SIZE + 16;
    this.ensureNotStuck(this.player, 10, (tx, ty) => this.worldStore.getTile(tx, ty));
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.lastChunkKey = `${Math.floor(this.player.x / TILE_SIZE / CHUNK_SIZE)},${Math.floor(this.player.y / TILE_SIZE / CHUNK_SIZE)}`;

    if (chosen.kind === 'stronghold') {
      sfx.duskBell();
      this.spawnParticles(this.player.x, this.player.y, chosen.crest?.secondaryColor ?? '#f7d66d', 16, 85);
      this.callbacks.onChronicle(
        'Stronghold Banner',
        `Your spirit rallied at the ${chosen.name} banner in ${chosen.regionName}.`,
        'god'
      );
    } else {
      this.callbacks.onChronicle('Aurelion', 'The Ember God pulls your spirit back to the Hearth.', 'god');
    }
    this.emitHud();
    return true;
  }

  public reviveAtHearth(targetId?: string) {
    this.reviveAtTarget(targetId ?? 'hearth');
  }

  public exportWorldState(): WorldSave {
    this.worldSave.activeRegionId = this.activeRegionId;
    if (!this.worldSave.discoveredRegions || this.worldSave.discoveredRegions.length === 0) {
      this.worldSave.discoveredRegions = [this.activeRegionId];
    } else if (!this.worldSave.discoveredRegions.includes(this.activeRegionId)) {
      this.worldSave.discoveredRegions.push(this.activeRegionId);
    }
    if (!this.worldSave.regions) this.worldSave.regions = {};
    this.worldSave.snowPreTiles = this.worldStore.exportSnowPreTiles();
    this.worldSave.tileOverrides = Array.from(this.tileOverrides.values());
    this.worldSave.harvestedNodeIds = Array.from(this.worldStore.harvestedNodeIds);
    const depletedRecord: Record<string, number> = {};
    for (const [id, readyDay] of this.worldStore.depletedNodes.entries()) {
      depletedRecord[id] = readyDay;
    }
    this.worldSave.depletedNodes = depletedRecord;
    this.worldSave.crops = Array.from(this.crops.values());
    this.worldSave.colonists = this.colonists.map((c) => ({ ...c }));
    const ss = this.ensureSettlementState();
    ss.lastSimulatedDay = this.worldSave.day;
    ss.lastSimulatedTimeOfDay = this.worldSave.timeOfDay;
    this.worldSave.settlementState = {
      ...ss,
      houses: ss.houses.map((h) => ({ ...h, residentIds: [...h.residentIds] })),
      storages: ss.storages.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })),
      household: {
        ...ss.household,
        memberIds: [...ss.household.memberIds],
        pantryItems: ss.household.pantryItems.map((i) => ({ ...i })),
        contributionsLog: [...ss.household.contributionsLog],
      },
      reservations: [...ss.reservations],
      problems: [...ss.problems],
      productionLog: [...ss.productionLog],
    };
    this.worldSave.mounts = this.mounts.map((m) => ({ ...m }));
    this.worldSave.boats = this.boats.map((b) => ({ ...b }));
    this.worldSave.animals = this.animals.filter((a) => !a.dead).map((a) => ({ ...a }));
    this.worldSave.buildings = this.buildings.map((b) => ({ ...b }));
    this.worldSave.strongholds = this.strongholds.map((s) => ({ ...s }));
    this.worldSave.savedPlayerPos = this.captureSavedPlayerPosition();
    this.worldSave.caravans = (this.worldSave.caravans ?? []).map((c) => ({
      ...c,
      cargo: { ...c.cargo },
    }));
    this.worldSave.supplyRequests = (this.worldSave.supplyRequests ?? []).map((r) => ({ ...r }));
    this.worldSave.missives = (this.worldSave.missives ?? []).slice(-40).map((m) => ({ ...m }));
    const signObj: Record<string, { title: string; profession: string }> = {};
    for (const [k, v] of this.signLabels.entries()) {
      signObj[k] = { ...v };
    }
    this.worldSave.signLabels = signObj;
    const iObj: Record<string, FloorMapData> = {};
    for (const [k, v] of this.interiorMaps.entries()) {
      iObj[k] = { ...v, tiles: [...v.tiles], openedChests: [...(v.openedChests ?? [])] };
    }
    this.worldSave.interiorMaps = iObj;
    const dObj: Record<string, FloorMapData> = {};
    for (const [k, v] of this.dungeonMaps.entries()) {
      dObj[k] = { ...v, tiles: [...v.tiles], openedChests: [...(v.openedChests ?? [])] };
    }
    this.worldSave.dungeonMaps = dObj;
    this.worldSave.openedChests = Array.from(this.openedOverworldChests);
    const chestObj: Record<string, ChestContainer> = {};
    for (const [k, c] of this.chestContainers.entries()) {
      chestObj[k] = {
        key: c.key,
        seeded: c.seeded,
        goldCopper: c.goldCopper,
        items: c.items.map((it) => ({ ...it })),
        ...(c.weapons && c.weapons.length > 0
          ? { weapons: c.weapons.map((w) => ({ ...w, sprite: [...w.sprite] })) }
          : {}),
        ...(c.shields && c.shields.length > 0
          ? { shields: c.shields.map((s) => ({ ...s, sprite: [...s.sprite] })) }
          : {}),
      };
    }
    this.worldSave.chestContainers = chestObj;
    this.worldSave.breachedStructures = this.breachedStructures.map((b) => ({ ...b }));
    const relObj: Record<string, NpcRelationship> = {};
    for (const [k, v] of Object.entries(this.worldSave.npcRelations ?? {})) {
      relObj[k] = { ...v };
    }
    this.worldSave.npcRelations = relObj;
    this.worldSave.spouseNpcId = this.worldSave.spouseNpcId ?? null;
    this.worldSave.children = (this.worldSave.children ?? []).map((ch) => ({ ...ch }));
    const savedBuffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>> = {};
    for (const b of getActiveSurvivalBuffList(this.survivalBuffs)) {
      savedBuffs[b.id] = { ...b };
    }
    this.worldSave.survivalBuffs = savedBuffs;
    this.worldSave.regions[this.activeRegionId] = this.snapshotCurrentRegionState();
    this.worldSave.updatedAt = Date.now();
    return this.worldSave;
  }

  // ---------------- MULTI-FLOOR BUILDINGS & DUNGEON CRAWLING ----------------

  private buildBuildingFloor(
    zoneId: string,
    floor: number,
    kind: InteriorBuildingKind,
    overrideDims?: { width: number; height: number; wallTile?: TileType; floorTile?: TileType }
  ): FloorMapData {
    const fm = generateBuildingFloorLayout(floor, kind, overrideDims);
    const key = `${zoneId}:${floor}`;
    this.interiorMaps.set(key, fm);
    return fm;
  }

  private buildDungeonFloor(dungeonId: string, depth: number): FloorMapData {
    const width = 23;
    const height = 19;
    const tiles: TileType[] = new Array(width * height).fill('stone_wall');
    const carve = (x0: number, y0: number, x1: number, y1: number, floorTile: TileType = 'ruin_floor') => {
      for (let y = Math.max(1, y0); y <= Math.min(height - 2, y1); y++) {
        for (let x = Math.max(1, x0); x <= Math.min(width - 2, x1); x++) {
          tiles[y * width + x] = floorTile;
        }
      }
    };
    // Carve 4 crypt chambers and connecting hallways
    carve(2, 7, 6, 11, 'stone_floor');
    carve(6, 8, 10, 10, 'ruin_floor');
    carve(9, 4, 14, 14, 'ruin_floor');
    carve(10, 2, 13, 5, 'stone_floor');
    carve(10, 13, 13, 16, 'stone_floor');
    carve(14, 8, 17, 10, 'ruin_floor');
    carve(17, 6, 20, 12, 'stone_floor');

    tiles[7 * width + 2] = 'torch_post';
    tiles[5 * width + 10] = 'torch_post';
    tiles[13 * width + 13] = 'torch_post';
    tiles[7 * width + 19] = 'torch_post';

    tiles[9 * width + 3] = 'stairs_up';
    if (depth < 3) {
      tiles[9 * width + 19] = 'stairs_down';
    }
    tiles[2 * width + 11] = 'dungeon_chest';
    tiles[16 * width + 12] = 'dungeon_chest';
    if (depth >= 2) {
      tiles[11 * width + 19] = 'dungeon_chest';
    }

    const fm: FloorMapData = { width, height, tiles, zoneTheme: 'crypt', openedChests: [] };
    this.dungeonMaps.set(`${dungeonId}:${depth}`, fm);
    return fm;
  }

  private buildMineFloor(dungeonId: string, depth: number, isDeepMine: boolean): FloorMapData {
    const width = 23;
    const height = 19;
    const tiles: TileType[] = new Array(width * height).fill('stone_wall');
    const carve = (x0: number, y0: number, x1: number, y1: number, floorTile: TileType = 'stone_ground') => {
      for (let y = Math.max(1, y0); y <= Math.min(height - 2, y1); y++) {
        for (let x = Math.max(1, x0); x <= Math.min(width - 2, x1); x++) {
          tiles[y * width + x] = floorTile;
        }
      }
    };
    carve(2, 7, 6, 11, 'stone_floor');
    carve(6, 8, 10, 10, 'cobble_path');
    carve(9, 4, 15, 14, 'stone_ground');
    carve(9, 2, 14, 5, 'stone_ground');
    carve(9, 13, 14, 16, 'stone_ground');
    carve(15, 8, 18, 10, 'cobble_path');
    carve(17, 5, 21, 13, 'stone_ground');

    tiles[7 * width + 2] = 'torch_post';
    tiles[5 * width + 9] = 'torch_post';
    tiles[13 * width + 14] = 'torch_post';
    tiles[6 * width + 19] = 'torch_post';

    tiles[9 * width + 3] = 'stairs_up';
    if (depth < 3) {
      tiles[9 * width + 19] = 'stairs_down';
    }
    tiles[2 * width + 11] = 'dungeon_chest';
    if (depth >= 2) {
      tiles[16 * width + 12] = 'dungeon_chest';
    }

    const mineNodes: ResourceNode[] = [];
    const nodeSpecs: Array<[number, number, ResourceNode['type']]> = [
      [10, 5, 'stone_outcrop'],
      [13, 5, depth >= 2 || isDeepMine ? 'iron_vein' : 'copper_vein'],
      [10, 13, 'stone_outcrop'],
      [13, 13, depth >= 2 || isDeepMine ? 'iron_vein' : 'copper_vein'],
      [12, 3, depth >= 2 ? 'silver_vein' : 'copper_vein'],
      [11, 15, isDeepMine || depth >= 2 ? 'iron_vein' : 'stone_outcrop'],
      [18, 6, depth >= 2 || isDeepMine ? 'silver_vein' : 'copper_vein'],
      [20, 7, 'stone_outcrop'],
      [18, 12, depth >= 3 || (isDeepMine && depth >= 2) ? 'runestone_vein' : 'iron_vein'],
      [20, 11, depth >= 2 ? 'glowcap_shroom' : 'stone_outcrop'],
    ];
    if (depth === 3) {
      nodeSpecs.push([12, 9, 'crypt_obelisk']);
    }

    nodeSpecs.forEach(([nx, ny, type], idx) => {
      const hp =
        type === 'crypt_obelisk'
          ? 120
          : type === 'runestone_vein' || type === 'silver_vein'
            ? 85
            : type === 'iron_vein'
              ? 70
              : 52;
      mineNodes.push({
        id: `${dungeonId}:b${depth}:${idx}`,
        tx: nx,
        ty: ny,
        type,
        hp,
        maxHp: hp,
        biome: 'shattered_crags',
        hitFlash: 0,
        quality: depth >= 2 ? 'rich' : 'standard',
      });
    });

    const fm: FloorMapData = {
      width,
      height,
      tiles,
      zoneTheme: isDeepMine ? 'mine' : 'quarry',
      nodes: mineNodes,
      openedChests: [],
    };
    this.dungeonMaps.set(`${dungeonId}:${depth}`, fm);
    return fm;
  }

  private populateDungeonFloor(depth: number, fm: FloorMapData) {
    this.enemies = [];
    this.drops = [];
    this.projectiles = [];
    this.skillEffects = [];
    const isMine = fm.zoneTheme === 'mine' || fm.zoneTheme === 'quarry';
    const spawnSpots: Array<[number, number]> = [
      [11, 9],
      [11, 4],
      [12, 14],
      [18, 8],
      [18, 10],
      [10, 6],
      [13, 11],
    ];
    const count = Math.min(spawnSpots.length, isMine ? 2 + depth : 3 + depth);
    for (let i = 0; i < count; i++) {
      const [sx, sy] = spawnSpots[i];
      const isBoss = depth === 3 && i === count - 1;
      const kind: EnemyKind = isMine
        ? isBoss
          ? 'bone_golem'
          : depth === 1
            ? i % 2 === 0
              ? 'ash_spider'
              : 'dire_bat'
            : i % 3 === 0
              ? 'ash_spider'
              : i % 3 === 1
                ? 'bandit_raider'
                : 'fog_stalker'
        : isBoss
          ? 'necromancer'
          : i % 4 === 0
            ? 'crypt_knight'
            : i % 4 === 1
              ? 'wraith'
              : i % 4 === 2
                ? 'ash_spider'
                : 'bone_archer';
      const lv = Math.max(1, this.character.stats.level + depth - 1);
      const scale = 1 + (lv - 1) * 0.2;
      const baseHp = isBoss ? (kind === 'bone_golem' ? 185 : 145) : kind === 'crypt_knight' ? 84 : kind === 'wraith' ? 66 : kind === 'bandit_raider' ? 62 : kind === 'ash_spider' ? 48 : 42;
      const baseDmg = isBoss ? (kind === 'bone_golem' ? 28 : 22) : kind === 'crypt_knight' ? 20 : kind === 'bandit_raider' ? 17 : 15;
      this.enemies.push({
        id: `dng_en_${depth}_${i}_${Date.now()}`,
        kind,
        name: isBoss
          ? isMine
            ? 'Ossuary Overseer'
            : 'Crypt Warden Malakor'
          : kind === 'crypt_knight'
            ? 'Crypt Knight'
            : kind === 'wraith'
              ? 'Barrow Wraith'
              : kind === 'dire_bat'
                ? 'Cavern Bat'
                : kind === 'ash_spider'
                  ? 'Crypt Weaver'
                  : kind === 'bandit_raider'
                    ? 'Mine Cutthroat'
                    : kind === 'fog_stalker'
                      ? 'Tunnel Crawler'
                      : kind === 'bone_golem'
                        ? 'Ossuary Colossus'
                        : 'Bone Archer',
        level: lv,
        x: sx * TILE_SIZE + 16,
        y: sy * TILE_SIZE + 16,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: Math.round(baseHp * scale),
        maxHp: Math.round(baseHp * scale),
        speed: isBoss ? 62 : kind === 'wraith' || kind === 'dire_bat' ? 80 : 60,
        damage: Math.round(baseDmg * scale),
        range: kind === 'bone_archer' || (kind === 'necromancer') ? 210 : 36,
        attackCooldown: 1,
        windupTimer: 0,
        staggerTimer: 0,
        hitFlash: 0,
        isBoss,
      });
    }
    if (fm.width > 0) {
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 24,
        isMine ? `Entered ${this.currentZone.name} B${depth}` : `Entered Crypt B${depth}`,
        '#b678db',
        1.15
      );
    }
  }

  private stashOverworldIfLeaving() {
    if (this.currentZone.kind === 'overworld') {
      this.overworldReturnPos = { x: this.player.x, y: this.player.y };
      this.savedOverworldEntities = { enemies: [...this.enemies], drops: [...this.drops] };
      this.enemies = [];
      this.drops = [];
      this.projectiles = [];
      this.skillEffects = [];
    }
  }

  private isNearTavernMusicZone(): boolean {
    if (this.currentZone.kind === 'interior') {
      this.inTavernMusicZone =
        this.currentInteriorBuildingKind === 'tavern' ||
        this.currentZone.id.startsWith('tavern_');
      return this.inTavernMusicZone;
    }
    this.inTavernMusicZone = false;
    return false;
  }

  public getDesiredMusicContext(): { mood: MusicMood; regionId: RegionId } {
    const phase = this.getPhase();
    const mood: MusicMood = this.isNearTavernMusicZone()
      ? 'tavern'
      : phase === 'Dusk' || phase === 'Night'
        ? 'night'
        : 'day';
    return { mood, regionId: this.activeRegionId };
  }

  private syncMusicContext() {
    const { mood, regionId } = this.getDesiredMusicContext();
    sfx.setMusicContext(mood, regionId);
  }

  public exitToOverworld() {
    const returnTx = this.currentZone.returnTx;
    const returnTy = this.currentZone.returnTy;
    const wasInterior = this.currentZone.kind === 'interior';
    this.currentInteriorBuildingKind = null;
    const regionDef = getRegionDef(this.activeRegionId);
    this.currentZone = {
      kind: 'overworld',
      id: 'overworld',
      name: regionDef.name,
      floor: 0,
      returnTx: regionDef.defaultSpawn.tx,
      returnTy: regionDef.defaultSpawn.ty,
    };
    if (wasInterior) {
      const outside = this.getDoorOutsideTile(returnTx, returnTy);
      this.player.x = outside.tx * TILE_SIZE + 16;
      this.player.y = outside.ty * TILE_SIZE + 16;
    } else {
      this.player.x = this.overworldReturnPos.x;
      this.player.y = this.overworldReturnPos.y;
    }
    this.doorCooldown = 0.45;
    this.doorBumpTimer = 0;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    if (this.savedOverworldEntities) {
      this.enemies = this.savedOverworldEntities.enemies;
      this.drops = this.savedOverworldEntities.drops;
      this.savedOverworldEntities = null;
    } else {
      this.enemies = [];
      this.drops = [];
    }
    this.projectiles = [];
    this.skillEffects = [];
    sfx.build();
    this.syncMusicContext();
    this.relocateFollowerColonistsNearPlayer();
    this.emitHud();
  }

  public enterBuildingDoor(tx: number, ty: number) {
    const info = this.getBuildingInfoForDoor(tx, ty);
    if (info.isCustom && !info.enclosed) {
      this.spawnFloatingText(
        tx * TILE_SIZE + 16,
        ty * TILE_SIZE - 16,
        'Enclose with matching walls (6+) & roof tiles!',
        '#e05545',
        1.05
      );
      this.callbacks.onChronicle(
        'Incomplete Building',
        'A custom door requires at least 6 connected same-material wall tiles and 1 matching roof tile to form a habitable interior.',
        'system'
      );
      return;
    }

    this.stashOverworldIfLeaving();
    const { kind, zoneId, label: name } = info;
    const key = `${zoneId}:1`;
    const existingFm = this.interiorMaps.get(key);
    const fm =
      existingFm ??
      this.buildBuildingFloor(zoneId, 1, kind, {
        width: info.width,
        height: info.height,
        wallTile: info.wallTile,
        floorTile: info.floorTile,
      });
    if (existingFm && !existingFm.playerModified && existingFm.wallTile !== info.wallTile) {
      syncInteriorFloorWalls(existingFm, info.wallTile);
    }

    this.currentInteriorBuildingKind = kind;
    this.currentZone = {
      kind: 'interior',
      id: zoneId,
      name,
      floor: 1,
      returnTx: tx,
      returnTy: ty,
    };
    this.player.x = Math.floor(fm.width / 2) * TILE_SIZE + 16;
    this.player.y = (fm.height - 2) * TILE_SIZE + 16;
    this.doorCooldown = 0.45;
    this.doorBumpTimer = 0;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    sfx.build();
    this.syncMusicContext();
    this.spawnFloatingText(this.player.x, this.player.y - 22, `${name} · 1F`, '#f7d66d', 1.05);
    this.relocateFollowerColonistsNearPlayer();
    this.emitHud();
  }

  private getWalkableFloorArrival(
    floor: FloorMapData,
    stairTx: number,
    stairTy: number
  ): { tx: number; ty: number } {
    const blockingNodes = new Set(
      (floor.nodes ?? [])
        .filter(
          (node) =>
            node.type !== 'berry_bush' &&
            node.type !== 'shadow_herb' &&
            node.type !== 'sunleaf_herb' &&
            node.type !== 'mire_mushroom' &&
            node.type !== 'glowcap_shroom' &&
            node.type !== 'juniper_bush' &&
            node.type !== 'frostbloom_herb' &&
            node.type !== 'bog_lotus' &&
            node.type !== 'saffron_crocus' &&
            node.type !== 'ember_fern' &&
            node.type !== 'blood_thistle'
        )
        .map((node) => `${node.tx},${node.ty}`)
    );
    const arrival = findNearestWalkableAdjacentTile(floor, stairTx, stairTy, (tile, x, y) => {
      return (
        isTileSolid(tile) ||
        tile === 'water' ||
        tile === 'trench' ||
        tile === 'irrigated_trench' ||
        tile === 'stairs_up' ||
        tile === 'stairs_down' ||
        blockingNodes.has(`${x},${y}`)
      );
    });
    if (!arrival) {
      throw new Error(`No walkable arrival tile found near stairs at ${stairTx},${stairTy}.`);
    }
    return arrival;
  }

  private findFloorStair(
    floor: FloorMapData,
    stairTile: TileType,
    fallback: { tx: number; ty: number }
  ): { tx: number; ty: number } {
    for (let y = 1; y < floor.height - 1; y++) {
      for (let x = 1; x < floor.width - 1; x++) {
        if (floor.tiles[y * floor.width + x] === stairTile) return { tx: x, ty: y };
      }
    }
    return fallback;
  }

  public useStairs(dir: 'up' | 'down', tx: number, ty: number) {
    if (this.currentZone.kind === 'dungeon') {
      const nextDepth = dir === 'down' ? this.currentZone.floor + 1 : this.currentZone.floor - 1;
      if (nextDepth <= 0) {
        this.exitToOverworld();
        return;
      }
      const key = `${this.currentZone.id}:${nextDepth}`;
      const isQuarry = this.currentZone.id.startsWith('quarry_');
      const curFm = this.getActiveFloorMap();
      const fm =
        this.dungeonMaps.get(key) ??
        (isQuarry
          ? this.buildMineFloor(this.currentZone.id, nextDepth, curFm?.zoneTheme === 'mine')
          : this.buildDungeonFloor(this.currentZone.id, nextDepth));
      this.currentZone = { ...this.currentZone, floor: nextDepth };
      const arrivalStair = dir === 'down' ? 'stairs_up' : 'stairs_down';
      const stair = this.findFloorStair(
        fm,
        arrivalStair,
        { tx: dir === 'down' ? 3 : 19, ty: 9 }
      );
      const spawn = this.getWalkableFloorArrival(fm, stair.tx, stair.ty);
      this.player.x = spawn.tx * TILE_SIZE + 16;
      this.player.y = spawn.ty * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      this.populateDungeonFloor(nextDepth, fm);
      sfx.build();
      this.relocateFollowerColonistsNearPlayer();
      this.emitHud();
      return;
    }

    if (this.currentZone.kind === 'interior') {
      const nextFloor = dir === 'up' ? this.currentZone.floor + 1 : this.currentZone.floor - 1;
      if (nextFloor <= 0) {
        this.exitToOverworld();
        return;
      }
      const key = `${this.currentZone.id}:${nextFloor}`;
      const zoneKind:
        | 'hall'
        | 'smithy'
        | 'millhouse'
        | 'cottage'
        | 'sawmill'
        | 'tannery'
        | 'storehouse'
        | 'apothecary'
        | 'butchery'
        | 'fishery'
        | 'tavern'
        | 'brewery'
        | 'house' = this.currentZone.id.startsWith('hall_')
        ? 'hall'
        : this.currentZone.id.startsWith('millhouse_')
          ? 'millhouse'
          : this.currentZone.id.startsWith('smithy_')
            ? 'smithy'
            : this.currentZone.id.startsWith('sawmill_')
              ? 'sawmill'
              : this.currentZone.id.startsWith('tannery_')
                ? 'tannery'
                : this.currentZone.id.startsWith('storehouse_')
                  ? 'storehouse'
                  : this.currentZone.id.startsWith('apothecary_')
                    ? 'apothecary'
                    : this.currentZone.id.startsWith('butchery_')
                      ? 'butchery'
                      : this.currentZone.id.startsWith('fishery_')
                        ? 'fishery'
                        : this.currentZone.id.startsWith('tavern_')
                          ? 'tavern'
                          : this.currentZone.id.startsWith('brewery_')
                            ? 'brewery'
                            : this.currentZone.id.startsWith('cottage_')
                              ? 'cottage'
                              : 'house';
      const baseFm =
        this.interiorMaps.get(`${this.currentZone.id}:1`) ??
        this.interiorMaps.get(`${this.currentZone.id}:${this.currentZone.floor}`);

      let fm = this.interiorMaps.get(key);
      if (!fm) {
        fm = this.buildBuildingFloor(
          this.currentZone.id,
          nextFloor,
          zoneKind,
          baseFm
            ? {
                width: baseFm.width,
                height: baseFm.height,
                wallTile: baseFm.wallTile,
                floorTile: baseFm.floorTile,
              }
            : undefined
        );
        // Clear auto stair tile and align stairs_down directly with the previous floor's stairs_up
        for (let idx = 0; idx < fm.tiles.length; idx++) {
          if (fm.tiles[idx] === 'stairs_down') {
            fm.tiles[idx] = fm.floorTile ?? 'wood_floor';
          }
        }
        const downTx = Math.max(1, Math.min(fm.width - 2, tx));
        const downTy = Math.max(1, Math.min(fm.height - 2, ty));
        fm.tiles[downTy * fm.width + downTx] = 'stairs_down';
      } else if (baseFm?.wallTile && !fm.playerModified && fm.wallTile !== baseFm.wallTile) {
        syncInteriorFloorWalls(fm, baseFm.wallTile);
      }
      this.currentZone = { ...this.currentZone, floor: nextFloor };
      const lookFor: TileType = dir === 'up' ? 'stairs_down' : 'stairs_up';
      const stair = this.findFloorStair(fm, lookFor, {
        tx: Math.floor(fm.width / 2),
        ty: Math.floor(fm.height / 2),
      });
      const spawn = this.getWalkableFloorArrival(fm, stair.tx, stair.ty);
      this.player.x = spawn.tx * TILE_SIZE + 16;
      this.player.y = spawn.ty * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      sfx.build();
      this.spawnFloatingText(this.player.x, this.player.y - 22, `${this.currentZone.name} · ${nextFloor}F`, '#f7d66d', 1.05);
      this.relocateFollowerColonistsNearPlayer();
      this.emitHud();
    }
  }

  public enterDungeonEntrance(tx: number, ty: number) {
    this.stashOverworldIfLeaving();
    const quarry = this.worldStore.getQuarryAtEntrance(tx, ty);
    const dungeonId = quarry ? `quarry_${quarry.entranceTx}_${quarry.entranceTy}` : `crypt_${tx}_${ty}`;
    const zoneName = quarry ? quarry.title : 'Sunken Crypt';
    const fm =
      this.dungeonMaps.get(`${dungeonId}:1`) ??
      (quarry ? this.buildMineFloor(dungeonId, 1, quarry.isDeepMine) : this.buildDungeonFloor(dungeonId, 1));
    const stair = this.findFloorStair(fm, 'stairs_up', { tx: 3, ty: 9 });
    const spawn = this.getWalkableFloorArrival(fm, stair.tx, stair.ty);
    this.currentZone = {
      kind: 'dungeon',
      id: dungeonId,
      name: zoneName,
      floor: 1,
      returnTx: tx,
      returnTy: ty,
    };
    this.player.x = spawn.tx * TILE_SIZE + 16;
    this.player.y = spawn.ty * TILE_SIZE + 16;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.populateDungeonFloor(1, fm);
    sfx.duskBell();
    this.callbacks.onChronicle(
      quarry ? 'Mine Descent' : 'Dungeon Dive',
      quarry
        ? `You descend into ${quarry.title} (B1). Bring a pickaxe and stay near torch sconces.`
        : 'You descend into the Sunken Crypts (B1). Seek relics and stay in torchlight.',
      'omen'
    );
    this.relocateFollowerColonistsNearPlayer();
    this.emitHud();
  }

  private tryGrantBlueprintDiscovery(): string | null {
    const known = this.character.knownBlueprints ?? [];
    const candidates = Object.values(BLUEPRINT_DEFS).filter((b) => !known.includes(b.id));
    if (candidates.length === 0) return null;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    this.character.knownBlueprints = [...known, picked.id];
    this.callbacks.onChronicle(
      'Blueprint Discovered!',
      `Recovered "${picked.name}" treatise: ${picked.description}`,
      'god'
    );
    return picked.name;
  }

  public getChestContainerKey(zoneId: string, floor: number, tx: number, ty: number): string {
    return zoneId === 'overworld' ? `overworld:${tx},${ty}` : `${zoneId}:${floor}:${tx},${ty}`;
  }

  public parseChestKey(chestKey: string): { zoneId: string; floor: number; tx: number; ty: number } | null {
    const parts = chestKey.split(':');
    if (parts.length === 2 && parts[0] === 'overworld') {
      const [tx, ty] = parts[1].split(',').map(Number);
      if (Number.isFinite(tx) && Number.isFinite(ty)) return { zoneId: 'overworld', floor: 0, tx, ty };
      return null;
    }
    if (parts.length === 3) {
      const floor = Number(parts[1]);
      const [tx, ty] = parts[2].split(',').map(Number);
      if (Number.isFinite(floor) && Number.isFinite(tx) && Number.isFinite(ty)) {
        return { zoneId: parts[0], floor, tx, ty };
      }
    }
    return null;
  }

  private buildInitialChestLoot(tx: number, ty: number, isDungeon: boolean): { items: ChestItemEntry[]; goldCopper: number } {
    if (isDungeon) {
      const depth = Math.max(1, this.currentZone.floor);
      const items: ChestItemEntry[] = [
        { id: 'runestone', count: 1 + Math.floor(depth / 2) },
        { id: depth >= 2 ? 'runesteel_ingot' : 'iron_ingot', count: 1 },
        { id: 'healing_salve', count: 1 },
      ];
      if (depth >= 2) items.push({ id: 'soul_shard', count: 1 });
      return {
        items,
        goldCopper: (6 + depth * 6) * 100,
      };
    }

    const prop = this.getChestPropertyInfo(tx, ty);
    if (!prop.isOwned) {
      if (prop.isPlayerChest) {
        return { items: [], goldCopper: 0 };
      }
      return {
        items: [{ id: 'bread', count: 1, freshness: 85 }],
        goldCopper: 400 + Math.floor(Math.random() * 5) * 100,
      };
    }

    const containerTile = this.getTile(tx, ty);
    if (containerTile === 'bookshelf') {
      if (prop.buildingKind === 'apothecary') {
        return {
          goldCopper: 0,
          items: [
            { id: 'chamomile_herb', count: 2 },
            { id: 'yarrow_herb', count: 2 },
            { id: 'arcane_powder', count: 1 },
          ],
        };
      }
      if (prop.buildingKind === 'hall') {
        return {
          goldCopper: 150,
          items: [
            { id: 'beeswax_candle', count: 2 },
            { id: 'reeds', count: 3 },
          ],
        };
      }
      return {
        goldCopper: 0,
        items: [
          { id: 'beeswax_candle', count: 1 },
          { id: 'reeds', count: 2 },
        ],
      };
    }
    if (containerTile === 'weapon_rack') {
      return {
        goldCopper: 0,
        items: [
          { id: 'arrow_bundle', count: 6 },
          { id: 'bolt_bundle', count: 4 },
          ...(prop.buildingKind === 'smithy' ? [{ id: 'iron_ingot', count: 1 }] : []),
        ],
      };
    }
    if (containerTile === 'grain_sacks') {
      if (prop.buildingKind === 'brewery' || prop.buildingKind === 'tavern') {
        return {
          goldCopper: 0,
          items: [
            { id: 'barley_grain', count: 4 },
            { id: 'wild_hops', count: 2 },
          ],
        };
      }
      return {
        goldCopper: 0,
        items: [
          { id: 'wheat_grain', count: 4 },
          { id: 'fine_flour', count: 2 },
          { id: 'wheat_seed', count: 2 },
        ],
      };
    }
    if (containerTile === 'salting_barrel') {
      if (prop.buildingKind === 'fishery') {
        return {
          goldCopper: 0,
          items: [
            { id: 'brine_cured_trout', count: 2, freshness: 100 },
            { id: 'dried_fish', count: 2, freshness: 100 },
          ],
        };
      }
      if (prop.buildingKind === 'brewery' || prop.buildingKind === 'tavern') {
        return {
          goldCopper: 0,
          items: [
            { id: 'table_ale', count: 2, freshness: 100 },
            { id: 'pickled_greens', count: 2, freshness: 100 },
          ],
        };
      }
      return {
        goldCopper: 0,
        items: [
          { id: 'salted_rations', count: 2, freshness: 100 },
          { id: 'cheese', count: 1, freshness: 100 },
        ],
      };
    }
    if (containerTile === 'cupboard') {
      if (prop.buildingKind === 'tavern' || prop.buildingKind === 'brewery') {
        return {
          goldCopper: 120,
          items: [
            { id: 'ceramic_crock', count: 2 },
            { id: 'table_ale', count: 1, freshness: 100 },
            { id: 'bread', count: 2, freshness: 100 },
          ],
        };
      }
      if (prop.buildingKind === 'apothecary') {
        return {
          goldCopper: 80,
          items: [
            { id: 'linen_bandage', count: 2 },
            { id: 'honey_jar', count: 1, freshness: 100 },
            { id: 'chamomile_tea', count: 1, freshness: 100 },
          ],
        };
      }
      if (prop.buildingKind === 'millhouse') {
        return {
          goldCopper: 100,
          items: [
            { id: 'fine_flour', count: 3 },
            { id: 'barley_loaf', count: 1, freshness: 100 },
            { id: 'egg', count: 2, freshness: 100 },
          ],
        };
      }
      return {
        goldCopper: 100,
        items: [
          { id: 'bread', count: 1, freshness: 100 },
          { id: 'cheese', count: 1, freshness: 100 },
          { id: 'beeswax_candle', count: 1 },
        ],
      };
    }

    if (prop.buildingKind === 'smithy') {
      return {
        goldCopper: 600,
        items: [
          { id: 'iron_ingot', count: 2 },
          { id: 'iron_ore', count: 2 },
        ],
      };
    }
    if (prop.buildingKind === 'millhouse') {
      return {
        goldCopper: 500,
        items: [
          { id: 'fine_flour', count: 2 },
          { id: 'wheat_seed', count: 2 },
          { id: 'bread', count: 1, freshness: 100 },
        ],
      };
    }
    if (prop.buildingKind === 'apothecary') {
      return {
        goldCopper: 700,
        items: [
          { id: 'chirurgeon_poultice', count: 2 },
          { id: 'mandrake_seed', count: 1 },
        ],
      };
    }
    if (prop.buildingKind === 'sawmill') {
      return {
        goldCopper: 500,
        items: [
          { id: 'wood', count: 4 },
          { id: 'arrow_bundle', count: 2 },
        ],
      };
    }
    if (prop.buildingKind === 'tannery') {
      return {
        goldCopper: 550,
        items: [
          { id: 'cured_leather', count: 2 },
          { id: 'woven_cloth', count: 1 },
        ],
      };
    }
    if (prop.buildingKind === 'storehouse') {
      return {
        goldCopper: 850,
        items: [
          { id: 'salted_rations', count: 2, freshness: 100 },
          { id: 'pickled_greens', count: 1, freshness: 100 },
        ],
      };
    }
    if (prop.buildingKind === 'butchery') {
      return {
        goldCopper: 650,
        items: [
          { id: 'smoked_boar_ham', count: 1, freshness: 100 },
          { id: 'raw_venison', count: 2, freshness: 100 },
          { id: 'salted_rations', count: 1, freshness: 100 },
        ],
      };
    }
    if (prop.buildingKind === 'tavern') {
      return {
        goldCopper: 950,
        items: [
          { id: 'tavern_ale', count: 2 },
          { id: 'honey_mead', count: 1 },
          { id: 'honey_cake', count: 1, freshness: 100 },
        ],
      };
    }
    if (prop.buildingKind === 'brewery') {
      return {
        goldCopper: 750,
        items: [
          { id: 'barley_malt', count: 3 },
          { id: 'table_ale', count: 2 },
          { id: 'wild_hops', count: 2 },
        ],
      };
    }
    if (prop.buildingKind === 'hall') {
      return {
        goldCopper: 1100,
        items: [
          { id: 'healing_salve', count: 1 },
          { id: 'iron_ingot', count: 1 },
        ],
      };
    }
    return {
      goldCopper: 500,
      items: [
        { id: 'bread', count: 1, freshness: 100 },
        { id: 'wool', count: 1 },
      ],
    };
  }

  public getOrCreateChestContainer(tx: number, ty: number, isDungeon: boolean): ChestContainer {
    const key = this.getChestContainerKey(this.currentZone.id, this.currentZone.floor, tx, ty);
    const existing = this.chestContainers.get(key);
    if (existing) return existing;

    const alreadyOpenedLegacy = isDungeon
      ? Boolean(this.getActiveFloorMap()?.openedChests?.includes(`${tx},${ty}`))
      : this.isRegularChestOpened(tx, ty);
    const seed = alreadyOpenedLegacy ? { items: [], goldCopper: 0 } : this.buildInitialChestLoot(tx, ty, isDungeon);
    const created: ChestContainer = {
      key,
      seeded: true,
      items: seed.items,
      goldCopper: seed.goldCopper,
    };
    this.chestContainers.set(key, created);
    return created;
  }

  private markChestTouched(tx: number, ty: number, isDungeon: boolean) {
    if (isDungeon || this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      if (fm) {
        if (!fm.openedChests) fm.openedChests = [];
        const ck = `${tx},${ty}`;
        if (!fm.openedChests.includes(ck)) fm.openedChests.push(ck);
      }
      return;
    }
    this.openedOverworldChests.add(`${tx},${ty}`);
  }

  private openDungeonChest(tx: number, ty: number) {
    const fm = this.getActiveFloorMap();
    if (!fm) return;
    const coordKey = `${tx},${ty}`;
    if (!fm.openedChests) fm.openedChests = [];
    const firstOpen = !fm.openedChests.includes(coordKey);
    const container = this.getOrCreateChestContainer(tx, ty, true);
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;

    if (firstOpen) {
      fm.openedChests.push(coordKey);
      const depth = Math.max(1, this.currentZone.floor);
      let bpLearned: string | null = null;
      if (Math.random() < (depth >= 2 ? 0.45 : 0.25)) {
        bpLearned = this.tryGrantBlueprintDiscovery();
      }
      let foundGear: string | null = null;
      if (Math.random() < 0.55) {
        const slotPool: ArmorSlot[] = ['ring', 'boots', 'belt'];
        const slot = slotPool[Math.floor(Math.random() * slotPool.length)];
        const mat: WeaponMaterial = depth >= 3 ? 'runesteel' : depth >= 2 ? 'iron' : 'wood';
        const st = computeArmorStats(slot, mat, Math.max(1, this.character.stats.level), this.character.stats.forging);
        const sz = getArmorGridSize(slot);
        if (canFitRectInPack(this.character, sz.w, sz.h)) {
          const gearName =
            slot === 'ring'
              ? depth >= 3
                ? 'Runesteel Signet'
                : depth >= 2
                  ? 'Silverwind Band'
                  : 'Copperward Ring'
              : slot === 'boots'
                ? depth >= 2
                  ? 'Cryptstrider Boots'
                  : 'Ranger Leather Boots'
                : depth >= 2
                  ? 'Bastion Warbelt'
                  : 'Quartermaster Belt';
          const spriteKey = slot === 'ring' ? 'ring' : slot === 'boots' ? 'boots' : 'belt';
          const newArmor: ArmorDef = {
            id: `loot_${slot}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            name: gearName,
            slot,
            material: mat,
            defense: st.defense,
            hpBonus: st.hpBonus,
            arcanaBonus: st.arcanaBonus,
            stealthBonus: st.stealthBonus,
            speedBonus: st.speedBonus,
            carryBonus: st.carryBonus,
            mightBonus: st.mightBonus,
            agilityBonus: st.agilityBonus,
            sprite: [...NAMED_SPRITES[spriteKey]],
            crafted: false,
            quality: depth >= 2 ? 'fine' : 'standard',
          };
          this.character.armors.push(newArmor);
          foundGear = gearName;
        }
      }
      this.spawnParticles(cx, cy, '#f7d66d', 14, 95);
      if (foundGear || bpLearned) {
        this.spawnFloatingText(
          cx,
          cy - 18,
          foundGear ? `Found ${foundGear}!` : `Blueprint: ${bpLearned}`,
          '#f7d66d',
          1.15
        );
      }
      sfx.levelUp();
    } else {
      sfx.catchFish();
    }

    if (this.callbacks.onOpenChest) {
      this.paused = true;
      this.callbacks.onOpenChest(container.key);
    }
  }

  private getChestPropertyInfo(tx: number, ty: number): {
    isOwned: boolean;
    isPlayerChest: boolean;
    factionId: FactionId;
    ownerLabel: string;
    buildingKind:
      | 'hall'
      | 'smithy'
      | 'millhouse'
      | 'cottage'
      | 'sawmill'
      | 'tannery'
      | 'storehouse'
      | 'apothecary'
      | 'butchery'
      | 'fishery'
      | 'tavern'
      | 'brewery'
      | 'house';
  } {
    if (this.currentZone.kind === 'interior') {
      const zid = this.currentZone.id;
      const isVillageBuilding =
        zid.startsWith('hall_') ||
        zid.startsWith('smithy_') ||
        zid.startsWith('millhouse_') ||
        zid.startsWith('sawmill_') ||
        zid.startsWith('tannery_') ||
        zid.startsWith('storehouse_') ||
        zid.startsWith('apothecary_') ||
        zid.startsWith('butchery_') ||
        zid.startsWith('fishery_') ||
        zid.startsWith('tavern_') ||
        zid.startsWith('brewery_') ||
        zid.startsWith('cottage_');
      const buildingKind:
        | 'hall'
        | 'smithy'
        | 'millhouse'
        | 'cottage'
        | 'sawmill'
        | 'tannery'
        | 'storehouse'
        | 'apothecary'
        | 'butchery'
        | 'fishery'
        | 'tavern'
        | 'brewery'
        | 'house' = zid.startsWith('hall_')
        ? 'hall'
        : zid.startsWith('smithy_')
          ? 'smithy'
          : zid.startsWith('millhouse_')
            ? 'millhouse'
            : zid.startsWith('sawmill_')
              ? 'sawmill'
              : zid.startsWith('tannery_')
                ? 'tannery'
                : zid.startsWith('storehouse_')
                  ? 'storehouse'
                  : zid.startsWith('apothecary_')
                    ? 'apothecary'
                    : zid.startsWith('butchery_')
                      ? 'butchery'
                      : zid.startsWith('fishery_')
                        ? 'fishery'
                        : zid.startsWith('tavern_')
                          ? 'tavern'
                          : zid.startsWith('brewery_')
                            ? 'brewery'
                            : zid.startsWith('cottage_')
                              ? 'cottage'
                              : 'house';

      let nearestTown: TownInfo | undefined;
      let bestDist = 26;
      for (const t of this.towns) {
        const d = Math.hypot(t.tx - this.currentZone.returnTx, t.ty - this.currentZone.returnTy);
        if (d < bestDist) {
          bestDist = d;
          nearestTown = t;
        }
      }
      const fallbackFaction: FactionId = nearestTown ? this.getTownFaction(nearestTown) : 'hearthwardens';
      if (isVillageBuilding) {
        return {
          isOwned: true,
          isPlayerChest: false,
          factionId: fallbackFaction,
          ownerLabel: nearestTown ? nearestTown.name : this.currentZone.name,
          buildingKind,
        };
      }
      const deeded = this.buildings.find(
        (b) =>
          (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
          Math.hypot(b.anchorTx - this.currentZone.returnTx, b.anchorTy - this.currentZone.returnTy) <= 8
      );
      if (deeded) {
        return {
          isOwned: true,
          isPlayerChest: false,
          factionId: deeded.factionId,
          ownerLabel: deeded.buyerOrTenantName || deeded.townName,
          buildingKind: 'cottage',
        };
      }
      return {
        isOwned: false,
        isPlayerChest: true,
        factionId: fallbackFaction,
        ownerLabel: 'Your Home',
        buildingKind: 'house',
      };
    }

    // Overworld chest
    const isPlayerPlaced = this.tileOverrides.has(`${tx},${ty}`);
    const deeded = this.buildings.find(
      (b) =>
        (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
        Math.hypot(b.anchorTx - tx, b.anchorTy - ty) <= 6
    );
    if (deeded) {
      return {
        isOwned: true,
        isPlayerChest: false,
        factionId: deeded.factionId,
        ownerLabel: deeded.buyerOrTenantName || deeded.townName,
        buildingKind: 'cottage',
      };
    }
    const nearStronghold = this.strongholds.find((s) => Math.hypot(s.tx - tx, s.ty - ty) <= 18);
    if (nearStronghold && isPlayerPlaced) {
      return {
        isOwned: false,
        isPlayerChest: true,
        factionId: 'hearthwardens',
        ownerLabel: nearStronghold.name,
        buildingKind: 'house',
      };
    }
    const nearTown = this.towns.find((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 22);
    if (nearTown && !isPlayerPlaced) {
      return {
        isOwned: true,
        isPlayerChest: false,
        factionId: this.getTownFaction(nearTown),
        ownerLabel: nearTown.name,
        buildingKind: 'cottage',
      };
    }
    return {
      isOwned: false,
      isPlayerChest: isPlayerPlaced || Boolean(nearStronghold),
      factionId: 'hearthwardens',
      ownerLabel: nearStronghold ? nearStronghold.name : isPlayerPlaced ? 'Your Stronghold' : 'Abandoned Cache',
      buildingKind: 'house',
    };
  }

  private isRegularChestOpened(tx: number, ty: number): boolean {
    if (this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      return !!fm?.openedChests?.includes(`${tx},${ty}`);
    }
    return this.openedOverworldChests.has(`${tx},${ty}`);
  }

  private findCrimeWitness(): WorldNPC | null {
    const getTile = (tx: number, ty: number) => this.getTile(tx, ty);
    const fogFactor = this.worldSave.weather === 'fog' ? 0.72 : 1;
    const candidates =
      this.currentZone.kind === 'interior'
        ? this.npcs.filter(
            (n) =>
              !n.dead &&
              !n.recruited &&
              n.faction !== 'patron' &&
              n.insideZoneId === this.currentZone.id &&
              (n.insideFloor ?? 1) === this.currentZone.floor
          )
        : this.npcs.filter(
            (n) => !n.dead && !n.recruited && n.faction !== 'patron' && !n.insideZoneId
          );

    for (const npc of candidates) {
      const params = getNpcVisionParams(npc);
      const look = npc.lookAngle ?? ((npc.facing ?? 1) >= 0 ? 0 : Math.PI);
      const inCone = isPointInVisionCone(
        npc.x,
        npc.y,
        look,
        params.halfAngle,
        params.range * fogFactor,
        this.player.x,
        this.player.y,
        getTile
      );
      if (inCone) return npc;

      const dist = Math.hypot(npc.x - this.player.x, npc.y - this.player.y);
      const noiseRange = this.player.stealthing ? (npc.schedulePhase === 'rest' ? 16 : 26) : 85;
      if (dist <= noiseRange && hasLineOfSight(npc.x, npc.y, this.player.x, this.player.y, getTile)) {
        return npc;
      }
    }
    return null;
  }

  public openRegularChest(tx: number, ty: number): { opened: boolean; key?: string; witnessedBy?: string } {
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const prop = this.getChestPropertyInfo(tx, ty);

    if (prop.isOwned) {
      const witness = this.findCrimeWitness();
      if (witness) {
        witness.lookAngle = Math.atan2(this.player.y - witness.y, this.player.x - witness.x);
        witness.facing = Math.cos(witness.lookAngle) >= 0 ? 1 : -1;
        const jur = this.getSettlementJurisdictionAt(tx, ty);
        if (jur) {
          if (prop.factionId === 'guild') {
            this.character.guildPoints = Math.max(0, this.character.guildPoints - 5);
          }
          const crimeRes = this.recordSettlementCrime(jur.townName, 'theft', {
            witness,
            detail: `Caught opening owned chest in ${prop.ownerLabel}`,
          });
          this.spawnFloatingText(witness.x, witness.y - 24, 'Thief!', '#e05545', 1.2);
          this.spawnFloatingText(
            cx,
            cy - 18,
            `Caught! +${formatCurrency(crimeRes.fineCopper)} bounty (-${crimeRes.repLoss} Rep)`,
            '#e05545',
            1.05
          );
        } else {
          const repLoss = 20;
          this.character.factions[prop.factionId] = (this.character.factions[prop.factionId] ?? 0) - repLoss;
          this.spawnFloatingText(witness.x, witness.y - 24, 'Thief!', '#e05545', 1.2);
          this.callbacks.onChronicle(
            witness.name,
            `Spotted you stealing in ${prop.ownerLabel}! (${FACTION_META[prop.factionId].name} -${repLoss} Standing)`,
            'omen'
          );
        }
        sfx.hit(false);
        this.emitHud();
        return { opened: false, witnessedBy: witness.name };
      }

      const key = this.getChestContainerKey(this.currentZone.id, this.currentZone.floor, tx, ty);
      const hadContainer = this.chestContainers.has(key);
      const container = this.getOrCreateChestContainer(tx, ty, false);
      if (!hadContainer && prop.buildingKind === 'hall' && Math.random() < 0.28) {
        this.tryGrantBlueprintDiscovery();
      }
      if (!hadContainer && (container.items.length > 0 || container.goldCopper > 0)) {
        this.spawnParticles(cx, cy, '#f7d66d', 9, 65);
      }
      sfx.catchFish();
      if (this.callbacks.onOpenChest) {
        this.paused = true;
        this.callbacks.onOpenChest(container.key);
      }
      return { opened: true, key: container.key };
    }

    const container = this.getOrCreateChestContainer(tx, ty, false);
    sfx.catchFish();
    if (this.callbacks.onOpenChest) {
      this.paused = true;
      this.callbacks.onOpenChest(container.key);
    }
    return { opened: true, key: container.key };
  }

  public getChestSession(chestKey: string): {
    key: string;
    title: string;
    containerNoun: string;
    storageHeading: string;
    emptyText: string;
    supportsGearStorage: boolean;
    supportsCoins: boolean;
    ownerLabel: string;
    isOwned: boolean;
    isPlayerChest: boolean;
    isDungeon: boolean;
    goldCopper: number;
    items: Array<{
      id: string;
      name: string;
      count: number;
      freshness?: number;
      weight: number;
      category: string;
    }>;
    weapons: WeaponDef[];
    shields: ShieldDef[];
  } | null {
    const parsed = this.parseChestKey(chestKey);
    const container = this.chestContainers.get(chestKey);
    if (!parsed && !container) return null;

    let isOwned = false;
    let isPlayerChest = true;
    let ownerLabel = 'Storage';
    let isDungeon = false;
    let tile: TileType | undefined;
    if (parsed) {
      tile =
        parsed.zoneId === this.currentZone.id && parsed.floor === this.currentZone.floor
          ? this.getTile(parsed.tx, parsed.ty)
          : undefined;
      isDungeon =
        tile === 'dungeon_chest' ||
        parsed.zoneId.startsWith('crypt_') ||
        parsed.zoneId.startsWith('quarry_') ||
        parsed.zoneId.startsWith('dungeon_');
      if (isDungeon) {
        isOwned = false;
        isPlayerChest = false;
        ownerLabel = `Crypt Floor ${Math.max(1, parsed.floor)}`;
      } else if (parsed.zoneId === this.currentZone.id && parsed.floor === this.currentZone.floor) {
        const prop = this.getChestPropertyInfo(parsed.tx, parsed.ty);
        isOwned = prop.isOwned;
        isPlayerChest = prop.isPlayerChest;
        ownerLabel = prop.ownerLabel;
      }
    }

    const activeContainer = container ?? (parsed ? this.getOrCreateChestContainer(parsed.tx, parsed.ty, isDungeon) : null);
    if (!activeContainer) return null;

    const cMeta = getStorageContainerMeta(isDungeon ? 'dungeon_chest' : tile);
    const title = isDungeon
      ? 'Crypt Chest'
      : isPlayerChest
        ? `Your ${cMeta.noun}`
        : isOwned
          ? `${ownerLabel} ${cMeta.noun}`
          : tile === 'chest' || !tile
            ? 'Supply Chest'
            : cMeta.noun;

    return {
      key: activeContainer.key,
      title,
      containerNoun: cMeta.noun,
      storageHeading: cMeta.storageHeading,
      emptyText: cMeta.emptyText,
      supportsGearStorage: cMeta.supportsGearStorage,
      supportsCoins: cMeta.supportsCoins,
      ownerLabel,
      isOwned,
      isPlayerChest,
      isDungeon,
      goldCopper: activeContainer.goldCopper,
      items: activeContainer.items
        .filter((it) => it.count > 0 && Boolean(ITEM_CATALOG[it.id]))
        .map((it) => {
          const def = ITEM_CATALOG[it.id];
          return {
            id: it.id,
            name: def.name,
            count: it.count,
            freshness: def.perishDays ? (it.freshness ?? 100) : undefined,
            weight: getItemWeight({ ...def, count: 1 }),
            category: def.category,
          };
        }),
      weapons: (activeContainer.weapons ?? []).map((w) => ({ ...w })),
      shields: (activeContainer.shields ?? []).map((s) => ({ ...s })),
    };
  }

  public transferChestToPlayer(
    chestKey: string,
    itemId: string,
    requestedCount: number
  ): { ok: boolean; moved: number; message: string } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, moved: 0, message: 'Chest is no longer available.' };
    const idx = container.items.findIndex((it) => it.id === itemId && it.count > 0);
    if (idx === -1) return { ok: false, moved: 0, message: 'Item not found in chest.' };
    const entry = container.items[idx];
    const def = ITEM_CATALOG[itemId];
    if (!def) return { ok: false, moved: 0, message: 'Unknown item.' };
    const take = Math.max(1, Math.min(Math.floor(requestedCount), entry.count));
    const alreadyInPack = this.character.inventory.some((i) => i.id === itemId && i.count > 0);
    if (!alreadyInPack && !canFitItemInPack(this.character, itemId)) {
      return { ok: false, moved: 0, message: 'Backpack is full — clear space first.' };
    }
    this.addItem(itemId, take, entry.freshness);
    entry.count -= take;
    if (entry.count <= 0) {
      container.items.splice(idx, 1);
    }
    const parsed = this.parseChestKey(chestKey);
    if (parsed && parsed.zoneId === this.currentZone.id && parsed.floor === this.currentZone.floor) {
      this.markChestTouched(parsed.tx, parsed.ty, this.currentZone.kind === 'dungeon');
    }
    sfx.catchFish();
    this.emitHud();
    return { ok: true, moved: take, message: `Took ${take}x ${def.name}.` };
  }

  public transferPlayerToChest(
    chestKey: string,
    itemId: string,
    requestedCount: number
  ): { ok: boolean; moved: number; message: string } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, moved: 0, message: 'Chest is no longer available.' };
    const invItem = this.character.inventory.find((i) => i.id === itemId && i.count > 0);
    if (!invItem) return { ok: false, moved: 0, message: 'Item not found in your pack.' };
    const def = ITEM_CATALOG[itemId];
    if (!def) return { ok: false, moved: 0, message: 'Unknown item.' };
    const give = Math.max(1, Math.min(Math.floor(requestedCount), invItem.count));
    const incomingFresh = def.perishDays ? (invItem.freshness ?? 100) : undefined;
    if (!this.consumeItem(itemId, give)) {
      return { ok: false, moved: 0, message: 'Not enough items in pack.' };
    }

    const existing = container.items.find((it) => it.id === itemId);
    if (existing) {
      if (def.perishDays) {
        const curFresh = existing.freshness ?? 100;
        const addFresh = incomingFresh ?? 100;
        const total = existing.count + give;
        existing.freshness = Math.min(100, Math.round((curFresh * existing.count + addFresh * give) / total));
      }
      existing.count += give;
    } else {
      container.items.push({
        id: itemId,
        count: give,
        ...(def.perishDays ? { freshness: incomingFresh ?? 100 } : {}),
      });
    }
    sfx.build();
    this.emitHud();
    return { ok: true, moved: give, message: `Stored ${give}x ${def.name}.` };
  }

  public transferAllChestToPlayer(chestKey: string): {
    ok: boolean;
    itemsMoved: number;
    copperMoved: number;
    message: string;
  } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, itemsMoved: 0, copperMoved: 0, message: 'Chest unavailable.' };
    let copperMoved = 0;
    if (container.goldCopper > 0) {
      copperMoved = container.goldCopper;
      this.character.gold += copperMoved;
      container.goldCopper = 0;
    }
    let itemsMoved = 0;
    let packBlocked = false;
    for (const entry of [...container.items]) {
      const res = this.transferChestToPlayer(chestKey, entry.id, entry.count);
      if (res.ok) {
        itemsMoved += res.moved;
      } else {
        packBlocked = true;
      }
    }
    const parsed = this.parseChestKey(chestKey);
    if (parsed && parsed.zoneId === this.currentZone.id && parsed.floor === this.currentZone.floor) {
      this.markChestTouched(parsed.tx, parsed.ty, this.currentZone.kind === 'dungeon');
    }
    this.emitHud();
    if (itemsMoved === 0 && copperMoved === 0) {
      return {
        ok: false,
        itemsMoved: 0,
        copperMoved: 0,
        message: packBlocked ? 'Backpack is full — clear space first.' : 'Chest is already empty.',
      };
    }
    return {
      ok: true,
      itemsMoved,
      copperMoved,
      message: packBlocked ? 'Took what fit in your backpack; some items remain in the chest.' : 'Cleared chest into your backpack.',
    };
  }

  public transferChestCoin(
    chestKey: string,
    direction: 'take' | 'store',
    copperAmount: number
  ): { ok: boolean; moved: number; message: string } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, moved: 0, message: 'Chest unavailable.' };
    const req = Math.max(0, Math.floor(copperAmount));
    if (req <= 0) return { ok: false, moved: 0, message: 'Enter an amount.' };
    if (direction === 'take') {
      const amt = Math.min(req, container.goldCopper);
      if (amt <= 0) return { ok: false, moved: 0, message: 'No coin left in chest.' };
      container.goldCopper -= amt;
      this.character.gold += amt;
      sfx.catchFish();
      this.emitHud();
      return { ok: true, moved: amt, message: 'Withdrew coin from chest.' };
    }
    const amt = Math.min(req, this.character.gold);
    if (amt <= 0) return { ok: false, moved: 0, message: 'No coin in purse to deposit.' };
    this.character.gold -= amt;
    container.goldCopper += amt;
    sfx.build();
    this.emitHud();
    return { ok: true, moved: amt, message: 'Deposited coin into storage.' };
  }

  public transferPlayerGearToChest(
    chestKey: string,
    gearKind: 'weapon' | 'shield',
    gearId: string
  ): { ok: boolean; message: string } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, message: 'Storage container unavailable.' };
    if (gearKind === 'weapon') {
      if (isWeaponEquipped(this.character, gearId)) {
        return { ok: false, message: 'Unequip this weapon before storing it.' };
      }
      const idx = this.character.weapons.findIndex((w) => w.id === gearId);
      if (idx === -1) return { ok: false, message: 'Weapon not found in pack.' };
      const [removed] = this.character.weapons.splice(idx, 1);
      if (!container.weapons) container.weapons = [];
      container.weapons.push({ ...removed, sprite: [...removed.sprite] });
      sfx.build();
      this.emitHud();
      return { ok: true, message: `Stored ${removed.name}.` };
    }
    if (this.character.equippedShieldId === gearId) {
      return { ok: false, message: 'Unequip this shield before storing it.' };
    }
    const idx = this.character.shields.findIndex((s) => s.id === gearId);
    if (idx === -1) return { ok: false, message: 'Shield not found in pack.' };
    const [removed] = this.character.shields.splice(idx, 1);
    if (!container.shields) container.shields = [];
    container.shields.push({ ...removed, sprite: [...removed.sprite] });
    sfx.build();
    this.emitHud();
    return { ok: true, message: `Stored ${removed.name}.` };
  }

  public transferChestGearToPlayer(
    chestKey: string,
    gearKind: 'weapon' | 'shield',
    gearId: string
  ): { ok: boolean; message: string } {
    const container = this.chestContainers.get(chestKey);
    if (!container) return { ok: false, message: 'Storage container unavailable.' };
    if (gearKind === 'weapon') {
      const list = container.weapons ?? [];
      const idx = list.findIndex((w) => w.id === gearId);
      if (idx === -1) return { ok: false, message: 'Weapon not found in storage.' };
      const target = list[idx];
      const sz = getWeaponGridSize(target.kind, isTwoHandedWeapon(target));
      if (!canFitRectInPack(this.character, sz.w, sz.h)) {
        return { ok: false, message: 'Backpack is full — clear room first.' };
      }
      const [taken] = list.splice(idx, 1);
      this.character.weapons.push({ ...taken, sprite: [...taken.sprite] });
      sfx.catchFish();
      this.emitHud();
      return { ok: true, message: `Took ${taken.name}.` };
    }
    const list = container.shields ?? [];
    const idx = list.findIndex((s) => s.id === gearId);
    if (idx === -1) return { ok: false, message: 'Shield not found in storage.' };
    if (!canFitRectInPack(this.character, 2, 2)) {
      return { ok: false, message: 'Backpack is full — clear room first.' };
    }
    const [taken] = list.splice(idx, 1);
    this.character.shields.push({ ...taken, sprite: [...taken.sprite] });
    sfx.catchFish();
    this.emitHud();
    return { ok: true, message: `Took ${taken.name}.` };
  }

  // ---------------- STRONGHOLD BANNERS, CRESTS, PLAYER FACTION & LAND CLAIMS ----------------

  private ensureStrongholdDefaults(marker: StrongholdMarker, regionId: RegionId = this.activeRegionId): StrongholdMarker {
    const rId = marker.regionId ?? regionId;
    marker.regionId = rId;
    if (!marker.claimBounds) {
      marker.claimBounds = computeStrongholdClaimBounds(
        marker.tx,
        marker.ty,
        rId,
        this.towns,
        this.worldStore?.monsterSettlements ?? []
      );
    }
    const pf = this.worldSave.playerFaction;
    if (!marker.crest) {
      marker.crest = pf?.crest ? { ...pf.crest } : createDefaultBannerCrest();
    }
    if (pf) {
      marker.factionId = pf.id;
      marker.factionName = pf.name;
      if (pf.motto) marker.motto = pf.motto;
    }
    if (marker.foundedDay === undefined) {
      marker.foundedDay = this.worldSave.day;
    }
    return marker;
  }

  public isTileClaimedByPlayer(tx: number, ty: number): StrongholdMarker | null {
    for (const sh of this.strongholds) {
      if (sh.claimBounds) {
        if (isTileInClaimBounds(tx, ty, sh.claimBounds)) return sh;
      } else if (Math.hypot(sh.tx - tx, sh.ty - ty) <= 12) {
        return sh;
      }
    }
    return null;
  }

  public openStrongholdBannerAt(tx: number, ty: number) {
    let marker = this.strongholds.find((s) => s.tx === tx && s.ty === ty);
    if (!marker) {
      marker = this.ensureStrongholdDefaults(
        {
          id: `sh_${tx}_${ty}_${Date.now().toString(36)}`,
          name: `Stronghold #${this.strongholds.length + 1}`,
          tx,
          ty,
          foundedDay: this.worldSave.day,
        },
        this.activeRegionId
      );
      this.strongholds.push(marker);
    } else {
      this.ensureStrongholdDefaults(marker, this.activeRegionId);
    }
    this.paused = true;
    this.callbacks.onOpenStrongholdBanner?.({
      ...marker,
      crest: marker.crest ? { ...marker.crest } : undefined,
      claimBounds: marker.claimBounds ? { ...marker.claimBounds } : undefined,
    });
  }

  public updateStrongholdConfig(
    id: string,
    opts: { name?: string; crest?: BannerCrest; setRespawnDefault?: boolean }
  ): StrongholdMarker | null {
    const marker = this.strongholds.find((s) => s.id === id);
    if (!marker) return null;
    this.ensureStrongholdDefaults(marker, this.activeRegionId);

    if (opts.name !== undefined) {
      const clean = opts.name.trim().slice(0, 28);
      if (clean) {
        marker.name = clean;
      }
    }
    if (opts.crest) {
      marker.crest = { ...opts.crest };
      if (this.worldSave.playerFaction) {
        this.worldSave.playerFaction.crest = { ...opts.crest };
        for (const sh of this.strongholds) {
          sh.crest = { ...opts.crest };
        }
        if (this.worldSave.regions) {
          for (const rs of Object.values(this.worldSave.regions)) {
            if (!rs?.strongholds) continue;
            for (const sh of rs.strongholds) {
              sh.crest = { ...opts.crest };
            }
          }
        }
        for (const boat of this.boats) {
          if (boat.ownerId === this.character.id) {
            boat.hullColor = opts.crest.primaryColor;
          }
        }
      }
    }
    if (opts.setRespawnDefault !== undefined) {
      for (const sh of this.strongholds) {
        sh.isRespawnDefault = sh.id === id ? opts.setRespawnDefault : false;
      }
      if (this.worldSave.regions) {
        for (const rs of Object.values(this.worldSave.regions)) {
          if (!rs?.strongholds) continue;
          for (const sh of rs.strongholds) {
            sh.isRespawnDefault = sh.id === id ? opts.setRespawnDefault : false;
          }
        }
      }
    }

    this.spawnFloatingText(marker.tx * TILE_SIZE + 16, marker.ty * TILE_SIZE - 14, `★ ${marker.name} Updated`, '#f7d66d', 1.05);
    this.emitHud();
    return { ...marker };
  }

  public foundOrUpdatePlayerFaction(opts: {
    name: string;
    motto?: string;
    crest: BannerCrest;
    capitalStrongholdId?: string;
  }): PlayerFactionProfile | null {
    const cleanName = opts.name.trim().slice(0, 32);
    if (!cleanName) return null;
    const cleanMotto = (opts.motto ?? '').trim().slice(0, 64);
    const existing = this.worldSave.playerFaction;
    const isNew = !existing;
    const profile: PlayerFactionProfile = {
      id: existing?.id ?? `pf_${Date.now().toString(36)}`,
      name: cleanName,
      motto: cleanMotto || undefined,
      crest: { ...opts.crest },
      foundedDay: existing?.foundedDay ?? this.worldSave.day,
      capitalStrongholdId: opts.capitalStrongholdId ?? existing?.capitalStrongholdId ?? this.strongholds[0]?.id,
    };
    this.worldSave.playerFaction = profile;

    for (const sh of this.strongholds) {
      sh.factionId = profile.id;
      sh.factionName = profile.name;
      sh.motto = profile.motto;
      sh.crest = { ...profile.crest };
      this.ensureStrongholdDefaults(sh, this.activeRegionId);
    }
    if (this.worldSave.regions) {
      for (const rs of Object.values(this.worldSave.regions)) {
        if (!rs?.strongholds) continue;
        for (const sh of rs.strongholds) {
          sh.factionId = profile.id;
          sh.factionName = profile.name;
          sh.motto = profile.motto;
          sh.crest = { ...profile.crest };
        }
      }
    }
    for (const boat of this.boats) {
      if (boat.ownerId === this.character.id) {
        boat.hullColor = profile.crest.primaryColor;
      }
    }

    const cap = this.strongholds.find((s) => s.id === profile.capitalStrongholdId) ?? this.strongholds[0];
    if (cap) {
      this.spawnParticles(cap.tx * TILE_SIZE + 16, cap.ty * TILE_SIZE + 16, profile.crest.secondaryColor, 16, 95);
      this.spawnFloatingText(cap.tx * TILE_SIZE + 16, cap.ty * TILE_SIZE - 18, `Banner of ${profile.name}!`, profile.crest.secondaryColor, 1.2);
    }
    sfx.levelUp();
    this.callbacks.onChronicle(
      'Faction Charter',
      isNew
        ? `Founded your own faction: ${profile.name}! All planted Stronghold Banners now fly your crest and guard your claimed frontier plots.`
        : `Updated faction charter for ${profile.name}.`,
      'god'
    );
    this.emitHud();
    return { ...profile, crest: { ...profile.crest } };
  }

  public renameStronghold(id: string, name: string) {
    const clean = name.trim().slice(0, 28);
    if (!clean) return;
    const marker = this.strongholds.find((s) => s.id === id);
    if (!marker) return;
    marker.name = clean;
    this.spawnFloatingText(marker.tx * TILE_SIZE + 16, marker.ty * TILE_SIZE - 14, `★ ${clean}`, '#f7d66d', 1.1);
    this.callbacks.onChronicle('Stronghold Banner', `Renamed stronghold banner to "${clean}".`, 'system');
    this.emitHud();
  }

  public rallyColonistsToStronghold(id: string) {
    const marker = this.strongholds.find((s) => s.id === id);
    if (!marker) return;
    const bx = marker.tx * TILE_SIZE + 16;
    const by = marker.ty * TILE_SIZE + 16;
    this.colonists.forEach((col, idx) => {
      const ang = (idx * 1.35) % (Math.PI * 2);
      col.x = bx + Math.cos(ang) * 44;
      col.y = by + Math.sin(ang) * 44;
    });
    sfx.duskBell();
    this.spawnParticles(bx, by, '#f7d66d', 14, 90);
    this.spawnFloatingText(bx, by - 20, `${this.colonists.length} Allies Rallied!`, '#63e6be', 1.1);
    this.callbacks.onChronicle('Stronghold Rally', `Allies rallied to ${marker.name} banner.`, 'system');
    this.emitHud();
  }

  private getTownFaction(town: TownInfo): FactionId {
    if (town.kind === 'guild_citadel') return 'guild';
    if (town.kind === 'marsh_haven') return 'ashen_order';
    return 'hearthwardens';
  }

  public openDeedSignAt(signTx: number, signTy: number) {
    let nearestTown: TownInfo | null = null;
    let bestTownDist = 28;
    for (const t of this.towns) {
      const d = Math.hypot(t.tx - signTx, t.ty - signTy);
      if (d < bestTownDist) {
        bestTownDist = d;
        nearestTown = t;
      }
    }
    const townName = nearestTown ? nearestTown.name : 'Frontier Homestead';
    const factionId: FactionId = nearestTown ? this.getTownFaction(nearestTown) : 'hearthwardens';

    let existing = this.buildings.find((b) => b.signTx === signTx && b.signTy === signTy);
    if (!existing) {
      // Inspect nearby walls/floors/roofs/furnishings/doors to appraise built home size
      let count = 0;
      let floors = 1;
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const tile = this.getTile(signTx + dx, signTy + dy);
          if (
            tile === 'wood_wall' ||
            tile === 'stone_wall' ||
            tile === 'brick_wall' ||
            tile === 'wood_roof' ||
            tile === 'stone_roof' ||
            tile === 'wood_floor' ||
            tile === 'stone_floor' ||
            tile === 'door' ||
            tile === 'bedroll' ||
            tile === 'bed' ||
            tile === 'wood_table' ||
            tile === 'torch_post' ||
            tile === 'candelabra' ||
            tile === 'woven_rug' ||
            tile === 'rush_mat' ||
            tile === 'pelt_mat' ||
            tile === 'oak_bench' ||
            tile === 'bookshelf' ||
            tile === 'salting_barrel' ||
            tile === 'smoke_rack' ||
            tile === 'drying_rack' ||
            tile === 'market_stall' ||
            tile === 'apothecary_bench' ||
            tile === 'weapon_rack' ||
            tile === 'carpenter_bench' ||
            tile === 'mason_bench' ||
            tile === 'loom_bench' ||
            tile === 'brewing_vat' ||
            tile === 'apiary' ||
            tile === 'oak_stool' ||
            tile === 'cupboard' ||
            tile === 'iron_lantern' ||
            tile === 'tanning_vat' ||
            tile === 'grain_sacks' ||
            tile === 'butcher_block'
          ) {
            count += 1;
          }
          if (tile === 'door') {
            const info = this.getBuildingInfoForDoor(signTx + dx, signTy + dy);
            let f = 2;
            while (this.interiorMaps.has(`${info.zoneId}:${f}`)) {
              floors = Math.max(floors, f);
              f += 1;
            }
          }
        }
      }
      const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
      const demandMult = econMap[townName]?.housingDemand ?? 1;
      const appraised = Math.max(4000, Math.round((count * 500 + floors * 2800) * demandMult));
      existing = {
        id: `bld_${signTx}_${signTy}`,
        townName,
        factionId,
        anchorTx: signTx,
        anchorTy: signTy,
        signTx,
        signTy,
        tileCount: count,
        floors,
        mode: 'unlisted',
        priceGold: appraised,
        rentPerDay: Math.max(1200, Math.round(appraised * 0.22)),
      };
      this.buildings.push(existing);
    }

    this.paused = true;
    this.callbacks.onOpenDeedSign?.(existing, townName, factionId);
  }

  public updateBuildingListing(
    buildingId: string,
    mode: VillageBuilding['mode'],
    priceGold: number,
    rentPerDay: number
  ) {
    const b = this.buildings.find((x) => x.id === buildingId);
    if (!b) return;
    b.priceGold = Math.max(1500, Math.round(priceGold));
    b.rentPerDay = Math.max(500, Math.round(rentPerDay));
    b.mode = mode;

    if (mode === 'donated') {
      this.character.factions[b.factionId] = (this.character.factions[b.factionId] ?? 0) + 25;
      if (b.factionId === 'guild') this.character.guildPoints += 15;
      sfx.levelUp();
      this.callbacks.onChronicle(
        `${b.townName} Elder`,
        `Your generous home donation raised ${FACTION_META[b.factionId].name} standing by +25!`,
        'npc'
      );
    } else if (mode === 'for_sale' || mode === 'for_rent') {
      sfx.build();
      this.callbacks.onChronicle(
        'Deed Posted',
        `Listed ${b.townName} home ${mode === 'for_sale' ? `For Sale (${formatCurrency(b.priceGold)})` : `For Rent (${formatCurrency(b.rentPerDay)}/day)`}. Nearby villagers will inspect the sign.`,
        'system'
      );
    }
    this.invalidateHomeStatusCache();
    this.characterRevision += 1;
    this.emitHud();
  }

  // ---------------- VILLAGER ASSAULT / MURDER & SCRIPTED TRIALS ----------------

  public damageNpc(npc: WorldNPC, dmg: number, isCrit: boolean) {
    if (npc.dead || npc.recruited || npc.faction === 'patron') return;
    if (npc.hp === undefined) npc.hp = npc.isElder ? 160 : 90;
    if (npc.maxHp === undefined) npc.maxHp = npc.isElder ? 160 : 90;

    // Non-lethal Honor Duel resolution — zero crime or faction penalty!
    if (this.activeDuel && this.activeDuel.npcId === npc.id) {
      npc.hp = Math.max(1, npc.hp - dmg);
      npc.hitFlash = 0.22;
      sfx.hit(isCrit);
      this.spawnParticles(npc.x, npc.y, '#f7d66d', 7, 75);
      this.spawnFloatingText(npc.x, npc.y - 18, `-${dmg}`, '#f7d66d', 1.05);
      const yieldHp = Math.max(8, Math.round(npc.maxHp * 0.14));
      if (npc.hp <= yieldHp) {
        this.finishNpcDuel('player');
      }
      this.emitHud();
      return;
    }

    npc.hp -= dmg;
    npc.hitFlash = 0.22;
    sfx.hit(isCrit);
    this.spawnParticles(npc.x, npc.y, '#a62b2b', 9, 90);
    this.spawnFloatingText(npc.x, npc.y - 18, `-${dmg}`, '#e05545', 1.1);
    const rel = this.getNpcRelationship(npc);
    rel.affinity = Math.max(-100, rel.affinity - 30);
    rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);

    const npcTx = Math.floor(npc.x / TILE_SIZE);
    const npcTy = Math.floor(npc.y / TILE_SIZE);
    const jurName =
      npc.townName ||
      this.getSettlementJurisdictionAt(npcTx, npcTy)?.townName ||
      this.towns[0]?.name ||
      'Oakhaven Guildhall';

    if (npc.hp <= 0) {
      npc.hp = 0;
      npc.dead = true;
      const c = this.ensureWorldConsequences();
      c.innocentsSlain += 1;
      this.spawnDrop(npc.x, npc.y, 'gold_coin', 1500);
      this.spawnDrop(npc.x, npc.y, 'bread', 1);
      this.recordSettlementCrime(jurName, 'murder', {
        detail: `Slaying of ${npc.name}`,
        victim: npc,
        triggerImmediateTrial: true,
      });
    } else {
      const assaultRes = this.recordSettlementCrime(jurName, 'assault', {
        detail: `Assaulted ${npc.name}`,
        victim: npc,
      });
      this.spawnFloatingText(
        npc.x,
        npc.y - 32,
        `Assault! +${formatCurrency(assaultRes.fineCopper)} (-${assaultRes.repLoss} Rep)`,
        '#f29d38',
        0.95
      );
    }
    this.emitHud();
  }

  private isNpcResidentOfTown(npc: WorldNPC, town: TownInfo): boolean {
    if (npc.faction === 'patron') return false;
    if (npc.townName) return npc.townName === town.name;
    const refTx = npc.homeTx ?? npc.workTx ?? Math.floor(npc.x / TILE_SIZE);
    const refTy = npc.homeTy ?? npc.workTy ?? Math.floor(npc.y / TILE_SIZE);
    return Math.hypot(town.tx - refTx, town.ty - refTy) <= 34;
  }

  public triggerSettlementTrial(
    townName: string,
    opts: { crime: SettlementCrimeType; victim?: WorldNPC; summary?: string; witnessCount?: number }
  ) {
    const charter = getSettlementLawCharter(townName);
    const warren = this.worldStore.monsterSettlements.find((w) => w.name === townName);
    const town: TownInfo = warren
      ? { name: warren.name, tx: warren.tx, ty: warren.ty, kind: 'outpost' }
      : this.towns.find((t) => t.name === townName) ??
        this.towns[0] ?? { name: townName, tx: 12, ty: 20, kind: 'guild_citadel' };

    if (this.currentZone.kind !== 'overworld') {
      this.exitToOverworld();
    }

    const elder = this.npcs.find(
      (n) => !n.dead && !n.recruited && n.isElder && this.isNpcResidentOfTown(n, town)
    );
    const elderName = elder
      ? elder.name
      : warren
        ? warren.chiefName
        : `${town.name.split(' ')[0]} ${charter.magistrateTitle}`;
    const elderSprite = elder ? elder.spriteKey : 'guildmaster';

    const centerX = town.tx * TILE_SIZE + 16;
    const centerY = town.ty * TILE_SIZE + 16;
    let witnessCount = opts.witnessCount ?? 0;
    this.npcs.forEach((n, idx) => {
      if (n.dead || n.recruited || !this.isNpcResidentOfTown(n, town)) return;
      n.insideZoneId = undefined;
      n.insideFloor = undefined;
      witnessCount += 1;
      if (n.isElder) {
        const elderSpot = this.worldStore.findNearestWalkableTile(town.tx, town.ty, 3, true);
        n.x = elderSpot.tx * TILE_SIZE + 16;
        n.y = elderSpot.ty * TILE_SIZE + 16;
      } else {
        const ang = (idx * 1.1) % (Math.PI * 2);
        const goalTx = Math.round(town.tx + Math.cos(ang) * 2.2);
        const goalTy = Math.round(town.ty + Math.sin(ang) * 1.8);
        const spot = this.worldStore.findNearestWalkableTile(goalTx, goalTy, 4, true);
        n.x = spot.tx * TILE_SIZE + 16;
        n.y = spot.ty * TILE_SIZE + 16;
      }
      n.lookAngle = Math.atan2(centerY + 32 - n.y, centerX - n.x);
      n.facing = Math.cos(n.lookAngle) >= 0 ? 1 : -1;
    });

    const playerSpot = this.worldStore.findNearestWalkableTile(town.tx, town.ty + 1, 3, true);
    this.player.x = playerSpot.tx * TILE_SIZE + 16;
    this.player.y = playerSpot.ty * TILE_SIZE + 16;
    this.camera.x = centerX;
    this.camera.y = centerY;
    this.clearInputs();
    this.paused = true;

    const record = this.ensureSettlementLawRecord(town.name);
    const penalty = computeCrimePenalty(charter, opts.crime);
    const fineGold = Math.max(penalty.fineCopper, record.bountyCopper);
    const isMurder = opts.crime === 'murder';

    this.callbacks.onChronicle(
      'Village Bell',
      `Alarms ring in ${town.name}! You have been hauled before ${elderName} under ${penalty.statuteTitle}.`,
      'omen'
    );
    this.callbacks.onScriptedEvent?.({
      type: 'village_trial',
      townName: town.name,
      factionId: opts.victim?.factionId ?? charter.factionId,
      elderName,
      elderSpriteKey: elderSprite,
      victimName: opts.victim?.name,
      witnessCount: Math.max(1, witnessCount),
      fineGold,
      crimeType: opts.crime,
      statuteTitle: penalty.statuteTitle,
      charterMotto: charter.motto,
      banishDays: charter.banishDays,
      canServeStockade: charter.allowsStockade && !isMurder,
      allowsTrialByCombat: charter.allowsTrialByCombat,
      isMonsterSettlement: Boolean(charter.isMonsterSettlement),
      summary:
        opts.summary ??
        (isMurder && opts.victim
          ? `Watch guards and locals cornered you in ${town.name}'s plaza after the slaying of ${opts.victim.name}. ${elderName} demands judgment under local law.`
          : `Watch guards arrested you in ${town.name} to answer for your outstanding bounty (${formatCurrency(fineGold)}) under the ${penalty.statuteTitle}.`),
    });
  }

  public resolveVillageTrial(
    choice: 'pay_fine' | 'trial_combat' | 'serve_stockade' | 'accept_exile',
    ev: ScriptedEventState
  ) {
    const charter = getSettlementLawCharter(ev.townName);
    const rec = this.ensureSettlementLawRecord(ev.townName);

    if (choice === 'pay_fine') {
      const fine = ev.fineGold ?? Math.max(500, rec.bountyCopper);
      if (this.character.gold >= fine) {
        this.character.gold -= fine;
        rec.bountyCopper = 0;
        rec.banishedUntilDay = 0;
        this.character.factions[ev.factionId] = Math.max(0, this.character.factions[ev.factionId] ?? 0);
        this.callbacks.onChronicle(
          ev.elderName,
          `Accepted ${formatCurrency(fine)} restitution in ${ev.townName}. Your bounty is cleared—keep the peace.`,
          'npc'
        );
        sfx.catchFish();
      }
    } else if (choice === 'serve_stockade') {
      this.worldSave.day += 1;
      this.worldSave.timeOfDay = 0.16;
      this.player.stamina = Math.min(this.character.stats.maxStamina, 40);
      this.player.hunger = Math.max(20, Math.round(this.player.hunger - 24));
      rec.bountyCopper = 0;
      rec.banishedUntilDay = 0;
      this.character.factions[ev.factionId] = Math.max(-10, this.character.factions[ev.factionId] ?? 0);
      this.callbacks.onChronicle(
        ev.elderName,
        `You served a day of hard labor in ${ev.townName}'s stockade. Minor charges and bounty have been wiped clean.`,
        'system'
      );
      this.spawnFloatingText(this.player.x, this.player.y - 26, 'Sentence Served (Day +1)', '#f0cf7b', 1.15);
      sfx.build();
    } else if (choice === 'trial_combat') {
      this.activeTrialTownName = ev.townName;
      const lv = Math.max(2, this.character.stats.level + 2);
      const scale = 1 + (lv - 1) * 0.22;
      this.enemies.push({
        id: `trial_champ_${Date.now()}`,
        kind: charter.isMonsterSettlement ? 'orc_brute' : 'crypt_knight',
        name: charter.isMonsterSettlement
          ? `${ev.townName.split(' ')[0]} Pit Champion`
          : `${ev.elderName.split(' ')[0]}'s Warden`,
        level: lv,
        x: this.player.x + 88,
        y: this.player.y - 24,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: Math.round(135 * scale),
        maxHp: Math.round(135 * scale),
        speed: 82,
        damage: Math.round(22 * scale),
        range: 42,
        attackCooldown: 1,
        windupTimer: 0,
        staggerTimer: 0,
        hitFlash: 0,
        isBoss: true,
      });
      this.callbacks.onChronicle(ev.elderName, `So be it — defeat our champion and ${ev.townName} clears your name!`, 'omen');
      sfx.duskBell();
    } else if (choice === 'accept_exile') {
      const days = ev.banishDays ?? charter.banishDays;
      rec.banishedUntilDay = Math.max(rec.banishedUntilDay, this.worldSave.day + days);
      this.player.x = HEARTH_TX * TILE_SIZE + 16;
      this.player.y = (HEARTH_TY + 4) * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      this.character.factions[ev.factionId] = Math.min(-35, (this.character.factions[ev.factionId] ?? 0) - 25);
      this.callbacks.onChronicle(
        ev.elderName,
        `Banished from ${ev.townName} for ${days} days! Guards will drive you out until Day ${rec.banishedUntilDay} or until restitution is paid.`,
        'omen'
      );
    }
    this.lawArrestCooldown = 28;
    this.emitHud();
  }

  public checkPositiveDecrees() {
    // Only award an Elder Protector Decree & Stipend while physically visiting that town,
    // AFTER genuinely defending THAT specific village (kills near/raiding it or local event/quest),
    // AND while holding clean legal standing there (persisted across save/reloads!).
    if (this.currentZone.kind !== 'overworld') return;
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const conseq = this.ensureWorldConsequences();
    if (!Array.isArray(conseq.decreeAwardedTowns)) conseq.decreeAwardedTowns = [];

    for (const town of this.towns) {
      if (this.triggeredDecrees.has(town.name) || conseq.decreeAwardedTowns.includes(town.name)) {
        continue;
      }
      // Must actually be near/inside this settlement to receive its Elder's proclamation
      if (Math.hypot(town.tx - ptx, town.ty - pty) > 14) continue;

      const fid = this.getTownFaction(town);
      const rep = this.character.factions[fid] ?? 0;
      if (rep < DEFENDER_STIPEND_MIN_REP) continue;

      // Must have ACTUALLY defended this specific village — never grant from unrelated global faction rep!
      const defStatus = getTownDefenseStatus(town.name, conseq);
      if (!hasPlayerDefendedTown(town.name, conseq)) continue;

      // Must not be Wanted, Outlaw, or Banished in this settlement
      const lawRec = this.worldSave.settlementLawState?.[town.name];
      if (lawRec) {
        if (lawRec.bountyCopper >= 100) continue;
        if (lawRec.banishedUntilDay > this.worldSave.day) continue;
      }

      this.triggeredDecrees.add(town.name);
      conseq.decreeAwardedTowns.push(town.name);
      const elder = this.npcs.find((n) => !n.dead && n.isElder && this.isNpcResidentOfTown(n, town));
      const rewardGold = this.isAnimalPlayer() ? 0 : 7500;
      this.character.gold += rewardGold;
      this.paused = true;
      const deedDetail =
        defStatus.eventsOrQuests > 0 && defStatus.kills > 0
          ? `(${defStatus.kills} defense score & ${defStatus.eventsOrQuests} local deed${defStatus.eventsOrQuests === 1 ? '' : 's'})`
          : defStatus.eventsOrQuests > 0
            ? `(${defStatus.eventsOrQuests} local deed${defStatus.eventsOrQuests === 1 ? '' : 's'} resolved)`
            : `(${defStatus.kills} threats driven from our walls)`;
      this.callbacks.onScriptedEvent?.({
        type: 'elder_decree',
        townName: town.name,
        factionId: fid,
        elderName: elder?.name ?? `${town.name.split(' ')[0]} Elder`,
        elderSpriteKey: elder?.spriteKey ?? 'guildmaster',
        rewardGold,
        summary: `For your proven defense of ${town.name} ${deedDetail}, the Elder proclaims you Honored Protector before the townfolk${rewardGold > 0 ? ` and grants a royal stipend of ${formatCurrency(rewardGold)}` : ''}.`,
      });
      break;
    }
  }

  public emitHud() {
    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);
    const nearest =
      this.currentZone.kind === 'overworld' || this.currentZone.kind === 'interior' ? this.getNearestNpc(68) : null;
    const interactTile = this.getNearestInteractTile();
    const eff = this.getEffectiveStats();
    const nearTown =
      this.currentZone.kind === 'overworld'
        ? this.towns.find((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 8)
        : undefined;

    let townHint: string | null = null;
    if (this.currentZone.kind === 'overworld' && !nearTown && this.towns.length > 0) {
      let bestTown = this.towns[0];
      let bestDist = Infinity;
      for (const t of this.towns) {
        const d = Math.hypot(t.tx - tx, t.ty - ty);
        if (d < bestDist) {
          bestDist = d;
          bestTown = t;
        }
      }
      const dx = bestTown.tx - tx;
      const dy = bestTown.ty - ty;
      const ns = Math.abs(dy) > Math.abs(dx) * 0.45 ? (dy < 0 ? 'N' : 'S') : '';
      const ew = Math.abs(dx) > Math.abs(dy) * 0.45 ? (dx > 0 ? 'E' : 'W') : '';
      townHint = `${bestTown.name.split(' ')[0]} ${ns}${ew} (${Math.round(bestDist)}m)`;
    }

    const zoneLabel =
      this.currentZone.kind === 'interior'
        ? `${this.currentZone.name} ${this.currentZone.floor}F`
        : this.currentZone.kind === 'dungeon'
          ? `${this.currentZone.name} B${this.currentZone.floor}`
          : null;

    const nearStronghold =
      this.currentZone.kind === 'overworld'
        ? this.isTileClaimedByPlayer(tx, ty) ??
          this.strongholds.find((s) => Math.hypot(s.tx - tx, s.ty - ty) <= 18)
        : undefined;
    const activeBoatObj =
      this.currentZone.kind === 'overworld' && this.activeBoatId
        ? this.boats.find((b) => b.id === this.activeBoatId) ?? null
        : null;
    const nearBoatObj =
      this.currentZone.kind === 'overworld' && !activeBoatObj && this.nearestBoatId
        ? this.boats.find((b) => b.id === this.nearestBoatId) ?? null
        : null;
    const nearWarren =
      this.currentZone.kind === 'overworld'
        ? this.worldStore.monsterSettlements.find((w) => Math.hypot(w.tx - tx, w.ty - ty) <= 11)
        : undefined;
    let monsterTownHint: string | null = null;
    if (this.currentZone.kind === 'overworld' && !nearWarren && this.worldStore.monsterSettlements.length > 0) {
      const w = this.worldStore.monsterSettlements[0];
      const wDist = Math.round(Math.hypot(w.tx - tx, w.ty - ty));
      const wDir = formatCompassDirection(w.tx - tx, w.ty - ty);
      monsterTownHint = `${w.name} ${wDir} (${wDist}m)`;
    }

    // Active nearby boss bar (prioritize Demon King Malgorth, then Abyssal Lieutenant, then closest boss <= 18 tiles)
    const demonKingMob = this.enemies.find((e) => e.kind === 'demon_king');
    const otherBossMob =
      demonKingMob ??
      this.enemies.find(
        (e) =>
          e.isBoss &&
          Math.hypot(e.x - this.player.x, e.y - this.player.y) <= (e.kind === 'demon_general' ? 26 : 16) * TILE_SIZE
      );
    let activeBoss: HudSnapshot['activeBoss'] = null;
    if (otherBossMob) {
      const dkPhase =
        otherBossMob.kind === 'demon_king'
          ? getDemonKingPhaseInfo(otherBossMob.hp, otherBossMob.maxHp)
          : null;
      activeBoss = {
        name: otherBossMob.name,
        title:
          otherBossMob.bossTitle ??
          (otherBossMob.kind === 'demon_king'
            ? 'Sovereign of the Ashen Eclipse'
            : otherBossMob.kind === 'demon_general'
              ? 'Vanguard of Malgorth'
              : 'Frontier Boss'),
        hp: Math.max(0, Math.ceil(otherBossMob.hp)),
        maxHp: Math.max(1, Math.ceil(otherBossMob.maxHp)),
        phase: dkPhase?.phase,
        phaseLabel: dkPhase?.label,
        barGradient: dkPhase?.barGradient,
        level: otherBossMob.level,
        kind: otherBossMob.kind,
      };
    }

    const activeEv = this.worldSave.activeWorldEvent;
    const evInRegion = activeEv && activeEv.regionId === this.activeRegionId && this.currentZone.kind === 'overworld';
    const eventDistanceTiles = evInRegion ? Math.round(Math.hypot(activeEv.centerTx - tx, activeEv.centerTy - ty)) : null;
    const eventDirection = evInRegion ? formatCompassDirection(activeEv.centerTx - tx, activeEv.centerTy - ty) : null;

    const sideCandidates = this.worldSave.quests.filter((q) => q.category !== 'main' && !q.claimed);
    const trackedQ =
      sideCandidates.find((q) => q.completed) ??
      sideCandidates[0] ??
      null;
    const raceDef = RACES[this.character.race] ?? RACES.human;
    const enc = this.getEncumbranceState();
    const env = this.getEnvironmentSurvivalInfo();
    const regionDef = getRegionDef(this.activeRegionId);
    const homeStatus = this.getPlayerHomeStatus();

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: eff.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.character.stats.maxStamina,
      mana: Math.round(this.player.mana),
      maxMana: eff.maxMana,
      hunger: Math.round(this.player.hunger),
      warmth: Math.round(this.player.warmth),
      level: this.character.stats.level,
      xp: this.character.stats.xp,
      xpToNext: this.character.stats.xpToNext,
      gold: this.character.gold,
      soulShards: this.character.soulShards,
      day: this.worldSave.day,
      season: getSeasonForDay(this.worldSave.day),
      seasonLabel: getSeasonLabel(this.worldSave.day),
      timeOfDay: this.worldSave.timeOfDay,
      phaseLabel: this.getPhase(),
      weather: this.worldSave.weather,
      biomeLabel:
        zoneLabel ??
        (nearWarren
          ? nearWarren.name
          : nearStronghold
            ? `★ ${nearStronghold.name}`
            : nearTown
              ? nearTown.name
              : getBiomeLabel(this.getBiome(tx, ty))),
      coords: { tx, ty },
      stealthing: this.player.stealthing,
      blocking: this.player.blocking,
      activeHotbarIndex: this.activeHotbarIndex,
      enemyCount: this.enemies.length,
      colonistCount: this.colonists.length,
      structuresCount: this.tileOverrides.size,
      killsTotal: this.worldSave.killsTotal,
      nearestNpcName: nearest ? nearest.name : null,
      nearestNpcRole: nearest ? nearest.roleTitle : null,
      nearestStationLabel: interactTile ? interactTile.label : null,
      detectedClass: this.character.specializedClass || detectFightingStyle(this.character.combatStyle),
      skillPoints: this.character.stats.skillPoints,
      guildPoints: this.character.guildPoints ?? 0,
      activeMount: this.character.activeMount,
      townHint: isMonsterRace(this.character.race) ? monsterTownHint ?? townHint : townHint,
      zoneLabel,
      zoneKind: this.currentZone.kind,
      carryWeight: enc.weight,
      carryCapacity: enc.capacity,
      overEncumbered: enc.overEncumbered,
      activeStrongholdName: nearStronghold ? nearStronghold.name : null,
      ambientTemp: env.feelsLikeTemp,
      wetness: env.wetness,
      sheltered: env.sheltered,
      coldResist: env.coldResist,
      isDead: this.isDead,
      activeRegionId: this.activeRegionId,
      regionName: regionDef.name,
      regionSubtitle: regionDef.subtitle,
      regionClimate: regionDef.climate,
      discoveredRegions: [...(this.worldSave.discoveredRegions ?? [this.activeRegionId])],
      snowyTileCount: this.worldStore.getSnowyTileCount(),
      timedAction: this.timedAction ? { ...this.timedAction } : null,
      hasHouse: homeStatus.hasHouse,
      hasBed: homeStatus.hasBed,
      pregnancy: this.worldSave.pregnancy ? { ...this.worldSave.pregnancy } : null,
      pendingAdoption: this.worldSave.pendingAdoption ? { ...this.worldSave.pendingAdoption } : null,
      activeBoss,
      activeWorldEvent: activeEv ? { ...activeEv } : null,
      eventDistanceTiles,
      eventDirection,
      activeMainQuest: null,
      activeTrackedQuest: trackedQ
        ? {
            id: trackedQ.id,
            title: trackedQ.title,
            categoryLabel:
              trackedQ.category === 'bounty'
                ? 'Guild Bounty'
                : trackedQ.category === 'faction'
                  ? 'Faction Commission'
                  : trackedQ.category === 'event'
                    ? 'World Crisis'
                    : 'Side Favor',
            giverName: trackedQ.giverName,
            progress: trackedQ.progress,
            targetCount: trackedQ.targetCount,
            completed: trackedQ.completed,
          }
        : null,
      originKind: getOriginKind(this.character.race),
      isAnimal: this.isAnimalPlayer(),
      heroTitle: getIsekaiHeroTitle(
        this.character.race,
        1,
        this.worldSave.demonKingDefeatedCount ?? 0,
        this.character.stats.level
      ),
      monsterTownHint,
      demonKingDefeatedCount: this.worldSave.demonKingDefeatedCount ?? 0,
      forageCooldown: this.forageCooldown,
      canForageLand: Boolean(raceDef.canForageLand),
      animalDualFavor: this.character.animalDualFavor ? { ...this.character.animalDualFavor } : undefined,
      animalSkillCooldowns: { ...this.animalSkillCooldowns },
      talentPoints: this.isAnimalPlayer() ? 0 : getAvailableTalentPoints(this.character),
      classSkillCooldowns: { ...this.classSkillCooldowns },
      activeClassBuffs: this.getClassTalentBonuses().activeBuffs,
      firstFlameShards: this.character.firstFlameShards
        ? { ...this.character.firstFlameShards }
        : { order: 0, instinct: 0, balance: 0 },
      threefoldEnding: this.worldSave.threefoldEnding ?? this.character.threefoldEnding ?? null,
      consequences: { ...this.ensureWorldConsequences() },
      followerCount: this.colonists.filter((c) => getColonistStance(c) === 'follow_hero').length,
      survivalBuffs: getActiveSurvivalBuffList(this.survivalBuffs),
      demolishMode: this.demolishMode,
      activeLawSettlement: (() => {
        const jur = this.getSettlementJurisdictionAt(tx, ty);
        if (!jur) return null;
        const rec = this.worldSave.settlementLawState?.[jur.townName];
        const tier = getSettlementLegalTier(rec, this.worldSave.day);
        const banishedDaysLeft =
          rec && rec.banishedUntilDay > this.worldSave.day
            ? Math.ceil(rec.banishedUntilDay - this.worldSave.day)
            : 0;
        return {
          townName: jur.townName,
          strictness: jur.charter.strictness,
          bountyCopper: rec?.bountyCopper ?? 0,
          tier,
          banishedDaysLeft,
          isMonsterSettlement: jur.charter.isMonsterSettlement,
          ruleCount: jur.charter.rules.length,
        };
      })(),
      totalRealmBounty: Object.values(this.worldSave.settlementLawState ?? {}).reduce(
        (sum, r) => sum + (r?.bountyCopper ?? 0),
        0
      ),
      activeBoat: activeBoatObj
        ? { id: activeBoatObj.id, name: activeBoatObj.name, kind: activeBoatObj.boatKind }
        : null,
      nearestBoatName: nearBoatObj ? nearBoatObj.name : null,
      playerFaction: this.worldSave.playerFaction
        ? { ...this.worldSave.playerFaction, crest: { ...this.worldSave.playerFaction.crest } }
        : null,
      activeTerritoryName: nearStronghold
        ? nearStronghold.factionName ?? this.worldSave.playerFaction?.name ?? nearStronghold.name
        : null,
      respawnTargets: this.isDead ? this.getRespawnTargets() : undefined,
      characterRevision: this.characterRevision,
      musicTrack: (() => {
        const info = sfx.getCurrentTrackInfo();
        return {
          id: info.id,
          title: info.title,
          subtitle: info.subtitle,
          index: info.index,
          total: info.total,
        };
      })(),
    });
  }

  public draw(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const slot = this.getActiveHotbarSlot();
    const weapon =
      slot && slot.kind === 'weapon'
        ? this.character.weapons.find((w) => w.id === slot.refId)
        : this.character.weapons.find((w) => w.id === this.character.equippedWeaponId);
    const shield = this.character.shields.find((s) => s.id === this.character.equippedShieldId);

    const htx = Math.floor(this.mouse.worldX / TILE_SIZE);
    const hty = Math.floor(this.mouse.worldY / TILE_SIZE);
    let ghostTile: TileType | undefined;
    let showBuildGhost = false;
    let validHover = true;
    let demolishOwned = false;
    let demolishLabel: string | undefined;

    if (this.demolishMode) {
      const distHover = Math.hypot(this.mouse.worldX - this.player.x, this.mouse.worldY - this.player.y);
      const info = this.inspectDemolishTarget(htx, hty);
      if (info.canDemolish && distHover <= 165) {
        validHover = true;
        demolishOwned = info.isPlayerBuilt;
        demolishLabel = info.isPlayerBuilt
          ? `Dismantle ${info.label}`
          : `${info.townName?.split(' ')[0] ?? 'Town'} · Shift+Click`;
      } else {
        validHover = false;
        if (info.canDemolish && distHover > 165) {
          demolishLabel = 'Move closer';
        }
      }
    } else if (slot && slot.kind === 'item') {
      const item = this.character.inventory.find((i) => i.id === slot.itemId);
      if (item?.tileToPlace) {
        ghostTile = item.tileToPlace;
        showBuildGhost = true;
        validHover =
          Math.hypot(this.mouse.worldX - this.player.x, this.mouse.worldY - this.player.y) <= 165 &&
          this.canPlaceStructureAt(htx, hty, item.tileToPlace);
      }
    }

    const isOverworld = this.currentZone.kind === 'overworld';
    const isInterior = this.currentZone.kind === 'interior';
    const fm = this.getActiveFloorMap();
    const renderCacheKey = `${this.currentZone.kind}:${this.currentZone.id}:${this.currentZone.floor}:${canvas.width}:${canvas.height}:${this.player.stealthing}`;
    if (this.simTime - this.renderTargetsRefreshedAt >= 0.1 || renderCacheKey !== this.renderTargetsCacheKey) {
      this.renderTargetsRefreshedAt = this.simTime;
      this.renderTargetsCacheKey = renderCacheKey;
      this.renderNearestNpc = isOverworld || isInterior ? this.getNearestNpc(68) : null;
      this.renderNearestChild = isOverworld ? this.getNearestChild(54) : null;
      this.renderNearestMount = isOverworld ? this.getNearestMount(72, false) : null;
      this.renderNearestAnimal =
        isOverworld && !this.renderNearestNpc ? this.getNearestAnimal(54) : null;
      this.renderNearestStation = this.getNearestInteractTile();
      const npcViewScale = this.player.stealthing ? 0.75 : 0.5;
      const npcViewHalfWidth = (canvas.width / WORLD_RENDER_ZOOM) * npcViewScale + 140;
      const npcViewHalfHeight = (canvas.height / WORLD_RENDER_ZOOM) * npcViewScale + 140;
      this.renderVisibleNpcs = isOverworld
        ? this.npcs.filter(
            (npc) =>
              !npc.insideZoneId &&
              Math.abs(npc.x - this.camera.x) <= npcViewHalfWidth &&
              Math.abs(npc.y - this.camera.y) <= npcViewHalfHeight
          )
        : isInterior
          ? this.npcs.filter(
              (npc) =>
                npc.insideZoneId === this.currentZone.id &&
                (npc.insideFloor ?? 1) === this.currentZone.floor
            )
          : [];
    }
    const nearest = this.renderNearestNpc;
    const nearestMount = this.renderNearestMount;
    const nearestAnimal = this.renderNearestAnimal;
    const interactTile = this.renderNearestStation;
    const eff = this.getEffectiveStats();
    const visibleNpcs = this.renderVisibleNpcs;
    const helmArmor = this.character.armors.find((a) => a.id === this.character.equippedArmor.helm);
    const chestArmor = this.character.armors.find((a) => a.id === this.character.equippedArmor.chest);
    const legsArmor = this.character.armors.find((a) => a.id === this.character.equippedArmor.legs);
    const bootsArmor = this.character.armors.find((a) => a.id === this.character.equippedArmor.boots);
    const beltArmor = this.character.armors.find((a) => a.id === this.character.equippedArmor.belt);
    const offhandWeapon =
      !eff.twoHanded &&
      canDualWieldWeapon(weapon) &&
      !shield &&
      this.character.equippedOffhandWeaponId
        ? this.character.weapons.find((w) => w.id === this.character.equippedOffhandWeaponId)
        : undefined;

    const state: RenderState = {
      time: this.simTime,
      npcInterpolationTime: this.npcRenderInterpolationTime,
      timeOfDay: this.worldSave.timeOfDay,
      weather: this.worldSave.weather,
      regionId: this.activeRegionId,
      zoneKey: isOverworld
        ? `overworld:${this.activeRegionId}:${this.worldStore.seed}`
        : `${this.currentZone.kind}:${this.currentZone.id}:${this.currentZone.floor}:${this.worldStore.seed}`,
      terrainRevision: isOverworld ? this.worldStore.terrainRevision : undefined,
      getTile: (tx, ty) => this.getTile(tx, ty),
      getElevation: isOverworld ? (tx, ty) => this.worldStore.getElevation(tx, ty) : undefined,
      isHillRamp: isOverworld ? (tx, ty) => this.worldStore.isHillRamp(tx, ty) : undefined,
      hasCliffStair: isOverworld ? (tx, ty, dir) => this.worldStore.hasCliffStair(tx, ty, dir) : undefined,
      showHillStairIndicators: this.showHillStairIndicators,
      cliffStairHint:
        isOverworld && this.showHillStairIndicators && this.cliffBumpTimer > 0 && this.cliffBumpStair
          ? { stair: this.cliffBumpStair, alpha: Math.min(1, this.cliffBumpTimer * 1.4) }
          : null,
      tileHp: isOverworld ? this.tileHp : undefined,
      crops: isOverworld ? this.crops : new Map(),
      nodes: this.currentZone.kind === 'dungeon' ? this.getActiveNodes() : undefined,
      nodeMap: isOverworld ? this.worldStore.nodeMap : undefined,
      drops: this.drops,
      npcs: visibleNpcs,
      colonists: isOverworld
        ? this.colonists.filter((c) => !c.insideZoneId)
        : this.colonists.filter(
            (c) =>
              getColonistStance(c) === 'follow_hero' ||
              (this.currentZone.kind === 'interior' && c.insideZoneId === this.currentZone.id)
          ),
      animals: isOverworld ? this.animals : [],
      enemies: this.enemies,
      projectiles: this.projectiles,
      particles: this.particles,
      skillEffects: this.skillEffects,
      floatingTexts: this.floatingTexts,
      remotePlayers: isOverworld ? this.remotePlayers : new Map(),
      strongholds: isOverworld ? this.strongholds : [],
      playerFaction: this.worldSave.playerFaction ?? null,
      caravans: isOverworld ? this.worldSave.caravans ?? [] : [],
      messengerBirds: isOverworld ? this.messengerBirds : [],
      signLabels: isOverworld ? this.signLabels : new Map(),
      player: {
        id: this.character.id,
        name: this.character.name,
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        facingView: this.player.facingView,
        aimAngle: this.player.aimAngle,
        hp: this.player.hp,
        maxHp: eff.maxHp,
        stealthing: this.player.stealthing,
        stealthVisionMult: this.getStealthVisionMult(),
        blocking: this.player.blocking,
        parryWindow: this.player.parryWindow,
        swingTimer: this.player.swingTimer,
        swingDuration: this.player.swingDuration,
        hitFlash: this.player.hitFlash,
        dodgeIframes: this.player.dodgeIframes,
        sprite: this.character.sprite,
        paperDollViews: this.character.paperDollViews,
        race: this.character.race,
        gender: this.character.gender ?? 'male',
        armorSprites: {
          helm: helmArmor?.sprite,
          chest: chestArmor?.sprite,
          legs: legsArmor?.sprite,
          boots: bootsArmor?.sprite,
          belt: beltArmor?.sprite,
        },
        armorDefs: {
          helm: helmArmor,
          chest: chestArmor,
          legs: legsArmor,
          boots: bootsArmor,
          belt: beltArmor,
        },
        weaponSprite: weapon?.sprite ?? NAMED_SPRITES.sword,
        weaponKind: weapon?.kind,
        offhandWeaponSprite: offhandWeapon?.sprite,
        offhandWeaponKind: offhandWeapon?.kind,
        shieldSprite: !eff.twoHanded && shield ? shield.sprite : [],
        activeMount: isOverworld ? this.character.activeMount : 'none',
        walkPhase: this.player.walkPhase,
        isMoving: this.player.isMoving,
        timedAction: this.timedAction ? { ...this.timedAction } : null,
        activeClassBuffIds: Object.keys(this.classBuffTimers),
      },
      camera: this.camera,
      hoverTile: {
        tx: htx,
        ty: hty,
        valid: validHover,
        showBuildGhost,
        ghostTile,
        demolishMode: this.demolishMode,
        demolishOwned,
        demolishLabel,
      },
      nearestNpcId: nearest ? nearest.id : null,
      children: isOverworld ? this.getChildren() : [],
      nearestChildId: this.renderNearestChild ? this.renderNearestChild.id : null,
      activeDuel: this.activeDuel,
      spouseNpcId: this.worldSave.spouseNpcId ?? null,
      mounts: isOverworld ? this.mounts : [],
      nearestMountId: nearestMount ? nearestMount.id : null,
      boats: isOverworld ? this.boats : [],
      activeBoatId: isOverworld ? this.activeBoatId : null,
      nearestBoatId: isOverworld ? this.nearestBoatId : null,
      nearestAnimalId: nearestAnimal ? nearestAnimal.id : null,
      nearestStation: interactTile ? { label: interactTile.label, x: interactTile.x, y: interactTile.y } : null,
      zoneKind: this.currentZone.kind,
      zoneBounds: fm ? { width: fm.width, height: fm.height } : null,
      mountSprites: this.character.mountSprites,
    };

    renderGameWorld(ctx, canvas.width, canvas.height, state);
  }

  // ---------------- WORLD ANIMALS, BED OWNERSHIP, INNS & SETTLEMENT ECONOMY ----------------

  private getDomesticDisplayInfo(kind: AnimalKind, sex: 'male' | 'female', ageStage: 'young' | 'adult'): { name: string; hp: number } {
    if (ageStage === 'young') {
      if (kind === 'cow') return { name: sex === 'male' ? 'Bull Calf' : 'Heifer Calf', hp: 32 };
      if (kind === 'pig') return { name: sex === 'male' ? 'Boar Piglet' : 'Sow Piglet', hp: 22 };
      if (kind === 'sheep') return { name: sex === 'male' ? 'Ram Lamb' : 'Ewe Lamb', hp: 20 };
      return { name: sex === 'male' ? 'Cockerel Chick' : 'Pullet Chick', hp: 10 };
    }
    if (kind === 'cow') return sex === 'male' ? { name: 'Town Bull', hp: 62 } : { name: 'Dairy Cow', hp: 52 };
    if (kind === 'pig') return sex === 'male' ? { name: 'Breeding Boar', hp: 42 } : { name: 'Village Sow', hp: 38 };
    if (kind === 'sheep') return sex === 'male' ? { name: 'Woolly Ram', hp: 36 } : { name: 'Woolly Ewe', hp: 34 };
    return sex === 'male' ? { name: 'Farm Rooster', hp: 18 } : { name: 'Town Hen', hp: 16 };
  }

  private reconcileVillageBreedingPairs() {
    const domesticKinds: AnimalKind[] = ['cow', 'pig', 'sheep', 'chicken'];

    for (const town of this.towns) {
      const fp = this.worldStore.townFootprints.get(town.name);
      const penBounds = fp
        ? { ...fp.penBounds }
        : {
            minTx: town.tx - 12,
            maxTx: town.tx - 9,
            minTy: town.ty + 8,
            maxTy: town.ty + 10,
          };

      // Collect verified dry, walkable pasture tiles strictly inside this settlement's fenced pen
      const dryPenTiles: Array<{ tx: number; ty: number }> = [];
      for (let py = penBounds.minTy; py <= penBounds.maxTy; py++) {
        for (let px = penBounds.minTx; px <= penBounds.maxTx; px++) {
          const tile = this.worldStore.getTile(px, py);
          if (!isTileSolid(tile) && tile !== 'water' && tile !== 'irrigated_trench' && tile !== 'trench') {
            dryPenTiles.push({ tx: px, ty: py });
          }
        }
      }
      if (dryPenTiles.length === 0) {
        dryPenTiles.push({ tx: penBounds.minTx, ty: penBounds.minTy });
      }
      const pickPenTile = (slotIdx: number) => dryPenTiles[slotIdx % dryPenTiles.length];

      domesticKinds.forEach((kind, kindIdx) => {
        const herd = this.animals.filter(
          (a) => !a.dead && a.townOwned && a.townName === town.name && a.kind === kind
        );
        // Always sync penBounds to the active village layout & gently re-home animals displaced from older map layouts
        herd.forEach((a, idx) => {
          if (!a.sex) a.sex = idx % 2 === 0 ? 'female' : 'male';
          if (!a.ageStage) a.ageStage = 'adult';
          a.penBounds = { ...penBounds };
          const atx = Math.floor(a.x / TILE_SIZE);
          const aty = Math.floor(a.y / TILE_SIZE);
          const curTile = this.worldStore.getTile(atx, aty);
          const outsidePen =
            atx < penBounds.minTx ||
            atx > penBounds.maxTx ||
            aty < penBounds.minTy ||
            aty > penBounds.maxTy;
          const badTile =
            isTileSolid(curTile) || curTile === 'water' || curTile === 'irrigated_trench' || curTile === 'trench';
          if (outsidePen || badTile) {
            const spot = pickPenTile(kindIdx * 2 + idx);
            a.x = spot.tx * TILE_SIZE + 16;
            a.y = spot.ty * TILE_SIZE + 16;
            a.homeTx = spot.tx;
            a.homeTy = spot.ty;
            a.vx = 0;
            a.vy = 0;
          }
        });

        const hasMale = herd.some((a) => a.sex === 'male');
        const hasFemale = herd.some((a) => a.sex === 'female');

        if (!hasMale) {
          const info = this.getDomesticDisplayInfo(kind, 'male', 'adult');
          const spot = pickPenTile(kindIdx * 2);
          this.animals.push({
            id: `an_${town.name.replace(/\W+/g, '_')}_${kind}_m_${Date.now().toString(36).slice(-4)}`,
            kind,
            name: info.name,
            sex: 'male',
            ageStage: 'adult',
            breedCooldown: 12 + Math.random() * 14,
            x: spot.tx * TILE_SIZE + 16,
            y: spot.ty * TILE_SIZE + 16,
            z: 0,
            vx: 0,
            vy: 0,
            facing: 1,
            hp: info.hp,
            maxHp: info.hp,
            hitFlash: 0,
            homeTx: spot.tx,
            homeTy: spot.ty,
            penBounds: { ...penBounds },
            townName: town.name,
            townOwned: true,
            produceCooldown: 0,
            wanderTimer: 1 + Math.random() * 3,
            flying: false,
          });
        }
        if (!hasFemale) {
          const info = this.getDomesticDisplayInfo(kind, 'female', 'adult');
          const spot = pickPenTile(kindIdx * 2 + 1);
          this.animals.push({
            id: `an_${town.name.replace(/\W+/g, '_')}_${kind}_f_${Date.now().toString(36).slice(-4)}`,
            kind,
            name: info.name,
            sex: 'female',
            ageStage: 'adult',
            breedCooldown: 12 + Math.random() * 14,
            x: spot.tx * TILE_SIZE + 16,
            y: spot.ty * TILE_SIZE + 16,
            z: 0,
            vx: 0,
            vy: 0,
            facing: -1,
            hp: info.hp,
            maxHp: info.hp,
            hitFlash: 0,
            homeTx: spot.tx,
            homeTy: spot.ty,
            penBounds: { ...penBounds },
            townName: town.name,
            townOwned: true,
            produceCooldown: 0,
            wanderTimer: 1 + Math.random() * 3,
            flying: false,
          });
        }
      });
    }
  }

  private runVillageHusbandryCycle(slaughterExcessImmediately = false) {
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const domesticKinds: AnimalKind[] = ['cow', 'pig', 'sheep', 'chicken'];

    for (const town of this.towns) {
      const settlement = econMap[town.name];
      if (!settlement) continue;

      for (const kind of domesticKinds) {
        const herd = this.animals.filter(
          (a) => !a.dead && a.townOwned && a.townName === town.name && a.kind === kind
        );
        // Protect 1 male (prefer adult, else 1 young) and 1 female (prefer adult, else 1 young)
        const pickProtected = (sex: 'male' | 'female'): WorldAnimal | undefined => {
          const sameSex = herd.filter((a) => a.sex === sex);
          return sameSex.find((a) => a.ageStage !== 'young') ?? sameSex[0];
        };
        const protectedMale = pickProtected('male');
        const protectedFemale = pickProtected('female');

        for (const an of herd) {
          if (an === protectedMale || an === protectedFemale) {
            an.excessSlaughterMarked = false;
            continue;
          }
          // Young offspring grow to adulthood first before being slaughtered as excess meat/hide/wool
          if (an.ageStage === 'young') {
            an.excessSlaughterMarked = false;
            continue;
          }
          an.excessSlaughterMarked = true;

          // Slaughter excess adult if cycle runs autonomously (or distant from farmer)
          const farmerPresent = this.npcs.some(
            (n) =>
              !n.dead &&
              !n.insideZoneId &&
              n.occupation === 'farmer' &&
              n.townName === town.name &&
              Math.hypot(n.x - an.x, n.y - an.y) < 320
          );
          if (slaughterExcessImmediately || !farmerPresent) {
            const carcassId =
              kind === 'cow'
                ? 'beef_carcass'
                : kind === 'sheep'
                  ? 'mutton_carcass'
                  : kind === 'pig'
                    ? 'pork_carcass'
                    : 'fowl_carcass';
            an.dead = true;
            settlement.stock[carcassId] = Math.min(80, (settlement.stock[carcassId] ?? 0) + 1);
            if (kind === 'sheep') {
              settlement.stock.wool = Math.min(80, (settlement.stock.wool ?? 0) + 1);
            } else if (kind === 'cow') {
              settlement.stock.raw_hide = Math.min(80, (settlement.stock.raw_hide ?? 0) + 1);
            } else if (kind === 'chicken') {
              settlement.stock.feathers = Math.min(80, (settlement.stock.feathers ?? 0) + 1);
            }
            if (Math.hypot(an.x - this.player.x, an.y - this.player.y) < 280) {
              this.spawnParticles(an.x, an.y, '#c95149', 6, 32);
              this.spawnFloatingText(
                an.x,
                an.y - 16,
                `Husbandry Cull -> ${ITEM_CATALOG[carcassId]?.name ?? carcassId}`,
                '#e8c49a',
                0.78
              );
            }
          }
        }
      }
    }
    this.animals = this.animals.filter((a) => !a.dead);
  }

  private ensureTownAndWildAnimals() {
    const townsRepresented = new Set(
      this.animals.filter((a) => !a.dead && a.townName).map((a) => a.townName!)
    );
    for (const town of this.towns) {
      const fp = this.worldStore.townFootprints.get(town.name);
      const paddock = fp?.stablesPaddock;
      const mountSlot = paddock?.slots[0] ?? { tx: town.tx + 6, ty: town.ty + 2 };

      // Ensure every settlement with a stablemaster displays its hitched mount INSIDE its real roofed paddock
      const hasTownStableNpc = this.npcs.some(
        (n) => !n.dead && n.occupation === 'stablemaster' && n.townName === town.name
      );
      if (hasTownStableNpc) {
        const legacyProcMount = this.mounts.find(
          (m) => m.ownerId === null && m.id === `stable_proc_${town.tx}_${town.ty}`
        );
        if (legacyProcMount && paddock) {
          const mtx = Math.floor(legacyProcMount.x / TILE_SIZE);
          const mty = Math.floor(legacyProcMount.y / TILE_SIZE);
          if (mtx < paddock.minTx || mtx > paddock.maxTx || mty < paddock.minTy || mty > paddock.maxTy) {
            legacyProcMount.x = mountSlot.tx * TILE_SIZE + 16;
            legacyProcMount.y = mountSlot.ty * TILE_SIZE + 16;
            legacyProcMount.hitched = true;
          }
        }
        const hasMountInPaddock = this.mounts.some((m) => {
          if (m.ownerId !== null) return false;
          const mtx = Math.floor(m.x / TILE_SIZE);
          const mty = Math.floor(m.y / TILE_SIZE);
          if (paddock) {
            return mtx >= paddock.minTx && mtx <= paddock.maxTx && mty >= paddock.minTy && mty <= paddock.maxTy;
          }
          return Math.hypot(m.x - mountSlot.tx * TILE_SIZE, m.y - mountSlot.ty * TILE_SIZE) < TILE_SIZE * 4;
        });
        if (!hasMountInPaddock) {
          this.mounts.push({
            id: `stable_proc_${town.tx}_${town.ty}`,
            mountId: town.kind === 'guild_citadel' ? 'warhorse' : 'ashwood_steed',
            name: town.kind === 'guild_citadel' ? 'Armored Warhorse' : 'Ashwood Steed',
            x: mountSlot.tx * TILE_SIZE + 16,
            y: mountSlot.ty * TILE_SIZE + 16,
            facing: -1,
            hp: town.kind === 'guild_citadel' ? 260 : 160,
            maxHp: town.kind === 'guild_citadel' ? 260 : 160,
            ownerId: null,
            hitched: true,
          });
        }
      }

      // Gently rescue any saved town-owned barn cat stuck on a solid tile from an older layout
      const existingCat = this.animals.find(
        (a) => !a.dead && a.townName === town.name && a.kind === 'cat'
      );
      if (existingCat) {
        const ctx = Math.floor(existingCat.x / TILE_SIZE);
        const cty = Math.floor(existingCat.y / TILE_SIZE);
        if (isTileSolid(this.worldStore.getTile(ctx, cty))) {
          const anchor = fp?.plazaSpots[0] ?? { tx: town.tx, ty: town.ty };
          const safe = this.worldStore.findNearestWalkableTile(anchor.tx, anchor.ty, 4, true);
          existingCat.x = safe.tx * TILE_SIZE + 16;
          existingCat.y = safe.ty * TILE_SIZE + 16;
          existingCat.homeTx = safe.tx;
          existingCat.homeTy = safe.ty;
        }
      }

      if (townsRepresented.has(town.name)) continue;
      townsRepresented.add(town.name);

      const tavernB = fp?.buildings.find((b) => b.kind === 'tavern');
      const storeB = fp?.buildings.find((b) => b.kind === 'storehouse');
      const plazaAnchor = fp?.plazaSpots[0] ?? { tx: town.tx - 1, ty: town.ty + 2 };
      const catAnchor = tavernB ? { tx: tavernB.outsideTx, ty: tavernB.outsideTy } : plazaAnchor;
      const catSpot = this.worldStore.findNearestWalkableTile(catAnchor.tx, catAnchor.ty, 4, true);
      this.animals.push({
        id: `an_${town.name.replace(/\W+/g, '_')}_cat`,
        kind: 'cat',
        name: 'Barn Cat',
        sex: Math.random() < 0.5 ? 'female' : 'male',
        ageStage: 'adult',
        x: catSpot.tx * TILE_SIZE + 16,
        y: catSpot.ty * TILE_SIZE + 16,
        z: 0,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 24,
        maxHp: 24,
        hitFlash: 0,
        homeTx: catSpot.tx,
        homeTy: catSpot.ty,
        townName: town.name,
        townOwned: true,
        wanderTimer: 2,
      });

      const birdAnchor = fp?.plazaSpots[Math.min(1, (fp?.plazaSpots.length ?? 1) - 1)] ?? {
        tx: town.tx + 2,
        ty: town.ty - 2,
      };
      this.animals.push({
        id: `an_${town.name.replace(/\W+/g, '_')}_bird`,
        kind: 'bird',
        name: 'Songbird',
        sex: Math.random() < 0.5 ? 'female' : 'male',
        ageStage: 'adult',
        x: birdAnchor.tx * TILE_SIZE + 16,
        y: birdAnchor.ty * TILE_SIZE + 16,
        z: 6,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: 12,
        maxHp: 12,
        hitFlash: 0,
        homeTx: birdAnchor.tx,
        homeTy: birdAnchor.ty,
        townName: town.name,
        townOwned: false,
        wanderTimer: 1.5,
        flying: true,
      });

      const ratAnchor = storeB
        ? { tx: storeB.outsideTx, ty: storeB.outsideTy }
        : { tx: town.tx - 4, ty: town.ty + 1 };
      const ratSpot = this.worldStore.findNearestWalkableTile(ratAnchor.tx, ratAnchor.ty, 4, true);
      this.animals.push({
        id: `an_wild_rat_${town.tx}_${town.ty}`,
        kind: 'rat',
        name: 'Cellar Rat',
        sex: Math.random() < 0.5 ? 'female' : 'male',
        ageStage: 'adult',
        x: ratSpot.tx * TILE_SIZE + 16,
        y: ratSpot.ty * TILE_SIZE + 16,
        z: 0,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 14,
        maxHp: 14,
        hitFlash: 0,
        homeTx: ratSpot.tx,
        homeTy: ratSpot.ty,
        townOwned: false,
        wanderTimer: 1.5,
      });
    }

    // Guarantee every village always has a male+female breeding pair of each domestic animal type
    this.reconcileVillageBreedingPairs();

    // Wild meadow sheep, pigs & birds near Hearth
    if (!this.animals.some((a) => a.id.startsWith('an_hearth_wild_'))) {
      const wildDefs: Array<{ kind: AnimalKind; name: string; sex: 'male' | 'female'; tx: number; ty: number; hp: number }> = [
        { kind: 'sheep', name: 'Wild Ewe', sex: 'female', tx: HEARTH_TX - 9, ty: HEARTH_TY + 6, hp: 34 },
        { kind: 'sheep', name: 'Wild Ram', sex: 'male', tx: HEARTH_TX - 8, ty: HEARTH_TY + 7, hp: 36 },
        { kind: 'pig', name: 'Foraging Sow', sex: 'female', tx: HEARTH_TX + 9, ty: HEARTH_TY + 7, hp: 38 },
        { kind: 'pig', name: 'Tusker Boarlet', sex: 'male', tx: HEARTH_TX + 10, ty: HEARTH_TY + 8, hp: 40 },
        { kind: 'bird', name: 'Meadow Thrush', sex: 'female', tx: HEARTH_TX - 5, ty: HEARTH_TY - 6, hp: 12 },
        { kind: 'rat', name: 'Field Rat', sex: 'male', tx: HEARTH_TX + 11, ty: HEARTH_TY - 7, hp: 14 },
      ];
      wildDefs.forEach((wd, idx) => {
        const safe = wd.kind === 'bird' ? { tx: wd.tx, ty: wd.ty } : this.worldStore.findNearestWalkableTile(wd.tx, wd.ty, 4, true);
        this.animals.push({
          id: `an_hearth_wild_${idx}`,
          kind: wd.kind,
          name: wd.name,
          sex: wd.sex,
          ageStage: 'adult',
          breedCooldown: 18 + idx * 4,
          x: safe.tx * TILE_SIZE + 16,
          y: safe.ty * TILE_SIZE + 16,
          z: 0,
          vx: 0,
          vy: 0,
          facing: 1,
          hp: wd.hp,
          maxHp: wd.hp,
          hitFlash: 0,
          homeTx: safe.tx,
          homeTy: safe.ty,
          townOwned: false,
          produceCooldown: 0,
          wanderTimer: 1 + idx,
          flying: wd.kind === 'bird',
        });
      });
    }

    // Validate all non-flying animals from legacy or fresh saves against solid buildings/water/gates
    for (const an of this.animals) {
      if (!an.sex) an.sex = Math.random() < 0.5 ? 'female' : 'male';
      if (!an.ageStage) an.ageStage = 'adult';
      if (!an.flying) {
        this.ensureNotStuck(an, 7, (tx, ty) => this.worldStore.getTile(tx, ty), true);
      }
    }

    // Seed regional biome wildlife around explored territory (population-capped per 24x24 habitat region)
    this.populateWildRegionsAroundPlayer(true);
  }

  private pickWildSpeciesForBiome(
    biome: BiomeType,
    nearWater: boolean
  ): { kind: AnimalKind; name: string; hp: number; flying?: boolean } {
    const r = Math.random();
    if (biome === 'ashen_meadow') {
      if (r < 0.36) return { kind: 'deer', name: 'Frontier Stag', hp: 44 };
      if (r < 0.68) return { kind: 'rabbit', name: 'Meadow Hare', hp: 16 };
      if (r < 0.88) return { kind: 'bird', name: 'Meadow Thrush', hp: 12, flying: true };
      return { kind: 'sheep', name: 'Wild Ewe', hp: 32 };
    }
    if (biome === 'gloomwood') {
      if (r < 0.30) return { kind: 'deer', name: 'Woodland Stag', hp: 46 };
      if (r < 0.56) return { kind: 'boar', name: 'Bristleback Boar', hp: 52 };
      if (r < 0.78) return { kind: 'wolf', name: 'Timber Wolf', hp: 44 };
      if (r < 0.90) return { kind: 'crow', name: 'Gloomwood Crow', hp: 14, flying: true };
      return { kind: 'bear', name: 'Crag Grizzly', hp: 92 };
    }
    if (biome === 'shattered_crags') {
      if (r < 0.42) return { kind: 'goat', name: 'Crag Ibex', hp: 40 };
      if (r < 0.66) return { kind: 'wolf', name: 'Crag Wolf', hp: 48 };
      if (r < 0.84) return { kind: 'bear', name: 'Crag Grizzly', hp: 96 };
      return { kind: 'crow', name: 'Crag Raven', hp: 14, flying: true };
    }
    if (biome === 'mire_marsh') {
      if (nearWater && r < 0.46) return { kind: 'mire_croc', name: 'Mire Lurker', hp: 62 };
      if (r < 0.58) return { kind: 'boar', name: 'Bog Boar', hp: 52 };
      if (r < 0.80) return { kind: 'crow', name: 'Mire Crow', hp: 14, flying: true };
      return { kind: 'rat', name: 'Marsh Rat', hp: 14 };
    }
    // blighted_ruins
    if (r < 0.44) return { kind: 'crow', name: 'Carrion Crow', hp: 14, flying: true };
    if (r < 0.76) return { kind: 'rat', name: 'Ruin Rat', hp: 14 };
    return { kind: 'wolf', name: 'Ashen Wolf', hp: 46 };
  }

  private populateWildRegionsAroundPlayer(initialBurst: boolean) {
    const REGION_SIZE = 24;
    const MAX_PER_REGION = 4;
    const GLOBAL_WILD_CAP = 55;

    const activeWild = this.animals.filter((a) => !a.dead && !a.townOwned);
    if (activeWild.length >= GLOBAL_WILD_CAP) return;

    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const prx = Math.floor(ptx / REGION_SIZE);
    const pry = Math.floor(pty / REGION_SIZE);

    let spawnedCount = 0;
    const maxSpawnThisPass = initialBurst ? 18 : 2;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (spawnedCount >= maxSpawnThisPass || activeWild.length + spawnedCount >= GLOBAL_WILD_CAP) return;
        const rx = prx + dx;
        const ry = pry + dy;
        const habKey = `${rx},${ry}`;
        const existingInRegion = this.animals.filter(
          (a) =>
            !a.dead &&
            !a.townOwned &&
            (a.habitatKey === habKey ||
              (Math.floor(a.homeTx / REGION_SIZE) === rx && Math.floor(a.homeTy / REGION_SIZE) === ry))
        );
        if (existingInRegion.length >= MAX_PER_REGION) continue;

        const needed = initialBurst ? MAX_PER_REGION - existingInRegion.length : 1;
        for (let k = 0; k < needed; k++) {
          if (spawnedCount >= maxSpawnThisPass) break;
          for (let attempt = 0; attempt < 8; attempt++) {
            const stx = rx * REGION_SIZE + 3 + Math.floor(Math.random() * (REGION_SIZE - 6));
            const sty = ry * REGION_SIZE + 3 + Math.floor(Math.random() * (REGION_SIZE - 6));
            // Do not pop wild animals right on top of the player
            if (!initialBurst && Math.hypot(stx - ptx, sty - pty) < 12) continue;
            // Keep wild animals strictly inside active bounded province and outside Hearth & walled settlements
            if (!isInsideRegionBounds(stx, sty, this.activeRegionId, 4)) continue;
            if (this.activeRegionId === 'heartlands' && Math.hypot(stx - HEARTH_TX, sty - HEARTH_TY) < 12) continue;
            if (this.worldStore.isTileInsideAnyTown(stx, sty, 3)) {
              continue;
            }

            const tile = this.worldStore.getTile(stx, sty);
            if (isTileSolid(tile) || tile === 'water' || tile === 'wood_floor' || tile === 'stone_floor') continue;

            const biome = this.worldStore.getBiome(stx, sty);
            let nearWater = false;
            for (let wy = -2; wy <= 2 && !nearWater; wy++) {
              for (let wx = -2; wx <= 2; wx++) {
                if (this.worldStore.getTile(stx + wx, sty + wy) === 'water') {
                  nearWater = true;
                  break;
                }
              }
            }
            const spec = this.pickWildSpeciesForBiome(biome, nearWater);
            const wx = stx * TILE_SIZE + 16;
            const wy = sty * TILE_SIZE + 16;
            if (!spec.flying && this.collidesAt(wx, wy, 8, (x, y) => this.worldStore.getTile(x, y), true)) continue;

            this.animals.push({
              id: `wild_${habKey}_${spec.kind}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
              kind: spec.kind,
              name: spec.name,
              sex: Math.random() < 0.5 ? 'female' : 'male',
              ageStage: 'adult',
              breedCooldown: 18 + Math.random() * 25,
              x: wx,
              y: wy,
              z: spec.flying ? 6 : 0,
              vx: 0,
              vy: 0,
              facing: Math.random() < 0.5 ? 1 : -1,
              hp: spec.hp,
              maxHp: spec.hp,
              hitFlash: 0,
              homeTx: stx,
              homeTy: sty,
              biome,
              habitatKey: habKey,
              behaviorState: 'roam',
              behaviorTimer: 2 + Math.random() * 3,
              walkPhase: Math.random() * 6,
              townOwned: false,
              wanderTimer: 1 + Math.random() * 3,
              flying: Boolean(spec.flying),
            });
            spawnedCount += 1;
            break;
          }
        }
      }
    }
  }

  private ensureUniqueRuntimeNpcIdentity(npc: WorldNPC) {
    if (!npc.gender) {
      npc.gender = inferNpcGender(npc.id, npc.name);
    }
    if (PERMANENT_NPC_PORTRAIT_REGISTRY[npc.id]) return;

    const usedBases = new Set<string>();
    const usedNames = new Set<string>();
    if (this.activeRegionId === 'heartlands') {
      for (const [regId, regBase] of Object.entries(PERMANENT_NPC_PORTRAIT_REGISTRY)) {
        if (regId.startsWith('guard_oakhaven_guildhall_')) {
          usedBases.add(regBase);
        }
      }
    }
    for (const other of this.npcs) {
      if (other === npc || other.id === npc.id) continue;
      usedNames.add(other.name);
      usedBases.add(resolveAnimePortraitSpec(other).baseId);
    }

    const curBase = resolveAnimePortraitSpec(npc).baseId;
    if (!usedBases.has(curBase) && !usedNames.has(npc.name)) {
      return;
    }

    const roleTitles =
      npc.occupation === 'doctor'
        ? { male: ['Chirurgeon', 'Physician', 'Apothecary'], female: ['Apothecary', 'Herbalist', 'Chirurgeon'] }
        : npc.occupation === 'butcher'
          ? { male: ['Butcher', 'Salter', 'Master'], female: ['Butcher', 'Salter', 'Mistress'] }
          : npc.occupation === 'hunter'
            ? { male: ['Huntsman', 'Ranger', 'Tracker'], female: ['Tracker', 'Ranger', 'Huntress'] }
            : npc.guardKind === 'archer'
              ? { male: ['Fletcher', 'Longbowman', 'Marksman'], female: ['Bowyer', 'Watcher', 'Vanguard'] }
              : { male: ['Halberdier', 'Watchman', 'Pikeman'], female: ['Warden', 'Shieldmaiden', 'Sentinel'] };

    const maleFirsts = [
      'Garrick', 'Dorin', 'Oswin', 'Soren', 'Torin', 'Galen', 'Alaric', 'Cedric',
      'Gideon', 'Leif', 'Rurik', 'Henrik', 'Kieran', 'Willem', 'Lucian', 'Bramwell',
      'Hector', 'Dorian', 'Caelum', 'Tobias', 'Evander', 'Stellan', 'Joren', 'Magnus',
    ];
    const femaleFirsts = [
      'Tamsin', 'Astrid', 'Kira', 'Ysolda', 'Freya', 'Brigid', 'Sigrid', 'Selene',
      'Linnea', 'Ingrid', 'Corinne', 'Thalia', 'Valeria', 'Isolde', 'Mireille', 'Rhea',
      'Elowen', 'Sabine', 'Nadia', 'Fiora', 'Sylvie', 'Vera', 'Daphne', 'Helga',
    ];

    const racePool: RaceId[] = ['human', 'elf', 'dwarf', 'ashborn'];
    const curRace: RaceId = (npc.race && racePool.includes(npc.race) ? npc.race : 'human') as RaceId;
    const curGender: 'male' | 'female' = npc.gender === 'female' ? 'female' : 'male';
    const altGender: 'male' | 'female' = curGender === 'female' ? 'male' : 'female';

    const tries: Array<{ r: RaceId; g: 'male' | 'female' }> = [
      { r: curRace, g: curGender },
      ...racePool.filter((r) => r !== curRace).map((r) => ({ r, g: curGender })),
      { r: curRace, g: altGender },
      ...racePool.filter((r) => r !== curRace).map((r) => ({ r, g: altGender })),
    ];

    const curTitle = npc.name.split(' ')[0];
    for (const { r, g } of tries) {
      const firstList = g === 'female' ? femaleFirsts : maleFirsts;
      const titles = roleTitles[g];
      for (let fi = 0; fi < firstList.length; fi++) {
        const first = firstList[fi];
        const title =
          g === curGender && fi === 0 && !usedNames.has(npc.name)
            ? curTitle
            : titles[fi % titles.length];
        const candName =
          g === curGender && fi === 0 && !usedNames.has(npc.name)
            ? npc.name
            : `${title} ${first}`;
        if (usedNames.has(candName)) continue;
        const candBase = resolveAnimePortraitSpec({
          ...npc,
          race: r,
          gender: g,
          name: candName,
        }).baseId;
        if (!usedBases.has(candBase)) {
          npc.race = r;
          npc.gender = g;
          npc.name = candName;
          return;
        }
      }
    }
  }

  private ensureSettlementGuards() {
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const spearDefs: Array<{ name: string; gender: 'male' | 'female' }> = [
      { name: 'Halberdier Garrick', gender: 'male' },
      { name: 'Watchman Dorin', gender: 'male' },
      { name: 'Pikeman Oswin', gender: 'male' },
      { name: 'Gatekeeper Torin', gender: 'male' },
      { name: 'Sentinel Ward', gender: 'male' },
      { name: 'Spearman Corvus', gender: 'male' },
    ];
    const archerDefs: Array<{ name: string; gender: 'male' | 'female' }> = [
      { name: 'Bowyer Tamsin', gender: 'female' },
      { name: 'Fletcher Soren', gender: 'male' },
      { name: 'Watcher Astrid', gender: 'female' },
      { name: 'Longbowman Fen', gender: 'male' },
      { name: 'Rampart Kira', gender: 'female' },
      { name: 'Marksman Galen', gender: 'male' },
    ];
    const oakhavenGuardOverrides: Record<string, { name: string; race: RaceId; gender: 'male' | 'female' }> = {
      guard_oakhaven_guildhall_spear_0: { name: 'Halberdier Garrick', race: 'human', gender: 'male' },
      guard_oakhaven_guildhall_spear_1: { name: 'Watchman Dorin', race: 'dwarf', gender: 'male' },
      guard_oakhaven_guildhall_spear_2: { name: 'Pikeman Oswin', race: 'elf', gender: 'male' },
      guard_oakhaven_guildhall_archer_0: { name: 'Bowyer Tamsin', race: 'elf', gender: 'female' },
      guard_oakhaven_guildhall_archer_1: { name: 'Fletcher Soren', race: 'ashborn', gender: 'male' },
      guard_oakhaven_guildhall_archer_2: { name: 'Watcher Astrid', race: 'human', gender: 'female' },
    };
    const townFactionMap: Record<TownInfo['kind'], FactionId> = {
      guild_citadel: 'guild',
      outpost: 'hearthwardens',
      marsh_haven: 'ashen_order',
    };

    this.towns.forEach((town, townIdx) => {
      const econ = econMap[town.name];
      const plan = getSettlementGuardPlan(econ, town.kind);
      const townSlug = town.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const factionId = townFactionMap[town.kind] ?? 'guild';
      const faction: WorldNPC['faction'] =
        factionId === 'hearthwardens'
          ? 'merchant'
          : factionId === 'ashen_order'
            ? 'hermit'
            : 'guild';

      const fp = this.worldStore.townFootprints.get(town.name);
      const spearPosts: Array<[number, number, number]> = fp
        ? [
            [fp.gates.south.tx - 1, fp.gates.south.ty - 1, Math.PI / 2],
            [fp.gates.west.tx + 1, fp.gates.west.ty, Math.PI],
            [fp.gates.east.tx - 1, fp.gates.east.ty, 0],
          ]
        : [
            [town.tx - 1, town.ty + 20, Math.PI / 2],
            [town.tx - 14, town.ty, Math.PI],
            [town.tx + 11, town.ty, 0],
          ];
      const archerPosts: Array<[number, number, number]> = fp
        ? [
            [fp.gates.north.tx, fp.gates.north.ty + 1, -Math.PI / 2],
            [fp.gates.west.tx + 2, fp.gates.west.ty + 1, -Math.PI * 0.75],
            [fp.gates.south.tx, fp.gates.south.ty - 1, Math.PI * 0.25],
          ]
        : [
            [town.tx, town.ty - 9, -Math.PI / 2],
            [town.tx - 13, town.ty - 8, -Math.PI * 0.75],
            [town.tx + 10, town.ty + 19, Math.PI * 0.25],
          ];

      const guardRaces: RaceId[] =
        town.kind === 'marsh_haven'
          ? ['ashborn', 'elf', 'human', 'dwarf']
          : town.kind === 'guild_citadel'
            ? ['human', 'dwarf', 'elf', 'ashborn']
            : ['dwarf', 'human', 'elf', 'ashborn'];

      for (let i = 0; i < plan.spearmen; i++) {
        const id = `guard_${townSlug}_spear_${i}`;
        const oakLock = oakhavenGuardOverrides[id];
        const existing = this.npcs.find((n) => n.id === id);
        if (existing) {
          if (oakLock) {
            existing.race = oakLock.race;
            existing.gender = oakLock.gender;
            if (existing.name === 'Halberdier Rowan' || existing.name === 'Watchman Bram') {
              existing.name = oakLock.name;
            }
          } else {
            this.ensureUniqueRuntimeNpcIdentity(existing);
          }
          continue;
        }
        const post = spearPosts[i % spearPosts.length];
        const safe = this.worldStore.findNearestWalkableTile(post[0], post[1], 3, true);
        const def = spearDefs[(townIdx * 3 + i) % spearDefs.length];
        const npc: WorldNPC = {
          id,
          name: oakLock ? oakLock.name : def.name,
          roleTitle: `${town.name.split(' ')[0]} Gate Spearman`,
          faction,
          factionId,
          occupation: 'guard',
          race: oakLock ? oakLock.race : guardRaces[(townIdx + i) % guardRaces.length],
          gender: oakLock ? oakLock.gender : def.gender,
          guardKind: 'spearman',
          townName: town.name,
          x: safe.tx * TILE_SIZE + 16,
          y: safe.ty * TILE_SIZE + 16,
          homeTx: safe.tx,
          homeTy: safe.ty,
          spriteKey: 'guard_spearman',
          persona: `Stalwart ${plan.tierLabel.toLowerCase()} gate spearman holding ${town.name}'s walls.`,
          canTrade: false,
          canRecruit: false,
          recruited: false,
          hp: 155,
          maxHp: 155,
          lookAngle: post[2],
          facing: Math.cos(post[2]) >= 0 ? 1 : -1,
        };
        this.ensureUniqueRuntimeNpcIdentity(npc);
        this.npcs.push(npc);
      }

      for (let i = 0; i < plan.archers; i++) {
        const id = `guard_${townSlug}_archer_${i}`;
        const oakLock = oakhavenGuardOverrides[id];
        const existing = this.npcs.find((n) => n.id === id);
        if (existing) {
          if (oakLock) {
            existing.race = oakLock.race;
            existing.gender = oakLock.gender;
          } else {
            this.ensureUniqueRuntimeNpcIdentity(existing);
          }
          continue;
        }
        const post = archerPosts[i % archerPosts.length];
        const safe = this.worldStore.findNearestWalkableTile(post[0], post[1], 3, true);
        const def = archerDefs[(townIdx * 3 + i) % archerDefs.length];
        const npc: WorldNPC = {
          id,
          name: oakLock ? oakLock.name : def.name,
          roleTitle: `${town.name.split(' ')[0]} Wall Archer`,
          faction,
          factionId,
          occupation: 'guard',
          race: oakLock ? oakLock.race : guardRaces[(townIdx + i + 2) % guardRaces.length],
          gender: oakLock ? oakLock.gender : def.gender,
          guardKind: 'archer',
          townName: town.name,
          x: safe.tx * TILE_SIZE + 16,
          y: safe.ty * TILE_SIZE + 16,
          homeTx: safe.tx,
          homeTy: safe.ty,
          spriteKey: 'guard_archer',
          persona: `Sharp-eyed ${plan.tierLabel.toLowerCase()} rampart archer watching ${town.name}'s gates.`,
          canTrade: false,
          canRecruit: false,
          recruited: false,
          hp: 130,
          maxHp: 130,
          lookAngle: post[2],
          facing: Math.cos(post[2]) >= 0 ? 1 : -1,
        };
        this.ensureUniqueRuntimeNpcIdentity(npc);
        this.npcs.push(npc);
      }
    });
  }

  private getNearestAnimal(maxDist = 54): WorldAnimal | null {
    let best: WorldAnimal | null = null;
    let bestDist = maxDist;
    for (const an of this.animals) {
      if (an.dead || an.kind === 'rat' || an.kind === 'bird') continue;
      const d = Math.hypot(an.x - this.player.x, an.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = an;
      }
    }
    return best;
  }

  private interactWithAnimal(an: WorldAnimal) {
    const gatherBonus = Math.random() < (this.character.stats.gathering ?? 2) * 0.06 ? 1 : 0;
    if (an.kind === 'cow') {
      if ((an.produceCooldown ?? 0) > 0) {
        this.spawnFloatingText(an.x, an.y - 16, 'Milk replenishing...', '#9fa4b5', 0.85);
        return;
      }
      an.produceCooldown = 60;
      const count = 1 + gatherBonus;
      this.addItem('milk', count);
      sfx.catchFish();
      this.spawnParticles(an.x, an.y, '#f5efe4', 7, 40);
      this.spawnFloatingText(an.x, an.y - 18, `+${count} Fresh Milk`, '#f5efe4', 0.95);
    } else if (an.kind === 'sheep') {
      if ((an.produceCooldown ?? 0) > 0) {
        this.spawnFloatingText(an.x, an.y - 16, 'Fleece regrowing...', '#9fa4b5', 0.85);
        return;
      }
      an.produceCooldown = 60;
      const count = 2 + gatherBonus;
      this.addItem('wool', count);
      sfx.catchFish();
      this.spawnParticles(an.x, an.y, '#e8e6e1', 7, 40);
      this.spawnFloatingText(an.x, an.y - 18, `+${count} Raw Fleece`, '#e8e6e1', 0.95);
    } else if (an.kind === 'chicken') {
      if ((an.produceCooldown ?? 0) > 0) {
        this.spawnFloatingText(an.x, an.y - 16, 'No fresh egg yet', '#9fa4b5', 0.85);
        return;
      }
      an.produceCooldown = 60;
      this.addItem('egg', 1 + gatherBonus);
      sfx.catchFish();
      this.spawnParticles(an.x, an.y, '#f7d66d', 5, 35);
      this.spawnFloatingText(an.x, an.y - 18, `+${1 + gatherBonus} Fresh Egg`, '#f7d66d', 0.95);
    } else if (an.kind === 'cat') {
      this.player.warmth = Math.min(100, this.player.warmth + 6);
      this.player.stamina = Math.min(this.character.stats.maxStamina, this.player.stamina + 10);
      sfx.catchFish();
      this.spawnFloatingText(an.x, an.y - 18, 'Purrs softly (+Warmth)', '#f7d66d', 0.9);
    } else if (an.kind === 'pig') {
      this.spawnFloatingText(an.x, an.y - 18, 'Oink!', '#f0a697', 0.85);
    }
    this.emitHud();
  }

  public damageAnimal(
    an: WorldAnimal,
    dmg: number,
    killer:
      | { kind: 'player' }
      | { kind: 'colonist'; name?: string }
      | { kind: 'hunter'; npc: WorldNPC }
      | { kind: 'guard'; npc: WorldNPC }
      | { kind: 'predator' } = { kind: 'player' }
  ) {
    if (an.dead) return;
    an.hp -= dmg;
    an.hitFlash = 0.2;
    if (killer.kind === 'player' || killer.kind === 'colonist' || Math.hypot(an.x - this.player.x, an.y - this.player.y) < 300) {
      sfx.hit(false);
    }
    this.spawnParticles(an.x, an.y, '#a62b2b', 6, 70);
    this.spawnFloatingText(an.x, an.y - 14, `-${dmg}`, '#e05545', 0.95);

    const isPredatorOrTerritorial =
      an.kind === 'wolf' || an.kind === 'boar' || an.kind === 'bear' || an.kind === 'mire_croc';

    // Aggressive species retaliate against player/colonists unless critically wounded (then they flee!); skittish creatures bolt
    if (killer.kind !== 'predator' && killer.kind !== 'hunter' && isPredatorOrTerritorial && an.hp > an.maxHp * 0.25) {
      an.hostile = true;
      an.behaviorState = 'hunt';
      an.targetEntityId = 'player';
      an.behaviorTimer = 8;
      if (an.kind === 'wolf') {
        for (const packmate of this.animals) {
          if (packmate !== an && !packmate.dead && packmate.kind === 'wolf' && Math.hypot(packmate.x - an.x, packmate.y - an.y) < 170) {
            packmate.hostile = true;
            packmate.behaviorState = 'hunt';
            packmate.targetEntityId = 'player';
            packmate.behaviorTimer = 7;
          }
        }
      }
    } else if (killer.kind !== 'predator') {
      const threatX = killer.kind === 'hunter' || killer.kind === 'guard' ? killer.npc.x : this.player.x;
      const threatY = killer.kind === 'hunter' || killer.kind === 'guard' ? killer.npc.y : this.player.y;
      const dx = an.x - threatX;
      const dy = an.y - threatY;
      const d = Math.max(1, Math.hypot(dx, dy));
      const fleeSpd = an.kind === 'deer' || an.kind === 'rabbit' ? 88 : 68;
      an.vx = (dx / d) * fleeSpd;
      an.vy = (dy / d) * fleeSpd;
      an.hostile = false;
      an.behaviorState = 'flee';
      an.behaviorTimer = 3.2;
      an.wanderTimer = 2.0;
    }

    if (killer.kind === 'player' && an.townOwned && an.townName) {
      const witness = this.findCrimeWitness();
      if (witness) {
        const res = this.recordSettlementCrime(an.townName, 'livestock_poaching', {
          witness,
          detail: `Harmed ${an.townName}'s ${an.name}`,
        });
        this.spawnFloatingText(
          witness.x,
          witness.y - 22,
          `Poaching! +${formatCurrency(res.fineCopper)} (-${res.repLoss} Rep)`,
          '#e05545',
          1.0
        );
      }
    }

    if (an.hp <= 0) {
      an.dead = true;
      if (killer.kind === 'player' && an.townOwned && an.townName) {
        const c = this.ensureWorldConsequences();
        c.livestockPoached += 1;
        c.crimesCommitted = (c.crimesCommitted ?? 0) + 1;
      }
      if (!this.isUpdatingAnimals) {
        const idx = this.animals.indexOf(an);
        if (idx >= 0) this.animals.splice(idx, 1);
      }

      const lootList: Array<{ itemId: string; count: number }> = [];
      if (an.kind === 'cow') {
        lootList.push({ itemId: 'beef_carcass', count: 1 });
      } else if (an.kind === 'pig') {
        lootList.push({ itemId: 'pork_carcass', count: 1 });
      } else if (an.kind === 'boar') {
        lootList.push({ itemId: 'boar_carcass', count: 1 });
        if (Math.random() < 0.35) lootList.push({ itemId: 'fang_trophy', count: 1 });
      } else if (an.kind === 'sheep') {
        lootList.push({ itemId: 'mutton_carcass', count: 1 });
      } else if (an.kind === 'goat') {
        lootList.push({ itemId: 'mutton_carcass', count: 1 });
        if (Math.random() < 0.45) lootList.push({ itemId: 'antler_horn', count: 1 });
      } else if (an.kind === 'chicken') {
        lootList.push({ itemId: 'fowl_carcass', count: 1 });
      } else if (an.kind === 'deer') {
        lootList.push({ itemId: 'deer_carcass', count: 1 });
        if (Math.random() < 0.45) lootList.push({ itemId: 'antler_horn', count: 1 });
      } else if (an.kind === 'rabbit') {
        lootList.push({ itemId: 'hare_carcass', count: 1 });
      } else if (an.kind === 'wolf') {
        lootList.push({ itemId: 'wolf_carcass', count: 1 });
      } else if (an.kind === 'bear') {
        lootList.push({ itemId: 'bear_carcass', count: 1 });
      } else if (an.kind === 'mire_croc') {
        lootList.push({ itemId: 'croc_carcass', count: 1 });
      } else if (an.kind === 'crow') {
        lootList.push({ itemId: 'feathers', count: 1 });
        if (Math.random() < 0.3) lootList.push({ itemId: 'bone_shard', count: 1 });
      } else if (an.kind === 'bird') {
        lootList.push({ itemId: 'feathers', count: 1 });
      } else if (an.kind === 'cat') {
        lootList.push({ itemId: 'wool', count: 1 });
      } else if (an.kind === 'rat') {
        if (Math.random() < 0.55) lootList.push({ itemId: 'bone_shard', count: 1 });
      } else {
        lootList.push({ itemId: 'raw_meat', count: 1 });
      }

      // Loot goes strictly to whoever lands the killing blow!
      if (killer.kind === 'predator') {
        if (Math.hypot(an.x - this.player.x, an.y - this.player.y) < 220) {
          this.spawnFloatingText(an.x, an.y - 16, 'Predator claimed kill', '#9fa4b5', 0.72);
        }
      } else if (killer.kind === 'hunter') {
        const primary = lootList[0];
        if (primary) {
          killer.npc.carryItem = primary.itemId;
        }
        for (let li = 1; li < lootList.length; li++) {
          this.adjustTownEconomyStock(killer.npc, { [lootList[li].itemId]: lootList[li].count });
        }
        if (primary && Math.hypot(an.x - this.player.x, an.y - this.player.y) < 300) {
          this.spawnFloatingText(
            an.x,
            an.y - 18,
            `${killer.npc.name.split(' ')[0]} claimed ${ITEM_CATALOG[primary.itemId]?.name ?? 'Carcass'}`,
            '#e8c49a',
            0.88
          );
        }
      } else if (killer.kind === 'guard') {
        for (const entry of lootList) {
          this.adjustTownEconomyStock(killer.npc, { [entry.itemId]: entry.count });
        }
      } else {
        if (isPlayerKillSource(killer.kind)) {
          if (!this.character.wildlifeBestiary) this.character.wildlifeBestiary = {};
          const prevWild = this.character.wildlifeBestiary[an.kind];
          const firstLog = !prevWild || prevWild.kills === 0;
          this.character.wildlifeBestiary[an.kind] = {
            kills: (prevWild?.kills ?? 0) + 1,
            firstSeenDay: prevWild?.firstSeenDay ?? this.worldSave.day,
            highestLevel: 1,
          };
          if (firstLog) {
            const wDef = WILDLIFE_BESTIARY_DEFS[an.kind];
            this.callbacks.onChronicle(
              'Field Ledger',
              `Recorded ${wDef.name} (${wDef.habitat}) in Wildlife Guide.`,
              'system'
            );
          }
        }
        // Player and party-colonist kills still send wildlife loot to the pack.
        for (const entry of lootList) {
          this.addItem(entry.itemId, entry.count);
        }
        if (lootList[0]) {
          this.spawnFloatingText(
            an.x,
            an.y - 18,
            `+${lootList[0].count} ${ITEM_CATALOG[lootList[0].itemId]?.name ?? lootList[0].itemId}`,
            '#f7d66d',
            0.95
          );
        }
      }
    }
    this.emitHud();
  }

  private findNearbyWildTile(
    x: number,
    y: number,
    targetTiles: TileType[],
    maxRadiusTiles = 5
  ): { tx: number; ty: number } | null {
    const baseTx = Math.floor(x / TILE_SIZE);
    const baseTy = Math.floor(y / TILE_SIZE);
    let best: { tx: number; ty: number } | null = null;
    let bestDist = Infinity;
    for (let dy = -maxRadiusTiles; dy <= maxRadiusTiles; dy++) {
      for (let dx = -maxRadiusTiles; dx <= maxRadiusTiles; dx++) {
        const tx = baseTx + dx;
        const ty = baseTy + dy;
        const t = this.worldStore.getTile(tx, ty);
        if (targetTiles.includes(t)) {
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            best = { tx, ty };
          }
        }
      }
    }
    return best;
  }

  private spawnAnimalOffspring(parentA: WorldAnimal, parentB: WorldAnimal) {
    const sex: 'male' | 'female' = Math.random() < 0.5 ? 'male' : 'female';
    const isDomestic = Boolean(parentA.townOwned && parentA.townName);
    const info = isDomestic
      ? this.getDomesticDisplayInfo(parentA.kind, sex, 'young')
      : {
          name: `Young ${parentA.name.split(' ').slice(-1)[0]}`,
          hp: Math.max(8, Math.round(parentA.maxHp * 0.65)),
        };
    const sx = (parentA.x + parentB.x) * 0.5 + (Math.random() - 0.5) * 10;
    const sy = (parentA.y + parentB.y) * 0.5 + (Math.random() - 0.5) * 10;
    const baby: WorldAnimal = {
      id: `an_off_${parentA.kind}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind: parentA.kind,
      name: info.name,
      sex,
      ageStage: 'young',
      growthTimer: isDomestic ? 65 : 80,
      breedCooldown: 45,
      x: sx,
      y: sy,
      z: parentA.flying ? 5 : 0,
      vx: 0,
      vy: 0,
      facing: parentA.facing,
      hp: info.hp,
      maxHp: info.hp,
      hitFlash: 0,
      homeTx: Math.floor(sx / TILE_SIZE),
      homeTy: Math.floor(sy / TILE_SIZE),
      biome: parentA.biome,
      habitatKey: parentA.habitatKey,
      penBounds: parentA.penBounds,
      townName: parentA.townName,
      townOwned: parentA.townOwned,
      behaviorState: 'roam',
      behaviorTimer: 2,
      produceCooldown: 20,
      wanderTimer: 1.5,
      flying: Boolean(parentA.flying),
    };
    this.animals.push(baby);
    parentA.breedCooldown = isDomestic ? 45 : 75;
    parentB.breedCooldown = isDomestic ? 45 : 75;
    if (Math.hypot(sx - this.player.x, sy - this.player.y) < 380) {
      this.spawnParticles(sx, sy - 6, '#f080a0', 6, 30);
      this.spawnFloatingText(sx, sy - 16, `Newborn ${info.name}`, '#f080a0', 0.72);
    }
  }

  private runAnimalProcreationPass() {
    const GLOBAL_ANIMALS_CAP = 96;
    if (this.animals.length >= GLOBAL_ANIMALS_CAP) return;

    const spawnedPairs = new Set<string>();
    for (const mother of this.animals) {
      if (mother.dead || mother.sex !== 'female' || mother.ageStage === 'young') continue;
      if ((mother.breedCooldown ?? 0) > 0 || mother.hostile || mother.behaviorState === 'flee') continue;
      if (this.animals.length >= GLOBAL_ANIMALS_CAP) break;

      if (mother.townOwned && mother.townName) {
        const herdCount = this.animals.filter(
          (a) => !a.dead && a.townOwned && a.townName === mother.townName && a.kind === mother.kind
        ).length;
        if (herdCount >= 4) continue;
        const father = this.animals.find(
          (a) =>
            a !== mother &&
            !a.dead &&
            a.townOwned &&
            a.townName === mother.townName &&
            a.kind === mother.kind &&
            a.sex === 'male' &&
            a.ageStage !== 'young' &&
            (a.breedCooldown ?? 0) <= 0 &&
            Math.hypot(a.x - mother.x, a.y - mother.y) < 120
        );
        if (father && !spawnedPairs.has(mother.id) && !spawnedPairs.has(father.id)) {
          spawnedPairs.add(mother.id);
          spawnedPairs.add(father.id);
          this.spawnAnimalOffspring(mother, father);
        }
      } else {
        // Wild procreation: allow same-species opposite-sex adults within range to reproduce up to local cap
        const nearbySameSpecies = this.animals.filter(
          (a) => !a.dead && !a.townOwned && a.kind === mother.kind && Math.hypot(a.x - mother.x, a.y - mother.y) < 420
        ).length;
        if (nearbySameSpecies >= 4) continue;
        const father = this.animals.find(
          (a) =>
            a !== mother &&
            !a.dead &&
            !a.townOwned &&
            a.kind === mother.kind &&
            a.sex === 'male' &&
            a.ageStage !== 'young' &&
            (a.breedCooldown ?? 0) <= 0 &&
            !a.hostile &&
            Math.hypot(a.x - mother.x, a.y - mother.y) < 170
        );
        if (father && !spawnedPairs.has(mother.id) && !spawnedPairs.has(father.id)) {
          spawnedPairs.add(mother.id);
          spawnedPairs.add(father.id);
          this.spawnAnimalOffspring(mother, father);
        }
      }
    }
  }

  private updateAnimals(dt: number) {
    if (this.currentZone.kind !== 'overworld') return;

    // Gentle habitat replenishment up to regional & global caps
    this.wildlifeHabitatTimer -= dt;
    if (this.wildlifeHabitatTimer <= 0) {
      this.wildlifeHabitatTimer = 18;
      this.populateWildRegionsAroundPlayer(false);
    }

    this.animalBreedTickTimer -= dt;
    if (this.animalBreedTickTimer <= 0) {
      this.animalBreedTickTimer = 7.5;
      this.runAnimalProcreationPass();
    }

    this.husbandryTickTimer -= dt;
    if (this.husbandryTickTimer <= 0) {
      this.husbandryTickTimer = 12.0;
      this.reconcileVillageBreedingPairs();
      this.runVillageHusbandryCycle(false);
    }

    const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);
    const isNight = this.worldSave.timeOfDay < 0.24 || this.worldSave.timeOfDay > 0.78;
    const activeNodes = this.nodes;

    const snapshot = [...this.animals];
    let pendingHusbandryCull = false;
    this.isUpdatingAnimals = true;
    try {
      for (let i = snapshot.length - 1; i >= 0; i--) {
        const an = snapshot[i];
        if (!an || an.dead) {
          continue;
        }

        if ((an.breedCooldown ?? 0) > 0) {
          an.breedCooldown = Math.max(0, (an.breedCooldown ?? 0) - dt);
        }
        if (an.ageStage === 'young') {
          an.growthTimer = (an.growthTimer ?? 65) - dt;
          if (an.growthTimer <= 0) {
            an.ageStage = 'adult';
            an.growthTimer = 0;
            if (an.townOwned && an.sex) {
              const adultInfo = this.getDomesticDisplayInfo(an.kind, an.sex, 'adult');
              an.name = adultInfo.name;
              an.maxHp = adultInfo.hp;
              an.hp = adultInfo.hp;
            } else {
              an.maxHp = Math.max(an.maxHp, Math.round(an.maxHp / 0.65));
              an.hp = an.maxHp;
              an.name = an.name.replace(/^Young\s+/i, 'Frontier ');
            }
            if (Math.hypot(an.x - this.player.x, an.y - this.player.y) < 300) {
              this.spawnFloatingText(an.x, an.y - 16, `${an.name} Matured!`, '#9cc963', 0.78);
            }
            if (an.townOwned) {
              pendingHusbandryCull = true;
            }
          }
        }

      const distPlayer = Math.hypot(an.x - this.player.x, an.y - this.player.y);
      if (distPlayer > 1200) continue;

      if (!an.flying) {
        this.ensureNotStuck(an, 7, owTile, true);
      }

      an.hitFlash = Math.max(0, an.hitFlash - dt);
      an.attackCooldown = Math.max(0, (an.attackCooldown ?? 0) - dt);
      if ((an.produceCooldown ?? 0) > 0) {
        an.produceCooldown = Math.max(0, (an.produceCooldown ?? 0) - dt);
      }
      if ((an.tendedCooldown ?? 0) > 0) {
        an.tendedCooldown = Math.max(0, (an.tendedCooldown ?? 0) - dt);
      }
      an.behaviorTimer = Math.max(0, (an.behaviorTimer ?? 0) - dt);

      const isSkittish =
        an.kind === 'deer' ||
        an.kind === 'rabbit' ||
        an.kind === 'goat' ||
        an.kind === 'bird' ||
        an.kind === 'crow' ||
        (!an.townOwned && an.kind === 'sheep');
      const isDiurnalSleeper =
        an.kind === 'deer' ||
        an.kind === 'rabbit' ||
        an.kind === 'goat' ||
        an.kind === 'cow' ||
        an.kind === 'sheep' ||
        an.kind === 'pig' ||
        an.kind === 'chicken' ||
        an.kind === 'bird';
      const isPredator = an.kind === 'wolf' || an.kind === 'mire_croc';
      const isTerritorial = an.kind === 'bear' || an.kind === 'boar';

      // Wounded retreat check for aggressive wildlife
      if (an.hostile && an.hp < an.maxHp * 0.25 && an.kind !== 'bear') {
        an.hostile = false;
        an.behaviorState = 'flee';
        an.behaviorTimer = 3.5;
      }

      // 1. Fire / Torchlight Avoidance (unless actively enraged)
      if (!an.townOwned && !an.hostile && !an.flying) {
        const nearFire = this.findNearbyWildTile(an.x, an.y, ['torch_post', 'hearth', 'campfire'], 3);
        if (nearFire) {
          const fx = nearFire.tx * TILE_SIZE + 16;
          const fy = nearFire.ty * TILE_SIZE + 16;
          const fd = Math.max(1, Math.hypot(an.x - fx, an.y - fy));
          if (fd < 95) {
            an.vx = ((an.x - fx) / fd) * 62;
            an.vy = ((an.y - fy) / fd) * 62;
            an.behaviorState = 'flee';
            an.behaviorTimer = 1.6;
          }
        }
      }

      // 2. Skittish wildlife bolts from nearby approaching players or predators
      const scareDist = this.player.stealthing ? 72 : 122;
      if (isSkittish && distPlayer < scareDist && an.behaviorState !== 'flee') {
        const dx = an.x - this.player.x;
        const dy = an.y - this.player.y;
        const d = Math.max(1, distPlayer);
        const fleeSpd = an.kind === 'rabbit' || an.kind === 'deer' ? 88 : an.flying ? 72 : 66;
        an.vx = (dx / d) * fleeSpd;
        an.vy = (dy / d) * fleeSpd;
        an.behaviorState = 'flee';
        an.behaviorTimer = 2.4;
      } else if (isSkittish && an.behaviorState !== 'flee') {
        const nearbyPred = this.animals.find(
          (p) => !p.dead && (p.kind === 'wolf' || p.kind === 'mire_croc') && Math.hypot(p.x - an.x, p.y - an.y) < 120
        );
        if (nearbyPred) {
          const dx = an.x - nearbyPred.x;
          const dy = an.y - nearbyPred.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          an.vx = (dx / d) * (an.kind === 'deer' || an.kind === 'rabbit' ? 86 : 64);
          an.vy = (dy / d) * (an.kind === 'deer' || an.kind === 'rabbit' ? 86 : 64);
          an.behaviorState = 'flee';
          an.behaviorTimer = 2.0;
        }
      }

      // 3. Territorial / Predator Encounters
      if (isTerritorial && !an.hostile && distPlayer < (this.player.stealthing ? 42 : 64)) {
        an.hostile = true;
        an.behaviorState = 'hunt';
        an.targetEntityId = 'player';
        an.behaviorTimer = 6.0;
      } else if (an.kind === 'mire_croc' && !an.hostile && distPlayer < (this.player.stealthing ? 48 : 82)) {
        an.hostile = true;
        an.behaviorState = 'hunt';
        an.targetEntityId = 'player';
        an.behaviorTimer = 5.5;
      } else if (an.kind === 'wolf' && !an.hostile && isNight && distPlayer < (this.player.stealthing ? 56 : 108)) {
        if (!this.isNearHeat(this.player.x, this.player.y)) {
          an.hostile = true;
          an.behaviorState = 'hunt';
          an.targetEntityId = 'player';
          an.behaviorTimer = 6.5;
        }
      }

      // 4. Active Hostile Combat Chase & Strike
      if (an.hostile && an.behaviorState === 'hunt' && an.targetEntityId === 'player') {
        if (distPlayer > 280 || an.behaviorTimer <= 0 || this.isDead) {
          an.hostile = false;
          an.targetEntityId = undefined;
          an.behaviorState = 'roam';
        } else {
          const dx = this.player.x - an.x;
          const dy = this.player.y - an.y;
          const d = Math.max(1, distPlayer);
          const chaseSpd =
            an.kind === 'wolf' ? 98 : an.kind === 'boar' ? 86 : an.kind === 'bear' ? 76 : 72;
          if (d > 26) {
            an.vx = (dx / d) * chaseSpd;
            an.vy = (dy / d) * chaseSpd;
          } else {
            an.vx = 0;
            an.vy = 0;
            if ((an.attackCooldown ?? 0) <= 0) {
              const hitDmg =
                an.kind === 'bear' ? 18 : an.kind === 'mire_croc' ? 13 : an.kind === 'boar' ? 11 : 9;
              this.applyDamageToPlayer(hitDmg);
              an.attackCooldown = an.kind === 'wolf' ? 1.25 : 1.55;
            }
          }
        }
      } else if (an.kind === 'cat') {
        // Cats hunt nearby rats!
        const rat = this.animals.find(
          (r) => !r.dead && r.kind === 'rat' && Math.hypot(r.x - an.x, r.y - an.y) < 140
        );
        if (rat) {
          const dx = rat.x - an.x;
          const dy = rat.y - an.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          an.vx = (dx / d) * 46;
          an.vy = (dy / d) * 46;
          if (d < 16 && (an.attackCooldown ?? 0) <= 0) {
            this.damageAnimal(rat, 5, { kind: 'predator' });
            an.attackCooldown = 1.0;
          }
        }
      } else if (isPredator && an.kind === 'wolf' && !an.hostile && an.behaviorState !== 'flee') {
        // Wolves hunt wild rabbits/deer outside town pens
        const prey = this.animals.find(
          (pr) =>
            !pr.dead &&
            !pr.townOwned &&
            (pr.kind === 'rabbit' || pr.kind === 'deer' || pr.kind === 'sheep') &&
            Math.hypot(pr.x - an.x, pr.y - an.y) < 175
        );
        if (prey) {
          const dx = prey.x - an.x;
          const dy = prey.y - an.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          an.behaviorState = 'hunt';
          an.vx = (dx / d) * 84;
          an.vy = (dy / d) * 84;
          if (d < 18 && (an.attackCooldown ?? 0) <= 0) {
            this.damageAnimal(prey, 8, { kind: 'predator' });
            an.attackCooldown = 1.4;
          }
        }
      }

      // 5. Normal Diurnal / Environmental State Selection (sleep, drink, forage, roam, graze)
      an.wanderTimer -= dt;
      if (an.behaviorState !== 'flee' && !(an.hostile && an.behaviorState === 'hunt')) {
        if (isDiurnalSleeper && isNight) {
          an.behaviorState = 'sleep';
          an.vx = 0;
          an.vy = 0;
        } else if (an.wanderTimer <= 0) {
          an.wanderTimer = an.kind === 'rat' || an.kind === 'bird' || an.kind === 'crow'
            ? 1.5 + Math.random() * 2.4
            : 2.6 + Math.random() * 4.2;

          const homeX = an.homeTx * TILE_SIZE + 16;
          const homeY = an.homeTy * TILE_SIZE + 16;
          const distHome = Math.hypot(an.x - homeX, an.y - homeY);
          const maxRoam = an.kind === 'wolf' || an.kind === 'deer' ? TILE_SIZE * 9 : TILE_SIZE * 6;

          if (!an.penBounds && distHome > maxRoam) {
            an.behaviorState = 'roam';
            const ang = Math.atan2(homeY - an.y, homeX - an.x);
            const spd = an.flying ? 44 : an.kind === 'wolf' ? 38 : 26;
            an.vx = Math.cos(ang) * spd;
            an.vy = Math.sin(ang) * spd;
          } else {
            const roll = Math.random();
            // Occasional trip to nearby water bank to drink
            if (!an.flying && !an.penBounds && roll < 0.16) {
              const water = this.findNearbyWildTile(an.x, an.y, ['water'], 5);
              if (water) {
                const wx = water.tx * TILE_SIZE + 16;
                const wy = water.ty * TILE_SIZE + 16;
                const dWater = Math.hypot(wx - an.x, wy - an.y);
                if (dWater < 46) {
                  an.behaviorState = 'drink';
                  an.vx = 0;
                  an.vy = 0;
                  this.spawnParticles(wx, wy, '#63a6c9', 2, 18);
                } else {
                  an.behaviorState = 'roam';
                  const ang = Math.atan2(wy - an.y, wx - an.x);
                  an.vx = Math.cos(ang) * 26;
                  an.vy = Math.sin(ang) * 26;
                }
              }
            } else if (
              !an.flying &&
              !an.penBounds &&
              (an.kind === 'deer' || an.kind === 'boar' || an.kind === 'rabbit' || an.kind === 'bear' || an.kind === 'goat') &&
              roll < 0.36
            ) {
              // Forage near wild berry bushes, mushrooms, or herbs
              const forageNode = activeNodes.find(
                (n) =>
                  (n.type === 'berry_bush' ||
                    n.type === 'mire_mushroom' ||
                    n.type === 'sunleaf_herb' ||
                    n.type === 'glowcap_shroom' ||
                    n.type === 'juniper_bush' ||
                    n.type === 'saffron_crocus' ||
                    n.type === 'bog_lotus') &&
                  Math.hypot(n.tx * TILE_SIZE + 16 - an.x, n.ty * TILE_SIZE + 16 - an.y) < 160
              );
              if (forageNode) {
                const nx = forageNode.tx * TILE_SIZE + 16;
                const ny = forageNode.ty * TILE_SIZE + 16;
                const dn = Math.hypot(nx - an.x, ny - an.y);
                if (dn < 34) {
                  an.behaviorState = 'forage';
                  an.vx = 0;
                  an.vy = 0;
                } else {
                  an.behaviorState = 'roam';
                  const ang = Math.atan2(ny - an.y, nx - an.x);
                  an.vx = Math.cos(ang) * 24;
                  an.vy = Math.sin(ang) * 24;
                }
              } else {
                an.behaviorState = 'graze';
                an.vx = 0;
                an.vy = 0;
              }
            } else if (roll < 0.6) {
              an.behaviorState = 'graze';
              an.vx = 0;
              an.vy = 0;
            } else {
              an.behaviorState = 'roam';
              const ang = Math.random() * Math.PI * 2;
              const spd = an.flying ? 42 : an.kind === 'rat' ? 36 : an.kind === 'rabbit' ? 34 : an.kind === 'wolf' ? 32 : 20;
              an.vx = Math.cos(ang) * spd;
              an.vy = Math.sin(ang) * spd;
            }
          }
        }
      } else if (an.behaviorState === 'flee' && an.behaviorTimer <= 0) {
        an.behaviorState = 'roam';
        an.vx = 0;
        an.vy = 0;
      }

      if (an.vx !== 0 || an.vy !== 0) {
        if (Math.abs(an.vx) > 0.5) {
          an.facing = an.vx >= 0 ? 1 : -1;
        }
        an.walkPhase = (an.walkPhase ?? 0) + dt * (Math.hypot(an.vx, an.vy) / 28);
        if (an.flying) {
          an.x += an.vx * dt;
          an.y += an.vy * dt;
          an.z = 5 + Math.abs(Math.sin(this.simTime * 7 + i)) * 5;
        } else {
          const prevX = an.x;
          const prevY = an.y;
          this.tryMoveEntity(an, an.vx * dt, an.vy * dt, 7, owTile, true, true);
          const movedDist = Math.hypot(an.x - prevX, an.y - prevY);
          const wantedDist = Math.hypot(an.vx * dt, an.vy * dt);
          if (wantedDist > 0.05 && movedDist < wantedDist * 0.25) {
            const spd = Math.max(16, Math.hypot(an.vx, an.vy));
            const newAng = Math.atan2(-an.vy, -an.vx) + (Math.random() - 0.5) * 1.4;
            an.vx = Math.cos(newAng) * spd;
            an.vy = Math.sin(newAng) * spd;
            if (Math.abs(an.vx) > 0.5) an.facing = an.vx >= 0 ? 1 : -1;
            an.wanderTimer = 1.0 + Math.random() * 1.6;
          }
          if (an.penBounds) {
            const minX = an.penBounds.minTx * TILE_SIZE + 10;
            const maxX = (an.penBounds.maxTx + 1) * TILE_SIZE - 10;
            const minY = an.penBounds.minTy * TILE_SIZE + 10;
            const maxY = (an.penBounds.maxTy + 1) * TILE_SIZE - 10;
            if (an.x < minX) {
              an.x = minX;
              an.vx = Math.abs(an.vx);
            } else if (an.x > maxX) {
              an.x = maxX;
              an.vx = -Math.abs(an.vx);
            }
            if (an.y < minY) {
              an.y = minY;
              an.vy = Math.abs(an.vy);
            } else if (an.y > maxY) {
              an.y = maxY;
              an.vy = -Math.abs(an.vy);
            }
          }
          an.z = 0;
        }
      } else {
        an.z = an.flying ? Math.max(0, (an.z ?? 0) - dt * 12) : 0;
      }
      }
    } finally {
      this.isUpdatingAnimals = false;
    }
    this.animals = this.animals.filter((a) => Boolean(a) && !a.dead);
    if (pendingHusbandryCull) {
      this.runVillageHusbandryCycle(false);
    }
  }

  public isBedOwnedByPlayer(tx: number, ty: number): boolean {
    if (this.currentZone.kind === 'interior') {
      const zid = this.currentZone.id;
      if (
        zid.startsWith('hall_') ||
        zid.startsWith('smithy_') ||
        zid.startsWith('millhouse_') ||
        zid.startsWith('sawmill_') ||
        zid.startsWith('tannery_') ||
        zid.startsWith('storehouse_') ||
        zid.startsWith('apothecary_') ||
        zid.startsWith('butchery_') ||
        zid.startsWith('fishery_') ||
        zid.startsWith('tavern_') ||
        zid.startsWith('brewery_') ||
        zid.startsWith('cottage_')
      ) {
        return false;
      }
      const deededAway = this.buildings.some(
        (b) =>
          (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
          Math.hypot(b.anchorTx - this.currentZone.returnTx, b.anchorTy - this.currentZone.returnTy) <= 8
      );
      return !deededAway;
    }

    const isPlayerPlaced = this.tileOverrides.has(`${tx},${ty}`);
    if (!isPlayerPlaced) return false;
    const deededAway = this.buildings.some(
      (b) =>
        (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
        Math.hypot(b.anchorTx - tx, b.anchorTy - ty) <= 6
    );
    if (deededAway) return false;
    const nearStronghold = Boolean(this.isTileClaimedByPlayer(tx, ty)) || this.strongholds.some((s) => Math.hypot(s.tx - tx, s.ty - ty) <= 18);
    if (nearStronghold) return true;
    const nearTown = this.towns.some((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 18);
    return !nearTown;
  }

  private sleepAtTile(tx: number, ty: number, tile: 'bed' | 'bedroll') {
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    if (!this.isBedOwnedByPlayer(tx, ty)) {
      this.spawnFloatingText(cx, cy - 18, 'Not your bed — rest at an Inn!', '#e05545', 1.0);
      this.callbacks.onChronicle(
        'Private Quarters',
        'You do not own this bed. Rest only in beds you crafted/built or pay coin at a village Inn.',
        'system'
      );
      return;
    }
    this.sleepUntilDawn(tile === 'bed' ? 1.0 : 0.78);
  }

  public sleepUntilDawn(quality = 1.0, innTown?: TownInfo, coinCost = 0) {
    if (this.timedAction) return;
    if (innTown && coinCost > 0 && this.character.gold < coinCost) return;
    this.timedAction = {
      kind: 'sleep',
      label: innTown ? `Resting at ${innTown.name.split(' ')[0]} Inn...` : 'Sleeping Until Dawn...',
      elapsed: 0,
      duration: 2.2,
      accentColor: '#9ab6f5',
    };
    this.timedActionMeta = {
      kind: 'sleep',
      sleepQuality: quality,
      innTown,
      coinCost,
      particleTimer: 0,
    };
    this.emitHud();
  }

  private backfillLegacyNpcTowns() {
    for (const npc of this.npcs) {
      if (npc.townName || npc.faction === 'patron') continue;
      const refTx = npc.homeTx ?? npc.workTx ?? Math.floor(npc.x / TILE_SIZE);
      const refTy = npc.homeTy ?? npc.workTy ?? Math.floor(npc.y / TILE_SIZE);
      let best: TownInfo | undefined;
      let bestD = 28;
      for (const t of this.towns) {
        const d = Math.hypot(t.tx - refTx, t.ty - refTy);
        if (d <= bestD) {
          bestD = d;
          best = t;
        }
      }
      if (best) {
        npc.townName = best.name;
      }
    }
  }

  private ensureSettlementCoops() {
    for (const town of this.towns) {
      let hasCoop = false;
      for (let dy = -12; dy <= 12 && !hasCoop; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          if (this.worldStore.getTile(town.tx + dx, town.ty + dy) === 'raven_coop') {
            hasCoop = true;
            break;
          }
        }
      }
      if (hasCoop) continue;

      const prefTx = town.tx + 3;
      const prefTy = town.ty - 2;
      const prefTile = this.worldStore.getTile(prefTx, prefTy);
      if (
        !isTileSolid(prefTile) &&
        prefTile !== 'water' &&
        prefTile !== 'wood_floor' &&
        prefTile !== 'stone_floor' &&
        prefTile !== 'door'
      ) {
        this.worldStore.setTile(prefTx, prefTy, 'raven_coop', 130, 130);
        const frontTile = this.worldStore.getTile(prefTx, prefTy + 1);
        if (frontTile === 'grass' || frontTile === 'forest_floor' || frontTile === 'marsh') {
          this.worldStore.setTile(prefTx, prefTy + 1, 'cobble_path');
        }
      } else {
        const spot = this.worldStore.findNearestWalkableTile(town.tx + 2, town.ty, 6, true);
        if (spot) {
          this.worldStore.setTile(spot.tx, spot.ty, 'raven_coop', 130, 130);
        }
      }
    }
  }

  private ensureSettlementDoctors() {
    const docDefs: Array<{ name: string; gender: 'male' | 'female' }> = [
      { name: 'Chirurgeon Aldric', gender: 'male' },
      { name: 'Apothecary Lysandra', gender: 'female' },
      { name: 'Physician Corin', gender: 'male' },
      { name: 'Herbalist Miriel', gender: 'female' },
      { name: 'Sawbones Halvard', gender: 'male' },
      { name: 'Leech-Mistress Vesper', gender: 'female' },
    ];
    const butcherDefs: Array<{ name: string; gender: 'male' | 'female' }> = [
      { name: 'Butcher Torvin', gender: 'male' },
      { name: 'Abattoir Master Gora', gender: 'female' },
      { name: 'Cleaver-Jack Borin', gender: 'male' },
      { name: 'Salter Maren', gender: 'female' },
      { name: 'Sausage-Wright Odo', gender: 'male' },
      { name: 'Tallow-Master Krag', gender: 'male' },
    ];
    const hunterDefs: Array<{ name: string; gender: 'male' | 'female' }> = [
      { name: 'Ranger Corwin', gender: 'male' },
      { name: 'Tracker Ysolda', gender: 'female' },
      { name: 'Huntsman Fenric', gender: 'male' },
      { name: 'Bow-Warden Lyra', gender: 'female' },
      { name: 'Stalker Bracken', gender: 'male' },
      { name: 'Fell-Tracker Vane', gender: 'male' },
    ];
    const races: RaceId[] = ['human', 'elf', 'dwarf', 'ashborn'];
    this.towns.forEach((town, idx) => {
      const factionId = this.getTownFaction(town);
      const faction: WorldNPC['faction'] =
        factionId === 'hearthwardens' ? 'merchant' : factionId === 'ashen_order' ? 'hermit' : 'guild';
      const townSlug = town.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');

      // Align legacy doctor Apothecary coordinates with the expanded south layout (tx - 5)
      const existingDoc = this.npcs.find(
        (n) => !n.dead && !n.recruited && n.occupation === 'doctor' && this.isNpcResidentOfTown(n, town)
      );
      if (existingDoc) {
        if (existingDoc.workTx === town.tx - 6 && existingDoc.workDoorTx === town.tx - 6) {
          existingDoc.workTx = town.tx - 5;
          existingDoc.workDoorTx = town.tx - 5;
        }
        if (existingDoc.id.startsWith('doctor_')) {
          this.ensureUniqueRuntimeNpcIdentity(existingDoc);
        }
      } else {
        const spot = this.worldStore.findNearestWalkableTile(town.tx - 5, town.ty + 14, 4, true);
        const def = docDefs[idx % docDefs.length];
        const npc: WorldNPC = {
          id: `doctor_${townSlug}`,
          name: def.name,
          roleTitle: `${town.name.split(' ')[0]} Chirurgeon & Apothecary`,
          faction,
          factionId,
          occupation: 'doctor',
          race: races[(idx + (town.kind === 'marsh_haven' ? 3 : 0)) % races.length],
          gender: def.gender,
          townName: town.name,
          x: spot.tx * TILE_SIZE + 16,
          y: spot.ty * TILE_SIZE + 16,
          homeTx: spot.tx,
          homeTy: spot.ty,
          workTx: town.tx - 5,
          workTy: town.ty + 14,
          workDoorTx: town.tx - 5,
          workDoorTy: town.ty + 15,
          spriteKey: 'doctor',
          persona: `Tends the infirmary of ${town.name} with poultices, bloodletting tools, and herbal tonics.`,
          canTrade: true,
          canRecruit: false,
          recruited: false,
          hp: 95,
          maxHp: 95,
        };
        this.ensureUniqueRuntimeNpcIdentity(npc);
        this.npcs.push(npc);
      }

      const existingButcher = this.npcs.find(
        (n) => !n.dead && !n.recruited && n.occupation === 'butcher' && this.isNpcResidentOfTown(n, town)
      );
      if (existingButcher) {
        if (existingButcher.id.startsWith('butcher_')) {
          this.ensureUniqueRuntimeNpcIdentity(existingButcher);
        }
      } else {
        const bSpot = this.worldStore.findNearestWalkableTile(town.tx - 11, town.ty + 14, 4, true);
        const def = butcherDefs[idx % butcherDefs.length];
        const npc: WorldNPC = {
          id: `butcher_${townSlug}`,
          name: def.name,
          roleTitle: `${town.name.split(' ')[0]} Master Butcher`,
          faction: factionId === 'ashen_order' ? 'hermit' : 'merchant',
          factionId,
          occupation: 'butcher',
          race: races[(idx + 2) % races.length],
          gender: def.gender,
          townName: town.name,
          x: bSpot.tx * TILE_SIZE + 16,
          y: bSpot.ty * TILE_SIZE + 16,
          homeTx: bSpot.tx,
          homeTy: bSpot.ty,
          workTx: town.tx - 11,
          workTy: town.ty + 14,
          workDoorTx: town.tx - 11,
          workDoorTy: town.ty + 15,
          spriteKey: 'butcher',
          persona: `Dresses hunted carcasses into fresh cuts, smoked boar ham, tallow, and cured hides inside ${town.name}'s Butchery.`,
          canTrade: true,
          canRecruit: false,
          recruited: false,
          hp: 95,
          maxHp: 95,
        };
        this.ensureUniqueRuntimeNpcIdentity(npc);
        this.npcs.push(npc);
      }

      const existingHunter = this.npcs.find(
        (n) => !n.dead && !n.recruited && n.occupation === 'hunter' && this.isNpcResidentOfTown(n, town)
      );
      if (existingHunter) {
        if (existingHunter.id.startsWith('hunter_')) {
          this.ensureUniqueRuntimeNpcIdentity(existingHunter);
        }
      } else {
        const hSpot = this.worldStore.findNearestWalkableTile(town.tx + 9, town.ty + 14, 4, true);
        const def = hunterDefs[idx % hunterDefs.length];
        const npc: WorldNPC = {
          id: `hunter_${townSlug}`,
          name: def.name,
          roleTitle: `${town.name.split(' ')[0]} Town Hunter`,
          faction,
          factionId,
          occupation: 'hunter',
          race: races[(idx + 1) % races.length],
          gender: def.gender,
          townName: town.name,
          x: hSpot.tx * TILE_SIZE + 16,
          y: hSpot.ty * TILE_SIZE + 16,
          homeTx: hSpot.tx,
          homeTy: hSpot.ty,
          workTx: town.tx - 11,
          workTy: town.ty + 14,
          spriteKey: 'hunter',
          persona: `Stalks stags, wild boars, and wolves beyond ${town.name}'s walls, hauling carcasses straight to the town Butchery.`,
          canTrade: true,
          canRecruit: false,
          recruited: false,
          hp: 110,
          maxHp: 110,
        };
        this.ensureUniqueRuntimeNpcIdentity(npc);
        this.npcs.push(npc);
      }
    });
  }

  public getTownForNpc(npc: WorldNPC): TownInfo {
    if (npc.townName) {
      const exact = this.towns.find((t) => t.name === npc.townName);
      if (exact) return exact;
    }
    let best = this.towns[0] ?? { name: 'Oakhaven Guildhall', tx: 12, ty: 20, kind: 'guild_citadel' as const };
    let bestD = Infinity;
    for (const t of this.towns) {
      let refTx = npc.x / TILE_SIZE;
      let refTy = npc.y / TILE_SIZE;
      if (npc.insideZoneId) {
        if (this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
          refTx = this.currentZone.returnTx;
          refTy = this.currentZone.returnTy;
        } else {
          const m = npc.insideZoneId.match(/_(-?\d+)_(-?\d+)$/);
          refTx = m ? Number(m[1]) : (npc.workDoorTx ?? npc.homeDoorTx ?? npc.homeTx ?? refTx);
          refTy = m ? Number(m[2]) : (npc.workDoorTy ?? npc.homeDoorTy ?? npc.homeTy ?? refTy);
        }
      }
      const d = Math.hypot(t.tx - refTx, t.ty - refTy);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }

  public getSettlementEconomyForNpc(npc: WorldNPC): {
    town: TownInfo;
    settlement: SettlementEconomy;
    towns: TownInfo[];
  } {
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const town = this.getTownForNpc(npc);
    return {
      town,
      settlement: econMap[town.name],
      towns: this.towns,
    };
  }

  public getInnSleepInfo(npc: WorldNPC): { available: boolean; cost: number; townName: string; lockedReason: string | null } {
    const town = this.getTownForNpc(npc);
    const offersInn =
      npc.occupation === 'elder' ||
      npc.occupation === 'merchant' ||
      npc.faction === 'merchant' ||
      npc.faction === 'guild';
    const rep = this.character.factions[npc.factionId] ?? 0;
    const cost = rep >= 30 ? 700 : 1100;
    return {
      available: offersInn,
      cost,
      townName: town.name,
      lockedReason: rep < 0 ? 'Refused — Unfriendly standing' : null,
    };
  }

  public restAtNpcInn(npc: WorldNPC): { ok: boolean; message: string } {
    const info = this.getInnSleepInfo(npc);
    if (!info.available) return { ok: false, message: 'No inn quarters available here.' };
    if (info.lockedReason) return { ok: false, message: info.lockedReason };
    if (this.character.gold < info.cost) {
      return { ok: false, message: `Requires ${formatCurrency(info.cost)} to lodge until dawn.` };
    }
    const town = this.getTownForNpc(npc);
    this.sleepUntilDawn(1.0, town, info.cost);
    return { ok: true, message: `Lodged in ${town.name} for ${formatCurrency(info.cost)}. Awakened refreshed at Dawn!` };
  }

  public getDoctorTreatmentInfo(npc: WorldNPC): {
    available: boolean;
    cost: number;
    needsCare: boolean;
    lockedReason: string | null;
  } {
    const role = npc.roleTitle.toLowerCase();
    const isDoctor =
      npc.occupation === 'doctor' ||
      role.includes('doctor') ||
      role.includes('chirurgeon') ||
      role.includes('apothecary') ||
      role.includes('physician');
    const rep = this.character.factions[npc.factionId] ?? 0;
    const eff = this.getEffectiveStats();
    const maxStamina = this.character.stats.maxStamina;
    const needsCare =
      this.player.hp < eff.maxHp ||
      this.player.stamina < maxStamina ||
      this.player.warmth < 95 ||
      this.player.wetness > 5;
    return {
      available: isDoctor,
      cost: rep >= 30 ? 800 : 1200,
      needsCare,
      lockedReason: rep < 0 ? 'Refused — Unfriendly standing' : null,
    };
  }

  public treatPlayerAtDoctor(npc: WorldNPC): { ok: boolean; message: string } {
    const info = this.getDoctorTreatmentInfo(npc);
    if (!info.available) return { ok: false, message: 'No infirmary care available here.' };
    if (info.lockedReason) return { ok: false, message: info.lockedReason };
    if (!info.needsCare) return { ok: false, message: 'You are already hale, warm, and well-rested.' };
    if (this.character.gold < info.cost) {
      return { ok: false, message: `Requires ${formatCurrency(info.cost)} for infirmary treatment.` };
    }
    const { settlement } = this.getSettlementEconomyForNpc(npc);
    const eff = this.getEffectiveStats();
    this.character.gold -= info.cost;
    settlement.treasuryGold += info.cost;
    this.player.hp = eff.maxHp;
    this.player.stamina = this.character.stats.maxStamina;
    this.player.warmth = 100;
    this.player.wetness = 0;
    sfx.levelUp();
    this.spawnParticles(this.player.x, this.player.y, '#63e6be', 10, 50);
    this.spawnFloatingText(this.player.x, this.player.y - 22, 'Mended & Warmed!', '#63e6be', 1.1);
    this.emitHud();
    return {
      ok: true,
      message: `${npc.name.split(' ')[0]} dressed your wounds and restored warmth for ${formatCurrency(info.cost)}.`,
    };
  }

  public buyItemFromNpcVendor(npc: WorldNPC, itemId: string, count: number): { ok: boolean; message: string } {
    if (isAnimalRace(this.character.race)) {
      return { ok: false, message: 'Wild animals cannot trade with coin — live off the land using Forage (Z)!' };
    }
    const personalRel = this.getNpcRelationship(npc);
    if (personalRel.affinity <= -35) {
      return { ok: false, message: `${npc.name.split(' ')[0]} refuses personal trade over bad blood (Affinity ${personalRel.affinity}).` };
    }
    const { town, settlement, towns } = this.getSettlementEconomyForNpc(npc);
    const lawCharter = getSettlementLawCharter(town.name, { regionId: this.activeRegionId, factionId: npc.factionId });
    const lawPricing = getSettlementPriceMultiplier(
      lawCharter,
      this.worldSave.settlementLawState?.[town.name],
      this.character.factions[npc.factionId] ?? 0,
      this.worldSave.day
    );
    if (lawPricing.refused) {
      return { ok: false, message: lawPricing.reason ?? `Trade refused in ${town.name}.` };
    }
    const quote = quoteItemInSettlement(itemId, settlement, towns, town, this.worldSave.weather, this.character, npc.factionId);
    if (quote.lockedReason) return { ok: false, message: quote.lockedReason };
    if (quote.stock < count) return { ok: false, message: `Only ${quote.stock} left in town stock.` };
    const npcLang = getNpcSpokenLanguage(npc);
    const npcFluency = this.getPlayerLanguageFluency(npcLang);
    const isStudy = isLanguageStudyItem(itemId);
    const isBasicFood = MARKET_ITEM_META[itemId]?.category === 'food';
    const langTrade = getLanguageTradeModifier(npcFluency, {
      isStudyItem: isStudy,
      isBasicSurvival: isBasicFood,
      languageName: LANGUAGE_META[npcLang].shortName,
    });
    if (!langTrade.allowed) {
      return { ok: false, message: langTrade.note ?? 'Language barrier prevents this purchase.' };
    }
    const priceMult =
      getConsequenceProfile(
        this.worldSave.consequences,
        this.character.factions,
        this.worldSave.threefoldEnding
      ).shopPriceMult *
      lawPricing.multiplier *
      langTrade.priceMult;
    const unitPrice = Math.max(1, Math.round(quote.buyPrice * priceMult));
    const totalCost = unitPrice * count;
    if (this.character.gold < totalCost) return { ok: false, message: `Requires ${formatCurrency(totalCost)}.` };
    if (!canFitItemInPack(this.character, itemId)) {
      return { ok: false, message: 'Pack Full! Drop items or buy a larger pack.' };
    }
    const settlementResident = this.colonists.find((c) => c.id === npc.id);
    if (settlementResident && settlementResident.profession === 'merchant') {
      const sRes = tradeBuyFromSettlementStorage(
        this.ensureSettlementState(),
        itemId,
        count,
        unitPrice,
        this.character.gold
      );
      if (!sRes.ok) return { ok: false, message: sRes.message };
      this.character.gold -= sRes.costCopper;
      this.addItem(itemId, count);
      sfx.catchFish();
      this.emitHud();
      return { ok: true, message: sRes.message };
    }
    this.character.gold -= totalCost;
    settlement.treasuryGold += totalCost;
    settlement.stock[itemId] = Math.max(0, (settlement.stock[itemId] ?? 0) - count);
    this.addItem(itemId, count);
    sfx.catchFish();
    this.emitHud();
    const feeNote =
      langTrade.surchargePct > 0
        ? ` (includes +${langTrade.surchargePct}% ${LANGUAGE_META[npcLang].shortName} barrier fee)`
        : langTrade.isStudyBypass
          ? ' (pointed at illustrated cover!)'
          : '';
    return {
      ok: true,
      message: `Bought ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${formatCurrency(totalCost)}${feeNote}.`,
    };
  }

  public sellItemToNpcVendor(npc: WorldNPC, itemId: string, count: number): { ok: boolean; message: string } {
    if (isAnimalRace(this.character.race)) {
      return { ok: false, message: 'Wild animals cannot trade with coin — live off the land using Forage (Z)!' };
    }
    const personalRel = this.getNpcRelationship(npc);
    if (personalRel.affinity <= -35) {
      return { ok: false, message: `${npc.name.split(' ')[0]} refuses to buy from a bitter rival.` };
    }
    if (!Number.isSafeInteger(count) || count <= 0) {
      return { ok: false, message: 'Choose a valid quantity to sell.' };
    }
    const have = this.getItemCount(itemId);
    if (have < count) return { ok: false, message: 'Not enough in pack.' };
    const { town, settlement, towns } = this.getSettlementEconomyForNpc(npc);
    const lawCharter = getSettlementLawCharter(town.name, { regionId: this.activeRegionId, factionId: npc.factionId });
    const lawPricing = getSettlementPriceMultiplier(
      lawCharter,
      this.worldSave.settlementLawState?.[town.name],
      this.character.factions[npc.factionId] ?? 0,
      this.worldSave.day
    );
    if (lawPricing.refused) {
      return { ok: false, message: lawPricing.reason ?? `Trade refused in ${town.name}.` };
    }
    if ((this.character.factions[npc.factionId] ?? 0) < 0) {
      return { ok: false, message: 'Refused due to Unfriendly faction standing.' };
    }
    const sellLang = getNpcSpokenLanguage(npc);
    const sellFluency = this.getPlayerLanguageFluency(sellLang);
    if (sellFluency < 25) {
      return {
        ok: false,
        message: `Language Barrier: Reach 25% ${LANGUAGE_META[sellLang].shortName} (have ${sellFluency}%) to haggle sales with ${npc.name.split(' ')[0]}. Buy a Phrasebook first!`,
      };
    }
    const inventoryItem = this.character.inventory.find((item) => item.id === itemId);
    const freshness = inventoryItem?.perishDays ? inventoryItem.freshness ?? 100 : 100;
    const quote = quoteItemInSettlement(
      itemId,
      settlement,
      towns,
      town,
      this.worldSave.weather,
      this.character,
      npc.factionId,
      freshness
    );
    const sale = quoteSaleBatch(
      itemId,
      count,
      settlement,
      towns,
      town,
      this.worldSave.weather,
      this.character,
      npc.factionId,
      freshness
    );
    if (sale.count !== count) {
      if (sale.count === 0 && settlement.treasuryGold < quote.sellPrice) {
        return { ok: false, message: `${town.name} treasury cannot afford this item right now.` };
      }
      const capacity = Math.max(0, (MARKET_ITEM_META[itemId]?.targetStock ?? 8) * 3 - quote.stock);
      return {
        ok: false,
        message:
          capacity < count
            ? `${town.name} can only take ${capacity} more at current stock.`
            : `${town.name} can only afford ${sale.count} at current demand.`,
      };
    }
    const totalPayout = sale.totalPayout;
    const settlementResident = this.colonists.find((c) => c.id === npc.id);
    if (settlementResident && settlementResident.profession === 'merchant') {
      const unitSell = Math.max(1, Math.round(totalPayout / count));
      const sRes = tradeSellToSettlementStorage(this.ensureSettlementState(), itemId, count, unitSell);
      if (!sRes.ok) return { ok: false, message: sRes.message };
      this.consumeItem(itemId, count);
      this.character.gold += sRes.payoutCopper;
      sfx.catchFish();
      this.emitHud();
      return { ok: true, message: sRes.message };
    }
    this.consumeItem(itemId, count);
    this.character.gold += totalPayout;
    settlement.treasuryGold -= totalPayout;
    settlement.stock[itemId] = (settlement.stock[itemId] ?? 0) + count;
    sfx.catchFish();
    this.emitHud();
    return {
      ok: true,
      message: `Sold ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${formatCurrency(totalPayout)}${
        inventoryItem?.perishDays && freshness < 65 ? ' (reduced for freshness)' : ''
      }.`,
    };
  }

  public sellEquipmentToNpcVendor(
    npc: WorldNPC,
    kind: 'weapon' | 'shield' | 'armor',
    equipId: string
  ): { ok: boolean; message: string } {
    const { town, settlement } = this.getSettlementEconomyForNpc(npc);
    if ((this.character.factions[npc.factionId] ?? 0) < 0) {
      return { ok: false, message: 'Refused due to Unfriendly standing.' };
    }
    const specMult =
      npc.occupation === 'blacksmith' ? 0.92 : settlement.specialization === 'mining_forge' ? 0.85 : 0.78;
    let name = '';
    let value = 0;

    if (kind === 'weapon') {
      if (isWeaponEquipped(this.character, equipId)) return { ok: false, message: 'Unequip before selling.' };
      const w = this.character.weapons.find((x) => x.id === equipId);
      if (!w) return { ok: false, message: 'Weapon not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(w, 'weapon') * specMult));
      name = w.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.weapons = this.character.weapons.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`weapon:${equipId}`];
      this.character.hotbar = this.character.hotbar.map((s) =>
        s && s.kind === 'weapon' && s.refId === equipId ? null : s
      );
    } else if (kind === 'shield') {
      if (equipId === this.character.equippedShieldId) return { ok: false, message: 'Unequip before selling.' };
      const s = this.character.shields.find((x) => x.id === equipId);
      if (!s) return { ok: false, message: 'Shield not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(s, 'shield') * specMult));
      name = s.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.shields = this.character.shields.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`shield:${equipId}`];
      this.character.hotbar = this.character.hotbar.map((slot) =>
        slot && slot.kind === 'shield' && slot.refId === equipId ? null : slot
      );
    } else {
      if (isArmorEquipped(this.character, equipId)) {
        return { ok: false, message: 'Unequip before selling.' };
      }
      const a = this.character.armors.find((x) => x.id === equipId);
      if (!a) return { ok: false, message: 'Armor not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(a, 'armor') * specMult));
      name = a.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.armors = this.character.armors.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`armor:${equipId}`];
    }

    settlement.treasuryGold -= value;
    this.character.gold += value;
    sfx.catchFish();
    this.emitHud();
    return { ok: true, message: `Sold ${name} to ${npc.name.split(' ')[0]} for ${formatCurrency(value)}.` };
  }

  public restOnBenchAt(tx: number, ty: number, tile: 'oak_bench' | 'oak_stool' = 'oak_bench'): void {
    const eff = this.getEffectiveStats();
    const maxStam = this.character.stats.maxStamina;
    const prevStam = this.player.stamina;
    const prevWarmth = this.player.warmth;
    this.player.stamina = Math.min(maxStam, this.player.stamina + 26);
    if (this.currentZone.kind === 'interior') {
      this.player.warmth = Math.min(100, this.player.warmth + 10);
      this.player.hp = Math.min(eff.maxHp, this.player.hp + 2);
    } else {
      this.player.warmth = Math.min(100, this.player.warmth + 4);
    }
    const gainedStam = Math.round(this.player.stamina - prevStam);
    const gainedWarmth = Math.round(this.player.warmth - prevWarmth);
    const bx = tx * TILE_SIZE + 16;
    const by = ty * TILE_SIZE + 12;
    this.spawnParticles(bx, by, '#f7d66d', 6, 36);
    const seatShort = tile === 'oak_stool' ? 'Stool' : 'Bench';
    const seatFull = tile === 'oak_stool' ? 'Oak Stool' : 'Oak Bench';
    if (this.currentInteriorBuildingKind === 'tavern' || this.currentInteriorBuildingKind === 'brewery') {
      grantSurvivalBuff(this.survivalBuffs, 'tavern_revelry');
    } else if (this.isNearHeat(bx, by)) {
      grantSurvivalBuff(this.survivalBuffs, 'hearth_warmth');
    }
    const note =
      gainedStam > 0 || gainedWarmth > 0
        ? `Rested on ${seatShort}${gainedStam > 0 ? ` · +${gainedStam} Stamina` : ''}${gainedWarmth > 0 ? ` · +${gainedWarmth} Warmth` : ''}`
        : `Seated on ${seatFull}`;
    this.spawnFloatingText(bx, by - 14, note, '#f7d66d', 0.95);
    this.emitHud();
  }

  public getNearestMarketContext(): {
    town: TownInfo;
    settlement: SettlementEconomy;
    towns: TownInfo[];
    weather: WeatherType;
    factionId: FactionId;
    isRemoteStall: boolean;
    merchantNpc?: WorldNPC | null;
  } {
    const refTx =
      this.currentZone.kind === 'overworld'
        ? Math.floor(this.player.x / TILE_SIZE)
        : this.currentZone.returnTx;
    const refTy =
      this.currentZone.kind === 'overworld'
        ? Math.floor(this.player.y / TILE_SIZE)
        : this.currentZone.returnTy;
    const exactTown = this.getTownForPoint(refTx, refTy, 28);
    let town = exactTown;
    if (!town) {
      let best: TownInfo = this.towns[0] ?? { name: 'Oakhaven Guildhall', tx: 12, ty: 20, kind: 'guild_citadel' };
      let bestD = Infinity;
      for (const t of this.towns) {
        const d = Math.hypot(t.tx - refTx, t.ty - refTy);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      town = best;
    }
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const factionId: FactionId =
      town.kind === 'guild_citadel'
        ? 'guild'
        : town.kind === 'marsh_haven'
          ? 'ashen_order'
          : 'hearthwardens';
    const merchantNpc =
      this.npcs
        .filter(
          (n) =>
            !n.dead &&
            n.canTrade &&
            (n.townName === town!.name ||
              (this.currentZone.kind === 'overworld' &&
                Math.hypot(n.x - this.player.x, n.y - this.player.y) <= 14 * TILE_SIZE))
        )
        .sort((a, b) => {
          const scoreA =
            (a.occupation === 'merchant' ? 0 : 1) * 10000 +
            Math.hypot(a.x - this.player.x, a.y - this.player.y);
          const scoreB =
            (b.occupation === 'merchant' ? 0 : 1) * 10000 +
            Math.hypot(b.x - this.player.x, b.y - this.player.y);
          return scoreA - scoreB;
        })[0] ?? null;
    return {
      town,
      settlement: econMap[town.name],
      towns: this.towns,
      weather: this.worldSave.weather,
      factionId,
      isRemoteStall: !exactTown,
      merchantNpc,
    };
  }

  public buyItemAtMarketStall(itemId: string, count: number): { ok: boolean; message: string } {
    if (isAnimalRace(this.character.race)) {
      return { ok: false, message: 'Wild animals cannot trade at market stalls — forage off the land (Z)!' };
    }
    if (!Number.isSafeInteger(count) || count <= 0) {
      return { ok: false, message: 'Select a valid quantity to buy.' };
    }
    const { town, settlement, towns, weather, factionId } = this.getNearestMarketContext();
    const lawCharter = getSettlementLawCharter(town.name, { regionId: this.activeRegionId, factionId });
    const lawPricing = getSettlementPriceMultiplier(
      lawCharter,
      this.worldSave.settlementLawState?.[town.name],
      this.character.factions[factionId] ?? 0,
      this.worldSave.day
    );
    if (lawPricing.refused) {
      return { ok: false, message: lawPricing.reason ?? `Trade refused in ${town.name}.` };
    }
    const quote = quoteItemInSettlement(itemId, settlement, towns, town, weather, this.character, factionId);
    if (quote.lockedReason) return { ok: false, message: quote.lockedReason };
    if (quote.stock < count) return { ok: false, message: `Only ${quote.stock} left at this stall.` };
    const stallLang = getSettlementLanguage({ name: town.name, kind: town.kind, factionId });
    const stallFluency = this.getPlayerLanguageFluency(stallLang);
    const isStudy = isLanguageStudyItem(itemId);
    const isBasicFood = MARKET_ITEM_META[itemId]?.category === 'food';
    const langTrade = getLanguageTradeModifier(stallFluency, {
      isStudyItem: isStudy,
      isBasicSurvival: isBasicFood,
      languageName: LANGUAGE_META[stallLang].shortName,
    });
    if (!langTrade.allowed) {
      return { ok: false, message: langTrade.note ?? 'Language barrier prevents this purchase.' };
    }
    const priceMult =
      getConsequenceProfile(
        this.worldSave.consequences,
        this.character.factions,
        this.worldSave.threefoldEnding
      ).shopPriceMult *
      lawPricing.multiplier *
      langTrade.priceMult;
    const totalCost = Math.max(1, Math.round(quote.buyPrice * priceMult)) * count;
    if (this.character.gold < totalCost) return { ok: false, message: `Requires ${formatCurrency(totalCost)}.` };
    if (!canFitItemInPack(this.character, itemId)) {
      return { ok: false, message: 'Pack Full! Drop items or buy a larger pack.' };
    }
    this.character.gold -= totalCost;
    settlement.treasuryGold += totalCost;
    settlement.stock[itemId] = Math.max(0, (settlement.stock[itemId] ?? 0) - count);
    this.addItem(itemId, count);
    sfx.catchFish();
    this.emitHud();
    return {
      ok: true,
      message: `Bought ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${formatCurrency(totalCost)}${langTrade.surchargePct > 0 ? ` (+${langTrade.surchargePct}% ${LANGUAGE_META[stallLang].shortName} fee)` : ''}.`,
    };
  }

  public sellItemAtMarketStall(itemId: string, count: number): { ok: boolean; message: string } {
    if (isAnimalRace(this.character.race)) {
      return { ok: false, message: 'Wild animals cannot trade at market stalls — forage off the land (Z)!' };
    }
    if (!Number.isSafeInteger(count) || count <= 0) {
      return { ok: false, message: 'Select a valid quantity to sell.' };
    }
    const have = this.getItemCount(itemId);
    if (have < count) return { ok: false, message: 'Not enough in pack.' };
    const { town, settlement, towns, weather, factionId } = this.getNearestMarketContext();
    const lawCharter = getSettlementLawCharter(town.name, { regionId: this.activeRegionId, factionId });
    const lawPricing = getSettlementPriceMultiplier(
      lawCharter,
      this.worldSave.settlementLawState?.[town.name],
      this.character.factions[factionId] ?? 0,
      this.worldSave.day
    );
    if (lawPricing.refused) {
      return { ok: false, message: lawPricing.reason ?? `Trade refused in ${town.name}.` };
    }
    if ((this.character.factions[factionId] ?? 0) < 0) {
      return { ok: false, message: 'Merchants refuse trade while your standing is Unfriendly.' };
    }
    const inventoryItem = this.character.inventory.find((item) => item.id === itemId);
    const freshness = inventoryItem?.perishDays ? inventoryItem.freshness ?? 100 : 100;
    const quote = quoteItemInSettlement(itemId, settlement, towns, town, weather, this.character, factionId, freshness);
    const sale = quoteSaleBatch(itemId, count, settlement, towns, town, weather, this.character, factionId, freshness);
    if (sale.count !== count) {
      if (sale.count === 0 && settlement.treasuryGold < quote.sellPrice) {
        return { ok: false, message: `${town.name} stall purse cannot afford this trade right now.` };
      }
      const capacity = Math.max(0, (MARKET_ITEM_META[itemId]?.targetStock ?? 8) * 3 - quote.stock);
      return {
        ok: false,
        message:
          capacity < count
            ? `Stall bin can only take ${capacity} more at current stock.`
            : `Stall purse can only afford ${sale.count} at current demand.`,
      };
    }
    this.consumeItem(itemId, count);
    this.character.gold += sale.totalPayout;
    settlement.treasuryGold -= sale.totalPayout;
    settlement.stock[itemId] = (settlement.stock[itemId] ?? 0) + count;
    sfx.catchFish();
    this.emitHud();
    return {
      ok: true,
      message: `Sold ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${formatCurrency(sale.totalPayout)}${
        inventoryItem?.perishDays && freshness < 65 ? ' (reduced for freshness)' : ''
      }.`,
    };
  }

  public sellEquipAtMarketStall(kind: 'weapon' | 'shield' | 'armor', equipId: string): { ok: boolean; message: string } {
    const { town, settlement, factionId } = this.getNearestMarketContext();
    if ((this.character.factions[factionId] ?? 0) < 0) {
      return { ok: false, message: 'Merchants refuse trade while your standing is Unfriendly.' };
    }
    let name = '';
    let value = 0;
    if (kind === 'weapon') {
      if (isWeaponEquipped(this.character, equipId)) return { ok: false, message: 'Unequip before selling.' };
      const w = this.character.weapons.find((x) => x.id === equipId);
      if (!w) return { ok: false, message: 'Weapon not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(w, 'weapon') * 0.8));
      name = w.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `Stall purse (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.weapons = this.character.weapons.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`weapon:${equipId}`];
      this.character.hotbar = this.character.hotbar.map((s) => (s && s.kind === 'weapon' && s.refId === equipId ? null : s));
    } else if (kind === 'shield') {
      if (equipId === this.character.equippedShieldId) return { ok: false, message: 'Unequip before selling.' };
      const s = this.character.shields.find((x) => x.id === equipId);
      if (!s) return { ok: false, message: 'Shield not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(s, 'shield') * 0.8));
      name = s.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `Stall purse (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.shields = this.character.shields.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`shield:${equipId}`];
      this.character.hotbar = this.character.hotbar.map((slot) => (slot && slot.kind === 'shield' && slot.refId === equipId ? null : slot));
    } else {
      if (isArmorEquipped(this.character, equipId)) return { ok: false, message: 'Unequip before selling.' };
      const a = this.character.armors.find((x) => x.id === equipId);
      if (!a) return { ok: false, message: 'Armor not found.' };
      value = Math.max(500, Math.round(appraiseEquipmentValue(a, 'armor') * 0.8));
      name = a.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `Stall purse (${formatCurrency(settlement.treasuryGold)}) cannot afford ${formatCurrency(value)}.` };
      }
      this.character.armors = this.character.armors.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`armor:${equipId}`];
    }
    settlement.treasuryGold -= value;
    this.character.gold += value;
    sfx.catchFish();
    this.emitHud();
    return { ok: true, message: `Sold ${name} at ${town.name} stall for ${formatCurrency(value)}.` };
  }

  public studyTreatiseAtBookshelf(treatiseId: string, title: string, xpReward: number): { ok: boolean; message: string } {
    const studied = this.character.studiedTreatises ?? [];
    if (studied.includes(treatiseId)) {
      return { ok: true, message: `Reviewed "${title}".` };
    }
    this.character.studiedTreatises = [...studied, treatiseId];
    this.addXp(xpReward);
    sfx.levelUp();
    this.callbacks.onChronicle('Archive Bookshelf', `Studied "${title}" (+${xpReward} XP).`, 'system');
    this.emitHud();
    return { ok: true, message: `Studied "${title}" (+${xpReward} XP gained)!` };
  }

  public whetWeaponOnRack(weaponId: string, catalyst: 'stone' | 'animal_fat'): { ok: boolean; message: string } {
    const w = this.character.weapons.find((x) => x.id === weaponId);
    if (!w) return { ok: false, message: 'Weapon not found.' };
    if (w.isUnique) return { ok: false, message: 'Unique relics keep a timeless edge and cannot be ground down.' };
    if (this.getItemCount(catalyst) < 1) {
      return { ok: false, message: `Requires 1 ${ITEM_CATALOG[catalyst]?.name ?? catalyst}.` };
    }
    if (catalyst === 'stone') {
      if (w.quality === 'crude') {
        this.consumeItem('stone', 1);
        w.quality = 'standard';
        w.damage += 2;
        sfx.build();
        this.emitHud();
        return { ok: true, message: `Honed ${w.name} from Crude to Standard (+2 DMG).` };
      }
      if ((w.temperLevel ?? 0) < 1) {
        this.consumeItem('stone', 1);
        w.temperLevel = 1;
        w.damage += 2;
        sfx.build();
        this.emitHud();
        return { ok: true, message: `Sharpened ${w.name} on the whetstone (+1 Honed, +2 DMG).` };
      }
      return { ok: false, message: `${w.name} is already whetted. Use a Runic Anvil for deeper tempering.` };
    }
    // Tallow / animal_fat oil conditioning (+1 speed tier / +1 DMG if not oiled/honed yet)
    if ((w.temperLevel ?? 0) < 1) {
      this.consumeItem('animal_fat', 1);
      w.temperLevel = 1;
      w.damage += 1;
      w.speed = Number(Math.min(4.5, w.speed + 0.1).toFixed(2));
      sfx.build();
      this.emitHud();
      return { ok: true, message: `Oiled & balanced ${w.name} (+1 DMG, +0.10 Speed).` };
    }
    return { ok: false, message: `${w.name} is already oiled and honed.` };
  }

  public studyBlueprintFromNpc(npc: WorldNPC, blueprintId: string): { ok: boolean; message: string } {
    const bp = BLUEPRINT_DEFS[blueprintId];
    if (!bp) return { ok: false, message: 'Unknown blueprint.' };
    const known = this.character.knownBlueprints ?? [];
    if (known.includes(blueprintId)) return { ok: false, message: 'Already learned.' };
    const bpLang = getNpcSpokenLanguage(npc);
    const bpFluency = this.getPlayerLanguageFluency(bpLang);
    if (npc.faction !== 'patron' && bpFluency < 40) {
      const lm = LANGUAGE_META[bpLang];
      return {
        ok: false,
        message: `Language Barrier: Requires 40% ${lm.shortName} (have ${bpFluency}%) to study technical blueprints from ${npc.name.split(' ')[0]}.`,
      };
    }
    const rep = this.character.factions[bp.requiredFaction] ?? 0;
    if (rep < bp.requiredRep) {
      return {
        ok: false,
        message: `Requires ${bp.requiredRep} ${FACTION_META[bp.requiredFaction].shortName} Rep (have ${rep}).`,
      };
    }
    if (this.character.gold < bp.studyGold) {
      return { ok: false, message: `Requires ${formatCurrency(bp.studyGold)} study fee.` };
    }
    this.character.gold -= bp.studyGold;
    const { settlement } = this.getSettlementEconomyForNpc(npc);
    settlement.treasuryGold += bp.studyGold;
    this.character.knownBlueprints = [...known, blueprintId];
    sfx.levelUp();
    this.callbacks.onChronicle(npc.name, `Taught you "${bp.name}"! ${bp.description}`, 'npc');
    this.emitHud();
    return { ok: true, message: `Learned ${bp.name}!` };
  }

  // ---------------- MERCHANTS' GUILD CARAVANS, MESSENGER BIRDS & ELDER SUPPLY REQUESTS ----------------

  private getTownElderNpc(town: TownInfo): WorldNPC | undefined {
    return (
      this.npcs.find((n) => !n.dead && n.isElder && n.townName === town.name) ??
      this.npcs.find(
        (n) =>
          !n.dead &&
          (n.isElder || n.occupation === 'elder') &&
          Math.hypot(n.x - town.tx * TILE_SIZE, n.y - town.ty * TILE_SIZE) < TILE_SIZE * 24
      )
    );
  }

  private getDefaultElderName(town: TownInfo): string {
    const found = this.getTownElderNpc(town);
    if (found) return found.name;
    if (town.kind === 'guild_citadel') return `Guild Elder of ${town.name}`;
    if (town.kind === 'marsh_haven') return `Coven Elder of ${town.name}`;
    return `Elder of ${town.name}`;
  }

  private isBlockingNodeAt(tx: number, ty: number): boolean {
    const node = this.worldStore.nodeMap.get(`${tx},${ty}`);
    if (!node) return false;
    return (
      node.type !== 'berry_bush' &&
      node.type !== 'shadow_herb' &&
      node.type !== 'sunleaf_herb' &&
      node.type !== 'mire_mushroom' &&
      node.type !== 'glowcap_shroom' &&
      node.type !== 'juniper_bush' &&
      node.type !== 'frostbloom_herb' &&
      node.type !== 'bog_lotus' &&
      node.type !== 'saffron_crocus' &&
      node.type !== 'ember_fern' &&
      node.type !== 'blood_thistle'
    );
  }

  private isTileImpassableForCaravan(tx: number, ty: number): boolean {
    this.worldStore.generateChunk(Math.floor(tx / CHUNK_SIZE), Math.floor(ty / CHUNK_SIZE));
    const t = this.worldStore.getTile(tx, ty);
    if (isTileSolid(t) || t === 'trench' || t === 'irrigated_trench') return true;
    return this.isBlockingNodeAt(tx, ty);
  }

  private caravanHitsSolidOrWater(x: number, y: number, r = 10): boolean {
    const minTx = Math.floor((x - r) / TILE_SIZE);
    const maxTx = Math.floor((x + r) / TILE_SIZE);
    const minTy = Math.floor((y - r) / TILE_SIZE);
    const maxTy = Math.floor((y + r) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (this.isTileImpassableForCaravan(tx, ty)) return true;
      }
    }
    return false;
  }

  private caravanHitsLivingActor(caravan: TradeCaravan, x: number, y: number, r = 14): boolean {
    if (!this.isDead && Math.hypot(this.player.x - x, this.player.y - y) < r + 8) {
      return true;
    }
    for (const npc of this.npcs) {
      if (npc.dead || npc.recruited || npc.insideZoneId || (npc.downedTimer ?? 0) > 0) continue;
      if (Math.hypot(npc.x - x, npc.y - y) < r + 6) return true;
    }
    for (const col of this.colonists) {
      if (Math.hypot(col.x - x, col.y - y) < r + 6) return true;
    }
    for (const an of this.animals) {
      if (an.dead || an.flying) continue;
      if (Math.hypot(an.x - x, an.y - y) < r + 5) return true;
    }
    for (const other of this.worldSave.caravans ?? []) {
      if (other.id === caravan.id || other.status === 'loading') continue;
      if (Math.hypot(other.x - x, other.y - y) < r + 10) return true;
    }
    return false;
  }

  private findClosestWalkableCaravanTile(tx: number, ty: number, preferRoad = true): { tx: number; ty: number } {
    if (!this.isTileImpassableForCaravan(tx, ty)) {
      if (!preferRoad) return { tx, ty };
      const t = this.worldStore.getTile(tx, ty);
      if (t === 'cobble_path' || t === 'wood_bridge' || t === 'dirt_path' || t === 'snow_path') return { tx, ty };
    }
    type Candidate = { tx: number; ty: number; d: number };
    let bestRoad: Candidate | null = null;
    let bestWalkable: Candidate | null = null;
    for (let r = 0; r <= 7; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const cx = tx + dx;
          const cy = ty + dy;
          if (this.isTileImpassableForCaravan(cx, cy)) continue;
          const d = Math.hypot(dx, dy);
          const t = this.worldStore.getTile(cx, cy);
          const isRoad =
            t === 'cobble_path' ||
            t === 'wood_bridge' ||
            t === 'dirt_path' ||
            t === 'snow_path' ||
            t === 'town_gate';
          if (preferRoad && isRoad) {
            if (!bestRoad || d < bestRoad.d) bestRoad = { tx: cx, ty: cy, d };
          }
          if (!bestWalkable || d < bestWalkable.d) bestWalkable = { tx: cx, ty: cy, d };
        }
      }
      const foundRoad = bestRoad as Candidate | null;
      if (foundRoad) return { tx: foundRoad.tx, ty: foundRoad.ty };
    }
    const foundWalkable = bestWalkable as Candidate | null;
    if (foundWalkable) return { tx: foundWalkable.tx, ty: foundWalkable.ty };
    return { tx, ty };
  }

  private relocateCaravanToWalkable(caravan: TradeCaravan) {
    if (!this.caravanHitsSolidOrWater(caravan.x, caravan.y, 10)) return;
    const homeTown = this.towns.find((t) => t.name === caravan.homeTownName);
    if (caravan.status === 'loading' && homeTown) {
      const anchor = getTownRoadAnchor(homeTown);
      caravan.x = anchor.tx * TILE_SIZE + 16;
      caravan.y = anchor.ty * TILE_SIZE + 16;
      caravan.targetTx = anchor.tx;
      caravan.targetTy = anchor.ty;
      return;
    }
    const baseTx = Math.floor(caravan.x / TILE_SIZE);
    const baseTy = Math.floor(caravan.y / TILE_SIZE);
    const safe = this.findClosestWalkableCaravanTile(baseTx, baseTy, true);
    caravan.x = safe.tx * TILE_SIZE + 16;
    caravan.y = safe.ty * TILE_SIZE + 16;
  }

  private getCaravanTileCost(t: TileType): number {
    if (isTileSolid(t)) return 9999;
    switch (t) {
      case 'cobble_path':
      case 'wood_bridge':
      case 'town_gate':
      case 'region_gate':
      case 'gate_open':
        return 1.0;
      case 'dirt_path':
      case 'snow_path':
      case 'stone_floor':
      case 'wood_floor':
        return 1.25;
      case 'limestone_ground':
      case 'wildflower_turf':
      case 'amber_turf':
      case 'grass':
      case 'ruin_floor':
      case 'pen_gate':
        return 4.0;
      case 'ash_sand':
      case 'basalt_ground':
      case 'alpine_slate':
      case 'moss_stone':
      case 'snow_ground':
      case 'forest_floor':
      case 'stone_ground':
      case 'tilled_soil':
        return 5.6;
      case 'marsh':
      case 'peat_bog':
      case 'frost_marsh':
        return 9.2;
      default:
        return 5.0;
    }
  }

  private computeCaravanRoadPathSegment(
    startTx: number,
    startTy: number,
    goalTx: number,
    goalTy: number
  ): Array<{ tx: number; ty: number }> {
    const startClean = this.findClosestWalkableCaravanTile(startTx, startTy, false);
    const rawGoal = this.findClosestWalkableCaravanTile(goalTx, goalTy, false);
    const sx = startClean.tx;
    const sy = startClean.ty;
    let gx = rawGoal.tx;
    let gy = rawGoal.ty;

    const totalDist = Math.hypot(gx - sx, gy - sy);
    if (totalDist > 42) {
      const ratio = 36 / totalDist;
      const subRawX = Math.round(sx + (gx - sx) * ratio);
      const subRawY = Math.round(sy + (gy - sy) * ratio);
      const snappedSub = this.findClosestWalkableCaravanTile(subRawX, subRawY, true);
      gx = snappedSub.tx;
      gy = snappedSub.ty;
    }

    if (sx === gx && sy === gy) return [];

    const pad = 22;
    const minX = Math.min(sx, gx) - pad;
    const maxX = Math.max(sx, gx) + pad;
    const minY = Math.min(sy, gy) - pad;
    const maxY = Math.max(sy, gy) + pad;
    const gridWidth = maxX - minX + 1;
    const tileCache = new Map<number, { tile: TileType; blocked: boolean }>();
    const generatedChunks = new Set<string>();
    const getTileInfo = (tx: number, ty: number) => {
      const key = (ty - minY) * gridWidth + tx - minX;
      const cached = tileCache.get(key);
      if (cached) return cached;

      const chunkX = Math.floor(tx / CHUNK_SIZE);
      const chunkY = Math.floor(ty / CHUNK_SIZE);
      const chunkKey = `${chunkX},${chunkY}`;
      if (!generatedChunks.has(chunkKey)) {
        this.worldStore.generateChunk(chunkX, chunkY);
        generatedChunks.add(chunkKey);
      }

      const tile = this.worldStore.getTile(tx, ty);
      const info = {
        tile,
        blocked: isTileSolid(tile) || tile === 'trench' || tile === 'irrigated_trench' || this.isBlockingNodeAt(tx, ty),
      };
      tileCache.set(key, info);
      return info;
    };

    const startKey = `${sx},${sy}`;
    const goalKey = `${gx},${gy}`;
    const gScore = new Map<string, number>([[startKey, 0]]);
    const cameFrom = new Map<string, { x: number; y: number }>();
    const closed = new Set<string>();

    const heap: Array<{ x: number; y: number; f: number; k: string }> = [
      { x: sx, y: sy, f: Math.hypot(gx - sx, gy - sy), k: startKey },
    ];
    const pushHeap = (node: { x: number; y: number; f: number; k: string }) => {
      heap.push(node);
      let idx = heap.length - 1;
      while (idx > 0) {
        const parent = (idx - 1) >> 1;
        if (heap[parent].f <= heap[idx].f) break;
        const tmp = heap[parent];
        heap[parent] = heap[idx];
        heap[idx] = tmp;
        idx = parent;
      }
    };
    const popHeap = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length > 0) {
        heap[0] = last;
        let idx = 0;
        while (true) {
          const left = idx * 2 + 1;
          const right = left + 1;
          let smallest = idx;
          if (left < heap.length && heap[left].f < heap[smallest].f) smallest = left;
          if (right < heap.length && heap[right].f < heap[smallest].f) smallest = right;
          if (smallest === idx) break;
          const tmp = heap[idx];
          heap[idx] = heap[smallest];
          heap[smallest] = tmp;
          idx = smallest;
        }
      }
      return top;
    };

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [1, -1, 1.414],
      [-1, 1, 1.414],
      [-1, -1, 1.414],
    ];

    let bestClosest = { x: sx, y: sy, h: Math.hypot(gx - sx, gy - sy) };
    let expansions = 0;
    let reached = false;

    while (heap.length > 0 && expansions < 2800) {
      const cur = popHeap();
      if (cur.k === goalKey) {
        reached = true;
        break;
      }
      if (closed.has(cur.k)) continue;
      closed.add(cur.k);
      expansions++;

      const curH = Math.hypot(gx - cur.x, gy - cur.y);
      if (curH < bestClosest.h && !(cur.x === sx && cur.y === sy)) {
        bestClosest = { x: cur.x, y: cur.y, h: curH };
      }

      const curG = gScore.get(cur.k) ?? Infinity;
      for (const [dx, dy, distMult] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
        const nk = `${nx},${ny}`;
        if (closed.has(nk)) continue;
        if (getTileInfo(nx, ny).blocked) continue;
        if (!this.worldStore.canTraverseElevation(cur.x, cur.y, nx, ny)) continue;
        // Prevent diagonal corner clipping through solid tiles/water
        if (dx !== 0 && dy !== 0) {
          if (getTileInfo(cur.x + dx, cur.y).blocked || getTileInfo(cur.x, cur.y + dy).blocked) {
            continue;
          }
        }
        const tileType = getTileInfo(nx, ny).tile;
        const stepCost = distMult * this.getCaravanTileCost(tileType);
        const tentG = curG + stepCost;
        if (tentG < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, tentG);
          cameFrom.set(nk, { x: cur.x, y: cur.y });
          pushHeap({ x: nx, y: ny, f: tentG + Math.hypot(gx - nx, gy - ny), k: nk });
        }
      }
    }

    const endPt = reached ? { x: gx, y: gy } : { x: bestClosest.x, y: bestClosest.y };
    const rev: Array<{ tx: number; ty: number }> = [];
    let traceKey = `${endPt.x},${endPt.y}`;
    let guard = 0;
    while (traceKey !== startKey && guard < 400) {
      const [px, py] = traceKey.split(',').map(Number);
      rev.push({ tx: px, ty: py });
      const prev = cameFrom.get(traceKey);
      if (!prev) break;
      traceKey = `${prev.x},${prev.y}`;
      guard++;
    }
    rev.reverse();
    return rev;
  }

  private updateCaravanEscorts(caravan: TradeCaravan, caravanMoving: boolean, dt: number) {
    const escorts = ensureCaravanEscorts(caravan, this.towns, TILE_SIZE);
    const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);
    const dir = caravan.facing >= 0 ? 1 : -1;

    const slotForIndex = (idx: number): { x: number; y: number } => {
      if (idx === 0) return { x: caravan.x + dir * 28, y: caravan.y + 4 };
      if (idx === 1) return { x: caravan.x - dir * 30, y: caravan.y - 6 };
      return { x: caravan.x + dir * 4, y: caravan.y + 24 };
    };

    for (let i = 0; i < escorts.length; i++) {
      const esc = escorts[i];
      esc.hitFlash = Math.max(0, (esc.hitFlash ?? 0) - dt);
      esc.attackCooldown = Math.max(0, (esc.attackCooldown ?? 0) - dt);
      esc.swingTimer = Math.max(0, (esc.swingTimer ?? 0) - dt);

      if (esc.downedTimer && esc.downedTimer > 0) {
        esc.downedTimer = Math.max(0, esc.downedTimer - dt);
        esc.x = caravan.x;
        esc.y = caravan.y;
        if (esc.downedTimer <= 0) {
          esc.hp = Math.round(esc.maxHp * 0.7);
        }
        continue;
      }

      // Snap escort back if stranded too far across blocked terrain
      const distWagon = Math.hypot(esc.x - caravan.x, esc.y - caravan.y);
      if (distWagon > 240) {
        const slot = slotForIndex(i);
        esc.x = slot.x;
        esc.y = slot.y;
        this.ensureNotStuck(esc, 8, owTile);
      }

      // Defend against hostile enemies near the caravan or escort
      const target = this.findNearestEnemy(
        esc.x,
        esc.y,
        esc.kind === 'archer' ? 280 : 220,
        (enemy) => {
          if (enemy.hp <= 0) return false;
          const dx = enemy.x - caravan.x;
          const dy = enemy.y - caravan.y;
          return dx * dx + dy * dy <= 265 * 265;
        }
      );

      if (target) {
        const dx = target.x - esc.x;
        const dy = target.y - esc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const aimAng = Math.atan2(dy, dx);
        esc.facing = dx >= 0 ? 1 : -1;

        if (esc.kind === 'archer') {
          if (dist < 85 && distWagon < 160) {
            this.tryMoveEntity(esc, (-dx / dist) * 44 * dt, (-dy / dist) * 44 * dt, 8, owTile, false, true);
          } else {
            const slot = slotForIndex(i);
            const sdx = slot.x - esc.x;
            const sdy = slot.y - esc.y;
            const sdist = Math.hypot(sdx, sdy);
            if (sdist > 14 && caravanMoving) {
              this.tryMoveEntity(esc, (sdx / sdist) * 58 * dt, (sdy / sdist) * 58 * dt, 8, owTile, false, true);
            }
          }
          if (esc.attackCooldown <= 0 && dist <= 265) {
            esc.attackCooldown = 1.2;
            esc.swingTimer = 0.2;
            this.projectiles.push({
              id: `escproj_${Date.now()}_${Math.random()}`,
              kind: 'bolt',
              owner: 'colonist',
              x: esc.x + Math.cos(aimAng) * 12,
              y: esc.y + Math.sin(aimAng) * 12,
              vx: Math.cos(aimAng) * 360,
              vy: Math.sin(aimAng) * 360,
              radius: 4,
              damage: 19,
              color: '#f7d66d',
              life: 0.95,
              maxLife: 0.95,
              elevated: true,
              piercedIds: [],
              bouncesLeft: 0,
            });
            if (Math.hypot(esc.x - this.player.x, esc.y - this.player.y) < 320) {
              sfx.swing(true);
            }
          }
        } else {
          const moveSpd = esc.kind === 'mounted_warden' ? 88 : 70;
          if (dist > 36 && distWagon < 190) {
            this.tryMoveEntity(esc, (dx / dist) * moveSpd * dt, (dy / dist) * moveSpd * dt, 8, owTile, false, true);
          }
          if (dist <= 44 && esc.attackCooldown <= 0) {
            esc.attackCooldown = esc.kind === 'mounted_warden' ? 0.95 : 1.05;
            esc.swingTimer = 0.24;
            const hitDmg = esc.kind === 'mounted_warden' ? 24 : 20;
            this.damageEnemy(target, hitDmg, false, (dx / dist) * 125, (dy / dist) * 125, 'colonist', {
              attackerX: esc.x,
              attackerY: esc.y,
            });
            if (Math.hypot(esc.x - this.player.x, esc.y - this.player.y) < 320) {
              sfx.swing(false);
            }
          }
        }
        continue;
      }

      // Escort wagon formation keeping real tile collision
      const slot = slotForIndex(i);
      const dx = slot.x - esc.x;
      const dy = slot.y - esc.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const followSpd = esc.kind === 'mounted_warden' ? 76 : 64;
        const step = Math.min(dist, followSpd * dt);
        this.tryMoveEntity(esc, (dx / dist) * step, (dy / dist) * step, 8, owTile, false, true);
        esc.facing = caravanMoving ? dir : dx >= 0 ? 1 : -1;
      } else {
        esc.facing = dir;
      }
      this.ensureNotStuck(esc, 8, owTile);
    }
  }

  private updateCaravanVirtualBlock(caravan: TradeCaravan) {
    const block = getCaravanVirtualBlock(caravan.x, caravan.y);
    caravan.virtualBlockX = block.x;
    caravan.virtualBlockY = block.y;
  }

  private updateVirtualCaravan(caravan: TradeCaravan, dt: number, weatherMult: number) {
    caravan.virtualUpdateTimer = (caravan.virtualUpdateTimer ?? 0) + dt;
    if (caravan.virtualUpdateTimer < CARAVAN_VIRTUAL_UPDATE_SECONDS) return;

    const elapsed = caravan.virtualUpdateTimer;
    caravan.virtualUpdateTimer = 0;
    const goalX = caravan.targetTx * TILE_SIZE + 16;
    const goalY = caravan.targetTy * TILE_SIZE + 16;
    const position = advanceVirtualCaravanPosition(
      caravan.x,
      caravan.y,
      goalX,
      goalY,
      50 * weatherMult * elapsed
    );
    caravan.x = position.x;
    caravan.y = position.y;
    this.updateCaravanVirtualBlock(caravan);
    if (!position.arrived) return;

    if (caravan.status === 'traveling_outbound') {
      const settled = settleCaravanArrivalAtTarget(this.worldSave, caravan, this.towns);
      this.callbacks.onChronicle("Merchants' Guild", settled.summary, 'system');
      if (settled.fulfilledRequest) {
        this.callbacks.onChronicle(
          'Supply Order Fulfilled',
          `${settled.fulfilledRequest.toTownName} received ${settled.fulfilledRequest.count}x ${ITEM_CATALOG[settled.fulfilledRequest.itemId]?.name ?? settled.fulfilledRequest.itemId} from ${settled.fulfilledRequest.fromTownName}.`,
          'npc'
        );
      }
    } else {
      settleCaravanReturnHome(this.worldSave, caravan, this.towns);
    }

    this.updateCaravanVirtualBlock(caravan);
  }

  private updateCaravans(dt: number) {
    const caravans = this.worldSave.caravans ?? [];
    const canMaterializeCaravans = this.currentZone.kind === 'overworld';
    const materializedCaravanId = canMaterializeCaravans
      ? getNearbyCaravanToMaterialize(caravans, this.player.x, this.player.y)
      : null;

    this.caravanStageTimer -= dt;
    if (this.caravanStageTimer <= 0) {
      this.caravanStageTimer = 2.6;
      for (const c of caravans) {
        if (c.status !== 'loading') continue;
        const res = stageAndTryLaunchCaravan(this.worldSave, c, this.towns, TILE_SIZE);
        if (res.departed && res.destinationName) {
          c.virtualUpdateTimer = 0;
          this.updateCaravanVirtualBlock(c);
          this.caravanPaths.delete(c.id);
          this.caravanPathRetryAt.delete(c.id);
          this.caravanStuckTimers.delete(c.id);
          this.callbacks.onChronicle(
            "Merchants' Guild",
            `${c.guildOverseerName}'s full caravan (${c.capacity}/${c.capacity}) departed ${c.homeTownName} for ${res.destinationName}.`,
            'system'
          );
          if (Math.hypot(c.x - this.player.x, c.y - this.player.y) < 420) {
            this.spawnFloatingText(c.x, c.y - 26, `Caravan Departed -> ${res.destinationName}`, '#f7d66d', 0.9);
          }
        }
      }
    }

    const postWorld = getPostEndingWorldState(this.worldSave.threefoldEnding, this.worldSave.consequences);
    const weatherMult =
      (this.worldSave.weather === 'blood_moon' || this.worldSave.weather === 'frost_gale'
        ? 0.78
        : this.worldSave.weather === 'fog'
          ? 0.88
          : 1.0) * postWorld.caravanMultiplier;

    for (const c of caravans) {
      const nearPlayer =
        canMaterializeCaravans && c.id === materializedCaravanId;
      if (!nearPlayer) {
        if (!c.virtualized) {
          c.virtualized = true;
          this.caravanPaths.delete(c.id);
          this.caravanPathRetryAt.delete(c.id);
          this.caravanStuckTimers.delete(c.id);
          this.caravanLastPos.delete(c.id);
        }
        this.updateCaravanVirtualBlock(c);
        if (c.status === 'traveling_outbound' || c.status === 'traveling_return') {
          this.updateVirtualCaravan(c, dt, weatherMult);
        } else {
          c.virtualUpdateTimer = 0;
        }
        continue;
      }

      if (c.virtualized) {
        c.virtualized = false;
        c.virtualUpdateTimer = 0;
        this.caravanPaths.delete(c.id);
        this.caravanPathRetryAt.delete(c.id);
        this.caravanStuckTimers.delete(c.id);
        this.caravanLastPos.delete(c.id);
        this.relocateCaravanToWalkable(c);
      }
      this.updateCaravanVirtualBlock(c);

      if (c.status !== 'traveling_outbound' && c.status !== 'traveling_return') {
        this.updateCaravanEscorts(c, false, dt);
        continue;
      }

      this.relocateCaravanToWalkable(c);

      const goalX = c.targetTx * TILE_SIZE + 16;
      const goalY = c.targetTy * TILE_SIZE + 16;
      const goalDist = Math.hypot(goalX - c.x, goalY - c.y);

      if (goalDist <= 34) {
        this.caravanPaths.delete(c.id);
        this.caravanPathRetryAt.delete(c.id);
        this.caravanStuckTimers.delete(c.id);
        if (c.status === 'traveling_outbound') {
          const settled = settleCaravanArrivalAtTarget(this.worldSave, c, this.towns);
          this.callbacks.onChronicle("Merchants' Guild", settled.summary, 'system');
          if (settled.fulfilledRequest) {
            this.callbacks.onChronicle(
              'Supply Order Fulfilled',
              `${settled.fulfilledRequest.toTownName} received ${settled.fulfilledRequest.count}x ${ITEM_CATALOG[settled.fulfilledRequest.itemId]?.name ?? settled.fulfilledRequest.itemId} from ${settled.fulfilledRequest.fromTownName}.`,
              'npc'
            );
          }
          if (Math.hypot(c.x - this.player.x, c.y - this.player.y) < 420) {
            this.spawnParticles(c.x, c.y, '#f7d66d', 10, 48);
            this.spawnFloatingText(c.x, c.y - 26, `Delivered (${settled.deliveredTotal})`, '#63e6be', 0.95);
          }
        } else {
          const retCount = settleCaravanReturnHome(this.worldSave, c, this.towns);
          if (Math.hypot(c.x - this.player.x, c.y - this.player.y) < 380) {
            this.spawnFloatingText(
              c.x,
              c.y - 24,
              retCount > 0 ? `Returned (+${retCount} Trade)` : 'Caravan Returned',
              '#f7d66d',
              0.85
            );
          }
        }
        this.updateCaravanEscorts(c, false, dt);
        continue;
      }

      // Compute / maintain road-preferring A* path across loaded chunks
      let path = this.caravanPaths.get(c.id);
      if (
        !path ||
        (path.length === 0 && this.simTime >= (this.caravanPathRetryAt.get(c.id) ?? 0))
      ) {
        path = this.computeCaravanRoadPathSegment(
          Math.floor(c.x / TILE_SIZE),
          Math.floor(c.y / TILE_SIZE),
          c.targetTx,
          c.targetTy
        );
        this.caravanPaths.set(c.id, path);
        this.caravanPathRetryAt.set(c.id, this.simTime + (path.length === 0 ? 1 : 0));
      }
      path ??= [];

      while (path.length > 0) {
        const wpx = path[0].tx * TILE_SIZE + 16;
        const wpy = path[0].ty * TILE_SIZE + 16;
        if (Math.hypot(wpx - c.x, wpy - c.y) <= 13) {
          path.shift();
        } else {
          break;
        }
      }

      const nextTarget =
        path.length > 0
          ? { x: path[0].tx * TILE_SIZE + 16, y: path[0].ty * TILE_SIZE + 16 }
          : { x: goalX, y: goalY };

      const dx = nextTarget.x - c.x;
      const dy = nextTarget.y - c.y;
      const stepDist = Math.max(0.001, Math.hypot(dx, dy));

      const curTx = Math.floor(c.x / TILE_SIZE);
      const curTy = Math.floor(c.y / TILE_SIZE);
      const tileHere = this.worldStore.getTile(curTx, curTy);
      const onRoad =
        tileHere === 'cobble_path' ||
        tileHere === 'dirt_path' ||
        tileHere === 'wood_bridge' ||
        tileHere === 'town_gate' ||
        tileHere === 'gate_open';
      const speed = (onRoad ? 60 : 40) * weatherMult;
      const vx = (dx / stepDist) * speed;
      const vy = (dy / stepDist) * speed;
      c.facing = vx >= 0 ? 1 : -1;

      const prevX = c.x;
      const prevY = c.y;
      const stepMx = vx * dt;
      const stepMy = vy * dt;

      const actorBlockingX = this.caravanHitsLivingActor(c, c.x + stepMx, c.y, 13);
      if (!this.caravanHitsSolidOrWater(c.x + stepMx, c.y, 10) && !actorBlockingX) {
        c.x += stepMx;
      }
      const actorBlockingY = this.caravanHitsLivingActor(c, c.x, c.y + stepMy, 13);
      if (!this.caravanHitsSolidOrWater(c.x, c.y + stepMy, 10) && !actorBlockingY) {
        c.y += stepMy;
      }

      // If blocked by solid corner or living actor, try perpendicular steer while strictly respecting wall/water collision
      const moved = Math.hypot(c.x - prevX, c.y - prevY);
      if (moved < 0.08 * speed * dt) {
        const perpX = (-dy / stepDist) * speed * 0.85 * dt;
        const perpY = (dx / stepDist) * speed * 0.85 * dt;
        if (!this.caravanHitsSolidOrWater(c.x + perpX, c.y, 10) && !this.caravanHitsLivingActor(c, c.x + perpX, c.y, 12)) {
          c.x += perpX;
        } else if (!this.caravanHitsSolidOrWater(c.x - perpX, c.y, 10) && !this.caravanHitsLivingActor(c, c.x - perpX, c.y, 12)) {
          c.x -= perpX;
        }
        if (!this.caravanHitsSolidOrWater(c.x, c.y + perpY, 10) && !this.caravanHitsLivingActor(c, c.x, c.y + perpY, 12)) {
          c.y += perpY;
        } else if (!this.caravanHitsSolidOrWater(c.x, c.y - perpY, 10) && !this.caravanHitsLivingActor(c, c.x, c.y - perpY, 12)) {
          c.y -= perpY;
        }
      }

      // Monitor progress & repath cleanly if road/gate changed (e.g. player built a wall or gate closed)
      const last = this.caravanLastPos.get(c.id) ?? { x: c.x, y: c.y };
      const progressDist = Math.hypot(c.x - last.x, c.y - last.y);
      if (progressDist < 0.5) {
        const stuckT = (this.caravanStuckTimers.get(c.id) ?? 0) + dt;
        this.caravanStuckTimers.set(c.id, stuckT);
        if (stuckT >= 0.95) {
          this.caravanStuckTimers.set(c.id, 0);
          this.caravanPaths.delete(c.id);
          this.caravanPathRetryAt.delete(c.id);
        }
      } else {
        this.caravanStuckTimers.set(c.id, 0);
        this.caravanLastPos.set(c.id, { x: c.x, y: c.y });
      }

      this.updateCaravanVirtualBlock(c);
      this.updateCaravanEscorts(c, true, dt);
    }
  }

  private updateMessengerBirds(dt: number) {
    this.elderDiplomacyTimer -= dt;
    if (this.elderDiplomacyTimer <= 0) {
      this.elderDiplomacyTimer = 28;
      this.runAutonomousElderSupplyCheck();
    }
    if (this.messengerBirds.length === 0) return;
    if (!Array.isArray(this.worldSave.supplyRequests)) this.worldSave.supplyRequests = [];

    for (let i = this.messengerBirds.length - 1; i >= 0; i--) {
      const b = this.messengerBirds[i];
      b.progress = Math.min(1, b.progress + dt / Math.max(0.8, b.duration));
      b.x = b.fromX + (b.toX - b.fromX) * b.progress;
      b.y = b.fromY + (b.toY - b.fromY) * b.progress;

      if (b.progress >= 1) {
        if (b.pendingSupplyRequest) {
          const req: SupplyRequest = {
            id: `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            fromTownName: b.pendingSupplyRequest.fromTownName,
            fromElderName: b.pendingSupplyRequest.fromElderName,
            toTownName: b.pendingSupplyRequest.toTownName,
            toElderName: b.pendingSupplyRequest.toElderName,
            targetKind: b.pendingSupplyRequest.targetKind,
            targetStrongholdId: b.pendingSupplyRequest.targetStrongholdId,
            itemId: b.pendingSupplyRequest.itemId,
            count: b.pendingSupplyRequest.count,
            deliveredCount: 0,
            status: 'pending',
            createdDay: this.worldSave.day,
          };
          this.worldSave.supplyRequests.unshift(req);
          this.callbacks.onChronicle(
            'Messenger Bird',
            `${b.pendingSupplyRequest.fromElderName} (${b.pendingSupplyRequest.fromTownName}) received supply request for ${req.count}x ${ITEM_CATALOG[req.itemId]?.name ?? req.itemId} -> ${req.toTownName}.`,
            'npc'
          );
          const caravan = (this.worldSave.caravans ?? []).find((c) => c.homeTownName === req.fromTownName);
          if (caravan && caravan.status === 'loading') {
            stageAndTryLaunchCaravan(this.worldSave, caravan, this.towns, TILE_SIZE);
          }
        }
        if (Math.hypot(b.toX - this.player.x, b.toY - this.player.y) < 380) {
          this.spawnParticles(b.toX, b.toY - 12, '#f7d66d', 6, 30);
          this.spawnFloatingText(b.toX, b.toY - 22, `${b.birdKind === 'raven' ? 'Raven' : 'Pigeon'} Delivered`, '#f7d66d', 0.8);
        }
        this.messengerBirds.splice(i, 1);
      }
    }
  }

  private getSettlementCoopCoords(town: TownInfo): { x: number; y: number } {
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const tx = town.tx + dx;
        const ty = town.ty + dy;
        if (this.worldStore.getTile(tx, ty) === 'raven_coop') {
          return { x: tx * TILE_SIZE + 16, y: ty * TILE_SIZE + 16 };
        }
      }
    }
    return { x: (town.tx + 3) * TILE_SIZE + 16, y: (town.ty - 2) * TILE_SIZE + 16 };
  }

  private getNearestCoopCoords(x: number, y: number, maxTiles = 18): { x: number; y: number } | null {
    const cx = Math.floor(x / TILE_SIZE);
    const cy = Math.floor(y / TILE_SIZE);
    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (let dy = -maxTiles; dy <= maxTiles; dy++) {
      for (let dx = -maxTiles; dx <= maxTiles; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (this.worldStore.getTile(tx, ty) === 'raven_coop') {
          const px = tx * TILE_SIZE + 16;
          const py = ty * TILE_SIZE + 16;
          const d = Math.hypot(px - x, py - y);
          if (d < bestDist) {
            bestDist = d;
            best = { x: px, y: py };
          }
        }
      }
    }
    return best;
  }

  private runAutonomousElderSupplyCheck() {
    if (this.towns.length < 2) return;
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    if (!Array.isArray(this.worldSave.supplyRequests)) this.worldSave.supplyRequests = [];
    if (!Array.isArray(this.worldSave.missives)) this.worldSave.missives = [];

    const activeCount = this.worldSave.supplyRequests.filter((r) => r.status !== 'fulfilled').length;
    if (activeCount >= 4) return;

    for (const needyTown of this.towns) {
      const needyEcon = econMap[needyTown.name];
      if (!needyEcon) continue;
      const shortages = getTownShortages(needyEcon, 3);
      for (const sh of shortages) {
        if (sh.stock > 2) continue;
        const alreadyRequested = this.worldSave.supplyRequests.some(
          (r) =>
            r.status !== 'fulfilled' &&
            r.toTownName === needyTown.name &&
            r.itemId === sh.itemId
        );
        if (alreadyRequested) continue;

        const supplierTown = this.towns.find((t) => {
          if (t.name === needyTown.name) return false;
          const se = econMap[t.name];
          return se && (se.stock[sh.itemId] ?? 0) >= 6;
        });
        if (!supplierTown) continue;

        const fromElder = this.getDefaultElderName(supplierTown);
        const toElder = this.getDefaultElderName(needyTown);
        const reqCount = Math.min(8, Math.max(4, sh.deficit));
        const itemLabel = ITEM_CATALOG[sh.itemId]?.name ?? sh.itemId;

        const fromCoop = this.getSettlementCoopCoords(needyTown);
        const toCoop = this.getSettlementCoopCoords(supplierTown);
        const fx = fromCoop.x;
        const fy = fromCoop.y;
        const tx = toCoop.x;
        const ty = toCoop.y;
        const dist = Math.hypot(tx - fx, ty - fy);

        this.messengerBirds.push({
          id: `bird_auto_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          birdKind: 'raven',
          kindType: 'supply_request',
          fromX: fx,
          fromY: fy,
          toX: tx,
          toY: ty,
          x: fx,
          y: fy,
          progress: 0,
          duration: Math.max(3, Math.min(7, dist / 280)),
          senderName: toElder,
          recipientName: fromElder,
          summary: `Requesting ${reqCount}x ${itemLabel} for ${needyTown.name}`,
          targetTownName: supplierTown.name,
          pendingSupplyRequest: {
            fromTownName: supplierTown.name,
            fromElderName: fromElder,
            toTownName: needyTown.name,
            toElderName: toElder,
            targetKind: 'town',
            itemId: sh.itemId,
            count: reqCount,
          },
        });

        this.worldSave.missives.push({
          id: `mis_auto_${Date.now().toString(36)}`,
          day: this.worldSave.day,
          timestamp: `Day ${this.worldSave.day}`,
          birdKind: 'raven',
          kindType: 'supply_request',
          senderName: `${toElder} (${needyTown.name})`,
          recipientName: `${fromElder} (${supplierTown.name})`,
          message: `Dispatched raven requesting ${reqCount}x ${itemLabel} via Merchants' Guild caravan.`,
        });
        return;
      }
    }
  }

  public getMessengerNetworkSnapshot(): {
    towns: Array<{
      town: TownInfo;
      elderName: string;
      factionId: FactionId;
      settlement: SettlementEconomy;
      caravan: TradeCaravan | null;
      shortages: Array<{ itemId: string; stock: number; target: number; deficit: number }>;
      surpluses: Array<{ itemId: string; stock: number; target: number; surplus: number }>;
    }>;
    caravans: TradeCaravan[];
    supplyRequests: SupplyRequest[];
    strongholds: StrongholdMarker[];
    strongholdSupplies: Record<string, Record<string, number>>;
    missives: RemoteMissive[];
    remotePlayers: Array<{ id: string; name: string; x: number; y: number }>;
    activeFlights: MessengerBirdFlight[];
  } {
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const caravans = ensureSettlementCaravans(this.worldSave, this.towns, TILE_SIZE);
    return {
      towns: this.towns.map((town) => {
        const settlement = econMap[town.name];
        const caravan = caravans.find((c) => c.homeTownName === town.name) ?? null;
        return {
          town,
          elderName: this.getDefaultElderName(town),
          factionId: this.getTownFaction(town),
          settlement,
          caravan,
          shortages: getTownShortages(settlement, 5),
          surpluses: getTownSurpluses(settlement, 6),
        };
      }),
      caravans: caravans.map((c) => ({ ...c, cargo: { ...c.cargo } })),
      supplyRequests: [...(this.worldSave.supplyRequests ?? [])],
      strongholds: this.strongholds.map((s) => ({ ...s })),
      strongholdSupplies: { ...(this.worldSave.strongholdSupplies ?? {}) },
      missives: [...(this.worldSave.missives ?? [])].slice(-30).reverse(),
      remotePlayers: Array.from(this.remotePlayers.values()).map((rp) => ({
        id: rp.id,
        name: rp.name,
        x: rp.x,
        y: rp.y,
      })),
      activeFlights: [...this.messengerBirds],
    };
  }

  public sendMessengerBirdToElder(
    townName: string,
    message: string,
    birdKind: 'raven' | 'pigeon' = 'raven'
  ): { ok: boolean; missive?: RemoteMissive; error?: string } {
    const clean = message.trim().slice(0, 240);
    if (!clean) return { ok: false, error: 'Write a message first.' };
    const town = this.towns.find((t) => t.name === townName);
    if (!town) return { ok: false, error: 'Settlement not found.' };

    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const caravans = ensureSettlementCaravans(this.worldSave, this.towns, TILE_SIZE);
    const settlement = econMap[town.name];
    const caravan = caravans.find((c) => c.homeTownName === town.name);
    const elderNpc = this.getTownElderNpc(town);
    const elderName = elderNpc?.name ?? this.getDefaultElderName(town);
    const factionId = elderNpc?.factionId ?? this.getTownFaction(town);
    const factionRep = this.character.factions[factionId] ?? 0;

    const shortages = getTownShortages(settlement, 2);
    const shortageNames = shortages.map((s) => ITEM_CATALOG[s.itemId]?.name ?? s.itemId);
    const dm = generateDialogue({
      npcId: elderNpc?.id,
      npcName: elderName,
      npcRole: elderNpc?.roleTitle ?? `Elder of ${town.name}`,
      npcPersona: elderNpc?.persona ?? `Steward of ${town.name}, coordinating trade caravans and frontier defense.`,
      npcGender: elderNpc?.gender,
      occupation: 'elder',
      race: elderNpc?.race,
      townName: town.name,
      isElder: true,
      faction: elderNpc?.faction ?? 'hearthwardens',
      factionId,
      factionName: FACTION_META[factionId].name,
      factionStanding: factionRep >= 80 ? 'Honored' : factionRep >= 30 ? 'Friendly' : factionRep < 0 ? 'Unfriendly' : 'Neutral',
      factionRep,
      allegianceFaction: this.character.allegianceFaction,
      canTrade: false,
      canRecruit: false,
      playerName: this.character.name,
      playerGender: this.character.gender ?? 'male',
      playerRace: this.character.race,
      playerLanguages: normalizeLanguageMap(this.character.race, this.character.languages),
      playerClass: this.character.specializedClass ?? undefined,
      playerHpPct: Math.round((this.player.hp / Math.max(1, this.getEffectiveStats().maxHp)) * 100),
      playerLevel: this.character.stats.level,
      playerMessage: clean,
      shortages: shortageNames,
      worldContext: {
        day: this.worldSave.day,
        phase: this.getPhase(),
        weather: this.worldSave.weather,
        biome: getBiomeLabel(this.worldStore.getBiome(town.tx, town.ty)),
        structures: this.tileOverrides.size,
        colonists: this.colonists.length,
        kills: this.worldSave.killsTotal,
      },
    });

    const cargoTotal = caravan ? getCaravanCargoTotal(caravan.cargo) : 0;
    const caravanNote = caravan
      ? caravan.status === 'loading'
        ? `Our Merchants' Guild caravan waits at the gate loading (${cargoTotal}/${caravan.capacity} crates until full).`
        : `Our guild caravan is ${caravan.status === 'traveling_outbound' ? `en route to ${caravan.targetName}` : `returning from ${caravan.targetName}`}.`
      : '';
    const needNote =
      shortageNames.length > 0
        ? ` We are short on ${shortageNames.join(' & ')}.`
        : ' Storehouses hold steady.';

    const fullReply = `${dm.reply} ${caravanNote}${needNote}`.trim();

    const originCoop = this.getNearestCoopCoords(this.player.x, this.player.y, 18);
    const fromX = originCoop?.x ?? this.player.x;
    const fromY = originCoop?.y ?? this.player.y;
    const destCoop = this.getSettlementCoopCoords(town);
    const destX = destCoop.x;
    const destY = destCoop.y;
    const dist = Math.hypot(destX - fromX, destY - fromY);
    this.messengerBirds.push({
      id: `bird_chat_${Date.now().toString(36)}`,
      birdKind,
      kindType: 'elder_chat',
      fromX,
      fromY,
      toX: destX,
      toY: destY,
      x: fromX,
      y: fromY,
      progress: 0,
      duration: Math.max(1.8, Math.min(5.5, dist / 320)),
      senderName: this.character.name,
      recipientName: elderName,
      summary: clean,
      targetTownName: town.name,
    });

    if (!Array.isArray(this.worldSave.missives)) this.worldSave.missives = [];
    const missive: RemoteMissive = {
      id: `mis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      day: this.worldSave.day,
      timestamp: `Day ${this.worldSave.day} · ${this.getPhase()}`,
      birdKind,
      kindType: 'elder_chat',
      senderName: this.character.name,
      recipientName: `${elderName} (${town.name})`,
      message: clean,
      reply: fullReply,
    };
    this.worldSave.missives.push(missive);

    sfx.catchFish();
    this.spawnParticles(this.player.x, this.player.y - 16, '#9fa4b5', 5, 35);
    this.callbacks.onChronicle(`${elderName} (via ${birdKind === 'raven' ? 'Raven' : 'Pigeon'})`, fullReply, 'npc');
    return { ok: true, missive };
  }

  public createElderSupplyRequest(opts: {
    supplierTownName: string;
    requestingTownName?: string;
    targetStrongholdId?: string;
    itemId: string;
    count: number;
    birdKind?: 'raven' | 'pigeon';
  }): { ok: boolean; message: string } {
    const supplierTown = this.towns.find((t) => t.name === opts.supplierTownName);
    if (!supplierTown) return { ok: false, message: 'Supplying settlement not found.' };

    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const supEcon = econMap[supplierTown.name];
    const available = Math.max(0, (supEcon?.stock[opts.itemId] ?? 0) - 1);
    const qty = Math.max(2, Math.min(12, Math.round(opts.count)));
    if (available <= 0) {
      return {
        ok: false,
        message: `${supplierTown.name} has no spare ${ITEM_CATALOG[opts.itemId]?.name ?? opts.itemId} to send right now.`,
      };
    }

    const fromElder = this.getDefaultElderName(supplierTown);
    const birdKind = opts.birdKind ?? 'raven';
    let targetKind: 'town' | 'stronghold' = 'town';
    let toTownName = '';
    let toElderName = this.character.name;
    let fromX = this.player.x;
    let fromY = this.player.y;

    if (opts.targetStrongholdId) {
      const sh = this.strongholds.find((s) => s.id === opts.targetStrongholdId);
      if (!sh) return { ok: false, message: 'Stronghold not found.' };
      targetKind = 'stronghold';
      toTownName = sh.name;
      toElderName = `${this.character.name} (${sh.name})`;
      const shX = sh.tx * TILE_SIZE + 16;
      const shY = sh.ty * TILE_SIZE + 16;
      const shCoop = this.getNearestCoopCoords(shX, shY, 18);
      fromX = shCoop?.x ?? shX;
      fromY = shCoop?.y ?? shY;
    } else {
      const destTown = this.towns.find((t) => t.name === opts.requestingTownName);
      if (!destTown || destTown.name === supplierTown.name) {
        return { ok: false, message: 'Choose two different settlements for an Elder-to-Elder supply request.' };
      }
      targetKind = 'town';
      toTownName = destTown.name;
      toElderName = this.getDefaultElderName(destTown);
      const fromCoop = this.getSettlementCoopCoords(destTown);
      fromX = fromCoop.x;
      fromY = fromCoop.y;
    }

    const destCoop = this.getSettlementCoopCoords(supplierTown);
    const destX = destCoop.x;
    const destY = destCoop.y;
    const dist = Math.hypot(destX - fromX, destY - fromY);
    const itemName = ITEM_CATALOG[opts.itemId]?.name ?? opts.itemId;

    this.messengerBirds.push({
      id: `bird_req_${Date.now().toString(36)}`,
      birdKind,
      kindType: 'supply_request',
      fromX,
      fromY,
      toX: destX,
      toY: destY,
      x: fromX,
      y: fromY,
      progress: 0,
      duration: Math.max(2.0, Math.min(5.0, dist / 300)),
      senderName: toElderName,
      recipientName: fromElder,
      summary: `Request ${qty}x ${itemName} -> ${toTownName}`,
      targetTownName: supplierTown.name,
      pendingSupplyRequest: {
        fromTownName: supplierTown.name,
        fromElderName: fromElder,
        toTownName,
        toElderName,
        targetKind,
        targetStrongholdId: opts.targetStrongholdId,
        itemId: opts.itemId,
        count: qty,
      },
    });

    if (!Array.isArray(this.worldSave.missives)) this.worldSave.missives = [];
    this.worldSave.missives.push({
      id: `mis_req_${Date.now().toString(36)}`,
      day: this.worldSave.day,
      timestamp: `Day ${this.worldSave.day} · ${this.getPhase()}`,
      birdKind,
      kindType: 'supply_request',
      senderName: toElderName,
      recipientName: `${fromElder} (${supplierTown.name})`,
      message: `Dispatched ${birdKind} requesting ${qty}x ${itemName} to ${toTownName} via Merchants' Guild Caravan.`,
    });

    sfx.catchFish();
    this.spawnParticles(this.player.x, this.player.y - 14, '#f7d66d', 6, 36);
    this.callbacks.onChronicle(
      'Messenger Bird Sent',
      `${birdKind === 'raven' ? 'Raven' : 'Pigeon'} flying to ${fromElder} (${supplierTown.name}) requesting ${qty}x ${itemName} for ${toTownName}.`,
      'system'
    );
    return {
      ok: true,
      message: `${birdKind === 'raven' ? 'Raven' : 'Pigeon'} dispatched to ${fromElder} (${supplierTown.name}) for ${qty}x ${itemName}!`,
    };
  }

  public launchCoopBirdFlight(
    text: string,
    targetPlayerId?: string,
    birdKind: 'raven' | 'pigeon' = 'pigeon'
  ) {
    const originCoop = this.getNearestCoopCoords(this.player.x, this.player.y, 18);
    const fromX = originCoop?.x ?? this.player.x;
    const fromY = originCoop?.y ?? this.player.y;
    const target = targetPlayerId ? this.remotePlayers.get(targetPlayerId) : Array.from(this.remotePlayers.values())[0];
    const targetCoop = target ? this.getNearestCoopCoords(target.x, target.y, 18) : null;
    const toX = target ? (targetCoop?.x ?? target.x) : fromX + 180;
    const toY = target ? (targetCoop?.y ?? target.y) : fromY - 140;
    const recipientName = target ? target.name : 'All Co-op Allies';
    const dist = Math.hypot(toX - fromX, toY - fromY);

    this.messengerBirds.push({
      id: `bird_coop_out_${Date.now().toString(36)}`,
      birdKind,
      kindType: 'player_missive',
      fromX,
      fromY,
      toX,
      toY,
      x: fromX,
      y: fromY,
      progress: 0,
      duration: Math.max(1.8, Math.min(4.8, dist / 280)),
      senderName: this.character.name,
      recipientName,
      summary: text,
    });

    if (!Array.isArray(this.worldSave.missives)) this.worldSave.missives = [];
    this.worldSave.missives.push({
      id: `mis_coop_out_${Date.now().toString(36)}`,
      day: this.worldSave.day,
      timestamp: `Day ${this.worldSave.day} · ${this.getPhase()}`,
      birdKind,
      kindType: 'player_missive',
      senderName: this.character.name,
      recipientName,
      message: text,
    });
    sfx.catchFish();
    this.callbacks.onChronicle('Bird Post Sent', `Sent ${birdKind} to ${recipientName}: "${text}"`, 'coop');
  }

  public receiveCoopBirdFlight(data: {
    id: string;
    fromId: string;
    fromName: string;
    targetPlayerId?: string;
    targetName?: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    birdKind: 'raven' | 'pigeon';
    text: string;
  }) {
    if (data.targetPlayerId && data.targetPlayerId !== this.character.id) return;
    const destCoop = this.getNearestCoopCoords(this.player.x, this.player.y, 18);
    const toX = destCoop?.x ?? this.player.x;
    const toY = destCoop?.y ?? this.player.y;
    const dist = Math.hypot(toX - data.fromX, toY - data.fromY);
    this.messengerBirds.push({
      id: data.id,
      birdKind: data.birdKind,
      kindType: 'player_missive',
      fromX: data.fromX,
      fromY: data.fromY,
      toX,
      toY,
      x: data.fromX,
      y: data.fromY,
      progress: 0,
      duration: Math.max(1.5, Math.min(4.2, dist / 280)),
      senderName: data.fromName,
      recipientName: this.character.name,
      summary: data.text,
    });
    if (!Array.isArray(this.worldSave.missives)) this.worldSave.missives = [];
    this.worldSave.missives.push({
      id: data.id,
      day: this.worldSave.day,
      timestamp: `Day ${this.worldSave.day} · ${this.getPhase()}`,
      birdKind: data.birdKind,
      kindType: 'player_missive',
      senderName: data.fromName,
      recipientName: this.character.name,
      message: data.text,
    });
    this.callbacks.onChronicle(`${data.fromName} (${data.birdKind === 'raven' ? 'Raven' : 'Pigeon'})`, data.text, 'coop');
    this.spawnFloatingText(this.player.x, this.player.y - 28, `Missive from ${data.fromName}!`, '#63e6be', 0.95);
  }

  public withdrawStrongholdSupply(strongholdId: string, itemId: string, count: number): { ok: boolean; message: string } {
    if (!this.worldSave.strongholdSupplies) this.worldSave.strongholdSupplies = {};
    const stock = this.worldSave.strongholdSupplies[strongholdId] ?? {};
    const have = stock[itemId] ?? 0;
    const take = Math.min(have, Math.max(1, count));
    if (take <= 0) return { ok: false, message: 'No supplies left in stronghold depot.' };
    if (!canFitItemInPack(this.character, itemId)) {
      return { ok: false, message: 'Backpack Full! Drop items first.' };
    }
    stock[itemId] = have - take;
    if (stock[itemId] <= 0) delete stock[itemId];
    this.worldSave.strongholdSupplies[strongholdId] = stock;
    this.addItem(itemId, take);
    sfx.catchFish();
    this.emitHud();
    return { ok: true, message: `Withdrew ${take}x ${ITEM_CATALOG[itemId]?.name ?? itemId} from Stronghold Depot.` };
  }

  public depositStrongholdSupply(strongholdId: string, itemId: string, count: number): { ok: boolean; message: string } {
    const have = this.getItemCount(itemId);
    const give = Math.min(have, Math.max(1, count));
    if (give <= 0) return { ok: false, message: 'Not enough in pack.' };
    if (!this.worldSave.strongholdSupplies) this.worldSave.strongholdSupplies = {};
    const stock = this.worldSave.strongholdSupplies[strongholdId] ?? {};
    this.consumeItem(itemId, give);
    stock[itemId] = Math.min(60, (stock[itemId] ?? 0) + give);
    this.worldSave.strongholdSupplies[strongholdId] = stock;
    sfx.build();
    this.emitHud();
    return { ok: true, message: `Stored ${give}x ${ITEM_CATALOG[itemId]?.name ?? itemId} in Stronghold Depot.` };
  }

  // ---------------- SIMS SOCIAL, RELATIONSHIPS, DUELS & FAMILY ----------------

  public getNpcRelationship(npc: Pick<WorldNPC, 'id' | 'name' | 'occupation' | 'townName'>): NpcRelationship {
    if (!this.worldSave.npcRelations) this.worldSave.npcRelations = {};
    return getOrInitRelationship(this.worldSave.npcRelations, npc, this.worldSave.day);
  }

  public getAllRelationships(): NpcRelationship[] {
    if (!this.worldSave.npcRelations) this.worldSave.npcRelations = {};
    const list = Object.values(this.worldSave.npcRelations).map((r) => ({
      ...r,
      status: computeRelationStatus(r.affinity, r.romance, r.married),
    }));
    list.sort((a, b) => {
      if (a.married !== b.married) return a.married ? -1 : 1;
      return b.affinity + b.romance * 0.5 - (a.affinity + a.romance * 0.5);
    });
    return list;
  }

  public getChildren(): FamilyChild[] {
    if (!Array.isArray(this.worldSave.children)) this.worldSave.children = [];
    for (const ch of this.worldSave.children) {
      ch.stage = computeChildStage(ch.birthDay, this.worldSave.day);
    }
    return this.worldSave.children;
  }

  public getNearestChild(maxDist = 54): FamilyChild | null {
    const kids = this.getChildren();
    let best: FamilyChild | null = null;
    let bestDist = maxDist;
    for (const ch of kids) {
      const d = Math.hypot(ch.x - this.player.x, ch.y - this.player.y);
      if (d <= bestDist) {
        bestDist = d;
        best = ch;
      }
    }
    return best;
  }

  public applyDialogueRelationshipDelta(npc: WorldNPC, affinityDelta: number, romanceDelta: number) {
    if (!affinityDelta && !romanceDelta) return;
    const rel = this.getNpcRelationship(npc);
    const prevStatus = rel.status;
    rel.affinity = Math.max(-100, Math.min(100, rel.affinity + affinityDelta));
    rel.romance = Math.max(0, Math.min(100, rel.romance + romanceDelta));
    rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);
    if (rel.status !== prevStatus) {
      const meta = RELATION_STATUS_META[rel.status];
      this.spawnFloatingText(npc.x, npc.y - 26, `${npc.name.split(' ')[0]}: ${meta.label}!`, meta.color, 1.05);
    }
    this.emitHud();
  }

  public performNpcSocialAction(npcId: string, action: SocialActionId): SocialExecutionResult | null {
    const npc = this.npcs.find((n) => n.id === npcId && !n.dead);
    if (!npc) return null;
    const relation = this.getNpcRelationship(npc);
    const npcLang = getNpcSpokenLanguage(npc);
    const npcFluency = this.getPlayerLanguageFluency(npcLang);
    const lm = LANGUAGE_META[npcLang];
    if (npc.faction !== 'patron') {
      if ((action === 'flirt' || action === 'joke' || action === 'sweet_words') && npcFluency < 25) {
        return {
          ok: false,
          reply: `${npc.name.split(' ')[0]} blinks in confusion at your gestures. [Requires 25% ${lm.shortName} — have ${npcFluency}%. Study a ${lm.shortName} phrasebook first!]`,
          mood: 'Puzzled',
          affinityDelta: 0,
          romanceDelta: 0,
          prevStatus: relation.status,
          newStatus: relation.status,
        };
      }
      if ((action === 'deep_talk' || action === 'propose' || action === 'marry') && npcFluency < 50) {
        return {
          ok: false,
          reply: `Your words tangle before ${npc.name.split(' ')[0]} can grasp your heart. [Requires 50% Conversational ${lm.shortName} — have ${npcFluency}%.]`,
          mood: 'Uncertain',
          affinityDelta: 0,
          romanceDelta: 0,
          prevStatus: relation.status,
          newStatus: relation.status,
        };
      }
    }
    const homeStatus = this.getPlayerHomeStatus();
    const ss = this.ensureSettlementState();
    this.syncSettlementInfrastructure();
    const marriageHousing = evaluateMarriageHousing(ss);
    const res = executeSocialInteraction({
      npc,
      relation,
      action,
      day: this.worldSave.day,
      playerName: this.character.name,
      playerGender: this.character.gender ?? 'male',
      playerRace: this.character.race,
      currentSpouseNpcId: this.worldSave.spouseNpcId ?? null,
      childrenCount: this.getChildren().length,
      hasEnclosedHouse: homeStatus.hasHouse,
      hasOwnedBed: homeStatus.hasBed,
      availableLivingSpace: marriageHousing.eligible,
      insufficientSpaceReason: marriageHousing.reason,
      hasActivePregnancy: Boolean(this.worldSave.pregnancy),
      hasPendingAdoption: Boolean(this.worldSave.pendingAdoption),
    });
    if (npcFluency < 85 && res.reply) {
      const tr = translateTextForLanguageFluency(res.reply, npcLang, npcFluency, {
        isPatron: npc.faction === 'patron',
        speakerName: npc.name,
      });
      res.reply = tr.text;
    }
    if (res.ok && npcFluency < 100 && (action === 'chat_warm' || action === 'compliment' || action === 'joke' || action === 'deep_talk')) {
      this.learnLanguage(npcLang, 1, `chatting with ${npc.name}`);
    }

    if (res.triggerMarriage) {
      this.worldSave.spouseNpcId = npc.id;
      const targetHouse = marriageHousing.playerHouse;
      if (targetHouse) {
        npc.homeTx = targetHouse.doorTx;
        npc.homeTy = targetHouse.doorTy;
      }
      npc.recruited = true;
      this.worldStore.recruitedIds.add(npc.id);
      let spouseCol = this.colonists.find((c) => c.id === npc.id);
      if (!spouseCol) {
        spouseCol = createStarterColonist(npc);
        hydrateSettlementResident(spouseCol, npc, this.worldSave.day);
        const existingProf = mapOccupationToProfession(npc.occupation);
        spouseCol.profession = existingProf;
        spouseCol.role = professionToColonistRole(existingProf, spouseCol.role);
        spouseCol.assignmentStatus = existingProf === 'unassigned' ? 'unassigned' : 'accepted';
        spouseCol.expeditionInvited = false;
        spouseCol.stance = 'patrol_hearth';
        this.colonists.push(spouseCol);
      }
      if (targetHouse) {
        integrateSpouseIntoHousehold(ss, spouseCol, targetHouse, this.worldSave.day);
      } else {
        spouseCol.isSpouse = true;
        spouseCol.expeditionInvited = false;
      }
      this.addXp(45);
      sfx.levelUp();
      this.spawnParticles(npc.x, npc.y, '#ff7b9c', 16, 85);
      this.spawnFloatingText(npc.x, npc.y - 28, 'Just Married!', '#f7d66d', 1.25);
    } else if (res.triggerDivorce) {
      if (this.worldSave.spouseNpcId === npc.id) {
        this.worldSave.spouseNpcId = null;
      }
      if (this.worldSave.pregnancy?.spouseNpcId === npc.id) {
        this.worldSave.pregnancy = null;
      }
      if (this.worldSave.pendingAdoption?.spouseNpcId === npc.id) {
        this.worldSave.pendingAdoption = null;
      }
      this.spawnFloatingText(npc.x, npc.y - 24, 'Marriage Dissolved', '#e05545', 1.05);
    } else if (res.triggerIntimacy) {
      npc.x = this.player.x + 20;
      npc.y = this.player.y;
      this.timedAction = {
        kind: 'intimacy',
        label: `Together in Bed with ${npc.name.split(' ')[0]}`,
        elapsed: 0,
        duration: 3.2,
        accentColor: '#ff7b9c',
      };
      this.timedActionMeta = {
        kind: 'intimacy',
        spouseNpcId: npc.id,
        particleTimer: 0,
      };
      this.spawnParticles(npc.x, npc.y - 8, '#ff7b9c', 10, 48);
    } else if (res.triggerAdoptionRequest) {
      this.worldSave.pendingAdoption = {
        spouseNpcId: npc.id,
        spouseNpcName: npc.name,
        appliedDay: this.worldSave.day,
        arrivalDay: this.worldSave.day + ADOPTION_WAIT_DAYS,
      };
      sfx.build();
      this.spawnParticles(npc.x, npc.y - 8, '#f7d66d', 10, 50);
      this.spawnFloatingText(npc.x, npc.y - 24, `Adoption Petition Filed (Day ${this.worldSave.day + ADOPTION_WAIT_DAYS})`, '#f7b2d9', 1.05);
    } else if (res.triggerChild) {
      this.spawnFamilyChild(npc, res.childKind ?? 'birth');
    } else if (res.triggerDuel) {
      this.startNpcDuel(npc, res.duelHonorMode ?? 'friendly');
    } else if (res.ok && (res.romanceDelta > 0 || res.affinityDelta > 0)) {
      if (res.romanceDelta > 4) {
        this.spawnParticles(npc.x, npc.y - 8, '#ff7b9c', 6, 42);
      }
      this.addXp(4);
    }

    if (res.newStatus !== res.prevStatus) {
      const meta = RELATION_STATUS_META[res.newStatus];
      this.spawnFloatingText(npc.x, npc.y - 28, `Now ${meta.label}!`, meta.color, 1.1);
      this.callbacks.onChronicle(npc.name, `Relationship changed: ${meta.label}.`, 'npc');
    }
    if (res.chronicleText) {
      this.callbacks.onChronicle(npc.name, res.chronicleText, 'npc');
    }
    this.emitHud();
    return res;
  }

  public giveGiftToNpc(
    npcId: string,
    itemId: string
  ): { ok: boolean; reply: string; mood: string; affinityDelta: number; romanceDelta: number; newStatus: string } {
    const npc = this.npcs.find((n) => n.id === npcId && !n.dead);
    if (!npc) {
      return { ok: false, reply: 'Nobody nearby to receive a gift.', mood: 'Neutral', affinityDelta: 0, romanceDelta: 0, newStatus: 'Stranger' };
    }
    if (this.getItemCount(itemId) < 1) {
      return { ok: false, reply: 'You do not have that item in your pack.', mood: 'Neutral', affinityDelta: 0, romanceDelta: 0, newStatus: 'Stranger' };
    }
    const rel = this.getNpcRelationship(npc);
    if (rel.giftsToday >= 2) {
      return {
        ok: false,
        reply: `You have already showered me with gifts today, ${this.character.name}! Save some for yourself.`,
        mood: 'Flattered',
        affinityDelta: 0,
        romanceDelta: 0,
        newStatus: RELATION_STATUS_META[rel.status].label,
      };
    }

    this.consumeItem(itemId, 1);
    const prevStatus = rel.status;
    const reaction = getGiftReaction(npc, itemId, rel, this.character.name, this.character.gender ?? 'male');
    rel.giftsToday += 1;
    rel.affinity = Math.max(-100, Math.min(100, rel.affinity + reaction.affinityDelta));
    rel.romance = Math.max(0, Math.min(100, rel.romance + reaction.romanceDelta));
    rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);

    sfx.catchFish();
    this.spawnParticles(npc.x, npc.y - 6, reaction.tier === 'loved' ? '#f7d66d' : '#ff7b9c', 9, 60);
    this.spawnFloatingText(
      npc.x,
      npc.y - 22,
      reaction.affinityDelta >= 0 ? `+${reaction.affinityDelta} Affinity` : `${reaction.affinityDelta} Affinity`,
      reaction.affinityDelta >= 0 ? '#78d898' : '#e08945',
      1.0
    );
    if (rel.status !== prevStatus) {
      const meta = RELATION_STATUS_META[rel.status];
      this.callbacks.onChronicle(npc.name, `Gift deepened your bond: ${meta.label}.`, 'npc');
    }
    this.addXp(6);
    this.emitHud();
    const giftLang = getNpcSpokenLanguage(npc);
    const giftFluency = this.getPlayerLanguageFluency(giftLang);
    const translatedGiftReply = translateTextForLanguageFluency(reaction.reply, giftLang, giftFluency, {
      isPatron: npc.faction === 'patron',
      speakerName: npc.name,
    });
    return {
      ok: true,
      reply: translatedGiftReply.text,
      mood: reaction.mood,
      affinityDelta: reaction.affinityDelta,
      romanceDelta: reaction.romanceDelta,
      newStatus: RELATION_STATUS_META[rel.status].label,
    };
  }

  private spawnFamilyChild(spouse: WorldNPC, kind: 'birth' | 'adopt') {
    const kids = this.getChildren();
    if (kids.length >= MAX_FAMILY_CHILDREN) return;
    const homeAnchor = this.strongholds[0] ?? { tx: HEARTH_TX, ty: HEARTH_TY + 2 };
    const child = createFamilyChild({
      player: this.character,
      spouse,
      day: this.worldSave.day,
      homeTx: homeAnchor.tx,
      homeTy: homeAnchor.ty,
      existingNames: kids.map((k) => k.name),
      kind,
    });
    kids.push(child);
    sfx.levelUp();
    this.spawnParticles(child.x, child.y, '#f7d66d', 16, 70);
    this.spawnFloatingText(child.x, child.y - 22, `Welcome, ${child.name}!`, '#f7b2d9', 1.25);
  }

  public interactWithChild(childId: string, action: ChildCareActionId) {
    const child = this.getChildren().find((c) => c.id === childId);
    if (!child) return null;
    const res = performChildCareAction(child, action, this.worldSave.day, this.character.name, this.character.gender ?? 'male');
    this.addXp(res.xpBonus);
    sfx.catchFish();
    this.spawnParticles(child.x, child.y - 6, '#f7b2d9', 8, 45);
    this.spawnFloatingText(child.x, child.y - 20, `${child.name} (${res.mood})`, '#f7b2d9', 0.95);
    this.emitHud();
    return res;
  }

  public startNpcDuel(npc: WorldNPC, honorMode: 'friendly' | 'rivalry' = 'friendly') {
    if (npc.dead || npc.faction === 'patron') return;
    npc.maxHp = npc.maxHp ?? (npc.occupation === 'guard' ? 140 : 95);
    npc.hp = npc.maxHp;
    npc.downedTimer = 0;
    npc.attackCooldown = 0.7;
    this.activeDuel = {
      npcId: npc.id,
      npcName: npc.name,
      startedAt: this.simTime,
      npcStartHp: npc.hp,
      npcMaxHp: npc.maxHp,
      honorMode,
      wagerGold: 0,
    };
    sfx.build();
    this.spawnFloatingText(npc.x, npc.y - 28, `HONOR DUEL: ${npc.name.split(' ')[0]}!`, '#f7d66d', 1.2);
    this.callbacks.onChronicle('Honor Duel', `Entered a non-lethal ${honorMode} duel with ${npc.name}! First yield settles it.`, 'system');
  }

  private applyDuelDamageToPlayer(rawDmg: number, duelist: WorldNPC) {
    const p = this.player;
    if (p.dodgeIframes > 0) {
      this.spawnParticles(p.x, p.y, '#f7d66d', 8, 90);
      this.spawnFloatingText(p.x, p.y - 22, 'DODGED!', '#78e0c8', 1.1);
      sfx.swing(true);
      return;
    }
    const eff = this.getEffectiveStats();
    const shield = !eff.twoHanded ? this.character.shields.find((s) => s.id === this.character.equippedShieldId) : undefined;
    let dmg = Math.max(2, rawDmg - Math.floor(eff.defense * 0.4));
    if (p.blocking) {
      if (p.parryWindow > 0) {
        sfx.parry();
        this.spawnParticles(p.x, p.y, '#f7d66d', 12, 120);
        this.spawnFloatingText(p.x, p.y - 24, 'DUEL PARRY!', '#f7d66d', 1.2);
        duelist.attackCooldown = 1.65;
        this.damageNpc(duelist, Math.round(10 + eff.might * 0.7), true);
        return;
      }
      const mit = shield?.blockMitigation ?? 0.35;
      dmg = Math.max(1, Math.round(dmg * (1 - mit)));
      sfx.block();
      this.spawnFloatingText(p.x, p.y - 18, `Blocked (-${dmg})`, '#b4b7c4', 0.9);
    } else {
      sfx.hit(false);
      this.spawnFloatingText(p.x, p.y - 18, `-${dmg}`, '#e05545', 1.0);
    }
    p.hitFlash = 0.18;
    const minYieldHp = 8;
    if (p.hp - dmg <= minYieldHp) {
      p.hp = minYieldHp;
      this.finishNpcDuel('npc');
      return;
    }
    p.hp -= dmg;
  }

  private finishNpcDuel(winner: 'player' | 'npc' | 'draw', reason?: string) {
    const duel = this.activeDuel;
    if (!duel) return;
    this.activeDuel = null;
    const npc = this.npcs.find((n) => n.id === duel.npcId);
    if (npc) {
      npc.hp = npc.maxHp ?? 90;
      const rel = this.getNpcRelationship(npc);
      const eff = this.getEffectiveStats();
      this.player.hp = Math.max(this.player.hp, Math.round(eff.maxHp * 0.55));
      if (winner === 'player') {
        rel.duelsWon += 1;
        this.ensureWorldConsequences().duelsWon += 1;
        rel.affinity = Math.max(-100, Math.min(100, rel.affinity + (duel.honorMode === 'friendly' ? 8 : 6)));
        rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);
        this.addXp(25);
        sfx.levelUp();
        this.spawnFloatingText(npc.x, npc.y - 28, `${npc.name.split(' ')[0]} Yields — You Win!`, '#63e6be', 1.2);
        this.callbacks.onChronicle(npc.name, `Yielded in your honor duel! (+25 XP, Mutual Respect +${duel.honorMode === 'friendly' ? 8 : 6})`, 'npc');
      } else if (winner === 'npc') {
        rel.duelsLost += 1;
        if (duel.honorMode === 'friendly') {
          rel.affinity = Math.min(100, rel.affinity + 5);
        } else {
          rel.affinity = Math.max(-100, rel.affinity - 4);
        }
        rel.status = computeRelationStatus(rel.affinity, rel.romance, rel.married);
        this.addXp(10);
        this.spawnFloatingText(this.player.x, this.player.y - 28, `${npc.name.split(' ')[0]} Wins the Spar!`, '#f7d66d', 1.15);
        this.callbacks.onChronicle(npc.name, `Won the honor duel cleanly and helped you back to your feet.`, 'npc');
      } else {
        this.spawnFloatingText(this.player.x, this.player.y - 26, reason ?? 'Duel Ended', '#b8b3a8', 1.0);
      }
    }
    this.emitHud();
  }

  private updateActiveDuelMonitor(_dt: number) {
    if (!this.activeDuel) return;
    const npc = this.npcs.find((n) => n.id === this.activeDuel!.npcId);
    if (!npc || npc.dead) {
      this.activeDuel = null;
      return;
    }
    const zoneMatch =
      (this.currentZone.kind === 'overworld' && !npc.insideZoneId) ||
      (this.currentZone.kind === 'interior' && npc.insideZoneId === this.currentZone.id);
    if (!zoneMatch || Math.hypot(npc.x - this.player.x, npc.y - this.player.y) > 480) {
      this.finishNpcDuel('draw', 'Stepped Out of Dueling Ring');
    }
  }

  private updateFamilyChildren(dt: number) {
    if (this.currentZone.kind !== 'overworld') return;
    const kids = this.getChildren();
    if (kids.length === 0) return;
    const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);
    const homeAnchor = this.strongholds[0] ?? { tx: HEARTH_TX, ty: HEARTH_TY + 2 };

    for (let i = 0; i < kids.length; i++) {
      const ch = kids[i];
      ch.homeTx = homeAnchor.tx;
      ch.homeTy = homeAnchor.ty;
      const centerPxX = homeAnchor.tx * TILE_SIZE + 16;
      const centerPxY = homeAnchor.ty * TILE_SIZE + 16;
      if (Math.hypot(ch.x - centerPxX, ch.y - centerPxY) > 260) {
        ch.x = centerPxX + (i - 1) * 18;
        ch.y = centerPxY + 20;
      }

      if (ch.stage === 'baby' || (ch.stage as string) === 'infant') {
        ch.vx = 0;
        ch.vy = 0;
        ch.walkPhase = (ch.walkPhase ?? 0) + dt * 0.35;
        continue;
      }

      // Gentle wandering around Hearth / Stronghold yard
      const t = this.simTime * 0.55 + i * 2.1;
      const radius = ch.stage === 'toddler' ? 28 : ch.stage === 'adult' ? 78 : 54;
      const goalX = centerPxX + Math.cos(t) * radius;
      const goalY = centerPxY + 18 + Math.sin(t * 0.7) * (radius * 0.65);
      const dx = goalX - ch.x;
      const dy = goalY - ch.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const spd = ch.stage === 'toddler' ? 18 : ch.stage === 'adult' ? 38 : 30;
        const nx = (dx / dist) * spd * dt;
        const ny = (dy / dist) * spd * dt;
        const prevCx = ch.x;
        const prevCy = ch.y;
        this.tryMoveEntity(ch, nx, ny, 7, owTile, false, true);
        if (Math.hypot(ch.x - prevCx, ch.y - prevCy) > 0.01) {
          ch.vx = (dx / dist) * spd;
          ch.vy = (dy / dist) * spd;
          ch.facing = dx >= 0 ? 1 : -1;
          ch.walkPhase = (ch.walkPhase ?? 0) + dt * 0.9;
        } else {
          ch.vx = 0;
          ch.vy = 0;
        }
      } else {
        ch.vx = 0;
        ch.vy = 0;
      }
    }
  }

  public performAnimalSkill(skillId: AnimalSkillId, worldX: number, worldY: number): boolean {
    if (!this.isAnimalPlayer() || this.paused || this.isDead) return false;
    const def = ANIMAL_SKILLS[skillId];
    if (!def || def.species !== this.character.race) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Instinct skill belongs to another species', '#e8a86b', 0.9);
      return false;
    }
    const cd = this.animalSkillCooldowns[skillId] ?? 0;
    if (cd > 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, `${def.name}: ${cd.toFixed(1)}s`, '#f2cf78', 0.85);
      return false;
    }
    if (this.player.stamina < def.staminaCost) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Low Stamina!', '#e8a86b', 0.9);
      return false;
    }
    const rank = Math.max(1, Math.min(5, this.character.animalSkillLevels?.[skillId] ?? 1));
    this.player.stamina -= def.staminaCost;
    this.animalSkillCooldowns[skillId] = Math.max(1.5, Number((def.cooldownSec * (1 - (rank - 1) * 0.08)).toFixed(1)));
    this.player.attackCooldown = 0.24;
    this.player.swingTimer = 0.18;
    this.player.swingDuration = 0.18;
    const eff = this.getEffectiveStats();
    const ang = Math.atan2(worldY - this.player.y, worldX - this.player.x);
    this.player.facing = Math.cos(ang) >= 0 ? 1 : -1;
    const baseNat = (RACES[this.character.race]?.naturalAttackDamage ?? 22) + eff.might * 0.8 + eff.agility * 0.6;
    const rankMult = 1 + (rank - 1) * 0.18;
    const dmg = Math.round(baseNat * rankMult);
    this.emitPlayerNoise(140, 1.4);

    if (def.kind === 'lunge' || def.kind === 'dive' || def.kind === 'evade') {
      const startX = this.player.x;
      const startY = this.player.y;
      const distMove = def.kind === 'evade' ? 92 : 76;
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        this.tryMoveEntity(this.player, Math.cos(ang) * (distMove / steps), Math.sin(ang) * (distMove / steps), 10);
      }
      this.spawnSkillEffect({
        kind: 'dash_trail',
        x: startX,
        y: startY,
        toX: this.player.x,
        toY: this.player.y,
        radius: 16,
        color: def.kind === 'dive' ? '#8cd4e8' : '#7be0a5',
        duration: 0.34,
      });
      this.spawnSkillEffect({
        kind: 'shockwave',
        x: this.player.x,
        y: this.player.y,
        radius: 72,
        color: def.kind === 'dive' ? '#8cd4e8' : '#7be0a5',
        duration: 0.36,
      });
      this.player.dodgeIframes = Math.max(this.player.dodgeIframes, def.kind === 'evade' ? 0.55 : 0.35);
      if (skillId === 'crow_gust') {
        this.animalBuffTimers.gust = 10;
      }
      let hitCount = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (!en) continue;
        if (Math.hypot(en.x - this.player.x, en.y - this.player.y) <= 72) {
          en.staggerTimer = Math.max(en.staggerTimer, 1.0);
          const kMult = skillId === 'crow_gust' ? 220 : 140;
          this.damageEnemy(
            en,
            def.kind === 'evade' ? Math.round(dmg * 0.7) : Math.round(dmg * 1.25),
            def.kind === 'lunge' || def.kind === 'dive',
            Math.cos(ang) * kMult,
            Math.sin(ang) * kMult,
            'player'
          );
          hitCount++;
        }
      }
      sfx.swing(true);
      this.spawnParticles(this.player.x, this.player.y, def.kind === 'dive' ? '#8cd4e8' : '#7be0a5', 14, 120);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 24,
        hitCount > 0 ? `${def.name}!` : def.name,
        '#7be0a5',
        1.05
      );
    } else if (def.kind === 'cleave') {
      const radius = 84;
      let hits = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (!en) continue;
        const d = Math.hypot(en.x - this.player.x, en.y - this.player.y);
        if (d <= radius) {
          const eAng = Math.atan2(en.y - this.player.y, en.x - this.player.x);
          en.staggerTimer = Math.max(en.staggerTimer, 0.9);
          this.damageEnemy(
            en,
            Math.round(dmg * 1.3),
            hits === 0,
            Math.cos(eAng) * 210,
            Math.sin(eAng) * 210,
            'player',
            { isArmorBreaker: true }
          );
          hits++;
        }
      }
      this.spawnSkillEffect({
        kind: 'slash_arc',
        x: this.player.x,
        y: this.player.y,
        radius,
        angle: ang,
        halfArc: Math.PI * 0.85,
        color: '#f2cf78',
        secondaryColor: '#fff6d6',
        duration: 0.34,
      });
      sfx.swing(false);
      this.camera.shake = Math.max(this.camera.shake, 0.35);
      this.spawnParticles(this.player.x + Math.cos(ang) * 24, this.player.y + Math.sin(ang) * 24, '#f2cf78', 16, 130);
      this.spawnFloatingText(this.player.x, this.player.y - 24, `${def.name}${hits > 0 ? ` ×${hits}` : ''}!`, '#f2cf78', 1.1);
    } else if (def.kind === 'aoe_buff') {
      if (skillId === 'wolf_howl') this.animalBuffTimers.howl = 14;
      const radius = 160;
      let rattled = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (!en) continue;
        const d = Math.hypot(en.x - this.player.x, en.y - this.player.y);
        if (d <= radius) {
          const eAng = Math.atan2(en.y - this.player.y, en.x - this.player.x);
          en.staggerTimer = Math.max(en.staggerTimer, 1.8);
          this.damageEnemy(en, Math.round(dmg * 0.65), false, Math.cos(eAng) * 190, Math.sin(eAng) * 190, 'player');
          rattled++;
        }
      }
      this.spawnSkillEffect({
        kind: 'shockwave',
        x: this.player.x,
        y: this.player.y,
        radius,
        color: '#8cd4e8',
        secondaryColor: '#e0f2fe',
        duration: 0.58,
      });
      sfx.levelUp();
      this.spawnParticles(this.player.x, this.player.y, '#8cd4e8', 22, 145);
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 26,
        skillId === 'wolf_howl' ? `${def.name}! (+Might/Agi)` : `${def.name}! (${rattled} rattled)`,
        '#8cd4e8',
        1.15
      );
    } else if (def.kind === 'stealth') {
      if (skillId === 'bear_brace') this.animalBuffTimers.brace = 14;
      if (skillId === 'deer_camo') {
        this.animalBuffTimers.camo = 12;
        this.player.stealthing = true;
        this.playerNoiseTimer = 0;
        this.playerNoiseRadius = 18;
      }
      this.spawnSkillEffect({
        kind: 'shockwave',
        x: this.player.x,
        y: this.player.y,
        radius: 64,
        color: '#87d699',
        secondaryColor: '#dcfce7',
        duration: 0.5,
      });
      const healAmt = 14 + rank * 6;
      this.player.hp = Math.min(eff.maxHp, this.player.hp + healAmt);
      sfx.catchFish();
      this.spawnParticles(this.player.x, this.player.y, '#87d699', 16, 85);
      this.spawnFloatingText(this.player.x, this.player.y - 24, `${def.name}! (+${healAmt} HP)`, '#87d699', 1.1);
    }

    this.emitHud();
    return true;
  }

  public upgradeAnimalSkill(skillId: AnimalSkillId): boolean {
    if (!this.isAnimalPlayer()) return false;
    const def = ANIMAL_SKILLS[skillId];
    if (!def || def.species !== this.character.race) return false;
    if (this.character.stats.skillPoints <= 0) return false;
    const curLevels = this.character.animalSkillLevels ?? {};
    const cur = curLevels[skillId] ?? 1;
    if (cur >= 5) return false;
    this.character.stats = {
      ...this.character.stats,
      skillPoints: this.character.stats.skillPoints - 1,
    };
    this.character.animalSkillLevels = {
      ...curLevels,
      [skillId]: cur + 1,
    };
    this.characterRevision += 1;
    sfx.levelUp();
    this.spawnFloatingText(this.player.x, this.player.y - 24, `${def.name} Lv.${cur + 1}!`, '#7be0a5', 1.1);
    this.callbacks.onSaveProgress?.();
    this.emitHud();
    return true;
  }

  public learnClassTalent(skillId: ClassSkillId): { ok: boolean; reason?: string; newRank?: number } {
    if (this.isAnimalPlayer()) return { ok: false, reason: 'Wild beasts use Natural Instinct Skills.' };
    const status = getTalentLearnStatus(this.character, skillId);
    if (!status.ok) return { ok: false, reason: status.reason };
    const def = CLASS_SKILL_BY_ID[skillId];
    const nextRank = status.currentRank + 1;
    this.character.classTalents = {
      ...(this.character.classTalents ?? {}),
      [skillId]: nextRank,
    };

    // Auto-slot a newly unlocked Active class skill into the first free hotbar socket if convenient
    if (def.kind === 'active' && nextRank === 1) {
      const alreadySlotted = this.character.hotbar.some(
        (sl) => sl && sl.kind === 'class_skill' && sl.skillId === skillId
      );
      if (!alreadySlotted) {
        const emptyIdx = this.character.hotbar.findIndex((sl) => sl === null);
        if (emptyIdx >= 0) {
          this.character.hotbar = this.character.hotbar.map((sl, idx) =>
            idx === emptyIdx ? { kind: 'class_skill', skillId } : sl
          );
        }
      }
    }

    const eff = this.getEffectiveStats();
    this.player.hp = Math.min(eff.maxHp, this.player.hp + (skillId === 'hv_hardy_constitution' ? 18 : skillId === 'ib_tower_plate' ? 22 : skillId === 'dk_juggernaut_plate' ? 26 : 0));
    if (skillId === 'aa_astral_flow') {
      this.player.mana = Math.min(eff.maxMana, this.player.mana + 20);
    }

    this.characterRevision += 1;
    sfx.levelUp();
    this.spawnFloatingText(
      this.player.x,
      this.player.y - 24,
      `${def.name} (${nextRank}/${def.maxRank})!`,
      CLASS_SKILL_TREES[def.specId].accentColor,
      1.15
    );
    this.callbacks.onSaveProgress?.();
    this.emitHud();
    return { ok: true, newRank: nextRank };
  }

  public respecClassTalents(): { ok: boolean; reason?: string; cost?: number; refunded?: number } {
    if (this.isAnimalPlayer()) return { ok: false, reason: 'Wild beasts have no class talent tree.' };
    const specId = resolveSpecializationId(this.character.specializedClass);
    if (!specId) return { ok: false, reason: 'No specialization learned.' };
    const spent = getSpentTalentPoints(this.character, specId);
    if (spent <= 0) return { ok: false, reason: 'No talent points invested yet.' };
    const count = this.character.talentRespecCount ?? 0;
    const cost = getTalentRespecCost(count);
    if (this.character.gold < cost) {
      return { ok: false, reason: 'Not enough coin to unlearn talents.', cost };
    }
    this.character.gold -= cost;
    this.character.talentRespecCount = count + 1;
    this.character.classTalents = {};
    this.classSkillCooldowns = {};
    this.classBuffTimers = {};
    this.character.hotbar = this.character.hotbar.map((sl) =>
      sl && sl.kind === 'class_skill' ? null : sl
    );
    const eff = this.getEffectiveStats();
    this.player.hp = Math.min(this.player.hp, eff.maxHp);
    this.player.mana = Math.min(this.player.mana, eff.maxMana);
    this.characterRevision += 1;
    sfx.build();
    this.spawnFloatingText(this.player.x, this.player.y - 24, `Talents Reset (+${spent} TP)`, '#f5d482', 1.15);
    this.callbacks.onChronicle(
      'Talent Respec',
      `${this.character.name} unlearned ${spent} talent rank${spent === 1 ? '' : 's'} for re-allocation.`,
      'system'
    );
    this.callbacks.onSaveProgress?.();
    this.emitHud();
    return { ok: true, cost, refunded: spent };
  }

  public performClassSkill(skillId: ClassSkillId, worldX: number, worldY: number): boolean {
    if (this.isAnimalPlayer() || this.paused || this.isDead) return false;
    const def = CLASS_SKILL_BY_ID[skillId];
    if (!def || def.kind !== 'active') return false;
    const specId = resolveSpecializationId(this.character.specializedClass);
    if (!specId || specId !== def.specId) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Requires matching specialization', '#e8a86b', 0.9);
      return false;
    }
    const rank = getTalentRank(this.character, skillId);
    if (rank < 1) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, `${def.name} not learned yet`, '#e8a86b', 0.9);
      return false;
    }
    const cd = this.classSkillCooldowns[skillId] ?? 0;
    if (cd > 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, `${def.name}: ${cd.toFixed(1)}s`, '#f2cf78', 0.85);
      return false;
    }
    const talent = this.getClassTalentBonuses();
    const cost = getSkillResourceCost(def, talent);
    if (def.resource === 'mana') {
      if (this.player.mana < cost) {
        this.spawnFloatingText(this.player.x, this.player.y - 22, 'Low Mana!', '#63a6c9', 0.9);
        return false;
      }
      this.player.mana -= cost;
    } else if (def.resource === 'stamina') {
      if (this.player.stamina < cost) {
        this.spawnFloatingText(this.player.x, this.player.y - 22, 'Low Stamina!', '#e8a86b', 0.9);
        return false;
      }
      this.player.stamina -= cost;
    }

    const cooldown = getSkillCooldownForRank(def, rank);
    this.classSkillCooldowns[skillId] = cooldown;
    this.player.attackCooldown = Math.max(this.player.attackCooldown, 0.22);
    this.player.swingTimer = 0.2;
    this.player.swingDuration = 0.2;

    const eff = this.getEffectiveStats();
    const angle = Math.atan2(worldY - this.player.y, worldX - this.player.x);
    this.player.aimAngle = angle;
    this.player.facing = Math.cos(angle) >= 0 ? 1 : -1;

    const activeWep =
      this.character.weapons.find((w) => w.id === this.character.equippedWeaponId) ??
      this.character.weapons[0];
    const activeSpell =
      this.character.spells.find((s) => s.id === this.character.equippedSpellId) ??
      this.character.spells[0];
    const meleePower =
      ((activeWep?.damage ?? 18) + eff.might * 0.9) *
      (1 + Math.max(0, eff.might - 10) * 0.035) *
      talent.meleeDamageMult;
    const rangedPower =
      ((activeWep?.damage ?? 18) + eff.agility * 0.85) *
      (1 + Math.max(0, eff.agility - 10) * 0.035) *
      talent.rangedDamageMult;
    const spellPower =
      ((activeSpell?.damage ?? 22) + eff.arcana * 1.05) *
      (1 + Math.max(0, eff.arcana - 10) * 0.04) *
      talent.spellDamageMult;
    const accent = CLASS_SKILL_TREES[def.specId].accentColor;

    const applyBuff = (durSec: number) => {
      this.classBuffTimers[skillId] = { remaining: durSec, duration: durSec, rank };
    };

    const hitArc = (
      radius: number,
      halfArc: number,
      dmg: number,
      opts: {
        isCrit?: boolean;
        knock?: number;
        stagger?: number;
        armorBreaker?: boolean;
        bypassShield?: boolean;
        healPerHit?: number;
        lifesteal?: number;
      }
    ): number => {
      let hits = 0;
      let totalDealt = 0;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (!en) continue;
        const dx = en.x - this.player.x;
        const dy = en.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > radius) continue;
        const eAng = Math.atan2(dy, dx);
        const diff = Math.abs(Math.atan2(Math.sin(eAng - angle), Math.cos(eAng - angle)));
        if (halfArc >= Math.PI || diff <= halfArc || dist < 28) {
          if (opts.stagger) en.staggerTimer = Math.max(en.staggerTimer, opts.stagger);
          const k = opts.knock ?? 150;
          this.damageEnemy(
            en,
            dmg,
            Boolean(opts.isCrit),
            Math.cos(eAng) * k,
            Math.sin(eAng) * k,
            'player',
            { isArmorBreaker: opts.armorBreaker, bypassShield: opts.bypassShield }
          );
          hits++;
          totalDealt += dmg;
        }
      }
      if (hits > 0 && (opts.healPerHit || opts.lifesteal)) {
        const healed =
          hits * (opts.healPerHit ?? 0) + Math.round(totalDealt * (opts.lifesteal ?? 0));
        if (healed > 0) {
          this.player.hp = Math.min(eff.maxHp, this.player.hp + healed);
          this.spawnFloatingText(this.player.x, this.player.y - 10, `+${healed} HP`, '#7be0a5', 0.9);
        }
      }
      return hits;
    };

    if (skillId === 'nb_smoke_veil') {
      // Vanishing in smoke suppresses player sound instead of broadcasting aggro noise
      this.playerNoiseTimer = 0;
      this.playerNoiseRadius = 18;
    } else if (skillId === 'nb_shadowstep_dance') {
      this.emitPlayerNoise(55, 0.5);
    } else {
      this.emitPlayerNoise(160, 1.8);
    }

    switch (skillId) {
      // ── Hearth Vanguard ────────────────────────────────────────────────────
      case 'hv_vanguard_strike': {
        const mult = [1.4, 1.7, 2.0][rank - 1];
        const heal = [8, 13, 18][rank - 1];
        const hits = hitArc(88, 1.55, Math.round(meleePower * mult), {
          knock: 175,
          stagger: 0.9 + rank * 0.2,
          armorBreaker: true,
          healPerHit: heal,
        });
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 88,
          angle,
          halfArc: 1.55,
          color: accent,
          secondaryColor: '#fff6d1',
          duration: 0.34,
        });
        sfx.swing(false);
        this.camera.shake = Math.max(this.camera.shake, 0.35);
        this.spawnParticles(this.player.x + Math.cos(angle) * 28, this.player.y + Math.sin(angle) * 28, accent, 16, 135);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Vanguard Strike${hits > 0 ? ` ×${hits}` : ''}!`, accent, 1.1);
        break;
      }
      case 'hv_wardens_rally': {
        const heal = [22, 34, 48][rank - 1];
        const dur = [10, 12, 14][rank - 1];
        applyBuff(dur);
        const effNow = this.getEffectiveStats();
        this.player.hp = Math.min(effNow.maxHp, this.player.hp + heal);
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 105,
          color: '#ffe066',
          secondaryColor: '#fff7d6',
          duration: 0.56,
        });
        sfx.levelUp();
        this.spawnParticles(this.player.x, this.player.y, '#ffe066', 22, 140);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Warden's Rally! (+${heal} HP)`, '#ffe066', 1.15);
        break;
      }
      case 'hv_flaming_bola': {
        const cnt = rank >= 2 ? 5 : 3;
        const spread = 0.24;
        const dmg = Math.round(Math.max(meleePower, rangedPower) * (rank >= 2 ? 1.45 : 1.15));
        for (let i = 0; i < cnt; i++) {
          const offset = (i - (cnt - 1) / 2) * spread;
          const a = angle + offset;
          this.projectiles.push({
            id: `bola_${Math.random()}`,
            kind: 'spell',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * 390,
            vy: Math.sin(a) * 390,
            damage: dmg,
            radius: 7,
            life: 0.72,
            maxLife: 0.72,
            color: '#f28b3c',
            element: 'fire',
            modifiers: ['piercing'],
            sprite: def.sprite,
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        hitArc(140, 0.85, Math.round(dmg * 0.35), { stagger: rank >= 2 ? 2.6 : 1.8, knock: 90 });
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 140,
          angle,
          halfArc: 0.85,
          color: '#f28b3c',
          secondaryColor: '#ffe066',
          duration: 0.32,
        });
        sfx.spell('fire');
        this.spawnFloatingText(this.player.x, this.player.y - 24, 'Ember Bola!', '#f29d38', 1.05);
        break;
      }
      case 'hv_beacon_of_hearth': {
        const healPct = rank >= 2 ? 0.58 : 0.38;
        const dur = rank >= 2 ? 13 : 10;
        applyBuff(dur);
        const effNow = this.getEffectiveStats();
        const heal = Math.round(effNow.maxHp * healPct);
        this.player.hp = Math.min(effNow.maxHp, this.player.hp + heal);
        this.player.stamina = this.character.stats.maxStamina;
        const hits = hitArc(165, Math.PI, Math.round(Math.max(meleePower, spellPower) * (rank >= 2 ? 2.4 : 1.85)), {
          isCrit: true,
          knock: 260,
          stagger: 2.2,
          bypassShield: true,
        });
        this.spawnSkillEffect({
          kind: 'beacon_zone',
          x: this.player.x,
          y: this.player.y,
          radius: 165,
          color: '#ffe066',
          duration: 3.6,
          expandSec: 0.35,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 165,
          color: '#ffe066',
          secondaryColor: '#fffbeb',
          duration: 0.65,
        });
        sfx.levelUp();
        this.camera.shake = Math.max(this.camera.shake, 0.7);
        this.spawnParticles(this.player.x, this.player.y, '#ffe066', 36, 200);
        this.spawnFloatingText(this.player.x, this.player.y - 28, `BEACON OF THE HEARTH! (+${heal} HP${hits > 0 ? ` · ×${hits}` : ''})`, '#fff3b0', 1.25);
        break;
      }

      // ── Dreadknight Commander ──────────────────────────────────────────────
      case 'dk_crimson_cleave': {
        const mult = [1.55, 1.85, 2.2][rank - 1];
        const hits = hitArc(94, 1.75, Math.round(meleePower * mult), {
          knock: 200,
          stagger: 0.9,
          armorBreaker: true,
          lifesteal: talent.lifestealPct,
        });
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 94,
          angle,
          halfArc: 1.75,
          color: '#e04f47',
          secondaryColor: '#ffd4cc',
          duration: 0.36,
        });
        sfx.swing(false);
        this.camera.shake = Math.max(this.camera.shake, 0.45);
        this.spawnParticles(this.player.x + Math.cos(angle) * 32, this.player.y + Math.sin(angle) * 32, '#e04f47', 18, 150);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Crimson Cleave${hits > 0 ? ` ×${hits}` : ''}!`, '#ff6b6b', 1.15);
        break;
      }
      case 'dk_warlords_charge': {
        const mult = [1.4, 1.75, 2.1][rank - 1];
        const stun = [1.2, 1.6, 2.0][rank - 1];
        const startX = this.player.x;
        const startY = this.player.y;
        const dist = 108;
        for (let s = 0; s < 5; s++) {
          this.tryMoveEntity(this.player, Math.cos(angle) * (dist / 5), Math.sin(angle) * (dist / 5), 10);
        }
        this.player.dodgeIframes = Math.max(this.player.dodgeIframes, 0.45);
        const hits = hitArc(82, Math.PI, Math.round(meleePower * mult), {
          knock: 230,
          stagger: stun,
          armorBreaker: true,
          lifesteal: talent.lifestealPct,
        });
        this.spawnSkillEffect({
          kind: 'dash_trail',
          x: startX,
          y: startY,
          toX: this.player.x,
          toY: this.player.y,
          radius: 20,
          color: '#f28735',
          secondaryColor: '#e04f47',
          duration: 0.38,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 82,
          color: '#f28735',
          secondaryColor: '#ffe066',
          duration: 0.42,
        });
        sfx.swing(false);
        this.camera.shake = Math.max(this.camera.shake, 0.55);
        this.spawnParticles(this.player.x, this.player.y, '#f28735', 22, 165);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Warlord's Charge${hits > 0 ? ` ×${hits}` : ''}!`, '#f59f56', 1.15);
        break;
      }
      case 'dk_dread_warcry': {
        const dur = rank >= 2 ? 13 : 10;
        applyBuff(dur);
        const hits = hitArc(165, Math.PI, Math.round(meleePower * 0.55), {
          knock: 200,
          stagger: rank >= 2 ? 2.3 : 1.6,
          bypassShield: true,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 165,
          color: '#e0574d',
          secondaryColor: '#ffaaa5',
          duration: 0.58,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 118,
          color: '#ff8a75',
          secondaryColor: '#ffe066',
          duration: 0.42,
        });
        sfx.levelUp();
        this.camera.shake = Math.max(this.camera.shake, 0.5);
        this.spawnParticles(this.player.x, this.player.y, '#e0574d', 26, 170);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Dread Warcry! (${hits} rattled)`, '#ff7b73', 1.2);
        break;
      }
      case 'dk_ashen_guillotine': {
        const mult = rank >= 2 ? 3.55 : 2.75;
        const drain = rank >= 2 ? 0.24 : 0.16;
        const hits = hitArc(128, Math.PI, Math.round(meleePower * mult), {
          isCrit: true,
          knock: 260,
          stagger: 1.8,
          armorBreaker: true,
          bypassShield: true,
          lifesteal: drain + talent.lifestealPct,
        });
        this.spawnSkillEffect({
          kind: 'scorch_zone',
          x: this.player.x,
          y: this.player.y,
          radius: 128,
          color: '#ff4d4d',
          duration: 2.2,
          expandSec: 0.22,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 128,
          color: '#ff4d4d',
          secondaryColor: '#ffd059',
          duration: 0.5,
        });
        this.spawnSkillEffect({
          kind: 'cross_slash',
          x: this.player.x,
          y: this.player.y,
          radius: 112,
          angle,
          color: '#ff4d4d',
          secondaryColor: '#ffd059',
          duration: 0.42,
        });
        sfx.spell('fire');
        this.camera.shake = Math.max(this.camera.shake, 0.85);
        this.spawnParticles(this.player.x, this.player.y, '#ff4d4d', 36, 220);
        this.spawnParticles(this.player.x, this.player.y, '#ffd059', 20, 180);
        this.spawnFloatingText(this.player.x, this.player.y - 28, `ASHEN GUILLOTINE${hits > 0 ? ` ×${hits}` : ''}!`, '#ffd059', 1.3);
        break;
      }

      // ── Nightblade Assassin ────────────────────────────────────────────────
      case 'nb_eviscerate': {
        const mult = [1.65, 2.0, 2.35][rank - 1];
        const startX = this.player.x;
        const startY = this.player.y;
        for (let s = 0; s < 3; s++) {
          this.tryMoveEntity(this.player, Math.cos(angle) * 20, Math.sin(angle) * 20, 10);
        }
        this.player.dodgeIframes = Math.max(this.player.dodgeIframes, 0.25);
        const guaranteedCrit = this.player.stealthing;
        const critM = guaranteedCrit ? 1.55 + talent.critMultBonus : 1;
        const hits = hitArc(76, 1.15, Math.round(meleePower * mult * (1 + talent.poisonMeleeBonus) * critM), {
          isCrit: guaranteedCrit || Math.random() < talent.critChance + 0.25,
          knock: 100,
          stagger: 0.75,
          bypassShield: true,
        });
        this.spawnSkillEffect({
          kind: 'dash_trail',
          x: startX,
          y: startY,
          toX: this.player.x,
          toY: this.player.y,
          radius: 14,
          color: '#a855f7',
          secondaryColor: '#e9d5ff',
          duration: 0.26,
        });
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 76,
          angle,
          halfArc: 1.15,
          color: '#c084fc',
          secondaryColor: '#f5d0fe',
          duration: 0.28,
        });
        this.spawnSkillEffect({
          kind: 'cross_slash',
          x: this.player.x + Math.cos(angle) * 34,
          y: this.player.y + Math.sin(angle) * 34,
          radius: 26,
          angle,
          color: '#c084fc',
          secondaryColor: '#ffffff',
          duration: 0.26,
        });
        sfx.swing(true);
        this.spawnParticles(this.player.x + Math.cos(angle) * 24, this.player.y + Math.sin(angle) * 24, '#c084fc', 16, 145);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Eviscerate${hits > 0 ? ` ×${hits}` : ''}!`, '#d8b4fe', 1.15);
        break;
      }
      case 'nb_smoke_veil': {
        const dur = [6, 8, 10][rank - 1];
        const smokeRadius = 115;
        applyBuff(dur);
        if (this.character.activeMount === 'none') {
          this.player.stealthing = true;
        }
        this.player.dodgeIframes = Math.max(this.player.dodgeIframes, 0.45);
        hitArc(smokeRadius, Math.PI, Math.round(meleePower * 0.4), { stagger: 1.2, knock: 120, bypassShield: true });
        // Drop active hunt lock on enemies caught outside melee bump distance so vanishing works cleanly
        for (const en of this.enemies) {
          if (Math.hypot(en.x - this.player.x, en.y - this.player.y) > 32) {
            en.alertTimer = 0;
            if (en.aiState === 'hunt') en.aiState = 'patrol';
          }
        }
        // Literal billowing, expanding smoke cloud spanning exact 115px radius for the full duration
        this.spawnSkillEffect({
          kind: 'smoke_cloud',
          x: this.player.x,
          y: this.player.y,
          radius: smokeRadius,
          color: '#8c6bb1',
          secondaryColor: '#d8b4fe',
          duration: dur,
          expandSec: 0.48,
        });
        sfx.spell('shadow');
        this.spawnParticles(this.player.x, this.player.y, '#8c6bb1', 30, 145);
        this.spawnParticles(this.player.x, this.player.y, '#d8b4fe', 14, 110);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Smoke Veil (${dur}s)`, '#d8b4fe', 1.1);
        break;
      }
      case 'nb_fan_of_knives': {
        const cnt = rank >= 2 ? 12 : 8;
        const dmg = Math.round(meleePower * (rank >= 2 ? 1.3 : 1.0) * (1 + talent.poisonMeleeBonus));
        for (let i = 0; i < cnt; i++) {
          const a = angle + (Math.PI * 2 * i) / cnt;
          this.projectiles.push({
            id: `knf_${Math.random()}`,
            kind: 'crit_bolt',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 12,
            y: this.player.y + Math.sin(a) * 12,
            vx: Math.cos(a) * 470,
            vy: Math.sin(a) * 470,
            damage: dmg,
            radius: 5,
            life: 0.48,
            maxLife: 0.48,
            color: '#d09bf5',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 195,
          color: '#d09bf5',
          secondaryColor: '#faf5ff',
          duration: 0.34,
        });
        sfx.swing(true);
        this.spawnParticles(this.player.x, this.player.y, '#c084fc', 16, 150);
        this.spawnFloatingText(this.player.x, this.player.y - 24, `Fan of Knives (×${cnt})!`, '#e9d5ff', 1.1);
        break;
      }
      case 'nb_shadowstep_dance': {
        const mult = rank >= 2 ? 3.9 : 3.0;
        const dur = rank >= 2 ? 6 : 4;
        const originX = this.player.x;
        const originY = this.player.y;
        // Find nearest enemy up to 260px, prioritizing closest to cursor
        let target: Enemy | null = null;
        let bestScore = Infinity;
        for (const en of this.enemies) {
          const distP = Math.hypot(en.x - this.player.x, en.y - this.player.y);
          if (distP > 260) continue;
          const distM = Math.hypot(en.x - worldX, en.y - worldY);
          const score = distM + distP * 0.25;
          if (score < bestScore) {
            bestScore = score;
            target = en;
          }
        }
        this.spawnParticles(originX, originY, '#6b21a8', 18, 120);
        this.spawnSkillEffect({
          kind: 'smoke_cloud',
          x: originX,
          y: originY,
          radius: 40,
          color: '#6b21a8',
          secondaryColor: '#c084fc',
          duration: 1.15,
          expandSec: 0.2,
        });
        if (target) {
          const look = target.lookAngle ?? (target.facing >= 0 ? 0 : Math.PI);
          const bx = target.x - Math.cos(look) * 26;
          const by = target.y - Math.sin(look) * 26;
          if (!this.collidesAt(bx, by, 10)) {
            this.player.x = bx;
            this.player.y = by;
          } else {
            const dx = target.x - this.player.x;
            const dy = target.y - this.player.y;
            this.tryMoveEntity(this.player, dx * 0.85, dy * 0.85, 10);
          }
          const dmg = Math.round(
            meleePower * mult * (1 + talent.poisonMeleeBonus) * (1 + talent.stealthOpeningBonus * 0.5)
          );
          target.staggerTimer = Math.max(target.staggerTimer, 1.5);
          this.damageEnemy(target, dmg, true, 0, 0, 'player', { bypassShield: true });
          this.spawnSkillEffect({
            kind: 'cross_slash',
            x: target.x,
            y: target.y,
            radius: 44,
            angle,
            color: '#e879f9',
            secondaryColor: '#ffffff',
            duration: 0.42,
          });
        } else {
          for (let s = 0; s < 5; s++) {
            this.tryMoveEntity(this.player, Math.cos(angle) * 24, Math.sin(angle) * 24, 10);
          }
        }
        this.spawnSkillEffect({
          kind: 'dash_trail',
          x: originX,
          y: originY,
          toX: this.player.x,
          toY: this.player.y,
          radius: 18,
          color: '#a855f7',
          secondaryColor: '#f0abfc',
          duration: 0.46,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 68,
          color: '#e879f9',
          secondaryColor: '#fae8ff',
          duration: 0.38,
        });
        applyBuff(dur);
        if (this.character.activeMount === 'none') this.player.stealthing = true;
        this.player.dodgeIframes = Math.max(this.player.dodgeIframes, 0.5);
        sfx.spell('shadow');
        this.camera.shake = Math.max(this.camera.shake, 0.6);
        this.spawnParticles(this.player.x, this.player.y, '#e9d5ff', 28, 170);
        this.spawnFloatingText(this.player.x, this.player.y - 28, target ? 'SHADOWSTEP EXECUTE!' : 'SHADOWSTEP!', '#f0abfc', 1.25);
        break;
      }

      // ── Gloomwood Marksman ─────────────────────────────────────────────────
      case 'gm_triple_volley': {
        const cnt = [3, 4, 5][rank - 1];
        const mult = [1.0, 1.15, 1.3][rank - 1];
        const dmg = Math.round(rangedPower * mult);
        const spd = 490 * talent.arrowVelocityMult;
        for (let i = 0; i < cnt; i++) {
          const offset = (i - (cnt - 1) / 2) * 0.14;
          const a = angle + offset;
          this.projectiles.push({
            id: `vol_${Math.random()}`,
            kind: 'crit_arrow',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            damage: dmg,
            radius: 4.5,
            life: 0.82,
            maxLife: 0.82,
            color: '#86efac',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 48,
          angle,
          halfArc: ((cnt - 1) * 0.14) / 2 + 0.18,
          color: '#4ade80',
          secondaryColor: '#dcfce7',
          duration: 0.24,
        });
        sfx.bowRelease();
        this.spawnFloatingText(this.player.x, this.player.y - 24, `Volley ×${cnt}!`, '#86efac', 1.08);
        break;
      }
      case 'gm_disengage_vault': {
        const mult = [1.25, 1.55, 1.9][rank - 1];
        const dur = [4, 5, 6][rank - 1];
        const startX = this.player.x;
        const startY = this.player.y;
        const backAng = angle + Math.PI;
        for (let s = 0; s < 5; s++) {
          this.tryMoveEntity(this.player, Math.cos(backAng) * 20, Math.sin(backAng) * 20, 10);
        }
        this.player.dodgeIframes = Math.max(this.player.dodgeIframes, 0.45);
        applyBuff(dur);
        const spd = 540 * talent.arrowVelocityMult;
        this.projectiles.push({
          id: `vlt_${Math.random()}`,
          kind: 'spell',
          owner: 'player',
          x: this.player.x + Math.cos(angle) * 14,
          y: this.player.y + Math.sin(angle) * 14,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          damage: Math.round(rangedPower * mult),
          radius: 6,
          life: 0.78,
          maxLife: 0.78,
          color: '#7dd3fc',
          element: 'frost',
          modifiers: ['piercing'],
          piercedIds: [],
          bouncesLeft: 0,
        });
        this.spawnSkillEffect({
          kind: 'dash_trail',
          x: startX,
          y: startY,
          toX: this.player.x,
          toY: this.player.y,
          radius: 16,
          color: '#7dd3fc',
          secondaryColor: '#86efac',
          duration: 0.38,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: startX,
          y: startY,
          radius: 56,
          color: '#7dd3fc',
          secondaryColor: '#e0f2fe',
          duration: 0.34,
        });
        sfx.bowRelease();
        this.spawnParticles(this.player.x, this.player.y, '#7dd3fc', 14, 120);
        this.spawnFloatingText(this.player.x, this.player.y - 24, 'Disengage Vault!', '#7dd3fc', 1.05);
        break;
      }
      case 'gm_snare_arrow': {
        const stag = rank >= 2 ? 3.2 : 2.2;
        const snareRadius = 95;
        const dmg = Math.round(rangedPower * (rank >= 2 ? 2.1 : 1.55));
        const spd = 500 * talent.arrowVelocityMult;
        for (const off of [-0.09, 0, 0.09]) {
          const a = angle + off;
          this.projectiles.push({
            id: `snr_${Math.random()}`,
            kind: 'bolt',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            damage: Math.round(dmg * 0.65),
            radius: 5.5,
            life: 0.8,
            maxLife: 0.8,
            color: '#4ade80',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        // Clamp snare zone cleanly to 280px max range along aim angle so visual ring matches hit check
        const rawDist = Math.hypot(worldX - this.player.x, worldY - this.player.y);
        const clampedDist = Math.min(280, Math.max(48, rawDist));
        const snareX = this.player.x + Math.cos(angle) * clampedDist;
        const snareY = this.player.y + Math.sin(angle) * clampedDist;
        this.spawnSkillEffect({
          kind: 'snare_zone',
          x: snareX,
          y: snareY,
          radius: snareRadius,
          color: '#4ade80',
          duration: stag,
          expandSec: 0.25,
        });
        let pinned = 0;
        for (const en of this.enemies) {
          const d = Math.hypot(en.x - snareX, en.y - snareY);
          const dp = Math.hypot(en.x - this.player.x, en.y - this.player.y);
          if (d <= snareRadius || dp <= 125) {
            en.staggerTimer = Math.max(en.staggerTimer, stag);
            this.spawnParticles(en.x, en.y, '#4ade80', 8, 75);
            pinned++;
          }
        }
        this.spawnParticles(snareX, snareY, '#4ade80', 14, 90);
        sfx.bowRelease();
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Briar Snare${pinned > 0 ? ` (${pinned} pinned)` : ''}!`, '#6ee7b7', 1.1);
        break;
      }
      case 'gm_gloomwood_rain': {
        const cnt = rank >= 2 ? 14 : 10;
        const mult = rank >= 2 ? 1.7 : 1.35;
        const dmg = Math.round(rangedPower * mult);
        const spd = 540 * talent.arrowVelocityMult;
        for (let i = 0; i < cnt; i++) {
          const offset = (i - (cnt - 1) / 2) * 0.095;
          const a = angle + offset;
          this.projectiles.push({
            id: `rain_${Math.random()}`,
            kind: 'crit_arrow',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * (spd + (i % 3) * 35),
            vy: Math.sin(a) * (spd + (i % 3) * 35),
            damage: dmg,
            radius: 5,
            life: 0.9,
            maxLife: 0.9,
            color: '#ffe066',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 78,
          angle,
          halfArc: ((cnt - 1) * 0.095) / 2 + 0.16,
          color: '#ffe066',
          secondaryColor: '#86efac',
          duration: 0.36,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 90,
          color: '#ffe066',
          secondaryColor: '#fef9c3',
          duration: 0.38,
        });
        sfx.bowRelease();
        this.camera.shake = Math.max(this.camera.shake, 0.5);
        this.spawnParticles(this.player.x + Math.cos(angle) * 24, this.player.y + Math.sin(angle) * 24, '#ffe066', 24, 175);
        this.spawnFloatingText(this.player.x, this.player.y - 28, `GLOOMWOOD RAIN ×${cnt}!`, '#ffe066', 1.25);
        break;
      }

      // ── Archon of Ash ──────────────────────────────────────────────────────
      case 'aa_pyroblast': {
        const mult = [2.0, 2.45, 2.95][rank - 1];
        const dmg = Math.round(spellPower * mult);
        this.projectiles.push({
          id: `pyro_${Math.random()}`,
          kind: 'spell',
          owner: 'player',
          x: this.player.x + Math.cos(angle) * 16,
          y: this.player.y + Math.sin(angle) * 16,
          vx: Math.cos(angle) * 340,
          vy: Math.sin(angle) * 340,
          damage: dmg,
          radius: 13,
          life: 1.05,
          maxLife: 1.05,
          color: '#ff7b29',
          element: 'fire',
          modifiers: ['piercing'],
          sprite: def.sprite,
          piercedIds: [],
          bouncesLeft: 0,
        });
        for (let i = 0; i < rank; i++) {
          const off = (i - (rank - 1) / 2) * 0.22;
          const a = angle + off;
          this.projectiles.push({
            id: `pyros_${Math.random()}`,
            kind: 'spell',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 12,
            y: this.player.y + Math.sin(a) * 12,
            vx: Math.cos(a) * 410,
            vy: Math.sin(a) * 410,
            damage: Math.round(dmg * 0.35),
            radius: 6,
            life: 0.72,
            maxLife: 0.72,
            color: '#ffe066',
            element: 'fire',
            piercedIds: [],
            bouncesLeft: 1,
          });
        }
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x + Math.cos(angle) * 18,
          y: this.player.y + Math.sin(angle) * 18,
          radius: 54,
          color: '#ff7b29',
          secondaryColor: '#ffe066',
          duration: 0.32,
        });
        sfx.spell('fire');
        this.camera.shake = Math.max(this.camera.shake, 0.38);
        this.spawnParticles(this.player.x + Math.cos(angle) * 18, this.player.y + Math.sin(angle) * 18, '#ff7b29', 16, 130);
        this.spawnFloatingText(this.player.x, this.player.y - 26, 'PYROBLAST!', '#ff9f43', 1.15);
        break;
      }
      case 'aa_frost_nova': {
        const stun = [1.8, 2.3, 2.8][rank - 1];
        const novaRadius = 140;
        const shards = [8, 10, 12][rank - 1];
        const dmg = Math.round(spellPower * (0.95 + rank * 0.2));
        const hits = hitArc(novaRadius, Math.PI, dmg, { stagger: stun, knock: 150, bypassShield: true });
        for (let i = 0; i < shards; i++) {
          const a = (Math.PI * 2 * i) / shards;
          this.projectiles.push({
            id: `fnv_${Math.random()}`,
            kind: 'spell',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            damage: Math.round(dmg * 0.6),
            radius: 6,
            life: 0.55,
            maxLife: 0.55,
            color: '#7dd3fc',
            element: 'frost',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        this.spawnSkillEffect({
          kind: 'frost_zone',
          x: this.player.x,
          y: this.player.y,
          radius: novaRadius,
          color: '#7dd3fc',
          duration: stun,
          expandSec: 0.24,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: novaRadius,
          color: '#7dd3fc',
          secondaryColor: '#f0f9ff',
          duration: 0.45,
        });
        sfx.spell('frost');
        this.camera.shake = Math.max(this.camera.shake, 0.4);
        this.spawnParticles(this.player.x, this.player.y, '#bae6fd', 26, 175);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Frost Nova${hits > 0 ? ` (${hits} frozen)` : ''}!`, '#7dd3fc', 1.15);
        break;
      }
      case 'aa_arcane_aegis': {
        const dur = rank >= 2 ? 13 : 10;
        applyBuff(dur);
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 78,
          color: '#5ec2f2',
          secondaryColor: '#e0f2fe',
          duration: 0.48,
        });
        sfx.spell('holy');
        this.spawnParticles(this.player.x, this.player.y, '#7dd3fc', 24, 130);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Arcane Aegis (${dur}s)`, '#93c5fd', 1.15);
        break;
      }
      case 'aa_cataclysm_of_ash': {
        const bolts = rank >= 2 ? 16 : 12;
        const orbs = rank >= 2 ? 6 : 4;
        const dmg = Math.round(spellPower * (rank >= 2 ? 2.1 : 1.55));
        for (let i = 0; i < bolts; i++) {
          const a = (Math.PI * 2 * i) / bolts;
          this.projectiles.push({
            id: `cat_${Math.random()}`,
            kind: 'spell',
            owner: 'player',
            x: this.player.x + Math.cos(a) * 16,
            y: this.player.y + Math.sin(a) * 16,
            vx: Math.cos(a) * 370,
            vy: Math.sin(a) * 370,
            damage: dmg,
            radius: 9,
            life: 0.85,
            maxLife: 0.85,
            color: i % 2 === 0 ? '#ff6b2b' : '#ffe066',
            element: 'fire',
            modifiers: ['piercing'],
            sprite: def.sprite,
            piercedIds: [],
            bouncesLeft: 0,
          });
        }
        for (let i = 0; i < orbs; i++) {
          this.projectiles.push({
            id: `cato_${Math.random()}`,
            kind: 'spell',
            owner: 'player',
            x: this.player.x,
            y: this.player.y,
            vx: 0,
            vy: 0,
            damage: Math.round(dmg * 0.75),
            radius: 8,
            life: 4.5,
            maxLife: 4.5,
            color: '#d8b4fe',
            element: 'fire',
            modifiers: ['piercing'],
            piercedIds: [],
            bouncesLeft: 0,
            orbitAngle: (Math.PI * 2 * i) / orbs,
            orbitRadius: 56,
          });
        }
        this.spawnSkillEffect({
          kind: 'scorch_zone',
          x: this.player.x,
          y: this.player.y,
          radius: 175,
          color: '#ff6b2b',
          duration: 4.2,
          expandSec: 0.36,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 190,
          color: '#ff6b2b',
          secondaryColor: '#ffe066',
          duration: 0.65,
        });
        sfx.spell('fire');
        this.camera.shake = Math.max(this.camera.shake, 0.9);
        this.spawnParticles(this.player.x, this.player.y, '#ff6b2b', 40, 220);
        this.spawnFloatingText(this.player.x, this.player.y - 28, 'CATACLYSM OF ASH!', '#ffe066', 1.3);
        break;
      }

      // ── Ironclad Bulwark ───────────────────────────────────────────────────
      case 'ib_shield_slam': {
        const defScale = [1.4, 1.9, 2.5][rank - 1];
        const stun = [1.4, 1.8, 2.2][rank - 1];
        const startX = this.player.x;
        const startY = this.player.y;
        for (let s = 0; s < 3; s++) {
          this.tryMoveEntity(this.player, Math.cos(angle) * 14, Math.sin(angle) * 14, 10);
        }
        const dmg = Math.round((activeWep?.damage ?? 16) + eff.defense * defScale);
        const hits = hitArc(84, 1.35, dmg, { knock: 240, stagger: stun, armorBreaker: true });
        this.spawnSkillEffect({
          kind: 'dash_trail',
          x: startX,
          y: startY,
          toX: this.player.x,
          toY: this.player.y,
          radius: 14,
          color: '#7eb2e8',
          secondaryColor: '#dbeafe',
          duration: 0.28,
        });
        this.spawnSkillEffect({
          kind: 'slash_arc',
          x: this.player.x,
          y: this.player.y,
          radius: 84,
          angle,
          halfArc: 1.35,
          color: '#93c5fd',
          secondaryColor: '#f8fafc',
          duration: 0.34,
        });
        sfx.block();
        this.camera.shake = Math.max(this.camera.shake, 0.45);
        this.spawnParticles(this.player.x + Math.cos(angle) * 26, this.player.y + Math.sin(angle) * 26, '#93c5fd', 18, 145);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Shield Slam${hits > 0 ? ` ×${hits}` : ''}!`, '#93c5fd', 1.15);
        break;
      }
      case 'ib_aegis_wall': {
        const heal = [18, 30, 44][rank - 1];
        const dur = [8, 10, 12][rank - 1];
        applyBuff(dur);
        const effNow = this.getEffectiveStats();
        this.player.hp = Math.min(effNow.maxHp, this.player.hp + heal);
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 86,
          color: '#93c5fd',
          secondaryColor: '#eff6ff',
          duration: 0.5,
        });
        sfx.parry();
        this.spawnParticles(this.player.x, this.player.y, '#93c5fd', 22, 130);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Aegis Wall! (+${heal} HP)`, '#bae6fd', 1.15);
        break;
      }
      case 'ib_groundbreaker': {
        const rad = rank >= 2 ? 160 : 130;
        const stun = rank >= 2 ? 2.8 : 2.0;
        const dmg = Math.round(meleePower * 0.9 + eff.defense * (rank >= 2 ? 2.8 : 2.0));
        const hits = hitArc(rad, Math.PI, dmg, {
          knock: 260,
          stagger: stun,
          armorBreaker: true,
          bypassShield: true,
        });
        this.spawnSkillEffect({
          kind: 'quake_zone',
          x: this.player.x,
          y: this.player.y,
          radius: rad,
          color: '#e8bc5e',
          duration: Math.max(2.2, stun),
          expandSec: 0.22,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: rad,
          color: '#e8bc5e',
          secondaryColor: '#fef3c7',
          duration: 0.52,
        });
        sfx.block();
        this.camera.shake = Math.max(this.camera.shake, 0.72);
        this.spawnParticles(this.player.x, this.player.y, '#e8bc5e', 30, 190);
        this.spawnFloatingText(this.player.x, this.player.y - 26, `Groundbreaker${hits > 0 ? ` ×${hits}` : ''}!`, '#fde68a', 1.2);
        break;
      }
      case 'ib_indomitable_citadel': {
        const healPct = rank >= 2 ? 0.65 : 0.45;
        const dur = rank >= 2 ? 13 : 10;
        applyBuff(dur);
        const effNow = this.getEffectiveStats();
        const heal = Math.round(effNow.maxHp * healPct);
        this.player.hp = Math.min(effNow.maxHp, this.player.hp + heal);
        const hits = hitArc(160, Math.PI, Math.round(effNow.defense * (rank >= 2 ? 2.2 : 1.6)), {
          knock: 300,
          stagger: 2.2,
          bypassShield: true,
        });
        this.spawnSkillEffect({
          kind: 'beacon_zone',
          x: this.player.x,
          y: this.player.y,
          radius: 160,
          color: '#ffe066',
          duration: 3.4,
          expandSec: 0.3,
        });
        this.spawnSkillEffect({
          kind: 'shockwave',
          x: this.player.x,
          y: this.player.y,
          radius: 160,
          color: '#93c5fd',
          secondaryColor: '#ffe066',
          duration: 0.62,
        });
        sfx.levelUp();
        this.camera.shake = Math.max(this.camera.shake, 0.8);
        this.spawnParticles(this.player.x, this.player.y, '#ffe066', 34, 195);
        this.spawnParticles(this.player.x, this.player.y, '#93c5fd', 22, 160);
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 28,
          `INDOMITABLE CITADEL! (+${heal} HP${hits > 0 ? ` · ×${hits}` : ''})`,
          '#fff3b0',
          1.25
        );
        break;
      }
      default:
        break;
    }

    this.emitHud();
    return true;
  }

  public getPlayerLanguageFluency(langId: LanguageId): number {
    this.character.languages = normalizeLanguageMap(this.character.race, this.character.languages);
    return Math.max(0, Math.min(100, Math.round(this.character.languages[langId] ?? 0)));
  }

  public learnLanguage(langId: LanguageId, delta: number, sourceLabel?: string): { newFluency: number; gained: number } {
    this.character.languages = normalizeLanguageMap(this.character.race, this.character.languages);
    const prev = this.character.languages[langId] ?? 0;
    const next = Math.max(0, Math.min(100, Math.round(prev + Math.max(0, delta))));
    this.character.languages[langId] = next;
    const gained = next - prev;
    if (gained > 0) {
      const meta = LANGUAGE_META[langId];
      const tier = getComprehensionTier(next);
      this.addXp(Math.max(8, Math.round(gained * 0.9)));
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 26,
        `${meta.shortName} ${next}% (+${gained}%)`,
        tier.color,
        1.05
      );
      if (
        (prev < 25 && next >= 25) ||
        (prev < 50 && next >= 50) ||
        (prev < 85 && next >= 85) ||
        (prev < 100 && next >= 100)
      ) {
        this.callbacks.onChronicle(
          `${meta.name} (${next}%)`,
          `Reached ${tier.label} comprehension in ${meta.name}${sourceLabel ? ` via ${sourceLabel}` : ''}!`,
          'system'
        );
      }
      this.emitHud();
    }
    return { newFluency: next, gained };
  }

  /**
   * Study a language phrasebook, illustrated primer, or master grammar tome from the player's inventory.
   * Respects the book's tier mastery cap (50% / 85% / 100%) and adds Prepared Practice charges (+50% boost when practicing with NPCs!).
   */
  public studyLanguageItem(itemId: string): {
    ok: boolean;
    message: string;
    languageId?: LanguageId;
    newFluency?: number;
    gained?: number;
    chargesAdded?: number;
    totalCharges?: number;
  } {
    const book = getLanguageStudyItemMeta(itemId);
    if (!book) return { ok: false, message: 'Not a language study book.' };
    if (this.getItemCount(itemId) < 1) {
      return { ok: false, message: `You do not have ${book.name} in your pack.` };
    }
    const langMeta = LANGUAGE_META[book.languageId];
    const curFluency = this.getPlayerLanguageFluency(book.languageId);
    if (!this.character.languageStudyCharges) this.character.languageStudyCharges = {};
    const curCharges = Math.max(0, Math.min(3, this.character.languageStudyCharges[book.languageId] ?? 0));

    if (curFluency >= 100) {
      return { ok: false, message: `Already 100% fluent in ${langMeta.name}!` };
    }
    const cappedGain = Math.max(0, Math.min(book.fluencyGain, book.maxFluency - curFluency));
    const nextCharges = Math.min(3, curCharges + book.studyCharges);
    const chargesAdded = nextCharges - curCharges;

    if (cappedGain <= 0 && chargesAdded <= 0) {
      const nextHint =
        book.tier === 'phrasebook'
          ? `Seek an Illustrated Primer (${langMeta.primerName}) to study past ${book.maxFluency}%.`
          : `Seek a Master ${langMeta.shortName} Tome to study past ${book.maxFluency}%.`;
      return {
        ok: false,
        message: `You've outgrown ${book.name} (cap ${book.maxFluency}%). ${nextHint}`,
      };
    }

    if (!this.consumeItem(itemId, 1)) {
      return { ok: false, message: `Could not read ${book.name}.` };
    }
    const learned = cappedGain > 0 ? this.learnLanguage(book.languageId, cappedGain, book.name) : { newFluency: curFluency, gained: 0 };
    this.character.languageStudyCharges = {
      ...(this.character.languageStudyCharges ?? {}),
      [book.languageId]: nextCharges,
    };
    this.characterRevision += 1;
    sfx.levelUp();

    const prepNote = chargesAdded > 0 ? ` · +${chargesAdded} Prepared Practice (+50% NPC practice)` : '';
    const capNote =
      learned.newFluency >= book.maxFluency && book.maxFluency < 100
        ? ` (reached ${book.tierLabel} cap ${book.maxFluency}%)`
        : '';
    const msg =
      learned.gained > 0
        ? `Studied ${book.name}: ${langMeta.shortName} +${learned.gained}% → ${learned.newFluency}%${capNote}${prepNote}.`
        : `Reviewed ${book.name} for NPC practice prep (+${chargesAdded} Prepared Practice; at ${book.maxFluency}% book cap).`;
    this.callbacks.onChronicle('Language Study', msg, 'system');
    this.callbacks.onSaveProgress?.();
    this.emitHud();
    return {
      ok: true,
      message: msg,
      languageId: book.languageId,
      newFluency: learned.newFluency,
      gained: learned.gained,
      chargesAdded,
      totalCharges: nextCharges,
    };
  }

  /**
   * Once-per-day reflective self-study review from the Journal Study Desk.
   * Ensures travelers and wild animals can always study slowly even without coin.
   */
  public reviewLanguageNotes(langId: LanguageId): {
    ok: boolean;
    message: string;
    newFluency: number;
    gained: number;
    totalCharges: number;
  } {
    const langMeta = LANGUAGE_META[langId];
    const curFluency = this.getPlayerLanguageFluency(langId);
    if (!this.character.languageStudyLastDay) this.character.languageStudyLastDay = {};
    if (!this.character.languageStudyCharges) this.character.languageStudyCharges = {};
    const curCharges = Math.max(0, Math.min(3, this.character.languageStudyCharges[langId] ?? 0));

    if (curFluency >= 100) {
      return { ok: false, message: `Already fluent in ${langMeta.name}!`, newFluency: 100, gained: 0, totalCharges: curCharges };
    }
    if (this.character.languageStudyLastDay[langId] === this.worldSave.day) {
      return {
        ok: false,
        message: `You already drilled ${langMeta.shortName} notes today (Day ${this.worldSave.day}). Return tomorrow or read a book!`,
        newFluency: curFluency,
        gained: 0,
        totalCharges: curCharges,
      };
    }
    const ownsBook = this.character.inventory.some((it) => {
      const m = getLanguageStudyItemMeta(it.id);
      return m?.languageId === langId && it.count > 0;
    });
    const isAnimal = this.isAnimalPlayer();
    const maxCap = isAnimal ? 85 : ownsBook ? 65 : 35;
    const rawGain = isAnimal ? 6 : ownsBook ? 6 : 4;
    const gain = Math.max(0, Math.min(rawGain, maxCap - curFluency));
    this.character.languageStudyLastDay[langId] = this.worldSave.day;
    const nextCharges = Math.min(3, curCharges + 1);
    this.character.languageStudyCharges[langId] = nextCharges;
    const res = gain > 0 ? this.learnLanguage(langId, gain, 'self-study notes') : { newFluency: curFluency, gained: 0 };
    sfx.build();
    const message =
      res.gained > 0
        ? `Drilled ${langMeta.name} (${res.gained > 0 ? `+${res.gained}% → ${res.newFluency}%` : `${res.newFluency}%`}) & gained +1 Prepared Practice!`
        : `Refreshed ${langMeta.name} pronunciation (+1 Prepared Practice; carry a book or practice with natives to pass ${maxCap}%).`;
    this.emitHud();
    return {
      ok: true,
      message,
      newFluency: res.newFluency,
      gained: res.gained,
      totalCharges: nextCharges,
    };
  }

  /**
   * Practice spoken dialogue directly with a native-speaking NPC.
   * Consumes 1 Prepared Study charge (if earned from reading a book) for a +50% fluency bonus!
   */
  public practiceLanguageWithNpc(npc: WorldNPC): {
    languageId: LanguageId;
    newFluency: number;
    gained: number;
    usedStudyCharge: boolean;
    remainingCharges: number;
  } {
    const langId = getNpcSpokenLanguage(npc);
    const curFluency = this.getPlayerLanguageFluency(langId);
    if (!this.character.languageStudyCharges) this.character.languageStudyCharges = {};
    const curCharges = Math.max(0, this.character.languageStudyCharges[langId] ?? 0);
    const usedStudyCharge = curCharges > 0 && curFluency < 100;
    const delta = getPracticeFluencyGain(curFluency, usedStudyCharge);
    if (usedStudyCharge) {
      this.character.languageStudyCharges[langId] = Math.max(0, curCharges - 1);
    }
    const learned = this.learnLanguage(
      langId,
      delta,
      usedStudyCharge ? `prepared practice with ${npc.name}` : `practicing with ${npc.name}`
    );
    return {
      languageId: langId,
      newFluency: learned.newFluency,
      gained: learned.gained,
      usedStudyCharge,
      remainingCharges: this.character.languageStudyCharges[langId] ?? 0,
    };
  }

  public adjustAnimalDualFavor(kingdomDelta: number, monsterDelta: number, reason?: string) {
    if (!this.isAnimalPlayer()) return;
    const cur = this.character.animalDualFavor ?? { kingdom: 10, monster: 10 };
    const nextKingdom = Math.max(0, Math.min(100, Math.round(cur.kingdom + kingdomDelta)));
    const nextMonster = Math.max(0, Math.min(100, Math.round(cur.monster + monsterDelta)));
    this.character.animalDualFavor = { kingdom: nextKingdom, monster: nextMonster };
    if (kingdomDelta !== 0) {
      this.character.factions.hearthwardens = Math.max(
        -25,
        Math.min(100, (this.character.factions.hearthwardens ?? 0) + Math.round(kingdomDelta * 0.5))
      );
    }
    if (monsterDelta !== 0) {
      this.character.factions.monster_horde = Math.max(
        -25,
        Math.min(100, (this.character.factions.monster_horde ?? 0) + Math.round(monsterDelta * 0.5))
      );
    }
    if (reason && (kingdomDelta !== 0 || monsterDelta !== 0)) {
      const parts: string[] = [];
      if (kingdomDelta !== 0) parts.push(`${kingdomDelta > 0 ? '+' : ''}${kingdomDelta} Kingdom`);
      if (monsterDelta !== 0) parts.push(`${monsterDelta > 0 ? '+' : ''}${monsterDelta} Wildborn`);
      this.callbacks.onChronicle('Animal Standing', `${reason} (${parts.join(' · ')})`, 'system');
    }
  }

  public addFirstFlameProgress(aspect: 'order' | 'instinct' | 'balance', amount = 1) {
    if (!this.character.firstFlameShards) {
      this.character.firstFlameShards = { order: 0, instinct: 0, balance: 0 };
    }
    const prev = this.character.firstFlameShards[aspect] ?? 0;
    const next = Math.max(0, Math.min(3, prev + amount));
    this.character.firstFlameShards[aspect] = next;
    if (next > prev) {
      const meta = FIRST_FLAME_ASPECTS[aspect];
      this.callbacks.onChronicle(
        `First Flame · ${meta.name}`,
        `Attuned ${meta.name} Resonance (${next}/3) — ${meta.summary}`,
        'god'
      );
    }
  }

  private ensureWorldConsequences(): WorldConsequences {
    if (!this.worldSave.consequences) {
      this.worldSave.consequences = createDefaultWorldConsequences();
    }
    const c = this.worldSave.consequences;
    if (!c.worldBalance) c.worldBalance = createDefaultWorldBalance();
    if (!Array.isArray(c.worldFlags)) c.worldFlags = [];
    if (!Array.isArray(c.choiceHistory)) c.choiceHistory = [];
    if (!c.defendedTownKills || typeof c.defendedTownKills !== 'object') c.defendedTownKills = {};
    if (!c.defendedTownEvents || typeof c.defendedTownEvents !== 'object') c.defendedTownEvents = {};
    if (!Array.isArray(c.decreeAwardedTowns)) c.decreeAwardedTowns = [];
    return c;
  }

  public resolveThreefoldEnding(endingId: ThreefoldEndingId): { ok: boolean; message: string } {
    if ((this.worldSave.demonKingDefeatedCount ?? 0) < 1) {
      return { ok: false, message: 'Overcome Demon King Malgorth in the Ashen Marches (or via the Sovereign’s Warhorn) first.' };
    }
    const meta = THREEFOLD_ENDINGS[endingId];
    if (!meta) return { ok: false, message: 'Unknown ending.' };
    const conseq = this.ensureWorldConsequences();
    conseq.swornPath = endingId;
    conseq.postEndingDay = this.worldSave.day;
    this.worldSave.threefoldEnding = endingId;
    this.character.threefoldEnding = endingId;
    this.character.title = meta.rewardTitle;

    if (endingId === 'age_of_civilization') {
      this.character.factions.hearthwardens = (this.character.factions.hearthwardens ?? 0) + 35;
      this.character.factions.dawnblade = (this.character.factions.dawnblade ?? 0) + 35;
      this.character.factions.guild = (this.character.factions.guild ?? 0) + 25;
      this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) - 20;
    } else if (endingId === 'age_of_wildborn') {
      this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) + 45;
      this.character.factions.verdant_circle = (this.character.factions.verdant_circle ?? 0) + 25;
      this.character.factions.hearthwardens = (this.character.factions.hearthwardens ?? 0) - 15;
    } else {
      this.character.factions.hearthwardens = (this.character.factions.hearthwardens ?? 0) + 25;
      this.character.factions.monster_horde = (this.character.factions.monster_horde ?? 0) + 25;
      this.character.factions.verdant_circle = (this.character.factions.verdant_circle ?? 0) + 35;
      this.character.factions.arcane_collegium = (this.character.factions.arcane_collegium ?? 0) + 25;
    }

    const postWorld = getPostEndingWorldState(endingId, conseq);
    this.addXp(350);
    sfx.levelUp();
    this.spawnParticles(this.player.x, this.player.y, meta.accentColor, 34, 170);
    this.spawnFloatingText(this.player.x, this.player.y - 34, postWorld.headline, meta.accentColor, 1.4);
    this.callbacks.onChronicle(
      postWorld.headline,
      `${meta.subtitle}: ${postWorld.worldSummary} Earned title "${meta.rewardTitle}".`,
      'god'
    );
    this.emitHud();
    return { ok: true, message: `${postWorld.headline} inaugurated! The living world now answers your choice.` };
  }

  // ============================================================================
  // STRUCTURE DEMOLITION / DECONSTRUCTION & SALVAGE
  // ============================================================================

  public setDemolishMode(enabled: boolean) {
    if (enabled && this.isAnimalPlayer()) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Wild beasts cannot dismantle structures.', '#e8a86b', 0.9);
      return;
    }
    this.demolishMode = enabled;
    this.emitHud();
  }

  private isGeneratedVillageInteriorId(zid: string): boolean {
    return (
      zid.startsWith('smithy_') ||
      zid.startsWith('hall_') ||
      zid.startsWith('inn_') ||
      zid.startsWith('mill_') ||
      zid.startsWith('bakery_') ||
      zid.startsWith('storehouse_') ||
      zid.startsWith('apothecary_') ||
      zid.startsWith('butchery_') ||
      zid.startsWith('fishery_') ||
      zid.startsWith('tavern_') ||
      zid.startsWith('brewery_') ||
      zid.startsWith('cottage_')
    );
  }

  public isTilePlayerBuilt(tx: number, ty: number): boolean {
    const key = `${tx},${ty}`;
    if (this.currentZone.kind === 'dungeon') return false;
    if (this.currentZone.kind === 'interior') {
      const fm = this.getActiveFloorMap();
      if (!fm || tx <= 0 || ty <= 0 || tx >= fm.width - 1 || ty >= fm.height - 1) return false;
      if (fm.playerPlacedTiles?.includes(key)) return true;
      if (this.isGeneratedVillageInteriorId(this.currentZone.id)) return false;
      const deededAway = this.buildings.some(
        (b) =>
          (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
          Math.hypot(b.anchorTx - this.currentZone.returnTx, b.anchorTy - this.currentZone.returnTy) <= 8
      );
      return !deededAway;
    }

    const ov = this.tileOverrides.get(key);
    if (!ov || ov.playerBuilt === false) return false;
    const deededAway = this.buildings.some(
      (b) =>
        (b.mode === 'sold' || b.mode === 'rented' || b.mode === 'donated') &&
        Math.hypot(b.anchorTx - tx, b.anchorTy - ty) <= 6
    );
    return !deededAway;
  }

  public inspectDemolishTarget(tx: number, ty: number): {
    canDemolish: boolean;
    isPlayerBuilt: boolean;
    tile: TileType;
    label: string;
    salvage: SalvageDrop[];
    townName?: string;
    requiresShiftVandalize?: boolean;
    reason?: string;
  } {
    const tile = this.getTile(tx, ty);
    const label = getStructureDisplayName(tile);
    if (this.currentZone.kind === 'dungeon') {
      return { canDemolish: false, isPlayerBuilt: false, tile, label, salvage: [], reason: 'Cannot demolish inside dungeons.' };
    }
    const isPlayerBuilt = this.isTilePlayerBuilt(tx, ty);
    if (!isTileDemolishable(tile, isPlayerBuilt)) {
      return { canDemolish: false, isPlayerBuilt, tile, label, salvage: [], reason: `${label} cannot be demolished.` };
    }
    if (this.currentZone.kind === 'interior') {
      const fm = this.getActiveFloorMap();
      const baseFloor = fm?.floorTile ?? 'wood_floor';
      if (tile === baseFloor || tile === 'door' || tile === 'stairs_down' || tile === 'stairs_up') {
        return { canDemolish: false, isPlayerBuilt, tile, label, salvage: [], reason: 'Cannot demolish structural interior exit or base floor.' };
      }
      if (!isPlayerBuilt) {
        const jur = this.getSettlementJurisdictionAt(this.currentZone.returnTx, this.currentZone.returnTy);
        return {
          canDemolish: true,
          isPlayerBuilt: false,
          tile,
          label,
          salvage: [],
          townName: jur?.townName ?? this.currentZone.name,
          requiresShiftVandalize: true,
        };
      }
      return {
        canDemolish: true,
        isPlayerBuilt: true,
        tile,
        label,
        salvage: computeDemolishSalvage(tile, 1, true),
      };
    }

    const hpObj = this.tileHp.get(`${tx},${ty}`);
    const hpRatio = hpObj ? hpObj.hp / Math.max(1, hpObj.maxHp) : 1;
    if (isPlayerBuilt) {
      return {
        canDemolish: true,
        isPlayerBuilt: true,
        tile,
        label,
        salvage: computeDemolishSalvage(tile, hpRatio, true),
      };
    }

    const jur = this.getSettlementJurisdictionAt(tx, ty);
    return {
      canDemolish: true,
      isPlayerBuilt: false,
      tile,
      label,
      salvage: [],
      townName: jur?.townName ?? 'Settlement',
      requiresShiftVandalize: true,
    };
  }

  public demolishStructureAt(
    tx: number,
    ty: number,
    opts?: { allowVandalism?: boolean; ignoreRange?: boolean }
  ): { ok: boolean; message: string; salvaged?: SalvageDrop[]; crimeCommitted?: boolean } {
    if (this.isAnimalPlayer()) {
      return { ok: false, message: 'Wild animals cannot dismantle structures.' };
    }
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    if (!opts?.ignoreRange && Math.hypot(cx - this.player.x, cy - this.player.y) > 165) {
      this.spawnFloatingText(cx, cy - 10, 'Move closer to demolish', '#d6c29d', 0.85);
      return { ok: false, message: 'Move closer to demolish that structure.' };
    }

    const info = this.inspectDemolishTarget(tx, ty);
    if (!info.canDemolish) {
      this.spawnFloatingText(cx, cy - 10, info.reason ?? 'Cannot demolish', '#a89275', 0.82);
      return { ok: false, message: info.reason ?? 'Cannot demolish this tile.' };
    }

    if (!info.isPlayerBuilt && !opts?.allowVandalism) {
      const msg = `Belongs to ${info.townName ?? 'the town'} — Shift+Click to vandalize!`;
      this.spawnFloatingText(cx, cy - 14, msg, '#f29d38', 0.9);
      return { ok: false, message: msg };
    }

    const key = `${tx},${ty}`;
    const isStone =
      info.tile.includes('stone') ||
      info.tile.includes('brick') ||
      info.tile.includes('cobble') ||
      info.tile === 'smelter' ||
      info.tile === 'forge' ||
      info.tile === 'anvil' ||
      info.tile === 'mill' ||
      info.tile === 'bakery_oven' ||
      info.tile === 'mason_bench';

    if (this.currentZone.kind === 'interior') {
      const fm = this.getActiveFloorMap();
      if (!fm) return { ok: false, message: 'No active interior floor.' };
      if (isStorageContainerTile(info.tile)) {
        this.spillChestContainerAt(this.currentZone.id, this.currentZone.floor, tx, ty);
      }
      const restoreFloor: TileType = fm.floorTile ?? 'wood_floor';
      fm.tiles[ty * fm.width + tx] = restoreFloor;
      fm.playerModified = true;
      if (fm.playerPlacedTiles) {
        fm.playerPlacedTiles = fm.playerPlacedTiles.filter((k) => k !== key);
      }
    } else {
      const prevOv = this.tileOverrides.get(key);
      if (isStorageContainerTile(info.tile)) {
        this.spillChestContainerAt('overworld', 0, tx, ty);
      }
      if (info.tile === 'stronghold_banner') {
        this.strongholds = this.strongholds.filter((s) => !(s.tx === tx && s.ty === ty));
      }
      if (info.tile === 'profession_sign') {
        this.signLabels.delete(key);
      }
      if (info.tile === 'deed_sign') {
        this.buildings = this.buildings.filter((b) => !(b.signTx === tx && b.signTy === ty));
      }
      if (info.tile === 'tilled_soil' && this.crops.has(key)) {
        const crop = this.crops.get(key)!;
        this.crops.delete(key);
        this.callbacks.onSyncCrop?.(crop, true);
      }
      if (info.tile === 'apiary' && this.worldSave.apiaryReadyDay) {
        delete this.worldSave.apiaryReadyDay[key];
      }
      if (info.tile === 'hunting_trap' && this.worldSave.snareTrapReadyDay) {
        delete this.worldSave.snareTrapReadyDay[key];
      }
      this.tileHp.delete(key);

      if (info.isPlayerBuilt && prevOv?.replacedTile) {
        // Restore underlying player floor/path seamlessly!
        const under = prevOv.replacedTile;
        const underHp = STRUCTURE_HP[under] ?? 80;
        this.worldStore.setTile(tx, ty, under, underHp, underHp);
        const restoredOv: TileOverride = {
          tx,
          ty,
          tile: under,
          hp: underHp,
          maxHp: underHp,
          playerBuilt: true,
        };
        this.worldStore.overrides.set(key, restoredOv);
        this.tileOverrides.set(key, restoredOv);
        this.callbacks.onSyncTile?.(restoredOv);
      } else {
        if (!info.isPlayerBuilt && info.townName) {
          const maxHp = STRUCTURE_HP[info.tile] ?? 120;
          if (!this.breachedStructures.some((b) => b.tx === tx && b.ty === ty)) {
            this.breachedStructures.push({ tx, ty, tile: info.tile, maxHp, townName: info.townName });
          }
        }
        const restoredBase = this.worldStore.restoreBaseTile(tx, ty);
        this.tileOverrides.delete(key);
        this.callbacks.onSyncTile?.({ tx, ty, tile: restoredBase, playerBuilt: false });
      }
    }

    sfx.chopOrMine(isStone);
    this.spawnParticles(cx, cy, isStone ? '#a6abb8' : '#b88652', 12, 85);

    if (info.isPlayerBuilt) {
      let droppedToGround = false;
      for (const drop of info.salvage) {
        if (canFitItemInPack(this.character, drop.itemId)) {
          this.addItem(drop.itemId, drop.count);
        } else {
          this.spawnDrop(cx, cy, drop.itemId, drop.count);
          droppedToGround = true;
        }
      }
      const summary = formatSalvageSummary(info.salvage);
      this.spawnFloatingText(
        cx,
        cy - 14,
        info.salvage.length > 0 ? `Dismantled (${summary})` : `Cleared ${info.label}`,
        '#86e09c',
        0.95
      );
      this.emitHud();
      return {
        ok: true,
        message:
          info.salvage.length > 0
            ? `Dismantled ${info.label}. Reclaimed ${summary}${droppedToGround ? ' (excess dropped on ground)' : ''}.`
            : `Cleared ${info.label}.`,
        salvaged: info.salvage,
        crimeCommitted: false,
      };
    }

    // Intentional vandalism of non-player structure -> enforce town law!
    const refTx = this.currentZone.kind === 'interior' ? this.currentZone.returnTx : tx;
    const refTy = this.currentZone.kind === 'interior' ? this.currentZone.returnTy : ty;
    const jur = this.getSettlementJurisdictionAt(refTx, refTy);
    let crimeCommitted = false;
    if (jur) {
      const crimeRes = this.recordSettlementCrime(jur.townName, 'vandalism', {
        requireWitness: true,
        detail: `Destroyed ${info.label} in ${jur.townName}`,
      });
      crimeCommitted = crimeRes.recorded;
      if (crimeRes.recorded) {
        this.spawnFloatingText(
          cx,
          cy - 18,
          `Vandalism! +${formatCurrency(crimeRes.fineCopper)} bounty`,
          '#e05545',
          1.1
        );
      } else {
        this.spawnFloatingText(cx, cy - 14, `Wrecked ${info.label} (Unseen)`, '#d6a45c', 0.9);
      }
    } else {
      this.spawnFloatingText(cx, cy - 14, `Destroyed ${info.label}`, '#e09a5c', 0.9);
    }
    this.emitHud();
    return {
      ok: true,
      message: `Destroyed ${info.label}${crimeCommitted ? ` — witnessed as vandalism in ${jur?.townName}!` : '.'}`,
      salvaged: [],
      crimeCommitted,
    };
  }

  // ============================================================================
  // PER-SETTLEMENT LAWS, BOUNTIES, ENFORCEMENT & CONSEQUENCES
  // ============================================================================

  public ensureSettlementLawRecord(townName: string): SettlementLawRecord {
    if (!this.worldSave.settlementLawState) {
      this.worldSave.settlementLawState = {};
    }
    if (!this.worldSave.settlementLawState[townName]) {
      this.worldSave.settlementLawState[townName] = createEmptyLawRecord(townName);
    }
    return this.worldSave.settlementLawState[townName];
  }

  public getAllSettlementLawRecords(): Record<string, SettlementLawRecord> {
    return this.worldSave.settlementLawState ?? {};
  }

  public getSettlementJurisdictionAt(
    tx: number,
    ty: number
  ): { townName: string; tx: number; ty: number; charter: SettlementLawCharter; isMonster: boolean } | null {
    const checkTx = this.currentZone.kind === 'interior' ? this.currentZone.returnTx : tx;
    const checkTy = this.currentZone.kind === 'interior' ? this.currentZone.returnTy : ty;
    if (this.currentZone.kind === 'dungeon') return null;

    let best: {
      townName: string;
      tx: number;
      ty: number;
      charter: SettlementLawCharter;
      isMonster: boolean;
      dist: number;
    } | null = null;

    for (const w of this.worldStore.monsterSettlements) {
      const charter = getSettlementLawCharter(w.name, {
        regionId: this.activeRegionId,
        factionId: w.factionId,
        isMonster: true,
      });
      const d = Math.hypot(w.tx - checkTx, w.ty - checkTy);
      if (d <= charter.jurisdictionRadius && (!best || d < best.dist)) {
        best = { townName: w.name, tx: w.tx, ty: w.ty, charter, isMonster: true, dist: d };
      }
    }

    for (const t of this.towns) {
      const charter = getSettlementLawCharter(t.name, {
        regionId: this.activeRegionId,
        factionId: this.getTownFaction(t),
        isMonster: false,
      });
      const d = Math.hypot(t.tx - checkTx, t.ty - checkTy);
      if (d <= charter.jurisdictionRadius && (!best || d < best.dist)) {
        best = { townName: t.name, tx: t.tx, ty: t.ty, charter, isMonster: false, dist: d };
      }
    }

    if (!best) return null;
    return {
      townName: best.townName,
      tx: best.tx,
      ty: best.ty,
      charter: best.charter,
      isMonster: best.isMonster,
    };
  }

  public recordSettlementCrime(
    townName: string,
    crime: SettlementCrimeType,
    opts?: {
      detail?: string;
      witness?: WorldNPC | null;
      requireWitness?: boolean;
      triggerImmediateTrial?: boolean;
      victim?: WorldNPC;
    }
  ): { recorded: boolean; fineCopper: number; repLoss: number; totalBounty: number; statuteTitle: string } {
    const charter = getSettlementLawCharter(townName, { regionId: this.activeRegionId });
    const penalty = computeCrimePenalty(charter, crime);
    let witness = opts?.witness ?? null;
    if (opts?.requireWitness && !witness) {
      witness = this.findCrimeWitness();
      if (!witness) {
        const rec = this.worldSave.settlementLawState?.[townName];
        return {
          recorded: false,
          fineCopper: 0,
          repLoss: 0,
          totalBounty: rec?.bountyCopper ?? 0,
          statuteTitle: penalty.statuteTitle,
        };
      }
    }

    if (!this.worldSave.settlementLawState) this.worldSave.settlementLawState = {};
    const prevRec = this.worldSave.settlementLawState[townName];
    const nextRec = appendOffenseRecord(prevRec, townName, {
      crime,
      statuteTitle: penalty.statuteTitle,
      fineCopper: penalty.fineCopper,
      repLoss: penalty.repLoss,
      day: this.worldSave.day,
      witnessName: witness?.name,
      detail: opts?.detail ?? penalty.statuteTitle,
    });
    this.worldSave.settlementLawState[townName] = nextRec;

    const fid = opts?.victim?.factionId ?? charter.factionId;
    this.character.factions[fid] = (this.character.factions[fid] ?? 0) - penalty.repLoss;
    if (crime === 'murder') {
      this.character.factions[fid] = Math.min(-35, this.character.factions[fid]);
    }
    const c = this.ensureWorldConsequences();
    c.crimesCommitted = (c.crimesCommitted ?? 0) + 1;

    this.callbacks.onChronicle(
      `${townName} Law`,
      `${penalty.statuteTitle}: ${opts?.detail ?? crime}. Fine +${formatCurrency(penalty.fineCopper)} (Total bounty ${formatCurrency(nextRec.bountyCopper)}, -${penalty.repLoss} Rep).${witness ? ` Witnessed by ${witness.name}.` : ''}`,
      'omen'
    );

    if (
      opts?.triggerImmediateTrial ||
      (nextRec.bountyCopper >= OUTLAW_THRESHOLD_COPPER &&
        (prevRec?.bountyCopper ?? 0) < OUTLAW_THRESHOLD_COPPER &&
        this.lawArrestCooldown <= 0)
    ) {
      this.triggerSettlementTrial(townName, { crime, victim: opts?.victim });
    }

    this.emitHud();
    return {
      recorded: true,
      fineCopper: penalty.fineCopper,
      repLoss: penalty.repLoss,
      totalBounty: nextRec.bountyCopper,
      statuteTitle: penalty.statuteTitle,
    };
  }

  public paySettlementBounty(townName: string): { ok: boolean; message: string; paid?: number } {
    const rec = this.worldSave.settlementLawState?.[townName];
    const charter = getSettlementLawCharter(townName, { regionId: this.activeRegionId });
    const isBanished = Boolean(rec && rec.banishedUntilDay > this.worldSave.day);
    const amount = rec && rec.bountyCopper > 0 ? rec.bountyCopper : isBanished ? Math.round(500 * charter.fineMultiplier) : 0;
    if (amount <= 0) {
      return { ok: false, message: `You have no active bounty or exile in ${townName}.` };
    }
    if (this.character.gold < amount) {
      return { ok: false, message: `Requires ${formatCurrency(amount)} to settle your record in ${townName}.` };
    }
    this.character.gold -= amount;
    if (rec) {
      rec.bountyCopper = 0;
      rec.banishedUntilDay = 0;
    }
    if ((this.character.factions[charter.factionId] ?? 0) < 0) {
      this.character.factions[charter.factionId] = 0;
    }
    sfx.catchFish();
    this.callbacks.onChronicle(
      `${townName} Court`,
      `Paid ${formatCurrency(amount)} restitution. Bounty cleared and standing pardoned in ${townName}.`,
      'system'
    );
    this.emitHud();
    return {
      ok: true,
      paid: amount,
      message: `Paid ${formatCurrency(amount)}. Your record in ${townName} is now clean.`,
    };
  }

  private hasNearbyHostileEnemy(radiusPx = 220): boolean {
    return this.enemies.some(
      (e) =>
        e.hp > 0 &&
        !isEnemyPeacefulTowardPlayer({
          enemyKind: e.kind,
          enemyAggroed: e.aggroedByPlayer,
          playerRace: this.character.race,
          allegiance: this.character.allegianceFaction,
          factions: this.character.factions,
        }) &&
        Math.hypot(e.x - this.player.x, e.y - this.player.y) <= radiusPx
    );
  }

  private checkSettlementOpenMagicLaw() {
    if (this.lawMinorWarnCooldown > 0 || this.activeDuel || this.hasNearbyHostileEnemy(240)) return;
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const jur = this.getSettlementJurisdictionAt(ptx, pty);
    if (!jur || !hasLawRule(jur.charter, 'no_open_magic')) return;
    const res = this.recordSettlementCrime(jur.townName, 'open_magic', {
      requireWitness: true,
      detail: `Cast offensive sorcery inside ${jur.townName}`,
    });
    if (res.recorded) {
      this.lawMinorWarnCooldown = 10;
      this.spawnFloatingText(
        this.player.x,
        this.player.y - 30,
        `No Plaza Magic! +${formatCurrency(res.fineCopper)}`,
        '#f29d38',
        1.0
      );
    }
  }

  private checkSettlementOpenBladeLaw() {
    if (this.lawMinorWarnCooldown > 0 || this.activeDuel || this.hasNearbyHostileEnemy(240)) return;
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const jur = this.getSettlementJurisdictionAt(ptx, pty);
    if (!jur || !hasLawRule(jur.charter, 'open_blade_ban')) return;
    // Only trigger when actively swinging right beside unarmed residents
    const closeCitizen = this.npcs.find(
      (n) =>
        !n.dead &&
        !n.recruited &&
        n.faction !== 'patron' &&
        !n.insideZoneId &&
        Math.hypot(n.x - this.player.x, n.y - this.player.y) <= 95
    );
    if (!closeCitizen) return;
    const res = this.recordSettlementCrime(jur.townName, 'open_blade', {
      witness: closeCitizen,
      detail: `Swung drawn weapon near ${closeCitizen.name} in peace-bonded square`,
    });
    if (res.recorded) {
      this.lawMinorWarnCooldown = 12;
      this.spawnFloatingText(
        closeCitizen.x,
        closeCitizen.y - 24,
        `Sheathe that blade! +${formatCurrency(res.fineCopper)}`,
        '#f29d38',
        0.95
      );
    }
  }

  private tickSettlementLawEnforcement(dt: number, ptx: number, pty: number) {
    if (this.lawArrestCooldown > 0) this.lawArrestCooldown = Math.max(0, this.lawArrestCooldown - dt);
    if (this.lawMinorWarnCooldown > 0) this.lawMinorWarnCooldown = Math.max(0, this.lawMinorWarnCooldown - dt);
    if (this.lawCurfewTimer > 0) this.lawCurfewTimer = Math.max(0, this.lawCurfewTimer - dt);

    if (this.currentZone.kind !== 'overworld' || this.paused || this.isDead || this.activeDuel) return;
    const jur = this.getSettlementJurisdictionAt(ptx, pty);
    if (!jur) return;

    const rec = this.worldSave.settlementLawState?.[jur.townName];
    const tier = getSettlementLegalTier(rec, this.worldSave.day);
    const isNight = this.worldSave.timeOfDay >= 0.72 || this.worldSave.timeOfDay < 0.12;
    const rep = this.character.factions[jur.charter.factionId] ?? 0;

    // Find nearest local living guard or elder enforcing law
    const nearGuard = this.npcs.find(
      (n) =>
        !n.recruited &&
        !n.dead &&
        !n.insideZoneId &&
        (n.occupation === 'guard' || (jur.isMonster && n.isElder)) &&
        Math.hypot(n.x - this.player.x, n.y - this.player.y) <= 175
    );
    if (!nearGuard || this.player.stealthing) return;

    // 1. Night Curfew Statute
    if (
      isNight &&
      hasLawRule(jur.charter, 'night_curfew') &&
      rep < (LAW_STATUTE_DEFS.night_curfew.exemptRep ?? 25) &&
      this.lawCurfewTimer <= 0 &&
      tier !== 'exiled'
    ) {
      this.lawCurfewTimer = 22;
      const res = this.recordSettlementCrime(jur.townName, 'curfew_violation', {
        witness: nearGuard,
        detail: `Caught outside after curfew in ${jur.townName} (Rep < 25)`,
      });
      this.spawnFloatingText(
        nearGuard.x,
        nearGuard.y - 24,
        `Curfew! +${formatCurrency(res.fineCopper)}`,
        '#f2b65c',
        0.95
      );
      return;
    }

    // 2. Active Guard Pursuit & Arrest for Wanted / Outlaw / Exiled players
    if (
      (tier === 'wanted' || tier === 'outlaw' || tier === 'exiled') &&
      this.lawArrestCooldown <= 0
    ) {
      const distG = Math.hypot(nearGuard.x - this.player.x, nearGuard.y - this.player.y);
      const ang = Math.atan2(this.player.y - nearGuard.y, this.player.x - nearGuard.x);
      if (distG > 46) {
        this.tryMoveEntity(nearGuard, Math.cos(ang) * 92 * dt, Math.sin(ang) * 92 * dt, 9, undefined, true);
        nearGuard.facing = Math.cos(ang) >= 0 ? 1 : -1;
        if (this.lawMinorWarnCooldown <= 0) {
          this.lawMinorWarnCooldown = 6;
          this.spawnFloatingText(
            nearGuard.x,
            nearGuard.y - 24,
            tier === 'exiled' ? 'Halt, Exile!' : 'Stop, Lawbreaker!',
            '#ff7866',
            1.0
          );
        }
      } else {
        this.lawArrestCooldown = 30;
        const crime: SettlementCrimeType =
          tier === 'exiled'
            ? 'exile_trespass'
            : rec?.offenses[0]?.crime ?? 'assault';
        if (tier === 'exiled') {
          this.recordSettlementCrime(jur.townName, 'exile_trespass', {
            witness: nearGuard,
            detail: `Returned to ${jur.townName} before banishment ended (Day ${rec?.banishedUntilDay})`,
          });
        }
        this.triggerSettlementTrial(jur.townName, { crime });
      }
    }
  }
}

import {
  AnimalKind,
  ArmorDef,
  ArmorSlot,
  BiomeType,
  CharacterSave,
  Colonist,
  CropPlot,
  Enemy,
  EnemyKind,
  FactionId,
  FloatingText,
  FloorMapData,
  HotbarSlot,
  MountId,
  PaperDollView,
  Particle,
  Projectile,
  Quest,
  RemotePlayer,
  ResourceNode,
  ScriptedEventState,
  SettlementEconomy,
  SpellDef,
  StrongholdMarker,
  TileOverride,
  TileType,
  TownInfo,
  VillageBuilding,
  WeaponKind,
  WeaponMaterial,
  WeatherType,
  WorkstationKind,
  WorldAnimal,
  WorldDrop,
  WorldMount,
  WorldNPC,
  WorldSave,
  ZoneLocation,
} from '../types/game';
import { sfx } from './audio';
import {
  BACKPACK_DEFS,
  BESTIARY_DEFS,
  canDualWieldWeapon,
  canFitItemInPack,
  canFitRectInPack,
  computeArmorStats,
  detectFightingStyle,
  FACTION_META,
  getArmorGridSize,
  getCarryCapacity,
  getEquippedArmorList,
  getFactionDiscount,
  getTotalCarriedWeight,
  isArmorEquipped,
  isTwoHandedWeapon,
  isWeaponEquipped,
  ITEM_CATALOG,
  MOUNTS,
  STRUCTURE_HP,
} from './catalog';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  ensureAllSettlementEconomies,
  getSettlementGuardPlan,
  quoteItemInSettlement,
  tickSettlementEconomiesForDawn,
} from './economy';
import { NAMED_SPRITES } from './pixelArt';
import { renderGameWorld, RenderState } from './renderer';
import {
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
  nearestStationLabel: string | null;
  detectedClass: string;
  skillPoints: number;
  activeMount: string;
  townHint: string | null;
  zoneLabel: string | null;
  zoneKind: 'overworld' | 'interior' | 'dungeon';
  carryWeight: number;
  carryCapacity: number;
  overEncumbered: boolean;
  activeStrongholdName: string | null;
  isDead: boolean;
}

export interface SimulationCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenNpc: (npc: WorldNPC) => void;
  onOpenWorkstation: (kind: WorkstationKind) => void;
  onOpenDeedSign?: (building: VillageBuilding, townName: string, factionId: FactionId) => void;
  onOpenStrongholdBanner?: (marker: StrongholdMarker) => void;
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

  public worldStore!: InfiniteWorldStore;
  public tileOverrides = new Map<string, TileOverride>();
  public crops = new Map<string, CropPlot>();
  public colonists: Colonist[] = [];
  public mounts: WorldMount[] = [];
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

  public currentZone: ZoneLocation = {
    kind: 'overworld',
    id: 'overworld',
    name: 'Ashen Frontier',
    floor: 0,
    returnTx: HEARTH_TX,
    returnTy: HEARTH_TY + 2,
  };
  private savedOverworldEntities: { enemies: Enemy[]; drops: WorldDrop[] } | null = null;
  private overworldReturnPos = { x: HEARTH_TX * TILE_SIZE + 16, y: (HEARTH_TY + 2) * TILE_SIZE + 16 };
  private triggeredDecrees = new Set<string>();
  private openedOverworldChests = new Set<string>();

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
    stealthing: false,
    blocking: false,
    parryWindow: 0,
    attackCooldown: 0,
    swingTimer: 0,
    swingDuration: 0.2,
    dashCooldown: 0,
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
  public paused = false;
  public isDead = false;
  public isMultiplayerHost = true;

  // Input state
  public keys = new Set<string>();
  public mouse = { screenX: 0, screenY: 0, worldX: 0, worldY: 0, leftDown: false, rightDown: false };

  private simTime = 0;
  private hitstopTimer = 0;
  private hudThrottle = 0;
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
  private packFullWarnTimer = 0;
  private encumberedWarnTimer = 0;
  private nodeRespawnTimer = 0;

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
    const eff = this.getEffectiveStats();
    this.player.hp = eff.maxHp;
    this.player.stamina = this.character.stats.maxStamina;
    this.player.mana = this.character.stats.maxMana;
    this.player.hunger = 95;
    this.player.warmth = 95;
    this.isDead = false;

    const recruitedIds = new Set(this.worldSave.colonists.map((c) => c.id));
    this.worldStore = new InfiniteWorldStore(
      this.worldSave.seed,
      this.worldSave.tileOverrides,
      this.worldSave.harvestedNodeIds ?? [],
      recruitedIds,
      this.worldSave.depletedNodes ?? {},
      this.worldSave.day + this.worldSave.timeOfDay
    );

    this.tileOverrides.clear();
    for (const ov of this.worldSave.tileOverrides) {
      this.tileOverrides.set(`${ov.tx},${ov.ty}`, ov);
    }

    this.crops.clear();
    this.syncedVillageCropKeys.clear();
    for (const c of this.worldSave.crops) {
      const k = `${c.tx},${c.ty}`;
      this.crops.set(k, { ...c });
      this.syncedVillageCropKeys.add(k);
    }

    // Seed pre-planted village farms on fresh worlds, or track loaded starter farm keys
    const shouldSeedInitialFarms = !this.worldSave.villageFarmsSeeded;
    for (const [k, vc] of this.worldStore.villageCrops.entries()) {
      this.syncedVillageCropKeys.add(k);
      if (shouldSeedInitialFarms && !this.crops.has(k)) {
        this.crops.set(k, { ...vc });
      }
    }
    this.worldSave.villageFarmsSeeded = true;

    this.colonists = this.worldSave.colonists.map((c) => {
      const copy = { ...c };
      this.ensureNotStuck(copy, 9, (tx, ty) => this.worldStore.getTile(tx, ty));
      return copy;
    });
    this.mounts = Array.isArray(this.worldSave.mounts) ? this.worldSave.mounts.map((m) => ({ ...m })) : [];
    // Ensure Oakhaven stables paddock has display stock mounts inside the fenced stableyard
    if (!this.mounts.some((m) => m.ownerId === null)) {
      this.mounts.push(
        {
          id: 'stable_oak_1',
          mountId: 'ashwood_steed',
          name: 'Ashwood Steed',
          x: 42 * TILE_SIZE + 16,
          y: 39 * TILE_SIZE + 16,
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
          x: 43 * TILE_SIZE + 16,
          y: 40 * TILE_SIZE + 16,
          facing: -1,
          hp: 260,
          maxHp: 260,
          ownerId: null,
          hitched: true,
        }
      );
    }
    for (const m of this.mounts) {
      this.ensureNotStuck(m, 9, (tx, ty) => this.worldStore.getTile(tx, ty));
    }
    this.buildings = Array.isArray(this.worldSave.buildings)
      ? this.worldSave.buildings.map((b) => ({ ...b }))
      : [];
    this.strongholds = Array.isArray(this.worldSave.strongholds)
      ? this.worldSave.strongholds.map((s) => ({ ...s }))
      : [];
    this.animals = Array.isArray(this.worldSave.animals)
      ? this.worldSave.animals.filter((a) => !a.dead).map((a) => ({ ...a }))
      : [];
    this.signLabels.clear();
    for (const [k, v] of this.worldStore.signLabels.entries()) {
      this.signLabels.set(k, { ...v });
    }
    if (this.worldSave.signLabels) {
      for (const [k, v] of Object.entries(this.worldSave.signLabels)) {
        this.signLabels.set(k, { ...v });
      }
    }
    ensureAllSettlementEconomies(this.worldSave, this.towns);
    this.ensureTownAndWildAnimals();
    this.ensureSettlementGuards();

    this.interiorMaps.clear();
    if (this.worldSave.interiorMaps) {
      for (const [k, v] of Object.entries(this.worldSave.interiorMaps)) {
        const cleanedTiles = v.tiles.map((t) => (t === 'dungeon_chest' ? 'chest' : t));
        this.interiorMaps.set(k, { ...v, tiles: cleanedTiles, openedChests: [...(v.openedChests ?? [])] });
      }
    }

    this.dungeonMaps.clear();
    if (this.worldSave.dungeonMaps) {
      for (const [k, v] of Object.entries(this.worldSave.dungeonMaps)) {
        this.dungeonMaps.set(k, { ...v, tiles: [...v.tiles], openedChests: [...(v.openedChests ?? [])] });
      }
    }

    this.openedOverworldChests = new Set(this.worldSave.openedChests ?? []);

    this.currentZone = {
      kind: 'overworld',
      id: 'overworld',
      name: 'Ashen Frontier',
      floor: 0,
      returnTx: HEARTH_TX,
      returnTy: HEARTH_TY + 2,
    };
    this.savedOverworldEntities = null;

    this.drops = [];
    this.enemies = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.player.x = HEARTH_TX * TILE_SIZE + 16;
    this.player.y = (HEARTH_TY + 2) * TILE_SIZE + 16;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.lastChunkKey = `${Math.floor(HEARTH_TX / CHUNK_SIZE)},${Math.floor(HEARTH_TY / CHUNK_SIZE)}`;
    this.emitHud();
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

  public addItem(itemId: string, count: number): boolean {
    const def = ITEM_CATALOG[itemId];
    if (!def || count <= 0) return false;
    const existing = this.character.inventory.find((i) => i.id === itemId && i.count > 0);
    if (existing) {
      existing.count += count;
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
    this.character.inventory.push({ ...def, count });
    this.advanceQuestProgress('gather', itemId, count);
    return true;
  }

  public consumeItem(itemId: string, count: number): boolean {
    const existing = this.character.inventory.find((i) => i.id === itemId);
    if (!existing || existing.count < count) return false;
    existing.count -= count;
    if (existing.count <= 0) {
      this.character.inventory = this.character.inventory.filter((i) => i.id !== itemId);
    }
    return true;
  }

  public getItemCount(itemId: string): number {
    return this.character.inventory.find((i) => i.id === itemId)?.count ?? 0;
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

    return {
      maxHp: s.maxHp + armorHp,
      defense: s.defense + armorDef + (activeShield?.armorBonus ?? 0) + mount.armorBonus,
      arcana: s.arcana + armorArcana + staffArcana,
      stealth: s.stealth + armorStealth + mount.stealthBonus,
      mountSpeed: mount.speedBonus,
      speedBonus: armorSpeed,
      carryBonus: armorCarry,
      might: s.might + armorMight,
      agility: s.agility + armorAgility,
      twoHanded,
      dualWielding,
    };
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
      this.character.inventory.splice(idx, 1);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`item:${id}`];
      this.spawnDrop(this.player.x + dx, this.player.y + dy, id, item.count);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Dropped ${item.name}`, '#b8b3a8', 0.9);
      this.emitHud();
      return true;
    }
    if (kind === 'weapon') {
      if (isWeaponEquipped(this.character, id)) return false;
      const w = this.character.weapons.find((x) => x.id === id);
      if (!w) return false;
      this.character.weapons = this.character.weapons.filter((x) => x.id !== id);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`weapon:${id}`];
      this.character.hotbar = this.character.hotbar.map((s) =>
        s && s.kind === 'weapon' && s.refId === id ? null : s
      );
      const scrapId = w.material === 'wood' ? 'wood' : 'iron_ingot';
      this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${w.name}`, '#b8b3a8', 0.9);
      this.emitHud();
      return true;
    }
    if (kind === 'shield') {
      if (id === this.character.equippedShieldId) return false;
      const s = this.character.shields.find((x) => x.id === id);
      if (!s) return false;
      this.character.shields = this.character.shields.filter((x) => x.id !== id);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`shield:${id}`];
      this.character.hotbar = this.character.hotbar.map((slot) =>
        slot && slot.kind === 'shield' && slot.refId === id ? null : slot
      );
      const scrapId = s.material === 'wood' ? 'wood' : 'iron_ingot';
      this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
      this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${s.name}`, '#b8b3a8', 0.9);
      this.emitHud();
      return true;
    }
    if (isArmorEquipped(this.character, id)) {
      return false;
    }
    const a = this.character.armors.find((x) => x.id === id);
    if (!a) return false;
    this.character.armors = this.character.armors.filter((x) => x.id !== id);
    if (this.character.backpackGrid) delete this.character.backpackGrid[`armor:${id}`];
    const scrapId = a.material === 'wood' ? 'wood' : 'iron_ingot';
    this.spawnDrop(this.player.x + dx, this.player.y + dy, scrapId, 1);
    this.spawnFloatingText(this.player.x, this.player.y - 20, `Salvaged ${a.name}`, '#b8b3a8', 0.9);
    this.emitHud();
    return true;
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
    if (discount.hostile) {
      this.spawnFloatingText(vendor.x, vendor.y - 20, 'Hostile Faction — Refused!', '#e05545', 1);
      this.callbacks.onChronicle(
        vendor.name,
        `Refuses to sell mounts while your ${FACTION_META[vendor.factionId].name} standing is Unfriendly.`,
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
      `Sold you a ${def.name} for ${finalCost}g. Walk beside it and press V or E to mount.`,
      'npc'
    );
    this.emitHud();
    return true;
  }

  public toggleMount() {
    if (this.paused || this.isDead) return;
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
      const nearby = this.getNearestMount(72, true);
      if (!nearby) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 22,
          'No owned mount nearby — visit Oakhaven Stables!',
          '#e05545',
          0.95
        );
        return;
      }
      this.mounts = this.mounts.filter((m) => m.id !== nearby.id);
      this.character.activeMount = nearby.mountId;
      this.character.activeMountEntityId = nearby.id;
      this.player.stealthing = false;
      this.spawnFloatingText(this.player.x, this.player.y - 18, `Mounted ${nearby.name}`, '#f7d66d', 1);
      sfx.build();
    }
    this.emitHud();
  }

  public addXp(amount: number) {
    this.character.stats.xp += amount;
    while (this.character.stats.xp >= this.character.stats.xpToNext) {
      this.character.stats.xp -= this.character.stats.xpToNext;
      this.character.stats.level += 1;
      this.character.stats.skillPoints += 3;
      this.character.stats.xpToNext = Math.round(this.character.stats.xpToNext * 1.35);
      this.character.stats.maxHp += 12;
      this.character.stats.maxStamina += 6;
      this.character.stats.maxMana += 8;
      this.player.hp = this.getEffectiveStats().maxHp;
      this.player.stamina = this.character.stats.maxStamina;
      this.player.mana = this.character.stats.maxMana;
      sfx.levelUp();
      this.spawnFloatingText(this.player.x, this.player.y - 24, `LEVEL ${this.character.stats.level}! (+3 SP)`, '#f7d66d', 1.35);
      this.callbacks.onChronicle('Aurelion', `Level ${this.character.stats.level} reached! Spend +3 Skill Points in Character & Skills.`, 'god');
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
          (type === 'kill' && q.targetKey === 'any_undead');
        if (matches) {
          q.progress = Math.min(q.targetCount, q.progress + amount);
          if (q.progress >= q.targetCount) {
            q.completed = true;
            this.spawnFloatingText(this.player.x, this.player.y - 30, `Quest Ready: ${q.title}`, '#63e6be', 1.1);
            this.callbacks.onChronicle('Quest Complete', `${q.title} is ready to claim!`, 'system');
          }
        }
      }
    }
  }

  public recruitNpc(npcId: string): boolean {
    const npc = this.npcs.find((n) => n.id === npcId);
    if (!npc || npc.recruited || !npc.canRecruit) return false;
    const rep = this.character.factions[npc.factionId] ?? 0;
    if (rep < 0) {
      this.spawnFloatingText(npc.x, npc.y - 20, 'Faction Standing Too Low!', '#e05545', 1);
      this.callbacks.onChronicle(
        npc.name,
        `Refuses to follow you until your ${FACTION_META[npc.factionId].name} standing improves.`,
        'npc'
      );
      return false;
    }
    npc.recruited = true;
    const colonist = createStarterColonist(npc);
    this.colonists.push(colonist);
    this.character.factions[npc.factionId] = (this.character.factions[npc.factionId] ?? 0) + 5;
    this.spawnFloatingText(npc.x, npc.y - 20, `${npc.name.split(' ')[0]} joined!`, '#63e6be', 1.15);
    this.callbacks.onChronicle(npc.name, `Pledged allegiance to your stronghold as a ${colonist.role}.`, 'npc');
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

  public setTileAndSync(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    if (this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      if (fm && tx >= 0 && ty >= 0 && tx < fm.width && ty < fm.height) {
        fm.tiles[ty * fm.width + tx] = tile;
      }
      return;
    }
    const prevTile = this.getTile(tx, ty);
    if (prevTile === 'stronghold_banner' && tile !== 'stronghold_banner') {
      this.strongholds = this.strongholds.filter((s) => !(s.tx === tx && s.ty === ty));
    }
    if (prevTile === 'profession_sign' && tile !== 'profession_sign') {
      this.signLabels.delete(`${tx},${ty}`);
    }
    if (tile === 'profession_sign' && !this.signLabels.has(`${tx},${ty}`)) {
      this.signLabels.set(`${tx},${ty}`, { title: 'Guild Workshop', profession: 'Blacksmith & Forge' });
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
      this.strongholds.push({
        id: `sh_${tx}_${ty}_${Date.now().toString(36)}`,
        name,
        tx,
        ty,
      });
      this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE - 14, `★ ${name} Claimed!`, '#f7d66d', 1.15);
      this.callbacks.onChronicle('Stronghold Banner', `Raised ${name} at (${tx}, ${ty}). Chests within 18 tiles are now guarded under your banner.`, 'system');
    }
    this.worldStore.setTile(tx, ty, tile, hp, maxHp);
    const ov: TileOverride = { tx, ty, tile, hp, maxHp };
    this.tileOverrides.set(`${tx},${ty}`, ov);
    this.callbacks.onSyncTile?.(ov);
  }

  public handleDash() {
    if (this.paused || this.isDead || this.player.dashCooldown > 0) return;
    if (this.getEncumbranceState().overEncumbered) {
      this.spawnFloatingText(this.player.x, this.player.y - 22, 'Overencumbered — too heavy to dash!', '#e05545', 0.95);
      return;
    }
    if (this.player.stamina < 16) return;
    this.player.stamina -= 16;
    this.player.dashCooldown = 0.75;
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
    this.tryMoveEntity(this.player, dx * 68, dy * 68, 10);
    this.spawnParticles(this.player.x, this.player.y, '#b4b7c4', 8, 90);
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
      smelter: 'Use Smelter',
      forge: 'Use Forge',
      anvil: 'Use Anvil',
      mill: 'Use Millstone',
      guild_board: 'Guild Board',
      mirror: 'Standing Mirror',
      beast_groomer: 'Beast Groomer',
      alchemy_altar: 'Arcane Lectern',
      deed_sign: 'Property Deed Sign',
      stronghold_banner: 'Stronghold Banner',
      bed: 'Sleep in Bed',
      bedroll: 'Rest at Bedroll',
      door: this.currentZone.kind === 'interior' ? 'Exit Building' : 'Enter Building',
      stairs_up: 'Go Upstairs',
      stairs_down: this.currentZone.kind === 'dungeon' && this.currentZone.floor <= 1 ? 'Exit Dungeon' : 'Go Downstairs',
      dungeon_entrance: 'Enter Crypt',
      dungeon_chest: 'Open Crypt Chest',
    };
    const stationKinds = new Set<WorkstationKind>([
      'smelter',
      'forge',
      'anvil',
      'mill',
      'guild_board',
      'mirror',
      'beast_groomer',
      'alchemy_altar',
    ]);

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const t = this.getTile(tx, ty);
        if (t === 'stronghold_banner') {
          const marker = this.strongholds.find((s) => s.tx === tx && s.ty === ty);
          return {
            tile: t,
            tx,
            ty,
            label: marker ? `Banner: ${marker.name}` : 'Stronghold Banner',
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
        if (t === 'profession_sign') {
          const info = this.signLabels.get(`${tx},${ty}`);
          return {
            tile: t,
            tx,
            ty,
            label: info ? `${info.title} (${info.profession})` : 'Profession Sign',
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
        if (t === 'door' && this.currentZone.kind === 'overworld') {
          const info = this.getBuildingInfoForDoor(tx, ty);
          return {
            tile: t,
            tx,
            ty,
            label: info.isCustom && !info.enclosed ? 'Door (Needs Walls & Roof)' : `Enter ${info.label}`,
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
        if (t === 'bed' || t === 'bedroll') {
          const owned = this.isBedOwnedByPlayer(tx, ty);
          return {
            tile: t,
            tx,
            ty,
            label: owned ? (t === 'bed' ? 'Sleep in Bed' : 'Sleep on Bedroll') : 'Bed (Owned by Villager)',
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
        if (t === 'chest') {
          const prop = this.getChestPropertyInfo(tx, ty);
          const opened = this.isRegularChestOpened(tx, ty);
          const chestLabel = opened
            ? 'Chest (Empty)'
            : prop.isOwned
              ? 'Loot Chest (Steal)'
              : 'Open Chest';
          return {
            tile: t,
            tx,
            ty,
            label: chestLabel,
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
        const label = labels[t];
        if (label) {
          return {
            tile: t,
            tx,
            ty,
            label,
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
            stationKind: stationKinds.has(t as WorkstationKind) ? (t as WorkstationKind) : undefined,
          };
        }
      }
    }
    return null;
  }

  public getNearestWorkstation(): { kind: WorkstationKind; label: string; x: number; y: number } | null {
    const hit = this.getNearestInteractTile();
    if (!hit || !hit.stationKind) return null;
    return { kind: hit.stationKind, label: hit.label, x: hit.x, y: hit.y };
  }

  public handleInteract() {
    if (this.paused || this.isDead) return;
    // 1. Check nearest NPC in current zone (overworld or interior)
    if (this.currentZone.kind === 'overworld' || this.currentZone.kind === 'interior') {
      const nearest = this.getNearestNpc(68);
      if (nearest) {
        this.callbacks.onOpenNpc(nearest);
        return;
      }
    }

    // 2. Check nearest Station, Door, Stairs, Dungeon Portal, Chest, or Deed Sign
    const inter = this.getNearestInteractTile();
    if (inter) {
      if (inter.stationKind) {
        this.callbacks.onOpenWorkstation(inter.stationKind);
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
      if (inter.tile === 'dungeon_entrance') {
        this.enterDungeonEntrance(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'dungeon_chest') {
        this.openDungeonChest(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'chest') {
        this.openRegularChest(inter.tx, inter.ty);
        return;
      }
      if (inter.tile === 'bed' || inter.tile === 'bedroll') {
        this.sleepAtTile(inter.tx, inter.ty, inter.tile);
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
    this.crops.delete(`${tx},${ty}`);
    this.callbacks.onSyncCrop?.(crop, true);
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const gatherBonus = Math.random() < (this.character.stats.gathering ?? 2) * 0.06 ? 1 : 0;
    if (crop.type === 'wheat') {
      this.spawnDrop(cx, cy, 'wheat_grain', 2 + gatherBonus);
      this.spawnDrop(cx, cy, 'wheat_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Grain!', '#f7d66d');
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
    } else {
      this.spawnDrop(cx, cy, 'wood', 5 + gatherBonus);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Timber!', '#9c6137');
    }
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
    return best;
  }

  public getActiveHotbarSlot(): HotbarSlot {
    return this.character.hotbar[this.activeHotbarIndex] ?? null;
  }

  public triggerPrimaryAction(worldX: number, worldY: number) {
    if (this.paused || this.isDead) return;
    const slot = this.getActiveHotbarSlot();
    const tx = Math.floor(worldX / TILE_SIZE);
    const ty = Math.floor(worldY / TILE_SIZE);
    const distToCursor = Math.hypot(worldX - this.player.x, worldY - this.player.y);

    // Handle Item Slot (Build / Tool / Seed / Food)
    if (slot && slot.kind === 'item') {
      const item = this.character.inventory.find((i) => i.id === slot.itemId);
      if (!item || item.count <= 0) return;

      // Consumable food/potion
      if (item.category === 'consumable') {
        if (this.consumeItem(item.id, 1)) {
          if (item.healHp) this.player.hp = Math.min(this.character.stats.maxHp, this.player.hp + item.healHp);
          if (item.restoreFood) this.player.hunger = Math.min(100, this.player.hunger + item.restoreFood);
          if (item.restoreMana) this.player.mana = Math.min(this.character.stats.maxMana, this.player.mana + item.restoreMana);
          if (item.restoreWarmth) this.player.warmth = Math.min(100, this.player.warmth + item.restoreWarmth);
          this.spawnFloatingText(this.player.x, this.player.y - 18, `Used ${item.name}`, '#63e6be');
          sfx.catchFish();
        }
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
        if (t === 'grass' || t === 'forest_floor' || t === 'marsh') {
          this.setTileAndSync(tx, ty, 'tilled_soil');
          sfx.chopOrMine(false);
          this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#693c21', 6, 40);
        }
        return;
      }

      // Iron Spade -> harvest clay banks or dig trench / irrigation line
      if (item.id === 'shovel' && distToCursor <= 115) {
        for (let i = this.nodes.length - 1; i >= 0; i--) {
          const node = this.nodes[i];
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
        this.digTrenchAt(tx, ty);
        return;
      }

      // Woodcutter's Axe -> fell oak, pine, ironwood & willow trees fast!
      if (item.id === 'axe' && distToCursor <= 76) {
        this.player.attackCooldown = 0.34;
        this.player.swingTimer = 0.16;
        this.player.swingDuration = 0.16;
        for (let i = this.nodes.length - 1; i >= 0; i--) {
          const node = this.nodes[i];
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 36) {
            const isTree =
              node.type === 'oak_tree' ||
              node.type === 'pine_tree' ||
              node.type === 'ironwood_tree' ||
              node.type === 'marsh_willow';
            const gBonus = (this.character.stats.gathering ?? 2) * 1.5;
            this.hitResourceNode(i, Math.round((isTree ? 28 : 11) + gBonus), 'axe');
            break;
          }
        }
        return;
      }

      // Iron Pickaxe -> mine stone, copper, iron, silver & runestones fast!
      if (item.id === 'pickaxe' && distToCursor <= 76) {
        this.player.attackCooldown = 0.36;
        this.player.swingTimer = 0.16;
        this.player.swingDuration = 0.16;
        for (let i = this.nodes.length - 1; i >= 0; i--) {
          const node = this.nodes[i];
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
            break;
          }
        }
        return;
      }

      // Mason Repair Hammer -> repair damaged walls, gates, towers
      if (item.id === 'repair_hammer' && distToCursor <= 95) {
        this.player.attackCooldown = 0.35;
        const hpObj = this.tileHp.get(`${tx},${ty}`);
        if (hpObj && hpObj.hp < hpObj.maxHp) {
          if (this.consumeItem('wood', 1) || this.consumeItem('stone', 1)) {
            hpObj.hp = Math.min(hpObj.maxHp, hpObj.hp + 40);
            sfx.build();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#f7d66d', 6, 45);
            this.spawnFloatingText(tx * TILE_SIZE + 16, ty * TILE_SIZE, 'Repaired!', '#63e6be');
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
          }
        }
        return;
      }

      // Structure / path / bridge placement
      if (item.tileToPlace && distToCursor <= 165) {
        if (this.canPlaceStructureAt(tx, ty, item.tileToPlace)) {
          if (this.consumeItem(item.id, 1)) {
            const hp = STRUCTURE_HP[item.tileToPlace] ?? 100;
            this.setTileAndSync(tx, ty, item.tileToPlace, hp, hp);
            this.advanceQuestProgress('build', item.tileToPlace, 1);
            sfx.build();
            this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#cfa16b', 7, 50);
          }
        }
        return;
      }
    }

    // Handle Spell Slot
    if (slot && slot.kind === 'spell') {
      const spell = this.character.spells.find((s) => s.id === slot.refId);
      if (spell) {
        this.castSpell(spell, worldX, worldY);
      }
      return;
    }

    // Handle Weapon Slot (or default equipped weapon)
    const weapon =
      slot && slot.kind === 'weapon'
        ? this.character.weapons.find((w) => w.id === slot.refId)
        : this.character.weapons.find((w) => w.id === this.character.equippedWeaponId);

    if (weapon) {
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
      cur === 'ruin_floor';
    if (!diggable) return;
    if (this.nodes.some((n) => n.tx === tx && n.ty === ty)) return;

    this.player.attackCooldown = 0.28;
    this.player.swingTimer = 0.14;
    this.player.swingDuration = 0.14;
    sfx.chopOrMine(false);
    this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#5c4938', 7, 45);

    this.setTileAndSync(tx, ty, 'trench');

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
      if (tileToPlace === 'stronghold_banner') return false;
      const fm = this.getActiveFloorMap();
      if (!fm || tx <= 0 || ty <= 0 || tx >= fm.width - 1 || ty >= fm.height - 1) return false;
      if (t === 'door' || t === 'stairs_up' || t === 'stairs_down' || t === 'wood_wall' || t === 'stone_wall' || t === 'brick_wall') {
        return false;
      }
      if (tx === ptx && ty === pty) return false;
      return true;
    }
    if (tileToPlace === 'wood_bridge') {
      return t === 'water' || t === 'marsh' || t === 'trench' || t === 'irrigated_trench';
    }
    if (tileToPlace === 'dirt_path' || tileToPlace === 'cobble_path') {
      if (t === 'water' || t === 'hearth' || t === 'wood_wall' || t === 'stone_wall' || t === 'brick_wall' || t === 'watchtower') {
        return false;
      }
      return !this.nodes.some((n) => n.tx === tx && n.ty === ty);
    }
    if (
      t === 'water' ||
      t === 'trench' ||
      t === 'irrigated_trench' ||
      t === 'hearth' ||
      t === 'wood_wall' ||
      t === 'stone_wall' ||
      t === 'brick_wall' ||
      t === 'watchtower' ||
      t === 'town_gate' ||
      t === 'dungeon_entrance'
    ) {
      return false;
    }
    if (tx === ptx && ty === pty) return false;
    return !this.nodes.some((n) => n.tx === tx && n.ty === ty);
  }

  public castSpell(spell: SpellDef, worldX: number, worldY: number) {
    if (this.player.attackCooldown > 0) return;
    if (this.player.mana < spell.manaCost) {
      this.spawnFloatingText(this.player.x, this.player.y - 20, 'Low Mana', '#63a6c9', 0.9);
      return;
    }
    this.player.mana -= spell.manaCost;
    this.player.attackCooldown = 0.42;
    this.player.swingTimer = 0.18;
    this.player.swingDuration = 0.18;
    this.character.combatStyle.spellCasts += 1;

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
    const rainDampen = spell.element === 'fire' && this.worldSave.weather === 'rain' ? 0.85 : 1;
    const arcanaBonus = 1 + (eff.arcana - 10) * 0.045;
    const dmg = Math.round(spell.damage * arcanaBonus * rainDampen);

    const spawnProj = (ang: number, orbitAngle?: number) => {
      this.projectiles.push({
        id: `pr_${Math.random()}`,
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
  }

  private performWeaponAttack(weapon: CharacterSave['weapons'][number], worldX: number, worldY: number) {
    if (this.player.attackCooldown > 0) return;
    if (this.player.stamina < weapon.staminaCost) return;

    const eff = this.getEffectiveStats();
    const offhand =
      !isTwoHandedWeapon(weapon) &&
      canDualWieldWeapon(weapon) &&
      !this.character.equippedShieldId &&
      this.character.equippedOffhandWeaponId
        ? this.character.weapons.find((w) => w.id === this.character.equippedOffhandWeaponId)
        : undefined;
    const isDual = Boolean(offhand && canDualWieldWeapon(offhand));

    this.player.stamina -= weapon.staminaCost;
    this.player.attackCooldown = (1 / weapon.speed) * (isDual ? 0.8 : 1);
    this.player.swingDuration = Math.min(0.24, 0.85 / weapon.speed);
    this.player.swingTimer = this.player.swingDuration;

    const angle = Math.atan2(worldY - this.player.y, worldX - this.player.x);
    this.player.aimAngle = angle;

    // Bow fires arrow projectile
    if (weapon.kind === 'bow') {
      if (!this.consumeItem('arrow_bundle', 1)) {
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Out of Arrows!', '#e05545', 0.9);
        return;
      }
      this.character.combatStyle.bowShots += 1;
      const agiBonus = 1 + (eff.agility - 10) * 0.04;
      const isStealthCrit = this.player.stealthing;
      const dmg = Math.round(weapon.damage * agiBonus * (isStealthCrit ? weapon.critMultiplier : 1));
      this.projectiles.push({
        id: `arr_${Math.random()}`,
        owner: 'player',
        x: this.player.x + Math.cos(angle) * 14,
        y: this.player.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 430,
        vy: Math.sin(angle) * 430,
        damage: dmg,
        radius: 4,
        life: 0.85,
        maxLife: 0.85,
        color: isStealthCrit ? '#f7d66d' : '#e8e6e1',
        piercedIds: [],
        bouncesLeft: 0,
      });
      sfx.bowRelease();
      return;
    }

    // Crossbow fires heavy piercing steel bolt
    if (weapon.kind === 'crossbow') {
      if (!this.consumeItem('bolt_bundle', 1)) {
        this.spawnFloatingText(this.player.x, this.player.y - 20, 'Out of Bolts!', '#e05545', 0.9);
        return;
      }
      this.character.combatStyle.bowShots += 1;
      const agiBonus = 1 + (eff.agility - 10) * 0.035;
      const isStealthCrit = this.player.stealthing;
      const dmg = Math.round(weapon.damage * agiBonus * (isStealthCrit ? weapon.critMultiplier : 1));
      this.projectiles.push({
        id: `blt_${Math.random()}`,
        owner: 'player',
        x: this.player.x + Math.cos(angle) * 14,
        y: this.player.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 560,
        vy: Math.sin(angle) * 560,
        damage: dmg,
        radius: 4.5,
        life: 0.78,
        maxLife: 0.78,
        color: isStealthCrit ? '#f7d66d' : '#b4c2d4',
        modifiers: ['piercing'],
        piercedIds: [],
        bouncesLeft: 0,
      });
      sfx.bowRelease();
      return;
    }

    // Melee strike across remaining 7 melee/arcane kinds (+ offhand dual-wield bonus!)
    sfx.swing(weapon.kind === 'dagger' || weapon.kind === 'knuckles');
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
          const isBackstab = this.player.stealthing;
          if (weapon.kind === 'dagger' || weapon.kind === 'knuckles' || isBackstab) {
            this.character.combatStyle.daggerStealthHits += 1;
          } else {
            this.character.combatStyle.bladeHits += 1;
          }
          const armorBreaker =
            (weapon.kind === 'axe' || (isDual && offhand?.kind === 'axe')) && en.kind === 'crypt_knight'
              ? 1.25
              : 1;
          const critMult = isBackstab
            ? weapon.critMultiplier + (isDual && offhand?.kind === 'dagger' ? 0.25 : 0)
            : 1;
          const dmg = Math.round((weapon.damage + offhandDmgBonus) * mightBonus * armorBreaker * critMult);
          const knockForce = weapon.kind === 'mace' ? 170 : weapon.kind === 'axe' ? 140 : 115;
          if (weapon.kind === 'mace' || (isDual && offhand?.kind === 'mace')) {
            en.staggerTimer = Math.max(en.staggerTimer, 0.45);
          }
          this.damageEnemy(en, dmg, isBackstab, Math.cos(angle) * knockForce, Math.sin(angle) * knockForce);
        }
      }
    }

    // Check melee hits against living overworld non-patron villagers/Elders & animals
    if (this.currentZone.kind === 'overworld') {
      for (const npc of this.npcs) {
        if (npc.recruited || npc.dead || npc.insideZoneId || npc.faction === 'patron') continue;
        const dx = npc.x - this.player.x;
        const dy = npc.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= reachDist) {
          const angDiff = Math.abs(
            Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle))
          );
          if (angDiff <= arc || dist < 24) {
            const isBackstab = this.player.stealthing;
            const dmg = Math.round((weapon.damage + offhandDmgBonus) * mightBonus * (isBackstab ? weapon.critMultiplier : 1));
            this.damageNpc(npc, dmg, isBackstab);
          }
        }
      }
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
            this.damageAnimal(an, dmg);
          }
        }
      }
    }

    // Harvest resource nodes within melee reach (overworld only)
    if (this.currentZone.kind === 'overworld') {
      const reach = Math.max(46, weapon.range + 6);
      for (let i = this.nodes.length - 1; i >= 0; i--) {
        const node = this.nodes[i];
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
    const node = this.nodes[index];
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
      node.type === 'glowcap_shroom';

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
    this.spawnParticles(
      node.tx * TILE_SIZE + 16,
      node.ty * TILE_SIZE + 16,
      isStone ? '#9aa0b0' : isClay ? '#b86c4d' : isSoftFlora ? '#63e6be' : '#8a522e',
      6,
      70
    );

    if (node.hp <= 0) {
      const nowDay = this.worldSave.day + this.worldSave.timeOfDay;
      const regenDays = isSoftFlora
        ? 1.35
        : isClay || node.type === 'marsh_willow' || node.type === 'oak_tree' || node.type === 'pine_tree'
          ? 2.1
          : node.type === 'stone_outcrop' || node.type === 'copper_vein' || node.type === 'ironwood_tree'
            ? 2.8
            : node.type === 'iron_vein'
              ? 3.5
              : node.type === 'silver_vein'
                ? 4.5
                : 5.5;
      const readyDay = nowDay + regenDays;
      this.worldStore.depletedNodes.set(node.id, readyDay);
      this.worldStore.nodeMap.delete(`${node.tx},${node.ty}`);
      this.nodes.splice(index, 1);
      this.callbacks.onDepleteNode?.({ nodeId: node.id, tx: node.tx, ty: node.ty, readyDay });

      const nx = node.tx * TILE_SIZE + 16;
      const ny = node.ty * TILE_SIZE + 16;
      const quality = node.quality ?? 'standard';
      const qualMult = quality === 'pristine' ? 1.85 : quality === 'rich' ? 1.45 : quality === 'poor' ? 0.75 : 1.0;
      const skillBonus = Math.random() < gatherSkill * 0.065 ? 1 : 0;
      const rareChance = 0.08 + gatherSkill * 0.025 + (quality === 'pristine' ? 0.18 : quality === 'rich' ? 0.08 : 0);
      const scaleAmt = (base: number) => Math.max(1, Math.round(base * qualMult) + skillBonus);

      const weatherYield =
        this.worldSave.weather === 'fog' && (node.type === 'shadow_herb' || node.type === 'glowcap_shroom')
          ? 2
          : this.worldSave.weather === 'frost_gale' && node.type === 'runestone_vein'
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
        this.spawnFloatingText(nx, ny - 10, `+${reedsAmt} Marsh Reeds`, '#99c94f');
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
        this.spawnFloatingText(nx, ny - 10, `+${amt} Berries`, '#e05545');
      } else if (node.type === 'sunleaf_herb') {
        const amt = scaleAmt(2);
        this.spawnDrop(nx, ny, 'sunleaf_herb', amt);
        if (Math.random() < rareChance) this.spawnDrop(nx, ny, 'flax_seed', 1);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Sunleaf Herb`, '#a8e05f');
      } else if (node.type === 'shadow_herb') {
        const amt = scaleAmt(2) * weatherYield;
        this.spawnDrop(nx, ny, 'shadow_herb', amt);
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

  public damageEnemy(
    en: Enemy,
    dmg: number,
    isCrit: boolean,
    knockX = 0,
    knockY = 0,
    source: 'player' | 'colonist' | 'player_tower' | 'village_tower' = 'player'
  ) {
    en.hp -= dmg;
    en.hitFlash = 0.14;
    const isPhasingOrFlying = en.kind === 'wraith' || en.kind === 'dire_bat';
    if (isPhasingOrFlying) {
      en.x += knockX * 0.08;
      en.y += knockY * 0.08;
    } else {
      this.tryMoveEntity(en, knockX * 0.08, knockY * 0.08, 9, undefined, true);
    }
    en.aiState = 'hunt';
    en.alertTimer = 4.5;
    en.lastKnownX = this.player.x;
    en.lastKnownY = this.player.y;
    en.lookAngle = Math.atan2(this.player.y - en.y, this.player.x - en.x);
    en.facing = this.player.x >= en.x ? 1 : -1;
    sfx.hit(isCrit);
    this.spawnParticles(en.x, en.y, isCrit ? '#f7d66d' : '#a62b2b', isCrit ? 12 : 7, 110);
    this.spawnFloatingText(
      en.x,
      en.y - 16,
      isCrit ? `AMBUSH ${dmg}!` : `${dmg}`,
      isCrit ? '#f7d66d' : '#e8e6e1',
      isCrit ? 1.25 : 1
    );
    if (isCrit) {
      this.hitstopTimer = 0.045;
      this.camera.shake = Math.max(this.camera.shake, 0.5);
    }

    if (en.hp <= 0) {
      const idx = this.enemies.indexOf(en);
      if (idx >= 0) this.enemies.splice(idx, 1);
      this.worldSave.killsTotal += 1;

      const isVillageTowerKill = source === 'village_tower';

      if (!isVillageTowerKill) {
        // Bestiary progression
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
      }

      // Physical ground drops (rebalanced economy: scarce coin, meaningful materials)
      const baseGold =
        en.kind === 'necromancer'
          ? 7
          : en.kind === 'plague_rider'
            ? 6
            : en.kind === 'crypt_knight'
              ? 4
              : en.kind === 'fog_stalker'
                ? 2
                : Math.random() < 0.45
                  ? 1
                  : 0;
      const goldDrop = baseGold > 0 ? Math.max(1, Math.round(baseGold + (en.level - 1) * 0.4)) : 0;
      if (goldDrop > 0) this.spawnDrop(en.x, en.y, 'gold_coin', goldDrop);
      this.spawnDrop(en.x, en.y, 'bone_shard', en.kind === 'crypt_knight' ? 2 : 1);
      if (en.kind === 'bone_archer') this.spawnDrop(en.x, en.y, 'arrow_bundle', 2);
      else if (en.kind === 'fog_stalker') this.spawnDrop(en.x, en.y, 'shadow_herb', 1);
      else if (en.kind === 'blight_hound') {
        this.spawnDrop(en.x, en.y, 'raw_meat', 1);
        this.spawnDrop(en.x, en.y, 'raw_hide', 1);
      } else if (en.kind === 'crypt_knight') {
        this.spawnDrop(en.x, en.y, 'iron_ore', 1);
        if (Math.random() < 0.45) this.spawnDrop(en.x, en.y, 'coal_ore', 1);
      }
      if (en.kind === 'necromancer' || this.worldSave.weather === 'blood_moon') {
        this.spawnDrop(en.x, en.y, 'soul_shard', 1);
        if (en.kind === 'necromancer') this.spawnDrop(en.x, en.y, 'runestone', 1);
      }

      // Town defense standing, XP, and kill quests apply only when player/allies/player-built towers get the kill
      if (!isVillageTowerKill) {
        let rewardedFaction: FactionId | null = null;
        for (const npc of this.npcs) {
          if (!npc.recruited && !npc.insideZoneId && Math.hypot(npc.x - en.x, npc.y - en.y) <= 320) {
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

        const baseXp = en.kind === 'necromancer' ? 45 : en.kind === 'crypt_knight' ? 32 : 18;
        this.addXp(Math.round(baseXp * (1 + (en.level - 1) * 0.14)));
        this.advanceQuestProgress('kill', en.kind, 1);
      }
      this.spawnParticles(en.x, en.y, '#6b3e82', 14, 130);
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
      if (canPickup && dist < 62 && dist > 1) {
        const pull = (1 - dist / 62) * 260;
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
          this.spawnFloatingText(dr.x, dr.y - 12, `+${dr.count}g`, '#f7d66d', 0.9);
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
      this.updateClockAndWeather(dt);
      this.updatePlayer(dt, canvas);
      this.updateCrops(dt);
      this.updateColonists(dt);
      this.updateNpcs(dt);
      this.updateAnimals(dt);
      this.updateWatchtowers(dt);
      this.updateEnemies(dt);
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
    this.worldSave.day += 1;
    if (newTimeOfDay !== undefined) {
      this.worldSave.timeOfDay = newTimeOfDay;
    }
    this.advanceQuestProgress('survive_night', 'night', 1);
    this.callbacks.onChronicle('Dawn Breaks', `Day ${this.worldSave.day} dawns over the frontier.`, 'omen');

    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    tickSettlementEconomiesForDawn(
      this.worldSave,
      this.towns,
      this.worldSave.weather,
      (x, y) => this.worldStore.getTile(x, y)
    );

    // Collect daily rent funded by settlement treasuries
    let totalRent = 0;
    for (const b of this.buildings) {
      if (b.mode === 'rented') {
        const econ = econMap[b.townName];
        const payable = econ ? Math.min(b.rentPerDay, Math.max(4, econ.treasuryGold - 20)) : b.rentPerDay;
        if (payable > 0) {
          totalRent += payable;
          if (econ) econ.treasuryGold = Math.max(20, econ.treasuryGold - payable);
        }
      }
    }
    if (totalRent > 0) {
      this.character.gold += totalRent;
      this.spawnFloatingText(this.player.x, this.player.y - 26, `+${totalRent}g Village Rent`, '#f7d66d', 1.05);
      this.callbacks.onChronicle('Village Steward', `Tenants paid ${totalRent}g in morning house rent.`, 'system');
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
    }

    this.ensureSettlementGuards();
    this.checkPositiveDecrees();
  }

  private updateClockAndWeather(dt: number) {
    // Full day-night cycle takes ~180 seconds
    this.worldSave.timeOfDay += dt / 180;
    if (this.worldSave.timeOfDay >= 1) {
      this.worldSave.timeOfDay -= 1;
      this.advanceToNextDawn(0);
    }

    const phase = this.getPhase();
    if (phase !== this.lastPhase) {
      if (phase === 'Dusk') {
        sfx.duskBell();
        sfx.setMusicMood('night');
        this.callbacks.onChronicle('Dusk Bell', 'Shadows lengthen. Light your braziers and shut the gates.', 'omen');
      } else if (phase === 'Night') {
        sfx.setMusicMood('night');
        this.callbacks.onChronicle('Nightfall', 'The fog stirs with encroaching corpses and necromancers!', 'omen');
      } else if (phase === 'Day' || phase === 'Dawn') {
        sfx.setMusicMood('day');
      }
      this.lastPhase = phase;
    }

    // Weather transitions
    this.worldSave.weatherTimer -= dt;
    if (this.worldSave.weatherTimer <= 0) {
      this.worldSave.weatherTimer = 65 + Math.random() * 55;
      const roll = Math.random();
      let nextW: WeatherType = 'clear';
      if (phase === 'Night' && roll < 0.22) nextW = 'blood_moon';
      else if (roll < 0.44) nextW = 'rain';
      else if (roll < 0.72) nextW = 'fog';
      else if (roll < 0.88) nextW = 'frost_gale';
      this.worldSave.weather = nextW;
      this.callbacks.onChronicle('Weather Shift', `The skies shift into ${nextW.replace('_', ' ')}.`, 'system');
    }

    // Periodically regenerate depleted resource nodes whose world-day cooldown elapsed
    if (this.currentZone.kind === 'overworld') {
      this.nodeRespawnTimer += dt;
      if (this.nodeRespawnTimer >= 4.0) {
        this.nodeRespawnTimer = 0;
        this.worldStore.tryRespawnDepletedNodes(this.worldSave.day + this.worldSave.timeOfDay);
      }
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
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.parryWindow = Math.max(0, p.parryWindow - dt);
    this.doorCooldown = Math.max(0, this.doorCooldown - dt);

    // Update aim angle toward mouse
    if (canvas) {
      const camX = this.camera.x - canvas.width / 2;
      const camY = this.camera.y - canvas.height / 2;
      this.mouse.worldX = this.mouse.screenX + camX;
      this.mouse.worldY = this.mouse.screenY + camY;
      p.aimAngle = Math.atan2(this.mouse.worldY - p.y, this.mouse.worldX - p.x);
      p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    }

    // Stealth & Block (Cannot stealth while mounted!)
    const wantsStealth = this.keys.has('c') || this.keys.has('shift');
    if (this.character.activeMount !== 'none') {
      if (wantsStealth && !this.mountStealthWarned) {
        this.mountStealthWarned = true;
        this.spawnFloatingText(p.x, p.y - 24, 'Cannot stealth on a mount!', '#e05545', 0.95);
      }
      if (!wantsStealth) this.mountStealthWarned = false;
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
      p.parryWindow = shield?.parryWindow ?? (eff.dualWielding ? 0.17 : 0.12);
    }
    p.blocking = wantsBlock;

    // Movement (includes Mount Speed Bonus + Boots/Ring Speed Bonus!)
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    const agiSpeed = 138 + (eff.agility - 10) * 3 + eff.mountSpeed + eff.speedBonus;
    let speed = agiSpeed;
    if (p.stealthing) speed *= 0.6;
    if (p.blocking) speed *= 0.55;
    if (this.worldSave.weather === 'frost_gale' && !this.isNearHeat(p.x, p.y)) speed *= 0.88;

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
          this.ensureSettlementGuards();
        }
      }
    }

    const currentTile = this.getTile(tx, ty);
    if (currentTile === 'cobble_path') speed *= 1.2;
    else if (currentTile === 'dirt_path' || currentTile === 'wood_floor' || currentTile === 'stone_floor') speed *= 1.12;
    else if (currentTile === 'wood_bridge') speed *= 1.08;
    else if (currentTile === 'trench' || currentTile === 'irrigated_trench') speed *= 0.68;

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
      this.tryMoveEntity(p, stepX, stepY, 10);
      p.walkPhase += dt * (p.stealthing ? 0.6 : enc.overEncumbered ? 0.65 : 1);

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
    }

    // Hold left click for continuous attack/gather
    if (this.mouse.leftDown && p.attackCooldown <= 0) {
      this.triggerPrimaryAction(this.mouse.worldX, this.mouse.worldY);
    }

    // Regen & Survival meters
    p.stamina = Math.min(this.character.stats.maxStamina, p.stamina + (p.blocking ? 6 : 19) * dt);
    p.mana = Math.min(this.character.stats.maxMana, p.mana + (4.5 + this.character.stats.arcana * 0.25) * dt);
    p.hunger = Math.max(0, p.hunger - 0.35 * dt);

    const nearHeat = this.isNearHeat(p.x, p.y);
    if (nearHeat) {
      p.warmth = Math.min(100, p.warmth + 14 * dt);
      if (this.getPhase() === 'Day') {
        p.hp = Math.min(this.character.stats.maxHp, p.hp + 1.5 * dt);
      }
    } else {
      const chill =
        this.worldSave.weather === 'frost_gale'
          ? 2.2
          : this.worldSave.weather === 'rain'
            ? 1.1
            : this.getPhase() === 'Night'
              ? 0.9
              : 0.25;
      p.warmth = Math.max(0, p.warmth - chill * dt);
    }

    if (p.hunger <= 0 || p.warmth <= 0) {
      p.hp = Math.max(1, p.hp - 1.5 * dt);
    }
  }

  private isNearHeat(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const t = this.getTile(tx + dx, ty + dy);
        if (t === 'hearth' || t === 'torch_post' || t === 'forge') return true;
      }
    }
    return false;
  }

  private tryMoveEntity(
    ent: { x: number; y: number },
    mx: number,
    my: number,
    radius: number,
    tileLookup?: (tx: number, ty: number) => TileType,
    blockGates = false
  ) {
    const nx = ent.x + mx;
    if (!this.collidesAt(nx, ent.y, radius, tileLookup, blockGates)) {
      ent.x = nx;
    }
    const ny = ent.y + my;
    if (!this.collidesAt(ent.x, ny, radius, tileLookup, blockGates)) {
      ent.y = ny;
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
    for (const [cx, cy] of candidates) {
      const t = this.worldStore.getTile(cx, cy);
      if (!isTileSolid(t)) return { tx: cx, ty: cy };
    }
    return { tx: doorTx, ty: doorTy + 1 };
  }

  private getBuildingInfoForDoor(tx: number, ty: number): {
    kind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'house';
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
    const nearTown = this.towns.find((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 18);

    if (knownKind) {
      const townPrefix = nearTown ? `${nearTown.name} ` : 'Frontier ';
      const isStone = knownKind === 'hall' || knownKind === 'smithy';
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
                : `${townPrefix}Cottage`,
        width: knownKind === 'hall' ? 13 : knownKind === 'cottage' ? 9 : 11,
        height: knownKind === 'cottage' ? 7 : 9,
        wallTile: isStone ? 'stone_wall' : 'wood_wall',
        floorTile: isStone ? 'stone_floor' : 'wood_floor',
        isCustom: false,
        enclosed: true,
      };
    }

    // Survey player-built structure around door by connected same-material walls & roofs
    let stoneAdj = 0;
    let brickAdj = 0;
    let woodAdj = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nt = this.worldStore.getTile(tx + dx, ty + dy);
        if (nt === 'stone_wall' || nt === 'stone_roof') stoneAdj += 1;
        else if (nt === 'brick_wall') brickAdj += 1;
        else if (nt === 'wood_wall' || nt === 'wood_roof') woodAdj += 1;
      }
    }
    const useBrick = brickAdj > stoneAdj && brickAdj >= woodAdj;
    const useStone = !useBrick && stoneAdj > woodAdj;
    const matchWall: TileType = useBrick ? 'brick_wall' : useStone ? 'stone_wall' : 'wood_wall';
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
    for (const crop of this.crops.values()) {
      if (isRaining || (!crop.watered && this.isTileIrrigated(crop.tx, crop.ty))) {
        crop.watered = true;
      }
      if (crop.stage >= 3) continue;
      const rate = crop.watered ? 6.5 : 2.2;
      crop.growthProgress += rate * dt;
      if (crop.growthProgress >= 100) {
        crop.growthProgress = 0;
        crop.stage = Math.min(3, crop.stage + 1);
        this.callbacks.onSyncCrop?.(crop, false);
      }
    }
  }

  private updateColonists(dt: number) {
    const hearthX = HEARTH_TX * TILE_SIZE + 16;
    const hearthY = HEARTH_TY * TILE_SIZE + 16;

    for (const col of this.colonists) {
      const prevColX = col.x;
      const prevColY = col.y;
      this.ensureNotStuck(col, 9);
      col.attackCooldown = Math.max(0, col.attackCooldown - dt);
      col.hitFlash = Math.max(0, col.hitFlash - dt);
      col.hunger = Math.max(0, col.hunger - 0.25 * dt);
      col.warmth = this.isNearHeat(col.x, col.y)
        ? Math.min(100, col.warmth + 12 * dt)
        : Math.max(0, col.warmth - (this.worldSave.weather === 'frost_gale' ? 1.5 : 0.4) * dt);

      // Needs override: eat from player/camp berries/bread if hungry
      if (col.hunger < 30) {
        col.state = 'eat';
        if (this.consumeItem('berries', 1) || this.consumeItem('bread', 1)) {
          col.hunger = Math.min(100, col.hunger + 45);
          col.morale = Math.min(100, col.morale + 5);
        }
      }

      // Find nearest enemy within 260px
      let nearestEnemy: Enemy | null = null;
      let bestDist = 260;
      for (const en of this.enemies) {
        const d = Math.hypot(en.x - col.x, en.y - col.y);
        if (d < bestDist) {
          bestDist = d;
          nearestEnemy = en;
        }
      }

      if (nearestEnemy) {
        col.state = 'combat';
        const dx = nearestEnemy.x - col.x;
        const dy = nearestEnemy.y - col.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        col.facing = dx >= 0 ? 1 : -1;

        if (col.role === 'vanguard') {
          if (dist > 34) {
            this.tryMoveEntity(col, (dx / dist) * 88 * dt, (dy / dist) * 88 * dt, 9);
          } else if (col.attackCooldown <= 0) {
            col.attackCooldown = 0.85;
            this.damageEnemy(nearestEnemy, 18, false, (dx / dist) * 90, (dy / dist) * 90);
          }
        } else if (col.role === 'ranger' || col.role === 'acolyte') {
          if (dist < 110) {
            this.tryMoveEntity(col, (-dx / dist) * 70 * dt, (-dy / dist) * 70 * dt, 9);
          } else if (dist > 200) {
            this.tryMoveEntity(col, (dx / dist) * 70 * dt, (dy / dist) * 70 * dt, 9);
          }
          if (col.attackCooldown <= 0) {
            col.attackCooldown = col.role === 'ranger' ? 1.1 : 1.3;
            const ang = Math.atan2(dy, dx);
            this.projectiles.push({
              id: `cp_${Math.random()}`,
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
            // Acolytes also heal player gently
            if (col.role === 'acolyte' && this.player.hp < this.character.stats.maxHp) {
              this.player.hp = Math.min(this.character.stats.maxHp, this.player.hp + 5);
            }
          }
        } else {
          // Artisan fights lightly only when very close
          if (dist < 42 && col.attackCooldown <= 0) {
            col.attackCooldown = 1.2;
            this.damageEnemy(nearestEnemy, 10, false);
          }
        }
      } else if (col.warmth < 35) {
        col.state = 'warm';
        const dx = hearthX - col.x;
        const dy = hearthY - col.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 48) {
          this.tryMoveEntity(col, (dx / dist) * 72 * dt, (dy / dist) * 72 * dt, 9);
        }
      } else if (col.role === 'artisan') {
        col.state = 'gather';
        // Patrol near hearth and slowly generate wood/stone + repair damaged walls!
        const dx = hearthX + Math.cos(this.simTime * 0.4 + col.x * 0.01) * 90 - col.x;
        const dy = hearthY + Math.sin(this.simTime * 0.4 + col.y * 0.01) * 90 - col.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          this.tryMoveEntity(col, (dx / dist) * 58 * dt, (dy / dist) * 58 * dt, 9);
        }
        if (col.attackCooldown <= 0) {
          col.attackCooldown = 9;
          this.addItem(Math.random() < 0.6 ? 'wood' : 'stone', 1);
          // Repair any damaged wall nearby
          for (const [k, hpObj] of this.tileHp.entries()) {
            if (hpObj.hp < hpObj.maxHp) {
              hpObj.hp = Math.min(hpObj.maxHp, hpObj.hp + 18);
              const [rx, ry] = k.split(',').map(Number);
              this.spawnParticles(rx * TILE_SIZE + 16, ry * TILE_SIZE + 16, '#f7d66d', 4, 30);
              break;
            }
          }
        }
      } else if (col.role === 'farmer') {
        col.state = 'farm';
        // Scan tilled_soil tiles within 16 tiles of the Hearth for harvest, watering, or planting
        let targetTx: number | null = null;
        let targetTy: number | null = null;
        let taskKind: 'harvest' | 'water' | 'plant' | null = null;
        let bestTaskScore = 9999;

        const hasSeedItem =
          this.character.inventory.find((i) => i.id === 'wheat_seed' && i.count > 0) ||
          this.character.inventory.find((i) => i.id === 'sunroot_seed' && i.count > 0) ||
          this.character.inventory.find((i) => i.id === 'flax_seed' && i.count > 0) ||
          this.character.inventory.find((i) => i.id === 'nightshade_seed' && i.count > 0);

        for (let dy = -16; dy <= 16; dy++) {
          for (let dx = -16; dx <= 16; dx++) {
            const ftx = HEARTH_TX + dx;
            const fty = HEARTH_TY + dy;
            if (this.getTile(ftx, fty) !== 'tilled_soil') continue;
            const crop = this.crops.get(`${ftx},${fty}`);
            const tileDist = Math.hypot(ftx * TILE_SIZE + 16 - col.x, fty * TILE_SIZE + 16 - col.y);

            if (crop && crop.stage >= 3) {
              const score = tileDist * 0.5;
              if (score < bestTaskScore) {
                bestTaskScore = score;
                targetTx = ftx;
                targetTy = fty;
                taskKind = 'harvest';
              }
            } else if (crop && !crop.watered) {
              const score = 200 + tileDist * 0.7;
              if (score < bestTaskScore) {
                bestTaskScore = score;
                targetTx = ftx;
                targetTy = fty;
                taskKind = 'water';
              }
            } else if (!crop && hasSeedItem) {
              const score = 400 + tileDist;
              if (score < bestTaskScore) {
                bestTaskScore = score;
                targetTx = ftx;
                targetTy = fty;
                taskKind = 'plant';
              }
            }
          }
        }

        if (targetTx !== null && targetTy !== null && taskKind) {
          const txPx = targetTx * TILE_SIZE + 16;
          const tyPx = targetTy * TILE_SIZE + 16;
          const dx = txPx - col.x;
          const dy = tyPx - col.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          col.facing = dx >= 0 ? 1 : -1;
          if (dist > 26) {
            this.tryMoveEntity(col, (dx / dist) * 66 * dt, (dy / dist) * 66 * dt, 9);
          } else if (col.attackCooldown <= 0) {
            const key = `${targetTx},${targetTy}`;
            const crop = this.crops.get(key);
            if (taskKind === 'harvest' && crop && crop.stage >= 3) {
              this.crops.delete(key);
              this.callbacks.onSyncCrop?.(crop, true);
              if (crop.type === 'wheat') {
                this.addItem('wheat_grain', 2);
                this.addItem('wheat_seed', 2);
              } else if (crop.type === 'sunroot') {
                this.addItem('berries', 2);
                this.addItem('sunroot_seed', 1);
              } else if (crop.type === 'nightshade') {
                this.addItem('shadow_herb', 2);
                this.addItem('nightshade_seed', 1);
              } else if (crop.type === 'flax') {
                this.addItem('flax_fiber', 2);
                this.addItem('flax_seed', 2);
              } else {
                this.addItem('wood', 4);
              }
              const seedId =
                crop.type === 'wheat'
                  ? 'wheat_seed'
                  : crop.type === 'sunroot'
                    ? 'sunroot_seed'
                    : crop.type === 'flax'
                      ? 'flax_seed'
                      : crop.type === 'nightshade'
                        ? 'nightshade_seed'
                        : null;
              if (seedId && this.consumeItem(seedId, 1)) {
                const replanted: CropPlot = {
                  tx: targetTx,
                  ty: targetTy,
                  type: crop.type,
                  stage: 0,
                  growthProgress: 0,
                  watered: this.worldSave.weather === 'rain' || this.isTileIrrigated(targetTx, targetTy),
                };
                this.crops.set(key, replanted);
                this.callbacks.onSyncCrop?.(replanted, false);
              }
              this.spawnParticles(txPx, tyPx, '#f7d66d', 6, 36);
              this.spawnFloatingText(txPx, tyPx - 14, `${col.name.split(' ')[0]} Harvested!`, '#f7d66d', 0.8);
              col.attackCooldown = 2.0;
            } else if (taskKind === 'water' && crop && !crop.watered) {
              crop.watered = true;
              this.callbacks.onSyncCrop?.(crop, false);
              this.spawnParticles(txPx, tyPx, '#63a6c9', 5, 32);
              col.attackCooldown = 1.6;
            } else if (taskKind === 'plant' && !crop && hasSeedItem && hasSeedItem.cropToPlant) {
              if (this.consumeItem(hasSeedItem.id, 1)) {
                const planted: CropPlot = {
                  tx: targetTx,
                  ty: targetTy,
                  type: hasSeedItem.cropToPlant,
                  stage: 0,
                  growthProgress: 0,
                  watered: this.worldSave.weather === 'rain' || this.isTileIrrigated(targetTx, targetTy),
                };
                this.crops.set(key, planted);
                this.callbacks.onSyncCrop?.(planted, false);
                this.spawnParticles(txPx, tyPx, '#99b84f', 5, 28);
                col.attackCooldown = 1.8;
              }
            }
          }
        } else {
          // Patrol near Hearth farmland when caught up
          const angle = (this.colonists.indexOf(col) * 1.9) + this.simTime * 0.25;
          const targetX = hearthX + Math.cos(angle) * 76;
          const targetY = hearthY + Math.sin(angle) * 76;
          const dx = targetX - col.x;
          const dy = targetY - col.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14) {
            col.facing = dx >= 0 ? 1 : -1;
            this.tryMoveEntity(col, (dx / dist) * 52 * dt, (dy / dist) * 52 * dt, 9);
          }
        }
      } else {
        col.state = 'idle';
        // Guard perimeter around Hearth
        const angle = (this.colonists.indexOf(col) * 2.1) + this.simTime * 0.15;
        const targetX = hearthX + Math.cos(angle) * 85;
        const targetY = hearthY + Math.sin(angle) * 85;
        const dx = targetX - col.x;
        const dy = targetY - col.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 16) {
          col.facing = dx >= 0 ? 1 : -1;
          this.tryMoveEntity(col, (dx / dist) * 56 * dt, (dy / dist) * 56 * dt, 9);
        }
      }
      const invDt = 1 / Math.max(dt, 0.0001);
      col.vx = (col.x - prevColX) * invDt;
      col.vy = (col.y - prevColY) * invDt;
    }
  }

  private npcGreetTimer = 0;
  private hasGreetedOnEntry = false;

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

    for (const npc of this.npcs) {
      if (npc.recruited || npc.dead) continue;
      const prevNpcX = npc.x;
      const prevNpcY = npc.y;
      const prevNpcZone = npc.insideZoneId;
      try {
      if (npc.hitFlash && npc.hitFlash > 0) {
        npc.hitFlash = Math.max(0, npc.hitFlash - dt);
      }

      // Initialize schedule fields while preserving assigned cottage homeTx/homeTy
      if (!npc.schedulePhase) {
        npc.schedulePhase =
          npc.occupation === 'farmer' || npc.occupation === 'blacksmith' || npc.occupation === 'miller'
            ? 'work'
            : 'wander';
        npc.scheduleTimer = 4 + Math.random() * 6;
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
      if (npc.attackCooldown && npc.attackCooldown > 0) {
        npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
      }
      if (npc.swingTimer && npc.swingTimer > 0) {
        npc.swingTimer = Math.max(0, npc.swingTimer - dt);
      }

      const isActiveGuard = npc.occupation === 'guard' && !npc.canRecruit;
      npc.scheduleTimer = (npc.scheduleTimer ?? 0) - dt;
      if ((npc.scheduleTimer ?? 0) <= 0) {
        if (isActiveGuard) {
          // Town guards patrol gates & ramparts round the clock
          npc.schedulePhase = Math.random() < 0.72 ? 'work' : 'wander';
          npc.scheduleTimer = 6 + Math.random() * 5;
        } else if (phase === 'Night') {
          npc.schedulePhase = 'rest';
          npc.scheduleTimer = 8 + Math.random() * 6;
        } else if (phase === 'Dawn' || (timeOfDay >= 0.08 && timeOfDay < 0.12)) {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 5 + Math.random() * 4;
        } else if (phase === 'Dusk') {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 5 + Math.random() * 3;
        } else {
          const workChance =
            npc.occupation === 'farmer' || npc.occupation === 'blacksmith' || npc.occupation === 'miller' ? 0.9 : 0.5;
          npc.schedulePhase = Math.random() < workChance ? 'work' : 'wander';
          npc.scheduleTimer = 8 + Math.random() * 8;
        }
      }

      // Determine which interior building (if any) this NPC wants to be inside right now
      let desiredDoor: { tx: number; ty: number } | null = null;
      if (!isActiveGuard) {
        if (npc.schedulePhase === 'rest' && npc.homeDoorTx !== undefined && npc.homeDoorTy !== undefined) {
          desiredDoor = { tx: npc.homeDoorTx, ty: npc.homeDoorTy };
        } else if (npc.schedulePhase === 'work' && npc.workDoorTx !== undefined && npc.workDoorTy !== undefined) {
          desiredDoor = { tx: npc.workDoorTx, ty: npc.workDoorTy };
        }
      }
      const desiredBuilding = desiredDoor ? this.getBuildingInfoForDoor(desiredDoor.tx, desiredDoor.ty) : null;

      // 1. NPC is currently INSIDE a building interior instance
      if (npc.insideZoneId) {
        const floor = npc.insideFloor ?? 1;
        const fm = this.interiorMaps.get(`${npc.insideZoneId}:${floor}`);
        if (!fm) {
          npc.insideZoneId = undefined;
          npc.insideFloor = undefined;
          continue;
        }
        const interiorTile = (tx: number, ty: number): TileType => {
          if (tx < 0 || ty < 0 || tx >= fm.width || ty >= fm.height) return 'stone_wall';
          return fm.tiles[ty * fm.width + tx] ?? 'stone_wall';
        };
        const exitDoorX = Math.floor(fm.width / 2) * TILE_SIZE + 16;
        const exitDoorY = (fm.height - 2) * TILE_SIZE + 16;

        // If NPC should no longer be in this building, walk to the interior door and exit to overworld
        if (!desiredBuilding || desiredBuilding.zoneId !== npc.insideZoneId) {
          const dx = exitDoorX - npc.x;
          const dy = exitDoorY - npc.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          if (dist > 14) {
            this.tryMoveEntity(npc, (dx / dist) * 44 * dt, (dy / dist) * 44 * dt, 9, interiorTile);
            npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.7;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          } else {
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
            if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 220) {
              this.spawnParticles(npc.x, npc.y, '#cfa16b', 4, 24);
            }
          }
          continue;
        }

        // Stay inside building: Blacksmith/Miller work at station; residents rest near hearth/bedroll
        const targetTx =
          npc.occupation === 'blacksmith' || npc.occupation === 'miller'
            ? Math.floor(fm.width / 2) + Math.sin(this.simTime * 0.6 + npc.x * 0.01) * 1.4
            : 2.5 + Math.cos(this.simTime * 0.3 + npc.y * 0.01) * 0.8;
        const targetTy = npc.occupation === 'blacksmith' || npc.occupation === 'miller' ? 3.2 : 3.2;
        const targetX = targetTx * TILE_SIZE + 16;
        const targetY = targetTy * TILE_SIZE + 16;
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist > 10) {
          this.tryMoveEntity(npc, (dx / dist) * 32 * dt, (dy / dist) * 32 * dt, 9, interiorTile);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.5;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.2);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        } else {
          // Sweep gaze gently inside room (e.g. glancing toward room/doorway)
          const sweepTarget = Math.PI / 2 + Math.sin(this.simTime * 0.75 + (npc.homeTx ?? 1)) * 0.85;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? Math.PI / 2, sweepTarget, dt * 1.6);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          if ((npc.workCooldown ?? 0) <= 0 && this.currentZone.kind === 'interior' && this.currentZone.id === npc.insideZoneId) {
            if (npc.occupation === 'blacksmith') {
              this.spawnParticles(npc.x, npc.y - 6, '#f29d38', 4, 30);
            } else if (npc.occupation === 'miller') {
              this.spawnParticles(npc.x, npc.y - 6, '#f5efe4', 4, 22);
            }
            npc.workCooldown = 3.2;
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
            const dx = sx - npc.x;
            const dy = sy - npc.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 36) {
              this.tryMoveEntity(npc, (dx / dist) * 52 * dt, (dy / dist) * 52 * dt, 9, owTile);
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              npc.walkPhase = (npc.walkPhase ?? 0) + dt;
            } else {
              // Claim property only if town treasury & appraised fair price allow it
              const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
              const econ = econMap[targetBuilding.townName];
              const fairAppraisal = Math.max(
                40,
                Math.round((targetBuilding.tileCount * 5 + targetBuilding.floors * 28) * (econ?.housingDemand ?? 1))
              );
              if (targetBuilding.mode === 'for_sale') {
                if (
                  targetBuilding.priceGold > fairAppraisal * 1.45 ||
                  (econ && econ.treasuryGold < Math.min(targetBuilding.priceGold, 45))
                ) {
                  continue;
                }
                targetBuilding.mode = 'sold';
                targetBuilding.buyerOrTenantName = npc.name;
                targetBuilding.buyerNpcId = npc.id;
                this.character.gold += targetBuilding.priceGold;
                if (econ) {
                  econ.treasuryGold = Math.max(25, econ.treasuryGold - Math.min(targetBuilding.priceGold, econ.treasuryGold - 25));
                  econ.housingDemand = Number(Math.max(0.65, econ.housingDemand - 0.12).toFixed(2));
                }
                this.character.factions[targetBuilding.factionId] =
                  (this.character.factions[targetBuilding.factionId] ?? 0) + 12;
                this.spawnFloatingText(sx, sy - 22, `Sold! +${targetBuilding.priceGold}g`, '#f7d66d', 1.15);
                this.callbacks.onChronicle(
                  npc.name,
                  `Inspected your deed sign in ${targetBuilding.townName} and purchased the home for ${targetBuilding.priceGold}g!`,
                  'npc'
                );
              } else {
                if (targetBuilding.rentPerDay > Math.max(20, Math.round(fairAppraisal * 0.4))) {
                  continue;
                }
                targetBuilding.mode = 'rented';
                targetBuilding.buyerOrTenantName = npc.name;
                targetBuilding.buyerNpcId = npc.id;
                this.character.gold += targetBuilding.rentPerDay;
                if (econ) {
                  econ.treasuryGold = Math.max(20, econ.treasuryGold - Math.min(targetBuilding.rentPerDay, econ.treasuryGold - 20));
                  econ.housingDemand = Number(Math.max(0.65, econ.housingDemand - 0.1).toFixed(2));
                }
                this.character.factions[targetBuilding.factionId] =
                  (this.character.factions[targetBuilding.factionId] ?? 0) + 8;
                this.spawnFloatingText(sx, sy - 22, `Rented! +${targetBuilding.rentPerDay}g/day`, '#63e6be', 1.1);
                this.callbacks.onChronicle(
                  npc.name,
                  `Signed the lease at ${targetBuilding.townName} (${targetBuilding.rentPerDay}g daily rent).`,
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

      // If NPC wants to enter a building via its front door, walk to outside doorstep & step through the door!
      if (desiredDoor && desiredBuilding) {
        const outside = this.getDoorOutsideTile(desiredDoor.tx, desiredDoor.ty);
        const outX = outside.tx * TILE_SIZE + 16;
        const outY = outside.ty * TILE_SIZE + 16;
        const dx = outX - npc.x;
        const dy = outY - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist > 20) {
          this.tryMoveEntity(npc, (dx / dist) * 46 * dt, (dy / dist) * 46 * dt, 9, owTile);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.7;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        } else {
          // Use the door to enter the building interior map instance
          const fm =
            this.interiorMaps.get(`${desiredBuilding.zoneId}:1`) ??
            this.buildBuildingFloor(desiredBuilding.zoneId, 1, desiredBuilding.kind);
          if (this.currentZone.kind === 'overworld' && Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 220) {
            this.spawnParticles(desiredDoor.tx * TILE_SIZE + 16, desiredDoor.ty * TILE_SIZE + 16, '#cfa16b', 4, 24);
          }
          npc.insideZoneId = desiredBuilding.zoneId;
          npc.insideFloor = 1;
          npc.x = Math.floor(fm.width / 2) * TILE_SIZE + 16;
          npc.y = (fm.height - 2) * TILE_SIZE + 16;
          npc.lookAngle = -Math.PI / 2;
          if (this.currentZone.kind === 'interior' && this.currentZone.id === desiredBuilding.zoneId) {
            this.spawnParticles(npc.x, npc.y, '#cfa16b', 4, 24);
            sfx.build();
          }
        }
        continue;
      }

      const homeX = (npc.homeTx ?? Math.floor(npc.x / TILE_SIZE)) * TILE_SIZE + 16;
      const homeY = (npc.homeTy ?? Math.floor(npc.y / TILE_SIZE)) * TILE_SIZE + 16;

      // Active settlement guard defense against nearby hostile enemies
      if (this.currentZone.kind === 'overworld' && npc.occupation === 'guard' && this.enemies.length > 0) {
        const isArcher =
          npc.guardKind === 'archer' || npc.spriteKey === 'guard_archer' || npc.spriteKey === 'ranger';
        const detectRange = isArcher ? 295 : 165;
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
              this.tryMoveEntity(npc, (-dx / dist) * 42 * dt, (-dy / dist) * 42 * dt, 9, owTile);
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.6;
            }
            if ((npc.attackCooldown ?? 0) <= 0 && dist <= 290) {
              npc.attackCooldown = 1.25;
              const spd = 360;
              this.projectiles.push({
                id: `gproj_${Date.now()}_${Math.random()}`,
                owner: 'colonist',
                killSource: 'village_tower',
                x: npc.x + Math.cos(aimAng) * 14,
                y: npc.y + Math.sin(aimAng) * 14,
                vx: Math.cos(aimAng) * spd,
                vy: Math.sin(aimAng) * spd,
                radius: 4,
                damage: 20,
                color: '#e8e6e1',
                life: 0.9,
                maxLife: 0.9,
                piercedIds: [],
                bouncesLeft: 0,
              });
              sfx.swing(true);
            }
            continue;
          } else {
            const distFromPost = Math.hypot(npc.x - homeX, npc.y - homeY);
            if (dist > 40 && distFromPost < 210) {
              this.tryMoveEntity(npc, (dx / dist) * 68 * dt, (dy / dist) * 68 * dt, 9, owTile);
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.95;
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
        const dx = homeX - npc.x;
        const dy = homeY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 24) {
          this.tryMoveEntity(npc, (dx / dist) * 26 * dt, (dy / dist) * 26 * dt, 9, owTile);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.35;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 3.5);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        } else {
          const restGaze = Math.sin(this.simTime * 0.35 + (npc.homeTx ?? 0)) * 0.7;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, restGaze, dt * 1.1);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'eat') {
        const dx = homeX - npc.x;
        const dy = homeY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 20) {
          this.tryMoveEntity(npc, (dx / dist) * 40 * dt, (dy / dist) * 40 * dt, 9, owTile);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.5;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.2);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        } else {
          const eatGaze = Math.PI / 2 + Math.sin(this.simTime * 0.6 + (npc.homeTy ?? 0)) * 0.8;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, eatGaze, dt * 1.4);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'wander') {
        const wanderRadius = 56;
        const angle = (this.simTime * 0.25 + (npc.homeTx ?? 0) * 1.7 + (npc.homeTy ?? 0)) % (Math.PI * 2);
        const targetX = homeX + Math.cos(angle) * wanderRadius;
        const targetY = homeY + Math.sin(angle) * wanderRadius;
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist > 14) {
          this.tryMoveEntity(npc, (dx / dist) * 32 * dt, (dy / dist) * 32 * dt, 9, owTile);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.6;
          npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 3.8);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        } else {
          npc.lookAngle = normalizeAngle((npc.lookAngle ?? 0) + dt * 0.7);
          npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'work') {
        if (npc.occupation === 'farmer') {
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
            const dxA = tendAnimal.x - npc.x;
            const dyA = tendAnimal.y - npc.y;
            const distA = Math.max(1, Math.hypot(dxA, dyA));
            if (distA > 32) {
              // Steer through nearest pen_gate if direct path hits a fence
              let steerX = tendAnimal.x;
              let steerY = tendAnimal.y;
              const midTx = Math.floor(((npc.x + tendAnimal.x) * 0.5) / TILE_SIZE);
              const midTy = Math.floor(((npc.y + tendAnimal.y) * 0.5) / TILE_SIZE);
              const npcTile = owTile(Math.floor(npc.x / TILE_SIZE), Math.floor(npc.y / TILE_SIZE));
              const anTx = Math.floor(tendAnimal.x / TILE_SIZE);
              const anTy = Math.floor(tendAnimal.y / TILE_SIZE);
              const inSamePen =
                tendAnimal.penBounds &&
                Math.floor(npc.x / TILE_SIZE) >= tendAnimal.penBounds.minTx &&
                Math.floor(npc.x / TILE_SIZE) <= tendAnimal.penBounds.maxTx &&
                Math.floor(npc.y / TILE_SIZE) >= tendAnimal.penBounds.minTy &&
                Math.floor(npc.y / TILE_SIZE) <= tendAnimal.penBounds.maxTy;
              if (tendAnimal.penBounds && !inSamePen && npcTile !== 'pen_gate') {
                let bestGateDist = Infinity;
                for (let gy = tendAnimal.penBounds.minTy - 1; gy <= tendAnimal.penBounds.maxTy + 1; gy++) {
                  for (let gx = tendAnimal.penBounds.minTx - 1; gx <= tendAnimal.penBounds.maxTx + 1; gx++) {
                    if (owTile(gx, gy) === 'pen_gate') {
                      const gpx = gx * TILE_SIZE + 16;
                      const gpy = gy * TILE_SIZE + 16;
                      const gd = Math.hypot(gpx - npc.x, gpy - npc.y);
                      if (gd < bestGateDist) {
                        bestGateDist = gd;
                        steerX = gpx;
                        steerY = gpy;
                      }
                    }
                  }
                }
              } else if (owTile(midTx, midTy) === 'wood_fence' || (anTx === midTx && anTy === midTy)) {
                steerX = tendAnimal.x;
                steerY = tendAnimal.y;
              }
              const sdx = steerX - npc.x;
              const sdy = steerY - npc.y;
              const sdist = Math.max(1, Math.hypot(sdx, sdy));
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(sdy, sdx), dt * 4.5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              const prevX = npc.x;
              const prevY = npc.y;
              this.tryMoveEntity(npc, (sdx / sdist) * 48 * dt, (sdy / sdist) * 48 * dt, 9, owTile);
              if (Math.hypot(npc.x - prevX, npc.y - prevY) < 0.15) {
                // Slide perpendicular around obstacles
                this.tryMoveEntity(npc, (-sdy / sdist) * 42 * dt, (sdx / sdist) * 42 * dt, 9, owTile);
              }
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.75;
            } else if ((npc.workCooldown ?? 0) <= 0) {
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dyA, dxA), dt * 5);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
              tendAnimal.hp = Math.min(tendAnimal.maxHp, tendAnimal.hp + 12);
              tendAnimal.produceCooldown = Math.max(0, (tendAnimal.produceCooldown ?? 0) - 20);
              tendAnimal.tendedCooldown = 28;
              npc.workCooldown = 2.6;
              if (this.currentZone.kind === 'overworld') {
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
            const dx = txPx - npc.x;
            const dy = tyPx - npc.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.5);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
            if (dist > 28) {
              this.tryMoveEntity(npc, (dx / dist) * 48 * dt, (dy / dist) * 48 * dt, 9, owTile);
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.75;
            } else if ((npc.workCooldown ?? 0) <= 0) {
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
                if (this.currentZone.kind === 'overworld') {
                  if (Math.random() < 0.35 && this.drops.length < 40) {
                    const seedDrop =
                      crop.type === 'wheat'
                        ? 'wheat_seed'
                        : crop.type === 'flax'
                          ? 'flax_seed'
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
                const mod = Math.abs(targetTx + targetTy * 3) % 6;
                const cType = mod === 3 ? 'sunroot' : mod === 4 ? 'flax' : mod === 5 ? 'nightshade' : 'wheat';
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
            const angle = (this.simTime * 0.35 + fieldCx) % (Math.PI * 2);
            const targetX = fieldCx * TILE_SIZE + 16 + Math.cos(angle) * 44;
            const targetY = fieldCy * TILE_SIZE + 16 + Math.sin(angle) * 36;
            const dx = targetX - npc.x;
            const dy = targetY - npc.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            if (dist > 12) {
              this.tryMoveEntity(npc, (dx / dist) * 38 * dt, (dy / dist) * 38 * dt, 9, owTile);
              npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.65;
              npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.0);
              npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
            }
          }
        } else {
          const workRadius = 70;
          const angle = (this.simTime * 0.3 + (npc.homeTx ?? 0) * 0.5) % (Math.PI * 2);
          const targetX = homeX + Math.cos(angle) * workRadius;
          const targetY = homeY + Math.sin(angle) * workRadius;
          const dx = targetX - npc.x;
          const dy = targetY - npc.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          if (dist > 12) {
            this.tryMoveEntity(npc, (dx / dist) * 44 * dt, (dy / dist) * 44 * dt, 9, owTile);
            npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.7;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, Math.atan2(dy, dx), dt * 4.2);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
          } else {
            const guardSweep = Math.sin(this.simTime * 0.7 + (npc.homeTx ?? 0)) * 0.9;
            npc.lookAngle = rotateTowardsAngle(npc.lookAngle ?? 0, guardSweep, dt * 1.4);
            npc.facing = Math.cos(npc.lookAngle) >= 0 ? 1 : -1;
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
  }

  private generateNpcGreeting(npc: WorldNPC, standing: string): string {
    const greetings: Record<string, string[]> = {
      patron: [
        'The ember flickers, child of another world. I pulled you through the veil — now prove your worth.',
        'You walk again, Hearthbound. The fog grows restless. Fortify before dusk.',
      ],
      merchant: [
        'Traveler! Step closer to the fire. I have goods and news of the roads — if your coin holds.',
        'A new face! I am the quartermaster here. Trade, talk, or be on your way.',
      ],
      guild: [
        'Another recruit for the frontier? Good. We need every blade we can get.',
        'Well met. The Guild has work for those willing to bleed for it.',
      ],
      refugee: [
        'You look like you can handle yourself. I have been waiting for someone to follow.',
        'The roads are not safe. But together, perhaps we can hold back the dark.',
      ],
      hermit: [
        'The runestones hum with warning. You feel it too, do you not?',
        'I have seen your kind in the visions. Aurelion sent you. I will aid where I can.',
      ],
      stablemaster: [
        'Looking for a mount? I have steeds that can outrun the fog itself.',
        'A rider! Good. The frontier is no place for slow feet. Come see my stock.',
      ],
    };

    const pool = greetings[npc.faction] || greetings.refugee;
    let g = pool[Math.floor(Math.random() * pool.length)];

    if (standing === 'Unfriendly') {
      g = `Hold, ${this.character.name}. Your standing here is poor. Earn trust before asking favors.`;
    } else if (standing === 'Exalted') {
      g = `Legend walks among us! ${npc.name} bows deeply. The bastion is yours to command.`;
    } else if (standing === 'Honored') {
      g = `${npc.name} nods with respect. "Your deeds echo through the frontier. How can I serve?"`;
    }
    return g;
  }

  private updateWatchtowers(dt: number) {
    if (this.enemies.length === 0) return;
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    for (let ty = pty - 16; ty <= pty + 16; ty++) {
      for (let tx = ptx - 16; tx <= ptx + 16; tx++) {
        if (this.getTile(tx, ty) !== 'watchtower') continue;
        const key = `${tx},${ty}`;
        const cd = (this.watchtowerTimers.get(key) ?? 0) - dt;
        if (cd <= 0) {
          const wx = tx * TILE_SIZE + 16;
          const wy = ty * TILE_SIZE + 16;
          const target = this.enemies.find((e) => Math.hypot(e.x - wx, e.y - wy) < 250);
          if (target) {
            this.watchtowerTimers.set(key, 1.45);
            const ang = Math.atan2(target.y - wy, target.x - wx);
            const isPlayerBuilt = this.tileOverrides.has(key);
            this.projectiles.push({
              id: `wt_${Math.random()}`,
              owner: 'colonist',
              killSource: isPlayerBuilt ? 'player_tower' : 'village_tower',
              x: wx,
              y: wy,
              vx: Math.cos(ang) * 340,
              vy: Math.sin(ang) * 340,
              damage: 22,
              radius: 5,
              life: 0.85,
              maxLife: 0.85,
              color: '#f29d38',
              element: 'fire',
              piercedIds: [],
              bouncesLeft: 0,
            });
          }
        } else {
          this.watchtowerTimers.set(key, cd);
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    if (this.currentZone.kind === 'interior') return;
    const phase = this.getPhase();
    const isNight = phase === 'Night' || phase === 'Dusk' || this.worldSave.weather === 'blood_moon';
    const maxEnemies = isNight
      ? Math.min(30, 6 + this.worldSave.day * 3 + (this.worldSave.weather === 'blood_moon' ? 8 : 0))
      : 4;

    if (this.currentZone.kind === 'overworld') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
        this.spawnTimer = isNight ? Math.max(2.0, 5.5 - this.worldSave.day * 0.3) : 12;
        this.spawnWaveEnemy(isNight);
      }
    }

    const hearthX = HEARTH_TX * TILE_SIZE + 16;
    const hearthY = HEARTH_TY * TILE_SIZE + 16;
    const phaseNorm = this.worldSave.timeOfDay;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      en.hitFlash = Math.max(0, en.hitFlash - dt);
      en.attackCooldown = Math.max(0, en.attackCooldown - dt);

      if (en.staggerTimer > 0) {
        en.staggerTimer -= dt;
        continue;
      }

      // Initialize AI state, patrol point, and vision cone angle
      if (!en.aiState) {
        en.aiState = 'patrol';
        en.patrolX = en.x;
        en.patrolY = en.y;
        en.patrolTimer = 2 + Math.random() * 4;
        en.detectRange = en.kind === 'fog_stalker' || en.kind === 'dire_bat' ? 295
          : en.kind === 'wraith' ? 265
          : en.kind === 'necromancer' || en.kind === 'bone_archer' ? 275
          : en.kind === 'plague_rider' ? 310
          : 225;
      }
      if (en.lookAngle === undefined) {
        en.lookAngle = en.facing >= 0 ? 0 : Math.PI;
      }

      const getZoneTile = (tx: number, ty: number) => this.getTile(tx, ty);
      const stealthMult = this.getStealthVisionMult();
      const fogFactor = this.worldSave.weather === 'fog' ? 0.72 : 1;
      const vision = getEnemyVisionParams(en);
      const coneRange = vision.range * stealthMult * fogFactor;
      const distPlayer = Math.hypot(this.player.x - en.x, this.player.y - en.y);
      const hearRadius = this.player.stealthing ? 18 : 48;

      const seesPlayer = isPointInVisionCone(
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
        distPlayer <= hearRadius && hasLineOfSight(en.x, en.y, this.player.x, this.player.y, getZoneTile);

      // Wraiths phase through walls — don't collide
      const isPhasing = en.kind === 'wraith';
      // Dire bats fly — ignore terrain
      const isFlying = en.kind === 'dire_bat';
      if (!isPhasing && !isFlying) {
        this.ensureNotStuck(en, 9);
      }

      // Determine target based on vision cones + LoS
      let targetX = en.patrolX ?? en.x;
      let targetY = en.patrolY ?? en.y;
      let targetKind: 'player' | 'colonist' | 'hearth' | 'patrol' = 'patrol';
      let targetCol: Colonist | null = null;

      const distHearth = Math.hypot(hearthX - en.x, hearthY - en.y);
      const hearthDetectRange = isNight ? 200 : 120;

      // Priority: seen/heard player > recent last-known spot > visible colonist > hearth > patrol
      if (seesPlayer || hearsPlayer) {
        targetX = this.player.x;
        targetY = this.player.y;
        targetKind = 'player';
        en.aiState = 'hunt';
        en.lastKnownX = this.player.x;
        en.lastKnownY = this.player.y;
        en.alertTimer = 3.0;
      } else if ((en.alertTimer ?? 0) > 0) {
        en.alertTimer = Math.max(0, (en.alertTimer ?? 0) - dt);
        targetX = en.lastKnownX ?? en.x;
        targetY = en.lastKnownY ?? en.y;
        targetKind = 'patrol';
        en.aiState = 'hunt';
      } else {
        let foundTarget = false;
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
        if (!foundTarget) {
          // Only target hearth if close enough to sense it
          if (distHearth < hearthDetectRange && isNight) {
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

      // Flee behavior when low HP (non-boss, non-undead-mindless)
      if (en.hp < en.maxHp * 0.25 && !en.isBoss && en.kind !== 'corpse' && en.kind !== 'crypt_knight') {
        en.aiState = 'flee';
        const fleeDx = en.x - this.player.x;
        const fleeDy = en.y - this.player.y;
        const fleeDist = Math.max(1, Math.hypot(fleeDx, fleeDy));
        targetX = en.x + (fleeDx / fleeDist) * 200;
        targetY = en.y + (fleeDy / fleeDist) * 200;
        targetKind = 'patrol';
      }

      const dx = targetX - en.x;
      const dy = targetY - en.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      if (dist > 10) {
        const turnSpeed = en.aiState === 'hunt' ? 4.4 : 2.3;
        en.lookAngle = rotateTowardsAngle(en.lookAngle, Math.atan2(dy, dx), dt * turnSpeed);
      } else if (en.aiState === 'patrol' || (en.alertTimer ?? 0) > 0) {
        // Sentry gaze sweep when pausing at patrol point or searching last-known cover
        const sweepSpeed = (en.alertTimer ?? 0) > 0 ? 2.1 : 0.75;
        en.lookAngle = normalizeAngle(en.lookAngle + Math.sin(this.simTime * sweepSpeed + en.x * 0.02) * dt * 1.3);
      }
      en.facing = Math.cos(en.lookAngle) >= 0 ? 1 : -1;

      // Attack windup telegraph -> strike
      if (en.windupTimer > 0) {
        en.windupTimer -= dt;
        if (en.windupTimer <= 0) {
          if (en.kind === 'bone_archer' || en.kind === 'necromancer') {
            const ang = Math.atan2(dy, dx);
            this.projectiles.push({
              id: `ep_${Math.random()}`,
              owner: 'enemy',
              x: en.x,
              y: en.y,
              vx: Math.cos(ang) * (en.kind === 'necromancer' ? 210 : 270),
              vy: Math.sin(ang) * (en.kind === 'necromancer' ? 210 : 270),
              damage: en.damage,
              radius: en.kind === 'necromancer' ? 7 : 4,
              life: 1.5,
              maxLife: 1.5,
              color: en.kind === 'necromancer' ? '#b678db' : '#e05545',
              piercedIds: [],
              bouncesLeft: 0,
            });
            if (en.kind === 'necromancer' && this.enemies.length < 30 && Math.random() < 0.45) {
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
              });
              this.spawnParticles(sumPt.x, sumPt.y, '#7ce86b', 10, 80);
            }
          } else if (en.kind === 'wraith') {
            // Wraith drains warmth + HP on hit
            if (dist <= en.range + 16) {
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
              }
            }
          } else if (en.kind === 'plague_rider') {
            // Plague Rider: charge attack + leaves toxic particles
            if (dist <= en.range + 20) {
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
              }
            }
            this.spawnParticles(en.x, en.y, '#5e8b3a', 8, 50);
          } else if (dist <= en.range + 16) {
            if (targetKind === 'player') {
              this.applyDamageToPlayer(en.damage, en);
            } else if (targetKind === 'colonist' && targetCol) {
              targetCol.hp -= en.damage;
              targetCol.hitFlash = 0.15;
              if (targetCol.hp <= 0) {
                this.colonists = this.colonists.filter((c) => c.id !== targetCol!.id);
                this.callbacks.onChronicle('Fallen Ally', `${targetCol.name} has fallen defending the stronghold!`, 'omen');
              }
            }
          }
        }
        continue;
      }

      // Movement toward target
      if (dist > en.range) {
        const enTile = this.getTile(Math.floor(en.x / TILE_SIZE), Math.floor(en.y / TILE_SIZE));
        const tileSlow = enTile === 'trench' || enTile === 'irrigated_trench' ? 0.55 : enTile === 'cobble_path' ? 1.08 : 1;

        // Patrol speed is slower than hunt speed
        const speedMult = en.aiState === 'patrol' ? 0.4 : en.aiState === 'flee' ? 1.3 : 1;
        const stepX = (dx / dist) * en.speed * tileSlow * speedMult * dt;
        const stepY = (dy / dist) * en.speed * tileSlow * speedMult * dt;

        if (isPhasing || isFlying) {
          // Wraiths and bats ignore walls
          en.x += stepX;
          en.y += stepY;
        } else {
          const prevX = en.x;
          const prevY = en.y;
          this.tryMoveEntity(en, stepX, stepY, 9, undefined, true);

          // If blocked by wall/gate, attack it — but only when actively hunting
          if (Math.hypot(en.x - prevX, en.y - prevY) < 0.15 && en.attackCooldown <= 0 && en.aiState === 'hunt') {
            const checkTx = Math.floor((en.x + (dx / dist) * 20) / TILE_SIZE);
            const checkTy = Math.floor((en.y + (dy / dist) * 20) / TILE_SIZE);
            const bt = this.getTile(checkTx, checkTy);
            if (
              bt === 'wood_wall' ||
              bt === 'stone_wall' ||
              bt === 'brick_wall' ||
              bt === 'wood_fence' ||
              bt === 'gate_closed' ||
              bt === 'town_gate' ||
              bt === 'pen_gate' ||
              bt === 'watchtower'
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
                  this.setTileAndSync(checkTx, checkTy, this.getBaseTile(checkTx, checkTy));
                  this.spawnFloatingText(checkTx * TILE_SIZE + 16, checkTy * TILE_SIZE, 'Breached!', '#e05545');
                }
              }
            }
          }
        }
      } else if (en.attackCooldown <= 0 && targetKind !== 'patrol') {
        en.windupTimer = en.kind === 'fog_stalker' || en.kind === 'dire_bat' ? 0.22 : en.kind === 'plague_rider' ? 0.35 : 0.4;
        en.attackCooldown = en.kind === 'necromancer' ? 2.4 : en.kind === 'plague_rider' ? 1.6 : 1.35;
      }

      // Despawn enemies that wandered too far from player (>1600px)
      if (distPlayer > 1600) {
        this.enemies.splice(i, 1);
      }
    }
  }

  private spawnWaveEnemy(isNight: boolean) {
    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let foundSpot = false;
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 360 + Math.random() * 140;
      const cx = this.player.x + Math.cos(angle) * dist;
      const cy = this.player.y + Math.sin(angle) * dist;
      const ctx = Math.floor(cx / TILE_SIZE);
      const cty = Math.floor(cy / TILE_SIZE);
      const t = this.getTile(ctx, cty);
      const insideWalledTown = this.towns.some(
        (tw) => ctx >= tw.tx - 16 && ctx <= tw.tx + 13 && cty >= tw.ty - 11 && cty <= tw.ty + 14
      );
      if (
        !insideWalledTown &&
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
    const distChunks = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY) / 16;
    const enemyLevel = Math.max(
      1,
      Math.round(this.character.stats.level * 0.85 + (this.worldSave.day - 1) * 0.45 + distChunks * 0.35)
    );
    const scale = 1 + (enemyLevel - 1) * 0.19;

    const r = Math.random();
    let kind: EnemyKind = 'corpse';
    if (isNight && (this.worldSave.day >= 2 || enemyLevel >= 4) && r > 0.86) {
      kind = 'necromancer';
    } else if (isNight && this.worldSave.day >= 3 && r > 0.82 && r <= 0.86) {
      kind = 'plague_rider';
    } else if (isNight && enemyLevel >= 3 && r > 0.76 && r <= 0.82) {
      kind = 'wraith';
    } else if ((isNight || this.worldSave.weather === 'fog') && enemyLevel >= 2 && r > 0.70 && r <= 0.76) {
      kind = 'dire_bat';
    } else if ((isNight || biome === 'blighted_ruins' || biome === 'shattered_crags') && enemyLevel >= 2 && r > 0.60 && r <= 0.70) {
      kind = 'crypt_knight';
    } else if (isNight && r > 0.44 && r <= 0.60) {
      kind = 'bone_archer';
    } else if (r > 0.30 && r <= 0.44) {
      kind = 'blight_hound';
    } else if (r > 0.20 || this.worldSave.weather === 'fog') {
      kind = 'fog_stalker';
    }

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
    };
    const st = statsByKind[kind];
    this.enemies.push({
      id: `en_${Date.now()}_${Math.random()}`,
      kind,
      name: st.name,
      level: enemyLevel,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: Math.round(st.hp * scale),
      maxHp: Math.round(st.hp * scale),
      speed: st.speed + Math.min(18, (enemyLevel - 1) * 1.4),
      damage: Math.round(st.dmg * scale),
      range: st.range,
      attackCooldown: 0.8,
      windupTimer: 0,
      staggerTimer: 0,
      hitFlash: 0,
      isBoss: kind === 'necromancer',
    });
  }

  private applyDamageToPlayer(rawDmg: number, attacker?: Enemy) {
    const p = this.player;
    const eff = this.getEffectiveStats();
    const shield = !eff.twoHanded
      ? this.character.shields.find((s) => s.id === this.character.equippedShieldId)
      : undefined;
    const armor = eff.defense;
    let dmg = Math.max(2, rawDmg - Math.floor(armor * 0.45));

    if (p.blocking) {
      this.character.combatStyle.shieldBlocks += 1;
      if (p.parryWindow > 0 && attacker) {
        // Perfect Parry!
        sfx.parry();
        this.hitstopTimer = 0.055;
        this.camera.shake = Math.max(this.camera.shake, 0.6);
        attacker.staggerTimer = 1.6;
        this.damageEnemy(attacker, Math.round(12 + eff.might * 0.8), false);
        this.spawnParticles(p.x, p.y, '#f7d66d', 14, 140);
        this.spawnFloatingText(p.x, p.y - 24, 'PARRY!', '#f7d66d', 1.3);
        return;
      }
      const mit = shield?.blockMitigation ?? (eff.dualWielding ? 0.42 : 0.30);
      dmg = Math.max(1, Math.round(dmg * (1 - mit)));
      sfx.block();
      this.spawnFloatingText(p.x, p.y - 18, `Blocked (-${dmg})`, '#b4b7c4', 0.9);
    } else {
      sfx.hit(false);
      this.camera.shake = Math.max(this.camera.shake, 0.4);
      this.spawnFloatingText(p.x, p.y - 18, `-${dmg}`, '#e05545', 1.05);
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

      // Check solid wall collision (ricochet or destroy)
      const tx = Math.floor(pr.x / TILE_SIZE);
      const ty = Math.floor(pr.y / TILE_SIZE);
      const tile = this.getTile(tx, ty);
      if (tile === 'wood_wall' || tile === 'stone_wall' || tile === 'brick_wall' || tile === 'gate_closed') {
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
            this.damageEnemy(en, pr.damage, false, pr.vx * 0.25, pr.vy * 0.25, killSource);

            // Vampiric spell modifier
            if (pr.modifiers?.includes('vampiric')) {
              this.player.hp = Math.min(this.character.stats.maxHp, this.player.hp + 4);
            }

            // Chain spell modifier
            if (pr.modifiers?.includes('chain')) {
              const other = this.enemies.find((o) => o.id !== en.id && Math.hypot(o.x - en.x, o.y - en.y) < 110);
              if (other) {
                this.damageEnemy(other, Math.round(pr.damage * 0.65), false, 0, 0, killSource);
                this.spawnParticles(other.x, other.y, '#63a6c9', 5, 70);
              }
            }

            if (!pr.modifiers?.includes('piercing') || (pr.id.startsWith('blt_') && pr.piercedIds.length >= 2)) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
        // Player projectile hits against overworld villagers/Elders & animals
        if (pr.owner === 'player' && this.currentZone.kind === 'overworld' && this.projectiles[i] === pr) {
          let hitEntity = false;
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
          if (!hitEntity) {
            for (const an of this.animals) {
              if (an.dead || pr.piercedIds.includes(an.id)) continue;
              if (Math.hypot(an.x - pr.x, an.y - pr.y) <= pr.radius + 12) {
                pr.piercedIds.push(an.id);
                this.damageAnimal(an, pr.damage);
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
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (const node of this.nodes) {
      node.hitFlash = Math.max(0, node.hitFlash - dt);
    }
  }

  public reviveAtHearth() {
    this.isDead = false;
    if (this.currentZone.kind !== 'overworld') {
      this.currentZone = {
        kind: 'overworld',
        id: 'overworld',
        name: 'Ashen Frontier',
        floor: 0,
        returnTx: HEARTH_TX,
        returnTy: HEARTH_TY + 2,
      };
      this.enemies = [];
      this.drops = [];
      this.projectiles = [];
      this.savedOverworldEntities = null;
    }
    this.player.hp = Math.round(this.character.stats.maxHp * 0.8);
    this.player.stamina = this.character.stats.maxStamina;
    this.player.mana = this.character.stats.maxMana;
    this.player.hunger = 75;
    this.player.warmth = 95;
    this.player.x = HEARTH_TX * TILE_SIZE + 16;
    this.player.y = (HEARTH_TY + 2) * TILE_SIZE + 16;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.callbacks.onChronicle('Aurelion', 'The Ember God pulls your spirit back to the Hearth.', 'god');
    this.emitHud();
  }

  public exportWorldState(): WorldSave {
    this.worldSave.tileOverrides = Array.from(this.tileOverrides.values());
    this.worldSave.harvestedNodeIds = Array.from(this.worldStore.harvestedNodeIds);
    const depletedRecord: Record<string, number> = {};
    for (const [id, readyDay] of this.worldStore.depletedNodes.entries()) {
      depletedRecord[id] = readyDay;
    }
    this.worldSave.depletedNodes = depletedRecord;
    this.worldSave.crops = Array.from(this.crops.values());
    this.worldSave.colonists = this.colonists.map((c) => ({ ...c }));
    this.worldSave.mounts = this.mounts.map((m) => ({ ...m }));
    this.worldSave.animals = this.animals.filter((a) => !a.dead).map((a) => ({ ...a }));
    this.worldSave.buildings = this.buildings.map((b) => ({ ...b }));
    this.worldSave.strongholds = this.strongholds.map((s) => ({ ...s }));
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
    this.worldSave.updatedAt = Date.now();
    return this.worldSave;
  }

  // ---------------- MULTI-FLOOR BUILDINGS & DUNGEON CRAWLING ----------------

  private buildBuildingFloor(
    zoneId: string,
    floor: number,
    kind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'house',
    overrideDims?: { width: number; height: number; wallTile?: TileType; floorTile?: TileType }
  ): FloorMapData {
    const isStone =
      overrideDims?.wallTile === 'stone_wall' ||
      (overrideDims?.wallTile === undefined && (kind === 'hall' || kind === 'smithy'));
    const width = overrideDims?.width ?? (kind === 'hall' ? 13 : kind === 'cottage' ? 9 : 11);
    const height = overrideDims?.height ?? (kind === 'cottage' ? 7 : 9);
    const floorTile: TileType = overrideDims?.floorTile ?? (isStone ? 'stone_floor' : 'wood_floor');
    const wall: TileType = overrideDims?.wallTile ?? (isStone ? 'stone_wall' : 'wood_wall');
    const tiles: TileType[] = new Array(width * height).fill(floorTile);
    for (let x = 0; x < width; x++) {
      tiles[x] = wall;
      tiles[(height - 1) * width + x] = wall;
    }
    for (let y = 0; y < height; y++) {
      tiles[y * width] = wall;
      tiles[y * width + (width - 1)] = wall;
    }
    tiles[1 * width + 1] = 'torch_post';
    if (width > 3) tiles[1 * width + (width - 2)] = 'torch_post';
    if (height > 3) tiles[(height - 2) * width + 1] = 'torch_post';

    if (floor === 1) {
      tiles[(height - 1) * width + Math.floor(width / 2)] = 'door';
      if (kind === 'hall') {
        tiles[2 * width + (width - 3)] = 'stairs_up';
        tiles[2 * width + Math.floor(width / 2)] = 'hearth';
        tiles[4 * width + 2] = 'mirror';
        tiles[4 * width + (width - 3)] = 'chest';
      } else if (kind === 'smithy') {
        tiles[2 * width + 2] = 'smelter';
        tiles[2 * width + Math.floor(width / 2)] = 'forge';
        tiles[2 * width + (width - 3)] = 'anvil';
        tiles[4 * width + (width - 3)] = 'chest';
      } else if (kind === 'millhouse') {
        tiles[2 * width + Math.floor(width / 2)] = 'mill';
        tiles[2 * width + 2] = 'chest';
        tiles[2 * width + (width - 3)] = 'stairs_up';
        tiles[4 * width + 2] = 'chest';
      } else if (kind === 'cottage') {
        tiles[2 * width + 2] = 'bed';
        tiles[2 * width + Math.floor(width / 2)] = 'hearth';
        tiles[2 * width + (width - 3)] = 'chest';
      }
    } else {
      const stairX = Math.max(1, Math.min(width - 2, width - 3));
      const stairY = Math.max(1, Math.min(height - 2, 2));
      tiles[stairY * width + stairX] = 'stairs_down';
      if (kind !== 'house') {
        tiles[2 * width + Math.floor(width / 2)] = 'bed';
        if (kind === 'hall' && floor === 2) {
          tiles[4 * width + 3] = 'mirror';
          tiles[4 * width + (width - 4)] = 'chest';
        } else if (kind === 'millhouse') {
          tiles[2 * width + 2] = 'chest';
          tiles[4 * width + 2] = 'chest';
        }
      }
    }
    const key = `${zoneId}:${floor}`;
    const fm: FloorMapData = { width, height, tiles, wallTile: wall, floorTile, openedChests: [] };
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

    const fm: FloorMapData = { width, height, tiles, openedChests: [] };
    this.dungeonMaps.set(`${dungeonId}:${depth}`, fm);
    return fm;
  }

  private populateDungeonFloor(depth: number, fm: FloorMapData) {
    this.enemies = [];
    this.drops = [];
    this.projectiles = [];
    const spawnSpots: Array<[number, number]> = [
      [11, 9],
      [11, 4],
      [12, 14],
      [18, 8],
      [18, 10],
      [10, 6],
      [13, 11],
    ];
    const count = Math.min(spawnSpots.length, 3 + depth);
    for (let i = 0; i < count; i++) {
      const [sx, sy] = spawnSpots[i];
      const isBoss = depth === 3 && i === count - 1;
      const kind: EnemyKind = isBoss
        ? 'necromancer'
        : i % 3 === 0
          ? 'crypt_knight'
          : i % 3 === 1
            ? 'wraith'
            : 'bone_archer';
      const lv = Math.max(1, this.character.stats.level + depth - 1);
      const scale = 1 + (lv - 1) * 0.2;
      const baseHp = isBoss ? 145 : kind === 'crypt_knight' ? 84 : kind === 'wraith' ? 66 : 42;
      const baseDmg = isBoss ? 22 : kind === 'crypt_knight' ? 20 : 15;
      this.enemies.push({
        id: `dng_en_${depth}_${i}_${Date.now()}`,
        kind,
        name: isBoss ? 'Crypt Warden Malakor' : kind === 'crypt_knight' ? 'Crypt Knight' : kind === 'wraith' ? 'Barrow Wraith' : 'Bone Archer',
        level: lv,
        x: sx * TILE_SIZE + 16,
        y: sy * TILE_SIZE + 16,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: Math.round(baseHp * scale),
        maxHp: Math.round(baseHp * scale),
        speed: isBoss ? 62 : kind === 'wraith' ? 80 : 60,
        damage: Math.round(baseDmg * scale),
        range: kind === 'bone_archer' || isBoss ? 210 : 36,
        attackCooldown: 1,
        windupTimer: 0,
        staggerTimer: 0,
        hitFlash: 0,
        isBoss,
      });
    }
    if (fm.width > 0) {
      this.spawnFloatingText(this.player.x, this.player.y - 24, `Entered Crypt B${depth}`, '#b678db', 1.15);
    }
  }

  private stashOverworldIfLeaving() {
    if (this.currentZone.kind === 'overworld') {
      this.overworldReturnPos = { x: this.player.x, y: this.player.y };
      this.savedOverworldEntities = { enemies: [...this.enemies], drops: [...this.drops] };
      this.enemies = [];
      this.drops = [];
      this.projectiles = [];
    }
  }

  public exitToOverworld() {
    const returnTx = this.currentZone.returnTx;
    const returnTy = this.currentZone.returnTy;
    const wasInterior = this.currentZone.kind === 'interior';
    this.currentZone = {
      kind: 'overworld',
      id: 'overworld',
      name: 'Ashen Frontier',
      floor: 0,
      returnTx: HEARTH_TX,
      returnTy: HEARTH_TY + 2,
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
    sfx.build();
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
    const fm =
      this.interiorMaps.get(key) ??
      this.buildBuildingFloor(zoneId, 1, kind, {
        width: info.width,
        height: info.height,
        wallTile: info.wallTile,
        floorTile: info.floorTile,
      });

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
    this.spawnFloatingText(this.player.x, this.player.y - 22, `${name} · 1F`, '#f7d66d', 1.05);
    this.emitHud();
  }

  public useStairs(dir: 'up' | 'down', tx: number, ty: number) {
    if (this.currentZone.kind === 'dungeon') {
      const nextDepth = dir === 'down' ? this.currentZone.floor + 1 : this.currentZone.floor - 1;
      if (nextDepth <= 0) {
        this.exitToOverworld();
        return;
      }
      const key = `${this.currentZone.id}:${nextDepth}`;
      const fm = this.dungeonMaps.get(key) ?? this.buildDungeonFloor(this.currentZone.id, nextDepth);
      this.currentZone = { ...this.currentZone, floor: nextDepth };
      const spawnTx = dir === 'down' ? 4 : 18;
      const spawnTy = 9;
      this.player.x = spawnTx * TILE_SIZE + 16;
      this.player.y = spawnTy * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      this.populateDungeonFloor(nextDepth, fm);
      sfx.build();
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
      const zoneKind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'house' = this.currentZone.id.startsWith('hall_')
        ? 'hall'
        : this.currentZone.id.startsWith('millhouse_')
          ? 'millhouse'
          : this.currentZone.id.startsWith('smithy_')
            ? 'smithy'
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
      }
      this.currentZone = { ...this.currentZone, floor: nextFloor };
      // Place player beside matching stairs
      let foundX = Math.floor(fm.width / 2);
      let foundY = Math.floor(fm.height / 2);
      const lookFor: TileType = dir === 'up' ? 'stairs_down' : 'stairs_up';
      for (let y = 1; y < fm.height - 1; y++) {
        for (let x = 1; x < fm.width - 1; x++) {
          if (fm.tiles[y * fm.width + x] === lookFor) {
            foundX = x > 2 ? x - 1 : x + 1;
            foundY = y;
          }
        }
      }
      this.player.x = foundX * TILE_SIZE + 16;
      this.player.y = foundY * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      sfx.build();
      this.spawnFloatingText(this.player.x, this.player.y - 22, `${this.currentZone.name} · ${nextFloor}F`, '#f7d66d', 1.05);
      this.emitHud();
    }
  }

  public enterDungeonEntrance(tx: number, ty: number) {
    this.stashOverworldIfLeaving();
    const dungeonId = `crypt_${tx}_${ty}`;
    const fm = this.dungeonMaps.get(`${dungeonId}:1`) ?? this.buildDungeonFloor(dungeonId, 1);
    this.currentZone = {
      kind: 'dungeon',
      id: dungeonId,
      name: 'Sunken Crypt',
      floor: 1,
      returnTx: tx,
      returnTy: ty,
    };
    this.player.x = 4 * TILE_SIZE + 16;
    this.player.y = 9 * TILE_SIZE + 16;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.populateDungeonFloor(1, fm);
    sfx.duskBell();
    this.callbacks.onChronicle('Dungeon Dive', 'You descend into the Sunken Crypts (B1). Seek relics and stay in torchlight.', 'omen');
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

  private openDungeonChest(tx: number, ty: number) {
    const fm = this.getActiveFloorMap();
    if (!fm) return;
    const chestKey = `${tx},${ty}`;
    if (!fm.openedChests) fm.openedChests = [];
    if (fm.openedChests.includes(chestKey)) return;
    fm.openedChests.push(chestKey);
    fm.tiles[ty * fm.width + tx] = this.currentZone.kind === 'dungeon' ? 'ruin_floor' : 'wood_floor';
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const depth = Math.max(1, this.currentZone.floor);
    this.spawnDrop(cx, cy, 'gold_coin', 6 + depth * 6);
    this.spawnDrop(cx, cy, 'runestone', 1 + Math.floor(depth / 2));
    this.spawnDrop(cx, cy, depth >= 2 ? 'runesteel_ingot' : 'iron_ingot', 1);
    this.spawnDrop(cx, cy, 'healing_salve', 1);
    if (depth >= 2) this.spawnDrop(cx, cy, 'soul_shard', 1);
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
    this.spawnFloatingText(
      cx,
      cy - 18,
      foundGear ? `Found ${foundGear}!` : bpLearned ? `Blueprint: ${bpLearned}` : 'Crypt Loot!',
      '#f7d66d',
      1.15
    );
    sfx.levelUp();
  }

  private getChestPropertyInfo(tx: number, ty: number): {
    isOwned: boolean;
    isPlayerChest: boolean;
    factionId: FactionId;
    ownerLabel: string;
    buildingKind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'house';
  } {
    if (this.currentZone.kind === 'interior') {
      const zid = this.currentZone.id;
      const isVillageBuilding =
        zid.startsWith('hall_') ||
        zid.startsWith('smithy_') ||
        zid.startsWith('millhouse_') ||
        zid.startsWith('cottage_');
      const buildingKind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'house' = zid.startsWith('hall_')
        ? 'hall'
        : zid.startsWith('smithy_')
          ? 'smithy'
          : zid.startsWith('millhouse_')
            ? 'millhouse'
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

  private openRegularChest(tx: number, ty: number) {
    const cx = tx * TILE_SIZE + 16;
    const cy = ty * TILE_SIZE + 16;
    const prop = this.getChestPropertyInfo(tx, ty);

    if (this.isRegularChestOpened(tx, ty)) {
      this.spawnFloatingText(cx, cy - 14, 'Chest is empty', '#b8b3a8', 0.85);
      return;
    }

    if (!prop.isOwned) {
      if (prop.isPlayerChest) {
        this.spawnFloatingText(cx, cy - 16, 'Your Chest (Safe)', '#63e6be', 0.9);
        return;
      }
      this.openedOverworldChests.add(`${tx},${ty}`);
      this.spawnDrop(cx, cy, 'gold_coin', 4 + Math.floor(Math.random() * 5));
      this.spawnDrop(cx, cy, 'bread', 1);
      this.spawnParticles(cx, cy, '#f7d66d', 8, 60);
      this.spawnFloatingText(cx, cy - 16, 'Found Supplies!', '#f7d66d', 1.0);
      sfx.catchFish();
      return;
    }

    // Owned property — check NPC vision cones & stealth noise!
    const witness = this.findCrimeWitness();
    if (witness) {
      witness.lookAngle = Math.atan2(this.player.y - witness.y, this.player.x - witness.x);
      witness.facing = Math.cos(witness.lookAngle) >= 0 ? 1 : -1;
      const repLoss = 20;
      this.character.factions[prop.factionId] = (this.character.factions[prop.factionId] ?? 0) - repLoss;
      if (prop.factionId === 'guild') {
        this.character.guildPoints = Math.max(0, this.character.guildPoints - 5);
      }
      this.spawnFloatingText(witness.x, witness.y - 24, 'Thief!', '#e05545', 1.2);
      this.spawnFloatingText(
        cx,
        cy - 18,
        `Caught by ${witness.name.split(' ')[0]}! (-${repLoss} Rep)`,
        '#e05545',
        1.05
      );
      this.callbacks.onChronicle(
        witness.name,
        `Spotted you stealing in ${prop.ownerLabel}! (${FACTION_META[prop.factionId].name} -${repLoss} Standing)`,
        'omen'
      );
      sfx.hit(false);
      this.emitHud();
      return;
    }

    // Unseen theft succeeds — mark chest looted & grant building-appropriate goods
    if (this.currentZone.kind !== 'overworld') {
      const fm = this.getActiveFloorMap();
      if (!fm) return;
      if (!fm.openedChests) fm.openedChests = [];
      fm.openedChests.push(`${tx},${ty}`);
    } else {
      this.openedOverworldChests.add(`${tx},${ty}`);
    }

    if (prop.buildingKind === 'smithy') {
      this.spawnDrop(cx, cy, 'gold_coin', 6);
      this.spawnDrop(cx, cy, 'iron_ingot', 2);
      this.spawnDrop(cx, cy, 'iron_ore', 2);
    } else if (prop.buildingKind === 'millhouse') {
      this.spawnDrop(cx, cy, 'gold_coin', 5);
      this.spawnDrop(cx, cy, 'fine_flour', 2);
      this.spawnDrop(cx, cy, 'wheat_seed', 2);
    } else if (prop.buildingKind === 'hall') {
      this.spawnDrop(cx, cy, 'gold_coin', 11);
      this.spawnDrop(cx, cy, 'healing_salve', 1);
      this.spawnDrop(cx, cy, 'iron_ingot', 1);
      if (Math.random() < 0.28) this.tryGrantBlueprintDiscovery();
    } else {
      this.spawnDrop(cx, cy, 'gold_coin', 5);
      this.spawnDrop(cx, cy, 'bread', 1);
      this.spawnDrop(cx, cy, 'wool', 1);
    }
    this.spawnParticles(cx, cy, '#f7d66d', 9, 65);
    this.spawnFloatingText(cx, cy - 16, 'Stolen unseen!', '#f7d66d', 1.0);
    sfx.catchFish();
  }

  // ---------------- STRONGHOLD BANNERS & VILLAGE REAL ESTATE ----------------

  public openStrongholdBannerAt(tx: number, ty: number) {
    let marker = this.strongholds.find((s) => s.tx === tx && s.ty === ty);
    if (!marker) {
      marker = {
        id: `sh_${tx}_${ty}_${Date.now().toString(36)}`,
        name: `Stronghold #${this.strongholds.length + 1}`,
        tx,
        ty,
      };
      this.strongholds.push(marker);
    }
    this.paused = true;
    this.callbacks.onOpenStrongholdBanner?.({ ...marker });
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
            tile === 'torch_post'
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
      const appraised = Math.max(40, Math.round((count * 5 + floors * 28) * demandMult));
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
        rentPerDay: Math.max(12, Math.round(appraised * 0.22)),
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
    b.priceGold = Math.max(15, Math.round(priceGold));
    b.rentPerDay = Math.max(5, Math.round(rentPerDay));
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
        `Listed ${b.townName} home ${mode === 'for_sale' ? `For Sale (${b.priceGold}g)` : `For Rent (${b.rentPerDay}g/day)`}. Nearby villagers will inspect the sign.`,
        'system'
      );
    }
    this.emitHud();
  }

  // ---------------- VILLAGER ASSAULT / MURDER & SCRIPTED TRIALS ----------------

  public damageNpc(npc: WorldNPC, dmg: number, isCrit: boolean) {
    if (npc.dead || npc.recruited || npc.faction === 'patron') return;
    if (npc.hp === undefined) npc.hp = npc.isElder ? 160 : 80;
    if (npc.maxHp === undefined) npc.maxHp = npc.isElder ? 160 : 80;

    npc.hp -= dmg;
    npc.hitFlash = 0.22;
    sfx.hit(isCrit);
    this.spawnParticles(npc.x, npc.y, '#a62b2b', 9, 90);
    this.spawnFloatingText(npc.x, npc.y - 18, `-${dmg}`, '#e05545', 1.1);
    this.character.factions[npc.factionId] = (this.character.factions[npc.factionId] ?? 0) - 25;

    if (npc.hp <= 0) {
      npc.hp = 0;
      npc.dead = true;
      this.spawnDrop(npc.x, npc.y, 'gold_coin', 15);
      this.spawnDrop(npc.x, npc.y, 'bread', 1);
      this.character.factions[npc.factionId] = Math.min(-35, (this.character.factions[npc.factionId] ?? 0) - 60);
      this.triggerVillageTrial(npc);
    } else {
      this.spawnFloatingText(npc.x, npc.y - 32, 'Crime Witnessed! (-25 Rep)', '#f29d38', 0.95);
    }
    this.emitHud();
  }

  private triggerVillageTrial(victim: WorldNPC) {
    let town: TownInfo = this.towns[0] ?? { name: 'Oakhaven Guildhall', tx: 37, ty: 38, kind: 'guild_citadel' };
    let bestD = Infinity;
    for (const t of this.towns) {
      const d = Math.hypot(t.tx * TILE_SIZE - victim.x, t.ty * TILE_SIZE - victim.y);
      if (d < bestD) {
        bestD = d;
        town = t;
      }
    }

    const elder = this.npcs.find(
      (n) => !n.dead && !n.recruited && n.isElder && n.factionId === victim.factionId
    );
    const elderName = elder ? elder.name : `${town.name.split(' ')[0]} Magistrate`;
    const elderSprite = elder ? elder.spriteKey : 'guildmaster';

    // Gather living townfolk & Elder around village plaza for the scripted trial
    const centerX = town.tx * TILE_SIZE + 16;
    const centerY = town.ty * TILE_SIZE + 16;
    let witnessCount = 0;
    this.npcs.forEach((n, idx) => {
      if (n.dead || n.recruited || n.factionId !== victim.factionId) return;
      n.insideZoneId = undefined;
      n.insideFloor = undefined;
      witnessCount += 1;
      if (n.isElder) {
        n.x = centerX;
        n.y = centerY - 24;
      } else {
        const ang = (idx * 1.1) % (Math.PI * 2);
        n.x = centerX + Math.cos(ang) * 68;
        n.y = centerY + Math.sin(ang) * 52;
      }
    });

    this.player.x = centerX;
    this.player.y = centerY + 34;
    this.camera.x = centerX;
    this.camera.y = centerY;
    this.clearInputs();
    this.paused = true;

    const fineGold = Math.max(75, 65 + this.character.stats.level * 15);
    this.callbacks.onChronicle('Village Bell', `Alarms ring in ${town.name}! You have been dragged before the Village Center.`, 'omen');
    this.callbacks.onScriptedEvent?.({
      type: 'village_trial',
      townName: town.name,
      factionId: victim.factionId,
      elderName,
      elderSpriteKey: elderSprite,
      victimName: victim.name,
      witnessCount: Math.max(1, witnessCount),
      fineGold,
      summary: `Town guards and villagers cornered you in ${town.name}'s plaza after the slaying of ${victim.name}. ${elderName} demands judgment before the gathered crowd.`,
    });
  }

  public resolveVillageTrial(choice: 'pay_fine' | 'trial_combat' | 'accept_exile', ev: ScriptedEventState) {
    if (choice === 'pay_fine') {
      const fine = ev.fineGold ?? 80;
      if (this.character.gold >= fine) {
        this.character.gold -= fine;
        this.character.factions[ev.factionId] = 0;
        this.callbacks.onChronicle(ev.elderName, `Accepted ${fine}g blood-wergild. Keep the peace henceforth.`, 'npc');
        sfx.catchFish();
      }
    } else if (choice === 'trial_combat') {
      const lv = Math.max(2, this.character.stats.level + 2);
      const scale = 1 + (lv - 1) * 0.22;
      this.enemies.push({
        id: `trial_champ_${Date.now()}`,
        kind: 'crypt_knight',
        name: `${ev.elderName.split(' ')[0]}'s Warden`,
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
      this.callbacks.onChronicle(ev.elderName, `So be it — let steel judge your guilt before the plaza!`, 'omen');
      sfx.duskBell();
    } else if (choice === 'accept_exile') {
      this.player.x = HEARTH_TX * TILE_SIZE + 16;
      this.player.y = (HEARTH_TY + 4) * TILE_SIZE + 16;
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      this.character.factions[ev.factionId] = -45;
      this.callbacks.onChronicle(ev.elderName, `Banished from ${ev.townName}! Do not return until your name is mended.`, 'omen');
    }
    this.emitHud();
  }

  private checkPositiveDecrees() {
    for (const town of this.towns) {
      const fid = this.getTownFaction(town);
      const rep = this.character.factions[fid] ?? 0;
      if (rep >= 80 && !this.triggeredDecrees.has(town.name)) {
        this.triggeredDecrees.add(town.name);
        const elder = this.npcs.find((n) => !n.dead && n.isElder && n.factionId === fid);
        const rewardGold = 75;
        this.character.gold += rewardGold;
        this.paused = true;
        this.callbacks.onScriptedEvent?.({
          type: 'elder_decree',
          townName: town.name,
          factionId: fid,
          elderName: elder?.name ?? `${town.name.split(' ')[0]} Elder`,
          elderSpriteKey: elder?.spriteKey ?? 'guildmaster',
          rewardGold,
          summary: `For your unwavering defense of ${town.name}, the Elder proclaims you Honored Protector before the townfolk and grants a royal stipend of ${rewardGold}g.`,
        });
        break;
      }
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
        ? this.strongholds.find((s) => Math.hypot(s.tx - tx, s.ty - ty) <= 18)
        : undefined;
    const enc = this.getEncumbranceState();

    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: eff.maxHp,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.character.stats.maxStamina,
      mana: Math.round(this.player.mana),
      maxMana: this.character.stats.maxMana,
      hunger: Math.round(this.player.hunger),
      warmth: Math.round(this.player.warmth),
      level: this.character.stats.level,
      xp: this.character.stats.xp,
      xpToNext: this.character.stats.xpToNext,
      gold: this.character.gold,
      soulShards: this.character.soulShards,
      day: this.worldSave.day,
      timeOfDay: this.worldSave.timeOfDay,
      phaseLabel: this.getPhase(),
      weather: this.worldSave.weather,
      biomeLabel:
        zoneLabel ??
        (nearStronghold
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
      nearestStationLabel: interactTile ? interactTile.label : null,
      detectedClass: this.character.specializedClass || detectFightingStyle(this.character.combatStyle),
      skillPoints: this.character.stats.skillPoints,
      activeMount: this.character.activeMount,
      townHint,
      zoneLabel,
      zoneKind: this.currentZone.kind,
      carryWeight: enc.weight,
      carryCapacity: enc.capacity,
      overEncumbered: enc.overEncumbered,
      activeStrongholdName: nearStronghold ? nearStronghold.name : null,
      isDead: this.isDead,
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

    if (slot && slot.kind === 'item') {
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
    const nearest = isOverworld || isInterior ? this.getNearestNpc(68) : null;
    const nearestMount = isOverworld ? this.getNearestMount(72, false) : null;
    const nearestAnimal = isOverworld && !nearest ? this.getNearestAnimal(54) : null;
    const interactTile = this.getNearestInteractTile();
    const eff = this.getEffectiveStats();
    const visibleNpcs = isOverworld
      ? this.npcs.filter((n) => !n.insideZoneId)
      : isInterior
        ? this.npcs.filter((n) => n.insideZoneId === this.currentZone.id && (n.insideFloor ?? 1) === this.currentZone.floor)
        : [];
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
      timeOfDay: this.worldSave.timeOfDay,
      weather: this.worldSave.weather,
      getTile: (tx, ty) => this.getTile(tx, ty),
      crops: isOverworld ? this.crops : new Map(),
      nodes: isOverworld ? this.nodes : [],
      drops: this.drops,
      npcs: visibleNpcs,
      colonists: isOverworld ? this.colonists : [],
      animals: isOverworld ? this.animals : [],
      enemies: this.enemies,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      remotePlayers: isOverworld ? this.remotePlayers : new Map(),
      strongholds: isOverworld ? this.strongholds : [],
      signLabels: isOverworld ? this.signLabels : new Map(),
      player: {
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
        sprite: this.character.sprite,
        paperDollViews: this.character.paperDollViews,
        race: this.character.race,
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
      },
      camera: this.camera,
      hoverTile: { tx: htx, ty: hty, valid: validHover, showBuildGhost, ghostTile },
      nearestNpcId: nearest ? nearest.id : null,
      mounts: isOverworld ? this.mounts : [],
      nearestMountId: nearestMount ? nearestMount.id : null,
      nearestAnimalId: nearestAnimal ? nearestAnimal.id : null,
      nearestStation: interactTile ? { label: interactTile.label, x: interactTile.x, y: interactTile.y } : null,
      zoneKind: this.currentZone.kind,
      zoneBounds: fm ? { width: fm.width, height: fm.height } : null,
      mountSprites: this.character.mountSprites,
    };

    renderGameWorld(ctx, canvas.width, canvas.height, state);
  }

  // ---------------- WORLD ANIMALS, BED OWNERSHIP, INNS & SETTLEMENT ECONOMY ----------------

  private ensureTownAndWildAnimals() {
    const townsRepresented = new Set(
      this.animals.filter((a) => !a.dead && a.townName).map((a) => a.townName!)
    );
    const penStockDefs: Array<{ kind: AnimalKind; name: string; dx: number; dy: number; hp: number }> = [
      { kind: 'cow', name: 'Dairy Cow', dx: -11, dy: 8, hp: 52 },
      { kind: 'pig', name: 'Village Pig', dx: -9, dy: 8, hp: 38 },
      { kind: 'sheep', name: 'Woolly Sheep', dx: -10, dy: 9, hp: 34 },
      { kind: 'chicken', name: 'Town Hen', dx: -11, dy: 9, hp: 16 },
      { kind: 'chicken', name: 'Farm Rooster', dx: -9, dy: 9, hp: 18 },
    ];
    for (const town of this.towns) {
      // Ensure procedural stable villages also have a display mount inside their roofed paddock
      const hasTownStableNpc = this.npcs.some(
        (n) => !n.dead && n.occupation === 'stablemaster' && Math.hypot(n.x - town.tx * TILE_SIZE, n.y - town.ty * TILE_SIZE) < TILE_SIZE * 10
      );
      if (
        hasTownStableNpc &&
        !this.mounts.some((m) => m.ownerId === null && Math.hypot(m.x - (town.tx + 6) * TILE_SIZE, m.y - (town.ty + 2) * TILE_SIZE) < TILE_SIZE * 5)
      ) {
        this.mounts.push({
          id: `stable_proc_${town.tx}_${town.ty}`,
          mountId: 'ashwood_steed',
          name: 'Ashwood Steed',
          x: (town.tx + 6) * TILE_SIZE + 16,
          y: (town.ty + 2) * TILE_SIZE + 16,
          facing: -1,
          hp: 160,
          maxHp: 160,
          ownerId: null,
          hitched: true,
        });
      }

      if (townsRepresented.has(town.name)) continue;
      townsRepresented.add(town.name);
      const penBounds = {
        minTx: town.tx - 12,
        maxTx: town.tx - 9,
        minTy: town.ty + 8,
        maxTy: town.ty + 9,
      };
      penStockDefs.forEach((def, idx) => {
        const htx = town.tx + def.dx;
        const hty = town.ty + def.dy;
        this.animals.push({
          id: `an_${town.name.replace(/\W+/g, '_')}_${def.kind}_${idx}`,
          kind: def.kind,
          name: def.name,
          x: htx * TILE_SIZE + 16,
          y: hty * TILE_SIZE + 16,
          z: 0,
          vx: 0,
          vy: 0,
          facing: idx % 2 === 0 ? 1 : -1,
          hp: def.hp,
          maxHp: def.hp,
          hitFlash: 0,
          homeTx: htx,
          homeTy: hty,
          penBounds,
          townName: town.name,
          townOwned: true,
          produceCooldown: 0,
          wanderTimer: 1 + Math.random() * 4,
          flying: false,
        });
      });

      const catSpot = this.worldStore.findNearestWalkableTile(town.tx - 1, town.ty + 2, 3, true);
      this.animals.push({
        id: `an_${town.name.replace(/\W+/g, '_')}_cat`,
        kind: 'cat',
        name: 'Barn Cat',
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

      this.animals.push({
        id: `an_${town.name.replace(/\W+/g, '_')}_bird`,
        kind: 'bird',
        name: 'Songbird',
        x: (town.tx + 2) * TILE_SIZE + 16,
        y: (town.ty - 2) * TILE_SIZE + 16,
        z: 6,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: 12,
        maxHp: 12,
        hitFlash: 0,
        homeTx: town.tx + 2,
        homeTy: town.ty - 2,
        townName: town.name,
        townOwned: false,
        wanderTimer: 1.5,
        flying: true,
      });

      const ratSpot = this.worldStore.findNearestWalkableTile(town.tx - 4, town.ty + 1, 3, true);
      this.animals.push({
        id: `an_wild_rat_${town.tx}_${town.ty}`,
        kind: 'rat',
        name: 'Cellar Rat',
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

    // Wild meadow sheep, pigs & birds near Hearth
    if (!this.animals.some((a) => a.id.startsWith('an_hearth_wild_'))) {
      const wildDefs: Array<{ kind: AnimalKind; name: string; tx: number; ty: number; hp: number }> = [
        { kind: 'sheep', name: 'Wild Ewe', tx: HEARTH_TX - 9, ty: HEARTH_TY + 6, hp: 34 },
        { kind: 'pig', name: 'Foraging Boarlet', tx: HEARTH_TX + 9, ty: HEARTH_TY + 7, hp: 38 },
        { kind: 'bird', name: 'Meadow Thrush', tx: HEARTH_TX - 5, ty: HEARTH_TY - 6, hp: 12 },
        { kind: 'rat', name: 'Field Rat', tx: HEARTH_TX + 11, ty: HEARTH_TY - 7, hp: 14 },
      ];
      wildDefs.forEach((wd, idx) => {
        const safe = wd.kind === 'bird' ? { tx: wd.tx, ty: wd.ty } : this.worldStore.findNearestWalkableTile(wd.tx, wd.ty, 4, true);
        this.animals.push({
          id: `an_hearth_wild_${idx}`,
          kind: wd.kind,
          name: wd.name,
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
      if (!an.flying) {
        this.ensureNotStuck(an, 7, (tx, ty) => this.worldStore.getTile(tx, ty), true);
      }
    }
  }

  private ensureSettlementGuards() {
    const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
    const spearNames = [
      'Halberdier Rowan',
      'Watchman Bram',
      'Pikeman Oswin',
      'Gatekeeper Torin',
      'Sentinel Ward',
      'Spearman Corvus',
    ];
    const archerNames = [
      'Bowyer Tamsin',
      'Fletcher Soren',
      'Watcher Astrid',
      'Longbowman Fen',
      'Rampart Kira',
      'Marksman Galen',
    ];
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

      const spearPosts: Array<[number, number, number]> = [
        [town.tx - 1, town.ty + 12, Math.PI / 2],
        [town.tx - 14, town.ty, Math.PI],
        [town.tx + 11, town.ty, 0],
      ];
      const archerPosts: Array<[number, number, number]> = [
        [town.tx, town.ty - 9, -Math.PI / 2],
        [town.tx - 13, town.ty - 8, -Math.PI * 0.75],
        [town.tx + 10, town.ty + 11, Math.PI * 0.25],
      ];

      for (let i = 0; i < plan.spearmen; i++) {
        const id = `guard_${townSlug}_spear_${i}`;
        if (this.npcs.some((n) => n.id === id)) continue;
        const post = spearPosts[i % spearPosts.length];
        const safe = this.worldStore.findNearestWalkableTile(post[0], post[1], 3, true);
        const name = spearNames[(townIdx * 3 + i) % spearNames.length];
        this.npcs.push({
          id,
          name,
          roleTitle: `${town.name.split(' ')[0]} Gate Spearman`,
          faction,
          factionId,
          occupation: 'guard',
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
        });
      }

      for (let i = 0; i < plan.archers; i++) {
        const id = `guard_${townSlug}_archer_${i}`;
        if (this.npcs.some((n) => n.id === id)) continue;
        const post = archerPosts[i % archerPosts.length];
        const safe = this.worldStore.findNearestWalkableTile(post[0], post[1], 3, true);
        const name = archerNames[(townIdx * 3 + i) % archerNames.length];
        this.npcs.push({
          id,
          name,
          roleTitle: `${town.name.split(' ')[0]} Wall Archer`,
          faction,
          factionId,
          occupation: 'guard',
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
        });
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

  public damageAnimal(an: WorldAnimal, dmg: number) {
    if (an.dead) return;
    an.hp -= dmg;
    an.hitFlash = 0.2;
    sfx.hit(false);
    this.spawnParticles(an.x, an.y, '#a62b2b', 6, 70);
    this.spawnFloatingText(an.x, an.y - 14, `-${dmg}`, '#e05545', 0.95);

    // Scare away from player
    const dx = an.x - this.player.x;
    const dy = an.y - this.player.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    an.vx = (dx / d) * 65;
    an.vy = (dy / d) * 65;
    an.wanderTimer = 1.8;

    if (an.townOwned && an.townName) {
      const witness = this.findCrimeWitness();
      if (witness) {
        const town = this.towns.find((t) => t.name === an.townName);
        const fid: FactionId = town ? this.getTownFaction(town) : 'hearthwardens';
        this.character.factions[fid] = (this.character.factions[fid] ?? 0) - 12;
        this.spawnFloatingText(witness.x, witness.y - 22, 'Livestock Crime! (-12 Rep)', '#e05545', 1.0);
        this.callbacks.onChronicle(
          witness.name,
          `Witnessed you harming ${an.townName}'s ${an.name}! (${FACTION_META[fid].name} -12 Standing)`,
          'omen'
        );
      }
    }

    if (an.hp <= 0) {
      an.dead = true;
      const idx = this.animals.indexOf(an);
      if (idx >= 0) this.animals.splice(idx, 1);
      if (an.kind === 'cow') {
        this.spawnDrop(an.x, an.y, 'raw_meat', 3);
        this.spawnDrop(an.x, an.y, 'raw_hide', 2);
      } else if (an.kind === 'pig') {
        this.spawnDrop(an.x, an.y, 'raw_meat', 2);
        this.spawnDrop(an.x, an.y, 'raw_hide', 1);
      } else if (an.kind === 'sheep') {
        this.spawnDrop(an.x, an.y, 'raw_meat', 2);
        this.spawnDrop(an.x, an.y, 'wool', 1);
        this.spawnDrop(an.x, an.y, 'raw_hide', 1);
      } else if (an.kind === 'chicken') {
        this.spawnDrop(an.x, an.y, 'raw_meat', 1);
        this.spawnDrop(an.x, an.y, 'egg', 1);
        this.spawnDrop(an.x, an.y, 'feathers', 2);
      } else if (an.kind === 'bird') {
        this.spawnDrop(an.x, an.y, 'feathers', 2);
      } else if (an.kind === 'cat') {
        this.spawnDrop(an.x, an.y, 'wool', 1);
      } else if (an.kind === 'rat') {
        this.spawnDrop(an.x, an.y, 'bone_shard', 1);
      } else {
        this.spawnDrop(an.x, an.y, 'raw_meat', 1);
      }
    }
    this.emitHud();
  }

  private updateAnimals(dt: number) {
    if (this.currentZone.kind !== 'overworld') return;
    const owTile = (tx: number, ty: number) => this.worldStore.getTile(tx, ty);
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const an = this.animals[i];
      if (an.dead) {
        this.animals.splice(i, 1);
        continue;
      }
      if (Math.hypot(an.x - this.player.x, an.y - this.player.y) > 1200) continue;

      if (!an.flying) {
        this.ensureNotStuck(an, 7, owTile, true);
      }

      an.hitFlash = Math.max(0, an.hitFlash - dt);
      if ((an.produceCooldown ?? 0) > 0) {
        an.produceCooldown = Math.max(0, (an.produceCooldown ?? 0) - dt);
      }
      if ((an.tendedCooldown ?? 0) > 0) {
        an.tendedCooldown = Math.max(0, (an.tendedCooldown ?? 0) - dt);
      }
      an.wanderTimer -= dt;
      if (an.wanderTimer <= 0) {
        an.wanderTimer = an.kind === 'rat' || an.kind === 'bird' ? 1.4 + Math.random() * 2.2 : 2.5 + Math.random() * 4;
        const homeX = an.homeTx * TILE_SIZE + 16;
        const homeY = an.homeTy * TILE_SIZE + 16;
        if (!an.penBounds && Math.hypot(an.x - homeX, an.y - homeY) > TILE_SIZE * 5) {
          const ang = Math.atan2(homeY - an.y, homeX - an.x);
          const spd = an.kind === 'bird' ? 42 : an.kind === 'rat' ? 38 : 22;
          an.vx = Math.cos(ang) * spd;
          an.vy = Math.sin(ang) * spd;
        } else if (Math.random() < 0.45) {
          an.vx = 0;
          an.vy = 0;
        } else {
          const ang = Math.random() * Math.PI * 2;
          const spd = an.kind === 'bird' ? 42 : an.kind === 'rat' ? 38 : an.kind === 'cat' ? 28 : 18;
          an.vx = Math.cos(ang) * spd;
          an.vy = Math.sin(ang) * spd;
        }
      }

      // Cats playfully chase nearby rats!
      if (an.kind === 'cat') {
        const rat = this.animals.find(
          (r) => !r.dead && r.kind === 'rat' && Math.hypot(r.x - an.x, r.y - an.y) < 140
        );
        if (rat) {
          const dx = rat.x - an.x;
          const dy = rat.y - an.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          an.vx = (dx / d) * 46;
          an.vy = (dy / d) * 46;
          if (d < 16) {
            this.damageAnimal(rat, 5);
          }
        }
      }

      if (an.vx !== 0 || an.vy !== 0) {
        if (Math.abs(an.vx) > 0.5) {
          an.facing = an.vx >= 0 ? 1 : -1;
        }
        if (an.flying) {
          an.x += an.vx * dt;
          an.y += an.vy * dt;
          an.z = 5 + Math.abs(Math.sin(this.simTime * 7 + i)) * 5;
        } else {
          const prevX = an.x;
          const prevY = an.y;
          this.tryMoveEntity(an, an.vx * dt, an.vy * dt, 7, owTile, true);
          const movedDist = Math.hypot(an.x - prevX, an.y - prevY);
          const wantedDist = Math.hypot(an.vx * dt, an.vy * dt);
          if (wantedDist > 0.05 && movedDist < wantedDist * 0.25) {
            // Re-steer smoothly away from fences, walls, or water instead of walking in place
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
  }

  public isBedOwnedByPlayer(tx: number, ty: number): boolean {
    if (this.currentZone.kind === 'interior') {
      const zid = this.currentZone.id;
      if (
        zid.startsWith('hall_') ||
        zid.startsWith('smithy_') ||
        zid.startsWith('millhouse_') ||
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
    const nearStronghold = this.strongholds.some((s) => Math.hypot(s.tx - tx, s.ty - ty) <= 18);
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
    if (innTown && coinCost > 0) {
      if (this.character.gold < coinCost) return;
      this.character.gold -= coinCost;
      const econMap = ensureAllSettlementEconomies(this.worldSave, this.towns);
      if (econMap[innTown.name]) {
        econMap[innTown.name].treasuryGold += coinCost;
      }
    }
    this.lastPhase = 'Day';
    sfx.setMusicMood('day');
    this.advanceToNextDawn(quality, 0.09);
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
  }

  public getTownForNpc(npc: WorldNPC): TownInfo {
    let best = this.towns[0] ?? { name: 'Oakhaven Guildhall', tx: 37, ty: 38, kind: 'guild_citadel' as const };
    let bestD = Infinity;
    for (const t of this.towns) {
      const refTx = npc.insideZoneId ? this.currentZone.returnTx : npc.x / TILE_SIZE;
      const refTy = npc.insideZoneId ? this.currentZone.returnTy : npc.y / TILE_SIZE;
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
    const cost = rep >= 30 ? 7 : 11;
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
      return { ok: false, message: `Requires ${info.cost}g to lodge until dawn.` };
    }
    const town = this.getTownForNpc(npc);
    this.sleepUntilDawn(1.0, town, info.cost);
    return { ok: true, message: `Lodged in ${town.name} for ${info.cost}g. Awakened refreshed at Dawn!` };
  }

  public buyItemFromNpcVendor(npc: WorldNPC, itemId: string, count: number): { ok: boolean; message: string } {
    const { town, settlement, towns } = this.getSettlementEconomyForNpc(npc);
    const quote = quoteItemInSettlement(itemId, settlement, towns, town, this.worldSave.weather, this.character, npc.factionId);
    if (quote.lockedReason) return { ok: false, message: quote.lockedReason };
    if (quote.stock < count) return { ok: false, message: `Only ${quote.stock} left in town stock.` };
    const totalCost = quote.buyPrice * count;
    if (this.character.gold < totalCost) return { ok: false, message: `Requires ${totalCost}g.` };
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
      message: `Bought ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${totalCost}g.`,
    };
  }

  public sellItemToNpcVendor(npc: WorldNPC, itemId: string, count: number): { ok: boolean; message: string } {
    const have = this.getItemCount(itemId);
    if (have < count) return { ok: false, message: 'Not enough in pack.' };
    const { town, settlement, towns } = this.getSettlementEconomyForNpc(npc);
    if ((this.character.factions[npc.factionId] ?? 0) < 0) {
      return { ok: false, message: 'Refused due to Unfriendly faction standing.' };
    }
    const quote = quoteItemInSettlement(itemId, settlement, towns, town, this.worldSave.weather, this.character, npc.factionId);
    const totalPayout = quote.sellPrice * count;
    if (settlement.treasuryGold < totalPayout) {
      return { ok: false, message: `${town.name} treasury only holds ${settlement.treasuryGold}g right now.` };
    }
    this.consumeItem(itemId, count);
    this.character.gold += totalPayout;
    settlement.treasuryGold -= totalPayout;
    settlement.stock[itemId] = (settlement.stock[itemId] ?? 0) + count;
    sfx.catchFish();
    this.emitHud();
    return {
      ok: true,
      message: `Sold ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} for ${totalPayout}g.`,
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
      value = Math.max(5, Math.round(appraiseEquipmentValue(w, 'weapon') * specMult));
      name = w.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${settlement.treasuryGold}g) cannot afford ${value}g.` };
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
      value = Math.max(5, Math.round(appraiseEquipmentValue(s, 'shield') * specMult));
      name = s.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${settlement.treasuryGold}g) cannot afford ${value}g.` };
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
      value = Math.max(5, Math.round(appraiseEquipmentValue(a, 'armor') * specMult));
      name = a.name;
      if (settlement.treasuryGold < value) {
        return { ok: false, message: `${town.name} treasury (${settlement.treasuryGold}g) cannot afford ${value}g.` };
      }
      this.character.armors = this.character.armors.filter((x) => x.id !== equipId);
      if (this.character.backpackGrid) delete this.character.backpackGrid[`armor:${equipId}`];
    }

    settlement.treasuryGold -= value;
    this.character.gold += value;
    sfx.catchFish();
    this.emitHud();
    return { ok: true, message: `Sold ${name} to ${npc.name.split(' ')[0]} for ${value}g.` };
  }

  public studyBlueprintFromNpc(npc: WorldNPC, blueprintId: string): { ok: boolean; message: string } {
    const bp = BLUEPRINT_DEFS[blueprintId];
    if (!bp) return { ok: false, message: 'Unknown blueprint.' };
    const known = this.character.knownBlueprints ?? [];
    if (known.includes(blueprintId)) return { ok: false, message: 'Already learned.' };
    const rep = this.character.factions[bp.requiredFaction] ?? 0;
    if (rep < bp.requiredRep) {
      return {
        ok: false,
        message: `Requires ${bp.requiredRep} ${FACTION_META[bp.requiredFaction].shortName} Rep (have ${rep}).`,
      };
    }
    if (this.character.gold < bp.studyGold) {
      return { ok: false, message: `Requires ${bp.studyGold}g study fee.` };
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
}

import {
  BiomeType,
  CharacterSave,
  Colonist,
  CropPlot,
  Enemy,
  EnemyKind,
  FactionId,
  FloatingText,
  HotbarSlot,
  MountId,
  Particle,
  Projectile,
  Quest,
  RemotePlayer,
  ResourceNode,
  SpellDef,
  TileOverride,
  TileType,
  TownInfo,
  WeaponKind,
  WeatherType,
  WorkstationKind,
  WorldDrop,
  WorldMount,
  WorldNPC,
  WorldSave,
} from '../types/game';
import { sfx } from './audio';
import {
  BESTIARY_DEFS,
  detectFightingStyle,
  FACTION_META,
  getFactionDiscount,
  ITEM_CATALOG,
  MOUNTS,
  STRUCTURE_HP,
} from './catalog';
import { NAMED_SPRITES } from './pixelArt';
import { renderGameWorld, RenderState } from './renderer';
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
  isDead: boolean;
}

export interface SimulationCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenNpc: (npc: WorldNPC) => void;
  onOpenWorkstation: (kind: WorkstationKind) => void;
  onStartFishing: () => void;
  onChronicle: (speaker: string, text: string, tone: 'omen' | 'god' | 'npc' | 'coop' | 'system') => void;
  onSyncTile?: (ov: TileOverride) => void;
  onSyncCrop?: (crop: CropPlot, remove?: boolean) => void;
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
  public drops: WorldDrop[] = [];
  public enemies: Enemy[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public remotePlayers = new Map<string, RemotePlayer>();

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

  public getTile(tx: number, ty: number): TileType {
    return this.worldStore.getTile(tx, ty);
  }
  public getBaseTile(tx: number, ty: number): TileType {
    return this.worldStore.getBaseTile(tx, ty);
  }
  public getBiome(tx: number, ty: number): BiomeType {
    return this.worldStore.getBiome(tx, ty);
  }

  public player = {
    x: HEARTH_TX * TILE_SIZE + 16,
    y: (HEARTH_TY + 2) * TILE_SIZE + 16,
    vx: 0,
    vy: 0,
    facing: 1,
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
      recruitedIds
    );

    this.tileOverrides.clear();
    for (const ov of this.worldSave.tileOverrides) {
      this.tileOverrides.set(`${ov.tx},${ov.ty}`, ov);
    }

    this.crops.clear();
    for (const c of this.worldSave.crops) {
      this.crops.set(`${c.tx},${c.ty}`, { ...c });
    }

    this.colonists = this.worldSave.colonists.map((c) => ({ ...c }));
    this.mounts = Array.isArray(this.worldSave.mounts) ? this.worldSave.mounts.map((m) => ({ ...m })) : [];
    // Ensure Oakhaven & Grimford stables have display stock mounts if none spawned yet
    if (!this.mounts.some((m) => m.ownerId === null)) {
      this.mounts.push(
        {
          id: 'stable_oak_1',
          mountId: 'ashwood_steed',
          name: 'Ashwood Steed',
          x: 42 * TILE_SIZE + 16,
          y: 37 * TILE_SIZE + 16,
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
          x: 42 * TILE_SIZE + 16,
          y: 39 * TILE_SIZE + 16,
          facing: -1,
          hp: 260,
          maxHp: 260,
          ownerId: null,
          hitched: true,
        }
      );
    }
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

  public addItem(itemId: string, count: number) {
    const def = ITEM_CATALOG[itemId];
    if (!def || count <= 0) return;
    const existing = this.character.inventory.find((i) => i.id === itemId);
    if (existing) {
      existing.count += count;
    } else {
      this.character.inventory.push({ ...def, count });
    }
    this.advanceQuestProgress('gather', itemId, count);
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
    const armors = [
      this.character.armors.find((a) => a.id === this.character.equippedArmor.helm),
      this.character.armors.find((a) => a.id === this.character.equippedArmor.chest),
      this.character.armors.find((a) => a.id === this.character.equippedArmor.legs),
    ];
    const armorDef = armors.reduce((acc, a) => acc + (a?.defense ?? 0), 0);
    const armorHp = armors.reduce((acc, a) => acc + (a?.hpBonus ?? 0), 0);
    const armorArcana = armors.reduce((acc, a) => acc + (a?.arcanaBonus ?? 0), 0);
    const armorStealth = armors.reduce((acc, a) => acc + (a?.stealthBonus ?? 0), 0);
    const mount = MOUNTS[this.character.activeMount] ?? MOUNTS.none;
    const slot = this.getActiveHotbarSlot();
    const activeWep =
      slot && slot.kind === 'weapon'
        ? this.character.weapons.find((w) => w.id === slot.refId)
        : this.character.weapons.find((w) => w.id === this.character.equippedWeaponId);
    const staffArcana = activeWep?.kind === 'staff' ? 2 : 0;

    return {
      maxHp: s.maxHp + armorHp,
      defense: s.defense + armorDef + mount.armorBonus,
      arcana: s.arcana + armorArcana + staffArcana,
      stealth: s.stealth + armorStealth + mount.stealthBonus,
      mountSpeed: mount.speedBonus,
    };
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

  public setTileAndSync(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    this.worldStore.setTile(tx, ty, tile, hp, maxHp);
    const ov: TileOverride = { tx, ty, tile, hp, maxHp };
    this.tileOverrides.set(`${tx},${ty}`, ov);
    this.callbacks.onSyncTile?.(ov);
  }

  public handleDash() {
    if (this.paused || this.isDead || this.player.dashCooldown > 0) return;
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

  public getNearestWorkstation(): { kind: WorkstationKind; label: string; x: number; y: number } | null {
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    const labels: Record<WorkstationKind, string> = {
      smelter: 'Use Smelter',
      forge: 'Use Forge',
      anvil: 'Use Anvil',
      mill: 'Use Mill',
      guild_board: 'Guild Board',
    };
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const t = this.getTile(tx, ty);
        if (t === 'smelter' || t === 'forge' || t === 'anvil' || t === 'mill' || t === 'guild_board') {
          return {
            kind: t,
            label: labels[t],
            x: tx * TILE_SIZE + 16,
            y: ty * TILE_SIZE + 16,
          };
        }
      }
    }
    return null;
  }

  public handleInteract() {
    if (this.paused || this.isDead) return;
    // 1. Check nearest NPC
    const nearest = this.getNearestNpc(68);
    if (nearest) {
      this.callbacks.onOpenNpc(nearest);
      return;
    }
    // 2. Check nearest Workstation (Smelter, Forge, Anvil, Mill, Guild Board)
    const station = this.getNearestWorkstation();
    if (station) {
      this.callbacks.onOpenWorkstation(station.kind);
      return;
    }
    // 2b. Check nearest owned WorldMount to mount/dismount
    if (this.character.activeMount === 'none' && this.getNearestMount(64, true)) {
      this.toggleMount();
      return;
    }
    // 3. Check nearby gate toggle or mature crop harvest
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        const crop = this.crops.get(`${tx},${ty}`);
        if (crop && crop.stage >= 3) {
          this.harvestCrop(tx, ty, crop);
          return;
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
    if (crop.type === 'wheat') {
      this.spawnDrop(cx, cy, 'bread', 2);
      this.spawnDrop(cx, cy, 'wheat_seed', 2);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Wheat!', '#f7d66d');
    } else if (crop.type === 'sunroot') {
      this.spawnDrop(cx, cy, 'healing_salve', 1);
      this.spawnDrop(cx, cy, 'sunroot_seed', 1);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Sunroot!', '#f7d66d');
    } else if (crop.type === 'nightshade') {
      this.spawnDrop(cx, cy, 'shadow_herb', 2);
      this.spawnDrop(cx, cy, 'nightshade_seed', 1);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Nightshade!', '#b678db');
    } else {
      this.spawnDrop(cx, cy, 'wood', 5);
      this.spawnFloatingText(cx, cy - 16, 'Harvested Timber!', '#9c6137');
    }
    sfx.catchFish();
  }

  public getNearestNpc(maxDist = 64): WorldNPC | null {
    let best: WorldNPC | null = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      if (npc.recruited) continue;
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

      // Hoe -> till soil
      if (item.id === 'hoe' && distToCursor <= 115) {
        const t = this.getTile(tx, ty);
        if (t === 'grass' || t === 'forest_floor' || t === 'marsh') {
          this.setTileAndSync(tx, ty, 'tilled_soil');
          sfx.chopOrMine(false);
          this.spawnParticles(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, '#693c21', 6, 40);
        }
        return;
      }

      // Iron Spade -> dig trench / irrigation line
      if (item.id === 'shovel' && distToCursor <= 115) {
        this.digTrenchAt(tx, ty);
        return;
      }

      // Woodcutter's Axe -> fell trees fast!
      if (item.id === 'axe' && distToCursor <= 76) {
        this.player.attackCooldown = 0.34;
        this.player.swingTimer = 0.16;
        this.player.swingDuration = 0.16;
        for (let i = this.nodes.length - 1; i >= 0; i--) {
          const node = this.nodes[i];
          const nx = node.tx * TILE_SIZE + 16;
          const ny = node.ty * TILE_SIZE + 16;
          if (Math.hypot(nx - worldX, ny - worldY) <= 36) {
            const isTree = node.type === 'oak_tree' || node.type === 'pine_tree';
            this.hitResourceNode(i, isTree ? 28 : 10, 'axe');
            break;
          }
        }
        return;
      }

      // Iron Pickaxe -> mine stone, iron & runestones fast!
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
              node.type === 'iron_vein' ||
              node.type === 'runestone_vein' ||
              node.type === 'crypt_obelisk';
            this.hitResourceNode(i, isOre ? 32 : 10, 'pickaxe');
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
    const t = this.getTile(tx, ty);
    const ptx = Math.floor(this.player.x / TILE_SIZE);
    const pty = Math.floor(this.player.y / TILE_SIZE);
    if (tileToPlace === 'wood_bridge') {
      return t === 'water' || t === 'marsh' || t === 'trench' || t === 'irrigated_trench';
    }
    if (tileToPlace === 'dirt_path' || tileToPlace === 'cobble_path') {
      if (t === 'water' || t === 'hearth' || t === 'wood_wall' || t === 'stone_wall' || t === 'watchtower') {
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
      t === 'watchtower'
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

    this.player.stamina -= weapon.staminaCost;
    this.player.attackCooldown = 1 / weapon.speed;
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
      const agiBonus = 1 + (this.character.stats.agility - 10) * 0.04;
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
      const agiBonus = 1 + (this.character.stats.agility - 10) * 0.035;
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

    // Melee strike across remaining 7 melee/arcane kinds
    sfx.swing(weapon.kind === 'dagger' || weapon.kind === 'knuckles');
    const mightBonus = 1 + (this.character.stats.might - 10) * 0.045;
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
          const armorBreaker = weapon.kind === 'axe' && en.kind === 'crypt_knight' ? 1.25 : 1;
          const dmg = Math.round(
            weapon.damage * mightBonus * armorBreaker * (isBackstab ? weapon.critMultiplier : 1)
          );
          const knockForce = weapon.kind === 'mace' ? 170 : weapon.kind === 'axe' ? 140 : 115;
          if (weapon.kind === 'mace') {
            en.staggerTimer = Math.max(en.staggerTimer, 0.45);
          }
          this.damageEnemy(en, dmg, isBackstab, Math.cos(angle) * knockForce, Math.sin(angle) * knockForce);
        }
      }
    }

    // Harvest resource nodes within melee reach (tools do bonus!)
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

  private hitResourceNode(index: number, dmg: number, usedTool: 'axe' | 'pickaxe' | 'weapon' = 'weapon') {
    const node = this.nodes[index];
    const isStone = node.type === 'stone_outcrop' || node.type === 'iron_vein' || node.type === 'runestone_vein' || node.type === 'crypt_obelisk';
    let finalDmg = dmg;
    if (isStone && usedTool !== 'pickaxe') {
      finalDmg = Math.max(4, Math.round(dmg * 0.5));
      if (node.type === 'iron_vein' || node.type === 'runestone_vein') {
        this.spawnFloatingText(node.tx * TILE_SIZE + 16, node.ty * TILE_SIZE - 8, 'Pickaxe faster!', '#9fa4b5', 0.8);
      }
    }
    node.hp -= finalDmg;
    node.hitFlash = 0.14;
    sfx.chopOrMine(isStone);
    this.spawnParticles(node.tx * TILE_SIZE + 16, node.ty * TILE_SIZE + 16, isStone ? '#9aa0b0' : '#8a522e', 6, 70);

    if (node.hp <= 0) {
      this.worldStore.harvestedNodeIds.add(node.id);
      this.worldStore.nodeMap.delete(`${node.tx},${node.ty}`);
      this.nodes.splice(index, 1);
      const nx = node.tx * TILE_SIZE + 16;
      const ny = node.ty * TILE_SIZE + 16;
      const weatherYield =
        this.worldSave.weather === 'fog' && node.type === 'shadow_herb'
          ? 2
          : this.worldSave.weather === 'frost_gale' && node.type === 'runestone_vein'
            ? 2
            : 1;

      if (node.type === 'oak_tree' || node.type === 'pine_tree') {
        const amt = node.type === 'pine_tree' ? 5 : 4;
        this.spawnDrop(nx, ny, 'wood', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Timber`, '#cfa16b');
      } else if (node.type === 'stone_outcrop') {
        this.spawnDrop(nx, ny, 'stone', 4);
        this.spawnFloatingText(nx, ny - 10, '+4 Granite', '#b4b7c4');
      } else if (node.type === 'iron_vein') {
        this.spawnDrop(nx, ny, 'iron_ore', 3);
        this.spawnDrop(nx, ny, 'stone', 2);
        this.spawnFloatingText(nx, ny - 10, '+3 Iron Ore', '#f29d38');
      } else if (node.type === 'runestone_vein') {
        const amt = 2 * weatherYield;
        this.spawnDrop(nx, ny, 'runestone', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Runestone`, '#63a6c9');
      } else if (node.type === 'berry_bush') {
        this.spawnDrop(nx, ny, 'berries', 3);
        this.spawnFloatingText(nx, ny - 10, '+3 Berries', '#e05545');
      } else if (node.type === 'shadow_herb') {
        const amt = 2 * weatherYield;
        this.spawnDrop(nx, ny, 'shadow_herb', amt);
        this.spawnFloatingText(nx, ny - 10, `+${amt} Night-Moss`, '#b678db');
      } else if (node.type === 'crypt_obelisk') {
        this.spawnDrop(nx, ny, 'soul_shard', 2);
        this.spawnDrop(nx, ny, 'runestone', 2);
        this.spawnFloatingText(nx, ny - 10, '+2 Soul Shards', '#b678db');
      }
      this.addXp(12);
    }
  }

  public damageEnemy(en: Enemy, dmg: number, isCrit: boolean, knockX = 0, knockY = 0) {
    en.hp -= dmg;
    en.hitFlash = 0.14;
    en.x += knockX * 0.08;
    en.y += knockY * 0.08;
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

      // Physical ground drops (with player-scaled gold)
      const baseGold =
        en.kind === 'necromancer'
          ? 18
          : en.kind === 'crypt_knight'
            ? 12
            : en.kind === 'fog_stalker'
              ? 8
              : 4;
      const goldDrop = Math.round(baseGold + (en.level - 1) * 1.5);
      this.spawnDrop(en.x, en.y, 'gold_coin', goldDrop);
      this.spawnDrop(en.x, en.y, 'bone_shard', en.kind === 'crypt_knight' ? 2 : 1);
      if (en.kind === 'bone_archer') this.spawnDrop(en.x, en.y, 'arrow_bundle', 2);
      else if (en.kind === 'fog_stalker') this.spawnDrop(en.x, en.y, 'shadow_herb', 1);
      else if (en.kind === 'blight_hound') this.spawnDrop(en.x, en.y, 'berries', 1);
      else if (en.kind === 'crypt_knight') this.spawnDrop(en.x, en.y, 'iron_ore', 2);
      if (en.kind === 'necromancer' || this.worldSave.weather === 'blood_moon') {
        this.spawnDrop(en.x, en.y, 'soul_shard', 1);
        if (en.kind === 'necromancer') this.spawnDrop(en.x, en.y, 'runestone', 1);
      }

      // Faction standing reward for defending towns or the Hearth
      let rewardedFaction: FactionId | null = null;
      for (const npc of this.npcs) {
        if (!npc.recruited && Math.hypot(npc.x - en.x, npc.y - en.y) <= 320) {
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
      this.spawnParticles(en.x, en.y, '#6b3e82', 14, 130);
    }
  }

  private updateDrops(dt: number) {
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
      if (dist < 62 && dist > 1) {
        const pull = (1 - dist / 62) * 260;
        dr.x += (dx / dist) * pull * dt;
        dr.y += (dy / dist) * pull * dt;
      }
      if (dist <= 22) {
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

  private updateClockAndWeather(dt: number) {
    // Full day-night cycle takes ~180 seconds
    this.worldSave.timeOfDay += dt / 180;
    if (this.worldSave.timeOfDay >= 1) {
      this.worldSave.timeOfDay -= 1;
      this.worldSave.day += 1;
      this.advanceQuestProgress('survive_night', 'night', 1);
      this.callbacks.onChronicle('Dawn Breaks', `Day ${this.worldSave.day} dawns over the stronghold.`, 'omen');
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
      const shield = this.character.shields.find((s) => s.id === this.character.equippedShieldId);
      p.parryWindow = shield?.parryWindow ?? 0.22;
    }
    p.blocking = wantsBlock;

    // Movement (includes Mount Speed Bonus!)
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    const agiSpeed = 138 + (this.character.stats.agility - 10) * 3 + eff.mountSpeed;
    let speed = agiSpeed;
    if (p.stealthing) speed *= 0.6;
    if (p.blocking) speed *= 0.55;
    if (this.worldSave.weather === 'frost_gale' && !this.isNearHeat(p.x, p.y)) speed *= 0.88;

    const tx = Math.floor(p.x / TILE_SIZE);
    const ty = Math.floor(p.y / TILE_SIZE);

    // Infinite chunk streaming around player
    const chunkKey = `${Math.floor(tx / CHUNK_SIZE)},${Math.floor(ty / CHUNK_SIZE)}`;
    if (chunkKey !== this.lastChunkKey) {
      this.lastChunkKey = chunkKey;
      const discovered = this.worldStore.ensureChunksAround(tx, ty, 3);
      if (discovered.length > 0) {
        const newestTown = this.towns[this.towns.length - 1];
        if (newestTown) {
          this.callbacks.onChronicle('Frontier Mapped', `Sighted ${newestTown.name} in the outer wilds.`, 'system');
        }
      }
    }

    const currentTile = this.getTile(tx, ty);
    if (currentTile === 'cobble_path') speed *= 1.2;
    else if (currentTile === 'dirt_path' || currentTile === 'wood_floor' || currentTile === 'stone_floor') speed *= 1.12;
    else if (currentTile === 'wood_bridge') speed *= 1.08;
    else if (currentTile === 'trench' || currentTile === 'irrigated_trench') speed *= 0.68;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      this.tryMoveEntity(p, (dx / len) * speed * dt, (dy / len) * speed * dt, 10);
      p.walkPhase += dt * (p.stealthing ? 0.6 : 1);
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

  private tryMoveEntity(ent: { x: number; y: number }, mx: number, my: number, radius: number) {
    const nx = ent.x + mx;
    if (!this.collidesAt(nx, ent.y, radius)) {
      ent.x = nx;
    }
    const ny = ent.y + my;
    if (!this.collidesAt(ent.x, ny, radius)) {
      ent.y = ny;
    }
  }

  private collidesAt(x: number, y: number, r: number): boolean {
    const minTx = Math.floor((x - r) / TILE_SIZE);
    const maxTx = Math.floor((x + r) / TILE_SIZE);
    const minTy = Math.floor((y - r) / TILE_SIZE);
    const maxTy = Math.floor((y + r) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (isTileSolid(this.getTile(tx, ty))) return true;
      }
    }
    return false;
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
    }
  }

  private npcGreetTimer = 0;
  private hasGreetedOnEntry = false;

  private updateNpcs(dt: number) {
    const phase = this.getPhase();
    const timeOfDay = this.worldSave.timeOfDay;

    // Greeting on world entry — find nearest NPC within range and have them speak
    if (!this.hasGreetedOnEntry) {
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

    for (const npc of this.npcs) {
      if (npc.recruited) continue;

      // Initialize schedule fields
      if (!npc.schedulePhase) {
        npc.schedulePhase = 'wander';
        npc.scheduleTimer = 3 + Math.random() * 5;
        npc.walkPhase = 0;
        npc.vx = 0;
        npc.vy = 0;
        npc.facing = 1;
        npc.homeTx = Math.floor(npc.x / TILE_SIZE);
        npc.homeTy = Math.floor(npc.y / TILE_SIZE);
      }

      npc.scheduleTimer = (npc.scheduleTimer ?? 0) - dt;
      if ((npc.scheduleTimer ?? 0) <= 0) {
        // Determine schedule based on time of day
        if (phase === 'Night') {
          npc.schedulePhase = 'rest';
          npc.scheduleTimer = 8 + Math.random() * 6;
        } else if (phase === 'Dawn' || (timeOfDay >= 0.08 && timeOfDay < 0.12)) {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 5 + Math.random() * 4;
        } else if (phase === 'Dusk') {
          npc.schedulePhase = 'eat';
          npc.scheduleTimer = 5 + Math.random() * 3;
        } else {
          // Daytime: alternate between work and wander
          npc.schedulePhase = Math.random() < 0.5 ? 'work' : 'wander';
          npc.scheduleTimer = 6 + Math.random() * 8;
        }
      }

      // Execute schedule behavior
      const homeX = (npc.homeTx ?? Math.floor(npc.x / TILE_SIZE)) * TILE_SIZE + 16;
      const homeY = (npc.homeTy ?? Math.floor(npc.y / TILE_SIZE)) * TILE_SIZE + 16;

      if (npc.schedulePhase === 'rest') {
        // Stay near home, barely move
        const dx = homeX - npc.x;
        const dy = homeY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 24) {
          this.tryMoveEntity({ x: npc.x, y: npc.y }, (dx / dist) * 22 * dt, (dy / dist) * 22 * dt, 9);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.3;
        }
      } else if (npc.schedulePhase === 'eat') {
        // Move toward home and "eat" (stay put)
        const dx = homeX - npc.x;
        const dy = homeY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 20) {
          this.tryMoveEntity(npc, (dx / dist) * 40 * dt, (dy / dist) * 40 * dt, 9);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.5;
          npc.facing = dx >= 0 ? 1 : -1;
        }
      } else if (npc.schedulePhase === 'wander') {
        // Wander around home area
        const wanderRadius = 60;
        const angle = Math.random() * Math.PI * 2;
        const targetX = homeX + Math.cos(angle) * wanderRadius;
        const targetY = homeY + Math.sin(angle) * wanderRadius;
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        this.tryMoveEntity(npc, (dx / dist) * 36 * dt, (dy / dist) * 36 * dt, 9);
        npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.6;
        npc.facing = dx >= 0 ? 1 : -1;
      } else if (npc.schedulePhase === 'work') {
        // Work: move around village area more actively
        const workRadius = 90;
        const angle = (this.simTime * 0.3 + (npc.homeTx ?? 0) * 0.5) % (Math.PI * 2);
        const targetX = homeX + Math.cos(angle) * workRadius;
        const targetY = homeY + Math.sin(angle) * workRadius;
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        if (dist > 12) {
          this.tryMoveEntity(npc, (dx / dist) * 44 * dt, (dy / dist) * 44 * dt, 9);
          npc.walkPhase = (npc.walkPhase ?? 0) + dt * 0.7;
          npc.facing = dx >= 0 ? 1 : -1;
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
            this.projectiles.push({
              id: `wt_${Math.random()}`,
              owner: 'colonist',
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
    const phase = this.getPhase();
    const isNight = phase === 'Night' || phase === 'Dusk' || this.worldSave.weather === 'blood_moon';
    const maxEnemies = isNight
      ? Math.min(30, 6 + this.worldSave.day * 3 + (this.worldSave.weather === 'blood_moon' ? 8 : 0))
      : 4;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
      this.spawnTimer = isNight ? Math.max(2.0, 5.5 - this.worldSave.day * 0.3) : 12;
      this.spawnWaveEnemy(isNight);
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

      // Initialize AI state and patrol point
      if (!en.aiState) {
        en.aiState = 'patrol';
        en.patrolX = en.x;
        en.patrolY = en.y;
        en.patrolTimer = 2 + Math.random() * 4;
        en.detectRange = en.kind === 'fog_stalker' || en.kind === 'dire_bat' ? 340
          : en.kind === 'wraith' ? 300
          : en.kind === 'necromancer' ? 320
          : en.kind === 'plague_rider' ? 360
          : 240;
      }

      const stealthFactor = this.player.stealthing ? 0.4 : 1;
      const fogFactor = this.worldSave.weather === 'fog' ? 0.7 : 1;
      const detectRange = (en.detectRange ?? 240) * stealthFactor * fogFactor;
      const distPlayer = Math.hypot(this.player.x - en.x, this.player.y - en.y);

      // Wraiths phase through walls — don't collide
      const isPhasing = en.kind === 'wraith';
      // Dire bats fly — ignore terrain
      const isFlying = en.kind === 'dire_bat';

      // Determine target based on AI state
      let targetX = en.patrolX ?? en.x;
      let targetY = en.patrolY ?? en.y;
      let targetKind: 'player' | 'colonist' | 'hearth' | 'patrol' = 'patrol';
      let targetCol: Colonist | null = null;

      const distHearth = Math.hypot(hearthX - en.x, hearthY - en.y);
      const hearthDetectRange = isNight ? 200 : 120;

      // Priority: player > nearby colonist > hearth (only if close) > patrol
      if (distPlayer < detectRange) {
        targetX = this.player.x;
        targetY = this.player.y;
        targetKind = 'player';
        en.aiState = 'hunt';
      } else {
        let foundTarget = false;
        for (const col of this.colonists) {
          if (Math.hypot(col.x - en.x, col.y - en.y) < 180) {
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
      en.facing = dx >= 0 ? 1 : -1;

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
              this.enemies.push({
                id: `en_${Math.random()}`,
                kind: 'corpse',
                name: 'Risen Corpse',
                level: summonLv,
                x: en.x + (Math.random() - 0.5) * 40,
                y: en.y + (Math.random() - 0.5) * 40,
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
              this.spawnParticles(en.x, en.y, '#7ce86b', 10, 80);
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
          this.tryMoveEntity(en, stepX, stepY, 9);

          // If blocked by wall/gate, attack it — but only when actively hunting
          if (Math.hypot(en.x - prevX, en.y - prevY) < 0.15 && en.attackCooldown <= 0 && en.aiState === 'hunt') {
            const checkTx = Math.floor((en.x + (dx / dist) * 20) / TILE_SIZE);
            const checkTy = Math.floor((en.y + (dy / dist) * 20) / TILE_SIZE);
            const bt = this.getTile(checkTx, checkTy);
            if (bt === 'wood_wall' || bt === 'stone_wall' || bt === 'gate_closed' || bt === 'watchtower') {
              en.aiState = 'bash';
              en.attackCooldown = en.kind === 'crypt_knight' || en.kind === 'plague_rider' ? 0.9 : 1.25;
              const hpObj = this.tileHp.get(`${checkTx},${checkTy}`);
              if (hpObj) {
                const wallDmg = en.kind === 'crypt_knight' || en.kind === 'plague_rider' ? en.damage * 1.5 : en.damage;
                hpObj.hp -= wallDmg;
                this.spawnParticles(checkTx * TILE_SIZE + 16, checkTy * TILE_SIZE + 16, '#9c6137', 5, 60);
                sfx.chopOrMine(bt === 'stone_wall');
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
    const angle = Math.random() * Math.PI * 2;
    const dist = 360 + Math.random() * 140;
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (isTileSolid(this.getTile(tx, ty))) return;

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
    const shield = this.character.shields.find((s) => s.id === this.character.equippedShieldId);
    const armor = eff.defense + (shield?.armorBonus ?? 0);
    let dmg = Math.max(2, rawDmg - Math.floor(armor * 0.45));

    if (p.blocking) {
      this.character.combatStyle.shieldBlocks += 1;
      if (p.parryWindow > 0 && attacker) {
        // Perfect Parry!
        sfx.parry();
        this.hitstopTimer = 0.055;
        this.camera.shake = Math.max(this.camera.shake, 0.6);
        attacker.staggerTimer = 1.6;
        this.damageEnemy(attacker, Math.round(12 + this.character.stats.might * 0.8), false);
        this.spawnParticles(p.x, p.y, '#f7d66d', 14, 140);
        this.spawnFloatingText(p.x, p.y - 24, 'PARRY!', '#f7d66d', 1.3);
        return;
      }
      const mit = shield?.blockMitigation ?? 0.6;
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
      if (tile === 'wood_wall' || tile === 'stone_wall' || tile === 'gate_closed') {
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
            this.damageEnemy(en, pr.damage, false, pr.vx * 0.25, pr.vy * 0.25);

            // Vampiric spell modifier
            if (pr.modifiers?.includes('vampiric')) {
              this.player.hp = Math.min(this.character.stats.maxHp, this.player.hp + 4);
            }

            // Chain spell modifier
            if (pr.modifiers?.includes('chain')) {
              const other = this.enemies.find((o) => o.id !== en.id && Math.hypot(o.x - en.x, o.y - en.y) < 110);
              if (other) {
                this.damageEnemy(other, Math.round(pr.damage * 0.65), false);
                this.spawnParticles(other.x, other.y, '#63a6c9', 5, 70);
              }
            }

            if (!pr.modifiers?.includes('piercing') || (pr.id.startsWith('blt_') && pr.piercedIds.length >= 2)) {
              this.projectiles.splice(i, 1);
              break;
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
    this.player.hp = Math.round(this.character.stats.maxHp * 0.8);
    this.player.stamina = this.character.stats.maxStamina;
    this.player.mana = this.character.stats.maxMana;
    this.player.hunger = 75;
    this.player.warmth = 95;
    this.player.x = HEARTH_TX * TILE_SIZE + 16;
    this.player.y = (HEARTH_TY + 2) * TILE_SIZE + 16;
    this.callbacks.onChronicle('Aurelion', 'The Ember God pulls your spirit back to the Hearth.', 'god');
    this.emitHud();
  }

  public exportWorldState(): WorldSave {
    this.worldSave.tileOverrides = Array.from(this.tileOverrides.values());
    this.worldSave.harvestedNodeIds = Array.from(this.worldStore.harvestedNodeIds);
    this.worldSave.crops = Array.from(this.crops.values());
    this.worldSave.colonists = this.colonists.map((c) => ({ ...c }));
    this.worldSave.mounts = this.mounts.map((m) => ({ ...m }));
    this.worldSave.updatedAt = Date.now();
    return this.worldSave;
  }

  public emitHud() {
    const tx = Math.floor(this.player.x / TILE_SIZE);
    const ty = Math.floor(this.player.y / TILE_SIZE);
    const nearest = this.getNearestNpc(68);
    const station = this.getNearestWorkstation();
    const eff = this.getEffectiveStats();
    const nearTown = this.towns.find((t) => Math.hypot(t.tx - tx, t.ty - ty) <= 8);

    let townHint: string | null = null;
    if (!nearTown && this.towns.length > 0) {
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
      biomeLabel: nearTown ? nearTown.name : getBiomeLabel(this.getBiome(tx, ty)),
      coords: { tx, ty },
      stealthing: this.player.stealthing,
      blocking: this.player.blocking,
      activeHotbarIndex: this.activeHotbarIndex,
      enemyCount: this.enemies.length,
      colonistCount: this.colonists.length,
      structuresCount: this.tileOverrides.size,
      killsTotal: this.worldSave.killsTotal,
      nearestNpcName: nearest ? nearest.name : null,
      nearestStationLabel: station ? station.label : null,
      detectedClass: this.character.specializedClass || detectFightingStyle(this.character.combatStyle),
      skillPoints: this.character.stats.skillPoints,
      activeMount: this.character.activeMount,
      townHint,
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

    const nearest = this.getNearestNpc(68);
    const nearestMount = this.getNearestMount(72, false);
    const station = this.getNearestWorkstation();
    const eff = this.getEffectiveStats();
    const state: RenderState = {
      time: this.simTime,
      timeOfDay: this.worldSave.timeOfDay,
      weather: this.worldSave.weather,
      getTile: (tx, ty) => this.getTile(tx, ty),
      crops: this.crops,
      nodes: this.nodes,
      drops: this.drops,
      npcs: this.npcs,
      colonists: this.colonists,
      enemies: this.enemies,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      remotePlayers: this.remotePlayers,
      player: {
        x: this.player.x,
        y: this.player.y,
        facing: this.player.facing,
        aimAngle: this.player.aimAngle,
        hp: this.player.hp,
        maxHp: eff.maxHp,
        stealthing: this.player.stealthing,
        blocking: this.player.blocking,
        parryWindow: this.player.parryWindow,
        swingTimer: this.player.swingTimer,
        swingDuration: this.player.swingDuration,
        hitFlash: this.player.hitFlash,
        sprite: this.character.sprite,
        weaponSprite: weapon?.sprite ?? NAMED_SPRITES.sword,
        weaponKind: weapon?.kind,
        shieldSprite: shield?.sprite ?? NAMED_SPRITES.shield,
        activeMount: this.character.activeMount,
        walkPhase: this.player.walkPhase,
      },
      camera: this.camera,
      hoverTile: { tx: htx, ty: hty, valid: validHover, showBuildGhost, ghostTile },
      nearestNpcId: nearest ? nearest.id : null,
      mounts: this.mounts,
      nearestMountId: nearestMount ? nearestMount.id : null,
      nearestStation: station ? { label: station.label, x: station.x, y: station.y } : null,
    };

    renderGameWorld(ctx, canvas.width, canvas.height, state);
  }
}

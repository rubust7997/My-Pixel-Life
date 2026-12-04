import {
  BiomeType,
  Colonist,
  ColonistRole,
  CropPlot,
  CropType,
  FactionId,
  RaceId,
  ResourceNode,
  ResourceQuality,
  TileOverride,
  TileType,
  TownInfo,
  WeatherType,
  WorldMount,
  WorldNPC,
} from '../types/game';

export const CHUNK_SIZE = 16;
export const REGION_SIZE = 96;
export const TILE_SIZE = 32;
export const HEARTH_TX = 48;
export const HEARTH_TY = 48;
export const INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS = 5;

export function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 97);
    freq *= 2;
    amp *= 0.5;
  }
  return val;
}

const VILLAGE_NAMES = [
  'Timberham',
  'Ashford',
  'Mirewatch',
  'Craghold',
  'Briarbrook',
  'Duskvale',
  'Stonebridge',
  'Frostford',
  'Emberstead',
  'Crowhollow',
  'Highmoor',
  'Ironcrossing',
];

export interface VillageBlueprint {
  rx: number;
  ry: number;
  name: string;
  cx: number;
  cy: number;
  kind: TownInfo['kind'];
  factionId: FactionId;
  hasStable: boolean;
  hasGuildBoard: boolean;
}

function getProceduralVillageForRegion(rx: number, ry: number, seed: number): VillageBlueprint | null {
  // Starter sanctuary & towns occupy rx=0,ry=0 and border of rx=1,ry=0/1
  if (rx === 0 && ry === 0) return null;

  const h = hash2D(rx, ry, seed + 4242);
  if (h > 0.62) return null; // Frontier villages spaced widely across 96x96 regions

  const offsetX = 22 + Math.floor(hash2D(rx, ry, seed + 111) * 52);
  const offsetY = 22 + Math.floor(hash2D(rx, ry, seed + 222) * 52);
  const cx = rx * REGION_SIZE + offsetX;
  const cy = ry * REGION_SIZE + offsetY;

  // Guarantee long adventurous wilderness stretches between starter hubs & procedural towns
  if (
    Math.hypot(cx - HEARTH_TX, cy - HEARTH_TY) < 88 ||
    Math.hypot(cx - 12, cy - 20) < 76 ||
    Math.hypot(cx - 104, cy - 84) < 76
  ) {
    return null;
  }

  const nameIdx = Math.abs(Math.imul(rx, 31) + Math.imul(ry, 17) + seed) % VILLAGE_NAMES.length;
  const ew = rx === 0 ? '' : `${rx > 0 ? 'E' : 'W'}${Math.abs(rx)}`;
  const ns = ry === 0 ? '' : `${ry > 0 ? 'S' : 'N'}${Math.abs(ry)}`;
  const name = `${VILLAGE_NAMES[nameIdx]} (${ns}${ew})`;

  const kindRoll = hash2D(rx, ry, seed + 333);
  const kind: TownInfo['kind'] =
    kindRoll < 0.35 ? 'guild_citadel' : kindRoll < 0.7 ? 'outpost' : 'marsh_haven';
  const factionRoll = hash2D(rx, ry, seed + 444);
  const factionId: FactionId =
    factionRoll < 0.38 ? 'hearthwardens' : factionRoll < 0.74 ? 'guild' : 'ashen_order';

  return {
    rx,
    ry,
    name,
    cx,
    cy,
    kind,
    factionId,
    hasStable: hash2D(rx, ry, seed + 555) < 0.45,
    hasGuildBoard: kind === 'guild_citadel' || hash2D(rx, ry, seed + 666) < 0.4,
  };
}

export function computeBiomeAndBaseTile(
  tx: number,
  ty: number,
  seed: number
): { biome: BiomeType; tile: TileType } {
  const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
  const elev = fbm(tx * 0.055, ty * 0.055, seed);
  const moist = fbm(tx * 0.05 + 20, ty * 0.05 - 15, seed + 503);
  const blight = fbm(tx * 0.065 - 11, ty * 0.065 + 31, seed + 991);

  let biome: BiomeType = 'ashen_meadow';
  if (distCenter > 10) {
    if (distCenter > 26 && blight > 0.56) {
      biome = 'blighted_ruins';
    } else if (elev > 0.62) {
      biome = 'shattered_crags';
    } else if (moist > 0.6) {
      biome = 'mire_marsh';
    } else if (moist > 0.45 && elev > 0.43) {
      biome = 'gloomwood';
    }
  }

  // Starter pond near Hearth
  const distPond = Math.hypot(tx - (HEARTH_TX + 7), ty - (HEARTH_TY + 6));
  if (distPond < 3.4) {
    return { biome: 'mire_marsh', tile: distPond < 2.2 ? 'water' : 'marsh' };
  }

  // Winding procedural rivers across the infinite frontier
  const riverSample = fbm(tx * 0.02 + 13, ty * 0.02 - 7, seed + 777);
  const isRiver = distCenter > 15 && Math.abs(riverSample - 0.5) < 0.025;
  if (isRiver) {
    return { biome, tile: 'water' };
  }

  if (biome === 'ashen_meadow') return { biome, tile: 'grass' };
  if (biome === 'gloomwood') return { biome, tile: 'forest_floor' };
  if (biome === 'shattered_crags') return { biome, tile: 'stone_ground' };
  if (biome === 'mire_marsh') {
    return { biome, tile: moist > 0.74 && distCenter > 14 ? 'water' : 'marsh' };
  }
  return { biome, tile: 'ruin_floor' };
}

export class InfiniteWorldStore {
  public seed: number;
  public overrides = new Map<string, TileOverride>();
  public harvestedNodeIds = new Set<string>();
  public depletedNodes = new Map<string, number>();
  public currentWorldDay = 1;
  public recruitedIds = new Set<string>();

  public chunkBiomes = new Map<string, BiomeType[]>();
  public chunkBaseTiles = new Map<string, TileType[]>();
  public chunkTiles = new Map<string, TileType[]>();
  public generatedChunks = new Set<string>();
  public generatedRegions = new Set<string>();

  public tileHp = new Map<string, { hp: number; maxHp: number }>();
  public nodes: ResourceNode[] = [];
  public nodeMap = new Map<string, ResourceNode>();
  public npcs: WorldNPC[] = [];
  public towns: TownInfo[] = [];
  public mounts: WorldMount[] = [];
  public villageCrops = new Map<string, CropPlot>();
  public buildingKinds = new Map<string, 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'sawmill' | 'tannery' | 'storehouse' | 'apothecary' | 'butchery' | 'fishery' | 'tavern' | 'brewery'>();
  public signLabels = new Map<string, { title: string; profession: string }>();
  private stampedTownCenters = new Set<string>();
  private stampedQuarryCenters = new Set<string>();
  private stampedKeepCenters = new Set<string>();
  public quarryZones: Array<{
    tx: number;
    ty: number;
    title: string;
    isDeepMine: boolean;
    entranceTx: number;
    entranceTy: number;
  }> = [];
  public necroKeeps: Array<{ tx: number; ty: number; name: string }> = [];

  constructor(
    seed: number,
    overrides: TileOverride[] = [],
    harvestedNodeIds: string[] = [],
    recruitedIds: Set<string> = new Set(),
    depletedNodes: Record<string, number> = {},
    initialWorldDay = 1
  ) {
    this.seed = seed;
    this.currentWorldDay = initialWorldDay;
    this.recruitedIds = new Set(recruitedIds);
    for (const id of harvestedNodeIds) {
      this.harvestedNodeIds.add(id);
    }
    for (const [id, untilDay] of Object.entries(depletedNodes || {})) {
      if (typeof untilDay === 'number' && untilDay > initialWorldDay) {
        this.depletedNodes.set(id, untilDay);
      }
    }
    for (const ov of overrides) {
      this.overrides.set(`${ov.tx},${ov.ty}`, ov);
    }

    // Seed starter towns, Hearth, starter NPCs, and starter stables
    this.initStarterSanctuary();
    // Preload an 11x11 area around Hearth before gameplay starts.
    this.ensureChunksAround(HEARTH_TX, HEARTH_TY, INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS);
    // Apply persisted tile overrides on top of generated chunks
    for (const ov of overrides) {
      this.ensureChunkForTile(ov.tx, ov.ty);
      this.writeTileRaw(ov.tx, ov.ty, ov.tile, ov.hp, ov.maxHp);
    }
    // Validate every NPC position against stamped buildings, trenches, and walls
    for (const npc of this.npcs) {
      this.ensureNpcWalkable(npc);
    }
  }

  private pickNpcRace(
    seedKey: string,
    occupation?: WorldNPC['occupation'],
    factionId?: FactionId
  ): RaceId {
    let h = this.seed ^ 0x9e3779b9;
    for (let i = 0; i < seedKey.length; i++) {
      h = Math.imul(h ^ seedKey.charCodeAt(i), 0x85ebca6b);
    }
    const r = ((h ^ (h >>> 15)) >>> 0) / 4294967296;
    if (factionId === 'ashen_order') {
      if (r < 0.44) return 'ashborn';
      if (r < 0.68) return 'human';
      if (r < 0.86) return 'elf';
      return 'dwarf';
    }
    if (occupation === 'blacksmith' || occupation === 'miner') {
      if (r < 0.46) return 'dwarf';
      if (r < 0.78) return 'human';
      if (r < 0.90) return 'ashborn';
      return 'elf';
    }
    if (occupation === 'lumberjack' || occupation === 'farmer' || occupation === 'guard') {
      if (r < 0.36) return 'elf';
      if (r < 0.68) return 'human';
      if (r < 0.86) return 'dwarf';
      return 'ashborn';
    }
    if (occupation === 'tanner' || occupation === 'scholar') {
      if (r < 0.34) return 'ashborn';
      if (r < 0.66) return 'human';
      if (r < 0.86) return 'elf';
      return 'dwarf';
    }
    if (r < 0.36) return 'human';
    if (r < 0.60) return 'elf';
    if (r < 0.82) return 'dwarf';
    return 'ashborn';
  }

  private initStarterSanctuary() {
    const oakhavenTx = 12;
    const oakhavenTy = 20;
    const grimfordTx = 104;
    const grimfordTy = 84;

    this.towns.push(
      { name: 'Oakhaven Guildhall', tx: oakhavenTx, ty: oakhavenTy, kind: 'guild_citadel' },
      { name: 'Grimford Crossing', tx: grimfordTx, ty: grimfordTy, kind: 'outpost' }
    );

    this.npcs.push(
      {
        id: 'npc_aurelion',
        name: 'Aurelion, Ember Patron',
        roleTitle: 'Isekai God of the Hearth',
        x: HEARTH_TX * TILE_SIZE + 16,
        y: HEARTH_TY * TILE_SIZE - 8,
        spriteKey: 'acolyte',
        persona:
          'The dying deity who pulled the player from their modern world into this crumbling medieval realm.',
        canTrade: false,
        canRecruit: false,
        recruited: false,
        faction: 'patron',
        factionId: 'hearthwardens',
        occupation: 'elder',
        race: 'human',
      },
      {
        id: 'npc_bram',
        name: 'Bram Ironpack',
        roleTitle: 'Wandering Quartermaster',
        x: (HEARTH_TX - 3) * TILE_SIZE + 16,
        y: (HEARTH_TY + 2) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'A pragmatic caravan survivor trading ore, seeds, arrows, and salves for coin.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'merchant',
        race: 'dwarf',
      },
      {
        id: 'npc_thorne',
        name: 'Guildmaster Thorne',
        roleTitle: 'Oakhaven Elder & Commander',
        x: oakhavenTx * TILE_SIZE + 16,
        y: oakhavenTy * TILE_SIZE + 16,
        spriteKey: 'guildmaster',
        persona: 'Elder and veteran commander of Oakhaven Guildhall issuing bounties, faction ranks, and village justice.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'guild',
        factionId: 'guild',
        occupation: 'elder',
        race: 'human',
        townName: 'Oakhaven Guildhall',
        isElder: true,
        homeTx: oakhavenTx,
        homeTy: oakhavenTy - 3,
        homeDoorTx: oakhavenTx,
        homeDoorTy: oakhavenTy - 4,
        workTx: oakhavenTx,
        workTy: oakhavenTy - 3,
        workDoorTx: oakhavenTx,
        workDoorTy: oakhavenTy - 4,
      },
      {
        id: 'npc_oak_smith',
        name: 'Master Smith Halvar',
        roleTitle: 'Oakhaven Blacksmith',
        x: (oakhavenTx - 8) * TILE_SIZE + 16,
        y: (oakhavenTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Sweating over the Oakhaven Smithy forge, smelting iron and tempering blades.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'blacksmith',
        race: 'dwarf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 8,
        workTy: oakhavenTy - 1,
        workDoorTx: oakhavenTx - 8,
        workDoorTy: oakhavenTy - 2,
        homeTx: oakhavenTx - 11,
        homeTy: oakhavenTy + 1,
        homeDoorTx: oakhavenTx - 11,
        homeDoorTy: oakhavenTy + 2,
        homeBuildingId: 'oak_cottage_west',
      },
      {
        id: 'npc_oak_miller',
        name: 'Aldous Millhand',
        roleTitle: 'Oakhaven Miller',
        x: (oakhavenTx + 7) * TILE_SIZE + 16,
        y: (oakhavenTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Grain miller grinding fresh village wheat at Oakhaven Mill House.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: 'guild',
        occupation: 'miller',
        race: 'human',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 7,
        workTy: oakhavenTy - 1,
        workDoorTx: oakhavenTx + 7,
        workDoorTy: oakhavenTy - 2,
        homeTx: oakhavenTx - 5,
        homeTy: oakhavenTy + 2,
        homeDoorTx: oakhavenTx - 5,
        homeDoorTy: oakhavenTy + 3,
        homeBuildingId: 'oak_cottage_sw',
      },
      {
        id: 'npc_oak_farmer',
        name: 'Farmer Corin',
        roleTitle: 'Oakhaven Field Tender',
        x: (oakhavenTx + 6) * TILE_SIZE + 16,
        y: (oakhavenTy + 6) * TILE_SIZE + 16,
        spriteKey: 'farmer',
        persona: 'Tends Oakhaven irrigated wheat, winter cabbage, garlic, and sunroot fields from dawn till dusk.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'farmer',
        race: 'elf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 6,
        workTy: oakhavenTy + 6,
        homeTx: oakhavenTx,
        homeTy: oakhavenTy + 7,
        homeDoorTx: oakhavenTx,
        homeDoorTy: oakhavenTy + 8,
        homeBuildingId: 'oak_cottage_south',
      },
      {
        id: 'npc_oak_carpenter',
        name: 'Sawyer Fenn',
        roleTitle: 'Oakhaven Master Carpenter',
        x: (oakhavenTx + 15) * TILE_SIZE + 16,
        y: (oakhavenTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Mills raw logs into planks, beams, and timber fortifications at Oakhaven Sawmill and mends breached ramparts.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'carpenter',
        race: 'elf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 15,
        workTy: oakhavenTy + 2,
        workDoorTx: oakhavenTx + 15,
        workDoorTy: oakhavenTy + 3,
        homeTx: oakhavenTx + 15,
        homeTy: oakhavenTy + 1,
      },
      {
        id: 'npc_oak_tanner',
        name: 'Tanner Vaelen',
        roleTitle: 'Oakhaven Tanner & Weaver',
        x: (oakhavenTx - 17) * TILE_SIZE + 16,
        y: (oakhavenTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Cures animal hides with pine resin and weaves flax and fleece into sturdy cloth at Oakhaven Tannery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'tanner',
        race: 'ashborn',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 17,
        workTy: oakhavenTy + 2,
        workDoorTx: oakhavenTx - 17,
        workDoorTy: oakhavenTy + 3,
        homeTx: oakhavenTx - 17,
        homeTy: oakhavenTy + 1,
      },
      {
        id: 'npc_oak_merchant',
        name: 'Quartermaster Bera',
        roleTitle: 'Oakhaven Storehouse Merchant',
        x: (oakhavenTx + 4) * TILE_SIZE + 16,
        y: (oakhavenTy + 14) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Distributes finished rations, bricks, cured leather, and supplies between Oakhaven Storehouse and the plaza.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'merchant',
        race: 'dwarf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 4,
        workTy: oakhavenTy + 14,
        workDoorTx: oakhavenTx + 4,
        workDoorTy: oakhavenTy + 15,
        homeTx: oakhavenTx - 2,
        homeTy: oakhavenTy - 1,
      },
      {
        id: 'npc_oak_doctor',
        name: 'Chirurgeon Aldric',
        roleTitle: 'Oakhaven Chirurgeon & Apothecary',
        x: (oakhavenTx - 5) * TILE_SIZE + 16,
        y: (oakhavenTy + 14) * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: 'Tends the Oakhaven Infirmary inside the south gate, compounding poppy poultices and mending travelers for silver.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'doctor',
        race: 'human',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 5,
        workTy: oakhavenTy + 14,
        workDoorTx: oakhavenTx - 5,
        workDoorTy: oakhavenTy + 15,
        homeTx: oakhavenTx - 2,
        homeTy: oakhavenTy + 1,
      },
      {
        id: 'npc_oak_butcher',
        name: 'Butcher Torvin',
        roleTitle: 'Oakhaven Master Butcher',
        x: (oakhavenTx - 11) * TILE_SIZE + 16,
        y: (oakhavenTy + 14) * TILE_SIZE + 16,
        spriteKey: 'butcher',
        persona: 'Dresses hunted stags, boars, and livestock into fresh cuts, smoked boar ham, tallow, and cured hides inside Oakhaven Butchery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'butcher',
        race: 'dwarf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 11,
        workTy: oakhavenTy + 14,
        workDoorTx: oakhavenTx - 11,
        workDoorTy: oakhavenTy + 15,
        homeTx: oakhavenTx - 11,
        homeTy: oakhavenTy + 14,
      },
      {
        id: 'npc_oak_hunter',
        name: 'Ranger Corwin',
        roleTitle: 'Oakhaven Guild Hunter',
        x: (oakhavenTx + 9) * TILE_SIZE + 16,
        y: (oakhavenTy + 14) * TILE_SIZE + 16,
        spriteKey: 'hunter',
        persona: 'Stalks deer, wild boars, and timber wolves beyond Oakhaven walls, hauling whole carcasses back to the town Butchery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'guild',
        factionId: 'guild',
        occupation: 'hunter',
        race: 'elf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 11,
        workTy: oakhavenTy + 14,
        homeTx: oakhavenTx + 9,
        homeTy: oakhavenTy + 14,
      },
      {
        id: 'npc_kael',
        name: 'Kael the Shieldbearer',
        roleTitle: 'Disgraced Garrison Knight',
        x: (HEARTH_TX + 5) * TILE_SIZE + 16,
        y: (HEARTH_TY - 4) * TILE_SIZE + 16,
        spriteKey: 'vanguard',
        persona: 'A stoic former bastion guard seeking a strong commander.',
        canTrade: false,
        canRecruit: true,
        recruited: this.recruitedIds.has('npc_kael'),
        faction: 'refugee',
        factionId: 'hearthwardens',
        occupation: 'guard',
        race: 'human',
      },
      {
        id: 'npc_lyra',
        name: 'Lyra Briarbow',
        roleTitle: 'Mire Scout & Herbalist',
        x: (HEARTH_TX - 6) * TILE_SIZE + 16,
        y: (HEARTH_TY - 5) * TILE_SIZE + 16,
        spriteKey: 'ranger',
        persona: 'Sharp-eyed archer who survived three Blood Moons in the Gloomwood.',
        canTrade: false,
        canRecruit: true,
        recruited: this.recruitedIds.has('npc_lyra'),
        faction: 'refugee',
        factionId: 'guild',
        occupation: 'guard',
        race: 'elf',
      },
      {
        id: 'npc_vesper',
        name: 'Brother Vesper',
        roleTitle: 'Ashen Scholar',
        x: grimfordTx * TILE_SIZE + 16,
        y: grimfordTy * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: 'An arcane mystic studying necromancer curses and runestone wards in Grimford.',
        canTrade: true,
        canRecruit: true,
        recruited: this.recruitedIds.has('npc_vesper'),
        faction: 'hermit',
        factionId: 'ashen_order',
        occupation: 'scholar',
        race: 'ashborn',
        townName: 'Grimford Crossing',
        workTx: grimfordTx,
        workTy: grimfordTy - 3,
        workDoorTx: grimfordTx,
        workDoorTy: grimfordTy - 4,
        homeTx: grimfordTx,
        homeTy: grimfordTy - 3,
        homeDoorTx: grimfordTx,
        homeDoorTy: grimfordTy - 4,
      },
      {
        id: 'npc_bran_stable',
        name: 'Stablemaster Bran',
        roleTitle: 'Oakhaven Mount Vendor',
        x: (oakhavenTx + 5) * TILE_SIZE + 16,
        y: (oakhavenTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Hardened horse breeder selling Ashwood Steeds, Armored Warhorses, and Shadow Worgs at Oakhaven Stables.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: 'guild',
        occupation: 'stablemaster',
        race: 'human',
        townName: 'Oakhaven Guildhall',
        homeTx: oakhavenTx + 5,
        homeTy: oakhavenTy + 2,
      },
      {
        id: 'npc_mara_stable',
        name: 'Ostler Mara',
        roleTitle: 'Grimford Mount Vendor',
        x: (grimfordTx + 5) * TILE_SIZE + 16,
        y: (grimfordTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Frontier ostler tending war-mounts and swift steeds outside Grimford Crossing.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: 'hearthwardens',
        occupation: 'stablemaster',
        race: 'elf',
        townName: 'Grimford Crossing',
        homeTx: grimfordTx + 5,
        homeTy: grimfordTy + 2,
      },
      {
        id: 'npc_grimford_elder',
        name: 'Elder Rowan',
        roleTitle: 'Grimford Crossing Elder',
        x: grimfordTx * TILE_SIZE + 16,
        y: (grimfordTy - 1) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Resolute elder of Grimford Crossing overseeing housing, town safety, and frontier justice.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'elder',
        race: 'dwarf',
        townName: 'Grimford Crossing',
        isElder: true,
        homeTx: grimfordTx,
        homeTy: grimfordTy - 3,
        homeDoorTx: grimfordTx,
        homeDoorTy: grimfordTy - 4,
        workTx: grimfordTx,
        workTy: grimfordTy - 3,
        workDoorTx: grimfordTx,
        workDoorTy: grimfordTy - 4,
      },
      {
        id: 'npc_grim_smith',
        name: 'Smith Orin',
        roleTitle: 'Grimford Blacksmith',
        x: (grimfordTx - 8) * TILE_SIZE + 16,
        y: (grimfordTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Forges iron spades, nails, and halberds in the Grimford Smithy.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'blacksmith',
        race: 'dwarf',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 8,
        workTy: grimfordTy - 1,
        workDoorTx: grimfordTx - 8,
        workDoorTy: grimfordTy - 2,
        homeTx: grimfordTx - 11,
        homeTy: grimfordTy + 1,
        homeDoorTx: grimfordTx - 11,
        homeDoorTy: grimfordTy + 2,
        homeBuildingId: 'grim_cottage_west',
      },
      {
        id: 'npc_grim_farmer',
        name: 'Farmer Maren',
        roleTitle: 'Grimford Field Tender',
        x: (grimfordTx + 6) * TILE_SIZE + 16,
        y: (grimfordTy + 6) * TILE_SIZE + 16,
        spriteKey: 'farmer',
        persona: 'Cultivates Grimford irrigated wheat, cabbage, garlic, and nightshade rows beside the Mill House.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'farmer',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx + 6,
        workTy: grimfordTy + 6,
        homeTx: grimfordTx,
        homeTy: grimfordTy + 7,
        homeDoorTx: grimfordTx,
        homeDoorTy: grimfordTy + 8,
        homeBuildingId: 'grim_cottage_south',
      },
      {
        id: 'npc_grim_carpenter',
        name: 'Joiner Bryn',
        roleTitle: 'Grimford Sawmill Carpenter',
        x: (grimfordTx + 15) * TILE_SIZE + 16,
        y: (grimfordTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Saws lumber and reinforces timber walls and bridges for Grimford Crossing.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'carpenter',
        race: 'elf',
        townName: 'Grimford Crossing',
        workTx: grimfordTx + 15,
        workTy: grimfordTy + 2,
        workDoorTx: grimfordTx + 15,
        workDoorTy: grimfordTy + 3,
        homeTx: grimfordTx + 15,
        homeTy: grimfordTy + 1,
      },
      {
        id: 'npc_grim_tanner',
        name: 'Tanner Hilda',
        roleTitle: 'Grimford Tanner & Clothier',
        x: (grimfordTx - 17) * TILE_SIZE + 16,
        y: (grimfordTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Cures hides into saddle leather and weaves wool cloth at Grimford Tannery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'tanner',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 17,
        workTy: grimfordTy + 2,
        workDoorTx: grimfordTx - 17,
        workDoorTy: grimfordTy + 3,
        homeTx: grimfordTx - 17,
        homeTy: grimfordTy + 1,
      },
      {
        id: 'npc_grim_merchant',
        name: 'Factor Kaelen',
        roleTitle: 'Grimford Storehouse Quartermaster',
        x: (grimfordTx + 4) * TILE_SIZE + 16,
        y: (grimfordTy + 14) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Manages Grimford Crossing storehouse distribution, rations, and caravan trade.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'merchant',
        race: 'ashborn',
        townName: 'Grimford Crossing',
        workTx: grimfordTx + 4,
        workTy: grimfordTy + 14,
        workDoorTx: grimfordTx + 4,
        workDoorTy: grimfordTy + 15,
        homeTx: grimfordTx - 2,
        homeTy: grimfordTy - 1,
      },
      {
        id: 'npc_grim_doctor',
        name: 'Apothecary Lysandra',
        roleTitle: 'Grimford Chirurgeon & Apothecary',
        x: (grimfordTx - 5) * TILE_SIZE + 16,
        y: (grimfordTy + 14) * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: 'Distills crimson poppy poultices and marsh-root remedies inside Grimford Infirmary, treating wounded travelers.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'doctor',
        race: 'elf',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 5,
        workTy: grimfordTy + 14,
        workDoorTx: grimfordTx - 5,
        workDoorTy: grimfordTy + 15,
        homeTx: grimfordTx - 2,
        homeTy: grimfordTy + 1,
      },
      {
        id: 'npc_grim_butcher',
        name: 'Butcher Garin',
        roleTitle: 'Grimford Village Butcher',
        x: (grimfordTx - 11) * TILE_SIZE + 16,
        y: (grimfordTy + 14) * TILE_SIZE + 16,
        spriteKey: 'butcher',
        persona: 'Carves wild game and village hog carcasses into fresh pork cuts, venison, boar steaks, and cured rations at Grimford Butchery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'butcher',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 11,
        workTy: grimfordTy + 14,
        workDoorTx: grimfordTx - 11,
        workDoorTy: grimfordTy + 15,
        homeTx: grimfordTx - 11,
        homeTy: grimfordTy + 14,
      },
      {
        id: 'npc_grim_hunter',
        name: 'Tracker Sylvi',
        roleTitle: 'Grimford Frontier Hunter',
        x: (grimfordTx + 9) * TILE_SIZE + 16,
        y: (grimfordTy + 14) * TILE_SIZE + 16,
        spriteKey: 'hunter',
        persona: 'Hunts frontier stags, hares, and crag wolves beyond Grimford walls to supply the town larder.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'hunter',
        race: 'elf',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 11,
        workTy: grimfordTy + 14,
        homeTx: grimfordTx + 9,
        homeTy: grimfordTy + 14,
      },
      {
        id: 'npc_oak_vill_2',
        name: 'Sera Weaver',
        roleTitle: 'Oakhaven Villager',
        x: (oakhavenTx - 2) * TILE_SIZE + 16,
        y: (oakhavenTy + 2) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Clothier of Oakhaven seeking a tidy cottage to rent or buy.',
        canTrade: false,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: 'hearthwardens',
        occupation: 'villager',
        race: 'elf',
        townName: 'Oakhaven Guildhall',
        homeTx: oakhavenTx - 2,
        homeTy: oakhavenTy + 2,
      },
      {
        id: 'npc_grim_vill_1',
        name: 'Tomas Wainwright',
        roleTitle: 'Grimford Villager',
        x: (grimfordTx - 2) * TILE_SIZE + 16,
        y: (grimfordTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Wheelwright of Grimford Crossing looking for a sturdy home.',
        canTrade: false,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: 'hearthwardens',
        occupation: 'villager',
        race: 'human',
        townName: 'Grimford Crossing',
        homeTx: grimfordTx - 2,
        homeTy: grimfordTy + 2,
      },
      {
        id: 'npc_hearth_lumberjack',
        name: 'Garret Timberwright',
        roleTitle: 'Hearthwood Master Logger',
        x: 41 * TILE_SIZE + 16,
        y: 60 * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Fells towering pines and ironwoods at Hearthwood Lumber Camp to supply timber and pine resin.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'lumberjack',
        race: 'elf',
        workTx: 41,
        workTy: 60,
        homeTx: 41,
        homeTy: 60,
      },
      {
        id: 'npc_hearth_quarry',
        name: 'Quarrymaster Durnan',
        roleTitle: 'Ashcrag Quarry Foreman',
        x: 66 * TILE_SIZE + 16,
        y: 33 * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Oversees Ashcrag Quarry northeast of the Hearth, trading cut granite, coal seams, and iron ore.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'miner',
        race: 'dwarf',
        workTx: 66,
        workTy: 33,
        homeTx: 66,
        homeTy: 33,
      },
      {
        id: 'npc_oak_tavernkeeper',
        name: 'Barkeep Rowan',
        roleTitle: 'Oakhaven Tavernkeeper',
        x: (oakhavenTx + 5) * TILE_SIZE + 16,
        y: (oakhavenTy - 11) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Keeps the hearth roaring at The Ember & Flagon Tavern, pouring foaming ale, golden mead, and teaching hearth recipes.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'tavernkeeper',
        race: 'human',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 5,
        workTy: oakhavenTy - 11,
        workDoorTx: oakhavenTx + 5,
        workDoorTy: oakhavenTy - 12,
        homeTx: oakhavenTx + 5,
        homeTy: oakhavenTy - 11,
        homeDoorTx: oakhavenTx + 5,
        homeDoorTy: oakhavenTy - 12,
      },
      {
        id: 'npc_oak_brewer',
        name: 'Cooper Ansel',
        roleTitle: 'Oakhaven Master Brewer',
        x: (oakhavenTx - 6) * TILE_SIZE + 16,
        y: (oakhavenTy - 11) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Malts barley, tends copper vats, and ages cider and mead at Copper Kettle Brewery.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'brewer',
        race: 'dwarf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx - 6,
        workTy: oakhavenTy - 11,
        workDoorTx: oakhavenTx - 6,
        workDoorTy: oakhavenTy - 12,
        homeTx: oakhavenTx - 6,
        homeTy: oakhavenTy - 11,
        homeDoorTx: oakhavenTx - 6,
        homeDoorTy: oakhavenTy - 12,
      },
      {
        id: 'npc_oak_beekeeper',
        name: 'Apiarist Brigid',
        roleTitle: 'Oakhaven Beekeeper',
        x: (oakhavenTx + 15) * TILE_SIZE + 16,
        y: (oakhavenTy + 8) * TILE_SIZE + 16,
        spriteKey: 'farmer',
        persona: 'Tends woven straw skeps in the Meadow Apiary, pressing golden honey jars and dipping beeswax candles.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'beekeeper',
        race: 'elf',
        townName: 'Oakhaven Guildhall',
        workTx: oakhavenTx + 15,
        workTy: oakhavenTy + 8,
        homeTx: oakhavenTx + 15,
        homeTy: oakhavenTy + 8,
      },
      {
        id: 'npc_grim_tavernkeeper',
        name: 'Hostess Maeve',
        roleTitle: 'Grimford Tavernkeeper',
        x: (grimfordTx + 5) * TILE_SIZE + 16,
        y: (grimfordTy - 11) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: 'Serves spiced mutton stew, flagons of ale, and warm beds to frontier patrols at Grimford Crossing.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'tavernkeeper',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx + 5,
        workTy: grimfordTy - 11,
        workDoorTx: grimfordTx + 5,
        workDoorTy: grimfordTy - 12,
        homeTx: grimfordTx + 5,
        homeTy: grimfordTy - 11,
        homeDoorTx: grimfordTx + 5,
        homeDoorTy: grimfordTy - 12,
      },
      {
        id: 'npc_grim_brewer',
        name: 'Maltster Edric',
        roleTitle: 'Grimford Master Brewer',
        x: (grimfordTx - 6) * TILE_SIZE + 16,
        y: (grimfordTy - 11) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Brews stout frontier ale and berry cider from Grimford harvests.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'brewer',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx - 6,
        workTy: grimfordTy - 11,
        workDoorTx: grimfordTx - 6,
        workDoorTy: grimfordTy - 12,
        homeTx: grimfordTx - 6,
        homeTy: grimfordTy - 11,
        homeDoorTx: grimfordTx - 6,
        homeDoorTy: grimfordTy - 12,
      },
      {
        id: 'npc_grim_beekeeper',
        name: 'Apiarist Tamsin',
        roleTitle: 'Grimford Beekeeper',
        x: (grimfordTx + 15) * TILE_SIZE + 16,
        y: (grimfordTy + 8) * TILE_SIZE + 16,
        spriteKey: 'farmer',
        persona: 'Keeps hardy frontier hives south of Grimford Sawmill, supplying honey for mead and beeswax candles.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'beekeeper',
        race: 'human',
        townName: 'Grimford Crossing',
        workTx: grimfordTx + 15,
        workTy: grimfordTy + 8,
        homeTx: grimfordTx + 15,
        homeTy: grimfordTy + 8,
      }
    );

    // Ensure starter region 0,0 is marked initialized
    this.generatedRegions.add('0,0');
  }

  private getChunkKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  private getTileChunkCoords(tx: number, ty: number) {
    const cx = Math.floor(tx / CHUNK_SIZE);
    const cy = Math.floor(ty / CHUNK_SIZE);
    const lx = ((tx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = ((ty % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return { cx, cy, idx: ly * CHUNK_SIZE + lx };
  }

  private ensureChunkForTile(tx: number, ty: number) {
    const cx = Math.floor(tx / CHUNK_SIZE);
    const cy = Math.floor(ty / CHUNK_SIZE);
    if (!this.generatedChunks.has(this.getChunkKey(cx, cy))) {
      this.generateChunk(cx, cy);
    }
  }

  private writeTileRaw(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const key = this.getChunkKey(cx, cy);
    const arr = this.chunkTiles.get(key);
    if (arr) {
      arr[idx] = tile;
    }
    if (hp !== undefined && maxHp !== undefined) {
      this.tileHp.set(`${tx},${ty}`, { hp, maxHp });
    } else {
      this.tileHp.delete(`${tx},${ty}`);
    }
  }

  private writeBaseAndTileRaw(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const key = this.getChunkKey(cx, cy);
    const baseArr = this.chunkBaseTiles.get(key);
    const tileArr = this.chunkTiles.get(key);
    if (baseArr) baseArr[idx] = tile;
    if (tileArr) tileArr[idx] = tile;
    if (hp !== undefined && maxHp !== undefined) {
      this.tileHp.set(`${tx},${ty}`, { hp, maxHp });
    }
  }

  public findNearestWalkableTile(
    tx: number,
    ty: number,
    maxRadius = 4,
    avoidWaterAndTrench = true
  ): { tx: number; ty: number } {
    const isOk = (cx: number, cy: number) => {
      const t = this.getTile(cx, cy);
      if (isTileSolid(t)) return false;
      if (avoidWaterAndTrench && (t === 'trench' || t === 'irrigated_trench' || t === 'water')) return false;
      return true;
    };
    if (isOk(tx, ty)) return { tx, ty };
    for (let r = 1; r <= maxRadius; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          if (isOk(tx + dx, ty + dy)) return { tx: tx + dx, ty: ty + dy };
        }
      }
    }
    return { tx, ty };
  }

  public ensureNpcWalkable(npc: WorldNPC) {
    if (!npc.insideZoneId) {
      const curTx = Math.floor(npc.x / TILE_SIZE);
      const curTy = Math.floor(npc.y / TILE_SIZE);
      const curTile = this.getTile(curTx, curTy);
      if (isTileSolid(curTile) || curTile === 'irrigated_trench' || curTile === 'trench') {
        const safe = this.findNearestWalkableTile(curTx, curTy, 5, true);
        npc.x = safe.tx * TILE_SIZE + 16;
        npc.y = safe.ty * TILE_SIZE + 16;
      }
    }
    if (npc.homeTx !== undefined && npc.homeTy !== undefined) {
      const safeHome = this.findNearestWalkableTile(npc.homeTx, npc.homeTy, 4, true);
      npc.homeTx = safeHome.tx;
      npc.homeTy = safeHome.ty;
    }
    if (npc.workTx !== undefined && npc.workTy !== undefined) {
      const safeWork = this.findNearestWalkableTile(npc.workTx, npc.workTy, 4, true);
      npc.workTx = safeWork.tx;
      npc.workTy = safeWork.ty;
    }
  }

  private removeNodesInRadius(cx: number, cy: number, radius: number) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (Math.hypot(n.tx - cx, n.ty - cy) <= radius) {
        this.nodeMap.delete(`${n.tx},${n.ty}`);
        this.nodes.splice(i, 1);
      }
    }
  }

  private safeWriteTownTile(
    tx: number,
    ty: number,
    tile: TileType,
    isBaseFloor = false,
    hp?: number,
    maxHp?: number
  ) {
    if (Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY) <= 3.5) return;
    this.ensureChunkExistsBare(Math.floor(tx / CHUNK_SIZE), Math.floor(ty / CHUNK_SIZE));
    if (isBaseFloor) {
      this.writeBaseAndTileRaw(tx, ty, tile, hp, maxHp);
    } else {
      this.writeTileRaw(tx, ty, tile, hp, maxHp);
    }
  }

  private stampBuilding(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    wallTile: TileType,
    floorTile: TileType,
    doorTx: number,
    doorTy: number,
    kind: 'hall' | 'smithy' | 'millhouse' | 'cottage' | 'sawmill' | 'tannery' | 'storehouse' | 'apothecary' | 'butchery' | 'fishery' | 'tavern' | 'brewery',
    exteriorProps: Array<{ tx: number; ty: number; tile: TileType; hp?: number }> = []
  ) {
    const wallHp = wallTile === 'stone_wall' || wallTile === 'brick_wall' ? 240 : 110;
    const roofTile: TileType = wallTile === 'stone_wall' || wallTile === 'brick_wall' ? 'stone_roof' : 'wood_roof';
    this.buildingKinds.set(`${doorTx},${doorTy}`, kind);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const isFrontWall = ty === doorTy && (doorTy === y1 || doorTy === y0);
        const isPerimeter = tx === x0 || tx === x1 || ty === y0 || ty === y1;
        if (tx === doorTx && ty === doorTy) {
          this.safeWriteTownTile(tx, ty, floorTile, true);
          this.safeWriteTownTile(tx, ty, 'door', false, 140, 140);
        } else if (isFrontWall || (ty === y1 && isPerimeter)) {
          this.safeWriteTownTile(tx, ty, wallTile, false, wallHp, wallHp);
        } else if (isPerimeter && (tx === x0 || tx === x1) && ty === y1) {
          this.safeWriteTownTile(tx, ty, wallTile, false, wallHp, wallHp);
        } else {
          // Sealed roof footprint on overworld; real walkable room lives in interiorMaps
          this.safeWriteTownTile(tx, ty, roofTile, false, wallHp, wallHp);
        }
      }
    }
    for (const f of exteriorProps) {
      const hp = f.hp ?? 140;
      this.safeWriteTownTile(f.tx, f.ty, f.tile, false, hp, hp);
    }
  }

  private carveRoad(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    roadTile: TileType = 'cobble_path'
  ) {
    const steps = Math.max(1, Math.abs(x1 - x0) + Math.abs(y1 - y0));
    let lastTx = -999999;
    let lastTy = -999999;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const tx = Math.round(x0 + (x1 - x0) * t);
      const ty = Math.round(y0 + (y1 - y0) * t);
      if (tx === lastTx && ty === lastTy) continue;
      lastTx = tx;
      lastTy = ty;

      // Ensure 4-connected steps so roads never leave diagonal gaps
      const points: Array<[number, number]> = [[tx, ty]];
      if (i > 0) {
        const prevTx = Math.round(x0 + (x1 - x0) * ((i - 1) / steps));
        const prevTy = Math.round(y0 + (y1 - y0) * ((i - 1) / steps));
        if (prevTx !== tx && prevTy !== ty) {
          points.push([tx, prevTy]);
        }
      }

      for (const [rx, ry] of points) {
        if (Math.hypot(rx - HEARTH_TX, ry - HEARTH_TY) <= 3.2) continue;
        this.ensureChunkExistsBare(Math.floor(rx / CHUNK_SIZE), Math.floor(ry / CHUNK_SIZE));
        const cur = this.getTileRawUnsafe(rx, ry);
        // Remove blocking node on road if present
        const node = this.nodeMap.get(`${rx},${ry}`);
        if (node) {
          this.nodeMap.delete(`${rx},${ry}`);
          const idx = this.nodes.indexOf(node);
          if (idx >= 0) this.nodes.splice(idx, 1);
        }
        if (cur === 'water' || cur === 'marsh') {
          this.writeTileRaw(rx, ry, 'wood_bridge', 140, 140);
        } else if (
          cur === 'grass' ||
          cur === 'forest_floor' ||
          cur === 'stone_ground' ||
          cur === 'ruin_floor' ||
          cur === 'dirt_path'
        ) {
          this.writeTileRaw(rx, ry, roadTile, 200, 200);
        }
      }
    }
  }

  private stampLumberCamp(lx: number, ly: number, campTitle = 'Lumber Camp'): boolean {
    if (Math.hypot(lx - HEARTH_TX, ly - HEARTH_TY) <= 6) return false;
    this.ensureChunkExistsBare(Math.floor((lx - 2) / CHUNK_SIZE), Math.floor((ly - 2) / CHUNK_SIZE));
    this.ensureChunkExistsBare(Math.floor((lx + 2) / CHUNK_SIZE), Math.floor((ly + 2) / CHUNK_SIZE));
    const centerTile = this.getTileRawUnsafe(lx, ly);
    if (centerTile === 'water' || centerTile.includes('wall') || centerTile.includes('roof')) return false;

    this.removeNodesInRadius(lx, ly, 3.2);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        this.safeWriteTownTile(lx + dx, ly + dy, 'dirt_path', true);
      }
    }
    this.safeWriteTownTile(lx, ly, 'wood_floor', true);
    this.safeWriteTownTile(lx, ly - 1, 'wood_floor', true);
    this.safeWriteTownTile(lx + 1, ly - 1, 'wood_floor', true);
    this.safeWriteTownTile(lx + 1, ly - 1, 'wood_table', false, 80, 80);
    this.safeWriteTownTile(lx + 1, ly, 'campfire', false, 70, 70);
    this.safeWriteTownTile(lx - 1, ly - 1, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(lx - 1, ly, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${lx - 1},${ly}`, { title: campTitle, profession: 'Lumber Camp' });
    return true;
  }

  public getQuarryAtEntrance(tx: number, ty: number) {
    return this.quarryZones.find(
      (q) => Math.abs(q.entranceTx - tx) <= 1 && Math.abs(q.entranceTy - ty) <= 1
    );
  }

  private stampAshenKeep(
    kx: number,
    ky: number,
    keepTitle = 'Ashen Keep',
    idSuffix = `${kx}_${ky}`
  ): WorldNPC[] {
    if (Math.hypot(kx - HEARTH_TX, ky - HEARTH_TY) <= 22) return [];
    const kKey = `${kx},${ky}`;
    if (this.stampedKeepCenters.has(kKey)) return [];

    this.ensureChunkExistsBare(Math.floor((kx - 5) / CHUNK_SIZE), Math.floor((ky - 5) / CHUNK_SIZE));
    this.ensureChunkExistsBare(Math.floor((kx + 5) / CHUNK_SIZE), Math.floor((ky + 5) / CHUNK_SIZE));
    const centerTile = this.getTileRawUnsafe(kx, ky);
    if (centerTile === 'water' || centerTile.includes('wall') || centerTile.includes('roof')) return [];

    this.stampedKeepCenters.add(kKey);
    this.necroKeeps.push({ tx: kx, ty: ky, name: keepTitle });
    this.removeNodesInRadius(kx, ky, 6.2);

    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const cur = this.getTileRawUnsafe(kx + dx, ky + dy);
        if (cur === 'water') continue;
        this.safeWriteTownTile(kx + dx, ky + dy, 'ruin_floor', true);
      }
    }

    // Perimeter keep walls with a 2-tile south gateway so warbands & visitors walk cleanly
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const isPerimeter = Math.abs(dx) === 4 || Math.abs(dy) === 4;
        if (!isPerimeter) continue;
        const isSouthGate = dy === 4 && (dx === 0 || dx === -1);
        if (isSouthGate) continue;
        this.safeWriteTownTile(kx + dx, ky + dy, 'stone_wall', false, 240, 240);
      }
    }

    this.safeWriteTownTile(kx, ky - 2, 'alchemy_altar', false, 150, 150);
    this.safeWriteTownTile(kx - 2, ky - 2, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(kx + 2, ky - 2, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(kx + 2, ky + 1, 'wood_table', false, 80, 80);
    this.safeWriteTownTile(kx - 2, ky + 4, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${kx - 2},${ky + 4}`, { title: keepTitle, profession: 'Ashen Coven' });
    this.safeWriteTownTile(kx + 1, ky + 5, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(kx - 2, ky + 5, 'torch_post', false, 55, 55);

    const spawned: WorldNPC[] = [];
    const emId = `npc_ashen_emissary_${idSuffix}`;
    if (!this.npcs.some((n) => n.id === emId)) {
      const emissary: WorldNPC = {
        id: emId,
        name: `Emissary Malakor`,
        roleTitle: `${keepTitle} Ashen Emissary`,
        x: kx * TILE_SIZE + 16,
        y: ky * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: `Keeper of the Ashen Coven at ${keepTitle}. Trades dark reagents, honors Ashen Order pledges, and commands Blood Moon marches.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'hermit',
        factionId: 'ashen_order',
        occupation: 'scholar',
        race: 'ashborn',
        townName: keepTitle,
        workTx: kx,
        workTy: ky,
        homeTx: kx,
        homeTy: ky,
      };
      this.ensureNpcWalkable(emissary);
      this.npcs.push(emissary);
      spawned.push(emissary);
    }

    const acoId = `npc_ashen_acolyte_${idSuffix}`;
    if (!this.npcs.some((n) => n.id === acoId)) {
      const acolyte: WorldNPC = {
        id: acoId,
        name: `Initiate ${this.generateVillagerName(kx, ky, 4).split(' ')[0]}`,
        roleTitle: 'Ashen Order Warlock',
        x: (kx - 2) * TILE_SIZE + 16,
        y: (ky + 1) * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: `Bound to ${keepTitle}; will march beside those who respect the Ashen Order.`,
        canTrade: false,
        canRecruit: true,
        recruited: this.recruitedIds.has(acoId),
        faction: 'hermit',
        factionId: 'ashen_order',
        occupation: 'scholar',
        race: this.pickNpcRace(acoId, 'scholar', 'ashen_order'),
        townName: keepTitle,
        homeTx: kx - 2,
        homeTy: ky + 1,
      };
      this.ensureNpcWalkable(acolyte);
      this.npcs.push(acolyte);
      spawned.push(acolyte);
    }

    return spawned;
  }

  private stampQuarryMine(qx: number, qy: number, quarryTitle = 'Stone Quarry', isDeepMine = false): boolean {
    if (Math.hypot(qx - HEARTH_TX, qy - HEARTH_TY) <= 8) return false;
    const qKey = `${qx},${qy}`;
    if (this.stampedQuarryCenters.has(qKey)) return false;

    this.ensureChunkExistsBare(Math.floor((qx - 3) / CHUNK_SIZE), Math.floor((qy - 3) / CHUNK_SIZE));
    this.ensureChunkExistsBare(Math.floor((qx + 3) / CHUNK_SIZE), Math.floor((qy + 3) / CHUNK_SIZE));
    const centerTile = this.getTileRawUnsafe(qx, qy);
    if (centerTile === 'water' || centerTile.includes('wall') || centerTile.includes('roof')) return false;

    this.stampedQuarryCenters.add(qKey);
    const entranceTx = qx;
    const entranceTy = qy - 1;
    this.quarryZones.push({ tx: qx, ty: qy, title: quarryTitle, isDeepMine, entranceTx, entranceTy });
    this.removeNodesInRadius(qx, qy, 3.8);

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cur = this.getTileRawUnsafe(qx + dx, qy + dy);
        if (cur === 'water') continue;
        const inner = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
        this.safeWriteTownTile(qx + dx, qy + dy, inner ? 'stone_floor' : 'stone_ground', true);
      }
    }
    this.safeWriteTownTile(qx, qy, 'cobble_path', true);
    this.safeWriteTownTile(entranceTx, entranceTy, 'dungeon_entrance', false, 9999, 9999);
    this.safeWriteTownTile(qx + 1, qy - 1, 'smelter', false, 180, 180);
    this.safeWriteTownTile(qx + 1, qy + 1, 'wood_table', false, 80, 80);
    this.safeWriteTownTile(qx - 1, qy - 1, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(qx - 1, qy, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${qx - 1},${qy}`, {
      title: quarryTitle,
      profession: isDeepMine ? 'Deep Mine' : 'Quarry & Mine',
    });

    const veinSpots: Array<{ dx: number; dy: number; type: ResourceNode['type']; hp: number }> = isDeepMine
      ? [
          { dx: -2, dy: -2, type: 'iron_vein', hp: 78 },
          { dx: 0, dy: -2, type: 'silver_vein', hp: 88 },
          { dx: 2, dy: -2, type: 'copper_vein', hp: 62 },
          { dx: 2, dy: 0, type: 'runestone_vein', hp: 92 },
          { dx: -2, dy: 2, type: 'stone_outcrop', hp: 62 },
          { dx: 2, dy: 2, type: 'iron_vein', hp: 78 },
        ]
      : [
          { dx: -2, dy: -2, type: 'stone_outcrop', hp: 58 },
          { dx: 0, dy: -2, type: 'copper_vein', hp: 60 },
          { dx: 2, dy: -2, type: 'iron_vein', hp: 74 },
          { dx: 2, dy: 0, type: 'stone_outcrop', hp: 58 },
          { dx: -2, dy: 2, type: 'copper_vein', hp: 60 },
          { dx: 2, dy: 2, type: 'stone_outcrop', hp: 58 },
        ];

    for (const v of veinSpots) {
      const vx = qx + v.dx;
      const vy = qy + v.dy;
      const nodeId = `n_${vx}_${vy}`;
      if (this.harvestedNodeIds.has(nodeId) || this.nodeMap.has(`${vx},${vy}`)) continue;
      const depletedUntil = this.depletedNodes.get(nodeId);
      if (depletedUntil !== undefined && depletedUntil > this.currentWorldDay) continue;
      const tileHere = this.getTileRawUnsafe(vx, vy);
      if (tileHere === 'water' || tileHere === 'cobble_path') continue;
      const node: ResourceNode = {
        id: nodeId,
        type: v.type,
        tx: vx,
        ty: vy,
        hp: v.hp,
        maxHp: v.hp,
        biome: 'shattered_crags',
        hitFlash: 0,
        quality: isDeepMine ? 'rich' : 'standard',
      };
      this.nodes.push(node);
      this.nodeMap.set(`${vx},${vy}`, node);
    }
    return true;
  }

  private stampTownIntoLoadedChunks(
    cx: number,
    cy: number,
    isGuildTown: boolean,
    townKind: TownInfo['kind'] = isGuildTown ? 'guild_citadel' : 'outpost',
    spawnedNpcs: WorldNPC[] = []
  ) {
    const tKey = `${cx},${cy}`;
    if (this.stampedTownCenters.has(tKey)) return;
    this.stampedTownCenters.add(tKey);

    this.removeNodesInRadius(cx, cy, 30);

    // 1. Clear central cobble plaza & connected village street network leading to all 4 gates and inner districts
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, 'cobble_path', true);
      }
    }
    this.carveRoad(cx - 19, cy, cx + 18, cy, 'cobble_path');
    this.carveRoad(cx - 19, cy + 1, cx - 10, cy + 1, 'cobble_path');
    this.carveRoad(cx + 11, cy + 1, cx + 18, cy + 1, 'cobble_path');
    this.carveRoad(cx - 1, cy - 17, cx - 1, cy - 10, 'cobble_path');
    this.carveRoad(cx, cy - 17, cx, cy - 10, 'cobble_path');
    this.carveRoad(cx - 17, cy - 10, cx + 16, cy - 10, 'cobble_path');
    this.carveRoad(cx - 13, cy - 10, cx - 13, cy, 'cobble_path');
    this.carveRoad(cx - 4, cy - 10, cx - 4, cy, 'cobble_path');
    this.carveRoad(cx + 4, cy - 10, cx + 4, cy, 'cobble_path');
    this.carveRoad(cx + 11, cy - 10, cx + 11, cy, 'cobble_path');
    this.carveRoad(cx, cy + 2, cx, cy + 7, 'cobble_path');
    this.carveRoad(cx - 3, cy + 7, cx - 3, cy + 12, 'cobble_path');
    this.carveRoad(cx - 3, cy + 12, cx, cy + 12, 'cobble_path');
    this.carveRoad(cx, cy + 12, cx, cy + 20, 'cobble_path');
    this.carveRoad(cx - 1, cy + 12, cx - 1, cy + 20, 'cobble_path');
    this.carveRoad(cx - 14, cy, cx - 14, cy + 14, 'dirt_path');
    this.carveRoad(cx + 11, cy, cx + 11, cy + 14, 'dirt_path');
    this.carveRoad(cx - 14, cy + 14, cx + 11, cy + 14, 'cobble_path');

    // Plaza lanterns & Guild Board
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      this.safeWriteTownTile(cx + dx, cy + dy, 'torch_post', false, 55, 55);
    }
    if (isGuildTown) {
      this.safeWriteTownTile(cx, cy - 1, 'guild_board', false, 200, 200);
    } else {
      this.safeWriteTownTile(cx, cy - 1, 'torch_post', false, 55, 55);
    }
    this.safeWriteTownTile(cx - 2, cy - 1, 'market_stall', false, 120, 120);
    this.safeWriteTownTile(cx + 2, cy - 1, 'market_stall', false, 120, 120);
    this.safeWriteTownTile(cx - 2, cy + 1, 'oak_bench', false, 70, 70);
    // Dedicated settlement Raven & Pigeon Coop Tower beside central plaza & Elder Hall
    this.safeWriteTownTile(cx + 3, cy - 2, 'cobble_path', true);
    this.safeWriteTownTile(cx + 3, cy - 2, 'raven_coop', false, 130, 130);
    this.safeWriteTownTile(cx + 3, cy - 1, 'cobble_path', true);

    // 2. Village Hall / Elder's Manor (North of Plaza, >= 1 tile clear around perimeter)
    this.stampBuilding(
      cx - 3,
      cy - 8,
      cx + 3,
      cy - 4,
      'stone_wall',
      'stone_floor',
      cx,
      cy - 4,
      'hall',
      [
        { tx: cx - 1, ty: cy - 3, tile: 'torch_post', hp: 55 },
        { tx: cx + 1, ty: cy - 3, tile: 'torch_post', hp: 55 },
      ]
    );
    this.carveRoad(cx, cy - 3, cx, cy - 2, 'cobble_path');

    // 3. Blacksmith Smithy (West of Hall with 1-tile lane gap at cx-4)
    this.stampBuilding(
      cx - 11,
      cy - 6,
      cx - 5,
      cy - 2,
      'stone_wall',
      'stone_floor',
      cx - 8,
      cy - 2,
      'smithy',
      [
        { tx: cx - 9, ty: cy - 1, tile: 'torch_post', hp: 55 },
        { tx: cx - 6, ty: cy - 1, tile: 'mason_bench', hp: 130 },
      ]
    );
    this.carveRoad(cx - 8, cy - 1, cx - 8, cy, 'cobble_path');

    // 4. Mill House & Granary (East of Hall with 1-tile lane gap at cx+4)
    this.stampBuilding(
      cx + 5,
      cy - 6,
      cx + 10,
      cy - 2,
      'wood_wall',
      'wood_floor',
      cx + 7,
      cy - 2,
      'millhouse',
      [
        { tx: cx + 6, ty: cy - 1, tile: 'torch_post', hp: 55 },
        { tx: cx + 5, ty: cy - 1, tile: 'grain_sacks', hp: 70 },
        { tx: cx + 9, ty: cy - 1, tile: 'salting_barrel', hp: 95 },
        { tx: cx + 10, ty: cy - 1, tile: 'bakery_oven', hp: 170 },
      ]
    );
    this.carveRoad(cx + 7, cy - 1, cx + 7, cy, 'cobble_path');

    // 5. Small NPC House A (West Lane Cottage, 1-tile gap at cx-8 from Cottage B)
    this.stampBuilding(
      cx - 13,
      cy + 2,
      cx - 9,
      cy + 5,
      'wood_wall',
      'wood_floor',
      cx - 11,
      cy + 2,
      'cottage'
    );
    this.carveRoad(cx - 11, cy + 1, cx - 11, cy, 'dirt_path');

    // 6. Small NPC House B (South-West Cottage, >=1 tile clear of Cottage A & Cottage C)
    this.stampBuilding(
      cx - 7,
      cy + 3,
      cx - 3,
      cy + 6,
      'wood_wall',
      'wood_floor',
      cx - 5,
      cy + 3,
      'cottage'
    );
    this.carveRoad(cx - 11, cy + 1, cx - 5, cy + 1, 'dirt_path');
    this.carveRoad(cx - 5, cy + 1, cx - 5, cy + 2, 'dirt_path');
    this.carveRoad(cx - 5, cy + 2, cx, cy + 2, 'dirt_path');

    // 7. Small NPC House C (Farmer's South Cottage, clear row gap at cy+7)
    this.stampBuilding(
      cx - 2,
      cy + 8,
      cx + 2,
      cy + 11,
      'wood_wall',
      'wood_floor',
      cx,
      cy + 8,
      'cottage'
    );
    this.carveRoad(cx, cy + 7, cx + 3, cy + 7, 'dirt_path');

    // 8. Fenced Village Animal Pen (South-West pasture below Cottage A lane, clean >=1 tile spacing)
    for (let py = 8; py <= 10; py++) {
      for (let px = -12; px <= -9; px++) {
        this.safeWriteTownTile(cx + px, cy + py, 'grass', true);
      }
    }
    this.safeWriteTownTile(cx - 12, cy + 10, 'irrigated_trench', true);
    for (let px = -13; px <= -8; px++) {
      this.safeWriteTownTile(cx + px, cy + 7, px === -10 ? 'pen_gate' : 'wood_fence', false, px === -10 ? 85 : 75, px === -10 ? 85 : 75);
      this.safeWriteTownTile(cx + px, cy + 11, 'wood_fence', false, 75, 75);
    }
    for (let py = 8; py <= 10; py++) {
      this.safeWriteTownTile(cx - 13, cy + py, 'wood_fence', false, 75, 75);
      this.safeWriteTownTile(cx - 8, cy + py, 'wood_fence', false, 75, 75);
    }
    this.carveRoad(cx - 12, cy + 6, cx - 8, cy + 6, 'dirt_path');
    this.carveRoad(cx - 8, cy + 1, cx - 8, cy + 6, 'dirt_path');
    this.carveRoad(cx - 7, cy + 7, cx, cy + 7, 'dirt_path');
    this.safeWriteTownTile(cx - 9, cy + 6, 'torch_post', false, 55, 55);

    // 9. Roofed Village Stables & Paddock (East-South of Main Road)
    for (let dy = 1; dy <= 3; dy++) {
      for (let dx = 5; dx <= 8; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, dy <= 2 ? 'wood_floor' : 'dirt_path', true);
      }
    }
    this.safeWriteTownTile(cx + 4, cy + 1, 'wood_wall', false, 110, 110);
    this.safeWriteTownTile(cx + 9, cy + 1, 'wood_wall', false, 110, 110);
    for (let dx = 5; dx <= 8; dx++) {
      this.safeWriteTownTile(cx + dx, cy + 1, 'wood_roof', false, 110, 110);
    }
    for (let dy = 2; dy <= 4; dy++) {
      this.safeWriteTownTile(cx + 9, cy + dy, 'wood_fence', false, 75, 75);
    }
    for (let dx = 4; dx <= 8; dx++) {
      this.safeWriteTownTile(cx + dx, cy + 4, dx === 6 ? 'pen_gate' : 'wood_fence', false, dx === 6 ? 85 : 75, dx === 6 ? 85 : 75);
    }
    this.safeWriteTownTile(cx + 4, cy + 2, 'wood_fence', false, 75, 75);
    this.safeWriteTownTile(cx + 4, cy + 3, 'pen_gate', false, 85, 85);
    this.safeWriteTownTile(cx + 8, cy + 2, 'beast_groomer', false, 110, 110);
    this.safeWriteTownTile(cx + 3, cy + 1, 'torch_post', false, 55, 55);

    // 10. Irrigated Village Farm Fields (South-East Quadrant, connected to Stables & South Road)
    this.carveRoad(cx + 3, cy + 2, cx + 3, cy + 9, 'dirt_path');
    this.carveRoad(cx + 3, cy + 5, cx + 10, cy + 5, 'dirt_path');
    this.carveRoad(cx, cy + 7, cx + 3, cy + 7, 'dirt_path');

    const cropTypes: CropType[] = [
      'wheat',
      'barley',
      'cabbage',
      'garlic',
      'hops',
      'sunroot',
      'flax',
      'chamomile',
      'poppy',
      'mandrake',
      'nightshade',
    ];
    for (let fx = 4; fx <= 9; fx++) {
      const tx = cx + fx;
      // Central irrigation canal across the field
      this.safeWriteTownTile(tx, cy + 7, 'irrigated_trench', true);

      // Farm rows north & south of the irrigation canal
      for (const fy of [6, 8, 9]) {
        const ty = cy + fy;
        this.safeWriteTownTile(tx, ty, 'tilled_soil', true);
        const key = `${tx},${ty}`;
        const h = hash2D(tx, ty, this.seed + 515);
        // Leave ~22% tilled plots unplanted so village farmers visibly plant seeds
        if (h < 0.78 && !this.villageCrops.has(key)) {
          const cType = cropTypes[(Math.abs(tx + ty)) % cropTypes.length];
          const stage = h < 0.25 ? 0 : h < 0.55 ? 1 : 2;
          this.villageCrops.set(key, {
            tx,
            ty,
            type: cType,
            stage,
            growthProgress: Math.floor(h * 60),
            watered: true,
          });
        }
      }
    }
    this.safeWriteTownTile(cx + 3, cy + 10, 'torch_post', false, 55, 55);

    // 11. Profession Signs marking village shops, workshops, stables & farmstead
    const signs: Array<{ tx: number; ty: number; title: string; profession: string }> = [
      { tx: cx - 7, ty: cy - 1, title: 'Blacksmith & Forge', profession: 'Smithy' },
      { tx: cx + 8, ty: cy - 1, title: 'Mill House & Bakery', profession: 'Mill House' },
      { tx: cx + 2, ty: cy - 3, title: 'Elder Hall', profession: 'Steward' },
      { tx: cx - 3, ty: cy - 1, title: 'General Goods', profession: 'Trade Post' },
      { tx: cx + 2, ty: cy + 3, title: 'Village Stables', profession: 'Stables' },
      { tx: cx + 2, ty: cy + 6, title: 'Town Farmstead', profession: 'Farmstead' },
    ];
    for (const sg of signs) {
      this.safeWriteTownTile(sg.tx, sg.ty, 'profession_sign', false, 75, 75);
      this.signLabels.set(`${sg.tx},${sg.ty}`, { title: sg.title, profession: sg.profession });
    }

    // 12. Expanded Perimeter Fortification Walls & 2-Tile Main Gates (encloses Tavern, Brewery, Sawmill, Tannery, Apiary, Storehouse, Apothecary & Butchery)
    const wallTile: TileType =
      townKind === 'guild_citadel' ? 'stone_wall' : townKind === 'marsh_haven' ? 'brick_wall' : 'wood_palisade';
    const wallHp = wallTile === 'stone_wall' ? 240 : wallTile === 'brick_wall' ? 290 : 140;
    const minWx = cx - 20;
    const maxWx = cx + 19;
    const minWy = cy - 18;
    const maxWy = cy + 21;

    for (let wy = minWy; wy <= maxWy; wy++) {
      for (let wx = minWx; wx <= maxWx; wx++) {
        const onPerimeter = wx === minWx || wx === maxWx || wy === minWy || wy === maxWy;
        if (!onPerimeter) continue;
        const isNorthGate = wy === minWy && (wx === cx - 1 || wx === cx);
        const isSouthGate = wy === maxWy && (wx === cx - 1 || wx === cx);
        const isWestGate = wx === minWx && (wy === cy || wy === cy + 1);
        const isEastGate = wx === maxWx && (wy === cy || wy === cy + 1);
        if (isNorthGate || isSouthGate || isWestGate || isEastGate) {
          this.safeWriteTownTile(wx, wy, 'cobble_path', true);
          this.safeWriteTownTile(wx, wy, 'town_gate', false, 220, 220);
        } else {
          this.safeWriteTownTile(wx, wy, wallTile, false, wallHp, wallHp);
        }
      }
    }

    // Exterior Gate Thresholds & Gatehouse Torches
    const exteriorGatePads: Array<[number, number]> = [
      [cx - 1, minWy - 1], [cx, minWy - 1],
      [cx - 1, maxWy + 1], [cx, maxWy + 1],
      [minWx - 1, cy], [minWx - 1, cy + 1],
      [maxWx + 1, cy], [maxWx + 1, cy + 1],
    ];
    for (const [gx, gy] of exteriorGatePads) {
      this.safeWriteTownTile(gx, gy, 'cobble_path', true);
    }
    for (const [txp, typ] of [
      [cx - 2, minWy - 1], [cx + 1, minWy - 1],
      [cx - 2, maxWy + 1], [cx + 1, maxWy + 1],
      [minWx - 1, cy - 1], [minWx - 1, cy + 2],
      [maxWx + 1, cy - 1], [maxWx + 1, cy + 2],
    ]) {
      this.safeWriteTownTile(txp, typ, 'torch_post', false, 55, 55);
    }

    // 13. Inner Corner Watchtowers (clear of roads & buildings)
    this.safeWriteTownTile(cx - 19, cy - 17, 'watchtower', false, 200, 200);
    this.safeWriteTownTile(cx + 18, cy + 20, 'watchtower', false, 200, 200);
    if (isGuildTown) {
      this.safeWriteTownTile(cx + 18, cy - 17, 'watchtower', false, 220, 220);
      this.safeWriteTownTile(cx - 19, cy + 20, 'watchtower', false, 220, 220);
    }

    // 14. Exterior Lumber Camp outside the East Gate (when land permits)
    if (this.stampLumberCamp(cx + 23, cy - 5, 'Lumber Camp')) {
      this.carveRoad(cx + 20, cy, cx + 22, cy - 4, 'dirt_path');
    }

    // 15. Exterior Quarry / Mine outside the West Gate (when land permits)
    if (this.stampQuarryMine(cx - 25, cy - 5, townKind === 'guild_citadel' ? 'Citadel Quarry' : 'Ironstone Quarry', townKind === 'guild_citadel')) {
      this.carveRoad(cx - 24, cy - 2, cx - 21, cy, 'dirt_path');
    }

    // 16. Interior Sawmill & Carpentry Workshop inside East Gate
    this.ensureChunkExistsBare(Math.floor((cx + 18) / CHUNK_SIZE), Math.floor((cy + 6) / CHUNK_SIZE));
    this.removeNodesInRadius(cx + 15, cy + 4, 3.6);
    this.stampBuilding(
      cx + 13,
      cy + 3,
      cx + 17,
      cy + 6,
      'wood_wall',
      'wood_floor',
      cx + 15,
      cy + 3,
      'sawmill',
      [
        { tx: cx + 13, ty: cy + 2, tile: 'profession_sign', hp: 75 },
        { tx: cx + 14, ty: cy + 2, tile: 'torch_post', hp: 55 },
        { tx: cx + 16, ty: cy + 2, tile: 'carpenter_bench', hp: 110 },
      ]
    );
    this.signLabels.set(`${cx + 13},${cy + 2}`, { title: 'Sawmill & Carpentry', profession: 'Carpenter' });
    this.carveRoad(cx + 15, cy, cx + 15, cy + 2, 'cobble_path');

    // 17. Interior Tannery & Weaver Shed inside West Gate
    this.ensureChunkExistsBare(Math.floor((cx - 19) / CHUNK_SIZE), Math.floor((cy + 6) / CHUNK_SIZE));
    this.removeNodesInRadius(cx - 17, cy + 4, 3.6);
    this.stampBuilding(
      cx - 19,
      cy + 3,
      cx - 15,
      cy + 6,
      'wood_wall',
      'wood_floor',
      cx - 17,
      cy + 3,
      'tannery',
      [
        { tx: cx - 19, ty: cy + 2, tile: 'tanning_vat', hp: 110 },
        { tx: cx - 18, ty: cy + 2, tile: 'loom_bench', hp: 105 },
        { tx: cx - 16, ty: cy + 2, tile: 'torch_post', hp: 55 },
        { tx: cx - 15, ty: cy + 2, tile: 'profession_sign', hp: 75 },
      ]
    );
    this.signLabels.set(`${cx - 15},${cy + 2}`, { title: 'Tannery & Weaver', profession: 'Tanner' });
    this.carveRoad(cx - 17, cy + 1, cx - 17, cy + 2, 'cobble_path');

    // 18. Town Storehouse & Market Depot (Inside expanded south walls, >=1 tile clear of South Road & East Hunter's Post)
    this.ensureChunkExistsBare(Math.floor((cx + 7) / CHUNK_SIZE), Math.floor((cy + 20) / CHUNK_SIZE));
    this.stampBuilding(
      cx + 2,
      cy + 15,
      cx + 7,
      cy + 18,
      'stone_wall',
      'wood_floor',
      cx + 4,
      cy + 15,
      'storehouse',
      [
        { tx: cx + 3, ty: cy + 14, tile: 'torch_post', hp: 55 },
        { tx: cx + 5, ty: cy + 14, tile: 'market_stall', hp: 120 },
        { tx: cx + 6, ty: cy + 14, tile: 'chest', hp: 120 },
        { tx: cx + 7, ty: cy + 14, tile: 'salting_barrel', hp: 95 },
        { tx: cx + 2, ty: cy + 14, tile: 'profession_sign', hp: 75 },
      ]
    );
    this.signLabels.set(`${cx + 2},${cy + 14}`, { title: 'Storehouse & Market', profession: 'Quartermaster' });
    this.carveRoad(cx, cy + 14, cx + 4, cy + 14, 'cobble_path');

    // 19. Apothecary & Infirmary (Inside expanded south walls, 1-tile lane gap at cx-9 and cx-2)
    this.ensureChunkExistsBare(Math.floor((cx - 8) / CHUNK_SIZE), Math.floor((cy + 20) / CHUNK_SIZE));
    this.stampBuilding(
      cx - 8,
      cy + 15,
      cx - 3,
      cy + 18,
      'stone_wall',
      'wood_floor',
      cx - 5,
      cy + 15,
      'apothecary',
      [
        { tx: cx - 8, ty: cy + 14, tile: 'salting_barrel', hp: 95 },
        { tx: cx - 7, ty: cy + 14, tile: 'torch_post', hp: 55 },
        { tx: cx - 6, ty: cy + 14, tile: 'oak_bench', hp: 70 },
        { tx: cx - 4, ty: cy + 14, tile: 'apothecary_bench', hp: 110 },
        { tx: cx - 3, ty: cy + 14, tile: 'profession_sign', hp: 75 },
      ]
    );
    this.signLabels.set(`${cx - 3},${cy + 14}`, { title: 'Apothecary & Infirmary', profession: 'Chirurgeon' });
    this.carveRoad(cx - 5, cy + 14, cx, cy + 14, 'cobble_path');

    // 20. Town Butchery & Abattoir (Inside SW south wall, 1-tile lane gap at cx-14 & cx-9)
    this.ensureChunkExistsBare(Math.floor((cx - 14) / CHUNK_SIZE), Math.floor((cy + 20) / CHUNK_SIZE));
    this.stampBuilding(
      cx - 13,
      cy + 15,
      cx - 10,
      cy + 18,
      'stone_wall',
      'wood_floor',
      cx - 11,
      cy + 15,
      'butchery',
      [
        { tx: cx - 13, ty: cy + 14, tile: 'profession_sign', hp: 75 },
        { tx: cx - 12, ty: cy + 14, tile: 'butcher_block', hp: 105 },
        { tx: cx - 10, ty: cy + 14, tile: 'torch_post', hp: 55 },
      ]
    );
    this.signLabels.set(`${cx - 13},${cy + 14}`, { title: 'Butchery & Meats', profession: 'Butcher' });

    // 21. Hunter's Post & Smoke Yard (Inside SE wall corner, 1-tile lane gap at cx+8 & cx+11)
    for (let hy = 15; hy <= 16; hy++) {
      for (let hx = 9; hx <= 10; hx++) {
        this.safeWriteTownTile(cx + hx, cy + hy, 'wood_floor', true);
      }
    }
    this.safeWriteTownTile(cx + 9, cy + 14, 'torch_post', false, 55, 55);
    this.safeWriteTownTile(cx + 9, cy + 15, 'smoke_rack', false, 85, 85);
    this.safeWriteTownTile(cx + 10, cy + 15, 'salting_barrel', false, 95, 95);
    this.safeWriteTownTile(cx + 10, cy + 16, 'wood_table', false, 80, 80);
    this.safeWriteTownTile(cx + 9, cy + 17, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${cx + 9},${cy + 17}`, { title: "Hunter's Post", profession: 'Tracker' });

    // 22. Fortified Tavern ("The Ember & Flagon Tavern") on the Northern Cross-Street inside walls
    this.ensureChunkExistsBare(Math.floor((cx + 8) / CHUNK_SIZE), Math.floor((cy - 16) / CHUNK_SIZE));
    this.removeNodesInRadius(cx + 5, cy - 14, 4.2);
    this.stampBuilding(
      cx + 2,
      cy - 16,
      cx + 8,
      cy - 12,
      'stone_wall',
      'wood_floor',
      cx + 5,
      cy - 12,
      'tavern',
      [
        { tx: cx + 3, ty: cy - 11, tile: 'profession_sign', hp: 75 },
        { tx: cx + 4, ty: cy - 11, tile: 'torch_post', hp: 55 },
        { tx: cx + 6, ty: cy - 11, tile: 'oak_bench', hp: 70 },
        { tx: cx + 7, ty: cy - 11, tile: 'oak_stool', hp: 60 },
      ]
    );
    this.signLabels.set(`${cx + 3},${cy - 11}`, { title: 'Ember & Flagon Tavern', profession: 'Tavernkeeper' });
    this.carveRoad(cx + 5, cy - 11, cx + 5, cy - 10, 'cobble_path');

    // 23. Fortified Brewery & Cooperage on the Northern Cross-Street inside walls
    this.ensureChunkExistsBare(Math.floor((cx - 8) / CHUNK_SIZE), Math.floor((cy - 16) / CHUNK_SIZE));
    this.removeNodesInRadius(cx - 6, cy - 14, 4.0);
    this.stampBuilding(
      cx - 8,
      cy - 16,
      cx - 3,
      cy - 12,
      'brick_wall',
      'wood_floor',
      cx - 6,
      cy - 12,
      'brewery',
      [
        { tx: cx - 8, ty: cy - 11, tile: 'profession_sign', hp: 75 },
        { tx: cx - 7, ty: cy - 11, tile: 'torch_post', hp: 55 },
        { tx: cx - 5, ty: cy - 11, tile: 'brewing_vat', hp: 130 },
        { tx: cx - 4, ty: cy - 11, tile: 'grain_sacks', hp: 70 },
      ]
    );
    this.signLabels.set(`${cx - 8},${cy - 11}`, { title: 'Copper Kettle Brewery', profession: 'Brewer' });
    this.carveRoad(cx - 6, cy - 11, cx - 6, cy - 10, 'cobble_path');

    // 24. Meadow Apiary & Meadworks Yard inside SE walls south of Sawmill
    this.ensureChunkExistsBare(Math.floor((cx + 18) / CHUNK_SIZE), Math.floor((cy + 12) / CHUNK_SIZE));
    this.removeNodesInRadius(cx + 15, cy + 10, 3.6);
    for (let ay = 9; ay <= 12; ay++) {
      for (let ax = 13; ax <= 17; ax++) {
        this.safeWriteTownTile(cx + ax, cy + ay, 'grass', true);
        if (ay === 9 || ay === 12 || ax === 13 || ax === 17) {
          const isGate = ay === 9 && ax === 15;
          this.safeWriteTownTile(cx + ax, cy + ay, isGate ? 'pen_gate' : 'wood_fence', false, isGate ? 85 : 75, isGate ? 85 : 75);
        }
      }
    }
    this.safeWriteTownTile(cx + 14, cy + 10, 'apiary', false, 80, 80);
    this.safeWriteTownTile(cx + 16, cy + 10, 'apiary', false, 80, 80);
    this.safeWriteTownTile(cx + 15, cy + 11, 'apiary', false, 80, 80);
    this.safeWriteTownTile(cx + 13, cy + 7, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${cx + 13},${cy + 7}`, { title: 'Meadow Apiary', profession: 'Beekeeper' });
    this.carveRoad(cx + 11, cy + 8, cx + 15, cy + 8, 'dirt_path');

    this.stampWaterfrontFishery(cx, cy, spawnedNpcs);
  }

  private stampWaterfrontFishery(cx: number, cy: number, spawnedNpcs: WorldNPC[]) {
    const town = this.towns.find((candidate) => candidate.tx === cx && candidate.ty === cy);
    if (!town || this.npcs.some((npc) => npc.townName === town.name && npc.occupation === 'fisherman')) return;

    const minX = cx - 20;
    const maxX = cx + 19;
    const minY = cy - 18;
    const maxY = cy + 21;
    const wallDistance = (tx: number, ty: number) => {
      const dx = tx < minX ? minX - tx : tx > maxX ? tx - maxX : 0;
      const dy = ty < minY ? minY - ty : ty > maxY ? ty - maxY : 0;
      if (dx > 0 || dy > 0) return Math.max(dx, dy);
      return Math.min(tx - minX, maxX - tx, ty - minY, maxY - ty);
    };
    const outsideTown = (tx: number, ty: number) =>
      tx < minX || tx > maxX || ty < minY || ty > maxY;
    const gatePads: Array<[number, number]> = [
      [cx - 1, minY - 1],
      [cx, minY - 1],
      [cx - 1, maxY + 1],
      [cx, maxY + 1],
      [minX - 1, cy],
      [minX - 1, cy + 1],
      [maxX + 1, cy],
      [maxX + 1, cy + 1],
    ];
    const candidates: Array<{
      x0: number;
      y0: number;
      stationTx: number;
      stationTy: number;
      doorTx: number;
      doorTy: number;
      approachTx: number;
      approachTy: number;
      signTx: number;
      signTy: number;
      workTx: number;
      workTy: number;
      fishingSpotTx: number;
      fishingSpotTy: number;
      fishingWaterTx: number;
      fishingWaterTy: number;
      score: number;
    }> = [];
    const seenFootprints = new Set<string>();
    const orientations = [
      { dx: 0, dy: -1, x: (tx: number) => tx - 2, y: (ty: number) => ty + 2, side: 'south' },
      { dx: 0, dy: 1, x: (tx: number) => tx - 2, y: (ty: number) => ty - 5, side: 'north' },
      { dx: -1, dy: 0, x: (tx: number) => tx + 2, y: (ty: number) => ty - 1, side: 'east' },
      { dx: 1, dy: 0, x: (tx: number) => tx - 6, y: (ty: number) => ty - 1, side: 'west' },
    ] as const;
    const adjacentOffsets: Array<[number, number]> = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];

    for (let waterTy = minY - 4; waterTy <= maxY + 4; waterTy++) {
      for (let waterTx = minX - 4; waterTx <= maxX + 4; waterTx++) {
        if (
          !outsideTown(waterTx, waterTy) ||
          wallDistance(waterTx, waterTy) > 4 ||
          this.getTile(waterTx, waterTy) !== 'water'
        ) {
          continue;
        }

        for (const orientation of orientations) {
          const x0 = orientation.x(waterTx);
          const y0 = orientation.y(waterTy);
          const x1 = x0 + 4;
          const y1 = y0 + 3;
          const footprintKey = `${x0},${y0}`;
          if (seenFootprints.has(footprintKey)) continue;
          seenFootprints.add(footprintKey);

          let validFootprint = true;
          for (let ty = y0; ty <= y1 && validFootprint; ty++) {
            for (let tx = x0; tx <= x1; tx++) {
              const tile = this.getTile(tx, ty);
              if (!outsideTown(tx, ty) || tile === 'water' || tile === 'dirt_path' || tile === 'cobble_path' || tile === 'wood_bridge' || isTileSolid(tile)) {
                validFootprint = false;
                break;
              }
            }
          }
          if (!validFootprint) continue;

          const stationTx = waterTx - orientation.dx;
          const stationTy = waterTy - orientation.dy;
          const stationTile = this.getTile(stationTx, stationTy);
          if (
            !outsideTown(stationTx, stationTy) ||
            stationTile === 'water' ||
            stationTile === 'dirt_path' ||
            stationTile === 'cobble_path' ||
            stationTile === 'wood_bridge' ||
            isTileSolid(stationTile)
          ) {
            continue;
          }

          let doorTx = x0 + 2;
          let doorTy = y0;
          let approachTx = doorTx;
          let approachTy = y0 - 1;
          let signTx = x0 + 3;
          let signTy = y0 - 1;
          if (orientation.side === 'south') {
            doorTy = y1;
            approachTy = y1 + 1;
            signTx = doorTx + 1;
            signTy = approachTy;
          } else if (orientation.side === 'east') {
            doorTx = x1;
            doorTy = y0 + 1;
            approachTx = x1 + 1;
            approachTy = doorTy;
            signTx = approachTx;
            signTy = doorTy + 1;
          } else if (orientation.side === 'west') {
            doorTx = x0;
            doorTy = y0 + 1;
            approachTx = x0 - 1;
            approachTy = doorTy;
            signTx = approachTx;
            signTy = doorTy + 1;
          }
          const approachTile = this.getTile(approachTx, approachTy);
          const signTile = this.getTile(signTx, signTy);
          if (
            !outsideTown(approachTx, approachTy) ||
            approachTile === 'water' ||
            approachTile === 'trench' ||
            approachTile === 'irrigated_trench' ||
            isTileSolid(approachTile) ||
            !outsideTown(signTx, signTy) ||
            signTile === 'water' ||
            signTile === 'dirt_path' ||
            signTile === 'cobble_path' ||
            signTile === 'wood_bridge' ||
            isTileSolid(signTile)
          ) {
            continue;
          }

          const workSpot = adjacentOffsets
            .map(([dx, dy]) => ({ tx: stationTx + dx, ty: stationTy + dy }))
            .filter(({ tx, ty }) => {
              const tile = this.getTile(tx, ty);
              return (
                outsideTown(tx, ty) &&
                tile !== 'water' &&
                tile !== 'trench' &&
                tile !== 'irrigated_trench' &&
                !isTileSolid(tile) &&
                !(tx === signTx && ty === signTy) &&
                !(tx === approachTx && ty === approachTy) &&
                !(tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1)
              );
            })
            .sort((a, b) => {
              const tileA = this.getTile(a.tx, a.ty);
              const tileB = this.getTile(b.tx, b.ty);
              const pathA = tileA === 'dirt_path' || tileA === 'cobble_path' ? 0 : 1;
              const pathB = tileB === 'dirt_path' || tileB === 'cobble_path' ? 0 : 1;
              return pathA - pathB ||
                Math.abs(a.tx - approachTx) + Math.abs(a.ty - approachTy) -
                (Math.abs(b.tx - approachTx) + Math.abs(b.ty - approachTy));
            })[0];
          if (!workSpot) continue;

          const fishingSpot = [
            { tx: waterTx - 1, ty: waterTy },
            { tx: waterTx + 1, ty: waterTy },
            { tx: waterTx, ty: waterTy - 1 },
            { tx: waterTx, ty: waterTy + 1 },
          ]
            .filter(({ tx, ty }) => {
              const tile = this.getTile(tx, ty);
              return (
                outsideTown(tx, ty) &&
                tile !== 'water' &&
                tile !== 'trench' &&
                tile !== 'irrigated_trench' &&
                !isTileSolid(tile) &&
                !(tx === stationTx && ty === stationTy) &&
                !(tx === signTx && ty === signTy) &&
                !(tx === approachTx && ty === approachTy) &&
                !(tx >= x0 && tx <= x1 && ty >= y0 && ty <= y1)
              );
            })
            .sort(
              (a, b) =>
                Math.abs(a.tx - workSpot.tx) + Math.abs(a.ty - workSpot.ty) -
                (Math.abs(b.tx - workSpot.tx) + Math.abs(b.ty - workSpot.ty))
            )[0];
          if (!fishingSpot) continue;

          const nearestGateDistance = Math.min(
            ...gatePads.map(([gx, gy]) => Math.abs(gx - approachTx) + Math.abs(gy - approachTy))
          );
          candidates.push({
            x0,
            y0,
            stationTx,
            stationTy,
            doorTx,
            doorTy,
            approachTx,
            approachTy,
            signTx,
            signTy,
            workTx: workSpot.tx,
            workTy: workSpot.ty,
            fishingSpotTx: fishingSpot.tx,
            fishingSpotTy: fishingSpot.ty,
            fishingWaterTx: waterTx,
            fishingWaterTy: waterTy,
            score: wallDistance(waterTx, waterTy) * 100 + nearestGateDistance,
          });
        }
      }
    }

    const findExteriorPath = (
      startTx: number,
      startTy: number,
      goalTx: number,
      goalTy: number,
      blocked: Set<string>
    ): Array<[number, number]> | null => {
      const startKey = `${startTx},${startTy}`;
      const goalKey = `${goalTx},${goalTy}`;
      const previous = new Map<string, string | null>([[startKey, null]]);
      const queue: Array<[number, number]> = [[startTx, startTy]];
      const directions: Array<[number, number]> = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
      const searchMinX = minX - 40;
      const searchMaxX = maxX + 40;
      const searchMinY = minY - 40;
      const searchMaxY = maxY + 40;
      for (let head = 0; head < queue.length; head++) {
        const [tx, ty] = queue[head];
        const key = `${tx},${ty}`;
        if (key === goalKey) {
          const path: Array<[number, number]> = [];
          let cursor: string | null = key;
          while (cursor) {
            const [px, py] = cursor.split(',').map(Number);
            path.push([px, py]);
            cursor = previous.get(cursor) ?? null;
          }
          return path.reverse();
        }
        for (const [dx, dy] of directions) {
          const nx = tx + dx;
          const ny = ty + dy;
          const nextKey = `${nx},${ny}`;
          if (
            nx < searchMinX ||
            nx > searchMaxX ||
            ny < searchMinY ||
            ny > searchMaxY ||
            !outsideTown(nx, ny) ||
            previous.has(nextKey) ||
            (blocked.has(nextKey) && nextKey !== goalKey)
          ) {
            continue;
          }
          const tile = this.getTile(nx, ny);
          const roadable =
            tile === 'water' ||
            tile === 'marsh' ||
            tile === 'grass' ||
            tile === 'forest_floor' ||
            tile === 'stone_ground' ||
            tile === 'ruin_floor' ||
            tile === 'dirt_path' ||
            tile === 'cobble_path' ||
            tile === 'wood_bridge';
          if (!roadable || isTileSolid(tile)) continue;
          previous.set(nextKey, key);
          queue.push([nx, ny]);
        }
      }
      return null;
    };

    let bestSite: (typeof candidates)[number] | null = null;
    let bestPath: Array<[number, number]> | null = null;
    for (const candidate of candidates.sort((a, b) => a.score - b.score)) {
      const footprint = new Set<string>();
      for (let ty = candidate.y0; ty <= candidate.y0 + 3; ty++) {
        for (let tx = candidate.x0; tx <= candidate.x0 + 4; tx++) {
          footprint.add(`${tx},${ty}`);
        }
      }
      footprint.add(`${candidate.stationTx},${candidate.stationTy}`);
      footprint.add(`${candidate.signTx},${candidate.signTy}`);
      const starts = [...gatePads].sort(
        ([ax, ay], [bx, by]) =>
          Math.abs(ax - candidate.approachTx) + Math.abs(ay - candidate.approachTy) -
          (Math.abs(bx - candidate.approachTx) + Math.abs(by - candidate.approachTy))
      );
      for (const [startTx, startTy] of starts) {
        const path = findExteriorPath(
          startTx,
          startTy,
          candidate.approachTx,
          candidate.approachTy,
          footprint
        );
        if (path) {
          bestSite = candidate;
          bestPath = path;
          break;
        }
      }
      if (bestSite) break;
    }

    if (!bestSite || !bestPath) return;

    this.removeNodesInRadius(bestSite.x0 + 2, bestSite.y0 + 1, 4);
    this.stampBuilding(
      bestSite.x0,
      bestSite.y0,
      bestSite.x0 + 4,
      bestSite.y0 + 3,
      'wood_wall',
      'wood_floor',
      bestSite.doorTx,
      bestSite.doorTy,
      'fishery'
    );
    for (let i = 1; i < bestPath.length; i++) {
      const [x0, y0] = bestPath[i - 1];
      const [x1, y1] = bestPath[i];
      this.carveRoad(x0, y0, x1, y1, 'dirt_path');
    }
    this.safeWriteTownTile(bestSite.signTx, bestSite.signTy, 'profession_sign', false, 75, 75);
    this.signLabels.set(`${bestSite.signTx},${bestSite.signTy}`, {
      title: 'Fishery & Tackle',
      profession: 'Fisherman',
    });

    const id = `npc_v_fisher_${cx}_${cy}`;
    const factionId = town.kind === 'guild_citadel' ? 'guild' : 'hearthwardens';
    const fisherman: WorldNPC = {
      id,
      name: `Fisher ${this.generateVillagerName(cx, cy, 16).split(' ')[0]}`,
      roleTitle: `${town.name} Fisherman`,
      spriteKey: 'fisherman',
      persona: `Fishes the nearby waters and supplies fresh fish to cooks and taverns in ${town.name}.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'fisherman',
      race: this.pickNpcRace(id, 'fisherman', factionId),
      townName: town.name,
      workTx: bestSite.workTx,
      workTy: bestSite.workTy,
      homeTx: bestSite.workTx,
      homeTy: bestSite.workTy,
      homeDoorTx: bestSite.doorTx,
      homeDoorTy: bestSite.doorTy,
      fishingSpotTx: bestSite.fishingSpotTx,
      fishingSpotTy: bestSite.fishingSpotTy,
      fishingWaterTx: bestSite.fishingWaterTx,
      fishingWaterTy: bestSite.fishingWaterTy,
      x: bestSite.workTx * TILE_SIZE + 16,
      y: bestSite.workTy * TILE_SIZE + 16,
    };
    this.ensureNpcWalkable(fisherman);
    this.npcs.push(fisherman);
    spawnedNpcs.push(fisherman);
  }

  private getTileRawUnsafe(tx: number, ty: number): TileType {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkTiles.get(this.getChunkKey(cx, cy));
    return arr ? arr[idx] : 'grass';
  }

  private ensureChunkExistsBare(cx: number, cy: number) {
    const key = this.getChunkKey(cx, cy);
    if (this.chunkTiles.has(key)) return;

    const biomes: BiomeType[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const baseTiles: TileType[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const tiles: TileType[] = new Array(CHUNK_SIZE * CHUNK_SIZE);

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = cx * CHUNK_SIZE + lx;
        const ty = cy * CHUNK_SIZE + ly;
        const { biome, tile } = computeBiomeAndBaseTile(tx, ty, this.seed);
        const idx = ly * CHUNK_SIZE + lx;
        biomes[idx] = biome;
        baseTiles[idx] = tile;
        tiles[idx] = tile;
      }
    }

    this.chunkBiomes.set(key, biomes);
    this.chunkBaseTiles.set(key, baseTiles);
    this.chunkTiles.set(key, tiles);
  }

  private rollNodeQuality(tx: number, ty: number): ResourceQuality {
    const dist = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
    const depthBonus = Math.min(0.14, dist / 900);
    const qRoll = hash2D(tx, ty, this.seed + 3191);
    if (qRoll < 0.04 + depthBonus * 0.45) return 'pristine';
    if (qRoll < 0.18 + depthBonus) return 'rich';
    if (qRoll > 0.84 - depthBonus * 0.35) return 'poor';
    return 'standard';
  }

  private hasNearbyWater(tx: number, ty: number): boolean {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        const t = this.getTile(tx + dx, ty + dy);
        if (t === 'water') return true;
      }
    }
    return false;
  }

  private createNodeForTile(tx: number, ty: number, tile: TileType, biome: BiomeType): ResourceNode | null {
    const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
    if (distCenter < 4.5) return null;
    if (
      this.towns.some(
        (t) =>
          (tx >= t.tx - 22 && tx <= t.tx + 21 && ty >= t.ty - 20 && ty <= t.ty + 23) ||
          (tx >= t.tx + 21 && tx <= t.tx + 25 && ty >= t.ty - 7 && ty <= t.ty - 3) ||
          (tx >= t.tx - 27 && tx <= t.tx - 23 && ty >= t.ty - 7 && ty <= t.ty - 3)
      )
    ) {
      return null;
    }
    if (this.quarryZones.some((q) => Math.abs(tx - q.tx) <= 2 && Math.abs(ty - q.ty) <= 2)) {
      return null;
    }
    if (this.necroKeeps.some((k) => Math.abs(tx - k.tx) <= 5 && Math.abs(ty - k.ty) <= 5)) {
      return null;
    }
    if ((tx >= 39 && tx <= 43 && ty >= 58 && ty <= 62) || (tx >= 64 && tx <= 68 && ty >= 31 && ty <= 35)) {
      return null;
    }
    if (
      tile === 'water' ||
      tile === 'stone_floor' ||
      tile === 'wood_floor' ||
      tile === 'cobble_path' ||
      tile === 'dirt_path' ||
      tile === 'wood_bridge' ||
      tile === 'tilled_soil' ||
      tile === 'irrigated_trench' ||
      tile === 'trench' ||
      tile.includes('wall') ||
      tile.includes('roof') ||
      tile.includes('gate') ||
      tile.includes('fence') ||
      tile === 'door' ||
      tile === 'hearth' ||
      tile === 'torch_post' ||
      tile === 'forge' ||
      tile === 'anvil' ||
      tile === 'smelter' ||
      tile === 'bakery_oven' ||
      tile === 'mill' ||
      tile === 'guild_board' ||
      tile === 'bedroll' ||
      tile === 'bed' ||
      tile === 'wood_table' ||
      tile === 'deed_sign' ||
      tile === 'profession_sign' ||
      tile === 'mirror' ||
      tile === 'beast_groomer' ||
      tile === 'watchtower' ||
      tile === 'raven_coop' ||
      tile === 'chest' ||
      tile === 'stronghold_banner' ||
      tile === 'dungeon_entrance'
    ) {
      return null;
    }

    const nodeId = `n_${tx}_${ty}`;
    if (this.harvestedNodeIds.has(nodeId) || this.nodeMap.has(`${tx},${ty}`)) return null;
    const depletedUntil = this.depletedNodes.get(nodeId);
    if (depletedUntil !== undefined && depletedUntil > this.currentWorldDay) return null;

    const roll = hash2D(tx, ty, this.seed + 881);
    const subRoll = hash2D(tx, ty, this.seed + 1429);
    const nearWater = tile === 'marsh' || this.hasNearbyWater(tx, ty);
    const quality = this.rollNodeQuality(tx, ty);
    const hpMult = quality === 'pristine' ? 1.25 : quality === 'rich' ? 1.12 : quality === 'poor' ? 0.85 : 1;

    const makeNode = (type: ResourceNode['type'], baseHp: number): ResourceNode => {
      const hp = Math.round(baseHp * hpMult);
      return { id: nodeId, type, tx, ty, hp, maxHp: hp, biome, hitFlash: 0, quality };
    };

    if (nearWater && roll < 0.042) {
      return subRoll < 0.52 ? makeNode('clay_bank', 34) : makeNode('marsh_willow', 42);
    }

    if (biome === 'ashen_meadow') {
      if (roll < 0.056) return makeNode('oak_tree', 45);
      if (roll < 0.082) return makeNode('berry_bush', 18);
      if (roll < 0.098) return makeNode('sunleaf_herb', 14);
      if (roll < 0.116) return makeNode('stone_outcrop', 50);
      if (roll < 0.128) return makeNode('copper_vein', 56);
    } else if (biome === 'gloomwood') {
      if (roll < 0.115) return subRoll < 0.18 && distCenter > 22 ? makeNode('ironwood_tree', 72) : makeNode('pine_tree', 55);
      if (roll < 0.140) return makeNode('oak_tree', 45);
      if (roll < 0.162) return makeNode('shadow_herb', 15);
      if (roll < 0.178) return makeNode('mire_mushroom', 14);
      if (roll < 0.188) return makeNode('copper_vein', 58);
    } else if (biome === 'shattered_crags') {
      if (roll < 0.088) return makeNode('stone_outcrop', 60);
      if (roll < 0.128) return makeNode('copper_vein', 60);
      if (roll < 0.162) return makeNode('iron_vein', 75);
      if (roll < 0.178 && distCenter > 24) return makeNode('silver_vein', 85);
      if (roll < 0.194) return makeNode('runestone_vein', 90);
      if (roll < 0.204) return makeNode('pine_tree', 52);
    } else if (biome === 'mire_marsh') {
      if (roll < 0.045) return makeNode('marsh_willow', 42);
      if (roll < 0.075) return makeNode('clay_bank', 34);
      if (roll < 0.105) return makeNode('mire_mushroom', 14);
      if (roll < 0.130) return makeNode('shadow_herb', 15);
      if (roll < 0.142 && distCenter > 20) return makeNode('glowcap_shroom', 18);
      if (roll < 0.160) return makeNode('pine_tree', 50);
    } else if (biome === 'blighted_ruins') {
      if (roll < 0.036) return makeNode('crypt_obelisk', 110);
      if (roll < 0.068) return makeNode('runestone_vein', 90);
      if (roll < 0.088) return makeNode('silver_vein', 88);
      if (roll < 0.106) return makeNode('glowcap_shroom', 18);
      if (roll < 0.122) return makeNode('shadow_herb', 15);
      if (roll < 0.136) return makeNode('ironwood_tree', 74);
    }
    return null;
  }

  public tryRespawnDepletedNodes(worldDay: number): number {
    this.currentWorldDay = worldDay;
    let respawned = 0;
    for (const [nodeId, readyDay] of Array.from(this.depletedNodes.entries())) {
      if (worldDay < readyDay) continue;
      this.depletedNodes.delete(nodeId);
      this.harvestedNodeIds.delete(nodeId);
      const match = nodeId.match(/^n_(-?\d+)_(-?\d+)$/);
      if (!match) continue;
      const tx = Number(match[1]);
      const ty = Number(match[2]);
      const cx = Math.floor(tx / CHUNK_SIZE);
      const cy = Math.floor(ty / CHUNK_SIZE);
      if (!this.generatedChunks.has(this.getChunkKey(cx, cy))) continue;
      const node = this.createNodeForTile(tx, ty, this.getTile(tx, ty), this.getBiome(tx, ty));
      if (node) {
        this.nodes.push(node);
        this.nodeMap.set(`${tx},${ty}`, node);
        respawned += 1;
      }
    }
    return respawned;
  }

  private populateChunkNodes(cx: number, cy: number) {
    const key = this.getChunkKey(cx, cy);
    const biomes = this.chunkBiomes.get(key);
    const tiles = this.chunkTiles.get(key);
    if (!biomes || !tiles) return;

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = cx * CHUNK_SIZE + lx;
        const ty = cy * CHUNK_SIZE + ly;
        const idx = ly * CHUNK_SIZE + lx;
        const node = this.createNodeForTile(tx, ty, tiles[idx], biomes[idx]);
        if (node) {
          this.nodes.push(node);
          this.nodeMap.set(`${tx},${ty}`, node);
        }
      }
    }
  }

  private generateVillagerName(rx: number, ry: number, index: number): string {
    const first = ['Aldous', 'Bryn', 'Corin', 'Dahlia', 'Edda', 'Fenn', 'Garrick', 'Hilda', 'Ivo', 'Jora', 'Maren', 'Orin'];
    const last = ['Cooper', 'Thatcher', 'Miller', 'Ashby', 'Fletcher', 'Tanner', 'Barrow', 'Marsh', 'Stone', 'Ward', 'brook', 'Hollis'];
    const fIdx = Math.floor(hash2D(rx + index * 7, ry, this.seed + 131) * first.length) % first.length;
    const lIdx = Math.floor(hash2D(rx, ry + index * 11, this.seed + 257) * last.length) % last.length;
    const surname = last[lIdx][0].toUpperCase() + last[lIdx].slice(1);
    return `${first[fIdx]} ${surname}`;
  }

  private ensureRegionVillage(rx: number, ry: number): WorldNPC[] {
    const rKey = `${rx},${ry}`;
    if (this.generatedRegions.has(rKey)) return [];
    this.generatedRegions.add(rKey);

    const bp = getProceduralVillageForRegion(rx, ry, this.seed);
    if (!bp) return [];
    let townName = bp.name;
    if (this.towns.some((t) => t.name === townName)) {
      townName = `${bp.name} [${rx},${ry}]`;
    }
    bp.name = townName;

    const createdNpcs: WorldNPC[] = [];
    this.towns.push({ name: bp.name, tx: bp.cx, ty: bp.cy, kind: bp.kind });
    this.stampTownIntoLoadedChunks(bp.cx, bp.cy, bp.kind === 'guild_citadel', bp.kind, createdNpcs);

    const suffix = `${rx}_${ry}`;
    const elderName =
      bp.factionId === 'guild'
        ? `Captain ${bp.name.split(' ')[0]}`
        : bp.factionId === 'ashen_order'
          ? `Archivist ${bp.name.split(' ')[0]}`
          : `Steward ${bp.name.split(' ')[0]}`;

    const trader: WorldNPC = {
      id: `npc_v_trade_${suffix}`,
      name: elderName,
      roleTitle: `${bp.name} Elder & Quartermaster`,
      x: bp.cx * TILE_SIZE + 16,
      y: bp.cy * TILE_SIZE + 16,
      spriteKey: bp.factionId === 'guild' ? 'guildmaster' : bp.factionId === 'ashen_order' ? 'acolyte' : 'merchant',
      persona: `Elder and protector of ${bp.name}, tending the plaza and local justice.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: bp.factionId === 'guild' ? 'guild' : 'merchant',
      factionId: bp.factionId,
      occupation: 'elder',
      race: this.pickNpcRace(`npc_v_trade_${suffix}`, 'elder', bp.factionId),
      townName: bp.name,
      isElder: true,
      homeTx: bp.cx,
      homeTy: bp.cy - 3,
      homeDoorTx: bp.cx,
      homeDoorTy: bp.cy - 4,
      workTx: bp.cx,
      workTy: bp.cy - 3,
      workDoorTx: bp.cx,
      workDoorTy: bp.cy - 4,
    };
    this.npcs.push(trader);
    createdNpcs.push(trader);

    const smithNpc: WorldNPC = {
      id: `npc_v_smith_${suffix}`,
      name: `Smith ${this.generateVillagerName(rx, ry, 5).split(' ')[0]}`,
      roleTitle: `${bp.name} Blacksmith`,
      x: (bp.cx - 8) * TILE_SIZE + 16,
      y: (bp.cy - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Blacksmith of ${bp.name}, working the smelter, forge, and anvil.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'blacksmith',
      race: this.pickNpcRace(`npc_v_smith_${suffix}`, 'blacksmith', bp.factionId),
      townName: bp.name,
      workTx: bp.cx - 8,
      workTy: bp.cy - 1,
      workDoorTx: bp.cx - 8,
      workDoorTy: bp.cy - 2,
      homeTx: bp.cx - 11,
      homeTy: bp.cy + 1,
      homeDoorTx: bp.cx - 11,
      homeDoorTy: bp.cy + 2,
      homeBuildingId: `v_cottage_a_${suffix}`,
    };
    this.npcs.push(smithNpc);
    createdNpcs.push(smithNpc);

    const millerNpc: WorldNPC = {
      id: `npc_v_miller_${suffix}`,
      name: `Miller ${this.generateVillagerName(rx, ry, 6).split(' ')[0]}`,
      roleTitle: `${bp.name} Miller`,
      x: (bp.cx + 7) * TILE_SIZE + 16,
      y: (bp.cy - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Tends the Mill House and grinds grain brought from the ${bp.name} fields.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'refugee',
      factionId: bp.factionId,
      occupation: 'miller',
      race: this.pickNpcRace(`npc_v_miller_${suffix}`, 'miller', bp.factionId),
      townName: bp.name,
      workTx: bp.cx + 7,
      workTy: bp.cy - 1,
      workDoorTx: bp.cx + 7,
      workDoorTy: bp.cy - 2,
      homeTx: bp.cx - 5,
      homeTy: bp.cy + 2,
      homeDoorTx: bp.cx - 5,
      homeDoorTy: bp.cy + 3,
      homeBuildingId: `v_cottage_b_${suffix}`,
    };
    this.npcs.push(millerNpc);
    createdNpcs.push(millerNpc);

    const farmerNpc: WorldNPC = {
      id: `npc_v_farmer_${suffix}`,
      name: `Farmer ${this.generateVillagerName(rx, ry, 7).split(' ')[0]}`,
      roleTitle: `${bp.name} Farmer`,
      x: (bp.cx + 6) * TILE_SIZE + 16,
      y: (bp.cy + 6) * TILE_SIZE + 16,
      spriteKey: 'farmer',
      persona: `Plants seeds, irrigates furrows, and harvests wheat, cabbage, garlic, and poppies in ${bp.name}.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'farmer',
      race: this.pickNpcRace(`npc_v_farmer_${suffix}`, 'farmer', bp.factionId),
      townName: bp.name,
      workTx: bp.cx + 6,
      workTy: bp.cy + 6,
      homeTx: bp.cx,
      homeTy: bp.cy + 7,
      homeDoorTx: bp.cx,
      homeDoorTy: bp.cy + 8,
      homeBuildingId: `v_cottage_c_${suffix}`,
    };
    this.npcs.push(farmerNpc);
    createdNpcs.push(farmerNpc);

    const recId = `npc_v_rec_${suffix}`;
    const recruitRole = hash2D(rx, ry, this.seed + 909) < 0.5 ? 'vanguard' : 'ranger';
    const recruit: WorldNPC = {
      id: recId,
      name: recruitRole === 'vanguard' ? `Warden ${bp.name.slice(0, 5)}orn` : `Scout ${bp.name.slice(0, 4)}ra`,
      roleTitle: recruitRole === 'vanguard' ? 'Village Militiaman' : 'Frontier Tracker',
      x: (bp.cx - 2) * TILE_SIZE + 16,
      y: (bp.cy + 2) * TILE_SIZE + 16,
      spriteKey: recruitRole,
      persona: `Veteran defender of ${bp.name} willing to rally under a worthy banner.`,
      canTrade: false,
      canRecruit: true,
      recruited: this.recruitedIds.has(recId),
      faction: 'refugee',
      factionId: bp.factionId,
      occupation: 'guard',
      race: this.pickNpcRace(recId, 'guard', bp.factionId),
      townName: bp.name,
    };
    this.npcs.push(recruit);
    createdNpcs.push(recruit);

    if (bp.hasStable) {
      const stableNpc: WorldNPC = {
        id: `npc_v_stable_${suffix}`,
        name: `Ostler ${bp.name.slice(0, 5)}`,
        roleTitle: `${bp.name} Mount Vendor`,
        x: (bp.cx + 5) * TILE_SIZE + 16,
        y: (bp.cy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: `Stablemaster at ${bp.name} raising warhorses and dark-forest mounts.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: bp.factionId,
        occupation: 'stablemaster',
        race: this.pickNpcRace(`npc_v_stable_${suffix}`, 'stablemaster', bp.factionId),
        townName: bp.name,
        homeTx: bp.cx + 5,
        homeTy: bp.cy + 2,
      };
      this.npcs.push(stableNpc);
      createdNpcs.push(stableNpc);
    }

    // Add unhomed villager NPC looking for housing / strolling the town lane
    const villager: WorldNPC = {
      id: `npc_v_vill_${suffix}_0`,
      name: this.generateVillagerName(rx, ry, 0),
      roleTitle: `${bp.name} Villager`,
      x: (bp.cx - 3) * TILE_SIZE + 16,
      y: (bp.cy + 1) * TILE_SIZE + 16,
      spriteKey: 'merchant',
      persona: `A resident of ${bp.name} seeking a newly built home or trade.`,
      canTrade: false,
      canRecruit: false,
      recruited: false,
      faction: 'refugee',
      factionId: bp.factionId,
      occupation: 'villager',
      race: this.pickNpcRace(`npc_v_vill_${suffix}_0`, 'villager', bp.factionId),
      townName: bp.name,
      homeTx: bp.cx - 3,
      homeTy: bp.cy + 1,
    };
    this.npcs.push(villager);
    createdNpcs.push(villager);

    // Add lumberjack for the town's exterior Lumber Camp
    if (this.getTileRawUnsafe(bp.cx + 23, bp.cy - 5) !== 'water') {
      const lumberNpc: WorldNPC = {
        id: `npc_v_lumber_${suffix}`,
        name: `Logger ${this.generateVillagerName(rx, ry, 8).split(' ')[0]}`,
        roleTitle: `${bp.name} Lumberjack`,
        x: (bp.cx + 23) * TILE_SIZE + 16,
        y: (bp.cy - 5) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: `Works the ${bp.name} Lumber Camp outside the east gate, trading timber, pine resin, and fencing.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: bp.factionId,
        occupation: 'lumberjack',
        race: this.pickNpcRace(`npc_v_lumber_${suffix}`, 'lumberjack', bp.factionId),
        townName: bp.name,
        workTx: bp.cx + 23,
        workTy: bp.cy - 5,
        homeTx: bp.cx + 23,
        homeTy: bp.cy - 5,
      };
      this.npcs.push(lumberNpc);
      createdNpcs.push(lumberNpc);
    }

    // Add miner/quarryman for the town's exterior Quarry / Mine
    if (this.getTileRawUnsafe(bp.cx - 25, bp.cy - 5) !== 'water') {
      const minerNpc: WorldNPC = {
        id: `npc_v_miner_${suffix}`,
        name: `Quarryman ${this.generateVillagerName(rx, ry, 9).split(' ')[0]}`,
        roleTitle: `${bp.name} Quarryman`,
        x: (bp.cx - 25) * TILE_SIZE + 16,
        y: (bp.cy - 5) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: `Works ${bp.name}'s exterior quarry & mine shafts, smelting ore and cutting granite blocks.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: bp.factionId,
        occupation: 'miner',
        race: this.pickNpcRace(`npc_v_miner_${suffix}`, 'miner', bp.factionId),
        townName: bp.name,
        workTx: bp.cx - 25,
        workTy: bp.cy - 5,
        homeTx: bp.cx - 25,
        homeTy: bp.cy - 5,
      };
      this.npcs.push(minerNpc);
      createdNpcs.push(minerNpc);
    }

    // Add Sawmill Carpenter, Tannery Artisan, Storehouse Merchant & Apothecary Chirurgeon inside the fortified walls
    const carpNpc: WorldNPC = {
      id: `npc_v_carpenter_${suffix}`,
      name: `Carpenter ${this.generateVillagerName(rx, ry, 10).split(' ')[0]}`,
      roleTitle: `${bp.name} Master Carpenter`,
      x: (bp.cx + 15) * TILE_SIZE + 16,
      y: (bp.cy + 2) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Turns raw timber into planks, palisades, and bridges at the ${bp.name} Sawmill and mends damaged fortifications.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'carpenter',
      race: this.pickNpcRace(`npc_v_carpenter_${suffix}`, 'carpenter', bp.factionId),
      townName: bp.name,
      workTx: bp.cx + 15,
      workTy: bp.cy + 2,
      workDoorTx: bp.cx + 15,
      workDoorTy: bp.cy + 3,
      homeTx: bp.cx + 15,
      homeTy: bp.cy + 1,
    };
    this.npcs.push(carpNpc);
    createdNpcs.push(carpNpc);

    const tannerNpc: WorldNPC = {
      id: `npc_v_tanner_${suffix}`,
      name: `Tanner ${this.generateVillagerName(rx, ry, 11).split(' ')[0]}`,
      roleTitle: `${bp.name} Tanner & Weaver`,
      x: (bp.cx - 17) * TILE_SIZE + 16,
      y: (bp.cy + 2) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Cures hides and weaves fleece and flax at the ${bp.name} Tannery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'tanner',
      race: this.pickNpcRace(`npc_v_tanner_${suffix}`, 'tanner', bp.factionId),
      townName: bp.name,
      workTx: bp.cx - 17,
      workTy: bp.cy + 2,
      workDoorTx: bp.cx - 17,
      workDoorTy: bp.cy + 3,
      homeTx: bp.cx - 17,
      homeTy: bp.cy + 1,
    };
    this.npcs.push(tannerNpc);
    createdNpcs.push(tannerNpc);

    if (this.getTileRawUnsafe(bp.cx + 4, bp.cy + 16) !== 'water') {
      const merchNpc: WorldNPC = {
        id: `npc_v_merch_${suffix}`,
        name: `Factor ${this.generateVillagerName(rx, ry, 12).split(' ')[0]}`,
        roleTitle: `${bp.name} Storehouse Merchant`,
        x: (bp.cx + 4) * TILE_SIZE + 16,
        y: (bp.cy + 14) * TILE_SIZE + 16,
        spriteKey: 'merchant',
        persona: `Manages the ${bp.name} Storehouse & Market stall, distributing provisions and trading wares.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: bp.factionId,
        occupation: 'merchant',
        race: this.pickNpcRace(`npc_v_merch_${suffix}`, 'merchant', bp.factionId),
        townName: bp.name,
        workTx: bp.cx + 4,
        workTy: bp.cy + 14,
        workDoorTx: bp.cx + 4,
        workDoorTy: bp.cy + 15,
        homeTx: bp.cx - 2,
        homeTy: bp.cy - 1,
      };
      this.npcs.push(merchNpc);
      createdNpcs.push(merchNpc);
    }

    if (this.getTileRawUnsafe(bp.cx - 5, bp.cy + 16) !== 'water') {
      const docFirst = this.generateVillagerName(rx, ry, 13).split(' ')[0];
      const docNpc: WorldNPC = {
        id: `npc_v_doctor_${suffix}`,
        name: `Chirurgeon ${docFirst}`,
        roleTitle: `${bp.name} Chirurgeon & Apothecary`,
        x: (bp.cx - 5) * TILE_SIZE + 16,
        y: (bp.cy + 14) * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: `Tends the ${bp.name} Infirmary inside the south gate, compounding poppy poultices and curing travelers' wounds.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: bp.factionId,
        occupation: 'doctor',
        race: this.pickNpcRace(`npc_v_doctor_${suffix}`, 'doctor', bp.factionId),
        townName: bp.name,
        workTx: bp.cx - 5,
        workTy: bp.cy + 14,
        workDoorTx: bp.cx - 5,
        workDoorTy: bp.cy + 15,
        homeTx: bp.cx - 2,
        homeTy: bp.cy + 1,
      };
      this.npcs.push(docNpc);
      createdNpcs.push(docNpc);
    }

    // Add town Butcher (inside Butchery) & Hunter (stalks wild game outside south gate)
    const butcherNpc: WorldNPC = {
      id: `npc_v_butcher_${suffix}`,
      name: `Butcher ${this.generateVillagerName(rx, ry, 14).split(' ')[0]}`,
      roleTitle: `${bp.name} Butcher`,
      x: (bp.cx - 11) * TILE_SIZE + 16,
      y: (bp.cy + 14) * TILE_SIZE + 16,
      spriteKey: 'butcher',
      persona: `Carves wild carcasses and livestock into steaks, venison, smoked boar ham, and cured hides at ${bp.name} Butchery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'butcher',
      race: this.pickNpcRace(`npc_v_butcher_${suffix}`, 'butcher', bp.factionId),
      townName: bp.name,
      workTx: bp.cx - 11,
      workTy: bp.cy + 14,
      workDoorTx: bp.cx - 11,
      workDoorTy: bp.cy + 15,
      homeTx: bp.cx - 11,
      homeTy: bp.cy + 14,
    };
    this.npcs.push(butcherNpc);
    createdNpcs.push(butcherNpc);

    const hunterNpc: WorldNPC = {
      id: `npc_v_hunter_${suffix}`,
      name: `Hunter ${this.generateVillagerName(rx, ry, 15).split(' ')[0]}`,
      roleTitle: `${bp.name} Frontier Hunter`,
      x: (bp.cx + 9) * TILE_SIZE + 16,
      y: (bp.cy + 14) * TILE_SIZE + 16,
      spriteKey: 'hunter',
      persona: `Tracks stags, boars, and wolves beyond ${bp.name}'s walls and hauls carcasses back to the village Butchery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: bp.factionId === 'guild' ? 'guild' : 'merchant',
      factionId: bp.factionId,
      occupation: 'hunter',
      race: this.pickNpcRace(`npc_v_hunter_${suffix}`, 'hunter', bp.factionId),
      townName: bp.name,
      workTx: bp.cx - 11,
      workTy: bp.cy + 14,
      homeTx: bp.cx + 9,
      homeTy: bp.cy + 14,
    };
    this.npcs.push(hunterNpc);
    createdNpcs.push(hunterNpc);

    // Add Tavernkeeper, Brewer & Beekeeper inside the fortified walls
    const tavernNpc: WorldNPC = {
      id: `npc_v_tavern_${suffix}`,
      name: `Barkeep ${this.generateVillagerName(rx, ry, 17).split(' ')[0]}`,
      roleTitle: `${bp.name} Tavernkeeper`,
      x: (bp.cx + 5) * TILE_SIZE + 16,
      y: (bp.cy - 11) * TILE_SIZE + 16,
      spriteKey: 'merchant',
      persona: `Keeps the hearth warm and pours ale, honey mead, and hot pottage at the ${bp.name} Tavern.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'tavernkeeper',
      race: this.pickNpcRace(`npc_v_tavern_${suffix}`, 'tavernkeeper', bp.factionId),
      townName: bp.name,
      workTx: bp.cx + 5,
      workTy: bp.cy - 11,
      workDoorTx: bp.cx + 5,
      workDoorTy: bp.cy - 12,
      homeTx: bp.cx + 5,
      homeTy: bp.cy - 11,
      homeDoorTx: bp.cx + 5,
      homeDoorTy: bp.cy - 12,
    };
    this.npcs.push(tavernNpc);
    createdNpcs.push(tavernNpc);

    const brewerNpc: WorldNPC = {
      id: `npc_v_brewer_${suffix}`,
      name: `Brewer ${this.generateVillagerName(rx, ry, 18).split(' ')[0]}`,
      roleTitle: `${bp.name} Master Brewer`,
      x: (bp.cx - 6) * TILE_SIZE + 16,
      y: (bp.cy - 11) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Malts grain, steeps hops, and ferments ale, cider, and mead at ${bp.name} Brewery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'brewer',
      race: this.pickNpcRace(`npc_v_brewer_${suffix}`, 'brewer', bp.factionId),
      townName: bp.name,
      workTx: bp.cx - 6,
      workTy: bp.cy - 11,
      workDoorTx: bp.cx - 6,
      workDoorTy: bp.cy - 12,
      homeTx: bp.cx - 6,
      homeTy: bp.cy - 11,
      homeDoorTx: bp.cx - 6,
      homeDoorTy: bp.cy - 12,
    };
    this.npcs.push(brewerNpc);
    createdNpcs.push(brewerNpc);

    const beeNpc: WorldNPC = {
      id: `npc_v_beekeeper_${suffix}`,
      name: `Apiarist ${this.generateVillagerName(rx, ry, 19).split(' ')[0]}`,
      roleTitle: `${bp.name} Beekeeper`,
      x: (bp.cx + 15) * TILE_SIZE + 16,
      y: (bp.cy + 8) * TILE_SIZE + 16,
      spriteKey: 'farmer',
      persona: `Tends woven skeps in the ${bp.name} Meadow Apiary, pressing honey and rendering beeswax.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'beekeeper',
      race: this.pickNpcRace(`npc_v_beekeeper_${suffix}`, 'beekeeper', bp.factionId),
      townName: bp.name,
      workTx: bp.cx + 15,
      workTy: bp.cy + 8,
      homeTx: bp.cx + 15,
      homeTy: bp.cy + 8,
    };
    this.npcs.push(beeNpc);
    createdNpcs.push(beeNpc);

    // Validate all created village NPC positions against stamped roads/buildings/trenches
    for (const cNpc of createdNpcs) {
      this.ensureNpcWalkable(cNpc);
    }

    // Connect outward frontier roads from main gates toward neighboring regions
    this.carveRoad(bp.cx - 36, bp.cy, bp.cx - 21, bp.cy, 'dirt_path');
    this.carveRoad(bp.cx + 20, bp.cy, bp.cx + 36, bp.cy, 'dirt_path');
    this.carveRoad(bp.cx, bp.cy - 32, bp.cx, bp.cy - 19, 'dirt_path');
    this.carveRoad(bp.cx, bp.cy + 22, bp.cx, bp.cy + 36, 'dirt_path');

    return createdNpcs;
  }

  public generateChunk(cx: number, cy: number): WorldNPC[] {
    const key = this.getChunkKey(cx, cy);
    if (this.generatedChunks.has(key)) return [];
    this.generatedChunks.add(key);

    this.ensureChunkExistsBare(cx, cy);

    // Check if this chunk touches starter towns/hearth OR a procedural regional village
    const newNpcs: WorldNPC[] = [];
    const minTx = cx * CHUNK_SIZE;
    const minTy = cy * CHUNK_SIZE;
    const maxTx = minTx + CHUNK_SIZE - 1;
    const maxTy = minTy + CHUNK_SIZE - 1;

    // Starter settlements & frontier landmarks (widely separated across the starting kingdom)
    const touchesOakhaven = minTx <= 36 && maxTx >= -16 && minTy <= 44 && maxTy >= -2;
    const touchesGrimford = minTx <= 128 && maxTx >= 76 && minTy <= 108 && maxTy >= 62;
    const touchesHearth =
      minTx <= HEARTH_TX + 6 && maxTx >= HEARTH_TX - 6 && minTy <= HEARTH_TY + 6 && maxTy >= HEARTH_TY - 6;

    if (touchesOakhaven) {
      this.stampTownIntoLoadedChunks(12, 20, true, 'guild_citadel', newNpcs);
    }
    if (touchesGrimford) {
      this.stampTownIntoLoadedChunks(104, 84, false, 'outpost', newNpcs);
    }
    if (touchesHearth) {
      this.removeNodesInRadius(HEARTH_TX, HEARTH_TY, 4.5);
      this.writeTileRaw(HEARTH_TX, HEARTH_TY, 'hearth', 9999, 9999);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (Math.abs(dx) + Math.abs(dy) <= 3) {
            this.writeBaseAndTileRaw(HEARTH_TX + dx, HEARTH_TY + dy, 'stone_floor');
          }
        }
      }
      this.writeTileRaw(HEARTH_TX - 2, HEARTH_TY - 2, 'torch_post', 55, 55);
      this.writeTileRaw(HEARTH_TX + 2, HEARTH_TY - 2, 'torch_post', 55, 55);
      // Long king's highways linking Hearth Sanctuary to distant Oakhaven East Gate & Grimford West Gate
      this.carveRoad(HEARTH_TX - 2, HEARTH_TY - 2, 34, 32, 'cobble_path');
      this.carveRoad(34, 32, 32, 20, 'cobble_path');
      this.carveRoad(HEARTH_TX + 2, HEARTH_TY + 2, 74, 68, 'cobble_path');
      this.carveRoad(74, 68, 83, 84, 'cobble_path');
      this.carveRoad(HEARTH_TX - 2, HEARTH_TY + 2, 28, 65, 'dirt_path');
      this.carveRoad(HEARTH_TX + 2, HEARTH_TY - 2, 64, 34, 'dirt_path');
    }

    if (minTx <= 44 && maxTx >= 38 && minTy <= 63 && maxTy >= 57) {
      if (this.stampLumberCamp(41, 60, 'Hearthwood Lumber Camp')) {
        this.carveRoad(41, 58, 46, 52, 'dirt_path');
      }
    }
    if (minTx <= 69 && maxTx >= 63 && minTy <= 36 && maxTy >= 30) {
      if (this.stampQuarryMine(66, 33, 'Ashcrag Quarry', false)) {
        this.carveRoad(64, 34, 51, 46, 'dirt_path');
      }
    }

    // Guaranteed starter Sunken Crypt entrance southwest of Hearth
    const cryptTx = 28;
    const cryptTy = 66;
    if (cryptTx >= minTx && cryptTx <= maxTx && cryptTy >= minTy && cryptTy <= maxTy) {
      this.removeNodesInRadius(cryptTx, cryptTy, 2.5);
      this.writeTileRaw(cryptTx, cryptTy, 'dungeon_entrance', 9999, 9999);
      this.writeTileRaw(cryptTx - 1, cryptTy, 'ruin_floor');
      this.writeTileRaw(cryptTx + 1, cryptTy, 'ruin_floor');
      this.writeTileRaw(cryptTx, cryptTy + 1, 'torch_post', 55, 55);
    }

    // Starter Ashen Order Coven Keep (Cinderbarrow Keep) northeast of Hearth
    if (minTx <= 89 && maxTx >= 79 && minTy <= 23 && maxTy >= 13) {
      const keepNpcs = this.stampAshenKeep(84, 18, 'Cinderbarrow Keep', 'cinderbarrow');
      newNpcs.push(...keepNpcs);
      this.carveRoad(83, 24, 68, 33, 'dirt_path');
    }

    // Outer macro-region procedural villages
    const rx = Math.floor(minTx / REGION_SIZE);
    const ry = Math.floor(minTy / REGION_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const spawned = this.ensureRegionVillage(rx + dx, ry + dy);
        newNpcs.push(...spawned);
      }
    }

    // Occasional Wilderness Quarry / Deep Mine OR Ashen Coven Keep in outer frontier
    const isStarterCore = Math.hypot(minTx + 8 - HEARTH_TX, minTy + 8 - HEARTH_TY) < 28;
    if (!isStarterCore && !touchesOakhaven && !touchesGrimford) {
      const mRoll = hash2D(cx, cy, this.seed + 5393);
      const centerBiome = this.getBiome(minTx + 8, minTy + 8);
      const mineChance = centerBiome === 'shattered_crags' ? 0.14 : 0.035;
      if (mRoll < mineChance) {
        const qx = minTx + 8;
        const qy = minTy + 8;
        const clearOfTowns = !this.towns.some((t) => Math.hypot(t.tx - qx, t.ty - qy) < 26);
        if (clearOfTowns && this.stampQuarryMine(qx, qy, centerBiome === 'shattered_crags' ? 'Deepvein Mine' : 'Frontier Quarry', centerBiome === 'shattered_crags')) {
          const minerId = `npc_wild_miner_${cx}_${cy}`;
          if (!this.npcs.some((n) => n.id === minerId)) {
            const wildMiner: WorldNPC = {
              id: minerId,
              name: `Prospector ${this.generateVillagerName(cx, cy, 3).split(' ')[0]}`,
              roleTitle: centerBiome === 'shattered_crags' ? 'Deepvein Prospector' : 'Frontier Quarryman',
              x: qx * TILE_SIZE + 16,
              y: qy * TILE_SIZE + 16,
              spriteKey: 'artisan',
              persona: 'Breaks deep iron and silver seams out in the frontier wilds.',
              canTrade: true,
              canRecruit: false,
              recruited: false,
              faction: 'merchant',
              factionId: 'hearthwardens',
              occupation: 'miner',
              race: this.pickNpcRace(minerId, 'miner', 'hearthwardens'),
              workTx: qx,
              workTy: qy,
              homeTx: qx,
              homeTy: qy,
            };
            this.ensureNpcWalkable(wildMiner);
            this.npcs.push(wildMiner);
            newNpcs.push(wildMiner);
          }
        }
      } else if (centerBiome === 'blighted_ruins' && hash2D(cx, cy, this.seed + 6421) < 0.14) {
        const kx = minTx + 8;
        const ky = minTy + 8;
        const clearOfTowns = !this.towns.some((t) => Math.hypot(t.tx - kx, t.ty - ky) < 28);
        const clearOfKeeps = !this.necroKeeps.some((k) => Math.hypot(k.tx - kx, k.ty - ky) < 42);
        if (clearOfTowns && clearOfKeeps) {
          const keepTitles = ['Blightspire Keep', 'Obsidian Barrow', 'Duskwatch Coven', 'Morgrave Hold'];
          const kTitle = keepTitles[Math.abs(cx * 7 + cy * 13) % keepTitles.length];
          const kNpcs = this.stampAshenKeep(kx, ky, kTitle, `${cx}_${cy}`);
          newNpcs.push(...kNpcs);
        }
      }
    }

    this.populateChunkNodes(cx, cy);

    // Occasional frontier Dungeon Entrance portals in outer chunks
    if (!touchesOakhaven && !touchesGrimford && !touchesHearth) {
      const dRoll = hash2D(cx, cy, this.seed + 7177);
      if (dRoll < 0.09) {
        const dtx = minTx + 4 + Math.floor(hash2D(cx, cy, this.seed + 19) * 8);
        const dty = minTy + 4 + Math.floor(hash2D(cx, cy, this.seed + 37) * 8);
        const cur = this.getTileRawUnsafe(dtx, dty);
        if (cur !== 'water' && !cur.includes('wall') && cur !== 'stone_floor' && cur !== 'wood_floor') {
          this.removeNodesInRadius(dtx, dty, 2.2);
          this.writeTileRaw(dtx, dty, 'dungeon_entrance', 9999, 9999);
          this.writeTileRaw(dtx, dty + 1, 'torch_post', 55, 55);
        }
      }
    }

    // Reapply any user overrides that fall inside this newly generated chunk
    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = minTx + lx;
        const ty = minTy + ly;
        const ov = this.overrides.get(`${tx},${ty}`);
        if (ov) {
          this.writeTileRaw(tx, ty, ov.tile, ov.hp, ov.maxHp);
        }
      }
    }

    return newNpcs;
  }

  public ensureChunksAround(centerTx: number, centerTy: number, radiusChunks = 3): WorldNPC[] {
    const ccx = Math.floor(centerTx / CHUNK_SIZE);
    const ccy = Math.floor(centerTy / CHUNK_SIZE);
    const discoveredNpcs: WorldNPC[] = [];
    for (let dy = -radiusChunks; dy <= radiusChunks; dy++) {
      for (let dx = -radiusChunks; dx <= radiusChunks; dx++) {
        const added = this.generateChunk(ccx + dx, ccy + dy);
        if (added.length > 0) discoveredNpcs.push(...added);
      }
    }
    return discoveredNpcs;
  }

  public getTile(tx: number, ty: number): TileType {
    const ov = this.overrides.get(`${tx},${ty}`);
    if (ov) return ov.tile;
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkTiles.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed).tile;
  }

  public getBaseTile(tx: number, ty: number): TileType {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkBaseTiles.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed).tile;
  }

  public getBiome(tx: number, ty: number): BiomeType {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkBiomes.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed).biome;
  }

  public setTile(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    this.ensureChunkForTile(tx, ty);
    this.writeTileRaw(tx, ty, tile, hp, maxHp);
    const ov: TileOverride = { tx, ty, tile, hp, maxHp };
    this.overrides.set(`${tx},${ty}`, ov);
  }
}

export function createStarterColonist(npc: WorldNPC): Colonist {
  const role: ColonistRole =
    npc.id === 'npc_kael' || npc.spriteKey === 'vanguard'
      ? 'vanguard'
      : npc.id === 'npc_lyra' || npc.spriteKey === 'ranger'
        ? 'ranger'
        : npc.id === 'npc_vesper' || npc.spriteKey === 'acolyte'
          ? 'acolyte'
          : 'artisan';
  return {
    id: npc.id,
    name: npc.name,
    role,
    state: 'idle',
    x: npc.x,
    y: npc.y,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: role === 'vanguard' ? 140 : 100,
    maxHp: role === 'vanguard' ? 140 : 100,
    hunger: 85,
    stamina: 95,
    warmth: 90,
    morale: 80,
    attackCooldown: 0,
    hitFlash: 0,
    spriteKey: npc.spriteKey,
    race: npc.race,
    personality: npc.persona,
  };
}

export function isTileSolid(tile: TileType): boolean {
  return (
    tile === 'wood_wall' ||
    tile === 'wood_palisade' ||
    tile === 'stone_wall' ||
    tile === 'brick_wall' ||
    tile === 'wood_fence' ||
    tile === 'wood_roof' ||
    tile === 'stone_roof' ||
    tile === 'door' ||
    tile === 'gate_closed' ||
    tile === 'watchtower' ||
    tile === 'raven_coop' ||
    tile === 'forge' ||
    tile === 'anvil' ||
    tile === 'smelter' ||
    tile === 'bakery_oven' ||
    tile === 'mill' ||
    tile === 'guild_board' ||
    tile === 'alchemy_altar' ||
    tile === 'mirror' ||
    tile === 'beast_groomer' ||
    tile === 'deed_sign' ||
    tile === 'profession_sign' ||
    tile === 'bed' ||
    tile === 'wood_table' ||
    tile === 'chest' ||
    tile === 'dungeon_chest' ||
    tile === 'hearth' ||
    tile === 'campfire' ||
    tile === 'stronghold_banner' ||
    tile === 'candelabra' ||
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
    tile === 'butcher_block' ||
    tile === 'water'
  );
}

export function getBiomeLabel(biome: BiomeType): string {
  switch (biome) {
    case 'ashen_meadow':
      return 'Ashen Meadow';
    case 'gloomwood':
      return 'Gloomwood Forest';
    case 'shattered_crags':
      return 'Shattered Crags';
    case 'mire_marsh':
      return 'Mire & Marsh';
    case 'blighted_ruins':
      return 'Blighted Ruins';
  }
}

export type { WeatherType };

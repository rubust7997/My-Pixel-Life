import {
  BiomeType,
  Colonist,
  ColonistRole,
  CropPlot,
  CropType,
  FactionId,
  RaceId,
  RegionId,
  ResourceNode,
  ResourceQuality,
  SnowTileBackup,
  TileOverride,
  TileType,
  TownInfo,
  TreeSizeVariant,
  WeatherType,
  WorldMount,
  WorldNPC,
} from '../types/game';
import {
  getRegionDef,
  isInsideRegionBounds,
  REGION_DEFS,
  RegionSettlementSpec,
} from './regions';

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
  seed: number,
  regionId: RegionId = 'heartlands'
): { biome: BiomeType; tile: TileType } {
  const region = getRegionDef(regionId);
  if (!isInsideRegionBounds(tx, ty, regionId, 0) || !isInsideRegionBounds(tx, ty, regionId, 2)) {
    return {
      biome: regionId === 'ashen_marches' ? 'blighted_ruins' : regionId === 'thornmire_fen' ? 'mire_marsh' : 'shattered_crags',
      tile: 'stone_wall',
    };
  }

  const elev = fbm(tx * 0.055, ty * 0.055, seed);
  const moist = fbm(tx * 0.05 + 20, ty * 0.05 - 15, seed + 503);
  const blight = fbm(tx * 0.065 - 11, ty * 0.065 + 31, seed + 991);
  const riverSample = fbm(tx * 0.02 + 13, ty * 0.02 - 7, seed + 777);
  const detailNoise = smoothNoise(tx * 0.14, ty * 0.14, seed + 519);

  if (regionId === 'frostfang_reach') {
    let biome: BiomeType = 'shattered_crags';
    if (moist > 0.66 && elev < 0.52) biome = 'mire_marsh';
    else if (moist > 0.45 && elev <= 0.6) biome = 'gloomwood';
    else if (blight > 0.64 && elev > 0.52) biome = 'blighted_ruins';

    if (Math.abs(riverSample - 0.5) < 0.024) {
      return { biome, tile: elev > 0.58 ? 'ice_sheet' : 'water' };
    }
    if (biome === 'mire_marsh') {
      return { biome, tile: moist > 0.78 ? 'ice_sheet' : 'frost_marsh' };
    }
    if (biome === 'gloomwood') {
      return { biome, tile: elev > 0.48 || detailNoise > 0.45 ? 'snow_ground' : 'forest_floor' };
    }
    if (biome === 'blighted_ruins') {
      return { biome, tile: elev > 0.62 ? 'alpine_slate' : 'snow_ground' };
    }
    if (elev > 0.62) return { biome, tile: 'alpine_slate' };
    return { biome, tile: 'snow_ground' };
  }

  if (regionId === 'thornmire_fen') {
    let biome: BiomeType = 'mire_marsh';
    if (elev > 0.61) biome = 'shattered_crags';
    else if (blight > 0.58) biome = 'blighted_ruins';
    else if (elev > 0.48 && moist < 0.56) biome = 'gloomwood';
    else if (elev > 0.54 && moist < 0.42) biome = 'ashen_meadow';

    if (Math.abs(riverSample - 0.5) < 0.034) {
      return { biome, tile: 'water' };
    }
    if (biome === 'mire_marsh') {
      if (moist > 0.74) return { biome, tile: 'water' };
      return { biome, tile: detailNoise > 0.54 ? 'peat_bog' : 'marsh' };
    }
    if (biome === 'shattered_crags') return { biome, tile: 'moss_stone' };
    if (biome === 'blighted_ruins') return { biome, tile: 'ruin_floor' };
    if (biome === 'gloomwood') return { biome, tile: 'forest_floor' };
    return { biome, tile: detailNoise > 0.58 ? 'wildflower_turf' : 'grass' };
  }

  if (regionId === 'suncrest_highlands') {
    let biome: BiomeType = 'ashen_meadow';
    if (elev > 0.58) biome = 'shattered_crags';
    else if (moist > 0.68) biome = 'mire_marsh';
    else if (moist > 0.44 && elev > 0.42) biome = 'gloomwood';
    else if (blight > 0.66) biome = 'blighted_ruins';

    if (Math.abs(riverSample - 0.5) < 0.022) {
      return { biome, tile: 'water' };
    }
    if (biome === 'shattered_crags') return { biome, tile: 'limestone_ground' };
    if (biome === 'gloomwood') return { biome, tile: detailNoise > 0.55 ? 'amber_turf' : 'forest_floor' };
    if (biome === 'mire_marsh') return { biome, tile: moist > 0.78 ? 'water' : 'marsh' };
    if (biome === 'blighted_ruins') return { biome, tile: 'ruin_floor' };
    return { biome, tile: detailNoise > 0.62 ? 'wildflower_turf' : 'amber_turf' };
  }

  if (regionId === 'ashen_marches') {
    let biome: BiomeType = 'blighted_ruins';
    if (elev > 0.6) biome = 'shattered_crags';
    else if (moist > 0.58 && elev < 0.46) biome = 'gloomwood';
    else if (moist > 0.74) biome = 'mire_marsh';

    if (Math.abs(riverSample - 0.5) < 0.02) {
      return { biome, tile: 'water' };
    }
    if (biome === 'shattered_crags') return { biome, tile: 'basalt_ground' };
    if (biome === 'mire_marsh') return { biome, tile: 'peat_bog' };
    if (biome === 'gloomwood') return { biome, tile: detailNoise > 0.5 ? 'forest_floor' : 'ash_sand' };
    return { biome, tile: blight > 0.6 ? 'ruin_floor' : 'ash_sand' };
  }

  // Heartlands (preserves starter Oakhaven seed hydrology + enriches meadows with wildflowers)
  const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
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

  const isRiver = distCenter > 15 && Math.abs(riverSample - 0.5) < 0.025;
  if (isRiver) {
    return { biome, tile: 'water' };
  }

  if (biome === 'ashen_meadow') {
    return { biome, tile: distCenter > 8 && detailNoise > 0.57 ? 'wildflower_turf' : 'grass' };
  }
  if (biome === 'gloomwood') return { biome, tile: 'forest_floor' };
  if (biome === 'shattered_crags') return { biome, tile: 'stone_ground' };
  if (biome === 'mire_marsh') {
    return { biome, tile: moist > 0.74 && distCenter > 14 ? 'water' : 'marsh' };
  }
  return { biome, tile: 'ruin_floor' };
}

export function getSnowMappingForTile(tile: TileType, allowWaterFreeze = false): TileType | null {
  switch (tile) {
    case 'grass':
    case 'forest_floor':
    case 'wildflower_turf':
    case 'stone_ground':
    case 'alpine_slate':
    case 'moss_stone':
    case 'amber_turf':
    case 'limestone_ground':
      return 'snow_ground';
    case 'dirt_path':
    case 'cobble_path':
      return 'snow_path';
    case 'marsh':
    case 'peat_bog':
      return 'frost_marsh';
    case 'water':
      return allowWaterFreeze ? 'ice_sheet' : null;
    default:
      return null;
  }
}

export const HEAT_MELT_TILES = new Set<TileType>([
  'hearth',
  'campfire',
  'forge',
  'smelter',
  'bakery_oven',
  'torch_post',
  'iron_lantern',
  'candelabra',
]);

export class InfiniteWorldStore {
  public seed: number;
  public regionId: RegionId = 'heartlands';
  public overrides = new Map<string, TileOverride>();
  public snowTiles = new Map<string, { preTile: TileType; snowTile: TileType }>();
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
  public gates: Array<{
    id: string;
    tx: number;
    ty: number;
    targetRegionId: RegionId;
    targetGateId: string;
    label: string;
    cardinal: 'N' | 'S' | 'E' | 'W';
  }> = [];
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
    initialWorldDay = 1,
    regionId: RegionId = 'heartlands',
    snowPreTiles: SnowTileBackup[] = []
  ) {
    this.seed = seed;
    this.regionId = regionId;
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
    for (const sb of snowPreTiles || []) {
      if (sb && typeof sb.tx === 'number' && typeof sb.ty === 'number') {
        this.snowTiles.set(`${sb.tx},${sb.ty}`, {
          preTile: sb.tile,
          snowTile: sb.snowTile || 'snow_ground',
        });
      }
    }

    this.initBoundedRegionWorld();

    // Apply persisted tile overrides on top of generated chunks
    for (const ov of overrides) {
      if (!isInsideRegionBounds(ov.tx, ov.ty, this.regionId, 0)) continue;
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
    roadTile: TileType = 'cobble_path',
    width = 1
  ) {
    const steps = Math.max(1, Math.abs(x1 - x0) + Math.abs(y1 - y0));
    let lastTx = -999999;
    let lastTy = -999999;
    const majorX = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    const carveSingleTile = (rx: number, ry: number) => {
      if (Math.hypot(rx - HEARTH_TX, ry - HEARTH_TY) <= 3.2) return;
      if (!isInsideRegionBounds(rx, ry, this.regionId, 2)) return;
      this.ensureChunkExistsBare(Math.floor(rx / CHUNK_SIZE), Math.floor(ry / CHUNK_SIZE));
      const cur = this.getTileRawUnsafe(rx, ry);
      // Remove blocking node on road if present
      const node = this.nodeMap.get(`${rx},${ry}`);
      if (node) {
        this.nodeMap.delete(`${rx},${ry}`);
        const idx = this.nodes.indexOf(node);
        if (idx >= 0) this.nodes.splice(idx, 1);
      }
      if (
        cur === 'water' ||
        cur === 'marsh' ||
        cur === 'peat_bog' ||
        cur === 'frost_marsh' ||
        cur === 'ice_sheet'
      ) {
        this.writeBaseAndTileRaw(rx, ry, 'wood_bridge', 140, 140);
      } else if (
        cur === 'grass' ||
        cur === 'wildflower_turf' ||
        cur === 'forest_floor' ||
        cur === 'stone_ground' ||
        cur === 'ruin_floor' ||
        cur === 'dirt_path' ||
        cur === 'cobble_path' ||
        cur === 'snow_ground' ||
        cur === 'snow_path' ||
        cur === 'alpine_slate' ||
        cur === 'moss_stone' ||
        cur === 'amber_turf' ||
        cur === 'limestone_ground' ||
        cur === 'ash_sand' ||
        cur === 'basalt_ground'
      ) {
        this.writeBaseAndTileRaw(rx, ry, roadTile, 200, 200);
      }
    };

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
        carveSingleTile(rx, ry);
        if (width >= 2) {
          if (majorX) carveSingleTile(rx, ry + 1);
          else carveSingleTile(rx + 1, ry);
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

    this.removeNodesInRadius(lx, ly, 3.6);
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

    this.removeNodesInRadius(cx, cy, 32);

    // Regional architectural palette so every province's towns match its climate & materials accurately
    const isFrostfang = this.regionId === 'frostfang_reach';
    const isThornmire = this.regionId === 'thornmire_fen';
    const isSuncrest = this.regionId === 'suncrest_highlands';
    const isAshen = this.regionId === 'ashen_marches';

    const mainRoadTile: TileType = 'cobble_path';
    const sidePathTile: TileType = isFrostfang ? 'cobble_path' : 'dirt_path';
    const cottageWallTile: TileType = isFrostfang
      ? 'stone_wall'
      : isSuncrest || isAshen
        ? 'brick_wall'
        : 'wood_wall';
    const civicWallTile: TileType = isFrostfang || isAshen ? 'stone_wall' : isThornmire ? 'brick_wall' : 'wood_wall';
    const civicFloorTile: TileType = isFrostfang ? 'stone_floor' : 'wood_floor';
    const yardGroundTile: TileType = isFrostfang
      ? 'snow_ground'
      : isThornmire
        ? 'peat_bog'
        : isSuncrest
          ? 'amber_turf'
          : isAshen
            ? 'ash_sand'
            : 'grass';
    const perimeterWallTile: TileType =
      townKind === 'guild_citadel' || isFrostfang || isAshen
        ? 'stone_wall'
        : townKind === 'marsh_haven' || isSuncrest || isThornmire
          ? 'brick_wall'
          : 'wood_palisade';

    // 1. Clear central plaza & unobstructed street network leading to all 4 gates and inner districts
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, mainRoadTile, true);
      }
    }
    this.carveRoad(cx - 19, cy, cx + 18, cy, mainRoadTile);
    this.carveRoad(cx - 19, cy + 1, cx - 10, cy + 1, mainRoadTile);
    this.carveRoad(cx + 11, cy + 1, cx + 18, cy + 1, mainRoadTile);
    this.carveRoad(cx - 1, cy - 17, cx - 1, cy - 10, mainRoadTile);
    this.carveRoad(cx, cy - 17, cx, cy - 10, mainRoadTile);
    this.carveRoad(cx - 17, cy - 10, cx + 16, cy - 10, mainRoadTile);
    this.carveRoad(cx - 13, cy - 10, cx - 13, cy, mainRoadTile);
    this.carveRoad(cx - 4, cy - 10, cx - 4, cy, mainRoadTile);
    this.carveRoad(cx + 4, cy - 10, cx + 4, cy, mainRoadTile);
    this.carveRoad(cx + 11, cy - 10, cx + 11, cy, mainRoadTile);
    this.carveRoad(cx, cy + 2, cx, cy + 7, mainRoadTile);
    this.carveRoad(cx - 3, cy + 7, cx - 3, cy + 12, mainRoadTile);
    this.carveRoad(cx - 3, cy + 12, cx, cy + 12, mainRoadTile);
    this.carveRoad(cx, cy + 12, cx, cy + 20, mainRoadTile);
    this.carveRoad(cx - 1, cy + 12, cx - 1, cy + 20, mainRoadTile);
    // Route southern cross-street at cy+13 so shop signs & stalls at cy+14 sit cleanly along shop fronts without blocking the road
    this.carveRoad(cx - 14, cy, cx - 14, cy + 13, sidePathTile);
    this.carveRoad(cx + 11, cy, cx + 11, cy + 13, sidePathTile);
    this.carveRoad(cx - 14, cy + 13, cx + 11, cy + 13, mainRoadTile);

    // Plaza lanterns, Guild Board & warm Frostfang/Ashen brazier fire
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      this.safeWriteTownTile(cx + dx, cy + dy, 'torch_post', false, 55, 55);
    }
    if (isGuildTown) {
      this.safeWriteTownTile(cx, cy - 1, 'guild_board', false, 200, 200);
    } else if (isFrostfang || isAshen) {
      this.safeWriteTownTile(cx, cy - 1, 'campfire', false, 95, 95);
    } else {
      this.safeWriteTownTile(cx, cy - 1, 'torch_post', false, 55, 55);
    }
    this.safeWriteTownTile(cx - 2, cy - 1, 'market_stall', false, 120, 120);
    this.safeWriteTownTile(cx + 2, cy - 1, 'market_stall', false, 120, 120);
    this.safeWriteTownTile(cx - 2, cy + 1, 'oak_bench', false, 70, 70);
    // Dedicated settlement Raven & Pigeon Coop Tower beside central plaza & Elder Hall
    this.safeWriteTownTile(cx + 3, cy - 2, mainRoadTile, true);
    this.safeWriteTownTile(cx + 3, cy - 2, 'raven_coop', false, 130, 130);
    this.safeWriteTownTile(cx + 3, cy - 1, mainRoadTile, true);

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
    this.carveRoad(cx, cy - 3, cx, cy - 2, mainRoadTile);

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
    this.carveRoad(cx - 8, cy - 1, cx - 8, cy, mainRoadTile);

    // 4. Mill House & Granary (East of Hall with 1-tile lane gap at cx+4)
    this.stampBuilding(
      cx + 5,
      cy - 6,
      cx + 10,
      cy - 2,
      civicWallTile,
      civicFloorTile,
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
    this.carveRoad(cx + 7, cy - 1, cx + 7, cy, mainRoadTile);

    // 5. Small NPC House A (West Lane Cottage)
    this.stampBuilding(
      cx - 13,
      cy + 2,
      cx - 9,
      cy + 5,
      cottageWallTile,
      civicFloorTile,
      cx - 11,
      cy + 2,
      'cottage'
    );
    this.carveRoad(cx - 11, cy + 1, cx - 11, cy, sidePathTile);

    // 6. Small NPC House B (South-West Cottage)
    this.stampBuilding(
      cx - 7,
      cy + 3,
      cx - 3,
      cy + 6,
      cottageWallTile,
      civicFloorTile,
      cx - 5,
      cy + 3,
      'cottage'
    );
    this.carveRoad(cx - 11, cy + 1, cx - 5, cy + 1, sidePathTile);
    this.carveRoad(cx - 5, cy + 1, cx - 5, cy + 2, sidePathTile);
    this.carveRoad(cx - 5, cy + 2, cx, cy + 2, sidePathTile);

    // 7. Small NPC House C (Farmer's South Cottage)
    this.stampBuilding(
      cx - 2,
      cy + 8,
      cx + 2,
      cy + 11,
      cottageWallTile,
      civicFloorTile,
      cx,
      cy + 8,
      'cottage'
    );
    this.carveRoad(cx, cy + 7, cx + 3, cy + 7, sidePathTile);

    // 8. Fenced Village Animal Pen (South-West pasture below Cottage A lane)
    for (let py = 8; py <= 10; py++) {
      for (let px = -12; px <= -9; px++) {
        this.safeWriteTownTile(cx + px, cy + py, yardGroundTile, true);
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
    this.carveRoad(cx - 12, cy + 6, cx - 8, cy + 6, sidePathTile);
    this.carveRoad(cx - 8, cy + 1, cx - 8, cy + 6, sidePathTile);
    this.carveRoad(cx - 7, cy + 7, cx, cy + 7, sidePathTile);
    this.safeWriteTownTile(cx - 9, cy + 6, 'torch_post', false, 55, 55);

    // 9. Roofed Village Stables & Paddock (East-South of Main Road)
    for (let dy = 1; dy <= 3; dy++) {
      for (let dx = 5; dx <= 8; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, dy <= 2 ? 'wood_floor' : sidePathTile, true);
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

    // 10. Irrigated Village Farm Fields (Region-accurate crops & herb rows)
    this.carveRoad(cx + 3, cy + 2, cx + 3, cy + 9, sidePathTile);
    this.carveRoad(cx + 3, cy + 5, cx + 10, cy + 5, sidePathTile);
    this.carveRoad(cx, cy + 7, cx + 3, cy + 7, sidePathTile);

    const cropTypes: CropType[] = isFrostfang
      ? ['barley', 'cabbage', 'garlic', 'wheat', 'hops', 'chamomile']
      : isThornmire
        ? ['mandrake', 'nightshade', 'chamomile', 'garlic', 'flax', 'hops']
        : isSuncrest
          ? ['wheat', 'sunroot', 'hops', 'poppy', 'chamomile', 'barley']
          : isAshen
            ? ['nightshade', 'mandrake', 'garlic', 'poppy', 'barley', 'flax']
            : [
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

    // 11. Profession Signs marking village shops, workshops, stables & farmstead (never placed on roads)
    const signs: Array<{ tx: number; ty: number; title: string; profession: string }> = [
      { tx: cx - 7, ty: cy - 1, title: isFrostfang ? 'Runeforge Smithy' : 'Blacksmith & Forge', profession: 'Smithy' },
      { tx: cx + 8, ty: cy - 1, title: isSuncrest ? 'Terrace Mill & Bakery' : 'Mill House & Bakery', profession: 'Mill House' },
      { tx: cx + 2, ty: cy - 3, title: isThornmire ? 'Abbey Chapter Hall' : 'Elder Hall', profession: 'Steward' },
      { tx: cx - 3, ty: cy - 1, title: 'General Goods', profession: 'Trade Post' },
      { tx: cx + 2, ty: cy + 3, title: 'Village Stables', profession: 'Stables' },
      { tx: cx + 2, ty: cy + 6, title: isThornmire ? 'Herb & Reed Beds' : 'Town Farmstead', profession: 'Farmstead' },
    ];
    for (const sg of signs) {
      this.safeWriteTownTile(sg.tx, sg.ty, 'profession_sign', false, 75, 75);
      this.signLabels.set(`${sg.tx},${sg.ty}`, { title: sg.title, profession: sg.profession });
    }

    // 12. Expanded Perimeter Fortification Walls & 2-Tile Main Gates
    const wallTile: TileType = perimeterWallTile;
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
    if (isGuildTown || isAshen || isFrostfang) {
      this.safeWriteTownTile(cx + 18, cy - 17, 'watchtower', false, 220, 220);
      this.safeWriteTownTile(cx - 19, cy + 20, 'watchtower', false, 220, 220);
    }

    // 14. Exterior Lumber Camp outside the East Gate (when land permits)
    if (this.stampLumberCamp(cx + 23, cy - 5, isFrostfang ? 'Frostwood Yard' : isThornmire ? 'Cypress Yard' : 'Lumber Camp')) {
      this.carveRoad(cx + 20, cy, cx + 23, cy - 3, 'dirt_path');
    }

    // 15. Exterior Quarry / Mine outside the West Gate (when land permits)
    if (this.stampQuarryMine(cx - 25, cy - 5, townKind === 'guild_citadel' ? 'Citadel Quarry' : 'Ironstone Quarry', townKind === 'guild_citadel' || isAshen || isFrostfang)) {
      this.carveRoad(cx - 25, cy - 2, cx - 21, cy, 'dirt_path');
    }

    // 16. Interior Sawmill & Carpentry Workshop inside East Gate
    this.ensureChunkExistsBare(Math.floor((cx + 18) / CHUNK_SIZE), Math.floor((cy + 6) / CHUNK_SIZE));
    this.removeNodesInRadius(cx + 15, cy + 4, 3.6);
    this.stampBuilding(
      cx + 13,
      cy + 3,
      cx + 17,
      cy + 6,
      civicWallTile,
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
    this.carveRoad(cx + 15, cy, cx + 15, cy + 2, mainRoadTile);

    // 17. Interior Tannery & Weaver Shed inside West Gate
    this.ensureChunkExistsBare(Math.floor((cx - 19) / CHUNK_SIZE), Math.floor((cy + 6) / CHUNK_SIZE));
    this.removeNodesInRadius(cx - 17, cy + 4, 3.6);
    this.stampBuilding(
      cx - 19,
      cy + 3,
      cx - 15,
      cy + 6,
      cottageWallTile,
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
    this.carveRoad(cx - 17, cy + 1, cx - 17, cy + 2, mainRoadTile);

    // 18. Town Storehouse & Market Depot (door connects directly north to cy+13 street; signs/stalls on cy+14 apron)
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
    this.carveRoad(cx + 4, cy + 13, cx + 4, cy + 14, mainRoadTile);

    // 19. Apothecary & Infirmary (door connects directly north to cy+13 street; signs/benches on cy+14 apron)
    this.ensureChunkExistsBare(Math.floor((cx - 8) / CHUNK_SIZE), Math.floor((cy + 20) / CHUNK_SIZE));
    this.stampBuilding(
      cx - 8,
      cy + 15,
      cx - 3,
      cy + 18,
      isThornmire ? 'brick_wall' : 'stone_wall',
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
    this.signLabels.set(`${cx - 3},${cy + 14}`, { title: isThornmire ? 'Abbey Infirmary' : 'Apothecary & Infirmary', profession: 'Chirurgeon' });
    this.carveRoad(cx - 5, cy + 13, cx - 5, cy + 14, mainRoadTile);

    // 20. Town Butchery & Abattoir (door connects directly north to cy+13 street)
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
    this.carveRoad(cx - 11, cy + 13, cx - 11, cy + 14, mainRoadTile);

    // 21. Hunter's Post & Smoke Yard (Inside SE wall corner, south of cy+13 cross-street)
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
    this.carveRoad(cx + 10, cy + 13, cx + 10, cy + 14, sidePathTile);

    // 22. Fortified Tavern on the Northern Cross-Street inside walls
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
    this.signLabels.set(`${cx + 3},${cy - 11}`, {
      title: isFrostfang ? 'Hearthhorn Tavern' : isThornmire ? 'Lantern & Reed Inn' : 'Ember & Flagon Tavern',
      profession: 'Tavernkeeper',
    });
    this.carveRoad(cx + 5, cy - 11, cx + 5, cy - 10, mainRoadTile);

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
    this.signLabels.set(`${cx - 8},${cy - 11}`, {
      title: isSuncrest ? 'Goldpress Cidery' : 'Copper Kettle Brewery',
      profession: 'Brewer',
    });
    this.carveRoad(cx - 6, cy - 11, cx - 6, cy - 10, mainRoadTile);

    // 24. Meadow Apiary & Meadworks Yard inside SE walls south of Sawmill
    this.ensureChunkExistsBare(Math.floor((cx + 18) / CHUNK_SIZE), Math.floor((cy + 12) / CHUNK_SIZE));
    this.removeNodesInRadius(cx + 15, cy + 10, 3.6);
    for (let ay = 9; ay <= 12; ay++) {
      for (let ax = 13; ax <= 17; ax++) {
        this.safeWriteTownTile(cx + ax, cy + ay, yardGroundTile, true);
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
    this.carveRoad(cx + 11, cy + 8, cx + 15, cy + 8, sidePathTile);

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
            tile === 'peat_bog' ||
            tile === 'frost_marsh' ||
            tile === 'grass' ||
            tile === 'wildflower_turf' ||
            tile === 'forest_floor' ||
            tile === 'stone_ground' ||
            tile === 'ruin_floor' ||
            tile === 'dirt_path' ||
            tile === 'cobble_path' ||
            tile === 'wood_bridge' ||
            tile === 'snow_ground' ||
            tile === 'snow_path' ||
            tile === 'alpine_slate' ||
            tile === 'moss_stone' ||
            tile === 'amber_turf' ||
            tile === 'limestone_ground' ||
            tile === 'ash_sand' ||
            tile === 'basalt_ground';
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
        const { biome, tile } = computeBiomeAndBaseTile(tx, ty, this.seed, this.regionId);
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
    const regionBonus = Math.max(0, (getRegionDef(this.regionId).dangerTier - 1) * 0.045);
    const depthBonus = Math.min(0.14, dist / 900) + regionBonus;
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

  private rollTreeSizeVariant(tx: number, ty: number, biome: BiomeType): { sizeVariant: TreeSizeVariant; hpMult: number } {
    const r = hash2D(tx, ty, this.seed + 4129);
    const ancientBias = biome === 'gloomwood' || this.regionId === 'thornmire_fen' ? 0.05 : 0;
    if (r < 0.17) return { sizeVariant: 'sapling', hpMult: 0.65 };
    if (r < 0.61 - ancientBias) return { sizeVariant: 'standard', hpMult: 1.0 };
    if (r < 0.87 - ancientBias) return { sizeVariant: 'tall', hpMult: 1.35 };
    return { sizeVariant: 'ancient', hpMult: 1.85 };
  }

  private createNodeForTile(tx: number, ty: number, tile: TileType, biome: BiomeType): ResourceNode | null {
    if (!isInsideRegionBounds(tx, ty, this.regionId, 3)) return null;
    if (this.regionId === 'heartlands') {
      const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
      if (distCenter < 4.5) return null;
      if ((tx >= 39 && tx <= 43 && ty >= 58 && ty <= 62) || (tx >= 64 && tx <= 68 && ty >= 31 && ty <= 35)) {
        return null;
      }
    }
    if (
      this.gates.some((g) => Math.abs(tx - g.tx) <= 3 && Math.abs(ty - g.ty) <= 3) ||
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
    if (
      tile === 'water' ||
      tile === 'ice_sheet' ||
      tile === 'stone_floor' ||
      tile === 'wood_floor' ||
      tile === 'cobble_path' ||
      tile === 'dirt_path' ||
      tile === 'snow_path' ||
      tile === 'wood_bridge' ||
      tile === 'tilled_soil' ||
      tile === 'irrigated_trench' ||
      tile === 'trench' ||
      tile === 'region_gate' ||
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

    const nodeId = `n_${this.regionId}_${tx}_${ty}`;
    if (this.harvestedNodeIds.has(nodeId) || this.nodeMap.has(`${tx},${ty}`)) return null;
    const depletedUntil = this.depletedNodes.get(nodeId);
    if (depletedUntil !== undefined && depletedUntil > this.currentWorldDay) return null;

    // Never crowd road lanes or bridge aprons with bulky trees/boulders
    const isRoadOrGateTile = (t: TileType) =>
      t === 'cobble_path' ||
      t === 'dirt_path' ||
      t === 'snow_path' ||
      t === 'wood_bridge' ||
      t === 'region_gate' ||
      t === 'town_gate';
    const hasAdjacentRoad =
      isRoadOrGateTile(this.getTileRawUnsafe(tx - 1, ty)) ||
      isRoadOrGateTile(this.getTileRawUnsafe(tx + 1, ty)) ||
      isRoadOrGateTile(this.getTileRawUnsafe(tx, ty - 1)) ||
      isRoadOrGateTile(this.getTileRawUnsafe(tx, ty + 1));

    const roll = hash2D(tx, ty, this.seed + 881);
    const subRoll = hash2D(tx, ty, this.seed + 1429);
    const nearWater = tile === 'marsh' || tile === 'peat_bog' || tile === 'frost_marsh' || this.hasNearbyWater(tx, ty);
    const quality = this.rollNodeQuality(tx, ty);
    const hpMult = quality === 'pristine' ? 1.25 : quality === 'rich' ? 1.12 : quality === 'poor' ? 0.85 : 1;
    const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);

    const isTreeType = (type: ResourceNode['type']) =>
      type === 'oak_tree' ||
      type === 'pine_tree' ||
      type === 'ironwood_tree' ||
      type === 'marsh_willow' ||
      type === 'birch_tree' ||
      type === 'frost_cedar' ||
      type === 'cypress_tree' ||
      type === 'maple_tree' ||
      type === 'apple_tree' ||
      type === 'charred_oak';

    const makeNode = (type: ResourceNode['type'], baseHp: number): ResourceNode | null => {
      if (
        hasAdjacentRoad &&
        (isTreeType(type) ||
          type === 'stone_outcrop' ||
          type === 'copper_vein' ||
          type === 'iron_vein' ||
          type === 'silver_vein' ||
          type === 'runestone_vein' ||
          type === 'crypt_obelisk')
      ) {
        return null;
      }
      if (isTreeType(type)) {
        const size = this.rollTreeSizeVariant(tx, ty, biome);
        const hp = Math.max(18, Math.round(baseHp * hpMult * size.hpMult));
        return {
          id: nodeId,
          type,
          tx,
          ty,
          hp,
          maxHp: hp,
          biome,
          hitFlash: 0,
          quality,
          sizeVariant: size.sizeVariant,
        };
      }
      const hp = Math.round(baseHp * hpMult);
      return { id: nodeId, type, tx, ty, hp, maxHp: hp, biome, hitFlash: 0, quality };
    };

    if (this.regionId === 'frostfang_reach') {
      if (nearWater && roll < 0.036) return makeNode('clay_bank', 34);
      if (roll < 0.052) return subRoll < 0.6 ? makeNode('frost_cedar', 58) : makeNode('pine_tree', 55);
      if (roll < 0.072) return makeNode('birch_tree', 44);
      if (roll < 0.094) return makeNode('juniper_bush', 18);
      if (roll < 0.112) return makeNode('frostbloom_herb', 14);
      if (roll < 0.136) return makeNode('stone_outcrop', 60);
      if (roll < 0.158) return makeNode('iron_vein', 74);
      if (roll < 0.178) return makeNode('silver_vein', 86);
      if (roll < 0.190) return makeNode('runestone_vein', 92);
      if (roll < 0.200) return makeNode('glowcap_shroom', 16);
      return null;
    }

    if (this.regionId === 'thornmire_fen') {
      if (nearWater && roll < 0.048) {
        if (subRoll < 0.38) return makeNode('bog_lotus', 14);
        if (subRoll < 0.7) return makeNode('clay_bank', 34);
        return makeNode('marsh_willow', 44);
      }
      if (roll < 0.068) return subRoll < 0.58 ? makeNode('cypress_tree', 54) : makeNode('marsh_willow', 44);
      if (roll < 0.088) return makeNode('ironwood_tree', 72);
      if (roll < 0.114) return makeNode('mire_mushroom', 14);
      if (roll < 0.138) return makeNode('shadow_herb', 15);
      if (roll < 0.156) return makeNode('glowcap_shroom', 18);
      if (roll < 0.170) return makeNode('bog_lotus', 14);
      if (roll < 0.184) return makeNode('copper_vein', 56);
      return null;
    }

    if (this.regionId === 'suncrest_highlands') {
      if (nearWater && roll < 0.036) return makeNode('clay_bank', 34);
      if (roll < 0.046) return makeNode('maple_tree', 48);
      if (roll < 0.068) return makeNode('apple_tree', 44);
      if (roll < 0.088) return makeNode('birch_tree', 44);
      if (roll < 0.108) return makeNode('saffron_crocus', 14);
      if (roll < 0.126) return makeNode('sunleaf_herb', 14);
      if (roll < 0.144) return makeNode('berry_bush', 18);
      if (roll < 0.166) return makeNode('stone_outcrop', 56);
      if (roll < 0.186) return makeNode('copper_vein', 58);
      if (roll < 0.198) return makeNode('silver_vein', 84);
      return null;
    }

    if (this.regionId === 'ashen_marches') {
      if (roll < 0.044) return subRoll < 0.65 ? makeNode('charred_oak', 64) : makeNode('ironwood_tree', 74);
      if (roll < 0.068) return makeNode('ember_fern', 15);
      if (roll < 0.090) return makeNode('blood_thistle', 15);
      if (roll < 0.112) return makeNode('crypt_obelisk', 112);
      if (roll < 0.144) return makeNode('runestone_vein', 90);
      if (roll < 0.166) return makeNode('silver_vein', 86);
      if (roll < 0.186) return makeNode('iron_vein', 76);
      if (roll < 0.198) return makeNode('glowcap_shroom', 18);
      return null;
    }

    // Default: Ashen Heartlands
    if (nearWater && roll < 0.042) {
      return subRoll < 0.52 ? makeNode('clay_bank', 34) : makeNode('marsh_willow', 42);
    }

    if (biome === 'ashen_meadow') {
      if (roll < 0.046) return subRoll < 0.22 ? makeNode('apple_tree', 42) : subRoll < 0.5 ? makeNode('birch_tree', 44) : makeNode('oak_tree', 45);
      if (roll < 0.072) return makeNode('berry_bush', 18);
      if (roll < 0.090) return makeNode('sunleaf_herb', 14);
      if (roll < 0.110) return makeNode('stone_outcrop', 50);
      if (roll < 0.124) return makeNode('copper_vein', 56);
    } else if (biome === 'gloomwood') {
      if (roll < 0.115) return subRoll < 0.18 && distCenter > 22 ? makeNode('ironwood_tree', 72) : subRoll < 0.36 ? makeNode('birch_tree', 46) : makeNode('pine_tree', 55);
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
      const match = nodeId.match(/^n_(?:[a-z_]+_)?(-?\d+)_(-?\d+)$/);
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

  private ensureWaterfrontCove(cx: number, cy: number) {
    const minX = cx - 20;
    const maxX = cx + 19;
    const minY = cy - 18;
    const maxY = cy + 21;
    for (let wy = minY - 4; wy <= maxY + 4; wy++) {
      for (let wx = minX - 4; wx <= maxX + 4; wx++) {
        if (wx >= minX && wx <= maxX && wy >= minY && wy <= maxY) continue;
        if (this.getTileRawUnsafe(wx, wy) === 'water') return;
      }
    }
    // Carve natural shoreline lake south-east of east gate so fishery & fisherman always appear cleanly
    for (let wy = cy + 4; wy <= cy + 9; wy++) {
      for (let wx = maxX + 4; wx <= maxX + 9; wx++) {
        this.ensureChunkExistsBare(Math.floor(wx / CHUNK_SIZE), Math.floor(wy / CHUNK_SIZE));
        const inCore = wx >= maxX + 5 && wx <= maxX + 8 && wy >= cy + 5 && wy <= cy + 8;
        this.writeBaseAndTileRaw(wx, wy, inCore ? 'water' : 'marsh');
      }
    }
  }

  private stampCuratedSettlement(spec: RegionSettlementSpec, idx: number): WorldNPC[] {
    if (this.towns.some((t) => t.name === spec.name)) return [];
    const createdNpcs: WorldNPC[] = [];
    this.towns.push({ name: spec.name, tx: spec.tx, ty: spec.ty, kind: spec.kind });

    const cx0 = Math.floor((spec.tx - 26) / CHUNK_SIZE);
    const cy0 = Math.floor((spec.ty - 24) / CHUNK_SIZE);
    const cx1 = Math.floor((spec.tx + 26) / CHUNK_SIZE);
    const cy1 = Math.floor((spec.ty + 26) / CHUNK_SIZE);
    for (let chy = cy0; chy <= cy1; chy++) {
      for (let chx = cx0; chx <= cx1; chx++) {
        this.ensureChunkExistsBare(chx, chy);
      }
    }
    if (spec.waterfront) {
      this.ensureWaterfrontCove(spec.tx, spec.ty);
    }

    const factionId: FactionId =
      spec.kind === 'guild_citadel'
        ? 'guild'
        : this.regionId === 'ashen_marches'
          ? 'ashen_order'
          : 'hearthwardens';
    this.stampTownIntoLoadedChunks(spec.tx, spec.ty, spec.kind === 'guild_citadel', spec.kind, createdNpcs);

    const suffix = `${this.regionId}_${idx}`;
    const elderName =
      factionId === 'guild'
        ? `Captain ${spec.name.split(' ')[0]}`
        : factionId === 'ashen_order'
          ? `Archivist ${spec.name.split(' ')[0]}`
          : `Steward ${spec.name.split(' ')[0]}`;

    const addTownNpc = (npc: WorldNPC) => {
      if (!this.npcs.some((n) => n.id === npc.id)) {
        this.npcs.push(npc);
        createdNpcs.push(npc);
      }
    };

    addTownNpc({
      id: `npc_reg_trade_${suffix}`,
      name: elderName,
      roleTitle: `${spec.name} Elder & Quartermaster`,
      x: spec.tx * TILE_SIZE + 16,
      y: spec.ty * TILE_SIZE + 16,
      spriteKey: factionId === 'guild' ? 'guildmaster' : factionId === 'ashen_order' ? 'acolyte' : 'merchant',
      persona: `${spec.subtitle}. Protects ${spec.name} and tends civic justice.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: factionId === 'guild' ? 'guild' : 'merchant',
      factionId,
      occupation: 'elder',
      race: this.pickNpcRace(`npc_reg_trade_${suffix}`, 'elder', factionId),
      townName: spec.name,
      isElder: true,
      homeTx: spec.tx,
      homeTy: spec.ty - 3,
      homeDoorTx: spec.tx,
      homeDoorTy: spec.ty - 4,
      workTx: spec.tx,
      workTy: spec.ty - 3,
      workDoorTx: spec.tx,
      workDoorTy: spec.ty - 4,
    });

    addTownNpc({
      id: `npc_reg_smith_${suffix}`,
      name: `Smith ${this.generateVillagerName(spec.tx, spec.ty, 5).split(' ')[0]}`,
      roleTitle: `${spec.name} Blacksmith`,
      x: (spec.tx - 8) * TILE_SIZE + 16,
      y: (spec.ty - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Blacksmith of ${spec.name}, tending the forge and tempering arms.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'blacksmith',
      race: this.pickNpcRace(`npc_reg_smith_${suffix}`, 'blacksmith', factionId),
      townName: spec.name,
      workTx: spec.tx - 8,
      workTy: spec.ty - 1,
      workDoorTx: spec.tx - 8,
      workDoorTy: spec.ty - 2,
      homeTx: spec.tx - 11,
      homeTy: spec.ty + 1,
      homeDoorTx: spec.tx - 11,
      homeDoorTy: spec.ty + 2,
    });

    addTownNpc({
      id: `npc_reg_miller_${suffix}`,
      name: `Miller ${this.generateVillagerName(spec.tx, spec.ty, 6).split(' ')[0]}`,
      roleTitle: `${spec.name} Miller`,
      x: (spec.tx + 7) * TILE_SIZE + 16,
      y: (spec.ty - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Tends the Mill House and bakery oven in ${spec.name}.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'refugee',
      factionId,
      occupation: 'miller',
      race: this.pickNpcRace(`npc_reg_miller_${suffix}`, 'miller', factionId),
      townName: spec.name,
      workTx: spec.tx + 7,
      workTy: spec.ty - 1,
      workDoorTx: spec.tx + 7,
      workDoorTy: spec.ty - 2,
      homeTx: spec.tx - 5,
      homeTy: spec.ty + 2,
      homeDoorTx: spec.tx - 5,
      homeDoorTy: spec.ty + 3,
    });

    addTownNpc({
      id: `npc_reg_farmer_${suffix}`,
      name: `Farmer ${this.generateVillagerName(spec.tx, spec.ty, 7).split(' ')[0]}`,
      roleTitle: `${spec.name} Farmer`,
      x: (spec.tx + 6) * TILE_SIZE + 16,
      y: (spec.ty + 6) * TILE_SIZE + 16,
      spriteKey: 'farmer',
      persona: `Cultivates hardy regional plots within ${spec.name}'s walls.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'farmer',
      race: this.pickNpcRace(`npc_reg_farmer_${suffix}`, 'farmer', factionId),
      townName: spec.name,
      workTx: spec.tx + 6,
      workTy: spec.ty + 6,
      homeTx: spec.tx,
      homeTy: spec.ty + 7,
      homeDoorTx: spec.tx,
      homeDoorTy: spec.ty + 8,
    });

    const recId = `npc_reg_rec_${suffix}`;
    const recRole = idx % 2 === 0 ? 'vanguard' : 'ranger';
    addTownNpc({
      id: recId,
      name: recRole === 'vanguard' ? `Warden ${spec.name.slice(0, 5)}en` : `Tracker ${spec.name.slice(0, 4)}yn`,
      roleTitle: recRole === 'vanguard' ? `${spec.name} Guard` : `${spec.name} Scout`,
      x: (spec.tx - 2) * TILE_SIZE + 16,
      y: (spec.ty + 2) * TILE_SIZE + 16,
      spriteKey: recRole,
      persona: `Seasoned defender of ${spec.name} willing to rally under a worthy banner.`,
      canTrade: false,
      canRecruit: true,
      recruited: this.recruitedIds.has(recId),
      faction: 'refugee',
      factionId,
      occupation: 'guard',
      race: this.pickNpcRace(recId, 'guard', factionId),
      townName: spec.name,
    });

    addTownNpc({
      id: `npc_reg_stable_${suffix}`,
      name: `Ostler ${this.generateVillagerName(spec.tx, spec.ty, 3).split(' ')[0]}`,
      roleTitle: `${spec.name} Mount Vendor`,
      x: (spec.tx + 5) * TILE_SIZE + 16,
      y: (spec.ty + 2) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Stablemaster at ${spec.name} tending steeds and pack mules.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'stablemaster',
      factionId,
      occupation: 'stablemaster',
      race: this.pickNpcRace(`npc_reg_stable_${suffix}`, 'stablemaster', factionId),
      townName: spec.name,
      homeTx: spec.tx + 5,
      homeTy: spec.ty + 2,
    });

    addTownNpc({
      id: `npc_reg_carpenter_${suffix}`,
      name: `Carpenter ${this.generateVillagerName(spec.tx, spec.ty, 10).split(' ')[0]}`,
      roleTitle: `${spec.name} Master Carpenter`,
      x: (spec.tx + 15) * TILE_SIZE + 16,
      y: (spec.ty + 2) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Tends the Sawmill in ${spec.name}, cutting planks and mending palisades.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'carpenter',
      race: this.pickNpcRace(`npc_reg_carpenter_${suffix}`, 'carpenter', factionId),
      townName: spec.name,
      workTx: spec.tx + 15,
      workTy: spec.ty + 2,
      workDoorTx: spec.tx + 15,
      workDoorTy: spec.ty + 3,
      homeTx: spec.tx + 15,
      homeTy: spec.ty + 1,
    });

    addTownNpc({
      id: `npc_reg_tanner_${suffix}`,
      name: `Tanner ${this.generateVillagerName(spec.tx, spec.ty, 11).split(' ')[0]}`,
      roleTitle: `${spec.name} Tanner & Weaver`,
      x: (spec.tx - 17) * TILE_SIZE + 16,
      y: (spec.ty + 2) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Works hides and linen at ${spec.name} Tannery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'tanner',
      race: this.pickNpcRace(`npc_reg_tanner_${suffix}`, 'tanner', factionId),
      townName: spec.name,
      workTx: spec.tx - 17,
      workTy: spec.ty + 2,
      workDoorTx: spec.tx - 17,
      workDoorTy: spec.ty + 3,
      homeTx: spec.tx - 17,
      homeTy: spec.ty + 1,
    });

    addTownNpc({
      id: `npc_reg_merch_${suffix}`,
      name: `Factor ${this.generateVillagerName(spec.tx, spec.ty, 12).split(' ')[0]}`,
      roleTitle: `${spec.name} Storehouse Merchant`,
      x: (spec.tx + 4) * TILE_SIZE + 16,
      y: (spec.ty + 14) * TILE_SIZE + 16,
      spriteKey: 'merchant',
      persona: `Runs ${spec.name} Storehouse and market stall.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'merchant',
      race: this.pickNpcRace(`npc_reg_merch_${suffix}`, 'merchant', factionId),
      townName: spec.name,
      workTx: spec.tx + 4,
      workTy: spec.ty + 14,
      workDoorTx: spec.tx + 4,
      workDoorTy: spec.ty + 15,
      homeTx: spec.tx - 2,
      homeTy: spec.ty - 1,
    });

    addTownNpc({
      id: `npc_reg_doctor_${suffix}`,
      name: `Chirurgeon ${this.generateVillagerName(spec.tx, spec.ty, 13).split(' ')[0]}`,
      roleTitle: `${spec.name} Chirurgeon & Apothecary`,
      x: (spec.tx - 5) * TILE_SIZE + 16,
      y: (spec.ty + 14) * TILE_SIZE + 16,
      spriteKey: 'acolyte',
      persona: `Compounds healing draughts and frost tonics in ${spec.name} Infirmary.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'doctor',
      race: this.pickNpcRace(`npc_reg_doctor_${suffix}`, 'doctor', factionId),
      townName: spec.name,
      workTx: spec.tx - 5,
      workTy: spec.ty + 14,
      workDoorTx: spec.tx - 5,
      workDoorTy: spec.ty + 15,
      homeTx: spec.tx - 2,
      homeTy: spec.ty + 1,
    });

    addTownNpc({
      id: `npc_reg_butcher_${suffix}`,
      name: `Butcher ${this.generateVillagerName(spec.tx, spec.ty, 14).split(' ')[0]}`,
      roleTitle: `${spec.name} Butcher`,
      x: (spec.tx - 11) * TILE_SIZE + 16,
      y: (spec.ty + 14) * TILE_SIZE + 16,
      spriteKey: 'butcher',
      persona: `Cures smoked hams and sausages inside ${spec.name} Butchery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'butcher',
      race: this.pickNpcRace(`npc_reg_butcher_${suffix}`, 'butcher', factionId),
      townName: spec.name,
      workTx: spec.tx - 11,
      workTy: spec.ty + 14,
      workDoorTx: spec.tx - 11,
      workDoorTy: spec.ty + 15,
      homeTx: spec.tx - 11,
      homeTy: spec.ty + 14,
    });

    addTownNpc({
      id: `npc_reg_tavern_${suffix}`,
      name: `Barkeep ${this.generateVillagerName(spec.tx, spec.ty, 17).split(' ')[0]}`,
      roleTitle: `${spec.name} Tavernkeeper`,
      x: (spec.tx + 5) * TILE_SIZE + 16,
      y: (spec.ty - 11) * TILE_SIZE + 16,
      spriteKey: 'merchant',
      persona: `Keeps a warm fire and pours cordials inside ${spec.name} Tavern.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'tavernkeeper',
      race: this.pickNpcRace(`npc_reg_tavern_${suffix}`, 'tavernkeeper', factionId),
      townName: spec.name,
      workTx: spec.tx + 5,
      workTy: spec.ty - 11,
      workDoorTx: spec.tx + 5,
      workDoorTy: spec.ty - 12,
      homeTx: spec.tx + 5,
      homeTy: spec.ty - 11,
      homeDoorTx: spec.tx + 5,
      homeDoorTy: spec.ty - 12,
    });

    addTownNpc({
      id: `npc_reg_brewer_${suffix}`,
      name: `Brewer ${this.generateVillagerName(spec.tx, spec.ty, 18).split(' ')[0]}`,
      roleTitle: `${spec.name} Master Brewer`,
      x: (spec.tx - 6) * TILE_SIZE + 16,
      y: (spec.ty - 11) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Brews regional ales and cordials in ${spec.name} Brewery.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId,
      occupation: 'brewer',
      race: this.pickNpcRace(`npc_reg_brewer_${suffix}`, 'brewer', factionId),
      townName: spec.name,
      workTx: spec.tx - 6,
      workTy: spec.ty - 11,
      workDoorTx: spec.tx - 6,
      workDoorTy: spec.ty - 12,
      homeTx: spec.tx - 6,
      homeTy: spec.ty - 11,
      homeDoorTx: spec.tx - 6,
      homeDoorTy: spec.ty - 12,
    });

    return createdNpcs;
  }

  private connectSettlementHighway(
    a: { tx: number; ty: number },
    b: { tx: number; ty: number },
    roadTile: TileType = 'cobble_path',
    width = 2
  ) {
    const dx = b.tx - a.tx;
    const dy = b.ty - a.ty;
    let startX = a.tx;
    let startY = a.ty;
    let endX = b.tx;
    let endY = b.ty;
    if (Math.abs(dx) >= Math.abs(dy)) {
      startX = dx >= 0 ? a.tx + 20 : a.tx - 21;
      startY = a.ty;
      endX = dx >= 0 ? b.tx - 21 : b.tx + 20;
      endY = b.ty;
    } else {
      startX = a.tx;
      startY = dy >= 0 ? a.ty + 22 : a.ty - 19;
      endX = b.tx;
      endY = dy >= 0 ? b.ty - 19 : b.ty + 22;
    }
    this.carveRoad(startX, startY, endX, endY, roadTile, width);
  }

  private getGateRoadAnchorForTown(town: { tx: number; ty: number }, targetTx: number, targetTy: number) {
    const dx = targetTx - town.tx;
    const dy = targetTy - town.ty;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx >= 0 ? { tx: town.tx + 20, ty: town.ty } : { tx: town.tx - 21, ty: town.ty };
    }
    return dy >= 0 ? { tx: town.tx, ty: town.ty + 22 } : { tx: town.tx, ty: town.ty - 19 };
  }

  private stampRegionGates(hubTx: number, hubTy: number) {
    const region = getRegionDef(this.regionId);
    const hubTown = this.towns.find((t) => Math.abs(t.tx - hubTx) <= 2 && Math.abs(t.ty - hubTy) <= 2);
    for (const g of region.gates) {
      this.gates.push({ ...g });
      this.ensureChunkExistsBare(Math.floor((g.tx - 3) / CHUNK_SIZE), Math.floor((g.ty - 3) / CHUNK_SIZE));
      this.ensureChunkExistsBare(Math.floor((g.tx + 3) / CHUNK_SIZE), Math.floor((g.ty + 3) / CHUNK_SIZE));
      this.removeNodesInRadius(g.tx, g.ty, 4.2);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          this.safeWriteTownTile(g.tx + dx, g.ty + dy, 'cobble_path', true);
        }
      }
      this.safeWriteTownTile(g.tx, g.ty, 'region_gate', false, 9999, 9999);
      this.safeWriteTownTile(g.tx - 1, g.ty - 1, 'torch_post', false, 55, 55);
      this.safeWriteTownTile(g.tx + 1, g.ty - 1, 'torch_post', false, 55, 55);
      // Place gate signpost diagonally off the cardinal approach axes so no N/S/E/W road is obstructed
      this.safeWriteTownTile(g.tx + 2, g.ty - 1, 'profession_sign', false, 75, 75);
      this.signLabels.set(`${g.tx + 2},${g.ty - 1}`, {
        title: g.label,
        profession: `Waystone (${REGION_DEFS[g.targetRegionId].name})`,
      });
      const startPt = hubTown
        ? this.getGateRoadAnchorForTown(hubTown, g.tx, g.ty)
        : { tx: hubTx, ty: hubTy };
      this.carveRoad(startPt.tx, startPt.ty, g.tx, g.ty, 'dirt_path', 2);
    }
  }

  private initBoundedRegionWorld() {
    const region = getRegionDef(this.regionId);
    const bounds = region.bounds;
    const minCx = Math.floor(bounds.minTx / CHUNK_SIZE);
    const maxCx = Math.floor(bounds.maxTx / CHUNK_SIZE);
    const minCy = Math.floor(bounds.minTy / CHUNK_SIZE);
    const maxCy = Math.floor(bounds.maxTy / CHUNK_SIZE);

    if (this.regionId === 'heartlands') {
      // Preserve starter sanctuary & Oakhaven/Grimford NPCs cleanly
      this.initStarterSanctuary();
      // Ensure starter chunks around Hearth, Oakhaven, Grimford, and Briarbrook Mill
      this.ensureChunksAround(HEARTH_TX, HEARTH_TY, INITIAL_WORLD_PREGENERATE_RADIUS_CHUNKS);
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          this.generateChunk(cx, cy);
        }
      }
      // Stamp third Heartlands settlement: Briarbrook Mill (southern valley)
      const briar = region.settlements.find((s) => s.name === 'Briarbrook Mill');
      if (briar) {
        this.stampCuratedSettlement(briar, 2);
        this.carveRoad(HEARTH_TX, HEARTH_TY + 3, briar.tx, briar.ty - 19, 'cobble_path', 2);
      }
      this.stampRegionGates(HEARTH_TX, HEARTH_TY);
      return;
    }

    // Other 4 Curated Regions: Frostfang Reach, Thornmire Fen, Suncrest Highlands, Ashen Marches
    for (let i = 0; i < region.settlements.length; i++) {
      this.stampCuratedSettlement(region.settlements[i], i);
    }

    const primaryTown = region.settlements[0];
    const hubTx = primaryTown ? primaryTown.tx : region.defaultSpawn.tx;
    const hubTy = primaryTown ? primaryTown.ty : region.defaultSpawn.ty;

    // Connect settlements with wide scenic regional highways starting/ending cleanly outside town gates
    for (let i = 1; i < region.settlements.length; i++) {
      const anchor = primaryTown ?? region.settlements[i - 1];
      this.connectSettlementHighway(anchor, region.settlements[i], 'cobble_path', 2);
    }

    // Stamp curated landmarks (quarries, deep mines, keeps, crypts, lumber camps)
    for (let li = 0; li < region.landmarks.length; li++) {
      const lm = region.landmarks[li];
      const gateAnchor = primaryTown
        ? this.getGateRoadAnchorForTown(primaryTown, lm.tx, lm.ty)
        : { tx: hubTx, ty: hubTy };
      if (lm.kind === 'quarry') {
        const isDeep = region.dangerTier >= 3;
        if (this.stampQuarryMine(lm.tx, lm.ty, lm.name, isDeep)) {
          this.carveRoad(gateAnchor.tx, gateAnchor.ty, lm.tx, lm.ty + 2, 'dirt_path', 1);
          this.carveRoad(lm.tx, lm.ty + 2, lm.tx, lm.ty, 'cobble_path', 1);
          const minerId = `npc_lm_miner_${this.regionId}_${li}`;
          this.npcs.push({
            id: minerId,
            name: `Prospector ${this.generateVillagerName(lm.tx, lm.ty, li + 1).split(' ')[0]}`,
            roleTitle: `${lm.name} Foreman`,
            x: lm.tx * TILE_SIZE + 16,
            y: lm.ty * TILE_SIZE + 16,
            spriteKey: 'artisan',
            persona: `Works ${lm.name} extracting regional stone, silver, and iron seams.`,
            canTrade: true,
            canRecruit: false,
            recruited: false,
            faction: 'merchant',
            factionId: 'hearthwardens',
            occupation: 'miner',
            race: this.pickNpcRace(minerId, 'miner', 'hearthwardens'),
            workTx: lm.tx,
            workTy: lm.ty,
            homeTx: lm.tx,
            homeTy: lm.ty,
          });
        }
      } else if (lm.kind === 'lumber_camp') {
        if (this.stampLumberCamp(lm.tx, lm.ty, lm.name)) {
          this.carveRoad(gateAnchor.tx, gateAnchor.ty, lm.tx, lm.ty + 2, 'dirt_path', 1);
          this.carveRoad(lm.tx, lm.ty + 2, lm.tx, lm.ty + 1, 'dirt_path', 1);
        }
      } else if (lm.kind === 'keep' || lm.kind === 'coven') {
        this.stampAshenKeep(lm.tx, lm.ty, lm.name, `${this.regionId}_keep_${li}`);
      } else if (lm.kind === 'crypt') {
        this.ensureChunkExistsBare(Math.floor(lm.tx / CHUNK_SIZE), Math.floor(lm.ty / CHUNK_SIZE));
        this.removeNodesInRadius(lm.tx, lm.ty, 2.8);
        this.safeWriteTownTile(lm.tx, lm.ty, 'dungeon_entrance', false, 9999, 9999);
        this.safeWriteTownTile(lm.tx - 1, lm.ty, 'ruin_floor', true);
        this.safeWriteTownTile(lm.tx + 1, lm.ty, 'ruin_floor', true);
        this.safeWriteTownTile(lm.tx, lm.ty + 1, 'torch_post', false, 55, 55);
      }
    }

    this.stampRegionGates(hubTx, hubTy);

    // Populate all chunks cleanly inside the region bounds
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        this.generateChunk(cx, cy);
      }
    }
  }

  public generateChunk(cx: number, cy: number): WorldNPC[] {
    const key = this.getChunkKey(cx, cy);
    if (this.generatedChunks.has(key)) return [];
    this.generatedChunks.add(key);

    const bounds = getRegionDef(this.regionId).bounds;
    const minTx = cx * CHUNK_SIZE;
    const minTy = cy * CHUNK_SIZE;
    const maxTx = minTx + CHUNK_SIZE - 1;
    const maxTy = minTy + CHUNK_SIZE - 1;

    // Outside bounded region: fill solid mountain wall chunk without allocating villages/nodes
    if (
      maxTx < bounds.minTx ||
      minTx > bounds.maxTx ||
      maxTy < bounds.minTy ||
      minTy > bounds.maxTy
    ) {
      this.ensureChunkExistsBare(cx, cy);
      return [];
    }

    this.ensureChunkExistsBare(cx, cy);

    const newNpcs: WorldNPC[] = [];

    if (this.regionId === 'heartlands') {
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

      const cryptTx = 28;
      const cryptTy = 66;
      if (cryptTx >= minTx && cryptTx <= maxTx && cryptTy >= minTy && cryptTy <= maxTy) {
        this.removeNodesInRadius(cryptTx, cryptTy, 2.5);
        this.writeTileRaw(cryptTx, cryptTy, 'dungeon_entrance', 9999, 9999);
        this.writeTileRaw(cryptTx - 1, cryptTy, 'ruin_floor');
        this.writeTileRaw(cryptTx + 1, cryptTy, 'ruin_floor');
        this.writeTileRaw(cryptTx, cryptTy + 1, 'torch_post', 55, 55);
      }

      if (minTx <= 89 && maxTx >= 79 && minTy <= 23 && maxTy >= 13) {
        const keepNpcs = this.stampAshenKeep(84, 18, 'Cinderbarrow Keep', 'cinderbarrow');
        newNpcs.push(...keepNpcs);
        this.carveRoad(83, 24, 68, 33, 'dirt_path');
      }
    }

    this.populateChunkNodes(cx, cy);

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
    const bounds = getRegionDef(this.regionId).bounds;
    const minCx = Math.floor(bounds.minTx / CHUNK_SIZE);
    const maxCx = Math.floor(bounds.maxTx / CHUNK_SIZE);
    const minCy = Math.floor(bounds.minTy / CHUNK_SIZE);
    const maxCy = Math.floor(bounds.maxTy / CHUNK_SIZE);
    const ccx = Math.floor(centerTx / CHUNK_SIZE);
    const ccy = Math.floor(centerTy / CHUNK_SIZE);
    const discoveredNpcs: WorldNPC[] = [];
    for (let dy = -radiusChunks; dy <= radiusChunks; dy++) {
      for (let dx = -radiusChunks; dx <= radiusChunks; dx++) {
        const cx = ccx + dx;
        const cy = ccy + dy;
        if (cx < minCx || cx > maxCx || cy < minCy || cy > maxCy) continue;
        const added = this.generateChunk(cx, cy);
        if (added.length > 0) discoveredNpcs.push(...added);
      }
    }
    return discoveredNpcs;
  }

  public getTile(tx: number, ty: number): TileType {
    if (!isInsideRegionBounds(tx, ty, this.regionId, 0)) {
      return 'stone_wall';
    }
    const key = `${tx},${ty}`;
    const snow = this.snowTiles.get(key);
    if (snow) return snow.snowTile;
    const ov = this.overrides.get(key);
    if (ov) return ov.tile;
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkTiles.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed, this.regionId).tile;
  }

  public getPreSnowTile(tx: number, ty: number): TileType {
    const key = `${tx},${ty}`;
    const snow = this.snowTiles.get(key);
    if (snow) return snow.preTile;
    return this.getTile(tx, ty);
  }

  public isSnowCoveredTile(tx: number, ty: number): boolean {
    if (this.snowTiles.has(`${tx},${ty}`)) return true;
    const tile = this.getTile(tx, ty);
    return tile === 'snow_ground' || tile === 'snow_path' || tile === 'frost_marsh' || tile === 'ice_sheet';
  }

  public getSnowyTileCount(): number {
    return this.snowTiles.size;
  }

  public exportSnowPreTiles(): SnowTileBackup[] {
    const list: SnowTileBackup[] = [];
    for (const [key, entry] of this.snowTiles.entries()) {
      const [tx, ty] = key.split(',').map(Number);
      list.push({ tx, ty, tile: entry.preTile, snowTile: entry.snowTile });
    }
    return list;
  }

  public isNearHeatSource(tx: number, ty: number, radius = 3.5): boolean {
    const r = Math.ceil(radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.hypot(dx, dy) > radius) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        const ov = this.overrides.get(`${nx},${ny}`);
        const checkTile = ov ? ov.tile : this.getTileRawUnsafe(nx, ny);
        if (HEAT_MELT_TILES.has(checkTile)) return true;
      }
    }
    return false;
  }

  public applySnowAt(tx: number, ty: number, allowWaterFreeze = false): boolean {
    if (!isInsideRegionBounds(tx, ty, this.regionId, 2)) return false;
    const key = `${tx},${ty}`;
    if (this.snowTiles.has(key)) return false;
    if (this.isNearHeatSource(tx, ty, 3.6)) return false;
    const cur = this.getTile(tx, ty);
    const mapped = getSnowMappingForTile(cur, allowWaterFreeze);
    if (!mapped) return false;
    this.snowTiles.set(key, { preTile: cur, snowTile: mapped });
    return true;
  }

  public meltSnowAt(tx: number, ty: number): boolean {
    return this.snowTiles.delete(`${tx},${ty}`);
  }

  public tickSnowAndMelt(opts: {
    shouldAccumulate: boolean;
    shouldMelt: boolean;
    allowWaterFreeze?: boolean;
    accumulateCount?: number;
    meltCount?: number;
    centerTx?: number;
    centerTy?: number;
    rng?: () => number;
  }): { snowed: number; melted: number } {
    const rng = opts.rng ?? Math.random;
    let melted = 0;
    let snowed = 0;

    // 1. Always melt snow tiles that fall inside heat source radii (hearths, campfires, forges, ovens, torches)
    for (const key of Array.from(this.snowTiles.keys())) {
      const [tx, ty] = key.split(',').map(Number);
      if (this.isNearHeatSource(tx, ty, 3.6)) {
        if (this.snowTiles.delete(key)) melted += 1;
      }
    }

    // 2. When warm/rainy/thawing, steadily revert covered tiles to their exact pre-snow tile
    if (opts.shouldMelt && this.snowTiles.size > 0) {
      const meltCap = Math.min(this.snowTiles.size, opts.meltCount ?? 48);
      const keys = Array.from(this.snowTiles.keys());
      for (let i = 0; i < meltCap && keys.length > 0; i++) {
        const pickIdx = Math.floor(rng() * keys.length);
        const key = keys[pickIdx];
        keys.splice(pickIdx, 1);
        if (this.snowTiles.delete(key)) melted += 1;
      }
    }

    // 3. When snowing (frost_gale, winter, or alpine frostfang climate), deposit snow onto ground/path/marsh
    if (opts.shouldAccumulate) {
      const bounds = getRegionDef(this.regionId).bounds;
      const accCap = opts.accumulateCount ?? 42;
      const cx = opts.centerTx ?? Math.round((bounds.minTx + bounds.maxTx) / 2);
      const cy = opts.centerTy ?? Math.round((bounds.minTy + bounds.maxTy) / 2);
      for (let i = 0; i < accCap; i++) {
        const localPass = i < Math.floor(accCap * 0.65);
        const tx = localPass
          ? cx + Math.floor((rng() * 2 - 1) * 34)
          : bounds.minTx + 3 + Math.floor(rng() * Math.max(1, bounds.maxTx - bounds.minTx - 6));
        const ty = localPass
          ? cy + Math.floor((rng() * 2 - 1) * 34)
          : bounds.minTy + 3 + Math.floor(rng() * Math.max(1, bounds.maxTy - bounds.minTy - 6));
        if (this.applySnowAt(tx, ty, Boolean(opts.allowWaterFreeze))) {
          snowed += 1;
        }
      }
    }

    return { snowed, melted };
  }

  public getBaseTile(tx: number, ty: number): TileType {
    if (!isInsideRegionBounds(tx, ty, this.regionId, 0)) return 'stone_wall';
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkBaseTiles.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed, this.regionId).tile;
  }

  public getBiome(tx: number, ty: number): BiomeType {
    const { cx, cy, idx } = this.getTileChunkCoords(tx, ty);
    const arr = this.chunkBiomes.get(this.getChunkKey(cx, cy));
    if (arr) return arr[idx];
    return computeBiomeAndBaseTile(tx, ty, this.seed, this.regionId).biome;
  }

  public setTile(tx: number, ty: number, tile: TileType, hp?: number, maxHp?: number) {
    if (!isInsideRegionBounds(tx, ty, this.regionId, 2)) return;
    this.snowTiles.delete(`${tx},${ty}`);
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

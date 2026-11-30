import {
  BiomeType,
  Colonist,
  ColonistRole,
  CropPlot,
  CropType,
  FactionId,
  ResourceNode,
  TileOverride,
  TileType,
  TownInfo,
  WeatherType,
  WorldMount,
  WorldNPC,
} from '../types/game';

export const CHUNK_SIZE = 16;
export const REGION_SIZE = 48;
export const TILE_SIZE = 32;
export const HEARTH_TX = 48;
export const HEARTH_TY = 48;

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
  // Starter sanctuary & towns occupy rx in [0..1], ry in [0..1]
  if (rx >= 0 && rx <= 1 && ry >= 0 && ry <= 1) return null;

  const h = hash2D(rx, ry, seed + 4242);
  if (h > 0.72) return null; // ~72% of outer 48x48 regions contain a frontier village

  const offsetX = 12 + Math.floor(hash2D(rx, ry, seed + 111) * 24);
  const offsetY = 12 + Math.floor(hash2D(rx, ry, seed + 222) * 24);
  const cx = rx * REGION_SIZE + offsetX;
  const cy = ry * REGION_SIZE + offsetY;

  const nameIdx = Math.abs(Math.imul(rx, 31) + Math.imul(ry, 17) + seed) % VILLAGE_NAMES.length;
  const suffix = Math.abs(rx) + Math.abs(ry) > 3 ? ` (${rx >= 0 ? 'E' : 'W'}${Math.abs(rx)})` : '';
  const name = `${VILLAGE_NAMES[nameIdx]}${suffix}`;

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
  public buildingKinds = new Map<string, 'hall' | 'smithy' | 'millhouse' | 'cottage'>();
  private stampedTownCenters = new Set<string>();

  constructor(
    seed: number,
    overrides: TileOverride[] = [],
    harvestedNodeIds: string[] = [],
    recruitedIds: Set<string> = new Set()
  ) {
    this.seed = seed;
    this.recruitedIds = new Set(recruitedIds);
    for (const id of harvestedNodeIds) {
      this.harvestedNodeIds.add(id);
    }
    for (const ov of overrides) {
      this.overrides.set(`${ov.tx},${ov.ty}`, ov);
    }

    // Seed starter towns, Hearth, starter NPCs, and starter stables
    this.initStarterSanctuary();
    // Preload 7x7 chunks around Hearth
    this.ensureChunksAround(HEARTH_TX, HEARTH_TY, 3);
    // Apply persisted tile overrides on top of generated chunks
    for (const ov of overrides) {
      this.ensureChunkForTile(ov.tx, ov.ty);
      this.writeTileRaw(ov.tx, ov.ty, ov.tile, ov.hp, ov.maxHp);
    }
  }

  private initStarterSanctuary() {
    const oakhavenTx = 36;
    const oakhavenTy = 37;
    const grimfordTx = 68;
    const grimfordTy = 61;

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
        isElder: true,
        homeTx: oakhavenTx,
        homeTy: oakhavenTy - 3,
        homeDoorTx: oakhavenTx,
        homeDoorTy: oakhavenTy - 4,
      },
      {
        id: 'npc_oak_smith',
        name: 'Master Smith Halvar',
        roleTitle: 'Oakhaven Blacksmith',
        x: (oakhavenTx - 6) * TILE_SIZE + 16,
        y: (oakhavenTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Sweating over the Oakhaven Smithy forge, smelting iron and tempering blades.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'guild',
        occupation: 'blacksmith',
        workTx: oakhavenTx - 6,
        workTy: oakhavenTy - 1,
        workDoorTx: oakhavenTx - 6,
        workDoorTy: oakhavenTy - 2,
        homeTx: oakhavenTx - 10,
        homeTy: oakhavenTy + 1,
        homeDoorTx: oakhavenTx - 10,
        homeDoorTy: oakhavenTy + 2,
        homeBuildingId: 'oak_cottage_west',
      },
      {
        id: 'npc_oak_miller',
        name: 'Aldous Millhand',
        roleTitle: 'Oakhaven Miller',
        x: (oakhavenTx + 6) * TILE_SIZE + 16,
        y: (oakhavenTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Grain miller grinding fresh village wheat at Oakhaven Mill House.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: 'guild',
        occupation: 'miller',
        workTx: oakhavenTx + 6,
        workTy: oakhavenTy - 1,
        workDoorTx: oakhavenTx + 6,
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
        persona: 'Tends Oakhaven irrigated wheat and sunroot fields from dawn till dusk.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'farmer',
        workTx: oakhavenTx + 6,
        workTy: oakhavenTy + 6,
        homeTx: oakhavenTx - 1,
        homeTy: oakhavenTy + 6,
        homeDoorTx: oakhavenTx - 1,
        homeDoorTy: oakhavenTy + 7,
        homeBuildingId: 'oak_cottage_south',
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
        isElder: true,
        homeTx: grimfordTx,
        homeTy: grimfordTy - 3,
        homeDoorTx: grimfordTx,
        homeDoorTy: grimfordTy - 4,
      },
      {
        id: 'npc_grim_smith',
        name: 'Smith Orin',
        roleTitle: 'Grimford Blacksmith',
        x: (grimfordTx - 6) * TILE_SIZE + 16,
        y: (grimfordTy - 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Forges iron spades, nails, and halberds in the Grimford Smithy.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'blacksmith',
        workTx: grimfordTx - 6,
        workTy: grimfordTy - 1,
        workDoorTx: grimfordTx - 6,
        workDoorTy: grimfordTy - 2,
        homeTx: grimfordTx - 10,
        homeTy: grimfordTy + 1,
        homeDoorTx: grimfordTx - 10,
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
        persona: 'Cultivates Grimford irrigated wheat and nightshade rows beside the Mill House.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'merchant',
        factionId: 'hearthwardens',
        occupation: 'farmer',
        workTx: grimfordTx + 6,
        workTy: grimfordTy + 6,
        homeTx: grimfordTx - 1,
        homeTy: grimfordTy + 6,
        homeDoorTx: grimfordTx - 1,
        homeDoorTy: grimfordTy + 7,
        homeBuildingId: 'grim_cottage_south',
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
        homeTx: oakhavenTx - 2,
        homeTy: oakhavenTy + 2,
      },
      {
        id: 'npc_grim_vill_1',
        name: 'Tomas Wainwright',
        roleTitle: 'Grimford Villager',
        x: (grimfordTx - 3) * TILE_SIZE + 16,
        y: (grimfordTy + 2) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Wheelwright of Grimford Crossing looking for a sturdy home.',
        canTrade: false,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: 'hearthwardens',
        occupation: 'villager',
        homeTx: grimfordTx - 3,
        homeTy: grimfordTy + 2,
      }
    );

    // Ensure starter regions are marked initialized
    this.generatedRegions.add('0,0');
    this.generatedRegions.add('1,0');
    this.generatedRegions.add('0,1');
    this.generatedRegions.add('1,1');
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
    kind: 'hall' | 'smithy' | 'millhouse' | 'cottage',
    exteriorProps: Array<{ tx: number; ty: number; tile: TileType; hp?: number }> = []
  ) {
    const wallHp = wallTile === 'stone_wall' ? 240 : 110;
    const roofTile: TileType = wallTile === 'stone_wall' ? 'stone_roof' : 'wood_roof';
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

  private stampTownIntoLoadedChunks(
    cx: number,
    cy: number,
    isGuildTown: boolean
  ) {
    const tKey = `${cx},${cy}`;
    if (this.stampedTownCenters.has(tKey)) return;
    this.stampedTownCenters.add(tKey);

    this.removeNodesInRadius(cx, cy, 14.5);

    // 1. Clear central cobble plaza & main village roads
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, 'cobble_path', true);
      }
    }
    this.carveRoad(cx - 13, cy, cx + 12, cy, 'cobble_path');
    this.carveRoad(cx, cy - 10, cx, cy + 12, 'cobble_path');

    // Plaza lanterns & Guild Board
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      this.safeWriteTownTile(cx + dx, cy + dy, 'torch_post', false, 55, 55);
    }
    if (isGuildTown) {
      this.safeWriteTownTile(cx, cy - 1, 'guild_board', false, 200, 200);
    } else {
      this.safeWriteTownTile(cx, cy - 1, 'torch_post', false, 55, 55);
    }

    // 2. Village Hall / Elder's Manor (North of Plaza)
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

    // 3. Blacksmith Smithy (West of Plaza, North of West Road)
    this.stampBuilding(
      cx - 9,
      cy - 6,
      cx - 4,
      cy - 2,
      'stone_wall',
      'stone_floor',
      cx - 6,
      cy - 2,
      'smithy',
      [{ tx: cx - 7, ty: cy - 1, tile: 'torch_post', hp: 55 }]
    );
    this.carveRoad(cx - 6, cy - 1, cx - 6, cy, 'cobble_path');

    // 4. Mill House & Granary (East of Plaza, North of East Road)
    this.stampBuilding(
      cx + 4,
      cy - 6,
      cx + 9,
      cy - 2,
      'wood_wall',
      'wood_floor',
      cx + 6,
      cy - 2,
      'millhouse',
      [{ tx: cx + 5, ty: cy - 1, tile: 'torch_post', hp: 55 }]
    );
    this.carveRoad(cx + 6, cy - 1, cx + 6, cy, 'cobble_path');

    // 5. Small NPC House A (West Lane Cottage)
    this.stampBuilding(
      cx - 12,
      cy + 2,
      cx - 8,
      cy + 5,
      'wood_wall',
      'wood_floor',
      cx - 10,
      cy + 2,
      'cottage'
    );
    this.carveRoad(cx - 10, cy + 1, cx - 10, cy, 'dirt_path');

    // 6. Small NPC House B (South-West Cottage)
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
    this.carveRoad(cx - 10, cy + 1, cx - 5, cy + 1, 'dirt_path');
    this.carveRoad(cx - 5, cy + 1, cx - 5, cy + 2, 'dirt_path');
    this.carveRoad(cx - 5, cy + 2, cx, cy + 2, 'dirt_path');

    // 7. Small NPC House C (Farmer's South Cottage)
    this.stampBuilding(
      cx - 3,
      cy + 7,
      cx + 1,
      cy + 10,
      'wood_wall',
      'wood_floor',
      cx - 1,
      cy + 7,
      'cottage'
    );
    this.carveRoad(cx - 1, cy + 6, cx, cy + 6, 'dirt_path');

    // 8. Stables Paddock & Beast Groomer Post (East-South of Main Road)
    for (let dy = 1; dy <= 3; dy++) {
      for (let dx = 4; dx <= 8; dx++) {
        this.safeWriteTownTile(cx + dx, cy + dy, 'dirt_path', true);
      }
    }
    this.safeWriteTownTile(cx + 7, cy + 1, 'beast_groomer', false, 110, 110);
    this.safeWriteTownTile(cx + 4, cy + 1, 'torch_post', false, 55, 55);

    // 9. Irrigated Village Farm Fields (South-East Quadrant, connected to Stables, Cottage C & South Road)
    this.carveRoad(cx + 1, cy + 4, cx + 10, cy + 4, 'dirt_path');
    this.carveRoad(cx + 3, cy + 4, cx + 3, cy + 9, 'dirt_path');
    this.carveRoad(cx, cy + 6, cx + 3, cy + 6, 'dirt_path');

    const cropTypes: CropType[] = ['wheat', 'wheat', 'sunroot', 'wheat', 'nightshade', 'wheat'];
    for (let fx = 4; fx <= 9; fx++) {
      const tx = cx + fx;
      // Central irrigation canal across the field
      this.safeWriteTownTile(tx, cy + 6, 'irrigated_trench', true);

      // Farm rows north & south of the irrigation canal
      for (const fy of [5, 7, 8]) {
        const ty = cy + fy;
        this.safeWriteTownTile(tx, ty, 'tilled_soil', true);
        const key = `${tx},${ty}`;
        const h = hash2D(tx, ty, this.seed + 515);
        // Leave ~25% tilled plots unplanted so village farmers visibly plant seeds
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
    this.safeWriteTownTile(cx + 3, cy + 4, 'torch_post', false, 55, 55);

    // 10. Road Watchtowers
    this.safeWriteTownTile(cx - 2, cy - 9, 'watchtower', false, 200, 200);
    this.safeWriteTownTile(cx + 2, cy + 11, 'watchtower', false, 200, 200);
    if (isGuildTown) {
      this.safeWriteTownTile(cx - 11, cy - 1, 'watchtower', false, 220, 220);
      this.safeWriteTownTile(cx + 11, cy - 1, 'watchtower', false, 220, 220);
    }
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

  private populateChunkNodes(cx: number, cy: number) {
    const key = this.getChunkKey(cx, cy);
    const biomes = this.chunkBiomes.get(key);
    const tiles = this.chunkTiles.get(key);
    if (!biomes || !tiles) return;

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const tx = cx * CHUNK_SIZE + lx;
        const ty = cy * CHUNK_SIZE + ly;
        const distCenter = Math.hypot(tx - HEARTH_TX, ty - HEARTH_TY);
        if (distCenter < 4.5) continue;
        if (this.towns.some((t) => Math.abs(tx - t.tx) <= 13 && Math.abs(ty - t.ty) <= 12)) {
          continue;
        }

        const idx = ly * CHUNK_SIZE + lx;
        const tile = tiles[idx];
        const biome = biomes[idx];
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
          tile === 'door' ||
          tile === 'hearth' ||
          tile === 'torch_post' ||
          tile === 'forge' ||
          tile === 'anvil' ||
          tile === 'smelter' ||
          tile === 'mill' ||
          tile === 'guild_board' ||
          tile === 'bedroll' ||
          tile === 'mirror' ||
          tile === 'beast_groomer' ||
          tile === 'watchtower' ||
          tile === 'chest' ||
          tile === 'stronghold_banner'
        ) {
          continue;
        }

        const nodeId = `n_${tx}_${ty}`;
        if (this.harvestedNodeIds.has(nodeId) || this.nodeMap.has(`${tx},${ty}`)) continue;

        const roll = hash2D(tx, ty, this.seed + 881);
        let node: ResourceNode | null = null;

        if (biome === 'ashen_meadow') {
          if (roll < 0.062) node = { id: nodeId, type: 'oak_tree', tx, ty, hp: 45, maxHp: 45, biome, hitFlash: 0 };
          else if (roll < 0.092) node = { id: nodeId, type: 'berry_bush', tx, ty, hp: 18, maxHp: 18, biome, hitFlash: 0 };
          else if (roll < 0.112) node = { id: nodeId, type: 'stone_outcrop', tx, ty, hp: 50, maxHp: 50, biome, hitFlash: 0 };
        } else if (biome === 'gloomwood') {
          if (roll < 0.135) node = { id: nodeId, type: 'pine_tree', tx, ty, hp: 55, maxHp: 55, biome, hitFlash: 0 };
          else if (roll < 0.165) node = { id: nodeId, type: 'shadow_herb', tx, ty, hp: 15, maxHp: 15, biome, hitFlash: 0 };
        } else if (biome === 'shattered_crags') {
          if (roll < 0.095) node = { id: nodeId, type: 'stone_outcrop', tx, ty, hp: 60, maxHp: 60, biome, hitFlash: 0 };
          else if (roll < 0.15) node = { id: nodeId, type: 'iron_vein', tx, ty, hp: 75, maxHp: 75, biome, hitFlash: 0 };
          else if (roll < 0.172) node = { id: nodeId, type: 'runestone_vein', tx, ty, hp: 90, maxHp: 90, biome, hitFlash: 0 };
        } else if (biome === 'mire_marsh') {
          if (roll < 0.06) node = { id: nodeId, type: 'shadow_herb', tx, ty, hp: 15, maxHp: 15, biome, hitFlash: 0 };
          else if (roll < 0.09) node = { id: nodeId, type: 'pine_tree', tx, ty, hp: 50, maxHp: 50, biome, hitFlash: 0 };
        } else if (biome === 'blighted_ruins') {
          if (roll < 0.042) node = { id: nodeId, type: 'crypt_obelisk', tx, ty, hp: 110, maxHp: 110, biome, hitFlash: 0 };
          else if (roll < 0.078) node = { id: nodeId, type: 'runestone_vein', tx, ty, hp: 90, maxHp: 90, biome, hitFlash: 0 };
        }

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

    this.towns.push({ name: bp.name, tx: bp.cx, ty: bp.cy, kind: bp.kind });
    this.stampTownIntoLoadedChunks(bp.cx, bp.cy, bp.kind === 'guild_citadel');

    const createdNpcs: WorldNPC[] = [];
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
      isElder: true,
      homeTx: bp.cx,
      homeTy: bp.cy - 3,
      homeDoorTx: bp.cx,
      homeDoorTy: bp.cy - 4,
    };
    this.npcs.push(trader);
    createdNpcs.push(trader);

    const smithNpc: WorldNPC = {
      id: `npc_v_smith_${suffix}`,
      name: `Smith ${this.generateVillagerName(rx, ry, 5).split(' ')[0]}`,
      roleTitle: `${bp.name} Blacksmith`,
      x: (bp.cx - 6) * TILE_SIZE + 16,
      y: (bp.cy - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Blacksmith of ${bp.name}, working the smelter, forge, and anvil.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'blacksmith',
      workTx: bp.cx - 6,
      workTy: bp.cy - 1,
      workDoorTx: bp.cx - 6,
      workDoorTy: bp.cy - 2,
      homeTx: bp.cx - 10,
      homeTy: bp.cy + 1,
      homeDoorTx: bp.cx - 10,
      homeDoorTy: bp.cy + 2,
      homeBuildingId: `v_cottage_a_${suffix}`,
    };
    this.npcs.push(smithNpc);
    createdNpcs.push(smithNpc);

    const millerNpc: WorldNPC = {
      id: `npc_v_miller_${suffix}`,
      name: `Miller ${this.generateVillagerName(rx, ry, 6).split(' ')[0]}`,
      roleTitle: `${bp.name} Miller`,
      x: (bp.cx + 6) * TILE_SIZE + 16,
      y: (bp.cy - 1) * TILE_SIZE + 16,
      spriteKey: 'artisan',
      persona: `Tends the Mill House and grinds grain brought from the ${bp.name} fields.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'refugee',
      factionId: bp.factionId,
      occupation: 'miller',
      workTx: bp.cx + 6,
      workTy: bp.cy - 1,
      workDoorTx: bp.cx + 6,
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
      persona: `Plants seeds, irrigates furrows, and harvests wheat in ${bp.name}.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: 'merchant',
      factionId: bp.factionId,
      occupation: 'farmer',
      workTx: bp.cx + 6,
      workTy: bp.cy + 6,
      homeTx: bp.cx - 1,
      homeTy: bp.cy + 6,
      homeDoorTx: bp.cx - 1,
      homeDoorTy: bp.cy + 7,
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
      homeTx: bp.cx - 3,
      homeTy: bp.cy + 1,
    };
    this.npcs.push(villager);
    createdNpcs.push(villager);

    // Connect outward frontier roads from village gates toward neighboring regions
    this.carveRoad(bp.cx - 28, bp.cy, bp.cx - 13, bp.cy, 'dirt_path');
    this.carveRoad(bp.cx + 12, bp.cy, bp.cx + 28, bp.cy, 'dirt_path');
    this.carveRoad(bp.cx, bp.cy - 24, bp.cx, bp.cy - 10, 'dirt_path');
    this.carveRoad(bp.cx, bp.cy + 12, bp.cx, bp.cy + 26, 'dirt_path');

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

    // Starter region features (stamped safely whenever touching chunks intersect)
    const touchesStarter = cx >= 1 && cx <= 5 && cy >= 1 && cy <= 5;
    if (touchesStarter) {
      if (minTx <= 48 && maxTx >= 22 && minTy <= 50 && maxTy >= 26) {
        this.stampTownIntoLoadedChunks(36, 37, true);
      }
      if (minTx <= 80 && maxTx >= 54 && minTy <= 74 && maxTy >= 50) {
        this.stampTownIntoLoadedChunks(68, 61, false);
      }
      // Hearth + connecting roads to Oakhaven, Grimford, and Sunken Crypt
      if (minTx <= HEARTH_TX + 3 && maxTx >= HEARTH_TX - 3 && minTy <= HEARTH_TY + 3 && maxTy >= HEARTH_TY - 3) {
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
        this.carveRoad(HEARTH_TX - 2, HEARTH_TY - 2, 36, 37 + 12, 'cobble_path');
        this.carveRoad(HEARTH_TX + 2, HEARTH_TY + 2, 68 - 13, 61, 'cobble_path');
        this.carveRoad(36, 37 + 12, 30, 58, 'dirt_path');
      }
      // Guaranteed starter Sunken Crypt entrance southwest of Hearth
      const cryptTx = 30;
      const cryptTy = 59;
      if (cryptTx >= minTx && cryptTx <= maxTx && cryptTy >= minTy && cryptTy <= maxTy) {
        this.removeNodesInRadius(cryptTx, cryptTy, 2.5);
        this.writeTileRaw(cryptTx, cryptTy, 'dungeon_entrance', 9999, 9999);
        this.writeTileRaw(cryptTx - 1, cryptTy, 'ruin_floor');
        this.writeTileRaw(cryptTx + 1, cryptTy, 'ruin_floor');
        this.writeTileRaw(cryptTx, cryptTy + 1, 'torch_post', 55, 55);
      }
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

    this.populateChunkNodes(cx, cy);

    // Occasional frontier Dungeon Entrance portals in outer chunks
    if (!touchesStarter) {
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
    personality: npc.persona,
  };
}

export function isTileSolid(tile: TileType): boolean {
  return (
    tile === 'wood_wall' ||
    tile === 'stone_wall' ||
    tile === 'wood_roof' ||
    tile === 'stone_roof' ||
    tile === 'door' ||
    tile === 'gate_closed' ||
    tile === 'watchtower' ||
    tile === 'forge' ||
    tile === 'anvil' ||
    tile === 'smelter' ||
    tile === 'mill' ||
    tile === 'guild_board' ||
    tile === 'alchemy_altar' ||
    tile === 'mirror' ||
    tile === 'beast_groomer' ||
    tile === 'deed_sign' ||
    tile === 'chest' ||
    tile === 'dungeon_chest' ||
    tile === 'hearth' ||
    tile === 'stronghold_banner' ||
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

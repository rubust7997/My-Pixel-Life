import {
  BiomeType,
  Colonist,
  ColonistRole,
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
    const grimfordTx = 63;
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
      },
      {
        id: 'npc_thorne',
        name: 'Guildmaster Thorne',
        roleTitle: 'Adventurers Guild Commander',
        x: oakhavenTx * TILE_SIZE + 16,
        y: oakhavenTy * TILE_SIZE + 16,
        spriteKey: 'guildmaster',
        persona: 'Veteran commander of Oakhaven Guildhall issuing bounties, faction ranks, and relics.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'guild',
        factionId: 'guild',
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
      },
      {
        id: 'npc_vesper',
        name: 'Brother Vesper',
        roleTitle: 'Ashen Scholar',
        x: grimfordTx * TILE_SIZE + 16,
        y: grimfordTy * TILE_SIZE + 16,
        spriteKey: 'acolyte',
        persona: 'An arcane mystic studying necromancer curses and runestone wards in Grimford.',
        canTrade: false,
        canRecruit: true,
        recruited: this.recruitedIds.has('npc_vesper'),
        faction: 'hermit',
        factionId: 'ashen_order',
      },
      {
        id: 'npc_bran_stable',
        name: 'Stablemaster Bran',
        roleTitle: 'Oakhaven Mount Vendor',
        x: (oakhavenTx + 5) * TILE_SIZE + 16,
        y: (oakhavenTy + 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Hardened horse breeder selling Ashwood Steeds, Armored Warhorses, and Shadow Worgs at Oakhaven Stables.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: 'guild',
      },
      {
        id: 'npc_mara_stable',
        name: 'Ostler Mara',
        roleTitle: 'Grimford Mount Vendor',
        x: (grimfordTx + 5) * TILE_SIZE + 16,
        y: (grimfordTy + 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: 'Frontier ostler tending war-mounts and swift steeds outside Grimford Crossing.',
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: 'hearthwardens',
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

  private stampTownIntoLoadedChunks(
    cx: number,
    cy: number,
    isGuildTown: boolean
  ) {
    this.removeNodesInRadius(cx, cy, 7.5);

    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        this.ensureChunkExistsBare(Math.floor(tx / CHUNK_SIZE), Math.floor(ty / CHUNK_SIZE));
        const isEdge = Math.abs(dx) === 5 || Math.abs(dy) === 5;
        const isGate = (dx === 0 && Math.abs(dy) === 5) || (dy === 0 && Math.abs(dx) === 5);

        if (isGate) {
          this.writeTileRaw(tx, ty, 'gate_open', 130, 130);
        } else if (isEdge) {
          this.writeTileRaw(tx, ty, isGuildTown ? 'stone_wall' : 'wood_wall', isGuildTown ? 240 : 100, isGuildTown ? 240 : 100);
        } else {
          this.writeBaseAndTileRaw(tx, ty, 'stone_floor');
        }
      }
    }

    for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      this.writeTileRaw(cx + dx, cy + dy, 'torch_post', 55, 55);
    }

    for (let dy = -3; dy <= -1; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        this.writeTileRaw(cx + dx, cy + dy, 'wood_floor');
      }
    }

    if (isGuildTown) {
      this.writeTileRaw(cx, cy - 2, 'guild_board', 200, 200);
      this.writeTileRaw(cx - 2, cy - 2, 'smelter', 180, 180);
      this.writeTileRaw(cx + 2, cy - 2, 'forge', 160, 160);
      this.writeTileRaw(cx - 2, cy + 1, 'anvil', 180, 180);
      this.writeTileRaw(cx + 2, cy + 1, 'mill', 160, 160);
      this.writeTileRaw(cx - 2, cy + 3, 'bedroll', 50, 50);
      this.writeTileRaw(cx + 2, cy + 3, 'watchtower', 190, 190);
    } else {
      this.writeTileRaw(cx - 2, cy - 2, 'smelter', 180, 180);
      this.writeTileRaw(cx + 2, cy - 2, 'anvil', 180, 180);
      this.writeTileRaw(cx - 2, cy + 2, 'mill', 160, 160);
      this.writeTileRaw(cx + 2, cy + 2, 'watchtower', 190, 190);
      this.writeTileRaw(cx, cy, 'torch_post', 55, 55);
    }

    // Additional corner watchtowers for guild citadels (fortified villages)
    if (isGuildTown) {
      this.writeTileRaw(cx - 5, cy - 5, 'watchtower', 220, 220);
      this.writeTileRaw(cx + 5, cy + 5, 'watchtower', 220, 220);
    }

    // East Gate Stables Paddock
    for (let dy = -1; dy <= 2; dy++) {
      for (let dx = 5; dx <= 7; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        this.ensureChunkExistsBare(Math.floor(tx / CHUNK_SIZE), Math.floor(ty / CHUNK_SIZE));
        this.writeBaseAndTileRaw(tx, ty, 'stone_floor');
      }
    }
    this.writeTileRaw(cx + 6, cy - 1, 'torch_post', 55, 55);

    // Cobble approach roads extending past gates with automatic Timber Bridges over rivers
    const dirs = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [ddx, ddy] of dirs) {
      for (let step = 6; step <= 11; step++) {
        const rtx = cx + ddx * step;
        const rty = cy + ddy * step;
        this.ensureChunkExistsBare(Math.floor(rtx / CHUNK_SIZE), Math.floor(rty / CHUNK_SIZE));
        const cur = this.getTileRawUnsafe(rtx, rty);
        if (cur === 'water' || cur === 'marsh') {
          this.writeTileRaw(rtx, rty, 'wood_bridge', 140, 140);
        } else if (cur === 'grass' || cur === 'forest_floor' || cur === 'stone_ground' || cur === 'ruin_floor') {
          this.writeTileRaw(rtx, rty, 'cobble_path', 200, 200);
        }
      }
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
          tile.includes('wall') ||
          tile.includes('gate') ||
          tile === 'hearth' ||
          tile === 'torch_post'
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
      roleTitle: `${bp.name} Quartermaster`,
      x: bp.cx * TILE_SIZE + 16,
      y: bp.cy * TILE_SIZE + 16,
      spriteKey: bp.factionId === 'guild' ? 'guildmaster' : bp.factionId === 'ashen_order' ? 'acolyte' : 'merchant',
      persona: `Protector and quartermaster of ${bp.name}, tending the perimeter against roaming undead.`,
      canTrade: true,
      canRecruit: false,
      recruited: false,
      faction: bp.factionId === 'guild' ? 'guild' : 'merchant',
      factionId: bp.factionId,
      isElder: true,
      homeTx: bp.cx,
      homeTy: bp.cy,
    };
    this.npcs.push(trader);
    createdNpcs.push(trader);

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
    };
    this.npcs.push(recruit);
    createdNpcs.push(recruit);

    if (bp.hasStable) {
      const stableNpc: WorldNPC = {
        id: `npc_v_stable_${suffix}`,
        name: `Ostler ${bp.name.slice(0, 5)}`,
        roleTitle: `${bp.name} Mount Vendor`,
        x: (bp.cx + 5) * TILE_SIZE + 16,
        y: (bp.cy + 1) * TILE_SIZE + 16,
        spriteKey: 'artisan',
        persona: `Stablemaster at ${bp.name} raising warhorses and dark-forest mounts.`,
        canTrade: true,
        canRecruit: false,
        recruited: false,
        faction: 'stablemaster',
        factionId: bp.factionId,
        homeTx: bp.cx + 5,
        homeTy: bp.cy + 1,
      };
      this.npcs.push(stableNpc);
      createdNpcs.push(stableNpc);
    }

    // Add a village elder villager NPC for atmosphere
    const villagerCount = 2 + Math.floor(hash2D(rx, ry, this.seed + 777) * 3);
    for (let v = 0; v < villagerCount; v++) {
      const angle = (v / villagerCount) * Math.PI * 2;
      const vDist = 3 + Math.floor(hash2D(rx, ry, this.seed + v * 13) * 3);
      const vx = bp.cx + Math.round(Math.cos(angle) * vDist);
      const vy = bp.cy + Math.round(Math.sin(angle) * vDist);
      const villager: WorldNPC = {
        id: `npc_v_vill_${suffix}_${v}`,
        name: this.generateVillagerName(rx, ry, v),
        roleTitle: `${bp.name} Villager`,
        x: vx * TILE_SIZE + 16,
        y: vy * TILE_SIZE + 16,
        spriteKey: ['merchant', 'artisan', 'ranger'][v % 3],
        persona: `A resident of ${bp.name}, going about their daily life.`,
        canTrade: false,
        canRecruit: false,
        recruited: false,
        faction: 'refugee',
        factionId: bp.factionId,
        homeTx: vx,
        homeTy: vy,
      };
      this.npcs.push(villager);
      createdNpcs.push(villager);
    }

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
    const touchesStarter = cx >= 1 && cx <= 4 && cy >= 1 && cy <= 4;
    if (touchesStarter) {
      if (minTx <= 43 && maxTx >= 29 && minTy <= 44 && maxTy >= 30) {
        this.stampTownIntoLoadedChunks(36, 37, true);
      }
      if (minTx <= 70 && maxTx >= 56 && minTy <= 68 && maxTy >= 54) {
        this.stampTownIntoLoadedChunks(63, 61, false);
      }
      // Hearth + cobble road to Oakhaven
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
      }
      for (let step = 0; step <= 14; step++) {
        const rx = Math.round(HEARTH_TX + ((36 - HEARTH_TX) * step) / 14);
        const ry = Math.round(HEARTH_TY + ((37 - HEARTH_TY) * step) / 14);
        if (rx >= minTx && rx <= maxTx && ry >= minTy && ry <= maxTy) {
          const cur = this.getTileRawUnsafe(rx, ry);
          if (cur !== 'water' && !cur.includes('wall') && !cur.includes('gate') && cur !== 'hearth') {
            this.writeTileRaw(rx, ry, 'cobble_path', 200, 200);
          }
        }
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
    tile === 'gate_closed' ||
    tile === 'watchtower' ||
    tile === 'forge' ||
    tile === 'anvil' ||
    tile === 'smelter' ||
    tile === 'mill' ||
    tile === 'guild_board' ||
    tile === 'alchemy_altar' ||
    tile === 'hearth' ||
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

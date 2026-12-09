import { RegionId, TileType, WeatherType } from '../types/game';
import { getRegionDef, isInsideRegionBounds } from './regions';
import { getMonsterSettlementForRegion } from './isekaiSaga';

export type ElevationLevel = 0 | 1 | 2;
export type CliffDir = 'N' | 'S' | 'E' | 'W';

export interface FlattenZone {
  tx: number;
  ty: number;
  flatRadius: number;
  falloffRadius: number;
}

export interface ProvinceCliffPalette {
  turfBase: string;
  turfMid: string;
  turfHi: string;
  turfShadow: string;
  rimOutline: string;
  rockHi: string;
  rockMid: string;
  rockDark: string;
  rockCrack: string;
  rockBase: string;
  screeLight: string;
  screeDark: string;
  accentA: string;
  accentB: string;
  accentKind: 'vines' | 'icicles' | 'moss' | 'strata' | 'magma';
  sunLift1: string;
  sunLift2: string;
  waterShallow: string;
  waterFoam: string;
  waterDeep: string;
  bankTop: string;
  bankMid: string;
  bankDark: string;
  waterfallCore: string;
  waterfallHi: string;
  waterfallFoam: string;
  stairTop: string;
  stairMid: string;
  stairShadow: string;
  stairRail: string;
  stairRailHi: string;
}

const TILE_PX = 32;

function terrainHash(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = terrainHash(ix, iy, seed);
  const b = terrainHash(ix + 1, iy, seed);
  const c = terrainHash(ix, iy + 1, seed);
  const d = terrainHash(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function terrainFbm(x: number, y: number, seed: number): number {
  let val = 0;
  let amp = 0.54;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < 3; i++) {
    val += amp * valueNoise(x * freq, y * freq, seed + i * 131);
    norm += amp;
    freq *= 1.95;
    amp *= 0.46;
  }
  return val / norm;
}

const REGION_ELEV_CONFIG: Record<
  RegionId,
  { freq: number; tier1: number; tier2: number; ridgeWeight: number; seedSalt: number }
> = {
  heartlands: { freq: 0.046, tier1: 0.54, tier2: 0.68, ridgeWeight: 0.16, seedSalt: 4109 },
  frostfang_reach: { freq: 0.048, tier1: 0.49, tier2: 0.63, ridgeWeight: 0.24, seedSalt: 8231 },
  thornmire_fen: { freq: 0.044, tier1: 0.58, tier2: 0.72, ridgeWeight: 0.1, seedSalt: 12497 },
  suncrest_highlands: { freq: 0.042, tier1: 0.47, tier2: 0.61, ridgeWeight: 0.22, seedSalt: 16823 },
  ashen_marches: { freq: 0.049, tier1: 0.5, tier2: 0.64, ridgeWeight: 0.26, seedSalt: 21107 },
};

/**
 * Natural overworld ground and road tiles across all five provinces that form
 * terraced hills, plateaus, and carved staircases.
 */
const NATURAL_ELEVATABLE_TILES = new Set<TileType>([
  'grass',
  'wildflower_turf',
  'forest_floor',
  'dirt_path',
  'cobble_path',
  'stone_ground',
  'ruin_floor',
  'snow_ground',
  'snow_path',
  'alpine_slate',
  'moss_stone',
  'amber_turf',
  'limestone_ground',
  'ash_sand',
  'basalt_ground',
]);

/**
 * Walkable ground-level tiles (natural terrain plus flat player-built floors,
 * farmland, mats, open gates, and low non-blocking fixtures) that render cliff
 * rims and carved stone stairways instead of suppressing them like tall walls.
 */
const WALKABLE_SURFACE_TILES = new Set<TileType>([
  ...NATURAL_ELEVATABLE_TILES,
  'tilled_soil',
  'wood_floor',
  'stone_floor',
  'woven_rug',
  'rush_mat',
  'pelt_mat',
  'bedroll',
  'hunting_trap',
  'torch_post',
  'pen_gate',
  'town_gate',
  'gate_open',
  'stairs_up',
  'stairs_down',
  'dock_plank',
]);

const ROAD_TILES = new Set<TileType>(['dirt_path', 'cobble_path', 'snow_path']);

/**
 * Hydrological, wetland, and monumental portal tiles that always sit in the
 * flat lowland basin (elevation 0). Player-built structures/campfires on a
 * plateau keep their plateau height instead of carving sunken craters.
 */
const LOWLAND_FORCED_TILES = new Set<TileType>([
  'water',
  'deep_ocean',
  'ice_sheet',
  'marsh',
  'frost_marsh',
  'peat_bog',
  'wood_bridge',
  'dock_plank',
  'mooring_post',
  'trench',
  'irrigated_trench',
  'region_gate',
  'hearth',
  'dungeon_entrance',
]);

export function isTileElevatable(tile: TileType): boolean {
  return NATURAL_ELEVATABLE_TILES.has(tile);
}

/**
 * Shared single source of truth used by stair placement, cliff rendering, and
 * floating stair indicators so logic and visible stair sprites stay in 100% parity.
 */
export function canRenderCliffOnTile(tile: TileType): boolean {
  return WALKABLE_SURFACE_TILES.has(tile);
}

function isWalkableLowLanding(tile: TileType): boolean {
  if (isWaterOrIce(tile) || tile === 'hearth') return false;
  return WALKABLE_SURFACE_TILES.has(tile) || LOWLAND_FORCED_TILES.has(tile);
}

export function isLowlandForcedTile(tile: TileType): boolean {
  return LOWLAND_FORCED_TILES.has(tile);
}

export function isRoadTile(tile: TileType): boolean {
  return ROAD_TILES.has(tile);
}

/**
 * Builds deterministic lowland valley zones around every settlement, landmark,
 * and regional waystone gate so villages sit naturally in scenic hill-ringed basins.
 */
export function buildRegionFlattenZones(regionId: RegionId): FlattenZone[] {
  const region = getRegionDef(regionId);
  const zones: FlattenZone[] = [];

  for (const s of region.settlements) {
    const flatRadius = s.kind === 'guild_citadel' ? 27 : 22;
    zones.push({ tx: s.tx, ty: s.ty, flatRadius, falloffRadius: 6 });
  }
  for (const lm of region.landmarks) {
    let flatRadius = 10;
    if (lm.kind === 'hearth') flatRadius = 11;
    else if (lm.kind === 'quarry') flatRadius = 13;
    else if (lm.kind === 'keep') flatRadius = 14;
    else if (lm.kind === 'crypt') flatRadius = 9;
    zones.push({ tx: lm.tx, ty: lm.ty, flatRadius, falloffRadius: 5 });
  }
  for (const g of region.gates) {
    zones.push({ tx: g.tx, ty: g.ty, flatRadius: 8, falloffRadius: 4 });
  }
  const warren = getMonsterSettlementForRegion(regionId);
  if (warren) {
    zones.push({ tx: warren.tx, ty: warren.ty, flatRadius: 13, falloffRadius: 5 });
  }
  return zones;
}

/**
 * Computes raw quantized Final Fantasy hill elevation (0, 1, or 2) before
 * cellular speck smoothing and live tile-type flattening.
 */
export function computeRawElevation(
  tx: number,
  ty: number,
  seed: number,
  regionId: RegionId,
  flattenZones: readonly FlattenZone[]
): ElevationLevel {
  if (!isInsideRegionBounds(tx, ty, regionId, 3)) return 0;

  let damp = 1;
  for (let i = 0; i < flattenZones.length; i++) {
    const z = flattenZones[i];
    const dx = tx - z.tx;
    const dy = ty - z.ty;
    const maxR = z.flatRadius + z.falloffRadius;
    if (dx > maxR || dx < -maxR || dy > maxR || dy < -maxR) continue;
    const dist = Math.hypot(dx, dy);
    if (dist <= z.flatRadius) return 0;
    if (dist < maxR) {
      const t = (dist - z.flatRadius) / z.falloffRadius;
      const smooth = t * t * (3 - 2 * t);
      if (smooth < damp) damp = smooth;
    }
  }

  const cfg = REGION_ELEV_CONFIG[regionId] ?? REGION_ELEV_CONFIG.heartlands;
  // Slightly warp coordinates for winding, organic SNES ridge contours
  const warpX = (valueNoise(tx * 0.025 + 11.3, ty * 0.025 - 7.1, seed + cfg.seedSalt + 17) - 0.5) * 6.5;
  const warpY = (valueNoise(tx * 0.025 - 5.7, ty * 0.025 + 13.9, seed + cfg.seedSalt + 53) - 0.5) * 6.5;

  const base = terrainFbm((tx + warpX) * cfg.freq, (ty + warpY) * cfg.freq, seed + cfg.seedSalt);
  const ridgeRaw = terrainFbm((tx - warpY * 0.5) * cfg.freq * 0.85, (ty + warpX * 0.5) * cfg.freq * 0.85, seed + cfg.seedSalt + 311);
  const ridge = 1 - Math.abs(ridgeRaw * 2 - 1);
  const h = (base * (1 - cfg.ridgeWeight) + ridge * cfg.ridgeWeight) * damp;

  if (h >= cfg.tier2) return 2;
  if (h >= cfg.tier1) return 1;
  return 0;
}

/**
 * Generates a 16x16 chunk's smoothed terrain elevation array using an 18x18 padded
 * sample and a 1-pass orthogonal cellular filter to eliminate ugly 1x1 noise specks.
 */
export function buildSmoothedChunkElevation(
  cx: number,
  cy: number,
  chunkSize: number,
  seed: number,
  regionId: RegionId,
  flattenZones: readonly FlattenZone[]
): Uint8Array {
  const pad = 2;
  const span = chunkSize + pad * 2;
  const originTx = cx * chunkSize - pad;
  const originTy = cy * chunkSize - pad;

  const gridA = new Uint8Array(span * span);
  for (let y = 0; y < span; y++) {
    const ty = originTy + y;
    const row = y * span;
    for (let x = 0; x < span; x++) {
      gridA[row + x] = computeRawElevation(originTx + x, ty, seed, regionId, flattenZones);
    }
  }

  // Pass 1: Remove isolated 1-tile spikes & fill tiny 1-tile potholes for rounded plateaus
  const gridB = new Uint8Array(span * span);
  for (let y = 1; y < span - 1; y++) {
    const row = y * span;
    for (let x = 1; x < span - 1; x++) {
      const c = gridA[row + x];
      const n = gridA[row - span + x];
      const s = gridA[row + span + x];
      const w = gridA[row + x - 1];
      const e = gridA[row + x + 1];

      let out = c;
      if (c > 0) {
        const ge = (n >= c ? 1 : 0) + (s >= c ? 1 : 0) + (w >= c ? 1 : 0) + (e >= c ? 1 : 0);
        if (ge < 2) {
          out = (c - 1) as ElevationLevel;
        }
      }
      if (out < 2) {
        const gt = (n > out ? 1 : 0) + (s > out ? 1 : 0) + (w > out ? 1 : 0) + (e > out ? 1 : 0);
        if (gt >= 3) {
          out = (out + 1) as ElevationLevel;
        }
      }
      gridB[row + x] = out;
    }
  }

  // Pass 2: Prevent jarring 2-tile vertical pinches on single-tile necks inside output chunk
  const result = new Uint8Array(chunkSize * chunkSize);
  for (let ly = 0; ly < chunkSize; ly++) {
    const sy = ly + pad;
    const sRow = sy * span;
    const outRow = ly * chunkSize;
    for (let lx = 0; lx < chunkSize; lx++) {
      const sx = lx + pad;
      let c = gridB[sRow + sx];
      if (c > 0) {
        const n = gridB[sRow - span + sx];
        const s = gridB[sRow + span + sx];
        const w = gridB[sRow + sx - 1];
        const e = gridB[sRow + sx + 1];
        const sameOrHigher = (n >= c ? 1 : 0) + (s >= c ? 1 : 0) + (w >= c ? 1 : 0) + (e >= c ? 1 : 0);
        if (sameOrHigher <= 1) c = Math.max(0, c - 1);
      }
      result[outRow + lx] = c;
    }
  }
  return result;
}

function isWaterOrIce(tile: TileType): boolean {
  return tile === 'water' || tile === 'deep_ocean' || tile === 'ice_sheet';
}

function getDirOffset(dir: CliffDir): [number, number] {
  if (dir === 'N') return [0, -1];
  if (dir === 'S') return [0, 1];
  if (dir === 'W') return [-1, 0];
  return [1, 0];
}

/**
 * Checks whether an elevated tile `(tx, ty)` has a walkable carved stairway
 * exiting in cardinal direction `dir` down to a lower adjacent tile.
 * Used identically by BOTH the cliff renderer AND movement collision so
 * visual stairs and physical passability match 100%.
 */
export function hasStairOnEdge(
  tx: number,
  ty: number,
  dir: CliffDir,
  getElev: (x: number, y: number) => ElevationLevel,
  getTile: (x: number, y: number) => TileType,
  seed = 1337
): boolean {
  const e = getElev(tx, ty);
  if (e === 0) return false;

  const [dx, dy] = getDirOffset(dir);
  const nx = tx + dx;
  const ny = ty + dy;
  const eN = getElev(nx, ny);
  if (eN >= e) return false;

  const lowTile = getTile(nx, ny);
  if (!isWalkableLowLanding(lowTile)) return false;

  const highTile = getTile(tx, ty);
  if (!canRenderCliffOnTile(highTile)) return false;

  // Any road crossing a terrace edge automatically carves a stairway ramp
  if (isRoadTile(highTile) || isRoadTile(lowTile)) {
    return true;
  }

  // Natural carved stone staircases only bridge clean 1-tier drops
  if (eN !== e - 1) return false;

  const isCleanDrop = (cx: number, cy: number): boolean =>
    getElev(cx, cy) === e &&
    getElev(cx + dx, cy + dy) === e - 1 &&
    canRenderCliffOnTile(getTile(cx, cy)) &&
    isWalkableLowLanding(getTile(cx + dx, cy + dy));

  if (dir === 'S') {
    // Periodic 2-tile-wide south staircases along broad cliff spans
    const band = Math.floor(tx / 9);
    const bandHash = terrainHash(band, Math.floor(ty / 5), seed + 9013);
    const slotStart = band * 9 + 1 + Math.floor(bandHash * 6);
    if (tx === slotStart || tx === slotStart + 1) {
      const partnerTx = tx === slotStart ? tx + 1 : tx - 1;
      if (isCleanDrop(partnerTx, ty)) return true;
    }

    // Small-hill guarantee: any short contiguous south cliff span (<= 8 tiles)
    // gets a centered staircase so no isolated hilltop is ever unreachable.
    let left = tx;
    let stepsL = 0;
    while (stepsL < 9 && isCleanDrop(left - 1, ty)) {
      left--;
      stepsL++;
    }
    let right = tx;
    let stepsR = 0;
    while (stepsR < 9 && isCleanDrop(right + 1, ty)) {
      right++;
      stepsR++;
    }
    const spanLen = right - left + 1;
    if (spanLen <= 8) {
      const mid = left + Math.floor((spanLen - 1) / 2);
      if (spanLen <= 2) return tx === mid;
      return tx === mid || tx === mid + 1;
    }
    return false;
  }

  if (dir === 'N') {
    // Periodic 2-tile-wide north ridge staircases on straight back rims
    const band = Math.floor(tx / 11);
    const bandHash = terrainHash(band, Math.floor(ty / 5), seed + 14107);
    const slotStart = band * 11 + 2 + Math.floor(bandHash * 6);
    if (tx === slotStart || tx === slotStart + 1) {
      const partnerTx = tx === slotStart ? tx + 1 : tx - 1;
      if (isCleanDrop(partnerTx, ty) && getElev(tx - 1, ty) === e && getElev(tx + 1, ty) === e) {
        return true;
      }
      if (
        isCleanDrop(partnerTx, ty) &&
        getElev(Math.min(tx, partnerTx) - 1, ty) === e &&
        getElev(Math.max(tx, partnerTx) + 1, ty) === e
      ) {
        return true;
      }
    }
    return false;
  }

  // West / East periodic 2-tile-tall side staircases
  const salt = dir === 'W' ? 19231 : 24413;
  const band = Math.floor(ty / 11);
  const bandHash = terrainHash(Math.floor(tx / 5), band, seed + salt);
  const slotStart = band * 11 + 2 + Math.floor(bandHash * 6);
  if (ty === slotStart || ty === slotStart + 1) {
    const partnerTy = ty === slotStart ? ty + 1 : ty - 1;
    if (
      isCleanDrop(tx, partnerTy) &&
      getElev(tx, Math.min(ty, partnerTy) - 1) === e &&
      getElev(tx, Math.max(ty, partnerTy) + 1) === e
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Determines whether an elevated cliff-edge tile carries a carved JRPG stone/timber
 * stairway (ramp) on any cardinal side.
 */
export function isHillRampTile(
  tx: number,
  ty: number,
  getElev: (x: number, y: number) => ElevationLevel,
  getTile: (x: number, y: number) => TileType,
  seed = 1337
): boolean {
  return (
    hasStairOnEdge(tx, ty, 'S', getElev, getTile, seed) ||
    hasStairOnEdge(tx, ty, 'N', getElev, getTile, seed) ||
    hasStairOnEdge(tx, ty, 'W', getElev, getTile, seed) ||
    hasStairOnEdge(tx, ty, 'E', getElev, getTile, seed)
  );
}

/**
 * Checks whether an entity can step between two adjacent tiles (orthogonal or diagonal)
 * without crossing an un-staired cliff edge.
 */
export function canTraverseElevationStep(
  fromTx: number,
  fromTy: number,
  toTx: number,
  toTy: number,
  getElev: (x: number, y: number) => ElevationLevel,
  getTile: (x: number, y: number) => TileType,
  seed = 1337
): boolean {
  if (fromTx === toTx && fromTy === toTy) return true;
  const dx = toTx - fromTx;
  const dy = toTy - fromTy;

  // Orthogonal adjacent step
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const eFrom = getElev(fromTx, fromTy);
    const eTo = getElev(toTx, toTy);
    if (eFrom === eTo) return true;
    if (eFrom > eTo) {
      const dir: CliffDir = dx === 1 ? 'E' : dx === -1 ? 'W' : dy === 1 ? 'S' : 'N';
      return hasStairOnEdge(fromTx, fromTy, dir, getElev, getTile, seed);
    }
    const dir: CliffDir = dx === 1 ? 'W' : dx === -1 ? 'E' : dy === 1 ? 'N' : 'S';
    return hasStairOnEdge(toTx, toTy, dir, getElev, getTile, seed);
  }

  // Diagonal adjacent step: prevent corner-clipping past cliff edges or stair handrails
  if (Math.abs(dx) === 1 && Math.abs(dy) === 1) {
    const eFrom = getElev(fromTx, fromTy);
    const eTo = getElev(toTx, toTy);
    const eX = getElev(fromTx + dx, fromTy);
    const eY = getElev(fromTx, fromTy + dy);
    if (eFrom === eTo && eX === eFrom && eY === eFrom) return true;
    return (
      canTraverseElevationStep(fromTx, fromTy, fromTx + dx, fromTy, getElev, getTile, seed) &&
      canTraverseElevationStep(fromTx + dx, fromTy, toTx, toTy, getElev, getTile, seed) &&
      canTraverseElevationStep(fromTx, fromTy, fromTx, fromTy + dy, getElev, getTile, seed) &&
      canTraverseElevationStep(fromTx, fromTy + dy, toTx, toTy, getElev, getTile, seed)
    );
  }

  // Multi-tile jumps are blocked if elevation differs
  return getElev(fromTx, fromTy) === getElev(toTx, toTy);
}

/**
 * Checks whether moving an entity box from `(fromX, fromY)` to `(toX, toY)` would
 * cross a NEW un-staired cliff seam. Already-overlapped seams (e.g. legacy save files
 * standing on a cliff edge) are ignored so entities can always walk off and never lock up.
 */
export function isCliffMoveBlocked(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  radius: number,
  getElev: (x: number, y: number) => ElevationLevel,
  getTile: (x: number, y: number) => TileType,
  seed = 1337,
  tileSize = TILE_PX
): boolean {
  // Slightly trimmer cliff footprint than wall radius makes 1-tile road ramps feel effortless
  const r = Math.max(2, Math.min(radius, 7));

  const fMinTx = Math.floor((fromX - r) / tileSize);
  const fMaxTx = Math.floor((fromX + r) / tileSize);
  const fMinTy = Math.floor((fromY - r) / tileSize);
  const fMaxTy = Math.floor((fromY + r) / tileSize);

  const tMinTx = Math.floor((toX - r) / tileSize);
  const tMaxTx = Math.floor((toX + r) / tileSize);
  const tMinTy = Math.floor((toY - r) / tileSize);
  const tMaxTy = Math.floor((toY + r) / tileSize);

  // Guard against direct center-tile crossing across an un-staired cliff seam
  const fromCx = Math.floor(fromX / tileSize);
  const fromCy = Math.floor(fromY / tileSize);
  const toCx = Math.floor(toX / tileSize);
  const toCy = Math.floor(toY / tileSize);
  if ((fromCx !== toCx || fromCy !== toCy) && !canTraverseElevationStep(fromCx, fromCy, toCx, toCy, getElev, getTile, seed)) {
    return true;
  }

  // Check every internal horizontal seam (tx, ty) <-> (tx + 1, ty) inside target footprint
  for (let ty = tMinTy; ty <= tMaxTy; ty++) {
    for (let tx = tMinTx; tx < tMaxTx; tx++) {
      const alreadyInFrom = ty >= fMinTy && ty <= fMaxTy && tx >= fMinTx && tx < fMaxTx;
      if (alreadyInFrom) continue;
      if (!canTraverseElevationStep(tx, ty, tx + 1, ty, getElev, getTile, seed)) {
        return true;
      }
    }
  }

  // Check every internal vertical seam (tx, ty) <-> (tx, ty + 1) inside target footprint
  for (let ty = tMinTy; ty < tMaxTy; ty++) {
    for (let tx = tMinTx; tx <= tMaxTx; tx++) {
      const alreadyInFrom = tx >= fMinTx && tx <= fMaxTx && ty >= fMinTy && ty < fMaxTy;
      if (alreadyInFrom) continue;
      if (!canTraverseElevationStep(tx, ty, tx, ty + 1, getElev, getTile, seed)) {
        return true;
      }
    }
  }

  return false;
}

const PROVINCE_PALETTES: Record<RegionId, ProvinceCliffPalette> = {
  heartlands: {
    turfBase: '#213324',
    turfMid: '#2f4a33',
    turfHi: '#5a8f54',
    turfShadow: '#152418',
    rimOutline: '#0f1711',
    rockHi: '#7d6c5d',
    rockMid: '#5c4d41',
    rockDark: '#3f342c',
    rockCrack: '#241d18',
    rockBase: '#1b1612',
    screeLight: '#6b5e51',
    screeDark: '#362d26',
    accentA: '#316136',
    accentB: '#53944e',
    accentKind: 'vines',
    sunLift1: 'rgba(255, 248, 214, 0.055)',
    sunLift2: 'rgba(255, 250, 224, 0.115)',
    waterShallow: '#255c78',
    waterFoam: '#8ecae6',
    waterDeep: 'rgba(9, 24, 40, 0.24)',
    bankTop: '#4f3b28',
    bankMid: '#3a2b1d',
    bankDark: '#211810',
    waterfallCore: '#5aa6cf',
    waterfallHi: '#a6e1fa',
    waterfallFoam: '#e4f6ff',
    stairTop: '#9c9384',
    stairMid: '#736b5e',
    stairShadow: '#38322b',
    stairRail: '#595248',
    stairRailHi: '#bab1a2',
  },
  frostfang_reach: {
    turfBase: '#d3e1eb',
    turfMid: '#b9cde0',
    turfHi: '#f0f7fc',
    turfShadow: '#7f9cb5',
    rimOutline: '#2a384a',
    rockHi: '#788ca6',
    rockMid: '#556780',
    rockDark: '#39475c',
    rockCrack: '#202938',
    rockBase: '#161d29',
    screeLight: '#8ea3bd',
    screeDark: '#3c4a5e',
    accentA: '#70c5eb',
    accentB: '#c9f1ff',
    accentKind: 'icicles',
    sunLift1: 'rgba(224, 244, 255, 0.065)',
    sunLift2: 'rgba(240, 250, 255, 0.13)',
    waterShallow: '#397ea3',
    waterFoam: '#c7ecff',
    waterDeep: 'rgba(10, 26, 46, 0.26)',
    bankTop: '#6c7e91',
    bankMid: '#4c5b6b',
    bankDark: '#2c3642',
    waterfallCore: '#6ec3e8',
    waterfallHi: '#bff0ff',
    waterfallFoam: '#f2fbff',
    stairTop: '#b8c8d6',
    stairMid: '#7e91a3',
    stairShadow: '#3c4959',
    stairRail: '#5d6e80',
    stairRailHi: '#dcebf7',
  },
  thornmire_fen: {
    turfBase: '#253629',
    turfMid: '#344d38',
    turfHi: '#5e8555',
    turfShadow: '#162119',
    rimOutline: '#0d140f',
    rockHi: '#5b6658',
    rockMid: '#424c40',
    rockDark: '#2c332c',
    rockCrack: '#191f19',
    rockBase: '#111611',
    screeLight: '#505c4d',
    screeDark: '#252c25',
    accentA: '#3e6e44',
    accentB: '#73b87a',
    accentKind: 'moss',
    sunLift1: 'rgba(218, 245, 210, 0.048)',
    sunLift2: 'rgba(226, 250, 218, 0.10)',
    waterShallow: '#215459',
    waterFoam: '#79b8b2',
    waterDeep: 'rgba(8, 24, 26, 0.28)',
    bankTop: '#3e3d2b',
    bankMid: '#2b2b1e',
    bankDark: '#191a12',
    waterfallCore: '#4a969e',
    waterfallHi: '#93d4d6',
    waterfallFoam: '#d6f5f2',
    stairTop: '#7f8776',
    stairMid: '#596152',
    stairShadow: '#2a3027',
    stairRail: '#464d40',
    stairRailHi: '#9ca692',
  },
  suncrest_highlands: {
    turfBase: '#5c4d25',
    turfMid: '#756230',
    turfHi: '#b89f54',
    turfShadow: '#3b3016',
    rimOutline: '#211a0c',
    rockHi: '#a88d63',
    rockMid: '#826a46',
    rockDark: '#5e4b30',
    rockCrack: '#382c1b',
    rockBase: '#261d12',
    screeLight: '#9c8660',
    screeDark: '#4d3d27',
    accentA: '#c2a978',
    accentB: '#6e5736',
    accentKind: 'strata',
    sunLift1: 'rgba(255, 240, 196, 0.065)',
    sunLift2: 'rgba(255, 245, 208, 0.13)',
    waterShallow: '#296e85',
    waterFoam: '#9fd9e8',
    waterDeep: 'rgba(11, 29, 44, 0.22)',
    bankTop: '#7d6847',
    bankMid: '#5c4b32',
    bankDark: '#362b1c',
    waterfallCore: '#5fb2cf',
    waterfallHi: '#afe8f7',
    waterfallFoam: '#ebfbff',
    stairTop: '#b5a88d',
    stairMid: '#8c7e65',
    stairShadow: '#4a4031',
    stairRail: '#73654e',
    stairRailHi: '#d4c8ad',
  },
  ashen_marches: {
    turfBase: '#36302f',
    turfMid: '#4a4240',
    turfHi: '#736865',
    turfShadow: '#1f1b1a',
    rimOutline: '#0d0b0e',
    rockHi: '#4a4452',
    rockMid: '#312c38',
    rockDark: '#1f1c24',
    rockCrack: '#110f14',
    rockBase: '#0a080d',
    screeLight: '#524947',
    screeDark: '#211d1c',
    accentA: '#b83c1d',
    accentB: '#f7883b',
    accentKind: 'magma',
    sunLift1: 'rgba(255, 204, 176, 0.045)',
    sunLift2: 'rgba(255, 214, 186, 0.095)',
    waterShallow: '#284552',
    waterFoam: '#7999a6',
    waterDeep: 'rgba(12, 16, 24, 0.30)',
    bankTop: '#3d3432',
    bankMid: '#292221',
    bankDark: '#171312',
    waterfallCore: '#507c8f',
    waterfallHi: '#8eb8c7',
    waterfallFoam: '#cfe3eb',
    stairTop: '#69626e',
    stairMid: '#48424d',
    stairShadow: '#201c24',
    stairRail: '#3a3440',
    stairRailHi: '#887f8f',
  },
};

export function getProvinceCliffPalette(regionId: RegionId = 'heartlands'): ProvinceCliffPalette {
  return PROVINCE_PALETTES[regionId] ?? PROVINCE_PALETTES.heartlands;
}

/**
 * Resolves the overhanging turf rim colors for a specific tile so snowstorms,
 * pine forests, limestone plateaus, and amber meadows always match their crest.
 */
function getRimTurfColors(
  tile: TileType,
  base: ProvinceCliffPalette
): { base: string; mid: string; hi: string; shadow: string } {
  switch (tile) {
    case 'snow_ground':
    case 'snow_path':
      return { base: '#d3e1eb', mid: '#b7cce0', hi: '#f2f9ff', shadow: '#7b99b3' };
    case 'forest_floor':
      return { base: '#15211a', mid: '#213627', hi: '#3f6948', shadow: '#0d1510' };
    case 'wildflower_turf':
      return { base: '#263b29', mid: '#355439', hi: '#6ba15d', shadow: '#162619' };
    case 'grass':
      return { base: '#213324', mid: '#2f4731', hi: '#5a8f54', shadow: '#142116' };
    case 'amber_turf':
      return { base: '#5c4d25', mid: '#786532', hi: '#bd9f4f', shadow: '#3a2f15' };
    case 'limestone_ground':
      return { base: '#756f5d', mid: '#8c8570', hi: '#b8b199', shadow: '#4f4a3d' };
    case 'alpine_slate':
      return { base: '#475061', mid: '#5a667a', hi: '#8291a8', shadow: '#2c3340' };
    case 'stone_ground':
      return { base: '#252730', mid: '#383b47', hi: '#575c6e', shadow: '#171920' };
    case 'moss_stone':
      return { base: '#2d3b32', mid: '#3f5745', hi: '#648a69', shadow: '#1a241d' };
    case 'ash_sand':
      return { base: '#36302f', mid: '#4a4341', hi: '#706562', shadow: '#211d1c' };
    case 'basalt_ground':
      return { base: '#201d24', mid: '#332e3b', hi: '#514a5c', shadow: '#121015' };
    case 'dirt_path':
      return { base: '#523c29', mid: '#634932', hi: '#826345', shadow: '#362619' };
    case 'cobble_path':
      return { base: '#6e6a62', mid: '#858077', hi: '#a8a298', shadow: '#45423c' };
    case 'ruin_floor':
      return { base: '#201b26', mid: '#2f2738', hi: '#524363', shadow: '#141018' };
    case 'stone_floor':
      return { base: '#383b47', mid: '#444857', hi: '#61667a', shadow: '#24262e' };
    case 'wood_floor':
      return { base: '#52331d', mid: '#6b452a', hi: '#8a5d3b', shadow: '#341e10' };
    case 'tilled_soil':
      return { base: '#3e2919', mid: '#4f3521', hi: '#6e4c31', shadow: '#26180e' };
    default:
      return { base: base.turfBase, mid: base.turfMid, hi: base.turfHi, shadow: base.turfShadow };
  }
}

interface BlendStyle {
  priority: number;
  base: string;
  hi: string;
  dark: string;
}

const BIOME_BLEND_STYLES: Partial<Record<TileType, BlendStyle>> = {
  snow_ground: { priority: 9, base: '#d3e1eb', hi: '#edf6fc', dark: '#a9bfd1' },
  wildflower_turf: { priority: 8, base: '#273c2a', hi: '#548750', dark: '#1b2b1e' },
  grass: { priority: 7, base: '#213324', hi: '#467044', dark: '#172419' },
  amber_turf: { priority: 7, base: '#5c4d25', hi: '#8c763a', dark: '#423618' },
  forest_floor: { priority: 6, base: '#15211a', hi: '#2b4232', dark: '#0e1712' },
  moss_stone: { priority: 5, base: '#2d3b32', hi: '#4c6951', dark: '#1e2621' },
  peat_bog: { priority: 5, base: '#2a3324', hi: '#425238', dark: '#1b2117' },
  marsh: { priority: 5, base: '#182623', hi: '#2b423c', dark: '#101a18' },
  frost_marsh: { priority: 5, base: '#89a3b0', hi: '#a9c3d1', dark: '#667e8a' },
  ash_sand: { priority: 4, base: '#36302f', hi: '#4f4745', dark: '#24201f' },
  limestone_ground: { priority: 4, base: '#756f5d', hi: '#968f7a', dark: '#575243' },
  alpine_slate: { priority: 4, base: '#475061', hi: '#647085', dark: '#313845' },
  dirt_path: { priority: 2, base: '#523c29', hi: '#6b5038', dark: '#3d2b1c' },
  snow_path: { priority: 2, base: '#aebecb', hi: '#c9d7e3', dark: '#8c9eab' },
  stone_ground: { priority: 1, base: '#252730', hi: '#3a3d4a', dark: '#1a1c24' },
  basalt_ground: { priority: 1, base: '#201d24', hi: '#36313d', dark: '#141217' },
  ruin_floor: { priority: 1, base: '#201b26', hi: '#2f2738', dark: '#141018' },
};

/**
 * Draws organic scalloped pixel-art fringes where differing ground biomes or paths meet
 * at the same elevation, eliminating rigid square tile seams while staying crisp 16-bit.
 */
export function drawBiomeEdgeBlending(
  ctx: CanvasRenderingContext2D,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  getTile: (tx: number, ty: number) => TileType,
  getElev?: (tx: number, ty: number) => ElevationLevel
) {
  const elevAt = getElev ?? (() => 0 as ElevationLevel);

  for (let ty = startTy; ty <= endTy; ty++) {
    const py = ty * TILE_PX;
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = getTile(tx, ty);
      const self = BIOME_BLEND_STYLES[tile];
      if (!self) continue;

      const e = elevAt(tx, ty);
      const px = tx * TILE_PX;

      // North neighbor turf lapping onto top edge of (tx, ty)
      const nTile = getTile(tx, ty - 1);
      if (nTile !== tile && elevAt(tx, ty - 1) === e) {
        const nb = BIOME_BLEND_STYLES[nTile];
        if (nb && nb.priority > self.priority) {
          const h = ((tx * 73 + ty * 37) & 3);
          ctx.fillStyle = nb.base;
          ctx.fillRect(px, py, 32, 2);
          ctx.fillRect(px + 2 + h, py + 2, 5, 2);
          ctx.fillRect(px + 12 - (h >> 1), py + 2, 6, 2);
          ctx.fillRect(px + 22 + (h & 1), py + 2, 6, 2);
          ctx.fillStyle = nb.dark;
          ctx.fillRect(px + 3 + h, py + 4, 3, 1);
          ctx.fillRect(px + 13 - (h >> 1), py + 4, 4, 1);
          ctx.fillRect(px + 24, py + 4, 3, 1);
          ctx.fillStyle = nb.hi;
          ctx.fillRect(px + 4 + h, py + 1, 2, 1);
          ctx.fillRect(px + 15, py + 1, 2, 1);
          ctx.fillRect(px + 25, py + 1, 2, 1);
        }
      }

      // South neighbor turf lapping onto bottom edge of (tx, ty)
      const sTile = getTile(tx, ty + 1);
      if (sTile !== tile && elevAt(tx, ty + 1) === e) {
        const sb = BIOME_BLEND_STYLES[sTile];
        if (sb && sb.priority > self.priority) {
          const h = ((tx * 41 + ty * 89) & 3);
          ctx.fillStyle = sb.base;
          ctx.fillRect(px, py + 30, 32, 2);
          ctx.fillRect(px + 3, py + 28, 6, 2);
          ctx.fillRect(px + 13 + h, py + 28, 5, 2);
          ctx.fillRect(px + 23 - (h & 1), py + 28, 6, 2);
          ctx.fillStyle = sb.hi;
          ctx.fillRect(px + 4, py + 27, 4, 1);
          ctx.fillRect(px + 14 + h, py + 27, 3, 1);
          ctx.fillRect(px + 24 - (h & 1), py + 27, 4, 1);
        }
      }

      // West neighbor turf lapping onto left edge of (tx, ty)
      const wTile = getTile(tx - 1, ty);
      if (wTile !== tile && elevAt(tx - 1, ty) === e) {
        const wb = BIOME_BLEND_STYLES[wTile];
        if (wb && wb.priority > self.priority) {
          const h = ((tx * 29 + ty * 61) & 3);
          ctx.fillStyle = wb.base;
          ctx.fillRect(px, py, 2, 32);
          ctx.fillRect(px + 2, py + 3 + h, 2, 6);
          ctx.fillRect(px + 2, py + 14, 2, 6);
          ctx.fillRect(px + 2, py + 23 - (h & 1), 2, 6);
          ctx.fillStyle = wb.hi;
          ctx.fillRect(px + 1, py + 5 + h, 1, 2);
          ctx.fillRect(px + 1, py + 16, 1, 2);
        }
      }

      // East neighbor turf lapping onto right edge of (tx, ty)
      const eTile = getTile(tx + 1, ty);
      if (eTile !== tile && elevAt(tx + 1, ty) === e) {
        const eb = BIOME_BLEND_STYLES[eTile];
        if (eb && eb.priority > self.priority) {
          const h = ((tx * 53 + ty * 19) & 3);
          ctx.fillStyle = eb.base;
          ctx.fillRect(px + 30, py, 2, 32);
          ctx.fillRect(px + 28, py + 4, 2, 6);
          ctx.fillRect(px + 28, py + 13 + h, 2, 6);
          ctx.fillRect(px + 28, py + 24, 2, 5);
          ctx.fillStyle = eb.dark;
          ctx.fillRect(px + 27, py + 5, 1, 4);
          ctx.fillRect(px + 27, py + 14 + h, 1, 4);
        }
      }
    }
  }
}

function isWaterLike(t: TileType): boolean {
  return t === 'water' || t === 'wood_bridge';
}

/**
 * Draws classic 16-bit JRPG autotiled water shorelines: sunken earth banks,
 * rounded grassy corners, shallow translucent shelves, animated lapping foam,
 * shoreline reeds/lily pads, and deep-water daytime sparkles.
 */
export function drawAutotiledWaterShoreline(
  ctx: CanvasRenderingContext2D,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  getTile: (tx: number, ty: number) => TileType,
  regionId: RegionId,
  time: number,
  timeOfDay: number,
  getElev?: (tx: number, ty: number) => ElevationLevel
) {
  const pal = getProvinceCliffPalette(regionId);
  const elevAt = getElev ?? (() => 0 as ElevationLevel);
  const isDay = timeOfDay > 0.22 && timeOfDay < 0.78;
  const foamPulse = Math.floor((time * 2.2) % 4);

  for (let ty = startTy; ty <= endTy; ty++) {
    const py = ty * TILE_PX;
    for (let tx = startTx; tx <= endTx; tx++) {
      if (getTile(tx, ty) !== 'water') continue;

      const px = tx * TILE_PX;
      const nTile = getTile(tx, ty - 1);
      const sTile = getTile(tx, ty + 1);
      const wTile = getTile(tx - 1, ty);
      const eTile = getTile(tx + 1, ty);

      const nLand = !isWaterLike(nTile);
      const sLand = !isWaterLike(sTile);
      const wLand = !isWaterLike(wTile);
      const eLand = !isWaterLike(eTile);

      if (!nLand && !sLand && !wLand && !eLand) {
        // Open deeper water subtle center tint & occasional daytime shimmer
        ctx.fillStyle = pal.waterDeep;
        ctx.fillRect(px, py, TILE_PX, TILE_PX);
        if (isDay) {
          const glintPhase = (tx * 17 + ty * 31 + Math.floor(time * 2.6)) % 19;
          if (glintPhase === 0) {
            ctx.fillStyle = 'rgba(214, 245, 255, 0.52)';
            ctx.fillRect(px + 10 + ((tx * 7) & 11), py + 10 + ((ty * 5) & 11), 3, 1);
            ctx.fillRect(px + 11 + ((tx * 7) & 11), py + 9 + ((ty * 5) & 11), 1, 3);
          }
        }
        // Still check diagonal inner corners for tiny shallow bevel
        if (!isWaterLike(getTile(tx - 1, ty - 1))) {
          ctx.fillStyle = pal.waterShallow;
          ctx.fillRect(px, py, 5, 4);
        }
        if (!isWaterLike(getTile(tx + 1, ty - 1))) {
          ctx.fillStyle = pal.waterShallow;
          ctx.fillRect(px + 27, py, 5, 4);
        }
        if (!isWaterLike(getTile(tx - 1, ty + 1))) {
          ctx.fillStyle = pal.waterShallow;
          ctx.fillRect(px, py + 28, 5, 4);
        }
        if (!isWaterLike(getTile(tx + 1, ty + 1))) {
          ctx.fillStyle = pal.waterShallow;
          ctx.fillRect(px + 27, py + 28, 5, 4);
        }
        continue;
      }

      const foamShift = ((tx + ty + foamPulse) & 3) >= 2 ? 1 : 0;

      // Shallow translucent shelf bands
      ctx.fillStyle = pal.waterShallow;
      if (nLand) ctx.fillRect(px, py, TILE_PX, 9);
      if (sLand) ctx.fillRect(px, py + 25, TILE_PX, 7);
      if (wLand) ctx.fillRect(px, py, 7, TILE_PX);
      if (eLand) ctx.fillRect(px + 25, py, 7, TILE_PX);

      // Animated soft lapping foam line
      ctx.fillStyle = pal.waterFoam;
      ctx.globalAlpha = 0.48;
      if (nLand) {
        const fy = py + 6 + foamShift;
        ctx.fillRect(px + 2, fy, 7, 1);
        ctx.fillRect(px + 13, fy + (foamShift ? 0 : 1), 8, 1);
        ctx.fillRect(px + 24, fy, 6, 1);
      }
      if (sLand) {
        const fy = py + 26 - foamShift;
        ctx.fillRect(px + 3, fy, 7, 1);
        ctx.fillRect(px + 15, fy, 6, 1);
        ctx.fillRect(px + 24, fy, 5, 1);
      }
      if (wLand) {
        const fx = px + 4 + foamShift;
        ctx.fillRect(fx, py + 4, 1, 7);
        ctx.fillRect(fx, py + 15, 1, 8);
      }
      if (eLand) {
        const fx = px + 27 - foamShift;
        ctx.fillRect(fx, py + 6, 1, 7);
        ctx.fillRect(fx, py + 18, 1, 8);
      }
      ctx.globalAlpha = 1;

      // Sunken undercut earth bank on north edge (skipped if north is elevated — waterfall handles it!)
      const nElev = elevAt(tx, ty - 1);
      if (nLand && nElev === 0) {
        const rim = getRimTurfColors(nTile, pal);
        ctx.fillStyle = pal.bankDark;
        ctx.fillRect(px, py + 4, TILE_PX, 2);
        ctx.fillStyle = pal.bankMid;
        ctx.fillRect(px, py + 2, TILE_PX, 2);
        ctx.fillStyle = pal.bankTop;
        ctx.fillRect(px, py + 1, TILE_PX, 1);
        // Scalloped overhanging grass lip from north tile
        ctx.fillStyle = rim.base;
        ctx.fillRect(px, py, TILE_PX, 1);
        ctx.fillRect(px + 3, py + 1, 6, 1);
        ctx.fillRect(px + 14, py + 1, 7, 1);
        ctx.fillRect(px + 25, py + 1, 5, 1);
      }

      // Thin side/south bevel rims
      if (sLand) {
        const rim = getRimTurfColors(sTile, pal);
        ctx.fillStyle = pal.bankTop;
        ctx.fillRect(px, py + 30, TILE_PX, 2);
        ctx.fillStyle = rim.base;
        ctx.fillRect(px + 2, py + 31, 9, 1);
        ctx.fillRect(px + 16, py + 31, 12, 1);
      }
      if (wLand) {
        ctx.fillStyle = pal.bankMid;
        ctx.fillRect(px, py, 2, TILE_PX);
        ctx.fillStyle = pal.bankDark;
        ctx.fillRect(px + 2, py, 1, TILE_PX);
      }
      if (eLand) {
        ctx.fillStyle = pal.bankMid;
        ctx.fillRect(px + 30, py, 2, TILE_PX);
        ctx.fillStyle = pal.bankDark;
        ctx.fillRect(px + 29, py, 1, TILE_PX);
      }

      // Rounded outer land corners so river bends look smooth & natural
      if (nLand && wLand) {
        const rim = getRimTurfColors(nTile, pal);
        ctx.fillStyle = rim.base;
        ctx.fillRect(px, py, 6, 3);
        ctx.fillRect(px, py + 3, 4, 2);
        ctx.fillRect(px, py + 5, 2, 2);
        ctx.fillStyle = pal.bankDark;
        ctx.fillRect(px + 2, py + 5, 2, 1);
        ctx.fillRect(px + 4, py + 3, 2, 2);
      }
      if (nLand && eLand) {
        const rim = getRimTurfColors(nTile, pal);
        ctx.fillStyle = rim.base;
        ctx.fillRect(px + 26, py, 6, 3);
        ctx.fillRect(px + 28, py + 3, 4, 2);
        ctx.fillRect(px + 30, py + 5, 2, 2);
        ctx.fillStyle = pal.bankDark;
        ctx.fillRect(px + 28, py + 5, 2, 1);
        ctx.fillRect(px + 26, py + 3, 2, 2);
      }
      if (sLand && wLand) {
        const rim = getRimTurfColors(sTile, pal);
        ctx.fillStyle = rim.base;
        ctx.fillRect(px, py + 29, 6, 3);
        ctx.fillRect(px, py + 27, 4, 2);
        ctx.fillRect(px, py + 25, 2, 2);
      }
      if (sLand && eLand) {
        const rim = getRimTurfColors(sTile, pal);
        ctx.fillStyle = rim.base;
        ctx.fillRect(px + 26, py + 29, 6, 3);
        ctx.fillRect(px + 28, py + 27, 4, 2);
        ctx.fillRect(px + 30, py + 25, 2, 2);
      }

      // Deterministic shoreline details: lily pads, cattail reeds, or frost ice floes
      const h = terrainHash(tx, ty, 7717);
      if (regionId === 'frostfang_reach') {
        if (h < 0.14 && !nLand) {
          ctx.fillStyle = '#c8e9f7';
          ctx.fillRect(px + 9, py + 12, 8, 4);
          ctx.fillStyle = '#eefaff';
          ctx.fillRect(px + 10, py + 12, 6, 2);
        }
      } else if (regionId === 'heartlands' || regionId === 'thornmire_fen') {
        if (h < 0.12 && (sLand || wLand || eLand) && nElev === 0) {
          // Floating lily pad
          const lx = px + 11 + Math.floor(h * 40);
          const ly = py + 14 + ((tx * 3) & 5);
          ctx.fillStyle = '#1f4726';
          ctx.fillRect(lx, ly + 1, 6, 4);
          ctx.fillStyle = '#367540';
          ctx.fillRect(lx + 1, ly, 4, 4);
          ctx.fillRect(lx, ly + 1, 5, 2);
          ctx.fillStyle = pal.waterShallow;
          ctx.fillRect(lx + 4, ly + 2, 2, 1); // notch
          if (h < 0.035) {
            // Tiny pink lotus blossom
            ctx.fillStyle = '#f2a7c3';
            ctx.fillRect(lx + 2, ly, 2, 2);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(lx + 2, ly + 1, 1, 1);
          }
        } else if (h > 0.87 && nLand && nElev === 0) {
          // Shoreline cattail reeds
          const rx = px + 6 + ((tx * 9) % 18);
          ctx.fillStyle = '#294f2a';
          ctx.fillRect(rx, py - 2, 1, 6);
          ctx.fillRect(rx + 3, py - 3, 1, 7);
          ctx.fillRect(rx + 6, py - 1, 1, 5);
          ctx.fillStyle = '#694326';
          ctx.fillRect(rx + 3, py - 3, 2, 2);
        }
      }
    }
  }
}

/**
 * Draws a hand-crafted 16-bit carved stone stairway replacing a south-facing cliff segment.
 */
function drawSouthHillStairway(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  wallTopY: number,
  wallH: number,
  pal: ProvinceCliffPalette,
  leftIsRamp: boolean,
  rightIsRamp: boolean
) {
  const stepX = leftIsRamp ? px : px + 3;
  const stepW = TILE_PX - (leftIsRamp ? 0 : 3) - (rightIsRamp ? 0 : 3);

  // Dark carved cutout bed
  ctx.fillStyle = pal.rockCrack;
  ctx.fillRect(px, wallTopY, TILE_PX, wallH);

  // Stepped treads (4 or 5 crisp horizontal risers)
  const stepCount = wallH >= 18 ? 5 : 4;
  const stepH = Math.floor(wallH / stepCount);
  for (let i = 0; i < stepCount; i++) {
    const sy = wallTopY + i * stepH;
    const isLast = i === stepCount - 1;
    const h = isLast ? wallTopY + wallH - sy : stepH;
    // Sunlit tread top lip
    ctx.fillStyle = pal.stairTop;
    ctx.fillRect(stepX, sy, stepW, 1);
    // Worn stone tread body
    ctx.fillStyle = pal.stairMid;
    ctx.fillRect(stepX, sy + 1, stepW, Math.max(1, h - 2));
    // Subtle stone flagstone vertical seam
    ctx.fillStyle = pal.stairShadow;
    const seamOffset = (i % 2) * 8 + 7;
    if (seamOffset < stepW - 2) {
      ctx.fillRect(stepX + seamOffset, sy, 1, h);
    }
    if (seamOffset + 14 < stepW - 2) {
      ctx.fillRect(stepX + seamOffset + 14, sy, 1, h);
    }
    // Crisp dark riser shadow underneath each step
    ctx.fillStyle = pal.stairShadow;
    ctx.fillRect(stepX, sy + h - 1, stepW, 1);
  }

  // Soft landing apron right at foot of stairs
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(stepX, py + TILE_PX, stepW, 2);

  // Sturdy carved stone curb rails on outer flanks of the stairway
  if (!leftIsRamp) {
    ctx.fillStyle = pal.rimOutline;
    ctx.fillRect(px, wallTopY - 1, 4, wallH + 2);
    ctx.fillStyle = pal.stairRail;
    ctx.fillRect(px + 1, wallTopY, 2, wallH);
    ctx.fillStyle = pal.stairRailHi;
    ctx.fillRect(px + 1, wallTopY, 1, wallH - 1);
    // Top cap pillar post
    ctx.fillStyle = pal.stairRailHi;
    ctx.fillRect(px, wallTopY - 2, 3, 2);
  }
  if (!rightIsRamp) {
    ctx.fillStyle = pal.rimOutline;
    ctx.fillRect(px + TILE_PX - 4, wallTopY - 1, 4, wallH + 2);
    ctx.fillStyle = pal.stairRail;
    ctx.fillRect(px + TILE_PX - 3, wallTopY, 2, wallH);
    ctx.fillStyle = pal.stairRailHi;
    ctx.fillRect(px + TILE_PX - 3, wallTopY, 1, wallH - 1);
    // Top cap pillar post
    ctx.fillStyle = pal.stairRailHi;
    ctx.fillRect(px + TILE_PX - 3, wallTopY - 2, 3, 2);
  }
}

/**
 * Draws an animated shimmering pixel-art waterfall spilling off an elevated cliff
 * directly into a water tile to its south.
 */
function drawCliffWaterfall(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  wallTopY: number,
  wallH: number,
  pal: ProvinceCliffPalette,
  tx: number,
  time: number
) {
  const dropX = px + 6;
  const dropW = 20;
  const scroll = Math.floor(time * 22 + tx * 5);

  // Dark wet rock flanking edges
  ctx.fillStyle = pal.rockCrack;
  ctx.fillRect(dropX - 2, wallTopY, 2, wallH + 3);
  ctx.fillRect(dropX + dropW, wallTopY, 2, wallH + 3);

  // Main aqua cascade body
  ctx.fillStyle = pal.waterfallCore;
  ctx.fillRect(dropX, wallTopY, dropW, wallH + 6);

  // Crest curling foam over the top lip
  ctx.fillStyle = pal.waterfallFoam;
  ctx.fillRect(dropX, wallTopY - 1, dropW, 2);
  ctx.fillStyle = pal.waterfallHi;
  ctx.fillRect(dropX + 1, wallTopY + 1, dropW - 2, 2);

  // Scrolling bright vertical water streaks
  for (let col = 0; col < dropW; col += 3) {
    const colPhase = (scroll + col * 7) % 10;
    const isBright = (col % 6) === 0;
    ctx.fillStyle = isBright ? pal.waterfallFoam : pal.waterfallHi;
    for (let y = wallTopY + colPhase; y < wallTopY + wallH + 5; y += 10) {
      const segH = Math.min(5, wallTopY + wallH + 6 - y);
      if (segH > 0) {
        ctx.fillRect(dropX + col, y, isBright ? 2 : 1, segH);
      }
    }
  }

  // Bubbling splash pool at the foot of the cliff on the water tile
  const splashY = py + TILE_PX + 2;
  const puff = Math.floor(time * 6 + tx) & 1;
  ctx.fillStyle = pal.waterfallHi;
  ctx.fillRect(dropX - 3, splashY, dropW + 6, 6);
  ctx.fillStyle = pal.waterfallFoam;
  ctx.fillRect(dropX - 1 - puff, splashY + 1, dropW + 2 + puff * 2, 3);
  ctx.fillRect(dropX + 3, splashY + 4 + puff, 5, 2);
  ctx.fillRect(dropX + 12, splashY + 4 - puff, 6, 2);
}

/**
 * Lightweight per-frame animated overlay for cached water tiles (lapping shoreline foam
 * and daytime deep-water sparkle) without re-drawing static banks, shelves, or reeds.
 */
export function drawWaterTileAnimatedOverlay(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  nLand: boolean,
  sLand: boolean,
  wLand: boolean,
  eLand: boolean,
  regionId: RegionId,
  time: number,
  timeOfDay: number
) {
  const pal = getProvinceCliffPalette(regionId);
  const px = tx * TILE_PX;
  const py = ty * TILE_PX;

  // Base subtle animated wave ripples (replaces drawTile water flicker cleanly)
  const wave = Math.sin(time * 2.4 + tx * 0.8 + ty * 0.6);
  const wShift = Math.round(wave * 2);
  if (!nLand && !sLand && !wLand && !eLand) {
    ctx.fillStyle = wave > 0.15 ? '#2b587a' : '#1b3b54';
    ctx.fillRect(px + 4, py + 7 + wShift, 9, 1);
    ctx.fillRect(px + 17, py + 21 - wShift, 8, 1);
    ctx.fillStyle = '#4888b3';
    ctx.fillRect(px + 6 + (wShift > 0 ? 2 : 0), py + 7 + wShift, 3, 1);
    ctx.fillRect(px + 19, py + 21 - wShift, 2, 1);

    if (timeOfDay > 0.22 && timeOfDay < 0.78) {
      const glintPhase = (tx * 17 + ty * 31 + Math.floor(time * 2.6)) % 19;
      if (glintPhase === 0) {
        ctx.fillStyle = 'rgba(214, 245, 255, 0.56)';
        const gx = px + 10 + ((tx * 7) & 11);
        const gy = py + 10 + ((ty * 5) & 11);
        ctx.fillRect(gx, gy, 3, 1);
        ctx.fillRect(gx + 1, gy - 1, 1, 3);
      }
    }
    return;
  }

  const foamPulse = Math.floor((time * 2.2) % 4);
  const foamShift = ((tx + ty + foamPulse) & 3) >= 2 ? 1 : 0;
  ctx.fillStyle = pal.waterFoam;
  ctx.globalAlpha = 0.48;
  if (nLand) {
    const fy = py + 6 + foamShift;
    ctx.fillRect(px + 2, fy, 7, 1);
    ctx.fillRect(px + 13, fy + (foamShift ? 0 : 1), 8, 1);
    ctx.fillRect(px + 24, fy, 6, 1);
  }
  if (sLand) {
    const fy = py + 26 - foamShift;
    ctx.fillRect(px + 3, fy, 7, 1);
    ctx.fillRect(px + 15, fy, 6, 1);
    ctx.fillRect(px + 24, fy, 5, 1);
  }
  if (wLand) {
    const fx = px + 4 + foamShift;
    ctx.fillRect(fx, py + 4, 1, 7);
    ctx.fillRect(fx, py + 15, 1, 8);
  }
  if (eLand) {
    const fx = px + 27 - foamShift;
    ctx.fillRect(fx, py + 6, 1, 7);
    ctx.fillRect(fx, py + 18, 1, 8);
  }
  ctx.globalAlpha = 1;
}

/**
 * Lightweight per-frame animated overlay for south-facing waterfalls and pulsing Ashen magma veins.
 */
export function drawCliffDynamicAccent(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  drop: number,
  isWaterfall: boolean,
  isMagma: boolean,
  ww: number,
  wx: number,
  regionId: RegionId,
  time: number
) {
  const pal = getProvinceCliffPalette(regionId);
  const px = tx * TILE_PX;
  const py = ty * TILE_PX;
  const wallH = drop >= 2 ? 20 : 15;
  const wallTopY = py + TILE_PX - wallH;

  if (isWaterfall) {
    drawCliffWaterfall(ctx, px, py, wallTopY, wallH, pal, tx, time);
    return;
  }

  if (isMagma) {
    const h1 = terrainHash(tx, ty, 1901);
    const pulse = 0.6 + 0.4 * Math.sin(time * 3.1 + tx * 1.7 + ty);
    const fx = wx + 6 + Math.floor(h1 * 34);
    if (fx < wx + ww - 5) {
      ctx.globalAlpha = pulse;
      ctx.fillStyle = pal.accentB;
      ctx.fillRect(fx, wallTopY + 5, 1, 4);
      ctx.fillRect(fx + 2, wallTopY + 7, 1, 1);
      ctx.globalAlpha = 1;
    }
  }
}

/**
 * Main Final Fantasy / Chrono Trigger 2D tiered hill renderer pass.
 * Draws elevation sunlight lift, cliff-foot AO shadows & scree, striated rounded
 * terraced cliffs, province accents (vines, icicles, moss, sandstone strata, magma),
 * animated waterfalls, north/side ridge bevels, inner concave corners, and stairways.
 */
export function drawHillElevationOverlay(
  ctx: CanvasRenderingContext2D,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  getTile: (tx: number, ty: number) => TileType,
  getElev: (tx: number, ty: number) => ElevationLevel,
  isRamp: (tx: number, ty: number) => boolean,
  regionId: RegionId,
  time: number,
  hasEdgeStair?: (tx: number, ty: number, dir: CliffDir) => boolean
) {
  const pal = getProvinceCliffPalette(regionId);
  const edgeStair =
    hasEdgeStair ??
    ((tx: number, ty: number, dir: CliffDir) =>
      dir === 'S'
        ? isRamp(tx, ty)
        : isRamp(tx, ty) && (isRoadTile(getTile(tx, ty)) || isRoadTile(getTile(tx + getDirOffset(dir)[0], ty + getDirOffset(dir)[1]))));

  // Sub-pass A: Sunlit elevation lift + lower-tile cliff-foot AO shadows & scree
  for (let ty = startTy; ty <= endTy; ty++) {
    const py = ty * TILE_PX;
    for (let tx = startTx; tx <= endTx; tx++) {
      const e = getElev(tx, ty);
      const px = tx * TILE_PX;

      if (e === 1) {
        ctx.fillStyle = pal.sunLift1;
        ctx.fillRect(px, py, TILE_PX, TILE_PX);
      } else if (e === 2) {
        ctx.fillStyle = pal.sunLift2;
        ctx.fillRect(px, py, TILE_PX, TILE_PX);
      }

      const tile = getTile(tx, ty);
      if (tile === 'water') continue;

      // Grounded cast shadow & scree below a north cliff
      const eN = getElev(tx, ty - 1);
      if (eN > e) {
        const northIsRamp = edgeStair(tx, ty - 1, 'S');
        if (!northIsRamp) {
          const drop = eN - e;
          const shH = drop >= 2 ? 9 : 6;
          ctx.fillStyle = 'rgba(7, 9, 14, 0.36)';
          ctx.fillRect(px, py, TILE_PX, Math.ceil(shH * 0.5));
          ctx.fillStyle = 'rgba(7, 9, 14, 0.17)';
          ctx.fillRect(px, py + Math.ceil(shH * 0.5), TILE_PX, Math.floor(shH * 0.5));

          // Tiny fallen scree pebbles along cliff foot
          const h = terrainHash(tx, ty, 3307);
          if (h < 0.55) {
            const sx = px + 4 + Math.floor(h * 38);
            ctx.fillStyle = pal.screeDark;
            ctx.fillRect(sx, py + 2, 3, 2);
            ctx.fillStyle = pal.screeLight;
            ctx.fillRect(sx, py + 2, 2, 1);
          }
          if (h > 0.35 && h < 0.8) {
            const sx2 = px + 18 + Math.floor((h * 19) % 10);
            ctx.fillStyle = pal.screeDark;
            ctx.fillRect(sx2, py + 3, 2, 2);
            ctx.fillStyle = pal.screeLight;
            ctx.fillRect(sx2, py + 3, 1, 1);
          }
        }
      }

      // Soft side shadow cast eastward from a west cliff
      const eW = getElev(tx - 1, ty);
      if (eW > e) {
        ctx.fillStyle = 'rgba(7, 9, 14, 0.22)';
        ctx.fillRect(px, py, 4, TILE_PX);
        ctx.fillStyle = 'rgba(7, 9, 14, 0.10)';
        ctx.fillRect(px + 4, py, 2, TILE_PX);
      }
    }
  }

  // Sub-pass B: Cliff rims, bevels, south escarpments, stairways, & waterfalls
  for (let ty = startTy - 1; ty <= endTy + 1; ty++) {
    const py = ty * TILE_PX;
    for (let tx = startTx - 1; tx <= endTx + 1; tx++) {
      const e = getElev(tx, ty);
      if (e === 0) continue;

      const px = tx * TILE_PX;
      const tile = getTile(tx, ty);
      // Do not paint cliff strata or turf rims over solid walls, roofs, or tall fixtures
      if (!canRenderCliffOnTile(tile)) continue;
      const rim = getRimTurfColors(tile, pal);

      const eN = getElev(tx, ty - 1);
      const eS = getElev(tx, ty + 1);
      const eW = getElev(tx - 1, ty);
      const eE = getElev(tx + 1, ty);

      const hasN = eN < e;
      const hasS = eS < e;
      const hasW = eW < e;
      const hasE = eE < e;
      const stairN = hasN && edgeStair(tx, ty, 'N');
      const stairS = hasS && edgeStair(tx, ty, 'S');
      const stairW = hasW && edgeStair(tx, ty, 'W');
      const stairE = hasE && edgeStair(tx, ty, 'E');

      // Subtle scenic hilltop tuft / pebble on natural interior elevated plateaus
      if (!hasN && !hasS && !hasW && !hasE && isTileElevatable(tile) && tile !== 'ruin_floor' && !isRoadTile(tile)) {
        const h = terrainHash(tx, ty, 5581);
        if (h < 0.14) {
          const gx = px + 6 + ((tx * 11) % 18);
          const gy = py + 8 + ((ty * 7) % 16);
          ctx.fillStyle = rim.shadow;
          ctx.fillRect(gx, gy + 2, 5, 1);
          ctx.fillStyle = rim.hi;
          ctx.fillRect(gx, gy + 1, 1, 1);
          ctx.fillRect(gx + 2, gy, 1, 2);
          ctx.fillRect(gx + 4, gy + 1, 1, 1);
          if (h < 0.045 && (regionId === 'heartlands' || regionId === 'suncrest_highlands')) {
            ctx.fillStyle = regionId === 'heartlands' ? '#f5e898' : '#ffe38c';
            ctx.fillRect(gx + 2, gy - 1, 1, 1);
          }
        }
      }

      // North crest sunlit bevel or carved back-ridge stairway
      if (hasN) {
        const x0 = hasW ? px + 4 : px;
        const x1 = hasE ? px + TILE_PX - 4 : px + TILE_PX;
        const w = Math.max(0, x1 - x0);
        if (!stairN) {
          ctx.fillStyle = pal.rimOutline;
          ctx.fillRect(x0, py, w, 1);
          ctx.fillStyle = pal.rockMid;
          ctx.fillRect(x0, py + 1, w, 1);
          ctx.fillStyle = rim.hi;
          ctx.fillRect(x0, py + 2, w, 2);
          ctx.fillStyle = rim.mid;
          ctx.fillRect(x0, py + 4, w, 1);
        } else {
          // Clearly marked back-of-hill (north) carved stone stairway + approach apron + lantern bollards
          const leftAlso = getElev(tx - 1, ty) === e && edgeStair(tx - 1, ty, 'N');
          const rightAlso = getElev(tx + 1, ty) === e && edgeStair(tx + 1, ty, 'N');
          const sx = leftAlso ? px : px + 4;
          const sw = TILE_PX - (leftAlso ? 0 : 4) - (rightAlso ? 0 : 4);
          // Worn stone landing pad extending slightly down the back side & onto crest
          ctx.fillStyle = pal.stairShadow;
          ctx.fillRect(sx, py - 9, sw, 20);
          for (let i = 0; i < 5; i++) {
            const ry = py - 8 + i * 4;
            // Subtle perspective darkening on lower descending back steps
            ctx.fillStyle = i <= 1 ? pal.stairMid : pal.stairTop;
            ctx.fillRect(sx, ry, sw, 2);
            ctx.fillStyle = i === 0 ? pal.stairShadow : pal.stairMid;
            ctx.fillRect(sx, ry + 2, sw, 1);
            ctx.fillStyle = pal.stairShadow;
            ctx.fillRect(sx, ry + 3, sw, 1);
          }
          // Subtle downward/receding step seam lines
          ctx.fillStyle = pal.stairShadow;
          ctx.fillRect(sx + Math.floor(sw * 0.5), py - 8, 1, 18);

          // Flanking carved stone trail bollards with warm brass/amber waypost caps
          if (!leftAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px, py - 9, 4, 20);
            ctx.fillStyle = pal.stairRail;
            ctx.fillRect(px + 1, py - 8, 2, 18);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px + 1, py - 2, 2, 11);
            // Warm amber cairn cap rising at the ridge lip
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px, py - 5, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px + 1, py - 5, 2, 2);
          }
          if (!rightAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px + TILE_PX - 4, py - 9, 4, 20);
            ctx.fillStyle = pal.stairRail;
            ctx.fillRect(px + TILE_PX - 3, py - 8, 2, 18);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px + TILE_PX - 3, py - 2, 2, 11);
            // Warm amber cairn cap rising at the ridge lip
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px + TILE_PX - 4, py - 5, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px + TILE_PX - 3, py - 5, 2, 2);
          }
        }
      }

      // West side cliff rim (warm sunlit side) or carved side stairway
      if (hasW) {
        const y0 = hasN ? py + 4 : py;
        const y1 = hasS ? py + 16 : py + TILE_PX;
        const h = Math.max(0, y1 - y0);
        if (stairW) {
          const topAlso = getElev(tx, ty - 1) === e && edgeStair(tx, ty - 1, 'W');
          const botAlso = getElev(tx, ty + 1) === e && edgeStair(tx, ty + 1, 'W');
          const sy = topAlso ? py : py + 4;
          const sh = TILE_PX - (topAlso ? 0 : 4) - (botAlso ? 0 : 4);
          ctx.fillStyle = pal.stairShadow;
          ctx.fillRect(px - 6, sy, 16, sh);
          for (let i = 0; i < 4; i++) {
            const rx = px - 5 + i * 4;
            ctx.fillStyle = i === 0 ? pal.stairMid : pal.stairTop;
            ctx.fillRect(rx, sy, 2, sh);
            ctx.fillStyle = pal.stairMid;
            ctx.fillRect(rx + 2, sy, 1, sh);
            ctx.fillStyle = pal.stairShadow;
            ctx.fillRect(rx + 3, sy, 1, sh);
          }
          if (!topAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px - 6, py, 16, 4);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px - 5, py + 1, 14, 2);
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px - 1, py, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px, py + 1, 2, 1);
          }
          if (!botAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px - 6, py + TILE_PX - 4, 16, 4);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px - 5, py + TILE_PX - 3, 14, 2);
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px - 1, py + TILE_PX - 4, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px, py + TILE_PX - 3, 2, 1);
          }
        } else {
          ctx.fillStyle = pal.rimOutline;
          ctx.fillRect(px, y0, 1, h);
          ctx.fillStyle = pal.rockHi;
          ctx.fillRect(px + 1, y0, 2, h);
          ctx.fillStyle = pal.rockDark;
          ctx.fillRect(px + 3, y0, 1, h);
          ctx.fillStyle = rim.hi;
          ctx.fillRect(px + 4, y0, 1, h);
          // Slight horizontal strata ticks on west bevel
          for (let sy = y0 + 4; sy < y1 - 2; sy += 7) {
            ctx.fillStyle = pal.rockCrack;
            ctx.fillRect(px + 1, sy, 2, 1);
          }
        }
      }

      // East side cliff rim (cool shaded side) or carved side stairway
      if (hasE) {
        const y0 = hasN ? py + 4 : py;
        const y1 = hasS ? py + 16 : py + TILE_PX;
        const h = Math.max(0, y1 - y0);
        if (stairE) {
          const topAlso = getElev(tx, ty - 1) === e && edgeStair(tx, ty - 1, 'E');
          const botAlso = getElev(tx, ty + 1) === e && edgeStair(tx, ty + 1, 'E');
          const sy = topAlso ? py : py + 4;
          const sh = TILE_PX - (topAlso ? 0 : 4) - (botAlso ? 0 : 4);
          ctx.fillStyle = pal.stairShadow;
          ctx.fillRect(px + TILE_PX - 10, sy, 16, sh);
          for (let i = 0; i < 4; i++) {
            const rx = px + TILE_PX - 9 + i * 4;
            ctx.fillStyle = i === 3 ? pal.stairMid : pal.stairTop;
            ctx.fillRect(rx, sy, 2, sh);
            ctx.fillStyle = pal.stairMid;
            ctx.fillRect(rx + 2, sy, 1, sh);
            ctx.fillStyle = pal.stairShadow;
            ctx.fillRect(rx + 3, sy, 1, sh);
          }
          if (!topAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px + TILE_PX - 10, py, 16, 4);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px + TILE_PX - 9, py + 1, 14, 2);
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px + TILE_PX - 3, py, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px + TILE_PX - 2, py + 1, 2, 1);
          }
          if (!botAlso) {
            ctx.fillStyle = pal.rimOutline;
            ctx.fillRect(px + TILE_PX - 10, py + TILE_PX - 4, 16, 4);
            ctx.fillStyle = pal.stairRailHi;
            ctx.fillRect(px + TILE_PX - 9, py + TILE_PX - 3, 14, 2);
            ctx.fillStyle = '#d49d3a';
            ctx.fillRect(px + TILE_PX - 3, py + TILE_PX - 4, 4, 3);
            ctx.fillStyle = '#fff0a8';
            ctx.fillRect(px + TILE_PX - 2, py + TILE_PX - 3, 2, 1);
          }
        } else {
          ctx.fillStyle = pal.rimOutline;
          ctx.fillRect(px + 31, y0, 1, h);
          ctx.fillStyle = pal.rockDark;
          ctx.fillRect(px + 29, y0, 2, h);
          ctx.fillStyle = pal.rockMid;
          ctx.fillRect(px + 28, y0, 1, h);
          ctx.fillStyle = rim.shadow;
          ctx.fillRect(px + 27, y0, 1, h);
          for (let sy = y0 + 5; sy < y1 - 2; sy += 7) {
            ctx.fillStyle = pal.rockCrack;
            ctx.fillRect(px + 29, sy, 2, 1);
          }
        }
      }

      // Rounded NW / NE outer ridge corners (skip when occupied by stair bollards)
      if (hasN && hasW && !stairN && !stairW) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px + 2, py + 1, 2, 1);
        ctx.fillRect(px + 1, py + 2, 1, 2);
        ctx.fillStyle = pal.rockHi;
        ctx.fillRect(px + 2, py + 2, 2, 2);
        ctx.fillStyle = rim.hi;
        ctx.fillRect(px + 3, py + 3, 2, 2);
      }
      if (hasN && hasE && !stairN && !stairE) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px + 28, py + 1, 2, 1);
        ctx.fillRect(px + 30, py + 2, 1, 2);
        ctx.fillStyle = pal.rockMid;
        ctx.fillRect(px + 28, py + 2, 2, 2);
        ctx.fillStyle = rim.hi;
        ctx.fillRect(px + 27, py + 3, 2, 2);
      }

      // Inner concave corner notches for seamless curving plateaus
      if (!hasN && !hasW && getElev(tx - 1, ty - 1) < e) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px, py, 2, 2);
        ctx.fillStyle = pal.rockHi;
        ctx.fillRect(px + 2, py, 2, 2);
        ctx.fillRect(px, py + 2, 2, 2);
        ctx.fillStyle = rim.hi;
        ctx.fillRect(px + 2, py + 2, 2, 2);
      }
      if (!hasN && !hasE && getElev(tx + 1, ty - 1) < e) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px + 30, py, 2, 2);
        ctx.fillStyle = pal.rockDark;
        ctx.fillRect(px + 28, py, 2, 2);
        ctx.fillRect(px + 30, py + 2, 2, 2);
        ctx.fillStyle = rim.shadow;
        ctx.fillRect(px + 28, py + 2, 2, 2);
      }
      if (!hasS && !hasW && getElev(tx - 1, ty + 1) < e) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px, py + 28, 3, 4);
        ctx.fillStyle = pal.rockMid;
        ctx.fillRect(px + 1, py + 29, 3, 3);
        ctx.fillStyle = rim.hi;
        ctx.fillRect(px + 1, py + 27, 3, 1);
      }
      if (!hasS && !hasE && getElev(tx + 1, ty + 1) < e) {
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(px + 29, py + 28, 3, 4);
        ctx.fillStyle = pal.rockDark;
        ctx.fillRect(px + 28, py + 29, 3, 3);
        ctx.fillStyle = rim.hi;
        ctx.fillRect(px + 28, py + 27, 3, 1);
      }

      // Hero feature: South-facing Final Fantasy striated terraced cliff escarpment!
      if (hasS) {
        const drop = e - eS;
        const wallH = drop >= 2 ? 20 : 15;
        const wallTopY = py + TILE_PX - wallH;
        const southTile = getTile(tx, ty + 1);
        const isWaterfall = southTile === 'water' && !hasW && !hasE;

        if (stairS && southTile !== 'water' && southTile !== 'ice_sheet') {
          const leftIsRamp = getElev(tx - 1, ty) === e && edgeStair(tx - 1, ty, 'S');
          const rightIsRamp = getElev(tx + 1, ty) === e && edgeStair(tx + 1, ty, 'S');
          drawSouthHillStairway(ctx, px, py, wallTopY, wallH, pal, leftIsRamp, rightIsRamp);
          continue;
        }

        const leftTrim = hasW ? 2 : 0;
        const rightTrim = hasE ? 2 : 0;
        const wx = px + leftTrim;
        const ww = TILE_PX - leftTrim - rightTrim;

        // Main vertical striated rock body
        ctx.fillStyle = pal.rockMid;
        ctx.fillRect(wx, wallTopY, ww, wallH);

        // Rounded dark silhouette edges on outer SW / SE cliff corners
        if (hasW) {
          ctx.fillStyle = pal.rimOutline;
          ctx.fillRect(px + 1, wallTopY, 1, wallH - 2);
          ctx.fillRect(px + 2, py + TILE_PX - 2, 1, 2);
          ctx.fillStyle = pal.rockHi;
          ctx.fillRect(px + 2, wallTopY, 3, wallH - 2);
        }
        if (hasE) {
          ctx.fillStyle = pal.rimOutline;
          ctx.fillRect(px + TILE_PX - 2, wallTopY, 1, wallH - 2);
          ctx.fillRect(px + TILE_PX - 3, py + TILE_PX - 2, 1, 2);
          ctx.fillStyle = pal.rockDark;
          ctx.fillRect(px + TILE_PX - 5, wallTopY, 3, wallH - 2);
        }

        // Under-lip dark overhang shadow band
        ctx.fillStyle = pal.rockDark;
        ctx.fillRect(wx, wallTopY, ww, 3);
        ctx.fillStyle = pal.rockCrack;
        ctx.fillRect(wx, wallTopY, ww, 1);

        // Classic 16-bit layered horizontal cliff strata & beveled rock blocks
        const h1 = terrainHash(tx, ty, 1901);
        const midBandY = wallTopY + Math.floor(wallH * 0.42);
        ctx.fillStyle = pal.rockHi;
        ctx.fillRect(wx + 1, wallTopY + 3, Math.max(0, ww - 2), 2);
        ctx.fillRect(wx + 2, midBandY, Math.max(0, ww - 4), 2);

        if (drop >= 2) {
          // Extra mid-cliff ledge line for dramatic 2-tier sheer drops
          ctx.fillStyle = pal.rockCrack;
          ctx.fillRect(wx, midBandY - 1, ww, 1);
          ctx.fillStyle = rim.hi;
          ctx.fillRect(wx + 3, midBandY - 2, Math.max(0, ww - 6), 1);
        }

        // Darker lower rock skirt + contact seam
        ctx.fillStyle = pal.rockDark;
        ctx.fillRect(wx, py + TILE_PX - 4, ww, 3);
        ctx.fillStyle = pal.rockBase;
        ctx.fillRect(wx + (hasW ? 1 : 0), py + TILE_PX - 1, Math.max(0, ww - (hasW ? 1 : 0) - (hasE ? 1 : 0)), 1);

        // Staggered vertical crevices & sunlit rock ribs (deterministic per tile)
        const c1 = wx + 5 + ((tx * 7 + ty * 3) & 3);
        const c2 = wx + 15 + ((tx * 5 + ty * 11) & 3);
        const c3 = wx + 23 + ((tx * 3 + ty * 7) & 2);
        const drawRib = (rx: number, topOff: number, len: number) => {
          if (rx <= wx + 1 || rx >= wx + ww - 2) return;
          ctx.fillStyle = pal.rockCrack;
          ctx.fillRect(rx, wallTopY + topOff, 1, len);
          ctx.fillStyle = pal.rockHi;
          ctx.fillRect(rx + 1, wallTopY + topOff + 1, 1, Math.max(1, len - 2));
        };
        drawRib(c1, 2, wallH - 4);
        drawRib(c2, 3, wallH - 5);
        drawRib(c3, 2, wallH - 4);

        // Horizontal fracture notch
        if (h1 > 0.28) {
          ctx.fillStyle = pal.rockCrack;
          ctx.fillRect(wx + 4, midBandY + 3, Math.min(8, ww - 6), 1);
        }
        if (h1 < 0.72 && ww > 14) {
          ctx.fillStyle = pal.rockCrack;
          ctx.fillRect(wx + ww - 11, wallTopY + 6, 7, 1);
        }

        // Province signature cliff accents!
        if (!isWaterfall) {
          if (pal.accentKind === 'vines' && h1 < 0.44) {
            const vx = wx + 5 + Math.floor(h1 * 38);
            if (vx < wx + ww - 5) {
              ctx.fillStyle = pal.accentA;
              ctx.fillRect(vx, wallTopY, 2, 7);
              ctx.fillRect(vx + 2, wallTopY + 1, 1, 5);
              ctx.fillRect(vx + 1, wallTopY + 7, 1, 3);
              ctx.fillStyle = pal.accentB;
              ctx.fillRect(vx, wallTopY + 2, 1, 3);
              ctx.fillRect(vx + 2, wallTopY + 3, 1, 2);
            }
          } else if (pal.accentKind === 'icicles' && h1 < 0.56) {
            const ix = wx + 4 + ((tx * 9) % Math.max(6, ww - 10));
            ctx.fillStyle = pal.accentA;
            ctx.fillRect(ix, wallTopY + 1, 2, 5);
            ctx.fillRect(ix + 1, wallTopY + 6, 1, 2);
            ctx.fillRect(ix + 6, wallTopY + 1, 2, 4);
            ctx.fillStyle = pal.accentB;
            ctx.fillRect(ix, wallTopY + 1, 1, 4);
            ctx.fillRect(ix + 6, wallTopY + 1, 1, 3);
          } else if (pal.accentKind === 'moss' && h1 < 0.58) {
            const mx = wx + 3 + Math.floor(h1 * 26);
            if (mx < wx + ww - 6) {
              ctx.fillStyle = pal.accentA;
              ctx.fillRect(mx, wallTopY, 5, 4);
              ctx.fillRect(mx + 1, wallTopY + 4, 2, 4);
              ctx.fillStyle = pal.accentB;
              ctx.fillRect(mx + 1, wallTopY + 1, 2, 2);
            }
          } else if (pal.accentKind === 'strata') {
            ctx.fillStyle = pal.accentA;
            ctx.fillRect(wx + 1, wallTopY + 5, Math.max(0, ww - 2), 1);
            ctx.fillStyle = pal.accentB;
            ctx.fillRect(wx + 1, wallTopY + 9, Math.max(0, ww - 2), 2);
          } else if (pal.accentKind === 'magma' && h1 < 0.36) {
            const pulse = 0.6 + 0.4 * Math.sin(time * 3.1 + tx * 1.7 + ty);
            const fx = wx + 6 + Math.floor(h1 * 34);
            if (fx < wx + ww - 5) {
              ctx.fillStyle = pal.accentA;
              ctx.fillRect(fx, wallTopY + 4, 2, 7);
              ctx.fillRect(fx + 1, wallTopY + 7, 3, 2);
              ctx.globalAlpha = pulse;
              ctx.fillStyle = pal.accentB;
              ctx.fillRect(fx, wallTopY + 5, 1, 4);
              ctx.fillRect(fx + 2, wallTopY + 7, 1, 1);
              ctx.globalAlpha = 1;
            }
          }
        }

        // Scalloped overhanging turf crest hugging the cliff top
        ctx.fillStyle = rim.hi;
        ctx.fillRect(wx, wallTopY - 3, ww, 2);
        ctx.fillStyle = rim.base;
        ctx.fillRect(wx, wallTopY - 1, ww, 2);

        // Organic hanging turf scallops along the rim
        const scOff = (tx * 3) & 3;
        ctx.fillStyle = rim.mid;
        for (let sx = wx + 1 + (scOff & 1); sx < wx + ww - 4; sx += 7) {
          ctx.fillRect(sx, wallTopY + 1, 4, 2);
          ctx.fillStyle = rim.shadow;
          ctx.fillRect(sx + 1, wallTopY + 3, 2, 1);
          ctx.fillStyle = rim.mid;
        }

        // Crisp dark rim underside crease
        ctx.fillStyle = pal.rimOutline;
        ctx.fillRect(wx, wallTopY + 1, 1, 1);
        ctx.fillRect(wx + ww - 1, wallTopY + 1, 1, 1);

        // Animated waterfall cascade whenever a wide elevated cliff overhangs water!
        if (isWaterfall) {
          drawCliffWaterfall(ctx, px, py, wallTopY, wallH, pal, tx, time);
        }
      }
    }
  }
}

/**
 * Draws gentle, slow-moving overhead cloud shadows sweeping diagonally across the
 * sunlit overworld during Dawn/Day/Dusk (inspired by Chrono Trigger & FF6).
 */
export function drawDriftingCloudShadows(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  width: number,
  height: number,
  time: number,
  timeOfDay: number,
  weather: WeatherType,
  regionId: RegionId = 'heartlands'
) {
  if (weather === 'fog' || weather === 'blood_moon') return;
  // Visible mainly during lit daytime hours (0.20 .. 0.80)
  if (timeOfDay <= 0.2 || timeOfDay >= 0.8) return;

  const dayArc = Math.sin(((timeOfDay - 0.2) / 0.6) * Math.PI);
  const baseAlpha =
    weather === 'rain' || weather === 'frost_gale'
      ? 0.085 * dayArc
      : regionId === 'ashen_marches'
        ? 0.075 * dayArc
        : 0.055 * dayArc;
  if (baseAlpha < 0.012) return;

  const spacingX = 440;
  const spacingY = 320;
  const driftX = time * 11;
  const driftY = time * 4.5;

  const minIx = Math.floor((camX - driftX - 240) / spacingX);
  const maxIx = Math.ceil((camX + width - driftX + 240) / spacingX);
  const minIy = Math.floor((camY - driftY - 180) / spacingY);
  const maxIy = Math.ceil((camY + height - driftY + 180) / spacingY);

  ctx.save();
  ctx.fillStyle =
    regionId === 'ashen_marches'
      ? `rgba(18, 12, 16, ${baseAlpha.toFixed(3)})`
      : `rgba(12, 22, 38, ${baseAlpha.toFixed(3)})`;

  for (let iy = minIy; iy <= maxIy; iy++) {
    for (let ix = minIx; ix <= maxIx; ix++) {
      const h = terrainHash(ix, iy, 6421);
      if (h > 0.68) continue;
      const cx = ix * spacingX + driftX + (h * 180 - 90);
      const cy = iy * spacingY + driftY + ((terrainHash(ix, iy, 6449) - 0.5) * 140);
      const rx = 105 + h * 95;
      const ry = 46 + h * 42;

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, -0.18, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.45, cy - ry * 0.18, rx * 0.58, ry * 0.62, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.42, cy + ry * 0.14, rx * 0.52, ry * 0.55, -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface NearestCliffStair {
  tx: number;
  ty: number;
  dir: CliffDir;
  dist: number;
}

const ALL_CLIFF_DIRS: readonly CliffDir[] = ['S', 'N', 'W', 'E'];

/**
 * Finds the nearest carved hill staircase within `maxRadius` tiles that connects
 * the player's current elevation to an adjacent elevation level (preferring
 * `preferredTargetElev` if the player just bumped into a higher or lower rim).
 */
export function findNearestCliffStair(
  originTx: number,
  originTy: number,
  getElev: (tx: number, ty: number) => ElevationLevel,
  hasEdgeStair: (tx: number, ty: number, dir: CliffDir) => boolean,
  preferredTargetElev?: ElevationLevel | null,
  maxRadius = 20
): NearestCliffStair | null {
  const curElev = getElev(originTx, originTy);
  let bestPreferred: NearestCliffStair | null = null;
  let bestAny: NearestCliffStair | null = null;

  for (let r = 0; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const tx = originTx + dx;
        const ty = originTy + dy;
        const e = getElev(tx, ty);
        if (e === 0) continue;

        for (let di = 0; di < ALL_CLIFF_DIRS.length; di++) {
          const dir = ALL_CLIFF_DIRS[di];
          if (!hasEdgeStair(tx, ty, dir)) continue;
          const [odx, ody] = getDirOffset(dir);
          const lowElev = getElev(tx + odx, ty + ody);
          const connectsCur = e === curElev || lowElev === curElev;
          if (!connectsCur) continue;

          const otherElev = e === curElev ? lowElev : e;
          const dist = Math.hypot(dx, dy);
          if (!bestAny || dist < bestAny.dist) {
            bestAny = { tx, ty, dir, dist };
          }
          if (
            preferredTargetElev !== null &&
            preferredTargetElev !== undefined &&
            otherElev === preferredTargetElev
          ) {
            if (!bestPreferred || dist < bestPreferred.dist) {
              bestPreferred = { tx, ty, dir, dist };
            }
          }
        }
      }
    }
    if (bestPreferred) return bestPreferred;
  }
  return bestAny;
}

function drawPixelChevron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: 'up' | 'down' | 'left' | 'right',
  fill: string,
  outline = '#140f0a'
) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const drawPts = (pts: ReadonlyArray<[number, number]>, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < pts.length; i++) {
      ctx.fillRect(x + pts[i][0], y + pts[i][1], 2, 2);
    }
  };

  if (dir === 'up') {
    const core: Array<[number, number]> = [
      [-1, -3],
      [-3, -1],
      [1, -1],
      [-5, 1],
      [3, 1],
    ];
    ctx.fillStyle = outline;
    for (const [ox, oy] of core) ctx.fillRect(x + ox - 1, y + oy - 1, 4, 4);
    drawPts(core, fill);
  } else if (dir === 'down') {
    const core: Array<[number, number]> = [
      [-5, -3],
      [3, -3],
      [-3, -1],
      [1, -1],
      [-1, 1],
    ];
    ctx.fillStyle = outline;
    for (const [ox, oy] of core) ctx.fillRect(x + ox - 1, y + oy - 1, 4, 4);
    drawPts(core, fill);
  } else if (dir === 'left') {
    const core: Array<[number, number]> = [
      [-3, -1],
      [-1, -3],
      [-1, 1],
      [1, -5],
      [1, 3],
    ];
    ctx.fillStyle = outline;
    for (const [ox, oy] of core) ctx.fillRect(x + ox - 1, y + oy - 1, 4, 4);
    drawPts(core, fill);
  } else {
    const core: Array<[number, number]> = [
      [1, -1],
      [-1, -3],
      [-1, 1],
      [-3, -5],
      [-3, 3],
    ];
    ctx.fillStyle = outline;
    for (const [ox, oy] of core) ctx.fillRect(x + ox - 1, y + oy - 1, 4, 4);
    drawPts(core, fill);
  }
}

/**
 * Draws diegetic back-of-hill (north) and side (west/east) stair ridge indicators
 * ABOVE trees and ground actors so occluded staircases stay unmistakable, plus a
 * gentle directional pointer arrow whenever the player presses into a solid cliff.
 */
export function drawHillStairIndicators(
  ctx: CanvasRenderingContext2D,
  startTx: number,
  endTx: number,
  startTy: number,
  endTy: number,
  getElev: (tx: number, ty: number) => ElevationLevel,
  hasEdgeStair: (tx: number, ty: number, dir: CliffDir) => boolean,
  playerX: number,
  playerY: number,
  time: number,
  timeOfDay: number,
  cliffHint?: { stair: NearestCliffStair; alpha: number } | null,
  getTile?: (tx: number, ty: number) => TileType
) {
  const isNightish = timeOfDay < 0.22 || timeOfDay > 0.75;
  const ptx = Math.floor(playerX / TILE_PX);
  const pty = Math.floor(playerY / TILE_PX);
  const pElev = getElev(ptx, pty);
  const bob = Math.sin(time * 3.4) * 2.2;
  const glowPulse = 0.5 + 0.5 * Math.sin(time * 2.5);

  ctx.save();

  for (let ty = startTy; ty <= endTy; ty++) {
    const py = ty * TILE_PX;
    for (let tx = startTx; tx <= endTx; tx++) {
      const e = getElev(tx, ty);
      if (e === 0) continue;
      if (getTile && !canRenderCliffOnTile(getTile(tx, ty))) continue;
      const px = tx * TILE_PX;

      // North (back-of-hill) stairs — always visible peek markers even through foliage
      if (hasEdgeStair(tx, ty, 'N')) {
        const leftAlso = getElev(tx - 1, ty) === e && hasEdgeStair(tx - 1, ty, 'N');
        if (!leftAlso) {
          const rightAlso = getElev(tx + 1, ty) === e && hasEdgeStair(tx + 1, ty, 'N');
          const midX = rightAlso ? px + TILE_PX : px + 16;
          const dist = Math.hypot(midX - playerX, py - playerY);

          // Subtle warm lantern glow on flanking back-ridge bollards
          const haloAlpha = isNightish ? 0.28 + glowPulse * 0.14 : 0.14 + glowPulse * 0.06;
          ctx.fillStyle = `rgba(255, 214, 108, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px + 2, py - 4, isNightish ? 9 : 6, 0, Math.PI * 2);
          ctx.arc((rightAlso ? px + TILE_PX * 2 : px + TILE_PX) - 2, py - 4, isNightish ? 9 : 6, 0, Math.PI * 2);
          ctx.fill();

          // Small golden ridge chevron pointing the way over the back slope
          const chevronAlpha = dist < 240 ? 0.92 : dist < 440 ? 0.62 : 0.36;
          ctx.globalAlpha = chevronAlpha;
          // If player is below/north of ridge, point DOWN onto hilltop; if on hilltop/south, point UP over back crest
          const pointing = playerY < py ? 'down' : 'up';
          drawPixelChevron(ctx, midX, py - 8 + (pointing === 'up' ? -bob : bob), pointing, '#ffd972');
          if (dist < 190) {
            ctx.fillStyle = 'rgba(18, 13, 8, 0.78)';
            ctx.fillRect(Math.round(midX - 18), Math.round(py - 24 - bob * 0.5), 36, 11);
            ctx.fillStyle = '#fae193';
            ctx.font = '700 8px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(pElev >= e ? 'STEPS' : 'CLIMB', midX, Math.round(py - 16 - bob * 0.5));
          }
          ctx.globalAlpha = 1;
        }
      }

      // West side stair subtle ridge marker
      if (hasEdgeStair(tx, ty, 'W')) {
        const topAlso = getElev(tx, ty - 1) === e && hasEdgeStair(tx, ty - 1, 'W');
        if (!topAlso) {
          const botAlso = getElev(tx, ty + 1) === e && hasEdgeStair(tx, ty + 1, 'W');
          const midY = botAlso ? py + TILE_PX : py + 16;
          const dist = Math.hypot(px - playerX, midY - playerY);
          const chevronAlpha = dist < 220 ? 0.85 : dist < 380 ? 0.48 : 0.24;
          ctx.globalAlpha = chevronAlpha;
          const pointing = playerX < px ? 'right' : 'left';
          drawPixelChevron(ctx, px - 6 + (pointing === 'left' ? -bob : bob), midY, pointing, '#f5d273');
          ctx.globalAlpha = 1;
        }
      }

      // East side stair subtle ridge marker
      if (hasEdgeStair(tx, ty, 'E')) {
        const topAlso = getElev(tx, ty - 1) === e && hasEdgeStair(tx, ty - 1, 'E');
        if (!topAlso) {
          const botAlso = getElev(tx, ty + 1) === e && hasEdgeStair(tx, ty + 1, 'E');
          const midY = botAlso ? py + TILE_PX : py + 16;
          const dist = Math.hypot(px + TILE_PX - playerX, midY - playerY);
          const chevronAlpha = dist < 220 ? 0.85 : dist < 380 ? 0.48 : 0.24;
          ctx.globalAlpha = chevronAlpha;
          const pointing = playerX > px + TILE_PX ? 'left' : 'right';
          drawPixelChevron(ctx, px + TILE_PX + 6 + (pointing === 'right' ? bob : -bob), midY, pointing, '#f5d273');
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  // Contextual nearest-stair compass pointer (appears briefly ONLY when bumping a solid cliff wall)
  if (cliffHint && cliffHint.alpha > 0.02) {
    const st = cliffHint.stair;
    const targetX = st.tx * TILE_PX + 16;
    const targetY = st.ty * TILE_PX + 16;
    const ang = Math.atan2(targetY - playerY, targetX - playerX);
    const orbit = 28 + Math.sin(time * 7) * 2.5;
    const ax = playerX + Math.cos(ang) * orbit;
    const ay = playerY + Math.sin(ang) * orbit;

    ctx.globalAlpha = Math.min(1, cliffHint.alpha);

    // Rotated crisp golden pointer triangle pointing toward nearest staircase
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = '#140f0a';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd966';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-3.5, -4);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Compact label telling whether those stairs are on the Back/Front/East/West of the hill
    const sideLabel =
      st.dir === 'N' ? 'Back' : st.dir === 'S' ? 'Front' : st.dir === 'W' ? 'West' : 'East';
    const tilesAway = Math.max(1, Math.round(st.dist));
    const text = `Stairs (${sideLabel}) · ${tilesAway}m`;
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    const tw = Math.max(82, ctx.measureText(text).width + 12);
    const lx = Math.round(playerX - tw / 2);
    const ly = Math.round(playerY - 38);
    ctx.fillStyle = 'rgba(16, 12, 8, 0.88)';
    ctx.fillRect(lx, ly, Math.round(tw), 14);
    ctx.strokeStyle = '#d4a14a';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx, ly, Math.round(tw), 14);
    ctx.fillStyle = '#ffe285';
    ctx.textAlign = 'center';
    ctx.fillText(text, playerX, ly + 10);

    // Also pulse a golden beacon ring around the target staircase if it is inside the viewport
    const inView =
      st.tx >= startTx && st.tx <= endTx && st.ty >= startTy && st.ty <= endTy;
    if (inView) {
      const [odx, ody] = getDirOffset(st.dir);
      const bx = targetX + odx * 12;
      const by = targetY + ody * 12;
      const rad = 11 + Math.sin(time * 6) * 3;
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

/**
 * Shades a hex minimap color with classic RPG topographic elevation brightness,
 * dark south-facing cliff contour rims, and high-visibility golden stair tiles
 * so hills & back/side stairways are easy to read on the minimap.
 */
export function shadeMinimapColorForElevation(
  hex: string,
  elevation: number,
  isSouthCliff = false,
  isRamp = false
): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  if (elevation <= 0 && !isSouthCliff && !isRamp) return hex;

  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return hex;

  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0');

  // Blend stairs strongly toward warm sunlit gold so N/S/E/W stairs stand out on grass, ash, and snow
  if (isRamp) {
    const mix = 0.74;
    const nr = r * (1 - mix) + 242 * mix;
    const ng = g * (1 - mix) + 198 * mix;
    const nb = b * (1 - mix) + 82 * mix;
    return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
  }

  let dr = 0;
  let dg = 0;
  let db = 0;

  if (isSouthCliff) {
    dr = -38;
    dg = -38;
    db = -34;
  } else if (elevation === 1) {
    dr = 16;
    dg = 18;
    db = 12;
  } else if (elevation >= 2) {
    dr = 32;
    dg = 35;
    db = 24;
  }

  return `#${toHex(r + dr)}${toHex(g + dg)}${toHex(b + db)}`;
}

import type { FloorMapData, TileType } from '../types/game';

export const INTERIOR_LAYOUT_VERSION = 3;

const BUILDING_WALL_TILES = new Set<TileType>([
  'wood_wall',
  'stone_wall',
  'brick_wall',
  'wood_palisade',
]);

export function isBuildingWallTile(tile: TileType): boolean {
  return BUILDING_WALL_TILES.has(tile);
}

/**
 * Inspects the live exterior tiles around a building door so the generated interior
 * uses the exact same wall material (wood, stone, brick, or palisade) as the outside.
 */
export function detectExteriorBuildingWall(
  doorTx: number,
  doorTy: number,
  readTile: (tx: number, ty: number) => TileType,
  recordedWall?: TileType,
  fallback: TileType = 'wood_wall'
): TileType {
  const weights: Partial<Record<TileType, number>> = {};
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const t = readTile(doorTx + dx, doorTy + dy);
      if (!BUILDING_WALL_TILES.has(t)) continue;
      const w = dx === 0 || dy === 0 ? 3 : 1;
      weights[t] = (weights[t] ?? 0) + w;
    }
  }
  let bestWall: TileType | null = null;
  let bestWeight = 0;
  for (const candidate of ['brick_wall', 'stone_wall', 'wood_wall', 'wood_palisade'] as const) {
    const w = weights[candidate] ?? 0;
    if (w > bestWeight) {
      bestWeight = w;
      bestWall = candidate;
    }
  }
  if (bestWall) return bestWall;
  if (recordedWall && BUILDING_WALL_TILES.has(recordedWall)) return recordedWall;
  return BUILDING_WALL_TILES.has(fallback) ? fallback : 'wood_wall';
}

/**
 * Re-skins an existing interior floor's perimeter & structural partition walls to match
 * the building's current exterior wall material without touching placed furniture or chests.
 */
export function syncInteriorFloorWalls(floor: FloorMapData, targetWall: TileType): boolean {
  if (!BUILDING_WALL_TILES.has(targetWall)) return false;
  const { width, height, tiles } = floor;
  const prevWall = floor.wallTile;
  let changed = prevWall !== targetWall;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const cur = tiles[idx];
      if (!BUILDING_WALL_TILES.has(cur) || cur === targetWall) continue;
      const isPerimeter = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      if (isPerimeter || !floor.playerModified || cur === prevWall) {
        tiles[idx] = targetWall;
        changed = true;
      }
    }
  }
  if (changed) {
    floor.wallTile = targetWall;
  }
  return changed;
}

export type InteriorBuildingKind =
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

export interface BuildingInteriorSpec {
  width: number;
  height: number;
  wallTile: TileType;
  floorTile: TileType;
  hasSecondFloor: boolean;
}

export function getBuildingInteriorSpec(kind: InteriorBuildingKind): BuildingInteriorSpec {
  const isStoneWall =
    kind === 'hall' ||
    kind === 'smithy' ||
    kind === 'storehouse' ||
    kind === 'apothecary' ||
    kind === 'butchery' ||
    kind === 'tavern' ||
    kind === 'brewery';
  const isStoneFloor = kind === 'hall' || kind === 'smithy' || kind === 'brewery';

  let width = 13;
  let height = 9;
  if (kind === 'hall' || kind === 'tavern') {
    width = 17;
    height = 13;
  } else if (
    kind === 'smithy' ||
    kind === 'millhouse' ||
    kind === 'apothecary' ||
    kind === 'storehouse' ||
    kind === 'brewery'
  ) {
    width = 15;
    height = 11;
  } else if (kind === 'house') {
    width = 11;
    height = 9;
  }

  return {
    width,
    height,
    wallTile: isStoneWall ? 'stone_wall' : 'wood_wall',
    floorTile: isStoneFloor ? 'stone_floor' : 'wood_floor',
    hasSecondFloor:
      kind === 'hall' || kind === 'tavern' || kind === 'millhouse' || kind === 'storehouse',
  };
}

export function generateBuildingFloorLayout(
  floor: number,
  kind: InteriorBuildingKind,
  overrideDims?: { width: number; height: number; wallTile?: TileType; floorTile?: TileType }
): FloorMapData {
  const spec = getBuildingInteriorSpec(kind);
  const width = overrideDims?.width ?? spec.width;
  const height = overrideDims?.height ?? spec.height;
  const floorTile: TileType = overrideDims?.floorTile ?? spec.floorTile;
  const wall: TileType = overrideDims?.wallTile ?? spec.wallTile;
  // Match interior partitions to the building's exterior wall material for architectural realism
  const partWall: TileType = wall;

  const tiles: TileType[] = new Array(width * height).fill(floorTile);
  const set = (x: number, y: number, tile: TileType) => {
    if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
      tiles[y * width + x] = tile;
    }
  };
  const hWall = (x0: number, x1: number, y: number, gaps: number[] = [], tile: TileType = partWall) => {
    const gapSet = new Set(gaps);
    for (let x = x0; x <= x1; x++) {
      if (!gapSet.has(x)) set(x, y, tile);
    }
  };
  const vWall = (x: number, y0: number, y1: number, gaps: number[] = [], tile: TileType = partWall) => {
    const gapSet = new Set(gaps);
    for (let y = y0; y <= y1; y++) {
      if (!gapSet.has(y)) set(x, y, tile);
    }
  };
  const fillFloor = (x0: number, y0: number, x1: number, y1: number, tile: TileType) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
          tiles[y * width + x] = tile;
        }
      }
    }
  };
  const fillRug = (x0: number, y0: number, x1: number, y1: number) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x > 0 && y > 0 && x < width - 1 && y < height - 1) {
          const cur = tiles[y * width + x];
          if (cur === floorTile || cur === 'wood_floor' || cur === 'stone_floor') {
            tiles[y * width + x] = 'woven_rug';
          }
        }
      }
    }
  };

  // Perimeter walls
  for (let x = 0; x < width; x++) {
    tiles[x] = wall;
    tiles[(height - 1) * width + x] = wall;
  }
  for (let y = 0; y < height; y++) {
    tiles[y * width] = wall;
    tiles[y * width + (width - 1)] = wall;
  }

  const cx = Math.floor(width / 2);
  const useCandelabra =
    kind === 'hall' || kind === 'apothecary' || kind === 'cottage' || kind === 'tavern';

  // Custom player-built houses stay open for player furnishing
  if (kind === 'house') {
    tiles[1 * width + 1] = 'torch_post';
    if (width > 3) tiles[1 * width + (width - 2)] = 'torch_post';
    if (height > 3) tiles[(height - 2) * width + 1] = 'torch_post';
    if (floor === 1) {
      tiles[(height - 1) * width + cx] = 'door';
      tiles[(height - 2) * width + cx] = floorTile;
    } else {
      const stairX = Math.max(1, Math.min(width - 2, width - 3));
      const stairY = Math.max(1, Math.min(height - 2, 2));
      tiles[stairY * width + stairX] = 'stairs_down';
    }
    return {
      width,
      height,
      tiles,
      wallTile: wall,
      floorTile,
      openedChests: [],
      layoutVersion: INTERIOR_LAYOUT_VERSION,
    };
  }

  // Fallback compact lights (overridden/augmented per room below)
  tiles[1 * width + 1] = useCandelabra ? 'candelabra' : 'torch_post';
  if (width > 3) tiles[1 * width + (width - 2)] = useCandelabra ? 'candelabra' : 'torch_post';
  if (height > 3) {
    tiles[(height - 2) * width + 1] =
      kind === 'tavern' || kind === 'brewery' ? 'iron_lantern' : 'torch_post';
  }

  if (floor === 1) {
    tiles[(height - 1) * width + cx] = 'door';

    if (kind === 'hall' && width >= 15 && height >= 11) {
      // Grand Guild / Town Hall: Central Great Hall, NW Archive Study, SW Armory Vault, NE Steward's Office, SE Stairwell Hall
      const leftWallX = 5;
      const rightWallX = width - 6;
      const midY = 6;

      // Warm oak floors inside side chambers
      fillFloor(1, 1, leftWallX - 1, midY - 1, 'wood_floor');
      fillFloor(rightWallX + 1, 1, width - 2, midY - 1, 'wood_floor');

      // Partition walls with 1-2 tile wide archways
      vWall(leftWallX, 1, height - 2, [3, 4, 9], partWall);
      hWall(1, leftWallX - 1, midY, [], partWall);
      vWall(rightWallX, 1, height - 2, [3, 4, 9], partWall);
      hWall(rightWallX + 1, width - 2, midY, [], partWall);

      // Central Great Hall (entry foyer -> grand carpet -> hearth)
      fillRug(cx - 1, 3, cx + 1, height - 2);
      set(cx - 2, 1, 'candelabra');
      set(cx, 1, 'hearth');
      set(cx + 2, 1, 'candelabra');
      set(cx, 5, 'wood_table');
      set(cx - 1, 5, 'oak_stool');
      set(cx + 1, 5, 'oak_stool');
      set(cx - 2, 8, 'oak_bench');
      set(cx + 2, 8, 'oak_bench');
      set(leftWallX + 1, height - 2, 'candelabra');
      set(rightWallX - 1, height - 2, 'candelabra');

      // NW Room: Archive & Study
      fillRug(2, 3, 3, 4);
      set(1, 1, 'candelabra');
      set(2, 1, 'bookshelf');
      set(3, 1, 'bookshelf');
      set(4, 1, 'mirror');
      set(1, 4, 'wood_table');
      set(2, 4, 'oak_stool');
      set(1, 5, 'cupboard');

      // SW Room: Armory Vault
      set(1, midY + 1, 'torch_post');
      set(2, midY + 1, 'weapon_rack');
      set(3, midY + 1, 'weapon_rack');
      set(1, height - 2, 'chest');
      set(2, height - 2, 'oak_bench');

      // NE Room: Steward's Office & Treasury
      fillRug(rightWallX + 2, 3, width - 3, 4);
      set(width - 2, 1, 'candelabra');
      set(rightWallX + 2, 1, 'bookshelf');
      set(width - 3, 1, 'cupboard');
      set(width - 2, 3, 'wood_table');
      set(width - 3, 3, 'oak_stool');
      set(width - 2, 5, 'chest');

      // SE Room: Stairwell Alcove & Coat Room
      set(width - 2, midY + 1, 'candelabra');
      set(width - 3, midY + 2, 'stairs_up');
      set(width - 2, height - 2, 'oak_bench');
      set(rightWallX + 2, height - 2, 'chest');
    } else if (kind === 'tavern' && width >= 15 && height >= 11) {
      // Medieval Inn & Tavern: Spacious Taproom, NW Tap Cellar/Brewroom, NE Kitchen & Pantry, SE Stairwell Alcove
      const leftWallX = 5;
      const rightWallX = width - 6;
      const northWallY = 5;

      // Stone hearth floor in brewroom & kitchen
      fillFloor(1, 1, leftWallX - 1, northWallY - 1, 'stone_floor');
      fillFloor(rightWallX + 1, 1, width - 2, northWallY - 1, 'stone_floor');

      // Partition walls separating back-of-house rooms from the bustling taproom
      vWall(leftWallX, 1, northWallY, [3], partWall);
      hWall(1, leftWallX, northWallY, [3], partWall);
      vWall(rightWallX, 1, northWallY, [3], partWall);
      hWall(rightWallX, width - 2, northWallY, [width - 4], partWall);

      // Separate cozy east corner stair landing (open to taproom)
      vWall(rightWallX + 1, height - 4, height - 2, [height - 3], partWall);
      hWall(rightWallX + 1, width - 2, height - 5, [width - 4], partWall);

      // Central Hearth & Common Taproom
      fillRug(cx - 2, 3, cx + 2, height - 3);
      set(cx - 1, 2, 'pelt_mat');
      set(cx, height - 2, 'rush_mat');
      set(cx - 2, 1, 'iron_lantern');
      set(cx - 1, 1, 'hearth');
      set(cx + 1, 1, 'candelabra');
      // Serving bar tables flanking the hearth lane
      set(2, 7, 'wood_table');
      set(3, 7, 'oak_stool');
      set(2, 8, 'oak_bench');
      set(2, 10, 'wood_table');
      set(3, 10, 'oak_stool');
      set(cx - 2, 7, 'wood_table');
      set(cx - 3, 7, 'oak_stool');
      set(cx + 2, 7, 'wood_table');
      set(cx + 3, 7, 'oak_stool');
      set(cx + 2, 9, 'oak_bench');
      set(1, height - 2, 'iron_lantern');

      // NW Room: Brewroom & Tap Cellar
      set(1, 1, 'iron_lantern');
      set(2, 1, 'brewing_vat');
      set(3, 1, 'brewing_vat');
      set(1, 3, 'salting_barrel');
      set(1, 4, 'grain_sacks');
      set(4, 1, 'cupboard');

      // NE Room: Tavern Kitchen & Pantry
      set(rightWallX + 1, 1, 'bakery_oven');
      set(rightWallX + 3, 1, 'butcher_block');
      set(width - 2, 1, 'candelabra');
      set(width - 2, 3, 'cupboard');
      set(width - 2, 4, 'chest');
      set(rightWallX + 1, 4, 'wood_table');

      // SE Alcove: Inn Stairwell to Guest Rooms
      set(width - 2, height - 4, 'iron_lantern');
      set(width - 3, height - 3, 'stairs_up');
      set(width - 2, height - 2, 'cupboard');
    } else if (kind === 'brewery' && width >= 13 && height >= 9) {
      // Brewery & Malthouse: Central Fermentation Hall, West Malt & Grain Store, East Cask Cellar
      const lw = 4;
      const rw = width - 5;
      vWall(lw, 1, height - 2, [4, 5], partWall);
      vWall(rw, 1, height - 2, [4, 5], partWall);

      // Center: Fermentation Hall
      set(cx - 1, 1, 'brewing_vat');
      set(cx, 1, 'hearth');
      set(cx + 1, 1, 'brewing_vat');
      set(lw + 1, 1, 'iron_lantern');
      set(rw - 1, 1, 'iron_lantern');
      set(cx - 1, 6, 'wood_table');
      set(cx - 2, 6, 'oak_stool');
      set(cx, 6, 'oak_stool');
      set(cx + 2, 6, 'oak_bench');

      // West: Malt & Grain Store
      fillFloor(1, 1, lw - 1, height - 2, 'wood_floor');
      set(1, 1, 'torch_post');
      set(2, 1, 'grain_sacks');
      set(3, 1, 'grain_sacks');
      set(1, 3, 'grain_sacks');
      set(1, height - 2, 'cupboard');
      set(2, height - 2, 'chest');

      // East: Cool Cask Cellar
      set(width - 2, 1, 'iron_lantern');
      set(width - 3, 1, 'salting_barrel');
      set(width - 2, 3, 'salting_barrel');
      set(width - 2, 6, 'wood_table');
      set(width - 3, height - 2, 'chest');
      set(width - 2, height - 2, 'cupboard');
    } else if (kind === 'smithy' && width >= 13 && height >= 9) {
      // Blacksmith & Armory: Central Forge Bay, West Armory Showroom, East Ingot & Coal Storeroom
      const lw = 4;
      const rw = width - 5;
      vWall(lw, 1, height - 2, [4, 5], partWall);
      vWall(rw, 1, height - 2, [4, 5], partWall);

      // Center: Forge Bay
      set(cx - 2, 1, 'smelter');
      set(cx, 1, 'forge');
      set(cx + 2, 1, 'anvil');
      set(lw + 1, 2, 'torch_post');
      set(rw - 1, 2, 'salting_barrel');
      set(cx - 2, height - 3, 'oak_bench');
      set(cx + 2, height - 3, 'iron_lantern');

      // West: Armory Showroom
      fillFloor(1, 1, lw - 1, height - 2, 'wood_floor');
      fillRug(2, 3, 2, height - 4);
      set(1, 1, 'torch_post');
      set(2, 1, 'weapon_rack');
      set(3, 1, 'weapon_rack');
      set(1, 4, 'weapon_rack');
      set(1, height - 2, 'wood_table');
      set(2, height - 2, 'oak_stool');

      // East: Ingot Storeroom & Smith's Bunk
      fillFloor(rw + 1, 1, width - 2, height - 2, 'wood_floor');
      set(width - 2, 1, 'torch_post');
      set(rw + 2, 1, 'chest');
      set(width - 3, 1, 'chest');
      set(width - 2, 3, 'cupboard');
      set(width - 2, height - 2, 'bed');
      set(width - 3, height - 2, 'oak_stool');
    } else if (kind === 'millhouse' && width >= 13 && height >= 9) {
      // Mill & Bakery: Central Milling Floor, West Bakery Kitchen, East Granary Sack Room
      const lw = 4;
      const rw = width - 5;
      vWall(lw, 1, height - 2, [4, 5], partWall);
      vWall(rw, 1, height - 2, [4, 5], partWall);

      // Center: Milling Floor
      fillRug(cx - 1, 5, cx + 1, 7);
      set(cx, 2, 'mill');
      set(lw + 1, 1, 'torch_post');
      set(rw - 1, 1, 'stairs_up');
      set(cx - 2, 2, 'grain_sacks');
      set(cx + 2, 5, 'oak_bench');

      // West: Bakery Kitchen
      fillFloor(1, 1, lw - 1, height - 2, 'stone_floor');
      set(1, 1, 'bakery_oven');
      set(3, 1, 'hearth');
      set(1, 4, 'wood_table');
      set(2, 4, 'oak_stool');
      set(1, height - 2, 'cupboard');
      set(2, height - 2, 'torch_post');

      // East: Granary Sack Room
      set(width - 2, 1, 'torch_post');
      set(rw + 2, 1, 'grain_sacks');
      set(width - 3, 1, 'grain_sacks');
      set(width - 2, 3, 'salting_barrel');
      set(width - 2, height - 2, 'chest');
      set(rw + 2, height - 2, 'grain_sacks');
    } else if (kind === 'apothecary' && width >= 13 && height >= 9) {
      // Apothecary & Infirmary: Central Dispensary, West Herbal Library & Study, East Patient Ward
      const lw = 4;
      const rw = width - 5;
      vWall(lw, 1, height - 2, [4, 5], partWall);
      vWall(rw, 1, height - 2, [4, 5], partWall);

      // Center: Dispensary
      fillRug(cx - 1, 4, cx + 1, 7);
      set(cx - 2, 1, 'apothecary_bench');
      set(cx, 1, 'hearth');
      set(cx + 2, 1, 'cupboard');
      set(lw + 1, 1, 'candelabra');
      set(rw - 1, 1, 'candelabra');
      set(cx, 4, 'wood_table');
      set(cx - 1, 4, 'oak_stool');
      set(cx + 2, height - 3, 'oak_bench');

      // West: Herbal Library & Arcane Study
      fillRug(2, 3, 2, 6);
      set(1, 1, 'candelabra');
      set(2, 1, 'bookshelf');
      set(3, 1, 'bookshelf');
      set(1, 4, 'alchemy_altar');
      set(1, height - 2, 'cupboard');
      set(2, height - 2, 'chest');

      // East: Quiet Patient Infirmary Ward
      fillRug(rw + 2, 2, width - 3, height - 3);
      set(width - 2, 1, 'candelabra');
      set(width - 3, 1, 'bed');
      set(width - 2, 3, 'oak_stool');
      set(width - 2, 6, 'salting_barrel');
      set(width - 3, height - 2, 'bed');
      set(width - 2, height - 2, 'cupboard');
    } else if (kind === 'storehouse' && width >= 13 && height >= 9) {
      // Merchant Storehouse: Front Trading Counter, West Dry Goods Vault, East Cured Provisions Cellar
      const lw = 4;
      const rw = width - 5;
      vWall(lw, 1, height - 2, [4, 5], partWall);
      vWall(rw, 1, height - 2, [4, 5], partWall);

      // Center: Trading Counter & Receiving Bay
      fillRug(cx - 1, 4, cx + 1, 7);
      set(cx, 2, 'market_stall');
      set(lw + 1, 1, 'iron_lantern');
      set(rw - 1, 1, 'stairs_up');
      set(cx - 2, 6, 'wood_table');
      set(cx + 2, 6, 'oak_bench');

      // West: Dry Goods Vault
      set(1, 1, 'torch_post');
      set(2, 1, 'grain_sacks');
      set(3, 1, 'grain_sacks');
      set(1, 3, 'cupboard');
      set(1, 6, 'chest');
      set(1, height - 2, 'chest');
      set(2, height - 2, 'grain_sacks');

      // East: Cured Provisions Cellar
      fillFloor(rw + 1, 1, width - 2, height - 2, 'stone_floor');
      set(width - 2, 1, 'torch_post');
      set(rw + 2, 1, 'smoke_rack');
      set(width - 3, 1, 'drying_rack');
      set(width - 2, 3, 'salting_barrel');
      set(width - 2, 6, 'salting_barrel');
      set(width - 2, height - 2, 'chest');
      set(rw + 2, height - 2, 'cupboard');
    } else if (kind === 'sawmill' && width >= 11 && height >= 7) {
      // Sawmill: Main Workshop Floor + East Joiner's Office & Storage Room
      const divX = width - 5;
      vWall(divX, 1, height - 2, [3, 4], partWall);

      // West: Main Carpenter Floor
      set(1, 1, 'torch_post');
      set(2, 1, 'carpenter_bench');
      set(4, 1, 'carpenter_bench');
      set(divX - 1, 1, 'hearth');
      set(1, 4, 'oak_bench');
      set(1, height - 2, 'torch_post');
      set(3, height - 3, 'wood_table');

      // East: Joiner's Storage & Pantry
      set(width - 2, 1, 'iron_lantern');
      set(divX + 1, 1, 'cupboard');
      set(width - 3, 1, 'bookshelf');
      set(width - 2, 4, 'chest');
      set(width - 2, height - 2, 'chest');
      set(divX + 2, height - 2, 'oak_stool');
    } else if (kind === 'tannery' && width >= 11 && height >= 7) {
      // Tannery & Weaver: West Tanning Room + East Loom & Tailor Room
      const divX = width - 5;
      vWall(divX, 1, height - 2, [3, 4], partWall);

      // West: Tanning Room
      fillFloor(1, 1, divX - 1, height - 2, 'stone_floor');
      set(1, 1, 'torch_post');
      set(2, 1, 'tanning_vat');
      set(4, 1, 'hearth');
      set(divX - 1, 1, 'smoke_rack');
      set(1, 4, 'salting_barrel');
      set(2, 4, 'drying_rack');
      set(1, height - 2, 'torch_post');

      // East: Loom & Tailor Room
      fillRug(divX + 2, 3, width - 3, height - 3);
      set(width - 2, 1, 'candelabra');
      set(divX + 2, 1, 'loom_bench');
      set(width - 2, 4, 'cupboard');
      set(width - 2, height - 2, 'chest');
      set(divX + 1, height - 2, 'oak_stool');
    } else if (kind === 'butchery' && width >= 11 && height >= 7) {
      // Butchery & Smokehouse: West Chopping Shop + East Smokehouse & Brine Larder
      const divX = width - 5;
      vWall(divX, 1, height - 2, [3, 4], partWall);

      // West: Chopping Shop
      fillFloor(1, 1, divX - 1, height - 2, 'stone_floor');
      set(1, 1, 'torch_post');
      set(2, 1, 'butcher_block');
      set(4, 1, 'hearth');
      set(divX - 1, 1, 'cupboard');
      set(2, 4, 'wood_table');
      set(3, 4, 'oak_bench');
      set(1, height - 2, 'iron_lantern');

      // East: Smokehouse & Brine Larder
      set(width - 2, 1, 'torch_post');
      set(divX + 1, 1, 'smoke_rack');
      set(width - 3, 1, 'drying_rack');
      set(width - 2, 4, 'salting_barrel');
      set(width - 2, height - 2, 'chest');
      set(divX + 2, height - 2, 'salting_barrel');
    } else if (kind === 'fishery' && width >= 11 && height >= 7) {
      // Waterfront Fishery: West Cleaning Room + East Drying Shed & Gear Locker
      const divX = width - 5;
      vWall(divX, 1, height - 2, [3, 4], partWall);

      // West: Cleaning & Brine Room
      set(1, 1, 'iron_lantern');
      set(2, 1, 'wood_table');
      set(4, 1, 'salting_barrel');
      set(divX - 1, 1, 'hearth');
      set(2, 4, 'oak_bench');
      set(1, height - 2, 'torch_post');

      // East: Drying Shed & Gear Locker
      set(width - 2, 1, 'torch_post');
      set(divX + 1, 1, 'drying_rack');
      set(width - 3, 1, 'smoke_rack');
      set(width - 2, 4, 'cupboard');
      set(width - 2, height - 2, 'chest');
      set(divX + 2, height - 2, 'grain_sacks');
    } else if (kind === 'cottage' && width >= 11 && height >= 7) {
      // Village Cottage: Cozy Living/Kitchen Room + East Private Bedroom
      const divX = width - 5;
      vWall(divX, 1, height - 2, [3, 4], partWall);

      // West: Living Room & Hearth Kitchen
      fillRug(2, 3, divX - 2, height - 3);
      set(4, 2, 'pelt_mat');
      set(cx, height - 2, 'rush_mat');
      set(1, 1, 'candelabra');
      set(2, 1, 'cupboard');
      set(4, 1, 'hearth');
      set(divX - 1, 1, 'bookshelf');
      set(2, 4, 'wood_table');
      set(3, 4, 'oak_stool');
      set(1, height - 2, 'oak_bench');

      // East: Private Bedroom
      fillRug(divX + 2, 3, width - 3, height - 3);
      set(width - 2, 1, 'candelabra');
      set(width - 3, 1, 'bed');
      set(width - 2, 4, 'oak_stool');
      set(width - 2, height - 2, 'chest');
      set(divX + 1, height - 2, 'cupboard');
    } else {
      // Compact fallback if tiny overrideDims were provided
      set(2, 2, 'hearth');
      set(width - 3, 2, 'chest');
    }

    // Guarantee unobstructed entry spawn tile right in front of the south door
    const entryTile = tiles[(height - 2) * width + cx];
    if (
      entryTile !== 'woven_rug' &&
      entryTile !== 'rush_mat' &&
      entryTile !== 'pelt_mat' &&
      entryTile !== floorTile &&
      entryTile !== 'wood_floor' &&
      entryTile !== 'stone_floor'
    ) {
      tiles[(height - 2) * width + cx] = floorTile;
    }
  } else {
    // Upper Floors (2F+) with matching stairwell alignment & partitioned rooms
    if (kind === 'hall' && width >= 15 && height >= 11) {
      const leftWallX = 5;
      const rightWallX = width - 6;
      const hallY = 6;
      fillFloor(1, 1, width - 2, height - 2, 'wood_floor');

      // 3 distinct upper rooms across the north wing + southern gallery corridor
      hWall(1, width - 2, hallY, [3, cx, rightWallX + 3], partWall);
      vWall(leftWallX, 1, hallY - 1, [], partWall);
      vWall(rightWallX, 1, hallY - 1, [], partWall);

      // Southern Gallery Corridor & Stair Landing (aligned with 1F stairs_up at width-3, 8)
      fillRug(2, hallY + 2, rightWallX, height - 3);
      set(1, hallY + 1, 'candelabra');
      set(3, height - 2, 'oak_bench');
      set(cx, height - 2, 'bookshelf');
      set(width - 2, hallY + 1, 'candelabra');
      set(width - 3, hallY + 2, 'stairs_down');
      set(width - 2, height - 2, 'cupboard');

      // NW: Elder / Master Quarters
      fillRug(2, 2, 3, 4);
      set(1, 1, 'candelabra');
      set(2, 1, 'bed');
      set(4, 1, 'mirror');
      set(1, 4, 'chest');
      set(4, 4, 'cupboard');

      // N-Center: Upper Library Gallery
      fillRug(cx - 1, 2, cx + 1, 4);
      set(leftWallX + 1, 1, 'bookshelf');
      set(cx, 1, 'bookshelf');
      set(rightWallX - 1, 1, 'bookshelf');
      set(cx, 3, 'wood_table');
      set(cx - 1, 3, 'oak_stool');
      set(cx + 1, 3, 'oak_stool');
      set(leftWallX + 1, 4, 'candelabra');

      // NE: Council Guest Chamber
      fillRug(rightWallX + 2, 2, width - 3, 4);
      set(width - 2, 1, 'candelabra');
      set(width - 3, 1, 'bed');
      set(rightWallX + 1, 1, 'cupboard');
      set(width - 2, 4, 'chest');
    } else if (kind === 'tavern' && width >= 15 && height >= 11) {
      // Inn 2F: Hallway with 3 private guest bedrooms + linen closet
      const r1X = 5;
      const r2X = 11;
      const hallY = 6;
      const closetX = 5;

      hWall(1, width - 2, hallY, [3, 8, 13], partWall);
      vWall(r1X, 1, hallY - 1, [], partWall);
      vWall(r2X, 1, hallY - 1, [], partWall);
      // SW Linen & Guest Supply Closet
      vWall(closetX, hallY + 2, height - 2, [height - 3], partWall);
      hWall(1, closetX, hallY + 2, [3], partWall);

      // Central Inn Hallway
      fillRug(6, hallY + 2, width - 5, hallY + 3);
      set(8, height - 2, 'oak_bench');
      set(10, height - 2, 'iron_lantern');
      // Stairwell landing (aligned with 1F stairs_up at width-3, height-3)
      set(width - 2, hallY + 1, 'iron_lantern');
      set(width - 3, height - 3, 'stairs_down');

      // Guest Room 1 (West)
      fillRug(2, 2, 3, 4);
      set(1, 1, 'iron_lantern');
      set(2, 1, 'bed');
      set(4, 1, 'cupboard');
      set(1, 4, 'wood_table');
      set(2, 4, 'oak_stool');

      // Guest Room 2 (Center)
      fillRug(7, 2, 9, 4);
      set(6, 1, 'candelabra');
      set(8, 1, 'bed');
      set(10, 1, 'chest');
      set(6, 4, 'oak_stool');

      // Guest Room 3 (East)
      fillRug(13, 2, 14, 4);
      set(width - 2, 1, 'iron_lantern');
      set(13, 1, 'bed');
      set(12, 1, 'cupboard');
      set(width - 2, 4, 'chest');

      // SW Linen Closet
      set(1, height - 2, 'cupboard');
      set(2, height - 2, 'chest');
      set(4, height - 2, 'candelabra');
    } else if ((kind === 'millhouse' || kind === 'storehouse') && width >= 13 && height >= 9) {
      // Divided loft: West Living Quarters + East Dry Storage Loft
      const divX = 6;
      vWall(divX, 1, height - 2, [4, 5], partWall);

      // West: Loft Quarters / Office
      fillRug(2, 3, 4, height - 3);
      set(1, 1, 'candelabra');
      set(2, 1, 'bed');
      set(4, 1, 'bookshelf');
      set(1, 4, 'wood_table');
      set(2, 4, 'oak_stool');
      set(1, height - 2, 'cupboard');

      // East: Dry Storage Loft + Stair Landing (aligned with 1F rw-1, 1)
      const stairX = Math.max(divX + 1, Math.min(width - 2, width - 6));
      set(stairX, 1, 'stairs_down');
      set(width - 2, 1, 'torch_post');
      set(width - 3, 1, 'grain_sacks');
      set(width - 2, 3, 'salting_barrel');
      set(width - 2, 5, 'smoke_rack');
      set(width - 2, height - 2, 'chest');
      set(divX + 2, height - 2, 'grain_sacks');
    } else {
      const stairX = Math.max(1, Math.min(width - 2, width - 3));
      const stairY = Math.max(1, Math.min(height - 2, 2));
      set(stairX, stairY, 'stairs_down');
      fillRug(cx - 1, 4, cx + 1, 5);
      set(cx, 2, 'bed');
      set(2, 2, 'chest');
    }
  }

  return {
    width,
    height,
    tiles,
    wallTile: wall,
    floorTile,
    openedChests: [],
    layoutVersion: INTERIOR_LAYOUT_VERSION,
  };
}

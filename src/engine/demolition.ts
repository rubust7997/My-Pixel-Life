import { TileType } from '../types/game';
import { CRAFTING_RECIPES, ITEM_CATALOG } from './catalog';

export interface SalvageDrop {
  itemId: string;
  count: number;
  label: string;
}

/**
 * Natural terrain and critical world landmarks that can NEVER be demolished.
 */
export const INDESTRUCTIBLE_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'grass',
  'forest_floor',
  'stone_ground',
  'marsh',
  'ruin_floor',
  'water',
  'wildflower_turf',
  'snow_ground',
  'snow_path',
  'frost_marsh',
  'ice_sheet',
  'alpine_slate',
  'moss_stone',
  'peat_bog',
  'amber_turf',
  'limestone_ground',
  'ash_sand',
  'basalt_ground',
  'hearth',
  'region_gate',
  'dungeon_entrance',
  'dungeon_chest',
  'stairs_down',
]);

/**
 * Generated settlement infrastructure that cannot be destroyed even when vandalizing
 * (so interiors, town entrances, and quest boards never soft-lock).
 */
export const PROTECTED_TOWN_TILES: ReadonlySet<TileType> = new Set<TileType>([
  ...INDESTRUCTIBLE_TILES,
  'town_gate',
  'guild_board',
  'deed_sign',
  'door',
  'stairs_up',
  'raven_coop',
  'stronghold_banner',
]);

/**
 * Walkable ground/floor tiles that may serve as the underlying surface when
 * placing furniture, workbenches, chests, or walls on top of them.
 */
export const UNDERLAY_FLOOR_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'wood_floor',
  'stone_floor',
  'dirt_path',
  'cobble_path',
  'wood_bridge',
  'woven_rug',
  'rush_mat',
  'pelt_mat',
]);

/**
 * Tiles classified as earthworks (can be cleared back to base terrain for free).
 */
export const EARTHWORK_TILES: ReadonlySet<TileType> = new Set<TileType>([
  'tilled_soil',
  'trench',
  'irrigated_trench',
]);

const TILE_TO_ITEM_ID: Partial<Record<TileType, string>> = (() => {
  const map: Partial<Record<TileType, string>> = {};
  for (const item of Object.values(ITEM_CATALOG)) {
    if (item.tileToPlace && !map[item.tileToPlace]) {
      map[item.tileToPlace] = item.id;
    }
  }
  // Open gates correspond to the closed-gate buildable item
  if (map.gate_closed && !map.gate_open) {
    map.gate_open = map.gate_closed;
  }
  return map;
})();

const ITEM_TO_RECIPE = (() => {
  const map = new Map<string, (typeof CRAFTING_RECIPES)[number]>();
  for (const rec of CRAFTING_RECIPES) {
    if (!map.has(rec.outputId)) {
      map.set(rec.outputId, rec);
    }
  }
  return map;
})();

const FALLBACK_TILE_LABELS: Partial<Record<TileType, string>> = {
  gate_open: 'Timber Gate',
  gate_closed: 'Timber Gate',
  stone_floor: 'Stone Flagging',
  tilled_soil: 'Tilled Soil',
  trench: 'Dug Trench',
  irrigated_trench: 'Irrigated Trench',
  wood_wall: 'Timber Wall',
  stone_wall: 'Stone Wall',
  brick_wall: 'Brick Wall',
  wood_palisade: 'Palisade Wall',
  wood_floor: 'Wood Floor',
  wood_roof: 'Wood Roof',
  stone_roof: 'Stone Roof',
  cobble_path: 'Cobble Path',
  dirt_path: 'Dirt Path',
  wood_bridge: 'Timber Bridge',
};

export function getStructureDisplayName(tile: TileType): string {
  const itemId = TILE_TO_ITEM_ID[tile];
  if (itemId && ITEM_CATALOG[itemId]) {
    return ITEM_CATALOG[itemId].name;
  }
  if (FALLBACK_TILE_LABELS[tile]) {
    return FALLBACK_TILE_LABELS[tile]!;
  }
  return tile
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function getPlacedItemIdForTile(tile: TileType): string | null {
  return TILE_TO_ITEM_ID[tile] ?? null;
}

export function isTileDemolishable(tile: TileType, isPlayerBuilt: boolean): boolean {
  if (INDESTRUCTIBLE_TILES.has(tile)) return false;
  if (isPlayerBuilt) {
    return Boolean(TILE_TO_ITEM_ID[tile]) || EARTHWORK_TILES.has(tile) || tile === 'stone_floor';
  }
  // Town-owned structures: only non-critical structures can be vandalized.
  if (PROTECTED_TOWN_TILES.has(tile)) return false;
  if (EARTHWORK_TILES.has(tile)) return false;
  return Boolean(TILE_TO_ITEM_ID[tile]);
}

/**
 * Computes balanced salvage returned when dismantling a player-built structure:
 * - Earthworks (tilled soil / trenches) clear cleanly with no drops.
 * - Intact structures (>= 80% HP) return the placed item itself (1×), making
 *   repositioning workbenches, chests, walls, and furniture effortless.
 * - Damaged structures (< 80% HP) yield scaled raw recipe materials (min 1)
 *   so demolishing + rebuilding a 1 HP wall cannot bypass the repair hammer.
 */
export function computeDemolishSalvage(
  tile: TileType,
  hpRatio = 1,
  isPlayerBuilt = true
): SalvageDrop[] {
  if (!isPlayerBuilt) return [];
  if (EARTHWORK_TILES.has(tile)) return [];

  const clampedRatio = Math.max(0.1, Math.min(1, Number.isFinite(hpRatio) ? hpRatio : 1));
  const itemId = TILE_TO_ITEM_ID[tile];

  if (!itemId) {
    if (tile === 'stone_floor') {
      return [{ itemId: 'stone', count: 1, label: ITEM_CATALOG.stone?.name ?? 'Stone' }];
    }
    return [];
  }

  const itemDef = ITEM_CATALOG[itemId];
  if (clampedRatio >= 0.8 && itemDef) {
    return [{ itemId: itemDef.id, count: 1, label: itemDef.name }];
  }

  // Damaged structure -> proportional raw recipe material refund
  const rec = ITEM_TO_RECIPE.get(itemId);
  if (rec && rec.ingredients.length > 0) {
    const perUnit = Math.max(1, rec.outputCount);
    const salvageFactor = Math.max(0.35, Math.min(0.85, clampedRatio * 0.9));
    const drops: SalvageDrop[] = [];
    for (const ing of rec.ingredients) {
      const scaled = Math.floor((ing.count / perUnit) * salvageFactor);
      if (scaled > 0 && ITEM_CATALOG[ing.id]) {
        drops.push({
          itemId: ing.id,
          count: scaled,
          label: ITEM_CATALOG[ing.id].name,
        });
      }
    }
    if (drops.length > 0) return drops;
    const primary = rec.ingredients[0];
    if (primary && ITEM_CATALOG[primary.id]) {
      return [{ itemId: primary.id, count: 1, label: ITEM_CATALOG[primary.id].name }];
    }
  }

  // Fallback raw material if recipe missing
  const isStone =
    tile.includes('stone') ||
    tile.includes('brick') ||
    tile.includes('cobble') ||
    tile === 'smelter' ||
    tile === 'forge' ||
    tile === 'anvil' ||
    tile === 'mill' ||
    tile === 'bakery_oven' ||
    tile === 'mason_bench';
  const fallbackId = isStone ? 'stone' : 'wood';
  return [{ itemId: fallbackId, count: 1, label: ITEM_CATALOG[fallbackId]?.name ?? fallbackId }];
}

export function formatSalvageSummary(drops: SalvageDrop[]): string {
  if (drops.length === 0) return 'Clears terrain';
  return drops.map((d) => `${d.count}× ${d.label}`).join(', ');
}

import { BiomeType, TileType } from '../types/game';
import { shadeMinimapColorForElevation } from './terrainLandscape';

export type MinimapMarkerKind =
  | 'hearth'
  | 'town'
  | 'monster_town'
  | 'stronghold'
  | 'event'
  | 'crypt'
  | 'chest'
  | 'caravan'
  | 'colonist'
  | 'npc'
  | 'enemy'
  | 'stair'
  | 'gate'
  | 'boat';

export interface MinimapMarker {
  tx: number;
  ty: number;
  kind: MinimapMarkerKind;
  label?: string;
  accentColor?: string;
}

export interface MinimapClaimZone {
  minTx: number;
  minTy: number;
  maxTx: number;
  maxTy: number;
  primaryColor: string;
  secondaryColor: string;
  label?: string;
}

export interface MinimapBearing {
  label: string;
  kind: 'hearth' | 'town' | 'stronghold' | 'monster_town' | 'event';
  dir: string;
  dist: number;
  angle: number;
}

export interface MinimapSnapshot {
  zoneKind: 'overworld' | 'interior' | 'dungeon';
  zoneName: string;
  centerTx: number;
  centerTy: number;
  radius: number;
  gridSize: number;
  colors: string[];
  markers: MinimapMarker[];
  bearings: MinimapBearing[];
  claimZones?: MinimapClaimZone[];
  playerFacingAngle: number;
}

const COMPASS_8 = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'] as const;

export function formatCompassDirection(dx: number, dy: number): string {
  if (dx === 0 && dy === 0) return 'HERE';
  const angle = Math.atan2(dy, dx);
  const octant = Math.round(angle / (Math.PI / 4));
  const idx = ((octant % 8) + 8) % 8;
  return COMPASS_8[idx];
}

export function getMinimapTileColor(
  tile: TileType,
  biome: BiomeType,
  zoneKind: 'overworld' | 'interior' | 'dungeon',
  elevation = 0,
  isSouthCliff = false,
  isRamp = false
): string {
  const base = getBaseMinimapTileColor(tile, biome, zoneKind);
  if (zoneKind === 'overworld' && (elevation > 0 || isSouthCliff || isRamp)) {
    return shadeMinimapColorForElevation(base, elevation, isSouthCliff, isRamp);
  }
  return base;
}

function getBaseMinimapTileColor(
  tile: TileType,
  biome: BiomeType,
  zoneKind: 'overworld' | 'interior' | 'dungeon'
): string {
  switch (tile) {
    case 'deep_ocean':
      return '#113754';
    case 'water':
      return '#225878';
    case 'dock_plank':
      return '#9c6b3d';
    case 'mooring_post':
      return '#5c3c22';
    case 'trench':
      return '#335261';
    case 'irrigated_trench':
      return '#296e84';
    case 'tilled_soil':
      return '#523b24';
    case 'dirt_path':
      return '#7d6343';
    case 'cobble_path':
      return '#8e887d';
    case 'wood_bridge':
      return '#8c6239';
    case 'wood_floor':
    case 'woven_rug':
    case 'rush_mat':
    case 'pelt_mat':
      return '#5e4329';
    case 'stone_floor':
      return '#63615b';
    case 'ruin_floor':
      return '#3a3442';
    case 'wood_wall':
    case 'wood_palisade':
    case 'wood_fence':
    case 'pen_gate':
      return '#a87d4a';
    case 'stone_wall':
    case 'brick_wall':
    case 'town_gate':
    case 'gate_closed':
    case 'watchtower':
      return '#aba69a';
    case 'wood_roof':
      return '#704d2f';
    case 'stone_roof':
      return '#615e59';
    case 'door':
    case 'gate_open':
      return '#d19c52';
    case 'hearth':
    case 'campfire':
    case 'forge':
    case 'smelter':
    case 'bakery_oven':
    case 'torch_post':
    case 'iron_lantern':
    case 'candelabra':
      return '#e07a2c';
    case 'dungeon_entrance':
    case 'stairs_up':
    case 'stairs_down':
      return '#b36ee8';
    case 'chest':
    case 'dungeon_chest':
      return '#f0cf7b';
    case 'stronghold_banner':
      return '#58b878';
    case 'bed':
    case 'bedroll':
    case 'market_stall':
    case 'guild_board':
    case 'alchemy_altar':
      return '#8596b8';
    case 'wildflower_turf':
      return '#48693c';
    case 'snow_ground':
      return '#cfdce6';
    case 'snow_path':
      return '#b6c6d4';
    case 'frost_marsh':
      return '#829eab';
    case 'ice_sheet':
      return '#7ec2e0';
    case 'alpine_slate':
      return '#687382';
    case 'moss_stone':
      return '#476152';
    case 'peat_bog':
      return '#3a4a34';
    case 'amber_turf':
      return '#856b38';
    case 'limestone_ground':
      return '#9c9684';
    case 'ash_sand':
      return '#473e3c';
    case 'basalt_ground':
      return '#2d2930';
    case 'region_gate':
      return '#52c7e8';
    case 'grass':
    case 'forest_floor':
    case 'stone_ground':
    case 'marsh':
    default: {
      if (zoneKind === 'dungeon') return '#2f2936';
      if (zoneKind === 'interior') return '#503923';
      if (biome === 'gloomwood') return '#27402c';
      if (biome === 'shattered_crags') return '#54535c';
      if (biome === 'mire_marsh') return '#2f493c';
      if (biome === 'blighted_ruins') return '#3d2c3f';
      return '#395734';
    }
  }
}

export function computeOffMapBearings(
  centerTx: number,
  centerTy: number,
  radius: number,
  targets: Array<{ label: string; kind: 'hearth' | 'town' | 'stronghold' | 'monster_town' | 'event'; tx: number; ty: number }>,
  limit = 3
): MinimapBearing[] {
  const candidates: MinimapBearing[] = [];
  for (const t of targets) {
    const dx = t.tx - centerTx;
    const dy = t.ty - centerTy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= radius - 1) continue;
    const dist = Math.round(Math.hypot(dx, dy));
    candidates.push({
      label: t.label,
      kind: t.kind,
      dir: formatCompassDirection(dx, dy),
      dist,
      angle: Math.atan2(dy, dx),
    });
  }
  candidates.sort((a, b) => {
    if (a.kind === 'hearth' && b.kind !== 'hearth') return -1;
    if (b.kind === 'hearth' && a.kind !== 'hearth') return 1;
    if (a.kind === 'event' && b.kind !== 'event') return -1;
    if (b.kind === 'event' && a.kind !== 'event') return 1;
    return a.dist - b.dist;
  });
  const selected = candidates.slice(0, limit);
  if (limit >= 2 && !selected.some((b) => b.kind === 'monster_town')) {
    const warrenBearing = candidates.find((b) => b.kind === 'monster_town');
    if (warrenBearing) {
      selected[selected.length - 1] = warrenBearing;
    }
  }
  return selected;
}

const MARKER_STYLE: Record<MinimapMarkerKind, { color: string; size: number; stroke?: string }> = {
  hearth: { color: '#ff9238', size: 5, stroke: '#160d06' },
  town: { color: '#f2cf78', size: 5, stroke: '#160d06' },
  monster_town: { color: '#a3d95b', size: 5, stroke: '#101f07' },
  stronghold: { color: '#6dd689', size: 5, stroke: '#0c1c11' },
  event: { color: '#ff5c4d', size: 5, stroke: '#210705' },
  crypt: { color: '#c484f5', size: 4, stroke: '#170c22' },
  stair: { color: '#c484f5', size: 4, stroke: '#170c22' },
  gate: { color: '#5ce1f5', size: 5, stroke: '#0c1c24' },
  boat: { color: '#f3d9a4', size: 4, stroke: '#1b1106' },
  chest: { color: '#f5d97e', size: 3, stroke: '#181105' },
  caravan: { color: '#e6b15c', size: 4, stroke: '#181006' },
  colonist: { color: '#6fd6a8', size: 3 },
  npc: { color: '#8ab8f2', size: 3 },
  enemy: { color: '#eb594d', size: 3 },
};

export function drawMinimapCanvas(
  ctx: CanvasRenderingContext2D,
  snapshot: MinimapSnapshot,
  pixelSize: number
) {
  const { gridSize, radius, centerTx, centerTy, colors, markers, bearings, claimZones, playerFacingAngle } = snapshot;
  const cell = pixelSize / Math.max(1, gridSize);

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0e0b08';
  ctx.fillRect(0, 0, pixelSize, pixelSize);

  for (let row = 0; row < gridSize; row++) {
    const py = Math.floor(row * cell);
    const nextPy = Math.floor((row + 1) * cell);
    const ch = Math.max(1, nextPy - py);
    for (let col = 0; col < gridSize; col++) {
      const px = Math.floor(col * cell);
      const nextPx = Math.floor((col + 1) * cell);
      const cw = Math.max(1, nextPx - px);
      ctx.fillStyle = colors[row * gridSize + col] ?? '#221c15';
      ctx.fillRect(px, py, cw, ch);
    }
  }

  // Draw claimed player-faction territory polygons
  if (claimZones && claimZones.length > 0 && snapshot.zoneKind === 'overworld') {
    for (const cz of claimZones) {
      const x0 = (cz.minTx - centerTx + radius) * cell;
      const y0 = (cz.minTy - centerTy + radius) * cell;
      const w = (cz.maxTx - cz.minTx + 1) * cell;
      const h = (cz.maxTy - cz.minTy + 1) * cell;
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = cz.primaryColor || '#b8322f';
      ctx.fillRect(x0, y0, w, h);
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = cz.secondaryColor || '#f2c96d';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(x0, y0, w, h);
      ctx.restore();
    }
  }

  // Subtle vignette along edges so markers stay readable
  ctx.strokeStyle = 'rgba(10, 7, 5, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, pixelSize - 2, pixelSize - 2);

  // Plot local markers
  for (const m of markers) {
    const gx = m.tx - centerTx + radius;
    const gy = m.ty - centerTy + radius;
    if (gx < 0 || gy < 0 || gx >= gridSize || gy >= gridSize) continue;
    const style = MARKER_STYLE[m.kind];
    const cx = Math.round((gx + 0.5) * cell);
    const cy = Math.round((gy + 0.5) * cell);
    const half = Math.floor(style.size / 2);
    if (style.stroke) {
      ctx.fillStyle = style.stroke;
      ctx.fillRect(cx - half - 1, cy - half - 1, style.size + 2, style.size + 2);
    }
    ctx.fillStyle = m.accentColor || style.color;
    ctx.fillRect(cx - half, cy - half, style.size, style.size);
  }

  // Perimeter bearing pips for off-map Hearth / Towns / Strongholds
  const mid = pixelSize / 2;
  const edgePad = mid - 5;
  for (const b of bearings) {
    const cos = Math.cos(b.angle);
    const sin = Math.sin(b.angle);
    const denom = Math.max(Math.abs(cos), Math.abs(sin), 0.001);
    const ex = Math.round(mid + (cos / denom) * edgePad);
    const ey = Math.round(mid + (sin / denom) * edgePad);
    ctx.fillStyle = '#0d0906';
    ctx.fillRect(ex - 3, ey - 3, 6, 6);
    ctx.fillStyle =
      b.kind === 'hearth'
        ? '#ff9842'
        : b.kind === 'monster_town'
        ? '#a3d95b'
        : b.kind === 'event'
        ? '#ff5c4d'
        : b.kind === 'stronghold'
        ? '#6dd689'
        : '#f2cf78';
    ctx.fillRect(ex - 2, ey - 2, 4, 4);
  }

  // Center player beacon + facing chevron
  const px = Math.round(mid);
  const py = Math.round(mid);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(playerFacingAngle);
  ctx.fillStyle = '#140e07';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff0b8';
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-3, -3);
  ctx.lineTo(-1.5, 0);
  ctx.lineTo(-3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

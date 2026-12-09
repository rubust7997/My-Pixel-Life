import {
  BannerCrest,
  BannerPattern,
  BannerShape,
  BannerSigil,
  BoatKind,
  MonsterSettlementInfo,
  RegionId,
  StrongholdClaimBounds,
  TownInfo,
} from '../types/game';
import { getRegionDef } from './regions';

export const STRONGHOLD_CLAIM_CHUNK_SIZE = 24;

export const DEFAULT_BANNER_CREST: BannerCrest = {
  shape: 'swallowtail',
  pattern: 'quartered',
  primaryColor: '#b5382e',
  secondaryColor: '#e8c162',
  sigil: 'crown',
  sigilColor: '#fff4d4',
};

export const BANNER_SHAPE_OPTIONS: Array<{ id: BannerShape; label: string }> = [
  { id: 'swallowtail', label: 'Swallowtail' },
  { id: 'heater', label: 'Heater Shield' },
  { id: 'pennant', label: 'War Pennant' },
  { id: 'gonfalon', label: 'Royal Gonfalon' },
];

export const BANNER_PATTERN_OPTIONS: Array<{ id: BannerPattern; label: string }> = [
  { id: 'solid', label: 'Solid Field' },
  { id: 'halved', label: 'Per Pale' },
  { id: 'quartered', label: 'Quartered' },
  { id: 'chevron', label: 'Chevron' },
  { id: 'cross', label: 'Nordic Cross' },
];

export const BANNER_SIGIL_OPTIONS: Array<{ id: BannerSigil; label: string; glyph: string }> = [
  { id: 'crown', label: 'Crown', glyph: '♔' },
  { id: 'flame', label: 'Flame', glyph: '🜂' },
  { id: 'sword', label: 'Blade', glyph: '⚔' },
  { id: 'anchor', label: 'Anchor', glyph: '⚓' },
  { id: 'oak', label: 'Oak', glyph: '❦' },
  { id: 'wolf', label: 'Wolf', glyph: '◈' },
  { id: 'sun', label: 'Sun', glyph: '☀' },
  { id: 'star', label: 'Star', glyph: '✦' },
];

export const BANNER_COLOR_PRESETS: Array<{ name: string; primary: string; secondary: string; sigil: string }> = [
  { name: 'Crimson Crown', primary: '#b5382e', secondary: '#e8c162', sigil: '#fff4d4' },
  { name: 'Sapphire Tide', primary: '#215887', secondary: '#c7e3f7', sigil: '#f7d97b' },
  { name: 'Verdant Ward', primary: '#2d6b47', secondary: '#d9c47c', sigil: '#f6f0da' },
  { name: 'Obsidian Ember', primary: '#27242c', secondary: '#d96934', sigil: '#fde19a' },
  { name: 'Royal Amethyst', primary: '#5c3375', secondary: '#e4be64', sigil: '#fff2cf' },
  { name: 'Iron & Bone', primary: '#49505c', secondary: '#d7cfc0', sigil: '#e05b47' },
];

export const BOAT_ITEM_SPECS: Record<
  string,
  { kind: BoatKind; name: string; hullColor: string; speedPxPerSec: number }
> = {
  boat_rowboat: {
    kind: 'rowboat',
    name: 'Oak Timber Rowboat',
    hullColor: '#8d5b34',
    speedPxPerSec: 172,
  },
  boat_longship: {
    kind: 'longship',
    name: 'Ashwood Longship',
    hullColor: '#6f4225',
    speedPxPerSec: 222,
  },
  boat_cog: {
    kind: 'cog',
    name: 'Hearthland Merchant Cog',
    hullColor: '#7a4b29',
    speedPxPerSec: 204,
  },
};

export function createDefaultBannerCrest(): BannerCrest {
  return { ...DEFAULT_BANNER_CREST };
}

export function getBoatSpeedForKind(kind: BoatKind): number {
  if (kind === 'longship') return 222;
  if (kind === 'cog') return 204;
  return 172;
}

export function isBoatInventoryItemId(itemId: string): boolean {
  return Boolean(BOAT_ITEM_SPECS[itemId]);
}

/**
 * Claims a predetermined 24x24 chunk of frontier land centered on the planted Stronghold Banner,
 * safely clamped inside the province borders and nudged clear of chartered NPC towns and warrens.
 */
export function computeStrongholdClaimBounds(
  tx: number,
  ty: number,
  regionId: RegionId,
  towns: TownInfo[] = [],
  warrens: MonsterSettlementInfo[] = [],
  chunkSize = STRONGHOLD_CLAIM_CHUNK_SIZE
): StrongholdClaimBounds {
  const half = Math.floor(chunkSize / 2);
  let minTx = tx - half;
  let maxTx = minTx + chunkSize - 1;
  let minTy = ty - half;
  let maxTy = minTy + chunkSize - 1;

  const { bounds } = getRegionDef(regionId);
  const margin = 3;
  const boundMinX = bounds.minTx + margin;
  const boundMaxX = bounds.maxTx - margin;
  const boundMinY = bounds.minTy + margin;
  const boundMaxY = bounds.maxTy - margin;

  if (minTx < boundMinX) {
    maxTx = Math.min(boundMaxX, maxTx + (boundMinX - minTx));
    minTx = boundMinX;
  }
  if (maxTx > boundMaxX) {
    minTx = Math.max(boundMinX, minTx - (maxTx - boundMaxX));
    maxTx = boundMaxX;
  }
  if (minTy < boundMinY) {
    maxTy = Math.min(boundMaxY, maxTy + (boundMinY - minTy));
    minTy = boundMinY;
  }
  if (maxTy > boundMaxY) {
    minTy = Math.max(boundMinY, minTy - (maxTy - boundMaxY));
    maxTy = boundMaxY;
  }

  // Trim any edge overlap with chartered NPC town cores or monster warrens while always preserving the banner tile itself
  const settlements = [
    ...towns.map((t) => ({ tx: t.tx, ty: t.ty, pad: 19 })),
    ...warrens.map((w) => ({ tx: w.tx, ty: w.ty, pad: Math.max(10, Math.round(w.radius)) })),
  ];
  for (const s of settlements) {
    const sMinX = s.tx - s.pad;
    const sMaxX = s.tx + s.pad;
    const sMinY = s.ty - s.pad;
    const sMaxY = s.ty + s.pad;
    if (maxTx < sMinX || minTx > sMaxX || maxTy < sMinY || minTy > sMaxY) continue;

    // Trim along whichever axis has shallower penetration without trimming past the banner itself
    const trimLeft = sMaxX + 1 - minTx;
    const trimRight = maxTx - (sMinX - 1);
    const trimTop = sMaxY + 1 - minTy;
    const trimBottom = maxTy - (sMinY - 1);

    const options: Array<{ delta: number; apply: () => void }> = [];
    if (sMaxX + 1 <= tx && trimLeft > 0) {
      options.push({ delta: trimLeft, apply: () => { minTx = Math.max(minTx, sMaxX + 1); } });
    }
    if (sMinX - 1 >= tx && trimRight > 0) {
      options.push({ delta: trimRight, apply: () => { maxTx = Math.min(maxTx, sMinX - 1); } });
    }
    if (sMaxY + 1 <= ty && trimTop > 0) {
      options.push({ delta: trimTop, apply: () => { minTy = Math.max(minTy, sMaxY + 1); } });
    }
    if (sMinY - 1 >= ty && trimBottom > 0) {
      options.push({ delta: trimBottom, apply: () => { maxTy = Math.min(maxTy, sMinY - 1); } });
    }
    if (options.length > 0) {
      options.sort((a, b) => a.delta - b.delta);
      options[0].apply();
    }
  }

  minTx = Math.min(minTx, tx);
  maxTx = Math.max(maxTx, tx);
  minTy = Math.min(minTy, ty);
  maxTy = Math.max(maxTy, ty);

  return { minTx, maxTx, minTy, maxTy, chunkSize };
}

export function isTileInClaimBounds(
  tx: number,
  ty: number,
  bounds?: StrongholdClaimBounds | null
): boolean {
  if (!bounds) return false;
  return tx >= bounds.minTx && tx <= bounds.maxTx && ty >= bounds.minTy && ty <= bounds.maxTy;
}

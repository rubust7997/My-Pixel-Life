import { AnimalKind, ArmorDef, CharacterGender, ChildGrowthStage, Enemy, EnemyKind, PaperDollView, PixelGrid16, RaceId, TimedActionKind, WeaponKind, WorldAnimal } from '../types/game';
import {
  ITEM_SPRITES,
  PAPER_DOLL_H,
  PAPER_DOLL_LEN,
  PAPER_DOLL_W,
  getRectSpriteCanvas,
  getSpriteCanvas,
  isValidDollViewGrid,
  isValidSpriteGrid,
} from './pixelArt';

export { PAPER_DOLL_H, PAPER_DOLL_W };
export type { PaperDollView };

export const STARTER_BASE_ARMOR_IDS = new Set([
  'a_leather_chest',
  'a_scout_greaves',
  'a_traveler_boots',
  'a_traveler_belt',
]);

export type PaperDollHeadgear =
  | 'none'
  | 'traveler_hood'
  | 'elf_circlet'
  | 'dwarf_helm'
  | 'ashborn_horns'
  | 'steel_helm'
  | 'barbute_helm'
  | 'ember_crown'
  | 'ranger_hood'
  | 'straw_hat'
  | 'merchant_beret'
  | 'smith_cap'
  | 'miner_helm'
  | 'lumber_cap'
  | 'acolyte_hood'
  | 'elder_crown'
  | 'aurelion_flame';

export type PaperDollBodyStyle =
  | 'tunic'
  | 'plate'
  | 'leather'
  | 'apron'
  | 'overalls'
  | 'doublet'
  | 'robe'
  | 'tabard';

export type PaperDollHeldTool =
  | 'none'
  | 'spear'
  | 'bow'
  | 'hammer'
  | 'pickaxe'
  | 'axe'
  | 'pitchfork'
  | 'staff'
  | 'ledger'
  | 'cleaver'
  | 'fishing_rod';

export type PaperDollHairStyle = 'short' | 'long' | 'braid' | 'ponytail' | 'bob';

export interface PaperDollSpec {
  gender?: CharacterGender;
  hairStyle?: PaperDollHairStyle;
  hairRibbon?: string;
  skirtHem?: boolean;
  skin: string;
  skinShadow: string;
  skinHi: string;
  eye: string;
  hair: string;
  hairHi: string;
  beard?: string;
  beardHi?: string;
  elfEars?: boolean;
  horns?: boolean;
  stocky?: boolean;
  spriteScale?: number;
  spriteScaleX?: number;
  spriteScaleY?: number;
  creatureForm?: 'slime' | 'wolf' | 'bear' | 'deer' | 'crow';
  emberAura?: boolean;
  headgear: PaperDollHeadgear;
  headgearMain: string;
  headgearHi: string;
  headgearTrim?: string;
  bodyStyle: PaperDollBodyStyle;
  chestMain: string;
  chestHi: string;
  chestShadow: string;
  chestTrim: string;
  sleeveMain: string;
  sleeveHi: string;
  forearmColor: string;
  forearmHi: string;
  gloveColor: string;
  pantsMain: string;
  pantsHi: string;
  bootMain: string;
  bootHi: string;
  bootSole: string;
  beltMain?: string;
  beltBuckle?: string;
  cloakColor?: string;
  cloakHi?: string;
  quiver?: boolean;
  heldTool?: PaperDollHeldTool;
  pauldrons?: { main: string; hi: string };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function shadeColor(hex: string, delta: number): string {
  if (!hex || hex[0] !== '#' || (hex.length !== 7 && hex.length !== 4)) return hex || '#888888';
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = clampByte(parseInt(full.slice(1, 3), 16) + delta);
  const g = clampByte(parseInt(full.slice(3, 5), 16) + delta);
  const b = clampByte(parseInt(full.slice(5, 7), 16) + delta);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function luma(hex: string): number {
  if (!hex || hex[0] !== '#' || hex.length < 7) return 0;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return r * 0.299 + g * 0.587 + b * 0.114;
}

function pickPaletteFromGrid(grid: PixelGrid16 | null | undefined, fallbackMain: string, fallbackHi: string): { main: string; hi: string; trim: string } {
  if (!isValidSpriteGrid(grid)) return { main: fallbackMain, hi: fallbackHi, trim: '#cfa16b' };
  const counts = new Map<string, number>();
  const allCounts = new Map<string, number>();
  for (const c of grid) {
    if (!c) continue;
    allCounts.set(c, (allCounts.get(c) ?? 0) + 1);
    const lum = luma(c);
    if (lum < 32) continue; // prefer non-ink colors when present
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const active = counts.size > 0 ? counts : allCounts;
  if (active.size === 0) return { main: fallbackMain, hi: fallbackHi, trim: '#cfa16b' };
  const sorted = [...active.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const main = sorted[0] ?? fallbackMain;
  const brighter = sorted.find((c) => luma(c) > luma(main) + 18);
  const hi = brighter ?? shadeColor(main, 26);
  const trim = sorted.find((c) => c !== main && c !== hi && luma(c) > 130) ?? '#cfa16b';
  return { main, hi, trim };
}

interface SubBoxBounds {
  minX: number;
  minY: number;
  w: number;
  h: number;
}

interface SpriteContentBounds {
  dim: number;
  minX: number;
  minY: number;
  w: number;
  h: number;
  leftBounds: SubBoxBounds | null;
  rightBounds: SubBoxBounds | null;
}

const spriteBoundsCache = new WeakMap<PixelGrid16, SpriteContentBounds | null>();

function getSpriteContentBounds(grid: PixelGrid16 | null | undefined): SpriteContentBounds | null {
  if (!isValidSpriteGrid(grid)) return null;
  if (spriteBoundsCache.has(grid)) return spriteBoundsCache.get(grid) ?? null;

  const dim = grid.length === 1024 ? 32 : 16;
  const half = dim / 2;
  let minX = dim;
  let minY = dim;
  let maxX = -1;
  let maxY = -1;
  let lMinX = dim;
  let lMinY = dim;
  let lMaxX = -1;
  let lMaxY = -1;
  let rMinX = dim;
  let rMinY = dim;
  let rMaxX = -1;
  let rMaxY = -1;

  for (let y = 0; y < dim; y++) {
    for (let x = 0; x < dim; x++) {
      if (!grid[y * dim + x]) continue;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (x < half) {
        if (x < lMinX) lMinX = x;
        if (y < lMinY) lMinY = y;
        if (x > lMaxX) lMaxX = x;
        if (y > lMaxY) lMaxY = y;
      } else {
        if (x < rMinX) rMinX = x;
        if (y < rMinY) rMinY = y;
        if (x > rMaxX) rMaxX = x;
        if (y > rMaxY) rMaxY = y;
      }
    }
  }

  const res: SpriteContentBounds | null =
    maxX < 0
      ? null
      : {
          dim,
          minX,
          minY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
          leftBounds:
            lMaxX >= 0
              ? { minX: lMinX, minY: lMinY, w: lMaxX - lMinX + 1, h: lMaxY - lMinY + 1 }
              : null,
          rightBounds:
            rMaxX >= 0
              ? { minX: rMinX, minY: rMinY, w: rMaxX - rMinX + 1, h: rMaxY - rMinY + 1 }
              : null,
        };

  spriteBoundsCache.set(grid, res);
  return res;
}

function drawCustomHelmSprite(ctx: CanvasRenderingContext2D, grid: PixelGrid16 | null | undefined, bob: number) {
  const b = getSpriteContentBounds(grid);
  if (!b || !grid) return;
  const canvas = getSpriteCanvas(grid);
  const aspect = b.w / Math.max(1, b.h);
  if (aspect >= 2.1) {
    const targetH = Math.max(4, Math.min(8, Math.round((14 * b.h) / b.w)));
    ctx.drawImage(canvas, b.minX, b.minY, b.w, b.h, -7, -26 - bob, 14, targetH);
  } else if (b.h > b.w * 1.15) {
    const targetW = Math.max(10, Math.min(16, Math.round((16 * b.w) / b.h)));
    ctx.drawImage(canvas, b.minX, b.minY, b.w, b.h, -Math.round(targetW / 2), -29 - bob, targetW, 16);
  } else {
    const targetH = Math.max(10, Math.min(15, Math.round((14 * b.h) / Math.max(1, b.w)) + 2));
    ctx.drawImage(canvas, b.minX, b.minY, b.w, b.h, -7, -26 - bob, 14, targetH);
  }
}

function drawCustomChestSprite(ctx: CanvasRenderingContext2D, grid: PixelGrid16 | null | undefined, bob: number) {
  const b = getSpriteContentBounds(grid);
  if (!b || !grid) return;
  const canvas = getSpriteCanvas(grid);
  ctx.drawImage(canvas, b.minX, b.minY, b.w, b.h, -8, -13 - bob, 16, 12);
}

function drawCustomBeltSprite(ctx: CanvasRenderingContext2D, grid: PixelGrid16 | null | undefined, bob: number) {
  const b = getSpriteContentBounds(grid);
  if (!b || !grid) return;
  const canvas = getSpriteCanvas(grid);
  const beltH = Math.max(3, Math.min(6, Math.round((14 * b.h) / Math.max(1, b.w))));
  ctx.drawImage(canvas, b.minX, b.minY, b.w, b.h, -7, -5 - bob, 14, beltH);
}

function drawCustomLegPartSprite(
  ctx: CanvasRenderingContext2D,
  grid: PixelGrid16 | null | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  side: 'left' | 'right'
) {
  const b = getSpriteContentBounds(grid);
  if (!b || !grid) return;
  const canvas = getSpriteCanvas(grid);
  const box =
    b.leftBounds && b.rightBounds
      ? side === 'left'
        ? b.leftBounds
        : b.rightBounds
      : b;
  ctx.drawImage(canvas, box.minX, box.minY, box.w, box.h, dx, dy, dw, dh);
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FEMALE_TITLE_TOKENS = new Set([
  'hostess',
  'sister',
  'lady',
  'dame',
  'mistress',
  'matron',
  'priestess',
  'huntress',
  'shieldmaiden',
  'duchess',
  'baroness',
  'queen',
  'abbess',
]);

const MALE_TITLE_TOKENS = new Set([
  'brother',
  'lord',
  'sir',
  'father',
  'king',
  'baron',
  'duke',
  'abbot',
  'guildmaster',
  'quarrymaster',
  'stablemaster',
]);

const FEMALE_NAME_TOKENS = new Set([
  'lyra',
  'mara',
  'maren',
  'hilda',
  'lysandra',
  'sylvi',
  'sera',
  'brigid',
  'maeve',
  'tamsin',
  'bera',
  'dahlia',
  'edda',
  'jora',
  'seraphina',
  'isolde',
  'freya',
  'astrid',
  'sigrid',
  'ingrid',
  'nora',
  'mira',
  'elena',
  'clara',
  'aria',
  'elara',
  'faye',
  'ysolda',
  'linnea',
  'helena',
  'katrin',
  'agnes',
  'britta',
  'greta',
  'signe',
  'solveig',
  'nyssa',
  'selene',
  'vivienne',
  'rosalind',
  'alice',
  'brenna',
]);

const MALE_NAME_TOKENS = new Set([
  'aurelion',
  'bram',
  'thorne',
  'halvar',
  'aldous',
  'corin',
  'fenn',
  'vaelen',
  'aldric',
  'torvin',
  'corwin',
  'kael',
  'vesper',
  'bran',
  'orin',
  'garin',
  'tomas',
  'garret',
  'durnan',
  'ansel',
  'edric',
  'garrick',
  'ivo',
  'kaelen',
  'torin',
  'dorian',
  'corvus',
  'alden',
  'alaric',
  'bjorn',
  'osric',
  'ulric',
  'cedric',
  'willem',
  'henrik',
  'leif',
  'rurik',
  'soren',
]);

/**
 * Deterministically resolves an NPC's gender from explicit titles/first names,
 * falling back to a balanced 50/50 hash for gender-neutral or generated names
 * (so both new and legacy saved worlds have authentic male and female NPCs).
 */
export function inferNpcGender(id: string, name: string): CharacterGender {
  const tokens = name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const tok of tokens) {
    if (FEMALE_TITLE_TOKENS.has(tok)) return 'female';
    if (MALE_TITLE_TOKENS.has(tok)) return 'male';
  }
  for (const tok of tokens) {
    if (FEMALE_NAME_TOKENS.has(tok)) return 'female';
    if (MALE_NAME_TOKENS.has(tok)) return 'male';
  }
  return (hashString(`${id}:${name}`) & 1) === 1 ? 'female' : 'male';
}

function sampleRegionMain(grid: PixelGrid16, yStart: number, yEnd: number, excludeInk = true): string | null {
  const dim = grid.length === 1024 ? 32 : 16;
  const ys = dim === 16 ? Math.floor(yStart / 2) : yStart;
  const ye = dim === 16 ? Math.ceil(yEnd / 2) : yEnd;
  const counts = new Map<string, number>();
  for (let y = ys; y < Math.min(dim, ye); y++) {
    for (let x = 0; x < dim; x++) {
      const c = grid[y * dim + x];
      if (!c) continue;
      if (excludeInk && luma(c) < 35) continue;
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
  }
  if (counts.size === 0) return null;
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

export function buildHeroPaperDollSpec(params: {
  heroGrid: PixelGrid16;
  race?: RaceId;
  gender?: CharacterGender;
  armorSprites?: {
    helm?: PixelGrid16 | null;
    chest?: PixelGrid16 | null;
    legs?: PixelGrid16 | null;
    boots?: PixelGrid16 | null;
    belt?: PixelGrid16 | null;
  };
  armorDefs?: {
    helm?: ArmorDef | null;
    chest?: ArmorDef | null;
    legs?: ArmorDef | null;
    boots?: ArmorDef | null;
    belt?: ArmorDef | null;
  };
}): PaperDollSpec {
  const { heroGrid, race, gender = 'male', armorSprites, armorDefs } = params;
  const isFemale = gender === 'female';
  const grid = isValidSpriteGrid(heroGrid) ? heroGrid : [];

  // Infer race if not explicitly passed (e.g. remote players or preview icons)
  const dim = grid.length === 1024 ? 32 : 16;
  let inferredRace: RaceId = race ?? 'human';
  if (!race && dim === 32) {
    if (grid[1 * 32 + 6] === '#262129' || grid[6 * 32 + 12] === '#a62b2b') inferredRace = 'ashborn';
    else if (grid[5 * 32 + 4] === '#e8d2b7' || grid[11 * 32 + 9] === '#b4b7c4') inferredRace = 'elf';
    else if (grid[10 * 32 + 9] === '#f29d38' || grid[10 * 32 + 9] === '#9c6137') inferredRace = 'dwarf';
  }

  // Sample hero colors so Pixel Studio customizations show on the paper doll
  const sampledHead = grid.length ? sampleRegionMain(grid, 1, 5) : null;
  const sampledFace = grid.length ? sampleRegionMain(grid, 7, 11) : null;
  const sampledTorso = grid.length ? sampleRegionMain(grid, 15, 22) : null;
  const sampledBoots = grid.length ? sampleRegionMain(grid, 26, 30) : null;

  let spec: PaperDollSpec;
  if (inferredRace === 'elf') {
    const skin = sampledFace && luma(sampledFace) > 130 ? sampledFace : '#e8d2b7';
    const hood = sampledHead || '#234a33';
    const chest = sampledTorso || '#b4b7c4';
    spec = {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 18),
      eye: '#3988b8',
      hair: '#ede0a8',
      hairHi: '#fff6cc',
      elfEars: true,
      headgear: 'elf_circlet',
      headgearMain: hood,
      headgearHi: shadeColor(hood, 26),
      headgearTrim: '#f7d66d',
      bodyStyle: 'tunic',
      chestMain: chest,
      chestHi: shadeColor(chest, 24),
      chestShadow: shadeColor(chest, -26),
      chestTrim: '#f7d66d',
      sleeveMain: '#234a33',
      sleeveHi: '#3d7550',
      forearmColor: '#754627',
      forearmHi: '#9e643c',
      gloveColor: '#472a18',
      pantsMain: '#382519',
      pantsHi: '#593b28',
      bootMain: sampledBoots || '#2a1a12',
      bootHi: shadeColor(sampledBoots || '#2a1a12', 26),
      bootSole: '#141013',
      cloakColor: '#1f422d',
      cloakHi: '#346646',
      pauldrons: { main: '#8a91a6', hi: '#dce0eb' },
    };
  } else if (inferredRace === 'dwarf') {
    const skin = sampledFace && luma(sampledFace) > 120 ? sampledFace : '#d9ad87';
    const helm = sampledHead || '#6e7387';
    const chest = sampledTorso || '#4a4354';
    spec = {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 18),
      eye: '#262129',
      hair: '#c96d28',
      hairHi: '#f29d38',
      beard: '#b85b21',
      beardHi: '#f29d38',
      stocky: true,
      spriteScaleX: 1.02,
      spriteScaleY: 0.54,
      headgear: 'dwarf_helm',
      headgearMain: helm,
      headgearHi: shadeColor(helm, 32),
      headgearTrim: '#f7d66d',
      bodyStyle: 'plate',
      chestMain: chest,
      chestHi: shadeColor(chest, 26),
      chestShadow: shadeColor(chest, -22),
      chestTrim: '#cfa16b',
      sleeveMain: '#5a5f70',
      sleeveHi: '#858ca3',
      forearmColor: '#754627',
      forearmHi: '#ab6d3f',
      gloveColor: '#472c18',
      pantsMain: '#473023',
      pantsHi: '#694633',
      bootMain: sampledBoots || '#2b1b13',
      bootHi: shadeColor(sampledBoots || '#2b1b13', 28),
      bootSole: '#141013',
      cloakColor: '#5e1d1d',
      cloakHi: '#8c2b2b',
      pauldrons: { main: '#767185', hi: '#b4b7c4' },
    };
  } else if (inferredRace === 'ashborn') {
    const skin = sampledFace && luma(sampledFace) > 65 ? sampledFace : '#a62b2b';
    const chest = sampledTorso || '#2b2533';
    spec = {
      skin,
      skinShadow: shadeColor(skin, -30),
      skinHi: shadeColor(skin, 28),
      eye: '#f7d66d',
      hair: '#262129',
      hairHi: '#453e4f',
      horns: true,
      headgear: 'ashborn_horns',
      headgearMain: '#262129',
      headgearHi: '#574e63',
      headgearTrim: '#e05545',
      bodyStyle: 'plate',
      chestMain: chest,
      chestHi: shadeColor(chest, 26),
      chestShadow: shadeColor(chest, -18),
      chestTrim: '#e05545',
      sleeveMain: '#38224a',
      sleeveHi: '#6b3e82',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 28),
      gloveColor: '#1e1924',
      pantsMain: '#1f1926',
      pantsHi: '#3d314a',
      bootMain: sampledBoots || '#1b161f',
      bootHi: shadeColor(sampledBoots || '#1b161f', 28),
      bootSole: '#0f0c12',
      cloakColor: '#38224a',
      cloakHi: '#6b3e82',
      pauldrons: { main: '#3d3347', hi: '#6b3e82' },
    };
  } else if (inferredRace === 'goblin') {
    spec = {
      skin: '#6ea343',
      skinShadow: '#466e26',
      skinHi: '#95c965',
      eye: '#f5be36',
      hair: '#24211b',
      hairHi: '#453e32',
      elfEars: true,
      spriteScaleX: 0.86,
      spriteScaleY: 0.72,
      headgear: 'none',
      headgearMain: '#4f3a26',
      headgearHi: '#785a3d',
      bodyStyle: 'tunic',
      chestMain: '#63462c',
      chestHi: '#8a6442',
      chestShadow: '#3d2a19',
      chestTrim: '#cfa15a',
      sleeveMain: '#523922',
      sleeveHi: '#755336',
      forearmColor: '#6ea343',
      forearmHi: '#95c965',
      gloveColor: '#3d2a19',
      pantsMain: '#382a1e',
      pantsHi: '#594330',
      bootMain: '#2b1e14',
      bootHi: '#4a3524',
      bootSole: '#140f0b',
    };
  } else if (inferredRace === 'orc') {
    spec = {
      skin: '#4f7d3a',
      skinShadow: '#305221',
      skinHi: '#72a358',
      eye: '#e8513c',
      hair: '#1c1816',
      hairHi: '#3d3530',
      stocky: true,
      spriteScaleX: 1.18,
      spriteScaleY: 1.12,
      headgear: 'none',
      headgearMain: '#47434d',
      headgearHi: '#75707d',
      bodyStyle: 'plate',
      chestMain: '#42362d',
      chestHi: '#665447',
      chestShadow: '#261e19',
      chestTrim: '#b34334',
      sleeveMain: '#4f7d3a',
      sleeveHi: '#72a358',
      forearmColor: '#4f7d3a',
      forearmHi: '#72a358',
      gloveColor: '#2e2520',
      pantsMain: '#30251c',
      pantsHi: '#4f3d2f',
      bootMain: '#241c17',
      bootHi: '#42352c',
      bootSole: '#120d0b',
      pauldrons: { main: '#57525c', hi: '#8c8694' },
    };
  } else if (inferredRace === 'kobold') {
    spec = {
      skin: '#b85c34',
      skinShadow: '#7d391c',
      skinHi: '#de7c4e',
      eye: '#ffbe3b',
      hair: '#692a17',
      hairHi: '#9e4326',
      horns: true,
      elfEars: true,
      spriteScaleX: 0.88,
      spriteScaleY: 0.78,
      headgear: 'none',
      headgearMain: '#5c4128',
      headgearHi: '#855f3b',
      bodyStyle: 'tunic',
      chestMain: '#4a3b2c',
      chestHi: '#6e5842',
      chestShadow: '#2e241b',
      chestTrim: '#e0a94f',
      sleeveMain: '#b85c34',
      sleeveHi: '#de7c4e',
      forearmColor: '#b85c34',
      forearmHi: '#de7c4e',
      gloveColor: '#36291e',
      pantsMain: '#30261d',
      pantsHi: '#4d3d2f',
      bootMain: '#261d16',
      bootHi: '#423327',
      bootSole: '#120e0b',
    };
  } else if (inferredRace === 'skeleton') {
    spec = {
      skin: '#e0dcd0',
      skinShadow: '#9e998b',
      skinHi: '#f7f4eb',
      eye: '#6ee2ff',
      hair: '#cfc9b8',
      hairHi: '#ebe6d8',
      headgear: 'none',
      headgearMain: '#3a3c4a',
      headgearHi: '#64687d',
      bodyStyle: 'plate',
      chestMain: '#2d2d38',
      chestHi: '#4c4d5e',
      chestShadow: '#1a1a21',
      chestTrim: '#9e7bc9',
      sleeveMain: '#282633',
      sleeveHi: '#444154',
      forearmColor: '#e0dcd0',
      forearmHi: '#f7f4eb',
      gloveColor: '#cfc9b8',
      pantsMain: '#212029',
      pantsHi: '#393747',
      bootMain: '#1e1d24',
      bootHi: '#383642',
      bootSole: '#0f0e12',
      cloakColor: '#332245',
      cloakHi: '#5a3c78',
      pauldrons: { main: '#4c4b59', hi: '#7f7e91' },
    };
  } else if (
    inferredRace === 'slime' ||
    inferredRace === 'wolf' ||
    inferredRace === 'bear' ||
    inferredRace === 'deer' ||
    inferredRace === 'crow'
  ) {
    spec = {
      creatureForm: inferredRace,
      skin: inferredRace === 'slime' ? '#5ec4f2' : '#7a7066',
      skinShadow: '#3a342e',
      skinHi: '#a6ebff',
      eye: '#f7d66d',
      hair: '#3a342e',
      hairHi: '#5c534a',
      headgear: 'none',
      headgearMain: '#3a342e',
      headgearHi: '#5c534a',
      bodyStyle: 'tunic',
      chestMain: '#3a342e',
      chestHi: '#5c534a',
      chestShadow: '#1e1b18',
      chestTrim: '#cfa15a',
      sleeveMain: '#3a342e',
      sleeveHi: '#5c534a',
      forearmColor: '#3a342e',
      forearmHi: '#5c534a',
      gloveColor: '#3a342e',
      pantsMain: '#3a342e',
      pantsHi: '#5c534a',
      bootMain: '#3a342e',
      bootHi: '#5c534a',
      bootSole: '#1e1b18',
    };
  } else {
    const skin = sampledFace && luma(sampledFace) > 125 ? sampledFace : '#dfb893';
    const hood = sampledHead || '#5e2828';
    const chest = sampledTorso || '#5f6775';
    spec = {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 18),
      eye: '#2d5980',
      hair: '#4f301d',
      hairHi: '#7d4d2f',
      headgear: 'traveler_hood',
      headgearMain: hood,
      headgearHi: shadeColor(hood, 26),
      headgearTrim: '#cfa16b',
      bodyStyle: 'tunic',
      chestMain: chest,
      chestHi: shadeColor(chest, 26),
      chestShadow: shadeColor(chest, -22),
      chestTrim: '#f7d66d',
      sleeveMain: '#363f4d',
      sleeveHi: '#59677d',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#473023',
      pantsMain: '#473023',
      pantsHi: '#6b4935',
      bootMain: sampledBoots || '#2b1c14',
      bootHi: shadeColor(sampledBoots || '#2b1c14', 28),
      bootSole: '#141013',
      cloakColor: shadeColor(hood, -16),
      cloakHi: hood,
      pauldrons: { main: '#4b5363', hi: '#78849c' },
    };
  }

  spec.gender = gender;
  if (isFemale) {
    spec.beard = undefined;
    spec.beardHi = undefined;
    spec.skirtHem = true;
    if (inferredRace === 'elf') {
      spec.hair = '#f0e2a6';
      spec.hairHi = '#fff9d9';
      spec.hairStyle = 'long';
      spec.hairRibbon = '#3d7550';
      spec.eye = '#42a3d4';
    } else if (inferredRace === 'dwarf') {
      spec.hair = '#c96d28';
      spec.hairHi = '#f7ab4a';
      spec.hairStyle = 'braid';
      spec.hairRibbon = '#f7d66d';
      spec.eye = '#3d5e7a';
    } else if (inferredRace === 'ashborn') {
      spec.hair = '#261d30';
      spec.hairHi = '#5e4573';
      spec.hairStyle = 'ponytail';
      spec.hairRibbon = '#e05545';
    } else {
      spec.hair = '#5e331c';
      spec.hairHi = '#9c5b36';
      spec.hairStyle = 'long';
      spec.hairRibbon = '#b83b3b';
      spec.eye = '#3b73a6';
    }
  } else {
    spec.hairStyle = 'short';
    spec.skirtHem = false;
  }

  // Layer equipped Helm (inspects material + custom sprite palette)
  const helmGrid = armorSprites?.helm ?? armorDefs?.helm?.sprite;
  if (isValidSpriteGrid(helmGrid) && getSpriteContentBounds(helmGrid)) {
    const p = pickPaletteFromGrid(helmGrid, '#767185', '#b4b7c4');
    const isCrown = armorDefs?.helm?.id?.includes('crown') || (luma(p.main) > 175 && p.main.toLowerCase() !== '#b4b7c4');
    spec.headgear = isCrown ? 'ember_crown' : 'steel_helm';
    spec.headgearMain = p.main;
    spec.headgearHi = p.hi;
    spec.headgearTrim = p.trim;
  }

  // Layer equipped Chest (chestplate + pauldrons + gauntlets/forearm vambraces)
  const chestGrid = armorSprites?.chest ?? armorDefs?.chest?.sprite;
  if (isValidSpriteGrid(chestGrid) && getSpriteContentBounds(chestGrid)) {
    const p = pickPaletteFromGrid(chestGrid, '#575c6e', '#949cb5');
    spec.bodyStyle = 'plate';
    spec.chestMain = p.main;
    spec.chestHi = p.hi;
    spec.chestShadow = shadeColor(p.main, -24);
    spec.chestTrim = p.trim;
    spec.sleeveMain = shadeColor(p.main, -10);
    spec.sleeveHi = p.hi;
    spec.forearmColor = p.main;
    spec.forearmHi = p.hi;
    spec.gloveColor = shadeColor(p.main, -22);
    spec.pauldrons = { main: p.main, hi: p.hi };
  }

  // Layer equipped Legs (greaves/leggings)
  const legsGrid = armorSprites?.legs ?? armorDefs?.legs?.sprite;
  if (isValidSpriteGrid(legsGrid) && getSpriteContentBounds(legsGrid)) {
    const p = pickPaletteFromGrid(legsGrid, '#4e5466', '#858ca6');
    spec.pantsMain = p.main;
    spec.pantsHi = p.hi;
  }

  // Layer equipped Boots / Shoes
  const bootsGrid = armorSprites?.boots ?? armorDefs?.boots?.sprite;
  if (isValidSpriteGrid(bootsGrid) && getSpriteContentBounds(bootsGrid)) {
    const p = pickPaletteFromGrid(bootsGrid, '#59361e', '#8f5932');
    spec.bootMain = p.main;
    spec.bootHi = p.hi;
    spec.bootSole = shadeColor(p.main, -34);
  }

  // Layer equipped Belt
  const beltGrid = armorSprites?.belt ?? armorDefs?.belt?.sprite;
  if (isValidSpriteGrid(beltGrid) && getSpriteContentBounds(beltGrid)) {
    const p = pickPaletteFromGrid(beltGrid, '#59361e', '#f7d66d');
    spec.beltMain = p.main;
    spec.beltBuckle = p.trim;
  }

  return spec;
}

export function buildNpcPaperDollSpec(params: {
  id: string;
  name: string;
  spriteKey: string;
  occupation?: string;
  race?: RaceId;
  gender?: CharacterGender;
  guardKind?: 'spearman' | 'archer';
  isElder?: boolean;
}): PaperDollSpec {
  const { id, name, spriteKey, occupation, race = 'human', guardKind, isElder } = params;
  const gender: CharacterGender = params.gender ?? inferNpcGender(id, name);
  const isFemale = gender === 'female';
  const h = hashString(`${id}:${name}`);

  const humanSkinTones = ['#e3bc96', '#d6a57c', '#c9936b', '#f0cfb0', '#b57b56'];
  const elfSkinTones = ['#f2d9c2', '#ebcfb4', '#e3c0a2', '#f5e1cc'];
  const dwarfSkinTones = ['#d9aa82', '#c9916b', '#e2b792', '#bf825c'];
  const ashbornSkinTones = ['#a62b2b', '#962929', '#8a322e', '#b33434'];

  const skin =
    race === 'elf'
      ? elfSkinTones[h % elfSkinTones.length]
      : race === 'dwarf'
        ? dwarfSkinTones[h % dwarfSkinTones.length]
        : race === 'ashborn'
          ? ashbornSkinTones[h % ashbornSkinTones.length]
          : race === 'goblin'
            ? ['#6ea343', '#5c8c36', '#7db54f'][h % 3]
            : race === 'orc'
              ? ['#4f7d3a', '#40692e', '#5e8c48'][h % 3]
              : race === 'kobold'
                ? ['#b85c34', '#9e4b28', '#cc6f43'][h % 3]
                : race === 'skeleton'
                  ? '#e0dcd0'
                  : race === 'slime'
                    ? '#5ec4f2'
                    : humanSkinTones[h % humanSkinTones.length];

  const hairPalette =
    race === 'elf'
      ? [
          ['#cfa16b', '#f7e19c'],
          ['#aeb5c4', '#eef2f7'],
          ['#8a3324', '#c25138'],
          ['#2c2433', '#52445e'],
        ]
      : race === 'dwarf'
        ? [
            ['#7a2e1f', '#b84b32'],
            ['#472716', '#754125'],
            ['#8f5b2c', '#c78c4c'],
            ['#6c707d', '#aeb4c4'],
          ]
        : race === 'ashborn' || race === 'orc' || race === 'goblin'
          ? [
              ['#1c1821', '#383042'],
              ['#423b4a', '#70657d'],
              ['#4a3020', '#704930'],
            ]
          : race === 'kobold'
            ? [['#692a17', '#a34527']]
            : [
                ['#3b2316', '#693c21'],
                ['#1e1a21', '#3d3542'],
                ['#9c6137', '#cfa16b'],
                ['#8a3324', '#c25138'],
                ['#8d919e', '#c9cedb'],
              ];
  const [hair, hairHi] = hairPalette[(h >>> 3) % hairPalette.length];

  const femaleHairPool: PaperDollHairStyle[] =
    race === 'dwarf'
      ? ['braid', 'braid', 'long']
      : race === 'elf'
        ? ['long', 'long', 'ponytail', 'braid']
        : occupation === 'guard' || occupation === 'hunter' || spriteKey === 'ranger' || spriteKey === 'vanguard'
          ? ['ponytail', 'braid', 'bob']
          : ['long', 'braid', 'bob', 'ponytail'];
  const femaleHairStyle = femaleHairPool[(h >>> 9) % femaleHairPool.length];
  const ribbonColors = ['#b83b3b', '#cfa16b', '#3d7550', '#4a70a8', '#7c4ba1'];
  const femaleRibbon = ribbonColors[(h >>> 11) % ribbonColors.length];

  const raceEye =
    race === 'ashborn' || race === 'goblin' || race === 'kobold'
      ? '#f7d66d'
      : race === 'orc'
        ? '#e8513c'
        : race === 'skeleton'
          ? '#6ee2ff'
          : race === 'elf'
            ? h % 2 === 0
              ? '#2f855a'
              : '#4fa3d1'
            : isFemale
              ? (h % 3 === 0 ? '#3b6f9c' : h % 3 === 1 ? '#3c6e4c' : '#2a202c')
              : '#221c24';

  const hasBeard = isFemale
    ? false
    : race === 'dwarf'
      ? true
      : race === 'elf' || race === 'goblin' || race === 'kobold' || race === 'skeleton' || race === 'slime'
        ? false
        : race === 'ashborn' || race === 'orc'
          ? ((h >>> 7) % 5) === 0
          : ((h >>> 7) % 3) === 0;

  const raceTraits: Pick<PaperDollSpec, 'elfEars' | 'horns' | 'stocky' | 'creatureForm'> = {
    elfEars: race === 'elf' || race === 'goblin' || race === 'kobold',
    horns: race === 'ashborn' || race === 'kobold',
    stocky: race === 'dwarf' || race === 'orc',
    creatureForm:
      race === 'slime' || race === 'wolf' || race === 'bear' || race === 'deer' || race === 'crow'
        ? race
        : undefined,
  };

  const applyRace = (spec: PaperDollSpec): PaperDollSpec => ({
    ...spec,
    ...raceTraits,
    spriteScaleX:
      race === 'dwarf'
        ? 1.02
        : race === 'goblin'
          ? 0.86
          : race === 'kobold'
            ? 0.88
            : race === 'orc'
              ? 1.18
              : spec.spriteScaleX,
    spriteScaleY:
      race === 'dwarf'
        ? 0.54
        : race === 'goblin'
          ? 0.72
          : race === 'kobold'
            ? 0.78
            : race === 'orc'
              ? 1.12
              : spec.spriteScaleY,
    gender,
    hairStyle: isFemale ? femaleHairStyle : 'short',
    hairRibbon: isFemale ? spec.chestTrim || femaleRibbon : undefined,
    skirtHem: isFemale,
    skin,
    skinShadow: shadeColor(skin, -26),
    skinHi: shadeColor(skin, 16),
    eye: race === 'ashborn' || race === 'elf' || isFemale ? raceEye : spec.eye,
    beard: isFemale ? undefined : race === 'dwarf' ? spec.beard ?? hair : race === 'elf' ? undefined : spec.beard,
    beardHi: isFemale ? undefined : race === 'dwarf' ? spec.beardHi ?? hairHi : race === 'elf' ? undefined : spec.beardHi,
  });

  // Aurelion, Ember Patron (living flame deity matching the origin intro scene)
  if (id === 'npc_aurelion' || spriteKey === 'aurelion') {
    return {
      gender: 'male',
      hairStyle: 'short',
      skirtHem: false,
      skin: '#ffe05c',
      skinShadow: '#ff8a1f',
      skinHi: '#fff7bd',
      eye: '#ffffff',
      hair: '#ff6f1a',
      hairHi: '#ffd647',
      headgear: 'aurelion_flame',
      headgearMain: '#ff5e14',
      headgearHi: '#ffd647',
      headgearTrim: '#fff4ad',
      bodyStyle: 'robe',
      chestMain: '#8c2214',
      chestHi: '#c43e1b',
      chestShadow: '#4a110b',
      chestTrim: '#ff9624',
      sleeveMain: '#7a1c12',
      sleeveHi: '#b3321b',
      forearmColor: '#ff9624',
      forearmHi: '#ffe066',
      gloveColor: '#fff29c',
      pantsMain: '#4d140e',
      pantsHi: '#7a1f15',
      bootMain: '#380e0a',
      bootHi: '#6b1c12',
      bootSole: '#1a0705',
      beltMain: '#2b140e',
      beltBuckle: '#ffd647',
      cloakColor: '#691911',
      cloakHi: '#a32c1b',
      heldTool: 'none',
      emberAura: true,
    };
  }

  // Elder / Guildmaster
  if (isElder || spriteKey === 'guildmaster' || occupation === 'elder') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair: race === 'ashborn' ? '#c9cedb' : '#c9cedb',
      hairHi: '#f2f0e8',
      beard: race === 'elf' ? undefined : '#c9cedb',
      beardHi: race === 'elf' ? undefined : '#f2f0e8',
      headgear: 'elder_crown',
      headgearMain: '#cfa16b',
      headgearHi: '#fff4d6',
      headgearTrim: '#c92a2a',
      bodyStyle: 'robe',
      chestMain: '#6e2020',
      chestHi: '#a62b2b',
      chestShadow: '#421212',
      chestTrim: '#f7d66d',
      sleeveMain: '#5e1d1d',
      sleeveHi: '#8f2c2c',
      forearmColor: '#cfa16b',
      forearmHi: '#f7d66d',
      gloveColor: skin,
      pantsMain: '#2b2533',
      pantsHi: '#483e54',
      bootMain: '#241812',
      bootHi: '#4a3226',
      bootSole: '#141013',
      cloakColor: '#4d1515',
      cloakHi: '#8c2626',
      heldTool: 'staff',
      pauldrons: { main: '#cfa16b', hi: '#f7d66d' },
    });
  }

  // Settlement / Town Guards
  if (occupation === 'guard' || spriteKey === 'guard_spearman' || spriteKey === 'guard_archer') {
    if (guardKind === 'archer' || spriteKey === 'guard_archer') {
      return applyRace({
        skin,
        skinShadow: shadeColor(skin, -26),
        skinHi: shadeColor(skin, 16),
        eye: race === 'ashborn' ? '#f7d66d' : '#1d3b2b',
        hair,
        hairHi,
        headgear: 'ranger_hood',
        headgearMain: '#264a32',
        headgearHi: '#42734b',
        headgearTrim: '#f7d66d',
        bodyStyle: 'leather',
        chestMain: '#693c21',
        chestHi: '#9c6137',
        chestShadow: '#422514',
        chestTrim: '#cfa16b',
        sleeveMain: '#264a32',
        sleeveHi: '#42734b',
        forearmColor: '#59331e',
        forearmHi: '#8a522e',
        gloveColor: '#3b2316',
        pantsMain: '#3b2619',
        pantsHi: '#5e3c28',
        bootMain: '#241710',
        bootHi: '#473023',
        bootSole: '#141013',
        cloakColor: '#1d3b2b',
        cloakHi: '#326347',
        quiver: true,
        heldTool: 'bow',
      });
    }
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: race === 'ashborn' ? '#f7d66d' : '#262129',
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: race === 'dwarf' ? 'dwarf_helm' : 'barbute_helm',
      headgearMain: '#767185',
      headgearHi: '#dce0eb',
      headgearTrim: '#f7d66d',
      bodyStyle: 'tabard',
      chestMain: '#8c1d1d',
      chestHi: '#c92a2a',
      chestShadow: '#541111',
      chestTrim: '#f7d66d',
      sleeveMain: '#5c6173',
      sleeveHi: '#949cb5',
      forearmColor: '#767185',
      forearmHi: '#b4b7c4',
      gloveColor: '#3a3d47',
      pantsMain: '#4e5466',
      pantsHi: '#788099',
      bootMain: '#262129',
      bootHi: '#524b59',
      bootSole: '#141013',
      cloakColor: '#5e1616',
      cloakHi: '#8c2222',
      heldTool: 'spear',
      pauldrons: { main: '#767185', hi: '#d4d8e6' },
    });
  }

  // Colonist / Companion Vanguard
  if (spriteKey === 'vanguard') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: race === 'dwarf' ? 'dwarf_helm' : 'steel_helm',
      headgearMain: '#767185',
      headgearHi: '#d4d8e6',
      headgearTrim: '#cfa16b',
      bodyStyle: 'plate',
      chestMain: '#646a7d',
      chestHi: '#9fa6bd',
      chestShadow: '#3f4352',
      chestTrim: '#f7d66d',
      sleeveMain: '#453e4f',
      sleeveHi: '#6e657d',
      forearmColor: '#767185',
      forearmHi: '#b4b7c4',
      gloveColor: '#2e2a36',
      pantsMain: '#59331e',
      pantsHi: '#8a522e',
      bootMain: '#262129',
      bootHi: '#4a4352',
      bootSole: '#141013',
      cloakColor: '#2d3748',
      cloakHi: '#4a5568',
      heldTool: 'spear',
      pauldrons: { main: '#767185', hi: '#b4b7c4' },
    });
  }

  // Ranger
  if (spriteKey === 'ranger') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: race === 'ashborn' ? '#f7d66d' : '#2f5e3e',
      hair,
      hairHi,
      headgear: race === 'elf' ? 'elf_circlet' : 'ranger_hood',
      headgearMain: race === 'elf' ? '#cfa16b' : '#264a32',
      headgearHi: race === 'elf' ? '#f7d66d' : '#42734b',
      bodyStyle: 'leather',
      chestMain: '#693c21',
      chestHi: '#9c6137',
      chestShadow: '#422514',
      chestTrim: '#cfa16b',
      sleeveMain: '#264a32',
      sleeveHi: '#42734b',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#3b2316',
      pantsMain: '#3b2316',
      pantsHi: '#613c26',
      bootMain: '#241710',
      bootHi: '#473023',
      bootSole: '#141013',
      cloakColor: '#1d3b2b',
      cloakHi: '#346348',
      quiver: true,
      heldTool: 'bow',
    });
  }

  // Scholar / Acolyte
  if (occupation === 'scholar' || spriteKey === 'acolyte') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: race === 'ashborn' ? '#f7d66d' : '#63a6c9',
      hair,
      hairHi,
      headgear: 'acolyte_hood',
      headgearMain: '#38224a',
      headgearHi: '#6b3e82',
      headgearTrim: '#63a6c9',
      bodyStyle: 'robe',
      chestMain: '#4d2b66',
      chestHi: '#7c4ba1',
      chestShadow: '#2e1840',
      chestTrim: '#f7d66d',
      sleeveMain: '#38224a',
      sleeveHi: '#6b3e82',
      forearmColor: '#b4e1f5',
      forearmHi: '#ffffff',
      gloveColor: skin,
      pantsMain: '#2b1b38',
      pantsHi: '#482e5c',
      bootMain: '#241729',
      bootHi: '#472f52',
      bootSole: '#141013',
      cloakColor: '#2d1a3d',
      cloakHi: '#593375',
      heldTool: 'staff',
    });
  }

  // Farmer
  if (occupation === 'farmer' || spriteKey === 'farmer') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'straw_hat',
      headgearMain: '#c99742',
      headgearHi: '#f7d66d',
      headgearTrim: '#8a3d24',
      bodyStyle: 'overalls',
      chestMain: '#4a3222',
      chestHi: '#6e4c36',
      chestShadow: '#2e1e14',
      chestTrim: '#cfa16b',
      sleeveMain: '#3f6e34',
      sleeveHi: '#629c52',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#593b28',
      pantsMain: '#3c4654',
      pantsHi: '#596578',
      bootMain: '#2b1b12',
      bootHi: '#523424',
      bootSole: '#141013',
      heldTool: 'pitchfork',
    });
  }

  // Miner
  if (occupation === 'miner') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'miner_helm',
      headgearMain: '#525769',
      headgearHi: '#858ca6',
      headgearTrim: '#f7d66d',
      bodyStyle: 'leather',
      chestMain: '#593e2e',
      chestHi: '#7d5942',
      chestShadow: '#38251a',
      chestTrim: '#cfa16b',
      sleeveMain: '#3d414f',
      sleeveHi: '#5e6478',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#3b2a20',
      pantsMain: '#313440',
      pantsHi: '#4c5163',
      bootMain: '#211c19',
      bootHi: '#423934',
      bootSole: '#141013',
      heldTool: 'pickaxe',
    });
  }

  // Lumberjack
  if (occupation === 'lumberjack') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: race === 'elf' ? undefined : hair,
      beardHi: race === 'elf' ? undefined : hairHi,
      headgear: 'lumber_cap',
      headgearMain: '#8c2b2b',
      headgearHi: '#c94040',
      headgearTrim: '#694632',
      bodyStyle: 'leather',
      chestMain: '#963128',
      chestHi: '#c44b3f',
      chestShadow: '#5e1d18',
      chestTrim: '#cfa16b',
      sleeveMain: '#2b472d',
      sleeveHi: '#446e46',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#473023',
      pantsMain: '#33404f',
      pantsHi: '#4e6175',
      bootMain: '#291a12',
      bootHi: '#4d3224',
      bootSole: '#141013',
      heldTool: 'axe',
    });
  }

  // Carpenter / Sawyer
  if (occupation === 'carpenter') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'smith_cap',
      headgearMain: '#3b5e3c',
      headgearHi: '#5b8a5d',
      bodyStyle: 'apron',
      chestMain: '#7d4b2d',
      chestHi: '#a66842',
      chestShadow: '#4f2c16',
      chestTrim: '#cfa16b',
      sleeveMain: '#d6ccb8',
      sleeveHi: '#f2ece0',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#472c18',
      pantsMain: '#3d332a',
      pantsHi: '#5e4e41',
      bootMain: '#291c14',
      bootHi: '#4a3224',
      bootSole: '#141013',
      heldTool: 'hammer',
    });
  }

  // Tanner / Clothier
  if (occupation === 'tanner') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: race === 'elf' ? 'none' : 'traveler_hood',
      headgearMain: '#6e4527',
      headgearHi: '#9c6137',
      bodyStyle: 'apron',
      chestMain: '#8a522e',
      chestHi: '#b5744a',
      chestShadow: '#543018',
      chestTrim: '#e0b05c',
      sleeveMain: '#52445e',
      sleeveHi: '#786587',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#59331e',
      pantsMain: '#2e2936',
      pantsHi: '#4b4357',
      bootMain: '#241710',
      bootHi: '#472f22',
      bootSole: '#141013',
      heldTool: 'ledger',
    });
  }

  // Blacksmith / Miller / Baker / Artisan / Stablemaster
  if (occupation === 'blacksmith' || occupation === 'miller' || occupation === 'baker' || occupation === 'stablemaster' || spriteKey === 'artisan') {
    const isMiller = occupation === 'miller' || occupation === 'baker';
    const isStable = occupation === 'stablemaster';
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: isMiller && race !== 'dwarf' ? undefined : hasBeard ? hair : undefined,
      beardHi: isMiller && race !== 'dwarf' ? undefined : hasBeard ? hairHi : undefined,
      headgear: 'smith_cap',
      headgearMain: isMiller ? '#d6cfc0' : isStable ? '#693c21' : '#4a3529',
      headgearHi: isMiller ? '#f2ede2' : isStable ? '#9c6137' : '#73513e',
      bodyStyle: 'apron',
      chestMain: isMiller ? '#b8b09e' : isStable ? '#693c21' : '#59331e',
      chestHi: isMiller ? '#ded8c8' : isStable ? '#8a522e' : '#7d4b2d',
      chestShadow: isMiller ? '#857d6e' : '#361f12',
      chestTrim: '#cfa16b',
      sleeveMain: isMiller ? '#ded8c8' : '#c9c2b2',
      sleeveHi: '#f5f1e6',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: isMiller ? skin : '#3b2519',
      pantsMain: '#3c4654',
      pantsHi: '#596578',
      bootMain: '#2b1c14',
      bootHi: '#4a3225',
      bootSole: '#141013',
      heldTool: occupation === 'blacksmith' || spriteKey === 'artisan' ? 'hammer' : 'none',
    });
  }

  // Tavernkeeper / Innkeeper
  if (occupation === 'tavernkeeper') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'merchant_beret',
      headgearMain: '#6e2329',
      headgearHi: '#9e3840',
      headgearTrim: '#f7d66d',
      bodyStyle: 'apron',
      chestMain: '#7d2828',
      chestHi: '#a83c3c',
      chestShadow: '#4a1515',
      chestTrim: '#f2e8d5',
      sleeveMain: '#e5dccb',
      sleeveHi: '#fff7e8',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: skin,
      pantsMain: '#3b2b22',
      pantsHi: '#5e4538',
      bootMain: '#241710',
      bootHi: '#472f22',
      bootSole: '#141013',
      heldTool: 'ledger',
    });
  }

  // Brewer / Maltster
  if (occupation === 'brewer') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: race === 'elf' ? undefined : hair,
      beardHi: race === 'elf' ? undefined : hairHi,
      headgear: 'smith_cap',
      headgearMain: '#8f5b2c',
      headgearHi: '#c78c4c',
      headgearTrim: '#f7d66d',
      bodyStyle: 'apron',
      chestMain: '#6e4527',
      chestHi: '#9c6137',
      chestShadow: '#422815',
      chestTrim: '#cfa16b',
      sleeveMain: '#b8945e',
      sleeveHi: '#dec18a',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#472c18',
      pantsMain: '#332d27',
      pantsHi: '#544a40',
      bootMain: '#241912',
      bootHi: '#473123',
      bootSole: '#141013',
      heldTool: 'hammer',
    });
  }

  // Beekeeper / Apiarist
  if (occupation === 'beekeeper') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      headgear: 'straw_hat',
      headgearMain: '#d4ab4e',
      headgearHi: '#fae084',
      headgearTrim: '#f2ead8',
      bodyStyle: 'tunic',
      chestMain: '#d9cfba',
      chestHi: '#f5efe2',
      chestShadow: '#9e927c',
      chestTrim: '#d4ab4e',
      sleeveMain: '#cfc3ab',
      sleeveHi: '#f0e7d5',
      forearmColor: '#7a5a3a',
      forearmHi: '#a67b50',
      gloveColor: '#694a2d',
      pantsMain: '#4f4638',
      pantsHi: '#756854',
      bootMain: '#2e2116',
      bootHi: '#523b28',
      bootSole: '#141013',
      heldTool: 'ledger',
    });
  }

  // Medieval Doctor / Chirurgeon / Apothecary
  if (occupation === 'doctor') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: race === 'elf' ? 'elf_circlet' : 'traveler_hood',
      headgearMain: '#1f3b35',
      headgearHi: '#346359',
      headgearTrim: '#f7d66d',
      bodyStyle: 'robe',
      chestMain: '#1f3b35',
      chestHi: '#2f5950',
      chestShadow: '#122420',
      chestTrim: '#d4af37',
      sleeveMain: '#6e2329',
      sleeveHi: '#9e3840',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#362318',
      pantsMain: '#242933',
      pantsHi: '#3b4252',
      bootMain: '#1f1510',
      bootHi: '#3d2a20',
      bootSole: '#141013',
      cloakColor: '#25423c',
      cloakHi: '#3c6b61',
      heldTool: 'staff',
    });
  }

  // Butcher
  if (occupation === 'butcher' || spriteKey === 'butcher') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'smith_cap',
      headgearMain: '#d6cfc2',
      headgearHi: '#f5f0e6',
      headgearTrim: '#8a2323',
      bodyStyle: 'apron',
      chestMain: '#ded6ca',
      chestHi: '#f7f2ea',
      chestShadow: '#9e8f82',
      chestTrim: '#962828',
      sleeveMain: '#7d2828',
      sleeveHi: '#ad3e3e',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#5c2b22',
      pantsMain: '#2e2b33',
      pantsHi: '#4b4654',
      bootMain: '#241712',
      bootHi: '#452b22',
      bootSole: '#141013',
      heldTool: 'cleaver',
    });
  }

  // Hunter / Tracker
  if (occupation === 'hunter' || spriteKey === 'hunter') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: race === 'elf' ? undefined : (h % 3 === 0 ? hair : undefined),
      beardHi: race === 'elf' ? undefined : (h % 3 === 0 ? hairHi : undefined),
      headgear: 'ranger_hood',
      headgearMain: '#2d4a2d',
      headgearHi: '#467046',
      headgearTrim: '#9c6e3b',
      bodyStyle: 'leather',
      chestMain: '#4f3824',
      chestHi: '#785639',
      chestShadow: '#2e2014',
      chestTrim: '#cfa16b',
      sleeveMain: '#2b472d',
      sleeveHi: '#426b44',
      forearmColor: '#3b291c',
      forearmHi: '#634732',
      gloveColor: '#3b291c',
      pantsMain: '#2e382e',
      pantsHi: '#4a594a',
      bootMain: '#241810',
      bootHi: '#473022',
      bootSole: '#141013',
      cloakColor: '#263d28',
      cloakHi: '#3d6140',
      quiver: true,
      heldTool: 'bow',
    });
  }

  // Fisherman / Angler
  if (occupation === 'fisherman' || spriteKey === 'fisherman') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: race === 'elf' ? 'ranger_hood' : 'straw_hat',
      headgearMain: race === 'elf' ? '#2c4c5c' : '#9c8353',
      headgearHi: race === 'elf' ? '#46748a' : '#cfa16b',
      headgearTrim: '#2d5980',
      bodyStyle: 'overalls',
      chestMain: '#385769',
      chestHi: '#537b94',
      chestShadow: '#233742',
      chestTrim: '#cfa16b',
      sleeveMain: '#63533d',
      sleeveHi: '#8a7456',
      forearmColor: skin,
      forearmHi: shadeColor(skin, 16),
      gloveColor: '#473023',
      pantsMain: '#2e3c47',
      pantsHi: '#4a5d6e',
      bootMain: '#241a14',
      bootHi: '#453226',
      bootSole: '#141013',
      heldTool: 'fishing_rod',
    });
  }

  // Merchant
  if (occupation === 'merchant' || spriteKey === 'merchant') {
    return applyRace({
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: raceEye,
      hair,
      hairHi,
      beard: race === 'elf' ? undefined : (h % 3 !== 2) || race === 'dwarf' ? hair : undefined,
      beardHi: race === 'elf' ? undefined : (h % 3 !== 2) || race === 'dwarf' ? hairHi : undefined,
      headgear: 'merchant_beret',
      headgearMain: '#7a2222',
      headgearHi: '#b53838',
      headgearTrim: '#f7d66d',
      bodyStyle: 'doublet',
      chestMain: '#334d70',
      chestHi: '#5478a8',
      chestShadow: '#1e2f47',
      chestTrim: '#f7d66d',
      sleeveMain: '#7a4b29',
      sleeveHi: '#a66d42',
      forearmColor: '#ded8c8',
      forearmHi: '#ffffff',
      gloveColor: skin,
      pantsMain: '#2b2936',
      pantsHi: '#484559',
      bootMain: '#1e1612',
      bootHi: '#3d2d25',
      bootSole: '#141013',
      cloakColor: '#263852',
      cloakHi: '#3f5a80',
      heldTool: 'ledger',
    });
  }

  // Townsfolk / Villager fallback (varied tunic colors)
  const villagerTunics = [
    ['#3d5a45', '#5a8263'],
    ['#4f415e', '#736087'],
    ['#6e4a32', '#996b4b'],
    ['#38526e', '#567aa1'],
  ];
  const [vtMain, vtHi] = villagerTunics[(h >>> 5) % villagerTunics.length];
  return applyRace({
    skin,
    skinShadow: shadeColor(skin, -26),
    skinHi: shadeColor(skin, 16),
    eye: raceEye,
    hair,
    hairHi,
    beard: hasBeard ? hair : undefined,
    beardHi: hasBeard ? hairHi : undefined,
    headgear: race === 'elf' ? 'elf_circlet' : race === 'ashborn' ? 'ashborn_horns' : 'none',
    headgearMain: race === 'ashborn' ? '#2c1e26' : hair,
    headgearHi: race === 'ashborn' ? '#63343d' : hairHi,
    headgearTrim: '#cfa16b',
    bodyStyle: 'tunic',
    chestMain: vtMain,
    chestHi: vtHi,
    chestShadow: shadeColor(vtMain, -22),
    chestTrim: '#cfa16b',
    sleeveMain: shadeColor(vtMain, 8),
    sleeveHi: vtHi,
    forearmColor: skin,
    forearmHi: shadeColor(skin, 16),
    gloveColor: skin,
    pantsMain: '#40342b',
    pantsHi: '#5e4d40',
    bootMain: '#291c15',
    bootHi: '#4a3326',
    bootSole: '#141013',
  });
}

// ---------------- PART CANVAS BUILDERS (Cached 1px pixel art) ----------------

const partCache = new Map<string, HTMLCanvasElement>();

function makePartCanvas(
  key: string,
  w: number,
  h: number,
  draw: (px: (x: number, y: number, c: string) => void, ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const existing = partCache.get(key);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    const px = (x: number, y: number, col: string) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    };
    draw(px, ctx);
  }
  partCache.set(key, c);
  return c;
}

function getBlushColor(skin: string, horns?: boolean): string {
  if (horns || luma(skin) < 105) return '#cc4b4b';
  return luma(skin) > 195 ? '#eba4a4' : '#d98a84';
}

function getLipColor(skin: string, horns?: boolean): string {
  if (horns || luma(skin) < 105) return '#7d1e26';
  return luma(skin) > 195 ? '#d4797d' : '#b86266';
}

/**
 * Draws the flowing back-hair layer (long waves, twin braids, high ponytail, or bob)
 * behind the torso and head so female silhouettes read clearly even under hoods or armor.
 */
function drawBackHair(
  ctx: CanvasRenderingContext2D,
  s: PaperDollSpec,
  view: 'center' | 'side',
  bob: number,
  stride: number
) {
  if (s.gender !== 'female') return;
  const style: PaperDollHairStyle = s.hairStyle ?? 'long';
  if (style === 'short') return;

  const ink = '#141013';
  const dark = shadeColor(s.hair, -22);
  const ribbon = s.hairRibbon || '#cfa16b';

  ctx.save();
  if (view === 'center') {
    const sway = Math.round(stride * 0.6);
    if (style === 'long') {
      // Lush wavy mane framing both sides down past the shoulders
      ctx.fillStyle = ink;
      ctx.fillRect(-8, -22 - bob, 16, 15);
      ctx.fillRect(-9 + sway, -12 - bob, 6, 8);
      ctx.fillRect(3 + sway, -12 - bob, 6, 8);
      ctx.fillStyle = dark;
      ctx.fillRect(-7, -21 - bob, 14, 13);
      ctx.fillStyle = s.hair;
      ctx.fillRect(-8 + sway, -11 - bob, 4, 6);
      ctx.fillRect(4 + sway, -11 - bob, 4, 6);
      ctx.fillRect(-7, -20 - bob, 3, 12);
      ctx.fillRect(4, -20 - bob, 3, 12);
      ctx.fillStyle = s.hairHi;
      ctx.fillRect(-7, -19 - bob, 1, 7);
      ctx.fillRect(6, -19 - bob, 1, 7);
      ctx.fillRect(-7 + sway, -10 - bob, 1, 3);
      ctx.fillRect(6 + sway, -10 - bob, 1, 3);
    } else if (style === 'braid') {
      // Twin woven plaits flanking shoulders with golden hair clasps
      for (const side of [-1, 1] as const) {
        const bx = side < 0 ? -7 : 4;
        ctx.fillStyle = ink;
        ctx.fillRect(bx - 1, -20 - bob, 4, 17);
        for (let py = -19; py <= -5; py++) {
          const even = ((py + 30) & 1) === 0;
          ctx.fillStyle = even ? s.hairHi : s.hair;
          ctx.fillRect(bx, py - bob, 2, 1);
          if (py === -7) {
            ctx.fillStyle = ribbon;
            ctx.fillRect(bx, py - bob, 2, 1);
          }
        }
        ctx.fillStyle = dark;
        ctx.fillRect(bx, -5 - bob, 2, 1);
      }
    } else if (style === 'ponytail') {
      // Fluffy crown volume + side tail tips visible behind the head/neck
      ctx.fillStyle = ink;
      ctx.fillRect(-6, -26 - bob, 12, 5);
      ctx.fillRect(-7, -21 - bob, 14, 10);
      ctx.fillStyle = s.hair;
      ctx.fillRect(-5, -25 - bob, 10, 4);
      ctx.fillRect(-6, -20 - bob, 12, 8);
      ctx.fillStyle = s.hairHi;
      ctx.fillRect(-3, -25 - bob, 6, 2);
      ctx.fillStyle = ribbon;
      ctx.fillRect(-2, -23 - bob, 4, 1);
    } else if (style === 'bob') {
      // Rounded shoulder-skimming bob framing the jaw
      ctx.fillStyle = ink;
      ctx.fillRect(-8, -22 - bob, 16, 12);
      ctx.fillStyle = s.hair;
      ctx.fillRect(-7, -21 - bob, 14, 10);
      ctx.fillStyle = s.hairHi;
      ctx.fillRect(-6, -20 - bob, 2, 6);
      ctx.fillRect(4, -20 - bob, 2, 6);
    }
    ctx.restore();
    return;
  }

  // 3/4 side view (facing +x): back hair trails gracefully toward -x and sways with walk stride
  ctx.translate(-5, -20 - bob);
  ctx.rotate(stride * 0.14);
  if (style === 'long') {
    ctx.fillStyle = ink;
    ctx.fillRect(-5, -2, 7, 17);
    ctx.fillRect(-6, 5, 6, 11);
    ctx.fillRect(-5, 14, 4, 4);
    ctx.fillStyle = dark;
    ctx.fillRect(-4, -1, 5, 15);
    ctx.fillStyle = s.hair;
    ctx.fillRect(-5, 6, 5, 9);
    ctx.fillRect(-4, 13, 3, 4);
    ctx.fillRect(-4, 0, 4, 8);
    ctx.fillStyle = s.hairHi;
    ctx.fillRect(-3, 1, 2, 6);
    ctx.fillRect(-4, 8, 2, 5);
  } else if (style === 'braid') {
    ctx.fillStyle = ink;
    ctx.fillRect(-4, 0, 5, 17);
    ctx.fillRect(-5, 10, 4, 8);
    for (let y = 1; y <= 15; y++) {
      const shift = y >= 10 ? -1 : 0;
      ctx.fillStyle = (y & 1) === 0 ? s.hairHi : s.hair;
      ctx.fillRect(-3 + shift, y, 3, 1);
      ctx.fillStyle = dark;
      ctx.fillRect(-3 + shift + (y % 2), y, 1, 1);
    }
    ctx.fillStyle = ribbon;
    ctx.fillRect(-4, 14, 3, 1);
    ctx.fillStyle = s.hairHi;
    ctx.fillRect(-4, 16, 2, 1);
  } else if (style === 'ponytail') {
    // High swept ponytail tied with bright ribbon
    ctx.fillStyle = ribbon;
    ctx.fillRect(-2, -3, 3, 3);
    ctx.fillStyle = ink;
    ctx.fillRect(-7, -4, 6, 7);
    ctx.fillRect(-8, 1, 6, 9);
    ctx.fillRect(-7, 9, 4, 4);
    ctx.fillStyle = s.hair;
    ctx.fillRect(-6, -3, 4, 6);
    ctx.fillRect(-7, 2, 4, 7);
    ctx.fillRect(-6, 9, 2, 3);
    ctx.fillStyle = s.hairHi;
    ctx.fillRect(-5, -3, 2, 4);
    ctx.fillRect(-6, 3, 2, 4);
  } else if (style === 'bob') {
    ctx.fillStyle = ink;
    ctx.fillRect(-4, -1, 6, 10);
    ctx.fillStyle = s.hair;
    ctx.fillRect(-3, 0, 4, 8);
    ctx.fillStyle = s.hairHi;
    ctx.fillRect(-2, 1, 2, 5);
  }
  ctx.restore();
}

function getHeadCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const key = [
    'head',
    isFemale ? 'F' : 'M',
    s.hairStyle || 'short',
    s.hairRibbon || '',
    s.skin,
    s.eye,
    s.hair,
    s.hairHi,
    s.beard || '',
    s.elfEars ? 1 : 0,
    s.horns ? 1 : 0,
    s.headgear,
    s.headgearMain,
    s.headgearHi,
    s.headgearTrim || '',
  ].join('|');

  // 20x18 crisp pixel canvas centered around (10, 12)
  return makePartCanvas(key, 20, 18, (px, ctx) => {
    const ink = '#141013';
    if (s.headgear === 'aurelion_flame') {
      // Blazing living-flame visage with towering jagged tongues & crimson hooded mantle collar
      const deepCrimson = '#47140f';
      const cowlMain = '#7a1f15';
      const cowlHi = '#a82f1b';
      const scar = '#c92812';
      const ember = '#ff5e14';
      const amber = '#ff9c24';
      const gold = '#ffd647';
      const core = '#fff7bd';

      // Towering jagged flame crown (y: 0..6)
      px(9, 0, scar);
      px(10, 0, ember);
      px(8, 1, scar);
      px(9, 1, ember);
      px(10, 1, amber);
      px(6, 2, scar);
      px(8, 2, ember);
      px(9, 2, amber);
      px(10, 2, gold);
      px(11, 2, ember);
      px(13, 2, scar);
      for (let x = 5; x <= 14; x++) {
        if (x === 7 || x === 12) px(x, 3, ember);
        else if (x >= 8 && x <= 11) px(x, 3, gold);
        else px(x, 3, scar);
      }
      for (let x = 4; x <= 15; x++) {
        if (x === 4 || x === 15) px(x, 4, scar);
        else if (x >= 8 && x <= 12) px(x, 4, core);
        else if (x >= 6 && x <= 13) px(x, 4, amber);
        else px(x, 4, ember);
      }
      for (let x = 4; x <= 15; x++) {
        if (x === 4) px(x, 5, scar);
        else if (x >= 8 && x <= 13) px(x, 5, core);
        else if (x >= 6 && x <= 14) px(x, 5, gold);
        else px(x, 5, ember);
      }

      // Radiant golden-white flame visage (3/4 right facing) & trailing flame wisps at back (x: 3..5)
      for (let y = 6; y <= 12; y++) {
        const xl = y <= 8 ? 5 : 6;
        const xr = y <= 10 ? 15 : 14;
        for (let x = xl; x <= xr; x++) {
          if (x === xl || x === xr) px(x, y, y <= 9 ? ember : scar);
          else if (y >= 7 && y <= 10 && x >= 8 && x <= 13) px(x, y, core);
          else if (x >= 7 && x <= 13) px(x, y, gold);
          else px(x, y, amber);
        }
      }
      // Subtle luminous white-gold eye glints
      px(10, 9, '#ffffff');
      px(13, 9, '#ffffff');

      // Back flame curl & shoulder embers behind cowl
      px(3, 8, scar);
      px(4, 8, ember);
      px(3, 10, scar);
      px(4, 10, amber);
      px(3, 11, ember);

      // Fiery tapering chin-flame spilling onto the chest
      for (let x = 8; x <= 12; x++) px(x, 13, x >= 9 && x <= 11 ? core : gold);
      for (let x = 9; x <= 12; x++) px(x, 14, x === 10 || x === 11 ? gold : amber);
      px(9, 15, amber);
      px(10, 15, gold);
      px(11, 15, ember);
      px(10, 16, ember);

      // Deep crimson draped cowl collar framing lower head & back of neck
      for (let y = 11; y <= 17; y++) {
        const cl = y <= 13 ? 4 : 3;
        const cr = y <= 13 ? 7 : 8;
        for (let x = cl; x <= cr; x++) {
          px(x, y, x === cl || y === 17 ? deepCrimson : x === cr ? cowlHi : cowlMain);
        }
      }
      // Front lapel fold of the crimson hood
      px(13, 13, cowlHi);
      px(13, 14, cowlMain);
      px(14, 14, deepCrimson);
      px(13, 15, cowlMain);
      px(14, 15, deepCrimson);
      px(13, 16, deepCrimson);
      return;
    }

    // Base skull / jaw (female jaw tapers slightly softer at y = 13..14)
    for (let y = 5; y <= 14; y++) {
      const xMin = y === 5 ? 6 : y === 14 ? (isFemale ? 7 : 6) : y === 13 && isFemale ? 6 : 5;
      const xMax = y === 5 ? 14 : y === 14 ? (isFemale ? 13 : 14) : 15;
      for (let x = xMin; x <= xMax; x++) {
        const border = y === 5 || y === 14 || x === xMin || x === xMax;
        if (border) px(x, y, ink);
        else if (y === 13 || x === xMin + 1) px(x, y, s.skinShadow);
        else if (x >= 9 && y <= 10) px(x, y, s.skinHi);
        else px(x, y, s.skin);
      }
    }
    // Nose bridge shade & ear on back left side
    px(11, 11, s.skinShadow);
    px(4, 9, ink);
    px(4, 10, ink);
    px(5, 9, s.skin);
    px(5, 10, s.skinShadow);
    if (s.elfEars) {
      // Pointed elf ears peeking out cleanly
      px(3, 8, ink);
      px(2, 8, ink);
      px(3, 9, s.skinHi);
      px(4, 9, s.skin);
      px(16, 8, ink);
      px(17, 8, ink);
      px(16, 9, s.skinHi);
      px(15, 9, s.skin);
    }

    // Expressive 3/4-facing eyes (left eye at 8..9, right eye at 12..13)
    px(8, 9, '#f5f2ea');
    px(9, 9, s.eye);
    px(8, 10, '#f5f2ea');
    px(9, 10, '#141013');
    px(12, 9, '#f5f2ea');
    px(13, 9, s.eye);
    px(12, 10, '#f5f2ea');
    px(13, 10, '#141013');

    if (isFemale) {
      // Crisp outer eyelash flicks, bright eye sparkle, rosy cheek blush, & soft lip tint
      px(7, 9, ink);
      px(14, 9, ink);
      px(8, 8, shadeColor(s.hair, -10));
      px(9, 8, s.hair);
      px(12, 8, s.hair);
      px(13, 8, shadeColor(s.hair, -10));
      const blush = getBlushColor(s.skin, s.horns);
      px(7, 11, blush);
      px(13, 11, blush);
      px(11, 12, getLipColor(s.skin, s.horns));
    } else {
      // Subtle eyebrows
      px(8, 8, s.hair);
      px(9, 8, s.hair);
      px(12, 8, s.hair);
      px(13, 8, s.hair);
    }

    // Hair base (top & swept bangs / side locks)
    const openCrown =
      s.headgear === 'none' ||
      s.headgear === 'elf_circlet' ||
      s.headgear === 'ember_crown' ||
      s.headgear === 'elder_crown' ||
      s.headgear === 'ashborn_horns';
    if (openCrown) {
      for (let x = 5; x <= 14; x++) {
        px(x, 4, ink);
        px(x, 5, s.hairHi);
        px(x, 6, s.hair);
      }
      if (isFemale) {
        // Fuller crown & swept side-parted bangs
        for (let x = 6; x <= 14; x++) px(x, 3, ink);
        for (let x = 6; x <= 13; x++) px(x, 4, x % 3 === 0 ? s.hairHi : s.hair);
        px(6, 7, s.hair);
        px(7, 7, s.hairHi);
        px(8, 7, s.hair);
        px(13, 7, s.hairHi);
        px(14, 7, s.hair);
        // Side framing lock running down past cheek & jaw
        for (let y = 6; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y <= 10 ? s.hairHi : s.hair);
          if (y <= 13) px(6, y, s.hair);
        }
        px(5, 16, ink);
      } else {
        px(6, 7, s.hair);
        px(7, 7, s.hair);
        px(13, 7, s.hairHi);
        px(14, 7, s.hair);
        px(4, 6, ink);
        px(4, 7, ink);
        px(4, 8, ink);
        px(5, 6, s.hair);
        px(5, 7, s.hair);
        px(5, 8, s.hair);
      }
    }

    // Beard (Dwarves, Elders, Townsfolk — never on female sprites)
    if (s.beard && !isFemale) {
      for (let x = 6; x <= 14; x++) {
        px(x, 12, s.beard);
        px(x, 13, x % 2 === 0 ? s.beardHi || s.beard : s.beard);
        px(x, 14, s.beard);
      }
      for (let x = 7; x <= 13; x++) {
        px(x, 15, s.beard);
        px(x, 16, ink);
      }
      px(6, 15, ink);
      px(14, 15, ink);
      px(10, 12, s.skin); // mouth opening hint
      px(11, 12, s.skin);
    }

    // Headgear layers
    if (s.headgear === 'traveler_hood' || s.headgear === 'ranger_hood' || s.headgear === 'acolyte_hood') {
      for (let y = 2; y <= 11; y++) {
        const xl = y <= 3 ? 6 : 4;
        const xr = y <= 3 ? 14 : y <= 7 ? 16 : 15;
        for (let x = xl; x <= xr; x++) {
          const isEdge = y === 2 || x === xl || x === xr;
          const openFace = y >= 6 && x >= 7 && x <= 14;
          if (openFace) continue;
          if (isEdge) px(x, y, ink);
          else if (y <= 5) px(x, y, s.headgearHi);
          else px(x, y, s.headgearMain);
        }
      }
      if (s.headgearTrim) {
        px(7, 5, s.headgearTrim);
        px(13, 5, s.headgearTrim);
      }
      if (isFemale) {
        // Swept bangs & flowing side lock peeking naturally out from inside the hood
        for (let x = 7; x <= 13; x++) px(x, 6, x % 2 === 0 ? s.hairHi : s.hair);
        px(7, 7, s.hair);
        px(14, 7, s.hair);
        for (let y = 8; y <= 15; y++) {
          px(5, y, ink);
          px(6, y, y <= 11 ? s.hairHi : s.hair);
        }
        px(6, 16, ink);
      }
    } else if (s.headgear === 'steel_helm' || s.headgear === 'dwarf_helm' || s.headgear === 'barbute_helm') {
      for (let y = 2; y <= 7; y++) {
        const xl = y === 2 ? 6 : 4;
        const xr = y === 2 ? 14 : 16;
        for (let x = xl; x <= xr; x++) {
          const border = y === 2 || y === 7 || x === xl || x === xr;
          px(x, y, border ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      // Cheekplates & noseguard (slightly open for female framing braids/locks)
      const cheekEnd = isFemale ? 11 : 12;
      for (let y = 7; y <= cheekEnd; y++) {
        px(4, y, ink);
        px(5, y, s.headgearMain);
        if (!isFemale) px(6, y, s.headgearHi);
        px(15, y, ink);
        px(14, y, s.headgearMain);
      }
      if (s.headgear === 'barbute_helm' && !isFemale) {
        px(10, 7, s.headgearHi);
        px(10, 8, s.headgearMain);
        px(10, 9, s.headgearMain);
        px(10, 10, ink);
      }
      if (s.headgearTrim) {
        for (let x = 7; x <= 13; x++) px(x, 6, s.headgearTrim);
      }
      if (isFemale) {
        for (let y = 8; y <= 15; y++) {
          px(5, y, y === 15 ? ink : s.hair);
          px(6, y, y % 2 === 0 ? s.hairHi : s.hair);
        }
        px(6, 16, ink);
      }
    } else if (s.headgear === 'elf_circlet' || s.headgear === 'ember_crown' || s.headgear === 'elder_crown') {
      const trim = s.headgearTrim || '#f7d66d';
      ctx.fillStyle = ink;
      ctx.fillRect(5, 4, 11, 2);
      for (let x = 5; x <= 14; x++) px(x, 5, x % 3 === 0 ? '#fff4d6' : trim);
      px(6, 3, ink);
      px(6, 4, trim);
      px(10, 2, ink);
      px(10, 3, s.headgearHi);
      px(10, 4, trim);
      px(14, 3, ink);
      px(14, 4, trim);
      if (s.headgear === 'ember_crown') {
        px(10, 4, '#e05545');
        px(7, 4, '#e05545');
        px(13, 4, '#e05545');
      }
    } else if (s.headgear === 'ashborn_horns') {
      // Swept obsidian horns curving upward from temples
      for (const [hx, dir] of [[4, -1], [15, 1]] as const) {
        px(hx, 6, ink);
        px(hx + dir, 5, s.headgearMain);
        px(hx + dir, 4, s.headgearHi);
        px(hx + dir * 2, 3, s.headgearHi);
        px(hx + dir * 2, 2, ink);
        px(hx, 4, ink);
      }
    } else if (s.headgear === 'straw_hat') {
      for (let x = 5; x <= 15; x++) {
        px(x, 2, ink);
        px(x, 3, s.headgearHi);
        px(x, 4, s.headgearMain);
      }
      // Wide brim
      for (let x = 1; x <= 18; x++) {
        px(x, 5, x === 1 || x === 18 ? ink : s.headgearTrim || '#8a3d24');
        px(x, 6, x === 1 || x === 18 ? ink : s.headgearHi);
        px(x, 7, ink);
      }
      if (isFemale) {
        for (let y = 8; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y % 2 === 0 ? s.hairHi : s.hair);
          if (y <= 12) px(6, y, s.hair);
        }
        px(5, 16, ink);
      }
    } else if (s.headgear === 'merchant_beret') {
      for (let y = 2; y <= 6; y++) {
        for (let x = 4; x <= 16; x++) {
          px(x, y, y === 2 || x === 4 || x === 16 ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      // White-gold plume feather
      px(14, 1, '#fff4d6');
      px(15, 1, '#f7d66d');
      px(15, 2, '#f7d66d');
      if (isFemale) {
        for (let x = 6; x <= 14; x++) px(x, 6, x % 3 === 0 ? s.hairHi : s.hair);
        for (let y = 7; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y <= 11 ? s.hairHi : s.hair);
        }
        px(5, 16, ink);
      }
    } else if (s.headgear === 'smith_cap' || s.headgear === 'lumber_cap' || s.headgear === 'miner_helm') {
      for (let y = 3; y <= 6; y++) {
        for (let x = 5; x <= 15; x++) {
          px(x, y, y === 3 || x === 5 || x === 15 ? ink : y === 4 ? s.headgearHi : s.headgearMain);
        }
      }
      for (let x = 5; x <= 17; x++) px(x, 7, ink);
      for (let x = 6; x <= 16; x++) px(x, 6, s.headgearMain);
      if (s.headgear === 'miner_helm') {
        // Warm brass lantern badge at front brow
        px(14, 4, '#cfa16b');
        px(15, 4, '#fff3a1');
        px(15, 5, '#f29d38');
      }
      if (isFemale) {
        for (let y = 8; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y % 2 === 0 ? s.hairHi : s.hair);
        }
        px(5, 16, ink);
      }
    }
    if (s.horns && s.headgear !== 'ashborn_horns') {
      const hMain = '#2c1e26';
      const hHi = '#63343d';
      for (const [hx, dir] of [[4, -1], [15, 1]] as const) {
        px(hx, 6, ink);
        px(hx + dir, 5, hMain);
        px(hx + dir, 4, hHi);
        px(hx + dir * 2, 3, hHi);
        px(hx + dir * 2, 2, ink);
        px(hx, 4, ink);
      }
    }
  });
}

function getFrontHeadCanvas(s: PaperDollSpec, helmOnly = false): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const key = [
    helmOnly ? 'fhead_helm' : 'fhead',
    isFemale ? 'F' : 'M',
    s.hairStyle || 'short',
    s.hairRibbon || '',
    s.skin,
    s.eye,
    s.hair,
    s.hairHi,
    s.beard || '',
    s.elfEars ? 1 : 0,
    s.horns ? 1 : 0,
    s.headgear,
    s.headgearMain,
    s.headgearHi,
    s.headgearTrim || '',
  ].join('|');

  return makePartCanvas(key, 20, 18, (px, ctx) => {
    const ink = '#141013';
    if (!helmOnly && s.headgear === 'aurelion_flame') {
      const deepCrimson = '#47140f';
      const cowlMain = '#7a1f15';
      const cowlHi = '#a82f1b';
      const scar = '#c92812';
      const ember = '#ff5e14';
      const amber = '#ff9c24';
      const gold = '#ffd647';
      const core = '#fff7bd';

      // Symmetrical towering jagged flame crown
      px(9, 0, amber);
      px(10, 0, amber);
      px(9, 1, gold);
      px(10, 1, gold);
      px(6, 1, scar);
      px(13, 1, scar);
      px(6, 2, ember);
      px(8, 2, ember);
      px(9, 2, core);
      px(10, 2, core);
      px(11, 2, ember);
      px(13, 2, ember);
      for (let x = 5; x <= 14; x++) {
        if (x === 5 || x === 14) px(x, 3, scar);
        else if (x >= 8 && x <= 11) px(x, 3, core);
        else px(x, 3, amber);
      }
      for (let x = 4; x <= 15; x++) {
        if (x === 4 || x === 15) px(x, 4, scar);
        else if (x >= 7 && x <= 12) px(x, 4, core);
        else if (x >= 5 && x <= 14) px(x, 4, amber);
      }
      for (let x = 4; x <= 15; x++) {
        if (x === 4 || x === 15) px(x, 5, ember);
        else if (x >= 7 && x <= 12) px(x, 5, core);
        else px(x, 5, gold);
      }

      // Symmetrical radiant flame face
      for (let y = 6; y <= 12; y++) {
        const xl = y <= 10 ? 5 : 6;
        const xr = y <= 10 ? 14 : 13;
        for (let x = xl; x <= xr; x++) {
          if (x === xl || x === xr) px(x, y, y <= 9 ? ember : scar);
          else if (y >= 7 && y <= 10 && x >= 7 && x <= 12) px(x, y, core);
          else if (x >= 6 && x <= 13) px(x, y, gold);
          else px(x, y, amber);
        }
      }
      px(8, 9, '#ffffff');
      px(11, 9, '#ffffff');

      // Symmetrical chin flame wisp
      for (let x = 8; x <= 11; x++) px(x, 13, x === 9 || x === 10 ? core : gold);
      px(8, 14, amber);
      px(9, 14, gold);
      px(10, 14, gold);
      px(11, 14, amber);
      px(9, 15, ember);
      px(10, 15, amber);
      px(9, 16, scar);
      px(10, 16, scar);

      // Symmetrical crimson hooded mantle collar flaps
      for (let y = 11; y <= 17; y++) {
        const w = y >= 14 ? 3 : 2;
        for (let i = 0; i < w; i++) {
          const lx = 3 + i;
          const rx = 16 - i;
          px(lx, y, i === 0 || y === 17 ? deepCrimson : i === w - 1 ? cowlHi : cowlMain);
          px(rx, y, i === 0 || y === 17 ? deepCrimson : i === w - 1 ? cowlHi : cowlMain);
        }
      }
      px(4, 10, ember);
      px(15, 10, ember);
      return;
    }

    if (!helmOnly) {
      // Symmetrical skull / jaw (female tapers delicately toward chin)
      for (let y = 5; y <= 14; y++) {
        const xMin = y === 5 ? 6 : y === 14 ? (isFemale ? 7 : 6) : y === 13 && isFemale ? 6 : 5;
        const xMax = y === 5 ? 13 : y === 14 ? (isFemale ? 12 : 13) : y === 13 && isFemale ? 13 : 14;
        for (let x = xMin; x <= xMax; x++) {
          const border = y === 5 || y === 14 || x === xMin || x === xMax;
          if (border) px(x, y, ink);
          else if (y === 13 || x === xMin + 1 || x === xMax - 1) px(x, y, s.skinShadow);
          else if (y <= 9 && x >= 7 && x <= 12) px(x, y, s.skinHi);
          else px(x, y, s.skin);
        }
      }
      // Symmetric ears
      for (const ex of [4, 15]) {
        px(ex, 9, ink);
        px(ex, 10, ink);
      }
      px(5, 9, s.skin);
      px(5, 10, s.skinShadow);
      px(14, 9, s.skin);
      px(14, 10, s.skinShadow);
      if (s.elfEars) {
        px(2, 8, ink);
        px(3, 8, ink);
        px(3, 9, s.skinHi);
        px(4, 9, s.skin);
        px(16, 8, ink);
        px(17, 8, ink);
        px(16, 9, s.skinHi);
        px(15, 9, s.skin);
      }
      // Centered nose bridge shadow
      px(9, 11, s.skinShadow);
      px(10, 11, s.skinShadow);
      // Balanced eyes (left 7..8, right 11..12)
      px(7, 9, '#f5f2ea');
      px(8, 9, s.eye);
      px(7, 10, '#f5f2ea');
      px(8, 10, '#141013');
      px(11, 9, s.eye);
      px(12, 9, '#f5f2ea');
      px(11, 10, '#141013');
      px(12, 10, '#f5f2ea');

      if (isFemale) {
        // Outer eyelash wings, arched brows, rosy cheeks, & soft lip tint
        px(6, 9, ink);
        px(13, 9, ink);
        px(7, 8, s.hair);
        px(8, 8, shadeColor(s.hair, -10));
        px(11, 8, shadeColor(s.hair, -10));
        px(12, 8, s.hair);
        const blush = getBlushColor(s.skin, s.horns);
        px(6, 11, blush);
        px(13, 11, blush);
        const lip = getLipColor(s.skin, s.horns);
        px(9, 12, lip);
        px(10, 12, lip);
      } else {
        // Eyebrows
        px(7, 8, s.hair);
        px(8, 8, s.hair);
        px(11, 8, s.hair);
        px(12, 8, s.hair);
      }

      // Symmetrical Hair
      const openCrown =
        s.headgear === 'none' ||
        s.headgear === 'elf_circlet' ||
        s.headgear === 'ember_crown' ||
        s.headgear === 'elder_crown' ||
        s.headgear === 'ashborn_horns';
      if (openCrown) {
        for (let x = 5; x <= 14; x++) {
          px(x, 4, ink);
          px(x, 5, s.hairHi);
          px(x, 6, s.hair);
        }
        if (isFemale) {
          for (let x = 6; x <= 13; x++) px(x, 3, ink);
          for (let x = 6; x <= 13; x++) px(x, 4, x === 8 || x === 11 ? s.hairHi : s.hair);
          // Parted curtain bangs
          px(6, 7, s.hair);
          px(7, 7, s.hairHi);
          px(12, 7, s.hairHi);
          px(13, 7, s.hair);
          // Symmetrical framing locks flowing down past cheeks
          for (let y = 6; y <= 15; y++) {
            px(4, y, ink);
            px(5, y, y <= 11 ? s.hairHi : s.hair);
            px(14, y, y <= 11 ? s.hairHi : s.hair);
            px(15, y, ink);
          }
          px(5, 16, ink);
          px(14, 16, ink);
        } else {
          px(6, 7, s.hair);
          px(13, 7, s.hair);
          for (const sx of [4, 15]) {
            px(sx, 6, ink);
            px(sx, 7, ink);
            px(sx, 8, ink);
          }
          px(5, 6, s.hair);
          px(5, 7, s.hair);
          px(14, 6, s.hair);
          px(14, 7, s.hair);
        }
      }

      // Symmetrical Beard (never on female sprites)
      if (s.beard && !isFemale) {
        for (let x = 6; x <= 13; x++) {
          px(x, 12, s.beard);
          px(x, 13, x % 2 === 0 ? s.beardHi || s.beard : s.beard);
          px(x, 14, s.beard);
        }
        for (let x = 7; x <= 12; x++) {
          px(x, 15, s.beard);
          px(x, 16, ink);
        }
        px(6, 15, ink);
        px(13, 15, ink);
        px(9, 12, s.skin);
        px(10, 12, s.skin);
      }
    }

    // Symmetrical Headgear
    if (s.headgear === 'traveler_hood' || s.headgear === 'ranger_hood' || s.headgear === 'acolyte_hood') {
      for (let y = 2; y <= 11; y++) {
        const xl = y <= 3 ? 6 : 4;
        const xr = y <= 3 ? 13 : 15;
        for (let x = xl; x <= xr; x++) {
          const isEdge = y === 2 || x === xl || x === xr;
          const openFace = y >= 6 && x >= 6 && x <= 13;
          if (openFace) continue;
          if (isEdge) px(x, y, ink);
          else if (y <= 5) px(x, y, s.headgearHi);
          else px(x, y, s.headgearMain);
        }
      }
      if (s.headgearTrim) {
        px(6, 5, s.headgearTrim);
        px(13, 5, s.headgearTrim);
      }
      if (isFemale && !helmOnly) {
        // Curtain bangs & dual framing side locks cascading beneath the hood
        for (let x = 6; x <= 13; x++) {
          if (x === 9 || x === 10) continue;
          px(x, 6, x === 7 || x === 12 ? s.hairHi : s.hair);
        }
        px(6, 7, s.hair);
        px(13, 7, s.hair);
        for (let y = 10; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y <= 12 ? s.hairHi : s.hair);
          px(14, y, y <= 12 ? s.hairHi : s.hair);
          px(15, y, ink);
        }
        px(5, 16, ink);
        px(14, 16, ink);
      }
    } else if (s.headgear === 'steel_helm' || s.headgear === 'dwarf_helm' || s.headgear === 'barbute_helm') {
      for (let y = 2; y <= 7; y++) {
        const xl = y === 2 ? 6 : 4;
        const xr = y === 2 ? 13 : 15;
        for (let x = xl; x <= xr; x++) {
          const border = y === 2 || y === 7 || x === xl || x === xr;
          px(x, y, border ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      const cheekEnd = isFemale ? 11 : 12;
      for (let y = 7; y <= cheekEnd; y++) {
        px(4, y, ink);
        px(5, y, s.headgearMain);
        px(14, y, s.headgearMain);
        px(15, y, ink);
      }
      if (s.headgear === 'barbute_helm' && !isFemale) {
        px(9, 7, s.headgearHi);
        px(10, 7, s.headgearHi);
        px(9, 8, s.headgearMain);
        px(10, 8, s.headgearMain);
        px(9, 9, ink);
        px(10, 9, ink);
      }
      if (s.headgearTrim) {
        for (let x = 6; x <= 13; x++) px(x, 6, s.headgearTrim);
      }
      if (isFemale && !helmOnly) {
        for (let y = 11; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(14, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(15, y, ink);
        }
        px(5, 16, ink);
        px(14, 16, ink);
      }
    } else if (s.headgear === 'elf_circlet' || s.headgear === 'ember_crown' || s.headgear === 'elder_crown') {
      const trim = s.headgearTrim || '#f7d66d';
      ctx.fillStyle = ink;
      ctx.fillRect(5, 4, 10, 2);
      for (let x = 5; x <= 14; x++) px(x, 5, x % 3 === 0 ? '#fff4d6' : trim);
      px(6, 3, ink);
      px(6, 4, trim);
      px(9, 2, ink);
      px(10, 2, ink);
      px(9, 3, s.headgearHi);
      px(10, 3, s.headgearHi);
      px(9, 4, trim);
      px(10, 4, trim);
      px(13, 3, ink);
      px(13, 4, trim);
      if (s.headgear === 'ember_crown') {
        px(9, 4, '#e05545');
        px(10, 4, '#e05545');
        px(7, 4, '#e05545');
        px(12, 4, '#e05545');
      }
    } else if (s.headgear === 'ashborn_horns') {
      for (const [hx, dir] of [[4, -1], [15, 1]] as const) {
        px(hx, 6, ink);
        px(hx + dir, 5, s.headgearMain);
        px(hx + dir, 4, s.headgearHi);
        px(hx + dir * 2, 3, s.headgearHi);
        px(hx + dir * 2, 2, ink);
        px(hx, 4, ink);
      }
    } else if (s.headgear === 'straw_hat') {
      for (let x = 5; x <= 14; x++) {
        px(x, 2, ink);
        px(x, 3, s.headgearHi);
        px(x, 4, s.headgearMain);
      }
      for (let x = 1; x <= 18; x++) {
        px(x, 5, x === 1 || x === 18 ? ink : s.headgearTrim || '#8a3d24');
        px(x, 6, x === 1 || x === 18 ? ink : s.headgearHi);
        px(x, 7, ink);
      }
      if (isFemale && !helmOnly) {
        for (let y = 8; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(14, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(15, y, ink);
        }
        px(5, 16, ink);
        px(14, 16, ink);
      }
    } else if (s.headgear === 'merchant_beret') {
      for (let y = 2; y <= 6; y++) {
        for (let x = 4; x <= 15; x++) {
          px(x, y, y === 2 || x === 4 || x === 15 ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      px(13, 1, '#fff4d6');
      px(14, 1, '#f7d66d');
      px(14, 2, '#f7d66d');
      if (isFemale && !helmOnly) {
        for (let y = 7; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y <= 11 ? s.hairHi : s.hair);
          px(14, y, y <= 11 ? s.hairHi : s.hair);
          px(15, y, ink);
        }
        px(5, 16, ink);
        px(14, 16, ink);
      }
    } else if (s.headgear === 'smith_cap' || s.headgear === 'lumber_cap' || s.headgear === 'miner_helm') {
      for (let y = 3; y <= 6; y++) {
        for (let x = 5; x <= 14; x++) {
          px(x, y, y === 3 || x === 5 || x === 14 ? ink : y === 4 ? s.headgearHi : s.headgearMain);
        }
      }
      for (let x = 5; x <= 14; x++) px(x, 7, ink);
      if (s.headgear === 'miner_helm') {
        px(9, 4, '#cfa16b');
        px(10, 4, '#fff3a1');
        px(9, 5, '#f29d38');
        px(10, 5, '#f29d38');
      }
      if (isFemale && !helmOnly) {
        for (let y = 8; y <= 15; y++) {
          px(4, y, ink);
          px(5, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(14, y, y % 2 === 0 ? s.hairHi : s.hair);
          px(15, y, ink);
        }
        px(5, 16, ink);
        px(14, 16, ink);
      }
    }
    if (s.horns && s.headgear !== 'ashborn_horns') {
      const hMain = '#2c1e26';
      const hHi = '#63343d';
      for (const [hx, dir] of [[4, -1], [15, 1]] as const) {
        px(hx, 6, ink);
        px(hx + dir, 5, hMain);
        px(hx + dir, 4, hHi);
        px(hx + dir * 2, 3, hHi);
        px(hx + dir * 2, 2, ink);
        px(hx, 4, ink);
      }
    }
  });
}

function getProfileHelmOverlayCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const key = [
    'phelm_ov',
    s.headgear,
    s.headgearMain,
    s.headgearHi,
    s.headgearTrim || '',
  ].join('|');

  return makePartCanvas(key, 20, 18, (px, ctx) => {
    const ink = '#141013';
    if (s.headgear === 'traveler_hood' || s.headgear === 'ranger_hood' || s.headgear === 'acolyte_hood') {
      for (let y = 2; y <= 11; y++) {
        const xl = y <= 3 ? 6 : 4;
        const xr = y <= 3 ? 14 : y <= 7 ? 16 : 15;
        for (let x = xl; x <= xr; x++) {
          const isEdge = y === 2 || x === xl || x === xr;
          const openFace = y >= 6 && x >= 7 && x <= 14;
          if (openFace) continue;
          if (isEdge) px(x, y, ink);
          else if (y <= 5) px(x, y, s.headgearHi);
          else px(x, y, s.headgearMain);
        }
      }
      if (s.headgearTrim) {
        px(7, 5, s.headgearTrim);
        px(13, 5, s.headgearTrim);
      }
    } else if (s.headgear === 'steel_helm' || s.headgear === 'dwarf_helm' || s.headgear === 'barbute_helm') {
      for (let y = 2; y <= 7; y++) {
        const xl = y === 2 ? 6 : 4;
        const xr = y === 2 ? 14 : 16;
        for (let x = xl; x <= xr; x++) {
          const border = y === 2 || y === 7 || x === xl || x === xr;
          px(x, y, border ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      for (let y = 7; y <= 12; y++) {
        px(4, y, ink);
        px(5, y, s.headgearMain);
        px(6, y, s.headgearHi);
        px(15, y, ink);
        px(14, y, s.headgearMain);
      }
      if (s.headgear === 'barbute_helm') {
        px(10, 7, s.headgearHi);
        px(10, 8, s.headgearMain);
        px(10, 9, s.headgearMain);
        px(10, 10, ink);
      }
      if (s.headgearTrim) {
        for (let x = 7; x <= 13; x++) px(x, 6, s.headgearTrim);
      }
    } else if (s.headgear === 'elf_circlet' || s.headgear === 'ember_crown' || s.headgear === 'elder_crown') {
      const trim = s.headgearTrim || '#f7d66d';
      ctx.fillStyle = ink;
      ctx.fillRect(5, 4, 11, 2);
      for (let x = 5; x <= 14; x++) px(x, 5, x % 3 === 0 ? '#fff4d6' : trim);
      px(6, 3, ink);
      px(6, 4, trim);
      px(10, 2, ink);
      px(10, 3, s.headgearHi);
      px(10, 4, trim);
      px(14, 3, ink);
      px(14, 4, trim);
      if (s.headgear === 'ember_crown') {
        px(10, 4, '#e05545');
        px(7, 4, '#e05545');
        px(13, 4, '#e05545');
      }
    }
  });
}

function getTorsoCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const hasSkirt = Boolean(s.skirtHem && isFemale);
  const key = [
    'torso',
    isFemale ? 'F' : 'M',
    hasSkirt ? 'S' : 'N',
    s.emberAura ? 1 : 0,
    s.bodyStyle,
    s.chestMain,
    s.chestHi,
    s.chestShadow,
    s.chestTrim,
    s.beltMain ?? '',
    s.beltBuckle ?? '',
    s.stocky ? 1 : 0,
    s.pauldrons ? `${s.pauldrons.main}:${s.pauldrons.hi}` : '',
  ].join('|');

  // 18x18 torso, cinched waist, hips/belt, & optional flared female skirt / battle-tasset hem
  return makePartCanvas(key, 18, 18, (px) => {
    const ink = '#141013';
    const xL = s.stocky ? (isFemale ? 3 : 2) : isFemale ? 4 : 3;
    const xR = s.stocky ? (isFemale ? 14 : 15) : isFemale ? 13 : 14;

    // Collar & neck opening (slightly softer curved neckline on female sprites)
    px(8, 0, ink);
    px(9, 0, ink);
    px(7, 1, s.chestTrim);
    px(8, 1, isFemale ? s.skin : s.skinShadow);
    px(9, 1, isFemale ? s.skinHi : s.skinShadow);
    px(10, 1, s.chestTrim);

    // Chest torso block (y: 2..11) — hourglass cinch at waist (y: 7..9) for female silhouettes
    for (let y = 2; y <= 11; y++) {
      let inset = 0;
      if (isFemale) {
        if (y === 2) inset = 0;
        else if (y >= 7 && y <= 9) inset = 1; // cinched hourglass waist
        else if (y >= 10) inset = -1; // flared hips / tunic skirt base
      } else {
        inset = y >= 9 && s.bodyStyle !== 'robe' ? 1 : 0;
      }
      const rowL = Math.max(1, xL + inset);
      const rowR = Math.min(16, xR - inset);
      for (let x = rowL; x <= rowR; x++) {
        const border = x === rowL || x === rowR || (y === 11 && !hasSkirt);
        if (border) {
          px(x, y, ink);
        } else if (x <= rowL + (isFemale ? 1 : 2)) {
          px(x, y, s.chestShadow);
        } else if (isFemale && (y === 4 || y === 5) && x >= rowL + 2 && x <= rowR - 2) {
          // Subtle feminine bust highlight contour
          px(x, y, x === 8 || x === 9 ? s.chestMain : s.chestHi);
        } else if (isFemale && y === 6 && x >= rowL + 2 && x <= rowR - 2) {
          px(x, y, s.chestShadow);
        } else if (x >= 9 && y <= 6) {
          px(x, y, s.chestHi);
        } else {
          px(x, y, s.chestMain);
        }
      }
    }

    if (isFemale && s.bodyStyle !== 'plate') {
      // Soft open collar accent
      px(8, 2, s.skin);
      px(9, 2, s.skin);
      px(7, 2, s.chestTrim);
      px(10, 2, s.chestTrim);
    }

    // Style-specific details (chest plate ribs, tabard cross, apron straps, doublet buttons, overalls)
    if (s.bodyStyle === 'plate') {
      for (let x = 6; x <= 11; x++) px(x, 4, s.chestHi);
      px(8, 5, s.chestTrim);
      px(9, 5, s.chestTrim);
      px(8, 6, s.chestTrim);
      px(9, 6, s.chestTrim);
    } else if (s.bodyStyle === 'tabard' || s.bodyStyle === 'doublet') {
      for (let y = isFemale ? 3 : 2; y <= 10; y++) {
        px(9, y, s.chestTrim);
        if (y === 5) {
          px(7, y, s.chestTrim);
          px(8, y, s.chestTrim);
          px(10, y, s.chestTrim);
          px(11, y, s.chestTrim);
        }
      }
    } else if (s.bodyStyle === 'apron') {
      // White/linen shirt collar + leather apron straps
      for (let x = 6; x <= 11; x++) px(x, 2, s.sleeveHi);
      px(6, 3, '#cfa16b');
      px(11, 3, '#cfa16b');
      if (!hasSkirt) {
        for (let y = 10; y <= 13; y++) {
          for (let x = 5; x <= 12; x++) {
            px(x, y, y === 13 || x === 5 || x === 12 ? ink : s.chestMain);
          }
        }
      }
    } else if (s.bodyStyle === 'overalls') {
      for (let x = 5; x <= 12; x++) px(x, 2, s.sleeveMain);
      for (let x = 5; x <= 12; x++) px(x, 3, s.sleeveHi);
      px(6, 3, s.chestMain);
      px(11, 3, s.chestMain);
      px(6, 4, '#cfa16b');
      px(11, 4, '#cfa16b');
    } else if (s.bodyStyle === 'robe') {
      if (s.emberAura) {
        // Wide crimson hooded shoulder mantle folds & blazing golden-amber chest heart glow
        for (let y = 1; y <= 4; y++) {
          for (let x = xL; x <= xR; x++) {
            if (x <= xL + 2 || x >= xR - 2) {
              px(x, y, y <= 2 ? '#a82f1b' : '#7a1f15');
            }
          }
        }
        for (let y = 2; y <= 8; y++) {
          px(8, y, y <= 5 ? '#fff29c' : '#ffd647');
          px(9, y, y <= 6 ? '#fff29c' : '#ff9624');
          if (y <= 5) {
            px(7, y, '#ff731c');
            px(10, y, '#ff731c');
          }
        }
        for (let y = 10; y <= 14; y++) {
          px(8, y, '#ff8a1f');
          px(9, y, '#d94814');
        }
      } else {
        for (let y = isFemale ? 3 : 2; y <= 13; y++) {
          px(8, y, s.chestTrim);
          px(9, y, s.chestTrim);
        }
      }
    }

    // Flared feminine skirt / dress / armored battle-tasset hem over upper thighs
    if (hasSkirt) {
      const isLongDress = s.bodyStyle === 'robe' || s.bodyStyle === 'apron' || s.bodyStyle === 'tunic' || s.bodyStyle === 'doublet';
      const hemBottom = isLongDress ? 16 : 14;
      for (let y = 11; y <= hemBottom; y++) {
        const flare = y >= 13 ? 2 : 1;
        const sl = Math.max(1, xL - flare);
        const sr = Math.min(16, xR + flare);
        for (let x = sl; x <= sr; x++) {
          const isBorder = x === sl || x === sr || y === hemBottom;
          if (isBorder) {
            px(x, y, ink);
          } else if (y === hemBottom - 1) {
            px(x, y, s.chestTrim);
          } else if (x <= sl + 1 || x === 7 || x === 10) {
            px(x, y, s.chestShadow); // subtle pleated skirt fold lines
          } else if (x === 8 || x === 9 || x === sr - 2) {
            px(x, y, s.chestHi);
          } else {
            px(x, y, s.chestMain);
          }
        }
      }
      if (s.bodyStyle === 'apron') {
        // Crisp light apron bib down front center of skirt
        for (let y = 11; y <= hemBottom - 2; y++) {
          for (let x = 7; x <= 10; x++) {
            px(x, y, x === 8 || x === 9 ? s.sleeveHi : s.sleeveMain);
          }
        }
      }
    }

    // Belt / Fitted Waist Sash & Brass/Steel Buckle (y: 8..10 on female waist, 9..10 on male)
    const beltCol = s.beltMain || '#59361e';
    const beltDark = shadeColor(beltCol, -22);
    const buckleCol = s.beltBuckle || '#fff3a1';
    const beltY = isFemale ? 8 : 9;
    const beltL = isFemale ? xL + 1 : xL + 1;
    const beltR = isFemale ? xR - 1 : xR - 1;
    for (let x = beltL; x <= beltR; x++) {
      px(x, beltY, beltDark);
      px(x, beltY + 1, beltCol);
    }
    px(8, beltY, s.chestTrim);
    px(9, beltY, buckleCol);
    px(8, beltY + 1, s.chestTrim);
    px(9, beltY + 1, s.chestTrim);

    // Shoulder Pauldrons if armored (slightly sleeker on female sprites)
    if (s.pauldrons) {
      const pHeight = isFemale ? 3 : 4;
      for (let y = 1; y <= pHeight; y++) {
        for (const px0 of [xL - 1, xR - 1]) {
          px(px0, y, ink);
          px(px0 + 1, y, y === 1 ? ink : s.pauldrons.hi);
          px(px0 + 2, y, y === 1 || y === pHeight ? ink : s.pauldrons.main);
        }
      }
    }
  });
}

function getArmCanvas(s: PaperDollSpec, isFront: boolean): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const key = [
    'arm',
    isFemale ? 'F' : 'M',
    isFront ? 'F' : 'B',
    s.emberAura ? 1 : 0,
    s.sleeveMain,
    s.sleeveHi,
    s.forearmColor,
    s.forearmHi,
    s.gloveColor,
  ].join('|');

  // 8x14 articulated upper arm + angled forearm + hand (pivot at (4, 2))
  return makePartCanvas(key, 8, 14, (px) => {
    const ink = '#141013';
    if (s.emberAura) {
      // Draped crimson robe sleeve opening into radiant golden-orange burning forearm & palm
      for (let y = 1; y <= 6; y++) {
        const xl = y >= 5 ? 1 : 2;
        const xr = y >= 5 ? 6 : 5;
        for (let x = xl; x <= xr; x++) {
          const edge = y === 1 || x === xl || x === xr;
          px(x, y, edge ? '#3b0e0a' : x === xl + 1 ? s.sleeveHi : s.sleeveMain);
        }
      }
      for (let y = 7; y <= 10; y++) {
        const xShift = y >= 8 ? 1 : 0;
        for (let x = 2 + xShift; x <= 5 + xShift; x++) {
          const edge = x === 2 + xShift || x === 5 + xShift;
          px(x, y, edge ? '#d94814' : x === 3 + xShift ? s.forearmHi : s.forearmColor);
        }
      }
      for (let y = 10; y <= 12; y++) {
        for (let x = 3; x <= 6; x++) {
          const edge = y === 12 || x === 3 || x === 6;
          px(x, y, edge ? '#ff8a1f' : s.gloveColor);
        }
      }
      return;
    }

    if (isFemale) {
      // Sleeker contoured 3px female arm & soft sleeve puff
      for (let y = 1; y <= 6; y++) {
        const xl = y <= 3 ? 2 : 3;
        const xr = 5;
        for (let x = xl; x <= xr; x++) {
          const edge = y === 1 || x === xl || x === xr;
          px(x, y, edge ? ink : x === xl + 1 ? s.sleeveHi : s.sleeveMain);
        }
      }
      for (let y = 6; y <= 10; y++) {
        const xShift = y >= 8 ? 1 : 0;
        for (let x = 3 + xShift; x <= 5 + xShift; x++) {
          const edge = x === 3 + xShift || x === 5 + xShift;
          if (edge) px(x, y, ink);
          else if (y === 9) px(x, y, '#262129');
          else px(x, y, s.forearmHi);
        }
      }
      for (let y = 10; y <= 12; y++) {
        for (let x = 3; x <= 5; x++) {
          const edge = y === 12 || x === 3 || x === 5;
          px(x, y, edge ? ink : s.gloveColor);
        }
      }
      return;
    }

    // Upper Arm / Sleeve (y: 1..6, x: 2..5)
    for (let y = 1; y <= 6; y++) {
      for (let x = 2; x <= 5; x++) {
        const edge = y === 1 || x === 2 || x === 5;
        px(x, y, edge ? ink : x === 3 ? s.sleeveHi : s.sleeveMain);
      }
    }
    // Elbow crease & bent Forearm + Bracer/Vambrace (y: 6..10, leaning slightly forward +x)
    for (let y = 6; y <= 10; y++) {
      const xShift = y >= 8 ? 1 : 0;
      for (let x = 2 + xShift; x <= 5 + xShift; x++) {
        const edge = x === 2 + xShift || x === 5 + xShift;
        if (edge) px(x, y, ink);
        else if (y === 9) px(x, y, '#262129'); // wrist strap / cuff
        else px(x, y, x === 3 + xShift ? s.forearmHi : s.forearmColor);
      }
    }
    // Hand / Gauntlet Grip (y: 10..12, x: 3..6)
    for (let y = 10; y <= 12; y++) {
      for (let x = 3; x <= 6; x++) {
        const edge = y === 12 || x === 3 || x === 6;
        px(x, y, edge ? ink : s.gloveColor);
      }
    }
  });
}

function getLegCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const key = [
    'leg',
    isFemale ? 'F' : 'M',
    s.pantsMain,
    s.pantsHi,
    s.bootMain,
    s.bootHi,
    s.bootSole,
  ].join('|');

  // 8x14 articulated leg: thigh/trouser (0..5), knee (5..6), greave/cuff (6..8), detailed boot (8..13)
  return makePartCanvas(key, 8, 14, (px) => {
    const ink = '#141013';
    const xL = isFemale ? 2 : 1;
    // Thigh & Knee (y: 0..7)
    for (let y = 0; y <= 7; y++) {
      for (let x = xL; x <= 5; x++) {
        const edge = x === xL || x === 5;
        if (edge) px(x, y, ink);
        else if (y === 5) px(x, y, shadeColor(s.pantsMain, -16)); // knee crease
        else px(x, y, x === 3 || x === 4 ? s.pantsHi : s.pantsMain);
      }
    }
    // Boot Cuff & Ankle (y: 7..9)
    for (let x = xL; x <= 5; x++) {
      px(x, 7, x === xL || x === 5 ? ink : s.bootHi);
      px(x, 8, x === xL || x === 5 ? ink : s.bootMain);
    }
    px(4, 8, '#cfa16b'); // boot buckle glint!

    // Detailed Boot Shaft, Vamp & Toe Cap extending +1px forward (y: 9..13)
    for (let y = 9; y <= 13; y++) {
      const xEnd = y >= 11 ? 6 : 5;
      for (let x = xL; x <= xEnd; x++) {
        const edge = x === xL || x === xEnd || y === 13;
        if (y === 13) px(x, y, s.bootSole);
        else if (edge) px(x, y, ink);
        else if (y === 11 && x >= 3) px(x, y, s.bootHi); // rounded boot toe highlight
        else px(x, y, x === xL + 1 ? s.bootMain : s.bootHi);
      }
    }
  });
}

function getFrontLegCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const isFemale = s.gender === 'female';
  const key = [
    'fleg',
    isFemale ? 'F' : 'M',
    s.pantsMain,
    s.pantsHi,
    s.bootMain,
    s.bootHi,
    s.bootSole,
  ].join('|');

  // 7x14 straight front-facing leg & symmetrical boot
  return makePartCanvas(key, 7, 14, (px) => {
    const ink = '#141013';
    const xL = isFemale ? 2 : 1;
    const xR = 5;
    for (let y = 0; y <= 6; y++) {
      for (let x = xL; x <= xR; x++) {
        const edge = x === xL || x === xR;
        if (edge) px(x, y, ink);
        else if (y === 5) px(x, y, shadeColor(s.pantsMain, -16));
        else px(x, y, x === xL + 1 || x === 3 ? s.pantsHi : s.pantsMain);
      }
    }
    for (let x = xL; x <= xR; x++) {
      px(x, 7, x === xL || x === xR ? ink : s.bootHi);
      px(x, 8, x === xL || x === xR ? ink : s.bootMain);
    }
    px(3, 8, '#cfa16b');
    for (let y = 9; y <= 13; y++) {
      for (let x = xL; x <= xR; x++) {
        const edge = x === xL || x === xR || y === 13;
        if (y === 13) px(x, y, s.bootSole);
        else if (edge) px(x, y, ink);
        else if (y === 11 && (x === xL + 1 || x === 3)) px(x, y, s.bootHi);
        else px(x, y, x === xR - 1 ? s.bootMain : s.bootHi);
      }
    }
  });
}

function drawHeldToolInHand(
  ctx: CanvasRenderingContext2D,
  tool: PaperDollHeldTool,
  hx: number,
  hy: number,
  swingTimer: number
) {
  if (tool === 'none') return;
  ctx.save();
  ctx.translate(hx, hy);
  if (swingTimer > 0) ctx.rotate(0.65);

  if (tool === 'spear') {
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1, -18, 3, 28);
    ctx.fillStyle = '#8a522e';
    ctx.fillRect(0, -13, 1.5, 22);
    // Steel spearhead
    ctx.fillStyle = '#dce0eb';
    ctx.fillRect(-1, -20, 3, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -22, 1.5, 3);
  } else if (tool === 'bow') {
    ctx.strokeStyle = '#141013';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-2, -1, 9, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#9c6137';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-2, -1, 9, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#e8dec6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(1, 7);
    ctx.stroke();
  } else if (tool === 'hammer') {
    ctx.fillStyle = '#693c21';
    ctx.fillRect(0, -9, 2, 12);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-3, -12, 8, 5);
    ctx.fillStyle = '#8e94a8';
    ctx.fillRect(-2, -11, 6, 3);
    ctx.fillStyle = '#dce0eb';
    ctx.fillRect(-2, -11, 6, 1);
  } else if (tool === 'pickaxe') {
    ctx.fillStyle = '#693c21';
    ctx.fillRect(0, -10, 2, 13);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-4, -12, 10, 3);
    ctx.fillStyle = '#9aa1b8';
    ctx.fillRect(-3, -11, 8, 2);
    ctx.fillRect(-4, -10, 2, 2);
    ctx.fillRect(4, -10, 2, 2);
  } else if (tool === 'axe') {
    ctx.fillStyle = '#693c21';
    ctx.fillRect(0, -11, 2, 14);
    ctx.fillStyle = '#141013';
    ctx.fillRect(1, -12, 5, 6);
    ctx.fillStyle = '#b4b7c4';
    ctx.fillRect(2, -11, 3, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -11, 1, 4);
  } else if (tool === 'pitchfork') {
    ctx.fillStyle = '#8a522e';
    ctx.fillRect(0, -14, 1.5, 22);
    ctx.fillStyle = '#949cb5';
    ctx.fillRect(-2, -15, 6, 1.5);
    ctx.fillRect(-2, -19, 1.5, 4);
    ctx.fillRect(0, -19, 1.5, 4);
    ctx.fillRect(2.5, -19, 1.5, 4);
  } else if (tool === 'staff') {
    ctx.fillStyle = '#4f2c16';
    ctx.fillRect(0, -15, 2, 24);
    ctx.fillStyle = '#63a6c9';
    ctx.fillRect(-1, -18, 4, 4);
    ctx.fillStyle = '#fff4d6';
    ctx.fillRect(0, -17, 2, 2);
  } else if (tool === 'ledger') {
    ctx.fillStyle = '#3b2316';
    ctx.fillRect(-2, -4, 6, 7);
    ctx.fillStyle = '#ebe4d3';
    ctx.fillRect(-1, -3, 4, 5);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(-2, -2, 1, 3);
  } else if (tool === 'cleaver') {
    ctx.fillStyle = '#5c3419';
    ctx.fillRect(0, -3, 2, 7);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-2, -13, 6, 11);
    ctx.fillStyle = '#bcc5d1';
    ctx.fillRect(-1, -12, 4, 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -12, 1.5, 9);
    ctx.fillStyle = '#a32929';
    ctx.fillRect(1, -5, 1.5, 2);
  } else if (tool === 'fishing_rod') {
    const rodGrid = ITEM_SPRITES.fishing_rod;
    if (isValidSpriteGrid(rodGrid)) {
      const rodCanvas = getSpriteCanvas(rodGrid);
      ctx.save();
      ctx.rotate(-0.18);
      ctx.drawImage(rodCanvas, -4, -14, 16, 16);
      ctx.restore();
    } else {
      ctx.fillStyle = '#693c21';
      ctx.fillRect(0, -14, 2, 18);
      ctx.fillStyle = '#cfa16b';
      ctx.fillRect(0, -2, 2, 2);
    }
  }

  ctx.restore();
}

export interface DrawPaperDollOptions {
  view?: PaperDollView;
  baseViewGrids?: {
    left?: PixelGrid16;
    center?: PixelGrid16;
    right?: PixelGrid16;
  };
  hideArmorOverlays?: boolean;
  armorDefs?: {
    helm?: ArmorDef | null;
    chest?: ArmorDef | null;
    legs?: ArmorDef | null;
    boots?: ArmorDef | null;
    belt?: ArmorDef | null;
  };
  armorSprites?: {
    helm?: PixelGrid16 | null;
    chest?: PixelGrid16 | null;
    legs?: PixelGrid16 | null;
    boots?: PixelGrid16 | null;
    belt?: PixelGrid16 | null;
  };
  walkPhase?: number;
  isMoving?: boolean;
  mounted?: boolean;
  swingTimer?: number;
  swingDuration?: number;
  weaponSprite?: PixelGrid16 | null;
  weaponKind?: WeaponKind;
  offhandWeaponSprite?: PixelGrid16 | null;
  offhandWeaponKind?: WeaponKind;
  shieldSprite?: PixelGrid16 | null;
  blocking?: boolean;
  showWeaponsInSwing?: boolean;
  hideHeldTool?: boolean;
  scale?: number;
  time?: number;
  ignoreRaceScale?: boolean;
  childStage?: ChildGrowthStage;
  timedAction?: {
    kind: TimedActionKind;
    progress: number;
    itemSprite?: PixelGrid16 | null;
  } | null;
}

export function drawBabyCradleSprite(
  ctx: CanvasRenderingContext2D,
  opts: {
    skinColor: string;
    hairColor: string;
    eyeColor: string;
    race: RaceId;
    clothColor?: string;
    time?: number;
  }
) {
  const t = opts.time ?? 0;
  const rock = Math.sin(t * 2.2) * 0.045;
  const blanket = opts.clothColor ?? '#769cb5';
  const blanketHi = shadeColor(blanket, 28);
  const blanketDark = shadeColor(blanket, -28);
  const skinShadow = shadeColor(opts.skinColor, -24);

  ctx.save();
  ctx.translate(0, 8);
  ctx.rotate(rock);
  ctx.translate(0, -8);

  // Carved oak rockers resting near y = +12
  ctx.fillStyle = '#3b2010';
  ctx.fillRect(-11, 10, 22, 2);
  ctx.fillRect(-12, 9, 2, 2);
  ctx.fillRect(10, 9, 2, 2);

  // Cradle oak body
  ctx.fillStyle = '#141013';
  ctx.fillRect(-11, -1, 22, 11);
  ctx.fillStyle = '#7d4a26';
  ctx.fillRect(-10, 0, 20, 9);
  ctx.fillStyle = '#9c6137';
  ctx.fillRect(-9, 1, 18, 2);
  // Headboard post
  ctx.fillStyle = '#5c3419';
  ctx.fillRect(-11, -4, 3, 5);
  ctx.fillStyle = '#9c6137';
  ctx.fillRect(-10, -3, 2, 2);

  // Soft cream pillow
  ctx.fillStyle = '#ebe4d3';
  ctx.fillRect(-8, 0, 6, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-7, 1, 4, 2);

  // Swaddled baby head peeking from pillow
  ctx.fillStyle = '#141013';
  ctx.fillRect(-7, -3, 7, 7);
  ctx.fillStyle = opts.skinColor;
  ctx.fillRect(-6, -2, 5, 5);
  ctx.fillStyle = skinShadow;
  ctx.fillRect(-6, 2, 5, 1);

  // Race features (elf ears / ashborn horn nubs)
  if (opts.race === 'elf') {
    ctx.fillStyle = opts.skinColor;
    ctx.fillRect(-8, 0, 2, 1);
    ctx.fillRect(-1, 0, 2, 1);
  } else if (opts.race === 'ashborn') {
    ctx.fillStyle = '#d4c39c';
    ctx.fillRect(-6, -4, 1, 2);
    ctx.fillRect(-2, -4, 1, 2);
  }

  // Hair tuft
  ctx.fillStyle = opts.hairColor;
  ctx.fillRect(-6, -3, 5, 2);
  ctx.fillRect(-5, -4, 3, 1);

  // Rosy cheeks + tiny blink eyes
  ctx.fillStyle = '#e58a82';
  ctx.fillRect(-6, 1, 1, 1);
  ctx.fillRect(-2, 1, 1, 1);
  const blink = Math.sin(t * 1.4) > 0.92;
  ctx.fillStyle = blink ? '#3b241d' : opts.eyeColor;
  ctx.fillRect(-5, 0, 1, 1);
  ctx.fillRect(-3, 0, 1, 1);

  // Quilted medieval blanket wrap
  ctx.fillStyle = blanketDark;
  ctx.fillRect(-1, 0, 10, 7);
  ctx.fillStyle = blanket;
  ctx.fillRect(0, 1, 9, 5);
  ctx.fillStyle = blanketHi;
  ctx.fillRect(0, 1, 8, 2);
  ctx.fillStyle = '#f2e8d2';
  ctx.fillRect(-1, 1, 2, 5);

  // Gentle floating sleep 'z'
  const zLift = (t * 6) % 7;
  ctx.fillStyle = 'rgba(247, 214, 109, 0.85)';
  ctx.fillRect(Math.round(-3 + Math.sin(t * 2) * 1.5), Math.round(-7 - zLift), 2, 1);
  ctx.fillRect(Math.round(-2 + Math.sin(t * 2) * 1.5), Math.round(-6 - zLift), 1, 1);
  ctx.fillRect(Math.round(-3 + Math.sin(t * 2) * 1.5), Math.round(-5 - zLift), 2, 1);

  ctx.restore();
}

function drawCustomBaseCharacter(
  ctx: CanvasRenderingContext2D,
  grid: PixelGrid16,
  flipH: boolean,
  view: PaperDollView,
  moving: boolean,
  mounted: boolean | undefined,
  bob: number,
  stride: number,
  liftA: number,
  liftB: number
) {
  const dollCanvas = getRectSpriteCanvas(grid, PAPER_DOLL_W, PAPER_DOLL_H);
  ctx.save();
  if (flipH) ctx.scale(-1, 1);

  // Upper body + head (rows 0..25 -> y: -27..-2)
  ctx.drawImage(dollCanvas, 0, 0, PAPER_DOLL_W, 26, -16, -27 - bob, PAPER_DOLL_W, 26);

  // Lower legs & boots (rows 26..39 -> y: -1..+12)
  if (!moving || mounted) {
    ctx.drawImage(dollCanvas, 0, 26, PAPER_DOLL_W, 14, -16, -1, PAPER_DOLL_W, 14);
  } else {
    const stepX = view === 'center' ? 0 : Math.round(stride * 1.6);
    // Left half legs/boots
    ctx.drawImage(dollCanvas, 0, 26, 16, 14, -16 + stepX, -1 - Math.round(liftA), 16, 14);
    // Right half legs/boots
    ctx.drawImage(dollCanvas, 16, 26, 16, 14, -stepX, -1 - Math.round(liftB), 16, 14);
  }

  ctx.restore();
}

function drawCustomEquippedArmorOverlays(
  ctx: CanvasRenderingContext2D,
  spec: PaperDollSpec,
  opts: DrawPaperDollOptions,
  view: PaperDollView,
  moving: boolean,
  bob: number,
  stride: number,
  liftA: number,
  liftB: number
) {
  if (opts.hideArmorOverlays) return;
  const helmGrid = opts.armorSprites?.helm ?? opts.armorDefs?.helm?.sprite;
  const chestGrid = opts.armorSprites?.chest ?? opts.armorDefs?.chest?.sprite;
  const legsGrid = opts.armorSprites?.legs ?? opts.armorDefs?.legs?.sprite;
  const bootsGrid = opts.armorSprites?.boots ?? opts.armorDefs?.boots?.sprite;
  const beltGrid = opts.armorSprites?.belt ?? opts.armorDefs?.belt?.sprite;

  const hasHelm =
    Boolean(getSpriteContentBounds(helmGrid)) ||
    Boolean(!opts.armorSprites?.helm && opts.armorDefs?.helm && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.helm.id));
  const hasChest =
    Boolean(getSpriteContentBounds(chestGrid)) ||
    Boolean(!opts.armorSprites?.chest && opts.armorDefs?.chest && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.chest.id));
  const hasLegs =
    Boolean(getSpriteContentBounds(legsGrid)) ||
    Boolean(!opts.armorSprites?.legs && opts.armorDefs?.legs && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.legs.id));
  const hasBoots =
    Boolean(getSpriteContentBounds(bootsGrid)) ||
    Boolean(!opts.armorSprites?.boots && opts.armorDefs?.boots && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.boots.id));
  const hasBelt =
    Boolean(getSpriteContentBounds(beltGrid)) ||
    Boolean(!opts.armorSprites?.belt && opts.armorDefs?.belt && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.belt.id));

  if (!hasHelm && !hasChest && !hasLegs && !hasBoots && !hasBelt) return;

  ctx.save();
  if (view === 'left') ctx.scale(-1, 1);

  if (hasLegs || hasBoots) {
    const legCanvas = view === 'center' ? getFrontLegCanvas(spec) : getLegCanvas(spec);
    const sy = hasLegs ? 0 : 7;
    const sh = hasBoots ? 14 - sy : 7;
    if (view === 'center') {
      const lxA = -6;
      const lxB = 0;
      ctx.drawImage(legCanvas, 0, sy, 7, sh, lxA, -1 + sy - Math.round(liftA), 7, sh);
      ctx.drawImage(legCanvas, 0, sy, 7, sh, lxB, -1 + sy - Math.round(liftB), 7, sh);
      if (getSpriteContentBounds(legsGrid)) {
        drawCustomLegPartSprite(ctx, legsGrid, -5, -1 - Math.round(liftA), 5, 8, 'left');
        drawCustomLegPartSprite(ctx, legsGrid, 0, -1 - Math.round(liftB), 5, 8, 'right');
      }
      if (getSpriteContentBounds(bootsGrid)) {
        drawCustomLegPartSprite(ctx, bootsGrid, -6, 5 - Math.round(liftA), 6, 7, 'left');
        drawCustomLegPartSprite(ctx, bootsGrid, 0, 5 - Math.round(liftB), 6, 7, 'right');
      }
    } else if (opts.mounted) {
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -2, -2 + sy, 8, sh);
      if (getSpriteContentBounds(legsGrid)) {
        drawCustomLegPartSprite(ctx, legsGrid, -1, -2, 5, 8, 'right');
      }
      if (getSpriteContentBounds(bootsGrid)) {
        drawCustomLegPartSprite(ctx, bootsGrid, -1, 4, 6, 7, 'right');
      }
    } else {
      const offB = moving ? Math.round(-stride * 2.0) : 0;
      const offA = moving ? Math.round(stride * 2.0) : 0;
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -1 + offB, -1 + sy - Math.round(liftB), 8, sh);
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -6 + offA, -1 + sy - Math.round(liftA), 8, sh);
      if (getSpriteContentBounds(legsGrid)) {
        drawCustomLegPartSprite(ctx, legsGrid, offB, -1 - Math.round(liftB), 5, 8, 'right');
        drawCustomLegPartSprite(ctx, legsGrid, -5 + offA, -1 - Math.round(liftA), 5, 8, 'left');
      }
      if (getSpriteContentBounds(bootsGrid)) {
        drawCustomLegPartSprite(ctx, bootsGrid, offB, 5 - Math.round(liftB), 6, 7, 'right');
        drawCustomLegPartSprite(ctx, bootsGrid, -5 + offA, 5 - Math.round(liftA), 6, 7, 'left');
      }
    }
  }

  if (hasChest) {
    if (getSpriteContentBounds(chestGrid)) {
      const underTorso = getTorsoCanvas({ ...spec, pauldrons: undefined, bodyStyle: 'tunic' });
      ctx.drawImage(underTorso, -9, -13 - bob);
      drawCustomChestSprite(ctx, chestGrid, bob);
    } else {
      const torsoCanvas = getTorsoCanvas(spec);
      ctx.drawImage(torsoCanvas, -9, -13 - bob);
    }
  }

  if (hasBelt) {
    if (getSpriteContentBounds(beltGrid)) {
      drawCustomBeltSprite(ctx, beltGrid, bob);
    } else if (!hasChest) {
      const torsoCanvas = getTorsoCanvas(spec);
      ctx.drawImage(torsoCanvas, 3, 9, 12, 3, -6, -4 - bob, 12, 3);
    }
  }

  if (hasHelm) {
    if (getSpriteContentBounds(helmGrid)) {
      drawCustomHelmSprite(ctx, helmGrid, bob);
    } else {
      const helmOverlay =
        view === 'center' ? getFrontHeadCanvas(spec, true) : getProfileHelmOverlayCanvas(spec);
      ctx.drawImage(helmOverlay, -10, -27 - bob);
    }
  }

  ctx.restore();
}

function drawCustomDollWeaponsAndShield(
  ctx: CanvasRenderingContext2D,
  opts: DrawPaperDollOptions,
  view: PaperDollView,
  bob: number,
  stride: number
) {
  const hasOffhandWeapon = isValidSpriteGrid(opts.offhandWeaponSprite);
  const hasMainWeapon = isValidSpriteGrid(opts.weaponSprite);
  const hasShield = (!opts.blocking || opts.showWeaponsInSwing) && isValidSpriteGrid(opts.shieldSprite);

  if (view === 'center') {
    const offhandAngle =
      hasOffhandWeapon && opts.swingTimer && opts.swingTimer > 0
        ? 0.65 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.4
        : -stride * 0.22;
    if (hasOffhandWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
      const owCanvas = getSpriteCanvas(opts.offhandWeaponSprite!);
      ctx.save();
      ctx.translate(9, -3 - bob);
      ctx.rotate(offhandAngle - 0.15);
      ctx.drawImage(owCanvas, -6, -9, 13, 13);
      ctx.restore();
    }
    if (hasMainWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
      const wCanvas = getSpriteCanvas(opts.weaponSprite!);
      const swingAngle =
        opts.swingTimer && opts.swingTimer > 0
          ? -0.8 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.7
          : stride * 0.25;
      ctx.save();
      ctx.translate(-9, -3 - bob);
      ctx.rotate(swingAngle - 0.35);
      ctx.drawImage(wCanvas, -7, -9, 14, 14);
      ctx.restore();
    }
    if (hasShield) {
      const sCanvas = getSpriteCanvas(opts.shieldSprite!);
      if (opts.blocking) {
        ctx.drawImage(sCanvas, -6, -13 - bob, 13, 13);
      } else {
        ctx.drawImage(sCanvas, 4, -9 - bob, 11, 11);
      }
    }
    return;
  }

  ctx.save();
  if (view === 'left') ctx.scale(-1, 1);

  if (hasOffhandWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
    const owCanvas = getSpriteCanvas(opts.offhandWeaponSprite!);
    ctx.save();
    ctx.translate(4, -11 - bob);
    const offhandAngle =
      opts.swingTimer && opts.swingTimer > 0
        ? 0.75 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.65
        : -stride * 0.35;
    ctx.rotate(offhandAngle);
    ctx.translate(3, 9);
    ctx.rotate(-0.25);
    ctx.drawImage(owCanvas, -5, -8, 13, 13);
    ctx.restore();
  }

  if (hasMainWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
    const wCanvas = getSpriteCanvas(opts.weaponSprite!);
    ctx.save();
    ctx.translate(-5, -11 - bob);
    const swingAngle =
      opts.swingTimer && opts.swingTimer > 0
        ? -0.9 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.9
        : stride * 0.42;
    ctx.rotate(swingAngle);
    ctx.translate(3, 9);
    ctx.rotate(opts.weaponKind === 'bow' || opts.weaponKind === 'crossbow' ? -0.1 : -0.35);
    ctx.drawImage(wCanvas, -6, -9, 14, 14);
    ctx.restore();
  }

  if (hasShield) {
    const sCanvas = getSpriteCanvas(opts.shieldSprite!);
    if (opts.blocking) {
      ctx.drawImage(sCanvas, 0, -14 - bob, 13, 13);
    } else {
      ctx.drawImage(sCanvas, 3, -9 - bob, 11, 11);
    }
  }

  ctx.restore();
}

function drawAurelionFireRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  phase: number
) {
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  const ringPts: [number, number][] = [
    [-1, -3],
    [0, -3],
    [1, -3],
    [2, -2],
    [3, -1],
    [3, 0],
    [3, 1],
    [2, 2],
    [1, 3],
    [0, 3],
    [-1, 3],
    [-2, 2],
    [-3, 1],
    [-3, 0],
    [-3, -1],
    [-2, -2],
  ];
  const gapIdx = Math.floor(((phase % 1) + 1) % 1 * ringPts.length);
  for (let i = 0; i < ringPts.length; i++) {
    if (i === gapIdx) continue;
    const [px, py] = ringPts[i];
    ctx.fillStyle = (i + gapIdx) % 4 === 0 ? '#ffd647' : '#ff6f1a';
    ctx.fillRect(rx + px, ry + py, 1, 1);
  }
}

function drawAurelionEmberEffects(
  ctx: CanvasRenderingContext2D,
  view: PaperDollView,
  bob: number,
  time: number,
  layer: 'back' | 'front'
) {
  const flicker = Math.round(Math.sin(time * 9) * 1);
  if (layer === 'back') {
    // Sweeping crimson cloak train & rising ember flames along the mantle hem
    if (view === 'center') {
      ctx.fillStyle = '#47140f';
      ctx.fillRect(-10, -2 - bob, 20, 13);
      ctx.fillStyle = '#7a1f15';
      ctx.fillRect(-9, -1 - bob, 18, 11);
      ctx.fillStyle = '#a82f1b';
      ctx.fillRect(-8, 0 - bob, 3, 9);
      ctx.fillRect(5, 0 - bob, 3, 9);
      // Hem flames
      for (const fx of [-9, -6, 5, 8]) {
        const h = 3 + ((Math.abs(fx) + Math.abs(flicker)) % 3);
        ctx.fillStyle = '#d93814';
        ctx.fillRect(fx, 11 - h, 2, h);
        ctx.fillStyle = '#ff8a1f';
        ctx.fillRect(fx, 11 - Math.max(1, h - 1), 1, 2);
      }
    } else {
      // Swept crimson cloak train trailing behind (-x)
      ctx.fillStyle = '#47140f';
      ctx.fillRect(-13, -8 - bob, 14, 19);
      ctx.fillStyle = '#7a1f15';
      ctx.fillRect(-12, -7 - bob, 12, 17);
      ctx.fillStyle = '#a82f1b';
      ctx.fillRect(-10, -6 - bob, 4, 14);
      // Lower mantle flames licking upward from hem & shoulders
      const hemFlames: [number, number, string][] = [
        [-13, 6 + flicker, '#ff5e14'],
        [-12, 4 - flicker, '#ffd647'],
        [-10, 7 + flicker, '#ff8a1f'],
        [-8, 5 - flicker, '#d93814'],
        [-11, -10 + flicker, '#ff6f1a'],
        [-9, -12 - flicker, '#ffd647'],
      ];
      for (const [fx, fy, col] of hemFlames) {
        ctx.fillStyle = col;
        ctx.fillRect(fx, fy - bob, 2, 3);
      }
    }
    return;
  }

  // Front aura layer: warm solar glow, flickering crown wisps, floating pixel fire-rings & sparks
  ctx.save();
  ctx.fillStyle = 'rgba(255, 160, 48, 0.16)';
  ctx.beginPath();
  ctx.arc(0, -18 - bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 140, 32, 0.14)';
  ctx.beginPath();
  ctx.arc(view === 'center' ? 0 : 1, -2 - bob, 8, 0, Math.PI * 2);
  ctx.fill();

  // Animated top flame tips
  ctx.fillStyle = flicker >= 0 ? '#ffd647' : '#ff5e14';
  ctx.fillRect(-2, -29 - bob - Math.max(0, flicker), 2, 2);
  ctx.fillStyle = '#ff6f1a';
  ctx.fillRect(2, -28 - bob + Math.min(0, flicker), 2, 2);

  // Two floating pixel fire-rings matching the intro pact artwork
  const bobRingA = Math.sin(time * 2.5) * 1.4;
  const bobRingB = Math.cos(time * 2.1 + 1.1) * 1.4;
  if (view === 'center') {
    drawAurelionFireRing(ctx, -12, -21 + bobRingA - bob, time * 0.45);
    drawAurelionFireRing(ctx, 12, -8 + bobRingB - bob, time * 0.45 + 0.5);
  } else {
    drawAurelionFireRing(ctx, -11, -23 + bobRingA - bob, time * 0.45);
    drawAurelionFireRing(ctx, -12, -7 + bobRingB - bob, time * 0.45 + 0.5);
  }

  // Crisp 1x1 drifting ember sparks
  const sparkY1 = -27 - ((time * 5) % 4);
  const sparkY2 = -15 - ((time * 4 + 2) % 4);
  ctx.fillStyle = '#fff4b8';
  ctx.fillRect(view === 'center' ? 11 : -8, Math.round(sparkY1 - bob), 1, 1);
  ctx.fillStyle = '#ff9c24';
  ctx.fillRect(view === 'center' ? -11 : -14, Math.round(sparkY2 - bob), 1, 1);
  ctx.fillStyle = '#ffd647';
  ctx.fillRect(view === 'center' ? 9 : 7, -2 - bob + flicker, 1, 1);
  ctx.restore();
}

/**
 * Draws an articulated multi-part pixel-art Paper Doll centered horizontally at (0,0)
 * with feet landing near y = +12 and top of head around y = -26.
 */
export function drawPaperDoll(
  ctx: CanvasRenderingContext2D,
  spec: PaperDollSpec,
  opts: DrawPaperDollOptions = {}
) {
  if (spec.creatureForm) {
    const viewFacing = opts.view === 'left' ? -1 : 1;
    const moving = opts.isMoving ?? (opts.walkPhase ?? 0) > 0.001;
    const t = opts.time ?? (opts.walkPhase ?? 0) * 1.4;
    const lunge = opts.swingTimer && opts.swingTimer > 0 ? Math.sin(Math.min(1, opts.swingTimer / (opts.swingDuration ?? 0.25)) * Math.PI) * 5 : 0;
    const sc = opts.scale ?? 1;
    ctx.save();
    ctx.scale(sc, sc);
    ctx.translate(viewFacing * lunge, 2);
    if (spec.creatureForm === 'slime') {
      drawEnemyPaperDoll(
        ctx,
        {
          id: 'hero_slime',
          kind: 'mana_slime',
          name: 'Azure Slime',
          level: 1,
          x: 0,
          y: 0,
          vx: moving ? viewFacing * 40 : 0,
          vy: 0,
          facing: viewFacing,
          hp: 100,
          maxHp: 100,
          speed: 80,
          damage: 15,
          range: 40,
          attackCooldown: 0,
          windupTimer: 0,
          staggerTimer: 0,
          hitFlash: 0,
        },
        { time: t }
      );
    } else {
      const formScale = spec.creatureForm === 'bear' ? 1.15 : spec.creatureForm === 'crow' ? 1.1 : 1.04;
      ctx.scale(formScale, formScale);
      drawAnimalPaperDoll(
        ctx,
        {
          id: `hero_${spec.creatureForm}`,
          kind: spec.creatureForm,
          name: spec.creatureForm,
          x: 0,
          y: 0,
          vx: moving ? viewFacing * 50 : 0,
          vy: 0,
          facing: viewFacing,
          hp: 100,
          maxHp: 100,
          hitFlash: 0,
          homeTx: 0,
          homeTy: 0,
          sex: spec.gender === 'female' ? 'female' : 'male',
          ageStage: 'adult',
          walkPhase: opts.walkPhase ?? 0,
          behaviorState: opts.timedAction?.kind === 'sleep' ? 'sleep' : opts.timedAction?.kind === 'eat' ? 'graze' : 'roam',
          wanderTimer: 0,
          flying: spec.creatureForm === 'crow',
        },
        { time: t }
      );
    }
    ctx.restore();
    return;
  }

  const view: PaperDollView = opts.view ?? 'right';
  const walkPhase = opts.walkPhase ?? 0;
  const moving = opts.isMoving ?? walkPhase > 0.001;
  const stage = opts.childStage;
  const timed = opts.timedAction ?? null;
  const isSleeping = timed?.kind === 'sleep';
  const stride = moving && !isSleeping ? Math.sin(walkPhase * 11) : 0;
  const liftA = moving && !isSleeping ? Math.max(0, Math.cos(walkPhase * 11)) * (stage === 'toddler' ? 2.5 : 2.1) : 0;
  const liftB = moving && !isSleeping ? Math.max(0, -Math.cos(walkPhase * 11)) * (stage === 'toddler' ? 2.5 : 2.1) : 0;
  const bodyBob = isSleeping
    ? Math.sin((opts.time ?? 0) * 2.5) * 0.45
    : moving
      ? Math.abs(Math.cos(walkPhase * 11)) * (stage === 'toddler' ? 1.45 : 1.1)
      : 0;
  const scale = opts.scale ?? 1;
  const raceScaleX = opts.ignoreRaceScale ? 1 : (spec.spriteScaleX ?? spec.spriteScale ?? 1);
  const raceScaleY = opts.ignoreRaceScale ? 1 : (spec.spriteScaleY ?? spec.spriteScale ?? 1);
  const anchorY = opts.mounted ? 3 : 12;
  const bob = Math.round(bodyBob);
  const effectTime = opts.time ?? 0;

  let drawSpec = spec;
  if (stage === 'toddler') {
    drawSpec = {
      ...spec,
      beard: undefined,
      beardHi: undefined,
      headgear: 'none',
      pauldrons: undefined,
      beltMain: undefined,
      beltBuckle: undefined,
      stocky: true,
      bootMain: shadeColor(spec.chestMain, -10),
      bootHi: shadeColor(spec.chestHi, 10),
    };
  } else if (stage === 'child') {
    drawSpec = {
      ...spec,
      beard: undefined,
      beardHi: undefined,
      headgear: 'none',
      pauldrons: undefined,
    };
  } else if (stage === 'teen') {
    drawSpec = {
      ...spec,
      beard: undefined,
      beardHi: undefined,
    };
  }

  ctx.save();
  ctx.scale(scale, scale);
  if (raceScaleX !== 1 || raceScaleY !== 1) {
    ctx.translate(0, anchorY);
    ctx.scale(raceScaleX, raceScaleY);
    ctx.translate(0, -anchorY);
  }
  if (isSleeping) {
    ctx.translate(0, 4);
  }

  // Check if user customized base Paper-Doll 32x40 grids
  let customGrid: PixelGrid16 | null = null;
  let flipCustom = false;
  if (opts.baseViewGrids) {
    if (view === 'center' && isValidDollViewGrid(opts.baseViewGrids.center)) {
      customGrid = opts.baseViewGrids.center;
    } else if (view === 'left') {
      if (isValidDollViewGrid(opts.baseViewGrids.left)) {
        customGrid = opts.baseViewGrids.left;
      } else if (isValidDollViewGrid(opts.baseViewGrids.right)) {
        customGrid = opts.baseViewGrids.right;
        flipCustom = true;
      }
    } else if (view === 'right') {
      if (isValidDollViewGrid(opts.baseViewGrids.right)) {
        customGrid = opts.baseViewGrids.right;
      } else if (isValidDollViewGrid(opts.baseViewGrids.left)) {
        customGrid = opts.baseViewGrids.left;
        flipCustom = true;
      }
    }
  }

  if (customGrid) {
    drawCustomBaseCharacter(ctx, customGrid, flipCustom, view, moving, opts.mounted, bob, stride, liftA, liftB);
    drawCustomEquippedArmorOverlays(ctx, spec, opts, view, moving, bob, stride, liftA, liftB);
    drawCustomDollWeaponsAndShield(ctx, opts, view, bob, stride);
    ctx.restore();
    return;
  }

  const helmGrid = !opts.hideArmorOverlays ? (opts.armorSprites?.helm ?? opts.armorDefs?.helm?.sprite) : null;
  const chestGrid = !opts.hideArmorOverlays ? (opts.armorSprites?.chest ?? opts.armorDefs?.chest?.sprite) : null;
  const legsGrid = !opts.hideArmorOverlays ? (opts.armorSprites?.legs ?? opts.armorDefs?.legs?.sprite) : null;
  const bootsGrid = !opts.hideArmorOverlays ? (opts.armorSprites?.boots ?? opts.armorDefs?.boots?.sprite) : null;
  const beltGrid = !opts.hideArmorOverlays ? (opts.armorSprites?.belt ?? opts.armorDefs?.belt?.sprite) : null;

  const hasCustomHelm = Boolean(getSpriteContentBounds(helmGrid));
  const hasCustomChest = Boolean(getSpriteContentBounds(chestGrid));
  const hasCustomLegs = Boolean(getSpriteContentBounds(legsGrid));
  const hasCustomBoots = Boolean(getSpriteContentBounds(bootsGrid));
  const hasCustomBelt = Boolean(getSpriteContentBounds(beltGrid));

  // Procedural Center (Front-Facing Symmetrical) Paper Doll
  if (view === 'center') {
    const headCanvas = getFrontHeadCanvas(hasCustomHelm ? { ...drawSpec, headgear: 'none' } : drawSpec, false);
    const torsoCanvas = getTorsoCanvas(
      hasCustomChest ? { ...drawSpec, pauldrons: undefined, bodyStyle: 'tunic' } : drawSpec
    );
    const armCanvas = getArmCanvas(drawSpec, true);
    const legCanvas = getFrontLegCanvas(drawSpec);

    if (drawSpec.cloakColor) {
      ctx.fillStyle = '#141013';
      ctx.fillRect(-9, -11 - bob, 18, 19);
      ctx.fillStyle = drawSpec.cloakColor;
      ctx.fillRect(-8, -10 - bob, 16, 17);
      if (drawSpec.cloakHi) {
        ctx.fillStyle = drawSpec.cloakHi;
        ctx.fillRect(-7, -9 - bob, 3, 14);
        ctx.fillRect(4, -9 - bob, 3, 14);
      }
    }
    if (drawSpec.emberAura) {
      drawAurelionEmberEffects(ctx, 'center', bob, effectTime, 'back');
    }
    if (drawSpec.quiver) {
      ctx.fillStyle = '#472c18';
      ctx.fillRect(4, -17 - bob, 4, 8);
      ctx.fillStyle = '#e8e6e1';
      ctx.fillRect(5, -20 - bob, 2, 3);
    }
    drawBackHair(ctx, drawSpec, 'center', bob, stride);

    // Symmetrical Legs & Boots
    if (opts.mounted) {
      ctx.drawImage(legCanvas, -6, -2);
      ctx.drawImage(legCanvas, 0, -2);
      if (hasCustomLegs) {
        drawCustomLegPartSprite(ctx, legsGrid, -5, -2, 5, 8, 'left');
        drawCustomLegPartSprite(ctx, legsGrid, 0, -2, 5, 8, 'right');
      }
      if (hasCustomBoots) {
        drawCustomLegPartSprite(ctx, bootsGrid, -6, 4, 6, 7, 'left');
        drawCustomLegPartSprite(ctx, bootsGrid, 0, 4, 6, 7, 'right');
      }
    } else {
      ctx.drawImage(legCanvas, -6, -1 - Math.round(liftA));
      ctx.drawImage(legCanvas, 0, -1 - Math.round(liftB));
      if (hasCustomLegs) {
        drawCustomLegPartSprite(ctx, legsGrid, -5, -1 - Math.round(liftA), 5, 8, 'left');
        drawCustomLegPartSprite(ctx, legsGrid, 0, -1 - Math.round(liftB), 5, 8, 'right');
      }
      if (hasCustomBoots) {
        drawCustomLegPartSprite(ctx, bootsGrid, -6, 5 - Math.round(liftA), 6, 7, 'left');
        drawCustomLegPartSprite(ctx, bootsGrid, 0, 5 - Math.round(liftB), 6, 7, 'right');
      }
    }

    const shoulderOff = drawSpec.gender === 'female' && !drawSpec.stocky ? 1 : 0;

    // Left Arm (Character's Right Arm -> Screen Left) & Main Weapon / Timed Consumable
    const isConsumableAnim = timed && (timed.kind === 'eat' || timed.kind === 'drink' || timed.kind === 'remedy');
    const isStudyAnim = timed?.kind === 'study';
    const swingAngle = isConsumableAnim
      ? 2.15 + Math.sin(timed!.progress * Math.PI * 6) * 0.25
      : isStudyAnim
        ? 1.15
        : opts.swingTimer && opts.swingTimer > 0
          ? -0.8 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.7
          : stride * 0.22;
    ctx.save();
    ctx.translate(-8 + shoulderOff, -11 - bob);
    ctx.rotate(swingAngle);
    ctx.scale(-1, 1);
    ctx.drawImage(armCanvas, -4, -1);
    ctx.restore();

    // Right Arm (Character's Left Arm -> Screen Right) & Offhand/Shield
    const hasOffhandWeapon = isValidSpriteGrid(opts.offhandWeaponSprite);
    const offhandAngle = isStudyAnim
      ? -1.1
      : hasOffhandWeapon && opts.swingTimer && opts.swingTimer > 0
        ? 0.7 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.4
        : -stride * 0.22;
    ctx.save();
    ctx.translate(7 - shoulderOff, -11 - bob);
    ctx.rotate(offhandAngle);
    ctx.drawImage(armCanvas, -4, -1);
    ctx.restore();

    // Torso, Custom Chest & Custom Belt
    ctx.drawImage(torsoCanvas, -9, -13 - bob);
    if (stage === 'toddler') {
      // Soft toddler bib accent
      ctx.fillStyle = '#f2ece0';
      ctx.fillRect(-4, -11 - bob, 8, 5);
      ctx.fillStyle = '#e5b27a';
      ctx.fillRect(-3, -10 - bob, 6, 1);
    } else if (stage === 'teen') {
      // Youth apprentice scarf
      ctx.fillStyle = drawSpec.chestTrim;
      ctx.fillRect(-5, -13 - bob, 10, 2);
      ctx.fillRect(1, -11 - bob, 3, 4);
    }
    if (hasCustomChest) {
      drawCustomChestSprite(ctx, chestGrid, bob);
    }
    if (hasCustomBelt && stage !== 'toddler') {
      drawCustomBeltSprite(ctx, beltGrid, bob);
    }

    // Front-Facing Head & Custom Helm
    ctx.drawImage(headCanvas, -10, -27 - bob);
    if (hasCustomHelm && stage !== 'toddler' && stage !== 'child') {
      drawCustomHelmSprite(ctx, helmGrid, bob);
    }
    if (stage === 'toddler' || timed?.kind === 'intimacy') {
      ctx.fillStyle = 'rgba(244, 128, 144, 0.55)';
      ctx.fillRect(-5, -17 - bob, 2, 1);
      ctx.fillRect(3, -17 - bob, 2, 1);
    }
    if (isSleeping) {
      ctx.fillStyle = '#141013';
      ctx.fillRect(-5, -18 - bob, 3, 1);
      ctx.fillRect(2, -18 - bob, 3, 1);
    }

    // Timed consumable or book item drawn in front
    if (isConsumableAnim) {
      const chewLift = Math.round(Math.sin(timed!.progress * Math.PI * 6) * 2);
      if (isValidSpriteGrid(timed!.itemSprite)) {
        const itemCanvas = getSpriteCanvas(timed!.itemSprite);
        ctx.drawImage(itemCanvas, -6, -18 - bob + chewLift, 11, 11);
      } else {
        ctx.fillStyle = timed!.kind === 'drink' ? '#6cb2db' : timed!.kind === 'remedy' ? '#70c47a' : '#d69754';
        ctx.fillRect(-3, -15 - bob + chewLift, 5, 5);
      }
    } else if (isStudyAnim) {
      ctx.fillStyle = '#472c18';
      ctx.fillRect(-6, -11 - bob, 12, 8);
      ctx.fillStyle = '#f5ebd6';
      ctx.fillRect(-5, -10 - bob, 4, 6);
      ctx.fillRect(1, -10 - bob, 4, 6);
      ctx.fillStyle = '#cfa16b';
      ctx.fillRect(-1, -10 - bob, 2, 6);
    } else if (drawSpec.heldTool && drawSpec.heldTool !== 'none') {
      if (!opts.hideHeldTool) {
        drawHeldToolInHand(ctx, drawSpec.heldTool, -9, -2 - bob, opts.swingTimer ?? 0);
      }
    } else if (!isSleeping && timed?.kind !== 'intimacy') {
      drawCustomDollWeaponsAndShield(ctx, opts, 'center', bob, stride);
    }

    if (drawSpec.emberAura) {
      drawAurelionEmberEffects(ctx, 'center', bob, effectTime, 'front');
    }

    ctx.restore();
    return;
  }

  // Procedural Left (mirrored 3/4) or Right (standard 3/4)
  if (view === 'left') {
    ctx.scale(-1, 1);
  }

  const headCanvas = getHeadCanvas(hasCustomHelm ? { ...drawSpec, headgear: 'none' } : drawSpec);
  const torsoCanvas = getTorsoCanvas(
    hasCustomChest ? { ...drawSpec, pauldrons: undefined, bodyStyle: 'tunic' } : drawSpec
  );
  const backArmCanvas = getArmCanvas(drawSpec, false);
  const frontArmCanvas = getArmCanvas(drawSpec, true);
  const legCanvas = getLegCanvas(drawSpec);

  // 1. Back Cloak or Quiver (behind body)
  if (drawSpec.cloakColor) {
    ctx.fillStyle = '#141013';
    ctx.fillRect(-10, -12 - bob, 11, 20);
    ctx.fillStyle = drawSpec.cloakColor;
    ctx.fillRect(-9, -11 - bob, 9, 18);
    if (drawSpec.cloakHi) {
      ctx.fillStyle = drawSpec.cloakHi;
      ctx.fillRect(-8, -10 - bob, 3, 15);
    }
  }
  if (drawSpec.emberAura) {
    drawAurelionEmberEffects(ctx, view, bob, effectTime, 'back');
  }
  if (drawSpec.quiver) {
    ctx.fillStyle = '#472c18';
    ctx.fillRect(-10, -15 - bob, 4, 11);
    ctx.fillStyle = '#e8e6e1';
    ctx.fillRect(-10, -18 - bob, 2, 3);
    ctx.fillStyle = '#e05545';
    ctx.fillRect(-8, -17 - bob, 2, 2);
  }
  drawBackHair(ctx, drawSpec, 'side', bob, stride);

  // 2. Back Arm (upper arm + forearm + hand) & Optional Dual-Wield Offhand Weapon
  const hasOffhandWeapon = isValidSpriteGrid(opts.offhandWeaponSprite);
  const isConsumableAnim = timed && (timed.kind === 'eat' || timed.kind === 'drink' || timed.kind === 'remedy');
  const isStudyAnim = timed?.kind === 'study';
  ctx.save();
  ctx.translate(4, -11 - bob);
  const offhandAngle = isStudyAnim
    ? -0.95
    : hasOffhandWeapon && opts.swingTimer && opts.swingTimer > 0
      ? 0.75 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.65
      : -stride * 0.35;
  ctx.rotate(offhandAngle);
  if (!isConsumableAnim && !isStudyAnim && !isSleeping && timed?.kind !== 'intimacy' && hasOffhandWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
    const owCanvas = getSpriteCanvas(opts.offhandWeaponSprite!);
    ctx.save();
    ctx.translate(3, 9);
    ctx.rotate(-0.25);
    ctx.drawImage(owCanvas, -5, -8, 13, 13);
    ctx.restore();
  }
  ctx.drawImage(backArmCanvas, -4, -1);
  ctx.restore();

  // 3. Legs & Boots (Left/Back leg + Right/Front leg)
  if (opts.mounted) {
    ctx.drawImage(legCanvas, -2, -2);
    if (hasCustomLegs) {
      drawCustomLegPartSprite(ctx, legsGrid, -1, -2, 5, 8, 'right');
    }
    if (hasCustomBoots) {
      drawCustomLegPartSprite(ctx, bootsGrid, -1, 4, 6, 7, 'right');
    }
  } else {
    ctx.save();
    ctx.translate(2, -1);
    ctx.translate(Math.round(-stride * 2.4), -Math.round(liftB));
    ctx.drawImage(legCanvas, -3, 0);
    if (hasCustomLegs) {
      drawCustomLegPartSprite(ctx, legsGrid, -2, 0, 5, 8, 'right');
    }
    if (hasCustomBoots) {
      drawCustomLegPartSprite(ctx, bootsGrid, -2, 6, 6, 7, 'right');
    }
    ctx.restore();

    ctx.save();
    ctx.translate(-3, -1);
    ctx.translate(Math.round(stride * 2.4), -Math.round(liftA));
    ctx.drawImage(legCanvas, -3, 0);
    if (hasCustomLegs) {
      drawCustomLegPartSprite(ctx, legsGrid, -2, 0, 5, 8, 'left');
    }
    if (hasCustomBoots) {
      drawCustomLegPartSprite(ctx, bootsGrid, -2, 6, 6, 7, 'left');
    }
    ctx.restore();
  }

  // 4. Torso / Chestpiece / Belt
  ctx.drawImage(torsoCanvas, -9, -13 - bob);
  if (stage === 'toddler') {
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(-1, -11 - bob, 6, 5);
  } else if (stage === 'teen') {
    ctx.fillStyle = drawSpec.chestTrim;
    ctx.fillRect(-3, -13 - bob, 8, 2);
  }
  if (hasCustomChest) {
    drawCustomChestSprite(ctx, chestGrid, bob);
  }
  if (hasCustomBelt && stage !== 'toddler') {
    drawCustomBeltSprite(ctx, beltGrid, bob);
  }

  // 5. Head / Face / Eyes / Hair / Custom Helm
  ctx.drawImage(headCanvas, -10, -27 - bob);
  if (hasCustomHelm && stage !== 'toddler' && stage !== 'child') {
    drawCustomHelmSprite(ctx, helmGrid, bob);
  }
  if (stage === 'toddler' || timed?.kind === 'intimacy') {
    ctx.fillStyle = 'rgba(244, 128, 144, 0.55)';
    ctx.fillRect(3, -17 - bob, 2, 1);
  }
  if (isSleeping) {
    ctx.fillStyle = '#141013';
    ctx.fillRect(1, -18 - bob, 3, 1);
    ctx.fillRect(6, -18 - bob, 2, 1);
  }

  // 6. Front Arm (shoulder + upper arm + sculpted forearm/bracer + hand) & Held Gear / Consumable
  ctx.save();
  ctx.translate(-5, -11 - bob);
  const swingAngle = isConsumableAnim
    ? -1.42 + Math.sin(timed!.progress * Math.PI * 6) * 0.25
    : isStudyAnim
      ? -0.92
      : opts.swingTimer && opts.swingTimer > 0
        ? -0.9 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.9
        : stride * 0.42;
  ctx.rotate(swingAngle);
  ctx.drawImage(frontArmCanvas, -4, -1);

  if (isConsumableAnim) {
    ctx.save();
    ctx.translate(2, 10);
    ctx.rotate(-swingAngle);
    if (isValidSpriteGrid(timed!.itemSprite)) {
      const itemCanvas = getSpriteCanvas(timed!.itemSprite);
      ctx.drawImage(itemCanvas, -5, -9, 11, 11);
    } else {
      ctx.fillStyle = timed!.kind === 'drink' ? '#6cb2db' : timed!.kind === 'remedy' ? '#70c47a' : '#d69754';
      ctx.fillRect(-2, -6, 5, 5);
    }
    ctx.restore();
  } else if (isStudyAnim) {
    ctx.save();
    ctx.translate(3, 9);
    ctx.rotate(-swingAngle);
    ctx.fillStyle = '#472c18';
    ctx.fillRect(-2, -5, 9, 7);
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(-1, -4, 7, 5);
    ctx.restore();
  } else if (drawSpec.heldTool && drawSpec.heldTool !== 'none') {
    if (!opts.hideHeldTool) {
      drawHeldToolInHand(ctx, drawSpec.heldTool, 2, 10, opts.swingTimer ?? 0);
    }
  } else if (!isSleeping && timed?.kind !== 'intimacy' && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
    if (isValidSpriteGrid(opts.weaponSprite)) {
      const wCanvas = getSpriteCanvas(opts.weaponSprite);
      ctx.save();
      ctx.translate(3, 9);
      ctx.rotate(opts.weaponKind === 'bow' || opts.weaponKind === 'crossbow' ? -0.1 : -0.35);
      ctx.drawImage(wCanvas, -6, -9, 14, 14);
      ctx.restore();
    }
  }
  ctx.restore();

  // Resting Shield visible at side when not actively blocking (or raised forward during Block preview)
  if (!isConsumableAnim && !isStudyAnim && !isSleeping && timed?.kind !== 'intimacy' && (!opts.blocking || opts.showWeaponsInSwing) && isValidSpriteGrid(opts.shieldSprite)) {
    const sCanvas = getSpriteCanvas(opts.shieldSprite);
    if (opts.blocking) {
      ctx.drawImage(sCanvas, 0, -14 - bob, 13, 13);
    } else {
      ctx.drawImage(sCanvas, 3, -9 - bob, 11, 11);
    }
  }

  if (drawSpec.emberAura) {
    drawAurelionEmberEffects(ctx, view, bob, effectTime, 'front');
  }

  ctx.restore();
}

/**
 * Renders the unarmored (or specified) PaperDollSpec in a given view onto an exact 32x40 pixel grid.
 */
export function renderPaperDollBaseToGrid(spec: PaperDollSpec, view: PaperDollView): PixelGrid16 {
  const out: PixelGrid16 = new Array(PAPER_DOLL_LEN).fill('');
  const canvas = document.createElement('canvas');
  canvas.width = PAPER_DOLL_W;
  canvas.height = PAPER_DOLL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PAPER_DOLL_W, PAPER_DOLL_H);
  ctx.save();
  ctx.translate(16, 27);
  drawPaperDoll(ctx, spec, { view, ignoreRaceScale: true });
  ctx.restore();
  const data = ctx.getImageData(0, 0, PAPER_DOLL_W, PAPER_DOLL_H).data;
  for (let i = 0; i < PAPER_DOLL_LEN; i++) {
    const a = data[i * 4 + 3];
    if (a < 128) continue;
    const r = data[i * 4].toString(16).padStart(2, '0');
    const g = data[i * 4 + 1].toString(16).padStart(2, '0');
    const b = data[i * 4 + 2].toString(16).padStart(2, '0');
    out[i] = `#${r}${g}${b}`;
  }
  return out;
}

// =============================================================================
// ARTICULATED MOB & WILDLIFE PAPERDOLLS
// =============================================================================

const ENEMY_DOLL_SPECS: Partial<Record<EnemyKind, PaperDollSpec>> = {
  corpse: {
    skin: '#727a66',
    skinShadow: '#494f42',
    skinHi: '#939c86',
    eye: '#e0c068',
    hair: '#3a342e',
    hairHi: '#574e45',
    headgear: 'none',
    headgearMain: '#3a342e',
    headgearHi: '#574e45',
    bodyStyle: 'tunic',
    chestMain: '#4f3829',
    chestHi: '#6b4d38',
    chestShadow: '#2e1f16',
    chestTrim: '#7c7567',
    sleeveMain: '#423025',
    sleeveHi: '#5c4435',
    forearmColor: '#727a66',
    forearmHi: '#939c86',
    gloveColor: '#565e4c',
    pantsMain: '#2b2824',
    pantsHi: '#423d37',
    bootMain: '#1f1814',
    bootHi: '#382c24',
    bootSole: '#100c0f',
    heldTool: 'none',
  },
  bone_archer: {
    skin: '#d9d2c3',
    skinShadow: '#9e9788',
    skinHi: '#f2ece0',
    eye: '#e05545',
    hair: '#453e4f',
    hairHi: '#6e647a',
    headgear: 'ranger_hood',
    headgearMain: '#2e2936',
    headgearHi: '#4c4459',
    headgearTrim: '#9e9788',
    bodyStyle: 'leather',
    chestMain: '#3d332d',
    chestHi: '#5e4f46',
    chestShadow: '#241e1a',
    chestTrim: '#d9d2c3',
    sleeveMain: '#2e2936',
    sleeveHi: '#4c4459',
    forearmColor: '#d9d2c3',
    forearmHi: '#f2ece0',
    gloveColor: '#cfc7b6',
    pantsMain: '#332c28',
    pantsHi: '#524741',
    bootMain: '#241c18',
    bootHi: '#40322b',
    bootSole: '#141013',
    quiver: true,
    heldTool: 'bow',
  },
  fog_stalker: {
    skin: '#8ca3a8',
    skinShadow: '#54666b',
    skinHi: '#b7d0d6',
    eye: '#72f2eb',
    hair: '#1e2c33',
    hairHi: '#344c57',
    headgear: 'traveler_hood',
    headgearMain: '#1f333a',
    headgearHi: '#34545e',
    headgearTrim: '#72f2eb',
    bodyStyle: 'leather',
    chestMain: '#253840',
    chestHi: '#3c5966',
    chestShadow: '#162226',
    chestTrim: '#72f2eb',
    sleeveMain: '#1d2d33',
    sleeveHi: '#324d57',
    forearmColor: '#253840',
    forearmHi: '#4b6e7d',
    gloveColor: '#8ca3a8',
    pantsMain: '#1b262b',
    pantsHi: '#2f414a',
    bootMain: '#141b1f',
    bootHi: '#28363d',
    bootSole: '#0d1012',
    cloakColor: '#1a2c33',
    cloakHi: '#31525e',
    heldTool: 'none',
  },
  crypt_knight: {
    skin: '#3a3842',
    skinShadow: '#201e26',
    skinHi: '#5b5869',
    eye: '#c77dff',
    hair: '#2a2833',
    hairHi: '#454252',
    headgear: 'barbute_helm',
    headgearMain: '#4d5263',
    headgearHi: '#858ca6',
    headgearTrim: '#9b5de5',
    bodyStyle: 'plate',
    chestMain: '#3e4252',
    chestHi: '#6b728c',
    chestShadow: '#242733',
    chestTrim: '#9b5de5',
    sleeveMain: '#373b4a',
    sleeveHi: '#606780',
    forearmColor: '#4d5263',
    forearmHi: '#858ca6',
    gloveColor: '#292c38',
    pantsMain: '#303442',
    pantsHi: '#52586e',
    bootMain: '#20222b',
    bootHi: '#45495c',
    bootSole: '#121317',
    cloakColor: '#2d1c3d',
    cloakHi: '#52316e',
    pauldrons: { main: '#4d5263', hi: '#858ca6' },
    heldTool: 'none',
  },
  necromancer: {
    skin: '#b8b2bd',
    skinShadow: '#736d78',
    skinHi: '#dcd6e3',
    eye: '#e08aff',
    hair: '#24172b',
    hairHi: '#452c52',
    horns: true,
    headgear: 'acolyte_hood',
    headgearMain: '#2d163b',
    headgearHi: '#5b2d75',
    headgearTrim: '#e08aff',
    bodyStyle: 'robe',
    chestMain: '#3b1c4f',
    chestHi: '#6b368c',
    chestShadow: '#210e2e',
    chestTrim: '#f7d66d',
    sleeveMain: '#2d163b',
    sleeveHi: '#5b2d75',
    forearmColor: '#4e2666',
    forearmHi: '#8847ad',
    gloveColor: '#b8b2bd',
    pantsMain: '#1f0e29',
    pantsHi: '#3d1d52',
    bootMain: '#170c1f',
    bootHi: '#321b42',
    bootSole: '#0c0810',
    cloakColor: '#261133',
    cloakHi: '#53256e',
    pauldrons: { main: '#4a2361', hi: '#8a46b0' },
    heldTool: 'staff',
  },
  plague_rider: {
    skin: '#54614e',
    skinShadow: '#323b2e',
    skinHi: '#7b8c73',
    eye: '#80ed99',
    hair: '#1f241e',
    hairHi: '#394237',
    headgear: 'barbute_helm',
    headgearMain: '#2d3b32',
    headgearHi: '#526b5b',
    headgearTrim: '#80ed99',
    bodyStyle: 'plate',
    chestMain: '#2d3b32',
    chestHi: '#4e6657',
    chestShadow: '#19211c',
    chestTrim: '#80ed99',
    sleeveMain: '#243028',
    sleeveHi: '#455c4d',
    forearmColor: '#2d3b32',
    forearmHi: '#526b5b',
    gloveColor: '#1a211c',
    pantsMain: '#1f2922',
    pantsHi: '#384a3e',
    bootMain: '#151c17',
    bootHi: '#2f3d33',
    bootSole: '#0c100d',
    cloakColor: '#1f3327',
    cloakHi: '#3b6149',
    pauldrons: { main: '#2d3b32', hi: '#526b5b' },
    heldTool: 'none',
  },
  bandit_raider: {
    skin: '#d9a782',
    skinHi: '#ecc29f',
    skinShadow: '#a67656',
    eye: '#1c1512',
    hair: '#3d281c',
    hairHi: '#5e3f2d',
    headgear: 'ranger_hood',
    headgearMain: '#4d2320',
    headgearHi: '#783832',
    headgearTrim: '#2a1c17',
    bodyStyle: 'leather',
    chestMain: '#473628',
    chestHi: '#6b523d',
    chestShadow: '#2b2017',
    chestTrim: '#a88346',
    sleeveMain: '#382a20',
    sleeveHi: '#574333',
    forearmColor: '#694e38',
    forearmHi: '#8a684c',
    gloveColor: '#241a13',
    pantsMain: '#2e2722',
    pantsHi: '#4a3f37',
    bootMain: '#1f1712',
    bootHi: '#3d2f25',
    bootSole: '#0f0b09',
    cloakColor: '#5c2622',
    cloakHi: '#853934',
    pauldrons: { main: '#574232', hi: '#8c6e46' },
    heldTool: 'none',
  },
  bone_golem: {
    skin: '#d8cfbc',
    skinHi: '#f2ebdc',
    skinShadow: '#8c8372',
    eye: '#ff7b29',
    hair: '#5c5548',
    hairHi: '#8a806f',
    headgear: 'barbute_helm',
    headgearMain: '#4a4540',
    headgearHi: '#787066',
    headgearTrim: '#ff7b29',
    bodyStyle: 'plate',
    chestMain: '#cfc5b0',
    chestHi: '#ebe3d0',
    chestShadow: '#6e6658',
    chestTrim: '#ff7b29',
    sleeveMain: '#9e9584',
    sleeveHi: '#cfc5b0',
    forearmColor: '#4f4942',
    forearmHi: '#7d756b',
    gloveColor: '#d8cfbc',
    pantsMain: '#4a453f',
    pantsHi: '#736b62',
    bootMain: '#332f2b',
    bootHi: '#59524b',
    bootSole: '#171513',
    pauldrons: { main: '#ebe3d0', hi: '#ffffff' },
    heldTool: 'none',
  },
};

function drawEnemyWeaponOverlay(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  swingOffset: number,
  bob: number
) {
  if (kind === 'crypt_knight') {
    // Corroded runic greatsword in front hand + heavy tower shield
    ctx.save();
    ctx.translate(-5, -8 - bob);
    ctx.rotate(-0.45 + swingOffset);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1.5, -16, 4, 18);
    ctx.fillStyle = '#858ca6';
    ctx.fillRect(-1, -15, 2.5, 14);
    ctx.fillStyle = '#9b5de5';
    ctx.fillRect(0, -12, 1, 8);
    ctx.fillStyle = '#cfa16b';
    ctx.fillRect(-3, -2, 7, 2);
    ctx.restore();

    // Raised iron kite shield
    ctx.fillStyle = '#141013';
    ctx.fillRect(2, -13 - bob, 9, 13);
    ctx.fillStyle = '#4d5263';
    ctx.fillRect(3, -12 - bob, 7, 11);
    ctx.fillStyle = '#9b5de5';
    ctx.fillRect(5, -10 - bob, 3, 6);
  } else if (kind === 'fog_stalker') {
    ctx.save();
    ctx.translate(-4, -5 - bob);
    ctx.rotate(0.35 + swingOffset);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1, -11, 3, 12);
    ctx.fillStyle = '#b7d0d6';
    ctx.fillRect(0, -10, 1.5, 10);
    ctx.fillStyle = '#72f2eb';
    ctx.fillRect(0, -9, 1, 5);
    ctx.restore();
  } else if (kind === 'plague_rider') {
    // Plague Knight Glaive / Scythe
    ctx.save();
    ctx.translate(-5, -10 - bob);
    ctx.rotate(-0.35 + swingOffset);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1, -20, 3, 28);
    ctx.fillStyle = '#524034';
    ctx.fillRect(0, -18, 1.5, 24);
    ctx.fillStyle = '#80ed99';
    ctx.fillRect(-5, -21, 7, 3);
    ctx.fillStyle = '#dce0eb';
    ctx.fillRect(-6, -19, 3, 4);
    ctx.restore();
  } else if (kind === 'bandit_raider') {
    // Notched iron cleaver blade + studded round buckler
    ctx.save();
    ctx.translate(-5, -7 - bob);
    ctx.rotate(-0.35 + swingOffset);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1.5, -13, 4, 15);
    ctx.fillStyle = '#9aa0ab';
    ctx.fillRect(-1, -12, 3, 10);
    ctx.fillStyle = '#d4dae6';
    ctx.fillRect(1, -12, 1, 9);
    ctx.fillStyle = '#8c6638';
    ctx.fillRect(-2.5, -2, 6, 2);
    ctx.restore();

    ctx.fillStyle = '#141013';
    ctx.fillRect(3, -11 - bob, 8, 8);
    ctx.fillStyle = '#6b472b';
    ctx.fillRect(4, -10 - bob, 6, 6);
    ctx.fillStyle = '#b59457';
    ctx.fillRect(6, -8 - bob, 2, 2);
  } else if (kind === 'bone_golem') {
    // Massive stone-and-bone war maul with glowing ember core
    ctx.save();
    ctx.translate(-6, -10 - bob);
    ctx.rotate(-0.4 + swingOffset);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1.5, -18, 4, 24);
    ctx.fillStyle = '#736a5c';
    ctx.fillRect(-0.5, -17, 2, 22);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-6, -21, 13, 9);
    ctx.fillStyle = '#d9d0bd';
    ctx.fillRect(-5, -20, 11, 7);
    ctx.fillStyle = '#ff7b29';
    ctx.fillRect(-2, -18, 5, 3);
    ctx.fillStyle = '#ffe18c';
    ctx.fillRect(-1, -17, 3, 1);
    ctx.restore();
  } else if (kind === 'bone_archer') {
    // Curved pale bone shortbow
    ctx.save();
    ctx.translate(4, -8 - bob);
    ctx.fillStyle = '#141013';
    ctx.fillRect(0, -8, 3, 16);
    ctx.fillStyle = '#e6decb';
    ctx.fillRect(1, -7, 2, 14);
    ctx.fillStyle = '#8c8372';
    ctx.fillRect(-1, -6, 1, 12);
    ctx.restore();
  } else if (kind === 'necromancer') {
    // Runic skull-topped coven staff
    ctx.save();
    ctx.translate(-6, -8 - bob);
    ctx.rotate(-0.12 + swingOffset * 0.5);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1, -17, 3, 25);
    ctx.fillStyle = '#3b2447';
    ctx.fillRect(0, -16, 1.5, 23);
    ctx.fillStyle = '#9b5de5';
    ctx.fillRect(-2, -20, 5, 4);
    ctx.fillStyle = '#e0b3ff';
    ctx.fillRect(-1, -19, 3, 2);
    ctx.restore();
  }
}

function drawQuadrupedRig(
  ctx: CanvasRenderingContext2D,
  opts: {
    key: string;
    bodyMain: string;
    bodyHi: string;
    bodyShadow: string;
    belly?: string;
    headMain: string;
    headHi: string;
    eye: string;
    earColor?: string;
    hornColor?: string;
    horns?: 'antlers' | 'curved' | 'tusks' | 'ears_long' | 'ears_pointed' | 'ears_round' | 'snout_croc' | 'hound';
    bodyW: number;
    bodyH: number;
    legH: number;
    legW: number;
    legColor: string;
    hoofColor: string;
    tailStyle: 'short' | 'bushy' | 'long' | 'curly' | 'croc' | 'cotton' | 'barbed';
    tailColor: string;
    spots?: string;
    stripe?: string;
    walkPhase: number;
    moving: boolean;
    sleeping?: boolean;
    headDip?: number;
    scale?: number;
  }
) {
  const s = opts.scale ?? 1;
  const stride = opts.moving && !opts.sleeping ? Math.sin(opts.walkPhase * 11) : 0;
  const liftA = opts.moving && !opts.sleeping ? Math.max(0, Math.cos(opts.walkPhase * 11)) * 2.2 : 0;
  const liftB = opts.moving && !opts.sleeping ? Math.max(0, -Math.cos(opts.walkPhase * 11)) * 2.2 : 0;
  const bob = opts.moving && !opts.sleeping ? Math.abs(Math.cos(opts.walkPhase * 11)) * 1.2 : opts.sleeping ? 3 : 0;

  const bodyCanvas = makePartCanvas(`qbody_${opts.key}`, opts.bodyW + 4, opts.bodyH + 4, (px) => {
    const ink = '#141013';
    const w = opts.bodyW;
    const h = opts.bodyH;
    for (let y = 1; y <= h + 1; y++) {
      for (let x = 1; x <= w + 1; x++) {
        const edge = y === 1 || y === h + 1 || x === 1 || x === w + 1;
        if ((x === 1 || x === w + 1) && (y === 1 || y === h + 1)) continue;
        if (edge) px(x, y, ink);
        else if (y >= h - 1 && opts.belly) px(x, y, opts.belly);
        else if (y <= 3) px(x, y, opts.bodyHi);
        else if (x <= 3) px(x, y, opts.bodyShadow);
        else px(x, y, opts.bodyMain);
      }
    }
    if (opts.spots) {
      px(Math.floor(w * 0.35), 3, opts.spots);
      px(Math.floor(w * 0.35) + 1, 3, opts.spots);
      px(Math.floor(w * 0.65), 4, opts.spots);
      px(Math.floor(w * 0.65), 5, opts.spots);
    }
    if (opts.stripe) {
      for (let x = 3; x <= w - 1; x += 2) px(x, 2, opts.stripe);
    }
  });

  const headCanvas = makePartCanvas(`qhead_${opts.key}`, 16, 16, (px) => {
    const ink = '#141013';
    if (opts.horns === 'snout_croc') {
      // Long toothed snout
      for (let y = 8; y <= 12; y++) {
        for (let x = 2; x <= 14; x++) {
          const edge = y === 8 || y === 12 || x === 2 || x === 14;
          px(x, y, edge ? ink : y === 9 ? opts.headHi : opts.headMain);
        }
      }
      px(5, 8, opts.eye);
      px(6, 7, ink);
      px(8, 11, '#f2eee6');
      px(11, 11, '#f2eee6');
      return;
    }

    // Standard quadruped head
    for (let y = 5; y <= 12; y++) {
      const xl = y === 5 ? 5 : 4;
      const xr = y >= 9 ? 13 : 11;
      for (let x = xl; x <= xr; x++) {
        const edge = y === 5 || y === 12 || x === xl || x === xr;
        px(x, y, edge ? ink : y <= 7 ? opts.headHi : opts.headMain);
      }
    }
    // Eye & nose
    px(10, 7, opts.eye);
    px(12, 10, '#141013');

    if (opts.horns === 'antlers') {
      const ac = opts.hornColor || '#d9ccb2';
      px(6, 4, ink);
      px(6, 3, ac);
      px(5, 2, ac);
      px(4, 1, ac);
      px(7, 2, ac);
      px(8, 1, ac);
      px(8, 3, ac);
    } else if (opts.horns === 'curved') {
      const hc = opts.hornColor || '#5c4e43';
      px(6, 4, hc);
      px(5, 3, hc);
      px(4, 3, hc);
      px(3, 4, ink);
    } else if (opts.horns === 'tusks') {
      px(12, 11, '#f2eee6');
      px(13, 10, '#f2eee6');
      px(13, 9, ink);
    } else if (opts.horns === 'ears_long') {
      const ec = opts.earColor || opts.headHi;
      for (let y = 1; y <= 4; y++) {
        px(5, y, ink);
        px(6, y, ec);
        px(8, y, ec);
        px(9, y, ink);
      }
    } else if (opts.horns === 'ears_pointed' || opts.horns === 'hound') {
      const ec = opts.earColor || opts.headMain;
      px(5, 4, ec);
      px(5, 3, ink);
      px(7, 4, ec);
      px(7, 3, ink);
      if (opts.horns === 'hound') {
        px(3, 4, opts.hornColor || '#6b3e82');
      }
    } else if (opts.horns === 'ears_round') {
      px(5, 4, opts.headMain);
      px(6, 4, opts.headHi);
      px(5, 3, ink);
      px(6, 3, ink);
    }
  });

  const legCanvas = makePartCanvas(`qleg_${opts.key}`, opts.legW + 2, opts.legH + 2, (px) => {
    const ink = '#141013';
    for (let y = 0; y <= opts.legH; y++) {
      for (let x = 0; x <= opts.legW + 1; x++) {
        const edge = x === 0 || x === opts.legW + 1 || y === opts.legH;
        px(x, y, edge ? ink : y >= opts.legH - 2 ? opts.hoofColor : opts.legColor);
      }
    }
  });

  ctx.save();
  ctx.scale(s, s);

  const halfW = Math.floor(opts.bodyW / 2);
  const footY = 9;
  const bodyTop = footY - opts.legH - opts.bodyH + bob;

  // Tail
  const tailWag = Math.sin(opts.walkPhase * 9 + 1.1) * 1.4;
  ctx.save();
  ctx.translate(-halfW - 1, bodyTop + 3);
  if (opts.tailStyle === 'cotton') {
    ctx.fillStyle = '#141013';
    ctx.fillRect(-3, -1, 4, 4);
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-2, 0, 2, 2);
  } else if (opts.tailStyle === 'bushy') {
    ctx.rotate(-0.4 + tailWag * 0.12);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-6, -1, 7, 4);
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-5, 0, 5, 2);
  } else if (opts.tailStyle === 'croc') {
    ctx.rotate(tailWag * 0.08);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-9, 0, 10, 4);
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-8, 1, 8, 2);
  } else if (opts.tailStyle === 'curly') {
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-3, -2, 3, 2);
    ctx.fillRect(-4, -3, 2, 2);
  } else if (opts.tailStyle === 'long' || opts.tailStyle === 'barbed') {
    ctx.rotate(0.25 + tailWag * 0.15);
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-7, 0, 7, 2);
  } else {
    ctx.fillStyle = opts.tailColor;
    ctx.fillRect(-3, 0, 3, 2);
  }
  ctx.restore();

  // Legs (hidden/tucked if sleeping)
  if (!opts.sleeping) {
    const legY = bodyTop + opts.bodyH - 1;
    // Back-side legs
    ctx.drawImage(legCanvas, -halfW + 2 - stride * 2.2, legY - liftB);
    ctx.drawImage(legCanvas, halfW - opts.legW - 3 + stride * 2.2, legY - liftA);
  }

  // Torso
  ctx.drawImage(bodyCanvas, -halfW - 2, bodyTop - 1);

  if (!opts.sleeping) {
    const legY = bodyTop + opts.bodyH - 1;
    // Near-side legs
    ctx.drawImage(legCanvas, -halfW + stride * 2.2, legY - liftA);
    ctx.drawImage(legCanvas, halfW - opts.legW - 1 - stride * 2.2, legY - liftB);
  }

  // Head
  const headY = bodyTop - 6 + (opts.headDip ?? 0) + (opts.sleeping ? 3 : 0);
  ctx.save();
  ctx.translate(halfW - 4, headY);
  if (opts.headDip && opts.headDip > 0) ctx.rotate(0.25);
  ctx.drawImage(headCanvas, 0, 0);
  ctx.restore();

  ctx.restore();
}

function drawAvianRig(
  ctx: CanvasRenderingContext2D,
  opts: {
    key: string;
    bodyMain: string;
    bodyHi: string;
    headColor: string;
    beakColor: string;
    combColor?: string;
    wingColor: string;
    legColor: string;
    eye: string;
    time: number;
    walkPhase: number;
    flying: boolean;
    moving: boolean;
    sleeping?: boolean;
    headDip?: number;
    scale?: number;
  }
) {
  const s = opts.scale ?? 1;
  const stride = opts.moving && !opts.flying && !opts.sleeping ? Math.sin(opts.walkPhase * 13) : 0;
  const flap = opts.flying ? Math.sin(opts.time * 20) * 0.75 : 0;
  const bob = opts.moving && !opts.flying ? Math.abs(Math.cos(opts.walkPhase * 13)) * 1.1 : 0;

  const bodyCanvas = makePartCanvas(`abody_${opts.key}`, 14, 12, (px) => {
    const ink = '#141013';
    for (let y = 3; y <= 9; y++) {
      for (let x = 2; x <= 10; x++) {
        const edge = y === 3 || y === 9 || x === 2 || x === 10;
        px(x, y, edge ? ink : y <= 5 ? opts.bodyHi : opts.bodyMain);
      }
    }
    // Tail feathers
    px(1, 3, ink);
    px(1, 4, opts.wingColor);
    px(2, 4, opts.wingColor);
  });

  const headCanvas = makePartCanvas(`ahead_${opts.key}`, 10, 10, (px) => {
    const ink = '#141013';
    for (let y = 2; y <= 6; y++) {
      for (let x = 2; x <= 6; x++) {
        const edge = y === 2 || y === 6 || x === 2 || x === 6;
        px(x, y, edge ? ink : opts.headColor);
      }
    }
    px(5, 4, opts.eye);
    // Beak
    px(7, 4, opts.beakColor);
    px(8, 5, opts.beakColor);
    if (opts.combColor) {
      px(3, 1, opts.combColor);
      px(4, 1, opts.combColor);
      px(4, 7, opts.combColor);
    }
  });

  ctx.save();
  ctx.scale(s, s);
  if (!opts.flying && !opts.sleeping) {
    ctx.fillStyle = opts.legColor;
    ctx.fillRect(-2 + stride * 1.5, 4, 1.5, 5);
    ctx.fillRect(1 - stride * 1.5, 4, 1.5, 5);
  }
  ctx.drawImage(bodyCanvas, -7, -5 - bob);
  // Articulated Wing
  ctx.save();
  ctx.translate(-1, -1 - bob);
  ctx.rotate(flap);
  ctx.fillStyle = '#141013';
  ctx.fillRect(-5, -2, 7, 5);
  ctx.fillStyle = opts.wingColor;
  ctx.fillRect(-4, -1, 5, 3);
  ctx.restore();

  // Head
  ctx.save();
  ctx.translate(1, -9 - bob + (opts.headDip ?? 0));
  if (opts.headDip && opts.headDip > 0) ctx.rotate(0.35);
  ctx.drawImage(headCanvas, 0, 0);
  ctx.restore();
  ctx.restore();
}

export function drawEnemyPaperDoll(
  ctx: CanvasRenderingContext2D,
  en: Enemy,
  opts: { time: number; walkPhase?: number }
) {
  const moving = Math.hypot(en.vx, en.vy) > 3;
  const walkPhase = opts.walkPhase ?? opts.time * (moving ? 0.95 : 0);
  const swingT = en.windupTimer > 0 ? 0.25 : en.attackCooldown > 0.85 ? Math.min(0.28, en.attackCooldown - 0.85) : 0;
  const swingAngle = en.windupTimer > 0 ? -0.45 : swingT > 0 ? 0.6 : 0;
  const staggerShake = en.staggerTimer > 0 ? Math.sin(opts.time * 42) * 1.6 : 0;

  ctx.save();
  if (staggerShake !== 0) ctx.translate(staggerShake, 0);

  if (en.kind === 'blight_hound') {
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    drawQuadrupedRig(ctx, {
      key: 'blight_hound',
      bodyMain: '#382a3b',
      bodyHi: '#5e4763',
      bodyShadow: '#221824',
      belly: '#241b26',
      headMain: '#47344a',
      headHi: '#75567a',
      eye: '#e05545',
      hornColor: '#8f47a3',
      horns: 'hound',
      bodyW: 16,
      bodyH: 8,
      legH: 6,
      legW: 2,
      legColor: '#302333',
      hoofColor: '#b8b2a6',
      tailStyle: 'barbed',
      tailColor: '#6b3e82',
      stripe: '#8f47a3',
      walkPhase,
      moving,
      headDip: en.windupTimer > 0 ? 2 : 0,
      scale: 1.05,
    });
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'wraith') {
    const hover = Math.sin(opts.time * 4.5 + en.x * 0.04) * 3.5;
    const armWave = Math.sin(opts.time * 6) * 0.28 + swingAngle;
    ctx.save();
    ctx.translate(0, hover - 5);
    ctx.scale(en.facing || 1, 1);
    // Wispy trailing shroud
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = '#141013';
    ctx.fillRect(-8, -8, 16, 20);
    ctx.fillStyle = '#2c485e';
    ctx.fillRect(-7, -7, 14, 17);
    ctx.fillStyle = '#538aa6';
    ctx.fillRect(-5, -5, 10, 12);
    // Wispy bottom tatters
    const wisp = Math.round(Math.sin(opts.time * 8) * 2);
    ctx.fillStyle = '#3d6982';
    ctx.fillRect(-6, 10 + (wisp > 0 ? 1 : 0), 4, 5);
    ctx.fillRect(-1, 11, 3, 6);
    ctx.fillRect(4, 10 - (wisp > 0 ? 1 : 0), 3, 5);
    // Spectral skull head
    ctx.fillStyle = '#141013';
    ctx.fillRect(-6, -21, 12, 12);
    ctx.fillStyle = '#9dd4e0';
    ctx.fillRect(-5, -20, 10, 10);
    ctx.fillStyle = '#e0fbff';
    ctx.fillRect(-3, -19, 6, 4);
    ctx.fillStyle = '#72f2eb';
    ctx.fillRect(-1, -16, 2, 2);
    ctx.fillRect(3, -16, 2, 2);
    // Reaching spectral claws
    ctx.save();
    ctx.translate(4, -5);
    ctx.rotate(-0.4 + armWave);
    ctx.fillStyle = '#7cb9c9';
    ctx.fillRect(0, 0, 9, 3);
    ctx.fillStyle = '#e0fbff';
    ctx.fillRect(8, -1, 3, 4);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'dire_bat') {
    const hover = Math.sin(opts.time * 9 + en.x * 0.05) * 3;
    const wingFlap = Math.sin(opts.time * 18) * 0.65;
    ctx.save();
    ctx.translate(0, -10 + hover);
    ctx.scale(en.facing || 1, 1);
    // Left Wing
    ctx.save();
    ctx.translate(-3, -2);
    ctx.rotate(-0.2 + wingFlap);
    ctx.fillStyle = '#141013';
    ctx.fillRect(-13, -4, 13, 8);
    ctx.fillStyle = '#482a59';
    ctx.fillRect(-12, -3, 11, 6);
    ctx.fillStyle = '#7a4b94';
    ctx.fillRect(-11, -3, 10, 2);
    ctx.restore();
    // Right Wing
    ctx.save();
    ctx.translate(3, -2);
    ctx.rotate(0.2 - wingFlap);
    ctx.fillStyle = '#141013';
    ctx.fillRect(0, -4, 13, 8);
    ctx.fillStyle = '#482a59';
    ctx.fillRect(1, -3, 11, 6);
    ctx.fillStyle = '#7a4b94';
    ctx.fillRect(1, -3, 10, 2);
    ctx.restore();
    // Torso & Fanged Head
    ctx.fillStyle = '#141013';
    ctx.fillRect(-5, -6, 10, 11);
    ctx.fillStyle = '#33203d';
    ctx.fillRect(-4, -5, 8, 9);
    // Ears
    ctx.fillStyle = '#141013';
    ctx.fillRect(-4, -10, 3, 4);
    ctx.fillRect(1, -10, 3, 4);
    ctx.fillStyle = '#633c78';
    ctx.fillRect(-3, -9, 1, 3);
    ctx.fillRect(2, -9, 1, 3);
    // Eyes & fangs
    ctx.fillStyle = '#e05545';
    ctx.fillRect(-2, -3, 2, 2);
    ctx.fillRect(1, -3, 2, 2);
    ctx.fillStyle = '#f2eee6';
    ctx.fillRect(-2, 0, 1, 2);
    ctx.fillRect(1, 0, 1, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'plague_rider') {
    const view: PaperDollView = en.facing < 0 ? 'left' : 'right';
    // Undead Skeletal Warhorse Mount Rig
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    drawQuadrupedRig(ctx, {
      key: 'plague_steed',
      bodyMain: '#292730',
      bodyHi: '#4a4657',
      bodyShadow: '#17161c',
      belly: '#1b261e',
      headMain: '#cfc7b6',
      headHi: '#f2ece0',
      eye: '#80ed99',
      hornColor: '#484d5e',
      horns: 'curved',
      bodyW: 20,
      bodyH: 9,
      legH: 8,
      legW: 2,
      legColor: '#bfb7a6',
      hoofColor: '#262129',
      tailStyle: 'long',
      tailColor: '#3e5444',
      stripe: '#80ed99',
      walkPhase,
      moving,
      scale: 1.08,
    });
    ctx.restore();

    // Mounted Plague Knight Rider
    const spec = ENEMY_DOLL_SPECS.plague_rider!;
    ctx.save();
    ctx.translate(0, -11);
    drawPaperDoll(ctx, spec, {
      view,
      mounted: true,
      walkPhase,
      isMoving: moving,
      swingTimer: swingT,
      swingDuration: 0.28,
      scale: 0.96,
    });
    ctx.save();
    if (view === 'left') ctx.scale(-1, 1);
    drawEnemyWeaponOverlay(ctx, 'plague_rider', swingAngle, moving ? 1 : 0);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'ash_spider') {
    const scuttle = moving ? Math.sin(opts.time * 18) : Math.sin(opts.time * 4) * 0.25;
    const lungeY = en.windupTimer > 0 ? -2 : 0;
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, lungeY);
    // Contact shadow
    ctx.fillStyle = 'rgba(12, 8, 16, 0.42)';
    ctx.fillRect(-12, 4, 24, 4);
    // 4 pairs of articulated chitin legs
    const legOffsets = [-6, -2, 2, 6];
    for (let i = 0; i < 4; i++) {
      const lx = legOffsets[i];
      const swing = (i % 2 === 0 ? scuttle : -scuttle) * 2.5;
      // Upper back legs
      ctx.fillStyle = '#141013';
      ctx.fillRect(lx - 4 - Math.round(i * 1.1), -6 + Math.round(swing * 0.4), 5, 2);
      ctx.fillRect(lx - 6 - Math.round(i * 1.3), -4 + Math.round(swing * 0.7), 2, 7);
      ctx.fillStyle = '#4a384f';
      ctx.fillRect(lx - 5 - Math.round(i * 1.3), -4 + Math.round(swing * 0.7), 1, 5);
      // Lower front legs
      ctx.fillStyle = '#141013';
      ctx.fillRect(lx + 1, -4 - Math.round(swing * 0.4), 6 + i, 2);
      ctx.fillRect(lx + 6 + i, -2 - Math.round(swing * 0.7), 2, 7);
      ctx.fillStyle = '#5f4966';
      ctx.fillRect(lx + 6 + i, -2 - Math.round(swing * 0.7), 1, 5);
    }
    // Bulbous striped abdomen (rear)
    ctx.fillStyle = '#141013';
    ctx.fillRect(-12, -8, 12, 10);
    ctx.fillStyle = '#2d2333';
    ctx.fillRect(-11, -7, 10, 8);
    ctx.fillStyle = '#52405c';
    ctx.fillRect(-10, -7, 8, 3);
    // Hourglass warning chevrons
    ctx.fillStyle = '#b84239';
    ctx.fillRect(-8, -5, 4, 2);
    ctx.fillRect(-7, -3, 2, 2);
    // Chitin thorax & head (front)
    ctx.fillStyle = '#141013';
    ctx.fillRect(-1, -6, 10, 8);
    ctx.fillStyle = '#3b2e42';
    ctx.fillRect(0, -5, 8, 6);
    ctx.fillStyle = '#685275';
    ctx.fillRect(1, -5, 5, 2);
    // Cluster of 4 glowing crimson eyes
    ctx.fillStyle = '#ff4d40';
    ctx.fillRect(5, -4, 2, 2);
    ctx.fillRect(7, -3, 1, 1);
    ctx.fillRect(4, -2, 1, 1);
    ctx.fillStyle = '#ffc7a8';
    ctx.fillRect(5, -4, 1, 1);
    // Venomous mandibles / fangs
    ctx.fillStyle = '#e8dec8';
    ctx.fillRect(8, -1, 2, 3);
    ctx.fillStyle = '#7bd65e';
    ctx.fillRect(9, 1, 1, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'mana_slime') {
    const hop = Math.abs(Math.sin(opts.time * (moving ? 9.5 : 4.2)));
    const squashX = 1 + (1 - hop) * 0.14;
    const squashY = 0.86 + hop * 0.24;
    const jumpY = moving ? -hop * 6.5 : -hop * 2;
    ctx.save();
    ctx.fillStyle = 'rgba(18, 42, 68, 0.42)';
    ctx.fillRect(-10, 5, 20, 4);
    ctx.translate(0, jumpY + (en.windupTimer > 0 ? -3 : 0));
    ctx.scale(squashX, squashY);
    // Outer silhouette outline
    ctx.fillStyle = '#0d2642';
    ctx.fillRect(-10, -7, 20, 12);
    ctx.fillRect(-8, -11, 16, 4);
    ctx.fillRect(-5, -13, 10, 2);
    // Translucent azure body
    ctx.fillStyle = '#1f7ec4';
    ctx.fillRect(-9, -6, 18, 10);
    ctx.fillRect(-7, -10, 14, 4);
    ctx.fillRect(-4, -12, 8, 2);
    // Lower darker depth band
    ctx.fillStyle = '#155894';
    ctx.fillRect(-9, 1, 18, 3);
    // Bright cyan inner glow
    ctx.fillStyle = '#4ad2ff';
    ctx.fillRect(-6, -9, 12, 7);
    // Floating luminous golden-white mana core
    const coreY = Math.round(Math.sin(opts.time * 5.2) * 1.4);
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(-2, -6 + coreY, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -5 + coreY, 2, 2);
    // Glossy pixel highlights
    ctx.fillStyle = '#d4f7ff';
    ctx.fillRect(-6, -10, 3, 2);
    ctx.fillRect(-7, -8, 2, 2);
    // Eyes
    ctx.fillStyle = '#0b1e36';
    const ex = (en.facing || 1) > 0 ? 1 : -1;
    ctx.fillRect(-4 + ex, -3, 2, 2);
    ctx.fillRect(3 + ex, -3, 2, 2);
    // Floating mana droplets
    const d1 = ((opts.time * 16) % 10);
    ctx.fillStyle = 'rgba(130, 238, 255, 0.8)';
    ctx.fillRect(-11, Math.round(2 - d1), 2, 2);
    ctx.fillRect(10, Math.round(-1 - ((d1 + 5) % 10)), 2, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'forest_dryad') {
    const floatY = Math.sin(opts.time * 3.6) * 2.2;
    const sway = moving ? Math.sin(opts.time * 8) * 1.4 : Math.sin(opts.time * 2.2) * 0.6;
    ctx.save();
    ctx.fillStyle = 'rgba(12, 28, 18, 0.36)';
    ctx.fillRect(-9, 7, 18, 4);
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, floatY);
    // Orbiting emerald leaf motes
    for (let i = 0; i < 3; i++) {
      const a = opts.time * 2.4 + i * 2.09;
      ctx.fillStyle = i === 0 ? '#a8ff9e' : '#58d68d';
      ctx.fillRect(Math.round(Math.cos(a) * 11), Math.round(-8 + Math.sin(a) * 5), 2, 2);
    }
    // Flowing bark & vine skirt
    ctx.fillStyle = '#182b1c';
    ctx.fillRect(-7, -3, 14, 11);
    ctx.fillStyle = '#2d5c37';
    ctx.fillRect(-6, -2, 12, 9);
    ctx.fillStyle = '#4f9959';
    ctx.fillRect(-4, -2, 8, 7);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(-2, 0, 4, 8);
    // Torso & moss mantle
    ctx.fillStyle = '#523822';
    ctx.fillRect(-5, -11, 10, 9);
    ctx.fillStyle = '#7d5736';
    ctx.fillRect(-4, -10, 8, 7);
    ctx.fillStyle = '#3f8a4c';
    ctx.fillRect(-6, -11, 12, 3);
    ctx.fillStyle = '#8ef09c';
    ctx.fillRect(-4, -11, 3, 2);
    // Head
    ctx.fillStyle = '#9ac48b';
    ctx.fillRect(-4, -18, 8, 7);
    ctx.fillStyle = '#c5e8b7';
    ctx.fillRect(-3, -17, 6, 4);
    // Glowing emerald eyes
    ctx.fillStyle = '#d9ff85';
    ctx.fillRect(-1, -15, 2, 2);
    ctx.fillRect(2, -15, 2, 2);
    // Leafy hair & branched antlers with blossoms
    ctx.fillStyle = '#295732';
    ctx.fillRect(-5, -19, 10, 3);
    ctx.fillRect(-6, -17, 2, 7);
    ctx.fillStyle = '#5c3c22';
    ctx.fillRect(-5, -23, 2, 5);
    ctx.fillRect(-7, -25, 3, 2);
    ctx.fillRect(3, -23, 2, 5);
    ctx.fillRect(4, -25, 3, 2);
    // Glowing blossoms
    ctx.fillStyle = '#ff9ec7';
    ctx.fillRect(-7, -26, 2, 2);
    ctx.fillRect(5, -26, 2, 2);
    ctx.fillStyle = '#ffe875';
    ctx.fillRect(-1, -21, 3, 2);
    // Nature staff
    ctx.save();
    ctx.translate(6, -6 + sway * 0.4);
    ctx.rotate(en.windupTimer > 0 ? 0.35 : 0.08);
    ctx.fillStyle = '#472c16';
    ctx.fillRect(0, -14, 2, 22);
    ctx.fillStyle = '#7dffb2';
    ctx.fillRect(-1, -17, 4, 4);
    ctx.fillStyle = '#f2ffe6';
    ctx.fillRect(0, -16, 2, 2);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'mire_basilisk') {
    const slither = Math.sin(opts.time * (moving ? 11 : 4.2));
    ctx.save();
    ctx.fillStyle = 'rgba(10, 20, 14, 0.46)';
    ctx.fillRect(-16, 5, 32, 5);
    ctx.scale(en.facing || 1, 1);
    // Undulating spiked tail (left)
    ctx.fillStyle = '#122417';
    ctx.fillRect(-17, -1 + Math.round(slither * 2), 9, 5);
    ctx.fillStyle = '#29613a';
    ctx.fillRect(-16, 0 + Math.round(slither * 2), 8, 3);
    ctx.fillStyle = '#c4a83b';
    ctx.fillRect(-14, -2 + Math.round(slither * 2), 2, 2);
    // Low scaled reptile body & clawed legs
    ctx.fillStyle = '#122417';
    ctx.fillRect(-10, -5, 19, 10);
    ctx.fillStyle = '#225933';
    ctx.fillRect(-9, -4, 17, 8);
    ctx.fillStyle = '#3b8c52';
    ctx.fillRect(-8, -4, 15, 3);
    ctx.fillStyle = '#87b863';
    ctx.fillRect(-7, 2, 13, 2);
    // Dorsal crest spines
    ctx.fillStyle = '#d9b945';
    for (let sx = -8; sx <= 4; sx += 4) {
      ctx.fillRect(sx, -7, 2, 3);
    }
    // Squat clawed legs
    const legOff = Math.round(slither * 2);
    ctx.fillStyle = '#1b4728';
    ctx.fillRect(-7 + legOff, 3, 4, 4);
    ctx.fillRect(3 - legOff, 3, 4, 4);
    ctx.fillStyle = '#e8e0c5';
    ctx.fillRect(-4 + legOff, 6, 2, 1);
    ctx.fillRect(6 - legOff, 6, 2, 1);
    // Flared golden hood & raised crested head
    const hoodY = en.windupTimer > 0 ? -3 : 0;
    ctx.fillStyle = '#122417';
    ctx.fillRect(4, -14 + hoodY, 10, 12);
    ctx.fillStyle = '#b88f28';
    ctx.fillRect(5, -13 + hoodY, 4, 10);
    ctx.fillStyle = '#f0d45c';
    ctx.fillRect(6, -12 + hoodY, 2, 7);
    ctx.fillStyle = '#2b7341';
    ctx.fillRect(7, -12 + hoodY, 10, 8);
    ctx.fillStyle = '#49ad67';
    ctx.fillRect(8, -12 + hoodY, 8, 3);
    // Horn crown
    ctx.fillStyle = '#f2e4a2';
    ctx.fillRect(7, -16 + hoodY, 2, 4);
    ctx.fillRect(10, -15 + hoodY, 2, 3);
    // Toxic glowing amber-lime eye
    ctx.fillStyle = '#fff04a';
    ctx.fillRect(12, -10 + hoodY, 3, 2);
    ctx.fillStyle = '#14120c';
    ctx.fillRect(14, -10 + hoodY, 1, 2);
    // Venom fangs & spit glint
    ctx.fillStyle = '#f4f0dc';
    ctx.fillRect(14, -5 + hoodY, 2, 3);
    ctx.fillStyle = '#6bff4d';
    ctx.fillRect(15, -3 + hoodY, 2, en.windupTimer > 0 ? 4 : 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'sun_griffin') {
    const flap = Math.sin(opts.time * (moving ? 14 : 7));
    const hoverY = -5 + Math.sin(opts.time * 5.2) * 2.5;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 14, 10, 0.34)';
    ctx.fillRect(-13, 8, 26, 4);
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, hoverY + (en.windupTimer > 0 ? -3 : 0));
    // Back sweeping golden wing
    ctx.fillStyle = '#5c3412';
    ctx.fillRect(-11, -14 + Math.round(flap * 6), 14, 7);
    ctx.fillStyle = '#c4832d';
    ctx.fillRect(-10, -13 + Math.round(flap * 6), 12, 5);
    // Tawny lion tail with gold tuft
    ctx.fillStyle = '#8c5a24';
    ctx.fillRect(-16, -2 + Math.round(-flap * 2), 6, 2);
    ctx.fillStyle = '#f0be59';
    ctx.fillRect(-18, -3 + Math.round(-flap * 2), 3, 4);
    // Lion hindquarters + feathered chest
    ctx.fillStyle = '#241409';
    ctx.fillRect(-11, -6, 21, 11);
    ctx.fillStyle = '#b57b36';
    ctx.fillRect(-10, -5, 11, 9);
    ctx.fillStyle = '#e0a753';
    ctx.fillRect(-9, -5, 9, 4);
    ctx.fillStyle = '#f7e5b5';
    ctx.fillRect(0, -6, 9, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -5, 6, 4);
    // Front eagle talons & hind paws
    ctx.fillStyle = '#e6ad32';
    ctx.fillRect(4, 4, 3, 5);
    ctx.fillRect(7, 7, 2, 2);
    ctx.fillStyle = '#8c5a24';
    ctx.fillRect(-8, 4, 4, 5);
    // Eagle head, crest & hooked beak
    ctx.fillStyle = '#241409';
    ctx.fillRect(5, -15, 10, 10);
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(6, -14, 8, 8);
    ctx.fillStyle = '#f2c357';
    ctx.fillRect(4, -17, 5, 3);
    ctx.fillStyle = '#241409';
    ctx.fillRect(10, -12, 2, 2);
    ctx.fillStyle = '#ffbf2b';
    ctx.fillRect(14, -12, 4, 3);
    ctx.fillRect(16, -9, 2, 2);
    // Front sweeping feathered wing
    const wy = Math.round(-flap * 7);
    ctx.fillStyle = '#241409';
    ctx.fillRect(-13, -10 + wy, 17, 8);
    ctx.fillStyle = '#d99834';
    ctx.fillRect(-12, -9 + wy, 15, 6);
    ctx.fillStyle = '#ffe085';
    ctx.fillRect(-10, -9 + wy, 12, 3);
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(-12, -4 + wy, 3, 2);
    ctx.fillRect(-8, -4 + wy, 3, 2);
    ctx.fillRect(-4, -4 + wy, 3, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'frost_wyvern') {
    const flap = Math.sin(opts.time * (moving ? 11.5 : 6));
    const hoverY = -7 + Math.sin(opts.time * 4.4) * 3;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 22, 36, 0.36)';
    ctx.fillRect(-15, 9, 30, 5);
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, hoverY + (en.windupTimer > 0 ? -3 : 0));
    // Back membrane wing
    ctx.fillStyle = '#1b3852';
    ctx.fillRect(-14, -18 + Math.round(flap * 7), 18, 10);
    ctx.fillStyle = '#3f76a3';
    ctx.fillRect(-12, -16 + Math.round(flap * 7), 14, 7);
    // Barbed frost whip-tail
    ctx.fillStyle = '#142638';
    ctx.fillRect(-20, 0 + Math.round(-flap * 3), 12, 4);
    ctx.fillStyle = '#4e8ab8';
    ctx.fillRect(-19, 1 + Math.round(-flap * 3), 10, 2);
    ctx.fillStyle = '#c4f2ff';
    ctx.fillRect(-22, -1 + Math.round(-flap * 3), 3, 4);
    // Armored drake torso
    ctx.fillStyle = '#101f2e';
    ctx.fillRect(-10, -7, 20, 12);
    ctx.fillStyle = '#2d5c85';
    ctx.fillRect(-9, -6, 18, 10);
    ctx.fillStyle = '#6db2de';
    ctx.fillRect(-8, -6, 15, 4);
    ctx.fillStyle = '#cbeeff';
    ctx.fillRect(-6, 1, 12, 3);
    // Talons
    ctx.fillStyle = '#b5e8ff';
    ctx.fillRect(-3, 5, 3, 5);
    ctx.fillRect(3, 5, 3, 5);
    // Long serpentine neck & horned dragon head
    ctx.fillStyle = '#101f2e';
    ctx.fillRect(6, -15, 7, 11);
    ctx.fillStyle = '#3c77a6';
    ctx.fillRect(7, -14, 5, 9);
    ctx.fillStyle = '#101f2e';
    ctx.fillRect(8, -19, 12, 8);
    ctx.fillStyle = '#5394c4';
    ctx.fillRect(9, -18, 10, 6);
    ctx.fillStyle = '#a8e4ff';
    ctx.fillRect(10, -18, 7, 2);
    // Swept ivory horns
    ctx.fillStyle = '#eefaff';
    ctx.fillRect(5, -22, 5, 2);
    ctx.fillRect(7, -20, 3, 2);
    // Glowing frost eye
    ctx.fillStyle = '#7affff';
    ctx.fillRect(14, -16, 3, 2);
    // Frost breath charge glow
    if (en.windupTimer > 0) {
      ctx.fillStyle = 'rgba(130, 244, 255, 0.85)';
      ctx.fillRect(19, -15, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, -14, 2, 2);
    }
    // Front beating drake wing
    const wy = Math.round(-flap * 8);
    ctx.fillStyle = '#101f2e';
    ctx.fillRect(-15, -13 + wy, 20, 10);
    ctx.fillStyle = '#4a8ec2';
    ctx.fillRect(-14, -12 + wy, 18, 8);
    ctx.fillStyle = '#8ad3f5';
    ctx.fillRect(-13, -12 + wy, 16, 3);
    ctx.fillStyle = '#d9f7ff';
    ctx.fillRect(-14, -12 + wy, 2, 8);
    ctx.fillRect(-7, -12 + wy, 2, 8);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'ember_phoenix') {
    const flap = Math.sin(opts.time * 10.5);
    const hoverY = -10 + Math.sin(opts.time * 4.2) * 3.5;
    ctx.save();
    // Glowing ember shadow underneath
    ctx.fillStyle = 'rgba(255, 118, 28, 0.34)';
    ctx.fillRect(-14, 9, 28, 4);
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, hoverY);
    // Orbiting Aurelion-style fire sparks
    for (let i = 0; i < 4; i++) {
      const a = opts.time * 3.1 + i * (Math.PI / 2);
      ctx.fillStyle = i % 2 === 0 ? '#fff08a' : '#ff6f1f';
      ctx.fillRect(Math.round(Math.cos(a) * 16), Math.round(-4 + Math.sin(a) * 10), 3, 3);
    }
    // Streaming solar tail ribbons
    const tailWave = Math.round(Math.sin(opts.time * 9) * 3);
    ctx.fillStyle = '#a81f0c';
    ctx.fillRect(-23, -1 + tailWave, 14, 4);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(-21, -2 - tailWave, 13, 3);
    ctx.fillStyle = '#ffdb58';
    ctx.fillRect(-19, 0 + tailWave, 10, 2);
    // Back flame wing
    ctx.fillStyle = '#b8250e';
    ctx.fillRect(-14, -20 + Math.round(flap * 8), 20, 10);
    ctx.fillStyle = '#ff8c24';
    ctx.fillRect(-12, -18 + Math.round(flap * 8), 16, 6);
    // Radiant firebird chest & torso
    ctx.fillStyle = '#5c1108';
    ctx.fillRect(-9, -7, 19, 12);
    ctx.fillStyle = '#d93814';
    ctx.fillRect(-8, -6, 17, 10);
    ctx.fillStyle = '#ff8e24';
    ctx.fillRect(-6, -5, 13, 8);
    ctx.fillStyle = '#ffe97d';
    ctx.fillRect(-2, -4, 8, 5);
    // Neck, crowned head & golden beak
    ctx.fillStyle = '#d93814';
    ctx.fillRect(6, -15, 7, 10);
    ctx.fillStyle = '#ff9d2e';
    ctx.fillRect(7, -18, 9, 8);
    ctx.fillStyle = '#fff29e';
    ctx.fillRect(5, -23, 3, 6);
    ctx.fillRect(9, -22, 3, 5);
    ctx.fillStyle = '#ff5514';
    ctx.fillRect(4, -24, 2, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, -16, 2, 2);
    ctx.fillStyle = '#ffd54f';
    ctx.fillRect(16, -15, 4, 3);
    // Front sweeping flame wing
    const wy = Math.round(-flap * 9);
    ctx.fillStyle = '#7a1608';
    ctx.fillRect(-16, -14 + wy, 22, 11);
    ctx.fillStyle = '#e64212';
    ctx.fillRect(-15, -13 + wy, 20, 9);
    ctx.fillStyle = '#ff9e24';
    ctx.fillRect(-13, -12 + wy, 17, 5);
    ctx.fillStyle = '#fff08a';
    ctx.fillRect(-11, -12 + wy, 13, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  // ---- CLASSIC ISEKAI MONSTERS & DEMON KING BOSSES ----
  if (en.kind === 'goblin_raider') {
    const hop = moving ? Math.abs(Math.sin(walkPhase * 13)) * 2.6 : Math.sin(opts.time * 3.5) * 0.4;
    const swing = swingT > 0 ? Math.sin((swingT / 0.28) * Math.PI) : 0;
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, -Math.round(hop));
    // Legs
    ctx.fillStyle = '#3e6122';
    ctx.fillRect(-4, 4, 3, 6);
    ctx.fillRect(1, 4, 3, 6);
    ctx.fillStyle = '#291c12';
    ctx.fillRect(-5, 9, 4, 2);
    ctx.fillRect(1, 9, 4, 2);
    // Ragged leather tunic & belt
    ctx.fillStyle = '#5c4128';
    ctx.fillRect(-5, -4, 10, 9);
    ctx.fillStyle = '#7d5938';
    ctx.fillRect(-4, -3, 8, 5);
    ctx.fillStyle = '#2b1d12';
    ctx.fillRect(-5, 2, 10, 2);
    ctx.fillStyle = '#cfa15a';
    ctx.fillRect(0, 2, 2, 2);
    // Head + long pointed goblin ears
    ctx.fillStyle = '#477026';
    ctx.fillRect(-6, -12, 12, 9);
    ctx.fillStyle = '#6ea343';
    ctx.fillRect(-5, -11, 10, 7);
    ctx.fillStyle = '#92c761';
    ctx.fillRect(-3, -11, 6, 2);
    // Pointed ears
    ctx.fillStyle = '#5a8a34';
    ctx.fillRect(-10, -10, 4, 3);
    ctx.fillRect(-12, -11, 2, 2);
    ctx.fillRect(6, -10, 3, 2);
    // Amber eyes, sharp nose & grin
    ctx.fillStyle = '#ffcb3d';
    ctx.fillRect(-1, -9, 2, 2);
    ctx.fillRect(3, -9, 2, 2);
    ctx.fillStyle = '#4f7a2c';
    ctx.fillRect(5, -8, 2, 2);
    ctx.fillStyle = '#f2eed8';
    ctx.fillRect(1, -6, 3, 1);
    // Jagged scrap cleaver
    ctx.save();
    ctx.translate(5, -1);
    ctx.rotate(-0.35 + swing * 1.65);
    ctx.fillStyle = '#472c18';
    ctx.fillRect(0, -1, 4, 2);
    ctx.fillStyle = '#8b929e';
    ctx.fillRect(3, -4, 8, 5);
    ctx.fillStyle = '#d3d9e3';
    ctx.fillRect(4, -4, 7, 1);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'orc_brute') {
    const stomp = moving ? Math.abs(Math.sin(walkPhase * 9)) * 2.2 : Math.sin(opts.time * 2.6) * 0.5;
    const swing = swingT > 0 ? Math.sin((swingT / 0.28) * Math.PI) : 0;
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, -Math.round(stomp));
    // Heavy legs & iron boots
    ctx.fillStyle = '#332419';
    ctx.fillRect(-7, 4, 6, 8);
    ctx.fillRect(1, 4, 6, 8);
    ctx.fillStyle = '#242229';
    ctx.fillRect(-8, 10, 7, 3);
    ctx.fillRect(1, 10, 7, 3);
    // Massive torso & iron-strapped chestplate
    ctx.fillStyle = '#2d4d1f';
    ctx.fillRect(-11, -10, 22, 15);
    ctx.fillStyle = '#4f7d3a';
    ctx.fillRect(-10, -9, 20, 13);
    ctx.fillStyle = '#4a3629';
    ctx.fillRect(-9, -4, 18, 9);
    ctx.fillStyle = '#a83226';
    ctx.fillRect(-6, -8, 12, 3);
    ctx.fillStyle = '#8f8b96';
    ctx.fillRect(-12, -11, 7, 6);
    ctx.fillRect(5, -11, 7, 6);
    ctx.fillStyle = '#d0cbd6';
    ctx.fillRect(-11, -13, 2, 2);
    ctx.fillRect(9, -13, 2, 2);
    // Broad orc head & tusks
    ctx.fillStyle = '#395e28';
    ctx.fillRect(-7, -21, 14, 12);
    ctx.fillStyle = '#5a8c42';
    ctx.fillRect(-6, -20, 12, 10);
    ctx.fillStyle = '#1d1917';
    ctx.fillRect(-7, -22, 12, 4);
    ctx.fillStyle = '#ff4d3b';
    ctx.fillRect(-1, -16, 2, 2);
    ctx.fillRect(3, -16, 2, 2);
    // Ivory tusks
    ctx.fillStyle = '#f7f2dc';
    ctx.fillRect(0, -13, 2, 3);
    ctx.fillRect(4, -13, 2, 3);
    // War-cleaver
    ctx.save();
    ctx.translate(9, -4);
    ctx.rotate(-0.55 + swing * 1.9);
    ctx.fillStyle = '#3d2515';
    ctx.fillRect(-1, -14, 3, 18);
    ctx.fillStyle = '#6d7380';
    ctx.fillRect(2, -16, 10, 11);
    ctx.fillStyle = '#c8cfd9';
    ctx.fillRect(10, -16, 2, 11);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'kobold_scout') {
    const dart = moving ? Math.abs(Math.sin(walkPhase * 15)) * 2.2 : 0;
    const wag = Math.round(Math.sin(opts.time * 7) * 2);
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, -Math.round(dart));
    // Scaled tail
    ctx.fillStyle = '#8a3e1f';
    ctx.fillRect(-12, 2 + wag, 8, 3);
    ctx.fillStyle = '#c9693b';
    ctx.fillRect(-15, 1 + wag, 4, 2);
    // Legs
    ctx.fillStyle = '#8a3e1f';
    ctx.fillRect(-3, 4, 3, 6);
    ctx.fillRect(1, 4, 3, 6);
    // Tunic & copper belt
    ctx.fillStyle = '#473626';
    ctx.fillRect(-4, -4, 9, 9);
    ctx.fillStyle = '#d99843';
    ctx.fillRect(-4, 2, 9, 2);
    // Draconic snouted head + little horns
    ctx.fillStyle = '#b85c34';
    ctx.fillRect(-5, -11, 10, 7);
    ctx.fillStyle = '#d67849';
    ctx.fillRect(4, -9, 5, 4);
    ctx.fillStyle = '#e8dfc5';
    ctx.fillRect(-4, -14, 2, 3);
    ctx.fillRect(-1, -14, 2, 3);
    ctx.fillStyle = '#ffbe33';
    ctx.fillRect(2, -10, 2, 2);
    // Copper-tipped spear
    ctx.fillStyle = '#5c3c22';
    ctx.fillRect(-4, -1, 18, 2);
    ctx.fillStyle = '#e0954a';
    ctx.fillRect(13, -3, 5, 6);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'mimic_chest') {
    const bounce = moving ? Math.abs(Math.sin(walkPhase * 10)) * 5 : Math.abs(Math.sin(opts.time * 3.8)) * 1.5;
    const jawOpen = moving || swingT > 0 ? 5 + Math.round(Math.sin(opts.time * 14) * 2) : 3;
    ctx.save();
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, -Math.round(bounce));
    // Base wooden chest
    ctx.fillStyle = '#29170b';
    ctx.fillRect(-11, -1, 22, 12);
    ctx.fillStyle = '#6e3f1d';
    ctx.fillRect(-10, 0, 20, 10);
    ctx.fillStyle = '#8c8f99';
    ctx.fillRect(-11, 0, 2, 10);
    ctx.fillRect(9, 0, 2, 10);
    ctx.fillStyle = '#e0b44c';
    ctx.fillRect(-2, 1, 4, 4);
    // Dark maw & dripping crimson tongue
    ctx.fillStyle = '#1f070c';
    ctx.fillRect(-9, -jawOpen - 1, 18, jawOpen + 2);
    ctx.fillStyle = '#d92b4c';
    ctx.fillRect(-2, -2, 6, 8);
    ctx.fillStyle = '#ff6b85';
    ctx.fillRect(0, 0, 2, 5);
    // Lower teeth
    ctx.fillStyle = '#f7f2e4';
    for (let tx = -8; tx <= 6; tx += 4) ctx.fillRect(tx, -2, 2, 3);
    // Hinged upper lid & eyes
    ctx.fillStyle = '#29170b';
    ctx.fillRect(-11, -jawOpen - 9, 22, 9);
    ctx.fillStyle = '#874f26';
    ctx.fillRect(-10, -jawOpen - 8, 20, 7);
    ctx.fillStyle = '#e0b44c';
    ctx.fillRect(-10, -jawOpen - 8, 20, 2);
    // Upper teeth
    ctx.fillStyle = '#f7f2e4';
    for (let tx = -7; tx <= 7; tx += 4) ctx.fillRect(tx, -jawOpen - 1, 2, 3);
    // Glowing amber eyes under the lid
    ctx.fillStyle = '#ffda3d';
    ctx.fillRect(-5, -jawOpen - 5, 3, 2);
    ctx.fillRect(2, -jawOpen - 5, 3, 2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'demon_general') {
    const hover = Math.sin(opts.time * 4.2) * 1.8;
    const swing = swingT > 0 ? Math.sin((swingT / 0.28) * Math.PI) : 0;
    ctx.save();
    // Subtle magma rune shadow
    ctx.fillStyle = 'rgba(217, 50, 38, 0.35)';
    ctx.fillRect(-15, 10, 30, 5);
    ctx.scale(en.facing || 1, 1);
    ctx.translate(0, -Math.round(hover));
    // Tattered crimson cape
    ctx.fillStyle = '#6e1018';
    ctx.fillRect(-13, -15, 9, 25);
    ctx.fillStyle = '#a31c24';
    ctx.fillRect(-11, -13, 6, 20);
    // Obsidian armored legs
    ctx.fillStyle = '#1b1621';
    ctx.fillRect(-7, 2, 6, 11);
    ctx.fillRect(1, 2, 6, 11);
    ctx.fillStyle = '#e05324';
    ctx.fillRect(-5, 6, 2, 4);
    ctx.fillRect(3, 6, 2, 4);
    // Broad obsidian torso & glowing chest fissure
    ctx.fillStyle = '#14101a';
    ctx.fillRect(-11, -14, 22, 18);
    ctx.fillStyle = '#2d2438';
    ctx.fillRect(-10, -13, 20, 15);
    ctx.fillStyle = '#ff5e1a';
    ctx.fillRect(-2, -10, 4, 8);
    ctx.fillStyle = '#ffe27a';
    ctx.fillRect(-1, -8, 2, 4);
    // Spiked shoulder pauldrons
    ctx.fillStyle = '#3d2f4a';
    ctx.fillRect(-14, -15, 7, 7);
    ctx.fillRect(7, -15, 7, 7);
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(-14, -15, 7, 2);
    ctx.fillRect(7, -15, 7, 2);
    // Horned demon helm
    ctx.fillStyle = '#1c1524';
    ctx.fillRect(-6, -24, 12, 11);
    ctx.fillStyle = '#5c141c';
    ctx.fillRect(-10, -29, 4, 7);
    ctx.fillRect(6, -29, 4, 7);
    ctx.fillStyle = '#ff9838';
    ctx.fillRect(-3, -20, 2, 2);
    ctx.fillRect(2, -20, 2, 2);
    // Flaming obsidian greatsword
    ctx.save();
    ctx.translate(10, -6);
    ctx.rotate(-0.45 + swing * 1.9);
    ctx.fillStyle = '#d49d3a';
    ctx.fillRect(-3, -2, 8, 3);
    ctx.fillStyle = '#261e2e';
    ctx.fillRect(0, -22, 4, 20);
    ctx.fillStyle = '#ff5b14';
    ctx.fillRect(3, -23, 2, 20);
    ctx.fillStyle = '#ffe57a';
    ctx.fillRect(1, -24, 2, 5);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (en.kind === 'demon_king') {
    const phase = en.bossPhase ?? (en.hp <= en.maxHp * 0.33 ? 3 : en.hp <= en.maxHp * 0.66 ? 2 : 1);
    const pulse = 0.5 + 0.5 * Math.sin(opts.time * (phase === 3 ? 8 : 4.5));
    const hover = Math.sin(opts.time * 3.2) * 2.8;
    const swing = swingT > 0 ? Math.sin((swingT / 0.28) * Math.PI) : 0;
    ctx.save();
    // Pulsing ground Eclipse Rune Circle
    ctx.save();
    ctx.strokeStyle =
      phase === 3
        ? `rgba(235, 64, 140, ${0.55 + pulse * 0.35})`
        : phase === 2
          ? `rgba(255, 112, 36, ${0.48 + pulse * 0.3})`
          : `rgba(196, 36, 46, ${0.42 + pulse * 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 12, 28 + pulse * 4, 10 + pulse * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = phase === 3 ? 'rgba(92, 10, 70, 0.38)' : 'rgba(64, 8, 16, 0.42)';
    ctx.fill();
    ctx.restore();

    ctx.scale((en.facing || 1) * 1.28, 1.28);
    ctx.translate(0, -Math.round(hover));

    // Orbiting Hellfire Embers
    const orbCount = phase === 3 ? 6 : phase === 2 ? 4 : 3;
    for (let i = 0; i < orbCount; i++) {
      const a = opts.time * (2.2 + phase * 0.7) + (i * Math.PI * 2) / orbCount;
      ctx.fillStyle = phase === 3 && i % 2 === 0 ? '#ff6bd6' : i % 2 === 0 ? '#ffe875' : '#ff4c1a';
      ctx.fillRect(Math.round(Math.cos(a) * 20), Math.round(-10 + Math.sin(a) * 11), 3, 3);
    }

    // Sweeping tattered sovereign cloak
    const cloakWave = Math.round(Math.sin(opts.time * 6) * 2);
    ctx.fillStyle = '#470812';
    ctx.fillRect(-18, -19, 13, 30);
    ctx.fillStyle = '#8f1224';
    ctx.fillRect(-16 + cloakWave, -17, 10, 26);
    ctx.fillStyle = '#e0b34c';
    ctx.fillRect(-16 + cloakWave, 7, 10, 2);

    // Towering obsidian-gold greaves
    ctx.fillStyle = '#120e17';
    ctx.fillRect(-9, 1, 7, 12);
    ctx.fillRect(2, 1, 7, 12);
    ctx.fillStyle = '#d9a43d';
    ctx.fillRect(-8, 4, 5, 2);
    ctx.fillRect(3, 4, 5, 2);

    // Sovereign plate armor & molten heart furnace
    ctx.fillStyle = '#0e0a12';
    ctx.fillRect(-14, -18, 28, 21);
    ctx.fillStyle = '#251c30';
    ctx.fillRect(-13, -17, 26, 19);
    ctx.fillStyle = '#d9a43d';
    ctx.fillRect(-13, -17, 26, 2);
    ctx.fillRect(-13, 0, 26, 2);
    // Burning heart core
    ctx.fillStyle = phase === 3 ? '#ff3bb8' : '#ff4d14';
    ctx.fillRect(-4, -13, 8, 9);
    ctx.fillStyle = '#fff08a';
    ctx.fillRect(-2, -11, 4, 5);

    // Massive spiked pauldrons
    ctx.fillStyle = '#1d1426';
    ctx.fillRect(-18, -20, 9, 9);
    ctx.fillRect(9, -20, 9, 9);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-18, -20, 9, 2);
    ctx.fillRect(9, -20, 9, 2);
    ctx.fillStyle = '#ff6a26';
    ctx.fillRect(-17, -23, 2, 3);
    ctx.fillRect(15, -23, 2, 3);

    // Demon King Head, Sweeping Obsidian Horns & Floating Crown of Cinders
    ctx.fillStyle = '#140f1a';
    ctx.fillRect(-7, -29, 14, 12);
    ctx.fillStyle = '#2e2238';
    ctx.fillRect(-6, -28, 12, 10);
    // Giant curved horns
    ctx.fillStyle = '#1f0b12';
    ctx.fillRect(-13, -34, 6, 7);
    ctx.fillRect(-16, -39, 4, 6);
    ctx.fillRect(7, -34, 6, 7);
    ctx.fillRect(12, -39, 4, 6);
    ctx.fillStyle = '#ff5a1f';
    ctx.fillRect(-15, -38, 2, 3);
    ctx.fillRect(13, -38, 2, 3);
    // Floating molten crown
    const crownY = -36 - Math.round(pulse * 2);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-6, crownY, 12, 3);
    ctx.fillRect(-6, crownY - 3, 2, 3);
    ctx.fillRect(-1, crownY - 4, 2, 4);
    ctx.fillRect(4, crownY - 3, 2, 3);
    ctx.fillStyle = phase === 3 ? '#ff66d9' : '#ff3b1f';
    ctx.fillRect(-1, crownY + 1, 2, 1);
    // Blazing eyes
    ctx.fillStyle = phase === 3 ? '#ff88e8' : '#ffe45e';
    ctx.fillRect(-4, -24, 3, 2);
    ctx.fillRect(2, -24, 3, 2);

    // Colossal Abyssal Greatsword
    ctx.save();
    ctx.translate(12, -9);
    ctx.rotate(-0.42 + swing * 2.0);
    ctx.fillStyle = '#f5c542';
    ctx.fillRect(-5, -2, 12, 4);
    ctx.fillStyle = '#18111f';
    ctx.fillRect(-1, -30, 6, 28);
    ctx.fillStyle = phase === 3 ? '#ff42c6' : '#ff4c14';
    ctx.fillRect(1, -29, 2, 26);
    ctx.fillStyle = '#fff29e';
    ctx.fillRect(0, -32, 4, 4);
    ctx.restore();

    ctx.restore();
    ctx.restore();
    return;
  }

  // Humanoid Undead, Outlaw & Coven Mobs
  const spec = ENEMY_DOLL_SPECS[en.kind] || ENEMY_DOLL_SPECS.corpse!;
  const view: PaperDollView = en.facing < 0 ? 'left' : 'right';
  const scale =
    en.kind === 'bone_golem'
      ? 1.24
      : en.kind === 'crypt_knight'
        ? 1.12
        : en.kind === 'necromancer'
          ? 1.08
          : 1.0;

  drawPaperDoll(ctx, spec, {
    view,
    walkPhase,
    isMoving: moving,
    swingTimer: swingT,
    swingDuration: 0.28,
    scale,
  });

  if (
    en.kind === 'crypt_knight' ||
    en.kind === 'fog_stalker' ||
    en.kind === 'bandit_raider' ||
    en.kind === 'bone_golem' ||
    en.kind === 'bone_archer' ||
    en.kind === 'necromancer'
  ) {
    ctx.save();
    ctx.scale(scale, scale);
    if (view === 'left') ctx.scale(-1, 1);
    drawEnemyWeaponOverlay(ctx, en.kind, swingAngle, moving ? 1 : 0);
    ctx.restore();
  }

  ctx.restore();
}

export function drawAnimalPaperDoll(
  ctx: CanvasRenderingContext2D,
  an: WorldAnimal,
  opts: { time: number }
) {
  const moving = Math.hypot(an.vx, an.vy) > 2;
  const walkPhase = an.walkPhase ?? (moving ? opts.time * 0.95 : 0);
  const sleeping = an.behaviorState === 'sleep';
  const grazing = an.behaviorState === 'graze' || an.behaviorState === 'forage' || an.behaviorState === 'drink';
  const headDip = grazing ? Math.max(0, Math.sin(opts.time * 4.5 + an.homeTx)) * 3.2 : 0;
  const isYoung = an.ageStage === 'young';
  const isMale = an.sex === 'male';

  ctx.save();
  ctx.scale(an.facing || 1, 1);
  if (isYoung) {
    ctx.translate(0, 2.5);
    ctx.scale(0.68, 0.68);
  }

  const kind: AnimalKind = an.kind;
  if (kind === 'chicken' || kind === 'bird' || kind === 'crow') {
    const isCrow = kind === 'crow';
    const isSong = kind === 'bird';
    const isRooster = kind === 'chicken' && isMale && !isYoung;
    drawAvianRig(ctx, {
      key: kind,
      bodyMain: isCrow ? '#1e2029' : isSong ? '#5b728f' : isRooster ? '#b85d38' : '#e8e0cf',
      bodyHi: isCrow ? '#3b4052' : isSong ? '#89a7cc' : isRooster ? '#e3905b' : '#ffffff',
      headColor: isCrow ? '#191b24' : isSong ? '#6e89ab' : isRooster ? '#c76840' : '#f5efe4',
      beakColor: isCrow ? '#6e7387' : '#f29d38',
      combColor: kind === 'chicken' ? (isRooster ? '#e03131' : '#c92a2a') : undefined,
      wingColor: isCrow ? '#2c303d' : isSong ? '#465870' : isRooster ? '#542a1a' : '#d4c9b4',
      legColor: isCrow ? '#383b47' : '#c97a22',
      eye: isCrow ? '#f5f2ea' : '#141013',
      time: opts.time,
      walkPhase,
      flying: Boolean(an.flying || (an.z ?? 0) > 1),
      moving,
      sleeping,
      headDip,
      scale: isSong ? 0.85 : isCrow ? 0.96 : isRooster ? 1.02 : 0.92,
    });
    ctx.restore();
    return;
  }

  if (kind === 'cow') {
    const isBull = isMale && !isYoung;
    drawQuadrupedRig(ctx, {
      key: 'cow',
      bodyMain: isBull ? '#5c4033' : '#f2eee6',
      bodyHi: isBull ? '#825e4d' : '#ffffff',
      bodyShadow: isBull ? '#3b2820' : '#cfc9bc',
      headMain: isBull ? '#4f362b' : '#ebe5d8',
      headHi: isBull ? '#755343' : '#ffffff',
      eye: '#141013',
      hornColor: '#d9ccb2',
      horns: isYoung ? 'ears_round' : 'curved',
      bodyW: 19,
      bodyH: 10,
      legH: 6,
      legW: 2,
      legColor: isBull ? '#4a3328' : '#e8e2d5',
      hoofColor: '#29221d',
      tailStyle: 'long',
      tailColor: isBull ? '#241812' : '#3b2b22',
      spots: isBull ? '#d9ccb2' : '#3b2b22',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: isBull ? 1.14 : 1.06,
    });
  } else if (kind === 'sheep') {
    const isRam = isMale && !isYoung;
    drawQuadrupedRig(ctx, {
      key: 'sheep',
      bodyMain: '#ebe6dc',
      bodyHi: '#ffffff',
      bodyShadow: '#c7c0b2',
      headMain: '#38322e',
      headHi: '#59504a',
      eye: '#f5efe4',
      hornColor: '#a8967d',
      horns: isRam ? 'curved' : 'ears_round',
      bodyW: 15,
      bodyH: 9,
      legH: 5,
      legW: 2,
      legColor: '#38322e',
      hoofColor: '#1e1a18',
      tailStyle: 'short',
      tailColor: '#ebe6dc',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: isRam ? 1.05 : 1,
    });
  } else if (kind === 'pig') {
    const isBreedingBoar = isMale && !isYoung;
    drawQuadrupedRig(ctx, {
      key: 'pig',
      bodyMain: isBreedingBoar ? '#d17c6f' : '#e89b8d',
      bodyHi: isBreedingBoar ? '#eba398' : '#f7bfb4',
      bodyShadow: '#bf7365',
      headMain: isBreedingBoar ? '#d17c6f' : '#e89b8d',
      headHi: isBreedingBoar ? '#eba398' : '#f7bfb4',
      eye: '#141013',
      horns: isBreedingBoar ? 'tusks' : 'ears_round',
      bodyW: 15,
      bodyH: 8,
      legH: 4,
      legW: 2,
      legColor: '#d98475',
      hoofColor: '#5c332b',
      tailStyle: 'curly',
      tailColor: '#d98475',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: isBreedingBoar ? 1.06 : 1,
    });
  } else if (kind === 'cat') {
    drawQuadrupedRig(ctx, {
      key: 'cat',
      bodyMain: '#c97d40',
      bodyHi: '#f0a663',
      bodyShadow: '#8c5124',
      belly: '#f5e6d3',
      headMain: '#c97d40',
      headHi: '#f0a663',
      eye: '#63e6be',
      horns: 'ears_pointed',
      bodyW: 11,
      bodyH: 6,
      legH: 4,
      legW: 1,
      legColor: '#b56d35',
      hoofColor: '#f5e6d3',
      tailStyle: 'long',
      tailColor: '#c97d40',
      walkPhase,
      moving,
      sleeping,
      scale: 0.9,
    });
  } else if (kind === 'rat') {
    drawQuadrupedRig(ctx, {
      key: 'rat',
      bodyMain: '#5c5863',
      bodyHi: '#85808f',
      bodyShadow: '#3c3942',
      headMain: '#5c5863',
      headHi: '#85808f',
      eye: '#e05545',
      horns: 'ears_round',
      bodyW: 9,
      bodyH: 4,
      legH: 2,
      legW: 1,
      legColor: '#4c4952',
      hoofColor: '#c98d8d',
      tailStyle: 'long',
      tailColor: '#c98d8d',
      walkPhase,
      moving,
      scale: 0.85,
    });
  } else if (kind === 'deer') {
    drawQuadrupedRig(ctx, {
      key: 'deer',
      bodyMain: '#9c6438',
      bodyHi: '#c48652',
      bodyShadow: '#694021',
      belly: '#e6d7c3',
      headMain: '#9c6438',
      headHi: '#c48652',
      eye: '#141013',
      hornColor: '#dfd3bc',
      horns: isYoung || an.sex === 'female' ? 'ears_pointed' : 'antlers',
      bodyW: 17,
      bodyH: 8,
      legH: 8,
      legW: 1,
      legColor: '#8c5830',
      hoofColor: '#241a14',
      tailStyle: 'cotton',
      tailColor: '#f5efe4',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: isMale && !isYoung ? 1.08 : 1.02,
    });
  } else if (kind === 'boar') {
    drawQuadrupedRig(ctx, {
      key: 'boar',
      bodyMain: '#4d352a',
      bodyHi: '#785545',
      bodyShadow: '#2e1f18',
      headMain: '#4d352a',
      headHi: '#785545',
      eye: '#e05545',
      horns: isYoung ? 'ears_round' : 'tusks',
      bodyW: 16,
      bodyH: 9,
      legH: 5,
      legW: 2,
      legColor: '#3d281f',
      hoofColor: '#1f1612',
      tailStyle: 'short',
      tailColor: '#2e1f18',
      stripe: '#2e1f18',
      walkPhase,
      moving,
      sleeping,
      headDip,
    });
  } else if (kind === 'wolf') {
    drawQuadrupedRig(ctx, {
      key: 'wolf',
      bodyMain: '#636a78',
      bodyHi: '#939cad',
      bodyShadow: '#3f444f',
      belly: '#cfd4de',
      headMain: '#636a78',
      headHi: '#939cad',
      eye: '#f7d66d',
      horns: 'ears_pointed',
      bodyW: 16,
      bodyH: 7,
      legH: 6,
      legW: 2,
      legColor: '#565c69',
      hoofColor: '#cfd4de',
      tailStyle: 'bushy',
      tailColor: '#565c69',
      walkPhase,
      moving,
      sleeping,
      headDip,
    });
  } else if (kind === 'bear') {
    drawQuadrupedRig(ctx, {
      key: 'bear',
      bodyMain: '#4d2e1b',
      bodyHi: '#784a2d',
      bodyShadow: '#2b180e',
      headMain: '#4d2e1b',
      headHi: '#784a2d',
      eye: '#141013',
      horns: 'ears_round',
      bodyW: 21,
      bodyH: 12,
      legH: 6,
      legW: 3,
      legColor: '#3d2314',
      hoofColor: '#21130b',
      tailStyle: 'short',
      tailColor: '#3d2314',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: 1.15,
    });
  } else if (kind === 'rabbit') {
    drawQuadrupedRig(ctx, {
      key: 'rabbit',
      bodyMain: '#a68c74',
      bodyHi: '#d1b79e',
      bodyShadow: '#735f4d',
      belly: '#f2ece1',
      headMain: '#a68c74',
      headHi: '#d1b79e',
      eye: '#a62b2b',
      earColor: '#d9b5b0',
      horns: 'ears_long',
      bodyW: 10,
      bodyH: 6,
      legH: 3,
      legW: 1,
      legColor: '#917862',
      hoofColor: '#d1b79e',
      tailStyle: 'cotton',
      tailColor: '#ffffff',
      walkPhase,
      moving,
      sleeping,
      headDip,
      scale: 0.85,
    });
  } else if (kind === 'goat') {
    drawQuadrupedRig(ctx, {
      key: 'goat',
      bodyMain: '#cfc9bc',
      bodyHi: '#f5efe4',
      bodyShadow: '#969084',
      headMain: '#c2bbb0',
      headHi: '#ede6d8',
      eye: '#f7d66d',
      hornColor: '#594a3c',
      horns: isYoung ? 'ears_pointed' : 'curved',
      bodyW: 15,
      bodyH: 8,
      legH: 6,
      legW: 2,
      legColor: '#969084',
      hoofColor: '#241f1c',
      tailStyle: 'short',
      tailColor: '#cfc9bc',
      walkPhase,
      moving,
      sleeping,
      headDip,
    });
  } else if (kind === 'mire_croc') {
    drawQuadrupedRig(ctx, {
      key: 'mire_croc',
      bodyMain: '#2d593a',
      bodyHi: '#4c875c',
      bodyShadow: '#1a3622',
      belly: '#96a874',
      headMain: '#2d593a',
      headHi: '#4c875c',
      eye: '#f7d66d',
      horns: 'snout_croc',
      bodyW: 20,
      bodyH: 6,
      legH: 3,
      legW: 2,
      legColor: '#254a30',
      hoofColor: '#d9ccb2',
      tailStyle: 'croc',
      tailColor: '#2d593a',
      stripe: '#1a3622',
      walkPhase,
      moving,
      sleeping,
      scale: 1.06,
    });
  }

  ctx.restore();
}


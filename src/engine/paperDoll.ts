import { ArmorDef, PaperDollView, PixelGrid16, RaceId, WeaponKind } from '../types/game';
import {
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
  | 'elder_crown';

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
  | 'ledger';

export interface PaperDollSpec {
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
  for (const c of grid) {
    if (!c) continue;
    const lum = luma(c);
    if (lum < 32) continue; // skip dark ink outlines
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  if (counts.size === 0) return { main: fallbackMain, hi: fallbackHi, trim: '#cfa16b' };
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const main = sorted[0] ?? fallbackMain;
  const brighter = sorted.find((c) => luma(c) > luma(main) + 18);
  const hi = brighter ?? shadeColor(main, 26);
  const trim = sorted.find((c) => c !== main && c !== hi && luma(c) > 130) ?? '#cfa16b';
  return { main, hi, trim };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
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
  const { heroGrid, race, armorSprites, armorDefs } = params;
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

  // Layer equipped Helm (inspects material + custom sprite palette)
  const helmGrid = armorSprites?.helm ?? armorDefs?.helm?.sprite;
  if (isValidSpriteGrid(helmGrid)) {
    const p = pickPaletteFromGrid(helmGrid, '#767185', '#b4b7c4');
    const isCrown = armorDefs?.helm?.id?.includes('crown') || luma(p.main) > 175 && p.main.toLowerCase() !== '#b4b7c4';
    spec.headgear = isCrown ? 'ember_crown' : 'steel_helm';
    spec.headgearMain = p.main;
    spec.headgearHi = p.hi;
    spec.headgearTrim = p.trim;
  }

  // Layer equipped Chest (chestplate + pauldrons + gauntlets/forearm vambraces)
  const chestGrid = armorSprites?.chest ?? armorDefs?.chest?.sprite;
  if (isValidSpriteGrid(chestGrid)) {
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
  if (isValidSpriteGrid(legsGrid)) {
    const p = pickPaletteFromGrid(legsGrid, '#4e5466', '#858ca6');
    spec.pantsMain = p.main;
    spec.pantsHi = p.hi;
  }

  // Layer equipped Boots / Shoes
  const bootsGrid = armorSprites?.boots ?? armorDefs?.boots?.sprite;
  if (isValidSpriteGrid(bootsGrid)) {
    const p = pickPaletteFromGrid(bootsGrid, '#59361e', '#8f5932');
    spec.bootMain = p.main;
    spec.bootHi = p.hi;
    spec.bootSole = shadeColor(p.main, -34);
  }

  // Layer equipped Belt
  const beltGrid = armorSprites?.belt ?? armorDefs?.belt?.sprite;
  if (isValidSpriteGrid(beltGrid)) {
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
  guardKind?: 'spearman' | 'archer';
  isElder?: boolean;
}): PaperDollSpec {
  const { id, name, spriteKey, occupation, guardKind, isElder } = params;
  const h = hashString(`${id}:${name}`);
  const skinTones = ['#e3bc96', '#d6a57c', '#c9936b', '#f0cfb0', '#b57b56'];
  const skin = skinTones[h % skinTones.length];
  const hairPalette = [
    ['#3b2316', '#693c21'],
    ['#1e1a21', '#3d3542'],
    ['#9c6137', '#cfa16b'],
    ['#8a3324', '#c25138'],
    ['#8d919e', '#c9cedb'],
  ];
  const [hair, hairHi] = hairPalette[(h >>> 3) % hairPalette.length];
  const hasBeard = ((h >>> 7) % 3) === 0;

  // Elder / Guildmaster
  if (isElder || spriteKey === 'guildmaster' || occupation === 'elder') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
      hair: '#c9cedb',
      hairHi: '#f2f0e8',
      beard: '#c9cedb',
      beardHi: '#f2f0e8',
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
    };
  }

  // Settlement / Town Guards
  if (occupation === 'guard' || spriteKey === 'guard_spearman' || spriteKey === 'guard_archer') {
    if (guardKind === 'archer' || spriteKey === 'guard_archer') {
      return {
        skin,
        skinShadow: shadeColor(skin, -26),
        skinHi: shadeColor(skin, 16),
        eye: '#1d3b2b',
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
      };
    }
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#262129',
      hair,
      hairHi,
      beard: hasBeard ? hair : undefined,
      beardHi: hasBeard ? hairHi : undefined,
      headgear: 'barbute_helm',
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
    };
  }

  // Colonist / Companion Vanguard
  if (spriteKey === 'vanguard') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#262129',
      hair,
      hairHi,
      headgear: 'steel_helm',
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
    };
  }

  // Ranger
  if (spriteKey === 'ranger') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#2f5e3e',
      hair,
      hairHi,
      headgear: 'ranger_hood',
      headgearMain: '#264a32',
      headgearHi: '#42734b',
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
    };
  }

  // Scholar / Acolyte
  if (occupation === 'scholar' || spriteKey === 'acolyte') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#63a6c9',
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
    };
  }

  // Farmer
  if (occupation === 'farmer' || spriteKey === 'farmer') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
      hair,
      hairHi,
      beard: (h % 2 === 0) ? hair : undefined,
      beardHi: (h % 2 === 0) ? hairHi : undefined,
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
    };
  }

  // Miner
  if (occupation === 'miner') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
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
    };
  }

  // Lumberjack
  if (occupation === 'lumberjack') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
      hair,
      hairHi,
      beard: hair,
      beardHi: hairHi,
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
    };
  }

  // Blacksmith / Miller / Artisan / Stablemaster
  if (occupation === 'blacksmith' || occupation === 'miller' || occupation === 'stablemaster' || spriteKey === 'artisan') {
    const isMiller = occupation === 'miller';
    const isStable = occupation === 'stablemaster';
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
      hair,
      hairHi,
      beard: isMiller ? undefined : hasBeard ? hair : undefined,
      beardHi: isMiller ? undefined : hasBeard ? hairHi : undefined,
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
      heldTool: occupation === 'blacksmith' ? 'hammer' : 'none',
    };
  }

  // Merchant
  if (occupation === 'merchant' || spriteKey === 'merchant') {
    return {
      skin,
      skinShadow: shadeColor(skin, -26),
      skinHi: shadeColor(skin, 16),
      eye: '#221c24',
      hair,
      hairHi,
      beard: (h % 3 !== 2) ? hair : undefined,
      beardHi: (h % 3 !== 2) ? hairHi : undefined,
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
    };
  }

  // Townsfolk / Villager fallback (varied tunic colors)
  const villagerTunics = [
    ['#3d5a45', '#5a8263'],
    ['#4f415e', '#736087'],
    ['#6e4a32', '#996b4b'],
    ['#38526e', '#567aa1'],
  ];
  const [vtMain, vtHi] = villagerTunics[(h >>> 5) % villagerTunics.length];
  return {
    skin,
    skinShadow: shadeColor(skin, -26),
    skinHi: shadeColor(skin, 16),
    eye: '#221c24',
    hair,
    hairHi,
    beard: hasBeard ? hair : undefined,
    beardHi: hasBeard ? hairHi : undefined,
    headgear: 'none',
    headgearMain: hair,
    headgearHi: hairHi,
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
  };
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

function getHeadCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const key = [
    'head',
    s.skin,
    s.eye,
    s.hair,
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
    // Base skull / jaw (x: 5..14, y: 5..15)
    for (let y = 5; y <= 14; y++) {
      const xMin = y === 5 || y === 14 ? 6 : 5;
      const xMax = y === 5 || y === 14 ? 14 : 15;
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
    // Subtle eyebrows
    px(8, 8, s.hair);
    px(9, 8, s.hair);
    px(12, 8, s.hair);
    px(13, 8, s.hair);

    // Hair base (top & back locks)
    if (s.headgear === 'none' || s.headgear === 'elf_circlet' || s.headgear === 'ember_crown' || s.headgear === 'elder_crown') {
      for (let x = 5; x <= 14; x++) {
        px(x, 4, ink);
        px(x, 5, s.hairHi);
        px(x, 6, s.hair);
      }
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

    // Beard (Dwarves, Elders, Townsfolk)
    if (s.beard) {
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
    } else if (s.headgear === 'steel_helm' || s.headgear === 'dwarf_helm' || s.headgear === 'barbute_helm') {
      for (let y = 2; y <= 7; y++) {
        const xl = y === 2 ? 6 : 4;
        const xr = y === 2 ? 14 : 16;
        for (let x = xl; x <= xr; x++) {
          const border = y === 2 || y === 7 || x === xl || x === xr;
          px(x, y, border ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      // Cheekplates & noseguard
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
    }
  });
}

function getFrontHeadCanvas(s: PaperDollSpec, helmOnly = false): HTMLCanvasElement {
  const key = [
    helmOnly ? 'fhead_helm' : 'fhead',
    s.skin,
    s.eye,
    s.hair,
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
    if (!helmOnly) {
      // Symmetrical skull / jaw (x: 5..14, y: 5..14)
      for (let y = 5; y <= 14; y++) {
        const xMin = y === 5 || y === 14 ? 6 : 5;
        const xMax = y === 5 || y === 14 ? 13 : 14;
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
      // Eyebrows
      px(7, 8, s.hair);
      px(8, 8, s.hair);
      px(11, 8, s.hair);
      px(12, 8, s.hair);

      // Symmetrical Hair
      if (
        s.headgear === 'none' ||
        s.headgear === 'elf_circlet' ||
        s.headgear === 'ember_crown' ||
        s.headgear === 'elder_crown'
      ) {
        for (let x = 5; x <= 14; x++) {
          px(x, 4, ink);
          px(x, 5, s.hairHi);
          px(x, 6, s.hair);
        }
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

      // Symmetrical Beard
      if (s.beard) {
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
    } else if (s.headgear === 'steel_helm' || s.headgear === 'dwarf_helm' || s.headgear === 'barbute_helm') {
      for (let y = 2; y <= 7; y++) {
        const xl = y === 2 ? 6 : 4;
        const xr = y === 2 ? 13 : 15;
        for (let x = xl; x <= xr; x++) {
          const border = y === 2 || y === 7 || x === xl || x === xr;
          px(x, y, border ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      for (let y = 7; y <= 12; y++) {
        px(4, y, ink);
        px(5, y, s.headgearMain);
        px(14, y, s.headgearMain);
        px(15, y, ink);
      }
      if (s.headgear === 'barbute_helm') {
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
    } else if (s.headgear === 'merchant_beret') {
      for (let y = 2; y <= 6; y++) {
        for (let x = 4; x <= 15; x++) {
          px(x, y, y === 2 || x === 4 || x === 15 ? ink : y <= 4 ? s.headgearHi : s.headgearMain);
        }
      }
      px(13, 1, '#fff4d6');
      px(14, 1, '#f7d66d');
      px(14, 2, '#f7d66d');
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
  const key = [
    'torso',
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

  // 18x15 torso & hips/belt canvas
  return makePartCanvas(key, 18, 15, (px) => {
    const ink = '#141013';
    const xL = s.stocky ? 2 : 3;
    const xR = s.stocky ? 15 : 14;

    // Collar & neck opening
    px(8, 0, ink);
    px(9, 0, ink);
    px(7, 1, s.chestTrim);
    px(8, 1, s.skinShadow);
    px(9, 1, s.skinShadow);
    px(10, 1, s.chestTrim);

    // Chest torso block (y: 2..11)
    for (let y = 2; y <= 11; y++) {
      const inset = y >= 9 && s.bodyStyle !== 'robe' ? 1 : 0;
      for (let x = xL + inset; x <= xR - inset; x++) {
        const border = x === xL + inset || x === xR - inset || y === 11;
        if (border) {
          px(x, y, ink);
        } else if (x <= xL + inset + 2) {
          px(x, y, s.chestShadow);
        } else if (x >= 9 && y <= 6) {
          px(x, y, s.chestHi);
        } else {
          px(x, y, s.chestMain);
        }
      }
    }

    // Style-specific details (chest plate ribs, tabard cross, apron straps, doublet buttons, overalls)
    if (s.bodyStyle === 'plate') {
      for (let x = 6; x <= 11; x++) px(x, 4, s.chestHi);
      px(8, 5, s.chestTrim);
      px(9, 5, s.chestTrim);
      px(8, 6, s.chestTrim);
      px(9, 6, s.chestTrim);
    } else if (s.bodyStyle === 'tabard' || s.bodyStyle === 'doublet') {
      for (let y = 2; y <= 10; y++) {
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
      for (let y = 10; y <= 13; y++) {
        for (let x = 5; x <= 12; x++) {
          px(x, y, y === 13 || x === 5 || x === 12 ? ink : s.chestMain);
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
      for (let y = 2; y <= 13; y++) {
        px(8, y, s.chestTrim);
        px(9, y, s.chestTrim);
      }
    }

    // Heavy Belt & Brass/Steel Buckle (y: 9..11)
    const beltCol = s.beltMain || '#59361e';
    const beltDark = shadeColor(beltCol, -22);
    const buckleCol = s.beltBuckle || '#fff3a1';
    for (let x = xL + 1; x <= xR - 1; x++) {
      px(x, 9, beltDark);
      px(x, 10, beltCol);
    }
    px(8, 9, s.chestTrim);
    px(9, 9, buckleCol);
    px(8, 10, s.chestTrim);
    px(9, 10, s.chestTrim);

    // Shoulder Pauldrons if armored
    if (s.pauldrons) {
      for (let y = 1; y <= 4; y++) {
        for (const px0 of [xL - 1, xR - 1]) {
          px(px0, y, ink);
          px(px0 + 1, y, y === 1 ? ink : s.pauldrons.hi);
          px(px0 + 2, y, y === 1 || y === 4 ? ink : s.pauldrons.main);
        }
      }
    }
  });
}

function getArmCanvas(s: PaperDollSpec, isFront: boolean): HTMLCanvasElement {
  const key = [
    'arm',
    isFront ? 'F' : 'B',
    s.sleeveMain,
    s.sleeveHi,
    s.forearmColor,
    s.forearmHi,
    s.gloveColor,
  ].join('|');

  // 8x14 articulated upper arm + angled forearm + hand (pivot at (4, 2))
  return makePartCanvas(key, 8, 14, (px) => {
    const ink = '#141013';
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
  const key = [
    'leg',
    s.pantsMain,
    s.pantsHi,
    s.bootMain,
    s.bootHi,
    s.bootSole,
  ].join('|');

  // 8x14 articulated leg: thigh/trouser (0..5), knee (5..6), greave/cuff (6..8), detailed boot (8..13)
  return makePartCanvas(key, 8, 14, (px) => {
    const ink = '#141013';
    // Thigh & Knee (x: 1..5, y: 0..7)
    for (let y = 0; y <= 7; y++) {
      for (let x = 1; x <= 5; x++) {
        const edge = x === 1 || x === 5;
        if (edge) px(x, y, ink);
        else if (y === 5) px(x, y, shadeColor(s.pantsMain, -16)); // knee crease
        else px(x, y, x === 3 || x === 4 ? s.pantsHi : s.pantsMain);
      }
    }
    // Boot Cuff & Ankle (y: 7..9)
    for (let x = 1; x <= 5; x++) {
      px(x, 7, x === 1 || x === 5 ? ink : s.bootHi);
      px(x, 8, x === 1 || x === 5 ? ink : s.bootMain);
    }
    px(4, 8, '#cfa16b'); // boot buckle glint!

    // Detailed Boot Shaft, Vamp & Toe Cap extending +1px forward (y: 9..13, x: 1..6)
    for (let y = 9; y <= 13; y++) {
      const xEnd = y >= 11 ? 6 : 5;
      for (let x = 1; x <= xEnd; x++) {
        const edge = x === 1 || x === xEnd || y === 13;
        if (y === 13) px(x, y, s.bootSole);
        else if (edge) px(x, y, ink);
        else if (y === 11 && x >= 3) px(x, y, s.bootHi); // rounded boot toe highlight
        else px(x, y, x === 2 ? s.bootMain : s.bootHi);
      }
    }
  });
}

function getFrontLegCanvas(s: PaperDollSpec): HTMLCanvasElement {
  const key = [
    'fleg',
    s.pantsMain,
    s.pantsHi,
    s.bootMain,
    s.bootHi,
    s.bootSole,
  ].join('|');

  // 7x14 straight front-facing leg & symmetrical boot
  return makePartCanvas(key, 7, 14, (px) => {
    const ink = '#141013';
    for (let y = 0; y <= 6; y++) {
      for (let x = 1; x <= 5; x++) {
        const edge = x === 1 || x === 5;
        if (edge) px(x, y, ink);
        else if (y === 5) px(x, y, shadeColor(s.pantsMain, -16));
        else px(x, y, x === 2 || x === 3 ? s.pantsHi : s.pantsMain);
      }
    }
    for (let x = 1; x <= 5; x++) {
      px(x, 7, x === 1 || x === 5 ? ink : s.bootHi);
      px(x, 8, x === 1 || x === 5 ? ink : s.bootMain);
    }
    px(3, 8, '#cfa16b');
    for (let y = 9; y <= 13; y++) {
      for (let x = 1; x <= 5; x++) {
        const edge = x === 1 || x === 5 || y === 13;
        if (y === 13) px(x, y, s.bootSole);
        else if (edge) px(x, y, ink);
        else if (y === 11 && (x === 2 || x === 3)) px(x, y, s.bootHi);
        else px(x, y, x === 4 ? s.bootMain : s.bootHi);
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
  scale?: number;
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
  const hasHelm =
    (opts.armorSprites?.helm && isValidSpriteGrid(opts.armorSprites.helm)) ||
    Boolean(opts.armorDefs?.helm && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.helm.id));
  const hasChest =
    (opts.armorSprites?.chest && isValidSpriteGrid(opts.armorSprites.chest)) ||
    Boolean(opts.armorDefs?.chest && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.chest.id));
  const hasLegs =
    (opts.armorSprites?.legs && isValidSpriteGrid(opts.armorSprites.legs)) ||
    Boolean(opts.armorDefs?.legs && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.legs.id));
  const hasBoots =
    (opts.armorSprites?.boots && isValidSpriteGrid(opts.armorSprites.boots)) ||
    Boolean(opts.armorDefs?.boots && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.boots.id));
  const hasBelt =
    (opts.armorSprites?.belt && isValidSpriteGrid(opts.armorSprites.belt)) ||
    Boolean(opts.armorDefs?.belt && !STARTER_BASE_ARMOR_IDS.has(opts.armorDefs.belt.id));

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
    } else if (opts.mounted) {
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -2, -2 + sy, 8, sh);
    } else {
      const offB = moving ? Math.round(-stride * 2.0) : 0;
      const offA = moving ? Math.round(stride * 2.0) : 0;
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -1 + offB, -1 + sy - Math.round(liftB), 8, sh);
      ctx.drawImage(legCanvas, 0, sy, 8, sh, -6 + offA, -1 + sy - Math.round(liftA), 8, sh);
    }
  }

  if (hasChest) {
    const torsoCanvas = getTorsoCanvas(spec);
    ctx.drawImage(torsoCanvas, -9, -13 - bob);
  } else if (hasBelt) {
    const torsoCanvas = getTorsoCanvas(spec);
    ctx.drawImage(torsoCanvas, 3, 9, 12, 3, -6, -4 - bob, 12, 3);
  }

  if (hasHelm) {
    const helmOverlay =
      view === 'center' ? getFrontHeadCanvas(spec, true) : getProfileHelmOverlayCanvas(spec);
    ctx.drawImage(helmOverlay, -10, -27 - bob);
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

/**
 * Draws an articulated multi-part pixel-art Paper Doll centered horizontally at (0,0)
 * with feet landing near y = +12 and top of head around y = -26.
 */
export function drawPaperDoll(
  ctx: CanvasRenderingContext2D,
  spec: PaperDollSpec,
  opts: DrawPaperDollOptions = {}
) {
  const view: PaperDollView = opts.view ?? 'right';
  const walkPhase = opts.walkPhase ?? 0;
  const moving = opts.isMoving ?? walkPhase > 0.001;
  const stride = moving ? Math.sin(walkPhase * 11) : 0;
  const liftA = moving ? Math.max(0, Math.cos(walkPhase * 11)) * 2.1 : 0;
  const liftB = moving ? Math.max(0, -Math.cos(walkPhase * 11)) * 2.1 : 0;
  const bodyBob = moving ? Math.abs(Math.cos(walkPhase * 11)) * 1.1 : 0;
  const scale = opts.scale ?? 1;
  const bob = Math.round(bodyBob);

  ctx.save();
  ctx.scale(scale, scale);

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

  // Procedural Center (Front-Facing Symmetrical) Paper Doll
  if (view === 'center') {
    const headCanvas = getFrontHeadCanvas(spec, false);
    const torsoCanvas = getTorsoCanvas(spec);
    const armCanvas = getArmCanvas(spec, true);
    const legCanvas = getFrontLegCanvas(spec);

    if (spec.cloakColor) {
      ctx.fillStyle = '#141013';
      ctx.fillRect(-9, -11 - bob, 18, 19);
      ctx.fillStyle = spec.cloakColor;
      ctx.fillRect(-8, -10 - bob, 16, 17);
      if (spec.cloakHi) {
        ctx.fillStyle = spec.cloakHi;
        ctx.fillRect(-7, -9 - bob, 3, 14);
        ctx.fillRect(4, -9 - bob, 3, 14);
      }
    }
    if (spec.quiver) {
      ctx.fillStyle = '#472c18';
      ctx.fillRect(4, -17 - bob, 4, 8);
      ctx.fillStyle = '#e8e6e1';
      ctx.fillRect(5, -20 - bob, 2, 3);
    }

    // Symmetrical Legs & Boots
    if (opts.mounted) {
      ctx.drawImage(legCanvas, -6, -2);
      ctx.drawImage(legCanvas, 0, -2);
    } else {
      ctx.drawImage(legCanvas, -6, -1 - Math.round(liftA));
      ctx.drawImage(legCanvas, 0, -1 - Math.round(liftB));
    }

    // Left Arm (Character's Right Arm -> Screen Left) & Main Weapon
    const swingAngle =
      opts.swingTimer && opts.swingTimer > 0
        ? -0.8 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.7
        : stride * 0.22;
    ctx.save();
    ctx.translate(-8, -11 - bob);
    ctx.rotate(swingAngle);
    ctx.scale(-1, 1);
    ctx.drawImage(armCanvas, -4, -1);
    ctx.restore();

    // Right Arm (Character's Left Arm -> Screen Right) & Offhand/Shield
    const hasOffhandWeapon = isValidSpriteGrid(opts.offhandWeaponSprite);
    const offhandAngle =
      hasOffhandWeapon && opts.swingTimer && opts.swingTimer > 0
        ? 0.7 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.4
        : -stride * 0.22;
    ctx.save();
    ctx.translate(7, -11 - bob);
    ctx.rotate(offhandAngle);
    ctx.drawImage(armCanvas, -4, -1);
    ctx.restore();

    // Torso & Belt
    ctx.drawImage(torsoCanvas, -9, -13 - bob);

    // Front-Facing Head
    ctx.drawImage(headCanvas, -10, -27 - bob);

    // Held Tool or Weapon/Shield on Center View
    if (spec.heldTool && spec.heldTool !== 'none') {
      drawHeldToolInHand(ctx, spec.heldTool, -9, -2 - bob, opts.swingTimer ?? 0);
    } else {
      drawCustomDollWeaponsAndShield(ctx, opts, 'center', bob, stride);
    }

    ctx.restore();
    return;
  }

  // Procedural Left (mirrored 3/4) or Right (standard 3/4)
  if (view === 'left') {
    ctx.scale(-1, 1);
  }

  const headCanvas = getHeadCanvas(spec);
  const torsoCanvas = getTorsoCanvas(spec);
  const backArmCanvas = getArmCanvas(spec, false);
  const frontArmCanvas = getArmCanvas(spec, true);
  const legCanvas = getLegCanvas(spec);

  // 1. Back Cloak or Quiver (behind body)
  if (spec.cloakColor) {
    ctx.fillStyle = '#141013';
    ctx.fillRect(-10, -12 - bob, 11, 20);
    ctx.fillStyle = spec.cloakColor;
    ctx.fillRect(-9, -11 - bob, 9, 18);
    if (spec.cloakHi) {
      ctx.fillStyle = spec.cloakHi;
      ctx.fillRect(-8, -10 - bob, 3, 15);
    }
  }
  if (spec.quiver) {
    ctx.fillStyle = '#472c18';
    ctx.fillRect(-10, -15 - bob, 4, 11);
    ctx.fillStyle = '#e8e6e1';
    ctx.fillRect(-10, -18 - bob, 2, 3);
    ctx.fillStyle = '#e05545';
    ctx.fillRect(-8, -17 - bob, 2, 2);
  }

  // 2. Back Arm (upper arm + forearm + hand) & Optional Dual-Wield Offhand Weapon
  const hasOffhandWeapon = isValidSpriteGrid(opts.offhandWeaponSprite);
  ctx.save();
  ctx.translate(4, -11 - bob);
  const offhandAngle =
    hasOffhandWeapon && opts.swingTimer && opts.swingTimer > 0
      ? 0.75 - (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.65
      : -stride * 0.35;
  ctx.rotate(offhandAngle);
  if (hasOffhandWeapon && (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0)) {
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
  } else {
    ctx.save();
    ctx.translate(2, -1);
    ctx.translate(Math.round(-stride * 2.4), -Math.round(liftB));
    ctx.drawImage(legCanvas, -3, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(-3, -1);
    ctx.translate(Math.round(stride * 2.4), -Math.round(liftA));
    ctx.drawImage(legCanvas, -3, 0);
    ctx.restore();
  }

  // 4. Torso / Chestpiece / Belt
  ctx.drawImage(torsoCanvas, -9, -13 - bob);

  // 5. Head / Face / Eyes / Hair / Helm
  ctx.drawImage(headCanvas, -10, -27 - bob);

  // 6. Front Arm (shoulder + upper arm + sculpted forearm/bracer + hand) & Held Gear
  ctx.save();
  ctx.translate(-5, -11 - bob);
  const swingAngle =
    opts.swingTimer && opts.swingTimer > 0
      ? -0.9 + (1 - opts.swingTimer / Math.max(0.05, opts.swingDuration ?? 0.25)) * 1.9
      : stride * 0.42;
  ctx.rotate(swingAngle);
  ctx.drawImage(frontArmCanvas, -4, -1);

  if (spec.heldTool && spec.heldTool !== 'none') {
    drawHeldToolInHand(ctx, spec.heldTool, 2, 10, opts.swingTimer ?? 0);
  } else if (opts.showWeaponsInSwing || !opts.swingTimer || opts.swingTimer <= 0) {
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
  if ((!opts.blocking || opts.showWeaponsInSwing) && isValidSpriteGrid(opts.shieldSprite)) {
    const sCanvas = getSpriteCanvas(opts.shieldSprite);
    if (opts.blocking) {
      ctx.drawImage(sCanvas, 0, -14 - bob, 13, 13);
    } else {
      ctx.drawImage(sCanvas, 3, -9 - bob, 11, 11);
    }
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
  drawPaperDoll(ctx, spec, { view });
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

import { PixelGrid16 } from '../types/game';

export const PAPER_DOLL_W = 32;
export const PAPER_DOLL_H = 40;
export const PAPER_DOLL_LEN = PAPER_DOLL_W * PAPER_DOLL_H;

/**
 * Checks whether a pixel grid is a valid 16x16 (256) or 32x32 (1024) sprite.
 */
export function isValidSpriteGrid(grid?: string[] | null): grid is PixelGrid16 {
  return Array.isArray(grid) && (grid.length === 256 || grid.length === 1024);
}

/**
 * Checks whether a pixel grid is a valid 32x40 (1280) Paper-Doll view sprite.
 */
export function isValidDollViewGrid(grid?: string[] | null): grid is PixelGrid16 {
  return Array.isArray(grid) && grid.length === PAPER_DOLL_LEN;
}

/**
 * Parses a 16-row ASCII art grid into a 256-length PixelGrid16 array.
 */
export function parseSprite16(rows: string[], palette: Record<string, string>): PixelGrid16 {
  const out: string[] = new Array(256).fill('');
  for (let y = 0; y < 16; y++) {
    const row = rows[y] || '';
    for (let x = 0; x < 16; x++) {
      const ch = row[x] || '.';
      out[y * 16 + x] = ch === '.' ? '' : palette[ch] || '';
    }
  }
  return out;
}

/**
 * Parses a 32-row x 32-col ASCII art grid into a 1024-length quartered-pixel array.
 */
export function parseSprite32(rows: string[], palette: Record<string, string>): PixelGrid16 {
  const out: string[] = new Array(1024).fill('');
  for (let y = 0; y < 32; y++) {
    const row = rows[y] || '';
    for (let x = 0; x < 32; x++) {
      const ch = row[x] || '.';
      out[y * 32 + x] = ch === '.' ? '' : palette[ch] || '';
    }
  }
  return out;
}

function shadeHex(hex: string, delta: number): string {
  if (!hex || hex[0] !== '#' || (hex.length !== 7 && hex.length !== 4)) return hex;
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = Math.max(0, Math.min(255, parseInt(full.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(full.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(full.slice(5, 7), 16) + delta));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function isDarkInk(hex: string): boolean {
  if (!hex || hex[0] !== '#' || hex.length < 7) return false;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return r + g + b < 95;
}

/**
 * Refines a 16x16 sprite into a crisp 32x32 sprite using EPX curve smoothing
 * and 1px top-left specular / bottom-right ambient bevel shading.
 */
export function upgradeGrid16To32(grid16: PixelGrid16): PixelGrid16 {
  if (grid16.length === 1024) return [...grid16];
  const out: string[] = new Array(1024).fill('');
  const get = (x: number, y: number): string => {
    if (x < 0 || y < 0 || x >= 16 || y >= 16) return '';
    return grid16[y * 16 + x] || '';
  };

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const p = get(x, y);
      const a = get(x, y - 1);
      const b = get(x + 1, y);
      const c = get(x - 1, y);
      const d = get(x, y + 1);

      let p1 = p;
      let p2 = p;
      let p3 = p;
      let p4 = p;

      if (c === a && c !== d && a !== b) p1 = a;
      if (a === b && a !== c && b !== d) p2 = b;
      if (d === c && d !== b && c !== a) p3 = c;
      if (b === d && b !== a && d !== c) p4 = d;

      // Directional 4-subpixel inner bevel shading & subtle interior micro-grain
      if (p && !isDarkInk(p)) {
        const topEdge = !a || isDarkInk(a);
        const leftEdge = !c || isDarkInk(c);
        const rightEdge = !b || isDarkInk(b);
        const bottomEdge = !d || isDarkInk(d);

        if (p1 === p) {
          if (topEdge && leftEdge) p1 = shadeHex(p, 24);
          else if (topEdge) p1 = shadeHex(p, 16);
          else if (leftEdge) p1 = shadeHex(p, 12);
          else if (a && a !== p && !isDarkInk(a)) p1 = shadeHex(p, 6);
        }
        if (p2 === p) {
          if (topEdge && rightEdge) p2 = shadeHex(p, 4);
          else if (topEdge) p2 = shadeHex(p, 10);
          else if (rightEdge) p2 = shadeHex(p, -10);
        }
        if (p3 === p) {
          if (bottomEdge && leftEdge) p3 = shadeHex(p, -6);
          else if (leftEdge) p3 = shadeHex(p, 6);
          else if (bottomEdge) p3 = shadeHex(p, -12);
        }
        if (p4 === p) {
          if (bottomEdge && rightEdge) p4 = shadeHex(p, -26);
          else if (bottomEdge) p4 = shadeHex(p, -18);
          else if (rightEdge) p4 = shadeHex(p, -14);
          else if (((x + y) & 1) === 1 && a === p && b === p && c === p && d === p) {
            p4 = shadeHex(p, -5);
          }
        }
      }

      const ox = x * 2;
      const oy = y * 2;
      out[oy * 32 + ox] = p1;
      out[oy * 32 + ox + 1] = p2;
      out[(oy + 1) * 32 + ox] = p3;
      out[(oy + 1) * 32 + ox + 1] = p4;
    }
  }
  return out;
}

// Curated dark medieval fantasy 24-color master palette for the Pixel Studio & Sprites
export const MASTER_PALETTE: string[] = [
  '#141013', // Deep outline ink
  '#262129', // Charcoal shadow
  '#453e4f', // Slate steel dark
  '#767185', // Steel mid
  '#b4b7c4', // Steel highlight
  '#e8e6e1', // Bone / Specular white
  '#3b2316', // Dark oak
  '#693c21', // Timber mid
  '#9c6137', // Warm leather / wood
  '#cfa16b', // Gold / straw highlight
  '#5e1d1d', // Dried blood / crimson dark
  '#a62b2b', // Crimson mid
  '#e05545', // Ember red
  '#f29d38', // Torch amber
  '#f7d66d', // Hearth flame gold
  '#1d3b2b', // Pine shadow
  '#2f5e3e', // Moss green
  '#598c4e', // Meadow leaf
  '#1b334d', // Abyss blue
  '#2d5980', // Steel frost
  '#63a6c9', // Ice / mana cyan
  '#38224a', // Shadow amethyst
  '#6b3e82', // Arcane violet
  '#b678db', // Soul shard glow
];

// Default Isekai Traveler Hero (32x32 detailed hooded ranger-knight)
export const DEFAULT_HERO_SPRITE: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooHHHHhhHHHHoo.........',
    '........oHHHhhhhhhhhHHHo........',
    '.......oHHhhHHHHHHHHhhHHo.......',
    '......oHHhHHhhhhhhhhHHhHHo......',
    '.....oHHhHooooooooooooHhHHo.....',
    '.....oHHoSSssSSSSSSSSsSoHHo.....',
    '....oHHoSsSSSSSSSSSSSSSSoHHo....',
    '....oHoSSSWEEoSSSSoEEWSSSoHo....',
    '....oHoSSSWEeoSSSSoeEWSSSoHo....',
    '.....ooSSSSSSssSSssSSSSSSoo.....',
    '......oSSSSSSsSSsSSSSSSSSo......',
    '......ooSSSSSSSSSSSSSSSSoo......',
    '.....ooCCcSSsSSSSSSsSScCCoo.....',
    '....oCCCccCooooooooooCccCCCo....',
    '...oCCcCCcAAAaaAAaaAAAcCCcCCo...',
    '..oCCcCCcAAaaAAAAAAaaAAcCCcCCo..',
    '..oCcCCcAAAaaAAggAAaaAAAcCCcCo..',
    '..oCcCCcAAbbAGGggGGAbbAAcCCcCo..',
    '..oSSSooAAAbbBBBBBBbbAAAooSSSo..',
    '..oSSSooAAAAaAAggAAaAAAAooSSSo..',
    '...ooo.oAAAAaAAAAAAaAAAAo.ooo...',
    '.......oAAAaAAaaaaAAaAAAo.......',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
  ],
  {
    o: '#141013',
    H: '#4a2525',
    h: '#7a3535',
    S: '#dfb893',
    s: '#c4966e',
    W: '#f2efe4',
    E: '#221c24',
    e: '#455066',
    C: '#323a47',
    c: '#515d70',
    A: '#5f6775',
    a: '#8891a3',
    b: '#cfa16b',
    g: '#f7d66d',
    B: '#473023',
    D: '#2b1c14',
    d: '#4d3224',
  }
);

// Colonist Archetype Sprites (32x32)
export const SPRITE_VANGUARD: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooMMMMmmMMMMoo.........',
    '........oMMMmmmmmmmmMMMo........',
    '.......oMMmmMMMMMMMMmmMMo.......',
    '......oMMmMMmmmmmmmmMMmMMo......',
    '......oMMooooooooooooooMMo......',
    '......oMMoSSSSSSSSSSSSoMMo......',
    '.....oMMoSSSWEEooEEWSSSoMMo.....',
    '.....oMMoSSSWEeooeeWSSSoMMo.....',
    '......oMoSSSSSsSSsSSSSSoMo......',
    '......oMMoSSSSSSSSSSSSoMMo......',
    '.....ooCCoMMMMmmmmMMMMoCCoo.....',
    '...ooCCCCmMMMMMMMMMMMMmCCCCoo...',
    '..oCCCccCmMMmMMMMMMmMMmcCcCCCo..',
    '..oCCcCCmmMMggggggggMMmmCCcCCo..',
    '..oCcCCCmMMmgGGGGGGgmMMmCCCcCo..',
    '..oMMMMMmMMMggBBBBggMMMmMMMMMo..',
    '..oMMmmMmMMMMBBBBBBMMMMmMmmMMo..',
    '...ooSSSoMMmMMMMMMMMmMMoSSSoo...',
    '....oooo.oMMmMMMMMMmMMo.oooo....',
    '.........oBBBBBBBBBBBBo.........',
    '........ooBBbBBggBBbBBoo........',
    '........oMMmooooooooomMo........',
    '........oMMmMo....oMmMMo........',
    '........oMMmMo....oMmMMo........',
    '........oMMmMo....oMmMMo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    M: '#767185',
    m: '#b4b7c4',
    S: '#cfa682',
    W: '#f2efe4',
    E: '#141013',
    e: '#453e4f',
    C: '#453e4f',
    c: '#5c556b',
    g: '#cfa16b',
    G: '#f7d66d',
    B: '#59331e',
    b: '#8a522e',
    D: '#2e262b',
    d: '#4b4047',
  }
);

export const SPRITE_RANGER: PixelGrid16 = parseSprite32(
  [
    '..........oooooooooooo..........',
    '........ooGGGGggggGGGGoo........',
    '.......oGGGggggggggggGGGo.......',
    '......oGGgGGGGggggGGGGgGGo......',
    '.....oGGgGooooooooooooGgGGo.....',
    '.....oGGoSSssSSSSSSssSSoGGo.....',
    '....oGGoSSSWEEoSSoEEWSSSoGGo....',
    '....oGoSSSSWEeoSSoeEWSSSSoGo....',
    '.....ooSSSSSSssSSssSSSSSSoo.....',
    '......oSSSSSSSSSSSSSSSSSSo......',
    '.....ooGGGGGGooooooGGGGGGoo.....',
    '....oGGGggGLLLLLLlLLLGggGGGo....',
    '...oGGgGGLLllLLLLLLllLLGGgGGo...',
    '..oGGgGGLllLLbbggbbLLllLGgGGGo..',
    '..oGgGGoLLLbbBGGGGbbbLLLoGgGGo..',
    '..oSSSooLLLLLbbbbbbLLLLLooSSSo..',
    '...ooo.oLLlLLLLbbLLLLlLLo.ooo...',
    '.......oLLlLLLLLLLLLLlLLo.......',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    G: '#264a32',
    g: '#42734b',
    S: '#dbb38c',
    s: '#b88c65',
    W: '#f2efe4',
    E: '#141013',
    e: '#2f5e3e',
    L: '#693c21',
    l: '#8a522e',
    b: '#9c6137',
    B: '#3b2316',
    D: '#241710',
    d: '#473023',
  }
);

export const SPRITE_ACOLYTE: PixelGrid16 = parseSprite32(
  [
    '............oooooooo............',
    '..........ooVVVVvvVVoo..........',
    '.........oVVVvvvvvvVVVo.........',
    '........oVVvVVVVVVVVvVVo........',
    '.......oVVvVooooooooVvVVo.......',
    '......oVVoSSssSSSSssSSoVVo......',
    '.....oVVoSSSWEEoSSoEEWSSoVVo....',
    '.....oVoSSSSWCEoSSoECWSSSoVo....',
    '......ooSSSSSSssssSSSSSSoo......',
    '.......oSSSSSSSSSSSSSSSSo.......',
    '......ooVVVVVVooooVVVVVVoo......',
    '....ooVVVvPPPPppppPPPPvVVVoo....',
    '...oVVVvPPppPPPPPPPPppPPvVVVo...',
    '..oVVvPPpPPggGGGGGGggPPpPPvVVo..',
    '..oVvPPppPPGggWWWWggGPPppPPvVo..',
    '..oSSSooPPPggggggggggPPPooSSSo..',
    '...ooo.oPPPPpPPggPPpPPPPo.ooo...',
    '.......oPPPPpPPPPPPpPPPPo.......',
    '......oPPPPPpPPPPPPpPPPPPo......',
    '......oPPPPpPPPPPPPPpPPPPo......',
    '......oPPPPoPPPPPPPPoPPPPo......',
    '......oPPPPoPPooooPPoPPPPo......',
    '......oPPooPPo....oPPooPPo......',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    V: '#38224a',
    v: '#6b3e82',
    P: '#4d2b66',
    p: '#7c4ba1',
    g: '#cfa16b',
    G: '#f7d66d',
    W: '#fff4d6',
    S: '#d9b28c',
    s: '#b88c65',
    E: '#244f73',
    C: '#63a6c9',
    D: '#241729',
    d: '#3e2947',
  }
);

export const SPRITE_ARTISAN: PixelGrid16 = parseSprite32(
  [
    '.........oooooooooooooo.........',
    '.......ooBBBBbbbbbbBBBBoo.......',
    '......oBBBbbbbbbbbbbbbBBBo......',
    '......oBBooooooooooooooBBo......',
    '......oBoSSSSssSSSSssSSoBo......',
    '.....oBoSSSWEEoSSoEEWSSSoBo.....',
    '.....oBoSSSWEEoSSoEEWSSSoBo.....',
    '......ooSSSSSSssssSSSSSSoo......',
    '.......oSSSSSSbbbbSSSSSSo.......',
    '......ooAAAAAAooooAAAAAAoo......',
    '....ooAAaWWLLLLLLlLLWWaAAAoo....',
    '...oAAAaWWLLllLLLLllLLWWaAAAo...',
    '..oAAaAAWLLllbbggbbllLLWAAaAAo..',
    '..oAaAAAWLLbbbbggbbbbLLWAAAaAo..',
    '..oSSSooWLLLLbbbbbbLLLLWooSSSo..',
    '...ooo.oLLLLlLLLLLLlLLLLo.ooo...',
    '.......oLLLLlLLLLLLlLLLLo.......',
    '.......ooCCCCoo..ooCCCCoo.......',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    B: '#693c21',
    b: '#9c6137',
    S: '#d9b28c',
    s: '#b88c65',
    W: '#e8e6e1',
    E: '#141013',
    A: '#c9c2b2',
    a: '#ded8c8',
    L: '#59331e',
    l: '#7a472a',
    g: '#cfa16b',
    C: '#3c4654',
    c: '#596578',
    D: '#2b1c14',
    d: '#473023',
  }
);

export const SPRITE_FARMER: PixelGrid16 = parseSprite32(
  [
    '.........oooooooooooooo.........',
    '.......ooYYYYyyyyyyYYYYoo.......',
    '......oYYYyyyyyyyyyyyyYYYo......',
    '....ooYYYYYyyyyyyyyyyYYYYYoo....',
    '..ooYYYYyyyyyyyyyyyyyyyyYYYYoo..',
    '.oYYYYooooooooooooooooooooYYYYo.',
    '..ooooSSSSSSSSSSSSSSSSSSSSoooo..',
    '.....oSSSWEEoSSoEEWSSSo.........',
    '.....oSSSWEEoSSoEEWSSSo.........',
    '......oSSSSSSssssSSSSSo.........',
    '......oSSbbbbbbbbbbSSSo.........',
    '.....ooGGGGGGooooooGGGGoo.......',
    '...ooGGGGggLLLLLLllLLGGGGoo.....',
    '..oGGGgGGLLllbbggbbllLLGGgGo....',
    '..oGgGGoLLLbbbbggbbbbLLLoGgo....',
    '..oSSSooLLLLLLLLLLLLLLLLooSSo...',
    '...ooo.oLLLLlLLLLLLlLLLLo.oo....',
    '.......oLLLLlLLLLLLlLLLLo.......',
    '.......ooCCCCoo..ooCCCCoo.......',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    Y: '#b88642',
    y: '#f7d66d',
    S: '#d9b28c',
    s: '#b88c65',
    W: '#f2efe4',
    E: '#141013',
    b: '#8a522e',
    G: '#3f6e34',
    g: '#629c52',
    L: '#4a3222',
    l: '#694632',
    C: '#3c4654',
    c: '#596578',
    D: '#24140c',
    d: '#473023',
  }
);

export const SPRITE_FISHERMAN: PixelGrid16 = SPRITE_FARMER.map((color, index) => {
  const x = index % 32;
  const y = Math.floor(index / 32);
  if (x === 27 && y >= 3 && y <= 16) return '#693c21';
  if (x === 28 && y >= 2 && y <= 5) return '#9c6137';
  if (color === '#b88642') return '#2d5980';
  if (color === '#f7d66d') return '#63a6c9';
  if (color === '#3f6e34') return '#1b334d';
  if (color === '#629c52') return '#2d5980';
  return color;
});

export const SPRITE_MERCHANT: PixelGrid16 = parseSprite32(
  [
    '........oooooooooooooooo........',
    '......ooGGGGggggggggGGGGoo......',
    '.....oGGGggggggggggggggGGGo.....',
    '......oooMMMMMMMMMMMMMMooo......',
    '......oMMoSSSSSSSSSSSSoMMo......',
    '.....oMMoSSSWEEoSSoEEWSSoMMo....',
    '.....oMoSSSSWEEoSSoEEWSSSoMo....',
    '......ooSSSSSSbbbbSSSSSSoo......',
    '.......oSSSSbbbbbbbbSSSSo.......',
    '.....ooMMMMMMMMooMMMMMMMMoo.....',
    '...ooPPmMMMMMMMMMMMMMMMMmPPoo...',
    '..oPPPpmMMmmggggggggmmMMmpPPPo..',
    '..oPPpPmMMmgGGGGGGGGgmMMmPpPPo..',
    '..oPPoMMMMMMggggggggMMMMMMoSSo..',
    '...ooBBBBBBBBoo..ooBBBBBBBBoo...',
    '....oBBBBbBBBoo..ooBBBbBBBBo....',
    '.......oCCcCCoo..ooCCcCCo.......',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '........oCCcCo....oCcCCo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    G: '#5e1d1d',
    g: '#a62b2b',
    M: '#3c4f6b',
    m: '#5f7aa1',
    S: '#d9b28c',
    W: '#f2efe4',
    E: '#141013',
    b: '#9c6137',
    P: '#7a4b29',
    p: '#a66d42',
    B: '#473023',
    C: '#2b2936',
    c: '#484559',
    D: '#1e1612',
    d: '#382a23',
  }
);

// Enemies (32x32)
export const SPRITE_CORPSE: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooZZZZzzZZZZoo.........',
    '........oZZZzzzzzzzzZZZo........',
    '.......oZZzZZZooooZZZzZZo.......',
    '.......oZZoRZZoZZoZZRoZZo.......',
    '......oZZoRRZZoZZoZZRRoZZo......',
    '.......oZoZZmmZZZZmmZZoZo.......',
    '.......ooZZmmMMMMMMmmZZoo.......',
    '.....ooRRRRRRooooooRRRRRRoo.....',
    '...ooRRrCCCCccCCCCccCCCCrRRoo...',
    '..oRRrCCcCCCbbRRRRbbCCCcCCrRRo..',
    '..oRrCCCcCCbbBRRRRbbBCCcCCCrRo..',
    '..oZZZoCCCCbbBBBBBBbbCCCCoZZZo..',
    '..oZZo.oCCCCcCCCCCCcCCCCo.oZZo..',
    '...oo..oCCCCcCCCCCCcCCCCo..oo...',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oZZzzZo....oZzzzZo.......',
    '......oZZZzzZo....oZzzzZZo......',
    '......oZZZZZZo....oZZZZZZo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    Z: '#65785c',
    z: '#8fa382',
    R: '#c92a2a',
    r: '#4a5744',
    m: '#3a4236',
    M: '#252b22',
    C: '#3c363e',
    c: '#524a54',
    b: '#5c4b43',
    B: '#2d282e',
  }
);

export const SPRITE_BONE_ARCHER: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooBBBBbbBBBBoo.........',
    '........oBBBbbbbbbbbBBBo........',
    '.......oBBooooooooooooBBo.......',
    '......oBBoEEeoBBooBeEEoBBo......',
    '......oBBoEEeoBBooBeEEoBBo......',
    '.......oBooooooBBooooooBo.......',
    '.......ooBBooBoBBoBooBBoo.......',
    '......oCCoBBooBBBBooBBoCCo......',
    '....ooCCCooBBBBooBBBBooCCCoo....',
    '...oCCCooBoBBBBooBBBBoBooCCCo...',
    '..oCCCoBBBoBooBBBBooBoBBBooCCo..',
    '..oBBBo.ooBBBBBBBBBBBBoo.oBBBo..',
    '...ooo..ooBBooBBBBooBBoo..ooo...',
    '........oBBo..oBBo..oBBo........',
    '........oBbBo......oBbBo........',
    '........oBBbo......obBBo........',
    '........oBBbo......obBBo........',
    '.......oBBbBo......oBbBBo.......',
    '.......oBBBBo......oBBBBo.......',
    '.......oooooo......oooooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    B: '#d9d3c5',
    b: '#b0a896',
    E: '#e05545',
    e: '#f7d66d',
    C: '#3d3340',
  }
);

export const SPRITE_FOG_STALKER: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooSSSSSSSSSSoo.........',
    '........oSSSssssssssSSSo........',
    '.......oSSsSSSSSSSSSSsSSo.......',
    '......oSSoEEEEooooEEEEoSSo......',
    '.....oSSoEeeeeooooeeeeEoSSo.....',
    '.....oSSooooooooooooooooSSo.....',
    '......oSSSSSSSSSSSSSSSSSSo......',
    '.....ooSSSssSSSSSSSSssSSSoo.....',
    '...ooSSSsSSSSSSSSSSSSSSsSSSoo...',
    '..oSSsSSsSSSSssSSssSSSSsSSsSSo..',
    '..oSsSSSsSSSSsSSSSsSSSSsSSSsSo..',
    '..oSSSooSSSSSsSSSSsSSSSSooSSSo..',
    '...ooo.oSSSSSsSSSSsSSSSSo.ooo...',
    '.......oSSSSoSSooSSoSSSSo.......',
    '......oSSSSo.SSooSS.oSSSSo......',
    '.....oSSSo...oo..oo...oSSSo.....',
    '....oSSo................oSSo....',
    '....ooo..................ooo....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#0c0b10',
    S: '#252636',
    s: '#3d415c',
    E: '#63e6be',
    e: '#d4fff0',
  }
);

export const SPRITE_NECROMANCER: PixelGrid16 = parseSprite32(
  [
    '............oooooooo............',
    '..........ooNNNNnnNNoo..........',
    '.........oNNNnnnnnnNNNo.........',
    '........oNNnNNNNNNNNnNNo........',
    '.......oNNnNooooooooNnNNo.......',
    '......oNNoGGGGooooGGGGoNNo......',
    '.....oNNoGGwwGooooGwwGGoNNo.....',
    '......oNooooooooooooooooNo......',
    '.......oNNNNNNNNNNNNNNNNo.......',
    '.....ooNNNNNNooooooNNNNNNno.....',
    '...ooNNNnPPPPppppppPPPPnNNNno...',
    '..oNNNnPPppPPggggggPPppPPnNNNo..',
    '..oNNnPPpPPggGGGGGGggPPpPPnNNo..',
    '..oNNoPPPPPPggWWWWggPPPPPPoGGo..',
    '...ooPPPPPPppggggggppPPPPPPooo..',
    '.....oPPPPpPPPPPPPPPPpPPPPo.....',
    '....oPPPPPpPPPPPPPPPPpPPPPPo....',
    '....oPPPPpPPPPPPPPPPPPpPPPPo....',
    '....oPPPPoPPPPooooPPPPoPPPPo....',
    '....oPPooPPPo......oPPPooPPo....',
    '...oDDddDo............oDdddDo...',
    '...oDDDDDo............oDDDDDo...',
    '...ooooooo............ooooooo...',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    N: '#1f1829',
    n: '#3b2b52',
    P: '#2c1e3d',
    p: '#4d356b',
    g: '#b678db',
    G: '#7ce86b',
    W: '#e8ffe0',
    w: '#f7d66d',
    D: '#14101a',
    d: '#2c2238',
  }
);

// Default Weapons, Shields & Spells (32x32)
export const SPRITE_DAGGER: PixelGrid16 = parseSprite32(
  [
    '................................',
    '...........................ooo..',
    '..........................oWWwo.',
    '.........................oWWwSo.',
    '........................oWWdSo..',
    '.......................oWWdSo...',
    '......................oWWdSo....',
    '.....................oWWdSo.....',
    '....................oWWdSo......',
    '...................oWWdSo.......',
    '..................oWWdSo........',
    '.................oWWdSo.........',
    '................oWWdSo..........',
    '...............oWWdSo...........',
    '..............oWWdSo............',
    '.............oWWdSo.............',
    '.........ooooSSwSo..............',
    '........oGGGGgSSo...............',
    '........oGgRGoo.................',
    '.........ooLLo..................',
    '........oLLlo...................',
    '.......oLLlo....................',
    '......oLLlo.....................',
    '.....oLLlo......................',
    '....oGGbo.......................',
    '...oGgGo........................',
    '...oooo.........................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#f5f3ee', w: '#b8bcc9', d: '#989cad', S: '#625e73', G: '#cfa16b', g: '#f7d66d', R: '#c93838', L: '#5e351d', l: '#965d34', b: '#4a2a18' }
);

export const SPRITE_SWORD: PixelGrid16 = parseSprite32(
  [
    '.............................ooo',
    '............................oWWw',
    '...........................oWWwo',
    '..........................oWWdSo',
    '.........................oWWdSo.',
    '........................oWWdSo..',
    '.......................oWWdSo...',
    '......................oWWdSo....',
    '.....................oWWdSo.....',
    '....................oWWdSo......',
    '...................oWWdSo.......',
    '..................oWWdSo........',
    '.................oWWdSo.........',
    '................oWWdSo..........',
    '...............oWWdSo...........',
    '..............oWWdSo............',
    '.............oWWdSo.............',
    '............oWWdSo..............',
    '.......oooooSSwSo...............',
    '......oGgGGGGGSSo...............',
    '......oGGgRGGoo.................',
    '.......oooLLo...................',
    '........oLLlo...................',
    '.......oLLlo....................',
    '......oLlLo.....................',
    '.....oLLlo......................',
    '....oLLlo.......................',
    '..ooGGGo........................',
    '.oGGgGo.........................',
    '.oGRGo..........................',
    '..ooo...........................',
    '................................',
  ],
  { o: '#141013', W: '#f5f3ee', w: '#c4c7d4', d: '#8a8da1', S: '#5e5a6e', G: '#cfa16b', g: '#f7d66d', R: '#d43f3f', L: '#5c331c', l: '#9c6137' }
);

export const SPRITE_BOW: PixelGrid16 = parseSprite32(
  [
    '............oooooooo............',
    '.........oooKKkBBkKKooo.........',
    '.......ooKKbbBBBBBBbbKKoo.......',
    '......oBBbo..........oBBbo......',
    '.....oBBbo............oBbo......',
    '....oBBbo..............oSo......',
    '...oBBbo...............oSo......',
    '..oBBbo................oSo......',
    '..oBbo.................oSo......',
    '.oBBbo.................oSo......',
    '.oBbo..................oSo......',
    'oBBbo..................oSo......',
    'oGGo...................oSo......',
    'oGgGo..................oSo......',
    'oGgGo..................oSo......',
    'oGGo...................oSo......',
    'oBbo...................oSo......',
    'oBBbo..................oSo......',
    '.oBbo..................oSo......',
    '.oBBbo.................oSo......',
    '..oBbo.................oSo......',
    '..oBBbo................oSo......',
    '...oBBbo...............oSo......',
    '....oBBbo..............oSo......',
    '.....oBBbo............oBbo......',
    '......oBBbo..........oBBbo......',
    '.......ooKKbbBBBBBBbbKKoo.......',
    '.........oooKKkBBkKKooo.........',
    '............oooooooo............',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', B: '#5e351d', b: '#a36639', K: '#d9d0ba', k: '#8f836c', G: '#b88642', g: '#f7d66d', S: '#e3ddd1' }
);

export const SPRITE_STAFF: PixelGrid16 = parseSprite32(
  [
    '.....................oooooo.....',
    '...................ooCCCCCCoo...',
    '..................oCCCwwwwCCCo..',
    '.................oCCwwWWWWwwCCo.',
    '.................oCCwWWWWWWwCCo.',
    '.................oCCwwWWWWwwCCo.',
    '..................oCCCwccwCCCo..',
    '...................ooCCCCCCoo...',
    '..................ooGGggggGGoo..',
    '.................oGGGGooooGGGGo.',
    '................oBBbo......oooo.',
    '...............oBGGbo...........',
    '..............oBBbo.............',
    '.............oBBbo..............',
    '............oBBbo...............',
    '...........oBbbo................',
    '..........oBBbo.................',
    '.........oBBbo..................',
    '........oBBbo...................',
    '.......oBBbo....................',
    '......oBBbo.....................',
    '.....oBBbo......................',
    '....oBBbo.......................',
    '...oBBbo........................',
    '..oBBbo.........................',
    '.oBBbo..........................',
    '.oGgGo..........................',
    '..ooo...........................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', C: '#4c99bd', c: '#2d6887', w: '#b4e1f5', W: '#ffffff', G: '#cfa16b', g: '#f7d66d', B: '#5e351d', b: '#9c6137' }
);

export const SPRITE_SHIELD: PixelGrid16 = parseSprite32(
  [
    '....oooooooooooooooooooooooo....',
    '..ooRRRRRRRRRRRRRRRRRRRRRRRRoo..',
    '.oRRmmmmmmmmmmmmmmmmmmmmmmmmRRo.',
    '.oRmSSSSSSSSSSSSSSSSSSSSSSSSmRo.',
    '.oRmSSmmgmmmmmmmmmmmmmmgmmSSmRo.',
    '.oRmSSmGGGGGGGGGGGGGGGGGGmSSmRo.',
    '.oRmSSmGggggggggggggggggGmSSmRo.',
    '.oRmSSmGgSSmSWWWWWWSmSSgGmSSmRo.',
    '.oRmSSmGgSSWWWWWWWWWWSSgGmSSmRo.',
    '.oRmSSmGgSSWWGGGGGGWWSSgGmSSmRo.',
    '.oRmSSmGgSSWWGggggGWWSSgGmSSmRo.',
    '.oRmSSmGgSSWWGGGGGGWWSSgGmSSmRo.',
    '.oRmSSmGgSSWWWWWWWWWWSSgGmSSmRo.',
    '.oRmSSmGgSSmSWWWWWWSmSSgGmSSmRo.',
    '..oRmSSmGggggggggggggggGmSSmRo..',
    '..oRmSSmGGGGGGGGGGGGGGGGmSSmRo..',
    '..oRmSSmmgmmmmmmmmmmmmgmmSSmRo..',
    '...oRmSSSSSSSSSSSSSSSSSSSSmRo...',
    '...oRRmmmmmmmmmmmmmmmmmmmmRRo...',
    '....oRRRRRRRRRRRRRRRRRRRRRRo....',
    '.....oRRmmmmmmmmmmmmmmmmRRo.....',
    '......oRRRRRRRRRRRRRRRRRRo......',
    '.......oRRmmmmmmmmmmmmRRo.......',
    '........oRRRRRRRRRRRRRRo........',
    '.........oRRmmmmgmmmRRo.........',
    '..........oRRRRRRRRRRo..........',
    '...........oRRRRRRRRo...........',
    '............ooRRRRow............',
    '..............oooo..............',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', R: '#59321b', m: '#9c6137', S: '#453e4f', G: '#cfa16b', g: '#f7d66d', W: '#ebe9e4', w: '#59321b' }
);

export const SPRITE_FIREBALL: PixelGrid16 = parseSprite32(
  [
    '................................',
    '...........oooooooooo...........',
    '........ooorrRRRRRRrrooo..oo....',
    '.......orRROOOOOOOOORRrro.oYo...',
    '.....oorROOYYYYYYYYYYOORro.oo...',
    '....orROOYYWWWWWWWWWWYYORro.....',
    '...orROYYWWWWWWWWWWWWWWYYORo.oo.',
    '...oROYYWWWWWYYWWWWWYYYYYORo.oRo',
    '..orROYYWWWWWWWWWWWWWWYYOORro.o.',
    '..oROOYYWWWWWWWWWWWWWWWYYOORo...',
    '..oROOYYWWWWWWWWWWWWWWWYYOORo...',
    '..oROOYYWWWWWWWWWWWWWWYYYORRo...',
    '..orROYYWWWWWWWYYWWWWWWYYORro...',
    '...oROOYYWWWWWWWWWWWWYYOORRo.oo.',
    '...orROOYYYWWWWWWWWYYYOOORro.oOo',
    '....orRROOYYYYYYYYYYOOORRro...o.',
    '.oo..oorRROOOYYYYYOOORRrroo.....',
    '.oOo...oorrRRROOOORRRrroo.......',
    '..o......ooorrrRRrrrooo.........',
    '...........oooooooooo...........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#210709', r: '#7d161b', R: '#c92a2a', O: '#f27424', Y: '#f7d66d', W: '#fff5d9' }
);

export const SPRITE_SHADOWBOLT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '...........oooooooooo...........',
    '........oooDDVVVVVVDDooo..oo....',
    '.......oDDVVPPPPPPPPVVDDo.oLo...',
    '.....ooDVPPPLLLLLLLLPPPVDo.oo...',
    '....oDVPPPLWWWWWWWWWWLPPVDo.....',
    '...oDVPPLWWWWooooooWWWWLPVDo.oo.',
    '...oVPPLWWWooDDDDDDooWWWLPVo.oPo',
    '..oDVPPLWWoDDooooooDDoWWLPVDo.o.',
    '..oVPPLWWooDooooooooDooWWLPVo...',
    '..oVPPLWWooDooWWWWooDooWWLPVo...',
    '..oVPPLWWooDooooooooDooWWLPVo...',
    '..oDVPPLWWoDDooooooDDoWWLPVDo...',
    '...oVPPLWWWooDDDDDDooWWWLPVo.oo.',
    '...oDVPPPLWWWooooooWWWLPPVDo.oVo',
    '....oDVPPPLLLWWWWWWLLLPPVDo...o.',
    '.oo..ooDVVPPPLLLLLLPPPVVDoo.....',
    '.oPo...ooDDVVPPPPPPVVDDoo.......',
    '..o......oooDDVVVVDDooo.........',
    '...........oooooooooo...........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#10081a', D: '#2c1642', V: '#5b2f80', P: '#9e5cd1', L: '#d09bf5', W: '#f5e6ff' }
);

// Racial Hero Variations (32x32)
export const SPRITE_ELF_HERO: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooGGGGggGGGGoo.........',
    '........oGGGggggggggGGGo........',
    '.......oGGgGGGGggggGGGGGo.......',
    '.....ooGGgGooooooooooGgGGoo.....',
    '....oSSGGoSSsSSSSSSsSSoGGSSo....',
    '....oSSoSSSWEEoSSoEEWSSSoSSo....',
    '.....ooSSSSWCEoSSoECWSSSSoo.....',
    '......oSSSSSSssssssSSSSSSo......',
    '......oSSSSSSSSSSSSSSSSSSo......',
    '.....ooCCCCCCooooooCCCCCCoo.....',
    '...ooCCCgAAAAaaaaaaAAAAgCCCoo...',
    '..oCCCgAAaaAAAAAAAAAAaaAAgCCCo..',
    '..oCCgAAAaaAAbbggbbAAaaAAAgCCo..',
    '..oSSSooAAAbbBBggBBbbAAAooSSSo..',
    '...ooo.oAAAAaAAAAAAaAAAAo.ooo...',
    '.......oAAAAaAAAAAAaAAAAo.......',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    G: '#1d3b2b',
    g: '#598c4e',
    S: '#e8d2b7',
    s: '#cbb090',
    W: '#f7f5f0',
    E: '#2d5980',
    C: '#63a6c9',
    A: '#b4b7c4',
    a: '#dce0eb',
    b: '#f7d66d',
    B: '#3b2316',
    D: '#1e1612',
    d: '#3d2c24',
  }
);

export const SPRITE_DWARF_HERO: PixelGrid16 = parseSprite32(
  [
    '................................',
    '.........oooooooooooooo.........',
    '.......ooMMMMMMmmMMMMMMoo.......',
    '......oMMMmmmmmmmmmmmmMMMo......',
    '......oMMooooooooooooooMMo......',
    '......oMoSSSSssSSSSssSSoMo......',
    '.....oMoSSSWEEoSSoEEWSSSoMo.....',
    '.....oMoSSSWEEoSSoEEWSSSoMo.....',
    '......ooSSSSSSssssSSSSSSoo......',
    '.....ooOBBBBBBBBBBBBBBBBOoo.....',
    '....oOOBBBbbbBBBBBBbbbBBBOOo....',
    '...oAAOBBBbbbbBBBBbbbbBBBOAAo...',
    '..oAAAmOBBbbbbbbbbbbbbBBmOAAAo..',
    '..oAAmmAAOOBBbbggbbBBOOAAmmAAo..',
    '..oSSSmAAmmAAbbbbbbAAmmAAmSSSo..',
    '...ooo.oAAmAAAAAAAAAAmAAo.ooo...',
    '.......oAAmAAAAAAAAAAmAAo.......',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    O: '#141013',
    M: '#767185',
    m: '#b4b7c4',
    S: '#d9b28c',
    s: '#b88c65',
    W: '#f2efe4',
    E: '#141013',
    B: '#9c6137',
    b: '#f29d38',
    g: '#f7d66d',
    A: '#453e4f',
    D: '#241710',
    d: '#473023',
  }
);

export const SPRITE_ASHBORN_HERO: PixelGrid16 = parseSprite32(
  [
    '.....ooo................ooo.....',
    '.....oKKo..............oKKo.....',
    '......oKKo............oKKo......',
    '.......oKKooooooooooooKKo.......',
    '......oRRRRRRrrrrrrRRRRRRo......',
    '.....oRRrrrrrrrrrrrrrrrrRRo.....',
    '.....oRRoEEeeoRRooeeEEoRRo......',
    '.....oRRoEEeeoRRooeeEEoRRo......',
    '......oRRRRRrrrrrrrrRRRRRo......',
    '.......ooRRRRRRRRRRRRRRoo.......',
    '.....ooCCCCCCooooooCCCCCCoo.....',
    '...ooCCCkAAAAaaaaaaAAAAkCCCoo...',
    '..oCCCkAAaaAAAAAAAAAAaaAAkCCCo..',
    '..oCCkAAAaaAAggEEggAAaaAAAkCCo..',
    '..oRRRooAAAggEEggEEggAAAooRRRo..',
    '...ooo.oAAAAaAAAAAAaAAAAo.ooo...',
    '.......oAAAAaAAAAAAaAAAAo.......',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#262129',
    k: '#6b3e82',
    R: '#a62b2b',
    r: '#c93838',
    E: '#f7d66d',
    e: '#fff4d6',
    C: '#38224a',
    A: '#262129',
    a: '#453e4f',
    g: '#e05545',
    B: '#1b161e',
    b: '#382e3d',
    D: '#141013',
    d: '#2c2530',
  }
);

// Armor Sprites (32x32)
export const SPRITE_HELM: PixelGrid16 = parseSprite32(
  [
    '..............oooo..............',
    '...........ooomWWmooo...........',
    '.........oommmMWWMmMMoo.........',
    '........ommMMMmWWmMMddMo........',
    '.......omMMmmMmWWmMMMddDo.......',
    '......omMMmMMMMmmMMMMdDDDo......',
    '......oGggggGGGGGGGGGGggGo......',
    '......oMdoooooooooooooodDo......',
    '......omdo....oWmo....odDo......',
    '......oWdo....omMo....oMDo......',
    '......omdo....omMo....odDo......',
    '......oMdo...oomMoo...oDDo......',
    '......oMdooooomMMmooooodDo......',
    '.......oMmMMddmMMmddMMdDo.......',
    '........oGggGGmMMmGGggGo........',
    '.........oooooooooooooo.........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    D: '#383442',
    d: '#555063',
    M: '#7d7a8e',
    m: '#b4b7c4',
    W: '#f0eee8',
    G: '#b88948',
    g: '#f5d478',
  }
);

export const SPRITE_CHESTPLATE: PixelGrid16 = parseSprite32(
  [
    '................................',
    '....oooooooo........oooooooo....',
    '..ooMMMMmmmmooooooooooooMMMMoo..',
    '.oGGmmMMMMMMMMmmmmMMMMMMMMmmGGo.',
    '.oMmMMMMMMMMMMMMMMMMMMMMMMMMmMo.',
    '..oMMMMMMMMMMMMMMMMMMMMMMMMMMo..',
    '...oMMMMGGGGGGGGGGGGGGGGMMMMo...',
    '...oMMMmGGggggggggggggGGmMMMo...',
    '...oMMMmGGggMMmmmmMMggGGmMMMo...',
    '...oMMMMGGGGMMmMMmMMGGGGMMMMo...',
    '....oMMMMMMmmMMMMMMmmMMMMMMo....',
    '....oMMMMmmmmmmmmmmmmmmMMMMo....',
    '.....oMMMMMMMMMMMMMMMMMMMMo.....',
    '.....oMMMMBBBBggggBBBBMMMMo.....',
    '.....oMMMMBBBbbggbbBBBMMMMo.....',
    '......oMMMmMMmMMMMmMMmMMMo......',
    '.......oooooooooooooooooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', M: '#453e4f', m: '#878199', G: '#cfa16b', g: '#f7d66d', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_GREAVES: PixelGrid16 = parseSprite32(
  [
    '................................',
    '........oooooooooooooooo........',
    '.......oBBBBGGGGggggBBBBo.......',
    '......oMMMMMMMMmmMMMMMMMMMo.....',
    '......oMMMmMMooooooooMMmMMo.....',
    '......oMMMmMo........oMmMMo.....',
    '......oMMmmMo........oMmmMo.....',
    '......oGGmmMo........oMmmGGo....',
    '......oMMMmMo........oMmMMo.....',
    '......oMMmmMo........oMmmMo.....',
    '.....oDDDddDo........oDdddDo....',
    '....oDDDDddDo........oDdddDDo...',
    '....oDDDDDDDo........oDDDDDDo...',
    '....ooooooooo........oooooooo...',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', M: '#453e4f', m: '#878199', G: '#cfa16b', g: '#f7d66d', D: '#262129', d: '#524b5e' }
);

export const SPRITE_BOOTS: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '.....oooooooo......oooooooo.....',
    '....oBBBBBBBBoo..ooBBBBBBBBoo...',
    '....oBbbbbbbBBo..oBbbbbbbBBBo...',
    '....oBbbbbBGBBo..oBbbbbBGBBBo...',
    '....oBBBBBBBBBo..oBBBBBBBBbBo...',
    '....oBBBBbbBBBo..oBBBBbbBBbBo...',
    '....oBBBBBBBBBo..oBBBBBBBBbBo...',
    '....oBBBBbBBBBo..oBBBBbBBBBBo...',
    '....oBBBBBBBBBo..oBBBBBBBBbBo...',
    '...oBBBBbbBBBBBo.oBBBBbbBBBBo...',
    '..oBBbbbMMMMMMBooBBBBbbMMMMMBoo.',
    '.oBBbbbbMmmmmMBooBBBBbbbbMmmmMB.',
    '.oBBBBBBMMMMMMBooBBBBBBBBMMMMMBo',
    '.oDDDDDDDDDDDDDooDDDDDDDDDDDDDDo',
    '.oooooooooooooooooooooooooooooo.',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', B: '#59361e', b: '#8f5932', G: '#f7d66d', M: '#4c4859', m: '#8f8ba3', D: '#262129' }
);

export const SPRITE_BELT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '.......oooooooooooooooooo.......',
    '.....ooBBBBBBBBBBBBBBBBBBoo.....',
    '....oBBbbbbBBBBGGGGGBBBBbbBBo...',
    '...oBBbGbbBBBBBGGggGBBBBBbbGBo..',
    '..oBBbBBBBBBBBBGgMMgGBBBBBBbBBo.',
    '..oBBBBBBBBBBBBGGggGBBBBBBBBBBo.',
    '..oBBbBBPBBBBBBGGGGGBBBBBPBBbBo.',
    '...oBBBBPPbBBBBBBBBBBBBbPPBBBo..',
    '....ooBBPPPBBBBBBBBBBBBPPPBoo...',
    '......ooooooooooooooooooooo.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', B: '#59361e', b: '#945d36', G: '#cfa16b', g: '#f7d66d', M: '#767185', P: '#362114' }
);

export const SPRITE_RING: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '.............oooooo.............',
    '...........ooCCCCCCoo...........',
    '..........oCCcCCCCcCCo..........',
    '..........oCcCCwwCCcCo..........',
    '..........oCCcCCCCcCCo..........',
    '..........ooGGGGGGGGoo..........',
    '........oooGggggggggGooo........',
    '.......oGGgGooooooooGgGGo.......',
    '......oGGgGo........oGgGGo......',
    '.....oGGgGo..........oGgGGo.....',
    '.....oGGGo............oGGGo.....',
    '.....oGGGo............oGGGo.....',
    '.....oGGGo............oGGGo.....',
    '.....oGGgGo..........oGgGGo.....',
    '......oGGgGo........oGgGGo......',
    '.......oGGGooooooooooGGGo.......',
    '........ooGGGGGGGGGGGGoo........',
    '..........oooooooooooo..........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d', C: '#49b8d4', c: '#9fe7f5', w: '#ffffff' }
);

export const SPRITE_CROWN_EMBER: PixelGrid16 = parseSprite32(
  [
    '................................',
    '....ooo......oooooo......ooo....',
    '...oGGGo....oGGggGGo....oGGGo...',
    '..oGGgGGo..oGGgWWgGGo..oGGgGGo..',
    '..oGGGgGGooGGGGggGGGGooGGgGGGo..',
    '..oGGGGGGGGGGGGGGGGGGGGGGGGGGGo.',
    '..oGGGRRGGGGGGGGGGGGGGGGRRGGGGo.',
    '..oGGRRRRGGGGGGWWGGGGGGGRRRRGGGo',
    '..oGGGRRGGGGGGGggGGGGGGGGRRGGGo.',
    '..oGGGGGGGGGGGGGGGGGGGGGGGGGGo..',
    '...oooooooooooooooooooooooooo...',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d', W: '#fff4d6', R: '#e05545' }
);

export const SPRITE_SUNBLADE: PixelGrid16 = parseSprite32(
  [
    '.............................ooo',
    '............................oYWW',
    '...........................oYYWo',
    '..........................oYYRWo',
    '.........................oYYRWo.',
    '........................oYYRWo..',
    '.......................oYYRWo...',
    '......................oYYRWo....',
    '.....................oYYRWo.....',
    '....................oYYRWo......',
    '...................oYYRWo.......',
    '..................oYYRWo........',
    '.................oYYRWo.........',
    '................oYYRWo..........',
    '...............oYYRWo...........',
    '..............oYYRWo............',
    '.............oYYRWo.............',
    '.......oooooRRWRo...............',
    '......oGgGGGGGRo................',
    '......oGGgWGGoo.................',
    '.......oooRRo...................',
    '........oGGgo...................',
    '.......oGGgo....................',
    '......oGGgo.....................',
    '.....oGGgo......................',
    '....oGGgo.......................',
    '..ooRRRo........................',
    '.oRRYRo.........................',
    '.oRRRo..........................',
    '..ooo...........................',
    '................................',
    '................................',
  ],
  { o: '#141013', Y: '#f7d66d', W: '#fff8de', R: '#d94836', G: '#cfa16b', g: '#f7d66d' }
);

export const SPRITE_GUILDMASTER: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooGGGGggGGGGoo.........',
    '........oGGGggggggggGGGo........',
    '.......oGGgGGGGggggGGGGGo.......',
    '.......oGGooooooooooooGGo.......',
    '......oGGoSSSSssSSSSssSoGGo.....',
    '.....oGGoSSSWEEoSSoEEWSSoGGo....',
    '......oGoSSSSWEEoSSoEEWSSoGo....',
    '......ooSSSSSSbbbbbbSSSSSoo.....',
    '.......oSSSSbbbbbbbbbbSSSo......',
    '.....ooRRRRRRRRooRRRRRRRRoo.....',
    '...ooRRgRRRRRRRRRRRRRRRRgRRoo...',
    '..oRRRgRRggggGGGGGGggggRRgRRRo..',
    '..oRRgRRRgGGGGWWWWGGGGgRRRgRRo..',
    '..oSSSooRRggggGGGGggggRRooSSSo..',
    '...ooo.oRRRRgRRRRRRgRRRRo.ooo...',
    '.......ooBBBBBBBBBBBBBBoo.......',
    '........oCCcCCoo..ooCCcCCo......',
    '........oCCcCo......oCcCCo......',
    '........oCCcCo......oCcCCo......',
    '.......oDDddDo......oDdddDo.....',
    '......oDDDddDo......oDdddDDo....',
    '......oDDDDDDo......oDDDDDDo....',
    '......oooooooo......oooooooo....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    G: '#cfa16b',
    g: '#f7d66d',
    W: '#fff4d6',
    S: '#d9b28c',
    s: '#b88c65',
    E: '#141013',
    b: '#e8e6e1',
    R: '#5e1d1d',
    B: '#473023',
    C: '#262129',
    c: '#453e4f',
    D: '#141013',
    d: '#2c2530',
  }
);

export const SPRITE_GUARD_SPEAR: PixelGrid16 = parseSprite32(
  [
    '..........................ooo...',
    '...........oooooooooo....oMMmo..',
    '.........ooMMMMmmMMMMoo..oMMmo..',
    '........oMMMmmmmmmmmMMMo.oMMmo..',
    '.......oMMmmMMMMMMMMmmMMo.oBbo..',
    '......oMMooooooooooooooMMooBbo..',
    '......oMMoSSSSSSSSSSSSoMMo.Bbo..',
    '.....oMMoSSSWEEooEEWSSSoMMoBbo..',
    '.....oMMoSSSWEeooeeWSSSoMMoBbo..',
    '......oMoSSSSSsSSsSSSSSoMo.Bbo..',
    '.....ooCCoMMMMmmmmMMMMoCCooBbo..',
    '...ooRRRRmMMMMMMMMMMMMmRRRRBbo..',
    '..oRRRrrRmMMggggggggMMmRrRRBbo..',
    '..oRRrRRRmMMgGGGGGGgMMmRRrRBbo..',
    '..oMMMMMmMMMMggggggMMMMmMMMBbo..',
    '...ooSSSoMMmMMMMMMMMmMMoSSSBbo..',
    '....oooo.oBBBBBBBBBBBBo..ooBbo..',
    '........oMMmMMoo..ooMMmMo..Bbo..',
    '........oMMmMo......oMmMo..Bbo..',
    '........oMMmMo......oMmMo..Bbo..',
    '.......oDDddDo......oDddDo.ooo..',
    '......oDDDddDo......oDdddDo.....',
    '......oDDDDDDo......oDDDDDo.....',
    '......oooooooo......ooooooo.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    M: '#767185',
    m: '#e8e6e1',
    S: '#cfa682',
    W: '#f2efe4',
    E: '#141013',
    e: '#453e4f',
    C: '#453e4f',
    R: '#8c1d1d',
    r: '#b83535',
    g: '#cfa16b',
    G: '#f7d66d',
    B: '#693c21',
    b: '#9c6137',
    D: '#2e262b',
    d: '#4b4047',
  }
);

export const SPRITE_GUARD_ARCHER: PixelGrid16 = parseSprite32(
  [
    '....ooo....oooooooooo...........',
    '...oYYYo.ooGGGGggGGGGoo.........',
    '....oYYooGGGggggggggGGGo........',
    '.....ooGGGgGGGGggggGGGGGo.......',
    '......oGGoSSssSSSSssSSoGGo......',
    '.....oGGoSSSWEEoSSoEEWSSoGGo.ooo',
    '.....oGoSSSSWEEoSSoEEWSSSoGo.oBo',
    '......ooSSSSSSssssSSSSSSoo...oBo',
    '.....ooBBBBBBooooooBBBBBBoo..oBo',
    '...ooGGGGggLLLLLLllLLGGGGoo..oBo',
    '..oGGGgGGLLllggGGggllLLGGgGo.oBo',
    '..oGgGGoLLLggggGGggggLLLoGgo.oBo',
    '..oSSSooLLLLLLLLLLLLLLLLooSSooBo',
    '...ooo.oLLLLlLLLLLLlLLLLo..ooBbo',
    '.......oBBBBBBBBBBBBBBBBo...oBbo',
    '........oBBbBoo..ooBbBBo....oBbo',
    '........oBBbBo....oBbBBo....ooo.',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    Y: '#f7d66d',
    G: '#264a32',
    g: '#42734b',
    S: '#dbb38c',
    s: '#b88c65',
    W: '#f2efe4',
    E: '#141013',
    L: '#693c21',
    l: '#9c6137',
    B: '#473023',
    b: '#7a4b29',
    D: '#241710',
    d: '#473023',
  }
);

// Mount Sprites (32x32 facing RIGHT cleanly; hooves anchored at rows 16-18 for rider alignment)
export const SPRITE_HORSE: PixelGrid16 = parseSprite32(
  [
    '..................oo..oo........',
    '.................oBbooBbo.......',
    '................oKkbbhhBBo......',
    '...............oKKkbbWobhWo.....',
    '..............oKkKbbBoGGbhbo....',
    '.............oKKkBbbbGbbGNNo....',
    '.....ooooooooKkKbbhhbGbbNNoo....',
    '...oohhhbbbbKKkbbbhhhbBoooo.....',
    '..oKkbbhhbGGGGGGGGbhhbbBo.......',
    '.oKkkBbbbGggSSSSggGbbbBBo.......',
    'oKKkBbbbBGgSSSSSSgGbbbbBo.......',
    'oKKo.oBBBBGGGGGGGGbBBDBBo.......',
    'oKo..oBbbBDDDDDDDDgBBDBBo.......',
    'oo...oBbbBoDDoo..oBbbBoDDo......',
    '.....oBBbBoDDo...oBBbo.oDDo.....',
    '.....oBBbo.oDo...oBbo...oDo.....',
    '.....oBbo..oDo...oBbo...oDo.....',
    '.....oMMo..oMo...oMMo...oMo.....',
    '.....oooo..ooo...oooo...ooo.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#211a1d',
    k: '#423338',
    D: '#4a2916',
    B: '#6d3f22',
    b: '#a6683d',
    h: '#cf8e59',
    S: '#59331d',
    G: '#bd8f4a',
    g: '#f5d47b',
    W: '#f2efe4',
    N: '#332420',
    M: '#4f4d5e',
  }
);

export const SPRITE_WARHORSE: PixelGrid16 = parseSprite32(
  [
    '..................oo..oo........',
    '................oommooWmo.......',
    '...............oKkmMWWmMMo......',
    '..............oKKsmMWomWWmo.....',
    '.............oKksmMMGggMMmmo....',
    '............oKKsmmMGmmMMGgoo....',
    '....ooooooooKksmMWWmMMmMoooo....',
    '..ooWWmmmMMKKsmmMWWmmMMMo.......',
    '.oKkmMWmmGGGGGGGGGGmmMMMo.......',
    'oKKkmMMmGgRRRRRRRRgGmmMMo.......',
    'oKKsMMMmGgrrgggggrgGmMMMo.......',
    'oKo.oMMMGGGGGGGGGGGsMMMMo.......',
    'oo..osRRssBBBBBBBBgsRRsso.......',
    '....oMMmmBoDDoo..oMMmmBoDDo.....',
    '....oBbbBo.oDDo..oBbbBo.oDDo....',
    '....oBBbo..oDo...oBBbo...oDo....',
    '....oMmo...oDo...oMmo....oDo....',
    '....oKKo...oKo...oKKo....oKo....',
    '....oooo...ooo...oooo....ooo....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#1f1b24',
    k: '#3d3647',
    s: '#4a4759',
    M: '#7a778c',
    m: '#bdc2d4',
    W: '#f0ede8',
    R: '#7c2121',
    r: '#c23838',
    G: '#bd8d46',
    g: '#f5d472',
    D: '#362218',
    B: '#593825',
    b: '#855638',
  }
);

export const SPRITE_WORG: PixelGrid16 = parseSprite32(
  [
    '................ooo...ooo.......',
    '...............oSsho.oSsho......',
    '..............oShhhSSshhSo......',
    '.............oShhssssSoEEho.....',
    '............oSshhhsssssSshho....',
    '....oooooooohhhhsssssSSSSWWo....',
    '..oohhhsssshhhhLLGGLsSSSSSSo....',
    '.oKshhssssSSssLLLLLLssSSoooo....',
    'oKKhSSsssSSSSsLLGGLLsSSSo.......',
    'oKKoSSssSSSSSSsLLLLsSSSKo.......',
    'oKo.oSshsKKKKKKKKKKKshSKo.......',
    'oo..oSshsoKKoo..ooKKshSKo.......',
    '....oSSso.oKo....oKo.oSSo.......',
    '....oSso..oKo....oKo..oSo.......',
    '....oSso..oKo....oKo..oSo.......',
    '....oWKo..oWo....oWKo.oWo.......',
    '....oooo..ooo....oooo.ooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#19161f',
    S: '#2d2836',
    s: '#4f4861',
    h: '#807896',
    L: '#613c26',
    G: '#cfa16b',
    E: '#ff5947',
    W: '#edeae1',
  }
);

// Additional Enemies (32x32)
export const SPRITE_BLIGHT_HOUND: PixelGrid16 = parseSprite32(
  [
    '................ooo...ooo.......',
    '...............oDRro.oDRro......',
    '..............oDrrrDDRrrDo......',
    '.............oDrrvVRDRoEEro.....',
    '............oDRrvVRRDRRRrrro....',
    '....ooooooooVvvRRRRDDRRRBBBo....',
    '..oorrrRRRRvVRRBRBRDRRRRRRRo....',
    '.oKrrrRRRRDRRRBRBRBRRDRRoooo....',
    'oKKrRRvVRDDRRRBBBBBRRDRRo.......',
    'oKKoRRvVRRDDRRDRvVRRDDRKo.......',
    'oKo.oDRrDKKKKKKKKKKKDrDKo.......',
    'oo..oDRrDoKKoo..ooKKDrDKo.......',
    '....oDRDo.oKo....oKo.oDRo.......',
    '....oDDo..oKo....oKo..oDo.......',
    '....oDDo..oKo....oKo..oDo.......',
    '....oBKo..oBo....oBKo.oBo.......',
    '....oooo..ooo....oooo.ooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#1c1116',
    D: '#38191e',
    R: '#61272b',
    r: '#944245',
    V: '#773ca6',
    v: '#c482f5',
    B: '#d6ccb8',
    E: '#ffe066',
  }
);

export const SPRITE_CRYPT_KNIGHT: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooMMMMmmMMMMoo.........',
    '........oMMMmmmmmmmmMMMo........',
    '.......oMMmmMMMMMMMMmmMMo.......',
    '......oMMmMMmmmmmmmmMMmMMo......',
    '......oMMooooooooooooooMMo......',
    '......oMMoEEeoMMMMoeEEoMMo......',
    '......oMMoEEeoMMMMoeEEoMMo......',
    '.......oMooooooooooooooMo.......',
    '.....ooAAoMMMMmmmmMMMMoAAoo.....',
    '...ooAAAAmMMMMMMMMMMMMmAAAAoo...',
    '..oAAAaaAmMMppppppppMMmaAaAAAo..',
    '..oAAaAAmmMMpPPPPPPpMMmmAAaAAo..',
    '..oMMMMMmMMMpPPPPPPpMMMmMMMMMo..',
    '...ooAAAmMMMMMMMMMMMMMMmAAAoo...',
    '....oooo.oMMmMMMMMMmMMo.oooo....',
    '........oMMmMMoo..ooMMmMo.......',
    '........oMMmMo......oMmMo.......',
    '........oMMmMo......oMmMo.......',
    '.......oDDddDo......oDddDo......',
    '......oDDDddDo......oDdddDo.....',
    '......oDDDDDDo......oDDDDDo.....',
    '......oooooooo......ooooooo.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', M: '#393c47', m: '#767185', E: '#b678db', e: '#e9cffc', A: '#262129', a: '#453e4f', p: '#6b3e82', P: '#b678db', D: '#141013', d: '#262129' }
);

// Additional Weapon Sprites (32x32)
export const SPRITE_KNUCKLES: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '........oooooooooooooooo........',
    '......ooGGGGggggggggGGGGoo......',
    '.....oGGggGGGGggggGGGGggGGo.....',
    '....oGGgGooooGGooGGooooGgGGo....',
    '....oGGo....oGooooGo....oGGo....',
    '....oGGo....oGooooGo....oGGo....',
    '....oGGo....oGooooGo....oGGo....',
    '....oGGo....oGooooGo....oGGo....',
    '....oGGooooooGooooGooooooGGo....',
    '.....oGGGGGGGGGGGGGGGGGGGGo.....',
    '......ooGGGGggggggggGGGGoo......',
    '.......oBBBBBBBBBBBBBBBBo.......',
    '.......oBBBBbbbbbbbbBBBBo.......',
    '........oooooooooooooooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d', B: '#473023', b: '#7a4b29' }
);

export const SPRITE_BATTLEAXE: PixelGrid16 = parseSprite32(
  [
    '................................',
    '...............oooooooooo.......',
    '.............ooWWwwmmmmMMo......',
    '............oWWwMMMMMMMMMMo.....',
    '...........oWWmMMMmmmmMMMMMo....',
    '..........oWWmMMoooooooMMMMo....',
    '..........oMMmMo..oKBo.oMMMo....',
    '..........oMMmMo.oKbbBo.oMMo....',
    '...........oMMoooBbbBo..ooo.....',
    '............ooooBBbBo...........',
    '...............oKBbBo...........',
    '..............oBBbBo............',
    '.............oBBbBo.............',
    '............oBBbBo..............',
    '...........oBBbBo...............',
    '..........oBBbBo................',
    '.........oBBbBo.................',
    '........oBBbBo..................',
    '.......oBBbBo...................',
    '......oBBbBo....................',
    '.....oBBbBo.....................',
    '....oBBbBo......................',
    '...oKKkKo.......................',
    '..oKKgKo........................',
    '..ooooo.........................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#ffffff', w: '#e8e6e1', M: '#767185', m: '#c4c7d4', B: '#693c21', b: '#9c6137', K: '#cfa16b', g: '#f7d66d', k: '#473023' }
);

export const SPRITE_MACE: PixelGrid16 = parseSprite32(
  [
    '.....................oooooo.....',
    '...................ooWWmmMMoo...',
    '..................oWWmMMMMmMMo..',
    '.................oWmMMMMMMMMmMo.',
    '.................oMMmMMmmMMmMMo.',
    '.................oWmMMMMMMMMmMo.',
    '..................oMMmMMMMmMMo..',
    '...................ooMMmmMMoo...',
    '..................ooKKbooooo....',
    '.................oBBbBo.........',
    '................oBBbBo..........',
    '...............oBBbBo...........',
    '..............oBBbBo............',
    '.............oBBbBo.............',
    '............oBBbBo..............',
    '...........oBBbBo...............',
    '..........oBBbBo................',
    '.........oBBbBo.................',
    '........oBBbBo..................',
    '.......oBBbBo...................',
    '......oBBbBo....................',
    '.....oBBbBo.....................',
    '....oKKkKo......................',
    '...oKKgKo.......................',
    '...ooooo........................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#ffffff', M: '#453e4f', m: '#c9ccd9', B: '#693c21', b: '#9c6137', K: '#cfa16b', g: '#f7d66d', k: '#473023' }
);

export const SPRITE_SPEAR: PixelGrid16 = parseSprite32(
  [
    '..........................oooooo',
    '.........................oMMMMWW',
    '........................oMMmmWMo',
    '.......................oMMmmMMo.',
    '......................oMMMMMMo..',
    '.....................oMMMMMoo...',
    '....................oKKgKoo.....',
    '...................oBBbBo.......',
    '..................oBBbBo........',
    '.................oBBbBo.........',
    '................oBBbBo..........',
    '...............oBBbBo...........',
    '..............oBBbBo............',
    '.............oBBbBo.............',
    '............oBBbBo..............',
    '...........oBBbBo...............',
    '..........oBBbBo................',
    '.........oBBbBo.................',
    '........oBBbBo..................',
    '.......oBBbBo...................',
    '......oBBbBo....................',
    '.....oBBbBo.....................',
    '....oBBbBo......................',
    '...oBBbBo.......................',
    '..oBBbBo........................',
    '.oBBbBo.........................',
    '.oKgkBo.........................',
    '..oooo..........................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#ffffff', M: '#767185', m: '#d4d7e3', K: '#cfa16b', g: '#f7d66d', k: '#473023', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_CROSSBOW: PixelGrid16 = parseSprite32(
  [
    '................................',
    '............oooooooo............',
    '.........oooMMmmmmMMooo.........',
    '.......ooMMmooooooooMMmoo.......',
    '......oMMmo....oWo....oMmo......',
    '.....oMMmo....oMMmo....oooo.....',
    '.....oMmo....oBMMBo.............',
    '......ooooBBBbbMMbbBBBo.........',
    '.........oBBbKKKKbbbBBo.........',
    '........oBBbo......oBBbo........',
    '.......oBBbo........oKKko.......',
    '......oBBbo..........oooo.......',
    '.....oBBbo......................',
    '....oBBbo.......................',
    '....oooo........................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#ffffff', B: '#5e351d', b: '#9c6137', M: '#6f6c80', m: '#d4d7e3', K: '#cfa16b', k: '#473023' }
);

// Item & Ground Drop Sprites (16x16)
export const SPRITE_ITEM_GOLD: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '...ooGGGGGGoo...',
    '..oGGggggggGGo..',
    '..oGgGGGGGGgGo..',
    '..oGgGooooGgGo..',
    '..oGgGoGGoGgGo..',
    '..oGgGoGGoGgGo..',
    '..oGgGooooGgGo..',
    '..oGGggggggGGo..',
    '...ooGGGGGGoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d' }
);

export const SPRITE_ITEM_SOUL_SHARD: PixelGrid16 = parseSprite16(
  [
    '.......oo.......',
    '......oPPo......',
    '.....oPppPo.....',
    '....oPpWWpPo....',
    '....oPpWWpPo....',
    '...oPPppppPPo...',
    '...oPPPPPPPPo...',
    '....oPPPPPPo....',
    '.....oPPPPo.....',
    '......oPPo......',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#6b3e82', p: '#b678db', W: '#e8e6e1' }
);

export const SPRITE_ITEM_WOOD: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '..ooBBBBbbbbOo..',
    '.oBbbBBBBbbBCCo.',
    '.oBbbbbBBBBbCCo.',
    '.oBBBBbbbbBBCco.',
    '..ooBBBBBBBBoo..',
    '..ooBBBBbbbbOo..',
    '.oBbbBBBBbbBCCo.',
    '.oBBBBbbbbBBCco.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', B: '#693c21', b: '#9c6137', C: '#cfa16b', c: '#8a522e' }
);

export const SPRITE_ITEM_STONE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooo......',
    '...oMMmmmmOo....',
    '..oMMmmmmMMMo...',
    '.oMMmmMMMMmMMo..',
    '.oMMMMddddMMMo..',
    '.oMMddddddddMo..',
    '..oMdddddddMo...',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', M: '#767185', m: '#b4b7c4', d: '#453e4f' }
);

export const SPRITE_ITEM_IRON_ORE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooo......',
    '...oMMrrrrOo....',
    '..oMMrRRRRMMo...',
    '.oMMmmMMRrRMMo..',
    '.oMMrrddddMMMo..',
    '.oMMddRRRdddMo..',
    '..oMdddddddMo...',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', M: '#453e4f', m: '#767185', d: '#262129', r: '#b8764b', R: '#f29d38' }
);

export const SPRITE_ITEM_INGOT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....ooooooo....',
    '...ooMmmmmMMo...',
    '..oMMmmmmmMMMo..',
    '.oMMMmmmmMMMMo..',
    '.oMMMMMMMMMMMo..',
    '.oMddddddddMMo..',
    '..oMddddddMMo...',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#b4b7c4', d: '#453e4f' }
);

export const SPRITE_ITEM_RUNESTEEL_INGOT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....ooooooo....',
    '...ooCccccCCo...',
    '..oCCcWWccCCCo..',
    '.oCCCcccccCCCo..',
    '.oCCCCCCCCCCCo..',
    '.oCddddddddCCo..',
    '..oCddddddCCo...',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2d5980', c: '#63a6c9', W: '#e8e6e1', d: '#1b334d' }
);

export const SPRITE_ITEM_RUNESTONE: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oCCCCo.....',
    '....oCcWWcCo....',
    '...oCCcCCcCCo...',
    '...oCCcWWcCCo...',
    '...oCCcCCcCCo...',
    '....oCCCCCCo....',
    '.....oCCCCo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2d5980', c: '#63a6c9', W: '#e8e6e1' }
);

export const SPRITE_ITEM_HERB: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oo....oo....',
    '...oGGo..oPPo...',
    '..oGgGo.oPpPo...',
    '..oGggooPPpPo...',
    '...oGGPPPPPoo...',
    '....ooGGGGoo....',
    '.....oGggGo.....',
    '.....oGggGo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#2f5e3e', g: '#598c4e', P: '#6b3e82', p: '#b678db' }
);

export const SPRITE_ITEM_FLOUR: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oBBBBbBo....',
    '.....ooBboo.....',
    '...ooWWWWWwoo...',
    '..oWWWWwwWWWWo..',
    '..oWWWwGGwWWWo..',
    '..oWWWWwwWWWWo..',
    '..oWWwwwwwwWWo..',
    '...oWWWWWWWWo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', W: '#e8e6e1', w: '#cfa16b', G: '#9c6137' }
);

export const SPRITE_ITEM_POWDER: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oPPo......',
    '.....oPppPo.....',
    '....oPpWWpPo....',
    '...oPPppppPPo...',
    '..oPPpPPPPpPPo..',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#6b3e82', p: '#b678db', W: '#e8e6e1' }
);

export const SPRITE_ITEM_BONE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo........oo..',
    '.oWWo......oWWo.',
    '.oWwooooooooWwo.',
    '..oooWWWWWWooo..',
    '....oWwwwwWo....',
    '..oooWWWWWWooo..',
    '.oWwooooooooWwo.',
    '.oWWo......oWWo.',
    '..oo........oo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#e8e6e1', w: '#b4b7c4' }
);

export const SPRITE_ITEM_BERRIES: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oGGGgo.....',
    '....ooRRoGGoo...',
    '...oRrRRoRrrRo..',
    '...oRRRRoRRRRo..',
    '....ooRRoRRoo...',
    '....oRrRRo......',
    '....oRRRRo......',
    '.....oooo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#2f5e3e', g: '#598c4e', R: '#a62b2b', r: '#e05545' }
);

export const SPRITE_ITEM_FISH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2d5980', c: '#63a6c9', W: '#e8e6e1' }
);

export const SPRITE_ITEM_PIKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#506448', c: '#94a66d', W: '#e8e6e1' }
);

export const SPRITE_ITEM_PERCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8b633d', c: '#d9a25f', W: '#e8e6e1' }
);

export const SPRITE_ITEM_CARP: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#7a4c38', c: '#bb7950', W: '#e8e6e1' }
);

export const SPRITE_ITEM_SMOKED_FISH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#4a5568', c: '#8b8378', W: '#d9d2c5' }
);

export const SPRITE_ITEM_DRIED_FISH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#6b7c8a', c: '#b0b8bd', W: '#ebe7de' }
);

export const SPRITE_ITEM_FISHING_BAIT: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oYyyYo.....',
    '....oYyooYyo....',
    '...oYyo..oYyo...',
    '...oYYo..oYYo...',
    '....oYooooYo....',
    '.....oooooo.....',
    '......oBBBo.....',
    '.......ooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#bd8b45', y: '#e1b96d', B: '#855333' }
);

export const SPRITE_ITEM_BREAD: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooGGggggGGoo..',
    '.oGGggGGGGggGGo.',
    '.oGggggGGggggGo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#9c6137', g: '#cfa16b', B: '#693c21' }
);

export const SPRITE_ITEM_SALVE: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oBbbBo.....',
    '......oooo......',
    '....ooGGGGoo....',
    '...oGRRrrRRGo...',
    '...oGRrrrrRGo...',
    '...oGRRRRRRGo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#767185', R: '#a62b2b', r: '#e05545' }
);

export const SPRITE_ITEM_MANA: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oBbbBo.....',
    '......oooo......',
    '....ooMMMMoo....',
    '...oMCCccCCMo...',
    '...oMCccccCMo...',
    '...oMCCCCCCMo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', M: '#b4b7c4', C: '#2d5980', c: '#63a6c9' }
);

export const SPRITE_ITEM_AMMO: PixelGrid16 = parseSprite16(
  [
    '...........ooo..',
    '..........oMMmo.',
    '.........oBbooo.',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oRro........',
    '...oRRo.........',
    '...ooo..........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', B: '#693c21', b: '#9c6137', R: '#a62b2b', r: '#e05545' }
);

export const SPRITE_ITEM_TOOL_AXE: PixelGrid16 = parseSprite16(
  [
    '.......ooooo....',
    '......oMMmmMo...',
    '......oMmMMMo...',
    '.......ooBbo....',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '..ooo...........',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_TOOL_PICKAXE: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '..ooMMmmmmMMoo..',
    '.oMmooooBboooMo.',
    '..oo...oBbo..oo.',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oBbo...........',
    '.ooo............',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_TOOL_SHOVEL: PixelGrid16 = parseSprite16(
  [
    '..........oooo..',
    '.........oMMmMo.',
    '........oMMmmMo.',
    '........oMMmMo..',
    '.........oBbo...',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oKko.........',
    '...ooo..........',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', B: '#693c21', b: '#9c6137', K: '#cfa16b', k: '#473023' }
);

export const SPRITE_ITEM_TOOL_HAMMER: PixelGrid16 = parseSprite16(
  [
    '......oooooo....',
    '.....oMMMMMMo...',
    '.....oMmMMmMo...',
    '......ooBboo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '..ooo...........',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#b4b7c4', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_TOOL_HOE: PixelGrid16 = parseSprite16(
  [
    '......oooooo....',
    '.....oMMmmMMo...',
    '.....ooBboooo...',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oBbo...........',
    '.ooo............',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_TOOL_ROD: PixelGrid16 = parseSprite16(
  [
    '.............oo.',
    '............oBbo',
    '...........oBboW',
    '..........oBbo.W',
    '.........oBbo..W',
    '........oBbo...W',
    '.......oBbo....C',
    '......oBbo......',
    '.....oBbo.......',
    '....oKko........',
    '....ooo.........',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', W: '#e8e6e1', C: '#63a6c9', K: '#cfa16b', k: '#473023' }
);

export const SPRITE_ITEM_SEED: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo....oo...',
    '....oGgo..oGgo..',
    '....oGGo..oGGo..',
    '.....oo.oo.oo...',
    '.......oGgo.....',
    '.......oGGo.....',
    '........oo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#9c6137', g: '#cfa16b' }
);

export const SPRITE_ITEM_PATH: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oMMmMoMMmoMMMo.',
    '.oMMMMoMMMoMMmo.',
    '.oooooooooooooo.',
    '.oMMmoMMMMoMMMo.',
    '.oMMMoMMmMoMMmo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#453e4f', m: '#767185' }
);

export const SPRITE_ITEM_BRIDGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooooooooooooo.',
    '.oBBBBBBBBBBBBo.',
    '.oBboBboBboBbo..',
    '.oBboBboBboBbo..',
    '.oBBBBBBBBBBBBo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_STRUCTURE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBooooBbbBo.',
    '.oBBBBooooBBBBo.',
    '.oBbbBBbbBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_WOOD_WALL: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oPBbbbbbbbbBPo.',
    '.oPBbbbbbbbbBPo.',
    '.oPooooooooooPo.',
    '.oPBBBBbbBBBBPo.',
    '.oPooooooooooPo.',
    '.oPBbbBBBBbbBPo.',
    '.oPooooooooooPo.',
    '.oSSSSSSSSSSSSo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#4f2c16', B: '#7d4a29', b: '#a86b3e', S: '#585c6b' }
);

export const SPRITE_ITEM_PALISADE: PixelGrid16 = parseSprite16(
  [
    '...oo..oo..oo...',
    '..obBoobBoobBo..',
    '..oBboBboBboBo..',
    '..oBboBboBboBo..',
    '.oooooooooooooo.',
    '.oLbbbbLLbbbbLo.',
    '..oBboBboBboBo..',
    '..oBboBboBboBo..',
    '..oBboBboBboBo..',
    '.oooooooooooooo.',
    '.oLbbbbLLbbbbLo.',
    '..oBboBboBboBo..',
    '..oBboBboBboBo..',
    '..oooo.oo.oooo..',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5e351c', b: '#9c6137', L: '#c9a675' }
);

export const SPRITE_ITEM_CAMPFIRE: PixelGrid16 = parseSprite16(
  [
    '......oo........',
    '.....oYYo..o....',
    '....oYRRRoYYo...',
    '....oRYYRRYRo...',
    '.....oRYRYRo....',
    '...oooRRRRYoo...',
    '..oBbooYYoobBo..',
    '..oBboooooobBo..',
    '.oSSooooooooSSo.',
    '.oSsoBBBBBBosSo.',
    '..oSsSSSSSSsSo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#fff099', R: '#e05545', B: '#693c21', b: '#9c6137', S: '#585c6b', s: '#858aa1' }
);

export const SPRITE_ITEM_GRILLED_FISH: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.......ooooo....',
    '....oooGGGGgo...',
    '..ooGGgBBBBGgo..',
    '.oGGgBBooBBgGGoo',
    '.oGGgBBBBBBgGggo',
    '..ooGGgBBgGGoo..',
    '....ooGGGGoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#5b7285', g: '#a6bac9', B: '#3b2416' }
);

export const SPRITE_ITEM_TORCH: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oYYYYo.....',
    '....oYRRRRYo....',
    '.....oYRRRo.....',
    '......oBbo......',
    '......oBbo......',
    '......oBbo......',
    '......oBbo......',
    '......oBbo......',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#f7d66d', R: '#e05545', B: '#693c21', b: '#9c6137' }
);

// Wraith — ghostly floating specter (32x32)
export const SPRITE_WRAITH: PixelGrid16 = parseSprite32(
  [
    '............oooooooo............',
    '.........oooWWWWWWWWooo.........',
    '.......ooWWWwwwwwwwwWWWoo.......',
    '......oWWwwWWWWWWWWWWwwWWo......',
    '.....oWWwWWooooooooooWWwWWo.....',
    '.....oWWoEESSssssSSEEOoWWo......',
    '.....oWWoEEoSSSSSSoEEOoWWo......',
    '......oWWwoooooooooowWWo........',
    '.......oWWWwwwwwwwwWWWo.........',
    '........oWWWWWWWWWWWWo..........',
    '.......oWWggggggggggWWo.........',
    '......oWWgggggWWgggggWWo........',
    '......oWWgggg.WW.ggggWWo........',
    '.....oWWggg...WW...gggWWo.......',
    '.....oWWgg....oo....ggWWo.......',
    '.....oWWg............gWWo.......',
    '......oWo.............oWo.......',
    '......oo...............oo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    W: '#2d5980',
    w: '#63a6c9',
    E: '#e8e6e1',
    O: '#141013',
    S: '#1b334d',
    s: '#2d5980',
    g: '#38224a',
  }
);

// Dire Bat — large flying beast (32x32)
export const SPRITE_DIRE_BAT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '....ooo..................ooo....',
    '..ooWWwo................owWWoo..',
    '.oWWWWwWo..............oWwWWWWo.',
    'oWWWWwWWWo....oooo....oWWWwWWWWo',
    'oWWwWWwWWWo..oWRRWo..oWWWwWWwWWo',
    'oWWwWWWWwWWooWRRRRWooWWwWWWWwWWo',
    '.oWWWWWwwWWWWRREERRWWWWwwWWWWWo.',
    '..oWWWWwwWWWWRR..RRWWWWwwWWWWo..',
    '...oWWWWwWWWWRRRRRRWWWWwWWWWo...',
    '....oooWWWWwWWWWWWWWwWWWWooo....',
    '.......ooooWWWWWWWWWWoooo.......',
    '..........oWWWo..oWWWo..........',
    '..........oWWo....oWWo..........',
    '...........oo......oo...........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    W: '#262129',
    w: '#453e4f',
    R: '#a62b2b',
    E: '#f29d38',
  }
);

// Plague Rider — mounted knight on undead steed (32x32)
export const SPRITE_PLAGUE_RIDER: PixelGrid16 = parseSprite32(
  [
    '...........oooooooooo...........',
    '.........ooGGGGggGGGGoo.........',
    '........oGGGggggggggGGGo........',
    '.......oGGgGGGGggggGGGGGo.......',
    '......oGGgGooooooooooGgGGo......',
    '......oGGoSSSSssSSSSSoGGoo......',
    '.....oGGoSSSWEEoSSoEEWSSoGo.....',
    '......oGoSSSSSSssssSSSSSoGo.....',
    '.....ooPPPPPPooooooPPPPPPoo.....',
    '...ooPPPbbPPPppppppPPPbbPPPoo...',
    '..oPPPbbPPpPPggGGggPPpPPbbPPPo..',
    '..oPPbPPPPpPPGGGGGGPPpPPPPbPPo..',
    '..oPPPoPPPPpPPPPPPPPpPPPPoPPPo..',
    '...oo.oPPPPPPPPPPPPPPPPPPo.oo...',
    '.......ooBBBBoo..ooBBBBoo.......',
    '........oBBbBo....oBbBBo........',
    '........oBBbBo....oBbBBo........',
    '.......oDDddDo....oDdddDo.......',
    '......oDDDddDo....oDdddDDo......',
    '......oDDDDDDo....oDDDDDDo......',
    '......oooooooo....oooooooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    G: '#38224a',
    g: '#6b3e82',
    S: '#d9b28c',
    s: '#b88c65',
    W: '#f2efe4',
    E: '#63a6c9',
    P: '#453e4f',
    p: '#6b3e82',
    b: '#5e1d1d',
    B: '#2d282e',
    D: '#1e1612',
    d: '#382a23',
  }
);

export const SPRITE_ITEM_MIRROR: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oGGGGGGGGo...',
    '..oGooCCCCooGo..',
    '..oGoCCmmCCoGo..',
    '..oGoCmmmmCoGo..',
    '..oGoCCmmCCoGo..',
    '..oGoCCCCCCoGo..',
    '..oGoCCCCCCoGo..',
    '..oGooooooooGo..',
    '...oGGGGGGGGo...',
    '....ooBboooo....',
    '.....oBbo.......',
    '....ooBboo......',
    '...oBBBBBBoo....',
    '...ooooooooo....',
    '................',
  ],
  { o: '#141013', G: '#cfa16b', C: '#63a6c9', m: '#e8e6e1', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_GROOMER: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo......oooo..',
    '.oBbo....oMMMMo.',
    '.oBbo...oMmMMmMo',
    '.oBbo...oMMMMmMo',
    '.oBbo....oBbooo.',
    '..oBbo..oBbo....',
    '...oBbooBbo.....',
    '....oBBBbo......',
    '...oBboBbo......',
    '..oBbo..oBbo....',
    '..ooo....ooo....',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', M: '#767185', m: '#e8e6e1' }
);

export const SPRITE_ITEM_DEED_SIGN: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBppppppppppBo.',
    '.oBpPPppppPPpBo.',
    '.oBppppppppppBo.',
    '.oBppppRRppppBo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooBbooooo..',
    '......oBbo......',
    '......oBbo......',
    '......oBbo......',
    '.....ooBboo.....',
    '.....oooooo.....',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', p: '#e8e6e1', P: '#9c6137', R: '#a62b2b', b: '#9c6137' }
);

export const SPRITE_ITEM_TOWN_GATE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooo......oooo.',
    'oMMMMooooooMMMMo',
    'oMmMMBBBBBBMMmMo',
    'oMMMBBGGGGGBBMMo',
    'oMMMBBbbbbBBMMMo',
    'oMMMoBBBBBBooMMo',
    'oMMMoBbBBbBooMMo',
    'oMMMoBBooBBooMMo',
    'oMMMoBB..BBooMMo',
    'oMMMoBB..BBooMMo',
    'oMMMoBB..BBooMMo',
    'oMMMo......ooMMo',
    'oooo........oooo',
    '................',
    '................',
  ],
  { o: '#141013', M: '#5c6070', m: '#8c91a6', B: '#693c21', b: '#9c6137', G: '#f29d38' }
);

export const SPRITE_ITEM_PROFESSION_SIGN: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBGGGGGGGGGGbo.',
    '.oBGooGGGGooGbo.',
    '.oBGGGGGGGGGGbo.',
    '.oBGoooooooGGbo.',
    '.oBBBBBBBBBBBbo.',
    '..oooooBbooooo..',
    '......oBbo......',
    '......oBbo......',
    '......oBbo......',
    '.....ooBboo.....',
    '.....oooooo.....',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#cfa16b' }
);

export const SPRITE_ITEM_DOOR: PixelGrid16 = parseSprite16(
  [
    '...oooooooooo...',
    '..oBBBBBBBBBBo..',
    '..oBbBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '..oBbBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '..oBbBBBBGbbBo..',
    '..oBBBBBBGGbBo..',
    '..oBbBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '..oBbBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '..oMMMMMMMMMMo..',
    '..oooooooooooo..',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#f7d66d', M: '#453e4f' }
);

export const SPRITE_ITEM_STAIRS: PixelGrid16 = parseSprite16(
  [
    '..........ooooo.',
    '.........oBBBbo.',
    '........oBBBBbo.',
    '.......oBBBbooo.',
    '......oBBBBbo...',
    '.....oBBBbooo...',
    '....oBBBBbo.....',
    '...oBBBbooo.....',
    '..oBBBBbo.......',
    '.oBBBbooo.......',
    '.oBBBbo.........',
    '.oooooo.........',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#cfa16b' }
);

export const SPRITE_ITEM_ALTAR: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oPPppPPo....',
    '...oPpWWWWpPo...',
    '....oPPPPPPo....',
    '.....ooMMoo.....',
    '...ooooMMoooo...',
    '..oMMMMMMMMMMo..',
    '..oMMgMMMMgMMo..',
    '...ooMMMMMMoo...',
    '....oMMMMMMo....',
    '....oMmMMmMo....',
    '...ooMMMMMMoo...',
    '...oooooooooo...',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#6b3e82', p: '#b678db', W: '#e8e6e1', M: '#453e4f', m: '#767185', g: '#f7d66d' }
);

export const SPRITE_ITEM_CHEST: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '.oMMMMMMMMMMMMo.',
    '.oBMMBBBBBBMMBo.',
    '.oBBBBGGGGbbbBo.',
    '.oBBBBGGGGbBBBo.',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '.oMMMMMMMMMMMMo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a522e', b: '#b87645', M: '#453e4f', G: '#f7d66d' }
);

export const SPRITE_ITEM_BANNER: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oGGGGoo....',
    '....oGggggGGo...',
    '....oMooooooo...',
    '....oMoRRRRRRo..',
    '....oMoRRGGRRo..',
    '....oMoRRGgRRo..',
    '....oMoRRGGRRo..',
    '....oMoRRRRRRo..',
    '....oMoRRooRRo..',
    '....oMoRo..oRo..',
    '....oMoo....oo..',
    '....oMo.........',
    '...ooMoo........',
    '..oSSSSSo.......',
    '..ooooooo.......',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d', M: '#693c21', R: '#a62b2b', S: '#5c6070' }
);

export const SPRITE_BACKPACK_LEATHER: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oBooooBo....',
    '...ooBBBBBBoo...',
    '..oBBbbbbbbBBo..',
    '..oBbBBBBBBbBo..',
    '..oBBBBGGGGGbo..',
    '..oBBGGGGggBBo..',
    '..oBBBBBBBBbBo..',
    '..oBbbBBBBbbBo..',
    '..oBBbGGGGbBBo..',
    '..oBBBBBBBBbBo..',
    '...oBBBBBBBBoo..',
    '...oBbbBBbbBo...',
    '....oooooooo....',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#cfa16b', g: '#f7d66d' }
);

export const SPRITE_BACKPACK_RUCKSACK: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oCooooooCo...',
    '..ooCCCCCCCCoo..',
    '.oCCccccccccCCo.',
    '.oCcCCCCCCCCcCo.',
    '.oCCCCGGGGGGCCo.',
    '.oCCCGGGggGCCCo.',
    '.oCCmCCCCCCmCCo.',
    '.oCCcCCCCCCcCCo.',
    '.oCCCGGGGGGCCCo.',
    '.oCCcCCCCCCcCCo.',
    '..oCCCCCCCCCCoo.',
    '..oCCccCCccCCo..',
    '...oooooooooo...',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2d5980', c: '#63a6c9', G: '#cfa16b', g: '#f7d66d', m: '#767185' }
);

export const SPRITE_BACKPACK_IRONBOUND: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oMooooooMo...',
    '..ooMMMMMMMMoo..',
    '.oMMmmmmmmmmMMo.',
    '.oMmMMMMMMMMmMo.',
    '.oMMMMGGGGGGMMo.',
    '.oMMMGGGggGMMMo.',
    '.oMMmMMMMMMmMMo.',
    '.oMMmMMMMMMmMMo.',
    '.oMMMMGGGGGGMMo.',
    '.oMMmMMMMMMmMMo.',
    '..oMMMMMMMMMMoo.',
    '..oMMmmMMmmMMo..',
    '...oooooooooo...',
    '................',
    '................',
  ],
  { o: '#141013', M: '#453e4f', m: '#b4b7c4', G: '#f29d38', g: '#f7d66d' }
);

// Animals (32x32 high-detail pixel sprites, all facing RIGHT cleanly)
export const SPRITE_ANIMAL_PIG: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '..................ooo...........',
    '.................oPPPo..........',
    '......oooo......oPppPPooo.......',
    '.....oPPPPoooo..oPPpPPPPPPoo....',
    '....oPPooPPppPooPPPPPPPPPPWko...',
    '...oPo..oPPppPPPPPPPPPPPPPWkPo..',
    '..oPo..oPPPpPPPPPPPPPPPPPPPPPoo.',
    '..oPo.oPPPPPPPPPPPPPPPPPPPPPSSSo',
    '...oooPPPPPPPPPPPPPPPPPPPPPSSkSo',
    '.....oPPPPPPPPPPPPPPPPPPPPPPSSSo',
    '.....oPPPPPPPPPPPPPPPPPPPPPPooo.',
    '.....oPPPSSSSSSSSSSPPPPPPPSo....',
    '......oPPSSSSSSSSSSPPPPPPPo.....',
    '......oPPSSSooooooSSSPPPPo......',
    '......oPPPo.........oPPPo.......',
    '......oPPPo.........oPPPo.......',
    '......oBBBo.........oBBBo.......',
    '......oBBBo.........oBBBo.......',
    '.......ooo...........ooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', P: '#f09ea8', p: '#fad2d7', S: '#d97a87', W: '#f5f2ea', k: '#141013', B: '#693c21' }
);

export const SPRITE_ANIMAL_CHICKEN: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '.................oooo...........',
    '................oRRRRoo.........',
    '...............oRRrrRRRo........',
    '..............oooWWWWWWoo.......',
    '.............oWWWWWWWWWWoo......',
    '.............oWWWWWWWkWWYYYo....',
    '.............oWWWWWWkWWWYyyYo...',
    '...oooo......oWWWWWWWWWWooo.....',
    '..oWWWWoo...oWWWWWRRRWWo........',
    '.oWWwwWWWoooWWWWWRRRWWo.........',
    '.oWWWwwWWWWWWWWWWWWWWo..........',
    '..oWWWWwwWWWWWWwwWWWWo..........',
    '...oWWWWWwwWWwwwwWWWWo..........',
    '....oWWWWWWwwwwwwWWWo...........',
    '.....ooWWWWWWWWWWWoo............',
    '.......oooYYYYYooo..............',
    '.........oYYoYYo................',
    '.........oYYoYYo................',
    '........oYYo..oYYo..............',
    '........ooo....ooo..............',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', R: '#c93838', r: '#f05959', W: '#f5f2ea', w: '#d4cfc4', k: '#141013', Y: '#f29d38', y: '#f7d66d' }
);

export const SPRITE_ANIMAL_SHEEP: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '..........ooooooooooo...........',
    '........ooWWWWwwwwWWWoo.........',
    '......ooWWWWWWwwwwWWWWWoo.......',
    '.....oWWWwwWWWWWWWWwwWWFFoo.....',
    '....oWWWWwwwwWWWWwwwwWWFFFFo....',
    '....oWWwwWWWWWWWWWWwwWFFWkFFo...',
    '...oWWWWWWWWWWWWWWWWWWFFkFFFo...',
    '...oWWwwWWWWwwwwWWWWWWFFFFFFo...',
    '...oWWWWWWWWWWWWWWWWWWwFFFoo....',
    '....oWWwwWWWWWWWWWWwwWWWoo......',
    '....oWWWWwwwwWWWWwwwwWWo........',
    '.....ooWWWWWWWWWWWWWWoo.........',
    '......oWWooooooooooWWo..........',
    '......oFFo........oFFo..........',
    '......oFFo........oFFo..........',
    '......oFFo........oFFo..........',
    '......oKko........oKko..........',
    '.......oo..........oo...........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#f5f2ea', w: '#d4cfc4', F: '#453e4f', k: '#141013', K: '#262129' }
);

export const SPRITE_ANIMAL_CAT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '....oo...........ooo..ooo.......',
    '...oGGo..........oGGo.oGGo......',
    '..oGGgo..........oGPooGPGo......',
    '..oGGo...........oGGGGGGGo......',
    '..oGGo..........oGGGGWkWGGoo....',
    '..oGGo..........oGGGGGkGGGGGo...',
    '...oGGo....oooooGGGGGGPPPGGGo...',
    '...oGGoooooGGGGGGGGGGGGGGGGoo...',
    '....oGGGGggGGGGGGGGGGGGWWWWo....',
    '....oGGGggGGGGGGGGGGGGWWWWo.....',
    '.....oGGGGGGggGGGGGGGGWWWo......',
    '.....oGGGGGGGGGGGGGGGGGGoo......',
    '.....oGGGooooooooooGGGGGo.......',
    '.....oGGGo........oGGGGo........',
    '.....oGGGo........oGGGo.........',
    '.....oGGGo........oGGGo.........',
    '.....oWWWo........oWWWo.........',
    '......ooo..........ooo..........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', G: '#d9934c', g: '#a85f24', P: '#e89ba3', W: '#f5f2ea', k: '#58b868' }
);

export const SPRITE_ANIMAL_RAT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '..................oooo..........',
    '.................ooPPPo.........',
    '............oooooMMMMMmo........',
    '.........oooMMMMMMmmmmMmo.......',
    '........oMMMMmmmmMMMMMkMPo......',
    'oooo...oMMMMMmmmmMMMMMMMPPo.....',
    'PPPoo.oMMMMMMMMMMMMMMMMMooo.....',
    '...oooMMMMMMMMMMMMMMMMMMo.......',
    '.....ooMMMMMMmmmmMMMMMMo........',
    '.......oooMMMooooMMMooo.........',
    '.........oMMo....oMMo...........',
    '.........oPPo....oPPo...........',
    '..........oo......oo............',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', M: '#6e7382', m: '#9fa4b5', P: '#d49098', k: '#e05545' }
);

export const SPRITE_ANIMAL_BIRD: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '............oooooo..............',
    '..........ooBBBBbBoo............',
    '.........oBBBBbbbBBoo...........',
    '........oBBBBWkBBBBYYYo.........',
    '........oBBBBkBBBBBYyyYo........',
    '.......ooBBBBBBBBBBooo..........',
    '.....ooBBBBbbbbBBBo.............',
    '...ooBBBBbbBBBBbBBo.............',
    '..oBBBBBBBBbbbbBBBo.............',
    '...ooBBBBBBBBBBooo..............',
    '.....oooYYYYYYoo................',
    '.......oYYYYYo..................',
    '........o..o....................',
    '.......o....o...................',
    '......oo....oo..................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', B: '#4776a3', b: '#87bce6', W: '#f5f2ea', k: '#141013', Y: '#f7d66d', y: '#f29d38' }
);

export const SPRITE_ANIMAL_COW: PixelGrid16 = parseSprite32(
  [
    '................................',
    '......................ooo.......',
    '....................ooHHHoo.....',
    '...................oHHhhhHHo....',
    '..................oWWWWWWWWoo...',
    '....oo...........oWWWWWWkWPPPo..',
    '...oWBo.........oWWWWWWkWWPPPo..',
    '..oWWBo..oooooooWWWWWWWWWWPPPo..',
    '..oWWBoooWWBBBBBBWWWWWWWWWWoo...',
    '..oWWBBBBWWBBBBBBWWWWWWWWWWo....',
    '..oWWWWWWWWBBBBWWWWWWWWWWWWo....',
    '...oWWBBBWWWWWWWWWWWWBBBBWWo....',
    '...oWWBBBWWWWWWWWWWWWBBBBWWo....',
    '...oWWWWWWWWWWWWWWWWWWWWWWWo....',
    '....oWWWWooooPPPPooooWWWWWo.....',
    '....oWWWo....PPPP....oBBBBo.....',
    '....oWWWo............oBBBo......',
    '....oWWWo............oBBBo......',
    '....oKKko............oKKko......',
    '....oKKko............oKKko......',
    '.....ooo..............ooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  { o: '#141013', W: '#f5f2ea', B: '#3b2e28', H: '#d9ccb8', h: '#f5efe4', P: '#e89ba3', k: '#141013', K: '#453e4f' }
);

export const SPRITE_ITEM_COPPER_ORE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMMCCcMMMo...',
    '..oMMCccCMMMMo..',
    '..oMMMMMMCCcMo..',
    '..oMMcCMMMcCMo..',
    '...oMMMMMMMo....',
    '....ooooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#453e4f', C: '#b85c38', c: '#e08a58' }
);

export const SPRITE_ITEM_COPPER_INGOT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....oooooo.....',
    '....oCccccCo....',
    '...oCccCCccCo...',
    '..oCCCCCCCCCCo..',
    '..oCCccccccCCo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#b85c38', c: '#e89a66' }
);

export const SPRITE_ITEM_COAL_ORE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oKKKKKko....',
    '...oKKkKKKKko...',
    '..oKKkKKKKkKKo..',
    '..oKKKKKKKKkKo..',
    '...oKKkKKKKKo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#0a090c', K: '#26232b', k: '#4b4654' }
);

export const SPRITE_ITEM_SILVER_ORE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMMSSsMMMo...',
    '..oMMSssSMMMMo..',
    '..oMMMMMMSSsMo..',
    '..oMMsSMMMsSMo..',
    '...oMMMMMMMo....',
    '....ooooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#474e5e', S: '#b4c0d4', s: '#eef4ff' }
);

export const SPRITE_ITEM_SILVER_INGOT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....oooooo.....',
    '....oSssssSo....',
    '...oSssSSssSo...',
    '..oSSSSSSSSSSo..',
    '..oSSssssssSSo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#9fb0c9', s: '#eef4ff' }
);

export const SPRITE_ITEM_RAW_GEM: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oGggGo.....',
    '....oGgGGgGo....',
    '...oGGGggGGGo...',
    '...oGGggggGGo...',
    '....oGGGGGGoo...',
    '.....oGGGGoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#2f9e8e', g: '#7ce8db' }
);

export const SPRITE_ITEM_IRONWOOD: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '...oDDDDDDDDoo..',
    '..oDdDDDDDDDdDo.',
    '..oDDDDDDDDDDDo.',
    '...oDDDDDDDDoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', D: '#4a3d42', d: '#7a6870' }
);

export const SPRITE_ITEM_RESIN: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oYYo......',
    '.....oYyyYo.....',
    '....oYYYYYYo....',
    '....oYYyyYYo....',
    '.....oYYYYo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#c97a22', y: '#f7c252' }
);

export const SPRITE_ITEM_REEDS: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo....oo...',
    '....oBbo..oBbo..',
    '.....oGo...oGo..',
    '....oGoGooGoGo..',
    '....oGooGooGGo..',
    '.....oGoGoGoo...',
    '.....oGGGGGo....',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#6b9448', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_CLAY: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '...oCCCCCCCCo...',
    '..oCCcCCCCcCCo..',
    '..oCCCCCCCCCCo..',
    '...ooCCCCCCoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8f523a', c: '#b87658' }
);

export const SPRITE_ITEM_BRICK: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oRRRRoRRRRRRRo.',
    '.oRRRRoRRRRRRRo.',
    '.oooooooooooooo.',
    '.oRRRRRRRoRRRRo.',
    '.oRRRRRRRoRRRRo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#a34433' }
);

export const SPRITE_ITEM_SUNLEAF: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oYyyYo.....',
    '....oYGGGGYo....',
    '...oGGGGGGGGo...',
    '....oGGggGGo....',
    '.....ooGGoo.....',
    '.......oGo......',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#59a649', g: '#8ee06c', Y: '#f2c14e', y: '#fff099' }
);

export const SPRITE_ITEM_MUSHROOM: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oPPppPPo....',
    '...oPPpPPpPPo...',
    '...oPPPPPPPPo...',
    '....oooWWooo....',
    '......oWWo......',
    '......oWWo......',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#7a4d82', p: '#c48fd1', W: '#e5dfd2' }
);

export const SPRITE_ITEM_GLOWCAP: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oCCccCCo....',
    '...oCCcCCcCCo...',
    '...oCCCCCCCCo...',
    '....oooWWooo....',
    '......oWWo......',
    '......oWWo......',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2b8a9c', c: '#7ce8ff', W: '#d9f2f7' }
);

export const SPRITE_ITEM_FLAX: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo..oo.....',
    '....oBBo.oBBo...',
    '.....oYooYo.....',
    '.....oYYYYo.....',
    '....oYYooYYo....',
    '.....oYYYYo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5c82b8', Y: '#d9bd78' }
);

export const SPRITE_ITEM_MILK: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '......oCCo......',
    '.....oWWWWo.....',
    '....oWWWWWWo....',
    '....oWWwwWWo....',
    '....oWWWWWWo....',
    '....oWWWWWWo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f7f5f0', w: '#d4e2eb', C: '#8c6239' }
);

export const SPRITE_ITEM_CHEESE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oooo.....',
    '.....ooYYYYoo...',
    '...ooYYyYYYYYo..',
    '..oYYYYYYYYyYo..',
    '..oYYyYYYYYYYo..',
    '..oYYYYYYYYYoo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#f2bd38', y: '#c98e1e' }
);

export const SPRITE_ITEM_HIDE: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oo......oo...',
    '..oBBo....oBBo..',
    '..oBBbBBBBbBBo..',
    '...oBBBBBBBBo...',
    '...oBBbBBbBBo...',
    '..oBBBBBBBBBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a5533', b: '#b87c52' }
);

export const SPRITE_ITEM_FEATHER: PixelGrid16 = parseSprite16(
  [
    '................',
    '...........ooo..',
    '..........oWWWo.',
    '.........oWWwWo.',
    '.......ooWWwWo..',
    '......oWWwWwo...',
    '....ooWWwWwo....',
    '...oWWwWwoo.....',
    '..oBbooo........',
    '..oo............',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5f2ea', w: '#c9cfd9', B: '#9c6137', b: '#cfa16b' }
);

export const SPRITE_ITEM_STEW: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo..oo.....',
    '....oooooooo....',
    '...oBBRRRRBBo...',
    '...oBBRGGbBBo...',
    '....oBBBBBBoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5c3c24', b: '#9c6137', R: '#b84232', G: '#72a84f' }
);

export const SPRITE_ITEM_FENCE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..ooo......ooo..',
    '..oBo......oBo..',
    '.oBbbBBBBBBbbBo.',
    '.oBBo......oBBo.',
    '.oBbbBBBBBBbbBo.',
    '..oBo......oBo..',
    '..ooo......ooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_GRAIN: PixelGrid16 = parseSprite16(
  [
    '................',
    '.........oo.....',
    '........oYYo....',
    '.......oYyyYo...',
    '......oYYoYYo...',
    '.....oYyyYo.....',
    '....oYYoYYo.....',
    '...oYyyYo.......',
    '..oYYoYYo.......',
    '..oYYoYo........',
    '...oYo..........',
    '..oYo...........',
    '.oo.............',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#cfa16b', y: '#f7d66d' }
);

export const SPRITE_ITEM_RAW_MEAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooo......',
    '...oRRRRRRo.....',
    '..oRRWWRRRRo....',
    '.oRRWWRRRRRRo...',
    '.oRRRRRRRRWWo...',
    '.oRRRRRRWWRRo...',
    '..oRRRRRRRRo....',
    '...ooRRRRoo.....',
    '.....oooo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#a62b2b', W: '#f2efe4' }
);

export const SPRITE_ITEM_ROAST_MEAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....oooooo.....',
    '...ooBBBBBBoo...',
    '..oBBbBBBBBBBo..',
    '.oBBbBBMMBBBBWW.',
    '.oBBBBBBBBBBbWW.',
    '..oBBBBBBBBbBo..',
    '...ooBBBBBBoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a4621', b: '#cfa16b', M: '#5c2d16', W: '#e8e6e1' }
);

export const SPRITE_ITEM_EGG: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oWWWWo.....',
    '....oWWwwWWo....',
    '...oWWwwwwWWo...',
    '...oWWWWWWWWo...',
    '...oWWWWWWWWo...',
    '...oWWwWWWWWo...',
    '....oWWWWWWo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5efe4', w: '#d4cfc4' }
);

export const SPRITE_ITEM_WOOL: PixelGrid16 = parseSprite16(
  [
    '................',
    '....ooo..ooo....',
    '...oWWWooWWWo...',
    '..oWWwwWWwwWWo..',
    '..oWWWWWWWWWWo..',
    '.oWWwWWWWWWwWWo.',
    '.oWWWWWWWWWWWWo.',
    '..oWWwwWWwwWWo..',
    '...oWWWWWWWWo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5f2ea', w: '#d4cfc4' }
);

export const SPRITE_ITEM_CLOTH: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oCCCCCCCCCCCCo.',
    '.oCcCCCCCCCCcCo.',
    '.oCCCCCCCCCCCCo.',
    '.oGGGGGGGGGGGG..',
    '.oCCCCCCCCCCCCo.',
    '.oCcCCCCCCCCcCo.',
    '.oCCCCCCCCCCCCo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#4776a3', c: '#7fb3db', G: '#e8e6e1' }
);

export const SPRITE_ITEM_BED: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooooooooooooo.',
    '.oBBooooooooBBo.',
    '.oBBoWWWWWWoBBo.',
    '.oBBoWWwwWWoBBo.',
    '.oBBooooooooBBo.',
    '.oBBoRRRRRRoBBo.',
    '.oBBoRRRRRRoBBo.',
    '.oBBoRRRRRRoBBo.',
    '.oBBoRrrrrRoBBo.',
    '.oBBBBBBBBBBBBo.',
    '.oBBo......oBBo.',
    '..oo........oo..',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a522e', W: '#f2efe4', w: '#d4cfc4', R: '#a62b2b', r: '#d9534f' }
);

export const SPRITE_ITEM_TABLE: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.oooooooooooooo.',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '.oooooooooooooo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a522e', b: '#b87645' }
);

export const SPRITE_ITEM_WOOD_ROOF: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '.....ooBBoo.....',
    '...ooBBbbBBoo...',
    '..oBBBBbbBBBBo..',
    '.oBBbBBBBBBbBBo.',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#784422', b: '#a8673a' }
);

export const SPRITE_ITEM_STONE_ROOF: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '.....ooSSoo.....',
    '...ooSSssSSoo...',
    '..oSSSSssSSSSo..',
    '.oSSsSSSSSSsSSo.',
    '.oSSSSSSSSSSSSo.',
    '.oSssSSSSSSssSo.',
    '.oSSSSSSSSSSSSo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#475266', s: '#728199' }
);

export const SPRITE_ITEM_BLUEPRINT: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oCCCCCCCCCCCCo.',
    '.oCCWWWWWWWWCCo.',
    '.oCCWCCCCCCWCCo.',
    '.oCCWWWWWWWWCCo.',
    '.oCCWCCGGCCWCCo.',
    '.oCCWWWWWWWWCCo.',
    '.oCCCCCCCCCCCCo.',
    '..oGGGGGGGGGGoo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#2d5980', W: '#e8e6e1', G: '#f7d66d' }
);

export const SPRITE_ITEM_FAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oWWWWWWo....',
    '...oWWyyWWWWo...',
    '...oWYYYYYWWo...',
    '..oWWYYYYYWWWo..',
    '..oWWWWyWWWWWo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5efe4', Y: '#ebd088', y: '#fff7d6' }
);

export const SPRITE_ITEM_PELT: PixelGrid16 = parseSprite16(
  [
    '................',
    '...ooo....ooo...',
    '..oFFo....oFFo..',
    '..oFFooooooFFo..',
    '..oFFffFFffFFo..',
    '...oFFFFFFFFo...',
    '...oFFffFFffo...',
    '..oFFffffffFFo..',
    '..oFFo....oFFo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', F: '#6b5344', f: '#9c7c65' }
);

export const SPRITE_ITEM_ANTLER: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo........oo..',
    '..oAo..oo..oAo..',
    '...oAooAAooAo...',
    '....oAAaaAAo....',
    '.....oAAAAo.....',
    '......oAAo......',
    '......oAAo......',
    '.....oBBbBo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', A: '#c7b89d', a: '#efe5d0', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_ITEM_FANG: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oBbo......',
    '.....oBBbBo.....',
    '.....oWWWWo.....',
    '......oWWwo.....',
    '......oWWo......',
    '.......oWo......',
    '.......oWo......',
    '........oo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a522e', b: '#cfa16b', W: '#f2eee6', w: '#d4cfc4' }
);

export const SPRITE_ITEM_JERKY: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooo........',
    '...oRRRRo..ooo..',
    '...oRRrRRoRRRRo.',
    '..oRRRRroRRRRro.',
    '..oRRrRRoRRRro..',
    '..oRRRRRoRRRo...',
    '...oooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#6e2620', r: '#9e4033' }
);

export const SPRITE_ITEM_WARMTH_BALM: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oBBBBoo....',
    '....oGGGGGGGo...',
    '....oGFFFFFGo...',
    '...oGFffFFFFGo..',
    '...oGFFFFFFFGo..',
    '....oGGGGGGGo...',
    '.....ooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8c5a32', G: '#4d3b32', F: '#e87f35', f: '#f7d66d' }
);

export const SPRITE_ITEM_SPOILED: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo..oo.....',
    '....oGGooGGo....',
    '...oGGgGGgGGo...',
    '..oGGMGGGGMGGo..',
    '..oGGGGMMGGGGo..',
    '...oGMGGGGMGo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#4f5c39', g: '#70824d', M: '#3a422c' }
);

export const SPRITE_ITEM_FUR_COAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '..ooo......ooo..',
    '.oFFooooooooFFo.',
    '.oFFffffffffFFo.',
    '..oFFFFFFFFFFo..',
    '..oFFfFFFFfFFo..',
    '..oFFFFBBFFFFo..',
    '..oFFffBBffFFo..',
    '..oFFFFBBFFFFo..',
    '..oFFffffffFFo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', F: '#594235', f: '#9c7c65', B: '#8a522e' }
);

export const SPRITE_ITEM_FUR_HOOD: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '...oFFFFFFFFo...',
    '..oFFffFFffFFo..',
    '..oFFooooooFFo..',
    '..oFFo....oFFo..',
    '..oFFo....oFFo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', F: '#5e6470', f: '#b8b3a8' }
);

export const SPRITE_ANIMAL_DEER: PixelGrid16 = parseSprite32(
  [
    '................o...o...o.......',
    '...............oAo.oAo.oAo......',
    '..............oAaooAaooAao......',
    '...............ooAAaaAAoo.......',
    '.................ooaaoo.........',
    '................ooDDdDoo........',
    '...............oDddhddddoo......',
    '...............oDddWoDdddKo.....',
    '...............oDDdddDddddo.....',
    '....oooooooooooDDDddDddoooo.....',
    '..oohhhdDhhdDDDddCCdDDo.........',
    '.oWWhdDDdChdDDdddCCdDDo.........',
    '.oWWDDDDddddDDDddCCDDDo.........',
    '..ooDDDDddddddDDDDDDDDo.........',
    '....oDDDDCCCCCCCCCdddDo.........',
    '....oDddoSSoooooooDddoSo........',
    '....oDdo.oSo......oDdoSo........',
    '....oDdo.oSo......oDdoSo........',
    '....oDdo.oSo......oDdoSo........',
    '....oKKo.oKo......oKKoKo........',
    '....oooo.ooo......oooooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    S: '#57361c',
    D: '#8a5830',
    d: '#b87d4b',
    h: '#d49d68',
    C: '#e8dcc3',
    A: '#e6dcc5',
    a: '#b5a68a',
    W: '#f7f4ec',
    K: '#261e1b',
  }
);

export const SPRITE_ANIMAL_BOAR: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '..........ooooooo...............',
    '.......oooKKkKKkKooo............',
    '.....ooKKbbbBBBBbKKKoo..........',
    '....oKBbhhbbBBBBbbhBBBo.........',
    '...oBBbhhbbBBBBBBbhhBBBo..oo....',
    '..oDBBBBBbBBBbBBBBbBBoEBo.oWo...',
    '.ooDBBBBbBBBBBBBBBBBBBbbBooWo...',
    'oBoDBBBBBBBBBBBBBBBBBBbPNPWo....',
    '.ooDDBBBBBBBBBBBBBBBBBBPNPo.....',
    '...oDDBBDDDDDDDDDDDDBBBooo......',
    '....oDBbBoSSoo...ooSSBBbBo......',
    '....oDBbo.oSo.....oSo.oBbo......',
    '....oBbo..oSo.....oSo..oBo......',
    '....oBbo..oSo.....oSo..oBo......',
    '....oKKo..oKo.....oKo..oKo......',
    '....oooo..ooo.....ooo..ooo......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#211917',
    k: '#42322d',
    S: '#2e1e18',
    D: '#3b261e',
    B: '#593b2e',
    b: '#7d5645',
    h: '#9e725e',
    P: '#b88374',
    N: '#6e433a',
    W: '#f2eee6',
    E: '#e85a48',
  }
);

export const SPRITE_ANIMAL_WOLF: PixelGrid16 = parseSprite32(
  [
    '................................',
    '.................ooo..ooo.......',
    '................oGghooGgho......',
    '...............oGggGGGgggGo.....',
    '...............oGghggggEoWGo....',
    '..ooo.........oGghhhggggggGKo...',
    '.oWhho........oGghhggGGgggWWo...',
    'oWWghho......oGghhggGGGGoooo....',
    '.oGggghoooooooGghhggGGGo........',
    '..oGGggghhhgggghhgggGGGo........',
    '...oGGGgghhGGGGhhggGGGGo........',
    '....oGGGGGGGGGGGGGGGGGo.........',
    '....oGGgGCCCCCCCCCCgGGo.........',
    '....oGgGoSSoo...ooSSgGGo........',
    '....oGgo.oSo.....oSo.oGo........',
    '....oGgo.oSo.....oSo.oGo........',
    '....oGgo.oSo.....oSo.oGo........',
    '....oWWo.oSo.....oWWooSo........',
    '....oooo.ooo.....ooooooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#1f1e24',
    S: '#3d424d',
    G: '#5f6775',
    g: '#8d96a6',
    h: '#bcc4d1',
    C: '#d8dde6',
    W: '#f2f4f7',
    E: '#f7cf54',
  }
);

export const SPRITE_ANIMAL_BEAR: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '..................ooo..ooo......',
    '.......oooooooo..oBboooBbo......',
    '.....oobhhbbBBBoobhhbbbbBbo.....',
    '....oBbhhbbbBBBBbhhbbWoBbbbo....',
    '...oBbbhbbbbBBBBbbbbbBMMbKKo....',
    '..oDBBBBBbbbBBBBbbbbBMMMMMMo....',
    '.oDDBBBBbBBBbbBBBBBBBMMmMMoo....',
    '.oDDBBBBBBBBBBBBBBBBBBoooo......',
    '.oDDBBBBBBBBBBBBBBBBBBo.........',
    '..oDDBBBBBBBBBBBBBBBBBo.........',
    '..ooDDBBDDDDDDDDDDBBBBo.........',
    '...oDBbbBoSSoo..ooSSbbBo........',
    '...oDBbBBoSSo....oSSbBBo........',
    '...oDBBBo.oSo....oSoBBBo........',
    '...oDBBBo.oSo....oSoBBBo........',
    '...oKWWKo.oKo....oKoWWKo........',
    '...oooooo.ooo....ooooooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    K: '#1f1612',
    S: '#2b180e',
    D: '#382012',
    B: '#52311c',
    b: '#7a4a2b',
    h: '#9c653e',
    M: '#b0865f',
    m: '#855f3d',
    W: '#e8e2d5',
  }
);

export const SPRITE_ANIMAL_RABBIT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................ooo..ooo........',
    '...............oRProoRPro.......',
    '...............oRProoRPro.......',
    '...............oRProoRPro.......',
    '................oRrooRro........',
    '...............oRrrhhrrRo.......',
    '..............oRrrhrrWErro......',
    '..............oRrrrrrrrPPo......',
    '.......ooooooooRrrrrrrroo.......',
    '.....oorrhhrrrrRrrWWrrRo........',
    '...ooorrhhrrrrrrRrWWrrRo........',
    '..oWWorrrrrrrrrrRRrrrRRo........',
    '.oWWWrRRrrrrrrrrRRrrrRRo........',
    '..oWWoRRRRrWWWWWWRRrrRRo........',
    '...oooDDDRrWWWWWWRRrrRo.........',
    '.....oDDDRoSSoo..ooRrrRo........',
    '.....oRrrrRooo....oWrrWo........',
    '.....ooooooo......oooooo........',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    S: '#6e5848',
    D: '#8a705c',
    R: '#b59a84',
    r: '#d9c5b2',
    h: '#ede0d1',
    P: '#e6a3a8',
    W: '#f7f5ef',
    E: '#b52f2f',
  }
);

export const SPRITE_ANIMAL_GOAT: PixelGrid16 = parseSprite32(
  [
    '................................',
    '..............oooo..ooo.........',
    '.............oHhhHooHhHo........',
    '..............oooHhoHhoo........',
    '................oHhoHho.........',
    '...............oWWwwWWoo........',
    '...............oWwwwEoWwo.......',
    '...............oWWwwWWwwPo......',
    '....oooooooooooWWWwwWWWooo......',
    '..oowwwWWwwwWWWWWWwwWwo.........',
    '.oWwwwWWWwwWWWWWWWWoCCo.........',
    '.oGWWWWWWWWWWWWWWWW.oo..........',
    '..oGWWWWwWWWWWWWWWGo............',
    '...oGGGWWGGGGGGGGGo.............',
    '....oWWwoSSoo...ooWWwoSo........',
    '....oWWo.oSo.....oWWo.oSo.......',
    '....oGWo.oSo.....oGWo.oSo.......',
    '....oKKo.oKo.....oKKo.oKo.......',
    '....oooo.ooo.....oooo.ooo.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    S: '#8c867c',
    G: '#b5afa3',
    W: '#dbd5c9',
    w: '#f7f4ec',
    C: '#e8e2d5',
    H: '#5c4b3f',
    h: '#8f7866',
    P: '#d49a96',
    K: '#2b2421',
    E: '#f2c94c',
  }
);

export const SPRITE_ANIMAL_CROW: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '..............oooooo............',
    '............ooKKssKKoo..........',
    '...........oKKssssKKKKo.........',
    '..........oKKsKKKWoKKKKoo.......',
    '..........oKKKKKKkKKKKBbbbo.....',
    '..........oKKKKKKKKKKKBBBoo.....',
    '........oooKKssKKKKKKKooo.......',
    '......ooKKKsshhssKKKKKo.........',
    '....ooKKssshhhhsssKKKKo.........',
    '..ooKKKssKKsssssKKKKKKo.........',
    '.oKKKKKKkKKKKKKKKKKKKo..........',
    '.ooKKKKKkKKKKKKkKKKKo...........',
    '...oooKKKKKKKKKKKKoo............',
    '......ooooKKKKoooo..............',
    '.........oBo.oBo................',
    '.........oBo.oBo................',
    '........oBBooBBo................',
    '........oooooooo................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#09090d',
    K: '#1a1d26',
    k: '#2a3040',
    s: '#3e475e',
    h: '#626f8f',
    B: '#596070',
    b: '#8c94a8',
    W: '#f0f4ff',
  }
);

export const SPRITE_ANIMAL_MIRE_CROC: PixelGrid16 = parseSprite32(
  [
    '................................',
    '................................',
    '................................',
    '................................',
    '...........oo.oo.oo..ooo........',
    '........oooSSoSSoSSooMMmo.......',
    '.....oooSSmMMmMMmMMmMMEmmooo....',
    '..oooSSmMMhhhMmmhhhMMmmmmMMmoo..',
    '.oSSmMMMMMMmMMMMMmMMMMMMMMMMMmo.',
    'oDMMMMMMMMMMMMMMMMMMMMmWWWWWWmo.',
    '.ooDDDDMMMMMMMMMMMMMMmmooooooo..',
    '...oooDDCCCCCCCCCCCCDDMoooo.....',
    '......oDMMoSSoo...ooDMMoSSo.....',
    '......oMMo.oSo.....oMMo.oSo.....',
    '.....oWMMo.oWo....oWMMo.oWo.....',
    '.....ooooo.ooo....ooooo.ooo.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],
  {
    o: '#141013',
    S: '#1d3b27',
    D: '#24472f',
    M: '#346643',
    m: '#549461',
    h: '#7eb87a',
    C: '#c9c297',
    W: '#f2efe4',
    E: '#f7cf54',
  }
);

export const SPRITE_ITEM_CABBAGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '...oGGGggGGGo...',
    '..oGGgGGGGgGGo..',
    '..oGgGGllGGgGo..',
    '..oGGGlGGGlGGo..',
    '..oGGgGGGGgGGo..',
    '...oGGGGGGGGo...',
    '....oGGGGGGoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#2f6e3f', g: '#54a35c', l: '#96d984' }
);

export const SPRITE_ITEM_GARLIC: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oGGo......',
    '......oWWo......',
    '.....oWWWWo.....',
    '....oWWwWWWo....',
    '...oWWwWWwWWo...',
    '...oWWWWWWWWo...',
    '...oWWwWWwWWo...',
    '....oWWWWWWo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#588c49', W: '#efe8db', w: '#cbbba3' }
);

export const SPRITE_ITEM_POPPY: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oRRrrRRo....',
    '...oRRrKKrRRo...',
    '...oRRRKKRRRo...',
    '....oRRRRRRo....',
    '.....ooGGoo.....',
    '......oGGo......',
    '.....oGGgGo.....',
    '......oGGo......',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#b82128', r: '#f05248', K: '#1e1621', G: '#3b733c', g: '#5da653' }
);

export const SPRITE_ITEM_MANDRAKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....ooo..ooo....',
    '...oGggooGggo...',
    '....ooGGGGoo....',
    '.....oMMMMo.....',
    '....oMMeeMMo....',
    '....oMMMMMMo....',
    '...oMMoMMoMMo...',
    '...oMo.oo.oMo...',
    '....o......o....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#2f6e49', g: '#59a66b', M: '#8f6c47', e: '#a867e6' }
);

export const SPRITE_ITEM_SALTED_RATIONS: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....ooooooo.....',
    '...oRRrSWWRRo...',
    '..oRRWWRrRRrRo..',
    '.oRRRrWWWRRSrRo.',
    '.oRrSRRRRRrWRRo.',
    '..oRRRRWWRRRRo..',
    '...ooRRRSRRoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#6e2220', r: '#963b33', W: '#d9c5a9', S: '#f5f4f0' }
);

export const SPRITE_ITEM_BRINE_TROUT: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCScCcoo...',
    '..ooCcSWccCcCo..',
    '.oCCccSccSccCCo.',
    '.oCcoCccScCcCCo.',
    '..ooCccScccSCo..',
    '....ooCcSccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#496f8a', c: '#8ab8cf', W: '#e8e6e1', S: '#f7f7f5' }
);

export const SPRITE_ITEM_BRINE_PIKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCScCcoo...',
    '..ooCcSWccCcCo..',
    '.oCCccSccSccCCo.',
    '.oCcoCccScCcCCo.',
    '..ooCccScccSCo..',
    '....ooCcSccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#5e7355', c: '#a6ba86', W: '#e8e6e1', S: '#f7f7f5' }
);

export const SPRITE_ITEM_BRINE_PERCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCScCcoo...',
    '..ooCcSWccCcCo..',
    '.oCCccSccSccCCo.',
    '.oCcoCccScCcCCo.',
    '..ooCccScccSCo..',
    '....ooCcSccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#9c784c', c: '#e0b879', W: '#e8e6e1', S: '#f7f7f5' }
);

export const SPRITE_ITEM_BRINE_CARP: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCScCcoo...',
    '..ooCcSWccCcCo..',
    '.oCCccSccSccCCo.',
    '.oCcoCccScCcCCo.',
    '..ooCccScccSCo..',
    '....ooCcSccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8c5d45', c: '#cc9168', W: '#e8e6e1', S: '#f7f7f5' }
);

export const SPRITE_ITEM_SALTED_VENISON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooMMmSmMMMoo..',
    '.oMMmSSmMmmMMMo.',
    '.oMmMMmSWmmMMMo.',
    '..oMMSmMMMmMMo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#692422', m: '#993d35', W: '#e6dfd3', S: '#f7f7f5' }
);

export const SPRITE_ITEM_SALTED_PORK: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oPPpSSppPPPo..',
    '..oWWWWWWWWWWo..',
    '..oPPpSWppPPPo..',
    '..oSSppppSSPPo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#9c483d', p: '#cf7463', W: '#ebd9c5', S: '#f7f7f5' }
);

export const SPRITE_ITEM_SALTED_BOAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBbSSbbBBBo..',
    '.oBBRrSSrRBBBo..',
    '..oBBbWWbbSSBo..',
    '..oSSbbbbbbBBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5e231d', b: '#87382e', R: '#a6322b', r: '#cc584e', W: '#e6d7c8', S: '#f7f7f5' }
);

export const SPRITE_ITEM_SALTED_BEEF: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oRRrSWWRRrrRo.',
    '.oRRrSSRrRRrRRo.',
    '.oRRWWrrRRSSrRo.',
    '..oRRrRRRRrRRo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#5e1a1a', r: '#8f302c', W: '#e3cbb5', S: '#f7f7f5' }
);

export const SPRITE_ITEM_SALTED_MUTTON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....ooooooo.....',
    '...oMMmSmMMoo...',
    '..oMmMMmSMmmWWo.',
    '..oMMSmMMMmMWBo.',
    '...ooMMMmMMooo..',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#7a332a', m: '#ad5344', W: '#f0ece1', B: '#d1c7b8', S: '#f7f7f5' }
);

export const SPRITE_ITEM_GRILLED_PIKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......ooooo....',
    '....oooGGbGgo...',
    '..ooGGgBBbBGgo..',
    '.oGGgBBooBBgGGoo',
    '.oGGgBBbBBBgGggo',
    '..ooGGgBBgGGoo..',
    '....ooGGGGoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#6b7547', g: '#a3b366', B: '#3b2414', b: '#4f321c' }
);

export const SPRITE_ITEM_GRILLED_PERCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......ooooo....',
    '....oooGGbGgo...',
    '..ooGGgBBbBGgo..',
    '.oGGgBBooBBgGGoo',
    '.oGGgBBbBBBgGggo',
    '..ooGGgBBgGGoo..',
    '....ooGGGGoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#b87635', g: '#eab25d', B: '#422210', b: '#593018' }
);

export const SPRITE_ITEM_GRILLED_CARP: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......ooooo....',
    '....oooGGbGgo...',
    '..ooGGgBBbBGgo..',
    '.oGGgBBooBBgGGoo',
    '.oGGgBBbBBBgGggo',
    '..ooGGgBBgGGoo..',
    '....ooGGGGoo....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#8c4b2c', g: '#c77a4a', B: '#381a0c', b: '#4f2714' }
);

export const SPRITE_ITEM_SMOKED_PIKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#4a4c32', c: '#8c7e4e', W: '#d9c89a' }
);

export const SPRITE_ITEM_SMOKED_PERCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#7a4923', c: '#c4833d', W: '#edd09c' }
);

export const SPRITE_ITEM_SMOKED_CARP: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#5c2f1f', c: '#995335', W: '#cfa682' }
);

export const SPRITE_ITEM_DRIED_PIKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#7a8262', c: '#b8be91', W: '#e8e4c8' }
);

export const SPRITE_ITEM_DRIED_PERCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#9e8557', c: '#d6be89', W: '#f2e4c2' }
);

export const SPRITE_ITEM_DRIED_CARP: PixelGrid16 = parseSprite16(
  [
    '................',
    '......ooooo.....',
    '....ooCccccoo...',
    '..ooCccWccccCo..',
    '.oCCccccccccCCo.',
    '.oCcoCccccccCCo.',
    '..ooCcccccccCo..',
    '....ooCccccoo...',
    '......ooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#876045', c: '#bd906b', W: '#e6cbb0' }
);

export const SPRITE_ITEM_JERKY_VENISON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooo........',
    '...oRRRRo..ooo..',
    '...oRRrRRoRRRRo.',
    '..oRRRRroRRRRro.',
    '..oRRrRRoRRRro..',
    '..oRRRRRoRRRo...',
    '...oooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#59161b', r: '#8f2930' }
);

export const SPRITE_ITEM_JERKY_BEEF: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooo........',
    '...oRRRRo..ooo..',
    '...oRRrRRoRRRRo.',
    '..oRRRRroRRRRro.',
    '..oRRrRRoRRRro..',
    '..oRRRRRoRRRo...',
    '...oooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#4f1e14', r: '#7d3423' }
);

export const SPRITE_ITEM_JERKY_MUTTON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooo........',
    '...oRRRRo..ooo..',
    '...oRRrRRoRRRRo.',
    '..oRRRRroRRRRro.',
    '..oRRrRRoRRRro..',
    '..oRRRRRoRRRo...',
    '...oooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#6e341f', r: '#a35633' }
);

export const SPRITE_ITEM_SMOKED_FOWL: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooo........',
    '...oRRRRo..ooo..',
    '...oRRrRRoRRRRo.',
    '..oRRRRroRRRRro.',
    '..oRRrRRoRRRro..',
    '..oRRRRRoRRRo...',
    '...oooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#945724', r: '#c9843e' }
);

export const SPRITE_ITEM_DRIED_VENISON: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooo...ooo..',
    '....oRRRo.oRrrO.',
    '...oRrRRo.oRRRo.',
    '...oRRrRo.oRrRo.',
    '....oRRo...oRo..',
    '.....oo.....o...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', R: '#7a2c2b', r: '#ad5049' }
);

export const SPRITE_ITEM_DRIED_MEAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooo...ooo..',
    '....oRRRo.oRrrO.',
    '...oRrRRo.oRRRo.',
    '...oRRrRo.oRrRo.',
    '....oRRo...oRo..',
    '.....oo.....o...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', R: '#8a4836', r: '#b86c54' }
);

export const SPRITE_ITEM_DRIED_FOWL: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooo...ooo..',
    '....oRRRo.oRrrO.',
    '...oRrRRo.oRRRo.',
    '...oRRrRo.oRrRo.',
    '....oRRo...oRo..',
    '.....oo.....o...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', R: '#b58a57', r: '#dec08e' }
);

export const SPRITE_ITEM_DRIED_BOAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooo...ooo..',
    '....oRRRo.oRrrO.',
    '...oRrRRo.oRRRo.',
    '...oRRrRo.oRrRo.',
    '....oRRo...oRo..',
    '.....oo.....o...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', R: '#5e221b', r: '#8f3b2e' }
);

export const SPRITE_ITEM_DRIED_PORK: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooo...ooo..',
    '....oPPPo.oPppO.',
    '...oPpWWo.oPPWo.',
    '...oPPWPo.oPpPo.',
    '....oPPo...oPo..',
    '.....oo.....o...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', P: '#b55b4e', p: '#de8e7d', W: '#f0dfd1' }
);

export const SPRITE_ITEM_BONE_MEAL: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oWWo......',
    '.....oWwwWo.....',
    '....oWwBBwWo....',
    '...oWWwwwwWWo...',
    '..oWWwWWWWwWWo..',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ebe7dc', w: '#d1cab8', B: '#b5ac98' }
);

export const SPRITE_ITEM_ANTLER_POWDER: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo.......',
    '......oAAo......',
    '.....oAaaAo.....',
    '....oAaBBaAo....',
    '...oAAaaaaAAo...',
    '..oAAaAAAAaAAo..',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', A: '#9e7c52', a: '#cfa978', B: '#735634' }
);

export const SPRITE_ITEM_CURED_LEATHER: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBbbBBo..',
    '.oBBbBBBBBBbBBo.',
    '.oBBbBBwwBBbBBo.',
    '..oBBBBwwBBBBo..',
    '..oBBbBBBBbBBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#6e3a1a', b: '#a35d2e', w: '#d9be91' }
);

export const SPRITE_ITEM_ANTIDOTE_TONIC: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oBbbBo.....',
    '......oooo......',
    '....ooGGGGoo....',
    '...oGEeeEEeGo...',
    '...oGEeeeeEGo...',
    '...oGEEEEEEGo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#767185', E: '#357a49', e: '#65c479' }
);

export const SPRITE_ITEM_GLOWCAP_ELIXIR: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oBbbBo.....',
    '......oooo......',
    '....ooMMMMoo....',
    '...oMTTttTTMo...',
    '...oMTttttTMo...',
    '...oMTTTTTTMo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', M: '#b4b7c4', T: '#1f7a8c', t: '#5ce1e6' }
);

export const SPRITE_ITEM_PINE_LOG: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBBbYYo..',
    '.oBBbBBBBBYyyYo.',
    '.oBBBBbBBBYbBYo.',
    '..oBBBBBBBbYYo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#7a4b2a', b: '#a86e42', Y: '#d9a441', y: '#f2cb6b' }
);

export const SPRITE_ITEM_BOLT_BUNDLE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..........oooo..',
    '.........oMMmo..',
    '........oSSmo...',
    '.......oSSSo....',
    '......oSSSo.....',
    '.....oYYYo......',
    '....oYYYo.......',
    '....oooo........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#8c94a8', m: '#e8ecf2', S: '#4e5566', Y: '#c79748' }
);

export const SPRITE_ITEM_PICKLED_GREENS: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oBBBBBBoo...',
    '....oCCCCCCCo...',
    '...oCCGGGGGCCo..',
    '...oCGGggGGCCo..',
    '...oCGGGGgGCCo..',
    '...oCCCCCCCCCo..',
    '....ooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a522e', C: '#87b8c9', G: '#3c7a42', g: '#7bc76b' }
);

export const SPRITE_ITEM_GARLIC_BROTH: PixelGrid16 = parseSprite16(
  [
    '................',
    '....o....o......',
    '.....o....o.....',
    '...oooooooooo...',
    '..oYYYYwWYYYYo..',
    '..oYYYYYYYYYYo..',
    '...oBBBBBBBBo...',
    '....oBBBBBBoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#d6a447', W: '#efe8db', w: '#80b563', B: '#6e3f22' }
);

export const SPRITE_ITEM_POULTICE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oWWWWWWo....',
    '...oWWWRRWWWo...',
    '...oWWRRRRWWo...',
    '...oWWWRRWWWo...',
    '....oWWggWWo....',
    '.....oWWWWo.....',
    '......oooo......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#e8e0cf', R: '#c93434', g: '#4ea358' }
);

export const SPRITE_ITEM_MANDRAKE_ELIXIR: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '.....oGGGGoo....',
    '......oCCo......',
    '.....oCCCCo.....',
    '....oCPppPCo....',
    '...oCPPppPPCo...',
    '...oCPPPPPPCo...',
    '....oCCCCCCo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#d4af37', C: '#93c8db', P: '#793ab8', p: '#cb88ff' }
);

export const SPRITE_ITEM_CANDELABRA: PixelGrid16 = parseSprite16(
  [
    '................',
    '..o....oo....o..',
    '.oYo..oYYo..oYo.',
    '.oWo..oWWo..oWo.',
    '..oGooGGGGooGo..',
    '...ooGGGGGGoo...',
    '......oGGo......',
    '......oGGo......',
    '....ooGGGGoo....',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#f7d66d', W: '#f2ece1', G: '#b88a32' }
);

export const SPRITE_ITEM_WOVEN_RUG: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.oooooooooooooo.',
    '.oGGGGGGGGGGGGo.',
    '.oGRRRRRRRRRRGo.',
    '.oGRRGGYYGGRRGo.',
    '.oGRRGGYYGGRRGo.',
    '.oGRRRRRRRRRRGo.',
    '.oGGGGGGGGGGGGo.',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#b58d3d', R: '#7a2224', Y: '#ebd088' }
);

export const SPRITE_ITEM_RUSH_MAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBSsSsSsSsSsBo.',
    '.oBsHsHsHsHsHBo.',
    '.oBSsSsSsSsSsBo.',
    '.oBsHsHsHsHsHBo.',
    '.oBSsSsSsSsSsBo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#16110c', B: '#5e4425', S: '#c7a45b', s: '#a6823e', H: '#e3c882' }
);

export const SPRITE_ITEM_PELT_MAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '..oo........oo..',
    '.oLLo.oooo.oLLo.',
    '.oLGFoGGGGooGLo.',
    '..oGGFWWWWFGGo..',
    '..oGGWWwwWWGGo..',
    '..oGGWwwwwWGGo..',
    '..oGGFWWWWFGGo..',
    '.oLGFGGGGGGFGLo.',
    '.oLLo.oGGo.oLLo.',
    '..oo..oFFo..oo..',
    '.......oo.......',
    '................',
    '................',
    '................',
  ],
  { o: '#141114', L: '#704d2e', G: '#595b61', F: '#3c3e45', W: '#9da1a8', w: '#c4c7cc' }
);

export const SPRITE_ITEM_OAK_BENCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '..oooooooooooo..',
    '...oBBo..oBBo...',
    '...oBBo..oBBo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#824b27', b: '#b37143' }
);

export const SPRITE_ITEM_BOOKSHELF: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBRRGGCCYYBBBo.',
    '.oBBBBBBBBBBBBo.',
    '.oBCCYYRRGGBBBo.',
    '.oBBBBBBBBBBBBo.',
    '.oBGGBBCCYYBBBo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', R: '#9e2b2b', G: '#3b7340', C: '#2f5980', Y: '#cfa13c' }
);

export const SPRITE_ITEM_SALTING_BARREL: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBbbBBBBo..',
    '..oIIIIIIIIIIo..',
    '.oBBBBbWWbBBBBo.',
    '.oBBBBbWWbBBBBo.',
    '..oIIIIIIIIIIo..',
    '..oBBBBbbBBBBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#784623', b: '#a36639', I: '#6e7685', W: '#ece7dc' }
);

export const SPRITE_ITEM_SMOKE_RACK: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooooooooooooo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBoRRoRRoo...',
    '..oBBoRRoRRoo...',
    '..oBBoRRoRRo....',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#7d4a26', R: '#99392e' }
);

export const SPRITE_ITEM_DRYING_RACK: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooooooooooooo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oBBooooooBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8a6236' }
);

export const SPRITE_ITEM_MARKET_STALL: PixelGrid16 = parseSprite16(
  [
    '................',
    '.oooooooooooooo.',
    '.oRRWWRRWWRRWwo.',
    '.oRRWWRRWWRRWwo.',
    '..oBBo....oBBo..',
    '..oBBooooooBBo..',
    '..oBGGYYCCBBBo..',
    '..oBBBBbbBBBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#9e2b2b', W: '#ede5d5', w: '#cfc3ae', B: '#7d4a26', b: '#ad6d3e', G: '#4a8a4b', Y: '#deb54b', C: '#4d7fa8' }
);

export const SPRITE_ITEM_APOTHECARY_BENCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo..oo....oo..',
    '.oCCooPPo..oGGo.',
    '.oCCooPPooooGGo.',
    '.oBBBBBBBBBBBBo.',
    '.oBbbBBBBBBbbBo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#5fa4bd', P: '#924dc9', G: '#4d9c5a', B: '#6e4021', b: '#9c6239' }
);

export const SPRITE_ITEM_WEAPON_RACK: PixelGrid16 = parseSprite16(
  [
    '................',
    '...o..o..o..o...',
    '...oSSoSSoSSo...',
    '..oBBBBBBBBBBoo.',
    '...oSSoSSoSSo...',
    '...oSSoSSoSSo...',
    '..oBBo....oBBo..',
    '..oBBooooooBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#7a4826', S: '#9aa4b5' }
);

export const SPRITE_ITEM_CARPENTER_BENCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '....ooooo.......',
    '...oSSSSSo......',
    '.oooooooooooooo.',
    '.oBBBBbBBBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#9ba3b0', B: '#8a522e', b: '#c28550' }
);

export const SPRITE_ITEM_TANNING_VAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBTTTTTTTTTTBo.',
    '.oBTttTTTTttTBo.',
    '.oBTTTTTTTTTTBo.',
    '.oBBBBBBBBBBBBo.',
    '..oooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#6e4021', T: '#874c25', t: '#b56e3a' }
);

export const SPRITE_ITEM_GRAIN_SACKS: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo....oo...',
    '....oTTo..oTTo..',
    '...oTTTToTTTTo..',
    '..oTTttTTTTtTTo.',
    '..oTTTTTTTTTTTo.',
    '..oTTTTTTttTTTo.',
    '...ooooooooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', T: '#b39562', t: '#dec390' }
);

export const SPRITE_ITEM_BUTCHER_BLOCK: PixelGrid16 = parseSprite16(
  [
    '................',
    '...........oo...',
    '........oooSSo..',
    '.......oSSSboo..',
    '..oooooooooooo..',
    '.oBBBBbbBBbBBBo.',
    '.oBBRrrBBBBBBBo.',
    '.oBBRrBBBBBBBBo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8c5830', b: '#bd8352', R: '#8a1e1e', r: '#c94040', S: '#c5ced9' }
);

export const SPRITE_ITEM_CARCASS_DEER: PixelGrid16 = parseSprite16(
  [
    '.....oo..oo.....',
    '....oAAooAAo....',
    '...ooBBBBBBoo...',
    '..oBBbbBBbbBBo..',
    '.oBBbRRRRRbbBBo.',
    '.oBBRrWWrrRBBBo.',
    '..oBBRRRRRBBBo..',
    '..oBBoBBBBooBo..',
    '...oBbo..oBbo...',
    '...oBbo..oBbo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', A: '#cfb893', B: '#8c562e', b: '#b37649', R: '#9c2828', r: '#c94c4c', W: '#ebe2d5' }
);

export const SPRITE_ITEM_CARCASS_BOAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooDDDDddddoo..',
    '.oWDDdRRRRdDDDo.',
    '.oDDDRrWWrrDDDo.',
    '..oDDDRRRRdDDo..',
    '...oDDoDDDoDo...',
    '...oDDo..oDDo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', D: '#4a332a', d: '#6e4f42', W: '#ebe6da', R: '#9c2828', r: '#cc4b4b' }
);

export const SPRITE_ITEM_CARCASS_PORK: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooPPPPppppoo..',
    '.oPPPdRRRRdPPPo.',
    '.oPPPRrWWrrPPPo.',
    '..oPPPRRRRdPPo..',
    '...oPPoPPPoPo...',
    '...oPPo..oPPo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#d48d8d', p: '#ebbbbb', d: '#b36b6b', W: '#f2ece4', R: '#a62e2e', r: '#d15454' }
);

export const SPRITE_ITEM_CARCASS_HARE: PixelGrid16 = parseSprite16(
  [
    '....oo...oo.....',
    '...oTTo.oTTo....',
    '...oTTo.oTTo....',
    '..ooTTTTTTTTTo..',
    '.oWTTtRRRRtTTWo.',
    '..oTTtRRRRtTTo..',
    '...oTTo..oTTo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', T: '#a37c54', t: '#c9a075', W: '#ebe4d8', R: '#a63333' }
);

export const SPRITE_ITEM_CARCASS_FOWL: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '....ooPPPPoo....',
    '...oPPppPPpPo...',
    '..oWPPpRRpPPWo..',
    '..oWWPppppPWWo..',
    '...ooPPRRPPoo...',
    '....oYYooYYo....',
    '.....oo..oo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#d4a67d', p: '#e8c49e', W: '#ede8de', R: '#a83434', Y: '#d99a36' }
);

export const SPRITE_ITEM_CARCASS_BEEF: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo.oooooo.oo..',
    '.oWWoBBBBBBoo...',
    '..ooBBbRRbBBBo..',
    '..oBBbRWWrrBBo..',
    '..oBBBRRRRBBBo..',
    '...oBBRRRRBBoo..',
    '...oBBo..oBBo...',
    '...oBBo..oBBo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ede8de', B: '#6e3b24', b: '#945538', R: '#9e2424', r: '#cf4848' }
);

export const SPRITE_ITEM_CARCASS_MUTTON: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oWWwwWWwwWWo..',
    '.oWWwRRRRRRwWWo.',
    '.oWwwRrWWrRwwWo.',
    '..oWWwRRRRwWWo..',
    '...oDDo..oDDo...',
    '...oDDo..oDDo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ede8de', w: '#cfc6b6', R: '#9e2a2a', r: '#cc4e4e', D: '#292221' }
);

export const SPRITE_ITEM_CARCASS_WOLF: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oo..oo.......',
    '..oGGooGGoooo...',
    '.oGGGggGGRRRGGo.',
    '.oWGGggGRrWrrGo.',
    '..oGGGGgRRRRGGoo',
    '...oGGo..oGGo...',
    '...oGGo..oGGo...',
    '....oo....oo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#5c6270', g: '#8a91a1', W: '#ede8de', R: '#9c2626', r: '#cc4c4c' }
);

export const SPRITE_ITEM_CARCASS_BEAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo....oo......',
    '.oBBooooBBoooo..',
    '.oBBbBBbRRRRBBo.',
    'oBBbbBBRrWWrrBBo',
    '.oBBBBBBRRRRBBo.',
    '..oBBoBBBBooBo..',
    '..oBBo....oBBo..',
    '...oo......oo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#472d1f', b: '#6b4632', R: '#992424', r: '#c94b4b', W: '#ebe3d8' }
);

export const SPRITE_ITEM_CARCASS_CROC: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooo....',
    '.oGGgGGgRRRRGGoo',
    'oWGggGGRrWWrrGGo',
    '.oGGGGgRRRRGGoo.',
    '..oGGo..oGGo....',
    '...oo....oo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#345435', g: '#547d4e', W: '#e8e2d0', R: '#9c2626', r: '#cc4c4c' }
);

export const SPRITE_ITEM_RAW_VENISON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooRRRRrrrrWo..',
    '.oRRRRrrRRRrWBo.',
    '.oRRRRRRRRRRoo..',
    '..oRRRRrrrrRo...',
    '...ooooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#8a1c24', r: '#ba343e', W: '#f0e9df', B: '#cfc4b4' }
);

export const SPRITE_ITEM_RAW_BOAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBrrBBoo..',
    '.oBBBrRWWrrBBBo.',
    '.oBBBRRrWWBBBBo.',
    '..oBBBBrrrrBBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#6e2323', b: '#943535', R: '#a6302b', r: '#cc524b', W: '#ede3d5' }
);

export const SPRITE_ITEM_RAW_PORK: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooPPPPWWPPoo..',
    '.oPPPppWWppPPPo.',
    '.oPPpPPWWPPPpPo.',
    '..oPPPppppPPPo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#c96b6b', p: '#e89b9b', W: '#f5ece4' }
);

export const SPRITE_ITEM_RAW_BEEF: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oRRWWRRRRWWo..',
    '.oRRRWrRRrWrrRo.',
    '.oRRRRrWWrrrrRo.',
    '..oRRRRRRRRRRo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#a62121', r: '#cf4242', W: '#f2e8dc' }
);

export const SPRITE_ITEM_RAW_MUTTON: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooooooo....',
    '...ooRRRrrWWo...',
    '..oRRRrrRRWBo...',
    '..oRRRRRRRoo....',
    '...ooRRRRo......',
    '.....oooo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#b0303a', r: '#d65c65', W: '#f2ece4', B: '#cfc6b8' }
);

export const SPRITE_ITEM_RAW_POULTRY: PixelGrid16 = parseSprite16(
  [
    '................',
    '....ooooooo.....',
    '...oPPPpPPPoo...',
    '..oPPppPPPPPWo..',
    '..oPPPPPPPPPoo..',
    '...oPPpPPpPo....',
    '....oYo..oYo....',
    '.....o....o.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#dba886', p: '#f0cbb0', W: '#f5efe6', Y: '#d99c3b' }
);

export const SPRITE_ITEM_ROAST_VENISON: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBbbGGoo..',
    '.oBBBbbBBGggGGo.',
    '.oBBbRRRRbBBbBo.',
    '..oBBBBBBBBbBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#69341d', b: '#944f2e', R: '#a82c2c', G: '#3e6e34', g: '#6ba353' }
);

export const SPRITE_ITEM_SMOKED_HAM: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....ooooooo....',
    '...ooMMMMmmmWWo.',
    '..oMMmmMMMMmWBo.',
    '..oMMGGMMMMMoo..',
    '...ooMMMMMMo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#7a2b1c', m: '#ab462e', G: '#d47f3b', W: '#f0e9df', B: '#cfc2b0' }
);

export const SPRITE_ITEM_SMOKED_PORK_HAM: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oPPpWWppPPPo..',
    '..oMMMMWWMMMMo..',
    '..oPPpWWWWpPPo..',
    '..oMMMMmmMMMMo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#b55341', p: '#d97b64', M: '#873322', m: '#ad4b34', W: '#f2e4d0' }
);

export const SPRITE_ITEM_ROAST_BOAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBggBBoo..',
    '.oBBbGGbbBBbWWo.',
    '.oBBbRRRRbBBWBo.',
    '..oBBBBbBBBBoo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#592616', b: '#874226', R: '#9e2e29', G: '#4d7a39', g: '#76ab57', W: '#f0e9df' }
);

export const SPRITE_ITEM_ROAST_PORK: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBbbBBoo..',
    '.oBBbYYbbBBbWWo.',
    '.oBBbPPbbBBbWBo.',
    '..oBBBBBBBBBoo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#944f27', b: '#bf723d', Y: '#e3b25b', P: '#c96b59', W: '#f2eadc' }
);

export const SPRITE_ITEM_SEARED_STEAK: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBbbBBBBbbBo.',
    '.oBBbYYBBbbBBBo.',
    '.oBBbYYbBBBBbBo.',
    '..oBBBBBBBBbBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5e2c18', b: '#8c4829', Y: '#f2d06b' }
);

export const SPRITE_ITEM_MUTTON_STEW: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '...oooWWWWooo...',
    '..oBBGGGGmMBBo..',
    '..oIImBBBBmIIo..',
    '...oIIIIIIIIo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ede8de', B: '#8c4223', G: '#4a7a38', m: '#bd6537', I: '#4c5261' }
);

export const SPRITE_ITEM_ROAST_FOWL: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '...oGGGGgGGGoo..',
    '..oGGggGGGGGGWo.',
    '..oGGgEEGGGGoo..',
    '...oGGGGGGGo....',
    '....ooooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#a66024', g: '#d48a3b', E: '#4a7d39', W: '#f2ece2' }
);

export const SPRITE_ITEM_RAVEN_COOP: PixelGrid16 = parseSprite16(
  [
    '.......oo.......',
    '.....ooSSoo.....',
    '...ooSsSSsSoo...',
    '..oSSSSSSSSSSo..',
    '..oBBBBBBBBBBoo.',
    '..oBBoBBBBooBBo.',
    '..oBBoBBBBooBBo.',
    '.ooBBBBBBBBBBbo.',
    '.oYooWWooBBoBbo.',
    '...ooBBBBBBBBbo.',
    '...oBbooooBbbbo.',
    '...oBbo..oBbbbo.',
    '...oBbo..oBbbbo.',
    '..ooSSooooSSSoo.',
    '..oSSSSSSSSSSSo.',
    '..ooooooooooooo.',
  ],
  { o: '#141013', S: '#4e586e', s: '#7683a1', B: '#6b4022', b: '#8f5830', W: '#f0ece1', Y: '#f2b84b' }
);

export const SPRITE_ITEM_BAKERY_OVEN: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oSSsso.....',
    '....ooSSSSoo....',
    '...ooRRRRRRoo...',
    '..oRRrRRRRrRRo..',
    '..oRRRRrRRRRRo..',
    '.ooRRRooooRRRoo.',
    '.oRRRoFFFFoRRRo.',
    '.oRRRoFOOFoRRRo.',
    '.oRRRoFOOFoRRRo.',
    '.oSSSSSSSSSSSSo.',
    '.oSsSSSSSSSSsSo.',
    '.oSSSSSSSSSSSSo.',
    '..oooooooooooo..',
    '................',
    '................',
  ],
  { o: '#141013', R: '#8c442b', r: '#b56141', S: '#555a6b', s: '#7c8299', F: '#e86a2e', O: '#ffd966' }
);

export const SPRITE_ITEM_GARLIC_FLATBREAD: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbGGbbGGbBBo.',
    '.oBbbBBbbWbbbBo.',
    '.oBBbGGbbGGbBBo.',
    '..ooBBBBBBBBoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#b87a3d', b: '#deb06d', G: '#4a8540', W: '#f4eedd' }
);

export const SPRITE_ITEM_BERRY_TART: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooCCCCCCCCoo..',
    '.oCCrrrrrrrrCCo.',
    '.oCrpRrrpRrrRCo.',
    '.oCrRRRRrRRRRCo.',
    '.oCrRrprRrprRCo.',
    '.oCCrrrrrrrrCCo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#cf954c', r: '#80203a', R: '#a82a4c', p: '#e66789' }
);

export const SPRITE_ITEM_CHEESE_PASTRY: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '...ooBBBBBBoo...',
    '..oBBbYYYYbBBo..',
    '.oBBYYyYYyYYBBo.',
    '.oBBbYYYYYYbBBo.',
    '..oBBBBBBBBBBoo.',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#c78842', b: '#e3b06b', Y: '#ebd05b', y: '#fff099' }
);

export const SPRITE_ITEM_MEAT_PIE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbBooooBbBBo.',
    '.oBbBBMrrMBBBbo.',
    '.oBBBBMMMMBBBBo.',
    '.oBBbBBBBBBbBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#b87635', b: '#e3af68', C: '#875123', M: '#7a2c24', r: '#a84438' }
);

export const SPRITE_ITEM_VENISON_PASTY: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbBBBBBBbBBo.',
    '.oBbMMGGGMMBBbo.',
    '.oBBBBBBBBBBBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#b06d2e', b: '#db9e56', C: '#7d491f', M: '#692424', G: '#538a46' }
);

export const SPRITE_ITEM_BOAR_PASTY: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbMMGGMMbBBo.',
    '.oBbMMRRRRMMBbo.',
    '.oBBBBbWWbBBBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#9e5c24', b: '#cc8843', C: '#6e3d17', M: '#5c221b', R: '#8c3128', G: '#4f8241', W: '#ebd9c5' }
);

export const SPRITE_ITEM_PORK_PIE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbPPWWPPbBBo.',
    '.oBbPPPPPPPPBbo.',
    '.oBBBbYYYYbBBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#c4843d', b: '#e8b672', C: '#8c5723', P: '#b55b4e', W: '#f2e4d0', Y: '#ebd05b' }
);

export const SPRITE_ITEM_HONEYCOMB: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooYYyYYyYYoo..',
    '.oYYyOOyyOOyYYo.',
    '.oYyOYYyOYYyOYo.',
    '.oYYyOOyyOOyYYo.',
    '.oYyOYYyOYYyOYo.',
    '..oYYyOOyyOOYo..',
    '...ooYYYYYYoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#e8a825', y: '#ffd85c', O: '#a86513' }
);

export const SPRITE_ITEM_HONEY_JAR: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oLLLLLLo....',
    '....oCCCCCCo....',
    '...ooGGGGGGoo...',
    '..oGGYYYYYYGGo..',
    '..oGYYyyyyYYGo..',
    '..oGYYYYYYYYGo..',
    '..oGYYOOOOYYGo..',
    '..oGYYYYYYYYGo..',
    '..oGGGGGGGGGGo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', L: '#d9c9a8', C: '#8c5a32', G: '#7c92a6', Y: '#e39e1c', y: '#ffd652', O: '#b56e12' }
);

export const SPRITE_ITEM_BEESWAX: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....oooooooo....',
    '..ooYYYYYYYYoo..',
    '.oYYyyyyyyyyYYo.',
    '.oYYyYYYYYYyYYo.',
    '.oYYOOOOOOOOYYo.',
    '..ooOOOOOOOOoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#d9a441', y: '#f5d27a', O: '#9e6c1e' }
);

export const SPRITE_ITEM_BEESWAX_CANDLE: PixelGrid16 = parseSprite16(
  [
    '.......oo.......',
    '......oFFo......',
    '......oOOo......',
    '.......oo.......',
    '.....ooWWoo.....',
    '.....oWYYWo.....',
    '.....oWYYWo.....',
    '.....oWYYWo.....',
    '.....oWYYWo.....',
    '.....oWYYWo.....',
    '...ooCCCCCCoo...',
    '..oCCcCCCCcCCo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', F: '#ff962e', O: '#ffe77a', W: '#f2e4b3', Y: '#d9b55b', C: '#a87c32', c: '#d6a951' }
);

export const SPRITE_ITEM_BARLEY_GRAIN: PixelGrid16 = parseSprite16(
  [
    '..........oo....',
    '.........oYYo...',
    '.......ooYYYo...',
    '......oYYyYo....',
    '....ooYYyYo.....',
    '...oYYyYYo......',
    '..oYYyYo........',
    '..oYYYo.........',
    '.oBBo...........',
    '.oBo............',
    '..o.............',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#d19e3b', y: '#f2ce72', B: '#876028' }
);

export const SPRITE_ITEM_BARLEY_MALT: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBMMMMMMMMBBo.',
    '.oBMmMMMmMMMmBo.',
    '.oBMMmMMMmMMMBo.',
    '.oBMmMMMmMMMmBo.',
    '..ooBBBBBBBBoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#7d562d', M: '#b57b38', m: '#e3ad62' }
);

export const SPRITE_ITEM_WILD_HOPS: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oo..oo.....',
    '...ooGGooGGoo...',
    '..oGGgGGGGgGGo..',
    '.oGGgGGggGGgGGo.',
    '.oGGgGGggGGgGGo.',
    '..oGGGGggGGGGo..',
    '...ooGGggGGoo...',
    '.....ooGGoo.....',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#4a8538', g: '#82bf56' }
);

export const SPRITE_ITEM_CERAMIC_CROCK: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oRRRRRRo....',
    '.....oRRRRo.....',
    '...ooRRRRRRoo...',
    '..oRRrRRRRrRRo..',
    '..oRRRRRRRRRRo..',
    '..oRRddddddRRo..',
    '..oRRRRRRRRRRo..',
    '...ooRRRRRRoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#9e5438', r: '#c97855', d: '#6e3522' }
);

export const SPRITE_ITEM_TABLE_ALE: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oWWWWWWWWo...',
    '...oBBBBBBBBoo..',
    '...oBbbBBbbBoBo.',
    '...oBbbBBbbBoBo.',
    '...oBBBBBBBBooo.',
    '...oBBBBBBBBoo..',
    '...oBBBBBBBBoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ebe2cc', B: '#754624', b: '#a36839' }
);

export const SPRITE_ITEM_TAVERN_ALE: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oWWWWWWWWo...',
    '...oWYYWWYYWo...',
    '...oGGGGGGGGoo..',
    '...oGAAAAAAAGo..',
    '...oGAAAAAAAGoo.',
    '...oGGGGGGGGooo.',
    '...oBBBBBBBBoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5efe0', Y: '#e3b23c', G: '#4d5366', A: '#c47b27', B: '#6b4022' }
);

export const SPRITE_ITEM_HONEY_MEAD: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oCCCCo.....',
    '.....oGGGGoo....',
    '....oGYYYYGGo...',
    '...oGYYyyYYGGo..',
    '...oGYYYYYYGGo..',
    '...oGYYOOYYGGo..',
    '...oGGGGGGGGGo..',
    '....ooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8c592e', G: '#7c92a6', Y: '#e8a825', y: '#ffe073', O: '#b56c14' }
);

export const SPRITE_ITEM_SPICED_MEAD: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oGGGGoo....',
    '....oGCCCCGGo...',
    '...oGRRYYRRGGo..',
    '...oGRYyyYRGGo..',
    '...oGRRYYRRGGo..',
    '...oGGGGGGGGGo..',
    '....ooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#d49d35', G: '#5c667a', R: '#9e2e2e', Y: '#f0b235', y: '#ffe88a' }
);

export const SPRITE_ITEM_BERRY_CIDER: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oCCCCo.....',
    '....oGGGGGGoo...',
    '...oGRRRRRRGGo..',
    '...oGRpRRpRGGo..',
    '...oGRRRRRRGGo..',
    '...oGGGGGGGGGo..',
    '....ooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8c592e', G: '#7c92a6', R: '#a62646', p: '#e66e8c' }
);

export const SPRITE_ITEM_CHAMOMILE: PixelGrid16 = parseSprite16(
  [
    '.......oo.......',
    '....ooWWWWoo....',
    '...oWWYYYYWWo...',
    '...oWWYYYYWWo...',
    '....ooWWWWoo....',
    '......oGGo......',
    '....ooGGGo......',
    '......oGo.......',
    '......oGo.......',
    '.......o........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#f5f0e1', Y: '#f0b830', G: '#4a8540' }
);

export const SPRITE_ITEM_YARROW: PixelGrid16 = parseSprite16(
  [
    '....oo....oo....',
    '..ooWWooWWooYYo.',
    '..oWWYWWYWWYYYo.',
    '...ooGGGGGGoo...',
    '.....oGGGGoo....',
    '......oGo.......',
    '......oGo.......',
    '.......o........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#e6e2d5', Y: '#ebd05b', G: '#3f7337' }
);

export const SPRITE_ITEM_WILLOW_BARK: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbBBdBBbBBBo.',
    '.oBBdBBbBBdBBBo.',
    '.oBBbGGGGGBbBBo.',
    '..ooBBBBBBBBoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5e3c24', b: '#875736', d: '#3d2414', G: '#597a49' }
);

export const SPRITE_ITEM_LAVENDER: PixelGrid16 = parseSprite16(
  [
    '.......oo.......',
    '.....ooPPoo.....',
    '....oPPpPPPo....',
    '....oPpPPpPo....',
    '.....ooPPoo.....',
    '......oGGo......',
    '.....oGGGo......',
    '......oGo.......',
    '......oGo.......',
    '.......o........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', P: '#7f52a8', p: '#c299eb', G: '#4a7a42' }
);

export const SPRITE_ITEM_CHAMOMILE_TEA: PixelGrid16 = parseSprite16(
  [
    '......o..o......',
    '.......o..o.....',
    '....oooooooo....',
    '...oCCCCCCCCo...',
    '..oCCYYYYYYCCo..',
    '..oCRRRRRRRRCo..',
    '..oCRRRRRRRRCo..',
    '...ooRRRRRRoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#d6ccb8', Y: '#ebd060', R: '#965434' }
);

export const SPRITE_ITEM_WILLOW_DRAUGHT: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oCCCCo.....',
    '....ooGGGGoo....',
    '...oGGbbbbGGo...',
    '...oGbBBBBbGo...',
    '...oGbbbbbbGo...',
    '...oGGGGGGGGo...',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#8c592e', G: '#6b7e94', B: '#8c4427', b: '#c77346' }
);

export const SPRITE_ITEM_YARROW_POULTICE: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oWWWWWWWWWWo..',
    '..oWWGGGGGGWWo..',
    '..oWWGYYYYGWWo..',
    '..oWWGGGGGGWWo..',
    '..oWWWWWWWWWWo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#e8e0cf', G: '#4b8242', Y: '#f2c94c' }
);

export const SPRITE_ITEM_LAVENDER_PERFUME: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oYYYYo.....',
    '.....oGGGGoo....',
    '...ooGPPPPGGoo..',
    '..oGGPPppPPPGGo.',
    '..oGGPPPPPPPGGo.',
    '...ooGGGGGGGoo..',
    '.....ooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#e8c456', G: '#8fa4ba', P: '#8a58b5', p: '#cfa8f2' }
);

export const SPRITE_ITEM_LINEN_BANDAGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oWWWWWWwWWWo..',
    '..oWCCCCCCcWWo..',
    '..oWWWWWWwWWWo..',
    '..oWWwWWWWWWWo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', W: '#ede5d5', w: '#cfc5b2', C: '#a82e2e', c: '#d64949' }
);

export const SPRITE_ITEM_SICKLE: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '...ooSSSSSSoo...',
    '..oSSssSSSSSSo..',
    '.oSSs...ooSSSo..',
    '.oSSo.....ooo...',
    '..oo..oo........',
    '.....oBBo.......',
    '....oBBo........',
    '...oBBo.........',
    '...ooo..........',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#7b879c', s: '#c7d2e6', B: '#7a4b29' }
);

export const SPRITE_ITEM_HUNTING_TRAP: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooSSSSSSSSoo..',
    '.oSSoSSooSSoSSo.',
    '.oSSoSSooSSoSSo.',
    '..ooSSSSSSSSoo..',
    '....oSsoosSo....',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#555d70', s: '#9da6bd' }
);

export const SPRITE_ITEM_REPAIR_KIT: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oLLLLLLLLLLo..',
    '..oLSSLLLLYYLo..',
    '..oLSSLLLLYYLo..',
    '..oLLLLLLLLLLo..',
    '..oLLBBBBBBLLo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', L: '#7d4a28', S: '#9aa4b8', Y: '#d9a441', B: '#4f301b' }
);

export const SPRITE_ITEM_IRON_LANTERN: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oSSSSo.....',
    '....ooSSSSoo....',
    '...oSSFFFFSSo...',
    '...oSFOOOOFSo...',
    '...oSFOOOOFSo...',
    '...oSSFFFFSSo...',
    '....ooSSSSoo....',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#4e5566', F: '#eb8328', O: '#ffe77a' }
);

export const SPRITE_ITEM_CHARCOAL: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooCCCCCCCCoo..',
    '.oCCcCCCCCCcCCo.',
    '.oCcCCCCCCCCcCo.',
    '..oCCCCCCCCCCo..',
    '...ooCCCCCCoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#252730', c: '#484d5e' }
);

export const SPRITE_ITEM_LIME_MORTAR: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBBBBBo..',
    '..oBWWWWWWWWBo..',
    '..oBWWwwwwWWBo..',
    '..oBBBBBBBBBBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#6e4526', W: '#d9d4c7', w: '#b5afa2' }
);

export const SPRITE_ITEM_CLAY_ROOF_TILE: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oRRRRRRRRRRo..',
    '..oRrRRRRRrRRo..',
    '..oRRRRRRRRRRo..',
    '..oddddddddddo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#a64d32', r: '#cc6c4e', d: '#6e2e1b' }
);

export const SPRITE_ITEM_IRON_HARDWARE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooo....oooo..',
    '.oSSSSo..oSSSSo.',
    '..oSSo....oSSo..',
    '..oSSo..ooSSSo..',
    '..oSSo..oSSSSo..',
    '..oooo..oooooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#8590a6' }
);

export const SPRITE_ITEM_OAK_STOOL: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '...ooBBBBBBoo...',
    '....oBBo.oBBo...',
    '....oBBo.oBBo...',
    '....oBBo.oBBo...',
    '....oooo.oooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#7d4a26', b: '#ad6d3c' }
);

export const SPRITE_ITEM_CUPBOARD: PixelGrid16 = parseSprite16(
  [
    '...oooooooooo...',
    '..oBBBBBBBBbBo..',
    '..oBbbBBBBbbBo..',
    '..oBbbBBBBbbBo..',
    '..oBBYBBBBYBBo..',
    '..oBBBBooBBBBo..',
    '..oBbbBBBBbbBo..',
    '..oBbbBBBBbbBo..',
    '..oBBBBBBBBbBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c1e', b: '#945a31', Y: '#d9a441' }
);

export const SPRITE_ITEM_BARLEY_LOAF: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooBBBBBBBBoo..',
    '.oBBbBBbbBBbBBo.',
    '.oBbbBBBBBBbbBo.',
    '.oBBBBBBBBBBBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#8c5a2b', b: '#bd8348', C: '#5e3918' }
);

export const SPRITE_ITEM_HONEY_CAKE: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '..ooYYYYYYYYoo..',
    '.oYYyYYYYYYyYYo.',
    '.oBBbBBBBBBbBBo.',
    '.oBBBBBBBBBBBBo.',
    '..ooCCCCCCCCoo..',
    '....oooooooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#e8a825', y: '#ffe073', B: '#b87635', b: '#db9b53', C: '#75441a' }
);

export const SPRITE_ITEM_HARDTACK: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBBBbBo..',
    '..oBoBBoBBoBBo..',
    '..oBBBBBBBBbBo..',
    '..oBoBBoBBoBBo..',
    '..oBBBBBBBBbBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#bfa075', b: '#ded0b6' }
);

export const SPRITE_ITEM_CHURNED_BUTTER: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oYYYYYYYYyYo..',
    '..oYYyyyyyyYYo..',
    '..oYYYYYYYYYYo..',
    '..oBBBBBBBBbBo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#f0cf5b', y: '#fff2a6', B: '#7a4b29', b: '#a3683b' }
);

export const SPRITE_ITEM_SPICED_SAUSAGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooo....oooo..',
    '.oRRRRo..oRRRRo.',
    '.oRrRRo..oRrRRo.',
    '..oRRRooooRRRo..',
    '...ooRRRRRRoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#8c2c24', r: '#c45245' }
);

export const SPRITE_ITEM_BOAR_SAUSAGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooo....oooo..',
    '.oBBBBoooBBBBoo.',
    '.oBbGbo..oBbBbo.',
    '..oBBBooooBBBo..',
    '...ooBBBBBBoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#5e221b', b: '#8c3b2e', G: '#629448' }
);

export const SPRITE_ITEM_GRAIN_POTTAGE: PixelGrid16 = parseSprite16(
  [
    '................',
    '...oooooooooo...',
    '..oBBBBBBBBbBo..',
    '..oBYYYYYYYYBo..',
    '..oBYGYYGYYYBo..',
    '..oBYYYYYYYYBo..',
    '...ooBBBBBBoo...',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#6e4223', b: '#945c34', Y: '#d9b56c', G: '#598a42' }
);

export const SPRITE_ITEM_MASON_BENCH: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooooooooooo..',
    '.oSSSSSSSSSSSSo.',
    '.oSsSSSSSSSSsSo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBo....oBBo..',
    '..oBBo....oBBo..',
    '..oooo....oooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#6f768a', s: '#a4acc2', B: '#704322' }
);

export const SPRITE_ITEM_LOOM_BENCH: PixelGrid16 = parseSprite16(
  [
    '..oooooooooooo..',
    '.oBBBBBBBBBBBBo.',
    '.oBoWWWWWWWWoBo.',
    '.oBoRRRRRRRRoBo.',
    '.oBoWWWWWWWWoBo.',
    '.oBBBBBBBBBBBBo.',
    '..oBBo....oBBo..',
    '..oooo....oooo..',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#754624', W: '#ebe2cc', R: '#9c3636' }
);

export const SPRITE_ITEM_BREWING_VAT: PixelGrid16 = parseSprite16(
  [
    '...oooooooooo...',
    '..oCCYYYYYYCCo..',
    '..oBBBBBBBBbBo..',
    '..oSSSSSSSSSSo..',
    '..oBBBBBBBBbBo..',
    '..oBBBBBBBBbBo..',
    '..oSSSSSSSSSSo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', C: '#a86734', Y: '#e8a825', B: '#6e4223', b: '#945c34', S: '#555d70' }
);

export const SPRITE_ITEM_APIARY: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '...ooYYYYYYoo...',
    '..oYYyyyyyyYYo..',
    '..oYYYYYYYYYYo..',
    '..oYYYooooYYYo..',
    '..oYYYoOOoYYYo..',
    '..oYYYYYYYYYYo..',
    '...ooBBBBBBoo...',
    '....oBo..oBo....',
    '....ooo..ooo....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', Y: '#d9a441', y: '#f5d27a', O: '#422914', B: '#704322' }
);

export const SPRITE_ITEM_RECIPE_BOOK: PixelGrid16 = parseSprite16(
  [
    '...oooooooooo...',
    '..oRRRRRRRRRRo..',
    '..oRYYYYYYYYRo..',
    '..oRWWWWWWWWPo..',
    '..oRWWWWWWWWPo..',
    '..oRWWWWWWWWPo..',
    '..oRRRRRRRRRRo..',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#7a2b2b', Y: '#e8c456', W: '#ede3cc', P: '#bfa882' }
);

function makeLanguageBookSprite(
  tier: 'phrasebook' | 'primer' | 'tome',
  cover: string,
  shade: string,
  accent: string
): PixelGrid16 {
  if (tier === 'phrasebook') {
    // Tied pocket pamphlet / flashcards
    return parseSprite16(
      [
        '................',
        '....oooooooo....',
        '...oWWWWWWWWo...',
        '...oWCCCCCCWo...',
        '..ooWCAWWACWoo..',
        '..oPWWWWWWWWPo..',
        '..oPWWAAAAWWPo..',
        '..oPWWWWWWWWPo..',
        '..oPWWCCCCWWPo..',
        '..oPWWSSSSWWPo..',
        '..oPWWWWWWWWPo..',
        '...oPPPPPPPPo...',
        '....oooooooo....',
        '................',
        '................',
        '................',
      ],
      { o: '#141013', C: cover, S: shade, A: accent, W: '#f0e4ca', P: '#c2ab82' }
    );
  }
  if (tier === 'tome') {
    // Heavy gilded master tome with metal corners & glowing gem clasp
    return parseSprite16(
      [
        '..oooooooooooo..',
        '.oGGCCCCCCCCGGo.',
        '.oGSCCCCCCCCSGo.',
        '.oGSCCAAAACCSGo.',
        '.oGSCAWWWWACSGo.',
        '.oGSCAWGGWACSGo.',
        '.oGSCAWWWWACSGo.',
        '.oGSCCAAAACCSGo.',
        '.oGSCCCCCCCCSGo.',
        '.oGGSSSSSSSSGGo.',
        '.oSSWWWWWWWWPPo.',
        '.oSSPPPPPPPPPPo.',
        '..oooooooooooo..',
        '.....oAAo.......',
        '.....oGGo.......',
        '......oo........',
      ],
      { o: '#120e12', C: cover, S: shade, A: accent, G: '#e8c456', W: '#f5ebd6', P: '#b59d78' }
    );
  }
  // Illustrated leather primer with emblem & ribbon bookmark
  return parseSprite16(
    [
      '................',
      '..ooooooooooo...',
      '.oSSCCCCCCCCCo..',
      '.oSSCCAAAACCCo..',
      '.oSSCAWWWWACCo..',
      '.oSSCCAAAACCCo..',
      '.oSSCCCCCCCCCo..',
      '.oSSCCCCCCCCCo..',
      '.oSSWWWWWWWWPo..',
      '.oSSPPPPPPPPPo..',
      '.oSSSSSSSSSSSo..',
      '..ooooooooooo...',
      '........oAAo....',
      '........oAAo....',
      '.........oo.....',
      '................',
    ],
    { o: '#141013', C: cover, S: shade, A: accent, W: '#f2e8d0', P: '#bfa882' }
  );
}

export const SPRITE_ITEM_PHRASEBOOK_COMMON = makeLanguageBookSprite('phrasebook', '#8c5e2a', '#593a17', '#f2cf78');
export const SPRITE_ITEM_PHRASEBOOK_ELVISH = makeLanguageBookSprite('phrasebook', '#2d6b47', '#1a422b', '#7be0a5');
export const SPRITE_ITEM_PHRASEBOOK_DWARVISH = makeLanguageBookSprite('phrasebook', '#7a4b2b', '#4d2d18', '#e8a86b');
export const SPRITE_ITEM_PHRASEBOOK_WILDBORN = makeLanguageBookSprite('phrasebook', '#4f6b24', '#314514', '#a3d95b');
export const SPRITE_ITEM_PHRASEBOOK_ASHEN = makeLanguageBookSprite('phrasebook', '#54346b', '#331e42', '#c99df2');
export const SPRITE_ITEM_PHRASEBOOK_BEAST = makeLanguageBookSprite('phrasebook', '#2d5c6b', '#1b3a45', '#8cd4e8');

export const SPRITE_ITEM_PRIMER_COMMON = makeLanguageBookSprite('primer', '#8c5e2a', '#523414', '#f2cf78');
export const SPRITE_ITEM_PRIMER_ELVISH = makeLanguageBookSprite('primer', '#296b45', '#173d27', '#7be0a5');
export const SPRITE_ITEM_PRIMER_DWARVISH = makeLanguageBookSprite('primer', '#7d4427', '#4a2614', '#e8a86b');
export const SPRITE_ITEM_PRIMER_WILDBORN = makeLanguageBookSprite('primer', '#4c6e22', '#2c4211', '#a3d95b');
export const SPRITE_ITEM_PRIMER_ASHEN = makeLanguageBookSprite('primer', '#572f75', '#321947', '#c99df2');
export const SPRITE_ITEM_PRIMER_BEAST = makeLanguageBookSprite('primer', '#275f73', '#163845', '#8cd4e8');

export const SPRITE_ITEM_TOME_COMMON = makeLanguageBookSprite('tome', '#7a4b1e', '#45280d', '#f7dc88');
export const SPRITE_ITEM_TOME_ELVISH = makeLanguageBookSprite('tome', '#1f5c3a', '#103620', '#96f0b9');
export const SPRITE_ITEM_TOME_DWARVISH = makeLanguageBookSprite('tome', '#6b361c', '#3d1d0d', '#f2ba82');
export const SPRITE_ITEM_TOME_WILDBORN = makeLanguageBookSprite('tome', '#3e5e18', '#22360a', '#b9eb73');
export const SPRITE_ITEM_TOME_ASHEN = makeLanguageBookSprite('tome', '#472166', '#27103b', '#dbb5ff');
export const SPRITE_ITEM_TOME_BEAST = makeLanguageBookSprite('tome', '#1d4f63', '#0e2d3a', '#a3e4f5');

export const SPRITE_ITEM_WILD_APPLE: PixelGrid16 = parseSprite16(
  [
    '................',
    '........OO......',
    '.......OGGO.....',
    '......OG..O.....',
    '....OOOYYOOO....',
    '...ORRRHHHRRO...',
    '..ORRHHHHHRRRO..',
    '..ORRRRRRRRRRO..',
    '..ORRRRRRRRRDO..',
    '..ORRRRRRRRRDO..',
    '...ORRRRRRRDO...',
    '...ORRRRRDDDO...',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
  ],
  { O: '#1d100c', G: '#4d8a3c', Y: '#79522d', H: '#f2785c', R: '#c9332b', D: '#821c18' }
);

export const SPRITE_ITEM_JUNIPER: PixelGrid16 = parseSprite16(
  [
    '................',
    '......OOOO......',
    '....OOGGGGOO....',
    '...OGGGBBGGGO...',
    '..OGBBHHBBBGGO..',
    '..OOBBHHBBGGGO..',
    '...OBBBBBOGOO...',
    '..OOBBDDOOBBO...',
    '.OBBHHBBOBHHBO..',
    '.OBBBBBBBBBDBO..',
    '..OBBDDOOBDDO...',
    '...OOOO..OOOO...',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#101816', G: '#3b6844', H: '#a5c4f0', B: '#4e6f9e', D: '#2a3c5c' }
);

export const SPRITE_ITEM_FROSTBLOOM: PixelGrid16 = parseSprite16(
  [
    '.......OO.......',
    '......OHHO......',
    '....OOHCCHOO....',
    '...OHCCWWCCHO...',
    '..OHCWYYYYWCHO..',
    '..OOCWYYYYWCOO..',
    '...OOHCCCHHOO...',
    '.....OOHHOO.....',
    '......OGGO......',
    '....OOGGGGOO....',
    '...OGG.GG.GGO...',
    '......OGGO......',
    '......OGGO......',
    '.......OO.......',
    '................',
    '................',
  ],
  { O: '#101924', H: '#e8f7ff', C: '#8cd4f5', W: '#ffffff', Y: '#f0cc69', G: '#4a8576' }
);

export const SPRITE_ITEM_LOTUS_PETAL: PixelGrid16 = parseSprite16(
  [
    '.......OO.......',
    '......OPPO......',
    '....OOPHHPOO....',
    '...OPPHHHHPPO...',
    '..OPPHWPPWHPPO..',
    '..OPPPPYYPPPPO..',
    '...OPPPYYPPPO...',
    '...OOGPPPPGOO...',
    '..OGGGGGGDDDGO..',
    '..OOGGGGGDDDOO..',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#1c121b', P: '#d46ea8', H: '#f7b2db', W: '#ffe8f5', Y: '#ebd067', G: '#3e805a', D: '#265239' }
);

export const SPRITE_ITEM_SAFFRON: PixelGrid16 = parseSprite16(
  [
    '.......OO.......',
    '....OORRRROO....',
    '...ORROYYORRO...',
    '..ORRYOOOOYRRO..',
    '..OVVOOOOOOVVO..',
    '..OVVVWWWWVVVO..',
    '...OVVVVVVVVO...',
    '....OOVVVVOO....',
    '.....OOGGOO.....',
    '....OGGGGGGO....',
    '......OGGO......',
    '......OGGO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  { O: '#1a1019', R: '#d93f2b', Y: '#f0b23a', V: '#8f5ec2', W: '#cbb0eb', G: '#4a7f42' }
);

export const SPRITE_ITEM_EMBER_FROND: PixelGrid16 = parseSprite16(
  [
    '........OOO.....',
    '......OOHHHO....',
    '.....OHHFFFO....',
    '...OOHFFRRRO....',
    '..OHFFRROOOO....',
    '..OFFRRODDDO....',
    '...OORRODDDO....',
    '....ORODDDO.....',
    '...ORRODDDO.....',
    '..OORRODDDO.....',
    '....OOODDO......',
    '.....ODDO.......',
    '......OO........',
    '................',
    '................',
    '................',
  ],
  { O: '#1c0d09', H: '#ffda6b', F: '#f0822b', R: '#bf361d', D: '#572219' }
);

export const SPRITE_ITEM_BLOOD_THISTLE: PixelGrid16 = parseSprite16(
  [
    '......O..O......',
    '....OORRRROO....',
    '...ORRRRRRRRO...',
    '..ORRRHHHHRRRO..',
    '..ORRRRRRRRRRO..',
    '...OODDDDDDOO...',
    '....OOGGGGOO....',
    '..OOOGGGGGGOOO..',
    '..OGGDGGGGDGGO..',
    '...OO.OGGO.OO...',
    '......OGGO......',
    '......OGGO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  { O: '#140b0e', R: '#a82238', H: '#e85b72', D: '#5c1421', G: '#3f5e39' }
);

export const SPRITE_ITEM_BIRCH_BARK: PixelGrid16 = parseSprite16(
  [
    '................',
    '....OOOOOOOO....',
    '...OWWWWWWWWO...',
    '..OWWBBWWWWBWO..',
    '..OWWWWWBWWWWO..',
    '..OWBBWWWWWBWO..',
    '..OWWWWWWWWWWO..',
    '..OOWWWBBWWWOO..',
    '...OWWWWWWWWO...',
    '...OWBWWWWBWO...',
    '...OTTTTTTTTO...',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#1c1814', W: '#ebe6dc', B: '#3b3530', T: '#a38768' }
);

export const SPRITE_ITEM_BAKED_APPLE: PixelGrid16 = parseSprite16(
  [
    '................',
    '........OO......',
    '.......OCCO.....',
    '.....OOOYYOOO...',
    '....OBBHHHBBBO..',
    '...OBHHHHHHHHBO.',
    '...OBHHYYYYHHBO.',
    '...OBRRRRRRRRBO.',
    '...ODRRRRRRRRDO.',
    '....ODDDDDDDDO..',
    '..OODDDDDDDDDDO.',
    '.OPPPPPPPPPPPPPO',
    '..OOOOOOOOOOOO..',
    '................',
    '................',
    '................',
  ],
  { O: '#1c110b', C: '#634124', Y: '#f0b84d', H: '#f7d68d', B: '#c97836', R: '#a63826', D: '#782e1d', P: '#9e8f7b' }
);

export const SPRITE_ITEM_FROSTBLOOM_TONIC: PixelGrid16 = parseSprite16(
  [
    '......OOOO......',
    '......OYYO......',
    '.....OOOOOO.....',
    '......OGGO......',
    '.....OGCCGO.....',
    '....OGCCCCGO....',
    '...OGCHWWCHGO...',
    '...OGCCCCCCGO...',
    '...OGBBBBBBGO...',
    '...OGBBBBBBGO...',
    '....OGGGGGGO....',
    '.....OOOOOO.....',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#101821', Y: '#a67c44', G: '#9ec4d4', C: '#5ebee6', W: '#eefaff', H: '#a8e3fa', B: '#2e7aa6' }
);

export const SPRITE_ITEM_SAFFRON_LOAF: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '....OOOOOOOO....',
    '...OYHHHHHHYO...',
    '..OYHHYYYYHHYO..',
    '..OYBYYYYYYBYO..',
    '.OYBYYYRRYYYBYO.',
    '.OBBYYYYYYYYBBO.',
    '.ODBBBBBBBBBBDO.',
    '..ODDDDDDDDDDO..',
    '...OOOOOOOOOO...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#1f1307', H: '#fae078', Y: '#eba934', B: '#b8761d', D: '#7a4a0c', R: '#d9482b' }
);

export const SPRITE_ITEM_LOTUS_ELIXIR: PixelGrid16 = parseSprite16(
  [
    '......OOOO......',
    '......OYYO......',
    '.....OOOOOO.....',
    '......OGGO......',
    '.....OGPPGO.....',
    '....OGPPPPGO....',
    '...OGPHWWPHGO...',
    '...OGPPPPPPGO...',
    '...OGDDDDDDGO...',
    '...OGDDDDDDGO...',
    '....OGGGGGGO....',
    '.....OOOOOO.....',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#1b111c', Y: '#a67c44', G: '#b8c4c9', P: '#d96ca8', H: '#f7add8', W: '#fff0f9', D: '#8c2e66' }
);

export const SPRITE_ITEM_JUNIPER_CORDIAL: PixelGrid16 = parseSprite16(
  [
    '......OOOO......',
    '......OCCO......',
    '......OBBO......',
    '......OBBO......',
    '.....OOBBOO.....',
    '....OBHHHHBO....',
    '...OBBBBBBBBO...',
    '...OBBWWWWBBO...',
    '...OBBBBBBBBO...',
    '...OBDDDDDDB0...',
    '...OBDDDDDDBO...',
    '....OBBBBBBO....',
    '.....OOOOOO.....',
    '................',
    '................',
    '................',
  ].map((row) => row.replace('0', 'O')),
  { O: '#10141c', C: '#9e703c', B: '#4f74ab', H: '#8db2e3', W: '#dfe8f5', D: '#2d4670' }
);

export const SPRITE_ITEM_SNOWBALL: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '.....OOOOOO.....',
    '...OOWWWWWWO....',
    '..OWWWHHHHHWO...',
    '..OWWHHHHHHHWO..',
    '..OWWWWWWWWCWO..',
    '..OWWWWWWWCCWO..',
    '..OOWWWCCCCWOO..',
    '...OOWCCCCWOO...',
    '....OOCCCCOO....',
    '.....OOOOOO.....',
    '................',
    '................',
    '................',
    '................',
  ],
  { O: '#182433', W: '#e8f3fa', H: '#ffffff', C: '#9fc5de' }
);

const RAW_ITEM_SPRITES: Record<string, PixelGrid16> = {
  gold_coin: SPRITE_ITEM_GOLD,
  soul_shard: SPRITE_ITEM_SOUL_SHARD,
  wood: SPRITE_ITEM_WOOD,
  stone: SPRITE_ITEM_STONE,
  iron_ore: SPRITE_ITEM_IRON_ORE,
  iron_ingot: SPRITE_ITEM_INGOT,
  runestone: SPRITE_ITEM_RUNESTONE,
  runesteel_ingot: SPRITE_ITEM_RUNESTEEL_INGOT,
  shadow_herb: SPRITE_ITEM_HERB,
  wheat_grain: SPRITE_ITEM_GRAIN,
  fine_flour: SPRITE_ITEM_FLOUR,
  arcane_powder: SPRITE_ITEM_POWDER,
  bone_meal: SPRITE_ITEM_BONE_MEAL,
  antler_powder: SPRITE_ITEM_ANTLER_POWDER,
  bone_shard: SPRITE_ITEM_BONE,
  wool: SPRITE_ITEM_WOOL,
  woven_cloth: SPRITE_ITEM_CLOTH,
  berries: SPRITE_ITEM_BERRIES,
  raw_fish: SPRITE_ITEM_FISH,
  raw_pike: SPRITE_ITEM_PIKE,
  raw_perch: SPRITE_ITEM_PERCH,
  raw_carp: SPRITE_ITEM_CARP,
  smoked_fish: SPRITE_ITEM_SMOKED_FISH,
  smoked_pike: SPRITE_ITEM_SMOKED_PIKE,
  smoked_perch: SPRITE_ITEM_SMOKED_PERCH,
  smoked_carp: SPRITE_ITEM_SMOKED_CARP,
  dried_fish: SPRITE_ITEM_DRIED_FISH,
  dried_pike: SPRITE_ITEM_DRIED_PIKE,
  dried_perch: SPRITE_ITEM_DRIED_PERCH,
  dried_carp: SPRITE_ITEM_DRIED_CARP,
  fishing_bait: SPRITE_ITEM_FISHING_BAIT,
  raw_meat: SPRITE_ITEM_RAW_MEAT,
  roast_meat: SPRITE_ITEM_ROAST_MEAT,
  egg: SPRITE_ITEM_EGG,
  bread: SPRITE_ITEM_BREAD,
  healing_salve: SPRITE_ITEM_SALVE,
  mana_vial: SPRITE_ITEM_MANA,
  arrow_bundle: SPRITE_ITEM_AMMO,
  bolt_bundle: SPRITE_ITEM_BOLT_BUNDLE,
  axe: SPRITE_ITEM_TOOL_AXE,
  pickaxe: SPRITE_ITEM_TOOL_PICKAXE,
  shovel: SPRITE_ITEM_TOOL_SHOVEL,
  repair_hammer: SPRITE_ITEM_TOOL_HAMMER,
  fishing_rod: SPRITE_ITEM_TOOL_ROD,
  hoe: SPRITE_ITEM_TOOL_HOE,
  wheat_seed: SPRITE_ITEM_SEED,
  sunroot_seed: SPRITE_ITEM_SEED,
  nightshade_seed: SPRITE_ITEM_HERB,
  dirt_path: SPRITE_ITEM_PATH,
  cobble_path: SPRITE_ITEM_PATH,
  wood_bridge: SPRITE_ITEM_BRIDGE,
  wood_wall: SPRITE_ITEM_WOOD_WALL,
  wood_palisade: SPRITE_ITEM_PALISADE,
  stone_wall: SPRITE_ITEM_STONE,
  wood_roof: SPRITE_ITEM_WOOD_ROOF,
  stone_roof: SPRITE_ITEM_STONE_ROOF,
  gate_closed: SPRITE_ITEM_STRUCTURE,
  wood_floor: SPRITE_ITEM_BRIDGE,
  torch_post: SPRITE_ITEM_TORCH,
  campfire: SPRITE_ITEM_CAMPFIRE,
  grilled_fish: SPRITE_ITEM_GRILLED_FISH,
  grilled_pike: SPRITE_ITEM_GRILLED_PIKE,
  grilled_perch: SPRITE_ITEM_GRILLED_PERCH,
  grilled_carp: SPRITE_ITEM_GRILLED_CARP,
  watchtower: SPRITE_ITEM_STONE,
  raven_coop: SPRITE_ITEM_RAVEN_COOP,
  bedroll: SPRITE_ITEM_STRUCTURE,
  bed: SPRITE_ITEM_BED,
  wood_table: SPRITE_ITEM_TABLE,
  chest: SPRITE_ITEM_CHEST,
  smelter: SPRITE_ITEM_STONE,
  forge: SPRITE_ITEM_TORCH,
  anvil: SPRITE_ITEM_INGOT,
  mill: SPRITE_ITEM_STONE,
  mirror: SPRITE_ITEM_MIRROR,
  beast_groomer: SPRITE_ITEM_GROOMER,
  deed_sign: SPRITE_ITEM_DEED_SIGN,
  door: SPRITE_ITEM_DOOR,
  stairs_up: SPRITE_ITEM_STAIRS,
  stairs_down: SPRITE_ITEM_STAIRS,
  alchemy_altar: SPRITE_ITEM_ALTAR,
  stronghold_banner: SPRITE_ITEM_BANNER,
  boat_rowboat: parseSprite16(
    [
      '................',
      '................',
      '........O.......',
      '.......OHO......',
      '......OMBO......',
      '....OOOMBOOO....',
      '..OOHMMMMMMHOO..',
      '.OHMMMMMMMMMMHO.',
      '.OBBBBBBBBBBBBO.',
      '..ODDDDDDDDDDO..',
      '...OOOOOOOOOO...',
      '....OW....WO....',
      '...OWO....OWO...',
      '................',
      '................',
      '................',
    ],
    { O: '#18100a', H: '#c99357', M: '#986737', B: '#6b4320', D: '#452a12', W: '#e8d7ba' }
  ),
  boat_longship: parseSprite16(
    [
      '................',
      '.......OO.......',
      '......OSSSO.....',
      '.....OSSSSRO....',
      '.....OSRRSSO....',
      '..OO.OSSSSO.OO..',
      '.OGHOOMMMMOOHGO.',
      '.OHMMMMMMMMMMHO.',
      '.OMMMBMMMMBMMMO.',
      '..OBBBBBBBBBBO..',
      '...ODDDDDDDDO...',
      '....OOOOOOOO....',
      '..OW.OW..WO.WO..',
      '................',
      '................',
      '................',
    ],
    { O: '#160e08', S: '#f2e8d4', R: '#b8322f', G: '#e0b44e', H: '#b88248', M: '#84542a', B: '#5c381a', D: '#38200d', W: '#d8c5a3' }
  ),
  boat_cog: parseSprite16(
    [
      '.......OO.......',
      '......OSSO......',
      '.....OSSSSO.....',
      '....OSSRRSSO....',
      '....OSSRRSSO....',
      '...OOMMMMMMOO...',
      '..OHMMMMMMMHO...',
      '.OHMMGGGGMMMHHO.',
      '.OMMMMMMMMMMMMO.',
      '.OBBBBBBBBBBBBO.',
      '..ODDDDDDDDDDO..',
      '...OOOOOOOOOO...',
      '....WWWWWWWW....',
      '................',
      '................',
      '................',
    ],
    { O: '#140c06', S: '#f5edd9', R: '#a82c2a', G: '#e6bc55', H: '#c28b50', M: '#8a592d', B: '#603b1c', D: '#3c230e', W: '#8fd2f2' }
  ),
  blueprint_scroll: SPRITE_ITEM_BLUEPRINT,
  satchel: SPRITE_BACKPACK_LEATHER,
  leather_pack: SPRITE_BACKPACK_LEATHER,
  traveler_rucksack: SPRITE_BACKPACK_RUCKSACK,
  ironbound_pack: SPRITE_BACKPACK_IRONBOUND,
  copper_ore: SPRITE_ITEM_COPPER_ORE,
  copper_ingot: SPRITE_ITEM_COPPER_INGOT,
  coal_ore: SPRITE_ITEM_COAL_ORE,
  silver_ore: SPRITE_ITEM_SILVER_ORE,
  silver_ingot: SPRITE_ITEM_SILVER_INGOT,
  bronze_ingot: parseSprite16(
    [
      '................',
      '................',
      '................',
      '.....OOOOOO.....',
      '....OHHHHHBO....',
      '...OHHMMMMBBO...',
      '..OHMMMMMMBBBO..',
      '.OOMMMMMMBBBBDO.',
      '.OMMMMMMBBBBBDO.',
      '.OBBBBBBBBBBBDO.',
      '.ODDDDDDDDDDDDO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#1c1209', H: '#f2ca7e', M: '#cd9443', B: '#9a6825', D: '#5e3c14' }
  ),
  steel_ingot: parseSprite16(
    [
      '................',
      '................',
      '................',
      '.....OOOOOO.....',
      '....OWHHHHMO....',
      '...OWHMMMMMMO...',
      '..OHMMMMMMBBBO..',
      '.OOMMMMMMBBBBDO.',
      '.OMMMMMMBBBBBDO.',
      '.OBBBBBBBBBBBDO.',
      '.ODDDDDDDDDDDDO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#10141c', W: '#f0f5fc', H: '#c6d2e3', M: '#8c9bb0', B: '#5e6b7d', D: '#38414f' }
  ),
  raw_gem: SPRITE_ITEM_RAW_GEM,
  softwood_pine: SPRITE_ITEM_PINE_LOG,
  ironwood_log: SPRITE_ITEM_IRONWOOD,
  pine_resin: SPRITE_ITEM_RESIN,
  reeds: SPRITE_ITEM_REEDS,
  slate_stone: SPRITE_ITEM_STONE,
  river_clay: SPRITE_ITEM_CLAY,
  fired_brick: SPRITE_ITEM_BRICK,
  brick_wall: SPRITE_ITEM_BRICK,
  wood_fence: SPRITE_ITEM_FENCE,
  pen_gate: SPRITE_ITEM_FENCE,
  town_gate: SPRITE_ITEM_TOWN_GATE,
  profession_sign: SPRITE_ITEM_PROFESSION_SIGN,
  sunleaf_herb: SPRITE_ITEM_SUNLEAF,
  mire_cap: SPRITE_ITEM_MUSHROOM,
  glowcap_mushroom: SPRITE_ITEM_GLOWCAP,
  flax_fiber: SPRITE_ITEM_FLAX,
  flax_seed: SPRITE_ITEM_SEED,
  milk: SPRITE_ITEM_MILK,
  cheese: SPRITE_ITEM_CHEESE,
  raw_hide: SPRITE_ITEM_HIDE,
  cured_leather: SPRITE_ITEM_CURED_LEATHER,
  leather_straps: parseSprite16(
    [
      '................',
      '................',
      '...OOOO..OOOO...',
      '..OHMMO..OHMMO..',
      '..OMDBO..OMDBO..',
      '..OGGGO..OGGGO..',
      '..OGYGO..OGYGO..',
      '..OGGGO..OGGGO..',
      '..OHMMO..OHMMO..',
      '..OMBMO..OMBMO..',
      '..OMDBO..OMDBO..',
      '..OBDDO..OBDDO..',
      '...OODO...OODO..',
      '....OO.....OO...',
      '................',
      '................',
    ],
    { O: '#1a110a', H: '#b87d4b', M: '#8f5930', B: '#693f1f', D: '#452812', G: '#a68246', Y: '#f0ce78' }
  ),
  feathers: SPRITE_ITEM_FEATHER,
  mushroom_stew: SPRITE_ITEM_STEW,
  antidote_tonic: SPRITE_ITEM_ANTIDOTE_TONIC,
  glowcap_elixir: SPRITE_ITEM_GLOWCAP_ELIXIR,
  animal_fat: SPRITE_ITEM_FAT,
  wolf_pelt: SPRITE_ITEM_PELT,
  antler_horn: SPRITE_ITEM_ANTLER,
  fang_trophy: SPRITE_ITEM_FANG,
  cured_jerky: SPRITE_ITEM_JERKY,
  smoked_venison_jerky: SPRITE_ITEM_JERKY_VENISON,
  smoked_beef_jerky: SPRITE_ITEM_JERKY_BEEF,
  smoked_mutton_jerky: SPRITE_ITEM_JERKY_MUTTON,
  smoked_fowl_strips: SPRITE_ITEM_SMOKED_FOWL,
  dried_venison: SPRITE_ITEM_DRIED_VENISON,
  dried_meat: SPRITE_ITEM_DRIED_MEAT,
  dried_fowl: SPRITE_ITEM_DRIED_FOWL,
  dried_boar: SPRITE_ITEM_DRIED_BOAR,
  dried_pork: SPRITE_ITEM_DRIED_PORK,
  warmth_balm: SPRITE_ITEM_WARMTH_BALM,
  spoiled_food: SPRITE_ITEM_SPOILED,
  fur_mantle: SPRITE_ITEM_FUR_COAT,
  wolf_hood: SPRITE_ITEM_FUR_HOOD,
  winter_cabbage: SPRITE_ITEM_CABBAGE,
  garlic_bulb: SPRITE_ITEM_GARLIC,
  crimson_poppy: SPRITE_ITEM_POPPY,
  mandrake_root: SPRITE_ITEM_MANDRAKE,
  cabbage_seed: SPRITE_ITEM_SEED,
  garlic_seed: SPRITE_ITEM_SEED,
  poppy_seed: SPRITE_ITEM_SEED,
  mandrake_seed: SPRITE_ITEM_HERB,
  salted_rations: SPRITE_ITEM_SALTED_RATIONS,
  salt_cured_venison: SPRITE_ITEM_SALTED_VENISON,
  salt_cured_boar: SPRITE_ITEM_SALTED_BOAR,
  salt_cured_pork: SPRITE_ITEM_SALTED_PORK,
  salt_cured_beef: SPRITE_ITEM_SALTED_BEEF,
  salt_cured_mutton: SPRITE_ITEM_SALTED_MUTTON,
  brine_cured_trout: SPRITE_ITEM_BRINE_TROUT,
  brine_cured_pike: SPRITE_ITEM_BRINE_PIKE,
  brine_cured_perch: SPRITE_ITEM_BRINE_PERCH,
  brine_cured_carp: SPRITE_ITEM_BRINE_CARP,
  pickled_greens: SPRITE_ITEM_PICKLED_GREENS,
  garlic_broth: SPRITE_ITEM_GARLIC_BROTH,
  chirurgeon_poultice: SPRITE_ITEM_POULTICE,
  mandrake_elixir: SPRITE_ITEM_MANDRAKE_ELIXIR,
  candelabra: SPRITE_ITEM_CANDELABRA,
  woven_rug: SPRITE_ITEM_WOVEN_RUG,
  rush_mat: SPRITE_ITEM_RUSH_MAT,
  pelt_mat: SPRITE_ITEM_PELT_MAT,
  oak_bench: SPRITE_ITEM_OAK_BENCH,
  bookshelf: SPRITE_ITEM_BOOKSHELF,
  salting_barrel: SPRITE_ITEM_SALTING_BARREL,
  smoke_rack: SPRITE_ITEM_SMOKE_RACK,
  drying_rack: SPRITE_ITEM_DRYING_RACK,
  market_stall: SPRITE_ITEM_MARKET_STALL,
  apothecary_bench: SPRITE_ITEM_APOTHECARY_BENCH,
  weapon_rack: SPRITE_ITEM_WEAPON_RACK,
  carpenter_bench: SPRITE_ITEM_CARPENTER_BENCH,
  tanning_vat: SPRITE_ITEM_TANNING_VAT,
  grain_sacks: SPRITE_ITEM_GRAIN_SACKS,
  butcher_block: SPRITE_ITEM_BUTCHER_BLOCK,
  deer_carcass: SPRITE_ITEM_CARCASS_DEER,
  boar_carcass: SPRITE_ITEM_CARCASS_BOAR,
  pork_carcass: SPRITE_ITEM_CARCASS_PORK,
  hare_carcass: SPRITE_ITEM_CARCASS_HARE,
  fowl_carcass: SPRITE_ITEM_CARCASS_FOWL,
  beef_carcass: SPRITE_ITEM_CARCASS_BEEF,
  mutton_carcass: SPRITE_ITEM_CARCASS_MUTTON,
  wolf_carcass: SPRITE_ITEM_CARCASS_WOLF,
  bear_carcass: SPRITE_ITEM_CARCASS_BEAR,
  croc_carcass: SPRITE_ITEM_CARCASS_CROC,
  raw_venison: SPRITE_ITEM_RAW_VENISON,
  raw_boar: SPRITE_ITEM_RAW_BOAR,
  raw_pork: SPRITE_ITEM_RAW_PORK,
  raw_beef: SPRITE_ITEM_RAW_BEEF,
  raw_mutton: SPRITE_ITEM_RAW_MUTTON,
  raw_poultry: SPRITE_ITEM_RAW_POULTRY,
  roast_venison: SPRITE_ITEM_ROAST_VENISON,
  roast_boar: SPRITE_ITEM_ROAST_BOAR,
  roast_pork: SPRITE_ITEM_ROAST_PORK,
  smoked_boar_ham: SPRITE_ITEM_SMOKED_HAM,
  smoked_pork_ham: SPRITE_ITEM_SMOKED_PORK_HAM,
  seared_steak: SPRITE_ITEM_SEARED_STEAK,
  mutton_stew: SPRITE_ITEM_MUTTON_STEW,
  herb_roast_fowl: SPRITE_ITEM_ROAST_FOWL,
  bakery_oven: SPRITE_ITEM_BAKERY_OVEN,
  garlic_flatbread: SPRITE_ITEM_GARLIC_FLATBREAD,
  berry_tart: SPRITE_ITEM_BERRY_TART,
  cheese_pastry: SPRITE_ITEM_CHEESE_PASTRY,
  meat_pie: SPRITE_ITEM_MEAT_PIE,
  venison_pasty: SPRITE_ITEM_VENISON_PASTY,
  boar_pasty: SPRITE_ITEM_BOAR_PASTY,
  pork_pie: SPRITE_ITEM_PORK_PIE,
  honeycomb: SPRITE_ITEM_HONEYCOMB,
  honey_jar: SPRITE_ITEM_HONEY_JAR,
  beeswax: SPRITE_ITEM_BEESWAX,
  beeswax_candle: SPRITE_ITEM_BEESWAX_CANDLE,
  barley_grain: SPRITE_ITEM_BARLEY_GRAIN,
  barley_seed: SPRITE_ITEM_SEED,
  barley_malt: SPRITE_ITEM_BARLEY_MALT,
  wild_hops: SPRITE_ITEM_WILD_HOPS,
  hops_seed: SPRITE_ITEM_SEED,
  ceramic_crock: SPRITE_ITEM_CERAMIC_CROCK,
  table_ale: SPRITE_ITEM_TABLE_ALE,
  tavern_ale: SPRITE_ITEM_TAVERN_ALE,
  honey_mead: SPRITE_ITEM_HONEY_MEAD,
  spiced_mead: SPRITE_ITEM_SPICED_MEAD,
  berry_cider: SPRITE_ITEM_BERRY_CIDER,
  chamomile_herb: SPRITE_ITEM_CHAMOMILE,
  chamomile_seed: SPRITE_ITEM_SEED,
  yarrow_herb: SPRITE_ITEM_YARROW,
  willow_bark: SPRITE_ITEM_WILLOW_BARK,
  lavender_herb: SPRITE_ITEM_LAVENDER,
  chamomile_tea: SPRITE_ITEM_CHAMOMILE_TEA,
  willow_draught: SPRITE_ITEM_WILLOW_DRAUGHT,
  yarrow_poultice: SPRITE_ITEM_YARROW_POULTICE,
  lavender_perfume: SPRITE_ITEM_LAVENDER_PERFUME,
  linen_bandage: SPRITE_ITEM_LINEN_BANDAGE,
  sickle: SPRITE_ITEM_SICKLE,
  hunting_trap: SPRITE_ITEM_HUNTING_TRAP,
  repair_kit: SPRITE_ITEM_REPAIR_KIT,
  iron_lantern: SPRITE_ITEM_IRON_LANTERN,
  charcoal: SPRITE_ITEM_CHARCOAL,
  lime_mortar: SPRITE_ITEM_LIME_MORTAR,
  clay_roof_tile: SPRITE_ITEM_CLAY_ROOF_TILE,
  iron_hardware: SPRITE_ITEM_IRON_HARDWARE,
  oak_stool: SPRITE_ITEM_OAK_STOOL,
  cupboard: SPRITE_ITEM_CUPBOARD,
  barley_loaf: SPRITE_ITEM_BARLEY_LOAF,
  honey_cake: SPRITE_ITEM_HONEY_CAKE,
  hardtack: SPRITE_ITEM_HARDTACK,
  churned_butter: SPRITE_ITEM_CHURNED_BUTTER,
  spiced_sausage: SPRITE_ITEM_SPICED_SAUSAGE,
  boar_sausage: SPRITE_ITEM_BOAR_SAUSAGE,
  grain_pottage: SPRITE_ITEM_GRAIN_POTTAGE,
  mason_bench: SPRITE_ITEM_MASON_BENCH,
  loom_bench: SPRITE_ITEM_LOOM_BENCH,
  brewing_vat: SPRITE_ITEM_BREWING_VAT,
  apiary: SPRITE_ITEM_APIARY,
  cookbook_bakery: SPRITE_ITEM_RECIPE_BOOK,
  manual_brewing: SPRITE_ITEM_RECIPE_BOOK,
  herbal_compendium: SPRITE_ITEM_RECIPE_BOOK,
  smithing_codex: SPRITE_ITEM_RECIPE_BOOK,
  phrasebook_common: SPRITE_ITEM_PHRASEBOOK_COMMON,
  phrasebook_elvish: SPRITE_ITEM_PHRASEBOOK_ELVISH,
  phrasebook_dwarvish: SPRITE_ITEM_PHRASEBOOK_DWARVISH,
  phrasebook_wildborn: SPRITE_ITEM_PHRASEBOOK_WILDBORN,
  phrasebook_ashen: SPRITE_ITEM_PHRASEBOOK_ASHEN,
  phrasebook_beast: SPRITE_ITEM_PHRASEBOOK_BEAST,
  primer_common: SPRITE_ITEM_PRIMER_COMMON,
  primer_elvish: SPRITE_ITEM_PRIMER_ELVISH,
  primer_dwarvish: SPRITE_ITEM_PRIMER_DWARVISH,
  primer_wildborn: SPRITE_ITEM_PRIMER_WILDBORN,
  primer_ashen: SPRITE_ITEM_PRIMER_ASHEN,
  primer_beast: SPRITE_ITEM_PRIMER_BEAST,
  tome_common: SPRITE_ITEM_TOME_COMMON,
  tome_elvish: SPRITE_ITEM_TOME_ELVISH,
  tome_dwarvish: SPRITE_ITEM_TOME_DWARVISH,
  tome_wildborn: SPRITE_ITEM_TOME_WILDBORN,
  tome_ashen: SPRITE_ITEM_TOME_ASHEN,
  tome_beast: SPRITE_ITEM_TOME_BEAST,
  wild_apple: SPRITE_ITEM_WILD_APPLE,
  juniper_berry: SPRITE_ITEM_JUNIPER,
  frostbloom_herb: SPRITE_ITEM_FROSTBLOOM,
  lotus_petal: SPRITE_ITEM_LOTUS_PETAL,
  saffron_threads: SPRITE_ITEM_SAFFRON,
  ember_frond: SPRITE_ITEM_EMBER_FROND,
  blood_thistle: SPRITE_ITEM_BLOOD_THISTLE,
  birch_bark: SPRITE_ITEM_BIRCH_BARK,
  baked_apple: SPRITE_ITEM_BAKED_APPLE,
  frostbloom_tonic: SPRITE_ITEM_FROSTBLOOM_TONIC,
  saffron_loaf: SPRITE_ITEM_SAFFRON_LOAF,
  lotus_elixir: SPRITE_ITEM_LOTUS_ELIXIR,
  juniper_cordial: SPRITE_ITEM_JUNIPER_CORDIAL,
  snowball: SPRITE_ITEM_SNOWBALL,
  mana_gel: parseSprite16(
    [
      '................',
      '................',
      '......OOOO......',
      '....OOHHHHOO....',
      '...OHWWCCCCOO...',
      '..OHWCCCCCCBBO..',
      '..OHCCGGGGCCBO..',
      '.OHCCGGWWGGCCBO.',
      '.OCCCGGGGGGCCBO.',
      '.OCCCCCCCCCCCBO.',
      '.OBBCCCCCCCCBDO.',
      '..OBBBBBBBBBDO..',
      '...OODDDDDDOO...',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
    { O: '#0d2642', W: '#ffffff', H: '#c7f5ff', C: '#4ad2ff', B: '#1e7fc4', D: '#134e80', G: '#ffe478' }
  ),
  wyvern_scale: parseSprite16(
    [
      '................',
      '.......OO.......',
      '.....OOHHOO.....',
      '....OHWWMMHO....',
      '...OHWMMMMBBO...',
      '..OHMMMMMMBBBO..',
      '..OMMMHHMMBBBO..',
      '.OMMMHHMMMMBBDO.',
      '.OMMMMMMMMMBBDO.',
      '..OBBMMMMMBBDO..',
      '..OBBBBBBBBBDO..',
      '...OBBDDDDBDO...',
      '....ODDDDDDO....',
      '.....OODDOO.....',
      '.......OO.......',
      '................',
    ],
    { O: '#0e1f30', W: '#eefaff', H: '#9ce0ff', M: '#4c90c2', B: '#295b85', D: '#183754' }
  ),
  basilisk_fang: parseSprite16(
    [
      '................',
      '...........OO...',
      '.........OOWWO..',
      '........OOWWBO..',
      '.......OOWWBBO..',
      '......OWWWBBO...',
      '.....OWWBBBO....',
      '....OWWBBOO.....',
      '....OWGGGO......',
      '...OWGLLGO......',
      '...OGLLGO.......',
      '..OOGLGO........',
      '..OOLGO.........',
      '...O.G..........',
      '.....L..........',
      '................',
    ],
    { O: '#182118', W: '#f7f3e3', B: '#c4baa0', G: '#3ea849', L: '#8fff6b' }
  ),
  griffin_feather: parseSprite16(
    [
      '................',
      '............OO..',
      '..........OOWWO.',
      '.........OWWHHO.',
      '........OWHGGGO.',
      '.......OWHGGGBO.',
      '......OWHGGGBO..',
      '.....OHHGGGBO...',
      '....OHGGGQBO....',
      '...OHGGQQBO.....',
      '...OGGQQOO......',
      '..OOQQOO........',
      '..OQQO..........',
      '.OQQO...........',
      '.OOO............',
      '................',
    ],
    { O: '#2b1a0b', W: '#fffbef', H: '#ffe896', G: '#e0a236', B: '#9e621c', Q: '#f2e4c4' }
  ),
  phoenix_ash: parseSprite16(
    [
      '................',
      '......O..O......',
      '.....OY..YO.....',
      '.......OO.......',
      '....O.OYYO.O....',
      '...O.OFWWFO.O...',
      '.....OFFFFO.....',
      '....OORFFROO....',
      '...OARRRRRRAO...',
      '..OAAARFFRAAAO..',
      '.OAAADRRRRDAAAO.',
      '.OADDDDDDDDDDAO.',
      '..OODDDDDDDDOO..',
      '....OOOOOOOO....',
      '................',
      '................',
    ],
    { O: '#290d08', W: '#ffffff', Y: '#fff08a', F: '#ff9624', R: '#d93814', A: '#6e5c58', D: '#3d302e' }
  ),
  fae_crystal: parseSprite16(
    [
      '................',
      '.......OO.......',
      '......OWHO......',
      '.....OWGHHO.....',
      '....OWGGGHHO....',
      '...OWGWWGGMBO...',
      '..OOGGWWGGMMBO..',
      '..OGGGGGGGMMBO..',
      '..OGGMMMMMMBDO..',
      '...OGMMMMMBDO...',
      '....OMMMMBDO....',
      '.....OMMBDO.....',
      '......OBDO......',
      '.......OO.......',
      '................',
      '................',
    ],
    { O: '#0f2b1e', W: '#f0fff6', H: '#9effc6', G: '#45d98a', M: '#249e60', B: '#186b42', D: '#10452b' }
  ),
  mythril_ingot: parseSprite16(
    [
      '................',
      '................',
      '................',
      '.....OOOOOO.....',
      '....OWWWWWHO....',
      '...OWHCCCCMHO...',
      '..OHCCCCCCMMBO..',
      '.OOMCCCCCMMMBDO.',
      '.OMMMMMMMBBBBDO.',
      '.OBBBBBBBBBBBDO.',
      '.ODDDDDDDDDDDDO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#102928', W: '#eafffc', H: '#9cf5ea', C: '#60d1c4', M: '#399e94', B: '#236e68', D: '#15423f' }
  ),
  dragonscale_leather: parseSprite16(
    [
      '................',
      '................',
      '..OOOOOOOOOOOO..',
      '.OLLBBBBBBBBLLO.',
      '.OLBHHBHHBHHBLO.',
      '.OBHMMBHMBHMBBO.',
      '.OBMMMBMMBMMBDO.',
      '.OLBHHBHHBHHBLO.',
      '.OBHMMBHMBHMBDO.',
      '.OBMMMBMMBMMBDO.',
      '.OLBHHBHHBHHBLO.',
      '.OLLDDDDDDDDLLO.',
      '..OOLLOOOOLLOO..',
      '................',
      '................',
      '................',
    ],
    { O: '#141e29', L: '#6e492c', H: '#9ee0ff', M: '#468bbd', B: '#265880', D: '#183752' }
  ),
  mana_slime_jelly: parseSprite16(
    [
      '................',
      '.......OO.......',
      '......ORRO......',
      '....OOHHHHOO....',
      '...OHWWCCCCOO...',
      '..OHWCCCCCCBBO..',
      '..OCCCCGGCCCBO..',
      '..OCCCCCCCCCBO..',
      '.OOBBBBBBBBBBOO.',
      '.OWWWWWWWWWWWWO.',
      '..OCCCCCCCCCCO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#1c2430', W: '#eef6fa', H: '#bdf2ff', C: '#40c8f5', B: '#1d7db5', G: '#ffe885', R: '#d93d54' }
  ),
  aether_draught: parseSprite16(
    [
      '................',
      '......OOOO......',
      '......OKKO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '.....OGWWGO.....',
      '...OOGCCCCGOO...',
      '..OGWCCMMCCBGO..',
      '..OGCCMWWMCCBO..',
      '..OGCCMMMMCCBO..',
      '..OGBMMMMMMBBO..',
      '...OBBBBBBBBO...',
      '....OODDDDOO....',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
    { O: '#121a2e', K: '#9c6e42', G: '#cde8f5', W: '#ffffff', C: '#5ce1ff', M: '#45e6a8', B: '#2072b8', D: '#163f73' }
  ),
  phoenix_elixir: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OGGGGO.....',
      '......OYYO......',
      '.....OOGGOO.....',
      '....OGWWWWGO....',
      '..OOGYYYYYYGOO..',
      '.OGWYFFFFFFRYGO.',
      '.OGYFFWWWWFFRGO.',
      '.OGFFFFFFFFRRGO.',
      '.OGRRRRRRRRRRGO.',
      '..OGRRDDDDDRGO..',
      '...OOGGGGGGOO...',
      '.....OOOOOO.....',
      '................',
      '................',
    ],
    { O: '#2b0f0a', G: '#f0c456', W: '#ffffff', Y: '#fff08a', F: '#ff8a1f', R: '#d92e14', D: '#8c1709' }
  ),
  basilisk_antivenom: parseSprite16(
    [
      '................',
      '......OOOO......',
      '......OKKO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '....OOGWWGOO....',
      '...OGLLLLLLGO...',
      '...OGLLWWLLGO...',
      '...OGGLLLLGGO...',
      '...OGGGGGGGGO...',
      '...OGBBBBBBGO...',
      '....OBBBBBBO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
    { O: '#142417', K: '#a87d4b', G: '#40b858', W: '#f4ffdb', L: '#9cff6b', B: '#1e6e34' }
  ),
  wyvern_broth: parseSprite16(
    [
      '................',
      '....S...S..S....',
      '.....S..S.S.....',
      '....S....S......',
      '..OOOOOOOOOOOO..',
      '.OWBCCCCCCCCBWO.',
      '.OBCCMMCCGGCCBO.',
      '.OBCCMMCCGGCCBO.',
      '.OOBBBBBBBBBBOO.',
      '..OIIIIIIIIIIO..',
      '..OIIDDDDDDIIO..',
      '...OODDDDDDOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
    ],
    { O: '#1a2029', S: '#d9f6ff', W: '#f0fbff', C: '#62c4e8', B: '#2d7aa6', M: '#c96f4a', G: '#72e39a', I: '#6e7b8a', D: '#3e4752' }
  ),
  apple_tart: parseSprite16(
    [
      '................',
      '................',
      '....OOOOOOOO....',
      '..OOCCHHHHCCOO..',
      '.OCCHRRYYRRHCCO.',
      '.OCHRYYRRYYRHCO.',
      '.OCRRYYHHYYRRCO.',
      '.OCHRYYRRYYRHCO.',
      '.OCCHRRYYRRHCCO.',
      '.ODDCCHHHHCCDD0.'.replace('0', 'O'),
      '..OODDDDDDDDOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#2e1b0d', C: '#d49a4a', H: '#f2c777', D: '#966124', R: '#c9382e', Y: '#f7d259' }
  ),
  mushroom_pie: parseSprite16(
    [
      '................',
      '................',
      '....OOOOOOOO....',
      '..OOHHHHHHHHOO..',
      '.OHHCCCGGCCCHHO.',
      '.OHCCGGWWGGCCDO.',
      '.OHCCGGGGGGCCDO.',
      '.OHCCCGGGGCCCDO.',
      '.OCCCCCCCCCCCDO.',
      '.ODDDDDDDDDDDDO.',
      '..OOBBBBBBBBOO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#2b1b0e', H: '#f0c878', C: '#c98e40', D: '#8c5a20', B: '#5e3b15', G: '#5ec9a8', W: '#d9fff2' }
  ),
  shepherds_stew: parseSprite16(
    [
      '................',
      '.....S...S......',
      '....S...S.......',
      '..OOOOOOOOOOOO..',
      '.OBBMMGGBBMMBBO.',
      '.OBMMMGGBBYYYBO.',
      '.OBBBBBMMGGYYBO.',
      '.OOBBBBBBBBBBOO.',
      '..OCCCCCCCCCCO..',
      '..OCCDDDDDDCCO..',
      '...OODDDDDDOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#21160e', S: '#f2eadc', B: '#8f4c24', M: '#c45b3b', G: '#5da649', Y: '#e8c468', C: '#6b4226', D: '#402514' }
  ),
  berry_jam: parseSprite16(
    [
      '................',
      '....OOOOOOOO....',
      '...OWWWWWWWWO...',
      '...ORRRRRRRRO...',
      '....OOGGGGOO....',
      '...OGPPPPPPGO...',
      '...OGPHHHPPGO...',
      '...OGPPPPPPGO...',
      '...OGPPYYPPGO...',
      '...OGPPYYPPGO...',
      '...OGPDDDDPGO...',
      '...OODDDDDDOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
    ],
    { O: '#26131c', W: '#f5ebd6', R: '#b83248', G: '#d9c8ae', P: '#9c2454', H: '#e0588c', D: '#5e1230', Y: '#f2d99b' }
  ),
  fae_nectar_mead: parseSprite16(
    [
      '................',
      '......OOOO......',
      '......OKKO......',
      '.....OOOOOO.....',
      '.....OGGGGO.....',
      '....OGYYYYGO....',
      '...OGYWWWWYGO...',
      '...OGYEEEEYGO...',
      '...OGYYYYYYGO...',
      '...OGEEDDEEGO...',
      '...OGDDDDDDGO...',
      '....OODDDDOO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
    { O: '#1b2618', K: '#a3723e', G: '#c9e8d4', W: '#f5fff2', Y: '#f2d052', E: '#52e08e', D: '#9e7d1e' }
  ),
  ember_spiced_ale: parseSprite16(
    [
      '................',
      '....OOOOOOOO....',
      '...OWWWWWWWWO...',
      '..OWWFFWWFFWWO..',
      '..OOCCCCCCCCOOO.',
      '..OCCHHFFHHCO.O.',
      '..OCCHFFFFHCO.O.',
      '..OCCCFFFFCCO.O.',
      '..OCCRRRRRCCOOO.',
      '..OCBDDDDDBCO...',
      '..OOBBBBBBBBO...',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#26140b', W: '#fff4dc', F: '#ff8a24', R: '#c93818', H: '#e8a243', C: '#8c4b22', B: '#592d12', D: '#401e0c' }
  ),
  smoked_cheese_wheel: parseSprite16(
    [
      '................',
      '................',
      '................',
      '....OOOOOOOO....',
      '..OOHHHHHHHHOO..',
      '.OHHYYYYYYYYHHO.',
      '.OHYYDYYYYDYYHO.',
      '.OYYYYYYYYYYYYO.',
      '.OBBYYYYYYYYBBO.',
      '.OBBBDDDDDDBBBO.',
      '.ORRRRRRRRRRRRO.',
      '..OORRRRRRRROO..',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
    ],
    { O: '#2b180a', H: '#ffe88a', Y: '#f0be43', D: '#c48921', B: '#9c5f18', R: '#6b3b10' }
  ),
  trail_mix: parseSprite16(
    [
      '................',
      '................',
      '.....OOOOOO.....',
      '....OLLHHLLO....',
      '.....OYYYYO.....',
      '...OOLLLLLLOO...',
      '..OLRRLGGLRRLO..',
      '..OLRRLYYLGGLO..',
      '..OLYYLRRLYYLO..',
      '..OLLDDDDDDLLO..',
      '..OODDDDDDDDOO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#26180d', L: '#9c6839', H: '#c99159', D: '#633e1e', Y: '#f0cf65', R: '#c9364a', G: '#62b84f' }
  ),
  blade_whetstone: parseSprite16(
    [
      '................',
      '................',
      '................',
      '......OOOOOO....',
      '....OOHHHHSSO...',
      '...OHHSSSSSSSO..',
      '..OHSSSSDDSSSSO.',
      '..OSSSSDDDDSSSO.',
      '..OSDDDDDDDDSSO.',
      '..OODDDDDDDDDO..',
      '...OOBBBBBBOO...',
      '....OOOOOOOO....',
      '................',
      '....YY....YY....',
      '................',
      '................',
    ],
    { O: '#1d1c24', H: '#d2dae6', S: '#93a0b3', D: '#5e6a7d', B: '#3e4654', Y: '#ffd56b' }
  ),
  ember_blade_oil: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OCCCCO.....',
      '......OOOO......',
      '.....OGGGGO.....',
      '....OGGGGGGO....',
      '...OGGEEEEGGO...',
      '...OGEEFFFEGO...',
      '...OGEFFHFEGO...',
      '...OGEFFFFEGO...',
      '...OGGEEEEGGO...',
      '....OGGGGGGO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
    { O: '#26120c', C: '#a86b3a', G: '#592920', E: '#d6451e', F: '#ff8a24', H: '#ffe18c' }
  ),
  ironbark_draught: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OCCCCO.....',
      '......OOOO......',
      '.....OGGGGO.....',
      '....OBBBBBBO....',
      '...OBBBBBBBBO...',
      '...OBBTTTTBBO...',
      '...OBTHHHHTBO...',
      '...OBTTTTTTBO...',
      '...OBBBBBBBBO...',
      '....OLLLLLLO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
    { O: '#1b1612', C: '#8c603c', G: '#4a6b48', B: '#5e3d28', L: '#3e2618', T: '#6ab868', H: '#b2f09c' }
  ),
  starlight_philter: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OSSSSO.....',
      '......OOOO......',
      '.....OGGGGO.....',
      '....OGGGGGGO....',
      '...OGBBBBBBGO...',
      '...OGBHHHBBGO...',
      '...OGBHCCBBGO...',
      '...OGBBBBBBGO...',
      '....OGGGGGGO....',
      '.....OOOOOO.....',
      '................',
      '..S..........S..',
      '................',
      '................',
    ],
    { O: '#18182e', S: '#d9e8ff', G: '#34497a', B: '#4ca6ff', H: '#b8ecff', C: '#ffffff' }
  ),
  hunters_cordial: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OCCCCO.....',
      '......OOOO......',
      '.....OGGGGO.....',
      '....OLLLLLLO....',
      '...OLLAAAALLO...',
      '...OLAAHHAAALO..',
      '...OLAAAAAAALO..',
      '...OLAAJJAALO...',
      '....OLLLLLLO....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#1e1912', C: '#9e6c38', G: '#4d7a47', L: '#754d29', A: '#67c259', H: '#c3f79e', J: '#395eb8' }
  ),
  travellers_hard_ration: parseSprite16(
    [
      '................',
      '................',
      '...OOOOOOOOOO...',
      '..OWWWWWWWWWWO..',
      '..OWWBBBBBBWWO..',
      '..OWBBRRRRBBWO..',
      '..OWBBRYYRBBWO..',
      '..OWBBRRRRBBWO..',
      '..OWWBBBBBBWWO..',
      '..OWWWWWWWWWWO..',
      '...OODDDDDDOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#26180c', W: '#e6c86e', B: '#b88546', D: '#8c5d2a', R: '#b3342c', Y: '#ffe38a' }
  ),
  spiced_berry_wine: parseSprite16(
    [
      '................',
      '......OOOO......',
      '.....OCCCCO.....',
      '.....OGGGGO.....',
      '......OGGO......',
      '.....OGGGGO.....',
      '....OGWRRWGO....',
      '....OGWRRWGO....',
      '....OGRRRWGO....',
      '....OGRRRWGO....',
      '....OGRRRWGO....',
      '.....OGGGGO.....',
      '.....OOOOOO.....',
      '................',
      '................',
      '................',
    ],
    { O: '#241016', C: '#9c6334', G: '#592935', W: '#f2b880', R: '#a81c3a' }
  ),
  suncrest_roast: parseSprite16(
    [
      '................',
      '................',
      '......OOOOOO....',
      '....OOHHHHSSO...',
      '...OHHMMMMMMMO..',
      '..OWWMMMMSSMMMO.',
      '..OWWMMMMSSMMMO.',
      '...OOMMMMMMMMO..',
      '..OOSSSSSSSSSOO.',
      '.OSSSSSSSSSSSSO.',
      '..OOOOOOOOOOOO..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#29170a', H: '#ffb84d', S: '#ffe38a', M: '#a6441d', W: '#fff2d6' }
  ),
  smoked_venison_sausage: parseSprite16(
    [
      '................',
      '................',
      '.....OOOOOO.....',
      '...OORRRRRROO...',
      '..ORRHHRRRRRO...',
      '..ORRDDDDDDRRO..',
      '..ORROOOOOORRO..',
      '...OORRRRRROO...',
      '..ORRHHRRRRRO...',
      '..ORRDDDDDDRRO..',
      '...OOOOOOOOOO...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#24120c', R: '#8c2d20', H: '#c95c3c', D: '#5c1a12' }
  ),
  salve_bandage: parseSprite16(
    [
      '................',
      '................',
      '....OOOOOOOO....',
      '..OOWWWWWWWWOO..',
      '.OWWHHWWWWWHWWO.',
      '.OWWHGGWWGWHWWO.',
      '.OWWWGGGGWWWWO..',
      '.OWWYYYYYYWWWO..',
      '.OWWWYYYYWWWWO..',
      '..OOWWWWWWWWOO..',
      '...OODDDDDDOO...',
      '....OOOOOOOO....',
      '................',
      '................',
      '................',
      '................',
    ],
    { O: '#241b12', W: '#f0e6d2', H: '#ffffff', D: '#bfb097', G: '#57b552', Y: '#f0b83a' }
  ),
};

export const ITEM_SPRITES: Record<string, PixelGrid16> = Object.fromEntries(
  Object.entries(RAW_ITEM_SPRITES).map(([key, grid]) => [
    key,
    grid.length === 256 ? upgradeGrid16To32(grid) : grid,
  ])
);

// Sprite offscreen canvas cache (supports both 16x16 legacy and 32x32 HD quartered-pixel grids)
const spriteCache = new Map<string, HTMLCanvasElement>();
const spriteCacheByGrid = new WeakMap<PixelGrid16, HTMLCanvasElement>();
const rectSpriteCacheByGrid = new WeakMap<PixelGrid16, Map<string, HTMLCanvasElement>>();

export function getSpriteCanvas(grid: PixelGrid16): HTMLCanvasElement {
  const cachedByGrid = spriteCacheByGrid.get(grid);
  if (cachedByGrid) return cachedByGrid;

  const key = grid.join('|');
  const existing = spriteCache.get(key);
  if (existing) {
    spriteCacheByGrid.set(grid, existing);
    return existing;
  }

  const dim = grid.length === 1024 ? 32 : 16;
  const canvas = document.createElement('canvas');
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const len = dim * dim;
    for (let i = 0; i < len; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(i % dim, Math.floor(i / dim), 1, 1);
    }
  }
  spriteCache.set(key, canvas);
  spriteCacheByGrid.set(grid, canvas);
  return canvas;
}

export function getRectSpriteCanvas(
  grid: PixelGrid16,
  w = PAPER_DOLL_W,
  h = PAPER_DOLL_H
): HTMLCanvasElement {
  const sizeKey = `${w}x${h}`;
  const cachedByGrid = rectSpriteCacheByGrid.get(grid)?.get(sizeKey);
  if (cachedByGrid) return cachedByGrid;

  const key = `${w}x${h}|${grid.join('|')}`;
  const existing = spriteCache.get(key);
  if (existing) {
    let sizeCache = rectSpriteCacheByGrid.get(grid);
    if (!sizeCache) {
      sizeCache = new Map();
      rectSpriteCacheByGrid.set(grid, sizeCache);
    }
    sizeCache.set(sizeKey, existing);
    return existing;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const len = Math.min(grid.length, w * h);
    for (let i = 0; i < len; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(i % w, Math.floor(i / w), 1, 1);
    }
  }
  spriteCache.set(key, canvas);
  let sizeCache = rectSpriteCacheByGrid.get(grid);
  if (!sizeCache) {
    sizeCache = new Map();
    rectSpriteCacheByGrid.set(grid, sizeCache);
  }
  sizeCache.set(sizeKey, canvas);
  return canvas;
}

export function drawHeroWithArmor(
  ctx: CanvasRenderingContext2D,
  heroGrid: PixelGrid16,
  armor: { helm?: PixelGrid16 | null; chest?: PixelGrid16 | null; legs?: PixelGrid16 | null },
  dx: number,
  dy: number,
  w: number,
  h: number
) {
  ctx.drawImage(getSpriteCanvas(heroGrid), dx, dy, w, h);
  if (isValidSpriteGrid(armor.legs)) {
    ctx.drawImage(
      getSpriteCanvas(armor.legs),
      dx + w * 0.12,
      dy + h * 0.62,
      w * 0.76,
      h * 0.42
    );
  }
  if (isValidSpriteGrid(armor.chest)) {
    ctx.drawImage(
      getSpriteCanvas(armor.chest),
      dx + w * 0.04,
      dy + h * 0.36,
      w * 0.92,
      h * 0.46
    );
  }
  if (isValidSpriteGrid(armor.helm)) {
    ctx.drawImage(
      getSpriteCanvas(armor.helm),
      dx + w * 0.1,
      dy - h * 0.06,
      w * 0.8,
      h * 0.52
    );
  }
}

export const NAMED_SPRITES: Record<string, PixelGrid16> = {
  hero: DEFAULT_HERO_SPRITE,
  elf: SPRITE_ELF_HERO,
  dwarf: SPRITE_DWARF_HERO,
  ashborn: SPRITE_ASHBORN_HERO,
  vanguard: SPRITE_VANGUARD,
  ranger: SPRITE_RANGER,
  acolyte: SPRITE_ACOLYTE,
  artisan: SPRITE_ARTISAN,
  farmer: SPRITE_FARMER,
  fisherman: SPRITE_FISHERMAN,
  merchant: SPRITE_MERCHANT,
  guildmaster: SPRITE_GUILDMASTER,
  guard_spearman: SPRITE_GUARD_SPEAR,
  guard_archer: SPRITE_GUARD_ARCHER,
  corpse: SPRITE_CORPSE,
  bone_archer: SPRITE_BONE_ARCHER,
  fog_stalker: SPRITE_FOG_STALKER,
  blight_hound: SPRITE_BLIGHT_HOUND,
  crypt_knight: SPRITE_CRYPT_KNIGHT,
  necromancer: SPRITE_NECROMANCER,
  wraith: SPRITE_WRAITH,
  dire_bat: SPRITE_DIRE_BAT,
  plague_rider: SPRITE_PLAGUE_RIDER,
  knuckles: SPRITE_KNUCKLES,
  dagger: SPRITE_DAGGER,
  axe: SPRITE_BATTLEAXE,
  sword: SPRITE_SWORD,
  mace: SPRITE_MACE,
  spear: SPRITE_SPEAR,
  bow: SPRITE_BOW,
  crossbow: SPRITE_CROSSBOW,
  staff: SPRITE_STAFF,
  shield: SPRITE_SHIELD,
  helm: SPRITE_HELM,
  chestplate: SPRITE_CHESTPLATE,
  greaves: SPRITE_GREAVES,
  boots: SPRITE_BOOTS,
  belt: SPRITE_BELT,
  ring: SPRITE_RING,
  crown_ember: SPRITE_CROWN_EMBER,
  sunblade: SPRITE_SUNBLADE,
  fireball: SPRITE_FIREBALL,
  shadowbolt: SPRITE_SHADOWBOLT,
  ashwood_steed: SPRITE_HORSE,
  warhorse: SPRITE_WARHORSE,
  shadow_worg: SPRITE_WORG,
  pig: SPRITE_ANIMAL_PIG,
  chicken: SPRITE_ANIMAL_CHICKEN,
  sheep: SPRITE_ANIMAL_SHEEP,
  cow: SPRITE_ANIMAL_COW,
  cat: SPRITE_ANIMAL_CAT,
  rat: SPRITE_ANIMAL_RAT,
  bird: SPRITE_ANIMAL_BIRD,
  deer: SPRITE_ANIMAL_DEER,
  boar: SPRITE_ANIMAL_BOAR,
  wolf: SPRITE_ANIMAL_WOLF,
  bear: SPRITE_ANIMAL_BEAR,
  rabbit: SPRITE_ANIMAL_RABBIT,
  goat: SPRITE_ANIMAL_GOAT,
  crow: SPRITE_ANIMAL_CROW,
  mire_croc: SPRITE_ANIMAL_MIRE_CROC,
  ...ITEM_SPRITES,
};

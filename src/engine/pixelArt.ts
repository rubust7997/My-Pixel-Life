import { PixelGrid16 } from '../types/game';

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

// Default Isekai Traveler Hero (16x16 detailed hooded ranger-knight)
export const DEFAULT_HERO_SPRITE: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oHHHHHho....',
    '...oHHhhhHHHo...',
    '...oHhoooohHo...',
    '...oHoSSSSSoo...',
    '...ooSEoEoSo....',
    '....oSSSSSSo....',
    '...ooCCCCCCoo...',
    '..oCCcAAAAcCCo..',
    '..oCcAAbbAAcCo..',
    '..oSSoAAAAoSSo..',
    '...ooAAAAAAoo...',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    H: '#4a2525',
    h: '#7a3535',
    S: '#d9b28c',
    E: '#221c24',
    C: '#323a47',
    c: '#515d70',
    A: '#5f6775',
    b: '#cfa16b',
    B: '#473023',
    D: '#2b1c14',
  }
);

// Colonist Archetype Sprites
export const SPRITE_VANGUARD: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMMmmmmMMo...',
    '...oMooooooMo...',
    '...oMoSSSSSoo...',
    '...oMoEoEoMo....',
    '....oMMMMMMo....',
    '..ooCCCCCCCCoo..',
    '.oCCmMMMMMMmCCo.',
    '.oCmMMggggMMmCo.',
    '.oMMoMMMMMMoMMo.',
    '..oooBBBBBBooo..',
    '....oMMooMMo....',
    '....oMmoomMo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    M: '#767185',
    m: '#b4b7c4',
    S: '#cfa682',
    E: '#141013',
    C: '#453e4f',
    g: '#cfa16b',
    B: '#59331e',
    D: '#2e262b',
  }
);

export const SPRITE_RANGER: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oGGGGggo....',
    '...oGGggggGGo...',
    '...oGoooooooGo..',
    '...oGoSSSSSoo...',
    '...oGoEoEoSo....',
    '....oSSSSSSo....',
    '...ooGGGGGGoo...',
    '..oGGLLLLLLGGo..',
    '..oGLLbbbbLLGo..',
    '..oSSoLLLLoSSo..',
    '...ooLLLLLLoo...',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    G: '#264a32',
    g: '#42734b',
    S: '#dbb38c',
    E: '#141013',
    L: '#693c21',
    b: '#9c6137',
    B: '#3b2316',
    D: '#241710',
  }
);

export const SPRITE_ACOLYTE: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oVVVVo.....',
    '....oVVvvVVo....',
    '...oVVooooVVo...',
    '...oVoSSSSSoo...',
    '...oVoEoEoSo....',
    '....oSSSSSSo....',
    '...ooVVVVVVoo...',
    '..oVVvPPPPvVVo..',
    '..oVvPPggPPvVo..',
    '..oSSoPPPPoSSo..',
    '...ooPPPPPPoo...',
    '...oPPPPPPPoo...',
    '...oPPooooPPo...',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    V: '#38224a',
    v: '#6b3e82',
    P: '#4d2b66',
    g: '#f7d66d',
    S: '#d9b28c',
    E: '#63a6c9',
    D: '#241729',
  }
);

export const SPRITE_ARTISAN: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oBBBBbbbBo...',
    '...oBooooooBo...',
    '...oBoSSSSSoo...',
    '...oBoEoEoSo....',
    '....oSSSSSSo....',
    '...ooAAAAAAoo...',
    '..oAAWLLLLWAAo..',
    '..oAWLbbbbLWAo..',
    '..oSSoLLLLoSSo..',
    '...ooLLLLLLoo...',
    '....oCCooCCo....',
    '....oCcoocCo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    B: '#693c21',
    b: '#9c6137',
    S: '#d9b28c',
    E: '#141013',
    A: '#c9c2b2',
    W: '#767185',
    L: '#59331e',
    C: '#3c4654',
    c: '#596578',
    D: '#2b1c14',
  }
);

export const SPRITE_FARMER: PixelGrid16 = parseSprite16(
  [
    '....oooooooo....',
    '...oYYYYyyyyo...',
    '..oYYyyyyyyyyo..',
    '.oYYYYyyyyyyyyo.',
    '..oooSSSSSSooo..',
    '...oSEoSSoESo...',
    '....oSSSSSSo....',
    '...ooGGGGGGoo...',
    '..oGGgGGGGgGGo..',
    '..oSSoBBBBBoSSo.',
    '...ooBBBBBBoo...',
    '....oCCooCCo....',
    '....oCcoocCo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    Y: '#b8862d',
    y: '#e6c265',
    S: '#d9b28c',
    E: '#141013',
    G: '#3b6b42',
    g: '#598c4e',
    B: '#693c21',
    C: '#473023',
    c: '#694632',
    D: '#24140c',
  }
);

export const SPRITE_MERCHANT: PixelGrid16 = parseSprite16(
  [
    '...oooooooooo...',
    '..oGGGGggggGGo..',
    '...ooMMMMMMoo...',
    '...oMoSSSSSoo...',
    '...oMoEoEoSo....',
    '....oSbbbbSo....',
    '..ooMMMMMMMMoo..',
    '.oPPmMMMMMMmPPo.',
    '.oPPmMMggMMmPPo.',
    '.oPPoMMMMMMoSSo.',
    '..oooBBBBBBooo..',
    '....oCCooCCo....',
    '....oCcoocCo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    G: '#5e1d1d',
    g: '#a62b2b',
    M: '#3c4f6b',
    m: '#5f7aa1',
    S: '#d9b28c',
    E: '#141013',
    b: '#9c6137',
    P: '#7a4b29',
    B: '#473023',
    C: '#2b2936',
    c: '#484559',
    D: '#1e1612',
  }
);

// Enemies
export const SPRITE_CORPSE: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oZZZZzzo....',
    '...oZZzzzzZZo...',
    '...oZooooooZo...',
    '...oZoRZZRZo....',
    '....oZZmmZZo....',
    '...ooRRRRRRoo...',
    '..oRRrCCCCrRRo..',
    '..oRrCCbbCCrRo..',
    '..oZZoCCCCoZZo..',
    '...ooCCCCCCoo...',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oZZoo..oZZo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    Z: '#65785c',
    z: '#8fa382',
    R: '#c92a2a',
    r: '#4a5744',
    m: '#3a4236',
    C: '#3c363e',
    b: '#5c4b43',
    B: '#2d282e',
  }
);

export const SPRITE_BONE_ARCHER: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oBBBBbbo....',
    '...oBBooooBBo...',
    '...oBoEooEoBo...',
    '...oBooooooBo...',
    '....oBoBBoBo....',
    '...ooBBBBBBoo...',
    '..oCCoBooBoCCo..',
    '..oCooBBBBooCo..',
    '..oBBoBooBoBBo..',
    '...oooBBBBooo...',
    '....oBBoobBo....',
    '....oBboobBo....',
    '...oBBo..oBBo...',
    '...ooo....ooo...',
    '................',
  ],
  {
    o: '#141013',
    B: '#d9d3c5',
    b: '#b0a896',
    E: '#e05545',
    C: '#3d3340',
  }
);

export const SPRITE_FOG_STALKER: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oSSSSSSo....',
    '...oSSssssSSo...',
    '..oSSoEEEEoSSo..',
    '..oSSooooooSSo..',
    '...oSSSSSSSSo...',
    '..ooSSssssSSoo..',
    '.oSSsSSSSSSsSSo.',
    '.oSsSSSSSSSSsSo.',
    '.oSSoSSSSSSoSSo.',
    '..oooSSSSSSooo..',
    '...oSSoSSoSSo...',
    '..oSSo.oo.oSSo..',
    '..ooo......ooo..',
    '................',
    '................',
  ],
  {
    o: '#0c0b10',
    S: '#252636',
    s: '#3d415c',
    E: '#63e6be',
  }
);

export const SPRITE_NECROMANCER: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '.....oNNNNn.....',
    '....oNNnnNNo....',
    '...oNNooooNNo...',
    '...oNoGGGGNoo...',
    '...oNoooooNo....',
    '....oNNNNNNo....',
    '..ooNNNNNNNNno..',
    '.oNNnPPPPPPnNNo.',
    '.oNnPPggggPPnNo.',
    '.oNNoPPPPPPoGGo.',
    '..oooPPPPPPooo..',
    '...oPPPPPPPPo...',
    '...oPPooooPPo...',
    '..oDDoo..oDDo...',
    '..ooo....oooo...',
  ],
  {
    o: '#141013',
    N: '#1f1829',
    n: '#3b2b52',
    P: '#2c1e3d',
    g: '#b678db',
    G: '#7ce86b',
    D: '#14101a',
  }
);

// Default Weapons, Shields & Spells (16x16)
export const SPRITE_DAGGER: PixelGrid16 = parseSprite16(
  [
    '................',
    '.............oo.',
    '............oWwo',
    '...........oWwo.',
    '..........oWwo..',
    '.........oWSo...',
    '........oWSo....',
    '.......oWSo.....',
    '....oooSSo......',
    '...oGGGo........',
    '...oGoo.........',
    '..oLlo..........',
    '.oLlo...........',
    '.oBo............',
    '..oo............',
    '................',
  ],
  { o: '#141013', W: '#e8e6e1', w: '#b4b7c4', S: '#767185', G: '#cfa16b', L: '#693c21', l: '#9c6137', B: '#3b2316' }
);

export const SPRITE_SWORD: PixelGrid16 = parseSprite16(
  [
    '..............oo',
    '.............oWw',
    '............oWwo',
    '...........oWwo.',
    '..........oWwo..',
    '.........oWwo...',
    '........oWSo....',
    '.......oWSo.....',
    '......oWSo......',
    '...oooSSo.......',
    '..oGGGGo........',
    '...ooLo.........',
    '..oLlo..........',
    '.oLlo...........',
    'oGGo............',
    'ooo.............',
  ],
  { o: '#141013', W: '#e8e6e1', w: '#b4b7c4', S: '#767185', G: '#cfa16b', L: '#693c21', l: '#9c6137' }
);

export const SPRITE_BOW: PixelGrid16 = parseSprite16(
  [
    '......oooo......',
    '....ooBBBBoo....',
    '...oBbo..oBbo...',
    '..oBbo....oBbo..',
    '.oBbo......oSo..',
    '.oBo.......oSo..',
    'oBbo.......oSo..',
    'oGGo.......oSo..',
    'oBbo.......oSo..',
    '.oBo.......oSo..',
    '.oBbo......oSo..',
    '..oBbo....oBbo..',
    '...oBbo..oBbo...',
    '....ooBBBBoo....',
    '......oooo......',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', G: '#cfa16b', S: '#d9d3c5' }
);

export const SPRITE_STAFF: PixelGrid16 = parseSprite16(
  [
    '...........oooo.',
    '..........oCCCCo',
    '.........oCCwwCC',
    '.........oCwwwwC',
    '..........oCCCCo',
    '.........ooBBBB.',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oBbo...........',
    '.ooo............',
    '................',
  ],
  { o: '#141013', C: '#63a6c9', w: '#e8e6e1', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_SHIELD: PixelGrid16 = parseSprite16(
  [
    '..oooooooooooo..',
    '.oRRRRRRRRRRRRo.',
    '.oRmmmmmmmmmmRo.',
    '.oRmSSSSSSSSmRo.',
    '.oRmSSGGGGSSmRo.',
    '.oRmSGggggGSmRo.',
    '.oRmSGgWWgGSmRo.',
    '.oRmSGggggGSmRo.',
    '.oRmSSGGGGSSmRo.',
    '..oRmSSSSSSmRo..',
    '..oRmmmmmmmmRo..',
    '...oRRRRRRRRo...',
    '....oRmmmmRo....',
    '.....oRRRRo.....',
    '......oooo......',
    '................',
  ],
  { o: '#141013', R: '#693c21', m: '#9c6137', S: '#453e4f', G: '#cfa16b', g: '#f7d66d', W: '#e8e6e1' }
);

export const SPRITE_FIREBALL: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '....ooRRRRoo....',
    '...oRROOOORRo...',
    '..oRROYYYYORRo..',
    '..oROYYWWYYORo..',
    '.oROYYWWWWYYORo.',
    '.oROYYWWWWYYORo.',
    '..oROYYWWYYORo..',
    '..oRROYYYYORRo..',
    '...oRROOOORRo...',
    '....ooRRRRoo....',
    '......oooo......',
    '................',
    '................',
    '................',
  ],
  { o: '#4a1212', R: '#c92a2a', O: '#f27424', Y: '#f7d66d', W: '#fff4d6' }
);

export const SPRITE_SHADOWBOLT: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '....ooVVVVoo....',
    '...oVVPPPPVVo...',
    '..oVVPWWWWPVVo..',
    '..oVPWWooWWPVo..',
    '.oVPWWo..oWWPVo.',
    '.oVPWWo..oWWPVo.',
    '..oVPWWooWWPVo..',
    '..oVVPWWWWPVVo..',
    '...oVVPPPPVVo...',
    '....ooVVVVoo....',
    '......oooo......',
    '................',
    '................',
    '................',
  ],
  { o: '#140c1f', V: '#4d2b66', P: '#b678db', W: '#e9cffc' }
);

// Racial Hero Variations (16x16)
export const SPRITE_ELF_HERO: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oGGGGggo....',
    '...oGGggggGGo...',
    '..oSGoSSSSSoGo..',
    '...ooSEoEoSoo...',
    '....oSSSSSSo....',
    '...ooCCCCCCoo...',
    '..oCCgAAAAgCCo..',
    '..oCgAAbbAAgCo..',
    '..oSSoAAAAoSSo..',
    '...ooAAAAAAoo...',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    G: '#1d3b2b',
    g: '#598c4e',
    S: '#e8d2b7',
    E: '#63a6c9',
    C: '#2d5980',
    A: '#b4b7c4',
    b: '#f7d66d',
    B: '#3b2316',
    D: '#1e1612',
  }
);

export const SPRITE_DWARF_HERO: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '...oMMMMMMMMo...',
    '...oMoSSSSSoo...',
    '...oMoEoEoSo....',
    '...oOBBBBBBOo...',
    '..ooOBBbbBBOoo..',
    '.oAAOBBBBBBOAAo.',
    '.oAAmAAAAAAmAAo.',
    '.oSSmAAbbAAmSSo.',
    '..oooAAAAAAooo..',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    O: '#141013',
    M: '#767185',
    S: '#d9b28c',
    E: '#141013',
    B: '#9c6137',
    b: '#f29d38',
    A: '#453e4f',
    m: '#b4b7c4',
    D: '#241710',
  }
);

export const SPRITE_ASHBORN_HERO: PixelGrid16 = parseSprite16(
  [
    '...oo......oo...',
    '...oKo....oKo...',
    '....oKooooKo....',
    '...oRRRRRRRRo...',
    '...oRoEoEoRo....',
    '....oRRRRRRo....',
    '...ooCCCCCCoo...',
    '..oCCkAAAAkCCo..',
    '..oCkAAggAAkCo..',
    '..oRRoAAAAoRRo..',
    '...ooAAAAAAoo...',
    '....oBBooBBo....',
    '....oBboobBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  {
    o: '#141013',
    K: '#262129',
    k: '#6b3e82',
    R: '#a62b2b',
    E: '#f7d66d',
    C: '#38224a',
    A: '#262129',
    g: '#e05545',
    B: '#1b161e',
    D: '#141013',
  }
);

// Armor Sprites
export const SPRITE_HELM: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMMmmmmMMo...',
    '...oMmMMMMmMo...',
    '...oMooooooMo...',
    '...oMo....oMo...',
    '...oMo.oo.oMo...',
    '...oMooooooMo...',
    '....oMMMMMMo....',
    '.....oooooo.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#b4b7c4' }
);

export const SPRITE_CHESTPLATE: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oooo....oooo..',
    '.oMMMMooooMMMMo.',
    '.oMmMMMMMMMMmMo.',
    '.oMMMMMMMMMMMMo.',
    '..oMMGGGGGGMMo..',
    '..oMMGggggGMMo..',
    '..oMMMMMMMMMMo..',
    '...oMMMMMMMMo...',
    '...oMMmmmmMMo...',
    '...oMMBBBBMMo...',
    '...oooooooooo...',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', M: '#453e4f', m: '#767185', G: '#cfa16b', g: '#f7d66d', B: '#693c21' }
);

export const SPRITE_GREAVES: PixelGrid16 = parseSprite16(
  [
    '................',
    '....oooooooo....',
    '...oBBBBBBBBoo..',
    '...oMMMMMMMMMo..',
    '...oMMooooMMMo..',
    '...oMMo..oMMo...',
    '...oMmo..oMmo...',
    '...oMMo..oMMo...',
    '...oMMo..oMMo...',
    '..oDDDo..oDDDo..',
    '..oDddo..oDddo..',
    '..ooooo..ooooo..',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', M: '#453e4f', m: '#767185', D: '#262129', d: '#453e4f' }
);

export const SPRITE_CROWN_EMBER: PixelGrid16 = parseSprite16(
  [
    '................',
    '..oo...oo...oo..',
    '.oGGo.oGGo.oGGo.',
    '.oGgGoOGgGoOGgGo',
    '.oGGgGGGgGGGgGGo',
    '.oGGRGGGGGGGRGGo',
    '.oGGGGGGGGGGGGGo',
    '..ooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', O: '#141013', G: '#cfa16b', g: '#f7d66d', R: '#e05545' }
);

export const SPRITE_SUNBLADE: PixelGrid16 = parseSprite16(
  [
    '..............oo',
    '.............oYY',
    '............oYYo',
    '...........oYWo.',
    '..........oYWo..',
    '.........oYWo...',
    '........oYRo....',
    '.......oYRo.....',
    '......oYRo......',
    '..ooooRRo.......',
    '.oGGGGGo........',
    '..oooRo.........',
    '..oGGo..........',
    '.oGGo...........',
    'oRRo............',
    'ooo.............',
  ],
  { o: '#141013', Y: '#f7d66d', W: '#fff4d6', R: '#e05545', G: '#cfa16b' }
);

export const SPRITE_GUILDMASTER: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oGGGGggo....',
    '...oGGggggGGo...',
    '...oGooooooGo...',
    '...oGoSSSSSoo...',
    '...oGoEoEoSo....',
    '....oSbbbbSo....',
    '..ooRRRRRRRRoo..',
    '.oRRgRRRRRRgRRo.',
    '.oRgRRggggRRgRo.',
    '.oSSoRRRRRRoSSo.',
    '..oooBBBBBBooo..',
    '....oCCooCCo....',
    '....oCcoocCo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    G: '#cfa16b',
    g: '#f7d66d',
    S: '#d9b28c',
    E: '#141013',
    b: '#e8e6e1',
    R: '#5e1d1d',
    B: '#473023',
    C: '#262129',
    c: '#453e4f',
    D: '#141013',
  }
);

// Mount Sprites (16x16)
export const SPRITE_HORSE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.........oooo...',
    '........oBBbbo..',
    '.......oBBooBBo.',
    '......oBBbBoooo.',
    '..oooooBBbo.....',
    '.oBBBBBBBbo.....',
    'oKBBBBBBBBoo....',
    'oKoBBBBBBBbo....',
    '...oBbo..oBbo...',
    '...oBbo..oBbo...',
    '...oBbo..oBbo...',
    '...oKko..oKko...',
    '...ooo....ooo...',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', K: '#262129', k: '#453e4f' }
);

export const SPRITE_WARHORSE: PixelGrid16 = parseSprite16(
  [
    '................',
    '.........oooo...',
    '........oMMmmo..',
    '.......oMMooMMo.',
    '......oMMgMoooo.',
    '..oooooBBMo.....',
    '.oMMMMMMMBMo....',
    'oKMMGGGGMMBMo...',
    'oKoMMMMMMMBMo...',
    '...oMmo..oMmo...',
    '...oBbo..oBbo...',
    '...oBbo..oBbo...',
    '...oKko..oKko...',
    '...ooo....ooo...',
    '................',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#b4b7c4', g: '#f7d66d', G: '#cfa16b', B: '#473023', b: '#693c21', K: '#262129', k: '#453e4f' }
);

export const SPRITE_WORG: PixelGrid16 = parseSprite16(
  [
    '................',
    '........oo..oo..',
    '........oSoooSo.',
    '.......oSSssSSo.',
    '.......oSEooESo.',
    '..ooooooSSssSSoo',
    '.oSSssSSSSSSsso.',
    'oKKsSSSSSSSSso..',
    'oKo.oSSooSSo....',
    '....oSSooSSo....',
    '....oSso.oSso...',
    '....oKko.oKko...',
    '....ooo...ooo...',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', S: '#262129', s: '#453e4f', E: '#e05545', K: '#141013', k: '#767185' }
);

// Additional Enemies
export const SPRITE_BLIGHT_HOUND: PixelGrid16 = parseSprite16(
  [
    '................',
    '.......oo..oo...',
    '......oRooooRo..',
    '......oRRrrRRo..',
    '.....oRREooERo..',
    '..ooooRRrrrrRRo.',
    '.oRRrrRRRRRRrro.',
    'oKKrRRRRRRRRro..',
    'oKo.oRRo.oRRo...',
    '....oRRo.oRRo...',
    '....oRro.oRro...',
    '....oKko.oKko...',
    '....ooo...ooo...',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', R: '#4a2525', r: '#7a3535', E: '#f7d66d', K: '#141013', k: '#767185' }
);

export const SPRITE_CRYPT_KNIGHT: PixelGrid16 = parseSprite16(
  [
    '.....oooooo.....',
    '....oMMMMMMo....',
    '...oMMmmmmMMo...',
    '...oMooooooMo...',
    '...oMoEoEoMo....',
    '....oMMMMMMo....',
    '..ooAAAAAAAAoo..',
    '.oAAmMMMMMMmAAo.',
    '.oAmMMppppMMmAo.',
    '.oMMoMMMMMMoMMo.',
    '..oooAAAAAAooo..',
    '....oMMooMMo....',
    '....oMmoomMo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
    '................',
  ],
  { o: '#141013', M: '#393c47', m: '#767185', E: '#b678db', A: '#262129', p: '#6b3e82', D: '#141013' }
);

// Additional Weapon Sprites
export const SPRITE_KNUCKLES: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '................',
    '....oooooooo....',
    '...oGGGGGGGGoo..',
    '..oGgGooooGgGGo.',
    '..oGo......oGGo.',
    '..oGooooooooGGo.',
    '...oGGGGGGGGGo..',
    '....oBBBBBBBo...',
    '....ooooooooo...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', G: '#cfa16b', g: '#f7d66d', B: '#473023' }
);

export const SPRITE_BATTLEAXE: PixelGrid16 = parseSprite16(
  [
    '........ooooo...',
    '.......oMMMMmo..',
    '......oMMmmMMMo.',
    '.....oMMmoooMMo.',
    '.....oMmoBBooMo.',
    '......oooBbooo..',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oKko...........',
    '.ooo............',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#b4b7c4', B: '#693c21', b: '#9c6137', K: '#cfa16b', k: '#473023' }
);

export const SPRITE_MACE: PixelGrid16 = parseSprite16(
  [
    '..........oooo..',
    '.........oMMmMo.',
    '........oMmMMmMo',
    '........oMMmMMMo',
    '.........oMMmMo.',
    '........oBbooo..',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oKko...........',
    '.ooo............',
    '................',
    '................',
  ],
  { o: '#141013', M: '#453e4f', m: '#b4b7c4', B: '#693c21', b: '#9c6137', K: '#cfa16b', k: '#473023' }
);

export const SPRITE_SPEAR: PixelGrid16 = parseSprite16(
  [
    '.............ooo',
    '............oMMm',
    '...........oMmMo',
    '..........oMMMo.',
    '.........oKko...',
    '........oBbo....',
    '.......oBbo.....',
    '......oBbo......',
    '.....oBbo.......',
    '....oBbo........',
    '...oBbo.........',
    '..oBbo..........',
    '.oBbo...........',
    'oBbo............',
    'ooo.............',
    '................',
  ],
  { o: '#141013', M: '#767185', m: '#e8e6e1', K: '#cfa16b', k: '#473023', B: '#693c21', b: '#9c6137' }
);

export const SPRITE_CROSSBOW: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '....ooBbbBoo....',
    '...oBboooobBo...',
    '..oBbo.oMo.ooo..',
    '..oBo.oMMmo.....',
    '...oooBMMBo.....',
    '....oBbbbbBo....',
    '...oBbo..oBbo...',
    '..oBbo....oKko..',
    '.oBbo......ooo..',
    '.ooo............',
    '................',
    '................',
    '................',
    '................',
  ],
  { o: '#141013', B: '#693c21', b: '#9c6137', M: '#767185', m: '#e8e6e1', K: '#cfa16b', k: '#473023' }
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

// Wraith — ghostly floating specter
export const SPRITE_WRAITH: PixelGrid16 = parseSprite16(
  [
    '................',
    '......oooo......',
    '....ooWWWWoo....',
    '...oWWwwwwWWo...',
    '..oWWwooooWWo...',
    '..oWwoESSSEwWo..',
    '..oWwoE..E.wWo..',
    '..oWWwoooowWWo..',
    '...oWWwwwwWWo...',
    '....oWWWWWWo....',
    '....oWgggggWo...',
    '....oWgggggWo...',
    '....oWggg..Wo...',
    '....oWg....Wo...',
    '....oW......o...',
    '....oo..........',
  ],
  {
    o: '#141013',
    W: '#2d5980',
    w: '#63a6c9',
    E: '#e8e6e1',
    S: '#1b334d',
    g: '#38224a',
  }
);

// Dire Bat — large flying beast
export const SPRITE_DIRE_BAT: PixelGrid16 = parseSprite16(
  [
    '................',
    '................',
    '..oo........oo..',
    '.oWWo......oWWo.',
    'oWWWWo....oWWWWo',
    'oWWwWWoooWWWwWWo',
    'oWWwWWRRRRWWwWWo',
    '.oWWWWREEERWWWWo',
    '..oWWWR..RWWWo..',
    '...oWWRRRRWWo...',
    '....oWWWWWWo....',
    '.....oW..Wo.....',
    '.....oW..Wo.....',
    '......oooo......',
    '................',
    '................',
  ],
  {
    o: '#141013',
    W: '#262129',
    w: '#453e4f',
    R: '#a62b2b',
    E: '#f29d38',
  }
);

// Plague Rider — mounted knight on undead steed
export const SPRITE_PLAGUE_RIDER: PixelGrid16 = parseSprite16(
  [
    '................',
    '.....oooooo.....',
    '....oGGGGGGo....',
    '...oGGgggggGo...',
    '...oGgooooGgo...',
    '...oGoSSSSGgo...',
    '...oGoEoEoGo....',
    '....oSSSSSso....',
    '...ooPPPPPPoo...',
    '..oPPbPPPPbPPo..',
    '..oPbPPggPPbPo..',
    '..oPPoPPPPoPPo..',
    '...ooPPPPPPoo...',
    '....oBBooBBo....',
    '...oDDoo..oDDo..',
    '...ooo....oooo..',
  ],
  {
    o: '#141013',
    G: '#38224a',
    g: '#6b3e82',
    S: '#d9b28c',
    E: '#63a6c9',
    P: '#453e4f',
    b: '#5e1d1d',
    B: '#2d282e',
    D: '#1e1612',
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

export const ITEM_SPRITES: Record<string, PixelGrid16> = {
  gold_coin: SPRITE_ITEM_GOLD,
  soul_shard: SPRITE_ITEM_SOUL_SHARD,
  wood: SPRITE_ITEM_WOOD,
  stone: SPRITE_ITEM_STONE,
  iron_ore: SPRITE_ITEM_IRON_ORE,
  iron_ingot: SPRITE_ITEM_INGOT,
  runestone: SPRITE_ITEM_RUNESTONE,
  runesteel_ingot: SPRITE_ITEM_RUNESTEEL_INGOT,
  shadow_herb: SPRITE_ITEM_HERB,
  fine_flour: SPRITE_ITEM_FLOUR,
  arcane_powder: SPRITE_ITEM_POWDER,
  bone_shard: SPRITE_ITEM_BONE,
  berries: SPRITE_ITEM_BERRIES,
  raw_fish: SPRITE_ITEM_FISH,
  bread: SPRITE_ITEM_BREAD,
  healing_salve: SPRITE_ITEM_SALVE,
  mana_vial: SPRITE_ITEM_MANA,
  arrow_bundle: SPRITE_ITEM_AMMO,
  bolt_bundle: SPRITE_ITEM_AMMO,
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
  wood_wall: SPRITE_ITEM_STRUCTURE,
  stone_wall: SPRITE_ITEM_STONE,
  gate_closed: SPRITE_ITEM_STRUCTURE,
  wood_floor: SPRITE_ITEM_BRIDGE,
  torch_post: SPRITE_ITEM_TORCH,
  watchtower: SPRITE_ITEM_STONE,
  bedroll: SPRITE_ITEM_STRUCTURE,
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
  satchel: SPRITE_BACKPACK_LEATHER,
  leather_pack: SPRITE_BACKPACK_LEATHER,
  traveler_rucksack: SPRITE_BACKPACK_RUCKSACK,
  ironbound_pack: SPRITE_BACKPACK_IRONBOUND,
};

// Sprite offscreen canvas cache
const spriteCache = new Map<string, HTMLCanvasElement>();

export function getSpriteCanvas(grid: PixelGrid16): HTMLCanvasElement {
  const key = grid.join('|');
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let i = 0; i < 256; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1);
    }
  }
  spriteCache.set(key, canvas);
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
  if (armor.legs && armor.legs.length === 256) {
    ctx.drawImage(
      getSpriteCanvas(armor.legs),
      dx + w * 0.12,
      dy + h * 0.62,
      w * 0.76,
      h * 0.42
    );
  }
  if (armor.chest && armor.chest.length === 256) {
    ctx.drawImage(
      getSpriteCanvas(armor.chest),
      dx + w * 0.04,
      dy + h * 0.36,
      w * 0.92,
      h * 0.46
    );
  }
  if (armor.helm && armor.helm.length === 256) {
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
  merchant: SPRITE_MERCHANT,
  guildmaster: SPRITE_GUILDMASTER,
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
  crown_ember: SPRITE_CROWN_EMBER,
  sunblade: SPRITE_SUNBLADE,
  fireball: SPRITE_FIREBALL,
  shadowbolt: SPRITE_SHADOWBOLT,
  ashwood_steed: SPRITE_HORSE,
  warhorse: SPRITE_WARHORSE,
  shadow_worg: SPRITE_WORG,
  ...ITEM_SPRITES,
};

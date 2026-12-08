import { PixelGrid16, Projectile } from '../types/game';
import { parseSprite16 } from './pixelArt';

export type ArrowDirection =
  | 'east'
  | 'south_east'
  | 'south'
  | 'south_west'
  | 'west'
  | 'north_west'
  | 'north'
  | 'north_east';

export const ARROW_DIRECTIONS: readonly ArrowDirection[] = [
  'east',
  'south_east',
  'south',
  'south_west',
  'west',
  'north_west',
  'north',
  'north_east',
] as const;

export type ArrowSpriteVariant =
  | 'arrow'
  | 'crit_arrow'
  | 'bolt'
  | 'crit_bolt'
  | 'bone_arrow'
  | 'fire_arrow';

export interface ArrowSpriteModel {
  variant: ArrowSpriteVariant;
  directions: Record<ArrowDirection, PixelGrid16>;
  octants: readonly [
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
    PixelGrid16,
  ];
}

const ARROW_EAST_ROWS: string[] = [
  '................',
  '................',
  '................',
  '................',
  '.oo.......oo....',
  'oFRo.....oWmo...',
  'oFRRooooooWMmo..',
  '.oSbbbbbbbMMWmo.',
  'oFRRooooooSMMo..',
  'oFRo.....oSMo...',
  '.oo.......oo....',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const ARROW_SOUTH_EAST_ROWS: string[] = [
  '.ooo............',
  'oFRo............',
  'oFRRo...........',
  '.oSboo..........',
  '..oSbo..........',
  '...oSbo.........',
  '....obbo........',
  '.....obbo..o....',
  '......obboWWo...',
  '.......ooWMMmo..',
  '........oWMMmo..',
  '........oSMMMmo.',
  '.......ooSSmmo..',
  '.........ooooo..',
  '................',
  '................',
];

const BOLT_EAST_ROWS: string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '..oo.....ooo....',
  '.oFRoooooWMmo...',
  '.oSbbbbbbMMWmo..',
  '.oFRoooooSMMo...',
  '..oo.....ooo....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const BOLT_SOUTH_EAST_ROWS: string[] = [
  '................',
  '..oo............',
  '.oFRo...........',
  '.oSboo..........',
  '..oSbo..........',
  '...obbo.........',
  '....obbo........',
  '.....obboooo....',
  '......oobWWmo...',
  '.......oWMMmo...',
  '.......oSMMMmo..',
  '.......oSSmmo...',
  '........ooooo...',
  '................',
  '................',
  '................',
];

const ARROW_PALETTES: Record<ArrowSpriteVariant, Record<string, string>> = {
  arrow: {
    o: '#141013',
    F: '#f2f0eb',
    R: '#b83232',
    S: '#57361f',
    b: '#a6693d',
    M: '#7e7a91',
    m: '#e8e6e1',
    W: '#ffffff',
  },
  crit_arrow: {
    o: '#141013',
    F: '#fff8d6',
    R: '#f29d38',
    S: '#8a592d',
    b: '#cfa16b',
    M: '#f29d38',
    m: '#f7d66d',
    W: '#ffffff',
  },
  bolt: {
    o: '#141013',
    F: '#8cd0f2',
    R: '#31628c',
    S: '#2b2633',
    b: '#544c61',
    M: '#767185',
    m: '#dce3ed',
    W: '#ffffff',
  },
  crit_bolt: {
    o: '#141013',
    F: '#fff8d6',
    R: '#f29d38',
    S: '#4a4559',
    b: '#8c879e',
    M: '#f29d38',
    m: '#f7d66d',
    W: '#ffffff',
  },
  bone_arrow: {
    o: '#141013',
    F: '#9e97ad',
    R: '#6e2222',
    S: '#785738',
    b: '#d6b485',
    M: '#a62b2b',
    m: '#e8e6e1',
    W: '#fff0ed',
  },
  fire_arrow: {
    o: '#141013',
    F: '#ff7059',
    R: '#f29d38',
    S: '#472614',
    b: '#7a4526',
    M: '#e05545',
    m: '#f7d66d',
    W: '#fff9d6',
  },
};

function rotateGrid16CW(grid: PixelGrid16): PixelGrid16 {
  const out = new Array<string>(256).fill('');
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const nx = 15 - y;
      const ny = x;
      out[ny * 16 + nx] = grid[y * 16 + x] || '';
    }
  }
  return out;
}

function buildArrowSpriteModel(
  variant: ArrowSpriteVariant,
  eastRows: string[],
  southEastRows: string[],
  palette: Record<string, string>
): ArrowSpriteModel {
  const east = parseSprite16(eastRows, palette);
  const southEast = parseSprite16(southEastRows, palette);
  const south = rotateGrid16CW(east);
  const southWest = rotateGrid16CW(southEast);
  const west = rotateGrid16CW(south);
  const northWest = rotateGrid16CW(southWest);
  const north = rotateGrid16CW(west);
  const northEast = rotateGrid16CW(northWest);

  return {
    variant,
    directions: {
      east,
      south_east: southEast,
      south,
      south_west: southWest,
      west,
      north_west: northWest,
      north,
      north_east: northEast,
    },
    octants: [
      east,
      southEast,
      south,
      southWest,
      west,
      northWest,
      north,
      northEast,
    ],
  };
}

export const ARROW_SPRITE_MODELS: Record<ArrowSpriteVariant, ArrowSpriteModel> = {
  arrow: buildArrowSpriteModel('arrow', ARROW_EAST_ROWS, ARROW_SOUTH_EAST_ROWS, ARROW_PALETTES.arrow),
  crit_arrow: buildArrowSpriteModel('crit_arrow', ARROW_EAST_ROWS, ARROW_SOUTH_EAST_ROWS, ARROW_PALETTES.crit_arrow),
  bolt: buildArrowSpriteModel('bolt', BOLT_EAST_ROWS, BOLT_SOUTH_EAST_ROWS, ARROW_PALETTES.bolt),
  crit_bolt: buildArrowSpriteModel('crit_bolt', BOLT_EAST_ROWS, BOLT_SOUTH_EAST_ROWS, ARROW_PALETTES.crit_bolt),
  bone_arrow: buildArrowSpriteModel('bone_arrow', ARROW_EAST_ROWS, ARROW_SOUTH_EAST_ROWS, ARROW_PALETTES.bone_arrow),
  fire_arrow: buildArrowSpriteModel('fire_arrow', ARROW_EAST_ROWS, ARROW_SOUTH_EAST_ROWS, ARROW_PALETTES.fire_arrow),
};

export function getArrowOctant(vx: number, vy: number): number {
  if (vx === 0 && vy === 0) return 0;
  const angle = Math.atan2(vy, vx);
  return ((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8;
}

export function getArrowDirection(vx: number, vy: number): ArrowDirection {
  return ARROW_DIRECTIONS[getArrowOctant(vx, vy)];
}

export function getArrowSpriteForVelocity(
  variant: ArrowSpriteVariant,
  vx: number,
  vy: number
): PixelGrid16 {
  const octant = getArrowOctant(vx, vy);
  return ARROW_SPRITE_MODELS[variant].octants[octant];
}

export function resolveProjectileArrowVariant(
  proj: Pick<Projectile, 'id' | 'kind' | 'color' | 'element'>
): ArrowSpriteVariant | null {
  if (proj.kind) {
    return proj.kind === 'spell' ? null : proj.kind;
  }
  if (proj.id.startsWith('arr_')) {
    return proj.color === '#f7d66d' ? 'crit_arrow' : 'arrow';
  }
  if (proj.id.startsWith('blt_')) {
    return proj.color === '#f7d66d' ? 'crit_bolt' : 'bolt';
  }
  if (proj.id.startsWith('escproj_')) {
    return 'bolt';
  }
  if (proj.id.startsWith('wt_')) {
    return 'fire_arrow';
  }
  if (proj.id.startsWith('gproj_') || proj.id.startsWith('hproj_')) {
    return 'arrow';
  }
  if (proj.id.startsWith('cp_') && !proj.element && proj.color !== '#b678db') {
    return 'arrow';
  }
  if (proj.id.startsWith('ep_') && !proj.element && proj.color !== '#b678db') {
    return 'bone_arrow';
  }
  return null;
}

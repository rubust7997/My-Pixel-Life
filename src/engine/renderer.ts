import {
  ActiveDuelState,
  ArmorDef,
  BannerCrest,
  CharacterGender,
  Colonist,
  CropPlot,
  Enemy,
  FamilyChild,
  FloatingText,
  MessengerBirdFlight,
  PaperDollView,
  Particle,
  PlayerFactionProfile,
  PlayerTimedAction,
  Projectile,
  RaceId,
  RegionId,
  RemotePlayer,
  ResourceNode,
  SkillEffect,
  StrongholdMarker,
  TileType,
  TradeCaravan,
  TreeSizeVariant,
  WeaponKind,
  WeatherType,
  WorldAnimal,
  WorldBoat,
  WorldDrop,
  WorldMount,
  WorldNPC,
} from '../types/game';
import { getCaravanCargoTotal } from './economy';
import { getChildPaperDollScale, getChildStageLabel } from './npcRelations';
import {
  drawAnimalPaperDoll,
  drawBabyCradleSprite,
  drawEnemyPaperDoll,
  drawPaperDoll,
  PaperDollHeldTool,
} from './paperDoll';
import {
  buildPortraitAlignedHeroPaperDollSpec,
  buildPortraitAlignedNpcPaperDollSpec,
} from './animePortraitSpecs';
import { getArrowSpriteForVelocity, resolveProjectileArrowVariant } from './arrowSprites';
import { getSpriteCanvas, isValidSpriteGrid, ITEM_SPRITES, NAMED_SPRITES } from './pixelArt';
import {
  castVisionRay,
  getEnemyVisionParams,
  getNpcVisionParams,
  isPointInVisionCone,
} from './vision';
import { TILE_SIZE } from './worldGen';
import {
  CliffDir,
  drawAutotiledWaterShoreline,
  drawBiomeEdgeBlending,
  drawCliffDynamicAccent,
  drawDriftingCloudShadows,
  drawHillElevationOverlay,
  drawHillStairIndicators,
  drawWaterTileAnimatedOverlay,
  ElevationLevel,
  NearestCliffStair,
} from './terrainLandscape';

export const WORLD_RENDER_ZOOM = 1.45;

export interface RenderState {
  time: number;
  npcInterpolationTime?: number;
  timeOfDay: number;
  weather: WeatherType;
  regionId?: RegionId;
  zoneKey?: string;
  terrainRevision?: number;
  getTile: (tx: number, ty: number) => TileType;
  getElevation?: (tx: number, ty: number) => ElevationLevel;
  isHillRamp?: (tx: number, ty: number) => boolean;
  hasCliffStair?: (tx: number, ty: number, dir: CliffDir) => boolean;
  showHillStairIndicators?: boolean;
  cliffStairHint?: { stair: NearestCliffStair; alpha: number } | null;
  tileHp?: Map<string, { hp: number; maxHp: number }>;
  crops: Map<string, CropPlot>;
  nodes?: ResourceNode[];
  nodeMap?: Map<string, ResourceNode>;
  drops: WorldDrop[];
  npcs: WorldNPC[];
  colonists: Colonist[];
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  skillEffects?: SkillEffect[];
  floatingTexts: FloatingText[];
  remotePlayers: Map<string, RemotePlayer>;
  strongholds?: StrongholdMarker[];
  playerFaction?: PlayerFactionProfile | null;
  signLabels?: Map<string, { title: string; profession: string }>;
  player: {
    id?: string;
    name?: string;
    x: number;
    y: number;
    facing: number;
    facingView?: PaperDollView;
    aimAngle: number;
    hp: number;
    maxHp: number;
    stealthing: boolean;
    stealthVisionMult?: number;
    blocking: boolean;
    parryWindow: number;
    swingTimer: number;
    swingDuration: number;
    hitFlash: number;
    dodgeIframes?: number;
    sprite: string[];
    paperDollViews?: {
      left?: string[];
      center?: string[];
      right?: string[];
    };
    race?: RaceId;
    gender?: CharacterGender;
    armorSprites?: {
      helm?: string[];
      chest?: string[];
      legs?: string[];
      boots?: string[];
      belt?: string[];
    };
    armorDefs?: {
      helm?: ArmorDef;
      chest?: ArmorDef;
      legs?: ArmorDef;
      boots?: ArmorDef;
      belt?: ArmorDef;
    };
    weaponSprite: string[];
    weaponKind?: WeaponKind;
    offhandWeaponSprite?: string[];
    offhandWeaponKind?: WeaponKind;
    shieldSprite: string[];
    activeMount: string;
    walkPhase: number;
    isMoving?: boolean;
    timedAction?: PlayerTimedAction | null;
    activeClassBuffIds?: string[];
  };
  camera: { x: number; y: number; shake: number };
  hoverTile: {
    tx: number;
    ty: number;
    valid: boolean;
    showBuildGhost: boolean;
    ghostTile?: TileType;
    demolishMode?: boolean;
    demolishOwned?: boolean;
    demolishLabel?: string;
  };
  nearestNpcId: string | null;
  children?: FamilyChild[];
  nearestChildId?: string | null;
  activeDuel?: ActiveDuelState | null;
  spouseNpcId?: string | null;
  mounts: WorldMount[];
  nearestMountId: string | null;
  boats?: WorldBoat[];
  activeBoatId?: string | null;
  nearestBoatId?: string | null;
  animals?: WorldAnimal[];
  nearestAnimalId?: string | null;
  caravans?: TradeCaravan[];
  messengerBirds?: MessengerBirdFlight[];
  nearestStation: { label: string; x: number; y: number } | null;
  zoneKind?: 'overworld' | 'interior' | 'dungeon';
  zoneBounds?: { width: number; height: number } | null;
  mountSprites?: Partial<Record<string, string[]>>;
}

// Reusable offscreen lightmap canvas
let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;
let lastLightmapUpdate = Number.NEGATIVE_INFINITY;
const lightStampCache = new Map<number, HTMLCanvasElement>();
const tintGlowStampCache = new Map<string, HTMLCanvasElement>();

function getTintGlowStamp(radius: number, tone: 'ember' | 'arcane'): HTMLCanvasElement {
  const key = `${tone}_${radius}`;
  let stamp = tintGlowStampCache.get(key);
  if (stamp) return stamp;

  stamp = document.createElement('canvas');
  stamp.width = radius * 2 + 2;
  stamp.height = radius * 2 + 2;
  const sctx = stamp.getContext('2d');
  if (sctx) {
    const c = radius + 1;
    const grad = sctx.createRadialGradient(c, c, 2, c, c, radius);
    if (tone === 'arcane') {
      grad.addColorStop(0, 'rgba(116, 212, 255, 0.24)');
      grad.addColorStop(0.45, 'rgba(104, 168, 245, 0.09)');
      grad.addColorStop(1, 'rgba(72, 130, 220, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 174, 72, 0.26)');
      grad.addColorStop(0.42, 'rgba(228, 108, 36, 0.11)');
      grad.addColorStop(1, 'rgba(160, 48, 12, 0)');
    }
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, stamp.width, stamp.height);
  }
  tintGlowStampCache.set(key, stamp);
  return stamp;
}

function getLightStamp(radius: number): HTMLCanvasElement {
  let stamp = lightStampCache.get(radius);
  if (stamp) return stamp;

  stamp = document.createElement('canvas');
  stamp.width = radius * 2 + 2;
  stamp.height = radius * 2 + 2;
  const stampCtx = stamp.getContext('2d');
  if (stampCtx) {
    const center = radius + 1;
    const gradient = stampCtx.createRadialGradient(center, center, radius * 0.15, center, center, radius);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(0.6, 'rgba(0,0,0,0.65)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    stampCtx.fillStyle = gradient;
    stampCtx.fillRect(0, 0, stamp.width, stamp.height);
  }
  lightStampCache.set(radius, stamp);
  return stamp;
}

function ensureLightCanvas(w: number, h: number) {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCtx = lightCanvas.getContext('2d');
  }
  const lw = Math.max(1, Math.floor(w / 2));
  const lh = Math.max(1, Math.floor(h / 2));
  if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
    lightCanvas.width = lw;
    lightCanvas.height = lh;
    lastLightmapUpdate = Number.NEGATIVE_INFINITY;
  }
  return { lightCanvas, lightCtx };
}

const RAIN_TILE_SIZE = 256;
let rainTileCanvas: HTMLCanvasElement | null = null;
let rainPatternCache: CanvasPattern | null = null;
let rainPatternCtx: CanvasRenderingContext2D | null = null;
const rainPatternMatrix = typeof DOMMatrix !== 'undefined' ? new DOMMatrix() : null;

function getRainTileCanvas(): HTMLCanvasElement {
  if (rainTileCanvas) return rainTileCanvas;
  const c = document.createElement('canvas');
  c.width = RAIN_TILE_SIZE;
  c.height = RAIN_TILE_SIZE;
  const rctx = c.getContext('2d');
  if (rctx) {
    rctx.imageSmoothingEnabled = false;
    const rng = makeSeededRng(90421);
    for (let i = 0; i < 42; i++) {
      const startX = Math.floor(rng() * RAIN_TILE_SIZE);
      const startY = Math.floor(rng() * RAIN_TILE_SIZE);
      const len = i < 18 ? 14 : 10;
      rctx.fillStyle = i < 18 ? 'rgba(168, 206, 236, 0.34)' : 'rgba(130, 172, 204, 0.21)';
      for (let step = 0; step < len; step++) {
        const px = ((startX - Math.floor(step * 0.45)) % RAIN_TILE_SIZE + RAIN_TILE_SIZE) % RAIN_TILE_SIZE;
        const py = (startY + step) % RAIN_TILE_SIZE;
        rctx.fillRect(px, py, 1, 1);
      }
    }
  }
  rainTileCanvas = c;
  return c;
}

function tileHash(tx: number, ty: number, salt = 0): number {
  let n = Math.imul(tx + 374761393, 668265263) ^ Math.imul(ty + 1274126177, 2246822519) ^ Math.imul(salt + 1, 3266489917);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function makeSeededRng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createPixelCanvas(w: number, h: number, draw: (px: (x: number, y: number, color: string) => void, ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cctx = c.getContext('2d');
  if (cctx) {
    cctx.imageSmoothingEnabled = false;
    const px = (x: number, y: number, color: string) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      cctx.fillStyle = color;
      cctx.fillRect(x, y, 1, 1);
    };
    draw(px, cctx);
  }
  return c;
}

const tileArtCache = new Map<string, HTMLCanvasElement>();
const nodeArtCache = new Map<string, HTMLCanvasElement>();

type HeroPaperDollInputs = Parameters<typeof buildPortraitAlignedHeroPaperDollSpec>[0];
type NpcPaperDollInputs = Parameters<typeof buildPortraitAlignedNpcPaperDollSpec>[0];
let localHeroPaperDollCache: {
  id: HeroPaperDollInputs['id'];
  name: HeroPaperDollInputs['name'];
  heroGrid: HeroPaperDollInputs['heroGrid'];
  race: HeroPaperDollInputs['race'];
  gender: HeroPaperDollInputs['gender'];
  armorSprites: NonNullable<HeroPaperDollInputs['armorSprites']>;
  armorDefs: NonNullable<HeroPaperDollInputs['armorDefs']>;
  spec: ReturnType<typeof buildPortraitAlignedHeroPaperDollSpec>;
} | null = null;
const npcPaperDollCache = new WeakMap<
  object,
  NpcPaperDollInputs & { spec: ReturnType<typeof buildPortraitAlignedNpcPaperDollSpec> }
>();

function getLocalHeroPaperDollSpec(inputs: HeroPaperDollInputs) {
  const cached = localHeroPaperDollCache;
  const sprites = inputs.armorSprites ?? {};
  const defs = inputs.armorDefs ?? {};
  if (
    cached &&
    cached.id === inputs.id &&
    cached.name === inputs.name &&
    cached.heroGrid === inputs.heroGrid &&
    cached.race === inputs.race &&
    cached.gender === inputs.gender &&
    cached.armorSprites.helm === sprites.helm &&
    cached.armorSprites.chest === sprites.chest &&
    cached.armorSprites.legs === sprites.legs &&
    cached.armorSprites.boots === sprites.boots &&
    cached.armorSprites.belt === sprites.belt &&
    cached.armorDefs.helm === defs.helm &&
    cached.armorDefs.chest === defs.chest &&
    cached.armorDefs.legs === defs.legs &&
    cached.armorDefs.boots === defs.boots &&
    cached.armorDefs.belt === defs.belt
  ) {
    return cached.spec;
  }

  const spec = buildPortraitAlignedHeroPaperDollSpec(inputs);
  localHeroPaperDollCache = {
    id: inputs.id,
    name: inputs.name,
    heroGrid: inputs.heroGrid,
    race: inputs.race,
    gender: inputs.gender,
    armorSprites: { ...sprites },
    armorDefs: { ...defs },
    spec,
  };
  return spec;
}

function getNpcPaperDollSpec(owner: object, inputs: NpcPaperDollInputs) {
  const cached = npcPaperDollCache.get(owner);
  if (
    cached &&
    cached.id === inputs.id &&
    cached.name === inputs.name &&
    cached.spriteKey === inputs.spriteKey &&
    cached.occupation === inputs.occupation &&
    cached.race === inputs.race &&
    cached.gender === inputs.gender &&
    cached.guardKind === inputs.guardKind &&
    cached.isElder === inputs.isElder
  ) {
    return cached.spec;
  }

  const spec = buildPortraitAlignedNpcPaperDollSpec(inputs);
  npcPaperDollCache.set(owner, { ...inputs, spec });
  return spec;
}

function getCachedTileVariant(
  key: string,
  draw: (px: (x: number, y: number, color: string) => void, ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  let c = tileArtCache.get(key);
  if (!c) {
    c = createPixelCanvas(TILE_SIZE, TILE_SIZE, draw);
    tileArtCache.set(key, c);
  }
  return c;
}

function getCachedNodeArt(
  key: string,
  w: number,
  h: number,
  draw: (px: (x: number, y: number, color: string) => void, ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  let c = nodeArtCache.get(key);
  if (!c) {
    c = createPixelCanvas(w, h, draw);
    nodeArtCache.set(key, c);
  }
  return c;
}

function drawGroundBase(px: (x: number, y: number, color: string) => void, ctx: CanvasRenderingContext2D, kind: 'grass' | 'dirt' | 'stone' | 'wood_floor' | 'stone_floor' | 'ruin', variant: number) {
  const rng = makeSeededRng(kind.length * 9187 + variant * 131071 + 42);
  if (kind === 'grass') {
    const tones = ['#1b291e', '#213324', '#273c2a', '#2f4731'];
    ctx.fillStyle = '#213324';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const r = rng();
        if (r < 0.24) px(x, y, tones[0]);
        else if (r > 0.80) px(x, y, tones[2]);
        else if (r > 0.95) px(x, y, tones[3]);
      }
    }
    // Lush grass blades, clover rosettes & dew specks
    const tufts = 6 + Math.floor(rng() * 5);
    for (let t = 0; t < tufts; t++) {
      const gx = 2 + Math.floor(rng() * 27);
      const gy = 3 + Math.floor(rng() * 26);
      px(gx, gy, '#355738');
      px(gx, gy - 1, '#4c784a');
      px(gx + 1, gy, '#2b452e');
      if (rng() > 0.42) {
        px(gx + 2, gy - 1, '#4c784a');
        px(gx + 2, gy, '#355738');
      }
      if (rng() > 0.72) {
        px(gx + 1, gy - 2, '#6ba15d');
      }
    }
    // Clover / wildflower accent
    if (variant % 3 === 0) {
      const fx = 5 + Math.floor(rng() * 21);
      const fy = 5 + Math.floor(rng() * 21);
      px(fx, fy, rng() > 0.5 ? '#f7d66d' : '#f2ede0');
      px(fx + 1, fy, rng() > 0.5 ? '#e89638' : '#a7d9f2');
      px(fx, fy + 1, '#395e3a');
      px(fx - 1, fy + 1, '#2b472d');
    } else if (variant % 4 === 1) {
      // Three-leaf clover cluster
      const cx = 6 + Math.floor(rng() * 19);
      const cy = 6 + Math.floor(rng() * 19);
      px(cx, cy, '#4f854d');
      px(cx - 1, cy + 1, '#3f6e3e');
      px(cx + 1, cy + 1, '#5fa15b');
    }
  } else if (kind === 'dirt') {
    ctx.fillStyle = '#523c29';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const r = rng();
        if (r < 0.2) px(x, y, '#453120');
        else if (r > 0.8) px(x, y, '#634932');
        else if (r > 0.96) px(x, y, '#7d5e42');
      }
    }
    // Packed cart wheel ruts + compacted center crown
    for (let x = 0; x < 32; x++) {
      if (rng() > 0.28) px(x, 9 + (x % 2), '#3e2b1c');
      if (rng() > 0.5) px(x, 10 + (x % 2), '#483322');
      if (rng() > 0.28) px(x, 21 - (x % 2), '#3e2b1c');
      if (rng() > 0.5) px(x, 22 - (x % 2), '#483322');
      if (rng() > 0.7) px(x, 15 + (x % 2), '#6e523a');
    }
    // Road pebbles & edge grass tufts
    for (let p = 0; p < 7; p++) {
      const rx = 2 + Math.floor(rng() * 27);
      const ry = 2 + Math.floor(rng() * 27);
      px(rx, ry, '#8a6b4d');
      px(rx + 1, ry, '#694e36');
      px(rx, ry + 1, '#362518');
    }
    if (variant % 2 === 0) {
      px(4, 2, '#3a5436');
      px(5, 1, '#4c6e46');
      px(24, 29, '#3a5436');
    }
  } else if (kind === 'stone') {
    ctx.fillStyle = '#252730';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const r = rng();
        if (r < 0.18) px(x, y, '#1c1e26');
        else if (r > 0.84) px(x, y, '#343845');
      }
    }
    // Fractured slate pavers & flecks
    for (let s = 0; s < 5; s++) {
      const sx = 2 + Math.floor(rng() * 23);
      const sy = 2 + Math.floor(rng() * 23);
      const sw = 4 + Math.floor(rng() * 4);
      const sh = 3 + Math.floor(rng() * 3);
      for (let yy = 0; yy < sh; yy++) {
        for (let xx = 0; xx < sw; xx++) {
          px(sx + xx, sy + yy, yy === 0 || xx === 0 ? '#464b5c' : yy === sh - 1 ? '#191b22' : '#313542');
        }
      }
    }
  } else if (kind === 'wood_floor') {
    ctx.fillStyle = '#54341e';
    ctx.fillRect(0, 0, 32, 32);
    const plankColors = ['#5b3922', '#52321d', '#633f26', '#4d2f1b'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 8;
      const baseC = plankColors[(row + variant) % plankColors.length];
      ctx.fillStyle = baseC;
      ctx.fillRect(0, y0, 32, 7);
      for (let x = 0; x < 32; x++) {
        px(x, y0, '#6e472b');
        px(x, y0 + 7, '#341e10');
        if (rng() > 0.72) px(x, y0 + 2 + Math.floor(rng() * 4), '#482b17');
        if (rng() > 0.85) px(x, y0 + 1 + Math.floor(rng() * 4), '#6b452a');
      }
      const jointX = ((row * 11 + variant * 7) % 24) + 4;
      for (let y = y0; y < y0 + 8; y++) px(jointX, y, '#341e10');
      px((jointX + 2) % 32, y0 + 2, '#24140c');
      px((jointX + 2) % 32, y0 + 5, '#24140c');
      px((jointX + 30) % 32, y0 + 2, '#24140c');
      px((jointX + 30) % 32, y0 + 5, '#24140c');
    }
  } else if (kind === 'stone_floor') {
    ctx.fillStyle = '#383b47';
    ctx.fillRect(0, 0, 32, 32);
    const tiles = [
      [0, 0, 16, 16],
      [16, 0, 16, 16],
      [0, 16, 8, 16],
      [8, 16, 16, 16],
      [24, 16, 8, 16],
    ];
    for (const [bx, by, bw, bh] of tiles) {
      for (let y = by; y < by + bh; y++) {
        for (let x = bx; x < bx + bw; x++) {
          const edgeDark = x === bx + bw - 1 || y === by + bh - 1;
          const edgeLight = x === bx || y === by;
          if (edgeDark) px(x, y, '#24262e');
          else if (edgeLight) px(x, y, '#4e5263');
          else if (rng() > 0.88) px(x, y, '#444857');
          else if (rng() < 0.1) px(x, y, '#30333d');
        }
      }
    }
  } else if (kind === 'ruin') {
    ctx.fillStyle = '#201b26';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (x === 0 || y === 0) px(x, y, '#2f2738');
        else if (x === 31 || y === 31 || x === 15 || y === 15) px(x, y, '#141018');
        else if (rng() > 0.86) px(x, y, '#2b2333');
      }
    }
    if (variant % 2 === 0) {
      px(14, 7, '#2f523a');
      px(15, 8, '#3f6e4b');
      px(16, 8, '#2f523a');
      px(15, 9, '#284531');
    }
    if (variant % 3 === 1) {
      // Glowing eldritch rune sigil etched in flagstones
      px(7, 7, '#644282');
      px(8, 7, '#8e62b5');
      px(7, 8, '#8e62b5');
      px(9, 8, '#644282');
      px(8, 9, '#8e62b5');
      px(8, 8, '#b587de');
    }
  }
}

function getStaticTileCanvas(tile: TileType, tx: number, ty: number): HTMLCanvasElement | null {
  const v = Math.floor(tileHash(tx, ty, 3) * 8);
  const v4 = v % 4;
  const v6 = v % 6;

  switch (tile) {
    case 'grass':
      return getCachedTileVariant(`grass_${v}`, (px, ctx) => drawGroundBase(px, ctx, 'grass', v));

    case 'forest_floor':
      return getCachedTileVariant(`forest_${v}`, (px, ctx) => {
        const rng = makeSeededRng(7001 + v * 997);
        ctx.fillStyle = '#15211a';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.25) px(x, y, '#101914');
            else if (r > 0.83) px(x, y, '#1e3024');
          }
        }
        // Fallen pine needles, fern fronds, bark bits, & mossy woodland stones
        for (let i = 0; i < 9; i++) {
          const nx = 2 + Math.floor(rng() * 26);
          const ny = 2 + Math.floor(rng() * 26);
          px(nx, ny, '#284231');
          px(nx + 1, ny + (rng() > 0.5 ? 1 : 0), '#385c42');
          if (rng() > 0.62) {
            px(nx + 3, ny + 1, '#5e4229');
            px(nx + 4, ny + 1, '#47301e');
          }
        }
        if (v % 2 === 0) {
          // Woodland fern frond
          px(21, 9, '#396943');
          px(22, 8, '#4e8755');
          px(23, 7, '#4e8755');
          px(21, 8, '#2b4f33');
        }
        if (v % 3 === 1) {
          // Tiny woodland toadstool
          px(10, 23, '#e6dcc5');
          px(10, 22, '#a8422d');
          px(11, 22, '#cf543a');
        }
      });

    case 'stone_ground':
      return getCachedTileVariant(`stone_ground_${v}`, (px, ctx) => drawGroundBase(px, ctx, 'stone', v));

    case 'marsh':
      return getCachedTileVariant(`marsh_${v}`, (px, ctx) => {
        const rng = makeSeededRng(4201 + v * 613);
        ctx.fillStyle = '#182623';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.2) px(x, y, '#121d1b');
            else if (r > 0.85) px(x, y, '#213631');
          }
        }
        // Shallow bog puddle + lilypad + duckweed specks
        const px0 = 5 + Math.floor(rng() * 14);
        const py0 = 6 + Math.floor(rng() * 14);
        for (let y = 0; y < 6; y++) {
          for (let x = 0; x < 10; x++) {
            if ((x === 0 || x === 9) && (y === 0 || y === 5)) continue;
            px(px0 + x, py0 + y, y === 1 && x > 1 && x < 7 ? '#2f565e' : '#1b353b');
          }
        }
        px(px0 + 3, py0 + 2, '#4a7d5c');
        px(px0 + 4, py0 + 2, '#5a946b');
        if (v % 3 === 0) px(px0 + 4, py0 + 1, '#e8cbd7');
        px(px0 + 6, py0 + 3, '#528761');
        // Sedge reeds & cattail tip
        px(4, 24, '#395c44');
        px(4, 23, '#4c7856');
        px(4, 22, '#694527');
        px(6, 25, '#395c44');
      });

    case 'ruin_floor':
      return getCachedTileVariant(`ruin_${v}`, (px, ctx) => drawGroundBase(px, ctx, 'ruin', v));

    case 'wildflower_turf':
      return getCachedTileVariant(`wildflower_${v}`, (px, ctx) => {
        drawGroundBase(px, ctx, 'grass', v);
        const rng = makeSeededRng(7311 + v * 523);
        const petals = ['#f5d967', '#eb88a2', '#b4d8f2', '#f7f2dc'];
        for (let i = 0; i < 6; i++) {
          const fx = 3 + Math.floor(rng() * 25);
          const fy = 3 + Math.floor(rng() * 25);
          const col = petals[i % petals.length];
          px(fx, fy, col);
          px(fx + 1, fy, col);
          px(fx, fy - 1, '#fff8de');
          px(fx, fy + 1, '#436e42');
        }
      });

    case 'snow_ground':
      return getCachedTileVariant(`snow_ground_${v}`, (px, ctx) => {
        const rng = makeSeededRng(8101 + v * 389);
        ctx.fillStyle = '#d3e1eb';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.16) px(x, y, '#b8cde0');
            else if (r > 0.8) px(x, y, '#eef6fc');
          }
        }
        // Wind-carved snowdrift ripples & tiny winter twigs
        for (let d = 0; d < 4; d++) {
          const sx = 2 + Math.floor(rng() * 20);
          const sy = 4 + d * 7 + Math.floor(rng() * 3);
          for (let i = 0; i < 7; i++) {
            px(sx + i, sy, '#9cb6cc');
            px(sx + i, Math.max(0, sy - 1), '#ffffff');
          }
        }
        if (v % 3 === 0) {
          px(14, 18, '#544234');
          px(15, 17, '#6b5342');
        }
      });

    case 'snow_path':
      return getCachedTileVariant(`snow_path_${v}`, (px, ctx) => {
        const rng = makeSeededRng(8429 + v * 401);
        ctx.fillStyle = '#aebecb';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.24) px(x, y, '#8f9eab');
            else if (r > 0.78) px(x, y, '#dde9f2');
          }
        }
        // Slushy cart wheel tracks showing cobbled earth beneath
        for (let x = 0; x < 32; x++) {
          if (rng() > 0.32) px(x, 10 + (x % 2), '#6f737d');
          if (rng() > 0.32) px(x, 21 - (x % 2), '#6f737d');
        }
      });

    case 'frost_marsh':
      return getCachedTileVariant(`frost_marsh_${v}`, (px, ctx) => {
        const rng = makeSeededRng(8713 + v * 313);
        ctx.fillStyle = '#89a3b0';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.25) px(x, y, '#607b8a');
            else if (r > 0.85) px(x, y, '#cde0eb');
          }
        }
        // Crusted skim ice puddle + rimed reeds
        for (let y = 8; y < 15; y++) {
          for (let x = 7; x < 19; x++) {
            px(x, y, y === 9 ? '#bce3f7' : '#639ab8');
          }
        }
        px(6, 23, '#9db4bd');
        px(6, 22, '#dcecf5');
      });

    case 'ice_sheet':
      return getCachedTileVariant(`ice_sheet_${v}`, (px, ctx) => {
        const rng = makeSeededRng(9011 + v * 281);
        ctx.fillStyle = '#5ca6cc';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.22) px(x, y, '#478cb3');
            else if (r > 0.84) px(x, y, '#9fd9f5');
          }
        }
        // Glacial fracture lines & specular sheen
        for (let i = 0; i < 12; i++) {
          px(5 + i, 8 + Math.floor(i * 0.5), '#dcf3ff');
          px(18 - i, 24 - Math.floor(i * 0.4), '#3b7a9e');
        }
      });

    case 'alpine_slate':
      return getCachedTileVariant(`alpine_slate_${v}`, (px, ctx) => {
        const rng = makeSeededRng(9317 + v * 353);
        ctx.fillStyle = '#475061';
        ctx.fillRect(0, 0, 32, 32);
        for (let s = 0; s < 6; s++) {
          const sx = 1 + Math.floor(rng() * 23);
          const sy = 1 + Math.floor(rng() * 23);
          for (let yy = 0; yy < 5; yy++) {
            for (let xx = 0; xx < 6; xx++) {
              px(sx + xx, sy + yy, yy === 0 ? '#79859e' : yy === 4 ? '#2c3340' : '#576275');
            }
          }
        }
        if (v % 2 === 0) {
          for (let x = 4; x < 11; x++) px(x, 6, '#d9eaf5');
        }
      });

    case 'moss_stone':
      return getCachedTileVariant(`moss_stone_${v}`, (px, ctx) => {
        drawGroundBase(px, ctx, 'stone', v);
        const rng = makeSeededRng(9533 + v * 199);
        for (let i = 0; i < 16; i++) {
          const mx = 2 + Math.floor(rng() * 26);
          const my = 2 + Math.floor(rng() * 26);
          px(mx, my, '#3b6647');
          px(mx + 1, my, '#4e855a');
          px(mx, my + 1, '#2a4a33');
        }
      });

    case 'peat_bog':
      return getCachedTileVariant(`peat_bog_${v}`, (px, ctx) => {
        const rng = makeSeededRng(9719 + v * 257);
        ctx.fillStyle = '#2a3324';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.25) px(x, y, '#1e261a');
            else if (r > 0.84) px(x, y, '#3d4d34');
          }
        }
        for (let i = 0; i < 5; i++) {
          const rx = 4 + Math.floor(rng() * 22);
          const ry = 4 + Math.floor(rng() * 22);
          px(rx, ry, '#567847');
          px(rx, ry - 1, '#6f965c');
        }
      });

    case 'amber_turf':
      return getCachedTileVariant(`amber_turf_${v}`, (px, ctx) => {
        const rng = makeSeededRng(9883 + v * 337);
        ctx.fillStyle = '#5c4d25';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.2) px(x, y, '#4a3d1c');
            else if (r > 0.78) px(x, y, '#735f2e');
            else if (r > 0.94) px(x, y, '#8f7236');
          }
        }
        for (let t = 0; t < 6; t++) {
          const tx0 = 3 + Math.floor(rng() * 25);
          const ty0 = 3 + Math.floor(rng() * 25);
          px(tx0, ty0, '#a67f37');
          px(tx0, ty0 - 1, '#cfa148');
        }
      });

    case 'limestone_ground':
      return getCachedTileVariant(`limestone_${v}`, (px, ctx) => {
        const rng = makeSeededRng(10061 + v * 277);
        ctx.fillStyle = '#756f5d';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.18) px(x, y, '#5c5748');
            else if (r > 0.8) px(x, y, '#948d78');
          }
        }
        for (let i = 0; i < 4; i++) {
          const sx = 3 + Math.floor(rng() * 21);
          const sy = 3 + Math.floor(rng() * 21);
          for (let yy = 0; yy < 4; yy++) {
            for (let xx = 0; xx < 6; xx++) {
              px(sx + xx, sy + yy, yy === 0 ? '#aba48c' : '#6b6554');
            }
          }
        }
      });

    case 'ash_sand':
      return getCachedTileVariant(`ash_sand_${v}`, (px, ctx) => {
        const rng = makeSeededRng(10301 + v * 229);
        ctx.fillStyle = '#36302f';
        ctx.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r < 0.22) px(x, y, '#262120');
            else if (r > 0.84) px(x, y, '#4a4341');
          }
        }
        if (v % 4 === 0) {
          px(12, 16, '#8f3923');
          px(13, 16, '#d96236');
        }
      });

    case 'basalt_ground':
      return getCachedTileVariant(`basalt_${v}`, (px, ctx) => {
        const rng = makeSeededRng(10559 + v * 197);
        ctx.fillStyle = '#201d24';
        ctx.fillRect(0, 0, 32, 32);
        for (let s = 0; s < 5; s++) {
          const sx = 2 + Math.floor(rng() * 22);
          const sy = 2 + Math.floor(rng() * 22);
          for (let yy = 0; yy < 5; yy++) {
            for (let xx = 0; xx < 5; xx++) {
              px(sx + xx, sy + yy, yy === 0 || xx === 0 ? '#393440' : '#16141a');
            }
          }
        }
        if (v % 5 === 0) {
          px(16, 15, '#c44627');
          px(17, 15, '#ff884d');
        }
      });

    case 'trench':
      return getCachedTileVariant(`trench_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(3311 + v4 * 419);
        ctx.fillStyle = '#2e2017';
        ctx.fillRect(0, 0, 32, 32);
        // Sloped earthen banks & dark inner ditch
        for (let x = 0; x < 32; x++) {
          px(x, 0, '#422e21');
          px(x, 1, '#3b281c');
          px(x, 3, '#21160f');
          px(x, 28, '#21160f');
          px(x, 30, '#422e21');
          px(x, 31, '#38261b');
        }
        ctx.fillStyle = '#140e0a';
        ctx.fillRect(0, 4, 32, 24);
        for (let y = 5; y < 27; y++) {
          for (let x = 0; x < 32; x++) {
            const r = rng();
            if (r > 0.91) px(x, y, '#241912');
            else if (r < 0.06) px(x, y, '#0d0906');
          }
        }
        px(7 + v4 * 4, 14, '#54453a');
        px(8 + v4 * 4, 14, '#6b594b');
      });

    case 'dirt_path':
      return getCachedTileVariant(`dirt_path_${v}`, (px, ctx) => drawGroundBase(px, ctx, 'dirt', v));

    case 'cobble_path':
      return getCachedTileVariant(`cobble_${v}`, (px, ctx) => {
        const rng = makeSeededRng(8801 + v * 331);
        ctx.fillStyle = '#242730';
        ctx.fillRect(0, 0, 32, 32);
        const stones = [
          [1, 1, 9, 8],
          [11, 1, 10, 7],
          [22, 1, 9, 9],
          [1, 10, 7, 10],
          [9, 9, 12, 10],
          [22, 11, 9, 9],
          [1, 21, 11, 10],
          [13, 20, 9, 11],
          [23, 21, 8, 10],
        ];
        for (const [sx, sy, sw, sh] of stones) {
          const jitter = Math.floor(rng() * 3);
          const cMid = jitter === 0 ? '#4d5366' : jitter === 1 ? '#454a5c' : '#53586b';
          const cHi = jitter === 0 ? '#737b94' : '#666e85';
          const cLo = '#2f3340';
          for (let y = 0; y < sh; y++) {
            for (let x = 0; x < sw; x++) {
              if ((x === 0 || x === sw - 1) && (y === 0 || y === sh - 1)) continue;
              let col = cMid;
              if (y === 0 || (x === 0 && y < sh - 1)) col = cHi;
              else if (y === sh - 1 || x === sw - 1) col = cLo;
              else if (rng() > 0.86) col = cHi;
              else if (rng() < 0.08) col = cLo;
              px(sx + x, sy + y, col);
            }
          }
        }
        // Subtle mortar moss & granite grit between pavers
        if (v % 2 === 0) {
          px(10, 9, '#395c44');
          px(11, 19, '#487353');
          px(21, 10, '#395c44');
        }
      });

    case 'wood_bridge':
      return getCachedTileVariant(`bridge_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(5101 + v4 * 211);
        ctx.fillStyle = '#132738';
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = '#26170e';
        ctx.fillRect(0, 2, 32, 28);
        for (let pxOff = 0; pxOff < 32; pxOff += 5) {
          const pw = 4;
          for (let y = 4; y < 28; y++) {
            for (let x = 0; x < pw; x++) {
              const c =
                x === 0 ? '#8c552f' : x === pw - 1 ? '#57331a' : rng() > 0.8 ? '#693f22' : '#754627';
              px(pxOff + x, y, c);
            }
          }
          // Iron nail heads
          px(pxOff + 1, 6, '#262129');
          px(pxOff + 1, 25, '#262129');
        }
        // Side timber guardrails
        for (let x = 0; x < 32; x++) {
          px(x, 1, '#b57647');
          px(x, 2, '#965c32');
          px(x, 3, '#57331a');
          px(x, 28, '#965c32');
          px(x, 29, '#6e4122');
          px(x, 30, '#361e10');
        }
      });

    case 'dock_plank':
      return getCachedTileVariant(`dock_plank_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(6217 + v4 * 179);
        ctx.fillStyle = '#0d2638';
        ctx.fillRect(0, 0, 32, 32);
        // Dark timber pilings visible beneath the pier edges
        ctx.fillStyle = '#332012';
        ctx.fillRect(2, 0, 5, 32);
        ctx.fillRect(25, 0, 5, 32);
        // Horizontal weathered cedar dock planks
        for (let row = 0; row < 32; row += 4) {
          for (let y = 0; y < 3; y++) {
            for (let x = 0; x < 32; x++) {
              const grain = rng() > 0.78 ? '#7a522e' : y === 0 ? '#a87446' : y === 2 ? '#6b4626' : '#8d5f36';
              px(x, row + y, grain);
            }
          }
          // Plank seam & iron nail heads
          for (let x = 0; x < 32; x++) px(x, row + 3, '#2d1b0e');
          px(3, row + 1, '#262933');
          px(28, row + 1, '#262933');
        }
      });

    case 'mooring_post':
      return getCachedTileVariant(`mooring_post_${v4}`, (px, ctx) => {
        ctx.fillStyle = '#7d532e';
        ctx.fillRect(0, 0, 32, 32);
        for (let row = 0; row < 32; row += 4) {
          ctx.fillStyle = row % 8 === 0 ? '#8c5e35' : '#734c29';
          ctx.fillRect(0, row, 32, 3);
          ctx.fillStyle = '#2d1b0e';
          ctx.fillRect(0, row + 3, 32, 1);
        }
        // Cast shadow + heavy oak dock bollard wrapped in rope
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.fillRect(8, 22, 16, 6);
        ctx.fillStyle = '#2b190d';
        ctx.fillRect(10, 8, 12, 18);
        ctx.fillStyle = '#633c1f';
        ctx.fillRect(11, 9, 10, 16);
        ctx.fillStyle = '#966135';
        ctx.fillRect(12, 9, 4, 15);
        // Top cap & iron ring
        ctx.fillStyle = '#b57b47';
        ctx.fillRect(10, 6, 12, 3);
        ctx.fillStyle = '#7e8699';
        ctx.fillRect(14, 11, 4, 2);
        // Coiled hemp mooring rope
        for (let ry = 14; ry <= 20; ry += 2) {
          for (let rx = 10; rx <= 21; rx++) {
            px(rx, ry, rx % 2 === 0 ? '#d4b47a' : '#a8874f');
          }
        }
      });

    case 'tilled_soil':
      return getCachedTileVariant(`tilled_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(2029 + v4 * 173);
        ctx.fillStyle = '#2e1e14';
        ctx.fillRect(0, 0, 32, 32);
        for (let r = 2; r < 31; r += 6) {
          for (let x = 1; x < 31; x++) {
            px(x, r, '#473021');
            px(x, r + 1, '#3b271a');
            px(x, r + 2, '#24170f');
            px(x, r + 3, '#1a100a');
            if (rng() > 0.85) px(x, r, '#593d2b');
          }
        }
      });

    case 'wood_floor':
      return getCachedTileVariant(`wood_floor_${v6}`, (px, ctx) => drawGroundBase(px, ctx, 'wood_floor', v6));

    case 'stone_floor':
      return getCachedTileVariant(`stone_floor_${v6}`, (px, ctx) => drawGroundBase(px, ctx, 'stone_floor', v6));

    case 'wood_roof':
      return getCachedTileVariant(`wood_roof_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(6677 + v4 * 257);
        ctx.fillStyle = '#3b2011';
        ctx.fillRect(0, 0, 32, 32);
        for (let row = 0; row < 4; row++) {
          const ry = row * 8;
          const xShift = (row % 2) * 4;
          for (let sx = -4; sx < 32; sx += 8) {
            const bx = sx + xShift;
            const warm = rng() > 0.5;
            for (let y = 0; y < 7; y++) {
              for (let x = 0; x < 7; x++) {
                if (y === 6 && (x === 0 || x === 6)) continue;
                let col = warm ? '#63371e' : '#593019';
                if (y === 0) col = '#824b2b';
                else if (y === 5 || y === 6) col = '#3d2010';
                else if (x === 0) col = '#734124';
                px(bx + x, ry + y, col);
              }
            }
          }
          for (let x = 0; x < 32; x++) px(x, ry + 7, '#24130a');
        }
        if (v4 === 2) {
          px(12, 11, '#3d6342');
          px(13, 11, '#4c784e');
        }
      });

    case 'stone_roof':
      return getCachedTileVariant(`stone_roof_${v4}`, (px, ctx) => {
        const rng = makeSeededRng(7741 + v4 * 313);
        ctx.fillStyle = '#20242e';
        ctx.fillRect(0, 0, 32, 32);
        for (let row = 0; row < 4; row++) {
          const ry = row * 8;
          const xShift = (row % 2) * 5;
          for (let sx = -5; sx < 32; sx += 10) {
            const bx = sx + xShift;
            const shade = rng() > 0.5;
            for (let y = 0; y < 7; y++) {
              for (let x = 0; x < 9; x++) {
                let col = shade ? '#3a4052' : '#333847';
                if (y === 0) col = '#535b73';
                else if (y === 6) col = '#252936';
                else if (x === 0) col = '#474e63';
                px(bx + x, ry + y, col);
              }
            }
          }
          for (let x = 0; x < 32; x++) px(x, ry + 7, '#161821');
        }
      });

    case 'wood_wall':
      return getCachedTileVariant('wood_wall', (px, ctx) => {
        ctx.fillStyle = '#24140c';
        ctx.fillRect(0, 0, 32, 32);
        // Roof-plate eave cap
        for (let x = 0; x < 32; x++) {
          px(x, 0, '#4f2c16');
          px(x, 1, '#a86b3e');
          px(x, 2, '#8c552f');
          px(x, 3, '#6b3e20');
          px(x, 4, '#24140c');
        }
        // Horizontal sawn building planks with staggered joints & iron pegs
        for (let row = 0; row < 4; row++) {
          const y0 = 5 + row * 6;
          const seamX = row % 2 === 0 ? 11 : 21;
          for (let x = 2; x < 30; x++) {
            const isSeam = x === seamX;
            px(x, y0, isSeam ? '#2b180e' : '#965d36');
            px(x, y0 + 1, isSeam ? '#2b180e' : (x + row * 3) % 8 === 0 ? '#704122' : '#7f4c29');
            px(x, y0 + 2, isSeam ? '#2b180e' : '#734424');
            px(x, y0 + 3, isSeam ? '#2b180e' : '#61371c');
            px(x, y0 + 4, '#24140c');
          }
          // Plank end pegs
          px(4, y0 + 2, '#3b2112');
          px(27, y0 + 2, '#3b2112');
          px(seamX - 2, y0 + 2, '#3b2112');
          px(seamX + 2, y0 + 2, '#3b2112');
        }
        // Vertical house corner timber posts
        for (let y = 1; y < 29; y++) {
          px(0, y, '#3b2112');
          px(1, y, '#693c21');
          px(2, y, '#9c6137');
          px(3, y, '#4f2c16');
          px(28, y, '#4f2c16');
          px(29, y, '#9c6137');
          px(30, y, '#693c21');
          px(31, y, '#3b2112');
        }
        // Stone foundation sill
        for (let x = 0; x < 32; x++) {
          px(x, 29, '#4c5061');
          px(x, 30, '#313440');
          px(x, 31, '#1a1c24');
        }
      });

    case 'stone_wall':
      return getCachedTileVariant('stone_wall', (px, ctx) => {
        ctx.fillStyle = '#1b1d24';
        ctx.fillRect(0, 0, 32, 32);
        // Battlement capstone top edge
        for (let x = 1; x < 31; x++) {
          px(x, 1, '#858ba3');
          px(x, 2, '#686d80');
          px(x, 3, '#4b4f5e');
          px(x, 4, '#22242e');
        }
        // Ashlar courses
        const courses = [
          [1, 5, 14, 7],
          [16, 5, 15, 7],
          [1, 13, 8, 7],
          [10, 13, 13, 7],
          [24, 13, 7, 7],
          [1, 21, 15, 8],
          [17, 21, 14, 8],
        ];
        for (const [bx, by, bw, bh] of courses) {
          for (let y = 0; y < bh; y++) {
            for (let x = 0; x < bw; x++) {
              let col = '#4b4f5e';
              if (y === 0 || x === 0) col = '#6d7387';
              else if (y === bh - 1 || x === bw - 1) col = '#333642';
              px(bx + x, by + y, col);
            }
          }
        }
        // Weathering crack & mossy base pixels
        px(7, 8, '#22242e');
        px(8, 9, '#22242e');
        px(20, 16, '#22242e');
        px(21, 17, '#22242e');
        for (let x = 0; x < 32; x++) {
          px(x, 30, '#2a2d38');
          px(x, 31, '#14151c');
        }
        px(4, 29, '#395c44');
        px(5, 29, '#4c7856');
        px(25, 29, '#395c44');
      });

    case 'brick_wall':
      return getCachedTileVariant('brick_wall', (px, ctx) => {
        ctx.fillStyle = '#3b1e16';
        ctx.fillRect(0, 0, 32, 32);
        // Stone coping cap
        for (let x = 0; x < 32; x++) {
          px(x, 0, '#787d8f');
          px(x, 1, '#585c6b');
          px(x, 2, '#2d2f38');
        }
        // Fired terracotta courses with cream mortar
        const mortar = '#c9b297';
        ctx.fillStyle = mortar;
        ctx.fillRect(1, 3, 30, 26);
        for (let row = 0; row < 4; row++) {
          const y0 = 3 + row * 6;
          const xOff = (row % 2) * 5;
          for (let sx = -5; sx < 31; sx += 10) {
            const bx = Math.max(1, sx + xOff);
            const ex = Math.min(31, sx + xOff + 9);
            for (let y = y0; y < y0 + 5; y++) {
              for (let x = bx; x < ex; x++) {
                let col = (sx + row) % 3 === 0 ? '#9c452d' : '#8a3a25';
                if (y === y0) col = '#ba5b3f';
                else if (y === y0 + 4) col = '#692a1a';
                px(x, y, col);
              }
            }
          }
        }
        for (let x = 0; x < 32; x++) {
          px(x, 29, '#454857');
          px(x, 30, '#2e303b');
          px(x, 31, '#1b1d24');
        }
      });

    case 'pen_gate':
      return getCachedTileVariant('pen_gate', (px, ctx) => {
        drawGroundBase(px, ctx, 'dirt', 1);
        // Gate side posts
        for (let y = 5; y < 27; y++) {
          for (let x = 1; x <= 5; x++) px(x, y, x === 2 ? '#6e4527' : '#472c18');
          for (let x = 26; x <= 30; x++) px(x, y, x === 27 ? '#6e4527' : '#472c18');
        }
        for (let x = 1; x <= 5; x++) px(x, 5, '#9c6137');
        for (let x = 26; x <= 30; x++) px(x, 5, '#9c6137');
        // Slatted timber gate frame + diagonal brace + iron latch
        for (let x = 6; x < 26; x++) {
          px(x, 10, '#ab6d3f');
          px(x, 11, '#8a522e');
          px(x, 12, '#59331e');
          px(x, 18, '#ab6d3f');
          px(x, 19, '#8a522e');
          px(x, 20, '#59331e');
        }
        for (let d = 0; d < 10; d++) {
          px(8 + d * 1.5 | 0, 11 + d, '#754627');
        }
        // Iron hinges & latch
        px(6, 11, '#8e93a6');
        px(6, 19, '#8e93a6');
        px(15, 10, '#cfa16b');
        px(16, 10, '#f7d66d');
        px(15, 11, '#cfa16b');
        px(15, 19, '#cfa16b');
      });

    case 'gate_closed':
      return getCachedTileVariant('gate_closed', (px, ctx) => {
        drawGroundBase(px, ctx, 'stone_floor', 0);
        for (let y = 6; y < 26; y++) {
          for (let x = 1; x < 31; x++) {
            const plankEdge = x % 4 === 0;
            px(x, y, y === 6 ? '#7d4b2a' : plankEdge ? '#3b2112' : '#5e351c');
          }
        }
        for (let x = 2; x < 30; x++) {
          px(x, 10, '#858aa1');
          px(x, 11, '#585c6b');
          px(x, 20, '#858aa1');
          px(x, 21, '#585c6b');
        }
        px(15, 15, '#cfa16b');
        px(16, 15, '#f7d66d');
        px(15, 16, '#8c6239');
      });

    case 'gate_open':
      return getCachedTileVariant('gate_open', (px, ctx) => {
        drawGroundBase(px, ctx, 'stone_floor', 0);
        for (let y = 2; y < 30; y++) {
          for (let x = 1; x < 6; x++) px(x, y, x === 2 ? '#7d4b2a' : '#4f2c16');
          for (let x = 26; x < 31; x++) px(x, y, x === 29 ? '#7d4b2a' : '#4f2c16');
        }
        px(3, 8, '#858aa1');
        px(3, 22, '#858aa1');
        px(28, 8, '#858aa1');
        px(28, 22, '#858aa1');
      });

    case 'watchtower':
      return getCachedTileVariant('watchtower', (px, ctx) => {
        drawGroundBase(px, ctx, 'stone', 0);
        ctx.fillStyle = '#24262e';
        ctx.fillRect(2, 2, 28, 28);
        for (let y = 3; y < 29; y++) {
          for (let x = 3; x < 29; x++) {
            const border = x < 6 || x > 25 || y < 6 || y > 25;
            if (border) {
              px(x, y, (x + y) % 5 === 0 ? '#686d80' : '#4e5263');
            } else {
              px(x, y, (x % 3 === 0) ? '#54321c' : '#6e4226');
            }
          }
        }
        // Battlement corners
        for (const [cx, cy] of [[2, 2], [25, 2], [2, 25], [25, 25]]) {
          for (let dy = 0; dy < 5; dy++) {
            for (let dx = 0; dx < 5; dx++) {
              px(cx + dx, cy + dy, dy === 0 || dx === 0 ? '#8c92a6' : '#585c6b');
            }
          }
        }
        // Central brazier ring + glowing embers
        ctx.fillStyle = '#262129';
        ctx.fillRect(11, 11, 10, 10);
        ctx.fillStyle = '#e05545';
        ctx.fillRect(12, 12, 8, 8);
        ctx.fillStyle = '#f29d38';
        ctx.fillRect(13, 13, 6, 6);
        ctx.fillStyle = '#fff3a1';
        ctx.fillRect(14, 14, 4, 4);
      });

    case 'raven_coop':
      return getCachedTileVariant('raven_coop_ovl', (px, ctx) => {
        // Stone plinth & shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(4, 27, 24, 4);
        ctx.fillStyle = '#474c5c';
        ctx.fillRect(6, 25, 20, 5);
        ctx.fillStyle = '#687085';
        ctx.fillRect(7, 25, 18, 2);

        // Timber stilts & cross-braces
        ctx.fillStyle = '#4f2c15';
        ctx.fillRect(8, 20, 3, 6);
        ctx.fillRect(21, 20, 3, 6);
        ctx.fillStyle = '#734423';
        ctx.fillRect(9, 20, 1, 6);
        ctx.fillRect(22, 20, 1, 6);
        ctx.fillRect(10, 22, 12, 2);

        // Main timber dovecote loft
        ctx.fillStyle = '#24140b';
        ctx.fillRect(5, 8, 22, 14);
        ctx.fillStyle = '#6e4122';
        ctx.fillRect(6, 9, 20, 12);
        for (let x = 7; x < 25; x += 3) {
          ctx.fillStyle = '#87532d';
          ctx.fillRect(x, 9, 1, 12);
        }

        // Three arched dark roosting pigeonholes + perch ledge
        for (const hx of [8, 14, 20]) {
          ctx.fillStyle = '#141013';
          ctx.fillRect(hx, 12, 4, 5);
          ctx.fillStyle = '#2a2d3a';
          ctx.fillRect(hx + 1, 12, 2, 1);
        }
        ctx.fillStyle = '#a36b3d';
        ctx.fillRect(5, 18, 22, 2);

        // Stepped slate shingle peaked roof + spire
        for (let row = 0; row < 7; row++) {
          const rx = 3 + row;
          const rw = 26 - row * 2;
          ctx.fillStyle = row % 2 === 0 ? '#3f485e' : '#535f7a';
          ctx.fillRect(rx, 8 - row, rw, 1);
        }
        ctx.fillStyle = '#8d99b5';
        ctx.fillRect(15, 0, 2, 3);

        // Perched black raven (left) & pale carrier pigeon (right)
        px(8, 16, '#151821');
        px(9, 16, '#151821');
        px(9, 15, '#1d2230');
        px(10, 15, '#7e88a3');
        px(22, 16, '#ede8de');
        px(23, 16, '#ede8de');
        px(22, 15, '#d6cfc2');
        px(21, 15, '#e08b38');

        // Hanging warm coop lantern
        ctx.fillStyle = '#f29d38';
        ctx.fillRect(6, 21, 3, 3);
        ctx.fillStyle = '#fff2a6';
        ctx.fillRect(7, 22, 1, 2);
      });

    case 'forge':
      return getCachedTileVariant('forge_ovl', (px, ctx) => {
        // Stone hood & hearth box
        ctx.fillStyle = '#262830';
        ctx.fillRect(3, 4, 26, 22);
        for (let y = 5; y < 25; y++) {
          for (let x = 4; x < 28; x++) {
            px(x, y, y < 8 ? '#585c6b' : '#424554');
          }
        }
        // Glowing coal firebed
        ctx.fillStyle = '#141013';
        ctx.fillRect(6, 12, 13, 10);
        for (let y = 13; y < 21; y++) {
          for (let x = 7; x < 18; x++) {
            const dist = Math.hypot(x - 12, y - 17);
            px(x, y, dist < 2.2 ? '#fff099' : dist < 4 ? '#f29d38' : '#c93b2b');
          }
        }
        // Quench trough & tongs
        ctx.fillStyle = '#334d63';
        ctx.fillRect(21, 12, 5, 10);
        px(22, 13, '#63a6c9');
        px(23, 14, '#8ec5fc');
      });

    case 'anvil':
      return getCachedTileVariant('anvil_ovl', (px) => {
        // Stump block
        for (let y = 16; y < 29; y++) {
          for (let x = 10; x < 22; x++) {
            px(x, y, x === 11 || x === 12 ? '#784828' : '#4f2e18');
          }
        }
        // Horned wrought-iron anvil
        for (let x = 4; x < 27; x++) {
          if (x < 8 && x % 2 === 0) px(x, 12, '#8e94a8');
          px(x, 11, x > 7 && x < 24 ? '#c2c7d6' : '#7b8094');
          px(x, 12, '#5a5f70');
          if (x > 6 && x < 25) px(x, 13, '#3b3e4a');
        }
        for (let y = 14; y < 18; y++) {
          for (let x = 11; x < 21; x++) px(x, y, '#2c2e38');
        }
        // Resting hammer handle
        px(12, 9, '#8a522e');
        px(13, 9, '#8a522e');
        px(14, 9, '#b4b7c4');
        px(15, 9, '#b4b7c4');
      });

    case 'guild_board':
      return getCachedTileVariant('guild_board_ovl', (px, ctx) => {
        ctx.fillStyle = '#362114';
        ctx.fillRect(3, 4, 26, 23);
        ctx.fillStyle = '#693c21';
        ctx.fillRect(4, 5, 24, 21);
        ctx.fillStyle = '#4f2c16';
        ctx.fillRect(6, 7, 20, 17);
        // Pinned parchment notices & crimson wax seals
        ctx.fillStyle = '#e8dec6';
        ctx.fillRect(7, 8, 8, 10);
        ctx.fillRect(17, 9, 8, 9);
        ctx.fillRect(11, 15, 9, 8);
        for (let x = 8; x < 14; x++) {
          px(x, 11, '#5e4c3c');
          px(x, 13, '#5e4c3c');
        }
        for (let x = 18; x < 24; x++) {
          px(x, 12, '#5e4c3c');
          px(x, 14, '#5e4c3c');
        }
        px(10, 8, '#c92a2a');
        px(20, 9, '#c92a2a');
        px(15, 15, '#2b6cb0');
      });

    case 'bedroll':
      return getCachedTileVariant('bedroll_ovl', (px, ctx) => {
        ctx.fillStyle = '#472c18';
        ctx.fillRect(5, 3, 22, 26);
        ctx.fillStyle = '#8c6239';
        ctx.fillRect(6, 4, 20, 24);
        // Pillow
        ctx.fillStyle = '#ded7c8';
        ctx.fillRect(8, 5, 16, 5);
        px(9, 6, '#ffffff');
        // Rolled blanket
        ctx.fillStyle = '#992828';
        ctx.fillRect(7, 10, 18, 16);
        for (let x = 7; x < 25; x++) {
          px(x, 11, '#c94040');
          px(x, 19, '#731b1b');
        }
      });

    case 'bed':
      return getCachedTileVariant('bed_ovl', (px, ctx) => {
        // Four-post timber frame
        ctx.fillStyle = '#2e1b10';
        ctx.fillRect(4, 2, 24, 28);
        ctx.fillStyle = '#754627';
        ctx.fillRect(5, 3, 22, 4);
        ctx.fillRect(5, 25, 22, 4);
        px(5, 2, '#cfa16b');
        px(26, 2, '#cfa16b');
        px(5, 28, '#cfa16b');
        px(26, 28, '#cfa16b');
        // Pillows
        ctx.fillStyle = '#ede7da';
        ctx.fillRect(7, 7, 8, 5);
        ctx.fillRect(17, 7, 8, 5);
        // Quilted blanket with gold trim
        ctx.fillStyle = '#a62b2b';
        ctx.fillRect(6, 13, 20, 12);
        for (let x = 6; x < 26; x++) {
          px(x, 13, '#e0b05c');
          px(x, 14, '#cfa16b');
          if (x % 3 === 0) px(x, 19, '#7d1e1e');
        }
      });

    case 'wood_table':
      return getCachedTileVariant('wood_table_ovl', (px, ctx) => {
        // Table legs & apron
        ctx.fillStyle = '#3d2415';
        ctx.fillRect(6, 22, 4, 6);
        ctx.fillRect(22, 22, 4, 6);
        ctx.fillRect(4, 7, 24, 16);
        // Planked tabletop
        ctx.fillStyle = '#8a522e';
        ctx.fillRect(5, 8, 22, 13);
        for (let x = 5; x < 27; x++) {
          px(x, 8, '#b06f43');
          px(x, 12, '#693c21');
          px(x, 16, '#693c21');
        }
        // Pewter plate, mug, candle
        ctx.fillStyle = '#d4d8e0';
        ctx.fillRect(8, 11, 6, 5);
        ctx.fillStyle = '#a3a8b5';
        ctx.fillRect(9, 12, 4, 3);
        ctx.fillStyle = '#cfa16b';
        ctx.fillRect(19, 10, 4, 5);
        px(23, 12, '#cfa16b');
        px(16, 9, '#f7d66d');
        px(16, 10, '#e8e6e1');
      });

    case 'chest':
      return getCachedTileVariant('chest_ovl', (px, ctx) => {
        ctx.fillStyle = '#2e1b10';
        ctx.fillRect(5, 7, 22, 18);
        ctx.fillStyle = '#8a522e';
        ctx.fillRect(6, 8, 20, 16);
        for (let x = 6; x < 26; x++) {
          px(x, 9, '#b06f43');
          px(x, 14, '#362013');
        }
        // Brass bands & lock
        for (let y = 8; y < 24; y++) {
          px(8, y, '#cfa16b');
          px(23, y, '#cfa16b');
        }
        ctx.fillStyle = '#f7d66d';
        ctx.fillRect(14, 13, 4, 4);
        px(15, 15, '#141013');
      });

    case 'dungeon_chest':
      return getCachedTileVariant('dungeon_chest_ovl', (px, ctx) => {
        ctx.fillStyle = '#141013';
        ctx.fillRect(4, 7, 24, 18);
        ctx.fillStyle = '#473023';
        ctx.fillRect(5, 8, 22, 16);
        for (let x = 5; x < 27; x++) {
          px(x, 8, '#9095a8');
          px(x, 9, '#b4b7c4');
          px(x, 14, '#1b1d24');
        }
        for (let y = 8; y < 24; y++) {
          px(7, y, '#9095a8');
          px(24, y, '#9095a8');
        }
        ctx.fillStyle = '#f29d38';
        ctx.fillRect(14, 13, 4, 5);
        px(15, 14, '#fff099');
      });

    case 'alchemy_altar':
      return getCachedTileVariant('alchemy_altar_ovl', (px, ctx) => {
        ctx.fillStyle = '#261836';
        ctx.fillRect(5, 7, 22, 19);
        ctx.fillStyle = '#4d2b66';
        ctx.fillRect(6, 8, 20, 16);
        for (let x = 6; x < 26; x++) px(x, 8, '#754699');
        // Glowing alembic & arcane runes
        px(11, 10, '#8ec5fc');
        px(12, 10, '#b4e1f5');
        px(11, 11, '#b678db');
        px(12, 11, '#e5b8ff');
        px(11, 12, '#7c3aed');
        px(12, 12, '#7c3aed');
        px(18, 12, '#38d9a9');
        px(19, 12, '#80ffdb');
        px(9, 19, '#b678db');
        px(15, 19, '#b678db');
        px(21, 19, '#b678db');
      });

    case 'mirror':
      return getCachedTileVariant('mirror_ovl', (px, ctx) => {
        ctx.fillStyle = '#3d2415';
        ctx.fillRect(7, 3, 18, 26);
        ctx.fillStyle = '#cfa16b';
        ctx.fillRect(8, 4, 16, 21);
        ctx.fillStyle = '#5394b8';
        ctx.fillRect(10, 6, 12, 17);
        // Specular diagonal glass gleam
        for (let i = 0; i < 9; i++) {
          px(11 + i, 15 - i, '#c4eeff');
          if (i < 6) px(11 + i, 12 - i, '#8ecbe6');
        }
      });

    case 'beast_groomer':
      return getCachedTileVariant('beast_groomer_ovl', (px, ctx) => {
        ctx.fillStyle = '#472c18';
        ctx.fillRect(5, 5, 4, 23);
        ctx.fillRect(23, 5, 4, 23);
        ctx.fillStyle = '#8a522e';
        ctx.fillRect(4, 8, 24, 4);
        for (let x = 4; x < 28; x++) px(x, 8, '#ab6d3f');
        // Saddlebag & brush
        ctx.fillStyle = '#cfa16b';
        ctx.fillRect(11, 14, 8, 6);
        ctx.fillStyle = '#b84235';
        ctx.fillRect(19, 15, 4, 7);
        px(16, 10, '#b4b7c4');
      });

    case 'deed_sign':
      return getCachedTileVariant('deed_sign_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b2415';
        ctx.fillRect(14, 15, 4, 14);
        ctx.fillStyle = '#754627';
        ctx.fillRect(5, 5, 22, 13);
        ctx.fillStyle = '#ebe4d3';
        ctx.fillRect(7, 7, 18, 9);
        for (let x = 9; x < 22; x++) {
          px(x, 9, '#59331e');
          if (x < 19) px(x, 12, '#59331e');
        }
        px(21, 13, '#c92a2a');
        px(22, 13, '#e05545');
      });

    case 'door':
      return getCachedTileVariant('door', (px, ctx) => {
        ctx.fillStyle = '#362216';
        ctx.fillRect(0, 0, 32, 32);
        ctx.fillStyle = '#24140c';
        ctx.fillRect(3, 1, 26, 28);
        ctx.fillStyle = '#754627';
        ctx.fillRect(5, 3, 22, 24);
        // Beveled door panels & iron strap hinges
        ctx.fillStyle = '#5c351c';
        ctx.fillRect(7, 5, 8, 9);
        ctx.fillRect(17, 5, 8, 9);
        ctx.fillRect(7, 16, 8, 9);
        ctx.fillRect(17, 16, 8, 9);
        for (let x = 6; x < 14; x++) {
          px(x, 6, '#3b3e4a');
          px(x, 22, '#3b3e4a');
        }
        // Brass knob & stone threshold step
        px(22, 14, '#f7d66d');
        px(23, 14, '#cfa16b');
        px(22, 15, '#cfa16b');
        ctx.fillStyle = '#686d80';
        ctx.fillRect(2, 28, 28, 4);
        for (let x = 2; x < 30; x++) px(x, 28, '#858aa1');
      });

    case 'stairs_up':
    case 'stairs_down':
      return getCachedTileVariant(`${tile}_ovl`, (px, ctx) => {
        const up = tile === 'stairs_up';
        for (let s = 0; s < 5; s++) {
          const yStep = up ? 24 - s * 5 : 4 + s * 5;
          const stepCol = up ? (s % 2 === 0 ? '#8a522e' : '#734222') : (s % 2 === 0 ? '#4d5263' : '#3d414f');
          const hiCol = up ? '#b06f43' : '#6c7287';
          ctx.fillStyle = stepCol;
          ctx.fillRect(4, yStep, 24, 4);
          for (let x = 4; x < 28; x++) {
            px(x, yStep, hiCol);
            px(x, yStep + 4, '#1a171c');
          }
        }
        px(15, up ? 2 : 27, '#f7d66d');
        px(16, up ? 2 : 27, '#f7d66d');
      });

    case 'woven_rug':
      return getCachedTileVariant('woven_rug_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b1518';
        ctx.fillRect(2, 3, 28, 26);
        ctx.fillStyle = '#b58d3d';
        ctx.fillRect(3, 4, 26, 24);
        ctx.fillStyle = '#7a2224';
        ctx.fillRect(5, 6, 22, 20);
        // Fringe tassels
        for (let y = 5; y < 27; y += 3) {
          px(1, y, '#e8dec6');
          px(30, y, '#e8dec6');
        }
        // Central gold diamond weave
        ctx.fillStyle = '#ebd088';
        ctx.fillRect(12, 12, 8, 8);
        ctx.fillStyle = '#a83333';
        ctx.fillRect(14, 14, 4, 4);
      });

    case 'rush_mat':
      return getCachedTileVariant('rush_mat_ovl', (px, ctx) => {
        // Dark hemp shadow & stitched border
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(3, 5, 27, 24);
        ctx.fillStyle = '#3d2a16';
        ctx.fillRect(2, 4, 28, 24);
        ctx.fillStyle = '#6e502a';
        ctx.fillRect(3, 5, 26, 22);
        // Braided golden-reed herringbone weave
        for (let y = 6; y < 26; y++) {
          for (let x = 4; x < 28; x++) {
            const diag = (x + (y % 4 < 2 ? y : -y)) & 3;
            const col =
              diag === 0 ? '#e3c882' : diag === 1 ? '#c7a45b' : diag === 2 ? '#a88440' : '#8c6b2f';
            px(x, y, col);
          }
        }
        // Cross-stitch flax binding cords
        for (let x = 6; x < 27; x += 6) {
          for (let y = 5; y < 27; y += 2) {
            px(x, y, '#543b1e');
          }
        }
        // Subtle end fringe tufts
        for (let y = 6; y < 26; y += 3) {
          px(1, y, '#c9ab65');
          px(30, y, '#c9ab65');
        }
      });

    case 'pelt_mat':
      return getCachedTileVariant('pelt_mat_ovl', (px, ctx) => {
        // Soft drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        ctx.fillRect(6, 7, 21, 20);
        // Splayed paws (tanned leather trim + dark fur)
        const paws: Array<[number, number]> = [
          [4, 4],
          [23, 4],
          [4, 23],
          [23, 23],
        ];
        for (const [bx, by] of paws) {
          ctx.fillStyle = '#241a12';
          ctx.fillRect(bx, by, 5, 5);
          ctx.fillStyle = '#735030';
          ctx.fillRect(bx + 1, by + 1, 3, 3);
        }
        // Main wolf-pelt body
        ctx.fillStyle = '#1f1c20';
        ctx.fillRect(6, 6, 20, 20);
        ctx.fillStyle = '#6e4e32';
        ctx.fillRect(7, 7, 18, 18);
        ctx.fillStyle = '#4f5259';
        ctx.fillRect(8, 7, 16, 18);
        ctx.fillStyle = '#7d818a';
        ctx.fillRect(10, 9, 12, 14);
        // Spine highlight & textured fur tufts
        ctx.fillStyle = '#b4b8c2';
        ctx.fillRect(13, 10, 6, 12);
        ctx.fillStyle = '#383a40';
        ctx.fillRect(15, 9, 2, 14);
        for (let y = 8; y < 24; y += 3) {
          px(9, y, '#383a40');
          px(22, y + 1, '#383a40');
          px(12, y, '#9fa4b0');
          px(19, y, '#9fa4b0');
        }
        // Tail tuft at south edge
        ctx.fillStyle = '#2f3138';
        ctx.fillRect(14, 25, 4, 4);
        ctx.fillStyle = '#9da1ab';
        ctx.fillRect(15, 26, 2, 2);
      });

    case 'oak_bench':
      return getCachedTileVariant('oak_bench_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(4, 21, 24, 4);
        ctx.fillStyle = '#3d2415';
        ctx.fillRect(5, 16, 4, 7);
        ctx.fillRect(23, 16, 4, 7);
        ctx.fillStyle = '#754627';
        ctx.fillRect(3, 10, 26, 8);
        ctx.fillStyle = '#b06f43';
        ctx.fillRect(4, 11, 24, 3);
        px(6, 15, '#cfa16b');
        px(25, 15, '#cfa16b');
      });

    case 'bookshelf':
      return getCachedTileVariant('bookshelf_ovl', (px, ctx) => {
        ctx.fillStyle = '#2e1b10';
        ctx.fillRect(3, 2, 26, 27);
        ctx.fillStyle = '#693c21';
        ctx.fillRect(4, 3, 24, 25);
        const rows = [6, 14, 21];
        const bookCols = ['#a62b2b', '#2f6e3e', '#2b5980', '#cfa13c', '#73448a', '#b55c33'];
        for (let r = 0; r < rows.length; r++) {
          ctx.fillStyle = '#24140c';
          ctx.fillRect(6, rows[r], 20, 6);
          for (let x = 7; x < 24; x += 3) {
            ctx.fillStyle = bookCols[(x + r * 2) % bookCols.length];
            ctx.fillRect(x, rows[r] + 1, 2, 5);
            px(x, rows[r] + 1, '#f2e8d5');
          }
        }
      });

    case 'salting_barrel':
      return getCachedTileVariant('salting_barrel_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(6, 25, 20, 4);
        ctx.fillStyle = '#2e1b10';
        ctx.fillRect(7, 5, 18, 22);
        ctx.fillStyle = '#784623';
        ctx.fillRect(8, 6, 16, 20);
        ctx.fillStyle = '#a36639';
        ctx.fillRect(10, 7, 10, 18);
        // Iron barrel hoops + salt brine rim
        ctx.fillStyle = '#4e5263';
        ctx.fillRect(7, 9, 18, 2);
        ctx.fillRect(7, 20, 18, 2);
        ctx.fillStyle = '#e8e2d5';
        ctx.fillRect(10, 7, 12, 2);
        px(13, 14, '#e8e2d5');
        px(14, 15, '#e8e2d5');
      });

    case 'smoke_rack':
      return getCachedTileVariant('smoke_rack_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b2112';
        ctx.fillRect(4, 6, 3, 22);
        ctx.fillRect(25, 6, 3, 22);
        ctx.fillRect(3, 6, 26, 4);
        ctx.fillStyle = '#8a522e';
        ctx.fillRect(4, 7, 24, 2);
        // Hanging cured haunches & smoked fish
        for (const hx of [9, 15, 21]) {
          px(hx, 10, '#a3a8b5');
          ctx.fillStyle = hx === 15 ? '#99392e' : '#b55440';
          ctx.fillRect(hx - 1, 11, 3, 8);
          ctx.fillStyle = '#d98a6c';
          ctx.fillRect(hx, 12, 1, 3);
        }
        ctx.fillStyle = 'rgba(220,220,230,0.22)';
        ctx.fillRect(9, 22, 14, 3);
      });

    case 'drying_rack':
      return getCachedTileVariant('drying_rack_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b2112';
        ctx.fillRect(4, 6, 3, 22);
        ctx.fillRect(25, 6, 3, 22);
        ctx.fillRect(3, 6, 26, 4);
        ctx.fillStyle = '#8a6236';
        ctx.fillRect(4, 7, 24, 2);
        ctx.fillStyle = '#d9c48e';
        ctx.fillRect(8, 11, 16, 1);
        for (const fx of [10, 16, 22]) {
          ctx.fillStyle = '#8b6b47';
          ctx.fillRect(fx - 1, 12, 3, 7);
          px(fx, 13, '#e8d2a7');
          px(fx - 1, 15, '#c5a06a');
          px(fx + 1, 15, '#c5a06a');
        }
      });

    case 'market_stall':
      return getCachedTileVariant('market_stall_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(2, 26, 28, 4);
        // Posts & oak counter
        ctx.fillStyle = '#472c18';
        ctx.fillRect(3, 5, 3, 23);
        ctx.fillRect(26, 5, 3, 23);
        ctx.fillStyle = '#7d4a26';
        ctx.fillRect(3, 16, 26, 11);
        ctx.fillStyle = '#ad6d3e';
        ctx.fillRect(4, 16, 24, 3);
        // Displayed produce crates (cabbage, garlic, bread)
        ctx.fillStyle = '#4a8a4b';
        ctx.fillRect(6, 17, 5, 4);
        ctx.fillStyle = '#deb54b';
        ctx.fillRect(13, 17, 6, 4);
        ctx.fillStyle = '#efe8db';
        ctx.fillRect(21, 17, 4, 4);
        // Striped crimson-and-cream medieval canopy
        for (let x = 2; x < 30; x++) {
          const isRed = Math.floor((x - 2) / 4) % 2 === 0;
          ctx.fillStyle = isRed ? '#9e2b2b' : '#ede5d5';
          ctx.fillRect(x, 3, 1, 9);
          px(x, 12, isRed ? '#6e1919' : '#bfb5a2');
        }
      });

    case 'apothecary_bench':
      return getCachedTileVariant('apothecary_bench_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b2415';
        ctx.fillRect(4, 9, 24, 19);
        ctx.fillStyle = '#6e4021';
        ctx.fillRect(5, 10, 22, 14);
        ctx.fillStyle = '#9c6239';
        ctx.fillRect(5, 10, 22, 3);
        // Glass phials, poppy pestle & herb mortar
        ctx.fillStyle = '#5fa4bd';
        ctx.fillRect(7, 5, 3, 6);
        ctx.fillStyle = '#924dc9';
        ctx.fillRect(12, 4, 4, 7);
        ctx.fillStyle = '#4d9c5a';
        ctx.fillRect(18, 6, 3, 5);
        ctx.fillStyle = '#858aa1';
        ctx.fillRect(22, 7, 4, 4);
        px(23, 6, '#e04f4f');
      });

    case 'weapon_rack':
      return getCachedTileVariant('weapon_rack_ovl', (px, ctx) => {
        ctx.fillStyle = '#3b2415';
        ctx.fillRect(5, 6, 3, 21);
        ctx.fillRect(24, 6, 3, 21);
        ctx.fillRect(4, 10, 24, 3);
        ctx.fillRect(4, 22, 24, 3);
        // Vertical spears & swords mounted in iron pegs
        for (const wx of [10, 16, 21]) {
          ctx.fillStyle = '#9aa4b5';
          ctx.fillRect(wx, 4, 2, 16);
          px(wx, 3, '#dce2ed');
          ctx.fillStyle = '#cfa16b';
          ctx.fillRect(wx - 1, 16, 4, 2);
        }
      });

    case 'carpenter_bench':
      return getCachedTileVariant('carpenter_bench_ovl', (px, ctx) => {
        ctx.fillStyle = '#472c18';
        ctx.fillRect(5, 15, 4, 13);
        ctx.fillRect(23, 15, 4, 13);
        ctx.fillRect(3, 10, 26, 9);
        ctx.fillStyle = '#a66842';
        ctx.fillRect(4, 11, 24, 6);
        // Hand saw & sawn plank
        ctx.fillStyle = '#d4a66a';
        ctx.fillRect(6, 12, 12, 3);
        ctx.fillStyle = '#9ba3b0';
        ctx.fillRect(19, 8, 7, 4);
        ctx.fillStyle = '#693c21';
        ctx.fillRect(25, 7, 3, 4);
      });

    case 'tanning_vat':
      return getCachedTileVariant('tanning_vat_ovl', (px, ctx) => {
        ctx.fillStyle = '#2e1b10';
        ctx.fillRect(3, 6, 26, 20);
        ctx.fillStyle = '#6e4021';
        ctx.fillRect(4, 7, 24, 18);
        ctx.fillStyle = '#874c25';
        ctx.fillRect(6, 9, 20, 14);
        ctx.fillStyle = '#b56e3a';
        ctx.fillRect(8, 11, 14, 7);
        px(11, 13, '#deb07a');
        px(18, 15, '#deb07a');
      });

    case 'grain_sacks':
      return getCachedTileVariant('grain_sacks_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(4, 24, 24, 4);
        ctx.fillStyle = '#634f2f';
        ctx.fillRect(5, 11, 11, 14);
        ctx.fillRect(16, 13, 11, 13);
        ctx.fillStyle = '#b39562';
        ctx.fillRect(6, 12, 9, 12);
        ctx.fillRect(17, 14, 9, 11);
        ctx.fillStyle = '#dec390';
        ctx.fillRect(7, 13, 6, 4);
        ctx.fillRect(18, 15, 6, 4);
        // Tied burlap necks
        ctx.fillStyle = '#754627';
        ctx.fillRect(8, 9, 5, 2);
        ctx.fillRect(19, 11, 5, 2);
      });

    case 'butcher_block':
      return getCachedTileVariant('butcher_block_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(4, 24, 24, 4);
        // Sturdy oak block legs
        ctx.fillStyle = '#472814';
        ctx.fillRect(6, 17, 4, 9);
        ctx.fillRect(22, 17, 4, 9);
        ctx.fillStyle = '#5c351b';
        ctx.fillRect(7, 17, 2, 8);
        ctx.fillRect(23, 17, 2, 8);
        // Thick chopping slab
        ctx.fillStyle = '#381e0e';
        ctx.fillRect(4, 7, 24, 12);
        ctx.fillStyle = '#9c663a';
        ctx.fillRect(5, 8, 22, 6);
        ctx.fillStyle = '#b57e4e';
        ctx.fillRect(6, 8, 20, 3);
        ctx.fillStyle = '#734422';
        ctx.fillRect(5, 14, 22, 4);
        // Bloodstain & meat cut on slab
        ctx.fillStyle = '#731818';
        ctx.fillRect(8, 10, 6, 3);
        ctx.fillStyle = '#ba3838';
        ctx.fillRect(9, 10, 4, 2);
        ctx.fillStyle = '#f2d9c9';
        px(10, 10, '#f2d9c9');
        // Heavy cleaver embedded on right side
        ctx.fillStyle = '#b9c4d1';
        ctx.fillRect(19, 5, 5, 6);
        ctx.fillStyle = '#e1e8f0';
        ctx.fillRect(20, 5, 3, 2);
        ctx.fillStyle = '#543018';
        ctx.fillRect(22, 2, 4, 4);
      });

    case 'mason_bench':
      return getCachedTileVariant('mason_bench_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(3, 24, 26, 4);
        // Heavy stone slab & trestle legs
        ctx.fillStyle = '#3b3e4b';
        ctx.fillRect(4, 10, 24, 14);
        ctx.fillStyle = '#7a8094';
        ctx.fillRect(5, 8, 22, 9);
        ctx.fillStyle = '#9ca2b8';
        ctx.fillRect(6, 9, 20, 3);
        // Chisel & mallet + dressed ashlar block
        ctx.fillStyle = '#606578';
        ctx.fillRect(8, 11, 7, 5);
        px(9, 11, '#b6bccf');
        ctx.fillStyle = '#85532c';
        ctx.fillRect(18, 11, 6, 3);
        ctx.fillStyle = '#b8c4d4';
        ctx.fillRect(19, 6, 2, 6);
        px(20, 5, '#e2e9f2');
      });

    case 'loom_bench':
      return getCachedTileVariant('loom_bench_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(4, 25, 24, 3);
        // Vertical oak loom frame
        ctx.fillStyle = '#472c18';
        ctx.fillRect(5, 4, 3, 23);
        ctx.fillRect(24, 4, 3, 23);
        ctx.fillRect(5, 4, 22, 3);
        ctx.fillRect(5, 19, 22, 3);
        ctx.fillStyle = '#85532c';
        ctx.fillRect(6, 5, 2, 21);
        ctx.fillRect(25, 5, 2, 21);
        ctx.fillRect(6, 5, 20, 2);
        // Warp threads & woven linen cloth panel
        for (let wx = 9; wx <= 22; wx += 2) {
          ctx.fillStyle = '#dfd8c8';
          ctx.fillRect(wx, 7, 1, 12);
        }
        ctx.fillStyle = '#b89f78';
        ctx.fillRect(9, 13, 14, 6);
        ctx.fillStyle = '#dfd8c8';
        ctx.fillRect(10, 14, 12, 4);
        // Shuttle bar
        ctx.fillStyle = '#cfa16b';
        ctx.fillRect(8, 12, 16, 2);
      });

    case 'brewing_vat':
      return getCachedTileVariant('brewing_vat_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(4, 24, 24, 4);
        // Copper kettle / mash tun belly + timber staves
        ctx.fillStyle = '#4a2a16';
        ctx.fillRect(5, 10, 22, 16);
        ctx.fillStyle = '#9c522b';
        ctx.fillRect(6, 11, 20, 14);
        // Iron & brass bands
        ctx.fillStyle = '#454954';
        ctx.fillRect(5, 14, 22, 2);
        ctx.fillRect(5, 21, 22, 2);
        // Frothy amber ale wort at open top
        ctx.fillStyle = '#d48b2c';
        ctx.fillRect(8, 6, 16, 5);
        ctx.fillStyle = '#f5dea6';
        ctx.fillRect(10, 7, 11, 3);
        px(13, 6, '#fff6db');
        px(19, 7, '#fff6db');
        // Wooden spigot
        ctx.fillStyle = '#693c21';
        ctx.fillRect(25, 20, 4, 2);
        px(28, 22, '#f2b144');
      });

    case 'apiary':
      return getCachedTileVariant('apiary_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(5, 24, 22, 4);
        // Wooden stand
        ctx.fillStyle = '#5c381f';
        ctx.fillRect(7, 21, 18, 4);
        // Domed woven straw skep coils
        ctx.fillStyle = '#876326';
        ctx.fillRect(7, 13, 18, 9);
        ctx.fillRect(9, 8, 14, 6);
        ctx.fillRect(11, 5, 10, 4);
        ctx.fillStyle = '#d9a845';
        ctx.fillRect(8, 14, 16, 2);
        ctx.fillRect(8, 18, 16, 2);
        ctx.fillRect(10, 10, 12, 2);
        ctx.fillRect(12, 6, 8, 2);
        // Entrance notch & golden bees
        ctx.fillStyle = '#24170a';
        ctx.fillRect(14, 19, 4, 3);
        px(6, 9, '#f7d66d');
        px(24, 11, '#f7d66d');
        px(21, 6, '#f7d66d');
      });

    case 'oak_stool':
      return getCachedTileVariant('oak_stool_ovl', (_px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(8, 23, 16, 3);
        ctx.fillStyle = '#472c18';
        ctx.fillRect(10, 15, 3, 10);
        ctx.fillRect(19, 15, 3, 10);
        ctx.fillRect(8, 12, 16, 5);
        ctx.fillStyle = '#9c6137';
        ctx.fillRect(9, 13, 14, 3);
        ctx.fillStyle = '#cfa16b';
        ctx.fillRect(10, 13, 12, 1);
      });

    case 'cupboard':
      return getCachedTileVariant('cupboard_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(4, 25, 24, 3);
        ctx.fillStyle = '#381e0e';
        ctx.fillRect(5, 4, 22, 23);
        ctx.fillStyle = '#754627';
        ctx.fillRect(6, 5, 20, 21);
        ctx.fillStyle = '#9c6137';
        ctx.fillRect(7, 7, 8, 15);
        ctx.fillRect(17, 7, 8, 15);
        // Brass knobs
        px(14, 14, '#e8c456');
        px(18, 14, '#e8c456');
      });

    case 'hunting_trap':
      return getCachedTileVariant('hunting_trap_ovl', (px, ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(7, 17, 18, 5);
        // Iron steel jaws & peg
        ctx.fillStyle = '#4e5463';
        ctx.fillRect(8, 12, 16, 8);
        ctx.fillStyle = '#8b93a6';
        ctx.fillRect(9, 13, 14, 2);
        ctx.fillRect(9, 17, 14, 2);
        px(11, 12, '#cfd6e6');
        px(15, 12, '#cfd6e6');
        px(19, 12, '#cfd6e6');
        ctx.fillStyle = '#754627';
        ctx.fillRect(14, 15, 4, 2);
      });

    default:
      return null;
  }
}

const FURNITURE_FLOOR_DEFAULT: Partial<Record<TileType, TileType>> = {
  forge: 'stone_floor',
  anvil: 'stone_floor',
  guild_board: 'stone_floor',
  bedroll: 'grass',
  bed: 'wood_floor',
  wood_table: 'wood_floor',
  chest: 'wood_floor',
  dungeon_chest: 'ruin_floor',
  alchemy_altar: 'stone_floor',
  mirror: 'wood_floor',
  beast_groomer: 'dirt_path',
  deed_sign: 'grass',
  stairs_up: 'wood_floor',
  stairs_down: 'stone_floor',
  torch_post: 'grass',
  hearth: 'stone_floor',
  smelter: 'stone_floor',
  bakery_oven: 'stone_floor',
  mill: 'stone_floor',
  stronghold_banner: 'grass',
  candelabra: 'wood_floor',
  woven_rug: 'wood_floor',
  rush_mat: 'wood_floor',
  pelt_mat: 'wood_floor',
  oak_bench: 'wood_floor',
  bookshelf: 'wood_floor',
  salting_barrel: 'wood_floor',
  smoke_rack: 'wood_floor',
  drying_rack: 'wood_floor',
  market_stall: 'cobble_path',
  apothecary_bench: 'wood_floor',
  weapon_rack: 'stone_floor',
  carpenter_bench: 'wood_floor',
  tanning_vat: 'wood_floor',
  grain_sacks: 'wood_floor',
  butcher_block: 'wood_floor',
  raven_coop: 'cobble_path',
  mason_bench: 'stone_floor',
  loom_bench: 'wood_floor',
  brewing_vat: 'wood_floor',
  apiary: 'grass',
  oak_stool: 'wood_floor',
  cupboard: 'wood_floor',
  iron_lantern: 'wood_floor',
  hunting_trap: 'grass',
};

export function resolveUnderlyingFloor(
  tx: number,
  ty: number,
  getTile: (tx: number, ty: number) => TileType,
  zoneKind: 'overworld' | 'interior' | 'dungeon' | undefined,
  fallback: TileType
): TileType {
  const dirs1 = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];
  const floorCounts = new Map<TileType, number>();
  const groundCounts = new Map<TileType, number>();
  let hasWoodWall = false;
  let hasStoneWall = false;
  let hasAnyWall = false;

  const normalizeNeighborSurface = (nt: TileType): { kind: 'floor' | 'ground'; tile: TileType } | null => {
    if (nt === 'wood_floor' || nt === 'stone_floor' || nt === 'ruin_floor') {
      return { kind: 'floor', tile: nt };
    }
    if (nt === 'wood_bridge') {
      return { kind: 'floor', tile: 'wood_floor' };
    }
    if (nt === 'tilled_soil' || nt === 'trench') {
      return { kind: 'ground', tile: 'dirt_path' };
    }
    if (
      nt === 'grass' ||
      nt === 'wildflower_turf' ||
      nt === 'cobble_path' ||
      nt === 'dirt_path' ||
      nt === 'forest_floor' ||
      nt === 'stone_ground' ||
      nt === 'marsh' ||
      nt === 'snow_ground' ||
      nt === 'snow_path' ||
      nt === 'frost_marsh' ||
      nt === 'ice_sheet' ||
      nt === 'alpine_slate' ||
      nt === 'moss_stone' ||
      nt === 'peat_bog' ||
      nt === 'amber_turf' ||
      nt === 'limestone_ground' ||
      nt === 'ash_sand' ||
      nt === 'basalt_ground'
    ) {
      return { kind: 'ground', tile: nt };
    }
    return null;
  };

  for (let i = 0; i < dirs1.length; i++) {
    const nt = getTile(tx + dirs1[i][0], ty + dirs1[i][1]);
    const weight = i < 4 ? 2 : 1;
    if (nt === 'wood_wall') {
      hasWoodWall = true;
      hasAnyWall = true;
    } else if (nt === 'stone_wall' || nt === 'brick_wall') {
      hasStoneWall = true;
      hasAnyWall = true;
    } else if (nt === 'door') {
      hasAnyWall = true;
    }
    const surf = normalizeNeighborSurface(nt);
    if (surf?.kind === 'floor') {
      floorCounts.set(surf.tile, (floorCounts.get(surf.tile) ?? 0) + weight);
    } else if (surf?.kind === 'ground') {
      groundCounts.set(surf.tile, (groundCounts.get(surf.tile) ?? 0) + weight);
    }
  }

  // If surrounded solely by walls or adjacent furniture/benches, scan radius 2 for ambient terrain
  if (floorCounts.size === 0 && groundCounts.size === 0) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) continue;
        const nt = getTile(tx + dx, ty + dy);
        if (nt === 'wood_wall') {
          hasWoodWall = true;
          hasAnyWall = true;
        } else if (nt === 'stone_wall' || nt === 'brick_wall') {
          hasStoneWall = true;
          hasAnyWall = true;
        }
        const surf = normalizeNeighborSurface(nt);
        if (surf?.kind === 'floor') {
          floorCounts.set(surf.tile, (floorCounts.get(surf.tile) ?? 0) + 1);
        } else if (surf?.kind === 'ground') {
          groundCounts.set(surf.tile, (groundCounts.get(surf.tile) ?? 0) + 1);
        }
      }
    }
  }

  if (zoneKind === 'dungeon') {
    const stoneScore = floorCounts.get('stone_floor') ?? 0;
    const ruinScore = floorCounts.get('ruin_floor') ?? 0;
    if (stoneScore > ruinScore) return 'stone_floor';
    return 'ruin_floor';
  }

  if (zoneKind === 'interior') {
    const woodScore = floorCounts.get('wood_floor') ?? 0;
    const stoneScore = floorCounts.get('stone_floor') ?? 0;
    if (stoneScore > woodScore || (stoneScore > 0 && hasStoneWall && woodScore === 0)) {
      return 'stone_floor';
    }
    if (woodScore > 0) return 'wood_floor';
    if (hasStoneWall && !hasWoodWall) return 'stone_floor';
    return fallback === 'stone_floor' ? 'stone_floor' : 'wood_floor';
  }

  // Overworld: respect built interior floors (e.g., player-built wood_floor/stone_floor houses)
  const interiorFloors: TileType[] = ['wood_floor', 'stone_floor', 'ruin_floor'];
  let bestFloor: TileType | null = null;
  let bestScore = 0;
  for (const ft of interiorFloors) {
    const sc = floorCounts.get(ft) ?? 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestFloor = ft;
    }
  }

  const groundTypes: TileType[] = [
    'grass',
    'wildflower_turf',
    'cobble_path',
    'dirt_path',
    'stone_ground',
    'forest_floor',
    'marsh',
    'snow_ground',
    'snow_path',
    'frost_marsh',
    'alpine_slate',
    'moss_stone',
    'peat_bog',
    'amber_turf',
    'limestone_ground',
    'ash_sand',
    'basalt_ground',
  ];
  let bestGround: TileType | null = null;
  let bestGroundScore = 0;
  for (const gt of groundTypes) {
    const sc = groundCounts.get(gt) ?? 0;
    if (sc > bestGroundScore) {
      bestGroundScore = sc;
      bestGround = gt;
    }
  }

  if (
    bestFloor &&
    (bestScore >= 3 ||
      (bestScore >= 1 && bestGroundScore === 0) ||
      (bestScore >= 2 && hasAnyWall && bestScore >= bestGroundScore))
  ) {
    return bestFloor;
  }
  if (bestGround && bestGroundScore > 0) return bestGround;
  if (bestFloor && bestScore >= 1) return bestFloor;
  return hasAnyWall ? fallback : 'grass';
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  tx: number,
  ty: number,
  px: number,
  py: number,
  time: number,
  getTile: (tx: number, ty: number) => TileType,
  zoneKind?: 'overworld' | 'interior' | 'dungeon'
) {
  const staticCanvas = getStaticTileCanvas(tile, tx, ty);
  if (staticCanvas) {
    const furnitureFloor = FURNITURE_FLOOR_DEFAULT[tile];
    if (furnitureFloor) {
      const underTile = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, furnitureFloor);
      const bg = getStaticTileCanvas(underTile, tx, ty);
      if (bg) ctx.drawImage(bg, px, py);
    }
    ctx.drawImage(staticCanvas, px, py);
    if ((tile === 'wood_wall' || tile === 'stone_wall' || tile === 'brick_wall') && getTile(tx, ty + 1) !== tile) {
      ctx.fillStyle = tile === 'wood_wall' ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.42)';
      ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 5);
    }
    return;
  }

  // Dynamic / Neighbor-Aware / Animated 1px Detail Tiles
  if (tile === 'deep_ocean') {
    const base = getCachedTileVariant('deep_ocean_base', (p, cctx) => {
      cctx.fillStyle = '#091f34';
      cctx.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 4) {
          if ((x + y) % 6 === 0) p(x, y, '#0c2944');
        }
      }
    });
    ctx.drawImage(base, px, py);
    const swell = Math.sin(time * 1.9 + tx * 0.55 + ty * 0.4);
    const sShift = Math.round(swell * 2.5);
    ctx.fillStyle = swell > 0.1 ? '#184b70' : '#0f3452';
    ctx.fillRect(px + 3, py + 8 + sShift, 11, 2);
    ctx.fillRect(px + 16, py + 22 - sShift, 11, 2);
    if (swell > 0.58) {
      ctx.fillStyle = '#6fb2d9';
      ctx.fillRect(px + 7 + (sShift > 0 ? 2 : 0), py + 8 + sShift, 4, 1);
    }
  } else if (tile === 'water') {
    const base = getCachedTileVariant('water_base', (p, cctx) => {
      cctx.fillStyle = '#132738';
      cctx.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 3) {
          if ((x + y) % 5 === 0) p(x, y, '#173147');
        }
      }
    });
    ctx.drawImage(base, px, py);
    const wave = Math.sin(time * 2.4 + tx * 0.8 + ty * 0.6);
    const wShift = Math.round(wave * 2);
    ctx.fillStyle = wave > 0.15 ? '#2b587a' : '#1b3b54';
    ctx.fillRect(px + 4, py + 7 + wShift, 9, 1);
    ctx.fillRect(px + 17, py + 21 - wShift, 8, 1);
    ctx.fillStyle = '#4888b3';
    ctx.fillRect(px + 6 + (wShift > 0 ? 2 : 0), py + 7 + wShift, 3, 1);
    ctx.fillRect(px + 19, py + 21 - wShift, 2, 1);
  } else if (tile === 'irrigated_trench') {
    const base = getCachedTileVariant('irrigated_base', (p, cctx) => {
      cctx.fillStyle = '#2e2017';
      cctx.fillRect(0, 0, 32, 32);
      for (let x = 0; x < 32; x++) {
        p(x, 1, '#473123');
        p(x, 30, '#473123');
      }
      cctx.fillStyle = '#173852';
      cctx.fillRect(2, 3, 28, 26);
    });
    ctx.drawImage(base, px, py);
    const ripple = Math.sin(time * 3.1 + tx + ty);
    ctx.fillStyle = ripple > 0 ? '#4d92bd' : '#26587a';
    ctx.fillRect(px + 6, py + 10 + Math.round(ripple * 1.5), 10, 1);
    ctx.fillRect(px + 15, py + 20 - Math.round(ripple * 1.5), 8, 1);
    ctx.fillStyle = '#85c7ed';
    ctx.fillRect(px + 9, py + 10 + Math.round(ripple * 1.5), 3, 1);
  } else if (tile === 'wood_palisade') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const palisadeOvl = getCachedTileVariant('wood_palisade_ovl', (p, cctx) => {
      // Mounded soil & shadow at base
      cctx.fillStyle = 'rgba(0,0,0,0.32)';
      cctx.fillRect(0, 28, 32, 4);
      // 4 upright sharpened logs
      const logs = [
        { x0: 0, w: 8, hOff: 1 },
        { x0: 8, w: 8, hOff: 0 },
        { x0: 16, w: 8, hOff: 2 },
        { x0: 24, w: 8, hOff: 0 },
      ];
      for (const log of logs) {
        const tipY = log.hOff;
        // Sharpened conical stake point (pale freshly hewn heartwood)
        for (let dy = 0; dy < 7; dy++) {
          const inset = Math.max(0, Math.floor((6 - dy) * 0.55));
          const sx = log.x0 + inset;
          const ex = log.x0 + log.w - inset;
          for (let x = sx; x < ex; x++) {
            const isEdge = x === sx || x === ex - 1;
            const col = isEdge
              ? '#59341d'
              : x < log.x0 + Math.floor(log.w / 2)
                ? '#e6c28a'
                : '#c4965c';
            p(x, tipY + dy, col);
          }
        }
        // Cylindrical upright log shaft with vertical bark shading
        for (let y = tipY + 7; y < 29; y++) {
          for (let dx = 0; dx < log.w; dx++) {
            const x = log.x0 + dx;
            let col = '#693e22';
            if (dx === 0 || dx === log.w - 1) col = '#29170d';
            else if (dx === 1 || dx === 2) col = '#8c5530';
            else if (dx === 3) col = '#784626';
            else if (dx >= log.w - 2) col = '#4a2a16';
            if ((y + dx * 3) % 9 === 0 && dx > 1 && dx < log.w - 2) col = '#4f2d18';
            p(x, y, col);
          }
        }
      }
      // Horizontal lashed binding rail across all upright logs
      for (let x = 0; x < 32; x++) {
        p(x, 14, '#24140c');
        p(x, 15, '#ab6d3f');
        p(x, 16, '#824e2b');
        p(x, 17, '#3b2112');
        p(x, 24, '#3b2112');
        p(x, 25, '#8a522e');
        p(x, 26, '#24140c');
      }
      // Hemp/rawhide lashing knots binding each log
      for (const lx of [3, 11, 19, 27]) {
        p(lx, 14, '#bfa373');
        p(lx + 1, 15, '#9e8256');
        p(lx, 16, '#bfa373');
        p(lx + 1, 17, '#755e3b');
      }
      // Earth berm around base
      for (let x = 0; x < 32; x++) {
        p(x, 28, x % 3 === 0 ? '#3a2b1d' : '#4f3a27');
        p(x, 29, '#2b2016');
      }
    });
    ctx.drawImage(palisadeOvl, px, py);
    if (getTile(tx, ty + 1) !== 'wood_palisade') {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 4);
    }
  } else if (tile === 'campfire') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const campBase = getCachedTileVariant('campfire_ovl', (p, cctx) => {
      // Soft ground shadow & charred ash circle
      cctx.fillStyle = 'rgba(0,0,0,0.32)';
      cctx.beginPath();
      cctx.arc(16, 18, 12, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = '#1c1817';
      cctx.beginPath();
      cctx.arc(16, 17, 9, 0, Math.PI * 2);
      cctx.fill();
      // Stone fire ring
      const stones: Array<[number, number]> = [
        [10, 10], [16, 8], [22, 10],
        [7, 16], [24, 16],
        [9, 23], [15, 25], [22, 23],
      ];
      for (const [sx, sy] of stones) {
        cctx.fillStyle = '#393d4a';
        cctx.fillRect(sx - 2, sy - 2, 4, 4);
        p(sx - 1, sy - 1, '#858ba3');
        p(sx, sy - 1, '#686d80');
        p(sx + 1, sy, '#4b4f5e');
      }
      // Crossed firewood logs
      for (let i = -5; i <= 5; i++) {
        const lx1 = 16 + i;
        const ly1 = 17 + Math.round(i * 0.45);
        p(lx1, ly1, Math.abs(i) < 3 ? '#29170d' : '#7d4a29');
        p(lx1, ly1 + 1, Math.abs(i) < 3 ? '#1a0e08' : '#543019');
        const ly2 = 17 - Math.round(i * 0.45);
        p(lx1, ly2, Math.abs(i) < 3 ? '#29170d' : '#8c552f');
        p(lx1, ly2 + 1, Math.abs(i) < 3 ? '#1a0e08' : '#5e351c');
      }
    });
    ctx.drawImage(campBase, px, py);
    // Animated ember bed & licking flames
    const flicker = Math.sin(time * 11 + tx * 2.7 + ty * 1.9);
    const sway = Math.round(Math.cos(time * 8 + tx) * 1.2);
    ctx.fillStyle = '#b82e24';
    ctx.fillRect(px + 11, py + 14, 10, 6);
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 12, py + 10 + Math.round(flicker * 1.2), 8, 9);
    ctx.fillStyle = '#f29d38';
    ctx.fillRect(px + 13 + sway, py + 8 + Math.round(flicker * 0.8), 6, 8);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(px + 14, py + 11, 4, 5);
    // Rising tiny ember sparks
    const sparkY = ((time * 14 + tx * 5 + ty * 3) % 9);
    ctx.fillStyle = '#ffd56b';
    ctx.fillRect(px + 14 + sway, py + 12 - Math.round(sparkY), 1, 1);
    ctx.fillRect(px + 18 - sway, py + 14 - Math.round((sparkY + 4) % 9), 1, 1);
  } else if (tile === 'wood_fence') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const conn = (nt: TileType) =>
      nt === 'wood_fence' || nt === 'pen_gate' || nt === 'wood_wall' || nt === 'wood_palisade';
    const hasL = conn(getTile(tx - 1, ty));
    const hasR = conn(getTile(tx + 1, ty));
    const hasU = conn(getTile(tx, ty - 1));
    const hasD = conn(getTile(tx, ty + 1));

    const drawHBar = (sx: number, w: number) => {
      ctx.fillStyle = '#8a522e';
      ctx.fillRect(sx, py + 10, w, 3);
      ctx.fillRect(sx, py + 19, w, 3);
      ctx.fillStyle = '#ab6d3f';
      ctx.fillRect(sx, py + 10, w, 1);
      ctx.fillRect(sx, py + 19, w, 1);
      ctx.fillStyle = '#3b2112';
      ctx.fillRect(sx, py + 13, w, 1);
      ctx.fillRect(sx, py + 22, w, 1);
    };
    if (hasL) drawHBar(px, 16);
    if (hasR) drawHBar(px + 16, 16);
    if (!hasL && !hasR && !hasU && !hasD) drawHBar(px + 3, TILE_SIZE - 6);
    if (hasU) {
      ctx.fillStyle = '#693c21';
      ctx.fillRect(px + 14, py, 4, 16);
      ctx.fillStyle = '#9c6137';
      ctx.fillRect(px + 15, py, 1, 16);
    }
    if (hasD) {
      ctx.fillStyle = '#693c21';
      ctx.fillRect(px + 14, py + 16, 4, 16);
      ctx.fillStyle = '#9c6137';
      ctx.fillRect(px + 15, py + 16, 1, 16);
    }
    // Mortised oak center post + cap highlight
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(px + 11, py + 25, 10, 3);
    ctx.fillStyle = '#3b2112';
    ctx.fillRect(px + 12, py + 5, 8, 22);
    ctx.fillStyle = '#754627';
    ctx.fillRect(px + 13, py + 6, 6, 19);
    ctx.fillStyle = '#b06f43';
    ctx.fillRect(px + 13, py + 6, 6, 3);
    ctx.fillStyle = '#5e351c';
    ctx.fillRect(px + 17, py + 9, 2, 16);
  } else if (tile === 'torch_post') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(px + 11, py + 26, 10, 3);
    ctx.fillStyle = '#3b2112';
    ctx.fillRect(px + 13, py + 12, 6, 16);
    ctx.fillStyle = '#754627';
    ctx.fillRect(px + 14, py + 13, 3, 14);
    ctx.fillStyle = '#585c6b';
    ctx.fillRect(px + 12, py + 11, 8, 3);
    const flicker = Math.sin(time * 12 + tx * 3) * 1.4;
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 12, py + 5 + flicker * 0.4, 8, 7);
    ctx.fillStyle = '#f29d38';
    ctx.fillRect(px + 13, py + 6 + flicker * 0.2, 6, 5);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(px + 14, py + 7, 4, 4);
  } else if (tile === 'candelabra') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'wood_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px + 11, py + 25, 10, 3);
    // Brass pedestal & three arms
    ctx.fillStyle = '#8f6922';
    ctx.fillRect(px + 11, py + 24, 10, 3);
    ctx.fillRect(px + 15, py + 12, 2, 13);
    ctx.fillRect(px + 9, py + 13, 14, 2);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(px + 15, py + 11, 2, 13);
    ctx.fillRect(px + 9, py + 13, 14, 1);
    // Wax candles & flickering flames
    for (const [cxOff, cyOff] of [[9, 9], [15, 7], [21, 9]]) {
      ctx.fillStyle = '#efe8d8';
      ctx.fillRect(px + cxOff, py + cyOff, 2, 5);
      const fl = Math.sin(time * 11 + tx * 2 + cxOff) * 0.8;
      ctx.fillStyle = '#f29d38';
      ctx.fillRect(px + cxOff, py + cyOff - 3 + fl * 0.4, 2, 3);
      ctx.fillStyle = '#fff3a1';
      ctx.fillRect(px + cxOff, py + cyOff - 2, 2, 2);
    }
  } else if (tile === 'iron_lantern') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'wood_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(px + 12, py + 25, 8, 3);
    // Wrought-iron post & hooked lantern cage
    ctx.fillStyle = '#333845';
    ctx.fillRect(px + 14, py + 19, 4, 8);
    ctx.fillRect(px + 11, py + 7, 10, 13);
    ctx.fillStyle = '#5c6475';
    ctx.fillRect(px + 12, py + 6, 8, 2);
    ctx.fillRect(px + 12, py + 19, 8, 2);
    // Warm amber glass glow
    const fl = Math.sin(time * 9 + tx * 3 + ty) * 0.14 + 0.86;
    ctx.fillStyle = `rgba(242, 157, 56, ${fl})`;
    ctx.fillRect(px + 13, py + 9, 6, 9);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(px + 14, py + 11, 4, 5);
  } else if (tile === 'hearth') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'stone_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const base = getCachedTileVariant('hearth_ovl', (p, cctx) => {
      cctx.fillStyle = '#262830';
      cctx.fillRect(4, 6, 24, 20);
      cctx.fillStyle = '#686d80';
      cctx.fillRect(5, 7, 22, 18);
      cctx.fillStyle = '#1b1410';
      cctx.fillRect(8, 10, 16, 12);
      p(6, 8, '#8c92a6');
      p(25, 8, '#8c92a6');
      p(6, 23, '#454857');
    });
    ctx.drawImage(base, px, py);
    const f = Math.sin(time * 10) * 1.5;
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 9, py + 9 + f * 0.4, 14, 10);
    ctx.fillStyle = '#f29d38';
    ctx.fillRect(px + 11, py + 8 - f * 0.4, 10, 8);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(px + 13, py + 10, 6, 5);
  } else if (tile === 'smelter') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'stone_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const base = getCachedTileVariant('smelter_ovl', (p, cctx) => {
      cctx.fillStyle = '#262830';
      cctx.fillRect(4, 3, 24, 25);
      cctx.fillStyle = '#4e5263';
      cctx.fillRect(5, 4, 22, 23);
      for (let x = 5; x < 27; x++) p(x, 4, '#72788f');
      cctx.fillStyle = '#262830';
      cctx.fillRect(10, 1, 12, 4);
      cctx.fillStyle = '#141013';
      cctx.fillRect(10, 15, 12, 11);
    });
    ctx.drawImage(base, px, py);
    const glow = Math.sin(time * 9) * 0.15 + 0.85;
    ctx.fillStyle = `rgba(242, 157, 56, ${glow})`;
    ctx.fillRect(px + 12, py + 18, 8, 7);
    ctx.fillStyle = '#fff3a1';
    ctx.fillRect(px + 14, py + 20, 4, 3);
  } else if (tile === 'bakery_oven') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'stone_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const base = getCachedTileVariant('bakery_oven_ovl', (p, cctx) => {
      // Chimney flue at top back
      cctx.fillStyle = '#262830';
      cctx.fillRect(19, 1, 7, 7);
      cctx.fillStyle = '#4e5263';
      cctx.fillRect(20, 2, 5, 5);
      p(20, 2, '#72788f');
      // Stone hearth foundation & protruding baking sill
      cctx.fillStyle = '#2e313d';
      cctx.fillRect(4, 15, 24, 14);
      cctx.fillStyle = '#4e5263';
      cctx.fillRect(5, 16, 22, 12);
      cctx.fillStyle = '#6c7287';
      cctx.fillRect(5, 23, 22, 4);
      for (let x = 6; x < 26; x += 4) p(x, 25, '#3b3e4b');
      // Domed terracotta brick oven chamber
      cctx.fillStyle = '#4a2117';
      cctx.fillRect(5, 8, 22, 11);
      cctx.fillRect(7, 5, 18, 4);
      cctx.fillRect(10, 3, 12, 3);
      cctx.fillStyle = '#9e472c';
      cctx.fillRect(6, 9, 20, 10);
      cctx.fillRect(8, 6, 16, 4);
      cctx.fillRect(11, 4, 10, 3);
      // Warm clay brick courses & dome highlights
      for (let x = 11; x < 21; x++) p(x, 5, '#c96f4b');
      for (let x = 8; x < 24; x += 3) p(x, 8, '#c96f4b');
      for (let x = 7; x < 25; x += 4) p(x, 11, '#7a311e');
      for (let x = 6; x < 26; x += 4) p(x, 14, '#7a311e');
      // Arched oven mouth
      cctx.fillStyle = '#141013';
      cctx.fillRect(10, 15, 12, 9);
      cctx.fillRect(12, 13, 8, 2);
      // Stone arch voussoirs around mouth
      p(10, 14, '#8d93a8');
      p(11, 13, '#8d93a8');
      p(14, 12, '#8d93a8');
      p(17, 12, '#8d93a8');
      p(20, 13, '#8d93a8');
      p(21, 14, '#8d93a8');
      // Leaning wooden baker's peel on the left side
      cctx.fillStyle = '#6b4226';
      cctx.fillRect(2, 10, 2, 16);
      cctx.fillStyle = '#cfa16b';
      cctx.fillRect(1, 22, 4, 6);
    });
    ctx.drawImage(base, px, py);
    const flicker = Math.sin(time * 8.5 + tx * 1.7 + ty) * 0.14 + 0.86;
    ctx.fillStyle = `rgba(242, 132, 44, ${flicker})`;
    ctx.fillRect(px + 12, py + 17, 8, 6);
    ctx.fillStyle = '#ffd56b';
    ctx.fillRect(px + 13, py + 19, 6, 4);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(px + 15, py + 20, 2, 2);
  } else if (tile === 'mill') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'stone_floor');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    const base = getCachedTileVariant('mill_ovl', (p, cctx) => {
      cctx.fillStyle = '#472c18';
      cctx.fillRect(3, 4, 26, 24);
      cctx.fillStyle = '#d6cfb8';
      cctx.beginPath();
      cctx.arc(16, 16, 12.5, 0, Math.PI * 2);
      cctx.fill();
      cctx.fillStyle = '#454857';
      cctx.beginPath();
      cctx.arc(16, 16, 11, 0, Math.PI * 2);
      cctx.fill();
      p(16, 4, '#ffffff');
    });
    ctx.drawImage(base, px, py);
    ctx.save();
    ctx.translate(px + 16, py + 16);
    ctx.rotate(time * 0.95);
    ctx.fillStyle = '#767185';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#313440';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.fillStyle = '#8a522e';
    ctx.fillRect(5, -2, 6, 4);
    ctx.fillStyle = '#262129';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.fillStyle = '#cfa16b';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  } else if (tile === 'dungeon_entrance') {
    const southTile = getTile(tx, ty + 1);
    const westTile = getTile(tx - 1, ty);
    const eastTile = getTile(tx + 1, ty);
    const isMineShaft =
      southTile !== 'ruin_floor' &&
      (southTile === 'cobble_path' ||
        southTile === 'stone_floor' ||
        westTile === 'stone_floor' ||
        eastTile === 'stone_floor');
    if (isMineShaft) {
      const mineBase = getCachedTileVariant('mine_shaft_ent_base', (p, cctx) => {
        drawGroundBase(p, cctx, 'stone', 1);
        cctx.fillStyle = '#474b59';
        cctx.fillRect(2, 2, 28, 28);
        cctx.fillStyle = '#313440';
        cctx.fillRect(4, 5, 24, 24);
        // Timber shoring frame
        cctx.fillStyle = '#59331e';
        cctx.fillRect(5, 4, 22, 5);
        cctx.fillRect(5, 8, 4, 22);
        cctx.fillRect(23, 8, 4, 22);
        cctx.fillStyle = '#8a522e';
        cctx.fillRect(6, 5, 20, 3);
        // Dark shaft interior + iron rails
        cctx.fillStyle = '#0c0b10';
        cctx.fillRect(9, 9, 14, 21);
        cctx.fillStyle = '#686d80';
        cctx.fillRect(11, 20, 2, 12);
        cctx.fillRect(19, 20, 2, 12);
        cctx.fillStyle = '#472c18';
        for (let ry = 21; ry < 31; ry += 3) {
          cctx.fillRect(10, ry, 12, 1);
        }
      });
      ctx.drawImage(mineBase, px, py);
      const glow = 0.55 + Math.sin(time * 6 + tx) * 0.18;
      ctx.fillStyle = `rgba(247, 214, 109, ${glow})`;
      ctx.fillRect(px + 6, py + 7, 3, 4);
    } else {
      const base = getCachedTileVariant('dungeon_ent_base', (p, cctx) => {
        drawGroundBase(p, cctx, 'ruin', 1);
        cctx.fillStyle = '#3b3e4a';
        cctx.fillRect(2, 2, 28, 26);
        for (let x = 2; x < 30; x++) p(x, 2, '#686d80');
        cctx.fillStyle = '#6b3e82';
        cctx.fillRect(6, 4, 20, 4);
        cctx.fillStyle = '#09070d';
        cctx.fillRect(7, 8, 18, 20);
        p(4, 12, '#3d6342');
        p(27, 15, '#3d6342');
      });
      ctx.drawImage(base, px, py);
      const pulse = 0.45 + Math.sin(time * 3.5 + tx) * 0.2;
      ctx.fillStyle = `rgba(182, 120, 219, ${pulse})`;
      ctx.fillRect(px + 10, py + 12, 12, 12);
      ctx.fillStyle = '#e5b8ff';
      ctx.fillRect(px + 15, py + 16 + Math.round(Math.sin(time * 4) * 2), 2, 2);
    }
  } else if (tile === 'stronghold_banner') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    // Stone plinth & iron-banded pole
    ctx.fillStyle = '#313440';
    ctx.fillRect(px + 7, py + 23, 18, 7);
    ctx.fillStyle = '#686d80';
    ctx.fillRect(px + 9, py + 21, 14, 4);
    ctx.fillStyle = '#8e94a8';
    ctx.fillRect(px + 9, py + 21, 14, 1);
    ctx.fillStyle = '#59331e';
    ctx.fillRect(px + 14, py + 4, 3, 20);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 14, py + 1, 3, 3);
    ctx.fillRect(px + 15, py, 1, 2);
    // Billowing crimson heraldic cloth with 1px fold highlight
    const sway = Math.sin(time * 4.2 + tx * 0.9 + ty * 0.5) * 1.2;
    const sy = Math.round(sway * 0.4);
    ctx.fillStyle = '#731616';
    ctx.fillRect(px + 17, py + 5, 11, 12);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(px + 17, py + 5 + sy, 10, 10);
    ctx.fillStyle = '#e85858';
    ctx.fillRect(px + 17, py + 5 + sy, 9, 1);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 20, py + 7 + sy, 4, 4);
    ctx.fillStyle = '#731616';
    ctx.fillRect(px + 17, py + 16, 4, 3);
    ctx.fillRect(px + 23, py + 16, 4, 3);
  } else if (tile === 'town_gate') {
    const bg = getStaticTileCanvas('cobble_path', tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    // Flanking stone pillars & timber gate lintel
    ctx.fillStyle = '#24262e';
    ctx.fillRect(px, py, 6, TILE_SIZE);
    ctx.fillRect(px + TILE_SIZE - 6, py, 6, TILE_SIZE);
    ctx.fillStyle = '#5c6070';
    ctx.fillRect(px + 1, py + 2, 4, TILE_SIZE - 4);
    ctx.fillRect(px + TILE_SIZE - 5, py + 2, 4, TILE_SIZE - 4);
    ctx.fillStyle = '#473023';
    ctx.fillRect(px, py + 1, TILE_SIZE, 7);
    ctx.fillStyle = '#8a522e';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 4);
    ctx.fillStyle = '#858aa1';
    for (let sx = 7; sx <= 23; sx += 4) {
      ctx.fillRect(px + sx, py + 7, 2, 3);
    }
    const gateFlicker = 0.78 + Math.sin(time * 9 + tx * 2 + ty) * 0.18;
    ctx.fillStyle = `rgba(247, 214, 109, ${gateFlicker})`;
    ctx.fillRect(px + 14, py + 4, 4, 4);
  } else if (tile === 'profession_sign') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'grass');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    // Ground shadow & stone plinth
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(px + 9, py + 25, 14, 4);
    ctx.fillStyle = '#474c5e';
    ctx.fillRect(px + 12, py + 25, 8, 4);
    // Timber post + wrought-iron crossbar bracket
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(px + 14, py + 15, 4, 12);
    ctx.fillStyle = '#694227';
    ctx.fillRect(px + 15, py + 16, 2, 10);
    ctx.fillStyle = '#2d313d';
    ctx.fillRect(px + 4, py + 3, 24, 2);
    ctx.fillRect(px + 5, py + 5, 2, 2);
    ctx.fillRect(px + 25, py + 5, 2, 2);
    // Framed parchment/oak guild board
    ctx.fillStyle = '#4f2c17';
    ctx.fillRect(px + 4, py + 5, 24, 14);
    ctx.fillStyle = '#d9b47c';
    ctx.fillRect(px + 5, py + 6, 22, 12);
    const hash = Math.abs(tx * 7 + ty * 13) % 4;
    ctx.fillStyle =
      hash === 0 ? '#a82924' : hash === 1 ? '#295b96' : hash === 2 ? '#b86814' : '#29704c';
    ctx.fillRect(px + 6, py + 7, 20, 3);
    ctx.fillStyle = '#24140c';
    ctx.fillRect(px + 8, py + 12, 16, 1.5);
    ctx.fillRect(px + 9, py + 15, 12, 1.5);
    // Brass corner rivets
    ctx.fillStyle = '#f0c659';
    ctx.fillRect(px + 5, py + 6, 1, 1);
    ctx.fillRect(px + 26, py + 6, 1, 1);
  } else if (tile === 'region_gate') {
    const under = resolveUnderlyingFloor(tx, ty, getTile, zoneKind, 'cobble_path');
    const bg = getStaticTileCanvas(under, tx, ty);
    if (bg) ctx.drawImage(bg, px, py);
    // Runic stone waystone archway
    ctx.fillStyle = '#181a24';
    ctx.fillRect(px + 4, py + 2, 24, 28);
    ctx.fillStyle = '#555c70';
    ctx.fillRect(px + 5, py + 3, 22, 26);
    ctx.fillStyle = '#7e88a3';
    ctx.fillRect(px + 6, py + 3, 20, 4);
    ctx.fillStyle = '#323645';
    ctx.fillRect(px + 9, py + 9, 14, 20);
    // Swirling arcane portal shimmer
    const pulse = 0.58 + 0.32 * Math.sin(time * 4.2 + tx + ty);
    ctx.fillStyle = `rgba(74, 200, 238, ${pulse.toFixed(2)})`;
    ctx.fillRect(px + 10, py + 10, 12, 18);
    ctx.fillStyle = '#d4f7ff';
    const shimmerY = py + 12 + Math.round((Math.sin(time * 6) + 1) * 5);
    ctx.fillRect(px + 12, shimmerY, 8, 2);
  }
}

const STRUCTURE_DAMAGE_EXEMPT = new Set<TileType>([
  'grass',
  'wildflower_turf',
  'forest_floor',
  'stone_ground',
  'ruin_floor',
  'marsh',
  'water',
  'deep_ocean',
  'dock_plank',
  'dirt_path',
  'cobble_path',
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
  'region_gate',
  'tilled_soil',
  'irrigated_trench',
  'trench',
  'wood_floor',
  'stone_floor',
  'dungeon_entrance',
  'hearth',
]);

function drawStructureDamageOverlay(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  px: number,
  py: number,
  hp: number,
  maxHp: number,
  tx: number,
  ty: number
) {
  if (STRUCTURE_DAMAGE_EXEMPT.has(tile) || maxHp <= 0 || maxHp >= 9000 || hp >= maxHp) return;
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const seed = Math.abs(Math.imul(tx + 97, 73856093) ^ Math.imul(ty + 53, 19349663));
  const ox = seed % 5;
  const oy = (seed >> 3) % 5;

  const isWood =
    tile === 'wood_wall' ||
    tile === 'wood_palisade' ||
    tile === 'wood_roof' ||
    tile === 'wood_fence' ||
    tile === 'pen_gate' ||
    tile === 'gate_closed' ||
    tile === 'gate_open' ||
    tile === 'door' ||
    tile === 'wood_bridge' ||
    tile === 'torch_post' ||
    tile === 'campfire' ||
    tile === 'bed' ||
    tile === 'bedroll' ||
    tile === 'wood_table' ||
    tile === 'chest' ||
    tile === 'beast_groomer' ||
    tile === 'deed_sign' ||
    tile === 'profession_sign' ||
    tile === 'stairs_up' ||
    tile === 'oak_bench' ||
    tile === 'bookshelf' ||
    tile === 'salting_barrel' ||
    tile === 'smoke_rack' ||
    tile === 'drying_rack' ||
    tile === 'market_stall' ||
    tile === 'weapon_rack' ||
    tile === 'carpenter_bench' ||
    tile === 'tanning_vat' ||
    tile === 'woven_rug' ||
    tile === 'rush_mat' ||
    tile === 'pelt_mat' ||
    tile === 'grain_sacks' ||
    tile === 'butcher_block' ||
    tile === 'raven_coop' ||
    tile === 'loom_bench' ||
    tile === 'brewing_vat' ||
    tile === 'apiary' ||
    tile === 'oak_stool' ||
    tile === 'cupboard';

  const crackDark = isWood ? '#1f1008' : '#101218';
  const chipHi = isWood ? '#c99761' : tile === 'brick_wall' ? '#c25b3c' : '#7c8399';
  const deepGap = isWood ? '#140a05' : '#090a0f';

  // Tier 1 (< 88% HP): hairline cracks & chipped splinters
  if (ratio < 0.88) {
    ctx.fillStyle = crackDark;
    const x1 = px + 6 + ox;
    const y1 = py + 6 + oy;
    ctx.fillRect(x1, y1, 2, 3);
    ctx.fillRect(x1 + 1, y1 + 3, 2, 3);
    ctx.fillRect(x1 + 2, y1 + 6, 2, 2);
    ctx.fillStyle = chipHi;
    ctx.fillRect(x1 + 2, y1 + 1, 1, 2);
    ctx.fillRect(x1 - 1, y1 + 4, 1, 2);
  }

  // Tier 2 (< 60% HP): second wide fracture + missing chunks / scorch marks
  if (ratio < 0.6) {
    ctx.fillStyle = crackDark;
    const x2 = px + 18 + (ox % 4);
    const y2 = py + 11 + (oy % 4);
    ctx.fillRect(x2, y2, 3, 3);
    ctx.fillRect(x2 - 2, y2 + 3, 3, 3);
    ctx.fillRect(x2 - 4, y2 + 6, 3, 3);
    ctx.fillRect(px + 9 + oy, py + 20, 6, 2);
    ctx.fillStyle = chipHi;
    ctx.fillRect(x2 + 2, y2 + 2, 2, 1);
    ctx.fillRect(px + 10 + oy, py + 19, 3, 1);
    ctx.fillStyle = 'rgba(18, 12, 10, 0.35)';
    ctx.fillRect(px + 5, py + 15, 7, 5);
  }

  // Tier 3 (< 32% HP): severe breach holes, jagged broken timbers/masonry
  if (ratio < 0.32) {
    ctx.fillStyle = deepGap;
    ctx.fillRect(px + 10 + (ox % 3), py + 9 + (oy % 3), 7, 6);
    ctx.fillRect(px + 13, py + 15, 8, 5);
    ctx.fillStyle = crackDark;
    ctx.fillRect(px + 4, py + 22, 9, 3);
    ctx.fillRect(px + 21, py + 5, 5, 6);
    ctx.fillStyle = chipHi;
    ctx.fillRect(px + 9 + (ox % 3), py + 9 + (oy % 3), 1, 4);
    ctx.fillRect(px + 17 + (ox % 3), py + 11 + (oy % 3), 1, 4);
  }

  // Compact structure HP bar
  const barW = 24;
  const filledW = Math.max(1, Math.round(barW * ratio));
  ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
  ctx.fillRect(px + 4, py + 1, barW, 3);
  ctx.fillStyle = ratio < 0.34 ? '#e05545' : ratio < 0.68 ? '#f29d38' : '#74c97d';
  ctx.fillRect(px + 4, py + 1, filledW, 2);
}

function drawCrop(ctx: CanvasRenderingContext2D, crop: CropPlot, px: number, py: number) {
  if (crop.watered) {
    ctx.fillStyle = 'rgba(42, 76, 98, 0.35)';
    ctx.fillRect(px + 2, py + 2, 28, 28);
    ctx.fillStyle = 'rgba(99, 166, 201, 0.45)';
    ctx.fillRect(px + 4, py + 27, 24, 1);
  }

  if (crop.stage <= 0) {
    const seedColor =
      crop.type === 'wheat'
        ? '#d9b56a'
        : crop.type === 'barley'
          ? '#e0bd63'
          : crop.type === 'hops'
            ? '#74b852'
            : crop.type === 'chamomile'
              ? '#f7f3dc'
        : crop.type === 'sunroot'
          ? '#f0a64d'
          : crop.type === 'nightshade'
            ? '#9a6bc7'
            : crop.type === 'flax'
              ? '#78b4db'
              : crop.type === 'cabbage'
                ? '#74c97d'
                : crop.type === 'garlic'
                  ? '#efe8db'
                  : crop.type === 'poppy'
                    ? '#e05545'
                    : crop.type === 'mandrake'
                      ? '#b882eb'
                      : '#8c6239';
    ctx.fillStyle = '#29150a';
    ctx.fillRect(px + 6, py + 11, 5, 3);
    ctx.fillRect(px + 20, py + 11, 5, 3);
    ctx.fillRect(px + 13, py + 20, 5, 3);
    ctx.fillStyle = seedColor;
    ctx.fillRect(px + 7, py + 11, 2, 2);
    ctx.fillRect(px + 21, py + 11, 2, 2);
    ctx.fillRect(px + 14, py + 20, 2, 2);
    return;
  }

  const stageIdx = Math.min(3, crop.stage);

  // Leafy & bulbous low-profile crops get bespoke pixel silhouettes
  if (crop.type === 'cabbage') {
    const spots = [[8, 12], [20, 12], [14, 21]];
    for (const [cx, cy] of spots) {
      const r = stageIdx === 1 ? 3 : stageIdx === 2 ? 4 : 5;
      ctx.fillStyle = '#265c34';
      ctx.fillRect(px + cx - r, py + cy - r + 1, r * 2, r * 2 - 1);
      ctx.fillStyle = stageIdx === 3 ? '#54a35c' : '#438a4d';
      ctx.fillRect(px + cx - r + 1, py + cy - r + 1, Math.max(2, r * 2 - 2), Math.max(2, r * 2 - 2));
      if (stageIdx >= 2) {
        ctx.fillStyle = '#96d984';
        ctx.fillRect(px + cx - 1, py + cy - 1, 3, 2);
      }
    }
    return;
  }

  if (crop.type === 'garlic') {
    const spots = [8, 16, 24];
    for (let i = 0; i < spots.length; i++) {
      const gx = px + spots[i];
      const gy = py + (i === 1 ? 23 : 19);
      const h = stageIdx === 1 ? 5 : stageIdx === 2 ? 9 : 12;
      ctx.fillStyle = '#4e8242';
      ctx.fillRect(gx - 1, gy - h, 2, h);
      ctx.fillRect(gx + 1, gy - Math.floor(h * 0.7), 1, Math.floor(h * 0.7));
      if (stageIdx >= 2) {
        ctx.fillStyle = stageIdx === 3 ? '#efe8db' : '#cbbba3';
        ctx.fillRect(gx - 2, gy - 3, 4, 4);
      }
    }
    return;
  }

  if (crop.type === 'chamomile') {
    const spots = [[9, 13], [22, 12], [15, 22]];
    for (const [cx, cy] of spots) {
      ctx.fillStyle = '#477a42';
      ctx.fillRect(px + cx - 1, py + cy - 4, 2, 6);
      ctx.fillRect(px + cx - 3, py + cy, 6, 2);
      if (stageIdx >= 2) {
        ctx.fillStyle = '#f5f2e6';
        ctx.fillRect(px + cx - 3, py + cy - 6, 6, 4);
        ctx.fillStyle = '#f2c335';
        ctx.fillRect(px + cx - 1, py + cy - 5, 2, 2);
      }
    }
    return;
  }

  const stalkColors: Record<string, string[]> = {
    wheat: ['#6b8e3e', '#99b84f', '#cfa16b', '#f2cf66'],
    barley: ['#749642', '#a8b553', '#cfa759', '#e3bf59'],
    hops: ['#447338', '#569142', '#70ab49', '#8ed156'],
    sunroot: ['#567d46', '#7ba644', '#d99a26', '#f7d66d'],
    nightshade: ['#384f3a', '#4a3d66', '#6b3e82', '#b678db'],
    flax: ['#4f7842', '#649451', '#78ab64', '#63a6c9'],
    ironbark: ['#4a3423', '#5c4128', '#3c613f', '#58825a'],
    poppy: ['#4a6b35', '#5da653', '#b82128', '#f05248'],
    mandrake: ['#385c42', '#477a54', '#59a66b', '#a867e6'],
  };
  const palette = stalkColors[crop.type] ?? stalkColors.wheat;
  const stemColor = stageIdx === 1 ? '#7ba644' : palette[stageIdx];

  const stalks = [7, 15, 23];
  for (let i = 0; i < stalks.length; i++) {
    const sx = px + stalks[i];
    const syBase = py + (i === 1 ? 24 : 23);
    const height = stageIdx === 1 ? 6 : stageIdx === 2 ? 12 : 17;
    ctx.fillStyle =
      stageIdx === 3 && (crop.type === 'wheat' || crop.type === 'barley')
        ? '#9e7933'
        : crop.type === 'hops'
          ? '#694426'
          : '#4a6b35';
    ctx.fillRect(sx, syBase - height, 2, height);
    // Articulated 1px leaves
    ctx.fillStyle = stemColor;
    ctx.fillRect(sx - 2, syBase - Math.floor(height * 0.6), 2, 2);
    ctx.fillRect(sx + 2, syBase - Math.floor(height * 0.45), 2, 2);
    if (stageIdx >= 2) {
      ctx.fillRect(sx - 1, syBase - height - 2, 4, 4);
    }
    if (stageIdx === 3) {
      ctx.fillStyle =
        crop.type === 'nightshade'
          ? '#e5b8ff'
          : crop.type === 'flax'
            ? '#b8e8ff'
            : crop.type === 'poppy'
              ? '#ff6b5c'
              : crop.type === 'mandrake'
                ? '#d9a6ff'
                : crop.type === 'hops'
                  ? '#9ce060'
                  : '#fff2a6';
      ctx.fillRect(sx, syBase - height - 3, 2, 2);
      ctx.fillRect(sx - 1, syBase - height - 1, 1, 1);
      ctx.fillRect(sx + 2, syBase - height - 1, 1, 1);
      if (crop.type === 'poppy') {
        ctx.fillStyle = '#1e1621';
        ctx.fillRect(sx, syBase - height - 1, 2, 1);
      }
    }
  }
}

function isTreeNodeType(type: ResourceNode['type']): boolean {
  return (
    type === 'oak_tree' ||
    type === 'pine_tree' ||
    type === 'ironwood_tree' ||
    type === 'marsh_willow' ||
    type === 'birch_tree' ||
    type === 'frost_cedar' ||
    type === 'cypress_tree' ||
    type === 'maple_tree' ||
    type === 'apple_tree' ||
    type === 'charred_oak'
  );
}

const TREE_SIZE_DIMENSIONS: Record<TreeSizeVariant, { w: number; h: number; trunkH: number; rx: number; ry: number }> = {
  sapling: { w: 32, h: 34, trunkH: 9, rx: 6, ry: 5 },
  standard: { w: 36, h: 44, trunkH: 13, rx: 9, ry: 7 },
  tall: { w: 42, h: 56, trunkH: 18, rx: 11, ry: 9 },
  ancient: { w: 48, h: 68, trunkH: 23, rx: 13, ry: 11 },
};

function getCachedResourceNodeCanvas(
  type: ResourceNode['type'],
  sizeVariant: TreeSizeVariant = 'standard',
  snowy = false
): HTMLCanvasElement {
  const isTree = isTreeNodeType(type);
  const dims = isTree ? TREE_SIZE_DIMENSIONS[sizeVariant] : { w: 32, h: 38, trunkH: 12, rx: 8, ry: 6 };
  const key = isTree ? `node_${type}_${sizeVariant}_${snowy ? 'snow' : 'dry'}` : `node_${type}_${snowy ? 'snow' : 'dry'}`;

  return getCachedNodeArt(key, dims.w, dims.h, (px, ctx) => {
    const rng = makeSeededRng(
      type.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) +
        (sizeVariant === 'sapling' ? 11 : sizeVariant === 'tall' ? 37 : sizeVariant === 'ancient' ? 73 : 19)
    );
    const paintTreeCanopy = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      cDark: string,
      cMid: string,
      cHi: string,
      cOutline: string
    ) => {
      const lobeOffsets = [
        [0, 0, 1.0, 1.0],
        [-rx * 0.42, ry * 0.14, 0.72, 0.74],
        [rx * 0.42, ry * 0.14, 0.72, 0.74],
        [0, -ry * 0.34, 0.76, 0.7],
      ];
      for (let y = cy - ry - 2; y <= cy + ry + 2; y++) {
        for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
          let bestD = 99;
          for (let li = 0; li < lobeOffsets.length; li++) {
            const [ox, oy, sx, sy] = lobeOffsets[li];
            const dLobe = Math.hypot((x - (cx + ox)) / Math.max(2, rx * sx), (y - (cy + oy)) / Math.max(2, ry * sy));
            if (dLobe < bestD) bestD = dLobe;
          }
          const edgeNoise = (rng() - 0.5) * 0.14;
          const d = bestD + edgeNoise;
          if (d <= 1.0) {
            if (snowy && y < cy - ry * 0.16 && d > 0.22 && rng() > 0.2) {
              px(x, y, y < cy - ry * 0.56 ? '#f4f9fd' : '#cbe0ed');
            } else if (d > 0.89) {
              px(x, y, cOutline);
            } else if (y > cy + ry * 0.32 || (d > 0.74 && y > cy)) {
              px(x, y, cDark);
            } else {
              const speckle = rng();
              if (x < cx - 1 && y < cy + 1 && d < 0.74) {
                px(x, y, speckle > 0.28 ? cHi : cMid);
              } else if (speckle > 0.8) {
                px(x, y, cHi);
              } else if (speckle < 0.18) {
                px(x, y, cDark);
              } else {
                px(x, y, cMid);
              }
            }
          }
        }
      }
    };

    if (isTree) {
      const cx = Math.floor(dims.w / 2);
      const groundY = dims.h - 4;
      const shadowRx = Math.round(dims.rx * 1.24);
      // Soft ellipse ground shadow
      for (let y = groundY - 2; y <= groundY + 3; y++) {
        for (let x = cx - shadowRx; x <= cx + shadowRx; x++) {
          const sd = Math.hypot((x - cx) / shadowRx, (y - groundY) / 2.8);
          if (sd <= 1) px(x, y, sd < 0.65 ? 'rgba(0,0,0,0.36)' : 'rgba(0,0,0,0.2)');
        }
      }

      // Regional bark palette
      let barkDark = '#331d12';
      let barkMid = '#5e351e';
      let barkHi = '#854e2e';
      if (type === 'ironwood_tree') {
        barkDark = '#1f191d';
        barkMid = '#3d3136';
        barkHi = '#57464c';
      } else if (type === 'birch_tree') {
        barkDark = '#36322f';
        barkMid = '#dcd6ca';
        barkHi = '#f5f2eb';
      } else if (type === 'charred_oak') {
        barkDark = '#120e0f';
        barkMid = '#241c1d';
        barkHi = '#472a24';
      } else if (type === 'frost_cedar') {
        barkDark = '#292226';
        barkMid = '#4f4347';
        barkHi = '#736569';
      }

      const halfBaseW = sizeVariant === 'ancient' ? 4 : sizeVariant === 'tall' ? 3 : sizeVariant === 'sapling' ? 1 : 2;
      const topTrunkY = groundY - dims.trunkH - Math.round(dims.ry * 0.5);
      for (let y = topTrunkY; y <= groundY; y++) {
        const distFromGround = groundY - y;
        const flare = distFromGround <= 1 ? 2 : distFromGround <= 4 ? 1 : 0;
        const w = halfBaseW + flare;
        for (let x = cx - w; x <= cx + w; x++) {
          // Tapered notch between left/right flared root buttresses right on ground row
          if (distFromGround === 0 && halfBaseW >= 2 && Math.abs(x - cx) <= 1 && rng() > 0.45) continue;
          let col =
            x === cx - w || x === cx + w || y === groundY
              ? barkDark
              : x < cx
                ? (y % 3 === 0 && x === cx - w + 1 ? barkHi : barkMid)
                : (y % 4 === 0 && x === cx + w - 1 ? barkDark : barkMid);
          if (x === cx - Math.max(1, halfBaseW - 1) && y < groundY - 1) col = barkHi;
          if (type === 'birch_tree' && (y * 3 + x) % 5 === 0 && x > cx - w && x < cx + w) {
            col = '#2b2724'; // black birch bark lenticels
          } else if (type === 'charred_oak' && y % 5 === 0 && x === cx) {
            col = '#e05b2b'; // glowing ember crack
          } else if (halfBaseW >= 2 && y === topTrunkY + Math.round(dims.trunkH * 0.55) && x === cx) {
            col = barkDark; // bark knot hollow
          }
          px(x, y, col);
        }
      }

      const topY = Math.max(dims.ry + 2, topTrunkY);
      const rx = dims.rx;
      const ry = dims.ry;

      if (type === 'oak_tree') {
        paintTreeCanopy(cx - Math.round(rx * 0.55), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#193622', '#265231', '#3e7d47', '#111a14');
        paintTreeCanopy(cx + Math.round(rx * 0.55), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#193622', '#265231', '#3e7d47', '#111a14');
        paintTreeCanopy(cx, topY - 3, rx, ry, '#1d3d27', '#2f663a', '#4fa156', '#111a14');
      } else if (type === 'apple_tree') {
        paintTreeCanopy(cx - Math.round(rx * 0.48), topY + 2, Math.round(rx * 0.76), Math.round(ry * 0.78), '#1d3b21', '#2f6132', '#4c8f4b', '#121c12');
        paintTreeCanopy(cx + Math.round(rx * 0.48), topY + 2, Math.round(rx * 0.76), Math.round(ry * 0.78), '#1d3b21', '#2f6132', '#4c8f4b', '#121c12');
        paintTreeCanopy(cx, topY - 3, rx, ry, '#234727', '#38753b', '#5da657', '#121c12');
        if (!snowy) {
          for (const [ax, ay] of [[cx - 5, topY - 3], [cx + 4, topY - 1], [cx - 2, topY + 3], [cx + 6, topY - 4]]) {
            px(ax, ay, '#ff8e7a');
            px(ax + 1, ay, '#e03c2f');
            px(ax, ay + 1, '#b8251a');
          }
        }
      } else if (type === 'maple_tree') {
        paintTreeCanopy(cx - Math.round(rx * 0.52), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#5e2316', '#9e3e20', '#d96e32', '#24100c');
        paintTreeCanopy(cx + Math.round(rx * 0.52), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#5e2316', '#9e3e20', '#d96e32', '#24100c');
        paintTreeCanopy(cx, topY - 3, rx, ry, '#6e2816', '#bf4b21', '#eb933b', '#24100c');
      } else if (type === 'birch_tree') {
        paintTreeCanopy(cx - Math.round(rx * 0.4), topY + 2, Math.round(rx * 0.72), Math.round(ry * 0.76), '#355422', '#527d32', '#82ad49', '#1b2614');
        paintTreeCanopy(cx + Math.round(rx * 0.4), topY + 1, Math.round(rx * 0.72), Math.round(ry * 0.76), '#355422', '#527d32', '#82ad49', '#1b2614');
        paintTreeCanopy(cx, topY - 4, Math.round(rx * 0.9), Math.round(ry * 0.9), '#3c5e27', '#618f3b', '#98c456', '#1b2614');
      } else if (type === 'ironwood_tree') {
        paintTreeCanopy(cx - Math.round(rx * 0.52), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#162928', '#224542', '#39736b', '#0d1414');
        paintTreeCanopy(cx + Math.round(rx * 0.52), topY + 2, Math.round(rx * 0.78), Math.round(ry * 0.8), '#162928', '#224542', '#39736b', '#0d1414');
        paintTreeCanopy(cx, topY - 3, rx, ry, '#1a302e', '#2a5752', '#4c8f83', '#0d1414');
      } else if (type === 'charred_oak') {
        paintTreeCanopy(cx - Math.round(rx * 0.45), topY + 3, Math.round(rx * 0.7), Math.round(ry * 0.7), '#211c1d', '#33292a', '#4f3a36', '#0e0b0c');
        paintTreeCanopy(cx + Math.round(rx * 0.45), topY + 3, Math.round(rx * 0.7), Math.round(ry * 0.7), '#211c1d', '#33292a', '#4f3a36', '#0e0b0c');
        paintTreeCanopy(cx, topY - 2, Math.round(rx * 0.85), Math.round(ry * 0.85), '#261e1f', '#3d302f', '#803a26', '#0e0b0c');
      } else if (type === 'marsh_willow' || type === 'cypress_tree') {
        const isCyp = type === 'cypress_tree';
        paintTreeCanopy(cx, topY - 2, rx + 1, ry, isCyp ? '#1d362c' : '#203d2e', isCyp ? '#2d5242' : '#325e46', isCyp ? '#4a7a61' : '#56946b', '#111c16');
        const vineStart = topY + 2;
        const vineEnd = groundY - 4;
        for (let vx = cx - rx + 2; vx <= cx + rx - 2; vx += 3) {
          if (Math.abs(vx - cx) <= 2) continue;
          for (let y = vineStart; y < vineEnd - (Math.abs(vx) % 4); y++) {
            px(vx, y, snowy ? '#cbe0ed' : y % 2 === 0 ? '#4d875e' : '#31593f');
          }
        }
      } else {
        // Tiered conifer: pine_tree or frost_cedar with scalloped bough skirt
        const isFrost = type === 'frost_cedar';
        const tiers = sizeVariant === 'ancient' ? 4 : sizeVariant === 'sapling' ? 2 : 3;
        const tierStep = Math.max(5, Math.round((dims.trunkH + 8) / tiers));
        for (let tier = 0; tier < tiers; tier++) {
          const tTopY = 3 + tier * tierStep;
          const tierH = tierStep + 4;
          const halfW = Math.round(rx * (0.45 + (tier / tiers) * 0.68));
          for (let dy = 0; dy < tierH; dy++) {
            const span = Math.max(1, Math.round((dy / Math.max(1, tierH - 1)) * halfW));
            for (let dx = -span; dx <= span; dx++) {
              const isBottomFringe = dy === tierH - 1 && Math.abs(dx) % 2 === 1 && Math.abs(dx) < span;
              if (isBottomFringe && rng() > 0.4) continue;
              const edge = Math.abs(dx) === span || dy === tierH - 1;
              const frostTip = (snowy || isFrost) && dy <= 2 && rng() > 0.25;
              px(
                cx + dx,
                tTopY + dy,
                frostTip
                  ? '#eef7fc'
                  : edge
                    ? isFrost ? '#112229' : '#0f1c16'
                    : dx < 0
                      ? (dy % 2 === 0 ? (isFrost ? '#488594' : '#3b7358') : (isFrost ? '#3a6f7d' : '#2f5e48'))
                      : (dy === tierH - 2 ? (isFrost ? '#1a3840' : '#132b20') : (isFrost ? '#234a54' : '#1b3b2d'))
              );
            }
          }
        }
      }
      return;
    }

    if (
      type === 'stone_outcrop' ||
      type === 'copper_vein' ||
      type === 'iron_vein' ||
      type === 'silver_vein' ||
      type === 'runestone_vein' ||
      type === 'clay_bank'
    ) {
      const baseC = type === 'clay_bank' ? '#8c4e35' : type === 'silver_vein' ? '#3d4354' : '#4a4e5e';
      const hiC = type === 'clay_bank' ? '#ba6d4e' : type === 'silver_vein' ? '#636c85' : '#6f758c';
      const loC = type === 'clay_bank' ? '#572f1f' : '#2d303b';
      for (let y = 15; y <= 33; y++) {
        for (let x = 4; x <= 27; x++) {
          const d = Math.hypot((x - 15.5) / 11.5, (y - 25) / 8.5) + (rng() - 0.5) * 0.12;
          if (d <= 1.0) {
            if (snowy && y <= 19 && d > 0.3) px(x, y, '#dcebf5');
            else if (d > 0.88) px(x, y, '#141013');
            else if (y < 23 && x < 19) px(x, y, hiC);
            else if (y > 29) px(x, y, loC);
            else px(x, y, baseC);
          }
        }
      }
      const drawCluster = (cx: number, cy: number, c1: string, c2: string) => {
        px(cx, cy, c2);
        px(cx + 1, cy, c1);
        px(cx, cy + 1, c1);
        px(cx + 1, cy + 1, c1);
        px(cx + 2, cy + 1, c2);
        px(cx + 1, cy + 2, '#141013');
      };
      if (type === 'copper_vein') {
        drawCluster(9, 22, '#d97a3e', '#ffb070');
        drawCluster(18, 20, '#d97a3e', '#ffb070');
        drawCluster(14, 27, '#c2612b', '#f29557');
      } else if (type === 'iron_vein') {
        drawCluster(9, 22, '#9e6c4b', '#d19873');
        drawCluster(18, 20, '#9e6c4b', '#d19873');
        drawCluster(14, 27, '#82563a', '#ba825f');
      } else if (type === 'silver_vein') {
        drawCluster(10, 21, '#b8cbe0', '#ffffff');
        drawCluster(18, 23, '#b8cbe0', '#ffffff');
        drawCluster(13, 27, '#8da4bf', '#e6f2ff');
      } else if (type === 'runestone_vein') {
        drawCluster(10, 20, '#4fa3d1', '#b8f2ff');
        drawCluster(18, 23, '#4fa3d1', '#b8f2ff');
        drawCluster(13, 27, '#347da8', '#8ce8ff');
      } else if (type === 'clay_bank') {
        for (let x = 9; x < 21; x++) px(x, 25, '#693b28');
      }
      return;
    }

    if (type === 'berry_bush' || type === 'juniper_bush') {
      const isJun = type === 'juniper_bush';
      paintTreeCanopy(16, 23, 10, 8, isJun ? '#1b362b' : '#1c3b23', isJun ? '#2b5245' : '#2e5c37', isJun ? '#487a6a' : '#4a8a52', '#111813');
      for (const [bx, by] of [[10, 21], [15, 19], [20, 22], [13, 25], [18, 26]]) {
        px(bx, by, isJun ? '#9bc2f2' : '#f56e5d');
        px(bx + 1, by, isJun ? '#4e75ab' : '#d93829');
        px(bx, by + 1, isJun ? '#2d476e' : '#a62117');
      }
    } else if (type === 'sunleaf_herb') {
      paintTreeCanopy(16, 25, 7, 5, '#254527', '#3f7340', '#79b856', '#142115');
      for (const [bx, by] of [[12, 18], [16, 16], [19, 19]]) {
        px(bx, by, '#fff3a1');
        px(bx + 1, by, '#f7d66d');
        px(bx, by + 1, '#f29d38');
      }
    } else if (type === 'frostbloom_herb') {
      paintTreeCanopy(16, 25, 7, 5, '#2c4d4d', '#447878', '#8cc2c2', '#142121');
      for (const [bx, by] of [[12, 18], [16, 16], [20, 19]]) {
        px(bx, by, '#ffffff');
        px(bx + 1, by, '#8cd8f5');
        px(bx, by + 1, '#f0cc69');
      }
    } else if (type === 'bog_lotus') {
      paintTreeCanopy(16, 26, 9, 4, '#245238', '#387a52', '#52a36e', '#13261b');
      for (const [bx, by] of [[11, 21], [16, 19], [20, 22]]) {
        px(bx, by, '#ffe8f5');
        px(bx + 1, by, '#f28fc7');
        px(bx, by + 1, '#c94c93');
      }
    } else if (type === 'saffron_crocus') {
      paintTreeCanopy(16, 26, 7, 5, '#2f5228', '#467a3b', '#6da856', '#162413');
      for (const [bx, by] of [[12, 19], [16, 17], [20, 20]]) {
        px(bx, by, '#b885eb');
        px(bx + 1, by, '#7e48b5');
        px(bx, by - 1, '#f24f29');
      }
    } else if (type === 'ember_fern') {
      paintTreeCanopy(16, 25, 8, 5, '#421a12', '#702a1a', '#b84824', '#1f0b08');
      for (const [bx, by] of [[12, 18], [16, 16], [19, 19]]) {
        px(bx, by, '#ffdb6e');
        px(bx + 1, by, '#f07829');
        px(bx, by + 1, '#bd341a');
      }
    } else if (type === 'blood_thistle') {
      paintTreeCanopy(16, 25, 7, 5, '#243822', '#395736', '#56804f', '#121a11');
      for (const [bx, by] of [[12, 18], [16, 16], [20, 19]]) {
        px(bx, by, '#f0657d');
        px(bx + 1, by, '#b82540');
        px(bx, by + 1, '#6e1123');
      }
    } else if (type === 'shadow_herb') {
      paintTreeCanopy(16, 25, 7, 5, '#1d2b24', '#2e4539', '#496e5a', '#111714');
      for (const [bx, by] of [[12, 18], [16, 17], [20, 19]]) {
        px(bx, by, '#e5b8ff');
        px(bx, by + 1, '#9b59b6');
        px(bx + 1, by + 1, '#753991');
      }
    } else if (type === 'mire_mushroom' || type === 'glowcap_shroom') {
      const glow = type === 'glowcap_shroom';
      const capMain = glow ? '#38d9a9' : '#8c5d3b';
      const capHi = glow ? '#b8fff0' : '#b8835a';
      const stem = glow ? '#b4e1f5' : '#ded0b8';
      ctx.fillStyle = stem;
      ctx.fillRect(11, 22, 3, 8);
      ctx.fillRect(18, 24, 3, 6);
      for (let x = 8; x <= 16; x++) {
        px(x, 19, capHi);
        px(x, 20, capMain);
        px(x, 21, capMain);
      }
      for (let x = 16; x <= 23; x++) {
        px(x, 22, capHi);
        px(x, 23, capMain);
      }
      px(10, 19, glow ? '#ffffff' : '#ede6d8');
      px(14, 20, glow ? '#ffffff' : '#ede6d8');
      px(19, 22, glow ? '#ffffff' : '#ede6d8');
    } else if (type === 'crypt_obelisk') {
      for (let y = 5; y <= 33; y++) {
        const inset = y < 10 ? 10 - y : 0;
        for (let x = 9 + Math.floor(inset / 2); x <= 22 - Math.floor(inset / 2); x++) {
          px(x, y, x === 9 || x === 22 || y === 33 ? '#141013' : x < 14 ? '#3c344a' : '#2a2436');
        }
      }
      for (let y = 13; y <= 23; y++) {
        px(15, y, '#b678db');
        px(16, y, y % 3 === 0 ? '#f0d6ff' : '#8e4eb8');
      }
    }
  });
}

function drawResourceNode(
  ctx: CanvasRenderingContext2D,
  node: ResourceNode,
  time: number,
  snowy = false,
  fadeCanopy = false
) {
  const isTree = isTreeNodeType(node.type);
  const sizeVariant: TreeSizeVariant = node.sizeVariant ?? 'standard';
  const dims = isTree ? TREE_SIZE_DIMENSIONS[sizeVariant] : { w: 32, h: 38, trunkH: 12, rx: 8, ry: 6 };
  const px = node.tx * TILE_SIZE + Math.round((TILE_SIZE - dims.w) / 2);
  const py = node.ty * TILE_SIZE + (TILE_SIZE - dims.h);
  const shake = node.hitFlash > 0 ? Math.sin(time * 55) * 2 : 0;

  ctx.save();
  if (fadeCanopy) {
    ctx.globalAlpha = 0.56;
  }
  const pivotX = dims.w * 0.5;
  const pivotY = dims.h - 4;
  ctx.translate(px + shake + pivotX, py + pivotY);
  if (isTree && node.hitFlash <= 0) {
    const sway = Math.sin(time * 1.45 + node.tx * 0.73 + node.ty * 0.51) * 0.032;
    ctx.transform(1, 0, sway, 1, 0, 0);
  }

  const spriteCanvas = getCachedResourceNodeCanvas(node.type, sizeVariant, snowy);
  ctx.drawImage(spriteCanvas, -pivotX, -pivotY + (isTree ? 0 : -2));

  if (node.quality === 'pristine' || node.quality === 'rich') {
    const twinkle = Math.sin(time * 5 + node.tx * 2 + node.ty) > 0.25;
    if (twinkle) {
      ctx.fillStyle = node.quality === 'pristine' ? '#7df9ff' : '#f7d66d';
      const sx = Math.round(dims.w * 0.7) - pivotX;
      const sy = Math.round(dims.h * 0.22) - pivotY;
      ctx.fillRect(sx, sy, 2, 2);
      ctx.fillRect(sx - 1, sy + 1, 4, 1);
      ctx.fillRect(sx, sy - 1, 1, 4);
    }
  }

  if (node.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(4 - pivotX, 2 - pivotY, dims.w - 8, dims.h - 6);
  }
  ctx.restore();
}

const BLOCK_TILES = 8;
const BLOCK_PX = BLOCK_TILES * TILE_SIZE;
const MAX_BAKED_BLOCKS = 180;

const TILE_NUMERIC_IDS = new Map<TileType, number>();
let nextTileNumericId = 1;
function getTileNumericId(tile: TileType): number {
  let id = TILE_NUMERIC_IDS.get(tile);
  if (id === undefined) {
    id = nextTileNumericId++;
    TILE_NUMERIC_IDS.set(tile, id);
  }
  return id;
}

const ANIMATED_NON_WATER_TILES = new Set<TileType>([
  'irrigated_trench',
  'campfire',
  'torch_post',
  'candelabra',
  'iron_lantern',
  'hearth',
  'smelter',
  'bakery_oven',
  'mill',
  'dungeon_entrance',
  'stronghold_banner',
  'town_gate',
  'region_gate',
]);

interface AnimatedWaterTile {
  tx: number;
  ty: number;
  nLand: boolean;
  sLand: boolean;
  wLand: boolean;
  eLand: boolean;
}

interface AnimatedCliffTile {
  tx: number;
  ty: number;
  drop: number;
  isWaterfall: boolean;
  isMagma: boolean;
  wx: number;
  ww: number;
}

interface BakedTerrainBlock {
  key: string;
  hash: number;
  rev?: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  animatedTiles: Array<{ tx: number; ty: number; tile: TileType }>;
  animatedWater: AnimatedWaterTile[];
  animatedCliffs: AnimatedCliffTile[];
}

const bakedBlockCache = new Map<string, BakedTerrainBlock>();

// Preallocated flat viewport buffers to eliminate per-frame string/object churn
let vpBufMinTx = 0;
let vpBufMinTy = 0;
let vpBufW = 0;
let vpBufH = 0;
let vpBufMaxTx = -1;
let vpBufMaxTy = -1;
let vpBufZoneKey = '';
let vpBufRev = -1;
let vpTiles: TileType[] = [];
let vpTileIds = new Int32Array(0);
let vpElevs = new Uint8Array(0);
let vpStairs = new Uint8Array(0); // bits 0-3 = N/S/W/E bool, bits 4-7 = N/S/W/E computed flag

function ensureVpBufferSize(minTx: number, maxTx: number, minTy: number, maxTy: number) {
  vpBufMinTx = minTx;
  vpBufMinTy = minTy;
  vpBufW = Math.max(1, maxTx - minTx + 1);
  vpBufH = Math.max(1, maxTy - minTy + 1);
  const needed = vpBufW * vpBufH;
  if (vpTileIds.length < needed) {
    vpTiles = new Array<TileType>(needed);
    vpTileIds = new Int32Array(needed);
    vpElevs = new Uint8Array(needed);
    vpStairs = new Uint8Array(needed);
  }
}

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, width, height);

  const zoom = WORLD_RENDER_ZOOM;
  const viewW = width / zoom;
  const viewH = height / zoom;

  const shakeX = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake * 8 : 0;
  const shakeY = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake * 8 : 0;
  const camX = Math.round(state.camera.x - viewW / 2 + shakeX);
  const camY = Math.round(state.camera.y - viewH / 2 + shakeY);

  const startTx = Math.floor(camX / TILE_SIZE) - 1;
  const endTx = Math.ceil((camX + viewW) / TILE_SIZE) + 1;
  const startTy = Math.floor(camY / TILE_SIZE) - 1;
  const endTy = Math.ceil((camY + viewH) / TILE_SIZE) + 1;
  const isInViewport = (x: number, y: number, padding = 48) =>
    x >= camX - padding &&
    x <= camX + viewW + padding &&
    y >= camY - padding &&
    y <= camY + viewH + padding;
  const getNpcRenderPosition = (npc: WorldNPC) => ({
    x: npc.x + (npc.vx ?? 0) * (state.npcInterpolationTime ?? 0),
    y: npc.y + (npc.vy ?? 0) * (state.npcInterpolationTime ?? 0),
  });

  const isOverworld = !state.zoneKind || state.zoneKind === 'overworld';
  const regionId: RegionId = state.regionId ?? 'heartlands';
  const zKind = state.zoneKind ?? 'overworld';
  const zw = state.zoneBounds?.width ?? 0;
  const zh = state.zoneBounds?.height ?? 0;

  // Populate flat O(1) viewport grid spanning all visible 8x8 blocks plus a 2-tile halo
  const bMinX = Math.floor(startTx / BLOCK_TILES);
  const bMaxX = Math.floor(endTx / BLOCK_TILES);
  const bMinY = Math.floor(startTy / BLOCK_TILES);
  const bMaxY = Math.floor(endTy / BLOCK_TILES);
  const snapMinTx = Math.min(startTx - 2, bMinX * BLOCK_TILES - 2);
  const snapMaxTx = Math.max(endTx + 2, (bMaxX + 1) * BLOCK_TILES + 1);
  const snapMinTy = Math.min(startTy - 2, bMinY * BLOCK_TILES - 2);
  const snapMaxTy = Math.max(endTy + 2, (bMaxY + 1) * BLOCK_TILES + 1);

  const zoneTag = state.zoneKey ?? `${zKind}:${regionId}:${zw}x${zh}`;
  const rev = state.terrainRevision;
  const canSkipVpFill =
    rev !== undefined &&
    vpBufRev === rev &&
    vpBufZoneKey === zoneTag &&
    vpBufMinTx === snapMinTx &&
    vpBufMaxTx === snapMaxTx &&
    vpBufMinTy === snapMinTy &&
    vpBufMaxTy === snapMaxTy;

  const rawGetElev = state.getElevation;
  if (!canSkipVpFill) {
    ensureVpBufferSize(snapMinTx, snapMaxTx, snapMinTy, snapMaxTy);
    vpBufMaxTx = snapMaxTx;
    vpBufMaxTy = snapMaxTy;
    vpBufZoneKey = zoneTag;
    vpBufRev = rev ?? -1;
    for (let ty = snapMinTy; ty <= snapMaxTy; ty++) {
      const rowOff = (ty - vpBufMinTy) * vpBufW;
      const outBoundsY = state.zoneBounds && (ty < 0 || ty >= zh);
      for (let tx = snapMinTx; tx <= snapMaxTx; tx++) {
        const idx = rowOff + (tx - vpBufMinTx);
        const outBounds = outBoundsY || (state.zoneBounds && (tx < 0 || tx >= zw));
        const tile: TileType = outBounds ? 'stone_wall' : state.getTile(tx, ty);
        vpTiles[idx] = tile;
        vpTileIds[idx] = outBounds ? -1 : getTileNumericId(tile);
        vpElevs[idx] = isOverworld && rawGetElev ? rawGetElev(tx, ty) : 0;
        vpStairs[idx] = 0;
      }
    }
  }

  const fastGetTile = (tx: number, ty: number): TileType => {
    const lx = tx - vpBufMinTx;
    const ly = ty - vpBufMinTy;
    if (lx >= 0 && lx < vpBufW && ly >= 0 && ly < vpBufH) {
      return vpTiles[ly * vpBufW + lx];
    }
    return state.getTile(tx, ty);
  };

  const fastGetElev = (tx: number, ty: number): ElevationLevel => {
    if (!isOverworld || !rawGetElev) return 0;
    const lx = tx - vpBufMinTx;
    const ly = ty - vpBufMinTy;
    if (lx >= 0 && lx < vpBufW && ly >= 0 && ly < vpBufH) {
      return vpElevs[ly * vpBufW + lx] as ElevationLevel;
    }
    return rawGetElev(tx, ty);
  };

  const rawHasCliffStair = state.hasCliffStair;
  const fastHasCliffStair = (tx: number, ty: number, dir: CliffDir): boolean => {
    if (!isOverworld || !rawHasCliffStair) return false;
    const lx = tx - vpBufMinTx;
    const ly = ty - vpBufMinTy;
    const bitIdx = dir === 'N' ? 0 : dir === 'S' ? 1 : dir === 'W' ? 2 : 3;
    if (lx >= 0 && lx < vpBufW && ly >= 0 && ly < vpBufH) {
      const idx = ly * vpBufW + lx;
      const mask = vpStairs[idx];
      const computedBit = 16 << bitIdx;
      if (mask & computedBit) {
        return (mask & (1 << bitIdx)) !== 0;
      }
      const res = rawHasCliffStair(tx, ty, dir);
      vpStairs[idx] = mask | computedBit | (res ? 1 << bitIdx : 0);
      return res;
    }
    return rawHasCliffStair(tx, ty, dir);
  };

  const rawIsHillRamp = state.isHillRamp;
  const fastIsHillRamp = (tx: number, ty: number): boolean => {
    if (!isOverworld || !rawIsHillRamp) return false;
    return (
      fastHasCliffStair(tx, ty, 'S') ||
      fastHasCliffStair(tx, ty, 'N') ||
      fastHasCliffStair(tx, ty, 'W') ||
      fastHasCliffStair(tx, ty, 'E')
    );
  };

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // 1 & 1b. Cached 8x8 Terrain/Biome/Shore/Cliff Blocks + Lightweight Dynamic Overlays
  const visibleBlocks: BakedTerrainBlock[] = [];
  for (let by = bMinY; by <= bMaxY; by++) {
    for (let bx = bMinX; bx <= bMaxX; bx++) {
      const bStartTx = bx * BLOCK_TILES;
      const bStartTy = by * BLOCK_TILES;
      const bEndTx = bStartTx + BLOCK_TILES - 1;
      const bEndTy = bStartTy + BLOCK_TILES - 1;

      if (
        state.zoneBounds &&
        (bEndTx < 0 || bEndTy < 0 || bStartTx >= zw || bStartTy >= zh)
      ) {
        continue;
      }

      const bKey = `${zoneTag}:${bx},${by}`;
      let block = bakedBlockCache.get(bKey);
      if (block) {
        // Refresh LRU order
        bakedBlockCache.delete(bKey);
        bakedBlockCache.set(bKey, block);
      }

      const revFresh = Boolean(block && rev !== undefined && block.rev === rev);
      let hash = block ? block.hash : 0;
      if (!revFresh) {
        // Compute deterministic hash over the 12x12 neighborhood (1-tile paint halo + 1-tile neighbor check)
        hash = 2166136261;
        for (let ty = bStartTy - 2; ty <= bEndTy + 2; ty++) {
          const rowOff = (ty - vpBufMinTy) * vpBufW;
          for (let tx = bStartTx - 2; tx <= bEndTx + 2; tx++) {
            const idx = rowOff + (tx - vpBufMinTx);
            const v = (vpTileIds[idx] & 0xffff) | ((vpElevs[idx] & 0x7) << 16);
            hash = Math.imul(hash ^ v, 16777619);
          }
        }
      }

      if (!block || (!revFresh && block.hash !== hash)) {
        if (!block) {
          if (bakedBlockCache.size >= MAX_BAKED_BLOCKS) {
            const oldest = bakedBlockCache.keys().next().value;
            if (oldest !== undefined) bakedBlockCache.delete(oldest);
          }
          const canvas = document.createElement('canvas');
          canvas.width = BLOCK_PX;
          canvas.height = BLOCK_PX;
          const bctx = canvas.getContext('2d')!;
          bctx.imageSmoothingEnabled = false;
          block = {
            key: bKey,
            hash,
            rev,
            canvas,
            ctx: bctx,
            animatedTiles: [],
            animatedWater: [],
            animatedCliffs: [],
          };
          bakedBlockCache.set(bKey, block);
        } else {
          block.hash = hash;
          block.rev = rev;
          block.animatedTiles.length = 0;
          block.animatedWater.length = 0;
          block.animatedCliffs.length = 0;
        }

        const bctx = block.ctx;
        bctx.clearRect(0, 0, BLOCK_PX, BLOCK_PX);
        bctx.save();
        bctx.translate(-bStartTx * TILE_SIZE, -bStartTy * TILE_SIZE);

        // Bake base tiles (with 1-tile halo so 5px wall shadows & side spills never clip seams)
        for (let ty = bStartTy - 1; ty <= bEndTy + 1; ty++) {
          for (let tx = bStartTx - 1; tx <= bEndTx + 1; tx++) {
            if (state.zoneBounds && (tx < 0 || ty < 0 || tx >= zw || ty >= zh)) {
              continue;
            }
            const tile = fastGetTile(tx, ty);
            drawTile(bctx, tile, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE, 0, fastGetTile, state.zoneKind);
          }
        }

        if (isOverworld) {
          drawBiomeEdgeBlending(
            bctx,
            bStartTx - 1,
            bEndTx + 1,
            bStartTy - 1,
            bEndTy + 1,
            fastGetTile,
            fastGetElev
          );
          drawAutotiledWaterShoreline(
            bctx,
            bStartTx - 1,
            bEndTx + 1,
            bStartTy - 1,
            bEndTy + 1,
            fastGetTile,
            regionId,
            0,
            0.0,
            fastGetElev
          );
          if (rawGetElev) {
            drawHillElevationOverlay(
              bctx,
              bStartTx - 1,
              bEndTx + 1,
              bStartTy - 1,
              bEndTy + 1,
              fastGetTile,
              fastGetElev,
              fastIsHillRamp,
              regionId,
              0,
              fastHasCliffStair
            );
          }
        }
        bctx.restore();

        // Collect only animated elements inside [bStartTx..bEndTx] x [bStartTy..bEndTy]
        for (let ty = bStartTy; ty <= bEndTy; ty++) {
          for (let tx = bStartTx; tx <= bEndTx; tx++) {
            if (state.zoneBounds && (tx < 0 || ty < 0 || tx >= zw || ty >= zh)) {
              continue;
            }
            const tile = fastGetTile(tx, ty);
            if (tile === 'water' || tile === 'deep_ocean') {
              const nT = fastGetTile(tx, ty - 1);
              const sT = fastGetTile(tx, ty + 1);
              const wT = fastGetTile(tx - 1, ty);
              const eT = fastGetTile(tx + 1, ty);
              const isSeaWater = (t: TileType) => t === 'water' || t === 'deep_ocean' || t === 'wood_bridge' || t === 'dock_plank' || t === 'mooring_post';
              block.animatedWater.push({
                tx,
                ty,
                nLand: !isSeaWater(nT),
                sLand: !isSeaWater(sT),
                wLand: !isSeaWater(wT),
                eLand: !isSeaWater(eT),
              });
            } else if (ANIMATED_NON_WATER_TILES.has(tile)) {
              block.animatedTiles.push({ tx, ty, tile });
            }

            if (isOverworld && rawGetElev) {
              const e = fastGetElev(tx, ty);
              if (e > 0) {
                const eS = fastGetElev(tx, ty + 1);
                if (eS < e && tile !== 'stone_wall' && tile !== 'wood_wall' && tile !== 'brick_wall') {
                  const hasW = fastGetElev(tx - 1, ty) < e;
                  const hasE = fastGetElev(tx + 1, ty) < e;
                  const stairS = fastHasCliffStair(tx, ty, 'S');
                  const southTile = fastGetTile(tx, ty + 1);
                  const isWaterfall = !stairS && (southTile === 'water' || southTile === 'deep_ocean') && !hasW && !hasE;
                  const isMagma = !stairS && regionId === 'ashen_marches' && southTile !== 'water' && southTile !== 'deep_ocean';
                  if (isWaterfall || isMagma) {
                    const leftTrim = hasW ? 2 : 0;
                    const rightTrim = hasE ? 2 : 0;
                    block.animatedCliffs.push({
                      tx,
                      ty,
                      drop: e - eS,
                      isWaterfall,
                      isMagma,
                      wx: tx * TILE_SIZE + leftTrim,
                      ww: TILE_SIZE - leftTrim - rightTrim,
                    });
                  }
                }
              }
            }
          }
        }
      } else if (block && rev !== undefined) {
        block.rev = rev;
      }

      ctx.drawImage(block.canvas, bStartTx * TILE_SIZE, bStartTy * TILE_SIZE);
      visibleBlocks.push(block);
    }
  }

  // Dynamic per-frame pass ONLY for animated tiles, water glints/foam, waterfalls/magma, damage, and crops
  for (let i = 0; i < visibleBlocks.length; i++) {
    const blk = visibleBlocks[i];
    if (isOverworld) {
      for (let wi = 0; wi < blk.animatedWater.length; wi++) {
        const w = blk.animatedWater[wi];
        drawWaterTileAnimatedOverlay(
          ctx,
          w.tx,
          w.ty,
          w.nLand,
          w.sLand,
          w.wLand,
          w.eLand,
          regionId,
          state.time,
          state.timeOfDay
        );
      }
      for (let ci = 0; ci < blk.animatedCliffs.length; ci++) {
        const c = blk.animatedCliffs[ci];
        drawCliffDynamicAccent(
          ctx,
          c.tx,
          c.ty,
          c.drop,
          c.isWaterfall,
          c.isMagma,
          c.ww,
          c.wx,
          regionId,
          state.time
        );
      }
    }
    for (let ai = 0; ai < blk.animatedTiles.length; ai++) {
      const a = blk.animatedTiles[ai];
      drawTile(ctx, a.tile, a.tx, a.ty, a.tx * TILE_SIZE, a.ty * TILE_SIZE, state.time, fastGetTile, state.zoneKind);
    }
  }

  if (isOverworld && state.tileHp && state.tileHp.size > 0) {
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const hpObj = state.tileHp.get(`${tx},${ty}`);
        if (hpObj && hpObj.hp < hpObj.maxHp) {
          drawStructureDamageOverlay(ctx, fastGetTile(tx, ty), tx * TILE_SIZE, ty * TILE_SIZE, hpObj.hp, hpObj.maxHp, tx, ty);
        }
      }
    }
  }

  if (isOverworld && state.crops.size > 0) {
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const crop = state.crops.get(`${tx},${ty}`);
        if (crop) {
          drawCrop(ctx, crop, tx * TILE_SIZE, ty * TILE_SIZE);
        }
      }
    }
  }

  // Hover / Build Ghost Indicator
  if (
    state.hoverTile.tx >= startTx &&
    state.hoverTile.tx <= endTx &&
    state.hoverTile.ty >= startTy &&
    state.hoverTile.ty <= endTy
  ) {
    const gx = state.hoverTile.tx * TILE_SIZE;
    const gy = state.hoverTile.ty * TILE_SIZE;
    if (state.hoverTile.demolishMode) {
      const valid = state.hoverTile.valid;
      const owned = Boolean(state.hoverTile.demolishOwned);
      if (valid) {
        ctx.fillStyle = owned ? 'rgba(232, 128, 52, 0.28)' : 'rgba(220, 56, 48, 0.34)';
        ctx.fillRect(gx + 1, gy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.save();
        ctx.strokeStyle = owned ? 'rgba(255, 198, 108, 0.92)' : 'rgba(255, 104, 92, 0.95)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(gx + 1, gy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        // Crisp diagonal X mark indicating demolition target
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(gx + 5, gy + 5);
        ctx.lineTo(gx + TILE_SIZE - 5, gy + TILE_SIZE - 5);
        ctx.moveTo(gx + TILE_SIZE - 5, gy + 5);
        ctx.lineTo(gx + 5, gy + TILE_SIZE - 5);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = 'rgba(180, 156, 128, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx + 1.5, gy + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      }
      if (state.hoverTile.demolishLabel) {
        ctx.save();
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        const txt = state.hoverTile.demolishLabel;
        const tw = ctx.measureText(txt).width;
        const bx = gx + TILE_SIZE / 2 - tw / 2 - 4;
        const by = gy - 14;
        ctx.fillStyle = 'rgba(14, 10, 8, 0.9)';
        ctx.fillRect(bx, by, tw + 8, 12);
        ctx.strokeStyle = owned ? 'rgba(232, 168, 76, 0.8)' : 'rgba(224, 85, 69, 0.85)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(bx, by, tw + 8, 12);
        ctx.fillStyle = owned ? '#f7d894' : '#ff9b8e';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, gx + TILE_SIZE / 2, by + 6.5);
        ctx.restore();
      }
    } else {
      ctx.strokeStyle = state.hoverTile.valid ? 'rgba(242, 157, 56, 0.75)' : 'rgba(224, 85, 69, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx + 1, gy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      if (state.hoverTile.showBuildGhost && state.hoverTile.ghostTile) {
        ctx.globalAlpha = 0.45;
        drawTile(
          ctx,
          state.hoverTile.ghostTile,
          state.hoverTile.tx,
          state.hoverTile.ty,
          gx,
          gy,
          state.time,
          fastGetTile,
          state.zoneKind
        );
        ctx.globalAlpha = 1;
      }
    }
  }

  // 2. Render Ground-level Resource Nodes (rocks, veins, herbs, mushrooms) & collect towering trees for Y-sorting
  const visibleTrees: ResourceNode[] = [];
  const isNodeSnowy = (n: ResourceNode) => {
    if (state.weather === 'frost_gale') return true;
    const tile = fastGetTile(n.tx, n.ty);
    return tile === 'snow_ground' || tile === 'snow_path' || tile === 'frost_marsh' || tile === 'ice_sheet';
  };
  if (state.nodeMap) {
    for (let ty = startTy - 1; ty <= endTy + 2; ty++) {
      for (let tx = startTx - 1; tx <= endTx + 1; tx++) {
        const node = state.nodeMap.get(`${tx},${ty}`);
        if (!node) continue;
        if (isTreeNodeType(node.type)) {
          visibleTrees.push(node);
        } else {
          const nodeElev = isOverworld && rawGetElev ? fastGetElev(node.tx, node.ty) : 0;
          const onSouthCliff =
            nodeElev > 0 && rawGetElev ? fastGetElev(node.tx, node.ty + 1) < nodeElev : false;
          const lift = onSouthCliff ? 9 : nodeElev * 2;
          if (lift > 0) {
            ctx.save();
            ctx.translate(0, -lift);
            drawResourceNode(ctx, node, state.time, isNodeSnowy(node), false);
            ctx.restore();
          } else {
            drawResourceNode(ctx, node, state.time, isNodeSnowy(node), false);
          }
        }
      }
    }
  } else {
    for (const node of state.nodes ?? []) {
      if (node.tx >= startTx - 1 && node.tx <= endTx + 1 && node.ty >= startTy - 1 && node.ty <= endTy + 2) {
        if (isTreeNodeType(node.type)) {
          visibleTrees.push(node);
        } else {
          drawResourceNode(ctx, node, state.time, isNodeSnowy(node), false);
        }
      }
    }
  }

  // 2b. Physical Ground Drop Sprites
  for (const drop of state.drops) {
    if (!isInViewport(drop.x, drop.y, 18)) continue;
    const bob = Math.sin(state.time * 4.2 + drop.x * 0.1) * 2.4;
    const sprite = getSpriteCanvas(NAMED_SPRITES[drop.spriteKey] || NAMED_SPRITES.gold_coin);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 8, 7, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const isSoul = drop.kind === 'soul_shard';
    ctx.fillStyle = isSoul ? 'rgba(182, 120, 219, 0.28)' : 'rgba(247, 214, 109, 0.24)';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isSoul ? 'rgba(225, 190, 255, 0.22)' : 'rgba(255, 240, 178, 0.2)';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y + bob, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprite, Math.round(drop.x - 9), Math.round(drop.y - 9 + bob), 18, 18);
    const glint = Math.sin(state.time * 6 + drop.x * 0.23 + drop.y * 0.17);
    if (glint > 0.72) {
      const gx = Math.round(drop.x + 4);
      const gy = Math.round(drop.y - 5 + bob);
      ctx.fillStyle = isSoul ? '#f3dcff' : '#fff7cc';
      ctx.fillRect(gx - 2, gy, 5, 1);
      ctx.fillRect(gx, gy - 2, 1, 5);
    }
  }

  // 2c. Commandos-Style Vision Cones in Stealth Mode (Ground Projection)
  type VisionConePoly = {
    ox: number;
    oy: number;
    pts: Array<{ x: number; y: number }>;
    fill: string;
    overlayFill: string;
    stroke: string;
  };
  const stealthCones: VisionConePoly[] = [];
  if (state.player.stealthing) {
    const fogFactor = state.weather === 'fog' ? 0.72 : 1;
    const stealthMult = state.player.stealthVisionMult ?? 0.65;
    const buildConePts = (ox: number, oy: number, look: number, halfAngle: number, range: number) => {
      const rays = 20;
      const pts: Array<{ x: number; y: number }> = [];
      for (let r = 0; r <= rays; r++) {
        const a = look - halfAngle + (halfAngle * 2 * r) / rays;
        const hit = castVisionRay(ox, oy, a, range, fastGetTile, 8);
        pts.push({ x: hit.x, y: hit.y });
      }
      return pts;
    };

    for (const npc of state.npcs) {
      if (npc.recruited || npc.dead || npc.faction === 'patron') continue;
      const position = getNpcRenderPosition(npc);
      if (Math.abs(position.x - state.player.x) > viewW * 0.75 || Math.abs(position.y - state.player.y) > viewH * 0.75) {
        continue;
      }
      const params = getNpcVisionParams(npc);
      const range = params.range * fogFactor;
      const look = npc.lookAngle ?? ((npc.facing ?? 1) >= 0 ? 0 : Math.PI);
      const spotted = isPointInVisionCone(
        position.x,
        position.y,
        look,
        params.halfAngle,
        range,
        state.player.x,
        state.player.y,
        fastGetTile
      );
      stealthCones.push({
        ox: position.x,
        oy: position.y,
        pts: buildConePts(position.x, position.y, look, params.halfAngle, range),
        fill: spotted ? 'rgba(242, 157, 56, 0.25)' : 'rgba(247, 214, 109, 0.12)',
        overlayFill: spotted ? 'rgba(242, 157, 56, 0.12)' : 'rgba(247, 214, 109, 0.05)',
        stroke: spotted ? 'rgba(242, 157, 56, 0.78)' : 'rgba(247, 214, 109, 0.48)',
      });
    }

    for (const en of state.enemies) {
      if (Math.abs(en.x - state.player.x) > viewW * 0.75 || Math.abs(en.y - state.player.y) > viewH * 0.75) {
        continue;
      }
      const params = getEnemyVisionParams(en);
      const range = params.range * fogFactor * stealthMult;
      const look = en.lookAngle ?? (en.facing >= 0 ? 0 : Math.PI);
      const spotted =
        en.aiState === 'hunt' ||
        isPointInVisionCone(
          en.x,
          en.y,
          look,
          params.halfAngle,
          range,
          state.player.x,
          state.player.y,
          fastGetTile
        );
      stealthCones.push({
        ox: en.x,
        oy: en.y,
        pts: buildConePts(en.x, en.y, look, params.halfAngle, range),
        fill: spotted ? 'rgba(224, 85, 69, 0.24)' : 'rgba(92, 204, 112, 0.17)',
        overlayFill: spotted ? 'rgba(224, 85, 69, 0.13)' : 'rgba(92, 204, 112, 0.08)',
        stroke: spotted ? 'rgba(240, 108, 92, 0.8)' : 'rgba(118, 232, 134, 0.58)',
      });
    }

    for (const cone of stealthCones) {
      ctx.beginPath();
      ctx.moveTo(cone.ox, cone.oy);
      for (const pt of cone.pts) ctx.lineTo(pt.x, pt.y);
      ctx.closePath();
      ctx.fillStyle = cone.fill;
      ctx.fill();
    }

    // Subtle tactical stealth ring around player
    ctx.strokeStyle = 'rgba(118, 232, 134, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(state.player.x, state.player.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2.5 Ground-level Skill Zones & Lingering Area Indicators (drawn under actors)
  if (state.skillEffects && state.skillEffects.length > 0) {
    for (const fx of state.skillEffects) {
      if (fx.age >= fx.duration) continue;
      if (!isInViewport(fx.x, fx.y, fx.radius + 36)) continue;
      const t = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.duration)));
      const expSec = fx.expandSec ?? 0.3;
      const expT = expSec > 0 ? Math.max(0, Math.min(1, fx.age / expSec)) : 1;
      const easeOut = 1 - Math.pow(1 - expT, 3);
      const fadeOut = fx.duration > 1.8
        ? Math.min(1, (fx.duration - fx.age) / 1.15)
        : 1 - t;

      if (fx.kind === 'smoke_cloud') {
        const curR = Math.max(12, fx.radius * (0.18 + 0.82 * easeOut));
        const hazeAlpha = Math.max(0, Math.min(1, fadeOut)) * 0.42;
        const grad = ctx.createRadialGradient(fx.x, fx.y, curR * 0.12, fx.x, fx.y, curR);
        grad.addColorStop(0, `rgba(26, 18, 40, ${hazeAlpha * 1.15})`);
        grad.addColorStop(0.68, `rgba(48, 35, 70, ${hazeAlpha * 0.88})`);
        grad.addColorStop(1, 'rgba(62, 48, 86, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp subtle spread boundary so exact veil radius is unmistakable
        ctx.save();
        ctx.strokeStyle = `rgba(196, 168, 235, ${(0.52 * fadeOut).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -state.time * 16;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (fx.kind === 'frost_zone') {
        const curR = fx.radius * (0.2 + 0.8 * easeOut);
        const a = Math.max(0, fadeOut);
        const grad = ctx.createRadialGradient(fx.x, fx.y, 6, fx.x, fx.y, curR);
        grad.addColorStop(0, `rgba(186, 230, 253, ${(0.18 * a).toFixed(3)})`);
        grad.addColorStop(0.7, `rgba(56, 189, 248, ${(0.24 * a).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();

        // Jagged crystalline ice perimeter + spoke shards
        ctx.save();
        ctx.strokeStyle = `rgba(186, 230, 253, ${(0.72 * a).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const spikes = 16;
        for (let i = 0; i <= spikes; i++) {
          const ang = (Math.PI * 2 * i) / spikes + fx.seed;
          const rr = i % 2 === 0 ? curR : curR * 0.89;
          const px = fx.x + Math.cos(ang) * rr;
          const py = fx.y + Math.sin(ang) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = `rgba(224, 242, 254, ${(0.42 * a).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8 + fx.seed;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(ang) * (curR * 0.28), fx.y + Math.sin(ang) * (curR * 0.28));
          ctx.lineTo(fx.x + Math.cos(ang) * (curR * 0.94), fx.y + Math.sin(ang) * (curR * 0.94));
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'snare_zone') {
        const curR = fx.radius * (0.28 + 0.72 * easeOut);
        const a = Math.max(0, fadeOut);
        const grad = ctx.createRadialGradient(fx.x, fx.y, 4, fx.x, fx.y, curR);
        grad.addColorStop(0, `rgba(22, 101, 52, ${(0.24 * a).toFixed(3)})`);
        grad.addColorStop(0.75, `rgba(34, 197, 94, ${(0.22 * a).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();

        // Barbed emerald briar-vine circle
        ctx.save();
        ctx.strokeStyle = `rgba(74, 222, 128, ${(0.78 * a).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        // Intertwined inner vine coils & thorns
        ctx.strokeStyle = `rgba(134, 239, 172, ${(0.55 * a).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10 + fx.seed;
          const bx = fx.x + Math.cos(ang) * curR;
          const by = fx.y + Math.sin(ang) * curR;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(
            fx.x + Math.cos(ang + 0.14) * (curR * 0.78),
            fx.y + Math.sin(ang + 0.14) * (curR * 0.78)
          );
          ctx.moveTo(bx, by);
          ctx.lineTo(
            fx.x + Math.cos(ang - 0.1) * (curR * 1.09),
            fx.y + Math.sin(ang - 0.1) * (curR * 1.09)
          );
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(21, 128, 61, ${(0.55 * a).toFixed(3)})`;
        for (let i = 0; i < 5; i++) {
          const ang = (Math.PI * 2 * i) / 5 + fx.seed * 1.7;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(ang) * (curR * 0.15), fx.y + Math.sin(ang) * (curR * 0.15));
          ctx.quadraticCurveTo(
            fx.x + Math.cos(ang + 0.65) * (curR * 0.52),
            fx.y + Math.sin(ang + 0.65) * (curR * 0.52),
            fx.x + Math.cos(ang + 0.25) * (curR * 0.92),
            fx.y + Math.sin(ang + 0.25) * (curR * 0.92)
          );
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'quake_zone') {
        const curR = fx.radius * (0.25 + 0.75 * easeOut);
        const a = Math.max(0, fadeOut);
        ctx.save();
        ctx.fillStyle = `rgba(68, 46, 24, ${(0.28 * a).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(232, 188, 94, ${(0.65 * a).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Jagged radial ground fissures
        for (let i = 0; i < 9; i++) {
          const baseA = (Math.PI * 2 * i) / 9 + fx.seed;
          const jitter1 = Math.sin(fx.seed * 7 + i * 3.1) * 0.14;
          const jitter2 = Math.cos(fx.seed * 11 + i * 2.3) * 0.16;
          ctx.strokeStyle = `rgba(28, 19, 12, ${(0.78 * a).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(baseA) * 8, fx.y + Math.sin(baseA) * 8);
          ctx.lineTo(
            fx.x + Math.cos(baseA + jitter1) * (curR * 0.42),
            fx.y + Math.sin(baseA + jitter1) * (curR * 0.42)
          );
          ctx.lineTo(
            fx.x + Math.cos(baseA + jitter2) * (curR * 0.72),
            fx.y + Math.sin(baseA + jitter2) * (curR * 0.72)
          );
          ctx.lineTo(
            fx.x + Math.cos(baseA + jitter1 * 0.5) * (curR * 0.96),
            fx.y + Math.sin(baseA + jitter1 * 0.5) * (curR * 0.96)
          );
          ctx.stroke();

          ctx.strokeStyle = `rgba(253, 224, 71, ${(0.38 * a).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'beacon_zone') {
        const curR = fx.radius * (0.2 + 0.8 * easeOut);
        const a = Math.max(0, fadeOut);
        const grad = ctx.createRadialGradient(fx.x, fx.y, 8, fx.x, fx.y, curR);
        grad.addColorStop(0, `rgba(255, 243, 176, ${(0.28 * a).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(232, 188, 94, ${(0.18 * a).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(232, 188, 94, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate(state.time * 0.35 + fx.seed);
        ctx.strokeStyle = `rgba(255, 224, 102, ${(0.72 * a).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, curR, 0, Math.PI * 2);
        ctx.stroke();
        // Inscribed radiant star
        ctx.strokeStyle = `rgba(255, 243, 176, ${(0.42 * a).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        for (let sq = 0; sq < 2; sq++) {
          ctx.beginPath();
          for (let i = 0; i <= 4; i++) {
            const ang = (Math.PI / 2) * i + sq * (Math.PI / 4);
            const px = Math.cos(ang) * (curR * 0.72);
            const py = Math.sin(ang) * (curR * 0.72);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'scorch_zone') {
        const curR = fx.radius * (0.22 + 0.78 * easeOut);
        const a = Math.max(0, fadeOut);
        const grad = ctx.createRadialGradient(fx.x, fx.y, 8, fx.x, fx.y, curR);
        grad.addColorStop(0, `rgba(255, 107, 43, ${(0.24 * a).toFixed(3)})`);
        grad.addColorStop(0.62, `rgba(120, 26, 20, ${(0.25 * a).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(30, 12, 10, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 145, 77, ${(0.62 * a).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Subtle ground aura rings under player for active timed class buffs
  const pBuffs = state.player.activeClassBuffIds;
  if (pBuffs && pBuffs.length > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 5.2);
    const px = state.player.x;
    const py = state.player.y + 8;
    ctx.save();
    if (pBuffs.includes('hv_beacon_of_hearth') || pBuffs.includes('hv_wardens_rally')) {
      const r = pBuffs.includes('hv_beacon_of_hearth') ? 22 + pulse * 3 : 17 + pulse * 2;
      ctx.strokeStyle = `rgba(255, 224, 102, ${(0.45 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (pBuffs.includes('dk_dread_warcry')) {
      const r = 19 + pulse * 2.5;
      ctx.strokeStyle = `rgba(239, 68, 68, ${(0.48 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (pBuffs.includes('nb_smoke_veil') || pBuffs.includes('nb_shadowstep_dance')) {
      const r = 18 + pulse * 2.5;
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.5 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (pBuffs.includes('gm_disengage_vault')) {
      const r = 16 + pulse * 2;
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.42 + pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Y-Sorted Actors (Trees, NPCs, Mounts, Colonists, Enemies, Remote Players, Local Player)
  type DrawActor = { y: number; draw: () => void };
  const actors: DrawActor[] = [];

  for (const tree of visibleTrees) {
    const dims = TREE_SIZE_DIMENSIONS[tree.sizeVariant ?? 'standard'];
    const treeElev = isOverworld && rawGetElev ? fastGetElev(tree.tx, tree.ty) : 0;
    const onSouthCliff =
      treeElev > 0 && rawGetElev ? fastGetElev(tree.tx, tree.ty + 1) < treeElev : false;
    const treeLift = treeElev * 3 + (onSouthCliff ? 6 : 0);
    const baseCenterX = tree.tx * TILE_SIZE + 16;
    const baseY = tree.ty * TILE_SIZE + 26;
    const playerBehind =
      Math.abs(state.player.x - baseCenterX) <= Math.max(16, dims.rx + 8) &&
      state.player.y < baseY &&
      state.player.y >= baseY - dims.h - treeLift + 4;
    actors.push({
      y: baseY,
      draw: () => {
        if (treeLift > 0) {
          ctx.save();
          ctx.translate(0, -treeLift);
          drawResourceNode(ctx, tree, state.time, isNodeSnowy(tree), playerBehind);
          ctx.restore();
        } else {
          drawResourceNode(ctx, tree, state.time, isNodeSnowy(tree), playerBehind);
        }
      },
    });
  }

  for (const npc of state.npcs) {
    if (npc.recruited || npc.dead || (npc.mineWorkTimer && npc.mineWorkTimer > 0)) continue;
    const { x: npcX, y: npcY } = getNpcRenderPosition(npc);
    const ntx = Math.floor(npcX / TILE_SIZE);
    const nty = Math.floor(npcY / TILE_SIZE);
    if (ntx < startTx - 3 || ntx > endTx + 3 || nty < startTy - 3 || nty > endTy + 3) continue;
    actors.push({
      y: npcY,
      draw: () => {
        const spec = getNpcPaperDollSpec(npc, {
          id: npc.id,
          name: npc.name,
          spriteKey: npc.spriteKey,
          occupation: npc.occupation,
          race: npc.race,
          gender: npc.gender,
          guardKind: npc.guardKind,
          isElder: npc.isElder,
        });
        const moving = Math.hypot(npc.vx ?? 0, npc.vy ?? 0) > 2;
        const interpolationTime = state.npcInterpolationTime ?? 0;
        const walkPhase = (npc.walkPhase ?? 0) + (moving ? interpolationTime * 0.72 : 0);
        const isDwarf = npc.race === 'dwarf';
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(npcX - 10, npcY + 10, 20, 5);
        const isCastingRod =
          npc.occupation === 'fisherman' &&
          (npc.fishingTimer ?? 0) > 0 &&
          npc.fishingWaterTx !== undefined &&
          npc.fishingWaterTy !== undefined;
        ctx.save();
        ctx.translate(Math.round(npcX), Math.round(npcY));
        ctx.scale(npc.facing ?? 1, 1);
        drawPaperDoll(ctx, spec, {
          walkPhase,
          isMoving: moving,
          swingTimer: Math.max(0, (npc.swingTimer ?? 0) - interpolationTime),
          swingDuration: 0.35,
          hideHeldTool: isCastingRod,
          time: state.time,
        });
        ctx.restore();

        if (isCastingRod && npc.fishingWaterTx !== undefined && npc.fishingWaterTy !== undefined) {
          ctx.save();
          const waterX = npc.fishingWaterTx * TILE_SIZE + 16;
          const waterY = npc.fishingWaterTy * TILE_SIZE + 16;
          const baseX = npcX + (npc.facing ?? 1) * (isDwarf ? 2 : 4);
          const baseY = npcY + (isDwarf ? 3 : -5);
          const dx = waterX - baseX;
          const dy = waterY - baseY;
          const aimAngle = Math.atan2(dy, dx);
          const tipLen = isDwarf ? 13 : 17;
          const tipX = baseX + Math.cos(aimAngle) * tipLen;
          const tipY = baseY + Math.sin(aimAngle) * tipLen;
          const rodGrid = ITEM_SPRITES.fishing_rod;
          if (isValidSpriteGrid(rodGrid)) {
            const rodCanvas = getSpriteCanvas(rodGrid);
            const rodSize = isDwarf ? 13 : 18;
            ctx.save();
            ctx.translate(baseX, baseY);
            // SPRITE_ITEM_TOOL_ROD extends diagonally from handle (4,10) to tip (15,2) -> angle ~ -0.63 rad
            ctx.rotate(aimAngle + 0.63);
            ctx.drawImage(rodCanvas, isDwarf ? -3 : -4, isDwarf ? -9 : -12, rodSize, rodSize);
            ctx.restore();
          } else {
            ctx.strokeStyle = '#6f4729';
            ctx.lineWidth = isDwarf ? 1.5 : 2;
            ctx.beginPath();
            ctx.moveTo(baseX, baseY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();
          }
          ctx.strokeStyle = '#e8e6e1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(waterX, waterY);
          ctx.stroke();
          const bobble = Math.sin(state.time * 5.2 + npcX * 0.1) > 0.25 ? 1 : 0;
          ctx.fillStyle = '#e05545';
          ctx.fillRect(waterX - 1, waterY - 2 + bobble, 2, 2);
          ctx.fillStyle = '#63a6c9';
          ctx.fillRect(waterX - 3, waterY + 1, 6, 1);
          ctx.restore();
        }

        if (npc.carryItem) {
          const carryGrid = ITEM_SPRITES[npc.carryItem] || NAMED_SPRITES[npc.carryItem];
          if (carryGrid) {
            const carryCanvas = getSpriteCanvas(carryGrid);
            const cxOff = (npc.facing ?? 1) >= 0 ? 7 : -17;
            const cyOff = isDwarf ? -5 : -12;
            ctx.fillStyle = 'rgba(13, 15, 20, 0.55)';
            ctx.fillRect(Math.round(npcX + cxOff - 1), Math.round(npcY + cyOff), 12, 12);
            ctx.drawImage(carryCanvas, Math.round(npcX + cxOff), Math.round(npcY + cyOff + 1), 10, 10);
          }
        }

        if (npc.hitFlash && npc.hitFlash > 0) {
          ctx.fillStyle = 'rgba(224, 85, 69, 0.5)';
          if (isDwarf) {
            ctx.fillRect(npcX - 12, npcY - 10, 24, 22);
          } else {
            ctx.fillRect(npcX - 12, npcY - 26, 24, 38);
          }
        }

        if (npc.hp !== undefined && npc.maxHp && npc.hp < npc.maxHp) {
          const hpY = isDwarf ? npcY - 17 : npcY - 34;
          ctx.fillStyle = '#141013';
          ctx.fillRect(npcX - 14, hpY, 28, 4);
          ctx.fillStyle = '#e05545';
          ctx.fillRect(npcX - 13, hpY + 1, Math.round(26 * Math.max(0, npc.hp / npc.maxHp)), 2);
        }

        if (state.activeDuel?.npcId === npc.id) {
          ctx.strokeStyle = '#e05545';
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.ellipse(npcX, npcY + 11, 14, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(Math.round(npcX - 24), isDwarf ? npcY - 26 : npcY - 46, 48, 11);
          ctx.fillStyle = '#ff7b7b';
          ctx.textAlign = 'center';
          ctx.fillText('DUEL', npcX, (isDwarf ? npcY - 26 : npcY - 46) + 8);
        } else if (state.spouseNpcId === npc.id) {
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#ff7b9c';
          ctx.textAlign = 'center';
          ctx.fillText('♥', npcX, isDwarf ? npcY - 19 : npcY - 37);
        }

        if (state.nearestNpcId === npc.id) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 1.5;
          if (isDwarf) {
            ctx.strokeRect(npcX - 16, npcY - 12, 32, 26);
          } else {
            ctx.strokeRect(npcX - 16, npcY - 28, 32, 42);
          }
          const roleTag =
            npc.isElder
              ? 'Elder '
              : npc.guardKind === 'archer'
                ? 'Archer '
                : npc.guardKind === 'spearman'
                  ? 'Spear '
                  : '';
          const spousePrefix = state.spouseNpcId === npc.id ? '♥ ' : '';
          const tagLabel = `[E] ${spousePrefix}${roleTag}${npc.name.split(' ')[0]}`;
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          const tagW = Math.max(82, ctx.measureText(tagLabel).width + 12);
          const tagY = isDwarf ? npcY - 25 : npcY - 44;
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(Math.round(npcX - tagW / 2), tagY, Math.round(tagW), 13);
          ctx.fillStyle = '#f7d66d';
          ctx.textAlign = 'center';
          ctx.fillText(tagLabel, npcX, tagY + 10);
        }
      },
    });
  }

  for (const m of state.mounts) {
    if (!isInViewport(m.x, m.y)) continue;
    actors.push({
      y: m.y,
      draw: () => {
        const customMount = state.mountSprites?.[m.mountId];
        const mSprite = getSpriteCanvas(
          isValidSpriteGrid(customMount) ? customMount : NAMED_SPRITES[m.mountId] || NAMED_SPRITES.ashwood_steed
        );
        const idleBreath = Math.sin(state.time * 2.2 + m.x * 0.04) * 0.5;
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 12, 15, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(Math.round(m.x), Math.round(m.y + idleBreath));
        ctx.scale(m.facing, 1);
        ctx.drawImage(mSprite, -20, -19, 40, 40);
        ctx.restore();

        if (state.nearestMountId === m.id) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(m.x - 20, m.y - 18, 40, 36);
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(m.x - 50, m.y - 36, 100, 14);
          ctx.fillStyle = '#f7d66d';
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(m.ownerId ? `[V] Mount ${m.name.split(' ')[0]}` : `Stable: ${m.name}`, m.x, m.y - 26);
        }
      },
    });
  }

  // Medieval Boats & Waterborne Vessels
  if (!state.zoneKind || state.zoneKind === 'overworld') {
    const factionCrest = state.playerFaction?.crest;
    for (const boat of state.boats ?? []) {
      if (!isInViewport(boat.x, boat.y, 72)) continue;
      const isPlayerAboard = state.activeBoatId === boat.id;
      actors.push({
        y: boat.y + (isPlayerAboard ? 2 : 0),
        draw: () => {
          const moving = isPlayerAboard && Boolean(state.player.isMoving);
          const bob = Math.sin(state.time * 2.6 + boat.x * 0.03 + boat.y * 0.02) * 1.4;
          const dir = boat.facing >= 0 ? 1 : -1;
          const bx = Math.round(boat.x);
          const by = Math.round(boat.y + bob);

          // Water wake rings & ripple streaks
          ctx.strokeStyle = moving ? 'rgba(190, 232, 255, 0.52)' : 'rgba(130, 198, 236, 0.32)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(bx, Math.round(boat.y + 8), boat.boatKind === 'rowboat' ? 18 : 26, 7.5, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (moving) {
            for (let wi = 0; wi < 3; wi++) {
              const age = (state.time * 3.5 + wi * 0.33) % 1;
              ctx.fillStyle = `rgba(212, 244, 255, ${(1 - age) * 0.55})`;
              ctx.fillRect(Math.round(bx - dir * (14 + age * 18)), Math.round(by + 4 + Math.sin(age * 6) * 2), 4, 2);
            }
          }

          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(dir, 1);

          const isPlayerOwned = Boolean(boat.ownerId);
          const sailPrimary = isPlayerOwned && factionCrest ? factionCrest.primaryColor : '#b8322f';
          const sailSecondary = isPlayerOwned && factionCrest ? factionCrest.secondaryColor : '#f2c96d';

          if (boat.boatKind === 'rowboat') {
            // Oak clinker hull
            ctx.fillStyle = '#2e1b0d';
            ctx.beginPath();
            ctx.moveTo(-16, 2);
            ctx.lineTo(17, 2);
            ctx.lineTo(12, 10);
            ctx.lineTo(-12, 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#8b5a2f';
            ctx.fillRect(-13, 1, 26, 6);
            ctx.fillStyle = '#b47d49';
            ctx.fillRect(-12, 1, 24, 2);
            ctx.fillStyle = '#5c381b';
            ctx.fillRect(-6, 3, 4, 3);
            ctx.fillRect(3, 3, 4, 3);
            // Sweeping ash oars
            const oarSweep = moving ? Math.sin(state.time * 9) * 4 : 0;
            ctx.strokeStyle = '#dfcaa7';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-3, 4);
            ctx.lineTo(-8 + oarSweep, 14);
            ctx.moveTo(4, 4);
            ctx.lineTo(9 - oarSweep, -6);
            ctx.stroke();
          } else {
            const isCog = boat.boatKind === 'cog';
            // Longship / Merchant Cog keel & timber hull
            ctx.fillStyle = '#24140a';
            ctx.beginPath();
            ctx.moveTo(-24, 2);
            ctx.lineTo(25, 2);
            ctx.lineTo(18, 12);
            ctx.lineTo(-18, 12);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = isCog ? '#7c4c27' : '#694022';
            ctx.fillRect(-20, 1, 40, 8);
            ctx.fillStyle = '#a66d3d';
            ctx.fillRect(-19, 1, 38, 2);
            // Carved prow figurehead & sternpost
            ctx.fillStyle = '#c99357';
            ctx.fillRect(20, -6, 4, 9);
            ctx.fillRect(-23, isCog ? -4 : -2, 4, 6);
            if (!isCog) {
              // Longship gilded dragon head & hull shields
              ctx.fillStyle = '#e8bd58';
              ctx.fillRect(21, -9, 5, 4);
              for (let sx = -12; sx <= 12; sx += 6) {
                ctx.fillStyle = sx % 12 === 0 ? sailPrimary : sailSecondary;
                ctx.fillRect(sx, 4, 4, 4);
              }
            } else {
              // Cog stern castle & crow's nest
              ctx.fillStyle = '#593418';
              ctx.fillRect(-22, -6, 9, 8);
              ctx.fillStyle = '#a8713f';
              ctx.fillRect(-21, -7, 7, 2);
            }
            // Mast & billowing square sail
            ctx.fillStyle = '#472a15';
            ctx.fillRect(-1, -28, 3, 30);
            ctx.fillStyle = '#85532c';
            ctx.fillRect(-12, -23, 25, 2);
            ctx.fillStyle = '#f2e8d4';
            ctx.fillRect(-11, -21, 23, 14);
            ctx.fillStyle = sailPrimary;
            ctx.fillRect(-5, -21, 11, 14);
            ctx.fillStyle = sailSecondary;
            ctx.fillRect(-2, -17, 5, 6);
            // Masthead pennant
            const flWave = Math.round(Math.sin(state.time * 6) * 1.5);
            ctx.fillStyle = sailPrimary;
            ctx.fillRect(2, -29, 7, 3 + Math.abs(flWave % 2));
          }
          ctx.restore();

          // Render Player seated inside boat when piloting
          if (isPlayerAboard) {
            const p = state.player;
            const baseGrid = isValidSpriteGrid(p.sprite) ? p.sprite : NAMED_SPRITES.hero;
            const spec = getLocalHeroPaperDollSpec({
              id: p.id,
              name: p.name,
              heroGrid: baseGrid,
              race: p.race,
              gender: p.gender,
              armorSprites: p.armorSprites,
              armorDefs: p.armorDefs,
            });
            const view: PaperDollView = p.facingView ?? (p.facing < 0 ? 'left' : 'right');
            ctx.save();
            ctx.translate(bx, by - 5);
            drawPaperDoll(ctx, spec, {
              view,
              baseViewGrids: p.paperDollViews,
              armorSprites: p.armorSprites,
              armorDefs: p.armorDefs,
              mounted: true,
              weaponSprite: p.weaponSprite,
              weaponKind: p.weaponKind,
              offhandWeaponSprite: p.offhandWeaponSprite,
              offhandWeaponKind: p.offhandWeaponKind,
              shieldSprite: !p.blocking ? p.shieldSprite : null,
              blocking: p.blocking,
              swingTimer: p.swingTimer,
              swingDuration: p.swingDuration,
              time: state.time,
            });
            ctx.restore();
          } else if (state.nearestBoatId === boat.id && !state.activeBoatId) {
            const prompt = `[E] / [V] Board ${boat.name}`;
            ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
            const pw = Math.max(96, ctx.measureText(prompt).width + 14);
            ctx.fillStyle = '#0d0f14';
            ctx.fillRect(Math.round(bx - pw / 2), Math.round(by - 36), Math.round(pw), 14);
            ctx.strokeStyle = '#6ec3f0';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(bx - pw / 2), Math.round(by - 36), Math.round(pw), 14);
            ctx.fillStyle = '#bae6fd';
            ctx.textAlign = 'center';
            ctx.fillText(prompt, bx, by - 26);
          }
        },
      });
    }
  }

  for (const an of state.animals ?? []) {
    if (an.dead) continue;
    if (!isInViewport(an.x, an.y, 40)) continue;
    actors.push({
      y: an.y,
      draw: () => {
        const zOff = an.z ?? 0;
        const moving = !an.flying && (Math.abs(an.vx) > 2 || Math.abs(an.vy) > 2);
        const trotBob = moving ? Math.abs(Math.sin(state.time * 9 + an.x * 0.05)) * 1.2 : 0;
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(an.x, an.y + 8, an.kind === 'bear' || an.kind === 'cow' ? 11 : 9, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (an.hostile) {
          ctx.strokeStyle = 'rgba(224, 85, 69, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(an.x, an.y + 8, 12, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(Math.round(an.x), Math.round(an.y - zOff - trotBob));
        drawAnimalPaperDoll(ctx, an, { time: state.time });
        ctx.restore();

        if (an.behaviorState === 'sleep') {
          const zFloat = Math.sin(state.time * 3 + an.homeTx) * 2;
          ctx.fillStyle = '#9fa4b5';
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('z', an.x + 8, an.y - 15 - zOff + zFloat);
        }

        if (an.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,90,80,0.45)';
          ctx.fillRect(an.x - 10, an.y - 13 - zOff, 20, 20);
        }

        if (an.hp < an.maxHp) {
          ctx.fillStyle = '#141013';
          ctx.fillRect(an.x - 11, an.y - 20 - zOff, 22, 3);
          ctx.fillStyle = an.hostile ? '#e05545' : '#63e6be';
          ctx.fillRect(an.x - 10, an.y - 19 - zOff, Math.round(20 * Math.max(0, an.hp / an.maxHp)), 1.5);
        }

        if (state.nearestAnimalId === an.id) {
          const sexTag = an.ageStage === 'young' ? 'Young' : an.sex === 'male' ? '♂' : '♀';
          const basePrompt =
            an.kind === 'cow' && an.ageStage !== 'young' && an.sex !== 'male'
              ? '[E] Milk Cow'
              : an.kind === 'sheep' && an.ageStage !== 'young'
                ? '[E] Shear Wool'
                : an.kind === 'chicken' && an.ageStage !== 'young' && an.sex !== 'male'
                  ? '[E] Gather Egg'
                  : an.kind === 'cat'
                    ? '[E] Pet Cat'
                    : an.kind === 'pig' && an.ageStage !== 'young'
                      ? '[E] Nudge Pig'
                      : '';
          const prompt = basePrompt
            ? `${basePrompt} (${sexTag})`
            : an.townOwned
              ? `${an.name} (${sexTag})`
              : '';
          if (prompt) {
            ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
            const pw = Math.max(84, ctx.measureText(prompt).width + 12);
            ctx.fillStyle = '#0d0f14';
            ctx.fillRect(Math.round(an.x - pw / 2), an.y - 32 - zOff, Math.round(pw), 13);
            ctx.fillStyle = '#f7d66d';
            ctx.textAlign = 'center';
            ctx.fillText(prompt, an.x, an.y - 22 - zOff);
          }
        }
      },
    });
  }

  // Merchants' Guild Trade Caravans (Overworld)
  if (!state.zoneKind || state.zoneKind === 'overworld') {
    for (const caravan of state.caravans ?? []) {
      if (caravan.virtualized) continue;
      if (!isInViewport(caravan.x, caravan.y, 64)) continue;
      actors.push({
        y: caravan.y,
        draw: () => {
          const cx = Math.round(caravan.x);
          const cy = Math.round(caravan.y);
          const dir = caravan.facing >= 0 ? 1 : -1;
          const moving = caravan.status !== 'loading';
          const wheelSpin = moving ? state.time * 7 : 0;
          const cargoTotal = getCaravanCargoTotal(caravan.cargo);

          // Wagon & team shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
          ctx.beginPath();
          ctx.ellipse(cx + dir * 2, cy + 12, 26, 7, 0, 0, Math.PI * 2);
          ctx.fill();

          // Draft steed pulling ahead of wagon
          const horseX = cx + dir * 19;
          const horseBob = moving ? Math.abs(Math.sin(state.time * 8)) * 1.4 : 0;
          const mSprite = getSpriteCanvas(NAMED_SPRITES.ashwood_steed);
          ctx.save();
          ctx.translate(horseX, Math.round(cy - 2 - horseBob));
          ctx.scale(dir, 1);
          ctx.drawImage(mSprite, -15, -15, 30, 30);
          ctx.restore();

          // Harness pole connecting wagon to horse
          ctx.strokeStyle = '#573a24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx - dir * 2, cy + 3);
          ctx.lineTo(horseX - dir * 5, cy + 3);
          ctx.stroke();

          // Covered Guild Wagon
          const wx = cx - dir * 9;
          const wy = cy - 4;
          // Timber bed
          ctx.fillStyle = '#5c3c24';
          ctx.fillRect(wx - 15, wy - 3, 30, 10);
          ctx.strokeStyle = '#2d1c10';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx - 15, wy - 3, 30, 10);

          // Canvas canopy + Guild burgundy stripe
          ctx.fillStyle = '#ddd1ba';
          ctx.beginPath();
          ctx.roundRect(wx - 14, wy - 17, 28, 15, [7, 7, 1, 1]);
          ctx.fill();
          ctx.strokeStyle = '#857761';
          ctx.stroke();

          // Guild emblem band
          ctx.fillStyle = caravan.status === 'loading' ? '#b8762a' : '#9c2c2c';
          ctx.fillRect(wx - 13, wy - 11, 26, 3);
          ctx.fillStyle = '#f7d66d';
          ctx.fillRect(wx - 2, wy - 12, 4, 5);

          // Glowing wagon lantern
          ctx.fillStyle = '#f7d66d';
          ctx.fillRect(wx + dir * 13, wy - 5, 3, 4);

          // Spoked wheels
          for (const wheelOff of [-9, 9]) {
            const wheelX = wx + wheelOff;
            const wheelY = wy + 8;
            ctx.fillStyle = '#3b2616';
            ctx.beginPath();
            ctx.arc(wheelX, wheelY, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#8a603b';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            // Spokes
            ctx.beginPath();
            for (let s = 0; s < 2; s++) {
              const ang = wheelSpin + (s * Math.PI) / 2;
              ctx.moveTo(wheelX - Math.cos(ang) * 4, wheelY - Math.sin(ang) * 4);
              ctx.lineTo(wheelX + Math.cos(ang) * 4, wheelY + Math.sin(ang) * 4);
            }
            ctx.stroke();
          }

          // Compact Guild Driver beside wagon seat
          ctx.fillStyle = '#7c5333';
          ctx.fillRect(wx + dir * 10 - 3, wy - 9, 6, 7);
          ctx.fillStyle = '#f0c7a4';
          ctx.fillRect(wx + dir * 10 - 2, wy - 13, 4, 4);

          // Caravan Overhead Banner when nearby or in transit
          const nearPlayer = Math.hypot(cx - state.player.x, cy - state.player.y) <= 340;
          if (nearPlayer || moving) {
            const activeEscorts = (caravan.escorts ?? []).filter((e) => !(e.downedTimer && e.downedTimer > 0)).length;
            const escTag = activeEscorts > 0 ? ` · ${activeEscorts} Escorts` : '';
            const label =
              caravan.status === 'loading'
                ? `${caravan.homeTownName} Caravan (${cargoTotal}/${caravan.capacity} Waiting)`
                : caravan.status === 'traveling_outbound'
                  ? `Guild Caravan -> ${caravan.targetName} (${cargoTotal}/${caravan.capacity}${escTag})`
                  : `Guild Caravan -> ${caravan.homeTownName} (Return${escTag})`;
            ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
            const tw = Math.max(106, ctx.measureText(label).width + 12);
            ctx.fillStyle = 'rgba(13, 15, 20, 0.88)';
            ctx.fillRect(Math.round(cx - tw / 2), cy - 37, Math.round(tw), 14);
            ctx.strokeStyle = caravan.status === 'loading' ? '#f29d38' : '#cfa16b';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(cx - tw / 2), cy - 37, Math.round(tw), 14);
            ctx.fillStyle =
              caravan.status === 'loading'
                ? '#f29d38'
                : caravan.status === 'traveling_outbound'
                  ? '#f7d66d'
                  : '#74c0fc';
            ctx.textAlign = 'center';
            ctx.fillText(label, cx, cy - 27);
          }
        },
      });

      // Armed Guild Escort guards accompanying this caravan
      for (const esc of caravan.escorts ?? []) {
        if (esc.downedTimer && esc.downedTimer > 0) continue;
        if (!isInViewport(esc.x, esc.y)) continue;
        actors.push({
          y: esc.y,
          draw: () => {
            const spriteKey =
              esc.kind === 'archer'
                ? 'guard_archer'
                : esc.kind === 'mounted_warden'
                  ? 'guildmaster'
                  : 'guard_spearman';
            const spec = getNpcPaperDollSpec(esc, {
              id: esc.id,
              name: esc.name,
              spriteKey,
              occupation: 'guard',
            });
            const isMounted = esc.kind === 'mounted_warden';
            const escMoving = caravan.status !== 'loading';
            ctx.fillStyle = 'rgba(0,0,0,0.38)';
            ctx.fillRect(esc.x - 10, esc.y + 10, 20, 5);
            ctx.save();
            ctx.translate(Math.round(esc.x), Math.round(esc.y));
            if (isMounted) {
              ctx.save();
              ctx.scale(esc.facing || 1, 1);
              ctx.drawImage(getSpriteCanvas(NAMED_SPRITES.warhorse), -16, -10, 32, 32);
              ctx.restore();
              ctx.translate(0, -9);
            }
            ctx.scale(esc.facing || 1, 1);
            drawPaperDoll(ctx, spec, {
              mounted: isMounted,
              walkPhase: escMoving ? state.time * 1.15 : 0,
              isMoving: escMoving || esc.swingTimer > 0,
              weaponSprite: esc.kind === 'archer' ? NAMED_SPRITES.crossbow : NAMED_SPRITES.spear,
              weaponKind: esc.kind === 'archer' ? 'crossbow' : 'spear',
              shieldSprite: esc.kind === 'archer' ? null : NAMED_SPRITES.shield,
              swingTimer: esc.swingTimer,
              swingDuration: 0.24,
            });
            ctx.restore();
            if (esc.hitFlash > 0) {
              ctx.fillStyle = 'rgba(255,90,90,0.45)';
              ctx.fillRect(esc.x - 11, esc.y - 24, 22, 34);
            }
            if (esc.hp < esc.maxHp) {
              ctx.fillStyle = '#141013';
              ctx.fillRect(esc.x - 12, esc.y - 31, 24, 3);
              ctx.fillStyle = '#e8b948';
              ctx.fillRect(esc.x - 11, esc.y - 30, Math.round(22 * Math.max(0, esc.hp / esc.maxHp)), 1.5);
            }
          },
        });
      }
    }
  }

  for (const col of state.colonists) {
    if (!isInViewport(col.x, col.y)) continue;
    actors.push({
      y: col.y,
      draw: () => {
        const spec = getNpcPaperDollSpec(col, {
          id: col.id,
          name: col.name,
          spriteKey: col.spriteKey,
          occupation: col.role,
          race: col.race,
          gender: col.gender,
        });
        const moving = Math.hypot(col.vx ?? 0, col.vy ?? 0) > 2;
        const isColDwarf = col.race === 'dwarf';
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(col.x - 10, col.y + 10, 20, 5);
        ctx.save();
        ctx.translate(Math.round(col.x), Math.round(col.y));
        ctx.scale(col.facing || 1, 1);
        drawPaperDoll(ctx, spec, {
          walkPhase: state.time * 0.9,
          isMoving: moving,
          swingTimer: col.attackCooldown > 0.7 ? Math.min(0.3, col.attackCooldown - 0.7) : 0,
          swingDuration: 0.3,
        });
        ctx.restore();
        if (col.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,80,80,0.45)';
          if (isColDwarf) {
            ctx.fillRect(col.x - 12, col.y - 10, 24, 22);
          } else {
            ctx.fillRect(col.x - 12, col.y - 26, 24, 38);
          }
        }
        if (col.hp < col.maxHp) {
          const colHpY = isColDwarf ? col.y - 17 : col.y - 33;
          ctx.fillStyle = '#141013';
          ctx.fillRect(col.x - 14, colHpY, 28, 4);
          ctx.fillStyle = '#598c4e';
          ctx.fillRect(col.x - 13, colHpY + 1, Math.round(26 * (col.hp / col.maxHp)), 2);
        }
        if (col.stance === 'follow_hero') {
          const markY = isColDwarf ? col.y - 23 : col.y - 38;
          ctx.fillStyle = '#141013';
          ctx.fillRect(Math.round(col.x) - 3, Math.round(markY) - 3, 6, 6);
          ctx.fillStyle = '#f2cf78';
          ctx.fillRect(Math.round(col.x) - 2, Math.round(markY) - 2, 4, 4);
        } else if (col.isSpouse || state.spouseNpcId === col.id) {
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#ff7b9c';
          ctx.textAlign = 'center';
          ctx.fillText('♥', col.x, isColDwarf ? col.y - 19 : col.y - 37);
        }
        if (state.nearestNpcId === col.id) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 1.5;
          if (isColDwarf) {
            ctx.strokeRect(col.x - 16, col.y - 12, 32, 26);
          } else {
            ctx.strokeRect(col.x - 16, col.y - 28, 32, 42);
          }
          const profLabel =
            col.profession && col.profession !== 'unassigned'
              ? `${col.profession.charAt(0).toUpperCase()}${col.profession.slice(1)} `
              : '';
          const spousePrefix = col.isSpouse || state.spouseNpcId === col.id ? '♥ ' : '';
          const tagLabel = `[E] ${spousePrefix}${profLabel}${col.name.split(' ')[0]}`;
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          const tagW = Math.max(82, ctx.measureText(tagLabel).width + 12);
          const tagY = isColDwarf ? col.y - 25 : col.y - 44;
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(Math.round(col.x - tagW / 2), tagY, Math.round(tagW), 13);
          ctx.fillStyle = '#f7d66d';
          ctx.textAlign = 'center';
          ctx.fillText(tagLabel, col.x, tagY + 10);
        }
      },
    });
  }

  for (const en of state.enemies) {
    if (!isInViewport(en.x, en.y, 56)) continue;
    actors.push({
      y: en.y,
      draw: () => {
        const isDemonKing = en.kind === 'demon_king';
        const isDemonGen = en.kind === 'demon_general';
        const isWideMob =
          isDemonKing ||
          isDemonGen ||
          en.kind === 'orc_brute' ||
          en.kind === 'plague_rider' ||
          en.kind === 'frost_wyvern' ||
          en.kind === 'sun_griffin' ||
          en.kind === 'ember_phoenix' ||
          en.kind === 'mire_basilisk';
        const barLift = isDemonKing ? 28 : isDemonGen ? 12 : en.kind === 'orc_brute' ? 5 : 0;
        ctx.fillStyle = isDemonKing
          ? 'rgba(180, 22, 42, 0.42)'
          : en.kind === 'ember_phoenix' || isDemonGen
            ? 'rgba(255, 110, 28, 0.28)'
            : 'rgba(0,0,0,0.45)';
        const shadowW = isDemonKing ? 44 : isWideMob ? 28 : 20;
        ctx.fillRect(en.x - shadowW / 2, en.y + (isDemonKing ? 13 : 10), shadowW, isDemonKing ? 7 : 5);

        if (en.windupTimer > 0) {
          const telegraphColor =
            isDemonKing || isDemonGen
              ? '#ff4d2e'
              : en.kind === 'necromancer'
                ? '#b678db'
                : en.kind === 'frost_wyvern' || en.kind === 'mana_slime'
                  ? '#7aeaff'
                  : en.kind === 'forest_dryad' || en.kind === 'mire_basilisk'
                    ? '#6be87a'
                    : en.kind === 'ember_phoenix' || en.kind === 'sun_griffin'
                      ? '#ffae3b'
                      : '#e05545';
          const baseRadius = isDemonKing ? 34 : isWideMob ? 19 : 16;
          const cy = en.y - (isDemonKing ? 8 : 0);
          const aimAng = en.lookAngle ?? (en.facing >= 0 ? 0 : Math.PI);
          ctx.save();
          ctx.fillStyle = telegraphColor;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(en.x, cy);
          ctx.arc(en.x, cy, baseRadius + 14, aimAng - 0.72, aimAng + 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = telegraphColor;
          ctx.lineWidth = isDemonKing ? 3 : 2;
          ctx.beginPath();
          ctx.arc(en.x, cy, baseRadius + Math.sin(state.time * 28) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.65;
          const shrinkR = Math.max(6, baseRadius * (0.45 + Math.min(1, en.windupTimer / 0.6) * 0.65));
          ctx.beginPath();
          ctx.arc(en.x, cy, shrinkR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (en.kind === 'crypt_knight' && en.staggerTimer <= 0 && en.aiState === 'hunt') {
          const guardAng = en.lookAngle ?? (en.facing >= 0 ? 0 : Math.PI);
          ctx.strokeStyle = 'rgba(180, 198, 224, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(en.x, en.y - 4, 15, guardAng - 0.85, guardAng + 0.85);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(Math.round(en.x), Math.round(en.y));
        drawEnemyPaperDoll(ctx, en, { time: state.time });
        ctx.restore();

        if (en.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          const hw = isDemonKing ? 22 : 11;
          ctx.fillRect(en.x - hw, en.y - 22 - barLift, hw * 2, 32 + barLift);
        }
        if (en.staggerTimer > 0) {
          ctx.fillStyle = '#f7d66d';
          ctx.font = '700 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('STAGGER', en.x, en.y - 35 - barLift);
        } else if (en.aiState === 'flee') {
          ctx.fillStyle = '#f29d38';
          ctx.font = '700 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('FLEE', en.x, en.y - 35 - barLift);
        }
        if (en.hp < en.maxHp || en.isBoss || en.isElite || en.level > 1) {
          ctx.fillStyle = isDemonKing ? '#ff8b6b' : en.isBoss ? '#f7d66d' : en.isElite ? '#f29d38' : '#b8b3a8';
          ctx.font = isDemonKing ? '700 10px "JetBrains Mono", monospace' : '600 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          const tag = isDemonKing
            ? `MALGORTH Lv.${en.level}`
            : en.isElite && !en.isBoss
              ? `★Lv.${en.level}`
              : `Lv.${en.level}`;
          ctx.fillText(tag, en.x, en.y - (en.hp < en.maxHp ? 32 : 26) - barLift);
        }
        if (en.hp < en.maxHp) {
          const bw = isDemonKing ? 48 : isDemonGen ? 36 : 28;
          ctx.fillStyle = '#141013';
          ctx.fillRect(en.x - bw / 2, en.y - 28 - barLift, bw, isDemonKing ? 5 : 4);
          ctx.fillStyle = isDemonKing ? '#ff4d2e' : en.isElite ? '#f29d38' : '#e05545';
          ctx.fillRect(en.x - bw / 2 + 1, en.y - 27 - barLift, Math.round((bw - 2) * Math.max(0, en.hp / en.maxHp)), isDemonKing ? 3 : 2);
        }
      },
    });
  }

  for (const rp of state.remotePlayers.values()) {
    if (!isInViewport(rp.x, rp.y)) continue;
    actors.push({
      y: rp.y,
      draw: () => {
        const spec = buildPortraitAlignedHeroPaperDollSpec({
          id: rp.id,
          name: rp.name,
          heroGrid: isValidSpriteGrid(rp.sprite) ? rp.sprite : NAMED_SPRITES.hero,
          race: rp.race,
          gender: rp.gender,
        });
        const isRemoteDwarf = rp.race === 'dwarf';
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 12, isRemoteDwarf ? 9 : 11, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        if (rp.stealthing) ctx.globalAlpha = 0.55;
        ctx.translate(Math.round(rp.x), Math.round(rp.y));
        ctx.scale(1, rp.stealthing ? 0.88 : 1);
        drawPaperDoll(ctx, spec, {
          view: rp.facing < 0 ? 'left' : 'right',
          swingTimer: rp.swingTimer,
          blocking: rp.blocking,
          time: state.time,
        });
        ctx.restore();
        ctx.fillStyle = '#f7d66d';
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rp.name, rp.x, isRemoteDwarf ? rp.y - 16 : rp.y - 32);
      },
    });
  }

  // Local Player (rendered inside boat above if sailing, otherwise normal/mounted)
  if (!state.activeBoatId) {
  actors.push({
    y: state.player.y,
    draw: () => {
      const p = state.player;
      const baseGrid = isValidSpriteGrid(p.sprite) ? p.sprite : NAMED_SPRITES.hero;
      const spec = getLocalHeroPaperDollSpec({
        id: p.id,
        name: p.name,
        heroGrid: baseGrid,
        race: p.race,
        gender: p.gender,
        armorSprites: p.armorSprites,
        armorDefs: p.armorDefs,
      });
      const isMounted = Boolean(p.activeMount && p.activeMount !== 'none' && NAMED_SPRITES[p.activeMount]);
      const isPlayerDwarf = p.race === 'dwarf';
      const view: PaperDollView = p.facingView ?? (p.facing < 0 ? 'left' : 'right');

      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.beginPath();
      ctx.ellipse(
        p.x,
        p.y + (isMounted ? 13 : 12),
        isMounted ? 16 : isPlayerDwarf ? 9.5 : 11,
        isMounted ? 4.8 : 3.8,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const timedActionOpt = p.timedAction
        ? {
            kind: p.timedAction.kind,
            progress:
              p.timedAction.duration > 0
                ? Math.min(1, Math.max(0, p.timedAction.elapsed / p.timedAction.duration))
                : 1,
            itemSprite: p.timedAction.itemId ? ITEM_SPRITES[p.timedAction.itemId] ?? null : null,
          }
        : null;

      ctx.save();
      if (p.stealthing) ctx.globalAlpha = 0.55;
      else if (p.dodgeIframes && p.dodgeIframes > 0) ctx.globalAlpha = 0.72;
      ctx.translate(Math.round(p.x), Math.round(p.y));
      ctx.scale(1, p.stealthing ? 0.88 : 1);
      if (isMounted) {
        const customMount = state.mountSprites?.[p.activeMount];
        const mSprite = getSpriteCanvas(
          isValidSpriteGrid(customMount) ? customMount : NAMED_SPRITES[p.activeMount]
        );
        const mountBob = p.isMoving
          ? Math.abs(Math.sin(p.walkPhase * 11)) * 2.2
          : Math.sin(state.time * 2.3) * 0.5;
        const mountTilt = p.isMoving ? Math.cos(p.walkPhase * 11) * 0.045 : 0;
        if (p.isMoving) {
          for (let di = 0; di < 2; di++) {
            const age = (state.time * 4.5 + di * 0.5) % 1;
            const dx = -p.facing * (12 + age * 14);
            const dy = 11 - age * 4;
            ctx.fillStyle = `rgba(196, 178, 146, ${(1 - age) * 0.42})`;
            ctx.fillRect(Math.round(dx), Math.round(dy), 3, 2);
          }
        }
        ctx.save();
        ctx.translate(0, -Math.round(mountBob));
        ctx.scale(p.facing, 1);
        ctx.rotate(mountTilt);
        ctx.drawImage(mSprite, -21, -14, 42, 42);
        ctx.restore();
        ctx.translate(0, -11 - Math.round(mountBob * 0.85));
        drawPaperDoll(ctx, spec, {
          view,
          baseViewGrids: p.paperDollViews,
          armorSprites: p.armorSprites,
          armorDefs: p.armorDefs,
          mounted: true,
          weaponSprite: p.weaponSprite,
          weaponKind: p.weaponKind,
          offhandWeaponSprite: p.offhandWeaponSprite,
          offhandWeaponKind: p.offhandWeaponKind,
          shieldSprite: !p.blocking ? p.shieldSprite : null,
          blocking: p.blocking,
          swingTimer: p.swingTimer,
          swingDuration: p.swingDuration,
          time: state.time,
          timedAction: timedActionOpt,
        });
      } else {
        drawPaperDoll(ctx, spec, {
          view,
          baseViewGrids: p.paperDollViews,
          armorSprites: p.armorSprites,
          armorDefs: p.armorDefs,
          walkPhase: p.walkPhase,
          isMoving: p.isMoving,
          weaponSprite: p.weaponSprite,
          weaponKind: p.weaponKind,
          offhandWeaponSprite: p.offhandWeaponSprite,
          offhandWeaponKind: p.offhandWeaponKind,
          shieldSprite: !p.blocking ? p.shieldSprite : null,
          blocking: p.blocking,
          swingTimer: p.swingTimer,
          swingDuration: p.swingDuration,
          time: state.time,
          timedAction: timedActionOpt,
        });
      }
      ctx.restore();

      if (p.timedAction) {
        const ratio =
          p.timedAction.duration > 0
            ? Math.min(1, Math.max(0, p.timedAction.elapsed / p.timedAction.duration))
            : 1;
        const barW = 36;
        const barY = isPlayerDwarf ? p.y - 20 : p.y - 34;
        ctx.fillStyle = 'rgba(13, 15, 20, 0.9)';
        ctx.fillRect(Math.round(p.x - barW / 2) - 1, Math.round(barY) - 1, barW + 2, 6);
        ctx.fillStyle =
          p.timedAction.kind === 'remedy'
            ? '#52b869'
            : p.timedAction.kind === 'drink'
              ? '#63a6c9'
              : p.timedAction.kind === 'study'
                ? '#c084fc'
                : p.timedAction.kind === 'intimacy'
                  ? '#f472b6'
                  : p.timedAction.kind === 'sleep'
                    ? '#818cf8'
                    : '#f29d38';
        ctx.fillRect(Math.round(p.x - barW / 2), Math.round(barY), Math.round(barW * ratio), 4);
      }

      if (p.hitFlash > 0) {
        ctx.fillStyle = 'rgba(224, 85, 69, 0.55)';
        if (isPlayerDwarf) {
          ctx.fillRect(p.x - 12, p.y - 10, 24, 22);
        } else {
          ctx.fillRect(p.x - 12, p.y - 26, 24, 38);
        }
      } else if (p.dodgeIframes && p.dodgeIframes > 0) {
        ctx.strokeStyle = 'rgba(247, 214, 109, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, isPlayerDwarf ? p.y + 2 : p.y - 4, isPlayerDwarf ? 14 : 17, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Weapon swing visual (thrust trail for spear/knuckles/dagger, layered arc for sword/axe/mace, plus dual-wield offhand)
      if (p.swingTimer > 0) {
        const progress = 1 - p.swingTimer / Math.max(0.05, p.swingDuration);
        const fade = Math.max(0.15, 1 - Math.abs(progress - 0.5) * 1.4);
        const wKind = p.weaponKind ?? 'sword';
        const wSprite = getSpriteCanvas(isValidSpriteGrid(p.weaponSprite) ? p.weaponSprite : NAMED_SPRITES.sword);
        const swingCenterY = isPlayerDwarf ? p.y + 3 : p.y;
        const wDrawSize = isPlayerDwarf ? 16 : 24;

        if (wKind === 'spear' || wKind === 'knuckles' || wKind === 'dagger') {
          const reachDist =
            (wKind === 'spear' ? 16 + Math.sin(progress * Math.PI) * 26 : 14 + Math.sin(progress * Math.PI) * 14) *
            (isPlayerDwarf ? 0.72 : 1);
          // Thrust streak lines
          ctx.save();
          ctx.strokeStyle = `rgba(255, 240, 196, ${0.55 * fade})`;
          ctx.lineWidth = wKind === 'spear' ? 2.5 : 2;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(p.aimAngle) * (reachDist * 0.35), swingCenterY + Math.sin(p.aimAngle) * (reachDist * 0.35));
          ctx.lineTo(p.x + Math.cos(p.aimAngle) * (reachDist + 6), swingCenterY + Math.sin(p.aimAngle) * (reachDist + 6));
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.translate(p.x + Math.cos(p.aimAngle) * reachDist, swingCenterY + Math.sin(p.aimAngle) * reachDist);
          ctx.rotate(p.aimAngle + Math.PI / 4);
          ctx.drawImage(wSprite, -wDrawSize / 2, -wDrawSize / 2, wDrawSize, wDrawSize);
          ctx.restore();
        } else {
          const swingOffset = (progress - 0.5) * (wKind === 'axe' || wKind === 'mace' ? 1.9 : 1.6);
          const angle = p.aimAngle + swingOffset;
          const swingRadius = isPlayerDwarf ? 14 : 20;
          const arcR = isPlayerDwarf ? 19 : 27;

          // Multi-layered crescent slash trail
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle =
            wKind === 'axe'
              ? `rgba(224, 85, 69, ${0.38 * fade})`
              : `rgba(247, 214, 109, ${0.38 * fade})`;
          ctx.lineWidth = wKind === 'axe' || wKind === 'mace' ? 7 : 5.5;
          ctx.beginPath();
          ctx.arc(p.x, swingCenterY, arcR, p.aimAngle - 0.95, angle + 0.12);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 248, 224, ${0.82 * fade})`;
          ctx.lineWidth = wKind === 'axe' || wKind === 'mace' ? 2.2 : 1.8;
          ctx.beginPath();
          ctx.arc(p.x, swingCenterY, arcR + 1.5, Math.max(p.aimAngle - 0.9, angle - 0.85), angle + 0.14);
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.translate(p.x + Math.cos(angle) * swingRadius, swingCenterY + Math.sin(angle) * swingRadius);
          ctx.rotate(angle + Math.PI / 4);
          ctx.drawImage(wSprite, -wDrawSize / 2, -wDrawSize / 2, wDrawSize, wDrawSize);
          ctx.restore();
        }

        // Dual-wield offhand counter-slash
        if (isValidSpriteGrid(p.offhandWeaponSprite)) {
          const owSprite = getSpriteCanvas(p.offhandWeaponSprite);
          const oKind = p.offhandWeaponKind ?? 'dagger';
          const oOffset = (0.5 - progress) * (oKind === 'axe' || oKind === 'mace' ? 1.7 : 1.45);
          const oAngle = p.aimAngle + oOffset;
          const oSize = isPlayerDwarf ? 14 : 21;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(116, 218, 247, ${0.42 * fade})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(p.x, swingCenterY, isPlayerDwarf ? 15 : 22, p.aimAngle - 0.72, p.aimAngle + 0.72);
          ctx.stroke();
          ctx.strokeStyle = `rgba(232, 250, 255, ${0.78 * fade})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, swingCenterY, isPlayerDwarf ? 16 : 23, p.aimAngle - 0.55, p.aimAngle + 0.55);
          ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.translate(p.x + Math.cos(oAngle) * (isPlayerDwarf ? 11 : 17), swingCenterY + Math.sin(oAngle) * (isPlayerDwarf ? 11 : 17));
          ctx.rotate(oAngle + Math.PI / 4);
          ctx.drawImage(owSprite, -oSize / 2, -oSize / 2, oSize, oSize);
          ctx.restore();
        }
      }

      if (p.blocking) {
        const blockCenterY = isPlayerDwarf ? p.y + 3 : p.y;
        const blockDist = isPlayerDwarf ? 10 : 15;
        const blockSize = isPlayerDwarf ? 14 : 20;
        const bx = p.x + Math.cos(p.aimAngle) * blockDist;
        const by = blockCenterY + Math.sin(p.aimAngle) * blockDist;
        if (isValidSpriteGrid(p.shieldSprite)) {
          const sSprite = getSpriteCanvas(p.shieldSprite);
          ctx.drawImage(sSprite, Math.round(bx - blockSize / 2), Math.round(by - blockSize / 2), blockSize, blockSize);
        } else {
          // Weapon/dual-wield parry guard
          const guardSprite = getSpriteCanvas(
            isValidSpriteGrid(p.offhandWeaponSprite)
              ? p.offhandWeaponSprite
              : isValidSpriteGrid(p.weaponSprite)
                ? p.weaponSprite
                : NAMED_SPRITES.sword
          );
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(p.aimAngle - Math.PI / 3);
          ctx.drawImage(guardSprite, -blockSize / 2, -blockSize / 2, blockSize, blockSize);
          ctx.restore();
        }
        if (p.parryWindow > 0) {
          const parryR = isPlayerDwarf ? 14 : 21;
          ctx.strokeStyle = 'rgba(247, 214, 109, 0.88)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, blockCenterY, parryR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#fff5cc';
          for (let si = 0; si < 4; si++) {
            const sa = state.time * 6 + (si * Math.PI) / 2;
            const sx = Math.round(p.x + Math.cos(sa) * parryR);
            const sy = Math.round(blockCenterY + Math.sin(sa) * parryR);
            ctx.fillRect(sx - 1, sy, 3, 1);
            ctx.fillRect(sx, sy - 1, 1, 3);
          }
        }
      }
    },
  });
  }

  for (const child of state.children ?? []) {
    if (!isInViewport(child.x, child.y)) continue;
    actors.push({
      y: child.y,
      draw: () => {
        const isBaby = child.stage === 'baby' || (child.stage as string) === 'infant';
        const childScale = getChildPaperDollScale(child.stage, child.race);
        const baseSpec = getNpcPaperDollSpec(child, {
          id: child.id,
          name: child.name,
          spriteKey: 'villager',
          occupation: 'villager',
          race: child.race,
          gender: child.gender,
        });
        const adultTool: PaperDollHeldTool =
          child.stage === 'adult'
            ? child.learnedSkill?.toLowerCase().includes('forge') || child.learnedSkill?.toLowerCase().includes('smith')
              ? 'hammer'
              : child.learnedSkill?.toLowerCase().includes('arcane') || child.learnedSkill?.toLowerCase().includes('alchemy')
                ? 'staff'
                : child.learnedSkill?.toLowerCase().includes('wood') || child.learnedSkill?.toLowerCase().includes('forest')
                  ? 'axe'
                  : child.learnedSkill?.toLowerCase().includes('sword') || child.learnedSkill?.toLowerCase().includes('guard')
                    ? 'spear'
                    : 'ledger'
            : 'none';
        const spec = {
          ...baseSpec,
          skin: child.skinColor,
          hair: child.hairColor,
          eye: child.eyeColor,
          beard: child.stage === 'adult' && child.gender === 'male' ? child.hairColor : undefined,
          beardHi: undefined,
          headgear: 'none' as const,
          heldTool: adultTool,
          spriteScaleX: childScale.scaleX,
          spriteScaleY: childScale.scaleY,
        };
        const shadowW = isBaby ? 20 : Math.max(10, Math.round(18 * childScale.scaleX));
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.fillRect(Math.round(child.x - shadowW / 2), Math.round(child.y + 10), shadowW, 4);
        ctx.save();
        ctx.translate(Math.round(child.x), Math.round(child.y));
        if (isBaby) {
          drawBabyCradleSprite(ctx, {
            skinColor: child.skinColor,
            hairColor: child.hairColor,
            eyeColor: child.eyeColor,
            race: child.race,
            clothColor: baseSpec.chestMain,
            time: state.time,
          });
        } else {
          ctx.scale(child.facing || 1, 1);
          drawPaperDoll(ctx, spec, {
            walkPhase: child.walkPhase ?? 0,
            isMoving: child.schedulePhase !== 'rest' && (Math.abs(child.vx ?? 0) > 1 || Math.abs(child.vy ?? 0) > 1),
            hideHeldTool: child.stage !== 'adult',
            childStage: child.stage,
            time: state.time,
          });
        }
        ctx.restore();

        if (state.nearestChildId === child.id) {
          const boxH = isBaby ? 18 : Math.max(14, Math.round(34 * childScale.scaleY));
          ctx.strokeStyle = '#f7b2d9';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(
            Math.round(child.x - shadowW * 0.75),
            Math.round(child.y + 12 - boxH - 4),
            Math.round(shadowW * 1.5),
            boxH + 4
          );
          const tagLabel = `[E] ${child.name} (${getChildStageLabel(child.stage)})`;
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          const tagW = Math.max(82, ctx.measureText(tagLabel).width + 12);
          const tagY = Math.round(child.y + 12 - boxH - 18);
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(Math.round(child.x - tagW / 2), tagY, Math.round(tagW), 13);
          ctx.fillStyle = '#f7b2d9';
          ctx.textAlign = 'center';
          ctx.fillText(tagLabel, Math.round(child.x), tagY + 10);
        }
      },
    });
  }

  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();

  if (state.nearestStation) {
    const st = state.nearestStation;
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(st.x - 48, st.y - 30, 96, 14);
    ctx.strokeStyle = '#f29d38';
    ctx.lineWidth = 1;
    ctx.strokeRect(st.x - 48, st.y - 30, 96, 14);
    ctx.fillStyle = '#f7d66d';
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[E] ${st.label}`, st.x, st.y - 20);
  }

  // 4. Projectiles
  for (const proj of state.projectiles) {
    if (!isInViewport(proj.x, proj.y, proj.radius + 12)) continue;
    const elevOffset = proj.elevated ? -4 : 0;
    if (proj.elevated) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(proj.x, proj.y + 5, proj.radius + 1, Math.max(2, proj.radius * 0.55), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const arrowVariant = resolveProjectileArrowVariant(proj);
    if (arrowVariant) {
      if (arrowVariant === 'fire_arrow') {
        ctx.fillStyle = 'rgba(242, 157, 56, 0.28)';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y + elevOffset, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      const arrowGrid = getArrowSpriteForVelocity(arrowVariant, proj.vx, proj.vy);
      const s = getSpriteCanvas(arrowGrid);
      ctx.drawImage(s, Math.round(proj.x - 8), Math.round(proj.y - 8 + elevOffset), 16, 16);
    } else if (isValidSpriteGrid(proj.sprite)) {
      if (proj.kind === 'spell') {
        ctx.save();
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y + elevOffset, Math.max(9, proj.radius + 4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const s = getSpriteCanvas(proj.sprite);
      const sz = proj.radius >= 12 ? 26 : 20;
      ctx.drawImage(s, Math.round(proj.x - sz / 2), Math.round(proj.y - sz / 2 + elevOffset), sz, sz);
    } else {
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y + elevOffset, proj.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4.5 Foreground Skill VFX (Billowing Smoke Veil clouds, Slash Arcs, Shockwaves, Dash Trails & Shield Wards)
  if (state.skillEffects && state.skillEffects.length > 0) {
    for (const fx of state.skillEffects) {
      if (fx.age >= fx.duration) continue;
      if (fx.kind === 'dash_trail') {
        const tx = fx.toX ?? fx.x;
        const ty = fx.toY ?? fx.y;
        const a = Math.max(0, 1 - fx.age / Math.max(0.01, fx.duration));
        ctx.save();
        ctx.globalAlpha = a * 0.72;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4 * a + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        // Fading afterimage echoes along dash vector
        const steps = 4;
        for (let i = 0; i < steps; i++) {
          const frac = i / steps;
          const ex = fx.x + (tx - fx.x) * frac;
          const ey = fx.y + (ty - fx.y) * frac;
          ctx.globalAlpha = a * (0.2 + frac * 0.32);
          ctx.fillStyle = fx.secondaryColor ?? fx.color;
          ctx.beginPath();
          ctx.ellipse(ex, ey - 2, 7 * (0.7 + frac * 0.3), 10 * (0.7 + frac * 0.3), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (!isInViewport(fx.x, fx.y, fx.radius + 42)) continue;
      const t = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.duration)));

      if (fx.kind === 'smoke_cloud') {
        const expSec = fx.expandSec ?? 0.48;
        const expT = Math.max(0, Math.min(1, fx.age / expSec));
        const easeOut = 1 - Math.pow(1 - expT, 3);
        const fadeOut = Math.max(0, Math.min(1, (fx.duration - fx.age) / 1.4));
        const burstBoost = Math.max(0, 1 - fx.age / 0.55) * 0.28;
        const dissipateDrift = (1 - fadeOut) * 14;
        const curR = Math.max(12, fx.radius * (0.18 + 0.82 * easeOut)) + dissipateDrift;
        const baseAlpha = (0.48 + burstBoost) * fadeOut;

        ctx.save();
        // 3 concentric rings of swirling multi-toned billowing smoke puffs (28 puffs total)
        const rings: Array<{ count: number; distFrac: number; sizeBase: number; speed: number }> = [
          { count: 14, distFrac: 0.78, sizeBase: 24, speed: 0.24 },
          { count: 9, distFrac: 0.48, sizeBase: 28, speed: -0.34 },
          { count: 5, distFrac: 0.2, sizeBase: 30, speed: 0.46 },
        ];
        // Pass A: deep ash-violet shadow base
        ctx.fillStyle = `rgba(34, 24, 52, ${(baseAlpha * 0.72).toFixed(3)})`;
        for (let rIdx = 0; rIdx < rings.length; rIdx++) {
          const ring = rings[rIdx];
          for (let i = 0; i < ring.count; i++) {
            const hash = Math.sin(fx.seed * 19.3 + rIdx * 31.7 + i * 12.9);
            const ang = (Math.PI * 2 * i) / ring.count + fx.seed + state.time * ring.speed + hash * 0.22;
            const dist = curR * ring.distFrac * (0.88 + 0.2 * Math.sin(state.time * 1.4 + i + rIdx));
            const px = fx.x + Math.cos(ang) * dist;
            const py = fx.y + Math.sin(ang) * dist - Math.abs(Math.sin(state.time * 1.1 + i)) * 4;
            const pr = ring.sizeBase * (0.42 + 0.58 * easeOut) * (0.86 + 0.22 * Math.sin(state.time * 2.1 + i * 1.7));
            ctx.beginPath();
            ctx.ellipse(px, py + 2, pr * 1.08, pr * 0.88, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Pass B: mid smoky indigo-slate billows
        ctx.fillStyle = `rgba(92, 74, 122, ${(baseAlpha * 0.62).toFixed(3)})`;
        for (let rIdx = 0; rIdx < rings.length; rIdx++) {
          const ring = rings[rIdx];
          for (let i = 0; i < ring.count; i++) {
            const hash = Math.sin(fx.seed * 19.3 + rIdx * 31.7 + i * 12.9);
            const ang = (Math.PI * 2 * i) / ring.count + fx.seed + state.time * ring.speed + hash * 0.22;
            const dist = curR * ring.distFrac * (0.88 + 0.2 * Math.sin(state.time * 1.4 + i + rIdx));
            const px = fx.x + Math.cos(ang) * dist - 1;
            const py = fx.y + Math.sin(ang) * dist - 2 - Math.abs(Math.sin(state.time * 1.1 + i)) * 4;
            const pr = ring.sizeBase * 0.78 * (0.42 + 0.58 * easeOut) * (0.86 + 0.22 * Math.sin(state.time * 2.1 + i * 1.7));
            ctx.beginPath();
            ctx.ellipse(px, py, pr * 1.05, pr * 0.84, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Pass C: soft lavender-ash rising highlight crowns
        ctx.fillStyle = `rgba(206, 186, 236, ${(baseAlpha * 0.34).toFixed(3)})`;
        for (let rIdx = 0; rIdx < rings.length; rIdx++) {
          const ring = rings[rIdx];
          for (let i = 0; i < ring.count; i += 2) {
            const hash = Math.sin(fx.seed * 19.3 + rIdx * 31.7 + i * 12.9);
            const ang = (Math.PI * 2 * i) / ring.count + fx.seed + state.time * ring.speed + hash * 0.22;
            const dist = curR * ring.distFrac * (0.86 + 0.18 * Math.sin(state.time * 1.4 + i + rIdx));
            const px = fx.x + Math.cos(ang) * dist - 3;
            const py = fx.y + Math.sin(ang) * dist - 6 - Math.abs(Math.sin(state.time * 1.5 + i)) * 5;
            const pr = ring.sizeBase * 0.48 * (0.45 + 0.55 * easeOut);
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Expanding initial shock puff ring on cast
        if (expT < 1) {
          ctx.strokeStyle = `rgba(225, 200, 255, ${((1 - expT) * 0.75).toFixed(3)})`;
          ctx.lineWidth = 3 * (1 - expT) + 1;
          ctx.beginPath();
          ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.kind === 'shockwave') {
        const ease = 1 - Math.pow(1 - t, 3);
        const curR = Math.max(8, fx.radius * (0.14 + 0.86 * ease));
        const a = Math.max(0, 1 - t);
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(1.2, (1 - t) * 6.5);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = a * 0.45;
        ctx.strokeStyle = fx.secondaryColor ?? '#ffffff';
        ctx.lineWidth = Math.max(1, (1 - t) * 2.5);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR * 0.84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'slash_arc') {
        const ease = 1 - Math.pow(1 - t, 2);
        const a = Math.max(0, 1 - Math.pow(t, 1.35));
        const ang = fx.angle ?? 0;
        const half = fx.halfArc ?? 1.2;
        const curR = fx.radius * (0.62 + 0.38 * ease);
        ctx.save();
        // Filled translucent sweep wedge
        ctx.globalAlpha = a * 0.24;
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.moveTo(fx.x, fx.y);
        ctx.arc(fx.x, fx.y, curR, ang - half, ang + half);
        ctx.closePath();
        ctx.fill();

        // Bold outer colored blade smear
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = Math.max(2, (1 - t) * 11);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR * 0.92, ang - half, ang + half);
        ctx.stroke();

        // Crisp inner bright edge
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = fx.secondaryColor ?? '#fff7dc';
        ctx.lineWidth = Math.max(1.2, (1 - t) * 4);
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, curR * 0.98, ang - half * 0.86, ang + half * 0.86);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === 'cross_slash') {
        const a = Math.max(0, 1 - t);
        const len = fx.radius * (0.55 + 0.45 * (1 - Math.pow(1 - t, 2)));
        ctx.save();
        ctx.translate(fx.x, fx.y);
        ctx.rotate((fx.angle ?? 0) + Math.PI / 4);
        ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.globalAlpha = a * 0.88;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = Math.max(1.5, (1 - t) * 8);
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.lineTo(len, 0);
          ctx.stroke();
          ctx.globalAlpha = a;
          ctx.strokeStyle = fx.secondaryColor ?? '#ffffff';
          ctx.lineWidth = Math.max(1, (1 - t) * 3);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Active rotating foreground shield/ward barriers on player
  if (pBuffs && pBuffs.length > 0) {
    const px = state.player.x;
    const py = state.player.y - 4;
    ctx.save();
    if (pBuffs.includes('aa_arcane_aegis')) {
      const rot = state.time * 2.1;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a0 = rot + (Math.PI * 2 * i) / 3;
        ctx.beginPath();
        ctx.arc(px, py, 20, a0, a0 + 1.1);
        ctx.stroke();
      }
    }
    if (pBuffs.includes('ib_aegis_wall')) {
      const rot = -state.time * 1.1;
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.76)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = rot + (Math.PI * 2 * i) / 6;
        const hx = px + Math.cos(a) * 21;
        const hy = py + Math.sin(a) * 21;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.stroke();
    }
    if (pBuffs.includes('ib_indomitable_citadel')) {
      const rot = state.time * 1.4;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.82)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        const a0 = rot + (Math.PI / 2) * i;
        ctx.beginPath();
        ctx.arc(px, py, 24, a0, a0 + 0.95);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 5. Particles
  for (const pt of state.particles) {
    if (!isInViewport(pt.x, pt.y, pt.size)) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // End world space

  // 6. Project Zomboid-Inspired Dynamic Darkness & Fog-of-War Lightmap
  const { lightCanvas: lc, lightCtx: lctx } = ensureLightCanvas(width, height);
  if (lctx && state.time - lastLightmapUpdate >= 1 / 30) {
    let darkness = 0.08;
    if (state.zoneKind === 'interior') {
      darkness = 0.18;
    } else if (state.zoneKind === 'dungeon') {
      darkness = 0.78;
    } else {
      if (state.timeOfDay > 0.52 && state.timeOfDay <= 0.64) {
        darkness = 0.08 + ((state.timeOfDay - 0.52) / 0.12) * 0.72;
      } else if (state.timeOfDay > 0.64 && state.timeOfDay <= 0.94) {
        darkness = 0.84;
      } else if (state.timeOfDay > 0.94) {
        darkness = 0.84 - ((state.timeOfDay - 0.94) / 0.06) * 0.65;
      } else if (state.timeOfDay < 0.08) {
        darkness = 0.19 - (state.timeOfDay / 0.08) * 0.11;
      }
      if (state.weather === 'fog') darkness = Math.max(darkness, 0.48);
      if (state.weather === 'blood_moon') darkness = Math.max(darkness, 0.78);
    }

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lc.width, lc.height);
    lctx.fillStyle =
      state.zoneKind !== 'interior' && state.zoneKind !== 'dungeon' && state.weather === 'blood_moon'
        ? `rgba(28, 7, 14, ${darkness})`
        : `rgba(7, 9, 15, ${darkness})`;
    lctx.fillRect(0, 0, lc.width, lc.height);

    lctx.globalCompositeOperation = 'destination-out';
    const cutLight = (wx: number, wy: number, radius: number) => {
      const sx = ((wx - camX) * zoom) / 2;
      const sy = ((wy - camY) * zoom) / 2;
      // Lightmap pixels are half-resolution; rounding to two pixels keeps the
      // stamp cache small while preserving the original soft light falloff.
      const sr = Math.max(1, Math.round((radius * zoom) / 4) * 2);
      if (sx + sr < 0 || sy + sr < 0 || sx - sr > lc.width || sy - sr > lc.height) return;
      const stamp = getLightStamp(sr);
      lctx.drawImage(stamp, sx - sr - 1, sy - sr - 1);
    };

    const playerLightRadius =
      state.zoneKind === 'dungeon' ? 175 : state.weather === 'fog' ? 145 : 205;
    cutLight(state.player.x, state.player.y, playerLightRadius);
    cutLight(
      state.player.x + Math.cos(state.player.aimAngle) * 95,
      state.player.y + Math.sin(state.player.aimAngle) * 95,
      125
    );

    for (const rp of state.remotePlayers.values()) {
      cutLight(rp.x, rp.y, 175);
    }

    for (let ty = startTy - 6; ty <= endTy + 6; ty++) {
      for (let tx = startTx - 6; tx <= endTx + 6; tx++) {
        if (
          state.zoneBounds &&
          (tx < 0 || ty < 0 || tx >= zw || ty >= zh)
        ) {
          continue;
        }
        const t = fastGetTile(tx, ty);
        if (t === 'hearth') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 260 + Math.sin(state.time * 6) * 8);
        } else if (t === 'campfire') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 195 + Math.sin(state.time * 9 + tx * 2 + ty) * 7);
        } else if (t === 'bakery_oven') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 180 + Math.sin(state.time * 8 + tx * 1.5 + ty) * 6);
        } else if (
          t === 'torch_post' ||
          t === 'candelabra' ||
          t === 'iron_lantern' ||
          t === 'watchtower' ||
          t === 'dungeon_entrance' ||
          t === 'stronghold_banner'
        ) {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, (t === 'iron_lantern' ? 185 : 165) + Math.sin(state.time * 8 + tx) * 6);
        } else if (t === 'town_gate') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 120 + Math.sin(state.time * 7 + tx) * 4);
        } else if (t === 'raven_coop' || t === 'region_gate') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, t === 'region_gate' ? 165 : 130 + Math.sin(state.time * 7 + tx) * 4);
        }
      }
    }

    for (const proj of state.projectiles) {
      if (proj.element) cutLight(proj.x, proj.y, 75);
    }

    for (const npc of state.npcs) {
      if (npc.dead || npc.recruited) continue;
      if (npc.id === 'npc_aurelion' || npc.spriteKey === 'aurelion') {
        const { x: ax, y: ay } = getNpcRenderPosition(npc);
        cutLight(ax, ay - 8, 145 + Math.sin(state.time * 7) * 6);
      }
    }

    if (!state.zoneKind || state.zoneKind === 'overworld') {
      for (const caravan of state.caravans ?? []) {
        if (caravan.virtualized) continue;
        cutLight(caravan.x, caravan.y - 4, caravan.status === 'loading' ? 95 : 135);
      }
    }

    lastLightmapUpdate = state.time;
  }
  if (lctx) ctx.drawImage(lc, 0, 0, width, height);

  // 6b. Warm Amber Firelight & Arcane Waystone Radiance Pools (darkness/twilight/dungeon atmosphere)
  {
    const isDarkAtmosphere =
      state.zoneKind === 'dungeon' ||
      state.weather === 'blood_moon' ||
      state.weather === 'fog' ||
      state.timeOfDay > 0.5 ||
      state.timeOfDay < 0.08;
    if (isDarkAtmosphere) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const drawWarmPool = (wx: number, wy: number, radius: number, tone: 'ember' | 'arcane') => {
        const sx = (wx - camX) * zoom;
        const sy = (wy - camY) * zoom;
        const r = Math.max(24, Math.round((radius * zoom) / 16) * 16);
        if (sx + r < 0 || sy + r < 0 || sx - r > width || sy - r > height) return;
        const stamp = getTintGlowStamp(r, tone);
        ctx.drawImage(stamp, Math.round(sx - r - 1), Math.round(sy - r - 1));
      };

      for (let ty = startTy - 4; ty <= endTy + 4; ty++) {
        for (let tx = startTx - 4; tx <= endTx + 4; tx++) {
          if (
            state.zoneBounds &&
            (tx < 0 || ty < 0 || tx >= zw || ty >= zh)
          ) {
            continue;
          }
          const t = fastGetTile(tx, ty);
          if (t === 'hearth') {
            drawWarmPool(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 176, 'ember');
          } else if (
            t === 'campfire' ||
            t === 'bakery_oven' ||
            t === 'torch_post' ||
            t === 'iron_lantern' ||
            t === 'candelabra'
          ) {
            drawWarmPool(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 128, 'ember');
          } else if (t === 'region_gate') {
            drawWarmPool(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 112, 'arcane');
          }
        }
      }
      ctx.restore();
    }
  }

  // 7. Persistent Weather Overlay (Overworld only: Rain / Fog / Frost / Blood Moon)
  if (!state.zoneKind || state.zoneKind === 'overworld') {
    if (state.weather === 'rain') {
      const rainTile = getRainTileCanvas();
      if (rainPatternCtx !== ctx) {
        rainPatternCache = ctx.createPattern(rainTile, 'repeat');
        rainPatternCtx = ctx;
      }
      const ox = -Math.round((state.time * 240) % RAIN_TILE_SIZE);
      const oy = Math.round((state.time * 540) % RAIN_TILE_SIZE);
      if (
        rainPatternCache &&
        rainPatternMatrix &&
        typeof rainPatternCache.setTransform === 'function'
      ) {
        rainPatternMatrix.e = ox;
        rainPatternMatrix.f = oy;
        rainPatternCache.setTransform(rainPatternMatrix);
        ctx.fillStyle = rainPatternCache;
        ctx.fillRect(0, 0, width, height);
      } else {
        for (let y = oy - RAIN_TILE_SIZE; y < height; y += RAIN_TILE_SIZE) {
          for (let x = ox - RAIN_TILE_SIZE; x < width; x += RAIN_TILE_SIZE) {
            ctx.drawImage(rainTile, x, y);
          }
        }
      }
    } else if (state.weather === 'frost_gale' || state.regionId === 'frostfang_reach') {
      const heavy = state.weather === 'frost_gale';
      ctx.fillStyle = heavy ? 'rgba(215, 236, 250, 0.58)' : 'rgba(215, 236, 250, 0.36)';
      const count = heavy ? 85 : 36;
      const speedX = heavy ? 120 : 28;
      const speedY = heavy ? 95 : 42;
      for (let i = 0; i < count; i++) {
        const sx = (i * 113 + state.time * speedX) % width;
        const sy = (i * 71 + state.time * speedY) % height;
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }
    } else if (state.weather === 'fog') {
      ctx.fillStyle = 'rgba(130, 148, 150, 0.14)';
      for (let i = 0; i < 6; i++) {
        const fx = ((i * 310 + state.time * (14 + i * 3)) % (width + 400)) - 200;
        const fy = (i * 145) % height;
        ctx.fillRect(fx, fy, 340, 90);
      }
    } else if (state.weather === 'blood_moon') {
      ctx.fillStyle = 'rgba(224, 85, 69, 0.35)';
      for (let i = 0; i < 40; i++) {
        const ex = (i * 137 + Math.sin(state.time + i) * 30) % width;
        const ey = height - ((i * 89 + state.time * 45) % height);
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }
    }

    // 7b. Ambient Isekai Mana Motes / Dusk Fireflies / Province Sparks (zero per-frame allocations)
    const isTwilightOrNight = state.timeOfDay > 0.48 || state.timeOfDay < 0.1;
    const regionId = state.regionId ?? 'heartlands';
    const moteCount =
      state.weather === 'rain' || state.weather === 'frost_gale'
        ? 12
        : isTwilightOrNight
          ? 28
          : 20;
    for (let i = 0; i < moteCount; i++) {
      const shimmer = 0.5 + 0.5 * Math.sin(state.time * (1.8 + (i % 4) * 0.55) + i * 2.13);
      if (shimmer < 0.18) continue;
      let mx: number;
      let my: number;
      let color: string;
      const sz = i % 5 === 0 && shimmer > 0.72 ? 3 : 2;
      if (regionId === 'ashen_marches') {
        mx = ((i * 149 + Math.sin(state.time * 1.4 + i) * 26) % width + width) % width;
        my = height - ((i * 97 + state.time * (26 + (i % 3) * 10)) % height);
        color =
          i % 3 === 0
            ? `rgba(255, 214, 108, ${(0.22 + shimmer * 0.45).toFixed(2)})`
            : `rgba(255, 106, 36, ${(0.2 + shimmer * 0.42).toFixed(2)})`;
      } else if (regionId === 'thornmire_fen') {
        mx = ((i * 163 + Math.sin(state.time * 0.65 + i * 1.7) * 38) % width + width) % width;
        my = ((i * 113 + Math.cos(state.time * 0.55 + i) * 22 - state.time * 6) % height + height) % height;
        color =
          i % 3 === 0
            ? `rgba(176, 146, 255, ${(0.16 + shimmer * 0.36).toFixed(2)})`
            : `rgba(98, 242, 198, ${(0.18 + shimmer * 0.4).toFixed(2)})`;
      } else if (regionId === 'frostfang_reach') {
        mx = ((i * 157 + state.time * (8 + (i % 3) * 4)) % width + width) % width;
        my = ((i * 101 + Math.sin(state.time * 0.9 + i * 1.4) * 18) % height + height) % height;
        color =
          i % 2 === 0
            ? `rgba(164, 240, 255, ${(0.16 + shimmer * 0.36).toFixed(2)})`
            : `rgba(220, 232, 255, ${(0.14 + shimmer * 0.32).toFixed(2)})`;
      } else if (regionId === 'suncrest_highlands') {
        mx = ((i * 173 + state.time * (10 + (i % 3) * 3)) % width + width) % width;
        my = ((i * 107 + Math.sin(state.time * 0.8 + i * 1.9) * 20 - state.time * 5) % height + height) % height;
        color =
          i % 3 === 0
            ? `rgba(255, 246, 184, ${(0.18 + shimmer * 0.38).toFixed(2)})`
            : `rgba(248, 194, 86, ${(0.16 + shimmer * 0.34).toFixed(2)})`;
      } else {
        // Heartlands: warm dawn/day mana spores & glowing golden-lime fireflies after dusk
        mx = ((i * 167 + Math.sin(state.time * 0.75 + i * 1.6) * 32 + state.time * 4) % width + width) % width;
        my = ((i * 109 + Math.cos(state.time * 0.7 + i * 1.2) * 20 - state.time * 7) % height + height) % height;
        if (isTwilightOrNight) {
          color =
            i % 4 === 0
              ? `rgba(148, 236, 255, ${(0.22 + shimmer * 0.44).toFixed(2)})`
              : `rgba(246, 234, 120, ${(0.24 + shimmer * 0.5).toFixed(2)})`;
        } else {
          color =
            i % 3 === 0
              ? `rgba(154, 238, 255, ${(0.14 + shimmer * 0.28).toFixed(2)})`
              : `rgba(255, 224, 126, ${(0.14 + shimmer * 0.28).toFixed(2)})`;
        }
      }
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(mx), Math.round(my), sz, sz);
    }
  }

  // 8. Stealth Tactical Cone Outlines & Floating Combat Text (above darkness for readability)
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  if (state.player.stealthing && stealthCones.length > 0) {
    for (const cone of stealthCones) {
      ctx.beginPath();
      ctx.moveTo(cone.ox, cone.oy);
      for (const pt of cone.pts) ctx.lineTo(pt.x, pt.y);
      ctx.closePath();
      ctx.fillStyle = cone.overlayFill;
      ctx.fill();
      ctx.strokeStyle = cone.stroke;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
  }
  // 8a. Drifting Overhead Cloud Shadows & Back-of-Hill Stair Indicators (Overworld)
  if (isOverworld) {
    drawDriftingCloudShadows(
      ctx,
      camX,
      camY,
      viewW,
      viewH,
      state.time,
      state.timeOfDay,
      state.weather,
      regionId
    );
    if (state.showHillStairIndicators !== false && rawGetElev && rawHasCliffStair) {
      drawHillStairIndicators(
        ctx,
        startTx,
        endTx,
        startTy,
        endTy,
        fastGetElev,
        fastHasCliffStair,
        state.player.x,
        state.player.y,
        state.time,
        state.timeOfDay,
        state.cliffStairHint,
        fastGetTile
      );
    }
  }
  // 8b. Claimed Stronghold Territory Borders, Custom Heraldic Banners & Nameplates (Overworld)
  if ((!state.zoneKind || state.zoneKind === 'overworld') && state.strongholds) {
    for (const sh of state.strongholds) {
      const crest: BannerCrest | undefined = sh.crest ?? state.playerFaction?.crest;
      const primary = crest?.primaryColor ?? '#c92a2a';
      const secondary = crest?.secondaryColor ?? '#f7d66d';

      // Draw predetermined claimed chunk perimeter when overlapping viewport
      if (sh.claimBounds) {
        const cb = sh.claimBounds;
        if (cb.maxTx >= startTx - 2 && cb.minTx <= endTx + 2 && cb.maxTy >= startTy - 2 && cb.minTy <= endTy + 2) {
          const rx = cb.minTx * TILE_SIZE;
          const ry = cb.minTy * TILE_SIZE;
          const rw = (cb.maxTx - cb.minTx + 1) * TILE_SIZE;
          const rh = (cb.maxTy - cb.minTy + 1) * TILE_SIZE;
          ctx.save();
          ctx.strokeStyle = secondary;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.78;
          // Heraldic boundary marker stones at all 4 chunk corners
          const corners: Array<[number, number]> = [
            [rx + 4, ry + 4],
            [rx + rw - 10, ry + 4],
            [rx + 4, ry + rh - 10],
            [rx + rw - 10, ry + rh - 10],
          ];
          for (const [cx0, cy0] of corners) {
            ctx.fillStyle = '#181410';
            ctx.fillRect(cx0 - 1, cy0 - 1, 8, 8);
            ctx.fillStyle = primary;
            ctx.fillRect(cx0, cy0, 6, 6);
            ctx.fillStyle = secondary;
            ctx.fillRect(cx0 + 2, cy0 + 2, 2, 2);
          }
          ctx.restore();
        }
      }

      if (sh.tx < startTx - 3 || sh.tx > endTx + 3 || sh.ty < startTy - 3 || sh.ty > endTy + 3) continue;

      // Paint custom heraldic banner cloth right over the planted banner pole
      const bx = sh.tx * TILE_SIZE;
      const by = sh.ty * TILE_SIZE;
      const sway = Math.round(Math.sin(state.time * 4.2 + sh.tx * 0.9 + sh.ty * 0.5) * 0.6);
      ctx.save();
      ctx.fillStyle = '#18100a';
      ctx.fillRect(bx + 17, by + 5 + sway, 11, 13);
      ctx.fillStyle = primary;
      ctx.fillRect(bx + 17, by + 5 + sway, 10, 11);
      // Pattern overlay
      if (crest?.pattern === 'halved') {
        ctx.fillStyle = secondary;
        ctx.fillRect(bx + 22, by + 5 + sway, 5, 11);
      } else if (crest?.pattern === 'quartered') {
        ctx.fillStyle = secondary;
        ctx.fillRect(bx + 17, by + 5 + sway, 5, 5);
        ctx.fillRect(bx + 22, by + 10 + sway, 5, 6);
      } else if (crest?.pattern === 'cross') {
        ctx.fillStyle = secondary;
        ctx.fillRect(bx + 21, by + 5 + sway, 2, 11);
        ctx.fillRect(bx + 17, by + 9 + sway, 10, 2);
      } else if (crest?.pattern === 'chevron') {
        ctx.fillStyle = secondary;
        ctx.fillRect(bx + 18, by + 11 + sway, 8, 2);
        ctx.fillRect(bx + 20, by + 9 + sway, 4, 2);
      }
      // Center sigil pip + swallowtail notched hem
      ctx.fillStyle = secondary;
      ctx.fillRect(bx + 20, by + 8 + sway, 4, 4);
      if (crest?.shape === 'swallowtail') {
        ctx.fillStyle = primary;
        ctx.fillRect(bx + 17, by + 16 + sway, 4, 3);
        ctx.fillRect(bx + 23, by + 16 + sway, 4, 3);
      } else if (crest?.shape === 'pennant') {
        ctx.clearRect(bx + 24, by + 12 + sway, 3, 4);
      }
      ctx.restore();

      const sx = bx + 16;
      const sy = by - 8;
      const factionTag = sh.factionName ? `[${sh.factionName}] ` : '';
      const label = `★ ${factionTag}${sh.name}`;
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      const tw = Math.max(76, ctx.measureText(label).width + 16);
      ctx.fillStyle = 'rgba(13, 15, 20, 0.9)';
      ctx.fillRect(Math.round(sx - tw / 2), Math.round(sy - 13), Math.round(tw), 16);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(sx - tw / 2), Math.round(sy - 13), Math.round(tw), 16);
      ctx.fillStyle = '#f7d66d';
      ctx.textAlign = 'center';
      ctx.fillText(label, sx, sy - 2);
    }
  }

  // 8c. Sanctuary / Waystone Arcane Rings & Profession Sign Plaques (Overworld)
  if (!state.zoneKind || state.zoneKind === 'overworld') {
    for (let ty = startTy - 1; ty <= endTy + 1; ty++) {
      for (let tx = startTx - 1; tx <= endTx + 1; tx++) {
        const tileKind = fastGetTile(tx, ty);
        if (tileKind === 'hearth' || tileKind === 'region_gate') {
          const cx = tx * TILE_SIZE + 16;
          const cy = ty * TILE_SIZE + 18;
          const isHearth = tileKind === 'hearth';
          const pulse = 0.5 + 0.5 * Math.sin(state.time * (isHearth ? 2.4 : 2.9) + tx);
          const rx = isHearth ? 44 + pulse * 4 : 34 + pulse * 3;
          const ry = isHearth ? 26 + pulse * 2.5 : 20 + pulse * 2;

          ctx.strokeStyle = isHearth
            ? `rgba(255, 204, 92, ${(0.18 + pulse * 0.16).toFixed(3)})`
            : `rgba(126, 226, 255, ${(0.22 + pulse * 0.18).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Orbiting pixel embers (Hearth) or arcane rune sparks (Waystone gate)
          const orbCount = 6;
          for (let k = 0; k < orbCount; k++) {
            const ang = state.time * (isHearth ? 0.65 : -0.9) + (k * Math.PI * 2) / orbCount;
            const ox = cx + Math.cos(ang) * rx;
            const oy = cy + Math.sin(ang) * ry;
            ctx.fillStyle = isHearth
              ? k % 2 === 0
                ? 'rgba(255, 232, 132, 0.78)'
                : 'rgba(255, 132, 42, 0.72)'
              : k % 2 === 0
                ? 'rgba(164, 244, 255, 0.82)'
                : 'rgba(186, 146, 255, 0.76)';
            ctx.fillRect(Math.round(ox) - 1, Math.round(oy) - 1, 2, 2);
          }
          continue;
        }
        if (tileKind !== 'profession_sign') continue;
        const sx = tx * TILE_SIZE + 16;
        const sy = ty * TILE_SIZE - 6;
        const isHovered = state.hoverTile.tx === tx && state.hoverTile.ty === ty;
        const nearPlayer = Math.hypot(sx - state.player.x, sy + 22 - state.player.y) <= 185;
        if (!nearPlayer && !isHovered) continue;
        const info = state.signLabels?.get(`${tx},${ty}`);
        const title = info?.title ?? 'Guild Workshop';
        const prof = info?.profession ?? 'Craft';
        const text = `${title} · ${prof}`;
        ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(76, ctx.measureText(text).width + 14);
        ctx.fillStyle = 'rgba(13, 15, 20, 0.9)';
        ctx.fillRect(Math.round(sx - tw / 2), Math.round(sy - 13), Math.round(tw), 15);
        ctx.strokeStyle = isHovered ? '#f7d66d' : '#9c6137';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(sx - tw / 2), Math.round(sy - 13), Math.round(tw), 15);
        ctx.fillStyle = '#f5efe4';
        ctx.textAlign = 'center';
        ctx.fillText(text, sx, sy - 2);
      }
    }
  }

  // 8d. Flying Messenger Birds (Ravens & Carrier Pigeons)
  if ((!state.zoneKind || state.zoneKind === 'overworld') && state.messengerBirds) {
    for (const bird of state.messengerBirds) {
      const t = Math.max(0, Math.min(1, bird.progress));
      const bx = bird.fromX + (bird.toX - bird.fromX) * t;
      const by = bird.fromY + (bird.toY - bird.fromY) * t;
      if (!isInViewport(bx, by, 68)) continue;
      const arcZ = Math.sin(t * Math.PI) * 34 + 18;
      const dir = bird.toX >= bird.fromX ? 1 : -1;
      const flap = Math.sin(state.time * 17 + bird.fromX * 0.03) * 5;
      const isRaven = bird.birdKind === 'raven';

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 6, 7, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flying bird silhouette
      const flyY = by - arcZ;
      ctx.save();
      ctx.translate(Math.round(bx), Math.round(flyY));
      ctx.scale(dir, 1);

      // Wings
      ctx.strokeStyle = isRaven ? '#2b3040' : '#cdd5e0';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(-9, -4 + flap);
      ctx.moveTo(1, -1);
      ctx.lineTo(8, -5 - flap * 0.65);
      ctx.stroke();

      // Body & head
      ctx.fillStyle = isRaven ? '#171923' : '#f1ede4';
      ctx.fillRect(-5, -2, 9, 4);
      ctx.fillRect(3, -4, 4, 3);
      // Beak
      ctx.fillStyle = isRaven ? '#737c94' : '#e08b38';
      ctx.fillRect(7, -3, 3, 2);

      // Clutched wax-sealed scroll
      ctx.fillStyle = '#f5e4b8';
      ctx.fillRect(-2, 2, 5, 2.5);
      ctx.fillStyle = '#c92a2a';
      ctx.fillRect(0, 2, 1.5, 2.5);
      ctx.restore();

      if (Math.hypot(bx - state.player.x, by - state.player.y) <= 420) {
        const destLabel = bird.targetTownName ?? bird.recipientName;
        const label = `${isRaven ? 'Raven' : 'Pigeon'} -> ${destLabel}`;
        ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(68, ctx.measureText(label).width + 10);
        ctx.fillStyle = 'rgba(13, 15, 20, 0.82)';
        ctx.fillRect(Math.round(bx - tw / 2), Math.round(flyY - 19), Math.round(tw), 12);
        ctx.fillStyle = '#f7d66d';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx, Math.round(flyY - 10));
      }
    }
  }

  for (const ft of state.floatingTexts) {
    if (!isInViewport(ft.x, ft.y, 32)) continue;
    ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.font = `700 ${Math.round(11 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#141013';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Screen-space atmospheric veil during sleeping or hearthbed intimacy
  const ta = state.player.timedAction;
  if (ta && (ta.kind === 'sleep' || ta.kind === 'intimacy')) {
    const ratio = ta.duration > 0 ? Math.min(1, Math.max(0, ta.elapsed / ta.duration)) : 1;
    const wave = Math.sin(ratio * Math.PI);
    ctx.save();
    if (ta.kind === 'sleep') {
      ctx.fillStyle = `rgba(8, 10, 22, ${(0.28 + wave * 0.56).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = `rgba(38, 16, 26, ${(0.18 + wave * 0.34).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
      const glow = ctx.createRadialGradient(
        width / 2,
        height / 2,
        24,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.55
      );
      glow.addColorStop(0, `rgba(244, 114, 182, ${(0.12 * wave).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }
}

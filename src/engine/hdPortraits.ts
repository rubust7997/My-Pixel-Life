import { CharacterGender, RaceId, WeatherType, WorldNPC } from '../types/game';
import { getNpcCharacterProfile, NpcVoiceArchetype } from './npcProfiles';
import { buildNpcPaperDollSpec, PaperDollSpec } from './paperDoll';

export type PortraitMood =
  | 'neutral'
  | 'happy'
  | 'warm'
  | 'flirty'
  | 'angry'
  | 'wary'
  | 'fierce'
  | 'shy'
  | 'awestruck'
  | 'sad'
  | 'startled';

export type SceneBackdropKind =
  | 'tavern'
  | 'smithy'
  | 'market'
  | 'apothecary'
  | 'chapel'
  | 'stable'
  | 'guild'
  | 'sanctum'
  | 'warren'
  | 'wilds';

export type PortraitPoseKind =
  | 'confident_hip'
  | 'hammer_shoulder'
  | 'tankard_hearth'
  | 'warden_arms'
  | 'scholar_tome'
  | 'ranger_bow'
  | 'artisan_craft'
  | 'patron_divine';

export type PortraitHairStyle =
  | 'parted_curtain'
  | 'spiky_duelist'
  | 'swept_noble'
  | 'tousled_curl'
  | 'long_flowing'
  | 'high_ponytail'
  | 'twin_braids'
  | 'sleek_bob';

export type PortraitEyewear = 'none' | 'brass_spectacles' | 'monocle' | 'eyepatch';
export type PortraitFaceMark =
  | 'none'
  | 'brow_scar'
  | 'cheek_scar'
  | 'soot_smudge'
  | 'flour_dust'
  | 'rune_mark'
  | 'freckles';
export type PortraitBadgeKind =
  | 'gold_pin'
  | 'guild_crest'
  | 'sun_medallion'
  | 'herb_brooch'
  | 'coven_sigil'
  | 'anvil_badge';

export interface NpcPortraitArchetype {
  poseKind: PortraitPoseKind;
  hairStyle: PortraitHairStyle;
  eyewear: PortraitEyewear;
  faceMark: PortraitFaceMark;
  badge: PortraitBadgeKind;
  voiceArchetype: NpcVoiceArchetype;
  propKind:
    | 'none'
    | 'smith_hammer'
    | 'pickaxe'
    | 'axe'
    | 'mallet'
    | 'tankard'
    | 'hearth_loaf'
    | 'halberd'
    | 'guild_staff'
    | 'grimoire'
    | 'potion_flask'
    | 'bow_quiver'
    | 'fishing_rod'
    | 'cleaver'
    | 'wheat_sheaf'
    | 'honeycomb'
    | 'leather_roll'
    | 'coin_ledger';
  hasScarf: boolean;
  hasBandolier: boolean;
  hasFurMantle: boolean;
  poseDir: 1 | -1;
}

export interface NpcPortraitParams {
  id: string;
  name: string;
  spriteKey: string;
  occupation?: WorldNPC['occupation'];
  faction?: WorldNPC['faction'];
  factionId?: WorldNPC['factionId'];
  race?: RaceId;
  gender?: CharacterGender;
  guardKind?: 'spearman' | 'archer';
  isElder?: boolean;
  roleTitle?: string;
  isPlayerHero?: boolean;
}

export function parsePortraitMood(moodText?: string | null): PortraitMood {
  const m = (moodText ?? '').toLowerCase();
  if (!m) return 'neutral';
  if (
    m.includes('fierce') ||
    m.includes('battle') ||
    m.includes('duel') ||
    m.includes('hostile') ||
    m.includes('challeng') ||
    m.includes('defian')
  ) {
    return 'fierce';
  }
  if (
    m.includes('angry') ||
    m.includes('furious') ||
    m.includes('scowl') ||
    m.includes('bitter') ||
    m.includes('grumbl') ||
    m.includes('outrag') ||
    m.includes('offend')
  ) {
    return 'angry';
  }
  if (
    m.includes('flirt') ||
    m.includes('flatter') ||
    m.includes('enchant') ||
    m.includes('romantic') ||
    m.includes('smitten') ||
    m.includes('intimate') ||
    m.includes('coquet')
  ) {
    return 'flirty';
  }
  if (
    m.includes('awestruck') ||
    m.includes('reverent') ||
    m.includes('amazed') ||
    m.includes('proud') ||
    m.includes('impress') ||
    m.includes('overjoy')
  ) {
    return 'awestruck';
  }
  if (m.includes('shy') || m.includes('fluster') || m.includes('blush') || m.includes('bashful') || m.includes('embarrass')) {
    return 'shy';
  }
  if (m.includes('startl') || m.includes('shock') || m.includes('surpris')) {
    return 'startled';
  }
  if (
    m.includes('sad') ||
    m.includes('sorrow') ||
    m.includes('gloom') ||
    m.includes('melanch') ||
    m.includes('hurt') ||
    m.includes('heartbroken') ||
    m.includes('solemn') ||
    m.includes('mourn')
  ) {
    return 'sad';
  }
  if (
    m.includes('wary') ||
    m.includes('guard') ||
    m.includes('suspici') ||
    m.includes('cautiou') ||
    m.includes('skeptic') ||
    m.includes('terrif') ||
    m.includes('fear')
  ) {
    return 'wary';
  }
  if (
    m.includes('warm') ||
    m.includes('affection') ||
    m.includes('devot') ||
    m.includes('fond') ||
    m.includes('touch') ||
    m.includes('gentle') ||
    m.includes('hopeful') ||
    m.includes('tender')
  ) {
    return 'warm';
  }
  if (
    m.includes('happy') ||
    m.includes('pleas') ||
    m.includes('welcom') ||
    m.includes('grin') ||
    m.includes('cheer') ||
    m.includes('delight') ||
    m.includes('eager') ||
    m.includes('curious') ||
    m.includes('amus')
  ) {
    return 'happy';
  }
  return 'neutral';
}

export function resolveSceneBackdropKind(params: {
  occupation?: WorldNPC['occupation'];
  faction?: WorldNPC['faction'];
  factionId?: WorldNPC['factionId'];
  spriteKey?: string;
  isElder?: boolean;
  biome?: string;
}): SceneBackdropKind {
  const { occupation, faction, factionId, spriteKey, isElder, biome } = params;
  if (faction === 'patron' || spriteKey === 'aurelion') return 'sanctum';
  if (factionId === 'monster_horde' && occupation !== 'merchant') return 'warren';
  if (occupation === 'blacksmith' || occupation === 'miner' || spriteKey === 'blacksmith') return 'smithy';
  if (occupation === 'tavernkeeper' || occupation === 'brewer') return 'tavern';
  if (occupation === 'doctor' || spriteKey === 'doctor') return 'apothecary';
  if (occupation === 'stablemaster' || faction === 'stablemaster') return 'stable';
  if (occupation === 'merchant' || occupation === 'butcher' || occupation === 'farmer' || spriteKey === 'merchant') return 'market';
  if (isElder || occupation === 'elder' || occupation === 'guard' || faction === 'guild') return 'guild';
  if (biome && biome.toLowerCase().includes('marsh')) return 'apothecary';
  return 'wilds';
}

/* ==================== HUE-SHIFTED 16-BIT ANIME PIXEL RAMPS ==================== */

type RGB = readonly [number, number, number];
// 0: ink contour, 1: deep shadow, 2: cel shadow, 3: mid base, 4: highlight, 5: specular
type Ramp = readonly [RGB, RGB, RGB, RGB, RGB, RGB];

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbCss(c: RGB, a = 255): string {
  return a >= 255 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${(a / 255).toFixed(2)})`;
}

function makeRamp(baseHex: string, shadowTarget: RGB = [26, 16, 40], hiTarget: RGB = [255, 238, 204]): Ramp {
  const mid = hexToRgb(baseHex);
  const ink: RGB = [16, 11, 20];
  const deep = mixRgb(mid, shadowTarget, 0.72);
  const dark = mixRgb(mid, shadowTarget, 0.38);
  const light = mixRgb(mid, hiTarget, 0.34);
  const spec = mixRgb(mid, [255, 250, 234], 0.68);
  return [ink, deep, dark, mid, light, spec];
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/* ==================== HIGH-DETAIL PIXEL BUFFER PAINTER ==================== */

class PixelBuffer {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8ClampedArray;

  constructor(w: number, h: number) {
    this.w = Math.max(1, Math.floor(w));
    this.h = Math.max(1, Math.floor(h));
    this.data = new Uint8ClampedArray(this.w * this.h * 4);
  }

  copyFrom(src: Uint8ClampedArray) {
    if (src.length === this.data.length) this.data.set(src);
  }

  setPx(x: number, y: number, col: RGB, alpha = 255) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const p = (iy * this.w + ix) * 4;
    if (alpha >= 254) {
      this.data[p] = col[0];
      this.data[p + 1] = col[1];
      this.data[p + 2] = col[2];
      this.data[p + 3] = 255;
    } else if (alpha > 0) {
      const a = alpha / 255;
      const inv = 1 - a;
      this.data[p] = clampByte(this.data[p] * inv + col[0] * a);
      this.data[p + 1] = clampByte(this.data[p + 1] * inv + col[1] * a);
      this.data[p + 2] = clampByte(this.data[p + 2] * inv + col[2] * a);
      this.data[p + 3] = clampByte(Math.max(this.data[p + 3], alpha));
    }
  }

  getAlpha(x: number, y: number): number {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return 0;
    return this.data[(iy * this.w + ix) * 4 + 3];
  }

  addLight(x: number, y: number, addR: number, addG: number, addB: number) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const p = (iy * this.w + ix) * 4;
    if (this.data[p + 3] === 0) return;
    this.data[p] = clampByte(this.data[p] + addR);
    this.data[p + 1] = clampByte(this.data[p + 1] + addG);
    this.data[p + 2] = clampByte(this.data[p + 2] + addB);
  }

  fillRect(x: number, y: number, rw: number, rh: number, col: RGB, alpha = 255) {
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.w, Math.round(x + rw));
    const y1 = Math.min(this.h, Math.round(y + rh));
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.setPx(px, py, col, alpha);
      }
    }
  }

  fillEllipse(cx: number, cy: number, rx: number, ry: number, col: RGB, alpha = 255) {
    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const vx = (px - cx) / Math.max(0.5, rx);
        const vy = (py - cy) / Math.max(0.5, ry);
        if (vx * vx + vy * vy <= 1) this.setPx(px, py, col, alpha);
      }
    }
  }

  ditherTone(x: number, y: number, val: number): 1 | 2 | 3 | 4 | 5 {
    const clamped = Math.max(0, Math.min(0.999, val));
    const scaled = clamped * 4.25;
    const lo = Math.max(1, Math.min(4, Math.floor(scaled) + 1)) as 1 | 2 | 3 | 4;
    const frac = scaled - Math.floor(scaled);
    const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
    return (frac > threshold ? Math.min(5, lo + 1) : lo) as 1 | 2 | 3 | 4 | 5;
  }

  /** Crisp solid polygon (for sharp anime cel zones) */
  fillPoly(pts: ReadonlyArray<readonly [number, number]>, col: RGB, alpha = 255) {
    if (pts.length < 3) return;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of pts) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(this.h - 1, Math.ceil(maxY));
    for (let py = y0; py <= y1; py++) {
      const nodes: number[] = [];
      let j = pts.length - 1;
      for (let i = 0; i < pts.length; i++) {
        const yi = pts[i][1];
        const yj = pts[j][1];
        const xi = pts[i][0];
        const xj = pts[j][0];
        if ((yi < py + 0.5 && yj >= py + 0.5) || (yj < py + 0.5 && yi >= py + 0.5)) {
          nodes.push(xi + ((py + 0.5 - yi) / (yj - yi || 0.0001)) * (xj - xi));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const sx0 = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const sx1 = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let px = sx0; px <= sx1; px++) this.setPx(px, py, col, alpha);
      }
    }
  }

  /** Smooth quadratic bezier contour filled as anime pixel polygon */
  fillSmoothPoly(pts: ReadonlyArray<readonly [number, number]>, col: RGB, alpha = 255) {
    if (pts.length < 3) return;
    const sampled: Array<readonly [number, number]> = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const aX = (p0[0] + p1[0]) * 0.5;
      const aY = (p0[1] + p1[1]) * 0.5;
      const bX = (p1[0] + p2[0]) * 0.5;
      const bY = (p1[1] + p2[1]) * 0.5;
      for (let s = 0; s < 5; s++) {
        const t = s / 5;
        const it = 1 - t;
        sampled.push([
          it * it * aX + 2 * it * t * p1[0] + t * t * bX,
          it * it * aY + 2 * it * t * p1[1] + t * t * bY,
        ]);
      }
    }
    this.fillPoly(sampled, col, alpha);
  }

  /** Anime cel + subtle Bayer-dithered polygon shader */
  shadedPoly(
    pts: ReadonlyArray<readonly [number, number]>,
    ramp: Ramp,
    lightVec: readonly [number, number] = [0.65, -0.55],
    opts?: { celSteps?: boolean; ditherNoise?: boolean; contrast?: number }
  ) {
    if (pts.length < 3) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(this.h - 1, Math.ceil(maxY));
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const contrast = opts?.contrast ?? 0.68;

    for (let py = y0; py <= y1; py++) {
      const nodes: number[] = [];
      let j = pts.length - 1;
      for (let i = 0; i < pts.length; i++) {
        const yi = pts[i][1];
        const yj = pts[j][1];
        const xi = pts[i][0];
        const xj = pts[j][0];
        if ((yi < py + 0.5 && yj >= py + 0.5) || (yj < py + 0.5 && yi >= py + 0.5)) {
          nodes.push(xi + ((py + 0.5 - yi) / (yj - yi || 0.0001)) * (xj - xi));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let k = 0; k < nodes.length - 1; k += 2) {
        const sx0 = Math.max(0, Math.ceil(nodes[k] - 0.5));
        const sx1 = Math.min(this.w - 1, Math.floor(nodes[k + 1] - 0.5));
        for (let px = sx0; px <= sx1; px++) {
          const nx = (px - minX) / spanX - 0.5;
          const ny = (py - minY) / spanY - 0.5;
          let val = 0.54 + (nx * lightVec[0] + ny * lightVec[1]) * contrast;
          if (opts?.ditherNoise) {
            val += ((((px * 19 + py * 37) ^ (px * 7)) & 7) - 3.5) * 0.025;
          }
          if (opts?.celSteps) {
            const tone = val > 0.72 ? 4 : val < 0.36 ? 2 : 3;
            this.setPx(px, py, ramp[tone]);
          } else {
            this.setPx(px, py, ramp[this.ditherTone(px, py, val)]);
          }
        }
      }
    }
  }

  shadedCapsule(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r0: number,
    r1: number,
    ramp: Ramp,
    opts?: { celCrisp?: boolean; coolRim?: number; warmRim?: number }
  ) {
    const minX = Math.max(0, Math.floor(Math.min(x0 - r0, x1 - r1) - 1));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x0 + r0, x1 + r1) + 1));
    const minY = Math.max(0, Math.floor(Math.min(y0 - r0, y1 - r1) - 1));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y0 + r0, y1 + r1) + 1));
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    const coolRim = opts?.coolRim ?? 0.14;
    const warmRim = opts?.warmRim ?? 0.2;

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
        const cx = x0 + dx * t;
        const cy = y0 + dy * t;
        const r = r0 + (r1 - r0) * t;
        const vx = (px - cx) / Math.max(0.5, r);
        const vy = (py - cy) / Math.max(0.5, r);
        const d2 = vx * vx + vy * vy;
        if (d2 > 1) continue;
        const nz = Math.sqrt(Math.max(0, 1 - d2));
        const light = 0.44 + vx * 0.26 - vy * 0.2 + nz * 0.34;
        const tone = opts?.celCrisp
          ? light > 0.72
            ? 4
            : light < 0.38
              ? 2
              : 3
          : this.ditherTone(px, py, light);
        let col = ramp[tone];
        if (nz < 0.38 && vx < -0.55 && coolRim > 0) col = mixRgb(col, [120, 182, 234], coolRim);
        else if (nz < 0.44 && vx > 0.52 && warmRim > 0) col = mixRgb(col, [255, 174, 92], warmRim);
        this.setPx(px, py, col);
      }
    }
  }

  shadedEllipsoid(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, opts?: { celCrisp?: boolean }) {
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry + 1));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const vx = (px - cx) / Math.max(0.5, rx);
        const vy = (py - cy) / Math.max(0.5, ry);
        const d2 = vx * vx + vy * vy;
        if (d2 > 1) continue;
        const nz = Math.sqrt(Math.max(0, 1 - d2));
        const light = 0.44 + vx * 0.22 - vy * 0.26 + nz * 0.36;
        const tone = opts?.celCrisp
          ? light > 0.78
            ? 4
            : light < 0.42
              ? 2
              : 3
          : this.ditherTone(px, py, light);
        this.setPx(px, py, ramp[tone]);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, col: RGB, thickness = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const rad = thickness > 1 ? Math.floor(thickness / 2) : 0;
    for (;;) {
      if (rad === 0) {
        this.setPx(ix0, iy0, col);
      } else {
        this.fillEllipse(ix0, iy0, rad * 0.85, rad * 0.85, col);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  curveStroke(pts: ReadonlyArray<readonly [number, number]>, col: RGB, thickness = 1) {
    if (pts.length < 2) return;
    if (pts.length === 2) {
      this.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], col, thickness);
      return;
    }
    let prevX = pts[0][0];
    let prevY = pts[0][1];
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      for (let s = 1; s <= 6; s++) {
        const t = s / 6;
        const it = 1 - t;
        const qx = it * it * prevX + 2 * it * t * pts[i][0] + t * t * mx;
        const qy = it * it * prevY + 2 * it * t * pts[i][1] + t * t * my;
        this.line(prevX, prevY, qx, qy, col, thickness);
        prevX = qx;
        prevY = qy;
      }
    }
    const last = pts[pts.length - 1];
    this.line(prevX, prevY, last[0], last[1], col, thickness);
  }

  drawStoneBrick(x: number, y: number, bw: number, bh: number, ramp: Ramp, seed: number, mossy = false) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iw = Math.round(bw);
    const ih = Math.round(bh);
    for (let py = 0; py < ih; py++) {
      for (let px = 0; px < iw; px++) {
        if (
          px === 0 ||
          py === 0 ||
          px === iw - 1 ||
          py === ih - 1 ||
          (px === 1 && (py === 1 || py === ih - 2)) ||
          (px === iw - 2 && (py === 1 || py === ih - 2))
        ) {
          this.setPx(ix + px, iy + py, ramp[0]);
          continue;
        }
        const grain = (((px * 13 + py * 29 + seed * 7) ^ (px * 3)) & 7) / 28;
        let val = 0.46 - (py / ih) * 0.24 + (1 - px / iw) * 0.14 + grain;
        if (py === 1) val += 0.26;
        if (py === ih - 2) val -= 0.24;
        let col = ramp[this.ditherTone(ix + px, iy + py, val)];
        if (mossy && (px + py * 3 + seed) % 11 < 3 && py <= 3) {
          col = (px + seed) % 2 === 0 ? [58, 128, 74] : [36, 84, 52];
        }
        this.setPx(ix + px, iy + py, col);
      }
    }
  }

  /** Tapered curved ribbon polygon along a multi-point spine (for anime hair locks & sashes) */
  fillBezierRibbon(
    spine: ReadonlyArray<readonly [number, number]>,
    halfWidths: ReadonlyArray<number>,
    col: RGB,
    shadowEdgeCol?: RGB
  ) {
    if (spine.length < 2) return;
    const pts: Array<readonly [number, number, number]> = [];
    const segSteps = 5;
    for (let i = 0; i < spine.length - 1; i++) {
      const p0 = spine[Math.max(0, i - 1)];
      const p1 = spine[i];
      const p2 = spine[i + 1];
      const p3 = spine[Math.min(spine.length - 1, i + 2)];
      const w1 = halfWidths[i] ?? halfWidths[halfWidths.length - 1];
      const w2 = halfWidths[i + 1] ?? w1;
      for (let s = 0; s <= (i === spine.length - 2 ? segSteps : segSteps - 1); s++) {
        const t = s / segSteps;
        const t2 = t * t;
        const t3 = t2 * t;
        const px =
          0.5 *
          (2 * p1[0] +
            (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const py =
          0.5 *
          (2 * p1[1] +
            (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        pts.push([px, py, w1 + (w2 - w1) * t]);
      }
    }
    if (pts.length < 2) return;
    const leftSide: Array<readonly [number, number]> = [];
    const rightSide: Array<readonly [number, number]> = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const ty = next[1] - prev[1];
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      const hw = pts[i][2];
      leftSide.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]);
      rightSide.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]);
    }
    this.fillPoly([...leftSide, ...rightSide.reverse()], col);
    if (shadowEdgeCol) {
      for (let i = 0; i < rightSide.length - 1; i++) {
        const a = rightSide[rightSide.length - 1 - i];
        const b = rightSide[rightSide.length - 2 - i];
        this.line(a[0], a[1], b[0], b[1], shadowEdgeCol, 1);
      }
    }
  }

  /** Draws an articulated anime hand with palm, thumb & stacked curved fingers */
  drawArticulatedHand(cx: number, cy: number, scale: number, skinRamp: Ramp, mirrorX = 1) {
    const s = scale;
    const dir = mirrorX;
    this.shadedPoly(
      [
        [cx - 7 * s * dir, cy - 6 * s],
        [cx + 6 * s * dir, cy - 7 * s],
        [cx + 8 * s * dir, cy + 5 * s],
        [cx - 6 * s * dir, cy + 7 * s],
      ],
      skinRamp,
      [0.6, -0.4],
      { celSteps: true }
    );
    // Thumb
    this.shadedCapsule(cx - 5 * s * dir, cy - 5 * s, cx - 10 * s * dir, cy + 1 * s, 2.8 * s, 2.3 * s, skinRamp, { celCrisp: true });
    // Stacked curled fingers with knuckle shadow lines
    for (let fi = 0; fi < 3; fi++) {
      const fy = cy - 4 * s + fi * 4.2 * s;
      this.shadedCapsule(cx + 3 * s * dir, fy, cx + 9 * s * dir, fy + 1.2 * s, 2.2 * s, 1.9 * s, skinRamp, { celCrisp: true });
      this.line(cx + 3 * s * dir, fy + 2 * s, cx + 8 * s * dir, fy + 2.8 * s, skinRamp[1], 1);
    }
  }

  /** Composites sub-layer with crisp 1px dark contour around outer silhouette */
  compositeOutlined(src: PixelBuffer, ox = 0, oy = 0, inkCol: RGB = [16, 11, 20], outline = true) {
    const w = src.w;
    const h = src.h;
    if (outline) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (src.getAlpha(x, y) > 0) continue;
          const adj =
            src.getAlpha(x - 1, y) > 0 ||
            src.getAlpha(x + 1, y) > 0 ||
            src.getAlpha(x, y - 1) > 0 ||
            src.getAlpha(x, y + 1) > 0;
          if (adj) this.setPx(x + ox, y + oy, inkCol);
        }
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const a = src.data[p + 3];
        if (a > 0) this.setPx(x + ox, y + oy, [src.data[p], src.data[p + 1], src.data[p + 2]], a);
      }
    }
  }

  flushToCanvas(ctx: CanvasRenderingContext2D) {
    if (typeof ctx.createImageData === 'function' && typeof ctx.putImageData === 'function') {
      const img = ctx.createImageData(this.w, this.h);
      img.data.set(this.data);
      ctx.putImageData(img, 0, 0);
      return;
    }
    ctx.clearRect(0, 0, this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      let runStart = -1;
      let runStyle = '';
      for (let x = 0; x <= this.w; x++) {
        let style = '';
        if (x < this.w) {
          const p = (y * this.w + x) * 4;
          const a = this.data[p + 3];
          if (a > 0) style = rgbCss([this.data[p], this.data[p + 1], this.data[p + 2]], a);
        }
        if (style !== runStyle) {
          if (runStart >= 0 && runStyle) {
            ctx.fillStyle = runStyle;
            ctx.fillRect(runStart, y, x - runStart, 1);
          }
          runStart = style ? x : -1;
          runStyle = style;
        }
      }
    }
  }
}

/* ==================== PER-NPC ARCHETYPE & TAILORING ==================== */

export function resolveNpcPortraitArchetype(
  params: NpcPortraitParams,
  spec?: PaperDollSpec
): NpcPortraitArchetype {
  const s =
    spec ??
    buildNpcPaperDollSpec({
      id: params.id,
      name: params.name,
      spriteKey: params.spriteKey,
      occupation: params.occupation,
      race: params.race,
      gender: params.gender,
      guardKind: params.guardKind,
      isElder: params.isElder,
    });
  const profile = getNpcCharacterProfile({
    npcId: params.id,
    npcName: params.name,
    occupation: params.occupation,
    race: params.race,
    gender: params.gender,
    faction: params.faction,
  });

  const h = hashKey(`${params.id}:${params.name}`);
  const occ = params.occupation;
  const role = (params.roleTitle ?? '').toLowerCase();
  const isFemale = (s.gender ?? 'male') === 'female';
  const isPatron = params.faction === 'patron' || params.spriteKey === 'aurelion' || params.id === 'npc_aurelion';
  const isCoven =
    role.includes('coven') || role.includes('emissary') || role.includes('necromancer') || params.id === 'npc_vesper';

  let poseKind: PortraitPoseKind = 'confident_hip';
  let propKind: NpcPortraitArchetype['propKind'] = 'none';
  let badge: PortraitBadgeKind = 'gold_pin';

  if (isPatron) {
    poseKind = 'patron_divine';
    badge = 'sun_medallion';
  } else if (isCoven || occ === 'doctor' || occ === 'scholar' || params.spriteKey === 'acolyte' || role.includes('apothecary')) {
    poseKind = 'scholar_tome';
    propKind = occ === 'doctor' || isCoven ? 'potion_flask' : 'grimoire';
    badge = isCoven ? 'coven_sigil' : 'herb_brooch';
  } else if (
    params.isElder ||
    occ === 'elder' ||
    occ === 'guard' ||
    params.spriteKey === 'vanguard' ||
    params.spriteKey === 'guildmaster' ||
    params.spriteKey === 'guard_spearman'
  ) {
    if (params.guardKind === 'archer' || params.spriteKey === 'guard_archer') {
      poseKind = 'ranger_bow';
      propKind = 'bow_quiver';
      badge = 'guild_crest';
    } else {
      poseKind = 'warden_arms';
      propKind = params.isElder || occ === 'elder' || params.spriteKey === 'guildmaster' ? 'guild_staff' : 'halberd';
      badge = 'guild_crest';
    }
  } else if (occ === 'hunter' || params.spriteKey === 'ranger') {
    poseKind = 'ranger_bow';
    propKind = 'bow_quiver';
    badge = 'herb_brooch';
  } else if (occ === 'blacksmith' || occ === 'miner' || occ === 'carpenter' || occ === 'lumberjack' || params.spriteKey === 'artisan') {
    poseKind = 'hammer_shoulder';
    propKind = occ === 'miner' ? 'pickaxe' : occ === 'lumberjack' ? 'axe' : occ === 'carpenter' ? 'mallet' : 'smith_hammer';
    badge = 'anvil_badge';
  } else if (occ === 'tavernkeeper' || occ === 'brewer' || occ === 'baker') {
    poseKind = 'tankard_hearth';
    propKind = occ === 'baker' ? 'hearth_loaf' : 'tankard';
    badge = 'gold_pin';
  } else if (occ === 'fisherman' || occ === 'butcher' || occ === 'farmer' || occ === 'beekeeper' || occ === 'miller' || occ === 'tanner') {
    poseKind = 'artisan_craft';
    propKind =
      occ === 'fisherman'
        ? 'fishing_rod'
        : occ === 'butcher'
          ? 'cleaver'
          : occ === 'beekeeper'
            ? 'honeycomb'
            : occ === 'tanner'
              ? 'leather_roll'
              : 'wheat_sheaf';
    badge = occ === 'farmer' || occ === 'beekeeper' ? 'herb_brooch' : 'gold_pin';
  } else if (occ === 'merchant' || params.spriteKey === 'merchant' || occ === 'stablemaster') {
    poseKind = 'confident_hip';
    propKind = occ === 'merchant' || params.spriteKey === 'merchant' ? 'coin_ledger' : 'none';
    badge = occ === 'merchant' ? 'sun_medallion' : 'gold_pin';
  } else {
    if (profile.archetype === 'scholarly_sage') {
      poseKind = 'scholar_tome';
      propKind = 'grimoire';
    } else if (profile.archetype === 'boisterous_merry') {
      poseKind = 'tankard_hearth';
      propKind = 'tankard';
    } else {
      poseKind = 'confident_hip';
      propKind = h % 3 === 0 ? 'coin_ledger' : 'none';
    }
  }

  let hairStyle: PortraitHairStyle;
  if (isFemale) {
    const fMap: Record<string, PortraitHairStyle> = {
      braid: 'twin_braids',
      ponytail: 'high_ponytail',
      bob: 'sleek_bob',
      long: 'long_flowing',
    };
    hairStyle = fMap[s.hairStyle ?? 'long'] ?? 'long_flowing';
    if (profile.archetype === 'witty_rogue' && hairStyle === 'long_flowing') hairStyle = 'high_ponytail';
    if (profile.archetype === 'shy_dreamer' && h % 2 === 0) hairStyle = 'parted_curtain';
  } else {
    const malePool: PortraitHairStyle[] =
      profile.archetype === 'scholarly_sage' || profile.archetype === 'mystic_grim'
        ? ['parted_curtain', 'swept_noble', 'sleek_bob']
        : profile.archetype === 'witty_rogue' || occ === 'merchant'
          ? ['parted_curtain', 'spiky_duelist', 'swept_noble']
          : profile.archetype === 'gruff_veteran' || occ === 'blacksmith' || occ === 'guard'
            ? ['spiky_duelist', 'swept_noble', 'tousled_curl']
            : ['parted_curtain', 'tousled_curl', 'spiky_duelist'];
    hairStyle = malePool[(h >>> 4) % malePool.length];
  }

  let eyewear: PortraitEyewear = 'none';
  if (
    params.id === 'npc_thorne' ||
    params.id === 'npc_oak_doctor' ||
    params.id === 'npc_grim_doctor' ||
    (profile.archetype === 'scholarly_sage' && h % 3 !== 2)
  ) {
    eyewear = occ === 'merchant' || h % 4 === 0 ? 'monocle' : 'brass_spectacles';
  } else if (occ === 'merchant' && h % 4 === 1) {
    eyewear = 'monocle';
  } else if (profile.archetype === 'gruff_veteran' && (occ === 'guard' || occ === 'hunter') && h % 5 === 0) {
    eyewear = 'eyepatch';
  }

  let faceMark: PortraitFaceMark = 'none';
  if (occ === 'blacksmith' || occ === 'miner') {
    faceMark = 'soot_smudge';
  } else if (occ === 'miller' || occ === 'baker') {
    faceMark = 'flour_dust';
  } else if (isCoven || params.race === 'ashborn') {
    faceMark = 'rune_mark';
  } else if (params.id === 'npc_kael' || (profile.archetype === 'gruff_veteran' && h % 2 === 0)) {
    faceMark = h % 2 === 0 ? 'cheek_scar' : 'brow_scar';
  } else if ((occ === 'farmer' || occ === 'beekeeper' || profile.archetype === 'shy_dreamer') && h % 3 === 0) {
    faceMark = 'freckles';
  }

  if (params.id === 'npc_bram') {
    poseKind = 'warden_arms';
    propKind = 'halberd';
    hairStyle = 'spiky_duelist';
    faceMark = 'brow_scar';
  } else if (params.id === 'npc_thorne') {
    poseKind = 'warden_arms';
    propKind = 'guild_staff';
    hairStyle = 'swept_noble';
    eyewear = 'brass_spectacles';
  } else if (params.id === 'npc_kael') {
    poseKind = 'ranger_bow';
    propKind = 'bow_quiver';
    hairStyle = 'parted_curtain';
    faceMark = 'cheek_scar';
  } else if (params.id === 'npc_lyra') {
    poseKind = 'confident_hip';
    hairStyle = 'high_ponytail';
    badge = 'herb_brooch';
  } else if (params.id === 'npc_vesper') {
    poseKind = 'scholar_tome';
    propKind = 'potion_flask';
    hairStyle = 'sleek_bob';
    faceMark = 'rune_mark';
  }

  const poseDir: 1 | -1 =
    poseKind === 'hammer_shoulder' || poseKind === 'tankard_hearth' || poseKind === 'warden_arms'
      ? 1
      : (h & 1) === 0
        ? 1
        : -1;

  return {
    poseKind,
    hairStyle,
    eyewear,
    faceMark,
    badge,
    voiceArchetype: profile.archetype,
    propKind,
    hasScarf:
      occ === 'tavernkeeper' ||
      occ === 'stablemaster' ||
      occ === 'merchant' ||
      (profile.archetype === 'witty_rogue' && !s.cloakColor),
    hasBandolier: occ === 'doctor' || occ === 'hunter' || isCoven,
    hasFurMantle: occ === 'lumberjack' || occ === 'hunter' || occ === 'brewer',
    poseDir,
  };
}

/* ==================== 576x270 HIGH-DETAIL 16-BIT SCENE BACKDROPS ==================== */

const staticSceneCache = new Map<string, Uint8ClampedArray>();

function getSkyRamp(phase: string, weather: WeatherType | string): { stops: RGB[]; stoneHex: string; moss: boolean; isNight: boolean; celestial: RGB } {
  const p = (phase ?? 'Day').toLowerCase();
  const w = (weather ?? 'clear').toLowerCase();
  if (w === 'blood_moon') {
    return {
      stops: [[14, 5, 10], [44, 10, 18], [98, 22, 26], [148, 38, 34]],
      stoneHex: '#3c2b33',
      moss: false,
      isNight: true,
      celestial: [255, 86, 70],
    };
  }
  if (p.includes('night') || p.includes('midnight')) {
    return {
      stops: [[7, 12, 24], [16, 28, 56], [28, 50, 88], [48, 78, 122]],
      stoneHex: '#343e52',
      moss: true,
      isNight: true,
      celestial: [232, 242, 255],
    };
  }
  if (p.includes('dusk') || p.includes('evening')) {
    return {
      stops: [[20, 15, 38], [56, 30, 58], [128, 56, 48], [192, 102, 56]],
      stoneHex: '#473c4a',
      moss: true,
      isNight: false,
      celestial: [255, 194, 102],
    };
  }
  if (p.includes('dawn') || p.includes('morning')) {
    return {
      stops: [[20, 28, 54], [52, 58, 96], [126, 84, 98], [198, 146, 108]],
      stoneHex: '#424859',
      moss: true,
      isNight: false,
      celestial: [255, 236, 174],
    };
  }
  return {
    stops: [[18, 40, 74], [34, 68, 114], [58, 104, 148], [102, 148, 182]],
    stoneHex: '#465061',
    moss: true,
    isNight: false,
    celestial: [255, 246, 208],
  };
}

function drawDitherSky(buf: PixelBuffer, w: number, h: number, stops: RGB[], isNight: boolean, startX = 0, endX = w, startY = 0) {
  for (let y = startY; y < h; y++) {
    const ny = Math.max(0, Math.min(0.999, (y - startY) / Math.max(1, h - startY)));
    const scaled = ny * (stops.length - 1);
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const c0 = stops[idx];
    const c1 = stops[Math.min(stops.length - 1, idx + 1)];
    for (let x = startX; x < endX; x++) {
      const th = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
      buf.setPx(x, y, frac > th ? c1 : c0);
    }
  }
  if (isNight && startX === 0 && endX === w) {
    for (let i = 0; i < 48; i++) {
      const sx = (i * 83 + 17) % (w - 8) + 4;
      const sy = (i * 41 + 7) % Math.floor(h * 0.58) + 4;
      buf.setPx(sx, sy, i % 3 === 0 ? [245, 250, 255] : [146, 176, 224]);
    }
  }
}

function drawArchway(
  buf: PixelBuffer,
  cx: number,
  topY: number,
  botY: number,
  radius: number,
  stoneRamp: Ramp,
  bars: boolean,
  moss: boolean
) {
  for (let py = topY; py <= botY; py++) {
    for (let px = cx - radius; px <= cx + radius; px++) {
      const dx = px - cx;
      const archTop = topY + radius - Math.sqrt(Math.max(0, radius * radius - dx * dx));
      if (py >= (py < topY + radius ? archTop : topY)) {
        buf.setPx(px, py, [10, 9, 16]);
      }
    }
  }
  if (bars) {
    for (let bx = cx - radius + 9; bx <= cx + radius - 8; bx += 11) {
      const dx = bx - cx;
      const barTop = Math.round(topY + radius - Math.sqrt(Math.max(0, radius * radius - dx * dx)));
      for (let py = Math.max(topY + 2, barTop); py <= botY; py++) {
        buf.setPx(bx - 1, py, [18, 20, 28]);
        buf.setPx(bx, py, [64, 74, 92]);
        buf.setPx(bx + 1, py, [26, 30, 42]);
      }
    }
    for (const crossY of [topY + radius + 24, botY - 28]) {
      if (crossY > topY + 12 && crossY < botY - 8) {
        buf.fillRect(cx - radius + 3, crossY, radius * 2 - 6, 4, [38, 44, 58]);
        buf.fillRect(cx - radius + 3, crossY + 4, radius * 2 - 6, 1, [14, 14, 20]);
      }
    }
  }
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI + (i / steps) * Math.PI;
    const ax = cx + Math.cos(a) * (radius + 7);
    const ay = topY + radius + Math.sin(a) * (radius + 7);
    buf.drawStoneBrick(ax - 8, ay - 6, 16, 12, stoneRamp, i + 3, moss && i % 3 === 0);
  }
  for (let py = topY + radius; py < botY; py += 13) {
    buf.drawStoneBrick(cx - radius - 14, py, 15, 13, stoneRamp, py, moss);
    buf.drawStoneBrick(cx + radius - 1, py, 15, 13, stoneRamp, py + 5, moss);
  }
}

function drawStoneWallBase(buf: PixelBuffer, w: number, floorY: number, stoneRamp: Ramp, moss: boolean, startY = 0) {
  let row = 0;
  for (let y = startY; y < floorY; y += 13) {
    const offset = (row % 2) * 14 - 10;
    for (let x = offset; x < w; x += 28) {
      const bw = 26 + ((x + row * 7) & 3);
      buf.drawStoneBrick(x, y, bw, 13, stoneRamp, x * 3 + row * 11, moss && (x + row) % 5 === 0);
    }
    row++;
  }
}

function drawStoneFlagFloor(buf: PixelBuffer, w: number, h: number, floorY: number, floorRamp: Ramp, straw: boolean) {
  for (let y = floorY; y < h; y++) {
    const t = (y - floorY) / Math.max(1, h - floorY);
    for (let x = 0; x < w; x++) {
      const seamY = (y - floorY) % Math.max(8, Math.round(8 + t * 8)) === 0;
      const cellW = Math.round(24 + t * 24);
      const stagger = (Math.floor((y - floorY) / 11) % 2) * Math.floor(cellW / 2);
      const seamX = (x + stagger) % cellW === 0;
      if (seamY || seamX) {
        buf.setPx(x, y, floorRamp[0]);
        continue;
      }
      const noise = (((x * 17 + y * 31) ^ (x * 5)) & 7) / 28;
      buf.setPx(x, y, floorRamp[buf.ditherTone(x, y, 0.34 + t * 0.12 + noise)]);
    }
  }
  if (straw) {
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 59 + 19) % (w - 40)) + 20;
      const sy = floorY + 9 + ((i * 29) % Math.max(10, h - floorY - 12));
      const dir = i % 2 === 0 ? 1 : -1;
      buf.line(sx, sy, sx + dir * 11, sy + 2, [196, 146, 62]);
      buf.setPx(sx + dir * 4, sy, [232, 192, 102]);
    }
  }
}

function drawWoodPillar(buf: PixelBuffer, x0: number, width: number, topY: number, botY: number, woodRamp: Ramp) {
  for (let y = topY; y < botY; y++) {
    for (let dx = 0; dx < width; dx++) {
      if (dx === 0 || dx === width - 1) {
        buf.setPx(x0 + dx, y, woodRamp[0]);
        continue;
      }
      const grain = Math.sin(y * 0.16 + dx * 0.55) * 0.1 + (((dx * 11 + y * 3) & 3) * 0.04);
      const curve = Math.sin((dx / width) * Math.PI);
      const val = 0.25 + curve * 0.45 + grain + (dx > width * 0.6 ? 0.16 : -0.06);
      buf.setPx(x0 + dx, y, woodRamp[buf.ditherTone(x0 + dx, y, val)]);
    }
  }
}

function applyRadialTorchGlow(buf: PixelBuffer, cx: number, cy: number, radius: number, tint: RGB, strength = 1.0) {
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(buf.w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(buf.h - 1, Math.ceil(cy + radius));
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > radius) continue;
      const falloff = Math.pow(1 - dist / radius, 1.65) * strength;
      const d = (BAYER_4X4[py & 3][px & 3] + 0.5) / 16;
      const amt = Math.min(1, falloff + (falloff > 0.15 && falloff > d * 0.4 ? 0.08 : 0));
      buf.addLight(px, py, tint[0] * amt, tint[1] * amt, tint[2] * amt);
    }
  }
}

function buildStaticSceneBuffer(w: number, h: number, scene: SceneBackdropKind, phase: string, weather: WeatherType | string): Uint8ClampedArray {
  const cacheKey = `${w}x${h}:${scene}:${phase}:${weather}`;
  const cached = staticSceneCache.get(cacheKey);
  if (cached) return cached;

  const buf = new PixelBuffer(w, h);
  const sky = getSkyRamp(phase, weather);
  const stoneRamp = makeRamp(sky.stoneHex, [14, 10, 20], [176, 198, 218]);
  const floorRamp = makeRamp('#3b3740', [12, 10, 16], [156, 168, 188]);
  const woodRamp = makeRamp('#693f24', [18, 10, 8], [230, 170, 108]);
  const floorY = Math.round(h * 0.79);

  if (scene === 'sanctum') {
    drawDitherSky(buf, w, h, [[14, 4, 8], [46, 12, 18], [98, 24, 20], [164, 52, 24]], true);
    drawStoneFlagFloor(buf, w, h, floorY, makeRamp('#301820', [12, 6, 10], [248, 158, 92]), false);
    for (const px of [Math.round(w * 0.08), Math.round(w * 0.86)]) {
      drawWoodPillar(buf, px, 42, 0, floorY + 10, makeRamp('#2b1a25', [10, 6, 12], [245, 148, 72]));
      for (let gy = 24; gy < floorY; gy += 22) {
        buf.fillRect(px + 14, gy, 14, 8, [255, 164, 58]);
        buf.fillRect(px + 17, gy + 2, 8, 4, [255, 238, 164]);
      }
    }
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.46);
    for (let a = 0; a < 180; a++) {
      const ang = (a / 180) * Math.PI * 2;
      buf.setPx(cx + Math.cos(ang) * 84, cy + Math.sin(ang) * 84, [232, 144, 54]);
    }
    applyRadialTorchGlow(buf, w * 0.12, h * 0.3, 140, [130, 56, 18], 0.85);
    applyRadialTorchGlow(buf, w * 0.88, h * 0.3, 140, [130, 56, 18], 0.85);
  } else if (scene === 'smithy') {
    drawStoneWallBase(buf, w, floorY, makeRamp('#453430', [16, 10, 12], [232, 166, 114]), false);
    drawStoneFlagFloor(buf, w, h, floorY, makeRamp('#302624', [12, 10, 14], [214, 152, 102]), false);
    drawArchway(buf, Math.round(w * 0.5), Math.round(h * 0.25), floorY + 2, Math.round(w * 0.13), makeRamp('#4f3830'), false, false);
    drawArchway(buf, Math.round(w * 0.16), Math.round(h * 0.38), floorY + 2, Math.round(w * 0.09), makeRamp('#573d34'), false, false);
    buf.fillRect(Math.round(w * 0.16) - 34, floorY - 22, 68, 22, [156, 40, 18]);
    buf.fillRect(Math.round(w * 0.16) - 22, floorY - 15, 44, 14, [236, 118, 32]);
    drawWoodPillar(buf, Math.round(w * 0.78), 24, 0, floorY + 8, woodRamp);
    for (let i = 0; i < 4; i++) {
      const sx = Math.round(w * 0.85 + i * 18);
      buf.fillRect(sx, 50, 4, 64, [158, 172, 194]);
      buf.fillRect(sx - 6, 50, 16, 4, [202, 154, 78]);
    }
    applyRadialTorchGlow(buf, w * 0.16, floorY - 16, 185, [156, 72, 22], 0.9);
    applyRadialTorchGlow(buf, w * 0.86, h * 0.3, 120, [120, 62, 22], 0.7);
  } else if (scene === 'tavern') {
    drawStoneWallBase(buf, w, floorY, makeRamp('#47362c', [18, 12, 14], [228, 176, 118]), false);
    drawStoneFlagFloor(buf, w, h, floorY, makeRamp('#3d2516', [16, 8, 6], [182, 128, 78]), true);
    drawArchway(buf, Math.round(w * 0.5), Math.round(h * 0.2), floorY, Math.round(w * 0.14), makeRamp('#4f3b30'), false, false);
    buf.fillRect(0, 0, w, 16, [38, 22, 12]);
    drawWoodPillar(buf, Math.round(w * 0.14), 24, 0, floorY + 12, woodRamp);
    drawWoodPillar(buf, Math.round(w * 0.82), 24, 0, floorY + 12, woodRamp);
    for (const wx of [Math.round(w * 0.24), Math.round(w * 0.76)]) {
      buf.fillRect(wx - 28, 32, 56, 62, [16, 12, 14]);
      drawDitherSky(buf, wx + 25, 91, sky.stops, false, wx - 25, wx + 25, 35);
      buf.fillRect(wx - 1, 35, 3, 56, [20, 14, 12]);
      buf.fillRect(wx - 25, 62, 50, 3, [20, 14, 12]);
    }
    for (const bx of [36, w - 58]) {
      buf.shadedCapsule(bx, floorY - 34, bx, floorY + 4, 20, 22, woodRamp);
      buf.fillRect(bx - 21, floorY - 26, 42, 4, [44, 48, 58]);
      buf.fillRect(bx - 21, floorY - 9, 42, 4, [44, 48, 58]);
    }
    applyRadialTorchGlow(buf, w * 0.22, h * 0.26, 150, [135, 76, 24], 0.75);
    applyRadialTorchGlow(buf, w * 0.82, h * 0.28, 165, [150, 82, 26], 0.85);
  } else if (scene === 'apothecary') {
    drawStoneWallBase(buf, w, floorY, makeRamp('#33423d', [12, 16, 18], [174, 216, 200]), true);
    drawStoneFlagFloor(buf, w, h, floorY, makeRamp('#242e2a', [10, 14, 14], [140, 182, 166]), false);
    drawArchway(buf, Math.round(w * 0.5), 22, floorY, Math.round(w * 0.13), makeRamp('#40544d'), false, true);
    drawDitherSky(buf, Math.round(w * 0.5) + 42, 136, sky.stops, sky.isNight, Math.round(w * 0.5) - 42, Math.round(w * 0.5) + 42, 34);
    for (const sx of [26, w - 146]) {
      buf.fillRect(sx, 74, 120, 7, [62, 38, 22]);
      buf.fillRect(sx, 130, 120, 7, [62, 38, 22]);
      const cols = ['#56e89b', '#66c2ff', '#d47aff', '#f5bc42'];
      for (let i = 0; i < 4; i++) {
        buf.shadedEllipsoid(sx + 18 + i * 28, 61, 7, 10, makeRamp(cols[i]));
        buf.shadedEllipsoid(sx + 18 + i * 28, 117, 7, 10, makeRamp(cols[(i + 2) % 4]));
      }
    }
    applyRadialTorchGlow(buf, 88, 72, 118, [56, 118, 92], 0.7);
    applyRadialTorchGlow(buf, w - 88, 72, 118, [118, 84, 34], 0.7);
  } else if (scene === 'market' || scene === 'stable') {
    drawDitherSky(buf, w, Math.round(h * 0.65), sky.stops, sky.isNight);
    for (let x = 0; x < w; x += 96) {
      const peak = 52 + ((x * 7) % 36);
      buf.shadedPoly([[x, Math.round(h * 0.7)], [x, peak + 32], [x + 48, peak], [x + 96, peak + 32], [x + 96, Math.round(h * 0.7)]], stoneRamp);
      buf.fillRect(x + 38, peak + 42, 11, 14, [232, 174, 72]);
    }
    drawStoneWallBase(buf, 110, floorY, stoneRamp, sky.moss, 22);
    for (let x = w - 110; x < w; x += 28) {
      for (let y = 22; y < floorY; y += 13) buf.drawStoneBrick(x, y, 27, 13, stoneRamp, x + y, false);
    }
    drawStoneFlagFloor(buf, w, h, floorY, floorRamp, true);
    if (scene === 'market') {
      for (let sx = 0, idx = 0; sx < w; sx += 28, idx++) {
        const col: RGB = idx % 2 === 0 ? [142, 42, 36] : [218, 198, 158];
        const dark: RGB = idx % 2 === 0 ? [88, 22, 20] : [156, 136, 102];
        buf.fillRect(sx, 0, 28, 17, col);
        buf.fillRect(sx, 17, 28, 5, dark);
        buf.fillRect(sx, 22, 28, 1, [16, 12, 16]);
      }
    } else {
      buf.fillRect(0, 0, w, 16, [48, 30, 16]);
      drawWoodPillar(buf, 28, 24, 0, floorY + 12, woodRamp);
      drawWoodPillar(buf, w - 52, 24, 0, floorY + 12, woodRamp);
    }
    applyRadialTorchGlow(buf, 105, 92, 130, [130, 82, 34], 0.72);
    applyRadialTorchGlow(buf, w - 105, 92, 130, [130, 82, 34], 0.72);
  } else if (scene === 'wilds' || scene === 'warren') {
    drawDitherSky(buf, w, floorY + 8, sky.stops, sky.isNight);
    if (scene === 'wilds') {
      buf.shadedPoly([[0, floorY], [116, 62], [234, 114], [390, 48], [w, 102], [w, floorY]], makeRamp('#263142'));
      for (let i = 0; i < 20; i++) {
        const tx = Math.round((i / 19) * w);
        const th = 48 + (i % 3) * 20;
        buf.shadedPoly([[tx, floorY - th], [tx - 24, floorY + 2], [tx + 24, floorY + 2]], makeRamp('#1b2e22'));
      }
    } else {
      drawStoneWallBase(buf, w, floorY, makeRamp('#2c362e'), true);
      drawArchway(buf, Math.round(w * 0.5), 42, floorY, Math.round(w * 0.13), makeRamp('#374238'), true, true);
    }
    drawStoneFlagFloor(buf, w, h, floorY, makeRamp(scene === 'warren' ? '#263028' : '#243023'), false);
    buf.drawStoneBrick(0, floorY + 6, 64, 44, stoneRamp, 11, true);
    buf.drawStoneBrick(w - 66, floorY + 6, 66, 44, stoneRamp, 22, true);
    applyRadialTorchGlow(buf, w * 0.82, 100, 145, scene === 'warren' ? [70, 168, 98] : [140, 74, 24], 0.78);
  } else {
    drawStoneWallBase(buf, w, floorY, stoneRamp, sky.moss);
    drawArchway(buf, Math.round(w * 0.5), Math.round(h * 0.16), floorY + 2, Math.round(w * 0.13), stoneRamp, true, sky.moss);
    drawArchway(buf, Math.round(w * 0.18), Math.round(h * 0.34), floorY + 2, Math.round(w * 0.085), stoneRamp, true, sky.moss);
    drawArchway(buf, Math.round(w * 0.84), Math.round(h * 0.36), floorY + 2, Math.round(w * 0.085), stoneRamp, true, sky.moss);
    const winX = Math.round(w * 0.24);
    const winY = 22;
    buf.fillRect(winX - 32, winY - 3, 64, 44, stoneRamp[0]);
    drawDitherSky(buf, winX + 29, winY + 38, sky.stops, sky.isNight, winX - 29, winX + 29, winY);
    buf.shadedEllipsoid(winX, winY + 19, 12, 12, makeRamp('#d4ecff'));
    for (let bx = winX - 22; bx <= winX + 22; bx += 10) buf.fillRect(bx, winY, 3, 38, [18, 22, 30]);
    for (const bx of [Math.round(w * 0.33), Math.round(w * 0.67)]) {
      buf.shadedPoly([[bx - 14, 48], [bx + 14, 48], [bx + 14, 130], [bx, 146], [bx - 14, 130]], makeRamp('#822121'));
      buf.fillRect(bx - 1, 64, 3, 52, [238, 198, 98]);
      buf.fillRect(bx - 8, 82, 16, 3, [238, 198, 98]);
    }
    drawWoodPillar(buf, Math.round(w * 0.72), 28, 0, floorY + 8, woodRamp);
    drawStoneFlagFloor(buf, w, h, floorY, floorRamp, true);
    applyRadialTorchGlow(buf, winX + 20, 92, 160, [34, 62, 102], 0.78);
    applyRadialTorchGlow(buf, Math.round(w * 0.8), Math.round(h * 0.44), 170, [156, 72, 22], 0.9);
  }

  // Subtle central darkening behind bust portrait + bottom gradient vignette for character readability
  const cxBg = w * 0.5;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dxCenter = Math.abs(px - cxBg) / (w * 0.24);
      if (dxCenter < 1) {
        const pull = (1 - dxCenter * dxCenter) * 26;
        buf.addLight(px, py, -pull, -pull, -pull * 0.8);
      }
      if (py >= h - 26) {
        const a = (py - (h - 26)) / 26;
        const th = (BAYER_4X4[py & 3][px & 3] + 0.5) / 16;
        if (a > th * 0.85) buf.addLight(px, py, -36, -34, -26);
      }
    }
  }

  staticSceneCache.set(cacheKey, new Uint8ClampedArray(buf.data));
  return buf.data;
}

export function drawHdSceneBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    scene: SceneBackdropKind;
    phase: string;
    weather: WeatherType | string;
    timeSec: number;
  }
) {
  const { scene, phase, weather, timeSec } = opts;
  const buf = new PixelBuffer(w, h);
  buf.copyFrom(buildStaticSceneBuffer(w, h, scene, phase, weather));

  const flicker = Math.round(Math.sin(timeSec * 12) * 2 + Math.cos(timeSec * 7) * 1.5);
  const drawAnimatedTorch = (tx: number, ty: number, radius: number, green = false) => {
    buf.fillRect(tx - 5, ty, 10, 7, [58, 62, 74]);
    buf.fillRect(tx - 2, ty + 7, 4, 11, [32, 34, 42]);
    const fh = 13 + Math.abs(flicker) * 1.4;
    for (let dy = 0; dy <= fh; dy++) {
      const span = Math.max(1, Math.round((1 - dy / (fh + 1)) * 5.8));
      for (let dx = -span; dx <= span; dx++) {
        const col: RGB =
          dy < 5
            ? green
              ? [210, 255, 224]
              : [255, 248, 178]
            : dy < fh - 3
              ? green
                ? [92, 232, 138]
                : [255, 148, 42]
              : green
                ? [38, 152, 86]
                : [188, 54, 22];
        buf.setPx(tx + dx + (dy > 5 ? Math.sign(flicker) : 0), ty - dy, col);
      }
    }
    applyRadialTorchGlow(buf, tx, ty - 7, radius + flicker * 4, green ? [14, 48, 22] : [38, 18, 6], 0.85);
  };

  if (scene === 'guild' || scene === 'tavern' || scene === 'market' || scene === 'stable') {
    drawAnimatedTorch(Math.round(w * 0.8), Math.round(h * 0.44), 80);
  } else if (scene === 'smithy') {
    drawAnimatedTorch(Math.round(w * 0.16), Math.round(h * 0.64), 98);
    for (let i = 0; i < 16; i++) {
      const sx = Math.round(w * 0.12 + ((i * 29 + timeSec * 24) % 80));
      const sy = Math.round(h * 0.72 - ((i * 31 + timeSec * 48) % 92));
      buf.setPx(sx, sy, i % 2 === 0 ? [255, 234, 128] : [255, 122, 42]);
    }
  } else if (scene === 'sanctum') {
    drawAnimatedTorch(Math.round(w * 0.12), Math.round(h * 0.3), 82);
    drawAnimatedTorch(Math.round(w * 0.88), Math.round(h * 0.3), 82);
    for (let i = 0; i < 24; i++) {
      const sx = Math.round((i * 39 + Math.sin(timeSec * 2 + i) * 14) % w);
      const sy = Math.round(h - ((i * 29 + timeSec * 36) % h));
      buf.setPx(sx, sy, i % 2 === 0 ? [255, 224, 112] : [255, 96, 36]);
    }
  } else if (scene === 'warren') {
    drawAnimatedTorch(Math.round(w * 0.82), Math.round(h * 0.46), 80, true);
  }

  const wLower = (weather ?? 'clear').toLowerCase();
  if (wLower.includes('rain') || wLower.includes('storm')) {
    for (let i = 0; i < 48; i++) {
      const rx = Math.round(((i * 47 + timeSec * 155) % (w + 24)) - 12);
      const ry = Math.round(((i * 35 + timeSec * 280) % (h + 18)) - 9);
      buf.line(rx, ry, rx - 5, ry + 11, [156, 206, 255]);
    }
  } else if (wLower.includes('frost') || wLower.includes('snow')) {
    for (let i = 0; i < 42; i++) {
      const sx = Math.round((i * 41 + timeSec * 32 + Math.sin(timeSec + i) * 8) % w);
      const sy = Math.round((i * 31 + timeSec * 44) % h);
      buf.setPx(sx, sy, [238, 246, 255]);
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  buf.flushToCanvas(ctx);
  ctx.restore();
}

/* ==================== 288x270 HD CHEST-UP ANIME PIXEL PORTRAIT RENDERER ==================== */

export function drawHdNpcPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: NpcPortraitParams,
  mood: PortraitMood,
  blinkAmount: number,
  timeSec: number,
  speaking = false
) {
  const spec: PaperDollSpec = buildNpcPaperDollSpec({
    id: params.id,
    name: params.name,
    spriteKey: params.spriteKey,
    occupation: params.occupation,
    race: params.race,
    gender: params.gender,
    guardKind: params.guardKind,
    isElder: params.isElder,
  });

  const arch = resolveNpcPortraitArchetype(params, spec);
  const race: RaceId = params.race ?? 'human';
  const isFemale = (spec.gender ?? 'male') === 'female';
  const isPatron = params.faction === 'patron' || spec.headgear === 'aurelion_flame' || params.id === 'npc_aurelion';
  const ink: RGB = [20, 14, 24];

  const skinRamp = makeRamp(spec.skin, [46, 18, 30], [255, 232, 202]);
  const coatRamp = makeRamp(spec.chestMain, [18, 12, 28], [255, 226, 178]);
  const innerHex =
    spec.bodyStyle === 'plate'
      ? '#838ea3'
      : spec.bodyStyle === 'apron' || spec.bodyStyle === 'overalls'
        ? '#efe6d6'
        : spec.bodyStyle === 'doublet'
          ? '#3b6d82'
          : '#ede5d8';
  const innerRamp = makeRamp(innerHex, [28, 22, 42], [255, 252, 244]);
  const leatherRamp = makeRamp(spec.beltMain || '#6b3e24', [20, 12, 14], [235, 178, 114]);
  const steelRamp = makeRamp('#939eb5', [24, 26, 42], [244, 250, 255]);
  const goldRamp = makeRamp('#e3b74f', [46, 26, 12], [255, 252, 208]);
  const hairRamp = makeRamp(spec.hair, [22, 13, 30], hexToRgb(spec.hairHi ?? '#ebd8b0'));

  // Crisp 270p HD Anime Pixel Bust Grid: 288 x 270
  const vw = 288;
  const vh = 270;
  const spr = new PixelBuffer(vw, vh);

  const breath = Math.round(Math.sin(timeSec * 2.2) * 1.4);
  const hairSway = Math.round(Math.sin(timeSec * 2.5) * 2.2);
  const cx = 144;
  // Crisp anime proportions: 11px slender neck + sculpted hourglass/hero torso + roomy hair crown
  const headY = 102 + breath;
  const neckTop = headY + 33;
  const shY = headY + 52;
  const idHash = hashKey(`${params.id}:${params.name}`);

  const backLayer = new PixelBuffer(vw, vh);
  const chestLayer = new PixelBuffer(vw, vh);
  const headLayer = new PixelBuffer(vw, vh);
  const frontLayer = new PixelBuffer(vw, vh);

  const hg = spec.headgear;
  const coveredCrown =
    hg === 'steel_helm' ||
    hg === 'barbute_helm' ||
    hg === 'dwarf_helm' ||
    hg === 'miner_helm' ||
    hg === 'ranger_hood' ||
    hg === 'traveler_hood' ||
    hg === 'acolyte_hood' ||
    hg === 'merchant_beret' ||
    hg === 'straw_hat';

  /* ---------- 1. BACK LAYER: VOLUMINOUS ANIME HAIR, HORNS, CAPE & QUIVER ---------- */
  if (arch.poseKind === 'patron_divine') {
    for (let i = 0; i < 8; i++) {
      const a = timeSec * 0.5 + (i * Math.PI) / 4;
      backLayer.shadedEllipsoid(cx + Math.cos(a) * 64, headY - 4 + Math.sin(a) * 60, 7, 7, goldRamp, { celCrisp: true });
    }
    backLayer.shadedEllipsoid(cx, headY - 2, 46, 46, makeRamp('#ff751f'), { celCrisp: true });
  }

  if (spec.cloakColor && !(isFemale && (spec.bodyStyle === 'robe' || spec.bodyStyle === 'tunic' || spec.bodyStyle === 'doublet'))) {
    const capeRamp = makeRamp(spec.cloakColor, [16, 10, 24]);
    backLayer.shadedPoly(
      [
        [cx - 34, shY - 4],
        [cx - 68 - hairSway, shY + 34],
        [cx - 82 - hairSway, vh],
        [cx + 82 + hairSway, vh],
        [cx + 68 + hairSway, shY + 34],
        [cx + 34, shY - 4],
      ],
      capeRamp,
      [0.55, -0.45],
      { celSteps: true }
    );
    backLayer.curveStroke([[cx - 42, shY + 18], [cx - 56 - hairSway, vh - 10]], capeRamp[1], 1);
    backLayer.curveStroke([[cx + 44, shY + 18], [cx + 58 + hairSway, vh - 10]], capeRamp[1], 1);
  }

  if (arch.poseKind === 'ranger_bow' || arch.propKind === 'bow_quiver') {
    backLayer.shadedCapsule(cx - 54, shY - 12, cx - 36, shY + 34, 8.5, 7.5, leatherRamp, { celCrisp: true });
    for (const ax of [cx - 60, cx - 52, cx - 44]) {
      backLayer.line(ax, shY - 32, ax + 5, shY - 8, [224, 206, 168], 2);
      backLayer.fillPoly([[ax - 4, shY - 29], [ax, shY - 39], [ax + 4, shY - 29]], [188, 48, 40]);
    }
    for (let a = -0.95; a <= 0.65; a += 0.05) {
      backLayer.shadedEllipsoid(cx + 16 + Math.cos(a) * 56, shY + 26 + Math.sin(a) * 62, 3.0, 3.0, leatherRamp, { celCrisp: true });
    }
  }

  // Sweeping curved Demon/Ram horns (Ashborn) or Draconic horns (Kobold) in backLayer
  if ((spec.horns || race === 'ashborn' || race === 'kobold') && !coveredCrown) {
    const hornRamp = makeRamp(race === 'ashborn' ? '#241c29' : '#6b5342', [10, 6, 14], [255, 162, 118]);
    for (const side of [-1, 1] as const) {
      if (race === 'ashborn') {
        backLayer.fillBezierRibbon(
          [
            [cx + side * 24, headY - 34],
            [cx + side * 66, headY - 46],
            [cx + side * 72, headY - 16],
            [cx + side * 52, headY + 2],
          ],
          [8.5, 9.5, 6.2, 1.4],
          hornRamp[2],
          hornRamp[1]
        );
        backLayer.curveStroke([[cx + side * 26, headY - 41], [cx + side * 62, headY - 48], [cx + side * 70, headY - 22]], hornRamp[4], 1);
        for (const [rx, ry] of [[42, -41], [54, -44], [65, -36], [69, -24]] as const) {
          backLayer.line(cx + side * rx, headY + ry - 4, cx + side * (rx - 3), headY + ry + 5, hornRamp[0], 1);
        }
      } else {
        backLayer.fillBezierRibbon(
          [[cx + side * 22, headY - 36], [cx + side * 44, headY - 60], [cx + side * 58, headY - 72]],
          [6.5, 4.2, 1.2],
          hornRamp[3],
          hornRamp[1]
        );
      }
    }
  }

  if (race !== 'slime' && !isPatron) {
    if (arch.hairStyle === 'long_flowing') {
      // Lush anime flaring back hair + flying side wing tips (Rias / Ristarte / Ceris style!)
      backLayer.shadedPoly(
        [
          [cx - 38, headY - 28],
          [cx - 56 - hairSway * 0.4, headY + 24],
          [cx - 72 - hairSway, shY + 56],
          [cx - 66 - hairSway, vh - 2],
          [cx + 66 + hairSway, vh - 2],
          [cx + 72 + hairSway, shY + 56],
          [cx + 56 + hairSway * 0.4, headY + 24],
          [cx + 38, headY - 28],
        ],
        hairRamp,
        [0.45, -0.5],
        { celSteps: true }
      );
      for (const side of [-1, 1] as const) {
        // Swept flaring side hair wing locks framing silhouette
        backLayer.fillBezierRibbon(
          [[cx + side * 46, headY + 28], [cx + side * 68 + hairSway * 0.6, shY + 24], [cx + side * 82 + hairSway, shY + 62]],
          [7, 5, 0.9],
          hairRamp[3],
          hairRamp[1]
        );
        backLayer.fillBezierRibbon(
          [[cx + side * 52, shY + 28], [cx + side * 66 + hairSway * 0.8, shY + 72], [cx + side * 60 + hairSway, vh - 4]],
          [7, 4.5, 0.8],
          hairRamp[2],
          hairRamp[1]
        );
      }
      for (const sx of [-40, -24, 26, 42]) {
        backLayer.curveStroke([[cx + sx, headY + 24], [cx + sx * 1.15 - hairSway * 0.3, vh - 10]], hairRamp[1], 1);
      }
    } else if (arch.hairStyle === 'high_ponytail') {
      backLayer.fillBezierRibbon(
        [[cx - 26, headY - 26], [cx - 54 - hairSway * 0.4, headY + 12], [cx - 66 - hairSway, shY + 46], [cx - 52 - hairSway, vh - 4]],
        [10, 18, 13, 1.5],
        hairRamp[3],
        hairRamp[1]
      );
      backLayer.fillBezierRibbon(
        [[cx - 42, headY + 6], [cx - 68 - hairSway * 0.6, headY + 48], [cx - 72 - hairSway, shY + 66]],
        [6, 4.5, 0.8],
        hairRamp[2],
        hairRamp[1]
      );
      // Crisp anime ribbon bow at ponytail tie
      const rib = hexToRgb(spec.hairRibbon ?? '#2a2234');
      backLayer.fillPoly([[cx - 28, headY - 26], [cx - 44, headY - 36], [cx - 40, headY - 20]], rib);
      backLayer.fillEllipse(cx - 26, headY - 25, 5.5, 5.5, rib);
    } else if (arch.hairStyle === 'twin_braids') {
      const rib = hexToRgb(spec.hairRibbon ?? '#c43b3b');
      for (const side of [-1, 1] as const) {
        const bx = cx + side * 36;
        for (let bi = 0; bi < 5; bi++) {
          backLayer.shadedEllipsoid(bx + side * (bi * 2.0) + hairSway * 0.25, headY + 18 + bi * 16, 8, 9, hairRamp, { celCrisp: true });
        }
        backLayer.fillEllipse(bx + side * 8 + hairSway * 0.25, headY + 96, 5, 5, rib);
      }
    } else if (arch.hairStyle === 'sleek_bob' || arch.hairStyle === 'tousled_curl') {
      backLayer.fillBezierRibbon([[cx - 30, headY + 6], [cx - 44, headY + 32], [cx - 54, headY + 44]], [12, 9, 1.2], hairRamp[2], hairRamp[1]);
      backLayer.fillBezierRibbon([[cx + 30, headY + 6], [cx + 44, headY + 32], [cx + 55, headY + 44]], [12, 9, 1.2], hairRamp[2], hairRamp[1]);
    } else {
      // Dynamic spiky anime back-of-neck & ear hair tufts (Naofumi / Seiya / Issei!)
      backLayer.fillBezierRibbon([[cx - 28, headY - 8], [cx - 48, headY + 18], [cx - 58, headY + 30]], [9, 6, 0.8], hairRamp[2], hairRamp[1]);
      backLayer.fillBezierRibbon([[cx + 28, headY - 8], [cx + 48, headY + 18], [cx + 58, headY + 30]], [9, 6, 0.8], hairRamp[2], hairRamp[1]);
      backLayer.fillBezierRibbon([[cx - 22, headY + 16], [cx - 36, headY + 36], [cx - 42, headY + 46]], [8, 5, 0.8], hairRamp[2], hairRamp[1]);
      backLayer.fillBezierRibbon([[cx + 22, headY + 16], [cx + 36, headY + 36], [cx + 42, headY + 46]], [8, 5, 0.8], hairRamp[2], hairRamp[1]);
    }
  }

  /* ---------- 2. CHEST LAYER: HOURGLASS ANIME BUST VS TAILORED HERO JACKETS ---------- */
  const shW = spec.stocky ? 64 : isFemale ? 42 : 57;
  const farShX = cx - shW + 3;
  const nearShX = cx + shW - 1;
  const neckW = isFemale ? 9.5 : spec.stocky ? 16 : 13.5;
  const isBareShoulderFemale =
    isFemale && (spec.bodyStyle === 'robe' || spec.bodyStyle === 'tunic' || spec.bodyStyle === 'overalls' || spec.bodyStyle === 'apron');

  if (isFemale) {
    // Sleek fitted arms tucked naturally inward along the hourglass waist (no penguin wing flare!)
    const armRamp = isBareShoulderFemale && spec.bodyStyle !== 'overalls' && spec.bodyStyle !== 'apron' ? skinRamp : coatRamp;
    chestLayer.shadedCapsule(farShX + 3, shY + 10, cx - 35, vh + 2, 10.5, 10, armRamp, { celCrisp: true });
    chestLayer.shadedCapsule(nearShX - 3, shY + 10, cx + 35, vh + 2, 11, 10.5, armRamp, { celCrisp: true });

    // Sculpted Hourglass Female Torso Base (narrow shoulders -> full bust -> cinched slim waist -> gentle hip flare)
    chestLayer.shadedPoly(
      [
        [cx - neckW - 2, shY - 2],
        [farShX + 2, shY + 9],
        [cx - 35, shY + 38],
        [cx - 22, shY + 72],
        [cx - 29, vh],
        [cx + 29, vh],
        [cx + 22, shY + 72],
        [cx + 35, shY + 38],
        [nearShX - 2, shY + 9],
        [cx + neckW + 2, shY - 2],
      ],
      skinRamp,
      [0.65, -0.35],
      { celSteps: true }
    );

    // Upper-chest skin, clavicle hollows & sculpted dual cel-shaded bust swells
    chestLayer.fillSmoothPoly([[cx - 36, shY + 4], [cx + 36, shY + 4], [cx + 32, shY + 62], [cx - 32, shY + 62]], skinRamp[3]);
    chestLayer.fillSmoothPoly([[cx - 36, shY + 4], [cx - 18, shY + 4], [cx - 20, shY + 60], [cx - 32, shY + 60]], skinRamp[2]);
    chestLayer.shadedEllipsoid(cx - 14, shY + 35, 14, 12, skinRamp, { celCrisp: true });
    chestLayer.shadedEllipsoid(cx + 15, shY + 35, 14.5, 12, skinRamp, { celCrisp: true });
    chestLayer.curveStroke([[cx - 26, shY + 8], [cx - 7, shY + 12]], skinRamp[2], 1);
    chestLayer.curveStroke([[cx + 7, shY + 12], [cx + 26, shY + 8]], skinRamp[2], 1);
    chestLayer.curveStroke([[cx - 1, shY + 28], [cx - 1, shY + 48]], skinRamp[1], 1);
    chestLayer.curveStroke([[cx - 27, shY + 42], [cx - 13, shY + 48], [cx - 1, shY + 42]], skinRamp[1], 1);
    chestLayer.curveStroke([[cx + 1, shY + 42], [cx + 14, shY + 48], [cx + 28, shY + 42]], skinRamp[1], 1);

    if (spec.bodyStyle === 'overalls' || spec.bodyStyle === 'apron') {
      // Cow Girl (103517712): crisp puffed ruffled blouse + sculpted overalls over bust
      chestLayer.shadedCapsule(farShX + 2, shY + 10, cx - 35, vh + 2, 11.5, 10.5, innerRamp, { celCrisp: true });
      chestLayer.shadedCapsule(nearShX - 2, shY + 10, cx + 35, vh + 2, 12, 11, innerRamp, { celCrisp: true });
      for (let i = -3; i <= 3; i++) {
        const rx = cx + i * 9;
        const ry = shY + 34 - Math.abs(i) * 4.2;
        chestLayer.fillEllipse(rx, ry, 5.2, 4.2, innerRamp[5]);
        chestLayer.curveStroke([[rx - 4, ry + 3], [rx, ry + 5], [rx + 4, ry + 3]], innerRamp[2], 1);
      }
      chestLayer.shadedPoly(
        [[cx - 32, shY + 40], [cx, shY + 44], [cx + 32, shY + 40], [cx + 22, shY + 74], [cx + 26, vh], [cx - 26, vh], [cx - 22, shY + 74]],
        coatRamp,
        [0.6, -0.4],
        { celSteps: true }
      );
      chestLayer.curveStroke([[cx - 31, shY + 41], [cx - 13, shY + 48], [cx, shY + 44], [cx + 13, shY + 48], [cx + 31, shY + 41]], coatRamp[1], 1);
      for (const sx of [cx - 24, cx + 16]) {
        chestLayer.shadedPoly([[sx, shY + 4], [sx + 8, shY + 4], [sx + 8, shY + 44], [sx, shY + 44]], coatRamp, [0.55, -0.4], { celSteps: true });
        chestLayer.fillRect(sx - 1, shY + 25, 10, 6, steelRamp[4]);
        chestLayer.fillRect(sx + 2, shY + 27, 4, 2.5, coatRamp[2]);
        chestLayer.fillEllipse(sx + 4, shY + 39, 1.8, 1.8, steelRamp[5]);
      }
    } else if (spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard' || spec.bodyStyle === 'leather') {
      // Heroic Valkyrie / Cautious Hero Female Armor (104947142): gold-piped corset bustier, criss-cross lacing & high collar ruby brooch!
      const bodiceRamp = coatRamp;
      chestLayer.shadedCapsule(farShX + 2, shY + 12, cx - 35, vh + 2, 11, 10, innerRamp, { celCrisp: true });
      chestLayer.shadedCapsule(nearShX - 2, shY + 12, cx + 35, vh + 2, 11.5, 10.5, innerRamp, { celCrisp: true });
      chestLayer.shadedPoly(
        [
          [cx - 34, shY + 36],
          [cx - 15, shY + 34],
          [cx, shY + 42],
          [cx + 15, shY + 34],
          [cx + 34, shY + 36],
          [cx + 22, shY + 72],
          [cx + 26, vh],
          [cx - 26, vh],
          [cx - 22, shY + 72],
        ],
        bodiceRamp,
        [0.6, -0.4],
        { celSteps: true }
      );
      chestLayer.curveStroke([[cx - 34, shY + 36], [cx - 15, shY + 34], [cx, shY + 42], [cx + 15, shY + 34], [cx + 34, shY + 36]], goldRamp[4], 2);
      chestLayer.shadedPoly([[cx - 7, shY + 43], [cx + 7, shY + 43], [cx + 5, vh], [cx - 5, vh]], leatherRamp, [0.5, -0.4], { celSteps: true });
      for (let ly = shY + 46; ly < vh - 10; ly += 12) {
        chestLayer.line(cx - 5, ly, cx + 5, ly + 9, goldRamp[4], 1.5);
        chestLayer.line(cx + 5, ly, cx - 5, ly + 9, goldRamp[3], 1.5);
      }
      chestLayer.shadedPoly([[cx - 15, shY - 2], [cx + 15, shY - 2], [cx + 22, shY + 15], [cx, shY + 19], [cx - 22, shY + 15]], bodiceRamp, [0.55, -0.45], { celSteps: true });
      chestLayer.curveStroke([[cx - 14, shY - 1], [cx + 14, shY - 1]], goldRamp[4], 1.5);
      chestLayer.curveStroke([[cx - 22, shY + 14], [cx, shY + 19], [cx + 22, shY + 14]], goldRamp[4], 1.5);
      chestLayer.shadedEllipsoid(cx, shY + 15, 5, 6, makeRamp('#cf2d3a'), { celCrisp: true });
      chestLayer.fillEllipse(cx - 1.5, shY + 13, 1.5, 1.8, [255, 224, 224]);
    } else if (race === 'ashborn') {
      // Ashborn Demoness (104648761): dramatic gothic mantle, choker, amber core crystal & silver bustier
      const gothRamp = makeRamp('#231d29', [10, 6, 14], [198, 176, 212]);
      chestLayer.shadedPoly([[cx - 30, shY + 22], [cx - 66, shY - 6], [cx - 72, shY + 24], [cx - 34, shY + 48]], gothRamp, [0.6, -0.4], { celSteps: true });
      chestLayer.shadedPoly([[cx + 30, shY + 22], [cx + 66, shY - 6], [cx + 72, shY + 24], [cx + 34, shY + 48]], gothRamp, [0.6, -0.4], { celSteps: true });
      chestLayer.curveStroke([[cx - 66, shY - 6], [cx - 34, shY + 20]], [196, 46, 46], 1.5);
      chestLayer.curveStroke([[cx + 66, shY - 6], [cx + 34, shY + 20]], [196, 46, 46], 1.5);
      chestLayer.shadedPoly(
        [[cx - 34, shY + 42], [cx - 15, shY + 38], [cx, shY + 50], [cx + 15, shY + 38], [cx + 34, shY + 42], [cx + 22, shY + 72], [cx + 25, vh], [cx - 25, vh], [cx - 22, shY + 72]],
        gothRamp,
        [0.6, -0.4],
        { celSteps: true }
      );
      chestLayer.curveStroke([[cx - 34, shY + 42], [cx - 15, shY + 38], [cx, shY + 50], [cx + 15, shY + 38], [cx + 34, shY + 42]], steelRamp[4], 1.5);
      chestLayer.shadedPoly([[cx - 13, shY - 4], [cx + 13, shY - 4], [cx + 17, shY + 10], [cx - 17, shY + 10]], gothRamp, [0.55, -0.4], { celSteps: true });
      chestLayer.line(cx - 17, shY + 10, cx, shY + 23, steelRamp[4], 1);
      chestLayer.line(cx + 17, shY + 10, cx, shY + 23, steelRamp[4], 1);
      chestLayer.fillPoly([[cx, shY + 16], [cx + 7.5, shY + 28], [cx, shY + 40], [cx - 7.5, shY + 28]], [255, 146, 36]);
      chestLayer.fillPoly([[cx, shY + 20], [cx + 4, shY + 28], [cx, shY + 36], [cx - 4, shY + 28]], [255, 240, 148]);
    } else if (spec.bodyStyle === 'doublet' || params.occupation === 'merchant' || params.occupation === 'scholar') {
      // High School DxD / Academy Guild Heroine (110238585 / 110259473): crisp white collared pleated bust blouse, ribbon tie & cinched corset vest!
      const blouseRamp = makeRamp('#f2efe9', [58, 54, 78], [255, 254, 252]);
      const corsetRamp = makeRamp(spec.chestMain || '#2c2938', [14, 10, 22]);
      chestLayer.shadedCapsule(farShX + 2, shY + 10, cx - 35, vh + 2, 11, 9.5, blouseRamp, { celCrisp: true });
      chestLayer.shadedCapsule(nearShX - 2, shY + 10, cx + 35, vh + 2, 11.5, 10, blouseRamp, { celCrisp: true });
      // Sculpted rounded white pleated bust over chest
      chestLayer.shadedPoly(
        [[cx - 34, shY + 6], [cx + 34, shY + 6], [cx + 36, shY + 44], [cx + 22, shY + 58], [cx - 22, shY + 58], [cx - 36, shY + 44]],
        blouseRamp,
        [0.65, -0.35],
        { celSteps: true }
      );
      chestLayer.shadedEllipsoid(cx - 15, shY + 35, 15, 13, blouseRamp, { celCrisp: true });
      chestLayer.shadedEllipsoid(cx + 15, shY + 35, 15.5, 13, blouseRamp, { celCrisp: true });
      // Under-bust shadow line & crisp vertical anime shirt pleats (DxD signature!)
      chestLayer.curveStroke([[cx - 35, shY + 44], [cx - 15, shY + 50], [cx, shY + 44], [cx + 15, shY + 50], [cx + 35, shY + 44]], blouseRamp[1], 1);
      for (const px of [-24, -14, 0, 14, 24]) {
        chestLayer.curveStroke([[cx + px * 0.7, shY + 18], [cx + px, shY + 34], [cx + px * 0.75, shY + 48]], blouseRamp[2], 1);
      }
      // Cinched dark button-front corset waistcoat below bust with crisp white piping!
      chestLayer.shadedPoly(
        [[cx - 30, shY + 48], [cx, shY + 52], [cx + 30, shY + 48], [cx + 21, shY + 76], [cx + 28, vh], [cx - 28, vh], [cx - 21, shY + 76]],
        corsetRamp,
        [0.6, -0.4],
        { celSteps: true }
      );
      chestLayer.curveStroke([[cx - 29, shY + 48], [cx, shY + 52], [cx + 29, shY + 48]], [242, 242, 248], 1);
      chestLayer.line(cx, shY + 52, cx, vh, corsetRamp[1], 1);
      for (const by of [shY + 60, shY + 74, shY + 88]) {
        chestLayer.fillEllipse(cx, by, 2, 2, [242, 242, 248]);
      }
      // Crisp shirt collar & ribbon cravat tie at throat
      chestLayer.fillPoly([[cx - 14, shY - 2], [cx, shY + 12], [cx + 14, shY - 2], [cx + 17, shY + 12], [cx, shY + 16], [cx - 17, shY + 12]], blouseRamp[5]);
      const tieCol = hexToRgb(spec.hairRibbon ?? '#241e2e');
      chestLayer.fillPoly([[cx - 4, shY + 10], [cx + 4, shY + 10], [cx + 9, shY + 36], [cx + 2, shY + 38], [cx, shY + 22], [cx - 2, shY + 38], [cx - 9, shY + 36]], tieCol);
      chestLayer.fillEllipse(cx, shY + 11, 3.5, 3, tieCol);
    } else {
      // Elf (104354239) / Ristarte Goddess Style (110632421): bare curved shoulders, ornate gold gem choker, sculpted draped gown & gold belt!
      const gownRamp = innerRamp;
      const trimRamp = makeRamp(spec.chestTrim || '#7044a8');
      chestLayer.shadedPoly(
        [
          [cx - 35, shY + 18],
          [cx - 12, shY + 36],
          [cx, shY + 42],
          [cx + 12, shY + 36],
          [cx + 35, shY + 18],
          [cx + 34, shY + 44],
          [cx + 22, shY + 74],
          [cx + 28, vh],
          [cx - 28, vh],
          [cx - 22, shY + 74],
          [cx - 34, shY + 44],
        ],
        gownRamp,
        [0.65, -0.35],
        { celSteps: true }
      );
      chestLayer.shadedEllipsoid(cx - 14, shY + 37, 14, 12, gownRamp, { celCrisp: true });
      chestLayer.shadedEllipsoid(cx + 14, shY + 37, 14.5, 12, gownRamp, { celCrisp: true });
      chestLayer.curveStroke([[cx - 33, shY + 44], [cx - 14, shY + 50], [cx, shY + 44], [cx + 14, shY + 50], [cx + 33, shY + 44]], gownRamp[2], 1);
      chestLayer.shadedPoly([[cx - 13, shY - 4], [cx + 13, shY - 4], [cx + 15, shY + 8], [cx - 15, shY + 8]], gownRamp, [0.6, -0.4], { celSteps: true });
      chestLayer.curveStroke([[cx - 13, shY - 3], [cx + 13, shY - 3]], goldRamp[4], 1.5);
      chestLayer.curveStroke([[cx - 15, shY + 8], [cx, shY + 12], [cx + 15, shY + 8]], goldRamp[4], 1.5);
      chestLayer.shadedEllipsoid(cx, shY + 14, 4.2, 5.2, makeRamp('#cf2d3a'), { celCrisp: true });
      // Gold-trimmed cinched sash waist near bottom of frame
      chestLayer.shadedPoly([[cx - 24, vh - 28], [cx + 24, vh - 28], [cx + 27, vh], [cx - 27, vh]], trimRamp, [0.6, -0.4], { celSteps: true });
      chestLayer.curveStroke([[cx - 24, vh - 28], [cx + 24, vh - 28]], goldRamp[4], 2);
      chestLayer.shadedEllipsoid(cx, vh - 16, 6.5, 6.5, goldRamp, { celCrisp: true });
      chestLayer.fillEllipse(cx, vh - 16, 3.2, 3.5, [188, 36, 46]);
    }
  } else {
    // MALE ANATOMY (Naofumi / Seiya / Issei style): Sleek tailored jackets, crisp high-popped anime collars & white/gold piping!
    chestLayer.shadedCapsule(farShX + 5, shY + 8, farShX - 8, vh + 2, 15, 14, coatRamp, { celCrisp: true });
    chestLayer.shadedCapsule(nearShX - 5, shY + 8, nearShX + 8, vh + 2, 16, 15, coatRamp, { celCrisp: true });
    chestLayer.curveStroke([[farShX - 4, shY + 34], [farShX - 9, shY + 66]], coatRamp[1], 1);
    chestLayer.curveStroke([[nearShX + 4, shY + 36], [nearShX + 9, shY + 68]], coatRamp[1], 1);

    // Broad muscular V-tapered chest & inner tunic/tee
    chestLayer.shadedPoly(
      [[cx - 38, shY - 2], [cx + 38, shY - 2], [cx + 35, vh], [cx - 35, vh]],
      innerRamp,
      [0.7, -0.35],
      { celSteps: true }
    );
    chestLayer.curveStroke([[cx - 22, shY + 32], [cx - 4, shY + 36]], innerRamp[2], 1);
    chestLayer.curveStroke([[cx + 4, shY + 36], [cx + 22, shY + 30]], innerRamp[2], 1);

    if (spec.bodyStyle === 'apron' || spec.bodyStyle === 'overalls') {
      chestLayer.shadedPoly([[cx - 30, shY + 18], [cx + 30, shY + 18], [cx + 34, vh], [cx - 34, vh]], coatRamp, [0.6, -0.4], { celSteps: true });
      for (const sx of [cx - 26, cx + 16]) {
        chestLayer.shadedPoly([[sx, shY - 2], [sx + 10, shY - 2], [sx + 10, shY + 24], [sx, shY + 24]], leatherRamp, [0.5, -0.4], { celSteps: true });
        chestLayer.fillRect(sx, shY + 14, 10, 6, steelRamp[4]);
      }
    } else {
      chestLayer.shadedPoly([[farShX, shY - 2], [cx - 16, shY], [cx - 17, vh], [farShX - 2, vh]], coatRamp, [0.65, -0.45], { celSteps: true });
      chestLayer.shadedPoly([[cx + 16, shY], [nearShX, shY - 2], [nearShX + 2, vh], [cx + 17, vh]], coatRamp, [0.65, -0.45], { celSteps: true });
      // Crisp white/gold blazer lapel piping (Issei / Naofumi!)
      const edgeTrim: RGB = spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard' ? goldRamp[4] : [234, 236, 244];
      chestLayer.curveStroke([[cx - 16, shY], [cx - 18, vh]], edgeTrim, 1);
      chestLayer.curveStroke([[cx + 16, shY], [cx + 18, vh]], edgeTrim, 1);
      if (spec.bodyStyle === 'tabard' || spec.bodyStyle === 'plate') {
        chestLayer.shadedPoly([[cx - 20, shY + 6], [cx + 20, shY + 6], [cx + 12, vh], [cx - 12, vh]], makeRamp(spec.chestTrim || '#cfa16b'), [0.6, -0.4], { celSteps: true });
        chestLayer.line(cx, shY + 10, cx, vh - 4, goldRamp[4], 1);
      }
    }

    // Crisp High-Popped Anime Collar & Lapels framing lower neck cleanly (Naofumi / Issei!)
    if (spec.bodyStyle !== 'apron' && spec.bodyStyle !== 'overalls') {
      const collarRamp = spec.cloakColor ? makeRamp(spec.cloakColor) : coatRamp;
      const edgeCol: RGB = spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard' ? goldRamp[4] : [236, 238, 245];
      chestLayer.shadedPoly([[cx - 15, shY + 2], [cx - 32, shY - 12], [cx - 38, shY + 16], [cx - 16, shY + 26]], collarRamp, [0.55, -0.45], { celSteps: true });
      chestLayer.shadedPoly([[cx + 15, shY + 2], [cx + 32, shY - 12], [cx + 38, shY + 16], [cx + 16, shY + 26]], collarRamp, [0.55, -0.45], { celSteps: true });
      chestLayer.curveStroke([[cx - 15, shY + 2], [cx - 32, shY - 12], [cx - 38, shY + 16]], edgeCol, 1);
      chestLayer.curveStroke([[cx + 15, shY + 2], [cx + 32, shY - 12], [cx + 38, shY + 16]], edgeCol, 1);
    }
  }

  if (arch.hasBandolier) {
    chestLayer.shadedPoly([[cx - 38, shY + 8], [cx - 24, shY + 2], [cx + 30, vh], [cx + 16, vh]], leatherRamp, [0.55, -0.45], { celSteps: true });
    if (params.occupation === 'doctor' || params.id === 'npc_vesper') {
      for (const [vx, vy, vc] of [[-15, shY + 36, '#59e89b'], [0, shY + 56, '#66c2ff'], [15, shY + 76, '#f5bc42']] as const) {
        chestLayer.shadedEllipsoid(cx + vx, vy, 4.5, 7.5, makeRamp(vc), { celCrisp: true });
        chestLayer.fillRect(cx + vx - 2, vy - 9, 4, 3, leatherRamp[3]);
      }
    }
  }

  // Intricate Chest Crest (Armor / Males only, never cluttering female bust pleats)
  if (!isFemale || spec.bodyStyle === 'plate') {
    const badgeX = isFemale ? cx + 24 : cx + 30;
    const badgeY = shY + 46;
    const bRamp = arch.badge === 'guild_crest' || arch.badge === 'sun_medallion' ? goldRamp : steelRamp;
    chestLayer.shadedEllipsoid(badgeX, badgeY, 6, 6, bRamp, { celCrisp: true });
    chestLayer.fillEllipse(badgeX, badgeY, 2.8, 2.8, bRamp[1]);
    chestLayer.fillEllipse(badgeX, badgeY, 1.4, 1.4, [238, 248, 255]);
  }

  // Sculpted Steel Pauldrons (Seiya / Valkyrie / Knights)
  if (spec.pauldrons || (isFemale && spec.bodyStyle === 'plate')) {
    const pRamp = makeRamp(spec.pauldrons?.main ?? '#8b96ab', [22, 24, 38], [244, 250, 255]);
    const prx = isFemale ? 17 : 21;
    const pry = isFemale ? 13 : 15;
    chestLayer.shadedEllipsoid(farShX + 2, shY + 12, prx, pry, pRamp, { celCrisp: true });
    chestLayer.shadedEllipsoid(nearShX - 2, shY + 12, prx, pry, pRamp, { celCrisp: true });
    chestLayer.curveStroke([[farShX - 10, shY + 8], [farShX + 2, shY], [farShX + 12, shY + 10]], pRamp[5], 1);
    chestLayer.curveStroke([[nearShX - 12, shY + 10], [nearShX - 2, shY], [nearShX + 10, shY + 8]], pRamp[5], 1);
  }
  if (arch.hasFurMantle && !isBareShoulderFemale) {
    chestLayer.shadedCapsule(cx - 38, shY + 4, cx + 38, shY + 4, 9, 9, makeRamp('#6e5544'), { celCrisp: true });
  }

  /* ---------- 3. HEAD LAYER: SHORT NECK, SHARP ANIME JAWLINE, EYES & MULTI-STRAND HAIR ---------- */
  headLayer.fillSmoothPoly(
    [
      [cx - neckW, neckTop - 4],
      [cx + neckW, neckTop - 4],
      [cx + neckW, shY - 3],
      [cx + neckW + 16, shY + 10],
      [cx - neckW - 16, shY + 10],
      [cx - neckW, shY - 3],
    ],
    skinRamp[3]
  );
  headLayer.fillSmoothPoly(
    [
      [cx - neckW, neckTop - 4],
      [cx + neckW, neckTop - 4],
      [cx + neckW, neckTop + 8],
      [cx - 2, neckTop + 14],
      [cx - neckW, neckTop + 8],
    ],
    skinRamp[2]
  );
  if (!isFemale) {
    headLayer.curveStroke([[cx - 6, neckTop + 10], [cx - 3, shY + 3]], skinRamp[1], 1);
    headLayer.curveStroke([[cx + 7, neckTop + 9], [cx + 4, shY + 3]], skinRamp[1], 1);
  }

  const isElf = race === 'elf';
  const isGoblin = race === 'goblin';
  const isOrc = race === 'orc';
  const isKobold = race === 'kobold';
  if (!isElf && !isGoblin && !isOrc && !isKobold) {
    headLayer.fillSmoothPoly([[cx + 33, headY - 3], [cx + 41, headY - 1], [cx + 39, headY + 14], [cx + 30, headY + 15]], skinRamp[2]);
    headLayer.curveStroke([[cx + 35, headY + 2], [cx + 37, headY + 8], [cx + 34, headY + 11]], skinRamp[1], 1);
    if (isFemale && race === 'ashborn') {
      headLayer.fillPoly([[cx + 37, headY + 13], [cx + 40, headY + 20], [cx + 37, headY + 27], [cx + 34, headY + 20]], steelRamp[5]);
    }
  }

  // Sharp Angular Male Jaw (Naofumi / Seiya) vs Soft Petite Anime Female Face (Rias / Ristarte)
  const jawW = isOrc || race === 'dwarf' ? 3 : isFemale ? -4 : 0;
  const chinY = isFemale ? headY + 41 : headY + 43;
  const facePoly: ReadonlyArray<readonly [number, number]> = [
    [cx - 36 - jawW, headY - 12],
    [cx - 33, headY - 43],
    [cx, headY - 49],
    [cx + 33, headY - 43],
    [cx + 37 + jawW, headY - 8],
    [cx + 32 + jawW, headY + (isFemale ? 17 : 15)],
    [cx + (isFemale ? 13 : 16), headY + (isFemale ? 33 : 31)],
    [cx - 2, chinY],
    [cx - (isFemale ? 17 : 20), headY + (isFemale ? 32 : 30)],
    [cx - 34 - jawW, headY + (isFemale ? 14 : 13)],
  ];
  headLayer.fillSmoothPoly(facePoly, race === 'slime' ? hexToRgb('#6fd6ff') : skinRamp[3]);
  headLayer.fillSmoothPoly(
    [
      [cx - 36 - jawW, headY - 12],
      [cx - 32, headY - 42],
      [cx - 20, headY - 45],
      [cx - 26, headY + 12],
      [cx - 17, headY + 32],
      [cx - 33 - jawW, headY + 14],
    ],
    race === 'slime' ? hexToRgb('#399ad4') : skinRamp[2]
  );

  // Subtle Anime Cheek Blush & Face Marks
  if ((isFemale || mood === 'shy' || mood === 'warm' || mood === 'flirty' || arch.voiceArchetype === 'shy_dreamer') && race !== 'skeleton') {
    const blAlpha = mood === 'shy' || mood === 'flirty' ? 125 : 70;
    headLayer.fillEllipse(cx - 20, headY + 13, 6.5, 2.8, [242, 112, 134], blAlpha);
    headLayer.fillEllipse(cx + 18, headY + 13, 7.5, 2.8, [242, 112, 134], blAlpha);
  }
  if (arch.faceMark === 'cheek_scar') {
    headLayer.line(cx + 16, headY + 9, cx + 28, headY + 22, [142, 62, 62], 1);
  } else if (arch.faceMark === 'brow_scar') {
    headLayer.line(cx + 13, headY - 21, cx + 19, headY - 7, [142, 62, 62], 1);
  } else if (arch.faceMark === 'soot_smudge') {
    headLayer.fillEllipse(cx + 19, headY + 16, 6, 3.2, [46, 34, 30], 95);
  } else if (arch.faceMark === 'flour_dust') {
    headLayer.fillEllipse(cx + 19, headY + 16, 6, 3.2, [252, 246, 236], 145);
  } else if (arch.faceMark === 'freckles') {
    for (const [fx, fy] of [[-22, 11], [-17, 14], [15, 12], [21, 13], [18, 17]] as const) {
      headLayer.setPx(cx + fx, headY + fy, [172, 102, 76]);
    }
  }
  if (race === 'ashborn') {
    headLayer.fillPoly([[cx - 2, headY - 32], [cx + 4, headY - 24], [cx - 2, headY - 16], [cx - 8, headY - 24]], [255, 132, 32]);
    headLayer.fillPoly([[cx - 2, headY - 29], [cx + 1.5, headY - 24], [cx - 2, headY - 19], [cx - 5.5, headY - 24]], [255, 242, 156]);
  } else if (arch.faceMark === 'rune_mark') {
    headLayer.curveStroke([[cx + 18, headY + 8], [cx + 24, headY + 14], [cx + 18, headY + 20]], [88, 224, 255], 1);
  }

  // SHARP PIERCING MALE EYES (Naofumi / Seiya) & EXPRESSIVE LASHED FEMALE ANIME EYES (Rias / Ristarte)
  const openRatio = Math.max(0.05, 1 - blinkAmount);
  const eyeY = headY + 1;
  const irisBase = isPatron ? hexToRgb('#ffc93b') : hexToRgb(spec.eye);
  const irisDeep = mixRgb(irisBase, [16, 10, 24], 0.68);
  const irisDark = mixRgb(irisBase, [24, 14, 34], 0.35);
  const irisHi = mixRgb(irisBase, [255, 252, 232], 0.66);
  const hasSlitPupil = isKobold || race === 'ashborn' || isGoblin;

  for (const [ex, ew, side] of [[cx - 19, isGoblin ? 11.2 : 9.4, -1], [cx + 16, isGoblin ? 11.8 : 10.4, 1]] as const) {
    const baseH =
      mood === 'awestruck' || mood === 'startled'
        ? 8.2
        : mood === 'wary'
          ? 5.0
          : isGoblin
            ? 7.2
            : isFemale
              ? 7.6
              : 5.5;
    const eh = Math.max(1, baseH * openRatio);
    const slant = isGoblin ? 3.2 : !isFemale ? 1.8 : isElf || race === 'ashborn' ? 1.3 : 0.7;
    const inY = eyeY + slant * 0.5;
    const outY = eyeY - slant;

    if (race === 'skeleton') {
      headLayer.fillSmoothPoly([[ex - ew, eyeY - 3], [ex, eyeY - 6], [ex + ew, eyeY - 3], [ex + ew * 0.75, eyeY + 7], [ex - ew * 0.75, eyeY + 7]], [20, 14, 26]);
      if (openRatio > 0.25) headLayer.fillEllipse(ex, eyeY, 3.2, 3.2, mood === 'angry' || mood === 'fierce' ? [255, 72, 56] : [115, 232, 255]);
    } else if (openRatio <= 0.25) {
      headLayer.curveStroke([[ex - ew, eyeY + 2], [ex, eyeY + 4], [ex + ew, eyeY + 2]], ink, 2);
    } else {
      const lx = side < 0 ? ex + ew : ex - ew;
      const rx = side < 0 ? ex - ew : ex + ew;
      const sclCol: RGB = isGoblin ? [255, 238, 152] : [248, 245, 239];
      const topSclCol: RGB = isGoblin ? [222, 184, 78] : [182, 180, 204];

      headLayer.fillSmoothPoly(
        [[lx, inY], [ex - side * ew * 0.4, eyeY - eh], [ex + side * ew * 0.45, eyeY - eh], [rx, outY], [ex + side * ew * 0.65, eyeY + eh * 0.85], [ex - side * ew * 0.65, eyeY + eh * 0.85]],
        sclCol
      );
      headLayer.fillPoly(
        [[lx, inY], [ex - side * ew * 0.4, eyeY - eh], [ex + side * ew * 0.45, eyeY - eh], [rx, outY], [ex + side * ew * 0.6, eyeY - eh * 0.18], [ex - side * ew * 0.6, eyeY - eh * 0.18]],
        topSclCol
      );

      const ix = ex + (side < 0 ? 1.0 : -0.8);
      const iy = eyeY + 0.4;
      const irx = Math.min(5.0, ew * 0.48);
      const iry = Math.min(6.2, eh * 0.9);
      headLayer.fillEllipse(ix, iy, irx, iry, irisDeep);
      headLayer.fillEllipse(ix, iy + 0.3, irx * 0.85, iry * 0.8, irisDark);
      headLayer.fillEllipse(ix, iy + 1.0, irx * 0.76, iry * 0.58, irisBase);
      headLayer.fillEllipse(ix, iy + iry * 0.46, irx * 0.6, iry * 0.25, irisHi);

      if (hasSlitPupil) {
        headLayer.fillRect(ix - 0.8, iy - iry * 0.62, 2.0, iry * 1.2, ink);
      } else {
        headLayer.fillEllipse(ix, iy - 0.3, irx * 0.4, iry * 0.42, ink);
      }

      headLayer.fillEllipse(ix - irx * 0.42, iy - iry * 0.42, 1.8, 2.1, [255, 255, 255]);
      headLayer.fillEllipse(ix + irx * 0.42, iy + iry * 0.42, 1.0, 1.0, [255, 255, 255]);

      headLayer.fillBezierRibbon(
        [[lx, inY - 0.3], [ex - side * ew * 0.2, eyeY - eh - 0.5], [ex + side * ew * 0.5, eyeY - eh - 0.2], [rx + side * (isFemale ? 4.5 : 2), outY - 0.7]],
        [1.0, 2.0, 1.7, 0.7],
        ink
      );
      if (isFemale && side > 0) {
        headLayer.line(rx + 1, outY - 0.7, rx + 5, outY - 3.5, ink, 1);
        headLayer.line(rx + 2, outY + 1.2, rx + 5.5, outY - 0.8, ink, 1);
      }
      headLayer.curveStroke([[ex - ew * 0.42, eyeY + eh * 0.88], [ex + ew * 0.42, eyeY + eh * 0.88]], [72, 52, 68], 1);
      headLayer.curveStroke([[ex - ew * 0.5, eyeY - eh - 2.8], [ex + ew * 0.45, eyeY - eh - 3.2]], skinRamp[1], 1);
    }

    const browCol = hairRamp[1];
    if (mood === 'angry' || mood === 'fierce' || isGoblin || !isFemale) {
      const drop = mood === 'angry' || mood === 'fierce' || isGoblin ? 5.5 : 2.5;
      headLayer.line(ex - side * (ew + 1), eyeY - eh - 6 + drop * 0.3, ex + side * (ew - 1), eyeY - eh - 3.5 - drop * 0.3, browCol, 1.7);
    } else if (mood === 'wary') {
      headLayer.line(ex - ew, eyeY - (side > 0 ? 10 : 12), ex + ew, eyeY - (side > 0 ? 13 : 9), browCol, 1.5);
    } else if (mood === 'sad' || mood === 'shy') {
      headLayer.curveStroke([[ex - side * ew, eyeY - 9], [ex, eyeY - 12], [ex + side * ew, eyeY - 14]], browCol, 1.4);
    } else {
      headLayer.curveStroke([[ex - ew - 1, eyeY - 11], [ex + (side < 0 ? 1 : -1), eyeY - 14.2], [ex + ew + 1, eyeY - 11]], browCol, 1.4);
    }
  }

  // Eyewear
  if (arch.eyewear === 'brass_spectacles') {
    for (const [ex, ew] of [[cx - 19, 11.5], [cx + 16, 12]] as const) {
      headLayer.line(ex - ew, eyeY - 8, ex + ew, eyeY - 8, goldRamp[4], 1);
      headLayer.line(ex - ew, eyeY + 8, ex + ew, eyeY + 8, goldRamp[4], 1);
      headLayer.line(ex - ew, eyeY - 8, ex - ew, eyeY + 8, goldRamp[4], 1);
      headLayer.line(ex + ew, eyeY - 8, ex + ew, eyeY + 8, goldRamp[4], 1);
    }
    headLayer.line(cx - 7.5, eyeY - 1, cx + 4, eyeY - 1, goldRamp[4], 1);
  } else if (arch.eyewear === 'monocle') {
    headLayer.line(cx + 3.5, eyeY - 8, cx + 28.5, eyeY - 8, goldRamp[4], 1);
    headLayer.line(cx + 3.5, eyeY + 8, cx + 28.5, eyeY + 8, goldRamp[4], 1);
    headLayer.line(cx + 3.5, eyeY - 8, cx + 3.5, eyeY + 8, goldRamp[4], 1);
    headLayer.line(cx + 28.5, eyeY - 8, cx + 28.5, eyeY + 8, goldRamp[4], 1);
  } else if (arch.eyewear === 'eyepatch') {
    headLayer.line(cx - 30, headY - 21, cx + 36, headY + 5, [24, 18, 28], 2);
    headLayer.fillSmoothPoly([[cx + 3.5, eyeY - 8], [cx + 26.5, eyeY - 8], [cx + 24.5, eyeY + 8], [cx + 5.5, eyeY + 8]], [30, 22, 34]);
  }

  // Delicate Anime Nose Tick (1-2px shadow accent at tip, just like DxD / Cautious Hero!)
  if (race !== 'skeleton') {
    if (isGoblin) {
      headLayer.curveStroke([[cx - 6, headY + 15], [cx - 2, headY + 12], [cx + 3, headY + 15]], skinRamp[1], 1);
      headLayer.setPx(cx - 4, headY + 16, skinRamp[0]);
      headLayer.setPx(cx + 1, headY + 16, skinRamp[0]);
    } else {
      headLayer.line(cx - 2, headY + 13, cx - 3.5, headY + 18, skinRamp[1], 1);
      headLayer.setPx(cx - 2.5, headY + 19, skinRamp[2]);
    }
  }

  // Goblin Bandit Nose/Cheek Cloth Scarf (104456544)
  if (isGoblin && (hg === 'ranger_hood' || hg === 'traveler_hood' || hg === 'acolyte_hood' || idHash % 2 === 0)) {
    const scarfRamp = makeRamp('#dbd3c5', [48, 42, 46]);
    headLayer.fillSmoothPoly(
      [[cx - 32, headY + 14], [cx - 12, headY + 10], [cx - 1, headY + 7], [cx + 14, headY + 11], [cx + 30, headY + 15], [cx + 29, headY + 20], [cx + 12, headY + 16], [cx - 1, headY + 12], [cx - 14, headY + 16], [cx - 31, headY + 20]],
      scarfRamp[3]
    );
    headLayer.curveStroke([[cx - 31, headY + 20], [cx - 1, headY + 12], [cx + 29, headY + 20]], scarfRamp[2], 1);
  }

  if (spec.beard) {
    headLayer.fillBezierRibbon([[cx - 2, headY + 23], [cx - 10, headY + 25], [cx - 17, headY + 31]], [2.0, 2.8, 0.9], hairRamp[3], hairRamp[1]);
    headLayer.fillBezierRibbon([[cx - 2, headY + 23], [cx + 7, headY + 25], [cx + 15, headY + 31]], [2.0, 2.8, 0.9], hairRamp[3], hairRamp[1]);
    const chinLocks: Array<readonly [number, number]> = [
      [cx - 21, headY + 31],
      [cx - 10, headY + 41],
      [cx - 2, headY + (race === 'dwarf' ? 50 : 44)],
      [cx + 9, headY + 40],
      [cx + 20, headY + 31],
    ];
    for (const [lx, ly] of chinLocks) {
      headLayer.fillBezierRibbon([[lx * 0.99, headY + 29], [lx, ly], [lx - 1, ly + (race === 'dwarf' ? 11 : 6)]], [5.2, 4.2, 1.1], hairRamp[2], hairRamp[1]);
    }
    headLayer.fillBezierRibbon([[cx - 3, headY + 34], [cx - 3, headY + (race === 'dwarf' ? 53 : 44)]], [6.0, 1.5], hairRamp[3], hairRamp[1]);
    if (race === 'dwarf') headLayer.fillRect(cx - 7, headY + 45, 8, 5, goldRamp[4]);
  }

  // Crisp Anime Mouth, Lip-Sync, Goblin Grin & Orc Tusks
  const talkPhase = speaking ? Math.floor(timeSec * 10) % 3 : 0;
  const mouthY = headY + 27;
  const lipInk: RGB = isFemale ? [136, 48, 62] : [96, 38, 46];
  if (race === 'skeleton') {
    headLayer.line(cx - 11, mouthY, cx + 9, mouthY + talkPhase, ink, 1);
  } else if (isGoblin) {
    headLayer.fillSmoothPoly([[cx - 14, mouthY - 2], [cx + 12, mouthY - 2], [cx + 9, mouthY + 4 + talkPhase], [cx - 11, mouthY + 4 + talkPhase]], [244, 236, 224]);
    headLayer.curveStroke([[cx - 14, mouthY - 2], [cx - 1, mouthY + 1], [cx + 12, mouthY - 2]], ink, 1);
    headLayer.curveStroke([[cx - 11, mouthY + 4 + talkPhase], [cx - 1, mouthY + 6 + talkPhase], [cx + 9, mouthY + 4 + talkPhase]], ink, 1);
    headLayer.fillPoly([[cx - 11, mouthY - 2], [cx - 7, mouthY + 3], [cx - 9, mouthY - 2]], [255, 252, 245]);
    headLayer.fillPoly([[cx + 9, mouthY - 2], [cx + 5, mouthY + 3], [cx + 7, mouthY - 2]], [255, 252, 245]);
  } else if (mood === 'angry' || mood === 'fierce') {
    headLayer.fillPoly([[cx - 8, mouthY + 1], [cx + 6, mouthY + 1], [cx + 3.5, mouthY + 4 + talkPhase], [cx - 5.5, mouthY + 4 + talkPhase]], [238, 230, 218]);
  } else if (talkPhase > 0) {
    headLayer.fillPoly([[cx - 7, mouthY - 1], [cx + 5, mouthY - 1], [cx + 3.5, mouthY + 3.2 + talkPhase * 1.2], [cx - 4.5, mouthY + 3.2 + talkPhase * 1.2]], [118, 32, 42]);
    headLayer.fillRect(cx - 4.5, mouthY - 1, 8, 2, [248, 243, 235]);
  } else if (mood === 'happy' || mood === 'warm' || mood === 'flirty' || mood === 'awestruck') {
    headLayer.curveStroke([[cx - 7, mouthY], [cx - 1, mouthY + 2.2], [cx + 6, mouthY - 1.5]], lipInk, 1.3);
  } else if (mood === 'sad' || mood === 'wary') {
    headLayer.curveStroke([[cx - 6, mouthY + 1.8], [cx - 1, mouthY - 0.5], [cx + 5, mouthY + 1.8]], lipInk, 1.3);
  } else {
    headLayer.curveStroke([[cx - 5.5, mouthY], [cx - 1, mouthY + 1.2], [cx + 4.5, mouthY]], lipInk, 1.3);
  }
  if (race !== 'skeleton' && !isGoblin) {
    headLayer.line(cx - 3, mouthY + 3, cx + 0.5, mouthY + 3, isFemale ? [232, 132, 138] : skinRamp[2], 1);
  }
  if (isOrc) {
    for (const side of [-1, 1] as const) {
      headLayer.fillPoly([[cx + side * 7, mouthY + 2], [cx + side * 11, mouthY - 6], [cx + side * 13, mouthY + 2]], [248, 244, 228]);
    }
  }

  /* ---------- LUSH MULTI-STRAND ANIME HAIR CROWN, SIDE WINGS, SHINE CRESCENT & BANGS ---------- */
  if (isPatron) {
    const fl = Math.round(Math.sin(timeSec * 6) * 4);
    for (const [bx, ty, tx] of [[-28, -56, -42], [-14, -66, -18], [2, -70, 2], [17, -64, 20], [32, -52, 38]] as const) {
      headLayer.fillSmoothPoly([[cx + bx - 10, headY - 22], [cx + tx + fl, headY + ty], [cx + bx + 10, headY - 22]], tx % 2 === 0 ? [255, 212, 82] : [255, 118, 34]);
    }
  } else if (race !== 'slime') {
    if (!coveredCrown) {
      const crownPts: ReadonlyArray<readonly [number, number]> = !isFemale || arch.hairStyle === 'spiky_duelist' || arch.hairStyle === 'tousled_curl'
        ? [[cx - 38, headY - 6], [cx - 54, headY - 30], [cx - 37, headY - 29], [cx - 46, headY - 48], [cx - 26, headY - 45], [cx - 18, headY - 64], [cx - 2, headY - 52], [cx + 12, headY - 66], [cx + 28, headY - 52], [cx + 48, headY - 54], [cx + 39, headY - 34], [cx + 55, headY - 26], [cx + 38, headY - 8], [cx + 20, headY - 26], [cx, headY - 32], [cx - 20, headY - 26]]
        : [[cx - 38, headY - 6], [cx - 43, headY - 40], [cx - 20, headY - 56], [cx + 2, headY - 58], [cx + 24, headY - 53], [cx + 42, headY - 35], [cx + 38, headY - 6], [cx + 20, headY - 26], [cx, headY - 32], [cx - 20, headY - 26]];
      headLayer.shadedPoly(crownPts, hairRamp, [0.55, -0.45], { celSteps: true });

      // Crisp curved anime highlight ribbon across hair crown (DxD / Shield Hero / Cautious Hero!)
      headLayer.curveStroke([[cx - 28, headY - 36], [cx - 12, headY - 43], [cx + 4, headY - 44], [cx + 22, headY - 38]], hairRamp[4], 2);
      headLayer.curveStroke([[cx - 20, headY - 39], [cx - 4, headY - 44], [cx + 12, headY - 41]], hairRamp[5], 1.5);
      // Signature anime top ahoge hair loop (Rias / Asia / Issei!)
      if (isFemale || arch.hairStyle === 'tousled_curl' || arch.hairStyle === 'spiky_duelist') {
        headLayer.fillBezierRibbon([[cx - 1, headY - 55], [cx - 16, headY - 72], [cx - 30, headY - 60], [cx - 20, headY - 49]], [2.5, 2.0, 1.4, 0.5], hairRamp[3], hairRamp[1]);
      }
    }

    // Cheek-framing locks + outward jaw wing flares (Rias / Issei signature!)
    headLayer.fillBezierRibbon([[cx - 32, headY - 26], [cx - 43, headY + 4], [cx - 35, headY + 32]], [6.0, 5.5, 0.8], hairRamp[2], hairRamp[1]);
    headLayer.fillBezierRibbon([[cx + 31, headY - 26], [cx + 43, headY + 6], [cx + 34, headY + 34]], [6.8, 6.2, 0.8], hairRamp[3], hairRamp[1]);
    // Outward-sweeping wing tufts beside lower cheeks
    headLayer.fillBezierRibbon([[cx - 37, headY + 4], [cx - 50, headY + 12], [cx - 56, headY + 4]], [4.5, 2.8, 0.5], hairRamp[2], hairRamp[1]);
    headLayer.fillBezierRibbon([[cx + 36, headY + 4], [cx + 50, headY + 12], [cx + 56, headY + 4]], [4.8, 3.0, 0.5], hairRamp[3], hairRamp[1]);

    // 7 Overlapping Razor-Tipped Anime Front Bangs + Long Nose-Bridge Center Strands (Seiya / Naofumi / Rias!)
    if (arch.hairStyle === 'parted_curtain' || isElf) {
      headLayer.fillBezierRibbon([[cx - 2, headY - 45], [cx - 19, headY - 22], [cx - 29, headY + 10]], [7.5, 5, 0.8], hairRamp[2], hairRamp[1]);
      headLayer.fillBezierRibbon([[cx, headY - 45], [cx + 18, headY - 20], [cx + 28, headY + 12]], [7.5, 5, 0.8], hairRamp[3], hairRamp[1]);
      headLayer.fillBezierRibbon([[cx - 1, headY - 42], [cx - 5, headY - 14], [cx - 2, headY + 4]], [3.2, 2.0, 0.5], hairRamp[3], hairRamp[1]);
      headLayer.fillBezierRibbon([[cx + 2, headY - 40], [cx + 9, headY - 18], [cx + 12, headY - 4]], [3.0, 1.8, 0.5], hairRamp[3], hairRamp[1]);
    } else if (arch.hairStyle === 'swept_noble') {
      headLayer.fillBezierRibbon([[cx - 14, headY - 44], [cx + 12, headY - 22], [cx + 27, headY + 10]], [8, 5.5, 0.8], hairRamp[3], hairRamp[1]);
      headLayer.fillBezierRibbon([[cx - 22, headY - 40], [cx - 7, headY - 18], [cx + 8, headY - 2]], [5.5, 3.5, 0.6], hairRamp[3], hairRamp[1]);
      headLayer.fillBezierRibbon([[cx - 26, headY - 34], [cx - 28, headY - 12], [cx - 22, headY + 6]], [4.2, 2.5, 0.5], hairRamp[2], hairRamp[1]);
    } else {
      const bangCurves: Array<readonly [number, number, number, number]> = [
        [cx - 28, cx - 32, headY - 4, 4.2],
        [cx - 19, cx - 22, headY - 3, 4.5],
        [cx - 10, cx - 12, headY - 6, 4.2],
        [cx - 1, cx - 2, headY + 5, 4.0], // signature central nose-bridge lock!
        [cx + 8, cx + 6, headY - 5, 4.4],
        [cx + 17, cx + 15, headY - 3, 4.5],
        [cx + 26, cx + 25, headY - 6, 4.0],
      ];
      for (const [bx, tx, tipY, bw] of bangCurves) {
        headLayer.fillBezierRibbon([[bx, headY - 39], [(bx + tx) * 0.5, headY - 18], [tx, tipY]], [bw, bw * 0.62, 0.55], hairRamp[3], hairRamp[1]);
      }
    }

    // Lush front flowing hair tendrils curving cleanly around bust/shoulders for long-haired heroines!
    if (isFemale && (arch.hairStyle === 'long_flowing' || arch.hairStyle === 'twin_braids' || arch.hairStyle === 'high_ponytail' || arch.hairStyle === 'parted_curtain')) {
      frontLayer.fillBezierRibbon(
        [[cx - 33, headY + 12], [cx - 42, shY + 4], [cx - 38 - hairSway * 0.3, shY + 42], [cx - 26 - hairSway * 0.4, shY + 86]],
        [6.0, 7.2, 5.2, 0.9],
        hairRamp[2],
        hairRamp[1]
      );
      frontLayer.fillBezierRibbon(
        [[cx + 32, headY + 12], [cx + 42, shY + 4], [cx + 37 + hairSway * 0.3, shY + 44], [cx + 24 + hairSway * 0.4, shY + 92]],
        [6.5, 7.8, 5.8, 0.9],
        hairRamp[3],
        hairRamp[1]
      );
      frontLayer.curveStroke([[cx + 36, shY + 10], [cx + 30 + hairSway * 0.35, shY + 64]], hairRamp[4], 1);
    }
  }

  // Ultra-long Horizontal Elf Ears / Long Goblin Ears / Pointed Orc & Kobold Ears
  if (isElf || isGoblin || isOrc || isKobold) {
    const earLen = isElf ? 44 : isGoblin ? 34 : 18;
    const tipDrop = isElf ? -11 : isGoblin ? -4 : -8;
    for (const side of [-1, 1] as const) {
      const rootX = cx + side * 33;
      const tipX = rootX + side * earLen;
      const tipY = headY + tipDrop;
      headLayer.fillSmoothPoly(
        [[rootX, headY - 3], [tipX, tipY], [rootX + side * earLen * 0.65, headY + 7], [rootX - side * 2, headY + 11]],
        side < 0 ? skinRamp[2] : skinRamp[3]
      );
      headLayer.line(rootX + side * 4, headY + 2, rootX + side * (earLen * 0.72), tipY + 3, skinRamp[1], 1);
    }
  }

  // Elf Rose & Leaf Garland Wreath / Valkyrie Winged Warrior Ear-Crests
  if (isElf && isFemale && !coveredCrown) {
    const leafCol: RGB = [42, 118, 56];
    const leafHi: RGB = [78, 168, 86];
    const roseCol: RGB = [176, 116, 198];
    const roseHi: RGB = [232, 186, 246];
    for (const [lx, ly] of [[-39, -23], [-33, -37], [-21, -49], [21, -49], [33, -37], [39, -23]] as const) {
      headLayer.fillEllipse(cx + lx, headY + ly, 6.5, 4.2, leafCol);
      headLayer.fillEllipse(cx + lx + 1, headY + ly - 1, 3.8, 2.2, leafHi);
    }
    for (const [rx, ry] of [[-31, -43], [23, -47], [34, -33]] as const) {
      headLayer.fillEllipse(cx + rx, headY + ry, 6.0, 5.5, roseCol);
      headLayer.fillEllipse(cx + rx - 1, headY + ry - 1, 3.0, 2.5, roseHi);
    }
  } else if (isFemale && (spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard') && !coveredCrown) {
    for (const side of [-1, 1] as const) {
      headLayer.fillPoly([[cx + side * 33, headY - 12], [cx + side * 47, headY - 43], [cx + side * 40, headY - 18], [cx + side * 31, headY - 4]], goldRamp[4]);
      headLayer.line(cx + side * 34, headY - 12, cx + side * 45, headY - 39, goldRamp[5], 1);
    }
  }

  // Ashborn Horn Roots Anchored cleanly into Temple Hairline
  if ((spec.horns || race === 'ashborn') && !coveredCrown) {
    const hornRamp = makeRamp('#241c29', [10, 6, 14], [255, 162, 118]);
    for (const side of [-1, 1] as const) {
      headLayer.fillSmoothPoly([[cx + side * 22, headY - 37], [cx + side * 37, headY - 44], [cx + side * 33, headY - 26], [cx + side * 20, headY - 26]], hornRamp[2]);
    }
  }

  // Tailored Medieval Headgear
  if (hg === 'merchant_beret') {
    const beretRamp = makeRamp(spec.headgearMain || '#7a252d', [18, 10, 18], [255, 198, 188]);
    headLayer.shadedPoly([[cx - 41, headY - 29], [cx - 37, headY - 56], [cx + 6, headY - 62], [cx + 45, headY - 50], [cx + 39, headY - 29]], beretRamp, [0.6, -0.5], { celSteps: true });
    headLayer.curveStroke([[cx - 21, headY - 47], [cx - 6, headY - 37]], beretRamp[1], 1);
    headLayer.curveStroke([[cx + 8, headY - 50], [cx + 23, headY - 39]], beretRamp[1], 1);
    headLayer.fillRect(cx - 40, headY - 31, 80, 5, beretRamp[1]);
    headLayer.fillBezierRibbon([[cx + 20, headY - 39], [cx + 42 + hairSway * 0.35, headY - 62], [cx + 56 + hairSway * 0.45, headY - 68]], [2, 5.2, 1], goldRamp[4], goldRamp[2]);
    headLayer.line(cx + 18, headY - 38, cx + 52 + hairSway * 0.4, headY - 65, goldRamp[5], 1);
  } else if (hg === 'straw_hat') {
    const strawRamp = makeRamp(spec.headgearMain || '#cfa44c');
    headLayer.shadedPoly([[cx - 70, headY - 27], [cx, headY - 43], [cx + 70, headY - 27], [cx + 35, headY - 18], [cx - 35, headY - 18]], strawRamp, [0.6, -0.5], { celSteps: true });
    headLayer.shadedPoly([[cx - 31, headY - 31], [cx - 25, headY - 58], [cx + 25, headY - 58], [cx + 31, headY - 31]], strawRamp, [0.6, -0.5], { celSteps: true });
    headLayer.fillRect(cx - 29, headY - 40, 58, 6, [146, 40, 36]);
  } else if (hg === 'ranger_hood' || hg === 'traveler_hood' || hg === 'acolyte_hood') {
    const hoodRamp = makeRamp(spec.headgearMain || '#2d4a34');
    headLayer.shadedPoly([[cx - 46, headY + 28], [cx - 48, headY - 44], [cx, headY - 66], [cx + 48, headY - 44], [cx + 46, headY + 28], [cx + 33, headY + 11], [cx + 32, headY - 32], [cx, headY - 44], [cx - 32, headY - 32], [cx - 33, headY + 11]], hoodRamp, [0.6, -0.5], { celSteps: true });
    headLayer.curveStroke([[cx - 40, headY - 35], [cx, headY - 52], [cx + 40, headY - 35]], hoodRamp[4], 1);
  } else if (hg === 'steel_helm' || hg === 'barbute_helm' || hg === 'dwarf_helm' || hg === 'miner_helm') {
    headLayer.shadedPoly(
      [[cx - 40, headY + 8], [cx - 41, headY - 43], [cx, headY - 62], [cx + 41, headY - 43], [cx + 40, headY + 8], [cx + 32, headY - 15], [cx + 17, headY - 31], [cx, headY - 33], [cx - 17, headY - 31], [cx - 32, headY - 15]],
      steelRamp,
      [0.65, -0.45],
      { celSteps: true }
    );
    headLayer.curveStroke([[cx - 25, headY - 40], [cx, headY - 53], [cx + 25, headY - 40]], steelRamp[5], 1);
    if (hg === 'miner_helm') headLayer.shadedEllipsoid(cx, headY - 46, 7, 7, goldRamp, { celCrisp: true });
    else if (spec.headgearTrim) headLayer.fillRect(cx - 4, headY - 60, 8, 25, hexToRgb(spec.headgearTrim));
  } else if (hg === 'elder_crown' || hg === 'ember_crown' || (hg === 'elf_circlet' && !isFemale)) {
    headLayer.fillPoly([[cx - 32, headY - 29], [cx - 25, headY - 48], [cx - 10, headY - 37], [cx, headY - 56], [cx + 10, headY - 37], [cx + 25, headY - 48], [cx + 32, headY - 29]], goldRamp[4]);
    headLayer.fillEllipse(cx, headY - 41, 3.8, 3.8, hexToRgb(spec.headgearTrim ?? '#6ad1ff'));
  }

  /* ---------- 4. FOREGROUND ARTICULATED HANDS & BALANCED CHEST PROPS ---------- */
  if (arch.poseKind === 'hammer_shoulder') {
    const shaftRamp = makeRamp('#734625');
    frontLayer.shadedCapsule(nearShX - 8, vh - 8, nearShX + 18, shY - 40, 4, 4, shaftRamp, { celCrisp: true });
    if (arch.propKind === 'pickaxe') {
      frontLayer.shadedPoly([[nearShX - 10, shY - 30], [nearShX + 18, shY - 48], [nearShX + 46, shY - 24], [nearShX + 18, shY - 36]], steelRamp, [0.6, -0.4], { celSteps: true });
    } else if (arch.propKind === 'axe') {
      frontLayer.shadedPoly([[nearShX + 16, shY - 44], [nearShX + 44, shY - 52], [nearShX + 38, shY - 16], [nearShX + 14, shY - 24]], steelRamp, [0.6, -0.4], { celSteps: true });
    } else {
      frontLayer.shadedPoly([[nearShX - 2, shY - 48], [nearShX + 36, shY - 48], [nearShX + 36, shY - 25], [nearShX - 2, shY - 25]], arch.propKind === 'mallet' ? shaftRamp : steelRamp, [0.6, -0.4], { celSteps: true });
    }
    frontLayer.shadedCapsule(nearShX + 10, shY + 54, nearShX + 2, shY + 18, 10, 8.5, coatRamp, { celCrisp: true });
    frontLayer.drawArticulatedHand(nearShX + 2, shY + 14, 0.95, skinRamp, -1);
  } else if (arch.poseKind === 'tankard_hearth') {
    const liftY = shY + 34;
    if (arch.propKind === 'hearth_loaf') {
      frontLayer.shadedEllipsoid(cx + 42, liftY, 19, 13, makeRamp('#c9833a'), { celCrisp: true });
    } else {
      frontLayer.shadedCapsule(cx + 42, liftY - 11, cx + 42, liftY + 30, 15, 16, leatherRamp, { celCrisp: true });
      frontLayer.fillRect(cx + 26, liftY - 2, 32, 4, goldRamp[4]);
      frontLayer.fillRect(cx + 26, liftY + 17, 32, 4, goldRamp[4]);
      frontLayer.shadedEllipsoid(cx + 42, liftY - 15, 16, 6.5, makeRamp('#faf2e3'), { celCrisp: true });
      const st = Math.round((timeSec * 10) % 18);
      frontLayer.line(cx + 37, liftY - 24 - st, cx + 41, liftY - 34 - st, [242, 246, 255], 1);
    }
    frontLayer.drawArticulatedHand(cx + 55, liftY + 12, 0.9, skinRamp, -1);
  } else if (arch.poseKind === 'warden_arms') {
    const sx = nearShX + 12;
    frontLayer.shadedCapsule(sx - 5, vh - 4, sx + 9, 72, 3.8, 3.8, leatherRamp, { celCrisp: true });
    if (arch.propKind === 'guild_staff') {
      frontLayer.shadedPoly([[sx - 2, 80], [sx + 10, 54], [sx + 21, 80]], goldRamp, [0.6, -0.4], { celSteps: true });
      frontLayer.shadedEllipsoid(sx + 9, 70, 6, 6, makeRamp('#6ee2ff'), { celCrisp: true });
    } else {
      frontLayer.shadedPoly([[sx + 2, 90], [sx + 10, 58], [sx + 18, 90]], steelRamp, [0.6, -0.4], { celSteps: true });
      frontLayer.shadedPoly([[sx - 9, 76], [sx + 7, 72], [sx + 5, 97], [sx - 7, 99]], steelRamp, [0.6, -0.4], { celSteps: true });
    }
    frontLayer.drawArticulatedHand(sx + 2, shY + 46, 0.95, skinRamp, -1);
  } else if (arch.poseKind === 'scholar_tome') {
    if (arch.propKind === 'potion_flask') {
      const fx = cx + 42;
      const fy = shY + 38;
      const liq = params.id === 'npc_vesper' ? '#6be8ff' : '#58f09c';
      frontLayer.shadedEllipsoid(fx, fy, 13, 15, makeRamp(liq), { celCrisp: true });
      frontLayer.fillRect(fx - 4, fy - 18, 8, 6.5, leatherRamp[3]);
      frontLayer.fillRect(fx - 5, fy - 7, 3.5, 3.5, [255, 255, 255]);
    } else {
      frontLayer.shadedPoly([[cx + 20, shY + 32], [cx + 60, shY + 24], [cx + 63, shY + 66], [cx + 22, shY + 74]], makeRamp('#6e2b24'), [0.6, -0.4], { celSteps: true });
      frontLayer.fillPoly([[cx + 25, shY + 36], [cx + 55, shY + 30], [cx + 57, shY + 61], [cx + 27, shY + 67]], [244, 236, 218]);
    }
    frontLayer.drawArticulatedHand(cx + 40, shY + 60, 0.9, skinRamp, -1);
  } else if (arch.poseKind === 'artisan_craft') {
    if (arch.propKind === 'cleaver') {
      frontLayer.shadedPoly([[cx + 32, shY + 22], [cx + 66, shY + 16], [cx + 68, shY + 60], [cx + 34, shY + 64]], steelRamp, [0.6, -0.4], { celSteps: true });
    } else if (arch.propKind === 'fishing_rod') {
      frontLayer.line(cx + 38, vh - 10, cx + 74, 56, [132, 86, 46], 2);
      frontLayer.line(cx + 74, 56, cx + 78, 128, [224, 234, 248], 1);
    } else if (arch.propKind === 'honeycomb') {
      frontLayer.shadedPoly([[cx + 28, shY + 34], [cx + 62, shY + 28], [cx + 66, shY + 64], [cx + 32, shY + 70]], goldRamp, [0.6, -0.4], { celSteps: true });
    }
    frontLayer.drawArticulatedHand(cx + 42, shY + 64, 0.9, skinRamp, -1);
  } else if (arch.propKind === 'coin_ledger') {
    frontLayer.shadedPoly([[cx - 62, shY + 36], [cx - 26, shY + 30], [cx - 23, shY + 76], [cx - 59, shY + 82]], makeRamp('#7a3b20'), [0.6, -0.4], { celSteps: true });
    frontLayer.fillRect(cx - 50, shY + 46, 18, 4, goldRamp[4]);
    frontLayer.drawArticulatedHand(cx - 35, shY + 60, 0.9, skinRamp, 1);
  }

  /* ---------- 5. LAYER COMPOSITING WITH CRISP 1PX ANIME PIXEL OUTLINES ---------- */
  spr.compositeOutlined(backLayer, 0, 0, ink);
  spr.compositeOutlined(chestLayer, 0, 0, ink);
  spr.compositeOutlined(headLayer, 0, 0, ink);
  spr.compositeOutlined(frontLayer, 0, 0, ink);

  // Clean blit/resample to target canvas (288x270 -> 1:1 exact pixel match!)
  const out = w === vw && h === vh ? spr : new PixelBuffer(w, h);
  if (out !== spr) {
    const scX = w / vw;
    const scY = h / vh;
    for (let py = 0; py < h; py++) {
      const sy = Math.min(vh - 1, Math.floor(py / scY));
      for (let px = 0; px < w; px++) {
        const sx = Math.min(vw - 1, Math.floor(px / scX));
        const sp = (sy * vw + sx) * 4;
        const a = spr.data[sp + 3];
        if (a > 0) out.setPx(px, py, [spr.data[sp], spr.data[sp + 1], spr.data[sp + 2]], a);
      }
    }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  out.flushToCanvas(ctx);
  ctx.restore();
}

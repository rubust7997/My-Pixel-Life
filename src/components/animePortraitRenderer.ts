import type { AnimePortraitVariantSpec } from '../engine/animePortraitSpecs';
import type { PortraitMood, SceneBackdropKind } from '../engine/hdPortraits';
import type { ArmorClassTier, ArmorDef, ShieldDef, WeaponDef, WeaponMaterial } from '../types/game';

export interface CachedAnimeCutout {
  canvas: HTMLCanvasElement;
  sampledLidRgb: readonly [number, number, number];
  sampledChinRgb: readonly [number, number, number];
  mouthPatchCanvas: HTMLCanvasElement | null;
  mouthPatchNormW: number;
  mouthPatchNormH: number;
  mouthPatchAnchorY: number;
}

export type PortraitPoseHint =
  | 'idle'
  | 'flirty'
  | 'romantic'
  | 'intimate'
  | 'shy'
  | 'duel'
  | 'greeting'
  | 'proud'
  | 'wares'
  | 'wary';

const cutoutVariantCache = new Map<string, CachedAnimeCutout>();
const MAX_CACHED_VARIANTS = 96;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hueDistanceToRange(h: number, range: readonly [number, number]): number {
  const hn = ((h % 360) + 360) % 360;
  const [minD, maxD] = range;
  const inRange = minD <= maxD ? hn >= minD && hn <= maxD : hn >= minD || hn <= maxD;
  if (inRange) return 0;
  const dMin = Math.min(Math.abs(hn - minD), 360 - Math.abs(hn - minD));
  const dMax = Math.min(Math.abs(hn - maxD), 360 - Math.abs(hn - maxD));
  return Math.min(dMin, dMax);
}

function colorDistSq(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr + dg * dg + db * db;
}

/**
 * Samples true local skin pixels across safe cheek/forehead anchor points,
 * filtering out dark hair bangs, ink outlines, collars, and bright sclera/highlights
 * by staying within Euclidean color distance of the calibrated base skinRgb.
 */
function sampleSkinTone(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  points: ReadonlyArray<{ x: number; y: number }>,
  targetSkinRgb: readonly [number, number, number],
  maxDist = 72
): readonly [number, number, number] {
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const maxDistSq = maxDist * maxDist;
  const targetIsWarm = targetSkinRgb[0] - targetSkinRgb[2] >= 18;

  for (const pt of points) {
    const cx = Math.round(pt.x * w);
    const cy = Math.round(pt.y * h);
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const p = (py * w + px) * 4;
        if (data[p + 3] < 200) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const luma = (r + g + b) / 3;
        if (luma < 65 || luma > 246) continue;
        if (targetIsWarm && r - b < 10) continue;
        const dr = r - targetSkinRgb[0];
        const dg = g - targetSkinRgb[1];
        const db = b - targetSkinRgb[2];
        if (dr * dr + dg * dg + db * db > maxDistSq) continue;
        rSum += r;
        gSum += g;
        bSum += b;
        count++;
      }
    }
  }

  if (count === 0) return targetSkinRgb;
  return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
}

/**
 * Flood-fills perimeter studio #FFFFFF AND exact calibrated enclosed background pockets
 * (e.g. hair/horn gaps listed in `spec.landmarks.enclosedBgSeeds`) while never eating
 * interior white blouses, puffed sleeves, plate speculars, or open-mouth smiles.
 */
export function buildCutoutCanvas(
  img: HTMLImageElement,
  spec: AnimePortraitVariantSpec
): CachedAnimeCutout {
  const cached = cutoutVariantCache.get(spec.variantKey);
  if (cached) return cached;

  const targetW = Math.min(600, img.naturalWidth || 600);
  const targetH = Math.round((targetW * (img.naturalHeight || 800)) / (img.naturalWidth || 600));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      canvas,
      sampledLidRgb: spec.landmarks.skinRgb,
      sampledChinRgb: spec.landmarks.skinRgb,
      mouthPatchCanvas: null,
      mouthPatchNormW: 0,
      mouthPatchNormH: 0,
      mouthPatchAnchorY: 0.5,
    };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;
  const total = targetW * targetH;
  const lm = spec.landmarks;

  // Sample true upper-eyelid & local lip/chin skin colors directly adjacent to calibrated eye/mouth landmarks
  const sampledLidRgb = sampleSkinTone(
    data,
    targetW,
    targetH,
    [
      { x: lm.leftEye.x, y: lm.leftEye.y - lm.leftEye.ry * 1.9 },
      { x: lm.rightEye.x, y: lm.rightEye.y - lm.rightEye.ry * 1.9 },
      { x: lm.leftCheek.x, y: lm.leftCheek.y - 0.012 },
      { x: lm.rightCheek.x, y: lm.rightCheek.y - 0.012 },
    ],
    lm.skinRgb,
    58
  );
  const sampledChinRgb = sampleSkinTone(
    data,
    targetW,
    targetH,
    [
      { x: lm.mouth.x - lm.mouth.w * 0.56, y: lm.mouth.y - 0.008 },
      { x: lm.mouth.x + lm.mouth.w * 0.56, y: lm.mouth.y - 0.008 },
      { x: lm.mouth.x, y: lm.mouth.y + 0.016 },
      { x: lm.leftCheek.x + 0.02, y: lm.mouth.y - 0.01 },
    ],
    lm.skinRgb,
    lm.hasBeard ? 105 : 64
  );

  // 1. Exterior BFS Flood-Fill from perimeter pixels matching flat studio white
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgWhite = (idx: number, minThresh = 224, maxSpread = 28): boolean => {
    const p = idx * 4;
    if (data[p + 3] === 0) return false;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    return min >= minThresh && max - min <= maxSpread;
  };

  const bgFloodMinThresh = lm.bgFloodMinThresh ?? 224;
  const tryEnqueue = (idx: number) => {
    if (!visited[idx] && isBgWhite(idx, bgFloodMinThresh, 28)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < targetW; x++) {
    tryEnqueue(x);
    tryEnqueue((targetH - 1) * targetW + x);
  }
  for (let y = 1; y < targetH - 1; y++) {
    tryEnqueue(y * targetW);
    tryEnqueue(y * targetW + (targetW - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % targetW;
    const y = (idx - x) / targetW;
    if (x > 0) tryEnqueue(idx - 1);
    if (x + 1 < targetW) tryEnqueue(idx + 1);
    if (y > 0) tryEnqueue(idx - targetW);
    if (y + 1 < targetH) tryEnqueue(idx + targetW);
  }

  // 2. Targeted BFS strictly from calibrated enclosedBgSeeds (e.g. hair-arm gaps & horn loops)
  if (lm.enclosedBgSeeds && lm.enclosedBgSeeds.length > 0) {
    const pocketVisited = new Uint8Array(total);
    const compQueue = new Int32Array(total);
    const maxPocketPixels = Math.round(total * 0.08);

    for (const seed of lm.enclosedBgSeeds) {
      const sx = Math.round(seed.x * targetW);
      const sy = Math.round(seed.y * targetH);
      let startIdx = -1;
      let bestDistSq = 9999;

      for (let dy = -12; dy <= 12; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          const px = sx + dx;
          const py = sy + dy;
          if (px < 1 || px >= targetW - 1 || py < 1 || py >= targetH - 1) continue;
          const idx = py * targetW + px;
          if (!pocketVisited[idx] && isBgWhite(idx, 232, 20)) {
            const d2 = dx * dx + dy * dy;
            if (d2 < bestDistSq) {
              bestDistSq = d2;
              startIdx = idx;
            }
          }
        }
      }

      if (startIdx < 0) continue;

      let cHead = 0;
      let cTail = 0;
      pocketVisited[startIdx] = 1;
      compQueue[cTail++] = startIdx;

      while (cHead < cTail && cTail < maxPocketPixels) {
        const cur = compQueue[cHead++];
        const cx = cur % targetW;
        const cy = (cur - cx) / targetW;
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx + 1 < targetW ? cur + 1 : -1,
          cy > 0 ? cur - targetW : -1,
          cy + 1 < targetH ? cur + targetW : -1,
        ];
        for (const nIdx of neighbors) {
          if (nIdx >= 0 && !pocketVisited[nIdx] && isBgWhite(nIdx, 230, 22)) {
            pocketVisited[nIdx] = 1;
            compQueue[cTail++] = nIdx;
            if (cTail >= maxPocketPixels) break;
          }
        }
      }

      // Apply only if component stayed cleanly bounded (did not leak into garments)
      if (cTail < maxPocketPixels) {
        for (let i = 0; i < cTail; i++) {
          data[compQueue[i] * 4 + 3] = 0;
        }
      }
    }
  }

  // 3. 2-Pass Halo Decontamination & Smooth Anti-Aliased Edge Feathering
  const origAlpha = new Uint8Array(total);
  for (let i = 0; i < total; i++) origAlpha[i] = data[i * 4 + 3];

  const isEdgeRing = new Uint8Array(total);
  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (origAlpha[idx] === 0) continue;
      const borderTouched =
        origAlpha[idx - 1] === 0 ||
        origAlpha[idx + 1] === 0 ||
        origAlpha[idx - targetW] === 0 ||
        origAlpha[idx + targetW] === 0 ||
        origAlpha[idx - targetW - 1] === 0 ||
        origAlpha[idx - targetW + 1] === 0 ||
        origAlpha[idx + targetW - 1] === 0 ||
        origAlpha[idx + targetW + 1] === 0;
      if (borderTouched) isEdgeRing[idx] = 1;
    }
  }

  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (!isEdgeRing[idx]) continue;

      // Sample solid interior neighbors to decontaminate pale JPEG edge halo cleanly
      let ir = 0;
      let ig = 0;
      let ib = 0;
      let ic = 0;
      for (const nIdx of [
        idx - 1,
        idx + 1,
        idx - targetW,
        idx + targetW,
        idx - targetW - 1,
        idx - targetW + 1,
        idx + targetW - 1,
        idx + targetW + 1,
      ]) {
        if (origAlpha[nIdx] > 0 && !isEdgeRing[nIdx]) {
          const np = nIdx * 4;
          ir += data[np];
          ig += data[np + 1];
          ib += data[np + 2];
          ic++;
        }
      }

      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = (r + g + b) / 3;
      const spread = Math.max(r, g, b) - Math.min(r, g, b);

      // Only un-matte pale desaturated background bleed — never muddy crisp dark lineart or vivid fabric
      if (luma > 168 && spread < 40) {
        const keep = Math.max(0.08, Math.min(0.95, (238 - luma) / 72));
        data[p + 3] = Math.round(255 * keep);
        if (ic > 0) {
          const avgR = ir / ic;
          const avgG = ig / ic;
          const avgB = ib / ic;
          data[p] = Math.round(r * 0.25 + avgR * 0.75);
          data[p + 1] = Math.round(g * 0.25 + avgG * 0.75);
          data[p + 2] = Math.round(b * 0.25 + avgB * 0.75);
        }
      }
    }
  }

  // Pass 2: soft outer 2nd-pixel de-fringe strictly on flat bright white JPEG bleed
  for (let y = 2; y < targetH - 2; y++) {
    for (let x = 2; x < targetW - 2; x++) {
      const idx = y * targetW + x;
      if (origAlpha[idx] === 0 || isEdgeRing[idx]) continue;
      const nearEdge =
        isEdgeRing[idx - 1] ||
        isEdgeRing[idx + 1] ||
        isEdgeRing[idx - targetW] ||
        isEdgeRing[idx + targetW];
      if (!nearEdge) continue;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = (r + g + b) / 3;
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (luma > 224 && spread < 18) {
        data[p + 3] = 215;
      }
    }
  }

  // Reference skin tones to strictly guard bare skin, cleavage, forehead, and neck shadows from outfit/hair color tinting
  const [skR, skG, skB] = lm.skinRgb;
  const [lidR, lidG, lidB] = sampledLidRgb;
  const [chnR, chnG, chnB] = sampledChinRgb;
  const isWarmRaceSkin = spec.race !== 'orc' && spec.race !== 'goblin' && spec.race !== 'kobold' && spec.race !== 'slime';
  const isProtectedWarmFlesh = (r: number, g: number, b: number, h: number, l: number): boolean => {
    const dSkin = Math.min(
      colorDistSq(r, g, b, skR, skG, skB),
      colorDistSq(r, g, b, lidR, lidG, lidB),
      colorDistSq(r, g, b, chnR, chnG, chnB)
    );
    if (dSkin < 4800 && l > 0.30) return true;
    if (!isWarmRaceSkin) return false;
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const hsvS = maxC > 0 ? (maxC - minC) / maxC : 0;
    // Pale-to-medium peach skin & warm forehead/neck shadows have low HSV saturation even when HSL S spikes near L=0.80
    return r > g + 8 && g >= b - 2 && hsvS < 0.46 && l > 0.34 && h >= 2 && h <= 42;
  };

  // 4. Feathered & skin-protected outfit color tinting strictly below head/eyes
  const hueRange = lm.outfitHueRange;
  if (spec.outfitHueShiftDeg !== 0 && hueRange) {
    const minSat = lm.outfitMinSat;
    const minY = Math.round(lm.outfitShiftMinY * targetH);
    const shift = spec.outfitHueShiftDeg;
    for (let y = minY; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const [h, s, l] = rgbToHsl(r, g, b);
        const hDist = hueDistanceToRange(h, hueRange);
        if (hDist > 14) continue;

        if (isProtectedWarmFlesh(r, g, b, h, l)) continue;

        const hueW = 1 - smoothstep(0, 14, hDist);
        const satW = smoothstep(Math.max(0.08, minSat - 0.06), minSat + 0.08, s);
        const lumW = smoothstep(0.08, 0.18, l) * (1 - smoothstep(0.76, 0.89, l));
        const w = hueW * satW * lumW;
        if (w <= 0.02) continue;

        const [nr, ng, nb] = hslToRgb(h + shift, s, l);
        data[p] = Math.round(r + (nr - r) * w);
        data[p + 1] = Math.round(g + (ng - g) * w);
        data[p + 2] = Math.round(b + (nb - b) * w);
      }
    }
  }

  // 5. Soft-Masked, Artifact-Free Per-NPC Hair Color Variation
  const faceCenterX = (lm.leftEye.x + lm.rightEye.x) * 0.5;
  const faceMidY = (lm.leftEye.y + lm.mouth.y) * 0.5;
  const hairHueRange = lm.hairHueRange;
  const hairGrayBand = lm.hairGrayBand;

  if (spec.hairHueShiftDeg !== 0 && hairHueRange) {
    const maxY = Math.round((lm.hairMaxY ?? 0.52) * targetH);
    const minSat = lm.hairMinSat ?? 0.36;
    const shift = spec.hairHueShiftDeg;
    for (let y = 0; y < maxY; y++) {
      const ny = y / targetH;
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const [h, s, l] = rgbToHsl(r, g, b);
        if (isProtectedWarmFlesh(r, g, b, h, l)) continue;

        const nx = x / targetW;
        const dx = (nx - faceCenterX) / 0.145;
        const dy = (ny - faceMidY) / 0.125;
        const faceDist = Math.sqrt(dx * dx + dy * dy);
        if (faceDist < 0.96 && ny > lm.foreheadTopY + 0.01) continue;
        // Guard center neck column below mouth from hair shifts
        if (ny > lm.mouth.y + 0.01 && Math.abs(nx - faceCenterX) < 0.085) continue;
        const faceMask = ny <= lm.foreheadTopY + 0.01 ? 1 : smoothstep(0.96, 1.28, faceDist);

        const hDist = hueDistanceToRange(h, hairHueRange);
        if (hDist > 14) continue;
        const hueW = 1 - smoothstep(0, 14, hDist);
        const satW = smoothstep(Math.max(0.10, minSat - 0.06), minSat + 0.08, s);
        const lumW = smoothstep(0.10, 0.20, l) * (1 - smoothstep(0.76, 0.89, l));
        const w = faceMask * hueW * satW * lumW;
        if (w <= 0.02) continue;

        const [nr, ng, nb] = hslToRgb(h + shift, Math.min(0.84, s * 0.96), l);
        data[p] = Math.round(r + (nr - r) * w);
        data[p + 1] = Math.round(g + (ng - g) * w);
        data[p + 2] = Math.round(b + (nb - b) * w);
      }
    }
  } else if (spec.hairTintHueDeg >= 0 && hairGrayBand) {
    const maxY = Math.round(hairGrayBand.yMax * targetH);
    for (let y = 0; y < maxY; y++) {
      const ny = y / targetH;
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const [h, s, l] = rgbToHsl(r, g, b);
        if (isProtectedWarmFlesh(r, g, b, h, l)) continue;
        if (isWarmRaceSkin && r - b > 14) continue;

        const nx = x / targetW;
        const dx = (nx - faceCenterX) / 0.155;
        const dy = (ny - faceMidY) / 0.13;
        const faceDist = Math.sqrt(dx * dx + dy * dy);
        if (faceDist < 1.0 && ny > lm.foreheadTopY) continue;
        if (ny > lm.mouth.y + 0.01 && Math.abs(nx - faceCenterX) < 0.085) continue;
        const faceMask = ny <= lm.foreheadTopY ? 1 : smoothstep(1.0, 1.28, faceDist);

        const luma = (r + g + b) / 3;
        if (luma < hairGrayBand.lMin || luma > hairGrayBand.lMax) continue;
        if (s > hairGrayBand.satMax) continue;
        const satW = 1 - smoothstep(hairGrayBand.satMax * 0.55, hairGrayBand.satMax, s);
        const w = faceMask * satW * smoothstep(hairGrayBand.lMin, hairGrayBand.lMin + 24, luma) * (1 - smoothstep(hairGrayBand.lMax - 24, hairGrayBand.lMax, luma));
        if (w <= 0.02) continue;

        const [nr, ng, nb] = hslToRgb(spec.hairTintHueDeg, 0.30, Math.min(0.88, l));
        data[p] = Math.round(r + (nr - r) * w);
        data[p + 1] = Math.round(g + (ng - g) * w);
        data[p + 2] = Math.round(b + (nb - b) * w);
      }
    }
  }

  // 6. Feathered Iris-Only Tinting strictly inside iris core (never touches sclera, skin, or lash ink)
  if (spec.eyeIrisHueDeg >= 0) {
    for (const eye of [lm.leftEye, lm.rightEye]) {
      const cx = eye.x * targetW;
      const cy = eye.y * targetH;
      const rx = eye.rx * targetW * 0.72;
      const ry = eye.ry * targetH * 0.80;
      const x0 = Math.max(0, Math.floor(cx - rx));
      const x1 = Math.min(targetW - 1, Math.ceil(cx + rx));
      const y0 = Math.max(0, Math.floor(cy - ry));
      const y1 = Math.min(targetH - 1, Math.ceil(cy + ry));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const ex = (x - cx) / rx;
          const ey = (y - cy) / ry;
          const distR = Math.sqrt(ex * ex + ey * ey);
          if (distR > 1) continue;
          const p = (y * targetW + x) * 4;
          if (data[p + 3] < 120) continue;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const [, s, l] = rgbToHsl(r, g, b);
          if (l < 0.16 || l > 0.74) continue;
          if (s < 0.18 && l > 0.56) continue;
          if (s < 0.28 && colorDistSq(r, g, b, lidR, lidG, lidB) < 2200) continue;

          const radialW = 1 - smoothstep(0.62, 1.0, distR);
          const lumW = smoothstep(0.16, 0.24, l) * (1 - smoothstep(0.64, 0.74, l));
          const w = radialW * lumW;
          if (w <= 0.02) continue;

          const [nr, ng, nb] = hslToRgb(spec.eyeIrisHueDeg, Math.max(0.46, Math.min(0.84, s + 0.22)), l);
          data[p] = Math.round(r + (nr - r) * w);
          data[p + 1] = Math.round(g + (ng - g) * w);
          data[p + 2] = Math.round(b + (nb - b) * w);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 7. Synthesize seamless superellipse Coons-patched clean-skin concealer around exact lm.mouth
  let mouthPatchCanvas: HTMLCanvasElement | null = null;
  const rxPx = Math.max(20, Math.round(lm.mouth.w * targetW * (lm.hasBeard ? 0.96 : 1.34)));
  const ryUp = Math.max(6, Math.round(lm.mouth.w * targetW * (lm.hasBeard ? 0.16 : 0.22)));
  const ryDn = Math.max(8, Math.round(lm.mouth.w * targetW * (lm.hasBeard ? 0.22 : lm.hasOpenTeethSmile ? 0.34 : 0.32)));
  const pw = rxPx * 2 + 1;
  const ph = ryUp + ryDn + 1;
  const mxPx = Math.round(lm.mouth.x * targetW);
  const myPx = Math.round(lm.mouth.y * targetH);
  const xStart = mxPx - rxPx;
  const yStart = myPx - ryUp;

  // Baseline clean cheek/skin tone sampled right outside both mouth corners
  const cleanSkinFallback = sampleSkinTone(
    data,
    targetW,
    targetH,
    [
      { x: lm.mouth.x - lm.mouth.w * 0.92, y: lm.mouth.y - 0.004 },
      { x: lm.mouth.x + lm.mouth.w * 0.92, y: lm.mouth.y - 0.004 },
      { x: lm.leftCheek.x + 0.025, y: lm.mouth.y - 0.012 },
      { x: lm.rightCheek.x - 0.025, y: lm.mouth.y - 0.012 },
    ],
    lm.skinRgb,
    62
  );
  const cleanLumaMin = ((cleanSkinFallback[0] + cleanSkinFallback[1] + cleanSkinFallback[2]) / 3) * 0.78;

  const pCanvas = document.createElement('canvas');
  pCanvas.width = pw;
  pCanvas.height = ph;
  const pCtx = pCanvas.getContext('2d');
  if (pCtx && xStart >= 2 && xStart + pw < targetW - 2 && yStart >= 2 && yStart + ph < targetH - 2) {
    const sampleCleanBorderRgb = (px: number, py: number, ox: number, oy: number): [number, number, number] => {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let cnt = 0;
      for (let sy = -2; sy <= 2; sy++) {
        for (let sx = -2; sx <= 2; sx++) {
          const ix = Math.max(0, Math.min(targetW - 1, px + ox + sx));
          const iy = Math.max(0, Math.min(targetH - 1, py + oy + sy));
          const idx = (iy * targetW + ix) * 4;
          if (data[idx + 3] < 200) continue;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const luma = (r + g + b) / 3;
          // Exclude dark ink/beard/chin-crease lines and specular white teeth
          if (luma < cleanLumaMin || luma > 246) continue;
          if (colorDistSq(r, g, b, cleanSkinFallback[0], cleanSkinFallback[1], cleanSkinFallback[2]) > 56 * 56) {
            continue;
          }
          rSum += r;
          gSum += g;
          bSum += b;
          cnt++;
        }
      }
      if (cnt === 0) return [cleanSkinFallback[0], cleanSkinFallback[1], cleanSkinFallback[2]];
      return [Math.round(rSum / cnt), Math.round(gSum / cnt), Math.round(bSum / cnt)];
    };

    const topRow: Array<[number, number, number]> = new Array(pw);
    const botRow: Array<[number, number, number]> = new Array(pw);
    const leftCol: Array<[number, number, number]> = new Array(ph);
    const rightCol: Array<[number, number, number]> = new Array(ph);

    for (let dx = 0; dx < pw; dx++) {
      topRow[dx] = sampleCleanBorderRgb(xStart + dx, yStart - 1, 0, -1);
      botRow[dx] = sampleCleanBorderRgb(xStart + dx, yStart + ph, 0, 1);
    }
    for (let dy = 0; dy < ph; dy++) {
      leftCol[dy] = sampleCleanBorderRgb(xStart - 1, yStart + dy, -1, 0);
      rightCol[dy] = sampleCleanBorderRgb(xStart + pw, yStart + dy, 1, 0);
    }

    const tl = topRow[0];
    const tr = topRow[pw - 1];
    const bl = botRow[0];
    const br = botRow[pw - 1];

    const patchImg = pCtx.createImageData(pw, ph);
    const pd = patchImg.data;
    const midY = ph * 0.5;
    const rxMid = pw * 0.5;

    for (let dy = 0; dy < ph; dy++) {
      const v = dy / Math.max(1, ph - 1);
      const ey = Math.abs(dy - midY) / Math.max(1, midY);
      const lCol = leftCol[dy];
      const rCol = rightCol[dy];

      for (let dx = 0; dx < pw; dx++) {
        const u = dx / Math.max(1, pw - 1);
        const ex = Math.abs(dx - rxMid) / Math.max(1, rxMid);
        // Superellipse exponent 3.6 covers tapered upturned smile corners & lower-lip edge completely
        const dist = Math.pow(Math.pow(ex, 3.6) + Math.pow(ey, 3.6), 1 / 3.6);
        const p = (dy * pw + dx) * 4;
        if (dist >= 1) {
          pd[p + 3] = 0;
          continue;
        }

        const tCol = topRow[dx];
        const bCol = botRow[dx];
        const alpha = dist <= 0.84 ? 255 : Math.round(255 * (1 - smoothstep(0.84, 1.0, dist)));

        for (let c = 0; c < 3; c++) {
          const corner =
            (1 - u) * (1 - v) * tl[c] +
            u * (1 - v) * tr[c] +
            (1 - u) * v * bl[c] +
            u * v * br[c];
          const val = (1 - v) * tCol[c] + v * bCol[c] + (1 - u) * lCol[c] + u * rCol[c] - corner;
          pd[p + c] = Math.max(0, Math.min(255, Math.round(val)));
        }
        pd[p + 3] = alpha;
      }
    }
    pCtx.putImageData(patchImg, 0, 0);
    mouthPatchCanvas = pCanvas;
  }

  const result: CachedAnimeCutout = {
    canvas,
    sampledLidRgb,
    sampledChinRgb,
    mouthPatchCanvas,
    mouthPatchNormW: pw / targetW,
    mouthPatchNormH: ph / targetH,
    mouthPatchAnchorY: ryUp / Math.max(1, ph),
  };
  if (cutoutVariantCache.size >= MAX_CACHED_VARIANTS) {
    const oldest = cutoutVariantCache.keys().next().value;
    if (oldest) cutoutVariantCache.delete(oldest);
  }
  cutoutVariantCache.set(spec.variantKey, result);
  return result;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke?: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnimeHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, fill: string, stroke?: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.38);
  ctx.bezierCurveTo(-size * 0.55, -size * 0.1, -size * 0.95, -size * 0.58, -size * 0.48, -size * 0.88);
  ctx.bezierCurveTo(-size * 0.16, -size * 1.06, 0, -size * 0.72, 0, -size * 0.58);
  ctx.bezierCurveTo(0, -size * 0.72, size * 0.16, -size * 1.06, size * 0.48, -size * 0.88);
  ctx.bezierCurveTo(size * 0.95, -size * 0.58, size * 0.55, -size * 0.1, 0, size * 0.38);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(1, size * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnimeAngerVein(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, pulse: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (1 + pulse * 0.08), scale * (1 + pulse * 0.08));
  const arm = (rot: number) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.quadraticCurveTo(-3, -3, -14, -7);
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#24121a';
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#ff4b5c';
    ctx.stroke();
    ctx.restore();
  };
  arm(0);
  arm(Math.PI / 2);
  arm(Math.PI);
  arm((Math.PI * 3) / 2);
  ctx.restore();
}

function drawAnimeSweatdrop(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.1);
  ctx.bezierCurveTo(size * 0.72, -size * 0.1, size * 0.78, size * 0.85, 0, size * 0.95);
  ctx.bezierCurveTo(-size * 0.78, size * 0.85, -size * 0.72, -size * 0.1, 0, -size * 1.1);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -size, 0, size);
  grad.addColorStop(0, '#eefaff');
  grad.addColorStop(0.55, '#72cfff');
  grad.addColorStop(1, '#318ce7');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#1b2b4a';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-size * 0.22, size * 0.18, size * 0.16, size * 0.34, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

export interface RenderAnimePortraitOptions {
  cutout: CachedAnimeCutout;
  spec: AnimePortraitVariantSpec;
  mood: PortraitMood;
  blinkAmount: number;
  timeSec: number;
  speaking: boolean;
  crimsonTint: boolean;
  poseHint?: PortraitPoseHint;
  relationship?: {
    status?: string;
    affinity?: number;
    romance?: number;
    married?: boolean;
  };
  npcState?: {
    introduced?: boolean;
    fluencyPct?: number;
    hpPct?: number;
  };
  scene?: SceneBackdropKind;
  phase?: string;
  weather?: string;
}

function getSceneRimRgb(
  scene?: SceneBackdropKind,
  phase?: string,
  weather?: string,
  crimsonTint?: boolean
): [number, number, number] {
  if (crimsonTint || weather === 'blood_moon') return [232, 62, 68];
  const p = (phase ?? '').toLowerCase();
  if (scene === 'tavern' || scene === 'smithy') return [255, 168, 86];
  if (scene === 'sanctum') return [255, 206, 98];
  if (scene === 'apothecary') return [164, 128, 255];
  if (p.includes('night') || p.includes('midnight')) return [132, 174, 245];
  if (p.includes('dusk') || p.includes('evening')) return [245, 148, 92];
  return [226, 232, 245];
}

export function renderAnimePortraitFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  opts: RenderAnimePortraitOptions
) {
  const {
    cutout,
    spec,
    mood,
    blinkAmount,
    timeSec,
    speaking,
    crimsonTint,
    poseHint = 'idle',
    relationship,
    npcState,
    scene,
    phase,
    weather,
  } = opts;
  const lm = spec.landmarks;
  ctx.clearRect(0, 0, canvasW, canvasH);

  const imgW = cutout.canvas.width;
  const imgH = cutout.canvas.height;
  if (imgW === 0 || imgH === 0) return;

  const romanceLevel = relationship?.romance ?? 0;
  const affinityLevel = relationship?.affinity ?? 0;
  const isMarried = Boolean(relationship?.married);
  const isFlirtyPose =
    poseHint === 'flirty' ||
    poseHint === 'romantic' ||
    poseHint === 'intimate' ||
    mood === 'flirty' ||
    ((mood === 'warm' || mood === 'shy') && (romanceLevel >= 25 || isMarried));
  const isGuarded =
    poseHint === 'wary' ||
    mood === 'wary' ||
    (npcState?.introduced === false && affinityLevel < 10 && !spec.isPatron);
  const isDuelPose = poseHint === 'duel' || mood === 'fierce' || crimsonTint;
  const isHurtOrWounded = (npcState?.hpPct !== undefined && npcState.hpPct < 45) || mood === 'sad';

  const scale = (canvasH * lm.frameScale) / imgH;
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (canvasW - drawW) * 0.5;
  const drawY = canvasH * lm.headMarginTop;

  // Expressive pose body-language & idle breathing
  const breath = Math.sin(timeSec * 2.1) * 2.0;
  const swayX = Math.sin(timeSec * 1.05) * (isFlirtyPose ? 1.8 : 1.15);
  const angryShakeX =
    mood === 'angry' || isDuelPose ? Math.sin(timeSec * 28) * 1.05 : 0;
  const speakBounceY = speaking ? Math.abs(Math.sin(timeSec * 10.5)) * -1.3 : 0;
  const startledBounceY = mood === 'startled' ? Math.sin(timeSec * 14) * -2.2 : 0;

  let poseScale = 1 + Math.sin(timeSec * 2.1) * 0.004;
  let tiltRad = 0;
  let shiftX = 0;

  // Personality-driven resting stance nuance
  if (poseHint === 'idle' && mood === 'neutral') {
    if (spec.voiceArchetype === 'witty_rogue') {
      tiltRad = 0.014;
      shiftX = 1.2;
    } else if (spec.voiceArchetype === 'shy_dreamer') {
      tiltRad = -0.016;
      poseScale -= 0.008;
      shiftX = -1.5;
    } else if (spec.voiceArchetype === 'gruff_veteran' || spec.voiceArchetype === 'stoic_warden') {
      poseScale += 0.014;
    } else if (spec.voiceArchetype === 'warm_hearth' || spec.voiceArchetype === 'boisterous_merry') {
      poseScale += 0.006;
      tiltRad = 0.008 * Math.sin(timeSec * 1.1);
    }
  }

  if (poseHint === 'intimate') {
    poseScale = 1.058;
    tiltRad = 0.056 + Math.sin(timeSec * 1.4) * 0.012;
  } else if (isFlirtyPose) {
    poseScale = 1.044;
    tiltRad = 0.046 + Math.sin(timeSec * 1.55) * 0.014;
    shiftX = 2.5;
  } else if (poseHint === 'shy' || mood === 'shy') {
    poseScale = 0.986;
    tiltRad = -0.042 + Math.sin(timeSec * 2.1) * 0.009;
    shiftX = -3;
  } else if (isDuelPose) {
    poseScale = 1.056;
    tiltRad = -0.026;
  } else if (poseHint === 'proud') {
    poseScale = 1.024;
    tiltRad = 0.016 * Math.sin(timeSec * 1.2);
  } else if (poseHint === 'wares') {
    poseScale = 1.015;
    tiltRad = -0.016;
  } else if (isGuarded) {
    poseScale = 0.976;
    tiltRad = -0.03;
    shiftX = -4;
  }
  if (speaking) poseScale += 0.008;

  // Ambient aura & scene-matched rim backdrop behind character
  const [rimR, rimG, rimB] = getSceneRimRgb(scene, phase, weather, crimsonTint);
  ctx.save();
  const auraCenterX = canvasW * 0.5;
  const auraCenterY = canvasH * 0.44;
  if (spec.auraKind === 'patron_solar') {
    const haloGrad = ctx.createRadialGradient(
      auraCenterX,
      auraCenterY * 0.72,
      16,
      auraCenterX,
      auraCenterY * 0.72,
      canvasH * 0.48
    );
    haloGrad.addColorStop(0, 'rgba(255, 224, 120, 0.54)');
    haloGrad.addColorStop(0.5, 'rgba(255, 145, 45, 0.24)');
    haloGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.translate(auraCenterX, canvasH * 0.34);
    ctx.rotate(timeSec * 0.18);
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.56)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, canvasH * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, canvasH * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else {
    const auraColor = isFlirtyPose
      ? 'rgba(255, 122, 168, 0.24)'
      : isDuelPose || mood === 'angry'
        ? 'rgba(220, 48, 56, 0.24)'
        : spec.auraKind === 'arcane_rune'
          ? 'rgba(154, 108, 255, 0.2)'
          : spec.auraKind === 'sylvan_petals'
            ? 'rgba(128, 224, 152, 0.17)'
            : `rgba(${rimR}, ${rimG}, ${rimB}, 0.18)`;
    const g = ctx.createRadialGradient(auraCenterX, auraCenterY, 22, auraCenterX, auraCenterY, canvasH * 0.52);
    g.addColorStop(0, auraColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
  ctx.restore();

  // Unified transform matrix matching cutout + facial expression rig 1:1 around bust lower pivot
  ctx.save();
  ctx.translate(
    canvasW * 0.5 + swayX + angryShakeX + shiftX,
    canvasH + breath + speakBounceY + startledBounceY
  );
  ctx.rotate(tiltRad);
  ctx.scale(poseScale, poseScale);
  ctx.translate(-canvasW * 0.5, -canvasH);

  ctx.save();
  ctx.shadowColor = isFlirtyPose
    ? 'rgba(225, 86, 134, 0.42)'
    : isDuelPose || mood === 'angry'
      ? 'rgba(210, 40, 50, 0.65)'
      : `rgba(${Math.round(rimR * 0.3)}, ${Math.round(rimG * 0.3)}, ${Math.round(rimB * 0.3)}, 0.72)`;
  ctx.shadowBlur = isFlirtyPose ? 22 : 16;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(cutout.canvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  const lx = (nx: number) => drawX + nx * drawW;
  const ly = (ny: number) => drawY + ny * drawH;
  const [lr, lg, lb] = cutout.sampledLidRgb;
  const [cr, cg, cb] = cutout.sampledChinRgb;
  const skinLid = `rgb(${lr}, ${lg}, ${lb})`;
  const skinLidShade = `rgb(${Math.round(lr * 0.87)}, ${Math.round(lg * 0.81)}, ${Math.round(lb * 0.79)})`;

  /* ---------- 1. NATURAL ANIME CHEEK BLUSH ---------- */
  const isShyDreamer = spec.voiceArchetype === 'shy_dreamer';
  const showBlush =
    (isFlirtyPose ||
      mood === 'shy' ||
      mood === 'warm' ||
      mood === 'happy' ||
      mood === 'awestruck' ||
      (mood === 'neutral' && isShyDreamer && spec.gender === 'female') ||
      romanceLevel >= 25 ||
      isMarried) &&
    !spec.isTusked &&
    !spec.isGoblinMasked;

  if (showBlush) {
    const blushIntensity = isFlirtyPose
      ? 0.52
      : mood === 'shy'
        ? 0.48
        : mood === 'happy'
          ? 0.3
          : isMarried || romanceLevel >= 40
            ? 0.36
            : mood === 'neutral' && isShyDreamer
              ? 0.18
              : 0.22;
    for (const cheek of [lm.leftCheek, lm.rightCheek]) {
      const cx = lx(cheek.x);
      const cy = ly(cheek.y);
      const rx = drawW * 0.044;
      const ry = drawH * 0.016;
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
      grad.addColorStop(0, `rgba(246, 96, 132, ${blushIntensity})`);
      grad.addColorStop(0.65, `rgba(246, 96, 132, ${blushIntensity * 0.42})`);
      grad.addColorStop(1, 'rgba(246, 96, 132, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (mood === 'shy' || isFlirtyPose) {
        ctx.save();
        ctx.strokeStyle = 'rgba(232, 72, 112, 0.44)';
        ctx.lineWidth = Math.max(1.0, drawW * 0.0028);
        ctx.lineCap = 'round';
        for (const ox of [-0.011, 0, 0.011]) {
          const hx = cx + ox * drawW;
          ctx.beginPath();
          ctx.moveTo(hx - drawW * 0.004, cy + drawH * 0.005);
          ctx.lineTo(hx + drawW * 0.004, cy - drawH * 0.005);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  /* ---------- 2. FOREHEAD GLOOM / FIERCE LIGHTING ---------- */
  const faceW = drawW * 0.24;
  const faceX = lx((lm.leftEye.x + lm.rightEye.x) * 0.5);
  const topY = ly(lm.foreheadTopY);
  if (mood === 'sad' || isGuarded) {
    const gloomGrad = ctx.createLinearGradient(0, topY - drawH * 0.03, 0, ly(lm.leftEye.y + 0.02));
    gloomGrad.addColorStop(0, 'rgba(18, 28, 62, 0.38)');
    gloomGrad.addColorStop(0.65, 'rgba(24, 38, 80, 0.16)');
    gloomGrad.addColorStop(1, 'rgba(24, 38, 80, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(faceX, topY + drawH * 0.025, faceW * 0.48, drawH * 0.068, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = gloomGrad;
    ctx.fillRect(faceX - faceW, topY - drawH * 0.05, faceW * 2, drawH * 0.14);
    ctx.restore();
  } else if (mood === 'angry' || isDuelPose) {
    const furyGrad = ctx.createLinearGradient(0, topY, 0, ly(lm.leftEye.y + 0.012));
    furyGrad.addColorStop(0, 'rgba(62, 12, 20, 0.28)');
    furyGrad.addColorStop(1, 'rgba(62, 12, 20, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(faceX, topY + drawH * 0.026, faceW * 0.48, drawH * 0.062, 0, 0, Math.PI * 2);
    ctx.fillStyle = furyGrad;
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 3. PROGRESSIVE ANIME BLINKING, WINKS & EYE EXPRESSIONS ---------- */
  const joyBlink = (mood === 'happy' || poseHint === 'greeting') && !spec.isTusked && Math.sin(timeSec * 1.9) > 0.78;
  const playWinkRight = isFlirtyPose && !spec.isTusked && !spec.isGoblinMasked && Math.sin(timeSec * 1.15) > 0.86;
  const isPersonalityFocused =
    mood === 'neutral' && (spec.voiceArchetype === 'gruff_veteran' || spec.voiceArchetype === 'stoic_warden');
  const isPersonalityWarm =
    mood === 'neutral' &&
    (spec.voiceArchetype === 'warm_hearth' ||
      spec.voiceArchetype === 'boisterous_merry' ||
      spec.voiceArchetype === 'witty_rogue');

  for (const [eye, side] of [
    [lm.leftEye, -1],
    [lm.rightEye, 1],
  ] as const) {
    const ex = lx(eye.x);
    const ey = ly(eye.y);
    const erx = drawW * eye.rx;
    const ery = drawH * eye.ry;
    const lashWidth = Math.max(1.4, Math.min(erx * 0.17, ery * 0.44 + drawW * 0.0024));
    const isRightWink = side === 1 && playWinkRight;
    const closeAmt = joyBlink || isRightWink ? 1 : blinkAmount;

    if (closeAmt > 0.16) {
      // Opaque upper-to-lower progressive anime eyelid curtain matched to exact eye scale
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 1.09, ery * 1.24, 0, 0, Math.PI * 2);
      ctx.clip();

      const clipTop = ey - ery * 1.26;
      const curtainBottom = clipTop + closeAmt * (ery * 2.52);
      const lidGrad = ctx.createLinearGradient(ex, clipTop, ex, curtainBottom + 1.5);
      lidGrad.addColorStop(0, skinLidShade);
      lidGrad.addColorStop(0.55, skinLid);
      lidGrad.addColorStop(1, skinLid);

      ctx.globalAlpha = closeAmt >= 0.72 ? 1 : Math.min(1, 0.8 + closeAmt * 0.25);
      ctx.fillStyle = lidGrad;
      ctx.fillRect(ex - erx * 1.18, clipTop - 1, erx * 2.36, curtainBottom - clipTop + 2);

      // Subtle upper eyelid fold line near socket crest
      if (closeAmt > 0.55) {
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = skinLidShade;
        ctx.lineWidth = Math.max(1, lashWidth * 0.55);
        ctx.beginPath();
        ctx.moveTo(ex - erx * 0.68, ey - ery * 0.44);
        ctx.quadraticCurveTo(ex, ey - ery * 0.66, ex + erx * 0.68, ey - ery * 0.44);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#18111c';
      ctx.lineWidth = lashWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (joyBlink || isRightWink) {
        const arcY = ey + ery * 0.08;
        ctx.moveTo(ex - erx * 0.86, arcY + ery * 0.08);
        ctx.quadraticCurveTo(ex, arcY - ery * 0.64, ex + erx * 0.86, arcY + ery * 0.08);
      } else {
        const lineY = Math.min(ey + ery * 0.5, curtainBottom - 1.2);
        const curveDip = closeAmt * ery * 0.3;
        ctx.moveTo(ex - erx * 0.88, lineY - curveDip * 0.42);
        ctx.quadraticCurveTo(ex, lineY + curveDip * 0.52, ex + erx * 0.88, lineY - curveDip * 0.42);
      }
      ctx.stroke();
      ctx.restore();
    } else if (isFlirtyPose) {
      // Soft dreamy upper-lid warmth + delicate upper-corner sparkle inside iris (never cuts mid-iris)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 1.04, ery * 1.12, 0, 0, Math.PI * 2);
      ctx.clip();
      const halfLidGrad = ctx.createLinearGradient(ex, ey - ery * 1.14, ex, ey - ery * 0.26);
      halfLidGrad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, 0.72)`);
      halfLidGrad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);
      ctx.fillStyle = halfLidGrad;
      ctx.fillRect(ex - erx * 1.08, ey - ery * 1.16, erx * 2.16, ery * 0.92);
      ctx.strokeStyle = 'rgba(24, 15, 28, 0.82)';
      ctx.lineWidth = lashWidth * 0.86;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - erx * 0.84, ey - ery * 0.78);
      ctx.quadraticCurveTo(ex, ey - ery * 0.96, ex + erx * 0.84, ey - ery * 0.74);
      ctx.stroke();
      ctx.restore();

      drawFourPointStar(ctx, ex - erx * 0.26, ey - ery * 0.16, erx * 0.14, 'rgba(255, 246, 250, 0.9)');
    } else if (mood === 'angry' || isDuelPose) {
      // Angled upper-lid brow shadow scaled proportionally to eye size
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 1.06, ery * 1.16, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = `rgba(${Math.round(lr * 0.86)}, ${Math.round(lg * 0.78)}, ${Math.round(lb * 0.76)}, 0.82)`;
      ctx.beginPath();
      ctx.moveTo(ex - side * erx * 1.08, ey - ery * 1.24);
      ctx.lineTo(ex + side * erx * 1.08, ey - ery * 0.28);
      ctx.lineTo(ex + side * erx * 1.08, ey - ery * 1.32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b1118';
      ctx.lineWidth = lashWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * erx * 0.88, ey - ery * 0.94);
      ctx.lineTo(ex + side * erx * 0.88, ey - ery * 0.36);
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'sad' || isGuarded) {
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 22, 36, 0.74)';
      ctx.lineWidth = lashWidth * 0.88;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * erx * 0.82, ey - ery * 0.78);
      ctx.lineTo(ex + side * erx * 0.82, ey - ery * 1.04);
      ctx.stroke();
      if (mood === 'sad') {
        ctx.strokeStyle = 'rgba(218, 242, 255, 0.52)';
        ctx.lineWidth = Math.max(1.1, lashWidth * 0.7);
        ctx.beginPath();
        ctx.arc(ex, ey + ery * 0.72, erx * 0.54, 0.25, Math.PI - 0.25);
        ctx.stroke();
      }
      ctx.restore();
    } else if (mood === 'awestruck' || mood === 'startled') {
      drawFourPointStar(ctx, ex - erx * 0.26, ey - ery * 0.18, erx * 0.16, 'rgba(255, 255, 255, 0.92)');
    } else if (isPersonalityFocused) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 1.02, ery * 1.06, 0, 0, Math.PI * 2);
      ctx.clip();
      const focusGrad = ctx.createLinearGradient(ex, ey - ery * 1.08, ex, ey - ery * 0.26);
      focusGrad.addColorStop(0, `rgba(${Math.round(lr * 0.78)}, ${Math.round(lg * 0.72)}, ${Math.round(lb * 0.7)}, 0.44)`);
      focusGrad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);
      ctx.fillStyle = focusGrad;
      ctx.fillRect(ex - erx * 1.04, ey - ery * 1.1, erx * 2.08, ery * 0.78);
      ctx.restore();
    } else if (isPersonalityWarm) {
      drawFourPointStar(ctx, ex - erx * 0.25, ey - ery * 0.16, erx * 0.12, 'rgba(255, 252, 242, 0.76)');
    }
  }

  /* ---------- 4. PROPORTIONALLY SCALED LIP-SYNC & MOOD MOUTH ---------- */
  if (!spec.isGoblinMasked && !spec.isTusked) {
    const mx = lx(lm.mouth.x);
    const my = ly(lm.mouth.y);
    const mw = drawW * lm.mouth.w;
    const strokeW = Math.max(1.0, mw * 0.044);

    const stampMouthConcealer = () => {
      if (cutout.mouthPatchCanvas && cutout.mouthPatchNormW > 0 && cutout.mouthPatchNormH > 0) {
        const pw = drawW * cutout.mouthPatchNormW;
        const ph = drawH * cutout.mouthPatchNormH;
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.drawImage(
          cutout.mouthPatchCanvas,
          mx - pw * 0.5,
          my - ph * cutout.mouthPatchAnchorY,
          pw,
          ph
        );
        ctx.restore();
      } else {
        const rx = mw * 0.56;
        const ry = mw * 0.24;
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1, Math.max(0.24, ry / Math.max(1, rx)));
        const maskGrad = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
        maskGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 1)`);
        maskGrad.addColorStop(0.72, `rgba(${cr}, ${cg}, ${cb}, 0.9)`);
        maskGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = maskGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawUnderLipTick = (offsetY: number, alpha = 0.34) => {
      ctx.save();
      ctx.strokeStyle = `rgba(54, 22, 28, ${alpha})`;
      ctx.lineWidth = Math.max(0.8, strokeW * 0.65);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.14, offsetY);
      ctx.quadraticCurveTo(mx, offsetY + mw * 0.032, mx + mw * 0.14, offsetY);
      ctx.stroke();
      ctx.restore();
    };

    if (speaking) {
      // Stamp opaque gradient-matched local concealer so resting smiles/teeth never ghost behind lip-sync
      stampMouthConcealer();

      const rawWave =
        0.5 +
        0.32 * Math.sin(timeSec * 18.2) +
        0.22 * Math.sin(timeSec * 29.7 + 1.1) +
        0.12 * Math.cos(timeSec * 41.3);
      const openAmt = Math.max(0, Math.min(1, rawWave));
      const roundMod = 0.5 + 0.5 * Math.sin(timeSec * 8.7 + 0.6);

      if (openAmt > 0.22) {
        // Anchor upper lip near native lip crease and drop lower jaw proportionally
        const halfW = mw * (0.40 + (1 - roundMod * 0.34) * 0.13);
        const dropH = Math.min(mw * 0.33, drawH * 0.0175) * (0.28 + openAmt * 0.72);
        const topY = my - mw * 0.032;
        const cornerY = my + mw * 0.012;
        const botY = topY + dropH * 0.94;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx - halfW, cornerY);
        ctx.quadraticCurveTo(mx, topY - dropH * 0.08, mx + halfW, cornerY);
        ctx.bezierCurveTo(
          mx + halfW * 0.82,
          botY,
          mx - halfW * 0.82,
          botY,
          mx - halfW,
          cornerY
        );
        ctx.closePath();

        ctx.fillStyle = spec.race === 'ashborn' ? '#3e0e1c' : '#4a1220';
        ctx.fill();

        // Clipped upper-teeth band flush to upper lip + warm curved tongue inside jaw
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(250, 242, 238, 0.94)';
        ctx.fillRect(mx - halfW - 1, topY - dropH * 0.18, halfW * 2 + 2, dropH * 0.42);
        ctx.fillStyle = 'rgba(218, 198, 198, 0.55)';
        ctx.fillRect(mx - halfW - 1, topY + dropH * 0.20, halfW * 2 + 2, Math.max(0.8, dropH * 0.06));

        if (openAmt > 0.44) {
          ctx.fillStyle = spec.race === 'ashborn' ? '#bd4c62' : '#d25e72';
          ctx.beginPath();
          ctx.ellipse(mx, topY + dropH * 0.76, halfW * 0.62, dropH * 0.32, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Crisp dark anime lip ink contour
        ctx.strokeStyle = 'rgba(30, 14, 22, 0.92)';
        ctx.lineWidth = strokeW;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();

        drawUnderLipTick(botY + mw * 0.045, lm.hasBeard ? 0.20 : 0.34);
      } else {
        // Brief closed/parted syllable frame between vowels
        ctx.save();
        ctx.strokeStyle = 'rgba(32, 16, 24, 0.90)';
        ctx.lineWidth = strokeW * 1.05;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx - mw * 0.44, my);
        ctx.quadraticCurveTo(mx, my + mw * 0.04, mx + mw * 0.44, my);
        ctx.stroke();
        ctx.restore();
        drawUnderLipTick(my + mw * 0.10, lm.hasBeard ? 0.18 : 0.28);
      }
    } else if (mood === 'angry' || mood === 'fierce' || mood === 'sad' || isGuarded) {
      stampMouthConcealer();
      ctx.save();
      ctx.strokeStyle = 'rgba(32, 16, 24, 0.92)';
      ctx.lineWidth = strokeW * 1.08;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'angry' || mood === 'fierce') {
        ctx.moveTo(mx - mw * 0.44, my + mw * 0.048);
        ctx.quadraticCurveTo(mx - mw * 0.04, my - mw * 0.048, mx + mw * 0.44, my + mw * 0.028);
      } else {
        ctx.moveTo(mx - mw * 0.40, my + mw * 0.045);
        ctx.quadraticCurveTo(mx, my - mw * 0.045, mx + mw * 0.40, my + mw * 0.045);
      }
      ctx.stroke();
      ctx.restore();
      drawUnderLipTick(my + mw * 0.11, lm.hasBeard ? 0.18 : 0.30);
    } else if (isFlirtyPose && spec.gender === 'female') {
      // Subtle glossy lower-lip shimmer preserving painted lips cleanly
      ctx.save();
      ctx.fillStyle = 'rgba(255, 226, 236, 0.44)';
      ctx.beginPath();
      ctx.ellipse(mx + mw * 0.05, my + mw * 0.072, mw * 0.11, mw * 0.036, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ---------- 5. EXPRESSIVE ANIME TEMPLE MOOD FX (NO CANVAS ADDON PROPS) ---------- */
  // Expressive anime temple marks
  const tx = lx(lm.templeMark.x);
  const ty = ly(lm.templeMark.y);
  if (mood === 'angry' || mood === 'fierce') {
    drawAnimeAngerVein(ctx, tx, ty, drawW * 0.0021, Math.sin(timeSec * 12));
  } else if (mood === 'shy') {
    const dropSlide = Math.sin(timeSec * 2.6) * drawH * 0.01;
    drawAnimeSweatdrop(ctx, tx, ty + dropSlide, drawW * 0.018);
  } else if (mood === 'startled') {
    ctx.save();
    ctx.strokeStyle = '#fff7c2';
    ctx.lineWidth = Math.max(1.8, drawW * 0.0055);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = -0.8 + i * 0.45;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(a) * drawW * 0.028, ty + Math.sin(a) * drawW * 0.028);
      ctx.lineTo(tx + Math.cos(a) * drawW * 0.068, ty + Math.sin(a) * drawW * 0.068);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end unified character transform

  /* ---------- 6. FLOATING MOOD, ROMANCE & ATMOSPHERE PARTICLES ---------- */
  if (isFlirtyPose) {
    const heartCount = poseHint === 'intimate' ? 5 : 4;
    for (let i = 0; i < heartCount; i++) {
      const p = (timeSec * 0.38 + i * 0.22) % 1;
      const hx = canvasW * (0.24 + ((i * 21) % 52) / 100) + Math.sin(timeSec * 2.4 + i) * 10;
      const hy = canvasH * (0.76 - p * 0.62);
      const alpha = Math.sin(p * Math.PI) * 0.88;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawAnimeHeart(
        ctx,
        hx,
        hy,
        7 + (i % 2) * 3,
        i % 2 === 0 ? '#ff7aa8' : '#ffb8d2',
        '#8c244b'
      );
      ctx.restore();
    }
  } else if (mood === 'happy' || mood === 'awestruck' || mood === 'warm' || poseHint === 'proud') {
    const count = mood === 'warm' ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const p = (timeSec * 0.45 + i * 0.23) % 1;
      const sx = canvasW * (0.24 + ((i * 19) % 52) / 100) + Math.sin(timeSec * 2 + i) * 6;
      const sy = canvasH * (0.72 - p * 0.56);
      const alpha = Math.sin(p * Math.PI) * (mood === 'warm' ? 0.65 : 0.92);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawFourPointStar(
        ctx,
        sx,
        sy,
        5 + (i % 3) * 2.4,
        mood === 'warm' ? '#ffe08a' : '#fff7b2',
        '#e89838'
      );
      ctx.restore();
    }
  }

  if (spec.auraKind === 'patron_solar' || spec.auraKind === 'forge_ember' || isDuelPose) {
    const col = isDuelPose ? '#ff594f' : spec.auraKind === 'patron_solar' ? '#ffd970' : '#ff8a3d';
    for (let i = 0; i < 6; i++) {
      const p = (timeSec * 0.42 + i * 0.17) % 1;
      const ex = canvasW * (0.18 + ((i * 23) % 64) / 100) + Math.sin(timeSec * 3 + i) * 8;
      const ey = canvasH * (0.94 - p * 0.84);
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.78;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (spec.auraKind === 'sylvan_petals') {
    for (let i = 0; i < 4; i++) {
      const p = (timeSec * 0.25 + i * 0.26) % 1;
      const px = canvasW * (0.14 + p * 0.72) + Math.sin(timeSec * 1.8 + i) * 10;
      const py = canvasH * (0.12 + p * 0.78);
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
      ctx.translate(px, py);
      ctx.rotate(timeSec + i);
      ctx.fillStyle = i % 2 === 0 ? '#a8f0b8' : '#dfb8ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (spec.auraKind === 'arcane_rune') {
    for (let i = 0; i < 5; i++) {
      const p = (timeSec * 0.34 + i * 0.21) % 1;
      const rx = canvasW * (0.2 + ((i * 17) % 60) / 100) + Math.cos(timeSec * 2 + i) * 7;
      const ry = canvasH * (0.86 - p * 0.7);
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.75;
      ctx.fillStyle = i % 2 === 0 ? '#b28bff' : '#6be8ff';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
      ctx.restore();
    }
  }
}

export interface HeroArmorShowcaseDrawOptions {
  cutout: CachedAnimeCutout;
  spec: AnimePortraitVariantSpec;
  armorClass: ArmorClassTier | 'unarmored';
  equippedChest: ArmorDef | null;
  equippedHelm: ArmorDef | null;
  equippedWeapon: WeaponDef | null;
  equippedOffhandWeapon?: WeaponDef | null;
  equippedShield: ShieldDef | null;
  timeSec: number;
  blinkAmount?: number;
}

function getMaterialHueColor(material: WeaponMaterial | undefined, fallback = '#aeb8c9'): string {
  switch (material) {
    case 'wood':
      return '#9b6a3e';
    case 'iron':
      return '#b8c4d4';
    case 'runesteel':
      return '#7ab8ff';
    case 'blightbone':
      return '#dfd3bc';
    default:
      return fallback;
  }
}

function drawAnimeBackWeapon(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  drawH: number,
  angle: number,
  weapon: WeaponDef
) {
  const wKind = weapon.kind;
  const bladeCol = getMaterialHueColor(weapon.material, '#d5e0f0');
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 8;

  if (wKind === 'bow' || wKind === 'crossbow') {
    ctx.strokeStyle = '#1b1414';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-18, 0, drawH * 0.22, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = bladeCol;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#e5dec8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-18 + Math.cos(-1.1) * drawH * 0.22, Math.sin(-1.1) * drawH * 0.22);
    ctx.lineTo(-18 + Math.cos(1.1) * drawH * 0.22, Math.sin(1.1) * drawH * 0.22);
    ctx.stroke();
  } else if (wKind === 'staff') {
    ctx.fillStyle = '#5e3b24';
    ctx.strokeStyle = '#1a1210';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-4, -drawH * 0.34, 8, drawH * 0.58);
    ctx.strokeRect(-4, -drawH * 0.34, 8, drawH * 0.58);
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.36, 12, 0, Math.PI * 2);
    const orbGrad = ctx.createRadialGradient(-3, -drawH * 0.37, 2, 0, -drawH * 0.36, 12);
    orbGrad.addColorStop(0, '#ffffff');
    orbGrad.addColorStop(0.5, weapon.material === 'blightbone' ? '#e88cff' : '#6fe3ff');
    orbGrad.addColorStop(1, weapon.material === 'blightbone' ? '#70208c' : '#1b5f9e');
    ctx.fillStyle = orbGrad;
    ctx.fill();
    ctx.stroke();
  } else if (wKind === 'dagger' || wKind === 'knuckles') {
    const bh = drawH * 0.24;
    const g = ctx.createLinearGradient(-7, 0, 7, 0);
    g.addColorStop(0, '#4d586b');
    g.addColorStop(0.45, bladeCol);
    g.addColorStop(0.8, '#ffffff');
    g.addColorStop(1, '#586478');
    ctx.beginPath();
    ctx.moveTo(0, -bh - 10);
    ctx.lineTo(7, -bh + 10);
    ctx.lineTo(6, 0);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-7, -bh + 10);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.fillStyle = '#d4a64e';
    ctx.fillRect(-11, -3, 22, 6);
    ctx.strokeRect(-11, -3, 22, 6);
  } else {
    const isHeavyWeapon = weapon.twoHanded || wKind === 'axe' || wKind === 'mace' || wKind === 'spear';
    const bw = isHeavyWeapon ? 12 : 8.5;
    const bh = drawH * (weapon.twoHanded || wKind === 'spear' ? 0.42 : 0.35);
    const g = ctx.createLinearGradient(-bw, 0, bw, 0);
    g.addColorStop(0, '#505b6d');
    g.addColorStop(0.45, bladeCol);
    g.addColorStop(0.65, '#f6faff');
    g.addColorStop(1, '#4b5668');
    ctx.beginPath();
    ctx.moveTo(0, -bh - 16);
    ctx.lineTo(bw, -bh + 12);
    ctx.lineTo(bw, 0);
    ctx.lineTo(-bw, 0);
    ctx.lineTo(-bw, -bh + 12);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -bh - 8);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = '#d4a64e';
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 2;
    ctx.fillRect(-bw - 7, -4, (bw + 7) * 2, 7);
    ctx.strokeRect(-bw - 7, -4, (bw + 7) * 2, 7);
  }
  ctx.restore();
}

/**
 * Renders the player hero's anime character showcase with clean cel-shaded
 * back weapons, heraldic shield, class armor aura, filigree crown/circlet,
 * collar clasp, and live natural blinking.
 */
export function renderAnimeHeroArmorShowcase(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  opts: HeroArmorShowcaseDrawOptions
) {
  const {
    cutout,
    spec,
    armorClass,
    equippedChest,
    equippedHelm,
    equippedWeapon,
    equippedOffhandWeapon,
    equippedShield,
    timeSec,
    blinkAmount = 0,
  } = opts;
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Studio fantasy backdrop aura colored by equipped armor class
  const auraCol =
    armorClass === 'plate' || armorClass === 'heavy'
      ? 'rgba(130, 175, 235, 0.28)'
      : armorClass === 'cloth'
        ? 'rgba(164, 108, 255, 0.30)'
        : armorClass === 'medium' || armorClass === 'light'
          ? 'rgba(232, 168, 86, 0.26)'
          : 'rgba(110, 210, 148, 0.22)';
  const bgGrad = ctx.createRadialGradient(
    canvasW * 0.5,
    canvasH * 0.42,
    14,
    canvasW * 0.5,
    canvasH * 0.45,
    canvasH * 0.54
  );
  bgGrad.addColorStop(0, auraCol);
  bgGrad.addColorStop(1, 'rgba(8, 12, 22, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const imgW = cutout.canvas.width;
  const imgH = cutout.canvas.height;
  if (imgW === 0 || imgH === 0) return;

  const lm = spec.landmarks;
  const scale = (canvasH * lm.frameScale) / imgH;
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (canvasW - drawW) * 0.5;
  const drawY = canvasH * lm.headMarginTop;
  const headCenterX = (lm.leftEye.x + lm.rightEye.x) * 0.5;
  const shoulderY = drawY + drawH * Math.min(0.68, lm.mouth.y + 0.19);
  const crownY = drawY + drawH * Math.max(0.14, lm.foreheadTopY - 0.035);
  const breath = Math.sin(timeSec * 2.1) * 1.8;

  ctx.save();
  ctx.translate(0, breath);

  // Back-shoulder Main Hand & Offhand Weapons
  if (equippedWeapon) {
    drawAnimeBackWeapon(
      ctx,
      drawX + drawW * (headCenterX + 0.21),
      drawY + drawH * (lm.mouth.y + 0.08),
      drawH,
      0.46,
      equippedWeapon
    );
  }
  if (equippedOffhandWeapon && !equippedShield) {
    drawAnimeBackWeapon(
      ctx,
      drawX + drawW * (headCenterX - 0.21),
      drawY + drawH * (lm.mouth.y + 0.08),
      drawH,
      -0.46,
      equippedOffhandWeapon
    );
  }

  // Hero Base Cutout
  ctx.save();
  ctx.shadowColor =
    armorClass === 'plate' || armorClass === 'heavy'
      ? 'rgba(110, 165, 240, 0.45)'
      : armorClass === 'cloth'
        ? 'rgba(164, 108, 255, 0.42)'
        : 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 16;
  ctx.drawImage(cutout.canvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Live hero blinking synchronized to exact calibrated eye landmarks and scale
  if (blinkAmount > 0.16) {
    const [lr, lg, lb] = cutout.sampledLidRgb;
    const skinLid = `rgb(${lr}, ${lg}, ${lb})`;
    const skinLidShade = `rgb(${Math.round(lr * 0.87)}, ${Math.round(lg * 0.81)}, ${Math.round(lb * 0.79)})`;
    for (const eye of [lm.leftEye, lm.rightEye]) {
      const ex = drawX + eye.x * drawW;
      const ey = drawY + eye.y * drawH;
      const erx = drawW * eye.rx;
      const ery = drawH * eye.ry;
      const lashWidth = Math.max(1.4, Math.min(erx * 0.17, ery * 0.44 + drawW * 0.0024));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 1.09, ery * 1.24, 0, 0, Math.PI * 2);
      ctx.clip();
      const clipTop = ey - ery * 1.26;
      const curtainBottom = clipTop + blinkAmount * (ery * 2.52);
      const lidGrad = ctx.createLinearGradient(ex, clipTop, ex, curtainBottom + 1.5);
      lidGrad.addColorStop(0, skinLidShade);
      lidGrad.addColorStop(1, skinLid);
      ctx.globalAlpha = blinkAmount >= 0.72 ? 1 : Math.min(1, 0.8 + blinkAmount * 0.25);
      ctx.fillStyle = lidGrad;
      ctx.fillRect(ex - erx * 1.18, clipTop - 1, erx * 2.36, curtainBottom - clipTop + 2);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#18111c';
      ctx.lineWidth = lashWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const lineY = Math.min(ey + ery * 0.5, curtainBottom - 1.2);
      const dip = blinkAmount * ery * 0.3;
      ctx.moveTo(ex - erx * 0.88, lineY - dip * 0.42);
      ctx.quadraticCurveTo(ex, lineY + dip * 0.52, ex + erx * 0.88, lineY - dip * 0.42);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Keep equipped back weapons and offhand shield in showcase without chest/brow wireframe pins

  // Equipped Heraldic Shield peeking cleanly at offhand left edge
  if (equippedShield) {
    const shCol = getMaterialHueColor(equippedShield.material, '#4a6b94');
    const shX = drawX + drawW * Math.max(0.15, headCenterX - 0.30);
    const shY = shoulderY + drawH * 0.13;
    ctx.save();
    ctx.translate(shX, shY);
    ctx.rotate(-0.14);
    const shGrad = ctx.createLinearGradient(-24, -30, 24, 34);
    shGrad.addColorStop(0, shCol);
    shGrad.addColorStop(1, '#263245');
    ctx.beginPath();
    ctx.moveTo(-24, -32);
    ctx.lineTo(24, -32);
    ctx.lineTo(22, 11);
    ctx.quadraticCurveTo(0, 42, 0, 42);
    ctx.quadraticCurveTo(0, 42, -22, 11);
    ctx.closePath();
    ctx.fillStyle = shGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#d8b35e';
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#18141e';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c468';
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

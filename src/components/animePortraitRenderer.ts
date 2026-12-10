import type { AnimePortraitVariantSpec } from '../engine/animePortraitSpecs';
import type { PortraitMood } from '../engine/hdPortraits';
import type { ArmorClassTier, ArmorDef, ShieldDef, WeaponDef, WeaponMaterial } from '../types/game';

export interface CachedAnimeCutout {
  canvas: HTMLCanvasElement;
  sampledLidRgb: readonly [number, number, number];
  sampledChinRgb: readonly [number, number, number];
}

const cutoutVariantCache = new Map<string, CachedAnimeCutout>();
const MAX_CACHED_VARIANTS = 64;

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

function isHueInRange(h: number, range: readonly [number, number]): boolean {
  const [minD, maxD] = range;
  if (minD <= maxD) return h >= minD && h <= maxD;
  return h >= minD || h <= maxD;
}

function sampleRegionRgb(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  nx: number,
  ny: number,
  fallback: readonly [number, number, number]
): readonly [number, number, number] {
  const cx = Math.round(nx * w);
  const cy = Math.round(ny * h);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const px = cx + dx;
      const py = cy + dy;
      if (px < 0 || px >= w || py < 0 || py >= h) continue;
      const p = (py * w + px) * 4;
      if (data[p + 3] < 200) continue;
      const luma = (data[p] + data[p + 1] + data[p + 2]) / 3;
      // Exclude dark ink lines and pure white highlights
      if (luma < 75 || luma > 246) continue;
      rSum += data[p];
      gSum += data[p + 1];
      bSum += data[p + 2];
      count++;
    }
  }
  if (count === 0) return fallback;
  return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
}

/**
 * Flood-fills both perimeter studio #FFFFFF AND enclosed exterior pure-white background pockets
 * (e.g. inside curved horns, ahoge loops, and hair-to-arm gaps) while protecting interior white
 * clothing, eye whites, scars, and tusks via calibrated normalized masks.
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
    return { canvas, sampledLidRgb: spec.landmarks.skinRgb, sampledChinRgb: spec.landmarks.skinRgb };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imgData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imgData.data;
  const total = targetW * targetH;

  // Sample exact local skin colors before any outfit processing
  const sampledLidRgb = sampleRegionRgb(
    data,
    targetW,
    targetH,
    (spec.landmarks.leftEye.x + spec.landmarks.rightEye.x) * 0.5,
    spec.landmarks.leftEye.y - spec.landmarks.leftEye.ry * 0.3,
    spec.landmarks.skinRgb
  );
  const sampledChinRgb = sampleRegionRgb(
    data,
    targetW,
    targetH,
    spec.landmarks.mouth.x,
    spec.landmarks.mouth.y + 0.02,
    spec.landmarks.skinRgb
  );

  // 1. Exterior BFS Flood-Fill from perimeter pixels matching flat studio white
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgWhite = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    return min >= 224 && max - min <= 28;
  };

  const tryEnqueue = (idx: number) => {
    if (!visited[idx] && isBgWhite(idx)) {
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

  // 2. Clean enclosed flat-white exterior pockets (e.g., horn loops, hair-arm gaps) outside protected garment/eye masks
  const isProtected = (nx: number, ny: number): boolean => {
    for (const box of spec.landmarks.protectedWhiteBoxes) {
      if (nx >= box.xMin && nx <= box.xMax && ny >= box.yMin && ny <= box.yMax) {
        return true;
      }
    }
    return false;
  };

  const isPureFlatWhite = (idx: number): boolean => {
    const p = idx * 4;
    if (data[p + 3] === 0) return false;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    return min >= 242 && max - min <= 14;
  };

  const pocketVisited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  for (let y = 1; y < targetH - 1; y++) {
    const ny = y / targetH;
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (pocketVisited[idx] || !isPureFlatWhite(idx)) continue;
      const nx = x / targetW;
      if (isProtected(nx, ny)) continue;

      let cHead = 0;
      let cTail = 0;
      let touchesProtected = false;
      pocketVisited[idx] = 1;
      compQueue[cTail++] = idx;

      while (cHead < cTail) {
        const cur = compQueue[cHead++];
        const cx = cur % targetW;
        const cy = (cur - cx) / targetW;
        if (isProtected(cx / targetW, cy / targetH)) {
          touchesProtected = true;
        }
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx + 1 < targetW ? cur + 1 : -1,
          cy > 0 ? cur - targetW : -1,
          cy + 1 < targetH ? cur + targetW : -1,
        ];
        for (const nIdx of neighbors) {
          if (nIdx >= 0 && !pocketVisited[nIdx] && isPureFlatWhite(nIdx)) {
            pocketVisited[nIdx] = 1;
            compQueue[cTail++] = nIdx;
          }
        }
      }

      if (!touchesProtected && cTail >= 22) {
        for (let i = 0; i < cTail; i++) {
          data[compQueue[i] * 4 + 3] = 0;
        }
      }
    }
  }

  // 3. Soft 1px anti-halo edge feathering + dark lineart fringe decontamination
  const origAlpha = new Uint8Array(total);
  for (let i = 0; i < total; i++) origAlpha[i] = data[i * 4 + 3];

  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const idx = y * targetW + x;
      if (origAlpha[idx] === 0) continue;
      const borderTouched =
        origAlpha[idx - 1] === 0 ||
        origAlpha[idx + 1] === 0 ||
        origAlpha[idx - targetW] === 0 ||
        origAlpha[idx + targetW] === 0;
      if (!borderTouched) continue;

      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const luma = (r + g + b) / 3;
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (luma > 165 && spread < 36) {
        const keep = Math.max(0.06, (238 - luma) / 76);
        data[p + 3] = Math.round(255 * keep);
        data[p] = Math.round(r * 0.62);
        data[p + 1] = Math.round(g * 0.62);
        data[p + 2] = Math.round(b * 0.62);
      } else if (luma > 120) {
        data[p + 3] = 215;
      }
    }
  }

  // 4. Selective outfit color tinting strictly below head/eyes (never shifts eye color or face)
  const hueRange = spec.landmarks.outfitHueRange;
  if (spec.outfitHueShiftDeg !== 0 && hueRange) {
    const minSat = spec.landmarks.outfitMinSat;
    const minY = Math.round(spec.landmarks.outfitShiftMinY * targetH);
    const shift = spec.outfitHueShiftDeg;
    for (let y = minY; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const [h, s, l] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
        if (s >= minSat && l > 0.1 && l < 0.88 && isHueInRange(h, hueRange)) {
          const [nr, ng, nb] = hslToRgb(h + shift, s, l);
          data[p] = nr;
          data[p + 1] = ng;
          data[p + 2] = nb;
        }
      }
    }
  }

  // 5. Per-NPC Hair Color Variation (strictly outside central face/eye oval)
  const faceCenterX = (spec.landmarks.leftEye.x + spec.landmarks.rightEye.x) * 0.5;
  const faceMidY = (spec.landmarks.leftEye.y + spec.landmarks.mouth.y) * 0.5;
  const hairHueRange = spec.landmarks.hairHueRange;
  const hairGrayBand = spec.landmarks.hairGrayBand;

  if (spec.hairHueShiftDeg !== 0 && hairHueRange) {
    const maxY = Math.round((spec.landmarks.hairMaxY ?? 0.52) * targetH);
    const minSat = spec.landmarks.hairMinSat ?? 0.36;
    const shift = spec.hairHueShiftDeg;
    for (let y = 0; y < maxY; y++) {
      const ny = y / targetH;
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const nx = x / targetW;
        const dx = (nx - faceCenterX) / 0.125;
        const dy = (ny - faceMidY) / 0.11;
        if (dx * dx + dy * dy < 1 && ny > spec.landmarks.foreheadTopY + 0.02) continue;
        const [h, s, l] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
        if (s >= minSat && l > 0.12 && l < 0.88 && isHueInRange(h, hairHueRange)) {
          const [nr, ng, nb] = hslToRgb(h + shift, Math.min(0.86, s * 0.96), l);
          data[p] = nr;
          data[p + 1] = ng;
          data[p + 2] = nb;
        }
      }
    }
  } else if (spec.hairTintHueDeg >= 0 && hairGrayBand) {
    const maxY = Math.round(hairGrayBand.yMax * targetH);
    for (let y = 0; y < maxY; y++) {
      const ny = y / targetH;
      for (let x = 0; x < targetW; x++) {
        const p = (y * targetW + x) * 4;
        if (data[p + 3] < 40) continue;
        const nx = x / targetW;
        const dx = (nx - faceCenterX) / 0.145;
        const dy = (ny - faceMidY) / 0.12;
        if (dx * dx + dy * dy < 1 && ny > spec.landmarks.foreheadTopY + 0.01) continue;
        const luma = (data[p] + data[p + 1] + data[p + 2]) / 3;
        if (luma < hairGrayBand.lMin || luma > hairGrayBand.lMax) continue;
        const [, s, l] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
        if (s <= hairGrayBand.satMax) {
          const [nr, ng, nb] = hslToRgb(spec.hairTintHueDeg, 0.34, Math.min(0.88, l));
          data[p] = nr;
          data[p + 1] = ng;
          data[p + 2] = nb;
        }
      }
    }
  }

  // 6. Per-NPC Iris Color Tinting strictly inside calibrated left/right eye bounds (never touches sclera or ink)
  if (spec.eyeIrisHueDeg >= 0) {
    for (const eye of [spec.landmarks.leftEye, spec.landmarks.rightEye]) {
      const cx = eye.x * targetW;
      const cy = eye.y * targetH;
      const rx = eye.rx * targetW * 0.78;
      const ry = eye.ry * targetH * 0.85;
      const x0 = Math.max(0, Math.floor(cx - rx));
      const x1 = Math.min(targetW - 1, Math.ceil(cx + rx));
      const y0 = Math.max(0, Math.floor(cy - ry));
      const y1 = Math.min(targetH - 1, Math.ceil(cy + ry));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const ex = (x - cx) / rx;
          const ey = (y - cy) / ry;
          if (ex * ex + ey * ey > 1) continue;
          const p = (y * targetW + x) * 4;
          if (data[p + 3] < 120) continue;
          const [, s, l] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
          // Skip crisp black pupil/lash lines and white sclera highlights
          if (l < 0.16 || l > 0.78) continue;
          if (s < 0.16 && l > 0.62) continue;
          const [nr, ng, nb] = hslToRgb(spec.eyeIrisHueDeg, Math.max(0.48, Math.min(0.85, s + 0.25)), l);
          data[p] = nr;
          data[p + 1] = ng;
          data[p + 2] = nb;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const result: CachedAnimeCutout = { canvas, sampledLidRgb, sampledChinRgb };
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
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#24121a';
    ctx.stroke();
    ctx.lineWidth = 2.6;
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
  ctx.lineWidth = 1.6;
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
}

export function renderAnimePortraitFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  opts: RenderAnimePortraitOptions
) {
  const { cutout, spec, mood, blinkAmount, timeSec, speaking, crimsonTint } = opts;
  const lm = spec.landmarks;
  ctx.clearRect(0, 0, canvasW, canvasH);

  const imgW = cutout.canvas.width;
  const imgH = cutout.canvas.height;
  if (imgW === 0 || imgH === 0) return;

  const scale = (canvasH * lm.frameScale) / imgH;
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (canvasW - drawW) * 0.5;
  const drawY = canvasH * lm.headMarginTop;

  const breath = Math.sin(timeSec * 2.15) * 2.2;
  const swayX = Math.sin(timeSec * 1.05) * 1.3;
  const angryShakeX =
    mood === 'angry' || mood === 'fierce' ? Math.sin(timeSec * 28) * 1.1 : 0;
  const speakBounceY = speaking ? Math.abs(Math.sin(timeSec * 11)) * -1.4 : 0;
  const startledBounceY = mood === 'startled' ? Math.sin(timeSec * 14) * -2.2 : 0;
  const scalePulse = speaking ? 1.012 : 1 + Math.sin(timeSec * 2.15) * 0.004;

  // Ambient aura behind character cutout
  ctx.save();
  const auraCenterX = canvasW * 0.5;
  const auraCenterY = canvasH * 0.44;
  if (spec.auraKind === 'patron_solar') {
    const haloGrad = ctx.createRadialGradient(auraCenterX, auraCenterY * 0.72, 16, auraCenterX, auraCenterY * 0.72, canvasH * 0.48);
    haloGrad.addColorStop(0, 'rgba(255, 224, 120, 0.54)');
    haloGrad.addColorStop(0.5, 'rgba(255, 145, 45, 0.24)');
    haloGrad.addColorStop(1, 'rgba(255, 110, 20, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.translate(auraCenterX, canvasH * 0.34);
    ctx.rotate(timeSec * 0.18);
    ctx.strokeStyle = 'rgba(255, 214, 102, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, canvasH * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, canvasH * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (spec.auraKind !== 'none' || crimsonTint) {
    const tintCol =
      crimsonTint || mood === 'angry' || mood === 'fierce'
        ? 'rgba(220, 48, 56, 0.22)'
        : spec.auraKind === 'arcane_rune'
          ? 'rgba(154, 108, 255, 0.2)'
          : spec.auraKind === 'sylvan_petals'
            ? 'rgba(128, 224, 152, 0.16)'
            : 'rgba(255, 178, 92, 0.18)';
    const g = ctx.createRadialGradient(auraCenterX, auraCenterY, 20, auraCenterX, auraCenterY, canvasH * 0.52);
    g.addColorStop(0, tintCol);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }
  ctx.restore();

  // Unified transform matrix matching cutout + facial expression rig 1:1
  ctx.save();
  ctx.translate(
    canvasW * 0.5 + swayX + angryShakeX,
    canvasH + breath + speakBounceY + startledBounceY
  );
  ctx.scale(scalePulse, scalePulse);
  ctx.translate(-canvasW * 0.5, -canvasH);

  ctx.save();
  ctx.shadowColor =
    mood === 'angry' || mood === 'fierce' || crimsonTint
      ? 'rgba(210, 40, 50, 0.65)'
      : 'rgba(0, 0, 0, 0.68)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(cutout.canvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  const lx = (nx: number) => drawX + nx * drawW;
  const ly = (ny: number) => drawY + ny * drawH;
  const [lr, lg, lb] = cutout.sampledLidRgb;
  const [cr, cg, cb] = cutout.sampledChinRgb;
  const skinLid = `rgb(${lr}, ${lg}, ${lb})`;
  const skinLidShade = `rgb(${Math.round(lr * 0.86)}, ${Math.round(lg * 0.8)}, ${Math.round(lb * 0.78)})`;
  const skinChin = `rgb(${cr}, ${cg}, ${cb})`;

  /* ---------- 1. CHEEK BLUSH ---------- */
  if ((mood === 'shy' || mood === 'warm' || mood === 'happy' || mood === 'awestruck') && !spec.isTusked) {
    const intensity = mood === 'shy' ? 0.5 : mood === 'happy' ? 0.34 : 0.22;
    for (const cheek of [lm.leftCheek, lm.rightCheek]) {
      const cx = lx(cheek.x);
      const cy = ly(cheek.y);
      const rx = drawW * 0.045;
      const ry = drawH * 0.017;
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
      grad.addColorStop(0, `rgba(246, 98, 128, ${intensity})`);
      grad.addColorStop(1, 'rgba(246, 98, 128, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (mood === 'shy' || mood === 'happy') {
        ctx.save();
        ctx.strokeStyle = `rgba(232, 72, 108, ${mood === 'shy' ? 0.72 : 0.44})`;
        ctx.lineWidth = Math.max(1.2, drawW * 0.004);
        ctx.lineCap = 'round';
        for (const ox of [-0.013, 0, 0.013]) {
          const hx = cx + ox * drawW;
          ctx.beginPath();
          ctx.moveTo(hx - drawW * 0.0055, cy + drawH * 0.0075);
          ctx.lineTo(hx + drawW * 0.0055, cy - drawH * 0.0075);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  /* ---------- 2. FOREHEAD GLOOM / FIERCE SHADOW ---------- */
  const faceW = drawW * 0.24;
  const faceX = lx((lm.leftEye.x + lm.rightEye.x) * 0.5);
  const topY = ly(lm.foreheadTopY);
  if (mood === 'sad' || mood === 'wary') {
    const gloomGrad = ctx.createLinearGradient(0, topY - drawH * 0.04, 0, ly(lm.leftEye.y + 0.025));
    gloomGrad.addColorStop(0, 'rgba(18, 28, 62, 0.52)');
    gloomGrad.addColorStop(0.65, 'rgba(24, 38, 80, 0.24)');
    gloomGrad.addColorStop(1, 'rgba(24, 38, 80, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(faceX, topY + drawH * 0.03, faceW * 0.52, drawH * 0.075, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = gloomGrad;
    ctx.fillRect(faceX - faceW, topY - drawH * 0.06, faceW * 2, drawH * 0.16);
    ctx.strokeStyle = 'rgba(22, 34, 72, 0.4)';
    ctx.lineWidth = Math.max(1.1, drawW * 0.0032);
    for (let i = -3; i <= 3; i++) {
      const gx = faceX + i * drawW * 0.025;
      ctx.beginPath();
      ctx.moveTo(gx, topY - drawH * 0.03);
      ctx.lineTo(gx, topY + drawH * 0.052);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mood === 'angry' || mood === 'fierce') {
    const furyGrad = ctx.createLinearGradient(0, topY, 0, ly(lm.leftEye.y + 0.015));
    furyGrad.addColorStop(0, 'rgba(62, 12, 20, 0.34)');
    furyGrad.addColorStop(1, 'rgba(62, 12, 20, 0)');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(faceX, topY + drawH * 0.03, faceW * 0.5, drawH * 0.068, 0, 0, Math.PI * 2);
    ctx.fillStyle = furyGrad;
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 3. BLINKING & EYE EXPRESSIONS ---------- */
  const joyBlink = mood === 'happy' && !spec.isTusked && Math.sin(timeSec * 1.9) > 0.72;
  const closeAmt = joyBlink ? 1 : blinkAmount;

  for (const [eye, side] of [
    [lm.leftEye, -1],
    [lm.rightEye, 1],
  ] as const) {
    const ex = lx(eye.x);
    const ey = ly(eye.y);
    const erx = drawW * eye.rx;
    const ery = drawH * eye.ry;

    if (closeAmt > 0.22) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, ey, erx * 0.98, ery * 1.05, 0, 0, Math.PI * 2);
      const lidGrad = ctx.createLinearGradient(ex, ey - ery, ex, ey + ery);
      lidGrad.addColorStop(0, skinLidShade);
      lidGrad.addColorStop(0.55, skinLid);
      lidGrad.addColorStop(1, skinLid);
      ctx.fillStyle = lidGrad;
      ctx.fill();

      ctx.strokeStyle = '#1b141e';
      ctx.lineWidth = Math.max(2, drawW * 0.0075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (joyBlink) {
        ctx.moveTo(ex - erx * 0.88, ey + ery * 0.14);
        ctx.quadraticCurveTo(ex, ey - ery * 0.7, ex + erx * 0.88, ey + ery * 0.14);
      } else {
        const drop = closeAmt * ery * 0.42;
        ctx.moveTo(ex - erx * 0.9, ey);
        ctx.quadraticCurveTo(ex, ey + drop, ex + erx * 0.9, ey);
      }
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'angry' || mood === 'fierce') {
      ctx.save();
      ctx.strokeStyle = '#1d131a';
      ctx.lineWidth = Math.max(2.1, drawW * 0.0075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * erx * 0.98, ey - ery * 1.65);
      ctx.lineTo(ex + side * erx * 0.9, ey - ery * 1.1);
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'sad' || mood === 'wary') {
      ctx.save();
      ctx.strokeStyle = '#1d1624';
      ctx.lineWidth = Math.max(1.8, drawW * 0.006);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * erx * 0.85, ey - ery * 1.25);
      ctx.lineTo(ex + side * erx * 0.85, ey - ery * 1.68);
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'awestruck' || mood === 'startled') {
      drawFourPointStar(ctx, ex - erx * 0.34, ey - ery * 0.34, drawW * 0.014, '#ffffff');
    }
  }

  /* ---------- 4. SPEAKING LIP-SYNC & MOOD MOUTH ---------- */
  if (!spec.isGoblinMasked && !spec.isTusked) {
    const mx = lx(lm.mouth.x);
    const my = ly(lm.mouth.y);
    const mw = drawW * lm.mouth.w;
    const lipOsc = speaking ? Math.max(0, Math.sin(timeSec * 22)) : 0;

    if (speaking && lipOsc > 0.25) {
      const mh = Math.max(3, drawH * 0.02 * lipOsc);
      ctx.save();
      ctx.fillStyle = skinChin;
      ctx.beginPath();
      ctx.ellipse(mx, my, mw * 0.56, mh * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.45, my - mh * 0.2);
      ctx.quadraticCurveTo(mx, my - mh * 0.52, mx + mw * 0.45, my - mh * 0.2);
      ctx.quadraticCurveTo(mx, my + mh * 1.1, mx - mw * 0.45, my - mh * 0.2);
      ctx.closePath();
      ctx.fillStyle = '#5a1724';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#e06d7c';
      ctx.beginPath();
      ctx.ellipse(mx, my + mh * 0.62, mw * 0.32, mh * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9f5';
      ctx.fillRect(mx - mw * 0.32, my - mh * 0.52, mw * 0.64, mh * 0.34);
      ctx.restore();

      ctx.strokeStyle = '#24141c';
      ctx.lineWidth = Math.max(1.3, drawW * 0.004);
      ctx.stroke();
      ctx.restore();
    } else if (mood === 'angry' || mood === 'fierce' || mood === 'sad') {
      ctx.save();
      ctx.fillStyle = skinChin;
      ctx.beginPath();
      ctx.ellipse(mx, my, mw * 0.6, drawH * 0.01, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#24141c';
      ctx.lineWidth = Math.max(1.5, drawW * 0.0046);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - mw * 0.4, my + drawH * 0.004);
      ctx.quadraticCurveTo(mx, my - drawH * 0.006, mx + mw * 0.4, my + drawH * 0.004);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------- 5. BESPOKE ANIME FACE MARKS, EYEWEAR, HEADGEAR & EXPRESSION OVERLAYS ---------- */
  const headCenterX = lx((lm.leftEye.x + lm.rightEye.x) * 0.5);
  const browY = ly(lm.foreheadTopY);

  // Face marks (scars, soot, rune, freckles)
  if (spec.faceMark === 'cheek_scar' || spec.faceMark === 'brow_scar') {
    const sx = spec.faceMark === 'cheek_scar' ? lx(lm.rightCheek.x) : lx(lm.leftEye.x - lm.leftEye.rx * 0.3);
    const sy = spec.faceMark === 'cheek_scar' ? ly(lm.rightCheek.y) : ly(lm.leftEye.y - lm.leftEye.ry * 1.4);
    ctx.save();
    ctx.strokeStyle = '#993a47';
    ctx.lineWidth = Math.max(1.8, drawW * 0.0052);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - drawW * 0.022, sy - drawH * 0.015);
    ctx.lineTo(sx + drawW * 0.02, sy + drawH * 0.018);
    ctx.stroke();
    ctx.strokeStyle = '#ffd5d8';
    ctx.lineWidth = Math.max(0.8, drawW * 0.002);
    ctx.beginPath();
    ctx.moveTo(sx - drawW * 0.02, sy - drawH * 0.012);
    ctx.lineTo(sx + drawW * 0.018, sy + drawH * 0.016);
    ctx.stroke();
    ctx.restore();
  } else if (spec.faceMark === 'soot_smudge' || spec.faceMark === 'flour_dust') {
    const fx = lx(lm.leftCheek.x);
    const fy = ly(lm.leftCheek.y);
    ctx.save();
    ctx.fillStyle = spec.faceMark === 'soot_smudge' ? 'rgba(34, 30, 32, 0.36)' : 'rgba(255, 248, 232, 0.45)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, drawW * 0.032, drawH * 0.01, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(fx + drawW * 0.018, fy + drawH * 0.008, drawW * 0.018, drawH * 0.006, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (spec.faceMark === 'rune_mark') {
    const rx = headCenterX;
    const ry = browY + drawH * 0.015;
    ctx.save();
    ctx.fillStyle = spec.race === 'ashborn' ? '#ff644a' : '#85e6ff';
    ctx.strokeStyle = '#24121c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, ry - drawH * 0.014);
    ctx.lineTo(rx + drawW * 0.012, ry);
    ctx.lineTo(rx, ry + drawH * 0.014);
    ctx.lineTo(rx - drawW * 0.012, ry);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (spec.faceMark === 'freckles') {
    ctx.save();
    ctx.fillStyle = 'rgba(176, 98, 72, 0.55)';
    for (const ck of [lm.leftCheek, lm.rightCheek]) {
      const fx = lx(ck.x);
      const fy = ly(ck.y);
      for (const [ox, oy] of [[-0.014, -0.003], [0, 0.003], [0.014, -0.002]]) {
        ctx.beginPath();
        ctx.arc(fx + ox * drawW, fy + oy * drawH, Math.max(1.2, drawW * 0.0032), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Eyewear (brass spectacles, monocle, eyepatch)
  if (spec.eyewear === 'brass_spectacles') {
    const lex = lx(lm.leftEye.x);
    const ley = ly(lm.leftEye.y);
    const rex = lx(lm.rightEye.x);
    const rey = ly(lm.rightEye.y);
    const grx = drawW * lm.leftEye.rx * 1.18;
    const gry = drawH * lm.leftEye.ry * 1.48;
    ctx.save();
    ctx.strokeStyle = '#d9ae52';
    ctx.lineWidth = Math.max(1.7, drawW * 0.0048);
    ctx.fillStyle = 'rgba(210, 236, 255, 0.14)';
    for (const [ex, ey] of [[lex, ley], [rex, rey]]) {
      ctx.beginPath();
      ctx.ellipse(ex, ey, grx, gry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = Math.max(1.1, drawW * 0.0028);
      ctx.beginPath();
      ctx.moveTo(ex - grx * 0.55, ey - gry * 0.35);
      ctx.lineTo(ex - grx * 0.1, ey - gry * 0.65);
      ctx.stroke();
      ctx.strokeStyle = '#d9ae52';
      ctx.lineWidth = Math.max(1.7, drawW * 0.0048);
    }
    // Bridge
    ctx.beginPath();
    ctx.moveTo(lex + grx, ley);
    ctx.quadraticCurveTo(headCenterX, ley - gry * 0.25, rex - grx, rey);
    ctx.stroke();
    ctx.restore();
  } else if (spec.eyewear === 'monocle') {
    const rex = lx(lm.rightEye.x);
    const rey = ly(lm.rightEye.y);
    const grx = drawW * lm.rightEye.rx * 1.2;
    const gry = drawH * lm.rightEye.ry * 1.5;
    ctx.save();
    ctx.strokeStyle = '#e4ba59';
    ctx.lineWidth = Math.max(1.9, drawW * 0.0052);
    ctx.fillStyle = 'rgba(220, 244, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(rex, rey, grx, gry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rex + grx * 0.9, rey + gry * 0.4);
    ctx.quadraticCurveTo(rex + grx * 1.25, rey + drawH * 0.09, rex + grx * 0.6, rey + drawH * 0.15);
    ctx.lineWidth = Math.max(1.2, drawW * 0.003);
    ctx.stroke();
    ctx.restore();
  } else if (spec.eyewear === 'eyepatch') {
    const lex = lx(lm.leftEye.x);
    const ley = ly(lm.leftEye.y);
    ctx.save();
    ctx.strokeStyle = '#241a18';
    ctx.lineWidth = Math.max(2.6, drawW * 0.007);
    ctx.beginPath();
    ctx.moveTo(lex - drawW * 0.09, ley - drawH * 0.04);
    ctx.lineTo(lx(lm.rightEye.x) + drawW * 0.08, ley - drawH * 0.07);
    ctx.stroke();
    ctx.fillStyle = '#261c1d';
    ctx.beginPath();
    ctx.ellipse(lex, ley, drawW * lm.leftEye.rx * 1.15, drawH * lm.leftEye.ry * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#73573d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Headgear accents calibrated above foreheadTopY
  if (spec.headgearOverlay === 'elder_crown') {
    const cy = browY - drawH * 0.05;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(headCenterX - drawW * 0.11, cy + 8);
    ctx.lineTo(headCenterX - drawW * 0.08, cy - 10);
    ctx.lineTo(headCenterX - drawW * 0.03, cy + 1);
    ctx.lineTo(headCenterX, cy - 15);
    ctx.lineTo(headCenterX + drawW * 0.03, cy + 1);
    ctx.lineTo(headCenterX + drawW * 0.08, cy - 10);
    ctx.lineTo(headCenterX + drawW * 0.11, cy + 8);
    ctx.closePath();
    ctx.fillStyle = '#ecc258';
    ctx.fill();
    ctx.strokeStyle = '#241911';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(headCenterX, cy - 2, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#d93d4a';
    ctx.fill();
    ctx.restore();
  } else if (spec.headgearOverlay === 'elf_circlet') {
    const cy = browY + drawH * 0.005;
    ctx.save();
    ctx.strokeStyle = '#dfe7f5';
    ctx.lineWidth = Math.max(2.2, drawW * 0.006);
    ctx.beginPath();
    ctx.moveTo(headCenterX - drawW * 0.14, cy - drawH * 0.012);
    ctx.quadraticCurveTo(headCenterX, cy + drawH * 0.012, headCenterX + drawW * 0.14, cy - drawH * 0.012);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headCenterX, cy - 5);
    ctx.lineTo(headCenterX + 5, cy + 1);
    ctx.lineTo(headCenterX, cy + 8);
    ctx.lineTo(headCenterX - 5, cy + 1);
    ctx.closePath();
    ctx.fillStyle = '#6fe6c1';
    ctx.fill();
    ctx.strokeStyle = '#1b222c';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  } else if (spec.headgearOverlay === 'merchant_beret') {
    const cy = browY - drawH * 0.08;
    ctx.save();
    ctx.translate(headCenterX + drawW * 0.03, cy);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, drawW * 0.155, drawH * 0.048, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8f273c';
    ctx.fill();
    ctx.strokeStyle = '#1d1218';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-drawW * 0.04, -drawH * 0.014, drawW * 0.07, drawH * 0.015, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,215,220,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(drawW * 0.07, drawH * 0.012, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ecc25a';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (spec.headgearOverlay === 'smith_goggles' || spec.headgearOverlay === 'miner_lantern') {
    const cy = browY - drawH * 0.035;
    ctx.save();
    ctx.fillStyle = '#473024';
    ctx.strokeStyle = '#191210';
    ctx.lineWidth = 2;
    ctx.fillRect(headCenterX - drawW * 0.14, cy - 6, drawW * 0.28, 12);
    ctx.strokeRect(headCenterX - drawW * 0.14, cy - 6, drawW * 0.28, 12);
    if (spec.headgearOverlay === 'smith_goggles') {
      for (const ox of [-0.055, 0.055]) {
        ctx.beginPath();
        ctx.arc(headCenterX + drawW * ox, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#75b5cc';
        ctx.fill();
        ctx.strokeStyle = '#d4a348';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(headCenterX, cy, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe580';
      ctx.fill();
      ctx.strokeStyle = '#c48f35';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  const tx = lx(lm.templeMark.x);
  const ty = ly(lm.templeMark.y);
  if (mood === 'angry' || mood === 'fierce') {
    drawAnimeAngerVein(ctx, tx, ty, drawW * 0.0022, Math.sin(timeSec * 12));
  } else if (mood === 'wary' || mood === 'sad') {
    const dropSlide = Math.sin(timeSec * 2.6) * drawH * 0.012;
    drawAnimeSweatdrop(ctx, tx, ty + dropSlide, drawW * 0.022);
  } else if (mood === 'startled') {
    ctx.save();
    ctx.strokeStyle = '#fff7c2';
    ctx.lineWidth = Math.max(2, drawW * 0.006);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = -0.8 + i * 0.45;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(a) * drawW * 0.03, ty + Math.sin(a) * drawW * 0.03);
      ctx.lineTo(tx + Math.cos(a) * drawW * 0.075, ty + Math.sin(a) * drawW * 0.075);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end unified character transform

  /* ---------- 5B. BESPOKE OCCUPATION PROP BADGE (LOWER RIGHT FOREGROUND) ---------- */
  if (spec.propKind && spec.propKind !== 'none') {
    const px = canvasW * 0.81;
    const py = canvasH * 0.83 + Math.sin(timeSec * 2.15) * 2;
    ctx.save();
    ctx.translate(px, py);
    ctx.shadowColor = 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (spec.propKind === 'potion_flask') {
      ctx.fillStyle = '#5ed6ff';
      ctx.strokeStyle = '#181420';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 10, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dbe8f6';
      ctx.fillRect(-5, -18, 10, 14);
      ctx.strokeRect(-5, -18, 10, 14);
      ctx.fillStyle = '#9e6b3f';
      ctx.fillRect(-6, -24, 12, 7);
      ctx.strokeRect(-6, -24, 12, 7);
    } else if (spec.propKind === 'tankard') {
      ctx.fillStyle = '#8a552c';
      ctx.strokeStyle = '#1b1210';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-15, -12, 28, 36);
      ctx.strokeRect(-15, -12, 28, 36);
      ctx.fillStyle = '#d8ae52';
      ctx.fillRect(-16, -2, 30, 5);
      ctx.fillRect(-16, 14, 30, 5);
      ctx.beginPath();
      ctx.arc(-1, -14, 14, Math.PI, 0);
      ctx.fillStyle = '#fff9e6';
      ctx.fill();
      ctx.stroke();
    } else if (spec.propKind === 'smith_hammer' || spec.propKind === 'mallet') {
      ctx.rotate(-0.35);
      ctx.fillStyle = '#754829';
      ctx.strokeStyle = '#181316';
      ctx.lineWidth = 2.3;
      ctx.fillRect(-4, -12, 8, 46);
      ctx.strokeRect(-4, -12, 8, 46);
      ctx.fillStyle = spec.propKind === 'mallet' ? '#9e683b' : '#aeb9c9';
      ctx.fillRect(-18, -26, 36, 18);
      ctx.strokeRect(-18, -26, 36, 18);
    } else if (spec.propKind === 'cleaver') {
      ctx.rotate(-0.28);
      ctx.fillStyle = '#6c4228';
      ctx.strokeStyle = '#18141a';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-4, 12, 8, 22);
      ctx.strokeRect(-4, 12, 8, 22);
      ctx.fillStyle = '#d4dde8';
      ctx.fillRect(-12, -26, 26, 40);
      ctx.strokeRect(-12, -26, 26, 40);
    } else if (spec.propKind === 'pickaxe' || spec.propKind === 'axe') {
      ctx.rotate(-0.3);
      ctx.fillStyle = '#6e4526';
      ctx.strokeStyle = '#18141a';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-3, -14, 7, 48);
      ctx.strokeRect(-3, -14, 7, 48);
      ctx.fillStyle = '#9aa8b8';
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.quadraticCurveTo(0, -28, 22, -14);
      ctx.quadraticCurveTo(0, -14, -22, -16);
      ctx.fill();
      ctx.stroke();
    } else if (spec.propKind === 'grimoire' || spec.propKind === 'coin_ledger') {
      ctx.rotate(-0.12);
      ctx.fillStyle = spec.propKind === 'grimoire' ? '#582c6e' : '#7a4526';
      ctx.strokeStyle = '#181318';
      ctx.lineWidth = 2.4;
      ctx.fillRect(-16, -20, 32, 42);
      ctx.strokeRect(-16, -20, 32, 42);
      ctx.strokeStyle = '#e5bd5a';
      ctx.strokeRect(-11, -14, 22, 30);
    } else if (spec.propKind === 'guild_staff' || spec.propKind === 'halberd') {
      ctx.rotate(0.2);
      ctx.fillStyle = '#6b4426';
      ctx.strokeStyle = '#181318';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-3.5, -20, 7, 64);
      ctx.strokeRect(-3.5, -20, 7, 64);
      ctx.beginPath();
      ctx.arc(0, -24, 11, 0, Math.PI * 2);
      ctx.fillStyle = spec.propKind === 'guild_staff' ? '#ffd566' : '#c9d6e6';
      ctx.fill();
      ctx.stroke();
    } else if (spec.propKind === 'bow_quiver') {
      ctx.rotate(-0.2);
      ctx.strokeStyle = '#734a26';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(6, 0, 26, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = '#e8dfc4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(6 + Math.cos(-1.2) * 26, Math.sin(-1.2) * 26);
      ctx.lineTo(6 + Math.cos(1.2) * 26, Math.sin(1.2) * 26);
      ctx.stroke();
    } else if (spec.propKind === 'honeycomb' || spec.propKind === 'wheat_sheaf' || spec.propKind === 'hearth_loaf') {
      ctx.fillStyle = '#ebb446';
      ctx.strokeStyle = '#291a0d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 13, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- 6. FLOATING MOOD SPARKLES & AMBIENT ROLE PARTICLES ---------- */
  if (mood === 'happy' || mood === 'awestruck' || mood === 'warm') {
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
        5 + (i % 3) * 2.5,
        mood === 'warm' ? '#ffe08a' : '#fff7b2',
        '#e89838'
      );
      ctx.restore();
    }
  }

  if (spec.auraKind === 'patron_solar' || spec.auraKind === 'forge_ember') {
    const col = spec.auraKind === 'patron_solar' ? '#ffd970' : '#ff8a3d';
    for (let i = 0; i < 6; i++) {
      const p = (timeSec * 0.42 + i * 0.17) % 1;
      const ex = canvasW * (0.18 + ((i * 23) % 64) / 100) + Math.sin(timeSec * 3 + i) * 8;
      const ey = canvasH * (0.94 - p * 0.84);
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8;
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
    ctx.arc(0, -drawH * 0.36, 13, 0, Math.PI * 2);
    ctx.fillStyle = weapon.material === 'blightbone' ? '#e88cff' : '#6fe3ff';
    ctx.fill();
    ctx.stroke();
  } else if (wKind === 'dagger' || wKind === 'knuckles') {
    const bh = drawH * 0.24;
    ctx.beginPath();
    ctx.moveTo(0, -bh - 10);
    ctx.lineTo(7, -bh + 10);
    ctx.lineTo(6, 0);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-7, -bh + 10);
    ctx.closePath();
    ctx.fillStyle = bladeCol;
    ctx.fill();
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#c89b44';
    ctx.fillRect(-11, -3, 22, 6);
    ctx.strokeRect(-11, -3, 22, 6);
  } else {
    const isHeavyWeapon = weapon.twoHanded || wKind === 'axe' || wKind === 'mace' || wKind === 'spear';
    const bw = isHeavyWeapon ? 13 : 9;
    const bh = drawH * (weapon.twoHanded || wKind === 'spear' ? 0.42 : 0.35);
    ctx.beginPath();
    ctx.moveTo(0, -bh - 16);
    ctx.lineTo(bw, -bh + 12);
    ctx.lineTo(bw, 0);
    ctx.lineTo(-bw, 0);
    ctx.lineTo(-bw, -bh + 12);
    ctx.closePath();
    ctx.fillStyle = bladeCol;
    ctx.fill();
    ctx.strokeStyle = '#17141d';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-bw + 2, -bh + 14, bw - 2, bh - 16);
    ctx.fillStyle = '#d4a64e';
    ctx.fillRect(-bw - 8, -4, (bw + 8) * 2, 8);
    ctx.strokeRect(-bw - 8, -4, (bw + 8) * 2, 8);
  }
  ctx.restore();
}

/**
 * Renders the player hero's anime character showcase WITH cel-shaded anime overlays of their
 * currently equipped Weapon, Offhand/Shield, Helm/Circlet, and Chest Pauldrons/Crest!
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
  } = opts;
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Studio fantasy backdrop aura colored by equipped armor class
  const auraCol =
    armorClass === 'plate' || armorClass === 'heavy'
      ? 'rgba(130, 175, 235, 0.26)'
      : armorClass === 'cloth'
        ? 'rgba(164, 108, 255, 0.28)'
        : armorClass === 'medium' || armorClass === 'light'
          ? 'rgba(232, 168, 86, 0.24)'
          : 'rgba(110, 210, 148, 0.2)';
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
  const crownY = drawY + drawH * Math.max(0.14, lm.foreheadTopY - 0.045);
  const breath = Math.sin(timeSec * 2.1) * 1.8;

  ctx.save();
  ctx.translate(0, breath);

  // Back-shoulder Main Hand & Offhand Weapons
  if (equippedWeapon) {
    drawAnimeBackWeapon(
      ctx,
      drawX + drawW * (headCenterX + 0.22),
      drawY + drawH * (lm.mouth.y + 0.08),
      drawH,
      0.46,
      equippedWeapon
    );
  }
  if (equippedOffhandWeapon && !equippedShield) {
    drawAnimeBackWeapon(
      ctx,
      drawX + drawW * (headCenterX - 0.22),
      drawY + drawH * (lm.mouth.y + 0.08),
      drawH,
      -0.46,
      equippedOffhandWeapon
    );
  }

  // Hero Base Cutout
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 16;
  ctx.drawImage(cutout.canvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Equipped Chest Armor Accent Trim / Pauldrons / Enchanted Breastplate Emblem
  if (equippedChest) {
    const chestCol = getMaterialHueColor(equippedChest.material, '#8c99ad');
    const isNativePlate = spec.baseId === 'knight_male' || spec.baseId === 'valkyrie_female';

    if (!isNativePlate) {
      for (const side of [-1, 1] as const) {
        const sx = drawX + drawW * (headCenterX + side * 0.26);
        ctx.save();
        ctx.translate(sx, shoulderY);
        ctx.rotate(side * 0.3);
        ctx.beginPath();
        ctx.ellipse(0, 0, drawW * 0.125, drawH * 0.062, 0, 0, Math.PI * 2);
        ctx.fillStyle = chestCol;
        ctx.fill();
        ctx.strokeStyle = '#18141e';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Gold/steel edge trim
        ctx.beginPath();
        ctx.ellipse(0, drawH * 0.014, drawW * 0.1, drawH * 0.044, 0, 0.2, Math.PI - 0.2);
        ctx.strokeStyle = armorClass === 'cloth' ? '#e7c56b' : '#dce6f5';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, -drawH * 0.015, drawW * 0.085, drawH * 0.022, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fill();
        ctx.restore();
      }
    }

    // Center collar brooch / armor crest showing equipped chest material hue across all tiers
    const broochX = drawX + drawW * headCenterX;
    const broochY = shoulderY + drawH * 0.02;
    ctx.save();
    ctx.translate(broochX, broochY);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fillStyle = chestCol;
    ctx.fill();
    ctx.strokeStyle = '#f1cf77';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.72;
    ctx.fill();
    ctx.restore();
  }

  // Equipped Helm / Circlet / Hood Accent anchored to character's exact forehead hairline
  if (equippedHelm) {
    const helmCol = getMaterialHueColor(equippedHelm.material, '#aeb8c9');
    const crownX = drawX + drawW * headCenterX;
    const hName = equippedHelm.name.toLowerCase();
    ctx.save();
    if (hName.includes('crown') || hName.includes('circlet') || hName.includes('diadem')) {
      ctx.beginPath();
      ctx.moveTo(crownX - drawW * 0.14, crownY + 8);
      ctx.lineTo(crownX - drawW * 0.1, crownY - 12);
      ctx.lineTo(crownX - drawW * 0.04, crownY);
      ctx.lineTo(crownX, crownY - 16);
      ctx.lineTo(crownX + drawW * 0.04, crownY);
      ctx.lineTo(crownX + drawW * 0.1, crownY - 12);
      ctx.lineTo(crownX + drawW * 0.14, crownY + 8);
      ctx.closePath();
      ctx.fillStyle = '#e7bd57';
      ctx.fill();
      ctx.strokeStyle = '#201812';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(crownX, crownY - 2, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#5ee8ff';
      ctx.fill();
    } else {
      // Sleek anime brow-visor helm rim so hero's anime eyes & face remain proudly visible
      ctx.beginPath();
      ctx.moveTo(crownX - drawW * 0.18, crownY + 14);
      ctx.quadraticCurveTo(crownX, crownY - 24, crownX + drawW * 0.18, crownY + 14);
      ctx.quadraticCurveTo(crownX, crownY + 2, crownX - drawW * 0.18, crownY + 14);
      ctx.closePath();
      ctx.fillStyle = helmCol;
      ctx.fill();
      ctx.strokeStyle = '#18141d';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(crownX, crownY - 3, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e8b954';
      ctx.fill();
    }
    ctx.restore();
  }

  // Equipped Shield peeking cleanly at offhand left edge
  if (equippedShield) {
    const shCol = getMaterialHueColor(equippedShield.material, '#4a6b94');
    const shX = drawX + drawW * Math.max(0.14, headCenterX - 0.31);
    const shY = shoulderY + drawH * 0.14;
    ctx.save();
    ctx.translate(shX, shY);
    ctx.rotate(-0.14);
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.lineTo(26, -34);
    ctx.lineTo(24, 12);
    ctx.quadraticCurveTo(0, 44, 0, 44);
    ctx.quadraticCurveTo(0, 44, -24, 12);
    ctx.closePath();
    ctx.fillStyle = shCol;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d8b35e';
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#18141e';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c468';
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

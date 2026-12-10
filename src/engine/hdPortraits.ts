import { CharacterGender, RaceId, WeatherType, WorldNPC } from '../types/game';
import { buildNpcPaperDollSpec, PaperDollSpec, shadeColor } from './paperDoll';

export type PortraitMood =
  | 'neutral'
  | 'happy'
  | 'warm'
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

export function parsePortraitMood(moodText?: string | null): PortraitMood {
  const m = (moodText ?? '').toLowerCase();
  if (!m) return 'neutral';
  if (m.includes('fierce') || m.includes('battle') || m.includes('duel') || m.includes('hostile') || m.includes('challeng')) {
    return 'fierce';
  }
  if (m.includes('angry') || m.includes('furious') || m.includes('scowl') || m.includes('bitter') || m.includes('grumbl')) {
    return 'angry';
  }
  if (m.includes('awestruck') || m.includes('reverent') || m.includes('amazed') || m.includes('proud')) {
    return 'awestruck';
  }
  if (m.includes('shy') || m.includes('fluster') || m.includes('blush') || m.includes('bashful')) {
    return 'shy';
  }
  if (m.includes('startl') || m.includes('shock') || m.includes('surpris')) {
    return 'startled';
  }
  if (m.includes('sad') || m.includes('sorrow') || m.includes('gloom') || m.includes('melanch')) {
    return 'sad';
  }
  if (m.includes('wary') || m.includes('guard') || m.includes('suspici') || m.includes('cautiou') || m.includes('skeptic')) {
    return 'wary';
  }
  if (m.includes('warm') || m.includes('affection') || m.includes('devot') || m.includes('fond') || m.includes('touch')) {
    return 'warm';
  }
  if (m.includes('happy') || m.includes('pleas') || m.includes('welcom') || m.includes('grin') || m.includes('cheer') || m.includes('delight')) {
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

function getSkyPalette(phase: string, weather: WeatherType | string) {
  const p = (phase ?? 'Day').toLowerCase();
  const w = (weather ?? 'clear').toLowerCase();
  if (w === 'blood_moon') {
    return {
      top: '#18060a',
      mid: '#4d1119',
      horizon: '#992629',
      celestial: '#ff4f42',
      rim: '#ff7060',
      ambient: 'rgba(185, 36, 36, 0.16)',
      isNight: true,
    };
  }
  if (p.includes('night') || p.includes('midnight')) {
    return {
      top: '#070b1a',
      mid: '#142042',
      horizon: '#284070',
      celestial: '#e3ecff',
      rim: '#7ab3ff',
      ambient: 'rgba(32, 64, 128, 0.15)',
      isNight: true,
    };
  }
  if (p.includes('dusk') || p.includes('evening')) {
    return {
      top: '#18132b',
      mid: '#522940',
      horizon: '#c96236',
      celestial: '#ffa65c',
      rim: '#ffb067',
      ambient: 'rgba(206, 108, 48, 0.14)',
      isNight: false,
    };
  }
  if (p.includes('dawn') || p.includes('morning')) {
    return {
      top: '#182644',
      mid: '#4a4770',
      horizon: '#e09e6c',
      celestial: '#ffe6a3',
      rim: '#ffd994',
      ambient: 'rgba(232, 182, 114, 0.10)',
      isNight: false,
    };
  }
  return {
    top: '#152b4f',
    mid: '#2b5485',
    horizon: '#6893bd',
    celestial: '#fff6d6',
    rim: '#ffe8b5',
    ambient: 'rgba(180, 200, 225, 0.06)',
    isNight: false,
  };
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
  const sky = getSkyPalette(phase, weather);
  const wLower = (weather ?? 'clear').toLowerCase();

  ctx.save();

  // Vivid JRPG background sky / wall base
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(0.58, sky.mid);
  skyGrad.addColorStop(1, '#100c0a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural converging perspective grid on stone/ground for classic DS RPG stage depth
  const drawPerspectiveFloor = (yTop: number, colFill: string, colLine: string) => {
    ctx.fillStyle = colFill;
    ctx.fillRect(0, yTop, w, h - yTop);
    ctx.strokeStyle = colLine;
    ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 38, yTop);
      ctx.lineTo(w * 0.5 + i * 115, h);
      ctx.stroke();
    }
    for (let r = 0; r < 5; r++) {
      const y = yTop + Math.pow(r / 4, 1.45) * (h - yTop);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  };

  if (scene === 'sanctum') {
    const astral = ctx.createRadialGradient(w * 0.5, h * 0.45, 24, w * 0.5, h * 0.45, w * 0.65);
    astral.addColorStop(0, '#6e2314');
    astral.addColorStop(0.45, '#331112');
    astral.addColorStop(1, '#090609');
    ctx.fillStyle = astral;
    ctx.fillRect(0, 0, w, h);

    // Dual astral stone pillars with vertical perspective
    for (const side of [-1, 1]) {
      const px = w * 0.5 + side * w * 0.34;
      ctx.fillStyle = '#181115';
      ctx.fillRect(px - 34, 0, 68, h);
      ctx.fillStyle = '#2d1c1e';
      ctx.fillRect(px - 18, 0, 12, h);
      ctx.fillStyle = 'rgba(255, 174, 72, 0.32)';
      ctx.fillRect(px + (side < 0 ? 18 : -24), 0, 5, h);
    }

    // Floating solar halo rings behind patron
    ctx.strokeStyle = 'rgba(244, 206, 118, 0.34)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.48, Math.min(w, h) * 0.37, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([12, 8]);
    ctx.save();
    ctx.translate(w * 0.5, h * 0.48);
    ctx.rotate(timeSec * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(w, h) * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    for (let i = 0; i < 24; i++) {
      const rx = (i * 97 + timeSec * 18) % w;
      const ry = h - ((i * 59 + timeSec * 42) % h);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 118, 0.65)' : 'rgba(242, 98, 44, 0.55)';
      ctx.fillRect(rx, ry, 3, 3);
    }
  } else if (scene === 'smithy') {
    ctx.fillStyle = '#1c1512';
    ctx.fillRect(0, 0, w, h);
    drawPerspectiveFloor(h * 0.72, '#14100e', '#261e19');

    // Warm radiant forge hearth left & anvil glow
    const fx = w * 0.16;
    const fy = h * 0.62;
    const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, w * 0.46);
    g.addColorStop(0, 'rgba(255, 178, 66, 0.78)');
    g.addColorStop(0.4, 'rgba(214, 74, 24, 0.36)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Stone chimney arch
    ctx.fillStyle = '#241c19';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.34);
    ctx.lineTo(w * 0.28, h * 0.34);
    ctx.lineTo(w * 0.28, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9c38';
    ctx.beginPath();
    ctx.arc(fx, h * 0.7, w * 0.065, Math.PI, 0);
    ctx.fill();

    // Heavy stone columns & beams
    ctx.fillStyle = '#2d1c13';
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillRect(w * 0.84, 0, w * 0.16, h);
    // Hanging iron blades/tools silhouette
    ctx.fillStyle = '#758296';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(w * 0.87 + i * 22, h * 0.28, 6, 46);
      ctx.fillRect(w * 0.865 + i * 22, h * 0.28, 14, 9);
    }
  } else if (scene === 'tavern') {
    ctx.fillStyle = '#22160f';
    ctx.fillRect(0, 0, w, h);
    // Timber wall slats
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // Arched leaded glass tavern windows behind rafters
    for (const wx of [0.2, 0.8]) {
      ctx.fillStyle = sky.mid;
      ctx.beginPath();
      ctx.arc(w * wx, h * 0.34, 42, Math.PI, 0);
      ctx.lineTo(w * wx + 42, h * 0.62);
      ctx.lineTo(w * wx - 42, h * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#120c08';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // Oak barrels & warm chandelier glow
    for (const bx of [0.12, 0.22, 0.78, 0.88]) {
      ctx.fillStyle = '#472b1a';
      ctx.beginPath();
      ctx.ellipse(w * bx, h * 0.75, 28, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#140c08';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    for (const lx of [0.22, 0.78]) {
      const flicker = 0.92 + Math.sin(timeSec * 4.5 + lx * 10) * 0.06;
      const g = ctx.createRadialGradient(w * lx, h * 0.22, 4, w * lx, h * 0.22, w * 0.28 * flicker);
      g.addColorStop(0, 'rgba(255, 206, 112, 0.7)');
      g.addColorStop(0.5, 'rgba(218, 122, 40, 0.24)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (scene === 'guild') {
    // Grand DS JRPG Blue/Stone Citadel Archways (nodding to classic Spirit Caller School Entrance + Medieval Fortress!)
    ctx.fillStyle = sky.top;
    ctx.fillRect(0, 0, w, h);
    drawPerspectiveFloor(h * 0.72, '#1a2030', '#2b3650');

    // Tall sunlit/moonlit arched fortress pillars left & right
    for (const [px, pw] of [
      [0.06, 0.14],
      [0.24, 0.08],
      [0.68, 0.08],
      [0.8, 0.14],
    ]) {
      ctx.fillStyle = '#1a2433';
      ctx.fillRect(w * px, h * 0.08, w * pw, h * 0.78);
      ctx.fillStyle = sky.rim;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(w * px + (px < 0.5 ? w * pw - 6 : 0), h * 0.08, 6, h * 0.78);
      ctx.globalAlpha = 1;
    }
    // Crimson guild banners
    for (const bx of [0.13, 0.87]) {
      ctx.fillStyle = '#7c201e';
      ctx.fillRect(w * bx - 22, h * 0.14, 44, h * 0.48);
      ctx.strokeStyle = '#dfbc72';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * bx - 17, h * 0.17, 34, h * 0.41);
    }
  } else if (scene === 'market') {
    // Cobblestone lane, medieval timber eaves & striped awning
    drawPerspectiveFloor(h * 0.76, '#231c17', '#382c22');
    // Distant gabled medieval town hall & church spire
    ctx.fillStyle = '#1b222e';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.76);
    ctx.lineTo(0, h * 0.48);
    ctx.lineTo(w * 0.14, h * 0.3);
    ctx.lineTo(w * 0.28, h * 0.5);
    ctx.lineTo(w * 0.72, h * 0.5);
    ctx.lineTo(w * 0.86, h * 0.28);
    ctx.lineTo(w, h * 0.48);
    ctx.lineTo(w, h * 0.76);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit/lantern market stalls on wings
    const stripeW = Math.max(34, Math.round(w / 14));
    for (let sx = 0, idx = 0; sx < w; sx += stripeW, idx++) {
      ctx.fillStyle = idx % 2 === 0 ? '#7d2420' : '#d1b98c';
      ctx.fillRect(sx, 0, stripeW, h * 0.13);
      ctx.fillStyle = idx % 2 === 0 ? '#521512' : '#9c8359';
      ctx.beginPath();
      ctx.arc(sx + stripeW / 2, h * 0.13, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }
  } else if (scene === 'apothecary') {
    ctx.fillStyle = '#111917';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = sky.mid;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.78);
    ctx.lineTo(w * 0.34, h * 0.26);
    ctx.quadraticCurveTo(w * 0.5, h * 0.04, w * 0.66, h * 0.26);
    ctx.lineTo(w * 0.66, h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#261a14';
    ctx.fillRect(w * 0.04, h * 0.34, w * 0.22, 9);
    ctx.fillRect(w * 0.74, h * 0.34, w * 0.22, 9);
    for (const [vx, c] of [
      [0.09, '#5ce69b'],
      [0.16, '#6cc4ff'],
      [0.21, '#cf7eff'],
      [0.78, '#f5ba42'],
      [0.85, '#5ce69b'],
      [0.91, '#e85d5d'],
    ] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(w * vx - 6, h * 0.26, 12, 22);
      ctx.strokeStyle = '#0d1412';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * vx - 6, h * 0.26, 12, 22);
    }
  } else if (scene === 'stable') {
    ctx.fillStyle = sky.celestial;
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.24, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b281d';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.76);
    ctx.quadraticCurveTo(w * 0.28, h * 0.5, w * 0.56, h * 0.66);
    ctx.quadraticCurveTo(w * 0.82, h * 0.48, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3b2616';
    ctx.fillRect(0, 0, w, h * 0.12);
    ctx.fillRect(w * 0.04, 0, w * 0.07, h);
    ctx.fillRect(w * 0.89, 0, w * 0.07, h);
  } else if (scene === 'warren') {
    ctx.fillStyle = '#111711';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e261c';
    for (let i = 0; i < 8; i++) {
      const sx = (i / 7) * w;
      ctx.beginPath();
      ctx.moveTo(sx - 64, h);
      ctx.lineTo(sx, h * (0.24 + (i % 3) * 0.11));
      ctx.lineTo(sx + 64, h);
      ctx.closePath();
      ctx.fill();
    }
    for (const bx of [0.18, 0.82]) {
      const bg = ctx.createRadialGradient(w * bx, h * 0.58, 6, w * bx, h * 0.58, w * 0.24);
      bg.addColorStop(0, 'rgba(128, 226, 154, 0.58)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Dramatic Frontier Road & Citadel Towers on horizon
    ctx.fillStyle = sky.celestial;
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.24, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#19242c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.22, h * 0.42);
    ctx.lineTo(w * 0.45, h * 0.62);
    ctx.lineTo(w * 0.74, h * 0.36);
    ctx.lineTo(w, h * 0.6);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111b17';
    for (let i = 0; i < 14; i++) {
      const tx = (i / 13) * w;
      const th = 54 + (i % 3) * 20;
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.86 - th);
      ctx.lineTo(tx - 20, h * 0.86);
      ctx.lineTo(tx + 20, h * 0.86);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Weather overlay particles
  if (wLower.includes('rain') || wLower.includes('storm')) {
    ctx.strokeStyle = 'rgba(186, 218, 255, 0.28)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 36; i++) {
      const rx = ((i * 73 + timeSec * 140) % (w + 60)) - 30;
      const ry = ((i * 41 + timeSec * 290) % (h + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 12, ry + 26);
      ctx.stroke();
    }
  } else if (wLower.includes('frost') || wLower.includes('snow')) {
    ctx.fillStyle = 'rgba(236, 244, 255, 0.52)';
    for (let i = 0; i < 32; i++) {
      const sx = (i * 61 + timeSec * 44 + Math.sin(timeSec + i) * 14) % w;
      const sy = (i * 47 + timeSec * 62) % h;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Atmospheric tone & crisp bottom edge shadow
  ctx.fillStyle = sky.ambient;
  ctx.fillRect(0, 0, w, h);
  const botGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(8,6,5,0.55)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  ctx.restore();
}

export function drawHdNpcPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: {
    id: string;
    name: string;
    spriteKey: string;
    occupation?: WorldNPC['occupation'];
    faction?: WorldNPC['faction'];
    race?: RaceId;
    gender?: CharacterGender;
    guardKind?: 'spearman' | 'archer';
    isElder?: boolean;
  },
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
  const race: RaceId = params.race ?? 'human';
  const isFemale = (spec.gender ?? 'male') === 'female';
  const isPatron = params.faction === 'patron' || spec.headgear === 'aurelion_flame';
  const ink = '#130d0a';

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Scale dynamically so chest/collar fills bottom frame cleanly while head sits comfortably with headroom
  const breathe = Math.sin(timeSec * 2.0) * 2.2;
  const sc = Math.min(w / 320, h / 310);
  ctx.translate(w * 0.5, h * 0.45 + breathe);
  ctx.scale(sc, sc);

  // Subtle rim aura on Patron or Fierce confrontation
  if (isPatron) {
    const aura = ctx.createRadialGradient(0, -18, 20, 0, -18, 165);
    aura.addColorStop(0, 'rgba(255, 224, 130, 0.58)');
    aura.addColorStop(0.55, 'rgba(232, 114, 38, 0.22)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -18, 165, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'fierce' || mood === 'angry') {
    const aura = ctx.createRadialGradient(0, 0, 22, 0, 0, 155);
    aura.addColorStop(0, 'rgba(220, 44, 36, 0.36)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 155, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Wide Flowing Cape / Mantle behind shoulders
  if (spec.cloakColor) {
    ctx.fillStyle = shadeColor(spec.cloakColor, -22);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-84, 34);
    ctx.quadraticCurveTo(-136, 98, -148, 210);
    ctx.lineTo(148, 210);
    ctx.quadraticCurveTo(136, 98, 84, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Back Anime Hair Silhouette
  const hairStyle = spec.hairStyle ?? (isFemale ? 'long' : 'short');
  if (race !== 'slime' && !isPatron) {
    ctx.fillStyle = shadeColor(spec.hair, -26);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    if (hairStyle === 'long' || hairStyle === 'bob') {
      const hairLen = hairStyle === 'long' ? 140 : 62;
      ctx.beginPath();
      ctx.moveTo(-54, -46);
      ctx.bezierCurveTo(-80, 14, -84, 70, -74, hairLen);
      ctx.lineTo(-42, hairLen - 12);
      ctx.lineTo(0, hairLen);
      ctx.lineTo(42, hairLen - 12);
      ctx.lineTo(74, hairLen);
      ctx.bezierCurveTo(84, 70, 80, 14, 54, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.moveTo(-10, -82);
      ctx.bezierCurveTo(-88, -68, -94, -4, -76, 68);
      ctx.quadraticCurveTo(-52, 26, -46, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Dramatic Chest, Shoulders, & High RPG Fantasy Collar
  const shoulderW = spec.stocky ? 114 : isFemale ? 92 : 104;
  ctx.fillStyle = spec.chestMain;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-26, 36);
  ctx.quadraticCurveTo(-shoulderW * 0.64, 46, -shoulderW, 82);
  ctx.lineTo(-shoulderW - 22, 210);
  ctx.lineTo(shoulderW + 22, 210);
  ctx.lineTo(shoulderW, 82);
  ctx.quadraticCurveTo(shoulderW * 0.64, 46, 26, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cel-shaded directional chest shadow plane (left side)
  ctx.fillStyle = spec.chestShadow;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 84);
  ctx.lineTo(-shoulderW - 20, 210);
  ctx.lineTo(-22, 210);
  ctx.lineTo(-34, 76);
  ctx.closePath();
  ctx.fill();

  // Crisp 2px lighting rim along right shoulder
  ctx.strokeStyle = spec.chestHi;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(28, 42);
  ctx.quadraticCurveTo(shoulderW * 0.64, 50, shoulderW - 2, 84);
  ctx.lineTo(shoulderW + 16, 198);
  ctx.stroke();

  // High Dramatic JRPG Stand Collar & Lapels (framing neck/chin like Crowler/JRPG nobles & guild officers)
  if (spec.bodyStyle === 'doublet' || spec.bodyStyle === 'robe' || spec.bodyStyle === 'tabard' || isPatron) {
    const collarCol = spec.cloakColor ?? spec.chestHi;
    ctx.fillStyle = collarCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 16, 46);
      ctx.lineTo(side * 58, 12);
      ctx.lineTo(side * 70, 58);
      ctx.lineTo(side * 24, 92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner contrasting collar lining
      ctx.strokeStyle = spec.chestTrim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 22, 50);
      ctx.lineTo(side * 54, 18);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
    }
  }

  // Body armor plates / apron straps / shirt cravat
  if (spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard') {
    ctx.fillStyle = spec.chestTrim;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-28, 48);
    ctx.lineTo(0, 82);
    ctx.lineTo(28, 48);
    ctx.lineTo(15, 42);
    ctx.lineTo(0, 62);
    ctx.lineTo(-15, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.bodyStyle === 'apron' || spec.bodyStyle === 'overalls') {
    ctx.fillStyle = shadeColor(spec.chestShadow, -16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.fillRect(-40, 56, 14, 150);
    ctx.strokeRect(-40, 56, 14, 150);
    ctx.fillRect(26, 56, 14, 150);
    ctx.strokeRect(26, 56, 14, 150);
    ctx.fillStyle = spec.chestTrim;
    ctx.fillRect(-40, 78, 14, 8);
    ctx.fillRect(26, 78, 14, 8);
  } else {
    // Open tunic V-neck with inner linen shirt & brass brooch
    ctx.fillStyle = '#dfd5c0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 42);
    ctx.lineTo(0, 96);
    ctx.lineTo(22, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.chestTrim;
    ctx.beginPath();
    ctx.arc(0, 66, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Pauldrons / Cloak mantle
  if (spec.pauldrons) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (shoulderW * 0.74), 72);
      ctx.rotate(side * 0.18);
      ctx.fillStyle = spec.pauldrons.main;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 26, 0, Math.PI * 0.85, Math.PI * 2.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = spec.pauldrons.hi;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }
  } else if (spec.cloakColor) {
    ctx.fillStyle = spec.cloakColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 20, 44);
      ctx.quadraticCurveTo(side * 72, 48, side * 102, 92);
      ctx.lineTo(side * 58, 98);
      ctx.lineTo(side * 24, 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#e5be6a';
    ctx.beginPath();
    ctx.arc(-20, 56, 6.5, 0, Math.PI * 2);
    ctx.arc(20, 56, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Sculpted Neck & Chin Cast Shadow
  const neckW = isFemale ? 13 : 17;
  ctx.fillStyle = spec.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.rect(-neckW, 18, neckW * 2, 36);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = spec.skinShadow;
  ctx.beginPath();
  ctx.moveTo(-neckW, 20);
  ctx.lineTo(neckW, 20);
  ctx.lineTo(neckW, 38);
  ctx.quadraticCurveTo(0, 46, -neckW, 34);
  ctx.closePath();
  ctx.fill();

  // 5. Ears
  if (spec.elfEars || race === 'elf' || race === 'goblin' || race === 'orc') {
    const earLen = race === 'goblin' ? 44 : race === 'elf' ? 34 : 24;
    for (const side of [-1, 1]) {
      ctx.fillStyle = spec.skin;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 44, -22);
      ctx.quadraticCurveTo(side * (44 + earLen), -34, side * (48 + earLen), -48);
      ctx.quadraticCurveTo(side * (44 + earLen * 0.5), -14, side * 44, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.fillStyle = spec.skinShadow;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(side * 47, -14, 7, 13, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 6. Crisp Anime-Fantasy Facial Contour & Multi-Pass Cel Shading
  ctx.fillStyle = spec.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  if (race === 'slime') {
    const slimeGrad = ctx.createRadialGradient(-16, -40, 8, 0, -18, 68);
    slimeGrad.addColorStop(0, '#b5f0ff');
    slimeGrad.addColorStop(0.5, spec.skin);
    slimeGrad.addColorStop(1, '#2678a8');
    ctx.fillStyle = slimeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -18, 52, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Tapered anime jawline (stronger cheekbones on male, finer V-chin on female)
    const cheekW = isFemale ? 42 : 46;
    const jawCornerY = isFemale ? 4 : 8;
    const chinY = 31;
    ctx.beginPath();
    ctx.moveTo(-45, -36);
    ctx.quadraticCurveTo(-48, -88, 0, -88);
    ctx.quadraticCurveTo(48, -88, 45, -36);
    ctx.lineTo(cheekW, jawCornerY);
    ctx.quadraticCurveTo(22, 22, 0, chinY);
    ctx.quadraticCurveTo(-22, 22, -cheekW, jawCornerY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Directional left cel shadow across temple & cheek
    ctx.fillStyle = spec.skinShadow;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(-45, -36);
    ctx.quadraticCurveTo(-46, -78, -8, -86);
    ctx.quadraticCurveTo(-26, -34, -22, 16);
    ctx.lineTo(-cheekW, jawCornerY);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Blush glow
  if ((mood === 'shy' || mood === 'warm') && race !== 'kobold') {
    ctx.fillStyle = 'rgba(226, 86, 102, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-25, -2, 11, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(25, -2, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Expressive Layered Anime Eyes
  const eyeY = -18;
  const eyeSpacing = 20;
  const openRatio = Math.max(0.05, 1 - blinkAmount);

  for (const side of [-1, 1]) {
    const ex = side * eyeSpacing;
    const eyeH = mood === 'awestruck' || mood === 'startled' ? 10 : mood === 'wary' ? 5.8 : isFemale ? 9 : 7.8;
    const curH = eyeH * openRatio;

    // Sclera & upper lid cast shadow
    ctx.fillStyle = '#f8f4ed';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 11, Math.max(1.2, curH), 0, 0, Math.PI * 2);
    ctx.fill();

    if (openRatio > 0.24) {
      // Multi-stop vertical iris gradient
      const irisR = Math.min(6.6, curH * 0.9);
      const irisCol = isPatron ? '#ffd66b' : spec.eye;
      const irisGrad = ctx.createLinearGradient(ex, eyeY - irisR, ex, eyeY + irisR);
      irisGrad.addColorStop(0, shadeColor(irisCol, -48));
      irisGrad.addColorStop(0.55, irisCol);
      irisGrad.addColorStop(1, shadeColor(irisCol, 42));
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 0.4, irisR, 0, Math.PI * 2);
      ctx.fill();

      // Sharp dark pupil
      ctx.fillStyle = '#120c09';
      ctx.beginPath();
      if (race === 'kobold' || race === 'ashborn') {
        ctx.ellipse(ex, eyeY + 0.4, 1.9, Math.min(4.8, curH * 0.68), 0, 0, Math.PI * 2);
      } else {
        ctx.arc(ex, eyeY + 0.4, Math.min(3.2, curH * 0.5), 0, Math.PI * 2);
      }
      ctx.fill();

      // Primary upper-left catchlight & tiny secondary lower glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 2.6, eyeY - 2.4, 2.2, 0, Math.PI * 2);
      ctx.arc(ex + 2.2, eyeY + 2.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp tapered upper eyelash & crease
    ctx.strokeStyle = ink;
    ctx.lineWidth = isFemale ? 3.4 : 2.8;
    ctx.beginPath();
    if (openRatio <= 0.25) {
      ctx.moveTo(ex - 11, eyeY + 1);
      ctx.quadraticCurveTo(ex, eyeY + 4, ex + 11, eyeY + 1);
    } else {
      ctx.moveTo(ex - 12, eyeY - curH * 0.28);
      ctx.quadraticCurveTo(ex, eyeY - curH - 2.5, ex + side * 13, eyeY - curH * 0.12);
    }
    ctx.stroke();

    // Subtle eyelid crease
    if (openRatio > 0.45) {
      ctx.strokeStyle = spec.skinShadow;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ex, eyeY - curH * 0.45, 9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // Expressive Eyebrows
    ctx.strokeStyle = shadeColor(spec.hair, -20);
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (mood === 'angry' || mood === 'fierce') {
      ctx.moveTo(ex - side * 13, eyeY - 17);
      ctx.lineTo(ex + side * 10, eyeY - 9);
    } else if (mood === 'wary') {
      ctx.moveTo(ex - 12, eyeY - 12);
      ctx.lineTo(ex + 12, eyeY - (side > 0 ? 15.5 : 10));
    } else if (mood === 'sad' || mood === 'shy') {
      ctx.moveTo(ex - side * 11, eyeY - 9.5);
      ctx.lineTo(ex + side * 10, eyeY - 16.5);
    } else if (mood === 'awestruck' || mood === 'startled') {
      ctx.moveTo(ex - 11, eyeY - 16);
      ctx.quadraticCurveTo(ex, eyeY - 22, ex + 11, eyeY - 16);
    } else {
      ctx.moveTo(ex - 12, eyeY - 13);
      ctx.quadraticCurveTo(ex, eyeY - 16.5, ex + 12, eyeY - 13);
    }
    ctx.stroke();
  }

  // Nose shadow
  ctx.strokeStyle = spec.skinShadow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1, -12);
  ctx.lineTo(-4, -1);
  ctx.lineTo(2, 0);
  ctx.stroke();

  // Beard / Braided Dwarf Beard
  if (spec.beard) {
    ctx.fillStyle = spec.beard;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-42, -4);
    ctx.quadraticCurveTo(-48, 28, -20, 48);
    ctx.lineTo(0, race === 'dwarf' ? 72 : 46);
    ctx.lineTo(20, 48);
    ctx.quadraticCurveTo(48, 28, 42, -4);
    ctx.quadraticCurveTo(18, 12, 0, 8);
    ctx.quadraticCurveTo(-18, 12, -42, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (race === 'dwarf') {
      ctx.fillStyle = '#dfbc72';
      ctx.fillRect(-8, 48, 16, 8);
      ctx.strokeRect(-8, 48, 16, 8);
    }
  }

  // Mouth (smooth lip & speaking motion)
  const talkOpen = speaking ? Math.abs(Math.sin(timeSec * 14)) * 5.2 : 0;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  if (mood === 'happy' || mood === 'warm' || mood === 'awestruck') {
    ctx.fillStyle = '#7c2428';
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.quadraticCurveTo(0, 19 + talkOpen, 12, 10);
    ctx.quadraticCurveTo(0, 11, -12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'angry' || mood === 'fierce') {
    ctx.fillStyle = '#5c181a';
    ctx.beginPath();
    ctx.moveTo(-15, 16);
    ctx.quadraticCurveTo(0, 6 - talkOpen * 0.4, 15, 16);
    ctx.quadraticCurveTo(0, 16 + talkOpen, -15, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'startled') {
    ctx.fillStyle = '#601c22';
    ctx.beginPath();
    ctx.ellipse(0, 13, 6, 5.5 + talkOpen * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'sad' || mood === 'wary') {
    ctx.beginPath();
    ctx.moveTo(-10, 13);
    ctx.quadraticCurveTo(0, 9, 10, 14);
    ctx.stroke();
  } else {
    if (talkOpen > 1.2) {
      ctx.fillStyle = '#682024';
      ctx.beginPath();
      ctx.ellipse(0, 12, 8.5, 2.4 + talkOpen * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-9, 11);
      ctx.quadraticCurveTo(0, 14, 9, 11);
      ctx.stroke();
    }
  }

  // Tusks for Orcs / Goblins
  if (race === 'orc' || race === 'goblin') {
    const tuskH = race === 'orc' ? 12 : 8;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#efe5cf';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * 10, 15);
      ctx.lineTo(side * 13, 15 - tuskH);
      ctx.lineTo(side * 16, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 8. Sculpted Asymmetrical Anime Front Hair Forelocks & Temple Side-Locks
  if (isPatron) {
    for (let i = -3; i <= 3; i++) {
      const fx = i * 16;
      const sway = Math.sin(timeSec * 4 + i) * 5;
      ctx.fillStyle = i % 2 === 0 ? '#ffd76b' : '#f28b30';
      ctx.strokeStyle = '#6b220d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 12, -52);
      ctx.quadraticCurveTo(fx + sway, -128 - Math.abs(i) * 4, fx + 12, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (race !== 'slime') {
    ctx.fillStyle = spec.hair;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    // Left & right flowing temple locks framing jawline cleanly
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 42, -56);
      ctx.quadraticCurveTo(side * 56, -12, side * 44, 30);
      ctx.quadraticCurveTo(side * 36, 4, side * 38, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Swept asymmetrical bangs over crown & brow
    ctx.beginPath();
    ctx.moveTo(-48, -36);
    ctx.quadraticCurveTo(-52, -94, 0, -94);
    ctx.quadraticCurveTo(52, -94, 48, -36);
    ctx.quadraticCurveTo(34, -22, 26, -48);
    ctx.quadraticCurveTo(16, -24, 6, -50);
    ctx.quadraticCurveTo(-6, -22, -16, -48);
    ctx.quadraticCurveTo(-30, -24, -48, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Two-tone anime hair shine ribbon
    ctx.strokeStyle = spec.hairHi;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -58, 32, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    if (hairStyle === 'braid') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = spec.hair;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(side * 44 - 7, -10, 14, 76, 6);
        ctx.fill();
        ctx.stroke();
        if (spec.hairRibbon) {
          ctx.fillStyle = spec.hairRibbon;
          ctx.fillRect(side * 44 - 7, 48, 14, 6);
        }
      }
    }
  }

  // 9. Horns
  if (spec.horns || race === 'ashborn' || race === 'kobold') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = race === 'kobold' ? '#523426' : '#261e28';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 24, -66);
      ctx.quadraticCurveTo(side * 58, -102, side * 46, -128);
      ctx.quadraticCurveTo(side * 38, -98, side * 14, -70);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 10. Headgear worn cleanly above eyes
  const hg = spec.headgear;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  if (hg === 'merchant_beret') {
    ctx.save();
    ctx.translate(4, -78);
    ctx.rotate(0.14);
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#f0cf7b';
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(58, -28, 64, -10);
    ctx.quadraticCurveTo(36, 4, 22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hg === 'straw_hat') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.ellipse(0, -70, 88, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -72, 42, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#7a2222';
    ctx.fillRect(-42, -78, 84, 8);
  } else if (hg === 'ranger_hood' || hg === 'traveler_hood' || hg === 'acolyte_hood') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-60, 26);
    ctx.quadraticCurveTo(-68, -102, 0, -108);
    ctx.quadraticCurveTo(68, -102, 60, 26);
    ctx.lineTo(44, 20);
    ctx.quadraticCurveTo(50, -78, 0, -86);
    ctx.quadraticCurveTo(-50, -78, -44, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'smith_cap' || hg === 'lumber_cap') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.arc(0, -58, 48, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#a86b3a';
    ctx.fillRect(-48, -62, 96, 8);
    ctx.strokeRect(-48, -62, 96, 8);
  } else if (hg === 'steel_helm' || hg === 'barbute_helm' || hg === 'dwarf_helm' || hg === 'miner_helm') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-50, -24);
    ctx.quadraticCurveTo(-52, -96, 0, -98);
    ctx.quadraticCurveTo(52, -96, 50, -24);
    ctx.lineTo(38, -28);
    ctx.lineTo(0, -48);
    ctx.lineTo(-38, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hg === 'miner_helm') {
      ctx.fillStyle = '#ffe585';
      ctx.beginPath();
      ctx.arc(0, -70, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.headgearTrim) {
      ctx.fillStyle = spec.headgearTrim;
      ctx.fillRect(-6, -94, 12, 44);
      ctx.strokeRect(-6, -94, 12, 44);
    }
  } else if (hg === 'elder_crown' || hg === 'ember_crown' || hg === 'elf_circlet') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-42, -64);
    ctx.lineTo(-34, -86);
    ctx.lineTo(-16, -72);
    ctx.lineTo(0, -92);
    ctx.lineTo(16, -72);
    ctx.lineTo(34, -86);
    ctx.lineTo(42, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#6ad1ff';
    ctx.beginPath();
    ctx.arc(0, -74, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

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
      top: '#1a070b',
      mid: '#4a1118',
      horizon: '#8a2224',
      celestial: '#ef4d44',
      ambient: 'rgba(180, 38, 38, 0.14)',
    };
  }
  if (p.includes('night') || p.includes('midnight')) {
    return {
      top: '#070a14',
      mid: '#11192e',
      horizon: '#20304f',
      celestial: '#dbe7ff',
      ambient: 'rgba(30, 52, 96, 0.14)',
    };
  }
  if (p.includes('dusk') || p.includes('evening')) {
    return {
      top: '#161124',
      mid: '#4a2538',
      horizon: '#b85a32',
      celestial: '#f59e56',
      ambient: 'rgba(204, 102, 48, 0.12)',
    };
  }
  if (p.includes('dawn') || p.includes('morning')) {
    return {
      top: '#1a2338',
      mid: '#524461',
      horizon: '#d49a6a',
      celestial: '#ffe3a3',
      ambient: 'rgba(232, 178, 108, 0.10)',
    };
  }
  return {
    top: '#1c2b44',
    mid: '#385175',
    horizon: '#7a8ea8',
    celestial: '#fff2cc',
    ambient: 'rgba(218, 186, 128, 0.08)',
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
  // Base atmospheric gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(0.55, sky.mid);
  skyGrad.addColorStop(1, '#120d0a');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  if (scene === 'sanctum') {
    // Aurelion volcanic sun-altar sanctum
    const astral = ctx.createRadialGradient(w * 0.5, h * 0.42, 16, w * 0.5, h * 0.44, w * 0.65);
    astral.addColorStop(0, '#5a1d12');
    astral.addColorStop(0.45, '#2b0f10');
    astral.addColorStop(1, '#090608');
    ctx.fillStyle = astral;
    ctx.fillRect(0, 0, w, h);

    // Astral golden rune ring
    ctx.strokeStyle = 'rgba(240, 207, 123, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, Math.min(w, h) * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, Math.min(w, h) * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // Obsidian pillars
    for (const px of [0.1, 0.24, 0.76, 0.9]) {
      const pw = w * 0.065;
      const x = w * px - pw / 2;
      ctx.fillStyle = '#151013';
      ctx.fillRect(x, 0, pw, h);
      ctx.fillStyle = 'rgba(244, 152, 68, 0.22)';
      ctx.fillRect(x + pw * 0.35, 0, pw * 0.16, h);
    }

    // Rising embers
    for (let i = 0; i < 20; i++) {
      const rx = ((i * 89 + timeSec * 14) % w);
      const ry = h - ((i * 53 + timeSec * 36) % h);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 206, 110, 0.55)' : 'rgba(242, 102, 48, 0.45)';
      ctx.fillRect(rx, ry, 2.5, 2.5);
    }
  } else if (scene === 'smithy') {
    // Stone & timber forge interior
    ctx.fillStyle = '#191311';
    ctx.fillRect(0, 0, w, h);
    // Stone brick subtle masonry left/right
    ctx.strokeStyle = '#0d0908';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 8; row++) {
      const y = (h / 8) * row;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Timber rafters
    ctx.fillStyle = '#291a12';
    ctx.fillRect(0, 0, w, h * 0.11);
    ctx.fillRect(0, 0, w * 0.08, h);
    ctx.fillRect(w * 0.92, 0, w * 0.08, h);

    // Hearth arch on left & glowing coals
    const fx = w * 0.2;
    const fy = h * 0.65;
    const forgeGlow = ctx.createRadialGradient(fx, fy, 8, fx, fy, w * 0.38);
    forgeGlow.addColorStop(0, 'rgba(255, 168, 58, 0.72)');
    forgeGlow.addColorStop(0.45, 'rgba(204, 68, 22, 0.34)');
    forgeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = forgeGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#231c1a';
    ctx.beginPath();
    ctx.arc(fx, h * 0.72, w * 0.1, Math.PI, 0);
    ctx.lineTo(fx + w * 0.1, h);
    ctx.lineTo(fx - w * 0.1, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9a32';
    ctx.beginPath();
    ctx.arc(fx, h * 0.72, w * 0.055, Math.PI, 0);
    ctx.fill();

    // Right wall tool rack
    ctx.fillStyle = '#332216';
    ctx.fillRect(w * 0.72, h * 0.32, w * 0.17, 7);
    ctx.fillStyle = '#6c7482';
    for (let t = 0; t < 4; t++) {
      ctx.fillRect(w * 0.74 + t * 24, h * 0.34, 4, 34);
      ctx.fillRect(w * 0.735 + t * 24, h * 0.34, 13, 8);
    }
  } else if (scene === 'tavern') {
    // Timber hearth & amber brass lanterns
    ctx.fillStyle = '#211610';
    ctx.fillRect(0, 0, w, h);
    // Wooden plank wall paneling
    ctx.strokeStyle = '#140c08';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // Center timber arch beam
    ctx.fillStyle = '#312016';
    ctx.fillRect(0, 0, w, h * 0.13);
    ctx.fillRect(w * 0.06, 0, w * 0.07, h);
    ctx.fillRect(w * 0.87, 0, w * 0.07, h);

    // Background oak ale casks
    for (const bx of [0.18, 0.26, 0.74, 0.82]) {
      ctx.fillStyle = '#472c1b';
      ctx.beginPath();
      ctx.ellipse(w * bx, h * 0.7, 26, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18100c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = '#6f6457';
      ctx.beginPath();
      ctx.moveTo(w * bx - 22, h * 0.62);
      ctx.lineTo(w * bx + 22, h * 0.62);
      ctx.moveTo(w * bx - 22, h * 0.78);
      ctx.lineTo(w * bx + 22, h * 0.78);
      ctx.stroke();
    }
    // Warm tavern lantern glow
    for (const lx of [0.22, 0.78]) {
      const flicker = 0.88 + Math.sin(timeSec * 4.5 + lx * 10) * 0.08;
      const g = ctx.createRadialGradient(w * lx, h * 0.25, 4, w * lx, h * 0.25, w * 0.24 * flicker);
      g.addColorStop(0, 'rgba(255, 204, 108, 0.65)');
      g.addColorStop(0.5, 'rgba(220, 128, 42, 0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fce08b';
      ctx.fillRect(w * lx - 6, h * 0.21, 12, 16);
      ctx.strokeStyle = '#120d0a';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * lx - 6, h * 0.21, 12, 16);
    }
  } else if (scene === 'apothecary') {
    ctx.fillStyle = '#121917';
    ctx.fillRect(0, 0, w, h);
    // Pointed gothic stone window center
    ctx.fillStyle = sky.mid;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.75);
    ctx.lineTo(w * 0.36, h * 0.28);
    ctx.quadraticCurveTo(w * 0.5, h * 0.08, w * 0.64, h * 0.28);
    ctx.lineTo(w * 0.64, h * 0.75);
    ctx.closePath();
    ctx.fill();
    // Wooden alchemist shelves & glowing flasks
    ctx.fillStyle = '#261a14';
    ctx.fillRect(w * 0.06, h * 0.34, w * 0.22, 8);
    ctx.fillRect(w * 0.06, h * 0.58, w * 0.22, 8);
    ctx.fillRect(w * 0.72, h * 0.34, w * 0.22, 8);
    ctx.fillRect(w * 0.72, h * 0.58, w * 0.22, 8);
    const vials = [
      { x: 0.1, y: 0.26, c: '#5be095' },
      { x: 0.16, y: 0.27, c: '#74c0fc' },
      { x: 0.22, y: 0.25, c: '#c77dff' },
      { x: 0.77, y: 0.26, c: '#f5b841' },
      { x: 0.83, y: 0.27, c: '#5be095' },
      { x: 0.88, y: 0.25, c: '#e05b5b' },
    ];
    for (const v of vials) {
      ctx.fillStyle = v.c;
      ctx.fillRect(w * v.x - 5, h * v.y, 10, 18);
      ctx.strokeStyle = '#0e1412';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w * v.x - 5, h * v.y, 10, 18);
    }
  } else if (scene === 'chapel') {
    ctx.fillStyle = '#18181f';
    ctx.fillRect(0, 0, w, h);
    // Tall stained glass window
    const wg = ctx.createLinearGradient(0, h * 0.1, 0, h * 0.85);
    wg.addColorStop(0, '#5a3f82');
    wg.addColorStop(0.5, '#3b6a9c');
    wg.addColorStop(1, '#c9933b');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(w * 0.4, h * 0.85);
    ctx.lineTo(w * 0.4, h * 0.26);
    ctx.quadraticCurveTo(w * 0.5, h * 0.06, w * 0.6, h * 0.26);
    ctx.lineTo(w * 0.6, h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#101016';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Stone columns
    for (const cx of [0.16, 0.84]) {
      ctx.fillStyle = '#272630';
      ctx.fillRect(w * cx - 18, 0, 36, h);
    }
  } else if (scene === 'warren') {
    // Mossy stone warren & green flame braziers
    ctx.fillStyle = '#111510';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d241b';
    for (let i = 0; i < 7; i++) {
      const sx = (i / 6) * w;
      ctx.beginPath();
      ctx.moveTo(sx - 50, h);
      ctx.lineTo(sx, h * (0.25 + (i % 3) * 0.12));
      ctx.lineTo(sx + 50, h);
      ctx.closePath();
      ctx.fill();
    }
    for (const bx of [0.18, 0.82]) {
      const bg = ctx.createRadialGradient(w * bx, h * 0.58, 4, w * bx, h * 0.58, w * 0.2);
      bg.addColorStop(0, 'rgba(134, 224, 156, 0.55)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (scene === 'guild') {
    // Stone Citadel Guildhall with crimson/gold heraldic banners
    ctx.fillStyle = '#1a1615';
    ctx.fillRect(0, 0, w, h);
    // Arched windows peeking outside sky
    for (const wx of [0.22, 0.78]) {
      ctx.fillStyle = sky.mid;
      ctx.beginPath();
      ctx.arc(w * wx, h * 0.36, 36, Math.PI, 0);
      ctx.lineTo(w * wx + 36, h * 0.74);
      ctx.lineTo(w * wx - 36, h * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0e0b0a';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Banners
    for (const bx of [0.1, 0.9]) {
      ctx.fillStyle = '#731e1c';
      ctx.fillRect(w * bx - 22, h * 0.08, 44, h * 0.62);
      ctx.strokeStyle = '#d4aa57';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * bx - 18, h * 0.11, 36, h * 0.54);
    }
    // Timber hall ceiling beams
    ctx.fillStyle = '#2d2016';
    ctx.fillRect(0, 0, w, h * 0.1);
  } else if (scene === 'stable') {
    // Open timber stable looking out at rolling horizon & moon/sun
    ctx.fillStyle = sky.celestial;
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.26, 24, 0, Math.PI * 2);
    ctx.fill();
    // Distant hills
    ctx.fillStyle = '#1c261d';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.76);
    ctx.quadraticCurveTo(w * 0.25, h * 0.52, w * 0.55, h * 0.68);
    ctx.quadraticCurveTo(w * 0.8, h * 0.5, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Timber stable posts & loft beams
    ctx.fillStyle = '#382415';
    ctx.fillRect(0, 0, w, h * 0.14);
    ctx.fillRect(w * 0.05, 0, w * 0.08, h);
    ctx.fillRect(w * 0.87, 0, w * 0.08, h);
    // Stall railing
    ctx.fillStyle = '#4f3520';
    ctx.fillRect(0, h * 0.76, w, 12);
    ctx.fillRect(0, h * 0.88, w, 12);
  } else if (scene === 'market') {
    // Frontier street market canopy & town silhouettes
    ctx.fillStyle = '#1e252e';
    // Distant rooftops
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.58);
    ctx.lineTo(w * 0.14, h * 0.42);
    ctx.lineTo(w * 0.28, h * 0.58);
    ctx.lineTo(w * 0.7, h * 0.58);
    ctx.lineTo(w * 0.84, h * 0.38);
    ctx.lineTo(w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    // Striped medieval canvas awning top
    const stripeW = Math.max(28, Math.round(w / 14));
    for (let sx = 0, idx = 0; sx < w; sx += stripeW, idx++) {
      ctx.fillStyle = idx % 2 === 0 ? '#78221e' : '#cbb284';
      ctx.fillRect(sx, 0, stripeW, h * 0.15);
      ctx.fillStyle = idx % 2 === 0 ? '#4f1411' : '#967d54';
      ctx.beginPath();
      ctx.arc(sx + stripeW / 2, h * 0.15, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }
    // Timber posts
    ctx.fillStyle = '#382516';
    ctx.fillRect(w * 0.04, h * 0.12, 16, h);
    ctx.fillRect(w * 0.96 - 16, h * 0.12, 16, h);
  } else {
    // Wilds: misty ridges, pines, sky orb
    ctx.fillStyle = sky.celestial;
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.24, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#192226';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.22, h * 0.44);
    ctx.lineTo(w * 0.45, h * 0.64);
    ctx.lineTo(w * 0.72, h * 0.38);
    ctx.lineTo(w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // Pine trees
    ctx.fillStyle = '#111b16';
    for (let i = 0; i < 12; i++) {
      const tx = (i / 11) * w;
      const th = 46 + (i % 3) * 18;
      ctx.beginPath();
      ctx.moveTo(tx, h * 0.85 - th);
      ctx.lineTo(tx - 18, h * 0.85);
      ctx.lineTo(tx + 18, h * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Weather overlay particles (outside/window visibility)
  if (wLower.includes('rain') || wLower.includes('storm')) {
    ctx.strokeStyle = 'rgba(180, 210, 245, 0.26)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 28; i++) {
      const rx = ((i * 73 + timeSec * 120) % (w + 60)) - 30;
      const ry = ((i * 41 + timeSec * 260) % (h + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 10, ry + 22);
      ctx.stroke();
    }
  } else if (wLower.includes('frost') || wLower.includes('snow')) {
    ctx.fillStyle = 'rgba(232, 242, 255, 0.48)';
    for (let i = 0; i < 26; i++) {
      const sx = ((i * 61 + timeSec * 42 + Math.sin(timeSec + i) * 14) % w);
      const sy = ((i * 47 + timeSec * 58) % h);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Atmospheric tint + framing edge vignette
  ctx.fillStyle = sky.ambient;
  ctx.fillRect(0, 0, w, h);

  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.15, w * 0.5, h * 0.5, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,4,3,0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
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
  const ink = '#140e0b';

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Subtle idle breathing bob
  const breathe = Math.sin(timeSec * 2.1) * 1.8;
  const cx = w * 0.5;
  const cy = h * 0.42 + breathe;
  const sc = Math.min(w, h) / 300;
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);

  // Patron solar aura halo or fierce battle aura
  if (isPatron) {
    const aura = ctx.createRadialGradient(0, -14, 18, 0, -14, 150);
    aura.addColorStop(0, 'rgba(255, 224, 130, 0.55)');
    aura.addColorStop(0.5, 'rgba(232, 114, 38, 0.25)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -14, 150, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'fierce' || mood === 'angry') {
    const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 140);
    aura.addColorStop(0, 'rgba(218, 48, 38, 0.32)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Back cloak drape
  if (spec.cloakColor) {
    ctx.fillStyle = shadeColor(spec.cloakColor, -18);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-78, 38);
    ctx.quadraticCurveTo(-116, 100, -124, 188);
    ctx.lineTo(124, 188);
    ctx.quadraticCurveTo(116, 100, 78, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2. Back hair layer
  const hairStyle = spec.hairStyle ?? (isFemale ? 'long' : 'short');
  if (race !== 'skeleton' && race !== 'slime' && !isPatron) {
    ctx.fillStyle = shadeColor(spec.hair, -20);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    if (hairStyle === 'long' || hairStyle === 'bob') {
      const hairLen = hairStyle === 'long' ? 116 : 56;
      ctx.beginPath();
      ctx.moveTo(-54, -46);
      ctx.quadraticCurveTo(-72, 18, -68, hairLen);
      ctx.lineTo(68, hairLen);
      ctx.quadraticCurveTo(72, 18, 54, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (hairStyle === 'ponytail') {
      ctx.beginPath();
      ctx.moveTo(-12, -80);
      ctx.quadraticCurveTo(-84, -56, -78, 48);
      ctx.quadraticCurveTo(-52, 22, -46, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Shoulders, torso armor/tunic & collar
  const shoulderW = spec.stocky ? 104 : isFemale ? 84 : 96;
  ctx.fillStyle = spec.chestMain;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, 40);
  ctx.quadraticCurveTo(-shoulderW * 0.68, 48, -shoulderW, 82);
  ctx.lineTo(-shoulderW - 14, 188);
  ctx.lineTo(shoulderW + 14, 188);
  ctx.lineTo(shoulderW, 82);
  ctx.quadraticCurveTo(shoulderW * 0.68, 48, 26, 40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shading fold on torso
  ctx.fillStyle = spec.chestShadow;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 84);
  ctx.lineTo(-shoulderW - 12, 188);
  ctx.lineTo(-42, 188);
  ctx.lineTo(-36, 78);
  ctx.closePath();
  ctx.fill();

  // Body style trim & details
  if (spec.bodyStyle === 'plate' || spec.bodyStyle === 'tabard') {
    // Breastplate highlight & center ridge
    ctx.strokeStyle = spec.chestHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(0, 184);
    ctx.stroke();
    ctx.fillStyle = spec.chestTrim;
    ctx.beginPath();
    ctx.moveTo(-24, 52);
    ctx.lineTo(0, 76);
    ctx.lineTo(24, 52);
    ctx.lineTo(14, 46);
    ctx.lineTo(0, 62);
    ctx.lineTo(-14, 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (spec.bodyStyle === 'apron' || spec.bodyStyle === 'overalls') {
    // Straps + center leather/fabric apron
    ctx.fillStyle = shadeColor(spec.chestShadow, -14);
    ctx.fillRect(-38, 56, 12, 128);
    ctx.fillRect(26, 56, 12, 128);
    ctx.fillStyle = spec.chestTrim;
    ctx.fillRect(-38, 76, 12, 6);
    ctx.fillRect(26, 76, 12, 6);
  } else if (spec.bodyStyle === 'robe' || spec.bodyStyle === 'doublet' || spec.bodyStyle === 'tunic') {
    // V-collar / gilded lapel
    ctx.fillStyle = spec.chestTrim;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, 44);
    ctx.lineTo(-10, 96);
    ctx.lineTo(0, 80);
    ctx.lineTo(10, 96);
    ctx.lineTo(26, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Shoulder pauldrons
  if (spec.pauldrons) {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (shoulderW * 0.72), 68);
      ctx.rotate(side * 0.16);
      ctx.fillStyle = spec.pauldrons.main;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 24, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = spec.pauldrons.hi;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 24, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }
  } else if (spec.cloakColor) {
    // Cloak shoulder mantle + brass clasp
    ctx.fillStyle = spec.cloakColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 22, 44);
      ctx.quadraticCurveTo(side * 68, 48, side * 96, 86);
      ctx.lineTo(side * 58, 92);
      ctx.lineTo(side * 24, 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#e2bc6b';
    ctx.beginPath();
    ctx.arc(-20, 56, 6, 0, Math.PI * 2);
    ctx.arc(20, 56, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Neck & throat shadow
  const neckW = isFemale ? 14 : 18;
  ctx.fillStyle = spec.skinShadow;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.rect(-neckW, 18, neckW * 2, 34);
  ctx.fill();
  ctx.stroke();

  // 5. Ears (pointy elf / goblin / orc ears) behind head contour
  if (spec.elfEars || race === 'elf' || race === 'goblin' || race === 'orc') {
    const earLen = race === 'goblin' ? 42 : race === 'elf' ? 32 : 24;
    for (const side of [-1, 1]) {
      ctx.fillStyle = spec.skin;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 44, -22);
      ctx.quadraticCurveTo(side * (44 + earLen), -34, side * (48 + earLen), -46);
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
      ctx.ellipse(side * 48, -14, 7, 13, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 6. Face / Cranium silhouette
  ctx.fillStyle = spec.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  if (race === 'slime') {
    // Translucent anime slime head contour
    const slimeGrad = ctx.createRadialGradient(-14, -38, 8, 0, -18, 66);
    slimeGrad.addColorStop(0, '#a8ecff');
    slimeGrad.addColorStop(0.5, spec.skin);
    slimeGrad.addColorStop(1, '#2678a8');
    ctx.fillStyle = slimeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -18, 52, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (race === 'skeleton') {
    // Chiseled skull head
    ctx.fillStyle = '#ddd6c7';
    ctx.beginPath();
    ctx.moveTo(-42, -32);
    ctx.quadraticCurveTo(-48, -82, 0, -84);
    ctx.quadraticCurveTo(48, -82, 42, -32);
    ctx.lineTo(34, -2);
    ctx.lineTo(24, 24);
    ctx.lineTo(-24, 24);
    ctx.lineTo(-34, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cheekbone shadows
    ctx.fillStyle = '#8b8273';
    ctx.beginPath();
    ctx.ellipse(-24, -4, 10, 6, 0.3, 0, Math.PI * 2);
    ctx.ellipse(24, -4, 10, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic anime-fantasy jawline
    const jawY = 26;
    const cheekW = isFemale ? 44 : 47;
    ctx.beginPath();
    ctx.moveTo(-46, -34);
    ctx.quadraticCurveTo(-48, -84, 0, -84);
    ctx.quadraticCurveTo(48, -84, 46, -34);
    ctx.quadraticCurveTo(cheekW, 4, 22, 18);
    ctx.quadraticCurveTo(0, jawY + 6, -22, 18);
    ctx.quadraticCurveTo(-cheekW, 4, -46, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft cel-shade lower jaw shadow & brow highlight
    ctx.fillStyle = spec.skinShadow;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(0, 14, 30, 12, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Blush marks when shy / warm
  if ((mood === 'shy' || mood === 'warm') && race !== 'skeleton') {
    ctx.fillStyle = 'rgba(224, 92, 106, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-25, -4, 10, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(25, -4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Facial Features (Eyes, Brows, Nose, Mouth, Tusks, Beard)
  const eyeY = -18;
  const eyeSpacing = 20;
  const openRatio = Math.max(0.05, 1 - blinkAmount);

  for (const side of [-1, 1]) {
    const ex = side * eyeSpacing;
    if (race === 'skeleton') {
      // Glowing orbital sockets
      ctx.fillStyle = '#120e12';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 11, 9, side * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mood === 'angry' || mood === 'fierce' ? '#ff6448' : spec.eye;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 4.2 * openRatio, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const eyeH = mood === 'awestruck' || mood === 'startled' ? 9.5 : mood === 'wary' ? 6 : 8.2;
      const curH = eyeH * openRatio;

      // Sclera
      ctx.fillStyle = '#f6f2ea';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 10.5, Math.max(1.2, curH), 0, 0, Math.PI * 2);
      ctx.fill();

      // Iris (clipped if blinking almost closed)
      if (openRatio > 0.24) {
        ctx.fillStyle = isPatron ? '#ffd66b' : spec.eye;
        ctx.beginPath();
        ctx.arc(ex, eyeY + 0.5, Math.min(6.2, curH * 0.86), 0, Math.PI * 2);
        ctx.fill();

        // Dark pupil
        ctx.fillStyle = '#140e0b';
        ctx.beginPath();
        if (race === 'kobold' || race === 'ashborn') {
          ctx.ellipse(ex, eyeY + 0.5, 1.8, Math.min(4.4, curH * 0.65), 0, 0, Math.PI * 2);
        } else {
          ctx.arc(ex, eyeY + 0.5, Math.min(3.1, curH * 0.5), 0, Math.PI * 2);
        }
        ctx.fill();

        // Anime specular catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 2.4, eyeY - 2.2, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bold upper eyelash arc
      ctx.strokeStyle = ink;
      ctx.lineWidth = isFemale ? 3.2 : 2.6;
      ctx.beginPath();
      if (openRatio <= 0.25) {
        ctx.moveTo(ex - 10, eyeY + 1);
        ctx.quadraticCurveTo(ex, eyeY + 4, ex + 10, eyeY + 1);
      } else {
        ctx.moveTo(ex - 11, eyeY - curH * 0.35);
        ctx.quadraticCurveTo(ex, eyeY - curH - 2, ex + 11, eyeY - curH * 0.2);
      }
      ctx.stroke();

      // Expressive Eyebrows
      ctx.strokeStyle = shadeColor(spec.hair, -16);
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      if (mood === 'angry' || mood === 'fierce') {
        ctx.moveTo(ex - side * 12, eyeY - 16);
        ctx.lineTo(ex + side * 10, eyeY - 9);
      } else if (mood === 'wary') {
        ctx.moveTo(ex - 11, eyeY - 12);
        ctx.lineTo(ex + 11, eyeY - (side > 0 ? 15 : 10));
      } else if (mood === 'sad' || mood === 'shy') {
        ctx.moveTo(ex - side * 11, eyeY - 10);
        ctx.lineTo(ex + side * 10, eyeY - 16);
      } else if (mood === 'awestruck' || mood === 'startled') {
        ctx.moveTo(ex - 10, eyeY - 16);
        ctx.quadraticCurveTo(ex, eyeY - 21, ex + 10, eyeY - 16);
      } else {
        ctx.moveTo(ex - 11, eyeY - 13);
        ctx.quadraticCurveTo(ex, eyeY - 16, ex + 11, eyeY - 13);
      }
      ctx.stroke();
    }
  }

  // Nose
  ctx.strokeStyle = race === 'skeleton' ? '#5e564a' : spec.skinShadow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (race === 'skeleton') {
    ctx.fillStyle = '#181311';
    ctx.moveTo(-4, -3);
    ctx.lineTo(0, -11);
    ctx.lineTo(4, -3);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.moveTo(-2, -12);
    ctx.lineTo(-4, -2);
    ctx.lineTo(2, -1);
    ctx.stroke();
  }

  // Beard / Mustache (behind mouth highlights or framing jaw)
  if (spec.beard && race !== 'skeleton') {
    ctx.fillStyle = spec.beard;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-42, -6);
    ctx.quadraticCurveTo(-48, 28, -18, 46);
    ctx.lineTo(0, race === 'dwarf' ? 66 : 44);
    ctx.lineTo(18, 46);
    ctx.quadraticCurveTo(48, 28, 42, -6);
    ctx.quadraticCurveTo(20, 12, 0, 8);
    ctx.quadraticCurveTo(-20, 12, -42, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (race === 'dwarf') {
      // Gold beard clasp
      ctx.fillStyle = '#dfbc72';
      ctx.fillRect(-7, 46, 14, 7);
      ctx.strokeRect(-7, 46, 14, 7);
    }
  }

  // Mouth (animated gently while typing speech)
  const talkOpen = speaking ? Math.abs(Math.sin(timeSec * 14)) * 4.5 : 0;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  if (race === 'skeleton') {
    ctx.fillStyle = '#1b1512';
    ctx.fillRect(-16, 10, 32, 6 + talkOpen * 0.5);
    ctx.strokeStyle = '#d4ccb8';
    ctx.lineWidth = 1.5;
    for (let tx = -10; tx <= 10; tx += 5) {
      ctx.beginPath();
      ctx.moveTo(tx, 9);
      ctx.lineTo(tx, 17 + talkOpen * 0.4);
      ctx.stroke();
    }
  } else if (mood === 'happy' || mood === 'warm' || mood === 'awestruck') {
    ctx.fillStyle = '#782628';
    ctx.beginPath();
    ctx.moveTo(-12, 9);
    ctx.quadraticCurveTo(0, 18 + talkOpen, 12, 9);
    ctx.quadraticCurveTo(0, 10, -12, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'angry' || mood === 'fierce') {
    ctx.fillStyle = '#5c181a';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.quadraticCurveTo(0, 7 - talkOpen * 0.5, 14, 14);
    ctx.quadraticCurveTo(0, 14 + talkOpen, -14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'startled') {
    ctx.fillStyle = '#5c1c22';
    ctx.beginPath();
    ctx.ellipse(0, 12, 6, 5 + talkOpen * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'sad' || mood === 'wary') {
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.quadraticCurveTo(0, 8, 10, 13);
    ctx.stroke();
  } else {
    if (talkOpen > 1.2) {
      ctx.fillStyle = '#682024';
      ctx.beginPath();
      ctx.ellipse(0, 11, 8, 2.2 + talkOpen * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-9, 10);
      ctx.quadraticCurveTo(0, 13, 9, 10);
      ctx.stroke();
    }
  }

  // Orc / Goblin ivory tusks
  if (race === 'orc' || race === 'goblin') {
    const tuskH = race === 'orc' ? 11 : 7;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#efe5cf';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * 10, 14);
      ctx.lineTo(side * 13, 14 - tuskH);
      ctx.lineTo(side * 16, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 8. Front hair bangs framing forehead
  if (isPatron) {
    // Living solar flame hair framing Aurelion
    for (let i = -3; i <= 3; i++) {
      const fx = i * 16;
      const sway = Math.sin(timeSec * 4 + i) * 4;
      ctx.fillStyle = i % 2 === 0 ? '#ffd76b' : '#f28b30';
      ctx.strokeStyle = '#6b220d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 12, -52);
      ctx.quadraticCurveTo(fx + sway, -124 - Math.abs(i) * 4, fx + 12, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (race !== 'skeleton' && race !== 'slime') {
    ctx.fillStyle = spec.hair;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-50, -34);
    ctx.quadraticCurveTo(-50, -90, 0, -90);
    ctx.quadraticCurveTo(50, -90, 50, -34);
    ctx.lineTo(40, -28);
    ctx.lineTo(28, -48);
    ctx.lineTo(14, -30);
    ctx.lineTo(0, -48);
    ctx.lineTo(-14, -30);
    ctx.lineTo(-28, -48);
    ctx.lineTo(-40, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hair specular arc
    ctx.strokeStyle = spec.hairHi;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -56, 30, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Front side braids if braided
    if (hairStyle === 'braid') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = spec.hair;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(side * 44 - 7, -14, 14, 72, 6);
        ctx.fill();
        ctx.stroke();
        if (spec.hairRibbon) {
          ctx.fillStyle = spec.hairRibbon;
          ctx.fillRect(side * 44 - 7, 44, 14, 6);
        }
      }
    }
  }

  // 9. Horns (Ashborn / Kobold)
  if (spec.horns || race === 'ashborn' || race === 'kobold') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = race === 'kobold' ? '#523426' : '#261e28';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 24, -64);
      ctx.quadraticCurveTo(side * 56, -98, side * 46, -124);
      ctx.quadraticCurveTo(side * 38, -96, side * 14, -68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 10. Headgear (worn visibly without hiding eyes/face)
  const hg = spec.headgear;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  if (hg === 'merchant_beret') {
    ctx.save();
    ctx.translate(4, -76);
    ctx.rotate(0.14);
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#f0cf7b';
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(56, -28, 62, -10);
    ctx.quadraticCurveTo(36, 4, 22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hg === 'straw_hat') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.ellipse(0, -68, 86, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -70, 42, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#7a2222';
    ctx.fillRect(-42, -76, 84, 8);
  } else if (hg === 'ranger_hood' || hg === 'traveler_hood' || hg === 'acolyte_hood') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-58, 22);
    ctx.quadraticCurveTo(-66, -98, 0, -104);
    ctx.quadraticCurveTo(66, -98, 58, 22);
    ctx.lineTo(44, 18);
    ctx.quadraticCurveTo(50, -76, 0, -82);
    ctx.quadraticCurveTo(-50, -76, -44, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'smith_cap' || hg === 'lumber_cap') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.arc(0, -56, 48, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#a86b3a';
    ctx.fillRect(-48, -60, 96, 8);
    ctx.strokeRect(-48, -60, 96, 8);
  } else if (hg === 'steel_helm' || hg === 'barbute_helm' || hg === 'dwarf_helm' || hg === 'miner_helm') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-50, -24);
    ctx.quadraticCurveTo(-52, -94, 0, -96);
    ctx.quadraticCurveTo(52, -94, 50, -24);
    ctx.lineTo(38, -28);
    ctx.lineTo(0, -48);
    ctx.lineTo(-38, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hg === 'miner_helm') {
      ctx.fillStyle = '#ffe585';
      ctx.beginPath();
      ctx.arc(0, -68, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (spec.headgearTrim) {
      ctx.fillStyle = spec.headgearTrim;
      ctx.fillRect(-6, -92, 12, 42);
      ctx.strokeRect(-6, -92, 12, 42);
    }
  } else if (hg === 'elder_crown' || hg === 'ember_crown' || hg === 'elf_circlet') {
    ctx.fillStyle = spec.headgearMain;
    ctx.beginPath();
    ctx.moveTo(-42, -62);
    ctx.lineTo(-34, -84);
    ctx.lineTo(-16, -70);
    ctx.lineTo(0, -90);
    ctx.lineTo(16, -70);
    ctx.lineTo(34, -84);
    ctx.lineTo(42, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.headgearTrim ?? '#6ad1ff';
    ctx.beginPath();
    ctx.arc(0, -72, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

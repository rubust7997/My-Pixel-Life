import {
  Colonist,
  CropPlot,
  Enemy,
  FloatingText,
  Particle,
  Projectile,
  RemotePlayer,
  ResourceNode,
  TileType,
  WeaponKind,
  WeatherType,
  WorldDrop,
  WorldMount,
  WorldNPC,
} from '../types/game';
import { getSpriteCanvas, NAMED_SPRITES } from './pixelArt';
import { TILE_SIZE } from './worldGen';

export interface RenderState {
  time: number;
  timeOfDay: number;
  weather: WeatherType;
  getTile: (tx: number, ty: number) => TileType;
  crops: Map<string, CropPlot>;
  nodes: ResourceNode[];
  drops: WorldDrop[];
  npcs: WorldNPC[];
  colonists: Colonist[];
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  remotePlayers: Map<string, RemotePlayer>;
  player: {
    x: number;
    y: number;
    facing: number;
    aimAngle: number;
    hp: number;
    maxHp: number;
    stealthing: boolean;
    blocking: boolean;
    parryWindow: number;
    swingTimer: number;
    swingDuration: number;
    hitFlash: number;
    sprite: string[];
    weaponSprite: string[];
    weaponKind?: WeaponKind;
    shieldSprite: string[];
    activeMount: string;
    walkPhase: number;
  };
  camera: { x: number; y: number; shake: number };
  hoverTile: { tx: number; ty: number; valid: boolean; showBuildGhost: boolean; ghostTile?: TileType };
  nearestNpcId: string | null;
  mounts: WorldMount[];
  nearestMountId: string | null;
  nearestStation: { label: string; x: number; y: number } | null;
}

// Reusable offscreen lightmap canvas
let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;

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
  }
  return { lightCanvas, lightCtx };
}

function tileHash(tx: number, ty: number): number {
  const n = (tx * 73856093) ^ (ty * 19349663);
  return ((n >>> 0) % 100) / 100;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: TileType,
  tx: number,
  ty: number,
  px: number,
  py: number,
  time: number,
  getTile: (tx: number, ty: number) => TileType
) {
  const h = tileHash(tx, ty);

  if (tile === 'grass') {
    ctx.fillStyle = h > 0.65 ? '#263829' : h > 0.3 ? '#213224' : '#1d2b20';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    if (h > 0.55) {
      ctx.fillStyle = '#364f38';
      ctx.fillRect(px + Math.floor(h * 20), py + 8, 2, 4);
      ctx.fillRect(px + Math.floor(h * 14) + 6, py + 18, 2, 3);
    }
  } else if (tile === 'forest_floor') {
    ctx.fillStyle = h > 0.5 ? '#18241d' : '#141e18';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    if (h > 0.4) {
      ctx.fillStyle = '#25382c';
      ctx.fillRect(px + 6, py + 12, 3, 2);
      ctx.fillRect(px + 20, py + 22, 4, 2);
    }
  } else if (tile === 'stone_ground') {
    ctx.fillStyle = h > 0.5 ? '#2b2d36' : '#24262e';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    if (h > 0.45) {
      ctx.fillStyle = '#393c47';
      ctx.fillRect(px + 4, py + 6, 6, 4);
      ctx.fillStyle = '#1b1d24';
      ctx.fillRect(px + 18, py + 20, 5, 3);
    }
  } else if (tile === 'marsh') {
    ctx.fillStyle = h > 0.5 ? '#1c2b28' : '#172421';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    if (h > 0.6) {
      ctx.fillStyle = '#263d38';
      ctx.fillRect(px + 8, py + 10, 8, 2);
    }
  } else if (tile === 'ruin_floor') {
    ctx.fillStyle = h > 0.5 ? '#241f29' : '#1e1a22';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = '#151218';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    if (h > 0.7) {
      ctx.fillStyle = '#3a2d45';
      ctx.fillRect(px + 10, py + 10, 4, 4);
    }
  } else if (tile === 'water') {
    ctx.fillStyle = '#132738';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    const wave = Math.sin(time * 2.2 + tx * 0.8 + ty * 0.6);
    ctx.fillStyle = wave > 0.2 ? '#234763' : '#19344a';
    ctx.fillRect(px + 4, py + 8 + Math.round(wave * 2), 10, 2);
    ctx.fillRect(px + 16, py + 22 - Math.round(wave * 2), 8, 2);
  } else if (tile === 'trench') {
    ctx.fillStyle = '#1c140f';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#2e2017';
    ctx.fillRect(px, py, TILE_SIZE, 3);
    ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);
    ctx.fillStyle = '#140e0a';
    ctx.fillRect(px + 4, py + 6, TILE_SIZE - 8, TILE_SIZE - 12);
    if (h > 0.5) {
      ctx.fillStyle = '#3d2c20';
      ctx.fillRect(px + 8, py + 13, 5, 3);
      ctx.fillRect(px + 19, py + 18, 4, 2);
    }
  } else if (tile === 'irrigated_trench') {
    ctx.fillStyle = '#2e2017';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#173852';
    ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    const ripple = Math.sin(time * 3.1 + tx + ty);
    ctx.fillStyle = ripple > 0 ? '#3a7ca5' : '#26587a';
    ctx.fillRect(px + 6, py + 10 + Math.round(ripple * 1.5), 11, 2);
    ctx.fillRect(px + 15, py + 20 - Math.round(ripple * 1.5), 9, 2);
  } else if (tile === 'dirt_path') {
    ctx.fillStyle = h > 0.5 ? '#59422e' : '#523c29';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#705339';
    ctx.fillRect(px + 5, py + 7, 4, 3);
    ctx.fillRect(px + 19, py + 19, 5, 3);
    ctx.fillStyle = '#3d2c1e';
    ctx.fillRect(px + 13, py + 12, 3, 2);
  } else if (tile === 'cobble_path') {
    ctx.fillStyle = '#333642';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4e5263';
    ctx.fillRect(px + 2, py + 2, 12, 12);
    ctx.fillRect(px + 17, py + 3, 12, 11);
    ctx.fillRect(px + 3, py + 17, 13, 12);
    ctx.fillRect(px + 19, py + 17, 11, 12);
    ctx.fillStyle = '#686e82';
    ctx.fillRect(px + 4, py + 3, 8, 2);
    ctx.fillRect(px + 18, py + 4, 8, 2);
  } else if (tile === 'wood_bridge') {
    ctx.fillStyle = '#132738';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#2e1b10';
    ctx.fillRect(px + 1, py + 2, TILE_SIZE - 2, TILE_SIZE - 4);
    ctx.fillStyle = '#754627';
    for (let xOff = 3; xOff < TILE_SIZE - 4; xOff += 6) {
      ctx.fillRect(px + xOff, py + 4, 4, TILE_SIZE - 8);
    }
    ctx.fillStyle = '#9c6137';
    ctx.fillRect(px + 1, py + 2, TILE_SIZE - 2, 3);
    ctx.fillRect(px + 1, py + TILE_SIZE - 5, TILE_SIZE - 2, 3);
  } else if (tile === 'tilled_soil') {
    ctx.fillStyle = '#2d1e15';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#21150e';
    for (let r = 4; r < TILE_SIZE; r += 7) {
      ctx.fillRect(px + 2, py + r, TILE_SIZE - 4, 2);
    }
  } else if (tile === 'wood_floor') {
    ctx.fillStyle = '#573620';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#3e2515';
    ctx.fillRect(px, py + 7, TILE_SIZE, 1);
    ctx.fillRect(px, py + 15, TILE_SIZE, 1);
    ctx.fillRect(px, py + 23, TILE_SIZE, 1);
    ctx.fillRect(px + 15, py, 1, 16);
    ctx.fillRect(px + 8, py + 16, 1, 16);
  } else if (tile === 'stone_floor') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#292b33';
    ctx.fillRect(px, py + 15, TILE_SIZE, 1);
    ctx.fillRect(px + 15, py, 1, 16);
    ctx.fillRect(px + 7, py + 16, 1, 16);
    ctx.fillStyle = '#4c505e';
    ctx.fillRect(px + 2, py + 2, 11, 2);
  } else if (tile === 'wood_wall') {
    ctx.fillStyle = '#3b2316';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#693c21';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 10);
    ctx.fillStyle = '#8a522e';
    ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, 6);
    ctx.fillStyle = '#24140c';
    ctx.fillRect(px + 10, py + 2, 2, TILE_SIZE - 4);
    ctx.fillRect(px + 21, py + 2, 2, TILE_SIZE - 4);
    if (getTile(tx, ty + 1) !== 'wood_wall') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 5);
    }
  } else if (tile === 'stone_wall') {
    ctx.fillStyle = '#262830';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4b4f5e';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 10);
    ctx.fillStyle = '#6a6f82';
    ctx.fillRect(px + 3, py + 3, 12, 6);
    ctx.fillRect(px + 17, py + 3, 12, 6);
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(px + 15, py + 2, 2, 16);
    if (getTile(tx, ty + 1) !== 'stone_wall') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 6);
    }
  } else if (tile === 'gate_closed' || tile === 'gate_open') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    if (tile === 'gate_closed') {
      ctx.fillStyle = '#59331e';
      ctx.fillRect(px + 1, py + 8, TILE_SIZE - 2, 16);
      ctx.fillStyle = '#767185';
      ctx.fillRect(px + 2, py + 11, TILE_SIZE - 4, 3);
      ctx.fillRect(px + 2, py + 19, TILE_SIZE - 4, 3);
    } else {
      ctx.fillStyle = '#59331e';
      ctx.fillRect(px + 1, py + 2, 6, TILE_SIZE - 4);
      ctx.fillRect(px + TILE_SIZE - 7, py + 2, 6, TILE_SIZE - 4);
    }
  } else if (tile === 'torch_post') {
    ctx.fillStyle = '#213224';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#473023';
    ctx.fillRect(px + 13, py + 12, 6, 16);
    const flicker = Math.sin(time * 12 + tx * 3) * 1.5;
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 12, py + 6 + flicker * 0.4, 8, 8);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 14, py + 7, 4, 5);
  } else if (tile === 'hearth') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#5c6070';
    ctx.fillRect(px + 4, py + 6, 24, 20);
    ctx.fillStyle = '#24140c';
    ctx.fillRect(px + 8, py + 10, 16, 12);
    const f = Math.sin(time * 10) * 1.5;
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 9, py + 8 + f * 0.5, 14, 11);
    ctx.fillStyle = '#f29d38';
    ctx.fillRect(px + 11, py + 7 - f * 0.4, 10, 9);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 13, py + 9, 6, 6);
  } else if (tile === 'watchtower') {
    ctx.fillStyle = '#3a3d47';
    ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#59331e';
    ctx.fillRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
    ctx.fillStyle = '#f29d38';
    ctx.fillRect(px + 12, py + 10, 8, 8);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 14, py + 12, 4, 4);
  } else if (tile === 'forge') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#262129';
    ctx.fillRect(px + 4, py + 8, 24, 18);
    ctx.fillStyle = '#e05545';
    ctx.fillRect(px + 8, py + 12, 10, 8);
    ctx.fillStyle = '#f7d66d';
    ctx.fillRect(px + 10, py + 14, 6, 4);
    ctx.fillStyle = '#767185';
    ctx.fillRect(px + 20, py + 11, 6, 10);
  } else if (tile === 'smelter') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4b4f5e';
    ctx.fillRect(px + 4, py + 3, 24, 25);
    ctx.fillStyle = '#141013';
    ctx.fillRect(px + 10, py + 15, 12, 11);
    const glow = Math.sin(time * 9) * 0.15 + 0.85;
    ctx.fillStyle = `rgba(242, 157, 56, ${glow})`;
    ctx.fillRect(px + 12, py + 18, 8, 7);
    ctx.fillStyle = '#262830';
    ctx.fillRect(px + 10, py + 1, 12, 5);
  } else if (tile === 'anvil') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#59331e';
    ctx.fillRect(px + 9, py + 16, 14, 12);
    ctx.fillStyle = '#262129';
    ctx.fillRect(px + 5, py + 10, 22, 7);
    ctx.fillStyle = '#b4b7c4';
    ctx.fillRect(px + 7, py + 11, 16, 3);
  } else if (tile === 'mill') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#59331e';
    ctx.fillRect(px + 3, py + 4, 26, 24);
    ctx.fillStyle = '#d6cfb8';
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#454857';
    ctx.beginPath();
    ctx.arc(px + 16, py + 16, 11, 0, Math.PI * 2);
    ctx.fill();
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
  } else if (tile === 'guild_board') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#473023';
    ctx.fillRect(px + 4, py + 5, 24, 22);
    ctx.fillStyle = '#cfa16b';
    ctx.fillRect(px + 6, py + 7, 9, 10);
    ctx.fillStyle = '#e8e6e1';
    ctx.fillRect(px + 17, py + 8, 9, 9);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(px + 9, py + 7, 3, 3);
  } else if (tile === 'bedroll') {
    ctx.fillStyle = '#573620';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#693c21';
    ctx.fillRect(px + 5, py + 4, 22, 24);
    ctx.fillStyle = '#a62b2b';
    ctx.fillRect(px + 7, py + 10, 18, 16);
    ctx.fillStyle = '#e8e6e1';
    ctx.fillRect(px + 8, py + 5, 16, 5);
  } else if (tile === 'alchemy_altar' || tile === 'chest') {
    ctx.fillStyle = '#3e414d';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = tile === 'chest' ? '#8a522e' : '#4d2b66';
    ctx.fillRect(px + 6, py + 8, 20, 16);
    ctx.fillStyle = '#cfa16b';
    ctx.fillRect(px + 14, py + 14, 4, 4);
  }
}

function drawCrop(ctx: CanvasRenderingContext2D, crop: CropPlot, px: number, py: number) {
  const colorMap = {
    wheat: ['#6b8e3e', '#99b84f', '#cfa16b', '#f0c965'],
    sunroot: ['#567d46', '#7ba644', '#d99a26', '#f7d66d'],
    nightshade: ['#384f3a', '#4a3d66', '#6b3e82', '#b678db'],
    ironbark: ['#4a3423', '#5c4128', '#3c613f', '#58825a'],
  };
  const col = colorMap[crop.type][Math.min(3, crop.stage)];
  ctx.fillStyle = col;
  const size = 4 + crop.stage * 3;
  ctx.fillRect(px + 8, py + 24 - size, 4, size);
  ctx.fillRect(px + 18, py + 22 - size, 4, size);
  if (crop.stage >= 2) {
    ctx.fillRect(px + 13, py + 20 - size, 4, size);
  }
  if (crop.watered) {
    ctx.fillStyle = 'rgba(99, 166, 201, 0.35)';
    ctx.fillRect(px + 3, py + 27, 26, 2);
  }
}

function drawResourceNode(ctx: CanvasRenderingContext2D, node: ResourceNode, time: number) {
  const px = node.tx * TILE_SIZE;
  const py = node.ty * TILE_SIZE;
  const shake = node.hitFlash > 0 ? Math.sin(time * 55) * 2 : 0;
  ctx.save();
  ctx.translate(px + shake, py);

  if (node.type === 'oak_tree' || node.type === 'pine_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(4, 24, 24, 6);
    ctx.fillStyle = '#3b2316';
    ctx.fillRect(12, 14, 8, 14);
    ctx.fillStyle = '#693c21';
    ctx.fillRect(14, 15, 3, 12);
    if (node.type === 'oak_tree') {
      ctx.fillStyle = '#141013';
      ctx.fillRect(3, -4, 26, 20);
      ctx.fillStyle = '#25472f';
      ctx.fillRect(5, -2, 22, 16);
      ctx.fillStyle = '#3b6b42';
      ctx.fillRect(7, 0, 14, 9);
    } else {
      ctx.fillStyle = '#141013';
      ctx.fillRect(6, -8, 20, 24);
      ctx.fillStyle = '#173026';
      ctx.fillRect(8, -5, 16, 19);
      ctx.fillStyle = '#264d3c';
      ctx.fillRect(11, -3, 10, 10);
    }
  } else if (node.type === 'stone_outcrop' || node.type === 'iron_vein' || node.type === 'runestone_vein') {
    ctx.fillStyle = '#141013';
    ctx.fillRect(4, 10, 24, 18);
    ctx.fillStyle = '#454857';
    ctx.fillRect(6, 12, 20, 14);
    ctx.fillStyle = '#686d80';
    ctx.fillRect(8, 13, 12, 6);
    if (node.type === 'iron_vein') {
      ctx.fillStyle = '#b8764b';
      ctx.fillRect(9, 17, 5, 4);
      ctx.fillRect(18, 14, 4, 4);
    } else if (node.type === 'runestone_vein') {
      ctx.fillStyle = '#63a6c9';
      ctx.fillRect(10, 14, 5, 6);
      ctx.fillRect(18, 17, 4, 5);
    }
  } else if (node.type === 'berry_bush') {
    ctx.fillStyle = '#141013';
    ctx.fillRect(6, 10, 20, 16);
    ctx.fillStyle = '#2d5735';
    ctx.fillRect(8, 12, 16, 12);
    ctx.fillStyle = '#e05545';
    ctx.fillRect(10, 15, 3, 3);
    ctx.fillRect(18, 14, 3, 3);
    ctx.fillRect(14, 19, 3, 3);
  } else if (node.type === 'shadow_herb') {
    ctx.fillStyle = '#2a3d33';
    ctx.fillRect(10, 16, 12, 10);
    ctx.fillStyle = '#b678db';
    ctx.fillRect(12, 12, 3, 5);
    ctx.fillRect(17, 14, 3, 5);
  } else if (node.type === 'crypt_obelisk') {
    ctx.fillStyle = '#141013';
    ctx.fillRect(8, 0, 16, 28);
    ctx.fillStyle = '#2c2538';
    ctx.fillRect(10, 2, 12, 24);
    ctx.fillStyle = '#b678db';
    ctx.fillRect(14, 8, 4, 8);
  }

  if (node.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(4, 2, 24, 26);
  }
  ctx.restore();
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

  const shakeX = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake * 8 : 0;
  const shakeY = state.camera.shake > 0 ? (Math.random() - 0.5) * state.camera.shake * 8 : 0;
  const camX = Math.round(state.camera.x - width / 2 + shakeX);
  const camY = Math.round(state.camera.y - height / 2 + shakeY);

  const startTx = Math.floor(camX / TILE_SIZE) - 1;
  const endTx = Math.ceil((camX + width) / TILE_SIZE) + 1;
  const startTy = Math.floor(camY / TILE_SIZE) - 1;
  const endTy = Math.ceil((camY + height) / TILE_SIZE) + 1;

  ctx.save();
  ctx.translate(-camX, -camY);

  // 1. Render Terrain & Structures (Unbounded Infinite World)
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = state.getTile(tx, ty);
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      drawTile(ctx, tile, tx, ty, px, py, state.time, state.getTile);

      const crop = state.crops.get(`${tx},${ty}`);
      if (crop) {
        drawCrop(ctx, crop, px, py);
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
        state.getTile
      );
      ctx.globalAlpha = 1;
    }
  }

  // 2. Render Resource Nodes in View
  for (const node of state.nodes) {
    if (node.tx >= startTx - 1 && node.tx <= endTx + 1 && node.ty >= startTy - 1 && node.ty <= endTy + 1) {
      drawResourceNode(ctx, node, state.time);
    }
  }

  // 2b. Physical Ground Drop Sprites
  for (const drop of state.drops) {
    const bob = Math.sin(state.time * 4.5 + drop.x * 0.1) * 2.5;
    const sprite = getSpriteCanvas(NAMED_SPRITES[drop.spriteKey] || NAMED_SPRITES.gold_coin);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(Math.round(drop.x - 6), Math.round(drop.y + 6), 12, 3);
    ctx.fillStyle = drop.kind === 'soul_shard' ? 'rgba(182, 120, 219, 0.25)' : 'rgba(247, 214, 109, 0.22)';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprite, Math.round(drop.x - 8), Math.round(drop.y - 8 + bob), 16, 16);
  }

  // 3. Y-Sorted Actors (NPCs, Mounts, Colonists, Enemies, Remote Players, Local Player)
  type DrawActor = { y: number; draw: () => void };
  const actors: DrawActor[] = [];

  for (const npc of state.npcs) {
    if (npc.recruited) continue;
    const ntx = Math.floor(npc.x / TILE_SIZE);
    const nty = Math.floor(npc.y / TILE_SIZE);
    if (ntx < startTx - 3 || ntx > endTx + 3 || nty < startTy - 3 || nty > endTy + 3) continue;
    actors.push({
      y: npc.y,
      draw: () => {
        const sprite = getSpriteCanvas(NAMED_SPRITES[npc.spriteKey] || NAMED_SPRITES.merchant);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(npc.x - 10, npc.y + 10, 20, 5);
        ctx.drawImage(sprite, Math.round(npc.x - 16), Math.round(npc.y - 18), 32, 32);

        if (state.nearestNpcId === npc.id) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(npc.x - 16, npc.y - 18, 32, 32);
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(npc.x - 42, npc.y - 34, 84, 13);
          ctx.fillStyle = '#f7d66d';
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`[E] ${npc.name.split(' ')[0]}`, npc.x, npc.y - 24);
        }
      },
    });
  }

  for (const m of state.mounts) {
    actors.push({
      y: m.y,
      draw: () => {
        const mSprite = getSpriteCanvas(NAMED_SPRITES[m.mountId] || NAMED_SPRITES.ashwood_steed);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(m.x - 13, m.y + 10, 26, 6);
        ctx.save();
        ctx.translate(Math.round(m.x), Math.round(m.y));
        ctx.scale(m.facing, 1);
        ctx.drawImage(mSprite, -18, -16, 36, 36);
        ctx.restore();

        if (state.nearestMountId === m.id) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(m.x - 18, m.y - 16, 36, 34);
          ctx.fillStyle = '#0d0f14';
          ctx.fillRect(m.x - 50, m.y - 34, 100, 14);
          ctx.fillStyle = '#f7d66d';
          ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(m.ownerId ? `[V] Mount ${m.name.split(' ')[0]}` : `Stable: ${m.name}`, m.x, m.y - 24);
        }
      },
    });
  }

  for (const col of state.colonists) {
    actors.push({
      y: col.y,
      draw: () => {
        const sprite = getSpriteCanvas(NAMED_SPRITES[col.spriteKey] || NAMED_SPRITES.vanguard);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(col.x - 10, col.y + 10, 20, 5);
        ctx.save();
        ctx.translate(Math.round(col.x), Math.round(col.y));
        ctx.scale(col.facing, 1);
        ctx.drawImage(sprite, -16, -18, 32, 32);
        ctx.restore();
        if (col.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,80,80,0.45)';
          ctx.fillRect(col.x - 12, col.y - 14, 24, 24);
        }
        if (col.hp < col.maxHp) {
          ctx.fillStyle = '#141013';
          ctx.fillRect(col.x - 14, col.y - 24, 28, 4);
          ctx.fillStyle = '#598c4e';
          ctx.fillRect(col.x - 13, col.y - 23, Math.round(26 * (col.hp / col.maxHp)), 2);
        }
      },
    });
  }

  for (const en of state.enemies) {
    actors.push({
      y: en.y,
      draw: () => {
        const sprite = getSpriteCanvas(NAMED_SPRITES[en.kind] || NAMED_SPRITES.corpse);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(en.x - 10, en.y + 10, 20, 5);

        if (en.windupTimer > 0) {
          ctx.strokeStyle = en.kind === 'necromancer' ? '#b678db' : '#e05545';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(en.x, en.y, 16 + Math.sin(state.time * 28) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(Math.round(en.x), Math.round(en.y));
        ctx.scale(en.facing, 1);
        const scale = en.isBoss ? 40 : en.kind === 'crypt_knight' ? 36 : 32;
        ctx.drawImage(sprite, -scale / 2, -scale / 2 - 2, scale, scale);
        ctx.restore();

        if (en.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(en.x - 12, en.y - 14, 24, 24);
        }
        if (en.staggerTimer > 0) {
          ctx.fillStyle = '#f7d66d';
          ctx.font = '700 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('STAGGER', en.x, en.y - 31);
        }
        if (en.hp < en.maxHp || en.isBoss || en.level > 1) {
          ctx.fillStyle = en.isBoss ? '#f7d66d' : '#b8b3a8';
          ctx.font = '600 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Lv.${en.level}`, en.x, en.y - (en.hp < en.maxHp ? 27 : 21));
        }
        if (en.hp < en.maxHp) {
          ctx.fillStyle = '#141013';
          ctx.fillRect(en.x - 14, en.y - 23, 28, 4);
          ctx.fillStyle = '#e05545';
          ctx.fillRect(en.x - 13, en.y - 22, Math.round(26 * (en.hp / en.maxHp)), 2);
        }
      },
    });
  }

  for (const rp of state.remotePlayers.values()) {
    actors.push({
      y: rp.y,
      draw: () => {
        const sprite = getSpriteCanvas(rp.sprite.length === 256 ? rp.sprite : NAMED_SPRITES.hero);
        ctx.save();
        if (rp.stealthing) ctx.globalAlpha = 0.55;
        ctx.translate(Math.round(rp.x), Math.round(rp.y));
        ctx.scale(rp.facing, 1);
        ctx.drawImage(sprite, -16, -18, 32, 32);
        ctx.restore();
        ctx.fillStyle = '#f7d66d';
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rp.name, rp.x, rp.y - 22);
      },
    });
  }

  // Local Player
  actors.push({
    y: state.player.y,
    draw: () => {
      const p = state.player;
      const sprite = getSpriteCanvas(p.sprite.length === 256 ? p.sprite : NAMED_SPRITES.hero);
      const bob = Math.sin(p.walkPhase * 10) * 1.5;

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(p.x - 10, p.y + 10, 20, 5);

      ctx.save();
      if (p.stealthing) ctx.globalAlpha = 0.55;
      ctx.translate(Math.round(p.x), Math.round(p.y + bob));
      ctx.scale(p.facing, p.stealthing ? 0.88 : 1);
      if (p.activeMount && p.activeMount !== 'none' && NAMED_SPRITES[p.activeMount]) {
        const mSprite = getSpriteCanvas(NAMED_SPRITES[p.activeMount]);
        ctx.drawImage(mSprite, -18, -10, 36, 36);
        ctx.drawImage(sprite, -15, -24, 30, 30);
      } else {
        ctx.drawImage(sprite, -16, -18, 32, 32);
      }
      ctx.restore();

      if (p.hitFlash > 0) {
        ctx.fillStyle = 'rgba(224, 85, 69, 0.55)';
        ctx.fillRect(p.x - 12, p.y - 14, 24, 24);
      }

      // Weapon swing visual (thrust for spear/knuckles/dagger, wide arc for sword/axe/mace)
      if (p.swingTimer > 0) {
        const progress = 1 - p.swingTimer / Math.max(0.05, p.swingDuration);
        const wKind = p.weaponKind ?? 'sword';
        const wSprite = getSpriteCanvas(p.weaponSprite.length === 256 ? p.weaponSprite : NAMED_SPRITES.sword);

        if (wKind === 'spear' || wKind === 'knuckles' || wKind === 'dagger') {
          const reachDist = wKind === 'spear' ? 16 + Math.sin(progress * Math.PI) * 26 : 14 + Math.sin(progress * Math.PI) * 14;
          ctx.save();
          ctx.translate(p.x + Math.cos(p.aimAngle) * reachDist, p.y + Math.sin(p.aimAngle) * reachDist);
          ctx.rotate(p.aimAngle + Math.PI / 4);
          ctx.drawImage(wSprite, -11, -11, 22, 22);
          ctx.restore();
        } else {
          const swingOffset = (progress - 0.5) * (wKind === 'axe' || wKind === 'mace' ? 1.9 : 1.6);
          const angle = p.aimAngle + swingOffset;
          ctx.save();
          ctx.translate(p.x + Math.cos(angle) * 19, p.y + Math.sin(angle) * 19);
          ctx.rotate(angle + Math.PI / 4);
          ctx.drawImage(wSprite, -11, -11, 22, 22);
          ctx.restore();

          ctx.strokeStyle = wKind === 'axe' ? 'rgba(224, 85, 69, 0.55)' : 'rgba(247, 214, 109, 0.55)';
          ctx.lineWidth = wKind === 'axe' || wKind === 'mace' ? 4 : 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 26, p.aimAngle - 0.9, p.aimAngle + 0.9);
          ctx.stroke();
        }
      }

      if (p.blocking) {
        const sSprite = getSpriteCanvas(p.shieldSprite.length === 256 ? p.shieldSprite : NAMED_SPRITES.shield);
        const bx = p.x + Math.cos(p.aimAngle) * 14;
        const by = p.y + Math.sin(p.aimAngle) * 14;
        ctx.drawImage(sSprite, Math.round(bx - 9), Math.round(by - 9), 18, 18);
        if (p.parryWindow > 0) {
          ctx.strokeStyle = '#f7d66d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    },
  });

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
    if (proj.sprite && proj.sprite.length === 256) {
      const s = getSpriteCanvas(proj.sprite);
      ctx.drawImage(s, Math.round(proj.x - 10), Math.round(proj.y - 10), 20, 20);
    } else {
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // End world space

  // 6. Project Zomboid-Inspired Dynamic Darkness & Fog-of-War Lightmap
  const { lightCanvas: lc, lightCtx: lctx } = ensureLightCanvas(width, height);
  if (lctx) {
    let darkness = 0.08;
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

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lc.width, lc.height);
    lctx.fillStyle =
      state.weather === 'blood_moon'
        ? `rgba(28, 7, 14, ${darkness})`
        : `rgba(7, 9, 15, ${darkness})`;
    lctx.fillRect(0, 0, lc.width, lc.height);

    lctx.globalCompositeOperation = 'destination-out';
    const cutLight = (wx: number, wy: number, radius: number) => {
      const sx = (wx - camX) / 2;
      const sy = (wy - camY) / 2;
      const sr = radius / 2;
      if (sx + sr < 0 || sy + sr < 0 || sx - sr > lc.width || sy - sr > lc.height) return;
      const grad = lctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.6, 'rgba(0,0,0,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, sr, 0, Math.PI * 2);
      lctx.fill();
    };

    const playerLightRadius = state.weather === 'fog' ? 145 : 205;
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
        const t = state.getTile(tx, ty);
        if (t === 'hearth') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 260 + Math.sin(state.time * 6) * 8);
        } else if (t === 'torch_post' || t === 'watchtower') {
          cutLight(tx * TILE_SIZE + 16, ty * TILE_SIZE + 16, 165 + Math.sin(state.time * 8 + tx) * 6);
        }
      }
    }

    for (const proj of state.projectiles) {
      if (proj.element) cutLight(proj.x, proj.y, 75);
    }

    ctx.drawImage(lc, 0, 0, width, height);
  }

  // 7. Persistent Weather Overlay (Rain / Fog / Frost / Blood Moon)
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(148, 184, 214, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const rx = ((i * 97 + state.time * 420) % (width + 80)) - 40;
      const ry = ((i * 53 + state.time * 780) % (height + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 16);
    }
    ctx.stroke();
  } else if (state.weather === 'frost_gale') {
    ctx.fillStyle = 'rgba(215, 236, 250, 0.55)';
    for (let i = 0; i < 75; i++) {
      const sx = ((i * 113 + state.time * 120) % width);
      const sy = ((i * 71 + state.time * 95) % height);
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

  // 8. Floating Combat & Harvest Text (above darkness for readability)
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const ft of state.floatingTexts) {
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
}

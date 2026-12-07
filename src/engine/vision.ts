import { Enemy, TileType, WorldNPC } from '../types/game';
import { TILE_SIZE } from './worldGen';

export function isTileOpaque(tile: TileType): boolean {
  return (
    tile === 'wood_wall' ||
    tile === 'wood_palisade' ||
    tile === 'stone_wall' ||
    tile === 'brick_wall' ||
    tile === 'wood_roof' ||
    tile === 'stone_roof' ||
    tile === 'door' ||
    tile === 'gate_closed' ||
    tile === 'watchtower'
  );
}

export function normalizeAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res > Math.PI) res -= Math.PI * 2;
  if (res < -Math.PI) res += Math.PI * 2;
  return res;
}

export function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export function rotateTowardsAngle(current: number, target: number, maxStep: number): number {
  const diff = angleDiff(target, current);
  if (Math.abs(diff) <= maxStep) return normalizeAngle(target);
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

export function hasLineOfSight(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  getTile: (tx: number, ty: number) => TileType,
  stepPx = 10
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist <= 16) return true;

  const startTx = Math.floor(x0 / TILE_SIZE);
  const startTy = Math.floor(y0 / TILE_SIZE);
  const endTx = Math.floor(x1 / TILE_SIZE);
  const endTy = Math.floor(y1 / TILE_SIZE);

  const steps = Math.ceil(dist / stepPx);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x0 + dx * t;
    const sy = y0 + dy * t;
    const tx = Math.floor(sx / TILE_SIZE);
    const ty = Math.floor(sy / TILE_SIZE);
    if ((tx === startTx && ty === startTy) || (tx === endTx && ty === endTy)) {
      continue;
    }
    if (isTileOpaque(getTile(tx, ty))) {
      return false;
    }
  }
  return true;
}

export function castVisionRay(
  x0: number,
  y0: number,
  angle: number,
  maxRange: number,
  getTile: (tx: number, ty: number) => TileType,
  stepPx = 8
): { x: number; y: number; hitWall: boolean } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const startTx = Math.floor(x0 / TILE_SIZE);
  const startTy = Math.floor(y0 / TILE_SIZE);

  for (let d = stepPx; d <= maxRange; d += stepPx) {
    const sx = x0 + cos * d;
    const sy = y0 + sin * d;
    const tx = Math.floor(sx / TILE_SIZE);
    const ty = Math.floor(sy / TILE_SIZE);
    if (tx === startTx && ty === startTy) continue;
    if (isTileOpaque(getTile(tx, ty))) {
      const hitDist = Math.max(4, d - stepPx * 0.45);
      return {
        x: x0 + cos * hitDist,
        y: y0 + sin * hitDist,
        hitWall: true,
      };
    }
  }

  return {
    x: x0 + cos * maxRange,
    y: y0 + sin * maxRange,
    hitWall: false,
  };
}

export function isPointInVisionCone(
  ox: number,
  oy: number,
  lookAngle: number,
  halfAngle: number,
  range: number,
  px: number,
  py: number,
  getTile: (tx: number, ty: number) => TileType
): boolean {
  const dx = px - ox;
  const dy = py - oy;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  if (dist > 10) {
    const angToTarget = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(angToTarget, lookAngle)) > halfAngle) {
      return false;
    }
  }
  return hasLineOfSight(ox, oy, px, py, getTile);
}

export function getEnemyVisionParams(en: Enemy): { range: number; halfAngle: number } {
  const eliteRange = en.isElite ? 35 : 0;
  const eliteArc = en.isElite ? 0.08 : 0;
  switch (en.kind) {
    case 'fog_stalker':
    case 'dire_bat':
      return { range: (en.detectRange ?? 295) + eliteRange, halfAngle: 0.62 + eliteArc };
    case 'plague_rider':
      return { range: (en.detectRange ?? 310) + eliteRange, halfAngle: 0.58 + eliteArc };
    case 'necromancer':
    case 'bone_archer':
      return { range: (en.detectRange ?? 275) + eliteRange, halfAngle: 0.54 + eliteArc };
    case 'demon_king':
      return { range: (en.detectRange ?? 460) + eliteRange, halfAngle: Math.PI };
    case 'demon_general':
      return { range: (en.detectRange ?? 360) + eliteRange, halfAngle: 0.95 };
    case 'kobold_scout':
      return { range: (en.detectRange ?? 275) + eliteRange, halfAngle: 0.6 + eliteArc };
    case 'mimic_chest':
      return { range: (en.detectRange ?? 165) + eliteRange, halfAngle: Math.PI };
    case 'wraith':
      return { range: (en.detectRange ?? 265) + eliteRange, halfAngle: 0.68 + eliteArc };
    default:
      return { range: (en.detectRange ?? 225) + eliteRange, halfAngle: 0.52 + eliteArc };
  }
}

export function getNpcVisionParams(npc: WorldNPC): { range: number; halfAngle: number } {
  if (npc.schedulePhase === 'rest') {
    return { range: 74, halfAngle: 0.42 };
  }
  if (npc.occupation === 'guard' || npc.isElder) {
    return { range: 220, halfAngle: 0.62 };
  }
  return { range: 180, halfAngle: 0.55 };
}

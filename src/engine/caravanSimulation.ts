import type { TradeCaravan } from '../types/game';
import { TILE_SIZE } from './worldGen';

export const CARAVAN_SIMULATION_RADIUS_TILES = 40;
export const CARAVAN_VIRTUAL_BLOCK_TILES = 16;
export const CARAVAN_VIRTUAL_UPDATE_SECONDS = 4;

const caravanSimulationRadius = TILE_SIZE * CARAVAN_SIMULATION_RADIUS_TILES;
const caravanSimulationRadiusSquared = caravanSimulationRadius * caravanSimulationRadius;
const caravanBlockSize = TILE_SIZE * CARAVAN_VIRTUAL_BLOCK_TILES;

type CaravanPosition = Pick<TradeCaravan, 'x' | 'y'> &
  Partial<Pick<TradeCaravan, 'virtualized' | 'virtualBlockX' | 'virtualBlockY'>>;
type CaravanPresence = CaravanPosition & Pick<TradeCaravan, 'id' | 'status'>;

function getCaravanPresencePosition(caravan: CaravanPosition): { x: number; y: number } {
  if (
    caravan.virtualized &&
    caravan.virtualBlockX !== undefined &&
    caravan.virtualBlockY !== undefined
  ) {
    return {
      x: (caravan.virtualBlockX + 0.5) * caravanBlockSize,
      y: (caravan.virtualBlockY + 0.5) * caravanBlockSize,
    };
  }
  return { x: caravan.x, y: caravan.y };
}

export function isCaravanNearPlayer(
  caravan: Pick<TradeCaravan, 'x' | 'y'> &
    Partial<Pick<TradeCaravan, 'virtualized' | 'virtualBlockX' | 'virtualBlockY'>>,
  playerX: number,
  playerY: number
): boolean {
  const position = getCaravanPresencePosition(caravan);
  const dx = position.x - playerX;
  const dy = position.y - playerY;
  return dx * dx + dy * dy <= caravanSimulationRadiusSquared;
}

export function getNearbyCaravanToMaterialize(
  caravans: readonly CaravanPresence[],
  playerX: number,
  playerY: number
): string | null {
  let nearestTravelingId: string | null = null;
  let nearestTravelingDistance = Infinity;
  let nearestCaravanId: string | null = null;
  let nearestCaravanDistance = Infinity;

  for (const caravan of caravans) {
    if (!isCaravanNearPlayer(caravan, playerX, playerY)) continue;
    const position = getCaravanPresencePosition(caravan);
    const dx = position.x - playerX;
    const dy = position.y - playerY;
    const distance = dx * dx + dy * dy;
    if (distance < nearestCaravanDistance) {
      nearestCaravanId = caravan.id;
      nearestCaravanDistance = distance;
    }

    if (caravan.status === 'traveling_outbound' || caravan.status === 'traveling_return') {
      if (distance < nearestTravelingDistance) {
        nearestTravelingId = caravan.id;
        nearestTravelingDistance = distance;
      }
    }
  }

  return nearestTravelingId ?? nearestCaravanId;
}

export function getCaravanVirtualBlock(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.floor(x / caravanBlockSize),
    y: Math.floor(y / caravanBlockSize),
  };
}

export function advanceVirtualCaravanPosition(
  x: number,
  y: number,
  targetX: number,
  targetY: number,
  maxDistance: number
): { x: number; y: number; arrived: boolean } {
  const dx = targetX - x;
  const dy = targetY - y;
  const distance = Math.hypot(dx, dy);
  if (distance <= maxDistance || distance === 0) {
    return { x: targetX, y: targetY, arrived: true };
  }

  const ratio = Math.max(0, maxDistance) / distance;
  return { x: x + dx * ratio, y: y + dy * ratio, arrived: false };
}

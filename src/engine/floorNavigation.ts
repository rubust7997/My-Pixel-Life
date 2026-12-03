import type { TileType } from '../types/game';

export interface FloorTileGrid {
  width: number;
  height: number;
  tiles: readonly TileType[];
}

export function findNearestWalkableAdjacentTile(
  floor: FloorTileGrid,
  tx: number,
  ty: number,
  isBlocked: (tile: TileType, tx: number, ty: number) => boolean
): { tx: number; ty: number } | null {
  for (let distance = 1; distance < floor.width + floor.height; distance++) {
    for (let dy = -distance; dy <= distance; dy++) {
      const dx = distance - Math.abs(dy);
      const candidateXs = dx === 0 ? [tx] : [tx - dx, tx + dx];
      for (const candidateX of candidateXs) {
        const candidateY = ty + dy;
        if (
          candidateX <= 0 ||
          candidateY <= 0 ||
          candidateX >= floor.width - 1 ||
          candidateY >= floor.height - 1
        ) {
          continue;
        }
        const tile = floor.tiles[candidateY * floor.width + candidateX];
        if (tile !== undefined && !isBlocked(tile, candidateX, candidateY)) {
          return { tx: candidateX, ty: candidateY };
        }
      }
    }
  }
  return null;
}

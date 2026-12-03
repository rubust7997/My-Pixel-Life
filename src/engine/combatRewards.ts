export type EnemyKillSource = 'player' | 'colonist' | 'player_tower' | 'village_tower';

export function isPlayerKillSource(source: string): boolean {
  return source === 'player';
}

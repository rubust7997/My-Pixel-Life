import { FloorMapData, TileType, WeatherType, WorldNPC } from '../types/game';
import { isTileSolid } from './worldGen';

export type DayPhase = 'Day' | 'Dusk' | 'Night' | 'Dawn';

export interface TavernTaproomSpot {
  tx: number;
  ty: number;
  faceTx: number;
  faceTy: number;
  priority: number;
}

export const TAVERN_DRINK_IDS = [
  'tavern_ale',
  'honey_mead',
  'berry_cider',
  'table_ale',
] as const;

export const TAVERN_SNACK_IDS = [
  'spiced_sausage',
  'honey_cake',
  'meat_pie',
  'mutton_stew',
  'grain_pottage',
  'barley_loaf',
  'bread',
  'cheese',
] as const;

const TAVERN_DRINK_SET = new Set<string>(TAVERN_DRINK_IDS);

export function isTavernDrinkItem(itemId?: string): boolean {
  return Boolean(itemId && TAVERN_DRINK_SET.has(itemId));
}

/**
 * Natural medieval tavern hours:
 * - Late afternoon lull: 0.46 <= timeOfDay < 0.54 (occasional drop-in)
 * - Dusk evening rush:   0.54 <= timeOfDay < 0.64 (prime pub hour)
 * - Early night rounds:  0.64 <= timeOfDay < 0.76 (nightcaps & hearth songs)
 * Deep night (0.76..0.94) & Dawn return townsfolk home to rest/work.
 */
export function isTavernSocialWindow(timeOfDay: number, phase: DayPhase): boolean {
  if (phase === 'Dusk') return true;
  if (phase === 'Night') return timeOfDay >= 0.64 && timeOfDay < 0.76;
  if (phase === 'Day') return timeOfDay >= 0.46 && timeOfDay < 0.54;
  return false;
}

export function isTavernCurfew(timeOfDay: number, phase: DayPhase): boolean {
  return phase === 'Night' && timeOfDay >= 0.76;
}

export function canNpcVisitTavern(
  npc: WorldNPC,
  isActiveGuard: boolean,
  localSiegeThreat: boolean,
  hasOpenTownListing: boolean
): boolean {
  if (npc.dead || npc.recruited || (npc.downedTimer ?? 0) > 0) return false;
  if (isActiveGuard || localSiegeThreat || hasOpenTownListing) return false;
  if (!npc.townName) return false;
  if (npc.faction === 'patron' || npc.factionId === 'ashen_order') return false;
  if (npc.occupation === 'tavernkeeper') return false;
  if (npc.mineWorkTimer && npc.mineWorkTimer > 0) return false;
  if (npc.occupation === 'fisherman' && (npc.fishingTimer ?? 0) > 0) return false;
  if (npc.carryItem && !isTavernDrinkItem(npc.carryItem)) return false;
  return true;
}

export function getTavernVisitChance(
  timeOfDay: number,
  phase: DayPhase,
  weather: WeatherType,
  occupation?: WorldNPC['occupation']
): number {
  if (weather === 'blood_moon') return 0;
  if (!isTavernSocialWindow(timeOfDay, phase)) return 0;

  let base = 0;
  if (phase === 'Dusk') base = 0.58;
  else if (phase === 'Night') base = 0.42;
  else base = 0.18;

  if (weather === 'rain') base += 0.12;
  else if (weather === 'frost_gale') base += 0.06;

  if (occupation === 'elder' || occupation === 'scholar') {
    base *= 0.78;
  } else if (occupation === 'brewer' || occupation === 'villager' || occupation === 'merchant') {
    base *= 1.1;
  }

  return Math.max(0, Math.min(0.82, base));
}

const FOCAL_TAVERN_TILES = new Set<TileType>(['oak_stool', 'oak_bench', 'wood_table', 'hearth']);

/**
 * Scans a tavern floor ONCE (meant to be cached per interior zoneId) and returns
 * walkable spots in the common taproom near stools, benches, tables, and the hearth,
 * avoiding back-of-house rooms (NW brewroom, NE kitchen, SE stairwell alcove).
 */
export function collectTavernTaproomSpots(fm: FloorMapData): TavernTaproomSpot[] {
  const { width, height, tiles } = fm;
  const cx = Math.floor(width / 2);
  const readTile = (tx: number, ty: number): TileType => {
    if (tx < 0 || ty < 0 || tx >= width || ty >= height) return 'stone_wall';
    return tiles[ty * width + tx] ?? 'stone_wall';
  };
  const isWalkable = (tx: number, ty: number) => {
    const t = readTile(tx, ty);
    return !isTileSolid(t) && t !== 'door' && t !== 'stairs_up' && t !== 'stairs_down';
  };

  // For partitioned multi-room taverns (width >= 15, height >= 11), keep guests in the common taproom
  const isPartitioned = width >= 15 && height >= 11;
  const leftWallX = 5;
  const rightWallX = width - 6;
  const northWallY = 5;

  const isInCommonTaproom = (tx: number, ty: number) => {
    if (!isPartitioned) return true;
    // Exclude NW brewroom & NE kitchen
    if (ty <= northWallY && (tx <= leftWallX || tx >= rightWallX)) return false;
    // Exclude SE stairwell alcove
    if (tx >= rightWallX + 1 && ty >= height - 5) return false;
    // Keep front entrance doorstep tile clear so guests never clog the doorway
    if (tx === cx && ty >= height - 2) return false;
    return true;
  };

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
  ];

  const seats: TavernTaproomSpot[] = [];
  const openSpots: TavernTaproomSpot[] = [];

  for (let ty = 2; ty < height - 1; ty++) {
    for (let tx = 1; tx < width - 1; tx++) {
      if (!isInCommonTaproom(tx, ty) || !isWalkable(tx, ty)) continue;

      let bestPriority = 0;
      let faceTx = cx;
      let faceTy = Math.max(1, ty - 1);

      for (const d of dirs) {
        const nt = readTile(tx + d.dx, ty + d.dy);
        if (!FOCAL_TAVERN_TILES.has(nt)) continue;
        const p = nt === 'oak_stool' ? 4 : nt === 'wood_table' ? 3 : nt === 'oak_bench' ? 2 : 2;
        if (p > bestPriority) {
          bestPriority = p;
          faceTx = tx + d.dx;
          faceTy = ty + d.dy;
        }
      }

      if (bestPriority > 0) {
        seats.push({ tx, ty, faceTx, faceTy, priority: bestPriority });
      } else if (readTile(tx, ty) === 'woven_rug' || ty >= 6) {
        openSpots.push({ tx, ty, faceTx: cx, faceTy: 2, priority: 1 });
      }
    }
  }

  seats.sort((a, b) => b.priority - a.priority || a.ty - b.ty || a.tx - b.tx);
  return seats.length > 0 ? [...seats, ...openSpots] : openSpots;
}

export function pickTavernSpotForNpc(
  spots: TavernTaproomSpot[],
  npcId: string,
  day: number
): TavernTaproomSpot | null {
  if (spots.length === 0) return null;
  let h = Math.floor(day) * 17;
  for (let i = 0; i < npcId.length; i++) {
    h = (h * 31 + npcId.charCodeAt(i)) | 0;
  }
  return spots[Math.abs(h) % spots.length];
}

const AMBIENT_REVELRY_LINES = [
  'To the Hearth!',
  'Cheers, friends!',
  'Fine tune on the lute ♪',
  'Warm fire & good company',
  'Shared a hearty laugh',
  'Traded frontier tales',
  'Tapping foot to the fiddle ♪',
  'Another round, barkeep!',
  'Nothing beats a warm hearth',
];

export function pickTavernRevelryLine(
  drinkName?: string,
  snackName?: string,
  random: () => number = Math.random
): string {
  if (drinkName) {
    const r = random();
    if (r < 0.45) return `Cheers! ${drinkName}`;
    if (r < 0.8) return `Ordered ${drinkName}`;
    return `Raised a mug of ${drinkName}`;
  }
  if (snackName) {
    return `Enjoyed ${snackName}`;
  }
  return AMBIENT_REVELRY_LINES[Math.floor(random() * AMBIENT_REVELRY_LINES.length)];
}

const TAVERN_GREETINGS = [
  'Pull up a stool, friend! Nothing beats warm ale and music after a long shift.',
  'Cheers! The road outside can wait — tonight belongs to the hearth and a fine song.',
  'Well met! Caught me off duty. Barkeep pours the best cup this side of the Crags.',
  'Ha, sit by the fire! Even the fog feels far away with a lute playing.',
];

export function pickTavernGreeting(npcName: string, random: () => number = Math.random): string {
  const line = TAVERN_GREETINGS[Math.floor(random() * TAVERN_GREETINGS.length)];
  return `${line} (${npcName} raises a cup.)`;
}

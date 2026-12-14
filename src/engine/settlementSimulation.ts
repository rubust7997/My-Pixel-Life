import {
  ChestItemEntry,
  Colonist,
  ColonistRole,
  CropPlot,
  FloorMapData,
  HouseholdState,
  NpcMemoryEntry,
  NpcNeedsState,
  NpcPersonalityProfile,
  NpcPersonalityTrait,
  NpcRelationship,
  NpcSkillsState,
  ResourceReservation,
  SettlementHouseRecord,
  SettlementProblemReport,
  SettlementProductionRecord,
  SettlementProfession,
  SettlementSchedulePhase,
  SettlementSimulationState,
  SettlementStorageBuilding,
  StorageBuildingCategory,
  TileType,
  WeatherType,
  WorldAnimal,
  WorldNPC,
} from '../types/game';
import { ITEM_CATALOG } from './catalog';

export const SETTLEMENT_PROFESSION_LABELS: Record<SettlementProfession, string> = {
  unassigned: 'Unassigned',
  farmer: 'Farmer',
  blacksmith: 'Blacksmith',
  hunter: 'Hunter',
  guard: 'Guard',
  merchant: 'Merchant',
  carpenter: 'Carpenter',
};

export const STORAGE_CATEGORY_LABELS: Record<StorageBuildingCategory, string> = {
  general_warehouse: 'General Warehouse',
  food_storage: 'Food Storage',
  agricultural_storage: 'Agricultural Storage',
  material_storage: 'Material Storage',
  trade_warehouse: 'Trade Warehouse',
};

const ALL_TRAITS: NpcPersonalityTrait[] = [
  'diligent',
  'proud',
  'cautious',
  'greedy',
  'gentle',
  'brave',
  'lazy',
  'scholarly',
];

export const EDIBLE_ITEM_IDS = new Set([
  'bread',
  'berries',
  'cooked_meat',
  'roast_venison',
  'smoked_boar_ham',
  'smoked_pork_ham',
  'grain_pottage',
  'honey_cake',
  'roasted_fish',
  'raw_fish',
  'raw_pike',
  'raw_perch',
  'raw_carp',
  'raw_meat',
  'raw_venison',
  'raw_pork',
  'winter_cabbage',
  'garlic_bulb',
  'milk',
  'honeycomb',
]);

export const DRINKABLE_ITEM_IDS = new Set([
  'water_flask',
  'berry_cider',
  'tavern_ale',
  'table_ale',
  'honey_mead',
  'milk',
]);

const SEED_TO_CROP: Record<string, CropPlot['type']> = {
  wheat_seed: 'wheat',
  barley_seed: 'barley',
  hops_seed: 'hops',
  sunroot_seed: 'sunroot',
  nightshade_seed: 'nightshade',
  ironbark_seed: 'ironbark',
  flax_seed: 'flax',
  cabbage_seed: 'cabbage',
  garlic_seed: 'garlic',
  poppy_seed: 'poppy',
  chamomile_seed: 'chamomile',
  mandrake_seed: 'mandrake',
};

const CROP_YIELD_MAP: Record<
  CropPlot['type'],
  { produceId: string; produceCount: number; seedId: string; seedCount: number }
> = {
  wheat: { produceId: 'wheat_grain', produceCount: 2, seedId: 'wheat_seed', seedCount: 2 },
  barley: { produceId: 'barley_grain', produceCount: 2, seedId: 'barley_seed', seedCount: 2 },
  hops: { produceId: 'wild_hops', produceCount: 2, seedId: 'hops_seed', seedCount: 2 },
  sunroot: { produceId: 'berries', produceCount: 2, seedId: 'sunroot_seed', seedCount: 1 },
  nightshade: { produceId: 'shadow_herb', produceCount: 2, seedId: 'nightshade_seed', seedCount: 1 },
  ironbark: { produceId: 'wood', produceCount: 4, seedId: 'ironbark_seed', seedCount: 1 },
  flax: { produceId: 'flax_fiber', produceCount: 2, seedId: 'flax_seed', seedCount: 2 },
  cabbage: { produceId: 'winter_cabbage', produceCount: 2, seedId: 'cabbage_seed', seedCount: 2 },
  garlic: { produceId: 'garlic_bulb', produceCount: 2, seedId: 'garlic_seed', seedCount: 2 },
  poppy: { produceId: 'crimson_poppy', produceCount: 2, seedId: 'poppy_seed', seedCount: 2 },
  chamomile: { produceId: 'chamomile_herb', produceCount: 2, seedId: 'chamomile_seed', seedCount: 2 },
  mandrake: { produceId: 'mandrake_root', produceCount: 1, seedId: 'mandrake_seed', seedCount: 1 },
};

export interface SmithingRecipe {
  id: string;
  inputs: Array<{ itemId: string; count: number }>;
  outputItemId: string;
  outputCount: number;
  minSkill: number;
}

export const SETTLEMENT_SMITHING_RECIPES: SmithingRecipe[] = [
  {
    id: 'smelt_iron_ingot',
    inputs: [
      { itemId: 'iron_ore', count: 1 },
      { itemId: 'coal_ore', count: 1 },
    ],
    outputItemId: 'iron_ingot',
    outputCount: 1,
    minSkill: 1,
  },
  {
    id: 'forge_hoe',
    inputs: [
      { itemId: 'iron_ingot', count: 1 },
      { itemId: 'wood', count: 1 },
    ],
    outputItemId: 'hoe',
    outputCount: 1,
    minSkill: 1,
  },
  {
    id: 'forge_iron_hardware',
    inputs: [{ itemId: 'iron_ingot', count: 1 }],
    outputItemId: 'iron_hardware',
    outputCount: 2,
    minSkill: 1,
  },
  {
    id: 'forge_pickaxe',
    inputs: [
      { itemId: 'iron_ingot', count: 2 },
      { itemId: 'wood', count: 1 },
    ],
    outputItemId: 'pickaxe',
    outputCount: 1,
    minSkill: 2,
  },
];

export interface CarpentryRecipe {
  id: string;
  inputs: Array<{ itemId: string; count: number }>;
  outputItemId: string;
  outputCount: number;
}

export const SETTLEMENT_CARPENTRY_RECIPES: CarpentryRecipe[] = [
  {
    id: 'craft_repair_kit',
    inputs: [{ itemId: 'wood', count: 2 }],
    outputItemId: 'repair_kit',
    outputCount: 1,
  },
  {
    id: 'craft_wood_plank_bundle',
    inputs: [{ itemId: 'softwood_pine', count: 2 }],
    outputItemId: 'wood',
    outputCount: 2,
  },
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function createEmptySettlementState(day = 1, timeOfDay = 0.16): SettlementSimulationState {
  return {
    houses: [],
    storages: [],
    household: {
      houseId: null,
      memberIds: [],
      pantryItems: [],
      maxCapacity: 60,
      silverCopper: 0,
      dailyFoodConsumed: 0,
      contributionsLog: [],
    },
    reservations: [],
    problems: [],
    productionLog: [],
    treasuryGold: 1500,
    lastSimulatedDay: day,
    lastSimulatedTimeOfDay: timeOfDay,
  };
}

export function mapOccupationToProfession(occupation?: WorldNPC['occupation'], role?: ColonistRole): SettlementProfession {
  switch (occupation) {
    case 'farmer':
    case 'miller':
    case 'beekeeper':
      return 'farmer';
    case 'blacksmith':
      return 'blacksmith';
    case 'hunter':
    case 'butcher':
      return 'hunter';
    case 'guard':
      return 'guard';
    case 'merchant':
    case 'tavernkeeper':
      return 'merchant';
    case 'carpenter':
    case 'lumberjack':
      return 'carpenter';
    default:
      break;
  }
  if (role === 'farmer') return 'farmer';
  if (role === 'vanguard') return 'guard';
  if (role === 'ranger') return 'hunter';
  if (role === 'artisan') return 'carpenter';
  return 'unassigned';
}

export function professionToColonistRole(profession: SettlementProfession, fallback: ColonistRole = 'artisan'): ColonistRole {
  switch (profession) {
    case 'farmer':
      return 'farmer';
    case 'guard':
      return 'vanguard';
    case 'hunter':
      return 'ranger';
    case 'blacksmith':
    case 'carpenter':
    case 'merchant':
      return 'artisan';
    case 'unassigned':
    default:
      return fallback;
  }
}

export function buildNpcPersonalityProfile(
  id: string,
  name: string,
  occupation?: WorldNPC['occupation'],
  role?: ColonistRole
): NpcPersonalityProfile {
  const h = hashSeed(`${id}:${name}`);
  const t1 = ALL_TRAITS[h % ALL_TRAITS.length];
  const t2 = ALL_TRAITS[(h >> 4) % ALL_TRAITS.length];
  const traits: NpcPersonalityTrait[] = t1 === t2 ? [t1] : [t1, t2];

  const naturalPref = mapOccupationToProfession(occupation, role);
  const preferredProfessions: SettlementProfession[] =
    naturalPref !== 'unassigned' ? [naturalPref] : ['farmer'];

  if (traits.includes('brave') && !preferredProfessions.includes('guard')) {
    preferredProfessions.push('guard');
  }
  if (traits.includes('greedy') && !preferredProfessions.includes('merchant')) {
    preferredProfessions.push('merchant');
  }
  if (traits.includes('gentle') && !preferredProfessions.includes('farmer')) {
    preferredProfessions.push('farmer');
  }

  const dislikedProfessions: SettlementProfession[] = [];
  if (traits.includes('cautious') || traits.includes('scholarly') || traits.includes('gentle')) {
    if (naturalPref !== 'guard') dislikedProfessions.push('guard');
  }
  if (traits.includes('proud') && naturalPref !== 'farmer') {
    dislikedProfessions.push('farmer');
  }
  if (traits.includes('lazy') && !dislikedProfessions.includes('blacksmith')) {
    dislikedProfessions.push('blacksmith');
  }

  const foodPool = ['bread', 'roast_venison', 'berries', 'honey_cake', 'grain_pottage', 'roasted_fish'];
  const preferredFoods = [foodPool[h % foodPool.length], foodPool[(h >> 3) % foodPool.length]];
  const ambition: NpcPersonalityProfile['ambition'] = traits.includes('greedy')
    ? 'wealth'
    : traits.includes('brave')
      ? 'duty'
      : traits.includes('scholarly')
        ? 'knowledge'
        : traits.includes('gentle')
          ? 'hearth'
          : 'craft';

  return {
    traits,
    preferredProfessions,
    dislikedProfessions,
    preferredFoods: Array.from(new Set(preferredFoods)),
    ambition,
    sociability: 0.4 + ((h % 60) / 100),
  };
}

export function buildInitialNpcSkills(occupation?: WorldNPC['occupation'], role?: ColonistRole): NpcSkillsState {
  const skills: NpcSkillsState = {
    farming: 1,
    smithing: 1,
    hunting: 1,
    combat: 1,
    trading: 1,
    carpentry: 1,
  };
  const prof = mapOccupationToProfession(occupation, role);
  if (prof === 'farmer') skills.farming = 4;
  if (prof === 'blacksmith') skills.smithing = 4;
  if (prof === 'hunter') {
    skills.hunting = 4;
    skills.combat = 2;
  }
  if (prof === 'guard') skills.combat = 4;
  if (prof === 'merchant') skills.trading = 4;
  if (prof === 'carpenter') skills.carpentry = 4;
  if (role === 'vanguard') skills.combat = Math.max(skills.combat, 3);
  if (role === 'ranger') skills.hunting = Math.max(skills.hunting, 3);
  return skills;
}

export function createDefaultNeeds(partial?: Partial<NpcNeedsState>): NpcNeedsState {
  return {
    hunger: partial?.hunger ?? 85,
    thirst: partial?.thirst ?? 85,
    energy: partial?.energy ?? 90,
    sleep: partial?.sleep ?? 90,
    shelter: partial?.shelter ?? 85,
    safety: partial?.safety ?? 90,
    social: partial?.social ?? 75,
  };
}

export function hydrateSettlementResident(
  col: Colonist,
  sourceNpc?: Partial<WorldNPC> | null,
  day = 1
): Colonist {
  const personalityProfile =
    col.personalityProfile ??
    buildNpcPersonalityProfile(col.id, col.name, sourceNpc?.occupation, col.role);
  const skills = col.skills ?? buildInitialNpcSkills(sourceNpc?.occupation, col.role);
  const needs = createDefaultNeeds({
    ...(col.needs ?? {}),
    hunger: col.needs?.hunger ?? col.hunger ?? 85,
    energy: col.needs?.energy ?? col.stamina ?? 90,
  });

  const profession: SettlementProfession = col.profession ?? 'unassigned';
  const assignmentStatus =
    col.assignmentStatus ?? (profession === 'unassigned' ? 'unassigned' : 'accepted');

  const memories: NpcMemoryEntry[] =
    Array.isArray(col.memories) && col.memories.length > 0
      ? col.memories
      : [
          {
            day,
            kind: 'recruit',
            summary: 'Joined the settlement and awaits personal discussion about duties.',
            sentiment: 5,
          },
        ];

  col.profession = profession;
  col.assignmentStatus = assignmentStatus;
  col.refusalReason = col.refusalReason ?? null;
  col.loyalty = col.loyalty ?? 62;
  col.skills = skills;
  col.needs = needs;
  col.personalityProfile = personalityProfile;
  col.memories = memories;
  col.personalInventory = Array.isArray(col.personalInventory) ? col.personalInventory : [];
  col.carryItem = col.carryItem ?? null;
  col.homeHouseId = col.homeHouseId ?? null;
  col.bedSlotIndex = col.bedSlotIndex ?? null;
  col.schedulePhase = col.schedulePhase ?? 'wake_eat';
  col.activeTaskLabel =
    col.activeTaskLabel ??
    (profession === 'unassigned' ? 'Awaiting work assignment' : `Preparing ${SETTLEMENT_PROFESSION_LABELS[profession]} work`);
  col.reportedProblem = col.reportedProblem ?? null;
  col.blockedTarget = col.blockedTarget ?? null;
  col.expeditionInvited = col.expeditionInvited ?? (col.stance === 'follow_hero');
  col.isSpouse = col.isSpouse ?? false;
  col.workCooldown = col.workCooldown ?? 0;
  col.dailyProducedCount = col.dailyProducedCount ?? 0;
  col.lastActionDay = col.lastActionDay ?? day;
  return col;
}

export function addResidentMemory(
  resident: Colonist,
  entry: NpcMemoryEntry
): void {
  if (!resident.memories) resident.memories = [];
  resident.memories.unshift(entry);
  if (resident.memories.length > 20) {
    resident.memories.length = 20;
  }
}

export function getResidentPersonalItemCount(resident: Colonist, itemId: string): number {
  return (resident.personalInventory ?? []).find((it) => it.id === itemId)?.count ?? 0;
}

export function addItemToChestList(
  list: ChestItemEntry[],
  itemId: string,
  count: number,
  freshness?: number
): void {
  if (count <= 0) return;
  const def = ITEM_CATALOG[itemId];
  const existing = list.find((i) => i.id === itemId);
  if (existing) {
    if (def?.perishDays) {
      const curF = existing.freshness ?? 100;
      const inF = freshness ?? 100;
      const total = existing.count + count;
      existing.freshness = Math.min(100, Math.round((curF * existing.count + inF * count) / total));
    }
    existing.count += count;
  } else {
    list.push({
      id: itemId,
      count,
      ...(def?.perishDays ? { freshness: freshness ?? 100 } : {}),
    });
  }
}

export function removeItemFromChestList(
  list: ChestItemEntry[],
  itemId: string,
  count: number
): boolean {
  if (count <= 0) return true;
  const idx = list.findIndex((i) => i.id === itemId);
  if (idx < 0 || list[idx].count < count) return false;
  list[idx].count -= count;
  if (list[idx].count <= 0) {
    list.splice(idx, 1);
  }
  return true;
}

// ---------------- STORAGE & RESERVATION SYSTEM ----------------

export function getPreferredStorageCategory(itemId: string): StorageBuildingCategory {
  if (SEED_TO_CROP[itemId] || itemId === 'wheat_grain' || itemId === 'barley_grain' || itemId === 'flax_fiber' || itemId.endsWith('_herb') || itemId === 'mandrake_root' || itemId === 'crimson_poppy') {
    return 'agricultural_storage';
  }
  if (EDIBLE_ITEM_IDS.has(itemId) || DRINKABLE_ITEM_IDS.has(itemId)) {
    return 'food_storage';
  }
  if (
    itemId === 'wood' ||
    itemId === 'softwood_pine' ||
    itemId === 'stone' ||
    itemId === 'iron_ore' ||
    itemId === 'coal_ore' ||
    itemId === 'copper_ore' ||
    itemId === 'iron_ingot' ||
    itemId === 'copper_ingot' ||
    itemId === 'raw_hide' ||
    itemId === 'iron_hardware' ||
    itemId === 'repair_kit' ||
    itemId === 'hoe' ||
    itemId === 'sickle' ||
    itemId === 'pickaxe' ||
    itemId === 'axe'
  ) {
    return 'material_storage';
  }
  return 'general_warehouse';
}

export function getStorageUsedCapacity(storage: SettlementStorageBuilding): number {
  return storage.items.reduce((sum, it) => sum + Math.max(0, it.count), 0);
}

export function pruneExpiredReservations(
  state: SettlementSimulationState,
  nowSec: number
): void {
  state.reservations = state.reservations.filter((r) => r.expiresAtSec > nowSec);
}

export function releaseHolderReservations(
  state: SettlementSimulationState,
  holderId: string,
  targetKind?: ResourceReservation['targetKind']
): void {
  state.reservations = state.reservations.filter(
    (r) => !(r.holderId === holderId && (!targetKind || r.targetKind === targetKind))
  );
}

export function releaseReservationById(
  state: SettlementSimulationState,
  reservationId: string
): void {
  state.reservations = state.reservations.filter((r) => r.id !== reservationId);
}

export function getReservedSpaceForStorage(
  state: SettlementSimulationState,
  storageId: string,
  excludeHolderId?: string
): number {
  let reserved = 0;
  for (const r of state.reservations) {
    if (
      r.targetKind === 'storage_space' &&
      r.resourceKey === storageId &&
      r.holderId !== excludeHolderId
    ) {
      reserved += r.count;
    }
  }
  return reserved;
}

export function getReservedItemCount(
  state: SettlementSimulationState,
  storageId: string,
  itemId: string,
  excludeHolderId?: string
): number {
  let reserved = 0;
  for (const r of state.reservations) {
    if (
      (r.targetKind === 'storage_item' || r.targetKind === 'food') &&
      r.resourceKey === storageId &&
      r.itemId === itemId &&
      r.holderId !== excludeHolderId
    ) {
      reserved += r.count;
    }
  }
  return reserved;
}

export function getStorageFreeCapacity(
  state: SettlementSimulationState,
  storage: SettlementStorageBuilding,
  excludeHolderId?: string
): number {
  const used = getStorageUsedCapacity(storage);
  const reservedSpace = getReservedSpaceForStorage(state, storage.id, excludeHolderId);
  return Math.max(0, storage.maxCapacity - used - reservedSpace);
}

export function getStorageAvailableItemCount(
  state: SettlementSimulationState,
  storage: SettlementStorageBuilding,
  itemId: string,
  excludeHolderId?: string
): number {
  const stored = storage.items.find((it) => it.id === itemId)?.count ?? 0;
  const reservedOut = getReservedItemCount(state, storage.id, itemId, excludeHolderId);
  return Math.max(0, stored - reservedOut);
}

export function reserveExclusiveTarget(
  state: SettlementSimulationState,
  params: {
    targetKind: 'crop_tile' | 'workstation' | 'bed';
    resourceKey: string;
    holderId: string;
    nowSec: number;
    ttlSec?: number;
  }
): ResourceReservation | null {
  pruneExpiredReservations(state, params.nowSec);
  const conflict = state.reservations.find(
    (r) =>
      r.targetKind === params.targetKind &&
      r.resourceKey === params.resourceKey &&
      r.holderId !== params.holderId
  );
  if (conflict) return null;

  const existing = state.reservations.find(
    (r) =>
      r.targetKind === params.targetKind &&
      r.resourceKey === params.resourceKey &&
      r.holderId === params.holderId
  );
  if (existing) {
    existing.expiresAtSec = params.nowSec + (params.ttlSec ?? 20);
    return existing;
  }

  const res: ResourceReservation = {
    id: `res_${params.targetKind}_${params.resourceKey}_${params.holderId}`,
    targetKind: params.targetKind,
    resourceKey: params.resourceKey,
    count: 1,
    holderId: params.holderId,
    expiresAtSec: params.nowSec + (params.ttlSec ?? 20),
  };
  state.reservations.push(res);
  return res;
}

export function reserveStorageItem(
  state: SettlementSimulationState,
  params: {
    storageId: string;
    itemId: string;
    count: number;
    holderId: string;
    nowSec: number;
    kind?: 'storage_item' | 'food';
    ttlSec?: number;
  }
): ResourceReservation | null {
  pruneExpiredReservations(state, params.nowSec);
  const storage = state.storages.find((s) => s.id === params.storageId);
  if (!storage || !storage.accessible) return null;
  const available = getStorageAvailableItemCount(state, storage, params.itemId, params.holderId);
  if (available < params.count) return null;

  const kind = params.kind ?? 'storage_item';
  const res: ResourceReservation = {
    id: `res_${kind}_${params.storageId}_${params.itemId}_${params.holderId}_${Math.random().toString(36).slice(2, 6)}`,
    targetKind: kind,
    resourceKey: params.storageId,
    itemId: params.itemId,
    count: params.count,
    holderId: params.holderId,
    expiresAtSec: params.nowSec + (params.ttlSec ?? 25),
  };
  state.reservations.push(res);
  return res;
}

export function reserveStorageSpace(
  state: SettlementSimulationState,
  params: {
    storageId: string;
    itemId: string;
    count: number;
    holderId: string;
    nowSec: number;
    ttlSec?: number;
  }
): ResourceReservation | null {
  pruneExpiredReservations(state, params.nowSec);
  const storage = state.storages.find((s) => s.id === params.storageId);
  if (!storage || !storage.accessible) return null;
  const free = getStorageFreeCapacity(state, storage, params.holderId);
  if (free < params.count) return null;

  const res: ResourceReservation = {
    id: `res_space_${params.storageId}_${params.holderId}_${Math.random().toString(36).slice(2, 6)}`,
    targetKind: 'storage_space',
    resourceKey: params.storageId,
    itemId: params.itemId,
    count: params.count,
    holderId: params.holderId,
    expiresAtSec: params.nowSec + (params.ttlSec ?? 25),
  };
  state.reservations.push(res);
  return res;
}

export function depositToStorage(
  state: SettlementSimulationState,
  storageId: string,
  itemId: string,
  count: number,
  freshness?: number,
  holderId?: string
): { ok: boolean; deposited: number; reason?: string } {
  const storage = state.storages.find((s) => s.id === storageId);
  if (!storage) return { ok: false, deposited: 0, reason: 'Storage building not found.' };
  if (!storage.accessible) return { ok: false, deposited: 0, reason: storage.blockedReason ?? 'Storage entrance is blocked.' };
  const free = getStorageFreeCapacity(state, storage, holderId);
  if (free <= 0) {
    return { ok: false, deposited: 0, reason: `${storage.name} is full (${storage.maxCapacity}/${storage.maxCapacity}).` };
  }
  const actual = Math.min(count, free);
  addItemToChestList(storage.items, itemId, actual, freshness);
  if (holderId) {
    state.reservations = state.reservations.filter(
      (r) => !(r.holderId === holderId && r.targetKind === 'storage_space' && r.resourceKey === storageId)
    );
  }
  return { ok: actual === count, deposited: actual };
}

export function withdrawFromStorage(
  state: SettlementSimulationState,
  storageId: string,
  itemId: string,
  count: number,
  holderId?: string
): { ok: boolean; count: number; freshness?: number; reason?: string } {
  const storage = state.storages.find((s) => s.id === storageId);
  if (!storage) return { ok: false, count: 0, reason: 'Storage building not found.' };
  if (!storage.accessible) return { ok: false, count: 0, reason: storage.blockedReason ?? 'Storage is blocked.' };
  const available = getStorageAvailableItemCount(state, storage, itemId, holderId);
  if (available < count) {
    return { ok: false, count: 0, reason: `Insufficient ${ITEM_CATALOG[itemId]?.name ?? itemId} in ${storage.name}.` };
  }
  const existing = storage.items.find((it) => it.id === itemId);
  const freshness = existing?.freshness;
  const removed = removeItemFromChestList(storage.items, itemId, count);
  if (!removed) return { ok: false, count: 0, reason: 'Item missing in storage.' };
  if (holderId) {
    state.reservations = state.reservations.filter(
      (r) =>
        !(
          r.holderId === holderId &&
          (r.targetKind === 'storage_item' || r.targetKind === 'food') &&
          r.resourceKey === storageId &&
          r.itemId === itemId
        )
    );
  }
  return { ok: true, count, freshness };
}

export function findStorageForDeposit(
  state: SettlementSimulationState,
  itemId: string,
  count: number,
  holderId?: string
): SettlementStorageBuilding | null {
  const preferred = getPreferredStorageCategory(itemId);
  const order: StorageBuildingCategory[] = [
    preferred,
    ...(preferred === 'agricultural_storage' && EDIBLE_ITEM_IDS.has(itemId) ? (['food_storage'] as StorageBuildingCategory[]) : []),
    'general_warehouse',
    'trade_warehouse',
  ];
  const seen = new Set<StorageBuildingCategory>();
  for (const cat of order) {
    if (seen.has(cat)) continue;
    seen.add(cat);
    const match = state.storages.find(
      (s) => s.category === cat && s.accessible && getStorageFreeCapacity(state, s, holderId) >= count
    );
    if (match) return match;
  }
  return (
    state.storages.find(
      (s) => s.accessible && getStorageFreeCapacity(state, s, holderId) >= 1
    ) ?? null
  );
}

export function findStorageWithItem(
  state: SettlementSimulationState,
  itemId: string,
  count = 1,
  holderId?: string,
  preferredCategories?: StorageBuildingCategory[]
): SettlementStorageBuilding | null {
  const cats = preferredCategories ?? [
    getPreferredStorageCategory(itemId),
    'general_warehouse',
    'food_storage',
    'agricultural_storage',
    'material_storage',
    'trade_warehouse',
  ];
  for (const cat of cats) {
    const match = state.storages.find(
      (s) => s.category === cat && s.accessible && getStorageAvailableItemCount(state, s, itemId, holderId) >= count
    );
    if (match) return match;
  }
  return (
    state.storages.find(
      (s) => s.accessible && getStorageAvailableItemCount(state, s, itemId, holderId) >= count
    ) ?? null
  );
}

export function getTotalStoredItemCount(
  state: SettlementSimulationState,
  itemId: string,
  categories?: StorageBuildingCategory[]
): number {
  let total = 0;
  for (const st of state.storages) {
    if (categories && !categories.includes(st.category)) continue;
    total += st.items.find((i) => i.id === itemId)?.count ?? 0;
  }
  return total;
}

export function getAllStoredTradeStock(state: SettlementSimulationState): Record<string, number> {
  const stock: Record<string, number> = {};
  for (const st of state.storages) {
    if (st.category !== 'trade_warehouse' && st.category !== 'general_warehouse') continue;
    for (const item of st.items) {
      if (item.count > 0) {
        stock[item.id] = (stock[item.id] ?? 0) + item.count;
      }
    }
  }
  return stock;
}

// ---------------- HOUSING & DOOR VALIDATION ----------------

const WALL_TILES = new Set<TileType>(['wood_wall', 'stone_wall', 'brick_wall', 'wood_palisade']);
const ROOF_TILES = new Set<TileType>(['wood_roof', 'stone_roof']);
const FLOOR_TILES = new Set<TileType>(['wood_floor', 'stone_floor', 'woven_rug', 'rush_mat', 'pelt_mat', 'ruin_floor']);

export interface BuildingGeometryScan {
  zoneId: string;
  anchorTx: number;
  anchorTy: number;
  doorTx: number;
  doorTy: number;
  usableDoorCount: number;
  doorAccessible: boolean;
  doorBlockedReason: string | null;
  bedCount: number;
  maxOccupancy: number;
  enclosed: boolean;
}

export function scanCustomBuildingAtDoor(
  doorTx: number,
  doorTy: number,
  getTile: (tx: number, ty: number) => TileType,
  isTileSolidFn: (t: TileType) => boolean,
  interiorMaps?: Map<string, FloorMapData>,
  isExteriorBlockedFn?: (tx: number, ty: number) => boolean
): BuildingGeometryScan {
  const visited = new Set<string>([`${doorTx},${doorTy}`]);
  const queue: Array<[number, number]> = [[doorTx, doorTy]];
  const doors: Array<{ tx: number; ty: number }> = [{ tx: doorTx, ty: doorTy }];
  let wallCount = 0;
  let roofCount = 0;
  let exteriorBeds = 0;
  let minX = doorTx;
  let maxX = doorTx;
  let minY = doorTy;
  let maxY = doorTy;

  while (queue.length > 0 && visited.size < 320) {
    const [cx, cy] = queue.shift()!;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (Math.abs(nx - doorTx) > 14 || Math.abs(ny - doorTy) > 12) continue;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        const t = getTile(nx, ny);
        if (
          WALL_TILES.has(t) ||
          ROOF_TILES.has(t) ||
          FLOOR_TILES.has(t) ||
          t === 'door' ||
          t === 'bed'
        ) {
          visited.add(key);
          queue.push([nx, ny]);
          if (WALL_TILES.has(t)) wallCount += 1;
          if (ROOF_TILES.has(t)) roofCount += 1;
          if (t === 'door') doors.push({ tx: nx, ty: ny });
          if (t === 'bed') exteriorBeds += 1;
          minX = Math.min(minX, nx);
          maxX = Math.max(maxX, nx);
          minY = Math.min(minY, ny);
          maxY = Math.max(maxY, ny);
        }
      }
    }
  }

  doors.sort((a, b) => (a.ty - b.ty) || (a.tx - b.tx));
  const canonicalDoor = doors[0] ?? { tx: doorTx, ty: doorTy };
  const zoneId = `house_${canonicalDoor.tx}_${canonicalDoor.ty}`;
  const enclosed = wallCount >= 6 && roofCount >= 1;

  // Check outside doorstep accessibility (must have at least 1 walkable non-interior cardinal neighbor)
  const cardinal: Array<[number, number]> = [
    [canonicalDoor.tx, canonicalDoor.ty + 1],
    [canonicalDoor.tx, canonicalDoor.ty - 1],
    [canonicalDoor.tx - 1, canonicalDoor.ty],
    [canonicalDoor.tx + 1, canonicalDoor.ty],
  ];
  let hasOutsideWalkable = false;
  for (const [cx, cy] of cardinal) {
    const t = getTile(cx, cy);
    const blockedByEntity = isExteriorBlockedFn ? isExteriorBlockedFn(cx, cy) : false;
    if (
      !isTileSolidFn(t) &&
      t !== 'trench' &&
      t !== 'irrigated_trench' &&
      !FLOOR_TILES.has(t) &&
      !blockedByEntity
    ) {
      hasOutsideWalkable = true;
      break;
    }
  }

  // Check interior map beds & interior door entry space
  let interiorBeds = 0;
  let interiorWalkable = true;
  if (interiorMaps) {
    for (let floor = 1; floor <= 3; floor++) {
      const fm = interiorMaps.get(`${zoneId}:${floor}`);
      if (!fm) continue;
      for (const tile of fm.tiles) {
        if (tile === 'bed') interiorBeds += 1;
      }
      if (floor === 1) {
        const entryTx = Math.floor(fm.width / 2);
        const entryTy = fm.height - 2;
        const entryTile = fm.tiles[entryTy * fm.width + entryTx];
        if (!entryTile || isTileSolidFn(entryTile)) {
          interiorWalkable = false;
        }
      }
    }
  }

  // Also scan within bounding box for beds placed on ground/floors inside footprint
  let interiorGroundBeds = 0;
  if (enclosed) {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (getTile(x, y) === 'bed' && !visited.has(`${x},${y}`)) {
          interiorGroundBeds += 1;
        }
      }
    }
  }

  const totalBeds = Math.max(exteriorBeds + interiorGroundBeds, interiorBeds);
  const usableDoorCount = doors.length;
  let doorAccessible = true;
  let doorBlockedReason: string | null = null;

  if (!enclosed) {
    doorAccessible = false;
    doorBlockedReason = 'Structure is not enclosed (requires 6+ walls and a roof).';
  } else if (usableDoorCount !== 1) {
    doorAccessible = false;
    doorBlockedReason = `Residence must have exactly 1 usable entrance door (found ${usableDoorCount}).`;
  } else if (!hasOutsideWalkable) {
    doorAccessible = false;
    doorBlockedReason = 'Entrance door is physically obstructed on the outside.';
  } else if (!interiorWalkable) {
    doorAccessible = false;
    doorBlockedReason = 'Interior doorway landing tile is blocked.';
  }

  const maxOccupancy = totalBeds;
  return {
    zoneId,
    anchorTx: Math.round((minX + maxX) / 2),
    anchorTy: Math.round((minY + maxY) / 2),
    doorTx: canonicalDoor.tx,
    doorTy: canonicalDoor.ty,
    usableDoorCount,
    doorAccessible,
    doorBlockedReason,
    bedCount: totalBeds,
    maxOccupancy,
    enclosed,
  };
}

export function assignResidentToHouse(
  state: SettlementSimulationState,
  resident: Colonist,
  houseId: string,
  day: number
): { ok: boolean; message: string } {
  const target = state.houses.find((h) => h.id === houseId);
  if (!target) {
    return { ok: false, message: 'Selected house does not exist.' };
  }
  if (!target.doorAccessible || target.usableDoorCount !== 1) {
    return {
      ok: false,
      message: target.doorBlockedReason ?? `${target.name} does not have a valid accessible entrance door.`,
    };
  }
  const alreadyHere = target.residentIds.includes(resident.id);
  const reservedForPlayer = target.isPlayerHousehold && !target.residentIds.includes('__player__') ? 1 : 0;
  if (!alreadyHere && target.residentIds.length + reservedForPlayer >= target.maxOccupancy) {
    return {
      ok: false,
      message: `${target.name} is at full occupancy (${target.residentIds.length + reservedForPlayer}/${target.maxOccupancy} beds). Expand or build another home.`,
    };
  }

  // Remove from old house
  for (const h of state.houses) {
    if (h.id !== target.id) {
      h.residentIds = h.residentIds.filter((id) => id !== resident.id);
    }
  }

  if (!alreadyHere) {
    target.residentIds.push(resident.id);
  }
  resident.homeHouseId = target.id;
  resident.bedSlotIndex = Math.max(0, target.residentIds.indexOf(resident.id));
  if (resident.reportedProblem?.toLowerCase().includes('homeless')) {
    resident.reportedProblem = null;
  }
  if (target.isPlayerHousehold && !state.household.memberIds.includes(resident.id)) {
    state.household.memberIds.push(resident.id);
  } else if (!target.isPlayerHousehold && !resident.isSpouse) {
    state.household.memberIds = state.household.memberIds.filter((id) => id !== resident.id);
  }

  addResidentMemory(resident, {
    day,
    kind: 'housing',
    summary: `Assigned living quarters at ${target.name}.`,
    sentiment: 6,
  });

  return {
    ok: true,
    message: `${resident.name} was assigned to ${target.name} (${target.residentIds.length + reservedForPlayer}/${target.maxOccupancy}).`,
  };
}

// ---------------- MARRIAGE & HOUSEHOLD ----------------

export function evaluateMarriageHousing(
  state: SettlementSimulationState
): {
  eligible: boolean;
  playerHouse: SettlementHouseRecord | null;
  reason?: string;
} {
  const playerHouse =
    state.houses.find((h) => h.isPlayerHousehold) ??
    state.houses.find((h) => h.doorAccessible && h.maxOccupancy > 0) ??
    null;

  if (!playerHouse) {
    return {
      eligible: false,
      playerHouse: null,
      reason: 'Build an enclosed player home with a usable door and beds before marrying.',
    };
  }
  if (!playerHouse.doorAccessible || playerHouse.usableDoorCount !== 1) {
    return {
      eligible: false,
      playerHouse,
      reason: playerHouse.doorBlockedReason ?? 'Your house entrance door is blocked or invalid.',
    };
  }
  const currentNonPlayerMembers = playerHouse.residentIds.filter((id) => id !== '__player__').length;
  const totalNeeded = 1 + currentNonPlayerMembers + 1; // Player + current occupants + spouse
  if (playerHouse.maxOccupancy < totalNeeded) {
    return {
      eligible: false,
      playerHouse,
      reason: `${playerHouse.name} lacks sufficient living space (${totalNeeded} bed spaces needed, has ${playerHouse.maxOccupancy}). Add another bed or build a larger home.`,
    };
  }
  return { eligible: true, playerHouse };
}

export function integrateSpouseIntoHousehold(
  state: SettlementSimulationState,
  spouseResident: Colonist,
  house: SettlementHouseRecord,
  day: number
): void {
  house.isPlayerHousehold = true;
  state.household.houseId = house.id;
  if (!state.household.memberIds.includes('__player__')) {
    state.household.memberIds.unshift('__player__');
  }
  spouseResident.isSpouse = true;
  spouseResident.expeditionInvited = false;
  spouseResident.stance = 'patrol_hearth';
  spouseResident.loyalty = Math.min(100, Math.max(85, spouseResident.loyalty ?? 70));

  assignResidentToHouse(state, spouseResident, house.id, day);
  addResidentMemory(spouseResident, {
    day,
    kind: 'marriage',
    summary: `Married and moved into ${house.name} while continuing my own daily life and work.`,
    sentiment: 15,
  });
  state.household.contributionsLog.unshift({
    day,
    memberName: spouseResident.name,
    summary: `Moved into ${house.name} as your spouse.`,
  });
  if (state.household.contributionsLog.length > 24) {
    state.household.contributionsLog.length = 24;
  }
}

// ---------------- WORK ASSIGNMENT & REFUSAL ----------------

export function discussAndAssignProfession(
  state: SettlementSimulationState,
  resident: Colonist,
  profession: SettlementProfession,
  options: {
    day: number;
    relationAffinity?: number;
    forceCheckOnly?: boolean;
  }
): {
  ok: boolean;
  accepted: boolean;
  reason: string;
  loyaltyDelta: number;
} {
  hydrateSettlementResident(resident, null, options.day);
  const needs = resident.needs!;
  const profile = resident.personalityProfile!;
  const skills = resident.skills!;
  const loyalty = resident.loyalty ?? 60;
  const affinity = options.relationAffinity ?? 20;

  if (profession === 'unassigned') {
    if (!options.forceCheckOnly) {
      resident.profession = 'unassigned';
      resident.assignmentStatus = 'unassigned';
      resident.refusalReason = null;
      resident.activeTaskLabel = 'Standing by in settlement';
      releaseHolderReservations(state, resident.id);
    }
    return {
      ok: true,
      accepted: true,
      reason: `${resident.name} stood down from assigned duties.`,
      loyaltyDelta: 0,
    };
  }

  // Urgent survival refusal
  if (needs.hunger < 25) {
    const reason = `I'm starving (${Math.round(needs.hunger)}% hunger). Feed me or stock food storage before assigning ${SETTLEMENT_PROFESSION_LABELS[profession]} work.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
      addResidentMemory(resident, { day: options.day, kind: 'refusal', summary: reason, sentiment: -4 });
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -3 };
  }
  if (needs.thirst < 22) {
    const reason = `My throat is parched (${Math.round(needs.thirst)}% thirst). Let me drink water first.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -2 };
  }
  if (needs.energy < 20 || needs.sleep < 20) {
    const reason = `I am too exhausted to begin ${SETTLEMENT_PROFESSION_LABELS[profession]} duties right now. Let me rest.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -2 };
  }

  // Homelessness refusal for heavy/settled labor when loyalty isn't very high
  if (!resident.homeHouseId && loyalty < 68 && affinity < 45) {
    const reason = `I don't even have a bed or house in the settlement yet. Assign me shelter before expecting steady ${SETTLEMENT_PROFESSION_LABELS[profession]} labor.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
      addResidentMemory(resident, { day: options.day, kind: 'refusal', summary: reason, sentiment: -5 });
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -4 };
  }

  // Personality + ability + relationship checks
  const skillKey: keyof NpcSkillsState =
    profession === 'farmer'
      ? 'farming'
      : profession === 'blacksmith'
        ? 'smithing'
        : profession === 'hunter'
          ? 'hunting'
          : profession === 'guard'
            ? 'combat'
            : profession === 'merchant'
              ? 'trading'
              : 'carpentry';
  const relevantSkill = skills[skillKey];

  const isDisliked = profile.dislikedProfessions.includes(profession);
  const isPreferred = profile.preferredProfessions.includes(profession);

  if (
    profession === 'guard' &&
    (profile.traits.includes('cautious') || profile.traits.includes('gentle') || profile.traits.includes('scholarly')) &&
    relevantSkill <= 1 &&
    loyalty < 75 &&
    affinity < 50
  ) {
    const reason = `I'm not cut out to face blades and monsters as a Guard (Combat skill ${relevantSkill}, Loyalty ${Math.round(loyalty)}). Ask someone braver or train me first.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
      resident.loyalty = Math.max(0, loyalty - 4);
      addResidentMemory(resident, { day: options.day, kind: 'refusal', summary: reason, sentiment: -6 });
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -4 };
  }

  if (isDisliked && !isPreferred && loyalty < 62 && affinity < 40) {
    const reason = `With my temperament (${profile.traits.join(', ')}), ${SETTLEMENT_PROFESSION_LABELS[profession]} work doesn't suit me unless we share stronger trust.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
      resident.loyalty = Math.max(0, loyalty - 3);
      addResidentMemory(resident, { day: options.day, kind: 'refusal', summary: reason, sentiment: -5 });
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -3 };
  }

  if (loyalty < 30 && affinity < 10) {
    const reason = `I barely trust your leadership yet (Loyalty ${Math.round(loyalty)}). Earn my confidence before ordering me around.`;
    if (!options.forceCheckOnly) {
      resident.assignmentStatus = 'refused';
      resident.refusalReason = reason;
    }
    return { ok: false, accepted: false, reason, loyaltyDelta: -2 };
  }

  // Accepted
  const loyaltyDelta = isPreferred ? 6 : 2;
  const acceptText = isPreferred
    ? `Gladly! ${SETTLEMENT_PROFESSION_LABELS[profession]} work suits my craft well.`
    : `Very well—I will take up duties as the settlement ${SETTLEMENT_PROFESSION_LABELS[profession]}.`;

  if (!options.forceCheckOnly) {
    releaseHolderReservations(state, resident.id);
    resident.profession = profession;
    resident.role = professionToColonistRole(profession, resident.role);
    resident.assignmentStatus = 'accepted';
    resident.refusalReason = null;
    resident.reportedProblem = null;
    resident.blockedTarget = null;
    resident.loyalty = Math.min(100, loyalty + loyaltyDelta);
    resident.activeTaskLabel = `Assigned: ${SETTLEMENT_PROFESSION_LABELS[profession]}`;
    addResidentMemory(resident, {
      day: options.day,
      kind: 'assignment',
      summary: `Agreed to serve as ${SETTLEMENT_PROFESSION_LABELS[profession]}.`,
      sentiment: loyaltyDelta,
    });
  }

  return {
    ok: true,
    accepted: true,
    reason: acceptText,
    loyaltyDelta,
  };
}

// ---------------- AUTONOMOUS WORKER & SURVIVAL LOGIC ----------------

export interface SettlementWorldContext {
  day: number;
  timeOfDay: number;
  weather: WeatherType;
  simTimeSec: number;
  crops: Map<string, CropPlot>;
  animals: WorldAnimal[];
  hearthTx: number;
  hearthTy: number;
  tileSize: number;
  getTile: (tx: number, ty: number) => TileType;
  isTileSolid: (t: TileType) => boolean;
  canReachTile: (fromTx: number, fromTy: number, toTx: number, toTy: number) => boolean;
  moveTowardPoint: (
    resident: Colonist,
    targetX: number,
    targetY: number,
    speed: number,
    dt: number,
    reachDist?: number
  ) => { arrived: boolean; blocked: boolean };
  findNearbyTiles: (tx: number, ty: number, radius: number, predicate: (t: TileType, x: number, y: number) => boolean) => Array<{ tx: number; ty: number; tile: TileType }>;
  syncCrop?: (crop: CropPlot, remove?: boolean) => void;
  spawnFx?: (x: number, y: number, text: string, color: string) => void;
  nearbyEnemyDanger?: (resident: Colonist) => boolean;
}

function logProduction(
  state: SettlementSimulationState,
  day: number,
  resident: Colonist,
  itemId: string,
  count: number,
  action: SettlementProductionRecord['action']
): void {
  state.productionLog.unshift({
    day,
    residentId: resident.id,
    residentName: resident.name,
    profession: resident.profession ?? 'unassigned',
    itemId,
    count,
    action,
  });
  if (state.productionLog.length > 60) {
    state.productionLog.length = 60;
  }
}

function tryConsumeFoodForResident(
  state: SettlementSimulationState,
  resident: Colonist,
  day: number
): { fed: boolean; itemUsed?: string; source?: string } {
  const needs = resident.needs!;
  // 1. Personal inventory first
  for (const item of [...(resident.personalInventory ?? [])]) {
    if (item.count > 0 && EDIBLE_ITEM_IDS.has(item.id)) {
      removeItemFromChestList(resident.personalInventory!, item.id, 1);
      needs.hunger = Math.min(100, needs.hunger + 48);
      resident.hunger = needs.hunger;
      return { fed: true, itemUsed: item.id, source: 'personal pack' };
    }
  }

  // 2. Household pantry if part of player household
  if (resident.isSpouse || (resident.homeHouseId && resident.homeHouseId === state.household.houseId)) {
    for (const item of [...state.household.pantryItems]) {
      if (item.count > 0 && EDIBLE_ITEM_IDS.has(item.id)) {
        removeItemFromChestList(state.household.pantryItems, item.id, 1);
        needs.hunger = Math.min(100, needs.hunger + 50);
        resident.hunger = needs.hunger;
        state.household.dailyFoodConsumed += 1;
        logProduction(state, day, resident, item.id, 1, 'consumed');
        return { fed: true, itemUsed: item.id, source: 'household pantry' };
      }
    }
  }

  // 3. Settlement food storage / general warehouse (respecting reservations)
  const storageOrder = state.storages.filter(
    (s) => s.accessible && (s.category === 'food_storage' || s.category === 'general_warehouse' || s.category === 'agricultural_storage')
  );
  for (const st of storageOrder) {
    for (const item of [...st.items]) {
      if (!EDIBLE_ITEM_IDS.has(item.id)) continue;
      if (getStorageAvailableItemCount(state, st, item.id, resident.id) >= 1) {
        const res = withdrawFromStorage(state, st.id, item.id, 1, resident.id);
        if (res.ok) {
          needs.hunger = Math.min(100, needs.hunger + 48);
          resident.hunger = needs.hunger;
          logProduction(state, day, resident, item.id, 1, 'consumed');
          return { fed: true, itemUsed: item.id, source: st.name };
        }
      }
    }
  }

  return { fed: false };
}

export function stepResidentAutonomousBehavior(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number
): void {
  hydrateSettlementResident(resident, null, ctx.day);
  const needs = resident.needs!;
  const skills = resident.skills!;
  const ts = ctx.tileSize;
  const rTx = Math.floor(resident.x / ts);
  const rTy = Math.floor(resident.y / ts);

  pruneExpiredReservations(state, ctx.simTimeSec);

  // Reset daily counter on new day
  if ((resident.lastActionDay ?? ctx.day) !== ctx.day) {
    resident.lastActionDay = ctx.day;
    resident.dailyProducedCount = 0;
  }

  // Believable daily need rates (600s full day -> ~60 hunger/day, ~65 thirst/day, ~70 sleep/day)
  const dayFactor = dt / 600;
  const workLoadMult = resident.schedulePhase === 'work' || resident.schedulePhase === 'haul_deposit' ? 1.2 : 0.8;
  needs.hunger = Math.max(0, needs.hunger - 58 * workLoadMult * dayFactor);
  needs.thirst = Math.max(0, needs.thirst - 66 * workLoadMult * dayFactor);
  needs.energy = Math.max(
    0,
    needs.energy - (resident.schedulePhase === 'sleep' ? -130 : 62 * workLoadMult) * dayFactor
  );
  needs.sleep = Math.max(
    0,
    needs.sleep - (resident.schedulePhase === 'sleep' ? -140 : 68) * dayFactor
  );
  needs.social = Math.max(
    0,
    needs.social - (resident.schedulePhase === 'socialize' ? -120 : 32) * dayFactor
  );

  resident.hunger = needs.hunger;
  resident.stamina = needs.energy;
  resident.workCooldown = Math.max(0, (resident.workCooldown ?? 0) - dt);

  const homeHouse = resident.homeHouseId
    ? state.houses.find((h) => h.id === resident.homeHouseId) ?? null
    : null;
  const isDangerousWeather = ctx.weather === 'blood_moon' || ctx.weather === 'frost_gale';
  const isNight = ctx.timeOfDay >= 0.78 || ctx.timeOfDay < 0.14;
  const isMorning = ctx.timeOfDay >= 0.14 && ctx.timeOfDay < 0.25;
  const isEvening = ctx.timeOfDay >= 0.65 && ctx.timeOfDay < 0.78;
  const underThreat = ctx.nearbyEnemyDanger ? ctx.nearbyEnemyDanger(resident) : false;

  // Shelter & homeless penalty
  if (!homeHouse) {
    needs.shelter = Math.max(0, needs.shelter - (isDangerousWeather ? 12 : 3.5) * dt * 0.2);
    if (isDangerousWeather || isNight) {
      resident.morale = Math.max(5, resident.morale - (isDangerousWeather ? 1.8 : 0.4) * dt);
      resident.loyalty = Math.max(0, (resident.loyalty ?? 60) - 0.15 * dt);
      if (isDangerousWeather) {
        resident.hp = Math.max(1, resident.hp - 0.45 * dt);
      }
    }
    resident.reportedProblem = 'Homeless: no residence assigned';
  } else {
    needs.shelter = Math.min(100, needs.shelter + (resident.insideZoneId === homeHouse.zoneId ? 14 : 3) * dt * 0.25);
  }

  // Hunger/thirst shortage penalties
  if (needs.hunger < 15 || needs.thirst < 15) {
    resident.morale = Math.max(5, resident.morale - 0.8 * dt);
    resident.loyalty = Math.max(0, (resident.loyalty ?? 60) - 0.12 * dt);
  }

  // If expedition-invited follower, defer field combat/following to main colonist follower logic,
  // while still consuming real food if critical
  if (resident.expeditionInvited || resident.stance === 'follow_hero') {
    if (needs.hunger < 30) {
      tryConsumeFoodForResident(state, resident, ctx.day);
    }
    return;
  }

  // Productivity scalar from exhaustion & hunger
  const productivity =
    needs.energy < 25 || needs.sleep < 25 || needs.hunger < 25 ? 0.55 : 1.0;

  // 1. Urgent Threat Response
  if (underThreat && resident.profession !== 'guard') {
    needs.safety = Math.max(0, needs.safety - 8 * dt);
    resident.schedulePhase = 'flee_threat';
    resident.state = 'rest';
    resident.activeTaskLabel = 'Seeking safety from nearby threat';
    if (homeHouse && homeHouse.doorAccessible) {
      const doorPx = homeHouse.doorTx * ts + 16;
      const doorPy = homeHouse.doorTy * ts + 16;
      const mv = ctx.moveTowardPoint(resident, doorPx, doorPy, 82, dt, 24);
      if (mv.arrived) {
        resident.insideZoneId = homeHouse.zoneId;
        resident.insideFloor = 1;
      }
    }
    return;
  }
  needs.safety = Math.min(100, needs.safety + 4 * dt * 0.2);

  // 2. Urgent Hunger Override
  if (needs.hunger < 32 || (isMorning && needs.hunger < 72 && !resident.carryItem)) {
    const foodStorage = state.storages.find(
      (s) =>
        s.accessible &&
        (s.category === 'food_storage' || s.category === 'general_warehouse' || s.category === 'agricultural_storage') &&
        s.items.some((i) => i.count > 0 && EDIBLE_ITEM_IDS.has(i.id))
    );
    const hasPersonalOrPantry =
      (resident.personalInventory ?? []).some((i) => i.count > 0 && EDIBLE_ITEM_IDS.has(i.id)) ||
      ((resident.isSpouse || resident.homeHouseId === state.household.houseId) &&
        state.household.pantryItems.some((i) => i.count > 0 && EDIBLE_ITEM_IDS.has(i.id)));

    if (hasPersonalOrPantry) {
      const ate = tryConsumeFoodForResident(state, resident, ctx.day);
      if (ate.fed) {
        resident.schedulePhase = 'wake_eat';
        resident.state = 'eat';
        resident.activeTaskLabel = `Ate ${ITEM_CATALOG[ate.itemUsed!]?.name ?? ate.itemUsed} (${ate.source})`;
        resident.reportedProblem = null;
        return;
      }
    } else if (foodStorage) {
      resident.schedulePhase = 'seek_food';
      resident.state = 'eat';
      resident.activeTaskLabel = `Walking to ${foodStorage.name} for food`;
      const targetTx = foodStorage.doorTx ?? foodStorage.tx;
      const targetTy = foodStorage.doorTy ?? foodStorage.ty;
      if (!ctx.canReachTile(rTx, rTy, targetTx, targetTy)) {
        resident.schedulePhase = 'blocked';
        resident.reportedProblem = `Cannot reach ${foodStorage.name} (path blocked)`;
        resident.blockedTarget = foodStorage.name;
        return;
      }
      const mv = ctx.moveTowardPoint(resident, targetTx * ts + 16, targetTy * ts + 16, 68, dt, 34);
      if (mv.arrived) {
        const ate = tryConsumeFoodForResident(state, resident, ctx.day);
        if (ate.fed) {
          resident.activeTaskLabel = `Ate ${ITEM_CATALOG[ate.itemUsed!]?.name ?? ate.itemUsed}`;
          resident.reportedProblem = null;
          ctx.spawnFx?.(resident.x, resident.y - 16, 'Ate Meal', '#8ce0a3');
        }
      } else if (mv.blocked) {
        resident.schedulePhase = 'blocked';
        resident.reportedProblem = `Path to ${foodStorage.name} is obstructed`;
      }
      return;
    } else if (needs.hunger < 32) {
      resident.reportedProblem = 'Food shortage: no food available in settlement supplies';
      resident.activeTaskLabel = 'Hungry — no food available';
      return;
    }
  }

  // 3. Urgent Thirst Override
  if (needs.thirst < 30) {
    // Check drinkable in storage or personal inventory first, else walk to nearest water/well tile
    const drinkStorage = state.storages.find(
      (s) => s.accessible && s.items.some((i) => i.count > 0 && DRINKABLE_ITEM_IDS.has(i.id))
    );
    if (drinkStorage) {
      const drinkItem = drinkStorage.items.find((i) => i.count > 0 && DRINKABLE_ITEM_IDS.has(i.id));
      if (drinkItem) {
        const tx = drinkStorage.doorTx ?? drinkStorage.tx;
        const ty = drinkStorage.doorTy ?? drinkStorage.ty;
        const mv = ctx.moveTowardPoint(resident, tx * ts + 16, ty * ts + 16, 68, dt, 34);
        resident.schedulePhase = 'seek_water';
        resident.activeTaskLabel = `Fetching drink at ${drinkStorage.name}`;
        if (mv.arrived && withdrawFromStorage(state, drinkStorage.id, drinkItem.id, 1, resident.id).ok) {
          needs.thirst = Math.min(100, needs.thirst + 60);
          resident.reportedProblem = null;
        }
        return;
      }
    }
    const waterTiles = ctx.findNearbyTiles(
      rTx,
      rTy,
      20,
      (t) => t === 'water' || t === 'irrigated_trench'
    );
    if (waterTiles.length > 0) {
      const wt = waterTiles[0];
      resident.schedulePhase = 'seek_water';
      resident.activeTaskLabel = 'Walking to water source';
      const mv = ctx.moveTowardPoint(resident, wt.tx * ts + 16, wt.ty * ts + 16, 68, dt, 40);
      if (mv.arrived) {
        needs.thirst = Math.min(100, needs.thirst + 58);
        resident.reportedProblem = null;
      }
      return;
    } else {
      needs.thirst = Math.min(100, needs.thirst + 20 * dt * 0.1);
    }
  }

  // 4. Dangerous Weather Shelter Override
  if (isDangerousWeather && resident.profession !== 'guard') {
    if (homeHouse) {
      if (!homeHouse.doorAccessible) {
        resident.schedulePhase = 'blocked';
        resident.reportedProblem = homeHouse.doorBlockedReason ?? `${homeHouse.name} door is blocked`;
        resident.activeTaskLabel = 'Blocked outside shelter during storm!';
        return;
      }
      resident.schedulePhase = 'seek_shelter';
      resident.state = 'rest';
      resident.activeTaskLabel = `Sheltering in ${homeHouse.name}`;
      if (resident.insideZoneId !== homeHouse.zoneId) {
        if (!ctx.canReachTile(rTx, rTy, homeHouse.doorTx, homeHouse.doorTy)) {
          resident.schedulePhase = 'blocked';
          resident.reportedProblem = `Cannot reach ${homeHouse.name} door during storm`;
          return;
        }
        const mv = ctx.moveTowardPoint(resident, homeHouse.doorTx * ts + 16, homeHouse.doorTy * ts + 16, 76, dt, 26);
        if (mv.arrived) {
          resident.insideZoneId = homeHouse.zoneId;
          resident.insideFloor = 1;
          resident.reportedProblem = null;
        } else if (mv.blocked) {
          resident.schedulePhase = 'blocked';
          resident.reportedProblem = `Path to ${homeHouse.name} blocked`;
        }
      }
      return;
    }
  }

  // 5. Night / Sleep / Exhaustion Override
  if ((isNight && resident.profession !== 'guard') || needs.sleep < 22 || needs.energy < 18) {
    if (!homeHouse) {
      resident.schedulePhase = 'sleep';
      resident.state = 'rest';
      resident.activeTaskLabel = 'Resting outdoors (homeless)';
      needs.sleep = Math.min(100, needs.sleep + 6 * dt);
      needs.energy = Math.min(100, needs.energy + 6 * dt);
      return;
    }
    if (!homeHouse.doorAccessible) {
      resident.schedulePhase = 'blocked';
      resident.reportedProblem = homeHouse.doorBlockedReason ?? `${homeHouse.name} door blocked — cannot sleep indoors`;
      resident.activeTaskLabel = 'Cannot enter home to sleep';
      return;
    }
    resident.schedulePhase = 'sleep';
    resident.state = 'rest';
    if (resident.insideZoneId !== homeHouse.zoneId) {
      resident.activeTaskLabel = `Returning home to ${homeHouse.name}`;
      if (!ctx.canReachTile(rTx, rTy, homeHouse.doorTx, homeHouse.doorTy)) {
        resident.schedulePhase = 'blocked';
        resident.reportedProblem = `Path to ${homeHouse.name} is blocked — cannot reach home`;
        resident.blockedTarget = homeHouse.name;
        return;
      }
      const mv = ctx.moveTowardPoint(resident, homeHouse.doorTx * ts + 16, homeHouse.doorTy * ts + 16, 66, dt, 26);
      if (mv.arrived) {
        resident.insideZoneId = homeHouse.zoneId;
        resident.insideFloor = 1;
        resident.reportedProblem = null;
      } else if (mv.blocked) {
        resident.schedulePhase = 'blocked';
        resident.reportedProblem = `Blocked trying to reach ${homeHouse.name}`;
      }
    } else {
      resident.activeTaskLabel = `Sleeping at ${homeHouse.name}`;
      needs.sleep = Math.min(100, needs.sleep + 18 * dt);
      needs.energy = Math.min(100, needs.energy + 18 * dt);
      resident.hp = Math.min(resident.maxHp, resident.hp + 2 * dt);
    }
    return;
  }

  // Leave house interior during daytime work/social hours
  if (resident.insideZoneId && homeHouse && !isNight && !isDangerousWeather) {
    resident.insideZoneId = null;
    resident.insideFloor = 0;
  }

  // 6. Carry & Deposit Physical Hauling (for any worker currently holding produced/harvested goods)
  if (resident.carryItem && resident.carryItem.count > 0) {
    const targetStorage =
      (resident.carryItem.targetStorageId
        ? state.storages.find((s) => s.id === resident.carryItem!.targetStorageId && s.accessible)
        : null) ?? findStorageForDeposit(state, resident.carryItem.itemId, resident.carryItem.count, resident.id);

    if (!targetStorage) {
      resident.schedulePhase = 'blocked';
      resident.reportedProblem = `Storage full or inaccessible for ${ITEM_CATALOG[resident.carryItem.itemId]?.name ?? resident.carryItem.itemId}`;
      resident.activeTaskLabel = 'Holding goods — storage full/blocked';
      return;
    }

    resident.carryItem.targetStorageId = targetStorage.id;
    reserveStorageSpace(state, {
      storageId: targetStorage.id,
      itemId: resident.carryItem.itemId,
      count: resident.carryItem.count,
      holderId: resident.id,
      nowSec: ctx.simTimeSec,
    });

    const stTx = targetStorage.doorTx ?? targetStorage.tx;
    const stTy = targetStorage.doorTy ?? targetStorage.ty;
    resident.schedulePhase = 'haul_deposit';
    resident.state = 'gather';
    resident.activeTaskLabel = `Carrying ${resident.carryItem.count}x ${ITEM_CATALOG[resident.carryItem.itemId]?.name ?? resident.carryItem.itemId} to ${targetStorage.name}`;

    if (!ctx.canReachTile(rTx, rTy, stTx, stTy)) {
      resident.schedulePhase = 'blocked';
      resident.reportedProblem = `Cannot reach ${targetStorage.name} (path blocked)`;
      resident.blockedTarget = targetStorage.name;
      return;
    }

    const mv = ctx.moveTowardPoint(resident, stTx * ts + 16, stTy * ts + 16, 68, dt, 34);
    if (mv.arrived) {
      const res = depositToStorage(
        state,
        targetStorage.id,
        resident.carryItem.itemId,
        resident.carryItem.count,
        resident.carryItem.freshness,
        resident.id
      );
      if (res.deposited > 0) {
        logProduction(state, ctx.day, resident, resident.carryItem.itemId, res.deposited, 'stored');
        ctx.spawnFx?.(resident.x, resident.y - 18, `Stored +${res.deposited}`, '#8ce0a3');
        if (resident.isSpouse && (resident.profession === 'blacksmith' || resident.profession === 'merchant' || resident.profession === 'carpenter')) {
          state.household.silverCopper += res.deposited * 12;
        }
        resident.carryItem.count -= res.deposited;
        if (resident.carryItem.count <= 0) {
          resident.carryItem = null;
        }
        resident.reportedProblem = null;
      } else {
        resident.reportedProblem = res.reason ?? 'Storage deposit failed';
      }
    } else if (mv.blocked) {
      resident.schedulePhase = 'blocked';
      resident.reportedProblem = `Blocked hauling to ${targetStorage.name}`;
    }
    return;
  }

  // 7. Evening Socializing & Returning Home (if not unassigned and done with active evening)
  if (isEvening && resident.profession !== 'guard' && needs.social < 65) {
    resident.schedulePhase = 'socialize';
    resident.state = 'idle';
    resident.activeTaskLabel = 'Evening socializing near hearth';
    ctx.moveTowardPoint(resident, ctx.hearthTx * ts + 16, ctx.hearthTy * ts + 16, 54, dt, 64);
    needs.social = Math.min(100, needs.social + 10 * dt);
    return;
  }

  // 8. Profession Work Execution (Strictly Grounded — Zero Free Resource Generation!)
  const prof = resident.profession ?? 'unassigned';
  if (prof === 'unassigned' || resident.assignmentStatus !== 'accepted') {
    resident.schedulePhase = 'return_home';
    resident.state = 'idle';
    resident.activeTaskLabel =
      resident.assignmentStatus === 'refused'
        ? `Refused duty (${resident.refusalReason ?? 'unwilling'})`
        : 'Unassigned — speak to assign work';
    return;
  }

  if (prof === 'farmer') {
    stepFarmerWork(state, resident, ctx, dt, productivity);
  } else if (prof === 'blacksmith') {
    stepBlacksmithWork(state, resident, ctx, dt, productivity);
  } else if (prof === 'hunter') {
    stepHunterWork(state, resident, ctx, dt, productivity);
  } else if (prof === 'carpenter') {
    stepCarpenterWork(state, resident, ctx, dt, productivity);
  } else if (prof === 'merchant') {
    stepMerchantWork(state, resident, ctx, dt);
  } else if (prof === 'guard') {
    stepGuardWork(state, resident, ctx, dt, productivity);
  }
}

function stepFarmerWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number,
  productivity: number
): void {
  const ts = ctx.tileSize;
  const rTx = Math.floor(resident.x / ts);
  const rTy = Math.floor(resident.y / ts);

  // Check if farmer has hoe or sickle (personal or storage)
  const hasTool =
    getResidentPersonalItemCount(resident, 'hoe') > 0 ||
    getResidentPersonalItemCount(resident, 'sickle') > 0;
  if (!hasTool) {
    const toolStorage = findStorageWithItem(state, 'hoe', 1, resident.id) ?? findStorageWithItem(state, 'sickle', 1, resident.id);
    if (toolStorage) {
      const toolId = getStorageAvailableItemCount(state, toolStorage, 'hoe', resident.id) > 0 ? 'hoe' : 'sickle';
      const stTx = toolStorage.doorTx ?? toolStorage.tx;
      const stTy = toolStorage.doorTy ?? toolStorage.ty;
      resident.activeTaskLabel = `Fetching ${ITEM_CATALOG[toolId]?.name ?? toolId} from ${toolStorage.name}`;
      const mv = ctx.moveTowardPoint(resident, stTx * ts + 16, stTy * ts + 16, 66, dt, 34);
      if (mv.arrived && withdrawFromStorage(state, toolStorage.id, toolId, 1, resident.id).ok) {
        addItemToChestList(resident.personalInventory!, toolId, 1);
        resident.equippedToolId = toolId;
      }
      return;
    }
  }
  const toolMult = hasTool ? 1.0 : 0.7;

  // Find tilled_soil around hearth (and around resident)
  const soilTiles = ctx.findNearbyTiles(ctx.hearthTx, ctx.hearthTy, 18, (t) => t === 'tilled_soil');
  if (soilTiles.length === 0) {
    resident.schedulePhase = 'work';
    resident.state = 'idle';
    resident.activeTaskLabel = 'No tilled farmland found near settlement';
    resident.reportedProblem = 'No tilled farmland available';
    return;
  }

  // Check available seeds (personal inventory OR agricultural/general storage)
  const personalSeed = (resident.personalInventory ?? []).find((it) => it.count > 0 && Boolean(SEED_TO_CROP[it.id]));
  const storageSeedEntry = !personalSeed
    ? (() => {
        for (const seedId of Object.keys(SEED_TO_CROP)) {
          const st = findStorageWithItem(state, seedId, 1, resident.id, ['agricultural_storage', 'general_warehouse', 'food_storage']);
          if (st) return { seedId, storage: st };
        }
        return null;
      })()
    : null;

  // If no personal seed, walk to storage to fetch seeds before planting
  let bestTask: { tx: number; ty: number; kind: 'harvest' | 'water' | 'plant'; score: number } | null = null;
  for (const st of soilTiles) {
    const key = `${st.tx},${st.ty}`;
    const crop = ctx.crops.get(key);
    // Respect crop reservations held by other farmers!
    const reservedByOther = state.reservations.some(
      (r) => r.targetKind === 'crop_tile' && r.resourceKey === key && r.holderId !== resident.id
    );
    if (reservedByOther) continue;

    const dist = Math.hypot(st.tx * ts + 16 - resident.x, st.ty * ts + 16 - resident.y);
    if (crop && crop.stage >= 3) {
      const score = dist * 0.4;
      if (!bestTask || score < bestTask.score) bestTask = { tx: st.tx, ty: st.ty, kind: 'harvest', score };
    } else if (crop && !crop.watered) {
      const score = 200 + dist * 0.7;
      if (!bestTask || score < bestTask.score) bestTask = { tx: st.tx, ty: st.ty, kind: 'water', score };
    } else if (!crop && (personalSeed || storageSeedEntry)) {
      const score = 400 + dist;
      if (!bestTask || score < bestTask.score) bestTask = { tx: st.tx, ty: st.ty, kind: 'plant', score };
    }
  }

  // If task is plant and farmer doesn't hold seeds yet -> walk to storage & withdraw real seed!
  if (bestTask?.kind === 'plant' && !personalSeed && storageSeedEntry) {
    const { seedId, storage } = storageSeedEntry;
    const stTx = storage.doorTx ?? storage.tx;
    const stTy = storage.doorTy ?? storage.ty;
    reserveStorageItem(state, {
      storageId: storage.id,
      itemId: seedId,
      count: 1,
      holderId: resident.id,
      nowSec: ctx.simTimeSec,
    });
    resident.schedulePhase = 'travel_work';
    resident.state = 'farm';
    resident.activeTaskLabel = `Fetching ${ITEM_CATALOG[seedId]?.name ?? seedId} from ${storage.name}`;
    if (!ctx.canReachTile(rTx, rTy, stTx, stTy)) {
      resident.schedulePhase = 'blocked';
      resident.reportedProblem = `Cannot reach ${storage.name} for seeds`;
      return;
    }
    const mv = ctx.moveTowardPoint(resident, stTx * ts + 16, stTy * ts + 16, 66, dt, 34);
    if (mv.arrived) {
      const takeCount = Math.min(3, getStorageAvailableItemCount(state, storage, seedId, resident.id));
      if (takeCount > 0 && withdrawFromStorage(state, storage.id, seedId, takeCount, resident.id).ok) {
        addItemToChestList(resident.personalInventory!, seedId, takeCount);
        resident.reportedProblem = null;
      }
    }
    return;
  }

  if (!bestTask) {
    const emptySoilExists = soilTiles.some((s) => !ctx.crops.has(`${s.tx},${s.ty}`));
    resident.schedulePhase = 'work';
    resident.state = 'farm';
    if (emptySoilExists && !personalSeed && !storageSeedEntry) {
      resident.activeTaskLabel = 'Waiting — no seeds in storage';
      resident.reportedProblem = 'Missing seeds for empty farmland';
    } else {
      resident.activeTaskLabel = 'Tending crops (waiting for growth)';
      resident.reportedProblem = null;
    }
    return;
  }

  const key = `${bestTask.tx},${bestTask.ty}`;
  const reserved = reserveExclusiveTarget(state, {
    targetKind: 'crop_tile',
    resourceKey: key,
    holderId: resident.id,
    nowSec: ctx.simTimeSec,
  });
  if (!reserved) return;

  if (!ctx.canReachTile(rTx, rTy, bestTask.tx, bestTask.ty)) {
    resident.schedulePhase = 'blocked';
    resident.reportedProblem = `Farmland at (${bestTask.tx}, ${bestTask.ty}) is unreachable`;
    releaseReservationById(state, reserved.id);
    return;
  }

  resident.schedulePhase = 'work';
  resident.state = 'farm';
  resident.activeTaskLabel =
    bestTask.kind === 'harvest'
      ? 'Harvesting mature crop'
      : bestTask.kind === 'water'
        ? 'Watering crops'
        : 'Planting seeds';

  const mv = ctx.moveTowardPoint(resident, bestTask.tx * ts + 16, bestTask.ty * ts + 16, 66 * productivity * toolMult, dt, 26);
  if (!mv.arrived || (resident.workCooldown ?? 0) > 0) return;

  const crop = ctx.crops.get(key);
  if (bestTask.kind === 'harvest' && crop && crop.stage >= 3) {
    ctx.crops.delete(key);
    ctx.syncCrop?.(crop, true);
    const yieldDef = CROP_YIELD_MAP[crop.type];
    // Produce goes physically into carryItem so farmer hauls it to storage!
    resident.carryItem = {
      itemId: yieldDef.produceId,
      count: yieldDef.produceCount,
      freshness: 100,
    };
    // Returned seeds go to farmer's personal pack for replanting / storage
    addItemToChestList(resident.personalInventory!, yieldDef.seedId, yieldDef.seedCount);
    resident.skills!.farming = Math.min(10, Number((resident.skills!.farming + 0.15).toFixed(2)));
    resident.dailyProducedCount = (resident.dailyProducedCount ?? 0) + yieldDef.produceCount;
    logProduction(state, ctx.day, resident, yieldDef.produceId, yieldDef.produceCount, 'harvested');
    ctx.spawnFx?.(resident.x, resident.y - 16, `Harvested ${yieldDef.produceCount}x`, '#f7d66d');
    resident.workCooldown = 1.6 / (productivity * toolMult);
    resident.reportedProblem = null;
  } else if (bestTask.kind === 'water' && crop && !crop.watered) {
    crop.watered = true;
    ctx.syncCrop?.(crop, false);
    ctx.spawnFx?.(resident.x, resident.y - 14, 'Watered', '#63a6c9');
    resident.workCooldown = 1.3 / (productivity * toolMult);
    resident.reportedProblem = null;
  } else if (bestTask.kind === 'plant' && !crop && personalSeed) {
    const cropType = SEED_TO_CROP[personalSeed.id];
    if (cropType && removeItemFromChestList(resident.personalInventory!, personalSeed.id, 1)) {
      const planted: CropPlot = {
        tx: bestTask.tx,
        ty: bestTask.ty,
        type: cropType,
        stage: 0,
        growthProgress: 0,
        watered: ctx.weather === 'rain',
      };
      ctx.crops.set(key, planted);
      ctx.syncCrop?.(planted, false);
      ctx.spawnFx?.(resident.x, resident.y - 14, 'Planted', '#99b84f');
      resident.workCooldown = 1.5 / (productivity * toolMult);
      resident.reportedProblem = null;
    }
  }
  releaseReservationById(state, reserved.id);
}

function stepBlacksmithWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number,
  productivity: number
): void {
  const ts = ctx.tileSize;
  const rTx = Math.floor(resident.x / ts);
  const rTy = Math.floor(resident.y / ts);
  const forges = ctx.findNearbyTiles(ctx.hearthTx, ctx.hearthTy, 26, (t) => t === 'forge' || t === 'anvil' || t === 'smelter');
  if (forges.length === 0) {
    resident.schedulePhase = 'blocked';
    resident.reportedProblem = 'No forge or anvil found in settlement';
    resident.activeTaskLabel = 'Needs a Forge or Anvil';
    return;
  }
  const forge = forges[0];
  if (!ctx.canReachTile(rTx, rTy, forge.tx, forge.ty)) {
    resident.schedulePhase = 'blocked';
    resident.reportedProblem = 'Forge is blocked / unreachable';
    return;
  }

  // Pick a recipe with real inputs available
  const recipe = SETTLEMENT_SMITHING_RECIPES.find((rec) => {
    if (resident.skills!.smithing < rec.minSkill) return false;
    return rec.inputs.every(
      (inp) =>
        getResidentPersonalItemCount(resident, inp.itemId) >= inp.count ||
        getTotalStoredItemCount(state, inp.itemId, ['material_storage', 'general_warehouse']) >= inp.count
    );
  });

  if (!recipe) {
    resident.schedulePhase = 'work';
    resident.state = 'idle';
    resident.activeTaskLabel = 'Waiting — lacks ore/coal/ingots in storage';
    resident.reportedProblem = 'Missing smithing materials (ore/coal/ingots) in Material Storage';
    return;
  }

  // Ensure inputs are in personalInventory (fetch from storage if needed)
  for (const inp of recipe.inputs) {
    const have = getResidentPersonalItemCount(resident, inp.itemId);
    if (have < inp.count) {
      const need = inp.count - have;
      const st = findStorageWithItem(state, inp.itemId, need, resident.id, ['material_storage', 'general_warehouse']);
      if (!st) {
        resident.reportedProblem = `Missing ${ITEM_CATALOG[inp.itemId]?.name ?? inp.itemId}`;
        return;
      }
      const stTx = st.doorTx ?? st.tx;
      const stTy = st.doorTy ?? st.ty;
      resident.schedulePhase = 'travel_work';
      resident.activeTaskLabel = `Fetching ${ITEM_CATALOG[inp.itemId]?.name ?? inp.itemId} from ${st.name}`;
      const mv = ctx.moveTowardPoint(resident, stTx * ts + 16, stTy * ts + 16, 66, dt, 34);
      if (mv.arrived && withdrawFromStorage(state, st.id, inp.itemId, need, resident.id).ok) {
        addItemToChestList(resident.personalInventory!, inp.itemId, need);
      }
      return;
    }
  }

  // Walk to forge & craft
  resident.schedulePhase = 'work';
  resident.state = 'gather';
  resident.activeTaskLabel = `Forging ${ITEM_CATALOG[recipe.outputItemId]?.name ?? recipe.outputItemId}`;
  const mv = ctx.moveTowardPoint(resident, forge.tx * ts + 16, forge.ty * ts + 16, 62 * productivity, dt, 34);
  if (!mv.arrived || (resident.workCooldown ?? 0) > 0) return;

  for (const inp of recipe.inputs) {
    removeItemFromChestList(resident.personalInventory!, inp.itemId, inp.count);
  }
  resident.carryItem = {
    itemId: recipe.outputItemId,
    count: recipe.outputCount,
  };
  resident.skills!.smithing = Math.min(10, Number((resident.skills!.smithing + 0.2).toFixed(2)));
  resident.dailyProducedCount = (resident.dailyProducedCount ?? 0) + recipe.outputCount;
  logProduction(state, ctx.day, resident, recipe.outputItemId, recipe.outputCount, 'crafted');
  ctx.spawnFx?.(resident.x, resident.y - 16, `Forged ${ITEM_CATALOG[recipe.outputItemId]?.name ?? recipe.outputItemId}`, '#f7d66d');
  resident.workCooldown = 5.5 / productivity;
  resident.reportedProblem = null;
}

function stepCarpenterWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number,
  productivity: number
): void {
  const ts = ctx.tileSize;
  const rTx = Math.floor(resident.x / ts);
  const rTy = Math.floor(resident.y / ts);
  const recipe = SETTLEMENT_CARPENTRY_RECIPES.find((rec) =>
    rec.inputs.every(
      (inp) =>
        getResidentPersonalItemCount(resident, inp.itemId) >= inp.count ||
        getTotalStoredItemCount(state, inp.itemId, ['material_storage', 'general_warehouse']) >= inp.count
    )
  );

  if (!recipe) {
    resident.schedulePhase = 'work';
    resident.state = 'idle';
    resident.activeTaskLabel = 'Waiting — no timber in material storage';
    resident.reportedProblem = 'Missing wood/timber in Material Storage';
    return;
  }

  for (const inp of recipe.inputs) {
    const have = getResidentPersonalItemCount(resident, inp.itemId);
    if (have < inp.count) {
      const need = inp.count - have;
      const st = findStorageWithItem(state, inp.itemId, need, resident.id, ['material_storage', 'general_warehouse']);
      if (!st) return;
      const stTx = st.doorTx ?? st.tx;
      const stTy = st.doorTy ?? st.ty;
      resident.schedulePhase = 'travel_work';
      resident.activeTaskLabel = `Fetching wood from ${st.name}`;
      const mv = ctx.moveTowardPoint(resident, stTx * ts + 16, stTy * ts + 16, 66, dt, 34);
      if (mv.arrived && withdrawFromStorage(state, st.id, inp.itemId, need, resident.id).ok) {
        addItemToChestList(resident.personalInventory!, inp.itemId, need);
      }
      return;
    }
  }

  const benches = ctx.findNearbyTiles(ctx.hearthTx, ctx.hearthTy, 24, (t) => t === 'carpenter_bench' || t === 'wood_table');
  const bench = benches[0] ?? { tx: ctx.hearthTx, ty: ctx.hearthTy };
  if (!ctx.canReachTile(rTx, rTy, bench.tx, bench.ty)) {
    resident.schedulePhase = 'blocked';
    resident.reportedProblem = 'Carpentry workspace is unreachable';
    return;
  }

  resident.schedulePhase = 'work';
  resident.state = 'gather';
  resident.activeTaskLabel = `Crafting ${ITEM_CATALOG[recipe.outputItemId]?.name ?? recipe.outputItemId}`;
  const mv = ctx.moveTowardPoint(resident, bench.tx * ts + 16, bench.ty * ts + 16, 62 * productivity, dt, 36);
  if (!mv.arrived || (resident.workCooldown ?? 0) > 0) return;

  for (const inp of recipe.inputs) {
    removeItemFromChestList(resident.personalInventory!, inp.itemId, inp.count);
  }
  resident.carryItem = { itemId: recipe.outputItemId, count: recipe.outputCount };
  resident.skills!.carpentry = Math.min(10, Number((resident.skills!.carpentry + 0.18).toFixed(2)));
  resident.dailyProducedCount = (resident.dailyProducedCount ?? 0) + recipe.outputCount;
  logProduction(state, ctx.day, resident, recipe.outputItemId, recipe.outputCount, 'crafted');
  resident.workCooldown = 5.5 / productivity;
  resident.reportedProblem = null;
}

function stepHunterWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number,
  productivity: number
): void {
  const prey = ctx.animals.find(
    (a) => !a.dead && !a.townOwned && (a.kind === 'deer' || a.kind === 'rabbit' || a.kind === 'boar' || a.kind === 'bird') &&
      Math.hypot(a.x - ctx.hearthTx * ctx.tileSize, a.y - ctx.hearthTy * ctx.tileSize) <= 46 * ctx.tileSize
  );
  if (!prey) {
    resident.schedulePhase = 'work';
    resident.state = 'gather';
    resident.activeTaskLabel = 'Patrolling hunting grounds (no prey nearby)';
    return;
  }

  resident.schedulePhase = 'work';
  resident.state = 'combat';
  resident.activeTaskLabel = `Hunting ${prey.name}`;
  const mv = ctx.moveTowardPoint(resident, prey.x, prey.y, 76 * productivity, dt, 44);
  if (!mv.arrived || (resident.workCooldown ?? 0) > 0) return;

  prey.hp -= 25 + resident.skills!.hunting * 4;
  resident.workCooldown = 1.4;
  if (prey.hp <= 0) {
    prey.dead = true;
    const yieldId = prey.kind === 'deer' ? 'raw_venison' : prey.kind === 'boar' ? 'raw_pork' : 'raw_meat';
    const yieldCount = prey.kind === 'rabbit' || prey.kind === 'bird' ? 1 : 2;
    resident.carryItem = { itemId: yieldId, count: yieldCount, freshness: 100 };
    addItemToChestList(resident.personalInventory!, 'raw_hide', 1);
    resident.skills!.hunting = Math.min(10, Number((resident.skills!.hunting + 0.2).toFixed(2)));
    resident.dailyProducedCount = (resident.dailyProducedCount ?? 0) + yieldCount;
    logProduction(state, ctx.day, resident, yieldId, yieldCount, 'hunted');
    ctx.spawnFx?.(prey.x, prey.y - 12, `Hunted ${yieldId}`, '#f7d66d');
    resident.reportedProblem = null;
  }
}

function stepMerchantWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number
): void {
  const tradeStore =
    state.storages.find((s) => s.accessible && s.category === 'trade_warehouse') ??
    state.storages.find((s) => s.accessible && s.category === 'general_warehouse');
  if (!tradeStore) {
    resident.schedulePhase = 'work';
    resident.state = 'idle';
    resident.activeTaskLabel = 'Needs a Trade Warehouse or General Warehouse';
    resident.reportedProblem = 'No accessible storage warehouse for trade stock';
    return;
  }
  const totalItems = tradeStore.items.reduce((acc, i) => acc + i.count, 0);
  const stTx = tradeStore.doorTx ?? tradeStore.tx;
  const stTy = tradeStore.doorTy ?? tradeStore.ty;
  resident.schedulePhase = 'work';
  resident.state = 'idle';
  resident.activeTaskLabel =
    totalItems > 0
      ? `Managing ${tradeStore.name} (${totalItems} goods stocked)`
      : `Awaiting stored goods at ${tradeStore.name}`;
  ctx.moveTowardPoint(resident, stTx * ctx.tileSize + 16, stTy * ctx.tileSize + 16, 56, dt, 38);
  resident.reportedProblem = totalItems === 0 ? 'Trade warehouse has no stocked goods to sell' : null;
}

function stepGuardWork(
  state: SettlementSimulationState,
  resident: Colonist,
  ctx: SettlementWorldContext,
  dt: number,
  productivity: number
): void {
  if (!resident.equippedWeaponName && getResidentPersonalItemCount(resident, 'iron_sword') === 0) {
    resident.reportedProblem = null;
  }
  resident.schedulePhase = 'work';
  resident.state = 'idle';
  resident.activeTaskLabel = `Patrolling settlement perimeter (${Math.round(productivity * 100)}% readiness)`;
  const angle = (hashSeed(resident.id) % 360) * (Math.PI / 180) + ctx.simTimeSec * 0.22;
  const patrolTx = ctx.hearthTx + Math.round(Math.cos(angle) * 6);
  const patrolTy = ctx.hearthTy + Math.round(Math.sin(angle) * 6);
  ctx.moveTowardPoint(resident, patrolTx * ctx.tileSize + 16, patrolTy * ctx.tileSize + 16, 62 * productivity, dt, 24);
}

// ---------------- TRADE AGAINST ACTUAL STORED RESOURCES ----------------

export function tradeBuyFromSettlementStorage(
  state: SettlementSimulationState,
  itemId: string,
  count: number,
  unitPriceCopper: number,
  playerGoldCopper: number
): {
  ok: boolean;
  message: string;
  costCopper: number;
} {
  if (!Number.isSafeInteger(count) || count <= 0) {
    return { ok: false, message: 'Invalid quantity.', costCopper: 0 };
  }
  const available = getTotalStoredItemCount(state, itemId, ['trade_warehouse', 'general_warehouse', 'food_storage', 'agricultural_storage', 'material_storage']);
  if (available < count) {
    return {
      ok: false,
      message: `Settlement storage only holds ${available}x ${ITEM_CATALOG[itemId]?.name ?? itemId} (merchants cannot sell unstocked goods).`,
      costCopper: 0,
    };
  }
  const totalCost = Math.max(1, unitPriceCopper) * count;
  if (playerGoldCopper < totalCost) {
    return { ok: false, message: 'Not enough coin.', costCopper: 0 };
  }

  let remaining = count;
  const order: StorageBuildingCategory[] = [
    'trade_warehouse',
    'general_warehouse',
    getPreferredStorageCategory(itemId),
  ];
  for (const cat of order) {
    for (const st of state.storages) {
      if (remaining <= 0) break;
      if (st.category !== cat || !st.accessible) continue;
      const inStore = getStorageAvailableItemCount(state, st, itemId);
      const take = Math.min(remaining, inStore);
      if (take > 0) {
        withdrawFromStorage(state, st.id, itemId, take);
        remaining -= take;
      }
    }
  }
  state.treasuryGold += totalCost;
  return {
    ok: true,
    costCopper: totalCost,
    message: `Purchased ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} from real settlement stock.`,
  };
}

export function tradeSellToSettlementStorage(
  state: SettlementSimulationState,
  itemId: string,
  count: number,
  unitSellPriceCopper: number
): {
  ok: boolean;
  message: string;
  payoutCopper: number;
} {
  if (!Number.isSafeInteger(count) || count <= 0) {
    return { ok: false, message: 'Invalid quantity.', payoutCopper: 0 };
  }
  const totalPayout = Math.max(1, unitSellPriceCopper) * count;
  if (state.treasuryGold < totalPayout) {
    return {
      ok: false,
      message: `Settlement merchant treasury (${state.treasuryGold}c) cannot afford ${totalPayout}c.`,
      payoutCopper: 0,
    };
  }
  const targetStorage = findStorageForDeposit(state, itemId, count);
  if (!targetStorage) {
    return {
      ok: false,
      message: 'Settlement storage buildings lack capacity for these goods.',
      payoutCopper: 0,
    };
  }
  const dep = depositToStorage(state, targetStorage.id, itemId, count);
  if (!dep.ok || dep.deposited < count) {
    return {
      ok: false,
      message: dep.reason ?? 'Storage full.',
      payoutCopper: 0,
    };
  }
  state.treasuryGold -= totalPayout;
  return {
    ok: true,
    payoutCopper: totalPayout,
    message: `Sold ${count}x ${ITEM_CATALOG[itemId]?.name ?? itemId} into ${targetStorage.name}.`,
  };
}

// ---------------- PERSISTENT AWAY / MULTI-DAY SIMULATION ----------------

export function simulateSettlementAwaySeconds(
  state: SettlementSimulationState,
  residents: Colonist[],
  crops: Map<string, CropPlot>,
  secondsElapsed: number,
  dayStart: number,
  weather: WeatherType,
  onSyncCrop?: (crop: CropPlot, remove?: boolean) => void
): {
  daysSimulated: number;
  mealsConsumed: number;
  cropsHarvested: number;
  itemsCrafted: number;
} {
  if (secondsElapsed <= 0) {
    return { daysSimulated: 0, mealsConsumed: 0, cropsHarvested: 0, itemsCrafted: 0 };
  }
  const totalSteps = Math.max(1, Math.min(120, Math.round(secondsElapsed / 30)));
  const stepSec = secondsElapsed / totalSteps;
  let mealsConsumed = 0;
  let cropsHarvested = 0;
  let itemsCrafted = 0;

  for (let s = 0; s < totalSteps; s++) {
    const stepDay = dayStart + Math.floor((s * stepSec) / 600);
    // Advance watered crops
    for (const crop of crops.values()) {
      if (weather === 'rain') crop.watered = true;
      if (crop.stage < 3) {
        crop.growthProgress += (crop.watered ? 6.5 : 2.2) * stepSec;
        while (crop.growthProgress >= 100 && crop.stage < 3) {
          crop.growthProgress -= 100;
          crop.stage += 1;
        }
        onSyncCrop?.(crop, false);
      }
    }

    for (const res of residents) {
      hydrateSettlementResident(res, null, stepDay);
      const needs = res.needs!;
      const dayFrac = stepSec / 600;
      needs.hunger = Math.max(0, needs.hunger - 58 * dayFrac);
      needs.thirst = Math.max(0, needs.thirst - 66 * dayFrac);
      needs.sleep = Math.max(0, needs.sleep - 40 * dayFrac);
      needs.energy = Math.max(0, needs.energy - 40 * dayFrac);

      // Sleep recovery when housed
      if (res.homeHouseId) {
        const home = state.houses.find((h) => h.id === res.homeHouseId);
        if (home && home.doorAccessible) {
          needs.sleep = Math.min(100, needs.sleep + 45 * dayFrac);
          needs.energy = Math.min(100, needs.energy + 45 * dayFrac);
        }
      }

      if (needs.hunger < 45) {
        const ate = tryConsumeFoodForResident(state, res, stepDay);
        if (ate.fed) {
          mealsConsumed += 1;
          res.reportedProblem = null;
        } else {
          res.reportedProblem = 'Food shortage during absence';
        }
      }
      if (needs.thirst < 45) {
        needs.thirst = Math.min(100, needs.thirst + 55);
      }

      if (res.assignmentStatus !== 'accepted' || res.profession === 'unassigned') continue;

      if (res.profession === 'farmer') {
        // Harvest mature crops and store physically in settlement storage
        for (const [key, crop] of [...crops.entries()]) {
          if (crop.stage >= 3) {
            const yDef = CROP_YIELD_MAP[crop.type];
            const store = findStorageForDeposit(state, yDef.produceId, yDef.produceCount, res.id);
            if (store) {
              const dep = depositToStorage(state, store.id, yDef.produceId, yDef.produceCount, 100);
              if (dep.deposited > 0) {
                crops.delete(key);
                onSyncCrop?.(crop, true);
                cropsHarvested += dep.deposited;
                logProduction(state, stepDay, res, yDef.produceId, dep.deposited, 'harvested');
                // Replant ONLY if real seed exists!
                const seedStore = findStorageWithItem(state, yDef.seedId, 1, res.id);
                if (seedStore && withdrawFromStorage(state, seedStore.id, yDef.seedId, 1, res.id).ok) {
                  const replanted: CropPlot = {
                    tx: crop.tx,
                    ty: crop.ty,
                    type: crop.type,
                    stage: 0,
                    growthProgress: 0,
                    watered: weather === 'rain',
                  };
                  crops.set(key, replanted);
                  onSyncCrop?.(replanted, false);
                } else if (yDef.seedCount > 0) {
                  // Use harvested seed
                  const replanted: CropPlot = {
                    tx: crop.tx,
                    ty: crop.ty,
                    type: crop.type,
                    stage: 0,
                    growthProgress: 0,
                    watered: weather === 'rain',
                  };
                  crops.set(key, replanted);
                  onSyncCrop?.(replanted, false);
                  if (yDef.seedCount > 1) {
                    const seedTarget = findStorageForDeposit(state, yDef.seedId, yDef.seedCount - 1, res.id);
                    if (seedTarget) depositToStorage(state, seedTarget.id, yDef.seedId, yDef.seedCount - 1);
                  }
                }
                break;
              }
            }
          } else if (!crop.watered) {
            crop.watered = true;
            onSyncCrop?.(crop, false);
          }
        }
      } else if (res.profession === 'blacksmith' && s % 3 === 0) {
        const rec = SETTLEMENT_SMITHING_RECIPES.find((r) =>
          r.inputs.every((inp) => getTotalStoredItemCount(state, inp.itemId) >= inp.count)
        );
        if (rec) {
          const outStore = findStorageForDeposit(state, rec.outputItemId, rec.outputCount);
          if (outStore) {
            for (const inp of rec.inputs) {
              const st = findStorageWithItem(state, inp.itemId, inp.count);
              if (st) withdrawFromStorage(state, st.id, inp.itemId, inp.count);
            }
            depositToStorage(state, outStore.id, rec.outputItemId, rec.outputCount);
            itemsCrafted += rec.outputCount;
            logProduction(state, stepDay, res, rec.outputItemId, rec.outputCount, 'crafted');
          }
        }
      } else if (res.profession === 'carpenter' && s % 3 === 0) {
        const rec = SETTLEMENT_CARPENTRY_RECIPES.find((r) =>
          r.inputs.every((inp) => getTotalStoredItemCount(state, inp.itemId) >= inp.count)
        );
        if (rec) {
          const outStore = findStorageForDeposit(state, rec.outputItemId, rec.outputCount);
          if (outStore) {
            for (const inp of rec.inputs) {
              const st = findStorageWithItem(state, inp.itemId, inp.count);
              if (st) withdrawFromStorage(state, st.id, inp.itemId, inp.count);
            }
            depositToStorage(state, outStore.id, rec.outputItemId, rec.outputCount);
            itemsCrafted += rec.outputCount;
            logProduction(state, stepDay, res, rec.outputItemId, rec.outputCount, 'crafted');
          }
        }
      }
    }
  }

  return {
    daysSimulated: Number((secondsElapsed / 600).toFixed(2)),
    mealsConsumed,
    cropsHarvested,
    itemsCrafted,
  };
}

// ---------------- LIVE PROBLEM AGGREGATOR ----------------

export function collectSettlementProblems(
  state: SettlementSimulationState,
  residents: Colonist[],
  day: number
): SettlementProblemReport[] {
  const problems: SettlementProblemReport[] = [];

  for (const house of state.houses) {
    if (!house.doorAccessible) {
      problems.push({
        id: `prob_house_${house.id}`,
        kind: house.usableDoorCount !== 1 ? 'multi_door' : 'blocked_door',
        severity: 'critical',
        summary: `${house.name}: ${house.doorBlockedReason ?? 'Entrance door invalid or blocked.'}`,
        day,
      });
    }
  }

  for (const st of state.storages) {
    if (!st.accessible) {
      problems.push({
        id: `prob_store_block_${st.id}`,
        kind: 'blocked_door',
        severity: 'warning',
        summary: `${st.name}: ${st.blockedReason ?? 'Storage entrance is blocked.'}`,
        day,
      });
    } else if (getStorageUsedCapacity(st) >= st.maxCapacity) {
      problems.push({
        id: `prob_store_full_${st.id}`,
        kind: 'storage_full',
        severity: 'warning',
        summary: `${st.name} is at full capacity (${st.maxCapacity}/${st.maxCapacity}).`,
        day,
      });
    }
  }

  const totalFood = state.storages.reduce((acc, s) => {
    return (
      acc +
      s.items.reduce((sum, it) => sum + (EDIBLE_ITEM_IDS.has(it.id) ? it.count : 0), 0)
    );
  }, 0) + state.household.pantryItems.reduce((sum, it) => sum + (EDIBLE_ITEM_IDS.has(it.id) ? it.count : 0), 0);

  if (residents.length > 0 && totalFood === 0) {
    problems.push({
      id: 'prob_food_shortage',
      kind: 'food_shortage',
      severity: 'critical',
      summary: `No edible food remaining in settlement storage or household pantry for ${residents.length} resident(s).`,
      day,
    });
  }

  for (const res of residents) {
    if (!res.homeHouseId) {
      problems.push({
        id: `prob_homeless_${res.id}`,
        kind: 'homeless',
        severity: 'warning',
        residentId: res.id,
        residentName: res.name,
        summary: `${res.name} has no assigned residence.`,
        day,
      });
    }
    if (res.assignmentStatus === 'refused' && res.refusalReason) {
      problems.push({
        id: `prob_refused_${res.id}`,
        kind: 'assignment_refused',
        severity: 'warning',
        residentId: res.id,
        residentName: res.name,
        summary: `${res.name} refused assignment: ${res.refusalReason}`,
        day,
      });
    }
    if (res.reportedProblem) {
      problems.push({
        id: `prob_res_${res.id}`,
        kind: res.schedulePhase === 'blocked' ? 'unreachable' : 'missing_materials',
        severity: res.schedulePhase === 'blocked' ? 'critical' : 'warning',
        residentId: res.id,
        residentName: res.name,
        summary: `${res.name}: ${res.reportedProblem}`,
        day,
      });
    }
  }

  state.problems = problems;
  return problems;
}

export function buildSettlementOverviewSnapshot(
  state: SettlementSimulationState,
  residents: Colonist[],
  relations: Record<string, NpcRelationship>,
  day: number
) {
  const problems = collectSettlementProblems(state, residents, day);
  const totalStorageCapacity = state.storages.reduce((acc, s) => acc + s.maxCapacity, 0);
  const totalStorageUsed = state.storages.reduce((acc, s) => acc + getStorageUsedCapacity(s), 0);
  const totalFood =
    state.storages.reduce(
      (acc, s) =>
        acc + s.items.reduce((sum, it) => sum + (EDIBLE_ITEM_IDS.has(it.id) ? it.count : 0), 0),
      0
    ) +
    state.household.pantryItems.reduce(
      (sum, it) => sum + (EDIBLE_ITEM_IDS.has(it.id) ? it.count : 0),
      0
    );
  const tradeStock = getAllStoredTradeStock(state);

  return {
    day,
    residents: residents.map((r) => {
      hydrateSettlementResident(r, null, day);
      const house = r.homeHouseId ? state.houses.find((h) => h.id === r.homeHouseId) ?? null : null;
      const rel = relations[r.id];
      return {
        id: r.id,
        name: r.name,
        role: r.role,
        profession: r.profession ?? 'unassigned',
        assignmentStatus: r.assignmentStatus ?? 'unassigned',
        refusalReason: r.refusalReason ?? null,
        loyalty: Math.round(r.loyalty ?? 60),
        affinity: rel?.affinity ?? 0,
        skills: { ...r.skills! },
        needs: { ...r.needs! },
        traits: [...(r.personalityProfile?.traits ?? [])],
        preferredProfessions: [...(r.personalityProfile?.preferredProfessions ?? [])],
        schedulePhase: r.schedulePhase ?? 'wake_eat',
        activeTaskLabel: r.activeTaskLabel ?? 'Standing by',
        reportedProblem: r.reportedProblem ?? null,
        houseId: r.homeHouseId ?? null,
        houseName: house?.name ?? null,
        personalInventory: [...(r.personalInventory ?? [])],
        carryItem: r.carryItem ? { ...r.carryItem } : null,
        expeditionInvited: Boolean(r.expeditionInvited),
        isSpouse: Boolean(r.isSpouse),
        memories: [...(r.memories ?? [])],
      };
    }),
    houses: state.houses.map((h) => ({ ...h, residentIds: [...h.residentIds] })),
    storages: state.storages.map((s) => ({
      ...s,
      used: getStorageUsedCapacity(s),
      items: s.items.map((i) => ({ ...i })),
    })),
    household: {
      ...state.household,
      pantryItems: state.household.pantryItems.map((i) => ({ ...i })),
      contributionsLog: [...state.household.contributionsLog],
    },
    reservations: [...state.reservations],
    problems,
    productionLog: [...state.productionLog],
    totalStorageCapacity,
    totalStorageUsed,
    totalFood,
    tradeStock,
    treasuryGold: state.treasuryGold,
  };
}

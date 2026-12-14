import { AnimalSkillId, CharacterSave, HotbarSlot, WorldSave } from '../types/game';
import { createDefaultCharacter, getAnimalSkillsForRace } from './catalog';
import { getDefaultWeaponSprite } from './customDefaults';
import { isValidDollViewGrid, isValidSpriteGrid, SPRITE_KNUCKLES } from './pixelArt';
import { generateOfflineQuests } from './questGen';
import { isAnimalRace, stripUnsolicitedChapterQuests } from './isekaiSaga';
import { normalizeLanguageMap } from './languages';
import {
  CLASS_SKILL_BY_ID,
  getXpRequiredForLevel,
  sanitizeClassTalents,
} from './classSkillTrees';

const CHAR_STORAGE_KEY = 'mypixellife_characters_v1';
const WORLD_STORAGE_KEY = 'mypixellife_worlds_v1';

export function hydrateCharacter(raw: Partial<CharacterSave>): CharacterSave {
  const gender = raw.gender === 'female' ? 'female' : 'male';
  const race = raw.race || 'human';
  const base = createDefaultCharacter(raw.name || 'Alden', raw.title || 'Hearthbound', race, gender);
  const animalForm = isAnimalRace(race);
  const speciesSkills = getAnimalSkillsForRace(race);
  const sanitizedHotbar: (HotbarSlot | null)[] = Array.isArray(raw.hotbar) ? [...raw.hotbar] : [...base.hotbar];
  if (animalForm) {
    const blockedTools = new Set([
      'axe',
      'pickaxe',
      'shovel',
      'hoe',
      'fishing_rod',
      'sickle',
      'repair_hammer',
      'repair_kit',
    ]);
    for (let i = 0; i < sanitizedHotbar.length; i++) {
      const sl = sanitizedHotbar[i];
      if (!sl) continue;
      if (sl.kind === 'spell' || sl.kind === 'shield' || sl.kind === 'class_skill') {
        sanitizedHotbar[i] = null;
      } else if (sl.kind === 'weapon' && !sl.refId.startsWith('w_natural_')) {
        sanitizedHotbar[i] = { kind: 'weapon', refId: base.weapons[0]?.id ?? `w_natural_${race}` };
      } else if (sl.kind === 'item' && blockedTools.has(sl.itemId)) {
        sanitizedHotbar[i] = null;
      }
    }
    const existingSkillIds = new Set(
      sanitizedHotbar
        .filter((s): s is Extract<HotbarSlot, { kind: 'animal_skill' }> => Boolean(s && s.kind === 'animal_skill'))
        .map((s) => s.skillId)
    );
    for (const sk of speciesSkills) {
      if (!existingSkillIds.has(sk.id)) {
        const emptyIdx = sanitizedHotbar.findIndex((s) => s === null);
        if (emptyIdx >= 0) {
          sanitizedHotbar[emptyIdx] = { kind: 'animal_skill', skillId: sk.id };
          existingSkillIds.add(sk.id);
        }
      }
    }
  }
  const mergedClassTalents = animalForm
    ? {}
    : sanitizeClassTalents(raw.classTalents, raw.specializedClass);
  if (!animalForm) {
    for (let i = 0; i < sanitizedHotbar.length; i++) {
      const sl = sanitizedHotbar[i];
      if (sl && sl.kind === 'class_skill') {
        const def = CLASS_SKILL_BY_ID[sl.skillId];
        if (!def || def.kind !== 'active' || (mergedClassTalents[sl.skillId] ?? 0) < 1) {
          sanitizedHotbar[i] = null;
        }
      }
    }
  }
  const mergedLevel = Math.max(1, Math.floor(raw.stats?.level ?? base.stats.level));
  const balancedXpToNext = getXpRequiredForLevel(mergedLevel);
  const rawXpToNext = raw.stats?.xpToNext ?? balancedXpToNext;
  const mergedXpToNext =
    rawXpToNext > balancedXpToNext ? balancedXpToNext : Math.max(50, Math.round(rawXpToNext));
  const mergedAnimalSkills: Partial<Record<AnimalSkillId, number>> | undefined = animalForm
    ? Object.fromEntries(
        speciesSkills.map((sk) => [
          sk.id,
          Math.max(1, Math.min(5, Math.round(raw.animalSkillLevels?.[sk.id] ?? 1))),
        ])
      )
    : undefined;

  return {
    ...base,
    ...raw,
    gender,
    sprite: isValidSpriteGrid(raw.sprite) ? [...raw.sprite] : [...base.sprite],
    paperDollViews: raw.paperDollViews
      ? {
          ...(isValidDollViewGrid(raw.paperDollViews.left) ? { left: [...raw.paperDollViews.left] } : {}),
          ...(isValidDollViewGrid(raw.paperDollViews.center) ? { center: [...raw.paperDollViews.center] } : {}),
          ...(isValidDollViewGrid(raw.paperDollViews.right) ? { right: [...raw.paperDollViews.right] } : {}),
        }
      : undefined,
    stats: {
      ...base.stats,
      ...(raw.stats || {}),
      level: mergedLevel,
      xpToNext: mergedXpToNext,
      skillPoints: raw.stats?.skillPoints ?? 3,
      maxMana: animalForm ? 0 : (raw.stats?.maxMana ?? base.stats.maxMana),
      arcana: animalForm ? 0 : (raw.stats?.arcana ?? base.stats.arcana),
      forging: animalForm ? 0 : (raw.stats?.forging ?? base.stats.forging),
      gathering: raw.stats?.gathering ?? base.stats.gathering,
    },
    combatStyle: {
      ...base.combatStyle,
      ...(raw.combatStyle || {}),
    },
    weapons: (() => {
      if (animalForm) {
        const naturals = (Array.isArray(raw.weapons) ? raw.weapons : []).filter((w) =>
          w.id.startsWith('w_natural_')
        );
        return naturals.length > 0 ? naturals : base.weapons;
      }
      const list = Array.isArray(raw.weapons) && raw.weapons.length > 0 ? raw.weapons : base.weapons;
      const defaultKnuckles = getDefaultWeaponSprite('knuckles');
      const hasCustomDefault =
        defaultKnuckles.length !== SPRITE_KNUCKLES.length ||
        defaultKnuckles.some((px, i) => px !== SPRITE_KNUCKLES[i]);
      if (!hasCustomDefault) return list;
      return list.map((w) =>
        w.id === 'w_brass_knuckles' &&
        w.kind === 'knuckles' &&
        w.sprite.length === SPRITE_KNUCKLES.length &&
        w.sprite.every((px, i) => px === SPRITE_KNUCKLES[i])
          ? { ...w, sprite: [...defaultKnuckles] }
          : w
      );
    })(),
    shields: animalForm ? [] : Array.isArray(raw.shields) && raw.shields.length > 0 ? raw.shields : base.shields,
    armors: animalForm ? [] : Array.isArray(raw.armors) && raw.armors.length > 0 ? raw.armors : base.armors,
    spells: animalForm ? [] : Array.isArray(raw.spells) && raw.spells.length > 0 ? raw.spells : base.spells,
    equippedWeaponId: animalForm
      ? base.weapons[0]?.id ?? `w_natural_${race}`
      : (raw.equippedWeaponId ?? base.equippedWeaponId),
    equippedShieldId: animalForm ? null : (raw.equippedShieldId ?? base.equippedShieldId),
    equippedSpellId: animalForm ? '' : (raw.equippedSpellId ?? base.equippedSpellId),
    unlockedMounts: animalForm
      ? []
      : Array.isArray(raw.unlockedMounts) && raw.unlockedMounts.length > 0
        ? raw.unlockedMounts
        : base.unlockedMounts,
    activeMount: animalForm ? 'none' : (raw.activeMount ?? 'none'),
    mountSprites: raw.mountSprites ? { ...raw.mountSprites } : {},
    equippedOffhandWeaponId: animalForm ? null : (raw.equippedOffhandWeaponId ?? null),
    equippedArmor: animalForm
      ? {
          helm: null,
          chest: null,
          legs: null,
          boots: null,
          belt: null,
          ring: null,
          ring2: null,
        }
      : {
          helm: raw.equippedArmor?.helm ?? base.equippedArmor.helm,
          chest: raw.equippedArmor?.chest ?? base.equippedArmor.chest,
          legs: raw.equippedArmor?.legs ?? base.equippedArmor.legs,
          boots: raw.equippedArmor?.boots !== undefined ? raw.equippedArmor.boots : null,
          belt: raw.equippedArmor?.belt !== undefined ? raw.equippedArmor.belt : null,
          ring: raw.equippedArmor?.ring !== undefined ? raw.equippedArmor.ring : null,
          ring2: raw.equippedArmor?.ring2 !== undefined ? raw.equippedArmor.ring2 : null,
        },
    hotbar: sanitizedHotbar,
    factions: {
      ...base.factions,
      ...(raw.factions || {}),
    },
    bestiary: raw.bestiary ?? {},
    knownBlueprints: animalForm
      ? []
      : Array.isArray(raw.knownBlueprints)
        ? raw.knownBlueprints
        : base.knownBlueprints,
    professions: {
      ...base.professions,
      ...(raw.professions || {}),
    } as CharacterSave['professions'],
    professionXp: { ...(raw.professionXp || {}) },
    discoveredRecipes: animalForm
      ? []
      : Array.isArray(raw.discoveredRecipes) && raw.discoveredRecipes.length > 0
        ? raw.discoveredRecipes
        : base.discoveredRecipes,
    guildPoints: raw.guildPoints ?? 10,
    allegianceFaction: raw.allegianceFaction ?? base.allegianceFaction ?? null,
    languages: normalizeLanguageMap(race, raw.languages),
    animalSkillLevels: mergedAnimalSkills,
    classTalents: mergedClassTalents,
    talentRespecCount: Math.max(0, Math.floor(raw.talentRespecCount ?? 0)),
    animalDualFavor: animalForm
      ? {
          kingdom: Math.max(0, Math.min(100, raw.animalDualFavor?.kingdom ?? base.animalDualFavor?.kingdom ?? 10)),
          monster: Math.max(0, Math.min(100, raw.animalDualFavor?.monster ?? base.animalDualFavor?.monster ?? 10)),
        }
      : raw.animalDualFavor,
    firstFlameShards: {
      order: Math.max(0, Math.min(3, raw.firstFlameShards?.order ?? 0)),
      instinct: Math.max(0, Math.min(3, raw.firstFlameShards?.instinct ?? 0)),
      balance: Math.max(0, Math.min(3, raw.firstFlameShards?.balance ?? 0)),
    },
    threefoldEnding: raw.threefoldEnding ?? null,
    gold: animalForm
      ? 0
      : (raw.currencyVersion ?? 0) < 2
        ? Math.max(0, Math.round((raw.gold ?? 18) * 100))
        : (raw.gold ?? base.gold),
    currencyVersion: 3,
  };
}

export function loadCharacters(): CharacterSave[] {
  try {
    const raw = localStorage.getItem(CHAR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CharacterSave>[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(hydrateCharacter);
      }
    }
  } catch {
    // ignore storage errors
  }
  const starter = createDefaultCharacter('Alden', 'Hearthbound', 'human');
  saveCharacters([starter]);
  return [starter];
}

export function saveCharacters(chars: CharacterSave[]): void {
  try {
    localStorage.setItem(CHAR_STORAGE_KEY, JSON.stringify(chars));
  } catch {
    // ignore quota errors
  }
}

export function upsertCharacter(char: CharacterSave): CharacterSave[] {
  const cloned = hydrateCharacter(JSON.parse(JSON.stringify(char)));
  const list = loadCharacters();
  const idx = list.findIndex((c) => c.id === cloned.id);
  if (idx >= 0) {
    list[idx] = cloned;
  } else {
    list.push(cloned);
  }
  saveCharacters(list);
  return list;
}

export function deleteCharacter(charId: string): CharacterSave[] {
  const list = loadCharacters().filter((c) => c.id !== charId);
  if (list.length === 0) {
    const starter = createDefaultCharacter('Alden', 'Hearthbound', 'human');
    saveCharacters([starter]);
    return [starter];
  }
  saveCharacters(list);
  return list;
}

export function loadWorlds(): WorldSave[] {
  try {
    const raw = localStorage.getItem(WORLD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorldSave[];
      if (Array.isArray(parsed)) {
        return parsed.map((w) => {
          const needsCurrencyMigration = (w.currencyVersion ?? 0) < 2;
          const needsV3Fixup = (w.currencyVersion ?? 0) < 3;
          const economyState = { ...(w.economyState ?? {}) };
          if (needsCurrencyMigration) {
            for (const key of Object.keys(economyState)) {
              const econ = economyState[key];
              if (econ) {
                economyState[key] = {
                  ...econ,
                  treasuryGold: Math.round((econ.treasuryGold ?? 225) * 100),
                };
              }
            }
          }
          const buildings = Array.isArray(w.buildings)
            ? w.buildings.map((b) =>
                needsCurrencyMigration
                  ? {
                      ...b,
                      priceGold: Math.round((b.priceGold ?? 100) * 100),
                      rentPerDay: Math.round((b.rentPerDay ?? 14) * 100),
                    }
                  : needsV3Fixup
                    ? {
                        ...b,
                        priceGold: (b.priceGold ?? 100) < 500 ? Math.round((b.priceGold ?? 100) * 100) : b.priceGold,
                        rentPerDay: (b.rentPerDay ?? 14) < 200 ? Math.round((b.rentPerDay ?? 14) * 100) : b.rentPerDay,
                      }
                    : b
              )
            : [];
          const quests = Array.isArray(w.quests)
            ? w.quests.map((q) =>
                needsCurrencyMigration
                  ? { ...q, rewardGold: Math.round((q.rewardGold ?? 15) * 100) }
                  : needsV3Fixup && (q.rewardGold ?? 15) < 400
                    ? { ...q, rewardGold: Math.round((q.rewardGold ?? 15) * 100) }
                    : q
              )
            : [];
          const guildContracts =
            Array.isArray(w.guildContracts) && w.guildContracts.length > 0
              ? w.guildContracts.map((q) =>
                  needsCurrencyMigration
                    ? { ...q, rewardGold: Math.round((q.rewardGold ?? 20) * 100) }
                    : needsV3Fixup && (q.rewardGold ?? 20) < 400
                      ? { ...q, rewardGold: Math.round((q.rewardGold ?? 20) * 100) }
                      : q
                )
              : generateOfflineQuests(w.day || 1, 1, 3);

          return {
            ...w,
            currencyVersion: 3,
            mounts: Array.isArray(w.mounts) ? w.mounts : [],
            animals: Array.isArray(w.animals) ? w.animals : [],
            harvestedNodeIds: Array.isArray(w.harvestedNodeIds) ? w.harvestedNodeIds : [],
            depletedNodes: w.depletedNodes && typeof w.depletedNodes === 'object' ? w.depletedNodes : {},
            buildings,
            quests: stripUnsolicitedChapterQuests(quests),
            signLabels: w.signLabels && typeof w.signLabels === 'object' ? w.signLabels : {},
            interiorMaps: w.interiorMaps ?? {},
            dungeonMaps: w.dungeonMaps ?? {},
            economyState,
            settlementLawState:
              w.settlementLawState && typeof w.settlementLawState === 'object' ? w.settlementLawState : {},
            settlementState:
              w.settlementState && typeof w.settlementState === 'object'
                ? {
                    houses: Array.isArray(w.settlementState.houses) ? w.settlementState.houses : [],
                    storages: Array.isArray(w.settlementState.storages) ? w.settlementState.storages : [],
                    household: w.settlementState.household ?? {
                      houseId: null,
                      memberIds: [],
                      pantryItems: [],
                      maxCapacity: 60,
                      silverCopper: 0,
                      dailyFoodConsumed: 0,
                      contributionsLog: [],
                    },
                    reservations: Array.isArray(w.settlementState.reservations)
                      ? w.settlementState.reservations
                      : [],
                    problems: Array.isArray(w.settlementState.problems) ? w.settlementState.problems : [],
                    productionLog: Array.isArray(w.settlementState.productionLog)
                      ? w.settlementState.productionLog
                      : [],
                    treasuryGold:
                      typeof w.settlementState.treasuryGold === 'number'
                        ? w.settlementState.treasuryGold
                        : 1500,
                    lastSimulatedDay: w.settlementState.lastSimulatedDay ?? (w.day || 1),
                    lastSimulatedTimeOfDay: w.settlementState.lastSimulatedTimeOfDay ?? (w.timeOfDay || 0.16),
                  }
                : {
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
                    lastSimulatedDay: w.day || 1,
                    lastSimulatedTimeOfDay: w.timeOfDay || 0.16,
                  },
            guildContracts,
            apiaryReadyDay: w.apiaryReadyDay && typeof w.apiaryReadyDay === 'object' ? w.apiaryReadyDay : {},
            snareTrapReadyDay: w.snareTrapReadyDay && typeof w.snareTrapReadyDay === 'object' ? w.snareTrapReadyDay : {},
            activeRegionId: w.activeRegionId ?? 'heartlands',
            discoveredRegions:
              Array.isArray(w.discoveredRegions) && w.discoveredRegions.length > 0
                ? w.discoveredRegions
                : ['heartlands'],
            regions: w.regions && typeof w.regions === 'object' ? w.regions : {},
            snowPreTiles: Array.isArray(w.snowPreTiles) ? w.snowPreTiles : [],
            npcRelations: w.npcRelations && typeof w.npcRelations === 'object' ? w.npcRelations : {},
            spouseNpcId: w.spouseNpcId ?? null,
            children: Array.isArray(w.children)
              ? w.children.map((ch) => ({
                  ...ch,
                  stage: (ch.stage as string) === 'infant' ? 'baby' : ch.stage,
                }))
              : [],
            pregnancy: w.pregnancy ?? null,
            pendingAdoption: w.pendingAdoption ?? null,
            introSeen: w.introSeen ?? true,
            mainQuestChapter: w.mainQuestChapter ?? 1,
            demonKingDefeatedCount: w.demonKingDefeatedCount ?? 0,
            activeWorldEvent: w.activeWorldEvent ?? null,
            completedEvents: Array.isArray(w.completedEvents) ? w.completedEvents : [],
            strongholds: Array.isArray(w.strongholds) ? w.strongholds : [],
            boats: Array.isArray(w.boats) ? w.boats : [],
            playerFaction: w.playerFaction ?? null,
            savedPlayerPos: w.savedPlayerPos ?? null,
          };
        });
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveWorlds(worlds: WorldSave[]): void {
  try {
    localStorage.setItem(WORLD_STORAGE_KEY, JSON.stringify(worlds));
  } catch {
    // ignore
  }
}

export function upsertWorld(world: WorldSave): WorldSave[] {
  const list = loadWorlds();
  const idx = list.findIndex((w) => w.id === world.id);
  if (idx >= 0) {
    list[idx] = world;
  } else {
    list.unshift(world);
  }
  saveWorlds(list.slice(0, 8));
  return list;
}

export function deleteWorld(worldId: string): WorldSave[] {
  const list = loadWorlds().filter((w) => w.id !== worldId);
  saveWorlds(list);
  return list;
}

export function createNewWorldSave(name: string, seed?: number): WorldSave {
  return {
    id: `world_${Date.now().toString(36)}`,
    name: name.trim() || 'Ashen Bastion',
    seed: seed ?? Math.floor(Math.random() * 899999) + 100000,
    day: 1,
    timeOfDay: 0.16,
    weather: 'clear',
    weatherTimer: 95,
    activeRegionId: 'heartlands',
    discoveredRegions: ['heartlands'],
    regions: {},
    snowPreTiles: [],
    introSeen: false,
    tileOverrides: [],
    harvestedNodeIds: [],
    depletedNodes: {},
    crops: [],
    colonists: [],
    mounts: [],
    animals: [],
    signLabels: {},
    quests: [],
    guildContracts: generateOfflineQuests(1, 1, 4),
    buildings: [],
    interiorMaps: {},
    dungeonMaps: {},
    economyState: {},
    settlementLawState: {},
    settlementState: {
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
      lastSimulatedDay: 1,
      lastSimulatedTimeOfDay: 0.16,
    },
    apiaryReadyDay: {},
    snareTrapReadyDay: {},
    npcRelations: {},
    spouseNpcId: null,
    children: [],
    currencyVersion: 3,
    mainQuestChapter: 1,
    demonKingDefeatedCount: 0,
    activeWorldEvent: null,
    completedEvents: [],
    strongholds: [],
    boats: [],
    playerFaction: null,
    savedPlayerPos: null,
    killsTotal: 0,
    updatedAt: Date.now(),
  };
}

const OPTIONS_STORAGE_KEY = 'my_pixel_life_options_v1';

export interface GameOptions {
  showHillStairIndicators: boolean;
}

export const DEFAULT_GAME_OPTIONS: GameOptions = {
  showHillStairIndicators: true,
};

export function loadGameOptions(): GameOptions {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_OPTIONS };
    const parsed = JSON.parse(raw) as Partial<GameOptions>;
    return {
      showHillStairIndicators:
        typeof parsed.showHillStairIndicators === 'boolean'
          ? parsed.showHillStairIndicators
          : DEFAULT_GAME_OPTIONS.showHillStairIndicators,
    };
  } catch {
    return { ...DEFAULT_GAME_OPTIONS };
  }
}

export function saveGameOptions(options: GameOptions): void {
  try {
    localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(options));
  } catch {
    // ignore storage errors
  }
}


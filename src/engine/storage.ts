import { CharacterSave, WorldSave } from '../types/game';
import { createDefaultCharacter } from './catalog';
import { getDefaultWeaponSprite } from './customDefaults';
import { SPRITE_KNUCKLES } from './pixelArt';
import { generateOfflineQuests } from './questGen';

const CHAR_STORAGE_KEY = 'mypixellife_characters_v1';
const WORLD_STORAGE_KEY = 'mypixellife_worlds_v1';

function hydrateCharacter(raw: Partial<CharacterSave>): CharacterSave {
  const base = createDefaultCharacter(raw.name || 'Alden', raw.title || 'Hearthbound', raw.race || 'human');
  return {
    ...base,
    ...raw,
    sprite: Array.isArray(raw.sprite) && raw.sprite.length === 256 ? [...raw.sprite] : [...base.sprite],
    stats: {
      ...base.stats,
      ...(raw.stats || {}),
      skillPoints: raw.stats?.skillPoints ?? 3,
      forging: raw.stats?.forging ?? base.stats.forging,
    },
    combatStyle: {
      ...base.combatStyle,
      ...(raw.combatStyle || {}),
    },
    weapons: (() => {
      const list = Array.isArray(raw.weapons) && raw.weapons.length > 0 ? raw.weapons : base.weapons;
      const defaultKnuckles = getDefaultWeaponSprite('knuckles');
      const hasCustomDefault = defaultKnuckles.some((px, i) => px !== SPRITE_KNUCKLES[i]);
      if (!hasCustomDefault) return list;
      return list.map((w) =>
        w.id === 'w_brass_knuckles' &&
        w.kind === 'knuckles' &&
        w.sprite.every((px, i) => px === SPRITE_KNUCKLES[i])
          ? { ...w, sprite: [...defaultKnuckles] }
          : w
      );
    })(),
    shields: Array.isArray(raw.shields) && raw.shields.length > 0 ? raw.shields : base.shields,
    armors: Array.isArray(raw.armors) && raw.armors.length > 0 ? raw.armors : base.armors,
    spells: Array.isArray(raw.spells) && raw.spells.length > 0 ? raw.spells : base.spells,
    unlockedMounts:
      Array.isArray(raw.unlockedMounts) && raw.unlockedMounts.length > 0
        ? raw.unlockedMounts
        : base.unlockedMounts,
    activeMount: raw.activeMount ?? 'none',
    mountSprites: raw.mountSprites ? { ...raw.mountSprites } : {},
    equippedArmor: {
      ...base.equippedArmor,
      ...(raw.equippedArmor || {}),
    },
    factions: {
      ...base.factions,
      ...(raw.factions || {}),
    },
    bestiary: raw.bestiary ?? {},
    guildPoints: raw.guildPoints ?? 15,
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
        return parsed.map((w) => ({
          ...w,
          mounts: Array.isArray(w.mounts) ? w.mounts : [],
          harvestedNodeIds: Array.isArray(w.harvestedNodeIds) ? w.harvestedNodeIds : [],
          buildings: Array.isArray(w.buildings) ? w.buildings : [],
          interiorMaps: w.interiorMaps ?? {},
          dungeonMaps: w.dungeonMaps ?? {},
          guildContracts: Array.isArray(w.guildContracts) && w.guildContracts.length > 0
            ? w.guildContracts
            : generateOfflineQuests(w.day || 1, 1, 3),
        }));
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

export function createNewWorldSave(name: string, seed?: number): WorldSave {
  return {
    id: `world_${Date.now().toString(36)}`,
    name: name.trim() || 'Ashen Bastion',
    seed: seed ?? Math.floor(Math.random() * 899999) + 100000,
    day: 1,
    timeOfDay: 0.16,
    weather: 'clear',
    weatherTimer: 95,
    tileOverrides: [],
    harvestedNodeIds: [],
    crops: [],
    colonists: [],
    mounts: [],
    quests: [
      {
        id: 'q_starter_hearth',
        title: 'Fortify the Last Ember',
        giverName: 'Aurelion, Ember Patron',
        description: 'Build 6 Timber Palisade walls around the Hearth before nightfall.',
        objectiveType: 'build',
        targetKey: 'wood_wall',
        targetCount: 6,
        progress: 0,
        rewardGold: 45,
        rewardXp: 85,
        rewardRep: { faction: 'hearthwardens', amount: 20 },
        completed: false,
        claimed: false,
      },
      {
        id: 'q_starter_purge',
        title: 'Push Back the Mist',
        giverName: 'Aurelion, Ember Patron',
        description: 'Slay 5 undead creatures encroaching during the night.',
        objectiveType: 'kill',
        targetKey: 'any_undead',
        targetCount: 5,
        progress: 0,
        rewardGold: 60,
        rewardXp: 120,
        rewardRep: { faction: 'guild', amount: 25 },
        completed: false,
        claimed: false,
      },
    ],
    guildContracts: generateOfflineQuests(1, 1, 3),
    buildings: [],
    interiorMaps: {},
    dungeonMaps: {},
    killsTotal: 0,
    updatedAt: Date.now(),
  };
}

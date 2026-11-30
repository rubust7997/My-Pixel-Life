import { CharacterSave, PixelGrid16, WeaponKind } from '../types/game';
import {
  NAMED_SPRITES,
  SPRITE_BATTLEAXE,
  SPRITE_BOW,
  SPRITE_CROSSBOW,
  SPRITE_DAGGER,
  SPRITE_KNUCKLES,
  SPRITE_MACE,
  SPRITE_SPEAR,
  SPRITE_STAFF,
  SPRITE_SWORD,
} from './pixelArt';

const CUSTOM_WEAPON_DEFAULTS_KEY = 'mypixellife_custom_weapon_defaults_v1';
const CHAR_STORAGE_KEY = 'mypixellife_characters_v1';

export function getBuiltInWeaponSprite(kind: WeaponKind): PixelGrid16 {
  switch (kind) {
    case 'knuckles':
      return [...SPRITE_KNUCKLES];
    case 'dagger':
      return [...SPRITE_DAGGER];
    case 'axe':
      return [...SPRITE_BATTLEAXE];
    case 'mace':
      return [...SPRITE_MACE];
    case 'spear':
      return [...SPRITE_SPEAR];
    case 'bow':
      return [...SPRITE_BOW];
    case 'crossbow':
      return [...SPRITE_CROSSBOW];
    case 'staff':
      return [...SPRITE_STAFF];
    case 'sword':
    default:
      return [...SPRITE_SWORD];
  }
}

function gridsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function loadCustomWeaponDefaults(): Partial<Record<WeaponKind, PixelGrid16>> {
  let map: Partial<Record<WeaponKind, PixelGrid16>> = {};
  try {
    const raw = localStorage.getItem(CUSTOM_WEAPON_DEFAULTS_KEY);
    if (raw) {
      map = JSON.parse(raw) as Partial<Record<WeaponKind, PixelGrid16>>;
    }
  } catch {
    map = {};
  }

  // If the player has already crafted or painted custom Brass Knuckles in-game in their character save,
  // automatically promote that sprite as the default Brass Knuckles sprite.
  if (!map.knuckles) {
    try {
      const charsRaw = localStorage.getItem(CHAR_STORAGE_KEY);
      if (charsRaw) {
        const chars = JSON.parse(charsRaw) as Partial<CharacterSave>[];
        let foundSprite: PixelGrid16 | null = null;
        for (const c of chars) {
          if (!Array.isArray(c.weapons)) continue;
          const customForged = [...c.weapons]
            .reverse()
            .find(
              (w) =>
                w.kind === 'knuckles' &&
                Array.isArray(w.sprite) &&
                w.sprite.length === 256 &&
                !gridsEqual(w.sprite, SPRITE_KNUCKLES)
            );
          if (customForged) {
            foundSprite = [...customForged.sprite];
            break;
          }
        }
        if (foundSprite) {
          map.knuckles = foundSprite;
          try {
            localStorage.setItem(CUSTOM_WEAPON_DEFAULTS_KEY, JSON.stringify(map));
          } catch {
            // ignore quota errors
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  // Keep NAMED_SPRITES in sync for UI icons
  for (const [k, grid] of Object.entries(map)) {
    if (Array.isArray(grid) && grid.length === 256) {
      NAMED_SPRITES[k] = [...grid];
    }
  }

  return map;
}

export function getDefaultWeaponSprite(kind: WeaponKind): PixelGrid16 {
  const custom = loadCustomWeaponDefaults()[kind];
  if (Array.isArray(custom) && custom.length === 256) {
    return [...custom];
  }
  return getBuiltInWeaponSprite(kind);
}

export function setDefaultWeaponSprite(kind: WeaponKind, sprite: PixelGrid16): void {
  if (!Array.isArray(sprite) || sprite.length !== 256) return;
  const copy = [...sprite];
  const map = loadCustomWeaponDefaults();
  map[kind] = copy;
  NAMED_SPRITES[kind] = copy;
  try {
    localStorage.setItem(CUSTOM_WEAPON_DEFAULTS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

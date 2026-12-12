import { useEffect, useState } from 'react';
import { X, Eraser, PaintBucket, FlipHorizontal2, Sparkles, Check, Lock } from 'lucide-react';
import {
  ArmorDef,
  ArmorSlot,
  CharacterGender,
  CharacterSave,
  MountId,
  PaperDollView,
  PixelGrid16,
  ShieldDef,
  SpellDef,
  SpellDelivery,
  SpellElement,
  SpellModifier,
  WeaponDef,
  WeaponKind,
  WeaponMaterial,
} from '../types/game';
import {
  MASTER_PALETTE,
  NAMED_SPRITES,
  PAPER_DOLL_H,
  PAPER_DOLL_LEN,
  PAPER_DOLL_W,
  SPRITE_ASHBORN_HERO,
  SPRITE_BELT,
  SPRITE_BOOTS,
  SPRITE_CHESTPLATE,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
  SPRITE_FIREBALL,
  SPRITE_GREAVES,
  SPRITE_HELM,
  SPRITE_HORSE,
  SPRITE_RING,
  SPRITE_SHADOWBOLT,
  SPRITE_SHIELD,
  SPRITE_SWORD,
  SPRITE_WARHORSE,
  SPRITE_WORG,
  DEFAULT_HERO_SPRITE,
  isValidDollViewGrid,
  isValidSpriteGrid,
} from '../engine/pixelArt';
import { renderPaperDollBaseToGrid } from '../engine/paperDoll';
import { buildPortraitAlignedHeroPaperDollSpec } from '../engine/animePortraitSpecs';
import {
  MOUNTS,
  canDualWieldWeapon,
  computeArmorStats,
  computeSpellStats,
  computeWeaponStats,
  getForgingPixelBudget,
  isArmorEquipped,
  isTwoHandedWeapon,
  isWeaponEquipped,
} from '../engine/catalog';
import {
  appraiseEquipmentValue,
  BLUEPRINT_DEFS,
  computeCraftQuality,
  getQualityLabel,
} from '../engine/economy';
import { getDefaultWeaponSprite, setDefaultWeaponSprite } from '../engine/customDefaults';
import { LayeredHeroIcon, PaperDollPose, PixelCanvasIcon } from './PixelCanvasIcon';

export type StudioTab = 'hero' | 'weapon' | 'shield' | 'armor' | 'spell' | 'mount';
export type StudioMode = 'full' | 'mirror' | 'anvil' | 'forge' | 'groomer' | 'altar';

export interface StudioEditTarget {
  tab: StudioTab;
  itemId?: string;
}

export interface ForgeCost {
  wood: number;
  iron_ingot: number;
  runesteel_ingot: number;
  runestone: number;
}

interface PixelStudioModalProps {
  character: CharacterSave;
  initialTarget?: StudioEditTarget;
  studioMode?: StudioMode;
  anvilOnlyEquipped?: boolean;
  canSpendMaterials: boolean;
  onSaveHeroSprite: (sprite: PixelGrid16) => void;
  onSaveHeroViews?: (views: { left: PixelGrid16; center: PixelGrid16; right: PixelGrid16 }) => void;
  onChangeHeroGender?: (gender: CharacterGender) => void;
  onSaveMountSprite?: (mountId: Exclude<MountId, 'none'>, sprite: PixelGrid16) => void;
  onSaveItemSprite: (kind: 'weapon' | 'shield' | 'armor' | 'spell', id: string, sprite: PixelGrid16) => boolean;
  onForgeWeapon: (weapon: WeaponDef, cost: ForgeCost, equipSlot?: 'main' | 'offhand') => boolean;
  onCraftShield: (shield: ShieldDef, cost: ForgeCost) => boolean;
  onForgeArmor: (armor: ArmorDef, cost: ForgeCost) => boolean;
  onWeaveSpell: (spell: SpellDef, cost: { runestone: number; shadow_herb: number; soulShards: number }) => boolean;
  onClose: () => void;
}

export function PixelStudioModal({
  character,
  initialTarget,
  studioMode = 'full',
  anvilOnlyEquipped = false,
  canSpendMaterials,
  onSaveHeroSprite,
  onSaveHeroViews,
  onChangeHeroGender,
  onSaveMountSprite,
  onSaveItemSprite,
  onForgeWeapon,
  onCraftShield,
  onForgeArmor,
  onWeaveSpell,
  onClose,
}: PixelStudioModalProps) {
  const effectiveAnvilOnly = anvilOnlyEquipped || studioMode === 'anvil';
  const ownedMounts = character.unlockedMounts.filter(
    (m): m is Exclude<MountId, 'none'> => m !== 'none'
  );
  const initialMountId: Exclude<MountId, 'none'> =
    character.activeMount !== 'none'
      ? character.activeMount
      : (ownedMounts[0] ?? 'ashwood_steed');

  const getDefaultMountSprite = (mId: Exclude<MountId, 'none'>): PixelGrid16 =>
    mId === 'warhorse'
      ? [...SPRITE_WARHORSE]
      : mId === 'shadow_worg'
        ? [...SPRITE_WORG]
        : [...(NAMED_SPRITES[mId] ?? SPRITE_HORSE)];

  const getMountSprite = (mId: Exclude<MountId, 'none'>): PixelGrid16 =>
    isValidSpriteGrid(character.mountSprites?.[mId])
      ? [...character.mountSprites![mId]!]
      : getDefaultMountSprite(mId);

  const allowedTabs: StudioTab[] =
    studioMode === 'mirror'
      ? ['hero']
      : studioMode === 'groomer'
        ? ['mount']
        : studioMode === 'altar'
          ? ['spell']
          : effectiveAnvilOnly || studioMode === 'forge'
            ? ['weapon', 'shield', 'armor']
            : ['hero', 'weapon', 'shield', 'armor', 'spell', 'mount'];

  const initialTab: StudioTab =
    initialTarget?.tab && allowedTabs.includes(initialTarget.tab)
      ? initialTarget.tab
      : allowedTabs[0];

  const ARMOR_BODY_PARTS: {
    slot: ArmorSlot;
    label: string;
    dollPart: string;
    defaultName: string;
    template: PixelGrid16;
  }[] = [
    { slot: 'helm', label: 'Helm', dollPart: 'Head & Visor', defaultName: 'Bastion Helm', template: SPRITE_HELM },
    { slot: 'chest', label: 'Chest', dollPart: 'Torso, Pauldrons & Arms', defaultName: 'Bastion Plate', template: SPRITE_CHESTPLATE },
    { slot: 'legs', label: 'Greaves', dollPart: 'Leggings & Thighs', defaultName: 'Bastion Greaves', template: SPRITE_GREAVES },
    { slot: 'boots', label: 'Boots', dollPart: 'Boots, Cuffs & Soles', defaultName: 'Trailblazer Boots', template: SPRITE_BOOTS },
    { slot: 'belt', label: 'Belt', dollPart: 'Waistband & Buckle', defaultName: 'Bastion Girdle', template: SPRITE_BELT },
    { slot: 'ring', label: 'Ring', dollPart: 'Passive Signet Band', defaultName: 'Signet Band', template: SPRITE_RING },
  ];

  const getDefaultArmorSprite = (slot: ArmorSlot): PixelGrid16 => {
    const found = ARMOR_BODY_PARTS.find((b) => b.slot === slot);
    return found ? [...found.template] : [...SPRITE_CHESTPLATE];
  };

  const getEquippedIdForTab = (t: StudioTab): string => {
    if (t === 'weapon') return character.equippedWeaponId || character.equippedOffhandWeaponId || '';
    if (t === 'shield') return character.equippedShieldId || '';
    if (t === 'armor') {
      return (
        character.equippedArmor.chest ||
        character.equippedArmor.helm ||
        character.equippedArmor.legs ||
        character.equippedArmor.boots ||
        character.equippedArmor.belt ||
        character.equippedArmor.ring ||
        character.equippedArmor.ring2 ||
        ''
      );
    }
    return '';
  };

  const resolvedInitialItemId = effectiveAnvilOnly
    ? initialTarget?.itemId || getEquippedIdForTab(initialTab)
    : initialTarget?.itemId ?? 'new';

  const getRaceDefaultHeroGrid = (): PixelGrid16 =>
    character.race === 'elf'
      ? SPRITE_ELF_HERO
      : character.race === 'dwarf'
        ? SPRITE_DWARF_HERO
        : character.race === 'ashborn'
          ? SPRITE_ASHBORN_HERO
          : DEFAULT_HERO_SPRITE;

  const [draftGender, setDraftGender] = useState<CharacterGender>(character.gender ?? 'male');

  const generateDefaultBaseView = (
    view: PaperDollView,
    useRaceOnly = false,
    genderOverride?: CharacterGender
  ): PixelGrid16 => {
    const heroGrid =
      !useRaceOnly && isValidSpriteGrid(character.sprite)
        ? character.sprite
        : getRaceDefaultHeroGrid();
    const baseSpec = buildPortraitAlignedHeroPaperDollSpec({
      id: character.id,
      name: character.name,
      heroGrid,
      race: character.race,
      gender: genderOverride ?? draftGender,
    });
    return renderPaperDollBaseToGrid(baseSpec, view);
  };

  const initialWeapon =
    initialTab === 'weapon' && resolvedInitialItemId && resolvedInitialItemId !== 'new'
      ? character.weapons.find((x) => x.id === resolvedInitialItemId)
      : undefined;
  const initialArmor =
    initialTab === 'armor' && resolvedInitialItemId && resolvedInitialItemId !== 'new'
      ? character.armors.find((x) => x.id === resolvedInitialItemId)
      : undefined;
  const hasSavedBaseViews = Boolean(
    isValidDollViewGrid(character.paperDollViews?.center) ||
      isValidDollViewGrid(character.paperDollViews?.left) ||
      isValidDollViewGrid(character.paperDollViews?.right)
  );

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [selectedMount, setSelectedMount] = useState<Exclude<MountId, 'none'>>(initialMountId);
  const [editMode, setEditMode] = useState<'new' | string>(resolvedInitialItemId);
  const [activeDollView, setActiveDollView] = useState<PaperDollView>('center');
  const [itemPreviewView, setItemPreviewView] = useState<PaperDollView>(
    initialTab === 'armor' ? 'center' : 'right'
  );
  const [dollViews, setDollViews] = useState<{ left: PixelGrid16; center: PixelGrid16; right: PixelGrid16 }>(() => ({
    left: isValidDollViewGrid(character.paperDollViews?.left)
      ? [...character.paperDollViews!.left!]
      : generateDefaultBaseView('left'),
    center: isValidDollViewGrid(character.paperDollViews?.center)
      ? [...character.paperDollViews!.center!]
      : generateDefaultBaseView('center'),
    right: isValidDollViewGrid(character.paperDollViews?.right)
      ? [...character.paperDollViews!.right!]
      : generateDefaultBaseView('right'),
  }));
  const [previewEquippedGear, setPreviewEquippedGear] = useState(false);

  const [grid, setGrid] = useState<PixelGrid16>(() => {
    if (initialTab === 'mount') {
      return getMountSprite(initialMountId);
    }
    if (initialWeapon) return [...initialWeapon.sprite];
    if (initialTab === 'shield' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const s = character.shields.find((x) => x.id === resolvedInitialItemId);
      if (s) return [...s.sprite];
    }
    if (initialArmor) return [...initialArmor.sprite];
    if (initialTab === 'spell' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const sp = character.spells.find((x) => x.id === resolvedInitialItemId);
      if (sp) return [...sp.sprite];
    }
    if (initialTab === 'weapon') return [...SPRITE_SWORD];
    if (initialTab === 'shield') return [...SPRITE_SHIELD];
    if (initialTab === 'armor') return [...SPRITE_CHESTPLATE];
    if (initialTab === 'spell') return [...SPRITE_FIREBALL];
    return isValidDollViewGrid(character.paperDollViews?.center)
      ? [...character.paperDollViews!.center!]
      : generateDefaultBaseView('center');
  });

  const [selectedColor, setSelectedColor] = useState('#f29d38');
  const [tool, setTool] = useState<'draw' | 'erase' | 'fill'>('draw');
  const [mirrorX, setMirrorX] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dirtyHero, setDirtyHero] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Paper-Doll Preview controls
  const [previewPose, setPreviewPose] = useState<PaperDollPose>('idle');
  const [previewHand, setPreviewHand] = useState<'main' | 'offhand'>(() =>
    initialTab === 'weapon' &&
    resolvedInitialItemId &&
    resolvedInitialItemId === character.equippedOffhandWeaponId
      ? 'offhand'
      : 'main'
  );
  const [showHeroZones, setShowHeroZones] = useState(false);
  const [animTime, setAnimTime] = useState(0);

  // Weapon state
  const [weaponName, setWeaponName] = useState('Runed Bastion Blade');
  const [weaponKind, setWeaponKind] = useState<WeaponKind>(initialWeapon?.kind ?? 'sword');
  const [weaponMat, setWeaponMat] = useState<WeaponMaterial>('iron');
  const [weaponTwoHanded, setWeaponTwoHanded] = useState(
    initialWeapon ? isTwoHandedWeapon(initialWeapon) : false
  );

  // Shield state
  const [shieldName, setShieldName] = useState('Crest of Ember');
  const [shieldMat, setShieldMat] = useState<WeaponMaterial>('iron');

  // Armor state
  const [armorName, setArmorName] = useState('Bastion Plate');
  const [armorSlot, setArmorSlot] = useState<ArmorSlot>(initialArmor?.slot ?? 'chest');
  const [armorMat, setArmorMat] = useState<WeaponMaterial>('iron');

  // Spell state
  const [spellName, setSpellName] = useState('Astral Ember');
  const [spellElem, setSpellElem] = useState<SpellElement>('fire');
  const [spellDelivery, setSpellDelivery] = useState<SpellDelivery>('bolt');
  const [spellMods, setSpellMods] = useState<SpellModifier[]>(['homing']);

  useEffect(() => {
    const onGlobalMouseUp = () => setIsDrawing(false);
    window.addEventListener('mouseup', onGlobalMouseUp);
    return () => window.removeEventListener('mouseup', onGlobalMouseUp);
  }, []);

  useEffect(() => {
    if (previewPose !== 'walk' && previewPose !== 'swing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAnimTime((t) => t + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [previewPose]);

  const isDollGrid = tab === 'hero' || grid.length === PAPER_DOLL_LEN;
  const gridCols = isDollGrid ? PAPER_DOLL_W : grid.length === 1024 ? 32 : 16;
  const gridRows = isDollGrid ? PAPER_DOLL_H : gridCols;
  const gridDim: 16 | 32 = gridCols === 32 ? 32 : 16;
  const pixelBudget = getForgingPixelBudget(character.stats.forging, gridDim);
  const hasPixelCap = tab === 'weapon' || tab === 'shield' || tab === 'armor';
  const paintedCount = grid.filter(Boolean).length;

  const selectedExistingWeapon = tab === 'weapon' && editMode !== 'new'
    ? character.weapons.find((w) => w.id === editMode)
    : undefined;
  const selectedExistingShield = tab === 'shield' && editMode !== 'new'
    ? character.shields.find((s) => s.id === editMode)
    : undefined;
  const selectedExistingArmor = tab === 'armor' && editMode !== 'new'
    ? character.armors.find((a) => a.id === editMode)
    : undefined;
  const selectedExistingSpell = tab === 'spell' && editMode !== 'new'
    ? character.spells.find((sp) => sp.id === editMode)
    : undefined;

  const isLockedUnique = Boolean(
    selectedExistingWeapon?.isUnique ||
      selectedExistingShield?.isUnique ||
      selectedExistingArmor?.isUnique ||
      selectedExistingSpell?.isUnique
  );

  const commitHeroViews = () => {
    const saved = {
      left: [...dollViews.left],
      center: [...dollViews.center],
      right: [...dollViews.right],
    };
    if (onSaveHeroViews) {
      onSaveHeroViews(saved);
    } else {
      onSaveHeroSprite([...character.sprite]);
    }
  };

  const switchDollView = (nextView: PaperDollView) => {
    if (nextView === activeDollView) return;
    const synced = {
      ...dollViews,
      [activeDollView]: [...grid],
    };
    setDollViews(synced);
    setActiveDollView(nextView);
    setGrid([...synced[nextView]]);
    setFeedback(null);
  };

  const mirrorCurrentSideToOpposite = () => {
    if (activeDollView !== 'left' && activeDollView !== 'right') return;
    const flipped = new Array(PAPER_DOLL_LEN).fill('');
    for (let y = 0; y < PAPER_DOLL_H; y++) {
      for (let x = 0; x < PAPER_DOLL_W; x++) {
        flipped[y * PAPER_DOLL_W + (PAPER_DOLL_W - 1 - x)] = grid[y * PAPER_DOLL_W + x] ?? '';
      }
    }
    const targetView: PaperDollView = activeDollView === 'left' ? 'right' : 'left';
    setDollViews((prev) => ({
      ...prev,
      [activeDollView]: [...grid],
      [targetView]: flipped,
    }));
    setDirtyHero(true);
    setFeedback(`Mirrored ${activeDollView} pose cleanly onto ${targetView} pose!`);
  };

  const switchTab = (next: StudioTab) => {
    if (tab === 'hero' && dirtyHero) {
      commitHeroViews();
      setDirtyHero(false);
    }
    setTab(next);
    setItemPreviewView(next === 'armor' ? 'center' : 'right');
    setFeedback(null);
    if (effectiveAnvilOnly) {
      const eqId = getEquippedIdForTab(next);
      setEditMode(eqId);
      if (next === 'weapon') {
        const w = character.weapons.find((x) => x.id === eqId);
        setGrid(w ? [...w.sprite] : [...SPRITE_SWORD]);
        if (w) {
          setWeaponKind(w.kind);
          setWeaponTwoHanded(isTwoHandedWeapon(w));
          setPreviewHand(character.equippedOffhandWeaponId === w.id ? 'offhand' : 'main');
        }
      } else if (next === 'shield') {
        const s = character.shields.find((x) => x.id === eqId);
        setGrid(s ? [...s.sprite] : [...SPRITE_SHIELD]);
      } else if (next === 'armor') {
        const a = character.armors.find((x) => x.id === eqId);
        if (a) {
          setArmorSlot(a.slot);
          setGrid([...a.sprite]);
        } else {
          setGrid(getDefaultArmorSprite(armorSlot));
        }
      }
      return;
    }
    setEditMode('new');
    if (next === 'hero') setGrid([...dollViews[activeDollView]]);
    else if (next === 'mount') setGrid(getMountSprite(selectedMount));
    else if (next === 'weapon') {
      setGrid(getDefaultWeaponSprite(weaponKind));
      setPreviewHand('main');
    } else if (next === 'shield') setGrid([...SPRITE_SHIELD]);
    else if (next === 'armor') setGrid(getDefaultArmorSprite(armorSlot));
    else setGrid([...SPRITE_FIREBALL]);
  };

  const selectExistingItem = (id: string) => {
    setEditMode(id);
    setFeedback(null);
    if (id === 'new') {
      if (tab === 'weapon') {
        setGrid(getDefaultWeaponSprite(weaponKind));
        setPreviewHand('main');
      } else if (tab === 'shield') setGrid([...SPRITE_SHIELD]);
      else if (tab === 'armor') setGrid(getDefaultArmorSprite(armorSlot));
      else if (tab === 'spell') setGrid([...SPRITE_FIREBALL]);
      return;
    }
    if (tab === 'weapon') {
      const w = character.weapons.find((x) => x.id === id);
      if (w) {
        setGrid([...w.sprite]);
        setWeaponKind(w.kind);
        setWeaponTwoHanded(isTwoHandedWeapon(w));
        setPreviewHand(character.equippedOffhandWeaponId === w.id ? 'offhand' : 'main');
      }
    } else if (tab === 'shield') {
      const s = character.shields.find((x) => x.id === id);
      if (s) setGrid([...s.sprite]);
    } else if (tab === 'armor') {
      const a = character.armors.find((x) => x.id === id);
      if (a) {
        setArmorSlot(a.slot);
        setGrid([...a.sprite]);
      }
    } else if (tab === 'spell') {
      const sp = character.spells.find((x) => x.id === id);
      if (sp) setGrid([...sp.sprite]);
    }
  };

  const applyCell = (idx: number) => {
    if (isLockedUnique) {
      setFeedback('Unique relics cannot be reshaped in the Pixel Studio.');
      return;
    }
    setGrid((prev) => {
      const cols = prev.length === PAPER_DOLL_LEN ? PAPER_DOLL_W : prev.length === 1024 ? 32 : 16;
      const rows = prev.length === PAPER_DOLL_LEN ? PAPER_DOLL_H : cols;
      const x = idx % cols;
      const y = Math.floor(idx / cols);
      const next = [...prev];
      const currentFilled = prev.filter(Boolean).length;

      if (tool === 'fill') {
        const target = prev[idx];
        const replacement = selectedColor;
        if (target === replacement) return prev;
        const queue = [idx];
        const visited = new Set<number>();
        const toChange: number[] = [];
        while (queue.length > 0) {
          const cur = queue.pop()!;
          if (visited.has(cur)) continue;
          visited.add(cur);
          if (next[cur] !== target) continue;
          toChange.push(cur);
          const cx = cur % cols;
          const cy = Math.floor(cur / cols);
          if (cx > 0) queue.push(cur - 1);
          if (cx < cols - 1) queue.push(cur + 1);
          if (cy > 0) queue.push(cur - cols);
          if (cy < rows - 1) queue.push(cur + cols);
        }
        const newBlankPixels = target === '' ? toChange.length : 0;
        if (hasPixelCap && currentFilled + newBlankPixels > pixelBudget) {
          setFeedback(`Forging Lv.${character.stats.forging} limits gear to ${pixelBudget} pixels. Increase Forging to add more detail.`);
          return prev;
        }
        for (const c of toChange) next[c] = replacement;
        if (tab === 'hero') {
          setDollViews((dv) => ({ ...dv, [activeDollView]: next }));
          setDirtyHero(true);
        }
        return next;
      }

      const val = tool === 'erase' ? '' : selectedColor;
      const targets = [idx];
      if (mirrorX) {
        const mx = cols - 1 - x;
        const mIdx = y * cols + mx;
        if (mIdx !== idx) targets.push(mIdx);
      }

      if (val !== '' && hasPixelCap) {
        const addedBlanks = targets.filter((t) => !prev[t]).length;
        if (currentFilled + addedBlanks > pixelBudget) {
          setFeedback(`Pixel limit reached (${pixelBudget} px at Forging Lv.${character.stats.forging}). Erase or raise Forging skill.`);
          return prev;
        }
      }

      for (const t of targets) next[t] = val;
      if (tab === 'hero') {
        setDollViews((dv) => ({ ...dv, [activeDollView]: next }));
        setDirtyHero(true);
      }
      return next;
    });
  };

  const getItemCount = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  const matCost = (mat: WeaponMaterial): ForgeCost => {
    if (mat === 'wood') return { wood: 5, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
    if (mat === 'iron') return { wood: 2, iron_ingot: 2, runesteel_ingot: 0, runestone: 0 };
    if (mat === 'runesteel') return { wood: 1, iron_ingot: 1, runesteel_ingot: 1, runestone: 1 };
    return { wood: 1, iron_ingot: 0, runesteel_ingot: 2, runestone: 3 };
  };

  const spellCost = {
    runestone: 1 + spellMods.length,
    shadow_herb: 1,
    soulShards: spellMods.length >= 2 ? 1 : 0,
  };

  const ALWAYS_2H_KINDS: WeaponKind[] = ['spear', 'bow', 'crossbow', 'staff'];
  const OPTIONAL_2H_KINDS: WeaponKind[] = ['sword', 'axe', 'mace'];
  const forgedTwoHanded = ALWAYS_2H_KINDS.includes(weaponKind)
    ? true
    : OPTIONAL_2H_KINDS.includes(weaponKind)
      ? weaponTwoHanded
      : false;

  const activeWeaponKind: WeaponKind =
    tab === 'weapon' && selectedExistingWeapon ? selectedExistingWeapon.kind : weaponKind;
  const activeWeaponTwoHanded =
    tab === 'weapon' && selectedExistingWeapon
      ? isTwoHandedWeapon(selectedExistingWeapon)
      : forgedTwoHanded;
  const activeWeaponCanDualWield = canDualWieldWeapon({
    kind: activeWeaponKind,
    twoHanded: activeWeaponTwoHanded,
  });
  const activeArmorSlot: ArmorSlot =
    tab === 'armor' && selectedExistingArmor ? selectedExistingArmor.slot : armorSlot;

  const equippedMainWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId);
  const currentMainIsTwoHanded = isTwoHandedWeapon(equippedMainWeapon);

  const weaponStats = computeWeaponStats(
    weaponKind,
    weaponMat,
    character.stats.level,
    character.stats.forging,
    forgedTwoHanded
  );
  const armorStats = computeArmorStats(armorSlot, armorMat, character.stats.level, character.stats.forging);
  const spellStats = computeSpellStats(spellElem, spellDelivery, spellMods);

  const knownBlueprints = character.knownBlueprints ?? [];
  const hasRunesteelBp = !canSpendMaterials || knownBlueprints.includes('bp_runesteel');
  const hasAlchemyBp = !canSpendMaterials || knownBlueprints.includes('bp_arcane_alchemy');

  const weaponQuality = computeCraftQuality(
    character.stats.forging,
    weaponMat === 'runesteel' ? 1 : weaponMat === 'blightbone' ? 2 : 0
  );
  const weaponQualityMeta = getQualityLabel(weaponQuality);
  const shieldQuality = computeCraftQuality(
    character.stats.forging,
    shieldMat === 'runesteel' ? 1 : shieldMat === 'blightbone' ? 2 : 0
  );
  const shieldQualityMeta = getQualityLabel(shieldQuality);
  const armorQuality = computeCraftQuality(
    character.stats.forging,
    armorMat === 'runesteel' ? 1 : armorMat === 'blightbone' ? 2 : 0
  );
  const armorQualityMeta = getQualityLabel(armorQuality);

  const weaponBlueprintLocked =
    canSpendMaterials && (weaponMat === 'runesteel' || weaponMat === 'blightbone') && !hasRunesteelBp;
  const shieldBlueprintLocked =
    canSpendMaterials && (shieldMat === 'runesteel' || shieldMat === 'blightbone') && !hasRunesteelBp;
  const armorBlueprintLocked =
    canSpendMaterials && (armorMat === 'runesteel' || armorMat === 'blightbone') && !hasRunesteelBp;
  const spellBlueprintLocked = canSpendMaterials && spellMods.length >= 2 && !hasAlchemyBp;

  const toggleMod = (m: SpellModifier) => {
    setSpellMods((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : prev.length < 3 ? [...prev, m] : prev
    );
  };

  const handleClose = () => {
    if (tab === 'hero' && dirtyHero) {
      commitHeroViews();
    }
    onClose();
  };

  const formatCostLine = (cost: ForgeCost) => {
    const parts: string[] = [];
    if (cost.wood > 0) parts.push(`${cost.wood} Wood (${getItemCount('wood')})`);
    if (cost.iron_ingot > 0) parts.push(`${cost.iron_ingot} Iron Ingot (${getItemCount('iron_ingot')})`);
    if (cost.runesteel_ingot > 0) parts.push(`${cost.runesteel_ingot} Runesteel (${getItemCount('runesteel_ingot')})`);
    if (cost.runestone > 0) parts.push(`${cost.runestone} Runestone (${getItemCount('runestone')})`);
    return parts.join(' · ');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onMouseUp={() => setIsDrawing(false)}
    >
      <div className="rpg-panel max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#4a3b2a] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f6ecd7]">
              {studioMode === 'mirror'
                ? 'Standing Mirror · Paper-Doll Appearance'
                : studioMode === 'groomer'
                  ? 'Beast Groomer · Mount Appearance'
                  : studioMode === 'altar'
                    ? 'Arcane Lectern · Spell Weaving'
                    : studioMode === 'forge'
                      ? 'Bastion Forge · Craft Custom Arms & Armor'
                      : effectiveAnvilOnly
                        ? 'Runic Anvil · Reshape Equipped Gear'
                        : 'Pixel Sprite & Forge Studio'}
            </h2>
            <p className="text-xs text-[#9fa4b5]">
              {studioMode === 'mirror'
                ? 'Paint your base character across Left, Center, and Right Paper-Doll views (32×40). Armor and weapons layer cleanly on top.'
                : studioMode === 'groomer'
                  ? 'Trim, saddle, and dye your unlocked mounts. Changes appear immediately on your summoned steed.'
                  : studioMode === 'altar'
                    ? 'Inscribe arcane projectile runes and reshape spell bolts.'
                    : effectiveAnvilOnly
                      ? `Runic Anvil: Reshaping equipped gear shape only (use a Bastion Forge to craft new items). Forging Lv.${character.stats.forging} grants `
                      : `Cast & customize gear. Forging Lv.${character.stats.forging} grants `}
              {(hasPixelCap || studioMode === 'forge' || effectiveAnvilOnly) && (
                <>
                  <span className="text-amber-300 font-mono-tabular">{pixelBudget}</span> gear pixels · Level &amp; material scale stats.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Studio Mode Tabs */}
        {allowedTabs.length > 1 && (
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0b0d12] rounded-lg border border-[#242938]">
            {(
              [
                { id: 'hero', label: 'Hero Sprite' },
                { id: 'weapon', label: effectiveAnvilOnly ? 'Equipped Weapon' : 'Weapons' },
                { id: 'shield', label: effectiveAnvilOnly ? 'Equipped Shield' : 'Shields' },
                { id: 'armor', label: effectiveAnvilOnly ? 'Equipped Armor' : 'Armor' },
                { id: 'spell', label: 'Spells' },
                { id: 'mount', label: 'Mounts' },
              ] as { id: StudioTab; label: string }[]
            )
              .filter((t) => allowedTabs.includes(t.id))
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    tab === t.id ? 'bg-[#23293a] text-amber-300' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: 16x16 Interactive Pixel Canvas */}
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTool('draw')}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                    tool === 'draw' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#0b0d12] border-[#2c3140] text-[#b8b3a8]'
                  }`}
                >
                  Draw
                </button>
                <button
                  type="button"
                  onClick={() => setTool('erase')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                    tool === 'erase' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#0b0d12] border-[#2c3140] text-[#b8b3a8]'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Erase
                </button>
                <button
                  type="button"
                  onClick={() => setTool('fill')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                    tool === 'fill' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-[#0b0d12] border-[#2c3140] text-[#b8b3a8]'
                  }`}
                >
                  <PaintBucket className="w-3.5 h-3.5" />
                  Fill
                </button>
                <button
                  type="button"
                  onClick={() => setMirrorX((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                    mirrorX ? 'bg-teal-500/20 border-teal-400 text-teal-300' : 'bg-[#0b0d12] border-[#2c3140] text-[#b8b3a8]'
                  }`}
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  Mirror
                </button>
              </div>
              <div className="w-10 h-10 rounded bg-[#090b10] border border-[#2c3140] flex items-center justify-center">
                {tab === 'hero' ? (
                  <LayeredHeroIcon
                    character={character}
                    view={activeDollView}
                    overrideGender={draftGender}
                    overridePaperDollViews={dollViews}
                    hideArmorOverlays={!previewEquippedGear}
                    size={38}
                  />
                ) : (
                  <PixelCanvasIcon grid={grid} size={32} />
                )}
              </div>
            </div>

            {tab === 'hero' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#0b0d12] rounded border border-[#242938]">
                  <span className="text-[11px] font-semibold text-[#9fa4b5]">Gender Sprite</span>
                  <div className="flex items-center gap-1">
                    {(['male', 'female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={draftGender === g}
                        onClick={() => {
                          if (draftGender === g) return;
                          setDraftGender(g);
                          const nextViews = {
                            left: generateDefaultBaseView('left', false, g),
                            center: generateDefaultBaseView('center', false, g),
                            right: generateDefaultBaseView('right', false, g),
                          };
                          setDollViews(nextViews);
                          setGrid([...nextViews[activeDollView]]);
                          setDirtyHero(false);
                          onChangeHeroGender?.(g);
                          setFeedback(
                            `Switched to ${g === 'female' ? 'Female' : 'Male'} ${character.race} base sprite.`
                          );
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors cursor-pointer ${
                          draftGender === g
                            ? 'bg-amber-500 border-amber-300 text-[#0d0f14]'
                            : 'bg-[#121620] border-[#2c3140] text-[#9fa4b5] hover:text-[#f5efe4]'
                        }`}
                      >
                        {g === 'female' ? 'Female' : 'Male'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#0b0d12] rounded-lg border border-[#242938]">
                  {(
                    [
                      { id: 'left', label: 'Left View' },
                      { id: 'center', label: 'Center View' },
                      { id: 'right', label: 'Right View' },
                    ] as { id: PaperDollView; label: string }[]
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => switchDollView(v.id)}
                      className={`flex-1 py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                        activeDollView === v.id
                          ? 'bg-amber-500 text-[#0d0f14]'
                          : 'text-[#9fa4b5] hover:text-[#f5efe4]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hasPixelCap && (
              <div className="flex items-center justify-between text-xs font-mono-tabular px-1">
                <span className="text-[#9fa4b5]">Forging Pixel Budget</span>
                <span className={paintedCount >= pixelBudget ? 'text-amber-400 font-semibold' : 'text-emerald-300'}>
                  {paintedCount} / {pixelBudget} px (Forging Lv.{character.stats.forging})
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#8d93a6]">
                {gridCols}×{gridRows} Pixel Canvas
                {tab === 'hero' ? ` · Editing ${activeDollView.toUpperCase()} Base Doll` : ''}
              </span>
              {tab === 'hero' && (
                <button
                  type="button"
                  onClick={() => setShowHeroZones((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                    showHeroZones
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-[#0b0d12] border-[#2c3140] text-[#9fa4b5]'
                  }`}
                >
                  {showHeroZones ? 'Hide Guides' : 'Show Guides'}
                </button>
              )}
            </div>

            {/* Interactive Pixel Grid (32x40 Paper Doll, 32x32 HD, or 16x16 legacy) */}
            <div className={`relative ${isDollGrid ? 'max-w-[336px]' : 'max-w-[400px]'} mx-auto`}>
              <div
                className={`grid ${
                  gridCols === 32 ? 'grid-cols-[repeat(32,minmax(0,1fr))]' : 'grid-cols-16'
                } bg-[#090b10] border border-[#32384a] p-1 rounded-lg select-none ${
                  isDollGrid ? 'aspect-[32/40]' : 'aspect-square'
                } w-full`}
                onMouseLeave={() => setIsDrawing(false)}
              >
                {grid.map((col, idx) => (
                  <div
                    key={idx}
                    onMouseDown={() => {
                      setIsDrawing(true);
                      applyCell(idx);
                    }}
                    onMouseEnter={() => {
                      if (isDrawing && tool !== 'fill') applyCell(idx);
                    }}
                    style={{ backgroundColor: col || 'transparent' }}
                    className="border border-white/[0.03] cursor-crosshair aspect-square"
                  />
                ))}
              </div>
              {tab === 'hero' && showHeroZones && !isLockedUnique && (
                <div className="pointer-events-none absolute inset-1">
                  <div className="absolute left-0 right-0 top-[5%] h-[33%] border-y border-sky-400/35 bg-sky-400/[0.04] flex items-start justify-end p-1">
                    <span className="text-[9px] font-mono-tabular px-1 rounded bg-[#090b10]/85 text-sky-300">Head / Face / Hair</span>
                  </div>
                  <div className="absolute left-0 right-0 top-[38%] h-[28%] border-y border-emerald-400/35 bg-emerald-400/[0.04] flex items-start justify-end p-1">
                    <span className="text-[9px] font-mono-tabular px-1 rounded bg-[#090b10]/85 text-emerald-300">Torso / Arms</span>
                  </div>
                  <div className="absolute left-0 right-0 top-[66%] h-[33%] border-y border-orange-400/35 bg-orange-400/[0.04] flex items-start justify-end p-1">
                    <span className="text-[9px] font-mono-tabular px-1 rounded bg-[#090b10]/85 text-orange-300">Legs / Boots</span>
                  </div>
                </div>
              )}
              {isLockedUnique && (
                <div className="absolute inset-0 bg-[#090b10]/70 rounded-lg flex flex-col items-center justify-center gap-2 text-center p-4">
                  <Lock className="w-7 h-7 text-amber-400" />
                  <div className="text-sm font-semibold text-amber-300">Unique Relic Locked</div>
                  <p className="text-xs text-[#d4cfc4]">
                    Unique items retain their ancient form and cannot be repainted.
                  </p>
                </div>
              )}
            </div>

            {/* 24-Color Cohesive Master Palette */}
            <div className="grid grid-cols-12 gap-1.5 max-w-[400px] mx-auto">
              {MASTER_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setSelectedColor(hex);
                    if (tool === 'erase') setTool('draw');
                  }}
                  style={{ backgroundColor: hex }}
                  className={`w-full aspect-square rounded-sm border cursor-pointer ${
                    selectedColor === hex && tool !== 'erase' ? 'border-white scale-110' : 'border-[#2b3040]'
                  }`}
                />
              ))}
            </div>

            {!isLockedUnique && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                {tab === 'hero' && (activeDollView === 'left' || activeDollView === 'right') && (
                  <button
                    type="button"
                    onClick={mirrorCurrentSideToOpposite}
                    className="px-3 py-1.5 rounded bg-teal-950/60 hover:bg-teal-900/60 border border-teal-500/40 text-teal-200 cursor-pointer"
                  >
                    Mirror {activeDollView === 'left' ? 'Left → Right' : 'Right → Left'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (tab === 'hero') {
                      const resetView = generateDefaultBaseView(activeDollView, true);
                      setGrid(resetView);
                      setDollViews((dv) => ({ ...dv, [activeDollView]: resetView }));
                      setDirtyHero(true);
                      setFeedback(`Reset ${activeDollView} view to default ${character.race} Paper Doll.`);
                    } else if (tab === 'weapon') {
                      setGrid(getDefaultWeaponSprite(weaponKind));
                    } else if (tab === 'shield') setGrid([...SPRITE_SHIELD]);
                    else if (tab === 'armor') {
                      setGrid(getDefaultArmorSprite(armorSlot));
                    } else if (tab === 'mount') {
                      setGrid(getDefaultMountSprite(selectedMount));
                    } else setGrid(spellElem === 'shadow' ? [...SPRITE_SHADOWBOLT] : [...SPRITE_FIREBALL]);
                  }}
                  className="px-3 py-1.5 rounded bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#2f3648] text-[#d4cfc4] cursor-pointer"
                >
                  {tab === 'hero' ? 'Reset View to Race Base' : 'Load Default Template'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blank = new Array(gridCols * gridRows).fill('');
                    setGrid(blank);
                    if (tab === 'hero') {
                      setDollViews((dv) => ({ ...dv, [activeDollView]: blank }));
                      setDirtyHero(true);
                    }
                  }}
                  className="px-3 py-1.5 rounded bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#2f3648] text-[#d4cfc4] cursor-pointer"
                >
                  Clear Canvas
                </button>
              </div>
            )}
          </div>

          {/* Right: Live Paper-Doll Preview, Body-Part Config & Crafting/Saving Actions */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-4">
            {/* Live Paper-Doll Preview Stage (for Hero, Weapon, Shield, Armor, Spell) */}
            {tab !== 'mount' && (
              <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#f5efe4]">
                      {tab === 'hero' ? 'Paper-Doll Mirror Views (Click View to Edit)' : 'Live Paper-Doll Preview'}
                    </div>
                    <div className="text-[11px] text-[#8d93a6]">
                      {tab === 'hero' &&
                        (previewEquippedGear
                          ? 'Previewing Base Doll with equipped gear layered on top'
                          : 'Previewing pure Base Character across Left, Center & Right')}
                      {tab === 'weapon' &&
                        (activeWeaponTwoHanded
                          ? 'Previewing 2-Handed Grip (hides offhand/shield)'
                          : previewHand === 'offhand' && activeWeaponCanDualWield
                            ? 'Previewing in Offhand (Dual Wield)'
                            : 'Previewing in Main Hand')}
                      {tab === 'shield' && 'Previewing Shield on offhand guard arm'}
                      {tab === 'armor' &&
                        `Previewing ${ARMOR_BODY_PARTS.find((b) => b.slot === activeArmorSlot)?.dollPart ?? activeArmorSlot}`}
                      {tab === 'spell' && 'Active Paper-Doll & Arcane Projectile'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tab !== 'hero' && (
                      <div className="flex items-center gap-0.5 bg-[#121621] border border-[#262d3f] rounded p-0.5">
                        {(
                          [
                            { id: 'left', label: 'L' },
                            { id: 'center', label: 'C' },
                            { id: 'right', label: 'R' },
                          ] as { id: PaperDollView; label: string }[]
                        ).map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setItemPreviewView(v.id)}
                            title={`${v.id.charAt(0).toUpperCase()}${v.id.slice(1)} View`}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                              itemPreviewView === v.id
                                ? 'bg-sky-500 text-[#0d0f14]'
                                : 'text-[#9fa4b5] hover:text-[#f5efe4]'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-1 bg-[#121621] border border-[#262d3f] rounded p-0.5">
                      {(['idle', 'walk', 'swing', 'block'] as PaperDollPose[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPreviewPose(p)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                            previewPose === p
                              ? 'bg-amber-500 text-[#0d0f14]'
                              : 'text-[#9fa4b5] hover:text-[#f5efe4]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {tab === 'hero' ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'left', label: 'Left' },
                          { id: 'center', label: 'Center' },
                          { id: 'right', label: 'Right' },
                        ] as { id: PaperDollView; label: string }[]
                      ).map((v) => {
                        const isSelected = activeDollView === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => switchDollView(v.id)}
                            className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#171c29] border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.3)]'
                                : 'bg-[#07090e] border-[#202636] hover:border-[#39425a]'
                            }`}
                          >
                            <div className="h-20 flex items-center justify-center">
                              <LayeredHeroIcon
                                character={character}
                                view={v.id}
                                overrideGender={draftGender}
                                overridePaperDollViews={dollViews}
                                hideArmorOverlays={!previewEquippedGear}
                                size={76}
                                pose={previewPose}
                                animTime={animTime}
                              />
                            </div>
                            <span
                              className={`text-[11px] font-semibold ${
                                isSelected ? 'text-amber-300' : 'text-[#9fa4b5]'
                              }`}
                            >
                              {v.label} {isSelected ? '· Editing' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#07090e] border border-[#202636] rounded-lg px-3 py-2">
                      <span className="text-[11px] text-[#9fa4b5]">Preview Mode:</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewEquippedGear(false)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            !previewEquippedGear
                              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                              : 'bg-[#121620] border-[#262d3f] text-[#9fa4b5]'
                          }`}
                        >
                          Base Character
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewEquippedGear(true)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            previewEquippedGear
                              ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                              : 'bg-[#121620] border-[#262d3f] text-[#9fa4b5]'
                          }`}
                        >
                          With Equipped Gear
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 bg-[#07090e] border border-[#202636] rounded-lg p-3">
                    <div className="relative w-24 h-24 rounded-lg bg-[#0d111a] border border-[#2a3142] flex items-center justify-center shrink-0">
                      <LayeredHeroIcon
                        character={character}
                        view={itemPreviewView}
                        overrideGender={draftGender}
                        size={88}
                        pose={previewPose}
                        animTime={animTime}
                        overridePaperDollViews={hasSavedBaseViews ? dollViews : undefined}
                        overrideWeaponSprite={
                          tab === 'weapon'
                            ? previewHand === 'main' || !activeWeaponCanDualWield
                              ? grid
                              : undefined
                            : tab === 'shield' && currentMainIsTwoHanded
                              ? null
                              : undefined
                        }
                        overrideWeaponKind={
                          tab === 'weapon' && (previewHand === 'main' || !activeWeaponCanDualWield)
                            ? activeWeaponKind
                            : undefined
                        }
                        overrideWeaponTwoHanded={
                          tab === 'weapon' && (previewHand === 'main' || !activeWeaponCanDualWield)
                            ? activeWeaponTwoHanded
                            : undefined
                        }
                        overrideOffhandWeaponSprite={
                          tab === 'weapon'
                            ? previewHand === 'offhand' && activeWeaponCanDualWield
                              ? grid
                              : activeWeaponTwoHanded
                                ? null
                                : undefined
                            : tab === 'shield'
                              ? null
                              : undefined
                        }
                        overrideOffhandWeaponKind={
                          tab === 'weapon' && previewHand === 'offhand' && activeWeaponCanDualWield
                            ? activeWeaponKind
                            : undefined
                        }
                        overrideShieldSprite={
                          tab === 'shield'
                            ? grid
                            : tab === 'weapon' &&
                                (activeWeaponTwoHanded || (previewHand === 'offhand' && activeWeaponCanDualWield))
                              ? null
                              : undefined
                        }
                        overrideArmorSprites={
                          tab === 'armor' && activeArmorSlot !== 'ring'
                            ? { [activeArmorSlot]: grid }
                            : undefined
                        }
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded bg-[#121622] border border-[#2a3142] flex items-center justify-center shrink-0">
                          <PixelCanvasIcon grid={grid} size={32} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5efe4] truncate">
                            {tab === 'weapon'
                              ? selectedExistingWeapon?.name ?? weaponName
                              : tab === 'shield'
                                ? selectedExistingShield?.name ?? shieldName
                                : tab === 'armor'
                                  ? selectedExistingArmor?.name ?? armorName
                                  : selectedExistingSpell?.name ?? spellName}
                          </div>
                          <div className="text-[11px] text-[#9fa4b5]">
                            {tab === 'armor' && activeArmorSlot === 'ring'
                              ? 'Rings grant passive stats on your finger slots'
                              : 'Updates every pixel stroke in real time'}
                          </div>
                        </div>
                      </div>

                      {tab === 'weapon' && activeWeaponCanDualWield && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#8d93a6]">Preview Hand:</span>
                          <button
                            type="button"
                            onClick={() => setPreviewHand('main')}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                              previewHand === 'main'
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-[#121620] border-[#262d3f] text-[#9fa4b5]'
                            }`}
                          >
                            Main Hand
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewHand('offhand')}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                              previewHand === 'offhand'
                                ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                                : 'bg-[#121620] border-[#262d3f] text-[#9fa4b5]'
                            }`}
                          >
                            Offhand (Dual)
                          </button>
                        </div>
                      )}

                      {tab === 'shield' && currentMainIsTwoHanded && (
                        <div className="text-[10px] text-amber-300">
                          Note: Equipping a shield requires a 1-Handed main weapon (currently wielding 2H).
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'hero' && (
              <div className="space-y-4">
                <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-[#f5efe4]">Multi-Angle Paper-Doll Editor</h3>
                  <p className="text-xs text-[#9fa4b5] leading-relaxed">
                    Select <strong className="text-[#f5efe4]">Left</strong>, <strong className="text-[#f5efe4]">Center</strong>, or{' '}
                    <strong className="text-[#f5efe4]">Right</strong> above to sculpt your base character&apos;s face, hair, skin, tunic, and
                    boots directly pixel-by-pixel. Forged helms, armor, shields, and weapons automatically layer on top in-game.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    commitHeroViews();
                    setDirtyHero(false);
                    setFeedback('All 3 Paper-Doll views (Left, Center & Right) saved permanently!');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Save Paper-Doll Appearance
                </button>
              </div>
            )}

            {tab === 'mount' && (
              <div className="space-y-4">
                {ownedMounts.length === 0 ? (
                  <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-[#f5efe4]">No Mount Owned Yet</h3>
                    <p className="text-xs text-[#9fa4b5] leading-relaxed">
                      Purchase an Ashwood Steed, Armored Warhorse, or Shadow Worg from the Oakhaven Stablemaster before grooming its coat and barding here.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Owned Steed on Grooming Post</label>
                      <select
                        value={selectedMount}
                        onChange={(e) => {
                          const mId = e.target.value as Exclude<MountId, 'none'>;
                          setSelectedMount(mId);
                          setGrid(getMountSprite(mId));
                          setFeedback(null);
                        }}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                      >
                        {ownedMounts.map((mId) => (
                          <option key={mId} value={mId}>
                            {MOUNTS[mId].name} (+{MOUNTS[mId].speedBonus} Speed · +{MOUNTS[mId].armorBonus} Def)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 text-xs text-[#9fa4b5] leading-relaxed">
                      Custom barding and coat markings are saved with your hero across worlds and appear on both your tethered stable steed and when riding.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveMountSprite?.(selectedMount, [...grid]);
                        setFeedback(`${MOUNTS[selectedMount].name} appearance saved!`);
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Save Mount Appearance
                    </button>
                  </>
                )}
              </div>
            )}

            {tab === 'weapon' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#9fa4b5] mb-1">
                    {effectiveAnvilOnly ? 'Equipped Weapons on Anvil' : 'Action Mode'}
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    {!effectiveAnvilOnly && <option value="new">+ Forge New Custom Weapon</option>}
                    {(effectiveAnvilOnly
                      ? character.weapons.filter((w) => isWeaponEquipped(character, w.id))
                      : character.weapons
                    ).map((w) => (
                      <option key={w.id} value={w.id}>
                        Customize: {w.name}
                        {character.equippedWeaponId === w.id
                          ? ' [Main]'
                          : character.equippedOffhandWeaponId === w.id
                            ? ' [Offhand]'
                            : ''}
                        {` (${w.damage} DMG)`}
                        {w.isUnique ? ' [Unique - Locked]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {effectiveAnvilOnly && !selectedExistingWeapon ? (
                  <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs text-[#9fa4b5]">
                    No weapon currently equipped. Equip a weapon in Inventory (I) before reshaping it on the Anvil.
                  </div>
                ) : editMode === 'new' ? (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Weapon Name</label>
                      <input
                        type="text"
                        value={weaponName}
                        onChange={(e) => setWeaponName(e.target.value)}
                        maxLength={28}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-3 py-1.5 text-sm text-[#f5efe4]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Weapon Class</label>
                        <select
                          value={weaponKind}
                          onChange={(e) => {
                            const k = e.target.value as WeaponKind;
                            setWeaponKind(k);
                            setGrid(getDefaultWeaponSprite(k));
                            if (ALWAYS_2H_KINDS.includes(k)) setPreviewHand('main');
                          }}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="knuckles">Brass Knuckles (1H Rapid Flurry)</option>
                          <option value="dagger">Dagger (1H · 2.6x Stealth Crit)</option>
                          <option value="axe">Battleaxe (Armor Cleaver)</option>
                          <option value="sword">Sword (Balanced Cleave)</option>
                          <option value="mace">Mace (Heavy Stagger)</option>
                          <option value="spear">Spear (2H Long Thrust)</option>
                          <option value="bow">Bow (2H Arrow Volley)</option>
                          <option value="crossbow">Crossbow (2H Piercing Bolt)</option>
                          <option value="staff">Staff (2H +2 Arcana Focus)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Material</label>
                        <select
                          value={weaponMat}
                          onChange={(e) => setWeaponMat(e.target.value as WeaponMaterial)}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="wood">Gloomwood</option>
                          <option value="iron">Forged Iron</option>
                          <option value="runesteel">Runesteel</option>
                          <option value="blightbone">Blightbone</option>
                        </select>
                      </div>
                    </div>

                    {/* Hand Grip / Size Selector */}
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Wielding Grip</label>
                      {OPTIONAL_2H_KINDS.includes(weaponKind) ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setWeaponTwoHanded(false)}
                            className={`px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer ${
                              !weaponTwoHanded
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-[#0b0d12] border-[#2c3140] text-[#9fa4b5]'
                            }`}
                          >
                            1-Handed (Shield / Dual)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setWeaponTwoHanded(true);
                              setPreviewHand('main');
                            }}
                            className={`px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer ${
                              weaponTwoHanded
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-[#0b0d12] border-[#2c3140] text-[#9fa4b5]'
                            }`}
                          >
                            2-Handed (+32% DMG, No Shield)
                          </button>
                        </div>
                      ) : (
                        <div className="bg-[#0b0d12] border border-[#262c3b] rounded px-2.5 py-1.5 text-xs text-[#b8b3a8]">
                          {ALWAYS_2H_KINDS.includes(weaponKind)
                            ? 'Two-Handed Class: Uses both hands (cannot pair with shields or offhand weapons).'
                            : 'One-Handed Light Class: Eligible for Main Hand or Offhand Dual Wielding.'}
                        </div>
                      )}
                    </div>

                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Scaled Output (Lv.{character.stats.level} · Forge {character.stats.forging})</span>
                        <span className="text-[#f5efe4]">
                          {Math.max(1, Math.round(weaponStats.damage * weaponQualityMeta.statMult))} DMG · {weaponStats.speed}/s
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Craftsmanship · Crit · Reach</span>
                        <span style={{ color: weaponQualityMeta.color }}>
                          {weaponQualityMeta.label} · {weaponStats.critMultiplier}x · {weaponStats.range}px
                        </span>
                      </div>
                      {weaponBlueprintLocked && (
                        <div className="text-amber-300 pt-1">
                          Locked: Study &ldquo;{BLUEPRINT_DEFS.bp_runesteel.name}&rdquo; from a Blacksmith first.
                        </div>
                      )}
                      {canSpendMaterials && (
                        <div className="pt-1 border-t border-[#1e2330] text-[#d4cfc4]">
                          Cost: {formatCostLine(matCost(weaponMat))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        disabled={weaponBlueprintLocked}
                        onClick={() => {
                          const cost = canSpendMaterials
                            ? matCost(weaponMat)
                            : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                          const scaledDmg = Math.max(1, Math.round(weaponStats.damage * weaponQualityMeta.statMult));
                          const valueGold = appraiseEquipmentValue(
                            { material: weaponMat, quality: weaponQuality, temperLevel: 0 },
                            'weapon'
                          );
                          const w: WeaponDef = {
                            id: `w_custom_${Date.now().toString(36)}`,
                            name: weaponName.trim() || 'Custom Weapon',
                            kind: weaponKind,
                            material: weaponMat,
                            ...weaponStats,
                            twoHanded: forgedTwoHanded,
                            damage: scaledDmg,
                            quality: weaponQuality,
                            valueGold,
                            sprite: [...grid],
                            crafted: true,
                          };
                          const ok = onForgeWeapon(w, cost, 'main');
                          setFeedback(
                            ok
                              ? `Forged ${weaponQualityMeta.label} ${w.name} (${w.damage} DMG) and equipped in Main Hand!`
                              : 'Unable to forge (check materials or pack space).'
                          );
                        }}
                        className={`flex-1 py-2.5 px-4 rounded-lg font-semibold text-sm ${
                          weaponBlueprintLocked
                            ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                        }`}
                      >
                        {weaponBlueprintLocked ? 'Requires Runesteel Blueprint' : 'Forge Main Hand'}
                      </button>

                      {activeWeaponCanDualWield && !currentMainIsTwoHanded && (
                        <button
                          type="button"
                          disabled={weaponBlueprintLocked}
                          onClick={() => {
                            const cost = canSpendMaterials
                              ? matCost(weaponMat)
                              : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                            const scaledDmg = Math.max(1, Math.round(weaponStats.damage * weaponQualityMeta.statMult));
                            const valueGold = appraiseEquipmentValue(
                              { material: weaponMat, quality: weaponQuality, temperLevel: 0 },
                              'weapon'
                            );
                            const w: WeaponDef = {
                              id: `w_custom_${Date.now().toString(36)}`,
                              name: weaponName.trim() || 'Custom Offhand',
                              kind: weaponKind,
                              material: weaponMat,
                              ...weaponStats,
                              twoHanded: false,
                              damage: scaledDmg,
                              quality: weaponQuality,
                              valueGold,
                              sprite: [...grid],
                              crafted: true,
                            };
                            const ok = onForgeWeapon(w, cost, 'offhand');
                            setFeedback(
                              ok
                                ? `Forged ${weaponQualityMeta.label} ${w.name} for Dual-Wield Offhand!`
                                : 'Unable to forge (check materials or pack space).'
                            );
                          }}
                          className={`py-2.5 px-3 rounded-lg font-semibold text-xs ${
                            weaponBlueprintLocked
                              ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                              : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                          }`}
                        >
                          Forge Offhand
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDefaultWeaponSprite(weaponKind, [...grid]);
                        setFeedback(`Saved as default ${weaponKind} sprite for all future weapons!`);
                      }}
                      className="w-full py-2 px-4 rounded-lg bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#30384e] text-[#e5e1d8] font-medium text-xs cursor-pointer"
                    >
                      Set as Default {weaponKind.charAt(0).toUpperCase() + weaponKind.slice(1)} Sprite
                    </button>
                  </>
                ) : (
                  <div className="space-y-3">
                    {selectedExistingWeapon && (
                      <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs space-y-1">
                        <div className="font-semibold text-[#f5efe4]">{selectedExistingWeapon.name}</div>
                        <div className="text-[#9fa4b5] font-mono-tabular">
                          {selectedExistingWeapon.kind} ({isTwoHandedWeapon(selectedExistingWeapon) ? '2H' : '1H'}) · {selectedExistingWeapon.material} · {selectedExistingWeapon.damage} DMG
                        </div>
                        {selectedExistingWeapon.uniqueEffect && (
                          <div className="text-amber-300">{selectedExistingWeapon.uniqueEffect}</div>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={isLockedUnique}
                      onClick={() => {
                        if (onSaveItemSprite('weapon', editMode, [...grid])) {
                          setFeedback('Weapon pixel sprite saved!');
                        }
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                        isLockedUnique
                          ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      Save Custom Weapon Sprite
                    </button>
                    {selectedExistingWeapon && !isLockedUnique && (
                      <button
                        type="button"
                        onClick={() => {
                          setDefaultWeaponSprite(selectedExistingWeapon.kind, [...grid]);
                          setFeedback(`Set as default ${selectedExistingWeapon.kind} sprite!`);
                        }}
                        className="w-full py-2 px-4 rounded-lg bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#30384e] text-[#e5e1d8] font-medium text-xs cursor-pointer"
                      >
                        Set as Default {selectedExistingWeapon.kind.charAt(0).toUpperCase() + selectedExistingWeapon.kind.slice(1)} Sprite
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'shield' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#9fa4b5] mb-1">
                    {effectiveAnvilOnly ? 'Equipped Shield on Anvil' : 'Action Mode'}
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    {!effectiveAnvilOnly && <option value="new">+ Craft New Custom Shield</option>}
                    {(effectiveAnvilOnly
                      ? character.shields.filter((s) => s.id === character.equippedShieldId)
                      : character.shields
                    ).map((s) => (
                      <option key={s.id} value={s.id}>
                        Customize: {s.name} ({Math.round(s.blockMitigation * 100)}% Block){s.isUnique ? ' [Unique]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {effectiveAnvilOnly && !selectedExistingShield ? (
                  <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs text-[#9fa4b5]">
                    No shield currently equipped. Equip a shield in Inventory (I) before reshaping it on the Anvil.
                  </div>
                ) : editMode === 'new' ? (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Shield Name</label>
                      <input
                        type="text"
                        value={shieldName}
                        onChange={(e) => setShieldName(e.target.value)}
                        maxLength={28}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-3 py-1.5 text-sm text-[#f5efe4]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Rim Material</label>
                      <select
                        value={shieldMat}
                        onChange={(e) => setShieldMat(e.target.value as WeaponMaterial)}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                      >
                        <option value="wood">Reinforced Oak (58% Block)</option>
                        <option value="iron">Ironbound (72% Block)</option>
                        <option value="runesteel">Runesteel Ward (82% Block · Wide Parry)</option>
                        <option value="blightbone">Blightbone Aegis (86% Block · +8 Def)</option>
                      </select>
                    </div>
                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Craftsmanship</span>
                        <span style={{ color: shieldQualityMeta.color }}>{shieldQualityMeta.label}</span>
                      </div>
                      {shieldBlueprintLocked && (
                        <div className="text-amber-300">
                          Locked: Study &ldquo;{BLUEPRINT_DEFS.bp_runesteel.name}&rdquo; from a Blacksmith first.
                        </div>
                      )}
                      {canSpendMaterials && (
                        <div className="text-[#d4cfc4]">
                          Cost: {formatCostLine(matCost(shieldMat))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={shieldBlueprintLocked}
                      onClick={() => {
                        const cost = canSpendMaterials
                          ? matCost(shieldMat)
                          : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                        const bonusArmor = Math.floor(character.stats.forging / 3);
                        const baseArmor =
                          (shieldMat === 'wood' ? 2 : shieldMat === 'iron' ? 4 : shieldMat === 'runesteel' ? 6 : 8) +
                          bonusArmor;
                        const armorBonus = Math.max(1, Math.round(baseArmor * shieldQualityMeta.statMult));
                        const sh: ShieldDef = {
                          id: `s_custom_${Date.now().toString(36)}`,
                          name: shieldName.trim() || 'Bastion Shield',
                          material: shieldMat,
                          blockMitigation: shieldMat === 'wood' ? 0.58 : shieldMat === 'iron' ? 0.72 : shieldMat === 'runesteel' ? 0.82 : 0.86,
                          parryWindow: shieldMat === 'runesteel' ? 0.3 : 0.24,
                          armorBonus,
                          quality: shieldQuality,
                          valueGold: appraiseEquipmentValue(
                            { material: shieldMat, quality: shieldQuality, temperLevel: 0 },
                            'shield'
                          ),
                          sprite: [...grid],
                          crafted: true,
                        };
                        const ok = onCraftShield(sh, cost);
                        setFeedback(
                          ok
                            ? currentMainIsTwoHanded
                              ? `Crafted ${shieldQualityMeta.label} ${sh.name} into your pack!`
                              : `Crafted & equipped ${shieldQualityMeta.label} ${sh.name}!`
                            : 'Not enough materials or pack space.'
                        );
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm ${
                        shieldBlueprintLocked
                          ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      }`}
                    >
                      {shieldBlueprintLocked
                        ? 'Requires Runesteel Metallurgy Blueprint'
                        : currentMainIsTwoHanded
                          ? 'Craft Shield to Pack'
                          : 'Craft & Equip Shield'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={isLockedUnique}
                    onClick={() => {
                      if (onSaveItemSprite('shield', editMode, [...grid])) {
                        setFeedback('Shield sprite saved!');
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Custom Shield Sprite
                  </button>
                )}
              </div>
            )}

            {tab === 'armor' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#9fa4b5] mb-1">
                    {effectiveAnvilOnly ? 'Equipped Armor & Gear on Anvil' : 'Action Mode'}
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    {!effectiveAnvilOnly && <option value="new">+ Forge New Custom Armor / Gear</option>}
                    {(effectiveAnvilOnly
                      ? character.armors.filter((a) => isArmorEquipped(character, a.id))
                      : character.armors
                    ).map((a) => (
                      <option key={a.id} value={a.id}>
                        Customize: {a.name} ({a.slot} · +{a.defense} Def){a.isUnique ? ' [Unique - Locked]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {effectiveAnvilOnly && !selectedExistingArmor ? (
                  <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs text-[#9fa4b5]">
                    No armor currently equipped. Equip gear in Inventory (I) before reshaping it on the Anvil.
                  </div>
                ) : editMode === 'new' ? (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1.5">Paper-Doll Body Part / Slot</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ARMOR_BODY_PARTS.map((bp) => (
                          <button
                            key={bp.slot}
                            type="button"
                            onClick={() => {
                              const prevDef = ARMOR_BODY_PARTS.find((x) => x.slot === armorSlot)?.defaultName;
                              if (!armorName.trim() || armorName === prevDef) {
                                setArmorName(bp.defaultName);
                              }
                              setArmorSlot(bp.slot);
                              setGrid([...bp.template]);
                            }}
                            className={`px-2 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                              armorSlot === bp.slot
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-[#0b0d12] border-[#293044] text-[#b8b3a8] hover:border-amber-400/50'
                            }`}
                          >
                            <div className="text-[11px] font-semibold leading-tight">{bp.label}</div>
                            <div className="text-[9px] opacity-75 truncate">{bp.dollPart}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Gear Name</label>
                        <input
                          type="text"
                          value={armorName}
                          onChange={(e) => setArmorName(e.target.value)}
                          maxLength={28}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-3 py-1.5 text-sm text-[#f5efe4]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Material</label>
                        <select
                          value={armorMat}
                          onChange={(e) => setArmorMat(e.target.value as WeaponMaterial)}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="wood">Leather &amp; Hide (+Stealth / Spd)</option>
                          <option value="iron">Forged Iron (+Defense)</option>
                          <option value="runesteel">Runesteel (+Arcana / Def)</option>
                          <option value="blightbone">Blightbone (+Arcana &amp; Stealth)</option>
                        </select>
                      </div>
                    </div>

                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Defense · Max HP</span>
                        <span className="text-[#f5efe4]">
                          +{Math.max(1, Math.round(armorStats.defense * armorQualityMeta.statMult))} Def · +
                          {Math.max(2, Math.round(armorStats.hpBonus * armorQualityMeta.statMult))} HP
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Craftsmanship</span>
                        <span style={{ color: armorQualityMeta.color }}>{armorQualityMeta.label}</span>
                      </div>
                      {((armorStats.speedBonus ?? 0) > 0 ||
                        (armorStats.carryBonus ?? 0) > 0 ||
                        (armorStats.warmthBonus ?? 0) > 0 ||
                        (armorStats.mightBonus ?? 0) > 0 ||
                        (armorStats.agilityBonus ?? 0) > 0 ||
                        armorStats.arcanaBonus > 0 ||
                        armorStats.stealthBonus > 0) && (
                        <div className="flex justify-between gap-2">
                          <span className="text-[#9fa4b5]">Slot Bonuses</span>
                          <span className="text-amber-300 text-right">
                            {[
                              (armorStats.speedBonus ?? 0) > 0 ? `+${armorStats.speedBonus} Spd` : '',
                              (armorStats.carryBonus ?? 0) > 0 ? `+${armorStats.carryBonus} lbs` : '',
                              (armorStats.warmthBonus ?? 0) > 0 ? `+${armorStats.warmthBonus} Cold` : '',
                              (armorStats.mightBonus ?? 0) > 0 ? `+${armorStats.mightBonus} Might` : '',
                              (armorStats.agilityBonus ?? 0) > 0 ? `+${armorStats.agilityBonus} Agi` : '',
                              armorStats.arcanaBonus > 0 ? `+${armorStats.arcanaBonus} Arcana` : '',
                              armorStats.stealthBonus > 0 ? `+${armorStats.stealthBonus} Stealth` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                      )}
                      {armorBlueprintLocked && (
                        <div className="text-amber-300 pt-1">
                          Locked: Study &ldquo;{BLUEPRINT_DEFS.bp_runesteel.name}&rdquo; from a Blacksmith first.
                        </div>
                      )}
                      {canSpendMaterials && (
                        <div className="pt-1 border-t border-[#1e2330] text-[#d4cfc4]">
                          Cost: {formatCostLine(matCost(armorMat))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={armorBlueprintLocked}
                      onClick={() => {
                        const cost = canSpendMaterials
                          ? matCost(armorMat)
                          : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                        const scaledDef = Math.max(1, Math.round(armorStats.defense * armorQualityMeta.statMult));
                        const scaledHp = Math.max(2, Math.round(armorStats.hpBonus * armorQualityMeta.statMult));
                        const a: ArmorDef = {
                          id: `a_custom_${Date.now().toString(36)}`,
                          name: armorName.trim() || 'Custom Armor',
                          slot: armorSlot,
                          material: armorMat,
                          ...armorStats,
                          defense: scaledDef,
                          hpBonus: scaledHp,
                          quality: armorQuality,
                          valueGold: appraiseEquipmentValue(
                            { material: armorMat, quality: armorQuality, temperLevel: 0 },
                            'armor'
                          ),
                          sprite: [...grid],
                          crafted: true,
                        };
                        const ok = onForgeArmor(a, cost);
                        setFeedback(ok ? `Forged & equipped ${armorQualityMeta.label} ${a.name}!` : 'Not enough ingots or materials to forge armor.');
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm ${
                        armorBlueprintLocked
                          ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      }`}
                    >
                      {armorBlueprintLocked ? 'Requires Runesteel Metallurgy Blueprint' : `Forge & Equip ${ARMOR_BODY_PARTS.find((b) => b.slot === armorSlot)?.label ?? 'Armor'}`}
                    </button>
                  </>
                ) : (
                  <div className="space-y-3">
                    {selectedExistingArmor && (
                      <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs space-y-1">
                        <div className="font-semibold text-[#f5efe4]">{selectedExistingArmor.name}</div>
                        <div className="text-[#9fa4b5] font-mono-tabular">
                          {selectedExistingArmor.slot} ({ARMOR_BODY_PARTS.find((b) => b.slot === selectedExistingArmor.slot)?.dollPart}) · +{selectedExistingArmor.defense} Def · +{selectedExistingArmor.hpBonus} HP
                        </div>
                        {selectedExistingArmor.uniqueEffect && (
                          <div className="text-amber-300">{selectedExistingArmor.uniqueEffect}</div>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={isLockedUnique}
                      onClick={() => {
                        if (onSaveItemSprite('armor', editMode, [...grid])) {
                          setFeedback('Armor pixel sprite saved — updated on your Paper Doll!');
                        }
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                        isLockedUnique
                          ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                          : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      Save Custom Armor Sprite
                    </button>
                  </div>
                )}
              </div>
            )}

            {tab === 'spell' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#9fa4b5] mb-1">Action Mode</label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    <option value="new">+ Weave New Custom Spell</option>
                    {character.spells.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        Customize Projectile: {sp.name}
                      </option>
                    ))}
                  </select>
                </div>

                {editMode === 'new' ? (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Spell Name</label>
                      <input
                        type="text"
                        value={spellName}
                        onChange={(e) => setSpellName(e.target.value)}
                        maxLength={28}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-3 py-1.5 text-sm text-[#f5efe4]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Element</label>
                        <select
                          value={spellElem}
                          onChange={(e) => setSpellElem(e.target.value as SpellElement)}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="fire">Hearth Fire</option>
                          <option value="frost">Frost Gale</option>
                          <option value="shadow">Abyss Shadow</option>
                          <option value="holy">Aurelion Light</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Projectile Delivery</label>
                        <select
                          value={spellDelivery}
                          onChange={(e) => setSpellDelivery(e.target.value as SpellDelivery)}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="bolt">Focused Bolt</option>
                          <option value="spread">Tri-Spread Volley</option>
                          <option value="orbit">3x Orbiting Sigils</option>
                          <option value="nova">8-Way Nova</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1.5">Projectile Modifiers (max 3)</label>
                      <div className="flex flex-wrap gap-1.5">
                        {(['piercing', 'homing', 'ricochet', 'vampiric', 'chain'] as SpellModifier[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => toggleMod(m)}
                            className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer capitalize ${
                              spellMods.includes(m)
                                ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                                : 'bg-[#0b0d12] border-[#2c3140] text-[#9fa4b5]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Spell Output</span>
                        <span className="text-purple-300">{spellStats.damage} DMG · {spellStats.manaCost} MP</span>
                      </div>
                      {spellBlueprintLocked && (
                        <div className="text-amber-300">
                          Locked: Weaving 2+ modifiers requires &ldquo;{BLUEPRINT_DEFS.bp_arcane_alchemy.name}&rdquo; from a Scholar.
                        </div>
                      )}
                      {canSpendMaterials && (
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Weave Cost</span>
                          <span className="text-[#d4cfc4]">
                            {spellCost.runestone} Runestone ({getItemCount('runestone')}) · {spellCost.shadow_herb} Herb ({getItemCount('shadow_herb')})
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={spellBlueprintLocked}
                      onClick={() => {
                        const sp: SpellDef = {
                          id: `sp_custom_${Date.now().toString(36)}`,
                          name: spellName.trim() || 'Custom Spell',
                          element: spellElem,
                          delivery: spellDelivery,
                          modifiers: [...spellMods],
                          ...spellStats,
                          sprite: [...grid],
                        };
                        const ok = onWeaveSpell(sp, canSpendMaterials ? spellCost : { runestone: 0, shadow_herb: 0, soulShards: 0 });
                        setFeedback(ok ? `Wove ${sp.name} and bound it to your hotbar!` : 'Missing Runestones or Night-Moss Herbs.');
                      }}
                      className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                        spellBlueprintLocked
                          ? 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
                          : 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                      {spellBlueprintLocked ? 'Requires Aether Distillation Blueprint' : 'Weave Custom Spell'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (onSaveItemSprite('spell', editMode, [...grid])) {
                        setFeedback('Spell projectile sprite saved!');
                      }
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Save Projectile Sprite
                  </button>
                )}
              </div>
            )}

            {feedback && (
              <div className="p-3 rounded-lg bg-[#181d29] border border-amber-500/40 text-xs text-amber-200">
                {feedback}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

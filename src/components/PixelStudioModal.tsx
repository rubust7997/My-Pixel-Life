import { useEffect, useState } from 'react';
import { X, Eraser, PaintBucket, FlipHorizontal2, Sparkles, Check, Lock } from 'lucide-react';
import {
  ArmorDef,
  ArmorSlot,
  CharacterSave,
  MountId,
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
  SPRITE_ASHBORN_HERO,
  SPRITE_BATTLEAXE,
  SPRITE_BOW,
  SPRITE_CHESTPLATE,
  SPRITE_CROSSBOW,
  SPRITE_DAGGER,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
  SPRITE_FIREBALL,
  SPRITE_GREAVES,
  SPRITE_HELM,
  SPRITE_HORSE,
  SPRITE_KNUCKLES,
  SPRITE_MACE,
  SPRITE_SHADOWBOLT,
  SPRITE_SHIELD,
  SPRITE_SPEAR,
  SPRITE_STAFF,
  SPRITE_SWORD,
  SPRITE_WARHORSE,
  SPRITE_WORG,
  DEFAULT_HERO_SPRITE,
} from '../engine/pixelArt';
import {
  MOUNTS,
  computeArmorStats,
  computeSpellStats,
  computeWeaponStats,
  getForgingPixelBudget,
} from '../engine/catalog';
import { getDefaultWeaponSprite, setDefaultWeaponSprite } from '../engine/customDefaults';
import { PixelCanvasIcon } from './PixelCanvasIcon';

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
  onSaveMountSprite?: (mountId: Exclude<MountId, 'none'>, sprite: PixelGrid16) => void;
  onSaveItemSprite: (kind: 'weapon' | 'shield' | 'armor' | 'spell', id: string, sprite: PixelGrid16) => boolean;
  onForgeWeapon: (weapon: WeaponDef, cost: ForgeCost) => boolean;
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
    character.mountSprites?.[mId]?.length === 256
      ? [...character.mountSprites[mId]!]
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

  const getEquippedIdForTab = (t: StudioTab): string => {
    if (t === 'weapon') return character.equippedWeaponId || '';
    if (t === 'shield') return character.equippedShieldId || '';
    if (t === 'armor') {
      return (
        character.equippedArmor.chest ||
        character.equippedArmor.helm ||
        character.equippedArmor.legs ||
        ''
      );
    }
    return '';
  };

  const resolvedInitialItemId = effectiveAnvilOnly
    ? initialTarget?.itemId || getEquippedIdForTab(initialTab)
    : initialTarget?.itemId ?? 'new';

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [selectedMount, setSelectedMount] = useState<Exclude<MountId, 'none'>>(initialMountId);
  const [editMode, setEditMode] = useState<'new' | string>(resolvedInitialItemId);
  const [grid, setGrid] = useState<PixelGrid16>(() => {
    if (initialTab === 'mount') {
      return getMountSprite(initialMountId);
    }
    if (initialTab === 'weapon' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const w = character.weapons.find((x) => x.id === resolvedInitialItemId);
      if (w) return [...w.sprite];
    }
    if (initialTab === 'shield' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const s = character.shields.find((x) => x.id === resolvedInitialItemId);
      if (s) return [...s.sprite];
    }
    if (initialTab === 'armor' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const a = character.armors.find((x) => x.id === resolvedInitialItemId);
      if (a) return [...a.sprite];
    }
    if (initialTab === 'spell' && resolvedInitialItemId && resolvedInitialItemId !== 'new') {
      const sp = character.spells.find((x) => x.id === resolvedInitialItemId);
      if (sp) return [...sp.sprite];
    }
    return initialTab === 'weapon'
      ? [...SPRITE_SWORD]
      : initialTab === 'shield'
        ? [...SPRITE_SHIELD]
        : initialTab === 'armor'
          ? [...SPRITE_CHESTPLATE]
          : initialTab === 'spell'
            ? [...SPRITE_FIREBALL]
            : [...character.sprite];
  });

  const [selectedColor, setSelectedColor] = useState('#f29d38');
  const [tool, setTool] = useState<'draw' | 'erase' | 'fill'>('draw');
  const [mirrorX, setMirrorX] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [dirtyHero, setDirtyHero] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Weapon state
  const [weaponName, setWeaponName] = useState('Runed Bastion Blade');
  const [weaponKind, setWeaponKind] = useState<WeaponKind>('sword');
  const [weaponMat, setWeaponMat] = useState<WeaponMaterial>('iron');

  // Shield state
  const [shieldName, setShieldName] = useState('Crest of Ember');
  const [shieldMat, setShieldMat] = useState<WeaponMaterial>('iron');

  // Armor state
  const [armorName, setArmorName] = useState('Bastion Plate');
  const [armorSlot, setArmorSlot] = useState<ArmorSlot>('chest');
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

  const pixelBudget = getForgingPixelBudget(character.stats.forging);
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

  const switchTab = (next: StudioTab) => {
    if (tab === 'hero' && dirtyHero) {
      onSaveHeroSprite([...grid]);
      setDirtyHero(false);
    }
    setTab(next);
    setFeedback(null);
    if (effectiveAnvilOnly) {
      const eqId = getEquippedIdForTab(next);
      setEditMode(eqId);
      if (next === 'weapon') {
        const w = character.weapons.find((x) => x.id === eqId);
        setGrid(w ? [...w.sprite] : [...SPRITE_SWORD]);
      } else if (next === 'shield') {
        const s = character.shields.find((x) => x.id === eqId);
        setGrid(s ? [...s.sprite] : [...SPRITE_SHIELD]);
      } else if (next === 'armor') {
        const a = character.armors.find((x) => x.id === eqId);
        setGrid(a ? [...a.sprite] : [...SPRITE_CHESTPLATE]);
      }
      return;
    }
    setEditMode('new');
    if (next === 'hero') setGrid([...character.sprite]);
    else if (next === 'mount') setGrid(getMountSprite(selectedMount));
    else if (next === 'weapon') setGrid([...SPRITE_SWORD]);
    else if (next === 'shield') setGrid([...SPRITE_SHIELD]);
    else if (next === 'armor') setGrid([...SPRITE_CHESTPLATE]);
    else setGrid([...SPRITE_FIREBALL]);
  };

  const selectExistingItem = (id: string) => {
    setEditMode(id);
    setFeedback(null);
    if (id === 'new') {
      if (tab === 'weapon') setGrid([...SPRITE_SWORD]);
      else if (tab === 'shield') setGrid([...SPRITE_SHIELD]);
      else if (tab === 'armor') setGrid([...SPRITE_CHESTPLATE]);
      else if (tab === 'spell') setGrid([...SPRITE_FIREBALL]);
      return;
    }
    if (tab === 'weapon') {
      const w = character.weapons.find((x) => x.id === id);
      if (w) setGrid([...w.sprite]);
    } else if (tab === 'shield') {
      const s = character.shields.find((x) => x.id === id);
      if (s) setGrid([...s.sprite]);
    } else if (tab === 'armor') {
      const a = character.armors.find((x) => x.id === id);
      if (a) setGrid([...a.sprite]);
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
    const x = idx % 16;
    const y = Math.floor(idx / 16);
    setGrid((prev) => {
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
          const cx = cur % 16;
          const cy = Math.floor(cur / 16);
          if (cx > 0) queue.push(cur - 1);
          if (cx < 15) queue.push(cur + 1);
          if (cy > 0) queue.push(cur - 16);
          if (cy < 15) queue.push(cur + 16);
        }
        const newBlankPixels = target === '' ? toChange.length : 0;
        if (hasPixelCap && currentFilled + newBlankPixels > pixelBudget) {
          setFeedback(`Forging Lv.${character.stats.forging} limits gear to ${pixelBudget} pixels. Increase Forging to add more detail.`);
          return prev;
        }
        for (const c of toChange) next[c] = replacement;
        if (tab === 'hero') setDirtyHero(true);
        return next;
      }

      const val = tool === 'erase' ? '' : selectedColor;
      const targets = [idx];
      if (mirrorX) {
        const mx = 15 - x;
        const mIdx = y * 16 + mx;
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
      if (tab === 'hero') setDirtyHero(true);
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

  const weaponStats = computeWeaponStats(weaponKind, weaponMat, character.stats.level, character.stats.forging);
  const armorStats = computeArmorStats(armorSlot, armorMat, character.stats.level, character.stats.forging);
  const spellStats = computeSpellStats(spellElem, spellDelivery, spellMods);

  const toggleMod = (m: SpellModifier) => {
    setSpellMods((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : prev.length < 3 ? [...prev, m] : prev
    );
  };

  const handleClose = () => {
    if (tab === 'hero' && dirtyHero) {
      onSaveHeroSprite([...grid]);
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
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onMouseUp={() => setIsDrawing(false)}
    >
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f5efe4]">
              {studioMode === 'mirror'
                ? 'Standing Mirror · Hero Appearance'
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
                ? 'Reflected in polished silver: adjust your hero sprite and save permanently to your character file.'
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
                <PixelCanvasIcon grid={grid} size={32} />
              </div>
            </div>

            {hasPixelCap && (
              <div className="flex items-center justify-between text-xs font-mono-tabular px-1">
                <span className="text-[#9fa4b5]">Forging Pixel Budget</span>
                <span className={paintedCount >= pixelBudget ? 'text-amber-400 font-semibold' : 'text-emerald-300'}>
                  {paintedCount} / {pixelBudget} px (Forging Lv.{character.stats.forging})
                </span>
              </div>
            )}

            {/* 16x16 Interactive Grid */}
            <div className="relative max-w-[330px] mx-auto">
              <div
                className="grid grid-cols-16 bg-[#090b10] border border-[#32384a] p-1 rounded-lg select-none aspect-square w-full"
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
                    className="border border-white/[0.04] cursor-crosshair aspect-square"
                  />
                ))}
              </div>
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
            <div className="grid grid-cols-12 gap-1.5 max-w-[330px] mx-auto">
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
              <div className="flex items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (tab === 'hero') {
                      const def =
                        character.race === 'elf'
                          ? SPRITE_ELF_HERO
                          : character.race === 'dwarf'
                            ? SPRITE_DWARF_HERO
                            : character.race === 'ashborn'
                              ? SPRITE_ASHBORN_HERO
                              : DEFAULT_HERO_SPRITE;
                      setGrid([...def]);
                      setDirtyHero(true);
                    } else if (tab === 'weapon') {
                      setGrid(getDefaultWeaponSprite(weaponKind));
                    } else if (tab === 'shield') setGrid([...SPRITE_SHIELD]);
                    else if (tab === 'armor') {
                      setGrid(
                        armorSlot === 'helm'
                          ? [...SPRITE_HELM]
                          : armorSlot === 'legs'
                            ? [...SPRITE_GREAVES]
                            : [...SPRITE_CHESTPLATE]
                      );
                    } else if (tab === 'mount') {
                      setGrid(getDefaultMountSprite(selectedMount));
                    } else setGrid(spellElem === 'shadow' ? [...SPRITE_SHADOWBOLT] : [...SPRITE_FIREBALL]);
                  }}
                  className="px-3 py-1.5 rounded bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#2f3648] text-[#d4cfc4] cursor-pointer"
                >
                  Load Default Template
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGrid(new Array(256).fill(''));
                    if (tab === 'hero') setDirtyHero(true);
                  }}
                  className="px-3 py-1.5 rounded bg-[#1a1f2c] hover:bg-[#252c3e] border border-[#2f3648] text-[#d4cfc4] cursor-pointer"
                >
                  Clear Canvas
                </button>
              </div>
            )}
          </div>

          {/* Right: Properties, Stats & Crafting/Saving Actions */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-4">
            {tab === 'hero' && (
              <div className="space-y-4">
                <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-[#f5efe4]">Portable Hero Appearance</h3>
                  <p className="text-xs text-[#9fa4b5] leading-relaxed">
                    Your character sprite, race, skills, armor, weapons, and spells are saved
                    independently from worlds. Any edits here persist automatically to your Hero file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSaveHeroSprite([...grid]);
                    setDirtyHero(false);
                    setFeedback('Hero sprite saved permanently!');
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Save Hero Sprite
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
                    {effectiveAnvilOnly ? 'Equipped Weapon on Anvil' : 'Action Mode'}
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    {!effectiveAnvilOnly && <option value="new">+ Forge New Custom Weapon</option>}
                    {(effectiveAnvilOnly
                      ? character.weapons.filter((w) => w.id === character.equippedWeaponId)
                      : character.weapons
                    ).map((w) => (
                      <option key={w.id} value={w.id}>
                        Customize: {w.name} ({w.damage} DMG){w.isUnique ? ' [Unique - Locked]' : ''}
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
                          }}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="knuckles">Brass Knuckles (Rapid Flurry)</option>
                          <option value="dagger">Dagger (2.6x Stealth Crit)</option>
                          <option value="axe">Battleaxe (Armor Cleaver)</option>
                          <option value="sword">Sword (Balanced Cleave)</option>
                          <option value="mace">Mace (Heavy Stagger)</option>
                          <option value="spear">Spear (Long Thrust)</option>
                          <option value="bow">Bow (Arrow Volley)</option>
                          <option value="crossbow">Crossbow (Piercing Bolt)</option>
                          <option value="staff">Staff (+2 Arcana Focus)</option>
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

                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Scaled Output (Lv.{character.stats.level} · Forge {character.stats.forging})</span>
                        <span className="text-[#f5efe4]">{weaponStats.damage} DMG · {weaponStats.speed}/s</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Stealth Crit · Reach</span>
                        <span className="text-amber-300">{weaponStats.critMultiplier}x · {weaponStats.range}px</span>
                      </div>
                      {canSpendMaterials && (
                        <div className="pt-1 border-t border-[#1e2330] text-[#d4cfc4]">
                          Cost: {formatCostLine(matCost(weaponMat))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const cost = canSpendMaterials
                          ? matCost(weaponMat)
                          : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                        const w: WeaponDef = {
                          id: `w_custom_${Date.now().toString(36)}`,
                          name: weaponName.trim() || 'Custom Weapon',
                          kind: weaponKind,
                          material: weaponMat,
                          ...weaponStats,
                          sprite: [...grid],
                          crafted: true,
                        };
                        const ok = onForgeWeapon(w, cost);
                        setFeedback(ok ? `Forged ${w.name} (${w.damage} DMG) and equipped!` : 'Not enough smelted ingots or wood to forge.');
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm cursor-pointer"
                    >
                      Forge &amp; Equip Weapon
                    </button>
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
                          {selectedExistingWeapon.kind} · {selectedExistingWeapon.material} · {selectedExistingWeapon.damage} DMG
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
                    {canSpendMaterials && (
                      <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular text-[#d4cfc4]">
                        Cost: {formatCostLine(matCost(shieldMat))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const cost = canSpendMaterials
                          ? matCost(shieldMat)
                          : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                        const bonusArmor = Math.floor(character.stats.forging / 3);
                        const sh: ShieldDef = {
                          id: `s_custom_${Date.now().toString(36)}`,
                          name: shieldName.trim() || 'Bastion Shield',
                          material: shieldMat,
                          blockMitigation: shieldMat === 'wood' ? 0.58 : shieldMat === 'iron' ? 0.72 : shieldMat === 'runesteel' ? 0.82 : 0.86,
                          parryWindow: shieldMat === 'runesteel' ? 0.3 : 0.24,
                          armorBonus: (shieldMat === 'wood' ? 2 : shieldMat === 'iron' ? 4 : shieldMat === 'runesteel' ? 6 : 8) + bonusArmor,
                          sprite: [...grid],
                          crafted: true,
                        };
                        const ok = onCraftShield(sh, cost);
                        setFeedback(ok ? `Crafted & equipped ${sh.name}!` : 'Not enough materials.');
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm cursor-pointer"
                    >
                      Craft &amp; Equip Shield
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
                    {effectiveAnvilOnly ? 'Equipped Armor on Anvil' : 'Action Mode'}
                  </label>
                  <select
                    value={editMode}
                    onChange={(e) => selectExistingItem(e.target.value)}
                    className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                  >
                    {!effectiveAnvilOnly && <option value="new">+ Forge New Custom Armor</option>}
                    {(effectiveAnvilOnly
                      ? character.armors.filter(
                          (a) =>
                            a.id === character.equippedArmor.helm ||
                            a.id === character.equippedArmor.chest ||
                            a.id === character.equippedArmor.legs
                        )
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
                    No armor currently equipped in this slot. Equip gear in your Inventory (I) before reshaping it on the Anvil.
                  </div>
                ) : editMode === 'new' ? (
                  <>
                    <div>
                      <label className="block text-xs text-[#9fa4b5] mb-1">Armor Name</label>
                      <input
                        type="text"
                        value={armorName}
                        onChange={(e) => setArmorName(e.target.value)}
                        maxLength={28}
                        className="w-full bg-[#0b0d12] border border-[#303647] rounded px-3 py-1.5 text-sm text-[#f5efe4]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Armor Slot</label>
                        <select
                          value={armorSlot}
                          onChange={(e) => {
                            const s = e.target.value as ArmorSlot;
                            setArmorSlot(s);
                            setGrid(
                              s === 'helm'
                                ? [...SPRITE_HELM]
                                : s === 'legs'
                                  ? [...SPRITE_GREAVES]
                                  : [...SPRITE_CHESTPLATE]
                            );
                          }}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="helm">Helm</option>
                          <option value="chest">Chestplate</option>
                          <option value="legs">Greaves</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-[#9fa4b5] mb-1">Material</label>
                        <select
                          value={armorMat}
                          onChange={(e) => setArmorMat(e.target.value as WeaponMaterial)}
                          className="w-full bg-[#0b0d12] border border-[#303647] rounded px-2.5 py-1.5 text-xs text-[#f5efe4]"
                        >
                          <option value="wood">Hardwood &amp; Leather (+Stealth)</option>
                          <option value="iron">Forged Iron</option>
                          <option value="runesteel">Runesteel (+Arcana)</option>
                          <option value="blightbone">Blightbone (+Arcana &amp; Stealth)</option>
                        </select>
                      </div>
                    </div>

                    <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs font-mono-tabular space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#9fa4b5]">Defense · Max HP</span>
                        <span className="text-[#f5efe4]">+{armorStats.defense} Def · +{armorStats.hpBonus} HP</span>
                      </div>
                      {(armorStats.arcanaBonus > 0 || armorStats.stealthBonus > 0) && (
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Special Bonuses</span>
                          <span className="text-amber-300">
                            {armorStats.arcanaBonus > 0 ? `+${armorStats.arcanaBonus} Arcana ` : ''}
                            {armorStats.stealthBonus > 0 ? `+${armorStats.stealthBonus} Stealth` : ''}
                          </span>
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
                      onClick={() => {
                        const cost = canSpendMaterials
                          ? matCost(armorMat)
                          : { wood: 0, iron_ingot: 0, runesteel_ingot: 0, runestone: 0 };
                        const a: ArmorDef = {
                          id: `a_custom_${Date.now().toString(36)}`,
                          name: armorName.trim() || 'Custom Armor',
                          slot: armorSlot,
                          material: armorMat,
                          ...armorStats,
                          sprite: [...grid],
                          crafted: true,
                        };
                        const ok = onForgeArmor(a, cost);
                        setFeedback(ok ? `Forged & equipped ${a.name}!` : 'Not enough ingots or materials to forge armor.');
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-sm cursor-pointer"
                    >
                      Forge &amp; Equip Armor
                    </button>
                  </>
                ) : (
                  <div className="space-y-3">
                    {selectedExistingArmor && (
                      <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 text-xs space-y-1">
                        <div className="font-semibold text-[#f5efe4]">{selectedExistingArmor.name}</div>
                        <div className="text-[#9fa4b5] font-mono-tabular">
                          {selectedExistingArmor.slot} · +{selectedExistingArmor.defense} Def · +{selectedExistingArmor.hpBonus} HP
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
                          setFeedback('Armor pixel sprite saved!');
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
                      className="w-full py-2.5 px-4 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Weave Custom Spell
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

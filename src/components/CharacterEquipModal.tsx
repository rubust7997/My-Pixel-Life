import { useMemo, useState } from 'react';
import {
  X,
  Shield,
  Sword,
  Sparkles,
  Lock,
  Plus,
  Award,
  Backpack,
  Scale,
  ArrowUpDown,
  Wand2,
  Hammer,
  Wheat,
  Flame,
  Package,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { CoinAmount } from './CoinAmount';
import {
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterSave,
  DetectedClass,
  HotbarSlot,
  InventoryItem,
  PlayerStats,
  ProfessionSkillKey,
  ShieldDef,
  SpellDef,
  WeaponDef,
} from '../types/game';
import {
  BACKPACK_DEFS,
  canDualWieldWeapon,
  canPlaceRectInGrid,
  detectFightingStyle,
  FOOD_QUALITY_META,
  getArmorGridSize,
  getArmorWeight,
  getBackpackDef,
  getCarryCapacity,
  getForgingPixelBudget,
  getItemGridSize,
  getItemWeight,
  getProfessionLevel,
  getShieldWeight,
  getTotalCarriedWeight,
  getWeaponGridSize,
  getWeaponWeight,
  isArmorEquipped,
  isTwoHandedWeapon,
  isWeaponEquipped,
  LEVEL10_SPECIALIZATIONS,
  MOUNTS,
  PackLayoutEntry,
  PROFESSION_META,
  RACES,
  solveBackpackLayout,
} from '../engine/catalog';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { LayeredHeroIcon, PixelCanvasIcon } from './PixelCanvasIcon';

type InspectedTarget =
  | { type: 'weapon'; weapon: WeaponDef; equipped: boolean; equippedOffhand: boolean }
  | { type: 'shield'; shield: ShieldDef; equipped: boolean }
  | { type: 'armor'; armor: ArmorDef; equipped: boolean; equippedRingSlot: 'ring' | 'ring2' | null }
  | { type: 'spell'; spell: SpellDef; equipped: boolean }
  | { type: 'item'; item: InventoryItem };

interface CharacterEquipModalProps {
  character: CharacterSave;
  effectiveStats: {
    maxHp: number;
    defense: number;
    arcana: number;
    stealth: number;
    mountSpeed: number;
    might?: number;
    agility?: number;
    speedBonus?: number;
    carryBonus?: number;
    warmthBonus?: number;
    twoHanded?: boolean;
    dualWielding?: boolean;
  };
  onAllocateSkill: (
    stat: keyof Pick<PlayerStats, 'might' | 'agility' | 'arcana' | 'stealth' | 'defense' | 'forging' | 'gathering'>
  ) => void;
  onChooseSpecialization: (specTitle: string, chosenClass: DetectedClass) => void;
  onEquipWeapon: (id: string) => void;
  onEquipShield: (id: string | null) => void;
  onEquipOffhandWeapon?: (id: string | null) => void;
  onEquipArmor: (slot: ArmorSlot | 'ring2', id: string | null) => void;
  onEquipSpell: (id: string) => void;
  onEquipBackpack?: (backpackId: BackpackId) => void;
  onDropPackEntry?: (kind: 'weapon' | 'shield' | 'armor' | 'item', id: string) => void;
  onUpdateBackpackGrid: (grid: Record<string, { x: number; y: number }>) => void;
  onUseConsumable: (itemId: string) => void;
  onAssignHotbar: (slotIdx: number, slot: HotbarSlot) => void;
  onClose: () => void;
}

function canFitIgnore(
  occ: (string | null)[][],
  cols: number,
  rows: number,
  x: number,
  y: number,
  w: number,
  h: number,
  ignoreKey?: string
): boolean {
  if (x < 0 || y < 0 || x + w > cols || y + h > rows) return false;
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const cell = occ[y + dy][x + dx];
      if (cell !== null && cell !== ignoreKey) return false;
    }
  }
  return true;
}

export function CharacterEquipModal({
  character,
  effectiveStats,
  onAllocateSkill,
  onChooseSpecialization,
  onEquipWeapon,
  onEquipShield,
  onEquipOffhandWeapon,
  onEquipArmor,
  onEquipSpell,
  onEquipBackpack,
  onDropPackEntry,
  onUpdateBackpackGrid,
  onUseConsumable,
  onAssignHotbar,
  onClose,
}: CharacterEquipModalProps) {
  const [activeTab, setActiveTab] = useState<'inventory' | 'skills'>('inventory');
  const [heldKey, setHeldKey] = useState<string | null>(null);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [inspectedKey, setInspectedKey] = useState<string | null>(
    character.equippedWeaponId ? `weapon:${character.equippedWeaponId}` : null
  );

  const race = RACES[character.race] || RACES.human;
  const detectedClass = detectFightingStyle(character.combatStyle);
  const canSpecialize = character.stats.level >= 10 && !character.specializedClass;
  const pixelBudget = getForgingPixelBudget(character.stats.forging);

  const equippedWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId) ?? null;
  const mainIsTwoHanded = isTwoHandedWeapon(equippedWeapon);
  const equippedOffhandWeapon =
    !mainIsTwoHanded && !character.equippedShieldId && character.equippedOffhandWeaponId
      ? character.weapons.find((w) => w.id === character.equippedOffhandWeaponId) ?? null
      : null;
  const equippedShield = !mainIsTwoHanded
    ? character.shields.find((s) => s.id === character.equippedShieldId) ?? null
    : null;
  const equippedHelm = character.armors.find((a) => a.id === character.equippedArmor.helm) ?? null;
  const equippedChest = character.armors.find((a) => a.id === character.equippedArmor.chest) ?? null;
  const equippedLegs = character.armors.find((a) => a.id === character.equippedArmor.legs) ?? null;
  const equippedBoots = character.armors.find((a) => a.id === character.equippedArmor.boots) ?? null;
  const equippedBelt = character.armors.find((a) => a.id === character.equippedArmor.belt) ?? null;
  const equippedRing1 = character.armors.find((a) => a.id === character.equippedArmor.ring) ?? null;
  const equippedRing2 = character.armors.find((a) => a.id === character.equippedArmor.ring2) ?? null;
  const equippedSpell = character.spells.find((sp) => sp.id === character.equippedSpellId) ?? null;

  const activePack = getBackpackDef(character.equippedBackpackId);
  const ownedPacks = character.ownedBackpacks && character.ownedBackpacks.length > 0 ? character.ownedBackpacks : (['satchel'] as BackpackId[]);

  const layout = useMemo(() => solveBackpackLayout(character), [character]);
  const gridCols = layout.cols;
  const gridRows = layout.rows;
  const cellPx = gridCols >= 13 ? 32 : gridCols >= 11 ? 36 : 41;
  const placed = layout.placed;
  const overflow = layout.overflow;
  const occGrid = layout.grid;
  const allPackEntries = useMemo(() => [...placed, ...overflow], [placed, overflow]);

  const totalWeight = useMemo(() => getTotalCarriedWeight(character), [character]);
  const carryCapacity = getCarryCapacity(
    effectiveStats.might ?? character.stats.might,
    character.equippedBackpackId,
    effectiveStats.carryBonus ?? 0
  );
  const overEncumbered = totalWeight > carryCapacity;

  const heldEntry = heldKey ? allPackEntries.find((e) => e.key === heldKey) ?? null : null;

  const commitGridWithCurrent = (overrides: Record<string, { x: number; y: number }>) => {
    const next: Record<string, { x: number; y: number }> = {};
    for (const p of placed) {
      next[p.key] = { x: p.gx, y: p.gy };
    }
    for (const [k, pos] of Object.entries(overrides)) {
      next[k] = pos;
    }
    onUpdateBackpackGrid(next);
  };

  const handleAutoPack = () => {
    const occ: (string | null)[][] = Array.from({ length: gridRows }, () =>
      Array.from({ length: gridCols }, () => null)
    );
    const next: Record<string, { x: number; y: number }> = {};
    const sorted = [...allPackEntries].sort((a, b) => {
      const areaDiff = b.w * b.h - a.w * a.h;
      if (areaDiff !== 0) return areaDiff;
      return a.kind.localeCompare(b.kind);
    });
    for (const entry of sorted) {
      for (let y = 0; y <= gridRows - entry.h; y++) {
        let done = false;
        for (let x = 0; x <= gridCols - entry.w; x++) {
          if (canPlaceRectInGrid(occ, gridCols, gridRows, x, y, entry.w, entry.h)) {
            for (let cy = y; cy < y + entry.h; cy++) {
              for (let cx = x; cx < x + entry.w; cx++) {
                occ[cy][cx] = entry.key;
              }
            }
            next[entry.key] = { x, y };
            done = true;
            break;
          }
        }
        if (done) break;
      }
    }
    setHeldKey(null);
    onUpdateBackpackGrid(next);
  };

  const handlePlaceHeldAt = (tx: number, ty: number) => {
    if (!heldEntry) return;
    if (!canFitIgnore(occGrid, gridCols, gridRows, tx, ty, heldEntry.w, heldEntry.h, heldEntry.key)) return;
    commitGridWithCurrent({ [heldEntry.key]: { x: tx, y: ty } });
    setHeldKey(null);
  };

  const handleClickPaperDollSlot = (slotType: 'weapon' | 'offhand' | ArmorSlot | 'ring2') => {
    if (heldEntry) {
      if (slotType === 'weapon' && heldEntry.kind === 'weapon' && heldEntry.weapon) {
        onEquipWeapon(heldEntry.weapon.id);
        setInspectedKey(heldEntry.key);
        setHeldKey(null);
        return;
      }
      if (slotType === 'offhand') {
        if (mainIsTwoHanded) return;
        if (heldEntry.kind === 'shield' && heldEntry.shield) {
          onEquipShield(heldEntry.shield.id);
          setInspectedKey(heldEntry.key);
          setHeldKey(null);
          return;
        }
        if (heldEntry.kind === 'weapon' && heldEntry.weapon && canDualWieldWeapon(heldEntry.weapon)) {
          onEquipOffhandWeapon?.(heldEntry.weapon.id);
          setInspectedKey(heldEntry.key);
          setHeldKey(null);
          return;
        }
      }
      if (heldEntry.kind === 'armor' && heldEntry.armor) {
        const expectedSlot: ArmorSlot = slotType === 'ring2' ? 'ring' : (slotType as ArmorSlot);
        if (
          (slotType === 'helm' ||
            slotType === 'chest' ||
            slotType === 'legs' ||
            slotType === 'boots' ||
            slotType === 'belt' ||
            slotType === 'ring' ||
            slotType === 'ring2') &&
          heldEntry.armor.slot === expectedSlot
        ) {
          onEquipArmor(slotType, heldEntry.armor.id);
          setInspectedKey(heldEntry.key);
          setHeldKey(null);
          return;
        }
      }
    }

    if (slotType === 'weapon' && equippedWeapon) setInspectedKey(`weapon:${equippedWeapon.id}`);
    else if (slotType === 'offhand') {
      if (equippedShield) setInspectedKey(`shield:${equippedShield.id}`);
      else if (equippedOffhandWeapon) setInspectedKey(`weapon:${equippedOffhandWeapon.id}`);
    } else if (slotType === 'helm' && equippedHelm) setInspectedKey(`armor:${equippedHelm.id}`);
    else if (slotType === 'chest' && equippedChest) setInspectedKey(`armor:${equippedChest.id}`);
    else if (slotType === 'legs' && equippedLegs) setInspectedKey(`armor:${equippedLegs.id}`);
    else if (slotType === 'boots' && equippedBoots) setInspectedKey(`armor:${equippedBoots.id}`);
    else if (slotType === 'belt' && equippedBelt) setInspectedKey(`armor:${equippedBelt.id}`);
    else if (slotType === 'ring' && equippedRing1) setInspectedKey(`armor:${equippedRing1.id}`);
    else if (slotType === 'ring2' && equippedRing2) setInspectedKey(`armor:${equippedRing2.id}`);
  };

  // Resolve inspected target
  const inspectedTarget = useMemo<InspectedTarget | null>(() => {
    if (!inspectedKey) return null;
    if (inspectedKey.startsWith('weapon:')) {
      const id = inspectedKey.slice(7);
      const w = character.weapons.find((x) => x.id === id);
      if (w) {
        return {
          type: 'weapon',
          weapon: w,
          equipped: character.equippedWeaponId === w.id,
          equippedOffhand: character.equippedOffhandWeaponId === w.id,
        };
      }
    }
    if (inspectedKey.startsWith('shield:')) {
      const id = inspectedKey.slice(7);
      const s = character.shields.find((x) => x.id === id);
      if (s) return { type: 'shield', shield: s, equipped: character.equippedShieldId === s.id };
    }
    if (inspectedKey.startsWith('armor:')) {
      const id = inspectedKey.slice(6);
      const a = character.armors.find((x) => x.id === id);
      if (a) {
        const ringSlot =
          character.equippedArmor.ring === a.id
            ? 'ring'
            : character.equippedArmor.ring2 === a.id
              ? 'ring2'
              : null;
        return {
          type: 'armor',
          armor: a,
          equipped: isArmorEquipped(character, a.id),
          equippedRingSlot: ringSlot,
        };
      }
    }
    if (inspectedKey.startsWith('spell:')) {
      const id = inspectedKey.slice(6);
      const sp = character.spells.find((x) => x.id === id);
      if (sp) return { type: 'spell', spell: sp, equipped: character.equippedSpellId === sp.id };
    }
    if (inspectedKey.startsWith('item:')) {
      const id = inspectedKey.slice(5);
      const it = character.inventory.find((x) => x.id === id && x.count > 0);
      if (it) return { type: 'item', item: it };
    }
    return null;
  }, [inspectedKey, character]);

  const skillRows: {
    key: keyof Pick<PlayerStats, 'might' | 'agility' | 'arcana' | 'stealth' | 'defense' | 'forging' | 'gathering'>;
    label: string;
    desc: string;
    value: number;
  }[] = [
    { key: 'might', label: 'Might', desc: 'Melee & bow damage · +5 lbs Carry Cap', value: effectiveStats.might ?? character.stats.might },
    { key: 'agility', label: 'Agility', desc: 'Move speed & attack swiftness', value: effectiveStats.agility ?? character.stats.agility },
    { key: 'arcana', label: 'Arcana', desc: 'Spell damage & mana regen', value: effectiveStats.arcana },
    { key: 'stealth', label: 'Stealth', desc: 'Ambush crit & lower detection', value: effectiveStats.stealth },
    { key: 'defense', label: 'Defense', desc: 'Damage mitigation & poise', value: effectiveStats.defense },
    {
      key: 'forging',
      label: 'Forging',
      desc: `Pixel budget (${pixelBudget}px) & crafted stats`,
      value: character.stats.forging,
    },
    {
      key: 'gathering',
      label: 'Gathering',
      desc: 'Harvest speed, resource yields & rare finds',
      value: character.stats.gathering ?? 2,
    },
  ];

  const renderItemBadgeIcon = (item: InventoryItem, size = 32) => {
    const sprite = ITEM_SPRITES[item.id];
    if (sprite) {
      return <PixelCanvasIcon grid={sprite} size={size} />;
    }
    if (item.category === 'tool') return <Hammer className="w-4 h-4 text-amber-300" />;
    if (item.category === 'seed' || item.category === 'consumable') return <Wheat className="w-4 h-4 text-emerald-300" />;
    if (item.category === 'structure') return <Package className="w-4 h-4 text-sky-300" />;
    if (item.id.includes('runestone') || item.id.includes('arcane')) return <Sparkles className="w-4 h-4 text-purple-300" />;
    if (item.id.includes('ingot') || item.id.includes('ore')) return <Flame className="w-4 h-4 text-orange-300" />;
    return <Package className="w-4 h-4 text-[#b8b3a8]" />;
  };

  const renderPaperSlot = (
    label: string,
    slotType: 'weapon' | 'offhand' | ArmorSlot | 'ring2',
    sprite: string[] | null,
    itemName: string | null,
    subtext: string,
    sizeClass = 'w-16 h-16',
    isCompatibleTarget = false,
    lockedReason?: string | null
  ) => {
    const isInspected =
      (slotType === 'weapon' && equippedWeapon && inspectedKey === `weapon:${equippedWeapon.id}`) ||
      (slotType === 'offhand' &&
        ((equippedShield && inspectedKey === `shield:${equippedShield.id}`) ||
          (equippedOffhandWeapon && inspectedKey === `weapon:${equippedOffhandWeapon.id}`))) ||
      (slotType === 'helm' && equippedHelm && inspectedKey === `armor:${equippedHelm.id}`) ||
      (slotType === 'chest' && equippedChest && inspectedKey === `armor:${equippedChest.id}`) ||
      (slotType === 'legs' && equippedLegs && inspectedKey === `armor:${equippedLegs.id}`) ||
      (slotType === 'boots' && equippedBoots && inspectedKey === `armor:${equippedBoots.id}`) ||
      (slotType === 'belt' && equippedBelt && inspectedKey === `armor:${equippedBelt.id}`) ||
      (slotType === 'ring' && equippedRing1 && inspectedKey === `armor:${equippedRing1.id}`) ||
      (slotType === 'ring2' && equippedRing2 && inspectedKey === `armor:${equippedRing2.id}`);

    return (
      <button
        type="button"
        onClick={() => handleClickPaperDollSlot(slotType)}
        title={lockedReason || (itemName ? `${itemName} (${subtext})` : `${label} — Empty`)}
        className={`relative rounded-lg border flex flex-col items-center justify-center p-1 transition-colors cursor-pointer ${sizeClass} ${
          lockedReason
            ? 'bg-[#0a0b10] border-amber-500/30 opacity-75'
            : isCompatibleTarget
              ? 'bg-emerald-500/20 border-emerald-400 animate-pulse'
              : isInspected
                ? 'bg-amber-500/15 border-amber-400'
                : 'bg-[#0b0d12] border-[#2c3345] hover:border-amber-400/70'
        }`}
      >
        <span className="absolute -top-2 left-1.5 px-1 bg-[#12151e] text-[9px] uppercase tracking-wider text-[#9fa4b5] whitespace-nowrap">
          {label}
        </span>
        {lockedReason ? (
          <div className="flex flex-col items-center gap-0.5 text-center">
            <Lock className="w-3.5 h-3.5 text-amber-400/80" />
            <span className="text-[9px] text-amber-300/90 leading-tight">2H Grip</span>
          </div>
        ) : sprite ? (
          <PixelCanvasIcon grid={sprite} size={30} />
        ) : (
          <span className="text-[10px] text-[#4b5263]">Empty</span>
        )}
      </button>
    );
  };

  const renderEntryVisual = (entry: PackLayoutEntry, iconSize: number) => {
    if (entry.kind === 'weapon' && entry.weapon) return <PixelCanvasIcon grid={entry.weapon.sprite} size={iconSize} />;
    if (entry.kind === 'shield' && entry.shield) return <PixelCanvasIcon grid={entry.shield.sprite} size={iconSize} />;
    if (entry.kind === 'armor' && entry.armor) return <PixelCanvasIcon grid={entry.armor.sprite} size={iconSize} />;
    if (entry.item) return renderItemBadgeIcon(entry.item, Math.min(28, iconSize));
    return <PixelCanvasIcon grid={entry.sprite} size={iconSize} />;
  };

  const hotbarBindSpec = useMemo<HotbarSlot | null>(() => {
    if (!inspectedTarget) return null;
    if (inspectedTarget.type === 'weapon') return { kind: 'weapon', refId: inspectedTarget.weapon.id };
    if (inspectedTarget.type === 'shield') return { kind: 'shield', refId: inspectedTarget.shield.id };
    if (inspectedTarget.type === 'spell') return { kind: 'spell', refId: inspectedTarget.spell.id };
    if (inspectedTarget.type === 'item') return { kind: 'item', itemId: inspectedTarget.item.id };
    return null;
  }, [inspectedTarget]);

  const hoverValid =
    heldEntry && hoverCell
      ? canFitIgnore(occGrid, gridCols, gridRows, hoverCell.x, hoverCell.y, heldEntry.w, heldEntry.h, heldEntry.key)
      : false;

  const weightPct = Math.min(100, Math.round((totalWeight / Math.max(1, carryCapacity)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 flex items-center justify-center p-3 md:p-4"
      onContextMenu={(e) => {
        if (heldKey) {
          e.preventDefault();
          setHeldKey(null);
        }
      }}
    >
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-6xl w-full max-h-[93vh] overflow-y-auto p-4 md:p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded bg-[#090b10] border border-[#343c50] flex items-center justify-center">
              <LayeredHeroIcon character={character} size={40} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">
                {character.name} · {race.name}
              </h2>
              <p className="text-xs text-[#9fa4b5] font-mono-tabular">
                Lv.{character.stats.level} {character.specializedClass || detectedClass} · HP {effectiveStats.maxHp} · Def {effectiveStats.defense}
                {(effectiveStats.warmthBonus ?? 0) > 0 ? ` · Cold +${effectiveStats.warmthBonus}` : ''} · <CoinAmount copper={character.gold} />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#0b0d12] rounded-lg border border-[#242938]">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  activeTab === 'inventory'
                    ? 'bg-[#23293a] text-amber-300'
                    : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                <Backpack className="w-3.5 h-3.5" />
                Pack &amp; Equipment
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('skills')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  activeTab === 'skills'
                    ? 'bg-[#23293a] text-amber-300'
                    : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                Skills &amp; Class
                {character.stats.skillPoints > 0 && (
                  <span className="font-mono-tabular text-amber-400">({character.stats.skillPoints})</span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {activeTab === 'inventory' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT: Paper-Doll Knight Equipment & Encumbrance */}
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#f5efe4] uppercase tracking-wider">
                    Equipped Paper Doll
                  </span>
                  <span className="text-[11px] text-[#8d93a6]">
                    {heldEntry ? 'Click matching slot to equip' : 'Click slot to inspect'}
                  </span>
                </div>

                {/* Classic RPG Silhouette Grid + Live Armored Paper-Doll Preview */}
                <div className="relative bg-[#090b10] border border-[#222838] rounded-lg p-3.5 flex flex-col items-center gap-2.5">
                  {/* Top: Helm + Armored Hero Paper-Doll Preview */}
                  <div className="flex items-center justify-center gap-3">
                    {renderPaperSlot(
                      'Helm',
                      'helm',
                      equippedHelm?.sprite ?? null,
                      equippedHelm?.name ?? null,
                      equippedHelm ? `+${equippedHelm.defense} Def` : 'None',
                      'w-14 h-14',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'helm'
                    )}
                    <div
                      title="Live Equipped Paper-Doll Preview"
                      className="w-16 h-16 rounded-lg bg-[#0d1018] border border-[#2a3142] flex items-center justify-center"
                    >
                      <LayeredHeroIcon character={character} size={52} />
                    </div>
                  </div>

                  {/* Middle Row: Main Hand | Chest | Offhand (Shield or Dual-Wield) */}
                  <div className="flex items-center justify-center gap-2.5">
                    {renderPaperSlot(
                      'Main Hand',
                      'weapon',
                      equippedWeapon?.sprite ?? null,
                      equippedWeapon?.name ?? null,
                      equippedWeapon ? `${equippedWeapon.damage} DMG${mainIsTwoHanded ? ' · 2H' : ''}` : 'None',
                      'w-16 h-16',
                      heldEntry?.kind === 'weapon'
                    )}

                    {renderPaperSlot(
                      'Chest',
                      'chest',
                      equippedChest?.sprite ?? null,
                      equippedChest?.name ?? null,
                      equippedChest ? `+${equippedChest.defense} Def` : 'None',
                      'w-16 h-16',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'chest'
                    )}

                    {renderPaperSlot(
                      equippedOffhandWeapon ? 'Dual Offhand' : 'Offhand',
                      'offhand',
                      equippedShield?.sprite ?? equippedOffhandWeapon?.sprite ?? null,
                      equippedShield?.name ?? equippedOffhandWeapon?.name ?? null,
                      equippedShield
                        ? `${Math.round(equippedShield.blockMitigation * 100)}% Block`
                        : equippedOffhandWeapon
                          ? `${equippedOffhandWeapon.damage} DMG Dual`
                          : 'Shield / 1H Weapon',
                      'w-16 h-16',
                      !mainIsTwoHanded &&
                        (heldEntry?.kind === 'shield' ||
                          (heldEntry?.kind === 'weapon' && canDualWieldWeapon(heldEntry.weapon))),
                      mainIsTwoHanded ? 'Blocked: 2-Handed weapon equipped' : null
                    )}
                  </div>

                  {/* Waist & Hands Row: Ring I | Belt | Ring II */}
                  <div className="flex items-center justify-center gap-2.5">
                    {renderPaperSlot(
                      'Ring I',
                      'ring',
                      equippedRing1?.sprite ?? null,
                      equippedRing1?.name ?? null,
                      equippedRing1 ? `+${equippedRing1.defense} Def` : 'None',
                      'w-14 h-12',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'ring'
                    )}
                    {renderPaperSlot(
                      'Belt',
                      'belt',
                      equippedBelt?.sprite ?? null,
                      equippedBelt?.name ?? null,
                      equippedBelt ? `+${equippedBelt.carryBonus ?? 0} lbs` : 'None',
                      'w-16 h-12',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'belt'
                    )}
                    {renderPaperSlot(
                      'Ring II',
                      'ring2',
                      equippedRing2?.sprite ?? null,
                      equippedRing2?.name ?? null,
                      equippedRing2 ? `+${equippedRing2.defense} Def` : 'None',
                      'w-14 h-12',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'ring'
                    )}
                  </div>

                  {/* Lower Body Row: Greaves | Boots */}
                  <div className="flex items-center justify-center gap-2.5">
                    {renderPaperSlot(
                      'Greaves',
                      'legs',
                      equippedLegs?.sprite ?? null,
                      equippedLegs?.name ?? null,
                      equippedLegs ? `+${equippedLegs.defense} Def` : 'None',
                      'w-16 h-14',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'legs'
                    )}
                    {renderPaperSlot(
                      'Boots',
                      'boots',
                      equippedBoots?.sprite ?? null,
                      equippedBoots?.name ?? null,
                      equippedBoots ? `+${equippedBoots.speedBonus ?? 0} Spd` : 'None',
                      'w-16 h-14',
                      heldEntry?.kind === 'armor' && heldEntry.armor?.slot === 'boots'
                    )}
                  </div>

                  {(equippedOffhandWeapon || mainIsTwoHanded) && (
                    <div className="text-[10px] font-mono-tabular text-amber-300/90 text-center">
                      {equippedOffhandWeapon
                        ? 'Dual Wield Active: +25% Attack Speed · +45% Offhand Strike'
                        : 'Two-Handed Grip Active: Heavy Strike (Shield/Offhand locked)'}
                    </div>
                  )}
                </div>

                {/* Encumbrance / Weight Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className="inline-flex items-center gap-1.5 text-[#b8b3a8]">
                      <Scale className="w-3.5 h-3.5 text-amber-400" />
                      Carry Weight
                    </span>
                    <span className={overEncumbered ? 'text-red-400 font-semibold' : 'text-[#f5efe4]'}>
                      {totalWeight} / {carryCapacity} lbs
                    </span>
                  </div>
                  <div className="h-2 bg-[#141824] rounded-full overflow-hidden border border-[#242a3a]">
                    <div
                      className={`h-full transition-all ${
                        overEncumbered ? 'bg-red-500' : weightPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${weightPct}%` }}
                    />
                  </div>
                  {overEncumbered && (
                    <div className="flex items-start gap-1.5 rounded bg-red-950/50 border border-red-700/50 px-2.5 py-1.5 text-[11px] text-red-300">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                      <span>
                        Overencumbered! Movement is slowed &amp; dash disabled. Drop heavy cargo, increase Might, or buy a larger pack.
                      </span>
                    </div>
                  )}
                </div>

                {/* Equipped Backpack Selector */}
                <div className="pt-2 border-t border-[#1e2330] space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#e5e1d8] inline-flex items-center gap-1.5">
                      <Backpack className="w-3.5 h-3.5 text-amber-400" />
                      {activePack.name}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                      {activePack.cols}×{activePack.rows} · +{activePack.carryBonus} lbs
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ownedPacks.map((bpId) => {
                      const def = BACKPACK_DEFS[bpId];
                      if (!def) return null;
                      const isEquipped = activePack.id === bpId;
                      const fitsInPack =
                        isEquipped ||
                        solveBackpackLayout({ ...character, equippedBackpackId: bpId }).overflow.length === 0;
                      return (
                        <button
                          key={bpId}
                          type="button"
                          disabled={isEquipped || !fitsInPack || !onEquipBackpack}
                          onClick={() => onEquipBackpack?.(bpId)}
                          title={
                            isEquipped
                              ? 'Currently equipped'
                              : !fitsInPack
                                ? 'Pack too small for current carried items'
                                : `${def.name} (${def.cols}×${def.rows}, +${def.carryBonus} lbs)`
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] ${
                            isEquipped
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-semibold'
                              : fitsInPack
                                ? 'bg-[#121620] border-[#293044] hover:border-amber-400 text-[#d4cfc4] cursor-pointer'
                                : 'bg-[#0e1118] border-[#1f2433] text-[#5e657a] cursor-not-allowed'
                          }`}
                        >
                          <PixelCanvasIcon grid={ITEM_SPRITES[bpId] || ITEM_SPRITES.satchel} size={14} />
                          <span>{def.cols}×{def.rows}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-[#8d93a6]">
                    Buy larger packs from Village Merchants or Elders to expand slots &amp; carry weight.
                  </p>
                </div>
              </div>

              {/* Active Spell Grimoire & Mount Status */}
              <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#f5efe4] inline-flex items-center gap-1.5">
                    <Wand2 className="w-3.5 h-3.5 text-purple-400" />
                    Attuned Spell (Press R)
                  </span>
                  <span className="text-[11px] font-mono-tabular text-purple-300">
                    {equippedSpell ? `${equippedSpell.damage} DMG` : 'None'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {character.spells.map((sp) => {
                    const active = sp.id === character.equippedSpellId;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          onEquipSpell(sp.id);
                          setInspectedKey(`spell:${sp.id}`);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-xs cursor-pointer ${
                          active
                            ? 'bg-purple-500/20 border-purple-400 text-purple-100'
                            : 'bg-[#121620] border-[#262d3f] text-[#b8b3a8] hover:border-purple-400/60'
                        }`}
                      >
                        <PixelCanvasIcon grid={sp.sprite} size={18} />
                        <span className="truncate max-w-[110px]">{sp.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#1e2330] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#9fa4b5]">Active Mount</span>
                    <span className="text-amber-300 font-semibold">
                      {MOUNTS[character.activeMount]?.name ?? 'On Foot'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8d93a6]">
                    {character.activeMount !== 'none'
                      ? 'Riding in world (+Speed & +Def · Stealth disabled). Press V to dismount & hitch.'
                      : 'Mounts stay stationed in the world. Buy steeds from Stablemaster Bran or Ostler Mara, then mount nearby (V/E).'}
                  </p>
                </div>
              </div>
            </div>

            {/* CENTER: Dynamic Spatial Grid Backpack (Dungeon Siege II style, No Overflow) */}
            <div className="lg:col-span-5 bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#f5efe4]">
                    {activePack.name} ({gridCols}×{gridRows})
                  </div>
                  <div className="text-[11px] text-[#9fa4b5]">
                    {heldEntry
                      ? `Moving ${heldEntry.name} (${heldEntry.w}×${heldEntry.h}) — click green cells or right-click to cancel`
                      : 'Click an item to arrange or inspect. Strict capacity — no overflow.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAutoPack}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1a2030] hover:bg-[#252d42] border border-[#30384e] text-xs font-medium text-[#e5e1d8] shrink-0 cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
                  Auto-Pack
                </button>
              </div>

              {/* Dynamic Spatial Canvas Container */}
              <div className="overflow-x-auto pb-1">
                <div
                  className="relative mx-auto bg-[#07090e] border-2 border-[#2a3142] rounded select-none"
                  style={{
                    width: gridCols * cellPx,
                    height: gridRows * cellPx,
                  }}
                  onMouseLeave={() => setHoverCell(null)}
                >
                  {/* Grid Background Cells */}
                  {Array.from({ length: gridRows }).map((_, gy) =>
                    Array.from({ length: gridCols }).map((__, gx) => {
                      const inHoverFootprint =
                        heldEntry &&
                        hoverCell &&
                        gx >= hoverCell.x &&
                        gx < hoverCell.x + heldEntry.w &&
                        gy >= hoverCell.y &&
                        gy < hoverCell.y + heldEntry.h;

                      return (
                        <div
                          key={`${gx}_${gy}`}
                          onMouseEnter={() => setHoverCell({ x: gx, y: gy })}
                          onClick={() => {
                            if (heldEntry) handlePlaceHeldAt(gx, gy);
                          }}
                          style={{
                            left: gx * cellPx,
                            top: gy * cellPx,
                            width: cellPx,
                            height: cellPx,
                          }}
                          className={`absolute border border-[#1a2030] transition-colors ${
                            inHoverFootprint
                              ? hoverValid
                                ? 'bg-emerald-500/25 border-emerald-400/70'
                                : 'bg-red-500/25 border-red-400/70'
                              : 'hover:bg-white/[0.03]'
                          }`}
                        />
                      );
                    })
                  )}

                  {/* Placed Spatial Items */}
                  {placed.map((entry) => {
                    const isHeld = heldKey === entry.key;
                    const isSelected = inspectedKey === entry.key;
                    const iconSz = Math.min(entry.w, entry.h) * cellPx - 10;

                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onMouseEnter={() => {
                          if (heldEntry) setHoverCell({ x: entry.gx, y: entry.gy });
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectedKey(entry.key);
                          if (heldKey === entry.key) {
                            setHeldKey(null);
                          } else if (heldEntry) {
                            handlePlaceHeldAt(entry.gx, entry.gy);
                          } else {
                            setHeldKey(entry.key);
                          }
                        }}
                        title={`${entry.name} (${entry.w}×${entry.h} · ${entry.weight} lbs)`}
                        style={{
                          left: entry.gx * cellPx + 2,
                          top: entry.gy * cellPx + 2,
                          width: entry.w * cellPx - 4,
                          height: entry.h * cellPx - 4,
                        }}
                        className={`absolute rounded flex flex-col items-center justify-center p-1 transition-all cursor-pointer ${
                          isHeld
                            ? 'bg-amber-500/30 border-2 border-amber-300 z-20 scale-[1.03]'
                            : isSelected
                              ? 'bg-[#1f2638] border border-amber-400 z-10'
                              : 'bg-[#131824]/95 border border-[#2d3549] hover:border-amber-400/70'
                        }`}
                      >
                        {renderEntryVisual(entry, Math.min(48, Math.max(18, iconSz)))}
                        {entry.kind === 'item' && entry.item ? (
                          <span className="text-[9px] leading-tight text-[#d4cfc4] truncate max-w-full px-0.5 mt-0.5">
                            {entry.item.name.split(' ')[0]}
                          </span>
                        ) : (
                          <span className="text-[9px] leading-tight text-[#b8b3a8] truncate max-w-full px-0.5 mt-0.5">
                            {entry.name.split(' ')[0]}
                          </span>
                        )}
                        {entry.kind === 'item' && entry.item && entry.item.count > 1 && (
                          <span className="absolute bottom-0.5 right-1 text-[10px] font-mono-tabular font-bold text-amber-300 drop-shadow">
                            {entry.item.count}
                          </span>
                        )}
                        {entry.kind === 'item' && entry.item?.perishDays && (
                          <div
                            title={`Freshness: ${Math.round(entry.item.freshness ?? 100)}%`}
                            className="absolute bottom-0.5 left-1 right-1 h-0.5 bg-[#090b10] rounded-full overflow-hidden"
                          >
                            <div
                              className={
                                (entry.item.freshness ?? 100) >= 60
                                  ? 'h-full bg-emerald-400'
                                  : (entry.item.freshness ?? 100) >= 25
                                    ? 'h-full bg-amber-400'
                                    : 'h-full bg-red-500'
                              }
                              style={{ width: `${Math.max(4, Math.min(100, entry.item.freshness ?? 100))}%` }}
                            />
                          </div>
                        )}
                        {entry.kind !== 'item' &&
                          ((entry.kind === 'weapon' && (entry.weapon?.temperLevel ?? 0) > 0) ||
                            (entry.kind === 'shield' && (entry.shield?.temperLevel ?? 0) > 0) ||
                            (entry.kind === 'armor' && (entry.armor?.temperLevel ?? 0) > 0)) && (
                            <span className="absolute top-0.5 right-1 text-[9px] font-mono-tabular font-bold text-amber-300">
                              +
                              {entry.kind === 'weapon'
                                ? entry.weapon?.temperLevel
                                : entry.kind === 'shield'
                                  ? entry.shield?.temperLevel
                                  : entry.armor?.temperLevel}
                            </span>
                          )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Legacy Unpacked Items warning (only shown if an older save exceeded bounds) */}
              {overflow.length > 0 && (
                <div className="border-t border-red-900/50 pt-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-red-300">
                    Unpacked Legacy Items ({overflow.length}) — Drop or buy a larger pack to clear
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {overflow.map((entry) => (
                      <div
                        key={entry.key}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded border bg-red-950/30 border-red-800/60 text-xs text-[#e5e1d8]"
                      >
                        <button
                          type="button"
                          onClick={() => setInspectedKey(entry.key)}
                          className="inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {renderEntryVisual(entry, 16)}
                          <span>{entry.name}</span>
                          {entry.kind === 'item' && entry.item && (
                            <span className="font-mono-tabular text-amber-300">x{entry.item.count}</span>
                          )}
                        </button>
                        {onDropPackEntry && (
                          <button
                            type="button"
                            onClick={() => {
                              onDropPackEntry(entry.kind, entry.id);
                              if (inspectedKey === entry.key) setInspectedKey(null);
                            }}
                            title="Drop on ground"
                            className="p-0.5 rounded hover:bg-red-900/60 text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Detailed RPG Item Inspector */}
            <div className="lg:col-span-3 bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 space-y-3">
              <div className="text-xs font-semibold text-[#9fa4b5] uppercase tracking-wider">
                Item Inspector
              </div>

              {!inspectedTarget ? (
                <div className="text-xs text-[#7d8499] py-8 text-center">
                  Select any equipped gear or backpack item to inspect stats, weight, and actions.
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Identity Header */}
                  <div className="flex items-center gap-3 pb-2.5 border-b border-[#1f2534]">
                    <div className="w-12 h-12 rounded bg-[#141824] border border-[#2d3548] flex items-center justify-center shrink-0">
                      {inspectedTarget.type === 'weapon' && (
                        <PixelCanvasIcon grid={inspectedTarget.weapon.sprite} size={38} />
                      )}
                      {inspectedTarget.type === 'shield' && (
                        <PixelCanvasIcon grid={inspectedTarget.shield.sprite} size={38} />
                      )}
                      {inspectedTarget.type === 'armor' && (
                        <PixelCanvasIcon grid={inspectedTarget.armor.sprite} size={38} />
                      )}
                      {inspectedTarget.type === 'spell' && (
                        <PixelCanvasIcon grid={inspectedTarget.spell.sprite} size={38} />
                      )}
                      {inspectedTarget.type === 'item' && renderItemBadgeIcon(inspectedTarget.item)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#f5efe4] leading-snug">
                        {inspectedTarget.type === 'weapon' && inspectedTarget.weapon.name}
                        {inspectedTarget.type === 'shield' && inspectedTarget.shield.name}
                        {inspectedTarget.type === 'armor' && inspectedTarget.armor.name}
                        {inspectedTarget.type === 'spell' && inspectedTarget.spell.name}
                        {inspectedTarget.type === 'item' && inspectedTarget.item.name}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-amber-300 mt-0.5">
                        {inspectedTarget.type === 'weapon' &&
                          `${inspectedTarget.weapon.material} ${inspectedTarget.weapon.kind} · ${
                            isTwoHandedWeapon(inspectedTarget.weapon) ? '2-Handed' : '1-Handed'
                          }${
                            inspectedTarget.equippedOffhand ? ' (Offhand)' : ''
                          }${
                            (inspectedTarget.weapon.temperLevel ?? 0) > 0
                              ? ` · +${inspectedTarget.weapon.temperLevel} Hardened`
                              : ''
                          }`}
                        {inspectedTarget.type === 'shield' &&
                          `${inspectedTarget.shield.material} shield${
                            (inspectedTarget.shield.temperLevel ?? 0) > 0
                              ? ` · +${inspectedTarget.shield.temperLevel} Hardened`
                              : ''
                          }`}
                        {inspectedTarget.type === 'armor' &&
                          `${inspectedTarget.armor.material} ${inspectedTarget.armor.slot}${
                            inspectedTarget.equippedRingSlot
                              ? ` (${inspectedTarget.equippedRingSlot === 'ring' ? 'Ring I' : 'Ring II'})`
                              : ''
                          }${
                            (inspectedTarget.armor.temperLevel ?? 0) > 0
                              ? ` · +${inspectedTarget.armor.temperLevel} Hardened`
                              : ''
                          }`}
                        {inspectedTarget.type === 'spell' &&
                          `${inspectedTarget.spell.element} · ${inspectedTarget.spell.delivery}`}
                        {inspectedTarget.type === 'item' &&
                          `${inspectedTarget.item.category} · Stack x${inspectedTarget.item.count}`}
                      </div>
                    </div>
                  </div>

                  {/* Stats Block */}
                  <div className="bg-[#121620] border border-[#23293a] rounded p-2.5 text-xs font-mono-tabular space-y-1.5">
                    {inspectedTarget.type === 'weapon' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Damage</span>
                          <span className="text-[#f5efe4]">{inspectedTarget.weapon.damage}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Speed · Reach</span>
                          <span className="text-[#f5efe4]">
                            {inspectedTarget.weapon.speed}/s · {inspectedTarget.weapon.range}px
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Stealth Crit</span>
                          <span className="text-amber-300">{inspectedTarget.weapon.critMultiplier}x</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Size · Weight</span>
                          <span className="text-[#d4cfc4]">
                            {getWeaponGridSize(inspectedTarget.weapon.kind, isTwoHandedWeapon(inspectedTarget.weapon)).w}×
                            {getWeaponGridSize(inspectedTarget.weapon.kind, isTwoHandedWeapon(inspectedTarget.weapon)).h} ·{' '}
                            {getWeaponWeight(inspectedTarget.weapon)} lbs
                          </span>
                        </div>
                        {isTwoHandedWeapon(inspectedTarget.weapon) && (
                          <div className="pt-1 border-t border-[#1e2433] text-amber-300/90 text-[11px] font-sans">
                            Two-Handed: Cannot equip shields or dual-wield offhand weapons.
                          </div>
                        )}
                        {inspectedTarget.weapon.uniqueEffect && (
                          <div className="pt-1 border-t border-[#1e2433] text-amber-300 text-[11px] font-sans">
                            {inspectedTarget.weapon.uniqueEffect}
                          </div>
                        )}
                      </>
                    )}

                    {inspectedTarget.type === 'shield' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Block Mitigation</span>
                          <span className="text-[#f5efe4]">
                            {Math.round(inspectedTarget.shield.blockMitigation * 100)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Armor Bonus</span>
                          <span className="text-[#f5efe4]">+{inspectedTarget.shield.armorBonus} Def</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Size · Weight</span>
                          <span className="text-[#d4cfc4]">
                            2×2 · {getShieldWeight(inspectedTarget.shield)} lbs
                          </span>
                        </div>
                      </>
                    )}

                    {inspectedTarget.type === 'armor' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Defense</span>
                          <span className="text-[#f5efe4]">+{inspectedTarget.armor.defense}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Max HP Bonus</span>
                          <span className="text-emerald-300">+{inspectedTarget.armor.hpBonus}</span>
                        </div>
                        {((inspectedTarget.armor.speedBonus ?? 0) > 0 ||
                          (inspectedTarget.armor.carryBonus ?? 0) > 0 ||
                          (inspectedTarget.armor.warmthBonus ?? 0) > 0 ||
                          (inspectedTarget.armor.mightBonus ?? 0) > 0 ||
                          (inspectedTarget.armor.agilityBonus ?? 0) > 0 ||
                          inspectedTarget.armor.arcanaBonus > 0 ||
                          inspectedTarget.armor.stealthBonus > 0) && (
                          <div className="flex justify-between gap-2">
                            <span className="text-[#9fa4b5] shrink-0">Bonuses</span>
                            <span className="text-amber-300 text-right">
                              {[
                                (inspectedTarget.armor.speedBonus ?? 0) > 0 ? `+${inspectedTarget.armor.speedBonus} Spd` : '',
                                (inspectedTarget.armor.carryBonus ?? 0) > 0 ? `+${inspectedTarget.armor.carryBonus} lbs` : '',
                                (inspectedTarget.armor.warmthBonus ?? 0) > 0 ? `+${inspectedTarget.armor.warmthBonus} Cold` : '',
                                (inspectedTarget.armor.mightBonus ?? 0) > 0 ? `+${inspectedTarget.armor.mightBonus} Might` : '',
                                (inspectedTarget.armor.agilityBonus ?? 0) > 0 ? `+${inspectedTarget.armor.agilityBonus} Agi` : '',
                                inspectedTarget.armor.arcanaBonus > 0 ? `+${inspectedTarget.armor.arcanaBonus} Arcana` : '',
                                inspectedTarget.armor.stealthBonus > 0 ? `+${inspectedTarget.armor.stealthBonus} Stealth` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Size · Weight</span>
                          <span className="text-[#d4cfc4]">
                            {getArmorGridSize(inspectedTarget.armor.slot).w}×
                            {getArmorGridSize(inspectedTarget.armor.slot).h} ·{' '}
                            {getArmorWeight(inspectedTarget.armor)} lbs
                          </span>
                        </div>
                        {inspectedTarget.armor.uniqueEffect && (
                          <div className="pt-1 border-t border-[#1e2433] text-amber-300 text-[11px] font-sans">
                            {inspectedTarget.armor.uniqueEffect}
                          </div>
                        )}
                      </>
                    )}

                    {inspectedTarget.type === 'spell' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Power · Mana</span>
                          <span className="text-purple-300">
                            {inspectedTarget.spell.damage} DMG · {inspectedTarget.spell.manaCost} MP
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Modifiers</span>
                          <span className="text-[#f5efe4]">
                            {inspectedTarget.spell.modifiers.join(', ') || 'None'}
                          </span>
                        </div>
                      </>
                    )}

                    {inspectedTarget.type === 'item' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Pack Footprint</span>
                          <span className="text-[#d4cfc4]">
                            {getItemGridSize(inspectedTarget.item).w}×
                            {getItemGridSize(inspectedTarget.item).h}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#9fa4b5]">Stack Weight</span>
                          <span className="text-[#d4cfc4]">
                            {getItemWeight(inspectedTarget.item)} lbs
                          </span>
                        </div>
                        {inspectedTarget.item.quality && (
                          <div className="flex justify-between items-center">
                            <span className="text-[#9fa4b5]">Quality</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded border ${FOOD_QUALITY_META[inspectedTarget.item.quality].badgeColor}`}
                            >
                              {FOOD_QUALITY_META[inspectedTarget.item.quality].label}
                            </span>
                          </div>
                        )}
                        {inspectedTarget.item.perishDays && (
                          <div className="flex justify-between">
                            <span className="text-[#9fa4b5]">Freshness</span>
                            <span
                              className={
                                (inspectedTarget.item.freshness ?? 100) >= 60
                                  ? 'text-emerald-300'
                                  : (inspectedTarget.item.freshness ?? 100) >= 25
                                    ? 'text-amber-300'
                                    : 'text-red-400'
                              }
                            >
                              {Math.round(inspectedTarget.item.freshness ?? 100)}%
                            </span>
                          </div>
                        )}
                        {inspectedTarget.item.craftHistory && (
                          <div className="pt-1 border-t border-[#1e2433] text-[10px] font-sans text-[#9fa4b5]">
                            Crafted by {inspectedTarget.item.craftHistory.craftedBy} (Lv.
                            {inspectedTarget.item.craftHistory.crafterLevel}) ·{' '}
                            {inspectedTarget.item.craftHistory.originTown}
                            {inspectedTarget.item.craftHistory.craftedDay
                              ? ` · Day ${inspectedTarget.item.craftHistory.craftedDay}`
                              : ''}
                          </div>
                        )}
                        <p className="pt-1 border-t border-[#1e2433] text-[11px] font-sans text-[#b8b3a8]">
                          {inspectedTarget.item.description}
                        </p>
                      </>
                    )}
                    {((inspectedTarget.type === 'weapon' && inspectedTarget.weapon.craftHistory) ||
                      (inspectedTarget.type === 'shield' && inspectedTarget.shield.craftHistory) ||
                      (inspectedTarget.type === 'armor' && inspectedTarget.armor.craftHistory)) && (() => {
                      const hist =
                        inspectedTarget.type === 'weapon'
                          ? inspectedTarget.weapon.craftHistory!
                          : inspectedTarget.type === 'shield'
                            ? inspectedTarget.shield.craftHistory!
                            : inspectedTarget.type === 'armor'
                              ? inspectedTarget.armor.craftHistory!
                              : null;
                      if (!hist) return null;
                      return (
                        <div className="pt-1 border-t border-[#1e2433] text-[10px] font-sans text-[#9fa4b5]">
                          Forged by {hist.craftedBy} (Lv.{hist.crafterLevel}) · {hist.qualityLabel} · {hist.originTown}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Primary Action Buttons */}
                  {inspectedTarget.type === 'weapon' && (
                    <div className="space-y-1.5">
                      {!inspectedTarget.equipped && (
                        <button
                          type="button"
                          onClick={() => {
                            onEquipWeapon(inspectedTarget.weapon.id);
                            setHeldKey(null);
                          }}
                          className="w-full py-2 px-3 rounded bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Sword className="w-3.5 h-3.5" />
                          Equip Main Hand
                        </button>
                      )}
                      {onEquipOffhandWeapon && canDualWieldWeapon(inspectedTarget.weapon) && !inspectedTarget.equipped && (
                        <button
                          type="button"
                          disabled={!inspectedTarget.equippedOffhand && mainIsTwoHanded}
                          onClick={() => {
                            onEquipOffhandWeapon(
                              inspectedTarget.equippedOffhand ? null : inspectedTarget.weapon.id
                            );
                            setHeldKey(null);
                          }}
                          className={`w-full py-2 px-3 rounded font-semibold text-xs inline-flex items-center justify-center gap-1.5 ${
                            inspectedTarget.equippedOffhand
                              ? 'bg-[#1d2333] hover:bg-[#272f45] text-[#e5e1d8] cursor-pointer'
                              : mainIsTwoHanded
                                ? 'bg-[#141720] text-[#5c6378] border border-[#242a3a] cursor-not-allowed'
                                : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                          }`}
                        >
                          <Sword className="w-3.5 h-3.5" />
                          {inspectedTarget.equippedOffhand
                            ? 'Unequip Offhand to Pack'
                            : mainIsTwoHanded
                              ? 'Offhand Locked (2H Main Weapon)'
                              : 'Equip Offhand (Dual Wield)'}
                        </button>
                      )}
                    </div>
                  )}

                  {inspectedTarget.type === 'shield' && (
                    <button
                      type="button"
                      disabled={!inspectedTarget.equipped && mainIsTwoHanded}
                      onClick={() => {
                        onEquipShield(inspectedTarget.equipped ? null : inspectedTarget.shield.id);
                        setHeldKey(null);
                      }}
                      className={`w-full py-2 px-3 rounded font-semibold text-xs inline-flex items-center justify-center gap-1.5 ${
                        inspectedTarget.equipped
                          ? 'bg-[#1d2333] hover:bg-[#272f45] text-[#e5e1d8] cursor-pointer'
                          : mainIsTwoHanded
                            ? 'bg-[#141720] text-[#5c6378] border border-[#242a3a] cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      {inspectedTarget.equipped
                        ? 'Unequip Shield to Pack'
                        : mainIsTwoHanded
                          ? 'Blocked by 2-Handed Weapon'
                          : 'Equip Shield'}
                    </button>
                  )}

                  {inspectedTarget.type === 'armor' && (
                    inspectedTarget.armor.slot === 'ring' ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onEquipArmor(
                              'ring',
                              inspectedTarget.equippedRingSlot === 'ring' ? null : inspectedTarget.armor.id
                            );
                            setHeldKey(null);
                          }}
                          className={`py-2 px-2 rounded font-semibold text-xs cursor-pointer ${
                            inspectedTarget.equippedRingSlot === 'ring'
                              ? 'bg-[#1d2333] hover:bg-[#272f45] text-[#e5e1d8]'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14]'
                          }`}
                        >
                          {inspectedTarget.equippedRingSlot === 'ring' ? 'Remove Ring I' : 'Equip Ring I'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onEquipArmor(
                              'ring2',
                              inspectedTarget.equippedRingSlot === 'ring2' ? null : inspectedTarget.armor.id
                            );
                            setHeldKey(null);
                          }}
                          className={`py-2 px-2 rounded font-semibold text-xs cursor-pointer ${
                            inspectedTarget.equippedRingSlot === 'ring2'
                              ? 'bg-[#1d2333] hover:bg-[#272f45] text-[#e5e1d8]'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14]'
                          }`}
                        >
                          {inspectedTarget.equippedRingSlot === 'ring2' ? 'Remove Ring II' : 'Equip Ring II'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onEquipArmor(
                            inspectedTarget.armor.slot,
                            inspectedTarget.equipped ? null : inspectedTarget.armor.id
                          );
                          setHeldKey(null);
                        }}
                        className={`w-full py-2 px-3 rounded font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          inspectedTarget.equipped
                            ? 'bg-[#1d2333] hover:bg-[#272f45] text-[#e5e1d8]'
                            : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14]'
                        }`}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        {inspectedTarget.equipped ? 'Unequip to Pack' : `Equip ${inspectedTarget.armor.slot}`}
                      </button>
                    )
                  )}

                  {inspectedTarget.type === 'item' &&
                    (inspectedTarget.item.healHp ||
                      inspectedTarget.item.restoreFood ||
                      inspectedTarget.item.restoreStamina ||
                      inspectedTarget.item.restoreMana ||
                      inspectedTarget.item.restoreWarmth ||
                      (inspectedTarget.item.unlocksRecipeIds &&
                        inspectedTarget.item.unlocksRecipeIds.length > 0)) && (
                      <button
                        type="button"
                        onClick={() => onUseConsumable(inspectedTarget.item.id)}
                        className="w-full py-2 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer"
                      >
                        {inspectedTarget.item.unlocksRecipeIds?.length
                          ? `Study ${inspectedTarget.item.name}`
                          : `Use ${inspectedTarget.item.name}`}
                      </button>
                    )}

                  {/* Drop / Salvage Action */}
                  {onDropPackEntry &&
                    (inspectedTarget.type === 'item' ||
                      (inspectedTarget.type === 'weapon' &&
                        !isWeaponEquipped(character, inspectedTarget.weapon.id)) ||
                      (inspectedTarget.type === 'shield' && !inspectedTarget.equipped) ||
                      (inspectedTarget.type === 'armor' &&
                        !isArmorEquipped(character, inspectedTarget.armor.id))) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (inspectedTarget.type === 'item') {
                            onDropPackEntry('item', inspectedTarget.item.id);
                          } else if (inspectedTarget.type === 'weapon') {
                            onDropPackEntry('weapon', inspectedTarget.weapon.id);
                          } else if (inspectedTarget.type === 'shield') {
                            onDropPackEntry('shield', inspectedTarget.shield.id);
                          } else if (inspectedTarget.type === 'armor') {
                            onDropPackEntry('armor', inspectedTarget.armor.id);
                          }
                          setHeldKey(null);
                          setInspectedKey(null);
                        }}
                        className="w-full py-1.5 px-3 rounded bg-[#1a1316] hover:bg-red-950/60 border border-red-900/50 text-red-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {inspectedTarget.type === 'item' ? 'Drop Stack on Ground' : 'Drop / Salvage on Ground'}
                      </button>
                    )}

                  {/* Quick Hotbar 1-9 Binding */}
                  {hotbarBindSpec && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] text-[#9fa4b5]">Assign to Hotbar (1–9)</div>
                      <div className="grid grid-cols-9 gap-1">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onAssignHotbar(idx, hotbarBindSpec)}
                            className="py-1 rounded bg-[#161b28] hover:bg-amber-500 hover:text-[#0d0f14] border border-[#2c3448] text-[11px] font-mono-tabular font-semibold text-[#e5e1d8] cursor-pointer"
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(inspectedTarget.type === 'weapon' ||
                    inspectedTarget.type === 'shield' ||
                    inspectedTarget.type === 'armor') && (
                    <div className="text-[11px] text-[#8d93a6] flex items-center gap-1.5 pt-1">
                      {inspectedTarget.type === 'weapon' && inspectedTarget.weapon.isUnique ? (
                        <>
                          <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                          <span>Unique relic cannot be reshaped or hardened.</span>
                        </>
                      ) : (
                        <span>
                          Equip and use a <span className="text-amber-300">Runic Anvil</span> to reshape or harden up to +5.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: Attributes, Skill Points & Level 10 Specialization */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#f5efe4]">Skill Points</span>
                <span className="text-xs font-mono-tabular text-amber-300 font-semibold">
                  {character.stats.skillPoints} Available
                </span>
              </div>
              <div className="space-y-2">
                {skillRows.map((sk) => (
                  <div
                    key={sk.key}
                    className="flex items-center justify-between gap-2 bg-[#11141d] border border-[#222838] rounded px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#e5e1d8]">{sk.label}</div>
                      <div className="text-[11px] text-[#8d93a6] truncate">{sk.desc}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono-tabular font-bold text-amber-300 w-7 text-right">
                        {sk.value}
                      </span>
                      <button
                        type="button"
                        disabled={character.stats.skillPoints <= 0}
                        onClick={() => onAllocateSkill(sk.key)}
                        className={`p-1 rounded border ${
                          character.stats.skillPoints > 0
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300 hover:bg-amber-500 hover:text-[#0d0f14] cursor-pointer'
                            : 'bg-[#171b26] border-[#252b3b] text-[#4b5263] cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#1f2534] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#f5efe4]">Trade &amp; Craft Mastery</span>
                  <span className="text-[11px] font-mono-tabular text-[#8d93a6]">
                    {(character.discoveredRecipes ?? []).length} recipes known
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(Object.keys(PROFESSION_META) as ProfessionSkillKey[]).map((key) => {
                    const lvl = getProfessionLevel(character, key);
                    const xp = character.professionXp?.[key] ?? 0;
                    const pct = Math.min(100, ((xp % 50) / 50) * 100);
                    return (
                      <div
                        key={key}
                        title={PROFESSION_META[key].desc}
                        className="bg-[#11141d] border border-[#222838] rounded px-2.5 py-2 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#e5e1d8] truncate">
                            {PROFESSION_META[key].label}
                          </span>
                          <span className="font-mono-tabular text-amber-300 font-bold shrink-0">
                            Lv.{lvl}
                          </span>
                        </div>
                        <div className="h-1 bg-[#1a1f2e] rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#f5efe4] inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  Class &amp; Lv.10 Specialization
                </span>
                <span className="text-xs text-emerald-300 font-medium">
                  Detected: {detectedClass}
                </span>
              </div>
              <p className="text-xs text-[#9fa4b5]">
                Combat style tracks your sword hits ({character.combatStyle.bladeHits}), stealth daggers (
                {character.combatStyle.daggerStealthHits}), bow shots ({character.combatStyle.bowShots}), spells (
                {character.combatStyle.spellCasts}), and shield blocks ({character.combatStyle.shieldBlocks}).
              </p>

              {character.specializedClass ? (
                <div className="bg-[#151a26] border border-amber-500/40 rounded p-3 text-xs">
                  <div className="text-amber-300 font-semibold">Ascended: {character.specializedClass}</div>
                  <div className="text-[#9fa4b5] mt-1">
                    {Object.values(LEVEL10_SPECIALIZATIONS).find((s) => s.title === character.specializedClass)?.bonusDesc}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs text-[#b8b3a8]">
                    {canSpecialize
                      ? `Level ${character.stats.level} reached! Choose your specialization:`
                      : `Reach Level 10 (currently Lv.${character.stats.level}) to specialize. Recommended: ${LEVEL10_SPECIALIZATIONS[detectedClass].title}`}
                  </div>
                  <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-1">
                    {(Object.keys(LEVEL10_SPECIALIZATIONS) as DetectedClass[]).map((cls) => {
                      const spec = LEVEL10_SPECIALIZATIONS[cls];
                      const isDetected = cls === detectedClass;
                      return (
                        <button
                          key={cls}
                          type="button"
                          disabled={!canSpecialize}
                          onClick={() => onChooseSpecialization(spec.title, cls)}
                          className={`text-left px-3 py-2 rounded border text-xs transition-colors ${
                            canSpecialize
                              ? isDetected
                                ? 'bg-amber-500/15 border-amber-400 text-[#f5efe4] hover:bg-amber-500/25 cursor-pointer'
                                : 'bg-[#121620] border-[#2a3144] text-[#d4cfc4] hover:border-amber-400 cursor-pointer'
                              : 'bg-[#10131b] border-[#1f2433] text-[#6d7489] cursor-not-allowed'
                          }`}
                        >
                          <div className="font-semibold flex items-center justify-between">
                            <span>{spec.title}</span>
                            <span className="text-[11px] text-amber-300">
                              {isDetected ? 'Matches Style' : cls}
                            </span>
                          </div>
                          <div className="text-[11px] opacity-80">{spec.bonusDesc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

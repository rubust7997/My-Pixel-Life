import { isLanguageStudyItem } from '../engine/languages';
import { isBoatInventoryItemId } from '../engine/strongholdFactions';
import { memo, useEffect, useMemo, useState } from 'react';
import {
  X,
  Search,
  ArrowUpDown,
  LayoutGrid,
  Columns2,
  Sword,
  Shield,
  Trash2,
  Scale,
  Hammer,
  Wheat,
  Package,
  Sparkles,
  Flame,
  Lock,
} from 'lucide-react';
import {
  ArmorDef,
  ArmorSlot,
  BackpackId,
  CharacterSave,
  HotbarSlot,
  InventoryItem,
  RaceId,
  ShieldDef,
  WeaponDef,
} from '../types/game';
import {
  BACKPACK_DEFS,
  canDualWieldWeapon,
  evaluateFoodForRace,
  FOOD_QUALITY_META,
  getArmorWeight,
  getBackpackDef,
  getCarryCapacity,
  getItemWeight,
  getShieldWeight,
  getTotalCarriedWeight,
  getWeaponWeight,
  isArmorEquipped,
  isTwoHandedWeapon,
  isWeaponEquipped,
} from '../engine/catalog';
import { ARMOR_CLASS_META, inferArmorPieceClass } from '../engine/modularForge';
import { SURVIVAL_BUFF_DEFS, TACTICAL_BUFF_ITEM_EFFECTS, TAVERN_BUFF_ITEMS } from '../engine/livingWorld';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { PixelCornerRivets } from './MedievalChrome';

export const HOTBAR_DRAG_MIME = 'application/x-mpl-hotbar';
const BAG_ORDER_MIME = 'application/x-mpl-bag-key';

type BagFilter = 'all' | 'gear' | 'food' | 'materials' | 'build';

interface WowBagEntry {
  key: string;
  kind: 'weapon' | 'shield' | 'armor' | 'item';
  id: string;
  name: string;
  filterGroup: Exclude<BagFilter, 'all'>;
  weight: number;
  count: number;
  qualityTier: 'poor' | 'common' | 'good' | 'excellent' | 'masterwork' | 'unique';
  hotbarSlot: HotbarSlot | null;
  weapon?: WeaponDef;
  shield?: ShieldDef;
  armor?: ArmorDef;
  item?: InventoryItem;
}

export interface BagDescriptor {
  index: number; // 0 = Main Backpack, 1..4 = auxiliary slots
  id: BackpackId | null;
  name: string;
  slotCount: number;
  isMain: boolean;
}

const BAG_SLOT_CAPACITY: Record<BackpackId, number> = {
  satchel: 16,
  leather_pack: 20,
  traveler_rucksack: 24,
  ironbound_pack: 28,
};

const AUX_SLOT_CAPACITY: Record<BackpackId, number> = {
  satchel: 8,
  leather_pack: 10,
  traveler_rucksack: 12,
  ironbound_pack: 16,
};

export function collectUnequippedBagEntries(character: CharacterSave): WowBagEntry[] {
  const entries: WowBagEntry[] = [];

  for (const w of character.weapons) {
    if (isWeaponEquipped(character, w.id)) continue;
    entries.push({
      key: `weapon:${w.id}`,
      kind: 'weapon',
      id: w.id,
      name: w.name,
      filterGroup: 'gear',
      weight: getWeaponWeight(w),
      count: 1,
      qualityTier: w.isUnique
        ? 'unique'
        : w.quality === 'masterwork'
          ? 'masterwork'
          : w.quality === 'fine'
            ? 'good'
            : w.quality === 'crude'
              ? 'poor'
              : 'common',
      hotbarSlot: { kind: 'weapon', refId: w.id },
      weapon: w,
    });
  }

  for (const s of character.shields) {
    if (character.equippedShieldId === s.id) continue;
    entries.push({
      key: `shield:${s.id}`,
      kind: 'shield',
      id: s.id,
      name: s.name,
      filterGroup: 'gear',
      weight: getShieldWeight(s),
      count: 1,
      qualityTier: s.isUnique
        ? 'unique'
        : s.quality === 'masterwork'
          ? 'masterwork'
          : s.quality === 'fine'
            ? 'good'
            : s.quality === 'crude'
              ? 'poor'
              : 'common',
      hotbarSlot: { kind: 'shield', refId: s.id },
      shield: s,
    });
  }

  for (const a of character.armors) {
    if (isArmorEquipped(character, a.id)) continue;
    entries.push({
      key: `armor:${a.id}`,
      kind: 'armor',
      id: a.id,
      name: a.name,
      filterGroup: 'gear',
      weight: getArmorWeight(a),
      count: 1,
      qualityTier: a.isUnique
        ? 'unique'
        : a.quality === 'masterwork'
          ? 'masterwork'
          : a.quality === 'fine'
            ? 'good'
            : a.quality === 'crude'
              ? 'poor'
              : 'common',
      hotbarSlot: null,
      armor: a,
    });
  }

  for (const it of character.inventory) {
    if (it.count <= 0) continue;
    const dietEval = evaluateFoodForRace(character.race, it.id);
    const filterGroup: Exclude<BagFilter, 'all'> =
      it.category === 'consumable' || it.category === 'seed' || (dietEval.allowed && dietEval.isDietaryItem)
        ? 'food'
        : it.category === 'structure'
          ? 'build'
          : it.category === 'tool'
            ? 'gear'
            : 'materials';
    const q = it.quality;
    const qualityTier: WowBagEntry['qualityTier'] =
      q === 'masterwork'
        ? 'masterwork'
        : q === 'excellent'
          ? 'excellent'
          : q === 'good'
            ? 'good'
            : q === 'poor'
              ? 'poor'
              : 'common';
    entries.push({
      key: `item:${it.id}`,
      kind: 'item',
      id: it.id,
      name: it.name,
      filterGroup,
      weight: getItemWeight(it),
      count: it.count,
      qualityTier,
      hotbarSlot: { kind: 'item', itemId: it.id },
      item: it,
    });
  }

  return entries;
}

export function buildBagDescriptors(character: CharacterSave, totalItemCount: number): BagDescriptor[] {
  const mainDef = getBackpackDef(character.equippedBackpackId);
  const owned =
    character.ownedBackpacks && character.ownedBackpacks.length > 0
      ? character.ownedBackpacks
      : (['satchel'] as BackpackId[]);
  const extraOwned = owned.filter((id) => id !== mainDef.id).slice(0, 4);

  const descriptors: BagDescriptor[] = [
    {
      index: 0,
      id: mainDef.id,
      name: mainDef.name,
      slotCount: BAG_SLOT_CAPACITY[mainDef.id] ?? 16,
      isMain: true,
    },
  ];

  for (let i = 0; i < 4; i++) {
    const bpId = extraOwned[i] ?? null;
    if (bpId && BACKPACK_DEFS[bpId]) {
      descriptors.push({
        index: i + 1,
        id: bpId,
        name: BACKPACK_DEFS[bpId].name,
        slotCount: AUX_SLOT_CAPACITY[bpId] ?? 8,
        isMain: false,
      });
    } else {
      descriptors.push({
        index: i + 1,
        id: null,
        name: 'Empty Bag Slot',
        slotCount: 0,
        isMain: false,
      });
    }
  }

  // Ensure all unequipped items always have a visible socket (never hide items)
  const baseTotal = descriptors.reduce((sum, d) => sum + d.slotCount, 0);
  if (totalItemCount > baseTotal) {
    const needed = totalItemCount - baseTotal;
    descriptors[0].slotCount += Math.ceil(needed / 4) * 4;
  }

  return descriptors;
}

const QUALITY_BORDER: Record<WowBagEntry['qualityTier'], string> = {
  poor: 'border-[#4a453e]',
  common: 'border-[#5c4832]',
  good: 'border-[#4c96cc]',
  excellent: 'border-[#9e6be0]',
  masterwork: 'border-[#e0b24c]',
  unique: 'border-[#f08b3e]',
};

const QUALITY_NAME_COLOR: Record<WowBagEntry['qualityTier'], string> = {
  poor: 'text-[#a39c92]',
  common: 'text-[#f5ead4]',
  good: 'text-[#7fd4ff]',
  excellent: 'text-[#cfa6ff]',
  masterwork: 'text-[#f7d56e]',
  unique: 'text-[#ffa95c]',
};

function renderEntryIcon(entry: WowBagEntry, size = 28) {
  if (entry.kind === 'weapon' && entry.weapon) return <PixelCanvasIcon grid={entry.weapon.sprite} size={size} />;
  if (entry.kind === 'shield' && entry.shield) return <PixelCanvasIcon grid={entry.shield.sprite} size={size} />;
  if (entry.kind === 'armor' && entry.armor) return <PixelCanvasIcon grid={entry.armor.sprite} size={size} />;
  if (entry.item) {
    const spr = ITEM_SPRITES[entry.item.id];
    if (spr) return <PixelCanvasIcon grid={spr} size={size} />;
    if (entry.item.category === 'tool') return <Hammer className="w-4 h-4 text-[#f0cf7b]" />;
    if (entry.item.category === 'seed' || entry.item.category === 'consumable')
      return <Wheat className="w-4 h-4 text-[#87d699]" />;
    if (entry.item.category === 'structure') return <Package className="w-4 h-4 text-[#89cff0]" />;
    if (entry.item.id.includes('runestone') || entry.item.id.includes('arcane'))
      return <Sparkles className="w-4 h-4 text-[#c99df2]" />;
    if (entry.item.id.includes('ingot') || entry.item.id.includes('ore'))
      return <Flame className="w-4 h-4 text-[#f09d51]" />;
  }
  return <Package className="w-4 h-4 text-[#bfa989]" />;
}

function isUsableItem(item?: InventoryItem, race: RaceId = 'human'): boolean {
  if (!item) return false;
  if (isBoatInventoryItemId(item.id)) return true;
  if (item.unlocksRecipeIds && item.unlocksRecipeIds.length > 0) return true;
  if (isLanguageStudyItem(item.id)) return true;
  const dietEval = evaluateFoodForRace(race, item.id);
  if (dietEval.allowed) return true;
  return Boolean(
    item.category === 'consumable' &&
      (item.healHp ||
        item.restoreFood ||
        item.restoreStamina ||
        item.restoreMana ||
        item.restoreWarmth)
  );
}

function getUseVerbForItem(item?: InventoryItem, race: RaceId = 'human'): string {
  if (!item) return 'Use';
  if (isBoatInventoryItemId(item.id)) return 'Launch';
  if (item.unlocksRecipeIds?.length || isLanguageStudyItem(item.id)) return 'Study';
  if (race === 'skeleton' && (item.id === 'bone_shard' || item.id === 'shadow_herb' || item.id === 'phoenix_ash')) {
    return 'Mend';
  }
  if (race === 'slime') return 'Absorb';
  if ((race === 'wolf' || race === 'bear' || race === 'orc') && item.id.endsWith('_carcass')) {
    return 'Devour';
  }
  const dietEval = evaluateFoodForRace(race, item.id);
  if (dietEval.allowed && dietEval.isDietaryItem && dietEval.foodDelta > 0) return 'Eat';
  return 'Use';
}

/* =========================== HUD BAG BAR =========================== */

interface WowBagBarProps {
  character: CharacterSave;
  openBagIndices: number[];
  onToggleAllBags: () => void;
  onToggleBag: (bagIndex: number) => void;
}

export const WowBagBar = memo(function WowBagBar({
  character,
  openBagIndices,
  onToggleAllBags,
  onToggleBag,
}: WowBagBarProps) {
  const entries = useMemo(
    () => collectUnequippedBagEntries(character),
    [
      character.inventory,
      character.weapons,
      character.shields,
      character.armors,
      character.equippedWeaponId,
      character.equippedOffhandWeaponId,
      character.equippedShieldId,
      character.equippedArmor,
    ]
  );
  const bags = useMemo(
    () => buildBagDescriptors(character, entries.length),
    [character.ownedBackpacks, character.equippedBackpackId, entries.length]
  );

  const totalSlots = bags.reduce((s, b) => s + b.slotCount, 0);
  const freeSlots = Math.max(0, totalSlots - entries.length);
  const anyOpen = openBagIndices.length > 0;
  const mainBag = bags[0];
  const auxBags = [bags[4], bags[3], bags[2], bags[1]]; // WoW right-to-left layout beside main backpack

  return (
    <div
      className="pointer-events-auto rpg-hud-plate px-2 py-1.5 flex items-center gap-1 relative shrink-0"
      aria-label="Bag Bar"
    >
      <PixelCornerRivets size={7} tone="gold" />

      {/* 4 Auxiliary Bag Sockets (hidden on tiny screens to keep main backpack clean) */}
      <div className="hidden md:flex items-center gap-1">
        {auxBags.map((bag) => {
          const owned = bag.id !== null;
          const isOpen = openBagIndices.includes(bag.index);
          const spr = bag.id ? ITEM_SPRITES[bag.id] || ITEM_SPRITES.satchel : null;
          return (
            <button
              key={bag.index}
              type="button"
              disabled={!owned}
              onClick={() => owned && onToggleBag(bag.index)}
              title={
                owned
                  ? `${bag.name} (${bag.slotCount} slots) — Click to toggle`
                  : 'Empty Bag Slot — Buy extra packs from Village Merchants'
              }
              className={`relative w-9 h-9 flex items-center justify-center transition-colors ${
                owned
                  ? isOpen
                    ? 'rpg-slot-active cursor-pointer'
                    : 'rpg-slot cursor-pointer hover:border-[#c99e56]'
                  : 'bg-[#0b0806]/90 border border-[#32261a] opacity-55 cursor-default'
              }`}
            >
              {owned && spr ? (
                <PixelCanvasIcon grid={spr} size={22} />
              ) : (
                <Lock className="w-3 h-3 text-[#614f3a]" />
              )}
              {owned && (
                <span
                  className="absolute bottom-0 right-0.5 text-[9px] font-mono-tabular text-[#d9c59b] leading-none"
                  style={{ textShadow: '0 1px 0 #000' }}
                >
                  {bag.slotCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Iconic Main Backpack Button (Far Right, WoW-style) */}
      <button
        type="button"
        onClick={onToggleAllBags}
        title={`${mainBag.name} — ${freeSlots} free of ${totalSlots} slots (Press B to toggle bags)`}
        aria-label={`Toggle Bags (${freeSlots} free slots)`}
        className={`relative w-11 h-11 flex items-center justify-center cursor-pointer transition-all ${
          anyOpen ? 'rpg-slot-active' : 'rpg-slot hover:border-[#d6ab5e]'
        }`}
      >
        <PixelCanvasIcon
          grid={(mainBag.id && ITEM_SPRITES[mainBag.id]) || ITEM_SPRITES.satchel}
          size={30}
        />
        <span
          className="absolute top-0.5 left-1 text-[9px] font-mono-tabular font-bold text-[#cbb692] leading-none"
          style={{ textShadow: '0 1px 0 #000' }}
        >
          B
        </span>
        <span
          className={`absolute bottom-0.5 right-1 text-[10px] font-mono-tabular font-bold leading-none ${
            freeSlots === 0 ? 'text-[#f07167]' : freeSlots <= 4 ? 'text-[#f2cf78]' : 'text-[#f5ead4]'
          }`}
          style={{ textShadow: '0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000' }}
        >
          {freeSlots}
        </span>
      </button>
    </div>
  );
});

/* =========================== FLOATING BAG WINDOWS =========================== */

interface WowBagWindowsProps {
  character: CharacterSave;
  might: number;
  carryBonus: number;
  openBagIndices: number[];
  elevated?: boolean; // true when Character sheet is open so bags float cleanly beside it
  onCloseBag: (bagIndex: number) => void;
  onCloseAll: () => void;
  onEquipWeapon: (id: string) => void;
  onEquipOffhandWeapon: (id: string | null) => void;
  onEquipShield: (id: string | null) => void;
  onEquipArmor: (slot: ArmorSlot | 'ring2', id: string | null) => void;
  onUseConsumable: (itemId: string) => void;
  onAssignHotbar: (slotIdx: number, slot: HotbarSlot) => void;
  onDropPackEntry: (kind: 'weapon' | 'shield' | 'armor' | 'item', id: string) => void;
}

export const WowBagWindows = memo(function WowBagWindows({
  character,
  might,
  carryBonus,
  openBagIndices,
  elevated = false,
  onCloseBag,
  onCloseAll,
  onEquipWeapon,
  onEquipOffhandWeapon,
  onEquipShield,
  onEquipArmor,
  onUseConsumable,
  onAssignHotbar,
  onDropPackEntry,
}: WowBagWindowsProps) {
  const [combined, setCombined] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<BagFilter>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoveredEntry, setHoveredEntry] = useState<WowBagEntry | null>(null);
  const [confirmDropKey, setConfirmDropKey] = useState<string | null>(null);
  const [showBindBar, setShowBindBar] = useState(false);

  const storageKey = `mpl_wow_bag_order_${character.id}`;
  const [customOrder, setCustomOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setCustomOrder(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setCustomOrder([]);
    }
  }, [storageKey]);

  const saveOrder = (next: string[]) => {
    setCustomOrder(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const rawEntries = useMemo(
    () => collectUnequippedBagEntries(character),
    [
      character.inventory,
      character.weapons,
      character.shields,
      character.armors,
      character.equippedWeaponId,
      character.equippedOffhandWeaponId,
      character.equippedShieldId,
      character.equippedArmor,
    ]
  );
  const bags = useMemo(
    () => buildBagDescriptors(character, rawEntries.length),
    [character.ownedBackpacks, character.equippedBackpackId, rawEntries.length]
  );
  const ownedBags = useMemo(() => bags.filter((b) => b.id !== null), [bags]);

  // Apply custom slot ordering
  const orderedEntries = useMemo(() => {
    const orderIdx = new Map<string, number>();
    customOrder.forEach((k, i) => orderIdx.set(k, i));
    return [...rawEntries].sort((a, b) => {
      const ia = orderIdx.has(a.key) ? orderIdx.get(a.key)! : 99999;
      const ib = orderIdx.has(b.key) ? orderIdx.get(b.key)! : 99999;
      if (ia !== ib) return ia - ib;
      return 0;
    });
  }, [rawEntries, customOrder]);

  const query = search.trim().toLowerCase();
  const matchesFilter = (e: WowBagEntry) => {
    if (filter !== 'all' && e.filterGroup !== filter) return false;
    if (query && !e.name.toLowerCase().includes(query)) return false;
    return true;
  };

  const selectedEntry = useMemo(
    () => (selectedKey ? orderedEntries.find((e) => e.key === selectedKey) ?? null : null),
    [selectedKey, orderedEntries]
  );

  useEffect(() => {
    if (!selectedEntry) {
      setConfirmDropKey(null);
      setShowBindBar(false);
    }
  }, [selectedEntry]);

  const mainWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId) ?? null;
  const mainIsTwoHanded = isTwoHandedWeapon(mainWeapon);

  const totalSlots = ownedBags.reduce((s, b) => s + b.slotCount, 0);
  const totalWeight = useMemo(
    () => getTotalCarriedWeight(character),
    [character.inventory, character.weapons, character.shields, character.armors]
  );
  const carryCapacity = getCarryCapacity(might, character.equippedBackpackId, carryBonus);
  const overEncumbered = totalWeight > carryCapacity;

  if (openBagIndices.length === 0) return null;

  const handleSort = () => {
    const groupRank: Record<Exclude<BagFilter, 'all'>, number> = {
      gear: 0,
      food: 1,
      materials: 2,
      build: 3,
    };
    const qualRank: Record<WowBagEntry['qualityTier'], number> = {
      unique: 0,
      masterwork: 1,
      excellent: 2,
      good: 3,
      common: 4,
      poor: 5,
    };
    const sorted = [...rawEntries].sort((a, b) => {
      const g = groupRank[a.filterGroup] - groupRank[b.filterGroup];
      if (g !== 0) return g;
      const q = qualRank[a.qualityTier] - qualRank[b.qualityTier];
      if (q !== 0) return q;
      return a.name.localeCompare(b.name);
    });
    saveOrder(sorted.map((e) => e.key));
  };

  const handleSwapOrder = (sourceKey: string, targetKey: string) => {
    if (!sourceKey || !targetKey || sourceKey === targetKey) return;
    const keys = orderedEntries.map((e) => e.key);
    const si = keys.indexOf(sourceKey);
    const ti = keys.indexOf(targetKey);
    if (si === -1 || ti === -1) return;
    const next = [...keys];
    [next[si], next[ti]] = [next[ti], next[si]];
    saveOrder(next);
  };

  const handleQuickAction = (entry: WowBagEntry) => {
    if (entry.kind === 'weapon' && entry.weapon) {
      onEquipWeapon(entry.weapon.id);
      setSelectedKey(null);
      setHoveredEntry(null);
      return;
    }
    if (entry.kind === 'shield' && entry.shield) {
      if (!mainIsTwoHanded) {
        onEquipShield(entry.shield.id);
        setSelectedKey(null);
        setHoveredEntry(null);
      }
      return;
    }
    if (entry.kind === 'armor' && entry.armor) {
      if (entry.armor.slot === 'ring') {
        const targetRing: 'ring' | 'ring2' = !character.equippedArmor.ring
          ? 'ring'
          : !character.equippedArmor.ring2
            ? 'ring2'
            : 'ring';
        onEquipArmor(targetRing, entry.armor.id);
      } else {
        onEquipArmor(entry.armor.slot, entry.armor.id);
      }
      setSelectedKey(null);
      setHoveredEntry(null);
      return;
    }
    if (entry.kind === 'item' && entry.item && isUsableItem(entry.item, character.race)) {
      onUseConsumable(entry.item.id);
      if (entry.item.count <= 1) {
        setSelectedKey(null);
        setHoveredEntry(null);
      }
    }
  };

  const renderSlotButton = (entry: WowBagEntry | null, slotKey: string) => {
    if (!entry) {
      return (
        <div
          key={slotKey}
          className="w-10 h-10 bg-[#0d0a07]/90 border border-[#302418] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
        />
      );
    }

    const dimmed = !matchesFilter(entry);
    const isSelected = selectedKey === entry.key;
    const temper =
      entry.weapon?.temperLevel ?? entry.shield?.temperLevel ?? entry.armor?.temperLevel ?? 0;

    return (
      <button
        key={slotKey}
        type="button"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(BAG_ORDER_MIME, entry.key);
          if (entry.hotbarSlot) {
            e.dataTransfer.setData(HOTBAR_DRAG_MIME, JSON.stringify(entry.hotbarSlot));
          }
          e.dataTransfer.effectAllowed = 'copyMove';
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(BAG_ORDER_MIME)) {
            e.preventDefault();
          }
        }}
        onDrop={(e) => {
          const src = e.dataTransfer.getData(BAG_ORDER_MIME);
          if (src) {
            e.preventDefault();
            handleSwapOrder(src, entry.key);
          }
        }}
        onMouseEnter={() => setHoveredEntry(entry)}
        onMouseLeave={() => setHoveredEntry((cur) => (cur?.key === entry.key ? null : cur))}
        onClick={() => {
          setSelectedKey((cur) => (cur === entry.key ? null : entry.key));
          setConfirmDropKey(null);
          setShowBindBar(false);
        }}
        onDoubleClick={() => handleQuickAction(entry)}
        onContextMenu={(e) => {
          e.preventDefault();
          handleQuickAction(entry);
        }}
        className={`relative w-10 h-10 flex items-center justify-center cursor-pointer transition-all select-none border ${
          isSelected
            ? 'bg-[#332415] border-[#f0cf7b] shadow-[0_0_0_1px_#f0cf7b]'
            : `bg-[#15100c] ${QUALITY_BORDER[entry.qualityTier]} hover:border-[#d6ab5e]`
        } ${dimmed ? 'opacity-20' : 'opacity-100'}`}
      >
        {renderEntryIcon(entry, 28)}
        {entry.kind === 'item' && entry.count > 1 && (
          <span
            className="absolute bottom-0 right-0.5 text-[10px] font-mono-tabular font-bold text-[#f5d482] leading-none"
            style={{ textShadow: '0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000' }}
          >
            {entry.count}
          </span>
        )}
        {temper > 0 && (
          <span
            className="absolute top-0 right-0.5 text-[9px] font-mono-tabular font-bold text-[#f5cf6e] leading-none"
            style={{ textShadow: '0 1px 0 #000' }}
          >
            +{temper}
          </span>
        )}
        {entry.item?.perishDays && (
          <div className="absolute bottom-0.5 left-0.5 right-0.5 h-0.5 bg-black/80 overflow-hidden">
            <div
              className={
                (entry.item.freshness ?? 100) >= 60
                  ? 'h-full bg-[#5ec47a]'
                  : (entry.item.freshness ?? 100) >= 25
                    ? 'h-full bg-[#e6b34c]'
                    : 'h-full bg-[#e05248]'
              }
              style={{ width: `${Math.max(5, Math.min(100, entry.item.freshness ?? 100))}%` }}
            />
          </div>
        )}
      </button>
    );
  };

  // Slice entries across individual bags for split view
  const bagSlices = useMemo(() => {
    const map = new Map<number, (WowBagEntry | null)[]>();
    let cursor = 0;
    for (const bag of ownedBags) {
      const slice: (WowBagEntry | null)[] = [];
      for (let i = 0; i < bag.slotCount; i++) {
        slice.push(orderedEntries[cursor] ?? null);
        cursor++;
      }
      map.set(bag.index, slice);
    }
    return map;
  }, [ownedBags, orderedEntries]);

  const tooltipEntry = useMemo(
    () => (hoveredEntry ? orderedEntries.find((e) => e.key === hoveredEntry.key) ?? null : null),
    [hoveredEntry, orderedEntries]
  );

  return (
    <div
      className={`pointer-events-none fixed bottom-20 right-3 flex items-end gap-2.5 max-w-[calc(100vw-24px)] ${
        elevated ? 'z-[60]' : 'z-40'
      }`}
    >
      {/* Floating WoW-style Tooltip Panel (docked left of bag frame so it never clips off-screen) */}
      {tooltipEntry && (
        <div className="hidden sm:block w-64 rpg-panel p-3 space-y-1.5 text-xs shadow-2xl border-[#8c6d40]">
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rpg-slot flex items-center justify-center shrink-0">
              {renderEntryIcon(tooltipEntry, 24)}
            </div>
            <div className="min-w-0">
              <div className={`font-display text-xs font-bold leading-snug ${QUALITY_NAME_COLOR[tooltipEntry.qualityTier]}`}>
                {tooltipEntry.name}
              </div>
              <div className="text-[10px] font-mono-tabular text-[#bfa989] capitalize">
                {tooltipEntry.weapon &&
                  `${isTwoHandedWeapon(tooltipEntry.weapon) ? '2H' : '1H'} ${tooltipEntry.weapon.kind}${
                    tooltipEntry.weapon.quality ? ` · ${tooltipEntry.weapon.quality}` : ''
                  }`}
                {tooltipEntry.shield &&
                  `Offhand Shield${tooltipEntry.shield.quality ? ` · ${tooltipEntry.shield.quality}` : ''}`}
                {tooltipEntry.armor && (() => {
                  const ac = inferArmorPieceClass(tooltipEntry.armor);
                  return (
                    <>
                      {tooltipEntry.armor.slot} ·{' '}
                      <span className={ARMOR_CLASS_META[ac].color}>{ARMOR_CLASS_META[ac].label}</span>
                    </>
                  );
                })()}
                {tooltipEntry.item &&
                  `${tooltipEntry.item.category} · Stack ×${tooltipEntry.item.count}`}
              </div>
            </div>
          </div>

          <div className="border-t border-[#3b2d1f] pt-1.5 space-y-0.5 text-[11px] font-mono-tabular text-[#dfd3bc]">
            {tooltipEntry.weapon && (
              <>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Damage</span>
                  <span>{tooltipEntry.weapon.damage} DMG ({tooltipEntry.weapon.speed}/s)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Stealth Crit</span>
                  <span className="text-[#f2cf78]">{tooltipEntry.weapon.critMultiplier}x</span>
                </div>
                {tooltipEntry.weapon.maxDurability && (
                  <div className="flex justify-between">
                    <span className="text-[#a89275]">Durability</span>
                    <span>
                      {tooltipEntry.weapon.durability ?? tooltipEntry.weapon.maxDurability}/
                      {tooltipEntry.weapon.maxDurability}
                    </span>
                  </div>
                )}
              </>
            )}
            {tooltipEntry.shield && (
              <>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Block · Def</span>
                  <span>
                    {Math.round(tooltipEntry.shield.blockMitigation * 100)}% · +{tooltipEntry.shield.armorBonus} Def
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Parry Window</span>
                  <span className="text-[#f2cf78]">{tooltipEntry.shield.parryWindow}s</span>
                </div>
              </>
            )}
            {tooltipEntry.armor && (
              <>
                <div className="flex justify-between">
                  <span className="text-[#a89275]">Defense · HP</span>
                  <span>
                    +{tooltipEntry.armor.defense} Def · +{tooltipEntry.armor.hpBonus} HP
                  </span>
                </div>
                {((tooltipEntry.armor.warmthBonus ?? 0) > 0 ||
                  (tooltipEntry.armor.carryBonus ?? 0) > 0 ||
                  tooltipEntry.armor.arcanaBonus > 0 ||
                  tooltipEntry.armor.stealthBonus !== 0) && (
                  <div className="text-[10px] text-[#f2cf78]">
                    {[
                      (tooltipEntry.armor.warmthBonus ?? 0) > 0 ? `+${tooltipEntry.armor.warmthBonus} Cold` : '',
                      (tooltipEntry.armor.carryBonus ?? 0) > 0 ? `+${tooltipEntry.armor.carryBonus} lbs Cap` : '',
                      tooltipEntry.armor.arcanaBonus > 0 ? `+${tooltipEntry.armor.arcanaBonus} Arcana` : '',
                      tooltipEntry.armor.stealthBonus > 0
                        ? `+${tooltipEntry.armor.stealthBonus} Stealth`
                        : tooltipEntry.armor.stealthBonus < 0
                          ? `${tooltipEntry.armor.stealthBonus} Stealth`
                          : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                )}
              </>
            )}
            {tooltipEntry.item && (
              <>
                {(() => {
                  const it = tooltipEntry.item!;
                  const statParts: string[] = [];
                  if (it.healHp) statParts.push(`${it.healHp > 0 ? '+' : ''}${it.healHp} HP`);
                  if (it.restoreFood) statParts.push(`+${it.restoreFood} Food`);
                  if (it.restoreMana) statParts.push(`+${it.restoreMana} Mana`);
                  if (it.restoreStamina) statParts.push(`+${it.restoreStamina} Stam`);
                  if (it.restoreWarmth) statParts.push(`+${it.restoreWarmth} Warmth`);
                  const buffs = TACTICAL_BUFF_ITEM_EFFECTS[it.id];
                  const buffSummary = buffs?.length
                    ? buffs.map((id) => `${SURVIVAL_BUFF_DEFS[id].label}: ${SURVIVAL_BUFF_DEFS[id].summary}`).join(' · ')
                    : TAVERN_BUFF_ITEMS.has(it.id)
                      ? `${SURVIVAL_BUFF_DEFS.tavern_revelry.label}: ${SURVIVAL_BUFF_DEFS.tavern_revelry.summary}`
                      : null;
                  return (
                    <>
                      {statParts.length > 0 && (
                        <div className="text-[10px] text-[#96e3ab]">{statParts.join(' · ')}</div>
                      )}
                      {buffSummary && (
                        <div className="text-[10px] text-[#f2cf78] leading-snug">Buff: {buffSummary}</div>
                      )}
                    </>
                  );
                })()}
                {tooltipEntry.item.quality && (
                  <div className="flex justify-between">
                    <span className="text-[#a89275]">Quality</span>
                    <span className="text-[#f2cf78]">{FOOD_QUALITY_META[tooltipEntry.item.quality].label}</span>
                  </div>
                )}
                {tooltipEntry.item.perishDays && (
                  <div className="flex justify-between">
                    <span className="text-[#a89275]">Freshness</span>
                    <span>{Math.round(tooltipEntry.item.freshness ?? 100)}%</span>
                  </div>
                )}
                {tooltipEntry.item.description && (
                  <p className="font-sans text-[10px] text-[#b39e80] leading-snug pt-0.5">
                    {tooltipEntry.item.description}
                  </p>
                )}
              </>
            )}

            {/* Modular Forged Components Breakdown */}
            {((tooltipEntry.weapon?.components?.length ?? 0) > 0 ||
              (tooltipEntry.shield?.components?.length ?? 0) > 0 ||
              (tooltipEntry.armor?.components?.length ?? 0) > 0) && (
              <div className="border-t border-[#3b2d1f] pt-1 mt-1 space-y-0.5 text-[10px]">
                <div className="text-[#9d8868] uppercase tracking-wider font-display">Components</div>
                {(tooltipEntry.weapon?.components ?? tooltipEntry.shield?.components ?? tooltipEntry.armor?.components ?? []).map(
                  (c) => (
                    <div key={c.slotId} className="flex justify-between gap-2">
                      <span className="text-[#a89275] truncate">{c.slotLabel}</span>
                      <span className="text-[#e6d5b8] shrink-0">
                        {c.materialName.replace(' Ingot', '')} ×{c.count}
                      </span>
                    </div>
                  )
                )}
              </div>
            )}

            <div className="flex justify-between pt-1 border-t border-[#3b2d1f] text-[10px] text-[#9d8868]">
              <span>Weight</span>
              <span>{tooltipEntry.weight} lbs</span>
            </div>
          </div>

          <div className="text-[10px] text-[#86e09c]/90">
            {tooltipEntry.kind === 'item' && tooltipEntry.item
              ? (() => {
                  const usable = isUsableItem(tooltipEntry.item, character.race);
                  if (usable) {
                    const verb = getUseVerbForItem(tooltipEntry.item, character.race);
                    return `Right-click to ${verb.toLowerCase()} · Drag to Hotbar 1–9`;
                  }
                  const refuse = evaluateFoodForRace(character.race, tooltipEntry.item.id).refuseReason;
                  return refuse ?? 'Drag to reorder or bind to Hotbar';
                })()
              : 'Right-click to equip · Drag to Hotbar'}
          </div>
        </div>
      )}

      {/* COMBINED ALL-IN-ONE BAG MODE */}
      {combined ? (
        <div className="pointer-events-auto rpg-panel w-[372px] max-w-full flex flex-col overflow-hidden shadow-2xl">
          <PixelCornerRivets size={10} tone="gold" />

          {/* Header */}
          <div className="rpg-header-band px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <PixelCanvasIcon
                grid={ITEM_SPRITES[character.equippedBackpackId ?? 'satchel'] || ITEM_SPRITES.satchel}
                size={18}
              />
              <span className="font-display text-xs font-bold text-[#f5e7c6] truncate">
                {getBackpackDef(character.equippedBackpackId).name}
              </span>
              <span className="text-[10px] font-mono-tabular text-[#bfa989] shrink-0">
                {rawEntries.length}/{totalSlots}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleSort}
                title="Auto-Sort Bags"
                aria-label="Sort Bags"
                className="rpg-btn w-6 h-6 flex items-center justify-center text-[#f0cf7b] cursor-pointer"
              >
                <ArrowUpDown className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setCombined(false)}
                title="Switch to Individual Bag Frames"
                aria-label="Individual Bags"
                className="rpg-btn w-6 h-6 flex items-center justify-center text-[#cbb692] cursor-pointer"
              >
                <Columns2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onCloseAll}
                title="Close Bags (B)"
                aria-label="Close Bags"
                className="rpg-btn w-6 h-6 flex items-center justify-center text-[#f0d394] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="px-2.5 py-1.5 bg-[#120e0a] border-b border-[#3a2c1d] space-y-1.5">
            <div className="relative">
              <Search className="w-3 h-3 text-[#8c785c] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bags..."
                className="w-full bg-[#0b0806] border border-[#3a2c1d] focus:border-[#b89152] outline-none pl-6 pr-2 py-1 text-[11px] text-[#f5ead4] placeholder:text-[#78664e]"
              />
            </div>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'gear', label: 'Gear' },
                  { id: 'food', label: 'Food' },
                  { id: 'materials', label: 'Mats' },
                  { id: 'build', label: 'Build' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`flex-1 py-0.5 text-[10px] font-medium cursor-pointer border transition-colors ${
                    filter === t.id
                      ? 'bg-[#362617] border-[#b89152] text-[#f5d88f]'
                      : 'bg-[#16110c] border-[#2e2317] text-[#9d8868] hover:text-[#f2e6cf]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* 8-Column Forged-Iron Socket Grid */}
          <div className="p-2.5 bg-[#100c08] max-h-[300px] overflow-y-auto">
            <div className="grid grid-cols-8 gap-1 justify-items-center">
              {Array.from({ length: totalSlots }).map((_, idx) => {
                const entry = orderedEntries[idx] ?? null;
                return renderSlotButton(entry, entry ? entry.key : `empty_${idx}`);
              })}
            </div>
          </div>

          {/* Selected Item Compact Action Strip */}
          {selectedEntry && (
            <div className="px-2.5 py-2 bg-[#1a140e] border-t border-[#4a3925] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-semibold truncate ${QUALITY_NAME_COLOR[selectedEntry.qualityTier]}`}>
                  {selectedEntry.name}
                  {selectedEntry.kind === 'item' && selectedEntry.count > 1 ? ` ×${selectedEntry.count}` : ''}
                </span>
                <span className="text-[10px] font-mono-tabular text-[#a89275] shrink-0">
                  {selectedEntry.weight} lb
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {selectedEntry.kind === 'weapon' && selectedEntry.weapon && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleQuickAction(selectedEntry)}
                      className="rpg-btn-gold px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Sword className="w-3 h-3" /> Equip
                    </button>
                    {canDualWieldWeapon(selectedEntry.weapon) && !mainIsTwoHanded && (
                      <button
                        type="button"
                        onClick={() => {
                          onEquipOffhandWeapon(selectedEntry.weapon!.id);
                          setSelectedKey(null);
                        }}
                        className="rpg-btn px-2 py-1 text-[10px] text-[#89cff0] cursor-pointer whitespace-nowrap"
                      >
                        Offhand
                      </button>
                    )}
                  </>
                )}
                {selectedEntry.kind === 'shield' && selectedEntry.shield && (
                  <button
                    type="button"
                    disabled={mainIsTwoHanded}
                    onClick={() => handleQuickAction(selectedEntry)}
                    className="rpg-btn-gold px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Shield className="w-3 h-3" /> {mainIsTwoHanded ? '2H Locked' : 'Equip'}
                  </button>
                )}
                {selectedEntry.kind === 'armor' && selectedEntry.armor && (
                  selectedEntry.armor.slot === 'ring' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onEquipArmor('ring', selectedEntry.armor!.id);
                          setSelectedKey(null);
                        }}
                        className="rpg-btn-gold px-2 py-1 text-[10px] cursor-pointer whitespace-nowrap"
                      >
                        Ring I
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onEquipArmor('ring2', selectedEntry.armor!.id);
                          setSelectedKey(null);
                        }}
                        className="rpg-btn-gold px-2 py-1 text-[10px] cursor-pointer whitespace-nowrap"
                      >
                        Ring II
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleQuickAction(selectedEntry)}
                      className="rpg-btn-gold px-2 py-1 text-[10px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap capitalize"
                    >
                      <Shield className="w-3 h-3" /> Equip {selectedEntry.armor.slot}
                    </button>
                  )
                )}
                {selectedEntry.kind === 'item' && isUsableItem(selectedEntry.item, character.race) && (
                  <button
                    type="button"
                    onClick={() => handleQuickAction(selectedEntry)}
                    className="rpg-btn-emerald px-2 py-1 text-[10px] cursor-pointer whitespace-nowrap"
                  >
                    {getUseVerbForItem(selectedEntry.item, character.race)}
                  </button>
                )}
                {selectedEntry.hotbarSlot && (
                  <button
                    type="button"
                    onClick={() => setShowBindBar((v) => !v)}
                    className="rpg-btn px-2 py-1 text-[10px] text-[#e6d5b8] cursor-pointer whitespace-nowrap"
                  >
                    Bind 1–9
                  </button>
                )}
                {confirmDropKey === selectedEntry.key ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDropPackEntry(selectedEntry.kind, selectedEntry.id);
                      setSelectedKey(null);
                      setConfirmDropKey(null);
                    }}
                    className="rpg-btn-crimson px-2 py-1 text-[10px] cursor-pointer whitespace-nowrap ml-auto"
                  >
                    Confirm Drop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDropKey(selectedEntry.key)}
                    title="Drop on ground"
                    className="rpg-btn px-2 py-1 text-[10px] text-[#f08b82] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ml-auto"
                  >
                    <Trash2 className="w-3 h-3" /> Drop
                  </button>
                )}
              </div>

              {showBindBar && selectedEntry.hotbarSlot && (
                <div className="grid grid-cols-9 gap-1 pt-1">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onAssignHotbar(idx, selectedEntry.hotbarSlot!);
                        setShowBindBar(false);
                      }}
                      className="rpg-btn py-0.5 text-[10px] font-mono-tabular text-[#f2d896] cursor-pointer"
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer: Coin Purse & Carry Weight */}
          <div className="px-3 py-1.5 bg-[#120e0a] border-t border-[#4a3925] flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
            <CoinAmount copper={character.gold} />
            <span
              className={`inline-flex items-center gap-1 ${
                overEncumbered ? 'text-[#f07167] font-semibold' : 'text-[#bfa989]'
              }`}
            >
              <Scale className="w-3 h-3 text-[#d6ab5e]" />
              {totalWeight}/{carryCapacity} lbs
            </span>
          </div>
        </div>
      ) : (
        /* INDIVIDUAL CLASSIC WOW 4-COLUMN BAG FRAMES */
        <div className="pointer-events-auto flex flex-wrap-reverse items-end justify-end gap-2 max-w-[780px]">
          {ownedBags
            .filter((b) => openBagIndices.includes(b.index))
            .map((bag) => {
              const slice = bagSlices.get(bag.index) ?? [];
              const used = slice.filter(Boolean).length;
              return (
                <div key={bag.index} className="rpg-panel w-[198px] flex flex-col overflow-hidden shadow-2xl">
                  <PixelCornerRivets size={8} tone="gold" />
                  <div className="rpg-header-band px-2.5 py-1.5 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <PixelCanvasIcon
                        grid={(bag.id && ITEM_SPRITES[bag.id]) || ITEM_SPRITES.satchel}
                        size={15}
                      />
                      <span className="font-display text-[11px] font-bold text-[#f5e7c6] truncate">
                        {bag.isMain ? 'Backpack' : bag.name.split(' ')[0]}
                      </span>
                      <span className="text-[9px] font-mono-tabular text-[#bfa989]">
                        {used}/{bag.slotCount}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {bag.isMain && (
                        <button
                          type="button"
                          onClick={() => setCombined(true)}
                          title="Combine All Bags"
                          className="rpg-btn w-5 h-5 flex items-center justify-center text-[#cbb692] cursor-pointer"
                        >
                          <LayoutGrid className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onCloseBag(bag.index)}
                        className="rpg-btn w-5 h-5 flex items-center justify-center text-[#f0d394] cursor-pointer"
                        aria-label={`Close ${bag.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="p-2 bg-[#100c08] max-h-[240px] overflow-y-auto">
                    <div className="grid grid-cols-4 gap-1 justify-items-center">
                      {slice.map((entry, idx) =>
                        renderSlotButton(entry, entry ? entry.key : `bag_${bag.index}_${idx}`)
                      )}
                    </div>
                  </div>
                  {bag.isMain && (
                    <div className="px-2 py-1 bg-[#120e0a] border-t border-[#4a3925] flex items-center justify-between text-[10px] font-mono-tabular">
                      <CoinAmount copper={character.gold} />
                      <span className={overEncumbered ? 'text-[#f07167]' : 'text-[#a89275]'}>
                        {totalWeight}lb
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
});

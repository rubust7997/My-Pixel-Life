import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Flame, Hammer, Palette, CircleDot, Lock, Wrench, FlaskConical, Utensils, Minus, Plus, Recycle, Trash2, Search } from 'lucide-react';
import { CharacterSave, WorkstationKind } from '../types/game';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  CraftingStationId,
  DISCOVERABLE_RECIPE_HINTS,
  getProfessionLevel,
  getRecipeProfessionSkill,
  isArmorEquipped,
  isRecipeDiscovered,
  isWeaponEquipped,
  ITEM_CATALOG,
  PROFESSION_META,
} from '../engine/catalog';
import { getRecipeCraftDurationMs, getStationProcessLabel } from '../engine/craftingTiming';
import { BLUEPRINT_DEFS, computeGearSalvageYield } from '../engine/economy';
import { SURVIVAL_BUFF_DEFS, TACTICAL_BUFF_ITEM_EFFECTS, TAVERN_BUFF_ITEMS } from '../engine/livingWorld';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { StudioEditTarget } from './PixelStudioModal';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

interface WorkstationModalProps {
  kind: WorkstationKind;
  character: CharacterSave;
  onCraftRecipe: (recipeId: string, count?: number) => boolean;
  onHardenEquipped: (kind: 'weapon' | 'shield' | 'armor', id: string) => { ok: boolean; message: string };
  onSalvageGear?: (kind: 'weapon' | 'shield' | 'armor', id: string) => { ok: boolean; message: string };
  onOpenForgeStudio: () => void;
  onOpenModularForge?: (initialCategory?: 'weapon' | 'armor' | 'shield', initialTemplateId?: string) => void;
  onOpenAnvilCustomize: (target: StudioEditTarget) => void;
  onOpenStorage?: () => void;
  canDismantle?: boolean;
  dismantleSalvageText?: string;
  onDismantle?: () => void;
  onClose: () => void;
}

type ModalStationKey = CraftingStationId | 'hearth';

const STATION_META: Record<ModalStationKey, { title: string; desc: string; verb: string }> = {
  campfire: {
    title: 'Campfire',
    desc: 'Select meats, freshwater catches, mushrooms, or herbs from your pack to sear, boil, or simmer.',
    verb: 'Cook',
  },
  hearth: {
    title: 'Sanctuary Hearth',
    desc: 'Select cuts, game, or broth ingredients to cook over the central hearth fire.',
    verb: 'Cook',
  },
  bakery_oven: {
    title: 'Medieval Bakery Oven',
    desc: 'Select milled flour, butter, berries, cheese, or dressed meats to bake loaves, tarts, and meat pies.',
    verb: 'Bake',
  },
  smelter: {
    title: 'Stone Smelter',
    desc: 'Select ore, clay, or alloys to refine into copper, iron, silver, bricks, and runesteel.',
    verb: 'Smelt',
  },
  forge: {
    title: 'Bastion Forge',
    desc: 'Forge custom arms & armor in the studio or select tools, fletching, and fittings to batch-smith.',
    verb: 'Forge',
  },
  anvil: {
    title: 'Runic Anvil',
    desc: 'Select equipped gear to reshape its pixel silhouette or harden its edge with iron and timber.',
    verb: 'Work',
  },
  mill: {
    title: 'Granite Millstone',
    desc: 'Select grain, herbs, bone, antler, or runestones to grind between the rotary millstones.',
    verb: 'Mill',
  },
  carpenter_bench: {
    title: 'Carpenter Sawhorse Bench',
    desc: 'Select timber walls, roofs, bridges, doors, or furnishings to plane and assemble.',
    verb: 'Build',
  },
  mason_bench: {
    title: "Stonemason's Banker Bench",
    desc: 'Select cut stone, kiln bricks, slate, or lime mortar to dress fortified walls, arches, and roofs.',
    verb: 'Dress',
  },
  tanning_vat: {
    title: 'Bark Tanning Vat',
    desc: 'Select raw hides, pelts, and pine resin to tan cured leather and craft cold-weather fur garments.',
    verb: 'Tan',
  },
  loom_bench: {
    title: "Weaver's Loom & Tailor Bench",
    desc: 'Select wool fleece or retted flax to weave cloth, roll linen bandages, and quilt gambesons.',
    verb: 'Weave',
  },
  butcher_block: {
    title: 'Oak Butcher Block',
    desc: 'Select hunted carcasses from your pack to dress prime cuts, hides, pelts, tallow, and trophies.',
    verb: 'Dress',
  },
  smoke_rack: {
    title: 'Timber Smoke Rack',
    desc: 'Select raw meat, game, pork, or fish to slow-smoke over hardwood into lasting rations.',
    verb: 'Smoke',
  },
  drying_rack: {
    title: 'Timber Drying Rack',
    desc: 'Select fish, venison, cuts, or raw hide to sun-dry on timber frames without burning fuel.',
    verb: 'Dry',
  },
  salting_barrel: {
    title: 'Brine Preservation Barrel',
    desc: 'Select meats, fish, cabbage, or milk to pack in brine salt or age into cellar cheese.',
    verb: 'Preserve',
  },
  brewing_vat: {
    title: 'Copper-Banded Brewing Vat',
    desc: 'Malted barley, aromatic hops, woodland berries, and honey ferment here into ale, cider, and mead.',
    verb: 'Brew',
  },
  apiary: {
    title: 'Woven Straw Apiary Skep',
    desc: 'Render golden honeycomb into sealed honey jars and beeswax, or dip smokeless beeswax candles.',
    verb: 'Render',
  },
  apothecary_bench: {
    title: 'Apothecary Herb Bench',
    desc: 'Select wild herbs, roots, and arcane powder to compound salves, tonics, and elixirs.',
    verb: 'Brew',
  },
};

const VALID_STATIONS = new Set<ModalStationKey>(Object.keys(STATION_META) as ModalStationKey[]);

function getCarpenterGroup(rec: CraftingRecipe): 'all' | 'masonry' | 'timber' | 'furniture' {
  const id = rec.outputId;
  if (
    id === 'stone_wall' ||
    id === 'brick_wall' ||
    id === 'stone_roof' ||
    id === 'town_gate' ||
    id === 'watchtower'
  ) {
    return 'masonry';
  }
  if (
    id === 'wood_wall' ||
    id === 'wood_roof' ||
    id === 'wood_floor' ||
    id === 'wood_bridge' ||
    id === 'pen_gate' ||
    id === 'gate_closed' ||
    id === 'door' ||
    id === 'stairs_up'
  ) {
    return 'timber';
  }
  return 'furniture';
}

function getCookingGroup(rec: CraftingRecipe): 'all' | 'roast' | 'stew' | 'remedy' {
  const id = rec.outputId;
  if (id === 'warmth_balm') return 'remedy';
  if (id === 'mutton_stew' || id === 'mushroom_stew' || id === 'garlic_broth' || id === 'grain_pottage') return 'stew';
  return 'roast';
}

function getBakeryGroup(rec: CraftingRecipe): 'all' | 'loaves' | 'pastries' {
  const id = rec.outputId;
  if (id === 'bread' || id === 'garlic_flatbread' || id === 'barley_loaf' || id === 'hardtack') return 'loaves';
  return 'pastries';
}

export function WorkstationModal({
  kind,
  character,
  onCraftRecipe,
  onHardenEquipped,
  onSalvageGear,
  onOpenForgeStudio,
  onOpenModularForge,
  onOpenAnvilCustomize,
  onOpenStorage,
  canDismantle = false,
  dismantleSalvageText,
  onDismantle,
  onClose,
}: WorkstationModalProps) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDismantle, setConfirmDismantle] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [selectedAnvilId, setSelectedAnvilId] = useState<string | null>(null);
  const [salvageMode, setSalvageMode] = useState(false);
  const [selectedSalvageKey, setSelectedSalvageKey] = useState<string | null>(null);
  const [batchQty, setBatchQty] = useState<number>(1);
  const [subFilter, setSubFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [activeTask, setActiveTask] = useState<{
    recipeId: string;
    qty: number;
    displayName: string;
    totalOut: number;
    processLabel: string;
    durationMs: number;
    startedAt: number;
    now: number;
  } | null>(null);

  const activeTaskRef = useRef(activeTask);
  activeTaskRef.current = activeTask;
  const onCraftRecipeRef = useRef(onCraftRecipe);
  onCraftRecipeRef.current = onCraftRecipe;

  useEffect(() => {
    setActiveTask(null);
    setConfirmDismantle(false);
  }, [kind]);

  const activeTaskKey = activeTask ? `${activeTask.recipeId}:${activeTask.startedAt}` : null;
  useEffect(() => {
    if (!activeTaskKey) return;
    let finished = false;
    const id = window.setInterval(() => {
      const task = activeTaskRef.current;
      if (!task || finished) {
        window.clearInterval(id);
        return;
      }
      const now = Date.now();
      if (now - task.startedAt >= task.durationMs) {
        finished = true;
        window.clearInterval(id);
        setActiveTask(null);
        const ok = onCraftRecipeRef.current(task.recipeId, task.qty);
        if (ok) {
          setMsg({
            ok: true,
            text: `Produced ${task.displayName} x${task.totalOut}.`,
          });
          setBatchQty(1);
        } else {
          setMsg({
            ok: false,
            text: 'Check pack space or required ingredients.',
          });
        }
      } else {
        setActiveTask((prev) => (prev ? { ...prev, now } : null));
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [activeTaskKey]);

  const stationKey: ModalStationKey = VALID_STATIONS.has(kind as ModalStationKey)
    ? (kind as ModalStationKey)
    : 'forge';
  const recipeStation: CraftingStationId = stationKey === 'hearth' ? 'campfire' : stationKey;
  const meta = STATION_META[stationKey];

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  const allStationRecipes = useMemo(
    () => CRAFTING_RECIPES.filter((r) => r.station === recipeStation),
    [recipeStation]
  );

  const readyCount = useMemo(
    () =>
      allStationRecipes.filter((rec) => {
        const hasBp = !rec.requiredBlueprint || (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
        const discovered = isRecipeDiscovered(character, rec.id);
        return hasBp && discovered && rec.ingredients.every((ing) => countOf(ing.id) >= ing.count);
      }).length,
    [allStationRecipes, character]
  );

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = allStationRecipes.filter((rec) => {
      if (q) {
        const out = ITEM_CATALOG[rec.outputId];
        const name = (rec.outputArmor?.name ?? out?.name ?? rec.outputId).toLowerCase();
        const desc = (out?.description ?? '').toLowerCase();
        const ingMatch = rec.ingredients.some((ing) =>
          (ITEM_CATALOG[ing.id]?.name ?? ing.id).toLowerCase().includes(q)
        );
        if (!name.includes(q) && !desc.includes(q) && !ingMatch) return false;
      }
      if (subFilter === 'all') return true;
      if (subFilter === 'ready') {
        const hasBp = !rec.requiredBlueprint || (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
        const discovered = isRecipeDiscovered(character, rec.id);
        return hasBp && discovered && rec.ingredients.every((ing) => countOf(ing.id) >= ing.count);
      }
      if (stationKey === 'carpenter_bench') return getCarpenterGroup(rec) === subFilter;
      if (stationKey === 'campfire' || stationKey === 'hearth') return getCookingGroup(rec) === subFilter;
      if (stationKey === 'bakery_oven') return getBakeryGroup(rec) === subFilter;
      return true;
    });

    // Sort ready-to-craft items first so available materials appear immediately
    return [...base].sort((a, b) => {
      const aHasBp = !a.requiredBlueprint || (character.knownBlueprints ?? []).includes(a.requiredBlueprint);
      const bHasBp = !b.requiredBlueprint || (character.knownBlueprints ?? []).includes(b.requiredBlueprint);
      const aDisc = isRecipeDiscovered(character, a.id);
      const bDisc = isRecipeDiscovered(character, b.id);
      const aReady = aHasBp && aDisc && a.ingredients.every((ing) => countOf(ing.id) >= ing.count);
      const bReady = bHasBp && bDisc && b.ingredients.every((ing) => countOf(ing.id) >= ing.count);
      if (aReady !== bReady) return aReady ? -1 : 1;
      if (aDisc !== bDisc) return aDisc ? -1 : 1;
      return 0;
    });
  }, [allStationRecipes, character, stationKey, subFilter, search]);

  const activeRecipe = useMemo(() => {
    if (selectedRecipeId && filteredRecipes.some((r) => r.id === selectedRecipeId)) {
      return filteredRecipes.find((r) => r.id === selectedRecipeId) ?? null;
    }
    return filteredRecipes[0] ?? null;
  }, [filteredRecipes, selectedRecipeId]);

  const equippedGearList = useMemo(() => {
    const list: {
      kind: 'weapon' | 'shield' | 'armor';
      tab: 'weapon' | 'shield' | 'armor';
      id: string;
      name: string;
      statLine: string;
      temperLevel: number;
      isUnique?: boolean;
      sprite: string[];
    }[] = [];
    const equippedWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId);
    const equippedOffhand = character.weapons.find((w) => w.id === character.equippedOffhandWeaponId);
    const equippedShield = character.shields.find((s) => s.id === character.equippedShieldId);
    const equippedArmors = [
      character.armors.find((a) => a.id === character.equippedArmor.helm),
      character.armors.find((a) => a.id === character.equippedArmor.chest),
      character.armors.find((a) => a.id === character.equippedArmor.legs),
      character.armors.find((a) => a.id === character.equippedArmor.boots),
      character.armors.find((a) => a.id === character.equippedArmor.belt),
      character.armors.find((a) => a.id === character.equippedArmor.ring),
      character.armors.find((a) => a.id === character.equippedArmor.ring2),
    ];

    if (equippedWeapon) {
      list.push({
        kind: 'weapon',
        tab: 'weapon',
        id: equippedWeapon.id,
        name: `${equippedWeapon.name} (Main)`,
        statLine: `${equippedWeapon.damage} DMG · ${equippedWeapon.kind}`,
        temperLevel: equippedWeapon.temperLevel ?? 0,
        isUnique: equippedWeapon.isUnique,
        sprite: equippedWeapon.sprite,
      });
    }
    if (equippedOffhand) {
      list.push({
        kind: 'weapon',
        tab: 'weapon',
        id: equippedOffhand.id,
        name: `${equippedOffhand.name} (Offhand)`,
        statLine: `${equippedOffhand.damage} DMG · ${equippedOffhand.kind}`,
        temperLevel: equippedOffhand.temperLevel ?? 0,
        isUnique: equippedOffhand.isUnique,
        sprite: equippedOffhand.sprite,
      });
    }
    if (equippedShield) {
      list.push({
        kind: 'shield',
        tab: 'shield',
        id: equippedShield.id,
        name: equippedShield.name,
        statLine: `${Math.round(equippedShield.blockMitigation * 100)}% Block · +${equippedShield.armorBonus} Def`,
        temperLevel: equippedShield.temperLevel ?? 0,
        isUnique: equippedShield.isUnique,
        sprite: equippedShield.sprite,
      });
    }
    for (const ar of equippedArmors) {
      if (ar) {
        list.push({
          kind: 'armor',
          tab: 'armor',
          id: ar.id,
          name: ar.name,
          statLine: `${ar.slot} · +${ar.defense} Def · +${ar.hpBonus} HP`,
          temperLevel: ar.temperLevel ?? 0,
          isUnique: ar.isUnique,
          sprite: ar.sprite,
        });
      }
    }
    return list;
  }, [character]);

  const activeAnvilItem = useMemo(() => {
    if (selectedAnvilId && equippedGearList.some((g) => g.id === selectedAnvilId)) {
      return equippedGearList.find((g) => g.id === selectedAnvilId) ?? null;
    }
    return equippedGearList[0] ?? null;
  }, [equippedGearList, selectedAnvilId]);

  const supportsSalvage =
    Boolean(onSalvageGear) && (stationKey === 'forge' || stationKey === 'smelter' || stationKey === 'anvil');

  const salvageableGear = useMemo(() => {
    if (!supportsSalvage) return [];
    const list: Array<{
      key: string;
      kind: 'weapon' | 'shield' | 'armor';
      id: string;
      name: string;
      statLine: string;
      sprite: string[];
      yields: Array<{ id: string; count: number }>;
    }> = [];
    for (const w of character.weapons) {
      if (isWeaponEquipped(character, w.id) || w.isUnique) continue;
      const yields = computeGearSalvageYield({ kind: 'weapon', weapon: w });
      if (yields.length === 0) continue;
      list.push({
        key: `weapon:${w.id}`,
        kind: 'weapon',
        id: w.id,
        name: w.name,
        statLine: `${w.damage} DMG · ${w.material} ${w.kind}`,
        sprite: w.sprite,
        yields,
      });
    }
    for (const s of character.shields) {
      if (character.equippedShieldId === s.id || s.isUnique) continue;
      const yields = computeGearSalvageYield({ kind: 'shield', shield: s });
      if (yields.length === 0) continue;
      list.push({
        key: `shield:${s.id}`,
        kind: 'shield',
        id: s.id,
        name: s.name,
        statLine: `${Math.round(s.blockMitigation * 100)}% Block · +${s.armorBonus} Def`,
        sprite: s.sprite,
        yields,
      });
    }
    for (const a of character.armors) {
      if (isArmorEquipped(character, a.id) || a.isUnique) continue;
      const yields = computeGearSalvageYield({ kind: 'armor', armor: a });
      if (yields.length === 0) continue;
      list.push({
        key: `armor:${a.id}`,
        kind: 'armor',
        id: a.id,
        name: a.name,
        statLine: `${a.slot} · +${a.defense} Def · ${a.material}`,
        sprite: a.sprite,
        yields,
      });
    }
    return list;
  }, [supportsSalvage, character]);

  const activeSalvageItem = useMemo(() => {
    if (selectedSalvageKey && salvageableGear.some((g) => g.key === selectedSalvageKey)) {
      return salvageableGear.find((g) => g.key === selectedSalvageKey) ?? null;
    }
    return salvageableGear[0] ?? null;
  }, [salvageableGear, selectedSalvageKey]);

  // Compute batch limits for the selected recipe
  const activeHasBlueprint = activeRecipe
    ? !activeRecipe.requiredBlueprint || (character.knownBlueprints ?? []).includes(activeRecipe.requiredBlueprint)
    : false;
  const activeIsDiscovered = activeRecipe ? isRecipeDiscovered(character, activeRecipe.id) : false;
  const maxBatchCount = activeRecipe
    ? activeRecipe.outputArmor
      ? activeHasBlueprint && activeIsDiscovered && activeRecipe.ingredients.every((ing) => countOf(ing.id) >= ing.count)
        ? 1
        : 0
      : Math.min(
          99,
          ...activeRecipe.ingredients.map((ing) => Math.floor(countOf(ing.id) / Math.max(1, ing.count)))
        )
    : 0;
  const effectiveQty = activeRecipe?.outputArmor ? 1 : Math.max(1, Math.min(batchQty, Math.max(1, maxBatchCount)));
  const canCraftBatch = Boolean(
    activeRecipe && activeHasBlueprint && activeIsDiscovered && maxBatchCount >= effectiveQty && effectiveQty >= 1
  );

  const filterTabs: { id: string; label: string }[] =
    stationKey === 'carpenter_bench'
      ? [
          { id: 'all', label: 'All' },
          { id: 'ready', label: `Ready (${readyCount})` },
          { id: 'timber', label: 'Timber & Doors' },
          { id: 'furniture', label: 'Furnishings' },
        ]
      : stationKey === 'campfire' || stationKey === 'hearth'
        ? [
            { id: 'all', label: 'All' },
            { id: 'ready', label: `Ready (${readyCount})` },
            { id: 'roast', label: 'Roast & Sear' },
            { id: 'stew', label: 'Stews & Broths' },
            { id: 'remedy', label: 'Balms' },
          ]
        : stationKey === 'bakery_oven'
          ? [
              { id: 'all', label: 'All Baked Goods' },
              { id: 'ready', label: `Ready (${readyCount})` },
              { id: 'loaves', label: 'Loaves & Flatbread' },
              { id: 'pastries', label: 'Tarts & Meat Pies' },
            ]
          : [
              { id: 'all', label: 'All Options' },
              { id: 'ready', label: `Ready (${readyCount})` },
            ];

  const startActiveRecipeCraft = () => {
    if (!activeRecipe || !canCraftBatch || activeTask) return;
    const out = ITEM_CATALOG[activeRecipe.outputId];
    const displayName = activeRecipe.outputArmor?.name ?? out?.name ?? activeRecipe.outputId;
    const totalOut = activeRecipe.outputCount * effectiveQty;
    const durationMs = getRecipeCraftDurationMs(activeRecipe, effectiveQty);
    const now = Date.now();
    setMsg(null);
    setActiveTask({
      recipeId: activeRecipe.id,
      qty: effectiveQty,
      displayName,
      totalOut,
      processLabel: getStationProcessLabel(activeRecipe.station, displayName, effectiveQty),
      durationMs,
      startedAt: now,
      now,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!salvageMode && stationKey !== 'anvil' && canCraftBatch && !activeTask) {
        e.preventDefault();
        startActiveRecipeCraft();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />
        {/* Header */}
        <div className="rpg-header-band flex items-center justify-between px-5 py-3.5 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              {(stationKey === 'campfire' ||
                stationKey === 'hearth' ||
                stationKey === 'bakery_oven' ||
                stationKey === 'smelter' ||
                stationKey === 'smoke_rack') && <Flame className="w-5 h-5 text-[#f0cf7b]" />}
              {(stationKey === 'forge' || stationKey === 'mason_bench') && <Hammer className="w-5 h-5 text-[#f0cf7b]" />}
              {(stationKey === 'carpenter_bench' || stationKey === 'loom_bench') && <Wrench className="w-5 h-5 text-[#f0cf7b]" />}
              {stationKey === 'anvil' && <Palette className="w-5 h-5 text-[#f0cf7b]" />}
              {(stationKey === 'mill' || stationKey === 'drying_rack' || stationKey === 'apiary') && (
                <CircleDot className="w-5 h-5 text-[#f0cf7b]" />
              )}
              {stationKey === 'butcher_block' && <Utensils className="w-5 h-5 text-[#f0cf7b]" />}
              {(stationKey === 'apothecary_bench' ||
                stationKey === 'tanning_vat' ||
                stationKey === 'salting_barrel' ||
                stationKey === 'brewing_vat') && <FlaskConical className="w-5 h-5 text-[#f0cf7b]" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5e7c6] truncate">{meta.title}</h2>
              <p className="text-xs text-[#bfa989] truncate">{meta.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {stationKey === 'salting_barrel' && onOpenStorage && (
              <button
                type="button"
                onClick={onOpenStorage}
                className="rpg-btn px-3 py-1.5 text-xs font-semibold text-[#f2cf78] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelHudIcon name="chest" size={14} />
                Barrel Storage
              </button>
            )}
            {canDismantle && onDismantle && (
              confirmDismantle ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDismantle(false);
                      onDismantle();
                    }}
                    title={dismantleSalvageText ? `Reclaims: ${dismantleSalvageText}` : 'Confirm dismantle'}
                    className="rpg-btn-crimson px-2.5 h-9 text-xs font-semibold text-[#ffe0dc] whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDismantle(false)}
                    className="rpg-btn px-2 h-9 text-xs text-[#cbb89b] whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDismantle(true)}
                  title={
                    dismantleSalvageText
                      ? `Dismantle this station (reclaims: ${dismantleSalvageText})`
                      : 'Dismantle this player-built station'
                  }
                  className="rpg-btn px-2.5 h-9 text-xs font-semibold text-[#e8a39a] border-[#783834] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  Dismantle
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
              aria-label={`Close ${meta.title}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modular Template Forge, Salvage & Pixel Studio Shortcuts */}
        {(stationKey === 'forge' ||
          stationKey === 'anvil' ||
          stationKey === 'smelter' ||
          stationKey === 'tanning_vat' ||
          stationKey === 'loom_bench') && (
          <div className="px-5 py-2.5 rpg-tex-stone border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
            <div className="text-xs text-[#d6c8b0]">
              {stationKey === 'tanning_vat'
                ? 'Assemble custom leather brigandines, boots, and belts using material slots.'
                : stationKey === 'loom_bench'
                  ? 'Tailor quilted gambesons and cloth-lined armor with custom stuffing & ties.'
                  : stationKey === 'smelter'
                    ? 'Smelt ores into ingots or melt down unwanted spare weapons & armor to reclaim materials.'
                    : `Assemble template weapons, shields & armor with per-part materials (Forging Lv.${character.stats.forging}).`}
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {supportsSalvage && (
                <button
                  type="button"
                  onClick={() => {
                    setSalvageMode((v) => !v);
                    setMsg(null);
                  }}
                  className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                    salvageMode ? 'rpg-btn-gold' : 'rpg-btn text-[#e6d5b8]'
                  }`}
                >
                  <Recycle className="w-3.5 h-3.5" />
                  <span>{salvageMode ? 'Back to Workbench' : `Salvage Gear (${salvageableGear.length})`}</span>
                </button>
              )}
              {onOpenModularForge && stationKey !== 'smelter' && (
                <button
                  type="button"
                  onClick={() => {
                    if (stationKey === 'tanning_vat') onOpenModularForge('armor', 'tpl_brigandine');
                    else if (stationKey === 'loom_bench') onOpenModularForge('armor', 'tpl_gambeson');
                    else onOpenModularForge('armor', 'tpl_breastplate');
                  }}
                  className="rpg-btn-gold px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {stationKey === 'tanning_vat'
                    ? 'Leather Template Bench'
                    : stationKey === 'loom_bench'
                      ? 'Tailor Armor Templates'
                      : 'Template & Slot Forge'}
                </button>
              )}
              {stationKey === 'forge' && (
                <button
                  type="button"
                  onClick={onOpenForgeStudio}
                  className="rpg-btn px-3 py-1.5 text-xs text-[#e6d5b8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Pixel Art Studio
                </button>
              )}
            </div>
          </div>
        )}

        {/* Filter Bar + Search (for recipe stations) */}
        {!salvageMode && stationKey !== 'anvil' && allStationRecipes.length > 0 && (
          <div className="px-5 py-2 rpg-tex-stone border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSubFilter(t.id);
                    setBatchQty(1);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    subFilter === t.id
                      ? 'bg-[#362617] text-[#f5d88f] border border-[#b89152]'
                      : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf] hover:border-[#6e5433]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-52">
              <Search className="w-3.5 h-3.5 text-[#8c785c] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter recipes..."
                className="w-full bg-[#0e0a07] border border-[#3a2d1e] focus:border-[#b89152] outline-none pl-7 pr-2.5 py-1 text-xs text-[#f5ead4] placeholder:text-[#78664e]"
              />
            </div>
          </div>
        )}

        {msg && (
          <div
            className={`mx-5 mt-3 text-xs px-3 py-2 border shrink-0 ${
              msg.ok
                ? 'text-[#96e3ab] bg-[#16291c] border-[#437851]'
                : 'text-[#f2cf78] bg-[#2a1f12] border-[#7a5b2d]'
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* Two-Pane Body */}
        {salvageMode && supportsSalvage ? (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            {/* Left List: Spare Unequipped Gear */}
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#4a3925] overflow-y-auto p-4 space-y-1.5 max-h-[42vh] md:max-h-none bg-[#120e0b]">
              <div className="flex items-center justify-between text-[11px] text-[#bfa989] px-1 pb-1 font-mono-tabular">
                <span>Unequipped Spare Arms &amp; Armor</span>
                <span>{salvageableGear.length} item(s)</span>
              </div>
              {salvageableGear.length === 0 ? (
                <div className="text-xs text-[#bfa989] rpg-inset p-5 text-center">
                  No unequipped non-unique gear in your pack to break down.
                </div>
              ) : (
                salvageableGear.map((g) => {
                  const selected = activeSalvageItem?.key === g.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => {
                        setSelectedSalvageKey(g.key);
                        setMsg(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2a2016] border-[#c49a58]'
                          : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#6e5433]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
                          <PixelCanvasIcon grid={g.sprite} size={26} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5ead4] truncate">{g.name}</div>
                          <div className="text-[11px] font-mono-tabular text-[#bfa989] truncate">{g.statLine}</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-[#f0cf7b] shrink-0">
                        {g.yields.reduce((sum, y) => sum + y.count, 0)} mat
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Pane: Salvage Yield Preview */}
            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-[#16110e] overflow-y-auto">
              {activeSalvageItem ? (
                <>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rpg-slot flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={activeSalvageItem.sprite} size={34} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-[#f5ead4]">{activeSalvageItem.name}</h3>
                        <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                          {activeSalvageItem.statLine}
                        </div>
                      </div>
                    </div>

                    <div className="rpg-inset p-3.5 space-y-2 text-xs font-mono-tabular">
                      <div className="text-[11px] text-[#e6c989] font-semibold">Recovered Materials</div>
                      {activeSalvageItem.yields.map((y) => (
                        <div key={y.id} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {ITEM_SPRITES[y.id] && <PixelCanvasIcon grid={ITEM_SPRITES[y.id]} size={18} />}
                            <span className="text-[#e8decb] truncate">{ITEM_CATALOG[y.id]?.name ?? y.id}</span>
                          </div>
                          <span className="text-[#96e3ab] font-bold shrink-0">+{y.count}</span>
                        </div>
                      ))}
                      <div className="pt-1.5 border-t border-[#3b2d1d] flex justify-between text-[11px] text-[#bfa989]">
                        <span>Craft Practice</span>
                        <span className="text-[#f0cf7b]">+10 Forging XP · +12 Hero XP</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#4a3925] mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (!onSalvageGear) return;
                        const res = onSalvageGear(activeSalvageItem.kind, activeSalvageItem.id);
                        setMsg({ ok: res.ok, text: res.message });
                        setSelectedSalvageKey(null);
                      }}
                      className="rpg-btn-gold w-full py-2.5 px-4 text-xs font-display tracking-wide whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Recycle className="w-4 h-4" />
                      Melt Down &amp; Salvage {activeSalvageItem.name}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#bfa989] my-auto text-center">
                  Select an unequipped item on the left to preview recoverable ingots, hides, or timber.
                </div>
              )}
            </div>
          </div>
        ) : stationKey === 'anvil' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            {/* Left List: Equipped Gear */}
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#4a3925] overflow-y-auto p-4 space-y-1.5 max-h-[42vh] md:max-h-none bg-[#120e0b]">
              <div className="flex items-center justify-between text-[11px] text-[#bfa989] px-1 pb-1 font-mono-tabular">
                <span>Equipped Arms &amp; Armor</span>
                <span>
                  Iron <span className="text-[#f0cf7b]">{countOf('iron_ingot')}</span> · Wood{' '}
                  <span className="text-[#f0cf7b]">{countOf('wood')}</span>
                </span>
              </div>
              {equippedGearList.length === 0 ? (
                <div className="text-xs text-[#bfa989] rpg-inset p-4 text-center">
                  Equip a weapon, shield, or armor piece first to customize or harden it here.
                </div>
              ) : (
                equippedGearList.map((item) => {
                  const selected = activeAnvilItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedAnvilId(item.id);
                        setMsg(null);
                      }}
                      className={`w-full text-left px-3 py-2.5 border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2a2016] border-[#c49a58]'
                          : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#6e5433]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
                          <PixelCanvasIcon grid={item.sprite} size={26} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5ead4] truncate">{item.name}</div>
                          <div className="text-[11px] font-mono-tabular text-[#bfa989] truncate">{item.statLine}</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-[#f0cf7b] shrink-0">
                        {item.isUnique ? 'Relic' : `+${item.temperLevel}/5`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Pane: Selected Anvil Action */}
            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-[#16110e] overflow-y-auto">
              {activeAnvilItem ? (
                <>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rpg-slot flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={activeAnvilItem.sprite} size={34} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-[#f5ead4]">{activeAnvilItem.name}</h3>
                        <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                          {activeAnvilItem.statLine} · Harden +{activeAnvilItem.temperLevel}/5
                        </div>
                      </div>
                    </div>

                    <div className="rpg-inset p-3 space-y-1.5 text-xs font-mono-tabular">
                      <div className="flex justify-between">
                        <span className="text-[#bfa989]">Iron Ingot</span>
                        <span className={countOf('iron_ingot') >= 1 ? 'text-[#96e3ab]' : 'text-[#f07167]'}>
                          {countOf('iron_ingot')}/1
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#bfa989]">Wood</span>
                        <span className={countOf('wood') >= 1 ? 'text-[#96e3ab]' : 'text-[#f07167]'}>
                          {countOf('wood')}/1
                        </span>
                      </div>
                    </div>
                  </div>

                  {activeAnvilItem.isUnique ? (
                    <div className="flex items-center gap-2 text-xs text-[#f0cf7b] pt-4 border-t border-[#4a3925]">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>Unique relics are immutable and cannot be reshaped or hardened.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-[#4a3925]">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenAnvilCustomize({ tab: activeAnvilItem.tab, itemId: activeAnvilItem.id })
                        }
                        className="rpg-btn px-3 py-2.5 text-xs font-semibold text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Customize Shape
                      </button>
                      <button
                        type="button"
                        disabled={
                          activeAnvilItem.temperLevel >= 5 ||
                          countOf('iron_ingot') < 1 ||
                          countOf('wood') < 1
                        }
                        onClick={() => {
                          const res = onHardenEquipped(activeAnvilItem.kind, activeAnvilItem.id);
                          setMsg({ ok: res.ok, text: res.message });
                        }}
                        className="rpg-btn-gold px-3 py-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {activeAnvilItem.temperLevel >= 5 ? 'Max Harden (+5)' : 'Harden (+1)'}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs text-[#bfa989] my-auto text-center">
                  Select an equipped item on the left to customize or harden it.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            {/* Left List: Select Input / Recipe */}
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#4a3925] overflow-y-auto p-4 space-y-1.5 max-h-[42vh] md:max-h-none bg-[#120e0b]">
              {filteredRecipes.length === 0 ? (
                <div className="text-xs text-[#bfa989] rpg-inset p-4 text-center">
                  No matching items in your pack for this filter.
                </div>
              ) : (
                filteredRecipes.map((rec) => {
                  const out = ITEM_CATALOG[rec.outputId];
                  const displayName = rec.outputArmor?.name ?? out?.name ?? rec.outputId;
                  const hasBp =
                    !rec.requiredBlueprint ||
                    (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
                  const discovered = isRecipeDiscovered(character, rec.id);
                  const ready = hasBp && discovered && rec.ingredients.every((ing) => countOf(ing.id) >= ing.count);
                  const selected = activeRecipe?.id === rec.id;
                  const primaryIng = rec.ingredients[0];
                  const primaryName = ITEM_CATALOG[primaryIng.id]?.name ?? primaryIng.id;
                  const missingIngs = rec.ingredients.filter((ing) => countOf(ing.id) < ing.count);
                  const firstMissing = missingIngs[0];
                  const readyIngCount = rec.ingredients.length - missingIngs.length;

                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setSelectedRecipeId(rec.id);
                        setBatchQty(1);
                        setMsg(null);
                      }}
                      className={`w-full text-left px-3 py-2 border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#2a2016] border-[#c49a58]'
                          : ready
                            ? 'bg-[#17130d] border-[#40583c] hover:border-[#6ca364]'
                            : 'bg-[#17120e] border-[#3a2d1e] hover:border-[#6e5433] opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {ITEM_SPRITES[rec.outputId] && (
                          <div className="w-8 h-8 rpg-slot flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={ITEM_SPRITES[rec.outputId]} size={24} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5ead4] truncate">
                            {displayName}{' '}
                            <span className="text-[#f0cf7b] font-mono-tabular">x{rec.outputCount}</span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#bfa989] truncate">
                            {firstMissing ? (
                              <>
                                Missing {ITEM_CATALOG[firstMissing.id]?.name ?? firstMissing.id} (
                                {countOf(firstMissing.id)}/{firstMissing.count})
                                {missingIngs.length > 1 ? ` +${missingIngs.length - 1} more` : ''}
                              </>
                            ) : (
                              <>
                                Uses {primaryName} ({countOf(primaryIng.id)}/{primaryIng.count})
                                {rec.ingredients.length > 1 ? ` +${rec.ingredients.length - 1} more` : ''}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono-tabular shrink-0 ${
                          !hasBp || !discovered ? 'text-[#f0cf7b]' : ready ? 'text-[#96e3ab]' : 'text-[#9e8969]'
                        }`}
                      >
                        {!hasBp
                          ? 'Blueprint'
                          : !discovered
                            ? 'Locked'
                            : ready
                              ? 'Ready'
                              : `${readyIngCount}/${rec.ingredients.length}`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Pane: Selected Action + Batch Quantity */}
            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-[#16110e] overflow-y-auto">
              {activeRecipe ? (
                (() => {
                  const out = ITEM_CATALOG[activeRecipe.outputId];
                  const displayName = activeRecipe.outputArmor?.name ?? out?.name ?? activeRecipe.outputId;
                  const totalOut = activeRecipe.outputCount * effectiveQty;
                  const skillKey = getRecipeProfessionSkill(activeRecipe);
                  const skillLevel = getProfessionLevel(character, skillKey);
                  const discoveryHint = DISCOVERABLE_RECIPE_HINTS[activeRecipe.id]?.hint;

                  return (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          {ITEM_SPRITES[activeRecipe.outputId] && (
                            <div className="w-12 h-12 rpg-slot flex items-center justify-center shrink-0">
                              <PixelCanvasIcon grid={ITEM_SPRITES[activeRecipe.outputId]} size={34} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-bold text-[#f5ead4]">
                              {displayName}{' '}
                              <span className="text-[#f0cf7b] font-mono-tabular">x{totalOut}</span>
                            </h3>
                            <div className="text-[11px] font-mono-tabular text-[#bfa989] mt-0.5">
                              In Pack: <span className="text-[#f2e8d4]">{countOf(activeRecipe.outputId)}</span>
                              {' · '}
                              <span>
                                {PROFESSION_META[skillKey].label} Lv.{skillLevel}
                              </span>
                              {activeRecipe.outputArmor && (
                                <>
                                  {' · '}+{activeRecipe.outputArmor.defense} Def · +{activeRecipe.outputArmor.warmthBonus}{' '}
                                  Cold
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {out?.description && (
                          <p className="text-xs text-[#d6c8b0] leading-relaxed">{out.description}</p>
                        )}

                        {(() => {
                          const statBits: string[] = [];
                          if (out?.healHp) statBits.push(`${out.healHp > 0 ? '+' : ''}${out.healHp} HP`);
                          if (out?.restoreFood) statBits.push(`+${out.restoreFood} Food`);
                          if (out?.restoreMana) statBits.push(`+${out.restoreMana} Mana`);
                          if (out?.restoreStamina) statBits.push(`+${out.restoreStamina} Stam`);
                          if (out?.restoreWarmth) statBits.push(`+${out.restoreWarmth} Warmth`);
                          if (out?.perishDays) statBits.push(`Keeps ${out.perishDays}d`);
                          const buffs = TACTICAL_BUFF_ITEM_EFFECTS[activeRecipe.outputId];
                          const buffLine = buffs?.length
                            ? buffs.map((id) => `${SURVIVAL_BUFF_DEFS[id].label} (${SURVIVAL_BUFF_DEFS[id].summary})`).join(' · ')
                            : TAVERN_BUFF_ITEMS.has(activeRecipe.outputId)
                              ? `${SURVIVAL_BUFF_DEFS.tavern_revelry.label} (${SURVIVAL_BUFF_DEFS.tavern_revelry.summary})`
                              : null;
                          if (statBits.length === 0 && !buffLine) return null;
                          return (
                            <div className="space-y-1 text-[11px] font-mono-tabular">
                              {statBits.length > 0 && <div className="text-[#96e3ab]">{statBits.join(' · ')}</div>}
                              {buffLine && <div className="text-[#f0cf7b]">Grants {buffLine}</div>}
                            </div>
                          );
                        })()}

                        {!activeIsDiscovered && (
                          <div className="flex items-center gap-2 text-xs text-[#f0cf7b] bg-[#291e11] border border-[#7a5a2c] px-3 py-2">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Recipe Undiscovered —{' '}
                              {discoveryHint ?? 'Learn from a village mentor, codex book, or craft experimentation.'}
                            </span>
                          </div>
                        )}

                        {!activeHasBlueprint && activeRecipe.requiredBlueprint && (
                          <div className="flex items-center gap-2 text-xs text-[#f0cf7b] bg-[#291e11] border border-[#7a5a2c] px-3 py-2">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Requires Blueprint:{' '}
                              {BLUEPRINT_DEFS[activeRecipe.requiredBlueprint]?.name ?? activeRecipe.requiredBlueprint}
                            </span>
                          </div>
                        )}

                        {/* Selected Materials Breakdown */}
                        <div className="rpg-inset p-3 space-y-1.5 text-xs font-mono-tabular">
                          <div className="text-[11px] text-[#bfa989] pb-0.5">Selected Inputs Required</div>
                          {activeRecipe.ingredients.map((ing) => {
                            const have = countOf(ing.id);
                            const need = ing.count * effectiveQty;
                            return (
                              <div key={ing.id} className="flex justify-between">
                                <span className="text-[#e6dac3]">{ITEM_CATALOG[ing.id]?.name ?? ing.id}</span>
                                <span className={have >= need ? 'text-[#96e3ab]' : 'text-[#f07167]'}>
                                  {have}/{need}
                                </span>
                              </div>
                            );
                          })}
                          {activeRecipe.bonusOutputs && activeRecipe.bonusOutputs.length > 0 && (
                            <div className="pt-1.5 mt-1 border-t border-[#3b2d1d] text-[11px] text-[#f0cf7b]">
                              Bonus yield:{' '}
                              {activeRecipe.bonusOutputs
                                .map(
                                  (b) =>
                                    `${ITEM_CATALOG[b.id]?.name ?? b.id} x${b.count * effectiveQty}${
                                      b.chance ? ` (${Math.round(b.chance * 100)}%)` : ''
                                    }`
                                )
                                .join(' · ')}
                            </div>
                          )}
                        </div>

                        {/* Batch Quantity Selector */}
                        {!activeRecipe.outputArmor && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-[#bfa989]">
                              <span>Batch Quantity</span>
                              <span className="font-mono-tabular text-[#f5ead4] font-semibold">
                                {effectiveQty} / {Math.max(1, maxBatchCount)} max
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setBatchQty((q) => Math.max(1, q - 1))}
                                className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              {[1, 5].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={() => setBatchQty(Math.min(Math.max(1, maxBatchCount), n))}
                                  className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#e5d8bf] cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  x{n}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setBatchQty(Math.max(1, maxBatchCount))}
                                className="rpg-btn px-2.5 py-1 text-xs font-mono-tabular text-[#f0cf7b] cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Max ({maxBatchCount})
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setBatchQty((q) => Math.min(Math.max(1, maxBatchCount), q + 1))
                                }
                                className="rpg-btn p-1.5 text-[#efe5d1] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[#4a3925] mt-4 space-y-2.5">
                        {activeTask && (() => {
                          const pct = Math.min(
                            100,
                            Math.max(0, ((activeTask.now - activeTask.startedAt) / activeTask.durationMs) * 100)
                          );
                          const rem = Math.max(
                            0,
                            (activeTask.durationMs - (activeTask.now - activeTask.startedAt)) / 1000
                          ).toFixed(1);
                          return (
                            <div className="rpg-inset p-2.5 space-y-1.5 border border-[#b89152]">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="font-display font-semibold text-[#f5ead4] flex items-center gap-1.5 truncate">
                                  <Flame className="w-3.5 h-3.5 text-[#f29d38] animate-pulse shrink-0" />
                                  <span className="truncate">{activeTask.processLabel}</span>
                                </span>
                                <div className="flex items-center gap-2 font-mono-tabular shrink-0">
                                  <span className="text-[#f0cf7b]">{rem}s</span>
                                  <button
                                    type="button"
                                    onClick={() => setActiveTask(null)}
                                    className="text-[11px] text-[#ea867e] hover:underline cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                              <div className="h-2.5 bg-[#0e0a07] border border-[#4a3925] overflow-hidden">
                                <div
                                  className="h-full transition-[width] duration-75"
                                  style={{
                                    width: `${pct}%`,
                                    background: 'linear-gradient(90deg, #b85d19 0%, #f5cf6e 100%)',
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })()}

                        <button
                          type="button"
                          disabled={!canCraftBatch || Boolean(activeTask)}
                          onClick={startActiveRecipeCraft}
                          className="rpg-btn-gold w-full py-2.5 px-4 text-xs font-display tracking-wide whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                        >
                          {activeTask
                            ? activeTask.processLabel
                            : !activeHasBlueprint
                              ? 'Blueprint Locked'
                              : !activeIsDiscovered
                                ? 'Recipe Undiscovered'
                                : maxBatchCount <= 0
                                  ? (() => {
                                      const miss = activeRecipe.ingredients.find(
                                        (ing) => countOf(ing.id) < ing.count * effectiveQty
                                      );
                                      if (!miss) return 'Missing Ingredients';
                                      const shortBy = Math.max(1, miss.count * effectiveQty - countOf(miss.id));
                                      return `Need ${shortBy} more ${ITEM_CATALOG[miss.id]?.name ?? miss.id}`;
                                    })()
                                  : (() => {
                                      const durSec = (getRecipeCraftDurationMs(activeRecipe, effectiveQty) / 1000).toFixed(1);
                                      return effectiveQty > 1
                                        ? `${meta.verb} ${effectiveQty}x (${totalOut} ${displayName}) · ${durSec}s`
                                        : `${meta.verb} ${displayName} · ${durSec}s`;
                                    })()}
                        </button>
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="text-xs text-[#bfa989] my-auto text-center">
                  Select an item from the list on the left to inspect and process.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

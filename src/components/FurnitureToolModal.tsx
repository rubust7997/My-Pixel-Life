import { useMemo, useState } from 'react';
import { BookOpen, Check, Minus, Package, Plus, Shield, Swords, X } from 'lucide-react';
import { CharacterSave } from '../types/game';
import {
  canDualWieldWeapon,
  CRAFTING_RECIPES,
  isTwoHandedWeapon,
  ITEM_CATALOG,
} from '../engine/catalog';
import { getQualityLabel } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

export type FurnitureToolKind = 'bookshelf' | 'weapon_rack' | 'grain_sacks';

interface TreatiseDef {
  id: string;
  title: string;
  chapter: string;
  xpReward: number;
  excerpt: string;
  practiceNote: string;
}

const ARCHIVE_TREATISES: TreatiseDef[] = [
  {
    id: 'treatise_herbal',
    title: 'Herbal Compendium',
    chapter: 'Apothecary & Roots',
    xpReward: 15,
    excerpt:
      'Crush crimson poppy heads with sunleaf leaves at the apothecary bench to double salve yield; grind bone shards or antler horns on the millstone for fine reagent powder.',
    practiceNote: 'Best compounded before crypt dives or Mistweather expeditions.',
  },
  {
    id: 'treatise_granary',
    title: 'Granary & Preservation Ledger',
    chapter: 'Curing & Cellar Craft',
    xpReward: 15,
    excerpt:
      'Air-dry fresh pike, venison, and raw hides upon timber drying racks without burning fuel, or pack butchered cuts in brine barrels and hardwood smoke to outlast winter.',
    practiceNote: 'Smoked, dried, and salted stores keep their freshness far longer on long marches.',
  },
  {
    id: 'treatise_physick',
    title: 'Field Physick & Hearth Lore',
    chapter: 'Cold & Wounds',
    xpReward: 15,
    excerpt:
      'Simmer garlic bulbs with winter cabbage for warming broth, render animal fat with sunleaf into tallow balm, and pause upon carved oak benches under shelter to steady breath and warmth.',
    practiceNote: 'Frost gales sap unprotected travelers swiftly; keep tallow balm and warm coats close.',
  },
  {
    id: 'treatise_metallurgy',
    title: 'Metallurgy & Armory Care',
    chapter: 'Smelting & Edges',
    xpReward: 15,
    excerpt:
      'Smelting iron ore over coal yields three ingots instead of two. Keep crude blades dressed on the armory rack with whetstone or tallow oil until a Runic Anvil can temper them further.',
    practiceNote: 'Balanced one-handed blades may be paired in your offhand for rapid strikes.',
  },
  {
    id: 'treatise_masonry',
    title: 'Bastion & Timber Charter',
    chapter: 'Defenses & Caravans',
    xpReward: 15,
    excerpt:
      'Plane sawn planks and shingle roofs at the carpenter bench before Blood Moon nights. Guild market stalls honor settlement supply and pay highest coin where local stock runs tight.',
    practiceNote: 'Watchtowers and stone-roofed halls hold firm when siege waves gather.',
  },
];

const GRAIN_SACK_RECIPE_IDS = [
  'r_wheat',
  'r_barley_seed',
  'r_hops_seed',
  'r_compost_seeds',
  'r_flax_seed',
  'r_cabbage_seed',
  'r_garlic_seed',
  'r_chamomile_seed',
  'r_poppy_seed',
  'r_nightshade',
  'r_sunroot',
  'r_mandrake_seed',
];

interface FurnitureToolModalProps {
  kind: FurnitureToolKind;
  character: CharacterSave;
  onStudyTreatise: (treatiseId: string, title: string, xpReward: number) => { ok: boolean; message: string };
  onEquipMainWeapon: (id: string) => void;
  onEquipOffhandWeapon: (id: string | null) => void;
  onEquipShield: (id: string | null) => void;
  onWhetWeapon: (weaponId: string, catalyst: 'stone' | 'animal_fat') => { ok: boolean; message: string };
  onWinnowRecipe: (recipeId: string, count: number) => boolean;
  onOpenStorage?: () => void;
  onClose: () => void;
}

export function FurnitureToolModal({
  kind,
  character,
  onStudyTreatise,
  onEquipMainWeapon,
  onEquipOffhandWeapon,
  onEquipShield,
  onWhetWeapon,
  onWinnowRecipe,
  onOpenStorage,
  onClose,
}: FurnitureToolModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [selectedTreatiseId, setSelectedTreatiseId] = useState<string>(ARCHIVE_TREATISES[0].id);
  const [selectedArmoryTarget, setSelectedArmoryTarget] = useState<{ kind: 'weapon' | 'shield'; id: string }>(() => ({
    kind: 'weapon',
    id: character.equippedWeaponId ?? character.weapons[0]?.id ?? '',
  }));
  const [selectedGranaryId, setSelectedGranaryId] = useState<string>(GRAIN_SACK_RECIPE_IDS[0]);
  const [batchQty, setBatchQty] = useState<number>(1);

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  const studiedSet = useMemo(() => new Set(character.studiedTreatises ?? []), [character.studiedTreatises]);
  const activeTreatise =
    ARCHIVE_TREATISES.find((t) => t.id === selectedTreatiseId) ?? ARCHIVE_TREATISES[0];

  const mainWeapon = character.weapons.find((w) => w.id === character.equippedWeaponId) ?? null;
  const twoHandedMain = isTwoHandedWeapon(mainWeapon ?? undefined);

  const activeWeapon =
    selectedArmoryTarget.kind === 'weapon'
      ? character.weapons.find((w) => w.id === selectedArmoryTarget.id) ?? character.weapons[0] ?? null
      : null;
  const activeShield =
    selectedArmoryTarget.kind === 'shield'
      ? character.shields.find((s) => s.id === selectedArmoryTarget.id) ?? character.shields[0] ?? null
      : null;

  const granaryRecipes = useMemo(
    () =>
      GRAIN_SACK_RECIPE_IDS.map((id) => CRAFTING_RECIPES.find((r) => r.id === id)).filter(
        (r): r is NonNullable<typeof r> => Boolean(r)
      ),
    []
  );
  const activeGranaryRecipe =
    granaryRecipes.find((r) => r.id === selectedGranaryId) ?? granaryRecipes[0] ?? null;
  const granaryMax = activeGranaryRecipe
    ? Math.min(
        99,
        ...activeGranaryRecipe.ingredients.map((ing) => Math.floor(countOf(ing.id) / Math.max(1, ing.count)))
      )
    : 0;
  const granaryQty = Math.max(1, Math.min(batchQty, Math.max(1, granaryMax)));

  const headerTitle =
    kind === 'bookshelf'
      ? 'Archive Bookshelf'
      : kind === 'weapon_rack'
        ? 'Armory Weapon Rack'
        : 'Granary Grain Sacks';
  const headerDesc =
    kind === 'bookshelf'
      ? 'Select an archive volume to read field treatises and earn first-study experience.'
      : kind === 'weapon_rack'
        ? 'Select blades or shields to swap hands, or whet and oil your arms for battle.'
        : 'Select harvested grain, crops, or spoiled scraps to winnow into planting seeds.';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel max-w-4xl w-full max-h-[86vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />
        {/* Header */}
        <div className="rpg-header-band flex items-center justify-between px-5 py-3.5 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              {kind === 'bookshelf' && <BookOpen className="w-5 h-5 text-[#f0cf7b]" />}
              {kind === 'weapon_rack' && <Swords className="w-5 h-5 text-[#f0cf7b]" />}
              {kind === 'grain_sacks' && <Package className="w-5 h-5 text-[#f0cf7b]" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5e7c6] truncate">{headerTitle}</h2>
              <p className="text-xs text-[#bfa989] truncate">{headerDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenStorage && (
              <button
                type="button"
                onClick={onOpenStorage}
                className="rpg-btn px-3 py-1.5 text-xs font-semibold text-[#f2cf78] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelHudIcon name="chest" size={14} />
                {kind === 'bookshelf'
                  ? 'Shelf Inventory'
                  : kind === 'weapon_rack'
                    ? 'Rack Storage'
                    : 'Sack Storage'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
              aria-label={`Close ${headerTitle}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`mx-5 mt-3 text-xs px-3 py-2 rounded border shrink-0 ${
              feedback.ok
                ? 'text-emerald-300 bg-emerald-950/40 border-emerald-800/50'
                : 'text-amber-300 bg-amber-950/40 border-amber-800/50'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Bookshelf View */}
        {kind === 'bookshelf' && (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#222736] overflow-y-auto p-4 space-y-1.5">
              <div className="text-[11px] font-mono-tabular text-[#8d93a6] px-1 pb-1">
                Studied {studiedSet.size} / {ARCHIVE_TREATISES.length} Volumes
              </div>
              {ARCHIVE_TREATISES.map((t) => {
                const read = studiedSet.has(t.id);
                const selected = activeTreatise.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTreatiseId(t.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#192030] border-amber-500/70'
                        : 'bg-[#0b0d12] border-[#222736] hover:border-[#343c52]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f5efe4] truncate">{t.title}</div>
                      <div className="text-[11px] text-[#8d93a6] truncate">{t.chapter}</div>
                    </div>
                    <span
                      className={`text-[11px] font-mono-tabular shrink-0 ${
                        read ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {read ? 'Read' : `+${t.xpReward} XP`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="md:col-span-7 p-5 flex flex-col justify-between bg-[#0d1017] overflow-y-auto">
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] font-mono-tabular text-amber-300">{activeTreatise.chapter}</div>
                  <h3 className="font-display text-base font-bold text-[#f5efe4] mt-0.5">{activeTreatise.title}</h3>
                </div>
                <div className="bg-[#121621] border border-[#252c3d] rounded-lg p-4 text-xs text-[#dfd9cd] leading-relaxed">
                  {activeTreatise.excerpt}
                </div>
                <div className="text-xs text-[#9fa4b5]">{activeTreatise.practiceNote}</div>
              </div>

              <div className="pt-4 border-t border-[#222736] mt-4 flex items-center justify-between gap-3">
                <span className="text-xs font-mono-tabular text-[#8d93a6]">
                  {studiedSet.has(activeTreatise.id)
                    ? 'Notes recorded in your chronicle.'
                    : `First study grants +${activeTreatise.xpReward} XP`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const res = onStudyTreatise(activeTreatise.id, activeTreatise.title, activeTreatise.xpReward);
                    setFeedback({ ok: res.ok, text: res.message });
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  {studiedSet.has(activeTreatise.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Review Volume
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5" /> Study Treatise (+{activeTreatise.xpReward} XP)
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Weapon Rack View */}
        {kind === 'weapon_rack' && (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#222736] overflow-y-auto p-4 space-y-2 max-h-[42vh] md:max-h-none">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#8d93a6] px-1">
                <span>Weapons ({character.weapons.length}) &amp; Shields ({character.shields.length})</span>
                <span>
                  Stone {countOf('stone')} · Tallow {countOf('animal_fat')}
                </span>
              </div>

              {character.weapons.map((w) => {
                const isMain = character.equippedWeaponId === w.id;
                const isOff = character.equippedOffhandWeaponId === w.id;
                const selected = selectedArmoryTarget.kind === 'weapon' && activeWeapon?.id === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setSelectedArmoryTarget({ kind: 'weapon', id: w.id });
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-[#192030] border-amber-500/70'
                        : 'bg-[#0b0d12] border-[#222736] hover:border-[#343c52]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={w.sprite} size={26} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">{w.name}</div>
                        <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                          {w.damage} DMG · {w.speed.toFixed(1)} Spd · {w.kind}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-amber-300 shrink-0">
                      {isMain ? 'Mainhand' : isOff ? 'Offhand' : 'Racked'}
                    </span>
                  </button>
                );
              })}

              {character.shields.map((s) => {
                const equipped = character.equippedShieldId === s.id;
                const selected = selectedArmoryTarget.kind === 'shield' && activeShield?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedArmoryTarget({ kind: 'shield', id: s.id });
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-[#192030] border-amber-500/70'
                        : 'bg-[#0b0d12] border-[#222736] hover:border-[#343c52]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={s.sprite} size={26} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">{s.name}</div>
                        <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                          {Math.round(s.blockMitigation * 100)}% Block · +{s.armorBonus} Def
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-sky-300 shrink-0">
                      {equipped ? 'Equipped' : 'Racked'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-[#0d1017] overflow-y-auto">
              {activeWeapon ? (
                (() => {
                  const isMain = character.equippedWeaponId === activeWeapon.id;
                  const isOff = character.equippedOffhandWeaponId === activeWeapon.id;
                  const canDual = !isMain && !twoHandedMain && canDualWieldWeapon(activeWeapon);
                  const qMeta = getQualityLabel(activeWeapon.quality);
                  const canWhet = !activeWeapon.isUnique && (activeWeapon.temperLevel ?? 0) < 1;

                  return (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#141824] border border-[#2c3347] flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={activeWeapon.sprite} size={34} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#f5efe4]">{activeWeapon.name}</h3>
                            <div className="text-[11px] font-mono-tabular mt-0.5" style={{ color: qMeta.color }}>
                              {qMeta.label} · {activeWeapon.material}
                              {(activeWeapon.temperLevel ?? 0) > 0 ? ` · +${activeWeapon.temperLevel}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="bg-[#121621] border border-[#252c3d] rounded-lg p-3 space-y-1.5 text-xs font-mono-tabular">
                          <div className="flex justify-between">
                            <span className="text-[#8d93a6]">Attack Damage</span>
                            <span className="text-[#f5efe4]">{activeWeapon.damage} DMG</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8d93a6]">Attack Speed</span>
                            <span className="text-[#f5efe4]">{activeWeapon.speed.toFixed(2)}/s</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8d93a6]">Reach</span>
                            <span className="text-[#f5efe4]">{activeWeapon.range} px</span>
                          </div>
                        </div>

                        <div className="bg-[#121621] border border-[#252c3d] rounded-lg p-3 space-y-2">
                          <div className="text-[11px] text-[#9fa4b5]">
                            Rack Maintenance (First Hone: +2 DMG with Stone, or +1 DMG &amp; Speed with Tallow Fat)
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={!canWhet || countOf('stone') < 1}
                              onClick={() => {
                                const res = onWhetWeapon(activeWeapon.id, 'stone');
                                setFeedback({ ok: res.ok, text: res.message });
                              }}
                              className="px-3 py-2 rounded bg-[#181e2c] hover:bg-[#222a3d] disabled:bg-[#141822] disabled:text-[#585f73] border border-[#2e364c] text-xs font-medium text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Whetstone (1 Stone)
                            </button>
                            <button
                              type="button"
                              disabled={!canWhet || countOf('animal_fat') < 1}
                              onClick={() => {
                                const res = onWhetWeapon(activeWeapon.id, 'animal_fat');
                                setFeedback({ ok: res.ok, text: res.message });
                              }}
                              className="px-3 py-2 rounded bg-[#181e2c] hover:bg-[#222a3d] disabled:bg-[#141822] disabled:text-[#585f73] border border-[#2e364c] text-xs font-medium text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Oil Blade (1 Fat)
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-4 border-t border-[#222736] mt-4">
                        <button
                          type="button"
                          disabled={isMain}
                          onClick={() => {
                            onEquipMainWeapon(activeWeapon.id);
                            setFeedback({ ok: true, text: `Equipped ${activeWeapon.name} in main hand.` });
                          }}
                          className="px-3 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1a1e29] disabled:text-[#5c6378] text-[#0d0f14] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          {isMain ? 'Mainhand Active' : 'Equip Mainhand'}
                        </button>
                        {isOff ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquipOffhandWeapon(null);
                              setFeedback({ ok: true, text: `Stowed ${activeWeapon.name} from offhand.` });
                            }}
                            className="px-3 py-2.5 rounded-lg bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-xs font-semibold text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Unequip Offhand
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canDual}
                            onClick={() => {
                              onEquipOffhandWeapon(activeWeapon.id);
                              setFeedback({ ok: true, text: `Paired ${activeWeapon.name} in offhand.` });
                            }}
                            className="px-3 py-2.5 rounded-lg bg-[#1b202e] hover:bg-[#262d40] disabled:bg-[#141822] disabled:text-[#585f73] border border-[#323a50] text-xs font-semibold text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                          >
                            Equip Offhand
                          </button>
                        )}
                      </div>
                    </>
                  );
                })()
              ) : activeShield ? (
                (() => {
                  const isEq = character.equippedShieldId === activeShield.id;
                  const qMeta = getQualityLabel(activeShield.quality);
                  return (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-lg bg-[#141824] border border-[#2c3347] flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={activeShield.sprite} size={34} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#f5efe4]">{activeShield.name}</h3>
                            <div className="text-[11px] font-mono-tabular mt-0.5" style={{ color: qMeta.color }}>
                              {qMeta.label} · {activeShield.material} Shield
                            </div>
                          </div>
                        </div>

                        <div className="bg-[#121621] border border-[#252c3d] rounded-lg p-3 space-y-1.5 text-xs font-mono-tabular">
                          <div className="flex justify-between">
                            <span className="text-[#8d93a6]">Block Mitigation</span>
                            <span className="text-[#f5efe4]">{Math.round(activeShield.blockMitigation * 100)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8d93a6]">Armor Defense</span>
                            <span className="text-[#f5efe4]">+{activeShield.armorBonus} Def</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#222736] mt-4">
                        <button
                          type="button"
                          onClick={() => {
                            onEquipShield(isEq ? null : activeShield.id);
                            setFeedback({
                              ok: true,
                              text: isEq ? `Racked ${activeShield.name}.` : `Equipped ${activeShield.name}.`,
                            });
                          }}
                          className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          {isEq ? 'Unequip Shield' : 'Equip Shield'}
                        </button>
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="text-xs text-[#8d93a6] my-auto text-center">
                  Select a weapon or shield from the rack on the left.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Grain Sacks View */}
        {kind === 'grain_sacks' && (
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#222736] overflow-y-auto p-4 space-y-1.5 max-h-[42vh] md:max-h-none">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#8d93a6] px-1 pb-1">
                <span>Select Crops to Winnow</span>
                <span>
                  Wheat {countOf('wheat_grain')} · Flour {countOf('fine_flour')} · Spoiled {countOf('spoiled_food')}
                </span>
              </div>
              {granaryRecipes.map((rec) => {
                const out = ITEM_CATALOG[rec.outputId];
                const ing = rec.ingredients[0];
                const ingName = ITEM_CATALOG[ing.id]?.name ?? ing.id;
                const ready = rec.ingredients.every((x) => countOf(x.id) >= x.count);
                const selected = activeGranaryRecipe?.id === rec.id;

                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      setSelectedGranaryId(rec.id);
                      setBatchQty(1);
                      setFeedback(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-[#192030] border-amber-500/70'
                        : ready
                          ? 'bg-[#0b0d12] border-[#26322b] hover:border-emerald-600/60'
                          : 'bg-[#0b0d12] border-[#222736] hover:border-[#343c52] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {ITEM_SPRITES[rec.outputId] && (
                        <div className="w-8 h-8 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                          <PixelCanvasIcon grid={ITEM_SPRITES[rec.outputId]} size={24} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">
                          {out?.name ?? rec.outputId}{' '}
                          <span className="text-amber-300 font-mono-tabular">x{rec.outputCount}</span>
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                          From {ingName} ({countOf(ing.id)}/{ing.count})
                        </div>
                      </div>
                    </div>
                    <span className={`text-[11px] font-mono-tabular shrink-0 ${ready ? 'text-emerald-300' : 'text-[#6c7388]'}`}>
                      {ready ? 'Ready' : `${countOf(ing.id)}/${ing.count}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="md:col-span-6 p-5 flex flex-col justify-between bg-[#0d1017] overflow-y-auto">
              {activeGranaryRecipe ? (
                (() => {
                  const out = ITEM_CATALOG[activeGranaryRecipe.outputId];
                  const totalYield = activeGranaryRecipe.outputCount * granaryQty;
                  return (
                    <>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          {ITEM_SPRITES[activeGranaryRecipe.outputId] && (
                            <div className="w-12 h-12 rounded-lg bg-[#141824] border border-[#2c3347] flex items-center justify-center shrink-0">
                              <PixelCanvasIcon grid={ITEM_SPRITES[activeGranaryRecipe.outputId]} size={34} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#f5efe4]">
                              {out?.name ?? activeGranaryRecipe.outputId}{' '}
                              <span className="text-amber-300 font-mono-tabular">x{totalYield}</span>
                            </h3>
                            <div className="text-[11px] font-mono-tabular text-[#9fa4b5] mt-0.5">
                              Seeds in Pack: {countOf(activeGranaryRecipe.outputId)}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#b8b3a8] leading-relaxed">
                          Winnow grain, fiber, and field harvests inside the sacks to separate hardy planting seeds for your garden beds.
                        </p>

                        <div className="bg-[#121621] border border-[#252c3d] rounded-lg p-3 space-y-1.5 text-xs font-mono-tabular">
                          {activeGranaryRecipe.ingredients.map((ing) => {
                            const have = countOf(ing.id);
                            const need = ing.count * granaryQty;
                            return (
                              <div key={ing.id} className="flex justify-between">
                                <span className="text-[#d4cfc4]">{ITEM_CATALOG[ing.id]?.name ?? ing.id}</span>
                                <span className={have >= need ? 'text-emerald-300' : 'text-red-400'}>
                                  {have}/{need}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-[#9fa4b5]">
                            <span>Batch Quantity</span>
                            <span className="font-mono-tabular text-[#f5efe4] font-semibold">
                              {granaryQty} / {Math.max(1, granaryMax)} max
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setBatchQty((q) => Math.max(1, q - 1))}
                              className="p-1.5 rounded bg-[#171c28] hover:bg-[#22293b] border border-[#2c3448] text-[#e5e1d8] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            {[1, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setBatchQty(Math.min(Math.max(1, granaryMax), n))}
                                className="px-2.5 py-1 rounded bg-[#171c28] hover:bg-[#22293b] border border-[#2c3448] text-xs font-mono-tabular text-[#d4cfc4] cursor-pointer whitespace-nowrap shrink-0"
                              >
                                x{n}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setBatchQty(Math.max(1, granaryMax))}
                              className="px-2.5 py-1 rounded bg-[#171c28] hover:bg-[#22293b] border border-[#2c3448] text-xs font-mono-tabular text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Max ({granaryMax})
                            </button>
                            <button
                              type="button"
                              onClick={() => setBatchQty((q) => Math.min(Math.max(1, granaryMax), q + 1))}
                              className="p-1.5 rounded bg-[#171c28] hover:bg-[#22293b] border border-[#2c3448] text-[#e5e1d8] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#222736] mt-4">
                        <button
                          type="button"
                          disabled={granaryMax <= 0}
                          onClick={() => {
                            const ok = onWinnowRecipe(activeGranaryRecipe.id, granaryQty);
                            if (ok) {
                              setFeedback({
                                ok: true,
                                text: `Winnowed ${out?.name ?? activeGranaryRecipe.outputId} x${totalYield}.`,
                              });
                              setBatchQty(1);
                            } else {
                              setFeedback({ ok: false, text: 'Not enough pack room or materials.' });
                            }
                          }}
                          className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1a1e29] disabled:text-[#5c6378] text-[#0d0f14] font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                        >
                          {granaryMax <= 0
                            ? 'No Harvest Available'
                            : `Winnow ${totalYield} ${out?.name ?? 'Seeds'}`}
                        </button>
                      </div>
                    </>
                  );
                })()
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

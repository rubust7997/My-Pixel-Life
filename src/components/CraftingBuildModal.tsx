import { useState } from 'react';
import { X, Hammer, Backpack, Lock } from 'lucide-react';
import { CharacterSave, HotbarSlot } from '../types/game';
import {
  CRAFTING_RECIPES,
  CraftingStationId,
  DISCOVERABLE_RECIPE_HINTS,
  FOOD_QUALITY_META,
  isRecipeDiscovered,
  ITEM_CATALOG,
} from '../engine/catalog';
import { BLUEPRINT_DEFS } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface CraftingBuildModalProps {
  character: CharacterSave;
  onCraft: (recipeId: string) => boolean;
  onAssignHotbar: (slotIdx: number, slot: HotbarSlot) => void;
  onUseConsumable: (itemId: string) => void;
  onClose: () => void;
}

type CraftCategoryFilter = 'all' | 'defense' | 'stations' | 'tools' | 'survival' | 'farming' | 'alchemy';

const STATION_LABELS: Record<CraftingStationId, string> = {
  campfire: 'Campfire / Hearth',
  bakery_oven: 'Bakery Oven',
  smelter: 'Stone Smelter',
  forge: 'Bastion Forge',
  anvil: 'Runic Anvil',
  mill: 'Granite Mill',
  carpenter_bench: 'Carpenter Bench',
  mason_bench: 'Stonemason Bench',
  tanning_vat: 'Tanning Vat',
  loom_bench: "Weaver's Loom",
  butcher_block: 'Butcher Block',
  smoke_rack: 'Smoke Rack',
  drying_rack: 'Drying Rack',
  salting_barrel: 'Brine Barrel',
  brewing_vat: 'Brewing Vat',
  apiary: 'Apiary Skep',
  apothecary_bench: 'Apothecary Bench',
};

export function CraftingBuildModal({
  character,
  onCraft,
  onAssignHotbar,
  onUseConsumable,
  onClose,
}: CraftingBuildModalProps) {
  const [craftTab, setCraftTab] = useState<'hand' | 'station'>('hand');
  const [cat, setCat] = useState<CraftCategoryFilter>('all');
  const [assigning, setAssigning] = useState<HotbarSlot | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  const filteredRecipes = CRAFTING_RECIPES.filter((r) => {
    const matchesTab = craftTab === 'hand' ? !r.station : Boolean(r.station);
    return matchesTab && (cat === 'all' || r.category === cat);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            <Hammer className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">Field Craft &amp; Arsenal</h2>
              <p className="text-xs text-[#9fa4b5]">
                Craft simple hand-made field gear here. Smelting, smithing, carpentry, cooking, tanning &amp; alchemy require visiting a workstation (E).
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {assigning && (
          <div className="bg-amber-500/15 border border-amber-500/40 rounded-lg p-3 flex items-center justify-between gap-3">
            <span className="text-xs text-amber-200 font-medium">
              Click a Hotbar Slot (1–9) to bind selection:
            </span>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    onAssignHotbar(i, assigning);
                    setAssigning(null);
                    setMsg(`Bound to Hotbar Slot ${i + 1}`);
                  }}
                  className="w-8 h-8 rounded bg-[#181d29] hover:bg-amber-500 hover:text-[#0d0f14] border border-amber-500/50 text-xs font-mono-tabular font-bold cursor-pointer"
                >
                  {i + 1}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAssigning(null)}
                className="px-2 text-xs text-[#9fa4b5] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {msg && <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/50 px-3 py-2 rounded">{msg}</div>}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Field Craft vs Station Guide */}
          <div className="md:col-span-7 space-y-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0b0d12] rounded-lg border border-[#242938]">
              <button
                type="button"
                onClick={() => setCraftTab('hand')}
                className={`py-1.5 px-3 rounded text-xs font-semibold cursor-pointer ${
                  craftTab === 'hand' ? 'bg-amber-500 text-[#0d0f14]' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                Field Craft (By Hand)
              </button>
              <button
                type="button"
                onClick={() => setCraftTab('station')}
                className={`py-1.5 px-3 rounded text-xs font-semibold cursor-pointer ${
                  craftTab === 'station' ? 'bg-[#23293a] text-amber-300' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                Workstation Recipes (Guide)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0b0d12] rounded-lg border border-[#242938]">
              {(['all', 'defense', 'stations', 'tools', 'survival', 'farming', 'alchemy'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`flex-1 py-1.5 px-2 rounded text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                    cat === c ? 'bg-[#23293a] text-amber-300' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {filteredRecipes.length === 0 ? (
                <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-4 text-xs text-[#9fa4b5]">
                  No {craftTab === 'hand' ? 'hand-crafted' : 'workstation'} recipes in this category.
                </div>
              ) : (
                filteredRecipes.map((rec) => {
                  const out = ITEM_CATALOG[rec.outputId];
                  const displayName = rec.outputArmor?.name ?? out?.name ?? rec.outputId;
                  const hasBlueprint =
                    !rec.requiredBlueprint ||
                    (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
                  const discovered = isRecipeDiscovered(character, rec.id);
                  const hasIngredients = rec.ingredients.every((ing) => countOf(ing.id) >= ing.count);
                  const canCraft = !rec.station && hasBlueprint && discovered && hasIngredients;
                  const discoveryHint = DISCOVERABLE_RECIPE_HINTS[rec.id]?.hint;
                  return (
                    <div
                      key={rec.id}
                      className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {ITEM_SPRITES[rec.outputId] && (
                          <div className="w-9 h-9 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0 mt-0.5">
                            <PixelCanvasIcon grid={ITEM_SPRITES[rec.outputId]} size={26} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#f5efe4] flex flex-wrap items-center gap-1.5">
                            <span>
                              {displayName}{' '}
                              <span className="text-amber-300 font-mono-tabular">x{rec.outputCount}</span>
                            </span>
                            {rec.outputArmor && (
                              <span className="text-[10px] font-mono-tabular text-sky-300 bg-sky-950/50 border border-sky-700/40 px-1.5 py-0.5 rounded">
                                +{rec.outputArmor.defense} Def · +{rec.outputArmor.warmthBonus} Cold
                              </span>
                            )}
                            {!hasBlueprint && rec.requiredBlueprint && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 bg-amber-950/50 border border-amber-700/50 px-1.5 py-0.5 rounded">
                                <Lock className="w-3 h-3" />
                                Blueprint: {BLUEPRINT_DEFS[rec.requiredBlueprint]?.name ?? rec.requiredBlueprint}
                              </span>
                            )}
                            {!discovered && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 bg-amber-950/50 border border-amber-700/50 px-1.5 py-0.5 rounded">
                                <Lock className="w-3 h-3" />
                                Undiscovered
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#9fa4b5] mt-0.5">
                            {!discovered && discoveryHint ? discoveryHint : out?.description}
                          </div>
                          {rec.bonusOutputs && rec.bonusOutputs.length > 0 && (
                            <div className="text-[11px] text-amber-200/80 mt-1">
                              Also yields:{' '}
                              {rec.bonusOutputs
                                .map((b) => `${ITEM_CATALOG[b.id]?.name ?? b.id} x${b.count}`)
                                .join(' · ')}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] font-mono-tabular">
                            {rec.ingredients.map((ing) => {
                              const have = countOf(ing.id);
                              return (
                                <span key={ing.id} className={have >= ing.count ? 'text-emerald-300' : 'text-red-400'}>
                                  {ITEM_CATALOG[ing.id]?.name ?? ing.id}: {have}/{ing.count}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      {rec.station ? (
                        <div className="px-2.5 py-1.5 rounded bg-[#161a25] border border-[#2a3145] text-[11px] text-amber-200/90 font-medium text-right shrink-0">
                          Use {STATION_LABELS[rec.station]}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() => {
                            if (onCraft(rec.id)) setMsg(`Crafted ${displayName} x${rec.outputCount}`);
                          }}
                          className={`px-3.5 py-2 rounded text-xs font-semibold shrink-0 ${
                            canCraft
                              ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                              : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                          }`}
                        >
                          {!hasBlueprint ? 'Locked' : !discovered ? 'Undiscovered' : 'Craft'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Backpack, Custom Weapons & Spells */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#b8b3a8]">
              <Backpack className="w-4 h-4 text-amber-400" />
              <span>Arsenal &amp; Satchel (Click to Bind to Hotbar)</span>
            </div>

            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {character.weapons.map((w) => (
                <div
                  key={w.id}
                  className="bg-[#0b0d12] border border-[#252b3b] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelCanvasIcon grid={w.sprite} size={24} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#f5efe4] truncate">{w.name}</div>
                      <div className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                        {w.kind} · {w.damage} DMG
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssigning({ kind: 'weapon', refId: w.id })}
                    className="px-2.5 py-1 rounded bg-[#1b202e] hover:bg-[#262d40] text-[11px] text-amber-300 cursor-pointer"
                  >
                    Bind
                  </button>
                </div>
              ))}

              {character.spells.map((sp) => (
                <div
                  key={sp.id}
                  className="bg-[#0b0d12] border border-[#252b3b] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelCanvasIcon grid={sp.sprite} size={24} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-purple-200 truncate">{sp.name}</div>
                      <div className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                        {sp.delivery} · {sp.damage} DMG · {sp.manaCost} MP
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssigning({ kind: 'spell', refId: sp.id })}
                    className="px-2.5 py-1 rounded bg-[#1b202e] hover:bg-[#262d40] text-[11px] text-purple-300 cursor-pointer"
                  >
                    Bind
                  </button>
                </div>
              ))}

              {character.inventory.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0b0d12] border border-[#252b3b] rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {ITEM_SPRITES[item.id] && <PixelCanvasIcon grid={ITEM_SPRITES[item.id]} size={24} />}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#e5e1d8] truncate flex items-center gap-1.5">
                        <span className="truncate">
                          {item.name} <span className="font-mono-tabular text-amber-300">x{item.count}</span>
                        </span>
                        {item.quality && item.quality !== 'common' && (
                          <span
                            className={`text-[9px] px-1 py-0.5 rounded border shrink-0 ${FOOD_QUALITY_META[item.quality].badgeColor}`}
                          >
                            {FOOD_QUALITY_META[item.quality].label}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8d93a6] truncate">
                        {item.category}
                        {item.perishDays && (
                          <span
                            className={`ml-1.5 font-mono-tabular ${
                              (item.freshness ?? 100) >= 60
                                ? 'text-emerald-300'
                                : (item.freshness ?? 100) >= 25
                                  ? 'text-amber-300'
                                  : 'text-red-400'
                            }`}
                          >
                            · {Math.round(item.freshness ?? 100)}% fresh
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.category === 'consumable' && (
                      <button
                        type="button"
                        onClick={() => onUseConsumable(item.id)}
                        className="px-2.5 py-1 rounded bg-emerald-900/50 hover:bg-emerald-800/60 text-[11px] text-emerald-200 cursor-pointer"
                      >
                        Use
                      </button>
                    )}
                    {item.category !== 'resource' && item.category !== 'ammo' && (
                      <button
                        type="button"
                        onClick={() => setAssigning({ kind: 'item', itemId: item.id })}
                        className="px-2.5 py-1 rounded bg-[#1b202e] hover:bg-[#262d40] text-[11px] text-amber-300 cursor-pointer"
                      >
                        Bind
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

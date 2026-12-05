import { useMemo, useState } from 'react';
import { X, Lock, Hammer } from 'lucide-react';
import { CharacterSave } from '../types/game';
import {
  CRAFTING_RECIPES,
  DISCOVERABLE_RECIPE_HINTS,
  isRecipeDiscovered,
  ITEM_CATALOG,
} from '../engine/catalog';
import { BLUEPRINT_DEFS } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

interface CraftingBuildModalProps {
  character: CharacterSave;
  onCraft: (recipeId: string) => boolean;
  onClose: () => void;
}

type CraftCategoryFilter = 'all' | 'stations' | 'survival' | 'defense' | 'tools' | 'farming' | 'alchemy';

export function CraftingBuildModal({
  character,
  onCraft,
  onClose,
}: CraftingBuildModalProps) {
  const [cat, setCat] = useState<CraftCategoryFilter>('all');
  const [msg, setMsg] = useState<string | null>(null);

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;

  // Strictly real-world hand-craftable field recipes (no workstation required).
  const handRecipes = useMemo(() => CRAFTING_RECIPES.filter((r) => !r.station), []);

  const categoriesAvailable = useMemo(() => {
    const present = new Set(handRecipes.map((r) => r.category));
    return (['all', 'stations', 'survival', 'defense', 'tools', 'farming', 'alchemy'] as const).filter(
      (c) => c === 'all' || present.has(c)
    );
  }, [handRecipes]);

  const filteredRecipes = useMemo(
    () => handRecipes.filter((r) => cat === 'all' || r.category === cat),
    [handRecipes, cat]
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="craft" size={24} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f5e7c6]">Field Craft (By Hand)</h2>
              <p className="text-xs text-[#bfa989]">
                Only simple items you can assemble bare-handed in the wild. All refined work belongs at its physical workbench.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close field craft"
            className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="px-5 py-2.5 rpg-tex-stone border-b border-[#4a3925] flex flex-wrap items-center gap-1.5 shrink-0">
          {categoriesAvailable.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3 py-1 text-xs font-medium capitalize cursor-pointer whitespace-nowrap ${
                cat === c
                  ? 'bg-[#362617] text-[#f5d88f] border border-[#b89152]'
                  : 'bg-[#17120e] text-[#a89275] border border-[#3a2d1e] hover:text-[#f2e6cf]'
              }`}
            >
              {c === 'all' ? `All (${handRecipes.length})` : c === 'stations' ? 'Field Camps' : c}
            </button>
          ))}
        </div>

        {msg && (
          <div className="mx-5 mt-3 text-xs text-[#a8ebc0] bg-[#16301f] border border-[#458a5a] px-3 py-2 shrink-0">
            {msg}
          </div>
        )}

        {/* Recipe List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {filteredRecipes.length === 0 ? (
            <div className="rpg-inset p-5 text-xs text-[#a89275] text-center">
              No bare-handed recipes in this category.
            </div>
          ) : (
            filteredRecipes.map((rec) => {
              const out = ITEM_CATALOG[rec.outputId];
              const displayName = rec.outputArmor?.name ?? out?.name ?? rec.outputId;
              const hasBlueprint =
                !rec.requiredBlueprint ||
                (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
              const discovered = isRecipeDiscovered(character, rec.id);
              const missing = rec.ingredients
                .map((ing) => ({
                  name: ITEM_CATALOG[ing.id]?.name ?? ing.id,
                  need: Math.max(0, ing.count - countOf(ing.id)),
                }))
                .filter((m) => m.need > 0);
              const hasIngredients = missing.length === 0;
              const canCraft = hasBlueprint && discovered && hasIngredients;
              const discoveryHint = DISCOVERABLE_RECIPE_HINTS[rec.id]?.hint;

              return (
                <div
                  key={rec.id}
                  className="rpg-inset p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0 mt-0.5">
                      {ITEM_SPRITES[rec.outputId] ? (
                        <PixelCanvasIcon grid={ITEM_SPRITES[rec.outputId]} size={28} />
                      ) : (
                        <Hammer className="w-4 h-4 text-[#a89275]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-display font-bold text-[#f5e7c6] flex flex-wrap items-center gap-2">
                        <span>
                          {displayName}{' '}
                          <span className="text-[#f2cf78] font-mono-tabular text-xs">×{rec.outputCount}</span>
                        </span>
                        {!hasBlueprint && rec.requiredBlueprint && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#f2cf78]">
                            <Lock className="w-3 h-3" />
                            Requires {BLUEPRINT_DEFS[rec.requiredBlueprint]?.name ?? rec.requiredBlueprint}
                          </span>
                        )}
                        {!discovered && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#f2cf78]">
                            <Lock className="w-3 h-3" />
                            Undiscovered
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#bfa989] mt-0.5">
                        {!discovered && discoveryHint ? discoveryHint : out?.description}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-[11px] font-mono-tabular">
                        {rec.ingredients.map((ing) => {
                          const have = countOf(ing.id);
                          return (
                            <span key={ing.id} className={have >= ing.count ? 'text-[#87d699]' : 'text-[#f07668]'}>
                              {ITEM_CATALOG[ing.id]?.name ?? ing.id} {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => {
                        if (onCraft(rec.id)) {
                          setMsg(`Crafted ${displayName} ×${rec.outputCount} by hand.`);
                        }
                      }}
                      className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                        canCraft
                          ? 'rpg-btn-gold text-[#fbf2dc] cursor-pointer'
                          : 'bg-[#120e0b] border border-[#2c2218] text-[#6e5d49] cursor-not-allowed'
                      }`}
                    >
                      {!hasBlueprint ? 'Locked' : !discovered ? 'Unknown' : 'Craft'}
                    </button>
                    {!hasIngredients && hasBlueprint && discovered && (
                      <span className="text-[10px] font-mono-tabular text-[#e07e72] text-right max-w-[140px] truncate">
                        Short {missing[0].need} {missing[0].name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Station Reminder */}
        <div className="px-5 py-2.5 rpg-tex-stone border-t border-[#4a3925] text-[11px] text-[#a89275] shrink-0">
          Need furniture, masonry, forged arms, cloth, baked loaves, brewed ale, leatherwork, or potions? Approach the matching station (Carpenter Bench, Stonemason Bench, Smelter, Bastion Forge, Loom, Tanning Vat, Oven, Brewing Vat, or Apothecary Bench) and press <span className="font-mono-tabular text-[#f2cf78]">E</span>.
        </div>
      </div>
    </div>
  );
}

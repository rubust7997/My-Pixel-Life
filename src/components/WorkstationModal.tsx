import { useState } from 'react';
import { X, Flame, Hammer, Palette, CircleDot, Lock, Wrench, FlaskConical, Utensils } from 'lucide-react';
import { CharacterSave, WorkstationKind } from '../types/game';
import { CRAFTING_RECIPES, CraftingStationId, ITEM_CATALOG } from '../engine/catalog';
import { BLUEPRINT_DEFS } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { StudioEditTarget } from './PixelStudioModal';

interface WorkstationModalProps {
  kind: WorkstationKind;
  character: CharacterSave;
  onCraftRecipe: (recipeId: string) => boolean;
  onHardenEquipped: (kind: 'weapon' | 'shield' | 'armor', id: string) => { ok: boolean; message: string };
  onOpenForgeStudio: () => void;
  onOpenAnvilCustomize: (target: StudioEditTarget) => void;
  onClose: () => void;
}

type ModalStationKey = CraftingStationId | 'hearth';

const STATION_META: Record<ModalStationKey, { title: string; desc: string; verb: string }> = {
  campfire: {
    title: 'Campfire',
    desc: 'Roast hunted meat & fish, simmer broths, bake trail bread, and warm tallow balm over open flames.',
    verb: 'Cook',
  },
  hearth: {
    title: 'Sanctuary Hearth',
    desc: 'Roar of the central hearth fire. Cook hearty meals, bake loaves, and simmer broths.',
    verb: 'Cook',
  },
  smelter: {
    title: 'Stone Smelter',
    desc: 'Refine Raw Copper & Iron Ore into ingots, fire clay bricks, and fuse Runesteel alloys.',
    verb: 'Smelt',
  },
  forge: {
    title: 'Bastion Forge',
    desc: 'Heat ingots to forge custom weapons, shields, armor, iron tools, and fletched bolts.',
    verb: 'Forge',
  },
  anvil: {
    title: 'Runic Anvil',
    desc: 'Reshape & harden your currently equipped weapon, shield, or armor.',
    verb: 'Work',
  },
  mill: {
    title: 'Granite Millstone',
    desc: 'Rotary stone quern for grinding harvested wheat into fine flour and night-moss into arcane powder.',
    verb: 'Mill',
  },
  carpenter_bench: {
    title: 'Carpenter Sawhorse Bench',
    desc: 'Plane sawn plank walls, shingle roofs, timber floors, doors, masonry walls, and oak furnishings.',
    verb: 'Build',
  },
  tanning_vat: {
    title: 'Bark Tanning Vat & Loom',
    desc: 'Soak raw hides in pine resin, weave wool & flax into cloth, and stitch fur coats.',
    verb: 'Tan',
  },
  butcher_block: {
    title: 'Oak Butcher Block',
    desc: 'Dress hunted carcasses into prime meat cuts, raw hides, pelts, tallow fat, and trophies.',
    verb: 'Dress',
  },
  smoke_rack: {
    title: 'Timber Smoke Rack',
    desc: 'Smoke pork, meat, and every freshwater catch over wood fuel into long-keeping food.',
    verb: 'Smoke',
  },
  drying_rack: {
    title: 'Timber Drying Rack',
    desc: 'Air-dry every freshwater catch into light, long-keeping travel food without fuel.',
    verb: 'Dry',
  },
  salting_barrel: {
    title: 'Brine Preservation Barrel',
    desc: 'Pack meat, fish, and winter cabbage in salt brine or age milk into cellar cheese.',
    verb: 'Preserve',
  },
  apothecary_bench: {
    title: 'Apothecary Herb Bench',
    desc: 'Compound poppy poultices, herbal tonics, and luminous mana phials.',
    verb: 'Brew',
  },
};

const VALID_STATIONS = new Set<ModalStationKey>(Object.keys(STATION_META) as ModalStationKey[]);

export function WorkstationModal({
  kind,
  character,
  onCraftRecipe,
  onHardenEquipped,
  onOpenForgeStudio,
  onOpenAnvilCustomize,
  onClose,
}: WorkstationModalProps) {
  const [msg, setMsg] = useState<string | null>(null);
  const stationKey: ModalStationKey = VALID_STATIONS.has(kind as ModalStationKey)
    ? (kind as ModalStationKey)
    : 'forge';
  const recipeStation: CraftingStationId = stationKey === 'hearth' ? 'campfire' : stationKey;
  const meta = STATION_META[stationKey];

  const countOf = (id: string) => character.inventory.find((i) => i.id === id)?.count ?? 0;
  const recipes = CRAFTING_RECIPES.filter((r) => r.station === recipeStation);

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

  const equippedGearList: {
    kind: 'weapon' | 'shield' | 'armor';
    tab: 'weapon' | 'shield' | 'armor';
    id: string;
    name: string;
    statLine: string;
    temperLevel: number;
    isUnique?: boolean;
    sprite: string[];
  }[] = [];

  if (equippedWeapon) {
    equippedGearList.push({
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
    equippedGearList.push({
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
    equippedGearList.push({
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
      equippedGearList.push({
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

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            {(stationKey === 'campfire' ||
              stationKey === 'hearth' ||
              stationKey === 'smelter' ||
              stationKey === 'smoke_rack') && <Flame className="w-5 h-5 text-amber-400" />}
            {stationKey === 'forge' && <Hammer className="w-5 h-5 text-amber-400" />}
            {stationKey === 'carpenter_bench' && <Wrench className="w-5 h-5 text-amber-400" />}
            {stationKey === 'anvil' && <Palette className="w-5 h-5 text-amber-400" />}
            {stationKey === 'mill' && <CircleDot className="w-5 h-5 text-amber-400" />}
            {stationKey === 'drying_rack' && <CircleDot className="w-5 h-5 text-amber-400" />}
            {stationKey === 'butcher_block' && <Utensils className="w-5 h-5 text-amber-400" />}
            {(stationKey === 'apothecary_bench' ||
              stationKey === 'tanning_vat' ||
              stationKey === 'salting_barrel') && <FlaskConical className="w-5 h-5 text-amber-400" />}
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">{meta.title}</h2>
              <p className="text-xs text-[#9fa4b5]">{meta.desc}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {msg && (
          <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/50 px-3 py-2 rounded">
            {msg}
          </div>
        )}

        {stationKey === 'forge' && (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3.5 space-y-2.5">
            <div className="text-sm font-semibold text-[#f5efe4]">Forge Brand-New Arms &amp; Armor</div>
            <p className="text-xs text-[#9fa4b5]">
              Smelt ingots and cast new weapons, shields, and armor pieces scaled by your Forging skill (Lv.{character.stats.forging}) and character level.
            </p>
            <button
              type="button"
              onClick={onOpenForgeStudio}
              className="w-full py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs cursor-pointer"
            >
              Open Forge Studio (Craft New Gear)
            </button>
          </div>
        )}

        {stationKey === 'anvil' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#9fa4b5] px-1">
              <span>Currently Equipped Gear (Max Harden +5)</span>
              <span className="font-mono-tabular">
                Iron Ingots: <span className="text-amber-300">{countOf('iron_ingot')}</span> · Wood: <span className="text-amber-300">{countOf('wood')}</span>
              </span>
            </div>

            {equippedGearList.length === 0 ? (
              <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-4 text-xs text-[#9fa4b5]">
                Equip a weapon, shield, or armor piece first to customize or harden it on the anvil.
              </div>
            ) : (
              equippedGearList.map((item) => {
                const canHarden = !item.isUnique && item.temperLevel < 5 && countOf('iron_ingot') >= 1 && countOf('wood') >= 1;
                return (
                  <div
                    key={item.id}
                    className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded bg-[#141824] border border-[#2c3347] flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={item.sprite} size={30} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#f5efe4] truncate">
                          {item.name}{' '}
                          {item.temperLevel > 0 && (
                            <span className="text-amber-300 font-mono-tabular text-xs">+{item.temperLevel} Hardened</span>
                          )}
                        </div>
                        <div className="text-xs text-[#9fa4b5] font-mono-tabular">
                          {item.statLine} · {item.isUnique ? 'Unique Relic (Immutable)' : 'Cost: 1 Iron Ingot · 1 Wood'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.isUnique ? (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-300 px-2.5 py-1.5">
                          <Lock className="w-3.5 h-3.5" /> Locked
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenAnvilCustomize({ tab: item.tab, itemId: item.id })}
                            className="px-3 py-1.5 rounded bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-xs font-semibold text-[#e5e1d8] cursor-pointer"
                          >
                            Customize Shape
                          </button>
                          <button
                            type="button"
                            disabled={!canHarden}
                            onClick={() => {
                              const res = onHardenEquipped(item.kind, item.id);
                              setMsg(res.message);
                            }}
                            className={`px-3 py-1.5 rounded text-xs font-semibold ${
                              canHarden
                                ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                                : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                            }`}
                          >
                            {item.temperLevel >= 5 ? 'Maxed' : 'Harden'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {recipes.length > 0 && (
          <div className="space-y-2">
            {recipes.map((rec) => {
              const out = ITEM_CATALOG[rec.outputId];
              const displayName = rec.outputArmor?.name ?? out?.name ?? rec.outputId;
              const hasBlueprint =
                !rec.requiredBlueprint ||
                (character.knownBlueprints ?? []).includes(rec.requiredBlueprint);
              const canCraft =
                hasBlueprint && rec.ingredients.every((ing) => countOf(ing.id) >= ing.count);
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
                      <div className="text-sm font-semibold text-[#f5efe4] flex flex-wrap items-center gap-2">
                        <span>
                          {displayName} <span className="text-amber-300 font-mono-tabular">x{rec.outputCount}</span>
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
                      </div>
                      <div className="text-xs text-[#9fa4b5] mt-0.5">{out?.description}</div>
                      {rec.bonusOutputs && rec.bonusOutputs.length > 0 && (
                        <div className="text-[11px] text-amber-200/80 mt-1">
                          Also yields:{' '}
                          {rec.bonusOutputs
                            .map(
                              (b) =>
                                `${ITEM_CATALOG[b.id]?.name ?? b.id} x${b.count}${b.chance ? ` (${Math.round(b.chance * 100)}%)` : ''}`
                            )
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
                  <button
                    type="button"
                    disabled={!canCraft}
                    onClick={() => {
                      if (onCraftRecipe(rec.id)) {
                        setMsg(`Produced ${displayName} x${rec.outputCount}`);
                      }
                    }}
                    className={`px-3.5 py-2 rounded text-xs font-semibold shrink-0 ${
                      canCraft
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                        : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                    }`}
                  >
                    {!hasBlueprint ? 'Locked' : meta.verb}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}


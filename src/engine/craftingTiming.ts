import { CraftingRecipe, CraftingStationId } from './catalog';

export type CraftStationVisualKind = CraftingStationId | 'hearth' | 'hand';

const STATION_BASE_MS: Record<CraftStationVisualKind, number> = {
  hand: 1900,
  campfire: 2900,
  hearth: 2900,
  bakery_oven: 3900,
  smelter: 3500,
  forge: 3400,
  anvil: 2600,
  mill: 2400,
  carpenter_bench: 2600,
  mason_bench: 2900,
  tanning_vat: 3400,
  loom_bench: 2800,
  butcher_block: 2400,
  smoke_rack: 3600,
  drying_rack: 3200,
  salting_barrel: 2700,
  brewing_vat: 3800,
  apiary: 2600,
  apothecary_bench: 2800,
};

const STATION_ACTION_VERB: Record<CraftStationVisualKind, string> = {
  hand: 'Crafting by hand',
  campfire: 'Roasting & simmering over embers',
  hearth: 'Cooking at the Hearth',
  bakery_oven: 'Baking inside stone brick oven',
  smelter: 'Smelting ore in crucible',
  forge: 'Hammering heated iron at forge',
  anvil: 'Tempering steel on anvil',
  mill: 'Grinding between granite stones',
  carpenter_bench: 'Sawing & joinery at bench',
  mason_bench: 'Chiseling dressed stonework',
  tanning_vat: 'Curing hides in bark vat',
  loom_bench: 'Weaving warp & weft',
  butcher_block: 'Dressing cuts on butcher block',
  smoke_rack: 'Slow-smoking over hardwood',
  drying_rack: 'Sun-curing on drying frame',
  salting_barrel: 'Packing layers in brine salt',
  brewing_vat: 'Steeping mash in copper vat',
  apiary: 'Rendering honeycomb & beeswax',
  apothecary_bench: 'Compounding herbs & pestle',
};

export function getRecipeCraftDurationMs(
  recipe: Pick<CraftingRecipe, 'station' | 'outputId' | 'outputArmor'>,
  qty = 1
): number {
  const station: CraftStationVisualKind = recipe.station ?? 'hand';
  let base = STATION_BASE_MS[station] ?? 2600;

  if (recipe.outputArmor) {
    base += 1100;
  } else if (
    recipe.outputId.includes('stew') ||
    recipe.outputId.includes('pie') ||
    recipe.outputId.includes('cake') ||
    recipe.outputId.includes('roast') ||
    recipe.outputId.includes('mead')
  ) {
    base += 650;
  } else if (recipe.outputId.includes('runesteel') || recipe.outputId.includes('mythril')) {
    base += 800;
  }

  const clampedQty = Math.max(1, Math.min(99, Math.floor(qty)));
  // Smooth multi-batch scaling (additional items overlap in oven/vat/smelter)
  const scaled = base * (1 + (clampedQty - 1) * 0.42);
  return Math.round(Math.min(18000, scaled));
}

export function getStationProcessLabel(
  station: CraftStationVisualKind | undefined,
  itemName: string,
  qty = 1
): string {
  const key: CraftStationVisualKind = station ?? 'hand';
  const verb = STATION_ACTION_VERB[key] ?? 'Working';
  return qty > 1 ? `${verb}: ${itemName} ×${qty}` : `${verb}: ${itemName}`;
}

export function getConsumableTimingMeta(
  itemId: string,
  itemName: string,
  opts: {
    isRecipeBook?: boolean;
    restoreMana?: number;
    healHp?: number;
    restoreFood?: number;
    restoreWarmth?: number;
  }
): {
  kind: 'eat' | 'drink' | 'remedy' | 'study';
  durationSec: number;
  label: string;
  accentColor: string;
} {
  if (opts.isRecipeBook) {
    const isPhrasebook = itemId.startsWith('phrasebook_');
    const isMasterTome = itemId.startsWith('tome_');
    return {
      kind: 'study',
      durationSec: isPhrasebook ? 1.6 : isMasterTome ? 3.6 : 2.6,
      label: isPhrasebook
        ? `Reviewing ${itemName}...`
        : isMasterTome
          ? `Deciphering ${itemName}...`
          : `Studying ${itemName}...`,
      accentColor: isMasterTome ? '#c99df2' : '#f7d66d',
    };
  }

  const lower = `${itemId} ${itemName}`.toLowerCase();

  if (lower.includes('whetstone') || lower.includes('blade_oil') || lower.includes('blade oil')) {
    return {
      kind: 'remedy',
      durationSec: 1.35,
      label: lower.includes('whetstone') ? `Honing edge with ${itemName}...` : `Coating steel with ${itemName}...`,
      accentColor: lower.includes('ember') ? '#ff9d47' : '#f0cf7b',
    };
  }

  const isDrink =
    lower.includes('mead') ||
    lower.includes('ale') ||
    lower.includes('cider') ||
    lower.includes('wine') ||
    lower.includes('milk') ||
    lower.includes('vial') ||
    lower.includes('tonic') ||
    lower.includes('elixir') ||
    lower.includes('philter') ||
    lower.includes('draught') ||
    lower.includes('cordial') ||
    lower.includes('broth');
  const isRemedy =
    lower.includes('salve') ||
    lower.includes('bandage') ||
    lower.includes('balm') ||
    ((opts.healHp ?? 0) >= 35 && !(opts.restoreFood && opts.restoreFood > 0));

  if (isDrink && !lower.includes('broth')) {
    return {
      kind: 'drink',
      durationSec: lower.includes('milk') ? 1.8 : 2.1,
      label: `Drinking ${itemName}...`,
      accentColor: (opts.restoreMana ?? 0) > 0 ? '#7ad4f5' : '#f2b857',
    };
  }

  if (isRemedy) {
    return {
      kind: 'remedy',
      durationSec: itemId === 'salve_bandage' ? 1.4 : 2.0,
      label: `Applying ${itemName}...`,
      accentColor: '#7be09c',
    };
  }

  // Hearty hot meals/stews/roasts take longer to eat than snacks/berries
  const food = opts.restoreFood ?? 0;
  let durationSec = 2.0;
  if (food >= 55 || lower.includes('stew') || lower.includes('roast') || lower.includes('pie')) {
    durationSec = 3.2;
  } else if (food >= 32 || lower.includes('bread') || lower.includes('loaf') || lower.includes('cheese')) {
    durationSec = 2.5;
  } else if (food <= 16 || lower.includes('berry') || lower.includes('berries') || lower.includes('apple')) {
    durationSec = 1.6;
  }

  return {
    kind: 'eat',
    durationSec,
    label: `Eating ${itemName}...`,
    accentColor: '#e8a856',
  };
}

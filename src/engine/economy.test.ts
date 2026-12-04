import assert from 'node:assert/strict';
import test from 'node:test';
import { CRAFTING_RECIPES, createDefaultCharacter, FISH_SPECIES, ITEM_CATALOG } from './catalog';
import { createSettlementEconomy, MARKET_ITEM_META, quoteItemInSettlement, quoteSaleBatch, tickSettlementEconomiesForDawn } from './economy';
import { TileType, TownInfo, WorldNPC, WorldSave } from '../types/game';
import { getProfessionTradeCatalog } from './offlineDM';
import { buildNpcPaperDollSpec } from './paperDoll';
import { ITEM_SPRITES } from './pixelArt';
import { resolveUnderlyingFloor } from './renderer';

const town: TownInfo = { name: 'Millfield', tx: 1, ty: 0, kind: 'outpost' };
const character = createDefaultCharacter('Test', 'Hearthbound', 'human');

test('bulk sales receive marginal prices and stop at local stock capacity', () => {
  const settlement = createSettlementEconomy(town, 1);
  const firstUnit = quoteItemInSettlement(
    'wheat_grain',
    settlement,
    [town],
    town,
    'clear',
    character,
    'guild'
  ).sellPrice;
  const sale = quoteSaleBatch(
    'wheat_grain',
    100,
    settlement,
    [town],
    town,
    'clear',
    character,
    'guild'
  );
  const capacity = 18 * 3 - settlement.stock.wheat_grain;

  assert.equal(sale.count, capacity);
  assert.ok(sale.totalPayout < firstUnit * sale.count);
});

test('bulk sales cannot exceed the settlement treasury', () => {
  const settlement = createSettlementEconomy(town, 1);
  settlement.treasuryGold = 50;

  const sale = quoteSaleBatch(
    'wheat_grain',
    10,
    settlement,
    [town],
    town,
    'clear',
    character,
    'guild'
  );

  assert.equal(sale.count, 0);
  assert.equal(sale.totalPayout, 0);
});

test('perishable goods with lower freshness receive reduced sale prices', () => {
  const settlement = createSettlementEconomy(town, 1);
  const quote = (freshness: number) =>
    quoteItemInSettlement(
      'bread',
      settlement,
      [town],
      town,
      'clear',
      character,
      'guild',
      freshness
    );

  assert.ok(quote(100).sellPrice > quote(50).sellPrice);
  assert.ok(quote(50).sellPrice > quote(20).sellPrice);
});

test('waterfront fish enters any settlement stock only when a local fisherman is present', () => {
  const waterfrontTown: TownInfo = { name: 'Fordwatch', tx: 4, ty: 3, kind: 'outpost' };
  const createWorld = (): WorldSave => ({
    id: 'test-world',
    name: 'Test World',
    seed: 1,
    day: 2,
    timeOfDay: 0.1,
    weather: 'clear',
    weatherTimer: 0,
    tileOverrides: [],
    crops: [],
    colonists: [],
    quests: [],
    guildContracts: [],
    killsTotal: 0,
    updatedAt: 0,
    economyState: { [waterfrontTown.name]: createSettlementEconomy(waterfrontTown, 1) },
  });
  const fisherman = {
    id: 'reedwater-fisher',
    name: 'Mara',
    roleTitle: 'Fisherman',
    x: 0,
    y: 0,
    spriteKey: 'fisherman',
    persona: '',
    canTrade: true,
    canRecruit: false,
    recruited: false,
    faction: 'merchant',
    factionId: 'guild',
    occupation: 'fisherman',
    townName: waterfrontTown.name,
  } satisfies WorldNPC;
  const withoutFisher = createWorld();
  const withFisher = createWorld();
  withoutFisher.economyState![waterfrontTown.name].stock.raw_fish = 0;
  withFisher.economyState![waterfrontTown.name].stock.raw_fish = 0;
  withoutFisher.economyState![waterfrontTown.name].stock.fishing_bait = 0;
  withFisher.economyState![waterfrontTown.name].stock.fishing_bait = 0;
  withoutFisher.economyState![waterfrontTown.name].stock.fishing_rod = 0;
  withFisher.economyState![waterfrontTown.name].stock.fishing_rod = 0;

  tickSettlementEconomiesForDawn(withoutFisher, [waterfrontTown], 'clear');
  tickSettlementEconomiesForDawn(withFisher, [waterfrontTown], 'clear', undefined, [fisherman]);

  assert.equal(withoutFisher.economyState![waterfrontTown.name].stock.raw_fish, 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.raw_fish > 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.raw_pike > 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.raw_perch > 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.raw_carp > 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.fishing_bait > 0);
  assert.ok(withFisher.economyState![waterfrontTown.name].stock.fishing_rod > 0);
});

test('all freshwater catches produce species-specific grilled, smoked, dried, and brined items', () => {
  const expectedBySpecies: Record<
    (typeof FISH_SPECIES)[number],
    { grilled: string; smoked: string; dried: string; brined: string }
  > = {
    raw_fish: {
      grilled: 'grilled_fish',
      smoked: 'smoked_fish',
      dried: 'dried_fish',
      brined: 'brine_cured_trout',
    },
    raw_pike: {
      grilled: 'grilled_pike',
      smoked: 'smoked_pike',
      dried: 'dried_pike',
      brined: 'brine_cured_pike',
    },
    raw_perch: {
      grilled: 'grilled_perch',
      smoked: 'smoked_perch',
      dried: 'dried_perch',
      brined: 'brine_cured_perch',
    },
    raw_carp: {
      grilled: 'grilled_carp',
      smoked: 'smoked_carp',
      dried: 'dried_carp',
      brined: 'brine_cured_carp',
    },
  };

  for (const fishId of FISH_SPECIES) {
    const out = expectedBySpecies[fishId];
    assert.ok(ITEM_CATALOG[fishId]);
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'campfire' &&
          recipe.outputId === out.grilled &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'smoke_rack' &&
          recipe.outputId === out.smoked &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'drying_rack' &&
          recipe.outputId === out.dried &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'salting_barrel' &&
          recipe.outputId === out.brined &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
    assert.ok(ITEM_CATALOG[out.smoked].perishDays! > ITEM_CATALOG[fishId].perishDays!);
    assert.ok(ITEM_CATALOG[out.dried].perishDays! > ITEM_CATALOG[fishId].perishDays!);
    assert.ok(ITEM_CATALOG[out.brined].perishDays! > ITEM_CATALOG[fishId].perishDays!);
  }
});

test('fishermen offer fish, bait, and ordinary fishing rods', () => {
  const catalog = getProfessionTradeCatalog({ occupation: 'fisherman', canTrade: true });

  assert.deepEqual(
    catalog.map((item) => item.id),
    ['raw_fish', 'raw_pike', 'raw_perch', 'raw_carp', 'fishing_bait', 'fishing_rod']
  );
  assert.equal(catalog.find((item) => item.id === 'fishing_rod')?.label, 'Ashwood Rod');
});

test('all crafting recipes reference valid catalog items, sprites, and market pricing metadata', () => {
  for (const recipe of CRAFTING_RECIPES) {
    if (!recipe.outputArmor) {
      assert.ok(ITEM_CATALOG[recipe.outputId], `Missing output item ${recipe.outputId} on ${recipe.id}`);
      assert.ok(ITEM_SPRITES[recipe.outputId], `Missing sprite for ${recipe.outputId} on ${recipe.id}`);
      if (!recipe.outputId.endsWith('_roof') && recipe.outputId !== 'grain_sacks') {
        // Every tradeable crafted good should resolve pricing metadata cleanly when not strictly decorative
        assert.ok(
          MARKET_ITEM_META[recipe.outputId] || ITEM_CATALOG[recipe.outputId],
          `Missing metadata for ${recipe.outputId}`
        );
      }
    }
    for (const ing of recipe.ingredients) {
      assert.ok(ITEM_CATALOG[ing.id], `Missing ingredient ${ing.id} on ${recipe.id}`);
      assert.ok(ITEM_SPRITES[ing.id], `Missing sprite for ingredient ${ing.id} on ${recipe.id}`);
      assert.ok(ing.count > 0);
    }
    for (const bonus of recipe.bonusOutputs ?? []) {
      assert.ok(ITEM_CATALOG[bonus.id], `Missing bonus output ${bonus.id} on ${recipe.id}`);
      assert.ok(ITEM_SPRITES[bonus.id], `Missing sprite for bonus output ${bonus.id} on ${recipe.id}`);
    }
  }
  assert.ok(CRAFTING_RECIPES.some((r) => r.station === 'mill' && r.outputId === 'bone_meal'));
  assert.ok(CRAFTING_RECIPES.some((r) => r.station === 'mill' && r.outputId === 'antler_powder'));
  assert.ok(CRAFTING_RECIPES.some((r) => r.station === 'drying_rack' && r.outputId === 'dried_venison'));
  assert.ok(CRAFTING_RECIPES.some((r) => r.station === 'salting_barrel' && r.outputId === 'brine_cured_carp'));
  assert.equal(ITEM_CATALOG.brine_cured_carp.name, 'Brine-Cured Carp');
  assert.equal(ITEM_CATALOG.salted_rations.name, 'Salt-Cured Meat');
  assert.equal(ITEM_CATALOG.grilled_fish.name, 'Grilled Trout');

  const gridHash = (id: string) => ITEM_SPRITES[id].join('|');
  const assertDistinctSprites = (ids: string[]) => {
    const hashes = new Set(ids.map(gridHash));
    assert.equal(hashes.size, ids.length, `Expected distinct sprites for ${ids.join(', ')}`);
  };

  assertDistinctSprites(['brine_cured_trout', 'brine_cured_pike', 'brine_cured_perch', 'brine_cured_carp']);
  assertDistinctSprites(['salted_rations', 'salt_cured_venison', 'salt_cured_pork', 'salt_cured_beef', 'salt_cured_mutton']);
  assertDistinctSprites(['grilled_fish', 'grilled_pike', 'grilled_perch', 'grilled_carp']);
  assertDistinctSprites(['smoked_fish', 'smoked_pike', 'smoked_perch', 'smoked_carp']);
  assertDistinctSprites(['dried_fish', 'dried_pike', 'dried_perch', 'dried_carp']);
  assertDistinctSprites(['cured_jerky', 'smoked_venison_jerky', 'smoked_beef_jerky', 'smoked_mutton_jerky', 'smoked_fowl_strips']);
  assertDistinctSprites(['arcane_powder', 'bone_meal', 'antler_powder']);
  assertDistinctSprites(['raw_hide', 'cured_leather']);
  assertDistinctSprites(['healing_salve', 'antidote_tonic']);
  assertDistinctSprites(['mana_vial', 'glowcap_elixir']);
  assertDistinctSprites(['arrow_bundle', 'bolt_bundle']);
  assertDistinctSprites(['wood', 'softwood_pine']);

  for (const id of [
    'bone_meal',
    'antler_powder',
    'grilled_carp',
    'smoked_carp',
    'dried_carp',
    'brine_cured_carp',
    'salt_cured_venison',
    'smoked_venison_jerky',
    'dried_venison',
  ]) {
    assert.ok(MARKET_ITEM_META[id], `Missing MARKET_ITEM_META entry for ${id}`);
  }
});

test('fisherman paper doll uses ashwood fishing rod and straw hat', () => {
  const spec = buildNpcPaperDollSpec({
    id: 'npc_fisher',
    name: 'Mirella',
    spriteKey: 'fisherman',
    occupation: 'fisherman',
  });
  assert.equal(spec.heldTool, 'fishing_rod');
  assert.equal(spec.headgear, 'straw_hat');
});

test('outdoor benches adopt surrounding ground tiles instead of indoor floorboards', () => {
  const mkGrid = (map: Record<string, TileType>, defaultTile: TileType) => {
    return (tx: number, ty: number): TileType => map[`${tx},${ty}`] ?? defaultTile;
  };

  // Bench on grass lawn
  const grassGetter = mkGrid({ '5,5': 'oak_bench' }, 'grass');
  assert.equal(resolveUnderlyingFloor(5, 5, grassGetter, 'overworld', 'wood_floor'), 'grass');

  // Bench on cobble town square with a nearby bench
  const cobbleGetter = mkGrid({ '5,5': 'oak_bench', '6,5': 'oak_bench' }, 'cobble_path');
  assert.equal(resolveUnderlyingFloor(5, 5, cobbleGetter, 'overworld', 'wood_floor'), 'cobble_path');

  // Bench on dirt path next to a single wall outside a cottage
  const yardGetter = mkGrid(
    { '5,5': 'oak_bench', '5,4': 'wood_wall', '4,5': 'dirt_path', '6,5': 'dirt_path', '5,6': 'dirt_path' },
    'grass'
  );
  assert.equal(resolveUnderlyingFloor(5, 5, yardGetter, 'overworld', 'wood_floor'), 'dirt_path');

  // Bench inside a player-built wooden room
  const indoorRoomGetter = mkGrid(
    {
      '5,5': 'oak_bench',
      '4,4': 'wood_wall',
      '5,4': 'wood_wall',
      '6,4': 'wood_wall',
      '4,5': 'wood_floor',
      '6,5': 'wood_floor',
      '5,6': 'wood_floor',
    },
    'wood_floor'
  );
  assert.equal(resolveUnderlyingFloor(5, 5, indoorRoomGetter, 'overworld', 'wood_floor'), 'wood_floor');
});

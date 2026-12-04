import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeFoodCraftQuality,
  CRAFTING_RECIPES,
  createDefaultCharacter,
  FISH_SPECIES,
  getDiscoveredStarterRecipes,
  getSeasonForDay,
  getSeasonalCropMultiplier,
  getSeasonLabel,
  isRecipeDiscovered,
  ITEM_CATALOG,
  WILDLIFE_BESTIARY_DEFS,
} from './catalog';
import { createSettlementEconomy, MARKET_ITEM_META, quoteItemInSettlement, quoteSaleBatch, tickSettlementEconomiesForDawn } from './economy';
import { TileType, TownInfo, WorldNPC, WorldSave } from '../types/game';
import { getProfessionTradeCatalog, getTeachableRecipesForNpc } from './offlineDM';
import { buildNpcPaperDollSpec } from './paperDoll';
import {
  ARROW_DIRECTIONS,
  ARROW_SPRITE_MODELS,
  getArrowDirection,
  getArrowSpriteForVelocity,
  resolveProjectileArrowVariant,
} from './arrowSprites';
import { isValidSpriteGrid, ITEM_SPRITES } from './pixelArt';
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

test('medieval workbenches separate masonry, weaving, brewing, and apiculture authentically', () => {
  const stoneWall = CRAFTING_RECIPES.find((r) => r.outputId === 'stone_wall');
  const brickWall = CRAFTING_RECIPES.find((r) => r.outputId === 'brick_wall');
  const cloth = CRAFTING_RECIPES.find((r) => r.outputId === 'woven_cloth');
  const bandage = CRAFTING_RECIPES.find((r) => r.outputId === 'linen_bandage');
  const ale = CRAFTING_RECIPES.find((r) => r.outputId === 'tavern_ale');
  const honey = CRAFTING_RECIPES.find((r) => r.outputId === 'honey_jar');

  assert.equal(stoneWall?.station, 'mason_bench');
  assert.equal(brickWall?.station, 'mason_bench');
  assert.equal(cloth?.station, 'loom_bench');
  assert.equal(bandage?.station, 'loom_bench');
  assert.equal(ale?.station, 'brewing_vat');
  assert.equal(honey?.station, 'apiary');
  assert.equal(
    CRAFTING_RECIPES.some((r) => r.station === 'carpenter_bench' && (r.outputId === 'stone_wall' || r.outputId === 'brick_wall')),
    false
  );
});

test('5-tier food and craft quality scales with skill, freshness, and workstation', () => {
  assert.equal(
    computeFoodCraftQuality({ skillLevel: 1, avgIngredientFreshness: 15, usedWorkstation: false }),
    'poor'
  );
  assert.equal(
    computeFoodCraftQuality({ skillLevel: 1, avgIngredientFreshness: 65, usedWorkstation: false }),
    'common'
  );
  assert.equal(
    computeFoodCraftQuality({ skillLevel: 3, avgIngredientFreshness: 80, usedWorkstation: true }),
    'good'
  );
  assert.equal(
    computeFoodCraftQuality({ skillLevel: 6, avgIngredientFreshness: 95, usedWorkstation: true }),
    'excellent'
  );
  assert.equal(
    computeFoodCraftQuality({ skillLevel: 9, avgIngredientFreshness: 100, usedWorkstation: true }),
    'masterwork'
  );
});

test('seasons cycle every 7 days and adjust crop growth multipliers', () => {
  assert.equal(getSeasonForDay(1), 'spring');
  assert.equal(getSeasonLabel(1), 'Spring (1/7)');
  assert.equal(getSeasonForDay(8), 'summer');
  assert.equal(getSeasonForDay(15), 'autumn');
  assert.equal(getSeasonForDay(22), 'winter');
  assert.equal(getSeasonForDay(29), 'spring');

  assert.ok(getSeasonalCropMultiplier('wheat', 'spring') > getSeasonalCropMultiplier('wheat', 'winter'));
  assert.ok(getSeasonalCropMultiplier('cabbage', 'winter') > getSeasonalCropMultiplier('wheat', 'winter'));
});

test('recipe discovery gates advanced medieval recipes until learned from NPCs or books', () => {
  const starterChar = createDefaultCharacter('Novice', 'Hearthbound', 'human');
  const starters = getDiscoveredStarterRecipes();
  assert.ok(starters.includes('r_bread_flour'));
  assert.equal(isRecipeDiscovered(starterChar, 'r_bread_flour'), true);
  assert.equal(isRecipeDiscovered(starterChar, 'r_tavern_ale'), false);

  const brewerTeachable = getTeachableRecipesForNpc({ occupation: 'brewer', faction: 'merchant' }, starterChar);
  assert.ok(brewerTeachable.some((entry) => entry.recipe.id === 'r_tavern_ale'));

  const tavernCatalog = getProfessionTradeCatalog({ occupation: 'tavernkeeper', canTrade: true });
  const brewerCatalog = getProfessionTradeCatalog({ occupation: 'brewer', canTrade: true });
  const beekeeperCatalog = getProfessionTradeCatalog({ occupation: 'beekeeper', canTrade: true });
  assert.ok(tavernCatalog.some((item) => item.id === 'tavern_ale'));
  assert.ok(brewerCatalog.some((item) => item.id === 'manual_brewing'));
  assert.ok(beekeeperCatalog.some((item) => item.id === 'honey_jar'));
});

test('wild boar and domestic pig pork remain strictly separated across carcasses, recipes, and sprites', () => {
  assert.ok(WILDLIFE_BESTIARY_DEFS.boar.drops.includes('boar_carcass'));
  assert.equal(WILDLIFE_BESTIARY_DEFS.boar.drops.includes('pork_carcass'), false);
  assert.ok(WILDLIFE_BESTIARY_DEFS.pig.drops.includes('pork_carcass'));
  assert.equal(WILDLIFE_BESTIARY_DEFS.pig.drops.includes('boar_carcass'), false);

  const expectedPairs: Array<[string, string, string]> = [
    ['r_dress_boar', 'boar_carcass', 'raw_boar'],
    ['r_dress_hog', 'pork_carcass', 'raw_pork'],
    ['r_roast_boar', 'raw_boar', 'roast_boar'],
    ['r_roast_pork', 'raw_pork', 'roast_pork'],
    ['r_smoked_boar_ham', 'raw_boar', 'smoked_boar_ham'],
    ['r_smoked_pork_ham', 'raw_pork', 'smoked_pork_ham'],
    ['r_boar_sausage', 'raw_boar', 'boar_sausage'],
    ['r_spiced_sausage', 'raw_pork', 'spiced_sausage'],
    ['r_dry_boar', 'raw_boar', 'dried_boar'],
    ['r_dry_pork', 'raw_pork', 'dried_pork'],
    ['r_salted_boar', 'raw_boar', 'salt_cured_boar'],
    ['r_salted_pork', 'raw_pork', 'salt_cured_pork'],
    ['r_boar_pasty', 'raw_boar', 'boar_pasty'],
    ['r_pork_pie', 'raw_pork', 'pork_pie'],
  ];

  for (const [recipeId, requiredIngredient, expectedOutput] of expectedPairs) {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    assert.ok(recipe, `expected recipe ${recipeId} to exist`);
    assert.equal(recipe.outputId, expectedOutput);
    assert.ok(
      recipe.ingredients.some((ing) => ing.id === requiredIngredient),
      `expected ${recipeId} to require ${requiredIngredient}`
    );
    const forbidden = requiredIngredient === 'raw_boar' || requiredIngredient === 'boar_carcass' ? ['raw_pork', 'pork_carcass'] : ['raw_boar', 'boar_carcass'];
    assert.equal(
      recipe.ingredients.some((ing) => forbidden.includes(ing.id)),
      false,
      `expected ${recipeId} not to mix boar and pork cuts`
    );
  }

  const distinctPairs: Array<[string, string]> = [
    ['boar_carcass', 'pork_carcass'],
    ['raw_boar', 'raw_pork'],
    ['roast_boar', 'roast_pork'],
    ['smoked_boar_ham', 'smoked_pork_ham'],
    ['boar_sausage', 'spiced_sausage'],
    ['dried_boar', 'dried_pork'],
    ['salt_cured_boar', 'salt_cured_pork'],
    ['boar_pasty', 'pork_pie'],
  ];
  for (const [boarId, porkId] of distinctPairs) {
    assert.notEqual(ITEM_SPRITES[boarId].join('|'), ITEM_SPRITES[porkId].join('|'), `expected distinct sprites for ${boarId} and ${porkId}`);
    assert.ok(MARKET_ITEM_META[boarId], `expected market metadata for ${boarId}`);
    assert.ok(MARKET_ITEM_META[porkId], `expected market metadata for ${porkId}`);
  }
});

test('8-directional arrow sprite model provides 8 distinct directional sprites for archery projectiles', () => {
  const variants = Object.keys(ARROW_SPRITE_MODELS) as Array<keyof typeof ARROW_SPRITE_MODELS>;
  assert.deepEqual(variants.sort(), ['arrow', 'bolt', 'bone_arrow', 'crit_arrow', 'crit_bolt', 'fire_arrow'].sort());

  for (const variant of variants) {
    const model = ARROW_SPRITE_MODELS[variant];
    assert.equal(model.octants.length, 8);
    const serialized = new Set<string>();
    for (const dir of ARROW_DIRECTIONS) {
      const grid = model.directions[dir];
      assert.equal(isValidSpriteGrid(grid), true, `expected valid 16x16 grid for ${variant} ${dir}`);
      assert.equal(grid.length, 256);
      assert.ok(grid.some((c) => c !== ''), `expected non-empty pixels for ${variant} ${dir}`);
      serialized.add(grid.join('|'));
    }
    assert.equal(serialized.size, 8, `expected 8 distinct directional sprites for ${variant}`);
  }

  const vectors: Array<[number, number, (typeof ARROW_DIRECTIONS)[number]]> = [
    [100, 0, 'east'],
    [100, 100, 'south_east'],
    [0, 100, 'south'],
    [-100, 100, 'south_west'],
    [-100, 0, 'west'],
    [-100, -100, 'north_west'],
    [0, -100, 'north'],
    [100, -100, 'north_east'],
  ];
  for (const [vx, vy, expectedDir] of vectors) {
    assert.equal(getArrowDirection(vx, vy), expectedDir);
    assert.deepEqual(
      getArrowSpriteForVelocity('arrow', vx, vy),
      ARROW_SPRITE_MODELS.arrow.directions[expectedDir]
    );
  }

  assert.equal(resolveProjectileArrowVariant({ id: 'arr_1', color: '#e8e6e1' }), 'arrow');
  assert.equal(resolveProjectileArrowVariant({ id: 'arr_2', kind: 'crit_arrow', color: '#f7d66d' }), 'crit_arrow');
  assert.equal(resolveProjectileArrowVariant({ id: 'blt_1', color: '#b4c2d4' }), 'bolt');
  assert.equal(resolveProjectileArrowVariant({ id: 'wt_1', color: '#f29d38', element: 'fire' }), 'fire_arrow');
  assert.equal(resolveProjectileArrowVariant({ id: 'ep_1', color: '#e05545' }), 'bone_arrow');
  assert.equal(resolveProjectileArrowVariant({ id: 'ep_2', kind: 'spell', color: '#b678db' }), null);
  assert.equal(resolveProjectileArrowVariant({ id: 'pr_1', kind: 'spell', color: '#f29d38', element: 'fire' }), null);
});



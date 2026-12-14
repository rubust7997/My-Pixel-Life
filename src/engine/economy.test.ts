import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BESTIARY_DEFS,
  CHAMPION_BESTIARY_DEFS,
  computeFoodCraftQuality,
  CRAFTING_RECIPES,
  createDefaultCharacter,
  evaluateFoodForRace,
  FAUNA_BESTIARY_DEFS,
  FISH_BESTIARY_DEFS,
  FISH_SPECIES,
  getDiscoveredStarterRecipes,
  getSeasonForDay,
  getSeasonalCropMultiplier,
  getSeasonLabel,
  isRecipeDiscovered,
  ITEM_CATALOG,
  MOUNTS,
  WILDLIFE_BESTIARY_DEFS,
} from './catalog';
import { computeGearSalvageYield, createSettlementEconomy, MARKET_ITEM_META, quoteItemInSettlement, quoteSaleBatch, tickSettlementEconomiesForDawn } from './economy';
import {
  computeEquippedArmorProfile,
  createForgedArmor,
  createForgedShield,
  createForgedWeapon,
  FORGE_MATERIALS,
  MODULAR_TEMPLATES,
  previewModularCraft,
} from './modularForge';
import { TileType, TownInfo, WorldNPC, WorldSave } from '../types/game';
import { getProfessionTradeCatalog, getTeachableRecipesForNpc } from './offlineDM';
import { buildHeroPaperDollSpec, buildNpcPaperDollSpec } from './paperDoll';
import {
  ARROW_DIRECTIONS,
  ARROW_SPRITE_MODELS,
  getArrowDirection,
  getArrowSpriteForVelocity,
  resolveProjectileArrowVariant,
} from './arrowSprites';
import { isValidSpriteGrid, ITEM_SPRITES } from './pixelArt';
import { resolveUnderlyingFloor } from './renderer';
import { generateBuildingFloorLayout } from './interiorLayouts';
import {
  canNpcVisitTavern,
  collectTavernTaproomSpots,
  getTavernVisitChance,
  isTavernCurfew,
  isTavernDrinkItem,
  isTavernSocialWindow,
  pickTavernGreeting,
  pickTavernRevelryLine,
  pickTavernSpotForNpc,
  TAVERN_DRINK_IDS,
  TAVERN_SNACK_IDS,
} from './tavernSocial';
import { isTileSolid } from './worldGen';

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

test('craftable medieval floor mats have catalog defs, distinct sprites, market metadata, recipes, and walkable tiles', () => {
  for (const id of ['rush_mat', 'pelt_mat'] as const) {
    const def = ITEM_CATALOG[id];
    assert.ok(def, `expected ITEM_CATALOG.${id}`);
    assert.equal(def.category, 'structure');
    assert.equal(def.tileToPlace, id);
    assert.equal(isTileSolid(id), false, `expected ${id} to be walkable`);
    assert.equal(isValidSpriteGrid(ITEM_SPRITES[id]), true, `expected valid 16x16 sprite for ${id}`);
    assert.notEqual(
      ITEM_SPRITES[id].join('|'),
      ITEM_SPRITES.woven_rug.join('|'),
      `expected ${id} sprite to differ from woven_rug`
    );
    assert.ok(MARKET_ITEM_META[id], `expected MARKET_ITEM_META.${id}`);
    assert.ok(MARKET_ITEM_META[id].baseValue > 0);
  }
  assert.notEqual(ITEM_SPRITES.rush_mat.join('|'), ITEM_SPRITES.pelt_mat.join('|'));

  const byHand = CRAFTING_RECIPES.find((r) => r.id === 'r_rush_mat');
  const atLoom = CRAFTING_RECIPES.find((r) => r.id === 'r_rush_mat_loom');
  const atVat = CRAFTING_RECIPES.find((r) => r.id === 'r_pelt_mat');
  assert.ok(byHand && byHand.outputId === 'rush_mat' && !byHand.station);
  assert.ok(atLoom && atLoom.outputId === 'rush_mat' && atLoom.station === 'loom_bench' && atLoom.outputCount >= 2);
  assert.ok(atVat && atVat.outputId === 'pelt_mat' && atVat.station === 'tanning_vat');
});

test('expanded bestiary defines new threat mobs with base stats and habitats', () => {
  const expectedCategories = {
    bandit_raider: 'Outlaw',
    ash_spider: 'Beast',
    bone_golem: 'Construct',
  } as const;
  for (const kind of ['bandit_raider', 'ash_spider', 'bone_golem'] as const) {
    const def = BESTIARY_DEFS[kind];
    assert.ok(def, `expected BESTIARY_DEFS.${kind}`);
    assert.equal(def.category, expectedCategories[kind]);
    assert.ok((def.baseHp ?? 0) > 0, `expected baseHp for ${kind}`);
    assert.ok((def.baseDamage ?? 0) > 0, `expected baseDamage for ${kind}`);
    assert.ok((def.baseSpeed ?? 0) > 0, `expected baseSpeed for ${kind}`);
    assert.ok(def.habitat && def.habitat.length > 0, `expected habitat for ${kind}`);
  }
  assert.equal(BESTIARY_DEFS.bone_golem.threat, 'Boss');
  assert.ok(
    Object.keys(BESTIARY_DEFS).length + Object.keys(WILDLIFE_BESTIARY_DEFS).length >= 27,
    'expected at least 27 combined threat + wildlife bestiary entries'
  );
});

test('bestiary covers all named bosses, elites, summons, mounts, working fauna, and fish species', () => {
  for (const champId of [
    'crypt_warden_malakor',
    'ossuary_overseer',
    'trial_warden',
    'dread_elite',
    'risen_thrall',
  ] as const) {
    const def = CHAMPION_BESTIARY_DEFS[champId];
    assert.ok(def, `missing CHAMPION_BESTIARY_DEFS.${champId}`);
    assert.ok(BESTIARY_DEFS[def.baseKind], `invalid baseKind ${def.baseKind}`);
    assert.ok(def.baseHp > 0 && def.baseDamage > 0 && def.baseSpeed > 0);
    assert.ok(def.habitat.length > 0 && def.lore.length > 0);
  }

  for (const mountId of Object.keys(MOUNTS) as Array<keyof typeof MOUNTS>) {
    if (mountId === 'none') continue;
    const def = FAUNA_BESTIARY_DEFS[mountId];
    assert.ok(def, `missing mount bestiary entry for ${mountId}`);
    assert.equal(def.role, 'Mount');
    assert.equal(def.speedBonus, MOUNTS[mountId].speedBonus);
  }

  for (const faunaId of ['messenger_raven', 'carrier_pigeon', 'honeybee_swarm'] as const) {
    const def = FAUNA_BESTIARY_DEFS[faunaId];
    assert.ok(def, `missing working fauna entry for ${faunaId}`);
    assert.ok(def.habitat.length > 0 && def.utility.length > 0);
  }

  for (const fishId of FISH_SPECIES) {
    const def = FISH_BESTIARY_DEFS[fishId];
    assert.ok(def, `missing fish bestiary entry for ${fishId}`);
    assert.ok(ITEM_CATALOG[fishId], `fish ${fishId} should exist in ITEM_CATALOG`);
    assert.ok(def.culinaryUses.every((useId) => Boolean(ITEM_CATALOG[useId])));
  }

  assert.ok(BESTIARY_DEFS.bandit_raider.variants?.includes('Mine Cutthroat'));
  assert.ok(BESTIARY_DEFS.fog_stalker.variants?.includes('Tunnel Crawler'));
  assert.ok(BESTIARY_DEFS.dire_bat.variants?.includes('Cavern Bat'));
  assert.ok(WILDLIFE_BESTIARY_DEFS.cow.variants?.includes('Town Bull'));
  assert.ok(WILDLIFE_BESTIARY_DEFS.crow.variants?.includes('Crag Raven'));
});

test('bare-handed crafting excludes heavy workstation builds and includes starter medieval fieldcraft', () => {
  const handOutputs = new Set(CRAFTING_RECIPES.filter((r) => !r.station).map((r) => r.outputId));
  for (const expectedHand of ['campfire', 'smelter', 'carpenter_bench', 'rush_mat', 'leather_straps']) {
    assert.ok(handOutputs.has(expectedHand), `expected ${expectedHand} to be craftable by hand`);
  }
  for (const requiresStation of [
    'bakery_oven',
    'mill',
    'forge',
    'tanning_vat',
    'butcher_block',
    'salting_barrel',
    'apothecary_bench',
    'deed_sign',
    'wood_palisade',
    'cobble_path',
    'stronghold_banner',
  ]) {
    assert.equal(
      handOutputs.has(requiresStation),
      false,
      `expected ${requiresStation} to require a physical workstation`
    );
  }
});

test('new medieval forge materials (bronze_ingot, steel_ingot, leather_straps) have catalog, sprites, market, and recipes', () => {
  for (const id of ['bronze_ingot', 'steel_ingot', 'leather_straps'] as const) {
    assert.ok(ITEM_CATALOG[id], `expected ITEM_CATALOG.${id}`);
    assert.equal(isValidSpriteGrid(ITEM_SPRITES[id]), true, `expected valid sprite for ${id}`);
    assert.ok(MARKET_ITEM_META[id] && MARKET_ITEM_META[id].baseValue > 0, `expected market entry for ${id}`);
    assert.ok(
      CRAFTING_RECIPES.some((r) => r.outputId === id),
      `expected crafting recipe producing ${id}`
    );
  }
  assert.notEqual(ITEM_SPRITES.bronze_ingot.join('|'), ITEM_SPRITES.steel_ingot.join('|'));
  assert.notEqual(ITEM_SPRITES.steel_ingot.join('|'), ITEM_SPRITES.iron_ingot.join('|'));
});

test('modular template forge computes stats, dynamic armor class, skill scaling, and multi-zone sprites', () => {
  const breastplate = MODULAR_TEMPLATES.find((t) => t.id === 'tpl_breastplate');
  const gambeson = MODULAR_TEMPLATES.find((t) => t.id === 'tpl_gambeson');
  const shortsword = MODULAR_TEMPLATES.find((t) => t.id === 'tpl_shortsword');
  const kiteShield = MODULAR_TEMPLATES.find((t) => t.id === 'tpl_kite_shield');
  assert.ok(breastplate && gambeson && shortsword && kiteShield);

  const ironBronzeLow = previewModularCraft(
    breastplate,
    { core: 'iron_ingot', shoulders: 'bronze_ingot', straps: 'leather_straps', lining: 'woven_cloth' },
    1,
    1
  );
  const ironBronzeHigh = previewModularCraft(
    breastplate,
    { core: 'iron_ingot', shoulders: 'bronze_ingot', straps: 'leather_straps', lining: 'woven_cloth' },
    12,
    6
  );
  const ironRunesteel = previewModularCraft(
    breastplate,
    { core: 'iron_ingot', shoulders: 'runesteel_ingot', straps: 'leather_straps', lining: 'woven_cloth' },
    5,
    2
  );
  const clothGambeson = previewModularCraft(
    gambeson,
    { outer: 'woven_cloth', stuffing: 'wool', ties: 'flax_fiber' },
    3,
    1
  );

  assert.equal(isValidSpriteGrid(ironBronzeLow.sprite), true);
  assert.notEqual(
    ironBronzeLow.sprite.join('|'),
    ironRunesteel.sprite.join('|'),
    'expected swapping shoulder pad material to update synthesized 16x16 sprite'
  );
  assert.ok(
    (ironBronzeHigh.defense ?? 0) > (ironBronzeLow.defense ?? 0),
    'expected higher Forging skill to increase armor defense'
  );
  assert.equal(ironBronzeHigh.quality, 'masterwork');
  assert.ok(
    ironBronzeLow.armorClass === 'heavy' || ironBronzeLow.armorClass === 'plate',
    `expected heavy/plate class for iron+bronze breastplate, got ${ironBronzeLow.armorClass}`
  );
  assert.equal(clothGambeson.armorClass, 'cloth');
  assert.ok(ironBronzeLow.weight > clothGambeson.weight);

  const crafter = { name: 'Aelric', level: 8, town: 'Hearthstead', day: 4 };
  const forgedArmor = createForgedArmor(ironBronzeLow, '', crafter);
  assert.equal(forgedArmor.components?.length, 4);
  assert.equal(forgedArmor.templateId, 'tpl_breastplate');
  assert.ok((forgedArmor.maxDurability ?? 0) >= 30);

  const profile = computeEquippedArmorProfile([forgedArmor]);
  assert.equal(profile.overallClass, forgedArmor.armorClass);
  assert.equal(profile.totalArmorDef, forgedArmor.defense);

  const swordPrev = previewModularCraft(
    shortsword,
    { blade: 'steel_ingot', guard: 'bronze_ingot', grip: 'leather_straps' },
    6,
    3
  );
  const forgedSword = createForgedWeapon(swordPrev, 'Vanguard Blade', crafter);
  assert.equal(forgedSword.name, 'Vanguard Blade');
  assert.equal(forgedSword.components?.length, 3);
  assert.ok(forgedSword.damage > 18);

  const shieldPrev = previewModularCraft(
    kiteShield,
    { face: 'ironwood_log', rim: 'steel_ingot', straps: 'leather_straps' },
    6,
    3
  );
  const forgedShield = createForgedShield(shieldPrev, '', crafter);
  assert.equal(forgedShield.components?.length, 3);
  assert.ok(forgedShield.blockMitigation > 0.5);
});

test('NPC tavern socializing runs during late afternoon, dusk, and early night with curfew and taproom seating', () => {
  // Morning / midday work hours untouched; dusk & early night open; deep night triggers curfew
  assert.equal(isTavernSocialWindow(0.22, 'Day'), false);
  assert.equal(isTavernSocialWindow(0.02, 'Dawn'), false);
  assert.equal(isTavernSocialWindow(0.5, 'Day'), true);
  assert.equal(isTavernSocialWindow(0.58, 'Dusk'), true);
  assert.equal(isTavernSocialWindow(0.7, 'Night'), true);
  assert.equal(isTavernSocialWindow(0.84, 'Night'), false);
  assert.equal(isTavernCurfew(0.7, 'Night'), false);
  assert.equal(isTavernCurfew(0.8, 'Night'), true);

  // Blood moon cancels tavern outings; rain boosts cozy tavern odds
  assert.equal(getTavernVisitChance(0.58, 'Dusk', 'blood_moon', 'villager'), 0);
  const clearDusk = getTavernVisitChance(0.58, 'Dusk', 'clear', 'villager');
  const rainDusk = getTavernVisitChance(0.58, 'Dusk', 'rain', 'villager');
  assert.ok(clearDusk > 0.4 && rainDusk > clearDusk);

  const villager = {
    id: 'npc_test_villager',
    name: 'Maren',
    roleTitle: 'Villager',
    persona: '',
    spriteKey: 'farmer',
    x: 0,
    y: 0,
    faction: 'refugee',
    factionId: 'hearthwardens',
    occupation: 'villager',
    townName: 'Millfield',
    canRecruit: false,
    canTrade: false,
  } as WorldNPC;
  assert.equal(canNpcVisitTavern(villager, false, false, false), true);
  assert.equal(canNpcVisitTavern(villager, true, false, false), false); // active guard stays on post
  assert.equal(canNpcVisitTavern(villager, false, true, false), false); // siege shelters at home
  assert.equal(canNpcVisitTavern({ ...villager, occupation: 'tavernkeeper' }, false, false, false), false);
  assert.equal(canNpcVisitTavern({ ...villager, carryItem: 'iron_ore' }, false, false, false), false);
  assert.equal(canNpcVisitTavern({ ...villager, carryItem: 'tavern_ale' }, false, false, false), true);
  assert.equal(isTavernDrinkItem('honey_mead'), true);
  assert.equal(isTavernDrinkItem('raw_fish'), false);

  for (const id of [...TAVERN_DRINK_IDS, ...TAVERN_SNACK_IDS]) {
    assert.ok(ITEM_CATALOG[id], `expected tavern menu item ${id} in ITEM_CATALOG`);
  }

  // Partitioned tavern layout places guests in walkable common taproom spots outside back rooms
  const layout = generateBuildingFloorLayout(1, 'tavern');
  const spots = collectTavernTaproomSpots(layout);
  assert.ok(spots.length >= 10, `expected plenty of taproom seats, got ${spots.length}`);
  for (const s of spots) {
    const t = layout.tiles[s.ty * layout.width + s.tx];
    assert.equal(isTileSolid(t), false, `taproom spot (${s.tx},${s.ty}) should be walkable`);
    assert.equal(s.ty <= 5 && (s.tx <= 5 || s.tx >= layout.width - 6), false, 'should stay out of kitchen/brewroom');
  }
  const picked = pickTavernSpotForNpc(spots, villager.id, 3);
  assert.ok(picked);
  assert.ok(pickTavernRevelryLine('Flagon of Tavern Ale').includes('Tavern Ale'));
  assert.ok(pickTavernGreeting('Maren').includes('Maren'));
});

test('computeGearSalvageYield recovers materials for modular and standard gear while blocking uniques', () => {
  const uniqueSword = {
    id: 'w_uniq',
    name: 'Dawnbreaker',
    kind: 'sword' as const,
    damage: 45,
    speed: 2.2,
    range: 46,
    staminaCost: 14,
    critMultiplier: 1.8,
    material: 'runesteel' as const,
    quality: 'masterwork' as const,
    crafted: false,
    isUnique: true,
    sprite: ITEM_SPRITES.iron_ingot,
  };
  assert.deepEqual(computeGearSalvageYield({ kind: 'weapon', weapon: uniqueSword }), []);

  const breastplate = MODULAR_TEMPLATES.find((t) => t.id === 'tpl_breastplate')!;
  const modularPreview = previewModularCraft(
    breastplate,
    { core: 'iron_ingot', shoulders: 'bronze_ingot', straps: 'leather_straps', lining: 'woven_cloth' },
    5,
    2
  );
  const forgedArmor = createForgedArmor(modularPreview, 'Brigand Guard', {
    name: 'Test',
    level: 5,
    town: 'Oakhaven',
    day: 2,
  });
  const modYield = computeGearSalvageYield({ kind: 'armor', armor: forgedArmor });
  assert.ok(modYield.length >= 1);
  assert.ok(modYield.every((entry) => entry.count >= 1 && Boolean(ITEM_CATALOG[entry.id])));

  const temperedHelm = {
    id: 'a_iron_helm',
    name: 'Tempered Iron Helm',
    slot: 'helm' as const,
    armorClass: 'heavy' as const,
    defense: 9,
    hpBonus: 12,
    arcanaBonus: 0,
    stealthBonus: 0,
    material: 'iron' as const,
    quality: 'fine' as const,
    temperLevel: 2,
    crafted: true,
    sprite: ITEM_SPRITES.iron_ingot,
  };
  const helmYield = computeGearSalvageYield({ kind: 'armor', armor: temperedHelm });
  assert.equal(helmYield.find((y) => y.id === 'iron_ingot')?.count, 2);
  assert.equal(helmYield.find((y) => y.id === 'leather_straps')?.count, 1);

  const clothRobe = {
    id: 'a_cloth_robe',
    name: 'Scholar Robe',
    slot: 'chest' as const,
    armorClass: 'cloth' as const,
    defense: 3,
    hpBonus: 0,
    arcanaBonus: 10,
    stealthBonus: 4,
    material: 'iron' as const,
    quality: 'fine' as const,
    crafted: true,
    sprite: ITEM_SPRITES.woven_cloth,
  };
  const clothYield = computeGearSalvageYield({ kind: 'armor', armor: clothRobe });
  assert.equal(clothYield.find((y) => y.id === 'woven_cloth')?.count, 2);
  assert.equal(clothYield.find((y) => y.id === 'leather_straps')?.count, 1);
});

test('mythical creatures, 21 new items/sprites, forge materials, and recipes are complete and valid', () => {
  const mythicalKinds = [
    'mana_slime',
    'forest_dryad',
    'mire_basilisk',
    'sun_griffin',
    'frost_wyvern',
    'ember_phoenix',
  ] as const;

  for (const kind of mythicalKinds) {
    const def = BESTIARY_DEFS[kind];
    assert.ok(def, `expected BESTIARY_DEFS.${kind}`);
    assert.equal(def.category, 'Mythical', `expected Mythical category for ${kind}`);
    assert.ok((def.baseHp ?? 0) > 0, `expected positive baseHp for ${kind}`);
    assert.ok((def.baseDamage ?? 0) > 0, `expected positive baseDamage for ${kind}`);
    assert.ok((def.baseSpeed ?? 0) > 0, `expected positive baseSpeed for ${kind}`);
    assert.ok(def.habitat && def.habitat.length > 0, `expected habitat for ${kind}`);
    assert.ok(def.lore && def.lore.length > 0, `expected lore for ${kind}`);
    assert.ok(Array.isArray(def.drops) && def.drops.length > 0, `expected drops for ${kind}`);
    for (const dropId of def.drops) {
      if (dropId === 'gold_coin' || dropId === 'soul_shard') continue;
      assert.ok(ITEM_CATALOG[dropId], `expected drop ${dropId} for ${kind} in ITEM_CATALOG`);
    }
  }
  assert.equal(BESTIARY_DEFS.ember_phoenix.threat, 'Boss');

  const newItems = [
    'mana_gel',
    'wyvern_scale',
    'basilisk_fang',
    'griffin_feather',
    'phoenix_ash',
    'fae_crystal',
    'mythril_ingot',
    'dragonscale_leather',
    'mana_slime_jelly',
    'aether_draught',
    'phoenix_elixir',
    'basilisk_antivenom',
    'wyvern_broth',
    'apple_tart',
    'mushroom_pie',
    'shepherds_stew',
    'berry_jam',
    'fae_nectar_mead',
    'ember_spiced_ale',
    'smoked_cheese_wheel',
    'trail_mix',
  ] as const;

  const spriteHashes = new Set<string>();
  for (const id of newItems) {
    assert.ok(ITEM_CATALOG[id], `expected ITEM_CATALOG.${id}`);
    const sprite = ITEM_SPRITES[id];
    assert.equal(isValidSpriteGrid(sprite), true, `expected valid 16x16 sprite for ${id}`);
    const hash = sprite.join('|');
    assert.equal(spriteHashes.has(hash), false, `expected distinct sprite for ${id}`);
    spriteHashes.add(hash);
    assert.ok(MARKET_ITEM_META[id] && MARKET_ITEM_META[id].baseValue > 0, `expected market entry for ${id}`);
  }

  for (const matId of [
    'mythril_ingot',
    'dragonscale_leather',
    'wyvern_scale',
    'basilisk_fang',
    'griffin_feather',
    'fae_crystal',
    'phoenix_ash',
  ] as const) {
    const spec = FORGE_MATERIALS[matId];
    assert.ok(spec, `expected FORGE_MATERIALS.${matId}`);
    assert.ok(spec.tags.length > 0, `expected forge tags for ${matId}`);
    assert.ok(spec.durabilityRating > 0 && spec.valueCopper > 0, `expected valid stats for ${matId}`);
  }

  const recipeById = new Map(CRAFTING_RECIPES.map((r) => [r.id, r]));
  const expectedStations: Record<string, string | undefined> = {
    r_trail_mix: undefined,
    r_mythril_ingot: 'smelter',
    r_dragonscale_leather: 'tanning_vat',
    r_phoenix_elixir: 'apothecary_bench',
    r_aether_draught: 'apothecary_bench',
    r_basilisk_antivenom: 'apothecary_bench',
    r_wyvern_broth: 'campfire',
    r_shepherds_stew: 'campfire',
    r_mana_slime_jelly: 'campfire',
    r_berry_jam: 'campfire',
    r_apple_tart: 'bakery_oven',
    r_mushroom_pie: 'bakery_oven',
    r_fae_nectar_mead: 'brewing_vat',
    r_ember_spiced_ale: 'brewing_vat',
    r_smoked_cheese_wheel: 'smoke_rack',
    r_griffin_arrows: 'carpenter_bench',
    r_basilisk_bolts: 'carpenter_bench',
    r_wyvern_repair_kit: 'anvil',
  };
  for (const [recipeId, station] of Object.entries(expectedStations)) {
    const rec = recipeById.get(recipeId);
    assert.ok(rec, `expected recipe ${recipeId}`);
    assert.equal(rec.station, station, `expected recipe ${recipeId} on station ${String(station)}`);
  }
});

test('Aurelion uses his intro-matched living-flame sprite and dwarves render at half human scale', () => {
  for (const legacyOrNewKey of ['aurelion', 'acolyte'] as const) {
    const aurelionSpec = buildNpcPaperDollSpec({
      id: 'npc_aurelion',
      name: 'Aurelion, Ember Patron',
      spriteKey: legacyOrNewKey,
      occupation: 'elder',
      race: 'human',
    });
    assert.equal(aurelionSpec.headgear, 'aurelion_flame');
    assert.equal(aurelionSpec.emberAura, true);
    assert.equal(aurelionSpec.heldTool, 'none');
    assert.equal(aurelionSpec.beard, undefined);
    assert.equal(aurelionSpec.bodyStyle, 'robe');
    assert.equal(aurelionSpec.spriteScale, undefined);
    assert.equal(aurelionSpec.spriteScaleX, undefined);
    assert.equal(aurelionSpec.spriteScaleY, undefined);
  }

  const dwarfHero = buildHeroPaperDollSpec({
    heroGrid: [],
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(dwarfHero.spriteScaleX, 1.02);
  assert.equal(dwarfHero.spriteScaleY, 0.54);
  assert.equal(dwarfHero.stocky, true);

  const dwarfFemaleHero = buildHeroPaperDollSpec({
    heroGrid: [],
    race: 'dwarf',
    gender: 'female',
  });
  assert.equal(dwarfFemaleHero.spriteScaleX, 1.02);
  assert.equal(dwarfFemaleHero.spriteScaleY, 0.54);

  const humanHero = buildHeroPaperDollSpec({
    heroGrid: [],
    race: 'human',
    gender: 'male',
  });
  assert.equal(humanHero.spriteScaleX, undefined);
  assert.equal(humanHero.spriteScaleY, undefined);

  const dwarfNpc = buildNpcPaperDollSpec({
    id: 'npc_test_dwarf',
    name: 'Torin Ironbeard',
    spriteKey: 'artisan',
    occupation: 'blacksmith',
    race: 'dwarf',
  });
  assert.equal(dwarfNpc.spriteScaleX, 1.02);
  assert.equal(dwarfNpc.spriteScaleY, 0.54);
  assert.equal(dwarfNpc.stocky, true);

  const elfNpc = buildNpcPaperDollSpec({
    id: 'npc_test_elf',
    name: 'Lyra Moonbow',
    spriteKey: 'ranger',
    occupation: 'hunter',
    race: 'elf',
  });
  assert.equal(elfNpc.spriteScaleX, undefined);
  assert.equal(elfNpc.spriteScaleY, undefined);
});

test('tactical gear consumables, hearty rations, brews, and field salve have complete sprites, economy, recipes, and race rules', () => {
  const newItemIds = [
    'blade_whetstone',
    'ember_blade_oil',
    'ironbark_draught',
    'starlight_philter',
    'hunters_cordial',
    'travellers_hard_ration',
    'spiced_berry_wine',
    'suncrest_roast',
    'smoked_venison_sausage',
    'salve_bandage',
  ] as const;

  const seenHashes = new Set<string>();
  for (const [existingId, grid] of Object.entries(ITEM_SPRITES)) {
    if (!(newItemIds as readonly string[]).includes(existingId) && Array.isArray(grid)) {
      seenHashes.add(grid.join('|'));
    }
  }

  for (const id of newItemIds) {
    const def = ITEM_CATALOG[id];
    assert.ok(def, `expected ITEM_CATALOG.${id}`);
    assert.equal(def.category, 'consumable');

    const sprite = ITEM_SPRITES[id];
    assert.equal(isValidSpriteGrid(sprite), true, `expected valid 16x16 sprite for ${id}`);
    const hash = sprite.join('|');
    assert.equal(seenHashes.has(hash), false, `expected distinct sprite for ${id}`);
    seenHashes.add(hash);

    assert.ok(MARKET_ITEM_META[id] && MARKET_ITEM_META[id].baseValue > 0, `expected market entry for ${id}`);
  }

  const recipeById = new Map(CRAFTING_RECIPES.map((r) => [r.id, r]));
  const expectedRecipes: Record<string, string | undefined> = {
    r_blade_whetstone: 'forge',
    r_ember_blade_oil: 'apothecary_bench',
    r_ironbark_draught: 'apothecary_bench',
    r_starlight_philter: 'apothecary_bench',
    r_hunters_cordial: 'brewing_vat',
    r_travellers_hard_ration: 'bakery_oven',
    r_spiced_berry_wine: 'brewing_vat',
    r_suncrest_roast: 'campfire',
    r_smoked_venison_sausage: 'smoke_rack',
    r_salve_bandage: undefined,
  };
  for (const [recipeId, station] of Object.entries(expectedRecipes)) {
    const rec = recipeById.get(recipeId);
    assert.ok(rec, `expected recipe ${recipeId}`);
    assert.equal(rec.station, station, `expected ${recipeId} station=${String(station)}`);
    assert.ok(ITEM_CATALOG[rec.outputId], `expected valid output ${rec.outputId}`);
    for (const ing of rec.ingredients) {
      assert.ok(ITEM_CATALOG[ing.id], `expected valid ingredient ${ing.id} in ${recipeId}`);
    }
  }

  // Race & dietary evaluations
  const humanWhetstone = evaluateFoodForRace('human', 'blade_whetstone');
  assert.equal(humanWhetstone.allowed, true);
  assert.equal(humanWhetstone.foodDelta, 0);

  const wolfWhetstone = evaluateFoodForRace('wolf', 'blade_whetstone');
  assert.equal(wolfWhetstone.allowed, false);
  assert.ok(wolfWhetstone.refuseReason);

  const humanCordial = evaluateFoodForRace('human', 'hunters_cordial');
  assert.equal(humanCordial.allowed, true);
  assert.ok(humanCordial.staminaDelta > 0);
  assert.ok(humanCordial.warmthDelta > 0);

  const humanSalve = evaluateFoodForRace('human', 'salve_bandage');
  assert.equal(humanSalve.allowed, true);
  assert.ok(humanSalve.hpDelta >= 28);
});





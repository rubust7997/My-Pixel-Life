import assert from 'node:assert/strict';
import test from 'node:test';
import { CRAFTING_RECIPES, createDefaultCharacter, FISH_SPECIES, ITEM_CATALOG } from './catalog';
import { createSettlementEconomy, quoteItemInSettlement, quoteSaleBatch, tickSettlementEconomiesForDawn } from './economy';
import { TownInfo, WorldNPC, WorldSave } from '../types/game';
import { getProfessionTradeCatalog } from './offlineDM';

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

test('all freshwater catches can be smoked or air-dried into longer-lasting food', () => {
  for (const fishId of FISH_SPECIES) {
    assert.ok(ITEM_CATALOG[fishId]);
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'smoke_rack' &&
          recipe.outputId === 'smoked_fish' &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
    assert.ok(
      CRAFTING_RECIPES.some(
        (recipe) =>
          recipe.station === 'drying_rack' &&
          recipe.outputId === 'dried_fish' &&
          recipe.ingredients.some((ingredient) => ingredient.id === fishId)
      )
    );
  }
  assert.ok(ITEM_CATALOG.smoked_fish.perishDays! > ITEM_CATALOG.raw_fish.perishDays!);
  assert.ok(ITEM_CATALOG.dried_fish.perishDays! > ITEM_CATALOG.raw_fish.perishDays!);
});

test('fishermen offer fish, bait, and ordinary fishing rods', () => {
  const catalog = getProfessionTradeCatalog({ occupation: 'fisherman', canTrade: true });

  assert.deepEqual(
    catalog.map((item) => item.id),
    ['raw_fish', 'raw_pike', 'raw_perch', 'raw_carp', 'fishing_bait', 'fishing_rod']
  );
  assert.equal(catalog.find((item) => item.id === 'fishing_rod')?.label, 'Ashwood Rod');
});

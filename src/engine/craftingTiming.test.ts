import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getConsumableTimingMeta,
  getRecipeCraftDurationMs,
  getStationProcessLabel,
} from './craftingTiming';

describe('Crafting & consumable realistic time scales', () => {
  it('assigns realistic timed durations per station and scales multi-item batches smoothly', () => {
    const bread1 = getRecipeCraftDurationMs({ station: 'bakery_oven', outputId: 'bread' }, 1);
    const bread5 = getRecipeCraftDurationMs({ station: 'bakery_oven', outputId: 'bread' }, 5);
    const bread99 = getRecipeCraftDurationMs({ station: 'bakery_oven', outputId: 'bread' }, 99);
    const handItem = getRecipeCraftDurationMs({ outputId: 'camp_torch' }, 1);

    assert.ok(bread1 >= 3000);
    assert.ok(bread5 > bread1);
    assert.ok(bread99 <= 18000);
    assert.ok(handItem >= 1500 && handItem < bread1);

    const armorMs = getRecipeCraftDurationMs(
      {
        station: 'forge',
        outputId: 'iron_chest',
        outputArmor: {
          name: 'Iron Cuirass',
          slot: 'chest',
          material: 'iron',
          defense: 8,
          hpBonus: 20,
          warmthBonus: 2,
          stealthBonus: -2,
          sprite: [],
        },
      },
      1
    );
    assert.ok(armorMs >= 4000);
  });

  it('formats station and hand-craft labels cleanly with optional batch count', () => {
    assert.equal(getStationProcessLabel('bakery_oven', 'Honey Loaf', 1), 'Baking inside stone brick oven: Honey Loaf');
    assert.equal(getStationProcessLabel('forge', 'Iron Nails', 4), 'Hammering heated iron at forge: Iron Nails ×4');
    assert.equal(getStationProcessLabel(undefined, 'Camp Torch'), 'Crafting by hand: Camp Torch');
  });

  it('classifies eating, drinking, applying remedies, and studying codices with appropriate timings', () => {
    const stew = getConsumableTimingMeta('mutton_stew', 'Mutton Stew', { restoreFood: 65 });
    assert.equal(stew.kind, 'eat');
    assert.ok(stew.durationSec >= 3.0);

    const berries = getConsumableTimingMeta('berries', 'Wild Berries', { restoreFood: 12 });
    assert.equal(berries.kind, 'eat');
    assert.ok(berries.durationSec < stew.durationSec);

    const mead = getConsumableTimingMeta('honey_mead', 'Honey Mead', { restoreFood: 15, restoreMana: 10 });
    assert.equal(mead.kind, 'drink');
    assert.ok(mead.durationSec >= 1.8);

    const salve = getConsumableTimingMeta('healing_salve', 'Healing Salve', { healHp: 45 });
    assert.equal(salve.kind, 'remedy');
    assert.ok(salve.durationSec >= 1.8);

    const book = getConsumableTimingMeta('codex_baking', 'Baker Codex', { isRecipeBook: true });
    assert.equal(book.kind, 'study');
    assert.ok(book.durationSec >= 2.2);
  });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeOffMapBearings,
  formatCompassDirection,
  getMinimapTileColor,
} from './minimap';

test('formatCompassDirection resolves cardinal, intercardinal, and center coordinates', () => {
  assert.equal(formatCompassDirection(0, 0), 'HERE');
  assert.equal(formatCompassDirection(10, 0), 'E');
  assert.equal(formatCompassDirection(10, 10), 'SE');
  assert.equal(formatCompassDirection(0, 10), 'S');
  assert.equal(formatCompassDirection(-10, 10), 'SW');
  assert.equal(formatCompassDirection(-10, 0), 'W');
  assert.equal(formatCompassDirection(-10, -10), 'NW');
  assert.equal(formatCompassDirection(0, -10), 'N');
  assert.equal(formatCompassDirection(10, -10), 'NE');
});

test('getMinimapTileColor distinguishes structures, biomes, and underground zones', () => {
  assert.equal(getMinimapTileColor('water', 'ashen_meadow', 'overworld'), '#225878');
  assert.equal(getMinimapTileColor('stone_wall', 'ashen_meadow', 'overworld'), '#aba69a');
  assert.equal(getMinimapTileColor('wood_wall', 'ashen_meadow', 'overworld'), '#a87d4a');
  assert.equal(getMinimapTileColor('forge', 'ashen_meadow', 'overworld'), '#e07a2c');
  assert.equal(getMinimapTileColor('dungeon_entrance', 'blighted_ruins', 'overworld'), '#b36ee8');
  assert.equal(getMinimapTileColor('chest', 'ashen_meadow', 'overworld'), '#f0cf7b');

  assert.equal(getMinimapTileColor('grass', 'gloomwood', 'overworld'), '#27402c');
  assert.equal(getMinimapTileColor('grass', 'shattered_crags', 'overworld'), '#54535c');
  assert.equal(getMinimapTileColor('grass', 'mire_marsh', 'overworld'), '#2f493c');
  assert.equal(getMinimapTileColor('grass', 'blighted_ruins', 'overworld'), '#3d2c3f');
  assert.equal(getMinimapTileColor('grass', 'ashen_meadow', 'overworld'), '#395734');

  assert.equal(getMinimapTileColor('grass', 'ashen_meadow', 'dungeon'), '#2f2936');
  assert.equal(getMinimapTileColor('grass', 'ashen_meadow', 'interior'), '#503923');
});

test('computeOffMapBearings omits nearby landmarks, prioritizes Hearth, and respects limit', () => {
  const bearings = computeOffMapBearings(
    0,
    0,
    20,
    [
      { label: 'In-Range Outpost', kind: 'town', tx: 10, ty: -8 },
      { label: 'Far Crag', kind: 'town', tx: 80, ty: 0 },
      { label: 'Close Bastion', kind: 'stronghold', tx: 0, ty: 30 },
      { label: 'Hearth', kind: 'hearth', tx: -60, ty: 0 },
      { label: 'Mid Village', kind: 'town', tx: 0, ty: -45 },
    ],
    3
  );

  assert.equal(bearings.length, 3);
  assert.equal(bearings[0].label, 'Hearth');
  assert.equal(bearings[0].dir, 'W');
  assert.equal(bearings[0].dist, 60);

  assert.equal(bearings[1].label, 'Close Bastion');
  assert.equal(bearings[1].dir, 'S');
  assert.equal(bearings[1].dist, 30);

  assert.equal(bearings[2].label, 'Mid Village');
  assert.equal(bearings[2].dir, 'N');
  assert.equal(bearings[2].dist, 45);
});

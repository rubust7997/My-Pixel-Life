import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateSurvivalBuffBonuses,
  computeCompanionFollowSlot,
  getActiveSurvivalBuffList,
  getColonistStance,
  grantSurvivalBuff,
  rollRoadsideEncounter,
  selectAmbientNpcRemark,
  tendColonistWithSupplies,
  tickColonistFieldRecovery,
  tickSurvivalBuffs,
} from './livingWorld';
import { Colonist, SurvivalBuffId, SurvivalBuffState } from '../types/game';

function makeColonist(overrides: Partial<Colonist> = {}): Colonist {
  return {
    id: 'col_1',
    name: 'Kael the Shieldbearer',
    role: 'vanguard',
    state: 'idle',
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 90,
    maxHp: 120,
    hunger: 55,
    stamina: 100,
    warmth: 60,
    morale: 75,
    attackCooldown: 0,
    hitFlash: 0,
    spriteKey: 'vanguard',
    personality: 'Stalwart',
    ...overrides,
  };
}

test('survival buffs grant, stack cleanly, aggregate bonuses, and expire cleanly', () => {
  const buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>> = {};
  grantSurvivalBuff(buffs, 'well_rested', 120);
  grantSurvivalBuff(buffs, 'hearth_warmth', 60);
  grantSurvivalBuff(buffs, 'tavern_revelry', 90);

  const list = getActiveSurvivalBuffList(buffs);
  assert.equal(list.length, 3);
  assert.deepEqual(
    list.map((b) => b.id),
    ['well_rested', 'tavern_revelry', 'hearth_warmth']
  );

  const bonuses = aggregateSurvivalBuffBonuses(buffs);
  assert.ok(bonuses.xpMult > 1.3);
  assert.ok(bonuses.regenMult > 1.4);
  assert.equal(bonuses.mightBonus, 3);
  assert.equal(bonuses.arcanaBonus, 2);
  assert.equal(bonuses.coldResistBonus, 28);
  assert.equal(bonuses.maxHpBonus, 15);
  assert.ok(bonuses.hpRegenPerSec > 0.5);

  const expiredSome = tickSurvivalBuffs(buffs, 65);
  assert.equal(expiredSome, true);
  assert.equal(buffs.hearth_warmth, undefined);
  assert.ok(buffs.well_rested && buffs.well_rested.remainingSec > 50);
});

test('companion stances default safely and spread followers into clean tactical slots', () => {
  const defaultCol = makeColonist();
  assert.equal(getColonistStance(defaultCol), 'patrol_hearth');

  const followCol = makeColonist({ stance: 'follow_hero' });
  assert.equal(getColonistStance(followCol), 'follow_hero');

  const s0 = computeCompanionFollowSlot(400, 300, 1, 0, 2);
  const s1 = computeCompanionFollowSlot(400, 300, 1, 1, 2);
  assert.ok(s0.x < 400);
  assert.ok(s1.x < 400);
  assert.ok(Math.hypot(s0.x - s1.x, s0.y - s1.y) > 25);
});

test('companion tending and field recovery clamp cleanly and improve morale', () => {
  const col = makeColonist({ hp: 40, maxHp: 120, hunger: 25, warmth: 30, morale: 45 });
  const after = tendColonistWithSupplies(col, {
    hpGain: 50,
    hungerGain: 45,
    warmthGain: 35,
    moraleGain: 15,
  });
  assert.equal(after.hpAfter, 90);
  assert.equal(after.hungerAfter, 70);
  assert.equal(after.warmthAfter, 65);
  assert.equal(after.moraleAfter, 60);

  tickColonistFieldRecovery(col, { nearHeat: true, sheltered: true, inCombat: false, dt: 4 });
  assert.ok(col.hp > 90);
  assert.ok(col.morale > 60);
});

test('ambient NPC chatter and roadside encounters react to weather, karma, and events', () => {
  const bloodLine = selectAmbientNpcRemark({
    npc: { occupation: 'guard', factionId: 'hearthwardens' },
    weather: 'blood_moon',
    phase: 'Night',
    season: 'autumn',
    roll: 0.2,
  });
  assert.match(bloodLine.toLowerCase(), /shutters|lantern|blood moon/);

  const paragonLine = selectAmbientNpcRemark({
    npc: { occupation: 'villager', factionId: 'guild' },
    weather: 'clear',
    phase: 'Day',
    season: 'summer',
    karma: 80,
  });
  assert.match(paragonLine.toLowerCase(), /banner|fortune/);

  const frostEncounter = rollRoadsideEncounter('frostfang_reach', 'Dusk', 'frost_gale', 0.2);
  assert.equal(frostEncounter.id, 'peddler_tea');
  assert.equal(frostEncounter.grantBuff, 'hearth_warmth');
  assert.ok(frostEncounter.xpDelta > 0);
});

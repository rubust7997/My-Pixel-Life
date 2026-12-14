import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  aggregateClassTalentBonuses,
  ALL_SPECIALIZATION_IDS,
  CLASS_SKILL_BY_ID,
  CLASS_SKILL_TREES,
  getAvailableTalentPoints,
  getNextTalentMilestone,
  getSkillCooldownForRank,
  getSpentTalentPoints,
  getTalentLearnStatus,
  getTalentPointsGainedAtLevel,
  getTalentRespecCost,
  getTotalEarnedTalentPoints,
  getXpRequiredForLevel,
  MAX_CHARACTER_LEVEL,
  MAX_TREE_POINTS,
  resolveSpecializationId,
  sanitizeClassTalents,
  SPECIALIZATION_UNLOCK_LEVEL,
  summarizePassiveBonuses,
  TALENT_TIER_THRESHOLDS,
} from './classSkillTrees';
import { CLASS_SKILL_SPRITES } from './classSkillSprites';
import { createDefaultCharacter, ITEM_CATALOG } from './catalog';
import { ClassSkillId } from '../types/game';
import { GameSimulation, SimulationCallbacks } from './simulation';
import { createNewWorldSave } from './storage';

function createNoopCallbacks(): SimulationCallbacks {
  return {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };
}

test('all 6 class skill trees have 9 unique valid nodes, 24 max ranks, and 4 active skills including 1 capstone', () => {
  assert.equal(ALL_SPECIALIZATION_IDS.length, 6);
  const seenIds = new Set<string>();

  for (const specId of ALL_SPECIALIZATION_IDS) {
    const tree = CLASS_SKILL_TREES[specId];
    assert.ok(tree, `Missing tree for ${specId}`);
    assert.equal(tree.nodes.length, 9, `${specId} should have exactly 9 nodes`);
    assert.equal(resolveSpecializationId(tree.title), specId);

    const occupied = new Set<string>();
    let totalMaxRanks = 0;
    let activeCount = 0;
    let capstoneCount = 0;

    for (const node of tree.nodes) {
      assert.equal(seenIds.has(node.id), false, `Duplicate skill id ${node.id}`);
      seenIds.add(node.id);
      assert.equal(node.specId, specId);
      assert.ok(node.row >= 0 && node.row <= 3, `${node.id} invalid row`);
      assert.ok(node.col >= 0 && node.col <= 2, `${node.id} invalid col`);
      const posKey = `${node.row}:${node.col}`;
      assert.equal(occupied.has(posKey), false, `${specId} overlapping cell ${posKey}`);
      occupied.add(posKey);

      assert.equal(
        node.reqPointsInTree,
        TALENT_TIER_THRESHOLDS[node.row],
        `${node.id} tier point requirement mismatch`
      );
      if (node.prereqId) {
        const parent = CLASS_SKILL_BY_ID[node.prereqId];
        assert.ok(parent, `${node.id} missing prereq ${node.prereqId}`);
        assert.equal(parent.specId, specId, `${node.id} prereq crosses class tree`);
        assert.ok(parent.row < node.row, `${node.id} prereq must be in an earlier row`);
      }

      totalMaxRanks += node.maxRank;
      if (node.kind === 'active') {
        activeCount += 1;
        assert.ok((node.baseCooldownSec ?? 0) > 0, `${node.id} active skill needs cooldown`);
        assert.ok((node.resourceCost ?? 0) > 0, `${node.id} active skill needs resource cost`);
        const cd1 = getSkillCooldownForRank(node, 1);
        const cdMax = getSkillCooldownForRank(node, node.maxRank);
        assert.ok(cdMax <= cd1, `${node.id} cooldown should not increase with rank`);
      }
      if (node.isCapstone) {
        capstoneCount += 1;
        assert.equal(node.row, 3, `${node.id} capstone must be Tier IV`);
      }

      for (let r = 1; r <= node.maxRank; r++) {
        const desc = node.describeRank(r);
        assert.ok(desc.trim().length > 15, `${node.id} rank ${r} description too short`);
      }
    }

    assert.equal(totalMaxRanks, MAX_TREE_POINTS, `${specId} max ranks should equal ${MAX_TREE_POINTS}`);
    assert.equal(activeCount, 4, `${specId} should have 4 active skills`);
    assert.equal(capstoneCount, 1, `${specId} should have 1 capstone ultimate`);
  }

  assert.equal(seenIds.size, 54);
});

test('all 54 class skill sprites are valid 32x32 grids with >= 5 distinct colors and 16-char ASCII rows', () => {
  const keys = Object.keys(CLASS_SKILL_BY_ID) as ClassSkillId[];
  assert.equal(keys.length, 54);

  for (const id of keys) {
    const grid = CLASS_SKILL_SPRITES[id];
    assert.ok(Array.isArray(grid), `Missing sprite for ${id}`);
    assert.equal(grid.length, 1024, `Sprite ${id} must be 32x32 (1024 pixels)`);
    const colors = new Set<string>();
    for (const px of grid) {
      if (px) colors.add(px.toLowerCase());
    }
    assert.ok(
      colors.size >= 5,
      `Sprite ${id} has only ${colors.size} distinct colors (expected >= 5)`
    );
  }

  // Also verify raw 16x16 ASCII strings in classSkillSprites.ts have exact width 16
  const srcPath = path.resolve(process.cwd(), 'src/engine/classSkillSprites.ts');
  const src = fs.readFileSync(srcPath, 'utf8');
  const arrayMatches = src.matchAll(/(\w+):\s*icon16\(\s*\[([\s\S]*?)\]\s*,\s*\{([\s\S]*?)\}\s*\)/g);
  let blockCount = 0;
  for (const m of arrayMatches) {
    blockCount += 1;
    const spriteName = m[1];
    const rowsBlock = m[2];
    const paletteBlock = m[3];
    const rows = [...rowsBlock.matchAll(/'([^']*)'/g)].map((r) => r[1]);
    assert.equal(rows.length, 16, `Sprite ${spriteName} has ${rows.length} rows instead of 16`);

    const palKeys = new Set<string>(['.']);
    for (const pk of paletteBlock.matchAll(/['"]?(.)['"]?\s*:\s*['"]#[0-9a-fA-F]{3,8}['"]/g)) {
      palKeys.add(pk[1]);
    }
    rows.forEach((row, idx) => {
      assert.equal(
        row.length,
        16,
        `Sprite ${spriteName} row ${idx} length is ${row.length} (expected 16): "${row}"`
      );
      for (const ch of row) {
        assert.ok(
          palKeys.has(ch),
          `Sprite ${spriteName} row ${idx} has unmapped char '${ch}'`
        );
      }
    });
  }
  assert.equal(blockCount, 54, `Expected 54 icon16 blocks, found ${blockCount}`);
});

test('balanced leveling XP curve and talent point progression have no runaway scaling', () => {
  assert.equal(getXpRequiredForLevel(1), 100);
  let prev = 0;
  for (let lv = 1; lv <= MAX_CHARACTER_LEVEL; lv++) {
    const req = getXpRequiredForLevel(lv);
    assert.ok(req > prev, `XP req at Lv.${lv} (${req}) must exceed Lv.${lv - 1} (${prev})`);
    prev = req;
  }
  assert.ok(getXpRequiredForLevel(20) < 10000, 'Lv.20 XP requirement should remain balanced (< 10,000)');
  assert.ok(getXpRequiredForLevel(10) < 2500, 'Lv.10 XP requirement should remain balanced (< 2,500)');

  // Talent points before specialization or Lv.10
  assert.equal(getTotalEarnedTalentPoints(9, true), 0);
  assert.equal(getTotalEarnedTalentPoints(15, false), 0);

  // Ascension at Lv.10 grants +2 TP immediately
  assert.equal(getTotalEarnedTalentPoints(SPECIALIZATION_UNLOCK_LEVEL, true), 2);
  assert.equal(getTalentPointsGainedAtLevel(10, true), 2);
  assert.equal(getTalentPointsGainedAtLevel(11, true), 1);

  // Milestone bonuses at Lv.15, Lv.20, Lv.25 grant +2 TP total on those levels
  assert.equal(getTalentPointsGainedAtLevel(15, true), 2);
  assert.equal(getTalentPointsGainedAtLevel(20, true), 2);
  assert.equal(getTalentPointsGainedAtLevel(25, true), 2);
  assert.equal(getNextTalentMilestone(12), 15);
  assert.equal(getNextTalentMilestone(15), 20);
  assert.equal(getNextTalentMilestone(22), 25);
  assert.equal(getNextTalentMilestone(25), null);

  // Capped cleanly at MAX_TREE_POINTS (24)
  assert.equal(getTotalEarnedTalentPoints(29, true), MAX_TREE_POINTS);
  assert.equal(getTotalEarnedTalentPoints(40, true), MAX_TREE_POINTS);

  // Escalating copper respec cost table
  assert.deepEqual(
    [0, 1, 2, 3, 4, 9].map((c) => getTalentRespecCost(c)),
    [100, 250, 500, 750, 1000, 1000]
  );
});

test('talent learning validation enforces specialization, tier thresholds, prerequisites, and bonus aggregation', () => {
  const ch = createDefaultCharacter('Aldric', 'Hearthbound', 'human', 'male');
  ch.stats.level = 9;
  assert.equal(getTalentLearnStatus(ch, 'aa_ashen_conduit').ok, false);

  ch.stats.level = 10;
  ch.specializedClass = 'Archon of Ash';
  assert.equal(getAvailableTalentPoints(ch), 2);

  // Wrong tree rejected
  assert.equal(getTalentLearnStatus(ch, 'dk_crimson_cleave').ok, false);

  // Tier II locked before 3 points spent
  assert.equal(getTalentLearnStatus(ch, 'aa_spellfire_surge').ok, false);

  // Tier I learnable
  assert.equal(getTalentLearnStatus(ch, 'aa_ashen_conduit').ok, true);
  ch.classTalents = { aa_ashen_conduit: 2 };
  assert.equal(getSpentTalentPoints(ch), 2);
  assert.equal(getAvailableTalentPoints(ch), 0);
  assert.equal(getTalentLearnStatus(ch, 'aa_pyroblast').ok, false);

  // Level up to 12 -> +2 more TP (total 4)
  ch.stats.level = 12;
  assert.equal(getAvailableTalentPoints(ch), 2);
  ch.classTalents.aa_ashen_conduit = 3;
  // Now 3 spent + prereq met -> Tier II aa_spellfire_surge unlocked, aa_frost_nova still blocked by missing aa_astral_flow
  assert.equal(getTalentLearnStatus(ch, 'aa_spellfire_surge').ok, true);
  assert.equal(getTalentLearnStatus(ch, 'aa_frost_nova').ok, false);

  // Passive bonus aggregation reflects invested ranks
  const bonuses = aggregateClassTalentBonuses(ch);
  assert.ok(bonuses.spellDamageMult > 1.25);
  assert.equal(bonuses.arcanaFlat, 9);
  const summary = summarizePassiveBonuses(bonuses);
  assert.ok(summary.some((s) => s.includes('Arcana')));
  assert.ok(summary.some((s) => s.includes('Spell DMG')));

  // Sanitization strips cross-class keys and clamps excessive ranks
  const sanitized = sanitizeClassTalents(
    { aa_ashen_conduit: 99, dk_crimson_cleave: 2, invalid_key: 1 },
    'Archon of Ash'
  );
  assert.deepEqual(sanitized, { aa_ashen_conduit: 3 });
});

test('cooldown on active class or animal skill seamlessly falls back to equipped weapon attack without needing weapon on hotbar', () => {
  // Human hero with equipped weapon NOT on the 1-9 hotbar (hotbar only has a class skill)
  const hero = createDefaultCharacter('Seren', 'Hearthbound', 'human', 'female');
  hero.stats.level = 12;
  hero.stats.maxStamina = 120;
  hero.stats.maxMana = 120;
  hero.specializedClass = 'Nightblade Assassin';
  hero.classTalents = { nb_smoke_veil: 1 };
  assert.ok(hero.equippedWeaponId, 'Default hero should have an equipped weapon');
  hero.hotbar = [
    { kind: 'class_skill', skillId: 'nb_smoke_veil' },
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];

  const world = createNewWorldSave('Cooldown Test Realm', 771122);
  const sim = new GameSimulation(hero, world, createNoopCallbacks());
  sim.activeHotbarIndex = 0;
  sim.player.stamina = 120;
  sim.player.mana = 120;

  // First click fires the class skill and puts it on cooldown
  sim.triggerPrimaryAction(sim.player.x + 80, sim.player.y);
  assert.ok(
    (sim.classSkillCooldowns['nb_smoke_veil'] ?? 0) > 0,
    'nb_smoke_veil should be on cooldown after casting'
  );

  // Clear attackCooldown while skill remains on cooldown, refill stamina, clear floating texts
  sim.player.attackCooldown = 0;
  sim.player.swingTimer = 0;
  sim.player.stamina = sim.character.stats.maxStamina;
  const staminaBefore = sim.player.stamina;
  sim.floatingTexts = [];

  // Second click should automatically fall back to equipped weapon default attack with no cooldown spam
  sim.triggerPrimaryAction(sim.player.x + 80, sim.player.y);
  assert.ok(
    sim.player.attackCooldown > 0,
    'Equipped weapon attack should trigger and set player.attackCooldown while skill is on cooldown'
  );
  assert.ok(
    sim.player.stamina < staminaBefore || sim.player.swingTimer > 0,
    'Equipped weapon attack should swing or consume weapon stamina'
  );
  const cooldownSpam = sim.floatingTexts.filter((ft) => /cooldown|:\s*\d+\.\d+s/i.test(ft.text));
  assert.equal(cooldownSpam.length, 0, 'Should not spam cooldown floating text on fallback attack');

  // Animal player (wolf) with only an animal_skill on hotbar falls back to natural weapon on cooldown
  const wolf = createDefaultCharacter('Fenris', 'Hearthbound', 'wolf', 'male');
  wolf.stats.maxStamina = 120;
  wolf.hotbar = [
    { kind: 'animal_skill', skillId: 'wolf_pounce' },
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  const wolfSim = new GameSimulation(wolf, createNewWorldSave('Wolf Test', 882233), createNoopCallbacks());
  wolfSim.activeHotbarIndex = 0;
  wolfSim.player.stamina = 120;
  wolfSim.animalSkillCooldowns['wolf_pounce'] = 4.5;
  wolfSim.player.attackCooldown = 0;
  wolfSim.player.swingTimer = 0;
  wolfSim.floatingTexts = [];

  wolfSim.triggerPrimaryAction(wolfSim.player.x + 60, wolfSim.player.y);
  assert.ok(
    wolfSim.player.attackCooldown > 0,
    'Animal player should fall back to natural bite/claw attack while animal skill is on cooldown'
  );
  assert.equal(
    wolfSim.floatingTexts.filter((ft) => /cooldown|:\s*\d+\.\d+s/i.test(ft.text)).length,
    0,
    'Animal cooldown fallback should not emit cooldown text'
  );
});

test('Smoke Veil spawns an expanding smoke_cloud, suppresses sound, and breaks distant enemy aggro', () => {
  const rogue = createDefaultCharacter('Vex', 'Hearthbound', 'human', 'male');
  rogue.stats.level = 12;
  rogue.stats.maxStamina = 120;
  rogue.stats.maxMana = 120;
  rogue.specializedClass = 'Nightblade Assassin';
  rogue.classTalents = { nb_smoke_veil: 1 };

  const world = createNewWorldSave('Smoke Veil Realm', 553311);
  const sim = new GameSimulation(rogue, world, createNoopCallbacks());
  sim.player.stamina = 120;
  sim.player.mana = 120;
  sim.skillEffects = [];

  // Place a mock alerted enemy 90px away
  sim.enemies.push({
    id: 'test_bandit_smoke',
    kind: 'bandit_raider',
    name: 'Bandit Scout',
    level: 5,
    x: sim.player.x + 90,
    y: sim.player.y,
    vx: 0,
    vy: 0,
    facing: Math.PI,
    hp: 60,
    maxHp: 60,
    speed: 75,
    damage: 8,
    range: 28,
    attackCooldown: 0,
    windupTimer: 0,
    staggerTimer: 0,
    hitFlash: 0,
    aiState: 'hunt',
    alertTimer: 5,
    detectRange: 200,
    patrolTimer: 1,
    patrolX: sim.player.x + 90,
    patrolY: sim.player.y,
  });

  const ok = sim.performClassSkill('nb_smoke_veil', sim.player.x + 40, sim.player.y);
  assert.equal(ok, true, 'nb_smoke_veil should fire');

  const cloud = sim.skillEffects.find((fx) => fx.kind === 'smoke_cloud');
  assert.ok(cloud, 'nb_smoke_veil must spawn a smoke_cloud visual effect');
  assert.equal(cloud.radius, 115, 'smoke_cloud radius should match 115px spread');
  assert.equal(cloud.duration, 6, 'rank 1 smoke_cloud duration should be 6s');
  assert.equal(
    sim.isPointInsideSmokeCloud(sim.player.x, sim.player.y),
    true,
    'player inside newly cast Smoke Veil should register inside smoke cloud'
  );
  assert.equal(
    sim.isPointInsideSmokeCloud(sim.player.x + 300, sim.player.y),
    false,
    'far-away point should not register inside smoke cloud'
  );

  // Smoke Veil must not emit loud 160px noise that immediately wakes nearby enemies
  const noiseTimer = (sim as unknown as { playerNoiseTimer: number }).playerNoiseTimer;
  assert.equal(noiseTimer, 0, 'Smoke Veil must clear playerNoiseTimer so enemies do not hear cast');

  const scout = sim.enemies.find((e) => e.id === 'test_bandit_smoke');
  assert.ok(scout);
  assert.equal(scout.alertTimer, 0, 'Smoke Veil should drop alertTimer on enemy >32px away');
  assert.equal(scout.aiState, 'patrol', 'Smoke Veil should reset chasing enemy to patrol');
});

test('all 24 active class skills execute cleanly and emit matching animated SkillEffect visuals (including clamped Briar Snare)', () => {
  const world = createNewWorldSave('Skill VFX Audit', 994411);
  const ch = createDefaultCharacter('Tester', 'Hearthbound', 'human', 'male');
  ch.stats.level = 25;
  ch.stats.maxHp = 240;
  ch.stats.maxMana = 300;
  ch.stats.maxStamina = 300;
  const sim = new GameSimulation(ch, world, createNoopCallbacks());
  let activeTested = 0;

  for (const specId of ALL_SPECIALIZATION_IDS) {
    const tree = CLASS_SKILL_TREES[specId];
    const activeNodes = tree.nodes.filter((n) => n.kind === 'active');

    for (const node of activeNodes) {
      sim.character.specializedClass = tree.title;
      sim.character.classTalents = { [node.id]: 1 };
      sim.player.hp = 180;
      sim.player.mana = 300;
      sim.player.stamina = 300;
      sim.skillEffects = [];
      sim.classSkillCooldowns = {};

      const fired = sim.performClassSkill(node.id, sim.player.x + 120, sim.player.y);
      assert.equal(fired, true, `Active skill ${node.id} (${tree.title}) failed to fire`);
      assert.ok(
        sim.skillEffects.length >= 1,
        `Active skill ${node.id} (${tree.title}) spawned 0 SkillEffects`
      );
      activeTested += 1;

      if (node.id === 'gm_snare_arrow') {
        sim.skillEffects = [];
        sim.classSkillCooldowns = {};
        sim.player.mana = 300;
        sim.player.stamina = 300;
        const farFired = sim.performClassSkill('gm_snare_arrow', sim.player.x + 900, sim.player.y);
        assert.equal(farFired, true);
        const snare = sim.skillEffects.find((fx) => fx.kind === 'snare_zone');
        assert.ok(snare, 'gm_snare_arrow must spawn a snare_zone');
        const dist = Math.hypot(snare.x - sim.player.x, snare.y - sim.player.y);
        assert.ok(dist <= 281, `snare_zone distance ${dist} exceeded 280px max clamp`);
      }
    }
  }

  assert.equal(activeTested, 24, 'Expected to verify all 24 active class skills');
});

test('quickUseProvision preserves tactical combat buffs, Perfect Parry refunds stamina/riposte, and drop magnet pulls within 96px', () => {
  const hero = createDefaultCharacter('Alden', 'Hearthbound', 'human', 'male');
  hero.stats.maxHp = 160;
  hero.stats.maxStamina = 120;
  hero.inventory = [
    { ...ITEM_CATALOG.blade_whetstone, count: 1 },
    { ...ITEM_CATALOG.ironbark_draught, count: 1 },
  ];
  const world = createNewWorldSave('Combat Feel Realm', 246810);
  const sim = new GameSimulation(hero, world, createNoopCallbacks());
  sim.player.hp = 60;
  sim.player.stamina = 40;
  sim.player.attackCooldown = 0.35;

  // Quick-heal [Q] should NOT consume tactical buffs like blade_whetstone or ironbark_draught
  const usedTactical = sim.quickUseProvision();
  assert.equal(usedTactical, false, 'quickUseProvision should not waste tactical combat consumables');
  assert.equal(sim.character.inventory.find((i) => i.id === 'blade_whetstone')?.count, 1);
  assert.equal(sim.character.inventory.find((i) => i.id === 'ironbark_draught')?.count, 1);

  // Adding a salve_bandage starts its timed healing action on [Q]
  sim.character.inventory.push({ ...ITEM_CATALOG.salve_bandage, count: 1 });
  const usedSalve = sim.quickUseProvision();
  assert.equal(usedSalve, true, 'quickUseProvision should select salve_bandage when injured');
  assert.equal(sim.player.blocking, false);

  // Perfect Parry refunds +18 stamina and caps attackCooldown <= 0.06 for immediate riposte
  sim.player.stamina = 40;
  sim.player.attackCooldown = 0.4;
  sim.player.blocking = true;
  sim.player.parryWindow = 0.25;
  const bandit = {
    id: 'parry_bandit',
    kind: 'bandit_raider' as const,
    name: 'Bandit',
    level: 4,
    x: sim.player.x + 28,
    y: sim.player.y,
    vx: 0,
    vy: 0,
    facing: Math.PI,
    hp: 90,
    maxHp: 90,
    speed: 75,
    damage: 16,
    range: 28,
    attackCooldown: 0,
    windupTimer: 0,
    staggerTimer: 0,
    hitFlash: 0,
    aiState: 'hunt' as const,
    alertTimer: 5,
    detectRange: 200,
    patrolTimer: 1,
    patrolX: sim.player.x + 28,
    patrolY: sim.player.y,
  };
  sim.enemies.push(bandit);
  (sim as unknown as { applyDamageToPlayer: (d: number, e?: typeof bandit) => void }).applyDamageToPlayer(18, bandit);
  assert.equal(sim.player.stamina, 58, 'Perfect Parry should refund +18 Stamina');
  assert.ok(sim.player.attackCooldown <= 0.06, 'Perfect Parry should reset attackCooldown for instant riposte');
  assert.ok(bandit.staggerTimer >= 1.5, 'Perfect Parry should stagger the attacker');

  // Drop magnet pulls items at 80px distance (within expanded 96px radius)
  sim.drops = [
    {
      id: 'magnet_drop_1',
      kind: 'item',
      label: 'Wood',
      x: sim.player.x + 80,
      y: sim.player.y,
      vx: 0,
      vy: 0,
      itemId: 'wood',
      spriteKey: 'wood',
      count: 1,
      life: 30,
    },
  ];
  (sim as unknown as { updateDrops: (dt: number) => void }).updateDrops(0.2);
  assert.ok(sim.drops[0].x < sim.player.x + 80, 'Drop within 96px should be magnetized toward player');
});

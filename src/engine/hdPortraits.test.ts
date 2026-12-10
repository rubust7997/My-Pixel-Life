import assert from 'node:assert/strict';
import test from 'node:test';
import {
  drawHdNpcPortrait,
  drawHdSceneBackdrop,
  parsePortraitMood,
  PortraitMood,
  resolveNpcPortraitArchetype,
  resolveSceneBackdropKind,
  SceneBackdropKind,
} from './hdPortraits';
import { RaceId, WorldNPC } from '../types/game';
import { ANIME_BASE_LANDMARKS, resolveAnimePortraitSpec } from './animePortraitSpecs';

function createMockCanvasCtx() {
  const noop = () => {};
  let lastImage: { width: number; height: number; nonTransparent: number; data: Uint8ClampedArray } | null = null;
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    imageSmoothingEnabled: false,
    save: noop,
    restore: noop,
    clearRect: noop,
    fillRect: noop,
    createImageData: (w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4),
    }),
    putImageData: (img: ImageData) => {
      let nonTransparent = 0;
      for (let i = 3; i < img.data.length; i += 4) {
        if (img.data[i] > 0) nonTransparent++;
      }
      lastImage = { width: img.width, height: img.height, nonTransparent, data: img.data };
    },
    getLastImage: () => lastImage,
  };
  return ctx as unknown as CanvasRenderingContext2D & {
    getLastImage: () => { width: number; height: number; nonTransparent: number; data: Uint8ClampedArray } | null;
  };
}

test('parsePortraitMood and resolveSceneBackdropKind map NPCs and mood cues accurately', () => {
  assert.equal(parsePortraitMood('fierce challenge'), 'fierce');
  assert.equal(parsePortraitMood('warm welcome'), 'warm');
  assert.equal(parsePortraitMood('Gentle, Hopeful'), 'warm');
  assert.equal(parsePortraitMood('Flattered'), 'flirty');
  assert.equal(parsePortraitMood('Romantic'), 'flirty');
  assert.equal(parsePortraitMood('wary glance'), 'wary');
  assert.equal(parsePortraitMood('shy blush'), 'shy');
  assert.equal(parsePortraitMood('Flustered'), 'shy');
  assert.equal(parsePortraitMood('Overjoyed'), 'awestruck');
  assert.equal(parsePortraitMood('Heartbroken'), 'sad');
  assert.equal(parsePortraitMood('Hurt, Solemn'), 'sad');
  assert.equal(parsePortraitMood('Curious, Eager'), 'happy');
  assert.equal(parsePortraitMood(''), 'neutral');

  assert.equal(resolveSceneBackdropKind({ faction: 'patron' }), 'sanctum');
  assert.equal(resolveSceneBackdropKind({ occupation: 'blacksmith' }), 'smithy');
  assert.equal(resolveSceneBackdropKind({ occupation: 'tavernkeeper' }), 'tavern');
  assert.equal(resolveSceneBackdropKind({ occupation: 'merchant' }), 'market');
  assert.equal(resolveSceneBackdropKind({ occupation: 'guard' }), 'guild');
  assert.equal(resolveSceneBackdropKind({ factionId: 'monster_horde' }), 'warren');
});

test('resolveNpcPortraitArchetype tailors unique poses, props, and details per NPC role & identity', () => {
  const smith = resolveNpcPortraitArchetype({
    id: 'npc_oak_smith',
    name: 'Garrick',
    spriteKey: 'blacksmith',
    occupation: 'blacksmith',
  });
  assert.equal(smith.poseKind, 'hammer_shoulder');
  assert.equal(smith.propKind, 'smith_hammer');
  assert.equal(smith.faceMark, 'soot_smudge');

  const tavern = resolveNpcPortraitArchetype({
    id: 'npc_oak_tavernkeeper',
    name: 'Bramwell',
    spriteKey: 'tavernkeeper',
    occupation: 'tavernkeeper',
  });
  assert.equal(tavern.poseKind, 'tankard_hearth');
  assert.equal(tavern.propKind, 'tankard');

  const elder = resolveNpcPortraitArchetype({
    id: 'npc_thorne',
    name: 'Elder Thorne',
    spriteKey: 'guildmaster',
    occupation: 'elder',
    isElder: true,
  });
  assert.equal(elder.poseKind, 'warden_arms');
  assert.equal(elder.propKind, 'guild_staff');
  assert.equal(elder.eyewear, 'brass_spectacles');

  const hunter = resolveNpcPortraitArchetype({
    id: 'npc_kael',
    name: 'Kael',
    spriteKey: 'ranger',
    occupation: 'hunter',
  });
  assert.equal(hunter.poseKind, 'ranger_bow');
  assert.equal(hunter.propKind, 'bow_quiver');
  assert.equal(hunter.faceMark, 'cheek_scar');

  const coven = resolveNpcPortraitArchetype({
    id: 'npc_vesper',
    name: 'Vesper',
    spriteKey: 'acolyte',
    roleTitle: 'Coven Emissary',
  });
  assert.equal(coven.poseKind, 'scholar_tome');
  assert.equal(coven.propKind, 'potion_flask');
  assert.equal(coven.faceMark, 'rune_mark');

  const patron = resolveNpcPortraitArchetype({
    id: 'npc_aurelion',
    name: 'Aurelion',
    spriteKey: 'aurelion',
    faction: 'patron',
  });
  assert.equal(patron.poseKind, 'patron_divine');
});

test('16-bit volumetric pixel portraits and masonry backdrops render cleanly across all occupations, races, moods, and scenes', () => {
  const ctx = createMockCanvasCtx();
  const scenes: SceneBackdropKind[] = [
    'tavern',
    'smithy',
    'market',
    'apothecary',
    'stable',
    'guild',
    'sanctum',
    'warren',
    'wilds',
  ];
  for (const scene of scenes) {
    for (const weather of ['clear', 'rain', 'frost_gale', 'blood_moon']) {
      drawHdSceneBackdrop(ctx, 576, 270, { scene, phase: 'Night', weather, timeSec: 1.5 });
    }
  }

  const occupations: Array<WorldNPC['occupation']> = [
    'merchant',
    'blacksmith',
    'tavernkeeper',
    'brewer',
    'baker',
    'beekeeper',
    'doctor',
    'butcher',
    'hunter',
    'fisherman',
    'farmer',
    'miller',
    'carpenter',
    'tanner',
    'miner',
    'lumberjack',
    'stablemaster',
    'guard',
    'scholar',
    'elder',
    'villager',
  ];

  for (const occ of occupations) {
    drawHdNpcPortrait(
      ctx,
      288,
      270,
      {
        id: `npc_test_${occ}`,
        name: `Test ${occ}`,
        spriteKey: occ ?? 'villager',
        occupation: occ,
      },
      'warm',
      0,
      1.8,
      true
    );
  }

  const races: RaceId[] = [
    'human',
    'elf',
    'dwarf',
    'goblin',
    'orc',
    'ashborn',
    'kobold',
    'skeleton',
    'slime',
  ];
  const moods: PortraitMood[] = [
    'neutral',
    'happy',
    'warm',
    'angry',
    'wary',
    'fierce',
    'shy',
    'awestruck',
    'sad',
    'startled',
  ];

  for (const race of races) {
    for (const gender of ['male', 'female'] as const) {
      for (const mood of moods) {
        drawHdNpcPortrait(
          ctx,
          288,
          270,
          {
            id: `npc_${race}_${gender}`,
            name: `Alden ${race}`,
            spriteKey: race === 'human' ? 'merchant' : 'elder',
            occupation: 'merchant',
            race,
            gender,
          },
          mood,
          mood === 'neutral' ? 0.8 : 0,
          2.2,
          mood === 'happy'
        );
      }
    }
  }

  for (const [id, name, spriteKey, occ] of [
    ['npc_aurelion', 'Aurelion', 'aurelion', undefined],
    ['npc_bram', 'Bram', 'guard_spearman', 'guard'],
    ['npc_thorne', 'Elder Thorne', 'guildmaster', 'elder'],
    ['npc_kael', 'Kael', 'ranger', 'hunter'],
    ['npc_lyra', 'Lyra', 'villager', 'villager'],
    ['npc_vesper', 'Vesper', 'acolyte', 'scholar'],
  ] as const) {
    drawHdNpcPortrait(
      ctx,
      288,
      270,
      {
        id,
        name,
        spriteKey,
        occupation: occ,
        faction: id === 'npc_aurelion' ? 'patron' : undefined,
      },
      'happy',
      0,
      0.9,
      true
    );
  }

  const last = ctx.getLastImage();
  assert.ok(last && last.width === 288 && last.height === 270);
  assert.ok(last.nonTransparent > 14000, `Expected rich 270p chest-up anime bust coverage, got ${last?.nonTransparent}`);
});

test('portraits enforce short proportional necks, unmistakable female vs male anatomy, and race features', () => {
  const ctx = createMockCanvasCtx();
  const rowSpan = (data: Uint8ClampedArray, y: number) => {
    let minX = 288;
    let maxX = -1;
    for (let x = 0; x < 288; x++) {
      if (data[(y * 288 + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    return maxX >= minX ? maxX - minX + 1 : 0;
  };
  const centerSkinWidth = (data: Uint8ClampedArray, y: number) => {
    let count = 0;
    for (let x = 118; x <= 170; x++) {
      const p = (y * 288 + x) * 4;
      if (data[p + 3] > 0 && data[p] > 160 && data[p] > data[p + 2] + 15) count++;
    }
    return count;
  };

  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_f_human', name: 'Elara', spriteKey: 'merchant', occupation: 'merchant', race: 'human', gender: 'female' },
    'warm',
    0,
    0,
    false
  );
  const fImg = ctx.getLastImage()!;
  const femaleNeckSkin = centerSkinWidth(fImg.data, 148);
  const femaleTorsoSpan = rowSpan(fImg.data, 184);
  // Measure DxD pleated white bust width at y=189 vs cinched corset waist width at y=230 on fImg
  const centerBrightWidth = (data: Uint8ClampedArray, y: number) => {
    let minX = 288;
    let maxX = -1;
    for (let x = 104; x <= 184; x++) {
      const p = (y * 288 + x) * 4;
      if (data[p + 3] > 0 && data[p] > 175 && data[p + 1] > 170 && data[p + 2] > 165) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    return maxX >= minX ? maxX - minX + 1 : 0;
  };
  const femaleBustWidth = centerBrightWidth(fImg.data, 189);
  let rightWaistEdge = 144;
  for (let x = 144; x <= 176; x++) {
    const p = (230 * 288 + x) * 4;
    if (fImg.data[p + 3] === 0 || (fImg.data[p] > 175 && fImg.data[p + 1] > 170 && fImg.data[p + 2] > 165)) {
      break;
    }
    rightWaistEdge = x;
  }
  const femaleCorsetWaistWidth = (rightWaistEdge - 144) * 2;

  // Female Valkyrie (guard) displays clear upper-chest skin neckline above gold-laced corset
  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_f_guard', name: 'Freya', spriteKey: 'guard', occupation: 'guard', race: 'human', gender: 'female' },
    'warm',
    0,
    0,
    false
  );
  const fGuardImg = ctx.getLastImage()!;
  const femaleChestSkin = centerSkinWidth(fGuardImg.data, 178);

  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_m_human', name: 'Alden', spriteKey: 'merchant', occupation: 'merchant', race: 'human', gender: 'male' },
    'warm',
    0,
    0,
    false
  );
  const mImg = ctx.getLastImage()!;
  const maleChestSkin = centerSkinWidth(mImg.data, 178);
  const maleTorsoSpan = rowSpan(mImg.data, 184);
  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_m_elf_neck', name: 'Caelum', spriteKey: 'merchant', occupation: 'merchant', race: 'elf', gender: 'male' },
    'warm',
    0,
    0,
    false
  );
  const mElfImg = ctx.getLastImage()!;
  const maleNeckSkin = centerSkinWidth(mElfImg.data, 148);

  assert.ok(femaleNeckSkin >= 16 && femaleNeckSkin <= 25, `Expected slim female neck skin width at y=148, got ${femaleNeckSkin}`);
  assert.ok(maleNeckSkin > femaleNeckSkin, `Expected male neck (${maleNeckSkin}) thicker than female (${femaleNeckSkin})`);
  assert.ok(femaleChestSkin >= 20 && maleChestSkin === 0, `Expected visible female upper-chest neckline (${femaleChestSkin}) vs covered male chest (${maleChestSkin})`);
  assert.ok(femaleBustWidth >= 56 && femaleCorsetWaistWidth <= 48 && femaleBustWidth > femaleCorsetWaistWidth, `Expected sculpted hourglass taper bust (${femaleBustWidth}) > cinched waist (${femaleCorsetWaistWidth})`);
  assert.ok(maleTorsoSpan > femaleTorsoSpan + 16, `Expected broad male torso (${maleTorsoSpan}) > slim female torso (${femaleTorsoSpan})`);

  // Female Elf horizontal ears extend wide past side hair at y = 94 (headY = 102)
  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_f_elf', name: 'Sylphie', spriteKey: 'villager', occupation: 'villager', race: 'elf', gender: 'female' },
    'warm',
    0,
    0,
    false
  );
  const elfImg = ctx.getLastImage()!;
  assert.ok(rowSpan(elfImg.data, 94) >= 135, 'Expected ultra-long horizontal elf ears spanning wide across head row');

  // Female Ashborn curved horns extend cleanly out near headY - 32 (y ~ 70)
  drawHdNpcPortrait(
    ctx,
    288,
    270,
    { id: 'npc_f_ashborn', name: 'Kaelith', spriteKey: 'villager', occupation: 'villager', race: 'ashborn', gender: 'female' },
    'neutral',
    0,
    0,
    false
  );
  const ashImg = ctx.getLastImage()!;
  assert.ok(rowSpan(ashImg.data, 70) >= 120, 'Expected sweeping Ashborn horns extending wider than cranium');
});

test('resolveAnimePortraitSpec routes every race, gender, occupation, and patron into calibrated anime archetypes', () => {
  const tomas = resolveAnimePortraitSpec({
    id: 'npc_grim_vill_1',
    name: 'Tomas Wainwright',
    spriteKey: 'artisan',
    occupation: 'villager',
    race: 'human',
    gender: 'male',
  });
  assert.ok(tomas.baseId === 'hero_male' || tomas.baseId === 'merchant_innkeep');

  const sera = resolveAnimePortraitSpec({
    id: 'npc_grim_sera',
    name: 'Sera Weaver',
    spriteKey: 'villager',
    occupation: 'villager',
    race: 'human',
    gender: 'female',
  });
  assert.ok(sera.baseId === 'guild_female' || sera.baseId === 'maiden_artisan');

  const lyra = resolveAnimePortraitSpec({
    id: 'npc_lyra',
    name: 'Lyra Briarbow',
    spriteKey: 'ranger',
    occupation: 'guard',
    race: 'elf',
    gender: 'female',
  });
  assert.equal(lyra.baseId, 'ranger_female');
  assert.equal(lyra.auraKind, 'sylvan_petals');

  const smith = resolveAnimePortraitSpec({
    id: 'npc_oak_smith',
    name: 'Master Smith Halvar',
    spriteKey: 'artisan',
    occupation: 'blacksmith',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(smith.baseId, 'craftsman_male');
  assert.equal(smith.auraKind, 'forge_ember');

  const kaelith = resolveAnimePortraitSpec({
    id: 'npc_ash_f',
    name: 'Kaelith',
    spriteKey: 'acolyte',
    occupation: 'scholar',
    race: 'ashborn',
    gender: 'female',
  });
  assert.equal(kaelith.baseId, 'ashborn_female');

  const goblin = resolveAnimePortraitSpec({
    id: 'npc_gob_scout',
    name: 'Skritch',
    spriteKey: 'hunter',
    occupation: 'hunter',
    race: 'goblin',
    gender: 'male',
  });
  assert.equal(goblin.baseId, 'goblin_rogue');
  assert.equal(goblin.isGoblinMasked, true);

  const aurelion = resolveAnimePortraitSpec({
    id: 'npc_aurelion',
    name: 'Aurelion, Ember Patron',
    spriteKey: 'aurelion',
    faction: 'patron',
    occupation: 'elder',
    race: 'human',
    gender: 'male',
  });
  assert.equal(aurelion.baseId, 'aurelion_patron');
  assert.equal(aurelion.isPatron, true);
  assert.equal(aurelion.auraKind, 'patron_solar');

  const thorne = resolveAnimePortraitSpec({
    id: 'npc_thorne',
    name: 'Guildmaster Thorne',
    spriteKey: 'guildmaster',
    occupation: 'elder',
    race: 'human',
    gender: 'male',
    isElder: true,
  });
  assert.equal(thorne.baseId, 'elder_sage');
  assert.equal(thorne.eyewear, 'brass_spectacles');
  assert.equal(thorne.headgearOverlay, 'elder_crown');

  const aldric = resolveAnimePortraitSpec({
    id: 'npc_oak_doctor',
    name: 'Chirurgeon Aldric',
    spriteKey: 'acolyte',
    occupation: 'doctor',
    race: 'human',
    gender: 'male',
  });
  assert.equal(aldric.baseId, 'scholar_mage');
  assert.equal(aldric.propKind, 'potion_flask');

  const aldous = resolveAnimePortraitSpec({
    id: 'npc_oak_miller',
    name: 'Aldous Millhand',
    spriteKey: 'artisan',
    occupation: 'miller',
    race: 'human',
    gender: 'male',
  });
  assert.equal(aldous.baseId, 'woodwright_male');

  const maren = resolveAnimePortraitSpec({
    id: 'npc_grim_farmer',
    name: 'Farmer Maren',
    spriteKey: 'farmer',
    occupation: 'farmer',
    race: 'human',
    gender: 'female',
  });
  assert.equal(maren.baseId, 'harvest_maiden');

  const lysandra = resolveAnimePortraitSpec({
    id: 'npc_grim_doctor',
    name: 'Apothecary Lysandra',
    spriteKey: 'acolyte',
    occupation: 'doctor',
    race: 'human',
    gender: 'female',
  });
  assert.equal(lysandra.baseId, 'apothecary_female');

  const ashMale = resolveAnimePortraitSpec({
    id: 'npc_ash_m',
    name: 'Malakor',
    spriteKey: 'villager',
    occupation: 'merchant',
    race: 'ashborn',
    gender: 'male',
  });
  assert.equal(ashMale.baseId, 'ashborn_male');

  const ashRogue = resolveAnimePortraitSpec({
    id: 'npc_ash_rogue_f',
    name: 'Seraphina',
    spriteKey: 'merchant',
    occupation: 'tanner',
    race: 'ashborn',
    gender: 'female',
  });
  assert.equal(ashRogue.baseId, 'ashborn_rogue_female');

  const dwarfFemale = resolveAnimePortraitSpec({
    id: 'npc_oak_merchant',
    name: 'Quartermaster Bera',
    spriteKey: 'merchant',
    occupation: 'merchant',
    race: 'dwarf',
    gender: 'female',
  });
  assert.equal(dwarfFemale.baseId, 'dwarf_female');

  const elfMale = resolveAnimePortraitSpec({
    id: 'npc_elf_m',
    name: 'Thalion',
    spriteKey: 'ranger',
    occupation: 'hunter',
    race: 'elf',
    gender: 'male',
  });
  assert.equal(elfMale.baseId, 'elf_male');

  const knightMale = resolveAnimePortraitSpec({
    id: 'npc_bram',
    name: 'Captain Bram',
    spriteKey: 'guard_spearman',
    occupation: 'guard',
    race: 'human',
    gender: 'male',
  });
  assert.equal(knightMale.baseId, 'knight_male');

  const valkyrieFemale = resolveAnimePortraitSpec({
    id: 'npc_freya',
    name: 'Shieldmaiden Freya',
    spriteKey: 'guard',
    occupation: 'guard',
    race: 'human',
    gender: 'female',
  });
  assert.equal(valkyrieFemale.baseId, 'valkyrie_female');

  const orcWarrior = resolveAnimePortraitSpec({
    id: 'npc_grom',
    name: 'Grommash',
    spriteKey: 'brute',
    occupation: 'guard',
    race: 'orc',
    gender: 'male',
  });
  assert.equal(orcWarrior.baseId, 'orc_warrior');
  assert.equal(orcWarrior.isTusked, true);

  const orcFemale = resolveAnimePortraitSpec({
    id: 'npc_orc_f',
    name: 'Urzoga',
    spriteKey: 'guard',
    occupation: 'guard',
    race: 'orc',
    gender: 'female',
  });
  assert.equal(orcFemale.baseId, 'orc_female');
  assert.equal(orcFemale.isTusked, true);

  // Every town NPC gets a unique combined visual signature (base, hues, hair, eyes, eyewear, headgear, props)
  const sampleRoster: Array<Parameters<typeof resolveAnimePortraitSpec>[0]> = [
    { id: 'npc_aurelion', name: 'Aurelion, Ember Patron', spriteKey: 'aurelion', faction: 'patron', occupation: 'elder', race: 'human' },
    { id: 'npc_thorne', name: 'Guildmaster Thorne', spriteKey: 'guildmaster', occupation: 'elder', race: 'human', isElder: true },
    { id: 'npc_oak_smith', name: 'Master Smith Halvar', spriteKey: 'artisan', occupation: 'blacksmith', race: 'dwarf' },
    { id: 'npc_oak_miller', name: 'Aldous Millhand', spriteKey: 'artisan', occupation: 'miller', race: 'human' },
    { id: 'npc_oak_farmer', name: 'Farmer Corin', spriteKey: 'farmer', occupation: 'farmer', race: 'elf' },
    { id: 'npc_oak_carpenter', name: 'Sawyer Fenn', spriteKey: 'artisan', occupation: 'carpenter', race: 'elf' },
    { id: 'npc_oak_tanner', name: 'Tanner Vaelen', spriteKey: 'artisan', occupation: 'tanner', race: 'ashborn' },
    { id: 'npc_oak_merchant', name: 'Quartermaster Bera', spriteKey: 'merchant', occupation: 'merchant', race: 'dwarf' },
    { id: 'npc_oak_doctor', name: 'Chirurgeon Aldric', spriteKey: 'acolyte', occupation: 'doctor', race: 'human' },
    { id: 'npc_oak_butcher', name: 'Butcher Torvin', spriteKey: 'butcher', occupation: 'butcher', race: 'dwarf' },
    { id: 'npc_oak_hunter', name: 'Ranger Corwin', spriteKey: 'hunter', occupation: 'hunter', race: 'elf' },
    { id: 'npc_kael', name: 'Kael the Shieldbearer', spriteKey: 'vanguard', occupation: 'guard', race: 'human' },
    { id: 'npc_lyra', name: 'Lyra Briarbow', spriteKey: 'ranger', occupation: 'guard', race: 'elf' },
    { id: 'npc_vesper', name: 'Brother Vesper', spriteKey: 'acolyte', occupation: 'scholar', race: 'ashborn' },
    { id: 'npc_grimford_elder', name: 'Elder Rowan', spriteKey: 'merchant', occupation: 'elder', race: 'dwarf', isElder: true },
    { id: 'npc_grim_smith', name: 'Smith Orin', spriteKey: 'artisan', occupation: 'blacksmith', race: 'dwarf' },
    { id: 'npc_grim_farmer', name: 'Farmer Maren', spriteKey: 'farmer', occupation: 'farmer', race: 'human' },
    { id: 'npc_grim_merchant', name: 'Factor Kaelen', spriteKey: 'merchant', occupation: 'merchant', race: 'ashborn' },
    { id: 'npc_grim_doctor', name: 'Apothecary Lysandra', spriteKey: 'acolyte', occupation: 'doctor', race: 'elf' },
    { id: 'npc_grim_hunter', name: 'Tracker Sylvi', spriteKey: 'hunter', occupation: 'hunter', race: 'elf' },
    { id: 'npc_oak_vill_2', name: 'Sera Weaver', spriteKey: 'merchant', occupation: 'villager', race: 'elf' },
    { id: 'npc_grim_vill_1', name: 'Tomas Wainwright', spriteKey: 'artisan', occupation: 'villager', race: 'human' },
    { id: 'npc_oak_tavernkeeper', name: 'Barkeep Rowan', spriteKey: 'merchant', occupation: 'tavernkeeper', race: 'human' },
    { id: 'npc_grim_tavernkeeper', name: 'Hostess Maeve', spriteKey: 'merchant', occupation: 'tavernkeeper', race: 'human', gender: 'female' },
    { id: 'npc_oak_brewer', name: 'Brewer Dorin', spriteKey: 'artisan', occupation: 'brewer', race: 'dwarf' },
    { id: 'npc_grim_beekeeper', name: 'Apiarist Mira', spriteKey: 'farmer', occupation: 'beekeeper', race: 'human', gender: 'female' },
    { id: 'npc_grim_butcher', name: 'Butcher Harkon', spriteKey: 'butcher', occupation: 'butcher', race: 'human', gender: 'male' },
    { id: 'npc_human_tracker', name: 'Tracker Corvus', spriteKey: 'hunter', occupation: 'hunter', race: 'human', gender: 'male' },
  ];
  const signatures = new Set<string>();
  for (const n of sampleRoster) {
    const s = resolveAnimePortraitSpec(n);
    assert.ok(s.voiceArchetype, `${n.name} should expose personality voiceArchetype`);
    const sig = `${s.variantKey}|${s.eyewear}|${s.faceMark}|${s.headgearOverlay}|${s.propKind}|${s.badge}`;
    assert.ok(!signatures.has(sig), `Duplicate portrait signature found for ${n.name}: ${sig}`);
    signatures.add(sig);
  }

  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_tavernkeeper')!).baseId, 'tavern_barmaid');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_beekeeper')!).baseId, 'harvest_maiden');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_butcher')!).baseId, 'butcher_artisan_male');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_human_tracker')!).baseId, 'ranger_male');

  assert.equal(Object.keys(ANIME_BASE_LANDMARKS).length, 27);
  for (const [key, lm] of Object.entries(ANIME_BASE_LANDMARKS)) {
    assert.ok(lm.leftEye.x > 0.3 && lm.leftEye.x < 0.5, `${key} leftEye.x out of range`);
    assert.ok(lm.rightEye.x > 0.52 && lm.rightEye.x < 0.7, `${key} rightEye.x out of range`);
    assert.ok(lm.leftEye.y > 0.2 && lm.leftEye.y < 0.46, `${key} leftEye.y out of range`);
    assert.ok(lm.leftEye.rx >= 0.024 && lm.leftEye.rx <= 0.052, `${key} leftEye.rx proportional bound`);
    assert.ok(lm.leftEye.ry >= 0.009 && lm.leftEye.ry <= 0.026, `${key} leftEye.ry proportional bound`);
    assert.ok(lm.mouth.y > lm.leftEye.y && lm.mouth.y < 0.56, `${key} mouth.y out of range`);
    assert.ok(lm.mouth.w >= 0.036 && lm.mouth.w <= 0.072, `${key} mouth.w proportional bound`);
    assert.ok(
      lm.outfitShiftMinY >= 0.44 && lm.outfitShiftMinY > lm.mouth.y,
      `${key} outfitShiftMinY (${lm.outfitShiftMinY}) must stay strictly below face/eyes`
    );
    assert.ok(lm.protectedWhiteBoxes.length >= 1, `${key} must protect eye whites`);
    for (const box of lm.protectedWhiteBoxes) {
      assert.ok(box.xMin >= 0 && box.xMax <= 1 && box.xMin < box.xMax, `${key} invalid protected X bounds`);
      assert.ok(box.yMin >= 0 && box.yMax <= 1 && box.yMin < box.yMax, `${key} invalid protected Y bounds`);
    }
    if (lm.enclosedBgSeeds) {
      for (const seed of lm.enclosedBgSeeds) {
        assert.ok(seed.x > 0 && seed.x < 1 && seed.y > 0 && seed.y < 1, `${key} invalid enclosedBgSeed`);
      }
    }
  }
  // Tiefling overhaul uses cohesive crimson skin tones across all 3 Ashborn bases
  for (const tieflingKey of ['ashborn_female', 'ashborn_male', 'ashborn_rogue_female'] as const) {
    const [r, g, b] = ANIME_BASE_LANDMARKS[tieflingKey].skinRgb;
    assert.ok(r > 170 && r > g + 55 && r > b + 55, `${tieflingKey} should have crimson Tiefling skinRgb`);
  }
  assert.equal(ANIME_BASE_LANDMARKS.merchant_innkeep.hasOpenTeethSmile, false);
  assert.equal(ANIME_BASE_LANDMARKS.craftsman_male.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.elder_sage.hasBeard, true);
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.elf_female.hairGrayBand));
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.ashborn_female.hairHueRange));
  assert.ok((ANIME_BASE_LANDMARKS.guild_female.enclosedBgSeeds?.length ?? 0) >= 4);
  assert.ok((ANIME_BASE_LANDMARKS.maiden_artisan.enclosedBgSeeds?.length ?? 0) >= 2);
});


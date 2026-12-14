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
import {
  ANIME_BASE_LANDMARKS,
  buildPortraitAlignedHeroPaperDollSpec,
  buildPortraitAlignedNpcPaperDollSpec,
  PERMANENT_NPC_PORTRAIT_REGISTRY,
  PORTRAIT_PAPERDOLL_PROFILES,
  resolveAnimePortraitSpec,
} from './animePortraitSpecs';
import { REGION_ORDER } from './regions';
import { InfiniteWorldStore } from './worldGen';
import { createDefaultCharacter } from './catalog';
import {
  DEFAULT_HERO_SPRITE,
  SPRITE_ASHBORN_HERO,
  SPRITE_CHESTPLATE,
  SPRITE_DWARF_HERO,
  SPRITE_ELF_HERO,
  SPRITE_HELM,
} from './pixelArt';
import { createNewWorldSave } from './storage';
import { GameSimulation, SimulationCallbacks } from './simulation';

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
  assert.equal(tomas.baseId, 'human_villager_wainwright');

  const sera = resolveAnimePortraitSpec({
    id: 'npc_grim_sera',
    name: 'Sera Weaver',
    spriteKey: 'villager',
    occupation: 'villager',
    race: 'human',
    gender: 'female',
  });
  assert.notEqual(sera.baseId, 'hero_male');
  assert.ok(Boolean(ANIME_BASE_LANDMARKS[sera.baseId]));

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
  assert.ok(
    kaelith.baseId === 'ashborn_female' ||
      kaelith.baseId === 'ashborn_rogue_female' ||
      kaelith.baseId === 'ashborn_lady_female' ||
      kaelith.baseId === 'frost_ashborn_miller_female' ||
      kaelith.baseId === 'frost_ashborn_acolyte_female'
  );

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
  assert.equal(thorne.eyewear, 'none');
  assert.equal(thorne.headgearOverlay, 'none');

  const aldric = resolveAnimePortraitSpec({
    id: 'npc_oak_doctor',
    name: 'Chirurgeon Aldric',
    spriteKey: 'acolyte',
    occupation: 'doctor',
    race: 'human',
    gender: 'male',
  });
  assert.equal(aldric.baseId, 'scholar_mage');
  assert.equal(aldric.propKind, 'none');
  assert.equal(aldric.faceMark, 'none');

  const aldous = resolveAnimePortraitSpec({
    id: 'npc_oak_miller',
    name: 'Aldous Millhand',
    spriteKey: 'artisan',
    occupation: 'miller',
    race: 'human',
    gender: 'male',
  });
  assert.equal(aldous.baseId, 'miller_baker_hero');

  const vesper = resolveAnimePortraitSpec({
    id: 'npc_vesper',
    name: 'Brother Vesper',
    spriteKey: 'acolyte',
    occupation: 'scholar',
    race: 'ashborn',
    gender: 'male',
  });
  assert.equal(vesper.baseId, 'ashborn_scholar_lord');

  const mara = resolveAnimePortraitSpec({
    id: 'npc_mara_stable',
    name: 'Ostler Mara',
    spriteKey: 'artisan',
    occupation: 'stablemaster',
    race: 'elf',
    gender: 'female',
  });
  assert.equal(mara.baseId, 'stable_ostler_elf');

  const brigid = resolveAnimePortraitSpec({
    id: 'npc_oak_beekeeper',
    name: 'Apiarist Brigid',
    spriteKey: 'farmer',
    occupation: 'beekeeper',
    race: 'elf',
    gender: 'female',
  });
  assert.equal(brigid.baseId, 'beekeeper_apiarist_elf');

  const ansel = resolveAnimePortraitSpec({
    id: 'npc_oak_brewer',
    name: 'Cooper Ansel',
    spriteKey: 'artisan',
    occupation: 'brewer',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(ansel.baseId, 'brewer_cooper_dwarf');

  const durnan = resolveAnimePortraitSpec({
    id: 'npc_hearth_quarry',
    name: 'Quarrymaster Durnan',
    spriteKey: 'artisan',
    occupation: 'miner',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(durnan.baseId, 'quarry_miner_dwarf');

  const maren = resolveAnimePortraitSpec({
    id: 'npc_grim_farmer',
    name: 'Farmer Maren',
    spriteKey: 'farmer',
    occupation: 'farmer',
    race: 'human',
    gender: 'female',
  });
  assert.equal(maren.baseId, 'maiden_artisan');

  const corin = resolveAnimePortraitSpec({
    id: 'npc_oak_farmer',
    name: 'Farmer Corin',
    spriteKey: 'farmer',
    occupation: 'farmer',
    race: 'elf',
    gender: 'male',
  });
  assert.equal(corin.baseId, 'elf_farmer_male');

  const bramMerchant = resolveAnimePortraitSpec({
    id: 'npc_bram',
    name: 'Bram Ironpack',
    spriteKey: 'merchant',
    occupation: 'merchant',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(bramMerchant.baseId, 'dwarf_quartermaster_male');

  const elderRowan = resolveAnimePortraitSpec({
    id: 'npc_grimford_elder',
    name: 'Elder Rowan',
    spriteKey: 'merchant',
    occupation: 'elder',
    race: 'dwarf',
    gender: 'female',
    isElder: true,
  });
  assert.equal(elderRowan.baseId, 'dwarf_elder_female');

  const factorKaelen = resolveAnimePortraitSpec({
    id: 'npc_grim_merchant',
    name: 'Factor Kaelen',
    spriteKey: 'merchant',
    occupation: 'merchant',
    race: 'ashborn',
    gender: 'male',
  });
  assert.equal(factorKaelen.baseId, 'ashborn_factor_male');

  const smithOrin = resolveAnimePortraitSpec({
    id: 'npc_grim_smith',
    name: 'Smith Orin',
    spriteKey: 'artisan',
    occupation: 'blacksmith',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(smithOrin.baseId, 'dwarf_smith_rival_male');

  const joinerBryn = resolveAnimePortraitSpec({
    id: 'npc_grim_carpenter',
    name: 'Joiner Bryn',
    spriteKey: 'artisan',
    occupation: 'carpenter',
    race: 'elf',
    gender: 'female',
  });
  assert.equal(joinerBryn.baseId, 'elf_carpenter_female');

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
    occupation: 'tanner',
    race: 'ashborn',
    gender: 'male',
  });
  assert.ok(
    ashMale.baseId === 'ashborn_male' ||
      ashMale.baseId === 'ashborn_scholar_lord' ||
      ashMale.baseId === 'ashborn_factor_male' ||
      ashMale.baseId === 'ashen_warlock_male'
  );

  const ashRogue = resolveAnimePortraitSpec({
    id: 'npc_ash_rogue_f',
    name: 'Seraphina',
    spriteKey: 'merchant',
    occupation: 'tanner',
    race: 'ashborn',
    gender: 'female',
  });
  assert.ok(
    ashRogue.baseId === 'ashborn_rogue_female' ||
      ashRogue.baseId === 'ashborn_female' ||
      ashRogue.baseId === 'ashborn_lady_female' ||
      ashRogue.baseId === 'frost_ashborn_miller_female' ||
      ashRogue.baseId === 'frost_ashborn_acolyte_female'
  );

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
  assert.ok(['elf_male', 'elf_farmer_male', 'woodwright_male', 'ranger_male', 'fisherman_angler'].includes(elfMale.baseId));

  const knightMale = resolveAnimePortraitSpec({
    id: 'npc_bram',
    name: 'Bram Ironpack',
    spriteKey: 'merchant',
    occupation: 'merchant',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(knightMale.baseId, 'dwarf_quartermaster_male');

  const shieldCaptain = resolveAnimePortraitSpec({
    id: 'npc_reg_rec_heartlands_2',
    name: 'Captain Briara',
    spriteKey: 'vanguard',
    occupation: 'guard',
    race: 'human',
    gender: 'female',
  });
  assert.equal(shieldCaptain.baseId, 'veteran_captain_female');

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

  // Every world NPC gets a unique combined visual signature (base, hues, hair, eyes, eyewear, headgear, props)
  const sampleRoster: Array<Parameters<typeof resolveAnimePortraitSpec>[0]> = [
    { id: 'npc_aurelion', name: 'Aurelion, Ember Patron', spriteKey: 'aurelion', faction: 'patron', occupation: 'elder', race: 'human' },
    { id: 'npc_bram', name: 'Bram Ironpack', spriteKey: 'merchant', occupation: 'merchant', race: 'dwarf', gender: 'male' },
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
    { id: 'npc_bran_stable', name: 'Stablemaster Bran', spriteKey: 'artisan', occupation: 'stablemaster', race: 'human', gender: 'male' },
    { id: 'npc_grimford_elder', name: 'Elder Rowan', spriteKey: 'merchant', occupation: 'elder', race: 'dwarf', gender: 'female', isElder: true },
    { id: 'npc_grim_smith', name: 'Smith Orin', spriteKey: 'artisan', occupation: 'blacksmith', race: 'dwarf' },
    { id: 'npc_grim_farmer', name: 'Farmer Maren', spriteKey: 'farmer', occupation: 'farmer', race: 'human' },
    { id: 'npc_grim_carpenter', name: 'Joiner Bryn', spriteKey: 'artisan', occupation: 'carpenter', race: 'elf', gender: 'female' },
    { id: 'npc_grim_tanner', name: 'Tanner Hilda', spriteKey: 'artisan', occupation: 'tanner', race: 'human', gender: 'female' },
    { id: 'npc_grim_merchant', name: 'Factor Kaelen', spriteKey: 'merchant', occupation: 'merchant', race: 'ashborn' },
    { id: 'npc_grim_doctor', name: 'Apothecary Lysandra', spriteKey: 'acolyte', occupation: 'doctor', race: 'elf' },
    { id: 'npc_grim_hunter', name: 'Tracker Sylvi', spriteKey: 'hunter', occupation: 'hunter', race: 'elf' },
    { id: 'npc_oak_vill_2', name: 'Sera Weaver', spriteKey: 'merchant', occupation: 'villager', race: 'elf' },
    { id: 'npc_grim_vill_1', name: 'Tomas Wainwright', spriteKey: 'artisan', occupation: 'villager', race: 'human' },
    { id: 'npc_oak_tavernkeeper', name: 'Barkeep Rowan', spriteKey: 'merchant', occupation: 'tavernkeeper', race: 'human' },
    { id: 'npc_grim_tavernkeeper', name: 'Hostess Maeve', spriteKey: 'merchant', occupation: 'tavernkeeper', race: 'human', gender: 'female' },
    { id: 'npc_oak_brewer', name: 'Cooper Ansel', spriteKey: 'artisan', occupation: 'brewer', race: 'dwarf' },
    { id: 'npc_grim_brewer', name: 'Maltster Edric', spriteKey: 'artisan', occupation: 'brewer', race: 'human', gender: 'male' },
    { id: 'npc_grim_beekeeper', name: 'Apiarist Mira', spriteKey: 'farmer', occupation: 'beekeeper', race: 'human', gender: 'female' },
    { id: 'npc_oak_beekeeper', name: 'Apiarist Brigid', spriteKey: 'farmer', occupation: 'beekeeper', race: 'elf', gender: 'female' },
    { id: 'npc_mara_stable', name: 'Ostler Mara', spriteKey: 'artisan', occupation: 'stablemaster', race: 'elf', gender: 'female' },
    { id: 'npc_hearth_lumberjack', name: 'Garret Timberwright', spriteKey: 'artisan', occupation: 'lumberjack', race: 'elf', gender: 'male' },
    { id: 'npc_hearth_quarry', name: 'Quarrymaster Durnan', spriteKey: 'artisan', occupation: 'miner', race: 'dwarf', gender: 'male' },
    { id: 'npc_grim_butcher', name: 'Butcher Harkon', spriteKey: 'butcher', occupation: 'butcher', race: 'human', gender: 'male' },
    { id: 'npc_human_tracker', name: 'Tracker Corvus', spriteKey: 'hunter', occupation: 'hunter', race: 'human', gender: 'male' },
  ];
  const signatures = new Set<string>();
  for (const n of sampleRoster) {
    const s = resolveAnimePortraitSpec(n);
    assert.ok(s.voiceArchetype, `${n.name} should expose personality voiceArchetype`);
    assert.ok(
      Math.abs(s.hairHueShiftDeg) <= 30 && Math.abs(s.outfitHueShiftDeg) <= 45,
      `${n.name} hue shifts must stay compact to preserve clean cel-shading`
    );
    const sig = `${s.variantKey}|${s.eyewear}|${s.faceMark}|${s.headgearOverlay}|${s.propKind}|${s.badge}`;
    assert.ok(!signatures.has(sig), `Duplicate portrait signature found for ${n.name}: ${sig}`);
    signatures.add(sig);
  }

  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_tavernkeeper')!).baseId, 'tavern_barmaid');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_beekeeper')!).baseId, 'harvest_maiden');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_butcher')!).baseId, 'human_butcher_male');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_hunter')!).baseId, 'elf_tracker_female');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_tanner')!).baseId, 'human_tanner_female');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_brewer')!).baseId, 'human_brewer_male');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_bran_stable')!).baseId, 'human_stablemaster_male');
  assert.equal(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_grim_vill_1')!).baseId, 'human_villager_wainwright');
  assert.notEqual(resolveAnimePortraitSpec(sampleRoster.find((r) => r.id === 'npc_human_tracker')!).baseId, 'hero_male');

  // Individuality-first anti-stereotype routing: characters sharing an occupation & race get completely distinct individuals
  const sharedRoleFarmers = [
    'Alden Stone',
    'Rowan Brook',
    'Bramwell Thorne',
    'Gideon Reed',
    'Lucian Hale',
    'Cedric Vale',
    'Torin Vance',
    'Alaric Hollis',
  ].map(
    (name, idx) =>
      resolveAnimePortraitSpec({
        id: `npc_farm_test_${idx}`,
        name,
        spriteKey: 'farmer',
        occupation: 'farmer',
        race: 'human',
        gender: 'male',
      }).baseId
  );
  assert.ok(new Set(sharedRoleFarmers).size >= 5, `Expected varied individual portraits for same-role farmers, got: ${sharedRoleFarmers.join(', ')}`);

  // Briarbrook Mill & Cinderbarrow & Warren curated individuals
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_horde_heartlands_shaman',
      name: 'Moss-Brew Vexi',
      spriteKey: 'acolyte',
      occupation: 'doctor',
      race: 'slime',
    }).baseId,
    'slime_shaman'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_horde_heartlands_smith',
      name: 'Clink-Spark Krez',
      spriteKey: 'artisan',
      occupation: 'blacksmith',
      race: 'kobold',
    }).baseId,
    'kobold_smith'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_horde_heartlands_peddler',
      name: 'Snaggletooth Rix',
      spriteKey: 'merchant',
      occupation: 'merchant',
      race: 'goblin',
    }).baseId,
    'goblin_merchant_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_v_fisher_12_20',
      name: 'Fisher Ivo',
      spriteKey: 'artisan',
      occupation: 'fisherman',
      race: 'elf',
    }).baseId,
    'fisherman_angler'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_miller_heartlands_2',
      name: 'Miller Freya',
      spriteKey: 'artisan',
      occupation: 'miller',
      race: 'human',
    }).baseId,
    'miller_maiden_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_ashen_acolyte_cinderbarrow',
      name: 'Initiate Nyxara',
      spriteKey: 'acolyte',
      occupation: 'scholar',
      race: 'ashborn',
      gender: 'female',
    }).baseId,
    'ashborn_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_ashen_emissary_cinderbarrow',
      name: 'Emissary Malakor',
      spriteKey: 'acolyte',
      occupation: 'scholar',
      race: 'ashborn',
      gender: 'male',
    }).baseId,
    'ashen_warlock_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_smith_heartlands_2',
      name: 'Smith Cordelia',
      spriteKey: 'artisan',
      occupation: 'blacksmith',
      race: 'human',
      gender: 'female',
    }).baseId,
    'elegant_smith_lady'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_stable_heartlands_2',
      name: 'Ostler Jora',
      spriteKey: 'artisan',
      occupation: 'stablemaster',
      race: 'human',
      gender: 'female',
    }).baseId,
    'ostler_rider_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_carpenter_heartlands_2',
      name: 'Carpenter Petra',
      spriteKey: 'artisan',
      occupation: 'carpenter',
      race: 'human',
      gender: 'female',
    }).baseId,
    'carpenter_maiden_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_tanner_heartlands_2',
      name: 'Tanner Beatrice',
      spriteKey: 'artisan',
      occupation: 'tanner',
      race: 'human',
      gender: 'female',
    }).baseId,
    'modest_noble_lady'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_trade_heartlands_2',
      name: 'Steward Briarbrook',
      spriteKey: 'merchant',
      occupation: 'elder',
      race: 'elf',
      gender: 'female',
      isElder: true,
    }).baseId,
    'elf_steward_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_farmer_heartlands_2',
      name: 'Farmer Quentin',
      spriteKey: 'farmer',
      occupation: 'farmer',
      race: 'human',
      gender: 'male',
    }).baseId,
    'veteran_farmer_man'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_merch_heartlands_2',
      name: 'Factor Cassian',
      spriteKey: 'merchant',
      occupation: 'merchant',
      race: 'human',
      gender: 'male',
    }).baseId,
    'intimidating_broker_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_doctor_heartlands_2',
      name: 'Apothecary Pippa',
      spriteKey: 'acolyte',
      occupation: 'doctor',
      race: 'human',
      gender: 'female',
    }).baseId,
    'eccentric_herbalist_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_butcher_heartlands_2',
      name: 'Butcher Isolde',
      spriteKey: 'butcher',
      occupation: 'butcher',
      race: 'human',
      gender: 'female',
    }).baseId,
    'butcher_maiden_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_brewer_heartlands_2',
      name: 'Brewer Ulric',
      spriteKey: 'artisan',
      occupation: 'brewer',
      race: 'human',
      gender: 'male',
    }).baseId,
    'brewmaster_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_tavern_heartlands_2',
      name: 'Barkeep Rosalind',
      spriteKey: 'merchant',
      occupation: 'tavernkeeper',
      race: 'ashborn',
      gender: 'female',
    }).baseId,
    'ashborn_lady_female'
  );

  // Every named town/world NPC in worldGen.ts uses a completely distinct portrait base (no shared bases or hero_male overlap)
  const worldTownRoster = sampleRoster.filter((n) => n.id !== 'npc_human_tracker');
  const rosterBases = new Set(worldTownRoster.map((n) => resolveAnimePortraitSpec(n).baseId));
  assert.equal(rosterBases.size, worldTownRoster.length);
  assert.ok(!rosterBases.has('hero_male'), 'Named town NPCs must never reuse player hero_male portrait');

  assert.equal(Object.keys(ANIME_BASE_LANDMARKS).length, 80);
  assert.equal(Object.keys(PORTRAIT_PAPERDOLL_PROFILES).length, 80);
  const permanentEntries = Object.entries(PERMANENT_NPC_PORTRAIT_REGISTRY);
  assert.equal(permanentEntries.length, 79, 'Permanent registry must lock all 79 NPC illustrations 1-to-1');
  assert.equal(
    new Set(permanentEntries.map(([, base]) => base)).size,
    permanentEntries.length,
    'Permanent registry must never assign the same illustration to two NPCs'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'player_hero_1',
      name: 'Alden',
      spriteKey: 'vanguard',
      occupation: 'guard',
      race: 'human',
      gender: 'male',
      isPlayerHero: true,
    }).baseId,
    'hero_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'guard_oakhaven_guildhall_spear_0',
      name: 'Halberdier Garrick',
      spriteKey: 'guard_spearman',
      occupation: 'guard',
      race: 'human',
      gender: 'male',
    }).baseId,
    'oak_guard_halberdier_m'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_miller_frostfang_reach_0',
      name: 'Miller Astrid',
      spriteKey: 'artisan',
      occupation: 'miller',
      race: 'ashborn',
      gender: 'female',
    }).baseId,
    'frost_ashborn_miller_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_miller_frostfang_reach_1',
      name: 'Miller Zane',
      spriteKey: 'artisan',
      occupation: 'miller',
      race: 'human',
      gender: 'male',
    }).baseId,
    'frost_human_miller_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_ashen_acolyte_frostfang_reach_keep_2',
      name: 'Initiate Seraphine',
      spriteKey: 'acolyte',
      occupation: 'scholar',
      race: 'ashborn',
      gender: 'female',
    }).baseId,
    'frost_ashborn_acolyte_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_v_fisher_288_148',
      name: 'Fisher Nolan',
      spriteKey: 'artisan',
      occupation: 'fisherman',
      race: 'human',
      gender: 'male',
    }).baseId,
    'frost_human_angler_male'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_horde_ashen_marches_shaman',
      name: 'Bone-Mender Sael',
      spriteKey: 'acolyte',
      occupation: 'doctor',
      race: 'skeleton',
      gender: 'female',
    }).baseId,
    'skeleton_shaman_female'
  );
  assert.equal(
    resolveAnimePortraitSpec({
      id: 'npc_reg_butcher_suncrest_highlands_0',
      name: 'Butcher Bryn',
      spriteKey: 'butcher',
      occupation: 'butcher',
      race: 'elf',
      gender: 'female',
    }).baseId,
    'suncrest_elf_butcher_female'
  );
  for (const [key, lm] of Object.entries(ANIME_BASE_LANDMARKS)) {
    assert.ok(lm.leftEye.x > 0.3 && lm.leftEye.x < 0.56, `${key} leftEye.x out of range`);
    assert.ok(lm.rightEye.x >= 0.48 && lm.rightEye.x < 0.7 && lm.rightEye.x > lm.leftEye.x + 0.08, `${key} rightEye.x out of range`);
    assert.ok(lm.leftEye.y > 0.16 && lm.leftEye.y < 0.46, `${key} leftEye.y out of range`);
    assert.ok(lm.leftEye.rx >= 0.024 && lm.leftEye.rx <= 0.052, `${key} leftEye.rx proportional bound`);
    assert.ok(lm.leftEye.ry >= 0.009 && lm.leftEye.ry <= 0.026, `${key} leftEye.ry proportional bound`);
    assert.ok(lm.rightEye.rx >= 0.024 && lm.rightEye.rx <= 0.052, `${key} rightEye.rx proportional bound`);
    assert.ok(lm.rightEye.ry >= 0.009 && lm.rightEye.ry <= 0.026, `${key} rightEye.ry proportional bound`);
    assert.ok(lm.mouth.y > lm.leftEye.y && lm.mouth.y < 0.56, `${key} mouth.y out of range`);
    assert.ok(lm.mouth.w >= 0.036 && lm.mouth.w <= 0.072, `${key} mouth.w proportional bound`);
    if (lm.mouth.lowerLipDy !== undefined) {
      assert.ok(lm.mouth.lowerLipDy >= 0.008 && lm.mouth.lowerLipDy <= 0.024, `${key} mouth.lowerLipDy out of range`);
    }
    if (lm.mouth.lowerLipW !== undefined) {
      assert.ok(lm.mouth.lowerLipW >= 0.014 && lm.mouth.lowerLipW <= 0.044 && lm.mouth.lowerLipW <= lm.mouth.w, `${key} mouth.lowerLipW out of range`);
    }
    if (lm.mouth.upperLipDy !== undefined) {
      assert.ok(lm.mouth.upperLipDy >= 0.004 && lm.mouth.upperLipDy <= 0.012, `${key} mouth.upperLipDy out of range`);
    }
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
  // Tiefling overhaul uses cohesive crimson skin tones across all Ashborn bases
  for (const tieflingKey of ['ashborn_female', 'ashborn_male', 'ashborn_rogue_female', 'ashborn_scholar_lord', 'ashborn_factor_male', 'ashborn_lady_female'] as const) {
    const [r, g, b] = ANIME_BASE_LANDMARKS[tieflingKey].skinRgb;
    assert.ok(r > 160 && r > g + 55 && r > b + 55, `${tieflingKey} should have crimson Tiefling skinRgb`);
  }
  assert.equal(ANIME_BASE_LANDMARKS.merchant_innkeep.hasOpenTeethSmile, false);
  assert.equal(ANIME_BASE_LANDMARKS.miller_baker_hero.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.craftsman_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.dwarf_quartermaster_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.ashborn_factor_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.dwarf_smith_rival_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.human_stablemaster_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.human_villager_wainwright.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.farmer_harvester_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.brewmaster_male.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.eccentric_herbalist_female.hasOpenTeethSmile, true);
  assert.equal(ANIME_BASE_LANDMARKS.craftsman_male.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.elder_sage.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.brewer_cooper_dwarf.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.quarry_miner_dwarf.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.dwarf_quartermaster_male.hasBeard, true);
  assert.equal(ANIME_BASE_LANDMARKS.dwarf_smith_rival_male.hasBeard, true);
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.elf_female.hairGrayBand));
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.quarry_miner_dwarf.hairGrayBand));
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.ashborn_female.hairHueRange));
  assert.ok(Boolean(ANIME_BASE_LANDMARKS.ashborn_lady_female.hairGrayBand));
  assert.ok((ANIME_BASE_LANDMARKS.guild_female.enclosedBgSeeds?.length ?? 0) >= 4);
  assert.ok((ANIME_BASE_LANDMARKS.maiden_artisan.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.stable_ostler_elf.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.ashborn_scholar_lord.enclosedBgSeeds?.length ?? 0) >= 3);
  assert.ok((ANIME_BASE_LANDMARKS.dwarf_quartermaster_male.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.elf_farmer_male.enclosedBgSeeds?.length ?? 0) >= 3);
  assert.ok((ANIME_BASE_LANDMARKS.elf_carpenter_female.enclosedBgSeeds?.length ?? 0) >= 4);
  assert.ok((ANIME_BASE_LANDMARKS.human_butcher_male.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.human_tanner_female.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.elf_steward_female.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.ashborn_lady_female.enclosedBgSeeds?.length ?? 0) >= 1);
  assert.ok((ANIME_BASE_LANDMARKS.veteran_farmer_man.enclosedBgSeeds?.length ?? 0) >= 3);
  assert.ok((ANIME_BASE_LANDMARKS.elegant_smith_lady.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.veteran_captain_female.enclosedBgSeeds?.length ?? 0) >= 3);
  assert.ok((ANIME_BASE_LANDMARKS.modest_noble_lady.enclosedBgSeeds?.length ?? 0) >= 2);
  assert.ok((ANIME_BASE_LANDMARKS.kobold_smith.hairGrayBand?.lMin ?? 0) >= 100);
  // Crisp 2-line anime mouths (no painted top lip) vs sculpted/painted top-lip portraits
  for (const twoLineKey of [
    'hero_male',
    'woodwright_male',
    'ranger_male',
    'knight_male',
    'ashborn_male',
    'elf_male',
    'scholar_mage',
    'human_stablemaster_male',
    'frost_human_angler_male',
    'oak_guard_fletcher_m',
    'elf_female',
    'valkyrie_female',
  ] as const) {
    const m = ANIME_BASE_LANDMARKS[twoLineKey].mouth;
    assert.equal(Boolean(m.hasTopLip), false, `${twoLineKey} should animate as crisp 2-line mouth without top lip`);
    assert.ok((m.lowerLipDy ?? 0) >= 0.008 && (m.lowerLipW ?? 0) >= 0.014, `${twoLineKey} must specify lower-lip crease metrics`);
  }
  for (const topLipKey of [
    'guild_female',
    'maiden_artisan',
    'ashborn_female',
    'dwarf_elder_female',
    'oak_guard_bowyer_f',
    'oak_guard_watcher_f',
  ] as const) {
    assert.equal(ANIME_BASE_LANDMARKS[topLipKey].mouth.hasTopLip, true, `${topLipKey} should preserve sculpted upper lip`);
  }
});

test('Heartlands world generation assigns unique NPC names, 59/59 genuinely distinct base portraits without recoloring, and portrait-aligned paper dolls', () => {
  const store = new InfiniteWorldStore(12345);
  const seenNames = new Set<string>();
  const seenVariants = new Set<string>();
  const usedBases = new Set<string>();

  for (const npc of store.npcs) {
    assert.ok(!seenNames.has(npc.name), `Duplicate Heartlands NPC name: ${npc.name}`);
    seenNames.add(npc.name);

    const spec = resolveAnimePortraitSpec({
      id: npc.id,
      name: npc.name,
      spriteKey: npc.spriteKey,
      occupation: npc.occupation,
      race: npc.race,
      gender: npc.gender,
      guardKind: npc.guardKind,
      isElder: npc.isElder,
      faction: npc.faction === 'patron' ? 'patron' : undefined,
      roleTitle: npc.roleTitle,
    });
    assert.notEqual(spec.baseId, 'hero_male', `NPC ${npc.name} must not reuse player hero_male base`);
    assert.equal(spec.outfitHueShiftDeg, 0, `${npc.name} portrait must not be hue-recolored`);
    assert.equal(spec.hairHueShiftDeg, 0, `${npc.name} portrait hair must not be hue-recolored`);
    assert.equal(spec.hairTintHueDeg, -1, `${npc.name} portrait must not tint hair`);
    assert.equal(spec.eyeIrisHueDeg, -1, `${npc.name} portrait must not dye eyes`);
    assert.ok(!seenVariants.has(spec.variantKey), `Duplicate variantKey for ${npc.name}: ${spec.variantKey}`);
    assert.ok(!usedBases.has(spec.baseId), `Duplicate Heartlands portrait base ${spec.baseId} on ${npc.name}`);
    seenVariants.add(spec.variantKey);
    usedBases.add(spec.baseId);

    if (npc.id !== 'npc_aurelion') {
      const doll = buildPortraitAlignedNpcPaperDollSpec(npc);
      const profile = PORTRAIT_PAPERDOLL_PROFILES[spec.baseId];
      assert.equal(doll.hair, profile.hair, `${npc.name} paper doll hair must align with portrait`);
      assert.equal(doll.chestMain, profile.chestMain, `${npc.name} paper doll chest must align with portrait`);
      assert.equal(doll.hairStyle, profile.hairStyle ?? doll.hairStyle, `${npc.name} hairStyle must align with portrait`);
      assert.equal(Boolean(doll.beard), Boolean(spec.landmarks.hasBeard), `${npc.name} beard must match portrait`);
      assert.equal(doll.headgear, profile.headgear ?? 'none', `${npc.name} headgear must align with portrait`);
    }
  }

  assert.equal(usedBases.size, store.npcs.length, `Expected 100% 1-of-1 portrait uniqueness across all Heartlands NPCs (${store.npcs.length})`);
});

test('All five world regions enforce unique NPC names, zero same-town portrait base collisions, aligned sprites, and zero hero_male overlap', () => {
  const uniqueCounts: Record<string, number> = {};
  for (const regionId of REGION_ORDER) {
    const store = new InfiniteWorldStore(12345, [], [], new Set(), {}, 1, regionId);
    const seenNames = new Set<string>();
    const townBases = new Map<string, Set<string>>();
    const regionBases = new Set<string>();

    for (const npc of store.npcs) {
      assert.ok(!seenNames.has(npc.name), `Duplicate NPC name in ${regionId}: ${npc.name}`);
      seenNames.add(npc.name);

      const spec = resolveAnimePortraitSpec(npc);
      assert.notEqual(spec.baseId, 'hero_male', `NPC ${npc.name} in ${regionId} must not reuse player hero_male base`);
      regionBases.add(spec.baseId);

      if (npc.id !== 'npc_aurelion') {
        const doll = buildPortraitAlignedNpcPaperDollSpec(npc);
        const profile = PORTRAIT_PAPERDOLL_PROFILES[spec.baseId];
        assert.equal(doll.hair, profile.hair, `${regionId}/${npc.name} sprite hair mismatch`);
        assert.equal(doll.chestMain, profile.chestMain, `${regionId}/${npc.name} sprite chest mismatch`);
        if (profile.hairStyle) {
          assert.equal(doll.hairStyle, profile.hairStyle, `${regionId}/${npc.name} sprite hairStyle mismatch`);
        }
        assert.equal(Boolean(doll.beard), Boolean(spec.landmarks.hasBeard), `${regionId}/${npc.name} sprite beard mismatch`);
        assert.equal(doll.headgear, profile.headgear ?? 'none', `${regionId}/${npc.name} sprite headgear mismatch`);
      }

      const townKey = npc.townName || npc.factionId || npc.id;
      let set = townBases.get(townKey);
      if (!set) {
        set = new Set<string>();
        townBases.set(townKey, set);
      }
      assert.ok(!set.has(spec.baseId), `Same-town portrait base collision in ${regionId}/${townKey}: ${npc.name} (${spec.baseId})`);
      set.add(spec.baseId);
    }
    uniqueCounts[regionId] = regionBases.size;
  }
  assert.equal(uniqueCounts.heartlands, 59);
  assert.equal(uniqueCounts.frostfang_reach, 50, `Expected 50/50 distinct Frostfang Reach portraits, got ${uniqueCounts.frostfang_reach}`);
  assert.equal(uniqueCounts.thornmire_fen, 36, `Expected 36/36 distinct Thornmire Fen portraits, got ${uniqueCounts.thornmire_fen}`);
  assert.equal(uniqueCounts.suncrest_highlands, 48, `Expected 48/48 distinct Suncrest Highlands portraits, got ${uniqueCounts.suncrest_highlands}`);
  assert.equal(uniqueCounts.ashen_marches, 37, `Expected 37/37 distinct Ashen Marches portraits, got ${uniqueCounts.ashen_marches}`);
});

test('GameSimulation startup guarantees 100% unique NPC portraits across Heartlands (74/74) and zero intra-region collisions across all 5 regions', () => {
  const callbacks: SimulationCallbacks = {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onOpenStrongholdBanner: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  };

  for (const regionId of REGION_ORDER) {
    const char = createDefaultCharacter('Hero', 'Tester', 'human', 'male');
    const world = createNewWorldSave('Audit', 12345);
    world.activeRegionId = regionId;
    const sim = new GameSimulation(char, world, callbacks);

    const seenNames = new Set<string>();
    const regionBases = new Set<string>();

    for (const npc of sim.npcs) {
      assert.ok(npc.gender === 'male' || npc.gender === 'female', `${regionId}/${npc.id} must have explicit gender`);
      assert.ok(!seenNames.has(npc.name), `Duplicate simulation NPC name in ${regionId}: ${npc.name}`);
      seenNames.add(npc.name);

      const spec = resolveAnimePortraitSpec(npc);
      assert.notEqual(spec.baseId, 'hero_male', `Simulation NPC ${npc.name} must not reuse hero_male`);
      assert.ok(
        !regionBases.has(spec.baseId),
        `Duplicate simulation portrait base in ${regionId}: ${spec.baseId} on ${npc.id} (${npc.name})`
      );
      regionBases.add(spec.baseId);

      if (npc.id !== 'npc_aurelion') {
        const doll = buildPortraitAlignedNpcPaperDollSpec(npc);
        const profile = PORTRAIT_PAPERDOLL_PROFILES[spec.baseId];
        assert.equal(doll.hair, profile.hair, `${regionId}/${npc.name} runtime hair mismatch`);
        assert.equal(doll.chestMain, profile.chestMain, `${regionId}/${npc.name} runtime chest mismatch`);
        assert.equal(Boolean(doll.beard), Boolean(spec.landmarks.hasBeard), `${regionId}/${npc.name} runtime beard mismatch`);
      }
    }

    assert.equal(
      regionBases.size,
      sim.npcs.length,
      `Expected zero intra-region duplicates in ${regionId} simulation (${regionBases.size}/${sim.npcs.length})`
    );
  }
});

test('Player hero paper dolls match resolveAnimePortraitSpec across races/genders and preserve starter portrait attire until upgraded', () => {
  const combos: Array<{ race: RaceId; gender: 'male' | 'female'; defaultGrid: string[] }> = [
    { race: 'human', gender: 'male', defaultGrid: DEFAULT_HERO_SPRITE },
    { race: 'human', gender: 'female', defaultGrid: DEFAULT_HERO_SPRITE },
    { race: 'elf', gender: 'male', defaultGrid: SPRITE_ELF_HERO },
    { race: 'elf', gender: 'female', defaultGrid: SPRITE_ELF_HERO },
    { race: 'dwarf', gender: 'male', defaultGrid: SPRITE_DWARF_HERO },
    { race: 'dwarf', gender: 'female', defaultGrid: SPRITE_DWARF_HERO },
    { race: 'ashborn', gender: 'male', defaultGrid: SPRITE_ASHBORN_HERO },
    { race: 'ashborn', gender: 'female', defaultGrid: SPRITE_ASHBORN_HERO },
  ];

  for (const { race, gender, defaultGrid } of combos) {
    const char = createDefaultCharacter(`Hero_${race}_${gender}`, 'Hero', race, gender);
    const portrait = resolveAnimePortraitSpec({
      id: char.id,
      name: char.name,
      spriteKey: 'hero',
      race,
      gender,
      isPlayerHero: true,
    });
    const profile = PORTRAIT_PAPERDOLL_PROFILES[portrait.baseId];
    const starterChest = char.armors.find((a) => a.id === char.equippedArmor.chest);

    const starterDoll = buildPortraitAlignedHeroPaperDollSpec({
      id: char.id,
      name: char.name,
      heroGrid: defaultGrid,
      race,
      gender,
      armorSprites: { chest: starterChest?.sprite },
      armorDefs: { chest: starterChest },
    });

    assert.equal(starterDoll.hair, profile.hair, `${race}/${gender} hero hair must match portrait ${portrait.baseId}`);
    assert.equal(starterDoll.eye, profile.eye, `${race}/${gender} hero eye must match portrait ${portrait.baseId}`);
    assert.equal(
      starterDoll.headgear,
      profile.headgear ?? 'none',
      `${race}/${gender} hero headgear must match portrait ${portrait.baseId}`
    );
    assert.equal(
      starterDoll.chestMain,
      profile.chestMain,
      `${race}/${gender} uncustomized starter armor must keep portrait chestMain (${portrait.baseId})`
    );

    // Crafted / non-starter armor still layers cleanly over portrait base
    const craftedChest = {
      id: 'crafted_steel_plate',
      name: 'Steel Plate',
      slot: 'chest' as const,
      defense: 12,
      hpBonus: 10,
      arcanaBonus: 0,
      stealthBonus: 0,
      armorClass: 'plate' as const,
      material: 'iron' as const,
      crafted: true,
      sprite: [...SPRITE_CHESTPLATE],
    };
    const craftedHelm = {
      id: 'crafted_steel_helm',
      name: 'Steel Helm',
      slot: 'helm' as const,
      defense: 8,
      hpBonus: 5,
      arcanaBonus: 0,
      stealthBonus: 0,
      armorClass: 'plate' as const,
      material: 'iron' as const,
      crafted: true,
      sprite: [...SPRITE_HELM],
    };
    const armoredDoll = buildPortraitAlignedHeroPaperDollSpec({
      id: char.id,
      name: char.name,
      heroGrid: defaultGrid,
      race,
      gender,
      armorSprites: { chest: craftedChest.sprite, helm: craftedHelm.sprite },
      armorDefs: { chest: craftedChest, helm: craftedHelm },
    });
    assert.equal(armoredDoll.headgear, 'steel_helm', `${race}/${gender} crafted helm must equip over portrait`);
    assert.notEqual(
      armoredDoll.chestMain,
      profile.chestMain === '#262426' ? '#999999' : '#262426',
      `${race}/${gender} crafted armor should update chest palette`
    );
    assert.equal(armoredDoll.hair, profile.hair, `${race}/${gender} hero hair remains portrait-aligned with armor`);
  }
});

test('Portrait-specific NPC silhouettes (slime shaman humanoid, dwarf goggles/bare head, male long hair, blouse sleeves, bodyStyle) match portraits', () => {
  const slimeShaman = buildPortraitAlignedNpcPaperDollSpec({
    id: 'npc_horde_heartlands_shaman',
    name: 'Moss-Brew Vexi',
    spriteKey: 'acolyte',
    occupation: 'doctor',
    race: 'slime',
    gender: 'female',
  });
  assert.equal(slimeShaman.creatureForm, undefined, 'slime_shaman portrait is humanoid, not a blob');
  assert.equal(slimeShaman.bodyStyle, PORTRAIT_PAPERDOLL_PROFILES.slime_shaman.bodyStyle);

  const durnan = buildPortraitAlignedNpcPaperDollSpec({
    id: 'npc_hearth_quarry',
    name: 'Quarrymaster Durnan',
    spriteKey: 'artisan',
    occupation: 'miner',
    race: 'dwarf',
    gender: 'male',
  });
  assert.equal(durnan.headgear, 'none', 'quarry_miner_dwarf portrait has no helm');
  assert.equal(Boolean(durnan.beard), true);

  const dwarfSmithF = buildPortraitAlignedNpcPaperDollSpec({
    id: 'npc_dwarf_smith_f_check',
    name: 'Helga',
    spriteKey: 'artisan',
    occupation: 'blacksmith',
    race: 'dwarf',
    gender: 'female',
  });
  if (resolveAnimePortraitSpec({
    id: 'npc_dwarf_smith_f_check',
    name: 'Helga',
    spriteKey: 'artisan',
    occupation: 'blacksmith',
    race: 'dwarf',
    gender: 'female',
  }).baseId === 'dwarf_smith_female') {
    assert.equal(dwarfSmithF.headgear, 'goggles');
  }

  const corin = buildPortraitAlignedNpcPaperDollSpec({
    id: 'npc_oak_farmer',
    name: 'Farmer Corin',
    spriteKey: 'farmer',
    occupation: 'farmer',
    race: 'elf',
    gender: 'male',
  });
  assert.equal(corin.hairStyle, 'long', 'elf_farmer_male has flowing long blonde hair in portrait');

  const maeve = buildPortraitAlignedNpcPaperDollSpec({
    id: 'npc_grim_tavernkeeper',
    name: 'Hostess Maeve',
    spriteKey: 'merchant',
    occupation: 'tavernkeeper',
    race: 'human',
    gender: 'female',
  });
  assert.equal(maeve.bodyStyle, 'apron');
  assert.equal(maeve.sleeveMain, PORTRAIT_PAPERDOLL_PROFILES.tavern_barmaid.sleeveMain);
  assert.equal(maeve.forearmColor, maeve.skin, 'tavern_barmaid has bare forearms');

  // Every profiled NPC in the Heartlands respects bodyStyle, eye, and headgear
  const store = new InfiniteWorldStore(12345);
  for (const npc of store.npcs) {
    if (npc.id === 'npc_aurelion') continue;
    const spec = resolveAnimePortraitSpec(npc);
    const profile = PORTRAIT_PAPERDOLL_PROFILES[spec.baseId];
    const doll = buildPortraitAlignedNpcPaperDollSpec(npc);
    assert.equal(doll.eye, profile.eye, `${npc.name} (${spec.baseId}) eye color mismatch`);
    if (profile.bodyStyle) {
      assert.equal(doll.bodyStyle, profile.bodyStyle, `${npc.name} (${spec.baseId}) bodyStyle mismatch`);
    }
    if (profile.humanoidForm) {
      assert.equal(doll.creatureForm, undefined, `${npc.name} (${spec.baseId}) must be humanoid`);
    }
  }
});



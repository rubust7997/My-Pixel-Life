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
  TACTICAL_BUFF_ITEM_EFFECTS,
  tendColonistWithSupplies,
  tickColonistFieldRecovery,
  tickSurvivalBuffs,
} from './livingWorld';
import { Colonist, SurvivalBuffId, SurvivalBuffState } from '../types/game';
import {
  getPlaylistTracks,
  MENU_PLAYLIST,
  MUSIC_TRACKS,
  REGION_PLAYLISTS,
  sfx,
  TAVERN_PLAYLIST,
} from './audio';
import { REGION_ORDER } from './regions';
import { createDefaultCharacter } from './catalog';
import { TILE_SIZE } from './worldGen';
import { createNewWorldSave } from './storage';
import { GameSimulation } from './simulation';
import fs from 'node:fs';
import path from 'node:path';
import {
  OFFLINE_ANIME_CAST_LIST,
  extractSpokenDialogue,
  resolveNpcVoiceCasting,
  voiceActing,
} from './voiceActing';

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

test('tactical combat buffs grant multiplicative and flat combat modifiers via item mappings', () => {
  assert.deepEqual(TACTICAL_BUFF_ITEM_EFFECTS.blade_whetstone, ['honed_edge']);
  assert.deepEqual(TACTICAL_BUFF_ITEM_EFFECTS.ember_blade_oil, ['honed_edge', 'hearth_warmth']);
  assert.deepEqual(TACTICAL_BUFF_ITEM_EFFECTS.ironbark_draught, ['ironbark_ward']);
  assert.deepEqual(TACTICAL_BUFF_ITEM_EFFECTS.starlight_philter, ['arcane_surge']);
  assert.deepEqual(TACTICAL_BUFF_ITEM_EFFECTS.hunters_cordial, ['hunters_focus']);

  const buffs: Partial<Record<SurvivalBuffId, SurvivalBuffState>> = {};
  grantSurvivalBuff(buffs, 'honed_edge', 180);
  grantSurvivalBuff(buffs, 'ironbark_ward', 180);
  grantSurvivalBuff(buffs, 'arcane_surge', 180);
  grantSurvivalBuff(buffs, 'hunters_focus', 180);

  const list = getActiveSurvivalBuffList(buffs);
  assert.deepEqual(
    list.map((b) => b.id),
    ['honed_edge', 'ironbark_ward', 'arcane_surge', 'hunters_focus']
  );

  const bonuses = aggregateSurvivalBuffBonuses(buffs);
  assert.ok(bonuses.weaponDamageMult > 1.2);
  assert.ok(bonuses.critChanceBonus >= 0.13);
  assert.equal(bonuses.defenseBonus, 10);
  assert.equal(bonuses.maxHpBonus, 15);
  assert.equal(bonuses.damageTakenMult, 0.88);
  assert.equal(bonuses.arcanaBonus, 6);
  assert.equal(bonuses.spellManaCostMult, 0.85);
  assert.equal(bonuses.agilityBonus, 3);
  assert.equal(bonuses.speedBonus, 14);
});

test('regional & tavern playlists provide complete distinct compositions with clean rotation', () => {
  const tracks = Object.values(MUSIC_TRACKS);
  assert.ok(tracks.length >= 18, `expected >= 18 tracks, got ${tracks.length}`);

  for (const t of tracks) {
    assert.ok(t.title.length > 0 && t.subtitle.length > 0);
    assert.ok(t.stepMs >= 180 && t.stepMs <= 340, `unexpected stepMs ${t.stepMs} on ${t.id}`);
    assert.equal(t.length % t.stepsPerBar, 0, `${t.id} length must align to stepsPerBar`);
    assert.equal(
      t.chords.length * t.stepsPerBar,
      t.length,
      `${t.id} chord count must cover full song length`
    );
    if (t.fluteNotes) assert.equal(t.fluteNotes.length, t.length, `${t.id} fluteNotes length mismatch`);
    if (t.fiddleNotes) assert.equal(t.fiddleNotes.length, t.length, `${t.id} fiddleNotes length mismatch`);
    if (t.chimeNotes) assert.equal(t.chimeNotes.length, t.length, `${t.id} chimeNotes length mismatch`);
  }

  for (const regionId of REGION_ORDER) {
    const dayTracks = getPlaylistTracks('day', regionId);
    const nightTracks = getPlaylistTracks('night', regionId);
    assert.ok(dayTracks.length >= 2, `${regionId} should have >= 2 daytime playlist songs`);
    assert.ok(nightTracks.length >= 1, `${regionId} should have >= 1 night song`);
    assert.equal(REGION_PLAYLISTS[regionId].day.length, dayTracks.length);
  }

  assert.ok(TAVERN_PLAYLIST.length >= 3, 'tavern playlist should contain multiple songs');
  assert.ok(MENU_PLAYLIST.length >= 1);

  sfx.setMusicContext('day', 'frostfang_reach');
  const firstFrost = sfx.getCurrentTrackInfo();
  assert.equal(firstFrost.regionId, 'frostfang_reach');
  assert.equal(firstFrost.index, 0);
  const secondFrost = sfx.nextMusicTrack();
  assert.equal(secondFrost.index, 1);
  assert.notEqual(secondFrost.id, firstFrost.id);

  // Tavern playlist retains independent index rotation
  sfx.setMusicContext('tavern', 'frostfang_reach');
  const t0 = sfx.getCurrentTrackInfo();
  assert.equal(t0.mood, 'tavern');
  const t1 = sfx.nextMusicTrack();
  assert.equal(t1.index, 1);
  assert.notEqual(t1.id, t0.id);
});

test('tavern music plays strictly inside tavern interiors and switches cleanly across regions', () => {
  const hero = createDefaultCharacter('Lyra', 'Hearthbound', 'human', 'female');
  const world = createNewWorldSave('Music Zone Realm', 112233);
  const sim = new GameSimulation(hero, world, {
    onHudUpdate: () => {},
    onOpenNpc: () => {},
    onOpenWorkstation: () => {},
    onStartFishing: () => {},
    onChronicle: () => {},
  });

  // Locate a tavern door and a non-tavern door (e.g. brewery or hall)
  let tavernDoor: { tx: number; ty: number } | null = null;
  let breweryDoor: { tx: number; ty: number } | null = null;
  for (const [key, kind] of sim.worldStore.buildingKinds.entries()) {
    const [txStr, tyStr] = key.split(',');
    const coords = { tx: Number(txStr), ty: Number(tyStr) };
    if (kind === 'tavern' && !tavernDoor) tavernDoor = coords;
    if (kind === 'brewery' && !breweryDoor) breweryDoor = coords;
  }
  assert.ok(tavernDoor, 'expected a tavern door in starting heartlands');

  // Standing directly outside the tavern door on the overworld must NOT play tavern music
  sim.worldSave.timeOfDay = 0.25; // Day
  sim.player.x = tavernDoor.tx * TILE_SIZE + 16;
  sim.player.y = (tavernDoor.ty + 1) * TILE_SIZE + 16;
  assert.equal(sim.getDesiredMusicContext().mood, 'day');

  // Entering the tavern door switches music mood to 'tavern'
  sim.enterBuildingDoor(tavernDoor.tx, tavernDoor.ty);
  assert.equal(sim.currentZone.kind, 'interior');
  assert.equal(sim.getDesiredMusicContext().mood, 'tavern');
  assert.equal(sfx.getMusicMood(), 'tavern');

  // Exiting back outside immediately stops tavern music
  sim.exitToOverworld();
  assert.equal(sim.currentZone.kind, 'overworld');
  assert.equal(sim.getDesiredMusicContext().mood, 'day');
  assert.equal(sfx.getMusicMood(), 'day');

  // Entering a brewery interior must NOT play tavern music
  if (breweryDoor) {
    sim.enterBuildingDoor(breweryDoor.tx, breweryDoor.ty);
    assert.equal(sim.currentZone.kind, 'interior');
    assert.notEqual(sim.getDesiredMusicContext().mood, 'tavern');
    sim.exitToOverworld();
  }

  // Traveling to Frostfang Reach switches active region playlist immediately
  const traveled = sim.travelToRegion('frostfang_reach', 'frost_south_gate');
  assert.equal(traveled, true);
  assert.equal(sfx.getMusicRegion(), 'frostfang_reach');
  assert.equal(sfx.getCurrentTrackInfo().subtitle, 'Frostfang Reach');
});

test('voice acting strips stage emotes cleanly and casts distinct voices per character archetype', () => {
  const clean = extractSpokenDialogue(
    '*Blinks twice, then bows deeply.* Welcome back, Ashwalker—stay warm! [Common 80% — Fluent]'
  );
  assert.equal(clean, 'Welcome back, Ashwalker, stay warm!');

  const narratorCast = resolveNpcVoiceCasting({
    speakerName: 'Chronicle Narrator',
    isNarrator: true,
    mood: 'somber',
  });
  assert.equal(narratorCast.voiceName, 'Charon');

  const patronCast = resolveNpcVoiceCasting({
    speakerName: 'Aurelion',
    isPatron: true,
    mood: 'warm',
  });
  assert.equal(patronCast.voiceName, 'Charon');
  assert.ok(patronCast.style.includes('immortal fire patron'));

  const smithCast = resolveNpcVoiceCasting({
    speakerName: 'Halvar Forgebeard',
    gender: 'male',
    race: 'dwarf',
    occupation: 'blacksmith',
    voiceArchetype: 'gruff_veteran',
    mood: 'angry',
  });
  assert.equal(smithCast.voiceName, 'Fenrir');
  assert.ok(smithCast.style.includes('dwarven veteran'));

  const elfGirlCast = resolveNpcVoiceCasting({
    speakerName: 'Sylva Herbweaver',
    gender: 'female',
    race: 'elf',
    occupation: 'doctor',
    voiceArchetype: 'shy_dreamer',
    mood: 'flustered',
  });
  assert.equal(elfGirlCast.voiceName, 'Kore');
  assert.ok(['lady_noble', 'crone_mystic', 'heroine_sweet'].includes(elfGirlCast.animeCast));
  assert.ok(elfGirlCast.browserPitch > smithCast.browserPitch);

  const slimeCast = resolveNpcVoiceCasting({
    speakerName: 'Shizuku Dew',
    gender: 'female',
    race: 'slime',
    occupation: 'scholar',
    voiceArchetype: 'shy_dreamer',
  });
  assert.equal(slimeCast.animeCast, 'slime_sprite');

  const goblinCast = resolveNpcVoiceCasting({
    speakerName: 'Snag',
    gender: 'male',
    race: 'goblin',
    occupation: 'merchant',
  });
  assert.equal(goblinCast.animeCast, 'trickster_imp');

  assert.equal(narratorCast.animeCast, 'sage_scholar');
  assert.equal(patronCast.animeCast, 'beast_titan');
  assert.equal(smithCast.animeCast, 'warrior_gruff');

  // Every bundled offline anime voice cast atlas + intro narrator must exist on disk for offline playback
  assert.equal(OFFLINE_ANIME_CAST_LIST.length, 10);
  for (const cast of OFFLINE_ANIME_CAST_LIST) {
    const mp3Path = path.resolve(process.cwd(), 'public', 'assets', 'voices', `voice_${cast.id}.mp3`);
    assert.ok(fs.existsSync(mp3Path), `Missing bundled anime voice sample atlas: ${mp3Path}`);
    assert.ok(fs.statSync(mp3Path).size > 80000, `Expected full spoken TTS sample atlas for ${cast.id}`);
  }
  const introPath = path.resolve(process.cwd(), 'public', 'assets', 'voices', 'intro_narrator.mp3');
  assert.ok(fs.existsSync(introPath), `Missing bundled intro narrator audio: ${introPath}`);
  assert.ok(fs.statSync(introPath).size > 80000, 'Expected full spoken intro narrator MP3');

  const prevMode = voiceActing.getState().mode;
  voiceActing.setMode('offline');
  assert.equal(voiceActing.getState().mode, 'offline');
  assert.equal(voiceActing.isVoiceEnabled(), true);
  voiceActing.setMode('browser');
  assert.equal(voiceActing.getState().mode, 'browser');
  assert.equal(voiceActing.isVoiceEnabled(), true);
  voiceActing.setMode('off');
  assert.equal(voiceActing.getState().mode, 'off');
  assert.equal(voiceActing.isVoiceEnabled(), false);
  voiceActing.stop();
  voiceActing.setMode(prevMode);
});

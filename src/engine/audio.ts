import { RegionId } from '../types/game';

export type MusicMood = 'day' | 'night' | 'menu' | 'tavern';

export interface MusicTrackSpec {
  id: string;
  title: string;
  subtitle: string;
  mood: MusicMood;
  regionId?: RegionId;
  stepMs: number;
  stepsPerBar: number;
  length: number;
  loopsBeforeAdvance: number;
  chords: Array<[number, number, number, number]>;
  arpPattern: number[];
  lutePlaySteps: number[];
  luteDuration?: number;
  luteVol?: number;
  luteBrightness?: number;
  padStyle?: 'warm' | 'cello' | 'shimmer';
  padVol?: number;
  fluteNotes?: Array<number | null>;
  fluteVol?: number;
  fiddleNotes?: Array<number | null>;
  fiddleVol?: number;
  chimeNotes?: Array<number | null>;
  chimeVol?: number;
  drumPattern?: Array<'down' | 'rim' | null>;
  drumPitch?: [number, number];
  drumVol?: number;
}

export interface CurrentMusicTrackInfo {
  id: string;
  title: string;
  subtitle: string;
  mood: MusicMood;
  regionId: RegionId;
  index: number;
  total: number;
}

const NOTE_FREQ = {
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  B2: 123.47,
  C3: 130.81,
  Cs3: 138.59,
  D3: 146.83,
  Eb3: 155.56,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  Gs3: 207.65,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  Eb5: 622.25,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
} as const;

const N = NOTE_FREQ;

export const MUSIC_TRACKS: Record<string, MusicTrackSpec> = {
  // ---------------- TITLE MENU ----------------
  bastion_overture: {
    id: 'bastion_overture',
    title: 'Bastion Overture',
    subtitle: 'Title Anthem',
    mood: 'menu',
    stepMs: 260,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.D3, N.A3, N.D4, N.F4],
      [N.C3, N.G3, N.C4, N.E4],
      [N.F3, N.A3, N.C4, N.F4],
      [N.A2, N.E3, N.A3, N.E4],
      [N.Bb2, N.F3, N.Bb3, N.D4],
      [N.C3, N.G3, N.C4, N.G4],
      [N.D3, N.A3, N.D4, N.F4],
      [N.A2, N.E3, N.A3, N.Cs4],
    ],
    arpPattern: [0, 1, 1, 2, 2, 3, 2, 1],
    lutePlaySteps: [0, 2, 4, 5, 6],
    luteDuration: 0.54,
    luteVol: 0.026,
    luteBrightness: 1700,
    padStyle: 'warm',
    padVol: 0.019,
    fluteNotes: [
      N.D4, null, N.A4, null, N.C5, null, N.D5, null,
      N.C5, null, N.A4, null, N.G4, null, null, null,
      N.A4, null, N.C5, null, N.E5, null, N.D5, null,
      N.C5, null, N.A4, null, null, null, null, null,
      N.D5, null, N.C5, null, N.A4, null, N.G4, null,
      N.C5, null, N.A4, null, N.G4, null, null, null,
      N.A4, null, N.C5, null, N.D5, null, N.A4, null,
      N.E4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.021,
    fiddleNotes: [
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      N.D4, null, null, null, null, null, null, null,
      N.C4, null, null, null, null, null, null, null,
      N.D4, null, null, null, null, null, null, null,
      N.Cs4, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.013,
  },

  // ---------------- TAVERN PLAYLIST (INSIDE TAVERNS ONLY) ----------------
  tavern_tankard_reel: {
    id: 'tavern_tankard_reel',
    title: 'Tankard & Lute Jig',
    subtitle: 'Tavern Hearth',
    mood: 'tavern',
    stepMs: 225,
    stepsPerBar: 8,
    length: 32,
    loopsBeforeAdvance: 5,
    chords: [
      [N.D3, N.A3, N.D4, N.F4],
      [N.C3, N.G3, N.C4, N.E4],
      [N.F3, N.A3, N.C4, N.F4],
      [N.D3, N.A3, N.C4, N.E4],
    ],
    arpPattern: [0, 1, 2, 0, 1, 2, 1, 2],
    lutePlaySteps: [0, 1, 2, 3, 4, 5, 6, 7],
    luteDuration: 0.34,
    luteVol: 0.028,
    luteBrightness: 2050,
    fluteNotes: [
      N.D5, N.A4, N.C5, N.D5, null, N.E5, N.C5, N.G4,
      N.A4, N.C5, N.A4, N.G4, N.F4, N.G4, N.A4, null,
      null, null, N.D5, N.E5, null, null, N.C5, N.A4,
      N.G4, null, N.A4, N.C5, N.D5, null, N.A4, null,
    ],
    fluteVol: 0.024,
    fiddleNotes: [
      N.D4, null, null, N.A4, null, null, N.C4, null,
      null, N.G4, null, null, N.F4, null, N.E4, N.D4,
      N.D5, N.E5, N.F5, N.E5, N.D5, N.C5, N.A4, N.G4,
      N.A4, N.C5, N.D5, N.A4, N.G4, N.F4, N.E4, N.D4,
    ],
    fiddleVol: 0.021,
    drumPattern: ['down', null, null, 'rim', null, null, 'down', null],
    drumPitch: [112, 48],
    drumVol: 0.036,
  },

  tavern_hearthside_ballad: {
    id: 'tavern_hearthside_ballad',
    title: 'Hearthside Tankard Waltz',
    subtitle: 'Tavern Hearth',
    mood: 'tavern',
    stepMs: 245,
    stepsPerBar: 6, // Authentic 6/8 tavern waltz!
    length: 48,
    loopsBeforeAdvance: 4,
    chords: [
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.E3, N.B3, N.E4, N.G4], // Em
    ],
    arpPattern: [0, 1, 2, 3, 2, 1],
    lutePlaySteps: [0, 1, 2, 3, 4, 5],
    luteDuration: 0.36,
    luteVol: 0.025,
    luteBrightness: 1850,
    padStyle: 'warm',
    padVol: 0.015,
    fiddleNotes: [
      N.E4, null, N.G4, N.B4, null, N.A4,
      N.Fs4, null, N.D4, N.A4, null, null,
      N.G4, null, N.E4, N.C5, null, N.B4,
      N.D5, null, N.B4, N.G4, null, null,
      N.C5, null, N.B4, N.A4, null, N.G4,
      N.B4, null, N.G4, N.E4, null, null,
      N.Fs4, null, N.A4, N.B4, null, N.Fs4,
      N.E4, null, null, null, null, null,
    ],
    fiddleVol: 0.021,
    fluteNotes: [
      null, null, null, N.B4, null, null,
      N.A4, null, null, N.D5, null, null,
      null, null, null, N.E5, null, N.D5,
      N.B4, null, null, N.G4, null, null,
      N.E5, null, N.D5, N.C5, null, N.B4,
      N.G4, null, null, N.B4, null, null,
      N.D5, null, null, N.B4, null, N.A4,
      N.G4, null, null, N.E4, null, null,
    ],
    fluteVol: 0.019,
    drumPattern: ['down', null, null, 'rim', null, null],
    drumPitch: [104, 46],
    drumVol: 0.028,
  },

  tavern_alewives_round: {
    id: 'tavern_alewives_round',
    title: "Alewife's Round",
    subtitle: 'Tavern Hearth',
    mood: 'tavern',
    stepMs: 230,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.G3, N.B3, N.D4, N.G4], // G
    ],
    arpPattern: [0, 2, 1, 3, 0, 2, 1, 2],
    lutePlaySteps: [0, 1, 2, 3, 4, 5, 6, 7],
    luteDuration: 0.32,
    luteVol: 0.026,
    luteBrightness: 2100,
    fluteNotes: [
      N.G4, null, N.B4, N.D5, null, N.D5, N.B4, N.G4,
      N.A4, null, N.C5, N.F5, null, N.E5, N.C5, null,
      N.E5, null, N.D5, N.C5, null, N.G4, N.C5, N.E5,
      N.D5, null, N.B4, N.G4, null, null, null, null,
      N.F5, null, N.D5, N.A4, null, N.D5, N.F5, null,
      N.E5, null, N.C5, N.G4, null, N.C5, N.E5, null,
      N.F5, N.E5, N.D5, N.C5, N.A4, N.C5, N.D5, null,
      N.G4, null, N.B4, N.D5, N.G5, null, null, null,
    ],
    fluteVol: 0.021,
    fiddleNotes: [
      N.G3, null, null, null, N.B3, null, N.D4, null,
      N.F3, null, null, null, N.A3, null, N.C4, null,
      N.C4, null, N.E4, null, N.G4, null, null, null,
      N.B4, null, N.G4, null, N.D4, null, null, null,
      N.D5, null, N.A4, null, N.F4, null, N.A4, null,
      N.C5, null, N.G4, null, N.E4, null, N.G4, null,
      N.A4, null, N.C5, null, N.D5, null, N.C5, null,
      N.B4, null, N.G4, null, null, null, null, null,
    ],
    fiddleVol: 0.019,
    drumPattern: ['down', null, 'rim', null, 'down', null, 'rim', 'rim'],
    drumPitch: [118, 52],
    drumVol: 0.032,
  },

  // ---------------- ASHEN HEARTLANDS PLAYLIST ----------------
  heartlands_meadow_hearth: {
    id: 'heartlands_meadow_hearth',
    title: 'Ashen Meadow & Hearth',
    subtitle: 'Ashen Heartlands',
    mood: 'day',
    regionId: 'heartlands',
    stepMs: 260,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.Bb2, N.F3, N.Bb3, N.D4], // Bb
      [N.A2, N.E3, N.A3, N.Cs4], // A
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.C3, N.G3, N.A3, N.E4], // C/Am
      [N.D3, N.A3, N.D4, N.F4], // Dm
    ],
    arpPattern: [0, 1, 2, 3, 2, 1, 2, 3],
    lutePlaySteps: [0, 2, 4, 5, 6],
    luteDuration: 0.48,
    luteVol: 0.025,
    luteBrightness: 1550,
    padStyle: 'warm',
    padVol: 0.017,
    fluteNotes: [
      N.D5, null, N.E5, null, N.C5, null, N.A4, null,
      N.G4, null, N.A4, N.C5, N.A4, null, null, null,
      N.F4, null, null, null, N.G4, null, null, null,
      N.E4, null, null, null, null, null, null, null,
      N.A4, null, N.C5, null, N.D5, null, N.E5, null,
      N.D5, null, N.B4, null, N.A4, null, N.G4, null,
      N.C5, null, N.A4, null, N.G4, null, N.E4, null,
      N.D4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.022,
  },

  heartlands_crownroad_caravan: {
    id: 'heartlands_crownroad_caravan',
    title: 'Crownroad Caravan',
    subtitle: 'Ashen Heartlands',
    mood: 'day',
    regionId: 'heartlands',
    stepMs: 240,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.D3, N.A3, N.D4, N.Fs4], // D
    ],
    arpPattern: [0, 1, 2, 1, 3, 2, 1, 2],
    lutePlaySteps: [0, 2, 3, 4, 6],
    luteDuration: 0.42,
    luteVol: 0.024,
    luteBrightness: 1750,
    padStyle: 'warm',
    padVol: 0.014,
    fluteNotes: [
      N.G4, null, N.B4, null, N.D5, null, N.E5, null,
      N.F5, null, N.E5, N.D5, N.C5, null, N.A4, null,
      N.G4, null, N.C5, null, N.E5, null, N.C5, null,
      N.D5, null, N.A4, null, null, null, null, null,
      N.B4, null, N.D5, null, N.G5, null, N.Fs5, null,
      N.E5, null, N.B4, null, N.G4, null, N.B4, null,
      N.C5, null, N.G4, null, N.E4, null, N.G4, null,
      N.A4, null, N.Fs4, null, N.D4, null, null, null,
    ],
    fluteVol: 0.02,
    fiddleNotes: [
      null, null, null, null, N.G4, null, null, null,
      null, null, null, null, N.F4, null, null, null,
      null, null, null, null, N.G4, null, null, null,
      N.Fs4, null, null, null, null, null, null, null,
      N.G4, null, N.B4, null, N.D5, null, null, null,
      N.B4, null, N.G4, null, N.E4, null, null, null,
      N.G4, null, N.E4, null, N.C4, null, null, null,
      N.D4, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.015,
    drumPattern: ['down', null, null, null, 'rim', null, 'rim', null],
    drumPitch: [108, 46],
    drumVol: 0.024,
  },

  heartlands_watchfire_nocturne: {
    id: 'heartlands_watchfire_nocturne',
    title: 'Watchfire Nocturne',
    subtitle: 'Ashen Heartlands',
    mood: 'night',
    regionId: 'heartlands',
    stepMs: 285,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.D3, N.A3, N.C4, N.F4], // Dm7
      [N.Bb2, N.F3, N.Bb3, N.D4], // Bb
      [N.G2, N.D3, N.G3, N.Bb3], // Gm
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.D3, N.A3, N.C4, N.F4], // Dm7
      [N.C3, N.G3, N.C4, N.Eb4], // Cm
      [N.Bb2, N.F3, N.Bb3, N.D4], // Bb
      [N.A2, N.E3, N.A3, N.Cs4], // A
    ],
    arpPattern: [0, 1, 2, 1, 3, 2, 0, 2],
    lutePlaySteps: [0, 3, 6],
    luteDuration: 0.58,
    luteVol: 0.022,
    luteBrightness: 980,
    padStyle: 'warm',
    padVol: 0.018,
    fluteNotes: [
      N.A4, null, null, null, N.F4, null, null, null,
      N.G4, null, null, null, N.D4, null, null, null,
      N.F4, null, null, null, N.Eb4, null, null, null,
      N.E4, null, null, null, null, null, null, null,
      N.C5, null, null, null, N.A4, null, null, null,
      N.G4, null, null, null, N.F4, null, null, null,
      N.Eb4, null, null, null, N.D4, null, null, null,
      N.Cs4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.017,
    drumPattern: ['down', null, null, null, null, null, null, null],
    drumPitch: [86, 38],
    drumVol: 0.026,
  },

  // ---------------- FROSTFANG REACH PLAYLIST ----------------
  frostfang_glacier_wind: {
    id: 'frostfang_glacier_wind',
    title: 'Glacier Wind & Silver',
    subtitle: 'Frostfang Reach',
    mood: 'day',
    regionId: 'frostfang_reach',
    stepMs: 275,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
    ],
    arpPattern: [0, 2, 1, 3, 2, 3, 1, 2],
    lutePlaySteps: [0, 3, 4, 6],
    luteDuration: 0.56,
    luteVol: 0.02,
    luteBrightness: 1450,
    padStyle: 'cello',
    padVol: 0.02,
    chimeNotes: [
      N.B4, null, N.E5, null, null, null, N.G5, null,
      N.E5, null, null, null, N.C5, null, null, null,
      N.Fs5, null, N.D5, null, null, null, N.A4, null,
      N.B4, null, null, null, null, null, null, null,
      N.E5, null, N.G5, null, N.B4, null, null, null,
      N.D5, null, N.G5, null, null, null, null, null,
      N.C5, null, N.A4, null, N.E5, null, null, null,
      N.D5, null, N.B4, null, null, null, null, null,
    ],
    chimeVol: 0.018,
    fluteNotes: [
      null, null, null, null, N.E5, null, N.D5, null,
      N.C5, null, null, null, null, null, N.G4, null,
      N.A4, null, null, null, N.Fs4, null, null, null,
      null, null, null, null, null, null, null, null,
      N.G5, null, null, null, N.E5, null, N.D5, null,
      N.B4, null, null, null, N.G4, null, null, null,
      N.A4, null, N.C5, null, N.B4, null, N.A4, null,
      N.Fs4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.019,
  },

  frostfang_kraghammer_hold: {
    id: 'frostfang_kraghammer_hold',
    title: 'Holdfast of Kraghammer',
    subtitle: 'Frostfang Reach',
    mood: 'day',
    regionId: 'frostfang_reach',
    stepMs: 242,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.A2, N.E3, N.A3, N.E4], // A5
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.E2, N.B2, N.E3, N.G3], // Em
      [N.A2, N.E3, N.A3, N.C4], // Am
    ],
    arpPattern: [0, 1, 0, 2, 0, 3, 2, 1],
    lutePlaySteps: [0, 2, 4, 6],
    luteDuration: 0.42,
    luteVol: 0.025,
    luteBrightness: 1350,
    padStyle: 'cello',
    padVol: 0.018,
    fiddleNotes: [
      N.A3, null, N.E4, null, N.C4, null, N.A3, null,
      N.G3, null, N.B3, null, N.D4, null, null, null,
      N.D4, null, N.Fs4, null, N.A4, null, N.Fs4, null,
      N.E4, null, null, null, null, null, null, null,
      N.E4, null, N.G4, null, N.C5, null, N.B4, null,
      N.G4, null, N.D4, null, N.B3, null, null, null,
      N.E4, null, N.B3, null, N.G3, null, N.B3, null,
      N.A3, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.021,
    chimeNotes: [
      N.E5, null, null, null, null, null, null, null,
      N.D5, null, null, null, null, null, null, null,
      N.Fs5, null, null, null, null, null, null, null,
      N.E5, null, null, null, null, null, null, null,
      N.G5, null, null, null, null, null, null, null,
      N.D5, null, null, null, null, null, null, null,
      N.B4, null, null, null, null, null, null, null,
      N.A4, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.013,
    drumPattern: ['down', null, null, null, 'down', null, 'rim', null],
    drumPitch: [94, 42],
    drumVol: 0.036,
  },

  frostfang_rimed_aurora: {
    id: 'frostfang_rimed_aurora',
    title: 'Rimed Aurora',
    subtitle: 'Frostfang Reach',
    mood: 'night',
    regionId: 'frostfang_reach',
    stepMs: 300,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.E3, N.B3, N.E4, N.G4],
      [N.D3, N.A3, N.D4, N.Fs4],
      [N.C3, N.G3, N.C4, N.E4],
      [N.B2, N.Fs3, N.B3, N.E4],
      [N.A2, N.E3, N.A3, N.C4],
      [N.G2, N.D3, N.G3, N.B3],
      [N.C3, N.G3, N.C4, N.E4],
      [N.B2, N.Fs3, N.B3, N.D4],
    ],
    arpPattern: [0, 3, 2, 1, 3, 2, 0, 1],
    lutePlaySteps: [0, 4],
    luteDuration: 0.68,
    luteVol: 0.017,
    luteBrightness: 900,
    padStyle: 'shimmer',
    padVol: 0.019,
    chimeNotes: [
      N.E5, null, N.B4, null, N.G5, null, null, null,
      N.Fs5, null, N.D5, null, N.A4, null, null, null,
      N.E5, null, N.C5, null, N.G4, null, null, null,
      N.E5, null, null, null, N.B4, null, null, null,
      N.C5, null, N.A4, null, N.E5, null, null, null,
      N.B4, null, N.G4, null, N.D5, null, null, null,
      N.E5, null, N.G5, null, null, null, null, null,
      N.Fs5, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.017,
    fluteNotes: [
      null, null, null, null, N.B4, null, null, null,
      null, null, null, null, N.A4, null, null, null,
      null, null, null, null, N.G4, null, null, null,
      N.Fs4, null, null, null, null, null, null, null,
      null, null, null, null, N.C5, null, null, null,
      null, null, null, null, N.B4, null, null, null,
      null, null, null, null, N.G4, null, null, null,
      N.Fs4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.015,
  },

  // ---------------- THORNMIRE FEN PLAYLIST ----------------
  thornmire_lantern_bayou: {
    id: 'thornmire_lantern_bayou',
    title: 'Lanterns on the Bayou',
    subtitle: 'Thornmire Fen',
    mood: 'day',
    regionId: 'thornmire_fen',
    stepMs: 275,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.Fs3, N.Cs4, N.Fs4, N.A4], // F#m
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.A2, N.E3, N.A3, N.Cs4], // A
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.Fs3, N.Cs4, N.Fs4, N.A4], // F#m
    ],
    arpPattern: [0, 2, 1, 3, 0, 2, 3, 1],
    lutePlaySteps: [0, 2, 4, 5, 7],
    luteDuration: 0.48,
    luteVol: 0.023,
    luteBrightness: 1180,
    padStyle: 'warm',
    padVol: 0.016,
    fluteNotes: [
      N.B4, null, N.D5, null, N.Fs5, null, N.D5, null,
      N.B4, null, N.G4, null, null, null, null, null,
      N.G4, null, N.B4, null, N.E5, null, N.D5, null,
      N.Cs5, null, N.A4, null, null, null, null, null,
      N.D5, null, N.B4, null, N.Fs4, null, N.B4, null,
      N.Cs5, null, N.A4, null, N.E4, null, null, null,
      N.G4, null, N.B4, null, N.D5, null, N.B4, null,
      N.A4, null, N.Fs4, null, null, null, null, null,
    ],
    fluteVol: 0.02,
    chimeNotes: [
      null, null, null, null, null, null, N.Fs5, null,
      null, null, null, null, N.D5, null, null, null,
      null, null, null, null, null, null, N.E5, null,
      null, null, null, null, N.Cs5, null, null, null,
      null, null, null, null, N.Fs5, null, null, null,
      null, null, null, null, N.E5, null, null, null,
      null, null, null, null, N.D5, null, null, null,
      null, null, null, null, N.Cs5, null, null, null,
    ],
    chimeVol: 0.012,
    drumPattern: ['down', null, null, 'rim', null, null, 'down', null],
    drumPitch: [84, 40],
    drumVol: 0.024,
  },

  thornmire_weeping_abbey: {
    id: 'thornmire_weeping_abbey',
    title: 'Abbey of Weeping Willows',
    subtitle: 'Thornmire Fen',
    mood: 'day',
    regionId: 'thornmire_fen',
    stepMs: 265,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.C3, N.G3, N.B3, N.E4], // Cmaj7
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.Fs3, N.A3, N.Cs4, N.E4], // F#m7
      [N.E3, N.B3, N.E4, N.G4], // Em
    ],
    arpPattern: [0, 1, 2, 3, 2, 1, 0, 2],
    lutePlaySteps: [0, 2, 4, 6],
    luteDuration: 0.54,
    luteVol: 0.022,
    luteBrightness: 1280,
    padStyle: 'warm',
    padVol: 0.018,
    fiddleNotes: [
      N.E4, null, null, null, N.G4, null, N.B4, null,
      N.A4, null, null, null, N.Fs4, null, null, null,
      N.G4, null, null, null, N.B4, null, N.E5, null,
      N.D5, null, null, null, N.B4, null, null, null,
      N.C5, null, null, null, N.A4, null, N.E4, null,
      N.G4, null, null, null, N.D4, null, null, null,
      N.E4, null, N.Cs4, null, N.A3, null, N.Cs4, null,
      N.E4, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.018,
    fluteNotes: [
      null, null, N.B4, null, null, null, null, null,
      null, null, N.D5, null, null, null, null, null,
      null, null, N.E5, null, null, null, null, null,
      null, null, N.Fs5, null, null, null, null, null,
      N.E5, null, N.C5, null, null, null, null, null,
      N.D5, null, N.B4, null, null, null, null, null,
      N.Cs5, null, N.A4, null, null, null, null, null,
      N.B4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.016,
  },

  thornmire_mirewisp_vigil: {
    id: 'thornmire_mirewisp_vigil',
    title: 'Mirewisp Vigil',
    subtitle: 'Thornmire Fen',
    mood: 'night',
    regionId: 'thornmire_fen',
    stepMs: 295,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.Fs3, N.A3, N.Cs4, N.E4], // F#m7
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
    ],
    arpPattern: [0, 3, 1, 2, 0, 2, 3, 1],
    lutePlaySteps: [0, 5],
    luteDuration: 0.62,
    luteVol: 0.017,
    luteBrightness: 880,
    padStyle: 'cello',
    padVol: 0.018,
    chimeNotes: [
      N.Fs5, null, null, null, N.D5, null, null, null,
      N.E5, null, null, null, N.C5, null, null, null,
      N.E5, null, null, null, N.A4, null, null, null,
      N.D5, null, null, null, N.B4, null, null, null,
      N.G5, null, null, null, N.E5, null, null, null,
      N.E5, null, null, null, N.G4, null, null, null,
      N.Cs5, null, null, null, N.A4, null, null, null,
      N.B4, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.015,
    drumPattern: ['down', null, null, null, null, null, 'rim', null],
    drumPitch: [78, 36],
    drumVol: 0.022,
  },

  // ---------------- SUNCREST HIGHLANDS PLAYLIST ----------------
  suncrest_saffron_terraces: {
    id: 'suncrest_saffron_terraces',
    title: 'Saffron Terraces',
    subtitle: 'Suncrest Highlands',
    mood: 'day',
    regionId: 'suncrest_highlands',
    stepMs: 242,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.A2, N.E3, N.A3, N.Cs4], // A
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.A2, N.E3, N.A3, N.E4], // A
      [N.E3, N.B3, N.E4, N.Gs4], // E
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.A2, N.E3, N.A3, N.Cs4], // A
    ],
    arpPattern: [0, 1, 2, 3, 1, 2, 3, 2],
    lutePlaySteps: [0, 1, 2, 4, 5, 6],
    luteDuration: 0.42,
    luteVol: 0.025,
    luteBrightness: 2000,
    padStyle: 'warm',
    padVol: 0.015,
    fluteNotes: [
      N.A4, null, N.Cs5, N.E5, null, N.E5, N.Cs5, N.A4,
      N.B4, null, N.D5, N.G5, null, N.Fs5, N.D5, null,
      N.Fs5, null, N.D5, N.A4, null, N.D5, N.Fs5, null,
      N.E5, null, N.Cs5, N.A4, null, null, null, null,
      N.E5, null, N.Gs4, N.B4, null, N.E5, N.Gs4, null,
      N.D5, null, N.B4, N.G4, null, N.B4, N.D5, null,
      N.Fs5, N.E5, N.D5, N.Cs5, N.A4, N.D5, N.Fs5, null,
      N.E5, null, N.Cs5, N.A4, null, null, null, null,
    ],
    fluteVol: 0.022,
    drumPattern: ['down', null, 'rim', null, 'down', null, 'rim', null],
    drumPitch: [116, 54],
    drumVol: 0.024,
  },

  suncrest_gilded_sails: {
    id: 'suncrest_gilded_sails',
    title: 'Gilded Bay Sails',
    subtitle: 'Suncrest Highlands',
    mood: 'day',
    regionId: 'suncrest_highlands',
    stepMs: 246,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.G3, N.B3, N.D4, N.G4], // G
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.D3, N.A3, N.D4, N.Fs4], // D
      [N.B2, N.Fs3, N.B3, N.D4], // Bm
      [N.G3, N.B3, N.D4, N.G4], // G
    ],
    arpPattern: [0, 1, 2, 3, 2, 3, 1, 2],
    lutePlaySteps: [0, 2, 4, 5, 6, 7],
    luteDuration: 0.44,
    luteVol: 0.023,
    luteBrightness: 1900,
    padStyle: 'shimmer',
    padVol: 0.015,
    fiddleNotes: [
      N.C5, null, N.E5, null, N.G5, null, N.Fs5, null,
      N.D5, null, N.A4, null, N.Fs4, null, null, null,
      N.G4, null, N.B4, null, N.E5, null, N.D5, null,
      N.B4, null, N.G4, null, null, null, null, null,
      N.E5, null, N.C5, null, N.A4, null, N.C5, null,
      N.D5, null, N.Fs5, null, N.A5, null, N.Fs5, null,
      N.D5, null, N.B4, null, N.Fs4, null, N.B4, null,
      N.G4, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.019,
    chimeNotes: [
      N.G5, null, null, null, N.E5, null, null, null,
      N.Fs5, null, null, null, N.D5, null, null, null,
      N.B4, null, null, null, N.E5, null, null, null,
      N.D5, null, null, null, N.G5, null, null, null,
      N.E5, null, null, null, N.C5, null, null, null,
      N.Fs5, null, null, null, N.D5, null, null, null,
      N.D5, null, null, null, N.B4, null, null, null,
      N.G5, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.014,
  },

  suncrest_golden_courtyard: {
    id: 'suncrest_golden_courtyard',
    title: 'Golden Courtyard Dusk',
    subtitle: 'Suncrest Highlands',
    mood: 'night',
    regionId: 'suncrest_highlands',
    stepMs: 285,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.G2, N.D3, N.G3, N.B3], // G
      [N.A2, N.E3, N.A3, N.C4], // Am
      [N.E3, N.Gs3, N.B3, N.E4], // E
    ],
    arpPattern: [0, 1, 2, 3, 2, 1, 2, 0],
    lutePlaySteps: [0, 2, 4, 6],
    luteDuration: 0.56,
    luteVol: 0.021,
    luteBrightness: 1320,
    padStyle: 'warm',
    padVol: 0.017,
    fluteNotes: [
      N.E5, null, null, null, N.C5, null, N.A4, null,
      N.C5, null, null, null, N.A4, null, null, null,
      N.B4, null, null, null, N.D5, null, N.B4, null,
      N.G4, null, null, null, N.E4, null, null, null,
      N.A4, null, null, null, N.C5, null, N.F5, null,
      N.D5, null, null, null, N.B4, null, N.G4, null,
      N.C5, null, null, null, N.A4, null, N.E4, null,
      N.Gs4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.018,
  },

  // ---------------- THE ASHEN MARCHES PLAYLIST ----------------
  ashen_basalt_bulwark: {
    id: 'ashen_basalt_bulwark',
    title: 'Basalt Bulwark',
    subtitle: 'The Ashen Marches',
    mood: 'day',
    regionId: 'ashen_marches',
    stepMs: 242,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.Eb3, N.Bb3, N.Eb4, N.G4], // Eb (Phrygian II)
      [N.C3, N.G3, N.C4, N.Eb4], // Cm
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.Bb2, N.F3, N.Bb3, N.D4], // Bb
      [N.Eb3, N.Bb3, N.Eb4, N.G4], // Eb
      [N.C3, N.G3, N.C4, N.Eb4], // Cm
      [N.A2, N.E3, N.A3, N.Cs4], // A
    ],
    arpPattern: [0, 1, 0, 2, 0, 1, 3, 2],
    lutePlaySteps: [0, 2, 4, 5, 6],
    luteDuration: 0.4,
    luteVol: 0.024,
    luteBrightness: 1380,
    padStyle: 'cello',
    padVol: 0.022,
    fiddleNotes: [
      N.D4, null, null, N.F4, N.Eb4, null, N.D4, null,
      N.Eb4, null, null, N.G4, N.F4, null, N.Eb4, null,
      N.C4, null, N.Eb4, null, N.G4, null, N.Eb4, null,
      N.D4, null, null, null, null, null, null, null,
      N.Bb4, null, N.A4, null, N.G4, null, N.F4, null,
      N.G4, null, N.Eb4, null, N.Bb3, null, null, null,
      N.Eb4, null, N.D4, null, N.C4, null, N.Eb4, null,
      N.Cs4, null, null, null, null, null, null, null,
    ],
    fiddleVol: 0.022,
    drumPattern: ['down', null, 'rim', null, 'down', null, 'down', 'rim'],
    drumPitch: [88, 36],
    drumVol: 0.038,
  },

  ashen_cindersea_lament: {
    id: 'ashen_cindersea_lament',
    title: 'Cindersea Lament',
    subtitle: 'The Ashen Marches',
    mood: 'day',
    regionId: 'ashen_marches',
    stepMs: 266,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.F3, N.A3, N.C4, N.F4], // F (Phrygian bII)
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.E3, N.B3, N.E4, N.G4], // Em
      [N.C3, N.G3, N.C4, N.E4], // C
      [N.F3, N.A3, N.C4, N.F4], // F
      [N.B2, N.Fs3, N.B3, N.Eb4], // B7
      [N.E3, N.B3, N.E4, N.G4], // Em
    ],
    arpPattern: [0, 2, 1, 3, 2, 0, 1, 2],
    lutePlaySteps: [0, 3, 6],
    luteDuration: 0.52,
    luteVol: 0.021,
    luteBrightness: 1200,
    padStyle: 'cello',
    padVol: 0.02,
    fiddleNotes: [
      N.E4, null, N.F4, null, N.G4, null, N.B4, null,
      N.A4, null, N.F4, null, N.C4, null, null, null,
      N.D4, null, N.F4, null, N.A4, null, N.F4, null,
      N.E4, null, null, null, null, null, null, null,
      N.G4, null, N.C5, null, N.B4, null, N.G4, null,
      N.A4, null, N.F4, null, N.C4, null, null, null,
      N.Eb4, null, N.Fs4, null, N.B4, null, N.A4, null,
      N.G4, null, N.E4, null, null, null, null, null,
    ],
    fiddleVol: 0.02,
    chimeNotes: [
      N.B4, null, null, null, null, null, N.E5, null,
      N.C5, null, null, null, null, null, null, null,
      N.A4, null, null, null, null, null, N.D5, null,
      N.B4, null, null, null, null, null, null, null,
      N.E5, null, null, null, null, null, N.C5, null,
      N.F5, null, null, null, null, null, null, null,
      N.Eb5, null, null, null, null, null, N.B4, null,
      N.E5, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.013,
  },

  ashen_emberwatch: {
    id: 'ashen_emberwatch',
    title: 'Blood-Ash Emberwatch',
    subtitle: 'The Ashen Marches',
    mood: 'night',
    regionId: 'ashen_marches',
    stepMs: 295,
    stepsPerBar: 8,
    length: 64,
    loopsBeforeAdvance: 3,
    chords: [
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.Eb3, N.Bb3, N.Eb4, N.G4], // Eb
      [N.D3, N.A3, N.D4, N.F4], // Dm
      [N.A2, N.E3, N.A3, N.Cs4], // A
      [N.Bb2, N.F3, N.Bb3, N.D4], // Bb
      [N.Eb3, N.Bb3, N.Eb4, N.G4], // Eb
      [N.C3, N.G3, N.C4, N.Eb4], // Cm
      [N.A2, N.E3, N.A3, N.Cs4], // A
    ],
    arpPattern: [0, 3, 1, 2, 0, 2, 1, 3],
    lutePlaySteps: [0, 4],
    luteDuration: 0.62,
    luteVol: 0.018,
    luteBrightness: 880,
    padStyle: 'cello',
    padVol: 0.022,
    chimeNotes: [
      N.F5, null, null, null, N.Eb5, null, null, null,
      N.D5, null, null, null, N.Bb4, null, null, null,
      N.A4, null, null, null, null, null, null, null,
      N.Cs5, null, null, null, null, null, null, null,
      N.D5, null, null, null, N.Bb4, null, null, null,
      N.Eb5, null, null, null, N.G4, null, null, null,
      N.Eb5, null, null, null, N.C5, null, null, null,
      N.Cs5, null, null, null, null, null, null, null,
    ],
    chimeVol: 0.014,
    fluteNotes: [
      null, null, null, null, N.A4, null, null, null,
      null, null, null, null, N.G4, null, null, null,
      null, null, null, null, N.F4, null, null, null,
      N.E4, null, null, null, null, null, null, null,
      null, null, null, null, N.F4, null, null, null,
      null, null, null, null, N.Eb4, null, null, null,
      null, null, null, null, N.C4, null, null, null,
      N.Cs4, null, null, null, null, null, null, null,
    ],
    fluteVol: 0.014,
    drumPattern: ['down', null, null, 'down', null, null, null, null],
    drumPitch: [74, 34],
    drumVol: 0.032,
  },
};

export interface RegionPlaylistSet {
  day: string[];
  night: string[];
}

export const REGION_PLAYLISTS: Record<RegionId, RegionPlaylistSet> = {
  heartlands: {
    day: ['heartlands_meadow_hearth', 'heartlands_crownroad_caravan'],
    night: ['heartlands_watchfire_nocturne'],
  },
  frostfang_reach: {
    day: ['frostfang_glacier_wind', 'frostfang_kraghammer_hold'],
    night: ['frostfang_rimed_aurora'],
  },
  thornmire_fen: {
    day: ['thornmire_lantern_bayou', 'thornmire_weeping_abbey'],
    night: ['thornmire_mirewisp_vigil'],
  },
  suncrest_highlands: {
    day: ['suncrest_saffron_terraces', 'suncrest_gilded_sails'],
    night: ['suncrest_golden_courtyard'],
  },
  ashen_marches: {
    day: ['ashen_basalt_bulwark', 'ashen_cindersea_lament'],
    night: ['ashen_emberwatch'],
  },
};

export const TAVERN_PLAYLIST: string[] = [
  'tavern_tankard_reel',
  'tavern_hearthside_ballad',
  'tavern_alewives_round',
];

export const MENU_PLAYLIST: string[] = ['bastion_overture'];

export function getPlaylistTracks(mood: MusicMood, regionId: RegionId = 'heartlands'): MusicTrackSpec[] {
  const ids =
    mood === 'menu'
      ? MENU_PLAYLIST
      : mood === 'tavern'
        ? TAVERN_PLAYLIST
        : (REGION_PLAYLISTS[regionId] ?? REGION_PLAYLISTS.heartlands)[mood === 'night' ? 'night' : 'day'];
  return ids.map((id) => MUSIC_TRACKS[id]).filter(Boolean);
}

class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicCycleCount = 0;
  private musicMood: MusicMood = 'menu';
  private musicRegionId: RegionId = 'heartlands';
  private playlistIndices: Record<string, number> = {};
  private lastTickAtMs = 0;
  private activeMusicBus: { key: string; gain: GainNode } | null = null;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getContextKey(mood = this.musicMood, regionId = this.musicRegionId): string {
    if (mood === 'menu') return 'menu';
    if (mood === 'tavern') return 'tavern';
    return `${regionId}:${mood}`;
  }

  private retireActiveBus(ctx: AudioContext, fadeSec = 0.1) {
    if (!this.activeMusicBus) return;
    const prevGain = this.activeMusicBus.gain;
    this.activeMusicBus = null;
    const now = ctx.currentTime;
    try {
      prevGain.gain.cancelScheduledValues(now);
      prevGain.gain.setValueAtTime(Math.max(0.0001, prevGain.gain.value), now);
      prevGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      window.setTimeout(() => {
        try {
          prevGain.disconnect();
        } catch {
          // ignore already disconnected bus
        }
      }, Math.ceil(fadeSec * 1000) + 40);
    } catch {
      // ignore audio context cleanup error
    }
  }

  private getMusicBus(ctx: AudioContext, trackId: string): GainNode {
    const busKey = `${this.getContextKey()}:${trackId}`;
    if (this.activeMusicBus && this.activeMusicBus.key === busKey) {
      return this.activeMusicBus.gain;
    }
    this.retireActiveBus(ctx, 0.12);
    const now = ctx.currentTime;
    const nextGain = ctx.createGain();
    nextGain.gain.setValueAtTime(0.001, now);
    nextGain.gain.linearRampToValueAtTime(1.0, now + 0.08);
    nextGain.connect(ctx.destination);
    this.activeMusicBus = { key: busKey, gain: nextGain };
    return nextGain;
  }

  public startMusic(mood: MusicMood = 'day', regionId?: RegionId) {
    this.setMusicContext(mood, regionId ?? this.musicRegionId);
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    this.lastTickAtMs = 0;
    this.musicTimer = window.setInterval(() => {
      this.maybeTickMusic();
    }, 40);
  }

  public setMusicContext(mood: MusicMood, regionId: RegionId = this.musicRegionId) {
    const resolvedRegion = regionId || 'heartlands';
    if (this.musicMood === mood && this.musicRegionId === resolvedRegion) return;
    const prevKey = this.getContextKey();
    this.musicMood = mood;
    this.musicRegionId = resolvedRegion;
    const nextKey = this.getContextKey();
    if (prevKey !== nextKey) {
      this.musicStep = 0;
      this.musicCycleCount = 0;
      this.lastTickAtMs = 0;
      if (this.ctx && this.ctx.state === 'running') {
        this.retireActiveBus(this.ctx, 0.1);
      }
    }
  }

  public setMusicMood(mood: MusicMood) {
    this.setMusicContext(mood, this.musicRegionId);
  }

  public getMusicMood(): MusicMood {
    return this.musicMood;
  }

  public getMusicRegion(): RegionId {
    return this.musicRegionId;
  }

  public getCurrentTrackInfo(): CurrentMusicTrackInfo {
    const tracks = getPlaylistTracks(this.musicMood, this.musicRegionId);
    const key = this.getContextKey();
    const total = Math.max(1, tracks.length);
    const index = ((this.playlistIndices[key] ?? 0) % total + total) % total;
    const spec = tracks[index] ?? MUSIC_TRACKS.heartlands_meadow_hearth;
    return {
      id: spec.id,
      title: spec.title,
      subtitle: spec.subtitle,
      mood: this.musicMood,
      regionId: this.musicRegionId,
      index,
      total,
    };
  }

  public nextMusicTrack(): CurrentMusicTrackInfo {
    const tracks = getPlaylistTracks(this.musicMood, this.musicRegionId);
    const key = this.getContextKey();
    if (tracks.length > 1) {
      this.playlistIndices[key] = ((this.playlistIndices[key] ?? 0) + 1) % tracks.length;
    }
    this.musicStep = 0;
    this.musicCycleCount = 0;
    this.lastTickAtMs = 0;
    if (this.ctx && this.ctx.state === 'running') {
      this.retireActiveBus(this.ctx, 0.1);
    }
    return this.getCurrentTrackInfo();
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (!this.musicEnabled && this.ctx) {
      this.retireActiveBus(this.ctx, 0.06);
    }
    return this.musicEnabled;
  }

  private playLuteNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 0.44,
    volume = 0.032,
    brightness = 1950
  ) {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    harmonic.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightness, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, brightness * 0.35), now + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.24, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0007, now + duration);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.02);
    harmonic.stop(now + duration + 0.02);
  }

  private playFluteNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 0.25,
    volume = 0.028
  ) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    overtone.frequency.setValueAtTime(freq * 2, now);
    overtoneGain.gain.setValueAtTime(0.12, now);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.4, now);
    vibGain.gain.setValueAtTime(2.6, now);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.045, duration * 0.2));
    gain.gain.setValueAtTime(volume * 0.88, now + Math.max(0.06, duration - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(dest);

    osc.start(now);
    overtone.start(now);
    vib.start(now);
    osc.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
    vib.stop(now + duration + 0.02);
  }

  private playFiddleNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 0.28,
    volume = 0.023
  ) {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const bodyFilter = ctx.createBiquadFilter();
    const warmthFilter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 1.0032, now);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(6.0, now);
    vibGain.gain.setValueAtTime(2.4, now);
    vib.connect(vibGain);
    vibGain.connect(oscA.frequency);

    bodyFilter.type = 'peaking';
    bodyFilter.frequency.setValueAtTime(980, now);
    bodyFilter.Q.setValueAtTime(1.4, now);
    bodyFilter.gain.setValueAtTime(4.2, now);

    warmthFilter.type = 'lowpass';
    warmthFilter.frequency.setValueAtTime(2100, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.06, duration * 0.22));
    gain.gain.setValueAtTime(volume * 0.85, now + Math.max(0.06, duration - 0.08));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    oscA.connect(bodyFilter);
    oscB.connect(bodyFilter);
    bodyFilter.connect(warmthFilter);
    warmthFilter.connect(gain);
    gain.connect(dest);

    oscA.start(now);
    oscB.start(now);
    vib.start(now);
    oscA.stop(now + duration + 0.03);
    oscB.stop(now + duration + 0.03);
    vib.stop(now + duration + 0.03);
  }

  private playChimeNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 0.72,
    volume = 0.017
  ) {
    const osc = ctx.createOscillator();
    const bellOver = ctx.createOscillator();
    const overGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    bellOver.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    bellOver.frequency.setValueAtTime(freq * 2.0, now);

    overGain.gain.setValueAtTime(0.18, now);
    overGain.gain.exponentialRampToValueAtTime(0.01, now + Math.min(0.24, duration * 0.45));

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    bellOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(dest);

    osc.start(now);
    bellOver.start(now);
    osc.stop(now + duration + 0.03);
    bellOver.stop(now + duration + 0.03);
  }

  private playWarmStringPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 1.9,
    volume = 0.02,
    style: 'warm' | 'cello' | 'shimmer' = 'warm'
  ) {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = style === 'cello' ? 'sawtooth' : 'triangle';
    oscB.type = style === 'shimmer' ? 'triangle' : 'sine';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(style === 'shimmer' ? freq * 2.0 : freq * 1.498, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'cello' ? 520 : style === 'shimmer' ? 1120 : 740, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.24);
    gain.gain.setValueAtTime(volume * 0.85, now + Math.max(0.3, duration - 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0007, now + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.04);
    oscB.stop(now + duration + 0.04);
  }

  private playHandDrum(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    hit: 'down' | 'rim',
    pitchRange: [number, number] = [108, 46],
    volume = 0.03
  ) {
    const drum = ctx.createOscillator();
    const dGain = ctx.createGain();
    drum.type = 'sine';
    const isDown = hit === 'down';
    drum.frequency.setValueAtTime(isDown ? pitchRange[0] : pitchRange[0] * 1.52, now);
    drum.frequency.exponentialRampToValueAtTime(
      isDown ? pitchRange[1] : pitchRange[1] * 1.9,
      now + 0.1
    );
    dGain.gain.setValueAtTime(isDown ? volume : volume * 0.52, now);
    dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    drum.connect(dGain);
    dGain.connect(dest);
    drum.start(now);
    drum.stop(now + 0.16);
  }

  private playTrackStep(ctx: AudioContext, bus: AudioNode, track: MusicTrackSpec, step: number) {
    const now = ctx.currentTime;
    const bar = Math.floor(step / track.stepsPerBar) % track.chords.length;
    const beat = step % track.stepsPerBar;
    const chord = track.chords[bar];

    if (track.lutePlaySteps.includes(beat)) {
      const chordIdx = track.arpPattern[beat % track.arpPattern.length] ?? 0;
      const freq = chord[chordIdx] ?? chord[0];
      this.playLuteNote(
        ctx,
        bus,
        freq,
        now,
        beat === 0 ? (track.luteDuration ?? 0.48) * 1.25 : (track.luteDuration ?? 0.48),
        beat === 0 ? (track.luteVol ?? 0.024) * 1.15 : (track.luteVol ?? 0.024),
        track.luteBrightness ?? 1600
      );
    }

    if (beat === 0 && (track.padVol ?? 0) > 0) {
      const baseFreq = chord[0] * 0.5;
      const padFreq = baseFreq < 60 ? chord[0] : baseFreq;
      const barDurSec = (track.stepsPerBar * track.stepMs) / 1000;
      this.playWarmStringPad(
        ctx,
        bus,
        padFreq,
        now,
        Math.max(1.2, barDurSec * 0.96),
        track.padVol,
        track.padStyle ?? 'warm'
      );
    }

    if (track.fluteNotes) {
      const fNote = track.fluteNotes[step];
      if (fNote !== null && fNote !== undefined) {
        const sustained = track.fluteNotes[(step + 1) % track.length] === null;
        const stepSec = track.stepMs / 1000;
        this.playFluteNote(
          ctx,
          bus,
          fNote,
          now,
          sustained ? stepSec * 1.95 : stepSec * 0.94,
          track.fluteVol ?? 0.02
        );
      }
    }

    if (track.fiddleNotes) {
      const vNote = track.fiddleNotes[step];
      if (vNote !== null && vNote !== undefined) {
        const sustained = track.fiddleNotes[(step + 1) % track.length] === null;
        const stepSec = track.stepMs / 1000;
        this.playFiddleNote(
          ctx,
          bus,
          vNote,
          now,
          sustained ? stepSec * 1.9 : stepSec * 0.96,
          track.fiddleVol ?? 0.02
        );
      }
    }

    if (track.chimeNotes) {
      const cNote = track.chimeNotes[step];
      if (cNote !== null && cNote !== undefined) {
        this.playChimeNote(ctx, bus, cNote, now, 0.78, track.chimeVol ?? 0.015);
      }
    }

    if (track.drumPattern) {
      const hit = track.drumPattern[beat % track.drumPattern.length];
      if (hit) {
        this.playHandDrum(ctx, bus, now, hit, track.drumPitch ?? [108, 46], track.drumVol ?? 0.03);
      }
    }
  }

  private maybeTickMusic() {
    if (this.muted || !this.musicEnabled) return;
    const tracks = getPlaylistTracks(this.musicMood, this.musicRegionId);
    const key = this.getContextKey();
    const trackIdx = ((this.playlistIndices[key] ?? 0) % Math.max(1, tracks.length) + tracks.length) % Math.max(1, tracks.length);
    const track = tracks[trackIdx] ?? MUSIC_TRACKS.heartlands_meadow_hearth;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this.lastTickAtMs > 0 && nowMs - this.lastTickAtMs < track.stepMs - 14) {
      return;
    }
    this.lastTickAtMs = nowMs;

    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const bus = this.getMusicBus(ctx, track.id);

    const step = this.musicStep % track.length;
    this.playTrackStep(ctx, bus, track, step);

    this.musicStep = step + 1;
    if (this.musicStep >= track.length) {
      this.musicStep = 0;
      this.musicCycleCount += 1;
      if (tracks.length > 1 && this.musicCycleCount >= track.loopsBeforeAdvance) {
        this.musicCycleCount = 0;
        this.playlistIndices[key] = (trackIdx + 1) % tracks.length;
      }
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.12
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  swing(isDagger = false) {
    this.playTone(isDagger ? 520 : 320, isDagger ? 190 : 110, isDagger ? 0.08 : 0.13, 'triangle', 0.1);
  }

  bowRelease() {
    this.playTone(440, 140, 0.12, 'sine', 0.1);
  }

  hit(isCrit = false) {
    this.playTone(isCrit ? 280 : 180, 55, isCrit ? 0.16 : 0.1, 'sawtooth', isCrit ? 0.16 : 0.1);
  }

  parry() {
    this.playTone(880, 1320, 0.18, 'triangle', 0.16);
    setTimeout(() => this.playTone(1320, 990, 0.15, 'sine', 0.12), 45);
  }

  block() {
    this.playTone(190, 90, 0.1, 'square', 0.12);
  }

  spell(element: 'fire' | 'frost' | 'shadow' | 'holy' = 'fire') {
    const start = element === 'frost' ? 680 : element === 'holy' ? 540 : element === 'shadow' ? 240 : 380;
    const end = element === 'holy' ? 920 : 120;
    this.playTone(start, end, 0.22, 'sine', 0.12);
  }

  chopOrMine(isStone = false) {
    this.playTone(isStone ? 420 : 210, isStone ? 160 : 80, 0.09, isStone ? 'square' : 'triangle', 0.11);
  }

  build() {
    this.playTone(150, 260, 0.11, 'triangle', 0.12);
  }

  catchFish() {
    this.playTone(440, 660, 0.12, 'sine', 0.14);
    setTimeout(() => this.playTone(660, 880, 0.16, 'sine', 0.14), 90);
  }

  duskBell() {
    this.playTone(220, 196, 0.7, 'sine', 0.14);
  }

  levelUp() {
    this.playTone(392, 523, 0.15, 'triangle', 0.12);
    setTimeout(() => this.playTone(523, 659, 0.2, 'triangle', 0.12), 110);
    setTimeout(() => this.playTone(659, 784, 0.3, 'triangle', 0.14), 220);
  }

  private lastVoiceBlipMs = 0;

  voiceBlip(pitchFactor = 1.0) {
    if (this.muted) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastVoiceBlipMs < 46) return;
    this.lastVoiceBlipMs = nowMs;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const baseFreq = Math.max(170, Math.min(540, 290 * pitchFactor));
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.09, now + 0.032);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1250, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.034, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.038);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  }

  pageTurn() {
    this.playTone(340, 520, 0.055, 'sine', 0.045);
    setTimeout(() => this.playTone(460, 290, 0.045, 'triangle', 0.03), 24);
  }

  coinClink(heavy = false) {
    const start = heavy ? 1120 : 1480;
    this.playTone(start, start * 1.18, 0.075, 'triangle', 0.085);
    setTimeout(() => this.playTone(start * 1.38, start * 1.5, 0.095, 'sine', 0.065), 42);
  }

  waxStamp() {
    this.playTone(170, 82, 0.12, 'triangle', 0.11);
    setTimeout(() => this.playTone(540, 740, 0.15, 'sine', 0.065), 35);
  }
}

export const sfx = new SoundFX();

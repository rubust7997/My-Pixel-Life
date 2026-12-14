import { CharacterGender, RaceId, WorldNPC } from '../types/game';
import { NpcVoiceArchetype } from './npcProfiles';
import { getVoicePitchForSpeaker } from './merchantDialogue';

import {
  AtlasClipName,
  IntroNarratorSceneId,
  OFFLINE_INTRO_NARRATOR_TIMINGS,
  OFFLINE_VOICE_ATLAS_TIMINGS,
  OfflineAnimeCastId,
} from './voiceAtlasManifest';

export type { AtlasClipName, IntroNarratorSceneId, OfflineAnimeCastId };
export type GeminiPrebuiltVoice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type VoiceMode = 'offline' | 'auto' | 'browser' | 'gemini' | 'off';

export interface OfflineAnimeCastMeta {
  id: OfflineAnimeCastId;
  name: string;
  gender: CharacterGender;
  role: string;
}

export const OFFLINE_ANIME_CAST_META: Record<OfflineAnimeCastId, OfflineAnimeCastMeta> = {
  heroine_sweet: {
    id: 'heroine_sweet',
    name: 'Airi (Sweet Heroine)',
    gender: 'female',
    role: 'Gentle maidens, elves & healers',
  },
  lady_noble: {
    id: 'lady_noble',
    name: 'Selene (Noble Alto)',
    gender: 'female',
    role: 'Guildmasters, scholars & noblewomen',
  },
  rogue_spunky: {
    id: 'rogue_spunky',
    name: 'Kira (Spirited Rogue)',
    gender: 'female',
    role: 'Barmaids, archers & lively townswomen',
  },
  crone_mystic: {
    id: 'crone_mystic',
    name: 'Vespera (Mystic Elder)',
    gender: 'female',
    role: 'Apothecaries, elders & undead mystics',
  },
  slime_sprite: {
    id: 'slime_sprite',
    name: 'Lumi (Aqua Sprite)',
    gender: 'female',
    role: 'Slime shamans & ethereal spirits',
  },
  hero_youth: {
    id: 'hero_youth',
    name: 'Ren (Young Protagonist)',
    gender: 'male',
    role: 'Knights, young smiths & rangers',
  },
  sage_scholar: {
    id: 'sage_scholar',
    name: 'Alden (Warm Baritone)',
    gender: 'male',
    role: 'Chronicle Narrator, elders & scholars',
  },
  warrior_gruff: {
    id: 'warrior_gruff',
    name: 'Garrick (Gruff Veteran)',
    gender: 'male',
    role: 'Dwarven smiths, guards & captains',
  },
  trickster_imp: {
    id: 'trickster_imp',
    name: 'Pip (Cheeky Imp)',
    gender: 'male',
    role: 'Goblin traders & kobold tinkers',
  },
  beast_titan: {
    id: 'beast_titan',
    name: 'Volk (Titan Bass)',
    gender: 'male',
    role: 'Aurelion patron & orc warriors',
  },
};

export const OFFLINE_ANIME_CAST_LIST: OfflineAnimeCastMeta[] = Object.values(OFFLINE_ANIME_CAST_META);

export interface VoiceCastingProfile {
  voiceName: GeminiPrebuiltVoice;
  animeCast: OfflineAnimeCastId;
  animeCastLabel: string;
  samplePitchOffset: number;
  style: string;
  browserPitch: number;
  browserRate: number;
  gender: CharacterGender;
  label: string;
}

export interface VoicePlaybackState {
  mode: VoiceMode;
  speaking: boolean;
  loading: boolean;
  activeEngine: 'offline' | 'gemini' | 'browser' | 'none';
  activeCastId: OfflineAnimeCastId | null;
  error: string | null;
  serverConfigured: boolean | null;
}

const VOICE_MODE_STORAGE_KEY = 'my_pixel_life_voice_mode_v2';

const FEMALE_BROWSER_HINTS = [
  'female',
  'woman',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'zira',
  'aria',
  'jenny',
  'sonia',
  'libby',
  'serena',
  'kate',
  'susan',
  'allison',
  'ava',
  'emma',
  'google uk english female',
  'google us english',
];

const MALE_BROWSER_HINTS = [
  'male',
  'man',
  'daniel',
  'alex',
  'david',
  'mark',
  'george',
  'ryan',
  'arthur',
  'oliver',
  'fred',
  'thomas',
  'aaron',
  'guy',
  'google uk english male',
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function extractSpokenDialogue(rawText: string): string {
  if (!rawText) return '';
  let text = rawText
    // Strip stage directions such as *smiles warmly* or *bows low*
    .replace(/\*[^*]{1,140}\*/g, ' ')
    // Strip bracketed system/fluency notes like [Common 18% — Need 25% to introduce yourself]
    .replace(/\[[^\]]{1,120}\]/g, ' ')
    // Normalize em-dashes and spacing for crisp speech phrasing
    .replace(/[—–]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length > 520) {
    const cut = text.slice(0, 520);
    const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    text = lastStop > 180 ? cut.slice(0, lastStop + 1) : `${cut.trim()}...`;
  }
  return text;
}

function moodToStyleModifier(mood?: string | null): string {
  switch ((mood ?? '').toLowerCase()) {
    case 'angry':
    case 'fierce':
    case 'hostile':
      return 'firm, intense, and guarded';
    case 'flustered':
    case 'shy':
      return 'shy, slightly hesitant, and warmly flustered';
    case 'flirty':
    case 'romantic':
    case 'intimate':
      return 'playful, tender, and affectionate';
    case 'warm':
    case 'welcoming':
    case 'happy':
      return 'cordial, cheerful, and welcoming';
    case 'sad':
    case 'somber':
      return 'quiet, wistful, and sorrowful';
    case 'awestruck':
      return 'reverent and amazed';
    case 'wary':
      return 'cautious and measured';
    default:
      return 'natural and conversational';
  }
}

export function resolveNpcVoiceCasting(opts: {
  speakerName: string;
  gender?: CharacterGender;
  race?: RaceId;
  occupation?: WorldNPC['occupation'];
  voiceArchetype?: NpcVoiceArchetype;
  isPatron?: boolean;
  isNarrator?: boolean;
  mood?: string | null;
}): VoiceCastingProfile {
  const gender: CharacterGender = opts.gender === 'female' ? 'female' : 'male';
  const race = opts.race ?? 'human';
  const arch = opts.voiceArchetype;
  const occ = opts.occupation;
  const moodTag = moodToStyleModifier(opts.mood);
  const h = hashString(opts.speakerName || 'Speaker');
  const speakerPitchFine = 0.99 + ((h % 5) / 4) * 0.02;

  const pitchBase = getVoicePitchForSpeaker({
    speakerName: opts.speakerName,
    gender,
    race,
    occupation: occ,
    isPatron: opts.isPatron,
  });

  if (opts.isNarrator) {
    return {
      voiceName: 'Charon',
      animeCast: 'sage_scholar',
      animeCastLabel: OFFLINE_ANIME_CAST_META.sage_scholar.name,
      samplePitchOffset: 0.94,
      style: `Evocative medieval fantasy story narrator, calm and dramatic, ${moodTag}`,
      browserPitch: 0.9,
      browserRate: 0.94,
      gender: 'male',
      label: 'Chronicle Narrator',
    };
  }

  if (opts.isPatron) {
    return {
      voiceName: 'Charon',
      animeCast: 'beast_titan',
      animeCastLabel: OFFLINE_ANIME_CAST_META.beast_titan.name,
      samplePitchOffset: 0.98,
      style: `Resonant, timeless immortal fire patron speaking with solemn majesty, ${moodTag}`,
      browserPitch: 0.78,
      browserRate: 0.91,
      gender: 'male',
      label: 'Aurelion',
    };
  }

  let voiceName: GeminiPrebuiltVoice = 'Kore';
  let animeCast: OfflineAnimeCastId = gender === 'female' ? 'heroine_sweet' : 'hero_youth';
  let personaStyle = 'Medieval fantasy townsfolk speaking clearly';
  let browserRate = 0.98;

  if (gender === 'female') {
    if (race === 'slime') {
      voiceName = 'Zephyr';
      animeCast = 'slime_sprite';
      personaStyle = 'Shimmering aquatic sprite speaking with musical warmth';
      browserRate = 1.01;
    } else if (race === 'skeleton' || arch === 'mystic_grim' || occ === 'elder' || occ === 'doctor') {
      voiceName = 'Kore';
      animeCast = race === 'skeleton' || occ === 'elder' || arch === 'mystic_grim' ? 'crone_mystic' : 'lady_noble';
      personaStyle = 'Poised, thoughtful fantasy sage or healer with steady calm';
      browserRate = 0.93;
    } else if (race === 'goblin' || arch === 'witty_rogue' || arch === 'boisterous_merry' || occ === 'tavernkeeper') {
      voiceName = h % 3 === 0 ? 'Puck' : 'Zephyr';
      animeCast = 'rogue_spunky';
      personaStyle = 'Spirited, clever medieval woman with lively cadence';
      browserRate = 1.03;
    } else if (arch === 'shy_dreamer' || race === 'elf' || occ === 'beekeeper') {
      voiceName = 'Zephyr';
      animeCast = 'heroine_sweet';
      personaStyle = 'Gentle, expressive young woman in a medieval fantasy town, soft timbre';
      browserRate = 0.96;
    } else {
      voiceName = h % 2 === 0 ? 'Kore' : 'Zephyr';
      animeCast = h % 2 === 0 ? 'lady_noble' : 'heroine_sweet';
      personaStyle = 'Warm, grounded medieval craftswoman or merchant';
      browserRate = 0.98;
    }
  } else {
    if (race === 'orc' || race === 'bear') {
      voiceName = 'Fenrir';
      animeCast = 'beast_titan';
      personaStyle = 'Deep, proud warrior of the frontier warrens';
      browserRate = 0.91;
    } else if (race === 'goblin' || race === 'kobold') {
      voiceName = 'Puck';
      animeCast = 'trickster_imp';
      personaStyle = 'Quick-talking, cheeky frontier trader with sharp wit';
      browserRate = 1.06;
    } else if (
      arch === 'gruff_veteran' ||
      arch === 'stoic_warden' ||
      race === 'dwarf' ||
      occ === 'blacksmith' ||
      occ === 'guard'
    ) {
      voiceName = 'Fenrir';
      animeCast = 'warrior_gruff';
      personaStyle =
        race === 'dwarf'
          ? 'Stout, gruff dwarven veteran with earthy gravitas'
          : 'Seasoned, gravelly medieval frontier defender';
      browserRate = 0.93;
    } else if (arch === 'scholarly_sage' || arch === 'mystic_grim' || occ === 'elder' || occ === 'doctor' || occ === 'scholar') {
      voiceName = 'Charon';
      animeCast = 'sage_scholar';
      personaStyle = 'Articulate, measured medieval scholar or village elder';
      browserRate = 0.92;
    } else if (arch === 'witty_rogue' || arch === 'boisterous_merry' || occ === 'merchant' || occ === 'tavernkeeper') {
      voiceName = 'Puck';
      animeCast = 'hero_youth';
      personaStyle = 'Lively, personable fantasy traveler or merchant';
      browserRate = 1.04;
    } else {
      voiceName = h % 2 === 0 ? 'Charon' : 'Fenrir';
      animeCast = h % 2 === 0 ? 'hero_youth' : 'sage_scholar';
      personaStyle = 'Earnest medieval villager with clear, natural pacing';
      browserRate = 0.97;
    }
  }

  return {
    voiceName,
    animeCast,
    animeCastLabel: OFFLINE_ANIME_CAST_META[animeCast].name,
    samplePitchOffset: Number(speakerPitchFine.toFixed(3)),
    style: `${personaStyle}, ${moodTag}`,
    browserPitch: Math.max(0.86, Math.min(1.14, Number(pitchBase.toFixed(2)))),
    browserRate,
    gender,
    label: OFFLINE_ANIME_CAST_META[animeCast].name,
  };
}

function getBaseAssetUrl(path: string): string {
  const clean = path.replace(/^\/+/, '');
  try {
    const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } })?.env;
    const base = metaEnv?.BASE_URL || '/';
    return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
  } catch {
    return `/${clean}`;
  }
}

function readStoredVoiceMode(): VoiceMode {
  if (typeof window === 'undefined') return 'offline';
  try {
    const raw = window.localStorage.getItem(VOICE_MODE_STORAGE_KEY);
    if (raw === 'offline' || raw === 'auto' || raw === 'gemini' || raw === 'browser' || raw === 'off') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'offline';
}

function pickBrowserVoice(gender: CharacterGender, seedName: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all || all.length === 0) return null;
  const english = all.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = english.length > 0 ? english : all;
  const hints = gender === 'female' ? FEMALE_BROWSER_HINTS : MALE_BROWSER_HINTS;
  const matched = pool.filter((v) => {
    const low = v.name.toLowerCase();
    return hints.some((h) => low.includes(h));
  });
  const candidates = matched.length > 0 ? matched : pool;
  return candidates[hashString(seedName) % candidates.length] ?? null;
}

function selectPrimaryCue(spokenText: string, mood?: string | null, seed = 0): AtlasClipName {
  const m = (mood ?? '').toLowerCase();
  if (m === 'angry' || m === 'fierce' || m === 'hostile') return 'angry';
  if (m === 'flustered' || m === 'shy') return 'shy';
  if (m === 'sad' || m === 'somber') return 'sad';
  if (/^(hmph|tch|grr|enough|back off|beware|quiet|hold it|stand back)/i.test(spokenText)) return 'angry';
  if (/^(ha+|heh+|fufu|ah-ha|brilliant|splendid|excellent|hurrah)/i.test(spokenText)) {
    return 'laugh';
  }
  if (/^(welcome|greetings|hail|good day|well met|hello|hey)/i.test(spokenText)) {
    return 'greet';
  }
  if (/^(yes|aye|deal|very well|understood|agreed|of course|right away|consider it|leave it)/i.test(spokenText)) {
    return 'ack';
  }
  if (m === 'happy' || m === 'flirty' || m === 'romantic' || m === 'intimate') {
    return seed % 2 === 0 ? 'laugh' : 'warm';
  }
  if (m === 'warm' || m === 'welcoming') return 'warm';
  if (m === 'awestruck' || /\?$/.test(spokenText)) return 'question';
  const cycle: AtlasClipName[] = ['greet', 'warm', 'ack'];
  return cycle[seed % cycle.length];
}

class VoiceActingManager {
  private state: VoicePlaybackState = {
    mode: readStoredVoiceMode(),
    speaking: false,
    loading: false,
    activeEngine: 'none',
    activeCastId: null,
    error: null,
    serverConfigured: null,
  };

  private listeners = new Set<(state: VoicePlaybackState) => void>();
  private audioCache = new Map<string, string>();
  private decodedAtlasCache = new Map<string, AudioBuffer>();
  private inflightAtlasDecodes = new Map<string, Promise<AudioBuffer | null>>();
  private webAudioCtx: AudioContext | null = null;
  private activeOfflineNodes: AudioBufferSourceNode[] = [];
  private offlineEndTimer: number | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentAbort: AbortController | null = null;
  private statusChecked = false;
  private playSeq = 0;

  getState(): VoicePlaybackState {
    return { ...this.state };
  }

  subscribe(listener: (state: VoicePlaybackState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(patch: Partial<VoicePlaybackState>) {
    this.state = { ...this.state, ...patch };
    const snap = this.getState();
    for (const fn of this.listeners) fn(snap);
  }

  private ensureWebAudioCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.webAudioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.webAudioCtx = new AC();
      }
    }
    if (this.webAudioCtx && this.webAudioCtx.state === 'suspended') {
      this.webAudioCtx.resume().catch(() => {});
    }
    return this.webAudioCtx;
  }

  private async loadAtlasBuffer(assetKey: string, relativePath: string): Promise<AudioBuffer | null> {
    const cached = this.decodedAtlasCache.get(assetKey);
    if (cached) return cached;
    const inflight = this.inflightAtlasDecodes.get(assetKey);
    if (inflight) return inflight;

    const task = (async () => {
      const ctx = this.ensureWebAudioCtx();
      if (!ctx || typeof fetch !== 'function') return null;
      try {
        const url = getBaseAssetUrl(relativePath);
        const resp = await fetch(url);
        if (!resp.ok) return null;
        const arr = await resp.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.decodedAtlasCache.set(assetKey, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inflightAtlasDecodes.delete(assetKey);
      }
    })();

    this.inflightAtlasDecodes.set(assetKey, task);
    return task;
  }

  setMode(mode: VoiceMode) {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(VOICE_MODE_STORAGE_KEY, mode);
      }
    } catch {
      // ignore
    }
    if (mode === 'off') {
      this.stop();
    }
    this.emit({ mode, error: null });
  }

  isVoiceEnabled(): boolean {
    return this.state.mode !== 'off';
  }

  async checkServerStatus(): Promise<boolean> {
    if (this.statusChecked && this.state.serverConfigured !== null) {
      return this.state.serverConfigured;
    }
    if (typeof fetch !== 'function') return false;
    try {
      const resp = await fetch('/api/tts/status');
      if (!resp.ok) {
        this.statusChecked = true;
        this.emit({ serverConfigured: false });
        return false;
      }
      const json = (await resp.json()) as { configured?: boolean };
      const configured = Boolean(json.configured);
      this.statusChecked = true;
      this.emit({ serverConfigured: configured });
      return configured;
    } catch {
      this.statusChecked = true;
      this.emit({ serverConfigured: false });
      return false;
    }
  }

  stop() {
    this.playSeq += 1;
    if (this.offlineEndTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.offlineEndTimer);
      this.offlineEndTimer = null;
    }
    for (const node of this.activeOfflineNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    this.activeOfflineNodes = [];

    if (this.currentAbort) {
      this.currentAbort.abort();
      this.currentAbort = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.src = '';
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.emit({ speaking: false, loading: false, activeEngine: 'none', activeCastId: null });
  }

  private async playWithOfflineAnimeBank(
    spokenText: string,
    casting: VoiceCastingProfile,
    speakerName: string,
    mood: string | null | undefined,
    seq: number,
    options?: { customClips?: AtlasClipName[]; introSceneId?: IntroNarratorSceneId }
  ): Promise<void> {
    const ctx = this.ensureWebAudioCtx();
    if (!ctx) {
      this.speakWithBrowser(spokenText, casting, speakerName, seq, null);
      return;
    }

    this.emit({
      loading: true,
      speaking: false,
      activeEngine: 'offline',
      activeCastId: casting.animeCast,
      error: null,
    });

    const introSceneId = options?.introSceneId;
    const buf = introSceneId
      ? await this.loadAtlasBuffer('intro_narrator', 'assets/voices/intro_narrator.mp3')
      : await this.loadAtlasBuffer(casting.animeCast, `assets/voices/voice_${casting.animeCast}.mp3`);
    if (this.playSeq !== seq) return;

    if (!buf) {
      // Fallback cleanly to device speech only if offline asset couldn't decode
      this.speakWithBrowser(spokenText, casting, speakerName, seq, null);
      return;
    }

    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    if (this.playSeq !== seq) return;

    const lineHash = hashString(`${speakerName}::${spokenText}`);
    const now = ctx.currentTime + 0.02;
    let cursor = now;

    const scheduleTiming = (
      timing: { offset: number; dur: number },
      playbackRate: number,
      gainPeak: number
    ) => {
      const dur = timing.dur;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.setValueAtTime(playbackRate, cursor);

      const g = ctx.createGain();
      const atk = Math.min(0.015, dur * 0.12);
      const rel = Math.min(0.035, dur * 0.16);
      g.gain.setValueAtTime(0.0001, cursor);
      g.gain.linearRampToValueAtTime(gainPeak, cursor + atk);
      g.gain.setValueAtTime(gainPeak, Math.max(cursor + atk, cursor + dur - rel));
      g.gain.exponentialRampToValueAtTime(0.0001, cursor + dur);

      src.connect(g);
      g.connect(ctx.destination);
      src.start(cursor, timing.offset, dur);
      src.stop(cursor + dur / playbackRate + 0.03);
      this.activeOfflineNodes.push(src);

      return dur / playbackRate;
    };

    if (introSceneId) {
      const timing = OFFLINE_INTRO_NARRATOR_TIMINGS[introSceneId];
      const playedDur = scheduleTiming(timing, 1.0, 0.92);
      cursor += playedDur;
    } else if (options?.customClips && options.customClips.length > 0) {
      const castTimings = OFFLINE_VOICE_ATLAS_TIMINGS[casting.animeCast];
      for (const clip of options.customClips) {
        const playedDur = scheduleTiming(castTimings[clip], 1.0, 0.90);
        cursor += playedDur + 0.14;
      }
    } else {
      const castTimings = OFFLINE_VOICE_ATLAS_TIMINGS[casting.animeCast];
      const primaryCue = selectPrimaryCue(spokenText, mood, lineHash);
      const playedDur = scheduleTiming(castTimings[primaryCue], 1.0, 0.90);
      cursor += playedDur;
    }

    const totalMs = Math.max(300, Math.round((cursor - ctx.currentTime) * 1000) + 40);
    this.emit({
      loading: false,
      speaking: true,
      activeEngine: 'offline',
      activeCastId: casting.animeCast,
      error: null,
    });

    if (typeof window !== 'undefined') {
      this.offlineEndTimer = window.setTimeout(() => {
        if (this.playSeq !== seq) return;
        this.activeOfflineNodes = [];
        this.offlineEndTimer = null;
        this.emit({
          loading: false,
          speaking: false,
          activeEngine: 'none',
          activeCastId: null,
        });
      }, totalMs);
    }
  }

  async previewAnimeCast(castId: OfflineAnimeCastId): Promise<void> {
    if (this.state.mode === 'off') {
      this.setMode('offline');
    }
    this.stop();
    const seq = this.playSeq;
    const meta = OFFLINE_ANIME_CAST_META[castId];
    const casting: VoiceCastingProfile = {
      voiceName: meta.gender === 'female' ? 'Zephyr' : 'Charon',
      animeCast: castId,
      animeCastLabel: meta.name,
      samplePitchOffset: 1.0,
      style: meta.role,
      browserPitch: meta.gender === 'female' ? 1.15 : 0.92,
      browserRate: 1.0,
      gender: meta.gender,
      label: meta.name,
    };
    await this.playWithOfflineAnimeBank(
      'Sample audition line',
      casting,
      meta.name,
      'warm',
      seq,
      { customClips: ['greet', 'warm'] }
    );
  }

  private speakWithBrowser(
    spokenText: string,
    casting: VoiceCastingProfile,
    speakerName: string,
    seq: number,
    statusNote: string | null = null
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({
        speaking: false,
        loading: false,
        activeEngine: 'none',
        activeCastId: null,
        error: statusNote ?? 'Device speech synthesis is unavailable here — switch to Offline Anime voices.',
      });
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(spokenText);
      const picked = pickBrowserVoice(casting.gender, speakerName);
      if (picked) utt.voice = picked;
      utt.pitch = casting.browserPitch;
      utt.rate = casting.browserRate;
      utt.volume = 0.92;
      utt.onstart = () => {
        if (this.playSeq !== seq) return;
        this.emit({
          speaking: true,
          loading: false,
          activeEngine: 'browser',
          activeCastId: null,
          error: statusNote,
        });
      };
      utt.onend = () => {
        if (this.playSeq !== seq) return;
        this.emit({ speaking: false, loading: false, activeEngine: 'none', activeCastId: null });
      };
      utt.onerror = () => {
        if (this.playSeq !== seq) return;
        this.emit({ speaking: false, loading: false, activeEngine: 'none', activeCastId: null });
      };
      this.emit({
        speaking: true,
        loading: false,
        activeEngine: 'browser',
        activeCastId: null,
        error: statusNote,
      });
      window.speechSynthesis.speak(utt);
    } catch {
      this.emit({
        speaking: false,
        loading: false,
        activeEngine: 'none',
        activeCastId: null,
        error: statusNote ?? 'Unable to play device speech.',
      });
    }
  }

  private async speakAnimeTtsLine(
    spokenText: string,
    casting: VoiceCastingProfile,
    speakerName: string,
    mood: string | null | undefined,
    seq: number,
    introSceneId?: IntroNarratorSceneId
  ): Promise<void> {
    const pitchDeltaPct = Math.round((casting.samplePitchOffset - 1.0) * 120);
    const cacheKey = `neural_v2::${casting.animeCast}::${pitchDeltaPct}::${mood ?? ''}::${spokenText}`;
    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      await this.playDataUrl(cachedUrl, seq, 'offline', casting.animeCast);
      return;
    }

    const fallbackOffline = async () => {
      if (this.playSeq !== seq) return;
      const hasBrowserVoices =
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        window.speechSynthesis.getVoices().length > 0;
      if (hasBrowserVoices) {
        this.speakWithBrowser(spokenText, casting, speakerName, seq, null);
        return;
      }
      await this.playWithOfflineAnimeBank(spokenText, casting, speakerName, mood, seq, {
        introSceneId,
      });
    };

    if (typeof fetch !== 'function') {
      await fallbackOffline();
      return;
    }

    const ac = new AbortController();
    this.currentAbort = ac;
    this.emit({
      loading: true,
      speaking: false,
      activeEngine: 'offline',
      activeCastId: casting.animeCast,
      error: null,
    });

    try {
      const resp = await fetch('/api/tts/neural', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          animeCast: casting.animeCast,
          pitchDeltaPct,
          mood: mood ?? '',
        }),
        signal: ac.signal,
      });

      if (this.playSeq !== seq) return;
      if (!resp.ok) {
        await fallbackOffline();
        return;
      }

      const payload = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (this.playSeq !== seq) return;
      if (!payload.audioBase64) {
        await fallbackOffline();
        return;
      }

      const dataUrl = `data:${payload.mimeType || 'audio/mpeg'};base64,${payload.audioBase64}`;
      if (this.audioCache.size >= 120) {
        const oldest = this.audioCache.keys().next().value;
        if (oldest) this.audioCache.delete(oldest);
      }
      this.audioCache.set(cacheKey, dataUrl);
      await this.playDataUrl(dataUrl, seq, 'offline', casting.animeCast);
    } catch {
      if (ac.signal.aborted || this.playSeq !== seq) return;
      await fallbackOffline();
    }
  }

  async speakLine(opts: {
    text: string;
    speakerName: string;
    gender?: CharacterGender;
    race?: RaceId;
    occupation?: WorldNPC['occupation'];
    voiceArchetype?: NpcVoiceArchetype;
    isPatron?: boolean;
    isNarrator?: boolean;
    introSceneId?: IntroNarratorSceneId;
    mood?: string | null;
    muted?: boolean;
  }): Promise<void> {
    if (opts.muted || this.state.mode === 'off') return;

    const spokenText = extractSpokenDialogue(opts.text);
    if (!spokenText) return;

    this.stop();
    const seq = this.playSeq;
    const casting = resolveNpcVoiceCasting(opts);

    if (this.state.mode === 'offline') {
      await this.speakAnimeTtsLine(spokenText, casting, opts.speakerName, opts.mood, seq, opts.introSceneId);
      return;
    }

    if (this.state.mode === 'browser') {
      this.speakWithBrowser(spokenText, casting, opts.speakerName, seq, null);
      return;
    }

    const cacheKey = `${casting.voiceName}::${casting.style}::${spokenText}`;
    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      await this.playDataUrl(cachedUrl, seq, 'gemini', null);
      return;
    }

    if (this.state.mode === 'auto') {
      const configured = await this.checkServerStatus();
      if (this.playSeq !== seq) return;
      if (!configured) {
        await this.speakAnimeTtsLine(spokenText, casting, opts.speakerName, opts.mood, seq, opts.introSceneId);
        return;
      }
    }

    const ac = new AbortController();
    this.currentAbort = ac;
    this.emit({ loading: true, speaking: false, error: null });

    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          voiceName: casting.voiceName,
          style: casting.style,
        }),
        signal: ac.signal,
      });

      if (this.playSeq !== seq) return;

      if (!resp.ok) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string; code?: string };
        const msg = errBody.error || `Voice synthesis failed (${resp.status})`;
        if (errBody.code === 'MISSING_API_KEY') {
          this.statusChecked = true;
          this.emit({ serverConfigured: false });
        }
        if (this.state.mode === 'auto') {
          await this.speakAnimeTtsLine(spokenText, casting, opts.speakerName, opts.mood, seq, opts.introSceneId);
          return;
        }
        this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null, error: msg });
        return;
      }

      const payload = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (this.playSeq !== seq) return;
      if (!payload.audioBase64) {
        const msg = 'Voice service returned empty audio.';
        if (this.state.mode === 'auto') {
          await this.speakAnimeTtsLine(spokenText, casting, opts.speakerName, opts.mood, seq, opts.introSceneId);
          return;
        }
        this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null, error: msg });
        return;
      }

      const dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
      if (this.audioCache.size >= 120) {
        const oldest = this.audioCache.keys().next().value;
        if (oldest) this.audioCache.delete(oldest);
      }
      this.audioCache.set(cacheKey, dataUrl);
      await this.playDataUrl(dataUrl, seq, 'gemini', null);
    } catch (err: unknown) {
      if (ac.signal.aborted || this.playSeq !== seq) return;
      const msg = err instanceof Error ? err.message : 'Unable to reach optional Studio AI voice service.';
      if (this.state.mode === 'auto') {
        await this.speakAnimeTtsLine(spokenText, casting, opts.speakerName, opts.mood, seq, opts.introSceneId);
      } else {
        this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null, error: msg });
      }
    }
  }

  private async playDataUrl(
    dataUrl: string,
    seq: number,
    engine: 'offline' | 'gemini' = 'gemini',
    castId: OfflineAnimeCastId | null = null
  ): Promise<void> {
    if (typeof Audio === 'undefined') {
      this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null });
      return;
    }
    const audio = new Audio(dataUrl);
    this.currentAudio = audio;
    audio.volume = 0.94;
    audio.onplaying = () => {
      if (this.playSeq !== seq) return;
      this.emit({ loading: false, speaking: true, activeEngine: engine, activeCastId: castId, error: null });
    };
    audio.onended = () => {
      if (this.playSeq !== seq) return;
      this.currentAudio = null;
      this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null });
    };
    audio.onerror = () => {
      if (this.playSeq !== seq) return;
      this.currentAudio = null;
      this.emit({
        loading: false,
        speaking: false,
        activeEngine: 'none',
        activeCastId: null,
        error: 'Audio playback error for generated voice.',
      });
    };
    try {
      await audio.play();
      if (this.playSeq !== seq) {
        audio.pause();
        return;
      }
      this.emit({ loading: false, speaking: true, activeEngine: engine, activeCastId: castId, error: null });
    } catch {
      if (this.playSeq !== seq) return;
      // Fallback: decode & play through WebAudioContext if HTMLAudioElement is autoplay-restricted
      try {
        const ctx = this.ensureWebAudioCtx();
        if (ctx && typeof fetch === 'function') {
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const resp = await fetch(dataUrl);
          const arr = await resp.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr);
          if (this.playSeq !== seq) return;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const g = ctx.createGain();
          g.gain.value = 0.94;
          src.connect(g);
          g.connect(ctx.destination);
          this.activeOfflineNodes.push(src);
          src.onended = () => {
            if (this.playSeq !== seq) return;
            this.activeOfflineNodes = [];
            this.emit({ loading: false, speaking: false, activeEngine: 'none', activeCastId: null });
          };
          src.start();
          this.emit({ loading: false, speaking: true, activeEngine: engine, activeCastId: castId, error: null });
          return;
        }
      } catch {
        // Ignore WebAudio decode fallback failure
      }
      this.emit({
        loading: false,
        speaking: false,
        activeEngine: 'none',
        activeCastId: null,
        error: 'Click Speak to play voice audio.',
      });
    }
  }
}

export const voiceActing = new VoiceActingManager();

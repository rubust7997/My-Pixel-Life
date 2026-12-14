import { CharacterGender, RaceId, WorldNPC } from '../types/game';
import { NpcVoiceArchetype } from './npcProfiles';
import { getVoicePitchForSpeaker } from './merchantDialogue';

export type GeminiPrebuiltVoice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
export type VoiceMode = 'auto' | 'gemini' | 'browser' | 'off';

export interface VoiceCastingProfile {
  voiceName: GeminiPrebuiltVoice;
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
  activeEngine: 'gemini' | 'browser' | 'none';
  error: string | null;
  serverConfigured: boolean | null;
}

const VOICE_MODE_STORAGE_KEY = 'my_pixel_life_voice_mode_v1';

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
      style: `Resonant, timeless immortal fire patron speaking with solemn majesty, ${moodTag}`,
      browserPitch: 0.78,
      browserRate: 0.91,
      gender: 'male',
      label: 'Aurelion (Charon)',
    };
  }

  let voiceName: GeminiPrebuiltVoice = 'Kore';
  let personaStyle = 'Medieval fantasy townsfolk speaking clearly';
  let browserRate = 0.98;

  if (gender === 'female') {
    if (arch === 'shy_dreamer' || race === 'elf' || occ === 'beekeeper') {
      voiceName = 'Zephyr';
      personaStyle = 'Gentle, expressive young woman in a medieval fantasy town, soft timbre';
      browserRate = 0.96;
    } else if (arch === 'witty_rogue' || arch === 'boisterous_merry' || occ === 'tavernkeeper') {
      voiceName = h % 3 === 0 ? 'Puck' : 'Zephyr';
      personaStyle = 'Spirited, clever medieval woman with lively cadence';
      browserRate = 1.03;
    } else if (arch === 'mystic_grim' || occ === 'elder' || occ === 'doctor' || occ === 'scholar') {
      voiceName = 'Kore';
      personaStyle = 'Poised, thoughtful fantasy sage or healer with steady calm';
      browserRate = 0.93;
    } else {
      voiceName = h % 2 === 0 ? 'Kore' : 'Zephyr';
      personaStyle = 'Warm, grounded medieval craftswoman or merchant';
      browserRate = 0.98;
    }
  } else {
    if (
      arch === 'gruff_veteran' ||
      arch === 'stoic_warden' ||
      race === 'dwarf' ||
      race === 'orc' ||
      race === 'bear' ||
      occ === 'blacksmith' ||
      occ === 'guard'
    ) {
      voiceName = 'Fenrir';
      personaStyle =
        race === 'dwarf'
          ? 'Stout, gruff dwarven veteran with earthy gravitas'
          : race === 'orc'
            ? 'Deep, proud warrior of the frontier warrens'
            : 'Seasoned, gravelly medieval frontier defender';
      browserRate = 0.93;
    } else if (arch === 'witty_rogue' || arch === 'boisterous_merry' || race === 'goblin' || occ === 'merchant' || occ === 'tavernkeeper') {
      voiceName = 'Puck';
      personaStyle =
        race === 'goblin'
          ? 'Quick-talking, cheeky goblin trader with sharp wit'
          : 'Lively, personable fantasy traveler or merchant';
      browserRate = 1.04;
    } else if (arch === 'scholarly_sage' || arch === 'mystic_grim' || occ === 'elder' || occ === 'doctor' || occ === 'scholar') {
      voiceName = 'Charon';
      personaStyle = 'Articulate, measured medieval scholar or village elder';
      browserRate = 0.92;
    } else {
      voiceName = h % 2 === 0 ? 'Charon' : 'Fenrir';
      personaStyle = 'Earnest medieval villager with clear, natural pacing';
      browserRate = 0.97;
    }
  }

  return {
    voiceName,
    style: `${personaStyle}, ${moodTag}`,
    browserPitch: Math.max(0.68, Math.min(1.42, Number(pitchBase.toFixed(2)))),
    browserRate,
    gender,
    label: `${voiceName} (${gender === 'female' ? 'F' : 'M'})`,
  };
}

function readStoredVoiceMode(): VoiceMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(VOICE_MODE_STORAGE_KEY);
    if (raw === 'auto' || raw === 'gemini' || raw === 'browser' || raw === 'off') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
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

class VoiceActingManager {
  private state: VoicePlaybackState = {
    mode: readStoredVoiceMode(),
    speaking: false,
    loading: false,
    activeEngine: 'none',
    error: null,
    serverConfigured: null,
  };

  private listeners = new Set<(state: VoicePlaybackState) => void>();
  private audioCache = new Map<string, string>();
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
    this.emit({ speaking: false, loading: false, activeEngine: 'none' });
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
        error: statusNote ?? 'Browser speech synthesis is unavailable in this runtime.',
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
          error: statusNote,
        });
      };
      utt.onend = () => {
        if (this.playSeq !== seq) return;
        this.emit({ speaking: false, loading: false, activeEngine: 'none' });
      };
      utt.onerror = () => {
        if (this.playSeq !== seq) return;
        this.emit({ speaking: false, loading: false, activeEngine: 'none' });
      };
      this.emit({
        speaking: true,
        loading: false,
        activeEngine: 'browser',
        error: statusNote,
      });
      window.speechSynthesis.speak(utt);
    } catch {
      this.emit({
        speaking: false,
        loading: false,
        activeEngine: 'none',
        error: statusNote ?? 'Unable to play browser voice.',
      });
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
    mood?: string | null;
    muted?: boolean;
  }): Promise<void> {
    if (opts.muted || this.state.mode === 'off') return;

    const spokenText = extractSpokenDialogue(opts.text);
    if (!spokenText) return;

    this.stop();
    const seq = this.playSeq;
    const casting = resolveNpcVoiceCasting(opts);

    if (this.state.mode === 'browser') {
      this.speakWithBrowser(spokenText, casting, opts.speakerName, seq, null);
      return;
    }

    const cacheKey = `${casting.voiceName}::${casting.style}::${spokenText}`;
    const cachedUrl = this.audioCache.get(cacheKey);
    if (cachedUrl) {
      await this.playDataUrl(cachedUrl, seq);
      return;
    }

    if (this.state.mode === 'auto') {
      const configured = await this.checkServerStatus();
      if (this.playSeq !== seq) return;
      if (!configured) {
        this.speakWithBrowser(
          spokenText,
          casting,
          opts.speakerName,
          seq,
          'Using browser voice (set GEMINI_API_KEY in Settings > Secrets for Studio AI voices)'
        );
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
          this.speakWithBrowser(spokenText, casting, opts.speakerName, seq, msg);
          return;
        }
        this.emit({ loading: false, speaking: false, activeEngine: 'none', error: msg });
        return;
      }

      const payload = (await resp.json()) as { audioBase64?: string; mimeType?: string };
      if (this.playSeq !== seq) return;
      if (!payload.audioBase64) {
        const msg = 'Voice service returned empty audio.';
        if (this.state.mode === 'auto') {
          this.speakWithBrowser(spokenText, casting, opts.speakerName, seq, msg);
          return;
        }
        this.emit({ loading: false, speaking: false, activeEngine: 'none', error: msg });
        return;
      }

      const dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
      if (this.audioCache.size >= 80) {
        const oldest = this.audioCache.keys().next().value;
        if (oldest) this.audioCache.delete(oldest);
      }
      this.audioCache.set(cacheKey, dataUrl);
      await this.playDataUrl(dataUrl, seq);
    } catch (err: unknown) {
      if (ac.signal.aborted || this.playSeq !== seq) return;
      const msg = err instanceof Error ? err.message : 'Unable to reach voice acting service.';
      if (this.state.mode === 'auto') {
        this.speakWithBrowser(spokenText, casting, opts.speakerName, seq, msg);
      } else {
        this.emit({ loading: false, speaking: false, activeEngine: 'none', error: msg });
      }
    }
  }

  private async playDataUrl(dataUrl: string, seq: number): Promise<void> {
    if (typeof Audio === 'undefined') {
      this.emit({ loading: false, speaking: false, activeEngine: 'none' });
      return;
    }
    const audio = new Audio(dataUrl);
    this.currentAudio = audio;
    audio.volume = 0.94;
    audio.onplaying = () => {
      if (this.playSeq !== seq) return;
      this.emit({ loading: false, speaking: true, activeEngine: 'gemini', error: null });
    };
    audio.onended = () => {
      if (this.playSeq !== seq) return;
      this.currentAudio = null;
      this.emit({ loading: false, speaking: false, activeEngine: 'none' });
    };
    audio.onerror = () => {
      if (this.playSeq !== seq) return;
      this.currentAudio = null;
      this.emit({
        loading: false,
        speaking: false,
        activeEngine: 'none',
        error: 'Audio playback error for generated voice.',
      });
    };
    try {
      await audio.play();
      if (this.playSeq !== seq) {
        audio.pause();
        return;
      }
      this.emit({ loading: false, speaking: true, activeEngine: 'gemini', error: null });
    } catch {
      if (this.playSeq !== seq) return;
      this.emit({
        loading: false,
        speaking: false,
        activeEngine: 'none',
        error: 'Click Speak to play voice audio.',
      });
    }
  }
}

export const voiceActing = new VoiceActingManager();

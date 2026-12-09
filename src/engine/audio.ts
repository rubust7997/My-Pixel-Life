export type MusicMood = 'day' | 'night' | 'menu' | 'tavern';

class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMood: MusicMood = 'menu';
  private activeMusicBus: { mood: MusicMood; gain: GainNode } | null = null;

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

  private retireActiveBus(ctx: AudioContext, fadeSec = 0.08) {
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

  private getMusicBus(ctx: AudioContext): GainNode {
    if (this.activeMusicBus && this.activeMusicBus.mood === this.musicMood) {
      return this.activeMusicBus.gain;
    }
    this.retireActiveBus(ctx, 0.08);
    const now = ctx.currentTime;
    const nextGain = ctx.createGain();
    nextGain.gain.setValueAtTime(0.001, now);
    nextGain.gain.linearRampToValueAtTime(1.0, now + 0.06);
    nextGain.connect(ctx.destination);
    this.activeMusicBus = { mood: this.musicMood, gain: nextGain };
    return nextGain;
  }

  public startMusic(mood: MusicMood = 'day') {
    if (this.musicMood !== mood) {
      this.setMusicMood(mood);
    }
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, 260);
  }

  public setMusicMood(mood: MusicMood) {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    this.musicStep = 0;
    if (this.ctx && this.ctx.state === 'running') {
      this.retireActiveBus(this.ctx, 0.08);
    }
  }

  public getMusicMood(): MusicMood {
    return this.musicMood;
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

  private playWarmStringPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration = 1.9,
    volume = 0.02
  ) {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq, now);
    oscB.frequency.setValueAtTime(freq * 1.498, now); // Soft open fifth drone

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(740, now);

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

  private tickTavernMusic(ctx: AudioContext, bus: AudioNode) {
    const now = ctx.currentTime;
    const step = this.musicStep % 32;

    // Lively D Dorian medieval tavern reel/jig (A section: flute + lute; B section: fiddle + flute harmony)
    const luteBass = [
      146.83, 220.0, 293.66, 146.83, 220.0, 293.66, 130.81, 196.0,
      261.63, 130.81, 196.0, 261.63, 174.61, 220.0, 261.63, 164.81,
      146.83, 220.0, 293.66, 220.0, 146.83, 220.0, 130.81, 196.0,
      261.63, 196.0, 146.83, 220.0, 196.0, 174.61, 164.81, 220.0,
    ];
    const fluteMelody: Array<number | null> = [
      587.33, 440.0, 523.25, 587.33, null, 659.25, 523.25, 392.0,
      440.0, 523.25, 440.0, 392.0, 349.23, 392.0, 440.0, null,
      null, null, 587.33, 659.25, null, null, 523.25, 440.0,
      392.0, null, 440.0, 523.25, 587.33, null, 440.0, null,
    ];
    const fiddleMelody: Array<number | null> = [
      293.66, null, null, 440.0, null, null, 261.63, null,
      null, 392.0, null, null, 349.23, null, 329.63, 293.66,
      587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 440.0, 392.0,
      440.0, 523.25, 587.33, 440.0, 392.0, 349.23, 329.63, 293.66,
    ];

    const luteFreq = luteBass[step];
    this.playLuteNote(ctx, bus, luteFreq, now, step % 3 === 0 ? 0.45 : 0.28, step % 3 === 0 ? 0.035 : 0.024);

    const fluteNote = fluteMelody[step];
    if (fluteNote !== null) {
      const sustained = fluteMelody[(step + 1) % 32] === null;
      this.playFluteNote(ctx, bus, fluteNote, now, sustained ? 0.44 : 0.24, 0.025);
    }

    const fiddleNote = fiddleMelody[step];
    if (fiddleNote !== null) {
      const sustained = fiddleMelody[(step + 1) % 32] === null;
      this.playFiddleNote(ctx, bus, fiddleNote, now, sustained ? 0.46 : 0.25, step >= 16 ? 0.024 : 0.017);
      if (step === 0 || step === 16 || step === 24) {
        this.playFiddleNote(ctx, bus, fiddleNote * 0.5, now, 0.45, 0.012);
      }
    }

    if (step % 6 === 0 || step % 6 === 3) {
      const isDown = step % 6 === 0;
      const drum = ctx.createOscillator();
      const dGain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(isDown ? 112 : 165, now);
      drum.frequency.exponentialRampToValueAtTime(isDown ? 48 : 92, now + 0.1);
      dGain.gain.setValueAtTime(isDown ? 0.042 : 0.02, now);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      drum.connect(dGain);
      dGain.connect(bus);
      drum.start(now);
      drum.stop(now + 0.14);
    }

    this.musicStep = (this.musicStep + 1) % 32;
  }

  private tickGeneralMusic(ctx: AudioContext, bus: AudioNode) {
    const now = ctx.currentTime;
    const step = this.musicStep % 64;
    const bar = Math.floor(step / 8);
    const beat = step % 8;

    // 8-bar D Dorian / Aeolian medieval fantasy progressions (each bar = 8 eighth-notes at 260ms)
    if (this.musicMood === 'day') {
      // "Ashen Meadow & Hearth": Dm - C - Bb - A - Dm - G - C/Am - Dm
      const barChords: Array<[number, number, number, number]> = [
        [146.83, 220.0, 293.66, 349.23], // Dm
        [130.81, 196.0, 261.63, 329.63], // C
        [116.54, 174.61, 233.08, 293.66], // Bb
        [110.0, 164.81, 220.0, 277.18], // A
        [146.83, 220.0, 293.66, 349.23], // Dm
        [196.0, 246.94, 293.66, 392.0], // G (Dorian lift)
        [130.81, 196.0, 220.0, 329.63], // C -> Am color
        [146.83, 220.0, 293.66, 349.23], // Dm
      ];
      const arpOrder = [0, 1, 2, 3, 2, 1, 2, 3];
      if (beat % 2 === 0 || beat === 5) {
        const chord = barChords[bar];
        const freq = chord[arpOrder[beat]];
        this.playLuteNote(ctx, bus, freq, now, beat === 0 ? 0.62 : 0.42, beat === 0 ? 0.03 : 0.022, 1550);
      }

      if (beat === 0) {
        const bassRoot = barChords[bar][0] * 0.5;
        this.playWarmStringPad(ctx, bus, bassRoot < 65 ? bassRoot * 2 : bassRoot, now, 1.95, 0.017);
      }

      // Expressive pastoral flute phrases (bars 0-1, 4-6, with calm breathing bars)
      const dayFlute: Array<number | null> = [
        // Bar 0 (Dm)
        587.33, null, 659.25, null, 523.25, null, 440.0, null,
        // Bar 1 (C)
        392.0, null, 440.0, 523.25, 440.0, null, null, null,
        // Bar 2 (Bb) - gentle lull
        349.23, null, null, null, 392.0, null, null, null,
        // Bar 3 (A)
        329.63, null, null, null, null, null, null, null,
        // Bar 4 (Dm)
        440.0, null, 523.25, null, 587.33, null, 659.25, null,
        // Bar 5 (G Dorian lift)
        587.33, null, 493.88, null, 440.0, null, 392.0, null,
        // Bar 6 (C/Am)
        523.25, null, 440.0, null, 392.0, null, 329.63, null,
        // Bar 7 (Dm cadence)
        293.66, null, null, null, null, null, null, null,
      ];
      const fNote = dayFlute[step];
      if (fNote !== null) {
        const len = dayFlute[(step + 1) % 64] === null ? 0.52 : 0.25;
        this.playFluteNote(ctx, bus, fNote, now, len, 0.022);
      }
    } else if (this.musicMood === 'night') {
      // "Watchfire Nocturne": Dm - Bb - Gm - A - Dm - C - Bb - A
      const barChords: Array<[number, number, number, number]> = [
        [146.83, 220.0, 261.63, 349.23],
        [116.54, 174.61, 233.08, 293.66],
        [98.0, 146.83, 196.0, 233.08],
        [110.0, 164.81, 220.0, 261.63],
        [146.83, 220.0, 261.63, 349.23],
        [130.81, 196.0, 261.63, 311.13],
        [116.54, 174.61, 233.08, 293.66],
        [110.0, 164.81, 220.0, 277.18],
      ];
      const arpOrder = [0, 2, 1, 3, 2, 1, 0, 2];
      if (beat === 0 || beat === 3 || beat === 6) {
        const freq = barChords[bar][arpOrder[beat]];
        this.playLuteNote(ctx, bus, freq, now, 0.55, 0.023, 980);
      }

      if (beat === 0) {
        this.playWarmStringPad(ctx, bus, barChords[bar][0] * 0.5 < 60 ? barChords[bar][0] : barChords[bar][0] * 0.5, now, 2.0, 0.018);
      }

      const nightFlute: Array<number | null> = [
        440.0, null, null, null, 349.23, null, null, null,
        392.0, null, null, null, 293.66, null, null, null,
        349.23, null, null, null, 311.13, null, null, null,
        329.63, null, null, null, null, null, null, null,
        523.25, null, null, null, 440.0, null, null, null,
        392.0, null, null, null, 349.23, null, null, null,
        311.13, null, null, null, 293.66, null, null, null,
        277.18, null, null, null, null, null, null, null,
      ];
      const fNote = nightFlute[step];
      if (fNote !== null) {
        this.playFluteNote(ctx, bus, fNote, now, 0.72, 0.017);
      }

      // Soft distant watch-drum heartbeat
      if ((bar % 2 === 0 && beat === 0) || (bar % 2 === 1 && beat === 4)) {
        const drum = ctx.createOscillator();
        const dGain = ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(86, now);
        drum.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        dGain.gain.setValueAtTime(0.032, now);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        drum.connect(dGain);
        dGain.connect(bus);
        drum.start(now);
        drum.stop(now + 0.2);
      }
    } else {
      // 'menu' — "Bastion Overture": Noble Citadel Harp, Flute & Strings
      const barChords: Array<[number, number, number, number]> = [
        [146.83, 220.0, 293.66, 349.23],
        [130.81, 196.0, 261.63, 329.63],
        [174.61, 220.0, 261.63, 349.23],
        [110.0, 164.81, 220.0, 329.63],
        [116.54, 174.61, 233.08, 293.66],
        [130.81, 196.0, 261.63, 392.0],
        [146.83, 220.0, 293.66, 349.23],
        [110.0, 164.81, 220.0, 277.18],
      ];
      if (beat % 2 === 0 || beat === 5) {
        const chord = barChords[bar];
        const idx = beat === 0 ? 0 : beat === 2 ? 1 : beat === 4 ? 2 : beat === 5 ? 3 : 2;
        this.playLuteNote(ctx, bus, chord[idx], now, 0.54, 0.026, 1700);
      }
      if (beat === 0) {
        this.playWarmStringPad(ctx, bus, barChords[bar][0] * 0.5 < 65 ? barChords[bar][0] : barChords[bar][0] * 0.5, now, 1.95, 0.019);
      }
      const menuFlute: Array<number | null> = [
        293.66, null, 440.0, null, 523.25, null, 587.33, null,
        523.25, null, 440.0, null, 392.0, null, null, null,
        440.0, null, 523.25, null, 659.25, null, 587.33, null,
        523.25, null, 440.0, null, null, null, null, null,
        587.33, null, 523.25, null, 440.0, null, 392.0, null,
        523.25, null, 440.0, null, 392.0, null, null, null,
        440.0, null, 523.25, null, 587.33, null, 440.0, null,
        329.63, null, null, null, null, null, null, null,
      ];
      const mNote = menuFlute[step];
      if (mNote !== null) {
        this.playFluteNote(ctx, bus, mNote, now, 0.48, 0.021);
        if (bar >= 4 && beat === 0) {
          this.playFiddleNote(ctx, bus, mNote * 0.5, now, 0.52, 0.013);
        }
      }
    }

    this.musicStep = (this.musicStep + 1) % 64;
  }

  private tickMusic() {
    if (this.muted || !this.musicEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;
    const bus = this.getMusicBus(ctx);

    if (this.musicMood === 'tavern') {
      this.tickTavernMusic(ctx, bus);
      return;
    }

    this.tickGeneralMusic(ctx, bus);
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

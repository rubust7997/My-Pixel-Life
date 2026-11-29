class SoundFX {
  private ctx: AudioContext | null = null;
  public muted = false;
  public musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMood: 'day' | 'night' | 'menu' = 'menu';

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

  public startMusic(mood: 'day' | 'night' | 'menu' = 'day') {
    this.musicMood = mood;
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, 520);
  }

  public setMusicMood(mood: 'day' | 'night' | 'menu') {
    this.musicMood = mood;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    return this.musicEnabled;
  }

  private tickMusic() {
    if (this.muted || !this.musicEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx || ctx.state !== 'running') return;

    // D Dorian / Aeolian dark medieval fantasy motif
    const dayScale = [146.83, 174.61, 220.0, 261.63, 220.0, 196.0, 174.61, 164.81];
    const nightScale = [146.83, 155.56, 220.0, 207.65, 146.83, 130.81, 116.54, 130.81];
    const menuScale = [146.83, 220.0, 261.63, 293.66, 261.63, 220.0, 196.0, 174.61];

    const notes =
      this.musicMood === 'night' ? nightScale : this.musicMood === 'menu' ? menuScale : dayScale;
    const step = this.musicStep % 16;
    const now = ctx.currentTime;

    // Plucked medieval lute voice
    if (step % 2 === 0 || (this.musicMood === 'night' && step % 3 === 0)) {
      const freq = notes[step % notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = this.musicMood === 'night' ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.musicMood === 'night' ? 680 : 1050, now);

      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    }

    // Low warm cello/hearth drone every 8 steps
    if (step % 8 === 0) {
      const bassFreq = step === 0 ? 73.42 : this.musicMood === 'night' ? 65.41 : 87.31;
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassFreq, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(0.04, now + 0.4);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
      bass.connect(bGain);
      bGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 3.7);
    }

    // Subtle night war-drum pulse
    if (this.musicMood === 'night' && (step === 0 || step === 6 || step === 10)) {
      const drum = ctx.createOscillator();
      const dGain = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(95, now);
      drum.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      dGain.gain.setValueAtTime(0.055, now);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      drum.connect(dGain);
      dGain.connect(ctx.destination);
      drum.start(now);
      drum.stop(now + 0.2);
    }

    this.musicStep += 1;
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
}

export const sfx = new SoundFX();

import { RegionId, TimeOfDayPhase } from '../types/game';

export type AmbientMood =
  | 'silent'
  | 'peaceful'
  | 'mystic'
  | 'ominous'
  | 'stealth_tense'
  | 'stealth_alarm'
  | 'combat_tension'
  | 'victory_calm';

export function resolveRegionAmbientMood(
  regionId: RegionId,
  timeOfDay: TimeOfDayPhase = 'tarde'
): AmbientMood {
  if (regionId === 'terras_babidi' || regionId === 'interior_boo') return 'ominous';
  if (
    regionId === 'montanhas' ||
    regionId === 'florestas' ||
    regionId === 'sala_do_tempo' ||
    regionId === 'planeta_kaioh'
  ) {
    return timeOfDay === 'noite' ? 'ominous' : 'mystic';
  }
  return timeOfDay === 'noite' ? 'mystic' : 'peaceful';
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.55;

  // Ambient soundscape graph
  private ambientInitialized = false;
  private ambientMasterGain: GainNode | null = null;
  private ambientWindGain: GainNode | null = null;
  private ambientWindFilter: BiquadFilterNode | null = null;
  private ambientPadGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private currentAmbientMood: AmbientMood = 'silent';
  private ambientDucked = false;

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyAmbientLevels(0.25);
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playMenuClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.08 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playHit(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punch transient
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 180 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 45 : 70, now + (heavy ? 0.16 : 0.09));
    gain.gain.setValueAtTime((heavy ? 0.24 : 0.14) * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.1));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.18 : 0.11));
  }

  public playBlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
    gain.gain.setValueAtTime(0.14 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.08);
    gain.gain.setValueAtTime(0.1 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playKiBlast(isBeam = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(isBeam ? 440 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(isBeam ? 190 : 280, now + (isBeam ? 0.35 : 0.14));
    osc2.frequency.setValueAtTime(isBeam ? 880 : 940, now);
    osc2.frequency.exponentialRampToValueAtTime(320, now + (isBeam ? 0.35 : 0.14));

    gain.gain.setValueAtTime((isBeam ? 0.22 : 0.14) * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBeam ? 0.38 : 0.15));

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + (isBeam ? 0.4 : 0.16));
    osc2.stop(now + (isBeam ? 0.4 : 0.16));
  }

  public playTransform(tier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscHigh = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    oscHigh.type = 'triangle';

    const baseFreq = 130 + tier * 35;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.4, now + 0.45);
    oscHigh.frequency.setValueAtTime(baseFreq * 2, now);
    oscHigh.frequency.exponentialRampToValueAtTime(baseFreq * 4.5, now + 0.55);

    gain.gain.setValueAtTime(0.02 * this.volume, now);
    gain.gain.linearRampToValueAtTime(0.24 * this.volume, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(gain);
    oscHigh.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    oscHigh.start(now);
    osc.stop(now + 0.68);
    oscHigh.stop(now + 0.68);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.14 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playWhoosh(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 310 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 110 : 170, now + (heavy ? 0.1 : 0.06));
    gain.gain.setValueAtTime((heavy ? 0.09 : 0.05) * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.11 : 0.07));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playVanish(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
    osc2.frequency.setValueAtTime(1460, now);
    osc2.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.12);
    osc2.stop(now + 0.12);
  }

  public playGuardBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
    osc2.frequency.setValueAtTime(760, now);
    osc2.frequency.exponentialRampToValueAtTime(130, now + 0.2);
    gain.gain.setValueAtTime(0.24 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.27);
    osc2.stop(now + 0.27);
  }

  public playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.15 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    });
  }

  public playFusionSoundtrackBeat(beatIdx: number, isCueBeat: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 8-step heroic DBZ training bassline (C3 -> Eb3 -> F3 -> G3)
    const bassPattern = [130.81, 130.81, 155.56, 130.81, 174.61, 155.56, 196.0, 174.61];
    const bassFreq = bassPattern[beatIdx % bassPattern.length];
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(bassFreq, now);
    bassOsc.frequency.exponentialRampToValueAtTime(bassFreq * 0.72, now + 0.16);
    bassGain.gain.setValueAtTime((beatIdx % 2 === 0 ? 0.16 : 0.11) * this.volume, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now);
    bassOsc.stop(now + 0.19);

    // Rhythmic percussion pulse / hi-hat tick
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'square';
    tickOsc.frequency.setValueAtTime(isCueBeat ? 1180 : 860, now);
    tickOsc.frequency.exponentialRampToValueAtTime(isCueBeat ? 540 : 380, now + 0.045);
    tickGain.gain.setValueAtTime((isCueBeat ? 0.095 : 0.045) * this.volume, now);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    tickOsc.connect(tickGain);
    tickGain.connect(ctx.destination);
    tickOsc.start(now);
    tickOsc.stop(now + 0.055);

    // Melodic synth chime on cue beats
    if (isCueBeat) {
      const melodyPattern = [523.25, 622.25, 698.46, 783.99, 698.46, 622.25, 587.33, 783.99];
      const leadFreq = melodyPattern[(beatIdx >> 1) % melodyPattern.length];
      const leadOsc = ctx.createOscillator();
      const leadGain = ctx.createGain();
      leadOsc.type = 'sine';
      leadOsc.frequency.setValueAtTime(leadFreq, now);
      leadGain.gain.setValueAtTime(0.09 * this.volume, now);
      leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      leadOsc.connect(leadGain);
      leadGain.connect(ctx.destination);
      leadOsc.start(now);
      leadOsc.stop(now + 0.23);
    }
  }

  public playFusionJudge(grade: 'perfect' | 'good' | 'miss'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (grade === 'perfect') {
      [659.25, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);
        gain.gain.setValueAtTime(0.14 * this.volume, now + idx * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + 0.24);
      });
    } else if (grade === 'good') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.11 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
      gain.gain.setValueAtTime(0.13 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  public playFusionResult(outcome: 'perfect' | 'fat' | 'thin' | 'failed'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (outcome === 'perfect') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      fanfare.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } else if (outcome === 'fat' || outcome === 'thin') {
      // Playful DBZ failed-fusion wobble slide
      const notes = outcome === 'fat' ? [260, 175, 220, 145] : [440, 310, 390, 240];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.11;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.8, t + 0.1);
        gain.gain.setValueAtTime(0.11 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.35);
      gain.gain.setValueAtTime(0.14 * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  // Contextual Audio Library — Bestiário
  public playBestiaryClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp scouter-index click + soft harmonic confirmation
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const hGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.045);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(1320, now + 0.02);
    harmonic.frequency.exponentialRampToValueAtTime(1560, now + 0.08);

    gain.gain.setValueAtTime(0.11 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    hGain.gain.setValueAtTime(0.055 * this.volume, now + 0.02);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    harmonic.connect(hGain);
    gain.connect(ctx.destination);
    hGain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now + 0.02);
    osc.stop(now + 0.085);
    harmonic.stop(now + 0.105);
  }

  public playBestiaryClose(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.065);

    gain.gain.setValueAtTime(0.085 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playBestiaryFilter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.04);

    gain.gain.setValueAtTime(0.085 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playBestiaryNavigate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [493.88, 739.99].forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playBestiaryUnlock(delaySec = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const startAt = ctx.currentTime + Math.max(0, delaySec);

    // Scouter analysis lock-on pulse followed by ascending codex unlock triad
    const lockOsc = ctx.createOscillator();
    const lockGain = ctx.createGain();
    lockOsc.type = 'sine';
    lockOsc.frequency.setValueAtTime(1180, startAt);
    lockOsc.frequency.exponentialRampToValueAtTime(1480, startAt + 0.05);
    lockGain.gain.setValueAtTime(0.08 * this.volume, startAt);
    lockGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.07);
    lockOsc.connect(lockGain);
    lockGain.connect(ctx.destination);
    lockOsc.start(startAt);
    lockOsc.stop(startAt + 0.08);

    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, i) => {
      const t = startAt + 0.06 + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime((i === notes.length - 1 ? 0.15 : 0.11) * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.34 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playBestiaryWeaknessReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [880, 1318.51].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playBestiarySfx(
    event: BestiarySoundEvent,
    options?: { delaySec?: number }
  ): void {
    switch (event) {
      case 'open_entry':
        this.playBestiaryClick();
        break;
      case 'close_entry':
        this.playBestiaryClose();
        break;
      case 'switch_filter':
        this.playBestiaryFilter();
        break;
      case 'navigate_section':
        this.playBestiaryNavigate();
        break;
      case 'unlock_enemy':
        this.playBestiaryUnlock(options?.delaySec ?? 0);
        break;
      case 'reveal_advanced_weakness':
        this.playBestiaryWeaknessReveal();
        break;
    }
  }

  private ensureAmbientGraph(): AudioContext | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (this.ambientInitialized && this.ambientMasterGain) return ctx;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.connect(ctx.destination);

    // Looping pink/brown-ish filtered wind noise buffer (2 seconds)
    const sampleRate = ctx.sampleRate;
    const bufferLen = sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferLen, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 3.2;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.setValueAtTime(480, now);
    windFilter.Q.setValueAtTime(0.9, now);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.18, now);

    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    noiseSrc.start(now);

    // Warm harmonic ambient pad (two gentle sine/triangle oscillators)
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.08, now);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(620, now);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(130.81, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(196.0, now);

    const oscBGain = ctx.createGain();
    oscBGain.gain.setValueAtTime(0.42, now);

    oscA.connect(padFilter);
    oscB.connect(oscBGain);
    oscBGain.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(master);

    oscA.start(now);
    oscB.start(now);

    this.ambientMasterGain = master;
    this.ambientWindFilter = windFilter;
    this.ambientWindGain = windGain;
    this.ambientPadGain = padGain;
    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
    this.ambientInitialized = true;
    return ctx;
  }

  private applyAmbientLevels(fadeSec = 0.7): void {
    if (!this.ctx || !this.ambientMasterGain) return;
    const now = this.ctx.currentTime;
    const tau = Math.max(0.05, fadeSec / 3);

    if (!this.enabled || this.volume <= 0.01 || this.currentAmbientMood === 'silent') {
      this.ambientMasterGain.gain.setTargetAtTime(0.0001, now, tau);
      return;
    }

    const moodPreset: Record<
      Exclude<AmbientMood, 'silent'>,
      { master: number; windFreq: number; windQ: number; windLevel: number; padLevel: number; fA: number; fB: number }
    > = {
      peaceful: {
        master: 0.14,
        windFreq: 460,
        windQ: 0.7,
        windLevel: 0.22,
        padLevel: 0.09,
        fA: 130.81,
        fB: 196.0,
      },
      mystic: {
        master: 0.16,
        windFreq: 620,
        windQ: 1.2,
        windLevel: 0.26,
        padLevel: 0.11,
        fA: 146.83,
        fB: 220.0,
      },
      ominous: {
        master: 0.19,
        windFreq: 320,
        windQ: 1.6,
        windLevel: 0.28,
        padLevel: 0.13,
        fA: 73.42,
        fB: 103.83,
      },
      stealth_tense: {
        master: 0.17,
        windFreq: 280,
        windQ: 2.1,
        windLevel: 0.22,
        padLevel: 0.12,
        fA: 82.41,
        fB: 116.54,
      },
      stealth_alarm: {
        master: 0.21,
        windFreq: 860,
        windQ: 2.4,
        windLevel: 0.28,
        padLevel: 0.16,
        fA: 110.0,
        fB: 155.56,
      },
      combat_tension: {
        master: 0.17,
        windFreq: 740,
        windQ: 1.4,
        windLevel: 0.24,
        padLevel: 0.11,
        fA: 98.0,
        fB: 146.83,
      },
      victory_calm: {
        master: 0.15,
        windFreq: 520,
        windQ: 0.8,
        windLevel: 0.16,
        padLevel: 0.12,
        fA: 164.81,
        fB: 246.94,
      },
    };

    const p = moodPreset[this.currentAmbientMood];
    const duckScale = this.ambientDucked ? 0.36 : 1.0;
    const targetGain = Math.max(0.0001, p.master * this.volume * duckScale);

    this.ambientMasterGain.gain.setTargetAtTime(targetGain, now, tau);
    this.ambientWindFilter?.frequency.setTargetAtTime(p.windFreq, now, tau);
    this.ambientWindFilter?.Q.setTargetAtTime(p.windQ, now, tau);
    this.ambientWindGain?.gain.setTargetAtTime(p.windLevel, now, tau);
    this.ambientPadGain?.gain.setTargetAtTime(p.padLevel, now, tau);
    this.ambientOscA?.frequency.setTargetAtTime(p.fA, now, tau);
    this.ambientOscB?.frequency.setTargetAtTime(p.fB, now, tau);
  }

  public setAmbientMood(
    mood: AmbientMood,
    options?: { ducked?: boolean; fadeSec?: number }
  ): void {
    this.currentAmbientMood = mood;
    if (options?.ducked !== undefined) {
      this.ambientDucked = options.ducked;
    }
    if (!this.enabled || mood === 'silent') {
      this.applyAmbientLevels(options?.fadeSec ?? 0.45);
      return;
    }
    const ctx = this.ensureAmbientGraph();
    if (!ctx) return;
    this.applyAmbientLevels(options?.fadeSec ?? 0.75);
  }

  public setAmbientDucked(ducked: boolean, fadeSec = 0.4): void {
    if (this.ambientDucked === ducked) return;
    this.ambientDucked = ducked;
    this.applyAmbientLevels(fadeSec);
  }

  public playCutsceneTransitionSfx(phase: 'before' | 'after', won = true): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (phase === 'before') {
      // Deep atmospheric whoosh + resonant tension rise
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(115, now);
      subOsc.frequency.exponentialRampToValueAtTime(58, now + 0.55);
      subGain.gain.setValueAtTime(0.01 * this.volume, now);
      subGain.gain.linearRampToValueAtTime(0.18 * this.volume, now + 0.14);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.65);

      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(293.66, now + 0.08);
      chime.frequency.exponentialRampToValueAtTime(440, now + 0.45);
      chimeGain.gain.setValueAtTime(0.08 * this.volume, now + 0.08);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now + 0.08);
      chime.stop(now + 0.58);
      return;
    }

    // Outro fade-to-black narrative resolution chime
    const notes = won ? [392.0, 493.88, 587.33] : [293.66, 261.63, 220.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playStealthAlert(level: 'suspicious' | 'alarm'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = level === 'alarm' ? [680, 920, 680] : [480, 620];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = level === 'alarm' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime((level === 'alarm' ? 0.16 : 0.1) * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playTerminalHack(success = true): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = success ? [540, 720, 960, 1280] : [320, 220];
    seq.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11 * this.volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playKiSensePulse(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1420, now + 0.18);
    gain.gain.setValueAtTime(0.13 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playRockShatter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    osc2.frequency.setValueAtTime(340, now);
    osc2.frequency.exponentialRampToValueAtTime(75, now + 0.16);
    gain.gain.setValueAtTime(0.22 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  public playBeamStruggleTick(balance: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const baseFreq = 320 + balance * 140;
    osc.frequency.setValueAtTime(Math.max(140, baseFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(160, baseFreq * 1.18), now + 0.06);
    gain.gain.setValueAtTime(0.09 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }
}

export type BestiarySoundEvent =
  | 'open_entry'
  | 'close_entry'
  | 'switch_filter'
  | 'navigate_section'
  | 'unlock_enemy'
  | 'reveal_advanced_weakness';

export const soundEngine = new SoundEngine();

/**
 * Subtle tactile Web Audio synthesizer for UI interactions, buzzer presses,
 * countdown warnings, answer feedback, round completion, and podium victory.
 * Silently no-ops if muted or AudioContext is unavailable.
 */

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem('lametna_muted') === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('lametna_muted', this.muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.06,
    delaySec = 0,
    endFreq?: number,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (typeof endFreq === 'number' && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + durationSec);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.025);
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  }

  click() {
    this.playTone(520, 0.06, 'triangle', 0.045);
  }

  copy() {
    this.playTone(660, 0.07, 'sine', 0.05, 0);
    this.playTone(880, 0.09, 'sine', 0.045, 0.06);
  }

  join() {
    this.playTone(440, 0.09, 'triangle', 0.05, 0);
    this.playTone(587.33, 0.12, 'triangle', 0.05, 0.07);
  }

  myTurn() {
    this.playTone(587.33, 0.08, 'triangle', 0.048, 0);
    this.playTone(783.99, 0.14, 'triangle', 0.052, 0.07);
  }

  startGame() {
    this.playTone(523.25, 0.12, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.13, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.145, 0.18);
  }

  reveal() {
    this.playTone(493.88, 0.08, 'sine', 0.045, 0);
    this.playTone(659.25, 0.11, 'sine', 0.05, 0.06);
  }

  vote() {
    this.playTone(587.33, 0.08, 'triangle', 0.05, 0);
    this.playTone(739.99, 0.1, 'triangle', 0.045, 0.05);
  }

  buzz() {
    this.playTone(740, 0.11, 'sawtooth', 0.04, 0, 987.77);
    this.playTone(987.77, 0.14, 'triangle', 0.06, 0.04);
  }

  countdown(urgent = false) {
    if (urgent) {
      this.playTone(987.77, 0.07, 'triangle', 0.05, 0);
      this.playTone(1174.66, 0.06, 'sine', 0.035, 0.05);
    } else {
      this.playTone(783.99, 0.055, 'sine', 0.038, 0);
    }
  }

  correct() {
    this.playTone(523.25, 0.08, 'triangle', 0.055, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.055, 0.07);
    this.playTone(783.99, 0.16, 'triangle', 0.06, 0.14);
  }

  wrong() {
    this.playTone(261.63, 0.12, 'triangle', 0.055, 0, 220);
    this.playTone(196, 0.18, 'sine', 0.055, 0.11, 164.81);
  }

  roundEnd() {
    this.playTone(440, 0.08, 'sine', 0.045, 0);
    this.playTone(554.37, 0.09, 'sine', 0.045, 0.07);
    this.playTone(659.25, 0.15, 'triangle', 0.05, 0.14);
  }

  victory() {
    this.playTone(523.25, 0.09, 'triangle', 0.055, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.055, 0.08);
    this.playTone(783.99, 0.1, 'triangle', 0.06, 0.16);
    this.playTone(1046.5, 0.25, 'triangle', 0.065, 0.25);
    this.playTone(1318.5, 0.22, 'sine', 0.04, 0.34);
  }

  billiardCueHit(power = 0.6) {
    const vol = Math.min(0.08, 0.025 + Math.max(0.1, Math.min(1, power)) * 0.05);
    this.playTone(320, 0.045, 'triangle', vol, 0, 140);
  }

  billiardBallHit(intensity = 0.5) {
    const clamped = Math.max(0.08, Math.min(1, intensity));
    this.playTone(1180 + clamped * 420, 0.032, 'sine', 0.018 + clamped * 0.04, 0, 620);
  }

  billiardCushion(intensity = 0.4) {
    const clamped = Math.max(0.1, Math.min(1, intensity));
    this.playTone(165, 0.045, 'sine', 0.015 + clamped * 0.03, 0, 88);
  }

  billiardPocket() {
    this.playTone(210, 0.09, 'sine', 0.055, 0, 95);
    this.playTone(587.33, 0.09, 'triangle', 0.04, 0.04);
  }

  billiardTimerTick(secondsLeft: number) {
    const urgent = secondsLeft <= 2;
    this.playTone(urgent ? 1046.5 : 830.61, 0.038, 'triangle', urgent ? 0.052 : 0.036, 0);
    if (urgent) {
      this.playTone(1318.51, 0.03, 'sine', 0.024, 0.035);
    }
  }

  golfPutt(power = 0.5) {
    const clamped = Math.max(0.1, Math.min(1, power));
    this.playTone(260 + clamped * 160, 0.055, 'triangle', 0.028 + clamped * 0.045, 0, 115);
  }

  golfWallBounce(intensity = 0.5) {
    const clamped = Math.max(0.08, Math.min(1, intensity));
    this.playTone(220 + clamped * 120, 0.04, 'sine', 0.016 + clamped * 0.036, 0, 110);
  }

  golfBumperBounce(intensity = 0.6) {
    const clamped = Math.max(0.1, Math.min(1, intensity));
    this.playTone(540 + clamped * 220, 0.07, 'triangle', 0.025 + clamped * 0.04, 0, 340);
  }

  golfSandDrag() {
    this.playTone(145, 0.09, 'sawtooth', 0.014, 0, 92);
  }

  golfSludgeDrag() {
    this.playTone(110, 0.13, 'triangle', 0.024, 0, 68);
  }

  golfWaterSplash() {
    this.playTone(340, 0.11, 'sine', 0.045, 0, 140);
    this.playTone(220, 0.16, 'triangle', 0.035, 0.06, 95);
  }

  golfHoleIn(holeInOne = false) {
    this.playTone(320, 0.06, 'sine', 0.05, 0, 180);
    this.playTone(587.33, 0.09, 'triangle', 0.055, 0.05);
    this.playTone(783.99, 0.12, 'triangle', 0.06, 0.12);
    if (holeInOne) {
      this.playTone(1046.5, 0.22, 'triangle', 0.068, 0.2);
      this.playTone(1318.51, 0.2, 'sine', 0.045, 0.3);
    }
  }

  golfPortalWarp() {
    this.playTone(420, 0.08, 'sine', 0.04, 0, 880);
    this.playTone(680, 0.11, 'triangle', 0.036, 0.05, 1180);
  }

  golfSpinnerKick() {
    this.playTone(460, 0.065, 'triangle', 0.048, 0, 740);
    this.playTone(620, 0.05, 'sine', 0.032, 0.03, 390);
  }

  golfBallPlace() {
    this.playTone(520, 0.045, 'sine', 0.032, 0, 660);
  }

  golfBallCollide(intensity = 0.6) {
    const clamped = Math.max(0.12, Math.min(1, intensity));
    this.playTone(740 + clamped * 320, 0.032, 'triangle', 0.025 + clamped * 0.042, 0, 420);
    this.playTone(1180 + clamped * 260, 0.02, 'sine', 0.015 + clamped * 0.022, 0.005, 680);
  }

  cardFlip() {
    this.playTone(340, 0.045, 'triangle', 0.032, 0, 620);
    this.playTone(760, 0.035, 'sine', 0.022, 0.022, 480);
  }

  cardSlide() {
    this.playTone(240, 0.06, 'sine', 0.024, 0, 175);
  }

  /** Crisp dual-tone game-show buzzer for wrong replicate penalty in SKRU */
  skruWrongBuzzer() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.36);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.095, now + 0.018);
      master.gain.setValueAtTime(0.088, now + 0.24);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      filter.connect(master);
      master.connect(ctx.destination);

      const freqs: Array<[number, number, OscillatorType]> = [
        [152, 134, 'sawtooth'],
        [114, 98, 'square'],
      ];
      for (const [startF, endF, oscType] of freqs) {
        const osc = ctx.createOscillator();
        osc.type = oscType;
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.exponentialRampToValueAtTime(endF, now + 0.36);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch {
      // Fallback to basic tones if BiquadFilter is unavailable
      this.playTone(150, 0.22, 'sawtooth', 0.075, 0, 118);
      this.playTone(115, 0.28, 'square', 0.065, 0.03, 92);
    }
  }

  /** Punchy, celebratory dual-blast stadium horn / megaphone cue when any player calls "سكرو!" */
  skruHorn() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const baseTime = ctx.currentTime + 0.005;
      // Two punchy brass blasts: quick alert tap + fuller celebratory call ("BAA-BAAA!")
      const blasts: Array<{ start: number; dur: number; peak: number }> = [
        { start: 0, dur: 0.135, peak: 0.095 },
        { start: 0.175, dur: 0.38, peak: 0.115 },
      ];
      // Layered detuned brass horn chord (Bb4 + slight detune + F5 fifth + Bb5 bright overtone)
      const voices: Array<{
        freq: number;
        scoop: number;
        type: OscillatorType;
        gain: number;
      }> = [
        { freq: 466.16, scoop: 446, type: 'sawtooth', gain: 0.36 },
        { freq: 469.6, scoop: 449.5, type: 'sawtooth', gain: 0.34 },
        { freq: 698.46, scoop: 672, type: 'sawtooth', gain: 0.2 },
        { freq: 932.33, scoop: 904, type: 'triangle', gain: 0.12 },
      ];

      for (const blast of blasts) {
        const t0 = baseTime + blast.start;
        const tEnd = t0 + blast.dur;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, t0);
        filter.frequency.exponentialRampToValueAtTime(1950, t0 + 0.045);
        filter.frequency.exponentialRampToValueAtTime(1320, tEnd);
        filter.Q.setValueAtTime(1.35, t0);

        const bodyFilter = ctx.createBiquadFilter();
        bodyFilter.type = 'lowpass';
        bodyFilter.frequency.setValueAtTime(2800, t0);
        bodyFilter.frequency.exponentialRampToValueAtTime(1900, tEnd);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(blast.peak, t0 + 0.018);
        master.gain.setValueAtTime(blast.peak * 0.92, Math.max(t0 + 0.025, tEnd - 0.055));
        master.gain.exponentialRampToValueAtTime(0.0001, tEnd);

        filter.connect(bodyFilter);
        bodyFilter.connect(master);
        master.connect(ctx.destination);

        for (const v of voices) {
          const osc = ctx.createOscillator();
          const vGain = ctx.createGain();
          osc.type = v.type;
          osc.frequency.setValueAtTime(v.scoop, t0);
          osc.frequency.exponentialRampToValueAtTime(v.freq, t0 + 0.032);
          osc.frequency.setValueAtTime(v.freq, Math.max(t0 + 0.04, tEnd - 0.04));
          osc.frequency.exponentialRampToValueAtTime(v.freq * 0.985, tEnd);

          vGain.gain.setValueAtTime(v.gain, t0);
          osc.connect(vGain);
          vGain.connect(filter);
          osc.start(t0);
          osc.stop(tEnd + 0.025);
        }
      }
    } catch {
      // Safe Web Audio fallback if BiquadFilter is unavailable
      this.playTone(466.16, 0.13, 'sawtooth', 0.065, 0, 470);
      this.playTone(698.46, 0.13, 'triangle', 0.045, 0, 702);
      this.playTone(466.16, 0.34, 'sawtooth', 0.075, 0.17, 460);
      this.playTone(698.46, 0.34, 'triangle', 0.05, 0.17, 690);
    }
  }
}

export const sound = new SoundManager();

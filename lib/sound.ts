/**
 * Subtle tactile Web Audio chimes for buttons, player joins, copy actions, and game start.
 * Silently no-ops if audio is muted or unavailable.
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
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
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

  startGame() {
    this.playTone(523.25, 0.1, 'triangle', 0.055, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.055, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.06, 0.18);
  }

  reveal() {
    this.playTone(493.88, 0.08, 'sine', 0.045, 0);
    this.playTone(659.25, 0.11, 'sine', 0.05, 0.06);
  }

  vote() {
    this.playTone(587.33, 0.08, 'triangle', 0.05, 0);
    this.playTone(739.99, 0.1, 'triangle', 0.045, 0.05);
  }

  victory() {
    this.playTone(523.25, 0.09, 'triangle', 0.055, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.055, 0.08);
    this.playTone(783.99, 0.1, 'triangle', 0.06, 0.16);
    this.playTone(1046.5, 0.22, 'triangle', 0.06, 0.25);
  }
}

export const sound = new SoundManager();

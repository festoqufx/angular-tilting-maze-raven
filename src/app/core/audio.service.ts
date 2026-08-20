import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'tilting-maze-sound';

@Injectable({ providedIn: 'root' })
export class AudioService {
  readonly enabled = signal(this.readEnabled());
  private context?: AudioContext;

  toggle(): void {
    this.enabled.update((value) => !value);
    localStorage.setItem(STORAGE_KEY, String(this.enabled()));
  }

  play(kind: 'start' | 'win' | 'lose' | 'pause'): void {
    if (!this.enabled() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;
    const tones =
      kind === 'win'
        ? [523, 659, 784]
        : kind === 'lose'
          ? [220, 165]
          : kind === 'pause'
            ? [392]
            : [440, 554];

    tones.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.02 + index * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + index * 0.08);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(now + index * 0.08);
      oscillator.stop(now + 0.2 + index * 0.08);
    });
  }

  private ensureContext(): AudioContext | undefined {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return undefined;
    }
    this.context ??= new AudioCtx();
    void this.context.resume();
    return this.context;
  }

  private readEnabled(): boolean {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  }
}

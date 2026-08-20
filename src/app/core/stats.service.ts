import { Injectable, signal } from '@angular/core';
import { Difficulty } from '../maze/models';

export interface ModeStats {
  bestTimeMs: number | null;
  wins: number;
  attempts: number;
}

export type GameStats = Record<Difficulty, ModeStats>;

const STORAGE_KEY = 'tilting-maze-stats';

const EMPTY_MODE: ModeStats = { bestTimeMs: null, wins: 0, attempts: 0 };

@Injectable({ providedIn: 'root' })
export class StatsService {
  readonly data = signal<GameStats>(this.load());

  startAttempt(difficulty: Difficulty): void {
    this.patch(difficulty, (mode) => ({
      ...mode,
      attempts: mode.attempts + 1,
    }));
  }

  finishWin(difficulty: Difficulty, timeMs: number): boolean {
    const currentBest = this.data()[difficulty].bestTimeMs;
    const isRecord = currentBest === null || timeMs < currentBest;

    this.patch(difficulty, (mode) => ({
      wins: mode.wins + 1,
      attempts: mode.attempts,
      bestTimeMs: isRecord ? timeMs : mode.bestTimeMs,
    }));

    return isRecord;
  }

  private patch(difficulty: Difficulty, update: (mode: ModeStats) => ModeStats): void {
    const next = {
      ...this.data(),
      [difficulty]: update(this.data()[difficulty]),
    };
    this.data.set(next);
    this.save(next);
  }

  private load(): GameStats {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { easy: { ...EMPTY_MODE }, hard: { ...EMPTY_MODE } };
      }
      const parsed = JSON.parse(raw) as Partial<GameStats>;
      return {
        easy: { ...EMPTY_MODE, ...parsed.easy },
        hard: { ...EMPTY_MODE, ...parsed.hard },
      };
    } catch {
      return { easy: { ...EMPTY_MODE }, hard: { ...EMPTY_MODE } };
    }
  }

  private save(stats: GameStats): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore quota / privacy errors.
    }
  }
}

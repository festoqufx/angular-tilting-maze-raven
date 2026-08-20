export interface Point {
  x: number;
  y: number;
}

export interface Ball {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  nextX: number;
  nextY: number;
}

export interface Wall {
  x: number;
  y: number;
  horizontal: boolean;
  length: number;
}

export interface Hole {
  x: number;
  y: number;
  hit: boolean;
}

export interface WallDef {
  column: number;
  row: number;
  horizontal: boolean;
  length: number;
}

export interface CellPos {
  column: number;
  row: number;
}

export type MessageSeverity = 'info' | 'success' | 'error' | 'warn' | 'secondary';
export type GameStatus = 'idle' | 'playing' | 'paused' | 'won' | 'lost';
export type Difficulty = 'easy' | 'hard';

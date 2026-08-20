import { CellPos, Hole, Wall, WallDef } from './models';

export const PATH_W = 25;
export const WALL_W = 10;
export const BALL_SIZE = 10;
export const HOLE_SIZE = 18;
export const MAZE_WIDTH = 350;
export const MAZE_HEIGHT = 315;
export const END_SIZE = 65;
export const MAX_VELOCITY = 1.5;
export const GRAVITY = 2;
export const FRICTION = 0.01;
export const JOYSTICK_LIMIT = 15;

const WALL_DEFS: WallDef[] = [
  { column: 0, row: 0, horizontal: true, length: 10 },
  { column: 0, row: 0, horizontal: false, length: 9 },
  { column: 0, row: 9, horizontal: true, length: 10 },
  { column: 10, row: 0, horizontal: false, length: 9 },
  { column: 0, row: 6, horizontal: true, length: 1 },
  { column: 0, row: 8, horizontal: true, length: 1 },
  { column: 1, row: 1, horizontal: true, length: 2 },
  { column: 1, row: 7, horizontal: true, length: 1 },
  { column: 2, row: 2, horizontal: true, length: 2 },
  { column: 2, row: 4, horizontal: true, length: 1 },
  { column: 2, row: 5, horizontal: true, length: 1 },
  { column: 2, row: 6, horizontal: true, length: 1 },
  { column: 3, row: 3, horizontal: true, length: 1 },
  { column: 3, row: 8, horizontal: true, length: 3 },
  { column: 4, row: 6, horizontal: true, length: 1 },
  { column: 5, row: 2, horizontal: true, length: 2 },
  { column: 5, row: 7, horizontal: true, length: 1 },
  { column: 6, row: 1, horizontal: true, length: 1 },
  { column: 6, row: 6, horizontal: true, length: 2 },
  { column: 7, row: 3, horizontal: true, length: 2 },
  { column: 7, row: 7, horizontal: true, length: 2 },
  { column: 8, row: 1, horizontal: true, length: 1 },
  { column: 8, row: 2, horizontal: true, length: 1 },
  { column: 8, row: 3, horizontal: true, length: 1 },
  { column: 8, row: 4, horizontal: true, length: 2 },
  { column: 8, row: 8, horizontal: true, length: 2 },
  { column: 1, row: 1, horizontal: false, length: 2 },
  { column: 1, row: 4, horizontal: false, length: 2 },
  { column: 2, row: 2, horizontal: false, length: 2 },
  { column: 2, row: 5, horizontal: false, length: 1 },
  { column: 2, row: 7, horizontal: false, length: 2 },
  { column: 3, row: 0, horizontal: false, length: 1 },
  { column: 3, row: 4, horizontal: false, length: 1 },
  { column: 3, row: 6, horizontal: false, length: 2 },
  { column: 4, row: 1, horizontal: false, length: 2 },
  { column: 4, row: 6, horizontal: false, length: 1 },
  { column: 5, row: 0, horizontal: false, length: 2 },
  { column: 5, row: 6, horizontal: false, length: 1 },
  { column: 5, row: 8, horizontal: false, length: 1 },
  { column: 6, row: 4, horizontal: false, length: 1 },
  { column: 6, row: 6, horizontal: false, length: 1 },
  { column: 7, row: 1, horizontal: false, length: 4 },
  { column: 7, row: 7, horizontal: false, length: 2 },
  { column: 8, row: 2, horizontal: false, length: 1 },
  { column: 8, row: 4, horizontal: false, length: 2 },
  { column: 9, row: 1, horizontal: false, length: 1 },
  { column: 9, row: 5, horizontal: false, length: 2 },
];

const HOLE_DEFS: CellPos[] = [
  { column: 0, row: 5 },
  { column: 2, row: 0 },
  { column: 2, row: 4 },
  { column: 4, row: 6 },
  { column: 6, row: 2 },
  { column: 6, row: 8 },
  { column: 8, row: 1 },
  { column: 8, row: 2 },
];

export const BALL_STARTS: CellPos[] = [
  { column: 0, row: 0 },
  { column: 9, row: 0 },
  { column: 0, row: 8 },
  { column: 9, row: 8 },
];

export const WALLS: Wall[] = WALL_DEFS.map((wall) => ({
  x: wall.column * (PATH_W + WALL_W),
  y: wall.row * (PATH_W + WALL_W),
  horizontal: wall.horizontal,
  length: wall.length * (PATH_W + WALL_W),
}));

export function createHoles(): Hole[] {
  return HOLE_DEFS.map((hole) => ({
    x: hole.column * (WALL_W + PATH_W) + (WALL_W / 2 + PATH_W / 2),
    y: hole.row * (WALL_W + PATH_W) + (WALL_W / 2 + PATH_W / 2),
    hit: false,
  }));
}

export function cellToCenter(cell: CellPos): { x: number; y: number } {
  return {
    x: cell.column * (WALL_W + PATH_W) + (WALL_W / 2 + PATH_W / 2),
    y: cell.row * (WALL_W + PATH_W) + (WALL_W / 2 + PATH_W / 2),
  };
}

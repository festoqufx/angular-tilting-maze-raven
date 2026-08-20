import {
  ChangeDetectorRef,
  Component,
  HostListener,
  NgZone,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { SelectButton } from 'primeng/selectbutton';
import { Tag } from 'primeng/tag';
import { Toolbar } from 'primeng/toolbar';
import { Tooltip } from 'primeng/tooltip';
import { AudioService } from '../core/audio.service';
import { StatsService } from '../core/stats.service';
import { ThemeService } from '../core/theme.service';
import { formatTime } from '../core/time';
import {
  BALL_SIZE,
  BALL_STARTS,
  END_SIZE,
  FRICTION,
  GRAVITY,
  HOLE_SIZE,
  JOYSTICK_LIMIT,
  MAZE_HEIGHT,
  MAZE_WIDTH,
  MAX_VELOCITY,
  WALL_W,
  WALLS,
  cellToCenter,
  createHoles,
} from './data';
import { Ball, Difficulty, GameStatus, Hole, Wall } from './models';
import { closestItCanBe, distance2D, minmax, rollAroundCap, slow } from './physics';

@Component({
  selector: 'app-maze',
  imports: [FormsModule, Button, Dialog, SelectButton, Tag, Toolbar, Tooltip],
  templateUrl: './maze.html',
  styleUrl: './maze.css',
})
export class Maze implements OnInit, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly zone = inject(NgZone);
  readonly theme = inject(ThemeService);
  readonly stats = inject(StatsService);
  readonly audio = inject(AudioService);
  readonly formatTime = formatTime;

  readonly walls: Wall[] = WALLS;
  readonly wallW = WALL_W;
  readonly mazeWidth = MAZE_WIDTH;
  readonly mazeHeight = MAZE_HEIGHT;
  readonly difficulties: { label: string; value: Difficulty }[] = [
    { label: 'Easy', value: 'easy' },
    { label: 'Hard', value: 'hard' },
  ];

  difficulty: Difficulty = 'easy';
  status: GameStatus = 'idle';
  balls: Ball[] = [];
  holes: Hole[] = [];
  helpVisible = false;
  isNewRecord = false;
  elapsedMs = 0;
  mazeScale = 1;
  joystickX = 0;
  joystickY = 0;
  mazeRotateX = 0;
  mazeRotateY = 0;

  private gameInProgress = false;
  private previousTimestamp?: number;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerId: number | null = null;
  private accelerationX?: number;
  private accelerationY?: number;
  private frictionX?: number;
  private frictionY?: number;
  private rafId?: number;
  private startedAt = 0;
  private elapsedBeforePause = 0;
  private readonly heldKeys = new Set<string>();

  get hardMode(): boolean {
    return this.difficulty === 'hard';
  }

  get modeStats() {
    return this.stats.data()[this.difficulty];
  }

  get statusLabel(): string {
    switch (this.status) {
      case 'won':
        return this.isNewRecord
          ? `New best time ${formatTime(this.elapsedMs)}. Press Reset or Space to play again.`
          : `You did it in ${formatTime(this.elapsedMs)}. Press Reset or Space to play again.`;
      case 'lost':
        return 'A ball fell into a pit. Press Reset or Space to try again.';
      case 'paused':
        return 'Paused. Press the stick, P, or Resume.';
      case 'playing':
        return 'Tilt the board and roll every ball into the dashed circle.';
      default:
        return this.hardMode
          ? 'Press the stick to start. Avoid the pits.'
          : 'Press the stick to start. Move every ball to the center.';
    }
  }

  constructor() {
    this.resetGame();
  }

  ngOnInit(): void {
    this.updateScale();
  }

  ngOnDestroy(): void {
    this.cancelLoop();
  }

  onDifficultyChange(value: Difficulty): void {
    this.difficulty = value;
    this.resetGame();
  }

  startFromPointer(event: PointerEvent): void {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }

    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.pointerId = event.pointerId;
    this.pointerStartX = event.clientX - this.joystickX;
    this.pointerStartY = event.clientY - this.joystickY;

    if (this.status === 'paused') {
      this.resumeGame();
      return;
    }

    if (this.gameInProgress) {
      return;
    }

    this.beginPlay();
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.gameInProgress || this.pointerId !== event.pointerId) {
      return;
    }

    this.applyTilt(
      -minmax(this.pointerStartX - event.clientX, JOYSTICK_LIMIT),
      -minmax(this.pointerStartY - event.clientY, JOYSTICK_LIMIT),
    );
  }

  onPointerUp(event: PointerEvent): void {
    if (this.pointerId === event.pointerId) {
      this.pointerId = null;
    }
  }

  togglePause(): void {
    if (this.status === 'playing') {
      this.pauseGame();
    } else if (this.status === 'paused') {
      this.resumeGame();
    }
  }

  resetGame(): void {
    this.cancelLoop();
    this.previousTimestamp = undefined;
    this.gameInProgress = false;
    this.status = 'idle';
    this.accelerationX = undefined;
    this.accelerationY = undefined;
    this.frictionX = undefined;
    this.frictionY = undefined;
    this.joystickX = 0;
    this.joystickY = 0;
    this.mazeRotateX = 0;
    this.mazeRotateY = 0;
    this.isNewRecord = false;
    this.elapsedMs = 0;
    this.elapsedBeforePause = 0;
    this.pointerId = null;
    this.heldKeys.clear();
    this.balls = BALL_STARTS.map((cell) => {
      const center = cellToCenter(cell);
      return {
        x: center.x,
        y: center.y,
        velocityX: 0,
        velocityY: 0,
        nextX: center.x,
        nextY: center.y,
      };
    });
    this.holes = this.hardMode ? createHoles() : [];
  }

  @HostListener('window:resize')
  updateScale(): void {
    const width = Math.min(window.innerWidth - 32, MAZE_WIDTH);
    this.mazeScale = Math.max(0.72, width / MAZE_WIDTH);
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    this.onPointerMove(event);
  }

  @HostListener('window:pointerup', ['$event'])
  @HostListener('window:pointercancel', ['$event'])
  onWindowPointerUp(event: PointerEvent): void {
    this.onPointerUp(event);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.helpVisible && event.key === 'Escape') {
      this.helpVisible = false;
      return;
    }

    const key = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      event.preventDefault();
      this.heldKeys.add(key);
      if (this.status === 'idle') {
        this.beginPlay();
      } else if (this.status === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (![' ', 'H', 'h', 'E', 'e', 'P', 'p', 'T', 't', 'M', 'm', 'Escape'].includes(key)) {
      return;
    }

    event.preventDefault();

    if (key === ' ') {
      this.resetGame();
      return;
    }
    if (key === 'Escape' && this.status === 'playing') {
      this.pauseGame();
      return;
    }
    if (key === 'P' || key === 'p') {
      this.togglePause();
      return;
    }
    if (key === 'T' || key === 't') {
      this.theme.toggle();
      return;
    }
    if (key === 'M' || key === 'm') {
      this.audio.toggle();
      return;
    }
    if (key === 'H' || key === 'h') {
      this.difficulty = 'hard';
      this.resetGame();
      return;
    }
    if (key === 'E' || key === 'e') {
      this.difficulty = 'easy';
      this.resetGame();
    }
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    this.heldKeys.delete(event.key);
  }

  private beginPlay(): void {
    this.stats.startAttempt(this.difficulty);
    this.audio.play('start');
    this.gameInProgress = true;
    this.status = 'playing';
    this.isNewRecord = false;
    this.elapsedMs = 0;
    this.elapsedBeforePause = 0;
    this.startedAt = performance.now();
    this.previousTimestamp = undefined;
    this.startLoop();
  }

  private pauseGame(): void {
    if (this.status !== 'playing') {
      return;
    }
    this.status = 'paused';
    this.gameInProgress = false;
    this.elapsedBeforePause = this.elapsedMs;
    this.cancelLoop();
    this.audio.play('pause');
  }

  private resumeGame(): void {
    if (this.status !== 'paused') {
      return;
    }
    this.status = 'playing';
    this.gameInProgress = true;
    this.startedAt = performance.now() - this.elapsedBeforePause;
    this.previousTimestamp = undefined;
    this.startLoop();
  }

  private applyTilt(deltaX: number, deltaY: number): void {
    this.joystickX = deltaX;
    this.joystickY = deltaY;
    this.mazeRotateY = deltaX * 0.8;
    this.mazeRotateX = deltaY * 0.8;
    this.accelerationX = GRAVITY * Math.sin((this.mazeRotateY / 180) * Math.PI);
    this.accelerationY = GRAVITY * Math.sin((this.mazeRotateX / 180) * Math.PI);
    this.frictionX = GRAVITY * Math.cos((this.mazeRotateY / 180) * Math.PI) * FRICTION;
    this.frictionY = GRAVITY * Math.cos((this.mazeRotateX / 180) * Math.PI) * FRICTION;
  }

  private applyKeyboardTilt(): void {
    if (this.pointerId !== null || this.heldKeys.size === 0) {
      return;
    }

    const x =
      (this.heldKeys.has('ArrowRight') ? JOYSTICK_LIMIT : 0) -
      (this.heldKeys.has('ArrowLeft') ? JOYSTICK_LIMIT : 0);
    const y =
      (this.heldKeys.has('ArrowDown') ? JOYSTICK_LIMIT : 0) -
      (this.heldKeys.has('ArrowUp') ? JOYSTICK_LIMIT : 0);
    this.applyTilt(x, y);
  }

  private startLoop(): void {
    this.zone.runOutsideAngular(() => {
      this.rafId = requestAnimationFrame((timestamp) => this.main(timestamp));
    });
  }

  private cancelLoop(): void {
    if (this.rafId !== undefined) {
      cancelAnimationFrame(this.rafId);
      this.rafId = undefined;
    }
  }

  private main(timestamp: number): void {
    if (!this.gameInProgress) {
      return;
    }

    this.applyKeyboardTilt();
    this.elapsedMs = timestamp - this.startedAt;

    if (this.previousTimestamp === undefined) {
      this.previousTimestamp = timestamp;
      this.cdr.detectChanges();
      this.rafId = requestAnimationFrame((next) => this.main(next));
      return;
    }

    const timeElapsed = (timestamp - this.previousTimestamp) / 16;

    if (this.accelerationX !== undefined && this.accelerationY !== undefined) {
      const velocityChangeX = this.accelerationX * timeElapsed;
      const velocityChangeY = this.accelerationY * timeElapsed;
      const frictionDeltaX = (this.frictionX ?? 0) * timeElapsed;
      const frictionDeltaY = (this.frictionY ?? 0) * timeElapsed;

      for (const ball of this.balls) {
        if (velocityChangeX === 0) {
          ball.velocityX = slow(ball.velocityX, frictionDeltaX);
        } else {
          ball.velocityX += velocityChangeX;
          ball.velocityX -= Math.sign(velocityChangeX) * frictionDeltaX;
          ball.velocityX = minmax(ball.velocityX, MAX_VELOCITY);
        }

        if (velocityChangeY === 0) {
          ball.velocityY = slow(ball.velocityY, frictionDeltaY);
        } else {
          ball.velocityY += velocityChangeY;
          ball.velocityY -= Math.sign(velocityChangeY) * frictionDeltaY;
          ball.velocityY = minmax(ball.velocityY, MAX_VELOCITY);
        }

        ball.nextX = ball.x + ball.velocityX;
        ball.nextY = ball.y + ball.velocityY;
        this.resolveWallCollisions(ball);

        if (this.hardMode && this.fellInHole(ball)) {
          this.status = 'lost';
          this.gameInProgress = false;
          this.audio.play('lose');
          this.cdr.detectChanges();
          return;
        }

        ball.x += ball.velocityX;
        ball.y += ball.velocityY;
      }
    }

    if (this.hasWon()) {
      this.status = 'won';
      this.gameInProgress = false;
      this.isNewRecord = this.stats.finishWin(this.difficulty, this.elapsedMs);
      this.audio.play('win');
      this.cdr.detectChanges();
      return;
    }

    this.previousTimestamp = timestamp;
    this.cdr.detectChanges();
    this.rafId = requestAnimationFrame((next) => this.main(next));
  }

  private resolveWallCollisions(ball: Ball): void {
    for (const wall of this.walls) {
      if (wall.horizontal) {
        if (
          ball.nextY + BALL_SIZE / 2 >= wall.y - WALL_W / 2 &&
          ball.nextY - BALL_SIZE / 2 <= wall.y + WALL_W / 2
        ) {
          const wallStart = { x: wall.x, y: wall.y };
          const wallEnd = { x: wall.x + wall.length, y: wall.y };

          if (ball.nextX + BALL_SIZE / 2 >= wallStart.x - WALL_W / 2 && ball.nextX < wallStart.x) {
            this.collideCap(wallStart, ball);
          }
          if (ball.nextX - BALL_SIZE / 2 <= wallEnd.x + WALL_W / 2 && ball.nextX > wallEnd.x) {
            this.collideCap(wallEnd, ball);
          }
          if (ball.nextX >= wallStart.x && ball.nextX <= wallEnd.x) {
            ball.nextY =
              ball.nextY < wall.y
                ? wall.y - WALL_W / 2 - BALL_SIZE / 2
                : wall.y + WALL_W / 2 + BALL_SIZE / 2;
            ball.y = ball.nextY;
            ball.velocityY = -ball.velocityY / 3;
          }
        }
      } else if (
        ball.nextX + BALL_SIZE / 2 >= wall.x - WALL_W / 2 &&
        ball.nextX - BALL_SIZE / 2 <= wall.x + WALL_W / 2
      ) {
        const wallStart = { x: wall.x, y: wall.y };
        const wallEnd = { x: wall.x, y: wall.y + wall.length };

        if (ball.nextY + BALL_SIZE / 2 >= wallStart.y - WALL_W / 2 && ball.nextY < wallStart.y) {
          this.collideCap(wallStart, ball);
        }
        if (ball.nextY - BALL_SIZE / 2 <= wallEnd.y + WALL_W / 2 && ball.nextY > wallEnd.y) {
          this.collideCap(wallEnd, ball);
        }
        if (ball.nextY >= wallStart.y && ball.nextY <= wallEnd.y) {
          ball.nextX =
            ball.nextX < wall.x
              ? wall.x - WALL_W / 2 - BALL_SIZE / 2
              : wall.x + WALL_W / 2 + BALL_SIZE / 2;
          ball.x = ball.nextX;
          ball.velocityX = -ball.velocityX / 3;
        }
      }
    }
  }

  private collideCap(cap: { x: number; y: number }, ball: Ball): void {
    const distance = distance2D(cap, { x: ball.nextX, y: ball.nextY });
    if (distance < BALL_SIZE / 2 + WALL_W / 2) {
      const closest = closestItCanBe(cap, { x: ball.nextX, y: ball.nextY }, WALL_W, BALL_SIZE);
      Object.assign(ball, rollAroundCap(cap, { ...ball, x: closest.x, y: closest.y }, WALL_W, BALL_SIZE));
    }
  }

  private fellInHole(ball: Ball): boolean {
    for (const hole of this.holes) {
      if (distance2D(hole, { x: ball.nextX, y: ball.nextY }) <= HOLE_SIZE / 2) {
        hole.hit = true;
        return true;
      }
    }
    return false;
  }

  private hasWon(): boolean {
    const center = { x: MAZE_WIDTH / 2, y: MAZE_HEIGHT / 2 };
    return this.balls.every((ball) => distance2D(ball, center) < END_SIZE / 2);
  }
}

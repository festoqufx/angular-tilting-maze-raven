import { Ball, Point } from './models';

export function minmax(value: number, limit: number): number {
  return Math.max(Math.min(value, limit), -limit);
}

export function distance2D(p1: Point, p2: Point): number {
  return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
}

export function getAngle(p1: Point, p2: Point): number {
  let angle = Math.atan((p2.y - p1.y) / (p2.x - p1.x));
  if (p2.x - p1.x < 0) {
    angle += Math.PI;
  }
  return angle;
}

export function closestItCanBe(
  cap: Point,
  ball: Point,
  wallW: number,
  ballSize: number,
): Point {
  const angle = getAngle(cap, ball);
  const deltaX = Math.cos(angle) * (wallW / 2 + ballSize / 2);
  const deltaY = Math.sin(angle) * (wallW / 2 + ballSize / 2);
  return { x: cap.x + deltaX, y: cap.y + deltaY };
}

export function rollAroundCap(
  cap: Point,
  ball: Ball,
  wallW: number,
  ballSize: number,
): Ball {
  const impactAngle = getAngle(ball, cap);
  const heading = getAngle({ x: 0, y: 0 }, { x: ball.velocityX, y: ball.velocityY });
  const impactHeadingAngle = impactAngle - heading;
  const velocityMagnitude = distance2D({ x: 0, y: 0 }, { x: ball.velocityX, y: ball.velocityY });
  const velocityMagnitudeDiagonalToTheImpact = Math.sin(impactHeadingAngle) * velocityMagnitude;
  const closestDistance = wallW / 2 + ballSize / 2;
  const rotationAngle = Math.atan(velocityMagnitudeDiagonalToTheImpact / closestDistance);
  const deltaFromCap = {
    x: Math.cos(impactAngle + Math.PI - rotationAngle) * closestDistance,
    y: Math.sin(impactAngle + Math.PI - rotationAngle) * closestDistance,
  };

  const x = ball.x;
  const y = ball.y;
  const velocityX = ball.x - (cap.x + deltaFromCap.x);
  const velocityY = ball.y - (cap.y + deltaFromCap.y);

  return {
    x,
    y,
    velocityX,
    velocityY,
    nextX: x + velocityX,
    nextY: y + velocityY,
  };
}

export function slow(number: number, difference: number): number {
  if (Math.abs(number) <= difference) {
    return 0;
  }
  if (number > difference) {
    return number - difference;
  }
  return number + difference;
}

import Matter from 'matter-js';

function normalizeAngle(a: number): number {
  return ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function angleDiff(a: number, b: number): number {
  const d = normalizeAngle(a - b);
  return d > Math.PI ? d - 2 * Math.PI : d;
}

export function isExitingThroughGap(
  bx: number,
  by: number,
  cx: number,
  cy: number,
  arenaRadius: number,
  gapCenterAngle: number,
  gapDegrees: number,
): boolean {
  const dx = bx - cx;
  const dy = by - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist <= arenaRadius) return false;

  // Use screen-clockwise convention: negate dy so angles increase clockwise with y-down
  const ballAngle = normalizeAngle(Math.atan2(-dy, dx));
  const gapHalf = (gapDegrees * Math.PI) / 180 / 2;
  return Math.abs(angleDiff(ballAngle, gapCenterAngle)) <= gapHalf;
}

export function checkBallExits(
  bodies: Matter.Body[],
  cx: number,
  cy: number,
  arenaRadius: number,
  gapCenterAngle: number,
  gapDegrees: number,
): Matter.Body[] {
  return bodies.filter(b =>
    isExitingThroughGap(b.position.x, b.position.y, cx, cy, arenaRadius, gapCenterAngle, gapDegrees)
  );
}

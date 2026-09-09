import Matter from 'matter-js';
import { CONFIG } from '../config';

export interface ArenaWall {
  bodies: Matter.Body[];
  gapStartAngle: number;
  gapEndAngle: number;
}

function normalizeAngle(a: number): number {
  return ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function isInGapRange(angle: number, gapStart: number, gapEnd: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(gapStart);
  const e = normalizeAngle(gapEnd);
  if (s <= e) return a >= s && a <= e;
  // wrap-around case
  return a >= s || a <= e;
}

export function buildArena(
  world: Matter.World,
  cx: number,
  cy: number,
  radius: number,
): ArenaWall {
  const N = CONFIG.WALL_SEGMENTS;
  const gapHalf = (CONFIG.GAP_DEGREES * Math.PI) / 180 / 2;
  const gapStart = CONFIG.GAP_ANGLE - gapHalf;
  const gapEnd = CONFIG.GAP_ANGLE + gapHalf;

  const segLength = (2 * Math.PI * radius) / N * 1.05; // slight overlap
  const bodies: Matter.Body[] = [];

  for (let i = 0; i < N; i++) {
    const angle = (i / N) * 2 * Math.PI;
    if (isInGapRange(angle, gapStart, gapEnd)) continue;

    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);

    const body = Matter.Bodies.rectangle(x, y, segLength, CONFIG.WALL_THICKNESS, {
      isStatic: true,
      angle: angle + Math.PI / 2,
      restitution: CONFIG.RESTITUTION,
      friction: CONFIG.FRICTION,
      frictionStatic: 0,
      label: 'wall',
    });
    bodies.push(body);
  }

  Matter.World.add(world, bodies);

  return { bodies, gapStartAngle: gapStart, gapEndAngle: gapEnd };
}

export function removeArena(world: Matter.World, arena: ArenaWall): void {
  Matter.World.remove(world, arena.bodies);
}

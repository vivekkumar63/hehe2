import { describe, it, expect } from 'vitest';
import {
  createPicker, ELIM_LINES, START_LINES, STAGE_LINES, WINNER_LINES, IDLE_LINES,
  CTA_LINES, RESPAWN_LINES, ALREADY_IN_LINES, GREETING_LINES,
} from '../../src/game/commentary-lines';

const POOLS: Record<string, readonly string[]> = {
  elim: ELIM_LINES, start: START_LINES, winner: WINNER_LINES, idle: IDLE_LINES, cta: CTA_LINES,
  respawn: RESPAWN_LINES, alreadyIn: ALREADY_IN_LINES, greeting: GREETING_LINES,
  stage10: STAGE_LINES[10], stage5: STAGE_LINES[5], stage3: STAGE_LINES[3], stage2: STAGE_LINES[2],
};

describe('commentary pools', () => {
  for (const [name, pool] of Object.entries(POOLS)) {
    it(`${name} has 30+ unique lines`, () => {
      expect(pool.length).toBeGreaterThanOrEqual(30);
      expect(new Set(pool).size).toBe(pool.length);
    });
  }
  it('placeholders match each situation', () => {
    for (const l of [...ELIM_LINES, ...WINNER_LINES]) expect(l).toContain('{c}');
    for (const l of [...RESPAWN_LINES, ...ALREADY_IN_LINES]) { expect(l).toContain('{c}'); expect(l).toContain('{u}'); }
    for (const l of GREETING_LINES) expect(l).toContain('{u}');
  });
});

describe('createPicker', () => {
  it('uses every line once before repeating, and never repeats back to back', () => {
    const pool = ['a', 'b', 'c', 'd'];
    const pick = createPicker(pool);
    let prev = '';
    for (let round = 0; round < 50; round++) {
      const seen = Array.from({ length: pool.length }, pick);
      expect(new Set(seen).size).toBe(pool.length);
      expect(seen[0]).not.toBe(prev);
      prev = seen[seen.length - 1];
    }
  });
});

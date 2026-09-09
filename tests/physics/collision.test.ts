import { describe, it, expect } from 'vitest';
import { isExitingThroughGap } from '../../src/physics/collision';

describe('isExitingThroughGap', () => {
  const cx = 540, cy = 850, r = 460;
  // GAP_ANGLE = π/2 = bottom of circle in screen space (y increases downward)
  const gapCenterAngle = Math.PI / 2;
  const gapDegrees = 36;

  it('returns false for ball inside arena', () => {
    expect(isExitingThroughGap(cx, cy, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns false for ball outside arena but NOT in gap', () => {
    // Ball above arena (y < cy) — angle = -π/2 = 3π/2, opposite of gap
    const bx = cx;
    const by = cy - r - 50;
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns true for ball outside arena in gap zone', () => {
    // Ball below arena (y > cy) — angle = π/2, matches gap center
    const bx = cx;
    const by = cy + r + 50;
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns true for ball slightly outside in gap edge', () => {
    // Ball at π/2 + 15° (within 18° gap half) — screen space y-down convention
    const angle = gapCenterAngle + (15 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy + (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns false for ball outside at gap edge but beyond gap', () => {
    // Ball at π/2 + 20° (beyond 18° gap half)
    const angle = gapCenterAngle + (20 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy + (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });
});

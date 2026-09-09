import { describe, it, expect } from 'vitest';
import { isExitingThroughGap } from '../../src/physics/collision';

describe('isExitingThroughGap', () => {
  const cx = 540, cy = 850, r = 460;
  const gapCenterAngle = (3 * Math.PI) / 2; // 270° = bottom
  const gapDegrees = 36;

  it('returns false for ball inside arena', () => {
    // Ball at center of arena
    expect(isExitingThroughGap(cx, cy, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns false for ball outside arena but NOT in gap', () => {
    // Ball outside at top (90°) — not in gap at bottom (270°)
    const bx = cx;
    const by = cy - r - 50; // above arena
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns true for ball outside arena in gap zone', () => {
    // Ball below arena at 270° (straight down from center)
    const bx = cx;
    const by = cy + r + 50; // below arena, in gap zone
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns true for ball slightly outside in gap edge', () => {
    // Ball at 270° + 15° (within 18° gap half) — screen clockwise convention: y = cy - sin(angle)*(r+30)
    const angle = gapCenterAngle + (15 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy - (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns false for ball outside at gap edge but beyond gap', () => {
    // Ball at 270° + 20° (beyond 18° gap half) — screen clockwise convention: y = cy - sin(angle)*(r+30)
    const angle = gapCenterAngle + (20 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy - (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });
});

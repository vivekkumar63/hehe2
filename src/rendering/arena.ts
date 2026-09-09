// src/rendering/arena.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { GlowFilter } from 'pixi-filters';
import { CONFIG } from '../config';

export interface ArenaRenderer {
  container: Container;
  setAccentColor(color: number): void;
  setGapAngle(angle: number): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createArenaRenderer(): ArenaRenderer {
  const container = new Container();

  const cx = CONFIG.ARENA_CENTER_X;
  const cy = CONFIG.ARENA_CENTER_Y;
  const r  = CONFIG.ARENA_RADIUS;

  let accentColor: number = CONFIG.ACCENT_COLORS[0];
  let gapCenter  = CONFIG.GAP_ANGLE;

  function gapHalf() { return (CONFIG.GAP_DEGREES * Math.PI) / 180 / 2; }
  function gapStart() { return gapCenter - gapHalf(); }
  function gapEnd()   { return gapCenter + gapHalf(); }

  // Inner fill (very dark, slightly lit)
  const innerFill = new Graphics();
  innerFill.circle(cx, cy, r - 6).fill({ color: 0x020c1e, alpha: 1 });
  container.addChild(innerFill);

  // Arena arc ring (skips gap)
  const ring = new Graphics();
  container.addChild(ring);

  // Energy pulse ring (slightly outside)
  const pulse = new Graphics();
  container.addChild(pulse);

  // Gap marker
  const gapMarker = new Graphics();
  container.addChild(gapMarker);

  const glow = new GlowFilter({ color: accentColor, distance: 20, outerStrength: 1.5, innerStrength: 0 });
  ring.filters = [glow];

  function drawRing() {
    const gs = gapStart();
    const ge = gapEnd();
    ring.clear();
    ring.setStrokeStyle({ width: 6, color: accentColor, alpha: 1 });
    ring.arc(cx, cy, r, ge, gs + 2 * Math.PI);
    ring.stroke();
    ring.setStrokeStyle({ width: 2, color: 0xc0d8ff, alpha: 0.4 });
    ring.arc(cx, cy, r - 8, ge, gs + 2 * Math.PI);
    ring.stroke();
  }

  function drawGapMarker() {
    const gs = gapStart();
    const ge = gapEnd();
    gapMarker.clear();

    // Gap edge indicator lines
    gapMarker.setStrokeStyle({ width: 4, color: 0xff4400, alpha: 1 });
    const edgeLen = 30;
    for (const edgeAngle of [gs, ge]) {
      const ex  = cx + r * Math.cos(edgeAngle);
      const ey  = cy + r * Math.sin(edgeAngle);
      const ex2 = cx + (r + edgeLen) * Math.cos(edgeAngle);
      const ey2 = cy + (r + edgeLen) * Math.sin(edgeAngle);
      gapMarker.moveTo(ex, ey).lineTo(ex2, ey2);
    }
    gapMarker.stroke();

    // Arrow pointing outward at gap center
    const arrowX = cx + (r + 45) * Math.cos(gapCenter);
    const arrowY = cy + (r + 45) * Math.sin(gapCenter);
    gapMarker.setStrokeStyle({ width: 3, color: 0xff6600, alpha: 0.9 });
    gapMarker.moveTo(
      arrowX - 12 * Math.cos(gapCenter - Math.PI / 6),
      arrowY - 12 * Math.sin(gapCenter - Math.PI / 6),
    ).lineTo(arrowX, arrowY).lineTo(
      arrowX - 12 * Math.cos(gapCenter + Math.PI / 6),
      arrowY - 12 * Math.sin(gapCenter + Math.PI / 6),
    );
    gapMarker.stroke();
  }

  drawRing();
  drawGapMarker();

  let elapsed = 0;

  return {
    container,

    setAccentColor(color: number) {
      accentColor = color;
      glow.color = color;
      drawRing();
    },

    setGapAngle(angle: number) {
      gapCenter = angle;
      drawRing();
      drawGapMarker();
    },

    update(ticker: Ticker) {
      elapsed = (elapsed + ticker.deltaMS) % 3000;
      const t = elapsed / 1000;
      const pulseAlpha = 0.15 + 0.1 * Math.sin(t * (2 * Math.PI) / 3);

      const gs = gapStart();
      const ge = gapEnd();
      pulse.clear();
      pulse.setStrokeStyle({ width: 12, color: accentColor, alpha: pulseAlpha });
      pulse.arc(cx, cy, r + 4, ge, gs + 2 * Math.PI);
      pulse.stroke();
    },

    destroy: () => container.destroy({ children: true }),
  };
}

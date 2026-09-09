// src/rendering/background.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  alpha: number;
  baseAlpha: number;
  size: number;
  phase: number;
}

export interface Background {
  container: Container;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createBackground(): Background {
  const container = new Container();
  const g = new Graphics();
  container.addChild(g);

  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  // Gradient background via multiple rectangles
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const alpha = 0.03 + t * 0.02;
    // Navy to slightly darker navy
    g.rect(0, (H / steps) * i, W, H / steps + 1)
      .fill({ color: 0x020c1e, alpha });
  }

  // Grid lines
  const gridSpacing = 80;
  g.setStrokeStyle({ width: 1, color: 0x1a3a6e, alpha: 0.06 });
  for (let y = 0; y < H; y += gridSpacing) {
    g.moveTo(0, y).lineTo(W, y);
  }
  for (let x = 0; x < W; x += gridSpacing) {
    g.moveTo(x, 0).lineTo(x, H);
  }
  g.stroke();

  // Stadium corner lights (4 radial blobs)
  const lightRadius = 380;
  const lights = [
    { x: -80, y: -80 },
    { x: W + 80, y: -80 },
    { x: -80, y: H + 80 },
    { x: W + 80, y: H + 80 },
  ];
  lights.forEach(({ x, y }) => {
    for (let r = lightRadius; r > 0; r -= 30) {
      const a = (1 - r / lightRadius) * 0.04;
      g.circle(x, y, r).fill({ color: 0x0044aa, alpha: a });
    }
  });

  // Ambient floating particles
  const PARTICLE_COUNT = 80;
  const particles: Particle[] = [];
  const pGraphics = new Graphics();
  container.addChild(pGraphics);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: 0,
      baseAlpha: 0.1 + Math.random() * 0.2,
      size: 1 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    });
  }

  let elapsed = 0;

  function update(ticker: Ticker) {
    // Wrap at one full animation cycle (~7854ms) to prevent float precision loss on 24/7 streams
    elapsed = (elapsed + ticker.deltaMS) % 7854;
    const t = elapsed / 1000;

    pGraphics.clear();

    const tScaled = t * 0.8;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x += W;
      if (p.x > W) p.x -= W;
      if (p.y < 0) p.y += H;
      if (p.y > H) p.y -= H;

      p.alpha = p.baseAlpha * (0.5 + 0.5 * Math.sin(tScaled + p.phase));
      pGraphics.circle(p.x, p.y, p.size).fill({ color: 0x4488cc, alpha: p.alpha });
    }
  }

  return { container, update, destroy: () => container.destroy({ children: true }) };
}

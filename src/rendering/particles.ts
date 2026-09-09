// src/rendering/particles.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  rotation: number;   // tracked for future rotated-rect rendering
  rotSpeed: number;
}

export interface ParticleSystem {
  container: Container;
  spawnElimination(x: number, y: number): void;
  spawnWinnerConfetti(): void;
  update(ticker: Ticker): void;
  clear(): void;
  destroy(): void;
}

export function createParticleSystem(): ParticleSystem {
  const container = new Container();
  const graphics = new Graphics();
  container.addChild(graphics);
  let particles: Particle[] = [];

  const CONFETTI_COLORS = [
    0xff4444, 0xffaa00, 0xffff00, 0x44ff44, 0x44aaff, 0xff44ff, 0xffffff,
  ];

  function spawnElimination(x: number, y: number) {
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * 2 * Math.PI + Math.random() * 0.5;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 0.8 + Math.random() * 0.4,
        size: 2 + Math.random() * 3,
        color: 0xff4400,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.2,
      });
    }
  }

  function spawnWinnerConfetti() {
    const W = CONFIG.CANVAS_WIDTH;
    const H = CONFIG.CANVAS_HEIGHT;
    for (let i = 0; i < 500; i++) {
      const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      particles.push({
        x: Math.random() * W,
        y: -20 - Math.random() * H * 0.1,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        life: 1,
        maxLife: 2 + Math.random() * 2,
        size: 4 + Math.random() * 6,
        color,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15,
      });
    }
  }

  function update(ticker: Ticker) {
    const dt = ticker.deltaMS / 1000;
    graphics.clear();

    const surviving: Particle[] = [];
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gentle gravity for confetti
      p.life -= dt / p.maxLife;
      p.rotation += p.rotSpeed;
      if (p.life <= 0) continue;
      surviving.push(p);
      graphics.rect(
        p.x - p.size / 2,
        p.y - p.size / 2,
        p.size,
        p.size,
      ).fill({ color: p.color, alpha: Math.max(0, p.life) });
    }
    particles = surviving;
  }

  return {
    container,
    spawnElimination,
    spawnWinnerConfetti,
    update,
    clear() { particles = []; graphics.clear(); },
    destroy: () => container.destroy({ children: true }),
  };
}

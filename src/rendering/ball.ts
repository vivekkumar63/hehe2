// src/rendering/ball.ts
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { CONFIG } from '../config';
import { Country } from '../countries';

const textureCache = new Map<string, Texture>();

function generateFlagTexture(country: Country): Texture {
  const cached = textureCache.get(country.code);
  if (cached) return cached;

  const d = CONFIG.BALL_RADIUS * 2;
  const r = CONFIG.BALL_RADIUS;
  const canvas = document.createElement('canvas');
  canvas.width = d;
  canvas.height = d;
  const ctx = canvas.getContext('2d')!;

  // Clip all drawing to a circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.clip();

  // Draw horizontal stripes
  const stripeH = d / country.stripes.length;
  country.stripes.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, Math.floor(i * stripeH), d, Math.ceil(stripeH) + 1);
  });

  ctx.restore();

  const texture = Texture.from(canvas);
  textureCache.set(country.code, texture);
  return texture;
}

export interface BallSprite {
  container: Container;
  countryCode: string;
  setPosition(x: number, y: number): void;
  playExitAnimation(): Promise<void>;
  destroy(): void;
}

export function createBallSprite(country: Country): BallSprite {
  const r = CONFIG.BALL_RADIUS;
  const container = new Container();

  // Flag (canvas-generated circular stripe texture)
  const flagTex = generateFlagTexture(country);
  const flagSprite = new Sprite(flagTex);
  flagSprite.width = r * 2;
  flagSprite.height = r * 2;
  flagSprite.anchor.set(0.5);

  // Accent rim
  const accentHex = parseInt(country.accent.replace('#', ''), 16);
  const rim = new Graphics();
  rim.setStrokeStyle({ width: 2, color: accentHex, alpha: 0.85 });
  rim.circle(0, 0, r - 1).stroke();

  // Sphere shading: specular highlight
  const highlight = new Graphics();
  highlight.ellipse(-r * 0.2, -r * 0.28, r * 0.45, r * 0.32)
    .fill({ color: 0xffffff, alpha: 0.28 });

  // Sphere shading: limb shadow
  const limb = new Graphics();
  limb.ellipse(r * 0.15, r * 0.2, r * 0.5, r * 0.35)
    .fill({ color: 0x000022, alpha: 0.28 });

  container.addChild(flagSprite, limb, rim, highlight);
  container.label = country.code;

  return {
    container,
    countryCode: country.code,

    setPosition(x, y) {
      container.x = x;
      container.y = y;
    },

    async playExitAnimation() {
      const startX = container.x;
      const startY = container.y;
      const cx = CONFIG.ARENA_CENTER_X;
      const cy = CONFIG.ARENA_CENTER_Y;
      const dx = startX - cx;
      const dy = startY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      await new Promise<void>(resolve => {
        const startTime = performance.now();
        let rafId = 0;
        let done = false;

        function tick() {
          const elapsed = performance.now() - startTime;
          const progress = Math.min(elapsed / 400, 1);
          container.x = startX + ux * progress * 200;
          container.y = startY + uy * progress * 200;
          container.alpha = 1 - progress;
          if (progress >= 1) {
            done = true;
            container.parent?.removeChild(container);
            resolve();
            return;
          }
          rafId = requestAnimationFrame(tick);
        }

        rafId = requestAnimationFrame(tick);
        setTimeout(() => {
          if (done) return;
          cancelAnimationFrame(rafId);
          container.parent?.removeChild(container);
          resolve();
        }, 500);
      });
    },

    destroy() {
      container.destroy({ children: true });
    },
  };
}

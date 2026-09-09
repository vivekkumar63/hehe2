// src/rendering/ball.ts
import { Assets, Container, Graphics, Sprite, Texture, Ticker } from 'pixi.js';
import { CONFIG } from '../config';
import { Country, getFlagUrl } from '../countries';

const textureCache = new Map<string, Texture>();

async function loadFlagTexture(code: string): Promise<Texture> {
  const cached = textureCache.get(code);
  if (cached) return cached;
  const url = getFlagUrl(code);
  try {
    const tex = await Assets.load<Texture>(url);
    textureCache.set(code, tex);
    return tex;
  } catch {
    // Fallback: colored circle texture if flag fails to load
    const fallback = Texture.WHITE;
    textureCache.set(code, fallback);
    return fallback;
  }
}

export async function preloadAllFlags(countries: Country[]): Promise<void> {
  await Promise.allSettled(countries.map(c => loadFlagTexture(c.code)));
}

export interface BallSprite {
  container: Container;
  countryCode: string;
  setPosition(x: number, y: number): void;
  playExitAnimation(): Promise<void>;
  destroy(): void;
}

export async function createBallSprite(country: Country): Promise<BallSprite> {
  const r = CONFIG.BALL_RADIUS;
  const container = new Container();

  const flagTex = await loadFlagTexture(country.code);

  // Circular mask
  const mask = new Graphics();
  mask.circle(0, 0, r - 1).fill(0xffffff);

  // Flag sprite (fill the circle)
  const flagSprite = new Sprite(flagTex);
  flagSprite.width = r * 2;
  flagSprite.height = r * 2;
  flagSprite.anchor.set(0.5);
  flagSprite.mask = mask;

  // Rim
  const rim = new Graphics();
  rim.setStrokeStyle({ width: 2, color: 0xffffff, alpha: 0.5 });
  rim.circle(0, 0, r - 1).stroke();

  // Specular highlight (3D illusion)
  const highlight = new Graphics();
  highlight.ellipse(-r * 0.2, -r * 0.28, r * 0.45, r * 0.32)
    .fill({ color: 0xffffff, alpha: 0.22 });

  // Shadow
  const shadow = new Graphics();
  shadow.ellipse(r * 0.15, r * 0.2, r * 0.5, r * 0.35)
    .fill({ color: 0x000022, alpha: 0.3 });

  container.addChild(mask, flagSprite, shadow, rim, highlight);
  container.label = country.code;

  return {
    container,
    countryCode: country.code,

    setPosition(x, y) {
      container.x = x;
      container.y = y;
    },

    async playExitAnimation() {
      // Ball flies outward for 400ms then disappears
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
        let t = 0;
        function tick(ticker: Ticker) {
          t += ticker.deltaMS;
          const progress = Math.min(t / 400, 1);
          container.x = startX + ux * progress * 200;
          container.y = startY + uy * progress * 200;
          container.alpha = 1 - progress;
          if (progress >= 1) {
            container.parent?.removeChild(container);
            resolve();
          }
        }
        // Attach to global ticker temporarily
        (globalThis as unknown as { __pixiTicker?: Ticker }).__pixiTicker?.add(tick);
        setTimeout(() => {
          (globalThis as unknown as { __pixiTicker?: Ticker }).__pixiTicker?.remove(tick);
          resolve();
        }, 500);
      });
    },

    destroy() {
      container.destroy({ children: true });
    },
  };
}

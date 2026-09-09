// src/ui/winner.ts
import { Assets, Container, Graphics, Sprite, Text, TextStyle, Texture, Ticker } from 'pixi.js';
import { GlowFilter } from 'pixi-filters';
import { CONFIG } from '../config';
import { Country, getFlagUrl } from '../countries';

export interface WinnerScreen {
  container: Container;
  show(country: Country, roundNumber: number): Promise<void>;
  hide(): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createWinnerScreen(): WinnerScreen {
  const container = new Container();
  container.visible = false;

  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  // Fullscreen dark overlay
  const overlay = new Graphics();
  overlay.rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.88 });
  container.addChild(overlay);

  // Spotlight effect
  const spotlight = new Graphics();
  container.addChild(spotlight);

  function drawSpotlight(alpha: number) {
    spotlight.clear();
    const cy = H * 0.42;
    for (let r = 350; r > 0; r -= 25) {
      const a = (1 - r / 350) * alpha * 0.15;
      spotlight.circle(W / 2, cy, r).fill({ color: 0xffd700, alpha: a });
    }
  }

  // Flag sprite placeholder
  let flagContainer: Container | null = null;

  const titleStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 80,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 6,
    dropShadow: {
      color: 0xff8800,
      blur: 20,
      distance: 0,
      alpha: 1,
      angle: Math.PI / 4,
    },
  });

  const countryStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 60,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 4,
  });

  const champStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 28,
    fill: 0xaaaacc,
    letterSpacing: 2,
  });

  const titleText = new Text({ text: '🏆 VICTORY!', style: titleStyle });
  titleText.anchor.set(0.5);
  titleText.x = W / 2;
  titleText.y = H * 0.26;
  container.addChild(titleText);

  const countryText = new Text({ text: '', style: countryStyle });
  countryText.anchor.set(0.5);
  countryText.x = W / 2;
  countryText.y = H * 0.58;
  container.addChild(countryText);

  const champText = new Text({ text: '', style: champStyle });
  champText.anchor.set(0.5);
  champText.x = W / 2;
  champText.y = H * 0.64;
  container.addChild(champText);

  let elapsed = 0;
  let spotlightAlpha = 0;
  let active = false;

  return {
    container,

    async show(country, roundNumber) {
      // Remove previous flag
      if (flagContainer) {
        container.removeChild(flagContainer);
        flagContainer.destroy({ children: true });
        flagContainer = null;
      }

      countryText.text = country.name;
      champText.text = `CHAMPION OF ROUND #${roundNumber}`;

      // Load flag
      let flagTex: Texture;
      try {
        flagTex = await Assets.load<Texture>(getFlagUrl(country.code));
      } catch {
        flagTex = Texture.WHITE;
      }

      const FSIZE = 240;
      flagContainer = new Container();
      const maskG = new Graphics();
      maskG.circle(0, 0, FSIZE / 2).fill(0xffffff);
      const flagSprite = new Sprite(flagTex);
      flagSprite.width = FSIZE;
      flagSprite.height = FSIZE;
      flagSprite.anchor.set(0.5);
      flagSprite.mask = maskG;
      const rimG = new Graphics();
      rimG.setStrokeStyle({ width: 6, color: 0xffd700, alpha: 1 });
      rimG.circle(0, 0, FSIZE / 2).stroke();
      flagContainer.addChild(maskG, flagSprite, rimG);
      flagContainer.x = W / 2;
      flagContainer.y = H * 0.42;
      flagContainer.filters = [new GlowFilter({ color: 0xffd700, distance: 30, outerStrength: 2 })];
      container.addChildAt(flagContainer, container.children.indexOf(countryText));

      container.visible = true;
      elapsed = 0;
      spotlightAlpha = 0;
      active = true;
    },

    hide() {
      container.visible = false;
      active = false;
    },

    update(ticker) {
      if (!active) return;
      elapsed += ticker.deltaMS;
      const t = elapsed / 1000;
      spotlightAlpha = Math.min(1, t * 2);
      drawSpotlight(spotlightAlpha);
      // Gentle float on flag
      if (flagContainer) {
        flagContainer.y = CONFIG.CANVAS_HEIGHT * 0.42 + Math.sin(t * 1.5) * 8;
        flagContainer.rotation = Math.sin(t * 0.8) * 0.04;
      }
      // Title pulse
      titleText.scale.set(1 + 0.03 * Math.sin(t * 2));
    },

    destroy: () => container.destroy({ children: true }),
  };
}

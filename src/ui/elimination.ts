// src/ui/elimination.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface EliminationOverlay {
  container: Container;
  show(countryName: string, countryEmoji: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createEliminationOverlay(): EliminationOverlay {
  const container = new Container();
  container.alpha = 0;
  container.visible = false;

  const W = CONFIG.CANVAS_WIDTH;

  // Card background
  const card = new Graphics();
  card.roundRect(W - 280, 125, 260, 120, 12)
    .fill({ color: 0x1a0000, alpha: 0.92 });
  card.setStrokeStyle({ width: 2, color: 0xff2200, alpha: 0.8 });
  card.roundRect(W - 280, 125, 260, 120, 12).stroke();
  container.addChild(card);

  // Screen edge flash line
  const edgeFlash = new Graphics();
  edgeFlash.rect(W - 6, 0, 6, CONFIG.CANVAS_HEIGHT)
    .fill({ color: 0xff2200, alpha: 0.6 });
  container.addChild(edgeFlash);

  const elimStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 18,
    fontWeight: 'bold',
    fill: 0xff4444,
    letterSpacing: 3,
  });
  const emojiStyle = new TextStyle({ fontSize: 36 });
  const nameStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 18,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 2,
  });

  const elimText = new Text({ text: 'ELIMINATED', style: elimStyle });
  elimText.anchor.set(0.5, 0);
  elimText.x = W - 150;
  elimText.y = 132;

  const emojiText = new Text({ text: '', style: emojiStyle });
  emojiText.anchor.set(0.5, 0);
  emojiText.x = W - 180;
  emojiText.y = 155;

  const nameText = new Text({ text: '', style: nameStyle });
  nameText.anchor.set(0, 0);
  nameText.x = W - 155;
  nameText.y = 165;

  container.addChild(elimText, emojiText, nameText);

  let life = 0;
  let active = false;

  return {
    container,

    show(countryName, countryEmoji) {
      emojiText.text = countryEmoji;
      nameText.text = countryName;
      life = CONFIG.ELIMINATION_DISPLAY_MS;
      active = true;
      container.visible = true;
      container.alpha = 1;
    },

    update(ticker) {
      if (!active) return;
      life -= ticker.deltaMS;
      if (life <= 0) {
        active = false;
        container.visible = false;
        return;
      }
      // Fade out last 400ms
      if (life < 400) {
        container.alpha = life / 400;
      } else {
        container.alpha = 1;
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

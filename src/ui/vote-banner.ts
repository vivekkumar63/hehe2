// src/ui/vote-banner.ts — "<viewer> voted <country>" card under the eliminations.
// Stays on screen until the next chat interaction replaces it.
import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export interface VoteBanner {
  container: Container;
  show(emoji: string, note: string, text: string): void;
  destroy(): void;
}

// Full-width band between the standings/eliminations (end y~400) and the arena top (y 526).
const BANNER_X = 10;
const BANNER_Y = 412;
const BANNER_W = 1060;
const BANNER_H = 104;
const PAD = 20;
const TEXT_X = 150;
const TEXT_Y = 34;

export function createVoteBanner(): VoteBanner {
  const container = new Container();
  container.visible = false;
  container.x = BANNER_X;
  container.y = BANNER_Y;

  const bg = new Graphics();
  bg.roundRect(0, 0, BANNER_W, BANNER_H, 12).fill({ color: 0x021018, alpha: 0.96 });
  bg.setStrokeStyle({ width: 3, color: 0x00ff88, alpha: 0.9 });
  bg.roundRect(0, 0, BANNER_W, BANNER_H, 12).stroke();
  bg.roundRect(0, 0, 8, BANNER_H, 4).fill({ color: 0x00ff88 });
  container.addChild(bg);

  const emojiText = new Text({ text: '', style: new TextStyle({ fontSize: 76 }) });
  emojiText.anchor.set(0.5, 0.5);
  emojiText.x = 76;
  emojiText.y = BANNER_H / 2;

  const labelText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 20,
      fontWeight: 'bold',
      fill: 0x00ff88,
      letterSpacing: 4,
    }),
  });
  labelText.x = TEXT_X;
  labelText.y = 8;

  const mainText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 50,
      fontWeight: 'bold',
      fill: 0xffffff,
      wordWrap: true,
      wordWrapWidth: BANNER_W - TEXT_X - PAD,
      lineHeight: 56,
      dropShadow: { color: 0x00ff88, blur: 14, distance: 0, alpha: 0.6, angle: 0 },
    }),
  });
  mainText.x = TEXT_X;
  mainText.y = TEXT_Y;
  container.addChild(emojiText, labelText, mainText);

  return {
    container,

    show(emoji, note, text) {
      emojiText.text = emoji;
      labelText.text = note;
      mainText.text = text;
      // Shrink long text so it always fits inside the card.
      mainText.scale.set(1);
      const maxH = BANNER_H - TEXT_Y - PAD;
      if (mainText.height > maxH) mainText.scale.set(maxH / mainText.height);
      container.visible = true;
    },

    destroy: () => container.destroy({ children: true }),
  };
}

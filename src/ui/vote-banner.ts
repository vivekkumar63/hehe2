// src/ui/vote-banner.ts — flash banner: "<viewer> voted <country>"
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';

export interface VoteBanner {
  container: Container;
  show(emoji: string, note: string, text: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

interface Entry { emoji: string; note: string; text: string; }

const BANNER_X = 20;
const BANNER_Y = 152;
const BANNER_W = 690;
const BANNER_H = 84;
const SHOW_MS = 2600;
const FADE_MS = 250;
const MAX_QUEUE = 3;

export function createVoteBanner(): VoteBanner {
  const container = new Container();
  container.visible = false;
  container.x = BANNER_X;
  container.y = BANNER_Y;

  const bg = new Graphics();
  bg.roundRect(0, 0, BANNER_W, BANNER_H, 10).fill({ color: 0x021018, alpha: 0.94 });
  bg.setStrokeStyle({ width: 2, color: 0x00ff88, alpha: 0.8 });
  bg.roundRect(0, 0, BANNER_W, BANNER_H, 10).stroke();
  bg.roundRect(0, 0, 6, BANNER_H, 3).fill({ color: 0x00ff88 });
  container.addChild(bg);

  const emojiText = new Text({ text: '', style: new TextStyle({ fontSize: 44 }) });
  emojiText.anchor.set(0, 0.5);
  emojiText.x = 22;
  emojiText.y = BANNER_H / 2;

  const labelText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 13,
      fill: 0x00ff88,
      letterSpacing: 3,
    }),
  });
  labelText.x = 92;
  labelText.y = 10;

  const mainText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 26,
      fontWeight: 'bold',
      fill: 0xffffff,
      letterSpacing: 1,
    }),
  });
  mainText.x = 92;
  mainText.y = 36;
  container.addChild(emojiText, labelText, mainText);

  const queue: Entry[] = [];
  let life = 0;

  function display(e: Entry) {
    emojiText.text = e.emoji;
    labelText.text = e.note;
    mainText.text = e.text;
    life = SHOW_MS;
    container.alpha = 0;
    container.visible = true;
  }

  return {
    container,

    // text is built with the viewer name, e.g. "Sam voted INDIA".
    show(emoji, note, text) {
      const entry = { emoji, note, text };
      if (!container.visible) display(entry);
      else if (queue.length < MAX_QUEUE) queue.push(entry);
    },

    update(ticker) {
      if (!container.visible) return;
      life -= ticker.deltaMS;
      if (life > SHOW_MS - FADE_MS) container.alpha = (SHOW_MS - life) / FADE_MS;
      else if (life < FADE_MS) container.alpha = Math.max(0, life / FADE_MS);
      else container.alpha = 1;

      if (life <= 0) {
        const next = queue.shift();
        if (next) display(next);
        else container.visible = false;
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

// src/ui/commentary.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface CommentaryBar {
  container: Container;
  addMessage(text: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

const W = CONFIG.CANVAS_WIDTH;
const BAR_H = 108;
const BAR_Y = CONFIG.CANVAS_HEIGHT - BAR_H;

const CYCLE_MS = 3800;
const FADE_MS  = 380;

const IDLE: string[] = [
  '🌍 Who will be today\'s champion?',
  '🌀 The arena never stops spinning!',
  '🔥 Physics is ruthless tonight!',
  '👑 Only the strongest survive!',
  '⚡ Watch that gap — one slip and you\'re OUT!',
  '💀 No mercy in the arena!',
  '🎯 Every bounce could be your last!',
  '🌪️ Chaos reigns supreme!',
  '💪 Survival of the fittest!',
  '🏟️ The crowd is on the edge of their seats!',
  '🎲 Physics doesn\'t care about your feelings!',
  '🔴 Stay away from the spinning gap!',
  '🌟 Which flag flies highest today?',
  '⚔️ Nations clash in the arena!',
  '🎙️ Heart-pounding action live!',
];

export function createCommentaryBar(): CommentaryBar {
  const container = new Container();
  container.x = 0;
  container.y = BAR_Y;

  const bg = new Graphics();
  bg.rect(0, 0, W, BAR_H).fill({ color: 0x020812, alpha: 0.92 });
  bg.rect(0, 0, W, 3).fill({ color: 0x00d4ff, alpha: 0.9 });
  container.addChild(bg);

  // LIVE chip
  const chipBg = new Graphics();
  chipBg.roundRect(14, 20, 122, 34, 8).fill({ color: 0x00d4ff, alpha: 1 });
  container.addChild(chipBg);

  const chipLabel = new Text({
    text: '🎙 LIVE',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 17,
      fontWeight: 'bold',
      fill: 0x000000,
      letterSpacing: 2,
    }),
  });
  chipLabel.x = 26;
  chipLabel.y = 24;
  container.addChild(chipLabel);

  const commentText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 26,
      fontWeight: 'bold',
      fill: 0xffffff,
      letterSpacing: 0.5,
      dropShadow: { color: 0x00d4ff, blur: 10, distance: 0, alpha: 0.55, angle: 0 },
    }),
  });
  commentText.x = 152;
  commentText.y = 18;
  container.addChild(commentText);

  const queue: string[] = [];
  let idleIdx = 0;
  let cycleTimer = 0;
  let fading = false;

  function showNext() {
    const text = queue.length > 0 ? queue.shift()! : IDLE[idleIdx++ % IDLE.length];
    commentText.text = text;
    commentText.alpha = 1;
    cycleTimer = 0;
    fading = false;
  }

  showNext();

  return {
    container,

    addMessage(text: string) {
      queue.push(text);
      // interrupt current message if idle
      if (cycleTimer > FADE_MS) {
        cycleTimer = CYCLE_MS - FADE_MS;
      }
    },

    update(ticker: Ticker) {
      cycleTimer += ticker.deltaMS;
      if (!fading && cycleTimer >= CYCLE_MS - FADE_MS) {
        fading = true;
      }
      if (fading) {
        const t = (cycleTimer - (CYCLE_MS - FADE_MS)) / FADE_MS;
        commentText.alpha = Math.max(0, 1 - t);
        if (cycleTimer >= CYCLE_MS) {
          showNext();
        }
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

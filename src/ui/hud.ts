// src/ui/hud.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface HUD {
  container: Container;
  setRound(n: number): void;
  setRemaining(current: number, total: number): void;
  setLastEliminated(name: string, emoji: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createHUD(): HUD {
  const container = new Container();
  const W = CONFIG.CANVAS_WIDTH;

  // Background bar
  const bg = new Graphics();
  bg.rect(0, 0, W, 115).fill({ color: 0x000000, alpha: 0.85 });
  bg.setStrokeStyle({ width: 1, color: 0x00d4ff, alpha: 0.3 });
  bg.moveTo(0, 115).lineTo(W, 115).stroke();
  container.addChild(bg);

  const titleStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 28,
    fontWeight: 'bold',
    fill: 0x00d4ff,
    letterSpacing: 4,
  });

  const roundStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 22,
    fill: 0xccddff,
    letterSpacing: 2,
  });

  const remainingStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 32,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 2,
  });

  const titleText = new Text({ text: '⚡ CHAOSBALL WORLD', style: titleStyle });
  titleText.anchor.set(0.5, 0);
  titleText.x = W / 2;
  titleText.y = 10;

  const roundText = new Text({ text: 'ROUND #1', style: roundStyle });
  roundText.anchor.set(0.5, 0);
  roundText.x = W / 2;
  roundText.y = 46;

  const remainingText = new Text({ text: 'REMAINING: 98 / 98', style: remainingStyle });
  remainingText.anchor.set(0.5, 0);
  remainingText.x = W / 2;
  remainingText.y = 74;

  container.addChild(titleText, roundText, remainingText);

  let remainingScale = 1;
  let remainingScaleTarget = 1;

  return {
    container,

    setRound(n) {
      roundText.text = `ROUND #${n}`;
    },

    setRemaining(current, total) {
      remainingText.text = `REMAINING: ${current} / ${total}`;
      remainingScaleTarget = 1.25;
    },

    setLastEliminated(_name, _emoji) {
      // Optionally show last eliminated in HUD — currently handled by elimination overlay
    },

    update(_ticker) {
      // Animate remaining counter pulse
      if (remainingScaleTarget !== remainingScale) {
        remainingScale += (remainingScaleTarget - remainingScale) * 0.15;
        if (Math.abs(remainingScale - remainingScaleTarget) < 0.01) {
          remainingScale = remainingScaleTarget;
          remainingScaleTarget = 1;
        }
        remainingText.scale.set(remainingScale);
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

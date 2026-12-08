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
  const BAR_H = 132;

  // Dark background
  const bg = new Graphics();
  bg.rect(0, 0, W, BAR_H).fill({ color: 0x020812, alpha: 0.97 });
  bg.setStrokeStyle({ width: 3, color: 0x00d4ff, alpha: 0.65 });
  bg.moveTo(0, BAR_H).lineTo(W, BAR_H).stroke();
  container.addChild(bg);

  // Title
  const titleStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 30,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 5,
    dropShadow: {
      color: 0x00aaff,
      blur: 18,
      distance: 0,
      alpha: 0.9,
      angle: 0,
    },
  });
  const titleText = new Text({ text: '🌍 FLAG WORLD SURVIVAL', style: titleStyle });
  titleText.anchor.set(0.5, 0.5);
  titleText.x = W / 2;
  titleText.y = 26;
  container.addChild(titleText);

  // Round badge (left pill)
  const roundBg = new Graphics();
  roundBg.roundRect(12, 8, 136, 36, 8).fill({ color: 0x0a1a35, alpha: 1 });
  roundBg.setStrokeStyle({ width: 1.5, color: 0x0088cc, alpha: 0.6 });
  roundBg.roundRect(12, 8, 136, 36, 8).stroke();
  container.addChild(roundBg);

  const roundStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 16,
    fill: 0x00ccff,
    letterSpacing: 2,
  });
  const roundText = new Text({ text: 'ROUND 1', style: roundStyle });
  roundText.anchor.set(0.5, 0.5);
  roundText.x = 80;
  roundText.y = 26;
  container.addChild(roundText);

  // LIVE badge (right pill, blinking)
  const liveContainer = new Container();
  const liveBg = new Graphics();
  liveBg.roundRect(W - 148, 8, 136, 36, 8).fill({ color: 0xbb0000, alpha: 1 });
  const liveStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 17,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 3,
  });
  const liveText = new Text({ text: '● LIVE', style: liveStyle });
  liveText.anchor.set(0.5, 0.5);
  liveText.x = W - 80;
  liveText.y = 26;
  liveContainer.addChild(liveBg, liveText);
  container.addChild(liveContainer);

  // Surviving count
  const survivingStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 40,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 2,
    dropShadow: {
      color: 0xcc6600,
      blur: 12,
      distance: 0,
      alpha: 0.9,
      angle: 0,
    },
  });
  const survivingText = new Text({ text: '98 SURVIVING', style: survivingStyle });
  survivingText.anchor.set(0.5, 0);
  survivingText.x = W / 2;
  survivingText.y = 52;
  container.addChild(survivingText);

  // Call-to-action strip just below the HUD bar
  const CTA_H = 96;
  const ctaBg = new Graphics();
  ctaBg.rect(0, BAR_H, W, CTA_H).fill({ color: 0x020812, alpha: 0.9 });
  container.addChild(ctaBg);

  const ctaText = new Text({
    text: 'COMMENT YOUR COUNTRY NAME\nTO BRING IT BACK IN THE RACE',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 38,
      fontWeight: 'bold',
      align: 'center',
      fill: 0x00ff88,
      letterSpacing: 1,
      dropShadow: { color: 0x00aa55, blur: 10, distance: 0, alpha: 0.9, angle: 0 },
    }),
  });
  ctaText.anchor.set(0.5, 0.5);
  ctaText.x = W / 2;
  ctaText.y = BAR_H + CTA_H / 2 + 2;
  const CTA_MAX_W = W - 40;
  if (ctaText.width > CTA_MAX_W) ctaText.scale.set(CTA_MAX_W / ctaText.width);
  container.addChild(ctaText);

  // Progress bar
  const PB_Y = 106;
  const PB_H = 14;
  const PB_PAD = 16;

  const progressBg = new Graphics();
  progressBg.roundRect(PB_PAD, PB_Y, W - PB_PAD * 2, PB_H, 7)
    .fill({ color: 0x0a1420, alpha: 1 });
  container.addChild(progressBg);

  const progressFill = new Graphics();
  container.addChild(progressFill);

  let totalBalls: number = CONFIG.BALL_COUNT;
  let currentBalls: number = CONFIG.BALL_COUNT;

  function drawProgress() {
    const ratio = currentBalls / totalBalls;
    let fillColor = 0x00ff88;
    if (ratio < 0.5) fillColor = 0xffaa00;
    if (ratio < 0.2) fillColor = 0xff2200;
    const barW = Math.max(10, (W - PB_PAD * 2) * ratio);
    progressFill.clear();
    progressFill.roundRect(PB_PAD, PB_Y, barW, PB_H, 7).fill({ color: fillColor, alpha: 1 });
  }
  drawProgress();

  let scaleTarget = 1;
  let scaleCurrent = 1;
  let liveElapsed = 0;

  return {
    container,

    setRound(n) {
      roundText.text = `ROUND ${n}`;
    },

    setRemaining(current, total) {
      currentBalls = current;
      totalBalls = total;
      survivingText.text = `${current} SURVIVING`;
      scaleTarget = 1.15;
      drawProgress();
    },

    setLastEliminated(_name, _emoji) {},

    update(ticker) {
      // Blink LIVE badge
      liveElapsed = (liveElapsed + ticker.deltaMS) % 1600;
      liveContainer.alpha = liveElapsed < 800 ? 1 : 0.35 + 0.65 * (liveElapsed - 800) / 800;

      // Pulse surviving count
      if (scaleTarget !== scaleCurrent) {
        scaleCurrent += (scaleTarget - scaleCurrent) * 0.18;
        if (Math.abs(scaleCurrent - scaleTarget) < 0.005) {
          scaleCurrent = scaleTarget;
          scaleTarget = 1;
        }
        survivingText.scale.set(scaleCurrent);
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

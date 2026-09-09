// src/ui/engagement.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface EngagementOverlay {
  container: Container;
  show(): Promise<void>;
  update(ticker: Ticker): void;
  destroy(): void;
}

const TOTAL_MS       = 2800;
const FADE_IN_MS     = 220;
const FADE_OUT_START = 2200;
const FADE_OUT_MS    = 600;
const BTN_STARTS     = [420, 640, 860];  // staggered pop-in ms

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function createEngagementOverlay(): EngagementOverlay {
  const container = new Container();
  container.visible = false;

  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  // Full-screen dark overlay
  const overlayBg = new Graphics();
  overlayBg.rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.88 });
  container.addChild(overlayBg);

  // Horizontal sweep line (red line that flies top→bottom on show)
  const sweepLine = new Graphics();
  sweepLine.rect(0, 0, W, 8).fill({ color: 0xff2200, alpha: 1 });
  container.addChild(sweepLine);

  // Header
  const headerStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 38,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 4,
    dropShadow: {
      color: 0xff2200,
      blur: 22,
      distance: 0,
      alpha: 0.85,
      angle: 0,
    },
  });
  const headerText = new Text({ text: '⭐  ENJOYING THE STREAM?  ⭐', style: headerStyle });
  headerText.anchor.set(0.5, 0.5);
  headerText.x = W / 2;
  headerText.y = 740;
  container.addChild(headerText);

  const subStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 22,
    fill: 0x99bbcc,
    letterSpacing: 2,
  });
  const subText = new Text({ text: 'SHOW SOME LOVE — IT HELPS A TON! 🙏', style: subStyle });
  subText.anchor.set(0.5, 0.5);
  subText.x = W / 2;
  subText.y = 812;
  container.addChild(subText);

  // Three buttons
  const BUTTON_W = 300;
  const BUTTON_H = 155;
  const BUTTON_Y  = 900;
  const GAP       = 20;
  const totalBtnW = BUTTON_W * 3 + GAP * 2;
  const startX    = (W - totalBtnW) / 2;

  const BTNS = [
    { emoji: '👍', label: 'LIKE',      color: 0x1155ff },
    { emoji: '🔔', label: 'SUBSCRIBE', color: 0xff2200 },
    { emoji: '💬', label: 'COMMENT',   color: 0x00bb55 },
  ];

  const buttonContainers: Container[] = [];

  for (let i = 0; i < BTNS.length; i++) {
    const def = BTNS[i];
    const btnC = new Container();
    btnC.visible = false;
    btnC.x = startX + i * (BUTTON_W + GAP);
    btnC.y = BUTTON_Y;

    // Button bg
    const btnBg = new Graphics();
    btnBg.roundRect(0, 0, BUTTON_W, BUTTON_H, 18).fill({ color: def.color, alpha: 1 });
    // Top highlight
    btnBg.roundRect(0, 0, BUTTON_W, BUTTON_H * 0.45, 18).fill({ color: 0xffffff, alpha: 0.09 });
    // Glow outline
    btnBg.setStrokeStyle({ width: 2, color: 0xffffff, alpha: 0.25 });
    btnBg.roundRect(0, 0, BUTTON_W, BUTTON_H, 18).stroke();
    btnC.addChild(btnBg);

    // Emoji
    const emojiText = new Text({ text: def.emoji, style: new TextStyle({ fontSize: 58 }) });
    emojiText.anchor.set(0.5, 0);
    emojiText.x = BUTTON_W / 2;
    emojiText.y = 12;
    btnC.addChild(emojiText);

    // Label
    const labelText = new Text({
      text: def.label,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 26,
        fontWeight: 'bold',
        fill: 0xffffff,
        letterSpacing: 3,
      }),
    });
    labelText.anchor.set(0.5, 1);
    labelText.x = BUTTON_W / 2;
    labelText.y = BUTTON_H - 14;
    btnC.addChild(labelText);

    buttonContainers.push(btnC);
    container.addChild(btnC);
  }

  // Footer
  const footerText = new Text({
    text: 'notifications on so you never miss a round!',
    style: new TextStyle({ fontFamily: 'Arial, sans-serif', fontSize: 19, fill: 0x4d6a7a, letterSpacing: 1 }),
  });
  footerText.anchor.set(0.5, 0);
  footerText.x = W / 2;
  footerText.y = BUTTON_Y + BUTTON_H + 22;
  container.addChild(footerText);

  let active = false;
  let elapsed = 0;
  let resolveShow: (() => void) | null = null;

  return {
    container,

    show() {
      if (resolveShow) { resolveShow(); resolveShow = null; }
      active    = true;
      elapsed   = 0;
      container.visible = true;
      container.alpha   = 0;

      // Reset header
      headerText.y     = 680;
      headerText.alpha = 0;
      subText.alpha    = 0;
      footerText.alpha = 0;

      // Reset sweep
      sweepLine.y     = 0;
      sweepLine.alpha = 1;

      // Reset buttons
      for (const btn of buttonContainers) {
        btn.visible = false;
        btn.scale.set(0.01);
      }

      return new Promise<void>(resolve => { resolveShow = resolve; });
    },

    update(ticker) {
      if (!active) return;
      elapsed += ticker.deltaMS;

      // Overall container alpha
      if (elapsed < FADE_IN_MS) {
        container.alpha = elapsed / FADE_IN_MS;
      } else if (elapsed > FADE_OUT_START) {
        container.alpha = Math.max(0, 1 - (elapsed - FADE_OUT_START) / FADE_OUT_MS);
        if (elapsed >= TOTAL_MS) {
          active = false;
          container.visible = false;
          resolveShow?.();
          resolveShow = null;
          return;
        }
      } else {
        container.alpha = 1;
      }

      // Sweep line flies top → bottom in first 550ms then disappears
      if (elapsed < 550) {
        sweepLine.y     = (elapsed / 550) * H;
        sweepLine.alpha = 1 - (elapsed / 550) * 0.85;
      } else {
        sweepLine.alpha = 0;
      }

      // Header slides down from above (starts at 150ms)
      if (elapsed > 150) {
        const t = Math.min(1, (elapsed - 150) / 280);
        headerText.y     = 680 + t * 60;
        headerText.alpha = t;
      }

      // Sub text fades in (starts at 330ms)
      if (elapsed > 330) {
        subText.alpha = Math.min(1, (elapsed - 330) / 250);
      }

      // Footer fades in (starts at 900ms)
      if (elapsed > 900) {
        footerText.alpha = Math.min(1, (elapsed - 900) / 300);
      }

      // Buttons pop in with easeOutBack (staggered)
      for (let i = 0; i < 3; i++) {
        const btn    = buttonContainers[i];
        const tLocal = elapsed - BTN_STARTS[i];
        if (tLocal < 0) continue;
        btn.visible = true;
        if (tLocal < 380) {
          btn.scale.set(Math.max(0.01, easeOutBack(tLocal / 380)));
        } else {
          // Gentle idle pulse after popping in
          const pulseT = (elapsed - (BTN_STARTS[i] + 380)) / 700;
          btn.scale.set(1 + 0.03 * Math.sin(pulseT * Math.PI * 2));
        }
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

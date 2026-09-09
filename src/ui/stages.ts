// src/ui/stages.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface StageConfig {
  threshold: number;
  label: string;
  color: number;
  sub: string;
}

const STAGE_CONFIGS: StageConfig[] = [
  { threshold: 10, label: '🔥 FINAL 10', color: 0x00d4ff, sub: 'NATIONS REMAIN' },
  { threshold: 5,  label: '🔥 FINAL 5',  color: 0xff8800, sub: 'NATIONS REMAIN' },
  { threshold: 3,  label: '💀 FINAL 3',  color: 0xff3300, sub: 'NATIONS REMAIN' },
  { threshold: 2,  label: '⚔️  FINAL 2',  color: 0xffd700, sub: 'LAST STAND' },
];

export interface StageAnnouncer {
  container: Container;
  checkAndShow(remaining: number): void;
  update(ticker: Ticker): void;
  reset(): void;
  destroy(): void;
}

export function createStageAnnouncer(): StageAnnouncer {
  const container = new Container();
  container.visible = false;
  container.alpha = 0;

  const W = CONFIG.CANVAS_WIDTH;
  const CY = CONFIG.ARENA_CENTER_Y;
  const BG_HALF = 80;

  const bg = new Graphics();
  container.addChild(bg);

  const labelStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 88,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 6,
    dropShadow: {
      color: 0x000000,
      blur: 18,
      distance: 5,
      alpha: 1,
      angle: Math.PI / 4,
    },
  });

  const subStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 22,
    fill: 0xcccccc,
    letterSpacing: 10,
  });

  const labelText = new Text({ text: '', style: labelStyle });
  labelText.anchor.set(0.5, 0.5);
  labelText.x = W / 2;
  labelText.y = CY;
  container.addChild(labelText);

  const subText = new Text({ text: 'NATIONS REMAIN', style: subStyle });
  subText.anchor.set(0.5, 0);
  subText.x = W / 2;
  subText.y = CY + 56;
  container.addChild(subText);

  const announced = new Set<number>();
  let life = 0;
  let phase: 'in' | 'hold' | 'out' = 'in';

  function show(cfg: StageConfig) {
    labelText.text = cfg.label;
    labelText.style.fill = cfg.color;
    subText.text = cfg.sub;

    bg.clear();
    bg.rect(0, CY - BG_HALF, W, BG_HALF * 2).fill({ color: 0x000000, alpha: 0.72 });
    bg.setStrokeStyle({ width: 3, color: cfg.color, alpha: 0.85 });
    bg.moveTo(0, CY - BG_HALF).lineTo(W, CY - BG_HALF).stroke();
    bg.moveTo(0, CY + BG_HALF).lineTo(W, CY + BG_HALF).stroke();
    // inner glow lines
    bg.setStrokeStyle({ width: 1, color: cfg.color, alpha: 0.3 });
    bg.moveTo(0, CY - BG_HALF + 6).lineTo(W, CY - BG_HALF + 6).stroke();
    bg.moveTo(0, CY + BG_HALF - 6).lineTo(W, CY + BG_HALF - 6).stroke();

    life = 2400;
    phase = 'in';
    container.visible = true;
    container.alpha = 0;
    container.scale.set(0.45);
  }

  return {
    container,

    checkAndShow(remaining) {
      for (const cfg of STAGE_CONFIGS) {
        if (remaining === cfg.threshold && !announced.has(cfg.threshold)) {
          announced.add(cfg.threshold);
          show(cfg);
          break;
        }
      }
    },

    update(ticker) {
      if (!container.visible) return;
      const dt = ticker.deltaMS;
      life -= dt;

      if (phase === 'in') {
        container.alpha = Math.min(1, container.alpha + dt / 180);
        const progress = 1 - Math.max(0, (life - 2200) / 200);
        const s = 0.45 + progress * 0.55;
        container.scale.set(Math.min(1, s));
        if (container.alpha >= 1) phase = 'hold';
      } else if (phase === 'hold' && life < 600) {
        phase = 'out';
      } else if (phase === 'out') {
        container.alpha = Math.max(0, life / 600);
        if (life <= 0) {
          container.visible = false;
          container.alpha = 0;
        }
      }
    },

    reset() {
      announced.clear();
      container.visible = false;
    },

    destroy: () => container.destroy({ children: true }),
  };
}

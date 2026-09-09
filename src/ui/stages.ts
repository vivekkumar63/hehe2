// src/ui/stages.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface StageConfig {
  threshold: number;
  label: string;
  color: number;
}

const STAGE_CONFIGS: StageConfig[] = [
  { threshold: 10, label: '🔥 FINAL 10', color: 0x00d4ff },
  { threshold: 5,  label: '🔥 FINAL 5',  color: 0xff8800 },
  { threshold: 3,  label: '🔥 FINAL 3',  color: 0xff2200 },
  { threshold: 2,  label: '⚔️ FINAL 2',  color: 0xffd700 },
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

  const bg = new Graphics();
  container.addChild(bg);

  const labelStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 72,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 4,
    dropShadow: {
      color: 0x000000,
      blur: 10,
      distance: 4,
      alpha: 1,
      angle: Math.PI / 4,
    },
  });

  const labelText = new Text({ text: '', style: labelStyle });
  labelText.anchor.set(0.5);
  labelText.x = W / 2;
  labelText.y = CY;
  container.addChild(labelText);

  const announced = new Set<number>();
  let life = 0;
  let phase: 'in' | 'hold' | 'out' = 'in';

  function show(cfg: StageConfig) {
    labelText.text = cfg.label;
    labelText.style.fill = cfg.color;
    bg.clear();
    bg.rect(0, CY - 60, W, 120).fill({ color: 0x000000, alpha: 0.6 });
    life = 2000;
    phase = 'in';
    container.visible = true;
    container.alpha = 0;
    container.scale.set(0.7);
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
        container.alpha = Math.min(1, container.alpha + dt / 300);
        const s = 0.7 + 0.3 * Math.min(1, (2000 - life - (2000 - 300)) / 300);
        container.scale.set(Math.min(1, 0.7 + (1 - 0.7) * (1 - Math.max(0, (life - 1700) / 300))));
        if (container.alpha >= 1) phase = 'hold';
        void s;
      } else if (phase === 'hold' && life < 500) {
        phase = 'out';
      } else if (phase === 'out') {
        container.alpha = Math.max(0, life / 500);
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

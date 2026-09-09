// src/ui/recent-winners.ts
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { Leaderboard } from '../game/leaderboard';
import { COUNTRIES } from '../countries';

export interface RecentWinnersWidget {
  container: Container;
  refresh(lb: Leaderboard): void;
  destroy(): void;
}

const WIDGET_W = 376;
const WIDGET_H = 90;

export function createRecentWinnersWidget(): RecentWinnersWidget {
  const container = new Container();
  container.x = 10;
  container.y = 148;

  const bg = new Graphics();
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 12)
    .fill({ color: 0x000000, alpha: 0.68 });
  bg.setStrokeStyle({ width: 1.5, color: 0x00d4ff, alpha: 0.4 });
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 12).stroke();
  container.addChild(bg);

  const label = new Text({
    text: '🏆 RECENT WINS',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 15,
      fontWeight: 'bold',
      fill: 0x00d4ff,
      letterSpacing: 2,
    }),
  });
  label.x = 12;
  label.y = 8;
  container.addChild(label);

  const slots: Text[] = [];
  for (let i = 0; i < 6; i++) {
    const t = new Text({
      text: '',
      style: new TextStyle({ fontSize: 34 }),
    });
    t.x = 12 + i * 59;
    t.y = 36;
    container.addChild(t);
    slots.push(t);
  }

  return {
    container,

    refresh(lb: Leaderboard) {
      const winners = lb.getStats().recentWinners.slice(0, 6);
      for (let i = 0; i < 6; i++) {
        if (i < winners.length) {
          const country = COUNTRIES.find(c => c.code === winners[i]);
          slots[i].text = country?.emoji ?? '🏳';
        } else {
          slots[i].text = '';
        }
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}

// src/ui/recent-winners.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { Leaderboard } from '../game/leaderboard';
import { COUNTRIES } from '../countries';

export interface RecentWinnersWidget {
  container: Container;
  refresh(lb: Leaderboard): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

const WIDGET_W   = 510;
const WIDGET_H   = 136;
const LABEL_H    = 44;
const SCROLL_X   = 12;
const SCROLL_W   = WIDGET_W - 24;
const SCROLL_Y   = LABEL_H;
const SCROLL_H   = WIDGET_H - LABEL_H - 8;
const ENTRY_W    = 165;   // fixed width per winner slot
const ENTRY_GAP  = 18;
const SPEED      = 55;    // px / s

export function createRecentWinnersWidget(): RecentWinnersWidget {
  const container = new Container();
  container.x = 10;
  container.y = 148;

  // Background
  const bg = new Graphics();
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 14)
    .fill({ color: 0x020812, alpha: 0.85 });
  bg.setStrokeStyle({ width: 2, color: 0x00d4ff, alpha: 0.5 });
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 14).stroke();
  container.addChild(bg);

  // Label
  const label = new Text({
    text: '🏆 RECENT WINS',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0x00d4ff,
      letterSpacing: 2,
    }),
  });
  label.x = 14;
  label.y = 10;
  container.addChild(label);

  // Mask rectangle for scrolling area
  const scrollMask = new Graphics();
  scrollMask.rect(SCROLL_X, SCROLL_Y, SCROLL_W, SCROLL_H).fill({ color: 0xffffff });
  container.addChild(scrollMask);

  // Ticker wrapper (will be masked)
  const tickerWrap = new Container();
  tickerWrap.x = SCROLL_X;
  tickerWrap.y = SCROLL_Y;
  tickerWrap.mask = scrollMask;
  container.addChild(tickerWrap);

  const copy1 = new Container();
  const copy2 = new Container();
  tickerWrap.addChild(copy1);
  tickerWrap.addChild(copy2);

  // "no wins yet" placeholder
  const emptyLabel = new Text({
    text: 'No winners yet this session',
    style: new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 16,
      fill: 0x336688,
      letterSpacing: 1,
    }),
  });
  emptyLabel.x = 4;
  emptyLabel.y = (SCROLL_H - 16) / 2;
  tickerWrap.addChild(emptyLabel);

  let contentWidth = SCROLL_W;
  let hasEntries   = false;
  let scrollX      = 0;

  function buildCopy(target: Container, entries: { emoji: string; name: string }[]) {
    target.removeChildren();
    for (let i = 0; i < entries.length; i++) {
      const x = i * (ENTRY_W + ENTRY_GAP);

      const emojiT = new Text({
        text: entries[i].emoji,
        style: new TextStyle({ fontSize: 38 }),
      });
      emojiT.x = x;
      emojiT.y = (SCROLL_H - 40) / 2;
      target.addChild(emojiT);

      const nameT = new Text({
        text: entries[i].name,
        style: new TextStyle({
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: 15,
          fontWeight: 'bold',
          fill: 0xeef4ff,
          letterSpacing: 1,
        }),
      });
      nameT.x = x + 46;
      nameT.y = (SCROLL_H - 16) / 2;
      target.addChild(nameT);
    }
  }

  return {
    container,

    refresh(lb: Leaderboard) {
      const winners = lb.getStats().recentWinners;
      emptyLabel.visible = winners.length === 0;
      hasEntries = winners.length > 0;

      if (!hasEntries) {
        copy1.removeChildren();
        copy2.removeChildren();
        return;
      }

      const entries = winners.map(code => {
        const c = COUNTRIES.find(x => x.code === code);
        return { emoji: c?.emoji ?? '🏳', name: c?.name ?? code };
      });

      contentWidth = entries.length * (ENTRY_W + ENTRY_GAP) + ENTRY_GAP;
      buildCopy(copy1, entries);
      buildCopy(copy2, entries);

      scrollX    = 0;
      copy1.x    = 0;
      copy2.x    = contentWidth;
    },

    update(ticker: Ticker) {
      if (!hasEntries) return;
      scrollX -= SPEED * ticker.deltaMS / 1000;
      if (scrollX <= -contentWidth) scrollX += contentWidth;
      copy1.x = scrollX;
      copy2.x = scrollX + contentWidth;
    },

    destroy: () => container.destroy({ children: true }),
  };
}

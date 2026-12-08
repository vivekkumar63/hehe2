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

const WIDGET_W  = 540;
const WIDGET_H  = 170;   // sits under the CTA strip (y 236), beside the eliminations
const LABEL_H   = 48;
const SCROLL_H  = WIDGET_H - LABEL_H - 6;
const ENTRY_H   = 60;
const RECENT_COUNT = 5;        // how many latest winners the widget scrolls through
const LOOP_GAP  = SCROLL_H;    // blank pause before loop restarts
const SPEED     = 46;          // px / s upward

const MEDALS = ['🥇', '🥈', '🥉'];

function winsColor(wins: number): number {
  if (wins >= 5) return 0xffd700;
  if (wins >= 3) return 0x00ccff;
  if (wins >= 2) return 0x7ecaff;
  return 0x8899bb;
}

export function createRecentWinnersWidget(): RecentWinnersWidget {
  const container = new Container();
  container.x = 10;
  container.y = 236;
  container.visible = false; // hidden until first win is recorded

  // Background
  const bg = new Graphics();
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 14)
    .fill({ color: 0x020812, alpha: 0.88 });
  bg.setStrokeStyle({ width: 2, color: 0x00d4ff, alpha: 0.5 });
  bg.roundRect(0, 0, WIDGET_W, WIDGET_H, 14).stroke();
  container.addChild(bg);

  // Header bar
  const headerBg = new Graphics();
  headerBg.roundRect(0, 0, WIDGET_W, LABEL_H, 14)
    .fill({ color: 0x00d4ff, alpha: 0.12 });
  container.addChild(headerBg);

  const label = new Text({
    text: '🏆  WIN STANDINGS',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 20,
      fontWeight: 'bold',
      fill: 0x00d4ff,
      letterSpacing: 3,
      dropShadow: { color: 0x00d4ff, blur: 10, distance: 0, alpha: 0.6, angle: 0 },
    }),
  });
  label.x = 16;
  label.y = (LABEL_H - 22) / 2;
  container.addChild(label);

  // Divider under header
  const hDivider = new Graphics();
  hDivider.rect(0, LABEL_H, WIDGET_W, 1).fill({ color: 0x00d4ff, alpha: 0.25 });
  container.addChild(hDivider);

  // Mask for scroll area
  const scrollMask = new Graphics();
  scrollMask.rect(0, LABEL_H + 1, WIDGET_W, SCROLL_H).fill({ color: 0xffffff });
  container.addChild(scrollMask);

  // Ticker wrapper
  const tickerWrap = new Container();
  tickerWrap.x = 0;
  tickerWrap.y = LABEL_H + 1;
  tickerWrap.mask = scrollMask;
  container.addChild(tickerWrap);

  const copy1 = new Container();
  const copy2 = new Container();
  tickerWrap.addChild(copy1);
  tickerWrap.addChild(copy2);

  let contentHeight = SCROLL_H + LOOP_GAP;
  let hasEntries    = false;
  let scrollY       = 0;

  function buildCopy(
    target: Container,
    entries: Array<{ rank: number; emoji: string; name: string; wins: number }>,
  ) {
    target.removeChildren();
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const y = i * ENTRY_H;

      // Row bg (alternating)
      if (i % 2 === 0) {
        const rowBg = new Graphics();
        rowBg.rect(4, y + 2, WIDGET_W - 8, ENTRY_H - 4).fill({ color: 0xffffff, alpha: 0.03 });
        target.addChild(rowBg);
      }

      // Medal / rank
      const medalStr = e.rank <= 3 ? MEDALS[e.rank - 1] : `${e.rank}.`;
      const medalT = new Text({
        text: medalStr,
        style: new TextStyle({
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: e.rank <= 3 ? 28 : 22,
          fontWeight: 'bold',
          fill: e.rank === 1 ? 0xffd700 : e.rank === 2 ? 0xd8d8e8 : e.rank === 3 ? 0xdd9944 : 0x8899bb,
        }),
      });
      medalT.x = 8;
      medalT.y = y + (ENTRY_H - (e.rank <= 3 ? 30 : 24)) / 2;
      target.addChild(medalT);

      // Flag emoji
      const emojiT = new Text({
        text: e.emoji,
        style: new TextStyle({ fontSize: 40 }),
      });
      emojiT.x = 54;
      emojiT.y = y + (ENTRY_H - 42) / 2;
      target.addChild(emojiT);

      // Country name
      const nameT = new Text({
        text: e.name,
        style: new TextStyle({
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: 22,
          fontWeight: 'bold',
          fill: 0xeef4ff,
          letterSpacing: 1,
        }),
      });
      nameT.x = 108;
      nameT.y = y + (ENTRY_H - 24) / 2;
      target.addChild(nameT);

      // Wins badge
      const winsLabel = e.wins === 1 ? '1 WIN' : `${e.wins} WINS`;
      const winsT = new Text({
        text: winsLabel,
        style: new TextStyle({
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: 20,
          fontWeight: 'bold',
          fill: winsColor(e.wins),
          letterSpacing: 1,
        }),
      });
      winsT.anchor.set(1, 0.5);
      winsT.x = WIDGET_W - 14;
      winsT.y = y + ENTRY_H / 2;
      target.addChild(winsT);
    }
  }

  return {
    container,

    refresh(lb: Leaderboard) {
      // Last N round winners, newest first, each with their all-time win count.
      const { recentWinners, totalWins } = lb.getStats();
      const top = recentWinners.slice(0, RECENT_COUNT).map(code => ({ code, wins: totalWins[code] ?? 1 }));
      if (top.length === 0) {
        container.visible = false;
        hasEntries = false;
        return;
      }
      container.visible = true;
      hasEntries = true;

      const entries = top.map((t, i) => {
        const c = COUNTRIES.find(x => x.code === t.code);
        return {
          rank: i + 1,
          emoji: c?.emoji ?? '🏳',
          name: c?.name ?? t.code,
          wins: t.wins,
        };
      });

      contentHeight = entries.length * ENTRY_H + LOOP_GAP;
      buildCopy(copy1, entries);
      buildCopy(copy2, entries);

      scrollY  = 0;
      copy1.y  = 0;
      copy2.y  = contentHeight;
    },

    update(ticker: Ticker) {
      if (!hasEntries) return;
      scrollY -= SPEED * ticker.deltaMS / 1000;
      if (scrollY <= -contentHeight) scrollY += contentHeight;
      copy1.y = scrollY;
      copy2.y = scrollY + contentHeight;
    },

    destroy: () => container.destroy({ children: true }),
  };
}

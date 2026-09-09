// src/ui/leaderboard-ui.ts
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { CONFIG } from '../config';
import { Leaderboard } from '../game/leaderboard';
import { COUNTRIES } from '../countries';

export interface LeaderboardUI {
  container: Container;
  refresh(lb: Leaderboard): void;
  destroy(): void;
}

export function createLeaderboardUI(): LeaderboardUI {
  const container = new Container();
  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  const STRIP_Y = H - 280;
  const STRIP_H = 280;

  // Background strip
  const bg = new Graphics();
  bg.rect(0, STRIP_Y, W, STRIP_H).fill({ color: 0x000000, alpha: 0.85 });
  bg.setStrokeStyle({ width: 1, color: 0x00d4ff, alpha: 0.2 });
  bg.moveTo(0, STRIP_Y).lineTo(W, STRIP_Y).stroke();
  container.addChild(bg);

  const labelStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 18,
    fill: 0x667799,
    letterSpacing: 3,
  });

  const entryStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 24,
    fill: 0xffd700,
    letterSpacing: 1,
  });

  const recentStyle = new TextStyle({ fontSize: 30 });
  const recentLabelStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 16,
    fill: 0x667799,
    letterSpacing: 2,
  });

  // Recent winners label
  const recentLabel = new Text({ text: 'RECENT WINNERS', style: recentLabelStyle });
  recentLabel.anchor.set(0.5, 0);
  recentLabel.x = W / 2;
  recentLabel.y = STRIP_Y + 12;
  container.addChild(recentLabel);

  // Leaderboard label
  const lbLabel = new Text({ text: "TODAY'S CHAMPIONS", style: labelStyle });
  lbLabel.anchor.set(0.5, 0);
  lbLabel.x = W / 2;
  lbLabel.y = STRIP_Y + 90;
  container.addChild(lbLabel);

  let entryTexts: Text[] = [];
  let recentText: Text | null = null;

  function refresh(lb: Leaderboard) {
    // Clear previous entries
    entryTexts.forEach(t => { container.removeChild(t); t.destroy(); });
    entryTexts = [];
    if (recentText) { container.removeChild(recentText); recentText.destroy(); }

    // Recent winners strip
    const recentWinners = lb.getStats().recentWinners.slice(0, 5);
    const recentEmojis = recentWinners.map(code => {
      const c = COUNTRIES.find(x => x.code === code);
      return c ? c.emoji : '🏳';
    });
    const recentStr = recentEmojis.length > 0
      ? recentEmojis.join(' → ')
      : '—';
    recentText = new Text({ text: recentStr, style: recentStyle });
    recentText.anchor.set(0.5, 0);
    recentText.x = W / 2;
    recentText.y = STRIP_Y + 36;
    container.addChild(recentText);

    // Top 5 leaderboard
    const top = lb.getTopCountries(5);
    top.forEach((entry, i) => {
      const country = COUNTRIES.find(c => c.code === entry.code);
      if (!country) return;
      const row = new Text({
        text: `${country.emoji} ${country.name.padEnd(14)} ${entry.wins} WINS`,
        style: { ...entryStyle, fill: i === 0 ? 0xffd700 : 0xccddff },
      });
      row.anchor.set(0.5, 0);
      row.x = W / 2;
      row.y = STRIP_Y + 116 + i * 32;
      container.addChild(row);
      entryTexts.push(row);
    });
  }

  return {
    container,
    refresh,
    destroy: () => container.destroy({ children: true }),
  };
}

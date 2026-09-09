// src/ui/leaderboard-ui.ts
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { CONFIG } from '../config';
import { Leaderboard } from '../game/leaderboard';
import { COUNTRIES } from '../countries';

const MEDALS = ['🥇', '🥈', '🥉', '🏅', '🏅'];
const ENTRY_COLORS = [0xffd700, 0xd8d8e8, 0xdd9944, 0x8899bb, 0x8899bb];

export interface LeaderboardUI {
  container: Container;
  refresh(lb: Leaderboard): void;
  destroy(): void;
}

export function createLeaderboardUI(): LeaderboardUI {
  const container = new Container();
  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  const STRIP_H = 300;
  const STRIP_Y = H - STRIP_H;

  // Background
  const bg = new Graphics();
  bg.rect(0, STRIP_Y, W, STRIP_H).fill({ color: 0x020812, alpha: 0.96 });
  bg.setStrokeStyle({ width: 3, color: 0x00d4ff, alpha: 0.6 });
  bg.moveTo(0, STRIP_Y).lineTo(W, STRIP_Y).stroke();
  bg.setStrokeStyle({ width: 1, color: 0x00d4ff, alpha: 0.12 });
  bg.moveTo(0, STRIP_Y + 4).lineTo(W, STRIP_Y + 4).stroke();
  container.addChild(bg);

  // "RECENT WINNERS" label
  const sectionLabelStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 13,
    fill: 0x3d7aa0,
    letterSpacing: 5,
  });
  const recentLabel = new Text({ text: 'RECENT WINNERS', style: sectionLabelStyle });
  recentLabel.anchor.set(0.5, 0);
  recentLabel.x = W / 2;
  recentLabel.y = STRIP_Y + 12;
  container.addChild(recentLabel);

  // Divider between sections
  const divider = new Graphics();
  divider.setStrokeStyle({ width: 1, color: 0x1a3a5a, alpha: 0.8 });
  divider.moveTo(50, STRIP_Y + 76).lineTo(W - 50, STRIP_Y + 76).stroke();
  container.addChild(divider);

  // "TODAY'S CHAMPIONS" label
  const champLabelStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 13,
    fill: 0x3d7aa0,
    letterSpacing: 5,
  });
  const champLabel = new Text({ text: "TODAY'S CHAMPIONS", style: champLabelStyle });
  champLabel.anchor.set(0.5, 0);
  champLabel.x = W / 2;
  champLabel.y = STRIP_Y + 84;
  container.addChild(champLabel);

  const recentEmojiStyle = new TextStyle({ fontSize: 38 });

  let entryTexts: Text[] = [];
  let recentText: Text | null = null;

  function refresh(lb: Leaderboard) {
    entryTexts.forEach(t => { container.removeChild(t); t.destroy(); });
    entryTexts = [];
    if (recentText) { container.removeChild(recentText); recentText.destroy(); }

    // Recent winners row (up to 6 emojis)
    const recentWinners = lb.getStats().recentWinners.slice(0, 6);
    const recentEmojis = recentWinners.map(code => {
      const c = COUNTRIES.find(x => x.code === code);
      return c ? c.emoji : '🏳';
    });
    recentText = new Text({
      text: recentEmojis.length > 0 ? recentEmojis.join('  ') : '—',
      style: recentEmojiStyle,
    });
    recentText.anchor.set(0.5, 0);
    recentText.x = W / 2;
    recentText.y = STRIP_Y + 32;
    container.addChild(recentText);

    // Top 5 entries
    const top = lb.getTopCountries(5);
    top.forEach((entry, i) => {
      const country = COUNTRIES.find(c => c.code === entry.code);
      if (!country) return;

      const medal = MEDALS[i] ?? '  ';
      const color = ENTRY_COLORS[i] ?? 0x8899bb;
      const fontSize = i === 0 ? 26 : 21;

      const winsLabel = entry.wins !== 1 ? 'WINS' : 'WIN';
      const row = new Text({
        text: `${medal} ${country.emoji}  ${country.name}     ${entry.wins} ${winsLabel}`,
        style: {
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize,
          fill: color,
          letterSpacing: 1,
        },
      });
      row.anchor.set(0.5, 0);
      row.x = W / 2;
      row.y = STRIP_Y + 104 + i * 36;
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

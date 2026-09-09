import { describe, it, expect, beforeEach } from 'vitest';
import { createLeaderboard } from '../../src/game/leaderboard';

describe('Leaderboard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with empty stats', () => {
    const lb = createLeaderboard();
    expect(lb.getStats().roundsPlayed).toBe(0);
    expect(lb.getStats().recentWinners).toEqual([]);
  });

  it('records a win', () => {
    const lb = createLeaderboard();
    lb.recordWin('us');
    const stats = lb.getStats();
    expect(stats.totalWins['us']).toBe(1);
    expect(stats.dailyWins['us']).toBe(1);
    expect(stats.recentWinners).toEqual(['us']);
    expect(stats.roundsPlayed).toBe(1);
  });

  it('accumulates wins for same country', () => {
    const lb = createLeaderboard();
    lb.recordWin('jp');
    lb.recordWin('jp');
    lb.recordWin('jp');
    expect(lb.getStats().totalWins['jp']).toBe(3);
  });

  it('keeps only last 10 recent winners', () => {
    const lb = createLeaderboard();
    for (let i = 0; i < 15; i++) lb.recordWin('us');
    expect(lb.getStats().recentWinners).toHaveLength(10);
  });

  it('returns top countries sorted by daily wins', () => {
    const lb = createLeaderboard();
    lb.recordWin('br');
    lb.recordWin('br');
    lb.recordWin('jp');
    lb.recordWin('us');
    lb.recordWin('us');
    lb.recordWin('us');
    const top = lb.getTopCountries(2);
    expect(top[0].code).toBe('us');
    expect(top[0].wins).toBe(3);
    expect(top[1].code).toBe('br');
  });

  it('resets daily wins when date changes', () => {
    const lb = createLeaderboard();
    lb.recordWin('us');
    // Simulate date change by corrupting stored date
    const raw = localStorage.getItem('flagsurvival_stats')!;
    const parsed = JSON.parse(raw);
    parsed.dailyDate = '2020-01-01';
    localStorage.setItem('flagsurvival_stats', JSON.stringify(parsed));
    // Create new instance — should detect stale date and reset
    const lb2 = createLeaderboard();
    lb2.checkDailyReset();
    expect(lb2.getStats().dailyWins['us']).toBeUndefined();
    // Total wins are preserved
    expect(lb2.getStats().totalWins['us']).toBe(1);
  });
});

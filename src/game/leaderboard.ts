const STORAGE_KEY = 'flagsurvival_stats';

interface Stats {
  totalWins: Record<string, number>;
  dailyWins: Record<string, number>;
  dailyDate: string;
  roundsPlayed: number;
  recentWinners: string[];
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Stats;
  } catch { /* ignore */ }
  return {
    totalWins: {},
    dailyWins: {},
    dailyDate: today(),
    roundsPlayed: 0,
    recentWinners: [],
  };
}

function saveStats(stats: Stats): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

export interface Leaderboard {
  recordWin(countryCode: string): void;
  checkDailyReset(): void;
  getStats(): Readonly<Stats>;
  getTopCountries(n: number): Array<{ code: string; wins: number }>;
}

export function createLeaderboard(): Leaderboard {
  let stats = loadStats();

  return {
    recordWin(code) {
      stats.totalWins[code] = (stats.totalWins[code] ?? 0) + 1;
      stats.dailyWins[code] = (stats.dailyWins[code] ?? 0) + 1;
      stats.roundsPlayed += 1;
      stats.recentWinners = [code, ...stats.recentWinners].slice(0, 10);
      saveStats(stats);
    },

    checkDailyReset() {
      const t = today();
      if (stats.dailyDate !== t) {
        stats.dailyWins = {};
        stats.dailyDate = t;
        saveStats(stats);
      }
    },

    getStats() {
      return {
        ...stats,
        totalWins: { ...stats.totalWins },
        dailyWins: { ...stats.dailyWins },
        recentWinners: [...stats.recentWinners],
      } as Readonly<Stats>;
    },

    getTopCountries(n) {
      return Object.entries(stats.dailyWins)
        .map(([code, wins]) => ({ code, wins }))
        .sort((a, b) => b.wins - a.wins)
        .slice(0, n);
    },
  };
}

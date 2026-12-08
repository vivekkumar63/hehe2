# Flag World Survival Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 1080×1920 vertical survival arena game where 98 country flag balls bounce inside a circular arena, escape through one gap to get eliminated, and the last ball wins — running automatically in stream mode forever.

**Architecture:** Vite+TypeScript project. Matter.js handles physics simulation (bodies, collisions, world step). PixiJS v8 handles all rendering via WebGL (background, arena, ball sprites, UI overlays). A central game state machine drives round lifecycle. Physics and rendering are synced every frame via the PixiJS ticker.

**Tech Stack:** Vite 5, TypeScript 5, Matter.js 0.19, PixiJS v8, pixi-filters, seedrandom, Vitest

---

## File Map

| File | Responsibility |
|---|---|
| `index.html` | Entry point, mounts canvas |
| `src/main.ts` | Bootstrap: init PixiJS, load textures, start game loop |
| `src/config.ts` | All tunable constants (arena size, physics, timing) |
| `src/countries.ts` | 98-country list with ISO codes and display names |
| `src/physics/engine.ts` | Matter.js Engine + Runner creation and step |
| `src/physics/arena.ts` | Build circular wall composite with gap |
| `src/physics/collision.ts` | Gap exit detection, per-tick check |
| `src/rendering/app.ts` | PixiJS Application init, resize handler, stage layers |
| `src/rendering/background.ts` | Navy gradient, grid, ambient particles, stadium lights |
| `src/rendering/arena.ts` | Arena ring graphics, glow filter, energy pulse, gap marker |
| `src/rendering/ball.ts` | Flag-textured ball sprite with circular mask and shading |
| `src/rendering/particles.ts` | Elimination burst and winner confetti |
| `src/game/state.ts` | GameState enum and StateManager |
| `src/game/round.ts` | Round lifecycle: spawn, anti-stuck, cleanup, auto-loop |
| `src/game/leaderboard.ts` | localStorage stats, daily reset, win recording |
| `src/ui/hud.ts` | Top HUD: title, round number, remaining counter |
| `src/ui/elimination.ts` | Elimination flash overlay (1.5s non-blocking) |
| `src/ui/stages.ts` | FINAL 10/5/3/2 center announcements |
| `src/ui/winner.ts` | Victory screen with spotlight and confetti |
| `src/ui/leaderboard-ui.ts` | Bottom strip: recent winners + top-5 |
| `src/audio/sounds.ts` | Web Audio API procedural sound synthesis |
| `tests/game/state.test.ts` | State machine transitions |
| `tests/game/leaderboard.test.ts` | Stats tracking and daily reset |
| `tests/physics/collision.test.ts` | Gap exit geometry |

---

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `index.html`
- Create: `src/main.ts` (stub)

- [ ] **Step 1: Create the project directory structure**

```bash
mkdir -p src/physics src/rendering src/game src/ui src/audio tests/game tests/physics
```

- [ ] **Step 2: Create package.json**

```json
{
  "name": "flag-world-survival",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "matter-js": "^0.19.0",
    "pixi.js": "^8.0.0",
    "pixi-filters": "^6.0.0",
    "seedrandom": "^3.0.5"
  },
  "devDependencies": {
    "@types/matter-js": "^0.19.6",
    "@types/seedrandom": "^3.0.8",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "resolveJsonModule": true,
    "outDir": "dist",
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 4: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
  },
  build: {
    target: 'es2022',
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
});
```

- [ ] **Step 5: Create index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Flag World Survival</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%; height: 100%;
      background: #000;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    #game-container {
      position: relative;
    }
    canvas {
      display: block;
    }
  </style>
</head>
<body>
  <div id="game-container"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
```

- [ ] **Step 6: Create src/main.ts stub**

```typescript
async function main() {
  console.log('Flag World Survival starting...');
}

main().catch(console.error);
```

- [ ] **Step 7: Install dependencies**

```bash
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 8: Verify dev server starts**

```bash
npm run dev
```

Expected: `http://localhost:5173` serves a blank black page with no console errors.

- [ ] **Step 9: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Vite+TypeScript project with Matter.js and PixiJS"
```

---

## Task 2: Config and Countries

**Files:**
- Create: `src/config.ts`
- Create: `src/countries.ts`

- [ ] **Step 1: Create src/config.ts**

Note: ARENA_RADIUS is 460 (not 620 from the spec — 620 exceeds the 1080px canvas width). Arena center is placed at y=850 to center it between the 120px HUD and 280px bottom strip.

```typescript
export const CONFIG = {
  CANVAS_WIDTH: 1080,
  CANVAS_HEIGHT: 1920,

  // Arena
  ARENA_CENTER_X: 540,
  ARENA_CENTER_Y: 850,
  ARENA_RADIUS: 460,
  GAP_DEGREES: 36,
  GAP_ANGLE: (3 * Math.PI) / 2, // 270° = bottom of circle

  // Physics
  BALL_RADIUS: 28,
  BALL_COUNT: 98,
  RESTITUTION: 0.85,
  FRICTION: 0,
  FRICTION_AIR: 0.001,
  MIN_SPEED: 3,
  MAX_SPEED: 6,
  WALL_SEGMENTS: 180,
  WALL_THICKNESS: 10,

  // Anti-stuck
  ANTI_STUCK_INTERVAL_MS: 5000,
  ANTI_STUCK_THRESHOLD: 0.5,
  ANTI_STUCK_IMPULSE: 2,

  // Timing (ms)
  COUNTDOWN_DURATION: 4000,
  ELIMINATION_DISPLAY_MS: 1500,
  WINNER_DISPLAY_MS: 6000,
  LEADERBOARD_DISPLAY_MS: 2500,
  PRE_ROUND_DELAY_MS: 3000,

  // Visual
  BALL_DIAMETER: 56,             // BALL_RADIUS * 2, used for sprite sizing
  ACCENT_COLORS: [
    0x00d4ff, // cyan
    0xb44dff, // purple
    0xffd700, // gold
    0x00ff88, // green
    0xff4daa, // pink
    0xff8800, // orange
  ] as const,
} as const;
```

- [ ] **Step 2: Create src/countries.ts**

```typescript
export interface Country {
  code: string;   // ISO 3166-1 alpha-2 lowercase
  name: string;   // Display name
  emoji: string;  // Flag emoji (for UI overlays)
}

export const COUNTRIES: Country[] = [
  // North America (8)
  { code: 'us', name: 'USA', emoji: '🇺🇸' },
  { code: 'ca', name: 'CANADA', emoji: '🇨🇦' },
  { code: 'mx', name: 'MEXICO', emoji: '🇲🇽' },
  { code: 'gt', name: 'GUATEMALA', emoji: '🇬🇹' },
  { code: 'cu', name: 'CUBA', emoji: '🇨🇺' },
  { code: 'ht', name: 'HAITI', emoji: '🇭🇹' },
  { code: 'do', name: 'DOM. REP.', emoji: '🇩🇴' },
  { code: 'jm', name: 'JAMAICA', emoji: '🇯🇲' },
  // South America (12)
  { code: 'br', name: 'BRAZIL', emoji: '🇧🇷' },
  { code: 'ar', name: 'ARGENTINA', emoji: '🇦🇷' },
  { code: 'co', name: 'COLOMBIA', emoji: '🇨🇴' },
  { code: 've', name: 'VENEZUELA', emoji: '🇻🇪' },
  { code: 'pe', name: 'PERU', emoji: '🇵🇪' },
  { code: 'cl', name: 'CHILE', emoji: '🇨🇱' },
  { code: 'ec', name: 'ECUADOR', emoji: '🇪🇨' },
  { code: 'bo', name: 'BOLIVIA', emoji: '🇧🇴' },
  { code: 'py', name: 'PARAGUAY', emoji: '🇵🇾' },
  { code: 'uy', name: 'URUGUAY', emoji: '🇺🇾' },
  { code: 'gy', name: 'GUYANA', emoji: '🇬🇾' },
  { code: 'sr', name: 'SURINAME', emoji: '🇸🇷' },
  // Europe (30)
  { code: 'gb', name: 'UK', emoji: '🇬🇧' },
  { code: 'fr', name: 'FRANCE', emoji: '🇫🇷' },
  { code: 'de', name: 'GERMANY', emoji: '🇩🇪' },
  { code: 'it', name: 'ITALY', emoji: '🇮🇹' },
  { code: 'es', name: 'SPAIN', emoji: '🇪🇸' },
  { code: 'pt', name: 'PORTUGAL', emoji: '🇵🇹' },
  { code: 'nl', name: 'NETHERLANDS', emoji: '🇳🇱' },
  { code: 'be', name: 'BELGIUM', emoji: '🇧🇪' },
  { code: 'ch', name: 'SWITZERLAND', emoji: '🇨🇭' },
  { code: 'at', name: 'AUSTRIA', emoji: '🇦🇹' },
  { code: 'se', name: 'SWEDEN', emoji: '🇸🇪' },
  { code: 'no', name: 'NORWAY', emoji: '🇳🇴' },
  { code: 'dk', name: 'DENMARK', emoji: '🇩🇰' },
  { code: 'fi', name: 'FINLAND', emoji: '🇫🇮' },
  { code: 'pl', name: 'POLAND', emoji: '🇵🇱' },
  { code: 'cz', name: 'CZECHIA', emoji: '🇨🇿' },
  { code: 'sk', name: 'SLOVAKIA', emoji: '🇸🇰' },
  { code: 'hu', name: 'HUNGARY', emoji: '🇭🇺' },
  { code: 'ro', name: 'ROMANIA', emoji: '🇷🇴' },
  { code: 'bg', name: 'BULGARIA', emoji: '🇧🇬' },
  { code: 'hr', name: 'CROATIA', emoji: '🇭🇷' },
  { code: 'rs', name: 'SERBIA', emoji: '🇷🇸' },
  { code: 'gr', name: 'GREECE', emoji: '🇬🇷' },
  { code: 'ua', name: 'UKRAINE', emoji: '🇺🇦' },
  { code: 'ru', name: 'RUSSIA', emoji: '🇷🇺' },
  { code: 'ie', name: 'IRELAND', emoji: '🇮🇪' },
  { code: 'is', name: 'ICELAND', emoji: '🇮🇸' },
  { code: 'lu', name: 'LUXEMBOURG', emoji: '🇱🇺' },
  { code: 'al', name: 'ALBANIA', emoji: '🇦🇱' },
  { code: 'ee', name: 'ESTONIA', emoji: '🇪🇪' },
  // Africa (20)
  { code: 'ng', name: 'NIGERIA', emoji: '🇳🇬' },
  { code: 'za', name: 'S. AFRICA', emoji: '🇿🇦' },
  { code: 'eg', name: 'EGYPT', emoji: '🇪🇬' },
  { code: 'et', name: 'ETHIOPIA', emoji: '🇪🇹' },
  { code: 'ke', name: 'KENYA', emoji: '🇰🇪' },
  { code: 'gh', name: 'GHANA', emoji: '🇬🇭' },
  { code: 'tz', name: 'TANZANIA', emoji: '🇹🇿' },
  { code: 'ug', name: 'UGANDA', emoji: '🇺🇬' },
  { code: 'dz', name: 'ALGERIA', emoji: '🇩🇿' },
  { code: 'ma', name: 'MOROCCO', emoji: '🇲🇦' },
  { code: 'ao', name: 'ANGOLA', emoji: '🇦🇴' },
  { code: 'cm', name: 'CAMEROON', emoji: '🇨🇲' },
  { code: 'ci', name: "CÔTE D'IVOIRE", emoji: '🇨🇮' },
  { code: 'sn', name: 'SENEGAL', emoji: '🇸🇳' },
  { code: 'tn', name: 'TUNISIA', emoji: '🇹🇳' },
  { code: 'zm', name: 'ZAMBIA', emoji: '🇿🇲' },
  { code: 'zw', name: 'ZIMBABWE', emoji: '🇿🇼' },
  { code: 'rw', name: 'RWANDA', emoji: '🇷🇼' },
  { code: 'sd', name: 'SUDAN', emoji: '🇸🇩' },
  { code: 'mz', name: 'MOZAMBIQUE', emoji: '🇲🇿' },
  // Asia (22)
  { code: 'cn', name: 'CHINA', emoji: '🇨🇳' },
  { code: 'jp', name: 'JAPAN', emoji: '🇯🇵' },
  { code: 'kr', name: 'S. KOREA', emoji: '🇰🇷' },
  { code: 'in', name: 'INDIA', emoji: '🇮🇳' },
  { code: 'pk', name: 'PAKISTAN', emoji: '🇵🇰' },
  { code: 'bd', name: 'BANGLADESH', emoji: '🇧🇩' },
  { code: 'id', name: 'INDONESIA', emoji: '🇮🇩' },
  { code: 'ph', name: 'PHILIPPINES', emoji: '🇵🇭' },
  { code: 'vn', name: 'VIETNAM', emoji: '🇻🇳' },
  { code: 'th', name: 'THAILAND', emoji: '🇹🇭' },
  { code: 'my', name: 'MALAYSIA', emoji: '🇲🇾' },
  { code: 'sg', name: 'SINGAPORE', emoji: '🇸🇬' },
  { code: 'mm', name: 'MYANMAR', emoji: '🇲🇲' },
  { code: 'tr', name: 'TÜRKIYE', emoji: '🇹🇷' },
  { code: 'sa', name: 'SAUDI ARABIA', emoji: '🇸🇦' },
  { code: 'ae', name: 'UAE', emoji: '🇦🇪' },
  { code: 'ir', name: 'IRAN', emoji: '🇮🇷' },
  { code: 'il', name: 'ISRAEL', emoji: '🇮🇱' },
  { code: 'kz', name: 'KAZAKHSTAN', emoji: '🇰🇿' },
  { code: 'uz', name: 'UZBEKISTAN', emoji: '🇺🇿' },
  { code: 'kw', name: 'KUWAIT', emoji: '🇰🇼' },
  { code: 'qa', name: 'QATAR', emoji: '🇶🇦' },
  // Oceania (6)
  { code: 'au', name: 'AUSTRALIA', emoji: '🇦🇺' },
  { code: 'nz', name: 'NEW ZEALAND', emoji: '🇳🇿' },
  { code: 'pg', name: 'PAPUA N.G.', emoji: '🇵🇬' },
  { code: 'fj', name: 'FIJI', emoji: '🇫🇯' },
  { code: 'ws', name: 'SAMOA', emoji: '🇼🇸' },
  { code: 'to', name: 'TONGA', emoji: '🇹🇴' },
];

export function getFlagUrl(code: string): string {
  return `https://flagcdn.com/w80/${code}.png`;
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/config.ts src/countries.ts
git commit -m "feat: add game config and 98-country list"
```

---

## Task 3: Game State Machine

**Files:**
- Create: `src/game/state.ts`
- Create: `tests/game/state.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// tests/game/state.test.ts
import { describe, it, expect, vi } from 'vitest';
import { GameState, createStateManager } from '../../src/game/state';

describe('StateManager', () => {
  it('starts in IDLE', () => {
    const sm = createStateManager();
    expect(sm.current).toBe(GameState.IDLE);
  });

  it('transitions IDLE → COUNTDOWN', () => {
    const sm = createStateManager();
    sm.transition(GameState.COUNTDOWN);
    expect(sm.current).toBe(GameState.COUNTDOWN);
  });

  it('calls onTransition listener', () => {
    const sm = createStateManager();
    const cb = vi.fn();
    sm.onTransition(cb);
    sm.transition(GameState.COUNTDOWN);
    expect(cb).toHaveBeenCalledWith(GameState.IDLE, GameState.COUNTDOWN);
  });

  it('supports multiple listeners', () => {
    const sm = createStateManager();
    const a = vi.fn();
    const b = vi.fn();
    sm.onTransition(a);
    sm.onTransition(b);
    sm.transition(GameState.COUNTDOWN);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('transitions through full round cycle', () => {
    const sm = createStateManager();
    const states: GameState[] = [];
    sm.onTransition((_, next) => states.push(next));
    sm.transition(GameState.COUNTDOWN);
    sm.transition(GameState.BATTLE);
    sm.transition(GameState.WINNER);
    sm.transition(GameState.LEADERBOARD);
    sm.transition(GameState.IDLE);
    expect(states).toEqual([
      GameState.COUNTDOWN,
      GameState.BATTLE,
      GameState.WINNER,
      GameState.LEADERBOARD,
      GameState.IDLE,
    ]);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: `Cannot find module '../../src/game/state'`

- [ ] **Step 3: Implement state.ts**

```typescript
// src/game/state.ts
export enum GameState {
  IDLE = 'IDLE',
  COUNTDOWN = 'COUNTDOWN',
  BATTLE = 'BATTLE',
  WINNER = 'WINNER',
  LEADERBOARD = 'LEADERBOARD',
}

export interface StateManager {
  current: GameState;
  transition(next: GameState): void;
  onTransition(cb: (from: GameState, to: GameState) => void): () => void;
}

export function createStateManager(): StateManager {
  let current = GameState.IDLE;
  const listeners: Array<(from: GameState, to: GameState) => void> = [];

  return {
    get current() { return current; },

    transition(next: GameState) {
      const prev = current;
      current = next;
      listeners.forEach(cb => cb(prev, next));
    },

    onTransition(cb) {
      listeners.push(cb);
      return () => {
        const idx = listeners.indexOf(cb);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    },
  };
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all 5 state tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/game/state.ts tests/game/state.test.ts
git commit -m "feat: add game state machine with transition listeners"
```

---

## Task 4: Leaderboard Logic

**Files:**
- Create: `src/game/leaderboard.ts`
- Create: `tests/game/leaderboard.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/game/leaderboard.test.ts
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
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: `Cannot find module '../../src/game/leaderboard'`

- [ ] **Step 3: Implement leaderboard.ts**

```typescript
// src/game/leaderboard.ts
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
      return stats;
    },

    getTopCountries(n) {
      return Object.entries(stats.dailyWins)
        .map(([code, wins]) => ({ code, wins }))
        .sort((a, b) => b.wins - a.wins)
        .slice(0, n);
    },
  };
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all 6 leaderboard tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/game/leaderboard.ts tests/game/leaderboard.test.ts
git commit -m "feat: add leaderboard with localStorage persistence and daily reset"
```

---

## Task 5: Physics Engine Setup

**Files:**
- Create: `src/physics/engine.ts`

- [ ] **Step 1: Create src/physics/engine.ts**

```typescript
// src/physics/engine.ts
import Matter from 'matter-js';

export interface PhysicsEngine {
  engine: Matter.Engine;
  step(deltaMs: number): void;
  destroy(): void;
}

export function createPhysicsEngine(): PhysicsEngine {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 0 },  // zero gravity — balls move freely
    positionIterations: 10,
    velocityIterations: 8,
  });

  return {
    engine,

    step(deltaMs: number) {
      Matter.Engine.update(engine, deltaMs);
    },

    destroy() {
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    },
  };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/physics/engine.ts
git commit -m "feat: add Matter.js physics engine wrapper"
```

---

## Task 6: Arena Boundary

**Files:**
- Create: `src/physics/arena.ts`

- [ ] **Step 1: Create src/physics/arena.ts**

The arena is built from `WALL_SEGMENTS` thin static rectangle bodies placed around the circle. Bodies in the gap angular range are skipped. The gap is centered at `GAP_ANGLE` (270° = bottom).

```typescript
// src/physics/arena.ts
import Matter from 'matter-js';
import { CONFIG } from '../config';

export interface ArenaWall {
  bodies: Matter.Body[];
  gapStartAngle: number;
  gapEndAngle: number;
}

function normalizeAngle(a: number): number {
  return ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function isInGapRange(angle: number, gapStart: number, gapEnd: number): boolean {
  const a = normalizeAngle(angle);
  const s = normalizeAngle(gapStart);
  const e = normalizeAngle(gapEnd);
  if (s <= e) return a >= s && a <= e;
  // wrap-around case
  return a >= s || a <= e;
}

export function buildArena(
  world: Matter.World,
  cx: number,
  cy: number,
  radius: number,
): ArenaWall {
  const N = CONFIG.WALL_SEGMENTS;
  const segAngle = (2 * Math.PI) / N;
  const gapHalf = (CONFIG.GAP_DEGREES * Math.PI) / 180 / 2;
  const gapStart = CONFIG.GAP_ANGLE - gapHalf;
  const gapEnd = CONFIG.GAP_ANGLE + gapHalf;

  const segLength = (2 * Math.PI * radius) / N * 1.05; // slight overlap
  const bodies: Matter.Body[] = [];

  for (let i = 0; i < N; i++) {
    const angle = (i / N) * 2 * Math.PI;
    if (isInGapRange(angle, gapStart, gapEnd)) continue;

    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);

    const body = Matter.Bodies.rectangle(x, y, segLength, CONFIG.WALL_THICKNESS, {
      isStatic: true,
      angle: angle + Math.PI / 2,
      restitution: CONFIG.RESTITUTION,
      friction: CONFIG.FRICTION,
      frictionStatic: 0,
      label: 'wall',
    });
    bodies.push(body);
  }

  Matter.World.add(world, bodies);

  return { bodies, gapStartAngle: gapStart, gapEndAngle: gapEnd };
}

export function removeArena(world: Matter.World, arena: ArenaWall): void {
  Matter.World.remove(world, arena.bodies);
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/physics/arena.ts
git commit -m "feat: build circular arena wall from static segment bodies with gap"
```

---

## Task 7: Gap Exit Detection

**Files:**
- Create: `src/physics/collision.ts`
- Create: `tests/physics/collision.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// tests/physics/collision.test.ts
import { describe, it, expect } from 'vitest';
import { isExitingThroughGap } from '../../src/physics/collision';

describe('isExitingThroughGap', () => {
  const cx = 540, cy = 850, r = 460;
  const gapCenterAngle = (3 * Math.PI) / 2; // 270° = bottom
  const gapDegrees = 36;

  it('returns false for ball inside arena', () => {
    // Ball at center of arena
    expect(isExitingThroughGap(cx, cy, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns false for ball outside arena but NOT in gap', () => {
    // Ball outside at top (90°) — not in gap at bottom (270°)
    const bx = cx;
    const by = cy - r - 50; // above arena
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });

  it('returns true for ball outside arena in gap zone', () => {
    // Ball below arena at 270° (straight down from center)
    const bx = cx;
    const by = cy + r + 50; // below arena, in gap zone
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns true for ball slightly outside in gap edge', () => {
    // Ball at 270° + 15° (within 18° gap half)
    const angle = gapCenterAngle + (15 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy + (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(true);
  });

  it('returns false for ball outside at gap edge but beyond gap', () => {
    // Ball at 270° + 20° (beyond 18° gap half)
    const angle = gapCenterAngle + (20 * Math.PI) / 180;
    const bx = cx + (r + 30) * Math.cos(angle);
    const by = cy + (r + 30) * Math.sin(angle);
    expect(isExitingThroughGap(bx, by, cx, cy, r, gapCenterAngle, gapDegrees)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: `Cannot find module '../../src/physics/collision'`

- [ ] **Step 3: Implement collision.ts**

```typescript
// src/physics/collision.ts
import Matter from 'matter-js';

function normalizeAngle(a: number): number {
  return ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}

function angleDiff(a: number, b: number): number {
  const d = normalizeAngle(a - b);
  return d > Math.PI ? d - 2 * Math.PI : d;
}

export function isExitingThroughGap(
  bx: number,
  by: number,
  cx: number,
  cy: number,
  arenaRadius: number,
  gapCenterAngle: number,
  gapDegrees: number,
): boolean {
  const dx = bx - cx;
  const dy = by - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist <= arenaRadius) return false;

  const ballAngle = Math.atan2(dy, dx);
  const gapHalf = (gapDegrees * Math.PI) / 180 / 2;
  return Math.abs(angleDiff(ballAngle, gapCenterAngle)) <= gapHalf;
}

export function checkBallExits(
  bodies: Matter.Body[],
  cx: number,
  cy: number,
  arenaRadius: number,
  gapCenterAngle: number,
  gapDegrees: number,
): Matter.Body[] {
  return bodies.filter(b =>
    isExitingThroughGap(b.position.x, b.position.y, cx, cy, arenaRadius, gapCenterAngle, gapDegrees)
  );
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all 5 collision tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/physics/collision.ts tests/physics/collision.test.ts
git commit -m "feat: add gap exit detection geometry with tests"
```

---

## Task 8: PixiJS Application Setup

**Files:**
- Create: `src/rendering/app.ts`

- [ ] **Step 1: Create src/rendering/app.ts**

```typescript
// src/rendering/app.ts
import { Application, Container } from 'pixi.js';
import { CONFIG } from '../config';

export interface RenderLayers {
  background: Container;
  arena: Container;
  balls: Container;
  particles: Container;
  ui: Container;
  overlay: Container; // winner screen, z=10
}

export interface GameApp {
  app: Application;
  layers: RenderLayers;
  destroy(): void;
}

export async function createApp(mountEl: HTMLElement): Promise<GameApp> {
  const app = new Application();
  await app.init({
    width: CONFIG.CANVAS_WIDTH,
    height: CONFIG.CANVAS_HEIGHT,
    background: 0x020815,
    antialias: true,
    resolution: 1,
    autoDensity: true,
  });

  mountEl.appendChild(app.canvas);

  // Scale canvas to fill viewport while preserving 9:16
  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetRatio = CONFIG.CANVAS_WIDTH / CONFIG.CANVAS_HEIGHT;
    const actualRatio = vw / vh;
    let scale: number;
    if (actualRatio > targetRatio) {
      scale = vh / CONFIG.CANVAS_HEIGHT;
    } else {
      scale = vw / CONFIG.CANVAS_WIDTH;
    }
    const w = CONFIG.CANVAS_WIDTH * scale;
    const h = CONFIG.CANVAS_HEIGHT * scale;
    app.canvas.style.width = `${w}px`;
    app.canvas.style.height = `${h}px`;
  }

  window.addEventListener('resize', resize);
  resize();

  // Stage layers (z-order)
  const layers: RenderLayers = {
    background: new Container(),
    arena: new Container(),
    balls: new Container(),
    particles: new Container(),
    ui: new Container(),
    overlay: new Container(),
  };

  [
    layers.background,
    layers.arena,
    layers.balls,
    layers.particles,
    layers.ui,
    layers.overlay,
  ].forEach(layer => app.stage.addChild(layer));

  return {
    app,
    layers,
    destroy() {
      window.removeEventListener('resize', resize);
      app.destroy(true);
    },
  };
}
```

- [ ] **Step 2: Update src/main.ts to test PixiJS init**

```typescript
// src/main.ts
import { createApp } from './rendering/app';

async function main() {
  const container = document.getElementById('game-container')!;
  const { app } = await createApp(container);
  console.log('PixiJS initialized', app.renderer.width, 'x', app.renderer.height);
}

main().catch(console.error);
```

- [ ] **Step 3: Run dev server and verify**

```bash
npm run dev
```

Open `http://localhost:5173`. Expected: dark blue-black canvas visible, no console errors, canvas scales to fit window.

- [ ] **Step 4: Commit**

```bash
git add src/rendering/app.ts src/main.ts
git commit -m "feat: PixiJS app with layered stage and 9:16 resize handler"
```

---

## Task 9: Background Rendering

**Files:**
- Create: `src/rendering/background.ts`

- [ ] **Step 1: Create src/rendering/background.ts**

```typescript
// src/rendering/background.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  alpha: number;
  baseAlpha: number;
  size: number;
  phase: number;
}

export interface Background {
  container: Container;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createBackground(): Background {
  const container = new Container();
  const g = new Graphics();
  container.addChild(g);

  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  // Gradient background via multiple rectangles
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const alpha = 0.03 + t * 0.02;
    // Navy to slightly darker navy
    g.rect(0, (H / steps) * i, W, H / steps + 1)
      .fill({ color: 0x020c1e, alpha });
  }

  // Grid lines (horizontal)
  const gridSpacing = 80;
  g.setStrokeStyle({ width: 1, color: 0x1a3a6e, alpha: 0.06 });
  for (let y = 0; y < H; y += gridSpacing) {
    g.moveTo(0, y).lineTo(W, y);
  }
  for (let x = 0; x < W; x += gridSpacing) {
    g.moveTo(x, 0).lineTo(x, H);
  }
  g.stroke();

  // Stadium corner lights (4 radial blobs)
  const lights = [
    { x: -80, y: -80 },
    { x: W + 80, y: -80 },
    { x: -80, y: H + 80 },
    { x: W + 80, y: H + 80 },
  ];
  lights.forEach(({ x, y }) => {
    const radius = 380;
    for (let r = radius; r > 0; r -= 30) {
      const a = (1 - r / radius) * 0.04;
      g.circle(x, y, r).fill({ color: 0x0044aa, alpha: a });
    }
  });

  // Ambient floating particles
  const PARTICLE_COUNT = 80;
  const particles: Particle[] = [];
  const pGraphics = new Graphics();
  container.addChild(pGraphics);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: 0,
      baseAlpha: 0.1 + Math.random() * 0.2,
      size: 1 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    });
  }

  let elapsed = 0;

  function update(ticker: Ticker) {
    elapsed += ticker.deltaMS;
    const t = elapsed / 1000;

    pGraphics.clear();

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x += W;
      if (p.x > W) p.x -= W;
      if (p.y < 0) p.y += H;
      if (p.y > H) p.y -= H;

      p.alpha = p.baseAlpha * (0.5 + 0.5 * Math.sin(t * 0.8 + p.phase));
      pGraphics.circle(p.x, p.y, p.size).fill({ color: 0x4488cc, alpha: p.alpha });
    }
  }

  return { container, update, destroy: () => container.destroy({ children: true }) };
}
```

- [ ] **Step 2: Wire background into main.ts**

```typescript
// src/main.ts
import { Application, Ticker } from 'pixi.js';
import { createApp } from './rendering/app';
import { createBackground } from './rendering/background';

async function main() {
  const container = document.getElementById('game-container')!;
  const { app, layers } = await createApp(container);
  const bg = createBackground();
  layers.background.addChild(bg.container);
  app.ticker.add((ticker: Ticker) => bg.update(ticker));
}

main().catch(console.error);
```

- [ ] **Step 3: Visual verification**

```bash
npm run dev
```

Open `http://localhost:5173`. Expected: dark navy background with faint grid, subtle glowing corner lights, and slowly drifting particles. No console errors.

- [ ] **Step 4: Commit**

```bash
git add src/rendering/background.ts src/main.ts
git commit -m "feat: background with grid, stadium lights, and ambient particles"
```

---

## Task 10: Arena Visuals

**Files:**
- Create: `src/rendering/arena.ts`

- [ ] **Step 1: Create src/rendering/arena.ts**

```typescript
// src/rendering/arena.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { GlowFilter } from 'pixi-filters';
import { CONFIG } from '../config';

export interface ArenaRenderer {
  container: Container;
  setAccentColor(color: number): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createArenaRenderer(): ArenaRenderer {
  const container = new Container();

  const cx = CONFIG.ARENA_CENTER_X;
  const cy = CONFIG.ARENA_CENTER_Y;
  const r = CONFIG.ARENA_RADIUS;
  const gapHalf = (CONFIG.GAP_DEGREES * Math.PI) / 180 / 2;
  const gapCenter = CONFIG.GAP_ANGLE;
  const gapStart = gapCenter - gapHalf;
  const gapEnd = gapCenter + gapHalf;

  let accentColor = CONFIG.ACCENT_COLORS[0];

  // Inner fill (very dark, slightly lit)
  const innerFill = new Graphics();
  innerFill.circle(cx, cy, r - 6).fill({ color: 0x020c1e, alpha: 1 });
  container.addChild(innerFill);

  // Arena arc ring (skips gap)
  const ring = new Graphics();
  container.addChild(ring);

  // Energy pulse ring (slightly outside)
  const pulse = new Graphics();
  container.addChild(pulse);

  // Gap marker
  const gapMarker = new Graphics();
  container.addChild(gapMarker);

  // Glow filter on the ring
  const glow = new GlowFilter({ color: accentColor, distance: 20, outerStrength: 1.5, innerStrength: 0 });
  ring.filters = [glow];

  function drawRing(color: number) {
    ring.clear();
    // Draw arc from gapEnd to gapStart going counter-clockwise (i.e., the non-gap portion)
    ring.setStrokeStyle({ width: 6, color, alpha: 1 });
    ring.arc(cx, cy, r, gapEnd, gapStart + 2 * Math.PI);
    ring.stroke();

    // Metallic inner rim
    ring.setStrokeStyle({ width: 2, color: 0xc0d8ff, alpha: 0.4 });
    ring.arc(cx, cy, r - 8, gapEnd, gapStart + 2 * Math.PI);
    ring.stroke();
  }

  function drawGapMarker() {
    gapMarker.clear();
    // Gap sides — orange indicator lines
    gapMarker.setStrokeStyle({ width: 4, color: 0xff4400, alpha: 1 });
    const edgeLen = 30;
    for (const edgeAngle of [gapStart, gapEnd]) {
      const ex = cx + r * Math.cos(edgeAngle);
      const ey = cy + r * Math.sin(edgeAngle);
      const ex2 = cx + (r + edgeLen) * Math.cos(edgeAngle);
      const ey2 = cy + (r + edgeLen) * Math.sin(edgeAngle);
      gapMarker.moveTo(ex, ey).lineTo(ex2, ey2);
    }
    gapMarker.stroke();

    // Arrow pointing outward at gap center
    const arrowX = cx + (r + 45) * Math.cos(gapCenter);
    const arrowY = cy + (r + 45) * Math.sin(gapCenter);
    gapMarker.setStrokeStyle({ width: 3, color: 0xff6600, alpha: 0.9 });
    gapMarker.moveTo(
      arrowX - 12 * Math.cos(gapCenter - Math.PI / 6),
      arrowY - 12 * Math.sin(gapCenter - Math.PI / 6),
    ).lineTo(arrowX, arrowY).lineTo(
      arrowX - 12 * Math.cos(gapCenter + Math.PI / 6),
      arrowY - 12 * Math.sin(gapCenter + Math.PI / 6),
    );
    gapMarker.stroke();
  }

  drawRing(accentColor);
  drawGapMarker();

  let elapsed = 0;

  function update(ticker: Ticker) {
    elapsed += ticker.deltaMS;
    const t = elapsed / 1000;
    const pulseAlpha = 0.15 + 0.1 * Math.sin(t * (2 * Math.PI) / 3);

    pulse.clear();
    pulse.setStrokeStyle({ width: 12, color: accentColor, alpha: pulseAlpha });
    pulse.arc(cx, cy, r + 4, gapEnd, gapStart + 2 * Math.PI);
    pulse.stroke();
  }

  return {
    container,
    setAccentColor(color: number) {
      accentColor = color;
      glow.color = color;
      drawRing(color);
    },
    update,
    destroy: () => container.destroy({ children: true }),
  };
}
```

- [ ] **Step 2: Wire arena into main.ts**

```typescript
// src/main.ts
import { Ticker } from 'pixi.js';
import { createApp } from './rendering/app';
import { createBackground } from './rendering/background';
import { createArenaRenderer } from './rendering/arena';

async function main() {
  const container = document.getElementById('game-container')!;
  const { app, layers } = await createApp(container);

  const bg = createBackground();
  layers.background.addChild(bg.container);

  const arenaRenderer = createArenaRenderer();
  layers.arena.addChild(arenaRenderer.container);

  app.ticker.add((ticker: Ticker) => {
    bg.update(ticker);
    arenaRenderer.update(ticker);
  });
}

main().catch(console.error);
```

- [ ] **Step 3: Visual verification**

```bash
npm run dev
```

Expected: glowing cyan arena ring on the dark background, orange gap markers at the bottom, pulsing outer ring. No console errors.

- [ ] **Step 4: Commit**

```bash
git add src/rendering/arena.ts src/main.ts
git commit -m "feat: arena ring renderer with glow filter, energy pulse, gap marker"
```

---

## Task 11: Ball Sprites

**Files:**
- Create: `src/rendering/ball.ts`

- [ ] **Step 1: Create src/rendering/ball.ts**

```typescript
// src/rendering/ball.ts
import { Assets, Container, Graphics, Sprite, Texture, Ticker } from 'pixi.js';
import { CONFIG } from '../config';
import { Country, getFlagUrl } from '../countries';

const textureCache = new Map<string, Texture>();

async function loadFlagTexture(code: string): Promise<Texture> {
  const cached = textureCache.get(code);
  if (cached) return cached;
  const url = getFlagUrl(code);
  try {
    const tex = await Assets.load<Texture>(url);
    textureCache.set(code, tex);
    return tex;
  } catch {
    // Fallback: colored circle texture if flag fails to load
    const fallback = Texture.WHITE;
    textureCache.set(code, fallback);
    return fallback;
  }
}

export async function preloadAllFlags(countries: Country[]): Promise<void> {
  await Promise.allSettled(countries.map(c => loadFlagTexture(c.code)));
}

export interface BallSprite {
  container: Container;
  countryCode: string;
  setPosition(x: number, y: number): void;
  playExitAnimation(): Promise<void>;
  destroy(): void;
}

export async function createBallSprite(country: Country): Promise<BallSprite> {
  const r = CONFIG.BALL_RADIUS;
  const container = new Container();

  const flagTex = await loadFlagTexture(country.code);

  // Circular mask
  const mask = new Graphics();
  mask.circle(0, 0, r - 1).fill(0xffffff);

  // Flag sprite (fill the circle)
  const flagSprite = new Sprite(flagTex);
  flagSprite.width = r * 2;
  flagSprite.height = r * 2;
  flagSprite.anchor.set(0.5);
  flagSprite.mask = mask;

  // Rim
  const rim = new Graphics();
  rim.setStrokeStyle({ width: 2, color: 0xffffff, alpha: 0.5 });
  rim.circle(0, 0, r - 1).stroke();

  // Specular highlight (3D illusion)
  const highlight = new Graphics();
  highlight.ellipse(-r * 0.2, -r * 0.28, r * 0.45, r * 0.32)
    .fill({ color: 0xffffff, alpha: 0.22 });

  // Shadow
  const shadow = new Graphics();
  shadow.ellipse(r * 0.15, r * 0.2, r * 0.5, r * 0.35)
    .fill({ color: 0x000022, alpha: 0.3 });

  container.addChild(mask, flagSprite, shadow, rim, highlight);
  container.label = country.code;

  return {
    container,
    countryCode: country.code,

    setPosition(x, y) {
      container.x = x;
      container.y = y;
    },

    async playExitAnimation() {
      // Ball flies outward for 400ms then disappears
      const startX = container.x;
      const startY = container.y;
      const cx = CONFIG.ARENA_CENTER_X;
      const cy = CONFIG.ARENA_CENTER_Y;
      const dx = startX - cx;
      const dy = startY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      await new Promise<void>(resolve => {
        let t = 0;
        function tick(ticker: Ticker) {
          t += ticker.deltaMS;
          const progress = Math.min(t / 400, 1);
          container.x = startX + ux * progress * 200;
          container.y = startY + uy * progress * 200;
          container.alpha = 1 - progress;
          if (progress >= 1) {
            container.parent?.removeChild(container);
            resolve();
          }
        }
        // Attach to global ticker temporarily
        (globalThis as unknown as { __pixiTicker?: Ticker }).__pixiTicker?.add(tick);
        setTimeout(() => {
          (globalThis as unknown as { __pixiTicker?: Ticker }).__pixiTicker?.remove(tick);
          resolve();
        }, 500);
      });
    },

    destroy() {
      container.destroy({ children: true });
    },
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/rendering/ball.ts
git commit -m "feat: ball sprite with flag texture, circular mask, 3D shading"
```

---

## Task 12: Particle System

**Files:**
- Create: `src/rendering/particles.ts`

- [ ] **Step 1: Create src/rendering/particles.ts**

```typescript
// src/rendering/particles.ts
import { Container, Graphics, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  rotation: number;
  rotSpeed: number;
}

export interface ParticleSystem {
  container: Container;
  spawnElimination(x: number, y: number): void;
  spawnWinnerConfetti(): void;
  update(ticker: Ticker): void;
  clear(): void;
  destroy(): void;
}

export function createParticleSystem(): ParticleSystem {
  const container = new Container();
  const graphics = new Graphics();
  container.addChild(graphics);
  let particles: Particle[] = [];

  const CONFETTI_COLORS = [
    0xff4444, 0xffaa00, 0xffff00, 0x44ff44, 0x44aaff, 0xff44ff, 0xffffff,
  ];

  function spawnElimination(x: number, y: number) {
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * 2 * Math.PI + Math.random() * 0.5;
      const speed = 2 + Math.random() * 4;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        maxLife: 0.8 + Math.random() * 0.4,
        size: 2 + Math.random() * 3,
        color: 0xff4400,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.2,
      });
    }
  }

  function spawnWinnerConfetti() {
    const W = CONFIG.CANVAS_WIDTH;
    const H = CONFIG.CANVAS_HEIGHT;
    for (let i = 0; i < 500; i++) {
      const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      particles.push({
        x: Math.random() * W,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        life: 1,
        maxLife: 2 + Math.random() * 2,
        size: 4 + Math.random() * 6,
        color,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15,
      });
    }
  }

  function update(ticker: Ticker) {
    const dt = ticker.deltaMS / 1000;
    graphics.clear();

    particles = particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gentle gravity for confetti
      p.life -= dt / p.maxLife;
      p.rotation += p.rotSpeed;
      if (p.life <= 0) return false;

      const alpha = Math.max(0, p.life);
      graphics.rect(
        p.x - p.size / 2,
        p.y - p.size / 2,
        p.size,
        p.size,
      ).fill({ color: p.color, alpha });

      return true;
    });
  }

  return {
    container,
    spawnElimination,
    spawnWinnerConfetti,
    update,
    clear() { particles = []; graphics.clear(); },
    destroy: () => container.destroy({ children: true }),
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/rendering/particles.ts
git commit -m "feat: particle system for elimination burst and winner confetti"
```

---

## Task 13: HUD

**Files:**
- Create: `src/ui/hud.ts`

- [ ] **Step 1: Create src/ui/hud.ts**

```typescript
// src/ui/hud.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface HUD {
  container: Container;
  setRound(n: number): void;
  setRemaining(current: number, total: number): void;
  setLastEliminated(name: string, emoji: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createHUD(): HUD {
  const container = new Container();
  const W = CONFIG.CANVAS_WIDTH;

  // Background bar
  const bg = new Graphics();
  bg.rect(0, 0, W, 115).fill({ color: 0x000000, alpha: 0.85 });
  bg.setStrokeStyle({ width: 1, color: 0x00d4ff, alpha: 0.3 });
  bg.moveTo(0, 115).lineTo(W, 115).stroke();
  container.addChild(bg);

  const titleStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 28,
    fontWeight: 'bold',
    fill: 0x00d4ff,
    letterSpacing: 4,
  });

  const roundStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 22,
    fill: 0xccddff,
    letterSpacing: 2,
  });

  const remainingStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 32,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 2,
  });

  const titleText = new Text({ text: '⚡ CHAOSBALL WORLD', style: titleStyle });
  titleText.anchor.set(0.5, 0);
  titleText.x = W / 2;
  titleText.y = 10;

  const roundText = new Text({ text: 'ROUND #1', style: roundStyle });
  roundText.anchor.set(0.5, 0);
  roundText.x = W / 2;
  roundText.y = 46;

  const remainingText = new Text({ text: 'REMAINING: 98 / 98', style: remainingStyle });
  remainingText.anchor.set(0.5, 0);
  remainingText.x = W / 2;
  remainingText.y = 74;

  container.addChild(titleText, roundText, remainingText);

  let remainingScale = 1;
  let remainingScaleTarget = 1;

  return {
    container,

    setRound(n) {
      roundText.text = `ROUND #${n}`;
    },

    setRemaining(current, total) {
      remainingText.text = `REMAINING: ${current} / ${total}`;
      remainingScaleTarget = 1.25;
    },

    setLastEliminated(_name, _emoji) {
      // Optionally show last eliminated in HUD — currently handled by elimination overlay
    },

    update(_ticker) {
      // Animate remaining counter pulse
      if (remainingScaleTarget !== remainingScale) {
        remainingScale += (remainingScaleTarget - remainingScale) * 0.15;
        if (Math.abs(remainingScale - remainingScaleTarget) < 0.01) remainingScaleTarget = 1;
        remainingText.scale.set(remainingScale);
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/hud.ts
git commit -m "feat: HUD with title, round number, and remaining counter"
```

---

## Task 14: Elimination Flash

**Files:**
- Create: `src/ui/elimination.ts`

- [ ] **Step 1: Create src/ui/elimination.ts**

```typescript
// src/ui/elimination.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';

export interface EliminationOverlay {
  container: Container;
  show(countryName: string, countryEmoji: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createEliminationOverlay(): EliminationOverlay {
  const container = new Container();
  container.alpha = 0;
  container.visible = false;

  const W = CONFIG.CANVAS_WIDTH;

  // Card background
  const card = new Graphics();
  card.roundRect(W - 280, 125, 260, 120, 12)
    .fill({ color: 0x1a0000, alpha: 0.92 });
  card.setStrokeStyle({ width: 2, color: 0xff2200, alpha: 0.8 });
  card.roundRect(W - 280, 125, 260, 120, 12).stroke();
  container.addChild(card);

  // Screen edge flash line
  const edgeFlash = new Graphics();
  edgeFlash.rect(W - 6, 0, 6, CONFIG.CANVAS_HEIGHT)
    .fill({ color: 0xff2200, alpha: 0.6 });
  container.addChild(edgeFlash);

  const elimStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 18,
    fontWeight: 'bold',
    fill: 0xff4444,
    letterSpacing: 3,
  });
  const emojiStyle = new TextStyle({ fontSize: 36 });
  const nameStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 18,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 2,
  });

  const elimText = new Text({ text: 'ELIMINATED', style: elimStyle });
  elimText.anchor.set(0.5, 0);
  elimText.x = W - 150;
  elimText.y = 132;

  const emojiText = new Text({ text: '', style: emojiStyle });
  emojiText.anchor.set(0.5, 0);
  emojiText.x = W - 180;
  emojiText.y = 155;

  const nameText = new Text({ text: '', style: nameStyle });
  nameText.anchor.set(0, 0);
  nameText.x = W - 155;
  nameText.y = 165;

  container.addChild(elimText, emojiText, nameText);

  let life = 0;
  let active = false;

  return {
    container,

    show(countryName, countryEmoji) {
      emojiText.text = countryEmoji;
      nameText.text = countryName;
      life = CONFIG.ELIMINATION_DISPLAY_MS;
      active = true;
      container.visible = true;
      container.alpha = 1;
    },

    update(ticker) {
      if (!active) return;
      life -= ticker.deltaMS;
      if (life <= 0) {
        active = false;
        container.visible = false;
        return;
      }
      // Fade out last 400ms
      if (life < 400) {
        container.alpha = life / 400;
      } else {
        container.alpha = 1;
      }
    },

    destroy: () => container.destroy({ children: true }),
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/elimination.ts
git commit -m "feat: elimination flash overlay with auto-fade"
```

---

## Task 15: Stage Announcements

**Files:**
- Create: `src/ui/stages.ts`

- [ ] **Step 1: Create src/ui/stages.ts**

```typescript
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
    dropShadow: true,
    dropShadowColor: 0x000000,
    dropShadowBlur: 10,
    dropShadowDistance: 4,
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
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/stages.ts
git commit -m "feat: stage announcements (FINAL 10/5/3/2) with scale-in animation"
```

---

## Task 16: Winner Screen

**Files:**
- Create: `src/ui/winner.ts`

- [ ] **Step 1: Create src/ui/winner.ts**

```typescript
// src/ui/winner.ts
import { Assets, Container, Graphics, Sprite, Text, TextStyle, Texture, Ticker } from 'pixi.js';
import { GlowFilter } from 'pixi-filters';
import { CONFIG } from '../config';
import { Country, getFlagUrl } from '../countries';

export interface WinnerScreen {
  container: Container;
  show(country: Country, roundNumber: number): Promise<void>;
  hide(): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

export function createWinnerScreen(): WinnerScreen {
  const container = new Container();
  container.visible = false;

  const W = CONFIG.CANVAS_WIDTH;
  const H = CONFIG.CANVAS_HEIGHT;

  // Fullscreen dark overlay
  const overlay = new Graphics();
  overlay.rect(0, 0, W, H).fill({ color: 0x000000, alpha: 0.88 });
  container.addChild(overlay);

  // Spotlight effect
  const spotlight = new Graphics();
  container.addChild(spotlight);

  function drawSpotlight(alpha: number) {
    spotlight.clear();
    const cy = H * 0.42;
    for (let r = 350; r > 0; r -= 25) {
      const a = (1 - r / 350) * alpha * 0.15;
      spotlight.circle(W / 2, cy, r).fill({ color: 0xffd700, alpha: a });
    }
  }

  // Flag sprite placeholder
  let flagContainer: Container | null = null;

  const titleStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 80,
    fontWeight: 'bold',
    fill: 0xffd700,
    letterSpacing: 6,
    dropShadow: true,
    dropShadowColor: 0xff8800,
    dropShadowBlur: 20,
    dropShadowDistance: 0,
  });

  const countryStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 60,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 4,
  });

  const champStyle = new TextStyle({
    fontFamily: 'Arial, sans-serif',
    fontSize: 28,
    fill: 0xaaaacc,
    letterSpacing: 2,
  });

  const titleText = new Text({ text: '🏆 VICTORY!', style: titleStyle });
  titleText.anchor.set(0.5);
  titleText.x = W / 2;
  titleText.y = H * 0.26;
  container.addChild(titleText);

  const countryText = new Text({ text: '', style: countryStyle });
  countryText.anchor.set(0.5);
  countryText.x = W / 2;
  countryText.y = H * 0.58;
  container.addChild(countryText);

  const champText = new Text({ text: '', style: champStyle });
  champText.anchor.set(0.5);
  champText.x = W / 2;
  champText.y = H * 0.64;
  container.addChild(champText);

  let elapsed = 0;
  let spotlightAlpha = 0;
  let active = false;

  return {
    container,

    async show(country, roundNumber) {
      // Remove previous flag
      if (flagContainer) {
        container.removeChild(flagContainer);
        flagContainer.destroy({ children: true });
        flagContainer = null;
      }

      countryText.text = country.name;
      champText.text = `CHAMPION OF ROUND #${roundNumber}`;

      // Load flag
      let flagTex: Texture;
      try {
        flagTex = await Assets.load<Texture>(getFlagUrl(country.code));
      } catch {
        flagTex = Texture.WHITE;
      }

      const FSIZE = 240;
      flagContainer = new Container();
      const maskG = new Graphics();
      maskG.circle(0, 0, FSIZE / 2).fill(0xffffff);
      const flagSprite = new Sprite(flagTex);
      flagSprite.width = FSIZE;
      flagSprite.height = FSIZE;
      flagSprite.anchor.set(0.5);
      flagSprite.mask = maskG;
      const rimG = new Graphics();
      rimG.setStrokeStyle({ width: 6, color: 0xffd700, alpha: 1 });
      rimG.circle(0, 0, FSIZE / 2).stroke();
      flagContainer.addChild(maskG, flagSprite, rimG);
      flagContainer.x = W / 2;
      flagContainer.y = H * 0.42;
      flagContainer.filters = [new GlowFilter({ color: 0xffd700, distance: 30, outerStrength: 2 })];
      container.insertChildAt(flagContainer, container.children.indexOf(countryText));

      container.visible = true;
      elapsed = 0;
      spotlightAlpha = 0;
      active = true;
    },

    hide() {
      container.visible = false;
      active = false;
    },

    update(ticker) {
      if (!active) return;
      elapsed += ticker.deltaMS;
      const t = elapsed / 1000;
      spotlightAlpha = Math.min(1, t * 2);
      drawSpotlight(spotlightAlpha);
      // Gentle float on flag
      if (flagContainer) {
        flagContainer.y = CONFIG.CANVAS_HEIGHT * 0.42 + Math.sin(t * 1.5) * 8;
        flagContainer.rotation = Math.sin(t * 0.8) * 0.04;
      }
      // Title pulse
      titleText.scale.set(1 + 0.03 * Math.sin(t * 2));
    },

    destroy: () => container.destroy({ children: true }),
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/winner.ts
git commit -m "feat: winner screen with spotlight, flag display, and animations"
```

---

## Task 17: Leaderboard UI

**Files:**
- Create: `src/ui/leaderboard-ui.ts`

- [ ] **Step 1: Create src/ui/leaderboard-ui.ts**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/leaderboard-ui.ts
git commit -m "feat: leaderboard UI strip with recent winners and top-5"
```

---

## Task 18: Audio (Web Audio API)

**Files:**
- Create: `src/audio/sounds.ts`

- [ ] **Step 1: Create src/audio/sounds.ts**

```typescript
// src/audio/sounds.ts
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = 'sine',
  fadeIn = 0,
): void {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(fadeIn > 0 ? 0 : gainValue, ctx.currentTime);
  if (fadeIn > 0) gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + fadeIn);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration + 0.05);
}

export function playCountdownBeep(step: number): void {
  // step 3 = 440Hz, 2 = 550Hz, 1 = 660Hz
  const freq = 440 + (3 - step) * 110;
  playTone(freq, 0.25, 0.3, 'square');
}

export function playGo(): void {
  const ctx = getCtx();
  // Impact boom: low freq noise burst
  for (let i = 0; i < 3; i++) {
    setTimeout(() => playTone(80 + i * 30, 0.4, 0.25, 'sawtooth'), i * 40);
  }
  playTone(440, 0.5, 0.4, 'sine', 0.05);
}

export function playElimination(): void {
  // Short descending sting
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.55);
}

export function playFinalStage(): void {
  // Rising tension chord
  [200, 300, 400].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.8, 0.15, 'square'), i * 100);
  });
}

export function playVictoryFanfare(): void {
  // Simple victory sequence
  const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.5, 0.3, 'sine'), i * 200);
  });
  // Bass boom
  setTimeout(() => playTone(130, 1.5, 0.2, 'sawtooth'), 0);
}

export function resumeAudioContext(): void {
  if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch(() => { /* ignore */ });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/audio/sounds.ts
git commit -m "feat: Web Audio API procedural sounds for countdown, elimination, victory"
```

---

## Task 19: Round Lifecycle

**Files:**
- Create: `src/game/round.ts`

- [ ] **Step 1: Create src/game/round.ts**

This is the central orchestrator. It ties together physics, rendering, state machine, UI, and audio.

```typescript
// src/game/round.ts
import Matter from 'matter-js';
import seedrandom from 'seedrandom';
import { Ticker } from 'pixi.js';
import { CONFIG } from '../config';
import { COUNTRIES, Country } from '../countries';
import { createPhysicsEngine, PhysicsEngine } from '../physics/engine';
import { buildArena, removeArena, ArenaWall } from '../physics/arena';
import { checkBallExits } from '../physics/collision';
import { BallSprite, createBallSprite } from '../rendering/ball';
import { ParticleSystem } from '../rendering/particles';
import { ArenaRenderer } from '../rendering/arena';
import { GameState, StateManager } from './state';
import { Leaderboard } from './leaderboard';
import { HUD } from '../ui/hud';
import { EliminationOverlay } from '../ui/elimination';
import { StageAnnouncer } from '../ui/stages';
import { WinnerScreen } from '../ui/winner';
import { LeaderboardUI } from '../ui/leaderboard-ui';
import { RenderLayers } from '../rendering/app';
import {
  playCountdownBeep,
  playElimination,
  playFinalStage,
  playGo,
  playVictoryFanfare,
  resumeAudioContext,
} from '../audio/sounds';

export interface RoundManager {
  startRound(): Promise<void>;
  update(ticker: Ticker): void;
  destroy(): void;
}

interface ActiveBall {
  country: Country;
  body: Matter.Body;
  sprite: BallSprite;
}

export function createRoundManager(
  stateMgr: StateManager,
  layers: RenderLayers,
  particles: ParticleSystem,
  arenaRenderer: ArenaRenderer,
  hud: HUD,
  elimOverlay: EliminationOverlay,
  stageAnnouncer: StageAnnouncer,
  winnerScreen: WinnerScreen,
  lbUI: LeaderboardUI,
  leaderboard: Leaderboard,
): RoundManager {
  let roundNumber = 0;
  let physicsEngine: PhysicsEngine | null = null;
  let arenaWall: ArenaWall | null = null;
  let activeBalls: ActiveBall[] = [];
  let antiStuckTimer = 0;
  let globalRng: () => number = Math.random;

  const CX = CONFIG.ARENA_CENTER_X;
  const CY = CONFIG.ARENA_CENTER_Y;
  const R = CONFIG.ARENA_RADIUS;

  function cleanup() {
    if (physicsEngine) {
      if (arenaWall) removeArena(physicsEngine.engine.world, arenaWall);
      physicsEngine.destroy();
      physicsEngine = null;
      arenaWall = null;
    }
    activeBalls.forEach(b => b.sprite.destroy());
    activeBalls = [];
    layers.balls.removeChildren();
    particles.clear();
  }

  async function runCountdown() {
    stateMgr.transition(GameState.COUNTDOWN);
    for (let i = 3; i >= 1; i--) {
      playCountdownBeep(i);
      hud.setRound(roundNumber);
      await delay(1000);
    }
    playGo();
    await delay(500);
  }

  async function spawnBalls() {
    const rng = seedrandom(roundNumber.toString());
    globalRng = rng;
    const goldenAngle = 2.399963;
    const safeR = R - CONFIG.BALL_RADIUS * 3;

    const engine = physicsEngine!;

    for (let i = 0; i < CONFIG.BALL_COUNT; i++) {
      const t = i / CONFIG.BALL_COUNT;
      const r = safeR * Math.sqrt(t) * 0.85;
      const angle = i * goldenAngle + rng() * 0.3;
      const x = CX + r * Math.cos(angle);
      const y = CY + r * Math.sin(angle);

      const speed = CONFIG.MIN_SPEED + rng() * (CONFIG.MAX_SPEED - CONFIG.MIN_SPEED);
      const dir = rng() * 2 * Math.PI;

      const body = Matter.Bodies.circle(x, y, CONFIG.BALL_RADIUS, {
        restitution: CONFIG.RESTITUTION,
        friction: CONFIG.FRICTION,
        frictionAir: CONFIG.FRICTION_AIR,
        label: COUNTRIES[i].code,
      });
      Matter.Body.setVelocity(body, {
        x: speed * Math.cos(dir),
        y: speed * Math.sin(dir),
      });
      Matter.World.add(engine.engine.world, body);

      const country = COUNTRIES[i];
      const sprite = await createBallSprite(country);
      sprite.setPosition(body.position.x, body.position.y);
      layers.balls.addChild(sprite.container);

      activeBalls.push({ country, body, sprite });
    }
  }

  function applyAntiStuck() {
    for (const ball of activeBalls) {
      const v = ball.body.velocity;
      const speed = Math.sqrt(v.x * v.x + v.y * v.y);
      if (speed < CONFIG.ANTI_STUCK_THRESHOLD) {
        const dir = globalRng() * 2 * Math.PI;
        Matter.Body.setVelocity(ball.body, {
          x: Math.cos(dir) * CONFIG.ANTI_STUCK_IMPULSE,
          y: Math.sin(dir) * CONFIG.ANTI_STUCK_IMPULSE,
        });
      }
    }
  }

  function checkExits() {
    if (!physicsEngine || stateMgr.current !== GameState.BATTLE) return;

    const bodiesToExit = checkBallExits(
      activeBalls.map(b => b.body),
      CX, CY, R,
      CONFIG.GAP_ANGLE,
      CONFIG.GAP_DEGREES,
    );

    for (const body of bodiesToExit) {
      const idx = activeBalls.findIndex(b => b.body === body);
      if (idx === -1) continue;

      const ball = activeBalls[idx];
      activeBalls.splice(idx, 1);
      Matter.World.remove(physicsEngine.engine.world, body);

      const gapX = CX + (R + 40) * Math.cos(CONFIG.GAP_ANGLE);
      const gapY = CY + (R + 40) * Math.sin(CONFIG.GAP_ANGLE);
      particles.spawnElimination(gapX, gapY);
      playElimination();
      elimOverlay.show(ball.country.name, ball.country.emoji);
      hud.setRemaining(activeBalls.length, CONFIG.BALL_COUNT);

      stageAnnouncer.checkAndShow(activeBalls.length);
      const stageThresholds = [10, 5, 3, 2];
      if (stageThresholds.includes(activeBalls.length)) playFinalStage();

      ball.sprite.playExitAnimation().then(() => ball.sprite.destroy()).catch(() => { /* ignore */ });

      if (activeBalls.length === 1) {
        handleWinner(activeBalls[0]);
        return;
      }
    }
  }

  async function handleWinner(winner: ActiveBall) {
    stateMgr.transition(GameState.WINNER);
    if (physicsEngine) physicsEngine.destroy();

    leaderboard.recordWin(winner.country.code);
    playVictoryFanfare();
    particles.spawnWinnerConfetti();
    await winnerScreen.show(winner.country, roundNumber);
    await delay(CONFIG.WINNER_DISPLAY_MS);

    stateMgr.transition(GameState.LEADERBOARD);
    winnerScreen.hide();
    lbUI.refresh(leaderboard);
    await delay(CONFIG.LEADERBOARD_DISPLAY_MS);

    stateMgr.transition(GameState.IDLE);
    await delay(CONFIG.PRE_ROUND_DELAY_MS);

    startRound();
  }

  async function startRound() {
    resumeAudioContext();
    cleanup();
    roundNumber += 1;
    leaderboard.checkDailyReset();

    const accentColor = CONFIG.ACCENT_COLORS[(roundNumber - 1) % CONFIG.ACCENT_COLORS.length];
    arenaRenderer.setAccentColor(accentColor);

    physicsEngine = createPhysicsEngine();
    arenaWall = buildArena(physicsEngine.engine.world, CX, CY, R);

    hud.setRound(roundNumber);
    hud.setRemaining(CONFIG.BALL_COUNT, CONFIG.BALL_COUNT);
    stageAnnouncer.reset();
    particles.clear();

    await runCountdown();
    await spawnBalls();

    stateMgr.transition(GameState.BATTLE);
  }

  function update(ticker: Ticker) {
    if (stateMgr.current !== GameState.BATTLE || !physicsEngine) return;

    physicsEngine.step(ticker.deltaMS);

    // Sync sprite positions
    for (const ball of activeBalls) {
      ball.sprite.setPosition(ball.body.position.x, ball.body.position.y);
    }

    // Anti-stuck
    antiStuckTimer += ticker.deltaMS;
    if (antiStuckTimer >= CONFIG.ANTI_STUCK_INTERVAL_MS) {
      antiStuckTimer = 0;
      applyAntiStuck();
    }

    checkExits();
  }

  return {
    startRound,
    update,
    destroy: cleanup,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
```

- [ ] **Step 2: Commit**

```bash
git add src/game/round.ts
git commit -m "feat: round lifecycle manager with spawn, physics sync, elimination, and winner flow"
```

---

## Task 20: Main Wiring

**Files:**
- Modify: `src/main.ts`

- [ ] **Step 1: Rewrite src/main.ts to wire everything together**

```typescript
// src/main.ts
import { Ticker } from 'pixi.js';
import { createApp } from './rendering/app';
import { createBackground } from './rendering/background';
import { createArenaRenderer } from './rendering/arena';
import { preloadAllFlags } from './rendering/ball';
import { createParticleSystem } from './rendering/particles';
import { createStateManager } from './game/state';
import { createLeaderboard } from './game/leaderboard';
import { createRoundManager } from './game/round';
import { createHUD } from './ui/hud';
import { createEliminationOverlay } from './ui/elimination';
import { createStageAnnouncer } from './ui/stages';
import { createWinnerScreen } from './ui/winner';
import { createLeaderboardUI } from './ui/leaderboard-ui';
import { COUNTRIES } from './countries';

async function main() {
  const mountEl = document.getElementById('game-container')!;
  const { app, layers } = await createApp(mountEl);

  // Expose ticker for ball exit animation (used in ball.ts playExitAnimation)
  (globalThis as unknown as { __pixiTicker: Ticker }).__pixiTicker = app.ticker;

  // Preload all flag textures
  console.log('Loading flag textures...');
  await preloadAllFlags(COUNTRIES);
  console.log('Flags loaded.');

  // Create systems
  const bg = createBackground();
  const arenaRenderer = createArenaRenderer();
  const particles = createParticleSystem();
  const stateMgr = createStateManager();
  const leaderboard = createLeaderboard();

  // Create UI
  const hud = createHUD();
  const elimOverlay = createEliminationOverlay();
  const stageAnnouncer = createStageAnnouncer();
  const winnerScreen = createWinnerScreen();
  const lbUI = createLeaderboardUI();

  // Wire up layers
  layers.background.addChild(bg.container);
  layers.arena.addChild(arenaRenderer.container);
  layers.particles.addChild(particles.container);
  layers.ui.addChild(hud.container);
  layers.ui.addChild(elimOverlay.container);
  layers.ui.addChild(stageAnnouncer.container);
  layers.ui.addChild(lbUI.container);
  layers.overlay.addChild(winnerScreen.container);

  // Initial leaderboard render
  lbUI.refresh(leaderboard);

  // Create round manager
  const roundMgr = createRoundManager(
    stateMgr,
    layers,
    particles,
    arenaRenderer,
    hud,
    elimOverlay,
    stageAnnouncer,
    winnerScreen,
    lbUI,
    leaderboard,
  );

  // Main game loop
  app.ticker.add((ticker: Ticker) => {
    bg.update(ticker);
    arenaRenderer.update(ticker);
    particles.update(ticker);
    hud.update(ticker);
    elimOverlay.update(ticker);
    stageAnnouncer.update(ticker);
    winnerScreen.update(ticker);
    roundMgr.update(ticker);
  });

  // Start the first round
  roundMgr.startRound();
}

main().catch(console.error);
```

- [ ] **Step 2: Run dev server**

```bash
npm run dev
```

- [ ] **Step 3: Verify in browser**

Open `http://localhost:5173`. Expected:
- Dark navy background with grid and ambient particles
- Arena ring with glow and gap marker visible
- Countdown (3, 2, 1) plays with beep sounds
- 98 flag balls spawn and start bouncing
- Balls collide with each other and bounce off arena walls
- When a ball exits through the gap: elimination flash appears, remaining counter decrements
- FINAL 10/5/3/2 announcements appear at correct thresholds
- Winner screen appears with correct country when one ball remains
- Confetti falls
- Next round starts automatically after ~10 seconds
- No console errors

- [ ] **Step 4: Fix any TypeScript compilation errors**

```bash
npx tsc --noEmit
```

Fix any errors before committing.

- [ ] **Step 5: Commit**

```bash
git add src/main.ts
git commit -m "feat: wire all systems together in main.ts, stream mode active"
```

---

## Task 21: Anti-Stuck and Ball Exit Animation Fix

**Files:**
- Modify: `src/rendering/ball.ts` (fix playExitAnimation to use the global ticker properly)

- [ ] **Step 1: Update ball.ts playExitAnimation to use ticker correctly**

The `__pixiTicker` approach in Task 11 is fragile. Replace it with a promise-based approach using `requestAnimationFrame`:

```typescript
// In src/rendering/ball.ts — replace playExitAnimation method:
async playExitAnimation(): Promise<void> {
  const startX = container.x;
  const startY = container.y;
  const cx = CONFIG.ARENA_CENTER_X;
  const cy = CONFIG.ARENA_CENTER_Y;
  const dx = startX - cx;
  const dy = startY - cy;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const startTime = performance.now();
  const duration = 400;

  return new Promise<void>(resolve => {
    function frame() {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      container.x = startX + ux * progress * 200;
      container.y = startY + uy * progress * 200;
      container.alpha = 1 - progress;
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        container.visible = false;
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });
},
```

- [ ] **Step 2: Commit**

```bash
git add src/rendering/ball.ts
git commit -m "fix: use requestAnimationFrame for ball exit animation instead of global ticker"
```

---

## Task 22: TypeScript Strict Mode Cleanup + Production Build

**Files:**
- Various (fix any remaining strict-mode errors)

- [ ] **Step 1: Run full typecheck**

```bash
npx tsc --noEmit
```

Fix any errors. Common ones to expect:
- `noUnusedLocals`: remove unused imports
- `noUnusedParameters`: prefix with `_` if intentionally unused
- Null checks on optional properties

- [ ] **Step 2: Run all tests**

```bash
npm test
```

Expected: all 16 tests pass (5 state + 6 leaderboard + 5 collision).

- [ ] **Step 3: Production build**

```bash
npm run build
```

Expected: `dist/` directory created, no errors.

- [ ] **Step 4: Test production build**

```bash
npx vite preview
```

Open the preview URL. Expected: game runs identically to dev build.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: production build passes, all tests green, stream mode verified"
```

---

## Self-Review Notes

**Spec coverage check:**

| Spec Section | Covered by Task |
|---|---|
| 98 countries, regions | Task 2 |
| Physics: restitution, friction, zero gravity | Task 5, 6 |
| Arena gap at 270°, configurable degrees | Task 6, 2 |
| Gap exit detection | Task 7 |
| Anti-stuck impulse | Task 19 |
| PixiJS app, resize | Task 8 |
| Background: navy, grid, particles, lights | Task 9 |
| Arena: glow ring, energy pulse, gap marker | Task 10 |
| Ball: flag texture, circle mask, shading | Task 11 |
| Particles: elimination burst, confetti | Task 12 |
| HUD: title, round, remaining | Task 13 |
| Elimination flash overlay | Task 14 |
| FINAL 10/5/3/2 stage alerts | Task 15 |
| Winner screen, spotlight, fireworks | Task 16 |
| Leaderboard UI strip, recent winners | Task 17 |
| Audio: countdown, GO, elimination, fanfare | Task 18 |
| Round lifecycle, seeded RNG, auto-loop | Task 19 |
| Daily stats reset | Task 4 |
| Stream mode (auto-start, no interaction) | Task 19, 20 |
| Round variation (accent color per round) | Task 19 |
| State machine | Task 3 |
| Performance: texture cache, cleanup | Task 11, 19 |
| 9:16 scaling for OBS | Task 8 |

All spec sections covered.

# Flag World Survival — Design Spec

**Date:** 2026-09-09
**Format:** 1080×1920 (9:16 vertical), OBS stream capture
**Stack:** Vite + TypeScript, Matter.js, PixiJS v8, Howler.js, flagcdn.com

---

## 1. Concept

A continuous-broadcast survival arena game. ~98 country balls bounce inside a circular arena. One fixed gap in the boundary allows balls to escape. Last ball inside wins the round. Winner declared, leaderboard updated, next round begins automatically. Runs indefinitely in stream mode.

**Core loop:**
```
COUNTDOWN → BATTLE → [ELIMINATION × N] → WINNER → CELEBRATION → next COUNTDOWN
```

---

## 2. Tech Stack

| Concern | Library | Notes |
|---|---|---|
| Build | Vite + TypeScript | Fast HMR, single dist bundle |
| Physics | Matter.js | Elastic collision, circular boundary via composite walls |
| Rendering | PixiJS v8 | WebGL, filters for glow, particle containers |
| Audio | Web Audio API | Procedural synthesis, no external audio files |
| Seeded RNG | seedrandom | Reproducible rounds by seed = round number |
| Flags | flagcdn.com | `https://flagcdn.com/w80/{code}.png` |

---

## 3. Project Structure

```
src/
  main.ts
  config.ts                   — all tunable constants
  countries.ts                — 98-country list with ISO codes
  physics/
    engine.ts                 — Matter.js world + runner
    arena.ts                  — circular wall composite + gap
    collision.ts              — gap exit detection
  rendering/
    app.ts                    — PixiJS Application setup
    arena.ts                  — ring graphics, glow filter, energy pulse
    ball.ts                   — flag sprite, circle mask, 3D shading overlay
    background.ts             — navy bg, grid, ambient particles, world map overlay
    particles.ts              — elimination burst, winner confetti
  game/
    state.ts                  — state machine enum + transitions
    round.ts                  — round lifecycle, seeded spawn, auto-loop
    leaderboard.ts            — localStorage stats, daily reset
  ui/
    hud.ts                    — top bar: title, round #, remaining counter
    elimination.ts            — flash overlay (1.5s, non-blocking)
    stages.ts                 — FINAL 10/5/3/2 announcements
    winner.ts                 — victory screen + confetti layer
    leaderboard-ui.ts         — bottom strip: recent winners + top-5
  audio/
    sounds.ts                 — Howler sprite map
```

---

## 4. Countries (98 total)

Regions covered: North America (8), South America (12), Europe (30), Africa (20), Asia (22), Oceania (6).

ISO codes used for flagcdn.com URLs (lowercase 2-letter). Full list defined in `src/countries.ts`.

Sample: us, gb, fr, de, jp, cn, in, br, au, ng, za, mx, ca, kr, ru, it, es, ar, eg, pk, bd, id, tr, sa, ir, th, vn, pl, nl, be, se, no, dk, fi, ch, at, pt, cz, ro, hu, gr, bg, hr, rs, sk, ua, il, ae, sg, my, ph, mm, kz, uz, ke, et, tz, gh, sn, ci, cm, ao, dz, ma, tn, ly, sd, ug, zm, zw, mz, rw, ml, bf, ne, td, so, lr, sl, gm, cv, tl, fj, pg, nz, nr, ws, to.

---

## 5. Physics Design

### Arena boundary
- Circular boundary built from ~180 thin static Matter.js bodies arranged in an arc
- Gap is a fixed angular segment at the bottom (270° — default 10% of circumference ≈ 36°)
- Gap size configurable via `config.ts: GAP_DEGREES` (default 36)

### Ball properties
- Radius: 28px (logical units, scales to 1080px wide canvas)
- Restitution: 0.85 (bouncy but not perfectly elastic)
- Friction: 0 (no surface friction — clean bounces)
- FrictionAir: 0.001 (tiny drag prevents perpetual acceleration)
- Mass: uniform across all balls

### Initial spawn
- Balls placed on concentric rings inside the arena, slightly randomized per-seed
- Initial velocity: random direction, magnitude 3–6 units (seeded)
- No two balls overlap at spawn

### Gap exit detection
- Each physics tick: check if ball center has crossed the gap boundary plane and is outside arena radius
- On detection: remove from physics world, trigger elimination sequence
- Ball's PixiJS sprite plays a brief exit animation (flies off screen) then is destroyed

### Anti-stuck measures
- Every 5 seconds: if any ball velocity magnitude < 0.5, apply a small random impulse
- Prevents permanent clustering near arena center

---

## 6. Rendering Design

### Canvas
- PixiJS Application: 1080×1920, transparent background false
- Scales to fill browser window while maintaining 9:16 aspect ratio (CSS `object-fit: contain` equivalent via resize handler)
- Target 60fps

### Background layer (z=0)
- Deep navy gradient (`#020815` → `#040e22`)
- Subtle world map sprite (low opacity ~8%, desaturated)
- CSS-style grid overlay (opacity 6%)
- 80–120 ambient floating particles (slow drift, no physics)
- 4 soft radial "stadium light" gradients in screen corners
- All animated subtly (sine wave opacity variation)

### Arena layer (z=1)
- Outer glow ring: PixiJS GlowFilter (color `#00d4ff`, distance 20, strength 2)
- Metallic rim: gradient stroke (#c0d8ff → #4080c0)
- Inner glow: soft radial gradient fill
- Energy pulse: animated alpha sine wave on a slightly wider ring (period ~3s)
- Gap: clearly marked in orange/red (`#ff4400`), small arrow pointing outward
- Round variation: accent color cycles through palette per round (cyan, purple, gold, green)

### Ball layer (z=2)
- Each ball: PixiJS Sprite with circular mask
- Texture: flagcdn.com image drawn into RenderTexture, clipped to circle
- 3D shading: semi-transparent radial gradient overlay (highlight top-left, shadow bottom-right)
- Rim glow: thin colored circle stroke with slight blur
- Size: 56px diameter on 1080px canvas (visible on phone)

### UI layers (z=3+)
- All UI drawn as PixiJS Container with Text/Graphics
- HUD (top): title, round number, remaining counter
- Elimination flash (top-right): animated in/out, 1.5s lifetime
- Stage announcements (center): FINAL 10/5/3/2 with scale-in animation
- Bottom strip: leaderboard + recent winners
- Winner screen (z=10): fullscreen overlay, confetti ParticleContainer

---

## 7. Game State Machine

```
IDLE
  ↓ (auto-start)
COUNTDOWN        — 3…2…1…GO, camera zooms out
  ↓
BATTLE           — physics running, gap active
  ↓ (ball exits gap)
ELIMINATION      — flash overlay, sound, counter update (non-blocking, ~1.5s)
  ↓ (remaining > 1)
  → back to BATTLE
  ↓ (remaining == 1)
WINNER           — physics stopped, celebration screen (5–8s)
  ↓
LEADERBOARD      — stats updated, animated reveal (2s)
  ↓
IDLE             — auto-starts next round after 3s delay
```

Stage overlays (FINAL 10/5/3/2) fire as side-effects during BATTLE — they don't change state.

---

## 8. UI Design

### Top HUD
```
⚡ CHAOSBALL WORLD
ROUND #1284
REMAINING: 76 / 98
```
- Dark gradient header, neon cyan accent
- Remaining counter pulses/scales down briefly on each elimination

### Elimination flash (non-blocking)
```
ELIMINATED
🇫🇷
FRANCE
```
- Top-right corner overlay
- Red pulse on screen edge (PixiJS ColorMatrixFilter flash)
- Particle burst at the gap position
- Disappears after 1.5s
- Sound: short elimination sting

### Stage alerts (center, temporary)
- "🔥 FINAL 10" when 10 remain — cyan
- "🔥 FINAL 5" when 5 remain — orange
- "🔥 FINAL 3" when 3 remain — red
- "⚔️ FINAL 2" when 2 remain — gold
- Scale-in animation, 2s duration, then fade

### Winner screen (fullscreen)
```
🏆 VICTORY!
[Large flag]
COUNTRY NAME
CHAMPION OF ROUND #1284
```
- Spotlight effect behind flag
- Confetti ParticleContainer (500 particles, colored)
- 6 burst firework effects (radial particle clusters)
- Holds for 6 seconds then auto-advances

### Bottom strip
- Recent winners: last 5 winner flags as emoji → chain
- Leaderboard: top 5 countries, win count, animated on change

---

## 9. Audio

All sounds generated procedurally via Web Audio API — no Howler.js dependency needed for synthesis. A thin `sounds.ts` wrapper exposes named play functions:

| Event | Sound |
|---|---|
| Countdown 3/2/1 | Short beep (pitch up each count) |
| GO | Deep impact boom |
| Elimination | Short tense sting (~0.5s) |
| FINAL stages | Rising tension music sting |
| Winner declared | Victory fanfare (~3s) |
| Round start loop | Optional ambient crowd murmur |

Audio files: synthesized procedurally via Web Audio API (no external assets required). All sounds generated at runtime using oscillators, noise, and gain envelopes — no `/public/audio/` directory needed.

---

## 10. Leaderboard & Statistics

Stored in `localStorage` key `flagsurvival_stats`.

```typescript
interface Stats {
  totalWins: Record<string, number>;    // countryCode → total wins ever
  dailyWins: Record<string, number>;    // countryCode → wins today
  dailyDate: string;                    // 'YYYY-MM-DD', reset when changed
  roundsPlayed: number;
  recentWinners: string[];              // last 10 country codes
}
```

Daily reset: on each round start, compare `dailyDate` to current date — if different, clear `dailyWins` and update date.

---

## 11. Configuration (config.ts)

```typescript
export const CONFIG = {
  CANVAS_WIDTH: 1080,
  CANVAS_HEIGHT: 1920,
  BALL_RADIUS: 28,
  BALL_COUNT: 98,
  ARENA_RADIUS: 620,           // px, center of arena
  GAP_DEGREES: 36,             // % of circumference open (10%)
  GAP_ANGLE: Math.PI / 2 * 3, // bottom of circle (270°)
  RESTITUTION: 0.85,
  FRICTION_AIR: 0.001,
  MIN_SPEED: 3,
  MAX_SPEED: 6,
  ANTI_STUCK_INTERVAL: 5000,   // ms
  ANTI_STUCK_THRESHOLD: 0.5,
  COUNTDOWN_DURATION: 4000,    // ms
  ELIMINATION_DISPLAY: 1500,   // ms
  WINNER_DISPLAY: 6000,        // ms
  LEADERBOARD_DISPLAY: 2500,   // ms
  PRE_ROUND_DELAY: 3000,       // ms
  WALL_SEGMENTS: 180,
  PHYSICS_TIMESTEP: 1000/60,
};
```

---

## 12. Stream Mode

Auto-mode runs on page load (no user interaction required):

1. App loads, preloads all flag textures
2. Round starts with countdown
3. Physics runs; elimination events fire automatically
4. Winner declared
5. Leaderboard updates
6. After delays, next round starts

OBS setup: Browser Source pointed at `http://localhost:5173` (Vite dev server) or `dist/index.html` after build. Canvas fills the browser source at 1080×1920.

---

## 13. Performance Targets

- Stable 60fps with 98 balls on mid-range GPU
- Flag textures cached as PixiJS RenderTextures after first load
- Particle containers used for all particle effects (GPU batched)
- Between rounds: destroy all ball sprites, clear physics world, GC-friendly reset
- No `setInterval` leaks — all timers cancelled on round reset
- Target: stable for 24h continuous operation

---

## 14. Round Variation

Between rounds, these rotate deterministically (seed-based):
- Arena accent color (6 options: cyan, purple, gold, green, pink, orange)
- Background particle density (slight variation)
- Starting formation (ring vs cluster vs random)

Core mechanic never changes.

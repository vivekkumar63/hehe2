export const CONFIG = {
  CANVAS_WIDTH: 1080,
  CANVAS_HEIGHT: 1920,

  // Arena
  ARENA_CENTER_X: 540,
  ARENA_CENTER_Y: 1006,
  ARENA_RADIUS: 480,
  GAP_DEGREES: 16,
  GAP_ANGLE: Math.PI / 2,        // 90° = bottom in screen space (y increases downward)
  GAP_ROTATION_SPEED: 0.8,       // radians per second — full rotation every ~7.85 s

  // Physics
  BALL_RADIUS: 31,
  BALL_COUNT: 150,
  RESTITUTION: 0.99,
  FRICTION: 0,
  FRICTION_AIR: 0,
  MIN_SPEED: 7.82,
  MAX_SPEED: 15.64,
  WALL_SEGMENTS: 200,
  WALL_THICKNESS: 10,

  // Anti-stuck
  ANTI_STUCK_INTERVAL_MS: 2000,
  ANTI_STUCK_THRESHOLD: 3.91,
  ANTI_STUCK_IMPULSE: 9.78,

  // Timing (ms)
  COUNTDOWN_DURATION_MS: 4000,
  ELIMINATION_DISPLAY_MS: 1500,
  WINNER_DISPLAY_MS: 6000,
  LEADERBOARD_DISPLAY_MS: 2500,
  PRE_ROUND_DELAY_MS: 3000,

  // Visual
  ACCENT_COLORS: [
    0x00d4ff, // cyan
    0xb44dff, // purple
    0xffd700, // gold
    0x00ff88, // green
    0xff4daa, // pink
    0xff8800, // orange
  ] as const,
} as const;

export const BALL_DIAMETER = CONFIG.BALL_RADIUS * 2;

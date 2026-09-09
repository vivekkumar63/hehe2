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

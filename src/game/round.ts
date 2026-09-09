// src/game/round.ts
import Matter from 'matter-js';
import seedrandom from 'seedrandom';
import { Ticker } from 'pixi.js';
import { CONFIG } from '../config';
import { COUNTRIES, Country } from '../countries';
import { createPhysicsEngine, PhysicsEngine } from '../physics/engine';
import { buildArena, removeArena, rotateArena, ArenaWall } from '../physics/arena';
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
import { RecentWinnersWidget } from '../ui/recent-winners';
import { CommentaryBar } from '../ui/commentary';
import { EngagementOverlay } from '../ui/engagement';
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
  engagementOverlay: EngagementOverlay,
  recentWinners: RecentWinnersWidget,
  commentary: CommentaryBar,
): RoundManager {
  let roundRunning = false;
  let roundNumber = 0;
  let physicsEngine: PhysicsEngine | null = null;
  let arenaWall: ArenaWall | null = null;
  let activeBalls: ActiveBall[] = [];
  let antiStuckTimer = 0;
  let globalRng: () => number = Math.random;
  let currentGapAngle = CONFIG.GAP_ANGLE;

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
    antiStuckTimer = 0;
    currentGapAngle = CONFIG.GAP_ANGLE;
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

  function spawnBalls() {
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
      const sprite = createBallSprite(country);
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
      currentGapAngle,
      CONFIG.GAP_DEGREES,
    );

    for (const body of bodiesToExit) {
      const idx = activeBalls.findIndex(b => b.body === body);
      if (idx === -1) continue;

      const ball = activeBalls[idx];
      activeBalls.splice(idx, 1);
      Matter.World.remove(physicsEngine.engine.world, body);

      const gapX = CX + (R + 40) * Math.cos(currentGapAngle);
      const gapY = CY + (R + 40) * Math.sin(currentGapAngle);
      particles.spawnElimination(gapX, gapY);
      playElimination();
      elimOverlay.show(ball.country.name, ball.country.emoji);
      hud.setRemaining(activeBalls.length, CONFIG.BALL_COUNT);

      commentary.addMessage(`💥 ${ball.country.emoji} ${ball.country.name} eliminated! ${activeBalls.length} remain`);

      stageAnnouncer.checkAndShow(activeBalls.length);
      const stageThresholds = [10, 5, 3, 2];
      if (stageThresholds.includes(activeBalls.length)) {
        playFinalStage();
        const msgs: Record<number, string> = {
          10: '🔥 Only 10 nations left!',
          5:  '😱 FINAL 5! Who survives?',
          3:  '🔥 FINAL 3 — INTENSITY MAX!',
          2:  '⚔️ HEAD-TO-HEAD — LAST TWO STANDING!',
        };
        if (msgs[activeBalls.length]) commentary.addMessage(msgs[activeBalls.length]);
      }

      ball.sprite.playExitAnimation().then(() => ball.sprite.destroy()).catch(() => { /* ignore */ });

      if (activeBalls.length === 1) {
        handleWinner(activeBalls[0]);
        return;
      }
    }
  }

  async function handleWinner(winner: ActiveBall) {
    stateMgr.transition(GameState.WINNER);
    if (physicsEngine) {
      physicsEngine.destroy();
      physicsEngine = null;
    }

    leaderboard.recordWin(winner.country.code);
    playVictoryFanfare();
    particles.spawnWinnerConfetti();
    commentary.addMessage(`🏆 ${winner.country.emoji} ${winner.country.name} WINS THE ROUND! 🎉`);
    recentWinners.refresh(leaderboard);

    await winnerScreen.show(winner.country, roundNumber);
    await delay(CONFIG.WINNER_DISPLAY_MS);

    stateMgr.transition(GameState.LEADERBOARD);
    winnerScreen.hide();
    lbUI.container.visible = true;
    lbUI.refresh(leaderboard);
    await delay(CONFIG.LEADERBOARD_DISPLAY_MS);
    lbUI.container.visible = false;

    stateMgr.transition(GameState.IDLE);
    await delay(CONFIG.PRE_ROUND_DELAY_MS);

    startRound();
  }

  async function startRound() {
    if (roundRunning) return;
    roundRunning = true;
    try {
      resumeAudioContext();
      cleanup();
      roundNumber += 1;
      leaderboard.checkDailyReset();

      const accentColor = CONFIG.ACCENT_COLORS[(roundNumber - 1) % CONFIG.ACCENT_COLORS.length];
      arenaRenderer.setAccentColor(accentColor);

      physicsEngine = createPhysicsEngine();
      arenaWall = buildArena(physicsEngine.engine.world, CX, CY, R);

      arenaRenderer.setGapAngle(CONFIG.GAP_ANGLE);
      hud.setRound(roundNumber);
      hud.setRemaining(CONFIG.BALL_COUNT, CONFIG.BALL_COUNT);
      stageAnnouncer.reset();
      particles.clear();

      commentary.addMessage(`🌍 Round ${roundNumber} starting — ${CONFIG.BALL_COUNT} nations enter!`);

      await engagementOverlay.show();
      await runCountdown();
      spawnBalls();

      stateMgr.transition(GameState.BATTLE);
    } finally {
      roundRunning = false;
    }
  }

  function update(ticker: Ticker) {
    if (stateMgr.current !== GameState.BATTLE || !physicsEngine) return;

    // Rotate arena wall and sync visual
    const deltaAngle = CONFIG.GAP_ROTATION_SPEED * ticker.deltaMS / 1000;
    rotateArena(arenaWall!, CX, CY, deltaAngle);
    currentGapAngle += deltaAngle;
    arenaRenderer.setGapAngle(currentGapAngle);

    physicsEngine.step(ticker.deltaMS);

    // Sync sprite positions + enforce minimum speed
    for (const ball of activeBalls) {
      ball.sprite.setPosition(ball.body.position.x, ball.body.position.y);
      const v = ball.body.velocity;
      const speed = Math.sqrt(v.x * v.x + v.y * v.y);
      if (speed < 0.01) {
        const angle = globalRng() * 2 * Math.PI;
        Matter.Body.setVelocity(ball.body, {
          x: Math.cos(angle) * CONFIG.MIN_SPEED,
          y: Math.sin(angle) * CONFIG.MIN_SPEED,
        });
      } else if (speed < CONFIG.MIN_SPEED) {
        const scale = CONFIG.MIN_SPEED / speed;
        Matter.Body.setVelocity(ball.body, { x: v.x * scale, y: v.y * scale });
      }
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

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
import { VoteBanner } from '../ui/vote-banner';
import { matchCountry } from './country-match';
import { isGreeting } from './greeting';
import { RenderLayers } from '../rendering/app';
import {
  playElimination,
  playFinalStage,
  playVictoryFanfare,
  resumeAudioContext,
} from '../audio/sounds';

function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

const ELIM_LINES = [
  'OH NO! {c} IS OUT!',
  '{c} HAS BEEN ELIMINATED! THE CROWD IS STUNNED!',
  'GOODBYE {c}! YOU PUT UP A GREAT FIGHT!',
  '{c} CRASHES OUT OF THE ARENA!',
  'DOWN GOES {c}!',
  '{c} IS DONE! NO COMEBACK FROM THAT!',
  'AND JUST LIKE THAT, {c} IS GONE!',
  '{c} BOWS OUT OF WORLD FLAG SURVIVAL!',
  'THE JOURNEY ENDS FOR {c}!',
  "COULDN'T SURVIVE THE CHAOS — {c} IS OUT!",
  'SAY GOODBYE TO {c}!',
  '{c} HAS FALLEN!',
  'WHAT A CRUEL TWIST OF FATE FOR {c}!',
  '{c} — YOUR RACE IS OVER!',
  'BRUTAL! {c} IS KNOCKED OUT!',
  'THE CHAOS CLAIMS ANOTHER VICTIM — {c}!',
  'HEARTBREAK FOR {c}!',
  "THAT'S ALL FOR {c}!",
  '{c} IS HISTORY!',
  'LIGHTS OUT FOR {c}!',
  '{c} EXITS IN DRAMATIC FASHION!',
  'THE DREAM IS OVER FOR {c}!',
  '{c} GIVES IT EVERYTHING — BUT IT IS NOT ENOUGH!',
  'NO NO NO! {c} IS OUT!',
  'WHAT A WAY TO GO — {c} IS ELIMINATED!',
];

const STAGE_LINES: Record<number, string[]> = {
  10: [
    'FINAL TEN! THE TENSION IS UNBEARABLE!',
    'ONLY TEN NATIONS LEFT — THE PRESSURE IS ON!',
    'TEN SURVIVORS REMAIN! THE CROWD IS ON ITS FEET!',
    'WE ARE DOWN TO TEN! ANYTHING CAN HAPPEN!',
  ],
  5: [
    'FINAL FIVE! WHO WILL MAKE IT?',
    "ONLY FIVE REMAIN — IT'S GETTING TENSE!",
    'THE FINAL FIVE ARE FIGHTING FOR SURVIVAL!',
    'FIVE LEFT — EVERY SECOND COUNTS NOW!',
  ],
  3: [
    'WE ARE DOWN TO THE FINAL THREE!',
    'THREE NATIONS LEFT — THE END IS NEAR!',
    'FINAL THREE! ANYTHING CAN HAPPEN!',
    'ONLY THREE STANDING — THIS IS INCREDIBLE!',
  ],
  2: [
    'THIS IS IT! ONLY TWO COUNTRIES REMAIN!',
    'HEAD TO HEAD — THE FINAL SHOWDOWN!',
    'TWO LEFT! WHO TAKES THE CROWN?',
    'ONE ON ONE — THE ULTIMATE BATTLE!',
  ],
};

const WINNER_LINES = [
  '{c} WINS WORLD FLAG SURVIVAL!',
  '{c} IS THE LAST ONE STANDING!',
  'INCREDIBLE! {c} TAKES IT ALL!',
  '{c} WINS! WHAT A RACE!',
  'THE CHAMPION IS {c}!',
  '{c} SURVIVES THE CHAOS AND CLAIMS VICTORY!',
  'UNBELIEVABLE! {c} IS YOUR WORLD FLAG SURVIVAL CHAMPION!',
];

const START_LINES = [
  'AND WE ARE OFF!',
  'THE CHAOS HAS BEGUN!',
  'ONE HUNDRED AND FIFTY NATIONS ENTER — ONLY ONE WILL SURVIVE!',
  'LET THE MADNESS BEGIN!',
  "IT'S ANYONE'S RACE!",
  'THE STARTING GUN HAS FIRED — HOLD ON TIGHT!',
  'HERE WE GO — WORLD FLAG SURVIVAL IS LIVE!',
];

export type VoteResult = 'respawned' | 'already-in' | 'greeted' | 'ignored';

const MAX_NAME_CHARS = 22;

export interface RoundManager {
  startRound(): Promise<void>;
  /** A viewer typed a chat message: greet them, or respawn the country if it is out. */
  handleChat(author: string, text: string): VoteResult;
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
  voteBanner: VoteBanner,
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

  function addBall(country: Country, x: number, y: number, speed: number, dir: number) {
    const body = Matter.Bodies.circle(x, y, CONFIG.BALL_RADIUS, {
      restitution: CONFIG.RESTITUTION,
      friction: CONFIG.FRICTION,
      frictionAir: CONFIG.FRICTION_AIR,
      label: country.code,
    });
    Matter.Body.setVelocity(body, { x: speed * Math.cos(dir), y: speed * Math.sin(dir) });
    Matter.World.add(physicsEngine!.engine.world, body);

    const sprite = createBallSprite(country);
    sprite.setPosition(x, y);
    layers.balls.addChild(sprite.container);
    activeBalls.push({ country, body, sprite });
  }

  // Random spot inside the arena, preferring one clear of other balls.
  function findRespawnSpot(): { x: number; y: number } {
    const maxR = (R - CONFIG.BALL_RADIUS * 3) * 0.8;
    const minDist = CONFIG.BALL_RADIUS * 2;
    let best: { x: number; y: number } = { x: CX, y: CY };
    let bestClearance = -1;
    for (let attempt = 0; attempt < 30; attempt++) {
      const r = maxR * Math.sqrt(Math.random());
      const a = Math.random() * 2 * Math.PI;
      const x = CX + r * Math.cos(a);
      const y = CY + r * Math.sin(a);
      let clearance = Infinity;
      for (const b of activeBalls) {
        clearance = Math.min(clearance, Math.hypot(b.body.position.x - x, b.body.position.y - y));
      }
      if (clearance >= minDist) return { x, y };
      if (clearance > bestClearance) { bestClearance = clearance; best = { x, y }; }
    }
    return best;
  }

  function handleChat(rawAuthor: string, text: string): VoteResult {
    const author = rawAuthor.length > MAX_NAME_CHARS ? rawAuthor.slice(0, MAX_NAME_CHARS - 1) + '…' : rawAuthor;

    // Greetings work in any game state.
    if (isGreeting(text)) {
      voteBanner.show('👋', 'NEW VIEWER', `${author} says hi!`);
      commentary.addChatMessage(`HI ${author.toUpperCase()}! WELCOME TO THE RACE!`);
      return 'greeted';
    }

    if (stateMgr.current !== GameState.BATTLE || !physicsEngine) return 'ignored';
    const country = matchCountry(text);
    if (!country) return 'ignored';

    const voted = `${author} voted ${country.name}`;
    if (activeBalls.some(b => b.country.code === country.code)) {
      voteBanner.show(country.emoji, 'ALREADY IN THE RACE', voted);
      commentary.addChatMessage(`${author}, ${country.name} IS ALREADY IN THE RACE!`);
      return 'already-in';
    }

    const { x, y } = findRespawnSpot();
    const speed = CONFIG.MIN_SPEED + Math.random() * (CONFIG.MAX_SPEED - CONFIG.MIN_SPEED);
    addBall(country, x, y, speed, Math.random() * 2 * Math.PI);
    hud.setRemaining(activeBalls.length, CONFIG.BALL_COUNT);
    particles.spawnElimination(x, y);
    voteBanner.show(country.emoji, 'BACK FROM THE DEAD', voted);
    commentary.addChatMessage(`${author} BRINGS ${country.name} BACK INTO THE RACE!`);
    return 'respawned';
  }

  function spawnBalls() {
    const rng = seedrandom(roundNumber.toString());
    globalRng = rng;
    const goldenAngle = 2.399963;
    const safeR = R - CONFIG.BALL_RADIUS * 3;

    // Shuffle country order so no country is locked to the same spawn position
    const order = Array.from({ length: CONFIG.BALL_COUNT }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    for (let i = 0; i < CONFIG.BALL_COUNT; i++) {
      const t = i / CONFIG.BALL_COUNT;
      const r = safeR * Math.sqrt(t) * 0.85;
      const angle = i * goldenAngle + rng() * 0.3;
      const x = CX + r * Math.cos(angle);
      const y = CY + r * Math.sin(angle);

      const speed = CONFIG.MIN_SPEED + rng() * (CONFIG.MAX_SPEED - CONFIG.MIN_SPEED);
      const dir = rng() * 2 * Math.PI;

      addBall(COUNTRIES[order[i]], x, y, speed, dir);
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

      commentary.addMessage(rand(ELIM_LINES).replace('{c}', ball.country.name));

      stageAnnouncer.checkAndShow(activeBalls.length);
      const stageThresholds = [10, 5, 3, 2];
      if (stageThresholds.includes(activeBalls.length)) {
        playFinalStage();
        const lines = STAGE_LINES[activeBalls.length];
        if (lines) commentary.addMessage(rand(lines));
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
    commentary.addPriorityMessage(rand(WINNER_LINES).replace('{c}', winner.country.name));
    recentWinners.refresh(leaderboard);

    await winnerScreen.show(winner.country, roundNumber);
    await delay(CONFIG.WINNER_DISPLAY_MS);

    stateMgr.transition(GameState.LEADERBOARD);
    winnerScreen.hide();
    lbUI.container.visible = true;
    lbUI.refresh(leaderboard);
    await delay(CONFIG.LEADERBOARD_DISPLAY_MS);
    lbUI.container.visible = false;

    // End-of-round CTA screen (like/share/subscribe), then gap before new round
    stateMgr.transition(GameState.IDLE);
    await engagementOverlay.showCTAOnly();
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

      commentary.reset();
      commentary.addMessage(rand(START_LINES));

      stateMgr.transition(GameState.COUNTDOWN);
      await engagementOverlay.show(); // includes 3-2-1-GO! with audio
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
    handleChat,
    update,
    destroy: cleanup,
  };
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

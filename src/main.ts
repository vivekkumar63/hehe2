import { Assets } from 'pixi.js';
import { createApp } from './rendering/app';
import { createBackground } from './rendering/background';
import { createArenaRenderer } from './rendering/arena';
import { createParticleSystem } from './rendering/particles';
import { createHUD } from './ui/hud';
import { createEliminationOverlay } from './ui/elimination';
import { createStageAnnouncer } from './ui/stages';
import { createWinnerScreen } from './ui/winner';
import { createLeaderboardUI } from './ui/leaderboard-ui';
import { createStateManager } from './game/state';
import { createLeaderboard } from './game/leaderboard';
import { createRoundManager } from './game/round';
import { resumeAudioContext } from './audio/sounds';
import { COUNTRIES, getFlagUrl } from './countries';

declare global {
  interface Window {
    // Consumed by ball.ts playExitAnimation() to drive exit tweens.
    // Replaced by requestAnimationFrame in Task 21.
    __pixiTicker: import('pixi.js').Ticker;
  }
}

async function main() {
  const container = document.getElementById('game-container')!;
  const { app, layers } = await createApp(container);

  window.__pixiTicker = app.ticker;

  // Create all systems
  const bg = createBackground();
  const arenaRenderer = createArenaRenderer();
  const particles = createParticleSystem();
  const hud = createHUD();
  const elimOverlay = createEliminationOverlay();
  const stageAnnouncer = createStageAnnouncer();
  const winnerScreen = createWinnerScreen();
  const lbUI = createLeaderboardUI();
  const stateMgr = createStateManager();
  const leaderboard = createLeaderboard();

  // Add to layers
  layers.background.addChild(bg.container);
  layers.arena.addChild(arenaRenderer.container);
  layers.particles.addChild(particles.container);
  layers.ui.addChild(hud.container);
  layers.ui.addChild(elimOverlay.container);
  layers.ui.addChild(stageAnnouncer.container);
  layers.ui.addChild(lbUI.container);
  // winnerScreen goes to overlay so it renders above all UI during end-of-round
  layers.overlay.addChild(winnerScreen.container);

  // Preload all flags — fallback to lazy load per ball if this fails
  const flagUrls = COUNTRIES.map(c => getFlagUrl(c.code));
  try {
    await Assets.load(flagUrls);
  } catch {
    // flags load lazily inside createBallSprite
  }

  // Create round manager
  const roundMgr = createRoundManager(
    stateMgr, layers, particles, arenaRenderer,
    hud, elimOverlay, stageAnnouncer, winnerScreen, lbUI, leaderboard,
  );

  // Single ticker update loop
  function tickerFn(ticker: import('pixi.js').Ticker) {
    bg.update(ticker);
    arenaRenderer.update(ticker);
    particles.update(ticker);
    hud.update(ticker);
    elimOverlay.update(ticker);
    stageAnnouncer.update(ticker);
    winnerScreen.update(ticker);
    roundMgr.update(ticker);
  }
  app.ticker.add(tickerFn);

  document.addEventListener('click', resumeAudioContext, { once: true });
  window.addEventListener('beforeunload', () => {
    app.ticker.remove(tickerFn);
    roundMgr.destroy();
  });

  await roundMgr.startRound();
}

async function boot() {
  try {
    await main();
  } catch (err) {
    console.error('[boot] Fatal error, restarting in 5s:', err);
    const el = document.getElementById('game-container');
    if (el) el.textContent = 'Restarting...';
    setTimeout(() => window.location.reload(), 5000);
  }
}

boot();

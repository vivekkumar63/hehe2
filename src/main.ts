import { createApp } from './rendering/app';
import { createBackground } from './rendering/background';
import { createArenaRenderer } from './rendering/arena';
import { createParticleSystem } from './rendering/particles';
import { createHUD } from './ui/hud';
import { createEliminationOverlay } from './ui/elimination';
import { createStageAnnouncer } from './ui/stages';
import { createWinnerScreen } from './ui/winner';
import { createLeaderboardUI } from './ui/leaderboard-ui';
import { createEngagementOverlay } from './ui/engagement';
import { createRecentWinnersWidget } from './ui/recent-winners';
import { createCommentaryBar } from './ui/commentary';
import { createVoteBanner } from './ui/vote-banner';
import { createStateManager } from './game/state';
import { createLeaderboard } from './game/leaderboard';
import { createRoundManager } from './game/round';
import { resumeAudioContext } from './audio/sounds';
import { unlockTTS } from './audio/tts';
import { connectChat } from './audio/chat';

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
  const engagementOverlay = createEngagementOverlay();
  const recentWinners = createRecentWinnersWidget();
  const commentary = createCommentaryBar();
  const voteBanner = createVoteBanner();
  const stateMgr = createStateManager();
  const leaderboard = createLeaderboard();

  // Add to layers
  layers.background.addChild(bg.container);
  layers.arena.addChild(arenaRenderer.container);
  layers.particles.addChild(particles.container);
  layers.ui.addChild(hud.container);
  layers.ui.addChild(elimOverlay.container);
  layers.ui.addChild(stageAnnouncer.container);
  layers.ui.addChild(recentWinners.container);
  layers.ui.addChild(commentary.container);
  layers.ui.addChild(voteBanner.container);
  // winner + engagement + leaderboard go to overlay so they render above all game UI
  layers.overlay.addChild(winnerScreen.container);
  layers.overlay.addChild(engagementOverlay.container);
  layers.overlay.addChild(lbUI.container);
  lbUI.container.visible = false;

  // Create round manager
  const roundMgr = createRoundManager(
    stateMgr, layers, particles, arenaRenderer,
    hud, elimOverlay, stageAnnouncer, winnerScreen, lbUI, leaderboard,
    engagementOverlay, recentWinners, commentary, voteBanner,
  );

  const disconnectChat = connectChat(({ author, text }) => roundMgr.handleChat(author, text));

  // Single ticker update loop
  function tickerFn(ticker: import('pixi.js').Ticker) {
    bg.update(ticker);
    arenaRenderer.update(ticker);
    particles.update(ticker);
    hud.update(ticker);
    elimOverlay.update(ticker);
    stageAnnouncer.update(ticker);
    winnerScreen.update(ticker);
    engagementOverlay.update(ticker);
    recentWinners.update(ticker);
    commentary.update(ticker);
    voteBanner.update(ticker);
    roundMgr.update(ticker);
  }
  app.ticker.add(tickerFn);

  // Try immediately — works in OBS browser source / permissive contexts.
  // In strict browsers these are silently ignored until the first user gesture.
  resumeAudioContext();
  unlockTTS();
  document.addEventListener('click', resumeAudioContext, { once: true });
  window.addEventListener('beforeunload', () => {
    app.ticker.remove(tickerFn);
    disconnectChat();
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

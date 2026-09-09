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
  layers.overlay.addChild(winnerScreen.container);

  // Preload all flags
  const flagUrls = COUNTRIES.map(c => getFlagUrl(c.code));
  try {
    await Assets.load(flagUrls);
  } catch {
    // fallback: flags load lazily
  }

  // Create round manager
  const roundMgr = createRoundManager(
    stateMgr, layers, particles, arenaRenderer,
    hud, elimOverlay, stageAnnouncer, winnerScreen, lbUI, leaderboard,
  );

  // Single ticker update loop
  app.ticker.add((ticker) => {
    bg.update(ticker);
    arenaRenderer.update(ticker);
    particles.update(ticker);
    hud.update(ticker);
    elimOverlay.update(ticker);
    stageAnnouncer.update(ticker);
    winnerScreen.update(ticker);
    roundMgr.update(ticker);
  });

  document.addEventListener('click', resumeAudioContext, { once: true });
  window.addEventListener('beforeunload', () => { roundMgr.destroy(); });

  roundMgr.startRound().catch(console.error);
}

main().catch(console.error);

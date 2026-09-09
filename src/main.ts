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

import { createApp } from './rendering/app';

async function main() {
  const container = document.getElementById('game-container')!;
  const { app } = await createApp(container);
  console.log('PixiJS initialized', app.renderer.width, 'x', app.renderer.height);
}

main().catch(console.error);

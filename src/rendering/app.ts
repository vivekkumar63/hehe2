// src/rendering/app.ts
import { Application, Container } from 'pixi.js';
import { CONFIG } from '../config';

export interface RenderLayers {
  background: Container;
  arena: Container;
  balls: Container;
  particles: Container;
  ui: Container;
  overlay: Container; // winner screen, z=10
}

export interface GameApp {
  app: Application;
  layers: RenderLayers;
  destroy(): void;
}

export async function createApp(mountEl: HTMLElement): Promise<GameApp> {
  const app = new Application();
  await app.init({
    width: CONFIG.CANVAS_WIDTH,
    height: CONFIG.CANVAS_HEIGHT,
    background: 0x020815,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  mountEl.appendChild(app.canvas);

  // Scale canvas to fill viewport while preserving 9:16
  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetRatio = CONFIG.CANVAS_WIDTH / CONFIG.CANVAS_HEIGHT;
    const actualRatio = vw / vh;
    let scale: number;
    if (actualRatio > targetRatio) {
      scale = vh / CONFIG.CANVAS_HEIGHT;
    } else {
      scale = vw / CONFIG.CANVAS_WIDTH;
    }
    const w = CONFIG.CANVAS_WIDTH * scale;
    const h = CONFIG.CANVAS_HEIGHT * scale;
    app.canvas.style.width = `${w}px`;
    app.canvas.style.height = `${h}px`;
  }

  window.addEventListener('resize', resize);
  resize();

  // Stage layers (z-order)
  const layers: RenderLayers = {
    background: new Container(),
    arena: new Container(),
    balls: new Container(),
    particles: new Container(),
    ui: new Container(),
    overlay: new Container(),
  };

  [
    layers.background,
    layers.arena,
    layers.balls,
    layers.particles,
    layers.ui,
    layers.overlay,
  ].forEach(layer => app.stage.addChild(layer));

  return {
    app,
    layers,
    destroy() {
      window.removeEventListener('resize', resize);
      app.destroy(true);
    },
  };
}

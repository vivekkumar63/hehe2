import Matter from 'matter-js';

export interface PhysicsEngine {
  engine: Matter.Engine;
  step(deltaMs: number): void;
  destroy(): void;
}

export function createPhysicsEngine(): PhysicsEngine {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 0 },  // zero gravity — balls move freely
    positionIterations: 10,
    velocityIterations: 8,
  });

  return {
    engine,

    step(deltaMs: number) {
      Matter.Engine.update(engine, Math.min(deltaMs, 50));
    },

    destroy() {
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    },
  };
}

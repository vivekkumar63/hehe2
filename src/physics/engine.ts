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
      const SUB_STEPS = 2;
      const dt = Math.min(deltaMs, 50) / SUB_STEPS;
      for (let i = 0; i < SUB_STEPS; i++) {
        Matter.Engine.update(engine, dt);
      }
    },

    destroy() {
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    },
  };
}

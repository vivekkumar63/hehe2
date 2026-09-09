// tests/game/state.test.ts
import { describe, it, expect, vi } from 'vitest';
import { GameState, createStateManager } from '../../src/game/state';

describe('StateManager', () => {
  it('starts in IDLE', () => {
    const sm = createStateManager();
    expect(sm.current).toBe(GameState.IDLE);
  });

  it('transitions IDLE → COUNTDOWN', () => {
    const sm = createStateManager();
    sm.transition(GameState.COUNTDOWN);
    expect(sm.current).toBe(GameState.COUNTDOWN);
  });

  it('calls onTransition listener', () => {
    const sm = createStateManager();
    const cb = vi.fn();
    sm.onTransition(cb);
    sm.transition(GameState.COUNTDOWN);
    expect(cb).toHaveBeenCalledWith(GameState.IDLE, GameState.COUNTDOWN);
  });

  it('supports multiple listeners', () => {
    const sm = createStateManager();
    const a = vi.fn();
    const b = vi.fn();
    sm.onTransition(a);
    sm.onTransition(b);
    sm.transition(GameState.COUNTDOWN);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('transitions through full round cycle', () => {
    const sm = createStateManager();
    const states: GameState[] = [];
    sm.onTransition((_, next) => states.push(next));
    sm.transition(GameState.COUNTDOWN);
    sm.transition(GameState.BATTLE);
    sm.transition(GameState.WINNER);
    sm.transition(GameState.LEADERBOARD);
    sm.transition(GameState.IDLE);
    expect(states).toEqual([
      GameState.COUNTDOWN,
      GameState.BATTLE,
      GameState.WINNER,
      GameState.LEADERBOARD,
      GameState.IDLE,
    ]);
  });
});

// src/game/state.ts
export enum GameState {
  IDLE = 'IDLE',
  COUNTDOWN = 'COUNTDOWN',
  BATTLE = 'BATTLE',
  WINNER = 'WINNER',
  LEADERBOARD = 'LEADERBOARD',
}

export interface StateManager {
  current: GameState;
  transition(next: GameState): void;
  onTransition(cb: (from: GameState, to: GameState) => void): () => void;
}

export function createStateManager(): StateManager {
  let current = GameState.IDLE;
  const listeners: Array<(from: GameState, to: GameState) => void> = [];

  return {
    get current() { return current; },

    transition(next: GameState) {
      const prev = current;
      current = next;
      listeners.forEach(cb => cb(prev, next));
    },

    onTransition(cb) {
      listeners.push(cb);
      return () => {
        const idx = listeners.indexOf(cb);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    },
  };
}

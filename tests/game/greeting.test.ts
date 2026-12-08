import { describe, it, expect } from 'vitest';
import { isGreeting } from '../../src/game/greeting';

describe('isGreeting', () => {
  it('detects greetings with casing, repeats and punctuation', () => {
    for (const m of ['hi', 'Hi!', 'HIII', 'hello', 'heyy', ' Hey ', 'namaste 🙏']) {
      expect(isGreeting(m), m).toBe(true);
    }
  });
  it('ignores other chat', () => {
    for (const m of ['', 'india', 'hi everyone', 'this is great', 'history']) {
      expect(isGreeting(m), m).toBe(false);
    }
  });
});

import { describe, it, expect } from 'vitest';
import { matchCountry } from '../../src/game/country-match';

describe('matchCountry', () => {
  it('matches plain names case-insensitively', () => {
    expect(matchCountry('india')?.code).toBe('in');
    expect(matchCountry('  BRAZIL!! ')?.code).toBe('br');
  });
  it('matches aliases and punctuated names', () => {
    expect(matchCountry('America')?.code).toBe('us');
    expect(matchCountry('dom rep')?.code).toBe('do');
    expect(matchCountry('Ivory Coast')?.code).toBe('ci');
    expect(matchCountry('Türkiye')?.code).toBe('tr');
    expect(matchCountry('St. Lucia')?.code).toBe('lc');
  });
  it('matches flag emoji', () => {
    expect(matchCountry('go 🇯🇵 go')?.code).toBe('jp');
  });
  it('ignores ordinary chat', () => {
    expect(matchCountry('hello')).toBeNull();
    expect(matchCountry('india will win')).toBeNull();
    expect(matchCountry('')).toBeNull();
  });
});

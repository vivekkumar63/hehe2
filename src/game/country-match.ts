// src/game/country-match.ts — map a live-chat message to a country.
import { COUNTRIES, Country } from '../countries';

// Extra spellings viewers actually type. Keys are country codes.
const ALIASES: Record<string, string[]> = {
  us: ['usa', 'us', 'america', 'united states', 'united states of america'],
  gb: ['uk', 'united kingdom', 'england', 'britain', 'great britain', 'scotland', 'wales'],
  do: ['dominican republic', 'dom rep'],
  ae: ['uae', 'united arab emirates', 'dubai'],
  kr: ['south korea', 'korea'],
  kp: ['north korea'],
  za: ['south africa'],
  cd: ['dr congo', 'drc', 'congo'],
  cg: ['republic of congo', 'rep congo'],
  cz: ['czechia', 'czech republic', 'czech'],
  nl: ['netherlands', 'holland'],
  tr: ['turkey', 'turkiye'],
  ci: ['ivory coast', 'cote d ivoire'],
  mk: ['north macedonia', 'macedonia'],
  ba: ['bosnia', 'bosnia and herzegovina'],
  pg: ['papua new guinea'],
  cv: ['cape verde', 'cabo verde'],
  sz: ['eswatini', 'swaziland'],
  tl: ['timor leste', 'east timor'],
  st: ['sao tome'],
  mm: ['myanmar', 'burma'],
  kn: ['st kitts', 'saint kitts'],
  lc: ['st lucia', 'saint lucia'],
  vc: ['st vincent', 'saint vincent'],
  tt: ['trinidad', 'trinidad and tobago'],
  ag: ['antigua'],
  cf: ['central african republic', 'car'],
  gq: ['equatorial guinea'],
  ss: ['south sudan'],
  sv: ['el salvador'],
  va: ['vatican', 'vatican city'],
  ps: ['palestine'],
};

export function normalize(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const byAlias = new Map<string, Country>();
const byEmoji = new Map<string, Country>();
for (const c of COUNTRIES) {
  byAlias.set(normalize(c.name), c);
  byEmoji.set(c.emoji, c);
  for (const a of ALIASES[c.code] ?? []) byAlias.set(normalize(a), c);
}

/** Returns the country a chat message names, or null if it isn't one. */
export function matchCountry(message: string): Country | null {
  for (const [emoji, c] of byEmoji) {
    if (message.includes(emoji)) return c;
  }
  return byAlias.get(normalize(message)) ?? null;
}

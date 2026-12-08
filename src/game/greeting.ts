// src/game/greeting.ts — detect a plain "hi" style chat message.
const GREETING = /^(h+i+|he+y+|hello+|hola|namaste|yo+|sup|howdy)$/;

export function isGreeting(message: string): boolean {
  const m = message.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  return GREETING.test(m);
}

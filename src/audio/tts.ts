// src/audio/tts.ts — TTS via tts-server.js (Windows SAPI / PowerShell).
// The game must be served from http://localhost:9876/ for these fetches to work.
// In dev mode (Vite), fetch calls fail silently — TTS is OBS/production only.

export function unlockTTS(): void { /* no-op */ }

export function speak(text: string): void {
  const clean = text.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  fetch('/speak?t=' + encodeURIComponent(clean)).catch(() => {});
}

export function speakPriority(text: string): void {
  const clean = text.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  fetch('/speak?t=' + encodeURIComponent(clean) + '&p=1').catch(() => {});
}

export function cancelTTS(): void {
  fetch('/clear').catch(() => {});
}

// Highest priority: viewer chat interactions jump ahead of winner/CTA speech.
export function speakChat(text: string): void {
  const clean = text.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;
  fetch('/speak?t=' + encodeURIComponent(clean) + '&p=2').catch(() => {});
}

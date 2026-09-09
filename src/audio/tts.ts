// src/audio/tts.ts — Web Speech API commentary voice
let unlocked   = false;
let bestVoice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  bestVoice =
    voices.find(v => /en-US/i.test(v.lang) && /google/i.test(v.name))  ??
    voices.find(v => /en-GB/i.test(v.lang) && /google/i.test(v.name))  ??
    voices.find(v => /en/i.test(v.lang) && v.localService)              ??
    voices.find(v => /en/i.test(v.lang))                                ??
    null;
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = pickVoice;
  pickVoice();
}

export function unlockTTS(): void {
  unlocked = true;
}

export function speak(text: string): void {
  if (!unlocked || !('speechSynthesis' in window)) return;

  // Strip non-ASCII (emoji, symbols) — TTS engines mispronounce them
  const clean = text.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;

  window.speechSynthesis.cancel();

  // Small delay avoids Chrome bug where cancel+speak in same tick drops the utterance
  setTimeout(() => {
    const utt = new SpeechSynthesisUtterance(clean);
    utt.rate   = 1.12;   // slightly faster — sports commentary energy
    utt.pitch  = 1.08;
    utt.volume = 1.0;
    if (bestVoice) utt.voice = bestVoice;
    window.speechSynthesis.speak(utt);
  }, 60);
}

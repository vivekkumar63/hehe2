// src/audio/tts.ts — Web Speech API commentary voice
let bestVoice: SpeechSynthesisVoice | null = null;
let isSpeaking  = false;
let pendingText: string | null = null;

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

export function unlockTTS(): void { /* no-op — kept so callers don't break */ }

function speakNow(text: string): void {
  const utt     = new SpeechSynthesisUtterance(text);
  utt.rate      = 1.12;
  utt.pitch     = 1.08;
  utt.volume    = 1.0;
  if (bestVoice) utt.voice = bestVoice;

  utt.onend = utt.onerror = () => {
    isSpeaking = false;
    if (pendingText !== null) {
      const next  = pendingText;
      pendingText = null;
      speakNow(next);
    }
  };

  isSpeaking = true;
  window.speechSynthesis.speak(utt);
}

export function speak(text: string): void {
  if (!('speechSynthesis' in window)) return;
  const clean = text.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;

  if (isSpeaking) {
    // Store as pending — newest message always wins, old ones are dropped
    pendingText = clean;
  } else {
    speakNow(clean);
  }
}

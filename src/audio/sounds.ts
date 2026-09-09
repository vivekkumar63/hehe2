// src/audio/sounds.ts
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    // Try to resume immediately — works in OBS browser source and permissive contexts.
    // Strict browsers silently ignore this until the first user gesture.
    audioCtx.resume().catch(() => { /* will succeed after first interaction */ });
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = 'sine',
  fadeIn = 0,
): void {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(fadeIn > 0 ? 0 : gainValue, ctx.currentTime);
  if (fadeIn > 0) gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + fadeIn);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration + 0.05);
}

export function playCountdownBeep(step: number): void {
  // step 3 = 440Hz, 2 = 550Hz, 1 = 660Hz
  const freq = 440 + (3 - step) * 110;
  playTone(freq, 0.25, 0.3, 'square');
}

export function playGo(): void {
  // Impact boom: low freq noise burst
  for (let i = 0; i < 3; i++) {
    setTimeout(() => playTone(80 + i * 30, 0.4, 0.25, 'sawtooth'), i * 40);
  }
  playTone(440, 0.5, 0.4, 'sine', 0.05);
}

export function playElimination(): void {
  // Short descending sting
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(400, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0.14, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.55);
}

export function playFinalStage(): void {
  // Rising tension chord
  [200, 300, 400].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.8, 0.15, 'square'), i * 100);
  });
}

export function playVictoryFanfare(): void {
  // Simple victory sequence
  const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.5, 0.3, 'sine'), i * 200);
  });
  // Bass boom
  setTimeout(() => playTone(130, 1.5, 0.2, 'sawtooth'), 0);
}

export function resumeAudioContext(): void {
  if (audioCtx?.state === 'suspended') {
    audioCtx.resume().catch((err) => { console.warn('AudioContext resume failed:', err); });
  }
}

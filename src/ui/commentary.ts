// src/ui/commentary.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';
import { CONFIG } from '../config';
import { speak, speakPriority, speakChat, cancelTTS } from '../audio/tts';

export interface CommentaryBar {
  container: Container;
  addMessage(text: string): void;
  addPriorityMessage(text: string): void;
  addChatMessage(text: string): void;
  reset(): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

const W      = CONFIG.CANVAS_WIDTH;
const H      = CONFIG.CANVAS_HEIGHT;
const BAR_Y  = CONFIG.ARENA_CENTER_Y + CONFIG.ARENA_RADIUS + 20; // 20px gap below arena
const BAR_H  = H - BAR_Y;

const COMMENT_H = 160;
const BTN_Y     = COMMENT_H + 80;
const BTN_W     = 310;
const BTN_H     = 250;
const BTN_GAP   = 20;
const BTN_START = (W - (BTN_W * 3 + BTN_GAP * 2)) / 2;

const CYCLE_MS        = 4200;
const FADE_MS         = 380;
const CTA_INTERVAL_MS = 60_000;

const IDLE: string[] = [
  'WHO WILL SURVIVE THE CHAOS TONIGHT?',
  'THE ARENA SHOWS NO MERCY!',
  'EVERY BOUNCE COULD END A NATIONS JOURNEY!',
  'PURE CHAOS! PURE DRAMA! PURE SURVIVAL!',
  'THE CROWD IS GOING ABSOLUTELY WILD!',
  'WHICH FLAG WILL STAND TALL TODAY?',
  'THE TENSION IS ABSOLUTELY ELECTRIC!',
  'ANYTHING CAN HAPPEN IN THE ARENA!',
  'ONE HUNDRED AND FIFTY FLAGS — ONE DESTINY!',
  'THERE IS NO ESCAPE FROM THE CHAOS!',
  'THE SPINNING GAP CLAIMS EVERYTHING!',
  'NO SKILLS, NO STRATEGY — JUST SURVIVAL!',
  'WHO WILL BE CROWNED CHAMPION TODAY?',
];

const CTA: string[] = [
  'IF YOU ARE ENJOYING THE SHOW, PLEASE LIKE, SHARE, AND SUBSCRIBE!',
  'HEY — YOUR SUPPORT MEANS EVERYTHING — PLEASE LIKE, SHARE, AND SUBSCRIBE!',
  'ENJOYING WORLD FLAG SURVIVAL? HIT THAT LIKE BUTTON AND SUBSCRIBE FOR MORE!',
  'DON\'T FORGET TO LIKE, SHARE, AND SUBSCRIBE IF YOU ARE HAVING FUN!',
  'WE WOULD LOVE YOUR SUPPORT — PLEASE LIKE, SHARE, AND SUBSCRIBE!',
  'A QUICK REMINDER TO LIKE, SHARE, AND SUBSCRIBE — IT REALLY HELPS US OUT!',
  'IF YOU ARE LOVING THE CHAOS, PLEASE LIKE, SHARE, AND SUBSCRIBE!',
  'SMASH THAT LIKE BUTTON AND SUBSCRIBE — YOU WILL NOT REGRET IT!',
  'HIT LIKE, DROP A COMMENT, AND SUBSCRIBE — LET US KNOW WHO YOU ARE ROOTING FOR!',
  'THIS IS FREE ENTERTAINMENT — ALL WE ASK IS A LIKE AND A SUBSCRIBE!',
  'TURN ON NOTIFICATIONS SO YOU NEVER MISS A ROUND — AND HIT THAT SUBSCRIBE BUTTON!',
  'SHARE THIS WITH A FRIEND WHO LOVES CHAOS — AND DON\'T FORGET TO SUBSCRIBE!',
  'YOUR LIKES AND SHARES KEEP THIS CHANNEL ALIVE — THANK YOU SO MUCH!',
  'DROP A COMMENT WITH YOUR FAVOURITE COUNTRY AND PLEASE SUBSCRIBE FOR MORE!',
  'LIKE THE VIDEO, SHARE IT WITH EVERYONE, AND SUBSCRIBE RIGHT NOW!',
];

const BTNS = [
  { emoji: '👍', label: 'LIKE',      sub: 'Show some love!',    color: 0x1155ff },
  { emoji: '🔔', label: 'SUBSCRIBE', sub: 'Never miss a round!', color: 0xff2200 },
  { emoji: '💬', label: 'COMMENT',   sub: 'Who\'s your fave?',   color: 0x00aa44 },
];

export function createCommentaryBar(): CommentaryBar {
  const container = new Container();
  container.x = 0;
  container.y = BAR_Y;

  // Background
  const bg = new Graphics();
  bg.rect(0, 0, W, BAR_H).fill({ color: 0x020812, alpha: 0.96 });
  // Top glow line
  bg.rect(0, 0, W, 4).fill({ color: 0x00d4ff, alpha: 0.9 });
  container.addChild(bg);

  // ── Commentary section ──────────────────────────────────────────────

  // LIVE chip
  const chipBg = new Graphics();
  chipBg.roundRect(16, 20, 126, 38, 9).fill({ color: 0x00d4ff, alpha: 1 });
  container.addChild(chipBg);

  const chipLabel = new Text({
    text: '🎙 LIVE',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 18,
      fontWeight: 'bold',
      fill: 0x000000,
      letterSpacing: 2,
    }),
  });
  chipLabel.x = 30;
  chipLabel.y = 25;
  container.addChild(chipLabel);

  const commentText = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 30,
      fontWeight: 'bold',
      fill: 0xffffff,
      letterSpacing: 0.5,
      dropShadow: { color: 0x00d4ff, blur: 12, distance: 0, alpha: 0.55, angle: 0 },
    }),
  });
  commentText.x = 158;
  commentText.y = 22;
  container.addChild(commentText);

  // Divider line
  const divider = new Graphics();
  divider.rect(24, COMMENT_H, W - 48, 2).fill({ color: 0x1a3a5a, alpha: 0.9 });
  container.addChild(divider);

  // ── Social CTA section ──────────────────────────────────────────────

  const ctaHeader = new Text({
    text: '⭐  ENJOYING THE STREAM?  SHOW SOME LOVE!  ⭐',
    style: new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 26,
      fontWeight: 'bold',
      fill: 0xffffff,
      letterSpacing: 3,
      dropShadow: { color: 0xff2200, blur: 18, distance: 0, alpha: 0.7, angle: 0 },
    }),
  });
  ctaHeader.anchor.set(0.5, 0);
  ctaHeader.x = W / 2;
  ctaHeader.y = COMMENT_H + 16;
  container.addChild(ctaHeader);

  // Buttons
  for (let i = 0; i < BTNS.length; i++) {
    const def = BTNS[i];
    const bx = BTN_START + i * (BTN_W + BTN_GAP);
    const by = BTN_Y;

    // Button bg
    const btnBg = new Graphics();
    btnBg.roundRect(bx, by, BTN_W, BTN_H, 18).fill({ color: def.color, alpha: 1 });
    // Top highlight
    btnBg.roundRect(bx, by, BTN_W, BTN_H * 0.42, 18).fill({ color: 0xffffff, alpha: 0.09 });
    // Outline
    btnBg.setStrokeStyle({ width: 2, color: 0xffffff, alpha: 0.22 });
    btnBg.roundRect(bx, by, BTN_W, BTN_H, 18).stroke();
    container.addChild(btnBg);

    // Emoji
    const emojiT = new Text({ text: def.emoji, style: new TextStyle({ fontSize: 72 }) });
    emojiT.anchor.set(0.5, 0);
    emojiT.x = bx + BTN_W / 2;
    emojiT.y = by + 14;
    container.addChild(emojiT);

    // Label
    const labelT = new Text({
      text: def.label,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 30,
        fontWeight: 'bold',
        fill: 0xffffff,
        letterSpacing: 3,
      }),
    });
    labelT.anchor.set(0.5, 0);
    labelT.x = bx + BTN_W / 2;
    labelT.y = by + 105;
    container.addChild(labelT);

    // Sub-label
    const subT = new Text({
      text: def.sub,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 18,
        fill: 0xdddddd,
        letterSpacing: 1,
      }),
    });
    subT.anchor.set(0.5, 0);
    subT.x = bx + BTN_W / 2;
    subT.y = by + 152;
    container.addChild(subT);
  }

  // Footer
  const footer = new Text({
    text: 'Turn on 🔔 notifications so you never miss a round!',
    style: new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 20,
      fill: 0x3d6a8a,
      letterSpacing: 1,
    }),
  });
  footer.anchor.set(0.5, 0);
  footer.x = W / 2;
  footer.y = BTN_Y + BTN_H + 18;
  container.addChild(footer);

  // ── Commentary state ─────────────────────────────────────────────────
  // Two modes: 'idle' (cycles generic hype) and 'event' (shows game event).
  // Events show immediately and block further events until they expire.
  // No queue — late arrivals are dropped, keeping text in sync with gameplay.

  const EVENT_MS = 3200;   // how long an event line holds before returning to idle
  const IDLE_MS  = CYCLE_MS;

  let mode: 'idle' | 'event' = 'idle';
  let timer    = 0;
  let ctaTimer = 0;
  let idleIdx  = 0;

  function rand<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

  function showText(text: string, priority = false) {
    commentText.text  = text;
    commentText.alpha = 1;
    if (priority) speakPriority(text);
    else speak(text);
  }

  function startIdle() {
    mode  = 'idle';
    timer = 0;
    showText(IDLE[idleIdx++ % IDLE.length]);
  }

  startIdle();

  return {
    container,

    // Drops any in-progress speech and clears commentary state at round start.
    reset() {
      cancelTTS();
      mode    = 'idle';
      timer   = 0;
      ctaTimer = 0;
      idleIdx = 0;
      commentText.text  = '';
      commentText.alpha = 1;
    },

    // Highest priority — always shows immediately, interrupts any current event.
    // Used for winner announcements and CTAs.
    addPriorityMessage(text: string) {
      mode  = 'event';
      timer = 0;
      showText(text, true);
    },

    // Viewer chat interactions: shown immediately and spoken ahead of everything else.
    addChatMessage(text: string) {
      mode  = 'event';
      timer = 0;
      commentText.text  = text;
      commentText.alpha = 1;
      speakChat(text);
    },

    // Called for game events (eliminations, stages, round start).
    // Shows immediately; drops the message if an event is already on screen.
    addMessage(text: string) {
      if (mode === 'event') return; // busy — drop to stay in sync
      mode  = 'event';
      timer = 0;
      showText(text);
    },

    update(ticker: Ticker) {
      timer    += ticker.deltaMS;
      ctaTimer += ticker.deltaMS;

      if (mode === 'event') {
        // Fade out in the last FADE_MS of the hold window
        if (timer >= EVENT_MS - FADE_MS) {
          commentText.alpha = Math.max(0, 1 - (timer - (EVENT_MS - FADE_MS)) / FADE_MS);
        }
        if (timer >= EVENT_MS) startIdle();
        return;
      }

      // Idle mode: cycle text + handle CTA timer
      if (ctaTimer >= CTA_INTERVAL_MS) {
        ctaTimer = 0;
        mode  = 'event';
        timer = 0;
        showText(rand(CTA), true); // priority TTS — jumps queue
        return;
      }

      if (timer >= IDLE_MS - FADE_MS) {
        commentText.alpha = Math.max(0, 1 - (timer - (IDLE_MS - FADE_MS)) / FADE_MS);
      }
      if (timer >= IDLE_MS) startIdle();
    },

    destroy: () => container.destroy({ children: true }),
  };
}

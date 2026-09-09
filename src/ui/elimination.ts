// src/ui/elimination.ts
import { Container, Graphics, Text, TextStyle, Ticker } from 'pixi.js';

export interface EliminationOverlay {
  container: Container;
  show(countryName: string, countryEmoji: string): void;
  update(ticker: Ticker): void;
  destroy(): void;
}

interface EliminationEntry {
  name: string;
  emoji: string;
  life: number;
}

const MAX_ENTRIES = 5;
const ENTRY_LIFETIME = 6000;
const ENTRY_H = 50;
const ENTRY_GAP = 4;
const LIST_X = 728;
const LIST_Y = 152;
const LIST_W = 344;

export function createEliminationOverlay(): EliminationOverlay {
  const container = new Container();

  const entries: EliminationEntry[] = [];

  const elimLabelStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 11,
    fill: 0xff4444,
    letterSpacing: 3,
  });
  const nameStyle = new TextStyle({
    fontFamily: 'Arial Black, Arial, sans-serif',
    fontSize: 19,
    fontWeight: 'bold',
    fill: 0xffffff,
    letterSpacing: 1,
  });
  const emojiStyle = new TextStyle({ fontSize: 26 });

  type Slot = {
    slotContainer: Container;
    emojiText: Text;
    nameText: Text;
  };

  const slots: Slot[] = [];

  for (let i = 0; i < MAX_ENTRIES; i++) {
    const slotContainer = new Container();
    slotContainer.visible = false;

    // Dark card background
    const bg = new Graphics();
    bg.roundRect(0, 0, LIST_W, ENTRY_H, 6).fill({ color: 0x0d0108, alpha: 0.92 });
    bg.setStrokeStyle({ width: 1, color: 0xff3300, alpha: 0.45 });
    bg.roundRect(0, 0, LIST_W, ENTRY_H, 6).stroke();

    // Left red accent bar
    const accentBar = new Graphics();
    accentBar.roundRect(0, 0, 5, ENTRY_H, 2).fill({ color: 0xff2200, alpha: 1 });

    // "✖ ELIMINATED" label (top)
    const elimLabel = new Text({ text: '✖ ELIMINATED', style: elimLabelStyle });
    elimLabel.anchor.set(0, 0);
    elimLabel.x = 55;
    elimLabel.y = 7;

    // Country name (bottom of card)
    const nameText = new Text({ text: '', style: nameStyle });
    nameText.anchor.set(0, 1);
    nameText.x = 55;
    nameText.y = ENTRY_H - 7;

    // Flag emoji (left)
    const emojiText = new Text({ text: '', style: emojiStyle });
    emojiText.anchor.set(0, 0.5);
    emojiText.x = 12;
    emojiText.y = ENTRY_H / 2;

    slotContainer.addChild(bg, accentBar, elimLabel, nameText, emojiText);
    slotContainer.x = LIST_X;
    container.addChild(slotContainer);
    slots.push({ slotContainer, emojiText, nameText });
  }

  function refresh() {
    for (let i = 0; i < MAX_ENTRIES; i++) {
      const slot = slots[i];
      if (i >= entries.length) {
        slot.slotContainer.visible = false;
        continue;
      }
      const entry = entries[i];
      slot.slotContainer.visible = true;
      slot.emojiText.text = entry.emoji;
      slot.nameText.text = entry.name;
      slot.slotContainer.y = LIST_Y + i * (ENTRY_H + ENTRY_GAP);

      // Newest brightest, older progressively dimmer
      const ageFade = 1 - i * 0.14;
      const lifeFade = entry.life < 1200 ? entry.life / 1200 : 1;
      slot.slotContainer.alpha = Math.max(0.1, ageFade * lifeFade);
    }
  }

  return {
    container,

    show(countryName, countryEmoji) {
      entries.unshift({ name: countryName, emoji: countryEmoji, life: ENTRY_LIFETIME });
      if (entries.length > MAX_ENTRIES) entries.pop();
      refresh();
    },

    update(ticker) {
      if (entries.length === 0) return;
      for (let i = entries.length - 1; i >= 0; i--) {
        entries[i].life -= ticker.deltaMS;
        if (entries[i].life <= 0) entries.splice(i, 1);
      }
      refresh();
    },

    destroy: () => container.destroy({ children: true }),
  };
}

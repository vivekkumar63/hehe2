// src/audio/chat.ts — live chat feed from tts-server.js (/events, Server-Sent Events).
// Like TTS, this only works when served by tts-server.js; in Vite dev it fails silently.

export interface ChatMessage { author: string; text: string; }

export function connectChat(onMessage: (msg: ChatMessage) => void): () => void {
  if (typeof EventSource === 'undefined') return () => {};
  // EventSource reconnects automatically if the server drops.
  const es = new EventSource('/events');
  es.onmessage = e => {
    try { onMessage(JSON.parse(e.data) as ChatMessage); }
    catch (err) { console.error('[chat] bad message', e.data, err); }
  };
  return () => es.close();
}

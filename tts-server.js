import http from 'http';
import fs   from 'fs';
import path from 'path';
import cp   from 'child_process';
import { fileURLToPath } from 'url';
import { LiveChat } from 'youtube-chat';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 9878;

// Your YouTube channel handle, set once (e.g. '@mychannel'). The server finds whichever
// stream is live on it. Env vars YT_LIVE_ID / YT_CHANNEL_ID / YT_HANDLE override this.
const DEFAULT_YT_HANDLE = '@ChaosBallWorld';
const DIST = path.join(__dirname, 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript',
  '.css':  'text/css',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};

// ── Persistent PowerShell TTS process ────────────────────────────────────────
const psScript = [
  'Add-Type -AssemblyName System.Speech;',
  '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
  '$s.Rate = 2;',
  'while ($true) {',
  '  $line = [Console]::In.ReadLine();',
  '  if ($null -eq $line) { break }',
  '  if ($line.Length -gt 0) { $s.Speak($line) }',
  '}',
].join(' ');

const ps = cp.spawn('powershell', ['-NoProfile', '-Command', psScript], {
  windowsHide: true,
  stdio: ['pipe', 'ignore', 'ignore'],
});

ps.on('error', e => console.error('[TTS] PowerShell error:', e.message));
ps.on('close', code => { console.log('[TTS] PowerShell exited', code); process.exit(1); });

// ── Priority queue ────────────────────────────────────────────────────────────
const MAX_NORMAL = 2;
const queue      = [];
let   speaking   = false;

function _next() {
  if (speaking || queue.length === 0) return;
  const { text } = queue.shift();
  speaking = true;
  process.stdout.write('[TTS] ' + text + '\n');
  ps.stdin.write(text + '\n');
  const ms = Math.max(1500, text.split(/\s+/).length * 370);
  setTimeout(() => { speaking = false; _next(); }, ms);
}

// level 0 = normal, 1 = priority (winner, CTA), 2 = viewer chat interaction (highest)
const MAX_CHAT = 4;

function speak(text, level = 0) {
  const safe = text.replace(/[\r\n]/g, ' ').replace(/'/g, ' ').trim();
  if (!safe) return;

  if (level === 2) {
    // Chat interactions go ahead of everything queued, FIFO among themselves.
    if (queue.filter(q => q.level === 2).length >= MAX_CHAT) return;
    let at = 0;
    while (at < queue.length && queue[at].level === 2) at++;
    queue.splice(at, 0, { text: safe, level });
  } else if (level === 1) {
    // Behind chat interactions, ahead of the rest; drop stale normal messages.
    let at = 0;
    while (at < queue.length && queue[at].level === 2) at++;
    queue.splice(at, 0, { text: safe, level });
    for (let i = queue.length - 1; i > at; i--) {
      if (queue[i].level === 0) queue.splice(i, 1);
    }
  } else {
    const normalCount = queue.filter(q => q.level === 0).length;
    if (normalCount >= MAX_NORMAL) return;
    queue.push({ text: safe, level });
  }

  _next();
}

function clearQueue() {
  queue.length = 0;
}

// ── YouTube live chat → SSE ──────────────────────────────────────────────────
// Set one of YT_LIVE_ID (video id), YT_CHANNEL_ID or YT_HANDLE (e.g. @mychannel).
const sseClients = new Set();

function broadcastChat(author, text) {
  const payload = `data: ${JSON.stringify({ author, text })}\n\n`;
  for (const res of sseClients) res.write(payload);
}

function startYouTubeChat() {
  const id = process.env.YT_LIVE_ID   ? { liveId: process.env.YT_LIVE_ID }
           : process.env.YT_CHANNEL_ID ? { channelId: process.env.YT_CHANNEL_ID }
           : (process.env.YT_HANDLE || DEFAULT_YT_HANDLE)
             ? { handle: process.env.YT_HANDLE || DEFAULT_YT_HANDLE }
           : null;
  if (!id) {
    console.log('[chat] No YT_LIVE_ID / YT_CHANNEL_ID / YT_HANDLE set - live chat disabled');
    return;
  }
  const chat = new LiveChat(id, 1000);
  chat.on('start', liveId => console.log('[chat] connected to live', liveId));
  chat.on('end', reason => { console.log('[chat] ended:', reason, '- retrying in 15s'); setTimeout(connect, 15000); });
  chat.on('error', err => console.error('[chat] error:', err instanceof Error ? err.message : err));
  // The library can re-deliver a message when a poll overlaps the previous one; drop repeats by id.
  const seenIds = new Set();
  chat.on('chat', item => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    if (seenIds.size > 2000) seenIds.delete(seenIds.values().next().value);
    const text = item.message.map(m => ('text' in m ? m.text : m.emojiText)).join('').trim();
    if (text) broadcastChat(item.author.name, text);
  });
  async function connect() {
    try {
      const ok = await chat.start();
      if (!ok) { console.error('[chat] stream not found - retrying in 15s'); setTimeout(connect, 15000); }
    } catch (e) {
      console.error('[chat] start failed:', e instanceof Error ? e.message : e, '- retrying in 15s');
      setTimeout(connect, 15000);
    }
  }
  connect();
}
startYouTubeChat();

// ── HTTP server ───────────────────────────────────────────────────────────────
http.createServer((req, res) => {

  // TTS speak endpoint: /speak?t=<text>  (&p=1 priority, &p=2 chat interaction - highest)
  if (req.url.startsWith('/speak')) {
    const params   = new URLSearchParams(req.url.slice(req.url.indexOf('?') + 1));
    const text     = params.get('t') || '';
    const level    = params.has('p') ? (Number(params.get('p')) === 2 ? 2 : 1) : 0;
    if (text) speak(text, level);
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('ok');
    return;
  }

  // Live chat stream (Server-Sent Events)
  if (req.url === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(': connected\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  // Clear queue endpoint: /clear
  if (req.url === '/clear') {
    clearQueue();
    res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
    res.end('ok');
    return;
  }

  // Serve static files from dist/
  const urlPath  = req.url.split('?')[0];
  const relative = urlPath === '/' ? 'index.html' : urlPath.replace(/^\//, '');
  const filePath = path.join(DIST, relative);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(DIST, 'index.html'), (_e, d) => {
        if (_e) { res.writeHead(404); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(d);
      });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });

}).listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log('  ┌──────────────────────────────────────────┐');
  console.log('  │   World Flag Survival  —  TTS Server     │');
  console.log('  ├──────────────────────────────────────────┤');
  console.log('  │  Point OBS Browser Source to:            │');
  console.log(`  │    http://localhost:${PORT}/               │`);
  console.log('  │                                          │');
  console.log('  │  OBS Desktop Audio must be ON.           │');
  console.log('  │  Keep this window open while streaming.  │');
  console.log('  └──────────────────────────────────────────┘');
  console.log('');
});

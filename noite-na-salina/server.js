// Servidor do jogo: entrega os arquivos e repassa as salas online.
// Uso: npm install && npm start   (porta 8080, ou a da variável PORT)
const http = require('http'), fs = require('fs'), path = require('path'), { WebSocketServer } = require('ws');
const ROOT = __dirname, TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' };
const PUB = /^\/(index\.html|style\.css|(data|game|creature|world|sound|scenery|net|ui)\.js|lib\/[\w.-]+|assets\/[\w.-]+)$/, MAX = 8, rooms = new Map(); let n = 0;
const srv = http.createServer((q, r) => { let u = q.url.split('?')[0]; if (u === '/') u = '/index.html'; if (!PUB.test(u)) { r.writeHead(404); return r.end('Nada aqui.'); } fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end('Nada aqui.'); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream', 'cache-control': u.startsWith('/assets') || u.startsWith('/lib') ? 'public, max-age=3600' : 'no-cache' }); r.end(d); }); });
const wss = new WebSocketServer({ noServer: true, maxPayload: 8192 });
srv.on('upgrade', (q, s, h) => { const u = new URL(q.url, 'http://x'), name = (u.searchParams.get('s') || '').toUpperCase(); if (u.pathname !== '/sala' || !/^[A-Z0-9]{3,12}$/.test(name)) return s.destroy(); wss.handleUpgrade(q, s, h, ws => enter(ws, name)); });
function enter(ws, name) {
  let R = rooms.get(name); if (!R) rooms.set(name, R = new Map()); if (R.size >= MAX) { ws.send('{"full":1}'); return ws.close(); } const id = 'p' + (++n) + Math.random().toString(36).slice(2, 7), all = {}; for (const [k, o] of R) all[k] = o.d; R.set(id, { ws, d: {} }); ws.send(JSON.stringify({ you: id, all })); let bud = 90; const fill = setInterval(() => bud = Math.min(90, bud + 45), 1000); ws.alive = true; ws.on('pong', () => ws.alive = true);
  ws.on('message', m => { if (--bud < 0) return; let d; try { d = JSON.parse(m); } catch { return; } if (!d || typeof d !== 'object' || Array.isArray(d)) return; const me = R.get(id); if (!me) return; me.d = d; const out = JSON.stringify({ id, d }); for (const [k, o] of R) if (k !== id && o.ws.readyState === 1 && o.ws.bufferedAmount < 200000) o.ws.send(out); });
  ws.on('error', () => {}); ws.on('close', () => { clearInterval(fill); R.delete(id); if (!R.size) rooms.delete(name); for (const o of R.values()) if (o.ws.readyState === 1) o.ws.send(JSON.stringify({ id, bye: 1 })); });
}
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000);
srv.listen(process.env.PORT || 8080, () => console.log('Noite na Salina em http://localhost:' + srv.address().port));

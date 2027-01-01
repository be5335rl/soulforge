// Simulação: mapa, regras, golpes e bots. Nada aqui depende do DOM.
const T = 44, W = 48, H = 35, R = 12;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), idx = (x, y) => y * W + x, tileOf = e => idx(clamp(e.x / T | 0, 0, W - 1), clamp(e.y / T | 0, 0, H - 1));
const mid = i => ({ x: (i % W + .5) * T, y: ((i / W | 0) + .5) * T });
let G = null;

function makeMap() {
  for (;;) {
    const m = new Uint8Array(W * H); // 0 chão, 1 parede, 2 sal, 3 piso de casa
    for (let x = 0; x < W; x++) m[idx(x, 0)] = m[idx(x, H - 1)] = 1; for (let y = 0; y < H; y++) m[idx(0, y)] = m[idx(W - 1, y)] = 1;
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 5; cx++) {
      const ox = 2 + cx * 9, oy = 2 + cy * 8, k = cx === 2 && (cy === 1 || cy === 2) ? 'pilha' : pick(['casa', 'casa', 'casa', 'pilha', 'muro']);
      if (k === 'casa') {
        const w = 6 + (Math.random() * 2 | 0), h = 5 + (Math.random() * 2 | 0), x0 = ox + (Math.random() * (8 - w) | 0), y0 = oy;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[idx(x0 + x, y0 + y)] = x && y && x < w - 1 && y < h - 1 ? 3 : 1;
        const a = Math.random() < .5, door = (x, y) => m[idx(x0 + x, y0 + y)] = 3, rx = () => 1 + (Math.random() * (w - 2) | 0), ry = () => 1 + (Math.random() * (h - 2) | 0);
        door(rx(), 0); door(rx(), h - 1); a ? door(0, ry()) : door(w - 1, ry());
      } else if (k === 'pilha') for (let i = 0; i < 5; i++) { const x = ox + (Math.random() * 7 | 0), y = oy + (Math.random() * 5 | 0); m[idx(x, y)] = 2; if (Math.random() < .6) m[idx(x + 1, y)] = 2; if (Math.random() < .4) m[idx(x, y + 1)] = 2; }
      else for (let i = 0; i < 3; i++) { const y = oy + i * 2, x = ox + (Math.random() * 3 | 0); for (let j = 0; j < 4; j++) m[idx(x + j, y)] = 1; }
    }
    const gy = 17; for (const y of [gy - 1, gy]) { m[idx(1, y)] = m[idx(2, y)] = m[idx(W - 2, y)] = m[idx(W - 3, y)] = 0; }
    const solid = new Uint8Array(W * H).map((_, i) => m[i] === 1 || m[i] === 2 ? 1 : 0), f = bfs(solid, idx(1, gy));
    let ok = true; const floor = []; for (let i = 0; i < W * H; i++) if (!solid[i]) { if (f[i] > 9e3) { solid[i] = 1; m[i] = 2; } else floor.push(i); }
    if (floor.length < 900) ok = false; if (ok) return { m, solid, floor, gates: [{ x: T * 1.3, y: gy * T }, { x: T * (W - 1.3), y: gy * T }], cache: new Map() };
  }
}
function bfs(solid, s) { const d = new Uint16Array(W * H).fill(9999), q = [s]; d[s] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; for (const o of [1, -1, W, -W]) { const n = c + o; if (n >= 0 && n < W * H && !solid[n] && d[n] === 9999) { d[n] = d[c] + 1; q.push(n); } } } return d; }
function field(i) { const M = G.map; if (M.solid[i]) i = nearFloor(mid(i)); let f = M.cache.get(i); if (!f) M.cache.set(i, f = bfs(M.solid, i)); return f; }
function nearFloor(p) { let b = 0, bd = 1e9; for (const i of G.map.floor) { const d = hyp(mid(i), p); if (d < bd) { bd = d; b = i; } } return b; }
const wall = (x, y) => x < 0 || y < 0 || x >= W * T || y >= H * T || !!G.map.solid[idx(x / T | 0, y / T | 0)];
const hitsWall = (x, y) => wall(x - R, y - R) || wall(x + R, y - R) || wall(x - R, y + R) || wall(x + R, y + R);
function sees(a, b) { const d = hyp(a, b), n = Math.ceil(d / 12); for (let i = 1; i < n; i++) if (wall(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }

function newGame(o) { // {role, killer, surv, diff, auto}
  G = { o, map: makeMap(), t: 0, left: RULES.night, lamps: [], racks: [], traps: [], zones: [], shots: [], clones: [], waves: [], pings: [], bait: null, save: null, dark: 0, open: false, over: null, ev: [], last: false, D: DIFF[o.diff] };
  const spread = (n, dist, pool) => { const r = []; let d = dist; while (r.length < n) { const c = mid(pick(pool)); if (r.every(q => hyp(q, c) > d) && G.map.gates.every(g => hyp(g, c) > 200)) r.push(c); else d -= .4; } return r; };
  const open = G.map.floor.filter(i => [1, -1, W, -W].filter(o => !G.map.solid[i + o]).length >= 3);
  G.lamps = spread(RULES.lamps, 520, open).map(p => ({ ...p, p: 0, lit: false }));
  G.racks = spread(10, 380, open.filter(i => G.lamps.every(l => hyp(l, mid(i)) > 90))).map(p => ({ ...p, used: false }));
  const base = { dir: 0, flip: 1, step: 0, slow: 0, stun: 0, rev: 0, inv: 0, boost: 0, safe: 0, cd: {}, ai: {}, moving: false };
  const ks = mid(nearFloor({ x: W * T / 2, y: H * T / 2 }));
  G.k = { ...base, kind: 'k', id: o.killer, ...ks, cd: { q: 5, e: 6, r: 14, atk: 0 }, ai: {}, wind: 0, phase: 0 };
  const sp = spread(4, 300, open.filter(i => hyp(mid(i), ks) > 620));
  G.s = Object.keys(SURVIVORS).map((id, i) => ({ ...base, kind: 's', id, ...sp[i], hp: 100, st: 'ok', stam: 100, cd: { q: 4 }, ai: {}, bleed: RULES.bleed, calm: 0, fast: 0, help: 0 }));
  G.me = o.auto ? null : o.role === 'k' ? G.k : G.s.find(s => s.id === o.surv); return G;
}
const ev = (n, p, x) => G.ev.push({ n, p, x });
const ping = (p, l, t = 2.5) => G.pings.push({ x: p.x, y: p.y, t, l });
const alive = () => G.s.filter(s => s.st === 'ok' || s.st === 'down'), up = () => G.s.filter(s => s.st === 'ok');

function move(e, vx, vy, dt) {
  const nx = clamp(e.x + vx * dt, T + R, W * T - T - R), ny = clamp(e.y + vy * dt, T + R, H * T - T - R);
  if (e.phase > 0) { e.x = nx; e.y = ny; return true; }
  let ok = true; if (!hitsWall(nx, e.y)) e.x = nx; else ok = false; if (!hitsWall(e.x, ny)) e.y = ny; else ok = false; return ok;
}
function unstick(e) { if (hitsWall(e.x, e.y)) Object.assign(e, mid(nearFloor(e))); }
function aim(e, foes, range) { let a = e.dir, b = range; for (const f of foes) { const d = hyp(e, f), g = Math.atan2(f.y - e.y, f.x - e.x), q = Math.abs(Math.atan2(Math.sin(g - e.dir), Math.cos(g - e.dir))); if (d < b && q < 1.1 && sees(e, f)) { a = g; b = d; } } return a; }
function hurt(s, n = RULES.damage) {
  if (s.st === 'down') { s.st = 'dead'; ev('dead', s, s); return true; }
  if (s.st !== 'ok' || s.safe > 0) return false;
  s.hp -= n; s.safe = 1.1; s.boost = 1.7; s.calm = 0; ev('hit', s, s);
  if (s.hp <= 0) { s.hp = 0; s.st = 'down'; s.bleed = RULES.bleed; s.help = 0; s.safe = 1.5; ev('down', s, s); } return true;
}
const land = k => { k.slow = Math.max(k.slow, 1.5); };

// ---- golpes ----
function cast(k, key) {
  if (k.cd[key] > 0 || k.stun > 0 || k.phase > 0 || k.leap || k.wind > 0 || k.dash) return false;
  const mv = KILLERS[k.id].moves.find(m => m.k === key), foes = up(), set = (c = mv.cd) => k.cd[key] = c * (k === G.me ? 1 : G.D.cd); let a = aim(k, foes, 420); k.dir = a;
  const dir = { x: Math.cos(a), y: Math.sin(a) };
  switch (k.id + key) {
    case 'inquilinoq': k.dash = { ...dir, t: .5, hit: 0 }; break;
    case 'inquilinoe': k.phase = 2.5; break;
    case 'inquilinor': G.dark = 7; break;
    case 'garcaq': k.wind = .55; k.long = { ...dir }; break;
    case 'garcae': { const c = G.map.floor.map(mid).filter(p => hyp(p, k) > 200 && hyp(p, k) < 520); G.bait = { ...pick(c.length ? c : [k]), t: 8, seed: Math.random(), who: pick(G.s) }; break; }
    case 'garcar': G.waves.push({ x: k.x, y: k.y, r: 0, done: new Set() }); for (const s of alive()) s.rev = 5; break;
    case 'sapoq': G.shots.push({ type: 'tongue', x: k.x, y: k.y, ...vel(dir, 620), t: .5 }); break;
    case 'sapoe': G.traps.push({ x: k.x, y: k.y }); if (G.traps.length > 4) G.traps.shift(); break;
    case 'sapor': { let d = 290; const f = foes.filter(s => hyp(s, k) < 380).sort((p, q) => hyp(p, k) - hyp(q, k))[0]; if (f && k !== G.me) { dir.x = (f.x - k.x) / hyp(f, k); dir.y = (f.y - k.y) / hyp(f, k); d = hyp(f, k) - 20; } const p = mid(nearFloor({ x: k.x + dir.x * d, y: k.y + dir.y * d })); k.leap = { x0: k.x, y0: k.y, x1: p.x, y1: p.y, t: 0 }; break; }
    case 'banidoq': G.shots.push({ type: 'stamp', x: k.x, y: k.y, ...vel(dir, 400), t: .95 }); break;
    case 'banidoe': G.zones.push({ x: k.x + dir.x * 100, y: k.y + dir.y * 100, t: 8 }); if (G.zones.length > 2) G.zones.shift(); break;
    case 'banidor': k.rage = 7; for (const s of alive()) s.rev = 4; break;
    case 'reiq': G.shots.push({ type: 'cube', x: k.x, y: k.y, ...vel(dir, 330), t: 1.7 }); break;
    case 'reie': if (!G.save) { G.save = { x: k.x, y: k.y }; ev('cast', k, 'Ponto salvo marcado'); k.cd.e = 1.5; return true; } k.x = G.save.x; k.y = G.save.y; G.save = null; break;
    case 'reir': for (let i = 0; i < 3; i++) G.clones.push({ x: k.x, y: k.y, t: 9, ai: {}, step: 0, flip: 1, to: foes[i % Math.max(1, foes.length)] }); break;
  }
  set(); ev('cast', k, mv.name); return true;
}
const vel = (d, v) => ({ vx: d.x * v, vy: d.y * v });
function skill(s) {
  if (s.cd.q > 0 || s.st !== 'ok' || s.stun > 0) return false;
  if (s.id === 'iara') { const l = up().filter(o => hyp(o, s) < 120 && o.hp < 100); if (!l.length) return false; for (const o of l) o.hp = Math.min(100, o.hp + 50); }
  if (s.id === 'tonho') s.fast = 7;
  if (s.id === 'bia') s.dash = { x: Math.cos(s.dir), y: Math.sin(s.dir), t: .42 };
  if (s.id === 'celso') { const k = G.k, d = hyp(s, k), a = Math.atan2(k.y - s.y, k.x - s.x), q = Math.abs(Math.atan2(Math.sin(a - s.dir), Math.cos(a - s.dir))); s.beam = .5; if (d < 240 && (q < 1 || s !== G.me) && sees(s, k) && !k.phase) { s.dir = a; stun(k, 2.2); } }
  s.cd.q = SURVIVORS[s.id].cd; ev('skill', s, SURVIVORS[s.id].ab); return true;
}
function stun(k, t) { k.stun = t; k.wind = 0; k.long = null; k.dash = null; ev('stun', k); }

// ---- passo ----
const near = (s, l, d) => l.filter(o => hyp(o, s) < d).sort((a, b) => hyp(a, s) - hyp(b, s))[0];
function context(s) { // o que E faz agora
  const d = near(s, G.s.filter(o => o !== s && o.st === 'down'), 52); if (d) return { t: 'help', o: d };
  const r = near(s, G.racks.filter(r => !r.used), 56), l = near(s, G.lamps.filter(l => !l.lit), 54);
  if (r && (!l || hyp(s, G.k) < 130)) return { t: 'rack', o: r }; if (l && !G.open) return { t: 'lamp', o: l }; return null;
}
function step(dt, input) {
  if (G.over) return; G.t += dt; G.left -= dt; G.dark = Math.max(0, G.dark - dt);
  const k = G.k;
  for (const e of [k, ...G.s]) { for (const f of ['slow', 'stun', 'rev', 'inv', 'boost', 'safe', 'fast', 'beam', 'ink', 'rage']) if (e[f] > 0) e[f] -= dt; for (const c in e.cd) if (e.cd[c] > 0) e.cd[c] -= dt; }
  for (const l of G.lamps) l.by = 0;
  for (const s of G.s) survivorStep(s, s === G.me ? input : s.st === 'ok' ? survivorBrain(s, dt) : {}, dt);
  killerStep(k, k === G.me ? input : killerBrain(k, dt), dt);
  for (const l of G.lamps) if (!l.lit && l.by) { l.p += l.by * dt / RULES.repair; if (l.p >= 1) { l.p = 1; l.lit = true; ping(l, 'Lampião aceso', 4); ev('lamp', l, G.lamps.filter(x => x.lit).length); if (G.lamps.filter(x => x.lit).length >= RULES.need && !G.open) { G.open = true; ev('open'); } } }
  for (const p of G.shots) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.type !== 'cube' && wall(p.x, p.y)) p.t = 0; const s = up().find(s => hyp(s, p) < 26 && s.safe <= 0); if (s && p.t > 0) { p.t = 0; if (p.type === 'tongue') { s.pull = .45; s.rev = 2; ev('grab', s, s); } else if (p.type === 'stamp') { s.ink = 6; s.rev = 6; s.slow = .8; ev('ink', s, s); } else { s.inv = 4; s.slow = 1.6; s.rev = 4; ev('glitch', s, s); } } }
  G.shots = G.shots.filter(p => p.t > 0);
  G.traps = G.traps.filter(t => { const s = up().find(s => hyp(s, t) < 24); if (s) { s.stun = 1.7; s.rev = 4; ping(t, 'Caixa-surpresa', 3); ev('trap', s, s); } return !s; });
  for (const c of G.clones) { c.t -= dt; if (!c.to || c.to.st !== 'ok') c.to = pick(up()); if (!c.to) continue; const v = route(c, c.to); c.flip = v.x < 0 ? -1 : 1; move(c, v.x * 118, v.y * 118, dt); const s = up().find(s => hyp(s, c) < 26); if (s) { c.t = 0; s.slow = 2; s.inv = 2; s.rev = 4; ev('glitch', s, s); } } G.clones = G.clones.filter(c => c.t > 0);
  for (const w of G.waves) { w.r += 430 * dt; for (const s of up()) if (w.r < 360 && !w.done.has(s) && hyp(s, w) < w.r) { w.done.add(s); s.slow = 2.6; } } G.waves = G.waves.filter(w => w.r < 560);
  for (const z of G.zones) { z.t -= dt; for (const s of up()) if (hyp(s, z) < 95) s.slow = Math.max(s.slow, .2); } G.zones = G.zones.filter(z => z.t > 0);
  if (G.bait && (G.bait.t -= dt) <= 0) G.bait = null;
  G.pings = G.pings.filter(p => (p.t -= dt) > 0);
  const a = alive(); if (a.length === 1 && !G.last && a[0].st === 'ok') { G.last = true; G.left = Math.min(G.left, 75); a[0].stam = 100; a[0].hp = Math.max(50, a[0].hp); ev('last', null, a[0]); }
  if (!a.length || !up().length) finish('k'); else if (G.left <= 0) finish('dawn'); else if (G.me && G.me.kind === 's' && (G.me.st === 'dead' || G.me.st === 'out')) finish(G.me.st);
}
function finish(why) { if (why === 'k') for (const s of G.s) if (s.st === 'down') s.st = 'dead'; if (why === 'dawn') for (const s of G.s) if (s.st === 'ok' || s.st === 'down') s.st = 'out'; G.over = why; G.dead = G.s.filter(s => s.st === 'dead').length; }

function survivorStep(s, i, dt) {
  s.act = null; s.moving = false; if (s.st === 'dead' || s.st === 'out') return;
  if (s.st === 'down') { const h = G.s.find(o => o.act && o.act.o === s); if (!h) s.bleed -= dt; if (s.bleed <= 0) { s.st = 'dead'; ev('dead', s, s); return; } const n = Math.hypot(i.x || 0, i.y || 0); if (n > .1) move(s, i.x / n * 20, i.y / n * 20, dt); return; }
  if (s.ink > 0) { s.hp = Math.max(5, s.hp - 4 * dt); s.calm = 0; } s.calm += dt; if (hyp(s, G.k) < 260) s.calm = Math.min(s.calm, 3); if (s.calm > 9) s.hp = Math.min(100, s.hp + 2 * dt);
  if (s.pull > 0) { s.pull -= dt; const d = hyp(s, G.k); if (d > 42) move(s, (G.k.x - s.x) / d * 520, (G.k.y - s.y) / d * 520, dt); if (s.pull <= 0) s.slow = .5; return; }
  if (s.dash) { move(s, s.dash.x * 430, s.dash.y * 430, dt); if ((s.dash.t -= dt) <= 0) s.dash = null; return; }
  if (s.stun > 0) return; if (i.q) skill(s);
  const ctx = context(s); let n = Math.hypot(i.x, i.y);
  if (i.use && ctx) {
    if (ctx.t === 'rack') { if (!s.held) { ctx.o.used = true; ping(ctx.o, 'Estrondo', 3); ev('rack', ctx.o); if (hyp(ctx.o, G.k) < 98 && !G.k.phase && !G.k.leap) stun(G.k, 2.6); } }
    else { n = 0; s.act = ctx; s.dir = Math.atan2(ctx.o.y - s.y, ctx.o.x - s.x);
      if (ctx.t === 'lamp') ctx.o.by += s.fast > 0 ? 2 : 1;
      else { ctx.o.help += dt / 3; if (ctx.o.help >= 1) { Object.assign(ctx.o, { st: 'ok', hp: 50, safe: 2, boost: 2, help: 0 }); ev('saved', ctx.o, ctx.o); } } }
  } s.held = i.use;
  const run = i.run && s.stam > 0 && n > .1 && !s.tired; s.stam = clamp(s.stam + (run ? -21 : n > .1 ? 11 : 19) * dt, 0, 100); if (s.stam <= 0) s.tired = true; if (s.stam > 25) s.tired = false;
  if (n > .1) { let x = i.x / n, y = i.y / n; if (s.inv > 0 && s === G.me) { x = -x; y = -y; } s.dir = Math.atan2(y, x); if (Math.abs(x) > .2) s.flip = Math.sign(x);
    let v = (run ? RULES.run : RULES.walk) * (G.last ? 1.06 : 1); if (s.boost > 0) v = 198; if (s.slow > 0) v *= .6; if (s.inv > 0 && s !== G.me) v *= .8; move(s, x * v, y * v, dt); s.moving = true; s.step += v * dt * .09; if (run && (s.noise = (s.noise || 0) + dt) > 1.6) { s.noise = 0; if (hyp(s, G.k) < 620) ping(s, 'Passos', 1.8); } }
  if (G.open && G.map.gates.some(g => hyp(g, s) < 50)) { s.st = 'out'; ev('out', s, s); }
}
function killerStep(k, i, dt) {
  const K = KILLERS[k.id]; k.moving = false; if (k.swing > 0) k.swing -= dt;
  if (k.leap) { const l = k.leap; l.t += dt / .75; const u = Math.min(1, l.t); k.x = l.x0 + (l.x1 - l.x0) * u; k.y = l.y0 + (l.y1 - l.y0) * u; if (u >= 1) { k.leap = null; ev('slam', k); for (const s of up()) if (hyp(s, k) < 95) { s.slow = 1.6; s.stun = .5; } } return; }
  if (k.stun > 0) return;
  if (k.phase > 0 && (k.phase -= dt) <= 0) { k.phase = 0; unstick(k); }
  if (k.dash) { const d = k.dash, ok = move(k, d.x * 470, d.y * 470, dt); const s = up().find(s => hyp(s, k) < 36); if (s && hurt(s)) { k.dash = null; land(k); return; } if ((d.t -= dt) <= 0 || !ok) { k.dash = null; k.slow = .7; } return; }
  if (k.wind > 0) { if ((k.wind -= dt) <= 0) { k.swing = .25; ev('swing', k);
      if (k.long) { const d = k.long; k.long = null; k.beak = { ...d, t: .3 }; const s = alive().find(s => { const px = s.x - k.x, py = s.y - k.y, f = px * d.x + py * d.y; return f > 0 && f < 235 && Math.abs(px * d.y - py * d.x) < 26 && sees(k, s) && s.st === 'ok'; }); if (s) hurt(s); k.slow = 1; }
      else { const s = alive().filter(s => hyp(s, k) < K.reach + 8).filter(s => { const a = Math.atan2(s.y - k.y, s.x - k.x) - k.dir; return hyp(s, k) < 26 || Math.cos(a) > .1; }).sort((a, b) => (a.st === 'down') - (b.st === 'down') || hyp(a, k) - hyp(b, k))[0]; if (s && hurt(s)) land(k); } } if (k.long) return; }
  if (k.beak && (k.beak.t -= dt) <= 0) k.beak = null;
  for (const c of ['q', 'e', 'r']) if (i[c]) cast(k, c);
  if (i.atk && k.cd.atk <= 0 && !k.phase && !k.dash && !k.leap && !k.long) { k.cd.atk = k.rage > 0 ? .95 : 1.5; k.wind = .16; k.dir = aim(k, alive(), 90); }
  const n = Math.hypot(i.x, i.y); if (n > .1 && !k.long) { const x = i.x / n, y = i.y / n; if (!(k.wind > 0)) k.dir = Math.atan2(y, x); if (Math.abs(x) > .2) k.flip = Math.sign(x); let v = K.speed * (k === G.me ? 1 : G.D.k * KILLERS[k.id].bot); if (G.dark > 0 && k.id === 'inquilino' || k.rage > 0) v *= 1.12; if (k.phase) v *= 1.3; if (k.slow > 0) v *= .42; move(k, x * v, y * v, dt); k.moving = true; k.step += v * dt * .07; }
}

// ---- bots ----
function route(e, to) { // direção para o próximo ladrilho
  const ti = tileOf(to), ei = tileOf(e); if (ei === ti || hyp(e, to) < T * .9 && sees(e, to)) { const d = hyp(e, to) || 1; return d < 4 ? { x: 0, y: 0 } : { x: (to.x - e.x) / d, y: (to.y - e.y) / d }; }
  const f = field(ti), S = G.map.solid; let b = ei, bd = f[ei]; for (const [o, p, q] of [[1], [-1], [W], [-W], [W + 1, W, 1], [W - 1, W, -1], [1 - W, -W, 1], [-1 - W, -W, -1]]) { const n = ei + o; if (S[n] || p && (S[ei + p] || S[ei + q])) continue; if (f[n] < bd) { bd = f[n]; b = n; } }
  const m = mid(b), d = hyp(e, m) || 1; return { x: (m.x - e.x) / d, y: (m.y - e.y) / d };
}
function survivorBrain(s, dt) {
  const k = G.k, A = s.ai, d = hyp(s, k), vis = d < 400 && sees(s, k), inp = { x: 0, y: 0 }; A.t = (A.t || 0) - dt; A.seen = vis ? 1.6 : Math.max(0, (A.seen || 0) - dt);
  const danger = !k.phase && A.seen > 0 && d < 330 || d < 150 && !(k.stun > 0);
  if (s.id === 'iara' && up().some(o => o.hp <= 50 && hyp(o, s) < 115)) inp.q = true;
  if (danger) {
    const r = near(s, G.racks.filter(r => !r.used), 54); if (r && hyp(r, k) < 90) { inp.use = !s.held; }
    if (s.id === 'celso' && d < 170 && vis || s.id === 'bia' && d < 120) inp.q = true;
    if (!A.flee || A.t <= 0 || hyp(s, A.flee) < 40) { const fk = field(tileOf(k)), fs = field(tileOf(s)); let bs = -1e9; for (let i = 0; i < 26; i++) { const c = pick(G.map.floor); let v = Math.min(fk[c], 30) - fs[c] * .55 - (fs[c] >= fk[c] ? 60 : 0); if (v > bs) { bs = v; A.flee = mid(c); } } for (const r of G.racks) if (!r.used) { const c = tileOf(r), v = fk[c] * .5 - fs[c] * .55 + 11 - (fs[c] >= fk[c] ? 60 : 0); if (v > bs && hyp(s, r) > 50) { bs = v; A.flee = r; } } if (G.open) for (const g of G.map.gates) { const c = tileOf(g); if (fs[c] < fk[c]) A.flee = g; } A.t = 1.1; }
    Object.assign(inp, route(s, A.flee)); inp.run = d < 250; return inp;
  }
  A.flee = null; const down = G.s.filter(o => o.st === 'down' && hyp(o, k) > 190).sort((a, b) => hyp(a, s) - hyp(b, s))[0];
  if (G.bait && !down && G.bait.seed * 97 % 1 * 4 > Object.keys(SURVIVORS).indexOf(s.id) && hyp(G.bait, s) > 30) return Object.assign(inp, route(s, G.bait));
  let goal; if (down && up().filter(o => o !== s && o !== G.me && o.ai.goal === down).length === 0) goal = down; else if (G.open) goal = [...G.map.gates].sort((a, b) => field(tileOf(a))[tileOf(s)] - field(tileOf(b))[tileOf(s)])[0];
  else { const sc = l => field(tileOf(l))[tileOf(s)] - l.p * 14 + up().filter(o => o !== s && (o.ai.goal === l || o === G.me && hyp(o, l) < 60)).length * 12 + (hyp(l, k) < 300 ? 25 : 0) - (A.goal === l ? 5 : 0); goal = G.lamps.filter(l => !l.lit).sort((a, b) => sc(a) - sc(b))[0]; }
  A.goal = goal; if (!goal) return inp; if (hyp(s, goal) < 40 && !G.map.gates.includes(goal)) { inp.use = true; if (s.id === 'tonho' && goal.p !== undefined) inp.q = true; return inp; }
  Object.assign(inp, route(s, goal)); inp.run = (G.open || goal === down) && s.stam > 45; return inp;
}
function killerBrain(k, dt) {
  const A = k.ai, inp = { x: 0, y: 0 }, vis = up().filter(s => s.rev > 0 || hyp(s, k) < (G.dark ? 300 : 430) && sees(k, s)).sort((a, b) => hyp(a, k) + a.hp * .6 - hyp(b, k) - b.hp * .6);
  let s = vis[0]; if (A.cur && vis.includes(A.cur) && hyp(A.cur, k) < hyp(s, k) + 90) s = A.cur; A.cur = s; A.mem = s ? 3.5 : (A.mem || 0) - dt; if (s) A.last = { x: s.x, y: s.y }; A.cdn = (A.cdn || 0) - dt;
  const d = s ? hyp(s, k) : 999, los = s && sees(k, s), use = c => { if (k.cd[c] <= 0 && A.cdn <= 0) { inp[c] = true; A.cdn = 2.2; if (s) k.dir = Math.atan2(s.y - k.y, s.x - k.x); } };
  if (k.id === 'inquilino') { if (los && d < 190 && d > 70) use('q'); if (!s && A.mem > 0 && A.last && hyp(A.last, k) < 320) use('e'); if (s && d < 300) use('r'); }
  if (k.id === 'garca') { if (los && d < 200 && d > 60) use('q'); if (!s) { use('r'); use('e'); } }
  if (k.id === 'sapo') { if (los && d < 260 && d > 80) use('q'); if (s && d < 360 && d > 130) use('r'); if (!s && (G.lamps.some(l => !l.lit && hyp(l, k) < 70) || Math.random() < dt * .04)) use('e'); }
  if (k.id === 'rei') { if (s && d < 340 && d > 70) use('q'); if (s && d < 420) use('r'); if (!G.save && G.lamps.some(l => !l.lit && hyp(l, k) < 90)) use('e'); else if (G.save && !s && up().some(x => hyp(x, G.save) < 280)) use('e'); }
  if (k.id === 'banido') { if (los && d < 300 && d > 70) use('q'); if (los && d < 230) use('e'); if (s && d < 320) use('r'); }
  const dn = G.s.filter(x => x.st === 'down').sort((a, b) => hyp(a, k) - hyp(b, k))[0];
  let to; if (s && (d < 230 || !dn)) to = s; else if (dn && (hyp(dn, k) < 420)) { to = dn; } else if (s) to = s; else if (A.mem > 0 && A.last && hyp(A.last, k) > 20) to = A.last;
  if (to === s && s && d < KILLERS[k.id].reach || to === dn && dn && hyp(dn, k) < 36) inp.atk = true;
  if (!to) { const p = G.pings.filter(p => hyp(p, k) < 800).pop(); if (p) A.pat = { x: p.x, y: p.y }; if (!A.pat || hyp(A.pat, k) < 50) { const l = G.open ? G.map.gates : G.lamps.filter(l => !l.lit); const c = pick(l.length ? l : G.lamps); A.pat = { x: c.x, y: c.y }; } to = A.pat; }
  return Object.assign(inp, route(k, to));
}

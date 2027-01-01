// Simulação: mapa, regras, golpes e bots. Sem DOM: roda igual no anfitrião online e nos testes.
const T = 44, W = 48, H = 35, R = 12; let RNG = Math.random;
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = (a = 1, b = 0) => b + RNG() * (a - b), pick = a => a[RNG() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), idx = (x, y) => y * W + x, tileOf = e => idx(clamp(e.x / T | 0, 0, W - 1), clamp(e.y / T | 0, 0, H - 1));
const mid = i => ({ x: (i % W + .5) * T, y: ((i / W | 0) + .5) * T }), adiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
let G = null;

function makeMap(theme = 'salina') {
  const TH = MAPS[theme];
  for (;;) {
    const m = new Uint8Array(W * H), houses = []; // 0 chão, 1 parede, 2 monte, 3 piso de casa, 4 árvore, 5 milho (anda, mas tapa a vista), 6 marco central
    for (let x = 0; x < W; x++) m[idx(x, 0)] = m[idx(x, H - 1)] = 1; for (let y = 0; y < H; y++) m[idx(0, y)] = m[idx(W - 1, y)] = 1;
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 5; cx++) {
      const ox = 2 + cx * 9, oy = 2 + cy * 8, k = cx === 2 && cy === 1 ? 'marco' : cx === 2 && cy === 2 ? 'pilha' : pick(TH.cells);
      if (k === 'marco') { for (let y = 1; y < 4; y++) for (let x = 2; x < 5; x++) m[idx(ox + x, oy + y)] = 6; continue; }
      if (k === 'milho') { const c = RNG() * 7 | 0, r = RNG() * 6 | 0; for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) if (x !== c && y !== r) m[idx(ox + x, oy + y)] = 5; for (let i = 0; i < 3; i++) m[idx(ox + (RNG() * 7 | 0), oy + (RNG() * 6 | 0))] = 0; continue; }
      if (k === 'casa') {
        const w = 6 + (RNG() * 2 | 0), h = 5 + (RNG() * 2 | 0), x0 = ox + (RNG() * (8 - w) | 0), y0 = oy, doors = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[idx(x0 + x, y0 + y)] = x && y && x < w - 1 && y < h - 1 ? 3 : 1;
        const a = RNG() < .5, door = (x, y) => { m[idx(x0 + x, y0 + y)] = 3; doors.push([x0 + x, y0 + y]); }, rx = () => 1 + (RNG() * (w - 2) | 0), ry = () => 1 + (RNG() * (h - 2) | 0);
        door(rx(), 0); door(rx(), h - 1); a ? door(0, ry()) : door(w - 1, ry()); houses.push({ x: x0, y: y0, w, h, doors });
      } else if (k === 'muro') for (let i = 0; i < 3; i++) { const y = oy + i * 2, x = ox + (RNG() * 3 | 0); for (let j = 0; j < 4; j++) m[idx(x + j, y)] = 1; }
      else for (let i = 0; i < 6; i++) { const x = ox + (RNG() * 7 | 0), y = oy + (RNG() * 5 | 0), tr = k === 'mata' || RNG() < .2; m[idx(x, y)] = tr ? 4 : 2; if (!tr && RNG() < .6) m[idx(x + 1, y)] = 2; if (!tr && RNG() < .4) m[idx(x, y + 1)] = 2; }
    }
    const gy = 17; for (const y of [gy - 1, gy]) m[idx(1, y)] = m[idx(2, y)] = m[idx(W - 2, y)] = m[idx(W - 3, y)] = 0;
    const solid = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) solid[i] = m[i] && m[i] !== 3 && m[i] !== 5 ? 1 : 0; const f = bfs(solid, idx(1, gy)), floor = [];
    for (let i = 0; i < W * H; i++) if (!solid[i]) { if (f[i] > 9e3) { solid[i] = 1; m[i] = 2; } else floor.push(i); }
    if (floor.length > 860 && houses.length >= TH.houses && houses.length < 12) return { theme, m, solid, floor, houses, gates: [{ x: T * 1.3, y: gy * T }, { x: T * (W - 1.3), y: gy * T }], cache: new Map() };
  }
}
function bfs(solid, s) { const d = new Uint16Array(W * H).fill(9999), q = [s]; d[s] = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; for (const o of [1, -1, W, -W]) { const n = c + o; if (n >= 0 && n < W * H && !solid[n] && d[n] === 9999) { d[n] = d[c] + 1; q.push(n); } } } return d; }
function field(i) { const M = G.map; if (M.solid[i]) i = nearFloor(mid(i)); let f = M.cache.get(i); if (!f) M.cache.set(i, f = bfs(M.solid, i)); return f; }
function nearFloor(p) { let b = 0, bd = 1e9; for (const i of G.map.floor) { const d = hyp(mid(i), p); if (d < bd) { bd = d; b = i; } } return b; }
const wall = (x, y) => x < 0 || y < 0 || x >= W * T || y >= H * T || !!G.map.solid[idx(x / T | 0, y / T | 0)], inside = p => G.map.m[tileOf(p)] === 3;
const hitsWall = (x, y) => wall(x - R, y - R) || wall(x + R, y - R) || wall(x - R, y + R) || wall(x + R, y + R);
const inCrop = p => G.map.m[tileOf(p)] === 5;
// parede tapa sempre; milho tapa aos poucos, e mais depressa para quem está agachado
function sees(a, b) { const d = hyp(a, b), n = Math.ceil(d / 12), crop = G.map.theme === 'roca', lim = a.crouch || b.crouch ? 3 : 7; let c = 0; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (wall(x, y)) return false; if (crop && G.map.m[idx(x / T | 0, y / T | 0)] === 5 && ++c > lim) return false; } return true; }
const sun = () => G.o.hour === 'tarde' ? clamp(1.05 - G.t / 190, 0, 1) : 0; // 1 = sol, 0 = noite fechada

// o: {seed, killer, map, hour, diff, humans: {k: bool, s: {id: bool}}, me: 'k' | id | null, multi}
function newGame(o) {
  RNG = seeded(o.seed); G = { o, map: makeMap(MAPS[o.map] ? o.map : 'salina'), t: 0, left: RULES.night, lamps: [], racks: [], closets: [], traps: [], zones: [], shots: [], waves: [], pings: [], bait: null, save: null, dark: 0, freeze: 0, open: false, over: null, ev: [], seq: 0, last: false, D: DIFF[o.diff] };
  const spread = (n, dist, pool) => { const r = []; let d = dist; while (r.length < n) { const c = mid(pick(pool)); if (r.every(q => hyp(q, c) > d) && G.map.gates.every(g => hyp(g, c) > 200)) r.push(c); else d -= .4; } return r; };
  const S = G.map.solid, open = G.map.floor.filter(i => [1, -1, W, -W].filter(o => !S[i + o]).length >= 3);
  // armários: dentro das casas, encostados na parede e longe das portas
  for (const h of G.map.houses) { const c = []; for (let y = 1; y < h.h - 1; y++) for (let x = 1; x < h.w - 1; x++) { const X = h.x + x, Y = h.y + y; if (h.doors.some(d => Math.abs(d[0] - X) + Math.abs(d[1] - Y) < 2)) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G.map.m[idx(X - dx, Y - dy)] === 1) c.push({ ...mid(idx(X, Y)), a: Math.atan2(dy, dx) }); } if (c.length) { const q = pick(c); q.x -= Math.cos(q.a) * 9; q.y -= Math.sin(q.a) * 9; G.closets.push(q); } }
  const free = open.filter(i => G.closets.every(c => hyp(c, mid(i)) > 75));
  G.lamps = spread(RULES.lamps, 520, free).map(p => ({ ...p, p: 0, lit: false, seal: 0 })); G.racks = spread(10, 380, free.filter(i => G.lamps.every(l => hyp(l, mid(i)) > 90))).map(p => ({ ...p, used: false }));
  G.items = spread(RULES.items, 420, free.filter(i => G.lamps.every(l => hyp(l, mid(i)) > 60) && G.racks.every(l => hyp(l, mid(i)) > 60))).map((p, i) => ({ ...p, k: ['sal', 'rojao', 'remedio'][i % 3], used: false }));
  const base = { dir: 0, step: 0, slow: 0, stun: 0, rev: 0, inv: 0, boost: 0, safe: 0, blind: 0, sono: 0, moving: false, run: false }, ks = mid(nearFloor({ x: W * T / 2, y: H * T / 2 })), hu = o.humans || { s: {} };
  G.k = { ...base, kind: 'k', id: o.killer, ...ks, human: !!hu.k, cd: { q: 5, e: 6, r: 14, atk: 0 }, ai: {}, wind: 0, phase: 0, swing: 0 };
  const sp = spread(4, 300, open.filter(i => hyp(mid(i), ks) > 620));
  G.s = Object.keys(SURVIVORS).map((id, i) => ({ ...base, kind: 's', id, ...sp[i], human: !!hu.s[id], hp: 100, st: 'ok', stam: 100, cd: { q: 4 }, ai: {}, bleed: RULES.bleed, calm: 0, fast: 0, help: 0, hid: -1, air: RULES.hide, light: true, item: null, ck: 0, cm: 0 }));
  G.me = o.me === 'k' ? G.k : G.s.find(s => s.id === o.me) || null; RNG = Math.random; return G;
}
const ev = (n, p, x) => G.ev.push({ i: ++G.seq, n, x: x === undefined ? 0 : x, px: p ? Math.round(p.x) : 0, py: p ? Math.round(p.y) : 0, t: G.t });
const ping = (p, l, t = 2.5) => G.pings.push({ x: p.x, y: p.y, t, l });
const alive = () => G.s.filter(s => s.st === 'ok' || s.st === 'down'), up = () => G.s.filter(s => s.st === 'ok'), out = () => up().filter(s => s.hid < 0);

function move(e, vx, vy, dt) {
  const nx = clamp(e.x + vx * dt, T + R, W * T - T - R), ny = clamp(e.y + vy * dt, T + R, H * T - T - R);
  if (e.phase > 0) { e.x = nx; e.y = ny; return true; }
  let ok = true; if (!hitsWall(nx, e.y)) e.x = nx; else ok = false; if (!hitsWall(e.x, ny)) e.y = ny; else ok = false; return ok;
}
function unstick(e) { if (hitsWall(e.x, e.y)) Object.assign(e, mid(nearFloor(e))); }
function aim(e, foes, range, cone = .5) { let a = e.dir, b = range; for (const f of foes) { const d = hyp(e, f), g = Math.atan2(f.y - e.y, f.x - e.x); if (d < b && adiff(g, e.dir) < (d < 60 ? 1 : cone) && sees(e, f)) { a = g; b = d; } } return a; }
function hurt(s, n = RULES.damage) {
  if (s.st === 'down') { s.st = 'dead'; ev('dead', s, s.id); return true; }
  if (s.st !== 'ok' || s.safe > 0) return false;
  s.hp -= n; s.safe = 1.1; s.boost = 1.8; s.calm = 0; s.hid = -1; ev('hit', s, s.id);
  if (s.hp <= 0) { s.hp = 0; s.st = 'down'; s.bleed = RULES.bleed; s.help = 0; s.safe = 1.5; ev('down', s, s.id); } return true;
}
const land = k => { k.slow = Math.max(k.slow, 1.5); };

// ---- golpes ----
function cast(k, key) {
  if (key === 'e' && k.id === 'inquilino' && k.phase > .3) { k.phase = .01; return true; }
  if (k.cd[key] > 0 || k.stun > 0 || k.phase > 0 || k.leap || k.wind > 0 || k.dash) return false;
  const mv = KILLERS[k.id].moves.find(m => m.k === key), foes = out(), a = aim(k, foes, 420), dir = { x: Math.cos(a), y: Math.sin(a) }; if (key === 'q') k.dir = a;
  let c = mv.cd * (k.human ? 1 : G.D.cd);
  switch (k.id + key) {
    case 'inquilinoq': k.dash = { ...dir, t: .55 }; break;
    case 'inquilinoe': k.phase = 4; break;
    case 'inquilinor': G.dark = 8; break;
    case 'garcaq': k.wind = .55; k.long = { ...dir }; break;
    case 'garcae': { const l = G.map.floor.map(mid).filter(p => hyp(p, k) > 200 && hyp(p, k) < 520); G.bait = { ...pick(l.length ? l : [k]), t: 9, seed: Math.random(), who: pick(G.s).id }; ev('voice', G.bait, G.bait.who); break; }
    case 'garcar': G.waves.push({ x: k.x, y: k.y, r: 0, done: [] }); k.scr = 1.1; for (const s of alive()) s.rev = 5; break;
    case 'sapoq': k.scr = .4; G.shots.push({ type: 'tongue', x: k.x, y: k.y, vx: dir.x * 640, vy: dir.y * 640, t: .5 }); break;
    case 'sapoe': G.traps.push({ x: k.x, y: k.y }); if (G.traps.length > 4) G.traps.shift(); break;
    case 'sapor': { let d = 290; const f = foes.filter(s => hyp(s, k) < 380 && (!k.human || adiff(Math.atan2(s.y - k.y, s.x - k.x), k.dir) < .35)).sort((p, q) => hyp(p, k) - hyp(q, k))[0]; if (f) { d = hyp(f, k); dir.x = (f.x - k.x) / d; dir.y = (f.y - k.y) / d; } const p = mid(nearFloor({ x: k.x + dir.x * d, y: k.y + dir.y * d })); k.leap = { x0: k.x, y0: k.y, x1: p.x, y1: p.y, t: 0 }; break; }
    case 'reiq': k.scr = .4; G.shots.push({ type: 'cube', x: k.x, y: k.y, vx: dir.x * 340, vy: dir.y * 340, t: 1.7 }); break;
    case 'reie': if (!G.save) { G.save = { x: k.x, y: k.y }; c = 1.5; } else { ev('glitchout', k); k.x = G.save.x; k.y = G.save.y; G.save = null; ev('glitchin', k); for (const s of foes) if (hyp(s, k) < 120) { s.blind = 2; s.slow = 1.2; } } break;
    case 'reir': G.freeze = 3.3; k.scr = .9; break; // 0,8 s de aviso e 2,5 s valendo
    case 'sonecaq': k.scr = .75; k.sing = .9; for (const s of foes) { const d = hyp(s, k); if (d < 320 && (d < 50 || adiff(Math.atan2(s.y - k.y, s.x - k.x), k.dir) < .75) && sees(k, s)) { if (s.sono > .4) { s.stun = 1.1; s.sono = 2.5; ev('sleep', s, s.id); } else { s.sono = 6; ev('drowsy', s, s.id); } s.rev = 3; } } break;
    case 'sonecae': G.traps.push({ x: k.x, y: k.y }); if (G.traps.length > 3) G.traps.shift(); break;
    case 'sonecar': { const f = foes.filter(s => hyp(s, k) < 1100).sort((p, q) => hyp(p, k) - hyp(q, k))[0]; ev('blink', f || k, f ? f.id : 0); if (f) { let best = null, bv = -1e9; for (const i of G.map.floor) { const p = mid(i), d = hyp(p, f); if (d < 120 || d > 220) continue; const v = (adiff(Math.atan2(p.y - f.y, p.x - f.x), f.dir) > 1.9 ? 60 : 0) - Math.abs(d - 165) - field(tileOf(f))[i] * 3; if (v > bv) { bv = v; best = p; } } if (best) { k.x = best.x; k.y = best.y; k.dir = Math.atan2(f.y - k.y, f.x - k.x); } f.rev = 3; } k.slow = .9; break; }
    case 'banidoq': k.swing = .25; G.shots.push({ type: 'stamp', x: k.x, y: k.y, vx: dir.x * 420, vy: dir.y * 420, t: .95 }); break;
    case 'banidoe': { const l = G.lamps.filter(l => !l.lit).sort((p, q) => hyp(p, k) - hyp(q, k))[0]; if (l && !G.open) { l.seal = 12; ev('seal', l); } G.zones.push({ x: k.x, y: k.y, t: 9 }); if (G.zones.length > 2) G.zones.shift(); break; }
    case 'banidor': k.rage = 8; k.scr = 1; for (const s of alive()) s.rev = 5; break;
  }
  k.cd[key] = c; ev('cast', k, key); return true;
}
function skill(s) {
  if (s.cd.q > 0 || s.st !== 'ok' || s.stun > 0 || s.hid >= 0) return false;
  if (s.id === 'iara') { const l = up().filter(o => hyp(o, s) < 120 && o.hp < 100); if (!l.length) return false; for (const o of l) { o.hp = Math.min(100, o.hp + 50); o.ink = 0; } }
  if (s.id === 'tonho') s.fast = 7;
  if (s.id === 'bia') s.dash = { x: Math.cos(s.dir), y: Math.sin(s.dir), t: .42 };
  if (s.id === 'celso') { const k = G.k, d = hyp(s, k), a = Math.atan2(k.y - s.y, k.x - s.x); s.beam = .4; if (d < 250 && (adiff(a, s.dir) < .6 || !s.human) && sees(s, k) && !k.phase) { s.dir = a; stun(k, 2.2); } }
  s.cd.q = SURVIVORS[s.id].cd; ev('skill', s, s.id); return true;
}
function stun(k, t) { k.stun = t; k.wind = 0; k.long = null; k.dash = null; k.scr = 0; ev('stun', k); }

// item na mão: um por pessoa
function useItem(s) {
  const k = G.k, it = s.item; if (!it || s.st !== 'ok' || s.stun > 0 || s.hid >= 0) return false; const d = hyp(s, k);
  if (it === 'remedio') { if (s.hp >= 100) return false; s.hp = Math.min(100, s.hp + 50); s.ink = 0; ev('heal', s, s.id); }
  if (it === 'sal') { ev('salt', s, Math.round(s.dir * 100) / 100); if (d < 175 && !k.phase && !k.leap && (!s.human || adiff(Math.atan2(k.y - s.y, k.x - s.x), s.dir) < .7) && sees(s, k)) stun(k, 1.7); }
  if (it === 'rojao') { const q = mid(nearFloor({ x: clamp(s.x + Math.cos(s.dir) * 430, T * 2, W * T - T * 2), y: clamp(s.y + Math.sin(s.dir) * 430, T * 2, H * T - T * 2) })); G.pings.push({ ...q, t: 6, l: 'Estouro' }); k.ai.lure = { ...q, t: 5 }; ev('rocket', q, s.id); }
  s.item = null; return true;
}
// ---- passo ----
const near = (s, l, d) => l.filter(o => hyp(o, s) < d).sort((a, b) => hyp(a, s) - hyp(b, s))[0];
function context(s) { // o que E faz agora
  if (s.hid >= 0) return { t: 'hide', o: G.closets[s.hid], i: s.hid };
  const d = near(s, G.s.filter(o => o !== s && o.st === 'down'), 54); if (d) return { t: 'help', o: d, i: G.s.indexOf(d) };
  const r = near(s, G.racks.filter(r => !r.used), 56), l = near(s, G.lamps.filter(l => !l.lit), 54), c = near(s, G.closets.filter((c, i) => G.s.every(o => o.hid !== i)), 44);
  if (r && (!l || hyp(s, G.k) < 130)) return { t: 'rack', o: r, i: G.racks.indexOf(r) }; if (l && !G.open) return { t: l.seal > 0 ? 'seal' : 'lamp', o: l, i: G.lamps.indexOf(l) }; const q = near(s, G.items.filter(i => !i.used), 48); if (q && !(s.item && c)) return { t: 'item', o: q, i: G.items.indexOf(q) }; if (c) return { t: 'hide', o: c, i: G.closets.indexOf(c) }; return null;
}
const TIMERS = ['slow', 'stun', 'rev', 'inv', 'boost', 'safe', 'fast', 'beam', 'ink', 'rage', 'blind', 'scr', 'sono', 'sing'];
function step(dt, inputs = {}) {
  if (G.over) return; G.t += dt; G.left -= dt; G.dark = Math.max(0, G.dark - dt); const k = G.k, none = { x: 0, y: 0 };
  for (const e of [k, ...G.s]) { for (const f of TIMERS) if (e[f] > 0) e[f] -= dt; for (const c in e.cd) if (e.cd[c] > 0) e.cd[c] -= dt; }
  for (const l of G.lamps) { l.by = 0; if (l.seal > 0) l.seal -= dt; }
  for (const s of G.s) survivorStep(s, s.human ? inputs[s.id] || none : s.st === 'ok' ? survivorBrain(s, dt) : none, dt);
  killerStep(k, k.human ? inputs.k || none : killerBrain(k, dt), dt);
  if (G.freeze > 0) { G.freeze -= dt; if (G.freeze < 2.5) for (const s of out()) if (s.moving && !s.caught && hyp(s, k) < 380) { s.caught = true; s.rev = 4; if (s.safe <= 0) { s.hp = Math.max(1, s.hp - 30); s.safe = .6; s.slow = 1; ev('pausehit', s, s.id); } } if (G.freeze <= 0) for (const s of G.s) s.caught = false; }
  for (const l of G.lamps) if (!l.lit && l.by && !(l.seal > 0)) { l.p += l.by * dt / RULES.repair; if (l.p >= 1) { l.p = 1; l.lit = true; ping(l, 'Lampião aceso', 4); const n = G.lamps.filter(x => x.lit).length; ev('lamp', l, n); if (n >= RULES.need && !G.open) { G.open = true; ev('open'); } } }
  for (const p of G.shots) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.type !== 'cube' && wall(p.x, p.y)) { p.t = 0; ev('impact', p, p.type); } const s = out().find(s => hyp(s, p) < 26 && s.safe <= 0); if (s && p.t > 0) { p.t = 0; if (p.type === 'tongue') { s.pull = .45; s.rev = 2; ev('grab', s, s.id); } else if (p.type === 'stamp') { s.ink = 7; s.rev = 7; s.slow = .8; ev('burn', s, s.id); } else { s.inv = 3.5; s.blind = 1.5; s.slow = 1.4; s.rev = 4; ev('glitch', s, s.id); } } }
  G.shots = G.shots.filter(p => p.t > 0);
  G.traps = G.traps.filter(t => { if (k.id === 'soneca') { const s = out().find(s => hyp(s, t) < (s.crouch ? 48 : 92) && sees(s, t)); if (s) { s.rev = 6; s.sono = Math.max(s.sono, 4.5); ping(t, 'Pelúcia', 4); ev('plush', t, s.id); } return !s; } const s = out().find(s => hyp(s, t) < 26); if (s) { s.stun = 1.5; s.rev = 4; s.blind = 4; ping(t, 'Ovo estourou', 3); ev('egg', s, s.id); } return !s; });
  for (const w of G.waves) { w.r += 430 * dt; for (const s of out()) if (w.r < 380 && !w.done.includes(s.id) && hyp(s, w) < w.r) { w.done.push(s.id); if (!s.crouch) { s.stun = .7; s.slow = 2.6; ev('deaf', s, s.id); } } } G.waves = G.waves.filter(w => w.r < 560);
  for (const z of G.zones) { z.t -= dt; for (const s of out()) if (hyp(s, z) < 105) s.slow = Math.max(s.slow, .2); } G.zones = G.zones.filter(z => z.t > 0);
  if (G.bait && (G.bait.t -= dt) <= 0) G.bait = null;
  G.pings = G.pings.filter(p => (p.t -= dt) > 0);
  const a = alive(); if (a.length === 1 && !G.last && a[0].st === 'ok') { G.last = true; G.left = Math.min(G.left, 75); a[0].stam = 100; a[0].hp = Math.max(50, a[0].hp); ev('last', null, a[0].id); }
  if (!up().length) finish('k'); else if (G.left <= 0) finish('dawn');
  while (G.ev.length && G.ev[0].t < G.t - 1.6) G.ev.shift();
}
function finish(why) { for (const s of G.s) { if (why === 'k' && s.st === 'down') s.st = 'dead'; if (why === 'dawn' && (s.st === 'ok' || s.st === 'down')) s.st = 'out'; } G.over = why; G.dead = G.s.filter(s => s.st === 'dead').length; }

const speedS = (s, run) => { let v = run ? RULES.run : s.crouch ? RULES.crouch : RULES.walk; if (G.last) v *= 1.06; if (s.boost > 0) v = 196; if (s.slow > 0) v *= .6; if (s.sono > 0) v *= .8; if (s.inv > 0 && !s.human) v *= .8; return v; };
const speedK = k => { let v = KILLERS[k.id].speed * (k.human ? 1 : G.D.k * KILLERS[k.id].bot); if (G.dark > 0 && k.id === 'inquilino' || k.rage > 0) v *= 1.12; if (k.phase > 0) v *= 1.45; if (k.slow > 0) v *= .42; if (k.wind > 0 && !k.long) v *= 1.25; return v; };
// movimento puro, usado também na previsão de quem joga pela rede
function walkS(s, i, dt) {
  let n = Math.hypot(i.x, i.y); s.crouch = !!i.cr; const run = i.run && !i.cr && s.stam > 0 && n > .1 && !s.tired; s.stam = clamp(s.stam + (run ? -20 : n > .1 ? 11 : 19) * dt, 0, 100); if (s.stam <= 0) s.tired = true; if (s.stam > 25) s.tired = false; s.run = !!run;
  if (n < .1) return; let x = i.x / Math.max(1, n), y = i.y / Math.max(1, n); if (s.inv > 0 && s.human) { x = -x; y = -y; } const v = speedS(s, run), ox = s.x, oy = s.y; move(s, x * v, y * v, dt); s.moving = true; s.step += Math.hypot(s.x - ox, s.y - oy) * .075; if (!s.human) s.dir = Math.atan2(y, x);
}
function walkK(k, i, dt) { const n = Math.hypot(i.x, i.y); if (n < .1 || k.long) return; const x = i.x / Math.max(1, n), y = i.y / Math.max(1, n), v = speedK(k), ox = k.x, oy = k.y; if (!k.human && !(k.wind > 0)) k.dir = Math.atan2(y, x); move(k, x * v, y * v, dt); k.moving = true; k.run = true; k.step += Math.hypot(k.x - ox, k.y - oy) * (k.id === 'garca' ? .034 : .058); }

function survivorStep(s, i, dt) {
  s.act = null; s.moving = false; s.run = false; if (s.st === 'dead' || s.st === 'out') return; if (s.human && i.dir !== undefined) s.dir = i.dir; s.light = i.light !== false && !(G.dark > 0);
  if (s.st === 'down') { if (!G.s.some(o => o.act && o.act.o === s)) s.bleed -= dt; if (s.bleed <= 0) { s.st = 'dead'; ev('dead', s, s.id); return; } const n = Math.hypot(i.x, i.y); if (n > .1) { move(s, i.x / n * 20, i.y / n * 20, dt); s.moving = true; } return; }
  s.calm += dt; if (s.ink > 0) { s.hp = Math.max(5, s.hp - 4 * dt); s.calm = 0; } if (hyp(s, G.k) < 260 && s.hid < 0) s.calm = Math.min(s.calm, 3); if (s.calm > 9) s.hp = Math.min(100, s.hp + 2 * dt);
  const pressed = i.use && !s.held; s.held = !!i.use;
  if (s.hid >= 0) { const c = G.closets[s.hid]; s.x = c.x; s.y = c.y; s.air -= dt; if (s.air <= 0 && !s.cough) { s.cough = true; ping(s, 'Tosse', 3); ev('cough', s, s.id); } if (pressed || s.air < -5) { s.hid = -1; ev('door', c); s.x = c.x + Math.cos(c.a) * 12; s.y = c.y + Math.sin(c.a) * 12; unstick(s); } return; } s.air = Math.min(RULES.hide, s.air + dt * .5); if (s.air > 4) s.cough = false;
  if (s.pull > 0) { s.pull -= dt; const d = hyp(s, G.k); if (d > 42) move(s, (G.k.x - s.x) / d * 520, (G.k.y - s.y) / d * 520, dt); if (s.pull <= 0) s.slow = .5; return; }
  if (s.dash) { move(s, s.dash.x * 430, s.dash.y * 430, dt); s.moving = s.run = true; s.step += dt * 24; if ((s.dash.t -= dt) <= 0) s.dash = null; return; }
  if (s.stun > 0) return; if (i.q) skill(s); if (i.it) useItem(s); const c = context(s); let mv = i;
  if (i.use && c) {
    if (c.t === 'rack') { if (pressed) { c.o.used = true; ping(c.o, 'Estrondo', 3); ev('rack', c.o); if (hyp(c.o, G.k) < 98 && !G.k.phase && !G.k.leap) stun(G.k, 2.6); } }
    else if (c.t === 'item') { if (pressed) { const old = s.item; s.item = c.o.k; if (old) c.o.k = old; else c.o.used = true; ev('pick', s, s.id); } }
    else if (c.t === 'hide') { if (pressed) { s.hid = c.i; s.hidT = 0; ev('door', c.o); return; } }
    else if (c.t !== 'seal') { mv = { x: 0, y: 0, cr: i.cr }; s.act = { t: c.t, o: c.o, i: c.i };
      if (c.t === 'lamp') { c.o.by += s.fast > 0 ? 2 : 1; if (s.human) { const a = (i.ck | 0), b = (i.cm | 0); if (s.ckT === undefined || G.t - s.ckT > 1.5) { if (a > s.ck) { c.o.p = Math.min(.999, c.o.p + .07); s.ckT = G.t; } if (b > s.cm) { c.o.p = Math.max(0, c.o.p - .06); ping(c.o, 'Faísca', 3); ev('spark', c.o); s.ckT = G.t; } } } }
      else { c.o.help += dt / 3; if (c.o.help >= 1) { Object.assign(c.o, { st: 'ok', hp: 50, safe: 2, boost: 2, help: 0 }); ev('saved', c.o, c.o.id); } } }
  } if (s.human) { s.ck = i.ck | 0; s.cm = i.cm | 0; }
  walkS(s, mv, dt); if (s.run && (s.noise = (s.noise || 0) + dt) > 1.6) { s.noise = inCrop(s) ? .7 : 0; if (hyp(s, G.k) < (inCrop(s) ? 800 : 620)) ping(s, inCrop(s) ? 'Folhas' : 'Passos', 1.8); }
  if (G.open && G.map.gates.some(g => hyp(g, s) < 50)) { s.st = 'out'; ev('out', s, s.id); }
}
function killerStep(k, i, dt) {
  const K = KILLERS[k.id]; k.moving = false; k.run = false; if (k.swing > 0) k.swing -= dt; if (k.human && i.dir !== undefined && !k.long && !k.dash) k.dir = i.dir;
  if (k.leap) { const l = k.leap; l.t += dt / .85; const u = Math.min(1, l.t); k.x = l.x0 + (l.x1 - l.x0) * u; k.y = l.y0 + (l.y1 - l.y0) * u; if (u >= 1) { k.leap = null; ev('slam', k); for (const s of out()) { const d = hyp(s, k); if (d < 40) { hurt(s); land(k); } else if (d < 120) { s.slow = 1.6; s.stun = .5; } } k.slow = Math.max(k.slow, .6); } return; }
  if (k.stun > 0) return; if (k.phase > 0 && (k.phase -= dt) <= 0) { k.phase = 0; unstick(k); ev('emerge', k); }
  if (k.dash) { const d = k.dash, ok = move(k, d.x * 480, d.y * 480, dt), s = out().find(s => hyp(s, k) < 36); k.step += dt * 22; k.moving = true; if (s && hurt(s)) { s.ink = Math.max(s.ink || 0, 2); k.dash = null; land(k); return; } if ((d.t -= dt) <= 0 || !ok) { k.dash = null; k.slow = ok ? .7 : 1.3; if (!ok) ev('impact', k, 'body'); } return; }
  if (k.wind > 0) { if ((k.wind -= dt) <= 0) { k.swing = .3; ev('swing', k);
      if (k.long) { const d = k.long; k.long = null; k.beak = { ...d, t: .3 }; const s = out().filter(s => { const px = s.x - k.x, py = s.y - k.y, f = px * d.x + py * d.y; return f > 0 && f < 235 && Math.abs(px * d.y - py * d.x) < 26 && sees(k, s); }).sort((a, b) => hyp(a, k) - hyp(b, k))[0]; if (s && hurt(s)) { s.pull = .3; ev('grab', s, s.id); } k.slow = 1; }
      else { const box = G.closets.findIndex((c, n) => hyp(c, k) < K.reach + 12 && Math.cos(Math.atan2(c.y - k.y, c.x - k.x) - k.dir) > .2 && G.s.some(s => s.hid === n)), hs = box >= 0 && G.s.find(s => s.hid === box);
        if (hs) { const c = G.closets[box]; hs.hid = -1; hs.x = c.x + Math.cos(c.a) * 12; hs.y = c.y + Math.sin(c.a) * 12; unstick(hs); hs.safe = 0; ev('pulled', c, hs.id); hurt(hs); hs.boost = 0; hs.stun = .6; land(k); }
        else { const s = alive().filter(s => s.hid < 0 && hyp(s, k) < K.reach + 8 && (hyp(s, k) < 24 || Math.cos(Math.atan2(s.y - k.y, s.x - k.x) - k.dir) > .35)).sort((a, b) => (a.st === 'down') - (b.st === 'down') || hyp(a, k) - hyp(b, k))[0]; if (s && hurt(s)) land(k); else k.slow = Math.max(k.slow, .5); } } } if (k.long) return; }
  if (k.beak && (k.beak.t -= dt) <= 0) k.beak = null;
  for (const c of ['q', 'e', 'r']) if (i[c]) cast(k, c);
  if (i.atk && k.cd.atk <= 0 && !k.phase && !k.dash && !k.leap && !(k.wind > 0)) { k.cd.atk = k.rage > 0 ? 1.05 : 1.6; k.wind = .24; if (!k.human) k.dir = aim(k, alive(), 90, 1.2); ev('windup', k); }
  if (k.scr > .5) return; walkK(k, i, dt);
}

// ---- bots ----
function route(e, to) { // direção para o próximo ladrilho
  const ti = tileOf(to), ei = tileOf(e); if (ei === ti || hyp(e, to) < T * .9 && sees(e, to)) { const d = hyp(e, to) || 1; return d < 4 ? { x: 0, y: 0 } : { x: (to.x - e.x) / d, y: (to.y - e.y) / d }; }
  const f = field(ti), S = G.map.solid; let b = ei, bd = f[ei]; for (const [o, p, q] of [[1], [-1], [W], [-W], [W + 1, W, 1], [W - 1, W, -1], [1 - W, -W, 1], [-1 - W, -W, -1]]) { const n = ei + o; if (S[n] || p && (S[ei + p] || S[ei + q])) continue; if (f[n] < bd) { bd = f[n]; b = n; } }
  const m = mid(b), d = hyp(e, m) || 1; return { x: (m.x - e.x) / d, y: (m.y - e.y) / d };
}
function survivorBrain(s, dt) {
  const k = G.k, A = s.ai, d = hyp(s, k), vis = d < 400 && !k.phase && sees(s, k), inp = { x: 0, y: 0 }; A.t = (A.t || 0) - dt; A.seen = vis ? 1.6 : Math.max(0, (A.seen || 0) - dt);
  if (s.hid >= 0) { A.hid = (A.hid || 0) + dt; if (A.hid > 5 && d > 330 || A.hid > 11) { A.hid = 0; inp.use = !s.held; } return inp; }
  if (G.freeze > 0 && G.freeze < 2.8) { if (A.fz === undefined) A.fz = Math.random() < .75; if (A.fz) return inp; } else A.fz = undefined;
  if (G.waves.length && hyp(s, G.waves[0]) < 420 && (A.wv ?? (A.wv = Math.random() < .5))) inp.cr = true; else if (!G.waves.length) A.wv = undefined;
  if (!s.item && A.seen <= 0 && d > 260) { const q = near(s, G.items.filter(i => !i.used), 190); if (q && field(tileOf(q))[tileOf(s)] < 7) { if (hyp(q, s) < 40) inp.use = !s.held; else Object.assign(inp, route(s, q)); return inp; } }
  if (s.item === 'remedio' && s.hp <= 50 && d > 200 || s.item === 'sal' && d < 120 && vis && !(k.stun > 0) || s.item === 'rojao' && A.seen > 0 && d > 170 && d < 320 && Math.random() < dt) { if (s.item === 'sal') s.dir = Math.atan2(k.y - s.y, k.x - s.x); inp.it = true; }
  const danger = !k.phase && A.seen > 0 && d < 330 || d < 150 && !(k.stun > 0);
  if (s.id === 'iara' && up().some(o => o.hp <= 50 && hyp(o, s) < 115)) inp.q = true;
  if (danger) {
    const r = near(s, G.racks.filter(r => !r.used), 54), c = near(s, G.closets.filter((c, i) => G.s.every(o => o.hid !== i)), 42); if (r && hyp(r, k) < 90) inp.use = !s.held; if (c && !vis && d > 130 && s.air > 8) inp.use = !s.held;
    if (s.id === 'celso' && d < 170 && vis || s.id === 'bia' && d < 120) inp.q = true;
    if (!A.flee || A.t <= 0 || hyp(s, A.flee) < 40) { const fk = field(tileOf(k)), fs = field(tileOf(s)); let bs = -1e9; for (let i = 0; i < 26; i++) { const c = pick(G.map.floor); let v = Math.min(fk[c], 30) - fs[c] * .55 - (fs[c] >= fk[c] ? 60 : 0); if (v > bs) { bs = v; A.flee = mid(c); } } for (const [L, w] of [[G.racks.filter(r => !r.used), 11], [s.air > 9 ? G.closets : [], 7]]) for (const r of L) { const c = tileOf(r), v = fk[c] * .5 - fs[c] * .55 + w - (fs[c] >= fk[c] ? 60 : 0); if (v > bs && hyp(s, r) > 40) { bs = v; A.flee = r; } } if (G.open) for (const g of G.map.gates) { const c = tileOf(g); if (fs[c] < fk[c]) A.flee = g; } A.t = 1.1; }
    Object.assign(inp, route(s, A.flee)); inp.run = d < 250; return inp;
  }
  A.flee = null; const down = G.s.filter(o => o.st === 'down' && hyp(o, k) > 190).sort((a, b) => hyp(a, s) - hyp(b, s))[0];
  if (G.bait && !down && G.bait.seed * 97 % 1 * 4 > Object.keys(SURVIVORS).indexOf(s.id) && hyp(G.bait, s) > 30) return Object.assign(inp, route(s, G.bait));
  let goal; if (down && !up().some(o => o !== s && !o.human && o.ai.goal === down)) goal = down; else if (G.open) goal = [...G.map.gates].sort((a, b) => field(tileOf(a))[tileOf(s)] - field(tileOf(b))[tileOf(s)])[0];
  else { const sc = l => field(tileOf(l))[tileOf(s)] - l.p * 14 + (l.seal > 4 ? 30 : 0) + up().filter(o => o !== s && (o.ai.goal === l || o.human && hyp(o, l) < 60)).length * 12 + (hyp(l, k) < 300 ? 25 : 0) - (A.goal === l ? 5 : 0); goal = G.lamps.filter(l => !l.lit).sort((a, b) => sc(a) - sc(b))[0]; }
  A.goal = goal; if (!goal) return inp; if (hyp(s, goal) < 40 && !G.map.gates.includes(goal)) { inp.use = true; if (s.id === 'tonho' && goal.p !== undefined) inp.q = true; return inp; }
  Object.assign(inp, route(s, goal)); inp.run = (G.open || goal === down) && s.stam > 45; if (d < 320 && !vis) inp.cr = true; return inp;
}
function killerBrain(k, dt) {
  const A = k.ai, inp = { x: 0, y: 0 }, fog = G.o.hour === 'neblina' ? .78 : 1, range = s => G.dark ? 330 : Math.max((s.crouch ? 210 : s.light ? 430 : 300) * fog, (s.crouch ? 300 : 460) * Math.min(1, sun() * 1.5)), vis = out().filter(s => s.rev > 0 || hyp(s, k) < range(s) && sees(k, s)).sort((a, b) => hyp(a, k) + a.hp * .6 - hyp(b, k) - b.hp * .6);
  let s = vis[0]; if (A.cur && vis.includes(A.cur) && hyp(A.cur, k) < hyp(s, k) + 90) s = A.cur; if (A.cur && A.cur.hid >= 0 && A.mem > 0 && !A.box) A.box = Math.random() < (A.mem > 2.6 ? .85 : .4) ? G.closets[A.cur.hid] : 0; A.cur = s || (A.mem > 0 ? A.cur : null); A.mem = s ? 3.5 : (A.mem || 0) - dt; if (s) { A.last = { x: s.x, y: s.y }; A.box = null; } A.cdn = (A.cdn || 0) - dt;
  const d = s ? hyp(s, k) : 999, los = s && sees(k, s), use = c => { if (k.cd[c] <= 0 && A.cdn <= 0) { inp[c] = true; A.cdn = 2.2; if (s) k.dir = Math.atan2(s.y - k.y, s.x - k.x); } };
  if (k.id === 'inquilino') { if (los && d < 190 && d > 70) use('q'); if (!s && (A.mem > 0 && A.last && hyp(A.last, k) < 320 || G.pings.length && Math.random() < dt)) use('e'); if (k.phase > .3 && k.phase < 3 && out().some(o => hyp(o, k) < 90)) inp.e = true; if (s && d < 300) use('r'); }
  if (k.id === 'garca') { if (los && d < 205 && d > 60) use('q'); if (!s) { use('r'); use('e'); } }
  if (k.id === 'sapo') { if (los && d < 260 && d > 80) use('q'); if (s && d < 360 && d > 130) use('r'); if (!s && (G.lamps.some(l => !l.lit && hyp(l, k) < 70) || Math.random() < dt * .04)) use('e'); }
  if (k.id === 'rei') { if (s && d < 340 && d > 70) use('q'); if (s && d < 260) use('r'); if (!G.save && G.lamps.some(l => !l.lit && hyp(l, k) < 90)) use('e'); else if (G.save && !s && up().some(x => hyp(x, G.save) < 280)) use('e'); }
  if (k.id === 'soneca') { if (los && d < 290 && d > 60) use('q'); if (!s && A.mem <= 0) use('r'); if (!s && (G.lamps.some(l => !l.lit && hyp(l, k) < 80) || Math.random() < dt * .05) && !G.traps.some(t => hyp(t, k) < 220)) use('e'); }
  if (k.id === 'banido') { if (los && d < 300 && d > 70) use('q'); if (!s && G.lamps.some(l => !l.lit && l.p > .25 && hyp(l, k) < 260) || los && d < 90) use('e'); if (s && d < 320) use('r'); }
  const dn = G.s.filter(x => x.st === 'down').sort((a, b) => hyp(a, k) - hyp(b, k))[0];
  let to; if (s && (d < 230 || !dn)) to = s; else if (dn && hyp(dn, k) < 420) to = dn; else if (s) to = s; else if (A.box) { to = A.box; if (hyp(to, k) < 56) { k.dir = Math.atan2(to.y - k.y, to.x - k.x); inp.atk = true; if (k.swing > 0) A.box = 0; return inp; } } else if (A.mem > 0 && A.last && hyp(A.last, k) > 20) to = A.last;
  if (to === s && s && d < KILLERS[k.id].reach || to === dn && dn && hyp(dn, k) < 36) inp.atk = true;
  if (A.lure) { if ((A.lure.t -= dt) <= 0 || hyp(A.lure, k) < 60) A.lure = null; else if (!s || d > 190) to = A.lure; }
  if (!to) { const p = G.pings.filter(p => hyp(p, k) < 800).pop(); if (p) A.pat = { x: p.x, y: p.y }; if (!A.pat || hyp(A.pat, k) < 50) { const l = G.open ? G.map.gates : G.lamps.filter(l => !l.lit), c = pick(l.length ? l : G.lamps); A.pat = { x: c.x, y: c.y }; } to = A.pat; }
  return Object.assign(inp, route(k, to));
}

// ---- rede: estado compacto do anfitrião para os outros (menos de 4 KB) ----
const r1 = v => Math.round(v), r2 = v => Math.round((v || 0) * 100) / 100, FL = ['moving', 'run', 'crouch', 'light', 'tired'], EF = ['slow', 'stun', 'rev', 'inv', 'boost', 'safe', 'blind', 'sono'], IK = [null, 'sal', 'rojao', 'remedio'];
function pack() {
  const k = G.k, f = e => FL.reduce((a, n, i) => a | (e[n] ? 1 << i : 0), 0), tm = (e, l) => l.map(n => e[n] > 0 ? Math.round(e[n] * 10) / 10 : 0), xy = p => [r1(p.x), r1(p.y)];
  return { t: r2(G.t), l: r2(G.left), d: r2(G.dark), z: r2(G.freeze), f: (G.open ? 1 : 0) | (G.last ? 2 : 0), o: G.over || 0,
    k: [r1(k.x), r1(k.y), r2(k.dir), r2(k.step), f(k), ...tm(k, EF), r2(k.cd.q), r2(k.cd.e), r2(k.cd.r), r2(k.cd.atk), r2(k.wind), r2(k.phase), r2(k.swing), r2(k.rage), r2(k.scr), k.long ? [r2(k.long.x), r2(k.long.y)] : 0, k.dash ? 1 : 0, k.leap ? [r1(k.leap.x1), r1(k.leap.y1), r2(k.leap.t)] : 0, k.beak ? [r2(k.beak.x), r2(k.beak.y), r2(k.beak.t)] : 0, r2(k.sing)],
    s: G.s.map(s => [r1(s.x), r1(s.y), r2(s.dir), r2(s.step), f(s), ...tm(s, EF), r1(s.hp), ['ok', 'down', 'dead', 'out'].indexOf(s.st), r1(s.stam), r1(s.bleed), r2(s.help), r2(s.cd.q), r2(s.fast), r2(s.beam), r2(s.ink), s.hid, r1(s.air), s.act ? [s.act.t === 'lamp' ? 0 : 1, s.act.i] : 0, s.dash ? 1 : 0, s.pull > 0 ? 1 : 0, IK.indexOf(s.item)]), it: G.items.map(i => i.used ? 0 : IK.indexOf(i.k)),
    p: G.lamps.map(l => l.lit ? 1 : Math.min(.99, r2(l.p))), q: G.lamps.map(l => l.seal > 0 ? r1(l.seal) : 0), r: G.racks.reduce((a, r, i) => a | (r.used ? 1 << i : 0), 0), y: G.traps.map(xy), h: G.shots.map(p => [p.type, r1(p.x), r1(p.y), r1(p.vx), r1(p.vy)]), w: G.waves.map(w => [r1(w.x), r1(w.y), r1(w.r)]), zo: G.zones.map(xy), pi: G.pings.slice(-4).map(p => [r1(p.x), r1(p.y), p.l]), b: G.bait ? [r1(G.bait.x), r1(G.bait.y), G.bait.who] : 0, sv: G.save ? xy(G.save) : 0, e: G.ev.slice(-12).map(e => [e.i, e.n, e.x, e.px, e.py]) };
}
function unpack(d, meIsLocal) {
  const f = (e, b) => FL.forEach((n, i) => e[n] = !!(b >> i & 1)), pt = a => ({ x: a[0], y: a[1] }), k = G.k, a = d.k; Object.assign(G, { t: d.t, left: d.l, dark: d.d, freeze: d.z, open: !!(d.f & 1), last: !!(d.f & 2) });
  const ent = (e, a) => { const st = [e.stam, e.crouch, e.tired, e.moving, e.run, e.step, e.dir]; if (e === G.me && meIsLocal) { e.sx = a[0]; e.sy = a[1]; } else { e.x = a[0]; e.y = a[1]; } e.dir = a[2]; e.step = a[3]; f(e, a[4]); EF.forEach((n, i) => e[n] = a[5 + i]); if (e === G.me && meIsLocal) [e.stam, e.crouch, e.tired, e.moving, e.run, e.step, e.dir] = st; };
  const O = 5 + EF.length, b = a.slice(O); ent(k, a); [k.cd.q, k.cd.e, k.cd.r, k.cd.atk, k.wind, k.phase, k.swing, k.rage, k.scr] = b; k.long = b[9] ? pt(b[9]) : null; k.dash = b[10] ? { t: 1 } : null; k.leap = b[11] ? { x1: b[11][0], y1: b[11][1], t: b[11][2] } : null; k.beak = b[12] ? { x: b[12][0], y: b[12][1], t: b[12][2] } : null; k.sing = b[13];
  d.s.forEach((a, i) => { const s = G.s[i], old = s.stam, b = a.slice(O); ent(s, a); s.hp = b[0]; s.st = ['ok', 'down', 'dead', 'out'][b[1]]; s.stam = s === G.me && meIsLocal && Math.abs(old - b[2]) < 15 ? old : b[2]; [s.bleed, s.help, s.cd.q, s.fast, s.beam, s.ink, s.hid, s.air] = b.slice(3, 11); s.act = b[11] ? { t: b[11][0] ? 'help' : 'lamp', o: b[11][0] ? G.s[b[11][1]] : G.lamps[b[11][1]], i: b[11][1] } : null; s.dash = b[12] ? { t: 1 } : null; s.pull = b[13] ? .1 : 0; s.item = IK[b[14]] || null; });
  d.it.forEach((v, i) => { G.items[i].used = !v; if (v) G.items[i].k = IK[v]; });
  d.p.forEach((p, i) => { G.lamps[i].p = p; G.lamps[i].lit = p >= 1; G.lamps[i].seal = d.q[i]; }); G.racks.forEach((r, i) => r.used = !!(d.r >> i & 1)); G.traps = d.y.map(pt); G.shots = d.h.map(h => ({ type: h[0], x: h[1], y: h[2], vx: h[3], vy: h[4] })); G.waves = d.w.map(w => ({ x: w[0], y: w[1], r: w[2] })); G.zones = d.zo.map(pt); G.pings = d.pi.map(p => ({ x: p[0], y: p[1], l: String(p[2]) })); G.bait = d.b ? { ...pt(d.b), who: d.b[2] } : null; G.save = d.sv ? pt(d.sv) : null;
  G.ev = d.e.map(e => ({ i: e[0], n: e[1], x: e[2], px: e[3], py: e[4] })); if (d.o && !G.over) { G.over = d.o; G.dead = G.s.filter(s => s.st === 'dead').length; }
}
// quem joga pela rede anda na hora e é corrigido de leve pelo anfitrião
function predict(e, i, dt) {
  e.moving = false; if (i.dir !== undefined) e.dir = i.dir; const s = e.kind === 's', free = s ? e.st === 'ok' && e.hid < 0 && !(e.stun > 0) && !e.dash && !(e.pull > 0) && !(i.use && e.act) : !(e.stun > 0) && !e.dash && !e.leap && !e.long && !(e.scr > .5);
  if (free) (s ? walkS : walkK)(e, i, dt); if (e.sx === undefined) return; const d = Math.hypot(e.sx - e.x, e.sy - e.y); if (d > 110) { e.x = e.sx; e.y = e.sy; } else if (!free || d > 34 || !e.moving) { const k = 1 - Math.exp(-dt * (free ? 4 : 14)); e.x += (e.sx - e.x) * k; e.y += (e.sy - e.y) * k; }
}

// Motor da partida. Mundo em células de 1x1; mapas têm simetria de 180 graus.
// # parede   b manjericão (esconde)   ~ sopa (bloqueia o pé, não o tiro)
const half = {
  piazza: ['...................', '...................', '..##...........##..', '..#.............#..', '......bb...bb......', '...............##..', '###...#######......', '...................', 'bb..............bbb', 'bbb...##...##...bb.', '......#.....#......', '..~~......b........', '..~~..bb..b....##..', '......bb.......#...', '#.................#'],
  porto: ['...................', '...................', '....#.........#....', '.##.#.........#.##.', '...................', '......~~...~~......', 'bb....~~...~~....bb', 'bb..#.........#..bb', '....#...bbb...#....', '~~......bbb......~~', '~~..............~~~', '......##...##......', '..#...#.....#...#..', '..bb...........bb..', '...................'],
  vulcao: ['...................', '...................', '.bb...##...##...bb.', '.bb.............bb.', '.....#.......#.....', '..#..#..bbb..#..#..', '..#.............#..', '......~~...~~......', '##...............##', '....bb..###..bb....', '....bb.......bb....', '.#...............#.', '.#..~~.......~~..#.', '....~~..b.b..~~....', '........b.b........']
};
const mirror = h => h.slice(0, 14).concat([h[14].slice(0, 10) + [...h[14].slice(0, 9)].reverse().join('')], h.slice(0, 14).reverse().map(r => [...r].reverse().join('')));
const GW = 19, GH = 29;
const MAPS = {
  piazza: { n: 'Piazza Pomodoro', g: mirror(half.piazza), sky: '#f6a04d', a: '#f3c98b', b: '#ecbd7a', out: '#d98d52', water: '#e5482d', foam: '#ffd9a0', w1: [['c', '#ffcf4a', 0, .5, 0, .5, 1, .5], ['c', '#e9a92e', 0, .5, 0, .51, .14, .51], ['c', '#ffe38f', 0, 1, 0, .43, .04, .43], ['s', '#e0a02c', .15, 1, .12, .1, .03, .1], ['s', '#e0a02c', -.18, 1, -.1, .07, .03, .07]] },
  porto: { n: 'Porto Pesto', g: mirror(half.porto), sky: '#59c7d6', a: '#f2dfae', b: '#e9d298', out: '#2aa5bb', water: '#2aa5bb', foam: '#e9fff6', w1: [['b', '#b76a35', 0, .5, 0, .96, 1, .96], ['b', '#dc9450', 0, .5, 0, .8, .8, 1], ['b', '#dc9450', 0, .5, 0, 1, .8, .8], ['b', '#e9ab68', 0, .98, 0, .8, .1, .8], ['b', '#b76a35', 0, 1, 0, .9, .08, .14, 0, .78]] },
  vulcao: { n: 'Vulcão Parmigiano', g: mirror(half.vulcao), sky: '#4b2444', a: '#a8655c', b: '#9c5a54', out: '#5b2c43', water: '#ff8a1f', foam: '#ffd34a', w1: [['b', '#553049', 0, .42, 0, .98, .84, .98], ['s', '#6d4059', 0, .74, 0, .52, .36, .5, .2, .6], ['s', '#ff8a1f', .2, .95, .2, .13, .09, .13], ['s', '#7d4c63', -.25, .9, -.15, .22, .18, .24]] }
};
const MODES = {
  pizza: { n: 'Pizza Roubada', d: 'Pegue a pizza e leve ao seu forno. Atirar com ela na mão arremessa. Vence quem assar 3.', map: 'piazza', c: '#e2381b' },
  treta: { n: 'Treta Geral', d: '3 contra 3. O primeiro time com 10 nocautes vence.', map: 'porto', c: '#1f9c94' },
  molho: { n: 'Maré de Molho', d: 'Todos contra todos. O molho sobe, e o último de pé vence.', map: 'vulcao', c: '#ffb21f' }
};
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = a => a[Math.random() * a.length | 0];
const TEAL = '#23b8ad', RED = '#ff4a2e', GOLD = '#ffc233';

// ---------- som: tudo sintetizado, melodia própria em 6/8 ----------
const Snd = {
  on: true, mus: true, ctx: null, next: 0, step: 0,
  init() { if (this.ctx) { this.ctx.state === 'suspended' && this.ctx.resume(); return; } try { const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); this.g = this.ctx.createGain(); this.g.gain.value = .5; this.g.connect(this.ctx.destination); const b = this.nb = this.ctx.createBuffer(1, 11025, 22050), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { } },
  tone(f, d = .1, type = 'square', v = .12, to = f, at = 0) { if (!this.ctx) return; const t = Math.max(this.ctx.currentTime, at), o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(this.g); o.start(t); o.stop(t + d + .02); },
  noise(d = .12, v = .15, f = 1200) { if (!this.ctx) return; const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), g = this.ctx.createGain(), l = this.ctx.createBiquadFilter(); s.buffer = this.nb; l.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(l); l.connect(g); g.connect(this.g); s.start(t); s.stop(t + d); },
  p(n) {
    if (!this.on) return;
    ({ tap: () => this.tone(520, .06, 'triangle', .2, 760), shot: () => { this.tone(300, .09, 'square', .07, 110); this.noise(.06, .08, 2400); }, hit: () => this.tone(170, .08, 'sawtooth', .1, 70), hurt: () => this.tone(120, .16, 'sawtooth', .14, 50), ko: () => { [660, 880, 1180].forEach((f, i) => this.tone(f, .12, 'square', .1, f, this.ctx?.currentTime + i * .07)); }, sup: () => { this.tone(160, .4, 'sawtooth', .14, 900); this.noise(.35, .2, 900); }, boom: () => { this.noise(.4, .3, 500); this.tone(90, .35, 'sine', .3, 35); }, ready: () => { [523, 784].forEach((f, i) => this.tone(f, .14, 'triangle', .2, f, this.ctx?.currentTime + i * .09)); }, win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, .2, 'square', .1, f, this.ctx?.currentTime + i * .12)), lose: () => [392, 349, 311, 262].forEach((f, i) => this.tone(f, .25, 'triangle', .2, f * .97, this.ctx?.currentTime + i * .2)), good: () => this.tone(700, .18, 'triangle', .25, 1400), bad: () => this.tone(200, .2, 'square', .12, 90) })[n]?.();
  },
  music(fast) {
    if (!this.ctx || !this.mus || document.hidden) { this.next = 0; return; }
    const A = [0, 3, 7, 12, 10, 7, 8, 7, 5, 7, 3, 2, 0, 7, 3, 5, 8, 12, 14, 12, 11, 7, 5, 2], B = [0, 0, -4, -5], now = this.ctx.currentTime, len = fast ? .145 : .18;
    if (this.next < now) this.next = now + .05;
    while (this.next < now + .3) {
      const s = this.step++, bar = (s / 24 | 0) % 4, tr = bar === 2 ? 5 : 0, n = A[s % 24], hz = k => 220 * 2 ** ((k + tr) / 12);
      if (!(bar === 3 && s % 2)) this.tone(hz(n + 12), len * 1.3, 'triangle', .07, hz(n + 12), this.next);
      if (s % 3 === 0) this.tone(hz((s % 6 ? 7 : 0) + B[(s / 6 | 0) % 4] - 12), len * 1.8, s % 6 ? 'triangle' : 'sawtooth', s % 6 ? .07 : .05, hz(B[(s / 6 | 0) % 4] - 12), this.next);
      this.next += len;
    }
  },
  say(t) { if (!this.on) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = 1.05; u.pitch = .8; speechSynthesis.speak(u); } catch { } }
};

// ---------- cena ----------
const gl = document.getElementById('gl'), ov = document.getElementById('ov'), cx = ov.getContext('2d');
const R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.outputEncoding = THREE.LinearEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
let VW = 1, VH = 1, DPR = Math.min(devicePixelRatio || 1, 2), q = 1;
const cam = new THREE.PerspectiveCamera(36, 1, .5, 120);
function resize() {
  VW = innerWidth; VH = innerHeight; if (!VW || !VH) return;
  R.setPixelRatio(DPR * q); R.setSize(VW, VH, false);
  document.getElementById('bg').setAttribute('viewBox', VW > VH ? '-320 330 1040 450' : '0 0 400 800');
  ov.width = VW * DPR; ov.height = VH * DPR; cam.aspect = VW / VH; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
function lights(sc) {
  sc.add(new THREE.HemisphereLight('#fff6e0', '#b98a9a', .55));
  const s = new THREE.DirectionalLight('#fff2d8', .75); s.position.set(-5, 12, 5); s.castShadow = true; s.shadow.mapSize.set(1024, 1024);
  Object.assign(s.shadow.camera, { left: -11, right: 11, top: 15, bottom: -15, near: 1, far: 40 }); s.shadow.bias = -.002; s.shadow.normalBias = .03; sc.add(s, s.target); return s;
}
const lambert = o => new THREE.MeshLambertMaterial(o);

let G = null; // partida atual
const pad = { mv: null, aim: null, sup: null, keys: {}, mouse: null };

class Match {
  constructor(mode, hero, onEnd, demo) {
    Object.assign(this, { mode, hero, onEnd, demo, t: 0, time: mode === 'molho' ? 999 : 150, score: [0, 0], f: [], b: [], fx: [], txt: [], parts: [], pick: [], over: 0, shake: 0, intro: 2.6, stats: { dmg: 0, ko: 0, pizza: 0, sup: 0 }, feed: [] });
    this.map = MAPS[MODES[mode].map]; this.g = this.map.g;
    this.build(); this.spawnAll();
  }
  cell(x, z) { const r = this.g[Math.floor(z)]; return r ? r[Math.floor(x)] || '#' : '#'; }
  solid(x, z) { const c = this.cell(x, z); return c === '#' || c === '~'; }
  blocked(x, z, r = .34) { return this.solid(x - r, z - r) || this.solid(x + r, z - r) || this.solid(x - r, z + r) || this.solid(x + r, z + r); }
  build() {
    const sc = this.sc = new THREE.Scene(), M = this.map; sc.background = new THREE.Color(M.sky); sc.fog = new THREE.Fog(M.sky, 42, 75); this.sun = lights(sc);
    const cv = document.createElement('canvas'); cv.width = GW * 32; cv.height = GH * 32; const c = cv.getContext('2d');
    for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) {
      c.fillStyle = (x + z) % 2 ? M.a : M.b; c.fillRect(x * 32, z * 32, 32, 32);
      c.fillStyle = 'rgba(70,20,40,.07)'; if ((x * 7 + z * 13) % 5 === 0) { c.beginPath(); c.ellipse(x * 32 + 14, z * 32 + 18, 7, 4, x, 0, 7); c.fill(); }
    }
    c.strokeStyle = 'rgba(255,250,230,.55)'; c.lineWidth = 5; c.beginPath(); c.arc(GW * 16, GH * 16, 78, 0, 7); c.stroke(); c.beginPath(); c.arc(GW * 16, GH * 16, 64, 0, 7); c.stroke();
    if (this.mode !== 'molho') [[27.5, TEAL], [1.5, RED]].forEach(([z, k]) => { c.globalAlpha = .4; c.fillStyle = k; c.beginPath(); c.arc(GW * 16, z * 32, 84, 0, 7); c.fill(); c.globalAlpha = 1; });
    const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 4;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH), lambert({ map: tx, color: '#d2c8c4' })); fl.rotation.x = -Math.PI / 2; fl.position.set(GW / 2, 0, GH / 2); fl.receiveShadow = true;
    const out = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), lambert({ color: M.out })); out.rotation.x = -Math.PI / 2; out.position.set(GW / 2, -.5, GH / 2);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(GW + .7, .6, GH + .7), lambert({ color: M.foam })); slab.position.set(GW / 2, -.32, GH / 2);
    sc.add(fl, out, slab);
    const W1 = [], B = [], S = []; for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) { const k = this.g[z][x]; k === '#' ? W1.push([x, z]) : k === 'b' ? B.push([x, z]) : k === '~' && S.push([x, z]); }
    const inst = (g, mat, list, sh) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)), o = new THREE.Object3D(); m.count = list.length; list.forEach(([x, z], i) => { o.position.set(x + .5, 0, z + .5); o.rotation.y = ((x * 3 + z * 5) % 4) * 1.5708; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = sh; m.frustumCulled = false; sc.add(m); return m; };
    inst(geo('w' + M.n, M.w1), toon, W1, true); inst(geo('w' + M.n, M.w1, .035), inkM, W1, false);
    const leafs = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .33 : 0; leafs.push(['s', ['#4fae3d', '#66c24c', '#3f9635'][i % 3], Math.sin(a) * r, .42 + (i % 3) * .16, Math.cos(a) * r, .3, .17, .36, i % 2 ? .5 : -.3, a]); }
    leafs.push(['s', '#3f9635', 0, .2, 0, .52, .3, .52]);
    this.bush = B; this.bushM = inst(geo('bush', leafs), toon, B, true); this.bushH = B.map(() => 1);
    inst(new THREE.BoxGeometry(1.16, .06, 1.16), lambert({ color: M.foam }), S, false);
    this.soup = inst(new THREE.BoxGeometry(1.002, .1, 1.002), new THREE.MeshBasicMaterial({ color: M.water }), S, false);
    this.scenery(M);
    // partículas
    this.PN = 220; this.pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshBasicMaterial(), this.PN); this.pm.frustumCulled = false; for (let i = 0; i < this.PN; i++)this.pm.setColorAt(i, new THREE.Color(W)); sc.add(this.pm);
    if (this.mode === 'pizza') {
      const pz = [['c', '#d98b3d', 0, .07, 0, .6, .12, .6], ['c', '#e2381b', 0, .13, 0, .52, .04, .52], ['c', '#ffd873', 0, .15, 0, .48, .03, .48], ...[0, 1, 2, 3, 4].map(i => ['c', '#c9281a', Math.cos(i * 1.257) * .3, .18, Math.sin(i * 1.257) * .3, .11, .04, .11]), ['s', '#3f9635', 0, .19, 0, .12, .03, .07]];
      const m = new THREE.Group(), i = new THREE.Mesh(geo('pizza', pz), toon); i.castShadow = true; m.add(i, new THREE.Mesh(geo('pizza', pz, .035), inkM)); sc.add(m);
      this.pz = { m, x: 9.5, z: 14.5, by: null, vx: 0, vz: 0, lock: 0, last: null };
      for (const [z, k, r] of [[28.1, TEAL, 3.14], [.9, RED, 0]]) {
        const o = [['h', '#f0e0c4', 0, 0, 0, 1.15, 1.25, .9], ['s', '#3a1420', 0, .35, .62, .55, .5, .35], ['s', '#ff9a1f', 0, .2, .8, .38, .22, .2], ['c', k, 0, 1.3, -.1, .24, .7, .24], ['t', k, 0, .38, .8, .62, .58, .35]];
        for (const g of [new THREE.Mesh(geo('oven' + k, o), toon), new THREE.Mesh(geo('oven' + k, o, .035), inkM)]) { g.position.set(9.5, 0, z); g.rotation.y = r; sc.add(g); }
      }
    }
    if (this.mode === 'molho') {
      this.safe = 22; const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { R: { value: 22 }, T: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float R,T;void main(){float a=atan(p.y,p.x);float d=length(p)-R-sin(a*14.+T*2.)*.18-sin(a*9.-T*1.3)*.14;if(d<0.)discard;float w=sin(p.x*2.2+T)*sin(p.y*2.-T*.8);vec3 c=d<.22?vec3(1.,.82,.45):mix(vec3(.86,.18,.1),vec3(.98,.32,.16),smoothstep(.45,.6,w));gl_FragColor=vec4(c,.86);}' });
      this.sauce = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat); this.sauce.rotation.x = -Math.PI / 2; this.sauce.position.set(9.5, .16, 14.5); sc.add(this.sauce);
      const pp = [['k', '#e2381b', 0, .3, 0, .15, .6, .15, 3.14], ['s', '#e2381b', 0, .58, 0, .155, .1, .155], ['c', '#3f9635', .03, .72, 0, .04, .2, .04, 0, 0, -.3]];
      for (let i = 0; i < 12; i++) { let x, z, n = 0; do { x = rnd(GW) | 0; z = rnd(GH) | 0; } while (this.g[z][x] !== '.' && n++ < 200); const m = new THREE.Group(); m.add(new THREE.Mesh(geo('pep', pp), toon), new THREE.Mesh(geo('pep', pp, .03), inkM)); m.position.set(x + .5, .15, z + .5); sc.add(m); this.pick.push({ x: x + .5, z: z + .5, m }); }
    }
  }
  scenery(M) {
    const P = []; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const spots = []; for (let z = -6; z < GH + 6; z += 3.6) spots.push([-3.1, z, 0], [GW + 3.1, z, 1]); for (let x = 0; x < GW + 2; x += 3.8) spots.push([x, -4.6, 2], [x, GH + 4.6, 3]);
    for (const [x, z, side] of spots) {
      if (M === MAPS.piazza) {
        const h = side === 3 ? 1 : 1.6 + r() * 1.8, c = pick(['#f2e2c0', '#ee8a5b', '#f4b94e', '#e9a48b', '#d9654a']);
        P.push(['b', c, x, h / 2 - .5, z, 3, h, 3], ['b', '#a93a22', x, h - .42, z, 3.4, .2, 3.4], ['f', '#c94c2d', x, h - .05, z, 1.9, .6, 1.9, 0, .785]);
        for (const k of [-.7, .7]) { const sx = side === 0 ? 1.5 : side === 1 ? -1.5 : 0; P.push(['b', '#2f7f78', x + (sx || k), h * .45, z + (sx ? k : 1.5), sx ? .1 : .5, .7, sx ? .5 : .1]); }
      } else if (M === MAPS.porto) {
        if (r() > .45) P.push(['s', pick(['#e2381b', '#fff0cf', '#1f9c94', '#ffc233']), x, -.3, z, .8, .45, 1.5], ['b', '#8a5a36', x, 0, z, .9, .1, 1.9], ['c', '#8a5a36', x, 1.1, z, .06, 2.4, .06], ['k', '#fffaf0', x + .3, 1.5, z, .7, 1.7, .1]);
        else P.push(['s', '#c99d6a', x, -.5, z, 1.2, .5, 1], ['s', '#a97f50', x + .6, -.4, z + .4, .6, .4, .5]);
      } else P.push(['k', pick(['#6d3a50', '#7d4658', '#482139']), x, .6 + r(), z, 1.6 + r() * .6, 2.6 + r() * 2, 1.6, 0, r() * 3], ['s', '#ff8a1f', x + (x < 9 ? 1.4 : -1.4), -.45, z + 1.6, .9, .12, .7]);
    }
    const m = new THREE.Mesh(bake(P), toon); m.castShadow = false; this.sc.add(m); this.scn = m;
  }
  mk(id, team, lvl, name, me) {
    const c = CH[id], k = 1 + (lvl - 1) * .07, m = buildChar(id, me && !this.demo ? SV.hat[id] : Math.random() < .2 ? pick(Object.keys(HATS)) : null); this.sc.add(m);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.44, .56, 28), new THREE.MeshBasicMaterial({ color: me ? '#7dff8a' : this.mode !== 'molho' && team === 0 ? TEAL : RED, transparent: true, opacity: .9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; m.add(ring);
    return { c, id, team, lvl, k, name, me, m, x: 0, z: 0, kx: 0, kz: 0, dir: team ? 0 : Math.PI, hp: 1, max: c.hp * k, ammo: 3, sup: 0, last: -9, shotT: -9, kick: 0, dead: 0, slow: 0, stun: 0, pep: 0, inv: 1.5, ai: { t: 0, path: [], tx: 0, tz: 0, st: 1, re: 0 }, ko: 0, mv: 0 };
  }
  spawnAll() {
    const nm = ['Nonno Gino', 'Zé Lasanha', 'Tia Burrata', 'xX_Nhoque_Xx', 'Pestolino', 'Dona Focaccia', 'Calzone77', 'Bia Bruschetta', 'Risoto Jr', 'Cannolão'].sort(() => Math.random() - .5), L = SV.own[this.hero] || 1;
    const rest = CHARS.map(c => c.id).filter(i => i !== this.hero).sort(() => Math.random() - .5), n = this.mode === 'molho' ? 8 : 6;
    for (let i = 0; i < n; i++) this.f.push(this.mk(i ? rest[(i - 1) % rest.length] : this.hero, this.mode === 'molho' ? i : i < 3 ? 0 : 1, i ? clamp(L + (Math.random() * 3 | 0) - 1, 1, 9) : L, i ? nm[i] : 'Você', !i));
    this.me = this.f[0]; this.f.forEach((f, i) => this.place(f, i)); this.cx = this.me.x; this.cz = this.me.z;
  }
  place(f, i) {
    let x, z;
    if (this.mode === 'molho') { [x, z] = [[9, 27], [1, 21], [1, 7], [9, 1], [17, 7], [17, 21], [3, 14], [15, 14]][i]; }
    else { x = 9 + [0, -3, 3][i % 3]; z = f.team ? 1 : 27; }
    if (this.mode === 'pizza' && i % 3 === 0) z += f.team ? 2 : -2;
    if (this.blocked(x + .5, z + .5)) out: for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!this.blocked(x + a + .5, z + b + .5)) { x += a; z += b; break out; }
    Object.assign(f, { x: x + .5, z: z + .5, hp: f.max, ammo: 3, dead: 0, inv: 2, kx: 0, kz: 0, slow: 0, stun: 0, dash: null, dir: f.team && this.mode !== 'molho' ? 0 : Math.PI }); f.ai.path = []; f.m.visible = true;
  }
  say(s, c = W) { this.feed.push({ s, c, t: 2.4 }); if (this.feed.length > 3) this.feed.shift(); }
  puff(x, y, z, c, n = 6, v = 3, s = .14) { for (let i = 0; i < n; i++) { if (this.parts.length >= this.PN) this.parts.shift(); const a = rnd(6.28), k = rnd(v, v * .3); this.parts.push({ x, y, z, vx: Math.cos(a) * k, vz: Math.sin(a) * k, vy: rnd(v, 0), s: rnd(s, s * .5), l: rnd(.6, .3), m: .6, c: new THREE.Color(c) }); } }
  los(a, b) { const d = dist(a, b), n = Math.ceil(d * 3); for (let i = 1; i < n; i++)if (this.cell(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n) === '#') return false; return true; }
  seen(t, by) { return t.team === by.team || this.cell(t.x, t.z) !== 'b' || dist(t, by) < 2.3 || this.t - t.shotT < .8 || (this.mode !== 'molho' && this.f.some(o => o.team === by.team && !o.dead && dist(o, t) < 2.3)); }
  foe(f, r = 99) { let b = null, bd = r; for (const o of this.f) if (!o.dead && o.team !== f.team && this.seen(o, f)) { const d = dist(o, f) - (1 - o.hp / o.max); if (d < bd) { bd = d; b = o; } } return b; }
  bullet(f, a, o = {}) {
    const k = f.c.atk, m = new THREE.Mesh(geo(f.id + 'shot', f.c.shot), toon); m.add(new THREE.Mesh(geo(f.id + 'shot', f.c.shot, .03), inkM));
    const b = { f, team: f.team, a, m, x: f.x + Math.sin(a) * .5, z: f.z + Math.cos(a) * .5, sp: k.speed, left: k.range, dmg: k.dmg, r: k.r, hit: new Set(), age: 0, pierce: k.pierce, grow: k.grow, boom: k.boom, ...o };
    b.dmg *= f.k * (1 + f.pep * .1); m.rotation.y = a; if (o.big) m.scale.setScalar(o.big); this.sc.add(m); this.b.push(b); return b;
  }
  lob(f, x, z, dmg, r, delay = 0) { const b = this.bullet(f, Math.atan2(x - f.x, z - f.z), { dmg, r }); b.lob = { x0: f.x, z0: f.z, x1: clamp(x, .5, GW - .5), z1: clamp(z, .5, GH - .5), t: -delay, T: .35 + Math.hypot(x - f.x, z - f.z) * .07 }; b.m.visible = !delay; }
  attack(f, a, d) {
    if (f.dead || f.stun > 0 || f.dash || this.intro > 0) return false;
    if (this.pz?.by === f) { this.toss(f, a); return true; }
    if (f.ammo < 1 || this.t - f.shotT < .28) return false;
    const k = f.c.atk; f.ammo--; f.shotT = this.t; f.last = this.t; f.dir = a; f.kick = 1; f.inv = 0;
    if (k.lob) { const D = clamp(d ?? k.range, 1, k.range); this.lob(f, f.x + Math.sin(a) * D, f.z + Math.cos(a) * D, k.dmg, k.lob); }
    else for (let i = 0; i < k.n; i++) { const o = k.n > 1 ? (i / (k.n - 1) - .5) * k.spread : 0; if (k.burst) this.fx.push({ t: i * k.burst, go: () => f.dead || this.bullet(f, f.dir + (i % 2 ? 1 : -1) * k.spread * .3 * (i / k.n)) }); else this.bullet(f, a + o); }
    if (f.me) { Snd.p('shot'); this.shake = Math.max(this.shake, .05); } this.puff(f.x + Math.sin(a) * .6, .8, f.z + Math.cos(a) * .6, W, 3, 2, .12); return true;
  }
  fury(f, a, d) {
    if (f.dead || f.sup < 1 || f.stun > 0 || f.dash || this.intro > 0 || this.pz?.by === f) return false;
    const s = f.c.sup; f.sup = 0; f.shotT = f.last = this.t; f.dir = a; f.kick = 1.4; f.inv = 0; if (f.me) { this.stats.sup++; this.shake = .25; Snd.p('sup'); Snd.say(f.c.name); }
    this.txt.push({ x: f.x, z: f.z, y: 2.6, s: s.name + '!', c: f.c.c, t: 1.3, big: 1 });
    const near = (r, fn) => this.f.forEach(o => !o.dead && dist(o, f) < r && fn(o)), D = s.dmg * f.k * (1 + f.pep * .1);
    if (s.kind === 'blast') { near(s.range, o => { if (o.team === f.team) return; this.hurt(o, D, f); const q = dist(o, f) || 1; o.kx = (o.x - f.x) / q * 13; o.kz = (o.z - f.z) / q * 13; }); this.ring(f.x, f.z, s.range, '#fff'); this.puff(f.x, .8, f.z, '#ffd9e2', 30, 8, .32); Snd.p('boom'); }
    if (s.kind === 'dash') f.dash = { a, left: s.range, dmg: D, hit: new Set() };
    if (s.kind === 'beam') { const b = this.bullet(f, a, { dmg: s.dmg, left: s.range, sp: 34, r: .5, pierce: 1, ghost: 1, big: 2.4, trail: '#fff6b8' }); }
    if (s.kind === 'heal') { near(s.range, o => { if (o.team === f.team) this.heal(o, D); }); this.ring(f.x, f.z, s.range, '#7dff8a'); this.puff(f.x, .8, f.z, '#9dff9d', 24, 6, .2); }
    if (s.kind === 'cone') for (let i = 0; i < s.n; i++)this.bullet(f, a + (i / (s.n - 1) - .5) * .9, { dmg: s.dmg, left: s.range, sp: 10, r: .3, pierce: 1, boom: 0, slow: s.slow, trail: '#d9f5ff' });
    if (s.kind === 'ring') for (let i = 0; i < s.n; i++)this.bullet(f, a + i * 6.283 / s.n, { dmg: s.dmg, left: s.range, r: .24, big: 1.4 });
    if (s.kind === 'rain') { const L = clamp(d ?? s.range * .7, 2, s.range); for (let i = 0; i < s.n; i++) { const r = i ? 1.6 : 0; this.lob(f, f.x + Math.sin(a) * L + Math.sin(i * 1.257) * r, f.z + Math.cos(a) * L + Math.cos(i * 1.257) * r, s.dmg, 1.35, i * .11); } }
    if (s.kind === 'stun') { near(s.range, o => { if (o.team !== f.team) { this.hurt(o, D, f); o.stun = s.slow; } }); this.ring(f.x, f.z, s.range, '#ffd34a'); Snd.p('boom'); }
    return true;
  }
  ring(x, z, r, c) { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .2, z); this.sc.add(m); let t = 0; this.fx.push({ up: dt => { t += dt * 2.6; m.scale.setScalar(.2 + r * Math.min(1, t * 1.4)); m.material.opacity = 1 - t; if (t >= 1) { this.sc.remove(m); m.geometry.dispose(); m.material.dispose(); return true; } } }); }
  heal(f, v) { const h = Math.min(v, f.max - f.hp); if (h < 1) return; f.hp += h; this.txt.push({ x: f.x, z: f.z, y: 2, s: '+' + Math.round(h), c: '#8dff9a', t: .9 }); }
  hurt(o, d, by) {
    if (o.dead || o.inv > 0 || this.over) return; o.hp -= d; o.last = this.t; o.kick = Math.max(o.kick, .5);
    if (by) { by.sup = Math.min(1, by.sup + d / (by.k * 4200)); if (by.me) { if (by.sup >= 1 && !by.rdy) { by.rdy = 1; Snd.p('ready'); } this.stats.dmg += Math.min(d, d + Math.min(0, o.hp)); Snd.p('hit'); } }
    if (by?.me || o.me) { const t = this.txt.find(t => t.o === o && t.t > .55); if (t) { t.v += d; t.s = Math.round(t.v) + ''; t.t = .9; } else this.txt.push({ o, v: d, x: o.x + rnd(.3, -.3), z: o.z, y: 2, s: Math.round(d) + '', c: o.me ? '#ff8a6b' : W, t: .9 }); }
    if (o.me) { Snd.p('hurt'); this.shake = Math.max(this.shake, .14); }
    if (o.hp <= 0) this.kill(o, by);
  }
  kill(o, by) {
    o.hp = 0; o.dead = this.mode === 'molho' ? 1e9 : 4; o.m.visible = false; o.dash = null; this.puff(o.x, .9, o.z, o.c.c, 22, 6, .28); this.puff(o.x, .9, o.z, W, 8, 4, .2);
    if (this.pz?.by === o) { this.pz.by = null; this.pz.lock = .3; }
    if (by) { by.ko++; if (by.me) { this.stats.ko++; Snd.p('ko'); } } this.say((by ? by.name : 'O molho') + ' nocauteou ' + o.name, by?.team === 0 ? '#8ff0e8' : '#ffc0ae');
    if (this.mode === 'treta' && by) { this.score[by.team]++; if (this.score[by.team] >= 10) this.end(by.team === 0 ? 1 : 0); }
    if (this.mode === 'molho') {
      const pk = Math.min(4, o.pep + 1); if (by) { by.pep += pk; const old = by.max; by.max = by.c.hp * by.k * (1 + by.pep * .1); by.hp += by.max - old; }
      const al = this.f.filter(f => !f.dead); if (o.me) this.end(0, al.length + 1); else if (al.length === 1 && al[0].me) this.end(1, 1);
    }
  }
  toss(f, a) { const p = this.pz; p.by = null; p.x = f.x; p.z = f.z; p.vx = Math.sin(a) * 11; p.vz = Math.cos(a) * 11; p.lock = .35; p.last = f; f.shotT = this.t; f.dir = a; Snd.p('tap'); }
  end(win, place) { if (this.over) return; this.over = 1.8; this.win = win; this.place_ = place; Snd.p(win === 1 ? 'win' : win === 0 ? 'lose' : 'good'); }

  // ---------- bots ----------
  path(f, tx, tz) {
    const s = Math.floor(f.z) * GW + Math.floor(f.x), e = clamp(Math.floor(tz), 0, GH - 1) * GW + clamp(Math.floor(tx), 0, GW - 1), prev = new Int16Array(GW * GH).fill(-1), Q = [s]; prev[s] = s;
    const ok = (x, z) => x >= 0 && z >= 0 && x < GW && z < GH && this.g[z][x] !== '#' && this.g[z][x] !== '~'; let best = s, bd = 1e9;
    for (let i = 0; i < Q.length; i++) {
      const n = Q[i], x = n % GW, z = n / GW | 0, d = Math.hypot(x - e % GW, z - (e / GW | 0)); if (d < bd) { bd = d; best = n; } if (n === e) break;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Z = z + b, k = Z * GW + X; if (ok(X, Z) && prev[k] < 0 && (!a || !b || (ok(X, z) && ok(x, Z)))) { prev[k] = n; Q.push(k); } }
    }
    const out = []; for (let n = best; n !== s; n = prev[n]) out.push([n % GW + .5, (n / GW | 0) + .5]); return out.reverse();
  }
  brain(f, dt) {
    const A = f.ai, k = f.c.atk, sk = clamp(.35 + SV.fame / 1400, .35, .95), e = this.foe(f, 11); A.t -= dt; A.re -= dt;
    const low = f.hp / f.max < .32, carry = this.pz?.by === f;
    if (A.t <= 0) {
      A.t = rnd(.7, .35); A.st = Math.random() < .3 ? -A.st : A.st; let gx, gz;
      if (this.mode === 'pizza') {
        const P = this.pz, h = f.team ? 1.9 : 27.1;
        if (carry) { gx = 9.5; gz = h; } else if (P.by && P.by.team === f.team) { gx = P.by.x + A.st * 2; gz = P.by.z + (f.team ? 2 : -2); } else { gx = P.x; gz = P.z; if (!P.by && this.f.indexOf(f) % 3 === 2 && e) { gx = e.x; gz = e.z; } }
      } else if (e) { gx = e.x; gz = e.z; } else if (this.mode === 'molho') { const p = this.pick.filter(p => Math.hypot(p.x - 9.5, p.z - 14.5) < this.safe - 1).sort((a, b) => dist(a, f) - dist(b, f))[0]; gx = p ? p.x : 9.5 + rnd(4, -4); gz = p ? p.z : 14.5 + rnd(4, -4); } else { gx = 9.5 + rnd(6, -6); gz = 14.5 + rnd(7, -7); }
      if (low && !carry && e) { const q = dist(f, e) || 1; gx = f.x + (f.x - e.x) / q * 5; gz = f.z + (f.z - e.z) / q * 5; }
      if (this.mode === 'molho' && Math.hypot(f.x - 9.5, f.z - 14.5) > this.safe - 1.5) { gx = 9.5; gz = 14.5; }
      A.path = this.path(f, gx, gz);
    }
    let mx = 0, mz = 0; while (A.path.length && Math.hypot(A.path[0][0] - f.x, A.path[0][1] - f.z) < .25) A.path.shift();
    const inSauce = this.mode === 'molho' && Math.hypot(f.x - 9.5, f.z - 14.5) > this.safe - 1;
    const d = e ? dist(f, e) : 99, L = e && (k.lob || this.los(f, e));
    if (e && L && !low && !carry && !inSauce && d < k.range * .8 && !(this.pz && !this.pz.by && dist(f, this.pz) < 5)) { const a = Math.atan2(e.x - f.x, e.z - f.z), w = d < k.range * .5 ? -.6 : .2; mx = Math.sin(a) * w + Math.cos(a) * A.st; mz = Math.cos(a) * w - Math.sin(a) * A.st; }
    else if (A.path[0]) { mx = A.path[0][0] - f.x; mz = A.path[0][1] - f.z; }
    if (e && L && A.re <= 0 && !carry) {
      const ld = k.lob ? .5 : d / k.speed, a = Math.atan2(e.x + e.mx * ld * sk - f.x, e.z + e.mz * ld * sk - f.z) + rnd(.5, -.5) * (1 - sk);
      const sr = f.c.sup.kind === 'beam' ? 10 : f.c.sup.range * .85;
      if (f.sup >= 1 && (f.c.sup.kind === 'heal' ? f.hp < f.max * .6 : d < sr)) { this.fury(f, a, d); A.re = .5; }
      else if (d < k.range * .95) { if (this.attack(f, a, d)) A.re = rnd(1.5, .5) * (1.3 - sk * .6); }
    }
    return [mx, mz];
  }

  step(dt) {
    this.t += dt; if (this.intro > 0) { this.intro -= dt; } else if (!this.over) { this.time -= dt; if (this.time <= 0) { const [a, b] = this.score; this.end(a > b ? 1 : a < b ? 0 : .5); } }
    for (const f of this.f) {
      if (f.dead) { f.dead -= dt; if (f.dead <= 0) this.place(f, this.f.indexOf(f)); else continue; }
      f.inv -= dt; f.slow -= dt; f.stun -= dt; f.kick = Math.max(0, f.kick - dt * 6); if (f.sup < 1) f.rdy = 0;
      f.ammo = Math.min(3, f.ammo + dt / f.c.atk.reload); if (this.t - f.last > 3 && f.hp < f.max) f.hp = Math.min(f.max, f.hp + f.max * .14 * dt);
      let mx = 0, mz = 0; if (this.intro <= 0 && !this.over && f.stun <= 0) [mx, mz] = f.me && !this.demo ? this.input() : this.brain(f, dt);
      const l = Math.hypot(mx, mz); if (l > 1 || (!f.me && l > .01)) { mx /= l; mz /= l; } const sp = f.c.sp * (f.slow > 0 ? .5 : 1) * (this.pz?.by === f ? .68 : 1);
      f.mx = mx * sp; f.mz = mz * sp; f.mv = l > .08 ? 1 : 0; let vx = f.mx + f.kx, vz = f.mz + f.kz; f.kx *= Math.exp(-7 * dt); f.kz *= Math.exp(-7 * dt);
      if (f.dash) { const D = f.dash; vx = Math.sin(D.a) * 15; vz = Math.cos(D.a) * 15; D.left -= 15 * dt; f.mv = 1; this.puff(f.x, .3, f.z, '#fff2a8', 1, 2, .2); for (const o of this.f) if (!o.dead && o.team !== f.team && !D.hit.has(o) && dist(o, f) < 1.1) { D.hit.add(o); this.hurt(o, D.dmg, f); o.kx = Math.sin(D.a) * 9; o.kz = Math.cos(D.a) * 9; } if (D.left <= 0) f.dash = null; }
      const nx = f.x + vx * dt, nz = f.z + vz * dt; let bl = 0; if (!this.blocked(nx, f.z)) f.x = nx; else bl++; if (!this.blocked(f.x, nz)) f.z = nz; else bl++; if (f.dash && bl === 2) f.dash = null;
      if (bl && f.me && l > .3) { const s = Math.round(f.x - .5) + .5 - f.x, t = Math.round(f.z - .5) + .5 - f.z; if (Math.abs(mz) > Math.abs(mx) * 2 && !this.solid(f.x + s, f.z + Math.sign(mz) * .6) && !this.blocked(f.x + s * .15, f.z)) f.x += Math.sign(s) * Math.min(Math.abs(s), sp * .6 * dt); else if (Math.abs(mx) > Math.abs(mz) * 2 && !this.solid(f.x + Math.sign(mx) * .6, f.z + t) && !this.blocked(f.x, f.z + t * .15)) f.z += Math.sign(t) * Math.min(Math.abs(t), sp * .6 * dt); }
      if (this.t - f.shotT > .35 && l > .08) { let d = Math.atan2(mx, mz) - f.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); f.dir += d * Math.min(1, dt * 14); }
      if (this.mode === 'molho' && !this.over) { if (Math.hypot(f.x - 9.5, f.z - 14.5) > this.safe) { f.burn = (f.burn || 0) + dt; if (f.burn > .5) { f.burn = 0; f.inv = 0; this.hurt(f, 380 + this.t * 5, null); if (f.dead) continue; } } for (const p of this.pick) if (!p.got && dist(p, f) < .75) { p.got = 1; this.sc.remove(p.m); f.pep++; const o = f.max; f.max = f.c.hp * f.k * (1 + f.pep * .1); f.hp += f.max - o; if (f.me) Snd.p('good'); this.txt.push({ x: f.x, z: f.z, y: 2.3, s: 'Mais forte!', c: '#ffb08a', t: 1 }); } }
      f.m.position.set(f.x, 0, f.z); f.m.rotation.y = f.dir + (f.stun > 0 ? Math.sin(this.t * 16) * 1.2 : 0);
      const vis = this.seen(f, this.me); f.m.visible = vis; if (vis && f.inv > 0 && this.intro <= 0) f.m.visible = (this.t * 12 | 0) % 3 > 0;
      animChar(f.m, this.t + f.team, f.mv || f.stun > 0, dt, f.kick);
    }
    this.pick = this.pick.filter(p => !p.got); this.pick.forEach(p => { p.m.rotation.y += dt * 2; p.m.position.y = .15 + Math.sin(this.t * 3 + p.x) * .08; });
    this.bullets(dt); this.pizza(dt);
    this.fx = this.fx.filter(e => e.up ? !e.up(dt) : (e.t -= dt) > 0 || (e.go(), false));
    if (this.sauce) { if (this.intro <= 0) this.safe = Math.max(1.2, 17.5 - Math.max(0, this.t - 14) * .15); this.sauce.material.uniforms.R.value = this.safe; this.sauce.material.uniforms.T.value = this.t; }
    this.soup.position.y = Math.sin(this.t * 1.6) * .015;
    const o = this._o ||= new THREE.Object3D(); let ch = 0;
    this.bush.forEach(([x, z], i) => { const near = !this.me.dead && Math.hypot(x + .5 - this.me.x, z + .5 - this.me.z) < 1.5, t = near ? .42 : 1; if (Math.abs(this.bushH[i] - t) > .01) { this.bushH[i] += (t - this.bushH[i]) * Math.min(1, dt * 10); o.position.set(x + .5, 0, z + .5); o.rotation.y = ((x * 3 + z * 5) % 4) * 1.5708; o.scale.set(1, this.bushH[i], 1); o.updateMatrix(); this.bushM.setMatrixAt(i, o.matrix); ch = 1; } }); if (ch) this.bushM.instanceMatrix.needsUpdate = true;
    this.parts = this.parts.filter(p => (p.l -= dt) > 0); o.rotation.y = 0;
    for (let i = 0; i < this.parts.length; i++) { const p = this.parts[i]; p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(.08, p.y + p.vy * dt); p.vy -= 9 * dt; o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.s * Math.min(1, p.l / p.m * 1.6)); o.updateMatrix(); this.pm.setMatrixAt(i, o.matrix); this.pm.setColorAt(i, p.c); }
    this.pm.count = this.parts.length; this.pm.instanceMatrix.needsUpdate = true; if (this.pm.instanceColor) this.pm.instanceColor.needsUpdate = true;
    this.txt = this.txt.filter(t => (t.t -= dt) > 0); this.feed = this.feed.filter(t => (t.t -= dt) > 0); this.shake = Math.max(0, this.shake - dt * .8);
    if (this.over) { this.over -= dt; if (this.over <= 0 && !this.done) { this.done = 1; this.onEnd(this); } }
  }
  bullets(dt) {
    this.b = this.b.filter(b => {
      b.age += dt; const kill = () => { this.sc.remove(b.m); return false; };
      if (b.lob) { const L = b.lob; L.t += dt; if (L.t < 0) return true; b.m.visible = true; const u = L.t / L.T; b.m.position.set(L.x0 + (L.x1 - L.x0) * u, .8 * (1 - u) + Math.sin(Math.min(1, u) * 3.14) * 2.8, L.z0 + (L.z1 - L.z0) * u); b.m.rotation.x += dt * 9; if (u >= 1) { this.ring(L.x1, L.z1, b.r, '#fff4d6'); this.puff(L.x1, .4, L.z1, b.f.c.c, 10, 5, .22); if (b.f.me) Snd.p('boom'); for (const o of this.f) if (!o.dead && o.team !== b.team && Math.hypot(o.x - L.x1, o.z - L.z1) < b.r + .3) this.hurt(o, b.dmg, b.f); return kill(); } return true; }
      if (b.ret) { const d = Math.hypot(b.f.x - b.x, b.f.z - b.z); if (d < .6 || b.f.dead) return kill(); b.a = Math.atan2(b.f.x - b.x, b.f.z - b.z); }
      const s = b.sp * dt, n = Math.ceil(s / .3); b.left -= s; if (b.grow) { b.r += b.grow * s; b.m.scale.setScalar(b.r / .35); }
      for (let i = 0; i < n; i++) {
        b.x += Math.sin(b.a) * s / n; b.z += Math.cos(b.a) * s / n; const out = b.x < 0 || b.z < 0 || b.x > GW || b.z > GH;
        if (!b.ret && (out || (!b.ghost && this.cell(b.x, b.z) === '#'))) { this.puff(b.x, .7, b.z, b.f.c.c, 4, 3, .12); if (b.boom) { b.ret = 1; b.hit.clear(); break; } return kill(); }
        for (const o of this.f) if (!o.dead && o.team !== b.team && !b.hit.has(o) && Math.hypot(o.x - b.x, o.z - b.z) < b.r + .4) { b.hit.add(o); this.hurt(o, b.dmg, b.f); if (b.slow) o.slow = b.slow; this.puff(b.x, .8, b.z, b.f.c.c, 5, 4, .14); if (!b.pierce && !b.boom) return kill(); }
      }
      if (b.left <= 0 && !b.ret) { if (b.boom) { b.ret = 1; b.hit.clear(); } else return kill(); }
      if (b.trail) this.puff(b.x, .8, b.z, b.trail, 2, 1, .2);
      b.m.position.set(b.x, .75, b.z); b.m.rotation.y = b.boom || b.f.id === 'lumacone' || b.f.id === 'tartaruga' ? b.age * 18 : b.a; return true;
    });
  }
  pizza(dt) {
    const p = this.pz; if (!p) return; p.lock -= dt;
    if (p.by) {
      p.x = p.by.x; p.z = p.by.z; p.m.position.set(p.x, TOP[p.by.id][0] + .25, p.z);
      const t = p.by.team, h = t ? .9 : 28.1; if (Math.hypot(p.x - 9.5, p.z - h) < 1.9 && !this.over) { this.score[t]++; if (p.by.me) this.stats.pizza++; this.say(p.by.name + ' assou uma pizza!', t ? '#ffc0ae' : '#8ff0e8'); this.puff(9.5, 1, h, '#ffc233', 36, 8, .3); Snd.p(t ? 'bad' : 'win'); this.shake = .25; Object.assign(p, { by: null, x: 9.5, z: 14.5, vx: 0, vz: 0, lock: 1.5 }); if (this.score[t] >= 3) this.end(t ? 0 : 1); }
    } else {
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; if (this.cell(nx, p.z) === '#') p.vx *= -.5; else p.x = nx; if (this.cell(p.x, nz) === '#') p.vz *= -.5; else p.z = nz; const k = Math.exp(-2.4 * dt); p.vx *= k; p.vz *= k;
      const sp = Math.hypot(p.vx, p.vz); if (sp < .6 && this.cell(p.x, p.z) === '~') { p.vx += (9.5 - p.x) * dt * 4; p.vz += (14.5 - p.z) * dt * 4; }
      p.m.position.set(p.x, .12 + Math.abs(Math.sin(this.t * 3)) * .15, p.z); if (this.over || this.intro > 0) return;
      for (const f of this.f) if (!f.dead && dist(f, p) < .85 && (p.lock <= 0 || (p.last && f !== p.last && sp > 1))) { p.by = f; if (f.me) Snd.p('good'); this.say(f.name + ' pegou a pizza', f.team ? '#ffc0ae' : '#8ff0e8'); f.ai.t = 0; break; }
    }
    p.m.rotation.y += dt * (p.by ? 1 : 2 + Math.hypot(p.vx, p.vz));
  }
  input() {
    const K = pad.keys; let x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), z = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
    if (pad.mv) { x = pad.mv.dx / 46; z = pad.mv.dy / 46; if (Math.hypot(x, z) < .18) x = z = 0; } return [x, z];
  }
  auto(sup) { const f = this.me, r = sup ? f.c.sup.range : f.c.atk.range, e = this.foe(f, r + 1.5); if (!e) return [f.dir, r * .7]; const d = dist(f, e), L = f.c.atk.lob ? .5 : d / f.c.atk.speed; return [Math.atan2(e.x + e.mx * L * .7 - f.x, e.z + e.mz * L * .7 - f.z), d]; }
  release(s, sup) {
    const f = this.me, l = Math.hypot(s.dx, s.dy); let a, d; if (s.max > 14 && l <= 14) return; // voltou ao centro: cancela
    if (l <= 14) [a, d] = this.auto(sup); else { a = Math.atan2(s.dx, s.dy); d = Math.min(1, l / 52) * (sup ? f.c.sup : f.c.atk).range; } sup ? this.fury(f, a, d) : this.attack(f, a, d);
  }
  view(dt) {
    const v = Math.tan(cam.fov * Math.PI / 360), W_ = 11.5, D = Math.max(W_ / (2 * v * cam.aspect), 12.5 / (2 * v)), d = Math.min(D, 38);
    const hw = d * v * cam.aspect, lim = Math.max(0, GW / 2 + 1.2 - hw); const tx = clamp(this.me.x, 9.5 - lim, 9.5 + lim), tz = clamp(this.me.z, 5, GH - 4); const k = Math.min(1, dt * 7);
    this.cx += (tx - this.cx) * k; this.cz += (tz - this.cz) * k; const s = this.shake, sx = rnd(s, -s), sz = rnd(s, -s);
    cam.clearViewOffset(); cam.position.set(this.cx + sx, d * .84, this.cz + d * .54 + sz); cam.lookAt(this.cx + sx, 0, this.cz + sz); this.sun.position.set(this.cx - 5, 14, this.cz + 5); this.sun.target.position.set(this.cx, 0, this.cz);
  }
  scr(x, y, z) { const v = this._v ||= new THREE.Vector3(); v.set(x, y, z).project(cam); return [(v.x + 1) * VW / 2, (1 - v.y) * VH / 2]; }
  hud() {
    const c = cx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, VW, VH); c.textAlign = 'center'; c.lineJoin = 'round';
    const T = (s, x, y, z, col = W, w = 4) => { c.font = `${z}px "Bowlby One",Impact,sans-serif`; c.lineWidth = w; c.strokeStyle = '#2a0f26'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
    const me = this.me, aim = pad.sup && me.sup >= 1 ? [pad.sup, 1] : pad.aim ? [pad.aim, 0] : null;
    if (aim && !me.dead && Math.hypot(aim[0].dx, aim[0].dy) > 14) {
      const [s, sp] = aim, a = Math.atan2(s.dx, s.dy), S = me.c.sup, k = me.c.atk, r = sp ? S.range : k.range, P = (d, o, e = 0) => this.scr(me.x + Math.sin(a + e) * d + Math.cos(a) * o, .1, me.z + Math.cos(a + e) * d - Math.sin(a) * o); c.fillStyle = sp ? 'rgba(255,194,51,.5)' : 'rgba(255,255,255,.42)'; c.beginPath();
      const circ = (X, Z, q) => { for (let i = 0; i <= 28; i++)c.lineTo(...this.scr(X + Math.cos(i * .2244) * q, .1, Z + Math.sin(i * .2244) * q)); };
      if (sp && ['blast', 'heal', 'stun', 'ring'].includes(S.kind)) circ(me.x, me.z, r); else if (sp ? S.kind === 'rain' : k.lob) { const d = Math.max(1, Math.min(1, Math.hypot(s.dx, s.dy) / 52) * r); circ(me.x + Math.sin(a) * d, me.z + Math.cos(a) * d, sp ? 2.6 : k.lob); }
      else { const w = sp ? (S.kind === 'cone' ? .9 : 0) : k.burst ? 0 : k.spread; if (w) { c.moveTo(...P(0, 0)); for (let i = 0; i <= 10; i++)c.lineTo(...P(r, 0, (i / 10 - .5) * w)); } else { const b = sp ? .5 : Math.max(.25, k.r); [[0, -b], [r, -b - (k.grow || 0) * r], [r, b + (k.grow || 0) * r], [0, b]].forEach(p => c.lineTo(...P(...p))); } } c.fill();
    }
    for (const f of this.f) {
      if (f.dead || !this.seen(f, me)) continue; const [x, y] = this.scr(f.x, TOP[f.id][0] + .55 + (this.pz?.by === f ? .4 : 0), f.z), w = 54, al = this.mode !== 'molho' && f.team === 0;
      c.fillStyle = '#2a0f26'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2 - 2, y - 2, w + 4, 12, 4) : c.rect(x - w / 2 - 2, y - 2, w + 4, 12); c.fill(); c.fillStyle = f.me ? '#69e06f' : al ? TEAL : RED; c.fillRect(x - w / 2, y, w * f.hp / f.max, 8);
      c.font = '700 12px "Baloo 2",sans-serif'; c.lineWidth = 3; c.strokeStyle = '#2a0f26'; c.strokeText(f.name, x, y - 5); c.fillStyle = f.me ? '#c5ffc8' : al ? '#b5fff8' : '#ffd0c2'; c.fillText(f.name, x, y - 5);
      if (f.pep) T('+' + f.pep, x + w / 2 + 14, y + 9, 12, '#ff9a6b', 3);
      if (f.me) for (let i = 0; i < 3; i++) { const q = clamp(f.ammo - i, 0, 1); c.fillStyle = '#2a0f26'; c.fillRect(x - w / 2 - 2 + i * 19, y + 10, 19, 8); c.fillStyle = q >= 1 ? '#ffb21f' : '#9a6a3a'; c.fillRect(x - w / 2 + i * 19, y + 11, 16 * q, 5); }
    }
    for (const t of this.txt) { const [x, y] = this.scr(t.x, t.y + (1 - t.t) * .7, t.z); c.globalAlpha = Math.min(1, t.t * 3); T(t.s, x, y, t.big ? 19 : 15, t.c); c.globalAlpha = 1; }
    if (this.pz) { const p = this.pz, [x, y] = this.scr(p.x, 1, p.z); if (x < 20 || x > VW - 20 || y < 70 || y > VH - 20) { const X = clamp(x, 32, VW - 32), Y = clamp(y, 96, VH - 36); c.fillStyle = '#ffc233'; c.strokeStyle = '#2a0f26'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 14, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#e2381b'; for (const [a, b] of [[-4, -3], [5, -1], [-1, 6]]) { c.beginPath(); c.arc(X + a, Y + b, 3, 0, 7); c.fill(); } } }
    // analógicos
    const B = this.btn(), stick = (x, y, s, r, col) => { c.globalAlpha = s ? .95 : .6; c.fillStyle = 'rgba(42,15,38,.38)'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); let X = x, Y = y; if (s) { const l = Math.hypot(s.dx, s.dy), k = l > r ? r / l : 1; X += s.dx * k; Y += s.dy * k; } c.fillStyle = col; c.strokeStyle = '#2a0f26'; c.beginPath(); c.arc(X, Y, r * .48, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1; return [X, Y]; };
    stick(pad.mv ? pad.mv.x : B.mv[0], pad.mv ? pad.mv.y : B.mv[1], pad.mv, 50, TEAL); { const [X, Y] = stick(pad.aim ? pad.aim.x : B.aim[0], pad.aim ? pad.aim.y : B.aim[1], pad.aim, 50, RED); c.strokeStyle = W; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 8, 0, 7); c.moveTo(X - 13, Y); c.lineTo(X + 13, Y); c.moveTo(X, Y - 13); c.lineTo(X, Y + 13); c.stroke(); }
    { const r = B.r, rd = me.sup >= 1; let [x, y] = B.sup; if (rd) { c.fillStyle = 'rgba(255,194,51,.4)'; c.beginPath(); c.arc(x, y, r + 6 + Math.sin(this.t * 7) * 4, 0, 7); c.fill(); } c.fillStyle = 'rgba(42,15,38,.6)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#ffc233'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r - 3, -1.571, -1.571 + 6.283 * me.sup); c.stroke(); if (pad.sup) { const l = Math.hypot(pad.sup.dx, pad.sup.dy), k = l > 40 ? 40 / l : 1; x += pad.sup.dx * k; y += pad.sup.dy * k; } c.fillStyle = rd ? '#ffc233' : '#8b6a74'; c.beginPath(); c.arc(x, y, r - 10, 0, 7); c.fill(); c.fillStyle = rd ? '#c9281a' : '#54384a'; c.beginPath(); c.moveTo(x + 3, y - 14); c.quadraticCurveTo(x + 15, y, x + 7, y + 11); c.quadraticCurveTo(x, y + 16, x - 7, y + 11); c.quadraticCurveTo(x - 14, y + 2, x - 5, y - 5); c.quadraticCurveTo(x, y, x + 3, y - 14); c.fill(); }
    this.feed.forEach((t, i) => { c.globalAlpha = Math.min(1, t.t * 2); c.font = '700 14px "Baloo 2",sans-serif'; c.lineWidth = 4; c.strokeStyle = '#2a0f26'; c.strokeText(t.s, VW / 2, 94 + i * 19); c.fillStyle = t.c; c.fillText(t.s, VW / 2, 94 + i * 19); c.globalAlpha = 1; });
    const big = Math.min(46, VW / 9);
    if (this.intro > 0) { T(this.intro > .7 ? MODES[this.mode].n : 'Mangia!', VW / 2, VH * .36, big, this.intro > .7 ? W : '#ffc233', 9); if (this.intro > .7) { c.font = '700 16px "Baloo 2",sans-serif'; const ws = MODES[this.mode].d.split(' '); let l = '', y = VH * .36 + 30; c.lineWidth = 5; c.strokeStyle = '#2a0f26'; const o = s => { c.strokeText(s, VW / 2, y); c.fillStyle = W; c.fillText(s, VW / 2, y); y += 21; }; for (const w of ws) { if (c.measureText(l + w).width > Math.min(VW - 40, 420)) { o(l); l = ''; } l += w + ' '; } o(l); } }
    else if (this.over) T(this.win === 1 ? 'Vitória!' : this.win ? 'Empate' : this.mode === 'molho' ? this.place_ + 'º lugar' : 'Derrota', VW / 2, VH * .4, big * 1.15, this.win === 1 ? '#ffc233' : W, 10);
    else if (me.dead) { T('Nocauteado', VW / 2, VH * .4, big * .8, '#ff9a7d', 8); T('Volta em ' + Math.ceil(me.dead), VW / 2, VH * .4 + 34, 20); }
    if (!SV.tut && this.intro <= 0 && this.t < 12 && !this.over) { T('Ande aqui', B.mv[0], B.mv[1] - 66, 14, '#b5fff8'); T(me.ammo < 3 ? 'Arraste para mirar' : 'Toque e atire', Math.min(B.aim[0], VW - 98), B.sup[1] - B.r - 16, 14, '#ffd0c2'); }
  }
  btn() { const b = VH - (VH < 480 ? 74 : 104); return { mv: [VW < 560 ? 82 : 110, b], aim: [VW - (VW < 560 ? 76 : 100), b], sup: VH < 480 ? [VW - 212, b + 18] : [VW - (VW < 560 ? 172 : 212), b + 42], r: 34 }; }
  free() { this.sc.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !Object.values(geoCache).includes(o.geometry)) o.geometry.dispose(); if (o.material && o.material !== toon && o.material !== inkM) { o.material.map?.dispose(); o.material.dispose(); } }); }
}

// ---------- toque, mouse e teclado ----------
ov.addEventListener('pointerdown', e => {
  if (!G || G.over) return; e.preventDefault(); Snd.init(); const x = e.clientX, y = e.clientY; if (e.pointerType === 'mouse') { const s = mouse(e); G.release({ ...s, max: 99 }, e.button === 2); return; }
  const B = G.btn(), s = { id: e.pointerId, x, y, dx: 0, dy: 0, max: 0 }; try { ov.setPointerCapture(e.pointerId); } catch { }
  if (Math.hypot(x - B.sup[0], y - B.sup[1]) < B.r + 12 && !pad.sup) { s.x = B.sup[0]; s.y = B.sup[1]; pad.sup = s; } else if (x < VW / 2) { if (!pad.mv) pad.mv = s; } else if (!pad.aim) pad.aim = s;
});
const mouse = e => { const p = G.scr(G.me.x, .6, G.me.z), k = G.scr(G.me.x + 1, .6, G.me.z)[0] - p[0]; return { dx: (e.clientX - p[0]) / k * 52 / G.me.c.atk.range, dy: (e.clientY - p[1]) / k * 52 / G.me.c.atk.range }; };
ov.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pad.mouse = e; for (const k of ['mv', 'aim', 'sup']) { const s = pad[k]; if (s && s.id === e.pointerId) { s.dx = e.clientX - s.x; s.dy = e.clientY - s.y; s.max = Math.max(s.max, Math.hypot(s.dx, s.dy)); if (k === 'mv') { const l = Math.hypot(s.dx, s.dy); if (l > 62) { s.x += s.dx * (1 - 62 / l); s.y += s.dy * (1 - 62 / l); s.dx *= 62 / l; s.dy *= 62 / l; } } } } });
const up = (e, c) => { for (const k of ['mv', 'aim', 'sup']) { const s = pad[k]; if (s && s.id === e.pointerId) { pad[k] = null; if (k !== 'mv' && G && !c) G.release(s, k === 'sup'); } } };
ov.addEventListener('pointerup', e => up(e)); ov.addEventListener('pointercancel', e => up(e, 1)); ov.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { pad.keys[e.code] = 1; if (G && e.code === 'Space') { e.preventDefault(); G.release(pad.mouse ? { ...mouse(pad.mouse), max: 99 } : { dx: 0, dy: 0, max: 0 }, true); } }); addEventListener('keyup', e => delete pad.keys[e.code]); addEventListener('blur', () => { pad.keys = {}; pad.mv = pad.aim = pad.sup = null; });

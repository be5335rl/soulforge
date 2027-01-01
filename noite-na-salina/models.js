// Modelos 3D feitos de formas simples, com contorno de tinta. Olham para +Z, pés em y=0, medidas em metros.
const INK = '#0b1c1d', BONE = '#f3efe2';
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
inkMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.028;'); };
class Model {
  constructor() { this.g = new THREE.Group(); this.mats = {}; this.legs = []; this.arms = []; this.extra = () => {}; }
  mat(col, glow) { const k = col + (glow ? 'g' : ''); return this.mats[k] || (this.mats[k] = glow ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshPhongMaterial({ color: col, shininess: 8 })); }
  add(geo, col, x = 0, y = 0, z = 0, o = {}) { // o: p pai, s escala, r rotação, glow, flat
    const m = new THREE.Mesh(geo, this.mat(col, o.glow)); m.position.set(x, y, z); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r); m.castShadow = !o.flat; (o.p || this.g).add(m);
    if (!o.flat) { const k = new THREE.Mesh(geo, inkMat); m.add(k); } return m;
  }
  ball(col, x, y, z, rx, ry = rx, rz = rx, o = {}) { return this.add(new THREE.SphereGeometry(1, 20, 14), col, x, y, z, { ...o, s: [rx, ry, rz], flat: o.flat ?? rx < .3 }); }
  box(col, x, y, z, w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, o); }
  cyl(col, x, y, z, a, b, h, o = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, o.n || 18), col, x, y, z, o); }
  rod(col, a, b, r, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = this.cyl(col, 0, 0, 0, o.r1 ?? r, r, A.distanceTo(B), { ...o, n: o.n || 10 }); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; }
  pivot(x, y, z, list, phase = 0) { const p = new THREE.Group(); p.position.set(x, y, z); p.userData.ph = phase; this.g.add(p); if (list) list.push(p); return p; }
  tick(t, step, moving, amp = .65) { for (const l of this.legs) l.rotation.x = moving ? Math.sin(step + l.userData.ph) * amp : l.rotation.x * .8; for (const a of this.arms) a.rotation.x = moving ? Math.sin(step + a.userData.ph) * amp * .7 : Math.sin(t * 1.6 + a.userData.ph) * .06; this.extra(t, step, moving); }
  ghost(v) { if (this.gh === v) return; this.gh = v; for (const k in this.mats) { const m = this.mats[k]; m.transparent = v < 1; m.opacity = v; m.needsUpdate = true; } this.g.traverse(o => { if (o.material === inkMat) o.visible = v === 1; }); }
}
const BUILD = {
  inquilino() {
    const m = new Model(), P = Math.PI;
    for (const d of [-1, 1]) { const l = m.pivot(d * .17, .95, 0, m.legs, d > 0 ? P : 0); m.rod('#3b2230', [0, 0, 0], [0, -.85, 0], .085, { p: l }); m.ball('#3b2230', 0, -.88, .1, .11, .07, .22, { p: l, flat: false }); }
    m.cyl('#d9a93a', 0, 1.25, 0, .27, .56, 1.15, { n: 14 });
    for (let y = 0; y < 5; y++) for (let i = 0; i < 8; i++) { const a = (i + y % 2 * .5) * P / 4, r = .52 - y * .055; m.ball('#8c2f3a', Math.sin(a) * r, .84 + y * .2, Math.cos(a) * r, .05, .05, .03, { r: [0, a, 0] }); m.ball('#55723c', Math.sin(a + .13) * r, .79 + y * .2, Math.cos(a + .13) * r, .035, .025, .02); }
    m.cyl('#8c2f3a', 0, 1.84, 0, .16, .33, .13); m.cyl('#cdb9a0', 0, 1.95, 0, .07, .08, .2);
    const L = m.pivot(-.3, 1.75, 0, m.arms, 0), R = m.pivot(.3, 1.75, 0, m.arms, P);
    m.rod('#d9a93a', [0, 0, 0], [-.2, -.55, .05], .085, { p: L }); m.rod('#d9a93a', [-.2, -.55, .05], [-.16, -.92, .22], .07, { p: L }); for (const a of [-.08, 0, .08]) m.rod('#cdb9a0', [-.16, -.92, .22], [-.16 + a, -1.3, .32], .018, { p: L, flat: true });
    m.rod('#d9a93a', [0, 0, 0], [.22, -.4, .18], .085, { p: R }); m.rod('#d9a93a', [.22, -.4, .18], [.26, -.55, .55], .07, { p: R });
    const ring = new THREE.Group(); ring.position.set(.26, -.6, .62); R.add(ring); m.add(new THREE.TorusGeometry(.13, .02, 8, 20), '#e8d48b', 0, 0, 0, { p: ring, flat: true });
    for (const [x, h] of [[-.1, .42], [0, .6], [.1, .46]]) { m.rod('#e8d48b', [x, -.12, 0], [x * 1.4, -h, 0], .02, { p: ring, flat: true }); m.box('#e8d48b', x * 1.4 + .05, -h + .02, 0, .1, .04, .03, { p: ring, flat: true }); m.box('#e8d48b', x * 1.4 + .04, -h + .1, 0, .08, .04, .03, { p: ring, flat: true }); }
    const h = m.pivot(0, 2.42, 0); m.ball('#b9822c', 0, 0, 0, .36, .52, .17, { p: h, flat: false }); m.ball('#e6bb55', 0, 0, .05, .28, .43, .16, { p: h, flat: true });
    m.ball(INK, 0, .08, .17, .13, .13, .07, { p: h }); m.add(new THREE.CylinderGeometry(.05, .12, .34, 4), INK, 0, -.13, .18, { p: h, flat: true, s: [1, 1, .4], r: [0, 0, 0] }); const eye = m.ball('#ff6a4f', 0, .08, .24, .045, .045, .03, { p: h, glow: true });
    for (const y of [-.36, .36]) m.ball('#6d4a17', 0, y, .14, .04, .04, .04, { p: h });
    m.extra = t => { ring.rotation.z = Math.sin(t * 3) * .25; h.rotation.z = Math.sin(t * .9) * .09; eye.position.x = Math.sin(t * 1.3) * .05; }; m.h = 2.95; return m;
  },
  garca() {
    const m = new Model(), P = Math.PI;
    for (const d of [-1, 1]) { const l = m.pivot(d * .28, 2.35, 0, m.legs, d > 0 ? P : 0); m.rod('#d8745c', [0, 0, 0], [0, -1.1, -.28], .065, { p: l }); m.ball('#d8745c', 0, -1.1, -.28, .1, .1, .1, { p: l }); m.rod('#d8745c', [0, -1.1, -.28], [0, -2.28, 0], .05, { p: l }); for (const a of [-.5, 0, .5]) m.rod('#d8745c', [0, -2.28, 0], [Math.sin(a) * .5, -2.31, Math.cos(a) * .5], .035, { p: l, flat: true }); }
    m.ball('#587f7c', 0, 2.75, -.15, .58, .55, .95);
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) m.add(new THREE.ConeGeometry(.17, 1.35, 6), i % 2 ? '#3d6261' : '#8fc4bd', d * (.5 - i * .03), 2.95 - i * .11, -.35 - i * .17, { r: [-1.95 + i * .07, 0, d * .12], s: [.5, 1, 1] });
    const neck = new THREE.CatmullRomCurve3([[0, 2.95, .55], [0, 3.35, 1], [0, 3.8, .75], [0, 4.25, .5], [0, 4.7, .7]].map(a => new THREE.Vector3(...a))); m.add(new THREE.TubeGeometry(neck, 24, .13, 10), '#8fc4bd');
    const pouch = m.ball('#e8836f', 0, 4.08, .85, .27, .4, .27, { flat: false }); for (const [x, y] of [[-.11, 4.2], [.11, 4.12], [-.05, 3.95], [.1, 3.86], [0, 4.33]]) m.ball(INK, x, y, 1.08, .05, .04, .04);
    const h = m.pivot(0, 4.78, .75); m.ball('#8fc4bd', 0, 0, 0, .3, .25, .36, { p: h });
    const up = m.add(new THREE.ConeGeometry(.15, 1.5, 8), '#e2513c', 0, .04, 1, { p: h, r: [P / 2, 0, 0] }), lo = m.pivot(0, 4.68, 1); m.add(new THREE.ConeGeometry(.12, 1.3, 8), '#b73526', 0, 0, .65, { p: lo, r: [P / 2, 0, 0] });
    for (const [x, y, z, r] of [[-.19, .11, .24, .1], [.19, .11, .24, .1], [0, .24, .2, .08]]) { m.ball(BONE, x, y, z, r, r, r, { p: h, glow: true }); m.ball(INK, x * 1.15, y + .01, z + r * .8, r * .4, r * .4, r * .4, { p: h }); }
    for (const a of [-.3, 0, .3]) m.rod('#587f7c', [a * .3, .18, -.2], [a * 1.3, .5, -.95], .03, { p: h, flat: true });
    m.extra = t => { lo.rotation.x = .1 + Math.abs(Math.sin(t * 2)) * .18; pouch.scale.x = .27 + Math.sin(t * 3) * .03; h.rotation.y = Math.sin(t * .8) * .14; }; m.h = 5.3; return m;
  },
  sapo() {
    const m = new Model(), P = Math.PI;
    for (const d of [-1, 1]) { const l = m.pivot(d * .42, .5, 0, m.legs, d > 0 ? P : 0); m.ball('#c96520', d * .1, -.1, 0, .32, .34, .38, { p: l }); m.ball('#f08a35', d * .14, -.43, .25, .28, .08, .42, { p: l, flat: false }); }
    m.ball('#6b2a5a', 0, .98, 0, .66, .62, .55); for (const d of [-1, 1]) m.ball('#e9c04a', d * .55, 1.36, 0, .24, .1, .24, { flat: false });
    m.cyl(BONE, 0, .92, .58, .4, .4, .34, { r: [P / 2, 0, 0], n: 24 }); m.cyl('#e2513c', 0, .92, .76, .28, .28, .02, { r: [P / 2, 0, 0], flat: true }); m.cyl(BONE, 0, .92, .775, .12, .12, .02, { r: [P / 2, 0, 0], flat: true });
    const A = [-1, 1].map(d => { const a = m.pivot(d * .58, 1.28, 0); m.rod('#f08a35', [0, 0, 0], [d * .3, -.3, .28], .09, { p: a }); m.rod('#f08a35', [d * .3, -.3, .28], [d * .12, -.22, .72], .08, { p: a }); m.rod(BONE, [d * .2, -.18, .6], [d * -.22, -.16, .98], .035, { p: a, flat: true }); return a; });
    const h = m.pivot(0, 1.75, .05); m.ball('#f08a35', 0, 0, 0, .8, .48, .6, { p: h }); m.ball('#4a1420', 0, -.13, .2, .68, .24, .46, { p: h, flat: true });
    for (let i = -5; i <= 5; i++) { const a = i * .2; m.box(i % 2 ? INK : BONE, Math.sin(a) * .7, -.03, .14 + Math.cos(a) * .48, .11, .15, .05, { p: h, r: [0, a, 0], flat: true }); }
    const eyes = [-1, 1].map(d => { m.ball('#f08a35', d * .4, .42, .12, .25, .25, .25, { p: h, flat: false }); const e = new THREE.Group(); e.position.set(d * .4, .44, .33); h.add(e); m.ball(BONE, 0, 0, -.05, .19, .19, .13, { p: e, glow: true }); for (const [r, w, x] of [[.13, .018, .02], [.07, .018, -.015]]) m.add(new THREE.TorusGeometry(r, w, 6, 18, 5), INK, x, 0, .07, { p: e, flat: true }); return e; });
    m.cyl('#6b2a5a', 0, .78, -.05, .31, .26, .6, { p: h }); m.cyl('#e9c04a', 0, .54, -.05, .285, .285, .1, { p: h }); m.ball('#e2513c', 0, 1.25, .02, .1, .26, .1, { p: h, flat: false });
    m.extra = (t, s, mv) => { A.forEach((a, i) => a.rotation.x = Math.sin(t * 9 + i * P) * .22); eyes.forEach((e, i) => e.rotation.z = t * 3 * (i ? 1 : -1)); h.position.y = 1.75 + Math.abs(Math.sin(mv ? s : t * 2)) * .06; }; m.h = 3.1; return m;
  },
  rei() {
    const m = new Model(), C = [['#ef5fb0', .18, .35], ['#8fc63a', .28, .68], ['#ef5fb0', .42, 1.12], ['#8fc63a', .56, 1.66]].map(([c, s, y]) => m.box(c, 0, y, 0, s * 1.5, s * 1.1, s * 1.5, { r: [0, .78, 0] }));
    const A = [-1, 1].map(d => { const a = m.pivot(d * .85, 1.6, .1); m.box('#ef5fb0', 0, .1, 0, .28, .28, .28, { p: a }); m.box('#8fc63a', d * .15, -.35, .15, .36, .36, .36, { p: a }); for (let i = -1; i < 2; i++) m.add(new THREE.ConeGeometry(.06, .4, 4), BONE, d * .15 + i * .13, -.72, .2, { p: a, r: [Math.PI, 0, 0], flat: true }); return a; });
    const h = m.pivot(0, 2.42, 0); m.box('#2a1030', 0, 0, 0, 1.15, .95, .8, { p: h }); m.box('#ef5fb0', 0, .08, .4, .95, .62, .04, { p: h, glow: true, flat: true }); for (let i = 0; i < 5; i++) m.box('#b93a84', 0, -.16 + i * .12, .425, .95, .03, .01, { p: h, flat: true, glow: true });
    const e = m.add(new THREE.OctahedronGeometry(.23), '#c9ef5a', 0, .08, .44, { p: h, glow: true, s: [1, 1, .3], flat: true }), pu = m.box(INK, 0, .08, .52, .08, .24, .03, { p: h, flat: true }); for (let i = -2; i < 3; i++) m.box(BONE, i * .17, -.36, .42, .1, .13, .05, { p: h, flat: true });
    m.box('#c9ef5a', 0, .58, 0, 1.18, .2, .84, { p: h }); for (const x of [-.47, 0, .47]) for (const z of [-.3, .3]) m.box('#c9ef5a', x, .78 + (x ? 0 : .1), z, .22, .3 + (x ? 0 : .2), .2, { p: h });
    m.extra = t => { const j = i => Math.sin(t * 9 + i * 7) > .88 ? .28 * Math.sign(Math.sin(i * 5 + t)) : 0; C.forEach((c, i) => { c.position.x = j(i); c.rotation.y = .78 + Math.sin(t * .7 + i) * .4; }); A.forEach((a, i) => a.position.y = 1.6 + Math.sin(t * 3 + i * 2) * .13); h.position.x = j(9) * .6; h.position.y = 2.42 + Math.sin(t * 2) * .06; pu.position.x = Math.sin(t) * .09; }; m.h = 3.5; return m;
  },
  banido() { // pilha de fichas de papel com um carimbo gigante no lugar do braço
    const m = new Model(), P = Math.PI, F = [];
    for (const d of [-1, 1]) { const l = m.pivot(d * .25, .5, 0, m.legs, d > 0 ? P : 0); m.rod('#46395c', [0, 0, 0], [0, -.46, 0], .08, { p: l }); m.box('#46395c', 0, -.45, .1, .2, .1, .4, { p: l }); }
    for (let i = 0; i < 11; i++) { const s = 1.15 - i * .062, f = m.box(i % 3 === 1 ? '#a891d6' : '#d9cdf0', 0, .58 + i * .135, 0, s, .1, s * .72, { r: [0, Math.sin(i * 2.3) * .3, Math.sin(i * 4) * .05] }); F.push(f); if (i % 2) m.box('#b3263c', .1, .01, s * .36, s * .5, .03, .02, { p: f, flat: true }); }
    m.rod('#46395c', [0, 2, 0], [0, 2.35, .1], .07); const h = m.pivot(0, 2.65, .12); m.cyl('#d9cdf0', 0, 0, 0, .46, .46, .16, { p: h, r: [P / 2, 0, 0], n: 28 });
    m.add(new THREE.TorusGeometry(.36, .045, 8, 30), '#b3263c', 0, 0, .09, { p: h, flat: true, glow: true }); m.box('#b3263c', 0, -.02, .1, .7, .09, .03, { p: h, flat: true, glow: true, r: [0, 0, .6] }); for (const d of [-1, 1]) { m.box(INK, d * .16, .1, .1, .16, .05, .03, { p: h, flat: true, r: [0, 0, d * .35] }); } for (let i = -2; i < 3; i++) m.rod(INK, [i * .07, -.2, .11], [i * .07, -.11, .11], .012, { p: h, flat: true });
    const L = m.pivot(-.45, 1.9, 0, m.arms, 0); m.rod('#46395c', [0, 0, 0], [-.3, -.5, .1], .06, { p: L }); m.rod('#46395c', [-.3, -.5, .1], [-.25, -1, .35], .05, { p: L }); for (let i = 0; i < 3; i++) m.box('#d9cdf0', -.25 + i * .05, -1.1, .42 + i * .02, .28, .4, .02, { p: L, r: [0, .2, i * .3 - .3] });
    const R = m.pivot(.45, 1.9, 0, m.arms, P); m.rod('#46395c', [0, 0, 0], [.4, -.3, .15], .08, { p: R }); m.ball('#6e4426', .48, -.4, .2, .2, .2, .2, { p: R, flat: false }); m.cyl('#6e4426', .5, -.75, .22, .1, .16, .6, { p: R }); m.cyl('#46395c', .5, -1.12, .22, .38, .42, .22, { p: R }); m.cyl('#b3263c', .5, -1.27, .22, .43, .43, .1, { p: R });
    m.extra = t => { F.forEach((f, i) => f.rotation.y = Math.sin(i * 2.3) * .3 + Math.sin(t * 1.5 + i * .6) * .09); h.rotation.z = Math.sin(t * 1.1) * .15; }; m.h = 3.2; return m;
  },
};
function buildSurvivor(id) {
  const m = new Model(), P = Math.PI, col = SURVIVORS[id].color, skin = { iara: '#a8683f', tonho: '#d79b6e', bia: '#7a4a30', celso: '#8d5a3a' }[id];
  for (const d of [-1, 1]) { const l = m.pivot(d * .13, .78, 0, m.legs, d > 0 ? P : 0); m.rod('#274a63', [0, 0, 0], [0, -.7, 0], .095, { p: l }); m.box(INK, 0, -.72, .06, .17, .1, .32, { p: l }); const a = m.pivot(d * .3, 1.32, 0, m.arms, d > 0 ? 0 : P); m.rod(col, [0, 0, 0], [d * .08, -.5, .06], .07, { p: a }); m.ball(skin, d * .08, -.55, .07, .08, .08, .08, { p: a }); }
  m.cyl(col, 0, 1.08, 0, .27, .23, .66, { s: [1, 1, .72] }); m.ball(skin, 0, 1.62, 0, .2, .22, .2, { flat: false }); for (const d of [-1, 1]) m.ball(INK, d * .075, 1.64, .185, .028, .036, .02);
  if (id === 'iara') { m.ball('#2b1820', 0, 1.68, -.05, .225, .22, .2, { flat: false }); m.ball('#2b1820', 0, 1.78, -.22, .12, .12, .12, { flat: false }); m.box(BONE, 0, 1.15, .2, .08, .25, .03, { flat: true }); m.box(BONE, 0, 1.15, .2, .25, .08, .03, { flat: true }); }
  if (id === 'tonho') { m.ball('#e96f2d', 0, 1.72, 0, .24, .18, .24, { flat: false }); m.box('#e96f2d', 0, 1.7, .22, .3, .03, .16); m.cyl('#6e4426', 0, .8, 0, .25, .25, .1, { s: [1, 1, .8] }); }
  if (id === 'bia') { m.ball('#c9412f', 0, 1.72, -.01, .23, .18, .23, { flat: false }); m.box('#c9412f', 0, 1.15, -.34, .5, .55, .3); m.box(BONE, 0, 1.15, -.5, .25, .15, .02, { flat: true }); }
  if (id === 'celso') { m.cyl('#26344f', 0, 1.78, 0, .24, .21, .14); m.box('#26344f', 0, 1.72, .22, .3, .03, .18); m.cyl('#4b4f54', .38, .8, .2, .05, .07, .28, { r: [P / 2, 0, 0] }); }
  m.h = 1.95; return m;
}

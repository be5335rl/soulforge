// Personagens originais: cada um é uma lista de formas simples, fundidas numa malha só.
// Forma: [tipo, cor, x,y,z, sx,sy,sz, rx,ry,rz]. Frente = +z, pés em y = 0.
const SHAPES = {
  s: new THREE.SphereGeometry(1, 18, 13), b: new THREE.BoxGeometry(1, 1, 1),
  c: new THREE.CylinderGeometry(1, 1, 1, 18), f: new THREE.CylinderGeometry(.72, 1, 1, 18),
  k: new THREE.ConeGeometry(1, 1, 16), t: new THREE.TorusGeometry(1, .26, 8, 20),
  h: new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, 0, 1.5708)
};
for (const k in SHAPES) SHAPES[k] = SHAPES[k].toNonIndexed();

function bake(parts, outline = 0) {
  const pos = [], nor = [], col = [], m = new THREE.Matrix4(), nm = new THREE.Matrix3(), c = new THREE.Color();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [t, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0] of parts) {
    const g = SHAPES[t], p = g.attributes.position, gn = g.attributes.normal;
    m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    nm.getNormalMatrix(m); c.set(color);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
      if (outline) {
        const d = v.clone().multiply(new THREE.Vector3(sx, sy, sz)).normalize().applyQuaternion(q);
        v.applyMatrix4(m).addScaledVector(d, outline);
      } else v.applyMatrix4(m);
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const W = '#fffdf2', K = '#1f1022', ST = '#c3ccd1', STD = '#8d9aa3';
// olhos meio dormindo, a marca da turma
const eyes = (y, z, r, gap, lid, drop = -.35) => [-1, 1].flatMap(s => [
  ['s', W, s * gap, y, z, r, r, r * .8], ['s', K, s * gap * .86, y - r * .1, z + r * .55, r * .48, r * .52, r * .4],
  ['s', W, s * gap * .86 + r * .16, y + r * .14, z + r * .9, r * .13], ['h', lid, s * gap, y, z, r * 1.1, r * 1.1, r * .92, drop + .55, 0, s * -.12]]);
const leg = (skin, shoe, s, x = .22, h = .5, sock) => [
  ['c', skin, 0, -h * .45, 0, .085, h * .9, .085], sock && ['c', sock, 0, -h * .72, 0, .105, h * .34, .105],
  ['s', shoe, 0, -h + .1, .09, .14, .1, .24], ['b', W, 0, -h + .03, .09, .24, .06, .42]].filter(Boolean);
const arm = (c, s, x, y, hand = c) => [['s', c, s * x, y, .08, .09, .26, .1, -.4, 0, s * .5], ['s', hand, s * (x + .12), y - .2, .24, .12]];

const CHARS = [
  { id: 'polpetto', name: 'Polpettino Pentolone', fala: 'Polpettino Pentolone, fffiu fffiu, pressione!', desc: 'Um polvo que mora na panela de pressão e nunca baixou o fogo.', role: 'Curto alcance', rar: 0, c: '#ff6f91', hp: 4200, sp: 3.5, hip: .5,
    atk: { n: 5, spread: .62, range: 5, speed: 12, dmg: 300, r: .2, reload: 1.5, name: 'Jato de vapor' }, sup: { kind: 'blast', range: 3.4, dmg: 1100, name: 'Pressão máxima', d: 'Explode em volta e empurra todo mundo.' },
    shot: [['s', '#fff', 0, 0, 0, .2], ['s', '#ffd9e2', .1, .08, 0, .13]],
    body: [['c', ST, 0, .78, 0, .5, .5, .5], ['t', STD, 0, 1.03, 0, .5, .5, .22, 1.5708], ['b', K, -.66, .9, 0, .28, .1, .16], ['b', K, .66, .9, 0, .28, .1, .16],
      ['s', '#ff6f91', 0, 1.35, 0, .45, .48, .43], ...eyes(1.4, .33, .17, .17, '#e04a70'), ['s', '#c43560', 0, 1.14, .4, .1, .07, .06],
      ...[-.9, -.3, .3, .9, 2.2, 4].flatMap(a => [['s', '#ff6f91', Math.sin(a) * .52, .98, Math.cos(a) * .52, .11, .22, .12, 0, a], ['s', '#ffb3c4', Math.sin(a) * .6, .82, Math.cos(a) * .6, .08]]),
      ['c', ST, 0, 1.79, 0, .36, .09, .36], ['h', STD, 0, 1.82, 0, .3, .1, .3], ['c', K, 0, 1.96, 0, .07, .12, .07]],
    legs: ['#f2b58c', '#2f6fd6', W] },
  { id: 'lumacone', name: 'Lumacone Gommone', fala: 'Lumacone Gommone, vrum vrum, piano piano!', desc: 'Caracol com pneu no lugar da concha. Ultrapassa pela direita.', role: 'Veloz', rar: 0, c: '#ffc233', hp: 3300, sp: 4.3, hip: .3,
    atk: { n: 3, burst: .09, spread: .05, range: 7, speed: 14, dmg: 360, r: .2, reload: 1.3, name: 'Calotas' }, sup: { kind: 'dash', range: 6, dmg: 1000, name: 'Arrancada', d: 'Sai rolando e atropela quem estiver na frente.' },
    shot: [['c', ST, 0, 0, 0, .22, .08, .22], ['c', '#ffc233', 0, .03, 0, .1, .08, .1]],
    body: [['s', '#ffd873', 0, .34, .1, .33, .22, .75], ['s', '#ffd873', 0, .78, .58, .25, .5, .24, .15], ['h', '#d43a22', 0, 1.08, .58, .3, .28, .3], ['b', W, 0, 1.22, .6, .1, .24, .5],
      ...[-1, 1].map(s => ['c', '#ffd873', s * .16, 1.38, .72, .045, .36, .045, .2, 0, -s * .3]), ...eyes(1.6, .76, .16, .2, '#e0a51f'), ['s', '#a5651a', 0, .84, .82, .12, .04, .05], ['s', '#fff2a8', 0, .45, .8, .12, .12, .08]],
    spin: { at: [0, .78, -.22], axis: 'x', rate: 5, move: 1, parts: [['t', '#2b2530', 0, 0, 0, .46, .46, 1.5, 0, 1.5708], ['c', ST, 0, 0, 0, .34, .34, .34, 0, 0, 1.5708], ['c', '#d43a22', 0, 0, 0, .12, .4, .12, 0, 0, 1.5708], ...[0, 1, 2, 3, 4].map(i => ['b', STD, 0, Math.cos(i * 1.257) * .22, Math.sin(i * 1.257) * .22, .38, .08, .08])] },
    legs: null },
  { id: 'gallina', name: 'Gallinella Lampadella', fala: 'Gallinella Lampadella, coccodè, clic clac!', desc: 'Uma galinha abajur. Teve uma ideia em 1998 e ainda está acesa.', role: 'Longo alcance', rar: 1, c: '#fff2b0', hp: 2700, sp: 3.5, hip: .5,
    atk: { n: 1, spread: 0, range: 10, speed: 20, dmg: 1250, r: .22, reload: 1.9, name: 'Ideia brilhante' }, sup: { kind: 'beam', range: 12, dmg: 1500, name: 'Curto-circuito', d: 'Um raio que atravessa paredes e inimigos.' },
    shot: [['s', '#fff6b8', 0, 0, 0, .2], ['c', STD, 0, 0, -.22, .1, .2, .1, 1.57]],
    body: [['s', W, 0, .82, -.05, .46, .42, .55], ['k', W, 0, 1.05, -.6, .2, .5, .2, -.9], ['s', '#e6dcc4', -.44, .85, -.05, .12, .26, .36], ['s', '#e6dcc4', .44, .85, -.05, .12, .26, .36],
      ['c', W, 0, 1.25, .2, .17, .5, .17], ['s', W, 0, 1.5, .25, .26], ['k', '#ff8a1f', 0, 1.44, .58, .1, .3, .1, 1.57], ['s', '#d43a22', 0, 1.28, .5, .07, .12, .06], ...eyes(1.56, .42, .12, .14, '#d9cba4'),
      ['f', '#e2553a', 0, 1.9, .2, .5, .42, .5], ['t', '#ffd34a', 0, 1.7, .2, .5, .5, .16, 1.57], ['t', '#ffd34a', 0, 2.11, .2, .36, .36, .14, 1.57], ['s', '#fff6b8', 0, 1.72, .2, .22]],
    legs: ['#ff8a1f', '#ff8a1f'] },
  { id: 'tartaruga', name: 'Tartarello Panettonello', fala: 'Tartarello Panettonello, lento lento, fermento!', desc: 'Tartaruga com casco de panetone. Só sai do forno no Natal.', role: 'Tanque', rar: 1, c: '#6cc04a', hp: 5900, sp: 3, hip: .36,
    atk: { n: 4, spread: .9, range: 4.2, speed: 11, dmg: 390, r: .22, reload: 1.7, name: 'Frutas cristalizadas' }, sup: { kind: 'heal', range: 4, dmg: 2200, name: 'Fatia da nonna', d: 'Cura você e os aliados por perto.' },
    shot: [['b', '#e2381b', 0, 0, 0, .24], ['b', '#3fa34d', .1, .12, 0, .14]],
    body: [['f', '#d98b3d', 0, .8, -.12, .62, .7, .62, 3.1416], ['s', '#a8581f', 0, 1.15, -.12, .68, .42, .68], ...[[.3, 1.45, .1, '#e2381b'], [-.3, 1.4, .12, '#3fa34d'], [0, 1.52, -.3, '#ffc233'], [.4, 1.3, -.4, '#3fa34d'], [-.42, 1.28, -.35, '#e2381b'], [.02, 1.48, .2, '#ffc233']].map(([x, y, z, c]) => ['b', c, x, y, z, .15, .15, .15, .5, .6]),
      ...[-2, -1, 0, 1, 2].map(i => ['b', '#fff0cf', Math.sin(i * .6) * .58, .72, -.12 + Math.cos(i * .6) * .56, .1, .56, .05, 0, i * .6]), ['s', '#7ccd58', 0, .98, .68, .3, .29, .28], ...eyes(1.1, .85, .13, .14, '#4e9a34'), ['s', '#37702a', 0, .88, .93, .13, .03, .04], ...arm('#7ccd58', -1, .6, .7), ...arm('#7ccd58', 1, .6, .7)],
    legs: ['#7ccd58', '#4e9a34'] },
  { id: 'moedor', name: 'Macinino Mattarello', fala: 'Macinino Mattarello, gira gira, pepe nero!', desc: 'Moedor de pimenta de madeira. Resolve tudo no rolo de macarrão.', role: 'Corpo a corpo', rar: 1, c: '#b9743a', hp: 4900, sp: 4, hip: .34,
    atk: { n: 5, spread: 1.3, range: 2.5, speed: 13, dmg: 330, r: .26, pierce: 1, reload: 1.2, name: 'Rolo giratório' }, sup: { kind: 'dash', range: 5, dmg: 1200, name: 'Massa aberta', d: 'Avança achatando os rivais no caminho.' },
    shot: [['s', '#3a2a2a', 0, 0, 0, .1], ['s', '#fff0cf', .12, .05, 0, .07]],
    body: [['f', '#9c5a2a', 0, .5, 0, .5, .4, .5], ['s', '#b9743a', 0, .9, 0, .4, .36, .4], ['c', '#7d431d', 0, 1.14, 0, .3, .1, .3], ['s', '#c98547', 0, 1.42, 0, .44, .36, .42], ['t', '#ffc233', 0, 1.14, 0, .31, .31, .16, 1.5708], ['s', ST, 0, 1.84, 0, .13],
      ...eyes(1.48, .33, .14, .17, '#8f4f22'), ['s', '#f3e6cf', -.13, 1.25, .4, .17, .07, .07, 0, 0, .35], ['s', '#f3e6cf', .13, 1.25, .4, .17, .07, .07, 0, 0, -.35], ['b', '#e2381b', 0, .78, .3, .42, .42, .2], ['b', W, 0, .72, .41, .22, .16, .03],
      ...arm('#b9743a', -1, .46, .95), ...arm('#b9743a', 1, .46, .95), ['c', '#f0cd96', .62, .95, .46, .14, .8, .14, 1.1, 0, -.3], ['c', '#e2381b', .5, 1.13, .1, .06, .22, .06, 1.1, 0, -.3], ['c', '#e2381b', .74, .76, .82, .06, .22, .06, 1.1, 0, -.3]],
    legs: ['#9c5a2a', '#1f9c94'] },
  { id: 'orca', name: 'Orchetta Gondoletta', fala: 'Orchetta Gondoletta, oh oh oh, attenti al ponte!', desc: 'Orca gondoleira. Rema no asfalto e cobra por minuto.', role: 'Médio alcance', rar: 2, c: '#3a4a78', hp: 4500, sp: 3.4, hip: .2,
    atk: { n: 3, spread: .36, range: 6.2, speed: 11, dmg: 420, r: .26, reload: 1.6, name: 'Remada' }, sup: { kind: 'blast', range: 3.6, dmg: 1000, name: 'Maré alta', d: 'Uma onda empurra todos para longe.' },
    shot: [['s', '#6fd0ee', 0, 0, 0, .2, .2, .28], ['s', W, 0, .1, .06, .1]],
    body: [['s', '#2b2530', 0, .36, 0, .52, .3, 1], ['s', '#c9281a', 0, .5, 0, .44, .2, .84], ['k', '#2b2530', 0, .72, .98, .12, .7, .1, .25], ['k', '#2b2530', 0, .66, -.98, .12, .6, .1, -.3], ['b', '#ffc233', 0, 1.02, 1.07, .07, .16, .24],
      ['s', '#26304f', 0, 1.1, -.05, .42, .62, .4], ['s', W, 0, .98, .1, .34, .44, .3], ...[0, 1, 2].map(i => ['t', '#e2381b', 0, .74 + i * .14, 0, .38, .36, .12, 1.5708]), ['s', '#26304f', 0, 1.5, .06, .39, .32, .4], ['s', W, 0, 1.36, .22, .28, .15, .27], ['s', W, -.3, 1.6, .2, .1, .07, .14], ['s', W, .3, 1.6, .2, .1, .07, .14], ...eyes(1.54, .38, .1, .18, '#1b2238'), ['k', '#26304f', 0, 1.3, -.48, .09, .45, .22, -.5],
      ['c', '#f5d77a', 0, 1.79, .02, .5, .05, .5], ['c', '#f5d77a', 0, 1.89, .02, .27, .18, .27], ['c', '#e2381b', 0, 1.84, .02, .28, .07, .28], ...arm('#26304f', -1, .44, 1.05), ...arm('#26304f', 1, .44, 1.05), ['c', '#c98547', .66, 1, .28, .04, 1.7, .04, .25, 0, -.12], ['b', '#c98547', .76, .25, .1, .2, .42, .05, .25, 0, -.12]],
    legs: null },
  { id: 'pinguim', name: 'Pinguinozzo Ventilozzo', fala: 'Pinguinozzo Ventilozzo, brrruuu, che caldo!', desc: 'Engoliu um ventilador no verão. Agora é ele quem faz o clima.', role: 'Controle', rar: 2, c: '#4fb3e8', hp: 3700, sp: 3.6, hip: .3,
    atk: { n: 1, spread: 0, range: 6.5, speed: 11, dmg: 640, r: .36, reload: 1.5, boom: 1, name: 'Hélice que volta' }, sup: { kind: 'cone', range: 7, dmg: 260, n: 9, slow: 2.5, name: 'Modo polar', d: 'Uma rajada gelada que deixa os rivais lentos.' },
    shot: [0, 1, 2].map(i => ['s', '#9fe0ff', Math.cos(i * 2.094) * .2, 0, Math.sin(i * 2.094) * .2, .22, .05, .12, 0, -i * 2.094]),
    body: [['s', '#25406b', 0, .85, 0, .52, .68, .48], ['s', W, 0, .78, .12, .42, .54, .4], ['s', '#25406b', 0, 1.5, .02, .38, .34, .36], ['s', W, 0, 1.44, .14, .28, .22, .26], ...eyes(1.54, .3, .13, .14, '#1a2f52'), ['k', '#ff9a1f', 0, 1.38, .46, .11, .26, .08, 1.57],
      ['s', '#25406b', -.56, .9, 0, .1, .4, .2, 0, 0, -.4], ['s', '#25406b', .56, .9, 0, .1, .4, .2, 0, 0, .4], ['t', ST, 0, .8, .5, .34, .34, .2], ['c', STD, 0, .8, .44, .33, .05, .33, 1.57]],
    spin: { at: [0, .8, .55], axis: 'z', rate: 9, parts: [['s', '#e2381b', 0, 0, .03, .08], ...[0, 1, 2, 3].map(i => ['s', '#8fdcff', Math.cos(i * 1.571) * .16, Math.sin(i * 1.571) * .16, 0, .15, .08, .03, 0, 0, i * 1.571])] },
    legs: ['#ff9a1f', '#ff9a1f'] },
  { id: 'ouricio', name: 'Ricciolino Linguinolino', fala: 'Ricciolino Linguinolino, slurp slurp, al dente!', desc: 'Ouriço de macarrão. Nunca aceite um abraço dele, só um prato.', role: 'Dano', rar: 2, c: '#f5d77a', hp: 3100, sp: 3.8, hip: .32,
    atk: { n: 6, burst: .055, spread: .22, range: 7.5, speed: 15, dmg: 225, r: .16, reload: 1.5, name: 'Garfadas' }, sup: { kind: 'ring', range: 6.5, dmg: 700, n: 18, name: 'Nhoque giratório', d: 'Garfos para todos os lados.' },
    shot: [['c', ST, 0, 0, -.1, .035, .4, .035, 1.57], ['b', ST, 0, 0, .12, .2, .04, .06], ...[-1, 0, 1].map(i => ['b', ST, i * .08, 0, .22, .035, .035, .2])],
    body: [['s', '#8a5a36', 0, .75, -.05, .5, .46, .52], ['s', '#ffe2b8', 0, .74, .25, .36, .34, .32], ['k', '#ffe2b8', 0, .74, .62, .16, .3, .14, 1.57], ['s', K, 0, .76, .78, .07], ...eyes(.96, .42, .14, .16, '#c99d5f'),
      ...Array.from({ length: 30 }, (_, i) => { const a = i * 2.4, h = i / 30; const r = .5 * Math.sqrt(1 - h * h * .8); return ['t', i % 3 ? '#f8dc84' : '#eebf52', Math.sin(a) * r, .82 + h * .55, -.18 + Math.cos(a) * r * .75, .19, .19, .24, a, h * 3, i]; }),
      ['s', '#d1321b', 0, 1.46, -.12, .34, .14, .32], ['s', '#8c3f1f', .1, 1.58, -.05, .15], ['s', '#8c3f1f', -.14, 1.55, -.18, .14], ...arm('#ffe2b8', -1, .42, .6), ...arm('#ffe2b8', 1, .42, .6)],
    legs: ['#ffe2b8', '#e2381b'] },
  { id: 'flamingo', name: 'Fenicotta Ombrellotta', fala: 'Fenicotta Ombrellotta, splish splash, che spiaggia!', desc: 'Flamingo guarda-sol. Reserva lugar na praia às cinco da manhã.', role: 'Arremesso', rar: 3, c: '#ff8fb8', hp: 2800, sp: 3.5, hip: .8,
    atk: { n: 1, spread: 0, range: 7.5, speed: 9, dmg: 900, r: .3, reload: 1.8, lob: 1.45, name: 'Bola de praia' }, sup: { kind: 'rain', range: 8, dmg: 800, n: 6, name: 'Dia de feriado', d: 'Chuva de bolas de praia por cima das paredes.' },
    shot: [['s', W, 0, 0, 0, .28], ['s', '#e2381b', .06, .06, 0, .26], ['s', '#2f9fd6', -.07, .03, .05, .25]],
    body: [['s', '#ff8fb8', 0, 1.05, -.1, .38, .33, .5], ['k', '#ff6fa3', 0, 1.15, -.6, .2, .4, .2, -1.2], ['s', '#ff6fa3', -.36, 1.08, -.1, .1, .22, .34], ['s', '#ff6fa3', .36, 1.08, -.1, .1, .22, .34], ['s', '#ff8fb8', 0, 1.35, .3, .12, .36, .13, .25], ['s', '#ff8fb8', 0, 1.68, .36, .23, .22, .25], ...eyes(1.73, .5, .11, .12, '#e85c94'), ['s', W, 0, 1.6, .64, .1, .09, .15], ['s', K, 0, 1.53, .76, .08, .11, .08],
      ['c', W, 0, 1.7, -.2, .04, 1.3, .04]],
    spin: { at: [0, 2.2, -.2], axis: 'y', rate: .8, parts: [...Array.from({ length: 8 }, (_, i) => ['s', i % 2 ? '#fff4d6' : '#1fa6a0', Math.cos(i * .785) * .4, 0, Math.sin(i * .785) * .4, .36, .14, .2, 0, -i * .785, -.3]), ['s', '#ffc233', 0, .2, 0, .1]] },
    legs: ['#ff8fb8', '#1fa6a0'] },
  { id: 'caranguejo', name: 'Granchetto Organetto', fala: 'Granchetto Organetto, zum pa pa, balla balla!', desc: 'Caranguejo sanfona. Anda de lado porque a música pede.', role: 'Lendário', rar: 3, c: '#ff5a36', hp: 4000, sp: 3.7, hip: .3,
    atk: { n: 1, spread: 0, range: 7, speed: 9, dmg: 720, r: .35, grow: .11, pierce: 1, reload: 1.6, name: 'Onda sonora' }, sup: { kind: 'stun', range: 5, dmg: 600, slow: 1.6, name: 'Tarantella', d: 'Os rivais por perto param tudo para dançar.' },
    shot: [['t', '#ffd34a', 0, 0, 0, .34, .34, .2], ['t', '#ff5a36', 0, 0, -.14, .22, .22, .2]],
    body: [...[-3, -2, -1, 0, 1, 2, 3].map(i => ['b', i % 2 ? '#fff0cf' : '#2b8f7b', i * .1, .78, 0, .1, .66 - (i % 2 ? .1 : 0), .5]), ['b', '#ff5a36', -.48, .78, 0, .26, .78, .6], ['b', '#ff5a36', .48, .78, 0, .26, .78, .6], ...[0, 1, 2, 3].map(i => ['b', i % 2 ? K : W, .5, .55 + i * .15, .32, .18, .1, .06]), ...[0, 1, 2].map(i => ['s', '#ffd34a', -.5, .6 + i * .18, .31, .06]),
      ['s', '#ff5a36', 0, 1.2, 0, .5, .24, .36], ...[-1, 1].map(s => ['c', '#ff5a36', s * .18, 1.48, .1, .05, .3, .05]), ...eyes(1.68, .12, .17, .18, '#cf3c1c'), ['s', '#8f2410', 0, 1.18, .35, .16, .05, .05],
      ...[-1, 1].flatMap(s => [['s', '#ff5a36', s * .78, .95, .18, .2, .1, .1, 0, 0, s * .6], ['s', '#ff5a36', s * 1, 1.22, .28, .2, .26, .15, 0, 0, -s * .3], ['k', '#ff8257', s * .9, 1.5, .28, .09, .28, .09, 0, 0, -s * .3], ['k', '#ff8257', s * 1.12, 1.46, .28, .09, .28, .09, 0, 0, -s * .5]])],
    legs: ['#ff5a36', '#2b2530'] }
];
const CH = Object.fromEntries(CHARS.map(c => [c.id, c]));
const RAR = [{ n: 'Comum', c: '#8bc6a0', buy: 0 }, { n: 'Raro', c: '#4fb3e8', buy: 500 }, { n: 'Épico', c: '#ff8fb8', buy: 1100 }, { n: 'Lendário', c: '#ffc233', buy: 2000 }];

// Chapéus: y é somado ao topo de cada personagem
const HATS = {
  chef: { n: 'Chapéu de chef', cost: 200, parts: [['c', W, 0, .13, 0, .24, .26, .24], ['s', W, 0, .34, 0, .32, .2, .32], ['s', W, .2, .36, .1, .17], ['s', W, -.2, .36, .08, .17]] },
  cone: { n: 'Cone de trânsito', cost: 300, parts: [['b', '#ff7a1f', 0, .03, 0, .56, .07, .56], ['k', '#ff7a1f', 0, .33, 0, .22, .6, .22], ['c', W, 0, .3, 0, .145, .1, .145]] },
  gelato: { n: 'Gelato caído', cost: 450, parts: [['s', '#ff9fc0', 0, .12, 0, .3, .24, .3], ['s', '#ff9fc0', .24, .02, .12, .12], ['s', '#ff9fc0', -.2, .02, .18, .1], ['k', '#d9974a', .04, .5, 0, .2, .55, .2, 0, 0, -.25]] },
  coroa: { n: 'Coroa de massa', cost: 900, parts: [['t', '#ffc233', 0, .08, 0, .26, .26, .4, 1.57], ...[0, 1, 2, 3, 4, 5].map(i => ['k', '#ffc233', Math.cos(i * 1.047) * .26, .26, Math.sin(i * 1.047) * .26, .08, .28, .08]), ...[0, 1, 2].map(i => ['s', '#e2381b', Math.cos(i * 2.09 + .5) * .3, .1, Math.sin(i * 2.09 + .5) * .3, .06])] }
};
const TOP = { polpetto: [2, 0], lumacone: [1.33, .55], gallina: [2.1, .2], tartaruga: [1.52, -.12], pinguim: [1.78, .02], ouricio: [1.6, -.1], flamingo: [2.36, -.2], caranguejo: [1.38, -.08], moedor: [1.84, 0], orca: [1.94, .02] };

const ramp = new THREE.DataTexture(new Uint8Array([130, 130, 130, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
ramp.needsUpdate = true;
const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
const inkM = new THREE.MeshBasicMaterial({ color: '#2a0f26', side: THREE.BackSide });
const geoCache = {};
const geo = (key, parts, o) => geoCache[key + (o ? '_o' : '')] ||= bake(parts, o);

function buildChar(id, hat) {
  const c = CH[id], g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const add = (key, parts, to) => {
    const m = new THREE.Mesh(geo(key, parts), toon); m.castShadow = true;
    to.add(m, new THREE.Mesh(geo(key, parts, .028), inkM)); return to;
  };
  add(id, c.body, inner);
  const u = { inner, legs: [], spin: null, c };
  if (c.legs) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(s * .2, c.hip + .04, 0);
    add(id + 'leg', leg(c.legs[0], c.legs[1], s, 0, c.hip + .04, c.legs[2]), l); g.add(l); u.legs.push(l);
  }
  if (c.spin) { const s = new THREE.Group(); s.position.set(...c.spin.at); add(id + 'spin', c.spin.parts, s); inner.add(s); u.spin = s; }
  if (hat && HATS[hat]) { const h = new THREE.Group(); h.position.set(0, TOP[id][0], TOP[id][1]); add('hat' + hat, HATS[hat].parts, h); inner.add(h); }
  g.userData = u; return g;
}
function animChar(g, t, moving, dt, kick = 0) {
  const u = g.userData, w = moving ? Math.sin(t * 13) : 0;
  u.legs.forEach((l, i) => l.rotation.x = w * (i ? .8 : -.8));
  u.inner.position.y = moving ? Math.abs(Math.cos(t * 13)) * .1 : Math.sin(t * 2.6) * .025;
  u.inner.rotation.z = moving ? w * .07 : 0;
  u.inner.rotation.x = (moving ? .08 : 0) - kick * .35;
  const s = 1 + kick * .12; u.inner.scale.set(s, 1 - kick * .1 + (moving ? 0 : Math.sin(t * 2.6) * .015), s);
  if (u.spin) { const k = u.c.spin; if (!k.move || moving) u.spin.rotation[k.axis] += k.rate * dt * (k.move ? 2 : 1); }
}

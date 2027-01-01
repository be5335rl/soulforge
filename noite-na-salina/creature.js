// Carrega as malhas esculpidas (assets/m_*.js), monta o esqueleto e anima por código.
const Creature = (() => {
  const BN = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
  const PA = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', uaL: 'chest', faL: 'uaL', haL: 'faL', uaR: 'chest', faR: 'uaR', haR: 'faR', thL: 'hips', shL: 'thL', ftL: 'shL', thR: 'hips', shR: 'thR', ftR: 'shR' };
  const cache = {}, V3 = THREE.Vector3;
  // postura de repouso: o que dá caráter a cada um
  const POSE = {
    inquilino: { spine: [.16, 0, 0], chest: [.2, 0, 0], neck: [-.1, 0, 0], head: [-.16, 0, .12], uaL: [-.18, 0, .1], uaR: [-.1, 0, -.1], faL: [-.35, 0, 0], faR: [-.3, 0, 0] },
    garca: { chest: [.1, 0, 0], neck: [.06, 0, 0], head: [.12, 0, .1], uaL: [.15, 0, .05], uaR: [.15, 0, -.05], faL: [-.3, 0, 0], faR: [-.3, 0, 0] },
    sapo: { spine: [.1, 0, 0], chest: [.1, 0, 0], head: [-.06, 0, .06], uaL: [-.1, 0, .2], uaR: [-.1, 0, -.2], faL: [-.5, 0, 0], faR: [-.5, 0, 0] },
    rei: { spine: [.1, 0, 0], chest: [.22, 0, 0], neck: [-.05, 0, 0], head: [-.12, 0, -.14], uaL: [-.05, 0, .2], uaR: [-.1, 0, -.2], faL: [-.5, 0, 0], faR: [-.3, 0, 0] },
    banido: { spine: [.14, 0, 0], chest: [.22, 0, -.1], neck: [.05, 0, .05], head: [-.16, 0, .18], uaL: [-.15, 0, .1], uaR: [.02, 0, -.12], faL: [-.5, 0, 0], faR: [-.06, 0, 0] },
  };
  function material(rough, wet, bump) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, envMapIntensity: .9 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
float gF=1.;float skinH(vec3 p){return n3(p*30.)*.6+n3(p*85.)*.3*gF+.15+n3(p*200.)*.16*gF*gF;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\ngF=clamp(1.-length(fwidth(vB))*55.,0.,1.);float sH=skinH(vB+40.);float sW=smoothstep(.5,.72,n3(vB*7.+9.));diffuseColor.rgb*=.62+.7*sH;`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(mix(roughness,${wet.toFixed(2)},sW)+(.5-sH)*.3+(1.-gF)*.18,.16,1.);`)
        .replace('#include <normal_fragment_maps>', `vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec2 dH=vec2(dFdx(sH),dFdy(sH))*${bump.toFixed(4)};vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt_=dot(sx,r1);normal=normalize(abs(dt_)*normal-sign(dt_)*(dH.x*r1+dH.y*r2));`);
    };
    return m;
  }
  const MAT = {}; const matFor = id => MAT[id] || (MAT[id] = ({ inquilino: () => material(.7, .34, .006), garca: () => material(.72, .36, .009), sapo: () => material(.6, .24, .009), rei: () => material(.6, .28, .007), banido: () => material(.82, .5, .006) }[id] || (() => material(.93, .8, .0025)))());
  function geo(o) {
    const b = Uint8Array.from(atob(o.d), c => c.charCodeAt(0)).buffer, n = o.n, g = new THREE.BufferGeometry(); let p = 0; const q = new Uint16Array(b, 0, n * 4); p = n * 8; const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = o.lo[a] + q[i * 4 + a] / 65535 * (o.hi[a] - o.lo[a]);
    const nr = new Int8Array(b, p, n * 4), N3 = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) N3[i * 3 + a] = nr[i * 4 + a] / 127; p += n * 4;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); const cl = new Uint8Array(b, p, n * 4), c3 = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) c3[i * 3 + a] = cl[i * 4 + a]; p += n * 4;
    g.setAttribute('color', new THREE.BufferAttribute(c3, 3, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, p, n * 4), 4)); p += n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, p, n * 4), 4, true)); p += n * 4;
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b, p, o.i) : new Uint16Array(b, p, o.i), 1)); return g;
  }
  const load = id => { if (!cache[id]) { const d = self.MALHAS[id]; cache[id] = { body: geo(d.body), head: geo(d.head), j: d.j }; delete d.body; delete d.head; } return cache[id]; };
  // rosto do Rei: tela de tubo com estática e um sorriso que aparece às vezes
  const screenMat = () => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,a;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec2 p=u*2.-1.;float tear=step(.93,h(vec2(floor(p.y*9.),floor(t*11.))))*.25;p.x+=tear*sin(t*50.);float n=h(floor(u*vec2(90.,70.))+floor(t*24.));vec2 e=vec2(abs(p.x)-.42,p.y-.28);float eye=smoothstep(.2,.13,length(e*vec2(1.,1.3+a)));eye*=1.-smoothstep(.07,.04,length(e+vec2(0.,.03+.03*sin(t*3.))));
float y=p.y+.42-p.x*p.x*(.45+.3*a);float m=smoothstep(.15+.12*a,.1+.12*a,abs(y))*step(abs(p.x),.72);float tz=step(.16,abs(fract(p.x*6.)-.5))*step(.018,abs(y));float f=eye+m*tz;float v=.16*n+f*(.75+.25*n);v*=.72+.28*sin(u.y*220.+t*8.);v*=smoothstep(1.15,.55,length(p*vec2(.8,.85)));gl_FragColor=vec4(mix(vec3(.5,.02,.12),vec3(1.,.75,.82),f)*v*1.7,1.);}` });
  function make(id, o = {}) {
    const d = load(id), root = new THREE.Group(), B = {}, rest = {}, mat = o.mat || matFor(id);
    for (const n of BN) { const b = B[n] = new THREE.Bone(), p = PA[n]; b.position.set(...d.j[n]); if (p) { b.position.sub(new V3(...d.j[p])); B[p].add(b); } rest[n] = b.position.clone(); }
    const list = BN.map(n => B[n]), inv = BN.map(n => new THREE.Matrix4().makeTranslation(-d.j[n][0], -d.j[n][1], -d.j[n][2])), sk = new THREE.Skeleton(list, inv); root.add(B.hips);
    const mk = g => { const m = new THREE.SkinnedMesh(g, mat); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; };
    const self_ = { id, root, B, body: mk(d.body), head: mk(d.head), glow: [], j: d.j, H: d.j.head[1], seed: Math.random() * 99, blend: 0 }, at = (bone, x, y, z, m) => { m.position.set(x - d.j[bone][0], y - d.j[bone][1], z - d.j[bone][2]); B[bone].add(m); return m; };
    const spot = (x, y, z, r, col) => { const m = at('head', x, y, z, new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: col, fog: false }))); self_.glow.push(m); };
    if (id === 'inquilino') spot(0, 2.13, .03, .011, '#ff5a22'); if (id === 'garca') for (const x of [1, -1]) spot(x * .078, 4.12, .69, .013, '#e8e6c8'); if (id === 'banido') for (const x of [1, -1]) spot(x * .035, 1.955, .115, .0055, '#ff2a1c');
    if (id === 'rei') { const s = screenMat(), m = at('head', 0, 2.135, .158, new THREE.Mesh(new THREE.PlaneGeometry(.33, .255), s)); self_.screen = s; const l = new THREE.PointLight('#ff3a5e', o.lights === false ? 0 : 1.1, 5, 1.8); m.add(l); l.position.z = .3; self_.glow.push(m); }
    if (id === 'sapo') for (const [b, y, z, sy] of [['head', 1.76, .1, .1], ['jaw', 1.715, .12, .07]]) { const m = at(b, 0, y, z, new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshStandardMaterial({ color: '#1c0507', roughness: .35 }))); m.scale.set(.285, sy, .2); self_.glow.push(m); } // fundo da garganta
    if (o.torch) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.026, .018, .2, 12), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: .35, metalness: .8 })); t.position.set(0, -.1, .07); t.rotation.x = .1; B.haR.add(t); const e = new THREE.Mesh(new THREE.CircleGeometry(.023, 14), new THREE.MeshBasicMaterial({ color: '#fff3d0' })); e.rotation.x = Math.PI / 2; e.position.y = -.101; t.rotation.x = 0; t.add(e); self_.lens = e; }
    return self_;
  }
  // a: {t, step, move 0-1, run, wind 0-1, swing 0-1, stun, down, work, hide, crouch, light, dash, scream, hold}
  const S = Math.sin, C = Math.cos;
  function pose(c, a, dt) {
    const B = c.B, t = a.t + c.seed, P = POSE[c.id] || {}, mon = !!POSE[c.id], k = 1 - Math.exp(-dt * (a.swing > 0 ? 34 : mon ? 13 : 15)), T = {}, r = (n, x = 0, y = 0, z = 0) => { const q = T[n] || (T[n] = [0, 0, 0]); q[0] += x; q[1] += y; q[2] += z; };
    for (const n in P) r(n, ...P[n]); const p = a.step, m = a.move, amp = (a.run ? .95 : .55) * m * (c.id === 'garca' ? .62 : c.id === 'sapo' ? .75 : 1);
    r('thL', S(p) * -amp - (a.crouch ? .75 : 0)); r('thR', S(p) * amp - (a.crouch ? .75 : 0)); r('shL', Math.max(0, C(p)) * amp * 1.35 + .06 + (a.crouch ? 1.35 : 0)); r('shR', Math.max(0, -C(p)) * amp * 1.35 + .06 + (a.crouch ? 1.35 : 0)); r('ftL', S(p) * .2 * m - (a.crouch ? .5 : 0)); r('ftR', S(p) * -.2 * m - (a.crouch ? .5 : 0));
    r('hips', 0, S(p) * .12 * m, C(p) * .04 * m); r('spine', (a.run ? .2 : .05) * m + S(t * 1.4) * .02 + (a.crouch ? .35 : 0), -S(p) * .1 * m); r('chest', S(t * 1.4) * .025, -S(p) * .1 * m); r('uaL', S(p) * amp * .7); r('uaR', -S(p) * amp * .7); r('faL', -.2 - (a.run ? 1 : .15) * m); r('faR', -.2 - (a.run ? 1 : .15) * m); r('head', -(a.run ? .18 : .04) * m - (a.crouch ? .3 : 0)); r('uaL', 0, 0, .05); r('uaR', 0, 0, -.05);
    if (mon) { // tiques: a cabeça trava e estala
      const n = Math.floor(t * 1.7), h = Math.abs(S(n * 91.7) * 43758) % 1, tw = h > .72 ? S(t * 46) * .09 : 0; r('head', tw, S(n * 3.1) * .22 * (h > .4 ? 1 : .2), S(n * 7.7) * .2 + tw); r('neck', 0, S(t * .7) * .08, tw); r('jaw', .08 + .08 * Math.max(0, S(t * 2.1))); if (c.id === 'sapo') r('jaw', .1 + .14 * Math.max(0, S(t * 1.3)));
      const w = a.wind, s = a.swing; if (w > 0) { r('uaR', -2.3 * w, 0, -.3); r('faR', -.5 * w); r('chest', -.25 * w, -.45 * w); r('uaL', -.9 * w, 0, .3); r('jaw', .5 * w); }
      if (s > 0) { r('uaR', -1.25, .2, .45); r('faR', -.1); r('chest', .35, .55); r('uaL', -1.2, 0, -.2); r('faL', -.2); r('jaw', .55); r('head', .1); }
      if (a.dash) { r('spine', .5); r('chest', .25); r('uaL', -2, 0, .1); r('uaR', -2, 0, -.1); r('head', -.55); r('jaw', .5); }
      if (a.scream && c.id === 'garca') { const q = S(t * 60) * .03; r('chest', .12); r('neck', .2); r('head', .1 + q, q, .25 + q * 2); r('jaw', .6); r('uaL', .2, 0, .5); r('uaR', .2, 0, -.5); } else if (a.scream) { const q = S(t * 60) * .03; r('spine', -.25); r('chest', -.3); r('head', -.3 + q, q, q * 2); r('jaw', .75); r('uaL', .25, 0, .7); r('uaR', .25, 0, -.7); r('faL', -.5); r('faR', -.5); }
      if (a.stun) { r('spine', .45); r('head', .3 + S(t * 9) * .1, S(t * 7) * .3); r('uaL', -1.9, 0, -.5); r('uaR', -1.9, 0, .5); r('faL', -1.1); r('faR', -1.1); }
      if (a.neck) { r('chest', .5 * a.neck); r('neck', 1.15 * a.neck); r('head', -.95 * a.neck); }
    } else {
      if (a.light && !a.down && !a.work) { r('uaR', -1.02 - T.uaR[0], -.12); r('faR', -.5 - T.faR[0]); }
      if (a.work) { const w = S(t * 7); r('uaL', -1.35 + w * .1); r('uaR', -1.4 - w * .1); r('faL', -.3 + w * .12); r('faR', -.2); r('spine', .12); }
      if (a.down) { r('uaL', -2.3 + S(t * 2) * .2 * (1 + m)); r('uaR', -1.9 - S(t * 2) * .2 * (1 + m)); r('head', -.55); r('thL', .1); r('shL', .3); }
      if (a.stun) { r('spine', .3); r('head', .25); }
    }
    for (const n in B) { const q = T[n] || [0, 0, 0], R = B[n].rotation; R.x += (q[0] - R.x) * k; R.y += (q[1] - R.y) * k; R.z += (q[2] - R.z) * k; }
    const leg = c.j.hips[1]; B.hips.position.y += ((a.crouch ? leg * .68 : leg + Math.abs(S(p)) * .035 * m * leg - .02) - B.hips.position.y) * k;
    if (c.screen) { c.screen.uniforms.t.value = t; c.screen.uniforms.a.value += (((a.wind || a.swing || a.scream) ? 1 : 0) - c.screen.uniforms.a.value) * k; } if (c.lens) c.lens.visible = !!a.light;
  }
  return { make, pose, load, matFor };
})();

// Menu, entrada, HUD e som.
{
const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let sel = { role: 's', killer: 'inquilino', surv: 'bia', diff: 'normal' };
try { const s = JSON.parse(localStorage.getItem('salina') || '{}'); if (KILLERS[s.killer] && SURVIVORS[s.surv] && DIFF[s.diff]) Object.assign(sel, s); } catch {}
const seg = (id, key, items) => { $(id).innerHTML = items.map(([v, n]) => `<button data-v="${v}" aria-pressed="${sel[key] === v}">${n}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (b) { sel[key] = b.dataset.v; try { localStorage.setItem('salina', JSON.stringify(sel)); } catch {} menu(); } }; };
function menu() {
  const focus = document.activeElement?.dataset?.v;
  seg('role', 'role', [['s', 'Sobrevivente'], ['k', 'Monstro']]); seg('kpick', 'killer', Object.entries(KILLERS).map(([i, k]) => [i, k.name])); seg('spick', 'surv', Object.entries(SURVIVORS).map(([i, k]) => [i, k.name + '<br>' + k.job])); seg('diff', 'diff', Object.entries(DIFF).map(([i, k]) => [i, k.name]));
  if (focus) document.querySelector(`[data-v="${focus}"]`)?.focus();
  const K = KILLERS[sel.killer]; $('kname').textContent = K.name; $('klore').textContent = K.lore; $('moves').innerHTML = K.moves.map(m => `<li><b>${m.name}</b>: ${m.d}</li>`).join('');
  $('sbox').hidden = $('diff').hidden = $('diff').previousElementSibling.hidden = sel.role === 'k'; $('sbox').hidden = sel.role === 'k'; $('sdesc').textContent = SURVIVORS[sel.surv].d;
  $('keys').textContent = sel.role === 'k' ? 'WASD anda e o mouse gira a câmera (ou setas esquerda e direita). Clique ou Espaço ataca. Q, E e R são os golpes. Impeça pelo menos 3 fugas para vencer.' : 'WASD anda e o mouse gira a câmera (ou setas esquerda e direita). Shift corre. Segure E para consertar, socorrer ou derrubar estantes. Q usa a habilidade. No celular, os botões aparecem na tela.';
}
// ---- entrada ----
const key = {}, hit = {}, joy = { x: 0, y: 0, id: null }; let tc = matchMedia('(pointer:coarse)').matches, paused = false, running = false;
const map = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'cl', KeyD: 'r_', ArrowRight: 'cr', ShiftLeft: 'run', ShiftRight: 'run', KeyE: 'e', KeyQ: 'q', KeyR: 'r', Space: 'sp' };
const press = (n, v) => { if (v && !key[n]) hit[n] = true; key[n] = v; };
addEventListener('keydown', e => { if (!running) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause(!paused); return; } const n = map[e.code]; if (!n || paused || G.over) return; e.preventDefault(); if (!e.repeat) { if (n === 'sp' && chk) return tryCheck(); press(n, true); } });
addEventListener('keyup', e => { const n = map[e.code]; if (n) press(n, false); }); const clear = () => { for (const n in key) key[n] = false; for (const n in hit) hit[n] = false; joy.x = joy.y = 0; joy.id = null; $('stick').firstChild.style.transform = ''; };
addEventListener('blur', () => { clear(); if (running && !G.over) pause(true); });
$('stick').onpointerdown = e => { joy.id = e.pointerId; $('stick').setPointerCapture(e.pointerId); jm(e); }; const jm = e => { if (e.pointerId !== joy.id) return; const r = $('stick').getBoundingClientRect(); let x = (e.clientX - r.x - 62) / 50, y = (e.clientY - r.y - 62) / 50, n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } joy.x = n < .2 ? 0 : x; joy.y = n < .2 ? 0 : y; $('stick').firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
$('stick').onpointermove = jm; $('stick').onpointerup = $('stick').onpointercancel = () => { joy.id = null; joy.x = joy.y = 0; $('stick').firstChild.style.transform = ''; };
// câmera: mouse preso, arrastar ou setas
let yaw = 0, pitch = .2, drag = null; const look = (x, y, k) => { yaw += x * k; pitch = clamp(pitch + y * k, -.35, .75); };
const grab = () => { if (tc) return; try { const p = View.dom.requestPointerLock(); p?.catch?.(() => {}); } catch {} };
View.dom.onpointerdown = e => { if (!running || paused || G.over) return; if (e.pointerType === 'mouse') { const had = document.pointerLockElement === View.dom; if (!had) grab(); if (e.button === 0) { if (chk) tryCheck(); else if (G.me.kind === 'k') hit.sp = true; } } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; View.dom.setPointerCapture(e.pointerId); };
View.dom.onpointermove = e => { if (!running || paused) return; if (document.pointerLockElement === View.dom) look(clamp(e.movementX, -150, 150), clamp(e.movementY, -150, 150), .0024); else if (drag && drag.id === e.pointerId) { look(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === 'touch' ? .0065 : .005); drag.x = e.clientX; drag.y = e.clientY; } };
View.dom.onpointerup = View.dom.onpointercancel = () => drag = null;
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && running && !paused && !G.over) pause(true); });
function input(dt) { yaw += ((key.cr ? 1 : 0) - (key.cl ? 1 : 0)) * dt * 2.4; const k = G.me.kind === 'k', o = { x: (key.r_ ? 1 : 0) - (key.l ? 1 : 0) + joy.x, y: (key.d ? 1 : 0) - (key.u ? 1 : 0) + joy.y, run: key.run, q: hit.q, r: hit.r, e: hit.e, use: key.e, atk: key.sp || hit.sp }; const a = o.x, b = -o.y; o.x = Math.cos(yaw) * b - Math.sin(yaw) * a; o.y = Math.sin(yaw) * b + Math.cos(yaw) * a; if (o.q || k && (o.e || o.r || o.atk)) G.me.dir = yaw; hit.q = hit.e = hit.r = hit.sp = false; if (k) o.use = false; return o; }
// ---- teste de precisão no conserto ----
let chk = null, chkIn = 3;
function checkStep(dt) {
  const a = G.me.act; if (!a || a.t !== 'lamp') { chk = null; $('check').hidden = true; chkIn = Math.max(chkIn, 1.5); return; }
  if (!chk) { if ((chkIn -= dt) <= 0) { chk = { t: 0, z: rnd(.75, .4), l: a.o }; $('zone').style.cssText = `left:${chk.z * 100}%;width:17%`; $('check').hidden = false; } return; }
  chk.t += dt / 1.4; $('pin').style.left = chk.t * 100 + '%'; if (chk.t >= 1) tryCheck(true);
}
function tryCheck(miss) { if (!chk) return; const ok = !miss && chk.t > chk.z - .015 && chk.t < chk.z + .175, l = chk.l; if (ok) { l.p = Math.min(.999, l.p + .07); tone(880, .12, 'triangle', .12); } else { l.p = Math.max(0, l.p - .06); ping(l, 'Faísca', 3); say('Faísca! Isso fez barulho.'); tone(110, .25, 'sawtooth', .12); } chk = null; chkIn = rnd(4.5, 2.5); $('check').hidden = true; }
$('check').onpointerdown = e => { e.preventDefault(); tryCheck(); };
// ---- som ----
let ac, master, muted = false, beat = 0;
function audio() { if (ac) { ac.resume(); return; } try { ac = new AudioContext(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ac.destination); for (const f of [55, 58.3, 82]) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = .03; l.frequency.value = f / 700; m.gain.value = .02; l.connect(m).connect(g.gain); o.connect(g).connect(master); o.start(); l.start(); } } catch { ac = null; } }
function tone(f, d, type = 'sine', v = .15, to) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(master); o.start(); o.stop(t + d); }
const SND = { hit: () => { tone(220, .3, 'sawtooth', .2, 60); }, down: () => tone(330, .8, 'sawtooth', .15, 50), dead: () => tone(140, 1.4, 'sawtooth', .2, 30), lamp: () => [440, 554, 659].forEach((f, i) => setTimeout(() => tone(f, .5, 'triangle', .13), i * 90)), open: () => [220, 330, 440].forEach((f, i) => setTimeout(() => tone(f, 1, 'square', .06), i * 180)), rack: () => tone(90, .4, 'square', .2, 35), stun: () => tone(700, .5, 'square', .07, 120), cast: () => tone(95, .6, 'sawtooth', .12, 190), skill: () => tone(500, .25, 'triangle', .12, 800), glitch: () => [900, 300, 1200].forEach((f, i) => setTimeout(() => tone(f, .07, 'square', .07), i * 60)), trap: () => tone(260, .5, 'square', .12, 900), grab: () => tone(600, .35, 'triangle', .15, 120), slam: () => tone(70, .4, 'square', .2, 30), swing: () => tone(300, .12, 'triangle', .08, 150), saved: () => tone(440, .4, 'triangle', .12, 660), out: () => tone(660, .6, 'triangle', .12, 990), last: () => tone(65, 2, 'sawtooth', .15, 130) };
// ---- eventos ----
let msgT = 0; const say = m => { $('msg').textContent = m; $('msg').style.opacity = 1; msgT = 2.8; };
function events() { for (const e of G.ev.splice(0)) {
  const me = G.me, d = e.p && e.p.x !== undefined ? hyp(me, e.p) : 0; if (d < 650 || ['lamp', 'open', 'last', 'down', 'dead'].includes(e.n)) SND[e.n]?.();
  const n = e.x && e.x.id ? SURVIVORS[e.x.id]?.name : ''; if (e.n === 'hit' && e.x === me) View.hit(.4); if (e.n === 'slam' && d < 300) View.hit(.3);
  if (e.n === 'down') say(e.x === me ? 'Você caiu. Espere socorro.' : `${n} caiu!`); if (e.n === 'dead') say(e.x === me ? 'A salina ficou com você.' : `${n} se foi.`); if (e.n === 'saved') say(e.x === me ? 'De pé outra vez. Corra!' : `${n} voltou de pé.`);
  if (e.n === 'lamp') say(`Lampião aceso: ${Math.min(e.x, RULES.need)} de ${RULES.need}`); if (e.n === 'open') say(me.kind === 's' ? 'Os portões abriram! Fuja por um dos lados.' : 'Os portões abriram. Guarde as saídas!'); if (e.n === 'out' && e.x !== me) say(`${n} escapou.`);
  if (e.n === 'last') say(e.x === me ? 'Só resta você. Aguente até o amanhecer!' : 'Resta um. O amanhecer está chegando.'); if (e.n === 'cast' && (d < 420 || e.x === 'Queda de luz')) say(e.x + (e.x.endsWith('marcado') ? '' : '!')); if (e.n === 'glitch' && e.x === me) say('Controles invertidos!'); if (e.n === 'ink' && e.x === me) say('Carimbado! A tinta te denuncia.'); if (e.n === 'trap' && e.x === me) say('Caixa-surpresa! Você está preso.');
} }
let hudT = 0, abBuilt = '';
function hud(dt) {
  const me = G.me, d = hyp(me, G.k); if ((msgT -= dt) < 0) $('msg').style.opacity = 0;
  if (me.kind === 's') { const f = clamp(1 - d / 420, 0, 1); $('fear').style.opacity = f * .75; if ((beat -= dt) < 0 && f > 0) { beat = 1.05 - f * .65; tone(62, .14, 'sine', .3 * f + .08, 40); setTimeout(() => tone(52, .14, 'sine', .22 * f, 36), 130); } } else $('fear').style.opacity = 0;
  if ((hudT -= dt) > 0) return; hudT = .08; const L = Math.max(0, Math.ceil(G.left)); $('clock').textContent = (L / 60 | 0) + ':' + String(L % 60).padStart(2, '0'); const n = G.lamps.filter(l => l.lit).length; $('obj').textContent = G.open ? 'Portões abertos' : `Lampiões ${n} de ${RULES.need}`;
  $('team').innerHTML = G.s.map(s => `<div class="${s.st === 'down' ? 'bad' : s.st !== 'ok' ? 'off' : ''}">${SURVIVORS[s.id].name}${s === me ? ' (você)' : ''}${s.st === 'down' ? ', ' + Math.ceil(s.bleed) + ' s' : s.st === 'out' ? ' fugiu' : ''}<i style="width:${s.st === 'ok' ? s.hp : 0}%"></i></div>`).join('');
  $('stam').style.display = me.kind === 's' ? '' : 'none'; if (me.kind === 's') $('stam').firstChild.style.cssText = `width:${me.stam}%;${me.tired ? 'background:#e2513c' : ''}`;
  const A = me.kind === 'k' ? [['Espaço', 'Ataque', 'atk', 1.5], ...KILLERS[me.id].moves.map(m => [m.k.toUpperCase(), m.k === 'e' && G.save ? 'Voltar ao ponto' : m.name, m.k, m.cd])] : [['Q', SURVIVORS[me.id].ab, 'q', SURVIVORS[me.id].cd]];
  $('abil').innerHTML = A.map(([k, n, id, cd]) => `<div><i style="height:${clamp(me.cd[id] / cd, 0, 1) * 100}%"></i><span><b>${k}${me.cd[id] > .5 && id !== 'atk' ? ' · ' + Math.ceil(me.cd[id]) : ''}</b>${n}</span></div>`).join('');
  for (const b of $('touch').children) { const id = b.dataset.cd; if (id) { b.style.opacity = me.cd[id] > 0 ? .45 : 1; } }
  let h = ''; if (me.kind === 's') { const E = tc ? 'Segure Usar' : 'Segure E'; if (me.st === 'down') h = 'Você está no chão. Um aliado pode te levantar.'; else if (!me.act) { const x = context(me); if (x) h = x.t === 'help' ? `${E} para levantar ${SURVIVORS[x.o.id].name}` : x.t === 'lamp' ? `${E} para consertar o lampião` : 'Derrube a estante (E) quando o monstro estiver colado'; } } else if (me.stun > 0) h = 'Atordoado'; else if (me.phase) h = 'Atravessando paredes'; if ($('hint').textContent !== h) $('hint').textContent = h;
}
// ---- fluxo ----
function begin() { audio(); newGame({ ...sel }); G.k.cd.atk = 0; chk = null; chkIn = 3; clear(); $('menu').hidden = true; $('game').hidden = false; View.begin($('game')); { const c = G.k === G.me ? { x: W * T / 2, y: 0 } : G.lamps.slice().sort((a, b) => hyp(a, G.me) - hyp(b, G.me))[0]; yaw = Math.atan2(c.y - G.me.y, c.x - G.me.x); pitch = .2; } grab(); $('over').hidden = true; $('check').hidden = true; paused = false; running = true; document.body.classList.toggle('tc', tc); document.body.style.overflow = 'hidden';
  const B = G.me.kind === 'k' ? [['sp', 'Atacar', ''], ...KILLERS[G.me.id].moves.map(m => [m.k, m.name, m.k])] : [['run', 'Correr', ''], ['e', 'Usar', ''], ['q', SURVIVORS[G.me.id].ab, 'q']];
  $('touch').innerHTML = B.map(([k, n, cd]) => `<button data-k="${k}" data-cd="${cd}">${n}</button>`).join(''); for (const b of $('touch').children) { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(b.dataset.k, true); }; b.onpointerup = b.onpointercancel = () => press(b.dataset.k, false); }
  say(G.me.kind === 'k' ? 'Há quatro pessoas na salina. Cace.' : 'Siga os marcadores até os lampiões.'); }
function panel(title, text, list, again) { $('otitle').textContent = title; $('otext').textContent = text; $('olist').innerHTML = list; $('again').textContent = again; $('over').hidden = false; document.exitPointerLock?.(); $('again').focus(); }
function pause(v) { if (G.over) return; paused = v; clear(); if (v) panel('Pausa', $('keys').textContent, '', 'Continuar'); else { $('over').hidden = true; grab(); } }
function end() { const k = G.me.kind === 'k', dead = G.dead, win = k ? dead >= 3 : G.me.st === 'out', names = { ok: 'Ainda na salina', down: 'Caído', dead: 'Não voltou', out: 'Escapou' }; $('check').hidden = true;
  panel(k ? win ? 'A noite é sua' : dead === 2 ? 'Empate amargo' : 'Eles escaparam' : win ? 'Você viu o sol nascer' : 'A salina venceu', k ? `Você pegou ${dead} de 4 pessoas.` : win ? (G.over === 'dawn' ? 'O amanhecer chegou e o monstro recuou.' : 'Você passou pelo portão.') : `${KILLERS[G.k.id].name} pegou você.`, G.s.map(s => `<li><span>${SURVIVORS[s.id].name}</span><span>${names[s.st]}</span></li>`).join(''), 'Jogar de novo'); }
addEventListener('resize', () => { if (running) View.fit($('game')); });
function leave() { running = false; paused = false; $('game').hidden = true; $('menu').hidden = false; document.body.style.overflow = ''; if (ac) ac.suspend(); menu(); }
$('play').onclick = begin; $('again').onclick = () => G.over ? begin() : pause(false); $('back').onclick = leave; $('pause').onclick = () => { $('pause').blur(); pause(true); }; $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Mudo' : 'Som'; if (master) master.gain.value = muted ? 0 : .8; $('mute').blur(); };
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !tc) { tc = true; document.body.classList.add('tc'); } }); $('game').oncontextmenu = e => e.preventDefault();
let prev = performance.now(), lastArt = ''; function frame(now) { const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if (running) { if (!paused && !G.over) { step(dt, input(dt)); if (G.me.kind === 's') checkStep(dt); events(); if (G.over) end(); } View.render(paused ? 0 : dt, yaw, pitch); hud(paused ? 0 : dt); } else View.menu($('poster'), sel.killer, calm ? 1 : now / 1000); requestAnimationFrame(frame); }
const start = d => { if (d && KILLERS[d.killer]) Object.assign(sel, d); menu(); requestAnimationFrame(frame); }; window.claude?.hot?.snapshot(() => ({ ...sel })); window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}

// Menu, progresso e telas
const $ = s => document.querySelector(s), ui = $('#ui');
const KEY = 'brainrot-furioso-1';
const SV = { coins: 150, spice: 20, fame: 0, max: 0, claimed: [], own: { polpetto: 1, lumacone: 1 }, sel: 'polpetto', mode: 'pizza', ovens: 1, hats: [], hat: {}, q: null, snd: true, mus: true, tut: false };
try { Object.assign(SV, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch { } };
Snd.on = SV.snd; Snd.mus = SV.mus;

const I = (p, c = '#ffc233') => `<svg class="i" viewBox="0 0 32 32" fill="${c}" stroke="#2a0f26" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
const ic = {
  coin: I('<circle cx="16" cy="16" r="12"/><path d="M16 9v14M12 12h6a2 2 0 010 4h-4a2 2 0 000 4h6" fill="none"/>'), spice: I('<path d="M19 9c9 6 4 19-13 19 7-3 5-10 6-15 1-4 5-5 7-4z"/><path d="M18 9c0-3 2-5 5-6" fill="none" stroke="#3f9635" stroke-width="4"/>', '#f0532f'),
  fame: I('<path d="M9 3h14l-4 10h-6z" fill="#1f9c94"/><circle cx="16" cy="20" r="9"/><path d="M16 15v10M11 20h10" fill="none"/>'), oven: I('<path d="M3 28V17a13 13 0 0126 0v11z" fill="#f0c9a0"/><path d="M9 28v-8a7 7 0 0114 0v8z" fill="#5a1f2c"/><path d="M16 17c5 5 3 10 0 10s-5-4 0-10z" fill="#ff9a1f" stroke="none"/>'),
  team: I('<circle cx="11" cy="11" r="6" fill="#ff8fb8"/><path d="M2 28c0-12 18-12 18 0z" fill="#ff8fb8"/><circle cx="22" cy="13" r="5"/><path d="M15 28c0-11 15-11 15 0z"/>'), list: I('<path d="M6 3h20v26l-5-3-5 3-5-3-5 3z" fill="#fff"/><path d="M11 10h10M11 16h10M11 21h6" fill="none"/>'),
  shop: I('<path d="M4 13h24v16H4z" fill="#fff"/><path d="M3 5h26l2 8H1z" fill="#e2381b"/><path d="M11 5l-1 8M21 5l1 8M13 29v-9h7v9" fill="none"/>'), gear: I('<path d="M13 2h6l1 5 4 2 5-1 2 6-4 3v3l3 4-4 5-5-2-3 2-1 3h-6l-1-4-4-2-4 1-3-5 4-4v-3L1 12l3-5 5 1 3-2z" fill="#c3ccd1"/><circle cx="16" cy="16" r="4" fill="#fff"/>'),
  back: I('<path d="M20 5L9 16l11 11" fill="none" stroke-width="5"/>'), pause: I('<path d="M8 5h5v22H8zM19 5h5v22h-5z" fill="#2a0f26"/>'), flag: I('<circle cx="16" cy="16" r="13" fill="#ffd873"/><circle cx="12" cy="12" r="3" fill="#e2381b"/><circle cx="20" cy="17" r="3" fill="#e2381b"/><circle cx="12" cy="21" r="2.5" fill="#e2381b"/>')
};
// cidade do fundo
{
  const cs = ['#f7dfb4', '#e8764a', '#f4b94e', '#d9543a', '#f0a27f']; let h = '', t = '';
  for (let i = -12; i < 18; i++) { const x = i * 62, H = 130 + (i * i * 37 % 90), y = 604 - H; h += `<path d="M${x} ${y}h60v${H}h-60z" fill="${cs[(i + 20) % 5]}"/><path d="M${x + 42} ${y}h18v${H}h-18z" fill="#7a1f2c" opacity=".16"/><path d="M${x - 5} ${y}l35-22 35 22z" fill="#a8341f"/>`; for (let k = 0; k < 2; k++)for (let j = 0; j < 2; j++)h += `<rect x="${x + 11 + k * 23}" y="${y + 16 + j * 36}" width="13" height="22" rx="6" fill="#1f7f78"/>`; }
  h += '<g transform="rotate(7 330 600)"><path d="M300 380h56v224h-56z" fill="#fff0cf"/><path d="M338 380h18v224h-18z" fill="#dcae80"/>' + [380, 425, 470, 515, 560].map(y => `<path d="M294 ${y}h68v8h-68z" fill="#e9c794"/><path d="M308 ${y + 40}v-20a6 6 0 0112 0v20zM326 ${y + 40}v-20a6 6 0 0112 0v20z" fill="#8c4a3a"/>`).join('') + '</g>';
  for (let i = -24; i < 26; i++)t += `<path d="M${200 + i * 22} 614L${200 + i * 75} 800"/>`; for (const y of [634, 664, 708, 764]) t += `<path d="M-900 ${y}H1300"/>`; $('#town').innerHTML = h; $('#tiles').innerHTML = t;
}
// ---------- palco 3D do menu ----------
const LB = new THREE.Scene(); const LS = lights(LB); LS.position.set(-4, 8, 6);
const plate = new THREE.Mesh(bake([['c', '#d98b3d', 0, -.14, 0, 1.75, .26, 1.75], ['c', '#e2381b', 0, -.01, 0, 1.58, .05, 1.58], ['c', '#ffd873', 0, .005, 0, 1.48, .05, 1.48], ...[0, 1, 2, 3, 4, 5, 6].map(i => ['c', '#c9281a', Math.cos(i * .9) * 1.12, .03, Math.sin(i * .9) * 1.12, .24, .05, .24]), ...[0, 1, 2, 3, 4].map(i => ['s', '#3f9635', Math.cos(i * 1.257 + .4) * .75, .04, Math.sin(i * 1.257 + .4) * .75, .2, .04, .11, 0, i])]), toon); plate.receiveShadow = true; LB.add(plate);
let doll = null, rot = .25, spin = 0, scr = '', dollMood = 0;
function setDoll(id, hat = SV.hat[id]) { if (doll) LB.remove(doll); doll = buildChar(id, hat); LB.add(doll); doll.userData.k = 1; }
function lobbyView() { const wide = VW > VH * 1.1, det = scr === 'detail', d = wide ? 7 : clamp(6.2 / Math.min(1, cam.aspect * 1.55), 8.2, 12); cam.position.set(0, 2.6, d); cam.lookAt(0, 1.05, 0); let ox = 0, oy = 0; if (det) { if (VH < 520) ox = VW * .25; else oy = VH * .24; } else oy = scr === 'end' ? VH * (wide ? .12 : .08) : wide ? -VH * .02 : VH * .03; cam.setViewOffset(VW, VH, ox, oy, VW, VH); }
// retratos
const PIC = {}; {
  const s = new THREE.Scene(); lights(s).castShadow = false; const c = new THREE.PerspectiveCamera(28, 1, .1, 50); R.setPixelRatio(1); R.setSize(280, 280, false);
  for (const k of CHARS) { const m = buildChar(k.id); m.rotation.y = .42; s.add(m); const t = Math.max(1.85, TOP[k.id][0] + .1); c.position.set(0, t * .62, 1.9 + t * 1.85); c.lookAt(0, t * .5, 0); R.render(s, c); PIC[k.id] = gl.toDataURL(); s.remove(m); } resize();
}
// ---------- regras ----------
const day = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
const QP = [['win', 2, 'Vença 2 partidas', 120], ['dmg', 25000, 'Cause 25.000 de dano', 120], ['ko', 8, 'Faça 8 nocautes', 100], ['pizza', 2, 'Asse 2 pizzas você mesmo', 130], ['sup', 6, 'Use a fúria 6 vezes', 90], ['play', 4, 'Jogue 4 partidas', 100]];
function quests() { if (SV.q?.d !== day()) { SV.q = { d: day(), l: QP.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3).map(i => ({ i, n: 0, ok: false })) }; save(); } return SV.q.l; }
const TRK = Array.from({ length: 30 }, (_, i) => { const at = (i + 1) * 35, who = { 2: 'gallina', 7: 'moedor', 13: 'orca', 20: 'flamingo', 29: 'caranguejo' }[i]; return { at, who, k: who ? 'who' : i % 3 === 0 ? 'oven' : i % 3 === 1 ? 'coins' : 'spice', n: i % 3 === 0 ? 1 : i % 3 === 1 ? 80 + i * 10 : 15 + i * 2 }; });
const give = (k, n) => { if (k === 'coins') SV.coins += n; if (k === 'spice') SV.spice += n; if (k === 'oven') SV.ovens += n; if (k === 'who') { if (SV.own[n]) SV.coins += 400; else SV.own[n] = 1; } save(); };
const rname = r => r.k === 'who' ? CH[r.who].name : r.k === 'oven' ? 'Forno surpresa' : r.n + (r.k === 'coins' ? ' moedas' : ' temperos');
const upC = l => [60 + l * l * 45, 8 + l * 9];
const claimable = () => TRK.filter((r, i) => SV.max >= r.at && !SV.claimed.includes(i)).length;
function toast(t) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; ui.append(d); setTimeout(() => d.remove(), 2200); }
const cash = () => `<span class="cash">${ic.coin}${SV.coins}</span><span class="cash">${ic.spice}${SV.spice}</span>`;
const head = (t, to = 'lobby') => `<div class="bar"><button data-go="${to}" aria-label="Voltar">${ic.back}</button><h2>${t}</h2>${cash()}</div>`;
const page = (t, b, c) => `<section class="screen" style="--sc:${c}">${head(t)}<div class="body">${b}</div></section>`;
let cur = null, oven = null, shopTab = null;
const V = {
  lobby() {
    const c = CH[SV.sel], m = MODES[SV.mode], q = quests().filter(q => !q.ok && q.n >= QP[q.i][1]).length, n = claimable(), dot = k => k ? `<span class="dot">${k}</span>` : '';
    setDoll(SV.sel);
    return `<main class="lobby"><div class="top"><button class="cash" data-go="fama" aria-label="Fama ${SV.fame}">${ic.fame}${SV.fame}</button>${cash()}<button data-go="config" aria-label="Ajustes">${ic.gear}</button></div>
    <div class="title"><h1>Brainrot Furioso</h1></div>
    <div class="hero"><div><h2>${c.name}</h2><p>Nível ${SV.own[SV.sel]}, ${c.role.toLowerCase()}</p></div><button data-say="1">Falar</button></div>
    <div class="go"><button class="mode" data-go="modos">${ic.flag}<span>${m.n}<small>${m.map && MAPS[m.map].n}</small></span></button><button class="red" data-play="1">Jogar</button></div>
    <nav><button data-go="turma">${ic.team}Turma</button><button data-go="forno">${ic.oven}Forno${dot(SV.ovens)}</button><button data-go="fama">${ic.fame}Fama${dot(n)}</button><button data-go="missoes">${ic.list}Missões${dot(q)}</button><button data-go="loja">${ic.shop}Loja</button></nav></main>`;
  },
  modos: () => page('Modos', `<div class="modes">${Object.entries(MODES).map(([k, m]) => `<button data-m="${k}" class="${k === SV.mode ? 'on' : ''}" style="--k:${m.c === '#1f9c94' ? '#147a74' : m.c}"><h3>${m.n}</h3>${m.d}</button>`).join('')}</div>`, '#8c2f3b'),
  turma: () => page('Turma', `<div class="grid">${CHARS.map(c => { const l = SV.own[c.id]; return `<button class="card ${l ? '' : 'no'} ${c.id === SV.sel ? 'on' : ''}" data-c="${c.id}" style="--k:${RAR[c.rar].c}"><span class="pic"><img src="${PIC[c.id]}" alt="">${l ? `<span class="lv">Nível ${l}</span>` : ''}</span><span class="t">${c.name}<small>${RAR[c.rar].n}, ${c.role.toLowerCase()}</small></span></button>`; }).join('')}</div>`, '#1f9c94'),
  detail() {
    const c = CH[cur], l = SV.own[cur], k = 1 + ((l || 1) - 1) * .07, a = c.atk, [uc, us] = upC(l || 1), st = (n, v, m, s) => `<div class="st"><span>${n}</span><i><b style="width:${v / m * 100}%"></b></i><span>${s}</span></div>`; setDoll(cur);
    return `<section class="detail" style="--k:${c.c}">${head(l ? 'Nível ' + l : 'Bloqueado', 'turma')}<i></i><div class="sheet"><h2>${c.name}</h2><div class="row"><span class="tag" style="--k:${RAR[c.rar].c}">${RAR[c.rar].n}</span><span class="tag" style="--k:#fff">${c.role}</span></div><p>${c.desc}</p>
    ${st('Vida', c.hp * k, 9500, Math.round(c.hp * k))}${st('Dano', a.n * a.dmg * k, 2800, Math.round(a.n * a.dmg * k))}${st('Velocidade', c.sp, 4.6, c.sp.toFixed(1))}
    <div class="pw"><p><b>${a.name}</b>Ataque com alcance de ${a.range} casas.</p><p><b>${c.sup.name}</b>${c.sup.d}</p></div>
    <div class="row">${l ? `<button class="teal" data-sel="1">${SV.sel === cur ? 'Escolhido' : 'Escolher'}</button>${l < 9 ? `<button class="gold" data-up="1" ${SV.coins < uc || SV.spice < us ? 'disabled' : ''}>Melhorar ${ic.coin}${uc} ${ic.spice}${us}</button>` : '<button disabled>Nível máximo</button>'}` : `<button class="gold" data-buy="1" ${SV.coins < RAR[c.rar].buy ? 'disabled' : ''}>Desbloquear ${ic.coin}${RAR[c.rar].buy}</button>`}</div></div></section>`;
  },
  forno() {
    oven ||= { pts: [], st: 'idle' }; const o = oven, p = o.pts.reduce((a, b) => a + b, 0), names = ['Morno', 'Dourado', 'Crocante', 'Furioso'];
    const art = `<svg class="big" viewBox="0 0 300 220" id="ovsvg" aria-hidden="true"><path d="M205 50V-4h42v90z" fill="#b5452b" stroke="#2a0f26" stroke-width="6"/><path d="M15 212V140a135 125 0 01270 0v72z" fill="#f4dcb4" stroke="#2a0f26" stroke-width="7"/><path d="M228 48a135 125 0 0154 92v68h-48v-70a130 130 0 00-6-90z" fill="#dba873"/><path d="M72 212v-62a78 74 0 01156 0v62z" fill="#3a1420" stroke="#b5452b" stroke-width="15"/><g class="hot"><path d="M88 206c-8-34 18-40 18-66 20 14 22 32 20 42 12-14 10-34 22-${48 + p * 5} 10 26 30 36 26 62 8-6 12-16 10-24 20 14 24 34 16 52z" fill="#ff7a1f"/><path d="M112 206c-4-22 14-26 18-42 10 10 10 20 10 26 8-8 10-16 12-26 14 14 26 24 20 42z" fill="#ffd34a"/></g><ellipse cx="150" cy="206" rx="56" ry="10" fill="#d98b3d" stroke="#2a0f26" stroke-width="4"/><path d="M8 210h284v14H8z" fill="#b5452b" stroke="#2a0f26" stroke-width="6"/></svg>`;
    let b; if (o.st === 'prize') b = `<h3>${names[o.tier]}!</h3><div class="prize">${o.win.who ? `<img src="${PIC[o.win.who]}" alt="">` : o.win.hat ? ic.shop : ic[o.win.k === 'coins' ? 'coin' : 'spice']}<h3>${o.win.t}</h3><p>${o.win.s}</p></div><button class="gold" data-oven="again">${SV.ovens ? 'Abrir outro' : 'Pegar'}</button>`;
    else if (o.st === 'run') { const w = [26, 20, 15][o.pts.length]; b = `${art}<div class="pts">${[0, 1, 2].map(i => `<i class="${o.pts[i] === 2 ? 'b' : o.pts[i] ? 'a' : ''}"></i>`).join('')}</div><div class="gauge"><i style="left:${o.z - w}%;width:${w * 2}%"></i><i style="left:${o.z - w / 3}%;width:${w / 1.5}%"></i><b id="ndl"></b></div><button class="gold" data-oven="hit">Assar</button>`; }
    else b = `${art}<h3>${SV.ovens ? SV.ovens + (SV.ovens > 1 ? ' fornos prontos' : ' forno pronto') : 'Forno apagado'}</h3><p>${SV.ovens ? 'Pare o ponteiro no amarelo três vezes. Quanto melhor o ponto, maior o prêmio.' : 'Vença partidas para ganhar outro forno.'}</p><button class="gold" data-oven="start" ${SV.ovens ? '' : 'disabled'}>Acender</button>`;
    return page('Forno', `<div class="forno">${b}</div>`, '#8c2f3b');
  },
  fama: () => page('Caminho da fama', `<div class="list"><p style="color:#fff;text-align:center">Sua maior fama: ${SV.max}</p>${TRK.map((r, i) => { const g = SV.claimed.includes(i), ok = SV.max >= r.at; return `<div class="item" style="${g ? 'opacity:.6' : ''}">${r.who ? `<img src="${PIC[r.who]}" alt="" height="58">` : ic[{ oven: 'oven', coins: 'coin', spice: 'spice' }[r.k]]}<div>${rname(r)}<small>${r.at} de fama</small>${ok ? '' : `<div class="prog"><b style="width:${Math.min(100, SV.max / r.at * 100)}%"></b></div>`}</div>${g ? 'Pego' : ok ? `<button class="gold" data-claim="${i}">Pegar</button>` : ''}</div>`; }).join('')}</div>`, '#c4532c'),
  missoes: () => page('Missões', `<div class="list">${quests().map((q, i) => { const [, n, t, r] = QP[q.i]; return `<div class="item">${ic.list}<div>${t}<small>${Math.min(n, Math.round(q.n))} de ${n}</small><div class="prog"><b style="width:${Math.min(100, q.n / n * 100)}%"></b></div></div>${q.ok ? 'Feita' : q.n >= n ? `<button class="gold" data-quest="${i}">Pegar</button>` : `<span>${ic.coin}${r}</span>`}</div>`; }).join('')}<p style="color:#fff;text-align:center">Missões novas todo dia.</p></div>`, '#1f9c94'),
  loja: () => page('Loja', `<div class="list"><div class="item">${ic.oven}<div>Forno surpresa<small>Um prêmio para assar</small></div><button class="gold" data-shop="oven" ${SV.coins < 180 ? 'disabled' : ''}>${ic.coin}180</button></div><div class="item">${ic.spice}<div>30 temperos<small>Para melhorar a turma</small></div><button class="gold" data-shop="spice" ${SV.coins < 120 ? 'disabled' : ''}>${ic.coin}120</button></div>${Object.entries(HATS).map(([k, h]) => { const o = SV.hats.includes(k), on = SV.hat[SV.sel] === k; return `<div class="item"><img src="${hatPic(k)}" alt="" height="64"><div>${h.n}<small>${on ? 'Usando agora' : 'Em ' + CH[SV.sel].name}</small></div>${o ? `<button class="teal" data-hat="${k}">${on ? 'Tirar' : 'Usar'}</button>` : `<button class="gold" data-shop="${k}" ${SV.coins < h.cost ? 'disabled' : ''}>${ic.coin}${h.cost}</button>`}</div>`; }).join('')}<p style="color:#fff;text-align:center">Só moedas do jogo. Nada aqui custa dinheiro de verdade.</p></div>`, '#c4532c'),
  config: () => page('Ajustes', `<div class="list"><div class="item">${ic.gear}<div>Efeitos e vozes</div><button data-set="snd">${SV.snd ? 'Ligado' : 'Desligado'}</button></div><div class="item">${ic.gear}<div>Música</div><button data-set="mus">${SV.mus ? 'Ligada' : 'Desligada'}</button></div><div class="item">${ic.list}<div>Como jogar<small>Dedo esquerdo anda, direito mira e solta para atirar. Um toque rápido atira no rival mais perto. Acerte tiros para encher a pimenta e soltar a fúria. No manjericão você some.</small><small>No computador: WASD, clique e espaço.</small></div><span></span></div></div>`, '#1f9c94')
};
const HP = {}; function hatPic(k) { const id = SV.sel + k; if (HP[id]) return HP[id]; const s = new THREE.Scene(); lights(s).castShadow = false; const c = new THREE.PerspectiveCamera(26, 1, .1, 50), m = buildChar(SV.sel, k), t = TOP[SV.sel][0]; m.rotation.y = .4; s.add(m); c.position.set(0, t, 4); c.lookAt(0, t - .05, 0); R.setPixelRatio(1); R.setSize(200, 200, false); R.render(s, c); HP[id] = gl.toDataURL(); resize(); return HP[id]; }
function go(s) { const y = scr === s && $('.body') ? $('.body').scrollTop : 0; if (s !== 'forno') oven = oven?.st === 'run' ? oven : null; scr = s; ui.innerHTML = V[s](); if (y && $('.body')) $('.body').scrollTop = y; }
function play() {
  Snd.init(); scr = 'game'; pad.mv = pad.aim = pad.sup = null; document.body.classList.add('play'); G = new Match(SV.mode, SV.sel, finish); window.G_ = G; Snd.say(CH[SV.sel].fala);
  ui.innerHTML = `<div class="hud"><button data-pause="1" aria-label="Pausar">${ic.pause}</button><div class="sc" id="sc"></div><span></span></div>`;
}
function leave() { G?.free(); G = null; document.body.classList.remove('play'); }
function finish(m) {
  const w = m.win, n = m.place_, fm = m.mode === 'molho' ? [0, 30, 20, 14, 8, 2, -2, -5, -8][n] : w === 1 ? 25 : w ? 6 : -5, co = m.mode === 'molho' ? Math.max(10, 65 - n * 7) : w === 1 ? 50 : 20, sp = w === 1 ? 8 : 3, ov_ = w === 1 || (m.mode === 'molho' && n <= 3), old = SV.fame;
  SV.fame = Math.max(0, SV.fame + fm); SV.max = Math.max(SV.max, SV.fame); SV.coins += co; SV.spice += sp; if (ov_) SV.ovens++; SV.tut = true;
  for (const q of quests()) q.n += { win: w === 1 ? 1 : 0, play: 1, dmg: m.stats.dmg, ko: m.stats.ko, pizza: m.stats.pizza, sup: m.stats.sup }[QP[q.i][0]]; save(); leave(); scr = 'end'; setDoll(SV.sel); dollMood = w === 1 ? 1 : 0; const d = SV.fame - old;
  ui.innerHTML = `<section class="end"><h1>${m.mode === 'molho' ? n + 'º lugar' : w === 1 ? 'Vitória' : w ? 'Empate' : 'Derrota'}</h1><div class="sheet"><div class="nums"><span><b>${Math.round(m.stats.dmg).toLocaleString('pt-BR')}</b>dano</span><span><b>${m.stats.ko}</b>nocautes</span><span><b>${m.mode === 'pizza' ? m.stats.pizza : m.stats.sup}</b>${m.mode === 'pizza' ? 'pizzas' : 'fúrias'}</span></div><div class="gain"><span class="cash">${ic.fame}${d >= 0 ? '+' : ''}${d}</span><span class="cash">${ic.coin}+${co}</span><span class="cash">${ic.spice}+${sp}</span>${ov_ ? `<span class="cash">${ic.oven}+1</span>` : ''}</div><div class="row"><button data-go="lobby">Menu</button>${ov_ ? '<button class="gold" data-go="forno">Ir ao forno</button>' : ''}<button class="red" data-play="1">De novo</button></div></div></section>`;
}
function bakeIt() {
  const o = oven, p = o.pts.reduce((a, b) => a + b, 0), t = o.tier = p > 5 ? 3 : p > 3 ? 2 : p > 1 ? 1 : 0, lock = CHARS.filter(c => !SV.own[c.id] && c.rar <= t), hats = Object.keys(HATS).filter(h => !SV.hats.includes(h)), r = Math.random(); SV.ovens--;
  if (lock.length && r < [0, .08, .18, .35][t]) { const c = pick(lock); SV.own[c.id] = 1; o.win = { who: c.id, t: c.name, s: 'Novo na sua turma!' }; Snd.say(c.fala); }
  else if (hats.length && r > 1 - [0, .03, .08, .2][t]) { const h = pick(hats); SV.hats.push(h); o.win = { hat: h, t: HATS[h].n, s: 'Use na loja, em qualquer personagem.' }; }
  else if (r < .65) { const n = [30, 60, 110, 220][t] + (Math.random() * 20 | 0); SV.coins += n; o.win = { k: 'coins', t: n + ' moedas', s: 'Saiu quentinho.' }; } else { const n = [8, 16, 28, 55][t]; SV.spice += n; o.win = { k: 'spice', t: n + ' temperos', s: 'Para melhorar a turma.' }; } o.st = 'prize'; save(); Snd.p('win');
}
const act = {
  go: v => go(v), play, say: () => { Snd.say(CH[SV.sel].fala); toast(CH[SV.sel].fala); doll.userData.k = 1; }, m: v => { SV.mode = v; save(); go('lobby'); }, c: v => { cur = v; go('detail'); }, sel: () => { SV.sel = cur; save(); Snd.say(CH[cur].name); go('lobby'); },
  up: () => { const [a, b] = upC(SV.own[cur]); if (SV.coins < a || SV.spice < b) return; SV.coins -= a; SV.spice -= b; SV.own[cur]++; save(); Snd.p('win'); go('detail'); }, buy: () => { const p = RAR[CH[cur].rar].buy; if (SV.coins < p) return; SV.coins -= p; SV.own[cur] = 1; save(); Snd.p('win'); Snd.say(CH[cur].fala); go('detail'); },
  claim: v => { const r = TRK[v]; if (SV.claimed.includes(+v) || SV.max < r.at) return; SV.claimed.push(+v); give(r.k, r.who || r.n); Snd.p('good'); go('fama'); toast(rname(r)); }, quest: v => { const q = SV.q.l[v]; if (q.ok) return; q.ok = true; give('coins', QP[q.i][3]); Snd.p('good'); go('missoes'); },
  shop: v => { const c = v === 'oven' ? 180 : v === 'spice' ? 120 : HATS[v].cost; if (SV.coins < c) return; SV.coins -= c; if (v === 'oven') SV.ovens++; else if (v === 'spice') SV.spice += 30; else { SV.hats.push(v); SV.hat[SV.sel] = v; } save(); Snd.p('good'); go('loja'); }, hat: v => { SV.hat[SV.sel] = SV.hat[SV.sel] === v ? null : v; save(); go('loja'); },
  set: v => { SV[v] = !SV[v]; Snd.on = SV.snd; Snd.mus = SV.mus; save(); go('config'); },
  oven: v => {
    const o = oven; if (v === 'again') { oven = null; return go('forno'); } if (v === 'start') { if (!SV.ovens) return; o.st = 'run'; o.pts = []; o.z = rnd(70, 30); o.t = 0; return go('forno'); }
    const w = [26, 20, 15][o.pts.length], d = Math.abs(o.x - o.z), p = d < w / 3 ? 2 : d < w ? 1 : 0; o.pts.push(p); Snd.p(p ? 'good' : 'bad'); o.z = rnd(75, 25); o.t = rnd(3);
    if (o.pts.length === 3) bakeIt(); go('forno'); if (o.st === 'run') { $('#ovsvg').classList.add('shake'); toast(['Queimou a borda', 'No ponto', 'Perfeito'][p]); }
  },
  pause: () => { G.paused = true; const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = '<div class="box"><h2>Pausa</h2><button class="teal" data-resume="1">Continuar</button><button data-quit="1">Sair da partida</button></div>'; ui.append(d); }, resume: () => { $('.modal')?.remove(); G.paused = false; }, quit: () => { leave(); go('lobby'); }
};
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; Snd.init(); if (!b.dataset.oven) Snd.p('tap'); for (const k in b.dataset) if (act[k]) { act[k](b.dataset[k]); break; } });
let dragX = null; addEventListener('pointerdown', e => { if (!G && !e.target.closest('button,.sheet,.body')) dragX = e.clientX; }); addEventListener('pointermove', e => { if (dragX !== null) { rot += (e.clientX - dragX) * .012; dragX = e.clientX; } }); addEventListener('pointerup', () => dragX = null);
document.addEventListener('visibilitychange', () => { if (document.hidden && G && !G.paused && !G.over) act.pause(); });
// ---------- laço principal ----------
let lt = performance.now(), slow = 0, fr = 0;
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - lt) / 1000, dt = Math.min(.05, raw); lt = now; Snd.music(G && G.time < 30);
  if (G) {
    if (!G.paused) { for (let n = dt > .026 ? 2 : 1, i = 0; i < n && G; i++)G.step(dt / n); if (!G) return; }
    G.view(G.paused ? 0 : dt); R.render(G.sc, cam); G.hud(); const s = $('#sc'), al = G.f.filter(f => !f.dead).length, T = Math.max(0, Math.ceil(G.time)), h = G.mode === 'molho' ? `<span>${al} de pé</span>` : `<span>${G.score[0]}</span><em>${T / 60 | 0}:${String(T % 60).padStart(2, '0')}</em><span>${G.score[1]}</span>`; if (s && s._h !== h) s.innerHTML = s._h = h;
    // aparelho lento: reduz resolução, depois sombras
    if (!G.paused && raw < .3) { slow += raw; if (++fr === 90) { if (slow / 90 > .027) { if (q > .6) { q -= .2; resize(); } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; G.sun.castShadow = false; toon.needsUpdate = true; } } fr = slow = 0; } }
  } else if (['lobby', 'detail', 'end'].includes(scr) && doll) { if (dragX === null) rot += (Math.sin(now / 2600) * .45 - rot) * Math.min(1, dt * .8); doll.userData.k = Math.max(0, (doll.userData.k || 0) - dt * 3); doll.rotation.y = rot; animChar(doll, now / 1000, scr === 'end' && dollMood, dt, doll.userData.k); lobbyView(); R.render(LB, cam); }
  else if (scr === 'forno' && oven?.st === 'run') { const o = oven, n = $('#ndl'); o.t += dt; o.x = 50 + 49 * Math.sin(o.t * (2.3 + o.pts.length * .8)); if (n) n.style.left = o.x + '%'; }
}
go('lobby'); requestAnimationFrame(loop);

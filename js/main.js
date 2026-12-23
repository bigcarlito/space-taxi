// Shell: saves, menus, input, camera and the frame loop.
{
  const $ = id => document.getElementById(id), KEY = 'farelight.v1';
  const save = Object.assign({ bank: 0, up: {}, stars: {}, best: {}, open: 1, sound: true, music: true, calm: matchMedia('(prefers-reduced-motion:reduce)').matches }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play on without saving */ } };
  let R; try { R = new Renderer($('view')); } catch (e) { $('fail').hidden = false; $('fail').textContent = 'The graphics could not start: ' + e.message; throw e; }

  let W, mode = 'title', from = 'title', sel = 0, T = 0, cam = { x: 0, y: 0, w: 1500, h: 850, cx: 0, cy: 0 }, banT = 0, talkT = 0, talk = null, endT = 0, hitstop = 0;
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  Sound.on = save.sound; Sound.music = save.music; Fx.calm = save.calm;

  // ---- menus ----
  const screens = ['title', 'map', 'shop', 'brief', 'pause', 'done'];
  function show(m) {
    mode = m; Sound.playing = m === 'play'; for (const s of screens) $(s).hidden = s !== m; $('hud').hidden = !['play', 'pause'].includes(m);
    if (m === 'map') drawMap(); if (m === 'shop') drawShop(); if (m !== 'play') { Sound.engine(0, 0); keys.clear(); touch.x = touch.y = 0; }
    if (m === 'play') $('view').focus({ preventScroll: true }); else $(m).querySelector('.go,.stop:not(:disabled),button')?.focus({ preventScroll: true });
  }
  function load(li, flip) { W = newWorld(li, save.up, flip); prepare(W, R); Fx.reset(); Sound.mood = li; talk = null; const c = W.cab; cam.cx = c.x; cam.cy = c.y - 100; frameCam(0, true); }
  const looks = ['linear-gradient(#7d9fd6,#ffb27c)|#ffe0a0|70%|44%|30px|#93546a', 'linear-gradient(#2a7fd4,#d8f0f6)|#fffbe0|64%|14%|32px|#3f8578', 'linear-gradient(#54408e,#ff9654)|#ffd08a|24%|46%|40px|#a8433f', 'linear-gradient(#0c1040,#5a3078)|#ff6fc0|70%|24%|20px|#221d50', 'linear-gradient(120deg,#0a1440 30%,#2fae8a 60%,#4a2f8a)|#f4fbff|18%|20%|22px|#a9d3ec', 'linear-gradient(#04050f,#16285a)|#fff2d0|72%|22%|26px|#3f74b8', 'linear-gradient(120deg,#1d0d2b,#a13f5c)|#e08a6a|66%|20%|38px|#74475f', 'linear-gradient(120deg,#07303a,#17b39a 55%,#8f3fa8)|#ff8be0|26%|24%|26px|#46409c', 'linear-gradient(100deg,#030818,#3fa8e0)|#eaffff|76%|30%|30px|#5fa3c4', 'radial-gradient(circle at 50% 44%,#000 20%,#ffb070 23%,#7a2f3f 38%,#120718 66%)|#000|calc(50% - 20px)|calc(44% - 20px)|40px|#3b1830'];
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  function drawMap() {
    $('purse').textContent = `${money(save.bank)} banked, ${Object.values(save.stars).flat().filter(Boolean).length} of ${LEVELS.length * 3} stars`;
    $('route').replaceChildren(...LEVELS.map((L, i) => { const b = el('button', 'stop'), a = el('i'), d = el('div'), [bg, o, x, y, r, g] = looks[i].split('|'), st = save.stars[i]; b.disabled = i >= save.open; a.style.background = bg; for (const [k, v] of [['--o', o], ['--x', x], ['--y', y], ['--r', r], ['--g', g]]) a.style.setProperty(k, v);
      d.append(el('b', '', L.name), el('span', '', i < save.open ? L.act : 'Finish the shift before'), el('span', 'st', [0, 1, 2].map(k => st?.[k] ? '\u2605' : '\u2606').join(''))); d.lastChild.setAttribute('aria-label', `${(st || []).filter(Boolean).length} of 3 stars`); b.append(a, d); b.onclick = () => brief(i); return b; }));
  }
  function drawShop() {
    $('purse2').textContent = money(save.bank) + ' banked';
    $('wares').replaceChildren(...SHOP.map(w => { const lv = save.up[w.id] || 0, d = el('div', 'ware'), l = el('div', 'lv'), b = el('button', '', lv >= 3 ? 'Fully fitted' : `Fit for ${money(w.cost[lv])}`); for (let i = 0; i < 3; i++) l.append(el('i', i < lv ? 'on' : '')); l.setAttribute('role', 'img'); l.setAttribute('aria-label', `Level ${lv} of 3`); b.disabled = lv >= 3 || save.bank < w.cost[lv]; b.onclick = () => { save.bank -= w.cost[lv]; save.up[w.id] = lv + 1; store(); Sound.play('buy'); drawShop(); }; d.append(el('b', '', w.name), el('p', '', w.text), l, b); return d; }));
  }
  function brief(i) {
    sel = i; const L = LEVELS[i], sp = L.sky.space; load(i, false); $('flip').checked = false; $('bAct').textContent = `${L.act}, shift ${i + 1}`; $('bName').textContent = L.name; $('bText').textContent = L.blurb; $('bTip').textContent = L.tip; $('bGoal').textContent = `Deliver ${L.quota} riders. Earn ${money(W.target)} and find all 5 motes for extra stars.`;
    $('flipL').hidden = !save.stars[i]; $('flipT').textContent = sp ? 'Fly the dark side: wilder hazards, 1.5x pay' : 'Fly it twelve hours later: other light, wilder hazards, 1.5x pay'; from = 'map'; show('brief');
  }
  function launch(flip) { load(sel, flip); show('play'); banner(LEVELS[sel].name, 2.6); }
  function finish() {
    const won = W.over === 'won', st = starsFor(W), old = save.stars[sel] || [false, false, false], pay = won ? W.cash : Math.round(W.cash / 2); save.bank += pay;
    const last = sel === LEVELS.length - 1, best = won && W.cash > (save.best[sel] || 0); if (won) { save.stars[sel] = old.map((v, i) => v || st[i]); if (best) save.best[sel] = W.cash; save.open = Math.max(save.open, Math.min(LEVELS.length, sel + 2)); } store();
    $('dHead').textContent = won ? (last ? 'You reached the last stop' : 'Shift complete') : 'Out of cabs'; $('dText').textContent = won ? (last ? 'Past here, even light waits for a ride. Every shift is open: go back for the stars you missed.' : best ? 'Best take yet on this route.' : 'Riders home, lamp still lit.') : `The depot covers the tow and keeps half. ${money(pay)} goes in the bank.`;
    $('stars').replaceChildren(...[`Finish the shift`, `Earn ${money(W.target)}`, 'Find all 5 motes'].map((t, i) => el('div', st[i] ? 'on' : '', t)));
    $('tally').replaceChildren(...[['Earned', money(W.cash)], ['Riders delivered', `${W.done} of ${W.L.quota}`], ['Feather landings', W.feather], ['Longest Glow', W.bestGlow], ['Motes', `${W.motes.filter(m => m.got).length} of 5`], ['Riders lost', W.lost]].flatMap(([a, b]) => [el('dt', '', a), el('dd', '', b)]));
    $('nextB').textContent = won ? (last ? 'Route map' : 'Next shift') : 'Try again'; Sound.play('over'); show('done');
  }
  const click = (id, f) => { $(id).onclick = () => { Sound.init(); Sound.play('click'); f(); }; };
  click('play', () => brief(Math.min(save.open, LEVELS.length) - 1)); click('toMap', () => { from = 'title'; show('map'); }); click('toShop', () => { from = 'title'; show('shop'); }); click('launch', () => launch($('flip').checked)); click('resume', () => show('play')); click('restart', () => launch(W.flip)); click('quit', () => { from = 'title'; show('map'); }); click('again', () => launch(W.flip)); click('dShop', () => { from = 'map'; show('shop'); }); click('pauseB', () => show('pause'));
  click('nextB', () => W.over !== 'won' ? launch(W.flip) : sel === LEVELS.length - 1 ? (from = 'title', show('map')) : brief(sel + 1));
  document.querySelectorAll('.back').forEach(b => b.onclick = () => { Sound.play('click'); const to = from; from = 'title'; show(to); });
  const opts = () => { $('oSound').textContent = `Sound: ${save.sound ? 'on' : 'off'}`; $('oMusic').textContent = `Music: ${save.music ? 'on' : 'off'}`; $('oCalm').textContent = `Shake and flashes: ${save.calm ? 'reduced' : 'full'}`; };
  click('oSound', () => { Sound.setOn(save.sound = !save.sound); store(); opts(); }); click('oMusic', () => { Sound.setMusic(save.music = !save.music); store(); opts(); }); click('oCalm', () => { Fx.calm = save.calm = !save.calm; store(); opts(); }); opts();

  // ---- input ----
  const keys = new Set(), touch = { x: 0, y: 0, id: null }; let qBoost = false, qPulse = false, padWas = {};
  const flyKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyX', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', e => {
    if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') show('pause'); else if (mode === 'pause') show('play'); return; }
    if (mode !== 'play' || e.ctrlKey || e.metaKey) return; if (e.code === 'KeyM') $('oSound').onclick(); if (flyKeys.includes(e.code)) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
    if (['Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) qBoost = true; if (e.code === 'KeyE' || e.code === 'KeyX') qPulse = true;
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (mode === 'play') show('pause'); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') show('pause'); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); Sound.init(); });
  const st = $('stick'), knob = st.firstElementChild; let ox = 0, oy = 0;
  st.onpointerdown = e => { st.setPointerCapture(e.pointerId); touch.id = e.pointerId; ox = e.clientX; oy = e.clientY; const b = st.getBoundingClientRect(); knob.style.left = ox - b.left + 'px'; knob.style.bottom = b.bottom - oy + 'px'; };
  st.onpointermove = e => { if (e.pointerId !== touch.id) return; const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = 1 / Math.max(48, d); touch.x = d < 7 ? 0 : dx * k; touch.y = d < 7 ? 0 : dy * k; knob.style.transform = `translate(${touch.x * 32}px,${touch.y * 32}px)`; };
  st.onpointerup = st.onpointercancel = () => { touch.x = touch.y = 0; touch.id = null; knob.style.transform = ''; }; $('tBoost').onpointerdown = () => qBoost = true; $('tPulse').onpointerdown = () => qPulse = true;
  function input() {
    const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0, i = { x: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + touch.x, y: k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + touch.y, boost: qBoost, pulse: qPulse };
    let gp = null; try { gp = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { /* blocked in some frames */ }
    if (gp) { const z = v => Math.abs(v) < .18 ? 0 : v, b = n => gp.buttons[n]?.pressed, edge = n => { const p = b(n), was = padWas[n]; padWas[n] = p; return p && !was; }; i.x += z(gp.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); i.y += z(gp.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) || b(7) ? 1 : 0); if (edge(0)) i.boost = true; if (edge(2)) i.pulse = true; if (edge(9)) show('pause'); }
    qBoost = qPulse = false; return i;
  }

  // ---- events from the simulation become light, sound and words ----
  function banner(t, s = 2.2) { $('banner').textContent = t; $('banner').classList.add('on'); banT = s; }
  const WRECK = { hole: 'Swallowed whole', lightning: 'Struck by lightning', flare: 'Cooked by the flare', water: 'Lost at sea', jelly: 'Stung out of the sky' };
  function events() {
    const kick = v => { if (!save.calm) Fx.shake = Math.min(1, Fx.shake + v); }, flash = v => { Fx.flash = Math.max(Fx.flash, save.calm ? v * .15 : v); };
    for (const e of W.ev) {
      Sound.play(e.t, e); const { x, y } = e;
      if (e.t === 'land') { for (const a of [0, Math.PI]) Fx.burst(x + Math.cos(a) * 16, y - 2, 9, 90, ['#ffe9cf', '#d9b8d0'], { a, fan: .5, life: .7, r: 5, smoke: 1, grow: 9, drag: 3 }); if (e.fresh) { Fx.text(x, y - 74, ['Rough', 'Clean', 'Feather!'][e.q], ['#ff9a9a', '#fff0dc', '#ffcb7a'][e.q], e.q === 2 ? 27 : 20); if (e.q === 2) Fx.burst(x, y - 10, 22, 190, ['#ffcb7a', e.s.col], { a: -Math.PI / 2, fan: 2.6, g: 260 }); } }
      else if (e.t === 'lift') Fx.burst(x, y - 2, 12, 110, ['#ffe9cf'], { a: Math.PI / 2, fan: 3, smoke: 1, r: 5, grow: 10, drag: 3, life: .6 });
      else if (e.t === 'hit') { Fx.burst(x, y, 16, 260, ['#ffd98a', '#ff7a5a', '#ffffff'], { streak: 1, r: 3, life: .5, g: 300 }); kick(clamp(e.n / 30, .15, .7)); Fx.hurt = 1; if (e.n > 12) hitstop = .05; }
      else if (e.t === 'thud') kick(.3); else if (e.t === 'scrape') Fx.burst(x, y, 2, 160, ['#ffd98a'], { streak: 1, r: 2, life: .3 });
      else if (e.t === 'wreck') { Fx.burst(x, y, 60, 420, ['#ffd98a', '#ff6a5a', '#ff9f5a', '#ffffff'], { streak: 1, r: 4, life: 1, g: 160 }); Fx.burst(x, y, 26, 120, ['#7a5a80', '#4a3560'], { smoke: 1, r: 14, grow: 26, life: 1.5 }); Fx.burst(x, y, 16, 160, ['#ff8a5a'], { r: 18, lit: 1, life: .6 }); Fx.wave(x, y, 800, 1.3); kick(1); flash(.5); banner((WRECK[e.why] || 'Wrecked') + (W.lives ? '. Next cab is on its way' : ''), 2.6); }
      else if (e.t === 'boost') { Fx.burst(x, y, 26, 340, ['#ffb35c', '#ff6a7a', '#fff0c8'], { a: Math.atan2(-e.by, -e.bx), fan: .8, streak: 1, r: 4, life: .5, lit: 1 }); if (!save.calm) Fx.warp = .7; kick(.08); }
      else if (e.t === 'pulse') { Fx.wave(x, y, e.R * 1.25, 1.2, 760); Fx.burst(x, y, 24, 420, ['#a8f4ff', '#6fd0ff'], { streak: 1, r: 2.5, life: .5, drag: 2.5 }); }
      else if (e.t === 'mote') { Fx.burst(x, y, 26, 200, ['#ffc46a', '#fff6d8'], { r: 5, lit: 1 }); Fx.text(x, y - 34, e.all ? 'All motes found!' : '+$15 and a boost', '#ffc46a', 21); }
      else if (e.t === 'board') { talk = e.p; talkT = 4; Sound.talk(e.p); Fx.burst(x ?? W.cab.x, W.cab.y, 14, 120, [e.p.to.col], { r: 4 }); }
      else if (e.t === 'call') { Sound.talk(e.p); if (W.t < 3 || W.waiting.length === 1) banner(`${e.p.name} is waiting at ${e.p.s.n}`); }
      else if (e.t === 'paid') { Fx.text(x, y - 60, `+${money(e.pay)}`, '#ffcb7a', 32); if (e.mult > 1) Fx.text(x, y - 26, `Glow x${e.mult.toFixed(1)}`, '#fff0dc', 18); Fx.burst(x, y - 10, 34, 270, ['#ffcb7a', '#fff0c8', e.p.to.col], { a: -Math.PI / 2, fan: 2, g: 420, life: 1.1 }); Fx.wave(x, y, 260, .5); if (W.L.quota - W.done === 1) banner('Last rider of the shift'); }
      else if (e.t === 'gaveup') banner(`${e.p.name} gave up waiting`); else if (e.t === 'near') Fx.text(x, y - 46, W.rider?.trait === 'thrill' ? 'Whoosh! Tip up' : 'Close one', '#9ff0ff', 18);
      else if (e.t === 'bolt') { const pts = [[x, y]]; let X = x; for (let Y = y - 40; Y > -60; Y -= 40) pts.push([X = x + (X - x) * .8 + (Math.random() - .5) * 52, Y]); Fx.zap.push({ x, y, pts, t: .4 }); flash(.75); kick(.35); Fx.burst(x, y, 26, 330, ['#e8ecff', '#a8b4ff'], { a: -Math.PI / 2, fan: 2.6, streak: 1, r: 3, g: 500 }); Fx.wave(x, y, 420, .8); }
      else if (e.t === 'warp') { Fx.wave(x, y, 360, 1); Fx.wave(e.x2, e.y2, 420, 1.2); Fx.warp = save.calm ? .2 : 1; Fx.burst(e.x2, e.y2, 34, 300, [e.col, '#ffffff'], { r: 5, lit: 1 }); cam.snap = 1; }
      else if (e.t === 'shatter') Fx.burst(x, y, 12, 220, e.kind === 'meteor' ? ['#ff9a5a', '#ffd98a'] : ['#d8f8ff', '#8fd8ff'], { streak: 1, r: 3, life: .5, g: 200 });
      else if (e.t === 'splash') { Fx.burst(x, y, 32, 320, ['#c8f4ff', '#7fd0e0'], { a: -Math.PI / 2, fan: 1.6, g: 700, life: .9 }); }
      else if (e.t === 'siren') banner('Solar flare incoming. Land, or find a shadow', 3.6); else if (e.t === 'spawn') Fx.wave(W.cab.x, W.cab.y, 300, .7);
      else if (e.t === 'over') endT = 1.7;
    }
    W.ev.length = 0;
  }

  // ---- camera ----
  function frameCam(dt, snap) {
    const w = innerWidth || 1, h = innerHeight || 1, L = W.L, c = W.cab, sp = Math.hypot(c.vx, c.vy); let k = Math.sqrt(w * h / (1480 * 832));
    cam.z = snap ? 1 : lerp(cam.z || 1, 1 + smooth(200, 620, sp) * .16, dt * 1.6); k = Math.max(k / cam.z, w / L.W, h / L.H); cam.w = w / k; cam.h = h / k;
    if (mode === 'title') { cam.cx = L.W * (.5 + .22 * Math.sin(T * .05 - .9)); cam.cy = L.H * .52; }
    else { const f = snap || cam.snap ? 1 : 1 - Math.exp(-dt * 4.2); cam.snap = 0; cam.cx += (c.x + clamp(c.vx * .55, -300, 300) - cam.cx) * f; cam.cy += (c.y - 40 + clamp(c.vy * .4, -170, 170) - cam.cy) * f; }
    cam.cx = clamp(cam.cx, cam.w / 2, L.W - cam.w / 2); cam.cy = clamp(cam.cy, cam.h / 2, L.H - cam.h / 2); const q = Fx.shake ** 2 * 26; cam.x = cam.cx - cam.w / 2 + Math.sin(T * 71) * q; cam.y = cam.cy - cam.h / 2 + Math.cos(T * 83) * q;
  }
  function pointers() {                                           // edge-of-screen arrows to riders and the drop-off
    const list = W.rider ? [[W.rider.to, 1]] : W.waiting.map(p => [p.s, p.patience]); if (W.cab.cell < W.stat.cell * .28 || W.cab.hull < W.stat.hull * .35) { const q = W.stops.find(s => s.charge); if (q && !list.some(l => l[0] === q)) list.push([q, 1, 1]); }
    const { s, e } = R, k = cam.w / 1480, m = 62 * k, narrow = innerWidth < 700;
    for (const [q, pat, chg] of list) {
      const x = q.x, y = q.y - 60, on = x > cam.x + 20 && x < cam.x + cam.w - 20 && y > cam.y + 20 && y < cam.y + cam.h - 20;
      if (on) { if (!W.rider && !chg) { s.strokeStyle = 'rgba(30,14,50,.7)'; s.lineWidth = 7; s.beginPath(); s.arc(x, y - 82, 13, 0, TAU); s.stroke(); e.strokeStyle = pat < .3 ? '#ff6b6b' : '#ffcb7a'; e.lineWidth = 5; e.beginPath(); e.arc(x, y - 82, 13, -TAU / 4, -TAU / 4 + TAU * Math.max(0, pat)); e.stroke(); } continue; }
      const top = cam.y + m + (narrow ? 190 : 96) * k, X = clamp(x, cam.x + m, cam.x + cam.w - m), Y = clamp(y, top, cam.y + cam.h - m - 40 * k), a = Math.atan2(y - Y, x - X), r = 23 * k, col = chg ? '#7dffcf' : q.col;
      s.save(); s.translate(X, Y); disc(s, 0, 0, r * 1.18, 'rgba(36,18,56,.9)'); s.rotate(a); s.fillStyle = shade(col, -.1); s.beginPath(); s.moveTo(r * 1.75, 0); s.lineTo(r * 1.05, -r * .55); s.lineTo(r * 1.05, r * .55); s.fill(); s.restore(); glyph(e, chg ? 2 : q.i, X, Y, r * .68, col);
      if (!W.rider && !chg) { e.strokeStyle = pat < .3 ? '#ff6b6b' : col; e.lineWidth = 3.5 * k; e.beginPath(); e.arc(X, Y, r * 1.18, -TAU / 4, -TAU / 4 + TAU * Math.max(0, pat)); e.stroke(); }
    }
  }

  // ---- HUD ----
  $('glow').append(...Array.from({ length: 10 }, () => el('i'))); $('boosts').append(el('i'), el('i'), el('i')); let shown = null, liv = -1;
  const txt = (id, v) => { const n = $(id); if (n.textContent !== v) n.textContent = v; };
  function hud(dt) {
    const c = W.cab, p = W.rider; txt('cash', money(W.cash)); txt('goal', `Target ${money(W.target)}`); const h = mod(W.hour, 24); txt('clock', `${String(h | 0).padStart(2, '0')}:${String((h % 1) * 6 | 0)}0`); txt('count', `${W.done} of ${W.L.quota} riders`);
    [...$('glow').children].forEach((n, i) => n.classList.toggle('on', i < W.glow)); [...$('boosts').children].forEach((n, i) => n.classList.toggle('on', c.boost >= i + 1)); $('pulse').classList.toggle('on', c.pulse <= 0);
    $('hull').style.transform = `scaleX(${clamp(c.hull / W.stat.hull, 0, 1)})`; $('cell').style.transform = `scaleX(${clamp(c.cell / W.stat.cell, 0, 1)})`; $('hull').parentNode.classList.toggle('low', c.hull < W.stat.hull * .3); $('cell').parentNode.classList.toggle('low', c.cell < W.stat.cell * .22);
    if (liv !== W.lives) { liv = W.lives; $('lives').replaceChildren(...Array.from({ length: Math.max(0, W.lives) }, () => el('i'))); }
    $('fare').classList.toggle('none', !p); if (p) { talkT -= dt; $('tip').style.transform = `scaleX(${clamp(p.tip / Math.max(p.max, 1), 0, 1)})`; const T0 = TRAITS[p.trait]; txt('line', talk === p && talkT > 0 ? p.say : T0.hint + (W.slow < .7 ? ' Time is slow here.' : ''));
      const key = p.name + p.to.i + (p.moodT > 0 ? p.mood : ''); if (shown !== key) { shown = key; txt('who', `${p.name}, ${T0.label.toLowerCase()}`); txt('where', p.to.n); const f = $('face').getContext('2d'); f.clearRect(0, 0, 112, 112); drawFolk(f, { ...p, walk: 0 }, 54, 118, 0, 2.7); const g = $('sym').getContext('2d'); g.clearRect(0, 0, 72, 72); glyph(g, p.to.i, 36, 36, 28, p.to.col); } } else shown = null;
    if (banT > 0 && (banT -= dt) <= 0) $('banner').classList.remove('on');
  }

  // ---- loop ----
  let last = 0, acc = 0, q = 1, skyQ = 1, slow = 0, fast = 0;
  function frame(now) {
    requestAnimationFrame(frame); const raw = Math.min(.25, (now - last) / 1000 || 0); last = now; const dt = Math.min(.05, raw); T += dt; if (document.hidden) return;
    if (raw > .024) { slow++; fast = 0; } else if (++fast > 90) slow = 0; if (slow > 50) { slow = 0; if (skyQ > .5) skyQ -= .25; else if (q > .5) q -= .15; }
    if (mode === 'play') {
      const inp = input(); if (hitstop > 0) hitstop -= dt; else { acc += dt; while (acc > 1 / 120) { acc -= 1 / 120; if (!W.over) { stepWorld(W, inp, 1 / 120); inp.boost = inp.pulse = false; } } }
      events(); const c = W.cab, thr = c.pad || c.dead ? 0 : clamp(Math.abs(c.ax) * .6 + Math.max(0, -c.ay) + Math.max(0, c.ay) * .4, 0, 1); Sound.engine(thr, c.dead ? 0 : Math.hypot(c.vx, c.vy));
      c.turn = lerp(c.turn ?? 1, c.face, 1 - Math.exp(-dt * 11)); if (thr > .3 && Math.random() < .5) Fx.add(c.x - c.ax * 34, c.y + (c.ay < 0 ? 24 : 0), c.vx * .3 - c.ax * 160 + (Math.random() - .5) * 50, c.vy * .3 - c.ay * 200, .5, 5, '#ff9a6a', { drag: 2, wind: 1 }); if (c.hull < W.stat.hull * .35 && !c.dead && Math.random() < .3) Fx.add(c.x, c.y - 8, c.vx * .2, -40, 1.1, 7, '#5a4468', { smoke: 1, grow: 16, wind: 1 }); if (W.charging && Math.random() < .3) Fx.add(c.x + (Math.random() - .5) * 60, c.y + 20, 0, -70, .8, 4, '#7dffcf', {});
      hud(dt); if (W.over && (endT -= dt) <= 0) finish();
    } else if (['title', 'brief', 'done'].includes(mode)) { W.t += dt; updateDyn(W, dt); }
    if (mode !== 'pause') Fx.step(dt, W);
    draw(dt);
  }
  function draw(dt) {
    frameCam(dt); const dpr = Math.min(devicePixelRatio || 1, 2), px = innerWidth * innerHeight * dpr * dpr, cap = Math.min(1, Math.sqrt(2.1e6 / px)); R.size(innerWidth * dpr, innerHeight * dpr, cap * q); R.begin(cam); drawWorld(R, W, cam, T, mode === 'title');
    if (mode === 'title') { const n = innerWidth < 700, k = (n ? 2.3 : 3.4) * cam.w / 1480 * (n ? 1.3 : 1); drawCab(R, { x: cam.x + cam.w * (n ? .5 : .74), y: cam.y + cam.h * (n ? .3 : .42) + Math.sin(T * 1.3) * 16, k, face: -1, tilt: Math.sin(T * .9) * .06, lamp: COLORS[(T / 3 | 0) % 8], glow: 6, up: .55 + Math.sin(T * 5) * .12, down: 0, ax: -.35, feet: 0, rider: { look: { hue: 160 } }, t: T }); }
    if (mode === 'play') pointers();
    const sky = skyState(W, cam, T), uv = (x, y) => [(x - cam.x) / cam.w, 1 - (y - cam.y) / cam.h], w = new Float32Array(16); Fx.waves.forEach((v, i) => { const [a, b] = uv(v.x, v.y); w.set([a, b, v.r / cam.h, (1 - v.r / v.R) * v.k * (save.calm ? .3 : 1)], i * 4); });
    const vent = W.vents.filter(v => v.k > 0).sort((a, b) => Math.abs(a.x - cam.cx) - Math.abs(b.x - cam.cx))[0], fl = W.flare * (save.calm ? .25 : 1);
    R.end(sky, { asp: cam.w / cam.h, t: T % 60, amb: sky.amb.map((v, i) => v + Fx.flash * [.8, .85, 1.1][i] + fl * [1.1, .7, .35][i]), grade: [1 + fl * .5, 1 + fl * .22, 1], w, haze: vent ? [uv(vent.x, 0)[0], 0, vent.w / cam.w, vent.k] : [0, 0, 1, 0], flash: Fx.flash * .3, hurt: Fx.hurt * (save.calm ? .4 : 1), warp: Fx.warp, sat: lerp(1.28, 1.12, sky.night) }, skyQ);
  }
  load(Math.min(save.open, LEVELS.length) - 1, false); show('title'); requestAnimationFrame(frame);
  window.farelight = { get world() { return W; }, get mode() { return mode; }, cam, launch: (i, f) => { sel = i; launch(f); }, set hour(v) { W.prog = v; }, keys, save };   // console tinkering, and the browser test
}

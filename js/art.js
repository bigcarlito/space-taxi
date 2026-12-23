// All drawing in world units, onto three canvases: s = lit surfaces, e = things that glow, l = light they cast.
const rgba = (h, a) => { const [r, g, b] = hex(h).map(v => v * 255 | 0); return `rgba(${r},${g},${b},${a})`; };
const shade = (h, k) => { const c = hex(h).map(v => clamp(k > 0 ? lerp(v, 1, k) : v * (1 + k), 0, 1) * 255 | 0); return `rgb(${c})`; };
const path = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const line = (c, x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const glows = {};
function glow(c, x, y, r, col, a = 1) {
  let g = glows[col]; if (!g) { g = glows[col] = mk(64, 64); const q = g.getContext('2d'), d = q.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, rgba(col, 1)); d.addColorStop(.25, rgba(col, .5)); d.addColorStop(.6, rgba(col, .12)); d.addColorStop(1, rgba(col, 0)); q.fillStyle = d; q.fillRect(0, 0, 64, 64); }
  const p = c.globalAlpha; c.globalAlpha = p * clamp(a, 0, 1); c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = p;
}
// Each stop has a colour and a symbol, so colour is never the only cue.
function glyph(c, i, x, y, r, col) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = col; c.lineWidth = .3; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  if (i === 0) { c.arc(0, 0, .5, 0, TAU); c.fill(); c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8; c.moveTo(Math.cos(a) * .78, Math.sin(a) * .78); c.lineTo(Math.cos(a) * .95, Math.sin(a) * .95); } c.lineWidth = .22; c.stroke(); }
  else if (i === 1) { for (const o of [-.4, .4]) { c.moveTo(-.9, o); c.bezierCurveTo(-.4, o - .7, .3, o + .7, .9, o); } c.stroke(); }
  else if (i === 2) { c.moveTo(.25, -1); c.lineTo(-.65, .15); c.lineTo(-.05, .15); c.lineTo(-.25, 1); c.lineTo(.65, -.2); c.lineTo(.05, -.2); c.fill(); }
  else if (i === 3) { c.arc(0, 0, .9, .6, 4.9); c.bezierCurveTo(-.35, -.5, -.1, .5, .74, .5); c.fill(); }
  else if (i === 4) { c.moveTo(0, -1); c.bezierCurveTo(1.2, .3, .7, .95, 0, .95); c.bezierCurveTo(-.7, .95, -1.2, .3, 0, -1); c.fill(); }
  else if (i === 5) { c.moveTo(0, -.9); c.lineTo(.9, .7); c.lineTo(-.9, .7); c.closePath(); c.stroke(); }
  else if (i === 6) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - TAU / 4; c.moveTo(0, 0); c.ellipse(Math.cos(a) * .5, Math.sin(a) * .5, .42, .42, 0, 0, TAU); } c.fill(); }
  else { c.arc(0, 0, .8, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, .25, 0, TAU); c.fill(); }
  c.restore();
}

// ---- parallax skylines: red = shading, green = lit windows, alpha = shape ----
function bakeLayers(kind) {
  const w = 2048, h = 512, out = [];
  for (let k = 0; k < 3; k++) {
    const cv = mk(w, h), c = cv.getContext('2d'), r = rng(kind.length * 77 + k * 31), wrap = f => { for (const o of [-w, 0, w]) { c.save(); c.translate(o, 0); f(); c.restore(); } };
    const ph = [r() * 6, r() * 6, r() * 6, r() * 6], wave = x => { const a = x / w * TAU; return Math.sin(a * 2 + ph[0]) * .5 + Math.sin(a * 5 + ph[1]) * .28 + Math.sin(a * 11 + ph[2]) * .13 + Math.sin(a * 29 + ph[3]) * .05; };
    const tone = (a, b, y0 = 100, y1 = 512) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgb(${a},0,0)`); g.addColorStop(1, `rgb(${b},0,0)`); return g; };
    const ridge = (y, amp, f = v => v, a = 170, b = 60) => { c.fillStyle = tone(a, b); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y - f(wave(x)) * amp); c.lineTo(w, h); c.fill(); };
    if (kind === 'hills') { ridge(300, 110); for (let i = 0; i < 26; i++) { const x = r() * w, y = 300 - wave(x) * 110; wrap(() => { c.fillStyle = 'rgb(210,0,0)'; const a = 11 + i % 3 * 5, b = 11 + i % 4 * 3; c.fillRect(x - a, y - b, a * 2, b + 24); c.fillStyle = 'rgb(95,0,0)'; c.beginPath(); c.moveTo(x - a - 4, y - b); c.lineTo(x - a * .3, y - b - 11); c.lineTo(x + a + 4, y - b); c.fill(); c.fillStyle = 'rgb(210,255,0)'; for (let q = -a + 5; q < a - 6; q += 9) c.fillRect(x + q, y - b + 4, 4, 5); }); } }
    else if (kind === 'forest') { ridge(330, 50, v => v, 120, 50); for (let i = 0; i < 46; i++) { const x = r() * w, y = 330 - wave(x) * 50, H = 90 + r() * 150, R = 40 + r() * 50, tn = 110 + r() * 90 | 0; wrap(() => { c.fillStyle = tone(tn, 60); c.fillRect(x - 6, y - H, 12, H + 40); c.beginPath(); c.moveTo(x - R, y - H + 14); c.bezierCurveTo(x - R, y - H - R * .8, x + R, y - H - R * .8, x + R, y - H + 14); c.quadraticCurveTo(x, y - H - 6, x - R, y - H + 14); c.fill(); }); } }
    else if (kind === 'mesa') { ridge(380, 30); for (let i = 0; i < 9; i++) { const x = (i + r() * .7) * w / 9, W = 90 + r() * 120, H = 110 + r() * 190; wrap(() => { c.fillStyle = tone(190, 70, 380 - H); c.beginPath(); c.moveTo(x - W * .5, 380 - H); c.lineTo(x + W * .5, 380 - H + 8); c.lineTo(x + W * .56, 380 - H * .5); c.lineTo(x + W * .9, 420); c.lineTo(x - W * .9, 420); c.lineTo(x - W * .55, 380 - H * .5); c.fill(); c.fillStyle = 'rgba(60,0,0,.35)'; for (let q = 0; q < 4; q++) c.fillRect(x - W * .5, 380 - H + 24 + q * 26, W, 6); }); } }
    else if (kind === 'city') { ridge(440, 10, v => v, 80, 40); for (let i = 0; i < 44; i++) { const x = (i + r() * .6) * w / 44, W = 26 + r() * 46, H = 80 + r() ** 2 * 330 * (1 - k * .18), tn = 80 + r() * 70 | 0, sp = r() < .3, seed = r() * 999 | 0; wrap(() => { const q = rng(seed); c.fillStyle = tone(tn, 40, 440 - H); c.fillRect(x - W / 2, 440 - H, W, H); if (sp) c.fillRect(x - 2, 440 - H - 40, 4, 40); for (let yy = 440 - H + 8; yy < 430; yy += 12) for (let xx = x - W / 2 + 5; xx < x + W / 2 - 6; xx += 9) if (q() < .36) { c.fillStyle = `rgb(${tn},${110 + q() * 145 | 0},0)`; c.fillRect(xx, yy, 4, 6); } }); } }
    else if (kind === 'peaks') { c.fillStyle = tone(150, 60); c.beginPath(); c.moveTo(0, h); const n = 12, P = []; for (let i = 0; i < n; i++) P.push([(i + .5) * w / n + (r() - .5) * 70, 90 + r() * 190]); for (let i = 0; i < n; i++) { c.lineTo(i * w / n, 360 + (i ? r() * 40 : 0)); c.lineTo(...P[i]); } c.lineTo(w, 360); c.lineTo(w, h); c.fill(); for (const [x, y] of P) { c.fillStyle = 'rgb(255,0,0)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y + 62); c.lineTo(x + 12, y + 48); c.lineTo(x, y + 74); c.lineTo(x - 14, y + 46); c.lineTo(x - 30, y + 58); c.fill(); } }
    out.push(cv);
  }
  return out;
}

// ---- terrain, painted once per shift ----
const BK = 1.2;
function bakeLevel(W) {
  const L = W.L, m = L.mat, A = mk(L.W * BK, L.H * BK), G = mk(L.W * .5, L.H * .5), c = A.getContext('2d'), g = G.getContext('2d'), r = rng(W.li * 1000 + 5); c.scale(BK, BK); g.scale(.5, .5); c.lineJoin = 'round';
  for (const s of W.solids) {
    const p = s.pts, b = s.b, w = b.x1 - b.x0, h = b.y1 - b.y0, top = Math.max(b.y0, 0), rnd = (a, z) => a + r() * (z - a);
    let ar = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; ar += x * v - u * y; }); const cw = ar > 0;
    c.save(); path(c, p); const gr = c.createLinearGradient(b.x0, top, b.x0 + Math.min(w, 200) * .3, Math.max(top + 220, Math.min(b.y1, top + 760))); gr.addColorStop(0, m.a); gr.addColorStop(.35, m.b); gr.addColorStop(1, m.c); c.fillStyle = gr; c.fill(); c.clip();
    const pat = s.kind === 'sign' ? 'sign' : s.kind === 'ground' && m.pat === 'windows' ? 'street' : m.pat, y0 = Math.max(0, b.y0), y1 = Math.min(L.H, b.y1), x0 = Math.max(0, b.x0), x1 = Math.min(L.W, b.x1);
    if (pat === 'strata' || pat === 'bark') {
      const vert = pat === 'bark' && s.kind === 'trunk', n = (vert ? w / 16 : (y1 - y0) / 24) | 0;
      for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? rgba(m.c, rnd(.08, .3)) : rgba(m.a, rnd(.06, .22)); c.beginPath(); const T = rnd(4, 16); if (vert) { const x = b.x0 + r() * w; c.moveTo(x, y0); for (let y = y0; y <= y1; y += 40) c.lineTo(x + Math.sin(y * .008 + i) * 9, y); for (let y = y1; y >= y0; y -= 40) c.lineTo(x + T * .5 + Math.sin(y * .011 + i) * 9, y); } else { const y = y0 + i * 24 + rnd(-6, 6); c.moveTo(x0, y); for (let x = x0; x <= x1 + 40; x += 40) c.lineTo(x, y + Math.sin(x * .012 + i * .9) * 7); for (let x = x1 + 40; x >= x0; x -= 40) c.lineTo(x, y + T + Math.sin(x * .016 + i) * 6); } c.fill(); }
      for (let i = 0; i < w * (y1 - y0) / 14000; i++) oval(c, rnd(x0, x1), rnd(y0, y1), rnd(3, 13), rnd(2, 6), rgba(r() < .5 ? m.c : m.a, .22), rnd(-.4, .4));
    } else if (pat === 'facet' || pat === 'crater') {
      for (let i = 0; i < w * (y1 - y0) / 5200; i++) { const x = rnd(x0, x1), y = rnd(y0, y1), R = rnd(16, 70); c.fillStyle = r() < .55 ? rgba(m.a, rnd(.05, .24)) : rgba(m.c, rnd(.05, .26)); c.beginPath(); if (pat === 'facet') { c.moveTo(x, y - R); c.lineTo(x + R * .8, y + R * .2); c.lineTo(x - R * .2, y + R * .7); c.fill(); } else { c.ellipse(x, y, R * .5, R * .36, 0, 0, TAU); c.fill(); c.strokeStyle = rgba(m.a, .25); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + 2, R * .5, R * .36, 0, .2, Math.PI - .2); c.stroke(); } }
      if (L.sky.space || pat === 'facet') for (let i = 0; i < w / 70; i++) { let x = rnd(b.x0, b.x1), y = rnd(b.y0 + 20, b.y1); g.strokeStyle = rgba(m.cap, .28); g.lineWidth = 2.5; g.save(); path(g, p); g.clip(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd(-26, 26), y += rnd(8, 30)); g.stroke(); g.restore(); }
    } else if (pat === 'windows') {
      const cols = ['#ffd58a', '#ffb46a', '#8fe0ff', '#ff9ad8'], base = pick(cols, r), nn = pick(['#ff4fa0', '#3fe8e0', '#b070ff', '#ffb03f'], r);
      for (let y = y0 + 34; y < y1 - 20; y += 34) for (let x = x0 + 18; x < x1 - 26; x += 30) { const lit = r() < .4; c.fillStyle = lit ? shade(base, -.35) : rgba(m.c, .75); c.fillRect(x, y, 17, 19); c.fillStyle = rgba(m.a, .5); c.fillRect(x - 2, y + 19, 21, 3); if (lit) { g.fillStyle = rgba(r() < .8 ? base : pick(cols, r), rnd(.25, .75)); g.fillRect(x, y, 17, 19); } }
      for (const x of [b.x0 + 5, b.x1 - 5]) { line(g, x, y0 + 14, x, Math.min(y1, y0 + 520), 4, nn); line(g, x, y0 + 14, x, Math.min(y1, y0 + 520), 14, rgba(nn, .2)); }
    } else if (pat === 'panel') {
      for (let i = 0; i < w * (y1 - y0) / 2600; i++) { const q = rnd(18, 80), z = rnd(12, 40), x = b.x0 + (r() * w / 20 | 0) * 20, y = b.y0 + (r() * h / 15 | 0) * 15; c.fillStyle = r() < .5 ? rgba(m.a, .16) : rgba(m.c, .2); c.fillRect(x, y, q, z); c.strokeStyle = rgba(m.c, .35); c.lineWidth = 1.5; c.strokeRect(x, y, q, z); }
      for (let i = 0; i < (w + h) / 60; i++) { const x = rnd(b.x0 + 8, b.x1 - 16), y = rnd(b.y0 + 12, b.y1 - 12); if (inPoly(p, x, y)) { g.fillStyle = r() < .75 ? 'rgba(255,214,150,.8)' : 'rgba(120,230,255,.9)'; g.fillRect(x, y, 9, 5); } }
      if (s.kind === 'metal') { const e = Math.min(b.x1 - b.x0, 26); c.fillStyle = rgba('#ff7a5c', .9); c.fillRect(b.x0, b.y0, e * .3, h); c.fillRect(b.x1 - e * .3, b.y0, e * .3, h); }
    } else if (pat === 'street') { for (let i = 0; i < 90; i++) { c.fillStyle = rgba('#8fa0e8', rnd(.03, .14)); c.fillRect(rnd(0, L.W), y0 + rnd(4, 40), rnd(30, 180), 3); } for (let i = 0; i < 26; i++) glow(g, rnd(0, L.W), y0 + 24, rnd(40, 110), pick(['#ff4fa0', '#3fe8e0', '#ffb03f', '#b070ff'], r), .3); }
    else { c.fillStyle = '#1a1230'; c.fillRect(b.x0, b.y0, w, h); const col = r() < .5 ? '#ff4fa0' : '#3fe8e0'; g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(b.x0 + 9, b.y0 + 9, w - 18, h - 18); for (let i = 0; i < 4; i++) glyph(g, (i * 3 + W.li) % 8, b.x0 + 36 + i * (w - 72) / 3, b.y0 + h / 2, 15, i % 2 ? '#ffd58a' : col); }
    c.strokeStyle = rgba(m.c, .55); c.lineWidth = 26; path(c, p); c.stroke(); c.restore();
    p.forEach((q, i) => {                                         // light the edges that face up, darken the rest
      const z = p[(i + 1) % p.length], [a, d] = cw ? [q, z] : [z, q], dx = d[0] - a[0], dy = d[1] - a[1], len = Math.hypot(dx, dy); if (len < 1) return; const up = dx / len;
      c.lineCap = 'round'; if (up > .35) { const cap = m.cap, soft = !['windows', 'panel'].includes(m.pat), th = soft ? 15 * up : 5; line(c, a[0], a[1] + th * .3, d[0], d[1] + th * .3, th, shade(cap, -.28)); line(c, a[0], a[1], d[0], d[1], th * .62, cap);
        if (soft) for (let t = 0; t < len; t += 9) { const x = a[0] + dx * t / len, y = a[1] + dy * t / len; if (m.pat === 'facet' && L.sky.back) disc(c, x, y + 1, rnd(4, 8), cap); else if (!L.sky.space) { c.fillStyle = r() < .5 ? cap : shade(cap, -.18); c.beginPath(); c.moveTo(x - 4, y + 3); c.lineTo(x + rnd(-6, 6), y - rnd(4, 13)); c.lineTo(x + 4, y + 3); c.fill(); if (r() < .5) { c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x, y + rnd(14, 30)); c.lineTo(x + 6, y + 4); c.fill(); } } }
        if (up > .9 && len > 90) for (let t = 30; t < len - 26; t += rnd(38, 95)) { const x = a[0] + dx * t / len, y = a[1] + dy * t / len; if (y > 30 && !W.stops.some(q => Math.abs(q.x - x) < q.w / 2 + 30 && Math.abs(q.y - y) < 70)) deco(c, g, m.deco, x, y, r); }
      } else if (up > -.35) line(c, a[0], a[1], d[0], d[1], 2.5, rgba(m.a, .5)); else line(c, a[0], a[1], d[0], d[1], 4, rgba(m.c, .9));
    });
  }
  return { A, G };
}
function deco(c, g, k, x, y, r) {
  const u = .7 + r() * .7, R = (a, b) => a + r() * (b - a);
  if (k === 'reeds') { for (let i = 0; i < 7; i++) { c.strokeStyle = pick(['#4f9a78', '#7fcf8a', '#c9d67a'], r); c.lineWidth = 3; c.lineCap = 'round'; const t = R(-16, 16); c.beginPath(); c.moveTo(x + t * .4, y); c.quadraticCurveTo(x + t * .5, y - 24 * u, x + t * 1.5, y - R(30, 52) * u); c.stroke(); if (i < 2) disc(c, x + t * 1.5, y - 50 * u, 4, '#ff8f7a'); } }
  else if (k === 'mushroom') { const h = R(22, 60) * u, w = R(14, 30) * u, col = pick(['#ff8f6b', '#ffd166', '#e86f9e'], r); line(c, x, y + 2, x, y - h, 7 * u, '#f3e3c8'); c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y - h + 5); c.bezierCurveTo(x - w, y - h - w, x + w, y - h - w, x + w, y - h + 5); c.quadraticCurveTo(x, y - h - 2, x - w, y - h + 5); c.fill(); for (let i = -1; i < 2; i++) disc(c, x + i * w * .45, y - h - w * .3, 3 * u, '#fff3dc'); glow(g, x, y - h + 4, w * 1.6, col, .28); }
  else if (k === 'spire') { for (const t of [-1, 0, 1]) { const h = (t ? 28 : 56) * u; line(c, x + t * 12 * u, y - (t ? 16 * u : 0), x + t * 12 * u, y - h, 8 * u, '#5b8f6a'); if (t) line(c, x, y - 16 * u, x + t * 12 * u, y - 16 * u, 7 * u, '#5b8f6a'); disc(c, x + t * 12 * u, y - h - 3, 4 * u, '#ff6fa0'); } }
  else if (k === 'antenna') { const h = R(30, 80); if (r() < .5) { c.fillStyle = '#454a80'; c.fillRect(x - 13, y - 20, 26, 20); c.fillStyle = '#6a72b0'; c.fillRect(x - 13, y - 20, 26, 4); } else { line(c, x, y, x, y - h, 3, '#6a72b0'); line(c, x - 9, y - h * .7, x + 9, y - h * .7, 2, '#6a72b0'); glow(g, x, y - h, 14, '#ff5a6a', .9); } }
  else if (k === 'pine') { const h = 70 * u; line(c, x, y, x, y - 20, 6, '#3b2f4f'); for (let i = 0; i < 3; i++) { const w = (24 - i * 6) * u, b = y - 12 - i * h * .24; c.fillStyle = '#2f5f78'; c.beginPath(); c.moveTo(x - w, b); c.lineTo(x, b - h * .4); c.lineTo(x + w, b); c.fill(); c.fillStyle = '#f2fbff'; c.beginPath(); c.moveTo(x - w * .55, b - h * .18); c.lineTo(x, b - h * .4); c.lineTo(x + w * .55, b - h * .18); c.quadraticCurveTo(x, b - h * .1, x - w * .55, b - h * .18); c.fill(); } }
  else if (k === 'dish') { line(c, x, y, x, y - 22 * u, 5, '#7c84a8'); c.save(); c.translate(x, y - 26 * u); c.rotate(R(-.7, .7)); c.fillStyle = '#e8ebf6'; c.beginPath(); c.arc(0, 0, 18 * u, 0, Math.PI); c.fill(); line(c, 0, 0, 0, -13 * u, 2.5, '#ff7a5c'); c.restore(); glow(g, x, y - 38 * u, 12, '#ff8f6b', .8); }
  else if (k === 'crystal') for (let i = 0; i < 3; i++) { const h = R(18, 58) * u, t = R(-14, 14), w = R(5, 10); c.fillStyle = pick(['#ffd9c2', '#e0a0d0', '#a8e8ff'], r); c.beginPath(); c.moveTo(x + t - w, y + 2); c.lineTo(x + t * 1.7, y - h); c.lineTo(x + t + w, y + 2); c.fill(); c.fillStyle = 'rgba(60,20,90,.3)'; c.beginPath(); c.moveTo(x + t, y + 2); c.lineTo(x + t * 1.7, y - h); c.lineTo(x + t + w, y + 2); c.fill(); glow(g, x + t * 1.6, y - h * .6, 22, '#9fdcff', .22); }
  else { const col = pick(['#7ff5d8', '#ff8be0', '#ffd98a'], r); c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .36, h = R(26, 52) * u, X = x + Math.cos(a) * h, Y = y + Math.sin(a) * h; line(c, x, y, X, Y, 5, shade(col, -.45)); disc(c, X, Y, 5, col); glow(g, X, Y, 18, col, .6); } }
}

// ---- the cab: a lantern fish with thrusters ----
function drawCab(R, o) {
  const { s, e, l } = R, { x, y, face, tilt, lamp, t } = o, k = o.k || 1;
  const on = f => { for (const c of [s, e]) { c.save(); c.translate(x, y); c.rotate(tilt); c.scale(k * face, k); } f(); s.restore(); e.restore(); };
  const lx = x + (Math.cos(tilt) * 41 * face + Math.sin(tilt) * 25) * k, ly = y + (Math.sin(tilt) * 41 * face - Math.cos(tilt) * 25) * k, pw = .75 + o.glow * .05;
  glow(l, lx, ly, (190 + o.glow * 16) * k, lamp, .6 * pw); glow(l, lx + face * 130 * k, ly + 40 * k, 190 * k, '#ffe9c4', .3); glow(e, lx, ly, (34 + o.glow * 3) * k, lamp, pw);
  on(() => {
    const j = 1 + Math.sin(t * 60) * .12, fl = (X, Y, a, n) => { if (n <= .03) return; e.save(); e.translate(X, Y); e.rotate(a); const g = e.createLinearGradient(0, 0, 0, 46 * n * j); g.addColorStop(0, 'rgba(255,250,225,.95)'); g.addColorStop(.3, 'rgba(255,170,90,.8)'); g.addColorStop(1, 'rgba(255,70,110,0)'); e.fillStyle = g; e.beginPath(); e.moveTo(-6, 0); e.quadraticCurveTo(-5, 22 * n, 0, 46 * n * j); e.quadraticCurveTo(5, 22 * n, 6, 0); e.fill(); e.restore(); };
    const bx = o.ax * face; fl(-17, 13, 0, o.up); fl(13, 13, 0, o.up); fl(-35, 1, Math.PI / 2, Math.max(0, bx)); fl(33, 6, -Math.PI / 2, Math.max(0, -bx) * .6); fl(-4, -15, Math.PI, o.down * .6);
    const f = o.feet; for (const X of [-15, 14]) { line(s, X, 8, X + (X < 0 ? -4 : 4), 11 + 11 * f, 4, '#51406f'); s.lineCap = 'round'; line(s, X - 9, 12 + 11 * f, X + 9, 12 + 11 * f, 4.5, '#8d7ab0'); }
    s.fillStyle = '#d63f5c'; s.beginPath(); s.moveTo(-26, 0); s.quadraticCurveTo(-42, -20, -47, -19); s.quadraticCurveTo(-42, -4, -46, 13); s.quadraticCurveTo(-36, 11, -24, 5); s.fill();          // tail
    s.fillStyle = '#d63f5c'; s.beginPath(); s.moveTo(-16, -13); s.quadraticCurveTo(-17, -29, -29, -30); s.quadraticCurveTo(-22, -20, -25, -9); s.fill();                                              // dorsal fin
    const g = s.createLinearGradient(0, -20, 0, 18); g.addColorStop(0, '#ff8a72'); g.addColorStop(.45, '#f4566a'); g.addColorStop(.56, '#ffe7cf'); g.addColorStop(1, '#d9b3a8'); s.fillStyle = g; s.beginPath(); s.moveTo(-32, 1); s.bezierCurveTo(-30, -23, 14, -29, 31, -8); s.bezierCurveTo(37, 0, 35, 9, 27, 12); s.bezierCurveTo(8, 18, -26, 17, -32, 1); s.fill();
    line(s, 23, 6.5, 33, 5, 2, '#8a2f4c');
    s.fillStyle = '#fff'; s.globalAlpha = .55; s.beginPath(); s.ellipse(-8, -14.5, 12, 2, -.12, 0, TAU); s.fill(); s.globalAlpha = 1;
    const w = s.createLinearGradient(4, -18, 20, 2); w.addColorStop(0, '#d8fbff'); w.addColorStop(1, '#4d86b8'); s.fillStyle = w; s.beginPath(); s.moveTo(2, -4); s.bezierCurveTo(2, -20, 18, -20, 26, -8); s.quadraticCurveTo(27, -2, 20, -2); s.lineTo(4, -2); s.fill(); s.strokeStyle = '#7f2744'; s.lineWidth = 2; s.stroke();
    disc(s, 15, -7, 3.6, '#2b1a42'); disc(s, 16, -8, 1.2, '#fff');
    s.fillStyle = '#3c2c5c'; s.beginPath(); s.ellipse(-14, -6, 9, 6.5, 0, 0, TAU); s.fill(); s.strokeStyle = '#ffd6bd'; s.lineWidth = 1.8; s.stroke(); if (o.rider) { s.save(); s.beginPath(); s.ellipse(-14, -6, 8, 5.6, 0, 0, TAU); s.clip(); disc(s, -14, -3, 6, `hsl(${o.rider.look.hue} 70% 65%)`); disc(s, -15.5, -5, 1.3, '#1c1030'); disc(s, -11.5, -5, 1.3, '#1c1030'); s.restore(); } else { e.fillStyle = 'rgba(255,220,150,.35)'; e.beginPath(); e.ellipse(-14, -6, 8, 5.6, 0, 0, TAU); e.fill(); }
    s.fillStyle = '#c23554'; s.beginPath(); s.moveTo(-6, 5); s.quadraticCurveTo(-18, 6, -21, 15 + Math.sin(t * 9) * 2); s.quadraticCurveTo(-8, 15, 0, 9); s.fill();                                            // side fin
    s.strokeStyle = '#8a2f4c'; s.lineWidth = 2.6; s.beginPath(); s.moveTo(10, -20); s.bezierCurveTo(14, -40, 34, -42, 41, -30); s.stroke(); disc(s, 41, -25, 6.5, shade(lamp, .35)); disc(e, 41, -25, 5, rgba(lamp, .9));
  });
}

// ---- passengers ----
function drawFolk(c, p, x, y, t, k = 1) {
  const { shape, hue, eyes, hat } = p.look, B = `hsl(${hue} 62% 62%)`, D = `hsl(${hue} 50% 38%)`, A = `hsl(${(hue + 150) % 360} 70% 66%)`, st = p.walk ? Math.sin(t * 13) : 0, bob = p.walk ? Math.abs(st) * 2.5 : Math.sin(t * 2.6 + hue) * 1.1;
  c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round'; const w = [10, 8, 12, 9][shape], h = [24, 32, 20, 27][shape];
  line(c, -4, -9, -4 + st * 4, 0, 4, D); line(c, 4, -9, 4 - st * 4, 0, 4, D); c.translate(0, -bob);
  if (shape === 3) { c.strokeStyle = D; c.lineWidth = 3; c.beginPath(); c.moveTo(-w, -14); c.quadraticCurveTo(-w - 9, -10, -w - 7, -3 + st * 3); c.moveTo(w, -14); c.quadraticCurveTo(w + 9, -10, w + 7, -3 - st * 3); c.stroke(); }
  else { line(c, -w, -h * .5, -w - 5, -h * .3 + st * 3, 3.4, D); const wave = p.wave ? Math.sin(t * 9) * 4 : 0; line(c, w, -h * .5, w + 6 + wave * .4, p.wave ? -h * .95 + wave * .4 : -h * .3 - st * 3, 3.4, D); }
  c.fillStyle = B; c.beginPath(); c.moveTo(-w, -8); c.bezierCurveTo(-w * 1.1, -h * 1.15, -w * .6, -h - 5, 0, -h - 5); c.bezierCurveTo(w * .6, -h - 5, w * 1.1, -h * 1.15, w, -8); c.quadraticCurveTo(0, -3, -w, -8); c.fill();
  c.fillStyle = A; c.beginPath(); c.moveTo(-w * .98, -12); c.quadraticCurveTo(0, -8, w * .98, -12); c.lineTo(w, -8); c.quadraticCurveTo(0, -3, -w, -8); c.fill();
  const ey = -h * .76, sl = p.trait === 'sleeper'; for (let i = 0; i < eyes; i++) { const X = (i - (eyes - 1) / 2) * 7.4 + 1; if (sl) line(c, X - 2.4, ey, X + 2.4, ey + .8, 1.6, '#1c1030'); else { disc(c, X, ey, 3.5, '#fff'); disc(c, X + 1, ey + .3, 1.8, '#1c1030'); } }
  c.strokeStyle = '#1c1030'; c.lineWidth = 1.5; c.beginPath(); if (p.mood === 'ouch' && p.moodT > 0) c.ellipse(1, ey + 7.5, 2, 2.4, 0, 0, TAU); else c.arc(1, ey + 5, 3, .3, Math.PI - .3); c.stroke();
  const T = -h - 4; if (hat === 1) { c.fillStyle = A; c.fillRect(-9, T - 1, 18, 3.4); c.fillRect(-5.5, T - 9, 11, 9); } else if (hat === 2) { line(c, -3, T + 1, -6, T - 9, 2, D); line(c, 3, T + 1, 6, T - 9, 2, D); disc(c, -6, T - 10, 3, A); disc(c, 6, T - 10, 3, A); } else if (hat === 3) { c.fillStyle = A; c.beginPath(); c.moveTo(-7, T + 2); c.lineTo(2, T - 13); c.lineTo(7, T + 2); c.fill(); disc(c, 2, T - 13, 2.6, '#fff'); } else if (hat === 4) { c.strokeStyle = A; c.lineWidth = 3; c.beginPath(); c.arc(0, ey, w + 1, Math.PI, 0); c.stroke(); disc(c, -w - 1, ey, 3.6, A); disc(c, w + 1, ey, 3.6, A); } else if (hat === 5) { for (const q of [-5, 0, 5]) { c.fillStyle = D; c.beginPath(); c.moveTo(q - 3, T + 2); c.lineTo(q - 2, T - 6); c.lineTo(q + 3, T + 2); c.fill(); } }
  if (p.trait === 'cargo') { c.fillStyle = '#ffe2b8'; c.fillRect(w - 3, -16, 13, 11); line(c, w + 3.5, -16, w + 3.5, -5, 2.4, '#ff6b6b'); } if (p.trait === 'rush') { c.fillStyle = '#6b4a86'; c.fillRect(-w - 11, -9, 11, 8); }
  c.restore();
}

// ---- particles ----
const Fx = {
  p: [], waves: [], texts: [], shake: 0, flash: 0, hurt: 0, warp: 0, zap: [], calm: false,
  reset() { this.p = []; this.waves = []; this.texts = []; this.zap = []; this.shake = this.flash = this.hurt = this.warp = 0; },
  add(x, y, vx, vy, life, r, col, o) { if (this.p.length < 700) this.p.push({ x, y, vx, vy, life, max: life, r, col, ...o }); },
  burst(x, y, n, sp, cols, o = {}) { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + (Math.random() - .5) * (o.fan || 1) : Math.random() * TAU, v = sp * (.25 + Math.random()); this.add(x, y, Math.cos(a) * v, Math.sin(a) * v, (o.life || .7) * (.5 + Math.random() * .8), (o.r || 4) * (.5 + Math.random()), pick(cols), o); } },
  wave(x, y, R, k = 1, sp = 620) { this.waves.push({ x, y, r: 10, R, k, sp }); if (this.waves.length > 4) this.waves.shift(); },
  text(x, y, str, col, size = 22) { this.texts.push({ x, y, str, col, size, t: 0 }); },
  step(dt, W) {
    this.shake = Math.max(0, this.shake - dt * 2.6); this.flash = Math.max(0, this.flash - dt * 3.2); this.hurt = Math.max(0, this.hurt - dt * 2); this.warp = Math.max(0, this.warp - dt * 2.4);
    for (const q of this.p) { q.life -= dt; q.vy += (q.g || 0) * dt; const d = Math.exp(-(q.drag || 1) * dt); q.vx *= d; q.vy *= d; if (q.wind && W) { const f = field(W, q.x, q.y); q.vx += f[0] * dt * 2; q.vy += f[1] * dt * 2; } q.x += q.vx * dt; q.y += q.vy * dt; if (q.grow) q.r += q.grow * dt; }
    this.p = this.p.filter(q => q.life > 0); for (const w of this.waves) w.r += w.sp * dt; this.waves = this.waves.filter(w => w.r < w.R); for (const q of this.texts) { q.t += dt; q.y -= dt * 38; } this.texts = this.texts.filter(q => q.t < 1.5); for (const z of this.zap) z.t -= dt; this.zap = this.zap.filter(z => z.t > 0);
  },
  draw(R) {
    for (const q of this.p) { const a = q.life / q.max; if (q.smoke) { R.s.globalAlpha = a * .45; disc(R.s, q.x, q.y, q.r, q.col); R.s.globalAlpha = 1; } else if (q.streak) { R.e.globalAlpha = a; line(R.e, q.x, q.y, q.x - q.vx * .045, q.y - q.vy * .045, q.r, q.col); R.e.globalAlpha = 1; } else glow(R.e, q.x, q.y, q.r * 2.2 * (.4 + a), q.col, a); if (q.lit) glow(R.l, q.x, q.y, q.r * 12, q.col, a * .4); }
    for (const w of this.waves) { const a = (1 - w.r / w.R) * w.k; R.e.globalAlpha = a * .7; R.e.strokeStyle = '#a8f4ff'; R.e.lineWidth = 7 * a + 1; R.e.beginPath(); R.e.arc(w.x, w.y, w.r, 0, TAU); R.e.stroke(); R.e.globalAlpha = 1; glow(R.l, w.x, w.y, w.r * 1.6, '#8fe8ff', a * .6); }
    for (const z of this.zap) { const a = z.t / .4; for (const [w, col] of [[16, 'rgba(140,150,255,.35)'], [5, '#e8ecff']]) { R.e.globalAlpha = a; R.e.strokeStyle = col; R.e.lineWidth = w; R.e.beginPath(); z.pts.forEach(([x, y], i) => i ? R.e.lineTo(x, y) : R.e.moveTo(x, y)); R.e.stroke(); } R.e.globalAlpha = 1; glow(R.l, z.x, z.y - 100, 900, '#a8b4ff', a); }
  }
};

// ---- a full frame of world ----
let baked = null, bakedFor = -1, sprites = [];
function prepare(W, R) { if (bakedFor !== W.li) { baked = bakeLevel(W); bakedFor = W.li; if (W.L.sky.back) R.setLayers(bakeLayers(W.L.sky.back)); } sprites = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), z: .4 + Math.random() * .9, p: Math.random() * TAU })); }
function drawPad(R, W, s, t, hot, dim) {
  const { s: c, e, l } = R, h = s.w / 2, col = s.col, side = s.i % 2 ? 1 : -1, kx = s.x + side * (h - 18);
  if (s.per || W.L.sky.space) for (const o of [-h * .6, h * .6]) glow(e, s.x + o, s.y + 20, 26, '#8fd8ff', .35 + Math.sin(t * 7 + o) * .08);
  path(c, s.pts); const g = c.createLinearGradient(0, s.y, 0, s.y + 14); g.addColorStop(0, s.ice ? '#dff6ff' : '#f6ead9'); g.addColorStop(1, '#6a557e'); c.fillStyle = g; c.fill(); c.fillStyle = '#46335f'; c.fillRect(s.x - h + 4, s.y + 6, s.w - 8, 3);
  const n = Math.floor(s.w / 24); for (let i = 0; i < n; i++) { const X = s.x - h + 14 + i * (s.w - 28) / (n - 1), on = hot ? .35 + .65 * (Math.sin(t * 6 - Math.abs(X - s.x) * .06) * .5 + .5) : .5; e.fillStyle = rgba(col, on * dim); e.fillRect(X - 4, s.y + 6, 8, 3); }
  c.fillStyle = '#4a3868'; c.beginPath(); c.moveTo(kx - 15, s.y); c.lineTo(kx - 15, s.y - 34); c.quadraticCurveTo(kx, s.y - 48, kx + 15, s.y - 34); c.lineTo(kx + 15, s.y); c.fill(); c.fillStyle = '#2a1c44'; c.beginPath(); c.moveTo(kx - 9, s.y); c.lineTo(kx - 9, s.y - 29); c.quadraticCurveTo(kx, s.y - 38, kx + 9, s.y - 29); c.lineTo(kx + 9, s.y); c.fill(); e.fillStyle = `rgba(255,205,130,${.4 * dim})`; e.fillRect(kx - 9, s.y - 28, 18, 28);
  line(c, kx, s.y - 40, kx, s.y - 66, 4, '#6a557e'); disc(c, kx, s.y - 80, 18, '#2a1c44'); c.strokeStyle = shade(col, -.2); c.lineWidth = 3; c.beginPath(); c.arc(kx, s.y - 80, 17, 0, TAU); c.stroke(); glyph(c, s.i, kx, s.y - 80, 10, shade(col, -.1)); glyph(e, s.i, kx, s.y - 80, 10, rgba(col, .75)); glow(e, kx, s.y - 80, 46, col, .22 + (hot ? .3 : 0)); glow(l, s.x, s.y - 30, 190, col, .34 + (hot ? .3 : 0));
  if (s.charge) { const X = s.x - side * (h - 14); c.fillStyle = '#5b4a7c'; c.fillRect(X - 9, s.y - 36, 18, 36); for (let i = 0; i < 3; i++) { e.fillStyle = `rgba(120,255,200,${.3 + .6 * (Math.sin(t * 4 - i) * .5 + .5)})`; e.fillRect(X - 6, s.y - 11 - i * 10, 12, 6); } glyph(e, 2, X, s.y - 48, 9, '#7dffcf'); glow(l, X, s.y - 30, 110, '#7dffcf', .4); }
  if (hot) { const g = e.createLinearGradient(0, s.y, 0, s.y - 420); g.addColorStop(0, rgba(col, .3)); g.addColorStop(1, rgba(col, 0)); e.fillStyle = g; e.fillRect(s.x - h * .72, s.y - 420, h * 1.44, 420); for (let i = 0; i < 3; i++) { const q = mod(t * .7 + i / 3, 1); e.globalAlpha = q; e.strokeStyle = col; e.lineWidth = 4; e.beginPath(); const Y = s.y - 200 + q * 150; e.moveTo(s.x - 16, Y - 9); e.lineTo(s.x, Y); e.lineTo(s.x + 16, Y - 9); e.stroke(); e.globalAlpha = 1; } }
}
function drawWorld(R, W, cam, t, hideCab) {
  const { s, e, l } = R, L = W.L, c = W.cab, see = (x, y, r) => x + r > cam.x && x - r < cam.x + cam.w && y + r > cam.y && y - r < cam.y + cam.h;
  const h = mod(W.hour, 24), night = L.sky.space ? 1 : 1 - smooth(5.4, 7.6, h) + smooth(17.4, 19.4, h);
  const blit = (ctx, src, k) => { const x = Math.max(0, cam.x), y = Math.max(0, cam.y), w = Math.min(cam.w, L.W - x), hh = Math.min(cam.h, L.H - y); ctx.drawImage(src, x * k, y * k, w * k, hh * k, x, y, w, hh); };
  if (W.flareWarn || W.flare) {                                    // safe shadows cast by every solid
    const f = L.flare, a = W.flareWarn * .5 + W.flare * .8, D = 1500; s.fillStyle = `rgba(40,90,190,${.4 * a})`; s.beginPath();
    for (const q of [...W.solids, ...W.dyn]) q.pts.forEach((p, i) => { const z = q.pts[(i + 1) % q.pts.length], cr = (z[0] - p[0]) * -f.dy - (z[1] - p[1]) * -f.dx, [a1, b1] = cr > 0 ? [p, z] : [z, p]; s.moveTo(...a1); s.lineTo(...b1); s.lineTo(b1[0] - f.dx * D, b1[1] - f.dy * D); s.lineTo(a1[0] - f.dx * D, a1[1] - f.dy * D); s.closePath(); }); s.fill('nonzero');
  }
  for (const g of W.wells) { for (let i = 0; i < 3; i++) { const q = mod(i / 3 - t * .16, 1); e.globalAlpha = (1 - q) * .22 * Math.min(1, (q) * 6); e.strokeStyle = L.mat.cap; e.lineWidth = 2.5; e.beginPath(); e.arc(g.x, g.y, g.r * (1.05 + q * 1.5), 0, TAU); e.stroke(); } e.globalAlpha = 1; }
  for (const v of W.vents) { const a = v.k; if (a > 0) { const g = e.createLinearGradient(0, v.y, 0, v.y - v.h); g.addColorStop(0, `rgba(255,214,140,${.42 * a})`); g.addColorStop(1, 'rgba(255,214,140,0)'); e.fillStyle = g; e.beginPath(); e.moveTo(v.x - v.w * .3, v.y); for (let i = 0; i <= 12; i++) e.lineTo(v.x - v.w * (.32 + i * .015) + Math.sin(t * 6 + i) * 8, v.y - v.h * i / 12); for (let i = 12; i >= 0; i--) e.lineTo(v.x + v.w * (.32 + i * .015) + Math.sin(t * 6 + i + 2) * 8, v.y - v.h * i / 12); e.fill(); if (Math.random() < .7) Fx.add(v.x + (Math.random() - .5) * v.w * .6, v.y - 10, 0, -500 - Math.random() * 300, 1.4, 5, '#ffd98a', { drag: .6 }); } glow(l, v.x, v.y - 80, 300, '#ffd08a', a * .7 + v.warn * .3); oval(s, v.x, v.y + 6, v.w * .4, 14, '#2b1f33'); glow(e, v.x, v.y, v.w * .6, '#ffb45a', .3 + a * .5 + v.warn * .4 * (Math.sin(t * 20) * .5 + .5)); }
  if (L.liquid) { const Y = L.liquid.y; s.globalAlpha = .9; const g = s.createLinearGradient(0, Y, 0, L.H); g.addColorStop(0, '#58b8c8'); g.addColorStop(1, '#1d3f78'); s.fillStyle = g; s.beginPath(); s.moveTo(cam.x, L.H + 50); for (let x = cam.x; x <= cam.x + cam.w + 20; x += 20) s.lineTo(x, Y + Math.sin(x * .014 + t * 1.6) * 6 + Math.sin(x * .031 - t * 2.1) * 3); s.lineTo(cam.x + cam.w + 20, L.H + 50); s.fill(); s.globalAlpha = 1; for (let i = 0; i < 46; i++) { const x = cam.x + mod(i * 137.5 - cam.x * .3 + t * 9, cam.w), y = Y + 8 + (i * 29 % 84); e.globalAlpha = .25 + .25 * Math.sin(t * 3 + i * 2); e.fillStyle = '#ffd9b8'; e.fillRect(x, y, 26 + i % 5 * 9, 2.4); } e.globalAlpha = 1; }
  blit(s, baked.A, BK); e.globalAlpha = .12 + .88 * night; blit(e, baked.G, .5); e.globalAlpha = 1;
  for (const o of W.dyn) {
    if (!see(o.b.x0, o.b.y0, 900)) continue; const metal = o.d.arc; path(s, o.pts); if (o.type === 'block') { const g = s.createLinearGradient(0, o.y - 45, 0, o.y + 45); g.addColorStop(0, '#ffcf6a'); g.addColorStop(1, '#b9543f'); s.fillStyle = g; s.fill(); line(s, o.x, o.y - 45, o.x, -50, 4, '#4a2a48'); s.save(); path(s, o.pts); s.clip(); for (let i = -2; i < 4; i++) line(s, o.x - 60 + i * 34, o.y + 50, o.x - 20 + i * 34, o.y - 50, 10, 'rgba(60,20,50,.55)'); s.restore(); glow(e, o.x, o.y - 45, 18, '#ff5a4a', Math.sin(t * 6) * .5 + .5); }
    else { s.fillStyle = metal ? '#aeb6d4' : '#f1e2d0'; s.fill(); s.strokeStyle = metal ? '#4d557e' : '#8a4a4a'; s.lineWidth = 3; s.stroke(); if (metal) { for (let i = 1; i < 6; i++) { const [x, y] = o.pts[i]; glow(e, x, y, 16, i % 2 ? '#ff8f6b' : '#8fe0ff', .7); } } else { const [x, y] = o.pts[2]; glow(e, x, y, 22, '#ff6a4a', .8); if (!o.i) { line(s, o.d.x, o.d.y, o.d.x, o.d.y + 900, 12, 'rgba(90,45,70,.55)'); disc(s, o.d.x, o.d.y, 17, '#c2564a'); disc(s, o.d.x, o.d.y, 7, '#ffe2b8'); } } }
  }
  const to = W.rider?.to; for (const q of W.stops) if (see(q.x, q.y - 100, 330)) drawPad(R, W, q, t, q === to || (!W.rider && W.waiting.some(p => p.s === q)), .4 + .6 * night);
  for (const p of W.portals) for (const [i, [x, y]] of [p.a, p.b].entries()) { if (!see(x, y, 100)) continue; for (let k = 0; k < 4; k++) { e.save(); e.translate(x, y); e.rotate(t * (k % 2 ? 1.4 : -1) + k + i); e.strokeStyle = rgba(p.col, .85 - k * .17); e.lineWidth = 6 - k; e.beginPath(); e.ellipse(0, 0, 46 - k * 9, 41 - k * 8, 0, 0, TAU * .82); e.stroke(); e.restore(); } glow(e, x, y, 80, p.col, .4); glow(l, x, y, 260, p.col, .8); }
  for (const g of W.gates) { const X = g.x0; for (const y of [g.y0, g.y1]) { s.fillStyle = '#5b4a9c'; s.fillRect(X - 18, y - 9, 36, 18); glow(e, X, y, 34, '#ff6fd8', g.live ? 1 : g.warn ? Math.sin(t * 30) * .5 + .5 : .2); } if (g.live) { for (const [w, a] of [[26, .18], [11, .4], [4, .95]]) { e.strokeStyle = `rgba(255,130,225,${a})`; e.lineWidth = w; e.beginPath(); e.moveTo(X, g.y0); for (let y = g.y0; y < g.y1; y += 22) e.lineTo(X + (Math.random() - .5) * 12, y); e.lineTo(X, g.y1); e.stroke(); } glow(l, X, (g.y0 + g.y1) / 2, 420, '#ff8be0', .7); } }
  for (const i of W.ice) if (i.st !== 'gone') { const X = i.x + (i.st === 'shake' ? Math.sin(t * 70) * 3 : 0), k = i.st === 'hang' ? Math.min(1, .5 + i.t) : 1; icicle(s, X, i.y - 8, k); glow(e, X, i.y + 20, 24, '#bfefff', .25); }
  for (const m of W.motes) if (!m.got && see(m.x, m.y, 60)) { const y = m.y + Math.sin(t * 2 + m.x) * 6; for (const w of [0, 1]) { e.save(); e.translate(m.x, y); e.rotate(t * (w ? -.8 : .8)); e.fillStyle = w ? '#fff6d8' : '#ffb35c'; e.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? 4.5 : w ? 12 : 19; e.lineTo(Math.cos(a) * q, Math.sin(a) * q); } e.fill(); e.restore(); } glow(e, m.x, y, 46, '#ffc46a', .5); glow(l, m.x, y, 170, '#ffc46a', .6); }
  for (const p of [...W.waiting, ...W.leaving]) { p.wave = p.t === undefined && !p.walk; const a = p.t !== undefined ? clamp(1.8 - p.t, 0, 1) : 1; s.globalAlpha = a; drawFolk(s, p, p.s.x + p.off, p.s.y, t, 1.25); s.globalAlpha = 1; }
  for (const m of W.movers) if (see(m.x, m.yy, 60)) mover(R, m, t);
  for (const o of W.rocks) if (see(o.x, o.y, 80)) boulder(s, o, L.mat);
  for (const j of W.jellies) if (see(j.x, j.y, 120)) jelly(R, j, t);
  for (const o of W.shots) { if (o.kind === 'icicle') icicle(s, o.x, o.y - 30, 1); else { const m = o.kind === 'meteor', v = Math.hypot(o.vx, o.vy), nx = o.vx / v, ny = o.vy / v, col = m ? '#ff8a4a' : '#8fe8ff'; const g = e.createLinearGradient(o.x, o.y, o.x - nx * 150, o.y - ny * 150); g.addColorStop(0, rgba(col, .75)); g.addColorStop(1, rgba(col, 0)); e.fillStyle = g; e.beginPath(); e.moveTo(o.x - ny * o.r, o.y + nx * o.r); e.lineTo(o.x - nx * 150, o.y - ny * 150); e.lineTo(o.x + ny * o.r, o.y - nx * o.r); e.fill(); s.save(); s.translate(o.x, o.y); s.rotate(m ? t * 3 + o.rot : Math.atan2(ny, nx)); s.fillStyle = m ? '#7a4048' : '#d8f8ff'; s.beginPath(); if (m) for (let i = 0; i < 7; i++) s.lineTo(Math.cos(i * .9) * o.r * (.85 + i % 3 * .1), Math.sin(i * .9) * o.r); else { s.moveTo(o.r * 1.7, 0); s.lineTo(-o.r * .3, o.r * .7); s.lineTo(-o.r * 1.1, 0); s.lineTo(-o.r * .3, -o.r * .7); } s.fill(); s.restore(); glow(l, o.x, o.y, 150, col, .7); glow(e, o.x, o.y, o.r * 1.8, col, .5); } }
  for (const b of W.bolts) if (!b.hit) { const k = b.t / 1.3, g = e.createLinearGradient(b.x - 46, 0, b.x + 46, 0); g.addColorStop(0, 'rgba(150,170,255,0)'); g.addColorStop(.5, `rgba(180,195,255,${.1 + .4 * k})`); g.addColorStop(1, 'rgba(150,170,255,0)'); e.fillStyle = g; e.fillRect(b.x - 46, -50, 92, b.y + 50); glow(e, b.x, b.y, 30 + 60 * k, '#b8c4ff', k); }
  if (!hideCab && !c.dead) {
    const blink = c.inv > .5 && Math.sin(t * 30) > .4; if (!blink) drawCab(R, { x: c.x, y: c.y, face: c.turn ?? c.face, tilt: c.tilt, lamp: to ? to.col : '#ffe3a8', glow: W.glow, up: c.pad ? 0 : Math.max(0, -c.ay), down: c.pad ? 0 : Math.max(0, c.ay), ax: c.pad ? 0 : c.ax, feet: c.feet, rider: W.rider, t });
    if ((W.flare > .2 || W.flareWarn > .4) && !W.shadowed) glow(e, c.x, c.y, 80, '#ff7a3a', W.flare * .8 + .2);
  }
  Fx.draw(R); weather(R, W, cam, t);
  for (const q of Fx.texts) { s.globalAlpha = 1; const a = clamp(1.5 - q.t, 0, 1), k = 1 + .4 * smooth(.15, 0, q.t); e.globalAlpha = a; e.font = `800 ${q.size * k}px Rubik, system-ui, sans-serif`; e.textAlign = 'center'; s.globalAlpha = a * .75; s.font = e.font; s.textAlign = 'center'; s.lineWidth = 7; s.lineJoin = 'round'; s.strokeStyle = '#1d1033'; s.strokeText(q.str, q.x, q.y); e.fillStyle = q.col; e.fillText(q.str, q.x, q.y); e.globalAlpha = s.globalAlpha = 1; }
}
function icicle(s, x, y, k) { const g = s.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#6fb0e0'); s.fillStyle = g; s.beginPath(); s.moveTo(x - 13, y); s.lineTo(x + 13, y); s.lineTo(x + 4, y + 34 * k); s.lineTo(x, y + 62 * k); s.lineTo(x - 5, y + 30 * k); s.fill(); }
function boulder(s, o, m) { const f = rng(o.seed * 17 + 3), P = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU + o.a, q = o.r * (.84 + f() * .28); return [o.x + Math.cos(a) * q, o.y + Math.sin(a) * q]; }); path(s, P); const g = s.createLinearGradient(o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r); g.addColorStop(0, shade(m.a, .25)); g.addColorStop(.6, m.b); g.addColorStop(1, m.c); s.fillStyle = g; s.fill(); s.strokeStyle = rgba(m.c, .8); s.lineWidth = 2.5; s.stroke(); for (const [d, q, z] of [[.4, 1, .22], [.5, 3.4, .16], [.3, 5, .13]]) oval(s, o.x + Math.cos(o.a + q) * o.r * d, o.y + Math.sin(o.a + q) * o.r * d, o.r * z, o.r * z * .8, rgba(m.c, .5)); }
function mover(R, m, t) {
  const { s, e, l } = R, x = m.x, y = m.yy, d = Math.sign(m.dir);
  if (m.kind === 'orb') return boulder(s, { x, y, r: m.r, a: t * .5 + m.i, seed: m.i + 40 }, { a: '#e8a884', b: '#7d4660', c: '#23122f' });
  s.save(); s.translate(x, y); s.scale(d, 1);
  if (m.kind === 'gull') { const f = Math.sin(t * 7 + m.i * 2); s.fillStyle = '#fff4e6'; s.beginPath(); s.moveTo(-16, 0); s.quadraticCurveTo(0, -9, 15, -1); s.quadraticCurveTo(2, 8, -16, 0); s.fill(); s.beginPath(); s.moveTo(21, 0); s.lineTo(14, -3); s.lineTo(14, 2); s.fillStyle = '#ff9a5a'; s.fill(); s.fillStyle = '#c9cfe6'; for (const o of [-1, 1]) { s.beginPath(); s.moveTo(6, -2); s.quadraticCurveTo(o * 4 - 4, -20 * f, -13 - o * 4, -26 * f); s.quadraticCurveTo(-9, -5 * f, -6, 0); s.fill(); } disc(s, 10, -2, 1.7, '#2b1a42'); }
  else if (m.kind === 'moth') { const f = Math.abs(Math.sin(t * 9 + m.i)); for (const o of [-1, 1]) { oval(s, o * 11 * f, -7, 13 * f + 2, 12, '#ffd98a', o * .5); oval(s, o * 9 * f, 8, 9 * f + 2, 8, '#ff9a6a', -o * .4); disc(s, o * 12 * f, -7, 4 * f, '#7a3f86'); } oval(s, 0, 0, 4, 13, '#5b3a5c'); }
  else { const h = m.hue * 360 | 0; s.fillStyle = `hsl(${h} 55% 50%)`; s.beginPath(); s.moveTo(-33, 4); s.quadraticCurveTo(-32, -7, -14, -9); s.quadraticCurveTo(-4, -20, 12, -16); s.quadraticCurveTo(22, -9, 33, -4); s.quadraticCurveTo(36, 6, 30, 9); s.lineTo(-29, 9); s.fill(); s.fillStyle = '#bfe6ff'; s.beginPath(); s.moveTo(-8, -9); s.quadraticCurveTo(0, -16, 11, -13); s.lineTo(18, -7); s.fill(); s.fillStyle = '#1c1534'; s.fillRect(-25, 9, 48, 4); }
  s.restore(); if (m.kind === 'car') { glow(e, x + d * 33, y + 1, 16, '#fff0c0', .9); glow(e, x - d * 32, y + 2, 15, '#ff3f5a', .9); glow(l, x + d * 90, y + 10, 120, '#fff0c0', .5); e.fillStyle = `hsla(${m.hue * 360 | 0},90%,65%,.6)`; e.fillRect(x - 22, y + 13, 44, 3); }
}
function jelly(R, j, t) { const { s, e, l } = R, q = Math.sin(t * 2.4 + j.ph), w = 32 + q * 4, h = 30 - q * 4, col = j.ph % 3 < 1.5 ? '#ff8be0' : '#7ff5d8'; s.save(); s.translate(j.x, j.y); s.globalAlpha = .75; const g = s.createRadialGradient(0, -8, 3, 0, -4, 38); g.addColorStop(0, '#fff'); g.addColorStop(.4, col); g.addColorStop(1, shade(col, -.55)); s.fillStyle = g; s.beginPath(); s.moveTo(-w, 6); s.bezierCurveTo(-w, -h * 1.4, w, -h * 1.4, w, 6); for (let i = 0; i < 4; i++) { const X = w - (i + .5) * w / 2; s.quadraticCurveTo(X, 16, w - (i + 1) * w / 2, 6); } s.fill(); s.restore(); e.lineCap = 'round'; for (let i = 0; i < 6; i++) { const X = j.x - w * .75 + i * w * .3; e.strokeStyle = rgba(col, .5); e.lineWidth = 2.6; e.beginPath(); e.moveTo(X, j.y + 8); e.bezierCurveTo(X + Math.sin(t * 2 + i) * 9 - j.vx * .06, j.y + 30, X + Math.sin(t * 2 + i + 1.5) * 13 - j.vx * .1, j.y + 48, X + Math.sin(t * 2 + i + 3) * 15 - j.vx * .16, j.y + 66 + i % 2 * 14); e.stroke(); } glow(e, j.x, j.y - 5, 66, col, .35); glow(l, j.x, j.y, 230, col, .65); }
function weather(R, W, cam, t) {
  const k = W.L.weather; if (!k) return; const { s, e } = R, wd = W.winds[0], wk = wd ? windK(W, wd) : 0, n = Fx.calm ? 60 : 170;
  for (let i = 0; i < n; i++) {
    const q = sprites[i], z = q.z, at = (vx, vy) => [cam.x + mod(q.x * cam.w + vx * t * z - cam.x * (z - 1) - cam.x, cam.w + 80) - 40, cam.y + mod(q.y * cam.h + vy * t * z - cam.y * (z - 1) - cam.y, cam.h + 80) - 40];
    if (k === 'rain') { const [x, y] = at(-170, 1250); e.globalAlpha = .2 * z; line(e, x, y, x + 5 * z, y - 36 * z, 1.6 * z, '#a8c4ff'); }
    else if (k === 'snow') { q.d = (q.d || 0) - (30 + 420 * wk) * .016; const [x, y] = at(0, 75); const X = cam.x + mod(x + q.d * z + Math.sin(t + q.p) * 18 - cam.x, cam.w); s.globalAlpha = .85; if (wk > .3) line(s, X, y, X + 26 * wk * z, y - 3, 2.4 * z, '#f4fbff'); else disc(s, X, y, 2.5 * z, '#f4fbff'); }
    else if (k === 'dust') { if (i > 90) break; q.d = (q.d || 0) + (25 + 900 * wk) * .016; const [x, y] = at(0, 12), X = cam.x + mod(x + q.d * z - cam.x, cam.w), low = y > wd.h; e.globalAlpha = low ? .12 : .16 + .4 * wk; line(e, X, y, X - (low ? 4 : 6 + 80 * wk * z), y, 2 * z, '#ffc890'); }
    else if (k === 'ion') { if (i > 110) break; const [x, y] = at(-620, 14); e.globalAlpha = .3 * z; line(e, x, y, x + 60 * z, y - 1, 1.8 * z, '#9ff0ff'); }
    else if (k === 'infall') { const h = W.hole, a = q.p + t * (.2 + .25 / z), r = 170 + mod(q.x * 900 - t * 42 * z, 900); const x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r; e.globalAlpha = .45; line(e, x, y, x + Math.sin(a) * 20, y - Math.cos(a) * 20, 2 * z, r < 420 ? '#ffd9a0' : '#ff8a6a'); }
    else { if (i > 70) break; const [x, y] = at(k === 'drift' ? -12 : 9, k === 'spores' ? -16 : 7); glow(e, x + Math.sin(t * .7 + q.p) * 22, y + Math.cos(t * .5 + q.p) * 14, 9 * z, k === 'spores' ? '#ffe9a0' : k === 'drift' ? '#ffb08a' : i % 2 ? '#7ff5d8' : '#ff9ae8', .35 + .3 * Math.sin(t * 2 + q.p)); }
  }
  s.globalAlpha = e.globalAlpha = 1;
}

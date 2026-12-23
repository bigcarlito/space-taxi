// Farelight simulation. Pure state + events, no drawing, so tests can fly every shift headless.
const TRAITS = {
  easy: { label: 'Easy going', pay: 1, decay: 1, bump: 1, hint: 'Happy to be anywhere.', say: ['Lovely evening for a hover.', 'No rush. I brought a sandwich.', 'My cousin flies one of these. Badly.', 'Window seat? They are all window seats!'] },
  rush: { label: 'In a hurry', pay: 1.5, decay: 2.3, bump: .7, hint: 'Tip drains fast.', say: ['I was due there yesterday!', 'Go go go, I will explain on the way!', 'If anyone asks, traffic was awful.'] },
  cargo: { label: 'Fragile cargo', pay: 1.45, decay: .8, bump: 2.6, hint: 'Every bump costs you.', say: ['Careful! It is a nine-layer cake.', 'This vase is older than your planet.', 'Do not breathe near the eggs.'] },
  thrill: { label: 'Thrill seeker', pay: 1.1, decay: 1.5, bump: .3, hint: 'Speed and near misses raise the tip.', say: ['Faster! My hats need airing!', 'Go near something dangerous, please.', 'I paid for whoosh.'] },
  heavy: { label: 'Dense matter', pay: 1.4, decay: .9, bump: .8, hint: 'Heavy. Thrust is weaker.', say: ['Big breakfast. Sorry.', 'I am mostly neutron.', 'It is water weight. Heavy water.'] },
  sleeper: { label: 'Fast asleep', pay: 1.4, decay: .6, bump: 1.6, hint: 'Boost and Pulse wake them.', say: ['Zzz... third moon on the left...', 'Mmf. Five more parsecs.', 'Shhh. Dreaming of soup.'] }
};
const COLORS = ['#ff6b6b', '#4fe3c1', '#ffd166', '#b28dff', '#5cc8ff', '#ff9f5a', '#ff7fd0', '#a8e86b'];
const SHOP = [
  { id: 'engine', name: 'Thrusters', text: 'More push in every direction', cost: [180, 420, 800] },
  { id: 'hull', name: 'Hull plating', text: 'Take more knocks per cab', cost: [160, 380, 760] },
  { id: 'cell', name: 'Charge cell', text: 'Fly longer between top-ups', cost: [140, 340, 700] },
  { id: 'damp', name: 'Soft feet', text: 'Forgives faster landings', cost: [200, 460, 850] },
  { id: 'boost', name: 'Boost coils', text: 'Boost refills sooner', cost: [160, 400, 780] },
  { id: 'pulse', name: 'Pulse ring', text: 'Wider, quicker Pulse', cost: [160, 400, 780] }
];
const FEET = 25, BODY = [[-19, 2, 15], [19, 2, 15], [0, -4, 17]];

function newWorld(li, up = {}, flip = false, seed = Date.now() | 0) {
  const L = LEVELS[li], r = rng(seed), lv = k => up[k] || 0, hz = flip ? 1.3 : 1;
  const solid = s => ({ ...s, b: boundsOf(s.pts) });
  const W = { li, L, r, flip, hz, t: 0, ev: [], solids: L.solids.map(solid), dyn: [], shots: [], bolts: [], waiting: [], leaving: [], rider: null,
    done: 0, lost: 0, cash: 0, glow: 0, bestGlow: 0, lives: 3, over: null, flare: 0, flareWarn: 0, shadowed: true, prog: 0, hour: L.hours[0], nextCall: 1, nextShot: 2, nextBolt: 5, feather: 0, called: 0 };
  W.stops = L.stops.map((s, i) => ({ ...s, i, bx: s.x, by: s.y, vx: 0, vy: 0, col: COLORS[i], pts: [], b: null }));
  W.motes = L.motes.map(([x, y]) => ({ x, y, got: false }));
  W.vents = (L.vents || []).filter(v => v.w).map(v => ({ ...v, k: 0, warn: 0 }));
  W.winds = L.winds || []; W.wells = L.wells || []; W.hole = L.hole || null;
  W.portals = (L.portals || []).map(([ax, ay, bx, by], i) => ({ a: [ax, ay], b: [bx, by], col: ['#5cf0ff', '#ff8be0'][i] }));
  W.gates = (L.gates || []).map(g => ({ ...g, on: g.on, live: false, warn: 0 }));
  W.jellies = (L.jellies || []).map(([x, y], i) => ({ x, y, hx: x, hy: y, vx: 0, vy: 0, r: 30, ph: i * 1.7 }));
  W.ice = (L.icicles || []).map(([x, y]) => ({ x, y, st: 'hang', t: 0 }));
  W.movers = [];
  for (const m of L.movers || []) for (let i = 0; i < m.n; i++) W.movers.push({ ...m, ph: i / m.n + r() * .05, i, ox: 0, oy: 0, vx: 0, vy: 0, hue: r(), r: m.kind === 'car' ? 24 : 17, x: -999, yy: 0 });
  for (const o of L.orbiters || []) for (let i = 0; i < o.n; i++) W.movers.push({ ...o, kind: 'orb', ph: i / o.n * TAU, i, ox: 0, oy: 0, vx: 0, vy: 0, hue: r(), x: -999, yy: 0 });
  W.rocks = [];
  if (L.rocks) for (let i = 0, k = 0; i < L.rocks.n && k < 400; k++) {
    const R = lerp(L.rocks.r[0], L.rocks.r[1], r()), x = r() * L.W, y = r() * L.H, a = r() * TAU;
    if (W.solids.some(s => circlePoly(s, x, y, R + 20)) || W.stops.some(s => Math.hypot(s.x - x, s.y - y) < 260)) continue;
    W.rocks.push({ x, y, r: R, vx: Math.cos(a) * L.rocks.v, vy: Math.sin(a) * L.rocks.v, a, w: r() - .5, seed: k }); i++;
  }
  for (const b of L.blocks || []) W.dyn.push({ type: 'block', d: b, pts: [], b: null });
  for (const o of L.rotors || []) for (let i = 0; i < o.arms; i++) W.dyn.push({ type: 'rotor', d: o, i, pts: [], b: null });
  W.stat = { thrust: 1 + lv('engine') * .1, hull: 100 + lv('hull') * 25, cell: 100 + lv('cell') * 30, damp: 1 + lv('damp') * .18, boost: 5.5 - lv('boost') * 1, pulseR: 240 + lv('pulse') * 45, pulseCd: 4.5 - lv('pulse') * .7 };
  W.target = Math.round(L.quota * (105 + li * 6) / 10) * 10;
  W.cab = { x: 0, y: 0, vx: 0, vy: 0, face: 1, tilt: 0, hull: W.stat.hull, cell: W.stat.cell, boost: 3, pulse: 0, pad: null, inv: 0, dead: 0, feet: 1, ax: 0, ay: 0, warp: 0, load: 0 };
  updateDyn(W, 0); spawnCab(W);
  return W;
}
function spawnCab(W) {
  const c = W.cab, s = W.stops[W.L.start];
  Object.assign(c, { x: s.x, y: s.y - FEET, vx: 0, vy: 0, hull: W.stat.hull, cell: W.stat.cell, boost: 3, pulse: 0, pad: s, inv: 2, dead: 0, tilt: 0, sinceLift: 9 });
}
const emit = (W, t, o = {}) => W.ev.push({ t, ...o });

function updateDyn(W, dt) {
  const T = W.t * W.hz;
  for (const s of W.stops) {
    let x = s.bx, y = s.by;
    if (s.orbit) { const a = T * TAU / s.per; x += Math.cos(a) * s.orbit; y += Math.sin(a) * s.orbit; }
    else if (s.per) { const k = Math.sin(T * TAU / s.per); x += (s.ax || 0) * k; y += (s.ay || 0) * k; }
    if (dt) { s.vx = (x - s.x) / dt; s.vy = (y - s.y) / dt; }
    s.x = x; s.y = y;
    const h = s.w / 2; s.pts = [[x - h, y], [x + h, y], [x + h - 8, y + 14], [x - h + 8, y + 14]]; s.b = { x0: x - h, x1: x + h, y0: y, y1: y + 14 };
  }
  for (const o of W.dyn) {
    const d = o.d;
    if (o.type === 'block') { const w = TAU / d.per, k = Math.sin(T * w), kv = Math.cos(T * w) * w * W.hz, x = d.x + d.ax * k, y = d.y + d.ay * k; o.vx = d.ax * kv; o.vy = d.ay * kv; o.x = x; o.y = y; o.pts = [[x - d.w / 2, y - d.h / 2], [x + d.w / 2, y - d.h / 2], [x + d.w / 2, y + d.h / 2], [x - d.w / 2, y + d.h / 2]]; }
    else {
      const a = T * d.sp + o.i / d.arms * TAU; o.a = a; o.om = d.sp * W.hz;
      if (d.arc) { const span = .32, out = [], inn = []; for (let k = 0; k <= 6; k++) { const q = a + (k / 6 - .5) * 2 * span; out.push([d.x + Math.cos(q) * d.len, d.y + Math.sin(q) * d.len]); inn.unshift([d.x + Math.cos(q) * d.r0, d.y + Math.sin(q) * d.r0]); } o.pts = [...out, ...inn]; }
      else { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [d.x + c * u - s * v, d.y + s * u + c * v]; o.pts = [P(0, -9), P(d.len * .4, -13), P(d.len, -4), P(d.len, 4), P(d.len * .4, 9), P(0, 9)]; }
    }
    o.b = boundsOf(o.pts);
  }
  for (const m of W.movers) {
    if (m.kind === 'orb') { const a = m.ph + T * m.sp; m.x = W.hole.x + Math.cos(a) * m.R + m.ox; m.yy = W.hole.y + Math.sin(a) * m.R + m.oy; m.dir = m.sp; }
    else { const a = m.x0 ?? -120, b = m.x1 ?? W.L.W + 120, len = b - a; m.x = a + mod(m.ph * len + T * m.sp, len) + m.ox; m.yy = m.y + Math.sin(T * 1.1 + m.i * 1.9) * m.amp + (m.kind === 'car' ? Math.sin(T * 2 + m.i * 3) * 4 : 0) + m.oy; m.dir = m.sp; }
    if (dt) { m.ox += m.vx * dt; m.oy += m.vy * dt; m.vx -= (m.vx * 1.5 + m.ox * 1.2) * dt; m.vy -= (m.vy * 1.5 + m.oy * 1.2) * dt; }
  }
}
function hurt(W, n, x, y, why) {
  const c = W.cab; if (c.dead || c.inv > 0 || n <= 0) return;
  c.hull -= n; c.inv = .45; emit(W, 'hit', { x, y, n, why });
  if (W.rider) { W.rider.tip = Math.max(0, W.rider.tip - n * .5 * TRAITS[W.rider.trait].bump); W.rider.mood = 'ouch'; W.rider.moodT = 1.2; }
  if (n > 9 && W.glow) { W.glow = Math.max(0, W.glow - 2); emit(W, 'glow'); }
  if (c.hull <= 0) wreck(W, why);
}
function wreck(W, why) {
  const c = W.cab; if (c.dead) return;
  c.dead = 2.2; c.hull = 0; c.pad = null; W.lives--; W.glow = 0;
  emit(W, 'wreck', { x: c.x, y: c.y, why });
  if (W.rider) { W.lost++; W.rider = null; }
}
const NAMES = [['Ob', 'Mi', 'Zu', 'Pell', 'Tor', 'Quin', 'Va', 'Lum', 'Bix', 'Ona', 'Fen', 'Yar'], ['bo', 'ra', 'lix', 'dle', 'mo', 'wick', 'na', 'pip', 'th', 'zel', 'va', 'grum']];
function callRider(W) {
  const r = W.r, busy = new Set(W.waiting.map(p => p.s.i)); if (W.cab.pad) busy.add(W.cab.pad.i); if (W.rider) busy.add(W.rider.to.i);
  const free = W.stops.filter(s => !busy.has(s.i)); if (!free.length) return;
  const s = pick(free, r), to = pick(W.stops.filter(q => q !== s), r), trait = W.called < 1 ? 'easy' : pick(W.L.traits, r), T = TRAITS[trait];
  const d = Math.hypot(s.x - to.x, s.y - to.y), side = r() < .5 ? -1 : 1;
  W.called++;
  const p = { s, to, trait, name: pick(NAMES[0], r) + pick(NAMES[1], r), look: { shape: r() * 4 | 0, hue: r() * 360 | 0, eyes: 1 + (r() * 3 | 0), hat: r() * 6 | 0 }, side, off: side * (s.w / 2 - 26), patience: 1, say: pick(T.say, r), base: Math.round((24 + d * .022) * T.pay), tip: 0, max: 0, walk: 0, mood: '', moodT: 0 };
  p.max = p.tip = Math.round(p.base * (trait === 'thrill' ? .5 : .9));
  W.waiting.push(p); emit(W, 'call', { p });
}
function lose(W, p) { W.lost++; W.glow = 0; emit(W, 'gaveup', { p }); }

function stepWorld(W, inp, dt) {
  const { L, cab: c, stat } = W;
  W.t += dt; updateDyn(W, dt);
  W.prog += ((W.done + (W.rider ? .5 : 0)) / L.quota - W.prog) * dt * .25;
  W.hour = lerp(L.hours[0], L.hours[1], clamp(W.prog, 0, 1)) + (W.flip && !L.sky.space ? 12 : 0);
  hazards(W, dt);
  if (c.dead) {
    c.dead -= dt;
    if (c.dead <= 0) { c.dead = 0; if (W.lives <= 0) { W.over = 'lost'; emit(W, 'over'); } else { spawnCab(W); emit(W, 'spawn'); } }
    return;
  }
  c.inv = Math.max(0, c.inv - dt); c.warp = Math.max(0, c.warp - dt); c.pulse = Math.max(0, c.pulse - dt);
  if (c.boost < 3) c.boost = Math.min(3, c.boost + dt / stat.boost);
  c.sinceLift = (c.sinceLift || 0) + dt;
  const ix = clamp(inp.x, -1, 1), iy = clamp(inp.y, -1, 1), flat = c.cell <= 0;
  const load = W.rider?.trait === 'heavy' ? .78 : 1, pow = stat.thrust * load * (flat ? .5 : 1);
  c.ax = ix; c.ay = iy; if (Math.abs(ix) > .2) c.face = Math.sign(ix);
  if (inp.pulse && c.pulse <= 0) firePulse(W);
  let near = 999;
  for (const s of W.stops) if (Math.abs(c.x - s.x) < s.w / 2 + 30 && s.y - c.y > -5) near = Math.min(near, s.y - c.y - FEET);
  c.feet += ((near < 170 ? 1 : 0) - c.feet) * dt * 7;

  if (c.pad) {                                                      // parked
    const s = c.pad; c.vx *= Math.exp(-dt * (s.ice ? .9 : 9)); c.x += (c.vx + s.vx) * dt; c.y = s.y - FEET; c.vy = 0; c.tilt *= Math.exp(-dt * 10);
    if (s.charge && (c.cell < stat.cell || c.hull < stat.hull)) {
      c.cell = Math.min(stat.cell, c.cell + 34 * dt); c.hull = Math.min(stat.hull, c.hull + 13 * dt); W.charging = true;
    } else W.charging = false;
    if (Math.abs(c.x - s.x) > s.w / 2 + 6) { c.vx += s.vx; c.pad = null; }
    else if (iy < -.25 || (inp.boost && iy < 0)) { c.pad = null; c.vy = s.vy - 60; c.vx += s.vx; c.y -= 2; c.sinceLift = 0; emit(W, 'lift', { x: c.x, y: s.y }); }
  } else {
    W.charging = false;
    let ax = ix * 330 * pow, ay = iy * (iy < 0 ? 430 : 260) * pow + L.g;
    c.cell = Math.max(0, c.cell - (Math.abs(ix) * .55 + (iy < 0 ? -iy : iy * .4) * .95) * dt);
    if (inp.boost && c.boost >= 1) {
      let bx = ix, by = iy; const n = Math.hypot(bx, by); if (n < .2) { bx = c.face; by = 0; } else { bx /= n; by /= n; }
      c.boost--; c.vx = c.vx * .45 + bx * 430; c.vy = c.vy * .45 + by * 400; emit(W, 'boost', { x: c.x, y: c.y, bx, by });
      if (W.rider?.trait === 'sleeper') upset(W, 9);
      if (W.rider?.trait === 'thrill') delight(W, 5);
    }
    const f = field(W, c.x, c.y); ax += f[0]; ay += f[1];
    for (const s of W.stops) if (!L.g && Math.abs(c.x - s.x) < s.w / 2 && s.y - c.y > 0 && s.y - c.y < 130 && iy >= 0) ay += 90;   // magnetic pads in orbit
    c.vx += ax * dt; c.vy += ay * dt;
    const dr = Math.exp(-L.drag * dt * (1 + Math.hypot(c.vx, c.vy) / 700)); c.vx *= dr; c.vy *= dr;
    const py = c.y; c.x += c.vx * dt; c.y += c.vy * dt;
    c.tilt += (clamp(ix * .26 + c.vx * .0004, -.45, .45) - c.tilt) * dt * 7;
    if (!tryLand(W, py)) collide(W);
    edges(W);
    if (W.hole) { const d = Math.hypot(c.x - W.hole.x, c.y - W.hole.y); if (d < W.hole.r + 12) { c.hull = 0; wreck(W, 'hole'); return; } }
    for (const p of W.portals) for (const [A, B] of [[p.a, p.b], [p.b, p.a]]) if (!c.warp && Math.hypot(c.x - A[0], c.y - A[1]) < 42) { emit(W, 'warp', { x: A[0], y: A[1], x2: B[0], y2: B[1], col: p.col }); c.x = B[0]; c.y = B[1]; c.warp = 1.4; }
  }
  for (const m of W.motes) if (!m.got && Math.hypot(m.x - c.x, m.y - c.y) < 46) { m.got = true; W.cash += 15; c.boost = Math.min(3, c.boost + 1); emit(W, 'mote', { x: m.x, y: m.y, all: W.motes.every(q => q.got) }); }
  riders(W, dt);
}
function field(W, x, y) {
  let fx = 0, fy = 0;
  for (const w of W.winds) if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) { const k = windK(W, w); fx += w.fx * k; fy += w.fy * k; }
  for (const v of W.vents) if (v.k > 0 && Math.abs(x - v.x) < v.w / 2 && y < v.y && y > v.y - v.h) fy -= 620 * v.k * (1 - .5 * (v.y - y) / v.h);
  for (const g of W.wells) { const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy), R = g.r * 2.7; if (d < R) { const a = g.a * (1 - smooth(g.r, R, d)); fx += dx / d * a; fy += dy / d * a; } }
  if (W.hole) { const dx = W.hole.x - x, dy = W.hole.y - y, d = Math.hypot(dx, dy) || 1, a = Math.min(600, W.hole.m / (d * d)); fx += dx / d * a; fy += dy / d * a; }
  return [fx, fy];
}
const windK = (W, w) => w.per ? Math.max(0, Math.sin(W.t * W.hz * TAU / w.per)) ** 1.5 * W.hz : 1;

function tryLand(W, py) {
  const c = W.cab;
  for (const s of W.stops) {
    const rel = c.vy - s.vy;
    if (Math.abs(c.x - s.x) > s.w / 2 - 4 || rel < 0 || c.y + FEET < s.y || py + FEET > s.y + 10) continue;
    const v = Math.max(rel, Math.abs(c.vx - s.vx) * .55) / W.stat.damp;
    c.y = s.y - FEET;
    if (v > 215) { c.vy = s.vy - rel * .35; hurt(W, (v - 150) * .22, c.x, s.y, 'landing'); emit(W, 'thud', { x: c.x, y: s.y }); return true; }
    c.pad = s; c.vx -= s.vx; if (!s.ice) c.vx *= .4; c.vy = 0;
    const q = v < 75 ? 2 : v < 135 ? 1 : 0;
    if (c.sinceLift > 1.5) {                                        // hopping on the spot earns nothing
      if (q === 2) { W.glow = Math.min(10, W.glow + 1); W.feather++; W.bestGlow = Math.max(W.bestGlow, W.glow); }
      if (q === 0) { W.glow = Math.max(0, W.glow - 1); if (W.rider) upset(W, 5); }
    }
    emit(W, 'land', { q, x: c.x, y: s.y, s, fresh: c.sinceLift > 1.5 });
    return true;
  }
  return false;
}
function collide(W) {
  const c = W.cab;
  for (let pass = 0; pass < 2; pass++) for (const list of [W.solids, W.dyn, W.stops]) for (const s of list) for (const [ox, oy, r] of BODY) {
    const h = circlePoly(s, c.x + ox, c.y + oy, r); if (!h) continue;
    c.x += h.nx * h.depth; c.y += h.ny * h.depth;
    let sx = s.vx || 0, sy = s.vy || 0;
    if (s.om) { sx = -s.om * (h.cy - s.d.y); sy = s.om * (h.cx - s.d.x); }
    const vn = (c.vx - sx) * h.nx + (c.vy - sy) * h.ny;
    if (vn < 0) {
      c.vx -= h.nx * vn * 1.42; c.vy -= h.ny * vn * 1.42; const imp = -vn;
      if (imp > 85) hurt(W, (imp - 70) * .16, h.cx, h.cy, 'bump'); else if (imp > 25) emit(W, 'scrape', { x: h.cx, y: h.cy });
    }
  }
}
function edges(W) {
  const c = W.cab, L = W.L;
  if (c.x < 36) { c.x = 36; c.vx = Math.abs(c.vx) * .4; } if (c.x > L.W - 36) { c.x = L.W - 36; c.vx = -Math.abs(c.vx) * .4; }
  if (c.y < 40) { c.y = 40; c.vy = Math.abs(c.vy) * .3; } if (c.y > L.H - 30) { c.y = L.H - 30; c.vy = -Math.abs(c.vy) * .4; }
  if (L.liquid && c.y + 14 > L.liquid.y) { c.y = L.liquid.y - 14; c.vy = -Math.max(150, Math.abs(c.vy) * .5); emit(W, 'splash', { x: c.x, y: L.liquid.y }); hurt(W, 10, c.x, L.liquid.y, 'water'); }
}
function firePulse(W) {
  const c = W.cab, R = W.stat.pulseR; c.pulse = W.stat.pulseCd; emit(W, 'pulse', { x: c.x, y: c.y, R });
  const push = (o, x, y, f) => { const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1; if (d < R + 40) { const k = f * (1.2 - d / (R + 40)); o.vx += dx / d * k; o.vy += dy / d * k; } };
  for (const m of W.movers) push(m, m.x, m.yy, 640);
  for (const o of W.rocks) push(o, o.x, o.y, 420);
  for (const o of W.jellies) push(o, o.x, o.y, 620);
  for (const o of W.shots) push(o, o.x, o.y, 900);
  if (W.rider?.trait === 'sleeper') upset(W, 9);
}
function upset(W, n) { const p = W.rider; p.tip = Math.max(0, p.tip - n); p.mood = 'ouch'; p.moodT = 1; emit(W, 'upset'); }
function delight(W, n) { const p = W.rider; p.tip = Math.min(p.base * 2.2, p.tip + n); p.max = Math.max(p.max, p.tip); p.mood = 'joy'; p.moodT = 1; }

function hazards(W, dt) {
  const { L, cab: c, r } = W, T = W.t * W.hz, live = !c.dead;
  const bump = (o, ox, oy, rad, dmg, why, mass = 1) => {            // moving round thing against the cab
    const dx = c.x - ox, dy = c.y - oy, d = Math.hypot(dx, dy) || 1, R = rad + 21, sp = Math.hypot(c.vx - (o.vx || 0), c.vy - (o.vy || 0));
    if (d < R && live) { const nx = dx / d, ny = dy / d; if (!c.pad) { c.x = ox + nx * R; c.y = oy + ny * R; const vn = (c.vx - (o.vx || 0)) * nx + (c.vy - (o.vy || 0)) * ny; if (vn < 0) { c.vx -= nx * vn * 1.4; c.vy -= ny * vn * 1.4; } c.vx += nx * 70; c.vy += ny * 70; } o.vx = (o.vx || 0) - nx * 130 / mass; o.vy = (o.vy || 0) - ny * 130 / mass; hurt(W, dmg, ox + nx * rad, oy + ny * rad, why); o.hot = 2; return true; }
    if (d < R + 42 && sp > 190 && !(o.hot > 0) && live && !c.pad) { o.hot = 3; emit(W, 'near', { x: c.x, y: c.y }); if (W.rider?.trait === 'thrill') delight(W, 8); }
    o.hot = Math.max(0, (o.hot || 0) - dt); return false;
  };
  for (const v of W.vents) { const p = mod(T + (v.ph || 0), v.per); v.k = p < v.on ? smooth(0, .35, p) * smooth(v.on, v.on - .5, p) : 0; v.warn = p > v.per - 1.2 ? 1 : 0; }
  for (const m of W.movers) bump(m, m.x, m.yy, m.r, m.kind === 'car' ? 16 : m.kind === 'orb' ? 15 : 9, m.kind);
  for (const o of W.rocks) {
    const g = field(W, o.x, o.y); o.vx += g[0] * .05 * dt; o.vy += g[1] * .05 * dt;
    const s = Math.hypot(o.vx, o.vy), lim = L.rocks.v * W.hz; if (s > lim) { const k = 1 - dt * .5; o.vx *= k; o.vy *= k; }
    o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt;
    if (o.x < o.r && o.vx < 0 || o.x > L.W - o.r && o.vx > 0) o.vx *= -1; if (o.y < o.r && o.vy < 0 || o.y > L.H - o.r && o.vy > 0) o.vy *= -1;
    for (const q of W.solids) { const h = circlePoly(q, o.x, o.y, o.r); if (h) { o.x += h.nx * h.depth; o.y += h.ny * h.depth; const vn = o.vx * h.nx + o.vy * h.ny; if (vn < 0) { o.vx -= 2 * vn * h.nx; o.vy -= 2 * vn * h.ny; } } }
    bump(o, o.x, o.y, o.r, 8 + o.r * .25, 'rock', o.r / 22);
  }
  for (const j of W.jellies) {
    const dx = c.x - j.x, dy = c.y - j.y, d = Math.hypot(dx, dy) || 1, hunt = live && !c.pad && d < 330;
    const tx = hunt ? c.x : j.hx + Math.sin(T * .3 + j.ph) * 110, ty = hunt ? c.y : j.hy + Math.cos(T * .4 + j.ph) * 90, e = Math.hypot(tx - j.x, ty - j.y) || 1, a = (hunt ? 62 : 32) * W.hz;
    j.vx += ((tx - j.x) / e * a - j.vx) * dt * .9; j.vy += ((ty - j.y) / e * a - j.vy) * dt * .9; j.x += j.vx * dt; j.y += j.vy * dt;
    if (bump(j, j.x, j.y, j.r, 13, 'jelly')) c.cell = Math.max(0, c.cell - 8);
  }
  for (const i of W.ice) {
    i.t += dt;
    if (i.st === 'hang' && live && Math.abs(c.x - i.x) < 80 && c.y > i.y && c.y < i.y + 620 && !c.pad) { i.st = 'shake'; i.t = 0; emit(W, 'crack', { x: i.x, y: i.y }); }
    else if (i.st === 'shake' && i.t > .75) { i.st = 'gone'; i.t = 0; W.shots.push({ kind: 'icicle', x: i.x, y: i.y + 26, vx: 0, vy: 60, r: 14, life: 6 }); }
    else if (i.st === 'gone' && i.t > 6) { i.st = 'hang'; i.t = 0; }
  }
  if (L.shower && (W.nextShot -= dt * W.hz) <= 0) {
    const s = L.shower, side = s.kind === 'shard'; W.nextShot = s.per * (.6 + r() * .8);
    const x = side ? Math.min(L.W + 60, c.x + 1100) : c.x + (r() - .3) * 1500, y = side ? r() * L.H : -60;
    W.shots.push({ kind: s.kind, x, y, vx: s.vx * (.8 + r() * .5), vy: s.vy * (side ? r() * 2 - 1 : .8 + r() * .4), r: side ? 11 + r() * 9 : 13 + r() * 10, life: 9, rot: r() * 6 });
  }
  W.shots = W.shots.filter(o => {
    if (o.kind === 'icicle') o.vy += 620 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
    let dead = o.life <= 0 || o.y > L.H + 80 || o.x < -120;
    if (!dead && W.solids.some(s => circlePoly(s, o.x, o.y, o.r * .6))) { dead = true; emit(W, 'shatter', { x: o.x, y: o.y, kind: o.kind }); }
    if (!dead && bump(o, o.x, o.y, o.r, o.kind === 'icicle' ? 20 : o.kind === 'meteor' ? 17 : 11, o.kind)) { dead = true; emit(W, 'shatter', { x: o.x, y: o.y, kind: o.kind }); }
    return !dead;
  });
  for (const g of W.gates) {
    const p = mod(T, g.per); g.live = p < g.on; g.warn = p > g.per - .8 ? 1 : 0;
    if (g.live && live && Math.abs(c.x - g.x0) < 27 && c.y > g.y0 && c.y < g.y1 && c.inv <= 0) { c.vx = (c.x < g.x0 ? -1 : 1) * 230; hurt(W, 15, g.x0, c.y, 'gate'); }
  }
  if (L.bolt) {
    if ((W.nextBolt -= dt * W.hz) <= 0) {
      W.nextBolt = L.bolt.per * (.7 + r() * .6); const x = clamp(c.x + c.vx * .8 + (r() - .5) * 380, 60, L.W - 60); let t = 1;
      for (const s of W.solids) t = Math.min(t, segPoly(s, x, -20, x, L.H)); W.bolts.push({ x, y: lerp(-20, L.H, t), t: 0, hit: false }); emit(W, 'charge', { x });
    }
    for (const b of W.bolts) { b.t += dt; if (!b.hit && b.t > 1.3) { b.hit = true; emit(W, 'bolt', { x: b.x, y: b.y }); if (live && Math.abs(c.x - b.x) < 46 && c.y < b.y + 5) hurt(W, 28, c.x, c.y, 'lightning'); } }
    W.bolts = W.bolts.filter(b => b.t < 1.7);
  }
  if (L.flare) {
    const f = L.flare, p = mod(T, f.per), a = f.per - f.warn - f.dur, was = W.flare, wasW = W.flareWarn;
    W.flareWarn = p > a && p < a + f.warn ? (p - a) / f.warn : 0; W.flare = p >= a + f.warn ? Math.sin((p - a - f.warn) / f.dur * Math.PI) ** .5 : 0;
    if (W.flareWarn && !wasW) emit(W, 'siren'); if (W.flare && !was) emit(W, 'flare');
    if (W.flareWarn || W.flare) { W.shadowed = !!c.pad; if (!W.shadowed) for (const s of [...W.solids, ...W.dyn]) if (segPoly(s, c.x, c.y, c.x + f.dx * 2600, c.y + f.dy * 2600) < .35) { W.shadowed = true; break; } }
    if (W.flare > .3 && !W.shadowed && live) { c.hull -= 24 * dt * W.flare; if (c.hull <= 0) wreck(W, 'flare'); }
  }
}
function riders(W, dt) {
  const { L, cab: c } = W, maxWait = W.li === 0 ? 1 : 2;
  const settled = c.pad && Math.abs(c.vx) < 25;
  if ((W.nextCall -= dt) <= 0 && W.waiting.length < maxWait && W.done + W.waiting.length + (W.rider ? 1 : 0) < L.quota) { callRider(W); W.nextCall = 3.5; }
  for (const p of [...W.waiting]) {
    p.patience -= dt / 95 * (W.rider ? .55 : 1); p.walk = 0;
    if (settled && c.pad === p.s && !W.rider) {
      const gap = c.x - p.s.x - p.off; p.walk = Math.sign(gap); p.off += p.walk * Math.min(95 * dt, Math.abs(gap));
      if (Math.abs(gap) < 20) { W.waiting.splice(W.waiting.indexOf(p), 1); W.rider = p; emit(W, 'board', { p }); continue; }
    } else { const home = p.side * (p.s.w / 2 - 26); if (Math.abs(home - p.off) > 3) { p.walk = Math.sign(home - p.off); p.off += p.walk * 60 * dt; } }
    if (p.patience <= 0) { W.waiting.splice(W.waiting.indexOf(p), 1); lose(W, p); }
  }
  const p = W.rider;
  if (p) {
    p.moodT = Math.max(0, p.moodT - dt); const T = TRAITS[p.trait], sp = Math.hypot(c.vx, c.vy);
    const slow = W.hole ? 1 - .75 * smooth(700, 260, Math.hypot(c.x - W.hole.x, c.y - W.hole.y)) : 1; W.slow = slow;
    p.tip = Math.max(0, p.tip - p.max * .0125 * T.decay * slow * dt);
    if (p.trait === 'thrill' && sp > 300) p.tip = Math.min(p.base * 2.2, p.tip + 5 * dt), p.max = Math.max(p.max, p.tip);
    if (settled && c.pad === p.to) {
      const mult = 1 + W.glow * .1, pay = Math.round((p.base + p.tip) * mult * (W.flip ? 1.5 : 1));
      W.cash += pay; W.done++; W.rider = null; emit(W, 'paid', { p, pay, tip: Math.round(p.tip), base: p.base, mult, x: c.x, y: c.y });
      W.leaving.push({ ...p, s: p.to, off: c.x - p.to.x, t: 0, side: c.x > p.to.x ? 1 : -1 });
      W.nextCall = Math.min(W.nextCall, 1.2);
      if (W.done >= L.quota) { W.over = 'won'; emit(W, 'over'); }
    }
  }
  for (const q of W.leaving) { q.t += dt; q.walk = q.side; q.off = clamp(q.off + q.side * 70 * dt, -q.s.w / 2 + 14, q.s.w / 2 - 14); }
  W.leaving = W.leaving.filter(q => q.t < 1.8);
}
function starsFor(W) { return W.over === 'won' ? [true, W.cash >= W.target, W.motes.every(m => m.got)] : [false, false, false]; }

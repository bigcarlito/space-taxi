// Flies every shift with a path-following bot, on both sides of the clock. Run: node tests/sim.test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['util', 'levels', 'game'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const G = vm.runInNewContext(src + '\n;({LEVELS,newWorld,stepWorld,circlePoly,field,starsFor,FEET})', { Math, Date, console });
const C = 20; let bad = 0; const fail = m => { bad++; console.log('  FAIL ' + m); };

function grid(W) {
  const avoid = (x, y) => (W.L.rotors || []).some(o => !o.arc && Math.hypot(x - o.x, y - o.y) < o.len + 45) || (W.L.blocks || []).some(b => Math.abs(x - b.x) < b.ax + b.w / 2 + 45 && Math.abs(y - b.y) < b.ay + b.h / 2 + 45);
  const nx = Math.ceil(W.L.W / C), ny = Math.ceil(W.L.H / C), g = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * C + C / 2, y = j * C + C / 2;
    const near = r => [...W.solids, ...W.stops.filter(s => !s.per)].some(s => G.circlePoly(s, x, y, r));
    g[j * nx + i] = x < 45 || x > W.L.W - 45 || y < 50 || y > W.L.H - 40 || (W.L.liquid && y > W.L.liquid.y - 50) || near(34) || (W.hole && Math.hypot(x - W.hole.x, y - W.hole.y) < 330) || avoid(x, y) ? 1 : near(75) ? 2 : 0;
  }
  return { nx, ny, g };
}
function route(M, x0, y0, x1, y1) {            // Dijkstra-lite: buckets, hugging walls costs extra
  const { nx, ny, g } = M, id = (x, y) => Math.min(ny - 1, Math.max(0, y / C | 0)) * nx + Math.min(nx - 1, Math.max(0, x / C | 0));
  const free = k => { if (g[k] !== 1) return k; for (let r = 1; r < 5; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (g[k + b * nx + a] !== 1 && g[k + b * nx + a] !== undefined) return k + b * nx + a; return k; };
  const s = free(id(x0, y0)), e = free(id(x1, y1)), dist = new Float64Array(nx * ny).fill(1e9), prev = new Int32Array(nx * ny).fill(-1), q = [[s]]; dist[s] = 0;
  for (let d = 0; d < q.length; d++) for (const k of q[d] || []) {
    if (dist[k] !== d) continue; if (k === e) { const out = []; for (let c = k; c !== -1; c = prev[c]) out.unshift([(c % nx) * C + C / 2, (c / nx | 0) * C + C / 2]); return out; }
    for (const [a, b, w] of [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]]) {
      const i = k % nx + a, j = (k / nx | 0) + b, n = j * nx + i; if (i < 0 || j < 0 || i >= nx || j >= ny || g[n] === 1) continue;
      const nd = d + w * (g[n] === 2 ? 3 : 1); if (nd < dist[n]) { dist[n] = nd; prev[n] = k; (q[nd] ||= []).push(n); }
    }
  }
  return null;
}
function fly(li, flip, seed) {
  const W = G.newWorld(li, {}, flip, seed), M = grid(W), dt = 1 / 120, c = W.cab; let path = null, goal = null, tick = 0, why = {};
  while (!W.over && W.t < 1500) {
    let want = W.rider ? W.rider.to : W.waiting[0]?.s; const needs = c.cell < 30 || c.hull < 55 && !W.rider;
    if (needs || (W.charging && (c.cell < W.stat.cell - 5 || c.hull < W.stat.hull - 5))) want = W.stops.find(s => s.charge);
    const inp = { x: 0, y: 0, boost: false, pulse: false };
    if (want && c.pad !== want && !c.dead) {
      if (goal !== want || tick % 60 === 0) { goal = want; path = route(M, c.x, c.y, want.x, want.y - 70); }
      if (path) {
        const over = Math.abs(c.x - want.x) < want.w * .3 && want.y - c.y < 170 && want.y - c.y > 0;
        let k = 0, bd = 1e9; path.forEach((p, i) => { const d = Math.hypot(p[0] - c.x, p[1] - c.y); if (d < bd) { bd = d; k = i; } });
        const left = path.length - k, tgt = over ? [want.x, want.y] : path[Math.min(path.length - 1, k + 4)];
        const dx = tgt[0] - c.x, dy = tgt[1] - c.y, d = Math.hypot(dx, dy) || 1, sp = over ? 0 : Math.min(190, 50 + left * 8);
        const vx = over ? dx * 1.5 + want.vx : dx / d * sp, vy = over ? 45 + want.vy : dy / d * sp, f = G.field(W, c.x, c.y);
        inp.x = (vx - c.vx) * 4 / 330 - f[0] / 330; const ay = (vy - c.vy) * 4 - W.L.g - f[1]; inp.y = ay < 0 ? ay / 430 : ay / 260;
        if (c.pad) inp.y = -1;
      }
      const threat = [...W.movers.map(m => [m.x, m.yy]), ...W.rocks.map(o => [o.x, o.y]), ...W.shots.map(o => [o.x, o.y]), ...W.jellies.map(o => [o.x, o.y])].some(p => Math.hypot(p[0] - c.x, p[1] - c.y) < 130);
      if (threat) inp.pulse = true;
    }
    G.stepWorld(W, inp, dt); tick++;
    for (const e of W.ev) { if (e.t === 'wreck') why[e.why] = (why[e.why] || 0) + 1; } W.ev.length = 0;
    if (![c.x, c.y, c.vx, c.vy, W.cash].every(Number.isFinite)) { fail('non-finite state'); break; }
  }
  return { W, why };
}
function check(li) {
  const L = G.LEVELS[li]; console.log(`${li + 1}. ${L.name}`);
  const W = G.newWorld(li, {}, false, 1), M = grid(W), s = W.stops[L.start];
  for (const q of W.stops) {
    if (!route(M, s.x, s.y - 60, q.x, q.y - 60)) fail('no way to ' + q.n);
    if (!q.per) for (let x = q.x - q.w / 2 + 10; x <= q.x + q.w / 2 - 10; x += 10) if (W.solids.some(o => G.circlePoly(o, x, q.y - 26, 22))) { fail('pad blocked: ' + q.n); break; }
  }
  for (const m of W.motes) if (W.solids.some(o => G.circlePoly(o, m.x, m.y, 30)) || !route(M, s.x, s.y - 60, m.x, m.y)) fail('mote unreachable at ' + [m.x, m.y]);
  let won = 0; const N = 4, log = [];
  for (let i = 0; i < N; i++) { const { W: w, why } = fly(li, i === N - 1, 100 + i); if (w.over === 'won') won++; log.push(`${w.over || 'timeout'} ${w.t | 0}s $${w.cash}/${w.target} lost${w.lost} ${JSON.stringify(why)}`); }
  console.log('  ' + log.join('\n  ')); if (!won) fail('bot never finished this shift');
}
// Each shift runs in its own process, as many at once as there are cores.
if (process.argv[2]) { check(+process.argv[2]); process.exit(bad ? 1 : 0); }
const { execFile } = require('child_process'), queue = G.LEVELS.map((_, i) => i), out = [];
const next = () => new Promise(done => { const i = queue.shift(); if (i === undefined) return done(); execFile(process.execPath, [__filename, String(i)], (err, so, se) => { out[i] = so + se; if (err) bad++; done(next()); }); });
Promise.all(Array.from({ length: Math.min(10, require('os').cpus().length) }, next)).then(() => {
  console.log(out.join(''));
  console.log(bad ? `${bad} shift(s) with problems` : 'All shifts completable.'); process.exit(bad ? 1 : 0);
});

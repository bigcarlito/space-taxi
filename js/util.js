// Shared maths + geometry. No DOM here: the simulation also runs in Node for the tests.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];

function boundsOf(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1 };
}
function inPoly(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
// Circle against polygon: null, or push-out normal, depth and contact point.
function circlePoly(s, x, y, r) {
  const b = s.b;
  if (x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1) return null;
  let best = 1e18, cx = 0, cy = 0;
  const p = s.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[j][0], ay = p[j][1], ex = p[i][0] - ax, ey = p[i][1] - ay;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const qx = ax + ex * t, qy = ay + ey * t, d = (x - qx) ** 2 + (y - qy) ** 2;
    if (d < best) { best = d; cx = qx; cy = qy; }
  }
  const d = Math.sqrt(best) || 1e-4, ins = inPoly(p, x, y);
  if (!ins && d >= r) return null;
  const k = ins ? -1 : 1;
  return { nx: k * (x - cx) / d, ny: k * (y - cy) / d, depth: ins ? r + d : r - d, cx, cy };
}
// First hit of a segment with a polygon, as a fraction 0..1, or 2 for a miss.
function segPoly(s, ax, ay, bx, by) {
  let best = 2; const p = s.pts, dx = bx - ax, dy = by - ay;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ex = p[i][0] - p[j][0], ey = p[i][1] - p[j][1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const qx = p[j][0] - ax, qy = p[j][1] - ay, t = (qx * ey - qy * ex) / den, u = (qx * dy - qy * dx) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}

// Opens the real page, checks for errors and photographs shifts. Usage: node tests/shots.js outDir title|0..9|0f..9f|phone ...
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [out, ...jobs] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); let bad = 0;
  await Promise.all(jobs.map(async j => {
    const phone = j.startsWith('phone'), p = await b.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1200, height: 675 }, hasTouch: phone });
    p.on('pageerror', e => { bad++; console.log(j, 'ERROR', e.message); }); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) { bad++; console.log(j, m.text()); } });
    if (j === 'flat') await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return k === 'webgl2' ? null : g.call(this, k, o); }; });
    await p.goto('file://' + path.resolve(__dirname, '../index.html'));
    if (/^\d/.test(j) || phone || j === 'flat') await p.evaluate(([i, f, ph]) => { if (ph) document.body.classList.add('touch'); farelight.launch(i, f); const W = farelight.world; W.prog = .5; W.cab.pad = null; W.cab.y -= 130; W.cab.x += 90; W.cab.inv = 0; farelight.keys.add('KeyW'); W.L.g ||= 0; }, [parseInt(j.replace('phone', '')) || 0, j.endsWith('f'), phone]);
    else if (j === 'ride' || j === 'done') {                       // board, deliver and finish through the real rules
      const ok = await p.evaluate(async done => { const F = farelight, nap = f => new Promise((r, n) => { let k = 0; const h = setInterval(() => { if (f()) { clearInterval(h); r(); } else if (++k > 400) { clearInterval(h); n(new Error('stuck')); } }, 25); });
        F.launch(1, false); const W = F.world, park = s => Object.assign(W.cab, { pad: s, x: s.x, vx: 0, inv: 9 }); if (done) W.done = 4; await nap(() => W.waiting.length); park(W.waiting[0].s); await nap(() => W.rider); const p = W.rider; if (!done) { W.cab.pad = null; W.cab.y -= 150; F.keys.add('KeyW'); return true; } W.motes.forEach(m => m.got = true); park(p.to); await nap(() => F.mode === 'done'); return W.done === 5 && W.cash > 0 && F.save.stars[1][0] && F.save.bank === W.cash; }, j === 'done');
      if (!ok) { bad++; console.log('ride flow failed'); } }
    else if (j !== 'title') await p.evaluate(m => { farelight.save.open = 10; document.getElementById(m === 'shop' ? 'toShop' : 'toMap').click(); }, j);
    await p.waitForTimeout(3500); await p.screenshot({ path: path.join(out, j + '.png') }); await p.close();
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})();

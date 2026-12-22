// node tools/shot.mjs outprefix WxH "query" [name "query" ...] : serve dist/ under a strict policy, open it in headless Chromium and take pictures of the canvas
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist'), [out, wh, ...jobs] = process.argv.slice(2), [w, h] = wh.split('x').map(Number);
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', json: 'application/json', bin: 'application/octet-stream', txt: 'text/plain' };
const srv = http.createServer((q, r) => { const f = path.join(dist, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] || 'application/octet-stream', 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'" }); fs.createReadStream(f).pipe(r); }).listen(0);
await new Promise((ok) => srv.on('listening', ok)); const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (let i = 0; i < jobs.length; i += 2) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), t0 = Date.now(); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|ReadPixels/.test(m.text())) { bad++; console.log('console', m.type(), m.text().slice(0, 1500)); } }); p.on('pageerror', (e) => { bad++;  console.log('pageerror', e.message.slice(0, 1500)); }); p.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) { bad++; console.log('EXTERNAL', r.url()); } }); p.on('requestfailed', (r) => { bad++; console.log('failed', r.url()); });
  await p.goto(base + '?' + jobs[i + 1]); const full = !/lod=0/.test(jobs[i + 1]);
  try { await p.waitForFunction((f) => { const d = document.documentElement.dataset; return d.ready && d.still && d.full || !document.querySelector('#note').hidden; }, full, { timeout: 400000, polling: 500 }); await p.waitForTimeout(300); await p.waitForFunction(() => document.documentElement.dataset.still === '1' || !document.querySelector('#note').hidden, null, { timeout: 300000 }); } catch (e) { bad++; console.log('timeout', e.message.split('\n')[0]); }
  const d = await p.evaluate(() => [window.__shot, window.__ms]).catch(() => []);
  if (d[0]) fs.writeFileSync(`${out}${jobs[i]}.png`, Buffer.from(d[0].split(',')[1], 'base64')); console.log(jobs[i], ((Date.now() - t0) / 1000).toFixed(1) + ' s, drawing', Math.round(d[1]), 'ms'); await p.close();
}
console.log('problems', bad); await b.close(); srv.close();

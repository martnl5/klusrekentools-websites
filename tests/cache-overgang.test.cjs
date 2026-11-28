'use strict';
// Overgang van een oude browsercache (basis 25-11, gelijk aan live) naar de kandidaat, daarna offline.
// Draaien: node --test tests/cache-overgang.test.cjs
// De oude basis (update-25-11-2026-applinks) staat niet in de repo. Zet KRT_OLD_ROOT op de map met
// Nederland/, Belgie/ en Duitsland/ om deze test te draaien; zonder die map wordt hij overgeslagen.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const K = path.join(__dirname, '..');
const ROOT = process.env.KRT_OLD_ROOT ? path.resolve(process.env.KRT_OLD_ROOT) : path.resolve(K, '..');
// Playwright uit fr/node_modules (repo, CI), anders uit de lokale map Website/France.
const PW = [path.join(K, 'fr', 'node_modules/playwright-core'), path.join(K, '..', 'France', 'node_modules/playwright-core')].find((p) => fs.existsSync(p)) || 'playwright-core';
const { chromium } = require(PW);
function chromePath() { const c = [process.env.CHROME_PATH, process.env.KRT_CHROME, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean); return c.find((p) => fs.existsSync(p)) || undefined; }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const SITES = {
  nl: { old: path.join(ROOT, 'Nederland/update-25-11-2026-applinks/public_html'), neu: path.join(K, 'nl/public_html'), cache: 'klusrekentools-v2026-11-28-rc-3', first: '/beton-berekenen/', offline: '/verf-berekenen/', field: '#oppervlakte', out: '#totalLiters', expect: /^8,8\sL$/ },
  be: { old: path.join(ROOT, 'Belgie/update-25-11-2026-applinks/public_html'), neu: path.join(K, 'be/public_html'), cache: 'klusrekentools-be-v2026-11-28-rc-3', first: '/beton-berekenen/', offline: '/verf-berekenen/', field: '#oppervlakte', out: '#totalLiters', expect: /^8,8\sL$/ },
  de: { old: path.join(ROOT, 'Duitsland/update-25-11-2026-applinks/public_html'), neu: path.join(K, 'de/public_html'), cache: 'heimwerkrechner-de-v2026-11-28-rc-3', entry: '/app/', first: '/tapete-berechnen/', offline: '/wandfarbe-berechnen/', field: '#oppervlakte', out: '#totalLiters', expect: /^8,8\sL$/ },
};

function serve(state) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(state.root, p);
    if (!file.startsWith(state.root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('404'); return; }
    // Zelfde cachebeleid als .htaccess: statische assets 30 dagen, HTML en serviceworker altijd hervalideren.
    const ext = path.extname(file);
    const longLived = ['.css', '.js', '.jpg', '.png', '.svg', '.webp', '.woff2'].includes(ext) && !p.endsWith('/service-worker.js');
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': longLived ? 'public, max-age=2592000' : 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

for (const [market, s] of Object.entries(SITES)) {
  test(market + ': oude cache → nieuwe versie → offline calculator', { skip: !fs.existsSync(s.old) && 'oude basis ontbreekt' }, async () => {
    const state = { root: s.old };
    const server = await serve(state);
    const base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
      const page = await ctx.newPage();
      const swReady = () => page.evaluate(async () => { const reg = await navigator.serviceWorker.ready; return Boolean(reg.active); });
      const cacheNames = () => page.evaluate(() => caches.keys());
      // 1. Oude site bezoeken: serviceworker en HTTP-cache vullen
      // DE richt de offline-opslag pas in via /app/ (§ 25 TDDDG); NL en BE bij elk bezoek.
      await page.goto(base + (s.entry || '/'), { waitUntil: 'load' });
      assert.ok(await swReady());
      await page.goto(base + s.first, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const oldCaches = await cacheNames();
      assert.ok(oldCaches.length >= 1 && !oldCaches.includes(s.cache), 'oude cache aanwezig: ' + oldCaches.join(','));
      const oldUx = await page.evaluate(() => Boolean(document.querySelector('script[src*="ux-laag.js"]')));
      // 2. Publicatie: zelfde origin, nieuwe bestanden
      state.root = s.neu;
      await page.goto(base + s.first, { waitUntil: 'load' });
      await page.waitForFunction((name) => caches.keys().then((k) => k.includes(name)), s.cache, { timeout: 30000 });
      await page.waitForTimeout(1500);
      await page.reload({ waitUntil: 'load' });
      const after = await cacheNames();
      assert.deepEqual(after, [s.cache], 'alleen de nieuwe cache blijft over');
      const srcs = await page.evaluate(() => Array.from(document.querySelectorAll('script[src^="/"],link[rel="stylesheet"][href^="/"]')).map((e) => e.getAttribute('src') || e.getAttribute('href')));
      assert.ok(srcs.length > 5 && srcs.every((u) => u.endsWith('?v=20261128-rc-3') || u === '/assets/js/tapeten-calculator.js?v=20261128-tapete-1'), 'alle verwijzingen op de nieuwe versie');
      const fresh = await page.evaluate(async () => {
        const ux = await (await fetch('/assets/js/ux-laag.js?v=20261128-rc-3')).text();
        const an = await (await fetch('/assets/js/analytics.js?v=20261128-rc-3')).text();
        return { ux: ux.includes('revealAdvancedErrors'), analytics: an.includes('calculator_result') };
      });
      assert.deepEqual(fresh, { ux: true, analytics: true }, 'nieuwe scripts, niet de oude uit de cache');
      const precached = await page.evaluate(async (name) => (await (await caches.open(name)).keys()).length, s.cache);
      assert.ok(precached >= 60, 'precache gevuld: ' + precached);
      // 3. Offline een nog niet bezochte calculator openen en rekenen
      await ctx.setOffline(true);
      await page.goto(base + s.offline, { waitUntil: 'load' });
      await page.fill(s.field, '40');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      assert.match((await page.locator(s.out).innerText()).trim(), s.expect, 'offline berekening werkt');
      assert.ok(await page.locator('.krt-materials').isVisible(), 'materialenlijst offline zichtbaar');
      console.log(`# ${market}: oud=${oldCaches.join(',')} (ux-laag op oude pagina: ${oldUx}) → nieuw=${after.join(',')} (${precached} items)`);
      await ctx.close();
    } finally { await browser.close(); server.close(); }
  });
}

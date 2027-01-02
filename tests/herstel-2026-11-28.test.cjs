'use strict';
// Gerichte regressies voor het herstel van 28-11-2026 (review Fable).
// Draaien: node --test tests/herstel-2026-11-28.test.cjs
// Google Analytics wordt onderschept; er gaan geen events naar een meetaccount.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const K = path.join(__dirname, '..');
const FR = path.join(K, 'fr');
// Playwright uit fr/node_modules (repo, CI), anders uit de lokale map Website/France.
const PW = [path.join(K, 'fr', 'node_modules/playwright-core'), path.join(K, '..', 'France', 'node_modules/playwright-core')].find((p) => existsSync(p)) || 'playwright-core';
const { chromium } = require(PW);
const DIR = { nl: path.join(K, 'nl/public_html'), be: path.join(K, 'be/public_html'), de: path.join(K, 'de/public_html') };
const KEY = { nl: 'klusrekentools_consent_v1', be: 'klusrekentools_consent_v1', de: 'heimwerkrechner_consent_v1' };

function chromePath() { const c = [process.env.CHROME_PATH, process.env.KRT_CHROME, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean); return c.find((p) => existsSync(p)) || undefined; }
async function waitFor(url) { for (let i = 0; i < 80; i++) { try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 100)); } } throw new Error('server start failed'); }
async function withSite(market, fn) {
  const port = 21000 + Math.floor(Math.random() * 400);
  const proc = spawn(process.execPath, [path.join(FR, 'scripts/serve.mjs'), '--dir', DIR[market], '--port', String(port)], { stdio: 'ignore' });
  const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
  try { await waitFor('http://127.0.0.1:' + port + '/'); await fn(browser, 'http://127.0.0.1:' + port); }
  finally { await browser.close(); proc.kill(); }
}
async function open(browser, base, market, url, consent, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await page.addInitScript(([key, c]) => {
    window.__events = [];
    window.gtag = function () { window.__events.push(Array.from(arguments)); };
    try { if (c) localStorage.setItem(key, c); } catch (_) {}
  }, [KEY[market], consent]);
  await page.route('**/*', (r) => { const u = r.request().url(); if (!u.startsWith(base)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
  await page.goto(base + url, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  return { ctx, page, dialogs };
}
const names = (page) => page.evaluate(() => window.__events.filter((e) => e[0] === 'event').map((e) => e[1]));
const count = (list, name) => list.filter((x) => x === name).length;
const text = (page, sel) => page.locator(sel).innerText();

test('DE Tapete: Rollenmaße sichtbar, 1,06-m-Rolle, sichtbarer Fehler bei zu kurzer Rolle', async () => {
  await withSite('de', async (browser, base) => {
    for (const width of [390, 1280]) {
      const { ctx, page } = await open(browser, base, 'de', '/tapete-berechnen/', 'denied', width);
      assert.ok(await page.locator('#rollenbreiteM').isVisible(), 'Rollenbreite sichtbar in der einfachen Ansicht');
      assert.ok(await page.locator('#rollenlaengeM').isVisible(), 'Rollenlänge sichtbar in der einfachen Ansicht');
      assert.ok(!(await page.locator('#zugabeCm').isVisible()), 'Zugabe bleibt unter Verfeinern');
      assert.ok(!(await page.locator('#reserveRollen').isVisible()), 'Reserve bleibt unter Verfeinern');
      // 14 m ÷ 1,06 m = 13,2 → 14 Bahnen; 10,05 ÷ 2,60 = 3 je Rolle → 5 Rollen
      await page.fill('#rollenbreiteM', '1,06');
      await page.click('#tapetenForm button[type="submit"]');
      await page.waitForTimeout(300);
      assert.equal((await text(page, '#resRollen')).trim(), '5 Rollen');
      assert.equal((await text(page, '#resBahnen')).trim(), '14');
      // Wand höher als die Rolle: Meldung muss sichtbar sein, kein altes Ergebnis
      await page.fill('#raumhoeheM', '12');
      await page.click('#tapetenForm button[type="submit"]');
      await page.waitForTimeout(300);
      assert.ok(await page.locator('#rollenlaengeM-error').isVisible(), 'Fehlermeldung sichtbar');
      assert.match(await text(page, '#rollenlaengeM-error'), /kürzer als eine Bahn/);
      assert.ok(!(await page.locator('#resultPanel').isVisible()), 'kein altes Ergebnis');
      // Fehler in einem verborgenen Feld klappt die erweiterten Angaben auf
      await page.fill('#raumhoeheM', '2,5');
      await page.click('.krt-advanced-toggle');
      await page.fill('#zugabeCm', '90');
      await page.click('.krt-advanced-toggle');
      assert.ok(!(await page.locator('#zugabeCm').isVisible()));
      await page.click('#tapetenForm button[type="submit"]');
      await page.waitForTimeout(300);
      assert.ok(await page.locator('#zugabeCm-error').isVisible(), 'Fehler im Verfeinern-Feld wird sichtbar');
      await ctx.close();
    }
  });
});

test('DE Tapete: Funnel-Events mit ID tapete, Standardwerte zählen, kein Doppel-Event', async () => {
  await withSite('de', async (browser, base) => {
    const { ctx, page } = await open(browser, base, 'de', '/tapete-berechnen/', 'granted');
    assert.equal(count(await names(page), 'calculator_result'), 0, 'kein Ergebnis-Event beim Laden');
    await page.click('#tapetenForm button[type="submit"]');           // bewusste Berechnung mit Standardwerten
    await page.waitForTimeout(700);
    let n = await names(page);
    assert.equal(count(n, 'calculator_start'), 1);
    assert.equal(count(n, 'calculator_result'), 1, 'Standardwerte zählen genau einmal');
    await page.fill('#wandbreiteM', '16');                            // Änderung allein zählt nicht
    await page.waitForTimeout(500);
    assert.equal(count(await names(page), 'calculator_result'), 1);
    await page.click('#tapetenForm button[type="submit"]');
    await page.waitForTimeout(700);
    await page.click('.krt-advanced-toggle');
    await page.evaluate(() => document.querySelector('.krt-materials').scrollIntoView());
    await page.waitForTimeout(600);
    n = await names(page);
    assert.equal(count(n, 'calculator_result'), 2, 'ein Ergebnis je Berechnung');
    assert.equal(count(n, 'advanced_open'), 1);
    assert.equal(count(n, 'materials_view'), 1);
    const params = await page.evaluate(() => window.__events.filter((e) => e[0] === 'event' && e[1] === 'calculator_result').map((e) => e[2]));
    assert.equal(params[0].calculator_id, 'tapete');
    assert.equal(params[0].market, 'de');
    await ctx.close();
  });
});

for (const market of ['nl', 'be', 'de']) {
  const P = market === 'de' ? { verf: '/wandfarbe-berechnen/', beton: '/beton-berechnen/' } : { verf: '/verf-berekenen/', beton: '/beton-berekenen/' };
  test(market + ' verf en beton: Enter rekent, fouten inline, dikte in meters beschermd', async () => {
    await withSite(market, async (browser, base) => {
      for (const width of [390, 1280]) {
        let { ctx, page, dialogs } = await open(browser, base, market, P.verf, 'denied', width);
        await page.focus('#oppervlakte');
        await page.keyboard.press('Enter');                          // leeg → inline fout, geen alert
        await page.waitForTimeout(200);
        assert.ok(await page.locator('#calcInlineError').isVisible(), 'inline foutmelding verf');
        assert.equal(await page.getAttribute('#oppervlakte', 'aria-invalid'), 'true');
        await page.fill('#oppervlakte', '40');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        assert.match(await text(page, '#totalLiters'), /^8,8\sL$/, '40 m² × 2 lagen ÷ 10 m²/L × 1,10 = 8,8 L');
        assert.ok(!(await page.locator('#calcInlineError').isVisible()), 'fout verdwijnt na geldige invoer');
        assert.deepEqual(dialogs, [], 'geen browser-alert');
        await ctx.close();

        ({ ctx, page, dialogs } = await open(browser, base, market, P.beton, 'denied', width));
        await page.fill('#lengte', '5'); await page.fill('#breedte', '4'); await page.fill('#diepte', '10');
        await page.keyboard.press('Enter');                          // 10 m bedoeld als 10 cm
        await page.waitForTimeout(200);
        assert.ok(await page.locator('#calcInlineError').isVisible(), 'waarschuwing bij dikte in centimeters');
        assert.match(await text(page, '#calcInlineError'), /0,1/);
        assert.ok(!(await page.locator('#resultPanel').isVisible()), 'geen uitkomst bij onwaarschijnlijke dikte');
        await page.fill('#diepte', '0.10');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        assert.match(await text(page, '#totalVolume'), /^2,20\sm³$/, '5 × 4 × 0,10 × 1,10 = 2,20 m³');
        assert.match(await text(page, '#reserveNote'), /10\s?%/);
        assert.match(await text(page, '#reserveNote'), /2,00 m³/);
        await page.fill('#diepte', '');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(200);
        assert.ok(await page.locator('#calcInlineError').isVisible());
        assert.deepEqual(dialogs, [], 'geen browser-alert');
        await ctx.close();
      }
    });
  });
}

test('NL tegels: weigeren houdt meting tegen, late toestemming stuurt start en resultaat na, lijst toont kg', async () => {
  await withSite('nl', async (browser, base) => {
    let { ctx, page } = await open(browser, base, 'nl', '/tegels-berekenen/', 'denied');
    await page.click('#tileForm button[type="submit"]');
    await page.waitForTimeout(700);
    assert.deepEqual(await names(page), [], 'geen events na weigeren');
    assert.match(await page.locator('.krt-material').nth(1).innerText(), /±90 kg \(4 zakken van 25 kg\)/, '20 m² × 4,5 kg = 90 kg');
    assert.equal(await page.locator('.krt-material-btn').count(), 0);
    await ctx.close();

    ({ ctx, page } = await open(browser, base, 'nl', '/tegels-berekenen/', null));
    await page.click('#tileForm button[type="submit"]');
    await page.waitForTimeout(700);
    assert.deepEqual(await names(page), [], 'geen events vóór toestemming');
    await page.click('button[data-consent-choice="granted"]');
    await page.waitForTimeout(500);
    const n = await names(page);
    assert.equal(count(n, 'calculator_start'), 1, 'start alsnog na toestemming');
    assert.equal(count(n, 'calculator_result'), 1, 'resultaat alsnog na toestemming, eenmalig');
    await ctx.close();
  });
});

test('NL/BE: hreflang wederzijds, eigen canonical behouden, versies per markt en offlinecache', () => {
  const fs = require('node:fs');
  for (const page of ['', 'verf-berekenen/', 'beton-berekenen/', 'tegels-berekenen/', 'warmtepomp-berekenen/']) {
    for (const [market, tld] of [['nl', 'nl'], ['be', 'be']]) {
      const html = fs.readFileSync(path.join(DIR[market], page, 'index.html'), 'utf8');
      assert.ok(html.includes(`<link rel="canonical" href="https://klusrekentools.${tld}/${page}">`), 'canonical ' + market + ' ' + page);
      assert.ok(html.includes(`hreflang="nl-NL" href="https://klusrekentools.nl/${page}"`));
      assert.ok(html.includes(`hreflang="nl-BE" href="https://klusrekentools.be/${page}"`));
    }
  }
  for (const market of ['nl', 'be', 'de']) {
    const sw = fs.readFileSync(path.join(DIR[market], 'service-worker.js'), 'utf8');
    // De Nederlandse release is een delta op de bestaande productie-installatie.
    // Verifieer zowel de precieze publicatiebestanden als iedere gebruikte cache-URL.
    const nl = market === 'nl' ? require('../manifest.json').nl : null;
    const cache = new Set();
    if (nl) {
      const { createHash } = require('node:crypto');
      const planners = Object.values(nl.planners).flatMap(item => item.paths);
      assert.equal(new Set(planners).size, 49);
      const h2 = Object.values(nl.planners).flatMap(item => item.correctie.paden);
      assert.equal(new Set(h2).size, 13);
      assert.equal(h2.filter(file => file.endsWith('/index.html')).length, 5);
      assert.ok(h2.every(file => planners.includes(file)));
      for (const file of planners) {
        const data = fs.readFileSync(path.join(DIR.nl, file));
        const entry = nl.files.find(item => item.path === 'public_html/' + file);
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, file);
        assert.equal(data.length, entry.bytes, file);
      }
      const battery = nl.thuisbatterij;
      const base = 'thuisbatterij-berekenen/' + battery.id + '/';
      const pageName = 'thuisbatterij-berekenen/index.html';
      assert.equal(new Set(battery.paths).size, 47);
      assert.deepEqual(battery.paths.filter(file => !file.startsWith(base)), [pageName]);
      const entryPage = fs.readFileSync(path.join(DIR.nl, pageName), 'utf8');
      assert.ok(entryPage.includes('src="/' + base + 'start.js"'));
      assert.ok(entryPage.includes('id="tb-template"'));
      assert.ok(!entryPage.includes('Lokale proef'));
      for (const asset of ['start.js', 'app.js', 'plek.html', 'plaats.js', 'ruimte3d.js', 'export.js']) {
        assert.ok(battery.paths.includes(base + asset), asset);
      }
      const room = fs.readFileSync(path.join(DIR.nl, base, 'plek.html'), 'utf8');
      assert.ok(room.includes('data-uitgave="website"'));
      assert.ok(room.includes('src="/' + base + 'plaats.js"'));
      const aircoBase = 'airco-berekenen/3d/' + nl.airco.id + '/';
      const aircoPages = ['airco-berekenen/index.html', 'airco-berekenen/3d/index.html'];
      assert.equal(new Set(nl.airco.paths).size, 59);
      assert.deepEqual(nl.airco.paths.filter(file => !file.startsWith(aircoBase)).sort(), aircoPages.slice().sort());
      for (const [index, pageName] of aircoPages.entries()) {
        const html = fs.readFileSync(path.join(DIR.nl, pageName), 'utf8');
        assert.ok(html.includes('id="airco-eenvoud"'));
        for (const asset of ['site.css', index ? 'direct.js' : 'kamer.js']) {
          const file = aircoBase + asset;
          assert.ok(nl.airco.paths.includes(file));
          const integrity = createHash('sha384').update(fs.readFileSync(path.join(DIR.nl, file))).digest('base64');
          assert.ok(html.includes('/' + file + '" integrity="sha384-' + integrity + '"'), file);
        }
      }
      const release = nl.release;
      const tuin = nl.tuin.paths;
      const map = 'tuinaanleg/tuin3d/';
      assert.deepEqual(tuin, ['beeld.html', 'dm.woff2', 'licenties.txt', 'plan.js', 'tuin.css', 'tuin.js'].map(x => map + x).concat('tuinaanleg/index.html'));
      const schuttingen = nl.schuttingen.paths;
      assert.deepEqual(schuttingen, ['schutting.css', 'schutting.js', 'tuin-skr5.js', 'beeld-skr5.html', 'plan-skr5.js'].map(x => map + x).concat('tuinaanleg/index.html'));
      const materialen = nl.materialen.paths;
      const materiaalMap = 'assets/materialen-nl-m1-1/';
      const paginas = ['grind-berekenen/index.html', 'klinkers-per-m2-berekenen/index.html', 'tuinaanleg/index.html'];
      assert.deepEqual(materialen, ['kaart.js', 'plan.js', 'start.js', 'stijl.css'].map(x => materiaalMap + x).concat(paginas));
      for (const file of new Set([...tuin, ...schuttingen, ...materialen, ...nl.tuinplanner.paths, ...nl.tuinplant.paths, ...nl.tuinplant.dependencies, ...nl.r1.paths, ...nl.airco.paths, ...nl.airco.dependencies, ...battery.paths, ...battery.dependencies])) {
        const entry = nl.files.find(item => item.path === 'public_html/' + file);
        const data = fs.readFileSync(path.join(DIR.nl, file));
        assert.equal(data.length, entry.bytes, file);
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, file);
      }
      const page = fs.readFileSync(path.join(DIR.nl, 'tuinaanleg/index.html'), 'utf8');
      const frame = fs.readFileSync(path.join(DIR.nl, map, 'beeld-skr5.html'), 'utf8');
      assert.match(page, /Bekijk mijn tuin in 3D/);
      assert.match(page, /id="materiaal-intro"/);
      for (const file of paginas) {
        const html = fs.readFileSync(path.join(DIR.nl, file), 'utf8');
        if (file.startsWith('klinkers-')) assert.match(html, /id="m11-klinkers"/);
        for (const script of file === 'tuinaanleg/index.html' ? ['plan-nl010127r1.js', 'start-tuin-nl010127r1.js'] : ['start.js']) {
          const data = fs.readFileSync(path.join(DIR.nl, materiaalMap, script));
          const hash = createHash('sha384').update(data).digest('base64');
          assert.ok(html.includes('src="/' + materiaalMap + script + '" integrity="sha384-' + hash + '"'), file);
        }
      }
      const koppeling = fs.readFileSync(path.join(DIR.nl, materiaalMap, 'plan.js'), 'utf8');
      assert.ok(koppeling.includes('/tuinaanleg/tuin3d/beeld-skr5.html'));
      assert.ok(!page.includes('plan-skr5.js'));
      const shop = fs.readFileSync(path.join(DIR.nl, 'graszoden-berekenen/index.html'), 'utf8');
      const current = fs.readFileSync(path.join(DIR.nl, materiaalMap, 'plan-nl010127r1.js'), 'utf8');
      assert.ok(current.includes('/tuinaanleg/tuin3d/beeld-skr5-nl010127r1.html'));
      assert.ok(current.includes('vrijMaterialen3'));
      assert.doesNotMatch(current, /Lokale proef/);
      assert.match(page, /id="tuin-winkel"/);
      assert.match(shop, /id="gras-winkel"/);
      assert.ok(shop.includes('/assets/js/gras-tuinplant-tp010127.js'));
      for (const html of [page, shop]) {
        assert.ok(html.includes('/assets/js/analytics-tp010127.js'));
        for (const item of ['assets/css/tuinplant-tp010127.css', 'assets/js/tuinplant-tp010127.js']) {
          const hash = createHash('sha384').update(fs.readFileSync(path.join(DIR.nl, item))).digest('base64');
          assert.ok(html.includes('"/' + item + '" integrity="sha384-' + hash + '"'), item);
        }
      }
      const gardenFrame = fs.readFileSync(path.join(DIR.nl, map, 'beeld-skr5-nl010127r1.html'), 'utf8');
      assert.match(gardenFrame, /noindex/);
      for (const file of ['tuin-skr5-nl010127r1.js', 'tuin.css']) {
        const hash = createHash('sha384').update(fs.readFileSync(path.join(DIR.nl, map, file))).digest('base64');
        assert.ok(gardenFrame.includes(file + '" integrity="sha384-' + hash + '"'), file);
      }
      assert.doesNotMatch(page, /tuintegels-k017|tt-resultaat/);
      assert.match(frame, /noindex/);
      const plan = fs.readFileSync(path.join(DIR.nl, map, 'plan-skr5.js'), 'utf8');
      assert.ok(plan.includes('/tuinaanleg/tuin3d/beeld-skr5.html'));
      const model = fs.readFileSync(path.join(DIR.nl, map, 'tuin-skr5.js'), 'utf8');
      for (const file of ['schutting.js', 'schutting.css']) {
        const hash = createHash('sha384').update(fs.readFileSync(path.join(DIR.nl, map, file))).digest('base64');
        assert.ok(model.includes(file) && model.includes('sha384-' + hash), file);
      }
      for (const [file, doc] of [['tuin-skr5.js', frame], ['tuin.css', frame]]) {
        const hash = createHash('sha384').update(fs.readFileSync(path.join(DIR.nl, map, file))).digest('base64');
        assert.ok(doc.includes(file + '" integrity="sha384-' + hash + '"'), file);
      }
      assert.equal(release.paths.length, 59);
      assert.equal(new Set(release.paths).size, release.paths.length);
      const shell = [...sw.matchAll(/^  '(\/[^']*)',?$/gm)].map(m => m[1]);
      assert.ok(sw.includes("const CACHE_NAME = '" + release.cache + "';"));
      assert.equal(shell.length, 179);
      assert.equal(new Set(nl.ux.paths).size, 57);
      assert.equal(new Set(nl.tuinhuis.paths).size, 5);
      assert.ok(release.cache.endsWith('-' + nl.ux.id + '-' + nl.tuinhuis.id + '-' + nl.vloerplanner.id));
      assert.ok(shell.includes('/assets/js/tuinhuis-offerte-h1.js'));
      assert.ok(!shell.some(url => url.startsWith('/api/')));
      const floor = nl.vloerplanner;
      assert.equal(floor.paths.length, 14);
      assert.equal(floor.dependencies.length, 12);
      assert.equal(new Set([...floor.paths, ...floor.dependencies]).size, 26);
      const planner = fs.readFileSync(path.join(DIR.nl, '3d-vloerplanner/index.html'), 'utf8');
      assert.doesNotMatch(planner, /voorbeeldprij/i);
      assert.match(planner, /Prijzen invullen/);
      for (const resource of ['stijl.css?v=prijzen1', 'koppeling.js?v=prijzen1']) {
        assert.ok(planner.includes('"' + resource + '"'));
        assert.ok(shell.includes('/3d-vloerplanner/' + resource));
      }
      for (const file of new Set([...nl.ux.paths, ...nl.tuinhuis.paths, ...floor.paths, ...floor.dependencies])) {
        const entry = nl.files.find(item => item.path === 'public_html/' + file);
        const data = fs.readFileSync(path.join(DIR.nl, file));
        assert.equal(data.length, entry.bytes, file);
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, file);
      }
      for (const [file, version] of Object.entries(nl.ux.versions)) {
        assert.ok(shell.includes('/' + file + '?v=' + version), file);
      }
      for (const url of shell) {
        const rel = url.split('?')[0].slice(1);
        const name = !rel || rel.endsWith('/') ? rel + 'index.html' : rel;
        assert.ok(release.paths.includes(name) || nl.ux.paths.includes(name) || nl.tuinhuis.paths.includes(name) || nl.vloerplanner.paths.includes(name) || /^[a-f0-9]{64}$/.test(release.baseFiles[name]), url);
        cache.add(url);
      }
      assert.equal(cache.size, shell.length);
      assert.equal(Object.keys(release.baseFiles).length, 101);
      // Optionele controle van de apart bewaarde, ongewijzigde productiebasis.
      if (process.env.KRT_NL_BASE) {
        for (const [file, hash] of Object.entries(release.baseFiles)) {
          assert.ok(!file.startsWith('/') && !file.includes('..') && !file.includes('\\'));
          const data = fs.readFileSync(path.join(process.env.KRT_NL_BASE, file));
          assert.equal(createHash('sha256').update(data).digest('hex'), hash, file);
        }
      }
      for (const file of release.paths) {
        const entry = nl.files.find(item => item.path === 'public_html/' + file);
        const data = fs.readFileSync(path.join(DIR.nl, file));
        assert.equal(data.length, entry.bytes, file);
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256, file);
        if (/\.(css|js)$/.test(file) && file !== 'service-worker.js') {
          assert.ok(cache.has('/' + file + '?v=' + (nl.ux.versions[file] || release.id)), file);
        }
      }
    }
    const aparteVersies = new Map([
      ['/assets/js/tapeten-calculator.js', '20261128-tapete-1'],
      ['/assets/js/site-shell.js', '20261128-rc-3-nav1215'],
      ['/assets/css/planung.css', '20261216-bad1'],
      ['/assets/js/planung.js', '20261216-bad1'],
      ['/assets/js/analytics.js', '20261216-bad1'],
    ]);
    const aangetroffen = new Set();
    const versies = new Set(); // 12-12: live NL draait rc-6; per markt moet er precies één assetversie zijn

    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : (e.name.endsWith('.html') ? [path.join(dir, e.name)] : []));
    for (const file of walk(DIR[market])) {
      const html = fs.readFileSync(file, 'utf8');
      if (nl) {
        const rel = path.relative(DIR.nl, file).split(path.sep).join('/');
        const modules = Object.values(nl.planners).find(item => item.paths.includes(rel));
        if (rel === '3d-vloerplanner/studio/index.html') {
          assert.ok(nl.vloerplanner.paths.includes(rel));
          const entry = html.match(/src="[/](3d-vloerplanner[/]studio[/]assets[/]index-[a-zA-Z0-9_-]+[.]js)"/);
          assert.ok(entry && nl.vloerplanner.paths.includes(entry[1]));
          assert.match(html, /noindex/);
          continue;
        }
        if (nl.r1.paths.includes(rel) && rel.startsWith('dakoppervlak-berekenen/3d/')) {
          assert.match(html, /noindex/);
          const refs = [...html.matchAll(/(?:src|href)="[.][/](assets[/][^"]+)" integrity="sha384-([^"]+)"/g)];
          assert.equal(refs.length, 2);
          for (const [, asset, integrity] of refs) {
            const target = path.posix.join(path.posix.dirname(rel), asset);
            assert.ok(nl.r1.paths.includes(target));
            const data = fs.readFileSync(path.join(DIR.nl, target));
            assert.equal(require('node:crypto').createHash('sha384').update(data).digest('base64'), integrity);
          }
        }
        const garden = nl.tuinplant.paths.includes(rel) || nl.tuinplanner.paths.includes(rel);
        const published = nl.thuisbatterij.paths.includes(rel) || nl.r1.paths.includes(rel) || garden || !!modules || nl.release.paths.includes(rel) || nl.tuin.paths.includes(rel) || nl.schuttingen.paths.includes(rel);
        // Deze twee oude hulppagina's vallen buiten de 42 sitemaproutes.
        if (!published) assert.ok(['404.html', 'offline/index.html'].includes(rel), rel);
        for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"]+?\.(?:js|css)(?:\?[^"]*)?)"/g)) {
          if (published) {
            // Deze versie laadt de planner op aanvraag. De hashes zijn hierboven gecontroleerd.
            if (nl.thuisbatterij.paths.includes(rel) && url.startsWith('/thuisbatterij-berekenen/' + nl.thuisbatterij.id + '/')) {
              assert.ok(nl.thuisbatterij.paths.includes(url.slice(1)), url);
              continue;
            }
            // Nieuwe middelen worden op aanvraag geladen en afzonderlijk op inhoud getoetst.
            if ([nl.r1, nl.airco].some(version => version.paths.includes(rel) && version.paths.includes(url.slice(1)))) {
              const data = fs.readFileSync(path.join(DIR.nl, url.slice(1)));
              const sri = require('node:crypto').createHash('sha384').update(data).digest('base64');
              assert.ok(html.includes('"' + url + '" integrity="sha384-' + sri + '"'), url);
              continue;
            }
            // Versiegebonden tuinbestanden staan buiten de bestaande precache.
            if (garden && (nl.tuinplant.paths.includes(url.slice(1)) || nl.tuinplanner.paths.includes(url.slice(1)))) {
              assert.ok(fs.existsSync(path.join(DIR.nl, url.slice(1))), url);
              continue;
            }
            if (modules && modules.paths.includes(url.slice(1))) {
              const data = fs.readFileSync(path.join(DIR.nl, url.slice(1)));
              const sri = require('node:crypto').createHash('sha384').update(data).digest('base64');
              assert.ok(html.includes('sha384-' + sri), url);
              continue;
            }
            if (nl.materialen.paths.includes(rel) && url === '/assets/materialen-nl-m1-1/start.js') continue;
            if (rel === 'tuinaanleg/index.html' && url === '/assets/materialen-nl-m1-1/plan.js') {
              assert.ok(cache.has('/assets/js/tuinplanner-20261223.d9dd29c2408c.js'));
              continue;
            }
            assert.ok(cache.has(url), rel + ' ontbreekt in precache: ' + url);
          } else {
            // Behouden oudere verwijzingen op de twee hulppagina's.
            const [, file, version] = url.match(/^\/([^?]+)\?v=([^?]+)$/) || [];
            const consentVersion = rel === '404.html' ? '20261130-rc-6' : '20261227-compact1';
            const expected = {
              'assets/css/consent.css': nl.ux.versions['assets/css/consent.css'],
              'assets/js/consent.js': consentVersion,
              'assets/css/woonstijl.css': '20261218-nl2app',
              'assets/css/rekenstand.css': '20261218-nl2app'
            };
            assert.equal(version, expected[file] || '20261130-rc-6', url);
            assert.ok(cache.has(url) || (expected[file] && cache.has('/' + file + '?v=' + nl.release.id)), url);
          }
        }
        continue;
      }
      for (const m of html.matchAll(/(?:src|href)="(\/(?:assets\/(?:js|css)|js)\/[^"]+\.(?:js|css)[^"]*)"/g)) {
        // DE heeft afzonderlijke releases voor behang, navigatie en renovatie.
        const asset = m[1].split('?')[0];
        if (market === 'de' && aparteVersies.has(asset)) {
          assert.equal(m[1], asset + '?v=' + aparteVersies.get(asset), file);
          aangetroffen.add(asset);
        } else {
          assert.match(m[1], /\?v=\d{8}-rc-\d+$/, market + ' ' + file + ' ' + m[1]);
          versies.add(m[1].split('?v=')[1]);
        }
        assert.ok(sw.includes("'" + m[1] + "'"), 'in precache: ' + m[1]);
      }
    }
    if (market === 'de') assert.deepEqual(aangetroffen, new Set(aparteVersies.keys()));
    assert.ok(versies.size <= 1, market + ' heeft meerdere assetversies: ' + [...versies].join(', '));
  }
});

// Browsertests (Chrome via playwright-core). De tests bouwen zelf preview- en productiebuilds in tijdelijke mappen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath, phpPath, startStatic, startPhp, buildSite, PAGES } from './helpers.mjs';

const chrome = chromePath();
const php = phpPath();
const skip = chrome ? false : 'Chrome niet gevonden (zet CHROME_PATH)';
let browser, server;

test.before(async () => {
  if (skip) return;
  browser = await chromium.launch({ executablePath: chrome });
  server = await startStatic('prod');
});
test.after(async () => { await browser?.close(); server?.stop(); });

async function open(page, slug, base = server.base) {
  const problems = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('requestfailed', r => problems.push('requestfailed: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('.php')) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(`${base}/${slug}`, { waitUntil: 'load' });
  await page.waitForTimeout(350);
  return problems;
}

for (const [w, h] of [[360, 740], [390, 844], [768, 1024], [1440, 900]]) {
  test(`alle pagina's op ${w}px: geen fouten, geen horizontale overloop, één h1`, { skip }, async () => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    for (const slug of PAGES) {
      const problems = await open(page, slug);
      const external = problems.filter(p => !p.includes('/api/'));
      assert.deepEqual(external, [], `${slug}: ${external.join(' | ')}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 0, `${slug}: overloop ${overflow}px`);
      assert.equal(await page.locator('h1').count(), 1, slug);
      page.removeAllListeners('console'); page.removeAllListeners('pageerror'); page.removeAllListeners('requestfailed'); page.removeAllListeners('response');
    }
    await page.close();
  });
}

test('interne links en assets bestaan', { skip }, async () => {
  const page = await browser.newPage();
  const seen = new Set();
  for (const slug of PAGES) {
    await page.goto(`${server.base}/${slug}`);
    const hrefs = await page.$$eval('a[href], link[href], script[src]', els => els.map(e => e.getAttribute('href') || e.getAttribute('src')));
    for (const href of hrefs) if (href.startsWith('/')) seen.add(href.split('#')[0]);
  }
  for (const href of seen) {
    const res = await fetch(server.base + href);
    assert.equal(res.status, 200, href);
    assert.ok(!href.startsWith('/fr/'), `oud /fr/-pad: ${href}`);
  }
  assert.ok(seen.size > 20);
  await page.close();
});

test('SEO: titel, beschrijving, canonical, structured data == zichtbare FAQ, geen SearchAction/hreflang', { skip }, async () => {
  const page = await browser.newPage();
  const titles = new Set(), descs = new Set();
  const sitemap = readFileSync(path.join(server.site.web, 'sitemap.xml'), 'utf8');
  const origin = server.site.info.origin;
  assert.equal(origin, 'https://calcubati.test');
  for (const slug of PAGES) {
    await page.goto(`${server.base}/${slug}`);
    const meta = await page.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content,
      canonical: document.querySelector('link[rel=canonical]')?.href || null, robots: document.querySelector('meta[name=robots]')?.content || null,
      hreflang: document.querySelectorAll('link[hreflang]').length, lang: document.documentElement.lang,
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)),
      build: document.querySelector('meta[name=calcubati-build]')?.content,
      crumbs: [...document.querySelectorAll('.breadcrumb li')].map(li => li.textContent.trim()),
      faqVisible: [...document.querySelectorAll('.faq details')].map(d => ({ q: d.querySelector('summary').textContent.trim(), a: d.querySelector('p').textContent.trim() })),
    }));
    assert.equal(meta.lang, 'fr-FR');
    assert.equal(meta.build, 'production', slug);
    assert.equal(meta.hreflang, 0, slug);
    assert.ok(!titles.has(meta.title), 'dubbele titel ' + meta.title); titles.add(meta.title);
    if (slug === '404.html') { assert.equal(meta.robots, 'noindex'); assert.equal(meta.canonical, null); assert.ok(!sitemap.includes('404')); continue; }
    assert.ok(meta.desc && meta.desc.length >= 70 && meta.desc.length <= 170, `${slug} beschrijving ${meta.desc?.length}`);
    assert.ok(!descs.has(meta.desc)); descs.add(meta.desc);
    assert.equal(meta.robots, null, slug);
    assert.equal(meta.canonical, `${origin}/${slug}`);
    assert.ok(sitemap.includes(`<loc>${origin}/${slug}</loc>`), 'sitemap ' + slug);
    const crumbs = meta.ld.flatMap(x => x['@graph'] || []).find(g => g['@type'] === 'BreadcrumbList');
    if (slug === '') assert.equal(crumbs, undefined);
    else {
      assert.deepEqual(crumbs.itemListElement.map(i => i.name), meta.crumbs, 'kruimelpad ' + slug);
      assert.equal(crumbs.itemListElement.at(-1).item, `${origin}/${slug}`);
    }
    const json = JSON.stringify(meta.ld);
    assert.ok(!json.includes('SearchAction'));
    const faq = meta.ld.flatMap(x => x['@graph'] || []).find(g => g['@type'] === 'FAQPage');
    if (meta.faqVisible.length) {
      assert.ok(faq, 'FAQPage ontbreekt ' + slug);
      assert.deepEqual(faq.mainEntity.map(q => ({ q: q.name, a: q.acceptedAnswer.text })), meta.faqVisible, slug);
    } else assert.equal(faq, undefined);
  }
  await page.close();
});

test('carrelage: Franse decimale invoer, foutmelding, toetsenbord', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'calcul-carrelage/');
  await page.fill('#length', '2,5'); await page.fill('#width', '2'); await page.fill('#tileL', '30'); await page.fill('#tileW', '30'); await page.fill('#waste', '10');
  await page.fill('#boxM2', '1,44');
  await page.waitForTimeout(400);
  assert.equal(await page.textContent('[data-out="tilesTotal"]'), '62 carreaux');   // 5,5 / 0,09 = 61,1 → 62
  assert.match(await page.textContent('[data-out="boxesLine"]'), /4 cartons/);
  await page.fill('#width', 'abc');
  await page.click('button[type=submit]');
  assert.equal(await page.getAttribute('#width', 'aria-invalid'), 'true');
  assert.match(await page.textContent('#width-error'), /nombre/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'width');
  assert.equal(await page.getAttribute('#resultat', 'data-state'), 'invalid');
  await page.fill('#width', '2');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'resultat');
  await page.close();
});

test('peinture: wisselen tussen oppervlak en pièce', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'calcul-peinture/');
  assert.equal(await page.isVisible('#roomL'), false);
  await page.check('input[name=mode][value="1"]');
  assert.equal(await page.isVisible('#roomL'), true);
  await page.fill('#roomL', '4'); await page.fill('#roomW', '3'); await page.fill('#roomH', '2,5'); await page.check('#ceiling');
  await page.fill('#reserve', '0'); await page.selectOption('#potL', '10');
  await page.waitForTimeout(400);
  assert.equal(await page.textContent('[data-out="gross"]'), '47 m²');
  assert.match(await page.textContent('[data-out="pots"]'), /^1 pot de 10 L$/);
  await page.close();
});

test('pompe à chaleur: besparing, MaPrimeRénov, geen terugverdientijd bij negatieve besparing', { skip }, async () => {
  const page = await browser.newPage();
  await page.clock.install({ time: new Date('2026-11-18T10:00:00') }); // barème 2026
  await open(page, 'simulateur-pompe-a-chaleur/');
  assert.match(await page.textContent('[data-out="kw"]'), /7,8 kW/);
  assert.equal(await page.isVisible('[data-show="ecoMissing"]'), true);
  await page.click('.krt-advanced-toggle');
  await page.fill('#consumption', '15000'); await page.fill('#unitPrice', '0,12'); await page.fill('#efficiency', '0,85'); await page.fill('#scop', '3');
  await page.fill('#elecPrice', '0,2'); await page.fill('#investment', '14000');
  await page.fill('#persons', '2'); await page.fill('#rfr', '30000'); await page.fill('#dwellingAge', '30');
  await page.waitForTimeout(450);
  assert.match(await page.textContent('[data-out="saving"]'), /950\s€\/an/);
  assert.match(await page.textContent('[data-out="category"]'), /modestes/);
  assert.match(await page.textContent('[data-out="mprAmount"]'), /4\s000\s€/);
  assert.match(await page.textContent('[data-out="netInvestment"]'), /10\s000\s€/);
  assert.match(await page.textContent('[data-out="payback"]'), /10,5 ans/);
  // air/air: niet eligible
  await page.selectOption('#gesture', 'pac_air_air'); await page.waitForTimeout(300);
  assert.equal(await page.textContent('[data-out="mprAmount"]'), 'Non éligible');
  // negatieve besparing → geen terugverdientijd
  await page.fill('#scop', '1,5'); await page.fill('#unitPrice', '0,05'); await page.waitForTimeout(450);
  assert.equal(await page.textContent('[data-out="payback"]'), '—');
  assert.match(await page.textContent('[data-out="paybackNote"]'), /aucun temps de retour/);
  await page.close();
});

test('solaire en isolatie/vitrage', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'simulateur-panneaux-solaires/');
  assert.equal(await page.textContent('[data-out="production"]'), '3 300 kWh/an');
  await page.selectOption('#yieldPreset', '1350'); await page.waitForTimeout(300);
  assert.equal(await page.inputValue('#yield'), '1350');
  assert.equal(await page.textContent('[data-out="payback"]'), '—');
  await open(page, 'calcul-isolation/');
  assert.match(await page.textContent('[data-out="main"]'), /R isolant = 7,5/);
  assert.match(await page.textContent('[data-out="savingNote"]'), /degrés-jours/);
  await page.click('.krt-advanced-toggle');
  await page.selectOption('#djuPreset', '2000'); await page.fill('#efficiency', '0,85'); await page.fill('#energyPrice', '0,12'); await page.waitForTimeout(400);
  assert.equal(await page.isVisible('[data-show="saving"]'), true);
  assert.match(await page.textContent('[data-out="savingEur"]'), /€\/an/);
  await page.check('input[name=mode][value="fenetre"]'); await page.waitForTimeout(300);
  assert.equal(await page.isVisible('[data-show="fenetre"]'), true);
  assert.equal(await page.isVisible('#lambda'), false);
  assert.equal(await page.textContent('[data-out="winThreshold"]'), 'Indiquez Sw');
  await page.fill('#sw', '0,4'); await page.waitForTimeout(300);
  assert.equal(await page.textContent('[data-out="winThreshold"]'), 'Atteint');
  await page.close();
});

test('toetsenbord: skiplink, navigatie met actieve sectie, Escape, ankers onder vaste header', { skip }, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await open(page, 'calcul-beton/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'contenu');
  // actieve sectie zichtbaar in de desktopnavigatie
  assert.equal(await page.evaluate(() => document.querySelector('.nav-desktop .nav-drop summary.is-active')?.textContent.trim().startsWith('Maçonnerie')), true);
  await page.focus('.nav-desktop .nav-drop summary.is-active'); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.querySelector('.nav-desktop .nav-drop:has(summary.is-active)').open), true);
  assert.equal(await page.isVisible('.nav-desktop a[aria-current="page"]'), true);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.nav-desktop .nav-drop summary')).outlineWidth !== '0px'), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.querySelector('.nav-desktop .nav-drop:has(summary.is-active)').open), false);
  assert.equal(await page.evaluate(() => document.activeElement.matches('.nav-drop summary')), true);
  // anker onder de vaste header
  await page.evaluate(() => { location.hash = '#detail-calcul'; });
  await page.waitForTimeout(150);
  const top = await page.evaluate(() => document.getElementById('detail-calcul').getBoundingClientRect().top);
  const header = await page.evaluate(() => document.querySelector('.site-header').getBoundingClientRect().bottom);
  assert.ok(top >= header, `anker ${top} onder header ${header}`);
  await page.close();
  // mobiel menu
  const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await open(m, 'simulateur-pompe-a-chaleur/');
  assert.equal(await m.isVisible('.nav-desktop'), false);
  await m.focus('.nav-mobile summary'); await m.keyboard.press('Enter');
  assert.equal(await m.isVisible('.nav-mobile a[aria-current="page"]'), true);
  await m.keyboard.press('Escape');
  assert.equal(await m.evaluate(() => document.querySelector('.nav-mobile').open), false);
  await m.close();
});

test('papier peint: wanden toevoegen/verwijderen, raccord, foutmelding, live resultaat', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'calcul-papier-peint/');
  assert.equal(await page.textContent('[data-out="rolls"]'), '5 rouleaux');   // 4 m + 3,5 m, 2,50 m: 8 + 7 lés, 3 par rouleau
  await page.click('[data-row-add]');
  assert.equal(await page.evaluate(() => document.activeElement.name), 'wallW_2');
  assert.match(await page.textContent('[data-row-status]'), /Mur 3 ajouté/);
  await page.fill('[name="wallW_2"]', '1,59'); await page.waitForTimeout(400);
  assert.equal(await page.textContent('[data-out="strips"]'), '18');
  await page.click('[data-row] >> nth=1 >> [data-row-remove]');
  assert.equal(await page.locator('[data-row]').count(), 2);
  assert.equal(await page.evaluate(() => document.activeElement.name), 'wallW_0');
  assert.match(await page.textContent('[data-row] >> nth=1 >> legend'), /Mur 2/);
  await page.waitForTimeout(400);
  assert.equal(await page.textContent('[data-out="strips"]'), '11');
  // raccord droit
  assert.equal(await page.isVisible('#repeatCm'), false);
  await page.check('input[name=pattern][value="straight"]');
  assert.equal(await page.isVisible('#repeatCm'), true);
  await page.fill('#repeatCm', '64'); await page.waitForTimeout(400);
  assert.match(await page.textContent('[data-out="stepLength"]'), /3,2\s?m/);   // ⌈260/64⌉ × 64 = 320 cm
  // Un format personnalisé doit donner accès à ses deux dimensions.
  assert.equal(await page.isVisible('#rollLength'), false);
  await page.selectOption('#rollPreset', 'custom');
  assert.equal(await page.isVisible('#rollWidth'), true);
  assert.equal(await page.isVisible('#rollLength'), true);
  assert.equal(await page.getAttribute('.krt-advanced-toggle', 'aria-expanded'), 'true');
  // geen baan past
  await page.fill('#rollLength', '3'); await page.waitForTimeout(400);
  assert.equal(await page.getAttribute('#rollLength', 'aria-invalid'), 'true');
  assert.match(await page.textContent('#rollLength-error'), /Aucun lé complet/);
  await page.close();
});

test('plinthes: periode en wandmodus, afronding naar hele lengtes', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'calcul-plinthes/');
  assert.equal(await page.textContent('[data-out="pieces"]'), '7 plinthes');      // (15,4 − 0,9) × 1,1 / 2,4 = 6,65 → 7
  await page.check('input[name=mode][value="walls"]');
  assert.equal(await page.isVisible('#perimeter'), false);
  await page.click('.krt-advanced-toggle');
  await page.fill('#waste', '0'); await page.fill('#excluded', '0'); await page.waitForTimeout(400);
  assert.equal(await page.textContent('[data-out="pieces"]'), '7 plinthes');      // 15,4 / 2,4 = 6,42 → 7
  await page.fill('#price', '5'); await page.waitForTimeout(400);
  assert.match(await page.textContent('[data-out="cost"]'), /35,00\s€/);
  await page.close();
});

test('offerte: zonder geconfigureerde leads geen knop, geen formulier, geen API', { skip }, async () => {
  const page = await browser.newPage();
  for (const slug of PAGES) {
    await page.goto(`${server.base}/${slug}`);
    assert.equal(await page.locator('[data-lead-open], #lead-drawer, script[src*="lead.js"]').count(), 0, slug);
  }
  assert.equal(existsSync(path.join(server.site.web, 'api')), false);
  assert.equal(existsSync(path.join(server.site.dir, 'private')), false);
  await page.close();
});

test('offerte-drawer (leads aan, zonder PHP): focus, Escape, verzenden uit', { skip }, async () => {
  const srv = await startStatic('prod-leads');
  try {
    const page = await browser.newPage();
    await open(page, 'calcul-carrelage/', srv.base);
    await page.focus('[data-lead-open]'); await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.getElementById('lead-drawer').open), true);
    assert.equal(await page.evaluate(() => document.activeElement.matches('[data-lead-close]')), true);
    assert.match(await page.textContent('[data-lead-state]'), /pas encore disponible|indisponible/);
    assert.equal(await page.evaluate(() => document.querySelector('[data-lead-fieldset]').disabled), true);
    assert.equal(await page.isChecked('#lead-consent-quote'), false);
    assert.equal(await page.isChecked('#lead-consent-marketing'), false);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.getElementById('lead-drawer').open), false);
    assert.equal(await page.evaluate(() => document.activeElement.matches('[data-lead-open]')), true);
    await page.close();
  } finally { srv.stop(); }
});

test('offerte-drawer met PHP in testmodus: validatie, testreferentie, nooit "verzonden"', { skip: skip || (php ? false : 'PHP niet gevonden') }, async () => {
  const srv = await startPhp(php);
  try {
    const page = await browser.newPage();
    await open(page, 'calcul-carrelage/', srv.base);
    await page.click('[data-lead-open]');
    await page.waitForSelector('[data-lead-banner]:not([hidden])');
    assert.match(await page.textContent('[data-lead-banner]'), /MODE TEST/);
    assert.equal(await page.evaluate(() => document.querySelector('[data-lead-fieldset]').disabled), false);
    await page.click('[data-lead-submit]');
    assert.equal(await page.getAttribute('#lead-postcode', 'aria-invalid'), 'true');
    await page.fill('#lead-postcode', '69003'); await page.fill('#lead-name', 'Test Navigateur'); await page.fill('#lead-email', 'test@example.org');
    await page.check('#lead-consent-quote');
    await page.waitForTimeout(1200); // min_form_seconds
    await page.click('[data-lead-submit]');
    await page.waitForFunction(() => /Référence de test/.test(document.querySelector('[data-lead-state]').textContent), null, { timeout: 5000 });
    const state = await page.textContent('[data-lead-state]');
    assert.match(state, /CF-TEST-/); assert.match(state, /Aucune demande n’a été transmise/);
    assert.ok(!/Demande enregistrée/.test(state));
    const stored = readFileSync(path.join(srv.dir, 'data/requests.jsonl'), 'utf8');
    assert.ok(!stored.includes('test@example.org') && !stored.includes('Navigateur'));
    await page.close();
  } finally { srv.stop(); }
});

test('waterpas: demo gelabeld, toetsenbord, gesimuleerde sensor, null = geen meting', { skip }, async () => {
  const page = await browser.newPage();
  await open(page, 'niveau-a-bulle/');
  await page.click('[data-level-demo]');
  assert.equal(await page.isVisible('[data-demo-badge]'), true);
  assert.match(await page.textContent('[data-level-message]'), /Aucun angle réel/);
  assert.equal(await page.evaluate(() => document.activeElement.matches('[data-bubble]')), true);
  await page.keyboard.press('Home');
  assert.equal(await page.textContent('[data-level-label]'), 'De niveau');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowLeft');
  assert.equal(await page.textContent('[data-level-label]'), 'Hors niveau');
  assert.match(await page.getAttribute('[data-level-visual]', 'aria-label'), /^Démonstration/);
  // Echte modus met gesimuleerde orientatie-events
  await page.click('[data-level-start]');
  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta: null, gamma: null })));
  await page.waitForTimeout(200);
  assert.notEqual(await page.textContent('[data-level-label]'), 'De niveau');
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta: 0.2, gamma: -0.1 }))); await page.waitForTimeout(80); }
  assert.equal(await page.textContent('[data-level-label]'), 'De niveau');
  assert.equal(await page.isVisible('[data-demo-badge]'), false);
  assert.equal(await page.isVisible('[data-level-calibrate]'), true);
  // gevoeligheid: 0,3° is binnen 0,5° maar buiten 0,2°
  await page.selectOption('[data-level-tolerance]', '0.2');
  for (let i = 0; i < 8; i++) { await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta: 0.3, gamma: 0 }))); await page.waitForTimeout(80); }
  assert.equal(await page.textContent('[data-level-label]'), 'Presque de niveau');
  // stoppen
  await page.click('[data-level-stop]');
  assert.equal(await page.textContent('[data-level-label]'), 'Pas encore de mesure');
  assert.equal(await page.isVisible('[data-level-start]'), true);
  assert.equal(await page.evaluate(() => document.activeElement.matches('[data-level-start]')), true);
  await page.close();
});

test('geen externe verzoeken, cookies of opslag zonder GA4-ID', { skip }, async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const hosts = new Set();
  page.on('request', r => hosts.add(new URL(r.url()).host));
  for (const slug of PAGES) await page.goto(`${server.base}/${slug}`);
  assert.deepEqual([...hosts], [new URL(server.base).host]);
  assert.deepEqual(await ctx.cookies(), []);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  assert.equal(existsSync(path.join(server.site.web, 'assets/js/ui/consent.js')), true);
  await ctx.close();
});

test('prefers-reduced-motion wordt gerespecteerd', { skip }, async () => {
  const css = readFileSync(path.join(server.site.web, 'assets/css/site.css'), 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('preview: overal noindex, robots blokkeert alles, markering niet-uploaden', { skip }, async () => {
  const srv = await startStatic('preview');
  try {
    const page = await browser.newPage();
    for (const slug of PAGES) {
      await page.goto(`${srv.base}/${slug}`);
      assert.equal(await page.getAttribute('meta[name=robots]', 'content'), 'noindex, nofollow', slug);
      assert.equal(await page.getAttribute('meta[name=calcubati-build]', 'content'), 'preview', slug);
    }
    assert.match(await (await fetch(srv.base + '/robots.txt')).text(), /Disallow: \/\n/);
    assert.equal(existsSync(path.join(srv.site.dir, 'PREVIEW-NIET-UPLOADEN.txt')), true);
    await page.close();
  } finally { srv.stop(); }
});

test('echte 404-status voor onbekende pagina', { skip }, async () => {
  const res = await fetch(server.base + '/bestaat-niet/');
  assert.equal(res.status, 404);
  assert.match(await res.text(), /Page introuvable/);
});

test('meetpunten: één calculate per paginaweergave, alleen na invoer, zonder invoerwaarden', { skip }, async () => {
  const page = await browser.newPage();
  await page.addInitScript(() => { window.__m = []; document.addEventListener('calcubati:measure', e => window.__m.push(e.detail)); });
  await page.goto(`${server.base}/calcul-carrelage/`);
  await page.waitForTimeout(300);
  const calc = (arr) => arr.filter(x => x.name === 'calculate');
  assert.equal(calc(await page.evaluate(() => window.__m)).length, 0, 'standaardwaarden tellen niet');
  await page.fill('#length', '5'); await page.waitForTimeout(400);
  await page.fill('#width', '4'); await page.waitForTimeout(400);
  const m = await page.evaluate(() => window.__m);
  const c = calc(m);
  assert.equal(c.length, 1, 'precies één calculate per paginaweergave');
  assert.deepEqual(Object.keys(c[0].params), ['page_path']);
  // UX-funnel-events (calculator_start/calculator_result/materials_view/...) zijn toegevoegd;
  // ze mogen nooit invoerwaarden of persoonsgegevens bevatten, alleen vaste sleutels.
  const allowed = new Set(['page_path', 'market', 'calculator', 'material_category', 'affiliate_partner', 'quote_category', 'link_path']);
  for (const ev of m) for (const k of Object.keys(ev.params)) assert.ok(allowed.has(k), 'onverwachte parameter: ' + k);
  await page.click('a[data-next-step]');
  await page.close();
});

test('afdrukknop roept window.print aan', { skip }, async () => {
  const page = await browser.newPage();
  await page.addInitScript(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await page.goto(`${server.base}/calcul-peinture/`);
  await page.click('[data-print]');
  assert.equal(await page.evaluate(() => window.__printed), 1);
  await page.close();
});

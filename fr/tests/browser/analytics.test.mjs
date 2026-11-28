// No requests reach Google: the loader is intercepted. Verifies consent and queued commands, not GA4 receipt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { chromePath, startStatic } from './helpers.mjs';
const chrome = chromePath();
const skip = chrome ? false : 'Chrome niet gevonden';
const ID = 'G-TESTCB1234';
const KEY = 'calcubati-consent-v2';
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
let browser, server;
test.before(async () => { if (skip) return; browser = await chromium.launch({ executablePath: chrome }); server = await startStatic('prod-ga4'); });
test.after(async () => { await browser?.close(); server?.stop(); });
async function setup() {
  const context = await browser.newContext();
  const requests = [];
  await context.route('https://**/*', async route => {
    requests.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* Google loader intercepted: no external collection. */' });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  return { context, page, requests };
}
const commands = page => page.evaluate(() => (window.dataLayer || []).map(args => Array.from(args)));

test('GA4: zonder keuze en na weigering geen Google-verzoeken; calculator blijft werken', { skip }, async () => {
  const { context, page, requests } = await setup();
  try {
    await page.goto(server.base + '/calcul-carrelage/');
    await page.waitForSelector('.consent');
    assert.equal(requests.length, 0);
    assert.deepEqual(await context.cookies(), []);
    assert.equal((await commands(page))[0][2].analytics_storage, 'denied');
    await page.click('[data-c="refuse"]');
    await page.reload();
    assert.equal(await page.locator('.consent').count(), 0);
    await page.fill('#length', '5'); await page.waitForTimeout(400);
    assert.equal(await page.getAttribute('#resultat', 'data-state'), 'ready');
    assert.equal(requests.length, 0);
    assert.deepEqual(await context.cookies(), []);
    assert.equal((await commands(page)).filter(c => ['config', 'event'].includes(c[0])).length, 0);
  } finally { await context.close(); }
});

test('GA4: accepteren laadt een keer; advertentietoestemming blijft denied; URLs en events zijn schoon', { skip }, async () => {
  const { context, page, requests } = await setup();
  try {
    await page.goto(server.base + '/calcul-carrelage/?email=secret@example.com#private', { referer: 'https://referrer.test/page?email=secret@example.com' });
    await page.click('[data-c="accept"]');
    await page.waitForFunction(() => window.__cfGa);
    let queue = await commands(page);
    const config = queue.find(c => c[0] === 'config');
    assert.equal(config[1], ID);
    assert.equal(config[2].page_location, server.base + '/calcul-carrelage/');
    assert.equal(config[2].page_referrer, 'https://referrer.test/page');
    const update = queue.find(c => c[0] === 'consent' && c[1] === 'update')[2];
    assert.deepEqual(update, { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    await page.fill('#length', '5'); await page.waitForTimeout(400);
    await page.fill('#width', '4'); await page.waitForTimeout(400);
    await page.evaluate(() => {
      document.dispatchEvent(new CustomEvent('calcubati:measure', { detail: { name: 'calculate', params: { email: 'secret@example.com', value: 42 } } }));
      document.dispatchEvent(new CustomEvent('calcubati:measure', { detail: { name: 'next_step', params: { link_path: '/calcul-peinture/?email=secret@example.com#private' } } }));
      document.dispatchEvent(new CustomEvent('calcubati:measure', { detail: { name: 'unknown', params: { email: 'secret@example.com' } } }));
    });
    queue = await commands(page);
    const events = queue.filter(c => c[0] === 'event');
    assert.equal(events.filter(c => c[1] === 'calculate').length, 2); // One real calculation, one deliberate sanitization probe.
    assert.deepEqual(Object.keys(events.find(c => c[1] === 'calculate')[2]).sort(), ['calculator', 'market', 'page_path']);
    assert.deepEqual(Object.keys(events.find(c => c[1] === 'calculator_result')[2]).sort(), ['calculator', 'calculator_id', 'market', 'page_path']);
    assert.equal(events.at(-1)[2].link_path, '/calcul-peinture/');
    assert.ok(!JSON.stringify(queue).includes('secret@example.com'));
    await page.click('[data-consent-reset]'); await page.click('[data-c="accept"]');
    assert.equal((await commands(page)).filter(c => c[0] === 'config').length, 1);
    assert.equal(requests.length, 1);
    assert.ok(requests[0].includes(ID));
  } finally { await context.close(); }
});

test('GA4: toestemming intrekken verwijdert cookies en stopt meting na herladen', { skip }, async () => {
  const { context, page, requests } = await setup();
  try {
    await page.goto(server.base + '/calcul-carrelage/');
    await page.click('[data-c="accept"]');
    await page.waitForFunction(() => window.__cfGa);
    await context.addCookies([{ name: '_ga', value: 'test', url: server.base }, { name: '_ga_TESTCB1234', value: 'test', url: server.base }]);
    await page.click('[data-consent-reset]');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.c), 'refuse');
    await Promise.all([page.waitForNavigation(), page.click('[data-c="refuse"]')]);
    assert.equal(JSON.parse(await page.evaluate(key => localStorage.getItem(key), KEY)).value, 'denied');
    assert.equal((await context.cookies()).filter(c => c.name.startsWith('_ga')).length, 0);
    assert.equal(requests.length, 1);
    assert.equal((await commands(page)).filter(c => c[0] === 'config').length, 0);
    await page.fill('#length', '6'); await page.waitForTimeout(400);
    assert.equal((await commands(page)).filter(c => c[0] === 'event').length, 0);
  } finally { await context.close(); }
});

test('GA4: verlopen keuze vraagt opnieuw; blokkering van Google breekt de calculator niet', { skip }, async () => {
  const { context, page } = await setup();
  try {
    await context.addInitScript(({ key }) => localStorage.setItem(key, JSON.stringify({ value: 'granted', at: Date.now() - 181 * 86400000 })), { key: KEY });
    await page.goto(server.base + '/calcul-carrelage/');
    assert.equal(await page.locator('.consent').count(), 1);
    await context.unroute('https://**/*');
    await context.route('https://**/*', route => route.abort('blockedbyclient'));
    await page.click('[data-c="accept"]');
    await page.fill('#length', '7'); await page.waitForTimeout(400);
    assert.equal(await page.getAttribute('#resultat', 'data-state'), 'ready');
  } finally { await context.close(); }
});

test('GA4: Franse privacytekst en toegankelijke banner zonder mobiele overloop', { skip }, async () => {
  const { context, page } = await setup();
  try {
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(server.base + '/confidentialite/');
      assert.ok(await page.getByText('Google Analytics 4 (Google Ireland Ltd)', { exact: false }).count());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    await page.addScriptTag({ content: axeSource });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map(v => v.id));
    assert.deepEqual(violations, []);
  } finally { await context.close(); }
});

test('offerteknop: categorie schakelt mee; klik meet alleen pad + categorie, pas na toestemming', { skip }, async () => {
  const { context, page, requests } = await setup();
  try {
    await page.goto(server.base + '/calcul-isolation/');
    const href = () => page.getAttribute('[data-quote-cta]', 'href');
    assert.equal(await href(), 'https://www.viteundevis.com/in/?pid=2738&c=153');
    assert.equal(await page.getAttribute('[data-quote-cta]', 'rel'), 'sponsored noopener');
    await page.selectOption('[name=part]', 'murs');
    assert.equal(await href(), 'https://www.viteundevis.com/in/?pid=2738&c=12');
    await page.click('label:has(input[name=mode][value=fenetre])');
    assert.equal(await href(), 'https://www.viteundevis.com/in/?pid=2738&c=72');
    // Zonder keuze: klik opent de partner, maar er wordt niets gemeten of naar Google gestuurd.
    const [popup1] = await Promise.all([context.waitForEvent('page'), page.click('[data-quote-cta]')]);
    await popup1.close();
    assert.equal((await commands(page)).filter(c => c[0] === 'event').length, 0);
    assert.ok(requests.every(u => !u.includes('googletagmanager')));
    // Met toestemming: één lead_cta_click met alleen pad, markt, calculator en categorienummer.
    await page.click('[data-c="accept"]');
    await page.waitForFunction(() => window.__cfGa);
    const [popup2] = await Promise.all([context.waitForEvent('page'), page.click('[data-quote-cta]')]);
    await popup2.close();
    const ev = (await commands(page)).filter(c => c[0] === 'event' && c[1] === 'lead_cta_click');
    assert.equal(ev.length, 1);
    assert.deepEqual(ev[0][2], { page_path: '/calcul-isolation/', market: 'fr', calculator: 'calcul-isolation', quote_category: '72' });
    // Ongeldige categorie wordt niet doorgestuurd.
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('calcubati:measure', { detail: { name: 'lead_cta_click', params: { quote_category: 'secret@example.com' } } })));
    assert.equal((await commands(page)).filter(c => c[0] === 'event' && c[1] === 'lead_cta_click').length, 1);
  } finally { await context.close(); }
});

test('materialen: gegroepeerde m² en late Analytics-toestemming', { skip }, async () => {
  const { context, page } = await setup();
  try {
    await page.goto(server.base + '/calcul-carrelage/');
    await page.fill('#length', '35');
    await page.fill('#width', '35');
    const list = page.locator('.krt-materials');
    await page.waitForFunction(() => /4\s900\skg/.test(document.querySelector('.krt-materials')?.textContent || '')  /* herstel 28-11: lijst toont de motorwaarde (zelfde opmaak als het resultaat) */);
    await list.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const rect = document.querySelector('.krt-materials').getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > 0;
    });
    assert.equal((await commands(page)).filter(c => c[0] === 'event').length, 0);
    await page.click('[data-c="accept"]');
    await page.waitForFunction(() => window.dataLayer.some(args => args[0] === 'event' && args[1] === 'materials_view'));
    assert.ok(await list.isVisible());
    const events = (await commands(page)).filter(c => c[0] === 'event');
    for (const name of ['calculator_start', 'calculator_result', 'materials_view']) {
      const matching = events.filter(c => c[1] === name);
      assert.equal(matching.length, 1, name);
      assert.equal(matching[0][2].market, 'fr');
      assert.equal(matching[0][2].calculator_id, 'calcul-carrelage');
    }
  } finally {
    await context.close();
  }
});

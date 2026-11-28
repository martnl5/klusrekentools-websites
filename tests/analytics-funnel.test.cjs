'use strict';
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
const NL = path.join(K, 'nl/public_html');

function chromePath() { const c = [process.env.CHROME_PATH, process.env.KRT_CHROME, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean); return c.find((p) => existsSync(p)) || undefined; }
async function waitFor(url) { for (let i = 0; i < 80; i++) { try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 100)); } } throw new Error('server start failed'); }
async function withServer(fn) { const port = 20700 + Math.floor(Math.random() * 200); const proc = spawn(process.execPath, [path.join(FR, 'scripts/serve.mjs'), '--dir', NL, '--port', String(port)], { stdio: 'ignore' }); const base = `http://127.0.0.1:${port}`; try { await waitFor(base + '/'); await fn(base); } finally { proc.kill(); } }

async function setup(browser, base, consent) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript((c) => {
    window.__events = [];
    window.gtag = function () { window.__events.push(Array.from(arguments)); };
    try { localStorage.setItem('klusrekentools_consent_v1', c); } catch (_) {}
  }, consent);
  await page.route('**/*', (r) => { const u = r.request().url(); if (u.includes('googletagmanager') || u.includes('google-analytics')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
  await page.goto(base + '/laminaat-berekenen/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#laminateForm');
  await page.waitForTimeout(300);
  return { ctx, page };
}
const names = (page) => page.evaluate(() => window.__events.filter((e) => e[0] === 'event').map((e) => e[1]));
const paramsOf = (page, name) => page.evaluate((n) => window.__events.filter((e) => e[0] === 'event' && e[1] === n).map((e) => e[2]), name);

test('funnel zonder consent: geen nieuwe events', async () => {
  const b = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
  try { await withServer(async (base) => {
    const { ctx, page } = await setup(b, base, 'denied');
    await page.fill('#length', '6'); await page.click('#laminateForm button[type="submit"]');
    await page.waitForTimeout(400);
    const n = await names(page);
    for (const ev of ['calculator_start', 'calculator_result', 'materials_view', 'material_category_click']) assert.ok(!n.includes(ev), 'geen ' + ev + ' zonder consent');
    await ctx.close();
  }); } finally { await b.close(); }
});

test('funnel met consent: start eenmalig, een result per berekening, materials_view eenmalig, leesbare lijst', async () => {
  const b = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
  try { await withServer(async (base) => {
    const { ctx, page } = await setup(b, base, 'granted');
    let n = await names(page);
    assert.ok(!n.includes('calculator_result'), 'geen autonoom resultaat bij laden');
    assert.ok(!n.includes('calculator_start'), 'geen start zonder interactie');
    await page.fill('#length', '6');
    await page.click('#laminateForm button[type="submit"]');
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('.krt-materials')?.scrollIntoView());
    await page.waitForTimeout(400);
    n = await names(page);
    assert.equal(n.filter((x) => x === 'calculator_start').length, 1, 'start eenmalig');
    assert.ok(n.includes('calculator_result'), 'resultaat gemeten');
    assert.equal(n.filter((x) => x === 'materials_view').length, 1, 'materials_view eenmalig');
    // herberekening: nog steeds hoogstens één materials_view
    await page.fill('#length', '8'); await page.click('#laminateForm button[type="submit"]');
    await page.waitForTimeout(400);
    n = await names(page);
    assert.equal(n.filter((x) => x === 'materials_view').length, 1, 'materials_view blijft eenmalig na herberekening');
    // herstel 28-11: precies één calculator_result per bewuste berekening (2 berekeningen → 2 events)
    assert.equal(n.filter((x) => x === 'calculator_result').length, 2, 'een resultaat per berekening');
    // materialen staan direct leesbaar in de lijst; er is geen uitklapknop meer
    assert.equal(await page.locator('.krt-material-btn').count(), 0, 'geen uitklapknop');
    assert.ok(await page.locator('.krt-material-row .krt-material-qty').first().isVisible(), 'hoeveelheid direct zichtbaar');
    const resP = await paramsOf(page, 'calculator_result');
    assert.equal(resP[0].market, 'nl');
    assert.equal(resP[0].calculator_id, 'laminaat');
    const startP = await paramsOf(page, 'calculator_start');
    assert.equal(startP[0].market, 'nl', 'start draagt markt');
    await ctx.close();
  }); } finally { await b.close(); }
});
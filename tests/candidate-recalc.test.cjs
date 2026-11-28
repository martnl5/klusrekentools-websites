'use strict';
const test = require('node:test');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const K = path.join(__dirname, '..');
const FR = path.join(K, 'fr');
// Playwright uit fr/node_modules (repo, CI), anders uit de lokale map Website/France.
const PW = [path.join(K, 'fr', 'node_modules/playwright-core'), path.join(K, '..', 'France', 'node_modules/playwright-core')].find((p) => existsSync(p)) || 'playwright-core';
const { chromium } = require(PW);
const assert = require('node:assert');

function chromePath() { const c = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean); return c.find((p) => existsSync(p)) || undefined; }
async function waitFor(url) { for (let i = 0; i < 80; i++) { try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 100)); } } throw new Error('server start failed'); }
async function withServer(dir, fn) { const port = 20100 + Math.floor(Math.random() * 300); const proc = spawn(process.execPath, [path.join(FR, 'scripts/serve.mjs'), '--dir', dir, '--port', String(port)], { stdio: 'ignore' }); const base = `http://127.0.0.1:${port}`; try { await waitFor(base + '/'); await fn(base); } finally { proc.kill(); } }
async function openPage(browser, base, slug) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('dialog', (d) => d.dismiss());
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (r) => { const u = r.request().url(); if (u.includes('googletagmanager') || u.includes('google-analytics')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); return r.continue(); });
  await page.addInitScript(() => {
    try {
      const v = JSON.stringify({ value: 'denied', at: Date.now() });
      localStorage.setItem('klusrekentools_consent_v1', v);
      localStorage.setItem('heimwerkrechner_consent_v1', v);
    } catch (_) {}
  });
  await page.goto(base + '/' + slug + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button[data-analytics-action="calculate"], #laminateForm, #tileForm, #klinkerForm', { timeout: 15000 });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}
const BTN = 'button[data-analytics-action="calculate"]';
async function calc(page) { await page.click(BTN); await page.waitForTimeout(250); }
async function materialsText(page) { return (await page.textContent('.krt-materials')) || ''; }
async function materialsHidden(page) { return page.evaluate(() => { const b = document.querySelector('.krt-materials'); return !b || b.hidden; }); }

// beton: 5x4x0.10 -> 2,20 m³ ; 10x4x0.10 -> 4,40 m³ ; 0 -> lijst weg
for (const m of ['nl', 'be', 'de']) {
  const slug = m === 'de' ? 'beton-berechnen' : 'beton-berekenen';
  test(`${m} beton: lijst volgt herberekening en wist bij ongeldig`, async () => {
    const b = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
    try { await withServer(path.join(K, m, 'public_html'), async (base) => {
      const { ctx, page, errors } = await openPage(b, base, slug);
      await page.fill('#lengte', '5'); await page.fill('#breedte', '4'); await page.fill('#diepte', '0.10');
      await calc(page);
      await page.waitForSelector('.krt-materials:not([hidden])');
      let t = await materialsText(page);
      assert.ok(/2[.,]2/.test(t), 'eerste lijst 2,20 m³: ' + t);
      await page.fill('#lengte', '10'); await calc(page);
      await page.waitForFunction(() => /4[.,]4/.test(document.querySelector('.krt-materials')?.textContent || ''));
      t = await materialsText(page);
      assert.ok(/4[.,]4/.test(t), 'herberekening 4,40 m³: ' + t);
      assert.ok(!/2[.,]20? m³/.test(t), 'oude 2,20 mag niet blijven staan: ' + t);
      await page.fill('#lengte', '0'); await calc(page);
      await page.waitForFunction(() => { const b = document.querySelector('.krt-materials'); return !b || b.hidden; });
      assert.ok(await materialsHidden(page), 'lijst weg bij ongeldige invoer');
      assert.deepEqual(errors, []);
      await ctx.close();
    }); } finally { await b.close(); }
  });
}

test('nl verf: lijst volgt herberekening', async () => {
  const b = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
  try { await withServer(path.join(K, 'nl/public_html'), async (base) => {
    const { ctx, page, errors } = await openPage(b, base, 'verf-berekenen');
    await page.fill('#oppervlakte', '20'); await calc(page);
    await page.waitForSelector('.krt-materials:not([hidden])');
    const first = await materialsText(page);
    await page.fill('#oppervlakte', '40'); await calc(page);
    await page.waitForTimeout(300);
    const second = await materialsText(page);
    assert.notEqual(first, second, 'verflijst moet wijzigen bij verdubbeling oppervlak');
    assert.deepEqual(errors, []);
    await ctx.close();
  }); } finally { await b.close(); }
});

test('nl metselwerk: lijst volgt herberekening', async () => {
  const b = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox'] });
  try { await withServer(path.join(K, 'nl/public_html'), async (base) => {
    const { ctx, page, errors } = await openPage(b, base, 'metselwerk-berekenen');
    await page.fill('#lengte', '5'); await page.fill('#hoogte', '2'); await calc(page);
    await page.waitForSelector('.krt-materials:not([hidden])');
    const first = await materialsText(page);
    await page.fill('#lengte', '10'); await calc(page);
    await page.waitForTimeout(300);
    const second = await materialsText(page);
    assert.notEqual(first, second, 'metselwerklijst moet wijzigen bij verdubbeling lengte');
    assert.deepEqual(errors, []);
    await ctx.close();
  }); } finally { await b.close(); }
});
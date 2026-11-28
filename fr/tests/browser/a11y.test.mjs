// Toegankelijkheidscontrole met axe-core (WCAG 2.0/2.1 A + AA-regels), ook in interactieve toestanden.
// Let op: geautomatiseerde controle dekt maar een deel van WCAG; dit is geen conformiteitsverklaring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { chromePath, startStatic, PAGES } from './helpers.mjs';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const chrome = chromePath();
const skip = chrome ? false : 'Chrome niet gevonden';
let browser, server;
test.before(async () => { if (skip) return; browser = await chromium.launch({ executablePath: chrome }); server = await startStatic('prod'); });
test.after(async () => { await browser?.close(); server?.stop(); });

async function axe(page) {
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } }));
  return res.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')}`);
}

for (const [w, h] of [[390, 844], [768, 1024], [1280, 900]]) {
  test(`axe: alle pagina's (${w}px)`, { skip }, async () => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    for (const slug of PAGES) {
      await page.goto(`${server.base}/${slug}`); await page.waitForTimeout(300);
      assert.deepEqual(await axe(page), [], slug);
    }
    await page.close();
  });
}

test('axe: interactieve toestanden', { skip }, async () => {
  const page = await browser.newPage();
  const base = server.base + '/';
  await page.goto(base + 'calcul-carrelage/'); await page.fill('#width', 'x'); await page.click('button[type=submit]');
  assert.deepEqual(await axe(page), [], 'foutmeldingen');
  const leads = await startStatic('prod-leads');
  try {
    await page.goto(leads.base + '/calcul-carrelage/'); await page.click('[data-lead-open]'); await page.waitForTimeout(300);
    assert.deepEqual(await axe(page), [], 'drawer open (leads aan)');
  } finally { leads.stop(); }
  await page.goto(base + 'niveau-a-bulle/'); await page.click('[data-level-demo]');
  assert.deepEqual(await axe(page), [], 'waterpasdemo');
  await page.goto(base + 'calcul-isolation/'); await page.check('input[name=mode][value="fenetre"]');
  assert.deepEqual(await axe(page), [], 'vitrage');
  await page.goto(base + 'simulateur-pompe-a-chaleur/'); await page.click('.krt-advanced-toggle'); await page.fill('#persons', '2'); await page.fill('#rfr', '30000'); await page.fill('#dwellingAge', '30'); await page.waitForTimeout(400);
  assert.deepEqual(await axe(page), [], 'pac');
  await page.click('.nav-desktop .nav-drop summary');
  assert.deepEqual(await axe(page), [], 'navigatie open');
  await page.goto(base + 'calcul-papier-peint/'); await page.click('[data-row-add]'); await page.check('input[name=pattern][value="offset"]'); await page.click('.krt-advanced-toggle'); await page.fill('#rollLength', '2');
  assert.deepEqual(await axe(page), [], 'papier peint met fout');
  await page.goto(base + 'calcul-plinthes/'); await page.check('input[name=mode][value="walls"]');
  assert.deepEqual(await axe(page), [], 'plinthes wandmodus');
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(base + 'calcul-carrelage/'); await mobile.click('.nav-mobile summary');
  assert.deepEqual(await axe(mobile), [], 'mobiel menu');
  await mobile.close();
  await page.close();
});

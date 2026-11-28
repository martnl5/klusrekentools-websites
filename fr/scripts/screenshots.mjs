// Screenshots voor visuele controle op 360/390/768/1440 px (productiebuild met testdomein, leads uit).
// Gebruik: node scripts/screenshots.mjs  → qa/screenshots/<pagina>-<breedte>.png (+ -volledig.png)
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath, startStatic, root } from '../tests/browser/helpers.mjs';

const pages = [
  ['', 'home'], ['sols-et-murs/', 'hub-sols-et-murs'], ['renovation-energetique/', 'hub-energie'],
  ['calculer-surface-m2/', 'gids-surface'], ['calcul-carrelage/', 'carrelage'], ['calcul-papier-peint/', 'papier-peint'],
  ['simulateur-pompe-a-chaleur/', 'pompe-a-chaleur'], ['aides-renovation/', 'aides-tabellen'], ['a-propos/', 'a-propos'],
];
const sizes = [360, 390, 768, 1440];
const out = path.join(root, 'qa', 'screenshots');
await mkdir(out, { recursive: true });
const server = await startStatic('prod');
const browser = await chromium.launch({ executablePath: chromePath() });
try {
  for (const w of sizes) {
    const page = await browser.newPage({ viewport: { width: w, height: w < 800 ? 844 : 900 } });
    for (const [slug, name] of pages) {
      await page.goto(`${server.base}/${slug}`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(out, `${name}-${w}.png`) });
      await page.screenshot({ path: path.join(out, `${name}-${w}-volledig.png`), fullPage: true });
    }
    await page.close();
  }
} finally { await browser.close(); server.stop(); }
console.log(`Screenshots (${pages.length} pagina's × ${sizes.length} breedtes) in qa/screenshots`);

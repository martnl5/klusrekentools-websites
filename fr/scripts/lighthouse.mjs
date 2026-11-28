// Meet Lighthouse-scores op representatieve pagina's (lokale previewserver, geen compressie).
// Gebruik: npm run lighthouse   (productiebuild met testdomein in een tijdelijke map; CHROME_PATH instelbaar)
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromePath, startStatic, root } from '../tests/browser/helpers.mjs';

const pages = ['', 'sols-et-murs/', 'calculer-surface-m2/', 'calcul-carrelage/', 'calcul-papier-peint/', 'calcul-paves/', 'simulateur-pompe-a-chaleur/', 'calcul-isolation/', 'aides-renovation/', 'niveau-a-bulle/'];
const server = await startStatic('prod');
const chrome = await chromeLauncher.launch({ chromePath: chromePath(), chromeFlags: ['--headless=new', '--no-sandbox'] });
const rows = [];
try {
  for (const formFactor of ['mobile', 'desktop']) {
    for (const slug of pages) {
      const config = formFactor === 'desktop' ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined;
      const { lhr } = await lighthouse(`${server.base}/${slug}`, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, config);
      const s = Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, Math.round(c.score * 100)]));
      const failed = Object.values(lhr.audits).filter(a => a.score !== null && a.score < 1 && a.scoreDisplayMode === 'binary').map(a => a.id);
      rows.push({ formFactor, page: '/' + slug, ...s, lcp: lhr.audits['largest-contentful-paint'].displayValue, cls: lhr.audits['cumulative-layout-shift'].displayValue, failed });
      console.log(formFactor, '/' + slug, s, failed.join(','));
    }
  }
} finally { await chrome.kill(); server.stop(); }
await mkdir(path.join(root, 'qa'), { recursive: true });
await writeFile(path.join(root, 'qa/lighthouse.json'), JSON.stringify({ date: new Date().toISOString(), lighthouse: (await import('lighthouse/package.json', { with: { type: 'json' } })).default.version, conditions: 'Lokale Node-previewserver (http, zonder gzip/brotli), headless Chrome, standaard Lighthouse-throttling (mobiel: gesimuleerde 4G + CPU 4×; desktop-preset).', rows }, null, 2));

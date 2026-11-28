// Genereert src/assets/img/og-calcubati.png (1200×630) met de lokale lettertypen. Gebruik: node scripts/og-image.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath, root } from '../tests/browser/helpers.mjs';
import config from '../src/site.config.mjs';

// Naam, ondertitel en slogan komen uit de siteconfiguratie, zodat de deelafbeelding
// gelijk blijft met de pagina en og:image:alt.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const font = f => readFileSync(path.join(root, 'src/assets/fonts', f)).toString('base64');
const html = `<!doctype html><html><head><style>
@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${font('bricolage-grotesque-latin-700-normal.woff2')}) format('woff2')}
@font-face{font-family:I;font-weight:400;src:url(data:font/woff2;base64,${font('inter-latin-400-normal.woff2')}) format('woff2')}
@font-face{font-family:M;font-weight:700;src:url(data:font/woff2;base64,${font('space-mono-latin-700-normal.woff2')}) format('woff2')}
html,body{margin:0;width:1200px;height:630px}
body{background:#0a2a5e;background-image:linear-gradient(rgba(143,176,255,.14) 1px,transparent 1px),linear-gradient(90deg,rgba(143,176,255,.14) 1px,transparent 1px);background-size:30px 30px;color:#fff;font-family:I;display:flex;flex-direction:column;justify-content:center;padding:0 90px;box-sizing:border-box}
.brand{display:flex;align-items:center;gap:30px;margin-bottom:22px}.k{font:400 30px I;color:#c9d6e8;margin-top:8px}
h1{font:700 104px/1 B;margin:0;letter-spacing:-2px}
.t{font:700 44px B;color:#e9a23b;margin:0 0 34px}
.f{font:700 30px M;background:#061c45;border:2px dashed #3d64a8;border-radius:14px;padding:18px 24px;display:inline-block;color:#dbe4f0}
.f b{color:#8fb0ff}
</style></head><body><div class="brand"><svg viewBox="0 0 32 32" width="96" height="96"><rect x="1" y="1" width="30" height="30" rx="8" fill="#1f4fd8"/><path d="M6 9.5h20" stroke="#e9a23b" stroke-width="2.4" stroke-linecap="round"/><path d="M6 9.5v3M11 9.5v2M16 9.5v3M21 9.5v2M26 9.5v3" stroke="#e9a23b" stroke-width="1.6" stroke-linecap="round"/><g fill="#fff"><rect x="6" y="16.5" width="9" height="4.6" rx="1"/><rect x="16.6" y="16.5" width="9.4" height="4.6" rx="1"/><rect x="6" y="22.7" width="4" height="4.6" rx="1"/><rect x="11.6" y="22.7" width="9" height="4.6" rx="1"/><rect x="22.2" y="22.7" width="3.8" height="4.6" rx="1"/></g></svg><div><h1>${esc(config.siteName)}</h1><div class="k">${esc(config.subtitle)}</div></div></div><p class="t">${esc(config.tagline)}</p>
<div><span class="f">lés = ⌈ largeur ÷ <b>0,53</b> ⌉ → rouleaux</span></div></body></html>`;

const browser = await chromium.launch({ executablePath: chromePath() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, 'src/assets/img/og-calcubati.png') });
await browser.close();
console.log('og-calcubati.png geschreven');

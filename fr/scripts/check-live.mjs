// Controle NA upload (alleen lezen, wijzigt niets): npm run check:live
//   node scripts/check-live.mjs                       → https://calcubati.fr (uit site.production.json)
//   node scripts/check-live.mjs --origin <url> --local → lokale test zonder HTTPS-/www-redirects
// Controleert statuscodes, redirects, robots.txt, sitemap, canonical, 404, headers en dat /api/ dicht is.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = n => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const local = argv.includes('--local');
const prodCfg = JSON.parse(await readFile(path.join(root, 'site.production.json'), 'utf8'));
const canonicalOrigin = prodCfg.origin.replace(/\/$/, '');
const base = (opt('origin') || canonicalOrigin).replace(/\/$/, '');
const results = [];
const check = (ok, label, detail = '') => { results.push(ok); console.log(`${ok ? '✔' : '✘'} ${label}${detail ? ` — ${detail}` : ''}`); };
const get = (url, init = {}) => fetch(url, { redirect: 'manual', ...init }).catch(e => ({ status: 0, error: e, headers: new Headers(), text: async () => '' }));

const home = await get(base + '/');
check(home.status === 200, `GET ${base}/ → 200`, `status ${home.status}${home.error ? ' ' + home.error.cause?.code : ''}`);
const html = home.status === 200 ? await home.text() : '';
check(html.includes(`<link rel="canonical" href="${canonicalOrigin}/">`), 'canonical van de homepage', canonicalOrigin + '/');
check(/<meta name="calcubati-build" content="production">/.test(html) && !/noindex/.test(html), 'productiebuild zonder noindex');

if (!local) {
  const host = new URL(canonicalOrigin).hostname;
  const alt = host.startsWith('www.') ? host.slice(4) : `www.${host}`;
  for (const u of [`http://${host}/`, `https://${alt}/`, `http://${alt}/`]) {
    const r = await get(u);
    const loc = r.headers.get('location') || '';
    let final = loc;
    let hops = 1;
    if ([301, 308].includes(r.status) && loc && !loc.startsWith(canonicalOrigin + '/')) {
      const second = await get(new URL(loc, u).href);
      final = second.headers.get('location') || '';
      hops++;
      if (![301, 308].includes(second.status)) final = '';
    }
    check([301, 308].includes(r.status) && final === canonicalOrigin + '/', `${u} → ${canonicalOrigin}/`, `${hops} redirect(s), status ${r.status} ${loc}`);
  }
  for (const [from, to] of [['/index.html', '/'], ['/calcul-carrelage/index.html', '/calcul-carrelage/'], ['/calcul-carrelage', '/calcul-carrelage/']]) {
    const r = await get(base + from);
    check([301, 308].includes(r.status) && r.headers.get('location') === canonicalOrigin + to,
      `${from} → canonieke HTTPS-URL`, `status ${r.status} ${r.headers.get('location') || ''}`);
  }
}
const robots = await get(base + '/robots.txt');
const robotsText = await robots.text();
check(robots.status === 200 && robotsText.includes(`Sitemap: ${canonicalOrigin}/sitemap.xml`) && /Allow: \//.test(robotsText) && !/Disallow: \/\n/.test(robotsText), 'robots.txt (productie)');
const sm = await get(base + '/sitemap.xml');
const smText = await sm.text();
const locs = [...smText.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
check(sm.status === 200 && locs.length === 21 && locs.every(l => l.startsWith(canonicalOrigin + '/')), 'sitemap.xml met 21 URL\'s op het eigen domein', `${locs.length} URL's`);
let bad = [];
for (const l of locs) { const r = await get(base + new URL(l).pathname); if (r.status !== 200) bad.push(`${new URL(l).pathname} ${r.status}`); }
check(!bad.length, 'alle sitemap-URL\'s → 200', bad.join(', '));
const nf = await get(base + '/deze-pagina-bestaat-niet/');
check(nf.status === 404 && /Page introuvable/.test(await nf.text()), 'onbekend pad → echte 404 met Franse pagina', `status ${nf.status}`);
const api = await get(base + '/api/lead.php');
check(prodCfg.leads?.enabled || api.status === 404, '/api/lead.php niet aanwezig (leads uit)', `status ${api.status}`);
const js = await get(base + '/assets/js/ui/nav.js');
check(js.status === 200, 'JS bereikbaar');
if (!local) {
  check(/no-cache/.test(js.headers.get('cache-control') || ''), '.htaccess actief: JS Cache-Control no-cache', js.headers.get('cache-control') || 'geen header');
  check((home.headers.get('x-content-type-options') || '') === 'nosniff', '.htaccess actief: X-Content-Type-Options', home.headers.get('x-content-type-options') || 'geen header');
}
const og = await get(base + '/assets/img/og-calcubati.png');
check(og.status === 200, 'Open Graph-afbeelding bereikbaar');
const failed = results.filter(r => !r).length;
console.log(failed ? `\n${failed} controle(s) mislukt — zie PRODUCTIECHECK.md (probleemoplossing en rollback).` : '\nAlle controles geslaagd.');
process.exit(failed ? 1 : 0);

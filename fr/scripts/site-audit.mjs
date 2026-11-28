// Statische controle van een build (preview of productie).
//   node scripts/site-audit.mjs                 → dist/preview
//   node scripts/site-audit.mjs dist/production → productie (strengere regels)
// Controleert: statussen van interne links/assets, canonicals, robots, sitemap, indexeerbare URL's, wezen,
// klikdiepte, dubbele metadata, kruimelpad == JSON-LD, FAQ == FAQPage, oude domein-/padresten, preview-resten.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.resolve(root, process.argv[2] || 'dist/preview');
const web = path.join(outDir, 'public_html');
const info = JSON.parse(await readFile(path.join(outDir, 'BUILD.json'), 'utf8'));
const prod = info.mode === 'production';
const origin = info.origin;
const errors = [];
const err = (where, m) => errors.push(`${where}: ${m}`);

const files = [];
async function walk(d) { for (const e of await readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) await walk(p); else files.push(p); } }
await walk(web);
const rel = f => '/' + path.relative(web, f).replace(/\\/g, '/');
const urlPath = f => rel(f).replace(/index\.html$/, '');
const exists = async p => { try { const s = await stat(path.join(web, decodeURIComponent(p))); return s.isDirectory() ? exists(p.replace(/\/?$/, '/index.html')) : true; } catch { return false; } };

const html = files.filter(f => f.endsWith('.html'));
const sitemap = await readFile(path.join(web, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (/<lastmod>/.test(sitemap)) err('sitemap.xml', 'lastmod aanwezig (geen automatische datums)');
const robots = await readFile(path.join(web, 'robots.txt'), 'utf8');
if (prod) {
  if (robots !== `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`) err('robots.txt', 'onverwachte inhoud');
  if (!files.some(f => rel(f) === '/.htaccess')) err('.htaccess', 'ontbreekt');
  try { await stat(path.join(outDir, 'PREVIEW-NIET-UPLOADEN.txt')); err('build', 'previewmarkering in productiemap'); } catch { /* goed */ }
  if (!info.leads && files.some(f => rel(f).startsWith('/api/'))) err('api', 'API aanwezig terwijl leads uit staan');
} else if (!/Disallow: \/\n/.test(robots)) err('robots.txt', 'preview moet alles blokkeren');

const DUTCH = /\b(berekenen|het|een|niet|voor|wordt|jouw|uw|bij de|klussen)\b/; // hoofdlettergevoelig: "Uw" is een Franse vakterm
const pages = new Map();   // pad → { title, desc, h1, indexable, links }
const titles = new Map(), descs = new Map(), primaries = new Map();
for (const f of html) {
  const where = rel(f);
  const s = await readFile(f, 'utf8');
  const p = urlPath(f);
  if (!s.startsWith('<!doctype html>')) err(where, 'doctype');
  if (!s.includes('<html lang="fr-FR"')) err(where, 'lang');
  if (!s.includes('<meta charset="utf-8">')) err(where, 'charset');
  if ((s.match(/<title>/g) || []).length !== 1) err(where, 'aantal <title>');
  if ((s.match(/<h1[ >]/g) || []).length !== 1) err(where, 'aantal <h1>');
  if (/localhost|127\.0\.0\.1/.test(s) && prod) err(where, 'localhost in productie');
  if (/\bTODO\b|lorem ipsum|à renseigner|à compléter/i.test(s) && prod) err(where, 'tijdelijke tekst');
  if (/klusrekentools\.nl\/fr|href="\/fr\/|src="\/fr\//.test(s)) err(where, 'oud /fr/-pad of oude domein-URL');
  const build = s.match(/<meta name="calcubati-build" content="([^"]+)">/)?.[1];
  if (build !== info.mode) err(where, `buildmarkering ${build} ≠ ${info.mode}`);
  const robotsMeta = s.match(/<meta name="robots" content="([^"]+)">/)?.[1] || null;
  const canonical = s.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || null;
  const title = s.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = s.match(/<meta name="description" content="([^"]*)">/)?.[1];
  const h1 = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').trim();
  const is404 = where === '/404.html';
  const indexable = prod ? robotsMeta === null : !is404;
  if (prod && is404 && robotsMeta !== 'noindex') err(where, '404 moet noindex zijn');
  if (prod && !is404 && robotsMeta !== null) err(where, `onverwachte robots-meta ${robotsMeta}`);
  if (!prod && robotsMeta !== 'noindex, nofollow') err(where, 'preview zonder noindex, nofollow');
  if (!is404) {
    if (canonical !== `${origin}${p}`) err(where, `canonical ${canonical} ≠ ${origin}${p}`);
    if (!locs.includes(canonical)) err(where, 'ontbreekt in sitemap');
    if (!desc || desc.length < 70 || desc.length > 170) err(where, `description-lengte ${desc?.length}`);
    if (titles.has(title)) err(where, `dubbele titel met ${titles.get(title)}`); else titles.set(title, where);
    if (descs.has(desc)) err(where, `dubbele description met ${descs.get(desc)}`); else descs.set(desc, where);
    const primary = title.split(/ : | \| /)[0].toLowerCase();
    if (primaries.has(primary)) err(where, `zelfde hoofdonderwerp "${primary}" als ${primaries.get(primary)} (kannibalisatie?)`); else primaries.set(primary, where);
  } else if (canonical) err(where, '404 met canonical');
  if (/hreflang/.test(s)) err(where, 'hreflang zonder bevestigde vertalingen');
  // JSON-LD
  const ld = [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]); } catch { err(where, 'JSON-LD ongeldig'); return {}; } });
  const graph = ld.flatMap(x => x['@graph'] || []);
  if (JSON.stringify(ld).includes('SearchAction')) err(where, 'SearchAction');
  const visibleCrumbs = [...(s.match(/<nav class="breadcrumb"[\s\S]*?<\/nav>/)?.[0] || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim());
  const bl = graph.find(g => g['@type'] === 'BreadcrumbList');
  if (!is404 && p !== '/') {
    if (!bl) err(where, 'BreadcrumbList ontbreekt');
    else {
      const names = bl.itemListElement.map(i => i.name.replace(/&amp;/g, '&'));
      const vis = visibleCrumbs.map(v => v.replace(/&amp;/g, '&'));
      if (JSON.stringify(names) !== JSON.stringify(vis)) err(where, `kruimelpad zichtbaar ${JSON.stringify(vis)} ≠ JSON-LD ${JSON.stringify(names)}`);
      for (const it of bl.itemListElement) if (!locs.includes(it.item)) err(where, `kruimelpad-URL niet in sitemap: ${it.item}`);
    }
  }
  const faqLd = graph.find(g => g['@type'] === 'FAQPage');
  const faqVisible = [...s.matchAll(/<details><summary>([\s\S]*?)<\/summary><p>([\s\S]*?)<\/p><\/details>/g)].length;
  if ((faqLd?.mainEntity.length || 0) !== faqVisible) err(where, 'FAQPage ≠ zichtbare FAQ');
  // Zichtbare tekst: Nederlandse restanten
  const visible = s.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  const nl = visible.match(DUTCH);
  if (nl) err(where, `mogelijk Nederlandse tekst: "${nl[0]}"`);
  // Interne links en assets
  const links = new Set();
  for (const [, href] of s.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#|data:)/.test(href)) continue;
    if (!href.startsWith('/')) { err(where, `relatieve link ${href}`); continue; }
    const clean = href.split('#')[0].split('?')[0];
    if (!(await exists(clean))) err(where, `link of asset bestaat niet: ${href}`);
    if (clean.endsWith('/') || clean.endsWith('.html')) links.add(clean);
  }
  if (/class="calculator"/.test(s) && !/<h2 id="example-title">/.test(s)) err(where, 'calculatorpagina zonder uitgewerkt voorbeeld');
  pages.set(p, { indexable, links, where });
}

// Sitemap bevat alleen indexeerbare pagina's (preview: alles behalve 404).
const expected = [...pages].filter(([, v]) => v.indexable).map(([p]) => origin + p).sort();
if (JSON.stringify([...locs].sort()) !== JSON.stringify(expected)) err('sitemap.xml', `bevat ${locs.length} URL's, verwacht ${expected.length} indexeerbare`);

// Wezen en klikdiepte (vanaf de homepage, via gewone links)
for (const [p, v] of pages) {
  if (p === '/' || p === '/404.html') continue;
  const inbound = [...pages].filter(([q, w]) => q !== p && w.links.has(p));
  if (!inbound.length) err(v.where, 'wees: geen inkomende interne links');
}
const depth = new Map([['/', 0]]);
const queue = ['/'];
while (queue.length) { const p = queue.shift(); for (const l of pages.get(p)?.links || []) if (!depth.has(l) && pages.has(l)) { depth.set(l, depth.get(p) + 1); queue.push(l); } }
for (const [p, v] of pages) if (p !== '/404.html' && !(depth.get(p) <= 3)) err(v.where, `klikdiepte ${depth.get(p) ?? 'onbereikbaar'} > 3`);

// GA alleen via consent.js
for (const f of files.filter(f => f.endsWith('.js'))) { const s = await readFile(f, 'utf8'); if (/googletagmanager/.test(s) && !f.endsWith('consent.js')) err(rel(f), 'GA buiten consent.js'); }

const maxDepth = Math.max(...[...depth.values()]);
console.log(`Site-audit (${info.mode}, ${origin}): ${html.length} HTML-bestanden, ${expected.length} in sitemap, ${files.length} bestanden, max. klikdiepte ${maxDepth}.`);
if (errors.length) { console.error(errors.join('\n')); console.error(`Site-audit: ${errors.length} fout(en).`); process.exit(1); }
console.log('Site-audit: 0 fouten.');

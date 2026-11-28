// Bouwt CalcuBati voor de root van een eigen domein.
//
//   node build.mjs                    → PREVIEW naar dist/preview/ (localhost, overal noindex, robots Disallow)
//   node build.mjs --production       → PRODUCTIE naar dist/production/ op basis van site.production.json
//                                       (stopt met een foutmelding als verplichte gegevens ontbreken)
//   Opties: --config <bestand>  --out <map>  --port <n> (preview-origin)
//           --allow-test-origin (alleen tests: staat een .test-domein toe; nooit voor publicatie)
// Geen externe afhankelijkheden.
import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import cfg from './src/site.config.mjs';
import { layout, abs } from './src/templates/layout.mjs';
import { checkProductionConfig, readProductionConfig } from './scripts/lib/production-config.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = name => argv.includes(`--${name}`);
const opt = name => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const production = flag('production');
const allowTestOrigin = flag('allow-test-origin');
const outDir = path.resolve(root, opt('out') || (production ? 'dist/production' : 'dist/preview'));
const fail = msg => { console.error(`\nBUILD GESTOPT: ${msg}\n`); process.exit(1); };

if (allowTestOrigin && !production) fail('--allow-test-origin hoort alleen bij --production in tests');
if (allowTestOrigin && (path.relative(path.join(root, 'release'), outDir).split(path.sep)[0] !== '..' || outDir === path.join(root, 'dist/production'))) {
  fail('een testbuild mag niet naar release/ of dist/production/ schrijven; geef --out <tijdelijke map>');
}

const warnings = [];
let testOrigin = false;
if (production) {
  const file = path.resolve(root, opt('config') || 'site.production.json');
  const { missing, json, parseError } = await readProductionConfig(file);
  if (missing) fail(`${path.relative(root, file)} bestaat niet. Kopieer site.production.example.json naar site.production.json en vul het definitieve domein en de hostinggegevens in (zie PRODUCTIECHECK.md).`);
  if (parseError) fail(`${path.relative(root, file)} is geen geldige JSON: ${parseError}`);
  const res = checkProductionConfig(json, cfg, { allowTestOrigin });
  if (res.errors.length) fail(`productieconfiguratie onvolledig of ongeldig:\n  - ${res.errors.join('\n  - ')}`);
  warnings.push(...res.warnings);
  testOrigin = res.origin.test;
  Object.assign(cfg, { mode: 'production', origin: res.values.origin, contactEmail: res.values.contactEmail,
    ga4MeasurementId: res.values.ga4MeasurementId, googlePlayUrl: res.values.googlePlayUrl, leads: res.values.leads,
    company: res.values.company, hosting: res.values.hosting, redirects: res.values.redirects,
    googleSiteVerification: res.values.googleSiteVerification });
} else {
  const port = Number(opt('port') || process.env.PREVIEW_PORT || 4173);
  Object.assign(cfg, { mode: 'preview', origin: `http://localhost:${port}` });
}

const web = path.join(outDir, 'public_html');
const written = new Set();

// Kopiëren/schrijven door te overschrijven (geen unlink), zodat de build ook werkt waar verwijderen niet mag.
async function put(file, data) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  written.add(path.resolve(file));
}
async function cp(from, to) {
  const entries = await readdir(from, { withFileTypes: true }).catch(() => null);
  if (entries) { for (const e of entries) await cp(path.join(from, e.name), path.join(to, e.name)); return; }
  await put(to, await readFile(from));
}
async function listFiles(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await listFiles(p, out); else out.push(path.resolve(p));
  }
  return out;
}
async function hashDir(dir) {
  const h = createHash('sha256');
  for (const f of (await listFiles(dir)).sort()) { h.update(path.relative(dir, f)); h.update(await readFile(f)); }
  return h.digest('hex').slice(0, 10);
}

try { await rm(outDir, { recursive: true, force: true }); }
catch (e) { warnings.push(`${path.relative(root, outDir)} kon niet worden opgeschoond (${e.code}); bestanden worden overschreven`); }

await cp(path.join(root, 'src/assets'), path.join(web, 'assets'));
const assetVersion = await hashDir(path.join(root, 'src/assets'));

// Franse typografie: onbreekbare spatie vóór ? ! ; (smal) en : (normaal), zodat leestekens niet alleen op een regel belanden.
const frenchSpacing = html => html.replace(/ ([?!;])(?=[\s<"»]|$)/g, ' $1').replace(/ :(?=[\s<"])/g, ' :').replace(/« /g, '« ').replace(/ »/g, ' »')
  // getal + eenheid nooit over twee regels (2,50 m ; 10 % ; 0,2001 €/kWh)
  .replace(/(\d) (?=(?:m²|m³|m|cm|mm|kg|t|L|W|kW|kWc|kWh|°C|%|€|pcs)(?![\w²³]))/g, '$1\u00a0');

// Pagina's pas nu laden: ze lezen de (zojuist ingevulde) configuratie tijdens het importeren.
const pageFiles = (await readdir(path.join(root, 'src/pages'))).filter(f => f.endsWith('.mjs')).sort();
const pages = [];
for (const file of pageFiles) {
  const mod = await import(pathToFileURL(path.join(root, 'src/pages', file)).href);
  const page = mod.default;
  const html = frenchSpacing(layout(page, mod.body, { assetVersion }));
  await put(page.file ? path.join(web, page.file) : path.join(web, page.slug, 'index.html'), html);
  pages.push(page);
}
const indexable = cfg.mode === 'production' ? pages.filter(p => !p.noindex) : [];

// Sitemap: alleen bedoelde indexeerbare URL's; geen lastmod (geen automatisch bijgewerkte datums).
const sitemapPages = pages.filter(p => !p.noindex);
await put(path.join(web, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPages.map(p => `  <url><loc>${abs(p.slug)}</loc></url>`).join('\n')}\n</urlset>\n`);

if (cfg.mode === 'production') {
  await put(path.join(web, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${abs('sitemap.xml')}\n`);
  const hostname = new URL(cfg.origin).hostname;
  const other = hostname.startsWith('www.') ? hostname.slice(4) : `www.${hostname}`;
  // Alleen www <-> apex: andere hostnaam, dus nooit een lus. http -> https NIET via %{HTTPS}: op Vimexx komt https
  // achter een proxy binnen en is %{HTTPS} niet "on" (live vastgesteld 19-11-2026: redirectlus). Gebruik daarvoor
  // DirectAdmin "Force SSL" of een regel op basis van een gemeten servervariabele (zie PRODUCTIECHECK.md).
  const redirect = cfg.redirects.forceHttpsAndHost ? `
# Canonieke host: ${other} -> ${cfg.origin} (301). http -> https: DirectAdmin "Force SSL" (zie PRODUCTIECHECK.md).
<IfModule mod_rewrite.c>
    RewriteEngine On
    # Publieke index.html-varianten verwijzen naar de canonieke map-URL.
    RewriteCond %{THE_REQUEST} "\\s/+(.*/)?index\\.html(?:[?\\s])" [NC]
    RewriteRule ^(.*)index\\.html$ ${cfg.origin}/$1 [L,R=301]
    # Voeg de slash zelf toe voordat mod_dir een http-URL achter de proxy maakt.
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^(.*[^/])$ ${cfg.origin}/$1/ [L,R=301]
    RewriteCond %{HTTP_HOST} ^${other.replace(/\./g, '\\.')}$ [NC]
    RewriteRule ^ ${cfg.origin}%{REQUEST_URI} [L,R=301]
</IfModule>
` : '';
  await put(path.join(web, '.htaccess'), `# CalcuBati - root van ${cfg.origin} (gegenereerd door build.mjs, niet met de hand bewerken)
AddDefaultCharset UTF-8
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html
${redirect}
<IfModule mod_headers.c>
    Header always set X-Content-Type-Options "nosniff"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    # CSS heeft een versieparameter (?v=hash) en lettertypen veranderen niet: lang cachen.
    <FilesMatch "\\.(css|woff2)$">
        Header set Cache-Control "public, max-age=2592000"
    </FilesMatch>
    # JS-modules importeren elkaar zonder versieparameter: altijd hervalideren, zodat een update nooit half geladen wordt.
    <FilesMatch "\\.(html|xml|txt|js)$">
        Header set Cache-Control "no-cache"
    </FilesMatch>
    <FilesMatch "\\.(svg|png)$">
        Header set Cache-Control "public, max-age=86400"
    </FilesMatch>
</IfModule>
`);
} else {
  await put(path.join(web, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  await put(path.join(outDir, 'PREVIEW-NIET-UPLOADEN.txt'), `Dit is een lokale preview (${cfg.origin}). Alle pagina's staan op noindex en robots.txt blokkeert alles.\nVoor publicatie: npm run release (zie PRODUCTIECHECK.md).\n`);
}

// Offerte-API alleen als leads aan staan.
if (cfg.leads?.enabled) {
  await put(path.join(web, 'api/lead.php'), await readFile(path.join(root, 'server/lead.php')));
  await put(path.join(web, 'api/.htaccess'), await readFile(path.join(root, 'server/.htaccess-api')));
  const leadCfg = (await readFile(path.join(root, 'server/calcubati-lead.config.example.php'), 'utf8')).replaceAll('__ORIGIN__', cfg.origin);
  await put(path.join(outDir, 'private/calcubati-lead.config.php'), leadCfg);
}

const build = {
  mode: cfg.mode, origin: cfg.origin, testOrigin, assetVersion, builtAt: new Date().toISOString(),
  pages: pages.map(p => ({ slug: p.slug, file: p.file || `${p.slug}index.html`, indexable: cfg.mode === 'production' && !p.noindex })),
  indexable: indexable.length, leads: Boolean(cfg.leads?.enabled), ga4: Boolean(cfg.ga4MeasurementId),
};
await put(path.join(outDir, 'BUILD.json'), JSON.stringify(build, null, 2) + '\n');

// Verouderde bestanden (map kon niet worden opgeschoond) mogen nooit in een productiebuild belanden.
const stale = (await listFiles(outDir)).filter(f => !written.has(f));
if (stale.length) {
  const list = stale.map(f => path.relative(outDir, f)).join(', ');
  if (cfg.mode === 'production') fail(`verouderde bestanden in ${path.relative(root, outDir)}: ${list}. Verwijder de map en bouw opnieuw.`);
  warnings.push(`verouderde bestanden in de preview: ${list}`);
}

for (const w of warnings) console.warn('WAARSCHUWING: ' + w);
console.log(`Gebouwd (${cfg.mode}${testOrigin ? ', TESTORIGIN' : ''}): ${pages.length} pagina's, ${cfg.mode === 'production' ? indexable.length + ' indexeerbaar' : 'alles noindex'} → ${path.relative(root, web) || web} — origin ${cfg.origin}`);

import { existsSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find(p => existsSync(p)) || null;
}

export function phpPath() {
  const candidates = [process.env.PHP_BIN, 'php', path.join(root, 'qa-runtime', 'php', 'php.exe')].filter(Boolean);
  for (const c of candidates) {
    const r = spawnSync(c, ['-v'], { encoding: 'utf8' });
    if (r.status === 0) return c;
  }
  return null;
}

/**
 * Bouwt een site in een tijdelijke map (nooit in dist/production of release/):
 *  - 'preview'    : de echte previewbuild (noindex, localhost)
 *  - 'prod'       : productiepad met testdomein https://calcubati.test, leads UIT (zoals de echte publicatie)
 *  - 'prod-leads' : idem met leads AAN (alleen om formulier en API te testen)
 */
const builds = {};
export function buildSite(kind) {
  if (builds[kind]) return builds[kind];
  const out = mkdtempSync(path.join(tmpdir(), `cf-${kind}-`));
  const args = kind === 'preview' ? ['build.mjs', '--out', out]
    : ['build.mjs', '--production', '--allow-test-origin', '--out', out, '--config', path.join(root, 'tests/fixtures', kind === 'prod' ? 'production.test.json' : kind === 'prod-ga4' ? 'production-ga4.test.json' : 'production-leads.test.json')];
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`build ${kind} mislukt:\n${r.stdout}\n${r.stderr}`);
  const info = JSON.parse(readFileSync(path.join(out, 'BUILD.json'), 'utf8'));
  return (builds[kind] = { dir: out, web: path.join(out, 'public_html'), info });
}

let nextPort = 18700 + Math.floor(Math.random() * 200);

async function waitFor(url) {
  for (let i = 0; i < 60; i++) {
    try { await fetch(url); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('server start failed: ' + url);
}

/** Statische server (zonder PHP) op de webroot van een build. */
export async function startStatic(kind = 'prod') {
  const site = buildSite(kind);
  const port = nextPort++;
  const proc = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), '--dir', site.web, '--port', String(port)], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  await waitFor(base + '/');
  return { base, site, stop: () => proc.kill() };
}

/** PHP-server op een build met leads aan, met een tijdelijke testconfiguratie (modus test, niets extern). */
export async function startPhp(php, overrides = {}) {
  const site = buildSite('prod-leads');
  const port = nextPort++;
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-browser-'));
  const cfg = { mode: 'test', secret: 'browser-test-secret-0123456789-abcdefgh', data_dir: path.join(dir, 'data'),
    allowed_origins: [`http://127.0.0.1:${port}`], categories: ['carrelage', 'salle-de-bain', 'pompe-a-chaleur'], rate_limit_per_hour: 20, min_form_seconds: 1, partner: null, ...overrides };
  const file = path.join(dir, 'config.php');
  writeFileSync(file, `<?php return json_decode(${JSON.stringify(JSON.stringify(cfg))}, true);`);
  const proc = spawn(php, ['-S', `127.0.0.1:${port}`, '-t', site.web], { env: { ...process.env, CALCUBATI_LEAD_CONFIG: file }, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  await waitFor(base + '/');
  return { base, dir, site, stop: () => proc.kill() };
}

export const PAGES = ['', 'sols-et-murs/', 'maconnerie-exterieur/', 'renovation-energetique/', 'calculer-surface-m2/', 'a-propos/',
  'calcul-carrelage/', 'calcul-peinture/', 'calcul-papier-peint/', 'calcul-parquet-stratifie/', 'calcul-plinthes/',
  'calcul-beton/', 'calcul-paves/', 'calcul-parpaings-briques/', 'simulateur-pompe-a-chaleur/', 'simulateur-panneaux-solaires/',
  'calcul-isolation/', 'aides-renovation/', 'niveau-a-bulle/', 'mentions-legales/', 'confidentialite/', '404.html'];

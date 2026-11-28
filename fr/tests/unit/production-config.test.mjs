// Productieconfiguratie: verplichte velden, geen fictieve of testdomeinen, geen oude /fr/-site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateOrigin, checkProductionConfig } from '../../scripts/lib/production-config.mjs';
import base from '../../src/site.config.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('origin: geldige domeinen worden genormaliseerd', () => {
  assert.deepEqual(validateOrigin('https://www.calcubati.fr').origin, 'https://www.calcubati.fr');
  assert.equal(validateOrigin('https://CalcuBati.FR/').origin, 'https://calcubati.fr');
});

test('origin: geweigerd', () => {
  for (const bad of ['', 'http://www.calcubati.fr', 'https://localhost', 'https://localhost:4173', 'https://127.0.0.1',
    'https://www.example.fr', 'https://example.com', 'https://calcubati.test', 'https://site.invalid', 'https://votredomaine.fr',
    'https://klusrekentools.nl', 'https://www.klusrekentools.nl', 'https://klusrekentools.be', 'https://www.calcubati.fr/fr/',
    'https://www.calcubati.fr?x=1', 'https://www.calcubati.fr:8443', 'calcubati.fr', 'https://user:pw@calcubati.fr']) {
    assert.equal(validateOrigin(bad).ok, false, bad);
  }
  assert.equal(validateOrigin('https://calcubati.test', { allowTestOrigin: true }).ok, true);
  assert.equal(validateOrigin('https://localhost', { allowTestOrigin: true }).ok, false);
});

test('verplichte velden en typfouten', () => {
  const r = checkProductionConfig({ origin: 'https://www.calcubati.fr' }, base);
  assert.ok(r.errors.some(e => e.startsWith('hosting.name')));
  assert.ok(r.errors.some(e => e.startsWith('hosting.address')));
  const ok = checkProductionConfig({ origin: 'https://www.calcubati.fr', hosting: { name: 'Host', address: 'Rue 1, Paris' } }, base);
  assert.deepEqual(ok.errors, []);
  assert.ok(ok.warnings.some(w => w.startsWith('company.phone')));
  const typo = checkProductionConfig({ origin: 'https://www.calcubati.fr', hosting: { name: 'H', adress: 'x' } }, base);
  assert.ok(typo.errors.some(e => e.includes('hosting.adress')));
  assert.ok(checkProductionConfig({ origin: 'https://www.calcubati.fr', hosting: { name: 'H', address: 'A' }, ga4MeasurementId: 'UA-1' }, base).errors.length);
});

test('GA4-verplichte publicatie stopt zonder meet-ID en accepteert een ingevuld ID', () => {
  const config = { origin: 'https://calcubati.fr', hosting: { name: 'H', address: 'A' }, ga4Required: true };
  assert.ok(checkProductionConfig(config, base).errors.some(e => e.includes('GA4 is verplicht')));
  assert.deepEqual(checkProductionConfig({ ...config, ga4MeasurementId: 'G-TESTCB1234' }, base).errors, []);
});

function build(args) { return spawnSync(process.execPath, ['build.mjs', ...args], { cwd: root, encoding: 'utf8' }); }

test('productiebuild stopt zonder configuratie, met fictief domein of zonder hosting', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-cfg-'));
  let r = build(['--production', '--config', path.join(dir, 'ontbreekt.json'), '--out', path.join(dir, 'a')]);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /bestaat niet/);
  const bad = path.join(dir, 'bad.json');
  writeFileSync(bad, JSON.stringify({ origin: 'https://www.example.fr', hosting: { name: 'H', address: 'A' } }));
  r = build(['--production', '--config', bad, '--out', path.join(dir, 'b')]);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /voorbeeld|placeholder/);
  const nohost = path.join(dir, 'nohost.json');
  writeFileSync(nohost, JSON.stringify({ origin: 'https://www.calcubati.fr' }));
  r = build(['--production', '--config', nohost, '--out', path.join(dir, 'c')]);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /hosting\.name/);
  assert.equal(existsSync(path.join(dir, 'c', 'public_html')), false);
});

test('testorigin alleen met --allow-test-origin en nooit naar release/ of dist/production', () => {
  const fixture = path.join(root, 'tests/fixtures/production.test.json');
  let r = build(['--production', '--config', fixture, '--out', mkdtempSync(path.join(tmpdir(), 'cf-t-'))]);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /testdomein/);
  r = build(['--production', '--config', fixture, '--allow-test-origin', '--out', path.join(root, 'release', 'x')]);
  assert.notEqual(r.status, 0); assert.match(r.stderr, /release/);
  r = build(['--production', '--config', fixture, '--allow-test-origin']);
  assert.notEqual(r.status, 0);
  r = build(['--allow-test-origin']);
  assert.notEqual(r.status, 0);
});

test('productiebuild met geldige configuratie: robots, sitemap, .htaccess en geen previewresten', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-ok-'));
  const r = build(['--production', '--allow-test-origin', '--config', path.join(root, 'tests/fixtures/production.test.json'), '--out', dir]);
  assert.equal(r.status, 0, r.stderr);
  const web = path.join(dir, 'public_html');
  assert.equal(readFileSync(path.join(web, 'robots.txt'), 'utf8'), 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://calcubati.test/sitemap.xml\n');
  const ht = readFileSync(path.join(web, '.htaccess'), 'utf8');
  assert.match(ht, /ErrorDocument 404 \/404\.html/); assert.match(ht, /RewriteRule \^ https:\/\/calcubati\.test%\{REQUEST_URI\} \[L,R=301\]/);
  assert.equal(existsSync(path.join(dir, 'PREVIEW-NIET-UPLOADEN.txt')), false);
  const home = readFileSync(path.join(web, 'index.html'), 'utf8');
  assert.doesNotMatch(home, /noindex|localhost|calcubati:preview/);
  assert.match(home, /<link rel="canonical" href="https:\/\/calcubati\.test\/">/);
  const ml = readFileSync(path.join(web, 'mentions-legales/index.html'), 'utf8');
  assert.match(ml, /Testhost B\.V\./); assert.doesNotMatch(ml, /à renseigner/);
  const info = JSON.parse(readFileSync(path.join(dir, 'BUILD.json'), 'utf8'));
  assert.equal(info.mode, 'production'); assert.equal(info.testOrigin, true); assert.equal(info.leads, false);
});

test('live-bevinding Vimexx: .htaccess zonder %{HTTPS}-regel, alleen www -> apex; Search Console-meta alleen op de homepage', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-gsv-'));
  const cfgFile = path.join(dir, 'cfg.json');
  const fixture = JSON.parse(readFileSync(path.join(root, 'tests/fixtures/production.test.json'), 'utf8'));
  writeFileSync(cfgFile, JSON.stringify({ ...fixture, googleSiteVerification: 'abcdefghijklmnopqrstuvwxyz_0123456789-AB' }));
  const out = path.join(dir, 'out');
  const r = build(['--production', '--allow-test-origin', '--config', cfgFile, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  const ht = readFileSync(path.join(out, 'public_html/.htaccess'), 'utf8');
  assert.doesNotMatch(ht, /%\{HTTPS\}/);
  assert.match(ht, /RewriteCond %\{HTTP_HOST\} \^www\\\.calcubati\\\.test\$ \[NC\]/);
  assert.ok(ht.includes('RewriteRule ^(.*)index\\.html$ https://calcubati.test/$1 [L,R=301]'));
  assert.ok(ht.includes('RewriteRule ^(.*[^/])$ https://calcubati.test/$1/ [L,R=301]'));
  assert.ok(ht.indexOf('RewriteCond %{THE_REQUEST}') < ht.indexOf('RewriteCond %{HTTP_HOST}'));
  assert.match(ht, /^[\x00-\x7F]*$/, '.htaccess alleen ASCII (DirectAdmin-editor)');
  const meta = '<meta name="google-site-verification" content="abcdefghijklmnopqrstuvwxyz_0123456789-AB">';
  assert.ok(readFileSync(path.join(out, 'public_html/index.html'), 'utf8').includes(meta));
  assert.ok(!readFileSync(path.join(out, 'public_html/calcul-carrelage/index.html'), 'utf8').includes('google-site-verification'));
  const bad = checkProductionConfig({ origin: 'https://calcubati.fr', hosting: { name: 'H', address: 'A' }, googleSiteVerification: '<meta name="x">' }, base);
  assert.ok(bad.errors.some(e => e.startsWith('googleSiteVerification')));
});

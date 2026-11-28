// Backendtests voor /api/lead.php met de ingebouwde PHP-server. Er wordt niets extern verzonden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHmac, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PHP = process.env.PHP_BIN || 'php';
const skip = spawnSync(PHP, ['-v']).status === 0 ? false : 'PHP niet gevonden (zet PHP_BIN); backendtests overgeslagen';
const SECRET = 'test-secret-0123456789-abcdefghijklmnop';
let port = 18300;

function makeConfig(dir, overrides = {}) {
  const cfg = { mode: 'test', secret: SECRET, data_dir: path.join(dir, 'data'), allowed_origins: ['https://klusrekentools.nl'],
    categories: ['carrelage', 'pompe-a-chaleur'], rate_limit_per_hour: 5, min_form_seconds: 3, partner: null, partner_timeout_seconds: 2, ...overrides };
  const php = `<?php return json_decode(${JSON.stringify(JSON.stringify(cfg))}, true);`;
  const file = path.join(dir, 'calcubati-lead.config.php');
  writeFileSync(file, php);
  return file;
}

async function startServer(env) {
  const p = ++port;
  const docroot = mkdtempSync(path.join(tmpdir(), 'cf-web-'));
  mkdirSync(path.join(docroot, 'api'), { recursive: true });
  copyFileSync(path.join(root, 'server/lead.php'), path.join(docroot, 'api/lead.php'));
  const proc = spawn(PHP, ['-S', `127.0.0.1:${p}`, '-t', docroot], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  proc.stdout.on('data', d => { log += d; }); proc.stderr.on('data', d => { log += d; });
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${p}/api/lead.php`); break; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  return { url: `http://127.0.0.1:${p}/api/lead.php`, stop: () => proc.kill(), log: () => log };
}

const token = (ageSeconds = 10) => {
  const ts = String(Math.floor(Date.now() / 1000) - ageSeconds);
  return `${ts}.${createHmac('sha256', SECRET).update('form|' + ts).digest('base64url')}`;
};
const lead = (extra = {}) => ({ category: 'carrelage', postcode: '69003', name: 'Jeanne Test', email: 'jeanne.test@example.org', phone: '06 12 34 56 78',
  message: 'Salle de bain 6 m²', consentQuote: true, consentMarketing: false, website: '', token: token(), idempotencyKey: randomUUID(), ...extra });
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('modus off (geen config) — niets aangenomen', { skip }, async () => {
  const s = await startServer({ CALCUBATI_LEAD_CONFIG: '/nonexistent/config.php' });
  try {
    const g = await (await fetch(s.url)).json();
    assert.equal(g.accepting, false); assert.equal(g.token, undefined);
    const r = await post(s.url, lead());
    assert.equal(r.status, 503); assert.equal((await r.json()).code, 'disabled');
  } finally { s.stop(); }
});

test('placeholdergeheim of ongeldige modus → uit', { skip }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-'));
  const s = await startServer({ CALCUBATI_LEAD_CONFIG: makeConfig(dir, { secret: 'VERVANG-DOOR-EEN-LANGE-WILLEKEURIGE-WAARDE' }) });
  try { assert.equal((await (await fetch(s.url)).json()).accepting, false); } finally { s.stop(); }
});

test('testmodus — validatie, honeypot, token, succes, duplicaat, rate limit, geen persoonsgegevens', { skip }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-'));
  const s = await startServer({ CALCUBATI_LEAD_CONFIG: makeConfig(dir) });
  try {
    const g = await (await fetch(s.url)).json();
    assert.equal(g.accepting, true); assert.equal(g.mode, 'test'); assert.match(g.token, /^\d+\./);

    // Te snel ingestuurd (token van 0 s oud) en vervalst token
    assert.equal((await post(s.url, lead({ token: g.token }))).status, 422);
    assert.equal((await (await post(s.url, lead({ token: '123456789.' + 'x'.repeat(43) }))).json()).code, 'token');
    // Honeypot
    assert.equal((await (await post(s.url, lead({ website: 'http://spam' }))).json()).code, 'token');
    // Validatiefouten
    const bad = await post(s.url, lead({ postcode: '1234', email: 'pas-un-email', consentQuote: false, category: 'inconnu', phone: 'abc' }));
    assert.equal(bad.status, 422);
    const badJson = await bad.json();
    assert.equal(badJson.code, 'invalid');
    for (const k of ['postcode', 'email', 'consentQuote', 'category', 'phone']) assert.ok(badJson.fields[k], k);
    // Consent als string "true" telt niet
    assert.equal((await (await post(s.url, lead({ consentQuote: 'true' }))).json()).fields.consentQuote, 'required');

    // Succes in testmodus: nooit "verzonden"
    const body = lead();
    const ok = await post(s.url, body);
    assert.equal(ok.status, 200);
    const okJson = await ok.json();
    assert.equal(okJson.test, true); assert.equal(okJson.sent, false); assert.match(okJson.reference, /^CF-TEST-\d{8}-[0-9A-F]{8}$/);
    // Dubbele verzending: zelfde referentie, niets opnieuw
    const dup = await (await post(s.url, { ...body, token: token() })).json();
    assert.equal(dup.duplicate, true); assert.equal(dup.reference, okJson.reference); assert.equal(dup.sent, false);

    // Opslag: geen persoonsgegevens
    const stored = readFileSync(path.join(dir, 'data/requests.jsonl'), 'utf8');
    assert.equal(stored.trim().split('\n').length, 1);
    for (const pii of ['Jeanne', 'jeanne.test', '06 12', 'Salle de bain', '69003']) assert.ok(!stored.includes(pii), pii);
    assert.match(stored, /"dept":"69"/);
    const allData = ['ratelimit.json', 'idempotency.json'].map(f => readFileSync(path.join(dir, 'data', f), 'utf8')).join('');
    assert.ok(!allData.includes('127.0.0.1') && !allData.includes(body.idempotencyKey));
    assert.ok(!s.log().includes('jeanne.test'));

    // Rate limit: 5 per uur per client (al 2 verbruikt)
    const codes = [];
    for (let i = 0; i < 4; i++) codes.push((await post(s.url, lead())).status);
    assert.deepEqual(codes, [200, 200, 200, 429]);
  } finally { s.stop(); }
});

test('origin, methode, content-type, grootte', { skip }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-'));
  const s = await startServer({ CALCUBATI_LEAD_CONFIG: makeConfig(dir) });
  try {
    assert.equal((await post(s.url, lead(), { Origin: 'https://evil.example' })).status, 403);
    assert.equal((await post(s.url, lead(), { Origin: 'https://klusrekentools.nl' })).status, 200);
    assert.equal((await fetch(s.url, { method: 'PUT' })).status, 405);
    assert.equal((await fetch(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x' })).status, 415);
    assert.equal((await post(s.url, '{"a":"' + 'x'.repeat(9000) + '"}')).status, 413);
    assert.equal((await post(s.url, '{nope')).status, 400);
  } finally { s.stop(); }
});

test('live zonder partneradapter → niet beschikbaar', { skip }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cf-'));
  const s = await startServer({ CALCUBATI_LEAD_CONFIG: makeConfig(dir, { mode: 'live', partner: 'BestaatNiet' }) });
  try {
    const g = await (await fetch(s.url)).json();
    assert.equal(g.accepting, false); assert.equal(g.mode, 'off');
    assert.equal((await post(s.url, lead())).status, 503);
  } finally { s.stop(); }
});

for (const [behaviour, status, code] of [['accepted', 200, null], ['rejected', 502, 'rejected'], ['timeout', 504, 'timeout'], ['garbage', 502, 'error']]) {
  test(`live met test-adapter (${behaviour}) → ${status}`, { skip }, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'cf-'));
    mkdirSync(path.join(dir, 'calcubati-partners'));
    copyFileSync(path.join(root, 'tests/backend/fixtures/FakeTestPartner.php'), path.join(dir, 'calcubati-partners/FakeTestPartner.php'));
    const s = await startServer({ CALCUBATI_LEAD_CONFIG: makeConfig(dir, { mode: 'live', partner: 'FakeTestPartner' }), FAKE_PARTNER_BEHAVIOUR: behaviour });
    try {
      assert.equal((await (await fetch(s.url)).json()).mode, 'live');
      const body = lead();
      const r = await post(s.url, body);
      const j = await r.json();
      assert.equal(r.status, status);
      if (code) { assert.equal(j.code, code); assert.equal(j.ok, false); } else { assert.equal(j.sent, true); assert.equal(j.test, false); assert.match(j.reference, /^CF-\d{8}-/); }
      // Herhaling met dezelfde sleutel wordt niet opnieuw verstuurd
      const again = await (await post(s.url, { ...body, token: token() })).json();
      assert.equal(again.duplicate, true); assert.equal(again.sent, false);
      assert.ok(existsSync(path.join(dir, 'data/requests.jsonl')));
    } finally { s.stop(); }
  });
}

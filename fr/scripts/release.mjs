// Publicatierelease of bron-releasekandidaat.
//
//   npm run release             → controleert site.production.json, bouwt dist/production, draait unit-tests en
//                                 de productie-audit, en maakt release/calcubati-<domein>-<datum>.zip (+ .sha256, manifest)
//   node scripts/release.mjs --source
//                               → bron-releasekandidaat zonder domein (release/calcubati-rc-<datum>-bron.zip):
//                                 broncode + docs, géén gebouwde site, géén productie-origin
//
// Er wordt niets geüpload of gepubliceerd.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createZip } from './lib/zip.mjs';
import { verifyPublicationZip } from './lib/verify-package.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const releaseDir = path.join(root, 'release');
const today = new Date().toISOString().slice(0, 10);
const sha = buf => createHash('sha256').update(buf).digest('hex');
const fail = m => { console.error(`\nRELEASE GESTOPT: ${m}\n`); process.exit(1); };
const run = (label, args) => {
  console.log(`\n▶ ${label}`);
  const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) fail(`${label} mislukt`);
};

async function listFiles(dir, base = dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await listFiles(p, base, out); else out.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return out.sort();
}
async function freeName(stem) {
  for (let i = 1; ; i++) {
    const name = `${stem}${i > 1 ? `-${i}` : ''}.zip`;
    try { await stat(path.join(releaseDir, name)); } catch { return name; }
  }
}
async function writeZip(name, entries, manifest) {
  await mkdir(releaseDir, { recursive: true });
  const zip = createZip(entries);
  const archive = manifest.kind === 'publication' ? verifyPublicationZip(zip, manifest.files) : null;
  const hash = sha(zip);
  await writeFile(path.join(releaseDir, name), zip);
  await writeFile(path.join(releaseDir, `${name}.sha256`), `${hash}  ${name}\n`);
  await writeFile(path.join(releaseDir, name.replace(/\.zip$/, '.manifest.json')), JSON.stringify({ ...manifest, ...(archive ? { archive } : {}), zip: name, sha256: hash, bytes: zip.length }, null, 2) + '\n');
  if (archive) console.log(`✔ Linux-ZIP gecontroleerd: ${archive.verifiedFiles} bestanden, /-paden, Unix 0644, lokale/centrale namen en SHA-256 gelijk`);
  console.log(`\n✔ ${path.relative(root, path.join(releaseDir, name))} (${(zip.length / 1024).toFixed(0)} kB)\n  sha256 ${hash}`);
}

if (process.argv.includes('--source')) {
  // Bron-releasekandidaat: alles wat nodig is om te bouwen, zonder node_modules, builds of eerdere releases.
  const skip = /^(node_modules|dist|release|qa|qa-runtime|\.git)(\/|$)|\.log$/;
  const files = (await listFiles(root)).filter(f => !skip.test(f));
  const entries = await Promise.all(files.map(async f => ({ name: `calcubati/${f}`, data: await readFile(path.join(root, f)) })));
  await writeZip(await freeName(`calcubati-rc-${today}-bron`), entries, {
    kind: 'source-release-candidate', date: today, files: files.length,
    note: 'Bron zonder productie-origin. Publicatie: site.production.json invullen en npm run release uitvoeren (zie PRODUCTIECHECK.md).',
  });
  process.exit(0);
}

// 1-2. Productiebuild (controleert site.production.json en stopt bij ontbrekende of fictieve gegevens)
run('Productiebuild (site.production.json)', ['build.mjs', '--production']);
const out = path.join(root, 'dist/production');
const info = JSON.parse(await readFile(path.join(out, 'BUILD.json'), 'utf8'));
if (info.mode !== 'production' || info.testOrigin) fail('BUILD.json is geen echte productiebuild');
try { await stat(path.join(out, 'PREVIEW-NIET-UPLOADEN.txt')); fail('previewmarkering in productiemap'); } catch { /* goed */ }
// 3. Controles op de uiteindelijke bestanden
run('Unit-tests', ['--test', 'tests/unit/*.test.mjs']);
run('Productie-audit', ['scripts/site-audit.mjs', 'dist/production']);
// 4. ZIP met public_html/ (en private/ als leads aan staan)
const files = await listFiles(out);
const payload = files.filter(f => f.startsWith('public_html/') || f.startsWith('private/'));
const entries = await Promise.all(payload.map(async f => ({ name: f, data: await readFile(path.join(out, f)) })));
const perFile = Object.fromEntries(await Promise.all(payload.map(async f => [f, sha(await readFile(path.join(out, f)))])));
const host = new URL(info.origin).hostname;
await writeZip(await freeName(`calcubati-${host}-${today}`), entries, { kind: 'publication', ...info, files: perFile });
console.log('\nUpload: inhoud van public_html/ naar de webroot van het domein. Volg PRODUCTIECHECK.md (controle na upload en rollback).');

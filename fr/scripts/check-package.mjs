// Read-only verification of a release ZIP against its sidecar manifest.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { verifyPublicationZip } from './lib/verify-package.mjs';
const file = process.argv[2];
if (!file?.endsWith('.zip')) throw new Error('Gebruik: node scripts/check-package.mjs release/<uploadpakket>.zip');
const zip = await readFile(file);
const manifest = JSON.parse(await readFile(file.replace(/\.zip$/, '.manifest.json'), 'utf8'));
const hash = createHash('sha256').update(zip).digest('hex');
if (hash !== manifest.sha256) throw new Error('SHA-256 van de ZIP wijkt af van het manifest');
const report = verifyPublicationZip(zip, manifest.files);
console.log(JSON.stringify({ file, sha256: hash, ...report }, null, 2));

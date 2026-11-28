// ZIP-schrijver van de release: archief is leesbaar en inhoud identiek (ook .htaccess en UTF-8-namen).
import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { createZip } from '../../scripts/lib/zip.mjs';
import { createHash } from 'node:crypto';
import { verifyPublicationZip } from '../../scripts/lib/verify-package.mjs';

function readZip(buf) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = {};
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50);
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nameLen = buf.readUInt16LE(p + 28), local = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const body = buf.subarray(start, start + size);
    out[name] = method === 8 ? inflateRawSync(body) : Buffer.from(body);
    p += 46 + nameLen;
  }
  return out;
}

test('zip: round-trip', () => {
  const files = { 'public_html/.htaccess': 'ErrorDocument 404 /404.html\n', 'public_html/index.html': '<!doctype html>' + 'é'.repeat(5000), 'public_html/a.png': Buffer.from([0, 1, 2, 3]) };
  const zip = createZip(Object.entries(files).map(([name, data]) => ({ name, data: Buffer.from(data) })));
  const back = readZip(zip);
  assert.deepEqual(Object.keys(back), Object.keys(files));
  for (const [k, v] of Object.entries(files)) assert.deepEqual(back[k], Buffer.from(v));
});

const linuxFiles = [
  { name: 'public_html\\index.html', data: Buffer.from('<!doctype html>') },
  { name: 'public_html\\.htaccess', data: Buffer.from('Options -Indexes\n') },
  { name: 'public_html\\assets\\css\\site.css', data: Buffer.from('body{color:blue}'.repeat(100)) },
];
const linuxHashes = Object.fromEntries(linuxFiles.map(f => [f.name.replace(/\\/g, '/'), createHash('sha256').update(f.data).digest('hex')]));

test('zip: Windows-invoer wordt Linux-pad in beide headers, met Unix 0644 en juiste inhoud', () => {
  const zip = createZip(linuxFiles);
  const report = verifyPublicationZip(zip, linuxHashes);
  assert.equal(report.verifiedFiles, 3);
  assert.equal(report.creator, 'Unix');
  assert.equal(report.fileMode, '0644');
  assert.deepEqual(Object.keys(readZip(zip)), Object.keys(linuxHashes));
});

test('zip: absolute paden, padtraversal en dubbele namen worden geweigerd', () => {
  for (const name of ['/etc/passwd', '../file', 'a/../file', 'C:\\site\\index.html', '\\\\server\\share', 'a//b', 'a/./b', 'a/']) {
    assert.throws(() => createZip([{ name, data: Buffer.from('x') }]), /Ongeldig/);
  }
  assert.throws(() => createZip([{ name: 'a\\b', data: Buffer.from('1') }, { name: 'A/b', data: Buffer.from('2') }]), /Dubbel/);
});

test('releasecontrole weigert foutieve ZIP-header, rechten of inhoud', () => {
  const zip = createZip(linuxFiles);
  const end = zip.length - 22;
  const central = zip.readUInt32LE(end + 16);
  const windowsPath = Buffer.from(zip);
  windowsPath[central + 46 + 'public_html'.length] = 0x5c;
  assert.throws(() => verifyPublicationZip(windowsPath, linuxHashes), /Linux-pad/);
  const differentLocalName = Buffer.from(zip);
  differentLocalName[30] = 'x'.charCodeAt(0);
  assert.throws(() => verifyPublicationZip(differentLocalName, linuxHashes), /bestandsnaam verschillen/);
  const wrongMode = Buffer.from(zip);
  wrongMode.writeUInt32LE(0x81ff0000, central + 38);
  assert.throws(() => verifyPublicationZip(wrongMode, linuxHashes), /0644/);
  const badHashes = { ...linuxHashes, 'public_html/index.html': '0'.repeat(64) };
  assert.throws(() => verifyPublicationZip(zip, badHashes), /SHA-256/);
});

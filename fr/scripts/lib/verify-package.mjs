// Read the actual ZIP headers and payload; do not trust the writer's input names.
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

export function verifyPublicationZip(zip, expectedHashes) {
  const fail = message => { throw new Error(`Uploadpakket ongeldig: ${message}`); };
  const end = zip.length - 22; // Our release format has no ZIP comment.
  if (end < 0 || zip.readUInt32LE(end) !== 0x06054b50) fail('ZIP-eindrecord ontbreekt');
  const count = zip.readUInt16LE(end + 10);
  if (count !== Object.keys(expectedHashes).length) fail('bestandsaantal wijkt af van manifest');
  let p = zip.readUInt32LE(end + 16);
  const centralStart = p;
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    if (p + 46 > end || zip.readUInt32LE(p) !== 0x02014b50) fail('centrale ZIP-header ontbreekt');
    const nameLength = zip.readUInt16LE(p + 28);
    const next = p + 46 + nameLength + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
    if (next > end) fail('afgebroken centrale header');
    const name = zip.subarray(p + 46, p + 46 + nameLength).toString('utf8');
    if (name.includes('\\') || /^[a-z]:/i.test(name) || !/^(public_html|private)\//.test(name)
        || /[\x00-\x1f]/.test(name) || name.split('/').some(part => !part || part === '.' || part === '..')) fail(`geen veilig Linux-pad: ${name}`);
    if (seen.has(name.toLowerCase())) fail(`dubbel pad: ${name}`);
    seen.add(name.toLowerCase());
    if (!Object.hasOwn(expectedHashes, name)) fail(`bestand ontbreekt in manifest: ${name}`);
    const creator = zip.readUInt16LE(p + 4) >>> 8;
    const mode = zip.readUInt32LE(p + 38) >>> 16;
    if (creator !== 3 || mode !== 0o100644) fail(`geen Unix-bestand met 0644-rechten: ${name}`);
    const local = zip.readUInt32LE(p + 42);
    if (local + 30 > centralStart || zip.readUInt32LE(local) !== 0x04034b50) fail(`lokale header ontbreekt: ${name}`);
    const localNameLength = zip.readUInt16LE(local + 26);
    const localName = zip.subarray(local + 30, local + 30 + localNameLength).toString('utf8');
    if (localName !== name) fail(`lokale en centrale bestandsnaam verschillen: ${name}`);
    const method = zip.readUInt16LE(p + 10);
    if (![0, 8].includes(method) || method !== zip.readUInt16LE(local + 8)) fail(`compressiemethode verschilt: ${name}`);
    const start = local + 30 + localNameLength + zip.readUInt16LE(local + 28);
    const size = zip.readUInt32LE(p + 20);
    if (start + size > centralStart) fail(`afgebroken inhoud: ${name}`);
    const compressed = zip.subarray(start, start + size);
    const data = method === 8 ? inflateRawSync(compressed) : compressed;
    if (data.length !== zip.readUInt32LE(p + 24)) fail(`bestandsgrootte verschilt: ${name}`);
    const hash = createHash('sha256').update(data).digest('hex');
    if (hash !== expectedHashes[name]) fail(`SHA-256 verschilt: ${name}`);
    p = next;
  }
  if (p !== end || end - centralStart !== zip.readUInt32LE(end + 12)) fail('centrale directorylengte verschilt');
  if (!Object.hasOwn(expectedHashes, 'public_html/index.html') || !Object.hasOwn(expectedHashes, 'public_html/.htaccess')) fail('index.html of .htaccess ontbreekt');
  return { verifiedFiles: count, pathSeparator: '/', creator: 'Unix', fileMode: '0644', localAndCentralNamesMatch: true, payloadHashesMatch: true };
}

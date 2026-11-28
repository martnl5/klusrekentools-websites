// Controle van de productieconfiguratie (site.production.json). Gebruikt door build.mjs, release.mjs en tests.
import { readFile } from 'node:fs/promises';

const BLOCKED_TLDS = ['test', 'example', 'invalid', 'localhost', 'local', 'internal', 'lan', 'home', 'corp', 'localdomain'];
const PLACEHOLDER_WORDS = ['example', 'exemple', 'voorbeeld', 'placeholder', 'votredomaine', 'votre-domaine', 'mondomaine',
  'mon-domaine', 'jouwdomein', 'jouw-domein', 'domein', 'domaine', 'yourdomain', 'your-domain', 'xxx', 'todo', 'tbd'];
// CalcuBati krijgt een eigen domein; bestaande sites mogen niet als productie-origin dienen.
const OTHER_SITES = ['klusrekentools.nl', 'klusrekentools.be', 'heimwerkrechner.de'];

/** Controleert en normaliseert een productie-origin. */
export function validateOrigin(input, { allowTestOrigin = false } = {}) {
  if (typeof input !== 'string' || !input.trim()) return { ok: false, error: 'origin ontbreekt' };
  let u;
  try { u = new URL(input.trim()); } catch { return { ok: false, error: `origin is geen geldige URL: ${input}` }; }
  if (u.protocol !== 'https:') return { ok: false, error: 'origin moet met https:// beginnen' };
  if (u.username || u.password) return { ok: false, error: 'origin mag geen gebruikersnaam of wachtwoord bevatten' };
  if (u.port) return { ok: false, error: 'origin mag geen poort bevatten' };
  if (u.pathname !== '/' || u.search || u.hash || /\/./.test(input.trim().replace(/^https:\/\//, ''))) {
    return { ok: false, error: 'origin is alleen schema + domein, zonder pad (de site staat in de root), bv. https://www.mijndomein.fr' };
  }
  const host = u.hostname.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.startsWith('[')) return { ok: false, error: 'origin mag geen IP-adres zijn' };
  const labels = host.split('.');
  if (labels.length < 2 || !/^[a-z]{2,}$|^xn--[a-z0-9-]+$/.test(labels.at(-1))) return { ok: false, error: `ongeldige domeinnaam: ${host}` };
  const tld = labels.at(-1);
  if (BLOCKED_TLDS.includes(tld) && !(allowTestOrigin && tld === 'test')) return { ok: false, error: `testdomein niet toegestaan in productie: ${host}` };
  if (labels.some(l => PLACEHOLDER_WORDS.includes(l) || /^(example|exemple|voorbeeld|placeholder)/.test(l))) {
    return { ok: false, error: `origin lijkt een voorbeeld- of placeholderdomein: ${host}` };
  }
  if (OTHER_SITES.some(s => host === s || host.endsWith('.' + s))) {
    return { ok: false, error: `${host} hoort bij een bestaande site; CalcuBati krijgt een eigen domein` };
  }
  return { ok: true, origin: `https://${host}`, host, test: tld === 'test' };
}

const ALLOWED = {
  origin: 'string', contactEmail: 'string', ga4MeasurementId: 'string', ga4Required: 'boolean', googlePlayUrl: 'string', googleSiteVerification: 'string',
  company: { phone: 'string' },
  hosting: { name: 'string', address: 'string', phone: 'string' },
  leads: { enabled: 'boolean' },
  redirects: { forceHttpsAndHost: 'boolean' },
};

function checkShape(obj, shape, prefix, errors) {
  for (const [k, val] of Object.entries(obj)) {
    if (k.startsWith('_')) continue; // toelichting in het JSON-bestand
    const want = shape[k];
    const key = prefix + k;
    if (want === undefined) { errors.push(`onbekende sleutel "${key}" (typfout?)`); continue; }
    if (typeof want === 'object') {
      if (!val || typeof val !== 'object' || Array.isArray(val)) errors.push(`"${key}" moet een object zijn`);
      else checkShape(val, want, key + '.', errors);
    } else if (typeof val !== want) errors.push(`"${key}" moet van het type ${want} zijn`);
  }
}

/**
 * Leest en controleert de productieconfiguratie.
 * @returns {{ errors: string[], warnings: string[], values: object|null, origin: object|null }}
 */
export function checkProductionConfig(json, base, { allowTestOrigin = false } = {}) {
  const errors = [], warnings = [];
  if (!json || typeof json !== 'object') return { errors: ['configuratie is geen JSON-object'], warnings, values: null, origin: null };
  checkShape(json, ALLOWED, '', errors);
  const origin = validateOrigin(json.origin, { allowTestOrigin });
  if (!origin.ok) errors.push(origin.error);
  const hosting = { ...base.hosting, ...(json.hosting || {}) };
  if (!hosting.name?.trim()) errors.push('hosting.name ontbreekt (naam van de hostingprovider van het nieuwe domein, voor de mentions légales)');
  if (!hosting.address?.trim()) errors.push('hosting.address ontbreekt (volledig adres van de hostingprovider)');
  const company = { ...base.company, ...(json.company || {}) };
  for (const k of ['tradeName', 'person', 'address', 'kvk', 'vat']) if (!company[k]?.trim()) errors.push(`company.${k} ontbreekt in src/site.config.mjs`);
  const contactEmail = json.contactEmail ?? base.contactEmail;
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(contactEmail || '')) errors.push('contactEmail ontbreekt of is ongeldig');
  if (!company.phone?.trim()) warnings.push('company.phone is leeg: de Franse LCEN (art. 6-III) noemt een telefoonnummer van de uitgever; of dit voor een in NL gevestigde uitgever verplicht is, is niet zeker — zie PRODUCTIECHECK.md');
  if (!hosting.phone?.trim()) warnings.push('hosting.phone is leeg: de LCEN noemt ook het telefoonnummer van de host — aanbevolen');
  if (origin.ok && contactEmail && !contactEmail.toLowerCase().endsWith('@' + origin.host.replace(/^www\./, ''))) {
    warnings.push(`contactEmail (${contactEmail}) staat niet op het nieuwe domein; toegestaan, maar overweeg een adres op ${origin.host.replace(/^www\./, '')}`);
  }
  const ga4 = json.ga4MeasurementId ?? '';
  if (json.ga4Required && !ga4) errors.push('GA4 is verplicht voor deze release: vul het echte CalcuBati-webstream-ID (G-...) in ga4MeasurementId in');
  if (ga4 && !/^G-[A-Z0-9]{4,}$/.test(ga4)) errors.push('ga4MeasurementId heeft niet de vorm G-XXXXXXX');
  if (ga4) warnings.push('GA4 staat AAN: alleen na vastgesteld toestemmingsbeleid (consentbanner is ingebouwd)');
  const leads = { enabled: false, ...(json.leads || {}) };
  if (leads.enabled) warnings.push('leads staan AAN: upload ook private/calcubati-lead.config.php buiten de webroot en zet de modus server-side (zie docs/DEPLOY.md)');
  const gp = json.googlePlayUrl ?? '';
  if (gp && !/^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+/.test(gp)) errors.push('googlePlayUrl is geen geldige Google Play-link');
  const gsv = json.googleSiteVerification ?? '';
  if (gsv && !/^[A-Za-z0-9_-]{20,100}$/.test(gsv)) errors.push('googleSiteVerification is geen geldige Search Console-code (alleen de content-waarde van de meta-tag)');
  return {
    errors, warnings, origin: origin.ok ? origin : null,
    values: { origin: origin.ok ? origin.origin : '', contactEmail, company, hosting, ga4MeasurementId: ga4, googlePlayUrl: gp, leads, googleSiteVerification: gsv,
      redirects: { forceHttpsAndHost: true, ...(json.redirects || {}) } },
  };
}

export async function readProductionConfig(file) {
  let text;
  try { text = await readFile(file, 'utf8'); }
  catch { return { missing: true, json: null }; }
  try { return { missing: false, json: JSON.parse(text) }; }
  catch (e) { return { missing: false, json: null, parseError: e.message }; }
}

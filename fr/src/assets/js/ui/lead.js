// Offerte-drawer. Beheert focus (native <dialog>), sluit met Escape, en verstuurt alleen als de SERVER aangeeft
// dat aanvragen worden aangenomen. Een testantwoord wordt altijd als test getoond, nooit als verzonden aanvraag.
import t from '../i18n/fr.js';

const dialog = document.getElementById('lead-drawer');
const openers = document.querySelectorAll('[data-lead-open]');

if (dialog && openers.length) {
  const endpoint = dialog.dataset.endpoint;
  const form = dialog.querySelector('[data-lead-form]');
  const fieldset = dialog.querySelector('[data-lead-fieldset]');
  const stateNode = dialog.querySelector('[data-lead-state]');
  const banner = dialog.querySelector('[data-lead-banner]');
  const submit = dialog.querySelector('[data-lead-submit]');
  let lastTrigger = null;
  let token = null;
  let busy = false;
  let idempotencyKey = null;

  const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));
  const setState = msg => { stateNode.textContent = msg; };

  async function checkAvailability() {
    fieldset.disabled = true;
    banner.hidden = true;
    setState('Vérification de la disponibilité…');
    try {
      const res = await fetch(endpoint, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.accepting) { setState(t.lead.disabled); return; }
      token = data.token;
      if (data.mode === 'test') { banner.textContent = t.lead.testBanner; banner.hidden = false; }
      setState(data.mode === 'test' ? 'Formulaire en mode test.' : 'Remplissez le formulaire pour envoyer votre demande.');
      fieldset.disabled = false;
      idempotencyKey = newKey();
    } catch {
      setState(t.lead.unreachable);
    }
  }

  function open(trigger) {
    lastTrigger = trigger;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    dialog.querySelector('[data-lead-close]').focus();
    checkAvailability();
  }
  function close() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else if (dialog.hasAttribute('open')) { dialog.removeAttribute('open'); lastTrigger?.focus(); }
  }
  dialog.addEventListener('close', () => lastTrigger?.focus());
  // Escape: <dialog> sluit native via 'cancel'; fallback voor browsers zonder showModal.
  dialog.addEventListener('keydown', e => { if (e.key === 'Escape' && typeof dialog.showModal !== 'function') { e.preventDefault(); close(); } });
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); }); // klik op backdrop
  dialog.querySelector('[data-lead-close]').addEventListener('click', close);
  openers.forEach(btn => btn.addEventListener('click', () => open(btn)));

  function fieldErrors(fields = {}) {
    const map = { postcode: 'lead-postcode', name: 'lead-name', email: 'lead-email', phone: 'lead-phone', consentQuote: 'lead-consent-quote' };
    const messages = { postcode: 'Code postal français à 5 chiffres.', name: 'Indiquez votre nom (2 à 80 caractères).', email: 'Adresse e-mail invalide.', phone: 'Numéro de téléphone invalide.', consentQuote: 'Ce consentement est nécessaire pour traiter la demande.' };
    for (const id of Object.values(map)) {
      const input = document.getElementById(id);
      input?.removeAttribute('aria-invalid');
      const err = document.getElementById(id + '-error');
      if (err) err.textContent = '';
    }
    let first = null;
    for (const [key, id] of Object.entries(map)) {
      if (!fields[key]) continue;
      const input = document.getElementById(id);
      input?.setAttribute('aria-invalid', 'true');
      const err = document.getElementById(id + '-error');
      if (err) err.textContent = messages[key];
      first ??= input;
    }
    first?.focus();
  }

  function clientValidate(data) {
    const f = {};
    if (!/^\d{5}$/.test(data.postcode)) f.postcode = 1;
    if (data.name.trim().length < 2) f.name = 1;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) f.email = 1;
    if (data.phone && !/^\+?[0-9 ().-]{6,20}$/.test(data.phone)) f.phone = 1;
    if (!data.consentQuote) f.consentQuote = 1;
    return f;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy || fieldset.disabled) return;
    const fd = new FormData(form);
    const data = {
      category: fd.get('category'), postcode: String(fd.get('postcode') || '').trim(), name: String(fd.get('name') || ''),
      email: String(fd.get('email') || '').trim(), phone: String(fd.get('phone') || '').trim(), message: String(fd.get('message') || ''),
      consentQuote: fd.get('consentQuote') === 'on', consentMarketing: fd.get('consentMarketing') === 'on',
      website: String(fd.get('website') || ''), token, idempotencyKey,
    };
    const errs = clientValidate(data);
    fieldErrors(errs);
    if (Object.keys(errs).length) { setState(t.lead.invalid); return; }
    busy = true;
    submit.disabled = true;
    setState(t.lead.sending);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data), signal: ctrl.signal });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok && out.duplicate) setState(t.lead.duplicate(out.reference));
      else if (res.ok && out.ok && out.test === true && out.sent === false) { setState(t.lead.testOk(out.reference)); form.reset(); idempotencyKey = newKey(); }
      else if (res.ok && out.ok && out.sent === true) { setState(t.lead.liveOk(out.reference)); form.reset(); fieldset.disabled = true; }
      else if (res.status === 422 && out.code === 'invalid') { fieldErrors(out.fields); setState(t.lead.invalid); }
      else if (res.status === 422 && out.code === 'token') { setState(t.lead.token); checkAvailability(); }
      else if (res.status === 429) setState(t.lead.rateLimited);
      else if (res.status === 503) { setState(t.lead.disabled); fieldset.disabled = true; }
      else if (out.code === 'rejected') setState(t.lead.rejected);
      else if (out.code === 'timeout') setState(t.lead.timeout);
      else setState(t.lead.error);
    } catch (err) {
      setState(err.name === 'AbortError' ? t.lead.timeout : t.lead.unreachable);
    } finally {
      clearTimeout(timer);
      busy = false;
      submit.disabled = false;
    }
  });
}

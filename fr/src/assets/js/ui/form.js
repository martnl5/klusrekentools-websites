// Gedeelde formulierkoppeling voor alle calculators.
import t from '../i18n/fr.js';
import { measure } from './measure.js';

export function readForm(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; continue; }
    if (el.type === 'checkbox') { out[el.name] = el.checked ? '1' : '0'; continue; }
    out[el.name] = el.value;
  }
  return out;
}

export function errorText(err) {
  const msg = t.errors[err.code];
  return typeof msg === 'function' ? msg(String(err.limit).replace('.', ',')) : (msg || t.errors.nan);
}

export function showErrors(form, errors = {}) {
  for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const node of form.querySelectorAll('.field-error')) node.textContent = '';
  for (const [name, err] of Object.entries(errors)) {
    const field = form.elements.namedItem(name);
    const node = form.querySelector(`#${CSS.escape(name)}-error`);
    if (field && field.setAttribute) field.setAttribute('aria-invalid', 'true');
    if (node) node.textContent = errorText(err);
  }
}

export function setText(root, key, value) {
  for (const node of root.querySelectorAll(`[data-out="${key}"]`)) node.textContent = value;
}

export function setVisible(root, key, visible) {
  for (const node of root.querySelectorAll(`[data-show="${key}"]`)) node.hidden = !visible;
}

/**
 * Koppelt een formulier aan een rekenfunctie.
 * compute(values) → resultaat met .valid / .errors; render(result, values) vult de uitkomst.
 */
export function bindCalculator({ form, result, compute, render, onInvalid }) {
  const status = result.querySelector('[data-status]');
  let timer = null;
  let touched = false;

  function run({ focus = false, showAll = false } = {}) {
    const values = readForm(form);
    const res = compute(values);
    if (!res.valid && !res.partial) {
      if (showAll || touched) showErrors(form, res.errors);
      result.dataset.state = 'invalid';
      if (status) status.textContent = t.status.invalid;
      // Geen oude uitkomst laten staan naast ongeldige invoer.
      for (const node of result.querySelectorAll('[data-out]')) node.textContent = '—';
      onInvalid?.(res);
      result.dispatchEvent(new CustomEvent('calcubati:result', { detail: { valid: false, touched } }));
      if (focus) {
        const first = Object.keys(res.errors || {})[0];
        form.elements.namedItem(first)?.focus?.();
      }
      return res;
    }
    showErrors(form, (showAll || touched) ? (res.errors || {}) : {});
    result.dataset.state = 'ready';
    if (status) status.textContent = t.status.ready;
    render(res, values);
    result.dispatchEvent(new CustomEvent('calcubati:result', { detail: { valid: res.valid, touched } }));
    if (touched) measure('calculate');   // eerste geldige berekening na invoer van de bezoeker (niet de standaardwaarden)
    if (focus) result.focus({ preventScroll: false });
    return res;
  }

  // Mobiele snelkoppeling verbergen zolang het resultaat zelf in beeld is.
  const jump = result.querySelector('[data-result-jump]');
  if (jump && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { jump.dataset.hidden = String(e.isIntersecting); }, { threshold: 0.15 })
      .observe(result.querySelector('.result-main') || result);
  }

  form.addEventListener('input', () => {
    touched = true;
    clearTimeout(timer);
    timer = setTimeout(() => run(), 250);
  });
  form.addEventListener('change', () => { touched = true; run(); });
  form.addEventListener('submit', event => { event.preventDefault(); touched = true; run({ focus: true, showAll: true }); });
  run();
  return { run };
}

/** Koppelt [data-toggle-group] radio's aan [data-group="waarde"] blokken (bv. invoermodus). */
export function bindToggles(form) {
  const update = () => {
    for (const ctrl of form.querySelectorAll('[data-toggle]')) {
      const name = ctrl.dataset.toggle;
      const field = form.elements.namedItem(name);
      const value = field?.value ?? '';
      for (const block of form.querySelectorAll(`[data-when="${name}"]`)) {
        const show = block.dataset.is.split(' ').includes(value);
        block.hidden = !show;
        for (const input of block.querySelectorAll('input,select,textarea')) input.disabled = !show;
      }
    }
  };
  form.addEventListener('change', update);
  update();
}

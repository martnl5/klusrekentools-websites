/* Inline foutmeldingen en Enter-bediening voor de eenvoudige calculators (verf, beton).
   Het rekenmodel in de pagina blijft ongewijzigd; dit script vervangt alleen de
   browser-alert door een melding bij het formulier en laat Enter de berekening starten. */
(function attachCalcInline(root) {
  'use strict';
  if (!root || !root.document) return;
  const doc = root.document;
  let box = null;
  let invalidField = null;

  function ensureBox() {
    if (box) return box;
    const card = doc.querySelector('.calc-card');
    const button = card && card.querySelector('.calc-btn');
    if (!button) return null;
    box = doc.createElement('p');
    box.className = 'calc-inline-error';
    box.id = 'calcInlineError';
    box.setAttribute('role', 'alert');
    box.hidden = true;
    button.before(box);
    return box;
  }

  function clear() {
    if (box) { box.hidden = true; box.textContent = ''; }
    if (invalidField) {
      invalidField.removeAttribute('aria-invalid');
      invalidField.removeAttribute('aria-describedby');
      invalidField = null;
    }
  }

  function error(message, fieldId) {
    const target = ensureBox();
    if (!target) return;
    clear();
    target.textContent = message;
    target.hidden = false;
    // Geen oude uitkomst naast een foutmelding laten staan.
    const panel = doc.getElementById('resultPanel');
    if (panel) panel.style.display = 'none';
    const field = fieldId ? doc.getElementById(fieldId) : null;
    if (field) {
      invalidField = field;
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', target.id);
      field.focus();
    }
  }

  function firstEmpty(ids) {
    for (const id of ids) {
      const el = doc.getElementById(id);
      const value = el ? parseFloat(el.value) : NaN;
      if (!(value > 0)) return id;
    }
    return ids[0];
  }

  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.defaultPrevented) return;
    const target = event.target;
    if (!target || target.tagName !== 'INPUT' || !target.closest('.calc-card')) return;
    if (typeof root.calculate !== 'function') return;
    event.preventDefault();
    const button = target.closest('.calc-card').querySelector('.calc-btn:not(.secondary)');
    if (button) button.click();
    else root.calculate();
  });

  root.KrtCalcInline = { error, clear, firstEmpty };
})(typeof window !== 'undefined' ? window : null);

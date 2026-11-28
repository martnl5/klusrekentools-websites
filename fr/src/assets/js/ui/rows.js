// Herhaalbare rijen (wanden). De markup komt uit een <template data-row-template> in de pagina,
// zodat HTML en JS niet uit elkaar lopen. Indexen blijven uniek (geen hernummering), labels wel.
import t from '../i18n/fr.js';

export function bindRows(form, { max = 12, min = 1 } = {}) {
  const list = form.querySelector('[data-rows]');
  const tpl = form.querySelector('[data-row-template]');
  const addBtn = form.querySelector('[data-row-add]');
  const status = form.querySelector('[data-row-status]');
  if (!list || !tpl || !addBtn) return;
  let next = list.querySelectorAll('[data-row]').length;

  const rows = () => [...list.querySelectorAll('[data-row]')];
  function renumber() {
    rows().forEach((row, n) => {
      for (const el of row.querySelectorAll('[data-row-number]')) el.textContent = String(n + 1);
      const del = row.querySelector('[data-row-remove]');
      if (del) { del.hidden = rows().length <= min; del.setAttribute('aria-label', `Supprimer le mur ${n + 1}`); }
    });
    addBtn.disabled = rows().length >= max;
  }
  function changed() { form.dispatchEvent(new Event('input', { bubbles: true })); }

  addBtn.addEventListener('click', () => {
    if (rows().length >= max) return;
    const i = next++;
    const html = tpl.innerHTML.replaceAll('__i__', String(i));
    list.insertAdjacentHTML('beforeend', html);
    renumber();
    const row = rows().at(-1);
    row.querySelector('input')?.focus();
    if (status) status.textContent = t.rows.added(rows().length);
    changed();
  });
  list.addEventListener('click', e => {
    const btn = e.target.closest('[data-row-remove]');
    if (!btn) return;
    const row = btn.closest('[data-row]');
    const all = rows();
    const idx = all.indexOf(row);
    if (all.length <= min) return;
    row.remove();
    renumber();
    const target = rows()[Math.max(0, idx - 1)]?.querySelector('input') || addBtn;
    target.focus();
    if (status) status.textContent = t.rows.removed(rows().length);
    changed();
  });
  renumber();
}

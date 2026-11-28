import { measure } from './measure.js';

// Navigatie-uitklappers: één tegelijk open, sluiten met Escape (focus terug naar de knop) of klik/focus erbuiten.
const drops = [...document.querySelectorAll('[data-nav-drop]')];
const closeAll = except => drops.forEach(d => { if (d !== except) d.open = false; });
drops.forEach(d => d.addEventListener('toggle', () => { if (d.open) closeAll(d); }));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = drops.find(d => d.open);
  if (open) { open.open = false; open.querySelector('summary').focus(); }
});
document.addEventListener('click', e => { if (!e.target.closest('[data-nav-drop]')) closeAll(null); });
document.addEventListener('focusin', e => { if (!e.target.closest('[data-nav-drop]')) closeAll(null); });

// Afdrukken van het resultaat (print-CSS toont invoer + resultaat).
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });

// Vervolgstap gekozen (alleen het doelpad, geen invoer).
document.addEventListener('click', e => { const a = e.target.closest('a[data-next-step]'); if (a) measure('next_step', { link_path: new URL(a.href).pathname }); });

// Offerteknop: categorie meeschakelen met een formulierveld (bv. isolatie: combles → "Isolation des combles").
const quote = document.querySelector('[data-quote-map]');
if (quote) {
  let map = {};
  try { map = JSON.parse(quote.dataset.quoteMap); } catch { /* ongeldige kaart: vaste categorie blijft */ }
  const link = quote.querySelector('[data-quote-cta]');
  const base = link.dataset.quoteCat;
  const update = () => {
    const form = document.getElementById('calc-form');
    if (!form) return;
    let cat = base;
    for (const [field, values] of Object.entries(map)) {
      const el = form.elements[field];
      const v = el && (el instanceof RadioNodeList ? el.value : el.value);
      if (v && values[v]) cat = values[v];
    }
    if (!/^\d+$/.test(cat)) return;
    const u = new URL(link.href);
    u.searchParams.set('c', cat);
    link.href = u.href;
    link.dataset.quoteCat = cat;
  };
  document.addEventListener('input', update);
  document.addEventListener('change', update);
  update();
}
// Klik op de offerteknop: alleen paginapad + categorienummer (geen invoer of resultaten).
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-quote-cta]');
  if (a && /^\d+$/.test(a.dataset.quoteCat || '')) measure('lead_cta_click', { quote_category: a.dataset.quoteCat });
});

document.addEventListener('click', e => {
  if (e.target.closest('a[data-app-material-list]')) measure('app_cta_click');
});

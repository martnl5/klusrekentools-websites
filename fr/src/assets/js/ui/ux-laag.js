// UX-laag voor CalcuBati — "Calcul rapide / Affiner le calcul", materialenlijst en funnel-meting.
// Config-gestuurd per calculator (ux-config.js). De bestaande rekenengine (bindCalculator) blijft
// ongewijzigd. Herstel t.o.v. eerste oplevering (controlerapport 27-11):
// - lijst volgt de ACTUELE geldige uitkomst (inhoud van #resultat), wist bij gewijzigde/ongeldige invoer;
// - verfijnknop (advanced) voor productdata/technische invoer;
// - meting: echte start, geldig resultaat na gebruikersactie (eenmalig per resultaatmoment),
//   lijstweergave eenmalig, echte categorie-/partneracties; autonome voorbeeldresultaten tellen niet;
//   na late toestemming worden hangende events alsnog verstuurd;
// - kooplinks via URL/searchParams (query vóór fragment), HTTPS-only, zichtbaar commercieel.
import { measureWithConsent } from './measure.js';
import configs from './ux-config.js';

const slug = location.pathname.split('/').filter(Boolean)[0] || '';
const cfg = configs[slug];
if (cfg) init();

function out(key) {
  const el = document.querySelector('#resultat [data-out="' + key + '"]');
  return el ? el.textContent.trim() : '';
}
function isReady() {
  const r = document.getElementById('resultat');
  return !!r && r.dataset.state === 'ready';
}
function resultKey() {
  const r = document.getElementById('resultat');
  return r ? r.textContent.replace(/\s+/g, ' ').trim() : '';
}
function affiliateLink(category) {
  const partners = (cfg && cfg.partners) || [];
  const p = partners.find((x) => x.active === true && Array.isArray(x.categories) && x.categories.includes(category));
  if (!p) return null;
  let u;
  try { u = new URL(p.url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  if (p.campaignId) u.searchParams.set(p.campaignParam || 'campaign', p.campaignId);
  if (p.trackingParam) u.searchParams.set(p.trackingParam, category);
  return { url: u.toString(), partner: p.slug || 'partner', partnerName: p.name || p.slug || 'partner' };
}

function setupAdvanced(form, state) {
  if (!cfg.advanced || !cfg.advanced.length) return;
  const containers = cfg.advanced.map((id) => {
    const named = form.elements.namedItem(id);
    const el = document.getElementById(id) || (named?.nodeType === 1 ? named : named?.[0]);
    if (!el) return null;
    return el.closest('.field') || el.closest('fieldset') || el.parentElement;
  }).filter(Boolean);
  if (!containers.length) return;
  for (const container of containers) container.dataset.krtAdvancedField = '';
  form.dataset.krtAdvancedOpen = 'false';
  for (const fieldset of form.querySelectorAll('fieldset')) {
    const fields = [...fieldset.querySelectorAll('input, select, textarea')];
    if (fields.length && fields.every(field => field.closest('[data-krt-advanced-field]'))) fieldset.dataset.krtAdvancedField = '';
  }
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'krt-advanced-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', form.id);
  toggle.textContent = 'Affiner le calcul';
  const submit = form.querySelector('button[type="submit"]');
  if (submit) submit.before(toggle);
  else form.append(toggle);
  function setAdvancedOpen(open) {
    form.dataset.krtAdvancedOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Masquer les réglages avancés' : 'Affiner le calcul';
    if (open) { state.advancedOpened = true; state.evaluate(); }
  }
  toggle.addEventListener('click', () => setAdvancedOpen(form.dataset.krtAdvancedOpen !== 'true'));
  const trigger = cfg.openAdvancedOn;
  if (trigger) {
    const field = form.elements.namedItem(trigger.field);
    field?.addEventListener('change', () => {
      if (field.value === trigger.value) setAdvancedOpen(true);
    });
  }
}

function setupMaterials(state) {
  if (typeof cfg.derive !== 'function') return;
  const result = document.getElementById('resultat');
  if (!result) return;
  const block = document.createElement('section');
  block.className = 'krt-materials';
  block.setAttribute('aria-labelledby', 'krt-materials-title');
  block.hidden = true;
  block.innerHTML = '<h2 id="krt-materials-title"></h2><p class="krt-materials-intro"></p><ul class="krt-materials-list"></ul><p class="krt-materials-disclosure" hidden></p>';
  block.querySelector('h2').textContent = cfg.matTitle || 'Matériaux nécessaires';
  block.querySelector('.krt-materials-intro').textContent = cfg.intro || '';
  block.querySelector('.krt-materials-disclosure').textContent = cfg.commercialNote || 'Les liens d’achat sont commerciaux (affiliation).';
  const list = block.querySelector('.krt-materials-list');
  const disclosure = block.querySelector('.krt-materials-disclosure');
  result.parentNode.insertBefore(block, result.nextSibling);

  const form = document.getElementById('calc-form');
  if (form) {
    const invalidate = () => { block.hidden = true; state.materialsShown = false; };
    form.addEventListener('input', invalidate);
  }

  let io = null;
  function render() {
    if (!isReady()) { block.hidden = true; state.materialsShown = false; return; }
    let items = [];
    try { items = cfg.derive({ out }) || []; } catch { items = []; }
    items = items.filter((it) => it && it.quantity && /\d/.test(String(it.quantity)));
    if (!items.length) { block.hidden = true; state.materialsShown = false; return; }
    list.replaceChildren();
    let hasBuy = false;
    for (const it of items) {
      const li = document.createElement('li');
      li.className = 'krt-material';
      // Matériau et quantité lisibles directement ; une note seulement si le matériau a sa propre hypothèse.
      const row = document.createElement('div');
      row.className = 'krt-material-row';
      const name = document.createElement('span');
      name.className = 'krt-material-name';
      name.textContent = it.label;
      const qty = document.createElement('span');
      qty.className = 'krt-material-qty';
      qty.textContent = it.quantity;
      row.append(name, qty);
      li.append(row);
      if (it.note) {
        const detail = document.createElement('p');
        detail.className = 'krt-material-detail';
        detail.textContent = it.note;
        li.append(detail);
      }
      const link = affiliateLink(it.category);
      if (link) {
        hasBuy = true;
        const a = document.createElement('a');
        a.className = 'krt-material-buy';
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer sponsored';
        a.textContent = (cfg.buyLabel || 'Voir une option d’achat') + ' · ' + link.partnerName;
        a.addEventListener('click', () => measureWithConsent('affiliate_click', { material_category: it.category, affiliate_partner: link.partner }));
        li.appendChild(a);
      }
      list.appendChild(li);
    }
    disclosure.hidden = !hasBuy;
    block.hidden = false;
    state.materialsShown = true;
    if (!io && 'IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { state.materialsIntersected = true; state.evaluate(); }
      }, { threshold: 0.2 });
      io.observe(block);
    }
    state.evaluate();
  }
  result.addEventListener('calcubati:result', render);
  render();
}

function init() {
  const form = document.getElementById('calc-form');
  const result = document.getElementById('resultat');
  if (!form || !result) return;
  const state = {
    userActed: false, resultFromInput: false, startSent: false, advancedOpened: false, advancedSent: false,
    materialsShown: false, materialsIntersected: false, materialsViewSent: false, lastResultKey: null
  };
  state.evaluate = function () {
    if (!state.startSent && state.userActed) state.startSent = measureWithConsent('calculator_start');
    if (!state.advancedSent && state.advancedOpened) state.advancedSent = measureWithConsent('advanced_open');
    if (state.resultFromInput && isReady()) {
      const key = resultKey();
      if (key && key !== state.lastResultKey && measureWithConsent('calculator_result')) state.lastResultKey = key;
    }
    if (!state.materialsViewSent && state.materialsShown && state.materialsIntersected && state.userActed) {
      state.materialsViewSent = measureWithConsent('materials_view');
    }
  };
  form.addEventListener('input', () => {
    state.userActed = true;
    state.resultFromInput = false;
    state.evaluate();
  });
  result.addEventListener('calcubati:result', ({ detail }) => {
    if (detail.touched) state.userActed = true;
    state.resultFromInput = detail.touched && detail.valid;
    state.evaluate();
  });
  setupAdvanced(form, state);
  setupMaterials(state);
  // Late toestemming: consent.js vuurt dit signaal na accepteren; hangende events gaan alsnog.
  document.addEventListener('calcubati:consent-granted', () => state.evaluate());
  state.evaluate();
}
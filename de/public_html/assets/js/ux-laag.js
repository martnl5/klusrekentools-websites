/* UX-laag — "Snel berekenen / Berekening verfijnen", materialenlijst en funnel-meting.
   Config-gestuurd per calculator (window.KRT_UX_CONFIG). De bestaande rekenengine blijft
   ongewijzigd: de snelle modus verbergt alleen geavanceerde velden (met hun bestaande waarden).

   Herstel t.o.v. eerste oplevering (controlerapport 27-11):
   - De materialenlijst volgt de ACTUELE geldige rekenuitkomst (inhoud van de resultaatvelden),
     niet enkel de zichtbaarheid van de container; bij ongeldige invoer verdwijnt de lijst.
   - Meting: echte start, geldig resultaat na gebruikersactie (eenmalig per resultaatmoment),
     lijstweergave eenmalig, echte categorie- en partneracties. Autonome voorbeeldresultaten
     bij het laden tellen niet mee. Na late toestemming worden hangende events alsnog verstuurd.
   - Elk event draagt markt + calculator_id. Materialen staan als leesbare regels in de lijst
     (geen uitklapknop); een koopknop verschijnt alleen bij een goedgekeurde partner en is
     zichtbaar commercieel.
   Herstel 28-11: een resultaat telt precies een keer per bewuste berekening, ook met
     standaardwaarden; fouten in verborgen verfijnvelden klappen het blok open. */
(function attachUx(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.addEventListener('DOMContentLoaded', () => api.bootstrap(root, root.document));
})(typeof globalThis !== 'undefined' ? globalThis : this, function uxFactory() {
  'use strict';

  function track(root, name, params) {
    const a = root.KlusAnalytics;
    if (a && typeof a.track === 'function') return a.track(name, params) === true;
    return false;
  }

  function fieldContainer(doc, id) {
    const el = doc.getElementById(id);
    if (!el) return null;
    if (el.tagName === 'FIELDSET') return el;
    return el.closest('.field') || el.closest('fieldset') || el.parentElement;
  }

  function isReady(root, doc, cfg) {
    const status = doc.querySelector(cfg.resultStatus || '#resultStatus');
    if (status && status.dataset && status.dataset.state) return status.dataset.state === 'ready';
    if (cfg.readySelector) {
      const el = doc.querySelector(cfg.readySelector);
      if (!el) return false;
      const t = el.textContent.trim();
      return t.length > 0 && !/^(—|Vul |Nog niet|Controleer |Prüfe |Gib |Bitte |Noch nicht|Indiquez)/.test(t);
    }
    const panel = doc.querySelector(cfg.resultPanel || '#resultPanel');
    if (!panel || panel.hidden) return false;
    return root.getComputedStyle(panel).display !== 'none';
  }

  function resultKey(root, doc, cfg) {
    const el = doc.querySelector(cfg.readySelector || cfg.resultPanel || '#resultPanel');
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function setupAdvanced(root, doc, cfg, state) {
    const adv = cfg.advanced;
    if (!adv || !Array.isArray(adv.fields) || !adv.fields.length) return;
    const form = doc.querySelector(cfg.form || 'form');
    if (!form) return;
    const containers = adv.fields.map((id) => fieldContainer(doc, id)).filter(Boolean);
    if (!containers.length) return;
    if (!form.id) form.id = 'krt-calculator-form';
    const useOriginalLayout = adv.inPlace === true;
    const region = doc.createElement('div');
    if (useOriginalLayout) {
      for (const container of containers) container.dataset.krtAdvancedField = '';
      form.dataset.krtAdvancedOpen = 'false';
    } else {
      region.className = 'krt-advanced';
      region.id = 'krt-advanced-region';
      region.hidden = true;
      for (const container of containers) region.appendChild(container);
    }

    const toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.className = 'krt-advanced-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', useOriginalLayout ? form.id : region.id);
    toggle.textContent = adv.toggleLabel || 'Berekening verfijnen';

    const note = doc.createElement('p');
    note.className = 'krt-advanced-note';
    note.textContent = adv.note || '';
    note.hidden = true;

    const submit = form.querySelector('button[type="submit"]') || form.querySelector('button:not([type="button"])');
    if (submit) submit.before(toggle, note);
    else form.append(toggle, note);
    if (!useOriginalLayout) {
      note.after(region);
      form.querySelectorAll('fieldset').forEach((fs) => { if (!fs.querySelector('input, select, textarea')) fs.hidden = true; });
    }
    const setOpen = (open, byUser) => {
      if (useOriginalLayout) form.dataset.krtAdvancedOpen = String(open);
      else region.hidden = !open;
      note.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? (adv.hideLabel || 'Verberg geavanceerde instellingen') : (adv.toggleLabel || 'Berekening verfijnen');
      if (open && byUser) { state.advancedOpened = true; state.evaluate(); }
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') === 'false', true));
    // Een foutmelding bij een verborgen veld mag nooit onzichtbaar blijven: klap de
    // uitgebreide opties open zodra een van die velden ongeldig is.
    const hasHiddenError = () => containers.some((c) => {
      if (c.querySelector('[aria-invalid="true"], :invalid')) return true;
      return Array.from(c.querySelectorAll('.tap-error, .field-error, .error, [role="alert"]')).some((e) => e.textContent.trim().length > 0);
    });
    const revealErrors = () => {
      if (toggle.getAttribute('aria-expanded') === 'false' && hasHiddenError()) setOpen(true, false);
    };
    state.revealAdvancedErrors = () => root.setTimeout(revealErrors, 0);
  }

  function setupMaterials(root, doc, cfg, state) {
    const m = cfg.materials;
    if (!m || typeof m.derive !== 'function') return;
    const panel = doc.querySelector(cfg.resultPanel || '#resultPanel');
    const anchor = panel || doc.querySelector(cfg.readySelector || '#resultat');
    if (!anchor) return;
    const block = doc.createElement('section');
    block.className = 'krt-materials';
    block.setAttribute('aria-labelledby', 'krt-materials-title');
    block.hidden = true;
    const title = doc.createElement('h2');
    title.id = 'krt-materials-title';
    title.textContent = m.title || 'Benodigde materialen';
    const intro = doc.createElement('p');
    intro.className = 'krt-materials-intro';
    intro.textContent = m.intro || '';
    const list = doc.createElement('ul');
    list.className = 'krt-materials-list';
    const disclosure = doc.createElement('p');
    disclosure.className = 'krt-materials-disclosure';
    disclosure.hidden = true;
    disclosure.textContent = m.commercialNote || 'Kooplinks zijn commercieel (affiliate).';
    block.append(title, intro, list, disclosure);
    anchor.parentNode.insertBefore(block, anchor.nextSibling);

    // Bij gewijzigde invoer verdwijnt de lijst; hij keert pas terug als de engine een
    // nieuwe geldige uitkomst toont (mutatie van het resultaatpaneel). Zo blijft de lijst
    // nooit op een verouderde of ongeldige berekening staan.
    const formEl = doc.querySelector(cfg.form || 'form');
    if (formEl) {
      const invalidate = () => { block.hidden = true; state.materialsShown = false; };
      formEl.addEventListener('input', invalidate);
      formEl.addEventListener('change', invalidate);
    }

    const market = cfg.market;
    let io = null;
    function render() {
      if (!isReady(root, doc, cfg)) { block.hidden = true; state.materialsShown = false; return; }
      let items = [];
      try { items = m.derive(doc, root) || []; } catch (_) { items = []; }
      items = items.filter((it) => it && it.quantity && /\d/.test(String(it.quantity)));
      if (!items.length) { block.hidden = true; state.materialsShown = false; return; }
      list.replaceChildren();
      let hasBuy = false;
      for (const it of items) {
        const li = doc.createElement('li');
        li.className = 'krt-material';
        // Materiaal en hoeveelheid staan direct leesbaar in de lijst. Een toelichting verschijnt
        // alleen als het materiaal een eigen aanname heeft; er is geen uitklapknop meer.
        const row = doc.createElement('div');
        row.className = 'krt-material-row';
        const name = doc.createElement('span');
        name.className = 'krt-material-name';
        name.textContent = it.label;
        const qty = doc.createElement('span');
        qty.className = 'krt-material-qty';
        qty.textContent = it.quantity;
        row.append(name, qty);
        li.append(row);
        if (it.note) {
          const detail = doc.createElement('p');
          detail.className = 'krt-material-detail';
          detail.textContent = it.note;
          li.append(detail);
        }
        const link = root.KlusAffiliate && root.KlusAffiliate.linkFor(root, market, it.category);
        if (link) {
          hasBuy = true;
          const a = doc.createElement('a');
          a.className = 'krt-material-buy';
          a.href = link.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer sponsored';
          a.textContent = (m.buyLabel || 'Bekijk koopoptie') + ' · ' + link.partnerName;
          a.addEventListener('click', () => {
            track(root, 'affiliate_click', { calculator_id: cfg.calculatorId, market, material_category: it.category, affiliate_partner: link.partner });
          });
          li.appendChild(a);
        }
        list.appendChild(li);
      }
      disclosure.hidden = !hasBuy;
      block.hidden = false;
      state.materialsShown = true;
      if (!io && 'IntersectionObserver' in root) {
        io = new root.IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) { state.materialsIntersected = true; state.evaluate(); }
        }, { threshold: 0.2 });
        io.observe(block);
      }
      state.evaluate();
    }
    const status = doc.querySelector(cfg.resultStatus || '#resultStatus');
    const mo = new root.MutationObserver(render);
    if (panel) mo.observe(panel, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden', 'class', 'data-state'] });
    if (status && status !== panel) mo.observe(status, { attributes: true, attributeFilter: ['data-state'] });
    if (cfg.readySelector) { const r = doc.querySelector(cfg.readySelector); if (r) mo.observe(r, { childList: true, characterData: true, subtree: true }); }
    render();
  }

  function bootstrap(root, doc) {
    const cfg = root.KRT_UX_CONFIG;
    if (!cfg || !cfg.calculatorId) return;
    if (doc.querySelector('[data-krt-ux]')) return;
    doc.body.setAttribute('data-krt-ux', cfg.calculatorId);
    const market = cfg.market;
    const cid = cfg.calculatorId;

    const state = {
      userActed: false, startSent: false, advancedOpened: false, advancedSent: false,
      materialsShown: false, materialsIntersected: false, materialsViewSent: false,
      lastResultKey: null, pendingCalc: false, resultDue: false, settleTimer: null
    };

    state.evaluate = function () {
      if (!state.startSent && state.userActed) {
        if (track(root, 'calculator_start', { calculator_id: cid, market })) state.startSent = true;
      }
      if (!state.advancedSent && state.advancedOpened) {
        if (track(root, 'advanced_open', { calculator_id: cid, market })) state.advancedSent = true;
      }
      if (state.resultDue) {
        if (track(root, 'calculator_result', { calculator_id: cid, market })) state.resultDue = false;
      }
      if (!state.materialsViewSent && state.materialsShown && state.materialsIntersected && state.userActed) {
        if (track(root, 'materials_view', { calculator_id: cid, market })) state.materialsViewSent = true;
      }
    };

    const form = doc.querySelector(cfg.form || 'form');
    const CALC_BUTTON = 'button[type="submit"], button[data-analytics-action="calculate"], button.calc-btn:not(.secondary), button.btn-calculate';
    const hasCalcButton = Boolean(form && form.querySelector(CALC_BUTTON));
    // Een resultaat telt een keer per bewuste berekening (klik of Enter), ook als de
    // standaardwaarden ongewijzigd zijn. Bij calculators zonder rekenknop telt elke nieuwe,
    // tot rust gekomen uitkomst. Tussentijdse wijzigingen van het paneel (bijvoorbeeld de
    // melding dat de invoer is gewijzigd) tellen nooit mee.
    const settle = () => {
      state.settleTimer = null;
      if (!state.userActed || !isReady(root, doc, cfg)) { state.pendingCalc = false; return; }
      const key = resultKey(root, doc, cfg);
      if (hasCalcButton ? state.pendingCalc : (key && key !== state.lastResultKey)) state.resultDue = true;
      state.pendingCalc = false;
      state.lastResultKey = key;
      state.evaluate();
    };
    const scheduleSettle = () => {
      if (state.settleTimer) root.clearTimeout(state.settleTimer);
      state.settleTimer = root.setTimeout(settle, 250);
    };
    if (form) {
      const act = (explicit) => {
        state.userActed = true;
        if (explicit === true) {
          state.pendingCalc = true;
          scheduleSettle();
          if (state.revealAdvancedErrors) state.revealAdvancedErrors();
        } else if (hasCalcButton) {
          // Gewijzigde invoer maakt een nog niet verzonden resultaat ongeldig.
          state.pendingCalc = false;
        }
        state.evaluate();
      };
      form.addEventListener('input', () => act(false));
      form.addEventListener('change', () => act(false));
      form.addEventListener('submit', () => act(true));
      form.addEventListener('click', (event) => {
        const button = event.target.closest(CALC_BUTTON);
        // Een knop zonder type staat standaard op 'submit'. Alleen een knop in een echt
        // <form> levert een submit-event op; alle andere rekenknoppen tellen via de klik.
        if (button && !(button.type === 'submit' && button.form)) act(true);
      }, true);
    }

    setupAdvanced(root, doc, cfg, state);
    setupMaterials(root, doc, cfg, state);

    if (cfg.summary && cfg.summary.length) {
      const panel = doc.querySelector(cfg.resultPanel || '#resultPanel');
      if (panel) {
        const block = doc.createElement('div');
        block.className = 'krt-summary';
        const rows = cfg.summary.map((item) => {
          const row = doc.createElement('div');
          row.className = 'krt-summary-row';
          const label = doc.createElement('span');
          label.className = 'krt-summary-label';
          label.textContent = item.label;
          const value = doc.createElement('strong');
          value.className = 'krt-summary-value';
          value.textContent = '—';
          row.append(label, value);
          block.appendChild(row);
          return { item, value };
        });
        panel.insertBefore(block, panel.firstChild);
        const sync = () => {
          for (const { item, value } of rows) {
            const src = doc.getElementById(item.output);
            const t = src ? src.textContent.trim() : '';
            const next = t && !/^(—|Vul |Nog niet)/.test(t) ? t : '—';
            if (value.textContent !== next) value.textContent = next;
          }
        };
        const mo = new root.MutationObserver(sync);
        for (const { item } of rows) {
          const src = doc.getElementById(item.output);
          if (src) mo.observe(src, { childList: true, characterData: true, subtree: true });
        }
        sync();
      }
    }

    const result = doc.querySelector(cfg.readySelector || cfg.resultPanel || '#resultPanel');
    const resultStatus = doc.querySelector(cfg.resultStatus || '#resultStatus');
    if (result || resultStatus) {
      const observer = new root.MutationObserver(() => {
        if (!state.userActed) return;
        if (!hasCalcButton || state.pendingCalc) scheduleSettle();
      });
      if (result) observer.observe(result, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden', 'data-state'] });
      if (resultStatus && resultStatus !== result) observer.observe(resultStatus, { attributes: true, attributeFilter: ['data-state'] });
    }

    root.addEventListener('klusrekentools:consent', (e) => {
      if (e.detail && e.detail.analytics === 'granted') state.evaluate();
    });
    state.evaluate();
  }

  return { bootstrap, fieldContainer, isReady };
});
(function attachMaterialTransfer(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.bootstrap(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function materialTransferFactory() {
  'use strict';

  const pages = {
    '/tegels-berekenen/': { id: 'tegels', inputs: ['length', 'width', 'deduction', 'tileLength', 'tileWidth', 'perBox', 'price'], outputs: ['totalTiles', 'boxes', 'netAreaResult', 'resultNote'] },
    '/klinkers-per-m2-berekenen/': { id: 'klinkers', inputs: ['lengteCm', 'breedteCm', 'voegMm', 'oppervlakM2', 'snijverliesPct'], outputs: ['resultTotaal', 'resultFormaat', 'resultOppervlak'] },
    '/laminaat-berekenen/': { id: 'laminaat', inputs: ['length', 'width', 'package', 'price'], outputs: ['totalPacks', 'areaResult', 'resultNote'] },
    '/verf-berekenen/': { id: 'verf', inputs: ['room', 'colorIntensity', 'oppervlakte', 'ondergrond', 'complexiteit'], outputs: ['totalLiters', 'resLagen'] },
    '/beton-berekenen/': { id: 'beton', inputs: ['lengte', 'breedte', 'diepte', 'kwaliteit', 'complexiteit'], outputs: ['totalVolume'] },
    '/metselwerk-berekenen/': { id: 'metselwerk', inputs: ['lengte', 'hoogte', 'steenType', 'voeg', 'complexiteit'], outputs: ['totalStones', 'netSqm', 'specie'] }
  };

  function materialTexts(id, values) {
    const v = (key) => String(values[key] || '').replace(/\s+/g, ' ').trim();
    const note = v('resultNote').replace(/\.$/, '').toLowerCase();
    if (id === 'tegels') {
      const box = /^\d[\d.]*$/.test(v('boxes')) && v('perBox') ? ` (${v('boxes')} dozen à ${v('perBox')})` : '';
      return [`Tegels ${v('tileLength')} × ${v('tileWidth')} cm: ${v('totalTiles')}${box} — ${v('netAreaResult')}, ${note}`];
    }
    if (id === 'klinkers') return [`Klinkers ${v('resultFormaat').replace(/\\u00D7/g, '×')}: ${v('resultTotaal')} — ${v('resultOppervlak')}, ${v('snijverliesPct')}% snijverlies`];
    if (id === 'laminaat') return [`Laminaat: ${v('totalPacks')} à ${v('package')} m² — ${v('areaResult')}, ${note}`];
    if (id === 'verf') return [`Verf: ${v('totalLiters')} incl. reserve — ${v('oppervlakte')} m², ${v('resLagen')} lagen`];
    if (id === 'beton') return [`Beton: ${v('totalVolume')} inclusief reserve — controleer levering en toepassing met je leverancier`];
    if (id === 'metselwerk') return [
      `Metselstenen ${v('steenTypeLabel')}: ${v('totalStones')} incl. snijverlies — ${v('netSqm')}`,
      `Mortel (schatting): ${v('specie')} — voor ${v('netSqm')} metselwerk`
    ];
    return [];
  }

  function materialLines(id, values) {
    return materialTexts(id, values).map((text, index) => ({
      text, category: id === 'metselwerk' ? (index === 0 ? 'metselstenen' : 'mortel') : id
    }));
  }

  function bootstrap(win, doc) {
    const config = pages[win.location.pathname.replace(/index\.html$/, '')];
    const panel = doc.getElementById('resultPanel');
    if (!config || !panel || !win.KlusProjects || doc.querySelector('[data-material-transfer]')) return;
    const block = doc.createElement('div');
    block.className = 'material-transfer';
    block.dataset.materialTransfer = 'true';
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'material-transfer-button';
    button.textContent = 'Voeg toe aan mijn materiaallijst';
    button.disabled = true;
    const link = doc.createElement('a');
    link.href = '/mijn-klussen/';
    link.textContent = 'Bekijk mijn materiaallijst';
    const hint = doc.createElement('small');
    hint.textContent = 'Je bewaart deze uitkomst alleen in deze browser. Nog niets besteld.';
    const status = doc.createElement('p');
    status.className = 'material-transfer-status';
    status.setAttribute('role', 'status');
    block.append(button, link, hint, status);
    const existing = panel.querySelector('.project-result-link');
    if (existing) existing.replaceWith(block);
    else panel.append(block);
    let calculatedInputs = null;
    const fields = config.inputs.map((id) => doc.getElementById(id)).filter(Boolean);
    const wasteFields = [...doc.querySelectorAll('input[name="waste"]')];
    const fingerprint = () => JSON.stringify([...fields, ...wasteFields].map((el) => [el.id || el.name, el.value, el.checked]));
    const text = (id) => (doc.getElementById(id)?.textContent || '').trim();
    function values() {
      const result = Object.fromEntries(config.outputs.map((id) => [id, text(id)]));
      for (const el of fields) result[el.id] = el.value;
      const stone = doc.getElementById('steenType');
      if (stone) result.steenTypeLabel = stone.options[stone.selectedIndex]?.text || '';
      return result;
    }
    function valid() {
      const state = doc.getElementById('resultStatus');
      if (panel.hidden || win.getComputedStyle(panel).display === 'none' || (state && state.dataset.state !== 'ready')) return false;
      if (fields.some((field) => !field.checkValidity())) return false;
      const first = text(config.outputs[0]);
      const number = first.match(/-?[\d.,]+/);
      return Boolean(number) && !/Nog niet|Vul |NaN|Infinity/.test(first) && Number(number[0].replace(/\./g, '').replace(',', '.')) > 0;
    }
    function refresh() {
      if (!valid()) { calculatedInputs = null; button.disabled = true; return; }
      calculatedInputs = fingerprint();
      button.disabled = false;
      status.textContent = '';
    }
    for (const field of [...fields, ...wasteFields]) {
      for (const event of ['input', 'change']) field.addEventListener(event, () => {
        button.disabled = fingerprint() !== calculatedInputs;
        status.textContent = button.disabled ? 'Je invoer is gewijzigd. Bereken opnieuw voordat je de uitkomst bewaart.' : '';
      });
    }
    const observer = new win.MutationObserver(refresh);
    for (const id of config.outputs) {
      const el = doc.getElementById(id);
      if (el) observer.observe(el, { childList: true, characterData: true, subtree: true });
    }
    observer.observe(panel, { attributes: true, attributeFilter: ['hidden', 'style'] });
    button.addEventListener('click', () => {
      if (!valid() || calculatedInputs !== fingerprint()) {
        button.disabled = true;
        status.textContent = 'Bereken eerst met je huidige invoer.';
        return;
      }
      try {
        const result = win.KlusProjects.appendCalculation(win.localStorage, materialLines(config.id, values()));
        status.textContent = result.added ? 'Toegevoegd. Je kunt verder rekenen of je materiaallijst bekijken.' : 'Deze materialen staan al op je lijst.';
        if (result.added) win.dispatchEvent(new win.CustomEvent('klusrekentools:calculator-action', { detail: { action: 'save_to_project' } }));
      } catch (error) {
        status.textContent = error.message || 'Bewaren lukt niet. Controleer of lokale opslag is toegestaan.';
      }
    });
    refresh();
  }

  return { materialLines, bootstrap };
});

import { heatPumpSizing, heatPumpEconomics } from '../calc/energy.js';
import { estimateMprGeste } from '../calc/aides.js';
import { getRegion, dataset } from '../regions/index.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText, setVisible } from '../ui/form.js';
import t from '../i18n/fr.js';

const region = getRegion(document.documentElement.dataset.region || 'fr-FR');
const f = createFormatter(region.locale);
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const SIZE = ['surface', 'height', 'g', 'tBase', 'tIn'];
const ECO = ['consumption', 'unitPrice', 'efficiency', 'scop', 'elecPrice', 'maintOld', 'maintNew', 'investment'];
const MPR = ['persons', 'rfr', 'dwellingAge', 'removeOilTank', 'previousMpr'];

// Eenheden en standaardrendement volgen de gekozen energie.
const energy = form.elements.namedItem('energy');
const elecDefault = dataset(region, 'electricityPrice');
function syncEnergy() {
  const fioul = energy.value === 'fioul';
  form.querySelector('[data-unit-cons]').textContent = fioul ? 'L/an' : 'kWh/an';
  form.querySelector('[data-unit-price]').textContent = fioul ? '€/L' : '€/kWh';
  const eff = form.elements.namedItem('efficiency');
  if (energy.value === 'elec') { eff.value = '1'; if (!form.elements.namedItem('unitPrice').value && elecDefault) form.elements.namedItem('unitPrice').value = f.dec(elecDefault.value, 4); }
}
energy.addEventListener('change', syncEnergy);
syncEnergy();

// Alleen niet-lege fouten tonen in optionele secties ("nog niet ingevuld" is geen fout).
const pick = (errors, keys, includeRequired) => Object.fromEntries(Object.entries(errors || {}).filter(([k, e]) => keys.includes(k) && (includeRequired || e.code !== 'required')));

function compute(v) {
  const sizing = heatPumpSizing(v);
  const mpr = estimateMprGeste(region, { ...v, rge: v.rge });
  const mprOk = mpr.valid && mpr.available !== false;
  const aid = mprOk && mpr.eligible ? mpr.amount : 0;
  const eco = heatPumpEconomics({ ...v, aid: String(aid) });
  const errors = { ...pick(sizing.errors, SIZE, true), ...pick(eco.errors, ECO, false), ...pick(mpr.errors, MPR, false) };
  return { valid: sizing.valid, partial: true, errors, sizing, mpr, eco, aid };
}

function render(r) {
  const s = r.sizing;
  if (s.valid) {
    setText(result, 'kw', `≈ ${f.dec(s.kw, 1)} kW`);
    setText(result, 'kwRange', `fourchette indicative ${f.dec(s.low, 1)} à ${f.dec(s.high, 1)} kW`);
    setText(result, 'volume', f.unit(s.volume, 'm³', 0));
    setText(result, 'deltaT', f.unit(s.deltaT, '°C', 0));
    setText(result, 'gUsed', f.dec(s.inputs.g, 2));
    setText(result, 'tBaseUsed', f.unit(s.inputs.tBase, '°C', 0));
    setText(result, 'tInUsed', f.unit(s.inputs.tIn, '°C', 0));
  } else {
    setText(result, 'kw', '—'); setText(result, 'kwRange', 'Complétez la section 1');
  }
  const e = r.eco;
  setVisible(result, 'eco', e.valid); setVisible(result, 'ecoMissing', !e.valid);
  if (e.valid) {
    setText(result, 'costOld', `${f.money(e.costOld)}/an`);
    setText(result, 'hpKWh', f.unit(e.hpKWh, 'kWh/an', 0));
    setText(result, 'costNew', `${f.money(e.costNew)}/an`);
    setText(result, 'saving', `${f.money(e.saving)}/an`);
  }
  const m = r.mpr;
  const mprReady = m.valid && m.available !== false;
  setVisible(result, 'mpr', mprReady); setVisible(result, 'mprMissing', !mprReady && m.available !== false);
  let note = '';
  if (m.available === false) note = m.reasons.map(k => t.mprReasons[k] || k).join(' ');
  else if (mprReady) {
    setText(result, 'category', t.categories[m.category]);
    setText(result, 'mprAmount', m.eligible ? f.money(m.amount) : 'Non éligible');
    note = m.eligible ? (m.limits.map(l => t.mprLimits[l]).join(' ') || 'Forfait indicatif selon votre catégorie de revenus.') : m.reasons.map(k => t.mprReasons[k] || k).join(' ');
  }
  setText(result, 'mprNote', note); setVisible(result, 'mprNote', Boolean(note));

  let pbNote = '';
  if (!e.valid) { setText(result, 'netInvestment', '—'); setText(result, 'payback', '—'); }
  else {
    setText(result, 'netInvestment', e.netInvestment === null ? '—' : f.money(e.netInvestment));
    setText(result, 'payback', e.payback === null ? '—' : t.payback.years(f.dec(e.payback, 1)));
    if (e.paybackReason) pbNote = t.payback[e.paybackReason];
  }
  setText(result, 'paybackNote', pbNote); setVisible(result, 'paybackNote', Boolean(pbNote));
}

bindCalculator({ form, result, compute, render });

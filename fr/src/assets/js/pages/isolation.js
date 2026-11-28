import { insulation, glazing } from '../calc/energy.js';
import { getRegion, dataset } from '../regions/index.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, bindToggles, setText, setVisible } from '../ui/form.js';
import t from '../i18n/fr.js';

const region = getRegion('fr-FR');
const thresholds = dataset(region, 'ceeThresholds');
const mpr = dataset(region, 'mprParGeste');
const f = createFormatter(region.locale);
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const el = n => form.elements.namedItem(n);

function linkPreset(presetName, fieldName) {
  const preset = el(presetName), input = el(fieldName);
  preset.addEventListener('change', () => { if (preset.value !== 'custom' && preset.value !== '') input.value = f.dec(Number(preset.value), 3); if (preset.value === '') input.value = ''; });
  input.addEventListener('input', () => { preset.value = 'custom'; });
}
linkPreset('insulant', 'lambda');
linkPreset('uwPreset', 'uwBefore');
linkPreset('djuPreset', 'dju');

bindToggles(form);

const SAVE_KEYS = ['dju', 'efficiency', 'energyPrice'];
function compute(v) {
  if (v.mode === 'fenetre') {
    const r = glazing({ ...v, area: v.winArea }, thresholds);
    if (!r.valid && r.errors.area) { r.errors.winArea = r.errors.area; delete r.errors.area; }
    return { ...r, kind: 'fenetre' };
  }
  return { ...insulation(v, thresholds), kind: 'paroi' };
}
const optionalOnly = r => r.errors && Object.keys(r.errors).every(k => SAVE_KEYS.includes(k));

function render(r) {
  setVisible(result, 'paroi', r.kind === 'paroi');
  setVisible(result, 'fenetre', r.kind === 'fenetre');
  if (r.kind === 'paroi') {
    setText(result, 'main', `R isolant = ${f.dec(r.rNew, 2)} m²·K/W`);
    const ok = r.meetsThreshold;
    setText(result, 'mainSub', r.threshold === null ? '' : ok ? `atteint le seuil CEE (R ≥ ${f.dec(r.threshold, 1)})` : `sous le seuil CEE (R ≥ ${f.dec(r.threshold, 1)})`);
    setText(result, 'rNew', `${f.dec(r.rNew, 2)} m²·K/W`);
    setText(result, 'rTotal', `${f.dec(r.rBefore, 2)} → ${f.dec(r.rAfter, 2)} m²·K/W`);
    setText(result, 'uBefore', `${f.dec(r.uBefore, 2)} W/m²·K`);
    setText(result, 'uAfter', `${f.dec(r.uAfter, 3)} W/m²·K`);
    setText(result, 'loss', `${f.dec(r.lossBefore, 0)} → ${f.dec(r.lossAfter, 0)} W/K`);
    setText(result, 'thicknessForThreshold', r.thicknessForThreshold === null ? '—' : `${f.dec(r.thicknessForThreshold, 1)} cm`);
    setText(result, 'packs', r.packs === null ? 'Indiquez la surface d’un rouleau' : f.int(r.packs));
  } else {
    setText(result, 'main', `Uw ${f.dec(r.inputs.uwBefore, 1)} → ${f.dec(r.inputs.uwAfter, 1)}`);
    setText(result, 'mainSub', `déperditions divisées par ${f.dec(r.inputs.uwBefore / r.inputs.uwAfter, 1)}`);
    setText(result, 'deltaUw', `${f.dec(r.deltaU, 2)} W/m²·K`);
    setText(result, 'winLoss', `${f.dec(r.lossBefore, 0)} → ${f.dec(r.lossAfter, 0)} W/K`);
    setText(result, 'winThreshold', r.meetsThreshold === null ? 'Indiquez Sw' : r.meetsThreshold ? 'Atteint' : 'Non atteint');
  }
  const hasSaving = r.savingEur !== null;
  setVisible(result, 'saving', r.usefulKWh !== undefined);
  if (r.usefulKWh !== undefined) {
    setText(result, 'usefulKWh', f.unit(r.usefulKWh, 'kWh/an', 0));
    setText(result, 'savingKWh', hasSaving ? f.unit(r.savingKWh, 'kWh/an', 0) : '—');
    setText(result, 'savingEur', hasSaving ? `${f.money(r.savingEur)}/an` : '—');
  }
  const note = r.savingReason ? t.saving[r.savingReason] : 'Ordre de grandeur, souvent optimiste (voir la méthode).';
  setText(result, 'savingNote', note); setVisible(result, 'savingNote', true);
  const aid = mpr ? mpr.notEligible.isolation : '';
  setText(result, 'aidNote', aid); setVisible(result, 'aidNote', Boolean(aid));
}

bindCalculator({
  form, result, render,
  compute(v) {
    const r = compute(v);
    if (!r.valid && optionalOnly(r)) {
      // Alleen de besparingsvelden zijn ongeldig: kern berekenen zonder besparing, fouten wel tonen.
      const core = compute({ ...v, dju: '', efficiency: '', energyPrice: '' });
      return { ...core, valid: true, partial: true, errors: r.errors };
    }
    return r;
  },
});

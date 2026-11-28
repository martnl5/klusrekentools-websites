import { solar } from '../calc/energy.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText, setVisible } from '../ui/form.js';
import t from '../i18n/fr.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const preset = form.elements.namedItem('yieldPreset');
const yieldField = form.elements.namedItem('yield');
preset.addEventListener('change', () => { if (preset.value !== 'custom') yieldField.value = preset.value; });
yieldField.addEventListener('input', () => { preset.value = [...preset.options].some(o => o.value === yieldField.value.trim()) ? yieldField.value.trim() : 'custom'; });
const kwh = v => f.unit(v, 'kWh', 0);

bindCalculator({
  form, result, compute: solar,
  render(r) {
    setText(result, 'production', `${kwh(r.production)}/an`);
    setText(result, 'productionLine', `pour ${f.dec(r.inputs.kwc, 2)} kWc × ${f.int(r.inputs.yield)} kWh/kWc`);
    setText(result, 'selfConsumed', kwh(r.selfConsumed));
    setText(result, 'surplus', kwh(r.surplus));
    setText(result, 'unpaidSurplus', kwh(r.unpaidSurplus));
    setText(result, 'coverage', f.pct(r.coverage));
    setText(result, 'avoided', `${f.money(r.avoided)}/an`);
    setText(result, 'sales', `${f.money(r.sales)}/an`);
    setText(result, 'net', `${f.money(r.net)}/an`);
    setText(result, 'payback', r.payback === null ? '—' : t.payback.years(f.dec(r.payback, 1)));
    const note = r.paybackReason ? t.payback[r.paybackReason] : '';
    setText(result, 'paybackNote', note); setVisible(result, 'paybackNote', Boolean(note));
  },
});

import { calcMasonry, BLOCK_PRESETS } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const preset = form.elements.namedItem('preset');
const fill = () => {
  const p = BLOCK_PRESETS[preset.value];
  if (!p) return;
  for (const [k, v] of [['blockL', p.l], ['blockH', p.h], ['blockD', p.d], ['jointCm', p.joint]]) form.elements.namedItem(k).value = f.dec(v, 1);
};
preset.addEventListener('change', fill);
for (const k of ['blockL', 'blockH', 'blockD', 'jointCm']) form.elements.namedItem(k).addEventListener('input', () => { preset.value = 'custom'; });

bindCalculator({
  form, result, compute: calcMasonry,
  render(r) {
    setText(result, 'blocks', `${f.int(r.blocks)} éléments`);
    setText(result, 'blocksLine', `pour ${f.unit(r.net, 'm²')} de mur`);
    setText(result, 'net', f.unit(r.net, 'm²'));
    setText(result, 'perM2', f.dec(r.perM2, 2));
    setText(result, 'blocksNet', f.int(r.blocksNet));
    setText(result, 'mortar', f.unit(r.mortarL, 'L', 0));
    setText(result, 'mortarBags', r.mortarBags === null ? 'Indiquez le rendement d’un sac' : `${f.int(r.mortarBags)} sacs`);
  },
});

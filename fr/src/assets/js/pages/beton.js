import { calcConcrete } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');

bindCalculator({
  form, result, compute: calcConcrete,
  render(r) {
    setText(result, 'volume', f.unit(r.volume, 'm³', 2));
    setText(result, 'volumeLine', `soit ${f.int(r.litres)} litres de béton`);
    setText(result, 'netVolume', f.unit(r.netVolume, 'm³', 3));
    setText(result, 'cement', `${f.unit(r.cementKg, 'kg', 0)} (${f.int(r.cementBags)} sacs de ${f.dec(r.inputs.cementBag)} kg)`);
    setText(result, 'sand', f.unit(r.sandKg, 'kg', 0));
    setText(result, 'gravel', f.unit(r.gravelKg, 'kg', 0));
    setText(result, 'water', f.unit(r.waterL, 'L', 0));
    setText(result, 'readyBags', r.readyBags === null ? 'Indiquez le rendement d’un sac' : `${f.int(r.readyBags)} sacs`);
  },
});

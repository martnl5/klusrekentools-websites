import { calcFloor } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const m2 = v => f.unit(v, 'm²');

bindCalculator({
  form, result, compute: calcFloor,
  render(r) {
    setText(result, 'packs', `${f.int(r.packs)} paquet${r.packs > 1 ? 's' : ''}`);
    setText(result, 'packsLine', `soit ${m2(r.boughtM2)} achetés`);
    setText(result, 'area', m2(r.area));
    setText(result, 'withWaste', m2(r.withWaste));
    setText(result, 'underlay', r.underlayRolls === null ? 'Indiquez la surface d’un rouleau' : `${f.int(r.underlayRolls)} rouleau${r.underlayRolls > 1 ? 'x' : ''}`);
    setText(result, 'plinthRun', f.unit(r.plinthRun, 'm', 2));
    setText(result, 'plinths', `${f.int(r.plinths)} barres de ${f.dec(r.inputs.plinthLength)} m`);
  },
});

import { calcPavers } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');

bindCalculator({
  form, result, compute: calcPavers,
  render(r) {
    setText(result, 'total', `${f.int(r.total)} pavés`);
    setText(result, 'totalLine', `dont ${f.int(r.extra)} de réserve`);
    setText(result, 'perM2', `${f.dec(r.perM2, 1)}${r.perM2Source === 'fiche' ? ' (fiche fabricant)' : ' (joint compris)'}`);
    setText(result, 'net', f.int(r.net));
    setText(result, 'extra', f.int(r.extra));
    setText(result, 'bedding', r.beddingM3 > 0 ? `${f.unit(r.beddingM3, 'm³', 2)} (≈ ${f.unit(r.beddingT, 't', 1)})` : 'Non calculé');
  },
});

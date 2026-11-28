import { calcPaint } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, bindToggles, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const L = v => f.unit(v, 'L', 1);
const m2 = v => f.unit(v, 'm²');

bindToggles(form);
bindCalculator({
  form, result, compute: calcPaint,
  render(r) {
    const pot = f.dec(r.inputs.potL, 2);
    setText(result, 'pots', `${f.int(r.pots)} pot${r.pots > 1 ? 's' : ''} de ${pot} L`);
    setText(result, 'litresLine', `${L(r.litres)} nécessaires (réserve incluse)`);
    setText(result, 'gross', m2(r.gross));
    setText(result, 'paintable', m2(r.paintable));
    setText(result, 'paintedArea', m2(r.paintedArea));
    setText(result, 'litresExact', L(r.litresExact));
    setText(result, 'litres', L(r.litres));
    setText(result, 'bought', L(r.bought));
    setText(result, 'leftover', L(r.leftover));
  },
});

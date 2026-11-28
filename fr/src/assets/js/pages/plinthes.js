import { calcPlinths } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, bindToggles, setText } from '../ui/form.js';
import { bindRows } from '../ui/rows.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const m = v => f.unit(v, 'm', 2);

bindRows(form, { max: 20 });
bindToggles(form);
bindCalculator({
  form, result, compute: calcPlinths,
  render(r) {
    setText(result, 'pieces', `${f.int(r.pieces)} plinthe${r.pieces > 1 ? 's' : ''}`);
    setText(result, 'piecesLine', `de ${f.dec(r.inputs.pieceLength, 2)} m`);
    setText(result, 'gross', m(r.gross) + (r.wallCount ? ` (${r.wallCount} murs)` : ''));
    setText(result, 'excluded', m(r.inputs.excluded));
    setText(result, 'net', m(r.net));
    setText(result, 'withWaste', m(r.withWaste));
    setText(result, 'bought', m(r.bought));
    setText(result, 'leftover', m(r.leftover));
    setText(result, 'cost', r.cost === null ? 'Indiquez un prix par plinthe' : f.money(r.cost, 2));
  },
});

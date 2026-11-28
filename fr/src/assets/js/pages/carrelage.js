import { calcTiles } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, setText } from '../ui/form.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const m2 = v => f.unit(v, 'm²');

bindCalculator({
  form, result, compute: calcTiles,
  render(r) {
    setText(result, 'tilesTotal', `${f.int(r.tilesTotal)} carreaux`);
    setText(result, 'boxesLine', r.boxes ? `soit ${f.int(r.boxes)} carton${r.boxes > 1 ? 's' : ''}` : 'Indiquez le contenu d’un carton pour obtenir le nombre de cartons');
    setText(result, 'area', m2(r.area));
    setText(result, 'net', m2(r.net));
    setText(result, 'withWaste', m2(r.withWaste));
    setText(result, 'tilesPerM2', f.dec(r.tilesPerM2, 2));
    setText(result, 'tilesNet', f.int(r.tilesNet));
    setText(result, 'extraTiles', f.int(r.extraTiles));
    setText(result, 'boxes', r.boxes ? f.int(r.boxes) : '—');
    setText(result, 'grout', r.groutKg > 0 ? `${f.unit(r.groutKg, 'kg', 1)} (${f.int(r.groutBags)} sac${r.groutBags > 1 ? 's' : ''})` : 'Sans joint');
    setText(result, 'adhesive', `${r.adhesiveEstimated ? '≈ ' : ''}${f.unit(r.adhesiveKg, 'kg', 0)}${r.adhesiveBags ? ` (${f.int(r.adhesiveBags)} sac${r.adhesiveBags > 1 ? 's' : ''})` : ''}${r.adhesiveEstimated ? ` — estimation à ${f.dec(r.adhesiveRateUsed, 0)} kg/m²` : ''}`);
  },
});

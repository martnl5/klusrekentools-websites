import { calcWallpaper } from '../calc/materials.js';
import { createFormatter } from '../lib/number.js';
import { bindCalculator, bindToggles, setText } from '../ui/form.js';
import { bindRows } from '../ui/rows.js';

const f = createFormatter('fr-FR');
const form = document.getElementById('calc-form');
const result = document.getElementById('resultat');
const m = v => f.unit(v, 'm', 2);
const m2 = v => f.unit(v, 'm²', 2);

const preset = form.elements.namedItem('rollPreset');
preset.addEventListener('change', () => {
  if (preset.value === 'custom') return;
  const [w, l] = preset.value.split('x');
  form.elements.namedItem('rollWidth').value = f.dec(Number(w), 2);
  form.elements.namedItem('rollLength').value = f.dec(Number(l), 2);
});
for (const k of ['rollWidth', 'rollLength']) form.elements.namedItem(k).addEventListener('input', () => { preset.value = 'custom'; });

bindRows(form, { max: 12 });
bindToggles(form);
bindCalculator({
  form, result, compute: calcWallpaper,
  render(r) {
    setText(result, 'rolls', `${f.int(r.rolls)} rouleau${r.rolls > 1 ? 'x' : ''}`);
    setText(result, 'rollsLine', r.reserveRolls ? `dont ${f.int(r.reserveRolls)} de réserve` : `${f.int(r.strips)} lés au total`);
    setText(result, 'strips', f.int(r.strips));
    setText(result, 'perWall', r.walls.map((w, n) => `mur ${n + 1} : ${w.strips}`).join(' · '));
    setText(result, 'cutLength', m(r.cutLength));
    setText(result, 'stepLength', r.pattern === 'none' ? 'identique (sans raccord)' : m(r.stepLength) + (r.offsetUsed ? ` (décalage ${f.dec(r.offsetUsed, 1)} cm)` : ''));
    setText(result, 'stripsPerRoll', f.int(r.stripsPerRoll) + (r.walls.length > 1 && new Set(r.walls.map(w => w.cutLength)).size > 1 ? ' (mur le plus haut)' : ''));
    setText(result, 'startLoss', r.startLoss ? m(r.startLoss) + ' max.' : 'aucune');
    setText(result, 'rollsBase', f.int(r.rollsBase));
    setText(result, 'wallArea', m2(r.wallArea));
    setText(result, 'netArea', m2(r.netArea));
    setText(result, 'purchaseArea', m2(r.purchaseArea));
    setText(result, 'cost', r.cost === null ? 'Indiquez un prix par rouleau' : f.money(r.cost, 2));
  },
});

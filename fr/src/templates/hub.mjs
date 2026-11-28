import { url, NAV } from './layout.mjs';

/** Hubpagina: welke vraag beantwoordt welke calculator, in welke volgorde, en wat valt erbuiten. */
export function hubPage({ id, h1, intro, questions, order, extra = '' }) {
  const sec = NAV.find(s => s.id === id);
  const tiles = sec.items.map(([slug, label]) => {
    const q = questions.find(x => x[0] === slug);
    return `<li class="tile tile--${sec.eyebrow === 'energy' ? 'energy' : 'materials'}"><a href="${url(slug)}"><strong>${label}</strong><span>${q ? q[2] : ''}</span></a></li>`;
  }).join('');
  const rows = questions.map(([slug, question, gives]) => {
    const label = sec.items.find(([s]) => s === slug)?.[1] || slug;
    return `<tr><th scope="row">${question}</th><td><a href="${url(slug)}">${label}</a></td><td>${gives}</td></tr>`;
  }).join('');
  return `<div class="hero">
  <div class="wrap">
    <!--breadcrumb-->
    <h1>${h1}</h1>
    <p class="lead">${intro}</p>
  </div>
</div>
<div class="wrap content hub">
  <section aria-labelledby="hub-tools-title">
    <h2 id="hub-tools-title">Les calculateurs</h2>
    <ul class="tiles">${tiles}</ul>
  </section>
  <section aria-labelledby="hub-q-title">
    <h2 id="hub-q-title">Quel calculateur pour quelle question ?</h2>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Tableau : quel calculateur pour quelle question"><table>
      <thead><tr><th scope="col">Votre question</th><th scope="col">Outil</th><th scope="col">Ce que vous obtenez</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>
  <section aria-labelledby="hub-order-title">
    <h2 id="hub-order-title">Dans quel ordre ?</h2>
    <ol class="method-steps">${order.map(([t, d]) => `<li><strong>${t}</strong>${d}</li>`).join('')}</ol>
  </section>
  ${extra}
</div>`;
}

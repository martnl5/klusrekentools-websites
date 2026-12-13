// Kostenblok (korte prijsrange bovenaan) en prijstabel-sectie voor rekenpagina's.
import { quoteUrl, esc } from './page.mjs';
import cfg from '../site.config.mjs';

export function costTop(c) {
  const cards = c.cards.map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join('');
  const quote = cfg.quotePartner?.pid
    ? `<div class="cost-cta"><p>${c.ctaText}</p><a class="btn btn-quote" href="${esc(quoteUrl(c.category))}" target="_blank" rel="sponsored noopener" data-quote-cta data-quote-cat="${esc(String(c.category))}">Demander des devis gratuits<span class="sr-only"> (nouvel onglet)</span></a></div>`
    : '';
  return `<section class="cost-short" aria-labelledby="cost-short-title">
  <div class="wrap">
    <div class="cost-card">
      <h2 id="cost-short-title">${c.title}</h2>
      <p class="cost-date">${c.date}</p>
      <ul class="cost-range">${cards}</ul>
      ${quote}
      <p class="cost-small">${c.small}</p>
    </div>
  </div>
</section>
`;
}

const table = (cap, heads, rows) =>
  `<div class="table-wrap" tabindex="0" role="region" aria-label="${cap}"><table><caption>${cap}</caption><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export function costTable(c) {
  const parts = [`<section class="cost-table" id="${c.id}" aria-labelledby="cost-table-title">`, `<h2 id="cost-table-title">${c.title}</h2>`, `<p class="cost-date">${c.date}</p>`];
  for (const b of c.blocks) {
    if (b[0] === 'table') parts.push(table(...b.slice(1)));
    else if (b[0] === 'h3') parts.push(`<h3>${b[1]}</h3>`);
    else if (b[0] === 'p') parts.push(`<p>${b[1]}</p>`);
    else if (b[0] === 'small') parts.push(`<p class="cost-small">${b[1]}</p>`);
  }
  parts.push('</section>');
  return parts.join('\n');
}

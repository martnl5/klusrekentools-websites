import cfg, { materialAppUrl } from '../site.config.mjs';
import { url, leadDrawer } from './layout.mjs';
import { sourcesBlock, esc } from './components.mjs';

/**
 * Uitgewerkt voorbeeld. De getallen komen uit dezelfde rekenkern als de calculator (berekend tijdens de build)
 * en worden in tests/unit/examples.test.mjs onafhankelijk nagerekend.
 */
export function exampleBlock(ex) {
  if (!ex) return '';
  return `<section class="example" aria-labelledby="example-title">
  <h2 id="example-title">Exemple de calcul</h2>
  <p class="example-case">${ex.situation}</p>
  <ol class="example-steps">${ex.steps.map(([label, value]) => `<li><span class="example-label">${label}</span><span class="example-value">${value}</span></li>`).join('')}</ol>
  <p class="example-result">${ex.result}</p>
  ${ex.note ? `<p class="example-note">${ex.note}</p>` : ''}
</section>`;
}

export function mistakesBlock(items) {
  if (!items?.length) return '';
  return `<section class="mistakes" aria-labelledby="mistakes-title">
  <h2 id="mistakes-title">Erreurs fréquentes</h2>
  <ul>${items.map(([title, text]) => `<li><strong>${title}</strong> ${text}</li>`).join('')}</ul>
</section>`;
}

/** Vervolgstappen: inhoudelijke links naar de volgende vraag van de bezoeker (geen generieke "autres calculateurs"). */
export function nextBlock(items, title = 'Et ensuite ?') {
  if (!items?.length) return '';
  return `<nav class="next-steps" aria-labelledby="next-title">
  <h2 id="next-title">${title}</h2>
  <ul class="next-list">${items.map(([slug, label, text]) => `<li><a href="${url(slug)}" data-next-step>${label}</a><span>${text}</span></li>`).join('')}</ul>
</nav>`;
}

/** Offerteknop naar de partner (link, geen formulier). `quote.map` laat de categorie meeschakelen met een formulierveld. */
export function quoteUrl(category) {
  const q = cfg.quotePartner;
  return `${q.base}?pid=${encodeURIComponent(q.pid)}&c=${encodeURIComponent(category)}`;
}
export function quoteBlock(quote) {
  if (!quote || !cfg.quotePartner?.pid) return '';
  const map = quote.map ? ` data-quote-map="${esc(JSON.stringify(quote.map))}"` : '';
  return `<aside class="quote-cta" id="devis" aria-labelledby="quote-title"${map}>
  <h2 id="quote-title" class="quote-title">${quote.title}</h2>
  <p class="quote-text">${quote.text}</p>
  <a class="btn btn-quote" href="${esc(quoteUrl(quote.category))}" target="_blank" rel="sponsored noopener" data-quote-cta data-quote-cat="${esc(String(quote.category))}">Demander des devis gratuits<span class="sr-only"> (nouvel onglet)</span></a>
  <p class="quote-note">Formulaire hébergé par notre partenaire ${esc(cfg.quotePartner.name)}, qui transmet votre demande à des professionnels. CalcuBati ne reçoit pas vos coordonnées ; il perçoit une commission si votre demande est transmise. <a href="${url('a-propos/')}#partenaire">En savoir plus</a></p>
</aside>`;
}

function materialAppBlock() {
  return `<section class="app-material-list" aria-labelledby="app-material-list-title">
  <h2 id="app-material-list-title">Votre liste de matériaux toujours sous la main</h2>
  <p>Faites le calcul dans l'application gratuite et emportez la liste de matériaux au magasin de bricolage, même hors connexion.</p>
  <a class="app-material-list__link app-material-list__link--text" data-app-material-list href="${esc(materialAppUrl)}" target="_blank" rel="noopener">Gratuit sur Google Play</a>
</section>`;
}

export function calculatorPage(p) {
  return `<div class="hero hero--calc">
  <div class="wrap">
    <!--breadcrumb-->
    <!--eyebrow-->
    <h1>${p.h1}</h1>
    <p class="lead">${p.intro}</p>
  </div>
</div>
${p.costTop || ''}
<div class="wrap calc-layout">
  <section class="calc-card" aria-labelledby="form-title">
    <h2 id="form-title" class="sr-only">Vos données</h2>
    <form class="calc-form" id="calc-form" novalidate>
      ${p.form}
      <div class="form-actions"><button type="submit" class="btn">Calculer</button><p class="hint">Le résultat se met à jour pendant la saisie.</p></div>
    </form>
  </section>
  <div class="calc-side">
    ${p.result}
    ${p.afterResult || ''}
    ${quoteBlock(p.quote)}
    ${p.materialApp ? materialAppBlock() : ''}
  </div>
</div>
<div class="wrap content">
  ${exampleBlock(p.example)}
  ${mistakesBlock(p.mistakes)}
  <details class="method" id="detail-calcul">
    <summary><h2 id="method-title">Hypothèses et détail du calcul</h2></summary>
    <div class="method-body">${p.method}</div>
  </details>
  ${p.extra || ''}
  ${p.costTable || ''}
  ${nextBlock(p.next)}
  ${p.lead ? leadDrawer(p.lead) : ''}
  ${p.sources ? sourcesBlock(p.sources, p.sourcesMeta || {}) : ''}
</div>`;
}

export { esc };

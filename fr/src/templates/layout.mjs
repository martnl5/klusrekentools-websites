import cfg from '../site.config.mjs';
import { esc, faqBlock } from './components.mjs';

export const url = slug => `${cfg.basePath}${slug}`;             // intern pad, bv. /calcul-beton/
export const abs = slug => `${cfg.origin}${cfg.basePath}${slug}`; // absolute URL (canonical, sitemap, og)

/** Navigatie en contentnetwerk: secties met hubpagina's. Eén bron voor menu, kruimelpad en hubs. */
export const NAV = [
  { id: 'sols', title: 'Sols et murs', hub: 'sols-et-murs/', hubTitle: 'Sols et murs', eyebrow: 'materials', items: [
    ['calcul-carrelage/', 'Carrelage'], ['calcul-peinture/', 'Peinture'], ['calcul-papier-peint/', 'Papier peint'],
    ['calcul-parquet-stratifie/', 'Parquet & stratifié'], ['calcul-plinthes/', 'Plinthes'], ['calculer-surface-m2/', 'Calculer une surface en m²'],
  ] },
  { id: 'maconnerie', title: 'Maçonnerie', hub: 'maconnerie-exterieur/', hubTitle: 'Maçonnerie et extérieur', eyebrow: 'materials', items: [
    ['calcul-beton/', 'Béton'], ['calcul-paves/', 'Pavés'], ['calcul-parpaings-briques/', 'Parpaings & briques'],
  ] },
  { id: 'energie', title: 'Énergie', hub: 'renovation-energetique/', hubTitle: 'Rénovation énergétique', eyebrow: 'energy', items: [
    ['calcul-isolation/', 'Isolation & vitrage'], ['simulateur-pompe-a-chaleur/', 'Pompe à chaleur'],
    ['simulateur-panneaux-solaires/', 'Panneaux solaires'], ['aides-renovation/', 'Aides à la rénovation'],
  ] },
  { id: 'outils', title: 'Outils', items: [['niveau-a-bulle/', 'Niveau à bulle']] },
];

/** Sectie van een pagina (ook voor de hubpagina zelf). */
export const sectionFor = slug => NAV.find(sec => sec.hub === slug || sec.items.some(([s]) => s === slug)) || null;
export const sectionOf = slug => sectionFor(slug)?.id || null;

/** Kruimelpad: Accueil › (hub) › pagina. */
export function trail(page) {
  if (page.slug === '') return [{ name: 'Accueil', slug: '' }];
  const sec = sectionFor(page.slug);
  const t = [{ name: 'Accueil', slug: '' }];
  if (sec?.hub && sec.hub !== page.slug) t.push({ name: sec.hubTitle, slug: sec.hub });
  t.push({ name: page.breadcrumb, slug: page.slug });
  return t;
}

export function breadcrumbHtml(page) {
  const t = trail(page);
  return `<nav class="breadcrumb" aria-label="Fil d’Ariane"><ol>${t.map((c, i) => i === t.length - 1
    ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${url(c.slug)}">${esc(c.name)}</a></li>`).join('')}</ol></nav>`;
}

function eyebrowHtml(page) {
  const sec = sectionFor(page.slug);
  if (!sec || !sec.hub) return '';
  return `<p class="eyebrow eyebrow--${sec.eyebrow}">${esc(sec.hubTitle)}</p>`;
}

function jsonLd(page) {
  const graph = [];
  if (page.slug === '') {
    graph.push({ '@type': 'WebSite', name: cfg.siteName, url: abs(''), inLanguage: 'fr-FR',
      publisher: { '@type': 'Organization', name: cfg.publisher } });
  } else if (!page.noindex) {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: trail(page).map((c, i) => (
      { '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.slug) })) });
  }
  if (page.faq?.length) {
    graph.push({ '@type': 'FAQPage', mainEntity: page.faq.map(f => ({
      '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  }
  if (!graph.length) return '';
  const data = { '@context': 'https://schema.org', '@graph': graph };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

const LOGO = `<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect x="1" y="1" width="30" height="30" rx="8" fill="#1f4fd8"/><path d="M6 9.5h20" stroke="#e9a23b" stroke-width="2.4" stroke-linecap="round"/><path d="M6 9.5v3M11 9.5v2M16 9.5v3M21 9.5v2M26 9.5v3" stroke="#e9a23b" stroke-width="1.6" stroke-linecap="round"/><g fill="#ffffff"><rect x="6" y="16.5" width="9" height="4.6" rx="1"/><rect x="16.6" y="16.5" width="9.4" height="4.6" rx="1"/><rect x="6" y="22.7" width="4" height="4.6" rx="1"/><rect x="11.6" y="22.7" width="9" height="4.6" rx="1"/><rect x="22.2" y="22.7" width="3.8" height="4.6" rx="1"/></g></svg>`;

function header(page) {
  const current = sectionOf(page.slug);
  const cur = slug => (slug === page.slug ? ' aria-current="page"' : '');
  const hubLink = sec => sec.hub ? `<li class="nav-hub"><a href="${url(sec.hub)}"${cur(sec.hub)}>${esc(sec.hubTitle)} : vue d’ensemble</a></li>` : '';
  const desktop = NAV.map(sec => sec.items.length === 1 && !sec.hub
    ? `<li><a href="${url(sec.items[0][0])}"${cur(sec.items[0][0])}>${sec.items[0][1]}</a></li>`
    : `<li><details class="nav-drop" data-nav-drop><summary${sec.id === current ? ' class="is-active"' : ''}>${sec.title}${sec.id === current ? '<span class="sr-only"> (section actuelle)</span>' : ''}</summary><ul>${hubLink(sec)}${sec.items.map(([slug, label]) =>
      `<li><a href="${url(slug)}"${cur(slug)}>${label}</a></li>`).join('')}</ul></details></li>`).join('');
  const mobile = NAV.map(sec => `<li>${sec.hub ? `<a class="nav-title" href="${url(sec.hub)}"${cur(sec.hub)}>${esc(sec.hubTitle)}</a>` : `<span class="nav-title">${sec.title}</span>`}<ul>${sec.items.map(([slug, label]) =>
    `<li><a href="${url(slug)}"${cur(slug)}>${label}</a></li>`).join('')}</ul></li>`).join('');
  return `<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="${url('')}"${page.slug === '' ? ' aria-current="page"' : ''}>${LOGO}<span class="brand-name"><span class="brand-text">CalcuBati</span><span class="brand-by">${esc(cfg.subtitle)}</span></span></a>
    <nav class="nav-desktop" aria-label="Calculateurs"><ul>${desktop}</ul></nav>
    <details class="nav-mobile" data-nav-drop>
      <summary>Menu</summary>
      <nav aria-label="Calculateurs (menu mobile)"><ul>${mobile}</ul></nav>
    </details>
  </div>
</header>`;
}

function footer() {
  const c = cfg.company;
  const hubs = NAV.filter(sec => sec.hub).map(sec => `<li><a href="${url(sec.hub)}">${esc(sec.hubTitle)}</a></li>`).join('');
  return `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="footer-brand">CalcuBati</p>
      <p class="footer-tagline">${esc(cfg.tagline)}</p>
      <p>Calculateurs gratuits pour préparer vos travaux et vos projets de rénovation. Chaque résultat est accompagné de ses hypothèses ; vérifiez toujours sur place et sur les fiches des fabricants.</p>
    </div>
    <div>
      <h2 class="footer-title">Calculateurs</h2>
      <ul>${hubs}<li><a href="${url('niveau-a-bulle/')}">Niveau à bulle</a></li></ul>
    </div>
    <div>
      <h2 class="footer-title">Informations</h2>
      <ul>
        <li><a href="${url('a-propos/')}">À propos et méthode</a></li>
        <li><a href="${url('mentions-legales/')}">Mentions légales</a></li>
        <li><a href="${url('confidentialite/')}">Confidentialité et cookies</a></li>
        <li><a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a></li>${cfg.ga4MeasurementId ? '\n        <li><button type="button" class="btn-link" data-consent-reset>Gérer les cookies</button></li>' : ''}
      </ul>
      <p class="footer-editor">Éditeur : ${esc(c.tradeName)} (${esc(c.person)}), ${esc(c.address)}.</p>
    </div>
  </div>
  <div class="wrap footer-bottom"><p>© 2026 ${esc(cfg.siteName)} — ${esc(cfg.subtitle)}. Édité par ${esc(cfg.publisher)}.</p></div>
</footer>`;
}

export function leadDrawer(lead) {
  if (!lead || !cfg.leads?.enabled) return '';
  const opts = lead.categories.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  return `<section class="lead-cta" aria-labelledby="lead-cta-title">
  <h2 id="lead-cta-title">Besoin d’un professionnel ?</h2>
  <p>Service facultatif de mise en relation pour ce type de travaux. Le calculateur fonctionne entièrement sans cette étape ; la disponibilité du service s’affiche à l’ouverture.</p>
  <button type="button" class="btn btn-secondary" data-lead-open aria-haspopup="dialog">Demander des devis</button>
</section>
<dialog class="drawer" id="lead-drawer" aria-labelledby="lead-title" data-endpoint="${esc(url(cfg.leadEndpoint))}">
  <div class="drawer-inner">
    <div class="drawer-head">
      <h2 id="lead-title">Demande de devis</h2>
      <button type="button" class="drawer-close" data-lead-close aria-label="Fermer la demande de devis">×</button>
    </div>
    <p class="lead-banner" data-lead-banner hidden></p>
    <p class="lead-state" data-lead-state role="status" aria-live="polite">Vérification de la disponibilité…</p>
    <form class="lead-form" novalidate data-lead-form>
      <fieldset data-lead-fieldset disabled>
        <legend class="sr-only">Vos coordonnées et votre projet</legend>
        <div class="field"><label for="lead-category">Type de travaux</label><select id="lead-category" name="category">${opts}</select></div>
        <div class="field"><label for="lead-postcode">Code postal du chantier</label><input id="lead-postcode" name="postcode" inputmode="numeric" autocomplete="postal-code" maxlength="5" required aria-describedby="lead-postcode-error"><p class="field-error" id="lead-postcode-error"></p></div>
        <div class="field"><label for="lead-name">Nom</label><input id="lead-name" name="name" autocomplete="name" maxlength="80" required aria-describedby="lead-name-error"><p class="field-error" id="lead-name-error"></p></div>
        <div class="field"><label for="lead-email">E-mail</label><input id="lead-email" name="email" type="email" autocomplete="email" maxlength="120" required aria-describedby="lead-email-error"><p class="field-error" id="lead-email-error"></p></div>
        <div class="field"><label for="lead-phone">Téléphone <span class="optional">(facultatif)</span></label><input id="lead-phone" name="phone" type="tel" autocomplete="tel" maxlength="20" aria-describedby="lead-phone-error"><p class="field-error" id="lead-phone-error"></p></div>
        <div class="field"><label for="lead-message">Votre projet <span class="optional">(facultatif)</span></label><textarea id="lead-message" name="message" rows="3" maxlength="1000" aria-describedby="lead-message-hint"></textarea><p class="hint" id="lead-message-hint">N’indiquez pas de données sensibles. 1 000 caractères maximum.</p></div>
        <div class="hp" aria-hidden="true"><label for="lead-website">Ne pas remplir</label><input id="lead-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="field check"><label class="check-label"><input type="checkbox" name="consentQuote" id="lead-consent-quote" required aria-describedby="lead-consent-quote-error"> <span>J’accepte que mes coordonnées soient utilisées pour traiter cette demande de devis, conformément à la <a href="${url('confidentialite/')}">politique de confidentialité</a>.</span></label><p class="field-error" id="lead-consent-quote-error"></p></div>
        <div class="field check"><label class="check-label"><input type="checkbox" name="consentMarketing" id="lead-consent-marketing"> <span>Facultatif : j’accepte de recevoir des informations commerciales. Ce choix n’a aucun effet sur ma demande de devis.</span></label></div>
        <button type="submit" class="btn" data-lead-submit>Envoyer la demande</button>
      </fieldset>
    </form>
  </div>
</dialog>`;
}

export function layout(page, body, { assetVersion }) {
  const v = `?v=${assetVersion}`;
  const preview = cfg.mode !== 'production';
  const robots = preview ? '<meta name="robots" content="noindex, nofollow">' : page.noindex ? '<meta name="robots" content="noindex">' : '';
  const canonical = page.noindex ? '' : `<link rel="canonical" href="${abs(page.slug)}">`;
  const pageScripts = (page.scripts || []).filter(s => cfg.leads?.enabled || s !== 'ui/lead.js');
  const scripts = ['ui/nav.js', ...pageScripts, 'ui/ux-laag.js'].map(s => `<script type="module" src="${url('assets/js/' + s)}${v}"></script>`).join('\n');
  const consentScript = cfg.ga4MeasurementId
    ? `<script defer src="${url('assets/js/ui/consent.js')}${v}" data-ga-id="${esc(cfg.ga4MeasurementId)}"></script>` : '';
  const html = body.replace('<!--breadcrumb-->', breadcrumbHtml(page)).replace('<!--eyebrow-->', eyebrowHtml(page));
  return `<!doctype html>
<html lang="fr-FR" data-region="${esc(cfg.defaultRegion)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="calcubati-build" content="${preview ? 'preview' : 'production'}">${!preview && page.slug === '' && cfg.googleSiteVerification ? `\n<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : ''}
${canonical}
${robots}
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="${esc(cfg.siteName)}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
${page.noindex ? '' : `<meta property="og:url" content="${abs(page.slug)}">`}
<meta property="og:image" content="${abs('assets/img/og-calcubati.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(cfg.siteName)} — ${esc(cfg.tagline)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#061c45">
<link rel="icon" href="${url('assets/img/icon.svg')}" type="image/svg+xml">
<link rel="preload" href="${url('assets/fonts/inter-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${url('assets/fonts/bricolage-grotesque-latin-700-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('assets/css/site.css')}${v}">
${jsonLd(page)}
</head>
<body class="${page.kind || 'page'}">
${header(page)}
<main id="contenu" tabindex="-1">
${html}
${faqBlock(page.faq)}
</main>
${footer()}
${scripts}
${consentScript}
</body>
</html>
`;
}

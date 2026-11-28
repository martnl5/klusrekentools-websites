import cfg from '../site.config.mjs';
import { esc } from '../templates/components.mjs';

const c = cfg.company, h = cfg.hosting;
export default {
  slug: 'mentions-legales/',
  title: 'Mentions légales | CalcuBati',
  description: 'Mentions légales du site CalcuBati : éditeur, directeur de la publication, hébergeur et conditions d’utilisation des calculateurs.',
  breadcrumb: 'Mentions légales', kind: 'legal', scripts: [],
};

export const body = `<div class="hero"><div class="wrap"><!--breadcrumb--><h1>Mentions légales</h1><p class="lead">Dernière mise à jour : 18 novembre 2026.</p></div></div>
<article class="legal">
  <h2>Éditeur du site</h2>
  <p>Le site CalcuBati, publié à l’adresse ${esc(cfg.origin)}${esc(cfg.basePath)}, est édité par <strong>${esc(c.tradeName)}</strong>, entreprise de ${esc(c.person)}, inscrite au registre du commerce néerlandais (Kamer van Koophandel) sous le numéro ${esc(c.kvk)}.</p>
  <p>Adresse : ${esc(c.address)}<br>Numéro de TVA intracommunautaire : ${esc(c.vat)}<br>E-mail : <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>${c.phone ? `<br>Téléphone : ${esc(c.phone)}` : ''}</p>
  <p>Directeur de la publication : ${esc(c.person)}.</p>
  <h2>Hébergement</h2>
  <p>${h.name ? `${esc(h.name)}, ${esc(h.address)}${h.phone ? `, téléphone : ${esc(h.phone)}` : ''}.` : 'Hébergeur à renseigner avant publication (aperçu local uniquement).'}</p>
  <h2>Utilisation des calculateurs</h2>
  <p>Les calculateurs fournissent des estimations indicatives à partir de vos saisies et d’hypothèses décrites sur chaque page. Ils ne remplacent ni un métré sur place, ni les fiches techniques des fabricants, ni l’étude d’un professionnel. Les montants d’aides affichés ne valent pas accord : seul l’organisme compétent décide de leur attribution.</p>
  <p>Les tarifs et règles évoluent. Chaque page indique la date de vérification et les sources des données utilisées. Signalez-nous toute erreur à <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p>
  <h2>Propriété intellectuelle</h2>
  <p>Les textes, calculateurs et éléments graphiques du site sont la propriété de l’éditeur, sauf mention contraire. Les polices Bricolage Grotesque, Inter et Space Mono sont utilisées sous licence SIL Open Font License 1.1.</p>
  <h2>Données personnelles</h2>
  <p>Voir la page <a href="${cfg.basePath}confidentialite/">Confidentialité et cookies</a>.</p>
</article>`;

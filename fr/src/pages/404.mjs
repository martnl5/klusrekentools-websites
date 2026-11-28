import { url } from '../templates/layout.mjs';
export default {
  slug: '404.html', file: '404.html', noindex: true,
  title: 'Page introuvable | CalcuBati',
  description: 'Cette page n’existe pas ou a été déplacée.',
  breadcrumb: 'Page introuvable', kind: 'legal', scripts: [],
};
export const body = `<div class="hero"><div class="wrap"><h1>Page introuvable</h1><p class="lead">Cette adresse n’existe pas ou a été déplacée.</p></div></div>
<article class="legal"><p><a class="btn" href="${url('')}">Voir tous les calculateurs</a></p></article>`;

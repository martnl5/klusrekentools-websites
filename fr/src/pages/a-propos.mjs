import cfg from '../site.config.mjs';
import { esc } from '../templates/components.mjs';
import { url } from '../templates/layout.mjs';

const c = cfg.company;
export default {
  slug: 'a-propos/',
  title: 'À propos de CalcuBati et de notre méthode de calcul | CalcuBati',
  description: 'Qui édite CalcuBati, comment nos calculateurs sont construits et vérifiés, comment nous datons et étiquetons les données, et ce que les outils ne font pas.',
  breadcrumb: 'À propos et méthode', kind: 'legal', scripts: [],
};

export const body = `<div class="hero"><div class="wrap"><!--breadcrumb--><h1>À propos de CalcuBati et de notre méthode</h1><p class="lead">Des calculateurs gratuits pour préparer vos achats de matériaux et vos projets de rénovation, avec des formules visibles et des données datées.</p></div></div>
<article class="legal">
  <h2>Qui édite CalcuBati ?</h2>
  <p>CalcuBati est édité par ${esc(c.tradeName)}, l’entreprise de ${esc(c.person)}, établie aux Pays-Bas (coordonnées complètes dans les <a href="${url('mentions-legales/')}">mentions légales</a>). C’est la version française des calculateurs de Klusrekentools, un site néerlandais de calculateurs pour le bricolage et la rénovation. Les règles, tarifs et aides utilisés ici sont ceux de la France métropolitaine.</p>
  <p>Le site n’affiche pas de publicité et ne vend pas vos données.</p>

  <h2 id="partenaire">Demandes de devis et partenaire</h2>
  <p>Sur certains calculateurs (pompe à chaleur, panneaux solaires, isolation, peinture, parquet, béton et maçonnerie), un bouton « Demander des devis gratuits » mène au formulaire de notre partenaire de mise en relation ViteUnDevis.com, dans un nouvel onglet. Il s’agit d’un lien d’affiliation : CalcuBati perçoit une commission lorsque votre demande est transmise à des professionnels. Cela ne change ni le prix pour vous, ni nos calculs, qui restent identiques avec ou sans demande de devis.</p>
  <p>Vous remplissez ce formulaire sur le site du partenaire : CalcuBati ne reçoit ni vos coordonnées ni les détails de votre demande. Le traitement de vos données relève alors de la politique de confidentialité de ViteUnDevis.com.</p>

  <h2>Notre méthode de calcul</h2>
  <ol class="method-steps">
    <li><strong>Des formules publiques</strong>Chaque calculateur affiche sa formule dans « Hypothèses et détail du calcul », avec ses arrondis et les valeurs acceptées.</li>
    <li><strong>Un exemple chiffré reproductible</strong>Chaque calculateur montre un exemple complet. Ses chiffres sont produits par le même code que l’outil et contrôlés par des tests automatiques avant chaque publication.</li>
    <li><strong>L’arrondi à l’achat</strong>Carreaux, cartons, pots, rouleaux, paquets, sacs et plinthes sont arrondis à l’unité supérieure : le résultat correspond à ce que vous achetez.</li>
    <li><strong>Des hypothèses modifiables</strong>Marges, rendements, dosages et tarifs sont des valeurs de départ que vous pouvez remplacer par celles de vos produits.</li>
    <li><strong>Pas de résultat inventé</strong>Quand une donnée manque (prix, investissement, consommation), le calculateur n’affiche ni économie ni temps de retour.</li>
  </ol>

  <h2>Comment nous étiquetons les données</h2>
  <ul>
    <li><span class="badge badge--official">Officiel</span> source publique officielle (Service-Public.fr, Légifrance, ministères, ADEME…), lue et vérifiée.</li>
    <li><span class="badge badge--secondary">Non confirmé officiellement</span> valeur relevée dans une source secondaire, faute d’avoir pu lire le texte officiel en entier.</li>
    <li><span class="badge badge--announcement">Annonce</span> mesure annoncée mais pas encore en vigueur : jamais utilisée comme une règle.</li>
    <li><span class="badge badge--assumption">Hypothèse</span> valeur de départ raisonnable, à remplacer par la vôtre.</li>
    <li><span class="badge badge--reference">Référence</span> norme ou document technique cité pour la méthode.</li>
  </ul>
  <p>Les dates « Données vérifiées le … » correspondent à la dernière vérification réelle des sources. Elles ne sont pas mises à jour automatiquement.</p>

  <h2>Ce que nos outils ne font pas</h2>
  <ul>
    <li>Ils ne remplacent ni un métré sur place, ni les fiches techniques des fabricants, ni l’étude d’un professionnel.</li>
    <li>Ils ne dimensionnent pas les ouvrages porteurs (fondations, ferraillage, murs porteurs).</li>
    <li>Les simulateurs énergie donnent des ordres de grandeur, pas une étude thermique ni un audit énergétique.</li>
    <li>Les montants d’aides sont des estimations : seul l’organisme compétent décide de leur attribution.</li>
  </ul>

  <h2>Vos données</h2>
  <p>Les calculs se font dans votre navigateur ; vos saisies ne sont ni envoyées ni enregistrées. Voir <a href="${url('confidentialite/')}">Confidentialité et cookies</a>.</p>

  <h2>Signaler une erreur</h2>
  <p>Une formule, un tarif ou une règle vous semble faux ? Écrivez à <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a> en indiquant la page et, si possible, la source. Nous corrigeons et mettons à jour la date de vérification.</p>
</article>`;

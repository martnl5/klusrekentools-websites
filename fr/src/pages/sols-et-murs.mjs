import { hubPage } from '../templates/hub.mjs';
import { url } from '../templates/layout.mjs';

export default {
  slug: 'sols-et-murs/',
  title: 'Calculateurs sols et murs : quantités de matériaux | CalcuBati',
  description: 'Quantités de carrelage, peinture, papier peint, parquet et plinthes, arrondies aux cartons, pots, rouleaux et paquets du commerce.',
  breadcrumb: 'Sols et murs', kind: 'hub', scripts: [],
};

export const body = hubPage({
  id: 'sols',
  h1: 'Sols et murs : calculer les quantités avant d’acheter',
  intro: 'Cinq calculateurs pour les revêtements intérieurs et une méthode pour mesurer vos surfaces. Chaque résultat est arrondi au conditionnement réel : cartons, pots, rouleaux, paquets ou longueurs de plinthe.',
  questions: [
    ['calcul-carrelage/', 'Combien de carreaux et de cartons pour ma pièce ?', 'Carreaux, cartons, mortier joint et, si vous connaissez sa consommation, mortier-colle.'],
    ['calcul-peinture/', 'Combien de litres et de pots de peinture ?', 'Surface à peindre, litres selon les couches et le rendement, nombre de pots.'],
    ['calcul-papier-peint/', 'Combien de rouleaux de papier peint ?', 'Lés par mur, lés par rouleau avec ou sans raccord, nombre de rouleaux.'],
    ['calcul-parquet-stratifie/', 'Combien de paquets de parquet ou de stratifié ?', 'Paquets avec marge de pose, sous-couche et plinthes.'],
    ['calcul-plinthes/', 'Combien de plinthes faut-il ?', 'Longueur nette sans les portes, nombre de plinthes du commerce.'],
    ['calculer-surface-m2/', 'Comment mesurer une surface en m² ?', 'Sols, murs, pièces en L, périmètre : formules et exemples.'],
  ],
  order: [
    ['Mesurer', 'Relevez longueur, largeur et hauteur, mur par mur pour le papier peint. Pour une pièce en L, découpez-la en rectangles.'],
    ['Choisir la pose et la marge', 'La marge dépend de la pose (droite, diagonale, chevrons) et du format : elle est indiquée sur chaque calculateur et reste modifiable.'],
    ['Lire les données du produit', 'Surface par carton ou par paquet, rendement de la peinture, dimensions du rouleau et raccord : elles figurent sur l’emballage ou la fiche technique.'],
    ['Arrondir au conditionnement', 'On achète des cartons, des pots et des rouleaux entiers : c’est ce nombre qui compte, pas les m² exacts.'],
    ['Acheter dans le même lot', 'Carrelage, papier peint et teintes sur mesure varient d’un lot à l’autre : achetez tout en une fois et gardez un peu de réserve.'],
  ],
  extra: `<section aria-labelledby="hub-margins-title">
    <h2 id="hub-margins-title">Repères de marge utilisés par nos calculateurs</h2>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Tableau des repères de marge"><table>
      <thead><tr><th scope="col">Matériau</th><th scope="col">Repère proposé</th><th scope="col">Pourquoi</th></tr></thead>
      <tbody>
        <tr><th scope="row">Carrelage</th><td>5 à 10 % en pose droite, environ 15 % en diagonale</td><td>Coupes en bordure et casse ; plus de coupes en diagonale.</td></tr>
        <tr><th scope="row">Parquet, stratifié</th><td>5 à 7 % en pose droite, 10 à 15 % ou plus en diagonale ou bâtons rompus</td><td>Les chutes se réutilisent moins quand les coupes sont en biais.</td></tr>
        <tr><th scope="row">Plinthes</th><td>environ 10 %</td><td>Coupes d’angle et chutes trop courtes pour un autre mur.</td></tr>
        <tr><th scope="row">Papier peint</th><td>pas de pourcentage fixe</td><td>Le calcul compte les lés et le raccord : la perte réelle en découle.</td></tr>
        <tr><th scope="row">Peinture</th><td>réserve d’environ 10 %</td><td>Retouches et support plus absorbant que prévu.</td></tr>
      </tbody>
    </table></div>
    <p>Ces repères sont des valeurs de départ, pas des normes : adaptez-les à votre pièce et à la notice du fabricant. Notre méthode est détaillée sur la page <a href="${url('a-propos/')}">À propos et méthode</a>.</p>
  </section>`,
});

import { hubPage } from '../templates/hub.mjs';
import { url } from '../templates/layout.mjs';

export default {
  slug: 'renovation-energetique/',
  title: 'Rénovation énergétique : calculs et simulateurs | CalcuBati',
  description: 'Résistance thermique et épaisseur d’isolant, puissance et coûts d’une pompe à chaleur, production solaire et aides : des simulateurs aux formules visibles.',
  breadcrumb: 'Rénovation énergétique', kind: 'hub', scripts: [],
};

export const body = hubPage({
  id: 'energie',
  h1: 'Rénovation énergétique : isoler, chauffer, produire',
  intro: 'Des simulateurs pour estimer des ordres de grandeur avant de demander des devis. Les formules sont visibles, les hypothèses modifiables et les données datées avec leur source.',
  questions: [
    ['calcul-isolation/', 'Quelle épaisseur d’isolant pour atteindre R = X ?', 'Résistance R, coefficient U avant et après, épaisseur pour le seuil retenu, fenêtres (Uw).'],
    ['simulateur-pompe-a-chaleur/', 'Quelle puissance de pompe à chaleur pour ma maison ?', 'Besoin de chauffage par la méthode G × V × ΔT, coûts annuels comparés, MaPrimeRénov’ par geste.'],
    ['simulateur-panneaux-solaires/', 'Combien produit une installation de X kWc ?', 'Production annuelle, part autoconsommée, surplus injecté, économie selon vos hypothèses.'],
    ['aides-renovation/', 'Quelles aides en 2026 ?', 'MaPrimeRénov’ par geste, CEE, TVA à 5,5 % : ce qui est officiel, ce qui est annoncé.'],
  ],
  order: [
    ['Isoler d’abord', 'Réduire les déperditions diminue la puissance de chauffage nécessaire et la facture.'],
    ['Dimensionner le chauffage', 'La puissance d’une pompe à chaleur se calcule sur les déperditions à la température de base, pas sur la surface seule.'],
    ['Produire une partie de son électricité', 'Le gain dépend surtout de la part autoconsommée ; le surplus est peu rémunéré.'],
    ['Vérifier les aides avant de signer', 'Les conditions changent souvent : confirmez sur le simulateur officiel France Rénov’ avant de signer un devis.'],
  ],
  extra: `<section aria-labelledby="hub-data-title">
    <h2 id="hub-data-title">Comment nous traitons les données énergie</h2>
    <ul>
      <li>Chaque tarif, seuil ou barème porte une étiquette : <strong>Officiel</strong>, <strong>Non confirmé officiellement</strong>, <strong>Annonce</strong>, <strong>Hypothèse</strong> ou <strong>Référence</strong>, avec sa date de vérification.</li>
      <li>Une annonce n’est jamais présentée comme une règle en vigueur.</li>
      <li>Sans prix ni investissement saisis, aucune économie ni aucun temps de retour n’est affiché.</li>
      <li>Ces simulateurs ne remplacent ni une étude thermique, ni un audit énergétique, ni le devis d’un professionnel.</li>
    </ul>
    <p>Détails sur la page <a href="${url('a-propos/')}">À propos et méthode</a>.</p>
  </section>`,
});

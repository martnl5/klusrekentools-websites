import { hubPage } from '../templates/hub.mjs';
import { url } from '../templates/layout.mjs';

export default {
  slug: 'maconnerie-exterieur/',
  title: 'Calculs maçonnerie : béton, pavés et parpaings | CalcuBati',
  description: 'Volume de béton et sacs de ciment, pavés et sable de pose, parpaings et briques avec mortier : des quantités arrondies aux sacs et aux blocs.',
  breadcrumb: 'Maçonnerie et extérieur', kind: 'hub', scripts: [],
};

export const body = hubPage({
  id: 'maconnerie',
  h1: 'Maçonnerie et extérieur : béton, pavés, parpaings',
  intro: 'Trois calculateurs pour préparer une dalle, une terrasse, une allée ou un mur. Ils donnent les quantités à commander ; ils ne remplacent pas le dimensionnement d’un ouvrage porteur.',
  questions: [
    ['calcul-beton/', 'Combien de sacs de ciment pour ma dalle ?', 'Volume, sacs de ciment, sable, gravillons et eau pour un dosage de 350 kg/m³, ou nombre de sacs de béton prêt à l’emploi.'],
    ['calcul-paves/', 'Combien de pavés au m² et de sable ?', 'Pavés par m² joint compris (ou selon la fiche), pavés à commander, sable de pose.'],
    ['calcul-parpaings-briques/', 'Combien de parpaings ou de briques pour mon mur ?', 'Blocs par m², blocs avec casse, volume de mortier de montage.'],
  ],
  order: [
    ['Fondation ou dalle', 'Le béton se calcule au volume : longueur × largeur × épaisseur, avec une réserve pour un fond irrégulier.'],
    ['Murs', 'Les blocs se comptent joint compris ; les ouvertures, linteaux et chaînages se traitent à part.'],
    ['Sols extérieurs', 'Les pavés se comptent joint compris ; le sable de pose s’ajoute, la fondation en grave aussi.'],
    ['Contrôler niveau et pente', 'Avant de couler ou de poser, vérifiez le niveau du coffrage et la pente d’écoulement, par exemple avec notre <a href="' + url('niveau-a-bulle/') + '">niveau à bulle en ligne</a>.'],
  ],
  extra: `<section aria-labelledby="hub-limits-title">
    <h2 id="hub-limits-title">Ce que ces calculateurs ne font pas</h2>
    <ul>
      <li>Ils ne dimensionnent ni fondations, ni ferraillage, ni murs porteurs : ces choix relèvent des règles de l’art (DTU) et, si nécessaire, d’un professionnel ou d’un bureau d’études.</li>
      <li>Les dosages et rendements affichés sont des repères modifiables ; la fiche du fabricant (ciment, mortier, pavé, bloc) prime toujours.</li>
      <li>Les couches de forme, géotextiles, bordures et drainage ne sont pas comptés.</li>
    </ul>
  </section>`,
});

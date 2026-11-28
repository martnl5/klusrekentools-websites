// Config UX par calculateur (marché FR). Les quantités proviennent des sorties existantes du
// moteur (data-out). Aucune partenaire d'achat actif => pas de lien, seulement les quantités.
// Les hypothèses (colle, joint, plinthes, lit de pose) sont explicites par matériau.
const INTRO = 'Indicatif d’après votre calcul. Vérifiez les quantités avant de commander.';
const TITLE = 'Matériaux nécessaires';
const BUY = 'Voir une option d’achat';
const COMMERCIAL = 'Les liens d’achat sont commerciaux (affiliation).';
const TOGGLE = 'Affiner le calcul';
const HIDE = 'Masquer les réglages avancés';
const has = (s) => /\d/.test(s || '');
const num = (text) => { const value = String(text || '').replace(/(?<=\d)[ \u00a0\u202f](?=\d)/g, '').match(/\d+(?:,\d+)?/)?.[0]; return value ? Number(value.replace(',', '.')) : 0; };

export default {
  'calcul-beton': {
    matTitle: TITLE, intro: 'Quantités issues du calcul (dosage et réserve). Vérifiez la livraison avec votre fournisseur.', buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['readyBagYieldL'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('volume'))) items.push({ category: 'beton', label: 'Béton (mélange)', quantity: out('volume'), note: 'À gâcher soi-même : ciment, sable, gravier ci-dessous. En béton prêt à l’emploi : commandez ± ce volume de béton livré.' });
      if (has(out('cement'))) items.push({ category: 'cement', label: 'Ciment', quantity: out('cement'), note: 'Quantité calculée selon le dosage de ce mélange.' });
      if (has(out('sand'))) items.push({ category: 'zand', label: 'Sable 0/4', quantity: out('sand'), note: 'Selon le mélange du calcul.' });
      if (has(out('gravel'))) items.push({ category: 'grind', label: 'Gravier', quantity: out('gravel'), note: 'Selon le mélange du calcul.' });
      if (has(out('water'))) items.push({ category: 'eau', label: 'Eau de gâchage', quantity: out('water'), note: 'Pour le mélange sur place. Pour du béton en sac, suivez la quantité d’eau indiquée sur le sac.' });
      if (has(out('readyBags'))) items.push({ category: 'beton', label: 'Béton prêt à l’emploi (sacs)', quantity: out('readyBags'), note: 'Alternative au gâchage sur place : sacs de béton prêt à l’emploi, rendement selon la fiche.' });
      return items;
    }
  },
  'calcul-carrelage': {
    matTitle: TITLE, intro: 'Quantités d’après votre calcul. Sans consommation indiquée, la colle est estimée à 4 kg/m².', buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['tilesPerBox', 'jointMm', 'thicknessMm', 'groutBag', 'adhesiveRate', 'adhesiveBag'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('tilesTotal'))) items.push({ category: 'tegels', label: 'Carrelage', quantity: out('tilesTotal') });
      const net = num(out('net'));
      if (has(out('adhesive'))) {
        const [qty, assumption] = out('adhesive').split(' — ');
        items.push({ category: 'tegellijm', label: 'Mortier-colle', quantity: qty, note: assumption ? 'Estimation à 4 kg/m². Indiquez la consommation de votre mortier-colle dans « Affiner le calcul » pour une valeur exacte.' : 'Calculé avec la consommation indiquée.' });
      }
      if (has(out('grout'))) items.push({ category: 'voegmiddel', label: 'Mortier de jointoiement', quantity: out('grout'), note: 'Selon format, joint et épaisseur.' });
      return items;
    }
  },
  'calcul-parpaings-briques': {
    matTitle: TITLE, intro: 'Éléments et mortier issus du calcul (marge comprise). Vérifiez avant de commander.', buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['blockL', 'blockH', 'blockD', 'jointCm', 'mortarBagYieldL'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('blocks'))) items.push({ category: 'metselstenen', label: 'Parpaings / briques', quantity: out('blocks') });
      const bags = out('mortarBags');
      const liters = out('mortar');
      if (has(bags)) items.push({ category: 'mortel', label: 'Mortier de montage (sacs)', quantity: bags, note: 'Nombre de sacs selon le rendement renseigné.' });
      else if (has(liters)) items.push({ category: 'mortel', label: 'Mortier de montage', quantity: liters, note: 'Volume de mortier (joints). Renseignez le rendement d’un sac pour obtenir le nombre de sacs.' });
      return items;
    }
  },
  'calcul-peinture': {
    matTitle: TITLE, intro: 'Peinture issue du calcul. Outillage : hypothèse usuelle explicite ; vérifiez avant de commander.', buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['coverage'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('pots'))) items.push({ category: 'verf', label: 'Peinture', quantity: out('pots'), note: 'Nombre de pots selon la contenance choisie.' });
      const surf = out('paintable');
      if (has(surf)) {
        items.push({ category: 'primer', label: 'Primaire (si besoin)', quantity: 'pour ' + surf, note: 'Selon le support ; indicative.' });
        items.push({ category: 'afdekmateriaal', label: 'Bâche de protection', quantity: 'pour ' + surf, note: 'Indicatif d’après la surface à peindre.' });
      }
      items.push({ category: 'rollers', label: 'Rouleaux', quantity: '±1–2', note: 'Hypothèse usuelle pour un chantier standard.' });
      items.push({ category: 'kwasten', label: 'Pinceaux', quantity: '±1–2', note: 'Hypothèse usuelle pour les angles et réchamps.' });
      items.push({ category: 'tape', label: 'Ruban de masquage', quantity: '±1 rouleau', note: 'Hypothèse usuelle.' });
      return items;
    }
  },
  'calcul-parquet-stratifie': {
    matTitle: TITLE, intro: INTRO, buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['packM2', 'underlayRollM2', 'plinthLength'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('packs'))) items.push({ category: 'laminaat', label: 'Parquet stratifié', quantity: out('packs') });
      if (has(out('underlay'))) items.push({ category: 'ondervloer', label: 'Sous-couche', quantity: out('underlay'), note: 'Nombre de rouleaux selon la surface d’un rouleau.' });
      if (has(out('plinths'))) items.push({ category: 'plinten', label: 'Plinthes', quantity: out('plinths'), note: 'Barres selon le périmètre moins les portes et la longueur d’une plinthe.' });
      return items;
    }
  },
  'calcul-paves': {
    matTitle: TITLE, intro: 'Pavés issus du calcul. Lit de pose : estimation indicative explicite (épaisseur et matériau selon le devis).', buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['jointMm', 'beddingCm', 'perM2Fiche'], toggleLabel: TOGGLE, hideLabel: HIDE,
    derive: ({ out }) => {
      const items = [];
      if (has(out('total'))) items.push({ category: 'klinkers', label: 'Pavés', quantity: out('total') });
      if (has(out('bedding'))) items.push({ category: 'ophoogzand', label: 'Sable de lit de pose', quantity: out('bedding'), note: 'Volume/tonnage du lit de pose selon l’épaisseur renseignée ; à distinguer du sable de jointoiement.' });
      return items;
    }
  },
  'calcul-papier-peint': {
    matTitle: TITLE, intro: INTRO, buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['rollWidth', 'rollLength', 'trimCm', 'reserve', 'price'],
    openAdvancedOn: { field: 'rollPreset', value: 'custom' },
    derive: ({ out }) => {
      const items = [];
      if (has(out('rolls'))) items.push({ category: 'papier-peint', label: 'Papier peint', quantity: out('rolls'), note: 'Rouleaux selon les lés, le raccord et la marge. Même bain/lot conseillé.' });
      items.push({ category: 'colle', label: 'Colle à papier peint', quantity: '±1–2 sachets', note: 'Hypothèse usuelle ; selon le type de papier et le mur.' });
      return items;
    }
  },
  'calcul-plinthes': {
    matTitle: TITLE, intro: INTRO, buyLabel: BUY, commercialNote: COMMERCIAL,
    advanced: ['waste', 'price'],
    derive: ({ out }) => {
      const items = [];
      if (has(out('pieces'))) items.push({ category: 'plinten', label: 'Plinthes', quantity: out('pieces'), note: 'Barres selon le périmètre, les longueurs exclues et la marge.' });
      return items;
    }
  },
  'calcul-isolation': { advanced: ['lambda', 'rExisting', 'packM2', 'waste', 'sw', 'djuPreset', 'dju', 'efficiency', 'energyPrice'] },
  'simulateur-panneaux-solaires': { advanced: ['yield', 'elecPrice', 'feedIn', 'capPerKWc', 'maintenance'] },
  'simulateur-pompe-a-chaleur': { advanced: ['height', 'tIn', 'efficiency', 'scop', 'elecPrice', 'maintOld', 'maintNew', 'investment', 'gesture', 'occupancy', 'idf', 'persons', 'rfr', 'dwellingAge', 'removeOilTank', 'previousMpr', 'rge'] },
};

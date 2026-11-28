import cfg from '../site.config.mjs';
import { esc } from '../templates/components.mjs';

const c = cfg.company;
export default {
  slug: 'confidentialite/',
  title: 'Confidentialité et cookies | CalcuBati',
  description: cfg.ga4MeasurementId
    ? 'Confidentialité sur CalcuBati : calculs dans votre navigateur, Google Analytics avec votre accord, gestion des cookies et exercice de vos droits.'
    : 'Comment CalcuBati traite vos données : calculs dans votre navigateur, absence de cookies, demandes de devis et exercice de vos droits.',
  breadcrumb: 'Confidentialité et cookies', kind: 'legal', scripts: [],
};

export const body = `<div class="hero"><div class="wrap"><!--breadcrumb--><h1>Confidentialité et cookies</h1><p class="lead">Dernière mise à jour : 18 novembre 2026.</p></div></div>
<article class="legal">
  <h2>Responsable du traitement</h2>
  <p>${esc(c.tradeName)} (${esc(c.person)}), ${esc(c.address)} — <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p>
  <h2>Vos calculs</h2>
  <p>Les calculateurs fonctionnent dans votre navigateur. Les valeurs que vous saisissez (dimensions, consommation, revenu fiscal de référence, etc.) ne sont ni envoyées à notre serveur ni enregistrées. Le niveau à bulle utilise le capteur d’orientation de votre appareil uniquement pendant la mesure, sans enregistrement.</p>
  <h2>Cookies et stockage local</h2>
  ${cfg.ga4MeasurementId
    ? `<p>Avec votre accord uniquement, nous utilisons Google Analytics 4 (Google Ireland Ltd) pour mesurer les pages consultées, les calculs effectués, les liens de prochaine étape suivis et les clics sur le bouton de demande de devis. Sans accord ou si vous refusez, aucun script Google n’est chargé. Les fonctions publicitaires et Google Signals sont désactivés.</p>
      <p>Nous n’envoyons ni vos saisies, ni vos résultats, ni les paramètres ou fragments des URL. Les événements contiennent uniquement le chemin de la page, le type de calculateur et, pour une prochaine étape, le chemin de la page choisie ; pour un clic sur le bouton de devis, le numéro de catégorie de travaux du partenaire.</p>
      <p>Après votre accord, les cookies Analytics <code>_ga</code> et <code>_ga_…</code> peuvent être utilisés pour distinguer les visites. Leur durée configurée est de 180 jours. Votre choix est conservé pendant 180 jours dans le stockage local de votre navigateur. Vous pouvez accepter, refuser ou retirer votre accord via « Gérer les cookies » en bas de page. En cas de retrait, la mesure est arrêtée et les cookies Analytics accessibles au site sont supprimés.</p>
      <p>Consultez les <a href="https://policies.google.com/privacy">règles de confidentialité de Google</a> et sa <a href="https://support.google.com/analytics/answer/12017362">documentation sur les données et la confidentialité dans Google Analytics</a>. Les paramètres de conservation des données dans la propriété Analytics sont gérés séparément par l’éditeur.</p>`
    : `<p>CalcuBati ne dépose <strong>aucun cookie</strong> et n’utilise ni mesure d’audience, ni publicité, ni stockage local du navigateur. Si une mesure d’audience devait être ajoutée, elle ne serait activée qu’après votre consentement, et cette page serait mise à jour au préalable.</p>`}
  <h2>Journaux techniques de l’hébergeur</h2>
  <p>Comme pour tout site web, le serveur de notre hébergeur${cfg.hosting.name ? ` (${esc(cfg.hosting.name)})` : ''} enregistre des données techniques : adresse IP, date et heure, page demandée, navigateur. Elles servent à la sécurité et au bon fonctionnement du site.</p>
  ${cfg.leads?.enabled ? `<h2>Demandes de devis</h2>
  <p><strong>Ce service n’est pas encore actif : aucune demande n’est transmise à une entreprise ou à un partenaire.</strong> Le formulaire l’indique lorsque vous l’ouvrez.</p>
  <p>Lorsqu’il sera activé, les données saisies (type de travaux, code postal, nom, e-mail, téléphone facultatif, description facultative) serviront uniquement à transmettre votre demande à <strong>un seul</strong> partenaire, dont le nom sera indiqué ici avant l’activation, sur la base de votre consentement. Le consentement à recevoir des informations commerciales est distinct, facultatif et jamais pré-coché ; le refuser n’a aucun effet sur votre demande.</p>
  <p>Pour limiter les abus, le serveur conserve pendant au plus une heure une empreinte non réversible de votre adresse IP, et pendant 24 heures une empreinte du formulaire envoyé afin d’éviter les doublons. Il garde un registre minimal sans données d’identité : référence, date, type de travaux et département.</p>` : `<h2>Demandes de devis</h2>
  <p>Aucun formulaire de CalcuBati ne collecte vos coordonnées. Sur certains calculateurs, le bouton « Demander des devis gratuits » ouvre, dans un nouvel onglet, le formulaire de notre partenaire ViteUnDevis.com (lien d’affiliation). Le lien contient uniquement notre identifiant de partenaire et la catégorie de travaux, jamais vos saisies ni vos résultats. Les données que vous saisissez sur ce formulaire sont traitées par ViteUnDevis.com selon sa propre politique de confidentialité ; CalcuBati n’y a pas accès.</p>`}
  <h2>Liens externes</h2>
  <p>Les pages citent des sources officielles (Service-Public.fr, France Rénov’, Légifrance…). En suivant ces liens, vous quittez CalcuBati et la politique de confidentialité du site visité s’applique.</p>
  <h2>Vos droits</h2>
  <p>Vous disposez des droits d’accès, de rectification, d’effacement, de limitation et d’opposition, ainsi que du droit de retirer votre consentement à tout moment. Écrivez à <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>. Vous pouvez aussi introduire une réclamation auprès de la CNIL (cnil.fr) ou de l’autorité néerlandaise, l’Autoriteit Persoonsgegevens.</p>
</article>`;

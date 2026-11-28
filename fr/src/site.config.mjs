// Centrale siteconfiguratie (gedeeld door preview en productie).
// Domeinafhankelijke en publicatiegebonden waarden staan NIET hier maar in site.production.json
// (zie site.production.example.json en PRODUCTIECHECK.md). build.mjs vult `origin`, `mode` en de
// productiewaarden in vóórdat de pagina's worden geladen; pagina's lezen dit object alleen.
export const materialAppUrl = "https://play.google.com/store/apps/details?id=nl.klusrekentools.app&referrer=utm_source%3Dcalcubati.fr";

export default {
  siteName: 'CalcuBati',
  subtitle: 'Calculateurs gratuits pour vos travaux',
  tagline: 'Des calculs justes, que vous pouvez vérifier.',
  // Offertepartner (affiliatielink, geen eigen formulier: CalcuBati verzamelt geen persoonsgegevens).
  // Account ViteUnDevis aangemaakt 24-11-2026; categorie-ID's uit het affiliate-dashboard (docs/VITEUNDEVIS.md).
  quotePartner: { name: 'ViteUnDevis.com', pid: '2738', base: 'https://www.viteundevis.com/in/' },
  publisher: 'Martnl',        // uitgever (handelsnaam; zie company)
  mode: 'preview',            // 'preview' | 'production' — gezet door build.mjs
  origin: '',                 // gezet door build.mjs: localhost voor preview, site.production.json voor productie
  basePath: '/',              // de site staat in de root van het eigen domein
  locale: 'fr-FR',
  defaultRegion: 'fr-FR',
  contactEmail: 'info@klusrekentools.nl',

  // GA4 staat UIT zolang hier (of in site.production.json) geen meet-ID staat én het toestemmingsbeleid is vastgesteld.
  ga4MeasurementId: '',

  // Alleen een geverifieerde Google Play-link invullen (er is nog geen Franstalige app). Leeg = geen app-promotie.
  googlePlayUrl: '',

  // Offerteaanvragen (optioneel). Uit = geen knop, geen formulier en geen /api/ in de build.
  // Aanzetten pas als er een Franse partner en een serverconfiguratie zijn (zie docs/DEPLOY.md).
  leads: { enabled: false },
  leadEndpoint: 'api/lead.php',   // relatief aan basePath

  // Bedrijfsgegevens zoals gepubliceerd op klusrekentools.nl/informatie/ (17-11-2026).
  company: {
    tradeName: 'Martnl',
    person: 'Martin Deisz',
    address: 'Hofwijck 65, 9301 XB Roden, Pays-Bas',
    kvk: '42070306',
    vat: 'NL005472104B74',
    phone: '',   // in te vullen via site.production.json (aanbevolen, zie PRODUCTIECHECK.md)
  },
  // Hostinggegevens horen bij het nieuwe domein en worden verplicht in site.production.json ingevuld.
  hosting: { name: '', address: '', phone: '' },
};

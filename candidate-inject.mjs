import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';

const K = path.resolve(import.meta.dirname);
const V = '20261127-rc-1';
const NLJS = path.join(K, 'nl/public_html/assets/js');
const NLCSS = path.join(K, 'nl/public_html/assets/css');

// Modules + config naar BE/DE kopiëren.
for (const m of ['be', 'de']) {
  const js = path.join(K, m, 'public_html/assets/js');
  const css = path.join(K, m, 'public_html/assets/css');
  copyFileSync(path.join(NLJS, 'ux-laag.js'), path.join(js, 'ux-laag.js'));
  copyFileSync(path.join(NLJS, 'affiliate-providers.js'), path.join(js, 'affiliate-providers.js'));
  copyFileSync(path.join(NLCSS, 'ux-laag.css'), path.join(css, 'ux-laag.css'));
}
for (const m of ['nl', 'be', 'de']) {
  const cfg = `/* Affiliate-config markt ${m.toUpperCase()}. Alleen actieve partners met gecontroleerde HTTPS-URL,\n   campagne-ID en parameter leveren een kooplink (query vóór fragment, via URL/searchParams).\n   Zonder actieve partner: alleen hoeveelheden, geen koopknop, geen lege placeholder.\n   Voorbeeld: { name, slug, market:'${m}', categories:[...], url:'https://...', campaignId:'',\n   campaignParam:'campaign', trackingParam:'cat', active:false } */\nwindow.KRT_AFFILIATE_CONFIG = { market: '${m}', partners: [] };\n`;
  writeFileSync(path.join(K, m, 'public_html/assets/js/affiliate-config.js'), cfg);
}

const TXT = `function(doc){var txt=function(id){var el=doc.getElementById(id);return el?el.textContent.trim():'';};var num=function(id){var el=doc.getElementById(id);if(!el)return 0;var v=parseFloat(String(el.value).replace(',','.'));return isFinite(v)?v:0;};var numFrom=function(s){var m=String(s).match(/[\\d.,]+/);return m?parseFloat(m[0].replace(/\\./g,'').replace(',','.')):0;};`;

const L = {
  nl: {
    laminaat: ['Laminaat', 'Ondervloer', 'Plinten', ' pakken', ' meter', 'Indicatief: gelijk aan het vloeroppervlak.', 'Indicatief: omtrek minus één deuropening (0,9 m).'],
    tegels: ['Tegels', 'Tegellijm', 'Voegmiddel', 'Primer (indien nodig)', 'voor ±', ' m²', 'Indicatief op netto oppervlak; verbruik volgens product (ca. 4–5 kg/m²).', 'Indicatief; afhankelijk van tegelformaat en voegbreedte.', 'Indien nodig op een zuigende ondergrond.'],
    verf: ['Verf', 'Primer (indien nodig)', 'Afdekmateriaal', 'Rollers', 'Kwasten', 'Afplaktape', '±1–2', '±1 rol', 'voor ±', ' m²'],
    beton: ['Beton (mengsel)', 'Cement', 'Zand', 'Grind', 'Zelf mengen: cement/zand/grind hieronder. Kant-en-klaar: koop ± dit volume stortklaar beton.', 'Volgens de mengverhouding van de berekening.'],
    metselwerk: ['Metselstenen', 'Mortel (specie)', 'Schatting ca. 25 kg/m²; controleer met het product.'],
    klinkers: ['Klinkers', 'Ophoogzand', 'Voegmateriaal', 'voor ±', ' m²', 'Indicatief legbed; laagdikte en materiaal volgens bestek.', 'Indicatief; afhankelijk van voegbreedte en steenformaat.'],
    title: 'Benodigde materialen', buy: 'Bekijk koopoptie', commercial: 'Kooplinks zijn commercieel (affiliate).',
    intro: 'Indicatief op basis van je berekening. Controleer aantallen voor je bestelt.',
    toggle: 'Berekening verfijnen', hide: 'Verberg geavanceerde instellingen',
    note: 'Technische aannames en tarieven. Er wordt met gangbare standaardwaarden gerekend; pas ze hier aan voor jouw situatie.'
  },
  be: {
    laminaat: ['Laminaat', 'Ondervloer', 'Plinten', ' pakken', ' meter', 'Indicatief: gelijk aan het vloeroppervlak.', 'Indicatief: omtrek minus één deuropening (0,9 m).'],
    tegels: ['Tegels', 'Tegellijm', 'Voegmiddel', 'Primer (indien nodig)', 'voor ±', ' m²', 'Indicatief op netto oppervlak; verbruik volgens product (ca. 4–5 kg/m²).', 'Indicatief; afhankelijk van tegelformaat en voegbreedte.', 'Indien nodig op een zuigende ondergrond.'],
    verf: ['Verf', 'Primer (indien nodig)', 'Afdekmateriaal', 'Rollers', 'Kwasten', 'Afplaktape', '±1–2', '±1 rol', 'voor ±', ' m²'],
    beton: ['Beton (mengsel)', 'Cement', 'Zand', 'Grind', 'Zelf mengen: cement/zand/grind hieronder. Kant-en-klaar: koop ± dit volume stortklaar beton.', 'Volgens de mengverhouding van de berekening.'],
    metselwerk: ['Metselstenen', 'Mortel (specie)', 'Schatting ca. 25 kg/m²; controleer met het product.'],
    klinkers: ['Klinkers', 'Ophoogzand', 'Voegmateriaal', 'voor ±', ' m²', 'Indicatief legbed; laagdikte en materiaal volgens bestek.', 'Indicatief; afhankelijk van voegbreedte en steenformaat.'],
    title: 'Benodigde materialen', buy: 'Bekijk koopoptie', commercial: 'Kooplinks zijn commercieel (affiliate).',
    intro: 'Indicatief op basis van je berekening. Controleer aantallen voor je bestelt.',
    toggle: 'Berekening verfijnen', hide: 'Verberg geavanceerde instellingen',
    note: 'Technische aannames en tarieven. Er wordt met gangbare standaardwaarden gerekend; pas ze hier aan voor jouw situatie.'
  },
  de: {
    laminaat: ['Laminat', 'Unterboden', 'Sockelleisten', ' Pakete', ' Meter', 'Richtwert: entspricht der Bodenfläche.', 'Richtwert: Umfang minus eine Türöffnung (0,9 m).'],
    tegels: ['Fliesen', 'Fliesenkleber', 'Fugenmörtel', 'Grundierung (bei Bedarf)', 'für ±', ' m²', 'Richtwert je Nettofläche; Verbrauch laut Produkt (ca. 4–5 kg/m²).', 'Richtwert; abhängig von Fliesenformat und Fugenbreite.', 'Bei Bedarf auf saugendem Untergrund.'],
    verf: ['Farbe', 'Grundierung (bei Bedarf)', 'Abdeckmaterial', 'Rollen', 'Pinsel', 'Malerkrepp', '±1–2', '±1 Rolle', 'für ±', ' m²'],
    beton: ['Beton (Mischung)', 'Zement', 'Sand', 'Kies', 'Selbst mischen: Zement/Sand/Kies unten. Fertigbeton: ca. dieses Volumen Transportbeton kaufen.', 'Gemäß dem Mischungsverhältnis der Berechnung.'],
    metselwerk: ['Mauersteine', 'Mörtel (Schätzung)', 'Schätzung ca. 25 kg/m²; mit dem Produkt abgleichen.'],
    klinkers: ['Pflastersteine', 'Bettungssand', 'Fugenmaterial', 'für ±', ' m²', 'Richtwert Legbett; Schichtdicke und Material laut Ausschreibung.', 'Richtwert; abhängig von Fugenbreite und Steinformat.'],
    title: 'Benötigte Materialien', buy: 'Kaufoption ansehen', commercial: 'Kauflinks sind kommerziell (Affiliate).',
    intro: 'Richtwerte auf Basis deiner Berechnung. Prüfe die Mengen vor der Bestellung.',
    toggle: 'Berechnung verfeinern', hide: 'Erweiterte Einstellungen ausblenden',
    note: 'Technische Annahmen und Tarife. Es wird mit üblichen Standardwerten gerechnet; passe sie hier an deine Situation an.'
  }
};

const slugs = {
  nl: { laminaat: 'laminaat-berekenen', tegels: 'tegels-berekenen', verf: 'verf-berekenen', beton: 'beton-berekenen', metselwerk: 'metselwerk-berekenen', klinkers: 'klinkers-per-m2-berekenen', warmtepomp: 'warmtepomp-berekenen', thuisbatterij: 'thuisbatterij-berekenen', airco: 'airco-berekenen', laadpaal: 'laadpaal-berekenen', energiebesparing: 'energiebesparing-berekenen' },
  be: { laminaat: 'laminaat-berekenen', tegels: 'tegels-berekenen', verf: 'verf-berekenen', beton: 'beton-berekenen', metselwerk: 'metselwerk-berekenen', klinkers: 'klinkers-per-m2-berekenen', warmtepomp: 'warmtepomp-berekenen', thuisbatterij: 'thuisbatterij-berekenen', airco: 'airco-berekenen', laadpaal: 'laadpaal-berekenen', energiebesparing: 'energiebesparing-berekenen' },
  de: { laminaat: 'laminat-berechnen', tegels: 'fliesen-berechnen', verf: 'wandfarbe-berechnen', beton: 'beton-berechnen', metselwerk: 'mauerwerk-berechnen', klinkers: 'pflastersteine-berechnen', warmtepomp: 'waermepumpe-berechnen', thuisbatterij: 'stromspeicher-berechnen', airco: 'klimaanlage-berechnen', laadpaal: 'wallbox-berechnen', energiebesparing: 'energie-sparen-berechnen' }
};

function materialPages(m) {
  const t = L[m];
  const j = (arr) => JSON.stringify(arr);
  return [
    { id: 'laminaat', form: '#laminateForm', resultPanel: '#resultPanel', resultStatus: '#resultStatus',
      summary: [{ label: m === 'de' ? 'Anzahl Pakete' : 'Aantal pakken', output: 'totalPacks' }, { label: m === 'de' ? 'Kostenindikation' : 'Kostenindicatie', output: 'cost' }],
      derive: TXT + `var packs=parseInt(txt('packages').replace(/[^\\d]/g,''),10)||0;var area=num('length')*num('width');var plint=Math.max(0,Math.ceil(2*(num('length')+num('width'))-0.9));var items=[];if(packs>0)items.push({category:'laminaat',label:${j(t.laminaat[0])},quantity:packs+${j(t.laminaat[3])},note:'Aantal pakken naar boven afgerond inclusief snijverlies.'});if(area>0)items.push({category:'ondervloer',label:${j(t.laminaat[1])},quantity:Math.ceil(area)+' m²',note:${j(t.laminaat[5])}});if(plint>0)items.push({category:'plinten',label:${j(t.laminaat[2])},quantity:'±'+plint+${j(t.laminaat[4])},note:${j(t.laminaat[6])}});return items;}` },
    { id: 'tegels', form: '#tileForm', resultPanel: '#resultPanel', resultStatus: '#resultStatus', advanced: ['deduction', 'perBox', 'price'],
      summary: [{ label: m === 'de' ? 'Anzahl Fliesen' : 'Aantal tegels', output: 'totalTiles' }, { label: m === 'de' ? 'Anzahl Pakete' : 'Aantal dozen', output: 'boxes' }, { label: m === 'de' ? 'Kostenindikation' : 'Kostenindicatie', output: 'cost' }],
      derive: TXT + `var tiles=txt('totalTiles');var netArea=numFrom(txt('netAreaResult'));var items=[];if(/\\d/.test(tiles))items.push({category:'tegels',label:${j(t.tegels[0])},quantity:tiles});if(netArea>0){var m2=Math.ceil(netArea);items.push({category:'tegellijm',label:${j(t.tegels[1])},quantity:${j(t.tegels[4])}+m2+${j(t.tegels[5])},note:${j(t.tegels[6])}});items.push({category:'voegmiddel',label:${j(t.tegels[2])},quantity:${j(t.tegels[4])}+m2+${j(t.tegels[5])},note:${j(t.tegels[7])}});items.push({category:'primer',label:${j(t.tegels[3])},quantity:${j(t.tegels[4])}+m2+${j(t.tegels[5])},note:${j(t.tegels[8])}});}return items;}` },
    { id: 'verf', form: '.calc-card', resultPanel: '#resultPanel',
      summary: [{ label: m === 'de' ? 'Benötigte Farbe' : 'Benodigde verf', output: 'totalLiters' }, { label: m === 'de' ? 'Anzahl Anstriche' : 'Aantal lagen', output: 'resLagen' }],
      derive: TXT + `var liters=txt('totalLiters');var area=num('oppervlakte');var items=[];if(/\\d/.test(liters))items.push({category:'verf',label:${j(t.verf[0])},quantity:liters});if(area>0){var m2=Math.ceil(area);items.push({category:'primer',label:${j(t.verf[1])},quantity:${j(t.verf[8])}+m2+${j(t.verf[9])}});items.push({category:'afdekmateriaal',label:${j(t.verf[2])},quantity:${j(t.verf[8])}+m2+${j(t.verf[9])}});}items.push({category:'rollers',label:${j(t.verf[3])},quantity:${j(t.verf[6])}});items.push({category:'kwasten',label:${j(t.verf[4])},quantity:${j(t.verf[6])}});items.push({category:'tape',label:${j(t.verf[5])},quantity:${j(t.verf[7])}});return items;}` },
    { id: 'beton', form: '.calc-card', resultPanel: '#resultPanel',
      summary: [{ label: m === 'de' ? 'Benötigter Beton' : 'Benodigd beton', output: 'totalVolume' }],
      derive: TXT + `var items=[];var vol=txt('totalVolume');if(/\\d/.test(vol))items.push({category:'beton',label:${j(t.beton[0])},quantity:vol,note:${j(t.beton[4])}});var cement=txt('cement');if(/\\d/.test(cement))items.push({category:'cement',label:${j(t.beton[1])},quantity:cement,note:${j(t.beton[5])}});var zand=txt('zand');if(/\\d/.test(zand))items.push({category:'zand',label:${j(t.beton[2])},quantity:zand,note:${j(t.beton[5])}});var grind=txt('grind');if(/\\d/.test(grind))items.push({category:'grind',label:${j(t.beton[3])},quantity:grind,note:${j(t.beton[5])}});return items;}` },
    { id: 'metselwerk', form: '.calc-card', resultPanel: '#resultPanel',
      summary: [{ label: m === 'de' ? 'Anzahl Steine' : 'Aantal stenen', output: 'totalStones' }, { label: m === 'de' ? 'Mörtel (Schätzung)' : 'Mortel (schatting)', output: 'specie' }],
      derive: TXT + `var items=[];var stones=txt('totalStones');if(/\\d/.test(stones))items.push({category:'metselstenen',label:${j(t.metselwerk[0])},quantity:stones});var specie=txt('specie');if(/\\d/.test(specie))items.push({category:'mortel',label:${j(t.metselwerk[1])},quantity:specie,note:${j(t.metselwerk[2])}});return items;}` },
    { id: 'klinkers', form: '#klinkerForm', resultPanel: '#resultPanel', readySelector: '#resultTotaal',
      summary: [{ label: m === 'de' ? 'Anzahl Pflastersteine' : 'Aantal klinkers', output: 'resultTotaal' }],
      derive: TXT + `var items=[];var totaal=txt('resultTotaal');if(/\\d/.test(totaal))items.push({category:'klinkers',label:${j(t.klinkers[0])},quantity:totaal});var opp=numFrom(txt('resultOppervlak'));if(opp>0){var m2=Math.ceil(opp);items.push({category:'ophoogzand',label:${j(t.klinkers[1])},quantity:${j(t.klinkers[3])}+m2+${j(t.klinkers[4])},note:${j(t.klinkers[5])}});items.push({category:'voegmateriaal',label:${j(t.klinkers[2])},quantity:${j(t.klinkers[3])}+m2+${j(t.klinkers[4])},note:${j(t.klinkers[6])}});}return items;}` }
  ];
}

function energyPages(m) {
  const t = L[m];
  const hpExtra = m === 'be' ? ['fuelPrice', 'incomeCategory', 'premiumInvoice', 'premiumIncrease', 'premiumIncreaseReason'] : m === 'de' ? ['fuelPrice', 'subsidyOwner', 'subsidyIncome', 'subsidyChild', 'subsidyClimate', 'subsidyCost'] : ['gasPrice'];
  const tbExtra = m === 'be' ? ['piekVoor', 'piekVerlaging', 'capaciteitstarief'] : [];
  const aircoExtra = m === 'nl' ? [] : ['load', 'sun'];
  const laadExtra = m === 'be' ? ['peakBefore', 'peakIncrease', 'capacityTariff'] : [];
  return [
    { id: 'warmtepomp', form: '#heatPumpForm', advanced: ['hotWaterShare', 'boilerEfficiency', 'hybridShare', 'hotWaterCop', 'fullLoadHours', 'electricityPrice'].concat(hpExtra) },
    { id: 'thuisbatterij', form: '.calc-card', resultPanel: '#resultPanel', advanced: ['eigenVerbruik', 'stroomprijs', 'terugleverVergoeding', 'vasteKosten', 'cycli', 'rendement'].concat(tbExtra),
      summary: [{ label: m === 'de' ? 'Amortisation' : 'Terugverdientijd', output: 'terugverdientijd' }, { label: m === 'de' ? 'Mehrertrag Speicher' : 'Extra opbrengst batterij', output: 'extraOpbrengst' }] },
    { id: 'airco', form: '#airco', readySelector: '#result', advanced: ['extra', 'seer', 'hours', 'price'].concat(aircoExtra) },
    { id: 'laadpaal', form: '#evForm', readySelector: '#result', advanced: ['efficiency', 'tariffType', 'price', 'comparisonPower', 'comparisonPrice'].concat(laadExtra) },
    { id: 'energiebesparing', form: '#energy-saving', readySelector: '#result', advanced: ['roofInsulation', 'wallInsulation', 'floorInsulation', 'efficientGlass', 'solarPanels', 'heatPump', 'homeBattery'] }
  ];
}

function cfgString(p, m) {
  const t = L[m];
  let s = `{calculatorId:${JSON.stringify(p.id)},market:'${m}',form:${JSON.stringify(p.form)},`;
  if (p.resultPanel) s += `resultPanel:${JSON.stringify(p.resultPanel)},`;
  if (p.resultStatus) s += `resultStatus:${JSON.stringify(p.resultStatus)},`;
  if (p.readySelector) s += `readySelector:${JSON.stringify(p.readySelector)},`;
  if (p.advanced) s += `advanced:{fields:${JSON.stringify(p.advanced)},toggleLabel:${JSON.stringify(t.toggle)},hideLabel:${JSON.stringify(t.hide)},note:${JSON.stringify(t.note)}},`;
  if (p.summary) s += `summary:${JSON.stringify(p.summary)},`;
  if (p.derive) s += `materials:{title:${JSON.stringify(t.title)},intro:${JSON.stringify(t.intro)},buyLabel:${JSON.stringify(t.buy)},commercialNote:${JSON.stringify(t.commercial)},derive:${p.derive}},`;
  return s.replace(/,$/, '') + '}';
}

for (const m of ['nl', 'be', 'de']) {
  const root = path.join(K, m, 'public_html');
  const pages = materialPages(m).concat(energyPages(m));
  for (const p of pages) {
    const slug = slugs[m][p.id];
    const file = path.join(root, slug, 'index.html');
    let html = readFileSync(file, 'utf8');
    if (html.includes('KRT_UX_CONFIG')) { console.log('  skip ' + m + '/' + slug); continue; }
    html = html.replace(/analytics\.js\?v=[^"']+/, 'analytics.js?v=' + V);
    const block = `  <link rel="stylesheet" href="/assets/css/ux-laag.css?v=${V}">\n  <script src="/assets/js/affiliate-config.js?v=${V}" defer></script><script src="/assets/js/affiliate-providers.js?v=${V}" defer></script>\n  <script>window.KRT_UX_CONFIG=${cfgString(p, m)};</script>\n  <script src="/assets/js/ux-laag.js?v=${V}" defer></script>\n`;
    html = html.replace('</head>', block + '</head>');
    writeFileSync(file, html);
    console.log('  geïnjecteerd ' + m + '/' + slug);
  }
}
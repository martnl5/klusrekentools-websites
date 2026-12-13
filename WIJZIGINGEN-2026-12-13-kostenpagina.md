# NL warmtepomp-berekenen: kostenpagina-proef (13-12-2026) — NOG NIET LIVE
Bestanden: warmtepomp-berekenen/index.html, assets/js/slimster-warmtepomp.js, nieuw assets/css/kosten-kort.css (assetversie blijft rc-6 i.v.m. test; service-worker CACHE_NAME gebumpt + kosten-kort.css in precache).
## Wat
1. Blok "Wat kost een warmtepomp? In het kort" direct onder de kop: datum "bijgewerkt 13 december 2026", 3 prijsranges, één postcodeveld + knop "Vraag offertes aan" (opent het bestaande Slimster-formulier met postcode ingevuld; meting = bestaande lead_cta_click).
2. Prijstabel per type + extra kosten + "wat bepaalt de prijs" + ISDE 2026/2027, 4 kosten-FAQ's (ook in FAQPage-schema), meta description met prijzen.
3. Slimster-formulier in 3 stappen met postcode eerst (was 2 stappen, postcode in stap 1 tussen 6 vragen). Zelfde gegevens naar dezelfde API. Guard `!project` bij versturen verwijderd (API gebruikt dat niet; anders werkt het formulier niet zonder berekening).
## Cijfers (bron, datum)
Hybride €4.000–8.500 (Consumentenbond 12-2-2026; Warmtepompradar 6-10-2026). All-electric €7.000–16.000 (Warmtepompradar 7–15k; Consumentenbond 8–16k, samengevoegd). Bodem €15.000–30.000 (Consumentenbond; Warmtepompradar 15–25k). Installatiekosten en extra's: Consumentenbond resp. Warmtepompradar. ISDE: RVO (min. €500; lucht-water €225/kW 2026, €120/kW vanaf 2027; koop <=31-12-2026 = 2026-tarief).
## Niet gecontroleerd
Live-bestand voor uploaden vergelijken (repo = kandidaat 11-12); echte Slimster-API/verzenden (alleen met mock getest); ISDE-vast bedrag; RVO-2027-tekst gelezen via samenvatting van de pagina.
## Meten
GA4 lead_cta_click / lead_form_step2 / lead_submit op /warmtepomp-berekenen/ na ~4 weken (± 10-1-2027); verwachting laag verkeer, dus kleine aantallen.

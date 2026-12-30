# Schuttingen in de Nederlandse tuinplanner • 30 december 2026

Op [Tuinaanleg](https://klusrekentools.nl/tuinaanleg/) is om 07.31 uur de koppeling KR5 met Schuttingen KR9 in tuin KR11 geactiveerd. De zes vrijgegeven paden staan in `nl.schuttingen.paths`. De pagina vervangt de eerdere versie in `nl.tuin.paths`. De zes eerdere middelen blijven beschikbaar voor open sessies. De nieuwe scripts en het venster hebben eigen adressen. De bestaande 2D-terugval en serviceworker zijn behouden. De afgeschermde herstelkopie is vooraf gecontroleerd.

# Nederlandse tuinplanner • 30 december 2026

De [tuinplanner](https://klusrekentools.nl/tuinaanleg/) met KR2 en KR11 is op 30 december om 05.02 uur Nederlandse tijd geactiveerd. Alleen de zeven paden in `nl.tuin.paths` van het manifest horen bij deze wijziging. De zes bestanden onder `tuinaanleg/tuin3d/` zijn vóór de pagina geplaatst. De livebestanden zijn met en zonder cacheparameter gecontroleerd. De eerdere vermelding voor `tuinaanleg/index.html` in `nl.release.paths` verwijst nu naar de nieuwe pagina.

De bestaande serviceworker blijft staan. Het lokale plannerscript verzorgt 2D en opent het 3D-venster op verzoek. Bij een laadfout van het plannerscript kan de pagina het eerdere 2D-script gebruiken. De aparte tegelkaart valt buiten deze publicatie. Gebruik bij toekomstige wijzigingen nieuwe adressen voor langdurig gecachte bestanden en werk de integriteitswaarden van de bijbehorende pagina’s bij.

# Nederlandse website, 28 december 2026

Versie `nl2812r2` staat sinds 21.21 uur op klusrekentools.nl. Het is een update van een bestaande installatie. Gebruik voor deze versie uitsluitend de 59 paden uit `manifest.json` onder `nl.release.paths`, relatief aan `nl/public_html`. De volgorde is 15 gedeelde bestanden, 42 HTML-pagina’s, de sitemap en ten slotte de serviceworker. De controlesommen en aantallen bytes staan per pad in `nl.files`. De andere vermeldingen zijn historisch.

## Controle

De bestaande regressietest controleert de 59 bestanden byte voor byte, de 176 cacheadressen en de verwijzingen in de 42 pagina’s. De twee oudere hulppagina’s 404 en offline vallen buiten deze release. Ze verwijzen in deze repository nog naar oudere versies van de cookiebestanden.

De 176 adressen verwijzen naar 161 afzonderlijke paden. Daarvan staan er 57 in deze release. Voor de overige 104 is de ongewijzigde Nederlandse productiebasis vereist. De gecontroleerde SHA-256 per pad staat in `nl.release.baseFiles`. Zet voor volledige verificatie `KRT_NL_BASE` op de map van die basis en voer de bestaande tests uit volgens de README. Zonder dat pad toetst de test de aanwezigheid van de versieverwijzingen in het manifest. De inhoud van de externe basis wordt dan niet meegerekend in de bestandscontrole.

De openbare repository is geen zelfstandige hostingkopie. Kopieer nooit een volledige checkout naar de website. Oudere afhankelijkheden, de afzonderlijke 3D-distributies, dagelijks bijgewerkte gegevens, serverconfiguratie en partnerdiensten worden buiten deze update beheerd.

const ENERGIEREGELS = globalThis.KlusEnergyRules;
    const LEVERINGSTARIEF = ENERGIEREGELS.STANDAARD_TARIEVEN.stroomprijsPerKwh; // €/kWh, all-in standaardwaarde.
    const TERUGLEVERVERGOEDING = ENERGIEREGELS.STANDAARD_TARIEVEN.terugleververgoedingPerKwh; // Wettelijk minimum vanaf 2027 is 50% van het KALE leveringstarief (zonder energiebelasting en btw), niet van het all-in tarief.
    const EIGENVERBRUIKSFRACTIE = 0.30; // Profielgrens: maximaal deel van het jaarverbruik dat direct kan worden gedekt.
    const DIRECT_MAX_FRACTIE = 0.90; // Bij lage opwek is standaard maximaal 90% van de productie direct bruikbaar.
    const TERUGLEVERKOSTEN_JAAR = ENERGIEREGELS.STANDAARD_TARIEVEN.terugleverkostenPerJaar;
    const TERUGLEVERKOSTEN_PER_KWH = 0.05; // €/kWh. Vanaf 2027 rekenen de meeste leveranciers per teruggeleverde kWh (vaak € 0,04–0,09, energievergelijk.nl, nov 2026).
    const AFSCHRIJFTERMIJN_JAREN = 15; // Aanname: deze termijn bepaalt volledig over hoeveel jaren paneelaantallen economisch worden vergeleken.
    const SPECIFIEKE_OPBRENGST = 880; // Indicatieve Nederlandse referentiewaarde in kWh/kWp/jaar voor zuid rond 30°.
    const PANEEL_OPPERVLAK = 1.9;
    const VASTE_INSTALLATIEKOSTEN = 1000;
    const INSTALLATIEKOSTEN_PER_PANEEL = 100;
    const METERKASTKOSTEN = 0;

    const PANEELTYPES = Object.freeze({
        standard: { naam: 'Standaard', vermogenWp: 370, prijs: 220 },
        premium: { naam: 'Premium', vermogenWp: 450, prijs: 300 },
        economisch: { naam: 'Economisch', vermogenWp: 320, prijs: 180 }
    });

    // Lokale 2D-matrix, afgeleid van de correcties en bandbreedtes die al in het
    // aangeleverde bronbestand stonden. De matrix is niet als PVGIS-validatieset
    // bewezen en wordt daarom uitsluitend als indicatieve modelaanname gepresenteerd.
    const OPBRENGST_MATRIX = Object.freeze({
        orientaties: Object.freeze([0, 45, 90, 135, 180]),
        hellingen: Object.freeze([0, 15, 30, 35, 45, 60, 90]),
        factoren: Object.freeze([
            Object.freeze([0.900, 1.000, 1.000, 1.000, 1.000, 0.900, 0.900]),
            Object.freeze([0.900, 0.974, 0.949, 0.941, 0.928, 0.826, 0.826]),
            Object.freeze([0.900, 0.910, 0.826, 0.800, 0.753, 0.648, 0.648]),
            Object.freeze([0.900, 0.846, 0.703, 0.659, 0.579, 0.470, 0.470]),
            Object.freeze([0.900, 0.820, 0.652, 0.600, 0.507, 0.396, 0.396])
        ])
    });

    function begrens(waarde, minimum, maximum) {
        return Math.min(Math.max(waarde, minimum), maximum);
    }

    function controleerEindig(naam, waarde, minimum = 0) {
        if (!Number.isFinite(waarde) || waarde < minimum) {
            throw new RangeError(`${naam} moet een getal van minimaal ${minimum} zijn.`);
        }
        return waarde;
    }

    function normaliseerOrientatie(orientatie) {
        controleerEindig('Oriëntatie', orientatie, -180);
        if (orientatie > 180) throw new RangeError('Oriëntatie mag maximaal 180° zijn.');
        return Math.abs(orientatie);
    }

    function vindInterval(ankers, waarde) {
        if (waarde <= ankers[0]) return [0, 0, 0];
        const laatste = ankers.length - 1;
        if (waarde >= ankers[laatste]) return [laatste, laatste, 0];
        for (let index = 0; index < laatste; index += 1) {
            if (waarde >= ankers[index] && waarde <= ankers[index + 1]) {
                const aandeel = (waarde - ankers[index]) / (ankers[index + 1] - ankers[index]);
                return [index, index + 1, aandeel];
            }
        }
        return [laatste, laatste, 0];
    }

    function meng(begin, einde, aandeel) {
        return begin + (einde - begin) * aandeel;
    }

    function berekenOpbrengstfactor(orientatie, hellingshoek) {
        const absoluteOrientatie = normaliseerOrientatie(orientatie);
        controleerEindig('Hellingshoek', hellingshoek);
        if (hellingshoek > 90) throw new RangeError('Hellingshoek mag maximaal 90° zijn.');

        const [o0, o1, oa] = vindInterval(OPBRENGST_MATRIX.orientaties, absoluteOrientatie);
        const [h0, h1, ha] = vindInterval(OPBRENGST_MATRIX.hellingen, hellingshoek);
        const onder = meng(OPBRENGST_MATRIX.factoren[o0][h0], OPBRENGST_MATRIX.factoren[o1][h0], oa);
        const boven = meng(OPBRENGST_MATRIX.factoren[o0][h1], OPBRENGST_MATRIX.factoren[o1][h1], oa);
        return meng(onder, boven, ha);
    }

    function berekenEnergiesplitsing({
        opbrengst,
        verbruik,
        zelfconsumptieFractie = EIGENVERBRUIKSFRACTIE,
        directMaxFractie = DIRECT_MAX_FRACTIE
    }) {
        controleerEindig('Opbrengst', opbrengst);
        controleerEindig('Jaarverbruik', verbruik);
        return ENERGIEREGELS.splitsOpProfiel({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie });
    }

    function berekenTerugleverkosten(teruggeleverd, vasteKosten, kostenPerKwh) {
        return ENERGIEREGELS.berekenTerugleverkosten(teruggeleverd, vasteKosten, kostenPerKwh);
    }

    function berekenScenario2026({
        opbrengst,
        verbruik,
        zelfconsumptieFractie = EIGENVERBRUIKSFRACTIE,
        directMaxFractie = DIRECT_MAX_FRACTIE,
        stroomprijs,
        terugleververgoeding,
        terugleverkostenVast = TERUGLEVERKOSTEN_JAAR,
        terugleverkostenPerKwh = TERUGLEVERKOSTEN_PER_KWH
    }) {
        controleerEindig('Opbrengst', opbrengst);
        controleerEindig('Jaarverbruik', verbruik);
        controleerEindig('Stroomprijs', stroomprijs);
        if (!Number.isFinite(terugleververgoeding)) throw new RangeError('Terugleververgoeding moet een getal zijn.');
        const energie = berekenEnergiesplitsing({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie });
        return {
            ...energie,
            ...ENERGIEREGELS.waardeerMetSaldering({
                directZelfGebruikt: energie.directZelfGebruikt,
                teruggeleverd: energie.teruggeleverd,
                verbruik,
                stroomprijs,
                terugleververgoeding,
                terugleverkostenVast,
                terugleverkostenPerKwh
            })
        };
    }

    function berekenScenario2027({
        opbrengst,
        verbruik,
        zelfconsumptieFractie = EIGENVERBRUIKSFRACTIE,
        directMaxFractie = DIRECT_MAX_FRACTIE,
        stroomprijs,
        terugleververgoeding,
        terugleverkostenVast = TERUGLEVERKOSTEN_JAAR,
        terugleverkostenPerKwh = 0
    }) {
        controleerEindig('Stroomprijs', stroomprijs);
        if (!Number.isFinite(terugleververgoeding)) throw new RangeError('Terugleververgoeding moet een getal zijn.');
        const energie = berekenEnergiesplitsing({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie });
        return {
            ...energie,
            ...ENERGIEREGELS.waardeerZonderSaldering({
                eigenGebruik: energie.directZelfGebruikt,
                teruggeleverd: energie.teruggeleverd,
                stroomprijs,
                terugleververgoeding,
                terugleverkostenVast,
                terugleverkostenPerKwh
            })
        };
    }

    function berekenInvestering({
        aantalPanelen,
        paneelPrijs,
        vasteInstallatiekosten,
        installatiePerPaneel,
        meterkastkosten,
        gebruikOfferte = false,
        offerteBedrag = null,
        offerteAantalPanelen = null
    }) {
        controleerEindig('Aantal panelen', aantalPanelen);
        if (!Number.isInteger(aantalPanelen)) throw new RangeError('Aantal panelen moet een geheel getal zijn.');
        if (aantalPanelen === 0) return 0;
        if (gebruikOfferte) {
            controleerEindig('Offertebedrag', offerteBedrag);
            if (aantalPanelen !== offerteAantalPanelen) {
                throw new RangeError('Het offertebedrag is alleen geldig voor het ingevoerde aantal offertepanelen.');
            }
            return offerteBedrag;
        }
        controleerEindig('Paneelprijs', paneelPrijs);
        controleerEindig('Vaste installatiekosten', vasteInstallatiekosten);
        controleerEindig('Installatiekosten per paneel', installatiePerPaneel);
        controleerEindig('Meterkastkosten', meterkastkosten);
        return vasteInstallatiekosten + meterkastkosten + aantalPanelen * (paneelPrijs + installatiePerPaneel);
    }

    function berekenTerugverdientijd(investering, nettoJaarbesparing) {
        return ENERGIEREGELS.berekenTerugverdientijd(investering, nettoJaarbesparing);
    }

    function berekenConfiguratie(aantalPanelen, invoer, gebruikOfferte = false) {
        const geinstalleerdKwp = aantalPanelen * invoer.vermogenWp / 1000;
        const opbrengstfactor = berekenOpbrengstfactor(invoer.orientatie, invoer.hellingshoek);
        const opbrengst = geinstalleerdKwp * invoer.specifiekeOpbrengst * opbrengstfactor;
        const investering = berekenInvestering({
            aantalPanelen,
            paneelPrijs: invoer.paneelPrijs,
            vasteInstallatiekosten: invoer.vasteInstallatiekosten,
            installatiePerPaneel: invoer.installatiePerPaneel,
            meterkastkosten: invoer.meterkastkosten,
            gebruikOfferte,
            offerteBedrag: invoer.offerteBedrag,
            offerteAantalPanelen: invoer.offerteAantalPanelen
        });
        const financieel = {
            opbrengst,
            verbruik: invoer.verbruik,
            stroomprijs: invoer.stroomprijs,
            terugleververgoeding: invoer.terugleververgoeding,
            terugleverkostenVast: invoer.terugleverkostenVast,
            terugleverkostenPerKwh: invoer.terugleverkostenPerKwh
        };
        const scenario2026 = berekenScenario2026({
            ...financieel,
            zelfconsumptieFractie: invoer.zelfconsumptieFractie,
            directMaxFractie: invoer.directMaxFractie
        });
        const scenario2027 = berekenScenario2027({
            ...financieel,
            zelfconsumptieFractie: invoer.zelfconsumptieFractie,
            directMaxFractie: invoer.directMaxFractie
        });
        return {
            aantalPanelen,
            benodigdOppervlak: aantalPanelen * invoer.paneelOppervlak,
            geinstalleerdKwp,
            opbrengstfactor,
            opbrengst,
            investering,
            scenario2026: {
                ...scenario2026,
                terugverdientijd: berekenTerugverdientijd(investering, scenario2026.nettoJaarbesparing)
            },
            scenario2027: {
                ...scenario2027,
                terugverdientijd: berekenTerugverdientijd(investering, scenario2027.nettoJaarbesparing)
            }
        };
    }

    function zoekEconomischOptimum(maxPanelen, invoer) {
        controleerEindig('Theoretisch maximum', maxPanelen);
        if (!Number.isInteger(maxPanelen)) throw new RangeError('Theoretisch maximum moet een geheel getal zijn.');
        const termijn = invoer.afschrijfTermijn;
        const evaluaties = [];
        let besteScore = 0;
        let besteConfiguratie = berekenConfiguratie(0, invoer);
        let vorigeConfiguratie = besteConfiguratie;

        for (let aantal = 1; aantal <= maxPanelen; aantal += 1) {
            const configuratie = berekenConfiguratie(aantal, invoer);
            const score = configuratie.scenario2027.nettoJaarbesparing * termijn - configuratie.investering;
            const marginaleBaten = configuratie.scenario2027.nettoJaarbesparing - vorigeConfiguratie.scenario2027.nettoJaarbesparing;
            const marginaleInvestering = configuratie.investering - vorigeConfiguratie.investering;
            const geaccepteerd = marginaleBaten * termijn >= marginaleInvestering;
            evaluaties.push({ configuratie, score, marginaleBaten, marginaleInvestering, geaccepteerd });
            if (score > besteScore) {
                besteScore = score;
                besteConfiguratie = configuratie;
            }
            vorigeConfiguratie = configuratie;
        }

        const marge = Math.abs(besteScore) * 0.01;
        const bijnaGelijk = besteScore > 0
            ? evaluaties.filter((item) => Math.abs(item.score - besteScore) <= marge).map((item) => item.configuratie.aantalPanelen)
            : [];
        return { besteConfiguratie, besteScore, bijnaGelijk, evaluaties };
    }

    globalThis.ZonnepanelenModel = Object.freeze({
        PANEELTYPES,
        berekenOpbrengstfactor,
        berekenEnergiesplitsing,
        berekenTerugleverkosten,
        berekenScenario2026,
        berekenScenario2027,
        berekenInvestering,
        berekenTerugverdientijd,
        berekenConfiguratie,
        zoekEconomischOptimum
    });

    
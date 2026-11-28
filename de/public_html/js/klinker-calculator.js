(function (global) {
    'use strict';

    function parseDutchNumber(value) {
        if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
        var text = String(value == null ? '' : value).trim().replace(/\s/g, '');
        if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return NaN;
        text = text.replace(',', '.');
        var number = Number(text);
        return Number.isFinite(number) ? number : NaN;
    }

    function calculateKlinkers(input) {
        var lengteCm = parseDutchNumber(input.lengteCm);
        var breedteCm = parseDutchNumber(input.breedteCm);
        var voegMm = parseDutchNumber(input.voegMm);
        var oppervlakM2 = parseDutchNumber(input.oppervlakM2);
        var snijverliesPct = parseDutchNumber(input.snijverliesPct);
        var palletRaw = String(input.steineProPalette == null ? '' : input.steineProPalette).trim();
        var steineProPalette = palletRaw === '' ? null : parseDutchNumber(palletRaw);
        var errors = {};

        if (!(lengteCm > 0)) errors.lengteCm = 'Gib eine Länge größer als 0 cm ein.';
        else if (lengteCm > 1000) errors.lengteCm = 'Gib eine Länge von höchstens 1.000 cm ein.';
        if (!(breedteCm > 0)) errors.breedteCm = 'Gib eine Breite größer als 0 cm ein.';
        else if (breedteCm > 1000) errors.breedteCm = 'Gib eine Breite von höchstens 1.000 cm ein.';
        if (!(voegMm >= 0)) errors.voegMm = 'Gib eine Fugenbreite von 0 mm oder mehr ein.';
        else if (voegMm > 100) errors.voegMm = 'Gib eine Fugenbreite von höchstens 100 mm ein.';
        if (!(oppervlakM2 > 0)) errors.oppervlakM2 = 'Gib eine Fläche größer als 0 m² ein.';
        else if (oppervlakM2 > 1000000) errors.oppervlakM2 = 'Gib eine Fläche von höchstens 1.000.000 m² ein.';
        if (!(snijverliesPct >= 0 && snijverliesPct <= 50)) errors.snijverliesPct = 'Wähle einen Verschnitt zwischen 0 % und 50 %.';

        // Optional: Steine pro Palette laut Händler. Leer = keine Palettenrechnung.
        if (steineProPalette !== null && !(steineProPalette >= 1 && steineProPalette <= 100000)) errors.steineProPalette = 'Gib die Anzahl Steine pro Palette ein (1 bis 100.000) oder lass das Feld leer.';

        if (Object.keys(errors).length) return { valid: false, errors: errors };

        var effectieveLengteCm = lengteCm + voegMm / 10;
        var effectieveBreedteCm = breedteCm + voegMm / 10;
        var klinkersPerM2 = 10000 / (effectieveLengteCm * effectieveBreedteCm);
        var nettoAantal = Math.ceil(klinkersPerM2 * oppervlakM2);
        var totaalBesteladvies = Math.ceil(nettoAantal * (1 + snijverliesPct / 100));

        if (![effectieveLengteCm, effectieveBreedteCm, klinkersPerM2, nettoAantal, totaalBesteladvies].every(Number.isFinite) || klinkersPerM2 <= 0 || nettoAantal <= 0 || totaalBesteladvies <= 0) {
            return {
                valid: false,
                errors: { oppervlakM2: 'Mit diesen Werten lässt sich keine sinnvolle Bestellmenge berechnen.' }
            };
        }

        return {
            valid: true,
            errors: {},
            lengteCm: lengteCm,
            breedteCm: breedteCm,
            voegMm: voegMm,
            oppervlakM2: oppervlakM2,
            snijverliesPct: snijverliesPct,
            effectieveLengteCm: effectieveLengteCm,
            effectieveBreedteCm: effectieveBreedteCm,
            klinkersPerM2: klinkersPerM2,
            nettoAantal: nettoAantal,
            extraSnijverlies: totaalBesteladvies - nettoAantal,
            totaalBesteladvies: totaalBesteladvies,
            steineProPalette: steineProPalette,
            palettenGenau: steineProPalette === null ? null : totaalBesteladvies / steineProPalette,
            palettenGanz: steineProPalette === null ? null : Math.ceil(totaalBesteladvies / steineProPalette),
            m2ProPalette: steineProPalette === null ? null : steineProPalette / klinkersPerM2
        };
    }

    global.KlinkerCalculator = {
        parseDutchNumber: parseDutchNumber,
        calculateKlinkers: calculateKlinkers
    };
})(typeof window !== 'undefined' ? window : globalThis);

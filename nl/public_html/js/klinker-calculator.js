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
        var errors = {};

        if (!(lengteCm > 0)) errors.lengteCm = 'Vul een lengte groter dan 0 cm in.';
        else if (lengteCm > 1000) errors.lengteCm = 'Vul een lengte van maximaal 1.000 cm in.';
        if (!(breedteCm > 0)) errors.breedteCm = 'Vul een breedte groter dan 0 cm in.';
        else if (breedteCm > 1000) errors.breedteCm = 'Vul een breedte van maximaal 1.000 cm in.';
        if (!(voegMm >= 0)) errors.voegMm = 'Vul een voegbreedte van 0 mm of meer in.';
        else if (voegMm > 100) errors.voegMm = 'Vul een voegbreedte van maximaal 100 mm in.';
        if (!(oppervlakM2 > 0)) errors.oppervlakM2 = 'Vul een oppervlakte groter dan 0 m² in.';
        else if (oppervlakM2 > 1000000) errors.oppervlakM2 = 'Vul een oppervlakte van maximaal 1.000.000 m² in.';
        if (!(snijverliesPct >= 0 && snijverliesPct <= 50)) errors.snijverliesPct = 'Kies een snijverlies tussen 0% en 50%.';

        if (Object.keys(errors).length) return { valid: false, errors: errors };

        var effectieveLengteCm = lengteCm + voegMm / 10;
        var effectieveBreedteCm = breedteCm + voegMm / 10;
        var klinkersPerM2 = 10000 / (effectieveLengteCm * effectieveBreedteCm);
        var nettoAantal = Math.ceil(klinkersPerM2 * oppervlakM2);
        var totaalBesteladvies = Math.ceil(nettoAantal * (1 + snijverliesPct / 100));

        if (![effectieveLengteCm, effectieveBreedteCm, klinkersPerM2, nettoAantal, totaalBesteladvies].every(Number.isFinite) || klinkersPerM2 <= 0 || nettoAantal <= 0 || totaalBesteladvies <= 0) {
            return {
                valid: false,
                errors: { oppervlakM2: 'Met deze waarden kan geen bruikbaar besteladvies worden berekend.' }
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
            totaalBesteladvies: totaalBesteladvies
        };
    }

    global.KlinkerCalculator = {
        parseDutchNumber: parseDutchNumber,
        calculateKlinkers: calculateKlinkers
    };
})(typeof window !== 'undefined' ? window : globalThis);

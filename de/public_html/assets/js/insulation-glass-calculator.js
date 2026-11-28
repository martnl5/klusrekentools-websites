(function (root, factory) {
  'use strict';

  const data = (root && root.KlusLanddaten)
    || (typeof require === 'function' ? require('./landdaten-de.js') : null);
  const api = factory(data);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.InsulationGlassCalculator = api;
  }
})(typeof globalThis === 'object' ? globalThis : null, function (landdaten) {
  'use strict';

  if (!landdaten) throw new Error('KlusLanddaten (landdaten-de.js) muss vor insulation-glass-calculator.js geladen sein.');
  const BEG = landdaten.FOERDERUNG.gebaeudehuelle;
  const ENERGIE = landdaten.ENERGIE;

  // Bauphysik (R, U, Transmission) ist gegenüber den anderen Länderversionen unverändert;
  // die Förderprüfung folgt der BEG-Einzelmaßnahme Gebäudehülle (BAFA, Richtlinie vom 17.08.2026).
  const MODEL_VERSION = 'IGX-DE-2026-11-07';
  const ISDE_VERSION = `BEG-EM-${landdaten.VERSIE}`;
  const LAST_VERIFIED_DATE = landdaten.GECONTROLEERD;

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
    return value;
  }

  const SOURCE_DATA = deepFreeze({
    lastVerifiedDate: LAST_VERIFIED_DATE,
    premiumBaseUrl: landdaten.bron('begEm').url,
    defaultGasPriceEuroPerKwh: ENERGIE.gasprijsPerKwh.waarde,
    defaultOilPriceEuroPerLiter: ENERGIE.stookolieprijsPerLiter.waarde,
    oilEnergyContentKwhPerLiter: ENERGIE.stookolieKwhPerLiter.waarde,
    defaultElectricityPriceEuroPerKwh: ENERGIE.afnameprijsPerKwh.waarde,
    defaultDegreeDays: 3000,
  });

  // Einstellbare Materialbeispiele, keine garantierten Produktwerte.
  // Die bestehenden IDs bleiben für gespeicherte Eingaben und Auswahlfelder gültig.
  const MATERIAL_PRESETS = deepFreeze([
    { id: 'naturoll-032', label: 'Glaswolle Platte/Rolle — Beispiel λ 0,032', lambdaWmk: 0.032 },
    { id: 'supafil', label: 'Einblasdämmung Glaswolle — Beispiel λ 0,034', lambdaWmk: 0.034 },
    { id: 'rocksono-base-next', label: 'Steinwolle — Beispiel λ 0,037', lambdaWmk: 0.037 },
    { id: 'eurowall', label: 'PIR — Beispiel λ 0,022', lambdaWmk: 0.022 },
    { id: 'thermoflex', label: 'Holzfaser — Beispiel λ 0,036', lambdaWmk: 0.036 },
    { id: 'isovlas-pl', label: 'Flachs — Beispiel λ 0,038', lambdaWmk: 0.038 },
    { id: 'isocell-evolution', label: 'Zellulose — Beispiel λ 0,037', lambdaWmk: 0.037 },
    { id: 'kooltherm-k12d', label: 'Resol — Beispiel λ 0,021', lambdaWmk: 0.021 },
  ]);

  // Repräsentative Ug-Werte; maßgeblich bleibt der tatsächliche Produktwert (CE-Kennzeichnung).
  const GLASS_PRESETS = deepFreeze([
    { id: 'single', label: 'Einfachverglasung', ugValue: 5.8 },
    { id: 'oldDouble', label: 'Alte Zweifachverglasung (Isolierglas)', ugValue: 2.9 },
    { id: 'hr', label: 'Ältere Wärmeschutzverglasung', ugValue: 1.8 },
    { id: 'hrPlus', label: 'Wärmeschutzverglasung Ug 1,5', ugValue: 1.5 },
    { id: 'hrPlusPlus', label: 'Wärmeschutzverglasung Ug 1,0', ugValue: 1.0 },
    { id: 'triple', label: 'Dreifachverglasung', ugValue: 0.6 },
    { id: 'vacuum', label: 'Vakuumglas', ugValue: 0.7 },
  ]);

  // Technische Mindestanforderungen (TMA) der BEG je Maßnahme; Werte kommen aus landdaten-de.js.
  const PREMIUM_RULES = deepFreeze({
    roof: BEG.tma.dach,
    floor: BEG.tma.boden,
    cavity: BEG.tma.kerndaemmung,
    facadeOutside: BEG.tma.aussenwand,
    facadeInside: BEG.tma.aussenwand,
    glazingNewFrames: BEG.tma.fensterNeu,
    glazing: BEG.tma.fensterErtuechtigung,
  });

  const SCENARIOS = deepFreeze(['roof', 'floor', 'cavity', 'facade', 'glazing']);
  const THERMAL_BOUNDARIES = deepFreeze([
    'outsideAir',
    'groundOrCrawlspace',
    'unknown',
  ]);
  const ENTRY_MODES = deepFreeze(['thickness', 'targetRd']);
  const GLASS_TYPES = deepFreeze([
    'single',
    'oldDouble',
    'hr',
    'hrPlus',
    'hrPlusPlus',
    'triple',
    'vacuum',
    'custom',
  ]);
  const HEATING_SYSTEMS = deepFreeze([
    'gasBoiler',
    'oilBoiler',
    'heatPump',
    'directElectric',
  ]);
  const WALL_SIDES = deepFreeze(['outside', 'inside']);
  const ISFP_ANSWERS = deepFreeze(['yes', 'no', 'unknown']);
  const POLICY_ANSWERS = deepFreeze(['yes', 'no', 'unknown']);

  const DEFAULTS = deepFreeze({
    reservePercent: 0,
    thermalBoundary: 'outsideAir',
    entryMode: 'thickness',
    materialName: null,
    lambdaWmk: null,
    thicknessMm: null,
    targetRd: null,
    currentUValue: null,
    currentGlassType: 'custom',
    newGlassType: 'custom',
    newGlassUValue: null,
    hasNewFrames: false,
    materialPricePerM2: null,
    laborCost: null,
    otherCost: null,
    degreeDays: 3000,
    heatingSystem: 'gasBoiler',
    heatingEfficiencyPercent: 90,
    heatPumpScop: 4,
    energyPrice: SOURCE_DATA.defaultGasPriceEuroPerKwh,
    assessSubsidy: false,
    wallSide: 'outside',
    isfp: 'unknown',
    beforeStart: 'unknown',
    buildingAge5: 'unknown',
    expertInvolved: 'unknown',
  });

  class InsulationGlassValidationError extends Error {
    constructor(errors) {
      super(`Ungültige Eingabe: ${Object.keys(errors).join(', ')}`);
      this.name = 'InsulationGlassValidationError';
      this.errors = Object.freeze({ ...errors });
    }
  }

  function parseDutchNumber(source) {
    if (typeof source === 'number') return Number.isFinite(source) ? source : null;
    if (typeof source !== 'string') return null;
    const text = source.trim();
    if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return null;
    const value = Number(text.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
  }

  function normalizeInput(source) {
    const input = source && typeof source === 'object' ? source : {};
    const normalized = {
      scenario: input.scenario,
      netAreaM2: input.netAreaM2,
      ...DEFAULTS,
      ...input,
    };
    for (const [key, fallback] of Object.entries(DEFAULTS)) {
      if (input[key] === null || input[key] === undefined) {
        normalized[key] = fallback;
      }
    }
    return normalized;
  }

  function validateNormalized(input) {
    const errors = {};

    const zahl = (wert) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 4 }).format(wert);
    function range(field, value, minimum, maximum, minimumInclusive) {
      if (value === null || value === undefined) {
        errors[field] = 'Dieses Feld ist erforderlich.';
        return;
      }
      const belowMinimum = minimumInclusive ? value < minimum : value <= minimum;
      if (typeof value !== 'number' || !Number.isFinite(value) || belowMinimum || value > maximum) {
        errors[field] = minimumInclusive
          ? `Gib einen Wert von ${zahl(minimum)} bis ${zahl(maximum)} ein.`
          : `Gib einen Wert größer als ${zahl(minimum)} und höchstens ${zahl(maximum)} ein.`;
      }
    }

    function optionalNonNegative(field, value) {
      if (
        value !== null &&
        value !== undefined &&
        (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
      ) {
        errors[field] = 'Gib einen Wert von mindestens 0 ein.';
      }
    }

    function enumValue(field, value, options) {
      if (!options.includes(value)) errors[field] = 'Wähle eine gültige Option.';
    }

    function booleanValue(field, value) {
      if (typeof value !== 'boolean') errors[field] = 'Wähle Ja oder Nein.';
    }

    enumValue('scenario', input.scenario, SCENARIOS);
    enumValue('thermalBoundary', input.thermalBoundary, THERMAL_BOUNDARIES);
    enumValue('entryMode', input.entryMode, ENTRY_MODES);
    enumValue('currentGlassType', input.currentGlassType, GLASS_TYPES);
    enumValue('newGlassType', input.newGlassType, GLASS_TYPES);
    enumValue('heatingSystem', input.heatingSystem, HEATING_SYSTEMS);
    enumValue('wallSide', input.wallSide, WALL_SIDES);
    enumValue('isfp', input.isfp, ISFP_ANSWERS);
    for (const field of [
      'beforeStart',
      'buildingAge5',
      'expertInvolved',
    ]) {
      enumValue(field, input[field], POLICY_ANSWERS);
    }
    for (const field of [
      'hasNewFrames',
      'assessSubsidy',
    ]) {
      booleanValue(field, input[field]);
    }

    range('netAreaM2', input.netAreaM2, 0, 10000, false);
    range('reservePercent', input.reservePercent, 0, 50, true);

    if (input.scenario === 'glazing') {
      range('currentUValue', input.currentUValue, 0, 10, false);
      range('newGlassUValue', input.newGlassUValue, 0, 10, false);
    } else {
      range('lambdaWmk', input.lambdaWmk, 0.01, 0.2, true);
      if (input.entryMode === 'thickness') {
        range('thicknessMm', input.thicknessMm, 0, 1000, false);
      } else {
        range('targetRd', input.targetRd, 0, 20, false);
      }
      if (input.currentUValue !== null && input.currentUValue !== undefined) {
        range('currentUValue', input.currentUValue, 0, 10, false);
      }
    }

    range('degreeDays', input.degreeDays, 0, 10000, false);
    if (input.heatingSystem === 'heatPump') {
      range('heatPumpScop', input.heatPumpScop, 0.5, 10, true);
    } else {
      range(
        'heatingEfficiencyPercent',
        input.heatingEfficiencyPercent,
        0,
        100,
        false,
      );
    }
    optionalNonNegative('energyPrice', input.energyPrice);
    optionalNonNegative('materialPricePerM2', input.materialPricePerM2);
    optionalNonNegative('laborCost', input.laborCost);
    optionalNonNegative('otherCost', input.otherCost);

    return Object.freeze(errors);
  }

  function validateInput(source) {
    return validateNormalized(normalizeInput(source));
  }

  function premiumRuleKey(input) {
    if (input.scenario === 'facade') return input.wallSide === 'inside' ? 'facadeInside' : 'facadeOutside';
    if (input.scenario === 'glazing') return input.hasNewFrames ? 'glazingNewFrames' : 'glazing';
    return input.scenario;
  }

  /*
   * Indikative BEG-Förderung für Einzelmaßnahmen an der Gebäudehülle (BAFA), Richtlinie vom 17.08.2026:
   * 15 % der förderfähigen Ausgaben, Höchstgrenze 30.000 € je (erster) Wohneinheit; mit iSFP 60.000 € und
   * zusätzlich 5 Prozentpunkte auf den Teil oberhalb von 30.000 € (Mindestinvestition 30.000 €).
   * Der Rechner geht von einer Wohneinheit aus und prüft nur die technischen Mindestwerte, die er kennt.
   * Keine Förderzusage. Abgezogen wird der Zuschuss nur, wenn alle Antworten „Ja“ sind.
   */
  function calculateSubsidy(input, componentNewUValue, grossInvestment, reasonCodes) {
    if (!input.assessSubsidy) return { status: 'notAssessed', amount: null, maximum: null };
    const key = premiumRuleKey(input);
    const rule = PREMIUM_RULES[key];

    const fail = (reason) => { reasonCodes.push(reason); return { status: 'ineligible', amount: 0, maximum: null }; };
    if (input.beforeStart === 'no') return fail('started_before_application');
    if (input.buildingAge5 === 'no') return fail('building_too_recent');
    if (input.expertInvolved === 'no') return fail('no_expert');

    let status = 'likelyEligible';
    if (key === 'cavity') {
      if (input.lambdaWmk > rule.lambdaMax) return fail('lambda_above_maximum');
      reasonCodes.push('cavity_review');
    } else if (componentNewUValue === null) {
      reasonCodes.push('tma_needs_u');
      status = 'needsReview';
    } else if (componentNewUValue > rule.uMax + 1e-9) {
      return fail(key.startsWith('glazing') ? 'glass_performance_above_maximum' : 'insulation_performance_below_minimum');
    } else if (key.startsWith('glazing')) {
      // Die BEG-Grenze gilt für Uw (ganzes Fenster); der Rechner kennt nur Ug. Ein Uw unter dem Ug ist praktisch
      // ausgeschlossen, deshalb scheidet ein zu hoher Ug aus. Ein ausreichender Ug beweist den Uw aber nicht.
      reasonCodes.push('glass_uw_check');
      status = 'needsReview';
    }

    const open = [input.beforeStart, input.buildingAge5, input.expertInvolved];
    if (open.includes('unknown')) {
      reasonCodes.push('policy_answer_unknown');
      status = 'needsReview';
    }
    if (input.isfp === 'unknown') reasonCodes.push('isfp_unknown');

    const withIsfp = input.isfp === 'yes';
    const cap = withIsfp ? BEG.hoechstgrenzeMitIsfp : BEG.hoechstgrenzeErsteWohneinheit;
    const subsidyFor = (cost) => {
      const counted = Math.min(cost, cap);
      const bonusBase = withIsfp && counted >= BEG.isfpMindestinvestition
        ? counted - BEG.hoechstgrenzeErsteWohneinheit
        : 0;
      return counted * BEG.foerdersatz + Math.max(0, bonusBase) * BEG.isfpBonus;
    };
    const maximum = subsidyFor(cap);

    if (grossInvestment === null) {
      reasonCodes.push('premium_needs_invoice');
      return { status, amount: null, maximum };
    }
    if (grossInvestment < BEG.mindestinvestition) return fail('invoice_below_minimum');
    return { status, amount: subsidyFor(grossInvestment), maximum };
  }

  function calculate(source) {
    const input = normalizeInput(source);
    const errors = validateNormalized(input);
    if (Object.keys(errors).length > 0) {
      throw new InsulationGlassValidationError(errors);
    }

    const reasonCodes = [];
    const purchaseAreaM2 = input.netAreaM2 * (1 + input.reservePercent / 100);
    const isGlazing = input.scenario === 'glazing';
    const addedRd = isGlazing
      ? null
      : input.entryMode === 'thickness'
        ? input.thicknessMm / 1000 / input.lambdaWmk
        : input.targetRd;
    const thicknessMm = isGlazing
      ? null
      : input.entryMode === 'thickness'
        ? input.thicknessMm
        : input.targetRd * input.lambdaWmk * 1000;

    const currentUValue = input.currentUValue;
    let newUValue = null;
    if (isGlazing) {
      newUValue = input.newGlassUValue;
    } else if (input.thermalBoundary === 'outsideAir') {
      if (currentUValue === null) {
        reasonCodes.push('missing_current_u');
      } else {
        newUValue = 1 / (1 / currentUValue + addedRd);
      }
    } else if (input.thermalBoundary === 'groundOrCrawlspace') {
      reasonCodes.push('unsupported_ground_boundary');
    } else {
      reasonCodes.push('unsupported_thermal_boundary');
    }

    let heatSavingKWh = null;
    if (currentUValue !== null && newUValue !== null) {
      const deltaU = Math.max(0, currentUValue - newUValue);
      heatSavingKWh = (input.netAreaM2 * deltaU * input.degreeDays * 24) / 1000;
      if (deltaU === 0) reasonCodes.push('no_thermal_improvement');
    }
    const heatSavingLowKWh =
      heatSavingKWh === null ? null : heatSavingKWh * 0.8;
    const heatSavingHighKWh =
      heatSavingKWh === null ? null : heatSavingKWh * 1.2;

    let deliveredEnergySaved = null;
    let deliveredEnergyUnit = null;
    if (heatSavingKWh !== null) {
      if (input.heatingSystem === 'gasBoiler') {
        // Erdgas wird in Deutschland in kWh abgerechnet (m³ × Brennwert × Zustandszahl).
        deliveredEnergySaved = heatSavingKWh / (input.heatingEfficiencyPercent / 100);
        deliveredEnergyUnit = 'kWh';
      } else if (input.heatingSystem === 'oilBoiler') {
        deliveredEnergySaved =
          heatSavingKWh /
          (SOURCE_DATA.oilEnergyContentKwhPerLiter *
            (input.heatingEfficiencyPercent / 100));
        deliveredEnergyUnit = 'Liter';
      } else if (input.heatingSystem === 'heatPump') {
        deliveredEnergySaved = heatSavingKWh / input.heatPumpScop;
        deliveredEnergyUnit = 'kWh';
      } else {
        deliveredEnergySaved =
          heatSavingKWh / (input.heatingEfficiencyPercent / 100);
        deliveredEnergyUnit = 'kWh';
      }
    }
    const deliveredEnergyLow =
      deliveredEnergySaved === null ? null : deliveredEnergySaved * 0.8;
    const deliveredEnergyHigh =
      deliveredEnergySaved === null ? null : deliveredEnergySaved * 1.2;
    const annualSavingEuro =
      deliveredEnergySaved === null
        ? null
        : deliveredEnergySaved * input.energyPrice;
    const annualSavingLowEuro =
      annualSavingEuro === null ? null : annualSavingEuro * 0.8;
    const annualSavingHighEuro =
      annualSavingEuro === null ? null : annualSavingEuro * 1.2;

    const materialCost =
      input.materialPricePerM2 === null
        ? null
        : purchaseAreaM2 * input.materialPricePerM2;
    const hasCostInput =
      input.materialPricePerM2 !== null ||
      input.laborCost !== null ||
      input.otherCost !== null;
    const grossInvestment = hasCostInput
      ? (materialCost || 0) + (input.laborCost || 0) + (input.otherCost || 0)
      : null;

    // Für die Förderprüfung zählt der U-Wert des Bauteils selbst, unabhängig von der Randbedingung.
    const componentNewUValue = isGlazing
      ? input.newGlassUValue
      : currentUValue === null
        ? null
        : 1 / (1 / currentUValue + addedRd);
    const subsidy = calculateSubsidy(input, componentNewUValue, grossInvestment, reasonCodes);
    const netInvestment =
      grossInvestment === null
        ? null
        : subsidy.amount !== null && subsidy.status !== 'needsReview'
          ? Math.max(0, grossInvestment - subsidy.amount)
          : subsidy.status === 'notAssessed'
            ? grossInvestment
            : null;
    const paybackYears =
      netInvestment === null || annualSavingEuro === null || annualSavingEuro <= 0
        ? null
        : netInvestment / annualSavingEuro;

    return {
      modelVersion: MODEL_VERSION,
      policyVersion: ISDE_VERSION,
      scenario: input.scenario,
      purchaseAreaM2,
      addedRd,
      thicknessMm,
      currentUValue,
      newUValue,
      componentNewUValue,
      heatSavingKWh,
      heatSavingLowKWh,
      heatSavingHighKWh,
      deliveredEnergySaved,
      deliveredEnergyLow,
      deliveredEnergyHigh,
      deliveredEnergyUnit,
      annualSavingEuro,
      annualSavingLowEuro,
      annualSavingHighEuro,
      materialCost,
      grossInvestment,
      indicativeSubsidy: subsidy.amount,
      subsidyMaximum: subsidy.maximum,
      netInvestment,
      paybackYears,
      subsidyStatus: subsidy.status,
      reasonCodes: Object.freeze(reasonCodes),
    };
  }

  return Object.freeze({
    MODEL_VERSION,
    ISDE_VERSION,
    SOURCE_DATA,
    MATERIAL_PRESETS,
    GLASS_PRESETS,
    PREMIUM_RULES,
    parseDutchNumber,
    validateInput,
    calculate,
  });
});

(function (root, factory) {
  'use strict';

  const data = (root && root.KlusVlaanderen)
    || (typeof require === 'function' ? require('./vlaanderen-data.js') : null);
  const api = factory(data);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.InsulationGlassCalculator = api;
  }
})(typeof globalThis === 'object' ? globalThis : null, function (vlaanderen) {
  'use strict';

  if (!vlaanderen) throw new Error('KlusVlaanderen (vlaanderen-data.js) moet vóór insulation-glass-calculator.js geladen zijn.');
  const MVP = vlaanderen.MIJN_VERBOUWPREMIE;
  const ENERGIE = vlaanderen.ENERGIE;

  // Bouwfysica (Rd, U, transmissie) is ongewijzigd ten opzichte van de Nederlandse versie;
  // de premiecheck volgt de Vlaamse Mijn VerbouwPremie.
  const MODEL_VERSION = 'IGX-BE-2026-11-07';
  const ISDE_VERSION = `MVP-${vlaanderen.VERSIE}`;
  const LAST_VERIFIED_DATE = vlaanderen.GECONTROLEERD;

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
    return value;
  }

  const SOURCE_DATA = deepFreeze({
    lastVerifiedDate: LAST_VERIFIED_DATE,
    premiumBaseUrl: vlaanderen.bron('mvpWijzigingen').url,
    defaultGasPriceEuroPerKwh: ENERGIE.gasprijsPerKwh.waarde,
    defaultOilPriceEuroPerLiter: ENERGIE.stookolieprijsPerLiter.waarde,
    oilEnergyContentKwhPerLiter: ENERGIE.stookolieKwhPerLiter.waarde,
    defaultElectricityPriceEuroPerKwh: ENERGIE.afnameprijsPerKwh.waarde,
    defaultDegreeDays: 2800,
  });

  // Instelbare materiaalvoorbeelden, geen gegarandeerde productprestaties.
  // De bestaande IDs blijven geldig voor opgeslagen invoer en de keuzevelden.
  const MATERIAL_PRESETS = deepFreeze([
    { id: 'naturoll-032', label: 'Glaswolplaat/rol — voorbeeld λ 0,032', lambdaWmk: 0.032 },
    { id: 'supafil', label: 'Inblaasglaswol — voorbeeld λ 0,034', lambdaWmk: 0.034 },
    { id: 'rocksono-base-next', label: 'Steenwol — voorbeeld λ 0,037', lambdaWmk: 0.037 },
    { id: 'eurowall', label: 'PIR — voorbeeld λ 0,022', lambdaWmk: 0.022 },
    { id: 'thermoflex', label: 'Houtvezel — voorbeeld λ 0,036', lambdaWmk: 0.036 },
    { id: 'isovlas-pl', label: 'Vlas — voorbeeld λ 0,038', lambdaWmk: 0.038 },
    { id: 'isocell-evolution', label: 'Cellulose — voorbeeld λ 0,037', lambdaWmk: 0.037 },
    { id: 'kooltherm-k12d', label: 'Resol — voorbeeld λ 0,021', lambdaWmk: 0.021 },
  ]);

  // Representatieve Ug-waarden; de werkelijke productwaarde (CE-markering) blijft leidend.
  const GLASS_PRESETS = deepFreeze([
    { id: 'single', label: 'Enkel glas', ugValue: 5.8 },
    { id: 'oldDouble', label: 'Gewoon dubbel glas', ugValue: 2.9 },
    { id: 'hr', label: 'Ouder hoogrendementsglas', ugValue: 1.8 },
    { id: 'hrPlus', label: 'Hoogrendementsglas Ug 1,5', ugValue: 1.5 },
    { id: 'hrPlusPlus', label: 'Hoogrendementsglas Ug 1,0', ugValue: 1.0 },
    { id: 'triple', label: 'Driedubbel glas', ugValue: 0.6 },
    { id: 'vacuum', label: 'Vacuümglas', ugValue: 0.7 },
  ]);

  // Mijn VerbouwPremie per maatregel; bedragen en voorwaarden komen uit vlaanderen-data.js.
  const PREMIUM_RULES = deepFreeze({
    roof: MVP.isolatie.dak,
    floor: MVP.isolatie.vloer,
    cavity: MVP.isolatie.spouwmuur,
    facadeOutside: MVP.isolatie.buitenmuurBuitenkant,
    facadeInside: MVP.isolatie.buitenmuurBinnenkant,
    glazing: MVP.isolatie.glas,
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
  const INCOME_CATEGORIES = deepFreeze(['1', '2', '3', '4', 'unknown']);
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
    degreeDays: 2800,
    heatingSystem: 'gasBoiler',
    heatingEfficiencyPercent: 90,
    heatPumpScop: 4,
    energyPrice: SOURCE_DATA.defaultGasPriceEuroPerKwh,
    assessSubsidy: false,
    subsidyAreaM2: null,
    wallSide: 'outside',
    incomeCategory: 'unknown',
    ownerOccupant: 'unknown',
    connectedBefore2006: 'unknown',
    installedByContractor: 'unknown',
    ventilationOk: 'unknown',
    invoiceExclVat: null,
  });

  class InsulationGlassValidationError extends Error {
    constructor(errors) {
      super(`Ongeldige invoer: ${Object.keys(errors).join(', ')}`);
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

    function range(field, value, minimum, maximum, minimumInclusive) {
      if (value === null || value === undefined) {
        errors[field] = 'Dit veld is verplicht.';
        return;
      }
      const belowMinimum = minimumInclusive ? value < minimum : value <= minimum;
      if (typeof value !== 'number' || !Number.isFinite(value) || belowMinimum || value > maximum) {
        errors[field] = minimumInclusive
          ? `Voer een eindige waarde van ${minimum} tot en met ${maximum} in.`
          : `Voer een eindige waarde groter dan ${minimum} en maximaal ${maximum} in.`;
      }
    }

    function optionalNonNegative(field, value) {
      if (
        value !== null &&
        value !== undefined &&
        (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
      ) {
        errors[field] = 'Voer een eindige waarde van minimaal 0 in.';
      }
    }

    function enumValue(field, value, options) {
      if (!options.includes(value)) errors[field] = 'Kies een geldige optie.';
    }

    function booleanValue(field, value) {
      if (typeof value !== 'boolean') errors[field] = 'Kies ja of nee.';
    }

    enumValue('scenario', input.scenario, SCENARIOS);
    enumValue('thermalBoundary', input.thermalBoundary, THERMAL_BOUNDARIES);
    enumValue('entryMode', input.entryMode, ENTRY_MODES);
    enumValue('currentGlassType', input.currentGlassType, GLASS_TYPES);
    enumValue('newGlassType', input.newGlassType, GLASS_TYPES);
    enumValue('heatingSystem', input.heatingSystem, HEATING_SYSTEMS);
    enumValue('wallSide', input.wallSide, WALL_SIDES);
    enumValue('incomeCategory', String(input.incomeCategory), INCOME_CATEGORIES);
    for (const field of [
      'ownerOccupant',
      'connectedBefore2006',
      'installedByContractor',
      'ventilationOk',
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
    optionalNonNegative('invoiceExclVat', input.invoiceExclVat);
    if (input.assessSubsidy && input.scenario === 'glazing' && !input.hasNewFrames) {
      range('subsidyAreaM2', input.subsidyAreaM2, 0, 10000, false);
      if (input.subsidyAreaM2 > input.netAreaM2) errors.subsidyAreaM2 = 'Het premieoppervlak mag niet groter zijn dan het netto glasoppervlak.';
    }

    return Object.freeze(errors);
  }

  function validateInput(source) {
    return validateNormalized(normalizeInput(source));
  }

  function premiumRuleKey(input) {
    if (input.scenario === 'facade') return input.wallSide === 'inside' ? 'facadeInside' : 'facadeOutside';
    return input.scenario;
  }

  /*
   * Indicatieve Mijn VerbouwPremie voor eigenaar-bewoners (aanvragen vanaf 1 maart 2026).
   * Categorie 1 en 2 krijgen geen premie meer voor isolatie en glas; categorie 3 en 4 een
   * percentage van de factuur excl. btw met een maximum. Geen beslissing over je premie.
   */
  function calculateSubsidy(input, addedRd, grossInvestment, reasonCodes) {
    if (!input.assessSubsidy) return { status: 'notAssessed', amount: null, maximum: null };
    const key = premiumRuleKey(input);
    const rule = PREMIUM_RULES[key];
    const category = String(input.incomeCategory);

    const fail = (reason) => { reasonCodes.push(reason); return { status: 'ineligible', amount: 0, maximum: null }; };
    if (input.ownerOccupant === 'no') return fail('not_owner_occupant');
    if (category === '1' || category === '2') return fail('category_without_insulation_premium');
    if (input.connectedBefore2006 === 'no') return fail('building_too_recent');
    if (input.installedByContractor === 'no') return fail('not_installed_by_contractor');

    if (key === 'glazing') {
      if (input.newGlassUValue > rule.maximumUg) return fail('glass_performance_above_maximum');
      if (input.hasNewFrames && input.ventilationOk === 'no') return fail('ventilation_condition_not_met');
    } else if (key === 'cavity') {
      if (input.lambdaWmk > rule.maximumLambda) return fail('lambda_above_maximum');
      const thickness = input.entryMode === 'thickness' ? input.thicknessMm : input.targetRd * input.lambdaWmk * 1000;
      if (thickness < rule.minimumSpouwMm) return fail('cavity_too_narrow');
    } else if (addedRd !== null && addedRd < rule.minimumRd) {
      return fail('insulation_performance_below_minimum');
    }

    let status = 'likelyEligible';
    if (category === 'unknown') {
      reasonCodes.push('income_category_unknown');
      status = 'needsReview';
    }
    const open = [input.ownerOccupant, input.connectedBefore2006, input.installedByContractor];
    if (key === 'glazing' && input.hasNewFrames) open.push(input.ventilationOk);
    if (open.includes('unknown')) {
      reasonCodes.push('policy_answer_unknown');
      status = 'needsReview';
    }
    if (key === 'cavity') reasonCodes.push('cavity_sts_review');

    if (category === 'unknown') return { status, amount: null, maximum: rule.maximum[4] };
    const maximum = rule.maximum[category];
    const percentage = MVP.percentage[category];

    const invoice = input.invoiceExclVat !== null && input.invoiceExclVat !== undefined
      ? input.invoiceExclVat
      : null;
    if (invoice === null) {
      reasonCodes.push('premium_needs_invoice');
      return { status, amount: null, maximum };
    }
    if (invoice < MVP.minimumFactuurExclBtw) return fail('invoice_below_minimum');
    if (key === 'glazing' && !input.hasNewFrames) {
      return { status, amount: Math.min(maximum, input.subsidyAreaM2 * rule.forfaitEnkelGlasPerM2), maximum };
    }
    return { status, amount: Math.min(maximum, percentage * Math.min(invoice, rule.maxFactuurExclBtw)), maximum };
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
        // Aardgas staat in België in kWh op de factuur.
        deliveredEnergySaved = heatSavingKWh / (input.heatingEfficiencyPercent / 100);
        deliveredEnergyUnit = 'kWh';
      } else if (input.heatingSystem === 'oilBoiler') {
        deliveredEnergySaved =
          heatSavingKWh /
          (SOURCE_DATA.oilEnergyContentKwhPerLiter *
            (input.heatingEfficiencyPercent / 100));
        deliveredEnergyUnit = 'liter';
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

    const subsidy = calculateSubsidy(input, addedRd, grossInvestment, reasonCodes);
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

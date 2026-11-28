(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.InsulationGlassCalculator = api;
  }
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  const MODEL_VERSION = 'IGX-2026-09-06';
  const ISDE_VERSION = 'ISDE-2026-09-06';
  const LAST_VERIFIED_DATE = '2026-09-06';

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
    return value;
  }

  const SOURCE_DATA = deepFreeze({
    lastVerifiedDate: LAST_VERIFIED_DATE,
    rvoInsulationUrl:
      'https://www.rvo.nl/subsidies-financiering/isde/woningeigenaren/isolatiemaatregelen',
    iploBblUrl:
      'https://iplo.nl/regelgeving/regels-voor-activiteiten/technische-bouwactiviteit/verbouw/energiezuinigheid/',
    cbsTariffsUrl: 'https://www.cbs.nl/nl-nl/cijfers/detail/85592NED',
    cbsGasUrl: 'https://www.cbs.nl/nl-nl/cijfers/detail/85666NED',
    knmiDegreeDaysUrl:
      'https://www.knmi.nl/over-het-knmi/nieuws/warmtegebruik-in-steden-lager-dan-in-buitengebied',
    glassRepresentativeUrl:
      'https://www.stolkerglas.nl/wp-content/uploads/HR-classificatie-en-U-waardes-Isolatieglas-en-triple-glas.pdf',
    gasEnergyContentKwhPerM3: 35.17 / 3.6,
    defaultGasPriceEuroPerM3: 1.3545,
    defaultElectricityPriceEuroPerKwh: 0.25555,
    defaultDegreeDays: 2800,
  });

  const MATERIAL_PRESETS = deepFreeze([
    {
      id: 'naturoll-032',
      label: 'Glaswolplaat/rol — Knauf Naturoll 032 voorbeeld',
      lambdaWmk: 0.032,
      sourceUrl: 'https://knauf.com/nl-NL/p/product/naturoll-032-22945_4051',
    },
    {
      id: 'supafil',
      label: 'Inblaasglaswol — Knauf Supafil voorbeeld',
      lambdaWmk: 0.034,
      sourceUrl:
        'https://knauf.com/nl-NL/p/product/supafil-cavity-wall-21522_4051',
    },
    {
      id: 'rocksono-base-next',
      label: 'Steenwol — ROCKWOOL Rocksono Base Next voorbeeld',
      lambdaWmk: 0.037,
      sourceUrl: 'https://www.rockwool.com/nl/producten/rocksono-base-next/',
    },
    {
      id: 'eurowall',
      label: 'PIR — Recticel Eurowall voorbeeld',
      lambdaWmk: 0.022,
      sourceUrl: 'https://www.recticelinsulation.com/nl/product/eurowall',
    },
    {
      id: 'thermoflex',
      label: 'Houtvezel — GUTEX Thermoflex voorbeeld',
      lambdaWmk: 0.036,
      sourceUrl:
        'https://www.gutex.nl/producten-systemen/isolatiematerialen/gutex-thermoflex~p113',
    },
    {
      id: 'isovlas-pl',
      label: 'Vlas — Isovlas PL voorbeeld',
      lambdaWmk: 0.038,
      sourceUrl: 'https://www.isovlas.nl/isovlas-pl-bouwisolatie/',
    },
    {
      id: 'isocell-evolution',
      label: 'Cellulose — ISOCELL Evolution λD',
      lambdaWmk: 0.037,
      sourceUrl:
        'https://www.isocell.com/de-de/produkte/produkt/zellulose-evolution',
    },
    {
      id: 'kooltherm-k12d',
      label: 'Resol — Kingspan Kooltherm K12(D) voorbeeld',
      lambdaWmk: 0.021,
      sourceUrl:
        'https://www.kingspan.com/content/dam/kingspan/ki/products/general/kice/kingspan-kooltherm-k12-hsb-compact-brochure-nl-nl.pdf',
    },
  ]);

  const GLASS_PRESETS = deepFreeze([
    { id: 'single', label: 'Enkelglas', ugValue: 5.8 },
    { id: 'oldDouble', label: 'Oud dubbelglas', ugValue: 2.9 },
    { id: 'hr', label: 'HR-glas', ugValue: 1.8 },
    { id: 'hrPlus', label: 'HR+-glas', ugValue: 1.5 },
    { id: 'hrPlusPlus', label: 'HR++-glas', ugValue: 1.1 },
    { id: 'triple', label: 'Triple glas', ugValue: 0.6 },
    { id: 'vacuum', label: 'Vacuümglas', ugValue: 0.7 },
  ]);

  const ISDE_RULES = deepFreeze([
    {
      id: 'roof',
      scenario: 'roof',
      minimumAreaM2: 20,
      maximumAreaM2: 200,
      minimumAddedRd: 3.5,
      baseRatePerM2: 16.25,
      biobasedBonusPerM2: 5,
    },
    {
      id: 'floor',
      scenario: 'floor',
      minimumAreaM2: 20,
      maximumAreaM2: 130,
      minimumAddedRd: 3.5,
      baseRatePerM2: 5.5,
      biobasedBonusPerM2: 2,
    },
    {
      id: 'cavity',
      scenario: 'cavity',
      minimumAreaM2: 10,
      maximumAreaM2: 170,
      minimumAddedRd: 1.1,
      baseRatePerM2: 5.25,
      biobasedBonusPerM2: 1.5,
    },
    {
      id: 'facade',
      scenario: 'facade',
      minimumAreaM2: 10,
      maximumAreaM2: 170,
      minimumAddedRd: 3.5,
      baseRatePerM2: 20.25,
      biobasedBonusPerM2: 6,
    },
    {
      id: 'hr-plus-plus',
      scenario: 'glazing',
      glassType: 'hrPlusPlus',
      hasNewFrames: null,
      minimumAreaM2: 3,
      maximumAreaM2: 45,
      maximumGlassUg: 1.2,
      baseRatePerM2: 25,
      biobasedBonusPerM2: 0,
    },
    {
      id: 'triple-new-frames',
      scenario: 'glazing',
      glassType: 'triple',
      hasNewFrames: true,
      minimumAreaM2: 3,
      maximumAreaM2: 45,
      maximumGlassUg: 0.7,
      baseRatePerM2: 111,
      biobasedBonusPerM2: 0,
    },
    {
      id: 'triple-existing-frames',
      scenario: 'glazing',
      glassType: 'triple',
      hasNewFrames: false,
      minimumAreaM2: 3,
      maximumAreaM2: 45,
      maximumGlassUg: 0.7,
      baseRatePerM2: 25,
      biobasedBonusPerM2: 0,
    },
    {
      id: 'vacuum-new-frames',
      scenario: 'glazing',
      glassType: 'vacuum',
      hasNewFrames: true,
      minimumAreaM2: 3,
      maximumAreaM2: 45,
      maximumGlassUg: 0.7,
      baseRatePerM2: 111,
      biobasedBonusPerM2: 0,
    },
    {
      id: 'vacuum-existing-frames',
      scenario: 'glazing',
      glassType: 'vacuum',
      hasNewFrames: false,
      minimumAreaM2: 3,
      maximumAreaM2: 45,
      maximumGlassUg: 0.7,
      baseRatePerM2: 25,
      biobasedBonusPerM2: 0,
    },
  ]);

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
    'heatPump',
    'directElectric',
  ]);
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
    energyPrice: 1.3545,
    assessSubsidy: false,
    subsidyAreaM2: null,
    ownerOccupant: 'unknown',
    existingHome: 'unknown',
    executionIn2026: 'unknown',
    existingReplacementSurface: 'unknown',
    installedByCompany: 'unknown',
    productEvidence: 'unknown',
    within24Months: 'unknown',
    regularNationalRoute: 'unknown',
    exteriorFacade: 'unknown',
    monument: 'no',
    snnRoute: 'no',
    priorSubsidy: 'no',
    ufFoam: 'no',
    biobasedBonusEligible: false,
    secondMeasureConfirmed: false,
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
    for (const field of [
      'ownerOccupant',
      'existingHome',
      'executionIn2026',
      'existingReplacementSurface',
      'installedByCompany',
      'productEvidence',
      'within24Months',
      'regularNationalRoute',
      'exteriorFacade',
      'monument',
      'snnRoute',
      'priorSubsidy',
      'ufFoam',
    ]) {
      enumValue(field, input[field], POLICY_ANSWERS);
    }
    for (const field of [
      'hasNewFrames',
      'assessSubsidy',
      'biobasedBonusEligible',
      'secondMeasureConfirmed',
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
    if (input.assessSubsidy) {
      range('subsidyAreaM2', input.subsidyAreaM2, 0, 10000, false);
    }

    return Object.freeze(errors);
  }

  function validateInput(source) {
    return validateNormalized(normalizeInput(source));
  }

  function matchingIsdeRule(input) {
    if (input.scenario !== 'glazing') {
      return ISDE_RULES.find((rule) => rule.scenario === input.scenario) || null;
    }
    return (
      ISDE_RULES.find(
        (rule) =>
          rule.scenario === 'glazing' &&
          rule.glassType === input.newGlassType &&
          (rule.hasNewFrames === null || rule.hasNewFrames === input.hasNewFrames),
      ) || null
    );
  }

  function calculateSubsidy(input, addedRd, reasonCodes) {
    if (!input.assessSubsidy) return { status: 'notAssessed', amount: null };

    const hardPolicyFailures = [
      [input.ownerOccupant === 'no', 'not_owner_occupant'],
      [input.existingHome === 'no', 'not_existing_home'],
      [input.existingReplacementSurface === 'no', 'not_existing_surface'],
      [input.installedByCompany === 'no', 'not_installed_by_company'],
      [input.productEvidence === 'no', 'missing_product_evidence'],
      [input.within24Months === 'no', 'outside_application_term'],
      [
        input.scenario === 'facade' && input.exteriorFacade === 'no',
        'not_exterior_facade',
      ],
    ];
    for (const [failed, reason] of hardPolicyFailures) {
      if (failed) {
        reasonCodes.push(reason);
        return { status: 'ineligible', amount: 0 };
      }
    }

    if (input.executionIn2026 !== 'yes') {
      reasonCodes.push('execution_year_needs_review');
      return { status: 'needsReview', amount: null };
    }
    if (input.regularNationalRoute !== 'yes') {
      reasonCodes.push('non_regular_isde_route');
      return { status: 'needsReview', amount: null };
    }

    const specialRoutes = [
      [input.snnRoute, 'snn_route_review'],
      [input.monument, 'monument_review'],
      [input.priorSubsidy, 'prior_subsidy_review'],
      [input.ufFoam, 'uf_foam_transition_review'],
    ];
    for (const [answer, reason] of specialRoutes) {
      if (answer !== 'no') {
        reasonCodes.push(reason);
        return { status: 'needsReview', amount: null };
      }
    }

    const rule = matchingIsdeRule(input);
    if (!rule) {
      reasonCodes.push('unsupported_subsidy_scenario');
      if (input.scenario === 'glazing' && input.newGlassType === 'custom') {
        return { status: 'needsReview', amount: null };
      }
      return { status: 'ineligible', amount: 0 };
    }
    const subsidyArea = input.subsidyAreaM2;
    if (subsidyArea < rule.minimumAreaM2) {
      reasonCodes.push('subsidy_area_below_minimum');
      return { status: 'ineligible', amount: 0 };
    }
    if (rule.minimumAddedRd !== undefined && addedRd < rule.minimumAddedRd) {
      reasonCodes.push('insulation_performance_below_minimum');
      return { status: 'ineligible', amount: 0 };
    }
    if (
      rule.maximumGlassUg !== undefined &&
      input.newGlassUValue > rule.maximumGlassUg
    ) {
      reasonCodes.push('glass_performance_above_maximum');
      return { status: 'ineligible', amount: 0 };
    }

    let status = 'likelyEligible';
    const ordinaryAnswers = [
      input.ownerOccupant,
      input.existingHome,
      input.existingReplacementSurface,
      input.installedByCompany,
      input.productEvidence,
      input.within24Months,
      ...(input.scenario === 'facade' ? [input.exteriorFacade] : []),
    ];
    if (ordinaryAnswers.includes('unknown')) {
      status = 'needsReview';
      reasonCodes.push('policy_answer_unknown');
    }

    const eligibleArea = Math.min(subsidyArea, rule.maximumAreaM2);
    if (subsidyArea > rule.maximumAreaM2) {
      status = 'needsReview';
      reasonCodes.push('subsidy_area_capped');
    }
    const base = eligibleArea * rule.baseRatePerM2;
    const multiplier = input.secondMeasureConfirmed ? 2 : 1;
    const bonus = input.biobasedBonusEligible
      ? eligibleArea * rule.biobasedBonusPerM2
      : 0;
    return { status, amount: base * multiplier + bonus };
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
        deliveredEnergySaved =
          heatSavingKWh /
          (SOURCE_DATA.gasEnergyContentKwhPerM3 *
            (input.heatingEfficiencyPercent / 100));
        deliveredEnergyUnit = 'm3';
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

    const subsidy = calculateSubsidy(input, addedRd, reasonCodes);
    const netInvestment =
      grossInvestment === null
        ? null
        : subsidy.amount !== null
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
    parseDutchNumber,
    validateInput,
    calculate,
  });
});

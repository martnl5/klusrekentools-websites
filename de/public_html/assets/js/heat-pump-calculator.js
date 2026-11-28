(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HeatPumpCalculator = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  /*
   * Wärmepumpenmodell für Deutschland. Gleiche Rechenlogik wie die übrigen Länderversionen
   * (Wärmebedarf → Raumheizung/Warmwasser → JAZ/COP → Stromverbrauch). Der heutige Brennstoff wird
   * in deutschen Abrechnungseinheiten eingegeben: Erdgas in kWh (wie auf der Gasrechnung) oder Heizöl in Litern.
   */
  const MODEL_VERSION = 'HEATPUMP-DE-2026-11-07';
  const FUELS = Object.freeze({
    gas: Object.freeze({ id: 'gas', label: 'Erdgas', unit: 'kWh', kwhPerUnit: 1 }),
    oil: Object.freeze({ id: 'oil', label: 'Heizöl', unit: 'Liter', kwhPerUnit: 10 })
  });

  class HeatPumpValidationError extends Error {
    constructor(errors) {
      super('Ungültige Eingabe für den Wärmepumpenrechner.');
      this.name = 'HeatPumpValidationError';
      this.errors = errors;
    }
  }

  function parseDutchNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value !== 'string') return null;
    const normalized = value.trim().replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)
      ? Number(normalized)
      : null;
  }

  function fuelFor(input) {
    const fuel = FUELS[input.fuelType];
    if (!fuel) return null;
    return Number.isFinite(input.fuelKwhPerUnit) && input.fuelKwhPerUnit > 0
      ? { ...fuel, kwhPerUnit: input.fuelKwhPerUnit }
      : fuel;
  }

  function validateInput(input) {
    const errors = {};
    const positive = [
      'floorAreaSquareMeters',
      'fallbackHeatDemandKwhPerSquareMeter',
      'fullLoadHours',
      'spaceHeatingScop',
    ];
    if (input.allElectric) positive.push('hotWaterCop');
    for (const key of positive) {
      if (!Number.isFinite(input[key]) || input[key] <= 0) errors[key] = 'Verwende einen Wert größer als 0.';
    }
    const percentages = ['hotWaterSharePercentage', 'boilerEfficiencyPercentage'];
    if (!input.allElectric) percentages.push('hybridSpaceHeatingSharePercentage');
    for (const key of percentages) {
      if (!Number.isFinite(input[key]) || input[key] < 0 || input[key] > 100 || (key === 'boilerEfficiencyPercentage' && input[key] === 0)) {
        errors[key] = 'Verwende einen Prozentwert innerhalb der zulässigen Grenzen.';
      }
    }
    for (const key of ['electricityPricePerKwh', 'fuelPricePerUnit']) {
      if (!Number.isFinite(input[key]) || input[key] < 0) errors[key] = 'Verwende einen Wert von 0 oder höher.';
    }
    if (!fuelFor(input)) errors.fuelType = 'Wähle Erdgas oder Heizöl.';
    if (input.annualFuelUse !== null && input.annualFuelUse !== undefined && (!Number.isFinite(input.annualFuelUse) || input.annualFuelUse < 0)) {
      errors.annualFuelUse = 'Verwende einen Wert von 0 oder höher.';
    }
    if (typeof input.allElectric !== 'boolean') errors.allElectric = 'Wähle hybrid oder vollelektrisch.';
    return errors;
  }

  function calculate(input) {
    const errors = validateInput(input);
    if (Object.keys(errors).length) throw new HeatPumpValidationError(errors);

    const fuel = fuelFor(input);
    const boilerEfficiency = input.boilerEfficiencyPercentage / 100;
    const usedFuelInput = input.annualFuelUse !== null
      && input.annualFuelUse !== undefined
      && input.annualFuelUse >= 0;
    const sourceHeatDemandKwh = usedFuelInput
      ? input.annualFuelUse * fuel.kwhPerUnit * boilerEfficiency
      : input.floorAreaSquareMeters * input.fallbackHeatDemandKwhPerSquareMeter;
    const hotWaterKwh = sourceHeatDemandKwh * input.hotWaterSharePercentage / 100;
    const spaceHeatingKwh = sourceHeatDemandKwh - hotWaterKwh;
    const baselineFuel = usedFuelInput
      ? input.annualFuelUse
      : sourceHeatDemandKwh / (fuel.kwhPerUnit * boilerEfficiency);
    const electrifiedSpace = spaceHeatingKwh * (input.allElectric ? 1 : input.hybridSpaceHeatingSharePercentage / 100);
    const electrifiedHotWater = input.allElectric ? hotWaterKwh : 0;
    const electricityUseKwh = electrifiedSpace / input.spaceHeatingScop
      + (input.allElectric ? electrifiedHotWater / input.hotWaterCop : 0);
    const remainingUsefulHeat = sourceHeatDemandKwh - electrifiedSpace - electrifiedHotWater;
    const remainingFuel = remainingUsefulHeat <= 0
      ? 0
      : remainingUsefulHeat / (fuel.kwhPerUnit * boilerEfficiency);
    const fuelSaved = Math.max(0, baselineFuel - remainingFuel);
    const currentEnergyCost = baselineFuel * input.fuelPricePerUnit;
    const futureEnergyCost = remainingFuel * input.fuelPricePerUnit + electricityUseKwh * input.electricityPricePerKwh;
    const requiredThermalPowerKw = spaceHeatingKwh / input.fullLoadHours;

    return {
      fuel,
      usedFuelInput,
      sourceHeatDemandKwh,
      spaceHeatingKwh,
      hotWaterKwh,
      requiredThermalPowerKw,
      powerLowKw: requiredThermalPowerKw * 0.8,
      powerHighKw: requiredThermalPowerKw * 1.2,
      electricityUseKwh,
      baselineFuel,
      remainingFuel,
      fuelSaved,
      currentEnergyCost,
      futureEnergyCost,
      yearlyCostDifference: currentEnergyCost - futureEnergyCost,
    };
  }

  /*
   * Indikative BEG-Heizungsförderung (KfW-Programm 458) für eine Wärmepumpe in einem Einfamilienhaus
   * bzw. der ersten Wohneinheit, nach der Förderrichtlinie BEG EM vom 17. Juli 2026.
   * foerderTabel kommt aus KlusLanddaten.FOERDERUNG.heizung. Keine Förderzusage; die Voraussetzungen
   * (Antrag vor Vorhabenbeginn, technische Mindestanforderungen, BzA) prüft der Rechner nicht.
   * Rückgabe: { status, amount, maximum, rate, eligibleCost, cap, notes }.
   *   status: 'unknown' | 'notEligible' | 'indicative'
   */
  function periodValue(list, isoDate) {
    return list.find((entry) => isoDate >= entry.van && isoDate <= entry.tot) || null;
  }

  function estimateSubsidy({ foerderTabel, ownerOccupied = 'unknown', climateBonus = false, incomeBand = 'unknown', hasChild = false, eligibleCost = null, applicationDate = '2026-11-07', hybrid = false }) {
    if (!foerderTabel) return { status: 'unknown', amount: null };
    if (eligibleCost !== null && eligibleCost !== undefined && (!Number.isFinite(eligibleCost) || eligibleCost < 0)) {
      throw new HeatPumpValidationError({ subsidyCost: 'Verwende einen gültigen Betrag von 0 oder höher.' });
    }
    const notes = [];
    const capEntry = periodValue(foerderTabel.hoechstgrenzeErsteWohneinheit, applicationDate);
    if (!capEntry) return { status: 'unknown', amount: null, notes: ['period'] };
    const cap = capEntry.euro;
    let rate = foerderTabel.grundfoerderung;
    const selbstnutzend = ownerOccupied === 'yes';
    if (ownerOccupied === 'unknown') notes.push('owner_unknown');
    // Klima-Bonus nur, wenn danach keine fossile oder gasbetriebene Heizung mehr versorgt (Nr. 8.4.4) – bei einer
    // Gas-Hybridheizung also nicht.
    if (selbstnutzend && climateBonus && hybrid) notes.push('hybrid_no_climate');
    if (selbstnutzend && climateBonus && !hybrid) {
      const bonus = periodValue(foerderTabel.klimabonus, applicationDate);
      if (bonus) rate += bonus.satz;
    }
    // Einkommens-Bonus: zu versteuerndes Haushaltsjahreseinkommen in 10.000-€-Stufen; ein Kind unter 18 senkt
    // das anzusetzende Einkommen einmalig um 10.000 € (= eine Stufe).
    const bandUpper = { le30: 30000, le40: 40000, le50: 50000, le60: 60000, gt60: Infinity }[incomeBand];
    let effectiveUpper = null;
    if (selbstnutzend && bandUpper !== undefined) {
      effectiveUpper = bandUpper - (hasChild ? foerderTabel.kinderAbzugZve : 0);
      const step = foerderTabel.einkommensbonus.find((entry) => effectiveUpper <= entry.bisZve);
      if (step) rate += step.satz;
    } else if (selbstnutzend) {
      notes.push('income_unknown');
    }
    const maxRate = selbstnutzend && effectiveUpper !== null && effectiveUpper <= foerderTabel.niedrigesEinkommenBisZve
      ? foerderTabel.hoechstsatzNiedrigesEinkommen
      : foerderTabel.hoechstsatz;
    rate = Math.min(rate, maxRate);
    const maximum = cap * rate;
    if (eligibleCost === null || eligibleCost === undefined) {
      return { status: 'indicative', amount: null, maximum, rate, cap, notes };
    }
    const counted = Math.min(eligibleCost, cap);
    return { status: 'indicative', amount: counted * rate, maximum, rate, cap, eligibleCost: counted, notes };
  }

  return Object.freeze({
    MODEL_VERSION,
    FUELS,
    HeatPumpValidationError,
    parseDutchNumber,
    validateInput,
    calculate,
    estimateSubsidy,
  });
});

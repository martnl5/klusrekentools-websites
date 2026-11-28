(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HeatPumpCalculator = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  /*
   * Warmtepompmodel voor Vlaanderen. Dezelfde rekenlogica als de Nederlandse versie
   * (warmtevraag → ruimteverwarming/tapwater → SCOP/COP → verbruik), maar de huidige brandstof
   * wordt in Belgische eenheden ingevoerd: aardgas in kWh (zoals op je factuur) of stookolie in liter.
   */
  const MODEL_VERSION = 'HEATPUMP-BE-2026-11-07';
  const FUELS = Object.freeze({
    gas: Object.freeze({ id: 'gas', label: 'Aardgas', unit: 'kWh', kwhPerUnit: 1 }),
    oil: Object.freeze({ id: 'oil', label: 'Stookolie', unit: 'liter', kwhPerUnit: 10 })
  });

  class HeatPumpValidationError extends Error {
    constructor(errors) {
      super('Ongeldige invoer voor de warmtepompcalculator.');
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
      if (!Number.isFinite(input[key]) || input[key] <= 0) errors[key] = 'Gebruik een waarde groter dan 0.';
    }
    const percentages = ['hotWaterSharePercentage', 'boilerEfficiencyPercentage'];
    if (!input.allElectric) percentages.push('hybridSpaceHeatingSharePercentage');
    for (const key of percentages) {
      if (!Number.isFinite(input[key]) || input[key] < 0 || input[key] > 100 || (key === 'boilerEfficiencyPercentage' && input[key] === 0)) {
        errors[key] = 'Gebruik een percentage binnen de toegestane grens.';
      }
    }
    for (const key of ['electricityPricePerKwh', 'fuelPricePerUnit']) {
      if (!Number.isFinite(input[key]) || input[key] < 0) errors[key] = 'Gebruik een waarde van 0 of hoger.';
    }
    if (!fuelFor(input)) errors.fuelType = 'Kies aardgas of stookolie.';
    if (input.annualFuelUse !== null && input.annualFuelUse !== undefined && (!Number.isFinite(input.annualFuelUse) || input.annualFuelUse < 0)) {
      errors.annualFuelUse = 'Gebruik een waarde van 0 of hoger.';
    }
    if (typeof input.allElectric !== 'boolean') errors.allElectric = 'Kies hybride of volledig elektrisch.';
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
   * Indicatieve Mijn VerbouwPremie voor eigenaar-bewoners (aanvragen vanaf 1 maart 2026).
   * premieTabel komt uit KlusVlaanderen.MIJN_VERBOUWPREMIE.warmtepomp.
   * Geeft { status, amount, maximum, share } terug; status: 'unknown' | 'notEligible' | 'indicative'.
   */
  function estimatePremium({ premieTabel, typeKey, category, invoiceExclVat = null, increase = false, increaseReason = 'electricReplacement', fuelType = 'gas' }) {
    if (!premieTabel || !premieTabel.bedragen[typeKey]) return { status: 'unknown', amount: null };
    if (![1, 2, 3, 4].includes(category)) return { status: 'unknown', amount: null };
    if (typeKey === 'hybride' && fuelType !== 'gas') {
      return { status: 'notEligible', amount: 0, reason: 'De premie voor een hybride warmtepomp geldt alleen in combinatie met een gascondensatieketel.' };
    }
    const base = premieTabel.bedragen[typeKey][category];
    const canIncrease = category >= 3 && increase
      && (increaseReason === 'electricReplacement' || (increaseReason === 'noGasArea' && typeKey !== 'hybride'));
    const maximum = base * (canIncrease ? 1.5 : 1);
    const share = premieTabel.maximumAandeelFactuur[category];
    if (invoiceExclVat !== null && invoiceExclVat !== undefined) {
      if (!Number.isFinite(invoiceExclVat) || invoiceExclVat < 0) {
        throw new HeatPumpValidationError({ premiumInvoice: 'Gebruik een geldig factuurbedrag van 0 of hoger.' });
      }
      if (invoiceExclVat < 1000) return { status: 'notEligible', amount: 0, reason: 'De factuur moet minstens 1.000 euro excl. btw bedragen.' };
      return { status: 'indicative', amount: Math.min(maximum, invoiceExclVat * share), maximum, share };
    }
    return { status: 'indicative', amount: null, maximum, share };
  }

  return Object.freeze({
    MODEL_VERSION,
    FUELS,
    HeatPumpValidationError,
    parseDutchNumber,
    validateInput,
    calculate,
    estimatePremium,
  });
});

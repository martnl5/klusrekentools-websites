(() => {
  'use strict';

  const engine = globalThis.HeatPumpCalculator;
  const form = document.getElementById('heatPumpForm');
  if (!engine || !form) return;

  const byId = (id) => document.getElementById(id);
  const formatNumber = (value, decimals = 0) => new Intl.NumberFormat('nl-BE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  const formatEuro = (value) => new Intl.NumberFormat('nl-BE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  const number = (id, optional = false) => {
    const raw = byId(id).value.trim();
    if (raw === '' && optional) return null;
    const value = engine.parseDutchNumber(raw);
    if (value === null) throw new engine.HeatPumpValidationError({ [id]: 'Vul een geldig getal in met een komma of punt.' });
    return value;
  };

  function premiumText(premium) {
    if (premium.status === 'unknown') return 'Kies je inkomenscategorie';
    if (premium.status === 'notEligible') return premium.reason;
    const share = `${formatNumber(premium.share * 100)}% van de factuur excl. btw`;
    return premium.amount === null
      ? `Tot ${formatEuro(premium.maximum)} (en hoogstens ${share})`
      : `${formatEuro(premium.amount)} (maximum ${formatEuro(premium.maximum)}, hoogstens ${share})`;
  }

  function renderResult(result, premium, input) {
    const unit = result.fuel.unit === 'liter' ? 'liter' : 'kWh';
    const formatRate = (value) => '€ ' + formatNumber(value, 2);
    const rows = [
      ['Vermogensbandbreedte', `${formatNumber(result.powerLowKw, 1)}–${formatNumber(result.powerHighKw, 1)} kW`],
      ['Verschil gebruikskosten per jaar', formatEuro(result.yearlyCostDifference)],
      ['Huidige variabele gebruikskosten', formatEuro(result.currentEnergyCost)],
      ['Nieuwe variabele gebruikskosten', formatEuro(result.futureEnergyCost)],
      ['Warmtevraag bron', result.usedFuelInput ? `Berekend uit verbruik ${result.fuel.label.toLowerCase()}` : 'Geschat uit vloeroppervlak en bouwperiode'],
      ['Nuttige warmte per jaar', `${formatNumber(result.sourceHeatDemandKwh)} kWh`],
      ['Elektriciteitsverbruik warmtepomp', `${formatNumber(result.electricityUseKwh)} kWh/jaar`],
      [`Minder ${result.fuel.label.toLowerCase()}`, `${formatNumber(result.fuelSaved)} ${unit}/jaar`],
      [`Resterend verbruik ${result.fuel.label.toLowerCase()}`, `${formatNumber(result.remainingFuel)} ${unit}/jaar`],
      ['Indicatieve Mijn VerbouwPremie', premiumText(premium)],
      ['Gebruikte energieprijzen', formatRate(input.electricityPricePerKwh) + '/kWh stroom · ' + formatRate(input.fuelPricePerUnit) + '/' + unit],
    ];
    const list = byId('heatPumpResult');
    list.replaceChildren();
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      list.append(term, description);
    }
  }

  function readInput() {
    const period = byId('buildingPeriod');
    const emission = byId('emissionSystem');
    const tariffs = globalThis.KlusEnergyRules && globalThis.KlusEnergyRules.WARMTEPOMP_TARIEVEN;
    const fuelType = byId('fuelType').value;
    const allElectric = form.elements.heatPumpType.value === 'allElectric';
    return {
      floorAreaSquareMeters: number('floorArea'),
      fuelType,
      fuelKwhPerUnit: fuelType === 'oil' && tariffs ? tariffs.stookolieKwhPerLiter : null,
      annualFuelUse: number('fuelUse', true),
      fallbackHeatDemandKwhPerSquareMeter: Number(period.selectedOptions[0].dataset.fallback),
      hotWaterSharePercentage: number('hotWaterShare'),
      boilerEfficiencyPercentage: number('boilerEfficiency'),
      fullLoadHours: number('fullLoadHours'),
      spaceHeatingScop: Number(emission.selectedOptions[0].dataset.scop),
      hotWaterCop: allElectric ? number('hotWaterCop') : null,
      hybridSpaceHeatingSharePercentage: allElectric ? null : number('hybridShare'),
      allElectric,
      electricityPricePerKwh: number('electricityPrice'),
      fuelPricePerUnit: number('fuelPrice'),
    };
  }

  function readPremium(input) {
    const data = globalThis.KlusVlaanderen;
    const category = Number(byId('incomeCategory').value) || null;
    const invoice = number('premiumInvoice', true);
    return engine.estimatePremium({
      premieTabel: data && data.MIJN_VERBOUWPREMIE.warmtepomp,
      typeKey: input.allElectric ? byId('allElectricType').value : 'hybride',
      category,
      invoiceExclVat: invoice,
      increase: byId('premiumIncrease').checked,
      increaseReason: byId('premiumIncreaseReason')?.value || 'electricReplacement',
      fuelType: input.fuelType,
    });
  }

  // Alleen de eerste geslaagde gebruikersberekening melden aan de bestaande analytics.
  const INPUT_SETTLE_MS = 900;
  let userCalculated = false;
  let calculateReported = false;
  let settleTimer = null;
  let latest = { input: null, result: null };

  function announce() {
    userCalculated = true;
    const { result } = latest;
    if (result && !calculateReported) {
      calculateReported = true;
      window.dispatchEvent(new CustomEvent('klusrekentools:calculator-action', { detail: { action: 'calculate' } }));
    }
  }

  function publish(source, input, result) {
    latest = { input, result };
    if (source === 'init' && !userCalculated) return;
    clearTimeout(settleTimer);
    if (source === 'input') settleTimer = setTimeout(announce, INPUT_SETTLE_MS);
    else announce();
  }

  function calculate(source = 'init') {
    const error = byId('heatPumpError');
    try {
      const input = readInput();
      const result = engine.calculate(input);
      error.textContent = '';
      renderResult(result, readPremium(input), input);
      publish(source, input, result);
    } catch (caught) {
      byId('heatPumpResult').replaceChildren();
      error.textContent = caught instanceof engine.HeatPumpValidationError
        ? 'Controleer de ingevulde getallen; alle verplichte waarden moeten geldig zijn.'
        : 'De berekening kon niet worden uitgevoerd.';
      publish(source, null, null);
    }
  }

  function updateHybridField() {
    const hybrid = form.elements.heatPumpType.value === 'hybrid';
    byId('hybridShareField').hidden = !hybrid;
    byId('allElectricTypeField').hidden = hybrid;
  }

  // Eenheid en standaardprijs volgen de gekozen brandstof (aardgas in kWh, stookolie in liter).
  function updateFuel(applyDefault) {
    const tariffs = globalThis.KlusEnergyRules && globalThis.KlusEnergyRules.WARMTEPOMP_TARIEVEN;
    const oil = byId('fuelType').value === 'oil';
    byId('fuelUseLabel').textContent = oil ? 'Jaarlijks verbruik stookolie' : 'Jaarlijks aardgasverbruik';
    byId('fuelUseUnit').textContent = oil ? 'liter' : 'kWh';
    byId('fuelPriceLabel').textContent = oil ? 'Prijs stookolie' : 'Aardgasprijs (variabel)';
    byId('fuelPriceUnit').textContent = oil ? '€/liter' : '€/kWh';
    if (applyDefault && tariffs) {
      byId('fuelPrice').value = String(oil ? tariffs.stookolieprijsPerLiter : tariffs.gasprijsPerKwh).replace('.', ',');
      byId('fuelUse').value = oil ? '1700' : '17000';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    calculate('submit');
  });
  form.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'fuelType') updateFuel(true);
    updateHybridField();
    calculate('change');
  });
  form.addEventListener('input', (event) => {
    if (event.target.matches('input')) calculate('input');
  });

  // Standaardtarieven uit de centrale configuratie; door de browser herstelde of ingevulde waarden blijven staan.
  function applyDefaultTariffs() {
    const rules = globalThis.KlusEnergyRules;
    const tariffs = rules && rules.WARMTEPOMP_TARIEVEN;
    if (!tariffs) return;
    const apply = (id, value) => {
      const field = byId(id);
      if (!field || field.value !== field.defaultValue) return;
      const text = String(value).replace('.', ',');
      field.defaultValue = text;
      field.value = text;
    };
    apply('electricityPrice', tariffs.stroomprijsPerKwh);
    apply('fuelPrice', byId('fuelType').value === 'oil' ? tariffs.stookolieprijsPerLiter : tariffs.gasprijsPerKwh);
  }

  updateFuel(false);
  applyDefaultTariffs();
  updateHybridField();
  calculate('init');
})();

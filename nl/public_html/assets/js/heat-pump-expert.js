(() => {
  'use strict';

  const engine = globalThis.HeatPumpCalculator;
  const form = document.getElementById('heatPumpForm');
  if (!engine || !form) return;

  const byId = (id) => document.getElementById(id);
  const formatNumber = (value, decimals = 0) => new Intl.NumberFormat('nl-NL', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  const formatEuro = (value) => new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  const number = (id, optional = false) => {
    const raw = byId(id).value.trim();
    return raw === '' && optional ? null : engine.parseDutchNumber(raw);
  };

  function renderResult(result, input) {
    const formatRate = (value) => '€ ' + formatNumber(value, 2);
    const rows = [
      ['Vermogensbandbreedte', `${formatNumber(result.powerLowKw, 1)}–${formatNumber(result.powerHighKw, 1)} kW`],
      ['Verschil gebruikskosten per jaar', formatEuro(result.yearlyCostDifference)],
      ['Huidige variabele gebruikskosten', formatEuro(result.currentEnergyCost)],
      ['Nieuwe variabele gebruikskosten', formatEuro(result.futureEnergyCost)],
      ['Warmtevraag bron', result.usedGasInput ? 'Berekend uit gasverbruik' : 'Geschat uit vloeroppervlak en bouwperiode'],
      ['Nuttige warmte per jaar', `${formatNumber(result.sourceHeatDemandKwh)} kWh`],
      ['Elektriciteitsverbruik warmtepomp', `${formatNumber(result.electricityUseKwh)} kWh/jaar`],
      ['Mogelijke gasbesparing', `${formatNumber(result.gasSavedCubicMeters)} m³/jaar`],
      ['Resterend gasverbruik', `${formatNumber(result.remainingGasCubicMeters)} m³/jaar`],
      ['Gebruikte energieprijzen', formatRate(input.electricityPricePerKwh) + '/kWh stroom · ' + formatRate(input.gasPricePerCubicMeter) + '/' + 'm³'],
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
    return {
      floorAreaSquareMeters: number('floorArea'),
      annualGasUseCubicMeters: number('gasUse', true),
      fallbackHeatDemandKwhPerSquareMeter: Number(period.selectedOptions[0].dataset.fallback),
      hotWaterSharePercentage: number('hotWaterShare'),
      boilerEfficiencyPercentage: number('boilerEfficiency'),
      fullLoadHours: number('fullLoadHours'),
      spaceHeatingScop: Number(emission.selectedOptions[0].dataset.scop),
      hotWaterCop: number('hotWaterCop'),
      hybridSpaceHeatingSharePercentage: number('hybridShare'),
      allElectric: form.elements.heatPumpType.value === 'allElectric',
      electricityPricePerKwh: number('electricityPrice'),
      gasPricePerCubicMeter: number('gasPrice'),
    };
  }

  // Uitkomstmelding voor de leadmodule en analytics. Leest alleen; verandert geen rekenwaarden.
  const CALCULATOR_ID = 'warmtepomp';
  const INPUT_SETTLE_MS = 900;
  // Alleen voor de tekst van de vervolgstap: minder dan 10% lagere variabele kosten noemen we
  // twijfelachtig, omdat investering, onderhoud en vaste kosten niet in deze berekening zitten.
  const FAVOURABLE_MIN_SHARE = 0.10;
  let userCalculated = false;
  let calculateReported = false;
  let settleTimer = null;
  let latest = { input: null, result: null };

  const optionLabel = (select) => select.selectedOptions[0].textContent.replace(/\s*\([^)]*\)\s*$/, '').trim();

  function projectData(input, result) {
    return {
      systeemType: input.allElectric ? 'Volledig elektrisch' : 'Hybride',
      afgiftesysteem: optionLabel(byId('emissionSystem')),
      bouwperiode: optionLabel(byId('buildingPeriod')),
      vloeroppervlakM2: input.floorAreaSquareMeters,
      gasverbruikM3: result.usedGasInput ? input.annualGasUseCubicMeters : null,
      warmtevraagKwh: Math.round(result.sourceHeatDemandKwh),
      vermogenKw: { min: Math.round(result.powerLowKw * 10) / 10, max: Math.round(result.powerHighKw * 10) / 10 },
    };
  }

  function announce() {
    userCalculated = true;
    const { input, result } = latest;
    if (result && !calculateReported) {
      calculateReported = true;
      window.dispatchEvent(new CustomEvent('klusrekentools:calculator-action', { detail: { action: 'calculate' } }));
    }
    // Na iedere geldige eigen berekening een vervolgstap; de tekst volgt de uitkomst, de uitkomst niet de tekst.
    const favourable = Boolean(result)
      && result.currentEnergyCost > 0
      && result.yearlyCostDifference >= result.currentEnergyCost * FAVOURABLE_MIN_SHARE;
    const leads = result
      ? [{ leadType: CALCULATOR_ID, variant: favourable ? 'gunstig' : 'neutraal', project: projectData(input, result) }]
      : [];
    window.dispatchEvent(new CustomEvent('klusrekentools:calculator-result', {
      detail: { calculatorId: CALCULATOR_ID, leads, preferredLeadType: CALCULATOR_ID },
    }));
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
    document.dispatchEvent(new CustomEvent('plan-ready',{detail:{input,result}}));
      error.textContent = '';
      renderResult(result, input);
      publish(source, input, result);
    } catch (caught) {
      error.textContent = caught instanceof engine.HeatPumpValidationError
        ? 'Controleer de ingevulde getallen; alle verplichte waarden moeten geldig zijn.'
        : 'De berekening kon niet worden uitgevoerd.';
      publish(source, null, null);
    }
  }

  function updateHybridField() {
    const hybrid = form.elements.heatPumpType.value === 'hybrid';
    byId('hybridShareField').hidden = !hybrid;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    calculate('submit');
  });
  form.addEventListener('change', () => {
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
    apply('gasPrice', tariffs.gasprijsPerM3);
  }

  applyDefaultTariffs();
  updateHybridField();
  calculate('init');
})();

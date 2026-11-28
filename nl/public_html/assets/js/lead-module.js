(function attachLeadModule(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.KlusLead = api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function leadModuleFactory() {
  'use strict';

  /*
   * Generieke leadmodule voor commerciële calculators.
   *
   * Scheiding: calculators rekenen en melden hun uitkomst met het neutrale event
   * `klusrekentools:calculator-result`. Deze module leest die melding alleen en heeft
   * nooit invloed op de rekenuitkomst.
   *
   * BESTEMMING
   * Zolang hieronder geen echte, expliciet bedoelde ontvanger staat, blijft de module in
   * interessemodus: de knop is zichtbaar, een klik wordt (alleen met analytics-toestemming)
   * geteld en er worden geen persoonsgegevens gevraagd, verstuurd of opgeslagen.
   * Formuliermodus werkt pas als mode, endpoint, ontvanger, privacyverklaring en
   * versie van de toestemmingstekst allemaal echt bestaan.
   */
  const DESTINATION = Object.freeze({
    mode: 'interest',
    endpoint: null,
    recipientName: null,
    recipientPrivacyUrl: null,
    consentVersion: null
  });

  const TIMEFRAMES = Object.freeze([
    Object.freeze({ value: 'zo-snel-mogelijk', label: 'Zo snel mogelijk' }),
    Object.freeze({ value: 'binnen-3-maanden', label: 'Binnen 3 maanden' }),
    Object.freeze({ value: 'binnen-12-maanden', label: 'Binnen een jaar' }),
    Object.freeze({ value: 'orienterend', label: 'Ik oriënteer me nog' })
  ]);

  const numberFormatters = new Map();
  function formatNumber(value, decimals = 0) {
    const key = String(decimals);
    if (!numberFormatters.has(key)) {
      numberFormatters.set(key, new Intl.NumberFormat('nl-NL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
    }
    return numberFormatters.get(key).format(value);
  }

  const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  const isText = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 120;

  // Veldtypen: bepalen welke waarde geldig is en hoe die op het scherm verschijnt.
  const FIELD_TYPES = Object.freeze({
    text: { valid: isText, display: (value) => value.trim() },
    number: { valid: isFiniteNumber, display: (value, field) => `${formatNumber(value, field.decimals || 0)}${field.unit ? ` ${field.unit}` : ''}` },
    range: {
      valid: (value) => value && isFiniteNumber(value.min) && isFiniteNumber(value.max) && value.min <= value.max,
      display: (value, field) => `${formatNumber(value.min, field.decimals || 0)}–${formatNumber(value.max, field.decimals || 0)}${field.unit ? ` ${field.unit}` : ''}`
    }
  });

  // 'gunstig' gebruikt de standaardtekst van het leadtype; 'neutraal' een tekst zonder voordeelclaim.
  const VARIANTS = Object.freeze(['gunstig', 'neutraal']);

  const SHARED_COPY = Object.freeze({
    button: 'Bekijk offerte-opties',
    // Interessemodus: vóór de klik eerlijk melden dat aanvragen nog niet kunnen; de knop drukt alleen interesse uit.
    interestNotice: 'We onderzoeken of we hier hulp van een installateur kunnen aanbieden. Offerte-aanvragen zijn nog niet mogelijk.',
    interestButton: 'Ik heb interesse',
    interestStatus: 'Bedankt voor je interesse. Offerte-aanvragen zijn nog niet mogelijk.',
    interestBody: 'Er is niets verstuurd en we hebben geen gegevens van je opgeslagen. Als je analytische cookies toestaat, tellen we alleen hoe vaak deze knop wordt gebruikt. Zo weten we of deze service nuttig is.',
    summaryIntro: 'Handig om mee te nemen naar een installateur:'
  });

  // Per leadtype: tekst en de projectgegevens die relevant zijn voor een aanvraag.
  // Alleen velden die hier staan kunnen ooit worden meegestuurd (dataminimalisatie).
  const LEAD_TYPES = Object.freeze({
    warmtepomp: Object.freeze({
      label: 'Warmtepomp',
      title: 'Wil je weten wat een warmtepomp in jouw woning werkelijk kost?',
      text: 'Ontvang vrijblijvend een prijsindicatie of offerte die aansluit op je berekening.',
      variants: Object.freeze({
        neutraal: Object.freeze({
          title: 'Wil je jouw situatie door een installateur laten beoordelen?',
          text: 'Deze berekening laat geen duidelijk lagere energiekosten zien. Een installateur kan je woning en afgiftesysteem beoordelen, bijvoorbeeld met een warmteverliesberekening.',
          button: 'Bekijk de mogelijkheden',
          interestStatus: 'Bedankt voor je interesse. Aanvragen voor een beoordeling door een installateur zijn nog niet mogelijk.'
        })
      }),
      fields: Object.freeze([
        { key: 'systeemType', label: 'Gekozen systeem', type: 'text' },
        { key: 'afgiftesysteem', label: 'Afgiftesysteem', type: 'text' },
        { key: 'bouwperiode', label: 'Bouwperiode of isolatieniveau', type: 'text' },
        { key: 'vloeroppervlakM2', label: 'Verwarmd vloeroppervlak', type: 'number', unit: 'm²' },
        { key: 'gasverbruikM3', label: 'Gasverbruik', type: 'number', unit: 'm³ per jaar' },
        { key: 'warmtevraagKwh', label: 'Berekende warmtevraag', type: 'number', unit: 'kWh per jaar' },
        { key: 'vermogenKw', label: 'Indicatief vermogen', type: 'range', unit: 'kW', decimals: 1 }
      ])
    }),
    zonnepanelen: Object.freeze({
      label: 'Extra zonnepanelen',
      title: 'Wil je weten wat deze optie bij jouw woning daadwerkelijk kost?',
      text: 'Vraag vrijblijvend een offerte aan op basis van je berekening.',
      fields: Object.freeze([
        { key: 'bestaandePanelen', label: 'Bestaande panelen', type: 'number', unit: 'stuks' },
        { key: 'bestaandVermogenKwp', label: 'Bestaand vermogen', type: 'number', unit: 'kWp', decimals: 2 },
        { key: 'extraPanelen', label: 'Extra panelen', type: 'number', unit: 'stuks' },
        { key: 'extraVermogenKwp', label: 'Extra vermogen', type: 'number', unit: 'kWp', decimals: 2 },
        { key: 'dakrichtingExtra', label: 'Dakrichting extra panelen', type: 'text' },
        { key: 'hellingshoek', label: 'Hellingshoek dak', type: 'number', unit: '°' },
        { key: 'jaarverbruikKwh', label: 'Jaarverbruik', type: 'number', unit: 'kWh' }
      ])
    }),
    thuisbatterij: Object.freeze({
      label: 'Thuisbatterij',
      title: 'Wil je weten wat deze optie bij jouw woning daadwerkelijk kost?',
      text: 'Vraag vrijblijvend een offerte aan op basis van je berekening.',
      fields: Object.freeze([
        { key: 'batterijCapaciteitKwh', label: 'Batterijcapaciteit', type: 'number', unit: 'kWh', decimals: 1 },
        { key: 'bestaandVermogenKwp', label: 'Vermogen zonnepanelen', type: 'number', unit: 'kWp', decimals: 2 },
        { key: 'jaaropwekKwh', label: 'Berekende jaaropwek', type: 'number', unit: 'kWh' },
        { key: 'terugleveringKwh', label: 'Teruglevering zonder batterij', type: 'number', unit: 'kWh per jaar' },
        { key: 'jaarverbruikKwh', label: 'Jaarverbruik', type: 'number', unit: 'kWh' }
      ])
    }),
    // Klaar voor later; nog niet op de isolatiecalculator aangesloten.
    isolatie: Object.freeze({
      label: 'Isolatie',
      title: 'Wil je weten wat deze isolatie bij jouw woning werkelijk kost?',
      text: 'Ontvang vrijblijvend een prijsindicatie of offerte die aansluit op je berekening.',
      fields: Object.freeze([
        { key: 'onderdeel', label: 'Onderdeel', type: 'text' },
        { key: 'oppervlakM2', label: 'Oppervlak', type: 'number', unit: 'm²', decimals: 1 },
        { key: 'doelRd', label: 'Gewenste Rd-waarde', type: 'number', unit: 'm²K/W', decimals: 1 }
      ])
    })
  });

  const CALCULATOR_IDS = new Set(['warmtepomp', 'zonnepanelen', 'thuisbatterij', 'isolatie']);

  function isLeadType(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEAD_TYPES, value);
  }

  function copyFor(leadType, variant) {
    const config = LEAD_TYPES[leadType];
    const override = variant && config.variants && config.variants[variant] ? config.variants[variant] : {};
    return {
      title: override.title || config.title,
      text: override.text || config.text,
      button: override.button || SHARED_COPY.button,
      interestStatus: override.interestStatus || SHARED_COPY.interestStatus,
      // Interessemodus: alleen de toelichtende varianttekst (geen belofte van een offerte), plus de vaste melding.
      interestText: override.text || '',
      interestNotice: SHARED_COPY.interestNotice,
      interestButton: SHARED_COPY.interestButton
    };
  }

  function isSameOriginPath(value) {
    return typeof value === 'string' && /^\/(?!\/)[A-Za-z0-9/_.-]{1,200}$/.test(value);
  }

  // Formuliermodus alleen bij een volledige, echte configuratie; anders altijd interessemodus.
  function resolveDestination(destination = DESTINATION) {
    const complete = destination
      && destination.mode === 'form'
      && isSameOriginPath(destination.endpoint)
      && isText(destination.recipientName)
      && typeof destination.recipientPrivacyUrl === 'string' && /^https:\/\//.test(destination.recipientPrivacyUrl)
      && isText(destination.consentVersion);
    if (!complete) return Object.freeze({ mode: 'interest' });
    return Object.freeze({
      mode: 'form',
      endpoint: destination.endpoint,
      recipientName: destination.recipientName.trim(),
      recipientPrivacyUrl: destination.recipientPrivacyUrl,
      consentVersion: destination.consentVersion.trim()
    });
  }

  // Neemt alleen de voor dit leadtype geconfigureerde, geldige projectvelden over.
  function pickProjectData(leadType, project) {
    if (!isLeadType(leadType) || !project || typeof project !== 'object') return {};
    const clean = {};
    for (const field of LEAD_TYPES[leadType].fields) {
      const value = project[field.key];
      const type = FIELD_TYPES[field.type];
      if (value !== null && value !== undefined && type && type.valid(value)) {
        clean[field.key] = field.type === 'range' ? { min: value.min, max: value.max } : (field.type === 'text' ? value.trim() : value);
      }
    }
    return clean;
  }

  function buildProjectSummary(leadType, project) {
    if (!isLeadType(leadType)) return [];
    const clean = pickProjectData(leadType, project);
    return LEAD_TYPES[leadType].fields
      .filter((field) => Object.prototype.hasOwnProperty.call(clean, field.key))
      .map((field) => ({ key: field.key, label: field.label, display: FIELD_TYPES[field.type].display(clean[field.key], field) }));
  }

  // Normaliseert de melding van een calculator naar een lijst met in aanmerking komende leadtypen.
  function normalizeResult(detail, calculatorId) {
    if (!detail || detail.calculatorId !== calculatorId || !CALCULATOR_IDS.has(calculatorId)) return null;
    const leads = Array.isArray(detail.leads) ? detail.leads : [];
    const seen = new Set();
    const eligible = [];
    for (const lead of leads) {
      if (!lead || !isLeadType(lead.leadType) || seen.has(lead.leadType)) continue;
      seen.add(lead.leadType);
      const variant = VARIANTS.includes(lead.variant) ? lead.variant : 'gunstig';
      eligible.push({ leadType: lead.leadType, variant, project: pickProjectData(lead.leadType, lead.project) });
    }
    const preferred = eligible.some((lead) => lead.leadType === detail.preferredLeadType) ? detail.preferredLeadType : (eligible[0] ? eligible[0].leadType : null);
    return { leads: eligible, preferredLeadType: preferred };
  }

  const POSTCODE = /^[1-9][0-9]{3} ?[A-Za-z]{2}$/;
  const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
  const PHONE = /^\+?[0-9 ()-]{8,20}$/;

  // Valideert een (toekomstige) aanvraag. Zonder uitdrukkelijke toestemming geen payload.
  function buildLeadPayload({ leadType, calculatorId, project, contact = {}, timeframe, consentGiven, destination }) {
    const errors = {};
    const resolved = resolveDestination(destination);
    if (resolved.mode !== 'form') errors.destination = 'Er is geen ontvanger voor aanvragen ingesteld.';
    if (!isLeadType(leadType)) errors.leadType = 'Onbekend type aanvraag.';
    if (!CALCULATOR_IDS.has(calculatorId)) errors.calculatorId = 'Onbekende calculator.';
    const name = typeof contact.name === 'string' ? contact.name.trim() : '';
    const postcode = typeof contact.postcode === 'string' ? contact.postcode.trim().toUpperCase() : '';
    const email = typeof contact.email === 'string' ? contact.email.trim() : '';
    const phone = typeof contact.phone === 'string' ? contact.phone.trim() : '';
    if (name.length < 2 || name.length > 80 || /[\r\n]/.test(name)) errors.name = 'Vul je naam in.';
    if (!POSTCODE.test(postcode)) errors.postcode = 'Vul een geldige postcode in, bijvoorbeeld 1234 AB.';
    if (email.length > 254 || !EMAIL.test(email)) errors.email = 'Vul een geldig e-mailadres in.';
    if (phone && !PHONE.test(phone)) errors.phone = 'Vul een geldig telefoonnummer in of laat dit veld leeg.';
    if (!TIMEFRAMES.some((item) => item.value === timeframe)) errors.timeframe = 'Kies wanneer je de klus wilt laten uitvoeren.';
    if (consentGiven !== true) errors.consent = 'Geef toestemming om je aanvraag door te sturen, anders versturen we niets.';
    if (Object.keys(errors).length) return { ok: false, errors };
    return {
      ok: true,
      errors: {},
      payload: {
        lead_type: leadType,
        calculator_id: calculatorId,
        project: pickProjectData(leadType, project),
        contact: { name, postcode: postcode.replace(/^(\d{4}) ?([A-Z]{2})$/, '$1 $2'), email, ...(phone ? { phone } : {}) },
        timeframe,
        consent: { given: true, version: resolved.consentVersion, recipient: resolved.recipientName }
      }
    };
  }

  // Eén event per leadtype per paginaweergave. Pas als gemarkeerd wanneer het event echt is verstuurd
  // (bijvoorbeeld pas na analytics-toestemming).
  function createFunnelTracker({ track, calculatorId }) {
    const sent = { lead_cta_view: new Set(), lead_cta_click: new Set(), lead_form_start: new Set(), lead_submit: new Set() };
    function send(eventName, leadType, variant) {
      if (!sent[eventName] || !isLeadType(leadType) || sent[eventName].has(leadType)) return false;
      const parameters = { lead_type: leadType, calculator_id: calculatorId };
      if (VARIANTS.includes(variant)) parameters.lead_variant = variant;
      let delivered = false;
      try {
        delivered = typeof track === 'function' && track(eventName, parameters) === true;
      } catch (_) {
        delivered = false;
      }
      if (delivered) sent[eventName].add(leadType);
      return delivered;
    }
    return {
      view: (leadType, variant) => send('lead_cta_view', leadType, variant),
      click: (leadType, variant) => send('lead_cta_click', leadType, variant),
      formStart: (leadType, variant) => send('lead_form_start', leadType, variant),
      submit: (leadType, variant) => send('lead_submit', leadType, variant),
      hasSent: (eventName, leadType) => Boolean(sent[eventName] && sent[eventName].has(leadType))
    };
  }

  function createElement(document, tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderSummary(document, summary) {
    const list = createElement(document, 'dl', 'lead-cta-summary');
    for (const row of summary) {
      const wrapper = createElement(document, 'div', 'lead-cta-summary-row');
      wrapper.append(createElement(document, 'dt', '', row.label), createElement(document, 'dd', '', row.display));
      list.appendChild(wrapper);
    }
    return list;
  }

  function createSlotController({ root, document, slot, destination, getAnalytics }) {
    const calculatorId = slot.dataset.leadCalculator;
    const headingLevel = slot.dataset.leadHeadingLevel === '3' ? 'h3' : 'h2';
    const uid = `lead-${calculatorId}-${Math.random().toString(36).slice(2, 8)}`;
    const funnel = createFunnelTracker({
      calculatorId,
      track: (name, parameters) => {
        const analytics = getAnalytics();
        return analytics && typeof analytics.track === 'function' ? analytics.track(name, parameters) : false;
      }
    });

    let state = { leads: [], preferredLeadType: null };
    let currentLeadType = null;
    let userChoseLeadType = false;
    let panelOpen = false;
    let isVisible = false;
    let observer = null;
    let card = null;
    let els = null;
    let choiceSignature = null;
    let panelSignature = null;
    let pendingRequest = false;

    function currentLead() {
      return state.leads.find((lead) => lead.leadType === currentLeadType) || null;
    }

    function tryView() {
      const lead = currentLead();
      if (!slot.hidden && isVisible && lead) funnel.view(lead.leadType, lead.variant);
    }

    function observe() {
      if (observer || !card) return;
      if (typeof root.IntersectionObserver !== 'function') {
        isVisible = true;
        tryView();
        return;
      }
      observer = new root.IntersectionObserver((entries) => {
        for (const entry of entries) {
          isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
          tryView();
        }
      }, { threshold: [0, 0.5, 1] });
      observer.observe(card);
    }

    function buildChoice() {
      if (state.leads.length < 2) return null;
      const group = createElement(document, 'fieldset', 'lead-cta-choice');
      group.appendChild(createElement(document, 'legend', '', 'Voor welke optie?'));
      for (const lead of state.leads) {
        const label = createElement(document, 'label', 'lead-cta-choice-option');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `${uid}-choice`;
        input.value = lead.leadType;
        input.checked = lead.leadType === currentLeadType;
        input.addEventListener('change', () => {
          if (!input.checked) return;
          currentLeadType = lead.leadType;
          userChoseLeadType = true;
          render();
          tryView();
        });
        label.append(input, createElement(document, 'span', '', LEAD_TYPES[lead.leadType].label));
        group.appendChild(label);
      }
      return group;
    }

    function buildInterestPanel(lead) {
      const status = createElement(document, 'p', 'lead-cta-status');
      status.appendChild(createElement(document, 'strong', '', copyFor(lead.leadType, lead.variant).interestStatus));
      const nodes = [status, createElement(document, 'p', '', SHARED_COPY.interestBody)];
      const summary = buildProjectSummary(lead.leadType, lead.project);
      if (summary.length) {
        nodes.push(createElement(document, 'p', 'lead-cta-summary-intro', SHARED_COPY.summaryIntro), renderSummary(document, summary));
      }
      return nodes;
    }

    function fieldWrapper(labelText, input, hintText) {
      const wrapper = createElement(document, 'div', 'lead-form-field');
      const label = createElement(document, 'label', '', labelText);
      label.htmlFor = input.id;
      wrapper.append(label, input);
      if (hintText) wrapper.appendChild(createElement(document, 'span', 'lead-form-hint', hintText));
      const error = createElement(document, 'span', 'lead-form-error');
      error.id = `${input.id}-error`;
      error.setAttribute('aria-live', 'polite');
      input.setAttribute('aria-describedby', error.id);
      wrapper.appendChild(error);
      return wrapper;
    }

    function textInput(name, type, autocomplete, required) {
      const input = document.createElement('input');
      input.id = `${uid}-${name}`;
      input.name = name;
      input.type = type;
      input.autocomplete = autocomplete;
      if (required) input.required = true;
      return input;
    }

    // Wordt alleen gebruikt als resolveDestination een volledige, echte ontvanger oplevert.
    function buildFormPanel(lead, resolved) {
      const form = createElement(document, 'form', 'lead-form');
      form.noValidate = true;
      const summary = buildProjectSummary(lead.leadType, lead.project);
      if (summary.length) {
        form.append(createElement(document, 'p', 'lead-cta-summary-intro', 'Deze gegevens uit je berekening sturen we mee:'), renderSummary(document, summary));
      }
      const name = textInput('name', 'text', 'name', true);
      const postcode = textInput('postcode', 'text', 'postal-code', true);
      const email = textInput('email', 'email', 'email', true);
      const phone = textInput('phone', 'tel', 'tel', false);
      const timeframe = document.createElement('select');
      timeframe.id = `${uid}-timeframe`;
      timeframe.name = 'timeframe';
      timeframe.appendChild(new root.Option('Kies een termijn', ''));
      TIMEFRAMES.forEach((item) => timeframe.appendChild(new root.Option(item.label, item.value)));
      const consent = document.createElement('input');
      consent.type = 'checkbox';
      consent.id = `${uid}-consent`;
      consent.name = 'consent';
      consent.checked = false;
      const consentLabel = createElement(document, 'label', 'lead-form-consent');
      consentLabel.htmlFor = consent.id;
      consentLabel.append(consent, document.createTextNode(` Ik geef toestemming dat Klusrekentools mijn contactgegevens en de projectgegevens hierboven doorstuurt naar ${resolved.recipientName}, zodat die contact met mij opneemt over een offerte. `));
      const privacy = createElement(document, 'a', '', `Privacyverklaring ${resolved.recipientName}`);
      privacy.href = resolved.recipientPrivacyUrl;
      privacy.target = '_blank';
      privacy.rel = 'noopener';
      consentLabel.appendChild(privacy);
      const consentError = createElement(document, 'span', 'lead-form-error');
      consentError.id = `${uid}-consent-error`;
      consentError.setAttribute('aria-live', 'polite');
      consent.setAttribute('aria-describedby', consentError.id);
      const submit = createElement(document, 'button', 'lead-cta-button', 'Aanvraag versturen');
      submit.type = 'submit';
      const message = createElement(document, 'p', 'lead-form-message');
      message.setAttribute('role', 'status');
      form.append(
        fieldWrapper('Naam', name),
        fieldWrapper('Postcode', postcode, 'Alleen om een uitvoerder in je regio te vinden.'),
        fieldWrapper('E-mailadres', email),
        fieldWrapper('Telefoonnummer (optioneel)', phone),
        fieldWrapper('Wanneer wil je dit laten uitvoeren?', timeframe),
        consentLabel,
        consentError,
        submit,
        message
      );

      let started = false;
      const markStart = () => {
        if (started) return;
        started = funnel.formStart(lead.leadType, lead.variant) || funnel.hasSent('lead_form_start', lead.leadType);
      };
      form.addEventListener('focusin', markStart);
      form.addEventListener('input', markStart);
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (pendingRequest) return;
        const activeLead = currentLead() || lead;
        const result = buildLeadPayload({
          leadType: activeLead.leadType,
          calculatorId,
          project: activeLead.project,
          contact: { name: name.value, postcode: postcode.value, email: email.value, phone: phone.value },
          timeframe: timeframe.value,
          consentGiven: consent.checked === true,
          destination
        });
        form.querySelectorAll('.lead-form-error').forEach((node) => { node.textContent = ''; });
        if (!result.ok) {
          const map = { name, postcode, email, phone, timeframe, consent };
          Object.entries(result.errors).forEach(([key, text]) => {
            const node = map[key] ? document.getElementById(`${map[key].id}-error`) : null;
            if (node) node.textContent = text;
          });
          message.textContent = 'Controleer de gemarkeerde velden. Er is niets verstuurd.';
          return;
        }
        pendingRequest = true;
        submit.disabled = true;
        message.textContent = 'Bezig met versturen…';
        try {
          const response = await root.fetch(resolved.endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(result.payload)
          });
          const body = await response.json().catch(() => ({}));
          if (!response.ok || body.success !== true) throw new Error('not_accepted');
          funnel.submit(activeLead.leadType, activeLead.variant);
          form.replaceChildren(createElement(document, 'p', 'lead-cta-status', `Je aanvraag is doorgestuurd naar ${resolved.recipientName}.`));
        } catch (_) {
          message.textContent = 'Versturen is niet gelukt. Er is niets opgeslagen; probeer het later opnieuw.';
          submit.disabled = false;
        } finally {
          pendingRequest = false;
        }
      });
      return [form];
    }

    // Kaart, knop en paneel blijven bestaan; alleen inhoud wordt bijgewerkt. Zo gaat een klik
    // niet verloren als een herberekening (bijvoorbeeld door blur van een invoerveld) gelijktijdig binnenkomt.
    function ensureCard() {
      if (card) return;
      card = createElement(document, 'section', 'lead-cta');
      card.setAttribute('aria-labelledby', `${uid}-title`);
      const title = createElement(document, headingLevel, 'lead-cta-title');
      title.id = `${uid}-title`;
      const button = createElement(document, 'button', 'lead-cta-button', SHARED_COPY.button);
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', `${uid}-panel`);
      button.addEventListener('click', () => {
        const lead = currentLead();
        if (!lead) return;
        funnel.click(lead.leadType, lead.variant);
        panelOpen = true;
        render();
      });
      const panel = createElement(document, 'div', 'lead-cta-panel');
      panel.id = `${uid}-panel`;
      panel.setAttribute('role', 'status');
      panel.hidden = true;
      els = {
        title,
        text: createElement(document, 'p', 'lead-cta-text'),
        notice: createElement(document, 'p', 'lead-cta-text lead-cta-notice'),
        choice: createElement(document, 'div', 'lead-cta-choice-wrap'),
        button,
        panel
      };
      card.append(createElement(document, 'span', 'lead-cta-eyebrow', 'Volgende stap'), els.title, els.text, els.notice, els.choice, els.button, els.panel);
      slot.appendChild(card);
      observe();
    }

    function render() {
      const lead = currentLead();
      if (!lead) return;
      const copy = copyFor(lead.leadType, lead.variant);
      const resolved = resolveDestination(destination);
      ensureCard();
      const interest = resolved.mode !== 'form';
      const text = interest ? copy.interestText : copy.text;
      const notice = interest ? copy.interestNotice : '';
      const buttonText = interest ? copy.interestButton : copy.button;
      if (els.title.textContent !== copy.title) els.title.textContent = copy.title;
      if (els.text.textContent !== text) els.text.textContent = text;
      els.text.hidden = !text;
      if (els.notice.textContent !== notice) els.notice.textContent = notice;
      els.notice.hidden = !notice;
      if (els.button.textContent !== buttonText) els.button.textContent = buttonText;

      const nextChoiceSignature = state.leads.map((item) => item.leadType).join('|');
      if (nextChoiceSignature !== choiceSignature) {
        choiceSignature = nextChoiceSignature;
        const choice = buildChoice();
        els.choice.replaceChildren(...(choice ? [choice] : []));
      }
      els.choice.querySelectorAll('input[type="radio"]').forEach((input) => { input.checked = input.value === currentLeadType; });

      els.button.hidden = panelOpen && resolved.mode === 'form';
      els.button.setAttribute('aria-expanded', panelOpen ? 'true' : 'false');
      if (!panelOpen) {
        els.panel.hidden = true;
        return;
      }
      const nextPanelSignature = resolved.mode === 'form' ? `form:${lead.leadType}` : `interest:${JSON.stringify([lead.leadType, lead.variant, lead.project])}`;
      if (nextPanelSignature !== panelSignature) {
        panelSignature = nextPanelSignature;
        if (resolved.mode === 'form') els.panel.removeAttribute('role');
        els.panel.replaceChildren(...(resolved.mode === 'form' ? buildFormPanel(lead, resolved) : buildInterestPanel(lead)));
      }
      els.panel.hidden = false;
    }

    function update(detail) {
      const normalized = normalizeResult(detail, calculatorId);
      if (!normalized) return;
      state = normalized;
      if (!state.leads.length) {
        slot.hidden = true;
        currentLeadType = null;
        return;
      }
      // Een eigen keuze blijft staan zolang die optie in aanmerking komt; anders volgt de selectie de berekening.
      const keepChoice = userChoseLeadType && state.leads.some((lead) => lead.leadType === currentLeadType);
      if (!keepChoice) {
        currentLeadType = state.preferredLeadType;
        userChoseLeadType = false;
      }
      // render() bouwt een opengeklapt formulier niet opnieuw op, dus ingevulde velden blijven staan.
      render();
      slot.hidden = false;
      tryView();
    }

    root.addEventListener('klusrekentools:calculator-result', (event) => update(event.detail));
    root.addEventListener('klusrekentools:consent', () => tryView());
    return { update, calculatorId };
  }

  function bootstrapBrowser(root, document) {
    const controllers = [];
    const getAnalytics = () => root.KlusAnalytics || null;
    document.querySelectorAll('[data-lead-slot]').forEach((slot) => {
      if (!CALCULATOR_IDS.has(slot.dataset.leadCalculator)) return;
      slot.hidden = true;
      controllers.push(createSlotController({ root, document, slot, destination: DESTINATION, getAnalytics }));
    });
    return Object.freeze({ controllers, mode: resolveDestination(DESTINATION).mode });
  }

  return Object.freeze({
    DESTINATION,
    LEAD_TYPES,
    VARIANTS,
    copyFor,
    TIMEFRAMES,
    resolveDestination,
    pickProjectData,
    buildProjectSummary,
    normalizeResult,
    buildLeadPayload,
    createFunnelTracker,
    createSlotController,
    bootstrapBrowser
  });
});

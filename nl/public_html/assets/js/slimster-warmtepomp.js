(() => {
  'use strict';
  const slot = document.querySelector('[data-slimster-warmtepomp]');
  if (!slot) return;
  const endpoint = '/api/slimster-warmtepomp.php';
  const sentEvents = new Set();
  let project = null;
  const planner = slot.hasAttribute('data-planner');
  if (planner) slot.dataset.plannerVersion = '1';
  let prefill = null;
  let setChoices = () => {};
  const planText = () => typeof project?.plannerSummary === 'string' ? project.plannerSummary.slice(0,4000) : '';
  let variant = 'neutraal';
  let form = null;
  let config = null;
  let loading = false;
  let pending = false;
  let finished = false;
  let updateCalculationPreview = () => {};
  const fields = {};
  const errors = {};

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function track(name) {
    if ((planner && name==='lead_cta_view') || sentEvents.has(name)) return;
    if (window.KlusAnalytics?.track(name, { lead_type:'warmtepomp', calculator_id:'warmtepomp', lead_variant:planner?'studio3d':variant,lead_partner:'slimster' }) === true) sentEvents.add(name);
  }
  function input(name, label, type, autocomplete) {
    const field = node('input');
    field.name = name;
    field.id = `slimster-${name}`;
    field.type = type;
    field.required = true;
    field.autocomplete = autocomplete;
    return wrap(name, label, field);
  }
  function wrap(name, label, field) {
    fields[name] = field;
    const holder = node('div', 'lead-form-field');
    const caption = node('label', '', label);
    caption.htmlFor = field.id;
    const error = node('span', 'lead-form-error');
    error.id = `${field.id}-error`;
    error.setAttribute('aria-live', 'polite');
    field.setAttribute('aria-describedby', error.id);
    errors[name] = error;
    holder.append(caption, field, error);
    return holder;
  }
  function select(name, label, options = Object.entries(config.choices[name])) {
    const field = node('select');
    field.id = `slimster-${name}`;
    field.name = name;
    field.required = true;
    field.add(new Option('Maak een keuze', ''));
    for (const [value, text] of options) field.add(new Option(text, value));
    return wrap(name, label, field);
  }
  function check(name, label) {
    const holder = node('div');
    const caption = node('label', 'lead-form-consent');
    const field = node('input');
    field.id = `slimster-${name}`;
    field.type = 'checkbox';
    field.name = name;
    field.required = true;
    field.checked = false;
    fields[name] = field;
    caption.htmlFor = field.id;
    caption.append(field, document.createTextNode(` ${label}`));
    const error = node('span', 'lead-form-error');
    error.id = `${field.id}-error`;
    error.setAttribute('aria-live', 'polite');
    field.setAttribute('aria-describedby', error.id);
    errors[name] = error;
    holder.append(caption, error);
    return holder;
  }

  const card = node('section', 'lead-cta');
  card.setAttribute('aria-labelledby', 'slimster-heading');
  const heading = node('h2', 'lead-cta-title', 'Wil je een offerte voor een warmtepomp aanvragen?');
  heading.id = 'slimster-heading';
  const intro = node('p', 'lead-cta-text', 'Via Slimster kun je een aanvraag doen voor een nieuwe warmtepomp, onderhoud of reparatie. In drie korte stappen, gratis en vrijblijvend.');
  const open = node('button', 'lead-cta-button', 'Offerte voor een warmtepomp aanvragen');
  open.type = 'button';
  open.setAttribute('aria-expanded', 'false');
  open.setAttribute('aria-controls', 'slimster-panel');
  const panel = node('div', 'lead-cta-panel');
  panel.id = 'slimster-panel';
  panel.hidden = true;
  const status = node('p', 'lead-form-message');
  status.setAttribute('role', 'status');
  const summary = node('p', 'lead-cta-text');
  summary.id = 'slimster-calculation';
  summary.hidden = true;
  card.append(node('span', 'lead-cta-eyebrow', 'Volgende stap'), heading, intro, open, panel);
  slot.append(card);

  function matchesPlan(){
    return fields.requestType?.value==='1234' && fields.heatPumpType?.value===prefill?.heatPumpType &&
      (prefill?.heatPumpType!=='368'||fields.fullType?.value==='369');
  }
  function summaryText() {
    if (fields.includeCalculation) fields.includeCalculation.disabled = planner || !project;
    if (!project) { summary.hidden = true; return; }
    summary.textContent = `Je berekende scenario: ${project.systeemType || 'warmtepomp'}. Kies hieronder wat je wilt aanvragen. Je bepaalt zelf of je de indicatieve berekening meestuurt.`;
    if (planner) {
      summary.textContent = (form?.dataset.initialized && !matchesPlan() ? 'Je eigen keuzes blijven staan. Controleer het type. De toelichting uit de planner vervalt.' : project.systeemType) + (planText() ? '\n' + planText() : ' · zonder plekgegevens');
      summary.style.whiteSpace = 'pre-line';
    }
    summary.hidden = false;
    updateCalculationPreview();
  }

  // Postcode uit het blok bovenaan de pagina ("Wat kost een warmtepomp?") vooraf invullen.
  function applyPrefill(focus) {
    const value = slot.dataset.prefillPostcode;
    if (!value || !fields.postcode) return;
    fields.postcode.value = value;
    if (focus && fields.houseNumber && !fields.houseNumber.closest('[hidden]')) fields.houseNumber.focus({ preventScroll: true });
  }
  slot.addEventListener('krt:prefill-postcode', () => applyPrefill(true));

  function buildForm() {
    status.textContent = '';
    const sandbox = config.mode === 'sandbox';
    form = node('form', 'lead-form');
    form.noValidate = true;
    form.autocomplete = 'on';
    if (sandbox) {
      const notice = node('p', 'lead-cta-status', 'Teststand: dit is geen offerteaanvraag. De gegevens gaan naar de testfunctie van Slimster. Gebruik alleen de afgesproken testgegevens.');
      form.append(notice);
    }
    summaryText();
    form.append(summary,
      select('requestType', 'Type opdracht'),
      select('buildType', 'Soort bouw'),
      select('heatPumpType', 'Soort warmtepomp'),
      select('fullType', 'Type volledig elektrische warmtepomp'),
      select('brand', 'Welk merk warmtepomp heb je?'),
      select('houseOwnership', 'Is de woning in bezit?'),
      input('givenName', 'Voornaam', 'text', 'given-name'),
      input('familyName', 'Achternaam', 'text', 'family-name'),
      input('postcode', 'Postcode', 'text', 'postal-code'),
      input('houseNumber', 'Huisnummer', 'text', 'address-line2'),
      input('houseNumberAddition', 'Huisnummertoevoeging (optioneel)', 'text', 'off'),
      input('street', 'Straat', 'text', 'address-line1'),
      input('city', 'Woonplaats', 'text', 'address-level2'),
      input('email', 'E-mailadres', 'email', 'email'),
      input('phone', 'Telefoonnummer', 'tel', 'tel'),
      input('extraPhone', 'Extra telefoonnummer (optioneel)', 'tel', 'off'),
      select('gender', 'Aanhef (optioneel)')
    );
    fields.extraPhone.required = false;
    fields.extraPhone.maxLength = 24;
    fields.gender.required = false;
    const comments = node('textarea');
    comments.name = 'comments'; comments.id = 'slimster-comments'; comments.rows = 4; comments.maxLength = 4000;
    form.append(wrap('comments', 'Toelichting (optioneel)', comments));
    const extras = node('details');
    extras.append(node('summary', '', 'Ook interesse in andere offertes? (optioneel)'));
    for (const [id, label] of Object.entries(config.choices.additionalInterests)) {
      extras.append(check(`interest_${id}`, label));
      fields[`interest_${id}`].required = false;
    }
    const interestError = node('span', 'lead-form-error');
    interestError.setAttribute('aria-live','polite');
    errors.additionalInterests = interestError;
    extras.append(interestError);
    form.append(extras, check('includeCalculation','Mijn indicatieve berekening meesturen'));
    fields.includeCalculation.required = false;
    fields.includeCalculation.disabled = !project;
    const calculationPreview = node('p', 'lead-cta-text');
    calculationPreview.hidden = true;
    const projectSummary = () => {
      if (planner) return planText();
      const labels = {systeemType:'Systeem',afgiftesysteem:'Afgifte',bouwperiode:'Bouwperiode',vloeroppervlakM2:'Verwarmd oppervlak (m²)',gasverbruikM3:'Gasverbruik (m³/jaar)',warmtevraagKwh:'Warmtevraag (kWh/jaar)'};
      return 'Klusrekentools-berekening (indicatief): ' + Object.entries(labels).filter(([key])=>project?.[key]!==null && project?.[key]!==undefined).map(([key,label])=>`${label}: ${project[key]}`).join('; ');
    };
    updateCalculationPreview=()=>{calculationPreview.hidden=planner?!planText():!fields.includeCalculation.checked; calculationPreview.textContent=projectSummary();};
    fields.includeCalculation.addEventListener('change',updateCalculationPreview);
    form.append(calculationPreview);
    fields.houseNumberAddition.required = false;
    fields.houseNumberAddition.maxLength = 16;
    fields.houseNumber.maxLength = 6;
    const updateChoices = () => {
      const electric = fields.heatPumpType.value === '368';
      const newInstallation = fields.requestType.value === '1234';
      const service = ['1235','1236'].includes(fields.requestType.value);
      for (const [name,active] of [['fullType',electric],['buildType',newInstallation],['brand',service]]) {
        fields[name].required = active;
        fields[name].disabled = !active;
        fields[name].closest('.lead-form-field').hidden = !active;
      }
    };
    fields.heatPumpType.addEventListener('change', updateChoices);
    fields.requestType.addEventListener('change', updateChoices);
    setChoices = () => {
      if (planner && prefill && !form.dataset.initialized) {
        form.dataset.initialized="1";
        for (const key of ['requestType','heatPumpType','fullType']) {
          const field = fields[key], value = prefill[key] || '';
          field.value = [...field.options].some(o=>o.value===value) ? value : '';
        }
      }
      updateChoices();
    };
    setChoices();
    if (planner) {
      for(const field of [fields.requestType,fields.heatPumpType,fields.fullType]) field.addEventListener('change',()=>{
        if (!matchesPlan()) project.plannerSummary='';
        fields.consentGiven.checked=false;
        summaryText();
      });
      if(!matchesPlan()) project.plannerSummary='';
      summaryText();
    }
    for (const [name, max] of Object.entries({givenName:80,familyName:120,postcode:7,houseNumber:6,street:160,city:100,email:254,phone:24})) fields[name].maxLength = max;
    fields.postcode.pattern = '[1-9][0-9]{3} ?[A-Za-z]{2}';
    const honeypot = node('input');
    honeypot.name = 'website';
    honeypot.type = 'text';
    honeypot.hidden = true;
    honeypot.tabIndex = -1;
    honeypot.autocomplete = 'off';
    fields.website = honeypot;
    form.append(honeypot,
      check('consentGiven', sandbox
        ? 'Ik geef toestemming om deze testgegevens naar de testfunctie van Slimster te sturen.'
        : 'Ik geef toestemming dat Klusrekentools mijn ingevulde contactgegevens, keuzes en eventuele toelichting en berekening naar Slimster stuurt voor mijn aanvraag. Slimster mag mijn aanvraag doorgeven aan passende vakbedrijven, zodat zij hierover contact met mij kunnen opnemen.')
    );
    const privacy = node('p');
    const link = node('a', '', 'Privacy- en cookiebeleid van Slimster');
    link.href = 'https://slimster.nl/over/privacy-en-cookiebeleid/';
    link.target = '_blank'; link.rel = 'noopener';
    privacy.append(link, document.createTextNode('. Je wordt niet aangemeld voor een nieuwsbrief.'));
    const submit = node('button', 'lead-cta-button', sandbox ? 'Testaanvraag versturen' : 'Offerteaanvraag versturen');
    submit.type = 'submit';
    form.append(privacy, submit, status);
    // Drie korte stappen, zoals bij de grote offertesites: eerst alleen de postcode (met huisnummer),
    // dan de aanvraag, dan de contactgegevens. De ingestuurde gegevens zijn ongewijzigd.
    const holderOf = (name) => fields[name].closest('.lead-form-field') || fields[name].closest('div');
    const step1 = node('div', 'offerte-stap');
    const step2 = node('div', 'offerte-stap');
    const step3 = node('div', 'offerte-stap');
    step2.hidden = true;
    step3.hidden = true;
    const next1 = node('button', 'lead-cta-button', 'Volgende stap');
    next1.type = 'button';
    const next2 = node('button', 'lead-cta-button', 'Volgende stap');
    next2.type = 'button';
    const back2 = node('button', 'offerte-terug', 'Terug naar stap 1');
    back2.type = 'button';
    const back3 = node('button', 'offerte-terug', 'Terug naar stap 2');
    back3.type = 'button';
    const addressNote = node('p', 'offerte-hint', 'Straat en woonplaats vullen we in met je postcode, via de openbare adresservice van de overheid (PDOK). Klopt het niet? Pas het aan.');
    const more = node('details', 'offerte-meer');
    more.append(node('summary', '', 'Meer invullen (optioneel)'), holderOf('extraPhone'), holderOf('gender'), extras);
    step1.append(node('h3', 'offerte-stap-titel', 'Stap 1 van 3: waar komt de warmtepomp?'),
      ...['postcode','houseNumber','houseNumberAddition'].map(holderOf), next1);
    if(planner) step1.insertBefore(node('p','offerte-hint','Bij Volgende stap zoeken we met postcode en huisnummer je straat en woonplaats op via PDOK. Je kunt ze ook zelf invullen als dit niet lukt.'),next1);
    step2.append(node('h3', 'offerte-stap-titel', 'Stap 2 van 3: wat wil je laten doen?'), summary,
      ...['requestType','buildType','heatPumpType','fullType','brand','houseOwnership'].map(holderOf), next2, back2);
    step3.append(node('h3', 'offerte-stap-titel', 'Stap 3 van 3: waar kunnen vakbedrijven je bereiken?'),
      ...['givenName','familyName','email','phone','street','city'].map(holderOf), addressNote, more, holderOf('comments'),
      holderOf('includeCalculation'), calculationPreview, honeypot, holderOf('consentGiven'), privacy, submit, back3);
    if (planner) {
      holderOf('includeCalculation').remove();
      fields.includeCalculation.disabled = true;
    }
    form.append(step1, step2, step3, status);
    fields.houseNumber.pattern = '[1-9][0-9]{0,5}';
    fields.houseNumber.inputMode = 'numeric';
    const steps = [step1, step2, step3];
    const showStep = (which) => { steps.forEach((step, i) => { step.hidden = i + 1 !== which; }); };
    let lastLookup = '';
    const lookupAddress = async () => {
      const pc = fields.postcode.value.replace(/\s/g, '').toUpperCase();
      const nr = fields.houseNumber.value.trim();
      if (lastLookup === pc + '|' + nr) return;
      lastLookup = pc + '|' + nr;
      try {
        const q = `postcode:${pc} and huisnummer:${nr}`;
        const response = await fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(q)}&fq=type:adres&rows=1&fl=straatnaam,woonplaatsnaam`, {cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(5000)});
        const found = (await response.json())?.response?.docs?.[0];
        if (found && typeof found.straatnaam === 'string') { fields.street.value = found.straatnaam.slice(0, 160); fields.city.value = String(found.woonplaatsnaam || '').slice(0, 100); }
      } catch (_) { /* geen adres gevonden: de bezoeker vult straat en plaats zelf in */ }
    };
    const validateStep = (step) => {
      Object.entries(errors).forEach(([name, error]) => { error.textContent = ''; fields[name]?.removeAttribute('aria-invalid'); });
      const invalid = Object.values(fields).filter(field => step.contains(field) && !field.hidden && !field.disabled && !field.checkValidity());
      if (invalid.length) {
        for (const field of invalid) { field.setAttribute('aria-invalid', 'true'); errors[field.name].textContent = 'Vul dit veld geldig in of maak een keuze.'; }
        status.textContent = 'Controleer de gemarkeerde velden.';
        invalid[0].focus();
        return false;
      }
      status.textContent = '';
      return true;
    };
    next1.addEventListener('click', async () => {
      if (!validateStep(step1)) return;
      next1.disabled = true;
      await lookupAddress();
      next1.disabled = false;
      showStep(2);
      track('lead_form_step2');
      fields.requestType.focus();
    });
    next2.addEventListener('click', () => {
      if (!validateStep(step2)) return;
      showStep(3);
      fields.givenName.focus();
    });
    back2.addEventListener('click', () => { status.textContent = ''; showStep(1); next1.focus(); });
    back3.addEventListener('click', () => { status.textContent = ''; showStep(2); next2.focus(); });
    form.addEventListener(planner?'input':'focusin', () => track('lead_form_start'));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (pending || finished) return;
      Object.entries(errors).forEach(([name, error]) => { error.textContent = ''; fields[name]?.removeAttribute('aria-invalid'); });
      const invalid = Object.values(fields).filter(field => !field.hidden && !field.disabled && !field.checkValidity());
      if (invalid.length) {
        for (const field of invalid) {
          field.setAttribute('aria-invalid', 'true');
          errors[field.name].textContent = 'Vul dit veld geldig in of bevestig deze keuze.';
        }
        status.textContent = 'Controleer de gemarkeerde velden. Er is niets verstuurd.';
        const owner = steps.findIndex(step => step.contains(invalid[0]));
        if (owner >= 0) showStep(owner + 1);
        invalid[0].focus();
        return;
      }
      const payload = { csrf:config.csrf, requestId:config.requestId };
      for (const [name, field] of Object.entries(fields)) if (!field.disabled && !name.startsWith('interest_') && name!=='includeCalculation') payload[name] = field.type === 'checkbox' ? field.checked : field.value;
      payload.additionalInterests = Object.keys(config.choices.additionalInterests).filter(id=>fields[`interest_${id}`].checked);
      if (planner ? matchesPlan() && !!planText() : fields.includeCalculation.checked) payload.comments = [payload.comments, projectSummary()].filter(Boolean).join('\n\n');
      if (planner && payload.comments.length > 4000) {
        status.textContent = 'Maak de toelichting korter. Inclusief berekening is er ruimte voor 4.000 tekens.';
        return;
      }
      pending = true;
      submit.disabled = true;
      status.textContent = 'Bezig met versturen...';
      try {
        const response = await fetch(endpoint, {method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
        const result = await response.json();
        if (response.status === 422 && result.code === 'validation') {
          for (const [name, text] of Object.entries(result.errors || {})) {
            if (errors[name]) { errors[name].textContent = text; fields[name]?.setAttribute('aria-invalid','true'); }
          }
          status.textContent = 'Controleer de gemarkeerde velden. Er is niets verstuurd.';
          submit.disabled = false;
          return;
        }
        if (!response.ok || result.success !== true || result.mode !== config.mode) throw new Error('status_unknown');
        finished = true;
        if (result.mode === 'sandbox') {
          status.textContent = 'De test is uitgevoerd. Er is geen offerteaanvraag verstuurd. Dit bevestigt geen geregistreerde lead.';
        } else {
          track('lead_submit');
          status.textContent = 'Slimster heeft je aanvraag ontvangen. Dit is nog geen bevestiging van een offerte of een afspraak.';
        }
        // Contactgegevens na de bevestiging uit de DOM verwijderen.
        form.replaceChildren(status);
      } catch (_) {
        status.textContent = 'We kunnen de ontvangst niet bevestigen. Verstuur niet opnieuw: je aanvraag kan al bij Slimster zijn aangekomen. Neem bij twijfel contact op via onze contactpagina.';
        finished = true;
      } finally { pending = false; }
    });
    if(planner) {
      calculationPreview.style.whiteSpace='pre-line';
      updateCalculationPreview();
    }
    applyPrefill(false);
    panel.replaceChildren(form);
  }

  open.addEventListener('click', async () => {
    if (loading || form) return;
    track('lead_cta_click');
    panel.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    loading = true;
    open.disabled = true;
    panel.replaceChildren(status);
    status.textContent = 'Formulier laden...';
    try {
      const response = await fetch(endpoint, {credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
      const result = await response.json();
      if (!response.ok || result.success !== true || !['sandbox','live'].includes(result.mode) || typeof result.csrf !== 'string' || typeof result.requestId !== 'string') throw new Error('unavailable');
      config = result;
      if (result.completed === true) {
        status.textContent = 'In deze browsersessie is al een aanvraag geprobeerd. We versturen die niet opnieuw. Neem bij twijfel contact op via onze contactpagina.';
        open.hidden = true;
        return;
      }
      buildForm();
      open.hidden = true;
    } catch (_) {
      status.textContent = 'Offerte aanvragen is op dit moment niet beschikbaar. Er is niets verstuurd.';
      open.disabled = false;
    } finally { loading = false; }
  });
  window.addEventListener('klusrekentools:calculator-result', (event) => {
    if (event.detail?.calculatorId !== 'warmtepomp') return;
    const lead = event.detail.leads?.find(item => item.leadType === 'warmtepomp');
    if (planner && (pending || finished || lead?.variant!=='gunstig' || lead.choices?.requestType!=='1234' || !['367','368'].includes(lead.choices?.heatPumpType))) return;
    project = lead?.project || null;
    slot.hidden = false;
    if (!project) return;
    variant = lead.variant === 'neutraal' ? 'neutraal' : 'gunstig';
    heading.textContent = variant === 'neutraal' ? 'Wil je je warmtepompkeuze laten beoordelen?' : 'Wil je een offerte voor een warmtepomp aanvragen?';
    summaryText();
    if (planner) {
      prefill = lead.choices;
      if(form) {
        fields.consentGiven.checked=false;
        if(!matchesPlan()) project.plannerSummary='';
        summaryText();
      }
      setChoices();
      if (!form) open.click();
    }
  });
  if (!planner) {
    const entrances=[open,document.querySelector('[data-kosten-form] button'),document.getElementById('kosten-postcode'),document.querySelector('[data-offerte-shortcut]')].filter(Boolean);
    const visible=el=>{
      if(!el?.isConnected||document.hidden||el.closest('[hidden],[inert]'))return false;
      const style=getComputedStyle(el),r=el.getBoundingClientRect();
      if(style.visibility!=='visible'||style.opacity==='0'||!r.width||!r.height)return false;
      const x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
      if(x2<=x1||y2<=y1)return false;
      const top=document.elementFromPoint((x1+x2)/2,(y1+y2)/2);
      return top&&el.contains(top);
    };
    const view=()=>{if(!sentEvents.has('lead_cta_view')&&entrances.some(visible))track('lead_cta_view')};
    if('IntersectionObserver' in window){
      const views=new IntersectionObserver(view,{threshold:[0,.1,.5,1]});
      entrances.forEach(el=>views.observe(el));
    }
    let viewFrame;
    const schedule=()=>{if(!viewFrame)viewFrame=requestAnimationFrame(()=>{viewFrame=0;view()})};
    for(const ev of ['load','resize','scroll','klusrekentools:consent'])window.addEventListener(ev,schedule,{passive:true});
    document.addEventListener('visibilitychange',schedule);
    schedule();
  }

})();

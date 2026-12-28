(() => {
  'use strict';
  function start() {
    const name=location.pathname.split('/')[1].replace(/-berekenen$/, '');
    const config={
      airco:['Warmtebronnen, gebruiksuren en stroomprijs'],
      behang:['Toeslag per baan en extra rollen'],
      beton:['Betonkwaliteit en complexiteit','kwaliteit','complexiteit'],
      dakoppervlak:['Overstek en aftrek voor dakramen'],
      egaline:['Prijs per zak en minimale en maximale laagdikte','prijs'],
      energiebesparing:['Maatregelen die je al hebt genomen'],
      grind:['Dichtheid, zakken en bigbags','dicht'],
      hellingshoek:['Rekenen met een hoek, hoogteverschil of afschot','modus'],
      isolatie:['Reserve, kosten en energieaannames'],
      'klinkers-per-m2':['Voegbreedte en snijverlies','voegMm','snijverliesPct'],
      laadpaal:['Laadverlies, tarieven en een tweede laadpaal'],
      laminaat:['Pakprijs en snijverlies','price','waste'],
      m3:['Extra lagen, toeslag en gewicht','lagen'],
      metselwerk:['Voegbreedte en complexiteit','voeg','complexiteit'],
      'radiator-vermogen':['Eigen vermogensfactor en radiatorvergelijking'],
      tegels:['Aftrek, doosinhoud, prijs en lijmkam','glueKam'],
      thuisbatterij:['Eigen verbruik, tarieven, cycli en rendement'],
      verf:['Ondergrond en complexiteit','ondergrond','complexiteit'],
      'vierkante-meter':['Ramen, deuren en uitsparingen aftrekken','aftrek'],
      warmtepomp:['Rendement, vollasturen en energietarieven'],
      zonnepanelen:['Offerte controleren met eigen panelen en tarieven']
    };
    const form=document.querySelector('main .calc-card,main .calc-panel,main #rekensom');
    const grid=form?.closest('.calc-grid,.calc-container,.kr-shell');
    if(!config[name]||!grid||grid.dataset.standKlaar)return;
    const [label,...ids]=config[name];
    const native=form.querySelector('.krt-advanced-toggle');
    const solar=form.querySelector('#modusSnel');
    const solarDetails=form.querySelector('#uitgebreideInstellingen');
    const profile=form.querySelector('#verbruiksprofiel');
    const disclosures=[...form.querySelectorAll('details')].filter(el=>el.querySelector('input,select') && el!==solarDetails);
    const blocks=ids.map(id=>{
      if(id==='waste')return form.querySelector('input[name=waste]')?.closest('fieldset');
      const el=form.querySelector('#'+id);
      return el?.closest('.field,.input-group,fieldset,label');
    });
    if(native){
      native.hidden=true;
      if(name==='energiebesparing'||name==='laadpaal')blocks.push(native.previousElementSibling);
      if(name==='isolatie')blocks.push(form.querySelector('#degreeDays').closest('fieldset'));
    }
    grid.dataset.standKlaar='1';
    let bar=grid.previousElementSibling;
    if(!bar?.classList.contains('rs-bar')){
    bar=document.createElement('div');
    bar.className='rs-bar';
    bar.id='rekenstand';
    bar.innerHTML='<div class="rs-switch" role="group" aria-label="Rekenstand"><button type="button" aria-pressed="true">Simpel</button><button type="button" aria-pressed="false">Geavanceerd</button></div><p class="rs-help" aria-live="polite"></p>';
    grid.before(bar);
    }
    const [basic,full]=bar.querySelectorAll('button');
    const help=bar.querySelector('.rs-help');
    if(!form.id)form.id='rs-invoer';
    for(const button of [basic,full]){button.disabled=false; button.setAttribute('aria-controls',form.id)}
    const detailPanels=disclosures.filter(d=>!d.closest('.krt-advanced'));
    const extra=[...new Set([...blocks,...detailPanels])].filter(Boolean);
    const hints={
      beton:'Standaard betonkwaliteit, eenvoudig project.',
      metselwerk:'Voeg van 1 cm, eenvoudige muur.',
      'klinkers-per-m2':'Zonder voeg, met 5% snijverlies.',
      laminaat:'Met 10% snijverlies. Vul voor een prijsindicatie ook de pakprijs in bij Geavanceerd.',
      verf:'Gladde ondergrond, eenvoudig schilderwerk.',
      hellingshoek:'Vul de horizontale afstand en het hellingspercentage in.',
      zonnepanelen:'Snel rekenen met de standaardwaarden van de calculator.'
    };
    const more='Kies Geavanceerd voor '+label.charAt(0).toLowerCase()+label.slice(1)+'.';
    hints['vierkante-meter']='Bij Geavanceerd kun je ramen, deuren en andere uitsparingen aftrekken.';
    let advanced=false,changed=false,customProfile=false;
    let lastStandard=profile?.value;
    const detailFields=()=>[...form.querySelectorAll('.krt-advanced input,.krt-advanced select,[data-krt-advanced-field] input,[data-krt-advanced-field] select')];
    const tracked=()=>[...new Set([...detailFields(),...extra.flatMap(node=>[...node.querySelectorAll('input,select')])])];
    const state=()=>JSON.stringify(tracked().map(e=>[e.id,e.value,e.checked]));
    const initial=state();
    function explain(){
      if(advanced)help.textContent=label+'.';
      else if(customProfile&&solar)help.textContent='Simpel gebruikt '+lastStandard+'% eigen verbruik. Je eigen percentage blijft bewaard bij Geavanceerd.';
      else if(changed&&!solar)help.textContent='Je aangepaste instellingen tellen mee. Bekijk ze bij Geavanceerd.';
      else help.textContent=hints[name]||more;
    }
    const stepNumbers=[...form.querySelectorAll('.igx-step legend>span')];
    function sync(on){
      if(solar&&on!==advanced){
        const output=document.getElementById('resultPanel');
        if(output&&getComputedStyle(output).display!=='none'){
          output.style.display='none';
          const note=document.createElement('p');
          note.setAttribute('role','status');
          note.textContent='Je hebt de rekenstand gewijzigd. Bereken opnieuw met de nieuwe instellingen.';
          bar.append(note);
          const observer=new MutationObserver(()=>{
            if(getComputedStyle(output).display!=='none'){note.remove();observer.disconnect()}
          });
          observer.observe(output,{attributes:true,attributeFilter:['style']});
        }
      }
      advanced=on;
      basic.setAttribute('aria-pressed',String(!on));full.setAttribute('aria-pressed',String(on));
      for(const node of extra)node.classList.toggle('rs-folded',!on);
      if(name==='isolatie'&&stepNumbers.length===5)stepNumbers[4].textContent=on?'5':'4';
      if(native)native.hidden=true;
      if(!solar)changed=state()!==initial;
      explain();
    }
    function set(on){
      if(on===advanced)return;
      if(native && (native.getAttribute('aria-expanded')==='true')!==on)native.click();
      if(solar){
        if(!on&&profile.value==='custom'){
          customProfile=true;profile.value=lastStandard;
        }else if(on&&customProfile){
          profile.value='custom';customProfile=false;
        }
        (on?form.querySelector('#modusOfferte'):solar).click();
      }
      sync(on);
      for(const detail of detailPanels)if(!detail.closest('[hidden]'))detail.open=on;
    }
    basic.onclick=()=>set(false);
    full.onclick=()=>set(true);
    if(native)new MutationObserver(()=>{
      const now=native.getAttribute('aria-expanded')==='true';
      if(now!==advanced)sync(now);
    }).observe(native,{attributes:true,attributeFilter:['aria-expanded']});
    if(solar){
      profile.addEventListener('change',()=>{if(profile.value!=='custom'){lastStandard=profile.value;customProfile=false;explain()}});
      const mode=solar.closest('fieldset');
      mode.classList.add('rs-folded');
      mode.after(document.getElementById('modusUitleg'));
      new MutationObserver(()=>{if(advanced===solar.checked)sync(!solar.checked)}).observe(solarDetails,{attributes:true,attributeFilter:['hidden']});
    }
    function reveal(el){
      if(!el)return;
      if(!advanced&&el.closest('.rs-folded, .krt-advanced, [data-krt-advanced-field]'))set(true);
      const detail=el.closest('details');if(detail&&!detail.open)detail.open=true;
    }
    form.addEventListener('invalid',e=>reveal(e.target),true);
    new MutationObserver(records=>{
      for(const {target} of records)if(target.getAttribute('aria-invalid')==='true'&&target.closest('.rs-folded,.krt-advanced,[data-krt-advanced-field]')){
        reveal(target);target.focus();break;
      }
    }).observe(form,{subtree:true,attributes:true,attributeFilter:['aria-invalid']});
    sync(solar?!solar.checked:native?.getAttribute('aria-expanded')==='true');
    // Keep the original partner button, service picker and consent-aware event listeners.
    const action=document.querySelector('[data-klusofferte],.offerte-shortcut');
    if(action){
      const result=action.parentElement;
      const inResult=result.matches('#uitkomst,#resultPanel,.igx-result');
      // Eén vaste actie bij de uitkomst. Een verborgen resultatenblok mag een
      // bestaande directe route naar de dienstkeuze niet onbereikbaar maken.
      if(inResult){
        const marker=document.createComment('offertepositie');
        action.before(marker);
        const place=()=>{
          if(result.hidden||getComputedStyle(result).display==='none'){
            if(action.parentNode===result)result.before(action);
          }else if(action.parentNode!==result)marker.after(action);
        };
        place();
        new MutationObserver(place).observe(result,{attributes:true,attributeFilter:['hidden','style','class']});
      }
      if(action.matches('[data-klusofferte]')){
        action.id='offerte-keuze';
        const headerLink=document.querySelector('#rond .actie');
        if(headerLink)headerLink.href='#offerte-keuze';
      }
    }
    const jump=()=>{const first=[...form.querySelectorAll('input:not([type=hidden]):not(:disabled),select:not(:disabled)')].find(e=>e.offsetWidth&&e.offsetHeight);
    bar.scrollIntoView({block:'start',behavior:'instant'});
    if(first){
      if(first.getBoundingClientRect().bottom>innerHeight-100)first.scrollIntoView({block:'center',behavior:'instant'});
      first.focus({preventScroll:true});
    }};
    document.querySelector('.naar-invoer')?.addEventListener('click',e=>{e.preventDefault();jump()});
    if(location.hash==='#offerte-keuze'||location.hash==='#rekenstand'){
      const target=document.getElementById(location.hash.slice(1));
      if(target){
        target.tabIndex=-1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
  }
  if(document.readyState!=='complete')window.addEventListener('DOMContentLoaded',start);
  else start();
})();

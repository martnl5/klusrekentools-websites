(() => {
  'use strict';
  const card=document.querySelector('#offerte-tuinaanleg');
  const dialog=document.querySelector('#tuin-gesprek');
  if(!card||!dialog||!window.KlusOfferteForm)return;
  const body=dialog.querySelector('.ko-body');
  const template=body.firstElementChild.cloneNode(true);
  const title=dialog.querySelector('#tuin-dienst');
  const cta=card.querySelector('button');
  const sent=new Set();
  const number=new Intl.NumberFormat('nl-NL',{maximumFractionDigits:2});
  const area=n=>number.format(n)+' m²';
  const valid=p=>p&&['tuin','oprit','terras','pad'].includes(p.type)&&Array.isArray(p.delen)&&p.delen.length&&p.delen.every(d=>
    ['Tuin','Terras','Oprit','Pad','Klinkers'].includes(d.naam)&&Number.isFinite(d.m2)&&d.m2>0);
  const variant=p=>p.grind?(p.type==='pad'?'grindpad':'grindoprit'):p.type==='tuin'?(p.bron==='studio3d'?'tuin3d':'neutraal'):p.type;
  function track(name,plan){
    if(window.KlusConsent?.getState()!=='granted')return;
    if(name.startsWith('studio_')){
      window.KlusAnalytics?.track(name,{calculator_id:'tuinaanleg'});
      return;
    }
    const lead_variant=variant(plan);
    const key=name+'-'+lead_variant;
    if(sent.has(key))return;
    if(window.KlusAnalytics?.track(name,{calculator_id:'tuinaanleg',lead_variant,lead_type:plan.type==='tuin'||plan.grind?'tuinaanleg':'klinkers',lead_partner:'slimster'}))sent.add(key);
  }
  function el(tag,text,cls){
    const e=document.createElement(tag);
    if(text)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  }
  function proposal(plan,choice,{form,step1,controls}){
    const surface=controls.surface_total,notes=controls.comments;
    if(!surface||!notes||!controls.activities)return;
    const block=el('section',null,'tuinvoorstel');
    const heading=el('h4','Maten uit je '+(plan.type==='tuin'?'tuinontwerp':plan.type+'plan'));
    const help=el('p',plan.grind?'Kies hieronder de werkzaamheden die je echt nodig hebt. Geen passende keuze? Kies ‘Anders’ en beschrijf je grind'+plan.type+' bij stap 2.':'Controleer je maten. Je kunt ze ook zelf invullen.');
    block.append(heading,help);
    const choices=plan.delen.map((d,i)=>{
      const label=el('label');
      const box=el('input');box.type='checkbox';box.checked=i===0;
      const name=d.naam+(d.materiaal?' · '+d.materiaal.toLowerCase():'');
      label.append(box,el('span',name),el('strong',area(d.m2)));
      block.append(label);
      return {box,name,m2:d.m2};
    });
    const button=el('button',null,'tuin-neem');button.type='button';
    const feedback=el('p');feedback.setAttribute('role','status');
    block.append(button,feedback);
    step1.querySelector('.lead-cta-text').after(block);
    const chosen=()=>choices.filter(d=>d.box.checked);
    const total=()=>Math.round(chosen().reduce((s,d)=>s+d.m2,0)*100)/100;
    const alleenTekst=()=>plan.grind&&surface.disabled&&controls.activities.some(b=>b.checked&&b.value==='924');
    const suitable=()=>alleenTekst()?!notes.value||!!summary:!surface.disabled&&controls.activities.some(b=>b.checked&&(!choice||b.value===choice));
    let copied='',summary='';
    function undo(){
      if(copied&&surface.value===copied)surface.value='';
      if(summary&&notes.value===summary)notes.value='';
      copied=summary='';
    }
    function refresh(){
      const n=total();
      button.textContent=alleenTekst()?(summary?'In de omschrijving gezet':area(n)+' in omschrijving zetten'):copied?'Maten overgenomen':n?area(n)+' overnemen':'Maten overnemen';
      button.disabled=!n||!!copied||!suitable()||!!summary||!alleenTekst()&&(n<Number(surface.min)||n>Number(surface.max)||!!surface.value&&surface.value!==copied);
      feedback.textContent=!n?'Vink aan wat je wilt laten uitvoeren.':alleenTekst()?
        (summary?'Controleer de omschrijving bij stap 2.':notes.value?'Je eigen omschrijving blijft staan. Voeg daarin zelf de maat toe.':'Bij ‘Anders’ kun je de maat in de omschrijving zetten.'):n<Number(surface.min)||n>Number(surface.max)?
        'Deze oppervlakte valt buiten de grenzen van het formulier.':!suitable()?
        (choice?'Kies de passende werkzaamheden om de maten over te nemen.':'Kies eerst een werkzaamheid met oppervlakte.'):
        copied?'Overgenomen. Controleer het oppervlak hieronder en de toelichting bij stap 2.':
        surface.value?'Je eigen invoer blijft staan. Maak het oppervlak leeg om de planmaten te gebruiken.':'';
    }
    for(const {box} of choices)box.onchange=()=>{undo();refresh()};
    form.addEventListener('change',e=>{
      if(!controls.activities.includes(e.target))return;
      if(!suitable()||alleenTekst()&&copied||!alleenTekst()&&summary&&!copied)undo();
      refresh();
    });
    surface.addEventListener('input',()=>{
      copied='';
      if(summary&&notes.value===summary)notes.value='';
      summary='';refresh();
    });
    notes.addEventListener('input',()=>{summary='';notes.dataset.edited='1'});
    button.addEventListener('click',()=>{
      refresh();if(button.disabled)return;
      if(!alleenTekst())copied=surface.value=String(total());
      if(!notes.value&&(!notes.dataset.edited||alleenTekst())){
        const what=chosen().map(d=>d.name+' '+area(d.m2)).join(', ');
        summary=notes.value='Uit mijn tuinplan, netto zonder snijverlies. '+what+'.';
      }
      button.textContent='Maten overgenomen';button.disabled=true;
      surface.removeAttribute('aria-invalid');
      const err=document.getElementById('offerte-surface_total-error');if(err)err.textContent='';
      refresh();
    });
    refresh();
  }
  let signature='',restore=null,locked=false;
  function open(plan){
    if(dialog.open||!valid(plan))return;
    const key=JSON.stringify(plan);
    if(locked&&key!==signature){
      dialog.showModal();return;
    }
    restore=document.activeElement;
    if(plan.bron==='studio3d')track('studio_quote_click',plan);
    track('lead_cta_click',plan);
    if(signature!==key){
      signature=key;
      const host=template.cloneNode(true);
      host.dataset.slimsterOfferte='klinkers';
      body.replaceChildren(host);
      const choice=plan.grind?null:plan.type==='tuin'?'292':'382';
      title.textContent=plan.grind?(plan.type==='pad'?'Grindpad':'Grindoprit')+' via Slimster':plan.type==='tuin'?'Tuin aanleggen via Slimster':
        (plan.type==='terras'?'Terras':plan.type==='pad'?'Pad':'Oprit')+' bestraten via Slimster';
      window.KlusOfferteForm(window,document,{
        host,garden:true,field:choice?'activities':null,choice,
        ready:fields=>proposal(plan,choice,fields),
        lock:value=>{locked=value},
        track(name){if(!name.startsWith('lead_cta_'))track(name,plan)}
      });
    }
    dialog.showModal();
    body.scrollTop=0;
    const retry=body.querySelector('[data-offerte-open]');
    if(retry&&!retry.hidden&&!retry.disabled)retry.click();
  }
  dialog.querySelector('.ko-header button').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if(restore?.isConnected&&restore.getClientRects().length)restore.focus({preventScroll:true});
  });
  const current=()=>window.tuinOffertePlan?.();
  function normal(e){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||card.closest('[hidden]'))return;
    const p=current();
    if(valid(p)){e.preventDefault();open(p)}
  }
  cta.onclick=normal;
  document.getElementById('header-offertes')?.addEventListener('click',normal);
  window.addEventListener('tuin:offerte',e=>open(e.detail));
  window.addEventListener('tuin:studio-open',e=>track('studio_open',e.detail));
  window.addEventListener('tuin:offerte-zichtbaar',e=>track('lead_cta_view',{...e.detail,bron:'studio3d'}));
  function display(){
    const p=current();
    if(!valid(p)){card.hidden=true;return}
    cta.textContent=p.type==='oprit'?(p.grind?'Offerte voor je grindoprit':'Laat je oprit bestraten'):'Laat deze tuin aanleggen';
    card.hidden=false;
    const r=cta.getBoundingClientRect();
    const x=(Math.max(0,r.left)+Math.min(innerWidth,r.right))/2;
    const y=(Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2;
    if(!document.hidden&&r.width&&r.height&&cta.contains(document.elementFromPoint(x,y)))track('lead_cta_view',p);
  }
  for(const name of ['load','tuin:berekend','tuin:plan-wijzig','klusrekentools:consent'])window.addEventListener(name,display);
  if('IntersectionObserver' in window)new IntersectionObserver(display).observe(cta);
  new MutationObserver(display).observe(document.querySelector('#uitkomst'),{attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',display);
  display();
})();

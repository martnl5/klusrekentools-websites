(()=>{
'use strict';
const $=s=>document.querySelector(s);
const woods={licht:'Licht eiken',naturel:'Naturel eiken',warm:'Warm eiken',honing:'Honing eiken',donker:'Donker eiken',gerookt:'Gerookt eiken',grijs:'Grijs eiken',walnoot:'Walnoot',wit:'Wit geolied',rustiek:'Rustiek eiken'};
const fmt=n=>n.toLocaleString('nl-NL',{maximumFractionDigits:2});
const valid=n=>Number.isInteger(n)&&n>=200&&n<=30000;
const plan=p=>p&&Number.isFinite(p.area)&&p.area>0&&p.area<=900&&typeof p.wood==='string'&&Object.hasOwn(woods,p.wood);
const summary=p=>fmt(p.area)+' m² · '+woods[p.wood];
function save(key,data){
  try{sessionStorage.setItem('krt:nl:'+key,JSON.stringify({...data,time:Date.now()}));return true}catch{return false}
}
function take(key){
  try{
    const k='krt:nl:'+key,raw=sessionStorage.getItem(k);
    sessionStorage.removeItem(k);
    const p=JSON.parse(raw);
    if(p&&Number.isSafeInteger(p.time)&&p.time<=Date.now()&&Date.now()-p.time<600000)return p;
  }catch{}
}
function track(name){
  try{if(window.KlusConsent?.getState()==='granted')window.KlusAnalytics?.track(name,{calculator_id:'laminaat'})}catch{}
}
const link=$('#naar-studio');
if(link){
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return;
    const [w,d]=['#length','#width'].map(k=>Number($(k)?.value.replace(',','.'))*1000);
    const message=$('#studio-tip');
    if(![w,d].every(n=>valid(Math.round(n))&&Math.abs(n-Math.round(n))<1e-6)){
      e.preventDefault();message.textContent='Voor 3D heb je twee maten van 0,20 tot 30 meter nodig met maximaal drie decimalen.';return;
    }
    message.textContent='';
    if(!save('room',{w:Math.round(w),d:Math.round(d)})){
      e.preventDefault(); message.textContent='Je browser blokkeert de overdracht. ';
      const a=document.createElement('a');a.href=link.href.split('#')[0];a.textContent='Open de planner en vul de maten zelf in.';message.append(a);
    }else track('studio_enter');
  };
  const slot=$('#offerte-aanvraag');
  if(!slot||location.hash!=='#offerte-aanvraag')return;
  const p=take('quote');
  if(!plan(p))return;
  slot.dataset.studio='1';
  const note=document.createElement('div');
  note.className='studio-note';
  note.textContent='Je legplan voor laminaat · '+fmt(p.area)+' m² netto · '+woods[p.wood]+', zonder reserve. Open het formulier om deze gegevens over te nemen.';
  slot.prepend(note);
  const partner=document.querySelector('.offerte-shortcut-partner');
  if(partner)slot.querySelector('[data-offerte-open]')?.after(partner);
  const watch=new MutationObserver(()=>{
    const form=slot.querySelector('form.lead-form');
    if(!form)return;
    watch.disconnect();
    const apply=document.createElement('button');
    apply.type='button';apply.className='studio-apply';apply.textContent='Neem gegevens over';
    const feedback=document.createElement('p');feedback.setAttribute('role','status');
    note.textContent='Laminaat · '+fmt(p.area)+' m² netto · '+woods[p.wood]+', zonder reserve. De voorbeeldtint komt in de toelichting bij de volgende stap. Je kunt alles aanpassen.';
    note.append(apply,feedback);form.before(note);apply.focus({preventScroll:true});
    apply.onclick=()=>{
      if(Date.now()<p.time||Date.now()-p.time>=600000){feedback.textContent='Dit legplan is verlopen. Controleer je maten en vul ze zelf in.';return}
      const field=key=>form.querySelector('[name="'+key+'"]:not(:disabled)');
      const area=field('surface_floor'),comment=field('comments');
      const mats=[...form.querySelectorAll('input[type=checkbox][name=materials]')];
      const material=mats.find(x=>!x.disabled&&x.closest('label')?.textContent.trim()==='Laminaat');
      const changed=[];
      const update=(el,value)=>{
        if(!el||el.value||el.readOnly||(el.name!=='comments'&&el.closest('[hidden]')))return false;
        el.value=value;
        if(!el.value||!el.validity.valid){el.value='';return false}
        for(const t of ['input','change'])el.dispatchEvent(new Event(t,{bubbles:true}));
        return true;
      };
      if(area?.type==='number'&&p.area<Number(area.min)){
        feedback.textContent='Dit formulier vraagt minimaal '+fmt(Number(area.min))+' m². Controleer je netto oppervlakte. Er is niets ingevuld.';return;
      }
      if(area?.type==='number'&&update(area,String(Math.round(p.area*100)/100)))changed.push('oppervlakte');
      if(material&&!mats.some(x=>x.checked)&&!material.closest('[hidden]')){material.click();if(material.checked)changed.push('laminaat')}
      if(comment?.tagName==='TEXTAREA'&&update(comment,'Gewenste uitstraling van het laminaat (voorbeeldkleur): '+woods[p.wood]+'.'))changed.push('houttint');
      feedback.textContent=(changed.length?'Ingevuld — '+changed.join(', ')+'. ':'Geen velden ingevuld. ')+'Controleer de gegevens. Bestaande keuzes blijven staan.';
    };
  });watch.observe(slot,{childList:true,subtree:true});
  return;
}
const dialog=$('#studio');
if(!dialog)return;
const status=$('#resultaat'),quote=$('#offerte'),message=$('#bericht');
let current,frame,timeout,tint,selection=0,opener;
const options=[...document.querySelectorAll('[data-tint]')];
for(const option of options)option.onclick=async()=>{
  const id=option.dataset.tint, serial=++selection;
  const image=new Image();
  image.src=id==='naturel'?'kamer.webp':id+'.webp';
  try{await image.decode()}catch{if(serial===selection)message.textContent='Deze kleur kon niet worden geladen.';return}
  if(serial!==selection||dialog.open)return;
  message.textContent='';tint=id;
  $('#kamer').src=image.src;
  $('#kamer').alt='Woonkamer met laminaat in de tint '+woods[id];
  $('#tint').textContent=woods[id];
  for(const button of options)button.setAttribute('aria-pressed',String(option===button));
};
const prices=$('#prijzen');
let priceBlocked=true, editingPrices=false;
function syncActions(){
  prices.disabled=priceBlocked||!current;
  quote.disabled=editingPrices||!current;
}
prices.onclick=()=>frame?.dispatchEvent(new Event('vloer-prijzen'));
function disable(text){prices.disabled=true;current=null;quote.disabled=true;status.textContent=text}
// Eén stap voor de planner. Geen maten of invoer in URL of geschiedenis.
const floorKey='krtVloerNL';
let origin,leaving=false;
function finish(){
  if(!dialog.open)return;
  clearTimeout(timeout);
  dialog.close();
  priceBlocked=true;editingPrices=false;disable('Planner laden…');
  frame?.remove();frame=null;tint=null;
  opener?.focus({preventScroll:true});
  if(origin)window.scrollTo({top:origin.y,left:origin.x,behavior:'instant'});
}
function close(){
  if(leaving||!dialog.open)return;
  if(history.state?.[floorKey]){
    leaving=true;
    history.back();
  }else finish();
}
function open(example=false,restore=false,fromLink=false){
  if(dialog.open||leaving)return;
  message.textContent='';
  const room=restore?null:example?{w:5000,d:4000}:fromLink?take('room'):null;
  if(room&&(!valid(room.w)||!valid(room.d))){message.textContent='Controleer de maten in de calculator.';return}
  opener=$(example?'#voorbeeld':'#start');
  origin={x:scrollX,y:scrollY};
  if(!restore){
    const state={...history.state,[floorKey]:opener.id};
    history.pushState(state,'',fromLink?'#planner':location.href);
  }
  frame=document.createElement('iframe');frame.title='Ontwerp en legplan';frame.room=room;frame.tint=restore?null:example?$('.tinten [aria-pressed=true]').dataset.tint:room?null:tint;
  frame.addEventListener('prijsstatus',e=>{
    if(e.target!==frame)return;
    const {editing,blocked,filled}=e.detail;
    priceBlocked=blocked;editingPrices=editing;
    prices.querySelector('span').textContent=filled?'Prijzen aanpassen':'Prijzen invullen';
    syncActions();
  });
  frame.addEventListener('studio-update',e=>{
    if(e.target!==frame)return;
    const p=e.detail;
    if(p?.name==='invalidField'){disable('Controleer de invoer');return}
    if(p?.name==='invalid'){close();message.textContent='Deze maten passen niet in de planner. Controleer de invoer.';return}
    if(p?.name){
      if(/^studio_(use|calculate|download_(png|pdf|json|csv))$/.test(p.name))track(p.name);
      return;
    }
    if(!plan(p)){disable('Wacht op de berekening');return}
    clearTimeout(timeout);current=p;syncActions();
    status.textContent=summary(p);
  });
  frame.src='studio/';
  dialog.showModal();$('#werk').append(frame);
  timeout=setTimeout(()=>{if(!current&&status.textContent==='Planner laden…')status.textContent='Laden lukt niet? Ga terug naar Laminaat berekenen.'},15000);
  if(!restore)track('studio_open');
}
quote.onclick=()=>{
  if(!plan(current))return;
  track('studio_quote_click');
  if(!save('quote',current)&&!confirm('Neem zelf deze gegevens over: '+summary(current)+'. Naar het formulier?'))return;
  location.assign('/laminaat-berekenen/#offerte-aanvraag');
};
$('#sluit').onclick=close;
dialog.oncancel=e=>{e.preventDefault();close()};
$('#voorbeeld').onclick=()=>open(true);
$('#start').onclick=e=>{e.preventDefault();open()};
function deepLink(){
  if(dialog.open||location.hash!=='#planner')return;
  // De link uit Laminaat wordt het scherm boven de eigen landingspagina.
  history.replaceState(history.state,'',location.pathname+location.search);
  open(false,false,true);
}
window.addEventListener('popstate',()=>{
  leaving=false;
  const entry=history.state?.[floorKey];
  if(entry)open(entry==='voorbeeld',true);
  else if(dialog.open)finish();
  else deepLink();
});
if(history.state?.[floorKey])open(history.state[floorKey]==='voorbeeld',true);
else deepLink();

})();
(() => {
'use strict';
const by=id=>document.getElementById(id);
const tool=by('rekentool');
const nl=(x,n=3)=>x.toLocaleString('nl-NL',{maximumFractionDigits:n});
const money=x=>x.toLocaleString('nl-NL',{style:'currency',currency:'EUR'});
const decimal=v=>/^\d{1,9}([,.]\d{1,6})?$/.test(v.trim())?Number(v.replace(',','.')):NaN;
const eventAction=action=>window.dispatchEvent(new CustomEvent('klusrekentools:calculator-action',{detail:{action}}));
const carry='krt-eenmalig-v1';
function receive(dest){
  try{
    const entry=JSON.parse(sessionStorage.getItem(carry));
    if(entry?.dest!==dest)return;
    sessionStorage.removeItem(carry);
    if(Date.now()-entry.time<120000 && Number.isFinite(entry.value) && entry.value>0)return entry.value;
  }catch{}
}
function send(dest,value){
  try{sessionStorage.setItem(carry,JSON.stringify({dest,value,time:Date.now()}));}
  catch{alert('Tijdelijke opslag is geblokkeerd. Neem de uitkomst handmatig over.');return}
  location.assign('/'+dest+'/');
}
if(!tool){
  const paint=by('oppervlakte');
  if(paint){
    const value=receive('verf-berekenen');
    if(value){
      paint.value=String(value);paint.dispatchEvent(new Event('input',{bubbles:true}));
      paint.focus();
    }
  }
  return;
}
const id=tool.dataset.tool, form=by('rekensom'), fields=by('invoer'), result=by('uitkomst'), status=by('bericht');
const v=k=>by(k).value;
const track=what=>window.KlusAnalytics?.track(what,{calculator_id:id,market:'nl'});
let started=false,valid=false,lines=[],cost=null,net=null;
function problem(el,msg){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','fout');el.focus();throw new RangeError(msg)}
function read(el,optional=false,zero=false,negative=false){
  const raw=el.value.trim();
  if(optional&&!raw)return null;
  let x=negative&&raw.startsWith('-')?-decimal(raw.slice(1)):decimal(raw);
  if(!Number.isFinite(x)||Math.abs(x)>1000000||(!negative&&(x<0||(!zero&&x===0))))
    problem(el,'Controleer '+el.closest('label').firstChild.textContent.trim()+'. Vul een getal '+(negative?'':zero?'vanaf 0 ':'groter dan 0 ')+'in tot 1.000.000, zonder duizendtallen en met maximaal zes decimalen.');
  return x;
}
const num=(k,...args)=>read(by(k),...args);
const field=(key,label,val='',placeholder='')=>'<label>'+label+'<input autocomplete="off" inputmode="decimal" id="'+key+'" value="'+val+'" placeholder="'+placeholder+'"></label>';
const pick=(key,label,values)=>'<label>'+label+'<select id="'+key+'">'+values.split('|').map(s=>'<option>'+s+'</option>').join('')+'</select></label>';
const unit=(key,label,val,units='m|cm|mm')=>'<div class="kr-unit">'+field(key,label,val)+pick(key+'Unit','Eenheid',units)+'</div>';
const meters=k=>num(k)*({m:1,cm:.01,mm:.001})[v(k+'Unit')];
const sizes=()=>field('lengte','Lengte (m)','5')+field('breedte','Breedte (m)','4');
const options=(text,contents)=>'<details><summary>'+text+'</summary><div class="kr-grid">'+contents+'</div></details>';
const hint=t=>'<p class="kr-hint">'+t+'</p>';
function group(key,title,labels,defaults,minimum,step){
 return '<fieldset id="'+key+'"><legend>'+title+'</legend><div class="kr-rows" data-labels="'+labels+'" data-min="'+minimum+'"></div><button type="button" class="kr-text" data-add="'+key+'">+ '+step+'</button></fieldset>';
}
let idx=0;
function add(key,initial=[]){
 const rows=by(key).firstElementChild.nextElementSibling;
 const row=document.createElement('div');row.className='kr-row';idx++;
 row.innerHTML=rows.dataset.labels.split('|').map((label,i)=>field('maat'+idx+'_'+i,label,initial[i]??'')).join('')+'<button type="button" aria-label="Regel verwijderen" class="kr-remove">×</button>';
 rows.append(row);renumber(rows);return row;
}
function renumber(rows){
 [...rows.children].forEach((row,i)=>{
  const b=row.querySelector('button');b.disabled=rows.children.length<=Number(rows.dataset.min);
  b.setAttribute('aria-label',rows.parentNode.querySelector('legend').textContent+' '+(i+1)+' verwijderen');
 });
}
function sum(key,fn){return [...by(key).querySelectorAll('.kr-row')].reduce((s,r)=>s+fn(...[...r.querySelectorAll('input')].map(e=>read(e))),0)}
const square=(a,b)=>a*b;
const selectIndex=k=>by(k).selectedIndex;
function layout(){
 let html='',init=()=>{};
 switch(id){
 case 'radiator':
  html=sizes()+field('hoogte','Hoogte (m)','2,5')+pick('temp','Kamer (°C)','20|22|24')+
  pick('isol','Isolatie en glas','Goed, dubbel glas|Zeer goed, HR++|Gemiddeld, dubbel glas|Matig of enkel glas')+
  options('Vergelijk je radiator of vul een eigen factor in',field('factor','Eigen W/m³ (optioneel)')+hint('Een eigen factor vervangt de tabel voor isolatie en temperatuur.')+pick('regime','Aanvoer / retour (°C)','75 / 65|55 / 45|45 / 35')+field('afgifte','Vermogen fabrikant (W)')+hint('Gebruik alleen het vermogen bij de gekozen aanvoer, retour én kamertemperatuur. Laat dit vak anders leeg.'));
  break;
 case 'oppervlak':
  html=pick('vorm','Wat meet je?','Vloer|Wand|L-vorm')+hint('Meet in meters. Tel alleen vlakken op die elkaar niet overlappen.')+group('vlakken','Oppervlakken','Lengte (m)|Breedte of hoogte (m)',[],1,'Vlak toevoegen')+group('aftrek','Ramen, deuren of uitsparingen','Breedte (m)|Hoogte (m)',[],0,'Aftrek toevoegen');
  init=()=>add('vlakken',['5','4']);break;
 case 'inhoud':
  html=pick('materiaal','Waarvoor reken je?','Alleen volume|Zand|Grond|Beton')+unit('lengte','Lengte','5')+unit('breedte','Breedte','4')+
  unit('dikte','Hoogte of dikte','10','cm|mm|m')+group('lagen','Extra lagen op hetzelfde vlak','Laagdikte (cm)',[],0,'Laag toevoegen')+
  options('Toeslag en gewicht',field('toeslag','Extra volume (%)','0')+field('dicht','Dichtheid (kg/m³)')+hint('Gebruik voor alle lagen hetzelfde materiaal. Reken verschillende materialen apart uit.'));
  break;
 case 'egaline':
  html=group('zones','Vloerdelen','Oppervlak (m²)|Laagdikte (mm)',[],1,'Zone toevoegen')+field('verbruik','Verbruik (kg/m²/mm)','','Zie productblad')+field('zak','Zakgewicht (kg)','20')+field('prijs','Prijs per zak (€), optioneel')+
  options('Controleer de laagdikte',field('min','Minimum (mm)')+field('max','Maximum (mm)'));
  init=()=>add('zones',[String(receive('egaline-berekenen')||20).replace('.',','),'3']);break;
 case 'grind':
  html=pick('soort','Materiaal','Grind|Split')+pick('meet','Oppervlak bepalen','Oppervlakte invullen|Lengte en breedte')+
  '<div id="vlak">'+field('area','Oppervlak (m²)',String(receive('grind-berekenen')||12).replace('.',','))+'</div><div class="kr-grid" id="maten" hidden>'+sizes()+'</div>'+
  field('laag','Laagdikte (cm)','5')+field('dicht','Dichtheid (kg/m³), optioneel','','Zie leverancier')+
  options('Zakken en bigbags vergelijken',field('zak','Zakgewicht (kg)','25')+field('prijs','Zakprijs (€), optioneel')+unit('bag','Bigbag','1000','liter|kg|m³')+field('bagprijs','Prijs bigbag (€), optioneel'));
  break;
 case 'helling':
  html=unit('afstand','Horizontale afstand','4')+pick('modus','Bekende maat','Procent (%)|Hoogteverschil (cm)|Hoek (°)|Afschot (cm/m)')+field('helling','Helling (%)','2')+hint('Gebruik een minteken voor een daling. Meet de afstand horizontaal, niet langs de helling.');
  break;
 case 'dak':
  html=pick('daktype','Dakvorm','Plat dak|Lessenaarsdak|Symmetrisch zadeldak')+sizes()+hint('Lengte langs de goot en breedte tussen de buitenmuren, beide zonder overstek.')+
  '<div class="kr-grid" id="schuin" hidden>'+pick('bekend','Bekende maat','Dakhelling (°)|Stijging tot de nok (m)|Schuine lengte per zijde (m)')+field('maat','Dakhelling (°)','30')+'</div>'+
  options('Overstek en aftrek',field('kop','Per kopse kant (cm)','0')+field('goot','Per zijde in de breedte (cm)','0')+field('open','Totale aftrek (m²)','0')+hint('Meet het overstek horizontaal. Vul de schuine lengte of stijging in zonder overstek. Meet de aftrek op het dakvlak.'));
  break;
 }
 fields.innerHTML=html;init();
}
if(fields.hasAttribute('data-vast')){
 idx=fields.querySelectorAll('.kr-row').length;
 const key=id==='grind'?'area':id==='egaline'?'maat1_0':null;
 if(key){
  const area=receive(id+'-berekenen'),field=by(key);
  if(area&&field.value===field.defaultValue)field.value=String(area).replace('.',',');
 }
 by('rekensom').querySelector('[type=submit]').disabled=false;
}else layout();
function resetResult(){
 if(valid)status.textContent='Je invoer is gewijzigd. Bereken opnieuw voordat je de uitkomst bewaart.';
 valid=false;lines=[];cost=null;net=null;result.hidden=true;by('fout').textContent='';
 fields.querySelectorAll('[aria-invalid]').forEach(x=>{x.removeAttribute('aria-invalid');x.removeAttribute('aria-describedby')});
 if(!started){started=!!track('calculator_start')}
}
fields.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 resetResult();
 if(b.dataset.add)add(b.dataset.add).querySelector('input').focus();
 else{const rows=b.parentNode.parentNode;b.parentNode.remove();renumber(rows);rows.nextElementSibling.focus()}
});
form.addEventListener('input',resetResult);
form.addEventListener('change',e=>{
 resetResult();const k=e.target.id;
 if(k==='vorm'){
  const rows=by('vlakken').querySelector('.kr-rows');rows.dataset.min=selectIndex(k)===2?2:1;
  if(rows.children.length<Number(rows.dataset.min))add('vlakken');
  renumber(rows);
  by('vormTip').hidden=selectIndex(k)!==2;
 }
 if(k==='meet'){by('vlak').hidden=!!selectIndex(k);by('maten').hidden=!selectIndex(k)}
 if(k==='daktype')by('schuin').hidden=!selectIndex(k);
 if(k==='modus'||k==='bekend'){
  const input=by(k==='modus'?'helling':'maat');input.value='';
  input.parentNode.firstChild.textContent=v(k);
 }
 if(['temp','isol','regime'].includes(k))by('afgifte').value='';
 if(k.endsWith('Unit')&&k!=='bagUnit'){
  const input=by(k.slice(0,-4));const factor={m:1,cm:.01,mm:.001};
  const x=decimal(input.value);
  if(Number.isFinite(x))input.value=String(+(x*factor[e.target.dataset.old]/factor[v(k)]).toFixed(6)).replace('.',',');
  e.target.dataset.old=v(k);
 }
 if(k==='bagUnit'){by('bag').value='';by('bagprijs').value=''}
});
fields.querySelectorAll('select[id$=Unit]').forEach(el=>el.dataset.old=el.value);
if(id==='oppervlak')by('vorm').parentNode.insertAdjacentHTML('afterend','<p class="kr-hint" hidden id="vormTip">Splits de L bij de binnenhoek in twee rechthoeken. Het korte been begint waar het lange eindigt.</p>');
const ceil=x=>Math.ceil(x-Number.EPSILON*Math.abs(x)*4);
const fmt=x=>nl(x,6);
function output(main,rows){
 if(/^0(?:[ ,]|$)/.test(main)&&!main.startsWith('0,')&&id!=='helling')problem(fields.querySelector('input'),'De uitkomst is te klein om betrouwbaar te tonen. Controleer de eenheden.');
 if(rows.some(r=>/NaN|Infinity|∞/.test(r[1])))problem(fields.querySelector('input'),'Controleer de afmetingen.');
 by('hoofd').textContent=main;
 by('regels').replaceChildren();
 for(const [key,value] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=value;
  by('regels').append(dt,dd);
 }
}
function item(category,text){lines.push({category,text})}
function calc(){
 switch(id){
 case 'radiator':{
  const volume=num('lengte')*num('breedte')*num('hoogte'),i=selectIndex('isol'),t=selectIndex('temp');
  const factor=num('factor',true)??[55,45,65,85][i]+t*5;
  const need=volume*factor,w=num('afgifte',true);
  const rows=[['Inhoud',fmt(volume)+' m³'],['Rekenfactor',nl(factor)+' W/m³'],['Warmtevraag',nl(need/1000)+' kW']];
  if(!v('factor').trim())rows.push(['Bij 20 tot 24 °C',nl(volume*(factor-t*5))+' – '+nl(volume*(factor-t*5+10))+' W']);
  if(w!==null)rows.push(['Bij '+v('regime')+' / '+v('temp')+' °C',nl(w)+' W'],['Verschil met de raming',nl(Math.abs(w-need))+' W '+(w>=need?'over':'tekort')]);
  else rows.push(['Radiator vergelijken','Vul het vermogen uit de tabel van je fabrikant in.']);
  output(nl(need)+' W',rows);break;
 }
 case 'oppervlak':{
  const bruto=sum('vlakken',square),minus=sum('aftrek',square);net=+(bruto-minus).toFixed(6);
  if(net<=0)problem(by('aftrek').querySelector('input')||by('vlakken').querySelector('input'),'De netto oppervlakte moet groter zijn dan nul.');
  output(fmt(net)+' m²',[['Totaal',fmt(bruto)+' m²'],['Aftrek',fmt(minus)+' m²'],['Snijverlies','Nog niet meegerekend']]);break;
 }
 case 'inhoud':{
  const area=meters('lengte')*meters('breedte'),depth=meters('dikte')+sum('lagen',a=>a/100),volume=area*depth;
  const extra=num('toeslag',false,true),total=volume*(1+extra/100),density=num('dicht',true);
  const rows=[['Oppervlakte',fmt(area)+' m²'],['Totale dikte',fmt(depth)+' m'],['Zonder toeslag',fmt(volume)+' m³'],['Extra',nl(extra)+'%'],['Inclusief toeslag',fmt(total*1000)+' liter']];
  if(density)rows.push(['Gewicht',fmt(total*density)+' kg']);
  if(selectIndex('materiaal'))item(v('materiaal').toLowerCase(),v('materiaal')+' '+fmt(total)+' m³ incl. '+nl(extra)+'% toeslag');
  output(fmt(total)+' m³',rows);break;
 }
 case 'egaline':{
  const min=num('min',true,false),max=num('max',true);
  if(min&&max&&min>max)problem(by('max'),'De maximale laagdikte moet minstens gelijk zijn aan het minimum.');
  const rate=num('verbruik'),pack=num('zak'),price=num('prijs',true,true);
  let warn=false;
  const kg=sum('zones',(a,b)=>{if((min&&b<min)||(max&&b>max))warn=true;return a*b})*rate;
  const n=ceil(kg/pack);if(!Number.isSafeInteger(n))problem(by('zak'),'Controleer het zakgewicht en de hoeveelheid.');
  const rows=[['Nodig',fmt(kg)+' kg'],['Inkoop',fmt(n*pack)+' kg'],['Rest',fmt(n*pack-kg)+' kg']];
  if(warn)problem(by('zones').querySelector('input'),'Een laagdikte valt buiten de opgegeven productgrenzen. Controleer alle zones.');
  if(price!==null){cost=n*price;rows.push(['Materiaal',money(cost)])}
  item('egaline','Egaline '+nl(n)+' × '+fmt(pack)+' kg');
  output(nl(n)+(n===1?' zak':' zakken'),rows);break;
 }
 case 'grind':{
  const a=selectIndex('meet')?num('lengte')*num('breedte'):num('area'),vol=a*num('laag')/100,d=num('dicht',true);
  const rows=[['Oppervlak',fmt(a)+' m²'],['Inhoud',fmt(vol*1000)+' liter']];
  const compare=(name,needed,pack,u,price)=>{
   const count=ceil(needed/pack);if(!Number.isSafeInteger(count))problem(by('laag'),'Controleer de hoeveelheid en verpakking.');
   rows.push([name,nl(count)+' × '+fmt(pack)+' '+u],['Over bij '+name.toLowerCase(),fmt(count*pack-needed)+' '+u]);
   if(price!==null)rows.push(['Prijs '+name.toLowerCase(),money(count*price)]);
  };
  if(d){rows.push(['Per m²',fmt(vol*d/a)+' kg'],['Totaal',fmt(vol*d)+' kg']);compare('Zakken',vol*d,num('zak'),'kg',num('prijs',true,true))}
  else rows.push(['Gewicht en zakken','Vul de dichtheid van het product in.']);
  const u=v('bagUnit');
  if(u!=='kg'||d)compare('Bigbags',vol*(u==='liter'?1000:u==='kg'?d:1),num('bag'),u,num('bagprijs',true,true));
  item(v('soort').toLowerCase(),v('soort')+' '+fmt(vol)+' m³'+(d?' ('+fmt(vol*d)+' kg)':''));
  output(fmt(vol)+' m³',rows);break;
 }
 case 'helling':{
  const a=meters('afstand'),mode=selectIndex('modus'),x=num('helling',false,true,true);
  if(mode===2&&Math.abs(x)>=90)problem(by('helling'),'Kies een hoek tussen −90° en 90°, zonder de grenzen.');
  const ratio=mode===2?Math.tan(x*Math.PI/180):mode===1?x/(100*a):x/100;
  output(nl(ratio*100)+'%',[['Hoogteverschil',fmt(a*ratio*100)+' cm'],['Hoek',nl(Math.atan(ratio)*180/Math.PI)+'°'],['Per meter',fmt(ratio*100)+' cm/m'],['Schuine lengte',fmt(Math.hypot(a,a*ratio))+' m']]);break;
 }
 case 'dak':{
  const length=num('lengte'),width=num('breedte'),type=selectIndex('daktype'),sides=type===2?2:1,run=width/sides;
  let angle=0;
  if(type){
   const x=num('maat'),mode=selectIndex('bekend');
   if(mode===0&&x>=90)problem(by('maat'),'De helling moet kleiner zijn dan 90°.');
   if(mode===2&&x<=run)problem(by('maat'),'De schuine lengte moet groter zijn dan '+fmt(run)+' m.');
   angle=mode===0?x*Math.PI/180:mode===1?Math.atan(x/run):Math.acos(run/x);
  }
  const span=(width+2*num('goot',false,true)/100)/sides/Math.cos(angle);
  const total=span*(length+2*num('kop',false,true)/100)*sides,minus=num('open',false,true);
  if(minus>=total)problem(by('open'),'De aftrek moet kleiner zijn dan het hele dak.');
  output(nl(total-minus,2)+' m²',[['Dakhelling',nl(angle*180/Math.PI)+'°'],['Breedte per dakvlak incl. overstek',nl(span)+' m'],['Bruto per vlak',nl(total/sides,2)+' m²'],['Bruto totaal',nl(total,2)+' m²'],['Aftrek',nl(minus)+' m²']]);break;
 }
 }
}
form.addEventListener('submit',e=>{
 e.preventDefault();resetResult();
 try{calc()}catch(err){
  if(!(err instanceof RangeError))throw err;
  status.textContent='';by('fout').textContent=err.message;
  if(fields.querySelector('[aria-invalid]')?.closest('details')){fields.querySelector('[aria-invalid]').closest('details').open=true;fields.querySelector('[aria-invalid]').focus()}
  return;
 }
 status.textContent='';valid=true;result.hidden=false;by('bewaar').hidden=!lines.length;by('budget').hidden=!(cost>0&&cost<=99999999);
 by('resultaatkop').focus({preventScroll:true});result.scrollIntoView({block:'nearest'});
 track('calculator_result');eventAction('calculate');
});
by('bewaar').onclick=()=>{
 if(!valid||!lines.length)return;
 try{
  const response=window.KlusProjects.appendCalculation(localStorage,lines);
  status.textContent=response.added?'Toegevoegd aan je materiaallijst.':'Dit staat al op je lijst.';
  if(response.added)eventAction('save_to_project');
 }catch{status.textContent='Bewaren lukt niet. Controleer de lijst en de opslagruimte van je browser.'}
};
by('budget').onclick=()=>{if(valid&&cost)send('woningdossier',Math.round(cost*100)/100)};
result.querySelectorAll('[data-net]').forEach(b=>b.onclick=()=>{if(valid&&net)send(b.dataset.net,net)});
})();

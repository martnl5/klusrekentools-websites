(() => {
'use strict';
const $=id=>document.getElementById(id), form=$('inputs'), tool=form.dataset.tool, house=tool==='hauskosten';
const format=(v,d=2)=>v!==0&&Math.abs(v)<.5*10**-d?v.toLocaleString('de-DE',{maximumSignificantDigits:4}):v.toLocaleString('de-DE',{maximumFractionDigits:d});
const eur=v=>v.toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const text=(tag,value,cls,parent)=>{
 const node=document.createElement(tag);node.textContent=value;if(cls)node.className=cls;parent.append(node);return node;
};
const result=$('numbers');
function line(a,b){const row=text('div','','line',result);text('span',a,'',row);text('strong',b,'',row)}
function metric(a,b){text('span',a,'label',result);text('strong',b,'metric',result)}
function fail(e,msg){e.setAttribute('aria-invalid','true');throw {e,msg}}
function number(e,min=0,max=1000000,d=4){
 if(typeof e==='string')e=$(e);
 const raw=e.value.trim(),v=Number(raw.replace(',','.'));
 if(!new RegExp('^\\d+(?:[.,]\\d{1,'+d+'})?$').test(raw)||!Number.isFinite(v)||v<min||v>max)
 fail(e,'Bitte gib für „'+(e.getAttribute('aria-label')||e.labels[0].textContent.trim())+'“ eine Zahl von '+format(min,5)+' bis '+format(max)+' ein (max. '+d+' Nachkommastellen, ohne Tausenderpunkt).');
 return v;
}
const length=e=>number(e,.0001,10000);
const money=e=>Math.round(number(e,0,100000000,2)*100);
const all=s=>Array.from(form.querySelectorAll(s));
const rows=kind=>all('[data-kind="'+kind+'"]');
const input=(row,key)=>row.querySelector('[data-key="'+key+'"]');
const services=new Set();
function offers(){
 $('offers').replaceChildren();
 for(const id of services){const t=$('ad-'+id);if(t)$('offers').append(t.content.cloneNode(true))}
 $('advert').hidden=!$('offers').children.length;
}
function slope(){
 const x=length('run'),kind=$('mode').value,sign=$('direction').value==='down'?-1:1;
 const val=number('amount',0,kind==='angle'?89.99:100000);
 const ratio=kind==='angle'?Math.tan(val*Math.PI/180):kind==='percent'?val/100:val/100/x;
 const h=x*ratio,deg=Math.atan(ratio)*180/Math.PI;
 metric(h?(sign<0?'Gefälle · Höhenverlust':'Steigung · Höhengewinn'):'Waagerecht',format(h*100,4)+' cm');
 line('Neigung',format(ratio*100,4)+' %');line('Winkel',format(deg,3)+'°');line('Waagerechte Strecke',format(x,4)+' m');line('Schräge Länge',format(Math.hypot(x,h),4)+' m');
 const a=h&&sign<0?35:106,b=h&&sign<0?106:h?35:106;
 $('triangle').setAttribute('d','M18 '+a+' H246 V'+b+' Z');$('edge').setAttribute('d','M18 '+a+' L246 '+b);
 $('dx').textContent=format(x,4)+' m';$('dy').textContent=format(h*100,3)+' cm';$('figure').hidden=false;
}
function area(){
 const calc=r=>length(input(r,'x'))*length(input(r,'y'));
 const gross=rows('area').reduce((s,r)=>s+calc(r),0),deduct=rows('opening').reduce((s,r)=>s+calc(r),0);
 if(deduct>gross+1e-12*Math.max(gross,deduct))fail(input(rows('opening').at(-1),'x'),'Die Öffnungen sind größer als die Gesamtfläche. Bitte prüfe die Maße.');
 carry($('shape').value==='Wand'?0:gross-deduct,2,30);
 metric('Nettofläche',format(gross-deduct<=Number.EPSILON*gross*16?0:gross-deduct,4)+' m²');
 line('Bruttofläche',format(gross,4)+' m²');line('Abzüge',format(deduct,4)+' m²');
 line('Teilflächen',String(rows('area').length));text('small','Ohne Verschnitt. Gib im nächsten Rechner nur die Nettofläche ein.','',result);
}
function carry(amount,min,max){
 const a=$('carry');if(!a)return;
 a.onclick=()=>{try{const key='heimwerk.'+a.dataset.to;sessionStorage.removeItem(key);if(amount>=min&&amount<=max)sessionStorage.setItem(key,amount.toFixed(2))}catch{}};
}
function roof(){
 const type=$('roof').value,n=type==='gable'?2:1,angle=type==='flat'?0:number('angle',0,89);
 const l=length('long')+2*number('ends',0,100),w=length('wide')+2*number('sides',0,100);
 const slant=w/n/Math.cos(angle*Math.PI/180),total=l*slant*n;
 carry(angle>0?total:0,10,2000);
 metric('Bruttodachfläche',format(total)+' m²');line('Grundfläche mit Überstand',format(l*w)+' m²');
 line('Länge je Dachfläche',format(l,4)+' m');line('Breite entlang der Dachfläche',format(slant,4)+' m');
 for(let i=1;i<=n;i++)line('Dachfläche '+i,format(total/n)+' m²');
 text('small','Für Solarmodule nur die tatsächlich belegbare Fläche verwenden.','',result);
 services.add('dach');
}
function volume(){
 const m=id=>number(id,.0001,100000)/Number($(id+'Unit').value);
 const v=m('long')*m('wide')*m('deep');
 metric($('material').value,format(v,6)+' m³');line('Volumen in Litern',format(v*1000,3)+' l');
 if($('density').value.trim())line('Gewicht',format(v*number('density',.0001,100000))+' kg');
 else text('small','Für das Gewicht brauchst du die Dichte des gewählten Produkts.','',result);
}
const today=new Date(),yr=today.getFullYear(),month=yr*12+today.getMonth();
const dateFor=m=>Math.floor(m/12)+'-'+String(m%12+1).padStart(2,'0');
const dateLabel=m=>new Date(Math.floor(m/12),m%12,1).toLocaleDateString('de-DE',{month:'long',year:'numeric'});
const cash=cents=>eur(cents/100);
function budget(){
 const costs=rows('cost').map(r=>{
  const name=input(r,'name'),label=name?name.value.trim():r.dataset.title;
  if(!label)fail(name,'Bitte benenne die eigene Kostenposition.');
  return [label,money(input(r,'price'))*(input(r,'period').value==='year'?1:12)];
 });
 const annual=costs.reduce((sum,c)=>sum+c[1],0),loan=money('loan');
 let pool=money('pool'),monthly=0,outstanding=0,now=0;
 const jobs=rows('job').map(r=>{
  const n=input(r,'name'),name=n.value.trim(),d=input(r,'due'),cost=money(input(r,'price')),saved=money(input(r,'saved')),cat=input(r,'category');
  if(!name)fail(n,'Bitte benenne die Arbeit.');
  if(!/^(19|20|21)\d\d-(0[1-9]|1[0-2])$/.test(d.value))fail(d,'Bitte wähle einen Zielmonat zwischen 1900 und 2199.');
  const due=Number(d.value.slice(0,4))*12+Number(d.value.slice(5))-1;
  return {name,due,cost,saved,category:cat.selectedOptions[0].textContent,service:cat.value};
 }).sort((a,b)=>a.due-b.due);
 for(const j of jobs){
  j.used=Math.min(pool,Math.max(0,j.cost-j.saved));pool-=j.used;
  j.rest=Math.max(0,j.cost-j.saved-j.used);outstanding+=j.rest;
  j.months=j.due-month;j.rate=j.months>0?Math.ceil(j.rest/j.months):0;
  if(j.months<=0)now+=j.rest;
  monthly+=j.rate;services.add(j.service);
 }
 metric('Monatsbudget mit Rücklage',cash((annual+12*(loan+monthly))/12));
 line('Laufende Kosten pro Monat',cash(annual/12));line('Finanzierung pro Monat',cash(loan));line('Ausgaben pro Monat',cash(annual/12+loan));line('Sparraten pro Monat',cash(monthly));
 if(now)line('Zusätzlich sofort fällig',cash(now));
 text('h3','Jahresübersicht','',result);
 for(const [name,value] of costs)line(name,cash(value));
 line('Laufende Kosten pro Jahr',cash(annual));line('Finanzierung pro Jahr',cash(12*loan));line('Ausgaben pro Jahr',cash(annual+12*loan));
 const reserve=jobs.reduce((sum,j)=>sum+Math.min(j.rest,j.rate*12),0);
 line('Sparbeträge der nächsten 12 Monate',cash(reserve));line('Jahresbudget inkl. Sofortbedarf',cash(annual+12*loan+reserve+now));
 text('h3','Instandhaltungsrücklage','',result);line('Noch zu finanzieren',cash(outstanding));line('Allgemeiner Rücklagetopf',cash(money('pool')));line('Davon nicht verplant',cash(pool));
 if(jobs.length)text('h3','Nächste Arbeit: '+jobs[0].name+' · '+dateLabel(jobs[0].due),'',result);
 else text('p','Noch keine Arbeiten geplant.','',result);
 for(const j of jobs){
  const block=text('div','','ledger',result);
  text('strong',j.name+' · '+j.category,'',block);
  text('span',dateLabel(j.due)+' · '+cash(j.cost)+' geschätzt','',block);
  text('span','Gespart: '+cash(j.saved)+' · Aus dem Topf: '+cash(j.used)+' · Offen: '+cash(j.rest),'',block);
  text('strong',(!j.rest?'Vollständig angespart':j.months<=0?'Jetzt nötig: '+cash(j.rest):cash(j.rate)+' pro Monat · '+j.months+' Monate')+(j.months<0?' · Termin überschritten':j.months===0?' · Diesen Monat':''),'',block);
 }
 text('h3','Wartungsplan · '+yr+' bis '+(yr+4),'',result);
 function yearRow(title,list){
  line(title,cash(list.reduce((sum,j)=>sum+j.cost,0)));
  for(const j of list)text('small',dateLabel(j.due)+' · '+j.name+' · '+cash(j.cost),'',result);
 }
 yearRow('Überfällig',jobs.filter(j=>j.due<month));
 for(let y=yr;y<yr+5;y++)yearRow(String(y),jobs.filter(j=>j.due>=month&&Math.floor(j.due/12)===y));
 yearRow('Ab '+(yr+5),jobs.filter(j=>j.due>=(yr+5)*12));
 text('small','Der Plan zeigt vollständige Kosten. Bereits angesparte Beträge und Raten werden nicht noch einmal zum Budget addiert.','',result);
}
const renovation=!!$('choices');
const euro=v=>Math.round(v).toLocaleString('de-DE')+' €';
const range=(a,b)=>euro(a)+' bis '+euro(b);
const ten=n=>10*Math.round(n/10);
const chosen=id=>$(id).selectedOptions[0].textContent;
const fire=(name,data={})=>window.KlusAnalytics?.track(name,{calculator_id:tool,market:'de',...data});
let previous=null, description='', totalLabel='', seen=false;
function graph(values,labels){
 const svg=$('bar');svg.replaceChildren();
 const sum=values.reduce((a,b)=>a+b,0);let x=0;
 values.forEach((v,i)=>{
  const rect=document.createElementNS(svg.namespaceURI,'rect');
  const width=v*360/sum;
  for(const [k,val] of Object.entries({x,y:0,width,height:16,fill:['#ffcf50','#cfdaea','#fff','#ffc400'][i%4],stroke:'#0e1a2a'}))rect.setAttribute(k,val);
  svg.append(rect);x+=width;
 });
 svg.setAttribute('aria-label',labels.join(', '));$('figure').hidden=false;
 
}
function beginEstimate(label,value,details){
 description=details;totalLabel=value;metric(label,value);
 text('p',details,'estimateDetails',result);
 if(previous)line('Zum Vergleich · '+previous.description,previous.totalLabel);
}
function options(){
 if(!renovation)return;
 if(tool==='dachsanierung')$('bonus').hidden=$('insulation').value==='none';
 else{
  const part=$('scope').value==='part';
  $('partial').hidden=!part;$('complete').hidden=part;
 }
}
function setupEstimate(){
 const button=$('transfer'),key='heimwerk.'+tool;
 try{
  const value=sessionStorage.getItem(key);sessionStorage.removeItem(key);
  if(value&&Number.isFinite(+value)){
   button.hidden=false;button.textContent=format(+value,2)+' m² aus der Flächenberechnung übernehmen';
   button.onclick=()=>{$('area').value=value.replace('.',',');changed();$('area').focus()};
  }
 }catch{}
 form.onreset=()=>{previous=null;queueMicrotask(()=>{$('area').focus();changed()})};
 $('compare').onclick=()=>{
  if(render()){previous={description,totalLabel};render();$('area').focus()}
 };
 form.addEventListener('input',()=>fire('calculator_start'),{once:true});
 form.addEventListener('change',e=>{if(e.target.matches('select,input[type=checkbox]'))window.KlusAnalytics?.track('cta_click',{cta_name:'scenario_'+tool})});
 $('print').addEventListener('click',()=>{if(!$('err').textContent)window.KlusAnalytics?.track('cta_click',{cta_name:'print_'+tool})},true);
 $('advert').addEventListener('change',e=>{
  if(e.target.id!=='permission')return;
  const a=$('offers').querySelector('[data-awin]');
  if(e.target.checked){a.href=a.dataset.awin;a.dataset.partner='awin'}
  else{a.href=a.dataset.direct;a.dataset.partner='aroundhome'}
 });
 window.addEventListener('klusrekentools:consent',()=>{
  const el=$('advert'),r=el.getBoundingClientRect();
  if(!seen&&!el.hidden&&r.bottom>0&&r.top<innerHeight)seen=!!fire('materials_view');
 });
 if('IntersectionObserver' in window)new IntersectionObserver(items=>{
  if(!seen&&items.some(i=>i.isIntersecting)&&!$('advert').hidden){
   seen=!!fire('materials_view');
  }
 }).observe($('advert'));
}


function dachkosten(){
 const a=number('area',10,2000,2),windows=number('windows',0,20,2),gutter=number('gutter',0,200,2);
 if(!Number.isInteger(windows))fail($('windows'),'Bitte gib eine ganze Anzahl von Dachfenstern ein.');
 const ins=$('insulation').value,cover=$('cover').value;
 const parts=[
 ['Abbruch und Entsorgung',$('strip').checked?57*a:0],
 ['Lattung und Konterlattung',26*a],
 ['Unterspannbahn',ins.startsWith('auf')?0:14*a],
 ['Eindeckung ('+chosen('cover')+')',a*{ton:58,beton:52,faser:124,schiefer:151}[cover]],
 ['Dämmung ('+chosen('insulation')+')',a*{none:0,zwischen:42,aufholz:95,aufpir:126}[ins]],
 ['Gerüst',$('scaffold').checked?15*a:0],['Dachfenster ('+windows+' Stück)',windows*2960],
 ['Dachrinne ('+format(gutter)+' m)',152*gutter]].filter(p=>p[1]>0);
 const cents=parts.reduce((s,p)=>s+Math.round(100*p[1]),0),k=cents/100;
 beginEstimate('Richtwert Dachsanierung',euro(100*Math.round(cents/10000)),[format(a)+' m²',chosen('cover'),chosen('insulation'),$('strip').checked?'mit Abbruch':'ohne Abbruch',$('scaffold').checked?'mit Gerüst':'ohne Gerüst',windows+' Dachfenster',format(gutter)+' m Dachrinne'].join(' · '));
 line('Spanne',range(100*Math.floor(cents*3/40000),100*Math.ceil(cents*5/40000)));
 line('Pro m² Dachfläche',euro(k/a));
 text('h3','Kostenbestandteile','',result);
 graph(parts.map(p=>p[1]),parts.map(p=>p[0]+' '+euro(p[1])));
 parts.forEach(([name,v])=>line(name,eur(v)));line('Summe vor Rundung',eur(k));
 text('small','Brutto mit Arbeitslohn. BKI, 3. Quartal 2026. Gerüst nach enter.de. Dachform, Lage und Zustand des Dachstuhls beeinflussen den Preis. Stand 16.12.2026.','',result);
 if(ins==='none')text('p','Prüfe vor der Neueindeckung, ob der Wärmeschutz ausreicht. Bei mehr als 10 % der Bauteilgruppe kann ein U-Wert von höchstens 0,24 W/(m²·K) gelten. Die Voraussetzungen und Ausnahmen findest du unten.','',result);
 else{
  const plan=$('isfp').checked,eligible=Math.min(plan?60000:30000,k);
  text('h3','Mögliche Förderung (nicht abgezogen)','',result);
  line('BAFA-Beispiel '+(plan?'mit':'ohne')+' iSFP',euro(.15*eligible+.05*Math.max(0,eligible-30000)));
  text('small','Annahme für eine Wohneinheit: Alle angesetzten Kosten sind förderfähig und der Jahreshöchstbetrag ist noch frei. 15 % bis 30.000 €, mit gültigem iSFP bis 60.000 € und 5 Prozentpunkte extra nur auf den Anteil über 30.000 €. Die Dämmstärke allein belegt keine Förderfähigkeit. Lass die technischen Anforderungen vorab prüfen. Über den Zuschuss entscheidet das BAFA.','',result);
 }
 services.add('dachsanierung');
}


function badkosten(){
 const a=number('area',2,30,2),part=$('scope').value==='part';
 const parts=[],details=[format(a)+' m²',chosen('scope')];
 let low=0,high=0;
 function item(label,min,max){
  parts.push([label,ten(min),ten(max)]);low+=min;high+=max;
 }
 if(part){
  for(const [id,l,h] of [['tiles',2500*a/8,10000*a/8],['shower',4500,8500],['tub',2000,4500],['wc',800,1800],['basin',1200,3500],['radiator',500,1200]]){
   const el=$('p_'+id);
   if(el.checked){
    const label=el.closest('label').textContent;
    details.push(label);item(label,l,h);
   }
  }
  if(!parts.length)fail($('p_tiles'),'Bitte wähle mindestens eine Arbeit aus.');
  item('Entsorgungscontainer',250,500);
 }else{
  details.push(chosen('level'));
  const [l,h]={standard:[800,1200],gehoben:[1200,2000],luxus:[2000,3500]}[$('level').value];
  low=a*l;high=a*h;
  const labels=['Demontage und Entsorgung','Rohinstallation Wasser und Elektro','Trockenbau und Vorwand','Abdichtung und Fliesenlegen','Fliesenmaterial','Sanitärobjekte (WC, Dusche, Waschtisch)','Armaturen und Technik','Fertigmontage und Kleinteile'];
  // Restliche Zehner nach den größten Nachkommarestbeträgen verteilen.
  function allocate(sum,weights,base){
   const raw=weights.map(w=>sum*w/base/10),units=raw.map(Math.floor);
   const count=Math.round(sum/10)-units.reduce((s,n)=>s+n,0);
   raw.map((v,i)=>[i,v-units[i]]).sort((a,b)=>b[1]-a[1]).slice(0,count).forEach(([i])=>units[i]++);
   return units.map(v=>v*10);
  }
  const mins=allocate(low,[1000,1300,1000,1700,800,2200,700,900],9600);
  const maxs=allocate(high,[2000,3200,3000,4500,3500,7000,2800,2000],28000);
  labels.forEach((v,i)=>parts.push([v,mins[i],maxs[i]]));
  if($('old').checked){details.push('Altbau');item('Altbau-Zuschlag',low*2300/9600*.2,high*6200/28000*.4)}
  if($('floorheat').checked){details.push('elektrische Fußbodenheizung');item('Fußbodenheizung',100*a,200*a)}
 }
 const min=100*Math.floor(low/100+1e-9),max=100*Math.ceil(high/100-1e-9);
 beginEstimate('Kosten Badsanierung',range(min,max),details.join(' · '));
 line('Pro m² Badfläche',range(ten(min/a),ten(max/a)));
 line('Davon Handwerkerleistung','rund 60 % (Richtwert)');
 text('h3','Kostenbestandteile','',result);
 parts.forEach(([label,l,h])=>line(label,range(l,h)));
 text('small','Posten auf 10 € gerundet, Gesamtspanne nach außen auf 100 €. Brutto inklusive Handwerker. Preisbasis: Aroundhome, Februar 2026, abgeglichen mit toom Baumarkt. Zustand der Leitungen, Grundriss und Region können das Ergebnis deutlich verändern. Stand 16.12.2026.','',result);
 if(!part&&$('floorheat').checked)text('p','Der Elektroanschluss kann zusätzlich kosten.','',result);
 text('h3','Zuschüsse und Steuer (nicht abgezogen)','',result);
 text('small','Bei Pflegegrad 1 bis 5 sind auf Antrag bis zu 4.180 € pro Person und Maßnahme möglich, wenn der Umbau die häusliche Pflege ermöglicht, erheblich erleichtert oder ein selbstständigeres Leben erlaubt. Für begünstigte Arbeitskosten im eigenen Haushalt kann sich die Einkommensteuer um 20 % verringern, höchstens um 1.200 € pro Jahr. Voraussetzungen und Quellen siehe unten.','',result);
 const svg=$('bar'),tag=document.createElementNS(svg.namespaceURI,'rect');
 svg.replaceChildren();
 for(const [x,w,c] of [[0,360,'#536273'],[360*min/max,360*(max-min)/max,'#ffcf50']]){
  const r=tag.cloneNode();for(const [k,v] of Object.entries({x,y:0,width:w,height:16,fill:c}))r.setAttribute(k,v);svg.append(r);
 }
 svg.setAttribute('aria-label','Gelb: '+range(min,max)+' auf einer Skala von 0 bis '+euro(max));
 $('figure').hidden=false;
 services.add('badsanierung');
}

const actions={badsanierung:badkosten,dachsanierung:dachkosten,gefaelle:slope,quadratmeter:area,dachflaeche:roof,kubikmeter:volume,hauskosten:budget};
function render(submit=false){
 if($('carry'))$('carry').onclick=null;
 result.replaceChildren();services.clear();$('advert').hidden=true;$('figure').hidden=true;$('err').textContent='';
 all('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
 try{actions[tool]();offers()}catch(err){
  if(!err.e)throw err;
  $('err').textContent=err.msg;result.textContent=err.msg;
  if(submit)err.e.focus();return false;
 }
 if(submit){
  window.KlusAnalytics?.track('calculator_calculate',{calculator_id:tool});
  $('summary').focus();$('summary').scrollIntoView({block:'start'});
 }
 return true;
}
let count=0;
function add(kind,data={}){
 const row=$('tpl-'+kind).content.firstElementChild.cloneNode(true);
 row.dataset.kind=kind;
 for(const el of row.querySelectorAll('[data-key]')){
  el.id='field-'+(++count);
  if(el.dataset.key==='due')el.value=dateFor(month+60);
  if(typeof data[el.dataset.key]==='string')el.value=data[el.dataset.key];
 }
 $(kind+'List').append(row);return row;
}
const storeKey='heimwerkrechner.meinHaus.v1';
let saving=false;
function status(msg){$('saveState').textContent=msg}
function save(){
 if(!saving)return;
 const data={loan:$('loan').value,pool:$('pool').value};
 for(const k of ['job','cost'])data[k]=rows(k).map(r=>Object.fromEntries([...r.querySelectorAll('[data-key]')].map(e=>[e.dataset.key,e.value])));
 try{localStorage.setItem(storeKey,JSON.stringify(data));status('Auf diesem Gerät gespeichert. Änderungen werden automatisch gesichert.')}
 catch{saving=false;status('Speichern nicht möglich. Du kannst weiterrechnen und die Übersicht drucken.')}
}
function initHouse(){
 try{
  const raw=localStorage.getItem(storeKey);
  if(raw){
   const data=JSON.parse(raw);
   if(!Array.isArray(data.cost)||data.cost.length<5||!Array.isArray(data.job))throw Error();
   $('loan').value=data.loan;$('pool').value=data.pool;
   data.cost.forEach((v,i)=>{if(i<5){const r=rows('cost')[i];for(const k of ['price','period'])input(r,k).value=v[k]}else add('cost',v)});
   data.job.forEach(v=>add('job',v));saving=true;status('Dein lokal gespeicherter Plan ist geöffnet. Änderungen werden automatisch gesichert.');
  }
 }catch{status('Lokaler Speicher nicht verfügbar oder Daten nicht lesbar. Rechnen und Drucken sind weiterhin möglich.')}
 $('save').onclick=()=>{saving=true;save()};
 $('erase').onclick=()=>{
  if(!confirm('Alle Eingaben und den lokal gespeicherten Plan „Mein Haus“ löschen? Andere Projekte bleiben erhalten.'))return;
  saving=false;let ok=true;try{localStorage.removeItem(storeKey)}catch{ok=false}
  form.reset();$('jobList').replaceChildren();$('costList').replaceChildren();render();status(ok?'Mein Haus wurde gelöscht.':'Eingaben zurückgesetzt. Gespeicherte Daten konnten nicht gelöscht werden.');
 };
 $('example').onclick=()=>{
  if(rows('job').length&&!confirm('Die Dacharbeit als weitere Beispielposition hinzufügen?'))return;
  add('job',{name:'Dach erneuern',price:'12000',saved:'3000',category:'dach'});changed();
 };
}
function changed(){
 options();
 if(tool==='dachflaeche')$('angle').closest('label').hidden=$('roof').value==='flat';
 if(tool==='gefaelle')$('amountLabel').textContent=$('mode').selectedOptions[0].textContent;
 if(tool==='quadratmeter'){
  const shape=$('shape').value;
  if(shape==='L'&&rows('area').length===1)add('area');
  rows('area').forEach((r,i)=>{
   r.querySelector('legend').textContent=(shape==='Wand'?'Wand ':'Teilfläche ')+(i+1);
   r.querySelector('.dim').textContent=shape==='Wand'?'Höhe (m)':'Breite (m)';
   r.querySelector('button').hidden=rows('area').length<=(shape==='L'?2:1);
  });
 }
 if(house)save();render();
}
form.addEventListener('input',changed);
form.addEventListener('click',e=>{
 const k=e.target.dataset.add;
 if(k){const r=add(k);changed();r.querySelector('input').focus()}
 if(e.target.matches('.remove')){
  const row=e.target.closest('fieldset');
  if(house&&!confirm('Diese Position entfernen?'))return;
  const btn=form.querySelector('[data-add="'+row.dataset.kind+'"]');row.remove();changed();btn.focus();
 }
});
form.onsubmit=e=>{e.preventDefault();render(true)};
$('print').onclick=()=>{if(render())window.print();else form.querySelector('[aria-invalid]').focus()};
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-service]');if(!a)return;
 window.KlusAnalytics?.track('affiliate_click',{calculator_id:tool,market:'de',material_category:a.dataset.service,affiliate_partner:a.dataset.partner});
});
if(renovation)setupEstimate();
if(house)initHouse();
if(tool==='quadratmeter')add('area',{x:'5',y:'4'});
changed();
})();

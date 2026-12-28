import {prijsKeuze,overzicht,prijs} from './investering.js?v=sp271226c'
import {index,options as deviceOptions,finder,display} from './zoek.js?v=rv281226a'
import {placeField,connect} from './plaats.js?v=sp271226c'
import {localProvider} from './bronnen.js?v=sp271226c'
import {evaluate,today} from './kern.js?v=skdb80459b5092'
const {rules,sources,checked}=ISDE
const host=document.querySelector('#subcheck'), mode=host.dataset.mode
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const dutch=s=>new Date(s+'T12:00:00Z').toLocaleDateString('nl-NL',{dateStyle:'long'})
const num=n=>n.toLocaleString('nl-NL',{maximumFractionDigits:2}), money=n=>n==null?'Nog open':n.toLocaleString('nl-NL',{style:'currency',currency:'EUR'})
const start=()=>({role:'owner',home:'old',region:'',items:[],apply:today()<'2027-01-05'?'2027-01-05':today(),precise:false})
const item=id=>({id,date:today(),frames:'',code:''})
let state=start(),db={},example=false,last='',started=false
if(mode==='heat')state.items=[item('hybrid')]
const initialRoof=item('roof')
if(mode==='iso')state.items=[initialRoof]
const key='krt-isde-nl-1-'+mode
const $=s=>host.querySelector(s)
const event=(name,id)=>{
 if(window.KlusConsent?.getState()!=='granted')return
 const params={calculator_id:mode,lead_type:id||'isde'}
 if(location.hostname==='klusrekentools.nl')window.gtag?.('event',name,params)
 else (window.subsidieTest??=[]).push({event:name,...params})
}
const field=(obj,k,label,opt=null,type='text')=>{
 const v=obj[k],attr='data-field="'+k+'"'
 const html=opt?'<select '+attr+'>'+Object.entries(opt).map(([id,name])=>'<option value="'+esc(id)+'" '+(id===v?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>':'<input '+attr+' type="'+type+'" '+(type==='text'?'inputmode="decimal"'+(k==='cost'||k==='extra'?' placeholder="Optioneel"':''):'')+' value="'+esc(v)+'" '+(type==='checkbox'&&v?'checked':'')+'>'
 return '<label>'+(type==='checkbox'?html+label:label+html)+'</label>'
}
const check=(o,k,l)=>field(o,k,l,null,'checkbox'),date=(o,k,l)=>field(o,k,l,null,'date')
let step=1,expanded=false
const ids='roof floor hr triple cavity facade attic soil hybrid electric tank sun vent vacuum list euro'.split(' ')
const icon=id=>'<span aria-hidden="true" class="sk-art" style="background-position:'+ids.indexOf(id)%4*100/3+'% '+Math.floor(ids.indexOf(id)/4)*100/3+'%"></span>'
const primary=mode==='heat'?['hybrid','electric','tank','sun','roof','floor']:mode==='iso'?['roof','floor','hr','triple','cavity','facade']:['roof','floor','hr','triple','hybrid','electric']
const navKey='subcheck-'+mode
if(mode==='central'){
 history.replaceState({...history.state,[navKey]:1},'')
 window.addEventListener('popstate',e=>{
 const target=e.state?.[navKey]
 if(target)move(state.items.length?target:1,true)
 })
}
function move(n,restore=false){
 if(!restore&&mode==='central'&&n!==step)history.pushState({...history.state,[navKey]:n},'')
 step=n
 render()
 const top=$('.sk-steps')
 ;(n===3?$('#receipt'):top).focus({preventScroll:true})
 top.scrollIntoView({block:'start',behavior:'instant'})
}
function options(){
 const keys=[...new Set([...primary,...state.items.map(i=>i.id),...(expanded?Object.keys(rules):[])])]
 return keys.map(k=>'<button type="button" data-pick="'+k+'" aria-pressed="'+state.items.some(x=>x.id===k)+'">'+icon(k)+'<span>'+rules[k].title+'</span></button>').join('')
}
function panel(){
 const n=state.items.length
 return '<div class="sk-steps" tabindex="-1" aria-label="Stap '+step+' van 3">'+['Kiezen','Invullen','Uitkomst'].map((l,i)=>'<button data-action="step'+(i+1)+'" '+(i+1>step?'disabled':'')+(i+1===step?' aria-current="step"':'')+'><b>'+(i+1)+'</b>'+l+'</button>').join('')+'</div>'+
 '<div class="sk-start" '+(step!==1?'hidden':'')+'><div class="bar2"><h2>Wat wil je verbeteren?</h2>'+actions('example','Probeer een voorbeeld')+'</div><p>Kies één of meer maatregelen.</p><div class="choices">'+options()+'</div>'+actions('expand',expanded?'Minder tonen ↑':'Alle 14 maatregelen bekijken ↓')+
 '<div class="sk-next"><span role="status">'+(n?n+' gekozen':'Kies een maatregel')+'</span><button class="go" data-action="step2" '+(n?'':'disabled')+'>Verder →</button></div>'+actions('load','Open bewaard plan')+'</div>'
}
const actions=(id,l,cls='plain')=>'<button type="button" class="'+cls+'" data-action="'+id+'">'+l+'</button>'
const link=(url,l)=>'<a href="'+esc(url)+'">'+esc(l)+'</a>'
const sourceList={places:'CBS · Woonplaatsen 2026',budget:'RVO · budget en aanvragen',change:'RVO · overgang 2027',law:'Staatscourant 40906',nij:'SNN · Nij Begun'}
function inputs(x){
 const r=rules[x.id],glass=r.group==='glass'
 let html=(r.group?field(x,'area','Oppervlak (m²)'):'')+date(x,'date','Uitvoerdatum') +prijsKeuze(x)+'<div class="kostenveld" '+(x.estimate?'hidden':'')+'>'+field(x,'cost','Eigen prijs incl. btw en plaatsing (€)')+(x.partial?check(x,'completeCost','Het overgenomen bedrag is inclusief materiaal, btw en plaatsing'):'')+'</div>'
 if(r.group){

 if(glass&&x.id!=='hr')html+=field(x,'frames','Nieuwe isolerende kozijnen?',{'':'Nog onbekend',yes:'Ja',no:'Nee'})
 if(state.precise||x.rating!=null)html+=field(x,'rating',glass?'Ug (max. '+num(r.limit)+')':(x.id==='soil'?'Rd of Rbf':'Nieuwe Rd')+' (min. '+num(r.limit)+')')
 if(r.bio)html+=check(x,'bio','Biobased bonus bevestigd op de meldcodelijst')
 
 }else if(x.id==='vent'){
 html+=field(x,'system','Goedgekeurde nieuwe unit',{'':'Nog onbekend',co:'Centraal met ≥ 2 CO₂-sensoren',central:'Centrale WTW ≥ 85%, ≥ 125 m³/h',local:'Lokale WTW ≥ 80%, ≥ 80 m³/h'})
 }else{
 html+=field(x,'extra','Extra werk (€)')+'<label>Merk, model of meldcode<input type="search" data-filter placeholder="Bijv. KA32910"></label>'+field(x,'code','Apparaat',{'':'Kies een apparaat',...deviceOptions(x,r.kind)[0]})
 }
 if((x.date||'').startsWith('2027')&&(r.kind==='air'||(glass&&x.id!=='hr'&&x.frames==='yes')))html+=date(x,'buy',r.kind==='air'?'Aankoopdatum (leeg = aankoop in 2027)':'Aankoopdatum')+check(x,'proof','Bewijs van aankoop in 2026 aanwezig')
 if(r.kind==='air'&&x.date?.startsWith('2027'))html+=check(x,'smart','RVO bevestigt de slimme aansturing en ik heb deze bonus nog niet gehad')+'<small>Alleen boven 1 kW, bij aankoop in 2027 en eenmaal per locatie. Laat dit vak leeg bij twijfel.</small>'
 html+=check(x,'self','Ik voer dit zelf uit')
 let special=check(x,'prior','Al subsidie voor deze maatregel ontvangen')+(r.group&&!glass?check(x,'uf','UF-schuim gebruikt'):'')
 if(r.kind==='air'&&x.date?.startsWith('2026'))special+=check(x,'oldPurchase','Warmtepomp gekocht in 2024')
 if(state.precise)html+=check(x,'confirm','Ik heb product, meldcode, uitvoering en bewijs bij RVO gecontroleerd')
 if(x.blocked)html+=check(x,'blocked','Markeer als onzeker wegens eerdere bouwkundige controle. Vink alleen uit na hercontrole.')
 const help=r.group?'Vanaf '+r.min+' tot maximaal '+r.max+' m². '+(glass?'Tel de ramen inclusief kozijn op, zonder tussentijds af te ronden. Ug maximaal ':'Minimaal Rd ')+num(r.limit)+'. '+({attic:'Alleen een onverwarmde zolder zonder verwarmingsvoorziening.',facade:'Alleen de buitengevel.',soil:'Rbf mag ook.'}[x.id]||''):x.id==='vent'?'Eenmalig met isolatie. Controleer de volledige technische eisen.':'Controleer het exacte model. '+(r.kind==='air'?'Alleen de eerste warmtepomp.':'')
 return '<section data-id="'+x.id+'"><div class="bar2"><h3>'+icon(x.id)+r.title+'</h3>'+actions('remove','Verwijder')+'</div><small>'+help+' '+link(r.source,'Voorwaarden')+'</small><div class="pair subFields">'+html+'</div><details class="sk-special" '+(x.prior||x.uf||x.oldPurchase?'open':'')+'><summary>Bijzondere situatie <small>Eerdere subsidie'+(r.group&&!glass?' of UF-schuim':'')+(r.kind==='air'&&x.date?.startsWith('2026')?' of aankoop in 2024':'')+'</small></summary>'+special+'</details>'+finder(glass?0:r.group?1:x.id==='vent'?2:x.id==='sun'?4:3)+'</section>'
}
const control=fetch('/subsidies/controle.json',{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(10000)}).then(async r=>{
 if(!r.ok)throw Error()
 const data=await r.json()
 const dates=['Hoogrendementsglas','Isolatiematerialen','Ventilatie-units','Warmtepompen','Zonneboilers'].map(k=>data.checked[k]).sort()
 if(!dates.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&new Date(d).toISOString().slice(0,10)===d&&d<=today()))throw Error()
 const ok=data.warning===false&&dates[0]===dates[4]&&Date.parse(today())-Date.parse(dates[0])<=3*86400000
 const message=ok?'Laatste controle: '+dutch(dates[0]).replaceAll(' ',' '):'Update vertraagd. Laatste volledige controle: '+dutch(dates[0])+'. Controleer bij RVO.'
 return {ok,message}
}).catch(()=>({ok:false,message:'Laatste controle onbekend. Kijk bij RVO voor de actuele lijst.'}))
const availability=control.then(c=>c.message)
function refreshFinder(box,more=false,onlyChange=false){
 if(!db._meta||!box.rvoStatus)return
 const x=state.items.find(i=>i.id===box.closest('[data-id]')?.dataset.id)
 const now=today()
 const year=(x?x.date:now)?.slice(0,4)
 const ok=box.rvoStatus.ok&&now<=ISDE.until&&navigator.onLine!==false
 const message=navigator.onLine===false?'Offline. Controleer de actuele lijst bij RVO.':box.rvoStatus.message
 const context={year,ok,message,now,oldFrames:x?.frames==='no',north:state.region==='north',monument:!!state.monument,
  excluded:state.role!=='owner'||state.home!=='old'||!!(x?.self||x?.prior||ISDE.policy.disabled.includes(x?.id))}
 if(onlyChange&&JSON.stringify(context)===JSON.stringify(box.rvoCheck))return
 box.rvoCheck=context
 display(box,more)
}
function openFinder(box){
 if(!db._meta)products()
 control.then(c=>{box.rvoStatus=c;if(box.open&&box.isConnected)refreshFinder(box)})
}
let loading
function fillDevices(el,x,q='',reset=false){
 const sel=el.parentElement.nextElementSibling.querySelector('select')
 const [items,count]=deviceOptions(x,rules[x.id].kind,q)
 const exact=q.trim().toUpperCase()
 if(reset&&x.code!==exact){x.smart=false;const smartBox=el.closest('[data-id]').querySelector('[data-field=smart]');if(smartBox)smartBox.checked=false}
 if(reset)x.code=Object.hasOwn(items,exact)?exact:''
 if(x.code&&!Object.hasOwn(items,x.code)&&!reset&&db._meta?.retired?.[x.code]){
 items[x.code]=x.code+' '+db._meta.retired[x.code].name+' (vervallen)'
 }
 if(!Object.hasOwn(items,x.code))x.code=''
 sel.replaceChildren(new Option('Kies een apparaat',''),...Object.entries(items).map(([key,title])=>new Option(title,key)))
 sel.value=x.code
 let hint=el.parentElement.querySelector('small')
 if(!hint){hint=document.createElement('small');hint.role='status';el.parentElement.append(hint)}
 hint.textContent=x.code?'Gekozen: '+(db[x.code]||db._meta.retired[x.code]).name:count?count+' gevonden. '+(count>40?'Verfijn je zoekopdracht.':'Kies hieronder.'):'Geen passend apparaat. Controleer de RVO-lijst.'
}
async function products(){
 if(!Object.keys(db).length){
 if(!loading)loading=localProvider.devices().then(data=>{index(data);db=data}).catch(()=>{loading=null})
 await loading
 }
 for(const box of host.querySelectorAll('.rvo[open]')){
 if(db._meta)refreshFinder(box)
 else box.querySelector('.rv-check').textContent='Lijst niet geladen. Sluit de zoeker en open hem opnieuw, of kijk bij RVO.'
 }
 if(step===1||step===3)return
 if(!db._meta){$('#msg').textContent='Productlijst niet beschikbaar. Controleer je apparaat bij RVO.';return}
 for(const el of host.querySelectorAll('[data-filter]')){
 const x=state.items.find(i=>i.id===el.closest('[data-id]').dataset.id)
 fillDevices(el,x,el.value,!!el.value)
 }
 result()
}
host.addEventListener('toggle',e=>{
 if(e.target.matches('details.rvo[open]')){openFinder(e.target)}
},true)
function render(){
 const focus=document.activeElement,old=focus.closest('[data-id]')?.dataset.id
 const selector=focus.dataset.pick?'[data-pick="'+focus.dataset.pick+'"]':focus.dataset.field?(old?'[data-id="'+old+'"] ':'')+'[data-field="'+focus.dataset.field+'"]':null
 host.dataset.step=step
 host.innerHTML=panel()+(step===1?finder():'')+'<div class="work" '+(step===1?'hidden':'')+'><div class="paper" '+(step!==2?'hidden':'')+'>'+actions('step1','← Keuze wijzigen')+'<h2>Je woning</h2>'+
 '<div class="pair">'+field(state,'role','Wie vraagt aan?',{unknown:'Controle nodig',owner:'Eigenaar en bewoner',tenant:'Huurder',vve:'VvE gezamenlijk',landlord:'Verhuurder'})+placeField+
 '<details class="sk-house"><summary>'+esc(state.home==='old'?'Vóór 2019 gebouwd of tijdig vergund':'Controleer het bouwjaar')+'<small>Aanvraag '+esc(state.apply.split('-').reverse().join('-'))+(state.monument?' · monument':'')+' · Wijzigen</small></summary><div class="pair">'+field(state,'home','Woning en bouwjaar',{old:'Vóór 2019 of tijdig vergund',new:'Nieuwbouw of later gebouwd',unknown:'Ik weet het niet'})+date(state,'apply','Geplande aanvraag')+check(state,'monument','Het is een monument')+'</div><small>Tijdig betekent dat de vergunning vóór 1 juli 2018 is aangevraagd. We gaan uit van werk door een bedrijf aan de bestaande woning.</small></details>'+
 (example?'<p class="badge">Voorbeeld met ingevulde keuzes. Pas ze aan je eigen situatie aan.</p>':'')+check(state,'precise','Uitgebreide controle')+state.items.map(inputs).join('')+
 (state.items.length?'<div class="pair">'+field(state,'saving','Jaarbesparing (€), optioneel')+'</div>':'')+
 '<div class="bar2">'+actions('show','Bekijk mijn uitkomst →','go')+actions('reset','Wis alleen de invoer')+'</div><div class="bar2">'+actions('save','Bewaar op dit apparaat')+actions('forget','Verwijder bewaard plan')+actions('load','Open bewaard plan')+'</div><small id="msg" role="status"></small></div><div class="receipt" id="receipt" role="region" aria-label="Uitkomst subsidiecheck" tabindex="-1"></div></div>'
 $('#receipt').hidden=step!==3
 $('.paper [data-action=load]').remove();if(step===1) $('.sk-start').append($('#msg'))
 if(step===2)connect(host,state,result,ISDE.regionFor)
 result()
 if(selector&&step!==3)$(selector)?.focus({preventScroll:true})
 if(step===2){
 const note=document.createElement('small')
 note.className='rvo-status'
 $('.paper').append(note)
 availability.then(s=>{note.textContent=s})
 }
 if(step===2&&host.querySelector('[data-filter]'))products()
}
function result(){
 for(const box of host.querySelectorAll('.rvo[open]'))refreshFinder(box,false,true)
 const invalid=$('[aria-invalid=true]')
 const plan={...state,items:state.items.map(x=>({...x,rating:x.rating}))}
 const data=evaluate({...plan,items:plan.items.map(x=>(x.estimate||x.partial&&!x.completeCost)?{...x,cost:null}:x)},db);if(invalid){data.total=data.net=data.years=null}lastData=data;const {total,gross,net,gain,years,rows}=data
 const line=(l,v)=>'<div class="subline"><span>'+l+'</span><b>'+v+'</b></div>'
 let html='<div class="boven">'+actions('back','← Invoer wijzigen')+icon('euro')+'</div>'+(invalid?'<p role="alert">Controleer de gemarkeerde getallen. Gebruik voor decimalen een komma, bijvoorbeeld 12,5.</p>':'')+(example?'<div class="badge">Voorbeeldplan. Pas de invoer aan.</div>':'')
 if(state.items.some(x=>x.date?.startsWith('2027')&&['air','ground','water'].includes(db[x.code]?.kind)&&!x.buy))html+='<p>Uitgangspunt: aankoop in 2027, zonder overgangsrecht. Al in 2026 gekocht? Vul de aankoopdatum in.</p>'
 
 if(today()<='2026-12-31'&&state.items.some(x=>x.date>= '2024-12-17'&&x.date<='2024-12-31')) html+='<p class="note">RVO adviseert voor 17–31 december 2024 nog in 2026 aan te vragen. Bewaar de afwijzing wegens budget en vraag binnen 12 maanden na afwijzing opnieuw aan.</p>'
 if(state.apply<'2027-01-05'&&rows.length)html+='<p class="note">De gekozen aanvraagdatum ligt vóór de nieuwe openstelling. Controleer het loket en je termijn.</p>'
 if(!rows.length)html+='<p class="note">'+data.status+'</p>'+'<h3>Kies je eerste maatregel</h3><p>Vul daarna je oppervlakte of apparaat in. Met je offerte erbij zie je ook wat je zelf betaalt.</p>'
 else{
 if(!invalid)html+=overzicht(plan,data,db,mode,actions,icon)
 if(rows.some(a=>a.value!=null))html+='<p class="note">'+(total!=null&&today()<='2026-12-31'?'Controleer bij RVO of je aanvraagtermijn nog loopt en wat je bij een eerdere afwijzing kunt doen.':data.status)+'</p><small>Indicatie voor de landelijke ISDE'+(state.cityName?' · gemeente '+esc(state.cityName):'')+'. Producteisen, uitvoering, bewijs en budget bepalen of je in aanmerking komt. Alleen de verstrekker beslist. Gemeentelijke bedragen zijn niet meegeteld.</small>'
 if(rows.some(a=>a.smart))html+='<p>Controleer bij RVO of je model voldoet aan de eisen voor slimme aansturing.</p>'
 if(rows.some(a=>a.product&&db._meta?.retired?.[state.items.find(i=>i.id===a.id)?.code]))html+='<p>Historisch tarief uit 2026. Deze code is vervallen. Controleer je bewijsstukken bij RVO.</p>'
 if(state.saving>0)html+=line('Besparing per jaar',money(state.saving))+(years?line('Eenvoudige terugverdientijd',num(years)+' jaar')+'<small>Eigen bijdrage gedeeld door je jaarlijkse besparing, zonder rente of prijsverandering.</small>':'')
 if(rows.length>1||total!=null)html+='<h2 class="specificatie">Per maatregel</h2>'
 for(const a of rows){
 if(rows.length===1&&a.reason&&!invalid){if(a.source!==sources.nij)html+=link(a.source,'Bekijk de voorwaarden bij RVO');continue}
 const r=rules[a.id],x=state.items.find(i=>i.id===a.id),costs=prijs(x,db)
 html+='<section><h3>'+icon(a.id)+r.title+'</h3>'+(a.reason?'<p>'+a.reason+'</p>':'<b>'+money(a.value)+'</b><small>'+(a.single?num(a.m)+' m² × '+money(a.rate)+(a.gain?' × 2':'')+(a.extra?' + '+money(a.extra)+' biobased':'')+(a.rounded?' · glasoppervlak naar boven afgerond':'')+(a.capped?' · maximum bereikt':''):a.product?esc(a.product.name)+' '+esc(a.product.kw)+' · '+esc(state.items.find(x=>x.id===a.id)?.code):'Eenmalig bij isolatie')+(a.smart?' · inclusief € 200 slimme aansturing':'')+(a.early?' · overgangsrecht 2026':'')+'<br>Uitvoering '+dutch(a.date)+' · termijn tot '+dutch(a.limit)+'</small>')+(state.role==='owner'&&costs?'<small>'+(x.estimate?'Raming':'Ingevoerde kosten')+' '+[...new Set(costs)].map(money).join(' – ')+'</small>':'')+link(a.source,a.product?'Meldcode bij RVO':a.source===sources.nij?'Bekijk Nij Begun':'Controleer bij RVO')+'</section>'
 }
 if(rows.some(a=>a.value!=null))html+='<section><h3>Voor je aanvraag</h3><ul><li>Controleer de meldcode en termijnen.</li><li>Bewaar offerte, factuur, betaalbewijs en foto’s van de uitvoering.</li><li>Vraag na uitvoering aan bij RVO. Bewaar bij overgangsrecht ook het aankoopbewijs.</li></ul>'+actions('print','Afdrukken of als pdf bewaren')+' '+actions('back','Invoer wijzigen')+'</section>'
 if(mode==='central')html+='<section class="noPrint routes"><h3>Verder rekenen</h3>'+(rows.some(r=>rules[r.id].group)?link('/isolatie-berekenen/','Besparing op isolatie en glas berekenen'):'')+(rows.some(r=>rules[r.id].kind==='air')?link('/warmtepomp-berekenen/','Vermogen en verbruik van je warmtepomp'):'')+link('/woningdossier/','Onderhoud en maandbedrag plannen')+'</section>'
 }
 if(!rows.some(a=>a.value!=null))html+='<div>'+actions('print','Afdrukken of als pdf bewaren')+'</div>'
 if(rows.some(a=>a.product))html+='<small class="rvo-status"></small>'
 const local=localProvider.regional()
 if(rows.length&&state.role==='owner')html+='<section><small>'+local.message+' '+link(local.url,'Lokale regelingen zoeken')+'</small></section>'
 $('#receipt').innerHTML=html+'<div class="refs"><strong>Bronnen · regels gecontroleerd op '+dutch(checked)+'</strong>'+Object.entries(sourceList).map(([k,l])=>link(sources[k],l)).join('')+'</div>'
 const note=$('#receipt .rvo-status')
 if(note)availability.then(s=>{note.textContent=s})
 observer.disconnect()
 if(step===3)host.querySelectorAll('#ad [data-quote]').forEach(a=>observer.observe(a))
}
let lastData
const seen=new Set(),geschat=new Set()
const resultsSeen=new Set()
const observer=new IntersectionObserver(entries=>{
 for(const {isIntersecting,target} of entries){
 const id=target.dataset.quote
 if(isIntersecting&&target.isConnected&&started&&!seen.has(id)&&window.KlusConsent?.getState()==='granted'){
 event('subsidie_offerte_zichtbaar',id);seen.add(id)
 }
 }
},{threshold:0.5})
function user(e){
 if(!e.isTrusted)return
 if(!started){started=true;event('subsidie_start')}
}
host.addEventListener('input',e=>{
 if(!e.target.closest('.rvo'))user(e)
 const el=e.target,k=el.dataset.field,id=el.closest('[data-id]')?.dataset.id
 const x=id?state.items.find(i=>i.id===id):state
 if(el.closest('.rvo')){refreshFinder(el.closest('.rvo'));return}
 if(el.hasAttribute('data-filter')){
 fillDevices(el,x,el.value,true);result();return
 }
 if(!k)return
 if(x===initialRoof)initialRoof.edited=true
 if(k==='role'){state.role=el.value;$('#plaats')?.dispatchEvent(new Event('rolechange'));result();return}
 let val=el.type==='checkbox'?el.checked:el.value
 if(el.type==='text'){
 const cash=['cost','extra','saving'].includes(k)
 if((cash||k==='area')&&/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})?$/.test(val))val=val.replaceAll('.','')
 const valid=(cash?/^\d+(?:[.,]\d{1,2})?$/:/^\d+(?:[.,]\d{1,4})?$/).test(val)&&Number(val.replace(',','.'))<1e9&&(k!=='cost'||Number(val.replace(',','.'))>0)
 el.setAttribute('aria-invalid',!!val&&!valid)
 el.setCustomValidity(!val||valid?'':'Controleer het getal. Vul kosten in zoals 1.800,50.')
 $('#msg').textContent=el.validationMessage
 val=valid?Number(val.replace(',','.')):null
 }
 x[k]=val
 if(k==='cost'&&x.partial){x.completeCost=false;el.closest('.kostenveld').querySelector('[data-field=completeCost]').checked=false}
 if(k==='estimate'){
 const box=el.closest('[data-id]').querySelector('.kostenveld')
 box.hidden=val
 const cost=box.querySelector('input')
 if(val){cost.removeAttribute('aria-invalid');cost.setCustomValidity('');cost.value=x.cost??'';$('#msg').textContent=''}
 if(val&&e.isTrusted&&!geschat.has(id)&&window.KlusConsent?.getState()==='granted'){
 geschat.add(id);event('subsidie_schatting',id)
 }
 }
 if(k==='apply')state.manualApply=true
 if(k==='buy'&&db._meta?.retired){const search=el.closest('[data-id]').querySelector('[data-filter]');if(search)fillDevices(search,x,search.value,false)}
 if(k==='date'&&!state.manualApply)state.apply=[start().apply,...state.items.map(t=>t.date||'')].sort().at(-1)
 if(k==='code'){
 x.smart=false
 const smartBox=el.closest('[data-id]').querySelector('[data-field=smart]');if(smartBox)smartBox.checked=false
 const field=el.closest('[data-id]').querySelector('[data-filter]')
 fillDevices(field,x,field.value)
 }
 if(['apply','home','monument'].includes(k)){
 $('.sk-house summary').innerHTML=esc(state.home==='old'?'Vóór 2019 gebouwd of tijdig vergund':'Controleer het bouwjaar')+'<small>Aanvraag '+esc(state.apply.split('-').reverse().join('-'))+(state.monument?' · monument':'')+' · Wijzigen</small>'
 }
 if(['precise','frames'].includes(k))render();else result()
})
host.addEventListener('change',e=>{if(e.target.dataset.field==='date')render()})
host.addEventListener('click',async e=>{
 const el=e.target.closest('button,a')
 if(!el)return
 if(el.dataset.pick||['example','show','load','step2'].includes(el.dataset.action))user(e)
 if(el.closest('.rvo')){
 const box=el.closest('.rvo')
 if(el.hasAttribute('data-list')){
  box.querySelectorAll('[data-list]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===el)))
  refreshFinder(box)
 }
 if(el.hasAttribute('data-more'))refreshFinder(box,true)
 return
 }
 if(el.dataset.quote&&e.isTrusted&&window.KlusConsent?.getState()==='granted'){
 const dienst=el.dataset.quote
 event('subsidie_offerte_route',dienst)
 if(mode!=='central')host.dispatchEvent(new CustomEvent('offertekeuze',{detail:dienst}))
 else {
 // Een nieuw tabblad met noopener deelt geen sessionStorage. Geen invoer in de URL.
 const sleutel='krt-offerteklik-'+dienst, tijd=String(Date.now())
 try{
 localStorage.setItem(sleutel,tijd)
 setTimeout(()=>{try{if(localStorage.getItem(sleutel)===tijd)localStorage.removeItem(sleutel)}catch{}},30000)
 }catch{}
 }
 }
 const id=el.dataset.pick,a=el.dataset.action
 if(id){
 state.items=state.items.some(t=>t.id===id)?state.items.filter(t=>t.id!==id):[...state.items,item(id)]
 if(e.isTrusted&&state.items.some(t=>t.id===id)){
 event('subsidie_keuze',id)
 if(state.items.length>1)event('subsidie_combinatie',id)
 }
 render()
 }
 if(a==='herstel'||a==='kosten'||el.dataset.add){
 const add=el.dataset.add
 if(add&&Object.hasOwn(rules,add)&&!state.items.some(i=>i.id===add)){
 state.items.push(item(add))
 if(e.isTrusted){event('subsidie_keuze',add);event('subsidie_combinatie',add)}
 }
 const issue=a==='herstel'&&lastData.rows.find(row=>row.reason)
 const x=add?state.items.at(-1):issue?state.items.find(t=>t.id===issue.id):state.items.find(t=>!prijs(t,db))
 move(2)
 const section=$('[data-id="'+x?.id+'"]')
 const input=issue?(section?.querySelector('[data-field=area],[data-filter],[data-field=system]')||section?.querySelector('[data-field=date]')):section?.querySelector(add?'[data-field=area]':x?.estimate?'[data-field=estimate]':'[data-field=cost]')
 if(input){section.scrollIntoView({block:'start',behavior:'instant'});input.focus({preventScroll:true})}
 }
 if(a==='step1'||a==='step2'){
 if(a==='step2'&&!state.items.length)return
 move(Number(a.at(-1)))
 }
 if(a==='expand'){expanded=!expanded;render();$('[data-action=expand]').focus()}
 if(a==='remove'){const k=el.closest('[data-id]').dataset.id;state.items=state.items.filter(x=>x.id!==k);state.items.length?render():move(1)}
 if(a==='example'){
 if(!example&&state.items.some(x=>x.area!=null||x.code||x.cost!=null||x.system||state.place||state.saving)&&!confirm('Je invoer vervangen door het voorbeeld?'))return
 state=start();state.place='Utrecht';example=true
 state.items=mode==='heat'?[{...item('hybrid'),date:'2026-12-01',code:'KA32910'}]:[{...item('roof'),area:40,date:'2026-12-01'},{...item('floor'),area:30,date:'2026-12-01'}]
 move(2)
 }
 if(a==='show'){
 if(!db._meta&&loading&&$('[data-filter]')){await loading;if(step!==2)return}
 if(!state.manualApply)state.apply=[start().apply,...state.items.map(t=>t.date||'')].sort().at(-1)
 const region=$('#plaats')
 if(!state.region&&(region.value.trim()||state.role==='owner'&&state.items.some(x=>rules[x.id].group||x.id==='vent'))){
 region.setCustomValidity('Vul je woonplaats of gemeente in en kies bij twijfel uit de lijst.')
 region.reportValidity();region.focus();return
 }
 if($('[aria-invalid=true]')){$('[aria-invalid=true]').reportValidity();return}move(3);const signature=JSON.stringify(state);if(e.isTrusted&&window.KlusConsent?.getState()==='granted'&&!resultsSeen.has(signature)){resultsSeen.add(signature);if(lastData.total!=null)event('subsidie_berekend');event('subsidie_resultaat')}}
 if(a==='back')move(2)
 if(a==='print'){if(e.isTrusted)event('subsidie_afdruk_open');window.print()}
 if(a==='reset'){expanded=false;state=start();example=false;move(1);$('#msg').textContent='Invoer gewist. Een eventueel bewaard plan blijft staan.'}
 if(['save','load','forget'].includes(a)){
 try{
 if(a==='forget'){
 if(!localStorage.getItem(key)){$('#msg').textContent='Geen plan bewaard in deze browser.';return}
 if(confirm('Het bewaarde plan verwijderen? Je huidige invoer blijft staan.')){
 localStorage.removeItem(key);$('#msg').textContent='Bewaard plan verwijderd.'
 }
 }
 if(a==='save'){if($('[aria-invalid=true]')){$('[aria-invalid=true]').reportValidity();return}if(localStorage.getItem(key)&&!confirm('Het bewaarde plan op dit apparaat vervangen?'))return;localStorage.setItem(key,JSON.stringify({state:{...state,place:state.cityName||''},example}));$('#msg').textContent='Bewaard in deze browser. Met ‘Verwijder bewaard plan’ kun je het later verwijderen.';if(e.isTrusted)event('subsidie_bewaren')}
 if(a==='load'){
 const v=JSON.parse(localStorage.getItem(key))
 if(!v){$('#msg').textContent='Geen plan bewaard in deze browser.';return}
 const t=v.state
 if(!t||!Array.isArray(t.items)||!['owner','unknown','tenant','vve','landlord'].includes(t.role)||typeof t.apply!=='string'||typeof t.home!=='string'||typeof t.precise!=='boolean'||typeof (t.place??'')!=='string'||!t.items.every(x=>x&&Object.hasOwn(rules,x.id)&&typeof x.date==='string'&&typeof x.code==='string'&&['area','rating','cost','extra'].every(f=>x[f]==null||Number.isFinite(x[f])&&x[f]>=0)))throw Error()
 state=v.state;state.region='';example=v.example;move(state.items.length?2:1)
 }
 }catch{$('#msg').textContent='Opslag niet beschikbaar. Je kunt wel verder rekenen.'}
 }
})
render()
if(mode!=='central'){
 let latest=host.lastPlan
 const btn=document.createElement('button')
 btn.type='button';btn.className='go';btn.style.marginBottom='16px'
 btn.innerText='Neem mijn berekening over →';btn.hidden=!latest
 host.before(btn)
 document.addEventListener('plan-ready',e=>{latest=e.detail;btn.hidden=false})
 document.querySelector(mode==='heat'?'#heatPumpForm':'#insulationGlassForm').addEventListener('input',()=>{btn.hidden=true})
 btn.onclick=e=>{
 user(e)
 const {input:i,result:r}=latest
 const heat=mode==='heat'
 const id=heat?(!i.allElectric?'hybrid':'electric'):i.scenario==='glazing'?(i.newGlassType==='hrPlusPlus'?'hr':i.newGlassType):i.scenario
 if(!rules[id]){$('#msg').textContent='Controleer dit type handmatig.';return}
 if(state.items.some(t=>(t.id===id||heat&&rules[t.id].kind==='air')&&(t.area!=null||t.code||t.cost!=null||t.estimate))&&!confirm('De bestaande invoer voor deze maatregel vervangen?'))return
 const previousGlass=!heat&&rules[id].group==='glass'&&state.items.filter(t=>rules[t.id].group==='glass'&&t.id!==id)
 const replaceGlass=previousGlass?.length&&confirm('Wil je '+previousGlass.map(t=>rules[t.id].title).join(' en ')+' vervangen door '+rules[id].title+'? Kies OK om te vervangen of Annuleren om beide soorten glas te behouden.')
 const a=item(id)
 if(!heat){
 if(i.scenario==="glazing")a.frames=i.hasNewFrames?"yes":"no"
 if(i.assessSubsidy && 'executionDate' in i){
 a.date=i.executionDate||''
 if(a.frames==='yes'&&a.date.startsWith('2027-')&&id!=='hr'){a.buy=i.purchaseDate||'';a.proof=i.glassProof===true}
 if(!state.manualApply)state.apply=[start().apply,a.date,...state.items.filter(x=>x.id!==id).map(x=>x.date||'')].sort().at(-1)
 }
 if(i.assessSubsidy&&['ineligible','needsReview'].includes(r.subsidyStatus)){a.blocked=true}
 a.area=i.assessSubsidy?i.subsidyAreaM2:i.netAreaM2
 a.cost=r.grossInvestment==null?null:Math.round(r.grossInvestment*100)/100
 a.partial=a.cost!=null&&(!(i.laborCost>0)||!(i.materialPricePerM2>0))
 a.self=i.installedByCompany==='no'
 a.bio=i.biobasedBonusEligible
 a.prior=i.priorSubsidy==='yes'
 a.uf=i.ufFoam==='yes'
 a.rating=i.scenario==='glazing'?i.newGlassUValue:r.addedRd
 if(i.snnRoute==='yes'&&state.region!=='north'){state.region='';state.place='';state.city='';state.cityName=''}
 if(i.monument==='yes')state.monument=true
 if(i.existingHome==='no')state.home='new'
 if(i.ownerOccupant==='no')state.role='unknown'
 }
 const saving=heat?r.yearlyCostDifference:r.annualSavingEuro
 state.saving=saving>0?Math.round(saving*100)/100:null
 state.items=[a,...state.items.filter(t=>(!replaceGlass||rules[t.id].group!=='glass')&&(t!==initialRoof||initialRoof.edited)&&t.id!==id&&(!heat||rules[t.id].kind!=='air'))]
 example=false;move(2)
 $('#msg').textContent='Berekening overgenomen. Controleer je woonplaats, uitvoering, materiaal en kosten opnieuw.'
 $('[data-field=role]').focus()
 }
}
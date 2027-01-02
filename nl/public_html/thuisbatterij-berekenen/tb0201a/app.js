const root=document.getElementById("tb-app").shadowRoot,body=root.getElementById("tb-body");
import {sample,fields,evaluate,parse,num,euro,label} from './energy.js'
import {update} from './visual.js'
import {decorate,icon} from './art.js'
import {sync} from './connect.js'
import {questions,method,partner} from './copy.js'
const $=id=>root.getElementById(id)
$('faq').innerHTML=questions
decorate(root)
const em=document.createElement('span')
em.setAttribute('aria-hidden','true')
em.style.cssText='position:fixed;left:0;top:0;width:1rem;height:0;pointer-events:none'
body.append(em)
new ResizeObserver(()=>body.classList.toggle('large',em.offsetWidth>20)).observe(em)
const primary=['verbruik','opwek','capaciteit'],key='thuis.eenvoud.01'
let state=structuredClone(sample),historyList=[],editing=null,result
try{
 const saved=JSON.parse(sessionStorage.getItem(key))
 if(saved&&saved.prijzen&&Array.isArray(saved.eigen)&&Object.keys(fields).every(k=>k==='batterijPrijs'||parse(k,saved[k])===saved[k]))state=saved
}catch{}
const range=$('capSlider'),modal=$('modal'),str=n=>String(n).replace('.',',')
function backup(){
 historyList.push(structuredClone(state))
 if(historyList.length>60)historyList.shift()
 $('undo').disabled=false
}
function resetValues(){
 for(const id of primary)$(id).value=str(state[id])
 editing=null;render()
}
function undo(){
 if(!historyList.length)return
 state=historyList.pop();$('undo').disabled=!historyList.length
 resetValues()
}
$('undo').onclick=undo
$('reset').onclick=()=>{backup();state=structuredClone(sample);resetValues()}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false)
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!modal.open&&!$('studio').open){e.preventDefault();undo()}
})
function cap(n,group=false){
 if(!group||editing!==range)backup()
 editing=group?range:null
 $('capaciteit').value=str(Math.max(.5,Math.min(20,Math.round(n*10)/10)))
 remember('capaciteit');render()
}
// De plaatser bewaart één herstelstap voor opslag en maten samen.
function fromStudio(value,own){
 editing=null
 $('capaciteit').value=str(value)
 if(own)remember('capaciteit')
 else state.eigen=state.eigen.filter(k=>k!=='capaciteit')
 render()
}
function remember(id){if(!state.eigen.includes(id))state.eigen.push(id)}
range.oninput=()=>cap(+range.value,true)
range.onchange=range.onblur=()=>editing=null
$('plus').onclick=()=>cap(state.capaciteit+.5)
$('minus').onclick=()=>cap(state.capaciteit-.5)
for(let id of primary){
 $(id).oninput=()=>{if(editing!==id)backup();editing=id;remember(id);render()}
 $(id).onblur=()=>{editing=null}
}
function check(id){
 const el=$(id),v=parse(id,el.value)
 el.setAttribute('aria-invalid',v===null)
 return v
}
const chart=(d,withBat)=>{
 const own=withBat?d.b.eigenGebruik:d.e.directZelfGebruikt
 return '<div class=row><b>'+(withBat?'Met batterij':'Zonder batterij')+'</b><span>'+num(d.verbruik-own)+' kWh van het net</span></div><div class=bar aria-hidden="true">'+[d.e.directZelfGebruikt,withBat?d.b.ontladen:0].map(n=>'<i style="width:'+n/(d.verbruik||1)*100+'%"></i>').join('')+'</div>'
}
function comparison(d){
 $('intro').textContent='Je gebruikt direct '+num(d.e.directZelfGebruikt)+' kWh van je panelen. Met de batterij gebruik je later nog tot '+num(d.b.ontladen)+' kWh extra.'
 $('bars').innerHTML=chart(d,false)+chart(d,true)
 $('details').textContent='Van de '+num(d.b.opgeslagen)+' kWh die je opslaat, gaat ongeveer '+num(d.b.verlies)+' kWh verloren. Je levert '+num(d.b.teruggeleverd)+' kWh terug in plaats van '+num(d.e.teruggeleverd)+' kWh.'+(d.money?' De netto waarde van je zonnestroom gaat van '+euro(d.before)+' naar '+euro(d.after)+' per jaar.':'')
 const c=d.capaciteit
 const caps=[...new Set([Math.max(.5,Math.round(c*5)/10),c,Math.min(20,Math.round(c*15)/10),5,10,15])].slice(0,3).sort((a,b)=>a-b)
 const active=(root.activeElement||body).closest('#alternatives button')
 const list=caps.map(n=>evaluate(d,n))
 $('alternatives').innerHTML=list.map(a=>'<button aria-pressed="'+(a.capaciteit===c)+'" data-kwh="'+a.capaciteit+'"><b>'+num(a.capaciteit,1)+' kWh</b><small>'+num(a.b.ontladen)+' kWh<br>minder per jaar</small>'+(a.money?'<small>'+euro(a.gain)+'</small>':'')+'</button>').join('')
 if(active)$('alternatives').querySelector('[aria-pressed=true]').focus({preventScroll:true})
 const idx=caps.indexOf(c),small=list[Math.min(idx,1)],large=list[Math.min(idx,1)+1],diff=large.b.ontladen-small.b.ontladen
 $('delta').textContent='Van '+num(small.capaciteit,1)+' naar '+num(large.capaciteit,1)+' kWh '+(diff<.01?'levert hier geen extra zelfgebruik op.':'bespaart nog '+(diff<1?'minder dan 1':num(diff))+' kWh inkoop per jaar.')+(diff<1?' Een grotere batterij blijft dan deels onbenut.':'')+(d.money?' Bedragen zijn per jaar, vóór aanschafkosten.':'')
}
$('alternatives').onclick=e=>{const btn=e.target.closest('button');if(btn&&btn.getAttribute('aria-pressed')!=='true')cap(+btn.dataset.kwh)}
function render(){
 let bad=''
 for(const id of primary){
 const n=check(id)
 if(n===null)bad||=id
 else state[id]=n
 }
 const c=state.capaciteit
 range.value=c;range.setAttribute('aria-valuetext',num(c,1)+' kWh');range.style.setProperty('--fill',(c-.5)/19.5*100+'%')
 $('minus').disabled=c<=.5;$('plus').disabled=c>=20
 $('sample').textContent=label(state)
 $('warning').hidden=!bad
 for(let el of [$('download'),$('more'),$('prices')])el.disabled=!!bad
 $('vergelijk').hidden=!!bad;root.querySelector('.actionrow a').hidden=!!bad
 result=bad?null:evaluate(state);sync(result,fromStudio);update(result)
 $('notice').textContent=''
 if(bad){
 const msg=bad==='capaciteit'?'Kies 0,5 tot 20 kWh, met maximaal één decimaal.':'Controleer '+fields[bad][0].toLowerCase()+'. Vul een getal van 0 tot 10 miljoen in.'
 $('mini').textContent=$('warning').textContent=msg
 $('total').textContent='Controleer je invoer';$('self').textContent=$('annual').textContent=''
 return
 }
 const d=result,n=num(d.b.ontladen)
 try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
 $('mini').textContent='Tot '+n+' kWh minder inkopen per jaar'
 $('total').innerHTML='Tot '+n+' <small>kWh per jaar</small>'
 $('self').textContent=d.b.ontladen?'Je gebruikt tot '+num(d.b.eigenGebruik)+' kWh eigen zonnestroom in plaats van '+num(d.e.directZelfGebruikt)+' kWh.':!d.e.teruggeleverd?'Geen zonnestroom over om op te slaan.':!d.cycli?'Bij nul laadcycli gebruik je de batterij niet.':'Je verbruik is al gedekt door je panelen.'
 $('annual').textContent=d.money?((d.gain>0?'Tot '+euro(d.gain)+' voordeel':d.gain<0?euro(-d.gain)+' nadeel':'Geen voordeel')+' per jaar. '+(d.pay?'Terugverdiend in circa '+d.term.toLowerCase():d.term)+'.'):'Vul je eigen tarieven in voor een schatting.'
 $('prices').textContent=d.money?'Bedragen aanpassen':'Bereken in euro’s'
 comparison(d)
}
function show(title,html,done='Terug naar de planner',action=()=>modal.close()){
 $('dialogTitle').textContent=title
 $('contents').innerHTML=html
 $('done').textContent=done;$('done').onclick=action
 modal.showModal();modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
$('help').onclick=()=>show('Zo begin je','<p>Vul je jaarverbruik en de opwek van je zonnepanelen in. De beginwaarden zijn voorbeelden.</p><p>Kies met plus of min een batterij. Je kunt ook het getal naast kWh veranderen. Je ziet meteen hoeveel minder stroom je hoeft te kopen.</p><p>Kies Avond om de batterij te zien ontladen. Met Ongedaan zet je de laatste invoer terug.</p>')
$('how').onclick=()=>show('Zo rekenen we','<p>'+method+'</p><p>We rekenen nu met '+num(state.eigenVerbruik,2)+'% direct gebruik, '+num(state.rendement,2)+'% rendement en maximaal '+num(state.cycli,2)+' volle ladingen per jaar.</p>')
$('offer').onclick=()=>show('Verder naar Bobex',partner)
function options(prices){
 const ids=Object.keys(fields).slice(3)
 if(prices)ids.splice(0,3)
 let html=''
 for(let id of ids){
 const [title,unit,,,tip]=fields[id]
 if(id==='stroomprijs')html+='<h3>Jouw stroomcontract</h3><p>Neem je eigen bedragen over. Bij een stroomprijs van € 0 blijft het voordeel onbekend.</p>'
 if(id==='batterijPrijs')html+='<label class=confirm><input type=checkbox id=confirmed '+(state.bevestigd?'checked':'')+'><span>Ik heb de tarieven gecontroleerd. Ook de bedragen op € 0 kloppen.</span></label><h3>Batterij van '+num(state.capaciteit,1)+' kWh</h3>'
 const value=id==='batterijPrijs'?state.prijzen[state.capaciteit]||0:state[id]
 html+='<div class=field><label for="'+id+'">'+title+'</label><div class=input><input id="'+id+'" inputmode=decimal value="'+str(value)+'"><span>'+unit+'</span></div>'+(tip?'<small>'+tip+'</small>':'')+'</div>'
 }
 show(prices?'Bereken in euro’s':'Meer opties',html+'<p class=error role=alert hidden id=invalid></p>','Toepassen',()=>{
 const draft=structuredClone(state)
 const fail=(id,msg)=>{$('invalid').textContent=msg;$('invalid').hidden=false;$(id).closest('label,.field').append($('invalid'));$(id).focus();$(id).scrollIntoView({block:'center'})}
 for(let id of ids){
 const n=check(id),[title,,a,b]=fields[id]
 if(n===null)return fail(id,title+' moet tussen '+a+' en '+b+' liggen.')
 if(id==='batterijPrijs')draft.prijzen[state.capaciteit]=n
 else draft[id]=n
 }
 draft.bevestigd=$('confirmed').checked
 if(draft.stroomprijs&&!draft.bevestigd)return fail('confirmed','Bevestig de tarieven of zet de stroomprijs terug op 0.')
 backup();state=draft;modal.close();render()
 })
}
$('prices').onclick=()=>options(true);$('more').onclick=()=>options(false)
function menu(on){$('nav').classList.toggle('show',on);$('menu').setAttribute('aria-expanded',on)}
$('menu').onclick=()=>{let on=!$('nav').classList.contains('show');menu(on);if(on)$('nav').firstElementChild.focus()}
$('nav').onclick=()=>menu(false)
$('plain').onclick=()=>{
 const simple=body.classList.toggle('simple')
 $('plain').innerHTML=icon('table')+(simple?'Woning tonen':'Gewone rekenhulp')
 $('capaciteit').focus();$('boven').scrollIntoView()
}
resetValues()

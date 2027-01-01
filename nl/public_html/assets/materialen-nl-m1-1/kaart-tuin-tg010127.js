let herstelNummer=0
export function maakKaart(element,opt={}){
 const boom=element.attachShadow({mode:'open'})
 const scherm=document.createElement('div'), melding=document.createElement('div')
 const root=document.createElement('div')
 scherm.hidden=true;root.className='krt-materialen ingesloten'
 // medium volgt de standaardletter van de browser, onafhankelijk van html op de gastpagina.
 const basis=document.createElement('span')
 basis.dataset.basis=''
 basis.style.cssText='font:medium Arial,sans-serif;position:absolute;left:0;top:0;visibility:hidden;width:1em;height:0;overflow:hidden;pointer-events:none'
 basis.setAttribute('aria-hidden','true')
 const schaal=()=>{
  const maat=getComputedStyle(basis).fontSize
  if(maat&&root.style.getPropertyValue('--krt-basis')!==maat)root.style.setProperty('--krt-basis',maat)
 }
 const waarnemer=new ResizeObserver(schaal)
 // De buitenste regel neutraliseert inspringing. De atomaire binnenste doos
 // onderbreekt doorlopende onderstreping zonder links in de kaart te wijzigen.
 const rand=document.createElement('div'),inhoud=document.createElement('div')
 rand.style.cssText='isolation:isolate;direction:ltr;writing-mode:horizontal-tb;text-align:left;text-align-last:auto;text-indent:0;text-shadow:none;text-transform:none;word-spacing:normal;letter-spacing:normal;word-break:normal;-webkit-hyphens:manual;hyphens:manual;white-space:normal;line-height:0'
 inhoud.style.cssText='display:inline-block;width:100%;vertical-align:top;line-height:normal'
 const toestand=document.createElement('div'),knop=document.createElement('button')
 melding.setAttribute('role','status')
 melding.setAttribute('aria-live','polite')
 melding.setAttribute('aria-atomic','true')
 toestand.style.cssText='font:medium/1.5 system-ui,sans-serif;color:CanvasText;background:Canvas'
 knop.type='button';knop.hidden=true
 knop.style.cssText='margin-top:.5em;padding:.5em 1em;min-height:44px;font:inherit;border:2px solid ButtonText;border-radius:8px;cursor:pointer'
 toestand.append(melding,knop);scherm.append(root);inhoud.append(toestand,scherm);rand.append(inhoud)
 boom.append(basis,rand);waarnemer.observe(basis)
 let actief=true,poging=null,opmaakFout='',gereed=false,frame=0
 const api=bouw(root,{...opt,signaal:element})
 Object.defineProperty(api,'opmaakFout',{get:()=>opmaakFout})
 const stop=api.verwijder
 function sluit(verwijderStijl){
  if(!poging)return
  clearTimeout(poging.klok)
  poging.link.onload=poging.link.onerror=null
  if(verwijderStijl)poging.link.remove()
  poging=null
 }
 api.verwijder=()=>{
  actief=false;sluit(true);cancelAnimationFrame(frame);waarnemer.disconnect()
  knop.onclick=null;stop();boom.replaceChildren()
 }
 function signaal(naam,extra={}){
  element.dispatchEvent(new CustomEvent('materiaal:'+naam,{detail:{v:1,api,...extra},bubbles:true,composed:true}))
 }
 function mis(huidig){
  if(!actief||huidig!==poging||gereed||huidig.gemeld)return
  clearTimeout(huidig.klok);huidig.gemeld=true
  toestand.style.padding='1em'
  melding.textContent='De materiaalkaart kon niet laden.'
  knop.textContent='Opnieuw proberen';knop.removeAttribute('aria-disabled');knop.hidden=false
  if(!opmaakFout){
   opmaakFout=melding.textContent
   signaal('opmaakfout',{code:'stijl',reden:opmaakFout})
  }
 }
 function toon(huidig){
  if(!actief||huidig!==poging||gereed)return
  if(getComputedStyle(root).getPropertyValue('--krt-kaart').trim()!=='6')return mis(huidig)
  const herstel=!!opmaakFout
  const terug=herstel&&boom.activeElement===knop
  sluit(false);gereed=true;opmaakFout='';schaal()
  scherm.hidden=false;api.pasBreedteAan()
  // Houd de status in de toegankelijkheidsboom. De melding neemt geen kaartruimte in.
  toestand.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
  melding.textContent=herstel?'Materiaalkaart geladen.':''
  if(terug){
   const doel=['vraag','mk-edit','titel','opnieuw','modus'].map(id=>root.querySelector('#'+id)).find(el=>el?.getClientRects().length)
   if(doel){
    if(doel.matches('h1,h2,h3,h4,h5,h6'))doel.tabIndex=-1
    doel.focus()
   }
  }
  knop.hidden=true
  if(!actief)return
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
    if(actief)signaal('gereed')
  })})
 }
 function laden(){
  if(!actief||gereed||(poging&&!poging.gemeld))return
  const url=new URL('./stijl.css',import.meta.url)
  if(poging){
   // Dezelfde knop blijft tijdens het laden in de tabvolgorde.
   sluit(true);url.searchParams.set('herstel',String(++herstelNummer))
   knop.setAttribute('aria-disabled','true');knop.textContent='Bezig met laden…'
  }
  melding.textContent='Materiaalkaart laden…'
  const link=document.createElement('link'),huidig={link,gemeld:false}
  poging=huidig
  link.rel='stylesheet';link.href=url.href
  link.onerror=()=>mis(huidig)
  link.onload=()=>toon(huidig)
  // Na de wachttijd blijft dit antwoord bruikbaar tot een nieuwe poging begint.
  huidig.klok=setTimeout(()=>mis(huidig),3000)
  boom.prepend(link)
 }
 knop.onclick=laden
 laden()
 return api
}

const basalt={"sku": "10468620", "ean": "9501245166755", "soort": "split", "naam": "Basalt split · zwart-antraciet 8–16 mm", "korrel": "8-16", "tint": 2, "opties": [["Bigbag van 1 m³", 1000, "bigbag"]], "url": "https://www.praxis.nl/tuin-terras-buitenleven/sierbestrating-terras-kunstgras/split-grind-kiezels/split/basalt-split-zwart-antraciet-8-16-mm-1-600-kg-big-bag-1m3/10468620"}
// Bestelkeuze per vlak. De bronwaarden blijven van de calculator.
function bouw(root,{x,schoon,sluit,bereken,bestel,lees,n,titel,steen,inhoud,woord,signaal}){
 let d=x.d,st=steen(d),q=bereken(d,'',{dicht:x.dicht})
 const $=s=>root.querySelector('#'+s),zet=(s,t)=>$(s).textContent=t
 const naam=titel(d)
 const maat=st?n(q.lengteCm)+' × '+n(q.breedteCm)+' cm · voeg '+n(q.voegMm)+' mm':n(q.laagCm)+' cm dik'
 const vlak=x.naam===naam?naam:x.naam+' · '+naam.toLowerCase()
 const opties=[]
 // Een vergelijkbaar formaat bewijst geen overeenkomst in kleur of materiaal.
 const product=x.kleur==='Basaltsplit'&&x.tint===basalt.tint&&d.soort===basalt.soort&&
   (!d.korrel||d.korrel===basalt.korrel)&&!x.dicht&&x.unit==='l'?basalt:null
 // Eigen besteleenheden staan los van de 3D-invoer. Een gewijzigde oppervlakte
 // hergebruikt de keuze, maar elke materiaalvariant krijgt een eigen berekening.
 const sleutel=x.profiel+'-bestellijst'
 const code=x.profiel&&x.vlak&&x.kleur?JSON.stringify([x.vlak,d.soort,x.kleur,d.lengteCm,d.breedteCm,d.dikteCm,d.korrel,x.dicht,x.pak,st?'stuks':x.unit]):null
 function voorkeuren(){
  try{
   const a=JSON.parse(localStorage.getItem(sleutel))
   if(Array.isArray(a))return a.filter(v=>Array.isArray(v)&&v.length===3&&typeof v[0]==='string'&&typeof v[1]==='string'&&typeof v[2]==='string').slice(0,80)
  }catch{}
  return []
 }
 function verpakking(o){return JSON.stringify([o.soort,o.unit,o.pak,o.artikel?product.sku:null])}
 function onthoud(o){
  if(!code)return
  const rest=voorkeuren().filter(v=>v[0]!==code)
  if(o&&o!==opties[0])rest.unshift([code,verpakking(o),o.pak===null?$('inhoud').value:''])
  try{
   if(rest.length)localStorage.setItem(sleutel,JSON.stringify(rest.slice(0,80)))
   else localStorage.removeItem(sleutel)
  }catch{}
 }
 root.innerHTML=`<article>
  <h2 id="titel"></h2>
  <p id="context"></p>
  <button type="button" class="tekst" id="wijzig" hidden>Materiaal of reserve wijzigen in 3D →</button>
  <div class="selectie">
   <label for="keus">Kies je verpakking</label>
   <select id="keus"></select><p id="gekozen" aria-hidden="true"></p>
   <div id="eigen" hidden><label for="inhoud"></label><input id="inhoud" inputmode="decimal" maxlength="14" autocomplete="off" aria-describedby="fout"></div>
   <p id="fout" role="alert"></p>
   <p id="apart" hidden style="margin-top:7px;line-height:1.35;font-size:.92em">Deze keuze geldt voor je boodschappenlijst. Je tuinplan houdt zijn eigen verpakking.</p>
  </div>
  <div id="uit">
   <div class="bon" aria-live="polite" aria-atomic="true">
    <p id="bron"></p>
    <p id="som"></p>
    <p id="controle"></p><h3 id="advies"></h3>
    <p id="aantal"></p>
    <p id="over"></p>
   </div>
   <section id="winkel" hidden><b id="artikel"></b><p id="keuzetekst"></p><a id="link" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Bekijk bij Praxis ↗</a></section>
   <div class="doen"><button type="button" id="kopie">Lijst kopiëren</button><a id="bewaar" download="boodschappenlijst.txt">Bewaren (.txt)</a></div>
   <div id="melding" role="status"></div>
   <details id="lijst"><summary>Bekijk boodschappenlijst</summary><textarea id="regels" readonly aria-label="Boodschappenlijst" rows="9"></textarea></details>
  </div>
  <p id="uitleg"></p>
 </article>`
 zet('titel',vlak)
 const context=n(q.nettoM2)+' m² netto · '+maat+(x.kleur?' · '+x.kleur:'')
 zet('context',context)
 if(x.wijzig){$('wijzig').hidden=false;$('wijzig').onclick=()=>{sluit();x.wijzig()}}
 function voeg(label,pak,unit,soort,artikel=false){
  const o=document.createElement('option')
  o.value=String(opties.length);o.textContent=label;$('keus').append(o)
  opties.push({label,pak,unit,soort,artikel})
 }
 const los='Per stuk',basis=x.tuin?'Tuinplan · ':''
 if(st){
  if(x.pak>1)voeg(basis+'Pak van '+n(x.pak),x.pak,'stuks','pak')
  voeg(x.pak===1?basis+los:los,1,'stuks','stuk')
 }else if(!x.onbekend){
  voeg(basis+(x.bag?'Bigbag · ':'')+inhoud(x.pak,x.unit),x.pak,x.unit,x.bag?'bigbag':'verpakking')
  if(x.zak)voeg('Zak · '+inhoud(x.zak,'kg'),x.zak,'kg','zak')
 }else voeg('Alleen volume',0,'l','volume')
 if(product)for(const [label,pak,type] of product.opties)voeg('Praxis · '+label,pak,st?'stuks':'l',type,true)
 if(st){
  voeg('Eigen pak',null,'stuks','pak');voeg('Eigen pallet',null,'stuks','pallet')
 }else{
  voeg('Eigen verpakking in liters',null,'l','verpakking')
  if(x.dicht)voeg('Eigen zak in kg',null,'kg','zak')
 }
 let url='',versie=0
 function wis(){
  versie++
  if(url)URL.revokeObjectURL(url);url=''
  $('uit').hidden=true;$('regels').value='';$('lijst').open=false
  $('link').removeAttribute('href');$('bewaar').removeAttribute('href')
  zet('melding','');zet('fout','');$('inhoud').removeAttribute('aria-invalid')
 }
 function toon(wijzig=false){
  wis()
  const o=opties[$('keus').selectedIndex]
  const eigen=o.pak===null
  zet('gekozen',o.label)
  $('eigen').hidden=!eigen
  $('winkel').hidden=!o.artikel
  zet('context',context)
  $('uitleg').hidden=false
  let tekst=st?'Controleer de pakinhoud en het snijverlies vóór je bestelt.':'Controleer de korrelmaat en laagdikte bij je leverancier.'
  if(!st&&!x.dicht)tekst+=' Voor zakken in kg heb je het gewicht per m³ van dit product nodig.'
  if(product&&!o.artikel)tekst='Bij de verpakkingen kun je ook een bigbag basaltsplit van 8–16 mm bekijken. Controleer de korrelmaat.'
  $('apart').hidden=!x.tuin||$('keus').selectedIndex===0
  zet('uitleg',tekst)
  if(eigen){
   $('inhoud').previousElementSibling.textContent=(st?'Stuks':o.unit==='kg'?'Kilo':'Liters')+' per '+o.soort
   
  }
  let r,pak
  try{
   pak=eigen?lees($('inhoud').value):o.pak
   if(eigen&&st&&!Number.isSafeInteger(pak))throw Error('Vul een heel aantal in.')
   if(pak!==0||eigen)r=bestel(d,pak,o.unit,x.dicht)
  }catch(e){if(wijzig)onthoud(null);zet('fout',e.message);$('inhoud').setAttribute('aria-invalid','true');return}
  if(wijzig)onthoud(o)
  const regels=['Boodschappenlijst · '+vlak,context]
  const som=st?
    n(q.nettoStuks)+' netto + '+n(q.stuks-q.nettoStuks)+' extra ('+n(q.reservePct)+'% reserve)':
    n(schoon(q.nettoM3*1000))+' liter netto · '+n(q.reservePct)+'% reserve'
  const nodig=st?n(q.stuks)+' '+woord(q.soort,q.stuks):n(schoon(q.nodig*1000))+' liter'
  zet('bron',som)
  const detail=st&&q.reservePct&&q.stuks===q.nettoStuks?'De reserve past al binnen de afronding op hele stuks.':!st&&x.dicht?n(x.dicht)+' kg/m³ · '+n(q.kg)+' kg':''
  zet('som',nodig+' nodig'+(detail?' · '+detail:''))
  regels.push(som,$('som').textContent)
  let advies='Vraag naar de verpakkingsinhoud',aantal='',over=''
  if(r){
   const enkel=r.aantal===1,meervoud={pak:'pakken',zak:'zakken',pallet:'pallets',bigbag:'bigbags',verpakking:'verpakkingen'}
   const verp=n(r.aantal)+' '+(enkel?o.soort:meervoud[o.soort])+' van '+(st?n(pak):inhoud(pak,o.unit))
   advies=o.soort==='stuk'?r.toon(r.totaal)+' los':verp
   aantal=o.soort==='stuk'?'':'Samen '+r.toon(r.totaal)
   over=r.over?r.toon(r.over)+' extra door de verpakking.':'Geen extra door de verpakking.'
   if(o.artikel){
    const keuze=product.naam+' · '+product.sku
    zet('artikel',keuze)
    zet('keuzetekst','Per 1 m³ bij TuinLeveringOnline.nl via Praxis. Controleer korrelmaat, beschikbaarheid en levering.')
    $('link').href=product.url
    regels.push('Praxis Nederland · '+keuze,o.label)
   }
  }
  zet('advies',advies);zet('aantal',aantal);zet('over',over)
  const aanname=o.artikel||!r?'':o.soort==='stuk'?'Aanname: losse verkoop. Vraag of je per stuk kunt kopen.':st?'Eigen aanname. Controleer in de winkel of er '+n(pak)+' stuks in een '+o.soort+' zitten.':'Eigen aanname. Controleer in de winkel of de verpakking '+inhoud(pak,o.unit)+' bevat.'
  zet('controle',aanname)
  const tip=!o.artikel?'':st?'Controleer in de winkel het artikelnummer, de dikte en de verkoopwijze.':'Controleer het artikelnummer, de korrelmaat en de inhoud van de bigbag.'
  regels.push(aanname,(aanname?'Rekenvoorbeeld · ':r?'Kopen · ':'')+advies,aantal,over,tip)
  const lijst=regels.filter(Boolean).join('\n')
  $('regels').value=lijst
  url=URL.createObjectURL(new Blob([lijst+'\n'],{type:'text/plain;charset=utf-8'}))
  $('bewaar').href=url
  $('uit').hidden=false
  signaal.dispatchEvent(new CustomEvent('materiaal:gewijzigd',{detail:{v:1,invoer:{...d},pak,unit:o.unit,gekocht:r?.totaal},bubbles:true}))
 }
 $('keus').onchange=()=>{
  $('inhoud').value=''
  toon(true)
  if(!$('eigen').hidden){zet('fout','');$('inhoud').removeAttribute('aria-invalid');$('inhoud').focus()}
 }
 $('inhoud').oninput=()=>toon(true)
 $('kopie').onclick=async()=>{
  const nu=versie,a=$('regels')
  try{await navigator.clipboard.writeText(a.value);if(versie===nu)zet('melding','Lijst gekopieerd.')}
  catch{
   if(versie!==nu)return
   $('lijst').open=true;a.focus();a.select()
   zet('melding','Kopieer de lijst hieronder handmatig of bewaar het tekstbestand.')
  }
 }
 if(code){
  const v=voorkeuren().find(v=>v[0]===code)
  const index=v?opties.findIndex(o=>verpakking(o)===v[1]):-1
  if(index>0&&v[2].length<=14){
   $('keus').selectedIndex=index
   if(opties[index].pak===null)$('inhoud').value=v[2]
  }
 }
 toon()
 if($('uit').hidden&&$('keus').selectedIndex>0){
  $('keus').selectedIndex=0;$('inhoud').value='';toon()
 }
 return {pasBreedteAan(){},verwijder:wis}
}

(()=>{
"use strict";
// Eerst het netto aantal hele klinkers. Daarna pas de reserve, met dezelfde exacte breuken als de overige levereenheden.
function tel(a,l,b,f,r){
 const voeg=maal(breuk(f),breuk(.1))
 const oppervlak=maal(plus(breuk(l),voeg),plus(breuk(b),voeg))
 const netto=boven(maal(breuk(a),breuk(10000)),oppervlak)
 return {netto,totaal:per(netto,r,1)}
}
const eis=(ok,bericht)=>{if(!ok)throw new RangeError(bericht)}
const getal=(n,naam,max,min=Number.MIN_VALUE)=>{
 eis(typeof n==='number'&&Number.isFinite(n),naam+' ontbreekt of is geen getal.')
 eis(n>=min&&n<=max,naam+' valt buiten bereik.')
 return n
}
const heel=(n,naam,max=Number.MAX_SAFE_INTEGER)=>{
 getal(n,naam,max);eis(Number.isSafeInteger(n),naam+' moet een heel getal zijn.');return n
}
const schoon=x=>Number(x.toPrecision(14))
// Vergelijk decimale maten als breuken bij het afronden op een verpakking.
function breuk(x){
 const [m,e=0]=String(x).split('e'),[a,b='']=m.split('.'),n=b.length-Number(e)
 return [BigInt(a+b)*10n**BigInt(Math.max(-n,0)),10n**BigInt(Math.max(n,0))]
}
const maal=([a,b],[c,d])=>[a*c,b*d]
const plus=([a,b],[c,d])=>[a*d+b*c,b*d]
const boven=([a,b],[c,d])=>heel(Number((a*d+b*c-1n)/(b*c)),'Aantal')
const met=(x,r)=>maal(breuk(x),plus(breuk(100),breuk(r)))
const per=(x,r,y)=>boven(met(x,r),maal(breuk(y),breuk(100)))
function lees(s){
 s=String(s).trim()
 if(!s)throw Error('Vul dit veld in.')
 if(s.includes('.')&&(s.includes(',')||/^\d{1,3}(\.\d{3})+$/.test(s)))throw Error('Geen punt voor duizendtallen.')
 if(!/^\d+(?:[.,]\d{0,6})?$/.test(s))throw Error('Gebruik cijfers en een komma.')
 return Number(s.replace(',','.'))
}
const oppervlakte=(l,b)=>schoon(l*b)
function bereken(d,id='',opt={}){
 eis(d&&typeof d==='object'&&!Array.isArray(d),'Geef één vlak met maten door.')
 eis(d.v===1,'Gebruik versie 1 voor dit vlak.')
 const s=d.soort,t=s==='terras',k=s==='klinkers'
 eis(t||k||s==='grind'||s==='split','Kies terras, klinkers, grind of split.')
 const a=getal(d.nettoM2,'Oppervlakte',1e6,.000001),r=getal(d.reservePct,'Reserve',50,0)
 const q={v:1,soort:s,nettoM2:a,reservePct:r,nodig:schoon(a*(1+r/100))}
 if(t||k){
 const l=getal(d.lengteCm,'Lengte in cm',1000,.001)
 const b=getal(d.breedteCm,'Breedte in cm',1000,.001)
 const f=getal(t&&d.voegMm===undefined?0:d.voegMm,'Voeg in mm',100,0)
 Object.assign(q,{lengteCm:l,breedteCm:b,voegMm:f})
 if(d.dikteCm!==undefined)q.dikteCm=getal(d.dikteCm,'Dikte in cm',1000)
 if(t){
 const voeg=maal(breuk(f),breuk(.1))
 const tegel=maal(plus(breuk(l),voeg),plus(breuk(b),voeg))
 const aantal=pct=>boven(maal(met(a,pct),breuk(100)),tegel)
 q.nettoStuks=aantal(0);q.stuks=aantal(r)
 let pak=d.perPak===undefined?undefined:heel(d.perPak,'Tegels per pak',10000)
 if(pak!==undefined){
  q.perPak=pak;q.aantal=Math.ceil(q.stuks/pak);q.gekochtStuks=heel(q.aantal*pak,'Tegels')
  q.extraDoorPak=q.gekochtStuks-q.stuks
  q.gekochtM2=schoon(q.gekochtStuks*l*b/10000)
  if(!f){q.over=schoon(q.gekochtM2-q.nodig);q.afrondingM2=schoon(q.stuks*l*b/10000-q.nodig)}
 }
 return q
 }
 const vlaggen=['stuksInclusiefReserve','inclusiefReserve'].filter(v=>Object.hasOwn(d,v))
 eis(vlaggen.length&&vlaggen.every(v=>d[v]===true),'Bevestig dat het aantal klinkers de reserve al bevat.')
 const {netto,totaal}=tel(a,l,b,f,r)
 eis(heel(d.stuks,'Aantal klinkers')===totaal,'Het aantal klinkers klopt niet met de maat, voeg en reserve.')
 Object.assign(q,{nettoStuks:netto,stuks:totaal,stuksInclusiefReserve:true})
 return q
 }
 const h=getal(d.laagCm,'Laagdikte',1e6),m=getal(d.nettoM3,'Volume in m³',1e9)
 eis(Math.abs(m-a*h/100)<=m*1e-10,'Controleer m³ bij deze oppervlakte en laagdikte.')
 q.laagCm=h;q.nettoM3=schoon(m);q.nodig=schoon(q.nettoM3*(1+r/100))
 if(d.korrel!==undefined){eis(typeof d.korrel==='string'&&/^\d{1,3}-\d{1,3}$/.test(d.korrel),'Geef de korrelmaat als 8-16.');q.korrel=d.korrel}
 if(opt.dicht!==undefined){
 q.dicht=getal(opt.dicht,'Gewicht per m³',10000);q.kg=schoon(q.nodig*q.dicht)
 }
 return q
}
// Alleen lokaal ingevoerde klinkers krijgen hier een aantal. Externe gegevens moeten dat zelf aanleveren.
function eigen(d){
 if(d.soort!=='klinkers')return d
 return {...d,stuks:tel(d.nettoM2,d.lengteCm,d.breedteCm,d.voegMm,d.reservePct).totaal,stuksInclusiefReserve:true}
}

const $=s=>document.querySelector(s), id=k=>document.getElementById(k)
const n=x=>x.toLocaleString('nl-NL',{maximumFractionDigits:12})
const num=x=>Number(String(x).trim().replace(',','.'))
const woord=(s,a)=>s==='terras'?(a===1?'tegel':'tegels'):(a===1?'klinker':'klinkers')
const steen=d=>['terras','klinkers'].includes(d.soort)
const inhoud=(x,u)=>n(x)+(u==='l'?' liter':' '+u)
function bestel(d,pak,unit,dicht){
 const q=bereken(d,'',{dicht}),st=steen(d)
 const een=st?'stuks':unit==='kg'?'kg':'l'
 const nodig=st?q.stuks:een==='kg'?q.kg:schoon(q.nodig*1000)
 eis(Number.isFinite(nodig),'Vul eerst het gewicht per m³ in bij je berekening.')
 getal(pak,'Inhoud',1000000)
 if(st)heel(pak,'Aantal per verpakking')
 const aantal=st?Math.ceil(nodig/pak):boven(maal(met(q.nettoM3,q.reservePct),breuk(een==='kg'?dicht:1000)),maal(breuk(pak),breuk(100)))
 const totaal=schoon(aantal*pak)
 eis(totaal<=Number.MAX_SAFE_INTEGER,'Controleer je maten en de verpakking.')
 const toon=a=>st?n(a)+' '+woord(q.soort,a):inhoud(a,een)
 const [aa,ab]=breuk(totaal),[ba,bb]=breuk(nodig)
 const over=schoon(Number(aa*bb-ba*ab)/Number(ab*bb))
 return {q,een,aantal,nodig,totaal,over,toon}
}
const titel=d=>({terras:'Tuintegels',klinkers:'Klinkers',grind:'Grind',split:'Split'})[d.soort]
function klaar(x){
 const r=bestel(x.d,x.pak,x.unit,x.dicht)
 const info=x.pak===1&&steen(x.d)?r.toon(r.nodig)+' nodig':r.toon(r.nodig)+' nodig · '+n(r.aantal)+' × '+(steen(x.d)?n(x.pak):inhoud(x.pak,r.een))+' = '+r.toon(r.totaal)
 return {...x,info}
}
const veilig=f=>{try{return f()}catch{return null}}
const krt='/assets/materialen-nl-m1-1/'
let sluitKaart,herstel=0
function openKaart(x,trigger){
 sluitKaart?.()
 const venster=document.createElement('dialog'), paneel=document.createElement('div')
 venster.id='m1-bestellen';venster.setAttribute('aria-label','Materialen voor '+x.naam)
 venster.style.cssText='padding:0;border:0;border-radius:20px;box-shadow:0 12px 54px #001c1640;width:min(560px,96vw);max-width:96vw;max-height:92dvh;background:#fffef9;color:#123e32;position:fixed;inset:0;margin:auto;overscroll-behavior:contain;overflow:auto'
 const top=document.createElement('div')
 top.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;position:sticky;z-index:2;top:0;padding:7px 14px;background:#fffef9;border-bottom:1px solid #d5e0d8;font:bold medium/1.26 system-ui;overflow-wrap:anywhere'
 const terug=document.createElement('button')
 terug.style.cssText='margin:0;padding:6px 12px;border:1px solid #527467;border-radius:12px;min-height:44px;background:white;color:#134c3b;font:inherit;cursor:pointer;flex:none'
 terug.type='button';terug.textContent='Sluiten'
 const kop=document.createElement('span');kop.textContent='Mijn materialen';top.append(kop,terug);venster.append(top,paneel)
 document.body.append(venster)
 let api,stop=false,timer,ronde=0
 const sluit=()=>{if(stop)return;stop=true;maat.disconnect();clearTimeout(timer);api?.verwijder();venster.close();venster.remove();sluitKaart=null;if(trigger.isConnected)trigger.focus({preventScroll:true})}
 sluitKaart=sluit;terug.onclick=sluit
 venster.addEventListener('close',sluit);venster.addEventListener('cancel',e=>{e.preventDefault();sluit()})
 venster.showModal()
 const maat=new ResizeObserver(()=>{
  const klein=top.clientWidth<parseFloat(getComputedStyle(top).fontSize)*17
  kop.hidden=klein
  top.style.justifyContent=klein?'flex-end':'space-between'
 })
 maat.observe(top)
 async function laden(){
  paneel.textContent='Materiaalkaart laden…'
  const nu=++ronde
  const fout=()=>{
   if(stop||nu!==ronde)return
   ++ronde;herstel++;clearTimeout(timer)
   const b=terug.cloneNode();b.textContent='Opnieuw proberen';b.onclick=laden
   paneel.style.padding='18px';paneel.replaceChildren('Laden lukt nu niet. ',b)
  }
  timer=setTimeout(fout,5500)
  try{
   const mod=await import(krt+'kaart-tuin-tg010127.js'+(herstel?'?herstel='+herstel:''))
   if(stop||nu!==ronde)return
   clearTimeout(timer)
   const host=document.createElement('div')
   paneel.style.padding='0';paneel.replaceChildren(host)
   api=mod.maakKaart(host,{x,schoon,sluit,bereken,bestel,lees,n,titel,steen,inhoud,woord})
  }catch(err){fout()}
 }
 laden()
}
window.addEventListener('pagehide',()=>sluitKaart?.())
function ingang(bij,voor=false,compact=false){
 const el=bij.ownerDocument.createElement('div')
 el.dataset.materialen=''
 const sh=el.attachShadow({mode:'open'})
 sh.innerHTML='<style>:host{display:block;min-width:0;max-width:100%;margin:10px 0;grid-column:1/-1}button{display:flex;width:100%;box-sizing:border-box;align-items:center;text-align:left;gap:10px;justify-content:space-between;min-height:48px;color:#0c4938;border:1px solid #7fae98;background:#eaf4ea;border-radius:13px;font:medium/1.36 system-ui;cursor:pointer;padding:11px 14px;overflow-wrap:anywhere}button:hover{background:#dcefe1}button:focus-visible{outline:3px solid #075541;outline-offset:2px}small{display:block;font-size:.9em;margin-top:3px}i{font:24px/1 system-ui}button+button{margin-top:7px}</style>'
 if(compact)sh.querySelector('style').textContent+=':host{margin:0 0 6px}button{min-height:44px;padding:7px 10px;gap:4px;font:600 medium/1.2 system-ui,sans-serif}small{display:none}p{margin:0;padding:3px 6px;min-height:44px;box-sizing:border-box;border:1px solid #96351c;border-radius:8px;font:medium/1.15 system-ui;background:#fff7ee;color:#7a2610}'
 voor?bij.before(el):bij.after(el)
 let sleutel=''
 return (items,melding='')=>{
  const nieuw=JSON.stringify([items,melding])
  if(sleutel===nieuw)return
  sleutel=nieuw
  for(const b of sh.querySelectorAll('button,p'))b.remove()
  el.style.display=items.length||melding?'block':'none'
  if(melding){
   const uitleg=el.ownerDocument.createElement('p');uitleg.setAttribute('role','alert')
   uitleg.textContent=melding;sh.append(uitleg)
  }
  for(const x of items){
   const b=el.ownerDocument.createElement('button')
   b.type='button';b.setAttribute('aria-haspopup','dialog')
   b.innerHTML='<span><strong></strong><small></small></span><i aria-hidden="true">→</i>'
   b.querySelector('strong').textContent=x.kop||titel(x.d)+' · bekijk lijst'
   b.querySelector('small').textContent=x.info
   b.onclick=()=>openKaart(x,b);sh.append(b)
  }
 }
}
const observeer=(el,fn,opts={childList:true})=>{const w=new MutationObserver(fn);w.observe(el,opts);return w}
function gericht(k){
 const paneel=id(k?'resultPanel':'uitkomst')
 if(!k)id('rekensom').addEventListener('submit',e=>{
  const fout=[...id('invoer').querySelectorAll('input')].find(v=>!v.closest('[hidden]')&&/^[1-9]\d{0,2}\.\d{3}$/.test(v.value.trim())&&(v.closest('details')||v.getClientRects().length))
  if(!fout)return
  e.preventDefault();e.stopImmediatePropagation()
  fout.dispatchEvent(new Event('input',{bubbles:true}))
  if(fout.closest('details'))fout.closest('details').open=true
  fout.setAttribute('aria-invalid','true');fout.setAttribute('aria-describedby','fout')
  id('fout').textContent='Gebruik een komma voor decimalen. Schrijf duizendtallen zonder punt, bijvoorbeeld 1000.'
  fout.focus()
 },true)
 const toon=ingang(k?id('resultTotaal').closest('dl'):id('regels'))
 const val=s=>num(id(s).value)
 const herlees=()=>{
  const x=veilig(()=>{
   if(paneel.hidden)return
   if(k){
    const velden=['lengteCm','breedteCm','voegMm','oppervlakM2','snijverliesPct']
    const r=window.KlinkerCalculator.calculateKlinkers(Object.fromEntries(velden.map(s=>[s,id(s).value])))
    if(!r.valid)return
    const {lengteCm,breedteCm,voegMm,oppervlakM2:nettoM2,snijverliesPct:reservePct,totaalBesteladvies:stuks}=r
    return klaar({naam:'Bestrating',d:{v:1,soort:'klinkers',nettoM2,reservePct,lengteCm,breedteCm,voegMm,stuks,stuksInclusiefReserve:true},pak:1})
   }
   const nettoM2=id('meet').selectedIndex?oppervlakte(val('lengte'),val('breedte')):val('area'),laagCm=val('laag')
   const soort=id('soort').value.toLowerCase(),dicht=val('dicht')||undefined,u=id('bagUnit').value
   const d={v:1,soort,nettoM2,laagCm,nettoM3:schoon(nettoM2*laagCm/100),reservePct:0}
   const zak=u==='kg'&&!dicht
   if(zak)return {naam:titel(d),d,info:n(d.nettoM3)+' m³ · kies een inhoud in liters',onbekend:true}
   return klaar({naam:titel(d),d,pak:schoon(val('bag')*(u==='m³'?1000:1)),unit:u==='kg'?'kg':'l',dicht,zak:dicht?val('zak'):null,bag:true})
  })
  toon(x?[x]:[])
 }
 observeer(paneel,herlees,{attributes:true,attributeFilter:['hidden']})
 observeer(id(k?'resultTotaal':'hoofd'),herlees,{childList:true,subtree:true,characterData:true})
 herlees()
}
function tuin(){
 const box=id('tuinvenster')
 if(!box?.materiaalPlan)return
 const toon=ingang(id('effect')), boven=ingang(id('regels')),strook=ingang(id('deelroute'),true)
 const kleuren={brick:['Roodbruin','Mangaan','Oker','Basalt'],gravel:['Maasgrind','Carrara','Basaltsplit','Taunus'],tile:['Kalksteen','Betongrijs','Antraciet','Zandsteen']}
 const tegels=[[60,60],[80,80],[90,45],[100,100],[30,60]]
 const stenen=[[20,10],[21,7],[22,11],[21,10.5],[18,8]]
 const haal=p=>JSON.parse(localStorage.getItem(p.prefix+'-materialen'))?.data||{}
 const onbekend=new Set()
 let plan,opstart,volgende,gekoppeld
 function vlakken(p){
  let g=0,b=0
  return p.zones.filter(([_,r])=>r[2]&&r[3]).map(([key,[,,w,h]],index)=>{
   const naam=key==='terras'?'Terras':key==='pad'?p.oprit?'Oprit':'Pad':key.startsWith('grind')?'Grindvlak '+(++g):'Bestrating '+(++b)
   return {key,index,naam,nettoM2:Math.round(w*1000)*Math.round(h*1000)/1e6}
  })
 }
 function maak(z,p,data){
  const {key,naam,nettoM2,index}=z
  const t=key==='terras',g=key.startsWith('grind')
     const s=key==='pad'&&p.opritFormaat===4?{...data[key],type:'brick',format:4,reserve:data[key]?.reserve??'5',joint:data[key]?.joint??'0',pack:data[key]?.pack??'1'}:data[key]
  const type=s?.type||(t?'tile':g?'gravel':'brick')
  eis(t?type==='tile':g?type==='gravel':type==='brick'||(key==='pad'&&type==='gravel'),'Vlak')
  const tint=s?.tone??0,kleur=kleuren[type][tint]
  eis(kleur&&Number.isInteger(tint),'Afwerking')
  const x={naam,tint,kleur,index,tuin:true,profiel:p.prefix,vlak:key}
  if(onbekend.has(p.prefix))throw Error('Kies Hoeveelheid in 3D.')
  const d={v:1,nettoM2,reservePct:s?lees(s.reserve):5}
  if(t){
   const {perPak,...vorm}=p.tegel
   if(s){
    const [lengteCm,breedteCm]=tegels[s.format]
    return klaar({...x,d:{...d,soort:'terras',lengteCm,breedteCm,voegMm:lees(s.joint)},pak:lees(s.pack)})
   }
   return klaar({...x,d:{...d,soort:'terras',...vorm},pak:perPak??1})
  }
  if(type==='gravel'){
   const laagCm=s?lees(s.depth):5
   return klaar({...x,d:{...d,soort:tint===2?'split':'grind',laagCm,nettoM3:schoon(nettoM2*laagCm/100)},dicht:s?.density?lees(s.density):undefined,unit:s?.unit??'l',pak:s?lees(s.pack):25})
  }
  const [lengteCm,breedteCm]=stenen[s?.format??0]
  return klaar({...x,d:eigen({...d,soort:'klinkers',lengteCm,breedteCm,voegMm:s?lees(s.joint):0}),pak:s?lees(s.pack):1})
 }
 box.vrijMaterialen=p=>{
   const data=veilig(()=>haal(p))||{}
   return vlakken(p).map(z=>{
     const x=veilig(()=>maak(z,p,data))
     if(!x)return {naam:z.naam,info:'Controleer het materiaal in het basisontwerp.'}
     const d=x.d,formaat=steen(d)?n(d.lengteCm)+' × '+n(d.breedteCm)+' cm · voeg '+n(d.voegMm)+' mm':n(d.laagCm)+' cm laag'
     return {naam:z.naam,info:titel(d)+' '+formaat+' · '+n(d.reservePct)+'% extra · '+x.info}
   })
 }
 function aanpassen(index){
  if(box.open)return
  const toestand=box.materiaalPlan()
  if(!toestand)return
  volgende={index,profiel:toestand.prefix}
  id('open3').click()
  clearTimeout(opstart);opstart=setTimeout(()=>volgende=null,13000)
 }
 function vernieuw(){
  const p=plan=box.materiaalPlan()
  const data=p&&(veilig(()=>haal(p))||{})
  const lijst=p?vlakken(p).map(z=>veilig(()=>maak(z,p,data))).filter(Boolean):[]
  const vind=key=>lijst.filter(x=>vlakken(p)[x.index]?.key===key).map(x=>({...x,wijzig:()=>aanpassen(x.index)}))
  const eigenVak=p&&p.selectie&&!id('deelbreedte').hasAttribute('aria-invalid')?vind(p.selectie):[]
  const keuze=p?vind(p.picked):[]
  toon(keuze);strook(eigenVak)
  const route=id('deelroute')
  if(eigenVak.length)route.style.display='none'
  else route.style.removeProperty('display')
  boven(lijst.map(x=>({...x,kop:x.naam+' · '+titel(x.d).toLowerCase(),wijzig:()=>aanpassen(x.index)})))
  if(keuze.length&&p.picked==='terras'){
   const hint=$('#effect small')
   if(hint&&hint.textContent.startsWith('Neem de maten'))hint.textContent='Meet tot de binnenkant van de opsluitband.'
   const link=$('#volgende a')
   if(link&&link.pathname==='/klinkers-per-m2-berekenen/'){
    link.style.cssText='background:transparent;color:#13533f;text-decoration:underline;box-shadow:none;padding:6px;border:0;min-height:44px'
    link.textContent='Liever klinkers? Reken met '+n(keuze[0].d.nettoM2)+' m² →'
    link.onclick=e=>{
     e.preventDefault()
     try{
      sessionStorage.setItem('m1-klinker',JSON.stringify({a:keuze[0].d.nettoM2,t:Date.now()}))
      location.assign(link.pathname)
     }catch{link.textContent='Opslag geblokkeerd. Neem '+n(keuze[0].d.nettoM2)+' m² over →';link.onclick=null}
    }
   }
  }
 }
 function beeld(){
  const f=box.querySelector('iframe')
  if(!f||gekoppeld===f)return
  gekoppeld=f
  f.addEventListener('load',()=>{
   const doc=f.contentDocument,velden=doc?.getElementById('options')
   if(!velden)return
   const zoek=k=>doc.getElementById(k)
   const zet=ingang(velden,true,true)
   let ronde=0
   async function leesKeuze(){
    const token=++ronde
    const p=box.materiaalPlan(),zone=zoek('zone')
    if(!box.open||!p||!zoek('garden').open)return
    if(volgende&&volgende.profiel===p.prefix&&zone.options.length===vlakken(p).length&&zone.options[volgende.index]&&!zoek('issue').textContent){
     const idx=volgende.index;volgende=null
     if(zone.selectedIndex!==idx){zone.selectedIndex=idx;zone.dispatchEvent(new Event('change',{bubbles:true}))}
     zoek('order').click();zoek('order').focus();return
    }
    const plek=zoek('breakdown')
    if(!plek){zet([]);return}
    const reserve=zoek('opt-reserve')
    if(reserve&&/^\d{1,3}\.\d{3}$/.test(reserve.value.trim())){
     zet([],'Geen lijst. Gebruik voor de reserve een komma of vul 1 in voor 1%.')
     return
    }
    zet([])
    const a=zoek('export'),z=vlakken(p)[zone.selectedIndex]
    if(!z||!a||a.hidden||zoek('issue').textContent||zoek('allBody').hidden||!a.href.startsWith('blob:'+location.origin+'/'))return
    const url=a.href
    try{
     const d=await (await fetch(url)).json()
     if(token!==ronde||!box.open||url!==a.href||!a.isConnected||z.nettoM2!==d.nettoM2)return
     const pak=lees(zoek('opt-pack').value),unit=zoek('opt-unit')?.value,dicht=zoek('opt-density')?.value
     if(d.reservePct!==lees(zoek('opt-reserve').value))return
     const keuze=veilig(()=>f.contentWindow.tuinBeeld.keuze(p.prefix))
     const gekozen=keuze?.id===z.key?keuze:!onbekend.has(p.prefix)&&veilig(()=>haal(p)[z.key])
     const type=({terras:'tile',klinkers:'brick',grind:'gravel',split:'gravel'})[d.soort]
     const tint=gekozen?.type===type&&Number.isInteger(gekozen.tone)?gekozen.tone:null
     const kleur=kleuren[type]?.[tint]||''
     const x=klaar({naam:z.naam,d,pak,unit,dicht:dicht?lees(dicht):undefined,tuin:true,beeld:true,tint,kleur,profiel:p.prefix,vlak:z.key})
     zet([{...x,kop:'Boodschappenlijst bekijken',info:''}])
    }catch{ /* Bij een verlopen export blijft de eigen tuinlijst beschikbaar. */ }
   }
   f.contentWindow.addEventListener('tuin:keuze',leesKeuze)
   f.contentWindow.addEventListener('tuin:bewerkt',leesKeuze)
   observeer(zoek('bill'),leesKeuze)
   observeer(zoek('issue'),leesKeuze)
   observeer(zoek('export')||velden,leesKeuze)
   observeer(zoek('saved'),()=>{
    if(zoek('saved').textContent.includes('lukt niet'))onbekend.add(box.materiaalPlan()?.prefix)
   })
  })
 }
 observeer(box,beeld)
 observeer(box,()=>{
  if(!box.open){volgende=null;clearTimeout(opstart);sluitKaart?.();vernieuw()}
 },{attributes:true,attributeFilter:['open']})
 observeer(id('effect'),vernieuw)
 observeer(id('regels'),vernieuw)
 observeer(id('bestemming'),vernieuw,{attributes:true,attributeFilter:['hidden']})
 observeer(id('naam6'),vernieuw)
 observeer(id('deelbreedte'),vernieuw,{attributes:true,attributeFilter:['aria-invalid']})
 observeer(id('uitkomst'),vernieuw,{attributes:true,attributeFilter:['hidden']})
 window.addEventListener('tuin-kr2-gewist',()=>{
  if(plan?.prefix)veilig(()=>localStorage.removeItem(plan.prefix+'-bestellijst'))
  onbekend.clear();queueMicrotask(vernieuw)
 })
 window.addEventListener('tuin:plan-wijzig',vernieuw)
 window.addEventListener('tuin:berekend',vernieuw)
 window.addEventListener('pageshow',vernieuw)
 window.addEventListener('storage',e=>{if(e.url!==box.querySelector('iframe')?.src&&plan&&e.key===plan.prefix+'-materialen'){onbekend.add(plan.prefix);sluitKaart?.();vernieuw()}})
 vernieuw()
}
if(id('resultPanel')){
 veilig(()=>{
  const sleutel='m1-klinker',s=sessionStorage.getItem(sleutel)
  if(!s)return
  sessionStorage.removeItem(sleutel)
  const {a,t}=JSON.parse(s)
  if(new URL(document.referrer).origin!==location.origin||new URL(document.referrer).pathname!=='/tuinaanleg/'||Date.now()-t>30000||Date.now()<t||!Number.isFinite(a)||a<=0)return
  id('oppervlakM2').value=String(a).replace('.',',')
  id('oppervlakM2').dispatchEvent(new Event('input',{bubbles:true}))
 })
 gericht(true)
}else if(id('tuinvenster'))tuin()
else if(id('rekensom'))gericht(false)

})();

// Losse rekenvoorbeelden. Geen productdata of formule van kWh naar centimeters.
const examples=[
 {kwh:2.5,a:800,b:800,c:300},
 {kwh:5,a:800,b:1200,c:300},
 {kwh:10,a:800,b:1450,c:300}
]
const nl=n=>String(n).replace('.',',')
const size=x=>[x.a,x.b,x.c].map(mm=>nl(mm/10)).join(' × ')
const own=s=>s.own.some(k=>['a','b','c'].includes(k))
export function heightControl(s){
 const low=Math.min(300,s.b),high=Math.max(2000,s.b)
 return '<div class="adjust"><label for="heightSlider">Hoogte batterij <output id="heightNow" for="heightSlider">'+nl(s.b/10)+' cm</output></label>'+
 '<div class="adjustLine"><button type="button" id="shorter" aria-label="Batterij 5 cm lager">−</button>'+
 '<input id="heightSlider" type="range" min="'+low/10+'" max="'+high/10+'" step="0.1" value="'+s.b/10+'">'+
 '<button type="button" id="taller" aria-label="Batterij 5 cm hoger">+</button></div></div>'
}
export function choices(s,energy){
 if(!energy?.capacity)return ''
 const cap=energy.capacity
 const buttons=examples.map((x,i)=>{
   const selected=x.kwh===cap&&size(x)===size(s)&&!own(s)
   return '<button data-do="set'+i+'" aria-pressed="'+selected+'"><b>'+nl(x.kwh)+' kWh</b><span>'+nl(x.b/10)+' cm hoog</span></button>'
 }).join('')
 return '<div class="packs"><h2>Of kies een voorbeeld</h2><div class="samples">'+buttons+'</div>'+
 '<p>Alle drie zijn 80 cm breed en 30 cm diep. De echte maten verschillen per model.</p>'+
 '<div class="storage"><strong>Alleen opslag</strong><button data-do="less" aria-label="0,5 kWh minder" '+(cap<=.5?'disabled':'')+'>−</button><output>'+nl(cap)+' kWh</output><button data-do="moreCap" aria-label="0,5 kWh meer" '+(cap>=20?'disabled':'')+'>+</button></div>'+
 '<p>Hier kies je hoeveel stroom je opslaat. De maten blijven gelijk.</p></div>'
}
export function changePack(id,s,energy){
 if(!energy?.capacity)return
 const x=examples[Number(id.slice(3))]
 const old=energy.capacity
 if(id==='less'||id==='moreCap'){
   const value=Math.max(.5,Math.min(20,Math.round((old+(id==='less'?-.5:.5))*10)/10))
   if(value!==old)return {value,next:s}
 }else if(/^set[0-2]$/.test(id)){
   const {kwh:value,a,b,c}=x
   return {value,next:{...s,a,b,c,own:s.own.filter(k=>!['a','b','c'].includes(k))},confirm:own(s)?'Je eigen batterijmaten vervangen door '+size(x)+' cm en '+nl(value)+' kWh?':''}
 }
}
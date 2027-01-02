import {keys,toSite,inputError} from './basis/model.js'
import {resize,selectRoom,category} from './app/room.js'
const host=document.querySelector('#airco-eenvoud')
const root=host.attachShadow({mode:'open'})
const css=document.createElement('link'),app=document.createElement('div')
app.id='app'
css.rel='stylesheet'
css.href=new URL('./kamer.css',import.meta.url).href
const style=new Promise((ok,fail)=>{css.onload=ok;css.onerror=fail})
root.append(css,app)
const form=document.querySelector('#airco')
const original=document.querySelector('#rond')
const shortcut=document.querySelector('[data-offerte-shortcut]')
const slot=document.getElementById('offerte-aanvraag')
let current,classic,formDirty=false
function linkForm(d){
 current=d
 if(!form||formDirty)return
 const values=toSite(d.r)
 for(const k of keys)form.elements[k].value=values[k]
 const result=document.querySelector('#result')
 result.replaceChildren()
 const dt=document.createElement('dt'),dd=document.createElement('dd')
 dt.textContent='Rechthoekige ruimte'
 dd.textContent=d.r.L?'Deze rekenhulp rekent met de volle rechthoek. In de planner is de uitsparing al afgetrokken.':'Controleer je invoer en kies Bereken indicatie.'
 result.append(dt,dd)
}
function enable(){
 if(!form)return
 classic=document.createElement('details')
 classic.id='airco-standaard'
 const title=document.createElement('summary')
 title.textContent='Liever alleen rekenen?'
 classic.append(title)
 const bar=document.querySelector('#rekenstand'),grid=form.closest('.calc-grid')
 bar.before(classic)
 classic.append(bar,grid)
 const use=document.createElement('button')
 use.type='button'
 use.textContent='Bekijk deze maten in mijn kamer'
 const msg=document.createElement('p')
 msg.setAttribute('role','status')
 classic.append(use,msg)
 form.addEventListener('input',()=>{formDirty=true})
 form.addEventListener('change',()=>{formDirty=true})
 use.onclick=()=>{
  const vals={}
  for(const key of keys){
   const el=form.elements[key],value=Number(el.value)
   const issue=el.value===''?'Vul alle maten en rekengegevens in.':inputError(key,value)
   if(issue){msg.textContent=issue;el.focus();return}
   vals[key]=value
  }
  formDirty=false
  current.change(r=>{
   for(const [k,id] of [['w','l'],['d','b'],['h','h']]){
    const mm=Math.round(vals[id]*1000)
    if(r[k]!==mm)resize(r,k,mm)
   }
   if(vals.roomType!==r.calc.roomType)selectRoom(r,vals.roomType===1.1?2:vals.roomType===1.15?3:0)
   for(const key of keys.slice(3))r.calc[key]=vals[key]
   r.example=false;r.missing=[]
  })
  classic.open=false
  msg.textContent=''
  current.exterior(false)
  root.querySelector('.segment button').click()
  root.querySelector('.visual').focus({preventScroll:true})
  window.scrollTo({top:0,behavior:'instant'})
 }
 original.slot='site'
 host.append(original)
 document.body.classList.add('met-aircokamer')
 // Het oorspronkelijke formulier en de bijbehorende toestemmingen blijven op de site.
 if(shortcut&&slot){
  shortcut.addEventListener('click',()=>{slot.hidden=false},true)
  slot.hidden=location.hash!=='#offerte-aanvraag'
 }
 function jump(){
  const target=document.getElementById(location.hash.slice(1))
  if(!target)return
  if(classic.contains(target))classic.open=true
  if(target===slot)slot.hidden=false
  requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))
 }
 window.addEventListener('hashchange',jump)
 jump()
}
try{
 await style
 const module=await import('./app/main.js')
 let ready=false
 module.start(app,d=>{
   if(!ready){ready=true;enable()}
   linkForm(d)
 })
}catch{
 host.hidden=true
 if(!form)document.querySelector('#airco-terug').hidden=false
}

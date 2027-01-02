import {initial,geometry,summary,cm,parse,sides} from './geometry.js'
export const rooms={
 Bijkeuken:{},Garage:{w:1450,h:1800,d:700,r:650},Berging:{w:1100,h:1550,d:570,cw:220},'Technische ruimte':{w:950,h:1700,d:450}
}
export const roomNames=Object.keys(rooms)
export const room=roomNames[Number(new URLSearchParams(location.search).get('r'))]||roomNames[0]
export function preset(name){return {...structuredClone(initial),room:name,...rooms[name]}}
const common=['a','b','c','wall','extra',...sides]
const read=k=>{try{return JSON.parse(sessionStorage.getItem('plekken.1.'+k))}catch{return null}}
export const recent=()=>roomNames.find(r=>r===read('laatste'))||roomNames[0]
function saved(name){
 const s=preset(name),raw=read(name)
 if(raw)for(const k of Object.keys(initial)){
 const v=raw[k]
 if(k==='own'&&Array.isArray(v))s.own=v.filter(key=>Object.hasOwn(initial,key))
 else if(typeof initial[k]==='boolean'&&typeof v==='boolean')s[k]=v
 else if(typeof initial[k]!=='boolean'&&Number.isInteger(v)&&parse(k,cm(v))===v)s[k]=v
 }
 // De oude garage had standaard een deur. Behoud apart ingevoerde deurmaten.
 if(name==='Garage'&&raw&&!raw.garageV2&&s.r===rooms.Garage.r&&s.dh===initial.dh&&!s.own.some(k=>k==='r'||k==='dh'))s.door=false
 // Alleen de oude voorbeeldobstakels en de niet bewerkte voorbeelddiepte vervangen.
 if(raw&&!raw.openRoom){
   if(name==='Berging'&&s.cw===220&&!s.own.some(k=>['cw','ch','cd','cx'].includes(k)))s.cab=false
   if(name==='Technische ruimte'){
     if(s.d===295&&!s.own.includes('d'))s.d=rooms[name].d
     if(!s.own.some(k=>['ph','pd'].includes(k)))s.plinth=false
   }
 }
 return s
}
export function current(name){
 const s=saved(name),device=saved(recent())
 for(let k of common)s[k]=device[k]
 s.own=s.own.filter(k=>!common.includes(k)).concat(device.own.filter(k=>common.includes(k)))
 return s
}
export function persist(s){
 try{
 sessionStorage.setItem('plekken.1.'+s.room,JSON.stringify({...s,garageV2:true,openRoom:true}))
 sessionStorage.setItem('plekken.1.laatste',JSON.stringify(s.room))
 }catch{return false}
 return true
}
export function overview(name){
 const s=current(name),g=geometry(s),r=summary(s,g)
 const sizes=keys=>keys.map(k=>cm(s[k])).join(' × ')+' cm'
 const source=keys=>keys.every(k=>s.own.includes(k))?'Eigen maten':keys.some(k=>s.own.includes(k))?'Deels voorbeeld':'Voorbeeld'
 const obstacles=[s.door?'deur':'',s.cab?'kast':'',s.plinth?'plint':''].filter(Boolean).join(', ')
 return {name,size:sizes(['w','h','d']),source:source(['w','h','d']),box:sizes(['a','b','c']),device:source(['a','b','c']),type:s.wall?'Wandmodel':'Vloermodel',obstacles,wall:s.left?'Linkerwand':'Achterwand',...r}
}

// Zoek uitsluitend een vrije getekende positie, met dezelfde maten en obstakels.
// Geen automatische toepassing. De bestaande botsingstoets beslist ook op de mm-grens.
let last,proposal
export function suggest(s){
 if(last===s)return proposal
 last=s;proposal=null
 const g=geometry(s)
 if(g.free.some(x=>x<0)||!(g.hits.length||g.extraHits.length))return null
 const {x,z,w,d}=g.body,limitX=g.space.w-w,limitZ=g.space.d-d
 const options=[['x',-1,'naar links',x,limitX],['x',1,'naar rechts',x,limitX],['z',1,'naar voren',z,limitZ],['z',-1,'naar achteren',z,limitZ]]
 for(let mm=1;mm<=Math.max(limitX,limitZ,x,z);mm++){
 for(let [axis,sign,name,from,limit] of options){
 const to=from+sign*mm
 if(to<0||to>limit)continue
 const patch={[axis]:to},next=geometry({...s,...patch})
 if(!next.hits.length&&!next.extraHits.length){
 proposal={patch,text:'Schuif '+cm(mm)+' cm '+name}
 return proposal
 }
 }
 }
 return null
}

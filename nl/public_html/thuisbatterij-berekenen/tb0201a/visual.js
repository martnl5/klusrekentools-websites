const root=document.getElementById("tb-app").shadowRoot,body=root.getElementById("tb-body");
import {iconScale,flatDevice} from './illustratie.js'
let scale=1,painted
import {icon} from './art.js'
import {roomNames,recent} from './rooms.js'
let room=roomNames.indexOf(recent())
const $=id=>root.getElementById(id)
const visual=$('visual'),view=$('viewport'),canvas=$('canvas'),pin=$('power'),pause=$('pause')
let mode='day',angle=10,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,model,points,base,engine,flat=true,raf
function route(pts,color){
 const [x,y]=pts[0]
 let path='<g stroke-linejoin="round" fill="none" stroke-linecap="round">'
 for(let [stroke,width,klass] of [['#123638a0',16,''],[color,11,''],['white',5,'run']])
 path+='<polyline class="'+klass+'" points="'+pts.join(' ')+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
 let pair=1,max=0
 for(let i=1;i<pts.length;i++){let len=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(len>max){pair=i;max=len}}
 const [a,b]=pts[pair-1],[u,v]=pts[pair]
 path+='<path d="M-9 -10L6 0 -9 10" transform="translate('+(a+u)/2+' '+(b+v)/2+') rotate('+Math.atan2(v-b,u-a)*180/Math.PI+')" stroke="#143b36" stroke-width="9"/><path d="M-9 -10L6 0 -9 10" transform="translate('+(a+u)/2+' '+(b+v)/2+') rotate('+Math.atan2(v-b,u-a)*180/Math.PI+')" stroke="white" stroke-width="5"/>'
 return path+'</g><circle cx="'+x+'" cy="'+y+'" r="9" stroke="#fff" stroke-width="3" fill="'+color+'"/>'
}
function energy(){
 let d=mode==='day',e=mode==='evening',pv=d&&model?.opwek>0,battery=!!model?.b.ontladen,home=!!model?.verbruik
 let text=!model?'Controleer je invoer.':pv?
 (battery?'Zon voedt huis en batterij.'+(model.b.teruggeleverd?' De rest gaat naar het net.':''):home?'Je huis gebruikt zonnestroom.'+(model.e.teruggeleverd?' De rest gaat naar het net.':''):'De zon levert stroom aan het net.'):
 !home?'Geen verbruik in huis.':e&&battery?'De batterij levert stroom aan je huis.':mode==='night'&&battery?'Batterij leeg. Stroom komt van het net.':'Je huis krijgt stroom van het net.'
 $('state').firstElementChild.textContent=!model?'Controleer je invoer':'Voorbeeld · '+(pv?battery?'Opladen':'Zonnestroom':e&&battery?'Ontladen':home?'Stroom van het net':'Geen verbruik')
 $('tip').innerHTML=icon(pv?'bolt':'cube')+'<span>'+text+'</span>'
 $('state').lastElementChild.textContent=roomNames[room]+(model?' · '+String(model.capaciteit).replace('.',',')+' kWh':'')
 $('target').setAttribute('aria-label','Batterij in de '+roomNames[room].toLowerCase()+'. Bekijk vier plekken in huis')
 if(!points)return
 const {cells,solar,net,home:h,battery:b}=points
 const fraction=battery?Math.min(1,model.e.teruggeleverd/365/model.capaciteit)*(d?1:e?.4:0):0
 let svg=(points.shell||"")+cells.map((p,i)=>'<polygon points="'+p.join(' ')+'" style="fill:'+(i<6*fraction?'#66ff9e':'#445c58')+'"/>').join('')
 if(pv){
 if(model.e.directZelfGebruikt||battery||model.b.teruggeleverd)svg+=route(solar,'#ffae00')
 if(battery)svg+=route(b,'#0eb678')
 if(model.b.teruggeleverd)svg+=route(net,'#178fd2')
 }else if(home)svg+=e&&battery?route([...b].reverse(),'#0eb678'):route([...net].reverse(),'#178fd2')
 if(home&&(!pv||model.e.directZelfGebruikt))svg+=route(h,pv?'#ffae00':e&&battery?'#0eb678':'#178fd2')
 $('flow').innerHTML=svg
 const [[x0,y0],[x1,y1]]=points.face,x=(x0+x1)/20,y=y1/7.576
 $('target').style.left=x+'%';$('target').style.top=(y0+y1)/15.152+'%'
 $('target').style.width=(x1-x0)/10+'%';$('target').style.height=(y1-y0)/7.576+'%'
 placeButton(x,y)
 $('leader').style.left=(x-2.9)+'%'
 $('leader').style.top=(y-5.3)+'%'
 $('net').style.right=Math.max(0,(100-net.at(-1)[0]/10)-12)+'%'
 $('net').style.top='19%'
 $('zon').style.left='29%';$('zon').style.top='0%'
}
function draw(){
 if(!flat)try{points=engine.render(mode,angle,Math.min(1550,Math.max(740,Math.round(view.clientWidth*devicePixelRatio*1.35))),room,scale)}catch{fallback();return}
 else points=flatDevice(base,scale,mode)
 painted=scale
 const src='/thuisbatterij-berekenen/tb0201a/'+mode+(room||'')+'.webp'
 if(!$('still').src.endsWith(src))$('still').src=src
 $('viewport').setAttribute('aria-label','Voorbeeldwoning met de batterij in de '+roomNames[room].toLowerCase())
 $('still').hidden=!flat;canvas.hidden=flat
 $('turn').hidden=flat
 $('toggle').textContent=flat?'3D':'2D'
 $('toggle').setAttribute('aria-label',flat?'Bekijk in 3D':'Bekijk in 2D')
 if(!engine){$('toggle').textContent='2D';$('toggle').setAttribute('aria-label','2D-weergave')}
 $('left').disabled=angle<=-18;$('right').disabled=angle>=43
 visual.dataset.mode=mode;energy()
}
function fallback(){
 flat=true;engine=null;draw()
 $('toggle').disabled=true;$('toggle').textContent='2D';$('toggle').setAttribute('aria-label','2D-weergave')
}
export function update(data){
 model=data
 scale=iconScale(Number($('capSlider').value))
 if(points&&painted!==scale){
   cancelAnimationFrame(raf)
   raf=requestAnimationFrame(draw)
 }else energy()
}
function placeButton(x,y){
 const house=$('house'),w=house.clientWidth,h=house.clientHeight
 if(!w||!h)return
 const sideGap=(view.clientWidth-w)/2,topGap=(view.clientHeight-h)/2
 const below=Math.min(topGap+h*Math.max(.94,(y+12)/100),view.clientHeight-pin.offsetHeight-3)
 const line=(x-2.9)*w/100,edge=Math.max(6-sideGap,Math.min(w+sideGap-pin.offsetWidth-5,line-pin.offsetWidth*.79))
 pin.style.left=edge+'px'
 house.style.setProperty('--label-y',(below-topGap)+'px')
}
function size(){
 $('invite').textContent=matchMedia('(pointer:coarse), (max-width:880px)').matches?'Tik op de batterij':'Klik op de batterij'
 view.style.setProperty('--size',Math.floor(Math.min(view.clientWidth,view.clientHeight*(view.clientHeight<300?1.24:1.40)))+'px')
 if(points){const [[x0],[x1,y]]=points.face;placeButton((x0+x1)/20,y/7.576)}
}
new ResizeObserver(size).observe(view);size()
for(const button of root.querySelectorAll('[data-time]'))button.onclick=()=>{
 mode=button.dataset.time
 for(let b of root.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',String(b===button))
 draw()
}
function motion(){
 visual.classList.toggle('paused',paused)
 pause.innerHTML=paused?icon('play')+'Afspelen':icon('pause')+'Pauze'
}
motion();pause.onclick=()=>{paused=!paused;motion()}
$('toggle').disabled=true
$('toggle').onclick=()=>{flat=!flat;angle=10;draw()}
function turn(a){if(flat)return;angle=Math.max(-18,Math.min(a,43));cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
$('left').onclick=()=>turn(angle-12);$('right').onclick=()=>turn(angle+12)
let drag
view.onpointerdown=e=>{
 if(!e.isPrimary){drag=null;return}
 if(flat||e.target.closest('button'))return
 drag={x:e.clientX,a:angle};view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{if(drag&&Math.abs(e.clientX-drag.x)>4)turn(drag.a+(e.clientX-drag.x)*.22)}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=()=>drag=null
function zoom(){
 const big=visual.classList.toggle('big')
 $('fit').innerHTML=big?icon('close')+'Terug':icon('full')
 $('fit').setAttribute('aria-label',$('fit').title=big?'Terug':'Groter bekijken')
 for(let el of root.querySelectorAll('header,.sub,.choose,aside,.under,.block,footer,.skip'))el.inert=big
 $('fit').focus({preventScroll:true})
}
$('fit').onclick=zoom
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]')&&visual.classList.contains('big'))zoom()})
canvas.addEventListener('webglcontextlost',fallback)
async function init(){
 try{
 base=await (await fetch('/thuisbatterij-berekenen/tb0201a/points.json')).json();draw()
 if(!window.WebGL2RenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'}))return fallback()
 engine=(await import('./render.js')).renderer(canvas);flat=false;draw()
 $('toggle').disabled=!engine
 }catch{fallback()}
}
addEventListener('roomchoice',()=>{room=roomNames.indexOf(recent());draw()})
requestAnimationFrame(init)

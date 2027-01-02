import * as T from '/thuisbatterij-berekenen/tb0201a/three.module.js'
import {build,unit,poleX} from './house.js'
export function renderer(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 const c=new T.OrthographicCamera(-6,6,4.6,-4.6,.1,80)
 let scene,prev,framing,lastAngle
 function clear(){scene?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();o.shadow?.dispose()})}
 function render(mode,angle=10,w=1100,room=0,scale=1){
 if(mode+room!==prev){clear();scene=build(mode,room);prev=mode+room;framing=null}
 const device=scene.getObjectByName('battery')
 device.visible=scale>0
 device.scale.y=scale
 if(!framing||angle!==lastAngle){
 const az=angle*Math.PI/180
 c.position.set(17*Math.sin(az),6.35,17*Math.cos(az));c.lookAt(0,1.94,0);c.updateMatrixWorld()
 const pts=[]
 scene.traverse(o=>{if(o.geometry&&o.parent!==device){
 let a=o.geometry.attributes.position
 for(let i=0;i<a.count;i+=2)pts.push(new T.Vector3().fromBufferAttribute(a,i).project(c))}})
 const bounds=new T.Box3().setFromPoints(pts),mid=bounds.getCenter(new T.Vector3())
 const half=Math.max(3*(bounds.max.x-bounds.min.x),2.3*(bounds.max.y-bounds.min.y)*1.32)*1.018
 framing={mid,half};lastAngle=angle
 }
 const {mid,half}=framing
 const v=V=>new T.Vector3(...V).project(c)
 c.left=mid.x*6-half;c.right=mid.x*6+half;c.top=mid.y*4.6+half/1.32;c.bottom=mid.y*4.6-half/1.32;c.updateProjectionMatrix()
 if(canvas.width!==w)r.setSize(w,Math.round(w/1.32),false)
 r.render(scene,c)
 function point(x,y,z){const p=v([x,y,z]);return [+((1+p.x)*500).toFixed(2),+((1-p.y)*500/1.32).toFixed(2)]}
 const {x,y,z,w:bw,h:bh,d}=unit,front=z+d/2+.037
 const cell=i=>[[-.3,.052],[.3,.052],[.3,-.052],[-.3,-.052]].map(([dx,dy])=>point(x+dx,y+(.54+.14*i+dy)*scale,front))
 const face=[point(x-bw/2,y+bh*scale,front),point(x+bw/2,y,front)]
 const opening=[point(-3.56,3.32,1.44),point(2.84,.32,1.44)]

 const junction=point(-.35,.22,2.15),house=point(.85,1.01,1.1)
 const solar=[point(-1.42,4,1.46),point(-1.42,3.43,1.94),point(-.36,3.33,1.8),point(-.36,.27,1.8),junction]
 const battery=[junction,point(x,.22,2.15),point(x,.42,1.31),point(x,y+.28*scale,front)]
 const net=[junction,point(3.43,.22,2.15),point(poleX,.22,1.53),point(poleX,.22,.02),point(poleX,1.332,.02)]
 const home=[junction,house]
 const cells=Array.from({length:6},(_,i)=>cell(i))
 const base=point(x,y,front),top=point(x,y+bh,front),rear=point(x,y,z-d/2)
 c.left=-6;c.right=6;c.top=4.6;c.bottom=-4.6;c.updateProjectionMatrix()
 return {cells,solar,battery,net,home,face,opening,base,top,rear}
 }
 return {render,dispose(){clear();r.dispose()}}
}
// Alleen voor het pictogram. Deze schaal wordt nooit als invoer voor de maatplanner gebruikt.
const stops=[[.5,.49],[2.5,80/120],[5,1],[10,145/120],[20,1.48]]
export function iconScale(value){
 const i=stops.findIndex(([k])=>k>=value)
 if(i<1)return stops[i===0?0:stops.length-1][1]
 const [lo,a]=stops[i-1],[hi,b]=stops[i]
 return a+(b-a)*(value-lo)/(hi-lo)
}

// De vaste 2D-camera is orthografisch. Projecteer de kast en het display vanuit het voetpunt.
export function flatDevice(p,scale,mode){
 if(!p?.base)return p
 const [x,y]=p.base,h=(y-p.top[1])*scale
 const [l,r]=p.face,u=(r[0]-l[0])/2,v=r[1]-y
 const dx=p.rear[0]-x,dy=p.rear[1]-y
 const pos=(a,b,z=0)=>[x+u*a+dx*z,y+v*a-h*b+dy*z]
 const quad=(color,...points)=>'<path fill="'+color+'" d="M'+points.join('L')+'Z"/>'
 const front=(c,w,a,b)=>quad(c,pos(-w,a),pos(w,a),pos(w,b),pos(-w,b))
 let shell=front('#354745',.91,0,.1)
 shell+=quad(mode==='day'?'#acb8af':'#8c816f',pos(1,.05),pos(1,.05,1),pos(1,1,1),pos(1,1))
 shell+=quad('#fffdef',pos(-1,1),pos(1,1),pos(1,1,1),pos(-1,1,1))
 shell+=front(mode==='day'?'#fffef3':'#f6dfbd',1,.05,1)
 shell+=front('#143735',.72,.25,.89)+front('#37544c',.4,.16,.2)
 const cells=Array.from({length:6},(_,i)=>{
 const cy=(.54+i*.14)/1.56,off=.052/1.56
 return [pos(-.58,cy+off),pos(.58,cy+off),pos(.58,cy-off),pos(-.58,cy-off)]
 })
 return {...p,shell,face:[pos(-1,1),pos(1,0)],cells,battery:[...p.battery.slice(0,-1),pos(0,.28/1.56)]}
}
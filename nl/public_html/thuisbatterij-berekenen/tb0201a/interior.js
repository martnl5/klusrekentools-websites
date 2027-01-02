// Voorbeeldinrichting naast de meetruimte. Geen van deze objecten telt als invoer.
export function frameRoom(s,p,q){
 const wide=Math.max(p.w,q.x+q.w)
 const height=Math.max(p.h,q.y+q.h,s.door?s.dh:0)
 const depth=Math.max(p.d,q.z+q.d)
 const side= s.left ? -1 : 1
 const margin=Math.max(210,Math.min(400,wide*.25))
 const extension=Math.min(810,Math.max(620,wide*.77))
 return {x:side===1?-margin:-extension,y:-65,z:0,
 w:wide+extension+margin,h:Math.max(height+160,2140),d:Math.max(820,depth)}
}
export function furnish(box,s,g,Texture,srgb){
 const W=g.space.w
 const base=s.left?-130:W+130
 const place=(x,y,z,w,h,d,c,r=0,map=null,cast=true)=>box(s.left?base-x-w:base+x,y,z,w,h,d,c,r,map,cast)
 const ink='#213b42',steel='#9aa9ab',oak='#c58a52',ivory='#fffdf3',mint='#578d80'
 const X=(x,w)=>s.left?base-x-w:base+x
 function paint(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'))
 const tex=new Texture(canvas);tex.colorSpace=srgb
 return tex
 }
 function shelf(y,width=820){
 place(0,y,0,width,34,315,oak,5)
 for(let x of [44,width-63]){
 place(x,y-142,0,20,142,24,ink,4)
 place(x,y-21,0,20,21,258,ink,3)
 }
 }
 function container(x,y,w,h,c){
 place(x,y,25,w,h,246,c,12)
 place(x-4,y+h-22,22,w+8,22,252,c,5)
 place(x+w*.33,y+h*.51,272,w*.34,25,4,ivory,2)
 }
 function bottle(x,y,h,c){
 place(x,y,70,80,h-43,87,c,23)
 place(x+23,y+h-47,99,36,47,38,ivory,7)
 place(x+11,y+h*.28,156,58,h*.28,3,ivory,1)
 }
 function windowAt(x,y,w,h){
 place(x,y,2,w,h,36,ivory,5)
 const glass=place(x+40,y+40,39,w-80,h-80,10,'#b3dde8',1)
 glass.material.emissive.set('#668ea1')
 place(x+20,y+h*.53,49,w-40,25,15,ivory,2)
 place(x+w*.5,y+20,49,26,h-40,15,ivory,2)
 place(x-18,y-16,0,w+36,36,152,oak,5)
 }
 function drum(ctx){
 const arc=(r,fill)=>{ctx.beginPath();ctx.arc(256,256,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 ctx.fillStyle='#f9faf7';ctx.fillRect(0,0,512,512)
 const metal=ctx.createLinearGradient(0,0,478,512)
 for(let [t,c] of [[0,'#556773'],[.32,'#fbfefe'],[.44,'#83979b'],[.67,'#d7e8e8'],[1,'#697d87']])metal.addColorStop(t,c)
 arc(238,'#819197');arc(234,metal);arc(209,'#213238');arc(192,'#3f5057')
 const glass=ctx.createRadialGradient(330,350,2,256,256,180)
 glass.addColorStop(0,'#5b7a89');glass.addColorStop(.97,'#101e29')
 arc(181,glass)
 ctx.lineWidth=18;ctx.strokeStyle='#9abcca99';ctx.beginPath();ctx.arc(256,256,146,3.54,4.87);ctx.stroke()
 ctx.strokeStyle='#0a1a1f';ctx.lineWidth=12;ctx.beginPath();ctx.arc(256,256,219,-.29,.29);ctx.stroke()
 }
 // Een lage plint in de achtergrond eindigt vóór het getekende meetvak.
 place(-88,0,0,2580,60,15,'#8e928e',2)
 if(s.room==='Bijkeuken'){
 const white='#f9faf7'
 place(0,8,0,603,839,565,white,14)
 place(16,0,16,570,25,520,ink,4)
 place(8,33,564,586,663,10,white,4)
 place(64,100,574,478,478,5,'#ffffff',0,paint(512,512,drum))
 place(11,704,566,581,130,13,'#eaede9',3)
 place(25,724,578,158,90,9,white,4);place(45,778,588,117,6,6,steel)
 place(231,728,580,80,80,29,steel,14)
 place(349,734,579,212,68,6,ink,2);place(455,757,586,80,15,3,'#8dd9d7')
 place(622,0,0,920,856,564,mint,4)
 for(let j=0;j<2;j++){place(637+j*447,50,565,431,795,25,'#78a498',4);place(765+j*447,747,591,159,15,28,ink,6)}
 place(-18,853,0,1600,47,633,oak,7)
 place(23,900,60,436,61,287,'#488982',22);place(44,961,65,390,63,275,'#c7e0d7',22)
 bottle(495,900,244,'#e19b46');bottle(590,900,208,ivory)
 shelf(1460)
 container(30,1494,281,204,'#bd8e57');bottle(393,1494,235,mint);bottle(505,1494,187,ivory)
 windowAt(960,1120,920,996)
 }else if(s.room==='Garage'){
 place(0,99,0,960,781,472,'#973f29',7)
 for(let x of [49,825])place(x,0,104,75,120,105,ink,16)
 for(let j=0;j<5;j++){place(13,127+j*149,472,933,139,14,'#bf5135',5);place(62,222+j*149,487,830,23,14,steel,3)}
 place(-17,875,0,996,58,516,ink,6)
 place(0,1032,0,947,851,34,'#516469',3)
 for(let j=0;j<5;j++){
 const h=403-j*32
 place(74+j*108,1380+j*32,36,27,h,32,steel,8)
 place(60+j*108,1374+j*32,61,57,158,30,j%2?oak:'#e59639',9)
 place(38+j*108,1764,48,99,46,46,'#bbc7c8',5)
 }
 place(68,1093,45,652,79,80,'#f1ba48',7)
 container(1050,0,525,514,steel)
 }else if(s.room==='Berging'){
 for(let x of [0,790])place(x,0,0,35,2060,347,ink,4)
 for(let j=0;j<5;j++){
 place(-14,j*445+90,0,850,33,380,oak,5)
 container(70,j*445+123,328,256,j%2?mint:'#af7946')
 container(422,j*445+123,305,220,j%2?'#cf975b':'#d9d4bc')
 }
 }else{
 for(let [j,x] of [109,192,344,425,546].entries()){
 place(x,0,45,32,1980,32,j%2?steel:'#be744a',11)
 for(let y of [236,698,1844])place(x-9,y,35,50,36,59,ink,8)
 place(x-10,510,68,57,78,100,steel,6)
 place(x-23,533,167,81,31,20,j%2?'#167994':'#a84127',8)
 }
 place(40,892,0,571,840,352,ivory,24)
 place(120,983,348,396,136,18,ink,6);place(216,1029,368,149,43,4,'#70b5b4')
 place(744,932,0,497,535,230,steel,10)
 }
}
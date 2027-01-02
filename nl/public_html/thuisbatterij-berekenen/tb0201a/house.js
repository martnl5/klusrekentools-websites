import * as T from '/thuisbatterij-berekenen/tb0201a/three.module.js'
const V=(...a)=>new T.Vector3(...a)
// Afmetingen voor de illustratie, los van de eigen maten in de plaatser.
export const unit={x:-2.82,z:.65,y:.36,w:1.04,h:1.56,d:.43},poleX=3.96
export function build(mode,room=0){
 const scene=new T.Scene(), night=mode==='night', day=mode==='day', dusk=!day&&!night
 const palette=new Map(), shell=new Map(), battery=new Map()
 let buckets=shell
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16),ball=new T.IcosahedronGeometry(1,1)
 function mat(c){
 if(c.isMaterial)return c
 if(!palette.has(c))palette.set(c,c.startsWith('!')?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.79,flatShading:true}))
 return palette.get(c)}
 // Static objects sharing a finish use one set of triangles.
 function shape(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const m=mat(c),j=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d))
 const g=geo.index?geo.toNonIndexed():geo.clone()
 g.applyMatrix4(j)
 if(!buckets.has(m))buckets.set(m,{position:[],normal:[],uv:[]})
 const group=buckets.get(m)
 for(const key in group)group[key].push(...g.attributes[key].array)
 }
 const box=(...a)=>shape(cube,...a), round=(c,x,y,z,w,h,d=w,rx=0)=>shape(cyl,c,x,y,z,w,h,d,rx)
 const oval=(c,x,y,z,w,h,d=w)=>shape(ball,c,x,y,z,w,h,d)
 function line(c,a,b,r=.025){
 const u=V(...a),v=V(...b),dir=v.clone().sub(u)
 const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.clone().normalize()))
 shape(cyl,c,...u.add(v).multiplyScalar(.5).toArray(),r,dir.length(),r,rot.x,rot.y,rot.z)
 }
 const white='#fff8e6',cream='#eadcc4',teal='#1e6963', metal='#334648',dark='#203335',oak='#c48b57',pine='#734b34',leaf='#468049',light=day?'#f8eabd':'!#ffe48a', glass=day?'#a6d9d8':night?'!#fca75c':'!#ffe194'
 let seed=54;const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 // Turf, edging, path, planting
 box('#a58d70',.02,-.25,-.1,8.66,.4,5.98)
 box('#688b4e',.02,-.075,-.1,8.72,.17,6.04)
 box('#94b762',.02,.02,-.1,8.78,.1,6.1)
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(i%2?'#e7d8bd':'#e0d1b3',-1.6+i*.77,.085,1.6+j*.505,.736,.06,.48)
 function bush(x,z,r){
 for(let j=0;j<7;j++)oval(['#619943','#80ab48','#508b4e'][j%3],x+(rnd()-.5)*r,.12+r*.39,z+(rnd()-.5)*r,r*.49,r*(.4+rnd()*.27),r*.48)
 }
 function tree(x,z,h){
 round(pine,x,h*.33,z,.095,h*.66)
 for(let j=0;j<8;j++){
 const a=j*2.39,y=h*(.57+j*.053),r=h*.16
 line(pine,[x,h*.37,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],.055)
 oval(['#4d8842','#377b4b','#74a640','#578e32'][j%4],x+Math.cos(a)*r*.82,y,z+Math.sin(a)*r*.82,r*1.05,r*1.35,r)
 }}
 tree(-3.85,-1.62,3.51);tree(3.42,-2.62,2.52)
 for(let i=0;i<8;i++){bush(-4.03,.22+i*.316,.42);bush(2.1+i*.265,2.41,.4+i*.017)}
 for(let i=0;i<5;i++)bush(3.05+i*.231,1.84,.49)
 for(let i=0;i<26;i++){let x=2.06+rnd()*2.1,z=2.14+rnd()*.53;round(leaf,x,.27,z,.019,.42);oval(i%2?'#fff5b2':'#ffb145',x,.51,z,.07,.095)}
 // Cut-away two-room brick house
 box('#85705e',-.36,.16,-.52,6.8,.25,3.98)
 for(let i=0;i<15;i++)box(['#e4b374','#eabf85','#d6a56a'][i%3],-.36,.294,-2.32+i*.26,6.8,.045,.255)
 box(cream,-.36,1.8,-2.39,6.8,3.04,.18)
 box(white,-3.66,1.8,-.52,.2,3.04,3.92)
 box('#c17049',2.94,1.8,-.52,.2,3.04,3.92)
 for(let j=0;j<18;j++)for(let i=0;i<8;i++)box(['#c47651','#ad5d42','#d7895e'][(j+i)%3],3.05,.36+j*.168,-2.22+i*.47+j%2*.16,.024,.153,.45)
 box(white,2.94,1.8,1.42,.235,3.04,.08)
 box(white,-.36,1.78,-.46,.13,3.02,3.79)
 for(let x of [-1.72,1.58]){
 box(white,x,1.72,-2.27,1.65,1.38,.13)
 box(glass,x,1.72,-2.18,1.49,1.22,.07)
 box(white,x,1.72,-2.1,.07,1.3,.09);box(white,x,1.81,-2.09,1.55,.059,.068)
 }
 for(let z of [-1.42,.39]){
 box(white,3.085,1.65,z,.1,1.52,1.19);box(glass,3.15,1.65,z,.08,1.32,1.02)
 box(white,3.212,1.65,z,.06,1.38,.07);box(white,3.21,1.88,z,.04,.062,1.11);box('#84654f',3.19,.87,z,.25,.102,1.34)
 }
 if(!room){
 // De bijkeuken laat de batterij en wasmachine naast elkaar zien.
 box('#e4ede7',-1.22,1.8,-1.03,1.77,3.04,.11)
 box('#edf3f0',-1.46,.92,-.027,.78,1.10,.813)
 box('#86a89b',-.779,.924,-.027,.57,1.11,.8)
 box('#427464',-.78,.93,.387,.52,1.05,.03)
 box(metal,-.78,1.32,.42,.25,.042,.034)
 box(oak,-1.204,1.497,-.024,1.49,.072,.91)
 round('#95abaa',-1.46,.827,.409,.326,.07,.326,Math.PI/2)
 round('#29424e',-1.46,.827,.464,.264,.06,.264,Math.PI/2)
 round('#477281',-1.48,.834,.502,.185,.02,.185,Math.PI/2)
 box(dark,-1.315,1.304,.404,.29,.098,.03)
 box(oak,-1.22,2.214,-.774,1.42,.066,.429)
 box('#bd854e',-1.602,2.394,-.749,.458,.297,.317)
 box('#f3ecd9',-1.6,2.4,-.578,.21,.057,.015)
 for(const x of [-1.12,-.91]){round(x===-1.12?'#367161':'#e1ae55',x,2.397,-.706,.083,.301);round(white,x,2.569,-.706,.038,.06)}
 box('#51897a',-1.496,1.582,-.11,.5,.093,.37)
 box('#b2ceae',-1.51,1.675,-.1,.48,.089,.37)
 round('#c37846',-.786,1.65,-.18,.123,.23)
 for(let i=0;i<5;i++){const ang=i*1.257,xx=-.786+.146*Math.sin(ang),zz=-.18+.146*Math.cos(ang)
 line(leaf,[-.786,1.72,-.18],[xx,1.928,zz],.018);oval('#609743',xx,1.917,zz,.07,.099)}

 }else{
 // Verwisselbare ruimte achter de open gevel
 box(['','#a8b7b4','#d4b895','#c9d6dd'][room],-1.96,.331,-.42,3.2,.045,3.71)
 box(white,-.34,1.78,-.34,.1,3.02,3.55)
 box('#ebecde',-1.96,1.8,-1.7,3.21,3.04,.12)
 if(room===1){
 // Garage met banden, velgen en gereedschapswagen
 for(let y of [.53,.84,1.15]){
 round('#23303a',-1.254,y,.56,.58,.277)
 round('#9eb2b4',-1.254,y+.125,.56,.33,.06)
 round('#455960',-1.254,y+.16,.56,.21,.03)
 }
 box('#a8472a',-2,.96,-1,2.68,1.2,.77)
 for(let y of [.68,.96,1.24]){
 box('#cd623a',-2,y,-.61,2.59,.23,.04);box('#ffde93',-2,y+.05,-.56,.67,.06,.02)
 }
 box(metal,-2,1.62,-1,2.78,.11,.84)
 }else if(room===2){
 for(let x of [-1.87,-.57])box(metal,x,1.57,.96,.08,2.5,.08)
 for(let j=0;j<3;j++){
 box(oak,-1.22,.42+.72*j,.64,1.37,.097,.87)
 box(j%2?'#33786d':'#bb783a',-1.22,.735+.72*j,.66,1.07,.53,.74)
 box('#f5edda',-1.22,.76+.72*j,1.04,.46,.159,.03)
 }
 }else{
 for(let x of [-1.86,-1.51,-1.15,-.82]){round('#ae683f',x,1.68,-.08,.052,2.8);round(metal,x,.71,-.08,.084,.144)}
 box('#f6f7f1',-1.26,1.83,.002,1.29,1.5,.77)
 box(metal,-1.26,1.451,.403,.82,.39,.066)
 box('!#65d6de',-1.26,1.48,.448,.39,.13,.023)
 }
 }
 // Living room, rug, sofa, cushions, TV, reading light
 box('#e7c495',1.22,.34,.39,2.8,.038,1.63)
 box(teal,1.31,.61,-1.21,2.12,.42,1.12);box('#38877c',1.31,.99,-1.69,2.12,.72,.24)
 for(let x of [.855,1.772])box('#66aaa0',x,.85,-1.137,.88,.17,.81)
 for(let x of [.25,2.37])box(teal,x,.853,-1.22,.24,.52,1.12)
 box('#fbbc42',.655,1.16,-1.39,.42,.45,.16,-.21,0,.2)
 box(white,1.984,1.149,-1.39,.37,.41,.162,-.2,0,-.14)
 round(oak,1.25,.78,.26,.532,.09);round(dark,1.25,.55,.26,.084,.45)
 round(white,1.31,.91,.26,.09,.2)
 box(oak,2.59,.66,.206,.46,.59,1.59)
 box(dark,2.5,1.4,.15,.097,.94,1.53,0,-.37)
 box(day?'#35647a':'!#74c5e1',2.44,1.4,.13,.033,.79,1.403,0,-.37)
 round(metal,.003,1.1,-.57,.026,1.57);round(light,.003,1.994,-.57,.25,.35)
 // Roof deck with individual Dutch clay tiles and raised PV modules.
 const a=Math.atan(1.81/2.39),sz=2.998;
 for(const sign of [1,-1]){
 const angle=sign*a, sin=Math.sin(angle), cos=Math.cos(angle)
 function roof(c,x,v,off,w,h,d){
 box(c,x,5.16-v*Math.sin(a)+off*cos,-.62+v*sign*cos+off*sin,w,h,d,angle)
 }
 roof('#643b2c',-.36,sz/2,0,7.19,.175,sz)
 for(let i=0;i<26;i++)for(let j=0;j<9;j++){
 const x=-3.825+i*.277,v=(j+.5)*sz/9
 roof(['#c15832','#d76a3c','#bd4f2e','#d97544'][Math.floor(rnd()*4)],x,v,.117,.274,.098,.329)
 roof('#e17c48',x+.108,v,.171,.051,.041,.326)
 }
 if(sign===1){
 for(let i=0;i<5;i++)for(let j=0;j<2;j++){
 const x=-2.56+1.106*i,v=.888+j*1.245
 roof('#dce5e7',x,v,.263,1.096,.113,1.229)
 roof('#102e54',x,v,.326,1.046,.03,1.174)
 for(let k=1;k<6;k++)roof('#6a8aa8',x-.522+k*.174,v,.344,.008,.006,1.163)
 for(let k=1;k<8;k++)roof('#83a0b7',x,v-.587+k*.147,.344,1.038,.006,.008)
 }
 }
 }
 line('#b54e2b',[-3.997,5.263,-.62],[3.27,5.263,-.62],.129)
 line('#38484c',[-3.99,3.356,1.85],[3.26,3.356,1.85],.081)
 for(let side of [-3.75,3.02])for(let i=0;i<16;i++){
 let h=3.32+i*.109;box(i%2?'#b9653d':'#be6c41',side,h,-.62,.12,.11,4.61-i*.29)
 }
 box('#a45037',1.9,4.89,-1.88,.62,1.78,.59);box(cream,1.9,5.796,-1.88,.76,.14,.72)
 // Open bijkeuken binnen de doorsnede. Het pictogram is geen productmaat.
 if(!room){
 box('#d7ded6',-2.84,.336,.36,1.67,.04,2.18)
 box('#acc6be',-2.82,1.8,-.65,1.57,3.04,.09)
 }
 buckets=battery
 const {x:bx,y:by,z:bz,w:bw,h:bh,d:bd}=unit,front=bz+bd/2
 box(metal,bx,by+.045,bz,bw*.9,.09,bd*.85)
 box('#d7ddda',bx,by+.81,bz,bw,1.48,bd)
 box('#fcfff9',bx,by+.81,front-.02,bw-.02,1.46,.06)
 box('#f8fff8',bx,by+bh,bz,bw,.034,bd)
 box('#143735',bx,by+.889,front+.011,.74,.98,.038)
 for(let i=0;i<6;i++)box('#4a6b60',bx,by+.54+i*.14,front+.032,.6,.104,.01)
 box('#37544c',bx,by+.28,front+.02,.42,.045,.02)
 buckets=shell
 // Grid pole, crossarms, ceramic insulators, cables
 const px=poleX,pz=-.285
 round('#735542',px,2.097,pz,.093,4.04)
 for(let y of [3.38,4]){box(metal,px,y,pz,1.36,.1,.132)
 for(let i of [-1,1]){round(metal,px+i*.557,y+.12,pz,.047,.266)
 for(let k=0;k<3;k++)round('#adc2bf',px+i*.557,y+.143+.051*k,pz,.089,.029)
 }}
 for(let j=0;j<2;j++){
 let q=[px-.557,4.26-j*.62,pz]
 for(let i=1;i<=16;i++){const f=i/16,next=[q[0]-(px-.557-3.161)/16,4.26-j*.62-f*(1.59-j*.27)-Math.sin(f*Math.PI)*.254,pz+f*1.407];line(dark,q,next,.018);q=next}
 }
 box('#e1e1d0',px,1.34,pz,.49,.79,.388);box('#24413c',px,1.51,pz+.21,.32,.165,.044)
 // Combine meshes, directional lighting, soft cast shadows
 const device=new T.Group()
 device.name="battery";device.position.y=by;scene.add(device)
 for(const [batch,parent] of [[shell,scene],[battery,device]])
 for(const [m,attrs]of batch){const g=new T.BufferGeometry();for(const [k,ar] of Object.entries(attrs))g.setAttribute(k,new T.Float32BufferAttribute(ar,k==='uv'?2:3))
 const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;if(parent===device)g.translate(0,-by,0);parent.add(mesh)}
 scene.add(new T.HemisphereLight(day?'#fffdf7':dusk?'#ffede4':'#bfdcff',day?'#e2d4bf':'#867e94',day?1.87:dusk?1.06:.71))
 const sun=new T.DirectionalLight(day?'#fff3d4':dusk?'#ffad65':'#87b1ff',day?2.45:dusk?2.51:1.04)
 sun.position.set(-5,8,6);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.1,far:35});sun.shadow.normalBias=.023;sun.shadow.bias=-.00015;sun.shadow.radius=3
 scene.add(sun)
 const fill=new T.DirectionalLight('#c3e6ff',day?1.06:.6);fill.position.set(6,3,-3);scene.add(fill)
 for(let x of [-1.46,1.35]){const bulb=new T.PointLight('#ffb45c',day?1.77:night?5.7:4.7,4);bulb.position.set(x,1.91,-.064);scene.add(bulb)}
 return scene
}

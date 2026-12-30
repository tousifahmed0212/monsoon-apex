import {panorama,type Rival} from './atmosphere.ts'
import {pools,racingLine,type Weather} from './weather.ts'
import type {Point} from './drive.ts'
import {colours} from './race.ts'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {at,pts,N,wrap,nearest, type Car} from './drive.ts'
let seed=17
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function texture(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export async function world(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.07,1350)
 scene.background=new T.Color(0x83cfff);scene.fog=new T.FogExp2(0xc4e4ed,.0036)
 const bounce=new T.HemisphereLight(0xfffaff,0xb6c4a7,1.72);scene.add(bounce)
 const sun=new T.DirectionalLight(0xffecd1,2.25);sun.position.set(-60,90,-45);scene.add(sun)
 const clear=panorama(false),overcast=panorama(true)
 const sky=texture(1536,384,g=>g.drawImage(clear,0,0))
 const reflected=texture(1536,768,g=>{
  g.drawImage(overcast,0,0);g.fillStyle='#1c303d';g.fillRect(0,384,1536,384)
  for(let i=0;i<150;i++){
   g.fillStyle=i%5?'#233a43':'#f1ffff';g.fillRect(i*10,338+rnd()*40,3+rnd()*7,55)
  }
 })
 reflected.mapping=T.EquirectangularReflectionMapping
 scene.environment=reflected;scene.environmentIntensity=.42
 let lastCloud=-1
 const dome=new T.Mesh(new T.SphereGeometry(900,64,32,0,Math.PI*2,0,Math.PI*.51),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}));scene.add(dome)
 const basic=(color:number)=>new T.MeshLambertMaterial({color})
 const cube=new T.BoxGeometry(),dark=basic(0x152738),white=basic(0xf4f5ef),mint=basic(0xbfff16),glass=basic(0x166484)
 function box(x:number,y:number,z:number,w:number,h:number,l:number,m:T.Material,a=0){
  const mesh=new T.Mesh(cube,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,l);mesh.rotation.y=-a;scene.add(mesh);return mesh
 }
 box(220,-.18,0,1800,.25,1800,basic(0x69a543))
 const asphalt=texture(512,512,g=>{
  for(let i=0;i<512;i++)for(let j=0;j<512;j++){
   const v=61+rnd()*35;g.fillStyle='rgb('+v+','+(v+4)+','+(v+10)+')';g.fillRect(i,j,1,1)
  }
  for(let i=0;i<190;i++){g.fillStyle='rgba(10,20,35,.04)';g.fillRect(85+rnd()*345,rnd()*512,3+rnd()*8,240)}
 })
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=4
 const pixels=new Uint8Array(256*256*4)
 for(let i=0;i<pixels.length;i+=4){pixels[i]=115+rnd()*26;pixels[i+1]=115+rnd()*26;pixels[i+2]=255;pixels[i+3]=255}
 const grain=new T.DataTexture(pixels,256,256);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
 type Width=number|((p:typeof pts[number])=>number)
 function strip(l:Width,r:Width,h:number,m:T.Material,show=(i:number)=>true,top=h){
  const pos=[],uv=[],idx=[]
  for(let i=0;i<=N;i++){
   const p=pts[wrap(i)]
   for(const [j,w] of [l,r].entries()){
    const d=typeof w==='number'?w:w(p),v=at(i,d)
    pos.push(v.x,j?top:h,-v.y);uv.push((d+8)/16,i/N*132)
   }
   const k=i*2;if(i<N&&show(i))idx.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();m.side=T.DoubleSide;scene.add(new T.Mesh(geo,m))
 }
 const road=new T.MeshStandardMaterial({map:asphalt,normalMap:grain,roughness:.86,envMap:reflected})
 strip(-8,p=>8+p.pit*9,0,road)
 const ribbon=new T.MeshStandardMaterial({map:asphalt,roughness:.91,transparent:true,depthWrite:false})
 strip(p=>racingLine(p.s/2)-1.65,p=>racingLine(p.s/2)+1.65,.009,ribbon)
 const poolMat=new T.MeshStandardMaterial({color:0x8db7ce,roughness:.085,metalness:.44,envMap:reflected,envMapIntensity:2.8,transparent:true,depthWrite:false})
 const poolGeo=new T.CircleGeometry(1,40);poolGeo.rotateX(-Math.PI/2)
 for(const pool of pools){
  const spot=at(pool.i,pool.d),mesh=new T.Mesh(poolGeo,poolMat)
  mesh.position.set(spot.x,.016,-spot.y);mesh.scale.set(pool.r,1,pool.l);mesh.rotation.y=-spot.a;mesh.renderOrder=2;scene.add(mesh)
 }
 const lamps=new T.MeshBasicMaterial({color:0xe9ffff})
 for(let i=0;i<N;i+=26){
  const side=i%52?-1:1,p=at(i,side*21)
  box(p.x,4.5,-p.y,.16,9,.16,dark,p.a)
  box(p.x,9,-p.y,2.8,.44,.58,lamps,p.a)
 }
 strip(8.55,8.55,0,white,i=>Math.abs(pts[i].s)<72,.84)
 strip(8.5,8.5,.62,mint,i=>Math.abs(pts[i].s)<72,.84)
 strip(11.8,12,.023,mint,i=>pts[i].pit>.56&&i%4<2)
 strip(14.8,15,.023,mint,i=>pts[i].pit>.82)
 for(const s of [-1,1]){
  strip(s*7.75,s*7.95,.02,white)
  for(let j=0;j<2;j++)strip(s*8,s*9,.016,j?white:basic(0xf34324),i=>(s<0||!pts[i].pit)&&Math.floor(i/2)%2===j)
  const edge=(p:typeof pts[number])=>s<0?-19:19-1.5*p.pit
  strip(edge,edge,-.08,dark,()=>true,1.18)
  for(let j=0;j<2;j++)strip(p=>edge(p)-s*.04,p=>edge(p)-s*.04,.07,j?mint:white,i=>Math.floor(i/6)%2===j,.91)
 }
 const board=texture(2048,256,g=>{
  g.fillStyle='#0b1827';g.fillRect(0,0,2048,256);g.fillStyle='#e7ff40';g.font='italic 1000 170px Arial,sans-serif';g.textAlign='center';g.fillText('MONSOON   /   APEX',1024,193)
  for(let i of [40,1890])for(let j=0;j<3;j++)g.fillRect(i+j*42,54,24,150)
 })
 const ad=new T.MeshBasicMaterial({map:board})
 for(let i of [17,318,717]){
  const p=at(i);for(let s of [-1,1]){let q=at(i,s<0?-10:(i===17?8.55:10));box(q.x,3,-q.y,.48,6,.5,dark,q.a)}
  box(p.x,6,-p.y,21,2.6,.55,ad,p.a)
 }
 for(let j=-7;j<=7;j++){
  const z=j*9
  box(23,4,z,10,8,8.95,white);box(17.89,2,z,.3,3.7,8,dark);box(17.8,6,z,.5,2.95,8.99,glass);box(18,8,z,4,.26,9,mint)
  for(let k=0;k<5;k++)box(-25-k*2,1+k*.85,z,2,2+k*1.7,9,k%2?glass:white)
  box(-28,10,z,16,.4,9,white).rotation.z=-.09;box(-34,5,z,.35,10,.35,dark)
  if(j%2===0)box(-19.2,4,z,.1,3,8,ad,Math.PI/2)
 }
 for(let i=-6;i<6;i++){
  const p=at(i*3,i%2?3:-3)
  for(const x of [-1.42,1.42])box(p.x+x,.028,-p.y,.106,.02,1.65,white)
  box(p.x,.028,-p.y-.84,2.95,.02,.1,white)
 }
 for(let i=0;i<32;i++)box(-7.75+i*.5,.03,-12-(i%2)*.5,.5,.02,.5,white)
 for(let j=0;j<55;j++){
  let a=j*.414,h=46+rnd()*145
  let peak=new T.Mesh(new T.ConeGeometry(120+rnd()*135,h,10),basic(j%2?0x285760:0x376a60));peak.position.set(210+Math.cos(a)*665,h*.42,Math.sin(a)*665);scene.add(peak)
 }
 const foliage=texture(256,384,g=>{
  g.fillStyle='#382e28';g.fillRect(122,110,13,274)
  for(let i=0;i<85;i++){
   let x=32+rnd()*192,y=60+rnd()*181+Math.abs(x-128)*.38,r=17+rnd()*21
   g.fillStyle=['#184635','#216245','#397940','#265735'][i%4];g.beginPath();g.arc(x,y,r,0,7);g.fill()
   for(let k=0;k<53;k++){g.fillStyle=k%3?'#468843':'#71a242';g.fillRect(x+(rnd()-.5)*r*1.74,y-r*rnd(),4,4)}
  }
 })
 const trees=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:foliage,alphaTest:.5,side:T.DoubleSide}),4800),tmp=new T.Object3D()
 let count=0
 for(let i=0;i<2400;i++){
  let v=at(rnd()*N,(rnd()<.5?-1:1)*(27+rnd()*108))
  if(nearest(v,0,Math.floor(N/2)).d**2<25**2||Math.abs(v.x)<39&&Math.abs(v.y)<90)continue
  const h=9+rnd()*18;tmp.position.set(v.x,h*.49,-v.y);tmp.scale.set(h*.71,h,1)
  for(let k=0;k<2;k++){tmp.rotation.y=i+k*Math.PI/2;tmp.updateMatrix();trees.setMatrixAt(count++,tmp.matrix)}
 }
 trees.count=count;scene.add(trees)
 const player=(await new GLTFLoader().loadAsync('./apex.glb')).scene
 const others=colours.slice(0,7).map(color=>{const other=player.clone()
 other.traverse(o=>{if(o instanceof T.Mesh&&o.material.name==='Solar'){o.material=o.material.clone();o.material.color.set(color)}});return other})
 const shadow=texture(128,128,g=>{let r=g.createRadialGradient(64,64,12,64,64,64);r.addColorStop(0,'#000e');r.addColorStop(.63,'#0009');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,128,128)})
 for(let obj of [player,...others]){
  scene.add(obj);const blob=new T.Mesh(new T.PlaneGeometry(3.6,6.3),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.position.y=.047;obj.add(blob)
 }
 let ratio=0
 return (c:Car,cars:Rival[],cockpit:boolean,quality:number,w:Weather)=>{
  const shade=Math.round(w.cloud*42)
  if(shade!==lastCloud){
   const ctx=(sky.image as HTMLCanvasElement).getContext('2d')!
   ctx.drawImage(clear,0,0);ctx.globalAlpha=shade/42;ctx.drawImage(overcast,0,0);ctx.globalAlpha=1
   sky.needsUpdate=true;lastCloud=shade
  }
  bounce.intensity=1.72-w.cloud*.64;sun.intensity=2.25-w.cloud*1.85
  scene.fog!.color.setRGB(.54-.36*w.cloud,.77-.48*w.cloud,.84-.45*w.cloud)
  ;(scene.fog as T.FogExp2).density=.0036+w.rain*.0054
  road.roughness=.86-w.water*.69;road.metalness=.04+w.water*.34;road.envMapIntensity=.42+2.25*w.water
  road.color.setScalar(1-w.water*.4)
  poolMat.opacity=w.water*.84;poolMat.visible=w.water>.015
  ribbon.opacity=w.line*w.water;ribbon.visible=ribbon.opacity>.01
  if(ratio!==quality||canvas.clientWidth!==innerWidth||canvas.clientHeight!==innerHeight||cam.aspect!==innerWidth/innerHeight){
   ratio=quality;renderer.setPixelRatio(Math.min(devicePixelRatio,ratio));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  }
  player.position.set(c.x,.015,-c.y);player.rotation.y=-c.a
  for(const obj of others)obj.visible=false
  for(const lead of cars){const other=others[lead.id];other.visible=true;other.position.set(lead.x,.015,-lead.y);other.rotation.y=-lead.a}
  let a=c.a-c.slip*.78,x=Math.sin(a),z=-Math.cos(a),dist=cockpit?-.3:6.45+Math.max(0,1.24-cam.aspect)*3.2
  cam.position.set(c.x-x*dist,cockpit?1.04:2.56,-c.y-z*dist)
  cam.lookAt(c.x+x*10,cockpit?.55:.14,-c.y+z*10);dome.position.copy(cam.position);renderer.render(scene,cam)
  const v=new T.Vector3(),f=innerHeight*.5/Math.tan(cam.fov*Math.PI/360)
  return (p:Point,h:number)=>{
   v.set(p.x,h,-p.y).applyMatrix4(cam.matrixWorldInverse)
   const k=-f/v.z
   return {x:innerWidth*.5+v.x*k,y:innerHeight*.5-v.y*k,k}
  }
 }
}

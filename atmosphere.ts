import {clamp,type Car,type Point} from './drive.ts'
import type {Weather} from './weather.ts'

// Tileable layered value noise, generated once. Both renderers use the same sky.
export function panorama(storm:boolean){
 const c=document.createElement('canvas'),w=c.width=1536,h=c.height=384
 const g=c.getContext('2d')!,im=g.createImageData(w,h)
 let seed=777
 const a=Float32Array.from({length:65536},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296))
 function noise(x:number,y:number,n:number){
  const i=Math.floor(x),j=Math.floor(y)
  let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
  const l=(i%n)+256*(j&255),r=((i+1)%n)+256*(j&255)
  return (a[l]*(1-u)+a[r]*u)*(1-v)+(a[(l+256)&65535]*(1-u)+a[(r+256)&65535]*u)*v
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const y=j/h,x=i/w,z=y*y*3.6+y
  let f=0,weight=.51
  for(let k=8;k<=256;k*=2){f+=weight*noise(x*k,z*k/8,k);weight*=.53}
  const glow=Math.exp(-80*((x-.29)**2+(y-.77)**2)),q=clamp((f-.415)*5.5),rim=clamp((.71-f)*3)
  const o=(i+j*w)*4
  for(let b=0;b<3;b++){
   const sky=[24,110,191][b]+[200,133,65][b]*y*y
   const cloud=185+rim*65+b*9
   im.data[o+b]=storm? [16,32,50][b]+y**4*118+rim*48-f*28+glow*55:sky*(1-q)+q*cloud+glow*40
  }
  im.data[o+3]=255
 }
 g.putImageData(im,0,0);return c
}
export type ViewPoint={x:number,y:number,k:number}
export type Rival=Point&{id:number,v:number,a:number}
export function mistTexture(){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d')!,r=g.createRadialGradient(64,64,1,64,64,64)
 r.addColorStop(0,'#e4f6ffb8');r.addColorStop(.65,'#deefff50');r.addColorStop(1,'#d2efff00')
 g.fillStyle=r;g.fillRect(0,0,128,128);return c
}
export function effects(canvas:HTMLCanvasElement){
 const g=canvas.getContext('2d')!,mist=mistTexture()
 let was=false
 return (w:Weather,time:number,c:Car,cockpit:boolean,cars:Rival[],project:(p:Point,h:number)=>ViewPoint,quality:number,lite:boolean)=>{
  const W=innerWidth,H=innerHeight,s=Math.min(1,quality),rain=w.rain
  if(w.water+rain===0&&!was)return
  if(canvas.width!==Math.floor(W*s)||canvas.height!==Math.floor(H*s)){canvas.width=W*s;canvas.height=H*s}
  g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,H)
  was=w.water+rain>0
  if(!was)return
  const fog=g.createLinearGradient(0,H*.16,0,H*.65)
  fog.addColorStop(0,'#c5e9fa00');fog.addColorStop(.5,'#c5e9fa48');fog.addColorStop(1,'#c5e9fa00')
  g.globalAlpha=rain;g.fillStyle=fog;g.fillRect(0,0,W,H)
  for(const car of [...cars,c]){
   if(car===c&&cockpit)continue
   const dx=Math.sin(car.a),dy=Math.cos(car.a)
   const rear=lite?project(car,-.64):project({x:car.x-2.12*dx,y:car.y-2.12*dy},.39)
   if(rear.k<3||rear.k>W||rear.x< -150||rear.x>W+150)continue
   const k=rear.k*(lite?.79:1)
   g.globalAlpha=clamp(w.water*3)
   const light=g.createRadialGradient(rear.x,rear.y,0,rear.x,rear.y,k*.34)
   light.addColorStop(0,'#fff8cf');light.addColorStop(.23,'#ff3217');light.addColorStop(1,'#ff240000')
   g.fillStyle=light;g.fillRect(rear.x-k*.34,rear.y-k*.34,k*.68,k*.68)
   const trail=g.createLinearGradient(0,rear.y+k*.5,0,rear.y+k*2.1)
   trail.addColorStop(0,'#ff4420aa');trail.addColorStop(1,'#ff210000')
   g.fillStyle=trail;for(let j=0;j<22;j++){
    const u=(time*4+j*.61)%1
    g.fillRect(rear.x-(.04+.062*u)*k,rear.y+(.52+j*.065)*k,k*(.08+.124*u),k*.048)
   }
   if(car.v<4)continue
   const spray=w.water*clamp(car.v/28)*(1-w.line*.55)
   for(let side of [-1,1])for(let j=0;j<10;j++){
    const life=(j*.1+time*1.8)%1,span=1.55+life*(car===c?2.4:5),d=side*(.9+.5*life)
    const p=project({x:car.x-dx*span+dy*d,y:car.y-dy*span-dx*d},.12+life*(.4+.45*Math.sin(j*14)**2))
    if(p.k<0)continue
    const size=(.38+life*1.95)*p.k
    g.globalAlpha=spray*(1-life)*.46;g.drawImage(mist,p.x-size*.5,p.y-size*.45,size,size)
   }
  }
  if(rain>0){
   g.globalAlpha=rain;g.lineWidth=.95
   for(let layer=1;layer<=3;layer++){
    g.strokeStyle=['','#daf1ff38','#e5f6ff55','#f0faff88'][layer];g.beginPath()
    for(let i=0;i<(quality<.9?70:146);i++){
     const u=(i*.61803+time*.069+layer*.237)%1,v=(i*i*.7824+time*(.8+.57*layer)+layer*.167)%1
     const x=W*u,y=H*v,len=H*(.003+.004*layer)
     g.moveTo(x,y);g.lineTo(x+len*(.18+(u-.5)*c.v*.032),y+len)
    }g.stroke()
   }
   if(cockpit)for(let j=0;j<36;j++){
    let x=W*((j*.32871)%1),y=H*((j*.7738+time*.042)%1),r=2+j%6
    g.beginPath();g.ellipse(x,y,r,r*1.38,.2,0,7);g.fillStyle='#0d243925';g.fill()
    g.beginPath();g.arc(x,y,r,.3,2.2);g.strokeStyle='#e9ffffaf';g.stroke()
   }
  }
  g.globalAlpha=1
 }
}

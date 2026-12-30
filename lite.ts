// Perspective projection for browsers without hardware graphics.
import {at,pts,wrap,type Car,type Point} from './drive.ts'
export async function lite(canvas:HTMLCanvasElement){
 const background=document.createElement('canvas')
 const ctx=canvas.getContext('2d',{alpha:false})!
 let g=background.getContext('2d',{alpha:false})!,lastView=''
 const [ember,tide]=await Promise.all(['ember','tide'].map(async name=>{let img=new Image();img.src='./'+name+'.png';await img.decode();return img}))
 const fleet=[0,218,74,326,143,0,31].map((angle,i)=>{
  const image=document.createElement('canvas');image.width=512;image.height=384
  const pen=image.getContext('2d')!;pen.filter=i===5?'grayscale(1) brightness(1.45)':'hue-rotate('+angle+'deg)'
  pen.drawImage(tide,0,0,512,384);return image
 })
 type P={x:number,y:number,k:number}
 function poly(color:string,...v:P[]){
  g.fillStyle=color;g.beginPath();for(let p of v)g.lineTo(p.x,p.y);g.closePath();g.fill();g.strokeStyle=color;g.lineWidth=.7;g.stroke()
 }
 function oval(x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()
 }
 return (c:Car,cars:(Point&{id:number})[],cockpit:boolean,quality:number)=>{
  const w=innerWidth,h=innerHeight,m=w/2,H=h*.383,f=Math.min(h*.86,w*.95),ratio=Math.min(quality,devicePixelRatio)
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){canvas.width=w*ratio;canvas.height=h*ratio}
  const ang=c.a-c.slip*.65,dx=Math.sin(ang),dy=Math.cos(ang),dist=cockpit?0:6.7,elev=cockpit?1.1:2.8
  function project(v:Point,z=0){
   const x=v.x-c.x,y=v.y-c.y,d=x*dx+y*dy+dist,k=f/Math.max(.22,d)
   return {x:m+(x*dy-y*dx)*k,y:H+(elev-z)*k,k:d<.2?-1:k}
  }
  const view=[c.x,c.y,ang,cockpit,w,h,ratio].join('/')
  if(view!==lastView){
  lastView=view;g=background.getContext('2d')!
  if(background.width!==canvas.width||background.height!==canvas.height){background.width=canvas.width;background.height=canvas.height}
  g.setTransform(ratio,0,0,ratio,0,0)
  let grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#388fe6');grad.addColorStop(1,'#def6ff');g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let j=0;j<10;j++){
   let x=((.143*j-ang*.18)%1+1)%1*w,y=H*(.32+.19*(j%4))
   for(let k=0;k<18;k++)oval(x+(k-9)*w*.009,y-Math.sin(k*.2)*h*.023,w*.026,h*(.013+.021*Math.sin(k*.18)),'#ffffff8c')
  }
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,H)
   for(let x=0;x<=w+4;x+=4){let a=ang+x/w*1.8+j*17;g.lineTo(x,H-h*(.104-.029*j+.032*Math.sin(a*10)+.019*Math.cos(23*a)+.007*Math.sin(77*a)))}
   g.lineTo(w,H);g.fillStyle=['#79abc6','#538e9c','#347567'][j];g.fill()
  }
  g.fillStyle='#71a842';g.fillRect(0,H,w,h-H)
  const dir=c.wrong?-1:1
  for(let j=120;j>=-14;){
   const stride=j>58?4:j>28?2:1
   const i=wrap(c.i+j*dir),n=wrap(i+stride*dir),p=pts[i],q=pts[n];j-=stride
   const A=(d:number,z=0)=>project(at(i,d),z),B=(d:number,z=0)=>project(at(n,d),z)
   if(A(0).k<0&&B(0).k<0)continue
   const band=(l:number,r:number,color:string,u=l,v=r)=>poly(color,A(l),A(r),B(v),B(u))
   band(-25,25,i%6<3?'#73a942':'#7cb048')
   band(-8,8+p.pit*9,i%2?'#515765':'#525866',-8,8+q.pit*9)
   for(let s of [-1,1]){
    band(7.76*s,7.96*s,'#fff')
    if(s<0||!p.pit)band(8*s,9*s,i%4<2?'#ff5128':'#fff')
    if(i%3===1)band(5.9*s,6*s,'#999da4')
    const t=A(s*(27+7*Math.sin(i*32)**2))
    if(Math.abs(p.s)>82&&t.k>0&&i%2===0&&Math.abs(t.x-m)<w){
     let k=t.k*(.65+Math.sin(i*81)**2)
     g.fillStyle='#66432c';g.fillRect(t.x,t.y-8*k,k,8*k)
     for(let u=0;u<6;u++)oval(t.x+3*k*Math.cos(u*5),t.y-(7+u)*k,3.6*k,3.4*k,['#174c43','#226349','#26764e','#458541','#45954a','#65a643'][u])
    }
    const edge=s<0?-19:19-1.5*p.pit,end=s<0?-19:19-1.5*q.pit
    if(Math.abs(p.s)<74){
     const x=s*24
     for(let u=0;u<4;u++)poly(['#233447','#267d91','#162f44','#f2f8fd'][u],A(x,u*2),B(x,u*2),B(x,u*2+2),A(x,u*2+2))
     poly('#c9fa2b',A(x,8),B(x,8),B(x-s*4,8),A(x-s*4,8))
     if(i%4===0)poly('#22324a',A(x),A(x,8),A(x+s*.35,8),A(x+s*.35))
    }
    poly(i%8<4?'#dcff31':'#172637',A(edge),B(end),B(end,1.1),A(edge,1.1))
   }
   if(Math.abs(p.s)<72)poly('#edfaef',A(8.6),B(8.6),B(8.6,.86),A(8.6,.86))
   if(p.pit>.6&&i%4<2)band(12,12.25,'#dfff22')
   if(Math.abs(p.s)<40&&i%3===0){
    let d=i%2?3:-3;band(d-1.5,d-1.39,'#fff');band(d+1.4,d+1.51,'#fff')
   }
   if(i===6)for(let z=-8;z<8;z++)band(z,z+1,z%2?'#fff':'#182037')
   if([17,318,717].includes(i)){
    let t=A(0,6),k=t.k
    if(k>0){
     g.fillStyle='#101d30';for(let s of [-1,1])g.fillRect(t.x+s*k*10,t.y,k*.45,6*k)
     g.fillRect(t.x-10.5*k,t.y-1.3*k,21*k,2.6*k)
     g.fillStyle='#ddff33';g.textAlign='center';g.font='italic 900 '+(k*1.47)+'px Arial';g.fillText('MONSOON   /   APEX',t.x,t.y+.51*k)
    }
   }
  }
  }
  g=ctx;g.setTransform(1,0,0,1,0,0);g.drawImage(background,0,0);g.setTransform(ratio,0,0,ratio,0,0)
  function car(img:CanvasImageSource,t:P){
   if(t.k<0)return
   const k=t.k;oval(t.x,t.y+.54*k,1.33*k,.32*k,'#0b152299');g.drawImage(img,t.x-1.9*k,t.y-1.65*k,3.8*k,2.85*k)
  }
  const grid=cars.map(o=>({t:project(o),id:o.id})).filter(({t})=>t.k>0&&t.k<f/2&&t.k>f/190).sort((a,b)=>a.t.k-b.t.k)
  for(const {t,id} of grid)car(fleet[id],t)
  if(!cockpit){
   let t=project(c);g.save();g.translate(t.x,t.y);g.rotate(c.slip*.28);car(ember,{...t,x:0,y:0});g.restore()
  }else{
   g.fillStyle='#ff4916';g.beginPath();g.moveTo(m-f*.26,h);g.lineTo(m-f*.067,h*.68);g.lineTo(m+f*.067,h*.68);g.lineTo(m+f*.26,h);g.fill()
   for(let s of [-1,1])oval(m+s*.46*f,h*.94,f*.14,f*.24,'#151d27')
   oval(m,h*1.12,f*.45,h*.25,'#142033')
  }
 }
}

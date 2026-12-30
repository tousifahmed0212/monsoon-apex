// Perspective projection for browsers without hardware graphics.
import {at,pts,wrap,type Car,type Point} from './drive.ts'
import {panorama,type Rival,type ViewPoint} from './atmosphere.ts'
import {pools,racingLine,type Weather} from './weather.ts'
export async function lite(canvas:HTMLCanvasElement){
 const grit=document.createElement('canvas')
 grit.width=512;grit.height=512
 const gritCtx=grit.getContext('2d')!
 for(let j=0;j<51000;j++){
  gritCtx.fillStyle=j%2?'#d7edff29':'#0b1c2b42'
  gritCtx.fillRect(Math.random()*512,Math.random()*512,Math.random()*6,1)
 }
 const grain=gritCtx.createPattern(grit,'repeat')!
 const blue=panorama(false),storm=panorama(true)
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
 function poly(color:string|CanvasGradient|CanvasPattern,...v:P[]){
  g.fillStyle=color;g.beginPath();for(let p of v)g.lineTo(p.x,p.y);g.closePath();g.fill();g.strokeStyle=color;g.lineWidth=.7;g.stroke()
 }
 function oval(x:number,y:number,w:number,h:number,color:string){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()
 }
 return (c:Car,cars:Rival[],cockpit:boolean,quality:number,weather:Weather)=>{
  const w=innerWidth,h=innerHeight,m=w/2,H=h*.383,f=Math.min(h*.86,w*.95),ratio=Math.min(quality,devicePixelRatio)
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){canvas.width=w*ratio;canvas.height=h*ratio}
  const ang=c.a-c.slip*.65,dx=Math.sin(ang),dy=Math.cos(ang),dist=cockpit?0:6.7,elev=cockpit?1.1:2.8
  function project(v:Point,z=0){
   const x=v.x-c.x,y=v.y-c.y,d=x*dx+y*dy+dist,k=f/Math.max(.22,d)
   return {x:m+(x*dy-y*dx)*k,y:H+(elev-z)*k,k:d<.2?-1:k}
  }
  const {cloud,rain,water,line}=weather
  const view=[c.x,c.y,ang,cockpit,w,h,ratio,Math.floor(cloud*32),Math.floor(water*32),Math.floor(line*32)].join('/')
  if(view!==lastView){
  lastView=view;g=background.getContext('2d')!
  if(background.width!==canvas.width||background.height!==canvas.height){background.width=canvas.width;background.height=canvas.height}
  g.setTransform(ratio,0,0,ratio,0,0)
  for(const sky of [blue,storm]){
   if(sky===storm&&cloud===0)continue
   g.globalAlpha=sky===blue?1:cloud
   const off=((ang/(Math.PI*2))%1+1)%1
   for(let k=0;k<2;k++)g.drawImage(sky,(k-off)*w*3,0,w*3,H+1)
  }
  g.globalAlpha=1
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(0,H)
   for(let x=0;x<=w+4;x+=4){let a=ang+x/w*1.8+j*17;g.lineTo(x,H-h*(.104-.029*j+.032*Math.sin(a*10)+.019*Math.cos(23*a)+.007*Math.sin(77*a)))}
   g.lineTo(w,H);g.fillStyle=['#79abc6','#538e9c','#347567'][j];g.fill()
  }
  g.fillStyle='#71a842';g.fillRect(0,H,w,h-H)
  const dir=c.wrong?-1:1
  const shine=g.createLinearGradient(0,H,0,h)
  shine.addColorStop(0,'#91adc2');shine.addColorStop(.21,'#516579');shine.addColorStop(1,'#253342')
  for(let j=120;j>=-14;){
   let stride=j>58?4:j>28?2:1
   for(let u=1;u<stride;u++)if([6,17,318,717].includes(wrap(c.i+(j-u)*dir)))stride=u
   const i=wrap(c.i+j*dir),n=wrap(i+stride*dir),p=pts[i],q=pts[n];j-=stride
   const A=(d:number,z=0)=>project(at(i,d),z),B=(d:number,z=0)=>project(at(n,d),z)
   if(A(0).k<0&&B(0).k<0)continue
   const band=(l:number,r:number,color:string|CanvasGradient|CanvasPattern,u=l,v=r)=>poly(color,A(l),A(r),B(v),B(u))
   band(-25,25,i%6<3?'#73a942':'#7cb048')
   band(-8,8+p.pit*9,i%2?'#515765':'#525866',-8,8+q.pit*9)
   if(water>.01){
    g.globalAlpha=water
    band(-7.78,7.78,shine)
    for(const d of [-5.8,5.8]){
     g.globalAlpha=water*.08
     band(d-.68,d+.68,'#afdcff')
     band(d-.16,d+.16,'#daffda')
    }
    if(line>0){
     g.globalAlpha=water*line
     band(racingLine(i)-1.55,racingLine(i)+1.55,'#565865',racingLine(n)-1.55,racingLine(n)+1.55)
    }
    g.globalAlpha=1
   }
   band(-7.75,7.75,grain)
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
    if(Math.abs(p.s)<74){
     poly('#b1f5ff',A(s*20,5.2),B(s*20,5.2),B(s*20,5.39),A(s*20,5.39))
    }
    if(i%12===0){
     const base=A(s*18),lamp=A(s*18,10),k=lamp.k
     if(k>0&&lamp.x>-100&&lamp.x<w+100){
      g.fillStyle='#1f3343';g.fillRect(base.x,lamp.y,.15*k,10*k)
      g.fillRect(lamp.x-1.1*k,lamp.y-.26*k,2.2*k,.56*k)
      g.fillStyle='#fbffff';g.fillRect(lamp.x-k,lamp.y-.2*k,2*k,.41*k)
      const glow=g.createRadialGradient(lamp.x,lamp.y,1,lamp.x,lamp.y,k*3)
      glow.addColorStop(0,'#ddffffb0');glow.addColorStop(1,'#c4eaff00');g.fillStyle=glow
      g.fillRect(lamp.x-k*3,lamp.y-k*3,6*k,6*k)
     }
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
  if(cloud>0){
   const tone=g.createLinearGradient(0,0,0,H)
   tone.addColorStop(0,'#05162a24');tone.addColorStop(1,'#081a32a1')
   g.globalAlpha=cloud*.68;g.fillStyle=tone;g.fillRect(0,0,w,h);g.globalAlpha=1
  }
  if(water>.02)for(const pool of pools){
   if(Math.abs(pool.i-c.i)>100)continue
   const t=project(at(pool.i,pool.d))
   if(t.k<1||t.k>f/3)continue
   g.globalAlpha=water*.64
   const r=t.k*pool.r,b=Math.min(.34*r,2.8*t.k*t.k*pool.l/f)
   oval(t.x,t.y,r,b,'#94adc6');oval(t.x-r*.03,t.y,r*.95,b*.91,'#6a839d')
   for(let j=0;j<6;j++)oval(t.x+r*.3*Math.sin(j),t.y+b*.11*(j-3),r*(.55+.09*Math.cos(j)),b*.036,'#cae4fa')
   g.globalAlpha=1
  }
  }
  g=ctx;g.setTransform(1,0,0,1,0,0);g.drawImage(background,0,0);g.setTransform(ratio,0,0,ratio,0,0)
  function car(img:CanvasImageSource,t:P){
   if(t.k<0)return
   const k=t.k
   if(water>.02){g.save();g.globalAlpha=water*.3;g.translate(t.x,t.y+1.25*k);g.scale(1,-.7);g.drawImage(img,-1.9*k,-1.65*k,3.8*k,2.85*k);g.restore()}
   oval(t.x,t.y+.54*k,1.33*k,.32*k,'#0b152299');g.drawImage(img,t.x-1.9*k,t.y-1.65*k,3.8*k,2.85*k)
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
  return (v:Point,z:number)=>project(v,z)
 }
}

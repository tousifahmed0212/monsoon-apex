import {CatmullRomCurve3,Vector3} from 'three'
const path=new CatmullRomCurve3([[0,0],[0,145],[27,236],[148,284],[218,346],[323,336],[349,264],[249,189],[181,111],[232,62],[390,103],[477,30],[443,-90],[339,-133],[220,-106],[158,-201],[57,-234],[0,-165]].map(([x,y])=>new Vector3(x,y,0)),true)
path.arcLengthDivisions=4000
export const length=path.getLength(),N=Math.round(length/2),ds=length/N
export const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const wrap=(i:number)=>(i%N+N)%N
export const pts=Array.from({length:N},(_,i)=>{
 const {x,y}=path.getPointAt(i/N),t=path.getTangentAt(i/N)
 const s=(i>N/2?i-N:i)*ds
 return {x,y,s,dx:t.x,dy:t.y,a:Math.atan2(t.x,t.y),pit:clamp((131-Math.abs(s))/56)}
})
export function at(i:number,d=0){
 const j=Math.floor(i),p=pts[wrap(j)],q=pts[wrap(j+1)],t=i-j
 return {x:p.x+(q.x-p.x)*t+d*(p.dy+(q.dy-p.dy)*t),y:p.y+(q.y-p.y)*t-d*(p.dx+(q.dx-p.dx)*t),a:Math.atan2(p.dx+(q.dx-p.dx)*t,p.dy+(q.dy-p.dy)*t)}
}
export type Point={x:number,y:number}
export function nearest(v:Point,last:number,range=18){
 let best=Infinity,index=0
 for(let j=last-range;j<=last+range;j++){
  const p=pts[wrap(j)],d=(v.x-p.x)**2+(v.y-p.y)**2
  if(d<best){best=d;index=wrap(j)}
 }
 const p=pts[index],d=(v.x-p.x)*p.dy-(v.y-p.y)*p.dx
 return {index,p,d}
}
export function spawn(i=0){return {...at(i),i,v:0,steer:0,slip:0,hit:0,draft:false,grass:false,pit:false,wrong:false,travel:0}}
export type Car=ReturnType<typeof spawn>
export function pace(m:number){return {...at(m/ds,1.35),v:29}}
export const tick=1/120
export function step(c:Car,gas:number,brake:number,turn:number,drift:boolean,lead?:Point&{v:number},traction=1){
 const h=tick,dx=Math.sin(c.a),dy=Math.cos(c.a)
 let {index,p,d}=nearest(c,c.i)
 c.travel+=(wrap(index-c.i+Math.floor(N/2))-Math.floor(N/2))*ds
 c.i=index;c.hit=Math.max(0,c.hit-h)
 c.wrong=dx*p.dx+dy*p.dy<-.15
 c.pit=d>8.5&&p.pit>.45&&d<8+9*p.pit
 c.grass=Math.abs(d)>8&&!c.pit&&!(d>8&&d<8+9*p.pit)
 const divider=Math.abs(p.s)<72
 const right=divider&&d<8.6?7.45:18-1.5*p.pit,left=divider&&d>=8.6?9.75:-18
 if(d<left||d>right){
  const sign=d<left?-1:1,correction=clamp(d,left,right)-d
  c.x+=correction*p.dy;c.y-=correction*p.dx
  if(sign*(dx*p.dy-dy*p.dx)>0||Math.abs(correction)>.15){
   c.v*=.53;c.hit=.38;c.slip=0
   c.a=p.a+(c.wrong?Math.PI:0)-sign*(c.wrong?-1:1)*.16
  }
 }
 c.draft=false
 if(lead){
  const x=lead.x-c.x,y=lead.y-c.y,f=x*dx+y*dy,r=x*dy-y*dx
  c.draft=f>4&&f<43&&Math.abs(r)<2.45&&!c.wrong&&c.v>16
  if(Math.abs(f)<4.35&&Math.abs(r)<2.08){
   c.hit=.28
   if(Math.abs(f)>3.1){const shift=Math.sign(f)*(4.4-Math.abs(f));c.x-=shift*dx;c.y-=shift*dy;c.v=f>0?Math.min(c.v*.8,lead.v*.9):Math.max(c.v,lead.v+1)}
   else {const shift=(r>=0?1:-1)*(2.1-Math.abs(r));c.x-=shift*dy;c.y+=shift*dx;c.v*=.87}
  }
 }
 c.steer+=(turn-c.steer)*h*9
 const slide=drift&&c.v>12,grip=(c.grass?.52:1)*traction
 const force=gas*traction*(13-.095*c.v)+(c.draft?3:0)-brake*23*grip-1.25-.00072*c.v*c.v-(c.grass?.46*c.v:0)-(slide?5:0)
 c.v=clamp(c.v+force*h,0,c.pit?22.2:84)
 const yaw=c.steer*Math.min(c.v*.085,1.53,36/Math.max(1,c.v))*grip
 c.a+=yaw*h*(slide?1.32:1)
 c.slip+=((slide?.46:.052+(1-traction)*.38)*c.steer*clamp(c.v/18)-c.slip)*h*(slide?6:9)*grip
 c.x+=Math.sin(c.a-c.slip)*c.v*h;c.y+=Math.cos(c.a-c.slip)*c.v*h
}

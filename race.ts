import {at,clamp,ds,length,N,nearest,pts,spawn,step,tick,wrap} from './drive.ts'
import {front,traction,pitPhase,racingLine,smooth} from './weather.ts'
export const colours=['#19caff','#ffca15','#b98aff','#37eb9a','#ff447a','#eeeeff','#327aff','#deff35']
export const names=['Sena Orin','Rafi Zain','Ivo Kade','Aya Venn','Kian Lune','Lia Renn','Juno Arik','You']
export const teams=['Tide','Solway','Violet Arc','Canopy','Rosefin','Nimbus','Delta Nine','Ember']
export const levels=['Easy','Medium','Hard']
const finish=6*ds
const gap=(d:number)=>d-length*Math.round(d/length)
const limits=pts.map((_,i)=>{
 let speed=77
 for(let j=0;j<=70;j+=5){
  const a=pts[wrap(i+j+5)].a-pts[wrap(i+j-5)].a
  const curve=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/(10*ds)
  speed=Math.min(speed,Math.sqrt(23/Math.max(.001,curve)+32*j*ds))
 }
 return speed
})
function driver(id:number){
 const lane=id%2?2.8:-2.8,m=-6-id*6
 return {id,lane,m,v:0,wet:false,stops:0,hold:0,service:false,requested:false,entry:0,entryS:0,changed:false,...at((m+finish)/ds,lane),sectors:[] as number[],laps:[] as number[],last:0,lapStart:0,done:0,pass:0}
}
type Driver=ReturnType<typeof driver>
function advance(d:Driver,m:number,t:number){
 const gate=(d.sectors.length+1)*length/3
 if(!d.done&&m>=gate&&d.m<gate){
  const cross=t-tick*(m-gate)/(m-d.m)
  d.sectors.push(cross-d.last);d.last=cross
  if(d.sectors.length%3===0){
   d.laps.push(cross-d.lapStart);d.lapStart=cross
   if(d.laps.length===3)d.done=cross
  }
 }
 d.m=m
}
export class Race{
 field=names.map((_,i)=>driver(i))
 bots=this.field.slice(0,7)
 you=this.field[7]
 car={...spawn(N-18),...at(N-18,2.8)}
 elapsed=0
 count=360
 weather=front(0)
 progress=0
 surface=traction(0,0,false,this.weather)
 level=1
 constructor(level=1){this.level=level;this.you.m=-24*ds}
 get order(){return [...this.field].sort((a,b)=>a.done||b.done?(a.done||Infinity)-(b.done||Infinity):b.m-a.m)}
 reset(){
  if(this.count||this.you.done||this.you.service)return
  const {i,travel}=this.car
  this.car={...spawn(i),travel}
 }
 // Entry and exit are assisted. Queue behind the preceding car and stop in a team box.
 pit(d:Driver){
  const s=pitPhase(d.m)
  if(!d.service){
   if(!d.requested||s< -165||s> -100||d.m<300||d.m>2*length)return false
   d.service=true;d.entry=d.lane;d.entryS=s;d.changed=false;d.pass=0
  }
  if(s>132){d.service=false;d.requested=false;return false}
  const box=-40+d.id*10
  const target=s< -75?d.entry+(12-d.entry)*smooth((s-d.entryS)/(-75-d.entryS)):s>72?12-8*smooth((s-72)/60):12
  d.lane=target
  const distance=box-s
  let v=Math.min(22.2,d.v+10*tick)
  if(!d.changed)v=Math.min(v,Math.sqrt(32*Math.max(0,distance)))
  if(!d.changed&&distance<=.12){
   v=0;d.hold+=tick
   if(d.hold>=2.6){d.wet=!d.wet;d.stops++;d.hold=0;d.changed=true}
  }
  for(const o of this.field)if(o.service&&o!==d){
   const space=gap(o.m-d.m)
   if(space>0&&space<6)v=Math.min(v,Math.max(0,(space-5)*4))
  }
  d.v=v;advance(d,d.m+v*tick,this.elapsed)
  Object.assign(d,at((d.m+finish)/ds,d.lane))
  return true
 }
 update(gas:number,brake:number,turn:number,drift:boolean){
  if(this.you.done)return
  if(this.count){this.count--;return}
  this.elapsed+=tick
  const c=this.car,y=this.you
  for(const d of this.field)this.progress=Math.max(this.progress,d.m/length)
  this.weather=front(this.progress)
  this.surface=traction(c.i,y.lane,y.wet,this.weather)
  if(y.requested&&!y.service&&y.m>2*length-110)y.requested=false
  if(!c.wrong&&this.pit(y)){
   const i=wrap(Math.round((y.m+finish)/ds))
   Object.assign(c,{x:y.x,y:y.y,a:y.a,v:y.v,i,travel:Math.round((y.m+24*ds)/ds)*ds,pit:true,slip:0,steer:0,grass:false,draft:false,hit:0})
   for(const b of this.bots)this.move(b)
   return
  }
  let lead:Driver|undefined,priority=Infinity
  for(const bot of this.bots){
   if(bot.done)continue
   const x=bot.x-c.x,y=bot.y-c.y,dist=x*x+y*y
   const f=x*Math.sin(c.a)+y*Math.cos(c.a),r=x*Math.cos(c.a)-y*Math.sin(c.a)
   if(dist<priority&&((Math.abs(f)<5&&Math.abs(r)<2.1)||(f>0&&Math.abs(r)<2.45))){lead=bot;priority=dist}
  }
  step(c,gas,brake,turn,drift,lead,this.surface.grip)
  const {p,d}=nearest(c,c.i,0)
  Object.assign(this.you,{x:c.x,y:c.y,v:c.v,lane:d})
  advance(this.you,c.travel-24*ds+(c.x-p.x)*p.dx+(c.y-p.y)*p.dy,this.elapsed)
  for(const b of this.bots)this.move(b)
 }
 move(b:Driver){
  if(b.done)return
  if(!b.service&&b.m>length*.5&&b.m<2*length-110){
   b.requested=b.wet?this.weather.line>.43&&this.weather.rain<.15:this.weather.water>.42+b.id*.035&&this.weather.line<.4
  }
  if(this.pit(b))return
  const i=wrap(Math.floor((b.m+finish)/ds))
  const skill=[.64,.83,1][this.level]*[.91,.96,.88,1,.94,1.025,.98][b.id]
  let target=limits[i]*skill*Math.sqrt(traction(i,b.lane,b.wet,this.weather).grip)
  let ahead:Driver|undefined,space=40
  for(const other of this.field){
   if(other===b||other.done)continue
   const delta=gap(other.m-b.m)
   if(delta>0&&delta<space&&Math.abs(other.lane-b.lane)<2.7){space=delta;ahead=other}
  }
  if(ahead&&space<32&&target>ahead.v+1&&(b.pass===0||Math.abs(b.pass-ahead.lane)<2.7)){
   b.pass=ahead.lane>=0?-4.6:4.6
  }
  if(b.pass!==0&&!this.field.some(o=>o!==b&&!o.done&&Math.abs(gap(o.m-b.m))<34))b.pass=0
  let lane=b.pass||(this.weather.line>.25?racingLine(i):Math.sin(b.m*.013+b.id)*1.15)
  const next=b.lane+clamp(lane-b.lane,-4.2*tick,4.2*tick)
  if(!this.field.some(o=>o!==b&&!o.done&&Math.abs(gap(o.m-b.m))<5.5&&Math.abs(o.lane-next)<2.38&&Math.abs(o.lane-next)<Math.abs(o.lane-b.lane)))b.lane=next
  if(ahead&&space<12)target=Math.min(target,Math.max(0,ahead.v+(space-8)*2))
  if(this.elapsed<.09*(b.id%3))target=0
  b.v+=clamp(target-b.v,-20*tick,(12-b.v*.1)*skill*tick)
  let delta=b.v*tick
  if(ahead&&Math.abs(ahead.lane-b.lane)<2.32&&space<5+delta){delta=Math.max(0,space-5);b.v=Math.min(b.v,ahead.v)}
  advance(b,b.m+delta,this.elapsed)
  Object.assign(b,at((b.m+finish)/ds,b.lane))
 }
}
export function clock(seconds:number){
 const ms=Math.round(seconds*1000)
 return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}

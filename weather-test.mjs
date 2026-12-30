import {front,film,traction,pools,racingLine,pitPhase} from './weather.ts'
import {Race} from './race.ts'
import {at,length,ds,spawn,step} from './drive.ts'
import assert from 'node:assert/strict'
assert(front(.6).cloud>0&&front(.6).rain===0)
assert(front(1.25).water===1&&front(1.25).rain===1)
assert.equal(front(3).water,0)
const p=pools[4],storm=front(1.25)
assert(traction(p.i,p.d,false,storm).grip<traction(p.i,7,false,storm).grip)
assert(traction(p.i,p.d,true,storm).grip>traction(p.i,p.d,false,storm).grip)
assert(film(100,racingLine(100),front(2.1))<film(100,6,front(2.1)))
const r=new Race(1)
let seenWet=false,seenDry=false,held=0
for(let k=0;k<43000&&!r.you.done;k++){
 const c=r.car,t=at(c.i+9),e=Math.atan2(t.x-c.x,t.y-c.y)-c.a
 if(r.you.m>length*.62&&r.you.m<length*.82||r.you.m>length*1.55&&r.you.m<length*1.86)r.you.requested=true
 r.update(+(c.v<31),0,Math.min(1,Math.max(-1,Math.atan2(Math.sin(e),Math.cos(e))*2.7)),false)
 if(r.you.service){
  if(Math.abs(pitPhase(r.you.m))<70)assert(r.you.lane>9.8)
  if(r.you.hold){held++;assert.equal(r.car.v,0)}
  assert(r.car.v<=22.2)
 }
 if(r.you.wet)seenWet=true
 if(seenWet&&!r.you.wet)seenDry=true
}
console.log({elapsed:r.elapsed,stops:r.field.map(d=>d.stops),held,seenWet,seenDry})
assert(seenWet&&seenDry&&r.you.done&&held>600&&r.you.stops===2&&r.you.sectors.length===9)
assert(r.bots.every(b=>b.stops>=1))

import {Race,clock} from './race.ts'
import {at,length,tick,spawn} from './drive.ts'
import assert from 'node:assert/strict'
const times=[]
for(let level=0;level<3;level++){
 const race=new Race(level)
 const go=()=>race.update(1,0,0,false)
 for(let i=0;i<360;i++)go()
 assert.equal(race.elapsed,0);assert.equal(race.car.v,0)
 let passed=false,closest=99
 for(let i=0;i<42000&&!race.bots.every(b=>b.done);i++){
  race.update(0,0,0,false)
  if(race.bots[5].m>race.bots[0].m)passed=true
  for(const b of race.bots)for(const a of race.bots)if(b.id>a.id&&!a.done&&!b.done)closest=Math.min(closest,Math.hypot(b.x-a.x,b.y-a.y))
 }
 console.log(level,race.order.map(d=>clock(d.done)),closest)
 assert(passed&&race.bots.every(b=>b.done&&b.sectors.length===9&&b.laps.length===3))
 assert.equal(race.you.laps.length,0)
 times.push(race.order[0].done)
}
assert(times[0]>times[1]&&times[1]>times[2])
const race=new Race(0)
for(let i=0;i<42000&&!race.you.done;i++){
 const c=race.car,t=at(c.i+9),e=Math.atan2(t.x-c.x,t.y-c.y)-c.a
 race.update(+(c.v<30),0,Math.min(1,Math.max(-1,Math.atan2(Math.sin(e),Math.cos(e))*2.7)),false)
 if(i===3500){let m=c.travel;race.reset();assert.equal(race.car.travel,m)}
}
console.log('Player',race.you.m,race.you.laps,race.you.sectors)
assert(race.you.done&&race.you.m>=3*length)
assert(Math.abs(race.you.sectors.reduce((s,v)=>s+v,0)-race.you.done)<.001)
const time=race.elapsed;race.update(1,0,1,true);assert.equal(time,race.elapsed)

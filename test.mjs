import {spawn,step,pace,at,pts,N,ds,length} from './drive.ts'
import assert from 'node:assert/strict'
const run=(c,n,...a)=>{while(n--)step(c,...a);return c}
const c=run(spawn(),360,1,0,0,false)
assert(c.v>27);assert.equal(run(c,200,0,1,0,false).v,0)
for(const side of [-1,1]){
 let car={...spawn(),v:30};run(car,50,1,0,side,true);assert(side*car.slip>.3)
 car={...spawn(),x:side<0?-19:23,v:40,a:side};step(car,0,0,0,false);assert(car.hit&&car.v<25)
}
let g={...spawn(),x:-11,v:35};step(g,1,0,0,false);assert(g.grass&&g.v<35)
let p={...spawn(),x:13,v:40};step(p,1,0,0,false);assert(p.pit&&p.v<=22.2)
let a={...spawn(),v:40},b={...a};step(a,1,0,0,false,pace(23));step(b,1,0,0,false);assert(a.draft&&a.v>b.v)
step(a,1,0,0,false,pace(4));assert(a.hit&&a.v<29)
for(const pit of [false,true]){
 let v=spawn(N-80),hits=0,off=0
 for(let k=0;k<18000&&v.travel<length;k++){
  let i=(v.i+9)%N,t=at(i,pit?13*pts[i].pit:0),e=Math.atan2(t.x-v.x,t.y-v.y)-v.a
  step(v,+(v.v<31),0,Math.min(1,Math.max(-1,Math.atan2(Math.sin(e),Math.cos(e))*2.7)),false)
  hits+=+(v.hit>0);off+=+v.grass
 }
 console.log({pit,hits,off,travel:v.travel,length});assert(v.travel>=length&&hits===0)
}
console.log('Driving tests passed')

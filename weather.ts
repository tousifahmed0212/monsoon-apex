import {clamp,ds,length,N,wrap} from './drive.ts'
export const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a)}
// One weather front advances with the leader. Nobody can pause the storm by parking.
export function front(laps:number){
 const cloud=smooth((laps-.43)/.29)*(1-.91*smooth((laps-1.65)/.68))
 const rain=smooth((laps-.68)/.19)*(1-smooth((laps-1.48)/.27))
 const water=smooth((laps-.7)/.32)*(1-smooth((laps-1.64)/1.12))
 const line=smooth((laps-1.53)/.53)
 return {cloud,rain,water,line}
}
export type Weather=ReturnType<typeof front>
export const pools=Array.from({length:19},(_,j)=>({i:Math.floor((j+.46)*N/19),d:(j%2?1:-1)*(2.6+2*Math.sin(j*13.41)),r:1.6+.55*Math.cos(j*4.35),l:5+2*Math.sin(j*5)}))
export const racingLine=(i:number)=>1.3*Math.sin(i/N*Math.PI*16)
export function film(i:number,lane:number,w:Weather){
 const dx=Math.abs(lane-racingLine(i))
 return w.water*(1-.86*w.line*(1-smooth((dx-1)/1.2)))
}
export function traction(i:number,lane:number,wet:boolean,w:Weather){
 const water=film(i,lane,w),p=pools[Math.floor(wrap(i)*19/N)]
 const puddle=clamp(1-((wrap(i)-p.i)*ds/p.l)**2-((lane-p.d)/p.r)**2)*w.water
 const grip=wet?.86+.045*water-.16*puddle:1-.4*water-.27*puddle
 return {grip,water,puddle}
}
export function pitPhase(m:number){const s=m+6*ds;return s-Math.round(s/length)*length}

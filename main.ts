import {lite} from './lite'
import {world} from './world'
import {pts,spawn,pace,step,tick,clamp,type Point} from './drive.ts'
const el=(id:string)=>document.getElementById(id)!
const menu=el('menu') as HTMLDialogElement, checked=(id:string)=> (el(id) as HTMLInputElement).checked
const g=(el('map') as HTMLCanvasElement).getContext('2d')!
const keys=new Set<string>()
let car=spawn(),meters=18,cockpit=false,started=false,last=0,acc=0,frames=0,stamp=0,fps=0,auto=innerWidth<800?1:1.25
let ctx:AudioContext,osc:OscillatorNode,gain:GainNode,noise:GainNode
function unlock(){
 if(ctx){if(ctx.state==='suspended')ctx.resume();return}
 if(!window.AudioContext)return
 ctx=new AudioContext();osc=ctx.createOscillator();gain=ctx.createGain();gain.gain.value=0;osc.type='triangle';osc.connect(gain).connect(ctx.destination);osc.start()
 const src=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 noise=ctx.createGain();noise.gain.value=0;src.buffer=buf;src.loop=true;src.connect(noise).connect(ctx.destination);src.start()
}
function pause(){
 keys.clear()
 if(menu.open){menu.close();return}
 menu.showModal();if(ctx){gain.gain.value=noise.gain.value=0}
}
function command(k:string){
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='KeyC')cockpit=!cockpit
 if(k==='KeyR'){car=spawn(car.i);if(menu.open)pause()}
 if(k==='KeyM')(el('sound') as HTMLInputElement).checked=!checked('sound')
}
el('pause').onclick=el('resume').onclick=pause
el('reset').onclick=()=>command('KeyR')
el('restart').onclick=()=>{car=spawn();meters=18;started=false;pause()}
el('camera').onclick=()=>command('KeyC')
menu.oncancel=e=>e.preventDefault()
window.onkeydown=e=>{if(e.code==='Escape'||(!menu.open&&e.code==='Space'))e.preventDefault();if(e.repeat)return;unlock();keys.add(e.code);command(e.code)}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();if(started&&!menu.open)pause()}
document.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b=>{
 b.onpointerdown=e=>{unlock();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k!)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.k!)
})
function map(blue:Point){
 g.clearRect(0,0,400,370);g.lineJoin='round';g.beginPath()
 for(const p of pts)g.lineTo(44+p.x*.65,224-p.y*.55)
 g.closePath();g.strokeStyle='#111a29';g.lineWidth=23;g.stroke();g.strokeStyle='#fff';g.lineWidth=10;g.stroke()
 for(let p of [blue,car]){g.beginPath();g.arc(44+p.x*.65,224-p.y*.55,p===car?15:11,0,7);g.fillStyle=p===car?'#dfff25':'#23bfff';g.fill();g.lineWidth=5;g.strokeStyle='#121c2c';g.stroke()}
}
let buttons:boolean[]=[]
const key=(...k:string[])=>+k.some(x=>keys.has(x))
async function init(){
 const canvas=el('view') as HTMLCanvasElement
 const draw=await (canvas.getContext('webgl2',{antialias:true})?world(canvas):lite(canvas))
 function frame(time:number){
  const dt=Math.min(.1,(time-last)/1000);last=time
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean),btn=(i:number)=>pad?.buttons[i]?.value||0
  for(let [i,k] of [[9,'Escape'],[3,'KeyC'],[2,'KeyR']] as const){if(btn(i)&&!buttons[i])command(k);buttons[i]=!!btn(i)}
  if(menu.open){requestAnimationFrame(frame);return}
  const stick=pad?.axes[0]||0
  const gas=Math.max(key('KeyW','ArrowUp'),btn(7)),brake=Math.max(key('KeyS','ArrowDown'),btn(6)),turn=Math.abs(stick)>.13?stick:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  if(gas){started=true;if(pad&&!ctx)unlock()}
  acc+=dt
  while(acc>=tick){
   if(started){meters+=tick*Math.min(29,meters*.69);step(car,gas,brake,turn,!!(key('Space')||btn(0)),pace(meters))}
   acc-=tick
  }
  const lead=pace(meters),speed=car.v*3.6,gear=Math.min(7,1+Math.floor(speed/41)),rev=(speed-(gear-1)*41)/42
  const quality=(el('quality') as HTMLSelectElement).selectedIndex
  draw(car,lead,cockpit,[auto,.7,1,1.65][quality]);map(lead)
  el('hint').style.visibility=started?'hidden':'visible'
  el('speed').textContent=String(Math.round(speed));el('gear').textContent=speed<1?'N':String(gear)
  el('rev').style.width=Math.min(100,15+rev*85)+'%'
  el('notice').textContent=car.wrong?'WRONG WAY':car.hit?'CONTACT':car.pit?'PIT LANE  /  80 KM/H':car.grass?'OFF TRACK':Math.abs(car.slip)>.21?'DRIFT':car.draft?'SLIPSTREAM':''
  if(ctx){
   const on=checked('sound')&&started
   osc.frequency.value=72+118*rev+gear*12;gain.gain.value=on?.035+.055*gas:0
   noise.gain.value=on?car.hit*.52+Math.abs(car.slip)*.105+(car.grass?.04:0):0
  }
  frames++
  if(time-stamp>=1000){fps=Math.round(frames*1000/(time-stamp));frames=0;stamp=time;if(fps<30)auto=Math.max(.65,auto-.15);else if(fps>55)auto=Math.min(1.35,auto+.05)}
  el('fps').textContent=checked('debug')?fps+' FPS':''
  el('loading').style.display='none';requestAnimationFrame(frame)
 }
 frame(performance.now())
}
init().catch(e=>{el('status').textContent='Could not start. Enable WebGL2 and reload. '+e.message;console.error(e)})

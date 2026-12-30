import {Race,clock,colours,names,teams,levels} from './race.ts'
import {lite} from './lite'
import {world} from './world'
import {pts,spawn,pace,step,tick,clamp,type Point} from './drive.ts'
const el=(id:string)=>document.getElementById(id)!
const menu=el('menu') as HTMLDialogElement, checked=(id:string)=> (el(id) as HTMLInputElement).checked
const g=(el('map') as HTMLCanvasElement).getContext('2d')!
const keys=new Set<string>()
let car=spawn(),meters=18,cockpit=false,started=false,last=0,acc=0,frames=0,stamp=0,fps=0,auto=innerWidth<800?1:1.25
let race=new Race(),mode:'grid'|'race'|'practice'='grid',level=1,liteMode=false
car=race.car
const results=el('results') as HTMLDialogElement
const options=Array.from(document.querySelectorAll<HTMLButtonElement>('#levels button'))
function choose(i:number){
 level=i;options.forEach((o,j)=>{o.classList.toggle('chosen',j===i);o.setAttribute('aria-pressed',String(j===i))})
}
options.forEach((o,i)=>o.onclick=()=>choose(i))
function start(next:typeof mode){
 keys.clear();menu.close();results.close();mode=next;started=false;meters=18;acc=0;last=performance.now()
 race=new Race(level);car=mode==='practice'?spawn():race.car
 el('place').textContent='P8 / 8';el('lap').textContent='LAP 1/3   0:00.000';el('splits').textContent='S1 0.00';el('notice').textContent=next==='race'?'3':'';el('speed').textContent='0';el('gear').textContent='N'
 el('start').hidden=mode!=='grid';el('timing').hidden=mode!=='race'
 document.querySelector('header small')!.textContent='KORAL BEND / '+(mode==='practice'?'PRACTICE':mode==='grid'?'3 LAPS':levels[level].toUpperCase())+(liteMode?' · LITE':'')
}
el('launch').onclick=el('again').onclick=()=>{unlock();start('race')}
el('practice').onclick=()=>{unlock();start('practice')}
el('exit').onclick=el('grid').onclick=()=>start('grid')
results.oncancel=e=>e.preventDefault()
function finish(){
 const list=race.order,pos=list.indexOf(race.you)+1
 if(ctx)gain.gain.value=noise.gain.value=0
 el('summary').textContent=levels[level].toUpperCase()+' / '+clock(race.you.done)+' / BEST '+clock(Math.min(...race.you.laps))
 el('title').textContent=pos===1?'Victory':'Finished P'+pos
 el('standings').innerHTML='<small>ORDER AT YOUR FINISH</small>'+list.map((d,i)=>'<div style="border-color:'+colours[d.id]+'" class="'+(d===race.you?'mine':'')+'"><b>'+(i+1)+'</b><span>'+names[d.id]+'</span><span>'+teams[d.id]+'</span><code>'+(d.done?clock(d.done):'Racing')+'</code></div>').join('')
 el('times').innerHTML='<table><tr><th>Lap</th><th>S1</th><th>S2</th><th>S3</th><th>Total</th></tr>'+race.you.laps.map((v,i)=>'<tr><td>'+(i+1)+'</td>'+race.you.sectors.slice(i*3,i*3+3).map(s=>'<td>'+s.toFixed(3)+'</td>').join('')+'<td>'+clock(v)+'</td></tr>').join('')+'</table>'
 results.showModal()
}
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
 if(menu.open){last=performance.now();menu.close();return}
 menu.showModal();if(ctx){gain.gain.value=noise.gain.value=0}
}
function command(k:string){
 if(results.open)return
 if(mode==='grid'&&!menu.open&&['Enter','KeyW','ArrowUp'].includes(k))start('race')
 if(mode==='grid'&&!menu.open&&['ArrowLeft','ArrowRight'].includes(k))choose((level+(k==='ArrowRight'?1:2))%3)
 if(k==='Escape'||k==='KeyP')pause()
 if(k==='KeyC')cockpit=!cockpit
 if(k==='KeyR'){if(mode==='race'){race.reset();car=race.car}else if(mode==='practice')car=spawn(car.i);if(menu.open)pause()}
 if(k==='KeyM')(el('sound') as HTMLInputElement).checked=!checked('sound')
}
el('pause').onclick=el('resume').onclick=pause
el('reset').onclick=()=>command('KeyR')
el('restart').onclick=()=>start(mode)
el('camera').onclick=()=>command('KeyC')
menu.oncancel=e=>e.preventDefault()
window.onkeydown=e=>{if(e.code==='Escape'||(!menu.open&&e.code==='Space'))e.preventDefault();if(e.repeat)return;if(e.code==='Enter'&&e.target instanceof HTMLButtonElement)return;unlock();command(e.code);keys.add(e.code)}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();if((started||mode==='race')&&!menu.open&&!results.open)pause()}
document.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b=>{
 b.onpointerdown=e=>{unlock();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k!)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(b.dataset.k!)
})
function map(cars:(Point&{id:number})[]){
 g.clearRect(0,0,400,370);g.lineJoin='round';g.beginPath()
 for(const p of pts)g.lineTo(44+p.x*.65,224-p.y*.55)
 g.closePath();g.strokeStyle='#111a29';g.lineWidth=23;g.stroke();g.strokeStyle='#fff';g.lineWidth=10;g.stroke()
 for(let p of [...cars,car]){g.beginPath();g.arc(44+p.x*.65,224-p.y*.55,p===car?15:11,0,7);g.fillStyle='id' in p?colours[p.id]:'#dfff25';g.fill();g.lineWidth=5;g.strokeStyle='#121c2c';g.stroke()}
}
let buttons:boolean[]=[]
const key=(...k:string[])=>+k.some(x=>keys.has(x))
async function init(){
 const canvas=el('view') as HTMLCanvasElement
 liteMode=!canvas.getContext('webgl2',{antialias:true})
 const draw=await (liteMode?lite(canvas):world(canvas))
 start('grid');choose(1)
 function frame(time:number){
  const dt=clamp((time-last)/1000,0,1);last=time
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean),btn=(i:number)=>pad?.buttons[i]?.value||0
  for(let [i,k] of [[9,'Escape'],[3,'KeyC'],[2,'KeyR']] as const){if(btn(i)&&!buttons[i])command(k);buttons[i]=!!btn(i)}
  if(menu.open||results.open){requestAnimationFrame(frame);return}
  if(mode==='grid'&&(btn(7)||btn(0))){start('race');unlock()}
  const stick=pad?.axes[0]||0
  const gas=Math.max(key('KeyW','ArrowUp'),btn(7)),brake=Math.max(key('KeyS','ArrowDown'),btn(6)),turn=Math.abs(stick)>.13?stick:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
  if(gas&&mode!=='grid'){started=true;if(pad&&!ctx)unlock()}
  acc+=dt
  while(acc>=tick){
   if(mode==='race')race.update(gas,brake,turn,!!(key('Space')||btn(0)))
   else if(started){meters+=tick*Math.min(29,meters*.69);step(car,gas,brake,turn,!!(key('Space')||btn(0)),pace(meters))}
   acc-=tick
  }
  const lead=mode==='practice'?[{...pace(meters),id:0}]:race.bots.filter(b=>!b.done),speed=car.v*3.6,gear=Math.min(7,1+Math.floor(speed/41)),rev=(speed-(gear-1)*41)/42
  const quality=(el('quality') as HTMLSelectElement).selectedIndex
  draw(car,lead,cockpit,[auto,.7,1,1.65][quality]);map(lead)
  el('hint').style.visibility=!started&&mode==='practice'?'visible':'hidden'
  el('speed').textContent=String(Math.round(speed));el('gear').textContent=speed<1?'N':String(gear)
  el('rev').style.width=Math.min(100,15+rev*85)+'%'
  el('notice').textContent=car.wrong?'WRONG WAY':car.hit?'CONTACT':car.pit?'PIT LANE  /  80 KM/H':car.grass?'OFF TRACK':Math.abs(car.slip)>.21?'DRIFT':car.draft?'SLIPSTREAM':''
  if(mode==='race'){
   const y=race.you,sector=y.sectors.length%3
   el('place').textContent='P'+(race.order.indexOf(y)+1)+' / 8'
   el('lap').textContent='LAP '+Math.min(3,y.laps.length+1)+'/3   '+clock(race.elapsed-y.lapStart)
   el('splits').textContent='S'+(sector+1)+' '+(race.elapsed-y.last).toFixed(2)+(y.sectors.length?'   LAST '+(sector?y.sectors.at(-1)!.toFixed(3):clock(y.laps.at(-1)!)):'')
   if(race.count||race.elapsed<.8)el('notice').textContent=race.count?String(Math.ceil(race.count/120)):'GO!'
   if(y.done){finish();requestAnimationFrame(frame);return}
  }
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

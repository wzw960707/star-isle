import {heroes} from '../game/data'
import {type Effect,type Shot,type Unit} from '../game/state'
import {label,type Ctx,TAU} from './paint'

type LiveEffect=Effect&{start:number;life:number}
type Particle={x:number;y:number;vx:number;vy:number;size:number;life:number;max:number;color:string;glow:number;gravity:number;shape:'dot'|'spark'|'shard'}

const palette=(color:string)=>color||'#9ff8ff'
const rgba=(hex:string,alpha:number)=>{
 const value=hex.replace('#','')
 if(value.length<6)return hex
 const n=parseInt(value.slice(0,6),16)
 return `rgba(${n>>16&255},${n>>8&255},${n&255},${alpha})`
}
const angleBetween=(a:{x:number;y:number},b:{x:number;y:number})=>Math.atan2(b.y-a.y,b.x-a.x)

/**
 * Canvas VFX pass. Particles are deliberately capped so a long match cannot
 * grow an unbounded array. The renderer keeps gameplay state untouched and
 * turns the existing combat events into layered, readable spell art.
 */
export class VFXRenderer {
 private readonly maxParticles=780
 private particles:Particle[]=[]
 private seen=new WeakSet<object>()
 private tails=new WeakMap<object,{x:number;y:number}>()
 private last=0
 private motion=true
 private shake=0

 setMotion(value:boolean){this.motion=value}

 private add(p:Particle){
  if(this.particles.length>=this.maxParticles)this.particles.splice(0,Math.max(1,Math.ceil(this.maxParticles*.08)))
  this.particles.push(p)
 }
 private burst(x:number,y:number,color:string,count:number,size:number,force=1,gravity=0){
  for(let i=0;i<count;i++){
   const a=Math.random()*TAU,s=(.35+Math.random()*.9)*force
   this.add({x,y,vx:Math.cos(a)*s*125,vy:Math.sin(a)*s*125,size:size*(.45+Math.random()*.85),life:.3+Math.random()*.5,max:.8,color:palette(color),glow:10+size,gravity,shape:i%3===0?'shard':i%2?'spark':'dot'})
  }
 }
 private trail(x:number,y:number,color:string,size=8){
  this.add({x:x+(Math.random()-.5)*5,y:y+(Math.random()-.5)*5,vx:(Math.random()-.5)*18,vy:(Math.random()-.5)*18,size:size*(.5+Math.random()),life:.23+Math.random()*.22,max:.45,color:palette(color),glow:12,gravity:0,shape:'dot'})
 }
 private spawnEffect(e:LiveEffect){
  const color=palette(e.color)
  switch(e.kind){
   case 'hit':case 'block':
    this.burst(e.x,e.y,color,e.big?26:14,e.big?12:8,e.big?1.35:1)
    this.shake=Math.max(this.shake,e.big?.17:.055)
    break
   case 'line':
    if(e.end){
     const a=angleBetween(e,e.end),length=Math.hypot(e.end.x-e.x,e.end.y-e.y)
     for(let i=0;i<Math.ceil(length/22);i++){const d=(i+.5)/Math.ceil(length/22)*length;this.trail(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,color,Math.max(4,(e.r??8)*.75))}
    }
    break
   case 'skill':
    this.burst(e.x,e.y,color,e.big?34:18,e.big?15:9,1.1)
    this.shake=Math.max(this.shake,e.big?.12:.025)
    break
   case 'dash':
    if(e.end){const a=angleBetween(e,e.end),length=Math.hypot(e.end.x-e.x,e.end.y-e.y)
     for(let i=0;i<12;i++){const d=i/11*length;this.trail(e.x+Math.cos(a)*d,e.y+Math.sin(a)*d,color,10-i*.35)}
    }
    this.burst(e.x,e.y,color,20,10,1.15)
    break
   case 'ring':case 'spawn':case 'recall':case 'heal':
    this.burst(e.x,e.y,color,e.kind==='recall'?22:14,7,1,.0)
    break
   case 'death':
    this.burst(e.x,e.y,color,e.big?45:25,12,1.5)
    this.shake=Math.max(this.shake,e.big?.16:.07)
    break
   case 'gold':case 'pickup':case 'level':
    this.burst(e.x,e.y,color,e.kind==='level'?38:16,8,1.25,-28)
    this.shake=Math.max(this.shake,e.kind==='level'?.07:0)
    break
   case 'turret':case 'alert':break
  }
 }
 private ingest(effects:LiveEffect[]){for(const e of effects){if(this.seen.has(e))continue;this.seen.add(e);this.spawnEffect(e)}}
 private update(dt:number){
  for(let i=this.particles.length-1;i>=0;i--){
   const p=this.particles[i];p.life-=dt
   if(p.life<=0){this.particles.splice(i,1);continue}
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt;p.vx*=.985;p.vy*=.985
  }
 }
 private drawParticle(c:Ctx,p:Particle){
  const alpha=Math.max(0,Math.min(1,p.life/p.max)),size=p.size*(.55+alpha*.65)
  c.save();c.globalAlpha=alpha;c.shadowBlur=p.glow;c.shadowColor=p.color;c.fillStyle=p.color;c.strokeStyle=p.color
  if(p.shape==='dot'){c.beginPath();c.arc(p.x,p.y,size,0,TAU);c.fill()}
  else if(p.shape==='spark'){c.lineWidth=Math.max(1,size*.28);c.beginPath();c.moveTo(p.x-size*1.8,p.y);c.lineTo(p.x+size*1.8,p.y);c.moveTo(p.x,p.y-size*1.8);c.lineTo(p.x,p.y+size*1.8);c.stroke()}
  else {c.beginPath();c.moveTo(p.x,p.y-size*1.8);c.lineTo(p.x+size*.65,p.y);c.lineTo(p.x,p.y+size*1.8);c.lineTo(p.x-size*.65,p.y);c.closePath();c.fill()}
  c.restore()
 }
 private drawArc(c:Ctx,x:number,y:number,r:number,color:string,rotation:number,wide=false){
  c.save();c.globalAlpha=.9;c.shadowBlur=22;c.shadowColor=color;c.strokeStyle=color;c.lineWidth=wide?12:6;c.lineCap='round';c.beginPath();c.arc(x,y,r,rotation-.85,rotation+.85);c.stroke();c.globalAlpha=.75;c.strokeStyle='#fff9d5';c.lineWidth=wide?2.5:2;c.beginPath();c.arc(x,y,r-4,rotation-.72,rotation+.72);c.stroke();c.restore()
 }
 private drawRune(c:Ctx,x:number,y:number,r:number,color:string,progress:number){
  c.save();c.translate(x,y);c.rotate(progress*.7);c.globalAlpha=.7;c.globalCompositeOperation='lighter';c.shadowBlur=18;c.shadowColor=color
  for(let i=0;i<3;i++){c.beginPath();c.arc(0,0,r*(.6+i*.2),i*.9,TAU-.45+i*.9);c.strokeStyle=i===1?'#fff6bf':color;c.lineWidth=i===1?3:2;c.setLineDash(i===1?[8,5]:[18,7]);c.stroke()}
  c.setLineDash([]);c.globalAlpha=.55;c.strokeStyle=color;c.lineWidth=1.5
  for(let i=0;i<8;i++){const a=i*TAU/8;c.beginPath();c.moveTo(Math.cos(a)*r*.64,Math.sin(a)*r*.64);c.lineTo(Math.cos(a)*r*.98,Math.sin(a)*r*.98);c.stroke()}
  c.restore()
 }
 private drawProjectile(c:Ctx,p:Shot,source:Unit,target:Unit|undefined){
  const color=source.kind==='tower'?'#ffd85a':source.hero===0?'#ff8a3d':source.hero===1?'#49f4d1':'#b98cff'
  const end=target??{x:p.x+source.facing*20,y:p.y},a=angleBetween(p,end)
  const tail=this.tails.get(p);if(tail){for(let i=0;i<4;i++){const q=i/4;this.trail(p.x+(tail.x-p.x)*q,p.y+(tail.y-p.y)*q, color,7-i)} }
  this.tails.set(p,{x:p.x,y:p.y})
  c.save();c.translate(p.x,p.y);c.rotate(a);c.globalCompositeOperation='lighter';c.shadowBlur=24;c.shadowColor=color
  const g=c.createLinearGradient(-30,0,12,0);g.addColorStop(0,rgba(color,0));g.addColorStop(.45,rgba(color,.85));g.addColorStop(1,'#fffce1');c.fillStyle=g;c.beginPath();c.moveTo(-32,0);c.quadraticCurveTo(-8,-8,13,0);c.quadraticCurveTo(-8,8,-32,0);c.fill()
  if(source.hero===1){c.fillStyle='#e7ffff';c.beginPath();c.moveTo(-4,0);c.lineTo(17,-4);c.lineTo(27,0);c.lineTo(17,4);c.closePath();c.fill()}
  else if(source.hero===2){c.strokeStyle='#f0d8ff';c.lineWidth=3;c.beginPath();c.arc(0,0,10,0,TAU);c.stroke();c.fillStyle='#fff7d2';c.beginPath();c.arc(0,0,5,0,TAU);c.fill()}
  else {c.strokeStyle='#fff3a0';c.lineWidth=3;c.beginPath();c.moveTo(-2,-8);c.lineTo(10,0);c.lineTo(-2,8);c.stroke()}
  c.restore()
 }
 /** Draws layered combat art and updates the capped particle pool. */
 draw(c:Ctx,now:number,effects:LiveEffect[],shots:Shot[],zones:{x:number;y:number;radius:number;source:number;wait:number;remaining:number}[],units:Unit[]){
  this.ingest(effects)
  const dt=this.last?Math.min(.05,(now-this.last)/1000):.016;this.last=now;this.update(dt)
  c.save();c.globalCompositeOperation='lighter'
  for(const z of zones){const u=units.find(unit=>unit.id===z.source);const color=u?.team===2?'#ff9547':u?heroes[u.hero]?.color:'#b98cff';this.drawRune(c,z.x,z.y,z.radius,color,now*.001+z.wait)}
  for(const p of shots){const source=units.find(unit=>unit.id===p.source);if(source)this.drawProjectile(c,p,source,units.find(unit=>unit.id===p.target))}
  for(const p of this.particles)this.drawParticle(c,p)
  c.restore()
  for(const e of effects){const p=Math.max(0,Math.min(1,(now-e.start)/(e.life||.55))),r=e.r??28
   if(e.kind==='line'&&e.end){const a=angleBetween(e,e.end),length=Math.hypot(e.end.x-e.x,e.end.y-e.y),distance=e.r&&e.r>20?Math.min(72,length*.38):34;this.drawArc(c,e.x+Math.cos(a)*distance,e.y+Math.sin(a)*distance,e.r&&e.r>20?Math.max(38,e.r*.7):42,e.color,a+Math.PI/2,!!e.r&&e.r>20)}
   if(e.kind==='skill'){
    this.drawRune(c,e.x,e.y,r*(e.big?1.8:1),e.color,now*.001)
    if(e.end)this.drawArc(c,e.x,e.y,r,e.color,angleBetween(e,e.end),e.big)
   }
   if(e.kind==='ring'||e.kind==='heal'||e.kind==='spawn'||e.kind==='recall'||e.kind==='level')this.drawRune(c,e.x,e.y,r*(.72+p*.42),e.color,now*.001+(e.kind==='recall'?-p:p))
   if(e.kind==='dash'&&e.end)this.drawArc(c,e.end.x,e.end.y,Math.max(28,r*.9),e.color,now*.001,true)
   if(e.kind==='hit'||e.kind==='block'){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-p;c.fillStyle='#fff';c.shadowBlur=18;c.shadowColor=e.color;c.beginPath();c.arc(e.x,e.y,Math.max(3,r*.16),0,TAU);c.fill();c.restore()}
   if(e.kind==='death'&&e.big){this.drawRune(c,e.x,e.y,r*(1+p*2),e.color,p*2)}
  }
  if(this.motion&&this.shake>0)this.shake=Math.max(0,this.shake-dt)
 }
 consumeShake(){const value=this.motion?this.shake:0;this.shake=0;return value}
}

export function drawCombatText(c:Ctx,e:LiveEffect,now:number,numbers:boolean){
 const p=Math.max(0,Math.min(1,(now-e.start)/(e.life||.55))),r=e.r??24
 if(!e.text||(!numbers&&['hit','block'].includes(e.kind)))return
 const pop=1+Math.sin(Math.min(1,p)*Math.PI)*.18
 c.save();c.translate(e.x,e.y-r-16-p*25);c.scale(pop,pop);label(c,e.text,0,0,Math.max(13,r*.46),e.kind==='hit'&&e.big?'#fff2a1':e.color);c.restore()
}

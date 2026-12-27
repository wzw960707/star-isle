import {arenas,heroes,skillKeys,fmtTime,W,H,STEP} from '../game/data'
import {type Match,type Input,type Effect,dist,findUnit} from '../game/state'
import {dolls} from './lobby'
import {icon,skillIcon} from './icons'
import {drawUnit} from '../render/units'
import {makeTerrain,label,circle,line,star,type Ctx} from '../render/paint'
import {step} from '../game/simulation'
import type {Profile} from '../profile'

function hpBar(u:Match['units'][0]){return `<div class="bar"><i style="width:${Math.max(0,u.hp/u.max*100)}%"></i></div>`}
function mini(m:Match){
 return `<div class="minimap"><div class="minimaplane"></div>${m.units.filter(u=>u.hp>0&&(u.kind==='hero'||u.kind==='tower'||u.kind==='core'||u.kind==='boss')).map(u=>`<i class="dot t${u.team} ${u.kind}" style="left:${u.x/1280*100}%;top:${u.y/720*100}%"></i>`).join('')}${m.altars.filter(a=>a.active).map(a=>`<b style="left:${a.x/1280*100}%;top:${a.y/720*100}%"></b>`).join('')}</div>`
}
function heroPanel(m:Match){
 const u=m.units[0],h=heroes[m.hero]
 return `<div class="hero-hud"><div class="portrait"><img src="${dolls[m.hero]}" alt="${h.name}"><span>Lv.${u.level}</span></div><div class="vitals"><div class="hudname"><b>${h.name}</b><em>${h.role}</em><strong>${u.kills} / ${u.deaths} / ${u.assists}</strong></div>${hpBar(u)}<div class="mana"><i style="width:${Math.max(0,100-(u.skills[0]/h.skills[0][1])*100)}%"></i></div></div></div>`
}
function skillButtons(m:Match){
 const u=m.units[0],h=heroes[m.hero]
 return `<div class="skillbar">${h.skills.map((s,i)=>{
  const cd=u.skills[i],ready=cd<=0
  return `<button class="skillbutton h${m.hero} ${ready?'ready':''}" data-cast="${i}" title="${s[0]} · ${s[2]}" aria-label="${s[0]}，${s[2]}" ${ready?'':'disabled'}>${skillIcon(m.hero,i)}<b>${skillKeys[i]}</b>${cd>0?'<em>'+Math.ceil(cd)+'</em>':'<small>'+s[0]+'</small>'}</button>`
 }).join('')}</div>`
}
function effect(c:Ctx,e:Effect,now:number,elapsed:number,numbers:boolean){
 const p=Math.max(0,Math.min(1,(now-(e as any).start)/((e as any).life||.55))),r=e.r??24
 c.save();c.translate(e.x,e.y);c.globalAlpha=1-p
 switch(e.kind){
  case 'hit':case 'block':
   for(let i=0;i<(e.big?7:3);i++){const a=i*2.1+(e.x+e.y);star(c,Math.cos(a)*(r*(.3+p)),Math.sin(a)*(r*(.3+p)),Math.max(3,r/7),e.color)}
   circle(c,0,0,r*(.5+p),e.color,e.kind==='block'?'#b4f8ff':'#fff',3)
   if(e.text&&(numbers||!['hit','block'].includes(e.kind)))label(c,e.text,0,-r-16-p*25,Math.max(12,r*.45),e.color)
   break
  case 'heal':circle(c,0,0,r*(.6+p),e.color,'#f5ffff',2);if(numbers)label(c,e.text??'+',0,-r-14-p*18,15,e.color);break
  case 'line':
   c.globalAlpha=.75*(1-p);line(c,0,0,(e.end?.x??e.x)-e.x,(e.end?.y??e.y)-e.y,e.color,r/5);break
  case 'ring':c.globalAlpha=.8*(1-p);c.beginPath();c.arc(0,0,r*(.8+p*.5),0,Math.PI*2);c.strokeStyle=e.color;c.lineWidth=Math.max(2,8*(1-p));c.stroke();break
  case 'skill':c.globalAlpha=.52*(1-p);circle(c,0,0,r*(.7+p*1.8),e.color);c.globalAlpha=.9*(1-p);circle(c,0,0,r*(.7+p*1.8),'transparent',e.color,4);if(e.text)label(c,e.text,0,-r-10,17,'#fff5b0');break
  case 'death':for(let i=0;i<7;i++){const a=i*.9;line(c,0,0,Math.cos(a)*r*(1+p*2),Math.sin(a)*r*(1+p*2),e.color,3)}break
  case 'spawn':circle(c,0,0,r*(1-p),e.color);circle(c,0,0,r*(1-p), 'transparent','#fff8be',4);break
  case 'pickup':star(c,0,-r*p,r*.6,e.color);break
  case 'dash':line(c,0,0,(e.end?.x??e.x)-e.x,(e.end?.y??e.y)-e.y,e.color,8);break
  case 'level':circle(c,0,0,r*(1+p),e.color);label(c,e.text??'升级',0,-r-18,17,'#fff5a1');break
  case 'alert':break
 }
 c.restore()
}
export class BattleView{
 root:HTMLElement;canvas:HTMLCanvasElement;ctx:Ctx;terrain:HTMLCanvasElement
 m:Match;profile:Profile;input:Input={mx:0,my:0};effects:(Effect&{start:number;life:number})[]=[];last=0;accum=0;running=true;frame=0
 onEnd:(m:Match)=>void;onPause:()=>void;onSave:(m:Match)=>void;motion=true;aiming:number=-1;stick?:{x:number;y:number};savedSecond=-1
  audio?:AudioContext
  private rafPending=false
  private destroyed=false
  private drag?:{slot:number;x:number;y:number;moved:boolean}
  private suppressClick=false
 constructor(root:HTMLElement,m:Match,p:Profile,onEnd:(m:Match)=>void,onPause:()=>void,onSave:(m:Match)=>void=()=>{}){
  this.root=root;this.m=m;this.profile=p;this.motion=p.settings.motion;this.onEnd=onEnd;this.onPause=onPause;this.onSave=onSave
  root.innerHTML=this.template();this.canvas=root.querySelector('canvas')!;this.ctx=this.canvas.getContext('2d')!;this.terrain=makeTerrain(m.map)
  this.resize();window.addEventListener('resize',this.resize)
  this.bind();this.last=performance.now();this.schedule()
 }
  template(){
  const a=arenas[this.m.map]
  return `<section id="battle" class="battle"><canvas aria-label="星岛战场"></canvas>
  <div class="battletop"><div class="objective"><b>${a.name}</b><strong>${a.mode}</strong><em class="timer">00:00</em></div><div class="event" aria-live="polite"></div>${mini(this.m)}${this.battlePause()}</div>
  <div class="lefttip"><b>WASD</b><small>移动</small><b>Q E R</b><small>技能</small></div>
  <div class="bottomhud">${heroPanel(this.m)}${skillButtons(this.m)}</div>
  <div class="joystick" aria-label="移动摇杆"><i></i></div>${this.profile.settings.guide?'<div class="hints"><span>沿蓝色兵线推进</span><span>摧毁红色星核</span></div>':''}</section>`
 }
 battlePause(){return '<button class="pausebattle" data-battle="pause" aria-label="暂停">'+icon('pause')+'</button>'}
 resize=()=>{
  const dpr=Math.min(2,devicePixelRatio||1),r=this.canvas.getBoundingClientRect()
  this.canvas.width=r.width*dpr;this.canvas.height=r.height*dpr;this.ctx.setTransform(dpr,0,0,dpr,0,0)
 }
 bind(){
  this.bindSkills()
  this.root.querySelector<HTMLElement>('[data-battle="pause"]')!.addEventListener('click',this.onPause)
  const stick=this.root.querySelector('.joystick') as HTMLElement,knob=stick.querySelector('i') as HTMLElement
  const move=(ev:PointerEvent)=>{
   const r=stick.getBoundingClientRect(),x=ev.clientX-(r.left+r.width/2),y=ev.clientY-(r.top+r.height/2),l=Math.hypot(x,y),k=Math.min(1,84/l||0)
   knob.style.transform=`translate(${x*k}px,${y*k}px)`;this.input.mx=x*k;this.input.my=y*k
  }
  const stop=()=>{knob.style.transform='';this.input.mx=this.input.my=0}
  stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);move(e)})
  stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))move(e)})
  stick.addEventListener('pointerup',stop);stick.addEventListener('pointercancel',stop);stick.addEventListener('pointerleave',stop)
  this.canvas.addEventListener('pointerdown',e=>this.pointer(e))
  this.canvas.addEventListener('pointermove',e=>{if(this.aiming>=0)this.pointer(e,true)})
  this.canvas.addEventListener('pointerup',e=>{if(this.aiming>=0)this.cast(this.aiming,this.point(e));this.aiming=-1})
  window.addEventListener('keydown',this.key)
  window.addEventListener('keyup',this.keyup)
  window.addEventListener('pointermove',this.dragMove)
  window.addEventListener('pointerup',this.dragUp)
 }
 bindSkills(){
  this.root.querySelectorAll<HTMLElement>('[data-cast]').forEach(b=>{
   b.addEventListener('click',()=>{
    if(this.suppressClick){this.suppressClick=false;return}
    this.cast(Number(b.dataset.cast))
   })
   b.addEventListener('pointerdown',e=>{
    if((e as PointerEvent).button!==0&&e.pointerType==='mouse')return
    const ev=e as PointerEvent
    this.drag={slot:Number(b.dataset.cast),x:ev.clientX,y:ev.clientY,moved:false}
    ev.preventDefault()
   })
  })
 }
 dragMove=(e:PointerEvent)=>{
  if(!this.drag)return
  if(Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)>10)this.drag.moved=true
 }
 dragUp=(e:PointerEvent)=>{
  if(!this.drag)return
  const drag=this.drag;this.drag=undefined
  if(!drag.moved)return
  this.suppressClick=true
  const r=this.canvas.getBoundingClientRect()
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.cast(drag.slot,this.point(e))
  e.preventDefault()
 }
 key=(e:KeyboardEvent)=>{
  if(['INPUT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName))return
  const k=e.key.toLowerCase()
  if(k==='escape'||k==='p'){this.onPause();return}
  const slot={'q':0,'e':1,'r':2}[k]
  if(slot!==undefined){e.preventDefault();this.cast(slot);return}
  const dirs:{[key:string]:[number,number]}={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]}
  if(dirs[k]){this.input.mx=dirs[k][0];this.input.my=dirs[k][1]}
 }
 keyup=(e:KeyboardEvent)=>{
  const k=e.key.toLowerCase()
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){this.input.mx=0;this.input.my=0}
 }
 point(e:PointerEvent){const r=this.canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
 pointer(e:PointerEvent,aim=false){
  const p=this.point(e)
  if(aim){this.input.cast={slot:this.aiming,aim:p};return}
  const target=this.m.units.find(v=>v.hp>0&&v.team===1&&dist(v,p)<Math.max(24,v.radius+25))
  if(target){this.input.locked=target.id;this.effects.push({...p,kind:'alert',color:'#fff374',text:'锁定目标',start:performance.now(),life:.8})}
  else this.input.destination=p
 }
 cast(slot:number,aim?:{x:number,y:number}){
  const u=this.m.units[0]
  if(u.skills[slot]>0)return
  if(this.profile.settings.sfx){
   this.audio??=new AudioContext()
   const osc=this.audio.createOscillator(),gain=this.audio.createGain()
   osc.type='triangle';osc.frequency.value=[420,640,880][slot];gain.gain.setValueAtTime(.035,this.audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,this.audio.currentTime+.16)
   osc.connect(gain).connect(this.audio.destination);osc.start();osc.stop(this.audio.currentTime+.18)
  }
  this.input.cast={slot,aim}
 }
 applySettings(){
  this.motion=this.profile.settings.motion
  const existing=this.root.querySelector('.hints')
  if(this.profile.settings.guide&&!existing)this.root.querySelector('.joystick')?.insertAdjacentHTML('afterend','<div class="hints"><span>沿蓝色兵线推进</span><span>摧毁红色星核</span></div>')
  if(!this.profile.settings.guide)existing?.remove()
 }
 schedule(){
  if(this.destroyed||this.rafPending)return
  this.rafPending=true
  requestAnimationFrame(this.loop)
 }
 resume(){
  if(this.destroyed||this.running)return
  this.last=performance.now();this.accum=0;this.running=true;this.schedule()
 }
 emit=(e:Effect)=>{
  const start=performance.now(),life=e.kind==='alert'?2:e.kind==='death'?1.1:e.kind==='skill'&&e.big?1:.55
  this.effects.push({...e,start,life})
  if(e.kind==='alert'){
   const el=this.root.querySelector('.event')!;el.textContent=e.text??'';el.classList.remove('show');void (el as HTMLElement).offsetWidth;el.classList.add('show')
  }
 }
 loop=(now:number)=>{
  this.rafPending=false
  if(this.destroyed)return
  const dt=Math.min(.08,(now-this.last)/1000);this.last=now
  if(this.running){
   this.accum+=dt
   let safety=0
   while(this.accum>=STEP&&safety++<5&&this.m.winner===-1){
    // The fixed simulation is driven synchronously so a saved match is deterministic.
    step(this.m,this.input,this.emit,false)
    this.accum-=STEP
   }
   this.render(now)
   const second=Math.floor(this.m.time)
   if(second>0&&second%5===0&&second!==this.savedSecond){this.savedSecond=second;this.onSave(this.m)}
   if(this.m.winner!==-1){this.running=false;setTimeout(()=>this.onEnd(this.m),700)}
  }else this.render(now)
  if(this.running||this.effects.length)this.schedule()
 }
 render(now:number){
  const c=this.ctx,r=this.canvas.getBoundingClientRect(),sx=r.width/W,sy=r.height/H
  c.save();c.clearRect(0,0,r.width,r.height);c.scale(sx,sy)
  c.drawImage(this.terrain,0,0,W,H)
  for(const f of this.m.fruit){circle(c,f.x,f.y,22,'#8dff9c','#faffde',3);star(c,f.x,f.y,15,'#51dc86');label(c,'+',f.x,f.y,14,'#174f45')}
  for(const a of this.m.altars)if(a.active){
   c.globalAlpha=.35+Math.sin(now/320)*.12;circle(c,a.x,a.y,84,'#ffec6b38','#ffdc4c',3);circle(c,a.x,a.y,62,'transparent','#fff4a7',2);c.globalAlpha=1
   if(a.owner>=0)label(c,Math.round(a.progress*100)+'%',a.x,a.y+104,16,a.owner?'#ff8992':'#83f8ff')
  }
  for(const z of this.m.zones){const u=findUnit(this.m,z.source);if(!u)continue;circle(c,z.x,z.y,z.radius,'#ff684337','#ff9c5c',3);circle(c,z.x,z.y,z.radius*(1-z.wait), 'transparent','#fff3a1',2)}
  for(const p of this.m.shots){const u=findUnit(this.m.units[0].id?this.m:p as any,p.source);if(u)line(c,p.x,p.y,u.x,u.y,'#eafcff',3)}
  for(const u of this.m.units)drawUnit(c,u,this.m.time,this.motion,this.input.locked===u.id)
  const live=this.effects.filter(e=>now-e.start<e.life)
  for(const e of live)effect(c,e,now,now-e.start,this.profile.settings.numbers)
  c.restore()
  const timer=this.root.querySelector('.timer')!;timer.textContent=fmtTime(this.m.time)
  const panel=this.root.querySelector('.hero-hud')!;panel.innerHTML=heroPanel(this.m)
  const bar=this.root.querySelector('.skillbar')!;bar.innerHTML=skillButtons(this.m)
  this.bindSkills()
  const map=this.root.querySelector('.minimap')!;map.outerHTML=mini(this.m)
  this.effects=this.effects.filter(e=>now-e.start<e.life)
 }
 destroy(){this.destroyed=true;window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.key);window.removeEventListener('keyup',this.keyup);window.removeEventListener('pointermove',this.dragMove);window.removeEventListener('pointerup',this.dragUp);this.audio?.close();this.effects=[];this.running=false}
}

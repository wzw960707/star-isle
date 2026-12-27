import {arenas,heroes,shopItems,skillKeys,fmtTime,W,H,WORLD_H,WORLD_W,STEP} from '../game/data'
import {type Match,type Input,type Effect,dist,findUnit,visibleTo,hasVision,clamp,ensureMatch,structure} from '../game/state'
import {dolls} from './lobby'
import {icon,skillIcon} from './icons'
import {drawTurretRange,drawUnit} from '../render/units'
import {makeTerrain,label,circle,line,star,type Ctx} from '../render/paint'
import {VFXRenderer,drawCombatText} from '../render/vfx'
import {step} from '../game/simulation'
import {buyItem,sellItem} from '../game/items'
import type {Profile} from '../profile'

function teamKills(m:Match,team:number){return m.units.filter(u=>u.team===team&&u.kind==='hero').reduce((n,u)=>n+u.kills,0)}
function teamTowers(m:Match,team:number){return m.units.filter(u=>u.team===team&&u.kind==='tower'&&u.hp<=0).length}
function visionVisible(m:Match,u:Match['units'][0],target:Match['units'][0]){
 if(target.team===u.team)return true
 if(target.hidden&&!visibleTo(m,u,target))return false
 if(dist(u,target)<430)return true
 return hasVision(m,u.team as 0|1,target)
}
function mini(m:Match){
 const player=m.units[0]
 const visionSources=player?[...m.units.filter(u=>u.team===player.team&&u.hp>0&&u.kind!=='boss').map(u=>({x:u.x,y:u.y,r:u.kind==='tower'?520:u.kind==='hero'?390:170})),...m.wards.filter(w=>w.team===player.team&&w.expires>m.time).map(w=>({x:w.x,y:w.y,r:w.radius}))]:[]
 const left=clamp((m.camera.x-W/2)/Math.max(1,WORLD_W-W),0,1)*100
 const top=clamp((m.camera.y-H/2)/Math.max(1,WORLD_H-H),0,1)*100
 return `<div class="minimap" aria-label="小地图"><div class="minimapplane"></div><div class="minifog"></div>${visionSources.map(v=>`<i class="minivision" style="left:${v.x/WORLD_W*100}%;top:${v.y/WORLD_H*100}%;width:${v.r/WORLD_W*200}%;height:${v.r/WORLD_H*200}%"></i>`).join('')}${m.brushes.map(b=>`<i class="minibrush" style="left:${b.x/WORLD_W*100}%;top:${b.y/WORLD_H*100}%;width:${b.w/WORLD_W*100}%;height:${b.h/WORLD_H*100}%"></i>`).join('')}${m.wards.filter(w=>w.expires>m.time).map(w=>`<i class="miniward" style="left:${w.x/WORLD_W*100}%;top:${w.y/WORLD_H*100}%" title="侦查守卫 ${Math.ceil(w.expires-m.time)}s"></i>`).join('')}${m.units.filter(u=>u.hp>0&&(u.kind==='hero'||u.kind==='tower'||u.kind==='core'||u.kind==='boss')&&(u.team===0||u.team===1)&&(!player||visionVisible(m,player,u))).map(u=>`<i class="dot t${u.team} ${u.kind}" style="left:${u.x/WORLD_W*100}%;top:${u.y/WORLD_H*100}%"></i>`).join('')}${m.altars.filter(a=>a.active).map(a=>`<b style="left:${a.x/WORLD_W*100}%;top:${a.y/WORLD_H*100}%"></b>`).join('')}<i class="miniview" style="left:${left}%;top:${top}%;width:${W/WORLD_W*100}%;height:${H/WORLD_H*100}%"></i></div>`
}
function scoreTop(m:Match){
 return `<div class="scoreboardtop" role="status"><span class="scoreteam blue">蓝方 <b data-score-kills="0">${teamKills(m,0)}</b><small>击杀</small><b data-score-towers="0">${teamTowers(m,0)}</b><small>塔</small></span><strong class="scoretime">${fmtTime(m.time)}</strong><span class="scoreteam red"><b data-score-kills="1">${teamKills(m,1)}</b><small>击杀</small><b data-score-towers="1">${teamTowers(m,1)}</b><small>塔</small> 红方</span></div>`
}
function heroPanel(m:Match){
 const u=m.units[0],h=heroes[m.hero]
 const xpNext=u.level>=15?1:u.level*42+33
 return `<div class="hero-hud"><div class="portrait"><img src="${dolls[m.hero]}" alt="${h.name}"><span data-hud-level>Lv.${u.level}</span></div><div class="vitals"><div class="hudname"><b data-hud-name>${h.name}</b><em>${h.role}</em><strong data-hud-kda>${u.kills} / ${u.deaths} / ${u.assists}</strong></div><div class="bar"><i data-hud-hp style="width:${Math.max(0,u.hp/u.max*100)}%"></i></div><div class="mana"><i data-hud-mana style="width:${Math.min(100,u.level>=15?100:u.xp/xpNext*100)}%"></i></div><div class="hudstats"><span data-hud-attack>⚔ ${Math.round(u.attack)}</span><span data-hud-speed>♢ ${Math.round(u.interval?1/u.interval*100:0)}%</span><span data-hud-armor>🛡 ${Math.round(u.armor)}</span><span data-hud-move>➜ ${Math.round(u.speed)}</span></div>${itemSlots(m)}</div></div>`
}
function skillButtons(m:Match){
 const u=m.units[0],h=heroes[m.hero]
 const skills=h.skills.map((s,i)=>{
  const cd=u.skills[i],ready=cd<=0,max=i===2?3:5,rank=u.skillRanks?.[i]??0,ratio=Math.min(1,Math.max(0,cd/s[1]))
  const plus=u.skillPoints>0&&rank<max?`<button type="button" class="skillplus" data-upgrade="${i}" aria-label="升级${skillKeys[i]}">+</button>`:''
  return `<span class="skillslot"><button class="skillbutton h${m.hero} ${ready?'ready':'cooldown'}" style="--cooldown:${ratio}" data-cast="${i}" title="${s[0]} · ${s[2]}" aria-label="${s[0]}，${s[2]}" ${ready?'':'disabled'}>${skillIcon(m.hero,i)}<b>${skillKeys[i]} ${rank}/${max}</b><em data-cd ${ready?'hidden':''}>${Math.ceil(cd)}</em><small data-skill-name ${ready?'':'hidden'}>${s[0]}</small></button>${plus}</span>`
 }).join('')
 const summoners=[['D','治疗','✚'],['F','闪现','↯']].map((v,i)=>`<button class="skillbutton summoner s${i} ${u.summoner[i]<=0?'ready':''}" data-summoner="${i}" title="${v[1]}" aria-label="${v[0]} ${v[1]}"><b>${v[0]}</b><span>${v[2]}</span><em data-cd ${u.summoner[i]<=0?'hidden':''}>${Math.ceil(u.summoner[i])}</em><small data-skill-name ${u.summoner[i]>0?'hidden':''}>${v[1]}</small></button>`).join('')
 const ward=`<button class="skillbutton wardbutton ${m.wardCharges[0]>0?'ready':''}" data-ward="1" title="侦查守卫，4 键，${m.wardCharges[0]}/2" aria-label="侦查守卫"><b>4</b><span>◈</span><small data-skill-name>${m.wardCharges[0]}/2 · 45s</small></button>`
 return `<div class="skillbar">${skills}${summoners}${ward}<button class="skillbutton recallbutton" data-recall="1" title="回城（B）" aria-label="回城"><b>B</b><span>⌂</span><em data-cd ${u.recall<=0?'hidden':''}>${u.recall.toFixed(1)}</em><small data-skill-name ${u.recall>0?'hidden':''}>回城</small></button></div>`
}
function itemSlots(m:Match){return `<div class="itemslots">${Array.from({length:6},(_,i)=>{const index=m.items[i],item=index===undefined?undefined:shopItems[index];return `<button data-shop-sell="${i}" title="${item?.name??'空装备栏'}">${item?`<svg class="item-glyph" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-${item.icon}"/></svg>`:'<span class="empty-glyph">＋</span>'}</button>`}).join('')}</div>`}
function shopPanel(m:Match){
 return `<div class="battle-shop" hidden><div class="shop-head"><b>局内装备</b><span>${m.gold}g</span><button data-shop-close="1">×</button></div><div class="shop-grid">${shopItems.map((item,i)=>`<button class="shop-item" data-shop-buy="${i}" ${m.gold<item.cost||m.items.length>=6||m.items.includes(i)?'disabled':''}><svg class="shop-glyph" viewBox="0 0 100 100" aria-hidden="true"><use href="#i-${item.icon}"/></svg><strong>${item.name}</strong><small>${item.desc}</small><em>${item.cost}g</em></button>`).join('')}</div><div class="shop-owned">${itemSlots(m)}</div></div>`
}
function tabPanel(m:Match){
 const rows=m.units.filter(u=>u.kind==='hero'&&(u.team===0||u.team===1)).sort((a,b)=>a.team-b.team||a.role-b.role)
 return `<div class="tabboard" hidden><div class="tabtitle">实时战绩 <small>释放 Tab 关闭</small></div>${rows.map(u=>`<div class="tabrow t${u.team}"><span>${u.team===0?'蓝':'红'}方 · ${heroes[u.hero].name}</span><b>Lv.${u.level}</b><strong>${u.kills}/${u.deaths}/${u.assists}</strong><em>补刀 ${u.cs}</em><i>${u.id===1?m.items.map(i=>shopItems[i].name.slice(0,2)).join(' · '):'—'}</i></div>`).join('')}</div>`
}
function effect(c:Ctx,e:Effect,now:number,elapsed:number,numbers:boolean){
 drawCombatText(c,e as Effect&{start:number;life:number},now,numbers)
}
function drawFog(c:Ctx,fogCanvas:HTMLCanvasElement,fogCtx:Ctx,dpr:number,m:Match,player:Match['units'][0],left:number,top:number){
 fogCtx.setTransform(dpr,0,0,dpr,0,0);fogCtx.clearRect(0,0,W,H)
 fogCtx.globalCompositeOperation='source-over';fogCtx.fillStyle='#07182ad9';fogCtx.fillRect(0,0,W,H)
 fogCtx.globalCompositeOperation='destination-out'
 const reveal=(x:number,y:number,r:number)=>{const px=x-left,py=y-top;const g=fogCtx.createRadialGradient(px,py,Math.max(20,r*.42),px,py,r);g.addColorStop(0,'#fff');g.addColorStop(.68,'#fff');g.addColorStop(.9,'#dfffffbb');g.addColorStop(1,'#fff0');fogCtx.fillStyle=g;fogCtx.beginPath();fogCtx.arc(px,py,r,0,Math.PI*2);fogCtx.fill()}
 for(const u of m.units)if(u.team===player.team&&u.hp>0)reveal(u.x,u.y,u.kind==='tower'?520:u.kind==='hero'?390:250)
 for(const w of m.wards)if(w.team===player.team&&w.expires>m.time)reveal(w.x,w.y,w.radius)
 fogCtx.globalCompositeOperation='source-over';c.drawImage(fogCanvas,left,top,W,H)
}
function drawBrush(c:Ctx,b:{x:number;y:number;w:number;h:number},time:number){
 c.save();c.translate(b.x,b.y);c.globalAlpha=.35;c.fillStyle='#102d31';c.beginPath();c.ellipse(0,10,b.w*.56,b.h*.36,0,0,Math.PI*2);c.fill();c.globalAlpha=.98
 const palette=['#145b4b','#1f7c53','#3d9b59','#70b95e','#b6dd6a','#e6f19a'];
 for(let i=0;i<24;i++){const x=(i/23-.5)*b.w*.98,y=Math.sin(i*2.3)*b.h*.16+Math.cos(i*1.4)*4,lean=Math.sin(time*.002+i*.7)*8,h=b.h*.28+(i%5)*4;const tipX=x+lean*1.5,tipY=y-h-(i%4)*4;c.strokeStyle=palette[i%palette.length];c.lineWidth=4+(i%4);c.beginPath();c.moveTo(x,y+17);c.quadraticCurveTo(x+lean,y-h*.45,tipX,tipY);c.stroke();c.fillStyle=palette[(i+2)%palette.length];c.beginPath();c.ellipse(tipX,tipY,9+(i%3)*2,13+(i%4)*2,lean*.035,0,Math.PI*2);c.fill();if(i%3===0){c.fillStyle='#d9f68b99';c.beginPath();c.ellipse(tipX-3,tipY-4,3,6,0,0,Math.PI*2);c.fill()}}
 c.globalAlpha=.28;c.fillStyle='#d9f68b';c.beginPath();c.ellipse(-b.w*.24,-b.h*.12,b.w*.14,b.h*.08,-.2,0,Math.PI*2);c.ellipse(b.w*.18,-b.h*.24,b.w*.12,b.h*.07,.15,0,Math.PI*2);c.fill()
 c.restore()
}
export class BattleView{
 root:HTMLElement;canvas:HTMLCanvasElement;ctx:Ctx;terrain:HTMLCanvasElement;fogCanvas:HTMLCanvasElement;fogCtx:Ctx
 m:Match;profile:Profile;input:Input={mx:0,my:0};cursor?:{x:number;y:number};effects:(Effect&{start:number;life:number})[]=[];last=0;accum=0;running=true;frame=0
 onEnd:(m:Match)=>void;onPause:()=>void;onSave:(m:Match)=>void;motion=true;aiming:number=-1;stick?:{x:number;y:number};savedSecond=-1;audio?:AudioContext;private dpr=1;private vfx=new VFXRenderer()
 private rafPending=false;private destroyed=false;private drag?:{slot:number;x:number;y:number;moved:boolean};private suppressClick=false;private tabOpen=false;private miniDragging=false
 constructor(root:HTMLElement,m:Match,p:Profile,onEnd:(m:Match)=>void,onPause:()=>void,onSave:(m:Match)=>void=()=>{}){
  this.root=root;this.m=m;this.profile=p;this.motion=p.settings.motion;this.onEnd=onEnd;this.onPause=onPause;this.onSave=onSave
  ensureMatch(m);root.innerHTML=this.template();this.canvas=root.querySelector('canvas')!;this.ctx=this.canvas.getContext('2d')!;this.dpr=Math.min(2,window.devicePixelRatio||1);this.terrain=makeTerrain(m.map,this.dpr);this.fogCanvas=document.createElement('canvas');this.fogCtx=this.fogCanvas.getContext('2d')!;this.vfx.setMotion(this.motion)
  this.resize();window.addEventListener('resize',this.resize);this.bind();this.last=performance.now();this.schedule()
 }
 template(){const a=arenas[this.m.map]
  return `<section id="battle" class="battle"><canvas aria-label="星岛战场"></canvas><div class="battletop"><div class="mapname">${a.name}<small>${a.mode}</small></div>${scoreTop(this.m)}${mini(this.m)}${this.battlePause()}<div class="event" aria-live="polite"></div></div><div class="lefttip"><span><b>WASD</b><small>移动</small></span><span><b>Q E R</b><small>技能</small></span><span><b>D F</b><small>召唤</small></span><span><b>B / P / Tab</b><small>回城·商店·战绩</small></span></div><div class="bottomhud">${heroPanel(this.m)}${skillButtons(this.m)}<button class="goldpanel" data-shop-open="1">${this.m.gold}g<br><small>装备</small></button></div><div class="joystick" aria-label="移动摇杆"><i></i></div>${this.profile.settings.guide?'<div class="hints"><span>右键移动 / 右键目标普攻</span><span>草丛可隐身，Space 回中</span></div>':''}<div class="revive-overlay" hidden aria-live="polite"></div>${shopPanel(this.m)}${tabPanel(this.m)}</section>`
 }
 battlePause(){return '<button class="pausebattle" data-battle="pause" aria-label="暂停">'+icon('pause')+'</button>'}
 resize=()=>{const dpr=Math.min(2,window.devicePixelRatio||1),r=this.canvas.getBoundingClientRect();if(Math.abs(dpr-this.dpr)>.01){this.dpr=dpr;this.terrain=makeTerrain(this.m.map,dpr)}this.canvas.width=Math.max(1,Math.round(r.width*dpr));this.canvas.height=Math.max(1,Math.round(r.height*dpr));this.ctx.setTransform(dpr,0,0,dpr,0,0);this.fogCanvas.width=Math.ceil(W*dpr);this.fogCanvas.height=Math.ceil(H*dpr);this.fogCtx.setTransform(dpr,0,0,dpr,0,0)}
 bind(){
  this.bindSkills();this.root.querySelector<HTMLElement>('[data-battle="pause"]')!.addEventListener('click',this.onPause);this.bindMiniMap()
  this.root.addEventListener('click',this.uiClick)
  const stick=this.root.querySelector('.joystick') as HTMLElement,knob=stick.querySelector('i') as HTMLElement
  const move=(ev:PointerEvent)=>{const r=stick.getBoundingClientRect(),x=ev.clientX-(r.left+r.width/2),y=ev.clientY-(r.top+r.height/2),l=Math.hypot(x,y),k=Math.min(1,84/l||0);knob.style.transform=`translate(${x*k}px,${y*k}px)`;this.input.mx=x*k;this.input.my=y*k}
  const stop=()=>{knob.style.transform='';this.input.mx=this.input.my=0};stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);move(e)});stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))move(e)});stick.addEventListener('pointerup',stop);stick.addEventListener('pointercancel',stop);stick.addEventListener('pointerleave',stop)
  this.canvas.addEventListener('contextmenu',this.contextMenu);this.canvas.addEventListener('pointerdown',e=>this.pointer(e));this.canvas.addEventListener('pointermove',e=>{if(this.aiming>=0)this.pointer(e,true)});this.canvas.addEventListener('pointerup',e=>{if(this.aiming>=0){this.cast(this.aiming,this.point(e));this.aiming=-1}})
  window.addEventListener('keydown',this.key);window.addEventListener('keyup',this.keyup);window.addEventListener('pointermove',this.dragMove);window.addEventListener('pointerup',this.dragUp)
 }
 bindMiniMap(){const miniMap=this.root.querySelector<HTMLElement>('.minimap');if(!miniMap||miniMap.dataset.bound)return;miniMap.dataset.bound='1';miniMap.addEventListener('pointerdown',this.minimapPointer);miniMap.addEventListener('pointermove',this.minimapPointer);miniMap.addEventListener('pointerup',this.minimapPointer);miniMap.addEventListener('pointercancel',this.minimapPointer)}
 bindSkills(){this.root.querySelectorAll<HTMLElement>('[data-cast]').forEach(b=>{if(b.dataset.bound)return;b.dataset.bound='1';b.addEventListener('click',()=>{if(this.suppressClick){this.suppressClick=false;return}this.cast(Number(b.dataset.cast))});b.addEventListener('pointerdown',e=>{const ev=e as PointerEvent;if(ev.button!==0&&ev.pointerType==='mouse')return;this.drag={slot:Number(b.dataset.cast),x:ev.clientX,y:ev.clientY,moved:false};ev.preventDefault()})});this.root.querySelectorAll<HTMLElement>('[data-summoner]').forEach(b=>{if(b.dataset.bound)return;b.dataset.bound='1';b.addEventListener('click',()=>this.castSummoner(Number(b.dataset.summoner)))});const recall=this.root.querySelector<HTMLElement>('[data-recall]');if(recall&&!recall.dataset.bound){recall.dataset.bound='1';recall.addEventListener('click',()=>this.startRecall())}}
 dragMove=(e:PointerEvent)=>{if(this.drag&&Math.hypot(e.clientX-this.drag.x,e.clientY-this.drag.y)>10)this.drag.moved=true}
 dragUp=(e:PointerEvent)=>{if(!this.drag)return;const drag=this.drag;this.drag=undefined;if(!drag.moved)return;this.suppressClick=true;const r=this.canvas.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)this.cast(drag.slot,this.point(e));e.preventDefault()}
 uiClick=(e:MouseEvent)=>{const el=e.target as HTMLElement;if(el.closest('[data-shop-open]'))this.toggleShop(true);else if(el.closest('[data-shop-close]'))this.toggleShop(false);else if(el.closest('[data-upgrade]')){this.input.upgrade=Number(el.closest<HTMLElement>('[data-upgrade]')!.dataset.upgrade);this.hideHints()}else if(el.closest('[data-ward]'))this.castWard();else {const buy=el.closest<HTMLElement>('[data-shop-buy]'),sell=el.closest<HTMLElement>('[data-shop-sell]');if(buy){buyItem(this.m,Number(buy.dataset.shopBuy));this.refreshPanels()}else if(sell){sellItem(this.m,Number(sell.dataset.shopSell));this.refreshPanels()}}if(el.closest('.scoreboardtop'))this.toggleTab()}
 minimapPointer=(e:PointerEvent)=>{const el=e.currentTarget as HTMLElement;if(e.type==='pointerdown'){this.miniDragging=true;el.setPointerCapture(e.pointerId)}if(e.type==='pointerup'||e.type==='pointercancel'){this.miniDragging=false;return}if(e.type==='pointermove'&&!this.miniDragging)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*WORLD_W,y=(e.clientY-r.top)/r.height*WORLD_H;this.m.camera={x:clamp(x,W/2,WORLD_W-W/2),y:clamp(y,H/2,WORLD_H-H/2)}}
 contextMenu=(e:MouseEvent)=>e.preventDefault()
 key=(e:KeyboardEvent)=>{if(['INPUT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName))return;const k=e.key.toLowerCase();if(k==='tab'){e.preventDefault();this.toggleTab();return}if(k==='escape'){this.onPause();return}if(k==='p'){e.preventDefault();this.toggleShop(true);return}if(k==='b'){e.preventDefault();this.startRecall();return}if(k===' '){e.preventDefault();const u=this.m.units[0];this.m.camera={x:clamp(u.x,W/2,WORLD_W-W/2),y:clamp(u.y,H/2,WORLD_H-H/2)};return}if(k==='d'||k==='f'){e.preventDefault();this.castSummoner(k==='d'?0:1);return}if(k==='4'){e.preventDefault();this.castWard();return}if(k==='1'||k==='2'||k==='3'){e.preventDefault();this.input.upgrade=Number(k)-1;this.hideHints();return}if(k==='a'){e.preventDefault();this.input.attackMove=true;return}const slot={'q':0,'e':1,'r':2}[k];if(slot!==undefined){e.preventDefault();if(e.shiftKey)this.input.upgrade=slot;else this.cast(slot);return}const dirs:{[key:string]:[number,number]}={w:[0,-1],s:[0,1],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};if(dirs[k]){this.input.mx=dirs[k][0];this.input.my=dirs[k][1];this.hideHints()}}
 keyup=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(['w','s','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){this.input.mx=0;this.input.my=0}if(k==='a')this.input.attackMove=false}
 point(e:PointerEvent){const r=this.canvas.getBoundingClientRect(),left=clamp(this.m.camera.x-W/2,0,WORLD_W-W),top=clamp(this.m.camera.y-H/2,0,WORLD_H-H);return {x:left+(e.clientX-r.left)/r.width*W,y:top+(e.clientY-r.top)/r.height*H}}
 pointer(e:PointerEvent,aim=false){const p=this.point(e);this.cursor=p;if(aim){this.input.cast={slot:this.aiming,aim:p};return}const target=this.m.units.find(v=>v.hp>0&&v.team===1&&visibleTo(this.m,this.m.units[0],v)&&dist(v,p)<Math.max(28,v.radius+28));if(target&&(e.button===2||this.input.attackMove)){this.input.locked=target.id;this.input.destination=undefined}else if(e.button===2||this.input.attackMove){this.input.destination=p;this.input.locked=undefined}else if(target)this.input.locked=target.id;else this.input.destination=p;this.input.attackMove=false;this.hideHints();this.effects.push({...p,kind:'ring',color:'#dffbff',r:18,start:performance.now(),life:.42})}
 hideHints(){const hints=this.root.querySelector<HTMLElement>('.hints');if(hints)hints.classList.add('dismissed')}
  castWard(){const u=this.m.units[0];if(!u||u.hp<=0||this.m.wardCharges[0]<=0)return;this.input.ward=this.cursor??{x:u.x+u.facing*180,y:u.y};this.hideHints()}
  castSummoner(slot:number,aim?:{x:number,y:number}){if(this.m.units[0].summoner[slot]>0)return;this.input.summoner={slot,aim};this.hideHints()}
 startRecall(){if(!this.m.units[0].recall)this.input.recall=true}
 cast(slot:number,aim?:{x:number,y:number}){const u=this.m.units[0];if(u.skills[slot]>0)return;this.hideHints();if(this.profile.settings.sfx){this.audio??=new AudioContext();const osc=this.audio.createOscillator(),gain=this.audio.createGain();osc.type='triangle';osc.frequency.value=[420,640,880][slot];gain.gain.setValueAtTime(.035,this.audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,this.audio.currentTime+.16);osc.connect(gain).connect(this.audio.destination);osc.start();osc.stop(this.audio.currentTime+.18)}this.input.cast={slot,aim};this.aiming=aim? -1:slot}
 toggleShop(open:boolean){const el=this.root.querySelector<HTMLElement>('.battle-shop');if(el)el.hidden=!open}
 toggleTab(){this.tabOpen=!this.tabOpen;const el=this.root.querySelector<HTMLElement>('.tabboard');if(el)el.hidden=!this.tabOpen}
 private updateScoreboard(){const top=this.root.querySelector<HTMLElement>('.scoreboardtop');if(!top)return;top.querySelector<HTMLElement>('[data-score-kills="0"]')!.textContent=String(teamKills(this.m,0));top.querySelector<HTMLElement>('[data-score-towers="0"]')!.textContent=String(teamTowers(this.m,0));top.querySelector<HTMLElement>('[data-score-kills="1"]')!.textContent=String(teamKills(this.m,1));top.querySelector<HTMLElement>('[data-score-towers="1"]')!.textContent=String(teamTowers(this.m,1));top.querySelector<HTMLElement>('.scoretime')!.textContent=fmtTime(this.m.time)}
 private updateHeroPanel(rebuild=false){
  const old=this.root.querySelector<HTMLElement>('.hero-hud');if(rebuild&&old){old.outerHTML=heroPanel(this.m);return}
  if(!old)return;const u=this.m.units[0],xpNext=u.level>=15?1:u.level*42+33
  old.querySelector<HTMLElement>('[data-hud-level]')!.textContent='Lv.'+u.level;old.querySelector<HTMLElement>('[data-hud-kda]')!.textContent=`${u.kills} / ${u.deaths} / ${u.assists}`
  old.querySelector<HTMLElement>('[data-hud-hp]')!.style.width=Math.max(0,u.hp/u.max*100)+'%';old.querySelector<HTMLElement>('[data-hud-mana]')!.style.width=Math.min(100,u.level>=15?100:u.xp/xpNext*100)+'%'
  old.querySelector<HTMLElement>('[data-hud-attack]')!.textContent='⚔ '+Math.round(u.attack);old.querySelector<HTMLElement>('[data-hud-speed]')!.textContent='♢ '+Math.round(u.interval?1/u.interval*100:0)+'%';old.querySelector<HTMLElement>('[data-hud-armor]')!.textContent='🛡 '+Math.round(u.armor);old.querySelector<HTMLElement>('[data-hud-move]')!.textContent='➜ '+Math.round(u.speed)
 }
 private updateSkillBar(){
  const u=this.m.units[0],h=heroes[this.m.hero]
  h.skills.forEach((s,i)=>{const b=this.root.querySelector<HTMLElement>(`[data-cast="${i}"]`);if(!b)return;const cd=u.skills[i],ready=cd<=0,max=i===2?3:5,rank=u.skillRanks?.[i]??0;b.classList.toggle('ready',ready);b.classList.toggle('cooldown',!ready);b.toggleAttribute('disabled',!ready);b.style.setProperty('--cooldown',String(Math.min(1,Math.max(0,cd/s[1]))));b.querySelector<HTMLElement>('b')!.textContent=`${skillKeys[i]} ${rank}/${max}`;const timer=b.querySelector<HTMLElement>('[data-cd]')!,name=b.querySelector<HTMLElement>('[data-skill-name]')!;timer.hidden=ready;timer.textContent=String(Math.ceil(cd));name.hidden=!ready;const slot=b.parentElement!;const plus=slot.querySelector<HTMLElement>('.skillplus');if(u.skillPoints>0&&rank<max&&!plus)slot.insertAdjacentHTML('beforeend',`<button type="button" class="skillplus" data-upgrade="${i}" aria-label="升级${skillKeys[i]}">+</button>`);else if((u.skillPoints<=0||rank>=max)&&plus)plus.remove()})
  this.root.querySelectorAll<HTMLElement>('[data-summoner]').forEach((b,i)=>{const cd=u.summoner[i],ready=cd<=0;b.classList.toggle('ready',ready);const timer=b.querySelector<HTMLElement>('[data-cd]')!,name=b.querySelector<HTMLElement>('[data-skill-name]')!;timer.hidden=ready;timer.textContent=String(Math.ceil(cd));name.hidden=!ready})
  const ward=this.root.querySelector<HTMLElement>('[data-ward]');if(ward){const ready=u.hp>0&&this.m.wardCharges[0]>0;ward.classList.toggle('ready',ready);ward.querySelector<HTMLElement>('[data-skill-name]')!.textContent=`${this.m.wardCharges[0]}/2 · 45s`}
  const recall=this.root.querySelector<HTMLElement>('[data-recall]');if(recall){const timer=recall.querySelector<HTMLElement>('[data-cd]')!,name=recall.querySelector<HTMLElement>('[data-skill-name]')!;timer.hidden=u.recall<=0;timer.textContent=u.recall.toFixed(1);name.hidden=u.recall>0}
 }
 private updateMinimap(){if(++this.frame%12!==0)return;const old=this.root.querySelector<HTMLElement>('.minimap');if(!old)return;old.outerHTML=mini(this.m);this.bindMiniMap()}
 refreshPanels(){const old=this.root.querySelector('.battle-shop');if(old){const hidden=(old as HTMLElement).hidden;old.outerHTML=shopPanel(this.m);(this.root.querySelector('.battle-shop') as HTMLElement).hidden=hidden}this.updateHeroPanel(true);this.updateSkillBar()}
 applySettings(){this.motion=this.profile.settings.motion;this.vfx.setMotion(this.motion);const existing=this.root.querySelector('.hints');if(this.profile.settings.guide&&!existing)this.root.querySelector('.joystick')?.insertAdjacentHTML('afterend','<div class="hints"><span>右键移动 / 右键目标普攻</span><span>草丛可隐身，Space 回中</span></div>');if(!this.profile.settings.guide)existing?.remove()}
 schedule(){if(this.destroyed||this.rafPending)return;this.rafPending=true;requestAnimationFrame(this.loop)}
 resume(){if(this.destroyed||this.running)return;this.last=performance.now();this.accum=0;this.running=true;this.schedule()}
 emit=(e:Effect)=>{const start=performance.now(),life=e.kind==='alert'?2:e.kind==='death'?1.1:e.kind==='skill'&&e.big?1:e.kind==='gold'?1:.55;this.effects.push({...e,start,life});if(e.kind==='alert'){const el=this.root.querySelector('.event')!;const enemy=this.m.units.find(u=>u.team===1&&u.kind==='hero')??this.m.units.find(u=>u.team===1);el.innerHTML=`<span class="event-avatar"><img src="${dolls[this.m.hero]}" alt=""></span><span>${e.text??''}</span>${enemy?`<span class="event-avatar red"><img src="${dolls[enemy.hero]??dolls[0]}" alt=""></span>`:''}`;el.classList.remove('show');void (el as HTMLElement).offsetWidth;el.classList.add('show')}}
 loop=(now:number)=>{this.rafPending=false;if(this.destroyed)return;const dt=Math.min(.08,(now-this.last)/1000);this.last=now;if(this.running){this.accum+=dt;let safety=0;while(this.accum>=STEP&&safety++<5&&this.m.winner===-1){step(this.m,this.input,this.emit,false);this.accum-=STEP}const u=this.m.units[0];if(u&&u.hp>0){this.m.camera.x+=(u.x-this.m.camera.x)*Math.min(1,dt*5);this.m.camera.y+=(u.y-this.m.camera.y)*Math.min(1,dt*5)}this.render(now);const second=Math.floor(this.m.time);if(second>0&&second%5===0&&second!==this.savedSecond){this.savedSecond=second;this.onSave(this.m)}if(this.m.winner!==-1){this.running=false;setTimeout(()=>this.onEnd(this.m),700)}}else this.render(now);if(this.running||this.effects.length)this.schedule()}
 render(now:number){const c=this.ctx,r=this.canvas.getBoundingClientRect(),sx=Math.max(.01,r.width/W),sy=Math.max(.01,r.height/H),left=clamp(this.m.camera.x-W/2,0,WORLD_W-W),top=clamp(this.m.camera.y-H/2,0,WORLD_H-H),player=this.m.units[0];c.save();c.clearRect(0,0,r.width,r.height);c.scale(sx,sy);c.save();c.translate(-left,-top);c.drawImage(this.terrain,0,0,WORLD_W,WORLD_H)
  for(let y=40;y<WORLD_H;y+=52){const x=1200+Math.sin(now*.001+y*.018)*56;c.globalAlpha=.42;line(c,x-32,y,x+35,y+Math.sin(now*.004+y)*5,'#b9fff2',2)}c.globalAlpha=1
  for(const b of this.m.brushes)drawBrush(c,b,now)
  if(player)drawFog(c,this.fogCanvas,this.fogCtx,this.dpr,this.m,player,left,top)
  for(const w of this.m.wards)if(w.expires>this.m.time){c.globalAlpha=.18;circle(c,w.x,w.y,w.radius,'#ffe86d');c.globalAlpha=.9;circle(c,w.x,w.y,14,'#ffe66e','#fff8bd',2);line(c,w.x,w.y-14,w.x,w.y-42,'#d7a84a',3);star(c,w.x,w.y-44,12,'#fff2a4','#6b442a');label(c,Math.ceil(w.expires-this.m.time)+'s',w.x,w.y+27,11,'#ffe98b')}c.globalAlpha=1
  for(const f of this.m.fruit){circle(c,f.x,f.y,22,'#8dff9c','#faffde',3);star(c,f.x,f.y,15,'#51dc86');label(c,'+',f.x,f.y,14,'#174f45')}
  for(const a of this.m.altars)if(a.active){c.globalAlpha=.35+Math.sin(now/320)*.12;circle(c,a.x,a.y,84,'#ffec6b38','#ffdc4c',3);circle(c,a.x,a.y,62,'transparent','#fff4a7',2);c.globalAlpha=1;if(a.owner>=0)label(c,Math.round(a.progress*100)+'%',a.x,a.y+104,16,a.owner?'#ff8992':'#83f8ff')}
  for(const z of this.m.zones){const u=findUnit(this.m,z.source);if(!u)continue;c.globalAlpha=.18;circle(c,z.x,z.y,z.radius,u.team===2?'#ff6740':'#7a5cff');c.globalAlpha=1}
  for(const tower of this.m.units.filter(u=>u.kind==='tower')){drawTurretRange(c,tower,tower.focus===1&&tower.team===1);if(tower.focus===1&&tower.team===1&&player)line(c,tower.x,tower.y,player.x,player.y,'#ff4255',5)}
  const visible=(u:Match['units'][0])=>!player||u.team===player.team||visionVisible(this.m,player,u)
  const sorted=[...this.m.units].sort((a,b)=>{const ad=!a.hp&&structure(a),bd=!b.hp&&structure(b);if(ad!==bd)return ad?-1:1;return (a.y+a.radius)-(b.y+b.radius)});for(const u of sorted)drawUnit(c,u,this.m.time,this.motion,this.input.locked===u.id,visible(u))
  if(this.aiming>=0&&player){const p=this.input.cast?.aim??{x:player.x+player.facing*160,y:player.y};c.globalAlpha=.7;c.setLineDash([8,6]);line(c,player.x,player.y,p.x,p.y,'#fff5a1',4);c.setLineDash([]);c.beginPath();c.arc(p.x,p.y,this.aiming===2?105:38,0,Math.PI*2);c.strokeStyle='#fff5a1';c.lineWidth=3;c.stroke();c.globalAlpha=1}
  const live=this.effects.filter(e=>now-e.start<e.life);this.vfx.draw(c,now,live,this.m.shots,this.m.zones,this.m.units);for(const e of live)effect(c,e,now,now-e.start,this.profile.settings.numbers);c.restore();c.restore()
  this.updateScoreboard();this.updateHeroPanel();this.updateSkillBar();const gold=this.root.querySelector('.goldpanel');if(gold)gold.innerHTML=this.m.gold+'g<br><small>装备</small>';this.updateMinimap()
  const revive=this.root.querySelector<HTMLElement>('.revive-overlay');if(revive&&player){if(player.dead>0){revive.hidden=false;revive.textContent=`复活中 ${Math.ceil(player.dead)}s · 可拖动小地图观察战局`;this.root.classList.add('is-dead')}else{revive.hidden=true;this.root.classList.remove('is-dead')}}this.effects=this.effects.filter(e=>now-e.start<e.life)
 }
 destroy(){this.destroyed=true;window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.key);window.removeEventListener('keyup',this.keyup);window.removeEventListener('pointermove',this.dragMove);window.removeEventListener('pointerup',this.dragUp);this.canvas.removeEventListener('contextmenu',this.contextMenu);this.audio?.close();this.effects=[];this.running=false}
}

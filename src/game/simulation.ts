import {WORLD_MID,STEP} from './data'
import {type Unit,type Match,type Input,type Emit,type Point,canHit,closest,clamp,direction,dist,confine,findUnit,home,sign,structure,other,pos,towards,vector,insideBrush,ensureMatch,blocked} from './state'
import {spawn,objectives} from './rules'
import {heal,attack,castSkill,castSummoner,updateProjectiles} from './combat'

function move(m:Match,u:Unit,target:Point,dt:number){
 const speed=u.speed*(u.haste>0?1.43:u.slow>0?.57:1)
 const d=direction(u,target)
 u.vx=d.x*speed;u.vy=d.y*speed
 const distance=Math.min(dt*speed,dist(u,target)),next=towards(u,d,distance)
 if(!blocked(m,next,u.radius))Object.assign(u,next)
 else {
  const xOnly={x:next.x,y:u.y},yOnly={x:u.x,y:next.y}
  if(!blocked(m,xOnly,u.radius))Object.assign(u,xOnly)
  else if(!blocked(m,yOnly,u.radius))Object.assign(u,yOnly)
  else {const side={x:-d.y,y:d.x},detour=towards(u,side,distance);if(!blocked(m,detour,u.radius))Object.assign(u,detour)}
 }
 if(Math.abs(d.x)>.1)u.facing=Math.sign(d.x)
 confine(u)
}
function aiGoal(m:Match,u:Unit):Point|undefined{
 if(m.map===1){
  const a=m.altars[u.role===1?0:1]
  if(u.role!==0&&(a.owner!==u.team||a.contested||m.units.some(v=>v.team!==u.team&&v.kind==='hero'&&v.hp>0&&dist(v,a)<170)))return a
 }else if(u.role===1||u.role===2&&m.map===2){
  return m.map===2?m.units.find(v=>v.kind==='boss'&&v.hp>0):m.altars.find(a=>a.active)
 }
}
function bot(m:Match,u:Unit,dt:number,emit:Emit){
 const base={x:home(u.team),y:WORLD_MID},front={x:home(other(u.team)),y:WORLD_MID+(u.role-1)*32}
 const retreat=u.hp<u.max*.22||u.retreat&&u.hp<u.max*.78
 u.retreat=retreat
 const goal=aiGoal(m,u)
 const near=closest(m,u,v=>canHit(m,u,v)&&!structure(v),260)
 const target=near??closest(m,u,v=>canHit(m,u,v),320)
 if(target){
  const d=dist(u,target)
  const danger=near&&dist(u,near)<124
  if(u.hero===2?(u.hp<u.max*.78||m.units.some(v=>v.team===u.team&&v.kind==='hero'&&v.hp>0&&v.hp<v.max*.6&&dist(u,v)<196)):danger&&u.hp<u.max*.9)castSkill(m,u,1,emit,undefined,target)
  if(!retreat&&u.swing<=0&&d<[151,300,269][u.hero]){
   if((target.kind==='hero'||target.kind==='boss')&&u.skills[2]<=0)castSkill(m,u,2,emit,undefined,target)
   else if(!structure(target))castSkill(m,u,0,emit,undefined,target)
  }
 }
 if(retreat){if(dist(u,base)>58)move(m,u,base,dt);return}
 const quake=m.zones.find(z=>z.kind==='quake'&&dist(u,z)<z.radius)
 if(quake&&u.role===2){move(m,u,towards(u,direction(quake,u),160),dt);return}
 if(goal&&dist(u,goal)>62){move(m,u,goal,dt);return}
 if(goal&&m.map!==2)return
 const tower=closest(m,u,v=>structure(v)&&v.team!==u.team,265)
 const covered=tower&&m.units.some(v=>v.hp>0&&v.team===u.team&&v.kind!=='hero'&&!structure(v)&&dist(tower,v)<245)
 if(tower&&!covered&&m.time<165){
  move(m,u,{x:tower.x-sign(u.team)*324,y:WORLD_MID+(u.role-1)*38},dt);return
 }
 if(target){
  if(dist(u,target)>u.range+target.radius-9)move(m,u,target,dt)
  else if(u.hero!==0&&target.kind==='hero'&&dist(u,target)<90)move(m,u,base,dt)
 }else move(m,u,front,dt)
}
function select(m:Match,u:Unit,locked?:number){
 const priority=(id:number)=>{
  const v=findUnit(m,id)
  return v&&canHit(m,u,v)&&dist(v,u)<=u.range+v.radius?v:undefined
 }
 if(locked){const v=priority(locked);if(v)return v}
 const inRange=(v:Unit)=>canHit(m,u,v)
 if(structure(u)){
  const focused=priority(u.focus)
  if(focused)return focused
  // Towers prefer minions. A champion that damaged a champion under the tower
  // has an explicit focus and is selected before the normal minion priority.
  const v=closest(m,u,v=>inRange(v)&&v.kind!=='hero'&&!structure(v),u.range)??closest(m,u,inRange,u.range)
  u.focus=v?.id??0
  return v
 }
 if(u.kind==='hero'){
  const hero=closest(m,u,v=>v.kind==='hero'&&inRange(v),u.range)
  if(hero)return hero
 }
 return closest(m,u,inRange,u.range)
}
function tickUnit(m:Match,u:Unit,dt:number,emit:Emit){
 if(u.hp<=0){
  if(u.kind==='hero'&&(u.dead-=dt)<=0){
   u.x=home(u.team);u.y=WORLD_MID;u.hp=u.max;u.dead=0;u.facing=sign(u.team)
   u.ward=u.id===1&&m.talent===2?18:2;u.shield=u.max*.25;u.tag=0
   u.stun=0;u.slow=0;u.retreat=false;u.skills[0]=0;u.skills[1]=0
   emit({...pos(u),kind:'spawn',color:'#91ffdc',r:68})
  }
  return false
 }
 u.sinceHit+=dt;u.vx=0;u.vy=0
 for(const k of ['tag','swing','hurt','ward','slow','haste','stun','cd'] as const)u[k]=Math.max(0,u[k]-dt)
 for(let i=0;i<2;i++)u.summoner[i]=Math.max(0,u.summoner[i]-dt)
 if(!u.ward)u.shield=0
 if(u.kind==='hero'){
  for(let i=0;i<3;i++)u.skills[i]=Math.max(0,u.skills[i]-dt)
  if(dist(u,{x:home(u.team),y:WORLD_MID})<106)heal(u,u.max*.18*dt)
  else if(u.sinceHit>4)heal(u,u.max*dt*(u.id===1&&m.talent===0?.03:.009))
 }
 return !u.stun
}
function drive(m:Match,u:Unit,input:Input,dt:number,emit:Emit){
 const start=pos(u)
 const lock=input.locked?findUnit(m,input.locked):undefined
 if(input.upgrade!==undefined){
  const slot=input.upgrade,max=slot===2?3:5
  if(u.skillPoints>0&&slot>=0&&slot<3&&u.skillRanks[slot]<max){u.skillRanks[slot]++;u.skillPoints--;emit({...pos(u),kind:'level',r:42,color:'#ffe36e',text:`${['Q','E','R'][slot]} 技能升级`})}
  input.upgrade=undefined
 }
 if(input.ward){
  const point=input.ward
  if((m.wardCharges[0]??0)>0&&!blocked(m,point,12)){
   m.wards.push({id:++m.serial,team:0,x:point.x,y:point.y,expires:m.time+45,radius:300})
   m.wardCharges[0]--;emit({...point,kind:'spawn',color:'#ffe46e',r:36,text:'侦查守卫'})
  }
  input.ward=undefined
 }
 if(input.summoner){castSummoner(m,u,input.summoner.slot,emit,input.summoner.aim);input.summoner=undefined}
 if(input.recall&&!u.recall){u.recall=3;input.destination=undefined;input.mx=0;input.my=0;emit({...pos(u),kind:'recall',color:'#8cdcff',r:52,text:'回城'})}
 const moving=!!(input.mx||input.my||input.destination)
 if(u.recall>0){
  if(moving||u.hurt>0)u.recall=0
  else {u.recall=Math.max(0,u.recall-dt);if(u.recall===0){u.x=home(u.team);u.y=WORLD_MID;u.hp=u.max;u.shield=0;u.sinceHit=0;emit({...pos(u),kind:'recall',color:'#8cdcff',r:78,text:'回城完成',big:true})}}
 }
 if(input.mx||input.my){
  input.destination=undefined;u.recall=0;move(m,u,towards(u,vector(input.mx,input.my),100),dt)
 }else if(input.destination){
  if(dist(input.destination,u)<6)input.destination=undefined
  else {u.recall=0;move(m,u,input.destination,dt)}
 }
 m.walked+=dist(start,u)
 if(input.cast)castSkill(m,u,input.cast.slot,emit,input.cast.aim,lock)
 if(lock&&!canHit(m,u,lock))input.locked=undefined
 input.recall=undefined
}
function updateBrushes(m:Match){
 for(const u of m.units){
  if(u.hp<=0||u.kind==='tower'||u.kind==='core'){u.hidden=false;u.brushId=0;continue}
  const brush=m.brushes.find(b=>insideBrush(u,b))
  u.brushId=brush?.id??0
  u.hidden=!!brush && u.kind==='hero'
 }
}
function separate(m:Match){
 for(const u of m.units){
  if(!u.speed||u.hp<=0)continue
  for(const v of m.units){
   if(v===u||v.hp<=0||structure(v)||Math.abs(u.x-v.x)>80)continue
   const n=(u.radius+v.radius)*.84-dist(u,v)
   if(n<=0)continue
   const d=direction(v,u)
   u.x+=(d.x||.02)*n*.31;u.y+=(d.y||.03)*n*.31
  }
  confine(u)
 }
}
export function step(m:Match,input:Input,emit:Emit=()=>{},auto=false) {
 ensureMatch(m);updateBrushes(m)
 if(m.winner!==-1)return
 m.time+=STEP;spawn(m,emit)
 for(let t=0;t<2;t++)m.buff[t]=clamp(m.buff[t]-STEP,0,45)
 for(let i=m.wards.length-1;i>=0;i--)if(m.wards[i].expires<=m.time){const ward=m.wards[i];m.wards.splice(i,1);m.wardCharges[ward.team]=Math.min(2,(m.wardCharges[ward.team]??0)+1)}
 for(const u of m.units){
  if(!tickUnit(m,u,STEP,emit))continue
  if(u.kind==='hero'){
   if(u.id===1&&!auto)drive(m,u,input,STEP,emit)
   else bot(m,u,STEP,emit)
  }else if(u.kind==='boss'){
   if(u.cd<=0){
    const v=closest(m,u,v=>v.kind==='hero',225)
    if(v){
     m.zones.push({...pos(v),source:u.id,kind:'quake',radius:105,wait:1.02,period:0,remaining:1,damage:275})
     u.cd=3.1
    }
   }
   continue
  }else if(!structure(u)){
   const v=closest(m,u,v=>canHit(m,u,v)&&v.kind!=='boss',u.range+64)
   if(!v||dist(u,v)>u.range+v.radius-6)move(m,u,v??{x:home(other(u.team)),y:WORLD_MID},STEP)
  }
  if(u.cd<=0){
   const v=select(m,u,u.id===1?input.locked:undefined)
   if(v)attack(m,u,v,emit)
  }
 }
 input.cast=undefined
 separate(m);updateProjectiles(m,STEP,emit);objectives(m,STEP,emit)
 for(let i=m.units.length-1;i>=0;i--){
  const u=m.units[i]
  if(u.hp<=0&&u.kind!=='hero'&&!structure(u))m.units.splice(i,1)
 }
}

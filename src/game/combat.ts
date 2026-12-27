import {heroes,arenas} from './data'
import {itemStats} from './items'
import { type Match,type Unit,type Emit,type Point,type Zone,canHit,clamp,closest,color,confine,direction,dist,findUnit,other,pos,structure,towards } from './state'

export function heal(u:Unit,n:number,emit?:Emit) {
 if(u.hp<=0||u.hp>=u.max)return
 const amount=Math.min(n,u.max-u.hp)
 u.hp+=amount
 if(amount>=12)emit?.({...pos(u),kind:'heal',color:'#93ffaf',text:'+'+Math.ceil(amount)})
}
function award(u:Unit,xp:number,emit:Emit) {
 if(u.kind!=='hero'||u.level>=15)return
 u.xp+=xp
 while(u.level<15&&u.xp>=u.level*42+33) {
  u.xp-=u.level*42+33;u.level++;u.skillPoints++;u.max+=66;u.hp+=66;u.attack+=5
  emit({...pos(u),kind:'level',r:60,color:'#fff39b',text:'Lv.'+u.level,big:true})
 }
}
function death(m:Match,u:Unit,v:Unit,emit:Emit) {
 const t=u.team===2?other(v.team):u.team
 const player=m.units[0]
 const big=v.kind==='hero'||structure(v)||v.kind==='boss'
 v.hp=0;v.vx=v.vy=0
 emit({...pos(v),kind:'death',color:color(v.team),r:v.radius,big})
 for(const a of m.units){
  if(a.hp<=0||a.team!==t||a.kind!=='hero')continue
  if(dist(a,v)<380||v.kind==='tower'||v.kind==='boss'||a===player&&v.tag>0){
   award(a,big?60:20,emit)
   if(v.kind==='hero'&&a!==u)a.assists++
  }
 }
 let text=''
 if(v.kind==='hero'){
  v.deaths++;v.dead=clamp(6+m.time/32,6,12)
  if(u.kind==='hero')u.kills++
  if(m.map===2)m.scores[t]++
  text=v===player?'你已倒下':u===player?'击败 '+heroes[v.hero].name:(t===0?'我方':'敌方')+' 击败了 '+heroes[v.hero].name
  if(u===player){m.gold+=300;m.goldEarned+=300;u.cs++;emit({...pos(v),kind:'gold',color:'#ffe66e',r:42,text:'+300g',big:true})}
 } else if(v.kind==='tower'){
  text=(v.team===0?'我方':'敌方')+'外塔被摧毁，星核暴露'
 } else if(v.kind==='boss'){
  m.buff[t]=45;m.buffKind[t]=v.buffKind||'red';m.scores[t]+=4;m.nextEvent=m.time+24
  text=(t===0?'我方':'敌方')+' 拿下'+(v.buffKind==='blue'?'蓝':'红')+' Buff  +4'
  if(t===0&&v.tag>0)m.objectives++
  if(u===player){m.gold+=300;m.goldEarned+=300;u.cs++;emit({...pos(v),kind:'gold',color:'#ffe66e',r:42,text:'+300g',big:true})}
 } else if(v.kind==='core'){
  m.winner=t;m.reason='星核摧毁'
 } else if(u===player){
  const reward=21
  m.farm++;m.gold+=reward;m.goldEarned+=reward;u.cs++
  emit({...pos(v),kind:'gold',color:'#ffe66e',r:38,text:'+'+reward+'g',big:reward>=300})
 }
 if(text)emit({...pos(v),kind:'alert',color:color(t),text})
}
export function damage(m:Match,u:Unit,v:Unit,n:number,emit:Emit,critical=false) {
 if(!canHit(m,u,v)||m.winner!==-1)return
 let amount=n*(m.buff[u.team]>0?1.27:1)
 if(u.team===1&&u.kind==='hero')amount*=arenas[m.map].ai
 if(v.armor>0)amount*=100/(100+v.armor)
 if(u.team<2&&m.buffKind[u.team]==='red'&&v.kind==='hero'){v.slow=Math.max(v.slow,1.5);emit({...pos(v),kind:'hit',color:'#ff7b4f',r:18,text:'灼烧'})}
 if(structure(v)){
  const cover=m.units.some(a=>a.team===u.team&&a.hp>0&&a.kind!=='hero'&&!structure(a)&&dist(a,v)<260)
  amount*=cover?1:.3
  if(u.kind==='siege')amount*=1.6
 }
 if(structure(u)&&v.kind==='hero')amount*=1.32
 const absorbed=Math.min(v.shield,amount)
 v.shield-=absorbed; amount=Math.min(v.hp,Math.round(amount-absorbed))
 v.hp-=amount;v.hurt=.13;v.sinceHit=0
 v.recall=0
 // Damaging an enemy champion immediately transfers every nearby enemy turret's aggro.
 if(u.kind==='hero'&&v.kind==='hero'){
  for(const tower of m.units)if(tower.kind==='tower'&&tower.team!==u.team&&tower.hp>0&&dist(tower,v)<=tower.range+v.radius)tower.focus=u.id
 }
 if(u.id===1){m.damage+=amount;v.tag=6}
 emit({...pos(v),kind:amount?'hit':'block',r:v.radius,color:amount?(v.id===1?'#ffad92':critical?'#ffdb54':u.id===1?'#fffde4':color(u.team)):'#84ebff',big:critical,text:v.id===1||u.id===1?amount?String(amount):'格挡':undefined})
 if(v.hp<=0)death(m,u,v,emit)
}
export function attack(m:Match,u:Unit,v:Unit,emit:Emit) {
 u.hits++;u.cd=u.interval;u.swing=.23;u.facing=Math.sign(v.x-u.x)||u.facing
 const critical=u.id===1&&m.talent===1&&u.hits%4===0
 const n=u.attack*(critical?1.6:1)
 if(u.id===1&&m.relic===4&&!structure(v))heal(u,n*.16,emit)
 if(u.range>120)m.shots.push({...pos(u),source:u.id,target:v.id,damage:n,speed:structure(u)?440:570,critical})
 else {
  damage(m,u,v,n,emit,critical)
  emit({...pos(u),kind:'line',r:9,end:pos(v),color:u.kind==='hero'?'#fff39c':color(u.team)})
 }
}
function push(u:Unit,v:Unit,n:number) {
 if(v.speed===0)return
 Object.assign(v,towards(v,direction(u,v),n));confine(v)
}
export const aimRange=(hero:number,slot:number)=>[[144,0,0],[358,128,284],[276,0,265]][hero][slot]
export function castSkill(m:Match,u:Unit,slot:number,emit:Emit,manual?:Point,locked?:Unit) {
 if(u.hp<=0||slot<0||slot>2||u.stun>0||u.skills[slot]>0)return false
 const h=heroes[u.hero],reach=aimRange(u.hero,slot)
 const target=locked&&canHit(m,u,locked)&&dist(u,locked)<reach+140?locked:closest(m,u,v=>canHit(m,u,v)&&v.kind==='hero',reach+65)??closest(m,u,v=>canHit(m,u,v),reach+100)
 const aim=manual??target??{x:u.x+u.facing*reach,y:u.y}
 const dir=dist(u,aim)>.1?direction(u,aim):{x:u.facing,y:0}
 const center=towards(u,dir,Math.min(reach,dist(u,aim)))
 const rank=u.skillRanks?.[slot]??0
 const power=1+(u.level-1)*.04+rank*.12
 const haste=(itemStats(m).haste??0)+(u.team<2&&m.buffKind[u.team]==='blue'&&m.buff[u.team]>0?.2:0)
 u.skills[slot]=h.skills[slot][1]*(u.id===1&&m.relic===3?.87:1)*(1-Math.min(.4,haste))/(1+rank*.08)
 u.facing=Math.sign(dir.x)||u.facing;u.swing=.3
 if(u.id===1)m.casts++
 emit({...pos(u),kind:'skill',color:h.color,r:slot===2?95:48,big:slot===2,text:u.id===1?h.skills[slot][0]:undefined})
 const area=(kind:Zone['kind'],radius:number,delay:number,count:number,period:number,hit:number)=>m.zones.push({...center,kind,radius,wait:delay,remaining:count,period,damage:hit*power,source:u.id})
 const dash=(end:Point)=>{
  confine(end);emit({...pos(u),kind:'dash',r:25,color:h.color,end})
  Object.assign(u,end)
 }
 const line=(length:number,width:number,hit:number)=>{
  const end=towards(u,dir,length)
  emit({...pos(u),kind:'line',r:width,color:h.color,end})
  for(const v of m.units)if(canHit(m,u,v)){
   const p=clamp((v.x-u.x)*dir.x+(v.y-u.y)*dir.y,0,length)
   if(dist(v,towards(u,dir,p))<width+v.radius){
    if(u.hero===1)v.slow=1.7
    damage(m,u,v,hit*power,emit,true)
   }
  }
 }
 const repel=(radius:number,hit:number)=>{
  emit({...pos(u),kind:'ring',r:radius,color:h.color})
  for(const v of m.units)if(canHit(m,u,v)&&dist(u,v)<radius+v.radius){
   damage(m,u,v,hit*power,emit);push(u,v,56)
  }
 }
 if(u.hero===0){
  if(slot===0){
   line(175,49,178);dash(towards(u,dir,manual||!target?144:clamp(dist(u,target)-44,0,144)))
  }else if(slot===1){u.shield=240*power;u.ward=3;repel(124,93)}
  else area('storm',151,0,6,.32,85)
 }else if(u.hero===1){
  if(slot===0)line(358,36,188)
  else if(slot===1){repel(120,75);dash(towards(u,dir,-128));u.haste=2.5}
  else area('arrows',128,.32,6,.38,81)
 }else{
  if(slot===0)area('star',105,.43,1,0,209)
  else if(slot===1){
   emit({...pos(u),kind:'ring',r:208,color:'#6effcc'})
   for(const v of m.units)if(v.team===u.team&&!structure(v)&&v.hp>0&&dist(v,u)<208){
    heal(v,194*power,emit);v.shield=Math.max(v.shield,92);v.ward=Math.max(v.ward,2)
   }
  }else area('gravity',144,.34,6,.32,58)
 }
 return true
}

export function castSummoner(m:Match,u:Unit,slot:number,emit:Emit,aim?:Point){
 if(u.hp<=0||slot<0||slot>1||u.summoner[slot]>0||u.stun>0)return false
 const cd=slot===0?90:120
 u.summoner[slot]=cd
 if(slot===0){
  heal(u,u.max*.22,emit);u.shield=Math.max(u.shield,u.max*.18);u.ward=Math.max(u.ward,2.5)
  emit({...pos(u),kind:'heal',color:'#8dffef',r:70,text:'治疗'});return true
 }
 const target=aim??{x:u.x+u.facing*260,y:u.y}
 const dir=direction(u,target),end=towards(u,dir,260)
 confine(end);emit({...pos(u),kind:'dash',color:'#ffd75c',r:34,end,big:true});Object.assign(u,end);u.recall=0
 return true
}
export function updateProjectiles(m:Match,dt:number,emit:Emit){
 for(let i=m.shots.length-1;i>=0;i--){
  const p=m.shots[i],u=findUnit(m,p.source),v=findUnit(m,p.target)
  if(!v||!u||v.hp<=0){m.shots.splice(i,1);continue}
  if(dist(v,p)<v.radius+p.speed*dt){damage(m,u,v,p.damage,emit,p.critical);m.shots.splice(i,1)}
  else Object.assign(p,towards(p,direction(p,v),dt*p.speed))
 }
 for(let i=m.zones.length-1;i>=0;i--){
  const z=m.zones[i],u=findUnit(m,z.source)
  if(!u||u.hp<=0){m.zones.splice(i,1);continue}
  if(z.kind==='storm')Object.assign(z,pos(u))
  z.wait-=dt
  if(z.wait>0)continue
  const finish=z.kind==='gravity'&&z.remaining===1
  emit({...pos(z),kind:'ring',r:z.radius,color:u.team===2?'#ff9347':heroes[u.hero].color,big:finish})
  if(z.kind==='storm')heal(u,31,emit)
  for(const v of m.units)if(canHit(m,u,v)&&dist(v,z)<z.radius+v.radius*.65){
   damage(m,u,v,z.damage*(finish?3.8:1),emit,finish||z.kind==='quake')
   if(!v.speed)continue
   if(z.kind==='arrows')v.slow=.7
   if(z.kind==='star'||finish||z.kind==='quake')v.stun=.8
   if(z.kind==='gravity')Object.assign(v,towards(v,direction(v,z),Math.min(30,dist(v,z))))
  }
  z.remaining--;z.wait+=z.period
  if(z.remaining<=0)m.zones.splice(i,1)
 }
}

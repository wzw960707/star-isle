import {arenas,WORLD_MID,WORLD_W} from './data'
import {addUnit,type Match,type Team,type Emit,dist,sign,pos,home,random,clamp,structure,color} from './state'
import {heal} from './combat'

export function spawn(m:Match,emit:Emit){
 if(m.nextWave<=m.time){
  m.wave++;m.nextWave+=12
  for(const t of [0,1] as const){
   for(const side of [-1,1,0]){
    const elite=!side&&m.wave%3===0
    const a=addUnit(m,elite?'elite':'soldier',t,home(t)+sign(t)*((m.wave===1?211:58)+(side?0:-43)),WORLD_MID+side*35)
    if(m.time>116){a.max+=140;a.hp=a.max;a.attack+=16}
   }
  }
 }
 if(m.time>=m.nextFruit){
  m.nextFruit+=17+random(m)*7
  const side=random(m)<.5?-1:1
  for(const t of [0,1]){
   const fruit={x:WORLD_W/2+sign(t)*(161+random(m)*86),y:WORLD_MID+side*154}
   if(m.fruit.length<4&&!m.fruit.some(f=>dist(f,fruit)<110))m.fruit.push(fruit)
  }
 }
 for(let i=m.fruit.length-1;i>=0;i--){
  const f=m.fruit[i],a=m.units.find(u=>u.hp>0&&u.kind==='hero'&&dist(u,f)<47)
  if(a){heal(a,a.max*.26,emit);a.haste=3;m.fruit.splice(i,1);emit({...f,kind:'pickup',color:'#8effb0',r:50})}
 }
 if(m.map===1||m.time<m.nextEvent)return
 const a=m.altars[m.eventIndex]
 m.nextEvent=999;m.eventIndex=1-m.eventIndex
 if(m.map===0)a.active=true
 else addUnit(m,'boss',2,a.x,a.y)
 emit({...pos(a),kind:'spawn',color:'#ffe253',r:98,big:true})
 emit({...pos(a),kind:'alert',color:'#ffe253',text:(a.y<WORLD_MID?'上方':'下方')+(m.map===0?'星坛开启，站入金圈召唤卫士':'星岩守卫降临，留意红圈')})
}
export const durability=(m:Match,t:Team)=>m.units.reduce((sum,u)=>sum+(u.team===t&&structure(u)?u.hp:0),0)
export function objectives(m:Match,dt:number,emit:Emit){
 if(m.winner!==-1)return
 const arena=arenas[m.map]
 for(const a of m.altars){
  if(!a.active)continue
  let blue=0,red=0,here=false
  for(const u of m.units)if(u.kind==='hero'&&u.hp>0&&dist(u,a)<88){
   if(u.id===1)here=true
   if(u.team===0)blue++;else red++
  }
  a.contested=!!(blue&&red)
  if(a.contested)continue
  if(blue||red){
   const t=blue?0:1
   a.progress=clamp(a.progress+sign(t)*dt*.25,-1,1)
   if(a.owner!==t&&a.progress*sign(t)>=.999){
    a.owner=t
    if(here&&t===0)m.objectives++
    if(m.map===0){
     a.active=false;a.owner=-1;a.progress=0
     addUnit(m,'siege',t,a.x,a.y);m.nextEvent=m.time+22
    }
    emit({...pos(a),kind:'alert',color:color(t),text:(t===0?'我方':'敌方')+(m.map===1?' 占领了星坛':' 召唤了攻城卫士')})
    emit({...pos(a),kind:'spawn',color:color(t),r:95})
   }
  }
  if(a.owner>=0)m.scores[a.owner]+=dt
 }
 const reached=arena.limit>0&&Math.max(...m.scores)>=arena.limit-1e-6
 if(reached||m.time>=arena.time){
  const kills=(t:number)=>m.units.filter(u=>u.team===t).reduce((n,u)=>n+u.kills,0)
  const result=Math.round((m.scores[0]-m.scores[1])*100)||durability(m,0)-durability(m,1)||kills(0)-kills(1)
  m.winner=result>=0?0:1;m.reason=reached?'目标达成':'时间结束'
 }
}

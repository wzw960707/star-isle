import {newProfile,rollover,unlocked,type Profile} from './profile'
import {heroes,arenas,relics,talents,trails} from './game/data'
import {type Setup} from './game/state'
export const KEY='star-isle:profile:1',BACKUP=KEY+':backup'
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e10
const count=(n:unknown):n is number=>finite(n)&&Number.isInteger(n)&&n>=0
const list=(a:unknown,t:(v:unknown)=>boolean)=>Array.isArray(a)&&a.length<256&&a.every(t)
const str=(s:unknown)=>typeof s==='string'&&s.length<128
function setup(s:Setup){
 return s&&[s.hero,s.map,s.relic,s.talent,s.trail].every(count)&&!!(heroes[s.hero]&&arenas[s.map]&&relics[s.relic]&&talents[s.talent]&&trails[s.trail])
}
function shape(value:unknown,base:object){
 if(!value||typeof value!=='object')return false
 const obj=value as Record<string,unknown>
 return Object.entries(base).every(([k,v])=>Array.isArray(v)?Array.isArray(obj[k]):typeof v==='number'?finite(obj[k]):typeof obj[k]===typeof v)
}
function validFight(p:Profile){
 const m=p.match!
 if(!setup(m)||!str(m.id)||m.winner!==-1||!finite(m.time)||m.time<0||m.time>arenas[m.map].time+1)return false
 if(!list(m.units,v=>!!v&&typeof v==='object')||m.units.length<10||m.units[0]?.id!==1)return false
 const kinds=['hero','tower','core','soldier','elite','siege','boss']
 if(m.units.some(v=>!heroes[v.hero]||![0,1,2].includes(v.team)||!kinds.includes(v.kind)||!finite(v.hp)||!finite(v.max)||v.max<=0||v.radius<=0||!list(v.skills,finite)||v.skills.length!==3))return false
 return [m.buff,m.scores].every(a=>a.length===2&&list(a,finite))&&m.altars.length===2&&[0,1].includes(m.eventIndex)&&m.altars.every(a=>shape(a,{x:0,y:0,owner:-1,progress:0,active:false,contested:false})&&[-1,0,1].includes(a.owner))&&list(m.fruit,v=>shape(v,{x:0,y:0}))&&list(m.shots,v=>shape(v,{source:0,target:0,x:0,y:0,speed:0,damage:0,critical:false}))&&list(m.zones,v=>shape(v,{source:0,x:0,y:0,damage:0,radius:0,period:0,remaining:0,wait:0,kind:''}))&&m.zones.every(z=>z.radius>0)
}
export function decode(raw:string):Profile{
 if(raw.length>1e6)throw Error('文件过大')
 const p=JSON.parse(raw) as Profile
 const base=newProfile()
 if(!shape(p,base)||p.version!==1||!setup(p)||!unlocked(p,p.map)||!p.name.trim()||p.name.length>24)throw Error('存档版本或资料不兼容')
 if(![p.revision,p.coins,p.gems,p.xp,p.games,p.wins,p.kills,p.best].every(count)||!list(p.heroXP,count)||p.heroXP.length!==heroes.length||!list(p.owned,count)||!list(p.cosmetics,count)||!p.owned.includes(p.relic)||!p.cosmetics.includes(p.trail)||!list(p.achievements,str)||!list(p.maps,count)||!shape(p.settings,base.settings))throw Error('进度异常')
 for(const c of [p.day,p.week,p.season])if(!shape(c,base.day)||!list(c.claimed,str)||![c.casts,c.games,c.wins,c.points,c.kills].every(count))throw Error('任务异常')
 if(p.history.length>20||p.history.some(r=>!setup(r)||!str(r.id)||!str(r.reason)||!Number.isSafeInteger(r.date)||r.date<0||r.date>8e15||![r.time,r.kills,r.deaths,r.assists,r.damage,r.objectives,r.gold,r.xp,r.farm].every(count)))throw Error('战绩异常')
 if(p.match!==undefined&&!validFight(p))throw Error('对局数据异常')
 rollover(p);return p
}
type Store=Pick<Storage,'getItem'|'setItem'>
export function load(store?:Store){
 let message=''
 try{
  const s=store??localStorage
  for(const key of [KEY,BACKUP]){
   const raw=s.getItem(key)
   if(raw===null)continue
   try{return {p:decode(raw),message:key===BACKUP?'主存档异常，已读取备份':''}}
   catch{message='存档损坏，已启用新进度'}
  }
 }catch{message='无法使用本机存储，请在设置中导出进度'}
 return {p:newProfile(),message}
}
export function save(p:Profile,store?:Store,force=false){
 try{
  const s=store??localStorage
  const prev=s.getItem(KEY)
  let prior:Profile|undefined
  if(prev)try{prior=decode(prev)}catch{/* 保留可读备份 */}
  if(!force&&prior&&prior.revision>p.revision)return '其他页面已更新进度，请刷新本页'
  if(prior&&prev)s.setItem(BACKUP,prev)
  p.revision=Math.max(p.revision,prior?.revision??0)+1
  s.setItem(KEY,JSON.stringify(p))
  return ''
 }catch{return '存储空间不足，请导出进度'}
}

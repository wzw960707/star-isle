import { arenas, heroes, mastery, relics, trails } from './game/data'
import { createMatch, type Match,type Setup } from './game/state'
export interface RecordEntry extends Setup{
 id:string;date:number;time:number;reason:string;win:boolean;kills:number;deaths:number;assists:number;farm:number;damage:number;gold:number;xp:number;bonus:boolean;objectives:number
}
type Cycle={key:string;games:number;wins:number;kills:number;casts:number;points:number;claimed:string[]}
export type Settings={music:boolean;sfx:boolean;guide:boolean;motion:boolean;numbers:boolean}
export interface Profile extends Setup{
 version:1;revision:number;name:string;coins:number;gems:number;xp:number;heroXP:number[];owned:number[];cosmetics:number[]
 games:number;wins:number;kills:number;best:number;flawless:boolean;maps:number[];history:RecordEntry[];achievements:string[]
 day:Cycle;week:Cycle;season:Cycle;settings:Settings;match?:Match
}
const dateKey=(d:Date)=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
const cycle=(key:string):Cycle=>({key,games:0,wins:0,kills:0,casts:0,points:0,claimed:[]})
function periods(now=new Date()){
 const monday=new Date(now)
 monday.setDate(now.getDate()-(now.getDay()+6)%7)
 return {day:cycle(dateKey(now)),week:cycle(dateKey(monday)),season:cycle(now.getFullYear()+'-'+(now.getMonth()+1))}
}
export function rollover(p:Profile,now=new Date()){
 const fresh=periods(now)
 for(const key of ['day','week','season'] as const)if(p[key].key!==fresh[key].key)p[key]=fresh[key]
}
export const featured=(p:Profile)=>Math.floor(Date.parse(p.day.key.split('-').map(s=>s.padStart(2,'0')).join('-')+'T00:00:00Z')/86400000)%3
export function newProfile():Profile{
 return {version:1,revision:0,name:'星岛冒险家',coins:1280,gems:88,xp:0,heroXP:[0,0,0],hero:0,map:0,talent:0,relic:0,trail:0,owned:[0],cosmetics:[0],games:0,wins:0,kills:0,best:0,flawless:false,maps:[],history:[],achievements:[],...periods(),settings:{music:true,sfx:true,guide:true,motion:true,numbers:true}}
}
export const unlocked=(p:Profile,i:number)=>i===0||i===1&&p.games>=1||i===2&&p.wins>=2
export const setupOf=({hero,map,relic,talent,trail}:Setup)=>({hero,map,relic,talent,trail})
export function begin(p:Profile){
 rollover(p)
 if(!p.match&&unlocked(p,p.map))p.match=createMatch(setupOf(p),Date.now(),Date.now().toString(36)+'-'+Math.floor(Math.random()*1e6))
 return p.match!
}
export function settle(p:Profile,m:Match,now=new Date()):RecordEntry|undefined{
 if(p.match?.id!==m.id||m.winner===-1||p.history.some(r=>r.id===m.id))return
 rollover(p,now)
 const win=m.winner===0,player=m.units[0],valid=m.reason!=='主动认输'
 const bonus=win&&featured(p)===m.map&&!p.day.claimed.includes('featured')
 const xp=valid?(win?125:65)+Math.min(50,player.kills*5):0
 const gold=valid?(win?arenas[m.map].gold:55)+(bonus?100:0)+Math.min(55,player.kills*5):0
 const record:RecordEntry={...setupOf(m),id:m.id,date:now.valueOf(),time:Math.floor(m.time),reason:m.reason,win,kills:player.kills,deaths:player.deaths,assists:player.assists,damage:m.damage,farm:m.farm,objectives:m.objectives,gold,xp,bonus}
 if(valid){
  p.games++;p.wins+=+win;p.coins+=gold;p.xp+=xp;p.heroXP[m.hero]+=xp;p.kills+=player.kills;p.best=Math.max(p.best,player.kills)
  if(win&&player.deaths===0)p.flawless=true
  if(win&&!p.maps.includes(m.map))p.maps.push(m.map)
  for(const c of [p.day,p.week,p.season]){
   c.games++;c.wins+=+win;c.kills+=player.kills;c.casts+=m.casts;c.points+=win?30:10
  }
  if(bonus)p.day.claimed.push('featured')
 }
 p.history=[record,...p.history].slice(0,20);delete p.match
 return record
}
export function purchase(p:Profile,category:'relic'|'trail',i:number){
 const item=(category==='relic'?relics:trails)[i]
 const currency=category==='relic'?'coins':'gems',list=category==='relic'?p.owned:p.cosmetics
 if(!item||list.includes(i)||p[currency]<item.cost)return false
 p[currency]-=item.cost;list.push(i);p[category]=i;return true
}
export type Section='day'|'week'|'achievements'|'season'
export function tasks(p:Profile,tab:Section){
 const t=(id:string,title:string,desc:string,n:number,goal:number,coins:number,gems=0)=>({id,title,desc,n:Math.min(goal,n),goal,coins,gems})
 const arr=tab==='day'?[
  t('join','启程星岛','完成 1 场对战',p.day.games,1,80),
  t('skill','星能涌动','累计施放 12 次技能',p.day.casts,12,60),
  t('win','首胜之星','赢得 1 场对战',p.day.wins,1,0,10)
 ]:tab==='week'?[
  t('kill','势不可挡','累计击败 15 名敌方英雄',p.week.kills,15,200),
  t('join','并肩作战','完成 5 场对战',p.week.games,5,180,15),
  t('win','常胜之旅','赢得 4 场对战',p.week.wins,4,0,30)
 ]:tab==='season'?[30,100,250,500,1000].map((goal,i)=>t('s'+goal,['新星','流星','彗星','恒星','星耀'][i]+' 奖励','本月累计 '+goal+' 星辉积分',p.season.points,goal,100*(i+1),10*(i+1))):[
  t('first','初试锋芒','首次击败敌方英雄',p.kills,1,100),
  t('god','独当一面','单局击败 5 名敌方英雄',p.best,5,150,15),
  t('hidden',p.flawless?'无瑕星光':'隐藏成就',p.flawless?'无阵亡并获胜':'在胜利时保持零阵亡',+p.flawless,1,0,35),
  t('isle','星岛征服者','在三张地图上获胜',p.maps.length,3,360,30),
  t('master','三位一体','三名英雄精通达到 3 级',p.heroXP.filter(n=>mastery(n)>=3).length,heroes.length,600,50),
  t('veteran','传奇冒险家','赢得 30 场胜利',p.wins,30,900,90)
 ]
 const claimed=tab==='achievements'?p.achievements:p[tab].claimed
 return arr.map(r=>({...r,done:claimed.includes(r.id),ready:!claimed.includes(r.id)&&r.n>=r.goal}))
}
export function claim(p:Profile,tab:Section,id:string){
 rollover(p)
 const r=tasks(p,tab).find(t=>t.id===id)
 if(!r?.ready)return false
 const list=tab==='achievements'?p.achievements:p[tab].claimed
 list.push(r.id);p.coins+=r.coins;p.gems+=r.gems;return true
}

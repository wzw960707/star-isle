import { heroes, WORLD_H, WORLD_MID, WORLD_W } from './data'

export type Team = 0|1
export type Point = {x:number,y:number}
export type Kind = 'hero'|'soldier'|'elite'|'siege'|'tower'|'core'|'boss'
export interface Unit extends Point {
 id:number; kind:Kind; team:Team|2; hero:number; role:number; radius:number
 hp:number; max:number; speed:number; attack:number; interval:number; range:number; cd:number; skills:number[]
 vx:number; vy:number; facing:number; swing:number; hurt:number; sinceHit:number; dead:number; shield:number; ward:number
 slow:number; stun:number; haste:number; level:number; xp:number; skillPoints:number; skillRanks:number[]; hits:number; kills:number; deaths:number; assists:number
 retreat:boolean; tag:number; target:number; focus:number; hidden:boolean; brushId:number; revealed:number
 recall:number; summoner:number[]; cs:number; armor:number; buffKind:'red'|'blue'|''
}
export interface Brush extends Point {id:number;w:number;h:number;name:string}
export interface Wall extends Point {id:number;w:number;h:number;kind:'cliff'|'bridge'}
export interface Ward extends Point {id:number;team:Team;expires:number;radius:number}
export type ZoneKind = 'storm'|'arrows'|'star'|'gravity'|'quake'
export interface Zone extends Point {kind:ZoneKind;source:number;radius:number;wait:number;remaining:number;period:number;damage:number}
export interface Shot extends Point {source:number;target:number;speed:number;damage:number;critical:boolean}
export interface Altar extends Point {owner:number;progress:number;active:boolean;contested:boolean}
export type Effect = Point & {kind:'hit'|'heal'|'death'|'spawn'|'ring'|'line'|'skill'|'alert'|'level'|'dash'|'block'|'pickup'|'gold'|'recall'|'turret';color:string;r?:number;end?:Point;text?:string;big?:boolean}
export type Emit = (fx:Effect)=>void
export interface Setup {hero:number;map:number;relic:number;talent:number;trail:number}
export interface Match extends Setup {
 id:string;seed:number;time:number;serial:number;wave:number;nextWave:number;nextEvent:number;nextFruit:number
 units:Unit[];shots:Shot[];zones:Zone[];altars:Altar[];fruit:Point[];scores:number[];buff:number[];buffKind:('red'|'blue'|'')[]
 brushes:Brush[];walls:Wall[];wards:Ward[];wardCharges:number[];gold:number;goldEarned:number;items:number[];camera:Point
 winner:Team|-1;reason:string;eventIndex:number;damage:number;farm:number;objectives:number;casts:number;walked:number
}
export interface Input {mx:number;my:number;destination?:Point;locked?:number;cast?:{slot:number;aim?:Point};summoner?:{slot:number;aim?:Point};ward?:Point;upgrade?:number;recall?:boolean;attackMove?:boolean}
export const freshInput=():Input=>({mx:0,my:0})
export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
export const dist=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
export function vector(x:number,y:number) {const n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}}
export const direction=(a:Point,b:Point)=>vector(b.x-a.x,b.y-a.y)
export const structure=(u:Unit)=>u.kind==='tower'||u.kind==='core'
export const color=(t:number)=>['#58dfff','#ff667f','#ffb641'][t]
export const pos=(p:Point)=>({x:p.x,y:p.y})
export const towards=(p:Point,d:Point,n:number)=>({x:p.x+d.x*n,y:p.y+d.y*n})
export const confine=(u:Point)=>{u.x=clamp(u.x,62,WORLD_W-62);u.y=clamp(u.y,103,WORLD_H-100)}
export const home=(t:number)=> t===0?118:WORLD_W-118
export const sign=(t:number)=>t===0?1:-1
export const other=(t:number):Team=> t===0?1:0
export const towerAlive=(m:Match,t:number)=>m.units.some(u=>u.team===t&&u.kind==='tower'&&u.hp>0)
export const findUnit=(m:Match,id:number)=>m.units.find(u=>u.id===id)
export function insideBrush(p:Point,b:Brush){return Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2}
export function insideWall(p:Point,w:Wall,radius=0){return Math.abs(p.x-w.x)<=w.w/2+radius&&Math.abs(p.y-w.y)<=w.h/2+radius}
export function wallsForMap(_map:number):Wall[]{
 return [
  {id:1,x:475,y:420,w:250,h:38,kind:'cliff'},{id:2,x:475,y:780,w:250,h:38,kind:'cliff'},
  {id:3,x:1925,y:420,w:250,h:38,kind:'cliff'},{id:4,x:1925,y:780,w:250,h:38,kind:'cliff'},
  {id:5,x:875,y:330,w:42,h:230,kind:'cliff'},{id:6,x:1525,y:870,w:42,h:230,kind:'cliff'},
  {id:7,x:1200,y:186,w:300,h:32,kind:'bridge'},{id:8,x:1200,y:1014,w:300,h:32,kind:'bridge'}
 ]
}
export function blocked(m:Match,p:Point,radius=0){return m.walls?.some(w=>insideWall(p,w,radius))??false}
/** Returns whether a team currently has an active source of vision on a unit. */
export function hasVision(m:Match,team:Team,target:Point){
 if(m.wards?.some(w=>w.team===team&&w.expires>m.time&&dist(w,target)<=w.radius))return true
 return m.units.some(u=>u.team===team&&u.hp>0&&dist(u,target)<(u.kind==='tower'?520:u.kind==='hero'?390:u.kind==='core'?420:170))
}
export function visibleTo(m:Match,viewer:Unit,target:Unit){
 if(!target.hidden||target.team===viewer.team)return true
 if(viewer.brushId>0&&viewer.brushId===target.brushId)return true
 return dist(viewer,target)<112
}
export const canHit=(m:Match,u:Unit,v:Unit)=>v.hp>0 && u.team!==v.team && visibleTo(m,u,v) && !(v.kind==='core'&&towerAlive(m,v.team))
export function random(m:Match) {m.seed=(Math.imul(m.seed,1664525)+1013904223)>>>0;return m.seed/4294967296}
export function closest(m:Match,p:Point,test:(v:Unit)=>boolean,max=Infinity){
 let res:Unit|undefined
 for(const v of m.units){if(v.hp<=0||!test(v))continue;const d=dist(v,p)-v.radius;if(d<max){max=d;res=v}}
 return res
}
const stats:Record<Exclude<Kind,'hero'>,number[]> = {
 soldier:[280,71,24,1.12,57,17], elite:[490,66,46,1.3,152,21],siege:[1080,64,94,1.06,112,28],
 tower:[2520,0,135,.93,231,36],core:[3150,0,94,1.02,181,43],boss:[1920,0,76,1.25,190,39]
}
export function addUnit(m:Match,kind:Kind,team:Team|2,x:number,y:number,hero=0,role=0){
 const h=heroes[hero],player=kind==='hero'&&m.serial===0
 let [hp,speed,attack,interval,range,radius]= kind==='hero'?[h.hp,h.speed,h.attack,h.interval,h.range,23]:stats[kind]
 if(player){
  if(m.relic===0) hp=Math.round(hp*1.15)
  if(m.relic===1) attack=Math.round(attack*1.16)
  if(m.relic===2) speed*=1.13
 }
 const u:Unit={id:++m.serial,kind,team,x,y,hero,role,radius,hp,max:hp,speed,attack,interval,range,cd:0,skills:[0,0,0],swing:0,hurt:0,sinceHit:0,dead:0,shield:0,ward:0,slow:0,stun:0,haste:0,vx:0,vy:0,facing:sign(team),level:1,xp:0,skillPoints:0,skillRanks:[0,0,0],hits:0,kills:0,deaths:0,assists:0,retreat:false,tag:0,target:0,focus:0,hidden:false,brushId:0,revealed:0,recall:0,summoner:[0,0],cs:0,armor:0,buffKind:''}
 if(player&&m.talent===2){u.shield=hp*.25;u.ward=18}
 m.units.push(u)
 return u
}
export function brushesForMap(map:number):Brush[]{
 const common=[
  {id:1,x:510,y:285,w:190,h:110,name:'上路侧翼草丛'},
  {id:2,x:510,y:915,w:190,h:110,name:'下路侧翼草丛'},
  {id:3,x:WORLD_W-510,y:285,w:190,h:110,name:'敌方上路草丛'},
  {id:4,x:WORLD_W-510,y:915,w:190,h:110,name:'敌方下路草丛'}
 ]
 if(map===1)return common.map((b,i)=>({...b,y:b.y+(i%2?0:30),name:'霜雪'+b.name}))
 if(map===2)return common.map((b,i)=>({...b,x:b.x+(i<2?80:-80),name:'暮光'+b.name}))
 return common
}
export function createMatch(setup:Setup,seed=Date.now(),id=seed.toString(36)):Match{
 const m:Match={...setup,id,seed:seed>>>0,time:0,serial:0,wave:0,nextWave:0,nextEvent:13,nextFruit:10,units:[],shots:[],zones:[],altars:[{x:WORLD_W/2,y:285},{x:WORLD_W/2,y:915}].map(p=>({...p,owner:-1,active:setup.map===1,progress:0,contested:false})),fruit:[],scores:[0,0],buff:[0,0],buffKind:['',''],brushes:brushesForMap(setup.map),walls:wallsForMap(setup.map),wards:[],wardCharges:[2,0],gold:500,goldEarned:0,items:[],camera:{x:118,y:WORLD_MID},winner:-1,reason:'',eventIndex:0,damage:0,farm:0,objectives:0,casts:0,walked:0}
 m.eventIndex=Math.floor(random(m)*2)
 for(const t of [0,1] as const){
  for(let i=0;i<3;i++)addUnit(m,'hero',t,home(t)+sign(t)*(i===0?107:62),WORLD_MID+[0,-90,90][i],((t===0?setup.hero:Math.floor(m.seed%3))+i)%3,i)
  addUnit(m,'tower',t,t===0?700:WORLD_W-700,WORLD_MID)
  addUnit(m,'core',t,home(t),WORLD_MID)
 }
 const red=addUnit(m,'boss',2,1000,285,0,1);red.buffKind='red'
 const blue=addUnit(m,'boss',2,WORLD_W-1000,915,2,2);blue.buffKind='blue'
 return m
}
export function ensureMatch(m:Match):Match{
 const legacy=m as Match & Partial<Record<'brushes'|'walls'|'wards'|'wardCharges'|'buffKind'|'gold'|'goldEarned'|'items'|'camera',unknown>>
 if(!legacy.brushes)legacy.brushes=brushesForMap(m.map)
 if(!legacy.walls)legacy.walls=wallsForMap(m.map)
 if(!Array.isArray(legacy.wards))legacy.wards=[]
 if(!Array.isArray(legacy.wardCharges))legacy.wardCharges=[2,0]
 if(!legacy.buffKind)legacy.buffKind=['','']
 if(typeof legacy.gold!=='number')legacy.gold=500
 if(typeof legacy.goldEarned!=='number')legacy.goldEarned=0
 if(!Array.isArray(legacy.items))legacy.items=[]
 if(!legacy.camera)legacy.camera={x:m.units[0]?.x??118,y:m.units[0]?.y??WORLD_MID}
 for(const u of m.units){
  const v=u as Unit & Partial<Record<'hidden'|'brushId'|'revealed'|'recall'|'summoner'|'cs'|'armor'|'buffKind'|'skillPoints'|'skillRanks',unknown>>
  if(typeof v.hidden!=='boolean')v.hidden=false
  if(typeof v.brushId!=='number')v.brushId=0
  if(typeof v.revealed!=='number')v.revealed=0
  if(typeof v.recall!=='number')v.recall=0
  if(!Array.isArray(v.summoner))v.summoner=[0,0]
  if(typeof v.cs!=='number')v.cs=0
  if(typeof v.armor!=='number')v.armor=0
  if(typeof v.buffKind!=='string')v.buffKind=''
  if(typeof v.skillPoints!=='number')v.skillPoints=0
  if(!Array.isArray(v.skillRanks))v.skillRanks=[0,0,0]
 }
 return m
}

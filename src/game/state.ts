import { heroes, H, MID, W } from './data'

export type Team = 0|1
export type Point = {x:number,y:number}
export type Kind = 'hero'|'soldier'|'elite'|'siege'|'tower'|'core'|'boss'
export interface Unit extends Point {
 id:number; kind:Kind; team:Team|2; hero:number; role:number; radius:number
 hp:number; max:number; speed:number; attack:number; interval:number; range:number; cd:number; skills:number[]
 vx:number; vy:number; facing:number; swing:number; hurt:number; sinceHit:number; dead:number; shield:number; ward:number
 slow:number; stun:number; haste:number; level:number; xp:number; hits:number; kills:number; deaths:number; assists:number
 retreat:boolean; tag:number; target:number; focus:number
}
export type ZoneKind = 'storm'|'arrows'|'star'|'gravity'|'quake'
export interface Zone extends Point {kind:ZoneKind;source:number;radius:number;wait:number;remaining:number;period:number;damage:number}
export interface Shot extends Point {source:number;target:number;speed:number;damage:number;critical:boolean}
export interface Altar extends Point {owner:number;progress:number;active:boolean;contested:boolean}
export type Effect = Point & {kind:'hit'|'heal'|'death'|'spawn'|'ring'|'line'|'skill'|'alert'|'level'|'dash'|'block'|'pickup';color:string;r?:number;end?:Point;text?:string;big?:boolean}
export type Emit = (fx:Effect)=>void
export interface Setup {hero:number;map:number;relic:number;talent:number;trail:number}
export interface Match extends Setup {
 id:string;seed:number;time:number;serial:number;wave:number;nextWave:number;nextEvent:number;nextFruit:number
 units:Unit[];shots:Shot[];zones:Zone[];altars:Altar[];fruit:Point[];scores:number[];buff:number[]
 winner:Team|-1;reason:string;eventIndex:number;damage:number;farm:number;objectives:number;casts:number;walked:number
}
export interface Input {mx:number;my:number;destination?:Point;locked?:number;cast?:{slot:number;aim?:Point}}
export const freshInput=():Input=>({mx:0,my:0})
export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
export const dist=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y)
export function vector(x:number,y:number) {const n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}}
export const direction=(a:Point,b:Point)=>vector(b.x-a.x,b.y-a.y)
export const structure=(u:Unit)=>u.kind==='tower'||u.kind==='core'
export const color=(t:number)=>['#58dfff','#ff667f','#ffb641'][t]
export const pos=(p:Point)=>({x:p.x,y:p.y})
export const towards=(p:Point,d:Point,n:number)=>({x:p.x+d.x*n,y:p.y+d.y*n})
export const confine=(u:Point)=>{u.x=clamp(u.x,62,W-62);u.y=clamp(u.y,103,H-100)}
export const home=(t:number)=> t===0?118:W-118
export const sign=(t:number)=>t===0?1:-1
export const other=(t:number):Team=> t===0?1:0
export const towerAlive=(m:Match,t:number)=>m.units.some(u=>u.team===t&&u.kind==='tower'&&u.hp>0)
export const findUnit=(m:Match,id:number)=>m.units.find(u=>u.id===id)
export const canHit=(m:Match,u:Unit,v:Unit)=>v.hp>0 && u.team!==v.team && !(v.kind==='core'&&towerAlive(m,v.team))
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
 const u:Unit={id:++m.serial,kind,team,x,y,hero,role,radius,hp,max:hp,attack,speed,range,interval,cd:0,skills:[0,0,0],swing:0,hurt:0,sinceHit:0,dead:0,shield:0,ward:0,slow:0,stun:0,haste:0,vx:0,vy:0,facing:sign(team),level:1,xp:0,hits:0,kills:0,deaths:0,assists:0,retreat:false,tag:0,target:0,focus:0}
 if(player&&m.talent===2){u.shield=hp*.25;u.ward=18}
 m.units.push(u)
 return u
}
export function createMatch(setup:Setup,seed=Date.now(),id=seed.toString(36)):Match{
 const m:Match={...setup,id,seed:seed>>>0,time:0,serial:0,wave:0,nextWave:0,nextEvent:13,nextFruit:10,units:[],shots:[],zones:[],altars:[{x:640,y:175},{x:640,y:545}].map(p=>({...p,owner:-1,active:setup.map===1,progress:0,contested:false})),fruit:[],scores:[0,0],buff:[0,0],winner:-1,reason:'',eventIndex:0,damage:0,farm:0,objectives:0,casts:0,walked:0}
 m.eventIndex=Math.floor(random(m)*2)
 for(const t of [0,1] as const){
  for(let i=0;i<3;i++)addUnit(m,'hero',t,home(t)+sign(t)*(i===0?107:62),MID+[0,-64,64][i],((t===0?setup.hero:Math.floor(m.seed%3))+i)%3,i)
  addUnit(m,'tower',t,t===0?363:W-363,MID)
  addUnit(m,'core',t,home(t),MID)
 }
 return m
}

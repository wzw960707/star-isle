import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,freshInput,addUnit,blocked,hasVision} from '../src/game/state'
import {step} from '../src/game/simulation'
import {canHit} from '../src/game/state'
import {damage,castSummoner} from '../src/game/combat'
import {buyItem,sellItem} from '../src/game/items'
import {newProfile,settle,purchase,claim,tasks} from '../src/profile'
import {decode,load,save,KEY,BACKUP} from '../src/storage'

const setup={hero:0,map:0,relic:0,talent:0,trail:0} as const
class Memory{data=new Map<string,string>();getItem(k:string){return this.data.get(k)??null}setItem(k:string,v:string){this.data.set(k,v)}}

test('fixed simulation is deterministic and player commands move and cast',()=>{
 const a=createMatch(setup,42),b=createMatch(setup,42),c=createMatch(setup,42),ia=freshInput(),ib=freshInput(),ic=freshInput()
 const start=c.units[0].x;ic.mx=1
 for(let i=0;i<120;i++){step(a,ia,()=>{});step(b,ib,()=>{});if(i===30)ic.cast={slot:0};step(c,ic,()=>{})}
 assert.deepEqual(a.units.map(u=>[u.id,Math.round(u.x),Math.round(u.y),Math.round(u.hp)]),b.units.map(u=>[u.id,Math.round(u.x),Math.round(u.y),Math.round(u.hp)]))
 assert.ok(c.units[0].x>start)
 assert.equal(a.time,b.time)
 assert.ok(c.casts>=1)
})

test('all maps can run through their time and produce a valid result',()=>{
 for(const map of [0,1,2]){
  const m=createMatch({...setup,map},map+10),input=freshInput()
  for(let i=0;i<7000&&m.winner===-1;i++)step(m,input,()=>{},true)
  assert.notEqual(m.winner,-1,`map ${map} did not end`)
  assert.ok(m.time<=220)
 }
})

test('profile settlement is idempotent and rewards only once',()=>{
 const p=newProfile(),m=createMatch(setup,9);m.winner=0;m.reason='星核摧毁';m.units[0].kills=2
 p.match=m
 const first=settle(p,m,new Date('2026-12-27T00:00:00Z'))!
 const coins=p.coins,games=p.games
 assert.ok(first.win);assert.equal(p.match,undefined)
 assert.equal(settle(p,m),undefined)
 assert.equal(p.coins,coins);assert.equal(p.games,games)
 assert.equal(tasks(p,'day').find(x=>x.id==='join')!.n,1)
})

test('storage backs up, rejects tampering and restores a valid profile',()=>{
 const s=new Memory(),p=newProfile();assert.equal(save(p,s),'');assert.ok(s.getItem(KEY))
 p.coins+=10;assert.equal(save(p,s),'');assert.ok(s.getItem(BACKUP))
 const copy=decode(s.getItem(KEY)!);assert.equal(copy.coins,p.coins)
 const bad=JSON.parse(s.getItem(KEY)!);bad.coins=-4
 assert.throws(()=>decode(JSON.stringify(bad)))
 const broken=new Memory();broken.setItem(KEY,'{bad');broken.setItem(BACKUP,s.getItem(KEY)!)
 assert.equal(load(broken).p.coins,p.coins)
})

test('purchase and claim enforce ownership and completion',()=>{
 const p=newProfile();assert.equal(purchase(p,'relic',1),true);assert.equal(p.relic,1);assert.equal(purchase(p,'relic',1),false)
 assert.equal(claim(p,'day','join'),false);p.day.games=1;assert.equal(claim(p,'day','join'),true);assert.equal(claim(p,'day','join'),false)
})

test('brushes hide champions outside and reveal them inside',()=>{
 const m=createMatch(setup,77),input=freshInput(),player=m.units[0],enemy=m.units.find(u=>u.team===1&&u.kind==='hero')!,b=m.brushes[0]
 player.x=b.x-260;player.y=b.y;enemy.x=b.x;enemy.y=b.y
 step(m,input,()=>{})
 assert.equal(enemy.hidden,true)
 assert.equal(canHit(m,player,enemy),false)
 player.x=b.x;player.y=b.y
 step(m,input,()=>{})
 assert.equal(player.brushId,b.id)
 assert.equal(canHit(m,player,enemy),true)
})

test('turret aggro switches to a champion that damages an enemy champion',()=>{
 const m=createMatch(setup,78),player=m.units[0],tower=m.units.find(u=>u.team===1&&u.kind==='tower')!,enemy=m.units.find(u=>u.team===1&&u.kind==='hero')!
 player.x=tower.x-80;player.y=tower.y;enemy.x=tower.x;enemy.y=tower.y;tower.focus=0
 damage(m,player,enemy,10,()=>{})
 assert.equal(tower.focus,player.id)
})

test('last hit awards match gold and shop changes combat stats with six slots',()=>{
 const m=createMatch(setup,79),player=m.units[0],minion=addUnit(m,'soldier',1,player.x,player.y)
 const before=m.gold;minion.x=player.x;minion.y=player.y;minion.hp=1;damage(m,player,minion,99,()=>{})
 assert.equal(m.gold,before+21);assert.equal(player.cs,1)
 assert.equal(buyItem(m,0),true);assert.equal(m.items.length,1);assert.ok(player.attack>heroesAttack(setup.hero))
 assert.equal(sellItem(m,0),true);assert.equal(m.items.length,0)
})

test('recall completes after three seconds and flash uses its own cooldown',()=>{
 const m=createMatch(setup,80),input=freshInput(),player=m.units[0];player.x=450;player.y=300;player.hp=player.max/2;input.destination={x:900,y:300};input.recall=true
 step(m,input,()=>{});assert.ok(player.recall>0)
 for(let i=0;i<100;i++)step(m,input,()=>{})
 assert.equal(player.x,118);assert.equal(player.hp,player.max)
 const before=player.x;assert.equal(castSummoner(m,player,1,()=>{}, {x:player.x+300,y:player.y}),true);assert.ok(player.x>before+200);assert.ok(player.summoner[1]>0)
})

test('red and blue jungle buffs expose the expected combat effects for 45 seconds',()=>{
 const m=createMatch(setup,81),player=m.units[0],red=m.units.find(u=>u.kind==='boss'&&u.buffKind==='red')!,enemy=m.units.find(u=>u.team===1&&u.kind==='hero')!
 red.x=player.x;red.y=player.y;red.hp=1;damage(m,player,red,99,()=>{})
 assert.equal(m.buffKind[0],'red');assert.ok(m.buff[0]>=44)
 enemy.x=player.x;enemy.y=player.y;damage(m,player,enemy,1,()=>{});assert.ok(enemy.slow>0)
 const blue=m.units.find(u=>u.kind==='boss'&&u.buffKind==='blue')!;blue.hp=1;blue.x=player.x;blue.y=player.y;damage(m,player,blue,99,()=>{})
 assert.equal(m.buffKind[0],'blue');assert.ok(m.buff[0]>=44)
})

const heroesAttack=(hero:number)=>[76,62,69][hero]


test('fog of war hides distant enemies and a ward grants timed vision',()=>{
 const m=createMatch(setup,91),player=m.units[0],enemy=m.units.find(u=>u.team===1&&u.kind==='hero')!
 player.x=300;player.y=600;enemy.x=1900;enemy.y=600
 assert.equal(hasVision(m,0,enemy),false)
 const input=freshInput();input.ward={x:1840,y:600};step(m,input,()=>{})
 assert.equal(m.wards.length,1)
 assert.equal(hasVision(m,0,enemy),true)
 for(let i=0;i<1400;i++)step(m,freshInput(),()=>{},true)
 assert.equal(m.wards.length,0)
 assert.equal(m.wardCharges[0],2)
})

test('ordinary movement collides with jungle walls while flash crosses them',()=>{
 const m=createMatch(setup,92),player=m.units[0],wall=m.walls[0],input=freshInput()
 player.x=wall.x-wall.w/2-80;player.y=wall.y
 input.destination={x:wall.x+wall.w/2+100,y:wall.y}
 for(let i=0;i<120;i++)step(m,input,()=>{})
 assert.equal(blocked(m,player,player.radius),false)
 assert.ok(player.x<wall.x-wall.w/2+player.radius+8)
 const before=player.x
 assert.equal(castSummoner(m,player,1,()=>{},{x:wall.x+wall.w/2+120,y:wall.y}),true)
 assert.ok(player.x>before+180)
})

test('levels award skill points and Q/E/R can be upgraded',()=>{
 const m=createMatch(setup,93),player=m.units[0],minion=addUnit(m,'soldier',1,player.x,player.y)
 player.xp=player.level*42+33-1;minion.hp=1
 damage(m,player,minion,99,()=>{})
 assert.equal(player.level,2)
 assert.equal(player.skillPoints,1)
 const input=freshInput();input.upgrade=0;step(m,input,()=>{})
 assert.equal(player.skillRanks[0],1)
 assert.equal(player.skillPoints,0)
})

test('dead heroes show a revive timer and return to the fountain',()=>{
 const m=createMatch(setup,94),player=m.units[0],enemy=m.units.find(u=>u.team===1&&u.kind==='hero')!
 player.x=600;player.y=600;enemy.x=600;enemy.y=600
 damage(m,enemy,player,9999,()=>{})
 assert.equal(player.hp,0);assert.ok(player.dead>0)
 for(const u of m.units)if(u.team===1&&u!==enemy)u.hp=0
 const input=freshInput()
 for(let i=0;i<300;i++){step(m,input,()=>{},false);if(player.dead===0)break}
 assert.equal(player.hp,player.max)
 assert.equal(player.dead,0)
 assert.equal(player.x,118)
})

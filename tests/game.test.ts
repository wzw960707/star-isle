import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,freshInput} from '../src/game/state'
import {step} from '../src/game/simulation'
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

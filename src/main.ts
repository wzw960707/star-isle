import './style.css'
import './ui/panels.css'
import {atlas} from './ui/icons'
import {lobby} from './ui/lobby'
import {dialog,result} from './ui/panels'
import {decode,load,save} from './storage'
import {begin,claim,purchase,rollover,settle,type Profile,type Section} from './profile'
import {heroes} from './game/data'
import {BattleView} from './ui/battle'
import {type Match} from './game/state'

const app=document.querySelector('#app') as HTMLElement
const layer=document.querySelector('#layer') as HTMLElement
const toast=document.querySelector('#toast') as HTMLElement
document.querySelector('#atlas')!.innerHTML=atlas()
let profile:Profile=load().p
let battle:BattleView|undefined
let lastPage=''
let tab=0
const showToast=(message:string)=>{
 if(!message)return
 toast.textContent=message;toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show')
 setTimeout(()=>toast.classList.remove('show'),2600)
}
const persist=()=>showToast(save(profile))
function home(){
 if(battle){battle.destroy();battle=undefined}
 layer.innerHTML='';app.innerHTML=lobby(profile);bindHome()
}
function open(page:string,t=0){
 lastPage=page;tab=t;layer.innerHTML=dialog(page,t,profile);bindLayer()
}
function bindHome(){
 app.querySelectorAll<HTMLElement>('[data-act]').forEach(b=>b.addEventListener('click',()=>homeAction(b.dataset.act??'')))
}
function bindLayer(){
 layer.querySelectorAll<HTMLElement>('[data-act]').forEach(b=>b.addEventListener('click',()=>layerAction(b.dataset.act??'')))
}
function startBattle(){
 layer.innerHTML=''
 const match=begin(profile)
 profile.match=match
 save(profile)
 if(battle)battle.destroy()
 battle=new BattleView(app,match,profile,endBattle,()=>{battle!.running=false;open('pause')},m=>{profile.match=m;save(profile)})
}
function endBattle(match:Match){
 if(battle){battle.destroy();battle=undefined}
 profile.match=match
 const record=settle(profile,match)
 persist()
 if(record){layer.innerHTML=result(profile,record);bindLayer()}
 else home()
}
function refreshLayer(){open(lastPage,tab)}
function cycleToHero(i:number){profile.hero=i;persist();refreshLayer()}
function layerAction(action:string){
 const [command,...parts]=action.split(':')
 if(command==='close'){layer.innerHTML='';return}
 if(command==='tab'){tab=Number(parts[0]);refreshLayer();return}
 if(command==='heroes'||command==='loadout'||command==='bag'||command==='shop'||command==='profile'||command==='quests'||command==='season'||command==='achievements'||command==='guide'||command==='settings'||command==='history'||command==='maps'){open(command,Number(parts[0]??0));return}
 if(command==='choose'){cycleToHero(Number(parts[0]));return}
 if(command==='hero'){open('heroes',Number(parts[0]));return}
 if(command==='map'){profile.map=Number(parts[0]);persist();open('maps',profile.map);return}
 if(command==='equip'){
  const slot=parts[0] as 'relic'|'talent'|'trail';const i=Number(parts[1])
  if(slot==='talent'||(slot==='relic'&&profile.owned.includes(i))||(slot==='trail'&&profile.cosmetics.includes(i))){profile[slot]=i;persist();refreshLayer()}
  return
 }
 if(command==='buy'){
  const slot=parts[0] as 'relic'|'trail';const i=Number(parts[1])
  const ok=purchase(profile,slot,i);if(ok){persist();refreshLayer()}else showToast('金币或晶石不足')
  return
 }
 if(command==='claim'){
  const ok=claim(profile,parts[0] as Section,parts[1]);if(ok){persist();refreshLayer()}else showToast('任务还未完成')
  return
 }
 if(command==='toggle'){const key=parts[0] as keyof Profile['settings'];profile.settings[key]=!profile.settings[key];persist();battle?.applySettings();refreshLayer();return}
 if(command==='rename'){
  const input=layer.querySelector<HTMLInputElement>('#nickname');if(input){const name=input.value.trim().slice(0,10);if(name){profile.name=name;persist();refreshLayer()}}
  return
 }
 if(command==='export'){download();return}
 if(command==='import'){layer.querySelector<HTMLInputElement>('#restore')?.click();return}
 if(command==='screen'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});return}
 if(command==='start'){startBattle();return}
 if(command==='home'){home();return}
 if(command==='resume'){layer.innerHTML='';battle?.resume();return}
 if(command==='leave'){if(profile.match){persist()}home();return}
 if(command==='retire'){open('retire');return}
 if(command==='surrender'){if(profile.match){profile.match.reason='主动认输';profile.match.winner=1;endBattle(profile.match)}return}
 if(command==='confirm'){if(imported){profile=imported;save(profile,undefined,true);imported=undefined;home()}return}
}
function homeAction(action:string){
 const [command]=action.split(':')
 if(['profile','quests','season','achievements','guide','settings','history','maps','heroes','loadout','bag','shop','gold','gems'].includes(command)){open(command,0);return}
 if(command==='sound'){
  const enabled=profile.settings.music||profile.settings.sfx
  profile.settings.music=!enabled
  profile.settings.sfx=!enabled
  persist();home();return
 }
 if(command==='start'){startBattle();return}
 if(command==='pose'){const el=app.querySelector('.doll');el?.classList.add('pose');setTimeout(()=>el?.classList.remove('pose'),520);return}
 if(command==='prev'||command==='next'){profile.hero=(profile.hero+(command==='next'?1:2))%heroes.length;persist();home();return}
}
let imported:Profile|undefined
function download(){
 const blob=new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download='star-isle-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('存档已导出')
}
document.addEventListener('change',async e=>{
 const input=e.target as HTMLInputElement
 if(input.id!=='restore'||!input.files?.[0])return
 try{
  const raw=await input.files[0].text();imported=decode(raw);layer.innerHTML=dialog('restore',0,profile,imported);bindLayer()
 }catch{showToast('存档文件无效或已损坏')}
})
rollover(profile);save(profile)
home()

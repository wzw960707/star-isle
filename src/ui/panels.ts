import {heroes,arenas,mastery,relics,talents,trails,skillKeys,fmtTime} from '../game/data'
import {type Profile,type Section,type RecordEntry,tasks,featured,unlocked,type Settings} from '../profile'
import {btn,avatar,escapeText,panorama,dolls} from './lobby'
import {icon,skillIcon} from './icons'
import type {Match} from '../game/state'

const titles:Record<string,string>={heroes:'英雄图鉴',loadout:'出战准备',bag:'背包',shop:'星岛商店',profile:'冒险家档案',quests:'冒险任务',season:'星辉赛季',achievements:'成就',maps:'选择战场',guide:'冒险手册',settings:'游戏设置',history:'最近战绩',gold:'金币',gems:'晶石',pause:'战斗暂停',retire:'确认认输',restore:'导入存档'}
function tabs(list:string[],active:number){
 return `<div class="tabs">${list.map((s,i)=>btn('tab:'+i,s,active===i?'on':'')).join('')}</div>`
}
function meter(done:number,total:number){
 return `<div class="rail"><i style="width:${Math.min(100,done/total*100)}%"></i></div>`
}
const main=(action:string,title:string,disabled=false)=>btn(action,title,'primary',undefined,disabled)
const money=(value:number,isGem=false)=>`<b class="price">${icon(isGem?'gem':'coin')}${value.toLocaleString('en-US')}</b>`
function skills(i:number){
 return `<div class="skills">${heroes[i].skills.map(([title,cd,desc],slot)=>`<div class="linecard">
 <span class="sk h${i}">${skillIcon(i,slot)}<b>${skillKeys[slot]}</b></span>
 <div class="grow"><strong>${title}</strong><em>${cd} 秒</em><p>${desc}</p></div></div>`).join('')}</div>`
}
function roster(p:Profile,i:number){
 const h=heroes[i],xp=p.heroXP[i],level=mastery(xp)
 return `<div class="row roster">${heroes.map((v,j)=>btn('tab:'+j,avatar(j)+v.name+(p.hero===j?'<small>出战</small>':''),j===i?'on':'')).join('')}</div>
 <div class="heroDetails"><div class="displayhero"><img src="${dolls[i]}" alt="${h.name}"><strong>${h.title} · ${h.name}</strong><p>${h.role}　${h.style}</p>
 <div class="row between"><b>精通 Lv.${level}</b><span>${xp} / ${level**2*100}</span></div>${meter(xp,level**2*100)}</div>
 <div class="grow"><div class="row between stats"><b>生命 ${h.hp}</b><b>普攻 ${h.attack}</b><b>射程 ${h.range}</b></div>${skills(i)}
 <div class="row foot">${btn('loadout','备战','secondary')}${main('choose:'+i,p.hero===i?'已出战':'选择出战',p.hero===i)}</div></div></div>`
}
function inventory(p:Profile,page:string,tab:number){
 const isBag=page==='bag',shop=page==='shop',talent=page==='loadout'&&tab===1,cosmetic=!talent&&tab===1
 const list=talent?talents:cosmetic?trails:relics
 const slot=talent?'talent':cosmetic?'trail':'relic'
 return tabs(talent||page==='loadout'?['战斗遗物','战术天赋']:['战斗遗物','星光装扮'],tab)+
 `<div class="row between"><p>${talent?'激活一种战术，下一局生效。':cosmetic?'改变大厅星光和战斗足迹，不影响属性。':'每局携带一件遗物，切换后自动保存。'}</p>
 ${shop?'<div class="row">'+money(p.coins)+money(p.gems,true)+'</div>':''}</div>
 <div class="grid">${list.map((item,i)=>{
  const owned=talent||(cosmetic?p.cosmetics:p.owned).includes(i),selected=p[slot]===i
  if(isBag&&!owned)return ''
  const cost='cost' in item?item.cost:0
  return `<div class="goods ${selected?'selected':''}">
  <div class="goods-pic">${'icon' in item?icon(item.icon):'<i style="color:'+item.color+'"></i>'}</div>
  <h3>${item.name}</h3><p>${'desc' in item?item.desc:'星光足迹 · 纯外观'}</p>
  ${owned?btn('equip:'+slot+':'+i,selected?icon('check')+(talent?'已激活':'已装备'):talent?'激活':'装备',selected?'equipped':'secondary','',selected):shop?btn('buy:'+slot+':'+i,money(cost,cosmetic)+' 购买','primary','购买'+item.name):btn('shop','商店获取','secondary')}</div>`
 }).join('')}</div>
 ${shop?'<p class="note">购买后立即装备。所有货币均可通过对战与任务获得。</p>':isBag?'<div class="foot row">'+main('shop','前往商店')+'</div>':'<div class="foot row">'+btn('heroes','查看技能','secondary')+main('close','完成备战')+'</div>'}`
}
function questView(p:Profile,s:Section){
 return tasks(p,s).map(t=>`<div class="linecard taskline">
 ${icon(s==='season'?'season':s==='achievements'?'trophy':'task')}
 <div class="grow"><strong>${t.title}</strong><em>${t.n} / ${t.goal}</em><p>${t.desc}</p>${meter(t.n,t.goal)}</div>
 <div class="prizes">${t.coins?money(t.coins):''}${t.gems?money(t.gems,true):''}</div>
 ${btn('claim:'+s+':'+t.id,t.done?'已领取':t.ready?'领取':'进行中',t.ready?'primary':'secondary','',!t.ready)}</div>`).join('')
}
function maps(p:Profile){
 return `<p class="note">3v3 人机对战 · 你和两名伙伴并肩作战</p><div class="grid maps">${arenas.map((a,i)=>`
 <div class="goods ${p.map===i?'selected':''}"><div class="scene">${panorama(i)}<small>${a.level}</small></div>
 <h3>${a.name}</h3><b>${a.mode} · ${fmtTime(a.time)}</b><p>${a.rule}</p>
 ${featured(p)===i?'<span class="bonus">'+(p.day.claimed.includes('featured')?'今日首胜奖励已获得':'今日首胜额外 +100 金币')+'</span>':''}
 ${unlocked(p,i)?main('map:'+i,p.map===i?'当前战场':'选择战场',p.map===i):btn('noop',icon('lock')+a.require,'secondary','',true)}</div>`).join('')}</div>
 <p class="note">超时依次比较积分、建筑总生命、击败数。完全持平时蓝方获胜。</p>`
}
export const settingsNames:Record<keyof Settings,string>={music:'背景音乐',sfx:'战斗与交互音效',guide:'对局引导',numbers:'伤害与治疗数字',motion:'动画与镜头震动'}
function switches(p:Profile){
 return (Object.keys(settingsNames) as (keyof Settings)[]).map(key=>`<div class="setting">${settingsNames[key]}<button class="switch ${p.settings[key]?'on':''}" data-act="toggle:${key}" role="switch" aria-label="${settingsNames[key]}" aria-checked="${p.settings[key]}"><i></i></button></div>`).join('')
}
function guide(tab:number,p:Profile){
 return tabs(['基础操作','战场规则','英雄技能'],tab)+(tab===2?skills(p.hero):tab===1?arenas.map((a,i)=>`<div class="linecard"><div class="scene">${panorama(i)}</div><div class="grow"><strong>${a.name} · ${a.mode}</strong><p>${a.rule}</p></div></div>`).join(''):
 `<div class="linecard">${icon('gear')}<div><h3>向右推进，拆塔破核</h3><p>你是金色箭头标记的英雄。跟随蓝色小兵，击破红方外塔后摧毁星核。没有小兵掩护时，建筑只受到 30% 伤害。</p></div></div>
 <div class="linecard">${icon('boot')}<div><h3>移动与攻击</h3><p>按 WASD、方向键，或点击地面移动。触屏可拖动左下摇杆。靠近自动普攻，点击敌人优先攻击。点击蓝色泉水附近可以回家治疗。</p></div></div>
 <div class="linecard">${icon('blade')}<div><h3>施放技能</h3><p>按 Q、E、R 或点按右下技能，自动瞄准。拖动技能可指定方向或落点，拖回按钮取消。Esc 暂停。击败敌人或参与战斗提升等级，最高 6 级。</p></div></div>
 <div class="linecard">${icon('heart')}<div><h3>争夺星坛，巧用补给</h3><p>跟随小地图上的星标前往侧翼。有敌人同时在场时无法占领。绿色补给回复 26% 生命并加速。阵亡后自动复活。</p></div></div>`)
}
function history(p:Profile){
 return p.history.length?p.history.map(r=>`<div class="linecard match">${avatar(r.hero)}<div class="grow"><strong class="${r.win?'won':'lost'}">${r.win?'胜利':'失败'}</strong><em>${arenas[r.map].name} · ${heroes[r.hero].name}</em><p>${new Date(r.date).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}　${fmtTime(r.time)} · ${escapeText(r.reason)}</p></div><div><b>${r.kills} / ${r.deaths} / ${r.assists}</b><p>击败 / 阵亡 / 助攻</p></div>${money(r.gold)}</div>`).join(''):`<div class="empty">${icon('book')}<h3>你的第一场冒险即将开始</h3><p>最近 20 场对战会保存在这里。</p>${main('maps','选择战场')}</div>`
}
function profile(p:Profile){
 const lv=1+Math.floor(p.xp/300)
 return `<div class="row profile">${avatar(p.hero)}<div class="grow"><div class="row"><input autocomplete="off" aria-label="昵称" id="nickname" maxlength="10" value="${escapeText(p.name)}">${btn('rename','保存','secondary')}</div>
 <p>冒险等级 Lv.${lv}　${p.xp%300} / 300</p>${meter(p.xp%300,300)}</div></div>
 <div class="row stats between">${stats([[p.games,'场次'],[p.wins,'胜场'],[p.kills,'击败'],[p.achievements.length,'已领成就']])}</div>
 <h3>英雄精通</h3>${heroes.map((h,i)=>`<div class="linecard">${avatar(i)}<div class="grow"><strong>${h.name} · Lv.${mastery(p.heroXP[i])}</strong><p>${h.title} · ${p.heroXP[i]} 精通经验</p></div>${btn('hero:'+i,'详情','secondary')}</div>`).join('')}`
}
export const stats=(data:[number|string,string][])=>data.map(([n,s])=>`<div><b>${n}</b><p>${s}</p></div>`).join('')
function pause(p:Profile,m:Match,tab:number){
 return tabs(['对局信息','技能说明','设置'],tab)+(tab===2?switches(p):tab===1?skills(m.hero):`<div class="row between"><h3>${arenas[m.map].name} · ${arenas[m.map].mode}</h3><b>${fmtTime(m.time)}</b></div>
 <p>${arenas[m.map].rule}</p><div class="scoreboard">${m.units.filter(v=>v.kind==='hero').map(u=>`<div class="row team${u.team}">${avatar(u.hero)}<div><strong>${heroes[u.hero].name}${u.id===1?' · 你':''}</strong><p>Lv.${u.level}　${u.kills} / ${u.deaths} / ${u.assists}</p></div></div>`).join('')}</div>`)+
 `<div class="row foot">${btn('retire','认输','subtle')}${btn('leave','保存并退出','secondary')}${main('resume','继续战斗')}</div>`
}
export function dialog(page:string,tab:number,p:Profile,imported?:Profile){
 let body=''
 switch(page){
 case 'heroes':body=roster(p,tab);break
 case 'profile':body=profile(p);break
 case 'maps':body=maps(p);break
 case 'loadout':case 'bag':case 'shop':body=inventory(p,page,tab);break
 case 'quests':body=tabs(['每日任务','每周任务'],tab)+questView(p,tab===0?'day':'week')+'<p class="note">每日零点、每周一零点按本机时间更新。认输不计入任务。</p>';break
 case 'season':body=`<div class="season row">${icon('season')}<div><h3>${p.season.key} · 星辉之旅</h3><p>本月 ${p.season.points} 分　胜利 +30　落败 +10</p></div></div>`+questView(p,'season');break
 case 'achievements':body=questView(p,'achievements');break
 case 'guide':body=guide(tab,p);break
 case 'history':body=history(p);break
 case 'settings':body=switches(p)+`<div class="row foot">${btn('export','导出存档','secondary')}${btn('import','导入存档','secondary')}<input hidden type="file" accept=".json" id="restore">${document.fullscreenEnabled?btn('screen',document.fullscreenElement?'退出全屏':'全屏','secondary'):''}</div><p class="note">星岛乱斗 v1.0 · 本机自动保存，清除站点数据前请导出存档。</p>`;break
 case 'gold':case 'gems':body=`<div class="empty">${money(page==='gold'?p.coins:p.gems,page==='gems')}<h3>${page==='gold'?'完成对战和任务，获得金币购买遗物。':'完成任务、成就与赛季挑战，收集晶石解锁装扮。'}</h3><div class="row foot">${btn('quests','查看任务','secondary')}${main(page==='gold'?'shop:0':'shop:1','前往商店')}</div></div>`;break
 case 'pause':body=pause(p,p.match!,tab);break
 case 'retire':body=`<p>本场将记为失败，无法获得奖励和任务进度。</p><div class="foot row">${btn('surrender','确认认输','secondary')}${main('resume','返回战斗')}</div>`;break
 case 'restore':body=`<p>即将使用「${escapeText(imported!.name)}」的存档覆盖本机进度。此操作会替换当前对局。</p><div class="foot row">${btn('settings','取消','secondary')}${main('confirm','确认导入')}</div>`;break
 }
 return `<section class="veil"><article role="dialog" aria-modal="true" aria-label="${titles[page]}" class="panel ${['heroes','maps','shop','bag','loadout'].includes(page)?'wide':''}"><div class="paneltop"><i></i><h2>${titles[page]}</h2><i></i>${btn('close',icon('close'),'x','关闭')}</div><div class="inner">${body}</div></article></section>`
}
export function result(p:Profile,r:RecordEntry){
 return `<section class="veil result ${r.win?'win':'loss'}"><article class="panel" role="dialog" aria-modal="true" aria-label="战斗结算">
 <div class="ribbon">${icon(r.win?'trophy':'shield')}<div><h1>${r.win?'胜 利':'败 北'}</h1><strong>${arenas[r.map].name} · ${r.reason} · ${fmtTime(r.time)}</strong></div></div>
 <div class="inner">
 <div class="row between profile">${avatar(r.hero)}<div class="grow"><h3>${heroes[r.hero].name} · 精通 Lv.${mastery(p.heroXP[r.hero])}</h3><p>冒险与精通经验 +${r.xp}</p></div>${money(r.gold)}</div>
 <div class="stats row between">${stats([[`${r.kills}/${r.deaths}/${r.assists}`,'击败 / 阵亡 / 助攻'],[r.damage,'伤害'],[r.farm,'清兵'],[r.objectives,'争夺']])}</div>
 <p class="note">${r.bonus?'含今日战场首胜奖励 100 金币　':''}${r.reason==='主动认输'?'认输没有对战奖励':p.games===1?'霜雪双岛已解锁':r.win&&p.wins===2?'暮光秘境已解锁':r.win?'回到大厅领取任务和赛季奖励。':'跟随小兵推进，残血时回到蓝方星核补给。'}</p>
 <div class="row foot">${btn('home','返回大厅','secondary')}${main('start','再来一局')}</div></div></article></section>`
}

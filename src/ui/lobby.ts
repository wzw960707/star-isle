import {arenas,heroes,trails} from '../game/data'
import {type Profile,tasks,type Section} from '../profile'
import {portrait} from '../render/heroes'
import {asSvg,platform,skyArt,fortress} from '../render/island'
import {icon} from './icons'

export const escapeText=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(action:string,text:string,cls='',label='',disabled=false)=>`<button class="${cls}" type="button" data-act="${action}" ${label?'aria-label="'+label+'" title="'+label+'"':''} ${disabled?'disabled':''}>${text}</button>`
export const avatar=(hero:number)=>`<span class="avatar"><img src="${portraits[hero]}" alt="${heroes[hero].name}"></span>`
export const portraits=heroes.map((_,i)=>asSvg(portrait(i,'profile','avatar')))
export const dolls=heroes.map((_,i)=>asSvg(portrait(i,'sprite','sprite')))
const sky=asSvg(skyArt())
export function panorama(i:number){
 return `<div class="land land${i}"><svg viewBox="0 0 340 110" preserveAspectRatio="xMidYMid slice">
 <path d="M0 49Q15 24 29 41Q38 3 68 32Q102 7 122 43Q149 36 171 53Q202 20 248 53Q301 16 346 10V116H0" fill="#fffcee" opacity=".8"/>
 <path d="M0 47L39 63L75 47L104 65L165 30L200 62L247 30L281 60L343 24V112H0" fill="#69bcd0"/>
 <path d="M0 80L56 54L111 84L193 54L298 98L347 65V110H0" fill="#398a9b"/>
 <g transform="translate(249 85)scale(.26)">${fortress()}</g>
 <path d="M160 120L201 85L248 77L276 82L307 60L349 66V111" fill="#327168"/>
 <path d="M192 94L212 76L271 75L294 58L341 42L346 67L301 69L283 86L230 83Z" fill="#93db51"/>
 <path d="M232 83L230 111H242L244 82Z" fill="#8affff"/>
 <path d="M307 69L319 12L341 78M288 78L306 34L312 72" fill="#147678"/>
 </svg></div>`
}
function menu(action:string,label:string,image:string,alert=false){
 return btn(action,`${icon(image)}<span>${label}</span>${alert?'<i class="badge"></i>':''}`,'menu')
}
export const wallet=(p:Profile)=>`<div class="wallet">${btn('gold',icon('coin')+p.coins.toLocaleString('en-US')+'<i>'+icon('plus')+'</i>','money','金币获取方式')}${btn('gems',icon('gem')+p.gems.toLocaleString('en-US')+'<i>'+icon('plus')+'</i>','money','晶石获取方式')}</div>`
export const heroStage=(p:Profile)=>{
 const h=heroes[p.hero]
 return `<div class="display" style="--aura:${trails[p.trail].color}">
 <div class="pedestal">${platform()}</div>
 <div class="fx-shadow"></div>
 ${Array.from({length:18},(_,i)=>`<i class="mote" style="left:${8+i*43%84}%;bottom:${13+i*7%40}%;animation-delay:-${i*.37}s"></i>`).join('')}
 ${btn('pose',portrait(p.hero,'lead'),'doll','与'+h.name+'互动')}
 ${btn('prev',icon('left'),'flip prev','上一位英雄')}${btn('next',icon('right'),'flip next','下一位英雄')}
 ${btn('heroes','<small>'+h.role+'</small><strong>'+h.name+'</strong>'+icon('info'),'nameplate','英雄详情')}
 </div>`
}
export function lobby(p:Profile){
 const ready=(t:Section)=>tasks(p,t).some(r=>r.ready)
 const a=arenas[p.map]
 return `<section class="home">
 <img alt="" class="sky" src="${sky}"><div class="shade"></div>
 <div class="sunfleck"></div>
 <div id="platform">${heroStage(p)}</div>
 <header>${btn('profile',avatar(p.hero)+`<span class="level">Lv.${1+Math.floor(p.xp/300)}</span><span class="player-name">${escapeText(p.name)}</span><span class="rail"><i style="width:${p.xp%300/3}%"></i></span>`,'account','冒险家资料')}
 <div class="topright">${wallet(p)}
 ${btn('guide',icon('help'),'round','新手指引')}${btn('sound',icon(p.settings.music||p.settings.sfx?'volume':'mute'),'round','声音开关')}${btn('settings',icon('settings'),'round','设置')}</div></header>
 <nav class="side">${menu('quests','任务','task',ready('day')||ready('week'))}${menu('achievements','成就','trophy',ready('achievements'))}${menu('season','赛季','season',ready('season'))}</nav>
 <div class="footer-shade"></div>
 <nav class="dock">${menu('heroes','英雄','hero')}${menu('loadout','备战','gear')}${menu('bag','背包','bag')}${menu('shop','商店','shop')}${menu('history','战绩','book')}</nav>
 <div class="playarea">
 ${btn('maps',panorama(p.map)+`<span class="maplabel"><strong>${a.name}</strong><small>3v3 · ${a.mode}</small></span><i>${icon('swap')}</i>`,'mapbtn','切换战场')}
 ${btn('start',icon('gear')+'<strong>'+(p.match?'继续战斗':'开始战斗')+'</strong>','start')}
 </div>
 </section>`
}

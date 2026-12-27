// The canvas keeps a stable logical viewport while the simulation uses a larger world.
// Keeping W/H unchanged preserves the public rendering/test contract.
export const W = 1280, H = 720, MID = H/2
export const WORLD_W = 2400, WORLD_H = 1200, WORLD_MID = WORLD_H/2, STEP = 1/30
export const heroes = [
 {name:'赤焰',title:'焰尾剑士',role:'战士',animal:'fox',color:'#ff8547',hp:1140,speed:163,range:94,attack:76,interval:.66,
  style:'贴身连斩，护盾反打',skills:[
   ['流火斩',4,'向前突进 144 距离，斩击沿途敌人。贴身施放可停在目标身前。'],
   ['赤焰守护',9,'获得持续 3 秒的护盾，震退周围敌人并造成伤害。'],
   ['烈日风暴',21,'连续 6 次回旋斩击，期间可以移动并回复生命。']
 ]},
 {name:'铃羽',title:'逐风游侠',role:'射手',animal:'bunny',color:'#33c793',hp:795,speed:171,range:229,attack:62,interval:.62,
  style:'穿透齐射，灵活拉扯',skills:[
   ['贯风箭',4,'射出一支穿透箭，命中一条直线上的敌人并减速。'],
   ['跃风步',8,'向目标反方向跳跃，击退近身敌人并短暂提升移速。'],
   ['千羽箭雨',20,'在目标区域降下 6 波箭雨，持续伤害并减速敌人。']
 ]},
 {name:'星璃',title:'月辉术师',role:'法师',animal:'cat',color:'#ab83ff',hp:880,speed:155,range:196,attack:69,interval:.82,
  style:'范围控制，治愈同伴',skills:[
   ['星芒坠',4.5,'短暂预警后引爆目标附近区域，造成伤害和短暂眩晕。'],
   ['月光泉',10,'为自己和附近的友军回复生命，并赋予短暂护盾。'],
   ['星海引力',23,'在目标区域连续牵引敌人，最后引爆星辰造成眩晕。']
 ]}
] as const
export const arenas = [
 {name:'浮空峡谷',mode:'经典推塔',goal:'护送小兵，摧毁敌方星核',rule:'摧毁外塔后才能攻击星核。单独占据发光星坛 4 秒，召来一名攻城卫士。超时比较建筑总生命。',time:210,limit:0,level:'入门',accent:'#2a9b79',gold:120,require:'默认开放',ai:.84},
 {name:'霜雪双岛',mode:'双坛争夺',goal:'抢占上下两坛，率先取得 100 分',rule:'上下两座星坛各需 4 秒占领。每座每秒 1 分，双方在场时暂停得分。被夺取前持续生效。摧毁星核也能获胜。',time:190,limit:100,level:'进阶',accent:'#3180c0',gold:150,require:'完成 1 场对战',ai:.94},
 {name:'暮光秘境',mode:'守卫狩猎',goal:'击败守卫或敌方英雄，先得 12 分',rule:'守卫在上、下方交替出现。躲开红圈，最后一击得 4 分并强化全队 16 秒。每击败一名英雄得 1 分，也能直接破核。',time:210,limit:12,level:'挑战',accent:'#9259ca',gold:180,require:'获得 2 场胜利',ai:1}
] as const
export const relics = [
 {name:'星辉护符',icon:'shield',desc:'最大生命 +15%',cost:0},
 {name:'破晓之刃',icon:'blade',desc:'普通攻击伤害 +16%',cost:680},
 {name:'轻风之靴',icon:'boot',desc:'移动速度 +13%',cost:680},
 {name:'秘法沙漏',icon:'hourglass',desc:'技能冷却缩短 13%',cost:980},
 {name:'绯红之心',icon:'heart',desc:'普攻命中非建筑时回复 16% 伤害的生命',cost:1080},
]
export const talents = [
 {name:'复苏',desc:'脱战 4 秒后，每秒回复 3% 生命',icon:'heart'},
 {name:'强攻',desc:'连续普攻中，每第 4 击造成 60% 额外伤害',icon:'blade'},
 {name:'先机',desc:'开局及复活时获得 25% 生命的护盾，持续 18 秒',icon:'shield'}
]
export const trails = [
 {name:'晨星',color:'#ffe38d',cost:0},
 {name:'碧海',color:'#49fff2',cost:60},
 {name:'桃樱',color:'#ff89d8',cost:70},
 {name:'幻紫',color:'#b593ff',cost:95}
]
export type ItemStat = 'attack'|'speed'|'crit'|'ability'|'haste'|'health'|'armor'|'move'
export interface ShopItem {name:string;icon:string;cost:number;desc:string;stats:Partial<Record<ItemStat,number>>}
export const shopItems:ShopItem[] = [
 {name:'长剑',icon:'blade',cost:350,desc:'攻击力 +18',stats:{attack:18}},
 {name:'狂热短刃',icon:'blade',cost:650,desc:'攻击力 +12，攻速 +12%',stats:{attack:12,speed:.12}},
 {name:'暴风大剑',icon:'blade',cost:900,desc:'攻击力 +38',stats:{attack:38}},
 {name:'法力宝珠',icon:'gem',cost:400,desc:'法强 +24，技能急速 +8%',stats:{ability:24,haste:.08}},
 {name:'秘法之书',icon:'hourglass',cost:800,desc:'法强 +48，技能急速 +12%',stats:{ability:48,haste:.12}},
 {name:'守护铠甲',icon:'shield',cost:600,desc:'生命 +220，护甲 +18',stats:{health:220,armor:18}},
 {name:'巨人腰带',icon:'heart',cost:900,desc:'生命 +420',stats:{health:420}},
 {name:'疾行之靴',icon:'boot',cost:500,desc:'移动速度 +15%',stats:{move:.15}},
 {name:'无尽星刃',icon:'blade',cost:1250,desc:'攻击力 +45，暴击 +20%',stats:{attack:45,crit:.2}},
 {name:'星界护符',icon:'star',cost:1100,desc:'法强 +35，技能急速 +18%',stats:{ability:35,haste:.18}}
]
export const skillKeys = ['Q','E','R'] as const
export const fmtTime = (n:number) => [Math.floor(n/60),Math.floor(n%60)].map(v=>String(Math.max(0,v)).padStart(2,'0')).join(':')
export const mastery = (xp:number) => Math.floor(Math.sqrt(xp/100))+1

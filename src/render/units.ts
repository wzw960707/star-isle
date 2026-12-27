import {color,structure,type Unit} from '../game/state'
import {circle,crystal,label,line,oval,poly,star,TAU,type Ctx} from './paint'
import {dolls} from '../ui/lobby'

const art=dolls.map(src=>{const img=new Image();img.src=src;return img})
const navy='#1c2b4b'
function fort(c:Ctx,u:Unit,time:number){
 const fill=color(u.team),deep=u.team?'#ab2550':'#2953a7',core=u.kind==='core'
 c.scale(core?1.28:1,core?1.22:1)
 if(!u.hp){
  oval(c,0,0,45,23,'#736750')
  for(let i=-1;i<2;i++)poly(c,'#a69a80',[i*27-13,4,i*27-10,-13-i*i*5,i*27+10,-8,i*27+12,11],navy)
  return
 }
 c.translate(0,-6)
 for(let j=0;j<3;j++){
  const y=-j*11
  oval(c,0,y,48-j*4,22-j*2,['#61768c','#ddb04d','#ffedb2'][j],navy,3)
 }
 if(!core){
  poly(c,'#fff3ca',[-35,-20,-24,-66,24,-66,35,-20,0,-10],navy,3)
  poly(c,'#91a7b8',[4,-66,24,-66,33,-21,4,-13])
  poly(c,deep,[-15,-48,0,-38,16,-48,13,-22,0,-13,-12,-22],navy)
  star(c,0,-29,10,'#fada64')
  oval(c,0,-56,41,17,deep,navy,3)
  oval(c,0,-65,45,17,'#ffcf55',navy,3)
  oval(c,0,-68,34,12,deep,navy,2)
 }else oval(c,0,-23,32,14,deep,navy)
 const y=core?-49:-90
 for(const d of [-1,1]){
  poly(c,'#ffc547',[d*21,y+37,d*46,y-4,d*34,y+4,d*35,y-24,d*14,y+16],navy,3)
  line(c,d*20,y+15,d*32,y-10,'#fff3a2',4)
 }
 crystal(c,0,y+Math.sin(time*2)*5,core?33:27,fill,deep)
}
function minion(c:Ctx,u:Unit){
 const fill=color(u.team),deep=u.team?'#b83350':'#2559b9',elite=u.kind!=='soldier'
 c.scale(u.radius/17,u.radius/17)
 for(const d of [-1,1])oval(c,9*d,0,7,6,'#573955',navy)
 oval(c,0,-11,15,12,deep,navy)
 if(u.kind==='elite'){
  line(c,19,-2,23,-34,navy,6);line(c,19,-2,23,-34,'#ffc647',3)
  crystal(c,23,-34,9,fill,navy)
 }else{
  poly(c,'#f4fbff',[20,-9,16,-36,22,-47,28,-36,25,-10],navy)
  line(c,15,-10,29,-11,'#684335',7);line(c,16,-11,28,-12,'#ffce51',3)
 }
 oval(c,0,-23,19,17,fill,navy,2.5)
 oval(c,4,-20,15,10,navy)
 for(const d of [-1,1])oval(c,6+d*6,-20,2,4,'#ffff95')
 poly(c,deep,[-17,-27,-20,-37,-6,-34,2,-46,11,-34,19,-37,17,-27,4,-24],navy)
 star(c,3,-33,7,elite?'#ffdf47':'white')
 if(elite){
  oval(c,-13,-11,11,12,deep,navy);star(c,-13,-11,8,'#fff285')
 }
}
function boss(c:Ctx,time:number){
 const b=Math.sin(time*2)*3
 oval(c,0,-34,41,38,'#65489d',navy,4)
 for(const d of [-1,1]){
  crystal(c,35*d,-54,30,'#fd8dee','#7234b1')
  poly(c,'#7258a9',[28*d,-35,45*d,-52+b,65*d,-30+b,61*d,-5,38*d,3,28*d,-7],navy,4)
  line(c,37*d,-15,56*d,-24,'#ffa850',6)
 }
 poly(c,'#a27bc8',[-30,-36,-21,-69,0,-79,22,-70,30,-36,0,-19],navy,4)
 poly(c,navy,[-23,-53,0,-46,23,-53,20,-36,0,-29,-21,-36])
 for(const d of [-1,1])line(c,d*7,-39,d*16,-44,'#ffbc44',5)
 crystal(c,0,-68,15,'#fff17e','#dd4e2b')
 star(c,0,-15,11,'#ffcd51')
}
export function drawTurretRange(c:Ctx,u:Unit,alert=false){
 if(u.kind!=='tower'||u.hp<=0)return
 c.save();c.setLineDash(alert?[10,7]:[5,9]);c.globalAlpha=alert?.72:.28;c.beginPath();c.arc(u.x,u.y,u.range,0,TAU);c.strokeStyle=alert?'#ff3f4f':'#dff8ff';c.lineWidth=alert?5:2;c.stroke();c.setLineDash([]);c.restore()
}
export function drawUnit(c:Ctx,u:Unit,time:number,motion:boolean,locked:boolean,visible=true){
 const player=u.id===1,hero=u.kind==='hero',building=structure(u)
 if(!visible||!u.hp&&!building)return
 const team=color(u.team),r=u.radius,moving=u.vx||u.vy
 const bob=motion?(moving?Math.sin(time*17+u.id)*3:Math.sin(time*3+u.id)*1.6):0
 const swing=motion?Math.sin(u.swing/.3*Math.PI):0
 c.save();c.translate(Math.round(u.x),Math.round(u.y));if(u.hidden)c.globalAlpha=.48
 oval(c,2,4,r*1.35,r*.62,'#1a295558')
 if(player||locked)oval(c,0,0,r*1.6,r*.8,player?'#fff77d44':'#ff5b2644',player?'#fffa74':'#ff5353',3)
 if(hero&&u.team===1){oval(c,0,3,r*1.5,r*.82,'#ff3f5945','#ff667f',3);poly(c,'#b52f55',[-r*.8,-r*.25,-r*1.35,r*1.5,0,r*.86,r*1.35,r*1.5,r*.8,-r*.25],'#ffb0ad',2)}
 c.save()
 if(!building){
  c.translate(u.facing*(swing*8-(motion&&u.hurt>0?4:0)),bob)
  c.rotate((moving?bob*.024:0)+swing*u.facing*.19)
 }
 if(building)fort(c,u,time)
 else if(hero){
  const img=art[u.hero],w=player?107:94
  c.scale(-u.facing,1)
  if(img.naturalWidth)c.drawImage(img,-w/2,-w*.86,w,w*.94)
 }else if(u.kind==='boss')boss(c,time)
 else{c.scale(u.facing,1);minion(c,u)}
 if(u.hurt>.08&&motion)star(c,0,-r,r*.88,'#ffffffba')
 c.restore()
 if(!u.hp){c.restore();return}
 if(u.ward>0&&u.shield>0)oval(c,0,-35,45,49,'#b0fbff26','#9dfdff',2.5)
 if(u.stun>0)for(let j=0;j<3;j++)star(c,Math.cos(j*2.1+time*4)*22,-80+Math.sin(j*2.1+time*4)*6,7,'#ffe43c','#93502c',5)
 const y=building?(u.kind==='tower'?-140:-119):hero?(player?-104:-92):u.kind==='boss'?-108:-r*3-7
 const w=hero?60:building?95:u.kind==='boss'?106:r*1.9,h=hero||building||u.kind==='boss'?9:5
 c.fillStyle=navy;c.beginPath();c.roundRect(-w/2-2,y-2,w+4,h+4,3);c.fill()
 c.fillStyle=player?'#92f85b':team;c.fillRect(-w/2,y,w*Math.max(0,u.hp/u.max),h)
 c.fillStyle='#fff6';c.fillRect(-w/2,y,w*Math.max(0,u.hp/u.max),h/3)
 if(u.shield>0){c.fillStyle='#fffa96';c.fillRect(-w/2,y+h-3,w*Math.min(1,u.shield/u.max),3)}
 if(hero){
  circle(c,-w/2-6,y+4,10,navy,player?'#ffec73':team)
  label(c,String(u.level),-w/2-6,y+5,12)
 }
 if(u.kind==='boss')label(c,'星岩守卫',0,y-12,16,'#ffe572')
 if(player){
  const t=y-14+Math.cos(time*4)*3
  poly(c,'#ffea34',[-11,t-5,0,t-1,11,t-5,0,t+9],navy,2.5)
 }
 if(locked){c.setLineDash([6,6]);c.beginPath();c.arc(0,-r,r+8,0,TAU);c.strokeStyle='#fff494';c.stroke();c.setLineDash([])}
 c.restore()
}

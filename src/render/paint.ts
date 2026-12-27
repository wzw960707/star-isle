import {WORLD_H,WORLD_MID,WORLD_W} from '../game/data'

export type Ctx=CanvasRenderingContext2D
export const TAU=2*Math.PI
export function oval(c:Ctx,x:number,y:number,w:number,h:number,fill:string,stroke='',lw=2) {
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=fill;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
export function circle(c:Ctx,x:number,y:number,r:number,fill:string,stroke='',lw=2){oval(c,x,y,r,r,fill,stroke,lw)}
export function poly(c:Ctx,fill:string,p:number[],stroke='',lw=2){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i+1<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fillStyle=fill;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
export function line(c:Ctx,x:number,y:number,a:number,b:number,color:string,w:number){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
export function label(c:Ctx,s:string,x:number,y:number,size:number,color='#fff'){
 c.font='900 '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.strokeStyle='#142741';c.lineWidth=3.5;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
export function star(c:Ctx,x:number,y:number,r:number,fill:string,stroke='',n=4){
 const p:number[]=[]
 for(let i=0;i<2*n;i++){
  const a=i*Math.PI/n,k=i%2?r*.42:r;p.push(x+Math.sin(a)*k,y-Math.cos(a)*k)
 }
 poly(c,fill,p,stroke)
}
export function crystal(c:Ctx,x:number,y:number,r:number,fill:string,deep:string){
 poly(c,fill,[x,y-r,x+r*.65,y-r*.12,x+r*.48,y+r*.53,x,y+r,x-r*.5,y+r*.53,x-r*.65,y-r*.12],deep,3)
 poly(c,'#ffffffa6',[x,y-r*.91,x-r*.17,y,x-r*.61,y-r*.12])
 poly(c,deep,[x-r*.17,y,x+r*.62,y-r*.1,x,y+r*.96])
 poly(c,'#ffffff70',[x-r*.17,y,x+r*.52,y+r*.14,x,y+r*.96])
 star(c,x-r*.32,y-r*.49,r*.27,'#fff')
}
export function makeTerrain(map:number,dpr=1){
 const canvas=document.createElement('canvas')
 const ratio=1.45*Math.min(2,Math.max(1,dpr))
 canvas.width=Math.ceil(WORLD_W*ratio);canvas.height=Math.ceil(WORLD_H*ratio)
 const c=canvas.getContext('2d')!
 c.scale(ratio,ratio)
 c.lineJoin='round';c.lineCap='round'
 let seed=377
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const grass=[['#82c95b','#a8de5c','#6ec457','#4ea555','#e0f580','#236d65'],['#a2dbf4','#ecfdff','#8cc7ee','#629ec9','#fff','#436bb4'],['#8379be','#aca1df','#8885ca','#5e599a','#ffbfea','#493579']][map]
 const rock=[['#447876','#829985','#a8af82','#e5dea3','#f6ecc4'],['#5471ae','#8fc1dc','#acdae9','#e1f5ff','#fff'],['#4b4279','#7467a4','#9886bb','#c5afd9','#f0dbf1']][map]
 const tile=(x:number,y:number,w:number,h:number,i:number)=>{
  const r=3+rand()*7
  poly(c,rock[i],[x+r,y,x+w-6,y+1,x+w,y+7,x+w-1,y+h-4,x+w-6,y+h,x+6,y+h,x,y+h-8,x,y+6],rock[2],1)
  line(c,x+r,y+2,x+w-6,y+2,'#ffffff58',3)
  if(rand()<.28)poly(c,rock[2],[x+w/3,y+h,x+w/3+10,y+h-10,x+w/3+7,y+h])
 }
 c.fillStyle=grass[0];c.fillRect(0,0,WORLD_W,WORLD_H)
 for(let i=0;i<400;i++){
  c.globalAlpha=.14+rand()*.22
  oval(c,rand()*WORLD_W,rand()*WORLD_H,30+rand()*84,12+rand()*43,grass[i%3+1])
 }
 c.globalAlpha=1
 for(let i=0;i<2050;i++){
  const x=rand()*WORLD_W,y=rand()*WORLD_H,s=3+rand()*6
  poly(c,grass[2+i%3]+'96',[x-s,y,x-s*1.5,y-s,x,y-2,x+2,y-s,x+s,y-s*.7,x+s*.5,y])
  if(i%5===0)circle(c,x+6,y+2,1.8,map===2?'#ffb9ff':i%10?'#fff9d9':'#fff35a')
 }
 // Low garden walls around the only lane. Thin tile joints preserve spell contrast.
 for(const sign of [-1,1]){
  const y=WORLD_MID+sign*92
  for(let i=0;i<32;i++){
   c.fillStyle=grass[3];c.fillRect(i*40,y-6,40,22)
   tile(i*40,y-9,40,19,rand()<.24?2:3)
  }
 }
 for(let j=0;j<4;j++){
   for(let i=-1;i<31;i++)tile(i*80+(j%2)*40,WORLD_MID-82+j*41,80,41,rand()<.28?4:3)
 }
 for(let i=0;i<100;i++){
  const x=rand()*WORLD_W,y=WORLD_MID+(i%2?1:-1)*(87+rand()*25)
  oval(c,x,y,8+rand()*21,4+rand()*9,grass[i%3])
 }
 for(let i=0;i<2;i++){
  for(const x of [118,363]){
   const px=i?WORLD_W-x:x,r=x===118?99:68
   circle(c,px,WORLD_MID+6,r,rock[0])
   circle(c,px,WORLD_MID,r,rock[2],rock[1],3)
   circle(c,px,WORLD_MID,r*.86,rock[3],rock[4],5)
   circle(c,px,WORLD_MID,r*.73,rock[4],i?'#ed8966':'#50bdd1',5)
   for(let i=0;i<12;i++){
    const a=i*TAU/12;line(c,px+Math.cos(a)*r*.82,WORLD_MID+Math.sin(a)*r*.82,px+Math.cos(a)*r,WORLD_MID+Math.sin(a)*r,rock[1],2)
   }
  }
 }
 // Layered river gorge. The banks, current and bridge stones give the lane a
 // readable elevation break instead of a field of repeated circles.
 c.save();
 c.fillStyle=map===1?'#558dc2':map===2?'#4e3f83':'#237f91';
 c.beginPath();c.moveTo(1080,0);c.bezierCurveTo(1150,180,1128,330,1180,470);c.bezierCurveTo(1230,600,1125,760,1185,905);c.bezierCurveTo(1230,1010,1130,1120,1090,1200);c.lineTo(1310,1200);c.bezierCurveTo(1365,1090,1260,1010,1315,900);c.bezierCurveTo(1380,760,1265,600,1320,470);c.bezierCurveTo(1375,320,1300,150,1320,0);c.closePath();c.fill();
 c.strokeStyle='#c6d18f';c.lineWidth=18;c.stroke();c.strokeStyle='#e7e6ae';c.lineWidth=5;c.stroke();
 for(let y=46;y<1180;y+=48){const x=1200+Math.sin(y*.018)*70;c.globalAlpha=.45;line(c,x-48,y,x+35,y+10,'#9ff8e9',4);line(c,x-12,y+17,x+57,y+22,'#d6ffff',2)}
 for(let i=0;i<34;i++){
  const y=18+i*35+(i%3)*7,x=1080+(i%2?1:-1)*(78+Math.sin(i*2.7)*18)
  c.globalAlpha=.72;oval(c,x,y,5+rand()*8,3+rand()*4,rock[(i+1)%rock.length],rock[1],1.5)
  c.globalAlpha=.28;line(c,x-3,y-1,x+5,y+2,'#f5ffff',1.5)
 }
 for(const lotus of [{x:1148,y:210},{x:1264,y:756},{x:1154,y:1045}]){
  c.globalAlpha=.68;c.fillStyle='#8ee6c9';c.beginPath();c.ellipse(lotus.x,lotus.y,19,8,-.18,0,TAU);c.ellipse(lotus.x+11,lotus.y+3,15,7,.46,0,TAU);c.fill();c.globalAlpha=.9;circle(c,lotus.x+2,lotus.y-2,4,'#ffe894','#d48568',1)
 }
 c.globalAlpha=1;
 for(const y of [285,600,915]){c.fillStyle='#9d9274';c.fillRect(1080,y-36,240,72);for(let i=0;i<8;i++){const x=1090+i*30;tile(x,y-32,27,64,i%3);}}
 c.restore();
 // Raised jungle cliffs and hand-laid stone walls.
 for(const w of [{x:475,y:420,w:250,h:38},{x:475,y:780,w:250,h:38},{x:1925,y:420,w:250,h:38},{x:1925,y:780,w:250,h:38},{x:875,y:330,w:42,h:230},{x:1525,y:870,w:42,h:230}]){
  c.save();c.translate(w.x,w.y);c.fillStyle='#35535a88';c.beginPath();c.roundRect(-w.w/2+6,-w.h/2+9,w.w,w.h,10);c.fill();c.fillStyle='#778978';c.strokeStyle='#d3c795';c.lineWidth=3;c.beginPath();c.roundRect(-w.w/2,-w.h/2,w.w,w.h,9);c.fill();c.stroke();
  for(let x=-w.w/2+12;x<w.w/2-4;x+=28){line(c,x,-w.h/2+5,x+6,w.h/2-5,'#536b6a',2);line(c,x+4,-w.h/2+8,x+18,-w.h/2+3,'#e8dda8',2)}c.restore()
 }
 // Fountain rune stones and cracks around both team nexuses.
 for(const x of [118,2282]){c.save();c.translate(x,WORLD_MID);c.globalAlpha=.9;for(let i=0;i<3;i++){const a=i*TAU/3;c.save();c.translate(Math.cos(a)*105,Math.sin(a)*105);poly(c,'#6a7e84',[-13,25,-19,-6,-7,-31,12,-22,18,12], '#e5d9a1',2);line(c,-8,-8,8,10,'#b5ecdb',2);c.restore()}c.restore()}
 circle(c,WORLD_W/2,WORLD_MID,90,rock[3],rock[2],4);circle(c,WORLD_W/2,WORLD_MID,70,rock[4],rock[2],3)
 star(c,WORLD_W/2,WORLD_MID,68,rock[3],rock[2],8);star(c,WORLD_W/2,WORLD_MID,49,rock[4])
 for(const y of [175,545]){
  circle(c,WORLD_W/2,y+4,93,rock[0]);circle(c,WORLD_W/2,y,91,rock[1],rock[2],3)
  circle(c,WORLD_W/2,y,78,grass[3],rock[3],4)
  circle(c,WORLD_W/2,y,68,grass[2],rock[2],2)
  for(let i=0;i<16;i++){
   const a=i*TAU/16,x=WORLD_W/2+Math.cos(a)*84,b=y+Math.sin(a)*84
   star(c,x,b,i%4?5:10,i%4?rock[3]:rock[4],rock[1])
  }
  star(c,WORLD_W/2,y,50,grass[1],grass[3],5)
  if(map===2)for(let i=0;i<10;i++)crystal(c,WORLD_W/2+(i-5)*26,y+(y===285?-85:85)+rand()*16,10+rand()*21,'#efa1ff','#7947be')
 }
 function tree(x:number,y:number,s:number){
  c.save();c.translate(x,y);c.scale(s,s)
  oval(c,9,16,62,37,'#12375446')
  if(map===1){
   for(let j=0;j<3;j++){
    const k=1-j*.21,b=25-j*30
    poly(c,grass[5],[-48*k,b-10,0,b-72,48*k,b-10,24*k,b-1,0,b+8,-22*k,b-2])
    poly(c,grass[1],[-48*k,b-14,0,b-75,43*k,b-17,20*k,b-18,19*k,b-7,-7*k,b-13,-22*k,b-8,-18*k,b-20])
   }
  }else for(let j=0;j<10;j++){
   const a=j*2.45,h=40-j*3,x=Math.sin(a)*h,y=Math.cos(a)*h-j*4
   circle(c,x+5,y+8,27,grass[5]);circle(c,x,y+2,27,grass[3]);circle(c,x-3,y-6,21,grass[0]);oval(c,x-6,y-16,16,9,grass[1])
   circle(c,x-15,y-14,5,grass[4])
  }
  c.restore()
 }
 for(let i=0;i<26;i++){
  tree(i*54,24+rand()*23,.6+rand()*.54);tree(i*54,WORLD_H-6+rand()*22,.67+rand()*.75)
 }
 for(let i=0;i<18;i++){tree(-11,70*i,.64+rand()*.3);tree(WORLD_W+14,i*70,.63+rand()*.3)}
 return canvas
}

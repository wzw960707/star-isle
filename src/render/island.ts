// The distant islands are painted once at viewport resolution. Only the foreground ornaments move.
const band=(id:string,...stops:string[])=>`<linearGradient id="${id}" x2="0%" y2="100%">${stops.map((s,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${s}"/>`).join('')}</linearGradient>`
function random(seed:number){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
}
function repeat(n:number,f:(i:number)=>string){return Array.from({length:n},(_,i)=>f(i)).join('')}
const wrap=(x:number,y:number,k:number,s:string)=>`<g transform="translate(${x} ${y})scale(${k})">${s}</g>`
function clouds(x:number,y:number,k:number,flip=1){
 return `<g transform="translate(${x} ${y})scale(${k*flip} ${k})">
 <path d="M-384 48Q-333-12-279 12Q-245-68-170-58Q-152-123-111-125Q-47-232 75-175Q127-159 140-104Q217-110 245-35Q304-43 344 24Q402-6 460 57L315 85L-347 90Z" fill="url(#cloud)"/>
 <path d="M-311 24Q-256 8-229 39Q-218-42-118-47Q-102-119-39-94Q-13-134 41-91Q121-91 109-32Q157-46 181 8Q291-2 308 51Q362 17 383 59L296 76L104 72L-23 103L-259 76Z" fill="url(#cloudBottom)"/>
 <path d="M-140-76Q-92-148-37-117Q1-159 57-142Q5-155-29-108Q-95-140-140-76M99-49Q151-72 176-16Q143-64 99-49" fill="#fff"/>
 <ellipse cx="-228" cy="-64" rx="16" ry="6" fill="#fff"/><ellipse cx="234" cy="-59" rx="24" ry="9" fill="#fff"/>
 </g>`
}
function tower(x:number,y:number,k:number,roof:string,flag=false){
 return wrap(x,y,k,`<path d="M-28 1V-126H28V1Z" fill="#fff7d6"/><path d="M3-126H28V0H3Z" fill="#95c7db"/><path d="M20-126H27V0H20Z" fill="#6ba3c8"/>
 <path d="M-34-101H34L30-91L24-86H-24L-30-91Z" fill="#c1dddb"/>
 <path d="M-34-100H33L31-94H-32Z" fill="#fff4bb"/>
 <path d="M-28-66H28V-61H-28Z" fill="#b0d2d6"/>
 <path d="M-13-69V-84Q-8-95-3-84V-69ZM9-69V-84Q15-95 19-84V-69ZM-8-17V-47Q0-62 8-47V-17Z" fill="#3576ab"/>
 <path d="M-43-99Q-18-117 0-202Q14-132 43-99Z" fill="${roof}"/>
 <path d="M-43-99Q-18-117 0-202L-12-99Z" fill="#63e4ff"/>
 <path d="M11-99L0-202Q14-132 43-99Z" fill="#3457ab"/>
 <path d="M-42-101H43L38-96H-38ZM-20-132H19L16-129H-18ZM-6-172L0-207L6-172Z" fill="#ffcf5a"/>
 ${flag?'<path d="M0-191V-239" stroke="#bd8747" stroke-width="3"/><path d="M0-239Q16-248 38-234L65-226Q42-215 21-221L1-222" fill="#fc6754"/><circle cy="-238" r="4" fill="#ffe05e"/>':''}`)
}
export function fortress(){
 return tower(-55,0,.86,'#3995e7')+tower(61,6,.86,'#3995e7')+tower(0,-16,1.22,'#1b81d0',true)+
 `<path d="M-103-88H99V10H-103Z" fill="#d2e5dc"/><path d="M-96-85V8H96V-85L62-56H-64Z" fill="#86b6cd"/>
 <path d="M-73 3V-71L0-132L75-71V3Z" fill="#fff1c9"/><path d="M13-111L67-68V0H27V-58Z" fill="#a4cbd2"/>
 <path d="M-82-65L0-144L85-65L59-71L0-126L-62-69Z" fill="#2b73c6"/>
 <path d="M-24 4V-33Q-22-57 0-64Q23-52 25-33V4Z" fill="#4480a8"/>
 <path d="M0-112L11-91L0-74L-11-91Z" fill="#ffbb2d"/>
 `+tower(-106,18,.62,'#218ad8',true)+tower(106,18,.62,'#3185d2')+tower(-52,18,.45,'#2468be')+tower(53,18,.45,'#3185d2')
}
function bush(x:number,y:number,s:number,lite=false){
 const colors=lite?['#579f4a','#84c446','#c2ed53','#ecfa93']:['#157677','#22946a','#58bc54','#9dda53']
 return wrap(x,y,s,`<path d="M-60 18Q-79-12-44-28Q-26-72 18-53Q57-58 54-21Q83 1 53 23Z" fill="${colors[0]}"/>
 <path d="M-58-3Q-62-28-43-23Q-28-69 14-52Q50-58 53-25L42-31L48-12L28-17Q13 4-3-5Q-27 14-40 0L-52 13Z" fill="${colors[1]}"/>
 <path d="M-48-24L-31-35Q-25-62 11-53Q46-55 49-30L31-37L36-25L7-35L-2-20L-21-25L-33-18Z" fill="${colors[2]}"/>
 <path d="M-36-33Q-21-65 11-51L-1-49L9-43L-13-46L-22-38Z" fill="${colors[3]}"/>`)
}
function isle(x:number,y:number,k:number,kind=0){
 const rand=random(182+kind)
 const rock=`<path d="M-185 1L-156 53L-119 63L-93 128L-55 140L-17 196L20 176L38 151L53 154L76 110L118 101L145 57L166 55L186 4Z" fill="url(#crag)"/>
 <path d="M-182 10L-151 47L-99 51L-87 107L-43 140L-31 83L-4 54L20 93L76 66L85 95L127 68L144 10Z" fill="#479aa2"/>
 <path d="M-171 14L-152 43L-118 49L-132 18ZM-114 31L-93 114L-72 124L-77 71L-65 47L-37 55L-55 20ZM-43 119L-30 154L-14 169L-23 92ZM-10 56L7 130L25 102L8 72L12 22ZM44 65L77 105L92 44L75 54L72 27Z" fill="#63b5af"/>
 <path d="M-193-2L-163-21L-129-15L-79-22L-17-14L39-32L84-19L140-21L193-3L174 21L136 24L129 45L108 31L76 42L66 21L42 31L21 18L-16 44L-48 25L-68 62L-83 47L-99 18L-129 36L-162 29Z" fill="#31966a"/>`
 const trees=repeat(13,i=>bush(-163+i*28,-8-rand()*16,.26+rand()*.45,i%3===0))
 const grass=repeat(17,i=>bush(-177+i*22,-3+rand()*12,.18+rand()*.3,true))
 const falls=repeat(2,i=>wrap(i?83:-89,14,i?.72:1,`<path fill="url(#fall)" d="M-14 0Q-8-6 14 0L9 253L-29 261Q-10 87-14 0Z"/>
 <path fill="url(#foam)" d="M-12 0L-13 192L-4 78L-7-2L11 1L5 160L17 227L14-2Q0-9-12 0Z"/>`))
 const building=kind===1?fortress():kind===2?tower(-23,-9,.64,'#45adec',true)+tower(26,0,.48,'#4581d0'):''
 return wrap(x,y,k,rock+trees+building+grass+falls)
}
function ground(){
 const rand=random(38)
 let s=`<path fill="url(#sod)" d="M0 519L254 581L515 558L734 603L998 566L1169 596L1405 553L1600 568V930H0Z"/>`
 s+=repeat(42,i=>bush(i*41,608+rand()*36-(i<10||i>29?rand()*79:0),.5+rand()*.72,i%3!==0))
 s+='<path d="M0 615Q356 659 523 611Q798 575 1081 613Q1283 649 1600 601V925H0Z" fill="url(#grass)"/>'
 s+=repeat(260,()=>{
  const x=rand()*1600,y=621+rand()*310
  const fill=['#75ba2f','#cef646','#409e4d','#f3ff94','#88d745'][Math.floor(rand()*5)]
  return wrap(x,y,.25+rand()*1.1,`<path d="M-9 6L-21-9L-8-3L-9-24L1-5L17-16L6 2L23-1L13 5Z" fill="${fill}"/>`)
 })
 for(const x of [0,1450]){
  s+=repeat(13,()=>bush(x+rand()*144,620+rand()*300,.74+rand()*1.5))
 }
 s+=repeat(94,i=>{
  const x=rand()*1600,y=613+rand()*262
  const fill=['#fffde5','#ffe333','#fff','#ff9ba7'][i%4]
  return wrap(x,y,.31+rand()*.9,`<path d="M0 8L5 22" stroke="#48a536" stroke-width="4"/><path d="M0 8C-17 12-12-4-5-2C-12-16 8-13 5-4C18-13 19 3 9 4C20 15 4 18 0 8Z" fill="${fill}"/><circle cy="3" cx="2" r="4" fill="#ffaf27"/>`)
 })
 return s
}
export function skyArt(){
 const rand=random(49)
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" preserveAspectRatio="none"><defs>
 ${band('sky','#298dec','#53c4ff','#90e8ff','#caf6ff','#fbffda')}
 ${band('cloud','#fffffb','#fffdea','#e2f9ff','#afe9ff')}
 ${band('cloudBottom','#ddfaff','#9bd9ff','#e1fbff')}
 ${band('grass','#c9ef4d','#84cf3d','#339658','#135f65')}
 ${band('sod','#9adfb1','#176666')}
 ${band('crag','#448595','#367fac','#68c6e3')}
 <linearGradient id="fall" x2="0" y2="1"><stop stop-color="#b3fff8"/><stop offset=".2" stop-color="#49edfa"/><stop offset="1" stop-color="#baffff" stop-opacity="0"/></linearGradient>
 <linearGradient id="foam" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <radialGradient id="sun"><stop stop-color="#fffbd4" stop-opacity=".86"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 </defs>
 <rect width="1600" height="900" fill="url(#sky)"/>
 <ellipse cx="432" cy="246" rx="570" ry="375" fill="url(#sun)"/>
 <path d="M180 0L477 0L1133 753H631ZM543 0L578 0L1402 753H1270ZM0 128L730 737H454Z" fill="white" opacity=".09"/>
 <g opacity=".58" fill="#fff">${repeat(22,()=>wrap(rand()*1600,90+rand()*380,rand()+.4,'<path d="M-79 12Q78-12 133-3L54 4L83 5Z"/>'))}</g>
 ${clouds(100,295,1.24)}${clouds(539,387,.61)}${clouds(1590,264,1.33,-1)}${clouds(1082,360,.61,-1)}
 <g opacity=".48">${isle(80,398,.72)}${isle(582,270,.21,2)}${isle(1039,389,.29)}${isle(1424,260,.37)}</g>
 ${clouds(-180,549,1.21)}${clouds(720,582,1.53)}${clouds(1560,534,1.14,-1)}
 ${isle(360,382,.93,1)}${isle(1278,386,.86,2)}${isle(1105,300,.29)}${isle(168,242,.23)}
 <rect y="80" width="1600" height="660" fill="#a7ecff" opacity=".07"/>
 <g opacity=".92">${clouds(37,627,.81)}${clouds(572,620,.56)}${clouds(1119,638,.7)}${clouds(1542,607,.87)}</g>
 <g fill="#3c8bb9">${repeat(10,i=>wrap((i<5?474:904)+rand()*158,128+rand()*124,.5+rand()*.87,'<path d="M-11-4Q-4-6 0 1Q4-6 12-4Q4-3 0 5Q-4-2-11-4"/>'))}</g>
 ${ground()}</svg>`
}
export function platform(){
 const jewels=repeat(16,i=>`<g transform="rotate(${i*22.5} 400 400)"><path d="M400 32L426 80L400 133L374 80Z" stroke="#997145" stroke-width="5" fill="#fff0b2"/>
 <path d="M400 48L416 80L400 117L385 80Z" fill="${i%2?'#ffa930':'#11cdec'}"/><path d="M400 50L400 83L385 80Z" fill="white"/>
 <path d="M400 12V38M400 117V153" stroke="#ffe4a0" stroke-width="7"/></g>`)
 const edge=repeat(22,i=>{
  const a=Math.PI*(i+1)/23,x=400+386*Math.cos(a),y=119+100*Math.sin(a)
  return `<path d="M${x} ${y}v30" stroke="#627788" stroke-width="3"/>`
 })
 return `<svg viewBox="0 0 800 275" xmlns="http://www.w3.org/2000/svg">
 <defs>${band('edge','#476693','#8cabc1','#647794')}${band('trim','#946333','#ffcd54','#ffed9b')}${band('floor','#c4e2ed','#faffed','#ebd6b5')}</defs>
 <ellipse cx="400" cy="156" rx="399" ry="115" fill="#224840" opacity=".34"/>
 <path d="M16 121H784V154A384 102 0 0 1 16 154Z" fill="url(#edge)" stroke="#485d7d" stroke-width="5"/>
 <path d="M14 146A386 103 0 0 0 786 146" stroke="#ffcc5c" stroke-width="6" fill="none"/>${edge}
 <path d="M9 105H791V119A391 106 0 0 1 9 119Z" fill="url(#trim)" stroke="#916341" stroke-width="4"/>
 <g transform="scale(1 .269)">
 <circle cx="400" cy="400" r="391" fill="url(#floor)" stroke="#fffae4" stroke-width="12"/>
 <g stroke="#bea37c" fill="none" stroke-width="4">${repeat(24,i=>`<path transform="rotate(${i*15} 400 400)" d="M400 10V227"/>`)}
 <circle cx="400" cy="400" r="190"/><circle cx="400" cy="400" r="275" stroke="#d5b771" stroke-width="16"/>
 <circle cx="400" cy="400" r="319" stroke-width="47" stroke="#ad8965"/>
 <circle cx="400" cy="400" r="319" stroke-width="35" stroke="#ffdc77"/>
 <circle cx="400" cy="400" r="319" stroke-width="22" stroke="#727f91"/>
 <circle cx="400" cy="400" r="319" stroke-width="6" stroke="#acfbfa"/>
 <circle cx="400" cy="400" r="370" stroke-width="12" stroke="#edb959"/></g>
 ${jewels}
 ${repeat(8,i=>`<path transform="rotate(${i*45} 400 400)" d="M400 144L451 329L400 401L349 329Z" fill="#ffea9d" stroke="#d9af66" stroke-width="5"/>`)}
 </g></svg>`
}
export const asSvg=(s:string)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)

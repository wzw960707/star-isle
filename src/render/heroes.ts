// Vector layers are shared by the live lobby puppet, portraits and cached combat sprites.
const palettes=[
 ['#fff398','#ffae34','#ff6926','#bd3323','#ff6243','#ac1b38','#fff8de','#ad471d'],
 ['#fffbd3','#ffde98','#faaf75','#b75848','#38ebba','#11768a','#fff9f1','#177c80'],
 ['#ecd9ff','#ae8aff','#7452cd','#452882','#bb71ff','#5827b1','#efe1ff','#423087']
]
const linear=(id:string,...colors:string[])=>`<linearGradient id="${id}" x2="25%" y2="100%">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
const glint=(x:number,y:number,r:number,fill='#fff9bb')=>`<path transform="translate(${x} ${y}) scale(${r/10})" fill="${fill}" stroke="none" d="M0-15Q1-1 11 0Q1 1 0 15Q-1 1-11 0Q-1-1 0-15"/>`
const gem=(x:number,y:number,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke-width="4"><path fill="url(#gold)" d="M0-27L22 0 0 27-22 0Z"/><path fill="url(#jewel)" d="M0-17L13 0 0 17-13 0Z" stroke="#82482c" stroke-width="2"/><path fill="#e8ffff" stroke="none" d="M0-15L-2-1-11 0Z"/></g>`
export function portrait(index:number,uid:string,mode:'puppet'|'sprite'|'avatar'='puppet'){
 const [light,top,mid,shade,cloth,deep,fur,ink]=palettes[index]
 const mage=index===2,archer=index===1
 const defs=`<defs>
 ${linear('hair',light,top,mid,shade)}
 ${linear('bang',light,top,mid)}
 ${linear('ear',mid,top,shade)}
 ${linear('flame',light,'#ff9934','#ff4a20')}
 ${linear('silk',archer?'#acffcf':mage?'#ffb1fa':'#ffae45',cloth,deep)}
 ${linear('coat','#49739c','#253864','#181332')}
 ${linear('leather','#975035','#643541','#241a37')}
 ${linear('gold','#ffffb3','#ffcc4a','#e68b27','#ffdd66')}
 ${linear('porcelain','#ffffff',fur,'#ffbf99')}
 ${linear('skin','#ea9576','#ffd1aa','#ffebcc','#fff4e2')}
 ${linear('silver','#ffffff','#d5faff','#6ca8d4','#e5faff')}
 ${linear('jewel','#f1ffff','#49e7ff','#117add','#5affff')}
 ${linear('eye','#291631',mage?'#6843c7':archer?'#0a797b':'#984325',mage?'#c481ff':archer?'#10ecbe':'#ff9419',mage?'#ffedff':archer?'#cdff98':'#ffeb6e')}
 </defs>`
 const tail=mage?`<path d="M366 465C525 555 607 420 518 372S508 285 539 306Q507 255 477 297C416 382 572 406 487 446Q440 464 377 420Z" fill="url(#hair)"/>`:archer?`<path d="M388 443Q475 392 465 447Q489 475 446 479Q418 507 385 473" fill="url(#porcelain)"/>`:`<path d="M352 476Q428 527 505 482L498 500Q571 467 574 408L591 422Q579 398 588 361Q600 304 544 241Q555 288 517 301Q484 312 479 345L469 328Q444 345 441 377Q399 414 374 408Z" fill="url(#hair)"/>
 <path d="M392 461Q506 479 548 406Q518 436 492 434L501 419Q431 452 392 416" fill="#d9321f" stroke="none"/>
 <path d="M503 354L496 378L532 356L534 375Q560 360 564 348L571 374L584 360Q600 304 544 241Q555 288 517 301Q484 312 479 345L469 328Q444 345 441 377Z" fill="url(#porcelain)" stroke-width="3"/>
 <path d="M456 362L480 334L483 350L514 322Q554 306 549 274Q535 300 513 307Q488 318 480 344L469 334Z" stroke="none" fill="white"/>`
 const ear=archer?`<path d="M216 167Q120 83 147 17Q197-19 259 131Z" fill="url(#porcelain)"/><path d="M218 149Q143 39 169 35Q188 24 238 136Z" fill="#f69483" stroke-width="3"/>`:`
 <path d="M162 205Q112 134 136 26Q145 11 163 24Q240 49 266 123Z" fill="url(#ear)"/>
 <path d="M138 105Q131 64 139 28Q144 15 162 25L213 55L192 51L206 71L166 53L172 70L149 58Z" stroke="none" fill="${mage?'#523188':'#643342'}"/>
 <path d="M164 176Q134 123 154 53Q194 72 223 122Z" fill="#763340" stroke-width="3"/>
 <path d="M162 149L151 88L188 109L180 86L222 116L196 176Z" fill="#ff9c86" stroke="none"/>
 <path d="M147 174L161 162L145 132L169 141L162 111L189 127L188 106L228 142L185 195Z" fill="url(#porcelain)" stroke-width="3"/>`
 const eye=`<g class="eyes">
 <path d="M184 247Q186 293 224 293Q264 295 260 254Q223 223 184 223Z" fill="#fff" stroke="none"/>
 <ellipse cx="229" cy="259" rx="28" ry="36" fill="url(#eye)" stroke-width="4"/>
 <path d="M207 269Q227 288 250 265Q245 289 230 291Q212 290 207 269" fill="${mage?'#edb4ff':archer?'#88fee5':'#ffdb39'}" stroke="none"/>
 <ellipse cx="229" cy="253" rx="15" ry="25" fill="#261631" stroke="none"/>
 <path d="M260 251Q217 224 190 238L174 222L189 227L180 214Q211 210 257 237Z" fill="#311a2b" stroke-width="3"/>
 <circle cx="216" cy="243" r="10" fill="white" stroke="none"/><circle cx="242" cy="270" r="5" fill="#ffffda" stroke="none"/>
 <path d="M189 288L177 298M201 291L194 299" stroke="#fa836c" stroke-width="4"/>
 </g>`
 const head=`<g transform="rotate(-4 295 209)">
 <g class="ears">${ear}<g transform="translate(605 0)scale(-1 1)">${ear}</g></g>
 <path fill="url(#hair)" d="M166 159Q184 101 262 88L252 59Q284 64 303 87Q338 54 378 66L358 85Q426 96 457 171L481 149L471 212L498 214L462 253Q477 289 504 286Q486 319 440 317L460 333Q395 355 354 327L227 331Q170 355 127 324L149 318Q104 309 98 278L129 281Q101 257 104 203L126 215Q114 187 129 144Z"/>
 <path d="M162 268Q154 317 129 323Q165 325 192 304L184 340L228 313Q298 362 400 322L414 336L413 312L459 312Q424 292 435 254" fill="${shade}" stroke="none"/>
 <path d="M159 236Q146 194 194 153Q282 93 382 163Q434 191 421 264Q414 337 298 349Q232 349 188 315Q160 304 159 236Z" fill="url(#skin)"/>
 <path d="M166 260L192 190L210 223L236 216L221 240Q279 228 306 195L318 237L356 212L413 256L393 168L196 141L151 220Z" fill="#ed906e" opacity=".54" stroke="none"/>
 <path d="M174 287L202 282L210 299L176 303ZM408 285L381 281L368 299L402 307Z" fill="#ff9c89" opacity=".65" stroke="none"/>
 ${eye}<g transform="translate(573 0)scale(-1 1)">${eye}</g>
 <path d="M197 198Q235 196 262 221M309 222Q342 197 379 194" stroke="${ink}" fill="none" stroke-width="8"/>
 <path d="M263 307Q280 314 308 301Q300 326 283 324Q271 323 263 307" fill="#c6534c" stroke-width="4"/>
 <path d="M271 310L281 311L276 318Z" fill="white" stroke="none"/>
 <path fill="url(#bang)" d="M163 276Q136 254 139 198L111 208Q133 167 162 157L135 150Q179 105 237 104L209 84Q264 80 282 97Q294 67 343 53L331 85Q403 74 447 134L427 132Q459 145 475 183L447 173Q478 226 435 276L438 240Q418 268 429 295Q387 274 380 204L369 216Q353 205 341 178Q340 208 300 237Q311 201 292 177Q274 215 220 218L237 189Q208 207 182 202Q174 229 163 276Z"/>
 <g fill="${shade}" opacity=".65" stroke="none">
 <path d="M145 199Q141 238 160 264Q157 198 201 166L163 182L184 154Z"/>
 <path d="M193 197Q233 184 271 151L242 190L229 210Q273 201 290 160Q281 204 226 214L241 184Z"/>
 <path d="M307 227Q327 200 320 154L336 183L340 154L360 195L343 184Q337 210 307 227M394 180Q389 243 421 283Q393 265 384 193Z"/>
 <path d="M456 189Q459 219 440 257L440 226L417 243L430 181L448 217Z"/>
 </g>
 <g fill="${light}" stroke="none"><path d="M148 146Q204 105 264 107L227 90Q271 92 283 102Q299 74 332 64L311 108Q361 80 421 119Q345 93 285 134L294 113L232 135L252 118Z"/><path d="M191 156Q216 133 239 134L212 153L214 142ZM270 148L298 120L289 142ZM381 117Q418 130 431 166L393 133L411 154Z"/></g>
 <path d="M150 151Q185 112 234 111M289 97Q309 70 329 67" stroke="#fffcd6" stroke-width="5" fill="none"/>
 ${glint(232,132,8,'#fff')}${glint(340,114,5,'#fff')}
 <g transform="translate(417 182)rotate(18)"><path d="M0-41L11-14L48-26L25-3L37 6L13 12L5 38L-9 14L-34 5L-15-9Z" fill="url(#gold)" stroke-width="4"/>${gem(0,0,.85)}${glint(-8,-15,7,'white')}</g>
 </g>`
 const boot=`<path fill="url(#coat)" d="M250 423L224 476L279 493L306 440Z"/>
 <path d="M213 463L283 476L270 506Q290 540 268 545L193 545Q166 542 180 515Q184 507 207 498Z" fill="url(#leather)"/>
 <path d="M179 526Q221 532 278 522L275 542Q225 553 180 541Z" fill="#372239"/>
 <path d="M207 476L207 456L283 471L279 491Z" fill="url(#gold)" stroke-width="4"/>
 <path d="M229 482L258 489L243 513L222 504Z" fill="url(#gold)" stroke-width="3"/><path d="M186 517Q202 500 223 515Z" stroke="none" fill="#d38152"/>`
 const body=`<g>${boot}<g transform="translate(615 0) scale(-1 1)">${boot}</g></g>
 <path d="M252 344Q215 390 200 454L254 472L308 441L368 473L427 450Q400 382 361 342Z" fill="url(#coat)"/>
 <path d="M209 443L250 455L334 391L399 452L412 447L363 463L305 437L255 465L209 453Z" fill="url(#gold)" stroke-width="2"/>
 <path d="M278 366L301 430L333 368Z" fill="url(#porcelain)"/>
 <path d="M239 401Q300 427 374 395L379 418Q306 445 233 425Z" fill="url(#leather)" stroke-width="5"/>
 ${gem(303,423,.78)}
 <path fill="url(#silk)" d="M214 319Q303 348 387 313L402 333Q377 368 324 380L289 404L252 369Q200 361 214 319Z"/>
 <path d="M232 347Q310 373 381 339Q323 384 232 347" fill="${deep}" stroke="none"/>
 <path d="M265 368L289 387L332 370" stroke="#ffdc72" fill="none" stroke-width="5"/>
 ${gem(360,355,.84)}
 <path d="M384 353Q430 355 428 398L399 433L353 402Z" fill="url(#coat)"/>
 <path d="M377 359Q414 310 445 377L433 401L383 388Z" fill="url(#gold)"/>
 <path d="M392 357Q421 330 437 377L397 370Z" fill="url(#silver)" stroke-width="3"/>
 <path d="M421 397Q438 400 428 423L403 444Q378 451 372 431L365 419L376 406L379 395L396 393Z" fill="url(#leather)"/>
 <path d="M378 408Q397 407 402 425M384 427L391 439M405 426L409 436" fill="none" stroke-width="3"/>
 <path d="M228 342Q178 345 169 402L214 416L253 375Z" fill="url(#coat)"/>
 <path d="M250 364L213 397L161 378Q165 322 228 333Z" fill="url(#gold)"/>
 <path d="M233 358L210 379L173 369Q187 331 223 343Z" fill="url(#silver)" stroke-width="3"/>
 <path d="M184 360Q196 341 219 348L207 353L212 359Z" fill="#fff" stroke="none"/>`
 const sword=`<g transform="translate(173 416)rotate(58)">
 <path d="M-10 36V-63H10V36Z" fill="url(#leather)"/>${gem(0,-67,.7)}
 <path d="M-32 45H31V129L0 185L-32 129Z" fill="url(#silver)"/>
 <path d="M0 57L0 174L-23 126V65Z" stroke="none" fill="#fff"/>
 <path d="M0 77L14 87L14 126L0 148Z" fill="#5593ca" stroke="none"/>
 <path d="M0 82L-11 95L0 130L11 95Z" fill="url(#jewel)" stroke-width="3"/>
 <path d="M-17 37L-61 15L-45 54L-25 65L0 89L25 65L45 54L61 15L17 37Z" fill="url(#gold)"/>
 <path d="M-15 45L-46 31L-30 51L0 64L30 51L46 31L15 45Z" fill="#fffcb5" stroke="none"/>
 ${gem(0,50,1.12)}${glint(-29,116,13,'white')}${glint(6,46,8,'white')}</g>`
 const bow=`<g transform="translate(161 405)rotate(22)">
 <path d="M34-148L136 0L33 148" fill="none" stroke="white" stroke-width="4"/>
 <path d="M34-148Q16-86-39-52L-24 0L-39 52Q16 86 34 148L11 133Q-71 65-52 0Q-71-65 11-133Z" fill="url(#gold)"/>
 <path d="M-24-12L-72-45L-50 0L-72 45L-24 12Z" fill="url(#silk)"/>${gem(-41,0,1.2)}
 <path d="M-83 0H132" stroke="#ffe179"/><path d="M-107 0L-63-22L-74 0L-63 22Z" fill="url(#jewel)"/></g>`
 const staff=`<g transform="translate(169 407)rotate(-19)">
 <path d="M-8-110H9V127L0 150L-8 124Z" fill="url(#gold)"/><path d="M-52-157Q-54-70 48-138Q25-65-13-73Q-82-88-52-157Z" fill="url(#gold)"/>${gem(-5,-139,1.65)}${glint(-14,-159,14,'white')}</g>`
 const arm=`<g class="weapon">${mage?staff:archer?bow:sword}<path d="M170 387L181 382L207 394L211 417L191 437L163 436L147 415L148 398Z" fill="url(#leather)"/>
 <path d="M151 402L176 424L180 435M164 391L187 411L190 429" stroke-width="3.5" fill="none"/>
 <path d="M185 405L201 400L208 414L192 427L178 417Z" fill="url(#gold)" stroke-width="3"/></g>`
 const scarf=`<path d="M336 331Q399 282 451 301Q510 316 555 209L541 271L584 248Q511 362 454 345Q398 325 354 358Z" fill="url(#silk)"/>
 <path d="M400 326Q434 307 467 321Q487 325 506 312" fill="none" stroke="${deep}" stroke-width="6"/><path d="M510 290L531 304L544 292L526 269Z" fill="url(#gold)" stroke-width="2"/>`
 const avatar=mode==='avatar'
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${avatar?'105 40 380 354':'0 0 610 572'}" width="${avatar?380:610}" height="${avatar?354:572}" class="hero-art">${defs}<g stroke="#382137" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
 <g class="tail">${tail}</g><g class="scarf">${scarf}</g>${body}<g class="head">${head}</g>${avatar?'':arm}</g></svg>`
 return svg.replace(/id="(\w+)"/g,'id="'+uid+'-$1"').replaceAll('url(#','url(#'+uid+'-')
}

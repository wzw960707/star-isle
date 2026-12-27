import {chromium} from '@playwright/test'
import {portrait} from '../src/render/heroes'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1370,height:520}})
await page.setContent('<style>body{background:#91dff9;display:flex;}svg{width:33.33%;height:auto}</style>'+[0,1,2].map(i=>portrait(i,'a'+i)).join(''))
await page.screenshot({path:'/tmp/heroes.png'})
await browser.close()

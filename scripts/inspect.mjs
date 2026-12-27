import {chromium} from '@playwright/test'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
const page=await browser.newPage()
page.on('pageerror',console.log)
page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await page.goto(process.env.URL||'http://localhost:5173/')
for(const [width,height] of [[1440,900],[390,844],[1024,768],[812,375]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(620)
 console.log(width,await page.evaluate(()=>[...document.querySelectorAll('header,.money,.side,.pedestal,.doll,.nameplate,.dock,.playarea,.prev')].map(e=>{const {x,y,width,height}=e.getBoundingClientRect();return e.className+' '+[x,y,width,height].map(Math.round).join()})))
 await page.screenshot({path:'/tmp/home'+width+'.png'})
}
await browser.close()

import {chromium} from '@playwright/test'
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']})
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
await p.goto('http://127.0.0.1:5173/');await p.evaluate(()=>localStorage.clear());await p.reload();
await p.locator('[data-act="start"]').click();await p.waitForTimeout(6500)
const saved=await p.evaluate(()=>{const x=JSON.parse(localStorage.getItem('star-isle:profile:1'));return {has:!!x.match,time:x.match?.time,revision:x.revision}})
console.log('saved',saved,'timer',await p.locator('.timer').innerText())
await p.reload();console.log('resumeButton',await p.locator('[data-act="start"] strong').innerText())
await p.locator('[data-act="start"]').click();await p.waitForTimeout(300);await p.keyboard.down('d');await p.waitForTimeout(500);await p.keyboard.up('d');console.log('resumed',await p.locator('.timer').innerText())
await p.locator('[data-battle="pause"]').click();await p.locator('[data-act="leave"]').click();console.log('leftHome',await p.locator('.home').count(),'resumeAfterLeave',await p.locator('[data-act="start"] strong').innerText())
console.log('errors',errors);await b.close()

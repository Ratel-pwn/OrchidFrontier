import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const dest='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:1200,height:740}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const shots=[]
async function save(file){
 await page.waitForFunction(()=>document.querySelector('#stage canvas').clientWidth===document.querySelector('#stage').clientWidth)
 const bytes=await page.screenshot({path:dest+file+'.png'})
 assert(bytes.length>28000,file+' missing render')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow')
 shots.push(file)
}
const toggle=async id=>{await page.locator('#'+id).click();assert.equal(await page.locator('#'+id).getAttribute('aria-pressed'),'true')}
try{
 const filename=process.argv[2]||dest+'Moling-Sculpt.html'
 const hashPage=()=>createHash('sha256').update(fs.readFileSync(filename)).digest('hex')
 const page_sha256=hashPage()
 await page.goto(pathToFileURL(filename).href)
 await page.evaluate(()=>window.shown)
 await save('studio')
 assert.equal(await page.locator('[data-view="body"]').getAttribute('aria-pressed'),'true')
 await toggle('solo')
 assert.equal(await page.locator('#ref').isVisible(),false)
 await save('solo')
 await page.locator('[data-angle="90"]').click();await save('solo-side')
 await page.locator('#solo').click()
 assert.equal(await page.locator('#ref').isVisible(),true)
 await page.locator('[data-angle="0"]').click()
 await toggle('old');await save('previous')
 await toggle('now')
 for(const v of ['eyes','ear','top','stance','elbow','knee','crown','hands','boots','shoes','face']){
   await page.locator('[data-view="'+v+'"]').click()
   await save('test-'+v)
   if(v==='crown'){
     assert.equal(await page.locator('#ref .lab').textContent(),'上轮精雕')
     await toggle('isolate')
     await page.locator('[data-angle="44"]').click()
     await save('crown-plain')
     await page.locator('#isolate').click()
   }
   if(['stance','elbow','knee'].includes(v)){
     const target=v==='stance'?0:90
     await page.locator('[data-angle="'+target+'"]').click()
     await save(v+'-alternate')
     if(v==='knee'){
       assert.match(await page.locator('#tag').textContent(),/已隐藏裙片/)
       await toggle('clay');await save('knee-clay');await page.locator('#clay').click()
     }
   }
   if(v==='hands'){await page.locator('[data-angle="90"]').click();await save('hands-side')}
   if(v==='shoes'){await page.locator('[data-angle="0"]').click();await save('shoes-front')}
   if(v==='ear'){await page.locator('[data-angle="90"]').click();await save('ear-side')}
 }
 await toggle('merge');await save('tracing')
 await toggle('isolate');await save('isolated')
 await page.locator('#isolate').click()
 await page.locator('#merge').click()
 await page.locator('[data-angle="44"]').click();await save('oblique')
 await page.locator('[data-angle="90"]').click();await save('profile')
 await page.locator('[data-view="body"]').click()
 await page.locator('[data-angle="180"]').click();await save('rear')
 await page.locator('[data-view="detail"]').click();await save('pendant')
 await page.locator('[data-view="face"]').click()
 await toggle('clay')
 const sample=()=>page.evaluate(()=>document.querySelector('#stage canvas').toDataURL().slice(-480))
 const a=await sample()
 await page.mouse.move(912,335);await page.mouse.down();await page.mouse.move(1020,400,{steps:4});await page.mouse.up()
 assert.notEqual(a,await sample(),'rotation')
 await page.locator('#reset').click();await save('clay-view')
 await page.locator('#clay').click()
 await page.setViewportSize({width:390,height:844})
 await save('mobile')
 await toggle('solo');await save('mobile-solo');await page.locator('#solo').click()
 for(const v of ['stance','elbow','knee']){
   await page.locator('[data-view="'+v+'"]').click()
   await save('mobile-'+v)
 }
 await page.locator('[data-view="ear"]').click()
 await save('mobile-ear')
 await page.locator('[data-view="crown"]').click();await save('mobile-crown')
 await page.locator('[data-view="boots"]').click();await save('mobile-boots')
 await page.locator('[data-view="face"]').click()
 await toggle('merge');await save('mobile-trace')
 assert.deepEqual(errors,[])
 assert.equal(hashPage(),page_sha256,'offline file changed during review')
 fs.writeFileSync(dest+'viewer.json',JSON.stringify({shots,errors,page_sha256},null,2))
 console.log(shots)
}finally{await browser.close()}
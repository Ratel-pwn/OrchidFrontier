import {chromium} from 'playwright'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const out='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:450,height:941},deviceScaleFactor:1.5})
try{
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 const refs=fs.readFileSync('art/moling/turnaround.png').toString('base64')
 const bytes=await page.evaluate(async ({refs,f})=>{
    const img=new Image(); img.src='data:image/png;base64,'+refs; await img.decode()
    const dst=document.createElement('canvas')
    const h=941,w=450
    dst.width=w*6*f;dst.height=h*f
    const ctx=dst.getContext('2d')
    ctx.scale(f,f);ctx.imageSmoothingQuality='high'
    const src=document.querySelector('#stage canvas')
    ctx.fillStyle='#fdf4eb';ctx.fillRect(0,0,w*6,h)
    for(const [i,[angle,x]] of [[0,268],[90,674],[180,1103]].entries()){
       window.look('full',angle,0,false,0,i===1?-38:0)
       const trim=i===1?57:28
       ctx.drawImage(img,x-w/2+trim,0,w-trim*2,h,2*i*w+trim,0,w-trim*2,h)
       ctx.drawImage(src,(2*i+1)*w,0,w,h)
    }
    return dst.toDataURL().split(',')[1]
 },{refs,f:process.argv.includes('--small')?.60:1})
 fs.writeFileSync(out+(process.argv[2]||'lineup')+'.png',Buffer.from(bytes,'base64'))
}finally{await browser.close()}
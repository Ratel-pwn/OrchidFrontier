import { chromium } from 'playwright'
import { readFileSync,writeFileSync } from 'node:fs'

const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
try{
 const page=await browser.newPage()
 const sizes=[16,32,48,64,128,256]
 const vector=readFileSync('public/mark.svg','utf8')
 const parts=[]
 for (const width of sizes){
   await page.setViewportSize({width,height:width})
   await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block;background:linear-gradient(155deg,#665379,#141931 77%);border-radius:23%;width:94vw;padding:3vw}</style>${vector}`)
   parts.push(await page.screenshot({omitBackground:true}))
 }
 const head=Buffer.alloc(6+16*sizes.length)
 head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4)
 let pos=head.length
 parts.forEach((img,i)=>{
   const at=6+i*16
   head[at]=head[at+1]=sizes[i]%256
   head.writeUInt16LE(1,at+4);head.writeUInt16LE(32,at+6)
   head.writeUInt32LE(img.length,at+8);head.writeUInt32LE(pos,at+12)
   pos+=img.length
 })
 writeFileSync('desktop/Orchid.ico',Buffer.concat([head,...parts]))
}finally{await browser.close()}

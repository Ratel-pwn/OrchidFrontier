import fs from 'node:fs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const out='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
try{
 const page=await browser.newPage()
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 for(const [name,w,h,art,crop,anchor] of [
  ['eyes',450,261,'expressions',[281,195,100,58],[1595+10/(55/28.7633),58/(55/28.7633),0,61/(55/28.7633),70]],
  ['garnet',314,480,'turnaround',[1417,242,116,177],[1546,54,20,53,25]],
  ['costume',470,414,'turnaround',[133,115,270,238],[(906-234)*1720/894,238*1720/894,0,0,0]]
 ]){
  await page.setViewportSize({width:w,height:h})
  const data=fs.readFileSync('art/moling/'+art+'.png').toString('base64')
  const raw=await page.evaluate(async({name,w,h,data,crop,anchor})=>{
    const dst=document.createElement('canvas')
    dst.width=w*(name==='garnet'?4:3);dst.height=h
    const ctx=dst.getContext('2d')
    ctx.fillStyle='#fff6ef';ctx.fillRect(0,0,dst.width,h)
    const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
    ctx.drawImage(img,...crop,0,0,w,h)
    const src=document.querySelector('#stage canvas')
    const [y,fov,angle,x,z]=anchor
    for(const id of [1,0]){
      window.look([y,fov],angle,id,false,x,z)
      if(name==='garnet')window.tuck?.(id,true)
      ctx.drawImage(src,w*(2-id),0)
    }
    if(name==='garnet'){
      window.look([y,fov],85,0,false,x,z)
      ctx.drawImage(src,3*w,0)
      window.tuck?.(0,false)
      window.tuck?.(1,false)
    }
    return dst.toDataURL().split(',')[1]
  },{name,w,h,data,crop,anchor})
  fs.writeFileSync(out+name+'.png',Buffer.from(raw,'base64'))
 }
}finally{await browser.close()}
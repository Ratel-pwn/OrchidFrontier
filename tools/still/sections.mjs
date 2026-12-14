import fs from 'node:fs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const out='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:410,height:444},deviceScaleFactor:1.5})
try{
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 const data=fs.readFileSync('art/moling/turnaround.png').toString('base64')
 const shots=await page.evaluate(async data=>{
    const im=new Image();im.src='data:image/png;base64,'+data;await im.decode()
    const dst=document.createElement('canvas'),src=document.querySelector('#stage canvas')
    const ctx=dst.getContext('2d'),w=410,h=444
    const results={}
    function start(cols,rows){
        dst.width=w*cols;dst.height=h*rows
        ctx.fillStyle='#fcf4eb';ctx.fillRect(0,0,dst.width,dst.height)
        ctx.imageSmoothingQuality='high'
    }
    const paint=(col,row)=>ctx.drawImage(src,col*w,row*h,w,h)
    function save(name){results[name]=dst.toDataURL().split(',')[1]}
    start(4,2)
    for(const idx of [1,0]){
       const row=1-idx
       for(const [col,az,alt,clay] of [[0,0,90,true],[1,38,47,true],[2,0,90,false],[3,40,53,false]]){
          window.selectParts(idx,clay?/^01_/:/^(0[1-9]|10|11)_/)
          window.look([1612,clay?224:298],az,idx,clay,0,0,alt)
          paint(col,row)
       }
    }
    save('crown')
    const s=1720/894
    for(const [key,y,span] of [['shoes',839,175],['boots',778,300],['hands',410,122],['waist',351,189]]){
       start(3,2)
       for(const [row,angle] of [[0,0],[1,key==='waist'?180:90]]){
          const [ox,dx,dz]=key==='hands'?(row?[669,300,-25]:[427,306,0]):key==='waist'?(row?[1103,0,0]:[268,0,0]):(row?[key==='shoes'?613:624,0,key==='shoes'?79:58]:[268,0,0])
          const sw=span*w/h
          ctx.drawImage(im,ox-sw*.5,y-span/2,sw,span,0,h*row,w,h)
          for(const idx of [1,0]){
            window.selectParts(idx,key==='hands'&&row?/^(18_Arm1|19_Glove1)/:/./)
            window.look([(906-y)*s,span*s],angle,idx,false,dx,dz)
            paint(2-idx,row)
          }
       }
       save(key)
    }
    return results
 },data)
 for(const [name,shot] of Object.entries(shots))fs.writeFileSync(out+(process.argv[2]||'')+name+'.png',Buffer.from(shot,'base64'))
}finally{await browser.close()}

/** Matched orthographic cuts from the actual GLBs. The profile keeps the feet registered. */
import fs from 'node:fs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const out='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:420,height:524},deviceScaleFactor:1.5})
try{
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 const data=fs.readFileSync('art/moling/turnaround.png').toString('base64')
 const shots=await page.evaluate(async data=>{
    const im=new Image();im.src='data:image/png;base64,'+data;await im.decode()
    const dst=document.createElement('canvas'),src=document.querySelector('#stage canvas')
    const ctx=dst.getContext('2d'),w=420,h=524,k=CONFIG.height/(CONFIG.ref.body.floor-CONFIG.ref.body.top)
    const results={}
    function start(cols,rows){
        dst.width=w*cols;dst.height=h*rows
        ctx.fillStyle='#fcf4eb';ctx.fillRect(0,0,dst.width,dst.height)
        ctx.imageSmoothingQuality='high'
    }
    function take(col,row){ctx.drawImage(src,col*w,row*h,w,h)}
    function save(n){results[n]=dst.toDataURL().split(',')[1]}
    for(const [key,y,span,x,xSide] of [['elbow',279,150,367,669],['knee',573,219,241,624],['stance',294,397,268,674]]){
       start(3,2)
       for(const row of [0,1]){
          const ox=row?xSide:x,sw=span*w/h
          ctx.drawImage(im,ox-sw*.5,y-span/2,sw,span,0,row*h,w,h)
          for(const idx of [1,0]){
             window.selectParts(idx,row&&key==='knee'?/^(20_Leg1|21_Boot1)/:/./)
             window.look([(906-y)*k,span*k],row*90,idx,false,row?0:(ox-268)*k,row?(674-ox)*k-38:0)
             take(2-idx,row)
          }
       }
       save(key)
    }
    start(4,2)
    for(const idx of [1,0]){
       for (const [col,angle] of [0,103,164,279].entries()){
          const leg=col>=2
          window.selectParts(idx,leg?/^(20_Leg1|21_Boot1)/:/^18_Arm1/)
          window.look(leg?[621,307]:[1209,225],leg?angle-146:angle,idx,true,leg?52:177,leg?28:-28)
          take(col,1-idx)
       }
    }
    save('planes')
    for (const [name,focus,cx,cz,angles,pattern,clay] of [
       ['plait',[1596,269],0,-42,[91,137,180],/./,false],
       ['waves',[1371,731],0,-90,[90,127,180],/./,false],
       ['fingers',[935,213],318,-20,[4,102,241],/^1[89]_[A-Za-z]+1/,true],
       ['drape',[1370,331],74,-8,[0,54,98],/^1[2-8]_/,false],
       ['train',[668,1114],0,-59,[0,76,180],/./,false]
    ]){
       start(3,2)
       for(const idx of [1,0]){
          window.selectParts(idx,pattern)
          for(const [col,angle] of angles.entries()){
             window.look(focus,angle,idx,clay,cx,cz)
             take(col,1-idx)
          }
       }
       save(name)
    }
    return results
 },data)
 for(const [name,shot] of Object.entries(shots))fs.writeFileSync(out+(process.argv[2]||'')+name+'.png',Buffer.from(shot,'base64'))
}finally{await browser.close()}

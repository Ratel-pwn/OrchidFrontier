import {chromium} from 'playwright'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const out='output/still/'
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage({viewport:{width:540,height:535}})
try{
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 const refs=fs.readFileSync('art/moling/expressions.png').toString('base64')
 const report=await page.evaluate(async ({refs,grid,hair,plain,survey})=>{
    const img=new Image(); img.src='data:image/png;base64,'+refs; await img.decode()
    const dst=document.createElement('canvas')
    const h=535,w=540
    dst.width=w*3;dst.height=h*2
    const ctx=dst.getContext('2d')
    const src=document.querySelector('#stage canvas')
    const scale=55/(CONFIG.head.pupil*CONFIG.head.scale[0]), eye=1595
    const top=eye+234/scale
    let rows=[]
    if(survey){
       ctx.fillStyle='#fdf4eb';ctx.fillRect(0,0,w*3,h)
       ctx.drawImage(img,0,0,w-26,h,0,0,w-26,h)
       for(const [i,r,origin] of [[1,scale,eye],[2,scale,eye]]){
          window.look([origin+(234-h*.5)/r,h/r],0,i===1?1:0)
          ctx.drawImage(src,w*i,0)
       }
       const out=document.createElement('canvas')
       out.width=dst.width;out.height=h
       out.getContext('2d').drawImage(dst,0,0)
       return {image:out.toDataURL().split(',')[1],rows}
    }
    for(const [i,[angle,x]] of [[0,270],[44,678],[90,1145]].entries()){
       const pad=i===0?0:132
       document.getElementById('stage').style.inset=-pad+'px'
       window.look([top-.5*h/scale,(h+2*pad)/scale],angle,0,plain)
       if(!hair)window.mask(true,plain)
       const offset=i===0?0:(i===1?51:127)
       ctx.fillStyle='#fdf4eb';ctx.fillRect(i*w,0,w,2*h)
       const left=[0,117,128][i],right=[26,0,0][i]
       ctx.save()
       if(i===2){
          ctx.beginPath();ctx.moveTo(i*w+left,0);ctx.lineTo((i+1)*w,0);ctx.lineTo((i+1)*w,h)
          ctx.lineTo(i*w+211,h);ctx.lineTo(i*w+left,316);ctx.closePath();ctx.clip()
       }
       ctx.drawImage(img,x-270+left,0,w-left-right,h,i*w+left,0,w-left-right,h)
       ctx.restore()
       ctx.save();ctx.beginPath();ctx.rect(i*w,h,w,h);ctx.clip();ctx.translate(i*w+offset,h-(i===1?6:i===2?14:0));if(i===1){ctx.translate(172,233);ctx.rotate(-.204);ctx.translate(-172,-233)}ctx.drawImage(src,-pad,-pad);ctx.restore()
       if(i===0&&!hair){
         const c=document.createElement('canvas')
         c.width=w;c.height=h
         const t=c.getContext('2d'); t.drawImage(src,0,0)
         for(let y of [234,250,270,282,294,306,318,330,340,350,360,370,380,385,386,387,388,389,390,392,395,400,403,405]){
           const d=t.getImageData(0,y,w,1).data
           let j=270;while(j<w&&d[4*j+3]>125)j++
           rows.push([y,j-270,Number((eye+(234-y)/scale).toFixed(2))])
         }
       }
       if(grid)for(let j=0;j<2;j++){
         const X=i*w,Y=j*h
         ctx.save();ctx.translate(X,Y);ctx.lineWidth=.55;ctx.font='11px sans-serif';ctx.fillStyle='#205268'
         for(let y of [234,250,270,282,294,306,318,330,340,350,360,370,380,388,400]){
           ctx.strokeStyle='rgba(8,61,124,.47)';ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(w,y+.5);ctx.stroke();ctx.fillText(y,3,y-1)
         }
         for(let x=120;x<430;x+=10){ctx.strokeStyle=x%50===20?'rgba(3,104,119,.57)':'rgba(100,40,40,.27)';ctx.beginPath();ctx.moveTo(x+.5,100);ctx.lineTo(x+.5,430);ctx.stroke();if(x%20===10)ctx.fillText(x-270,x-4,446)}
         ctx.restore()
       }
    }
    return {image:dst.toDataURL().split(',')[1],rows}
 },{refs,survey:process.argv.includes('--survey'),plain:process.argv.includes('--clay'),grid:process.argv.includes('--grid'),hair:process.argv.includes('--hair')})
 const id=process.argv[2]||'registered'
 fs.writeFileSync(out+id+'.png',Buffer.from(report.image,'base64'))
 if(report.rows.length)fs.writeFileSync(out+id+'.json',JSON.stringify(report.rows))
 console.log(report.rows)
} finally{await browser.close()}

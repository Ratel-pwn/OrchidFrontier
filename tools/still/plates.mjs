import fs from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
const out='output/still/',src='tools/still/'
const spec=JSON.parse(fs.readFileSync('art/moling/still/study.json'))
const model=fs.readFileSync(out+'study.glb')
const issues=(await validator.validateBytes(new Uint8Array(model))).issues
console.log('GLB',issues.numErrors,issues.numWarnings)
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,3)))
const script=(await build({entryPoints:[src+'studio.js'],bundle:true,write:false,minify:true,format:'iife'})).outputFiles[0].text
const old=fs.existsSync(out+'before.glb')?out+'before.glb':'public/actors/moling-hd.glb'
const preset=process.argv[2]||'all'
const both=['all','publish','survey','page'].includes(preset)
function embed(bytes){
 const packed=gzipSync(bytes,{level:6})
 assert.ok(gunzipSync(packed).equals(bytes),'GLB compression round trip')
 return packed.toString('base64')
}
const header=`<script>const CONFIG=${JSON.stringify(spec)},MODELS=['${embed(model)}','${both?embed(fs.readFileSync(old)):''}']</script>`
const doc=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#f1e8e0}#stage{position:fixed;inset:0}canvas{display:block}</style><div id="stage"></div>${header}<script>${script}</script>`
fs.writeFileSync(out+'proof.html',doc)
if(both){
 const refs=['expressions','turnaround'].map(k=>fs.readFileSync('art/moling/'+k+'.png').toString('base64'))
 const html=fs.readFileSync(src+'studio.html','utf8').replace('<!--DATA-->',()=>header+'<script>const REFS='+JSON.stringify(refs)+'</script>').replace('<!--STUDIO-->',()=>'<script>'+script+'</script><script>'+fs.readFileSync(src+'viewer.js','utf8')+'</script>')
 fs.writeFileSync(out+'Moling-Sculpt.html',html)
}
if(preset==='page')process.exit(0)
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'})
const page=await browser.newPage()
const errs=[]
page.on('pageerror',e=>errs.push(e.message))
page.on('console',e=>{if(e.type()==='error')errs.push(e.text())})
try{
 await page.goto(pathToFileURL(out+'proof.html').href)
 await page.evaluate(()=>window.ready)
 const sets={face:[460,520,'portrait',[0,-44,-90]],body:[496,908,'full',[0,-90,180]],bust:[530,640,'torso',[0,-35,180]],heel:[460,692,'hem',[0,-90,180]],chain:[640,532,'detail',[0,166]],hair:[520,590,'portrait',[37,133,180]],clay:[500,621,'portrait',[0,-60,-90]],clayBody:[500,910,'full',[0,-50,150]]}
 async function sheet(name,index=0){
  let [w,h,key,angles]=sets[name]
  await page.setViewportSize({width:w,height:h})
  await page.evaluate(async ({angles,key,w,h,index,grey})=>{
    const stage=document.querySelector('#stage')
    const sheet=document.querySelector('#plate')||document.createElement('canvas')
    sheet.id='plate';sheet.width=w*angles.length;sheet.height=h
    const ctx=sheet.getContext('2d')
    for(const [i,a] of angles.entries()){
       window.look(key,a,index,grey)
       ctx.fillStyle=grey?'#a6a0a5':'#f7eee7';ctx.fillRect(i*w,0,w,h)
       ctx.drawImage(stage.querySelector('canvas'),i*w,0)
    }
    document.body.appendChild(sheet)
  },{angles,key,w,h,index,grey:name.startsWith('clay')})
  const p=out+(index?'before-':'')+name+'.png'
  fs.writeFileSync(p,Buffer.from(await page.evaluate(()=>document.querySelector('#plate').toDataURL().split(',')[1]),'base64'))
  console.log(p)
 }
 for(const k of preset==='survey'?['face']:both?Object.keys(sets):preset.split(',')) {await sheet(k);if(both)await sheet(k,1)}
 if(preset==='all'){
   // Export a high-resolution display sheet directly from the three-dimensional scene.
   const w=840,h=1632
   await page.setViewportSize({width:w,height:h})
   const data=await page.evaluate(({w,h})=>{
     const output=document.createElement('canvas')
     const gap=6
     output.width=3*w+gap*2;output.height=h
     const ctx=output.getContext('2d')
     ctx.fillStyle='#fffbf6';ctx.fillRect(0,0,output.width,h)
     for(const [i,[angle,cy,span,cz]] of [[25,854,1854,-23],[2,1443,608,0],[164,854,1854,-49]].entries()){
       const x=i*(w+gap)
       ctx.save();ctx.translate(x,0)
       const shade=ctx.createRadialGradient(.38*w,.34*h,20,.45*w,.42*h,h*.73)
       shade.addColorStop(0,'#fffaf1');shade.addColorStop(1,'#ddcdd7')
       ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
       if(i!==1){
         const y=h*(.5+cy/span)
         ctx.save();ctx.translate(w/2,y);ctx.scale(1,.089)
         for(const r of [w*.36,w*.16]){
           const blur=ctx.createRadialGradient(0,0,1,0,0,r)
           blur.addColorStop(0,'rgba(61,35,67,.31)');blur.addColorStop(1,'rgba(61,35,67,0)')
           ctx.fillStyle=blur;ctx.fillRect(-r,-r,2*r,2*r)
         }
         ctx.restore()
       }
       window.look([cy,span],angle,0,false,0,cz)
       ctx.drawImage(document.querySelector('#stage canvas'),0,0,w,h)
       ctx.restore()
     }
     return output.toDataURL().split(',')[1]
   },{w,h})
   fs.writeFileSync(out+'collection.png',Buffer.from(data,'base64'))
 }
 assert.deepEqual(errs,[])
}finally{await browser.close()}

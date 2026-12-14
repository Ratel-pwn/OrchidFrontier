const get=q=>document.querySelector(q)
const el=id=>get('#'+id)
let view='body',angle=0,idx=0,grey=false,only=false,overlay=false,solo=false
const active=(elem,flag)=>elem.setAttribute('aria-pressed',String(flag))
const imgs=[new Image(),new Image()]
function compose(){
 const face=view==='face',detail=view==='detail',side=angle===90,tilt=angle===44
 const h=el('model').clientHeight,w=el('model').clientWidth
 const cw=face?540:detail?263:450,ch=face?535:detail?227:941
 const fit=Math.min(h/ch,w/cw)
 const x=face?[270,678,1145][[0,44,90].indexOf(angle)]:[268,674,1103][[0,90,180].indexOf(angle)]
 const canvas=el('paper'),dpr=Math.min(2,devicePixelRatio)
 canvas.width=w*dpr;canvas.height=h*dpr
 const ctx=canvas.getContext('2d')
 ctx.scale(dpr,dpr);ctx.imageSmoothingQuality='high'
 const s=CONFIG.height/(CONFIG.ref.body.floor-CONFIG.ref.body.top)
 function patch(ay,span,ox,dx,dz) {
    const sw=span*410/444
    return [1,ox-sw/2,ay-span/2,sw,span,(906-ay)*s,span*s,dx,dz]
 }
 function bodyPatch(y,span,x,xSide){
    const ox=side?xSide:x
    const spec=patch(y,span,ox,side?0:(ox-268)*s,side?(674-ox)*s-38:0)
    const width=span*420/524
    spec[1]=ox-width/2;spec[3]=width
    return spec
 }
 const detailViews={
    elbow:bodyPatch(279,150,367,669),
    knee:bodyPatch(573,219,241,624),
    stance:bodyPatch(294,397,268,674),
    hands:side?patch(410,122,669,300,-25):patch(410,122,427,306,0),
    shoes:side?patch(839,175,613,0,79):patch(839,175,268,0,0),
    boots:side?patch(778,300,624,0,58):patch(778,300,268,0,0),
    eyes:[0,281,195,100,58,1595+10*28.7633/55,58*28.7633/55,61*28.7633/55,70],
    ear:[1,1417,242,116,177,1546,54,53,25],
    top:[1,133,115,270,238,672*1720/894,238*1720/894,0,0]
 }
 if(view==='crown'){
   el('stage').style.inset='0'
   get('#stage canvas').style.transform=''
   const span=(only?224:298)*Math.max(1,h/w)
   for(const id of [1,0]){
      window.selectParts(id,only?/^01_/:/^(0[1-9]|10|11)_/)
      window.look([1612,span],angle,id,grey||only,0,0,angle===44?51:90)
      if(id)ctx.drawImage(get('#stage canvas'),0,0,w,h)
   }
   return
 }
 window.mask(only,only,idx)
 if(!only)window.tuck(idx,view==='ear')
 if(view==='hands'&&side)window.selectParts(idx,/^(18_Arm1|19_Glove1)/)
 if(view==='knee'&&side)window.selectParts(idx,/^(20_Leg1|21_Boot1)/)
 if(detailViews[view]){
    const [i,sx,sy,rw,rh,ym,span,cx,cz]=detailViews[view]
    const k=Math.min(w/rw,h/rh)
    ctx.drawImage(imgs[i],sx,sy,rw,rh,(w-rw*k)/2,(h-rh*k)/2,rw*k,rh*k)
    el('stage').style.inset='0'
    get('#stage canvas').style.transform=''
    window.look([ym,span*h/(k*rh)],view==='ear'&&angle===0?20:angle,idx,grey,cx,cz)
    return
 }
 const trim=detail?0:side?57:28
 const left=face?(side?128:tilt?117:0):trim,right=face?(side||tilt?0:26):trim
 if(face&&side){
    const l=(w-cw*fit)/2,t=(h-ch*fit)/2
    ctx.beginPath();ctx.moveTo(l+left*fit,t);ctx.lineTo(w,t);ctx.lineTo(w,h)
    ctx.lineTo(l+211*fit,t+ch*fit);ctx.lineTo(l+left*fit,t+316*fit);ctx.closePath();ctx.clip()
 }
 ctx.drawImage(imgs[+!face],x-cw/2+left,detail?240:0,cw-left-right,ch,(w-cw*fit)/2+left*fit,(h-ch*fit)/2,(cw-left-right)*fit,ch*fit)
 el('stage').style.inset=tilt?'-18%':'0'
 const scale=55/(CONFIG.head.pupil*CONFIG.head.scale[0])
 const span=face?ch/scale:ch*CONFIG.height/(CONFIG.ref.body.floor-CONFIG.ref.body.top)
 const dy=face?(side?-14:tilt?-6:0):0
 const dx=face?(side?127:tilt?51:0):0
 const center=face?1595+(234+dy-ch*.5)/scale:(906-(detail?240:0)-ch*.5)*1720/894
 const r=angle*Math.PI/180
 const z=!face&&side?-38:0
 window.look([center,span*el('stage').clientHeight/(fit*ch)],angle,idx,grey||only,-dx/scale*Math.cos(r),z+dx/scale*Math.sin(r))
 const stage=get('#stage canvas')
 stage.style.transformOrigin=tilt?'calc(50% - '+(47*fit)+'px) calc(50% - '+(40.5*fit)+'px)':'center'
 stage.style.transform=tilt?'rotate(-.204rad)':''
}
function render(){
 const crown=view==='crown'
 get('#ref .lab').textContent=crown?'上轮精雕':'原画'
 el('old').parentElement.hidden=crown
 el('merge').textContent=crown?'上轮叠加':'原画叠加'
 el('isolate').textContent=crown?'只看头型':'只看脸型'
 document.querySelectorAll('[data-view]').forEach(b=>active(b,b.dataset.view===view))
 document.querySelectorAll('[data-angle]').forEach(b=>{
   const a=Number(b.dataset.angle)
   b.hidden=crown?![0,44].includes(a):['boots','shoes','hands','stance','elbow','knee'].includes(view)?![0,90].includes(a):view==='face'?a===180:view==='ear'?a===180:view==='eyes'||view==='top'?a!==0:a===44
   if(a===0)b.innerText=crown?'正俯视':view==='ear'?'耳钩':'正面'
   if(a===44)b.innerText=crown?'斜俯视':'斜侧'
   active(b,a===angle)
 })
 active(el('old'),idx===1);active(el('now'),idx===0)
 active(el('clay'),grey||only);active(el('isolate'),only)
 el('clay').disabled=only
 el('isolate').hidden=!crown&&view!=='face'
 active(el('solo'),solo)
 el('solo').textContent=solo?'返回对照':'只看模型'
 el('merge').hidden=solo
 active(el('merge'),overlay)
 el('opacity').hidden=!overlay
 el('ref').style.opacity=overlay?el('opacity').value/100:1
 el('tag').innerText=crown?'本次精雕':only?'脸型':(idx?'上轮精雕':'本次精雕')+(view==='ear'?' · 已隐藏头发':view==='knee'&&angle===90?' · 已隐藏裙片':'')
 el('angles').hidden=view==='eyes'||view==='top'
 get('section').classList.toggle('merged',overlay)
 get('section').classList.toggle('solo',solo)
 compose()
}
function start(){
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    const past=view
    view=b.dataset.view
    const shoes=v=>['shoes','boots'].includes(v)
    if(view==='crown'){angle=0;idx=0}
    else if(view==='stance')angle=90
    else if(shoes(view)){if(!shoes(past))angle=90}
    else if(!['body','detail'].includes(past)||!['body','detail'].includes(view))angle=0
    if(view!=='face'&&view!=='crown')only=false
    render()
 })
 document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{angle=Number(b.dataset.angle);render()})
 el('old').onclick=()=>{idx=1;only=false;render()}
 el('now').onclick=()=>{idx=0;render()}
 el('clay').onclick=()=>{grey=!grey;render()}
 el('isolate').onclick=()=>{only=!only;render()}
 el('solo').onclick=()=>{solo=!solo;overlay=false;render()}
 el('merge').onclick=()=>{overlay=!overlay;render()}
 el('opacity').oninput=e=>el('ref').style.opacity=e.target.value/100
 el('reset').onclick=()=>render()
 el('busy').hidden=true
 new ResizeObserver(compose).observe(el('model'))
 render()
}
window.shown=Promise.all([window.ready,...imgs.map((im,i)=>{im.src='data:image/png;base64,'+REFS[i];return im.decode()})]).then(start).catch(e=>{el('busy').textContent='载入失败，请用支持 WebGL 2 的浏览器打开';throw e})
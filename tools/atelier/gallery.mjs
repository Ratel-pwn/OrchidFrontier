import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const img = (p) =>
  'data:image/' + (p.endsWith('jpg') ? 'jpeg' : 'png') + ';base64,' + readFileSync(p).toString('base64')
// Keep the input sheets and in-game captures at their native scale. Nested
// viewports select the matching angle without stretching either silhouette.
function diptych(face) {
  const original = img('art/moling/' + (face ? 'expressions' : 'turnaround') + '.png')
  const live = img('output/npr/verified/' + (face ? 'likeness' : 'figure') + '.png')
  const width = face ? 1536 : 3039
  const height = face ? 1120 : 941
  const assets = new Map()
  function container(url, w, h, x, y, col, cw, ch) {
    const id = url === original ? 'original' : 'game'
    if (!assets.has(id)) assets.set(id, `<image id="${id}" href="${url}" width="${w}" height="${h}"/>`)
    return `<svg x="${x}" y="${y}" width="${cw}" height="${ch}" viewBox="${col} 0 ${cw} ${ch}" overflow="hidden"><use href="#${id}"/></svg>`
  }
  const layout = face
    ? container(original, 1536, 1024, 0, 0, 0, 1536, 560) + container(live, 1536, 560, 0, 560, 0, 1536, 560)
    : [0, 1, 2]
        .map(
          (i) =>
            container(original, 1672, 941, i * 1013, 0, [52, 462, 881][i], 437, 941) +
            container(live, 1728, 941, i * 1013 + 437, 0, i * 576, 576, 941),
        )
        .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs>${[...assets.values()].join('')}</defs>${layout}</svg>`
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
}
const shots = [
  ['近景', 'output/playwright/face.jpg', '角色鉴赏', 'face'],
  ['特写', 'output/motion/gallery.png', '角色鉴赏'],
  ['全身', 'output/npr/verified/body.png', '正面、斜侧、背面'],
  ['表情', 'output/motion/expressions.png', '上排为待机、微笑、专注，下排为低语、惊讶、忧心'],
  ['脸部对照', 'likeness', '上排为表情设定，下排为游戏模型'],
  ['身形对照', 'figure', '各组左侧为转面稿，右侧为游戏待机姿态'],
  ['眨眼', 'output/motion/blink.png', '微笑与眨眼叠加'],
  ['俯视', 'output/npr/verified/crown.png', '发缝、编发与发簪'],
  ['侧颜', 'output/playwright/profile.jpg', '角色鉴赏'],
  ['侧脸转面', 'output/npr/verified/profile.png', '两侧与斜侧'],
  ['口型', 'output/npr/verified/lips.png', '待机、微笑、低语、惊讶、忧心'],
  ['发饰', 'output/playwright/hairpin.jpg', '角色鉴赏', 'hairpin'],
  ['背面', 'output/playwright/back.jpg', '角色鉴赏', 'back'],
  ['试剂', 'output/playwright/vial.jpg', '角色鉴赏', 'vial'],
  ['换光', 'output/npr/verified/sun.png', '固定机位，改变主光方向'],
  ['转头', 'output/npr/verified/head.png', '固定主光，改变头部朝向'],
  ['动作', 'output/npr/verified/pose.png', '动作采样'],
  ['药液', 'output/motion/elixir.png', '查看试剂 · 角色鉴赏'],
  ['观察', 'output/npr/verified/inspect.png', '抬手、观察、转动试剂与微笑'],
  ['跑动', 'output/npr/verified/stride.png', '侧面、正面、斜侧和背面'],
  ['移动瞄准', 'output/npr/verified/moving.png', '出战模型 · 移动瞄准'],
  ['入游', 'output/playwright/academy.jpg', '学院前庭', 'academy'],
  ['转面稿', 'art/moling/turnaround.png', '造型与饰件设定'],
  ['表情稿', 'art/moling/expressions.png', '脸部设定'],
].map(([label, src, caption, before]) => {
  const p = 'output/stage09/' + before + '.jpg'
  return {
    label,
    src: src.includes('/') ? img(src) : diptych(src === 'likeness'),
    caption,
    before: before && existsSync(p) ? img(p) : null,
  }
})
const out = 'release/OrchidFrontier-Atelier-Compare.html'
mkdirSync('release', { recursive: true })
writeFileSync(
  out,
  `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>默翎 · 幽兰边境</title>
<style>
* {box-sizing:border-box}
body{margin:0;font:15px "Microsoft YaHei",sans-serif;color:#f1e9dd;background:#101220}
main{width:min(95vw,1820px);height:100dvh;display:flex;flex-direction:column;margin:auto}
header,nav,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header{padding:1.9vh 0;justify-content:space-between;border-bottom:1px solid #bcad922e}
h1{font:600 28px "SimSun",serif;letter-spacing:3px;margin:0;display:flex;align-items:center;gap:17px}
h1 span{font:14px "Microsoft YaHei",sans-serif;color:#b6adc4}
nav{gap:6px}
button{font:inherit;color:#c9c4d9;background:none;padding:9px 10px;border:none;border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap}
button[aria-pressed=true],button:hover{color:#ffdda7;border-bottom-color:#e6c38d}
section{display:grid;place-items:center;flex:1;min-height:0;min-width:0;padding-top:1.9vh}
figure{margin:0;position:relative;max-width:100%;max-height:100%;isolation:isolate;--x:50%}
img{display:block;width:100%;height:100%;pointer-events:none}
#old{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0)}
#split{position:absolute;top:0;left:var(--x);width:2px;background:#ffdfad;height:100%;pointer-events:none}
#split:after{content:"↔";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;width:38px;height:38px;border-radius:100%;background:#ffdfad;color:#242642;font:22px system-ui}
input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}
figure:focus-within{outline:1px solid #ffdfad}
footer{padding:1.5vh 0 2vh;justify-content:center;min-height:64px;color:#c7c2d0}
footer span{margin-right:10px}
[hidden]{display:none!important}
@media(max-width:1480px){header{display:block}nav{margin-top:9px;flex-wrap:nowrap;overflow-x:auto}h1{font-size:22px}}
@media(max-width:660px) and (orientation:portrait){
main{justify-content:center;height:auto;min-height:90dvh;gap:8px}header{padding-top:0}nav{flex-wrap:wrap;justify-content:center;margin-top:20px;gap:2px}
h1{justify-content:center}section{flex:none;height:64vw;padding:0}button{font-size:14px}footer{font-size:13px;gap:4px}footer span{width:100%;text-align:center}button{padding:7px}}
</style>
<main><header><h1>默翎<span>幽兰边境</span></h1><nav aria-label="查看画面"></nav></header>
<section><figure><img id="shot" alt=""><img id="old" alt="0.9 版"><i id="split"></i>
<input type="range" value="50" aria-label="拖动对比两版"></figure></section>
<footer><span aria-live="polite"></span><div><button>0.9 版</button><button>拖动对比</button><button>精雕动态版</button></div></footer></main>
<script>
const shots=${JSON.stringify(shots)}
const q=s=>document.querySelector(s), figure=q('figure'), pic=q('#shot'), box=q('section'),old=q('#old'),range=q('input')
let index=0
const tabs=shots.map(({label},i)=>{
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=()=>show(i)
  q('nav').append(b)
  return b
})
const switches=[...document.querySelectorAll('footer button')]
function mode(i){
  switches.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  old.hidden=i===2
  q('#split').hidden=range.hidden=i!==1
  range.value=i===0?100:50
  range.oninput()
}
range.oninput=()=>figure.style.setProperty('--x',range.value+'%')
switches.forEach((b,i)=>b.onclick=()=>mode(i))
function resize(){
  if(!pic.naturalWidth)return
  const ratio=pic.naturalWidth/pic.naturalHeight
  const w=Math.min(box.clientWidth,(box.clientHeight-parseFloat(getComputedStyle(box).paddingTop))*ratio)
  figure.style.width=w+'px'; figure.style.height=w/ratio+'px'
}
function show(i){
  index=i
  const s=shots[i]
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  q('footer span').textContent=s.caption
  q('footer div').hidden=!s.before
  pic.alt=s.label
  pic.src=s.src
  if(s.before)old.src=s.before
  mode(2)
  tabs[i].scrollIntoView({block:'nearest',inline:'nearest'})
  resize()
}
pic.onload=resize
new ResizeObserver(resize).observe(box)
document.addEventListener('keydown',e=>{
  if(e.target===range)return
  if(['ArrowLeft','ArrowRight'].includes(e.key))show((index+shots.length+(e.key==='ArrowRight'?1:-1))%shots.length)
})
show(0)
</script></html>`,
)
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(pathToFileURL(out).href)
  const items = page.locator('nav button')
  for (const [i, shot] of shots.entries()) {
    await items.nth(i).click()
    await page.locator('#shot').evaluate((el) => el.decode())
    if (shot.before) {
      await page.locator('#old').evaluate((el) => el.decode())
      await page.getByText('拖动对比', { exact: true }).click()
      await page.locator('input').press('ArrowRight')
      assert.equal(await page.locator('input').inputValue(), '51')
    }
    if ([0, 3, 4, 5, 9, 10].includes(i)) await page.screenshot({ path: 'output/atelier/book' + i + '.jpg' })
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      ),
    )
  }
  await page.setViewportSize({ width: 390, height: 830 })
  await items.first().click()
  await page.screenshot({ path: 'output/atelier/mobile.jpg' })
  assert.deepEqual(errors, [])
  console.log('Verified', shots.length, 'views and', shots.filter((s) => s.before).length, 'comparisons')
} finally {
  await browser.close()
}

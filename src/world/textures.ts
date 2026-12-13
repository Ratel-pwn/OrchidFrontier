import * as T from 'three'
import { PI, tau, seed, cos, sin } from './geometry'

type Ctx = CanvasRenderingContext2D
export function canvas(w: number, h: number, draw: (ctx: Ctx) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
const rnd = seed(46761)
function noise(ctx: Ctx, intensity: number) {
  const { width: w, height: h } = ctx.canvas,
    data = ctx.getImageData(0, 0, w, h),
    arr = data.data
  for (let i = 0; i < arr.length; i += 4) {
    const v = rnd(-intensity, intensity)
    arr[i] += v
    arr[i + 1] += v
    arr[i + 2] += v
  }
  ctx.putImageData(data, 0, 0)
}
function gradient(ctx: Ctx, colors: string[], y: number, h: number, across = false) {
  const g = across ? ctx.createLinearGradient(y, 0, y + h, 0) : ctx.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  return g
}
function poly(ctx: Ctx, x: number, y: number, r: number, n = 5) {
  ctx.beginPath()
  for (let k = 0; k < n; k++) {
    const t = (k * tau) / n
    ctx.lineTo(x + cos(t) * r * rnd(0.8, 1.2), y + sin(t) * r * rnd(0.8, 1.2))
  }
  ctx.closePath()
  ctx.fill()
}
function paving(ctx: Ctx) {
  ctx.fillStyle = '#555363'
  ctx.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 8; i++) {
    const y = i * 128 + 1
    for (let j = -1; j < 4; j++) {
      const x = j * 256 + 128 * (i % 2) + 1
      const v = Math.floor(rnd(156, 192))
      ctx.fillStyle = gradient(
        ctx,
        [
          `rgb(${v + 20} ${v + 12} ${v + 11})`,
          `rgb(${v} ${v - 3} ${v + 2})`,
          `rgb(${v - 10} ${v - 8} ${v - 5})`,
        ],
        y,
        126,
      )
      ctx.beginPath()
      ctx.roundRect(x, y, 254, 126, rnd(2, 10))
      ctx.fill()
      ctx.fillStyle = 'rgba(255,240,205,.47)'
      ctx.fillRect(x + 4, y, 246, 2)
      ctx.fillStyle = 'rgba(41,34,67,.32)'
      ctx.fillRect(x + 3, y + 123, 247, 3)
      ctx.fillRect(x + 250, y + 4, 3, 118)
      if (rnd() > 0.48) {
        const side = rnd() > 0.5 ? 1 : -1,
          px = x + rnd(8, 245)
        let a = px,
          b = y + (side < 0 ? 126 : 0)
        ctx.strokeStyle = '#50485f66'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(a, b)
        for (let k = 0; k < 5; k++) ctx.lineTo((a += rnd(-9, 8)), (b += side * rnd(2, 11)))
        ctx.stroke()
      }
      for (let k = 0; k < 50; k++) {
        ctx.fillStyle = rnd() > 0.6 ? '#5b4c5f0a' : '#f6e7dd0c'
        poly(ctx, x + rnd(3, 249), y + rnd(3, 120), rnd(2, 39))
      }
    }
  }
  noise(ctx, 8)
}
function roof(ctx: Ctx) {
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = gradient(
        ctx,
        ['#677583', '#a4bac5', '#869daa', '#41596b', '#d1dee3', '#8598a5', '#577182', '#35394e'],
        x,
        64,
        true,
      )
      ctx.fillRect(x, y, 64, 64)
      ctx.fillStyle = gradient(ctx, ['#21254300', '#17202d22', '#1a233495', '#c5e5ffa0'], y + 45, 19)
      ctx.fillRect(x, y + 45, 64, 19)
      ctx.fillStyle = 'rgba(16,26,59,' + rnd(0, 0.15) + ')'
      ctx.fillRect(x, y, 64, 64)
    }
  }
  noise(ctx, 6)
}
function lattice(ctx: Ctx) {
  ctx.fillStyle = gradient(ctx, ['#a85d50', '#f79948', '#ffce73', '#ffe3ae', '#ee9751'], 0, 512)
  ctx.fillRect(0, 0, 512, 512)
  ctx.strokeStyle = '#542532'
  ctx.lineWidth = 12
  for (let i = 0; i < 4; i++) {
    const x = i * 128
    ctx.strokeRect(x, 0, 128, 512)
    ctx.lineWidth = 6
    for (let j = 0; j < 2; j++) {
      const y = j * 392
      ctx.strokeRect(x, y, 128, 120)
      ctx.strokeRect(x + 21, y + 18, 86, 82)
      ctx.save()
      ctx.translate(x + 64, y + 59)
      ctx.rotate(PI / 4)
      ctx.strokeRect(-29, -29, 58, 58)
      ctx.restore()
    }
    ctx.strokeRect(x + 30, 120, 68, 272)
    ctx.lineWidth = 12
  }
  noise(ctx, 7)
}
function blossoms(ctx: Ctx) {
  // Open silhouettes stay feathery even when multiple clusters overlap.
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 28) * 176,
      x = 256 + cos(a) * r,
      y = 256 + sin(a) * r
    const extent = rnd(47, 99)
    for (let j = 0; j < 38; j++) {
      const v = rnd(0, tau),
        d = Math.sqrt(rnd()) * extent,
        px = x + cos(v) * d,
        py = y + sin(v) * d * 0.81
      const b = Math.floor(rnd(206, 261) - Math.max(0, py - 256) * 0.12)
      ctx.fillStyle = 'rgb(' + b + ' ' + b + ' ' + Math.min(255, b + 4) + ')'
      if (j < 12) poly(ctx, px, py, rnd(12, 27), 7)
      if (j < 23) poly(ctx, px, py, rnd(5, 17))
      const q = rnd(3, 8)
      for (let k = 0; k < 5; k++) poly(ctx, px + cos((k * tau) / 5) * q, py + sin((k * tau) / 5) * q, q * 0.85)
      ctx.fillStyle = '#fff7e3'
      poly(ctx, px, py, q * 0.44)
    }
  }
}
function tuft(ctx: Ctx) {
  for (let i = 0; i < 95; i++) {
    const x = rnd(33, 223),
      dx = (x - 128) * 0.32 + rnd(-26, 26),
      y = rnd(0, 143) + Math.abs(x - 128) * 0.68
    ctx.fillStyle = gradient(ctx, ['#fff', '#c7bead', '#8e757c'], y, 256 - y)
    ctx.beginPath()
    ctx.moveTo(x - 4, 256)
    ctx.quadraticCurveTo(x - 1, y + 20, x + dx, y)
    ctx.quadraticCurveTo(x + 5, y + 18, x + 4, 256)
    ctx.fill()
    if (i % 14 === 0) {
      ctx.fillStyle = '#fff'
      poly(ctx, x + dx, y, 6)
    }
  }
}

function grass(ctx: Ctx) {
  ctx.fillStyle = '#9eaaa0'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = ['#45584719', '#ffdb831d', '#3429401a', '#cfffe920'][i % 4]
    poly(ctx, rnd(0, 512), rnd(0, 512), rnd(1, i < 600 ? 68 : 10))
  }
  noise(ctx, 13)
}
function rough(ctx: Ctx) {
  ctx.fillStyle = '#cbd3d5'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 ? '#63556511' : '#fcf3df27'
    const x = rnd(-45, 512),
      y = rnd(-100, 512),
      w = rnd(3, 75),
      h = rnd(4, 146)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y - h * 0.12)
    ctx.lineTo(x + w * 0.6, y + h)
    ctx.lineTo(x - w * 0.2, y + h * 0.8)
    ctx.closePath()
    ctx.fill()
  }
  noise(ctx, 12)
}
export const shopNames = [
  '凝露堂',
  '听风阁',
  '浮光斋',
  '绛月坊',
  '沉香记',
  '云锦庄',
  '星罗社',
  '暮云茶',
  '幽兰书院',
  '望星关',
  '演武场',
]
function signs(ctx: Ctx) {
  for (let i = 0; i < shopNames.length; i++) {
    const y = 128 * i
    ctx.fillStyle = gradient(ctx, ['#140f21', '#412035', '#271f38'], y, 128)
    ctx.fillRect(0, y, 512, 128)
    ctx.strokeStyle = '#e6ac62'
    ctx.lineWidth = 4
    ctx.strokeRect(6, y + 6, 500, 116)
    ctx.lineWidth = 1.5
    ctx.strokeRect(13, y + 13, 486, 102)
    for (const x of [38, 474]) {
      ctx.save()
      ctx.translate(x, y + 64)
      ctx.rotate(PI / 4)
      ctx.strokeRect(-14, -14, 28, 28)
      ctx.strokeRect(-7, -7, 14, 14)
      ctx.restore()
    }
    ctx.fillStyle = '#ffe3a1'
    ctx.font = 'bold 80px KaiTi,STKaiti,"SimSun",serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const str = shopNames[i]
    for (let j = 0; j < str.length; j++) ctx.fillText(str[j], 256 + (j - str.length * 0.5 + 0.5) * 102, y + 68)
  }
}
function lantern(ctx: Ctx) {
  ctx.fillStyle = gradient(ctx, ['#ff501d', '#ff8840', '#ffdc79', '#fff2ce', '#ffbe55', '#ff571d'], 0, 256)
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 12) {
    ctx.fillStyle = '#b937263d'
    ctx.fillRect(0, i, 256, 2)
  }
  for (let i = 0; i < 256; i += 32) {
    ctx.fillStyle = '#b9372627'
    ctx.fillRect(i, 0, 1, 256)
  }
}
function fade(ctx: Ctx) {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.22, '#ffffffac')
  g.addColorStop(0.62, '#ffffff29')
  g.addColorStop(1, '#fff0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
}
export function pigments() {
  const lit = (map: T.Texture, alphaTest = 0) =>
    new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest })
  const glow = (map: T.Texture) => new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const white = canvas(128, 128, fade)
  const soft = new T.MeshBasicMaterial({
    vertexColors: true,
    map: white,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    opacity: 0.53,
  })
  const pool = soft.clone()
  pool.blending = T.AdditiveBlending
  pool.opacity = 0.45
  const pavingMat = lit(canvas(1024, 1024, paving)),
    earth = lit(canvas(512, 512, grass)),
    herbs = lit(canvas(256, 256, tuft), 0.45)
  for (const m of [pavingMat, earth, herbs]) m.userData.noShadow = true
  earth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 ground;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      ground=position.xz;
    `,
      )
    shader.fragmentShader =
      'varying vec2 ground;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float path=min(length(ground-vec2(0.,clamp(ground.y,-59.,-25.))),
                     length(ground-vec2(clamp(ground.x,0.,53.),-61.)));
      float shape=min(length(ground-vec2(0.,-59.))-5.9,length(ground-vec2(53.,-63.))-12.);
      float track=smoothstep(1.35,4.8,min(path,shape)+2.1*(sampledDiffuseColor.g-.44));
      vec3 dust=vec3(.42,.29,.2)*(.41+1.42*sampledDiffuseColor.g);
      vec3 greens=diffuseColor.rgb*mix(vec3(.64,.8,1.),vec3(1.45,1.08,.8),.5+.5*sin(ground.x*.57+ground.y*.19));
      diffuseColor.rgb=mix(dust,greens,track);
    `,
      )
  }
  earth.customProgramCacheKey = () => 'orchid-trail'
  const leaves = lit(canvas(512, 512, blossoms), 0.39)
  leaves.userData.dense = true
  leaves.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.28*normal);
    `,
    )
  }
  leaves.customProgramCacheKey = () => 'blossom-canopy'
  return {
    paving: pavingMat,
    earth,
    herbs,
    soft,
    pool,
    white,
    rock: lit(canvas(512, 512, rough)),
    roofs: lit(canvas(512, 512, roof)),
    lattice: glow(canvas(512, 512, lattice)),
    signs: glow(canvas(512, 2048, signs)),
    leaves,
    lamps: glow(canvas(256, 256, lantern)),
  }
}
export type Palette = ReturnType<typeof pigments>

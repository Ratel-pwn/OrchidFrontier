import './style.css'
import './menus.css'
import './hud.css'
import './studio.css'
import * as T from 'three'
import { Controls } from './controls'
import { Soundscape } from './audio'
import { Menus, orders, panels, type Settings } from './menus'
import { el, icon, primary, tool } from './icons'
import { Hud } from './hud'
import { goal, sites, type Site } from './navigation'
import { FieldView } from './field'
import { Studio } from './studio'
import { Contracts } from './sim/contracts'
import { VISTAS, type Game, type Location } from './sim'
import { configuration, configure, save, checkpoint } from './storage'
import { dist } from './sim/space'

const settings = configuration()
const sound = new Soundscape(settings.volume / 100, settings.music / 100)
const canvas = el('view') as HTMLCanvasElement
const menus = new Menus()
const input = new Controls(canvas, action)
let renderer: T.WebGLRenderer, field: FieldView, studio: Studio, game: Game | undefined, hud: Hud
let book = new Contracts(),
  mode: 'title' | 'studio' | 'game' = 'title'
let busy = false,
  previous = '',
  timeout = 0,
  lastVolume = settings.volume || 46
let clock = performance.now(),
  lastStep = 0

function toast(message: string, ms = 2700) {
  clearTimeout(timeout)
  el('toast').textContent = message
  el('toast').classList.add('show')
  timeout = window.setTimeout(() => el('toast').classList.remove('show'), ms)
}
function size() {
  if (!renderer) return
  const ratio = Math.min(
    [0.76, 1, 1.5][settings.quality],
    Math.sqrt((settings.quality === 2 ? 5200000 : 3200000) / (innerWidth * innerHeight)),
  )
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = settings.quality > 0
}
function progress(percent: number) {
  ;(el('loadbar') as HTMLProgressElement).value = percent
}
const paint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
function store() {
  if (game && !save(game, book)) toast('无法写入本机存档，请检查浏览器存储权限')
}
function settingsChanged() {
  sound.volume = settings.volume / 100
  sound.music = settings.music / 100
  sound.mix()
  input.sensitivity = settings.sensitivity / 100
  if (settings.volume) lastVolume = settings.volume
  configure(settings)
  el('home-tools').innerHTML =
    tool(settings.volume ? 'sound' : 'mute', settings.volume ? '静音' : '恢复声音', 'toggle') +
    tool('guide', '操作指南') +
    tool('settings', '系统设置')
}
function title() {
  store()
  mode = 'title'
  game = undefined
  menus.close()
  input.suspend()
  sound.combat = false
  el('toast').classList.remove('show')
  el('frontier').className = ''
  el('studio').hidden = el('hud').hidden = true
  el('home').hidden = false
  canvas.hidden = true
  el('journey').innerHTML =
    primary(checkpoint() ? '继续行动' : '进入幻境', 'start') +
    `<button data-action="gallery">${icon('gallery')}角色鉴赏</button><button data-action="roam">${icon('roam')}自由巡览</button>`
}
async function enter(dest: 'game' | 'studio', roam = false, lead?: number) {
  if (busy) return
  busy = true
  input.suspend()
  menus.close()
  el('loader').hidden = false
  progress(5)
  el('loadtext').textContent = dest === 'game' ? '前往幽兰边境' : '展开角色绘卷'
  await paint()
  try {
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      })
      renderer.shadowMap.type = T.PCFShadowMap
      renderer.setClearColor(0x000000, 0)
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        input.suspend()
        toast('图形设备连接中断，请刷新后继续行动', 60000)
      })
      canvas.addEventListener('webglcontextrestored', () => window.location.reload())
    }
    canvas.hidden = false
    el('home').hidden = true
    el('studio').hidden = true
    progress(22)
    size()
    if (dest === 'studio') {
      studio ??= new Studio(renderer)
      el('frontier').className = 'studio-mode'
      await studio.choose(0)
      studio.command('view', 0)
      studio.command('pose', 0)
      el('studio').hidden = false
      studio.render(0)
    } else {
      el('frontier').className = ''
      if (!field) {
        const next = new FieldView(renderer)
        await next.init(progress)
        field = next
        hud = new Hud(field.world.obstacles)
      }
      progress(83)
      size()
      game = field.create(roam)
      book = new Contracts()
      const prior = !roam && checkpoint()
      if (prior) {
        game.load(prior.main)
        book.load(prior.contracts)
      }
      if (lead !== undefined) game.switchHero(lead)
      input.yaw = game.player.viewYaw
      input.pitch = game.stage === 'boss' ? 0.06 : -0.07
      input.shoulder = 1
      menus.tracking = null
      field.frame(0.5, game, input, false)
      el('hud').hidden = false
      hud.update(game, field.cam, 0.5, goal(game, book, null), game.prompt, false)
      store()
    }
    progress(100)
    await paint()
    mode = dest
    if (mode === 'game') {
      input.resume()
      if (roam) toast('自由巡览　·　按 M 传送，不写入巡查进度')
    }
  } catch (error) {
    console.error(error)
    title()
    toast('场景加载失败，请检查本地资源与 WebGL 2 支持后重试', 8500)
  } finally {
    el('loader').hidden = true
    busy = false
    clock = performance.now()
  }
}
function open(name: string) {
  if (name !== menus.current) previous = menus.current === 'pause' ? 'pause' : ''
  el('toast').classList.remove('show')
  input.suspend()
  menus.show(name, settings, game, hud, book)
}
function close() {
  previous = ''
  menus.close()
  if (mode === 'game') input.resume()
}
function back() {
  if (previous === 'pause') {
    previous = ''
    open('pause')
  } else if (menus.current) close()
  else if (mode === 'studio') title()
}
function action(raw: string) {
  if (busy) return
  const [id, arg, sub] = raw.split(':'),
    n = Number(arg)
  if (id === 'fallback') {
    toast('鼠标未锁定，可用方向键转向，按 Esc 暂停后继续可重试', 4600)
    return
  }
  if (id === 'back') {
    back()
    return
  }
  if (id === 'home') {
    title()
    return
  }
  if (id === 'hide') {
    el('hud').hidden = !el('hud').hidden
    if (el('hud').hidden) toast('按 H 恢复界面', 1600)
    return
  }
  if (id === 'toggle') {
    settings.volume = settings.volume ? 0 : lastVolume
    settingsChanged()
    return
  }
  if (id === 'start' || id === 'roam' || id === 'lead') {
    void enter('game', id === 'roam', id === 'lead' ? n : undefined)
    return
  }
  if (id === 'gallery') {
    void enter('studio')
    return
  }
  if (id === 'model') {
    void studio.choose(n).catch(() => toast('角色资源未能加载'))
    return
  }
  if (['view', 'pose', 'playClip', 'expression'].includes(id)) {
    studio.command(id, n)
    return
  }
  if (id === 'quality') {
    settings.quality = n
    settingsChanged()
    size()
    open('settings')
    return
  }
  if (id === 'wheel') {
    menus.wheel(-1)
    return
  }
  if (id === 'cancelWheel') {
    menus.close()
    return
  }
  if (panels.includes(id) || ['pause', 'guide', 'credits', 'reference', 'reward'].includes(id)) {
    if (id === 'squad' && game) menus.hero = game.player.hero
    if (id === 'map' && game)
      menus.pin =
        menus.tracking ??
        (game.stage === 'return'
          ? 'academy'
          : (Object.keys(sites) as Site[]).sort(
              (a, b) => dist(game!.player, sites[a]) - dist(game!.player, sites[b]),
            )[0])
    open(id)
    return
  }
  if (!game) return
  switch (id) {
    case 'select':
      menus.hero = n
      open('squad')
      break
    case 'switch':
      game.switchHero(n)
      if (menus.current) close()
      break
    case 'pin':
      menus.pin = arg as Site
      open('map')
      break
    case 'track':
      menus.tracking = menus.tracking === arg ? null : (arg as Site)
      close()
      break
    case 'tp':
      if (game.teleport(arg as Location)) {
        const view = VISTAS[arg as Location]
        input.yaw = game.player.viewYaw
        input.pitch = game.stage === 'roam' ? view.pitch : -0.08
        field.resetView()
        menus.tracking = null
        close()
      }
      break
    case 'equip':
      game.equip(n, Number(sub))
      open('gear')
      break
    case 'order':
      game.order(orders[n])
      open('orders')
      break
    case 'contract':
      if (book.active?.id === arg) book.cancel()
      else book.select(arg)
      menus.tracking = null
      close()
      break
  }
  store()
}
function collect() {
  if (!game || game.prompt || game.training.phase !== 'idle') return false
  const text = book.collect(game.player)
  if (!text) return false
  toast(text, 4700)
  store()
  sound.fx('reward')
  return true
}
function frame(now: number) {
  const dt = Math.min(0.08, (now - clock) / 1000)
  clock = now
  if (busy || document.hidden || dt <= 0) return
  if (mode === 'studio' && !menus.current) {
    studio.render(dt)
    return
  }
  if (mode !== 'game' || !game || !input.active) return
  if (input.wheel) {
    menus.wheel(input.selector)
    return
  }
  field.showSurvey(book.current, game.time)
  field.frame(dt, game, input, true, collect)
  sound.combat = game.combat
  if (game.player.speed > 1.2 && now - lastStep > (game.player.speed > 6 ? 235 : 340)) {
    lastStep = now
    sound.fx('step')
  }
  for (const event of game.events.splice(0)) {
    if (event.type === 'save') store()
    else if (event.type === 'notice') toast(event.text, event.text.length > 15 ? 4300 : 2400)
    else {
      field.event(event)
      hud.event(event, field.cam)
      if (event.type !== 'shot' || !event.ally) sound.fx(event.type === 'pulse' ? event.kind : event.type)
      if (event.type === 'reward') {
        el('toast').classList.remove('show')
        open('reward')
      }
      if (event.type === 'respawn') {
        input.yaw = game.player.viewYaw
        input.pitch = game.stage === 'boss' ? 0.06 : -0.07
        field.resetView()
      }
    }
  }
  if (menus.tracking && dist(sites[menus.tracking], game.player) < 2.2) menus.tracking = null
  const prompt = game.prompt || (book.near(game.player) && game.training.phase === 'idle' ? '采集记忆' : '')
  hud.update(game, field.cam, dt, goal(game, book, menus.tracking), prompt, !!menus.tracking || !!book.current)
}
function loop(t: number) {
  requestAnimationFrame(loop)
  frame(t)
}
document.addEventListener('pointerdown', () => sound.start())
document.addEventListener('keydown', (e) => {
  if (e.code === 'F11') {
    const bridge = (window as Window & { chrome?: { webview?: { postMessage: (s: string) => void } } }).chrome
      ?.webview
    if (bridge) {
      e.preventDefault()
      bridge.postMessage('fullscreen')
    }
    e.stopPropagation()
    return
  }
  if (mode === 'title' && !menus.current && e.code === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
    sound.start()
    action('start')
  }
  if (
    !input.active &&
    mode === 'game' &&
    ({ KeyM: 'map', KeyB: 'gear', KeyC: 'squad', KeyV: 'orders', KeyJ: 'archive' } as Record<string, string>)[
      e.code
    ] === menus.current &&
    !e.repeat
  ) {
    e.preventDefault()
    e.stopPropagation()
    back()
  }
})
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button[data-action]')
  if (b) {
    action(b.dataset.action!)
    sound.fx('ui')
  }
})
document.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement
  const k = t.dataset.slider as keyof Settings
  if (k) {
    settings[k] = Number(t.value)
    t.nextElementSibling!.textContent = t.value
    settingsChanged()
  }
})
window.addEventListener('resize', size)
window.addEventListener('pagehide', store)
el('petals').innerHTML = Array.from(
  { length: 34 },
  (_, i) =>
    `<i style="top:${((i * 137) % 107) - 25}%;animation-duration:${11 + (i % 11)}s;animation-delay:-${i * 0.83}s;opacity:${0.36 + (i % 5) * 0.12}"></i>`,
).join('')
settingsChanged()
title()
if (new URLSearchParams(location.search).has('gallery')) {
  void enter('studio').then(() => {
    if (mode === 'studio') studio.command('view', 6)
  })
}
requestAnimationFrame(loop)

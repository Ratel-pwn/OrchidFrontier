import type { Input } from './sim/api'
import { clamp } from './sim/space'
export class Controls {
  private keys = new Set<string>()
  private edges: Input = {}
  private lastX = 0
  private lastY = 0
  private anchored = false
  private suppress = false
  private pressedAt = 0
  private unlocked = false
  active = false
  wheel = false
  yaw = 0
  pitch = -0.07
  aim = false
  firing = false
  sensitivity = 1
  shoulder = 1
  radius = 0
  selector = -1
  private angle = 0
  constructor(
    private canvas: HTMLCanvasElement,
    private action: (name: string) => void,
  ) {
    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      if (!this.active) {
        if (e.code === 'Escape' && !e.repeat) this.action('back')
        return
      }
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Escape') {
        this.action('pause')
        return
      }
      if (this.wheel) return
      this.keys.add(e.code)
      const hotkeys: Record<string, string> = {
        KeyM: 'map',
        KeyB: 'gear',
        KeyV: 'orders',
        KeyC: 'squad',
        KeyJ: 'archive',
        F1: 'guide',
        Digit1: 'switch:0',
        Digit2: 'switch:1',
        Digit3: 'switch:2',
        KeyP: 'pause',
      }
      if (hotkeys[e.code]) this.action(hotkeys[e.code])
      if (e.code === 'KeyX') this.shoulder *= -1
      if (e.code === 'KeyH') this.action('hide')
      if (e.code === 'KeyF') this.edges.interact = true
      if (e.code === 'KeyR') this.edges.reload = true
      if (e.code === 'KeyE') this.edges.e = true
      if (e.code === 'KeyQ') this.edges.q = true
      if (e.code === 'Space') this.edges.dodge = true
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.pressedAt = performance.now()
      if (e.code === 'Tab') {
        this.reset()
        this.wheel = true
        this.action('wheel')
      }
    })
    window.addEventListener('keyup', (e) => {
      if (!this.active) return
      if (e.code.startsWith('Shift') && this.keys.has(e.code) && performance.now() - this.pressedAt < 185)
        this.edges.dodge = true
      this.keys.delete(e.code)
      if (e.code === 'Tab' && this.wheel) {
        const index = this.selector
        this.reset()
        this.action(['map', 'squad', 'gear', 'orders', 'settings', 'archive'][index] ?? 'cancelWheel')
      }
    })
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('mousedown', (e) => {
      if (!this.active || this.wheel) return
      if (!document.pointerLockElement) this.lock()
      if (e.button === 0) {
        this.firing = true
        this.edges.fire = true
      }
      if (e.button === 2) this.aim = true
    })
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.firing = false
      if (e.button === 2) this.aim = false
    })
    window.addEventListener('mousemove', (e) => {
      if (!this.active) return
      const locked = document.pointerLockElement === canvas
      const dx = locked ? e.movementX : e.clientX - this.lastX,
        dy = locked ? e.movementY : e.clientY - this.lastY
      this.lastX = e.clientX
      this.lastY = e.clientY
      if (!this.anchored && !locked) {
        this.anchored = true
        return
      }
      if (this.wheel) {
        let x = this.radius * Math.sin(this.angle) + dx,
          y = -this.radius * Math.cos(this.angle) + dy
        this.radius = Math.min(133, Math.hypot(x, y))
        this.angle = Math.atan2(x, -y)
        this.selector = this.radius < 22 ? -1 : (Math.round((this.angle * 3) / Math.PI) + 6) % 6
      } else {
        const k = 0.0023 * this.sensitivity * (this.aim ? 0.62 : 1)
        this.yaw += dx * k
        this.pitch = clamp(this.pitch - dy * k, -1.18, 0.88)
      }
    })
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) {
        this.unlocked = false
        this.suppress = false
      } else if (this.active && !this.suppress) this.action('pause')
      this.suppress = false
      this.anchored = false
    })
    document.addEventListener('pointerlockerror', () => this.fallback())
    window.addEventListener('blur', () => {
      this.reset()
      if (this.active) this.action('pause')
    })
  }
  private fallback() {
    if (!this.active || this.unlocked) return
    this.unlocked = true
    this.action('fallback')
  }
  lock() {
    this.unlocked = false
    if (document.pointerLockElement || !this.active) return
    try {
      this.canvas.requestPointerLock()?.catch(() => this.fallback())
    } catch {
      this.fallback()
    }
  }
  resume() {
    this.active = true
    this.reset()
    this.lock()
  }
  suspend() {
    this.active = false
    this.reset()
    if (document.pointerLockElement) {
      this.suppress = true
      document.exitPointerLock()
    }
  }
  reset() {
    this.edges = {}
    this.keys.clear()
    this.firing = this.aim = this.wheel = this.anchored = false
    this.selector = -1
    this.radius = 0
  }
  read(dt: number): Input {
    const has = (k: string) => Number(this.keys.has(k))
    if (!document.pointerLockElement) {
      this.yaw += (has('ArrowRight') - has('ArrowLeft')) * 1.92 * dt
      this.pitch = clamp(this.pitch + (has('ArrowUp') - has('ArrowDown')) * 1.32 * dt, -1.18, 0.88)
    }
    const i = {
      yaw: this.yaw,
      aim: this.aim,
      forward: has('KeyW') - has('KeyS'),
      right: has('KeyD') - has('KeyA'),
      fire: this.firing,
      sprint:
        !this.aim && !!(has('ShiftLeft') || has('ShiftRight')) && performance.now() - this.pressedAt > 185,
      ...this.edges,
    }
    this.edges = {}
    return i
  }
}

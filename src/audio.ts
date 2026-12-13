// Small sample-free score. The bell melody and drone share the effect bus limiter.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private score?: GainNode
  private next = 0
  private step = 0
  private timer?: number
  private motif = [
    0, 7, 12, 14, 16, 0, 12, 7, 5, 9, 12, 17, 16, 14, 12, 0, -3, 4, 7, 12, 9, 7, 4, 2, -5, 2, 7, 9, 14, 12, 7,
    2,
  ]
  combat = false
  constructor(
    public volume: number,
    public music: number,
  ) {}
  start() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.score = c.createGain()
      const limiter = c.createDynamicsCompressor()
      this.master.connect(limiter).connect(c.destination)
      this.score.connect(this.master)
      const echo = c.createDelay(),
        wet = c.createGain()
      echo.delayTime.value = 0.365
      wet.gain.value = 0.24
      this.score.connect(echo).connect(wet).connect(echo)
      wet.connect(this.master)
      this.mix()
      this.timer = window.setInterval(() => this.tick(), 100)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  mix() {
    if (this.ctx) {
      this.master!.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08)
      this.score!.gain.setTargetAtTime(this.music, this.ctx.currentTime, 0.12)
    }
  }
  private note(
    freq: number,
    vol: number,
    attack: number,
    len: number,
    when: number,
    score = false,
    to = freq,
    type: OscillatorType = 'sine',
  ) {
    const c = this.ctx!
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, when)
    o.frequency.exponentialRampToValueAtTime(to, when + len)
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(vol, when + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, when + len)
    o.connect(g).connect(score ? this.score! : this.master!)
    o.start(when)
    o.stop(when + len + 0.01)
  }
  private tick() {
    const t = this.ctx!.currentTime
    if (document.hidden || !this.volume || !this.music) return
    this.next = Math.max(t, this.next)
    while (this.next < t + 0.2) {
      const s = this.step++ % 64,
        at = this.next,
        fast = this.combat
      const f = 220 * 2 ** (this.motif[s % 32] / 12)
      if (s % 8 === 0) {
        this.note(f / 2, 0.15, 0.48, 5.8, at, true)
        this.note(f * 0.75, 0.08, 0.87, 5.5, at, true)
      }
      if (fast || (s % 8 !== 5 && s % 8 !== 7 && s !== 31 && s < 61)) {
        this.note(f, 0.13, 0.009, 2.2, at, true)
        this.note(f * 2.003, 0.036, 0.007, 0.73, at, true)
        this.note(f * 3.01, 0.018, 0.003, 0.4, at, true)
      }
      if (s > 32 && s % 4 === 2) this.note(f * 2, 0.065, 0.26, 1.85, at, true)
      if (fast && s % 2 === 0) this.note(120, 0.22, 0.015, 0.44, at, true, 46)
      this.next += fast ? 0.245 : 0.416
    }
  }
  fx(kind: string) {
    if (!this.ctx || !this.volume) return
    const t = this.ctx.currentTime
    if (kind === 'shot') {
      this.note(960, 0.115, 0.005, 0.15, t, false, 150, 'triangle')
      this.note(210, 0.15, 0.003, 0.12, t, false, 44)
    } else if (kind === 'hit') this.note(1720, 0.075, 0.004, 0.15, t, false, 540)
    else if (kind === 'hurt') this.note(135, 0.23, 0.015, 0.42, t, false, 36, 'triangle')
    else if (kind === 'step') this.note(72 + Math.random() * 20, 0.08, 0.009, 0.125, t, false, 32, 'triangle')
    else if (kind === 'reload' || kind === 'ui' || kind === 'order')
      this.note(kind === 'reload' ? 550 : 880, 0.095, 0.005, 0.26, t, false, 1250)
    else if (kind === 'dodge') this.note(560, 0.12, 0.023, 0.32, t, false, 62, 'triangle')
    else
      (kind === 'reward' ? [1, 1.25, 1.5, 2, 2.5] : [1, 1.5, 2]).forEach((v, i) =>
        this.note(v * 330, 0.13, 0.03, 1, t + i * 0.075),
      )
  }
  dispose() {
    clearInterval(this.timer)
    void this.ctx?.close()
  }
}

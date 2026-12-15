import type { Point } from './api'
import { dist } from './space'

export type SurveyPoint = Point & { id: string; name: string; text: string }
export type Contract = {
  schema: 1
  id: string
  title: string
  author: string
  summary: string
  story: string
  points: SurveyPoint[]
}
export type ContractSave = { version: 2; active: string | null; collected: Record<string, string[]> }
export const SURVEY_RADIUS = 2.5

const record = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x)

const letters = 'abcdefghijklmnopqrstuvwxyz'
export function key(id: unknown): id is string {
  if (typeof id !== 'string' || id.length < 1 || id.length > 32 || !letters.includes(id[0])) return false
  for (let i = 1; i < id.length; i++) if (!(letters + '0123456789-').includes(id[i])) return false
  return true
}
export const packageId = (id: unknown): id is string =>
  typeof id === 'string' && id.split('.').length === 2 && id.split('.').every((k) => key(k))

export class Journal {
  private selected: Contract | null = null
  private counts = new Map<string, number>()
  constructor(private catalog: Contract[]) {}
  get active() {
    return this.selected
  }
  get current() {
    return this.selected?.points[this.progress(this.selected.id)] ?? null
  }
  progress(id: string) {
    return this.counts.get(id) ?? 0
  }
  done(id: string) {
    const contract = this.catalog.find((c) => c.id === id)
    return !!contract && this.progress(id) === contract.points.length
  }
  select(id: string) {
    const contract = this.catalog.find((c) => c.id === id)
    if (!contract || this.done(id)) return false
    this.selected = contract
    return true
  }
  cancel() {
    this.selected = null
  }
  near(player: Point) {
    return !!this.current && dist(this.current, player) <= SURVEY_RADIUS
  }
  collect(player: Point) {
    const c = this.selected,
      p = this.current
    if (!c || !p || !this.near(player)) return null
    this.counts.set(c.id, this.progress(c.id) + 1)
    if (this.done(c.id)) this.cancel()
    return p.text
  }
  save(): ContractSave {
    const collected: Record<string, string[]> = {}
    for (const c of this.catalog) {
      if (this.progress(c.id) > 0) collected[c.id] = c.points.slice(0, this.progress(c.id)).map((p) => p.id)
    }
    return { version: 2, active: this.selected?.id ?? null, collected }
  }

  /** V1 used counts. V2 keeps the longest unchanged prefix of each route by stable point IDs. */
  load(data: unknown) {
    if (
      !record(data) ||
      (data.version !== 1 && data.version !== 2) ||
      (data.active !== null && !packageId(data.active))
    )
      return false
    const raw = data.version === 1 ? data.progress : data.collected
    if (!record(raw)) return false
    const next = new Map<string, number>()
    for (const [id, value] of Object.entries(raw)) {
      if (!packageId(id)) return false
      const c = this.catalog.find((item) => item.id === id)
      if (data.version === 1) {
        if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 8) return false
        if (c) next.set(id, Math.min(c.points.length, value))
      } else {
        if (
          !Array.isArray(value) ||
          value.length > 8 ||
          !Array.from(value).every((k) => key(k)) ||
          new Set(value).size !== value.length
        )
          return false
        if (!c) continue
        let count = 0
        while (count < value.length && value[count] === c.points[count]?.id) count++
        next.set(id, count)
      }
    }
    this.counts = next
    this.cancel()
    if (data.active) this.select(data.active)
    return true
  }
}

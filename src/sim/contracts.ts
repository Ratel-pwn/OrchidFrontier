import lanterns from '../../content/contracts/lanterns.json'
import echo from '../../content/contracts/echo.json'
import type { Point } from './api'
import { INSTRUCTOR, LOCATIONS, STATION } from './content'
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
const prose = (x: unknown, length: number) =>
  typeof x === 'string' &&
  x.length <= length &&
  x.trim().length > 0 &&
  !/[<>&\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x)
const key = (id: unknown): id is string => typeof id === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(id)
const packageId = (id: unknown): id is string =>
  typeof id === 'string' && id.split('.').length === 2 && id.split('.').every(key)
const exact = (obj: Record<string, unknown>, fields: string[]) =>
  Object.keys(obj).length === fields.length && fields.every((k) => Object.hasOwn(obj, k))

/** Compose data only. Reject the whole catalog on conflicts so load order never changes the story. */
export function composeContracts(packs: readonly unknown[]): Contract[] {
  const ids = new Set<string>()
  return packs.map((pack, i) => {
    if (
      !record(pack) ||
      !exact(pack, ['schema', 'id', 'title', 'author', 'summary', 'story', 'points']) ||
      pack.schema !== 1 ||
      !packageId(pack.id) ||
      !prose(pack.title, 20) ||
      !prose(pack.author, 16) ||
      !prose(pack.summary, 64) ||
      !prose(pack.story, 300) ||
      !Array.isArray(pack.points) ||
      pack.points.length < 2 ||
      pack.points.length > 8
    ) {
      throw new Error('委托包格式错误 · ' + (i + 1))
    }
    if (ids.has(pack.id)) throw new Error('重复委托 ID · ' + pack.id)
    ids.add(pack.id)
    const points: SurveyPoint[] = []
    for (const p of pack.points) {
      if (
        !record(p) ||
        !exact(p, ['id', 'name', 'x', 'z', 'text']) ||
        !key(p.id) ||
        !prose(p.name, 16) ||
        !prose(p.text, 80) ||
        typeof p.x !== 'number' ||
        !(p.x >= -26 && p.x <= 77) ||
        typeof p.z !== 'number' ||
        !(p.z >= -94 && p.z <= 33)
      ) {
        throw new Error('勘察点格式错误 · ' + pack.id)
      }
      const pt = p as SurveyPoint
      if (
        points.some((item) => item.id === pt.id || dist(item, pt) <= SURVEY_RADIUS * 2) ||
        dist(pt, INSTRUCTOR) <= 4.5 + SURVEY_RADIUS ||
        dist(pt, STATION) <= 5 + SURVEY_RADIUS ||
        dist(pt, LOCATIONS.market) <= 4 + SURVEY_RADIUS
      ) {
        throw new Error('勘察点冲突 · ' + pack.id + ' · ' + pt.id)
      }
      points.push({ ...pt })
    }
    return { ...pack, points } as Contract
  })
}

export const CONTRACTS = composeContracts([lanterns, echo])

export class Contracts {
  private selected: Contract | null = null
  private counts = new Map<string, number>()
  private catalog: Contract[]
  constructor(packs?: readonly unknown[]) {
    this.catalog = packs ? composeContracts(packs) : CONTRACTS
  }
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
      if (this.progress(c.id)) collected[c.id] = c.points.slice(0, this.progress(c.id)).map((p) => p.id)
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
          !Array.from(value).every(key) ||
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

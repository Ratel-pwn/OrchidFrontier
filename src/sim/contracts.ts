import lanterns from '../../content/contracts/lanterns.json'
import echo from '../../content/contracts/echo.json'
import { INSTRUCTOR, LOCATIONS, STATION } from './content'
import { dist } from './space'

import { Journal, type Contract, type SurveyPoint, key, packageId, SURVEY_RADIUS } from './journal'
export { type Contract, type ContractSave, type SurveyPoint, SURVEY_RADIUS } from './journal'
const record = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x)
const prose = (x: unknown, length: number) =>
  typeof x === 'string' &&
  x.length <= length &&
  x.trim().length > 0 &&
  !/[<>&\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x)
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

export class Contracts extends Journal {
  constructor(packs?: readonly unknown[]) {
    super(packs ? composeContracts(packs) : CONTRACTS)
  }
}

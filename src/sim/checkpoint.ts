import type { Save, Stage } from './api'
import { LOCATIONS, LESSONS } from './content'

const stages: Stage[] = ['intro', 'valley', 'capture', 'ruins', 'boss', 'return', 'complete', 'roam']
const count = (n: number) => typeof n === 'number' && Number.isInteger(n) && n <= 9007199254740991 && n >= 0
export const validChoice = (n: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 3

/** Reject malformed payloads before changing live state. Timers and positions are not trusted. */
export function validSave(data: unknown): data is Save {
  if (!data || typeof data !== 'object') return false
  const s = data as Save
  return (
    s.version === 1 &&
    stages.includes(s.stage) &&
    validChoice(s.hero) &&
    (s.partner === undefined || (validChoice(s.partner) && s.partner !== s.hero)) &&
    Array.isArray(s.gear) &&
    s.gear.length === 3 &&
    Array.from(s.gear).every((n) => validChoice(n)) &&
    (s.learned === null || (typeof s.learned === 'string' && Object.keys(LESSONS).includes(s.learned))) &&
    count(s.triggers) &&
    count(s.victories) &&
    count(s.kills) &&
    Array.isArray(s.unlocked) &&
    s.unlocked.includes('academy') &&
    (s.stage !== 'roam' || s.unlocked.length === 4) &&
    s.unlocked.includes(s.checkpoint) &&
    s.unlocked.length <= 4 &&
    new Set(s.unlocked).size === s.unlocked.length &&
    Array.from(s.unlocked).every((id) => typeof id === 'string' && Object.keys(LOCATIONS).includes(id))
  )
}

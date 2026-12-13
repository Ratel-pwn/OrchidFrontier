import type { Settings } from './menus'
import type { Game } from './sim'
import { validSave } from './sim/checkpoint'
import { Contracts } from './sim/contracts'
export const progressKey = 'orchid.frontier.run.v1'
const configKey = 'orchid.frontier.settings.v1'
function get(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
function put(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function configuration(): Settings {
  const raw = get(configKey)
  function number(key: string, base: number, min: number, max: number) {
    const v = raw?.[key]
    return Number.isInteger(v) && v >= min && v <= max ? v : base
  }
  return {
    volume: number('volume', 46, 0, 100),
    music: number('music', 52, 0, 100),
    sensitivity: number('sensitivity', 100, 25, 200),
    quality: number('quality', 1, 0, 2),
  }
}
export function configure(s: Settings) {
  return put(configKey, s)
}
export function checkpoint() {
  const run = get(progressKey)
  return validSave(run?.main) && run.main.stage !== 'roam' ? run : null
}
export function save(game: Game, book: Contracts) {
  if (game.stage === 'roam') return true
  return put(progressKey, { main: game.save(), contracts: book.save() })
}

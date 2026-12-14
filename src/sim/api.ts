export type Point = { x: number; z: number }
export type Vec3 = Point & { y: number }
export type Obstacle = Point & { w: number; d: number; h: number }
export type HeroId = 0 | 1 | 2
export type Stage = 'intro' | 'valley' | 'capture' | 'ruins' | 'boss' | 'return' | 'complete' | 'roam'
export type Order = 'follow' | 'focus' | 'hold'
export type Lesson = 'shot' | 'skill' | 'dodge'
export type Location = 'academy' | 'market' | 'valley' | 'ruins'
export type Gear = [number, number, number]
export type Input = {
  /** Local axes, positive forward and right. Held buttons except dodge, reload, e, q, interact (pressed edges). */
  forward?: number
  right?: number
  /** View direction, independent of the character's facing. */
  yaw?: number
  aim?: boolean
  sprint?: boolean
  fire?: boolean
  dodge?: boolean
  reload?: boolean
  e?: boolean
  q?: boolean
  interact?: boolean
  origin?: Vec3 | ((at: Point) => Vec3)
  direction?: Vec3
}
export type Actor = Point & { yaw: number; hp: number; maxHp: number; speed: number; hit: number }
export type Player = Actor & {
  viewYaw: number
  hero: HeroId
  shield: number
  ammo: number
  stamina: number
  reload: number
  dodge: number
  dodgeCd: number
  eCd: number
  qCd: number
  invuln: number
}
export type Partner = Actor & { hero: HeroId; order: Order; revive: number; boosted: number }
export type Enemy = Actor & {
  id: number
  kind: 'mutant' | 'guardian'
  radius: number
  height: number
  windup: number
  duration: number
  target: Point
  range: number
  slow: number
}
export type Field = Point & { kind: 'heal' | 'shield'; radius: number; time: number }
export type Training = {
  phase: 'idle' | 'target' | 'demo' | 'ready'
  learned: Lesson | null
  demo: Lesson | null
  triggers: number
  log: string[]
}
export type Stats = {
  damage: number
  interval: number
  maxAmmo: number
  reload: number
  hp: number
  speed: number
  cooldown: number
}
export type Objective = Point & { title: string; detail: string }
export type GameEvent =
  | { type: 'shot'; from: Vec3; to: Vec3; ally: boolean; hero: HeroId }
  | { type: 'hit'; at: Vec3; amount: number; crit: boolean; kill: boolean; ally: boolean }
  | { type: 'pulse'; at: Vec3; radius: number; kind: 'damage' | 'heal' | 'shield' | 'dodge' | 'enemy' | 'warp' }
  | { type: 'notice'; text: string }
  | { type: 'hurt' | 'reload' | 'reward' | 'respawn' | 'save' }
export type Save = {
  version: 1
  stage: Stage
  unlocked: Location[]
  hero: HeroId
  partner?: HeroId
  gear: Gear
  learned: Lesson | null
  triggers: number
  victories: number
  kills: number
  checkpoint: Location
}
export interface Simulation {
  player: Player
  partner: Partner
  enemies: Enemy[]
  fields: Field[]
  events: GameEvent[]
  stage: Stage
  training: Training
  unlocked: Location[]
  gear: Gear
  stats: Stats
  /** seconds, percent capture 0..100, cumulative victories & kills */
  time: number
  capture: number
  victories: number
  kills: number
  readonly prompt: string
  readonly objective: Objective
  readonly location: string
  readonly combat: boolean
  update(dt: number, input?: Input): void
  switchHero(id: number): void
  equip(slot: number, option: number): void
  order(order: Order): void
  teleport(location: Location): boolean
  save(): Save
  load(data: unknown): boolean
}

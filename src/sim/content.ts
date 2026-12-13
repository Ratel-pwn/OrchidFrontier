import type { Gear, HeroId, Lesson, Location, Point, Stats } from './api'

export const LOCATIONS: Record<Location, Point & { name: string }> = {
  academy: { x: 0, z: 22, name: '学院' },
  market: { x: -6, z: -4, name: '集市' },
  valley: { x: 0, z: -59, name: '幽兰谷' },
  ruins: { x: 53, z: -63, name: '东部遗迹' },
}
export const LANDINGS: Record<Location, Point> = {
  academy: { x: 0, z: 21 },
  market: { x: -6, z: -4 },
  valley: { x: 1.5, z: -57.5 },
  ruins: { x: 53, z: -63 },
}
// Free exploration opens on a landmark, away from the patrol checkpoints.
export const VISTAS = {
  academy: { x: 0, z: 21, yaw: 0, pitch: -0.055 },
  market: { x: 1.5, z: -3.2, yaw: -1.78, pitch: 0.08 },
  valley: { x: 2, z: -47, yaw: -0.18, pitch: 0.102 },
  ruins: { x: 51, z: -52, yaw: 0.055, pitch: 0.169 },
}
export const INSTRUCTOR = { x: 0, z: 16 }
export const STATION = { x: 14, z: 14 }
export const TARGET = { x: 14, y: 1.45, z: 6 }
export const CAPTURE_RADIUS = 6
export const LESSONS: Record<Lesson, string> = { shot: '连射', skill: '战技', dodge: '侧闪' }

export const HEROES = [
  {
    name: '默翎',
    role: '爆发',
    e: '裂解脉冲',
    q: '夜阑绽放',
    eCd: 5,
    qCd: 18,
    eDesc: '击穿前方 26 米内的敌人，造成 95 点伤害。',
    qDesc: '向周围 15 米连续释放三次冲击，每次造成 82 点伤害。',
    hp: 160,
    damage: 22,
    speed: 5.4,
  },
  {
    name: '默羽',
    role: '支援',
    e: '回春药雾',
    q: '生息脉场',
    eCd: 7,
    qCd: 19,
    eDesc: '为自己与伙伴恢复 48 点生命，伙伴射速提高 6 秒。',
    qDesc: '展开半径 8 米的脉场，持续 8 秒，每秒恢复 20 点生命。',
    hp: 175,
    damage: 18,
    speed: 5.6,
  },
  {
    name: '玉',
    role: '守护',
    e: '金翎结界',
    q: '明王降临',
    eCd: 8,
    qCd: 20,
    eDesc: '获得 75 点护盾，减速周围 7 米内的敌人，持续 5 秒。',
    qDesc: '击退周围 11 米的敌人，造成 145 点伤害并打断蓄力。',
    hp: 230,
    damage: 17,
    speed: 5,
  },
]
export const GEAR = [
  {
    name: '灵铳',
    options: [
      { name: '星轨', desc: '标准射速与威力' },
      { name: '追萤', desc: '射速 +33% · 伤害 −16%' },
      { name: '断岳', desc: '伤害 +55% · 射速 −28%' },
    ],
  },
  {
    name: '弹匣',
    options: [
      { name: '流晶匣', desc: '24 发 · 换弹 1.4 秒' },
      { name: '扩容匣', desc: '36 发 · 换弹 1.9 秒' },
      { name: '速装匣', desc: '18 发 · 换弹 0.8 秒' },
    ],
  },
  {
    name: '灵核',
    options: [
      { name: '玄岩', desc: '生命上限 +35' },
      { name: '风铃', desc: '移动速度 +18%' },
      { name: '流时', desc: '战技与终结技冷却 −20%' },
    ],
  },
]

export function stats(hero: HeroId, [gun, magazine, core]: Gear): Stats {
  const base = HEROES[hero]
  return {
    damage: Math.round(base.damage * [1, 0.84, 1.55][gun]),
    interval: 0.15 / [1, 4 / 3, 0.72][gun],
    maxAmmo: [24, 36, 18][magazine],
    reload: [1.4, 1.9, 0.8][magazine],
    hp: base.hp + (core === 0 ? 35 : 0),
    speed: base.speed * (core === 1 ? 1.18 : 1),
    cooldown: core === 2 ? 0.8 : 1,
  }
}

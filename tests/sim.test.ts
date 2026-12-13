import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { CAPTURE_RADIUS, Game, HEROES, LOCATIONS, STATION, TARGET } from '../src/sim'
import type { GameEvent, Input, Lesson, Location, Point, Stage } from '../src/sim'
import { at, bearing, dist, Space, yawTo } from '../src/sim/space'
import { CONTRACTS, Contracts } from '../src/sim/contracts'

const obstacles: import('../src/sim').Obstacle[] = process.env.ORCHID_COLLIDERS
  ? JSON.parse(readFileSync(process.env.ORCHID_COLLIDERS, 'utf8'))
  : [
      { x: 0, z: -59, w: 1.3, d: 1.3, h: 1.4 },
      { x: -16, z: -24, w: 23, d: 1, h: 6 },
      { x: 16, z: -24, w: 23, d: 1, h: 6 },
    ]
const step = 1 / 30

function walk(g: Game, to: Point, sprint = true) {
  for (let i = 0; i < 500; i++) {
    if (dist(g.player, to) < 0.32) return
    g.update(step, { forward: 1, sprint, yaw: yawTo(g.player, to) })
  }
  assert.fail('Path blocked ' + JSON.stringify({ to, player: g.player }))
}

function aim(g: Game, target: Point, height = 1.25): Input {
  const p = g.player,
    yaw = yawTo(p, target)
  const origin = {
    x: p.x + Math.cos(yaw) * 0.54 - Math.sin(yaw) * 3.2,
    y: 2.1,
    z: p.z + Math.sin(yaw) * 0.54 + Math.cos(yaw) * 3.2,
  }
  return { yaw, origin, direction: bearing(origin, at(target, height)), fire: true }
}

function deploy(g: Game, lesson: Lesson) {
  walk(g, STATION)
  g.update(step, { interact: true })
  assert.equal(g.training.phase, 'target')
  g.update(step, aim(g, TARGET, TARGET.y))
  assert.equal(g.training.phase, 'demo')
  g.update(0.3, aim(g, TARGET, TARGET.y))
  assert.equal(g.training.phase, 'demo')
  g.update(0.2)
  g.update(step, { fire: lesson === 'shot', e: lesson === 'skill', dodge: lesson === 'dodge' })
  assert.equal(g.training.demo, lesson)
  g.update(0.35)
  walk(g, STATION)
  g.update(step, { interact: true })
  assert.equal(g.training.learned, lesson)
  assert.equal(g.training.phase, 'idle')
}

function resume(stage: Stage, checkpoint: Location, hero: number = 0) {
  const g = new Game(obstacles)
  assert.ok(
    g.load({
      ...g.save(),
      stage,
      checkpoint,
      hero,
      partner: hero === 1 ? 0 : 1,
      unlocked: Object.keys(LOCATIONS),
    }),
  )
  g.events.length = 0
  return g
}

function fight(g: Game, until: Stage) {
  const log: GameEvent[] = []
  for (let i = 0; i < 1800 && g.stage !== until; i++) {
    const nearest = [...g.enemies].sort((a, b) => dist(g.player, a) - dist(g.player, b))[0]
    const input: Input = nearest ? aim(g, nearest, nearest.kind === 'guardian' ? 2.8 : 1.35) : {}
    if (nearest) {
      input.e = !g.player.eCd && dist(g.player, nearest) < 20
      input.q = !g.player.qCd && dist(g.player, nearest) < 14
      if (nearest.kind === 'guardian' && nearest.windup > 0 && nearest.windup < 0.24 && !g.player.dodgeCd) {
        input.dodge = true
        input.right = nearest.x > g.player.x ? 1 : -1
      }
    }
    g.update(step, input)
    log.push(...g.events.splice(0))
    assert.equal(
      log.some((e) => e.type === 'respawn'),
      false,
      'route must be survivable',
    )
  }
  assert.equal(g.stage, until, JSON.stringify(g.enemies))
  return log
}

test('complete a patrol with movement, camera aiming, training, capture, boss, report and replay', () => {
  const g = new Game(obstacles)
  assert.equal(g.stage, 'intro')
  assert.equal(g.prompt, '')
  assert.equal(g.teleport('ruins'), false)
  walk(g, { x: 0, z: 18 })
  g.update(step, { interact: true })
  assert.equal(g.stage, 'valley')
  assert.equal(g.enemies.length, 3)
  deploy(g, 'shot')
  walk(g, { x: 1.5, z: 9 })
  walk(g, { x: 1.5, z: -54 })
  assert.ok(g.combat)
  assert.equal(g.teleport('academy'), false)
  fight(g, 'capture')
  assert.equal(g.kills, 3)
  assert.ok(g.training.triggers > 0)
  assert.ok(g.training.log.length > 0)
  assert.ok(dist(g.player, LOCATIONS.valley) < CAPTURE_RADIUS)
  fight(g, 'ruins')
  assert.equal(g.capture, 100)
  assert.equal(g.kills, 7)
  walk(g, { x: 2, z: -61 })
  walk(g, { x: 42, z: -61 })
  fight(g, 'boss')
  assert.equal(g.enemies.length, 1)
  assert.equal(g.enemies[0].kind, 'guardian')
  const log = fight(g, 'return')
  assert.ok(log.some((e) => e.type === 'pulse' && e.kind === 'enemy'))
  assert.ok(log.some((e) => e.type === 'reload'))
  assert.equal(g.kills, 11)
  assert.deepEqual(g.unlocked, ['academy', 'market', 'valley', 'ruins'])
  assert.ok(g.teleport('academy'))
  walk(g, { x: 0, z: 18 })
  g.update(step, { interact: true })
  assert.equal(g.stage, 'complete')
  assert.equal(g.victories, 1)
  assert.ok(g.events.some((e) => e.type === 'reward'))
  g.update(step, { interact: true })
  assert.equal(g.stage, 'valley')
  assert.equal(g.capture, 0)
  assert.equal(g.enemies.length, 3)
  assert.equal(g.victories, 1)
})

test('capture is paused away from the relay and while a mutant contests the ring', () => {
  const g = resume('capture', 'academy')
  g.update(3)
  assert.equal(g.capture, 0)
  assert.ok(g.teleport('valley'))
  g.order('hold')
  g.update(4)
  assert.ok(g.enemies.some((e) => dist(e, LOCATIONS.valley) < CAPTURE_RADIUS))
  const progress = g.capture
  g.update(0.3)
  assert.equal(g.capture, progress)
})

test('guardian locks its telegraph, allowing walking, dodging, or absorbing the hit', () => {
  const g = resume('boss', 'ruins')
  g.update(3.9)
  const boss = g.enemies[0]
  assert.ok(boss.windup)
  const point = { ...boss.target }
  g.update(boss.windup, { forward: 1, sprint: true })
  assert.deepEqual(boss.target, point)
  assert.equal(g.player.hp, g.player.maxHp)
  g.update(2.9)
  assert.ok(boss.windup > 0)
  g.update(boss.windup, { dodge: true })
  assert.equal(g.player.hp, g.player.maxHp)
  g.update(3.3)
  assert.ok(g.player.hp < g.player.maxHp)
  g.update(15)
  assert.ok(g.events.some((e) => e.type === 'respawn'))
  assert.equal(g.player.hp, g.player.maxHp)
  assert.equal(g.stage, 'boss')
})

test('safe free exploration unlocks all beacons, never spawns enemies or forces a patrol', () => {
  const g = new Game(obstacles, true)
  for (const id of Object.keys(LOCATIONS) as Location[]) {
    assert.ok(g.teleport(id))
    g.update(3)
    assert.equal(g.enemies.length, 0)
  }
  assert.equal(g.stage, 'roam')
  assert.equal(g.objective.title, '自由巡览')
})

test('camera and muzzle both respect cover, including the training target', () => {
  const g = new Game([{ x: 14, z: 10, w: 1.4, d: 0.4, h: 2 }])
  walk(g, STATION)
  g.update(step, { interact: true })
  const side = { x: 18, z: 13, y: 1.7 }
  g.update(step, { fire: true, origin: side, direction: bearing(side, TARGET) })
  assert.equal(g.training.phase, 'target')
  const shot = g.events.find((e) => e.type === 'shot')
  assert.ok(shot?.type === 'shot')
  assert.ok(Math.abs(shot.to.z - 10.2) < 0.001)
  g.update(0.2)
  g.update(step, aim(g, TARGET))
  assert.equal(g.training.phase, 'target')
  walk(g, { x: 17, z: 14 })
  g.update(step, aim(g, TARGET))
  assert.equal(g.training.phase, 'demo')
})

test('gear affects actual ammo, firing, reload, mobility, health and skill cooldowns', () => {
  const g = new Game()
  const damage = g.stats.damage,
    hp = g.player.maxHp,
    speed = g.stats.speed
  g.equip(0, 2)
  assert.ok(g.stats.damage > damage)
  g.equip(0, 1)
  assert.ok(g.stats.damage < damage)
  g.equip(1, 1)
  assert.equal(g.player.ammo, 36)
  g.update(0.5, { fire: true })
  assert.equal(g.player.ammo, 31)
  g.update(1, { reload: true })
  assert.ok(g.player.reload > 0)
  g.update(1)
  assert.equal(g.player.ammo, 36)
  g.equip(2, 1)
  assert.ok(g.player.maxHp < hp)
  assert.ok(g.stats.speed > speed)
  assert.equal(g.player.hp, g.player.maxHp)
  g.equip(2, 2)
  g.update(1 / 60, { e: true })
  assert.equal(g.player.eCd, HEROES[0].eCd * 0.8)
  const before = g.player.eCd
  g.switchHero(2)
  g.update(0.5, { e: true })
  assert.equal(g.player.shield, 0)
  assert.ok(g.player.eCd < before)
})

test('all six skills resolve in the field, including three discrete pulses and an interrupt', () => {
  const burst = resume('boss', 'ruins')
  const target = burst.enemies[0]
  burst.update(0.85, { yaw: yawTo(burst.player, target), e: true, q: true })
  const hits = burst.events.filter((e) => e.type === 'hit' && !e.ally)
  assert.deepEqual(
    hits.map((e) => (e.type === 'hit' ? e.amount : -1)),
    [95, 82, 82, 82],
  )
  const support = resume('boss', 'ruins', 1)
  support.player.hp = support.partner.hp = 15
  support.update(0.05, { e: true, q: true })
  assert.ok(support.partner.boosted > 5)
  assert.ok(support.player.hp >= 63 && support.partner.hp >= 63)
  const post = support.player.hp
  support.update(1)
  assert.ok(support.player.hp >= post + 19.99)
  const tank = resume('boss', 'ruins', 2)
  const boss = tank.enemies[0]
  tank.update(3.9, { e: true })
  assert.equal(tank.player.shield, 75)
  assert.ok(boss.slow && boss.windup)
  const start = dist(tank.player, boss)
  tank.update(step, { q: true })
  assert.equal(boss.windup, 0)
  assert.ok(dist(tank.player, boss) > start + 2)
  tank.update(1.2)
  assert.equal(tank.player.shield, 0)
})

test('checkpoint restore validates atomically, separates saved arrays and preserves learned behavior', () => {
  const g = new Game()
  g.switchHero(2)
  g.equip(1, 1)
  deploy(g, 'skill')
  const data = g.save()
  for (const broken of [
    null,
    {},
    { ...data, version: 2 },
    { ...data, hero: 3 },
    { ...data, gear: [1, 2] },
    { ...data, gear: [0, 1, '2'] },
    { ...data, learned: 'heal' },
    { ...data, stage: 'ending' },
    { ...data, kills: -1 },
    { ...data, checkpoint: 'ruins' },
    { ...data, unlocked: ['academy', '__proto__'] },
  ]) {
    assert.equal(g.load(broken), false)
    assert.deepEqual(g.save(), data)
  }
  const fresh = new Game()
  assert.ok(fresh.load(JSON.parse(JSON.stringify(data))))
  assert.deepEqual(fresh.save(), data)
  assert.equal(fresh.player.ammo, 36)
  assert.equal(fresh.training.learned, 'skill')
  data.gear[1] = 0
  assert.equal(fresh.gear[1], 1)
  assert.equal(g.gear[1], 1)
})

test('orders control position and attack choice, with a learned dodge and field skill trigger', () => {
  const g = new Game()
  deploy(g, 'dodge')
  const atStation = { x: g.partner.x, z: g.partner.z }
  g.order('hold')
  walk(g, { x: 0, z: 18 })
  assert.ok(dist(g.partner, atStation) < 0.5)
  g.order('follow')
  g.update(3)
  assert.ok(dist(g.player, g.partner) < 3)
  g.update(step, { interact: true })
  walk(g, { x: 0, z: -45 })
  assert.ok(g.training.triggers > 0)
  assert.ok(g.training.log[0].includes('侧闪'))
  g.order('focus')
  const target = g.enemies[1]
  g.update(step, aim(g, target))
  g.events.length = 0
  g.update(0.8)
  const hit = g.events.find((e) => e.type === 'shot' && e.ally)
  assert.ok(hit?.type === 'shot' && hit.to.x > 0)
  const skilled = resume('boss', 'ruins')
  assert.ok(skilled.load({ ...skilled.save(), learned: 'skill' }))
  skilled.update(step)
  assert.ok(skilled.partner.boosted > 0)
  assert.ok(skilled.training.log[0].includes(HEROES[1].e))
})

test('collision resists tunneling, allows sliding and routes around the relay', () => {
  const space = new Space(obstacles)
  const p = { x: 0, z: -56 }
  space.move(p, 0, -9, 0.3)
  assert.ok(p.z >= -58.05)
  space.move(p, 1.5, -1, 0.3)
  assert.ok(p.x > 1.4)
  p.x = 0
  p.z = -56
  const goal = { x: 0, z: -62 }
  for (let i = 0; i < 200; i++) {
    space.toward(p, goal, 0.06, 0.3, i / 60)
    assert.ok(space.vacant(p, 0.3))
  }
  assert.ok(dist(p, goal) < 0.2)
})

test('sprint exhausts, recovers on a delay and never overlaps an active dodge', () => {
  const g = new Game()
  g.update(1, { forward: 1, sprint: true })
  assert.ok(g.player.speed > g.stats.speed * 1.7)
  assert.ok(Math.abs(g.player.stamina - 85) < 0.01)
  g.update(5.7, { forward: 1, sprint: true })
  assert.equal(g.player.stamina, 0)
  assert.ok(g.player.speed < 6)
  g.update(0.3)
  assert.equal(g.player.stamina, 0)
  const before = g.player.x
  g.update(0.2, { dodge: true })
  assert.ok(g.player.invuln > 0)
  g.update(0.2, { dodge: true })
  assert.ok(Math.abs(g.player.x - before - 4.76) < 0.01)
  g.update(5)
  assert.equal(g.player.stamina, 100)
})

test('the shield absorbs the guardian strike and the market replenishes the squad', () => {
  const g = resume('boss', 'ruins', 2)
  g.update(4.5)
  const before = g.player.hp
  g.update(0.9, { e: true })
  assert.equal(g.player.hp, before)
  assert.equal(g.player.shield, 10)
  const town = resume('valley', 'market')
  town.player.hp = town.partner.hp = 20
  town.update(0.5, { fire: true })
  assert.ok(town.player.ammo < town.stats.maxAmmo)
  town.update(step, { interact: true })
  assert.equal(town.player.hp, town.player.maxHp)
  assert.equal(town.partner.hp, town.partner.maxHp)
  assert.equal(town.player.ammo, town.stats.maxAmmo)
})

test('critical hits use the camera intersection height and trained volleys have distinct shots', () => {
  const g = resume('boss', 'ruins')
  assert.ok(g.load({ ...g.save(), learned: 'shot' }))
  g.update(step, aim(g, g.enemies[0], 3.75))
  const critical = g.events.find((e) => e.type === 'hit' && e.crit)
  assert.ok(critical?.type === 'hit' && critical.amount > g.stats.damage)
  const volley = () => g.events.filter((e) => e.type === 'shot' && e.ally).length
  assert.equal(volley(), 1)
  g.update(0.1)
  assert.equal(volley(), 2)
  g.update(0.1)
  assert.equal(volley(), 3)
})

test('revisiting unlocked beacons updates the checkpoint, and loading retains the same pair of heroes', () => {
  const g = resume('valley', 'academy')
  g.switchHero(2)
  g.switchHero(1)
  assert.equal(g.partner.hero, 2)
  walk(g, { x: 1.5, z: -47 })
  const save = g.save()
  assert.equal(save.checkpoint, 'valley')
  const restored = new Game(obstacles)
  assert.ok(restored.load(save))
  assert.equal(restored.player.hero, 1)
  assert.equal(restored.partner.hero, 2)
  assert.ok(dist(restored.player, LOCATIONS.valley) < 3)
  const legacy = { ...save }
  delete legacy.partner
  assert.ok(restored.load(legacy))
  assert.notEqual(restored.player.hero, restored.partner.hero)
  assert.equal(restored.load({ ...save, partner: save.hero }), false)
})

test('fully automatic fire follows the gear interval at 30, 60, 90 and 144 Hz', () => {
  for (const gun of [0, 1, 2]) {
    for (const fps of [30, 60, 90, 144]) {
      const g = new Game()
      g.equip(0, gun)
      g.equip(1, 1)
      for (let i = 0; i < fps * 3; i++) g.update(1 / fps, { fire: true })
      assert.equal(36 - g.player.ammo, Math.ceil(3 / g.stats.interval), gun + ' at ' + fps + ' Hz')
    }
  }
})

test('both story routes can be walked in sequence without F actions from the main game', () => {
  const g = new Game(obstacles, true)
  const book = new Contracts()
  for (const contract of CONTRACTS) {
    assert.ok(book.select(contract.id))
    assert.equal(book.active, contract)
    for (const point of contract.points) {
      walk(g, point)
      assert.ok(book.near(g.player))
      assert.equal(g.prompt, '')
      assert.equal(book.collect(g.player), point.text)
    }
    assert.ok(book.done(contract.id))
  }
})

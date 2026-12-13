import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/sim'
import { Contracts } from '../src/sim/contracts'
import { checkpoint, configuration, progressKey, save } from '../src/storage'

test('roaming never replaces the main save, even after a warp and equipment changes', () => {
  const entries = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => entries.get(k) ?? null,
      setItem: (k: string, v: string) => entries.set(k, v),
    },
    configurable: true,
  })
  const main = new Game(),
    tour = new Game([], true),
    b = new Contracts()
  main.equip(1, 1)
  b.select('zhuli.lanterns')
  assert.ok(save(main, b))
  const before = entries.get(progressKey)
  tour.teleport('valley')
  tour.switchHero(1)
  tour.equip(1, 2)
  assert.ok(save(tour, new Contracts()))
  assert.equal(entries.get(progressKey), before)
  assert.equal(checkpoint().main.gear[1], 1)
  assert.equal(checkpoint().contracts.active, 'zhuli.lanterns')
  entries.set(progressKey, '{')
  assert.equal(checkpoint(), null)
  entries.set(progressKey, JSON.stringify({ main: tour.save() }))
  assert.equal(checkpoint(), null)
})
test('storage denial keeps settings usable and reports inability to persist', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    get() {
      throw new Error('access denied')
    },
    configurable: true,
  })
  assert.equal(configuration().quality, 1)
  assert.equal(checkpoint(), null)
  assert.equal(save(new Game(), new Contracts()), false)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CONTRACTS, Contracts, composeContracts, SURVEY_RADIUS } from '../src/sim/contracts'
import { INSTRUCTOR } from '../src/sim'

const [town, wild] = CONTRACTS

test('an active route accepts only its next point, resumes after a switch, and unlocks its story', () => {
  const book = new Contracts()
  assert.equal(book.active, null)
  assert.equal(book.select('missing.route'), false)
  assert.ok(book.select(town.id))
  assert.equal(book.collect(town.points[1]), null)
  const p = town.points[0]
  assert.equal(book.near({ x: p.x + SURVEY_RADIUS + 0.1, z: p.z }), false)
  assert.equal(book.collect({ x: p.x + SURVEY_RADIUS, z: p.z }), p.text)
  assert.equal(book.collect(p), null)
  assert.ok(book.select(wild.id))
  assert.equal(book.collect(wild.points[0]), wild.points[0].text)
  book.cancel()
  assert.equal(book.current, null)
  assert.ok(book.select(town.id))
  assert.equal(book.progress(town.id), 1)
  const copy = new Contracts([wild, town])
  assert.ok(copy.load(JSON.parse(JSON.stringify(book.save()))))
  assert.equal(copy.active?.id, town.id)
  for (const point of town.points.slice(1)) assert.equal(copy.collect(point), point.text)
  assert.ok(copy.done(town.id))
  assert.equal(copy.current, null)
  assert.equal(copy.select(town.id), false)
  assert.ok(copy.select(wild.id))
  for (const point of wild.points.slice(1)) assert.equal(copy.collect(point), point.text)
  assert.ok(copy.done(wild.id))
  assert.deepEqual(copy.save().active, null)
})

test('reject package collisions, unknown hooks, HTML, broken coordinates, overlapping or reserved points', () => {
  assert.throws(() => composeContracts([town, { ...wild, id: town.id }]), /重复委托/)
  for (const bad of [
    { ...town, rewardScript: 'alert(1)' },
    { ...town, title: '<b>HTML</b>' },
    { ...town, id: '__proto__' },
    { ...town, id: 'unknown' },
    { ...town, author: '' },
    { ...town, schema: 2 },
    { ...town, points: [] },
  ])
    assert.throws(() => composeContracts([bad]), /格式错误/)
  for (const change of [
    { id: town.points[1].id },
    { text: '<img>' },
    { x: Infinity },
    { z: -97 },
    { x: NaN },
    { x: 0, z: -9 },
    INSTRUCTOR,
  ]) {
    const first = { ...town.points[0], ...change }
    assert.throws(() => composeContracts([{ ...town, points: [first, ...town.points.slice(1)] }]), /勘察点/)
  }
})

test('migrate legacy counts and preserve only the unchanged route prefix when authors revise a package', () => {
  const book = new Contracts()
  assert.ok(book.load({ version: 1, active: town.id, progress: { [town.id]: 2, [wild.id]: 3 } }))
  assert.equal(book.current?.id, town.points[2].id)
  assert.ok(book.done(wild.id))
  const data = book.save()
  assert.equal(data.version, 2)
  assert.deepEqual(
    data.collected[town.id],
    town.points.slice(0, 2).map((p) => p.id),
  )
  const revised = structuredClone(town)
  revised.points[1].id = 'revised'
  const next = new Contracts([revised])
  assert.ok(next.load(data))
  assert.equal(next.current?.id, 'revised')
  assert.equal(next.progress(town.id), 1)
  assert.equal(next.done(wild.id), false)
  const prior = next.save()
  for (const change of [
    { version: 3 },
    { active: 42 },
    { collected: { [town.id]: ['x', 'x'] } },
    { collected: { [town.id]: [null] } },
    { version: 1, progress: { [town.id]: -1 } },
  ]) {
    assert.equal(next.load({ ...data, ...change }), false)
    assert.deepEqual(next.save(), prior)
  }
})

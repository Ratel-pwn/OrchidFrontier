import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, VISTAS } from '../src/sim'
import { Space } from '../src/sim/space'
import { ThirdPersonCamera } from '../src/motion/camera'
import { visibility } from '../src/motion/occlusion'

const view = { yaw: 0, pitch: -0.07, aim: false, shoulder: 1 }
const step = 1 / 60
const near = (actual: number, expected: number, epsilon = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} vs ${expected}`)

test('idle orbit leaves actor and formation alone, movement follows the camera even across zero', () => {
  const game = new Game()
  const p = game.player
  const initial = { ...game.partner }
  for (let i = 0; i <= 90; i++) {
    const yaw = (i * Math.PI) / 36
    game.update(step, { yaw })
    near(p.yaw, 0)
    near(p.viewYaw, yaw)
    near(game.partner.x, initial.x)
    near(game.partner.z, initial.z)
  }
  game.update(0.1, { forward: 1 })
  near(p.x, game.stats.speed * 0.1)
  near(p.z, 22)
  near(p.yaw, p.viewYaw)
  game.update(0.1, { right: 1 })
  game.update(0.1, { right: 1 })
  near(p.z, 22 + game.stats.speed * 0.2)
  near(Math.cos(p.yaw), -1)
  game.update(0.25, { yaw: 0 })
  near(Math.cos(p.yaw), -1)
  near(p.viewYaw, 0)
})

test('aim faces the view during a strafe and releasing it restores independent free look', () => {
  const game = new Game()
  const p = game.player
  game.update(0.15, { yaw: Math.PI / 2, right: 1, aim: true })
  near(p.x, 0)
  assert.ok(p.z > 22)
  near(p.yaw, Math.PI / 2)
  game.update(0.1, { yaw: Math.PI })
  near(p.yaw, Math.PI / 2)
  game.update(step, { forward: -1 })
  near(Math.cos(p.yaw), 1)
  near(p.viewYaw, Math.PI)
})

test('dodge direction is latched, then a teleport starts with the new landmark bearing', () => {
  const game = new Game([], true)
  const p = game.player
  game.update(step, { yaw: Math.PI / 2, dodge: true, forward: 1 })
  game.update(0.16, { yaw: Math.PI, forward: 1 })
  near(p.z, 22)
  near(p.yaw, Math.PI / 2)
  assert.ok(p.x > 2)
  assert.ok(game.teleport('market'))
  near(p.viewYaw, VISTAS.market.yaw)
  near(p.yaw, p.viewYaw)
  game.update(step, { yaw: 0 })
  near(p.yaw, VISTAS.market.yaw)
})

test('orbit tracks the final root on irregular frames without a speed-dependent lens change', () => {
  const game = new Game()
  const orbit = new ThirdPersonCamera(new Space([]))
  const p = game.player
  for (const dt of [1 / 120, 1 / 30, 1 / 24, 1 / 60, 0.08, 1 / 90]) {
    orbit.prepare(dt, view, 16 / 9)
    game.update(dt, { forward: 1, sprint: dt > 0.02 })
    orbit.place(p)
    const cam = orbit.camera
    near(cam.position.z - p.z, Math.cos(view.pitch) * 3.28)
    near(cam.fov, 48)
  }
})

test('wall shortens orbit immediately, repeated sampling does not accelerate recovery', () => {
  const orbit = new ThirdPersonCamera(new Space([{ x: 0, z: 2, w: 5, d: 1, h: 4 }]))
  const p = { x: 0, z: 0 }
  orbit.prepare(step, view, 1.6)
  orbit.place(p)
  const nearWall = orbit.camera.position.z
  assert.ok(nearWall > 1 && nearWall < 1.5)
  p.z = -5
  orbit.prepare(step, view, 1.6)
  const predicted = orbit.originAt(p).clone()
  for (let i = 0; i < 6; i++) orbit.originAt(p)
  orbit.place(p)
  near(orbit.camera.position.distanceTo(predicted), 0)
  let previous = orbit.camera.position.z - p.z
  assert.ok(previous > nearWall && previous < 2)
  for (let i = 0; i < 90; i++) {
    orbit.prepare(step, view, 1.6)
    orbit.place(p)
    const distance = orbit.camera.position.z - p.z
    assert.ok(distance >= previous)
    previous = distance
  }
  near(previous, 3.28 * Math.cos(view.pitch))
})

test('only foreground bodies obstruct the player, leaving the formation intact', () => {
  const p = { x: 0, z: 0 }
  const eye = { x: 0, y: 1.35, z: 3 }
  near(visibility(eye, p, p), 1)
  near(visibility(eye, p, { x: 0, z: 1.5 }), 0)
  near(visibility(eye, p, { x: 1, z: 1.5 }), 1)
  near(visibility(eye, p, { x: 0, z: -1.5 }), 1)
  near(visibility(eye, p, { x: 0.51, z: 1.5 }), 0.5)
  near(visibility({ ...eye, z: 0.12 }, p, p), 0)
  near(visibility({ ...eye, y: 4, z: 0 }, p, p), 1)
})

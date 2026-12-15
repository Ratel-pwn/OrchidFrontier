import { join } from 'node:path'
import { writeFileSync } from 'node:fs'

// Render the bell motif and short feedback sounds to the PCM format accepted by Dora.Audio.
export function sound(dir) {
  const rate = 24000
  function wav(name, seconds, notes) {
    const n = Math.round(seconds * rate),
      samples = new Float32Array(n)
    for (const [offset, hz, duration, level, slide = 0] of notes) {
      for (let j = 0; j < duration * rate; j++) {
        const t = j / rate,
          a = 2 * Math.PI * t * (hz + 0.5 * slide * t)
        samples[(Math.round(offset * rate) + j) % n] +=
          level *
          Math.min(1, t * 165) *
          Math.exp((-6 * t) / duration) *
          (Math.sin(a) + 0.28 * Math.sin(a * 2.007))
      }
    }
    const b = Buffer.alloc(44 + 2 * n)
    b.write('RIFF')
    b.writeUInt32LE(b.length - 8, 4)
    b.write('WAVEfmt ', 8)
    b.writeUInt32LE(16, 16)
    b.writeUInt16LE(1, 20)
    b.writeUInt16LE(1, 22)
    b.writeUInt32LE(rate, 24)
    b.writeUInt32LE(rate * 2, 28)
    b.writeUInt16LE(2, 32)
    b.writeUInt16LE(16, 34)
    b.write('data', 36)
    b.writeUInt32LE(2 * n, 40)
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(32767 * Math.tanh(samples[i])), 44 + i * 2)
    writeFileSync(join(dir, name + '.wav'), b)
  }
  const motif = [
    0, 7, 12, 14, 16, 0, 12, 7, 5, 9, 12, 17, 16, 14, 12, 0, -3, 4, 7, 12, 9, 7, 4, 2, -5, 2, 7, 9, 14, 12, 7,
    2,
  ]
  const notes = []
  motif.forEach((s, i) => {
    const hz = 220 * 2 ** (s / 12)
    notes.push([i * 0.56, hz, 2.1, 0.049], [i * 0.56 + 0.345, hz, 2.4, 0.012])
    if (i % 8 === 0) notes.push([i * 0.56, hz / 2, 5, 0.068])
  })
  wav('Lanterns', 0.56 * motif.length, notes)
  wav('Bell', 0.66, [
    [0, 660, 0.43, 0.08],
    [0.09, 990, 0.56, 0.054],
  ])
  wav('Flash', 0.18, [
    [0, 520, 0.15, 0.066, -2800],
    [0, 170, 0.17, 0.105, -720],
  ])
  wav('Pulse', 0.49, [
    [0, 130, 0.48, 0.13, 450],
    [0.042, 440, 0.38, 0.05, 660],
  ])
  wav('Impact', 0.32, [
    [0, 110, 0.32, 0.18, -280],
    [0.03, 77, 0.24, 0.11, -220],
  ])
}

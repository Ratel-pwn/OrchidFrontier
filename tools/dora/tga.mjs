import { PNG } from 'pngjs'
import { readFileSync, writeFileSync } from 'node:fs'

export function convert(file, destination, step = 1) {
  const pixels = readFileSync(file)
  const w = pixels.readUInt16LE(12),
    h = pixels.readUInt16LE(14)
  if (pixels[2] !== 2 || pixels[16] !== 32 || pixels[17] !== 32) throw Error('Unexpected screenshot format')
  const png = new PNG({ width: Math.floor(w / step), height: Math.floor(h / step) })
  for (let y = 0; y < png.height; y++)
    for (let x = 0; x < png.width; x++) {
      const index = 18 + 4 * step * (y * w + x),
        out = 4 * (y * png.width + x)
      png.data[out] = pixels[index + 2]
      png.data[out + 1] = pixels[index + 1]
      png.data[out + 2] = pixels[index]
      png.data[out + 3] = 255
    }
  writeFileSync(destination, PNG.sync.write(png))
}

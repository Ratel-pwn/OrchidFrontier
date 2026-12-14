import * as T from 'three'

// Bind space in mm, +Z forward. Each column is a drawn shadow boundary from
// chin to temple, with the key 24°, 55°, 84° or 116° to the viewer's left.
// The cheek catches light longer than the eye socket and under-lip hollow.
const contours = [
  // y    x24  x55  x84  x116
  [1504, 5, 1, -3, -9],
  [1516, 16, 8, 2, -7],
  [1526, 24, 14, 3, -13],
  [1538, 39, 21, 1, -20],
  [1545, 44, 27, 4, -23],
  [1556, 49, 33, 8, -19],
  [1568, 54, 36, 6, -14],
  [1577, 56, 36, 5, -18],
  [1584, 57, 30, 3, -24],
  [1594, 55, 20, 1, -22],
  [1602, 53, 19, 0, -17],
  [1611, 51, 23, 1, -25],
  [1624, 48, 21, -2, -31],
  [1665, 41, 18, -5, -37],
]

let face: T.DataTexture | undefined

// RGBA holds four signed distances in mm. Compute once for both meshes.
// Interpolating distances rather than blending shadow opacity keeps one edge.
export function faceMap() {
  if (face) return face
  const width = 224,
    height = 160
  const pixels = new Uint8Array(width * height * 4)
  for (let row = 0; row < height; ++row) {
    const y = row + 1504.5
    for (let col = 0; col < width; ++col) {
      const x = col + 0.5 - width / 2
      for (let channel = 1; channel <= 4; ++channel) {
        let distance = 64 * 64,
          sign = 1
        for (let i = 1; i < contours.length; ++i) {
          const a = contours[i - 1],
            b = contours[i]
          const dx = b[channel] - a[channel],
            dy = b[0] - a[0]
          const u = x - a[channel],
            v = y - a[0]
          const t = T.MathUtils.clamp((u * dx + v * dy) / (dx * dx + dy * dy), 0, 1)
          distance = Math.min(distance, (u - dx * t) ** 2 + (v - dy * t) ** 2)
          if (v >= 0 && v < dy) sign = Math.sign(u * dy - v * dx)
        }
        pixels[(row * width + col) * 4 + channel - 1] = Math.round(
          127.5 + sign * Math.sqrt(distance) * (127.5 / 64),
        )
      }
    }
  }
  face = new T.DataTexture(pixels, width, height)
  face.minFilter = face.magFilter = T.LinearFilter
  face.needsUpdate = true
  return face
}

// Project the actual front locks into a small head-local occlusion mask. Only
// the near fringe casts here. The braid and long hair sit behind the cheeks.
export function fringeMap(model: T.Object3D) {
  const canvas = document.createElement('canvas')
  canvas.width = 448
  canvas.height = 320
  const c = canvas.getContext('2d')!
  c.setTransform(2, 0, 0, 2, 224, -3080)
  c.fillStyle = '#fff'
  model.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || mesh.material.name !== 'locks') return
    const p = mesh.geometry.attributes.position
    const indices = mesh.geometry.index
    if (!indices) return
    c.beginPath()
    for (let i = 0; i < indices.count; i += 3) {
      const a = indices.getX(i)
      const x = p.getX(a) * 1000,
        y = p.getY(a) * 1000
      if (y < 1540 || y > 1700 || p.getZ(a) * 1000 < 84 - x * x * 0.0095) continue
      const b = indices.getX(i + 1),
        d = indices.getX(i + 2)
      const xb = p.getX(b) * 1000,
        yb = p.getY(b) * 1000
      const xd = p.getX(d) * 1000,
        yd = p.getY(d) * 1000
      if ((xb - x) * (yd - y) < (xd - x) * (yb - y)) continue
      c.moveTo(x, y)
      c.lineTo(xb, yb)
      c.lineTo(xd, yd)
      c.closePath()
    }
    c.fill()
  })
  const texture = new T.CanvasTexture(canvas)
  texture.flipY = false
  return texture
}

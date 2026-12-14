/** Per-layer LODs. Save ORIGINAL vertex IDs, so skin, UVs and morphs all use the
 * same samples. Never collapse edges between separate pieces of embroidery. */
import { MeshoptSimplifier as opt } from 'meshoptimizer'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const [input, folder] = process.argv.slice(2)
const bytes = fs.readFileSync(input)
const length = bytes.readUInt32LE(12)
const doc = JSON.parse(bytes.subarray(20, 20 + length))
const source = createHash('sha256').update(bytes).digest('hex')
function get(i) {
  const a = doc.accessors[i]
  const v = doc.bufferViews[a.bufferView]
  const T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType]
  return new T(
    bytes.buffer,
    bytes.byteOffset + 28 + length + (v.byteOffset ?? 0),
    v.byteLength / T.BYTES_PER_ELEMENT,
  )
}
function budget(layer, mat, hd) {
  if (layer === 1) return hd ? 0.32 : 0.117
  if (layer === 2) return hd ? 0.66 : 0.3
  if (layer === 4) return 1
  if (layer === 3 || layer === 5) return hd ? 0.24 : 0.093
  if (layer === 7 || layer === 8 || layer === 6) return hd ? 0.225 : 0.081
  if (layer === 10 || layer === 11) return hd ? 0.2 : 0.074
  if (mat === 'gem' || mat === 'ruby' || mat === 'glass') return hd ? 0.33 : 0.175
  if (mat === 'light') return hd ? 0.128 : 0.055
  if (mat === 'metal') return hd ? 0.125 : 0.045
  if (layer === 19 || layer === 26) return hd ? 0.09 : 0.033
  if (layer === 20 || layer === 21) return hd ? 0.13 : 0.056
  return hd ? 0.19 : 0.076
}
await opt.ready
fs.mkdirSync(folder, { recursive: true })
for (const hd of [true, false]) {
  let offset = 0
  const chunks = [],
    pieces = {}
  for (const m of doc.meshes) {
    const [name, mat] = m.name.split('__')
    // Front & rear duplicate in the turnaround. Follow the cover and the brief.
    if (name.startsWith('29_Phial1_')) continue
    const layer = parseInt(name)
    const p = m.primitives[0],
      a = p.attributes
    const vertices = get(a.POSITION),
      colors = get(a.COLOR_0),
      normals = get(a.NORMAL)
    const count = vertices.length / 3
    const attr = new Float32Array(count * 6)
    for (let i = 0; i < count; i++)
      for (let k = 0; k < 3; k++) {
        attr[6 * i + k] = normals[3 * i + k]
        attr[6 * i + 3 + k] = Math.sqrt(colors[4 * i + k] / 255)
      }
    let ix = new Uint32Array(get(p.indices))
    // A selection must remove whole connected components. Even a multiple
    // of three indices is unsafe when two incomplete triangles are joined.
    const keepIsland = (keep) => {
      for (let i = 0; i < ix.length; i += 3)
        if (keep(ix[i]) !== keep(ix[i + 1]) || keep(ix[i]) !== keep(ix[i + 2]))
          throw Error('Selection cuts triangle in ' + m.name)
      ix = ix.filter(keep)
    }
    // The glints on the static nose and lower lip are separate strips. Use
    // the nose shader and lower-lip vertex colours on the moving face.
    if (m.name === '04_Lips__ink') {
      if (count !== 3324) throw Error('Rebind nose accent')
      keepIsland((i) => i < 512 || (i >= 768 && i < 3068))
    }
    // The matching two front hanging chains are independent islands in the
    // metal layer, between the two waist swags. Keep both swags intact.
    if (m.name === '29_Chain__metal') {
      if (count !== 17710) throw Error('Rebind chain islands after topology change')
      const strand = 51 * 7 + 13 * 12 * 8
      keepIsland((i) => i < 8975 - 2 * strand || i >= 8975)
    }
    // Replace the short double crown strips with a continuous asymmetric fringe.
    if (m.name === '06_Whorl__locks') {
      if (count !== 20640) throw Error('Rebind crown layout')
      keepIsland((i) => i < 18768)
    }
    if (m.name === '06_Whorl__hair') {
      const first = 8 * 42 * 5,
        streak = 46 * 4,
        wisp = 49 * 6
      keepIsland(
        (i) =>
          i < first || (i >= first + streak && i < first + streak + wisp) || i >= first + streak * 2 + wisp,
      )
    }
    const share = name === '06_Nape' ? (hd ? 0.108 : 0.056) : budget(layer, mat, hd)
    const target = Math.max(12, Math.floor((ix.length * share) / 3) * 3)
    const size = Math.max(0.006, opt.getScale(vertices, 3))
    const pigment = (layer === 2 ? 0.00023 : layer === 1 ? 0.00086 : 0.00042) / size
    const smooth = (layer === 1 ? 0.00055 : layer === 2 ? 0.000028 : 0.00011) / size
    const [out, error] =
      share === 1
        ? [ix, 0]
        : opt.simplifyWithAttributes(
            ix,
            vertices,
            3,
            attr,
            6,
            [smooth, smooth, smooth, pigment, pigment, pigment],
            null,
            target,
            1,
            ['Permissive'],
          )
    if (!out.length) throw Error(m.name)
    pieces[m.name] = {
      offset,
      count: out.length,
      original: ix.length / 3,
      triangles: out.length / 3,
      errorMm: error * size * 1000,
    }
    chunks.push(Buffer.from(out.buffer, out.byteOffset, out.byteLength))
    offset += out.byteLength
  }
  const dest = join(folder, hd ? 'detail' : 'field')
  fs.writeFileSync(dest + '.idx', Buffer.concat(chunks))
  fs.writeFileSync(dest + '.json', JSON.stringify({ source, pieces }, null, 2))
  const sums = {}
  for (let [name, p] of Object.entries(pieces)) {
    const key = name.split('__')[1]
    sums[key] = (sums[key] ?? 0) + p.triangles
  }
  console.log(dest, offset / 12, sums)
}

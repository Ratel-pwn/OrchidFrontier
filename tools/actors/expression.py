"""Blend shapes for Moling. Work in sculpture space (mm), before skinning."""
from typing import NamedTuple
import numpy as np
from loom import mix


class Shape(NamedTuple):
    width: float        # mouth width relative to rest
    corner: float       # mouth corner lift
    opening: float
    brow: float         # brow elevation
    tilt: float         # brow lift towards the nose
    squint: float       # fraction of the eye to close
    cheek: float


SHAPES = {
    'Smile':    Shape(1.23,  5.1,  0,    1,   1.8,  .20,  1.7),
    'Focus':    Shape( .93, -1.6,  0,   -4,  -7.1,  .18,  -.4),
    'Speak':    Shape( .88,   .8,  9.2,  1.6,  .8,  .02,   .3),
    'Surprise': Shape( .57,  1.1, 13.8,  7.2, 1.8, -.17,  -.6),
    'Concern':  Shape( .94, -4.9,  0,   -1,   8.1,  .10,  -.8),
}


def prepare_face(g):
    # A curved patch beneath the lips opens with the jaw. At rest the tongue
    # and inner lip compress into the original two-millimetre ink line.
    ink = g.surfaces['ink']
    seam, = [s for s in ink if 1488 < s[0][:, 1].min() < 1489 and
             1490 < s[0][:, 1].max() < 1491 and abs(s[0][:, 0].mean()) < 1]
    ink.pop(next(i for i, s in enumerate(ink) if s is seam))
    u = np.linspace(-1, 1, 47 if g.hd else 31)[None, :]
    v = np.linspace(0, 1, 15 if g.hd else 9)[:, None]
    x = u * 19
    y = 1489.23 + .54*u*u + (2*v-1)*(1.03-.99*u*u)
    z = g.face(x, y) + 2.49
    tongue = np.exp(-((v-.22)/.21)**4 - (u/.67)**4)
    shade = mix('511632', '802641', (1-v)*.89 + .11*u*u)
    shade = mix(shade, 'd4516b', tongue*.78)
    grid = np.stack(np.broadcast_arrays(x, y, z), axis=-1)
    g.add(grid, shade, 'Head', 'ink', wrap=False)
    g.mouth_patch = ink[-1][0]
    g.mouth_v = np.broadcast_to(v, y.shape).ravel()


def _offset(g, mat, surface, shape):
    p, _, _, joints = surface[:4]
    dx, dy, dz = np.zeros_like(p.T)
    x, y, z = p.T
    r = abs(x)
    joint = joints[0, 0]
    if mat == 'skin':
        if joint != g.bones['Head'][0] or y.max() < 1690:
            return np.zeros_like(p)
        # Carry the chin and the cheek pads; leave the neck attachment fixed.
        jaw = np.exp(-((y-1463)/17)**2) * np.clip((z-30)/42, 0, 1)
        pad = np.exp(-((r-48)/20)**2 - ((y-1519)/11)**2) * (z > 0)
        dy[:] = -.19 * shape.opening * jaw + shape.cheek * pad
        dz[:] = -.09 * shape.opening * jaw + .42 * shape.cheek * pad
        return np.stack((dx, dy, dz), axis=1)
    if joint in (g.bones['Blink1'][0], g.bones['Blink-1'][0]):
        # Warp every layer together, including the specular dots and lashes.
        # Compression is centred at the upper lid for a smile, at the lower
        # lid when drawing the brows together to focus.
        pivot = 1545 + 4 * shape.cheek
        dy[:] = (pivot - y)*shape.squint + .36*shape.tilt*np.clip((38-r)/24,-1,1)
    elif joint in (g.bones['Lid1'][0], g.bones['Lid-1'][0]):
        dy[:] = .57*shape.cheek + .28*shape.tilt*np.clip((38-r)/24,-1,1)
    elif mat == 'ink' and joint == g.bones['Head'][0] and z.min() > 55:
        if y.max() < 1500:
            t = np.clip(x/19, -1, 1)
            dx[:] = x*(shape.width-1)
            v = g.mouth_v if p is g.mouth_patch else (1 if y.mean() > 1489 else 0)
            dy[:] = shape.corner*t*t + (v-.78)*shape.opening*np.maximum(0, 1-t*t)**.75
            # Keep the lower lip just above the moving chin.
            dz[:] = .04*shape.opening*(1-v)
        elif y.min() > 1564:
            dy[:] = shape.brow + shape.tilt*np.clip((43-r)/27, -1, 1)
            dx[:] = np.sign(x) * min(0, shape.tilt) * .36
        elif y.min() > 1552:
            dy[:] = .35*shape.brow + .38*shape.tilt*np.clip((38-r)/24,-1,1)
        elif y.min() > 1520:
            dy[:] = shape.cheek + (shape.squint*6 if y.mean() > 1530 else 0)
            dz[:] = .42*shape.cheek
        else:
            return np.zeros_like(p)
    else:
        return np.zeros_like(p)
    # Reproject onto the elliptical face. Pure XY displacements sink into
    # the cheeks at oblique angles and break the fine strokes.
    dz += g.face(x+dx, y+dy)-g.face(x, y)
    return np.stack((dx, dy, dz), axis=1)


def _sparse(doc, data, delta):
    def store(a):
        views = doc['bufferViews']
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=a.nbytes))
        data.extend(a.tobytes())
        data.extend(bytes(-len(data) % 4))
        return len(views)-1

    delta[np.abs(delta) < .001] = 0
    delta = (delta / 1000).astype('<f4')
    indices = np.flatnonzero(delta.any(axis=1))
    assert len(indices) and np.isfinite(delta).all()
    wide = indices[-1] > 65535
    sparse = dict(count=len(indices),
                  indices=dict(bufferView=store(indices.astype('<u4' if wide else '<u2')),
                               componentType=5125 if wide else 5123),
                  values=dict(bufferView=store(delta[indices])))
    doc['accessors'].append(dict(componentType=5126, count=len(delta), type='VEC3',
                                 min=delta.min(axis=0).tolist(), max=delta.max(axis=0).tolist(),
                                 sparse=sparse))
    return {'POSITION': len(doc['accessors'])-1}


def export_face(g, doc, data):
    # glTF requires all primitives in a mesh to expose the same targets.
    # Split off the face so the renderer never allocates morph textures for
    # the costume, hair, jewellery, or prop. Both meshes share the skeleton.
    body, face = [], []
    for prim in doc['meshes'][0]['primitives']:
        mat = doc['materials'][prim['material']]['name']
        if mat not in ('ink', 'skin', 'light'):
            body.append(prim)
            continue
        face.append(prim)
        prim['targets'] = []
        for shape in SHAPES.values():
            delta = np.vstack([_offset(g, mat, s, shape) for s in g.surfaces[mat]])
            prim['targets'].append(_sparse(doc, data, delta))
    doc['meshes'][0]['primitives'] = body
    doc['scenes'][0]['nodes'].append(len(doc['nodes']))
    doc['nodes'].append(dict(mesh=len(doc['meshes']), skin=0, name='Face'))
    doc['meshes'].append(dict(name='Face', primitives=face, weights=[0.0]*len(SHAPES),
                              extras=dict(targetNames=list(SHAPES))))

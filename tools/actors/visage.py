"""Seven independent morphs for the sculpted face. All distances in mm."""

import numpy as np
from scipy.interpolate import LinearNDInterpolator
from loom import mix
from expression import _sparse, Shape

SHAPES = {
    "Smile": Shape(1.25, 4.15, 0.0, 0.4, 1.75, 0.235, 1.27),
    "Focus": Shape(0.96, -1.22, 0.0, -3.35, -6.45, 0.22, -0.28),
    "Speak": Shape(1.02, 0.61, 8.42, 1.15, 0.55, 0.012, 0.4),
    "Surprise": Shape(0.705, 0.18, 9.35, 6.11, 1.87, -0.30, -0.39),
    "Concern": Shape(0.94, -1.85, 1.7, -0.79, 5.89, 0.09, -0.8),
    "BlinkLeft": None,
    "BlinkRight": None,
}


def mouth(g, orig):
    # Match the edge of the 73-column vermilion mesh in the sculpture.
    lip = orig[768:841]
    v = np.linspace(0, 1, 19)[:, None]
    u = np.linspace(-1, 1, len(lip))[None, :]
    grid = np.broadcast_to(lip, (len(v), len(lip), 3)).copy()
    grid[:, :, 1] += (v - 0.52) * (0.18 + 0.23 * (1 - u * u))
    # Keep the resting mouth behind the slender seam. The lips follow a
    # much steeper slope now, so carry the cavity along the skin when open.
    grid[:, :, 2] += 0.28 + 0.04 * (1 - u * u) - 0.07 * np.sin(v * np.pi)
    color = mix("af405c", "461128", v * 0.9 + 0.1 * u * u)
    color = mix(color, "ef8b96", 0.69 * np.exp(-(((v - 0.23) / 0.17) ** 4) - (u / 0.76) ** 4))
    color = mix(color, "ffddda", 0.80 * np.exp(-(((v - 0.862) / 0.099) ** 6) - (u / 0.72) ** 8))
    color = mix(color, "6b1b33", np.minimum(1, np.abs(u) ** 5 + np.abs(v - 0.5) ** 18 * 240000))
    g.add(grid, color, "Head", "ink", wrap=False)
    patch = g.surfaces["ink"][-1][0]
    g.faces[id(patch)] = ("Cavity", "ink", np.broadcast_to(v, grid.shape[:2]).ravel())


def offset(g, p, name):
    binding = g.faces.get(id(p))
    if binding is None:
        return np.zeros_like(p)
    key, mat, ids = binding
    x, y, z = p.T
    dx, dy, dz = np.zeros_like(p.T)
    r = abs(x)
    a = SHAPES[name]
    blink = not a
    if blink and key.startswith("02") and ((name == "BlinkLeft") == key.endswith("-1")):
        return np.zeros_like(p)
    if key.startswith("01"):
        if blink:
            s = 1 if name == "BlinkLeft" else -1
            pad = np.exp(-(((x - 29 * s) / 18) ** 2) - ((y - 1591) / 5) ** 2) * (z > 30)
            dy = 0.35 * pad
            dz = 0.34 * pad
        else:
            jaw = np.exp(-(((y - 1521) / 14.4) ** 2)) * np.clip((z - 8) / 39, 0, 1)
            cheek = np.exp(-(((r - 33) / 17) ** 2) - ((y - 1576) / 9) ** 2) * (z > 22)
            dy = -0.32 * a.opening * jaw + a.cheek * cheek
            dz = -0.15 * a.opening * jaw + 0.53 * a.cheek * cheek
            dx = x * 0.028 * cheek * a.cheek
    elif key.startswith("02"):
        iris = mat == "light"
        brow = (ids >= 9376) & (not iris)
        fold = (ids >= 7552) & (ids < 7808) & (not iris)
        k = np.clip((30 - r) / 19, -1, 1)
        if blink:
            u = (r - 28.9) / 16
            closed = 1590.17 + 3.04 * u * u + 1.35 * u
            if iris:
                dy = closed - y
                dz -= 3.8
            else:
                # The sclera and iris fold beneath the lid, while the liner
                # retains thickness and the six outer lashes fan downwards.
                foldback = ids < 5204
                upper = ((ids >= 5204) & (ids < 5994)) | ((ids >= 6784) & (ids < 7296))
                lashes = (ids >= 8320) & (ids < 9376) & ((ids - 8320) % 176 < 96)
                dy = closed - y
                # Preserve the rounded cross-section of the waterline. A
                # single Y scale flattens the lash and leaves two hairlines.
                curve = 1592.1 + 8.65 * (1 - np.minimum(1, ((r - 32) / 19) ** 2))
                dy[upper] += 0.88 * (y[upper] - curve[upper]) + 0.33
                dy[lashes] += 0.94 * (y[lashes] - 1602) - 0.83
                dy[upper] -= np.clip(u[upper] - 0.78, 0, 1) * 5.5
                dz[foldback] -= 3.35
                dz[~foldback] += 0.32
                dy[brow] = -0.48
                dy[fold] = -4.6
                dy[(ids >= 7808) & (ids < 8320)] = 0.18
                dy[(ids >= 5994) & (ids < 6784)] += 0.21
                dy[(ids >= 7296) & (ids < 7552)] += 0.19
        else:
            dy = (1595.1 + 2.2 * a.cheek - y) * a.squint + 0.217 * a.tilt * k
            if name == "Surprise":
                # The opening widens independently of the pupil.
                inside = np.ones(len(x), bool) if iris else (ids >= 1463) & (ids < 5204)
                dy[inside] = 0.35 + 0.04 * (y[inside] - 1595)
                dx[inside] = -0.054 * (x[inside] - np.sign(x[inside]) * 28.69)
            dy[brow] = a.brow + a.tilt * k[brow]
            dx[brow] = np.sign(x[brow]) * min(a.tilt, 0) * 0.32
            dy[fold] = 0.38 * a.brow + 0.32 * a.tilt * k[fold]
        dz += g.depth(x + dx, y + dy) - g.depth(x, y)
    elif not blink:
        u = np.clip(x / 13.32, -1, 1)
        moving = np.ones(len(x), bool) if key == "Cavity" else ids >= 768
        v = ids if key == "Cavity" else ((ids < 1790) | (ids >= 2812) & (ids < 3068)).astype(float)
        t = 1 - u * u
        dx = x * (a.width - 1) * moving
        opening = (1 - u**4) ** 0.68 if name == "Surprise" else t**0.74
        dy = (a.corner * (1 - t**1.18) + (v - 0.74) * a.opening * opening) * moving
        # Project against the *posed* jaw, including the receding chin.
        # Evaluating the resting profile here leaves a sliver of daylight
        # between the bottom of the lower lip and the skin in side views.
        if a.opening:
            dz = g.jaw_depth[name](x + dx, y + dy) - g.depth(x, y)
        else:
            dz = g.depth(x + dx, y + dy) - g.depth(x, y)
        if key == "04_Lips":
            lower = (ids >= 1790) & (ids < 2812)
            row = ((ids[lower] - 1790) // 73) / 13
            dz[lower] += a.opening * (0.024 - 0.083 * row**3)
        # Retract the closed line behind the cavity as the lips separate.
        if key == "04_Lips":
            dz[(ids >= 2812) & (ids < 3068)] -= min(a.opening * 0.39, 2.65)
    return np.stack([dx, dy, np.nan_to_num(dz)], axis=1)


def export_face(g, doc, data):
    p = g.surfaces["skin"][0][0]
    front = p[(p[:, 2] > 20) & (p[:, 1] < 1650)]
    g.depth = LinearNDInterpolator(front[:, :2], front[:, 2])
    g.jaw_depth = {}
    area = (np.abs(p[:, 0]) < 25) & (p[:, 1] > 1520) & (p[:, 1] < 1580) & (p[:, 2] > 40)
    for name, shape in SHAPES.items():
        if shape and shape.opening:
            posed = p[area] + offset(g, p, name)[area]
            g.jaw_depth[name] = LinearNDInterpolator(posed[:, :2], posed[:, 2])
    body, face = [], []
    for prim in doc["meshes"][0]["primitives"]:
        mat = doc["materials"][prim["material"]]["name"]
        if mat not in ("ink", "skin", "light"):
            body.append(prim)
            continue
        face.append(prim)
        prim["targets"] = [
            _sparse(doc, data, np.vstack([offset(g, s[0], name) for s in g.surfaces[mat]]))
            for name in SHAPES
        ]
    doc["meshes"][0]["primitives"] = body
    doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
    doc["nodes"].append(dict(mesh=len(doc["meshes"]), skin=0, name="Face"))
    doc["meshes"].append(
        dict(
            name="Face",
            primitives=face,
            weights=[0.0] * len(SHAPES),
            extras=dict(targetNames=list(SHAPES)),
        )
    )

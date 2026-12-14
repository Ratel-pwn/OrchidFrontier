"""Bind the approved Study layers to a shared character rig. Bind space is mm, +Y up.
Topology-dependent selections always refer to the high-res source before LOD reduction.
"""

from pathlib import Path
from functools import lru_cache
import hashlib
import json
import os
import struct
import subprocess
import numpy as np
from loom import A, unit

from visage import mouth
from performance import performance, armature

from hands import DIGITS
from sash import bottle
from anatomy import smooth
from form import Study, norm
from likeness import face

ROOT = Path(__file__).resolve().parents[2]


@lru_cache(None)
def layers():
    path = ROOT / "release/Moling-Sculpt.glb"
    buf = path.read_bytes()
    sha = hashlib.sha256(buf).hexdigest()
    # Cache is local only. Geometry changes, the LOD policy and the package lock
    # each invalidate it. No dependence on old runtime exports.
    script = Path(__file__).with_name("reduce.mjs")
    version = hashlib.sha256(
        script.read_bytes() + (ROOT / "package-lock.json").read_bytes()
    ).hexdigest()
    dest = ROOT / "output/atelier/reduced" / (sha[:16] + "-" + version[:12])
    if not all((dest / (n + e)).exists() for n in ("field", "detail") for e in (".idx", ".json")):
        subprocess.run(["node", str(script), str(path), str(dest)], check=True)
    length = struct.unpack_from("<I", buf, 12)[0]
    doc = json.loads(buf[20 : 20 + length])

    def array(index):
        acc = doc["accessors"][index]
        v = doc["bufferViews"][acc["bufferView"]]
        dtype = {5126: "<f4", 5121: "u1", 5123: "<u2", 5125: "<u4"}[acc["componentType"]]
        return np.frombuffer(
            buf,
            dtype,
            offset=28 + length + v.get("byteOffset", 0),
            count=v["byteLength"] // np.dtype(dtype).itemsize,
        ).reshape(acc["count"], -1)

    # Re-evaluate the Blender control cage so edits still reach eyelids and
    # lips. Keep the sculpt's topology-bound Retouch offsets and baked colour.
    g = Study()
    face(g)
    patch = ROOT / "art/moling/still/adjust.npz"
    edits = dict(np.load(patch, allow_pickle=False)) if patch.exists() else {}
    controls = {}
    for name, mat, p, n, c, f, uv in g.pieces():
        if name in edits:
            if hashlib.sha256(f.astype("<u4").tobytes()).hexdigest() != str(edits[name + "_topology"]):
                raise ValueError(name + " Retouch mismatch")
            p += edits[name]
            n = norm(p, f)
        controls[name] = (p, n)
    controlfile = Path(os.environ.get("ORCHID_MESH_DIR", ROOT / "art/moling")) / "detail.npz"
    with np.load(controlfile, allow_pickle=False) as z:
        count = len(z.files) // 3
    return dest, sha, doc, array, controls, g.head_change, count


def weights(g, influences, count):
    keys = np.array([g.bones[k][0] for k in influences], dtype=np.uint8)
    w = np.stack([np.broadcast_to(x, (count,)) for x in influences.values()], axis=-1)
    if not np.isfinite(w).all() or w.min() < -1e-6:
        raise ValueError(list(influences))
    order = np.argsort(-w, axis=1)[:, :4]
    pad = ((0, 0), (0, 4 - order.shape[1]))
    j = np.pad(keys[order], pad)
    w = np.pad(np.take_along_axis(w, order, axis=1), pad)
    if np.min(w.sum(1)) < 0.96:
        raise ValueError("Insufficient coverage " + str(list(influences)))
    return j, w / w.sum(1)[:, None]


def fingers(p, q):
    x, y, z = p.T
    # Nearest anatomical centreline below the webs, using true 3D distance
    # so the thumb can oppose the index finger without pulling the palm.
    dist = []
    for digit in DIGITS:
        a = A(digit)[:, :3]
        d = np.diff(a, axis=0)
        v = p[:, None, :] * [int(q), 1, 1] - a[None, :-1, :]
        u = np.clip((v * d).sum(2) / (d * d).sum(1), 0, 1)
        dist.append(np.linalg.norm(v - d * u[..., None], axis=2).min(1))
    ids = np.argmin(dist, axis=0)
    out = {}
    total = np.zeros_like(y)
    for i, rows in enumerate(DIGITS):
        a, b = rows[1:3]
        base = smooth((a[1] + 12 - y) / 22) * (ids == i)
        tip = smooth((b[1] + 8 - y) / 16)
        if i == 4:
            base *= smooth((z + 7) / 14)
        total += base
        out["Digit" + q + "_" + str(i)] = base * (1 - tip)
        out["Tip" + q + "_" + str(i)] = base * tip
    out["Wrist" + q] = 1 - total
    return out


def bind(name, p, ids, mat):
    layer = int(name[:2])
    x, y, z = p.T
    r = abs(x)
    q = "-1" if name.endswith("-1") else "1"

    def blend(a, b, t):
        return {a: 1 - t, b: t}

    if layer == 2:
        iris = (ids >= 1463) & (ids < 5204) if mat == "ink" else np.ones(len(p), bool)
        return blend("Head", "Gaze" + q, iris.astype(float))
    if layer == 5:
        return blend("Head", "Drop" + q, smooth((1559 - y) / 4))
    if layer <= 9:
        return {"Head": 1}
    if layer <= 11:
        # Front lengths rest on the cape. The back curtain and the free ends
        # have independent pivots, and the side curls have a third joint.
        a = smooth((1554 - y) / 156)
        b = smooth((1360 - y) / 213)
        front = smooth((z + 68) / 71)
        side = smooth((r - 120) / 77) * smooth((1320 - y) / 200)
        return {
            "Head": 1 - a,
            "Chest": front * a,
            "Tresses": (1 - front) * a * (1 - b),
            "Ends": b * (1 - front) * (1 - side),
            "Curl" + q: b * (1 - front) * side,
        }
    if layer == 12:
        return blend("Chest", "Head", smooth((y - 1480) / 58))
    if layer in (13, 14):
        return blend("Waist", "Chest", smooth((y - 1184) / 121))
    if layer == 15:
        return {"Chest": 1}
    if layer == 16:
        w = smooth((r - 91) / 94) * smooth((1451 - y) / 82) * 0.48
        return {"Chest": 1 - w, "Arm1": w * (x > 0), "Arm-1": w * (x < 0)}
    if layer == 17:
        return blend("Chest", "Arm" + q, smooth((1420 - y) / 95))
    if layer == 18:
        elbow = smooth((1250 - y + 0.35 * (r - 171)) / 61)
        wrist = smooth((1010 - y + 0.49 * (r - 292)) / 30)
        roundness = 1.52 * elbow * (1 - elbow)
        return {
            "Arm" + q: 1 - elbow - 0.5 * roundness,
            "Elbow" + q: elbow - wrist - 0.5 * roundness,
            "Bend" + q: roundness,
            "Wrist" + q: wrist,
        }
    if layer == 19:
        return fingers(p, q)
    if layer == 20:
        hip = smooth((1026 - y) / 115)
        knee = smooth((661 - y - 0.13 * (z - 36)) / 84)
        return {"Hips": 1 - hip, "Thigh" + q: hip - knee, "Knee" + q: knee}
    if layer == 21:
        return blend("Knee" + q, "Foot" + q, smooth((188 - y) / 85))
    if 22 <= layer <= 25:
        waist = smooth((y - 1005) / 123)
        free = smooth((1032 - y) / 180)
        side = smooth((r - 62) / 119)
        front = smooth((z + 72 + 47 * smooth((690 - y) / 348)) / 162)
        front = front * (1 - 0.38 * side) + 0.18 * side
        hem = smooth((738 - y) / 296)
        return {
            "Waist": waist,
            "Hips": 1 - waist - free,
            "Apron": free * front,
            "Train": free * (1 - front) * (1 - hem),
            "Hem": free * (1 - front) * hem,
        }
    if layer <= 27:
        return {"Waist": 1}
    if layer == 28:
        a = smooth((1148 - y) / 195)
        b = smooth((879 - y) / 266)
        k = smooth((x - 54) / 148)
        return {
            "Waist": 1 - a,
            "Sash-1": (a - b) * (1 - k),
            "Sash1": (a - b) * k,
            "Silk-1": b * (1 - k),
            "Silk1": b * k,
        }
    if name.startswith("29_Phial"):
        return {"Bottle" + name[-1]: 1}
    if name == "29_Chain":
        if mat == "metal":
            a = smooth((1140 - y) / 48)
            strand = 51 * 7 + 13 * 12 * 8
            b = (ids >= 17710 - 2 * strand) & (ids < 17710 - strand)
            c = ids >= 17710 - strand
            return {"Waist": 1 - a * (b | c), "Bottle0": a * b, "Bottle1": a * c}
        return {"Waist": 1}
    raise ValueError(name)


def dress(g, dest, animations):
    base, sha, doc, array, controls, g.head_change, g.control_count = layers()
    stem = base / ("detail" if g.hd else "field")
    lod = json.loads(stem.with_suffix(".json").read_text())
    if sha != lod["source"]:
        raise ValueError("Stale LOD")
    data = stem.with_suffix(".idx").read_bytes()
    armature(g, DIGITS)
    g.faces = {}
    g.provenance = {"sculptSha256": sha, "studyLayers": len(lod["pieces"]), "rig": "Moling.2"}
    for m in doc["meshes"]:
        name = m["name"]
        if name not in lod["pieces"]:
            continue
        info = lod["pieces"][name]
        key, mat = name.split("__")
        attr = m["primitives"][0]["attributes"]
        triangles = np.frombuffer(data, "<u4", count=info["count"], offset=info["offset"]).reshape(
            -1, 3
        )
        ids, f = np.unique(triangles.ravel(), return_inverse=True)
        f = f.reshape(-1, 3)
        raw = array(attr["POSITION"])
        if name in controls:
            orig, normal = controls[name]
            if raw.shape != orig.shape:
                raise ValueError("Rebuild the sculpture before changing " + name)
            p, n = orig[ids], normal[ids]
        else:
            p = raw[ids].astype(float) * 1000
            n = array(attr["NORMAL"])[ids].astype(float)
        c = array(attr["COLOR_0"])[ids, :3] / 255.0
        if key[:2] in ("06", "07") and mat in ("locks", "hair"):
            x, y, z = p.T
            # Tuck the old scalp strips behind the new hairline. A small
            # clearance prevents the old fringe from breaking through in profile.
            root = smooth((y - 1614) / 23) * smooth((z - 62) / 25)
            p[:, 2] -= (8 if key.startswith("06") else 5) * root
            if key == "06_Parting":
                # Curve the centre of the hairline up into the new part.
                gap = smooth((13 - abs(x)) / 10) * smooth((z - 66) / 12)
                p[:, 1] += 7 * gap * smooth((1680 - y) / 19) * smooth((y - 1608) / 32)
            if key.startswith("07"):
                p[:, 2] -= 4.8 * smooth((z - 75) / 16) * smooth((y - 1595) / 25)
        uv = array(attr["TEXCOORD_0"])[ids] if "TEXCOORD_0" in attr else None
        if key in ("06_Nape", "06_Crown", "06_Whorl"):
            # Ease one continuous rear cap out over the nape. Previously
            # the grazing surfaces met at almost exactly the same radius.
            x, y, z = p.T
            seam = smooth((-z - 5) / 35) * smooth((y - 1578) / 37)
            tuck = 10 * seam if key != "06_Whorl" else 0.4 * seam
            p -= unit(p - [0, 1606, -5]) * tuck[:, None]
        j, w = weights(g, bind(key, p, ids, mat), len(ids))
        if key == "04_Lips":
            if len(raw) != 3324:
                raise ValueError("Lips topology")
            # Anchor the broken reflection to lower-lip UVs. A separate
            # strip floated off the contour during a wide vowel.
            lower = (ids >= 1790) & (ids < 2812)
            u = ((ids[lower] - 1790) % 73 - 36) / 36
            v = ((ids[lower] - 1790) // 73) / 13
            light = np.exp(-((u + 0.084) / 0.19) ** 4 - ((v - 0.638 - 0.078 * u) / 0.062) ** 2)
            c[lower] += (np.array([1, 0.83, 0.78]) - c[lower]) * (0.87 * light[:, None])
            mouth(g, orig)
        if key.startswith("02_Eye") and mat == "ink" and len(raw) != 9888:
            raise ValueError("Eyelid topology")
        g.surfaces[mat].append((p, n, c, j, w, f, uv))
        if key == "19_Glove-1":
            g.glove = g.surfaces[mat][-1]
        if key[:2] in ("01", "02", "04"):
            g.faces[id(p)] = (key, mat, ids)
    # Hand-held prop is a new Forma assembly. The two belt phials are part
    # of the source sculpture and tracked separately in the asset metadata.
    prop = Study()
    prop.hd = g.hd
    g.prop_scale = 0.862
    bottle(prop, g.bones["Vial"][1], g.prop_scale, False)
    for mat, parts in prop.surfaces.items():
        for p, n, c, _, _, tri, uv in parts:
            j, w = weights(g, {"Vial": 1}, len(p))
            g.surfaces[mat].append((p, n, c, j, w, tri, uv))
    g.parts.update(prop.parts)
    g.provenance.update(vialScale=g.prop_scale)
    g.provenance.update(beltPhials=2)
    from fringe import parting, backcomb

    parting(g)
    backcomb(g)
    g.save(dest, performance(g, animations))

"""Fit the bottle seat to evaluated glove vertices, before exporting animation tracks."""

import numpy as np
from scipy.spatial.transform import Rotation


def glove_samples(g):
    # Each LOD has its own contact surface, including both joints of each digit.
    p, n, c, j, w, *_ = g.glove
    pivots = {k: v[1] for k, v in g.bones.items()}
    names = ["Wrist-1"] + [stem + str(i) for i in range(5) for stem in ("Digit-1_", "Tip-1_")]
    weights = []
    for name in names:
        mask = j == g.bones[name][0]
        gain = (w * mask).sum(1)
        weights.append((name, gain > 0, gain[gain > 0, None]))
    return p, pivots, weights


def glove_world(samples, get, orientation):
    p, pivots, weights = samples
    posed = np.zeros_like(p)
    rotations = {}
    for name, mask, w in weights:
        if name.startswith("Wrist"):
            q = p[mask]
        else:
            r = rotations[name] = Rotation.from_quat(get(name)).as_matrix().T
            base = pivots[name]
            q = (p[mask] - base) @ r + base
            if name.startswith("Tip"):
                parent = name.replace("Tip", "Digit")
                base = pivots[parent]
                q = (q - base) @ rotations[parent] + base
        posed[mask] += q * w
    return (posed - pivots["Palm"]) @ Rotation.from_quat(orientation).as_matrix().T


def seat(samples, get, orientation, scale):
    # The liquid chamber has a radius of 32 mm and a pole at -34 mm.
    # Find the first contact as the chamber descends into the cupped hand.
    p = glove_world(samples, get, orientation)
    direction = Rotation.from_quat(get("Vial")).apply([0, -2 * scale, 0])
    x, y, z = (p - direction).T
    d2 = (x - 1.5) ** 2 + (z + 4) ** 2
    rr = (32 * scale) ** 2
    use = d2 < rr
    height = np.max(y[use] + np.sqrt(rr - d2[use]))
    return np.array([1.5, height - 0.1, -4.0])

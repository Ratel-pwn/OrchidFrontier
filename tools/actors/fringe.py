"""Swept front planes. Each guide carries both borders, then camber in mm."""

import numpy as np
from loom import mix, unit
from scipy.interpolate import CubicSpline
from vault import lay_fringe


def parting(g):
    def panel(rows, seed, tone=1, lining=False):
        n, m = (26, 57) if g.hd else (12, 32)
        if tone < 0.8:
            n, m = (16, 37) if g.hd else (8, 21)
        if lining:
            n, m = (12, 31) if g.hd else (7, 18)
        t = np.linspace(0, 1, m)[:, None]
        u = np.linspace(0, 1, n)[None, :]
        # The inner and outer boundaries have different curvature. The roots
        # follow the part backwards and roll out over the sides of the skull.
        a = CubicSpline(np.linspace(0, 1, len(rows)), rows, bc_type="natural")(t[:, 0])
        p = a[:, None, :3] * (1 - u[..., None]) + a[:, None, 3:6] * u[..., None]
        radial = unit((p - [0, 1600, -8]) * [1.15, 1, 1])
        arch = np.sin(np.pi * u) ** 0.92
        p += radial * ((arch + 0.053 * np.sin(16 * u + t * 4 + seed)) * a[:, 6:7])[..., None]
        # Reuse the sculpt's fall on the new panels only. Trace the thread
        # borders and compute the rolled normals on the deformed surface.
        lay_fringe(p.reshape(-1, 3))
        radial = unit((p - [0, 1600, -8]) * [1.15, 1, 1])
        along, across = np.gradient(p, axis=(0, 1))
        flip = np.mean((np.cross(across, along) * radial).sum(-1)) < 0
        x, y, z = p.transpose(2, 0, 1)

        def bell(a, b):
            return np.exp(-((a / b) ** 2))

        grain = u + 0.025 * np.sin(t * 9 + seed)
        value = 0.42 + 0.26 * np.sin(grain * 5 + seed) + 0.16 * np.sin(t * 8 + seed) + 0.12 * arch
        value += 0.13 * np.sin(19 * grain + seed) * np.sin(t * 4.2 + seed) + 0.1 * np.sin(
            grain * 25.0 + seed
        )
        value -= 0.21 * bell(t - 0.72, 0.12) * bell(grain - 0.65, 0.19) + 0.27 * bell(t, 0.28)
        tint = mix("50345f", "c6a9dd", np.clip(value, 0, 1))
        tint = mix(tint, "513858", 0.72 * (1 - arch) ** 2.4 + 0.48 * bell(t, 0.21))
        light = bell(y - 1657 + 4 * np.sin(9 * u + seed) + 2 * np.cos(20 * u), 3.2 + 2.5 * arch)
        tint = mix(tint, "ffeafb", light * (0.12 + 0.43 * arch + 0.34 * np.sin(u * 27 + seed)))
        tint = mix(tint, "efd8f7", 0.21 * bell(grain - 0.27, 0.044) + 0.14 * bell(grain - 0.77, 0.042))
        # Stylised normals follow the mass of the bang. Preserve the fold at
        # the rolled edge while removing the flat highlight across its centre.
        normals = unit(np.cross(across, along)) * (-1 if flip else 1)
        normals = unit(0.56 * normals + 0.44 * radial)
        g.add(
            p,
            tint * tone,
            "Head",
            "locks",
            wrap=False,
            flip=flip,
            normals=normals,
            uv=np.stack(np.broadcast_arrays(0.03 + 0.94 * u, t), axis=-1),
        )
        if lining:
            return
        # Fine strokes pick out the edge roll without a dark line across roots.
        for j, color, r in [(0, "4d2b51", 0.35), (n // 3, "efd1ed", 0.17), (n - 1, "785282", 0.28)]:
            if not g.hd and j:
                continue
            strand = p[:, j] + 0.26 * radial[:, j]
            radius = 0.015 + r * np.sin(np.pi * t) ** 0.88
            g.tube(
                np.column_stack([strand, radius]), color, "Head", "hair", d=1, n=4, ref=(1, 0.15, 0.28)
            )

    # The hairline runs in a shallow V from the root and disappears under
    # the two long fringe planes. A fine dark part separates their bases.
    panel(
        [
            [-7, 1692, 9, 8, 1692, 9, 2],
            [-10, 1707, 31, 11, 1707, 32, 4.1],
            [-13, 1701, 63, 15, 1701, 65, 2.4],
            [-13, 1688, 82, 16, 1687, 82, 2.6],
            [-9, 1680, 84, 12, 1679, 85, 1.2],
            [1, 1673, 75, 2, 1673, 75, 0.1],
        ],
        0.05,
        0.57,
    )
    panel(
        [
            [-2, 1697, 17, 1, 1699, 17, 0.7],
            [0.7, 1708, 37, 18, 1706, 35, 3.2],
            [0.5, 1697, 66, 36, 1693, 58, 4.5],
            [2.2, 1678, 90, 47, 1677, 79, 5.3],
            [7, 1654, 101, 50, 1652, 90, 6.2],
            [15, 1632, 101, 52, 1633, 91, 5.6],
            [27, 1618, 97, 63, 1618, 82, 4.2],
            [44, 1605, 85, 70, 1605, 67, 2.8],
            [76, 1596, 49, 76.2, 1596.2, 49, 0.1],
        ],
        1.26,
    )
    panel(
        [
            [0, 1698, 18, -2, 1697, 18, 0.1],
            [-1, 1709, 37, -20, 1704, 31, 4.1],
            [-0.6, 1701, 66, -37, 1694, 56, 5.2],
            [-2.6, 1681, 92, -44, 1676, 83, 6.1],
            [-7, 1659, 103, -41, 1653, 97, 6.35],
            [-8.2, 1636, 106, -38, 1634, 102, 5.3],
            [-4.3, 1619, 105, -24, 1612, 102, 4.1],
            [1, 1606, 101, -10, 1601, 98, 2.2],
            [9, 1593.3, 91, 8.8, 1593.3, 91, 0.1],
        ],
        2.27,
        1.05,
    )
    panel(
        [
            [-5, 1703, 29, -6, 1702, 29, 0.15],
            [-20, 1701, 59, -32, 1699, 49, 2.1],
            [-29, 1683, 87, -52, 1680, 69, 4.9],
            [-30, 1658, 102, -57, 1654, 87, 4.2],
            [-40, 1638, 103, -65, 1630, 80, 2.9],
            [-54, 1618, 91, -71, 1611, 63, 1.6],
            [-78, 1601, 50, -78, 1601.2, 50, 0.12],
        ],
        0.31,
        0.93,
    )
    panel(
        [
            [3, 1705, 40, 3.3, 1705, 40, 0.1],
            [2, 1694, 73, 18, 1695, 71, 2.4],
            [4.8, 1669, 98, 23, 1671, 96, 3.8],
            [9, 1641, 107, 20, 1643, 105, 2.7],
            [10, 1616, 104, 14, 1618, 103, 1.3],
            [2, 1597, 93, 2.1, 1597.1, 93, 0.1],
        ],
        4.5,
        1.05,
    )
    panel(
        [
            [6, 1701, 35, 6.3, 1701, 35, 0.15],
            [27, 1697, 67, 39, 1694, 59, 1.45],
            [43, 1680, 90, 55, 1677, 72, 3.5],
            [48, 1662, 96, 62, 1660, 82, 3.27],
            [55, 1634, 94, 69, 1633, 79, 3.06],
            [66, 1612, 79, 76, 1614, 64, 2.42],
            [85, 1598, 45, 85.2, 1598.1, 45, 0.1],
        ],
        3.19,
        0.88,
    )
    # The recessed side of the part needs a bed where it meets the braid.
    # Follow the skull behind the top lock, letting the end run under the plait.
    panel(
        [
            [-22, 1693, 27, -22.2, 1693, 27, 0.1],
            [-31, 1686, 53, -36, 1692, 23, 1.1],
            [-43, 1672, 61, -53, 1679, 26, 2.2],
            [-54, 1651, 59, -64, 1656, 24, 1.6],
            [-65, 1633, 39, -65.1, 1633, 39, 0.1],
        ],
        3.7, 0.86, lining=True,
    )
    panel(
        [
            [13, 1664, 82, 14, 1664, 82, 0.2],
            [7, 1644, 91, 26, 1645, 88, 2.1],
            [9, 1620, 93, 24, 1624, 90, 2.5],
            [8, 1604, 93, 18, 1608, 90, 2.0],
            [0, 1591, 94, 0.1, 1591, 94, 0.1],
        ],
        2.6, 0.92, lining=True,
    )
    # The two root fans lead the eye out from the part. The borders leave a
    # shallow arch of forehead visible even as the head turns in profile.
    for side in (-1, 1):
        panel(
            [
                [side * 8.5, 1650, 91, side * 8.6, 1650.2, 91, 0.05],
                [side * 4.8, 1656, 94, side * 10, 1651, 94, 0.7],
                [side * 0.03, 1662, 95, side * 12, 1663, 98, 1.5],
                [side * 0.04, 1673, 97, side * 12, 1673, 96, 1.8],
                [side * 1.2, 1683, 90, side * 10, 1681, 91, 1.45],
                [side * 2.1, 1696, 76, side * 2.3, 1696, 76, 0.1],
            ],
            4.2 + 1.61 * side,
            0.51,
        )
    # A few irregular broken strands echo the silhouette of the drawn wisps.
    for path, c in [
        (
            [
                (0, 1705, 51, 0.04),
                (-9, 1694, 79, 0.24),
                (-13, 1662, 106, 0.32),
                (-11, 1637, 111, 0.23),
                (-7, 1610, 106, 0.11),
                (6, 1595, 97, 0.02),
            ],
            "eed6ec",
        ),
        (
            [
                (-7, 1706, 51, 0.02),
                (-27, 1696, 78, 0.28),
                (-40, 1663, 105, 0.43),
                (-54, 1631, 102, 0.39),
                (-77, 1611, 74, 0.25),
                (-89, 1613, 59, 0.02),
            ],
            "634364",
        ),
        (
            [
                (1, 1704, 58, 0.03),
                (7, 1684, 88, 0.23),
                (9, 1654, 111, 0.29),
                (8, 1624, 108, 0.14),
                (-3, 1598, 96, 0.01),
            ],
            "624268",
        ),
        (
            [
                (8, 1705, 58, 0.02),
                (24, 1690, 78, 0.24),
                (35, 1654, 105, 0.52),
                (51, 1626, 100, 0.31),
                (80, 1601, 57, 0.02),
            ],
            "f9d9e9",
        ),
        (
            [
                (34, 1686, 80, 0.05),
                (50, 1661, 97, 0.46),
                (66, 1633, 90, 0.39),
                (83, 1624, 57, 0.35),
                (93, 1627, 43, 0.02),
            ],
            "c592bd",
        ),
        (
            [
                (-3, 1704, 63, 0.06),
                (-19, 1691, 88, 0.26),
                (-27, 1664, 111, 0.54),
                (-43, 1638, 106, 0.45),
                (-66, 1620, 91, 0.33),
                (-82, 1617, 74, 0.18),
                (-87, 1621, 56, 0.02),
            ],
            "ffe7ed",
        ),
        (
            [
                (2, 1702, 53, 0.04),
                (18, 1694, 90, 0.16),
                (26, 1666, 107, 0.39),
                (35, 1630, 106, 0.42),
                (53, 1612, 92, 0.27),
                (78, 1602, 73, 0.21),
                (89, 1604, 60, 0.01),
            ],
            "eac5e4",
        ),
        (
            [
                (-9, 1689, 90, 0.04),
                (-18, 1652, 111, 0.28),
                (-13, 1624, 112, 0.33),
                (-3, 1604, 107, 0.31),
                (11, 1594, 98, 0.2),
                (17, 1593, 86, 0.01),
            ],
            "663e67",
        ),
    ]:
        guide = np.array(path, dtype=float)
        lay_fringe(guide[:, :3])
        g.tube(guide, c, "Head", "hair", n=4, d=8 if g.hd else 5, ref=(1, 0.12, 0.22))


def backcomb(g):
    # Swept panels become a single combed surface where they enter the braid.
    # Blending the radius in spherical coordinates removes grazing intersections
    # without cutting the draped hair below the braid.
    count, rows = (104, 30) if g.hd else (61, 22)
    u, t = np.meshgrid(np.linspace(-1, 1, count), np.linspace(0, 1, rows))
    a = 1.41 * u + 0.034 * np.sin(u * 8 + t * 4) * np.sin(t * np.pi)
    b = 0.28 + 1.52 * t + 0.037 * np.cos(4 * a) * np.sin(t * np.pi)
    line = 6.5 * u + 0.108 * np.sin(t * 5 + 3 * u)
    fold = np.cos(line * 2 * np.pi)
    dip = np.clip((t - 0.817) / 0.183, 0, 1)
    rise = np.clip((t - 0.085) / 0.30, 0, 1)
    roll = rise * rise * (3 - 2 * rise)
    inset = 10 * (1 - roll) + 9 * dip * dip + 11 * np.abs(u) ** 6
    f = 1.18 * fold + 0.42 * np.sin(9 * line) - inset
    p = np.stack(
        [
            (83.6 + f) * np.sin(a) * np.sin(b),
            1606 + (106 + f) * np.cos(b),
            -4 - (104 + f) * np.cos(a) * np.sin(b),
        ],
        axis=-1,
    )
    normal = unit((p - [0, 1606, -4]) * [1.22, 1, 1])
    dy, dx = np.gradient(p, axis=(0, 1))
    normals = unit(0.56 * normal + 0.44 * unit(np.cross(dx, dy)))
    y = p[:, :, 1]
    sheen = np.exp(-(((y - 1658 + 2.6 * fold + 2 * np.sin(u * 8)) / 6.8) ** 2))
    shine = 0.52 + 0.38 * np.sin(7.1 * line + 1.4) + 0.09 * np.sin(17 * line - 2 * t)
    color = mix("644477", "c7a7da", 0.49 + 0.21 * fold + 0.12 * np.sin(31 * u + 2.7 * t) - 0.23 * t**7)
    color = mix(color, "ffe7f2", sheen * shine * 0.63)
    color = mix(color, "edd6ff", 0.18 * np.exp(-(((fold - 0.14) / 0.29) ** 2)))
    color = mix(color, "4a3151", 0.5 * np.clip((-fold - 0.54) * 2, 0, 1) ** 2)
    uv = np.stack([u * 2.7, t], axis=-1)
    g.add(p, color, "Head", "locks", wrap=False, normals=normals, uv=uv)

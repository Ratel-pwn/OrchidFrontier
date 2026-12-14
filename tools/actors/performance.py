"""Retarget shared gameplay beats to the new anatomy, then solve hand and sole contacts."""

import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.interpolate import CubicSpline
from loom import A, tau
from motion import rot, mul
from visage import SHAPES
from contact import glove_samples, seat


def armature(g, digits):
    g.bone("Hips", [0, 975, -6])
    g.bone("Waist", [0, 1103, 0], "Hips")
    g.bone("Chest", [0, 1244, -3], "Waist")
    g.bone("Head", [0, 1510, 0], "Chest")
    g.bone("Tresses", [0, 1514, -92], "Head")
    g.bone("Ends", [0, 1312, -194], "Tresses")
    g.bone("Apron", [0, 987, 40], "Hips")
    g.bone("Train", [0, 985, -112], "Hips")
    g.bone("Hem", [0, 664, -213], "Train")
    for s in [-1, 1]:
        q = str(s)
        g.bone("Arm" + q, [s * 132, 1382, -20], "Chest")
        g.bone("Elbow" + q, [s * 171, 1221, -30], "Arm" + q)
        g.bone("Bend" + q, [s * 171, 1221, -30], "Arm" + q)
        g.bone("Wrist" + q, [s * 292, 997, -25], "Elbow" + q)
        for i, d in enumerate(digits):
            k = q + "_" + str(i)
            g.bone("Digit" + k, A(d[1][:3]) * [s, 1, 1], "Wrist" + q)
            g.bone("Tip" + k, A(d[2][:3]) * [s, 1, 1], "Digit" + k)
        g.bone("Thigh" + q, [s * 58, 975, -6], "Hips")
        g.bone("Knee" + q, [s * 52, 619, 36], "Thigh" + q)
        g.bone("Foot" + q, [s * 32, 131, 15], "Knee" + q)
        g.bone("Gaze" + q, [s * 28.7, 1595, 72], "Head")
        g.bone("Drop" + q, [s * 54, 1558, 31], "Head")
        g.bone("Curl" + q, [s * 161, 1320, -137], "Ends")
        g.bone("Sash" + q, [85 if s > 0 else 0, 1145, 85 if s > 0 else -98], "Waist")
        g.bone("Silk" + q, [s * 187, 793, -197], "Sash" + q)
    for i in (0, 1):
        g.bone("Bottle" + str(i), [6, 1145, -101], "Waist")
    g.bone("Palm", [-323, 941, -17], "Wrist-1")
    g.bone("Vial", [-323, 1004, -17], "Palm")


def solved(g, tracks, frame, sole, s):
    q = str(s)
    world = np.eye(3)
    root = np.zeros(3)
    parent = np.zeros(3)
    for name in ("Hips", "Thigh" + q, "Knee" + q, "Foot" + q):
        pivot = g.bones[name][1]
        root += world @ (pivot - parent)
        world = world @ R.from_quat(tracks[name, "rotation"][1][frame]).as_matrix()
        parent = pivot
    return root[1] + np.min((sole - parent) @ world[1])


# A shorter recovery arc under a long skirt. Keep both heels below the knee.
stride = CubicSpline(
    [0, 0.1, 0.21, 0.34, 0.48, 0.61, 0.74, 0.89, 1],
    [
        [-25, 11, 0],
        [-12, 23, 2],
        [6, 17, 4],
        [23, 15, 32],
        [21, 36, 56],
        [-2, 62, 55],
        [-26, 60, 33],
        [-36, 33, 11],
        [-25, 11, 0],
    ],
    bc_type="periodic",
)

# Lower the bottle, turn it to the light, pause to read it and relax.
# Columns are shoulder flexion, elbow flexion, roll and attention.
study = CubicSpline(
    [0, 0.08, 0.23, 0.36, 0.48, 0.59, 0.73, 0.9, 1],
    [
        [-22, -73, 0, 0.32],
        [-23, -75, -1, 0.58],
        [-35, -91, 3, 1],
        [-39, -100, 8, 1],
        [-39, -98, 4, 0.96],
        [-35, -94, -7, 1],
        [-32, -96, -2, 0.87],
        [-23, -78, 1, 0.46],
        [-22, -73, 0, 0.32],
    ],
    bc_type="periodic",
)


def performance(g, clips):
    samples = glove_samples(g)
    shoes = np.vstack([s[0][s[0][:, 1] < 102] for mat in ("satin", "metal") for s in g.surfaces[mat]])
    soles = {s: shoes[shoes[:, 0] * s > 0] for s in (-1, 1)}
    result = []
    for name, duration, original in clips:
        run, inspect, aim = (name == n for n in ("run", "inspect", "aim"))
        tracks = {key: (t, x.copy()) for key, (t, x) in original.items() if key[0] in g.bones}
        times = tracks["Hips", "translation"][0]

        def key(bone, value, path="rotation"):
            if (bone, path) not in tracks:
                tracks[bone, path] = (times, np.empty((len(times), len(value))))
            tracks[bone, path][1][i] = value

        def get(bone):
            return tracks[bone, "rotation"][1][i]

        for i, time in enumerate(times):
            t = time * tau
            beat, wave = np.sin(t), np.cos(t)
            if not run:
                key("Hips", rot(0, 5 + 0.6 * beat, 0.28))
                key("Waist", rot(0.5 * np.sin(2 * t), -2, 1.07 * beat - 0.69))
            else:
                key("Train", rot(27 + 4 * np.cos(t * 2), -2 * beat, 2 * beat))
                key("Hem", rot(10 + 3 * np.sin(2 * t), 4 * beat, 2 * wave))
                key("Waist", rot(6, 7 * wave, 1.3 * wave))
                key("Chest", rot(5 + np.sin(2 * t), 6 * wave, 1.8 * beat))
                key("Head", rot(-9 - np.sin(t * 2), -6 * wave, -1.8 * beat))
                key("Apron", rot(-32 + 6 * np.cos(2 * t - 2.3), 0, 2 * beat))
                key("Arm-1", rot(-3 - 13 * wave, 4, -6))
                key("Elbow-1", rot(-79 + 9 * wave, 1, 3))
                key("Arm1", rot(6 + 31 * wave, -4, 10))
                key("Elbow1", rot(-46 + 12 * beat, 0, -1))
            if inspect:
                shoulder, elbow, roll, attention = study(time)
                key("Arm-1", rot(shoulder, 7, -8))
                key("Elbow-1", rot(elbow, 4, 4 + 1.4 * wave))
                key("Chest", rot(-1.6 + 0.96 * wave, 5 * attention, -0.85 * wave))
                key("Head", rot(23 - 11 * attention, -14 - 19 * attention, 1.6 + roll * 0.49))
                key("Tresses", rot(-7 + 4 * attention, 6 + 6 * attention, 1.7 * wave))
                key("Vial", rot(3 * wave, 3.6 * roll, roll * 0.66))
            for s in [-1, 1]:
                q = str(s)
                if not run:
                    key("Thigh" + q, rot(3 * s - 1, 4 * s - 2, 1.4 * s))
                    key("Knee" + q, rot(2.2))
                    key("Foot" + q, rot(-3 * s - 1.2, 1.5 * s, -1.4 * s - 0.28))
                else:
                    a, b, c = stride((time + (0.5 if s < 0 else 0)) % 1)
                    key("Thigh" + q, rot(a, 1.6 * s, 2.8 * s))
                    key("Knee" + q, rot(b))
                    key("Foot" + q, rot(c - a - b, 0, -2.8 * s))
                # The new forearm is oblique in rest space. Cancel this roll
                # on the hand before applying the palm-up twist.
                key("Elbow" + q, mul(get("Elbow" + q), rot(0, 0, -18 * s)))
                key("Wrist" + q, mul(rot(0, 0, 18 * s), mul(get("Wrist" + q), rot(0, 0, -23 * s))))
                bend = R.from_quat(get("Elbow" + q)).as_rotvec() * 0.5
                key("Bend" + q, R.from_rotvec(bend).as_quat())
                if s == 1 and not run:
                    key("Arm1", rot(13 if aim else 3 + wave * 1.8, -3, 16 if aim else 9 + beat))
                for j in range(5):
                    k = q + "_" + str(j)
                    curl = (
                        (10 + 3 * j if s < 0 else 5 + j)
                        + (6 if run else -4 if aim else 0)
                        + 1.8 * np.sin(t - 0.3 * j)
                    )
                    key(
                        "Digit" + k,
                        rot(-4 if j == 4 else 0.6 * (j - 1), 0, -s * curl * (0.39 if j == 4 else 1)),
                    )
                    key("Tip" + k, rot(0, 0, -s * curl * 0.69))
                key(
                    "Curl" + q,
                    rot(
                        (3.5 if run else 1.9) * np.sin(t - 0.66), 2.2 * wave, 2.1 * np.sin(t + s * 0.85)
                    ),
                )
                # Saccades lead the head turn. Keep the iris just under the liner.
                lead = study((time + 0.039) % 1)[3] if inspect else 0
                dx = (
                    -0.96 + 0.37 * lead
                    if inspect
                    else -0.23
                    if aim
                    else 0.46 * np.tanh(4 * np.sin(t + 0.4))
                )
                dy = -0.72 + 0.47 * lead if inspect else -0.11 + 0.1 * wave
                key("Gaze" + q, A([s * 28.7 + dx, 85 + dy, 72 - 0.38 * s * dx]) / 1000, "translation")
            for j in (0, 1):
                key(
                    "Bottle" + str(j),
                    rot((3.5 if run else 0.95) * np.sin(t + 0.8 * j), 0, (2.3 if run else 1.2) * wave),
                )
            hand = rot()
            for bone in ["Hips", "Waist", "Chest", "Arm-1", "Elbow-1", "Wrist-1"]:
                hand = mul(hand, get(bone))
            # Keep the palm facing up even during the running recovery.
            # The forearm still swings and turns independently of the wrist.
            tilt = -92 + 1.8 * beat if not inspect else -91 - 12 * attention
            target = mul(rot(0, 10 if aim else 21 if inspect else 4 + 4 * beat, 0), rot(tilt, -90, 26))
            forearm = mul(hand, get("Wrist-1") * [-1, -1, -1, 1])
            key("Wrist-1", mul(forearm * [-1, -1, -1, 1], target))
            key("Palm", target * A([-1, -1, -1, 1]))
            position = seat(samples, get, target, g.prop_scale)
            if aim:
                position[1] += 16 + 2 * np.sin(2 * t)
            key("Vial", position / 1000, "translation")
            floor = min(solved(g, tracks, i, soles[s], s) for s in (-1, 1))
            flight = 0
            if run:
                phase = time % 0.5
                flight = 23 * max(0, np.sin(np.pi * np.clip((phase - 0.36) / 0.14, 0, 1))) ** 2
            tx = tracks["Hips", "translation"][1][i, 0]
            key("Hips", A([tx, (975 - floor + flight + 0.27) / 1000, -0.006]), "translation")
        # Animate eyelids as native glTF weights, also available in Blender.
        ts, scales = original["Blink1", "scale"]
        lids = np.clip((1 - scales[:, 1]) / 0.988, 0, 1)
        keys = np.unique(np.r_[ts, times])
        w = np.zeros((len(keys), len(SHAPES)))
        w[:, -2:] = np.interp(keys, ts, lids)[:, None]
        ts = keys
        # Native preview curves are available even without the game mixer.
        if inspect:
            w[:, 1] = 0.43 * np.exp(-(((ts - 0.32) / 0.125) ** 2))
            w[:, 3] = 0.48 * np.exp(-(((ts - 0.55) / 0.084) ** 2))
            w[:, 0] = 0.61 * np.exp(-(((ts - 0.765) / 0.092) ** 2))
            w[0, :5] = w[-1, :5] = 0
        elif aim:
            w[:, 1] = 0.95
        elif run:
            w[:, 1] = 0.54
        else:
            w[:, 0] = 0.16 + 0.08 * np.sin(ts * tau)
        tracks["Face", "weights"] = ts, w.ravel()
        for (bone, path), (ts, v) in tracks.items():
            if path == "rotation":
                for i in range(1, len(v)):
                    if v[i] @ v[i - 1] < 0:
                        v[i] *= -1
        result.append((name, duration, tracks))
    return result

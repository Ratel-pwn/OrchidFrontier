"""Blend shapes for Moling. Work in sculpture space (mm), before skinning."""

from typing import NamedTuple
import numpy as np


class Shape(NamedTuple):
    width: float  # mouth width relative to rest
    corner: float  # mouth corner lift
    opening: float
    brow: float  # brow elevation
    tilt: float  # brow lift towards the nose
    squint: float  # fraction of the eye to close
    cheek: float


def _sparse(doc, data, delta):
    def store(a):
        views = doc["bufferViews"]
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=a.nbytes))
        data.extend(a.tobytes())
        data.extend(bytes(-len(data) % 4))
        return len(views) - 1

    delta[np.abs(delta) < 0.001] = 0
    delta = (delta / 1000).astype("<f4")
    indices = np.flatnonzero(delta.any(axis=1))
    assert len(indices) and np.isfinite(delta).all()
    wide = indices[-1] > 65535
    sparse = dict(
        count=len(indices),
        indices=dict(
            bufferView=store(indices.astype("<u4" if wide else "<u2")),
            componentType=5125 if wide else 5123,
        ),
        values=dict(bufferView=store(delta[indices])),
    )
    doc["accessors"].append(
        dict(
            componentType=5126,
            count=len(delta),
            type="VEC3",
            min=delta.min(axis=0).tolist(),
            max=delta.max(axis=0).tolist(),
            sparse=sparse,
        )
    )
    return {"POSITION": len(doc["accessors"]) - 1}

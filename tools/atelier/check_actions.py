"""Read back both Blender action slots without changing the file on disk.

Run with Blender 4.5 in background mode and pass a .blend file after --.
"""

from pathlib import Path
import json
import sys

import bpy


def measure(action, rig, keys):
    # Blender imports the skeleton and shape keys into separate slots.
    # Disable the NLA stack in this unsaved inspection session only.
    for owner in (rig, keys):
        data = owner.animation_data
        for track in data.nla_tracks:
            track.mute = True
        data.action = action
        data.action_slot = next(
            s for s in action.slots if s.target_id_type == owner.id_type
        )
    start, end = action.frame_range
    samples = []
    for i in range(101):
        f = start + (end - start) * i / 100
        bpy.context.scene.frame_set(int(f), subframe=f - int(f))
        vial = rig.pose.bones["Vial"].matrix.translation
        samples.append([*vial, *[k.value for k in keys.key_blocks[1:]]])
    names = ["vialX", "vialY", "vialZ"] + [k.name for k in keys.key_blocks[1:]]
    span = {name: round(max(c) - min(c), 5) for name, c in zip(names, zip(*samples))}
    assert max(span[k] for k in names[:3]) > 0.002, action.name
    if action.name in ("aim", "idle", "inspect"):
        assert min(span["BlinkLeft"], span["BlinkRight"]) > 0.8, action.name
    if action.name == "inspect":
        assert span["vialZ"] > 0.15 and span["Smile"] > 0.5
        assert span["Surprise"] > 0.4 and span["Focus"] > 0.4
    return span


def main():
    args = sys.argv[sys.argv.index("--") + 1 :]
    model = Path(args[0]).resolve()
    bpy.ops.wm.open_mainfile(filepath=str(model), load_ui=False)
    rig = bpy.data.objects["Mo Ling"]
    keys = bpy.data.objects["Moling Face"].data.shape_keys
    checks = {
        name: measure(bpy.data.actions[name], rig, keys)
        for name in ["idle", "run", "aim", "inspect"]
    }
    report = json.dumps(checks, indent=2)
    if len(args) > 1:
        target = Path(args[1])
        if target.suffix != ".json":
            raise ValueError("The optional report must be a JSON file")
        target.write_text(report, encoding="utf8")
    print(report)
    print("BLEND ANIMATION CHECK PASSED")


if __name__ == "__main__":
    main()

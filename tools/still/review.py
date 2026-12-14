"""Check a complete sculpt review from either the build directory or a clean checkout."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PLATES = "front likeness lineup jaw eyes costume garnet shoes boots crown hands waist elbow knee stance planes waves plait fingers drape train collection".split()
REPORTS = ("comparison.json", "master.json", "jaw.json", "viewer.json")
OUTPUTS = {
    "Moling-Sculpt.glb": "study.glb",
    "Moling-Sculpt.blend": "Moling.blend",
    "Moling-Sculpt.html": "Moling-Sculpt.html",
}
RECEIPT = "Moling-Sculpt-review.json"
VIEWS = set("eyes ear top crown hands boots shoes face stance elbow knee".split())
REQUIRED_SHOTS = {"test-" + k for k in VIEWS} | {
    "studio", "solo", "solo-side", "mobile-solo", "previous", "ear-side", "crown-plain", "hands-side", "shoes-front",
    "tracing", "isolated", "oblique", "profile", "rear", "pendant", "clay-view",
    "stance-alternate", "elbow-alternate", "knee-alternate", "knee-clay",
    "mobile-stance", "mobile-elbow", "mobile-knee",
    "mobile", "mobile-ear", "mobile-crown", "mobile-boots", "mobile-trace"
}


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def digest(path):
    if not path.is_file() or not path.stat().st_size:
        raise ValueError(f"Missing or empty: {path}")
    if path.suffix == ".json":
        # Git may normalize newlines on another OS.
        return hashlib.sha256(path.read_text(encoding="utf8").encode()).hexdigest()
    with path.open("rb") as fp:
        return hashlib.file_digest(fp, "sha256").hexdigest()


def snapshot(root, *, draft=False):
    out = root / "output/still"
    art = root / "art/moling"
    reports = read(out / "comparison.json")
    if reports["review"] != []:
        raise ValueError(f"Resolve model differences before export: {reports['review']}")
    viewer = read(out / "viewer.json")
    missing = REQUIRED_SHOTS.difference(viewer["shots"])
    if viewer["errors"] != [] or missing:
        raise ValueError(f"Viewer errors: {viewer['errors']}, missing views: {sorted(missing)}")
    inputs = [art / p for p in ("expressions.png", "turnaround.png", "detail.npz",
              "still/study.json", "still/adjust.npz", "still/previous.glb")]
    plates = [out / (name + ".png") for name in PLATES]
    evidence = plates + [out / name for name in REPORTS]
    files = {p.relative_to(root).as_posix(): p for p in inputs + evidence}
    files.update({"release/" + name: (out / temp if draft else root / "release" / name)
                  for name, temp in OUTPUTS.items()})
    if draft:
        start = (out / "study.glb").stat().st_mtime_ns
        for path in evidence + [out / "Moling.blend", out / "Moling-Sculpt.html"]:
            if path.stat().st_mtime_ns < start:
                raise ValueError(f"Stale output: {path}")
        if digest(out / "before.glb") != digest(art / "still/previous.glb"):
            raise ValueError("Comparison baseline changed during build")
    hashes = {name: digest(path) for name, path in files.items()}
    for label, expected in (
        ("release/Moling-Sculpt.glb", reports["model_sha256"]),
        ("art/moling/expressions.png", reports["reference_sha256"]),
        ("release/Moling-Sculpt.html", viewer["page_sha256"]),
    ):
        if hashes[label] != expected:
            raise ValueError(f"Evidence does not match {label}")
    if len({hashes[p.relative_to(root).as_posix()] for p in plates}) != len(plates):
        raise ValueError("Duplicate review plates")
    return hashes


def verify(root=ROOT):
    recorded = read(root / "release" / RECEIPT)
    current = snapshot(root)
    if recorded != current:
        changed = sorted(k for k in current.keys() | recorded.keys() if current.get(k) != recorded.get(k))
        raise ValueError("Rebuild the sculpt and review new views: " + ", ".join(changed))
    print(f"Verified {len(current)} files, {len(REQUIRED_SHOTS)} viewer states. Inspect the visual differences:")
    print("output/still/ " + " ".join(p + ".png" for p in PLATES))


if __name__ == "__main__":
    verify()

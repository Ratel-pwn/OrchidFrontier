"""Run with python tools/still/test_review.py. No Blender, browser or network required."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import build
import review


class ReviewTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = root = Path(temp.name)
        self.out = out = root / "output/still"
        art = root / "art/moling"
        for folder in (out, art / "still", root / "release"):
            folder.mkdir(parents=True)
        for name in ("expressions.png", "turnaround.png", "detail.npz", "still/adjust.npz",
                     "still/previous.glb", "still/study.json"):
            (art / name).write_bytes(name.encode())
        for name, src in review.OUTPUTS.items():
            (root / "release" / name).write_bytes(name.encode())
            (out / src).write_bytes(name.encode())
        (out / "before.glb").write_bytes(b"still/previous.glb")
        for name in review.PLATES:
            (out / (name + ".png")).write_bytes(name.encode())
        self.report = dict(review=[], model_sha256=review.digest(out / "study.glb"),
                           reference_sha256=review.digest(art / "expressions.png"))
        self.viewer = dict(shots=sorted(review.REQUIRED_SHOTS), errors=[],
                           page_sha256=review.digest(out / "Moling-Sculpt.html"))
        (out / "master.json").write_text("{}")
        (out / "jaw.json").write_text("[]")
        self.save_reports()
        self.receipt = root / "release" / review.RECEIPT
        self.receipt.write_text(json.dumps(review.snapshot(root, draft=True)))

    def save_reports(self):
        (self.out / "comparison.json").write_text(json.dumps(self.report))
        (self.out / "viewer.json").write_text(json.dumps(self.viewer))

    def test_clean_checkout(self):
        self.assertEqual(json.loads(self.receipt.read_text()), review.snapshot(self.root))

    def test_flagged_eyelid(self):
        self.report["review"] = ["lower lid blend eye"]
        self.save_reports()
        with self.assertRaisesRegex(ValueError, "lower lid blend"):
            review.snapshot(self.root, draft=True)

    def test_missing_overhead(self):
        self.viewer["shots"].remove("crown-plain")
        self.save_reports()
        with self.assertRaisesRegex(ValueError, "crown-plain"):
            review.snapshot(self.root, draft=True)

    def test_changed_shoe_plate(self):
        (self.out / "shoes.png").write_bytes(b"other round")
        with self.assertRaisesRegex(ValueError, "shoes.png"):
            review.verify(self.root)

    def test_changed_page(self):
        (self.root / "release/Moling-Sculpt.html").write_bytes(b"other page")
        with self.assertRaisesRegex(ValueError, "Moling-Sculpt.html"):
            review.snapshot(self.root)

    def test_rejected_build(self):
        out = self.out
        archive = out / "history/test"
        with patch.multiple(build, OUT=out, ARCHIVE=archive):
            build.protect(out / "hands.png")
            (out / "hands.png").write_bytes(b"bad draft")
            build.restore_evidence(["hands.png"])
        self.assertEqual((out / "hands.png").read_bytes(), b"hands")
        self.assertEqual((archive / "draft/hands.png").read_bytes(), b"bad draft")
        self.assertEqual(json.loads(self.receipt.read_text()), review.snapshot(self.root))


if __name__ == "__main__":
    unittest.main()

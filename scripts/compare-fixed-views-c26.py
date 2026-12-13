# Usage: python scripts/compare-fixed-views-c26.py BASE_DIR CANDIDATE_DIR OUT_DIR
# Diagnostic images, not an acceptance criterion. Weather/color can legitimately change.
from pathlib import Path
from sys import argv
from PIL import Image, ImageChops
import json
baseline, trial, output = map(Path, argv[1:])
output.mkdir(parents=True, exist_ok=True)
findings = {}
for path in sorted(baseline.glob("*.png")):
    other = trial / path.name
    if not other.is_file():
        raise SystemExit(f"Missing candidate view {path.name}")
    a = Image.open(path).convert("RGB")
    b = Image.open(other).convert("RGB")
    if a.size != b.size:
        raise SystemExit(f"Renders are not the same dimensions: {path.name}")
    pixels = list(ImageChops.difference(a, b).getdata())
    w, h = a.size
    ratio = lambda t: round(100 * sum(max(p) > t for p in pixels) / len(pixels), 3)
    findings[path.stem] = {"size":[w,h], "changed2Pct":ratio(2), "changed8Pct":ratio(8)}
    panel = Image.new("RGB", (2*w,h))
    panel.paste(a,(0,0)); panel.paste(b,(w,0)); panel.thumbnail((1400,700))
    panel.save(output / f"{path.stem}-pair.jpg", quality=93)
print(json.dumps(findings, indent=2))

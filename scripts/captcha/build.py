"""Distort the renders worth keeping, then write the tiles and data/captcha.json.

Usage: build.py <renders folder> <site folder>
"""
import json, sys
from pathlib import Path
from PIL import Image
from distort import distort
from picks import ALT, ARMY, DROP, SCENES
from prompts import T

raw, site = Path(sys.argv[1]), Path(sys.argv[2])
out = site / "public/images/captcha"
out.mkdir(parents=True, exist_ok=True)
for old in out.glob("*.webp"): old.unlink()

pictures, scenes = {}, []
for key, r, match, alt, _, _ in T:
    if key in DROP or r == "army": continue
    im, alt = Image.open(raw / f"{key}.png"), ALT.get(key, alt)
    if r == "cat":
        if key not in SCENES: continue
        squares, edge = SCENES[key]
        distort(im, key, n=560, out=840, strength=.7).save(out / f"{key}.webp", quality=66, method=6)
        scenes.append({"id": key, "alt": alt, "squares": squares, "edge": edge})
    else:
        distort(im, key).save(out / f"{key}.webp", quality=62, method=6)
        pictures.setdefault(r, []).append([key, alt, match])
distort(Image.open(raw / f"{ARMY}.png"), ARMY, n=640, out=900, strength=.6).save(out / "army.webp", quality=68, method=6)

line = lambda item: json.dumps(item, ensure_ascii=False)
rounds = ",\n".join(f'    "{r}": [\n' + ",\n".join("      " + line(p) for p in ps) + "\n    ]" for r, ps in pictures.items())
(site / "data/captcha.json").write_text('{\n  "pictures": {\n' + rounds + '\n  },\n  "scenes": [\n' + ",\n".join("    " + line(s) for s in scenes) + "\n  ]\n}\n")
print({r: len(ps) for r, ps in pictures.items()}, len(scenes), "scenes,", sum(f.stat().st_size for f in out.glob("*.webp")) // 1024, "KB")

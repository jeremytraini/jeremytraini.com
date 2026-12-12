"""Distort the renders worth keeping, then write the tiles and data/captcha.json.

Usage: build.py <renders folder> <site folder>
"""
import json, sys
from pathlib import Path
from PIL import Image
from distort import distort
from picks import AIRSPACES, ALT, ARMY, DROP, SCENES
from prompts import T

raw, site = Path(sys.argv[1]), Path(sys.argv[2])
out = site / "public/images/captcha"
out.mkdir(parents=True, exist_ok=True)
for old in out.glob("*.webp"): old.unlink()

def can_fly(start, goal, avoid, side=5):
    seen, queue = {start}, [start]
    while queue:
        at = queue.pop()
        if at == goal: return True
        steps = [at - side, at + side] + [at - 1] * ((at - 1) % side > 0) + [at + 1] * (at % side > 0)
        for n in steps:
            if 1 <= n <= side * side and n not in avoid and n not in seen: seen.add(n); queue.append(n)
    return False

pictures, scenes, airspaces = {}, [], []
for key, r, match, alt, _ in T:
    if key in DROP or r == "army" or (r == "drone" and key not in AIRSPACES): continue
    im, alt = Image.open(raw / f"{key}.png"), ALT.get(key, alt)
    if r == "cat":
        if key not in SCENES: continue
        squares, edge = SCENES[key]
        distort(im, key, n=560, out=840, strength=.7).save(out / f"{key}.webp", quality=66, method=6)
        scenes.append({"id": key, "alt": alt, "squares": squares, "edge": edge})
    elif r == "drone":
        things, start, goal = AIRSPACES[key]
        avoid = {n: thing for thing, squares in things.items() for n in squares}
        assert start not in avoid and goal not in avoid and can_fly(start, goal, avoid), key
        distort(im, key, n=640, out=840, strength=.45).save(out / f"{key}.webp", quality=66, method=6)
        airspaces.append({"id": key, "alt": alt, "start": start, "goal": goal, "avoid": dict(sorted(avoid.items()))})
    else:
        distort(im, key).save(out / f"{key}.webp", quality=62, method=6)
        pictures.setdefault(r, []).append([key, alt, match])
distort(Image.open(raw / f"{ARMY}.png"), ARMY, n=640, out=900, strength=.6).save(out / "army.webp", quality=68, method=6)

line = lambda item: json.dumps(item, ensure_ascii=False)
rounds = ",\n".join(f'    "{r}": [\n' + ",\n".join("      " + line(p) for p in ps) + "\n    ]" for r, ps in pictures.items())
(site / "data/captcha.json").write_text('{\n  "pictures": {\n' + rounds + '\n  },\n  "scenes": [\n' + ",\n".join("    " + line(s) for s in scenes) + '\n  ],\n  "airspaces": [\n' + ",\n".join("    " + line(a) for a in airspaces) + "\n  ]\n}\n")
print({r: len(ps) for r, ps in pictures.items()}, len(scenes), "scenes,", len(airspaces), "airspaces,", sum(f.stat().st_size for f in out.glob("*.webp")) // 1024, "KB")

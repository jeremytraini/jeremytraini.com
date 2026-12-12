"""Render every prompt with FLUX.3 Image Klein. Usage: generate.py <output folder>"""
import sys, zlib
from pathlib import Path
from mflux.models.common.config.model_config import AVAILABLE_MODELS
from mflux.models.flux3.variants import Flux3Klein
from prompts import T

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
model = Flux3Klein(model_config=AVAILABLE_MODELS["flux3-image-klein"])
for key, r, _, _, prompt in T:
    path = out / f"{key}.png"
    if path.exists(): continue
    size = 1024 if r in ("cat", "drone", "army") else 512
    image = model.generate_image(seed=zlib.crc32(key.encode()) % 100000, prompt=prompt, width=size, height=size, num_inference_steps=16)
    image.save(path=str(path), overwrite=True)
    print(key, flush=True)

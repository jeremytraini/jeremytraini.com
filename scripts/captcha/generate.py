"""Render every prompt with FLUX.3 Image Klein. Usage: generate.py <photo.png> <output folder>"""
import sys, time, zlib
from pathlib import Path
from mflux.models.common.config.model_config import AVAILABLE_MODELS
from mflux.models.flux3.variants import Flux3Klein, Flux3KleinEdit
from prompts import T

photo, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
config = AVAILABLE_MODELS["flux3-image-klein"]
for me, model_class in ((False, Flux3Klein), (True, Flux3KleinEdit)):
    model, start = model_class(model_config=config), time.time()
    for key, r, _, _, prompt, uses_photo in T:
        path = out / f"{key}.png"
        if uses_photo != me or path.exists(): continue
        size = 1024 if r in ("cat", "army") else 512
        extra = {"image_paths": [photo]} if me else {}
        model.generate_image(seed=zlib.crc32(key.encode()) % 100000, prompt=prompt, width=size, height=size, num_inference_steps=16, **extra).save(path=str(path), overwrite=True)
        print(key, round(time.time() - start), flush=True)
    del model

import os
import shutil
import subprocess

import numpy
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", ".tmp", "model", "out")
PUBLISHED = os.path.join(HERE, "..", "src", "lab", "assets")
LIGHT_RANGE = 1.25
WARMTH = (1.16, 1.0, 0.8)
os.makedirs(PUBLISHED, exist_ok=True)


def encode(linear):
    return numpy.where(linear <= 0.0031308, linear * 12.92, 1.055 * numpy.power(numpy.clip(linear, 0.0031308, None), 1 / 2.4) - 0.055)


light = numpy.load(os.path.join(OUT, "light.npy")) / LIGHT_RANGE
light = light * 0.5 + light.mean(axis=2, keepdims=True) * 0.5
light = light * numpy.array(WARMTH)
channels = [Image.fromarray(light[:, :, i]).resize((1024, 1024), Image.LANCZOS) for i in range(3)]
smooth = encode(numpy.clip(numpy.stack([numpy.asarray(c) for c in channels], -1), 0, 1)) * 255
noise = numpy.random.default_rng(7).uniform(-0.5, 0.5, smooth.shape)
Image.fromarray(numpy.clip(numpy.round(smooth + noise), 0, 255).astype("uint8")).save(os.path.join(PUBLISHED, "light.webp"), quality=92, method=6)

ao = numpy.clip(numpy.load(os.path.join(OUT, "ao.npy"))[:, :, 0], 0, 1)
Image.fromarray((ao * 255).astype("uint8")).filter(ImageFilter.MedianFilter(3)).save(os.path.join(PUBLISHED, "ao.webp"), quality=82, method=6)
shutil.copy(os.path.join(OUT, "room.exr"), os.path.join(PUBLISHED, "room.exr"))

raw, packed = os.path.join(OUT, "lab-raw.glb"), os.path.join(PUBLISHED, "lab.glb")
subprocess.run(["npx", "--yes", "@gltf-transform/cli@4", "optimize", raw, packed, "--compress", "meshopt", "--join", "false", "--flatten", "false", "--instance", "false", "--simplify", "true", "--simplify-error", "0.00006", "--palette", "false", "--texture-compress", "false", "--prune", "false", "--weld", "true"], check=True, shell=True)
for name in sorted(os.listdir(PUBLISHED)):
    print(name, os.path.getsize(os.path.join(PUBLISHED, name)) // 1024, "KB")

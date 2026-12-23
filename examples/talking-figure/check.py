"""Check the rendered frames: none missing, black or empty, and the cup is white in each one.

    blender -b --python-exit-code 1 -P check.py -- <output folder>
"""
import os, sys
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene

CUP = (103, 256, 12, 14)      # centre of the cup in the picture (from the left, from the top), then half its width and height


def problem(path):
    if not os.path.exists(path): return 'missing'
    try: im = bpy.data.images.load(path); w, h = im.size
    except RuntimeError: return 'cannot be opened'
    if (w, h) != (scene.WIDTH, scene.HEIGHT): return 'cannot be opened or has the wrong size'
    px = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    grey = px.reshape(h, w, 4)[::-1, :, :3].mean(axis=2) * 255
    if grey.mean() < 25: return 'black'
    if grey.std() < 8: return 'empty'
    x, y, a, b = CUP; cup = np.median(grey[y - b:y + b, x - a:x + a])
    return f'the cup is dark ({cup:.0f})' if cup < 95 else None


folder = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
count = len(scene.mouth_curve(scene.VOICE))
found = [(i, p) for i in range(count) if (p := problem(os.path.join(folder, f'f{i:04d}.jpg')))]
for i, p in found: print(f'frame {i}: {p}')
print(f'{count} frames checked, {len(found)} with a problem')
if found: raise SystemExit(1)

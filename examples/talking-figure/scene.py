"""Build a plain test figure at a desk and render it speaking assets/line.mp4.

    blender -b -P scene.py -- <output folder> [first frame] [last frame]

Needs only Blender (its own Python is used). One JPEG is written for every frame, 30 a second.
"""
import math, os, sys
import aud
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, 'assets', 'line.mp4')
FPS, WIDTH, HEIGHT = 30, 640, 360


def mouth_curve(path):
    """How far the mouth is open in every frame, 0 to 1, taken from the loudness of the voice."""
    sound = aud.Sound(path)
    step = sound.specs[0] / FPS
    sound = sound.data().mean(axis=1)                         # one channel
    loud = [np.sqrt(np.mean(sound[int(i * step):int((i + 1) * step)] ** 2)) for i in range(int(len(sound) / step))]
    top, y, out = np.percentile(loud, 95), 0.0, []
    for v in loud:
        goal = min(1.0, v / top)
        y += (goal - y) * (0.65 if goal > y else 0.35)      # open fast, close more slowly
        out.append(float(y))
    return out


def material(name, colour, rough=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*colour, 1); s.inputs['Roughness'].default_value = rough
    return m


def ball(name, at, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=at)
    o = bpy.context.active_object; o.name = name; o.scale = size
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o


def box(name, at, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.active_object; o.name = name; o.scale = size; o.data.materials.append(mat); return o


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    blue, dark = material('Body', (0.10, 0.32, 0.62)), material('Dark', (0.02, 0.02, 0.03), 0.3)
    white, wood = material('White', (0.85, 0.85, 0.82), 0.2), material('Wood', (0.45, 0.27, 0.13))
    ball('Body', (0, 0, 1.1), (0.8, 0.7, 1.0), blue)
    for x in (-0.28, 0.28):
        ball('Eye', (x, -0.60, 1.45), (0.17, 0.08, 0.20), white)
        ball('Pupil', (x, -0.68, 1.45), (0.07, 0.03, 0.09), dark)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.24, minor_radius=0.018, location=(x, -0.72, 1.45), rotation=(math.radians(90), 0, 0))
        bpy.context.active_object.name = 'Glasses'; bpy.context.active_object.data.materials.append(dark)
    box('Bridge', (0, -0.73, 1.47), (0.10, 0.02, 0.025), dark)
    mouth = ball('Mouth', (0, -0.70, 1.03), (0.15, 0.05, 0.02), dark)
    box('Desk', (0, -1.3, 0.35), (4.5, 0.9, 0.7), wood)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.12, depth=0.26, location=(-1.2, -1.3, 0.83))
    cup = bpy.context.active_object; cup.name = 'Cup'; cup.data.materials.append(white)
    box('Wall', (0, 2.5, 2), (12, 0.1, 8), material('Wall', (0.35, 0.50, 0.48)))
    for name, at, power, size in (('Key', (-3, -4, 5), 450, 3), ('Fill', (4, -4, 3), 180, 4)):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = at
        o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (0, -6.2, 1.5); cam.rotation_euler = (math.radians(87), 0, 0); cam.data.lens = 50
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = WIDTH, HEIGHT, 100
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
    return sc, mouth


def main(args):
    out = os.path.abspath(args[0]); os.makedirs(out, exist_ok=True)
    curve = mouth_curve(VOICE); sc, mouth = build()
    first, last = int(args[1]) if len(args) > 1 else 0, int(args[2]) if len(args) > 2 else len(curve) - 1
    for i in range(first, last + 1):
        mouth.scale.z = 0.02 + 0.13 * curve[i]
        sc.render.filepath = os.path.join(out, f'f{i:04d}.jpg'); bpy.ops.render.render(write_still=True)
    print(f'DONE frames {first} to {last} of {len(curve)}')


if __name__ == '__main__': main(sys.argv[sys.argv.index('--') + 1:])

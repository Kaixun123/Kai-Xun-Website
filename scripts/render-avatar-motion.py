"""Render silent, seamless activity loops using the latest approved Blender models.

Run with Blender: blender -b -t 6 --python scripts/render-avatar-motion.py
Optional source directory: set AVATAR_SOURCE_DIR. Original blends are read only.
"""
import math
import os
from pathlib import Path
import subprocess
import sys

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(os.environ.get('AVATAR_SOURCE_DIR', r'C:\Users\juayk\GitHub\blender-avatar'))
OUT = ROOT / 'public' / 'avatar'
FRAMES = ROOT / '.avatar-frames'
COUNT = 36
FPS = 12


def around(pivot, angle, axis):
    point = Vector(pivot)
    return Matrix.Translation(point) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-point)


def material(name, color, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = .6
    return mat


def box(name, location, dimensions, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new('Molded edges', 'BEVEL')
    bevel.width = .025
    bevel.segments = 3
    return obj


def render_activity(activity):
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE / ('website-scene.blend' if activity == 'working' else 'profile-picture.blend')))
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 800 if activity == 'working' else 480
    scene.render.resolution_y = 600 if activity == 'working' else 480
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    # Transparent staging is composited onto the exact portfolio background.
    # Keep a transparent WebP poster for a clean fallback without video support.
    scene.render.film_transparent = True
    for obj in scene.objects:
        if obj.name.startswith(('Portrait backdrop', 'Studio floor', 'Ground')):
            obj.hide_render = True
    if activity != 'working':
        scene.camera.location = (3, -10, 4)
        scene.camera.rotation_euler = (Vector((0, 0, 1.55)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
        scene.camera.data.ortho_scale = 3.8

    avatar = next(c for c in bpy.data.collections if c.name.startswith('AVATAR'))
    bpy.context.view_layer.update()
    original = {obj: obj.matrix_world.copy() for obj in avatar.objects if obj.type == 'MESH'}
    right = [obj for obj in original if obj.name.startswith(('Relaxed polo sleeve', 'Relaxed arm', 'Relaxed hand')) and obj.location.x > 0]
    left = [obj for obj in original if obj.name.startswith(('Relaxed polo sleeve', 'Relaxed arm', 'Relaxed hand')) and obj.location.x < 0]
    head = [obj for obj in original if obj.name.startswith(('Head', 'Ear', 'Small silver', 'Hair', 'Round black', 'Square eye', 'Tiny eye', 'Nose', 'Smile', 'Raised smile', 'Face plate'))]
    weight = []
    if activity == 'fitness':
        rubber = material('Motion rubber', (.035, .05, .05))
        silver = material('Motion aluminum', (.45, .55, .57), .65)
        weight.append(box('Motion handle', (1.21, -.01, 1.49), (.12, .68, .12), silver))
        for y in [-.38, .36]:
            weight.append(box('Motion weight', (1.21, y, 1.49), (.36, .18, .36), rubber))
    weight_original = {obj: obj.matrix_world.copy() for obj in weight}
    folder = FRAMES / f'{activity}-integrated'
    folder.mkdir(parents=True, exist_ok=True)

    for frame in range(COUNT):
        phase = 2 * math.pi * frame / COUNT
        for obj, world in original.items():
            obj.matrix_world = world
        nod = around((0, 0, 1.7), .045 * math.sin(phase), 'Z')
        for obj in head:
            obj.matrix_world = nod @ original[obj]
        if activity == 'wave':
            pose = around((.58, .035, 1.48), -2.25 + .28 * math.sin(phase * 2), 'Y')
            for obj in right:
                obj.matrix_world = pose @ original[obj]
        elif activity == 'celebrate':
            for sign, arm in [(1, right), (-1, left)]:
                pose = around((sign * .58, .035, 1.48), sign * (-2.45 + .14 * math.sin(phase * 2)), 'Y')
                for obj in arm:
                    obj.matrix_world = pose @ original[obj]
        elif activity == 'fitness':
            angle = -.5 * (1 - math.cos(phase))
            pose = around((.58, .035, 1.48), -1.5 + angle, 'Y')
            for obj in right:
                obj.matrix_world = pose @ original[obj]
            for obj in weight:
                obj.matrix_world = around((.58, .035, 1.48), angle, 'Y') @ weight_original[obj]
        else:
            for sign, arm in [(1, right), (-1, left)]:
                pose = around((sign * .58, .035, 1.48), -1.05 + .055 * math.sin(phase * 4 + sign), 'X')
                for obj in arm:
                    obj.matrix_world = pose @ original[obj]
        scene.render.filepath = str(folder / f'{frame:04d}.png')
        bpy.ops.render.render(write_still=True)

    width, height = scene.render.resolution_x, scene.render.resolution_y
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS), '-i', str(folder / '%04d.png'), '-f', 'lavfi', '-i', f'color=c=0xf6f5f0:s={width}x{height}:r={FPS}', '-filter_complex', '[1:v][0:v]overlay=shortest=1:format=auto,format=yuv420p', '-frames:v', str(COUNT), '-c:v', 'libx264', '-crf', '20', '-movflags', '+faststart', '-an', str(OUT / f'{activity}-integrated.mp4')], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(folder / '0000.png'), '-quality', '90', str(OUT / f'{activity}-integrated.webp')], check=True)
    print(f'FINISHED {activity}', flush=True)


activities = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['working', 'fitness', 'wave']
for name in activities:
    if name not in ['working', 'fitness', 'wave', 'celebrate']:
        raise ValueError(f'Unknown activity: {name}')
    render_activity(name)

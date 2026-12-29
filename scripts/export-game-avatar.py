"""Export the approved avatar with named pivots for real-time game animation.

blender -b --python scripts/export-game-avatar.py
Set AVATAR_SOURCE_DIR to the folder holding the original Blender assets.
The source file is never overwritten.
"""
import os
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(os.environ.get('AVATAR_SOURCE_DIR', r'C:\Users\juayk\GitHub\blender-avatar'))
OUT = ROOT / 'public' / 'game'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE / 'profile-picture.blend'))
avatar = next(c for c in bpy.data.collections if c.name.startswith('AVATAR'))
meshes = [o for o in avatar.objects if o.type == 'MESH' and not o.name.startswith('Portrait backdrop')]
parts = {
    'HeadPivot': ((0, 0, 1.7), []),
    'LeftArm': ((-.58, .035, 1.48), []),
    'RightArm': ((.58, .035, 1.48), []),
    'LeftLeg': ((-.23, 0, 1.05), []),
    'RightLeg': ((.23, 0, 1.05), []),
    'Body': ((0, 0, 0), []),
}
for obj in meshes:
    world = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = world
    if obj.name.startswith(('Relaxed polo sleeve', 'Relaxed arm', 'Relaxed hand')):
        name = 'LeftArm' if obj.location.x < 0 else 'RightArm'
    elif obj.name.startswith(('L trouser', 'L sneaker', 'L sole', 'L lace')):
        name = 'LeftLeg'
    elif obj.name.startswith(('R trouser', 'R sneaker', 'R sole', 'R lace')):
        name = 'RightLeg'
    elif obj.name.startswith(('Head', 'Jaw', 'Ear', 'Small silver', 'Hair', 'Round black', 'Square eye', 'Tiny eye', 'Nose', 'Smile', 'Raised smile', 'Face plate')):
        name = 'HeadPivot'
    else:
        name = 'Body'
    parts[name][1].append(obj)

root = bpy.data.objects.new('GameAvatar', None)
bpy.context.scene.collection.objects.link(root)
export_objects = [root]
for name, (pivot, objects) in parts.items():
    if not objects:
        continue
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    mesh = bpy.context.object
    mesh.name = name + 'Mesh'
    bpy.context.scene.cursor.location = pivot
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    group = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(group)
    group.location = pivot
    group.parent = root
    bpy.context.view_layer.update()
    world = mesh.matrix_world.copy()
    mesh.parent = group
    mesh.matrix_world = world
    export_objects.extend([group, mesh])

# Normalize the figure to roughly two world units tall.
bpy.context.view_layer.update()
height = max((obj.matrix_world @ Vector(corner)).z for obj in export_objects if obj.type == 'MESH' for corner in obj.bound_box)
root.scale = (2.0 / height,) * 3
bpy.ops.object.select_all(action='DESELECT')
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(filepath=str(OUT / 'kai-xun.glb'), use_selection=True, export_animations=False, export_materials='EXPORT')
print('EXPORTED', OUT / 'kai-xun.glb', 'parts:', len(parts), flush=True)

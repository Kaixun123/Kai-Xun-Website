"""Render portfolio activity examples from the approved avatar; source stays untouched."""
import bpy, math
from pathlib import Path
from mathutils import Vector, Matrix
SOURCE=Path(r'C:\Users\juayk\GitHub\blender-avatar\profile-picture.blend')
OUT=Path(__file__).resolve().parents[1]/'public'/'avatar'

def prepare():
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene=bpy.context.scene
    scene.render.resolution_x=720; scene.render.resolution_y=720
    scene.render.resolution_percentage=100; scene.cycles.samples=20
    scene.camera.location=(3,-10,4)
    scene.camera.rotation_euler=(Vector((0,0,1.55))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.ortho_scale=3.8
    scene.render.image_settings.file_format='PNG'
    return scene

def raise_arm(angle):
    pivot=Vector((.58,.035,1.48))
    transform=Matrix.Translation(pivot) @ Matrix.Rotation(angle,4,'Y') @ Matrix.Translation(-pivot)
    for obj in bpy.context.scene.objects:
        if obj.name.startswith(('Relaxed polo sleeve','Relaxed arm','Relaxed hand')) and obj.location.x>0:
            obj.matrix_world=transform @ obj.matrix_world

def cube(name,loc,size,material):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    obj=bpy.context.object; obj.name=name; obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    material.use_nodes=True
    shader=material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=material.diffuse_color
    shader.inputs['Roughness'].default_value=.65
    obj.data.materials.append(material)
    mod=obj.modifiers.new('Molded edges','BEVEL'); mod.width=.035; mod.segments=3

if not (OUT/'avatar-wave.webp').exists():
    scene=prepare(); raise_arm(-2.25)
    scene.render.filepath=str(OUT/'avatar-wave.png'); bpy.ops.render.render(write_still=True)
scene=prepare(); raise_arm(-1.5)
rubber=bpy.data.materials.new('Activity rubber'); rubber.diffuse_color=(.035,.05,.05,1)
silver=bpy.data.materials.new('Activity silver'); silver.diffuse_color=(.45,.55,.57,1)
cube('Gym handle',(1.21,-.01,1.49),(.12,.68,.12),silver)
for y in [-.38,.36]: cube('Gym weight',(1.21,y,1.49),(.36,.18,.36),rubber)
scene.render.filepath=str(OUT/'avatar-fitness.png'); bpy.ops.render.render(write_still=True)

"""Builds the landing-page hero models in Blender and exports them as one GLB.

Run headless:  uv run --python 3.13 --with bpy python site/blender/build_scene.py
Nodes: Core (모두다아이 logo tile), Cube (이음큐브), Star (에이닷올), Bubble (톡톡박사).
"""

import math
import sys
from pathlib import Path

import bpy  # must load before bmesh
import bmesh

OUT = Path(__file__).resolve().parent.parent / "public" / "models" / "modu.glb"


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, rgb, metallic=0.1, rough=0.28, emission=None, strength=0.0, coat=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.08
    if emission:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


def srgb(hexstr):
    h = hexstr.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def finish(obj, bevel=0.0, segments=6, smooth=True, subsurf=0):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if bevel:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width = bevel
        b.segments = segments
        b.limit_method = "ANGLE"
    if subsurf:
        s = obj.modifiers.new("sub", "SUBSURF")
        s.levels = subsurf
        s.render_levels = subsurf
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if smooth:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    obj.select_set(False)
    return obj


def rounded_box(name, size, bevel, mat):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    return finish(o, bevel=bevel, segments=8)


def join(name, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.select_set(False)
    return o


def core():
    tile = rounded_box("CoreTile", (1.6, 1.6, 0.36), 0.3, material("CoreBlue", srgb("#2f5bd8"), 0.25, 0.22))
    white = material("Bar", srgb("#ffffff"), 0.0, 0.18, emission=srgb("#ffffff"), strength=0.35)
    yellow = material("BarYellow", srgb("#ffd25c"), 0.0, 0.2, emission=srgb("#ffc93a"), strength=0.9)
    bars = []
    for i, (x, h, m) in enumerate([(-0.36, 0.95, white), (0.02, 0.95, white), (0.38, 0.58, yellow)]):
        b = rounded_box(f"Bar{i}", (0.2, h, 0.16), 0.095, m)
        b.location = (x, -0.04 if i < 2 else -0.22, 0.24)
        b.rotation_euler = (0, 0, math.radians(-18))
        bars.append(b)
    o = join("Core", [tile, *bars])
    return o


def cube():
    m = material("EumBlue", srgb("#2f7bff"), 0.35, 0.18)
    o = rounded_box("Cube", (1, 1, 1), 0.16, m)
    return o


def star():
    bm = bmesh.new()
    pts = []
    for k in range(8):
        r = 1.0 if k % 2 == 0 else 0.3
        a = math.pi / 2 + k * math.pi / 4
        pts.append(bm.verts.new((r * math.cos(a), r * math.sin(a), 0)))
    face = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    verts = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, 0.34), verts=verts)
    me = bpy.data.meshes.new("Star")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("Star", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material("AdotPurple", srgb("#8b5cf6"), 0.3, 0.2, emission=srgb("#7c3aed"), strength=0.25))
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    o.location.z = -0.17
    bpy.ops.object.transform_apply(location=True)
    return finish(o, bevel=0.1, segments=6)


def bubble():
    amber = material("KakaoAmber", srgb("#ffc21a"), 0.05, 0.25)
    body = rounded_box("BubbleBody", (1.5, 1.08, 0.5), 0.24, amber)
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.24, depth=0.5)
    tail = bpy.context.active_object
    tail.rotation_euler = (0, 0, math.radians(-150))
    tail.scale = (1, 1, 0.9)
    tail.location = (-0.42, -0.6, 0)
    tail.rotation_euler = (math.radians(90), 0, math.radians(30))
    tail.data.materials.append(amber)
    finish(tail)
    dark = material("Dots", srgb("#3b2a12"), 0.0, 0.35)
    dots = []
    for i, x in enumerate((-0.38, 0, 0.38)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, segments=24, ring_count=12, location=(x, 0.02, 0.24))
        d = bpy.context.active_object
        d.name = f"Dot{i}"
        d.scale = (1, 1, 0.5)
        d.data.materials.append(dark)
        finish(d)
        dots.append(d)
    return join("Bubble", [body, tail, *dots])


def main():
    reset()
    objs = {"Core": core(), "Cube": cube(), "Star": star(), "Bubble": bubble()}
    # Spread them out so the GLB also previews sensibly; the page re-positions each node.
    objs["Cube"].location = (-2.6, 1.4, 0)
    objs["Star"].location = (2.6, 1.4, 0)
    objs["Bubble"].location = (0, -2.4, 0)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(OUT),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        use_selection=True,
        export_draco_mesh_compression_enable=False,
    )
    print("exported", OUT, OUT.stat().st_size, {k: len(v.data.polygons) for k, v in objs.items()})


if __name__ == "__main__":
    sys.exit(main())

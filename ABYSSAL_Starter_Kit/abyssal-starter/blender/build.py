"""Fabrique les modèles Blender, exporte les GLB et rend l’affiche du jeu."""

from pathlib import Path
from math import sin, cos, tau
from mathutils import Vector
import bpy
import random
import sys

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "dist" / "assets"
random.seed(12)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def material(name, rgb, metal=0.0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = 0.38
    bsdf.inputs["Emission Color"].default_value = (*rgb, 1)
    bsdf.inputs["Emission Strength"].default_value = emission
    return mat


shell = material("Céramique ivoire", (0.65, 0.79, 0.76), 0.52)
metal = material("Titane abyssal", (0.066, 0.14, 0.16), 0.62)
rubber = material("Joints noirs", (0.018, 0.035, 0.035), 0.22)
glass = material("Verrière polarisée", (0.025, 0.16, 0.18), 0.8)
orange = material("Peinture corail", (0.95, 0.21, 0.056), 0.28)
cyan = material("Éclairage turquoise", (0.035, 0.81, 0.66), 0.1, 5)
warm = material("Balises d’urgence", (1, 0.31, 0.08), 0.1, 4)
stone = material("Basalte marin", (0.071, 0.16, 0.15), 0.13)
stone_edge = material("Basalte poli", (0.13, 0.27, 0.24), 0.27)
algae = material("Algues photophores", (0.028, 0.52, 0.36), 0.05, 2.0)


def move_to(obj, collection):
    for previous in list(obj.users_collection):
        previous.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


def collection(name):
    result = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(result)
    return result


def finish(name, mat, target, bevel=0):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    if bevel:
        bpy.ops.object.transform_apply(
            location=False, rotation=False, scale=True
        )
        mod = obj.modifiers.new("Arêtes chanfreinées", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new("Normales pondérées", "WEIGHTED_NORMAL")
    return move_to(obj, target)


def box(name, loc, size, mat, target, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    bpy.context.object.scale = size
    return finish(name, mat, target, bevel)


def orb(name, loc, size, mat, target, detail=2, smooth=False):
    bpy.ops.mesh.primitive_ico_sphere_add(
        subdivisions=detail, radius=1, location=loc
    )
    obj = finish(name, mat, target)
    obj.scale = size
    if smooth:
        for face in obj.data.polygons:
            face.use_smooth = True
    return obj


def tube(name, loc, radius, depth, mat, target, along_y=False, vertices=24):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=loc
    )
    obj = finish(name, mat, target, 0.018)
    if along_y:
        obj.rotation_euler.x = tau / 4
    return obj


def ring(name, loc, radius, thickness, mat, target):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radius,
        minor_radius=thickness,
        major_segments=48,
        minor_segments=8,
        location=loc,
        rotation=(tau / 4, 0, 0),
    )
    return finish(name, mat, target)


def export(target, name):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in target.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(ASSETS / (name + ".glb")),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
    )


sub = collection("01 / Submersible MANTA")
orb("Coque fuselée", (0, 0, 0), (0.69, 1.32, 0.39), shell, sub, 3, True)
orb("Dôme pilote", (0, 0.29, 0.22), (0.42, 0.66, 0.25), glass, sub, 3, True)
orb(
    "Quille technique",
    (0, -0.17, -0.25),
    (0.44, 0.75, 0.19),
    metal,
    sub,
    2,
    True,
)
for sign in (-1, 1):
    wing = box(
        "Dérive latérale",
        (sign * 0.79, -0.32, -0.07),
        (0.9, 0.68, 0.14),
        orange,
        sub,
        0.065,
    )
    wing.rotation_euler.z = sign * 0.25
    tube(
        "Propulseur",
        (sign * 0.82, -0.65, 0.015),
        0.23,
        0.93,
        metal,
        sub,
        True,
    )
    tube("Buse", (sign * 0.82, -1.14, 0.015), 0.19, 0.11, rubber, sub, True)
    ring(
        "Anneau ionique",
        (sign * 0.82, -1.206, 0.015),
        0.128,
        0.022,
        cyan,
        sub,
    )
    orb(
        "Projecteur",
        (sign * 0.46, 0.85, -0.07),
        (0.112, 0.13, 0.09),
        cyan,
        sub,
        2,
        True,
    )
    box(
        "Veilleuse",
        (sign * 0.52, -0.05, 0.27),
        (0.045, 0.43, 0.024),
        warm,
        sub,
        0.008,
    )
    for i in range(4):
        box(
            "Écope",
            (sign * 0.59, -0.34 - i * 0.14, 0.12),
            (0.10, 0.043, 0.026),
            rubber,
            sub,
            0.006,
        )
for i in range(3):
    box(
        "Marquage coque",
        (0, -0.45 - i * 0.13, 0.358 - i * 0.015),
        (0.28, 0.06, 0.026),
        orange,
        sub,
        0.007,
    )

gate = collection("02 / Porte de la cité")
for i in range(12):
    a = i * tau / 12
    x, z = cos(a) * 5.7, sin(a) * 5.7
    segment = box(
        "Voussoir",
        (x, 0, z),
        (1.45, 1.62, 3.1),
        stone if i % 2 else stone_edge,
        gate,
        0.12,
    )
    segment.rotation_euler.y = -a
    plate = box(
        "Gravure", (x, -0.86, z), (1.07, 0.12, 2.4), metal, gate, 0.035
    )
    plate.rotation_euler.y = -a
    glyph = box(
        "Photophore",
        (x * 0.947, -0.95, z * 0.947),
        (0.085, 0.09, 1.15),
        algae,
        gate,
        0.02,
    )
    glyph.rotation_euler.y = -a
ring("Armature interne", (0, -0.88, 0), 4.83, 0.068, stone_edge, gate)
ring("Traçage électroluminescent", (0, -0.97, 0), 4.67, 0.025, algae, gate)
for i in range(10):
    z = -3.6 + random.random() * 7
    x = random.choice((-1, 1)) * (6 + random.random() * 1.5)
    orb(
        "Érosion basaltique",
        (x, random.uniform(-0.6, 0.9), z),
        (
            0.65 + random.random(),
            0.65 + random.random(),
            0.7 + random.random(),
        ),
        stone,
        gate,
        1,
    )

export(sub, "manta")
export(gate, "porte")
for obj in gate.objects:
    obj.hide_set(True)
bpy.ops.object.select_all(action="DESELECT")
for obj in sub.objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = sub.objects[0]
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_distance = 4.8
bpy.ops.wm.save_as_mainfile(
    filepath=str(ROOT / "blender" / "Abyssal.blend")
)

if "--poster" not in sys.argv:
    sys.exit(0)

poster = collection("03 / Décor de l’affiche")
for obj in gate.objects:
    obj.hide_set(False)
for obj in gate.objects:
    obj.location.y += 4
for i in range(72):
    side = random.choice((-1, 1))
    x = side * random.uniform(4.2, 13.7)
    y = random.uniform(-6, 18)
    z = random.uniform(-7, -4)
    orb(
        "Escarpement",
        (x, y, z),
        (
            random.uniform(0.6, 3.4),
            random.uniform(0.7, 2.4),
            random.uniform(1, 5.1),
        ),
        stone,
        poster,
        1,
    )
for i in range(140):
    x = random.uniform(-12, 12)
    y = random.uniform(-6, 20)
    z = random.uniform(-4, 8)
    s = random.uniform(0.008, 0.044)
    orb("Plancton", (x, y, z), (s, s, s), algae, poster, 1)


def aim(obj, point):
    obj.rotation_euler = (
        (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()
    )


def light(name, position, point, energy, color, size, kind="AREA"):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    if kind == "AREA":
        data.size = size
    if kind == "SPOT":
        data.spot_size = 0.76
        data.spot_blend = 0.68
    obj = bpy.data.objects.new(name, data)
    poster.objects.link(obj)
    obj.location = position
    aim(obj, point)


light(
    "Rayon de surface", (-1, 2, 10), (0, 4, 0), 3400, (0.21, 0.87, 0.8), 6
)
light("Détourage cyan", (4, 6, 1), (0, 0, 0), 3700, (0.10, 0.83, 1), 5)
light("Lampe pilote", (-3, -5, 4), (0, 0, 0), 1350, (0.68, 0.89, 1), 5)
light(
    "Contre-jour corail", (6, -1, -2), (0, 0, 0), 750, (1, 0.22, 0.075), 4
)
light("Lumière du seuil", (0, 9, 0), (0, 3, 0), 2300, (0.04, 0.88, 0.64), 6)
light(
    "Faisceau descendant",
    (3, 5, 10),
    (0, 3, -5),
    4300,
    (0.12, 0.83, 1),
    1,
    "SPOT",
)

fog = box("Eau chargée", (0, 8, 0), (60, 70, 50), stone, poster, 0)
volume = bpy.data.materials.new("Absorption et diffusion sous-marines")
volume.use_nodes = True
nodes = volume.node_tree.nodes
nodes.clear()
out = nodes.new("ShaderNodeOutputMaterial")
scatter = nodes.new("ShaderNodeVolumeScatter")
scatter.inputs["Color"].default_value = (0.19, 0.64, 0.62, 1)
scatter.inputs["Density"].default_value = 0.012
scatter.inputs["Anisotropy"].default_value = 0.35
volume.node_tree.links.new(scatter.outputs[0], out.inputs["Volume"])
fog.data.materials.clear()
fog.data.materials.append(volume)
bpy.ops.object.camera_add(location=(3.2, -10.2, 3.25))
camera = bpy.context.object
aim(camera, (-2.4, 4.8, 0.25))
camera.data.lens = 31
scene = bpy.context.scene
scene.camera = camera
scene.world.color = (0.025, 0.07, 0.078)
scene.render.engine = "CYCLES"
scene.cycles.samples = 44
scene.cycles.use_denoising = False
scene.render.resolution_x = 1440
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.filepath = str(ASSETS / "hero.png")
bpy.ops.render.render(write_still=True)

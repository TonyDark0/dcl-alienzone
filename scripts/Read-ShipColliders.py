"""Run from the scene root with Blender --background --factory-startup --python scripts/Read-ShipColliders.py."""
import json
from pathlib import Path
import bpy

root = Path.cwd()
components = {c['name']: c['data'] for c in json.loads((root/'assets/scene/main.composite').read_text(encoding='utf8'))['components'] if 'data' in c}
entity, container = next((k, v['json']) for k, v in components['core::GltfContainer'].items() if 'containment_room' in v['json']['src'])
pose = components['core::Transform'][entity]['json']
assert pose['rotation'] == {'x': 0, 'y': 0, 'z': 0, 'w': 1}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/container['src']))
rows = []
for obj in sorted(bpy.context.scene.objects, key=lambda o:o.name):
    if obj.type != 'MESH' or '_collider' not in obj.name.lower():
        continue
    # Blender imports glTF +Z as -Y; Explorer mirrors glTF X.
    points = [obj.matrix_world @ v.co for v in obj.data.vertices]
    def project(v):
        return (round(pose['position']['x'] - v.x * pose['scale']['x'], 4),
                round(pose['position']['z'] - v.y * pose['scale']['z'], 4))
    obj.data.calc_loop_triangles()
    faces = set()
    for tri in obj.data.loop_triangles:
        a,b,c = sorted(project(points[i]) for i in tri.vertices)
        area = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(area) > 0.000001:
            faces.add(a + (b+c if area>0 else c+b))
    assert faces, obj.name
    rows.append('  // '+obj.name)
    rows.extend('  ['+', '.join(str(n) for n in face)+'],' for face in sorted(faces))
assert rows
(root/'src/game/rules/shipColliderData.ts').write_text('// Generated from the authored GLB collision meshes with scripts/Read-ShipColliders.py.\nexport const shipTriangles: readonly (readonly number[])[] = [\n'+'\n'.join(rows)+'\n]\n', encoding='utf8')

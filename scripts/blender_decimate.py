"""
Blender-side helper for batch_decrypt.py --decimate.

Runs headless inside Blender itself (NOT a normal python interpreter --
`bpy` only exists when this file is loaded via `blender --background
--python blender_decimate.py -- ...`). Imports one OBJ, applies a Decimate
modifier, triangulates, and exports the result to another OBJ.

Import/export both use the same forward/up axis convention, so the round
trip cancels out and doesn't bake in a rotation (see the axis note in
bmd_editor.py's module docstring).

Usage (called by batch_decrypt.py, not run directly):
    blender --background --python blender_decimate.py -- \
        --input mesh.obj --output mesh_reduced.obj --ratio 0.5
"""
import argparse
import sys

import bpy

AXIS = {"forward_axis": "NEGATIVE_Z", "up_axis": "Y"}


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--output", required=True)
    ap.add_argument("--ratio", type=float, required=True, help="decimate ratio, 0..1 (0.5 = half the triangles)")
    return ap.parse_args(argv)


def main():
    args = parse_args()

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.obj_import(filepath=args.input, **AXIS)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No mesh imported from {args.input}")

    for obj in meshes:
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)

        dec = obj.modifiers.new(name="Decimate", type="DECIMATE")
        dec.ratio = args.ratio
        bpy.ops.object.modifier_apply(modifier=dec.name)

        tri = obj.modifiers.new(name="Triangulate", type="TRIANGULATE")
        bpy.ops.object.modifier_apply(modifier=tri.name)

        obj.select_set(False)

    for obj in meshes:
        obj.select_set(True)

    bpy.ops.wm.obj_export(
        filepath=args.output,
        export_selected_objects=True,
        export_triangulated_mesh=True,
        **AXIS,
    )


if __name__ == "__main__":
    main()

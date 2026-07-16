"""
Convert MU Online .bmd model files to Wavefront .obj (for editing/reducing
polycount in Blender) and back.

IMPORTANT: despite the embedded "...\\axe02.smd" filename inside the header,
.bmd is NOT Valve/Half-Life's Studiomdl (.smd) text format. It's an unrelated
proprietary binary format (mesh + rigid bone skinning + animations). The
".smd" name is just a leftover from the original 3DS MAX export pipeline used
to author MU Online models.

Binary layout below was cross-checked against the reverse-engineered parser
in https://github.com/xulek/muonline-bmd-viewer (src/bmd-loader.ts) and
verified byte-for-byte against Axe01.bmd's header (version 10, unencrypted).

    header:
        magic        3s   "BMD"
        version      u8
        # if version in (12, 15): rest of the file is LEA-256/FileCryptor
        # encrypted -- NOT implemented here, script will refuse those files.
        name         32s  null-terminated ascii
        mesh_count   u16
        bone_count   u16
        action_count u16

    mesh (repeated mesh_count times):
        num_vertices   i16
        num_normals    i16
        num_tex_coords i16
        num_triangles  i16
        texture_index  i16
        vertices[num_vertices]:   node i16, pad i16, x f32, y f32, z f32
        normals[num_normals]:     node i16, pad i16, nx f32, ny f32, nz f32,
                                  bind_vertex i16, pad i16
        tex_coords[num_tex_coords]: u f32, v f32
        triangles[num_triangles]: 64-byte stride:
            polygon u8 @0            (3 = triangle, 4 = quad)
            vertex_index[4]    i16 @2,4,6,8
            normal_index[4]    i16 @10,12,14,16
            tex_coord_index[4] i16 @18,20,22,24
            (remaining bytes reserved/unused)
        texture_path 32s null-terminated ascii

    actions (repeated action_count times) + bones (repeated bone_count times):
        not decoded by this script -- the animation/skeleton section is
        independent of the mesh section, so it's kept as an untouched raw
        "tail" blob and spliced back in verbatim on rebuild.

Coordinate/axis note: BMD is Z-up (three.js loaders rotate -90 deg around X
after loading). Blender's stock OBJ importer/exporter defaults to OBJ's
Y-up/-Z-forward convention and will silently re-axis your mesh. This script
does NOT touch axes -- just make sure you pick the SAME Forward/Up options
in Blender's Import and Export dialogs (e.g. both "-Z Forward, Y Up", or
both "Y Forward, Z Up") so the round trip doesn't bake in a rotation.

Usage:
    python bmd_editor.py info    --input Axe01.bmd
    python bmd_editor.py extract --input Axe01.bmd --output Axe01.obj
    python bmd_editor.py rebuild --meta Axe01.bmdmeta.json --obj Axe01_reduced.obj --output Axe01_new.bmd

Workflow:
    1. extract  -> Axe01.obj (+ Axe01.bmdmeta.json + Axe01.tail.bin)
    2. import Axe01.obj into Blender, decimate/edit, export back to .obj
       (triangulate faces on export -- this script only accepts triangles)
    3. rebuild  -> new .bmd, reusing the original skeleton/animation bytes
"""
import argparse
import json
import os
import struct

MAGIC = b"BMD"
TRI_STRIDE = 64


class Reader:
    def __init__(self, data):
        self.data = data
        self.off = 0

    def u8(self):
        v = self.data[self.off]
        self.off += 1
        return v

    def i16(self):
        v = struct.unpack_from("<h", self.data, self.off)[0]
        self.off += 2
        return v

    def u16(self):
        v = struct.unpack_from("<H", self.data, self.off)[0]
        self.off += 2
        return v

    def f32(self):
        v = struct.unpack_from("<f", self.data, self.off)[0]
        self.off += 4
        return v

    def raw(self, n):
        v = self.data[self.off:self.off + n]
        self.off += n
        return v

    def cstr(self, n):
        raw = self.raw(n)
        z = raw.find(b"\0")
        return raw[:z if z >= 0 else n].decode("latin-1")


def cstr_bytes(s, n):
    b = s.encode("latin-1")[:n]
    return b + b"\0" * (n - len(b))


# ---------------------------------------------------------------- parse ----

def parse_mesh(r):
    num_vertices = r.i16()
    num_normals = r.i16()
    num_tex_coords = r.i16()
    num_triangles = r.i16()
    texture_index = r.i16()

    vertices = []
    for _ in range(num_vertices):
        node = r.i16()
        r.i16()  # padding
        x, y, z = r.f32(), r.f32(), r.f32()
        vertices.append({"node": node, "x": x, "y": y, "z": z})

    normals = []
    for _ in range(num_normals):
        node = r.i16()
        r.i16()
        nx, ny, nz = r.f32(), r.f32(), r.f32()
        bind_vertex = r.i16()
        r.i16()
        normals.append({"node": node, "nx": nx, "ny": ny, "nz": nz, "bind_vertex": bind_vertex})

    tex_coords = []
    for _ in range(num_tex_coords):
        u, v = r.f32(), r.f32()
        tex_coords.append({"u": u, "v": v})

    triangles = []
    for _ in range(num_triangles):
        start = r.off
        polygon = r.data[start]
        vidx = [struct.unpack_from("<h", r.data, start + 2 + i * 2)[0] for i in range(4)]
        nidx = [struct.unpack_from("<h", r.data, start + 10 + i * 2)[0] for i in range(4)]
        tidx = [struct.unpack_from("<h", r.data, start + 18 + i * 2)[0] for i in range(4)]
        triangles.append({
            "polygon": polygon,
            "vertex_index": vidx,
            "normal_index": nidx,
            "tex_coord_index": tidx,
        })
        r.off = start + TRI_STRIDE

    texture_path = r.cstr(32)

    return {
        "texture_index": texture_index,
        "vertices": vertices,
        "normals": normals,
        "tex_coords": tex_coords,
        "triangles": triangles,
        "texture_path": texture_path,
    }


def parse_bmd(data):
    r = Reader(data)
    magic = r.raw(3)
    if magic != MAGIC:
        raise ValueError(f"Not a BMD file (magic={magic!r})")

    version = r.u8()
    if version in (12, 15):
        raise NotImplementedError(
            f"BMD version {version} is LEA-256/FileCryptor-encrypted; this "
            "script only supports the classic unencrypted layout (e.g. "
            "version 10, like Axe01.bmd)."
        )

    name = r.cstr(32)
    mesh_count = r.u16()
    bone_count = r.u16()
    action_count = r.u16()

    meshes = [parse_mesh(r) for _ in range(mesh_count)]
    tail = data[r.off:]

    return {
        "version": version,
        "name": name,
        "bone_count": bone_count,
        "action_count": action_count,
        "meshes": meshes,
        "tail": tail,
    }


# --------------------------------------------------------------- write -----

def write_mesh(mesh):
    out = bytearray()
    out += struct.pack(
        "<hhhhh",
        len(mesh["vertices"]), len(mesh["normals"]), len(mesh["tex_coords"]),
        len(mesh["triangles"]), mesh["texture_index"],
    )

    for v in mesh["vertices"]:
        out += struct.pack("<hh3f", v["node"], 0, v["x"], v["y"], v["z"])

    for n in mesh["normals"]:
        out += struct.pack("<hh3fhh", n["node"], 0, n["nx"], n["ny"], n["nz"], n["bind_vertex"], 0)

    for t in mesh["tex_coords"]:
        out += struct.pack("<2f", t["u"], t["v"])

    for tri in mesh["triangles"]:
        row = bytearray(TRI_STRIDE)
        row[0] = tri["polygon"]
        for i in range(4):
            struct.pack_into("<h", row, 2 + i * 2, tri["vertex_index"][i])
            struct.pack_into("<h", row, 10 + i * 2, tri["normal_index"][i])
            struct.pack_into("<h", row, 18 + i * 2, tri["tex_coord_index"][i])
        out += row

    out += cstr_bytes(mesh["texture_path"], 32)
    return bytes(out)


def write_bmd(version, name, bone_count, action_count, meshes, tail):
    out = bytearray()
    out += MAGIC
    out += struct.pack("<B", version)
    out += cstr_bytes(name, 32)
    out += struct.pack("<HHH", len(meshes), bone_count, action_count)
    for mesh in meshes:
        out += write_mesh(mesh)
    out += tail
    return bytes(out)


# ----------------------------------------------------------- OBJ export ----

def export_obj(mesh, obj_path, flip_v):
    with open(obj_path, "w") as f:
        f.write(f"# exported from BMD, texture={mesh['texture_path']}\n")
        for v in mesh["vertices"]:
            f.write(f"v {v['x']:.6f} {v['y']:.6f} {v['z']:.6f}\n")
        for t in mesh["tex_coords"]:
            vv = 1.0 - t["v"] if flip_v else t["v"]
            f.write(f"vt {t['u']:.6f} {vv:.6f}\n")
        for n in mesh["normals"]:
            f.write(f"vn {n['nx']:.6f} {n['ny']:.6f} {n['nz']:.6f}\n")

        for tri in mesh["triangles"]:
            vi, ni, ti = tri["vertex_index"], tri["normal_index"], tri["tex_coord_index"]
            # Renderer reads corners as (0,2,1) -- see extractGeometry() in
            # bmd-loader.ts -- so reproduce that order here for correct winding.
            corners = [(vi[0], ti[0], ni[0]), (vi[2], ti[2], ni[2]), (vi[1], ti[1], ni[1])]
            f.write("f " + " ".join(f"{v+1}/{t+1}/{n+1}" for v, t, n in corners) + "\n")
            if tri["polygon"] == 4:
                corners2 = [(vi[0], ti[0], ni[0]), (vi[2], ti[2], ni[2]), (vi[3], ti[3], ni[3])]
                f.write("f " + " ".join(f"{v+1}/{t+1}/{n+1}" for v, t, n in corners2) + "\n")


# ------------------------------------------------------------ OBJ import ---

def parse_obj(path):
    verts, uvs, normals, faces = [], [], [], []

    def fix(i, n):
        if i is None:
            return None
        return i - 1 if i > 0 else n + i

    with open(path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            tag = parts[0]
            if tag == "v":
                verts.append(tuple(float(x) for x in parts[1:4]))
            elif tag == "vt":
                uvs.append(tuple(float(x) for x in parts[1:3]))
            elif tag == "vn":
                normals.append(tuple(float(x) for x in parts[1:4]))
            elif tag == "f":
                corners = []
                for token in parts[1:]:
                    idx = token.split("/")
                    vi = int(idx[0])
                    ti = int(idx[1]) if len(idx) > 1 and idx[1] else None
                    ni = int(idx[2]) if len(idx) > 2 and idx[2] else None
                    corners.append((fix(vi, len(verts)), fix(ti, len(uvs)), fix(ni, len(normals))))
                if len(corners) != 3:
                    raise ValueError(
                        f"Face with {len(corners)} vertices found in {path}; only "
                        "triangles are supported. Enable 'Triangulate Faces' when "
                        "exporting from Blender."
                    )
                faces.append(corners)
    return verts, uvs, normals, faces


def nearest_node(pos, original_vertices):
    bx, by, bz = pos
    best_node, best_dist = 0, None
    for ox, oy, oz, node in original_vertices:
        d = (ox - bx) ** 2 + (oy - by) ** 2 + (oz - bz) ** 2
        if best_dist is None or d < best_dist:
            best_dist, best_node = d, node
    return best_node


def rebuild_mesh(obj_path, original_vertices, texture_index, texture_path, flip_v):
    verts, uvs, normals, faces = parse_obj(obj_path)

    new_vertices = [
        {"node": nearest_node(v, original_vertices), "x": v[0], "y": v[1], "z": v[2]}
        for v in verts
    ]
    new_tex_coords = [
        {"u": u, "v": (1.0 - v) if flip_v else v}
        for (u, v) in uvs
    ]

    new_normals = []
    normal_lookup = {}

    def normal_index_for(v_idx, vn_idx):
        key = (v_idx, vn_idx)
        if key in normal_lookup:
            return normal_lookup[key]
        nx, ny, nz = normals[vn_idx] if vn_idx is not None else (0.0, 0.0, 1.0)
        idx = len(new_normals)
        new_normals.append({
            "node": new_vertices[v_idx]["node"],
            "nx": nx, "ny": ny, "nz": nz,
            "bind_vertex": v_idx,
        })
        normal_lookup[key] = idx
        return idx

    triangles = []
    for (a_v, a_t, a_n), (b_v, b_t, b_n), (c_v, c_t, c_n) in faces:
        an = normal_index_for(a_v, a_n)
        bn = normal_index_for(b_v, b_n)
        cn = normal_index_for(c_v, c_n)
        # Inverse of the (0,2,1) re-winding applied in export_obj().
        triangles.append({
            "polygon": 3,
            "vertex_index": [a_v, c_v, b_v, a_v],
            "normal_index": [an, cn, bn, an],
            "tex_coord_index": [a_t, c_t, b_t, a_t],
        })

    return {
        "texture_index": texture_index,
        "vertices": new_vertices,
        "normals": new_normals,
        "tex_coords": new_tex_coords,
        "triangles": triangles,
        "texture_path": texture_path,
    }


# ------------------------------------------------------------- commands ----

def cmd_info(args):
    with open(args.input, "rb") as f:
        data = f.read()
    bmd = parse_bmd(data)
    print(f"version:      {bmd['version']}")
    print(f"name:         {bmd['name']!r}")
    print(f"bone_count:   {bmd['bone_count']}")
    print(f"action_count: {bmd['action_count']}")
    print(f"mesh_count:   {len(bmd['meshes'])}")
    for i, m in enumerate(bmd["meshes"]):
        print(f"  mesh {i}: vertices={len(m['vertices'])} normals={len(m['normals'])} "
              f"tex_coords={len(m['tex_coords'])} triangles={len(m['triangles'])} "
              f"texture={m['texture_path']!r}")


def cmd_extract(args):
    with open(args.input, "rb") as f:
        data = f.read()
    bmd = parse_bmd(data)

    base = os.path.splitext(args.output)[0]
    tail_path = base + ".tail.bin"
    meta_path = base + ".bmdmeta.json"
    flip_v = not args.no_flip_v

    with open(tail_path, "wb") as f:
        f.write(bmd["tail"])

    mesh_files = []
    if len(bmd["meshes"]) == 1:
        export_obj(bmd["meshes"][0], args.output, flip_v)
        mesh_files.append(os.path.basename(args.output))
    else:
        for i, mesh in enumerate(bmd["meshes"]):
            path = f"{base}_mesh{i}.obj"
            export_obj(mesh, path, flip_v)
            mesh_files.append(os.path.basename(path))

    meta = {
        "version": bmd["version"],
        "name": bmd["name"],
        "bone_count": bmd["bone_count"],
        "action_count": bmd["action_count"],
        "tail_file": os.path.basename(tail_path),
        "flip_v": flip_v,
        "meshes": [
            {
                "obj_file": mesh_files[i],
                "texture_index": mesh["texture_index"],
                "texture_path": mesh["texture_path"],
                "original_vertices": [[v["x"], v["y"], v["z"], v["node"]] for v in mesh["vertices"]],
            }
            for i, mesh in enumerate(bmd["meshes"])
        ],
    }
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=1)

    print(f"Wrote {len(mesh_files)} OBJ(s): {', '.join(mesh_files)}")
    print(f"Wrote sidecar metadata: {meta_path}")
    print(f"Wrote untouched bone/action tail: {tail_path}")
    print("Reminder: use the SAME Forward/Up axis settings in Blender's OBJ "
          "import and export dialogs so the round trip doesn't rotate the mesh.")


def cmd_rebuild(args):
    with open(args.meta) as f:
        meta = json.load(f)

    base_dir = os.path.dirname(os.path.abspath(args.meta))
    tail_path = os.path.join(base_dir, meta["tail_file"])
    flip_v = meta.get("flip_v", True)

    obj_overrides = {}
    for item in args.extra_obj or []:
        idx_str, path = item.split("=", 1)
        obj_overrides[int(idx_str)] = path

    meshes = []
    for i, m in enumerate(meta["meshes"]):
        if i == 0:
            obj_path = args.obj
        else:
            if i not in obj_overrides:
                raise ValueError(
                    f"Mesh {i} has no OBJ file; pass --extra-obj {i}=path/to/mesh{i}.obj"
                )
            obj_path = obj_overrides[i]
        meshes.append(rebuild_mesh(
            obj_path, m["original_vertices"], m["texture_index"], m["texture_path"], flip_v,
        ))

    with open(tail_path, "rb") as f:
        tail = f.read()

    data = write_bmd(meta["version"], meta["name"], meta["bone_count"], meta["action_count"], meshes, tail)
    with open(args.output, "wb") as f:
        f.write(data)
    print(f"Wrote {args.output} ({len(data)} bytes)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="command", required=True)

    p_info = sub.add_parser("info", help="print BMD header/mesh summary")
    p_info.add_argument("--input", required=True)
    p_info.set_defaults(func=cmd_info)

    p_extract = sub.add_parser("extract", help="BMD -> OBJ + sidecar metadata")
    p_extract.add_argument("--input", required=True)
    p_extract.add_argument("--output", required=True, help="path to the main .obj to write")
    p_extract.add_argument("--no-flip-v", action="store_true",
                            help="don't flip the V texture coordinate (default: flip)")
    p_extract.set_defaults(func=cmd_extract)

    p_rebuild = sub.add_parser("rebuild", help="edited OBJ + sidecar metadata -> BMD")
    p_rebuild.add_argument("--meta", required=True, help="the .bmdmeta.json written by extract")
    p_rebuild.add_argument("--obj", required=True, help="edited .obj for mesh 0")
    p_rebuild.add_argument("--extra-obj", action="append",
                            help="for multi-mesh models: INDEX=path/to/edited.obj, repeatable")
    p_rebuild.add_argument("--output", required=True)
    p_rebuild.set_defaults(func=cmd_rebuild)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()

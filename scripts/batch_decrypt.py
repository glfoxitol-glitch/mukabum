"""
Batch-decrypt every encrypted (version >= 12) MU Online .bmd file under one
or more directory trees, using the existing bmd_decrypt.py / bmd_editor.py
scripts (called as subprocesses, never imported), and write a JSON + text
report. Optionally decimate every mesh through headless Blender.

Never touches the source files -- everything is written under --output-dir.
A byte-for-byte copy of every encrypted source is also kept under
<output-dir>/backup/ unless --no-backup is passed.

Usage:
    # just decrypt + collect stats
    python batch_decrypt.py --item-dir "C:/data_extracted/Data/Item" \
                             --player-dir "C:/data_extracted/Data/Player" \
                             --output-dir "C:/data_extracted/Data_out"

    # also reduce polycount to 50% via Blender
    python batch_decrypt.py --item-dir "C:/data_extracted/Data/Item" \
                             --player-dir "C:/data_extracted/Data/Player" \
                             --output-dir "C:/data_extracted/Data_out" \
                             --decimate 0.5 \
                             --blender "C:/Program Files/Blender Foundation/blender-4.3.2-windows-x64/blender.exe"

    # smoke-test on a handful of files first
    python batch_decrypt.py --item-dir "C:/data_extracted/Data/Item" \
                             --player-dir "C:/data_extracted/Data/Player" \
                             --output-dir "C:/data_extracted/Data_out" --limit 10
"""
import argparse
import datetime
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
DECRYPT_PY = SCRIPT_DIR / "bmd_decrypt.py"
EDITOR_PY = SCRIPT_DIR / "bmd_editor.py"
BLENDER_HELPER = SCRIPT_DIR / "blender_decimate.py"

DEFAULT_ITEM_DIR = "C:/data_extracted/Data/Item"
DEFAULT_PLAYER_DIR = "C:/data_extracted/Data/Player"
DEFAULT_BLENDER = "C:/Program Files/Blender Foundation/blender-4.3.2-windows-x64/blender.exe"

MESH_LINE_RE = re.compile(
    r"mesh (\d+): vertices=(\d+) normals=(\d+) tex_coords=(\d+) triangles=(\d+) texture=(.+)$"
)
FIELD_RE = re.compile(r"^(version|name|bone_count|action_count|mesh_count):\s*(.+)$")


class StepError(RuntimeError):
    """A subprocess step (decrypt/info/extract/blender/rebuild) failed."""


def run(cmd, **kw):
    proc = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if proc.returncode != 0:
        raise StepError(
            f"command failed ({proc.returncode}): {' '.join(str(c) for c in cmd)}\n"
            f"--- stdout ---\n{proc.stdout}\n--- stderr ---\n{proc.stderr}"
        )
    return proc.stdout


def bmd_version(path: Path):
    with open(path, "rb") as f:
        head = f.read(4)
    if head[:3] != b"BMD" or len(head) < 4:
        return None
    return head[3]


def parse_info_output(stdout: str):
    info = {"meshes": []}
    for line in stdout.splitlines():
        line = line.strip()
        m = FIELD_RE.match(line)
        if m:
            key, val = m.groups()
            info[key] = val.strip("'\" ") if key == "name" else int(val)
            continue
        m = MESH_LINE_RE.search(line)
        if m:
            idx, verts, normals, tex_coords, tris, texture = m.groups()
            info["meshes"].append({
                "index": int(idx),
                "vertices": int(verts),
                "normals": int(normals),
                "tex_coords": int(tex_coords),
                "triangles": int(tris),
                "texture_path": texture.strip("'\" "),
            })
    return info


def decrypt_one(src: Path, decrypted_out: Path):
    decrypted_out.parent.mkdir(parents=True, exist_ok=True)
    run([sys.executable, str(DECRYPT_PY), "--input", str(src), "--output", str(decrypted_out)])


def info_one(bmd_path: Path):
    stdout = run([sys.executable, str(EDITOR_PY), "info", "--input", str(bmd_path)])
    return parse_info_output(stdout)


def decimate_one(decrypted_bmd: Path, final_out: Path, tmp_dir: Path, ratio: float, blender_exe: str):
    tmp_dir.mkdir(parents=True, exist_ok=True)
    stem = decrypted_bmd.stem
    obj_path = tmp_dir / f"{stem}.obj"
    meta_path = tmp_dir / f"{stem}.bmdmeta.json"
    reduced_obj_path = tmp_dir / f"{stem}_reduced.obj"

    try:
        run([sys.executable, str(EDITOR_PY), "extract", "--input", str(decrypted_bmd), "--output", str(obj_path)])

        run([
            blender_exe, "--background", "--python", str(BLENDER_HELPER), "--",
            "--input", str(obj_path), "--output", str(reduced_obj_path), "--ratio", str(ratio),
        ])

        final_out.parent.mkdir(parents=True, exist_ok=True)
        run([
            sys.executable, str(EDITOR_PY), "rebuild",
            "--meta", str(meta_path), "--obj", str(reduced_obj_path), "--output", str(final_out),
        ])
    finally:
        for p in (obj_path, meta_path, reduced_obj_path, tmp_dir / f"{stem}.tail.bin"):
            p.unlink(missing_ok=True)


def find_bmds(root: Path):
    if not root.exists():
        return []
    return sorted(root.rglob("*.bmd"))


def process_file(src: Path, category: str, rel_path: Path, args, index: int, total: int):
    print(f"{index}/{total} - {category}/{rel_path}")

    entry = {
        "category": category,
        "path": str(rel_path).replace("\\", "/"),
        "size_before": src.stat().st_size,
    }
    # category-prefixed so Item/ and Player/ trees never collide on output
    cat_rel_path = Path(category) / rel_path

    version = bmd_version(src)
    entry["version"] = version
    if version is None:
        entry["status"] = "error"
        entry["error"] = "not a BMD file (bad magic)"
        return entry
    if version < 12:
        entry["status"] = "skipped"
        entry["error"] = f"version {version} is already unencrypted, nothing to do"
        return entry

    if args.backup:
        backup_path = args.output_dir / "backup" / cat_rel_path
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        if not backup_path.exists():
            shutil.copy2(src, backup_path)

    entry["version_encrypted"] = version
    decrypted_path = args.output_dir / "decrypted" / cat_rel_path
    try:
        decrypt_one(src, decrypted_path)
        info = info_one(decrypted_path)
        info.pop("version", None)  # always 10 post-decrypt; keep version_encrypted instead
        entry.update(info)
        entry["size_after_decrypt"] = decrypted_path.stat().st_size
    except StepError as e:
        entry["status"] = "error"
        entry["error"] = str(e)
        return entry

    if args.decimate is not None:
        final_path = args.output_dir / "decimated" / cat_rel_path
        tmp_dir = args.output_dir / "_tmp"
        try:
            decimate_one(decrypted_path, final_path, tmp_dir, args.decimate, args.blender)
            entry["decimated"] = True
            entry["size_after_decimate"] = final_path.stat().st_size
            entry["bytes_saved"] = entry["size_before"] - entry["size_after_decimate"]
        except StepError as e:
            entry["decimated"] = False
            entry["status"] = "error"
            entry["error"] = f"decimate failed: {e}"
            return entry

    entry["status"] = "ok"
    return entry


def write_reports(report, json_path: Path, txt_path: Path):
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    ok = [i for i in report["items"] if i["status"] == "ok"]
    skipped = [i for i in report["items"] if i["status"] == "skipped"]
    errors = [i for i in report["items"] if i["status"] == "error"]

    lines = []
    lines.append("RELATORIO - batch_decrypt.py")
    lines.append(f"Gerado em: {report['generated_at']}")
    lines.append(f"Item dir:   {report['item_dir']}")
    lines.append(f"Player dir: {report['player_dir']}")
    lines.append(f"Decimate:   {report['decimate_ratio']}")
    lines.append("")
    lines.append(f"Total de arquivos .bmd encontrados: {report['total_found']}")
    lines.append(f"Processados com sucesso (v12/v15 descriptografados): {len(ok)}")
    lines.append(f"Ignorados (ja descriptografados / nao-BMD): {len(skipped)}")
    lines.append(f"Erros: {len(errors)}")

    if report["decimate_ratio"] is not None:
        total_before = sum(i["size_before"] for i in ok)
        total_after = sum(i.get("size_after_decimate", i["size_before"]) for i in ok)
        lines.append("")
        lines.append(f"Bytes antes:  {total_before:,}")
        lines.append(f"Bytes depois: {total_after:,}")
        lines.append(f"Bytes economizados: {total_before - total_after:,}")

    if errors:
        lines.append("")
        lines.append(f"--- {len(errors)} erro(s) ---")
        for i in errors:
            first_line = i["error"].splitlines()[0] if i.get("error") else "?"
            lines.append(f"  {i['category']}/{i['path']}: {first_line}")

    lines.append("")
    lines.append(f"--- Itens processados e suas texturas ({len(ok)}) ---")
    for i in ok:
        textures = ", ".join(m["texture_path"] for m in i.get("meshes", []) if m.get("texture_path")) or "(sem textura)"
        lines.append(f"  {i['category']}/{i['path']}  ->  {textures}")

    with open(txt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--item-dir", default=DEFAULT_ITEM_DIR)
    ap.add_argument("--player-dir", default=DEFAULT_PLAYER_DIR)
    ap.add_argument("--output-dir", default="./batch_output")
    ap.add_argument("--decimate", type=float, default=None,
                     help="ratio 0..1 to reduce polycount via Blender (e.g. 0.5). Omit to skip decimation.")
    ap.add_argument("--blender", default=DEFAULT_BLENDER, help="path to blender executable (only needed with --decimate)")
    ap.add_argument("--no-backup", dest="backup", action="store_false",
                     help="skip copying original encrypted files into <output-dir>/backup/")
    ap.add_argument("--limit", type=int, default=None, help="only process the first N files (for testing)")
    ap.add_argument("--report", default=None, help="path to write relatorio.json (default: <output-dir>/relatorio.json)")
    ap.add_argument("--report-txt", default=None, help="path to write relatorio.txt (default: <output-dir>/relatorio.txt)")
    args = ap.parse_args()

    if not DECRYPT_PY.exists() or not EDITOR_PY.exists():
        sys.exit(f"ERRO: bmd_decrypt.py / bmd_editor.py nao encontrados em {SCRIPT_DIR}")
    if args.decimate is not None and not BLENDER_HELPER.exists():
        sys.exit(f"ERRO: blender_decimate.py nao encontrado em {SCRIPT_DIR}")

    args.output_dir = Path(args.output_dir)
    args.output_dir.mkdir(parents=True, exist_ok=True)

    item_dir = Path(args.item_dir)
    player_dir = Path(args.player_dir)

    item_files = find_bmds(item_dir)
    player_files = find_bmds(player_dir)

    if not item_files and not item_dir.exists():
        print(f"AVISO: pasta Item nao encontrada: {item_dir}")
    if not player_files and not player_dir.exists():
        print(f"AVISO: pasta Player nao encontrada: {player_dir}")

    jobs = [("Item", item_dir, p) for p in item_files] + [("Player", player_dir, p) for p in player_files]
    if args.limit:
        jobs = jobs[:args.limit]

    total = len(jobs)
    if total == 0:
        sys.exit("Nenhum arquivo .bmd encontrado nas pastas informadas.")

    items = []
    for idx, (category, root, src) in enumerate(jobs, 1):
        rel_path = src.relative_to(root)
        items.append(process_file(src, category, rel_path, args, idx, total))

    report = {
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "item_dir": str(item_dir),
        "player_dir": str(player_dir),
        "output_dir": str(args.output_dir),
        "decimate_ratio": args.decimate,
        "total_found": total,
        "items": items,
    }

    json_path = Path(args.report) if args.report else args.output_dir / "relatorio.json"
    txt_path = Path(args.report_txt) if args.report_txt else args.output_dir / "relatorio.txt"
    write_reports(report, json_path, txt_path)

    ok = sum(1 for i in items if i["status"] == "ok")
    errors = sum(1 for i in items if i["status"] == "error")
    print(f"\nConcluido: {ok}/{total} ok, {errors} erro(s).")
    print(f"Relatorio: {json_path}")
    print(f"Relatorio: {txt_path}")


if __name__ == "__main__":
    main()

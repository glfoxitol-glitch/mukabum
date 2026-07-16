"""
Diagnose an .ozt/.ozj file's structure and, if it looks like an image,
dump candidate PNGs so you can visually confirm the correct header size / pixel layout.

Run this ON THE VPS where the file actually lives (needs Pillow: pip install pillow).

Usage:
    python ozt_diagnose.py --input "C:/takumi/mukabum/Client/Data/Item/DcMkPatronGoldwG.ozt"
"""
import argparse
import struct
import os

try:
    from PIL import Image
    HAVE_PIL = True
except ImportError:
    HAVE_PIL = False


def dump_header(data, n=64):
    print(f"File size: {len(data)} bytes")
    print(f"First {n} bytes (hex):")
    for i in range(0, n, 16):
        chunk = data[i:i + 16]
        hexpart = " ".join(f"{b:02x}" for b in chunk)
        print(f"  {i:04x}: {hexpart}")


def find_image_candidates(data):
    """Brute-force search: for header offsets 0..256, check if
    (filesize - offset) divides evenly into WIDTH*HEIGHT*BPP for
    common power-of-two texture sizes and bit depths."""
    size = len(data)
    dims = [32, 64, 128, 256, 512, 1024, 2048]
    bpps = [4, 3, 1]  # RGBA, RGB, 8-bit
    candidates = []
    for header in range(0, 257):
        remaining = size - header
        if remaining <= 0:
            continue
        for w in dims:
            for h in dims:
                for bpp in bpps:
                    if w * h * bpp == remaining:
                        candidates.append((header, w, h, bpp))
    return candidates


def try_render_tga_like(data, header_offset, w, h, bpp, out_prefix):
    """Try rendering raw pixel data assuming BGRA/BGR/gray order,
    both top-down and bottom-up (TGA is often stored bottom-up)."""
    if not HAVE_PIL:
        print("  (Pillow not installed, skipping render)")
        return

    pixel_data = data[header_offset:header_offset + w * h * bpp]

    mode_map = {4: "RGBA", 3: "RGB", 1: "L"}
    mode = mode_map[bpp]

    # Try both channel orders for color images (TGA stores BGR(A))
    orderings = ["as-is"]
    if bpp in (3, 4):
        orderings.append("bgr-swap")

    for order in orderings:
        buf = bytearray(pixel_data)
        if order == "bgr-swap":
            for i in range(0, len(buf) - bpp + 1, bpp):
                buf[i], buf[i + 2] = buf[i + 2], buf[i]

        try:
            img = Image.frombuffer(mode, (w, h), bytes(buf), "raw", mode, 0, 1)
        except Exception as e:
            print(f"  render failed ({order}): {e}")
            continue

        for flip_label, flipped in [("normal", img), ("vflip", img.transpose(Image.FLIP_TOP_BOTTOM))]:
            out_path = f"{out_prefix}_h{header_offset}_{w}x{h}_{bpp}bpp_{order}_{flip_label}.png"
            flipped.save(out_path)
            print(f"  wrote {out_path}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out-dir", default=".")
    args = ap.parse_args()

    with open(args.input, "rb") as f:
        data = f.read()

    dump_header(data)

    print("\nSearching for header-offset / dimension combos that exactly "
          "consume the rest of the file...")
    candidates = find_image_candidates(data)
    if not candidates:
        print("  No clean power-of-two RGBA/RGB/8bpp fit found. "
              "This may not be a simple raw/TGA-style image, or dimensions aren't power-of-two.")
    else:
        for header, w, h, bpp in candidates:
            print(f"  header={header:3d} bytes  ->  {w}x{h} @ {bpp} bytes/pixel  "
                  f"(={w*h*bpp} bytes of pixel data)")

    base = os.path.splitext(os.path.basename(args.input))[0]
    out_prefix = os.path.join(args.out_dir, base)

    if candidates:
        print("\nRendering PNG candidates for visual inspection "
              "(open them and see which one looks like a real texture)...")
        for header, w, h, bpp in candidates:
            try_render_tga_like(data, header, w, h, bpp, out_prefix)
    else:
        print("\nNo candidates to render. If you believe this is actually mesh data, "
              "let's inspect raw floats instead — rerun analysis with a mesh hypothesis.")


if __name__ == "__main__":
    main()

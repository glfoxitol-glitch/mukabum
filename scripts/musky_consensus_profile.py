"""
Per-position ciphertext consensus profiler for MuSky layer-2 analysis.

For every body position (0..N), counts how many distinct ciphertext byte
values appear across all 1294 layer-1-decoded "needs layer 2" samples, and
what fraction share the single most common value. Since layer 2 is a FIXED
keystream (see musky_layer2_keystream.py), identical plaintext at a position
across files implies identical ciphertext there too -- so a position's top-
value percentage is a direct read on how many sampled files share the same
plaintext at that position (NOT how confident the keystream byte is; a
100%-consensus position could still be un-crib-checked, and a low-consensus
position can still have a mathematically correct keystream byte, it's just
that most files' true plaintext differs there -- see position 21-29 below).

Usage:
    python musky_consensus_profile.py --input-dir /tmp/musky_analysis
"""
import argparse
import collections
import glob

LAYER1_KEY = bytes([0xDA, 0xE0, 0xB5, 0x1B])


def xor_repeat4(data: bytes) -> bytes:
    return bytes(b ^ LAYER1_KEY[i % 4] for i, b in enumerate(data))


def load_bodies(input_dir: str):
    bodies = []
    for path in sorted(glob.glob(f"{input_dir}/*.bmd")):
        with open(path, "rb") as f:
            data = f.read()
        if data[:3] == b"BMD":
            continue  # already plain (v10/v12), no layer 2 needed
        l1 = xor_repeat4(data)
        if l1[:3] != b"BMD":
            continue  # not the layer-1 scheme at all
        bodies.append((path, l1[4:]))
    return bodies


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input-dir", required=True)
    ap.add_argument("--max-pos", type=int, default=80)
    args = ap.parse_args()

    bodies = load_bodies(args.input_dir)
    print(f"layer-2 candidates: {len(bodies)}")

    for pos in range(args.max_pos):
        vals = [b[pos] for _, b in bodies if len(b) > pos]
        if not vals:
            continue
        cnt = collections.Counter(vals)
        top_val, top_n = cnt.most_common(1)[0]
        pct = 100.0 * top_n / len(vals)
        print(f"pos {pos:3d}: n={len(vals):5d} distinct={len(cnt):4d} "
              f"top=0x{top_val:02x} top_pct={pct:5.1f}%")


if __name__ == "__main__":
    main()

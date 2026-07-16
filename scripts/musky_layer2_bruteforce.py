"""
Attempt to fully decrypt MuSky's 2-layer-XOR .bmd files.

Layer 1 (confirmed, scripts/bmd_decrypt.py's MuSky notes): repeating 4-byte XOR
key DA E0 B5 1B applied over the WHOLE file. This alone turns the first 4
bytes of every affected sample into the plaintext magic "BMD\n" (version 10).

Layer 2 (hypothesis under test here): the remaining body (offset 4+, after
layer 1 is undone) is additionally XORed with a keystream equal to the
in-game SMD resource path for that model (e.g. "Data2\\Player\\Armor\\
male_upper_102.smd"), repeated/cycled across the rest of the file. This
script guesses that path from the .bmd filename using the naming patterns
supplied by the user, XORs it in as a repeating key, and checks whether the
result decodes to a structurally sane v10 BMD (small mesh/bone/action counts,
printable name field).

Usage:
    python musky_layer2_bruteforce.py --input-dir /tmp/musky_analysis \
        --output-dir /tmp/musky_decrypted
"""
import argparse
import glob
import os
import re
import struct

LAYER1_KEY = bytes([0xDA, 0xE0, 0xB5, 0x1B])


def xor_repeat4(data: bytes) -> bytes:
    return bytes(b ^ LAYER1_KEY[i % 4] for i, b in enumerate(data))


def xor_cycle(data: bytes, key: bytes) -> bytes:
    n = len(key)
    return bytes(b ^ key[i % n] for i, b in enumerate(data))


# --------------------------------------------------------------- candidates
# One entry per naming pattern the user identified. Each returns a list of
# candidate "Data2\..." SMD path strings (without null terminator) for a
# given (prefix, number) match on the .bmd basename. Multiple candidates are
# tried per file where the pattern table was ambiguous.

def _armor_special(kind_dir, n):
    special = {
        18: "DarkP_Armor", 19: "Soul_Armor", 20: "Muz_Armor", 21: "Ma_Armor",
    }
    return special.get(n)


PATTERNS = []


def pattern(regex):
    def deco(fn):
        PATTERNS.append((re.compile(regex, re.IGNORECASE), fn))
        return fn
    return deco


@pattern(r"^Sword(\d+)$")
def _sword(n):
    return [rf"Data2\Item\Sword\Sword{n+1}.smd"]


@pattern(r"^Axe(\d+)$")
def _axe(n):
    return [rf"Data2\Item\Axe\axe{n+1}.smd"]


@pattern(r"^Bow(\d+)$")
def _bow(n):
    return [rf"Data2\Item\Bow\bow{n}.smd"]


@pattern(r"^Crossbow(\d+)$")
def _crossbow(n):
    return [rf"Data2\Item\Bow\bow{n}.smd"]


@pattern(r"^Staff(\d+)$")
def _staff(n):
    return [rf"Data2\Item\Staff\wand{n+1}.smd"]


@pattern(r"^Shield(\d+)$")
def _shield(n):
    return [rf"Data2\Item\Shield\Shield{n}.smd"]


@pattern(r"^Spear(\d+)$")
def _spear(n):
    if 1 <= n <= 5:
        return [rf"Data2\Item\Spear\Spear{n}.smd"]
    return [rf"Data2\Item\Spear\Polearms{n-4}.smd"]


@pattern(r"^Mace(\d+)$")
def _mace(n):
    if n in (1, 2):
        return [rf"Data2\Item\Mace\Mace{n+1}.smd"]
    if n == 3:
        return [r"Data2\Item\Mace\flail02.smd"]
    if n == 4:
        return [r"Data2\Item\Mace\Maul03.smd"]
    return [rf"Data2\Item\Mace\Mace{n+1}.smd"]


@pattern(r"^Ring(\d+)$")
def _ring(n):
    return [rf"Data2\Item\Ring\Ring{n}.smd"]


@pattern(r"^Jewel(\d*)$")
def _jewel(n):
    return [r"Data2\Item\Jewel\jewel01.smd"]


@pattern(r"^(?:Book|Scroll)(\d*)$")
def _book(n):
    return [r"Data2\Item\Book\Magic_book01.smd"]


@pattern(r"^Potion(\d+)$")
def _potion(n):
    names = {1: "Apple", 2: "Red_01", 3: "Red_02", 4: "Red_03",
             5: "Blue_01", 6: "Blue_02", 7: "Blue_03"}
    name = names.get(n)
    return [rf"Data2\Item\Potion\{name}.smd"] if name else []


@pattern(r"^(?:Antidote|Gem)(\d*)$")
def _gem(n):
    return [r"Data2\Item\Gem\pearl01.smd"]


@pattern(r"^Wing(\d+)$")
def _wing(n):
    names = {1: "elfin_wing", 2: "angel", 3: "devil", 4: "elfin_wing2"}
    cands = []
    name = names.get(n)
    if name:
        cands.append(rf"Data2\Item\Wing\{name}.smd")
        cands.append(rf"Data2\Player\Wing\{name}.smd")
    return cands


@pattern(r"^Helper(\d+)$")
def _helper(n):
    names = {1: "fairy", 2: "satan"}
    name = names.get(n)
    return [rf"Data2\Player\Helper\{name}.smd"] if name else []


@pattern(r"^ArmorMale(\d+)$")
def _armor_male(n):
    special = _armor_special("Armor", n)
    if special:
        return [rf"Data2\Player\Armor\{special}.smd"]
    return [rf"Data2\Player\Armor\male_upper_{n}.smd"]


@pattern(r"^BootMale(\d+)$")
def _boot_male(n):
    return [rf"Data2\Player\Boot\male_boots_{n}.smd"]


@pattern(r"^HelmMale(\d+)$")
def _helm_male(n):
    return [rf"Data2\Player\Helm\helm_{n}.smd"]


@pattern(r"^GloveMale(\d+)$")
def _glove_male(n):
    return [rf"Data2\Player\Glove\male_gloves_{n // 10}.smd"]


@pattern(r"^PantMale(\d+)$")
def _pant_male(n):
    return [rf"Data2\Player\Pant\male_lower_{n}.smd"]


@pattern(r"^Horse")
def _horse(n):
    return [r"Data2\Player\Horse\horse01.smd"]


def generate_candidates(basename: str):
    """basename without the .bmd extension. Returns a list of candidate SMD
    path strings (as they'd appear in the name field, backslashes and all)."""
    for regex, fn in PATTERNS:
        m = regex.match(basename)
        if m:
            n = int(m.group(1)) if m.groups() and m.group(1) else 0
            try:
                cands = fn(n)
            except Exception:
                cands = []
            return cands
    return []


def looks_sane(dec: bytes) -> bool:
    """Structural sanity check on a candidate fully-decrypted v10 body
    (dec = everything after the "BMD"+version header, i.e. name field
    onward): printable name field, and small mesh/bone/action counts."""
    name = dec[:32]
    z = name.find(b"\0")
    text = name[:z if z >= 0 else 32]
    if not text or not all(32 <= c < 127 for c in text):
        return False
    if len(dec) < 38:
        return False
    mesh_count, bone_count, action_count = struct.unpack_from("<HHH", dec, 32)
    return 0 < mesh_count < 256 and 0 <= bone_count < 256 and 0 <= action_count < 256


def try_decrypt(body: bytes, basename: str):
    """body = file bytes from offset 4 onward, after layer-1 XOR is undone.
    Returns (decrypted_body, candidate_path) on success, else (None, None)."""
    for cand in generate_candidates(basename):
        key = cand.encode("ascii") + b"\0"
        dec = xor_cycle(body, key)
        if looks_sane(dec):
            return dec, cand
    return None, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input-dir", required=True)
    ap.add_argument("--output-dir", required=True)
    args = ap.parse_args()

    os.makedirs(args.output_dir, exist_ok=True)

    total = 0
    already_plain = 0
    skipped_no_pattern = 0
    attempted = 0
    solved = 0
    solved_files = []

    for path in sorted(glob.glob(os.path.join(args.input_dir, "*.bmd"))):
        total += 1
        basename = os.path.splitext(os.path.basename(path))[0]
        with open(path, "rb") as f:
            data = f.read()

        if data[:3] == b"BMD":
            already_plain += 1
            continue

        l1 = xor_repeat4(data)
        if l1[:3] != b"BMD":
            continue  # not the layer-1 scheme at all
        body = l1[4:]

        if not generate_candidates(basename):
            skipped_no_pattern += 1
            continue

        attempted += 1
        dec, cand = try_decrypt(body, basename)
        if dec is not None:
            solved += 1
            solved_files.append((basename, cand))
            out = b"BMD" + bytes([10]) + dec
            with open(os.path.join(args.output_dir, basename + ".bmd"), "wb") as f:
                f.write(out)

    print(f"Total .bmd files scanned:        {total}")
    print(f"Already plain (v10/v12, ignored): {already_plain}")
    print(f"Layer-1-encrypted, no name pattern matched: {skipped_no_pattern}")
    print(f"Layer-1-encrypted, pattern matched, attempted layer-2 brute force: {attempted}")
    print(f"Successfully decrypted (structurally sane): {solved}")
    for basename, cand in solved_files[:20]:
        print(f"  OK  {basename}.bmd  <-  {cand}")


if __name__ == "__main__":
    main()

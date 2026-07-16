"""
Decrypt MU Online Season 6+ encrypted .bmd files (version 12 "FileCryptor"
and version 15 "LEA-256/FileCryptor") into plain version-10 .bmd files that
bmd_editor.py can read directly.

Algorithms ported 1-to-1 from the reverse-engineered TypeScript reference at
https://github.com/xulek/muonline-bmd-viewer (src/crypto/file-cryptor.ts,
src/crypto/lea256.ts, src/bmd-loader.ts) -- the same project bmd_editor.py's
unencrypted-format parser was cross-checked against.

Encrypted header layout (version 12 or 15):
    magic   3s   "BMD"
    version u8   12 or 15
    size    i32  length in bytes of the encrypted blob that follows
    enc     size bytes, starting at file offset 8
            version 12 -> decrypt with decrypt_file_cryptor()
            version 15 -> decrypt with LEA-256 ECB (fixed client key)

The decrypted blob picks up exactly where a normal (version 10) BMD's body
starts -- i.e. right at the `name` field, with no repeated magic/version
inside. So a v10-compatible file is just:

    b"BMD" + bytes([10]) + decrypted_blob

Usage:
    python bmd_decrypt.py --input sword156.bmd --output sword156_v10.bmd
"""
import argparse
import struct

MAGIC = b"BMD"
MASK = 0xFFFFFFFF


# --------------------------------------------------- version 12: FileCryptor
MAP_XOR_KEY = bytes([
    0xD1, 0x73, 0x52, 0xF6, 0xD2, 0x9A, 0xCB, 0x27,
    0x3E, 0xAF, 0x59, 0x31, 0x37, 0xB3, 0xE7, 0xA2,
])


def decrypt_file_cryptor(src: bytes) -> bytes:
    dst = bytearray(len(src))
    map_key = 0x5E
    for i, b in enumerate(src):
        dst[i] = ((b ^ MAP_XOR_KEY[i & 15]) - map_key) & 0xFF
        map_key = (b + 0x3D) & 0xFF
    return bytes(dst)


# --------------------------------------------------------- version 15: LEA-256
KEY_DELTA = [
    0xc3efe9db, 0x44626b02, 0x79e27c8a, 0x78df30ec,
    0x715ea49e, 0xc785da0a, 0xe04ef22a, 0xe5c40957,
]

LEA_KEY = bytes([
    0xcc, 0x50, 0x45, 0x13, 0xc2, 0xa6, 0x57, 0x4e,
    0xd6, 0x9a, 0x45, 0x89, 0xbf, 0x2f, 0xbc, 0xd9,
    0x39, 0xb3, 0xb3, 0xbd, 0x50, 0xbd, 0xcc, 0xb6,
    0x85, 0x46, 0xd1, 0xd6, 0x16, 0x54, 0xe0, 0x87,
])


def rol(x, n):
    n &= 31
    x &= MASK
    return x if n == 0 else ((x << n) | (x >> (32 - n))) & MASK


def ror(x, n):
    n &= 31
    x &= MASK
    return x if n == 0 else ((x >> n) | (x << (32 - n))) & MASK


def key_schedule_256(key_words):
    rk = [0] * 192
    T = list(key_words)
    for i in range(32):
        d = KEY_DELTA[i & 7]
        s = (i * 6) & 7
        T[(s + 0) & 7] = rol((T[(s + 0) & 7] + rol(d, i)) & MASK, 1)
        T[(s + 1) & 7] = rol((T[(s + 1) & 7] + rol(d, i + 1)) & MASK, 3)
        T[(s + 2) & 7] = rol((T[(s + 2) & 7] + rol(d, i + 2)) & MASK, 6)
        T[(s + 3) & 7] = rol((T[(s + 3) & 7] + rol(d, i + 3)) & MASK, 11)
        T[(s + 4) & 7] = rol((T[(s + 4) & 7] + rol(d, i + 4)) & MASK, 13)
        T[(s + 5) & 7] = rol((T[(s + 5) & 7] + rol(d, i + 5)) & MASK, 17)
        rk[i * 6:i * 6 + 6] = [T[(s + j) & 7] for j in range(6)]
    return rk


def create_lea256_ecb_decrypt(key: bytes):
    if len(key) != 32:
        raise ValueError("LEA-256 key must be 32 bytes")
    key_words = [
        key[i * 4] | (key[i * 4 + 1] << 8) | (key[i * 4 + 2] << 16) | (key[i * 4 + 3] << 24)
        for i in range(8)
    ]
    rk = key_schedule_256(key_words)

    def decrypt_ecb(cipher: bytes) -> bytes:
        if len(cipher) % 16 != 0:
            raise ValueError("LEA-ECB: data length must be a multiple of 16 bytes")
        out = bytearray(cipher)
        for off in range(0, len(out), 16):
            state = list(struct.unpack_from("<4I", out, off))
            for r in range(32):
                rk6 = rk[(31 - r) * 6:(32 - r) * 6]
                t0 = state[3]
                t1 = ((ror(state[0], 9) - (t0 ^ rk6[0])) & MASK) ^ rk6[1]
                t1 &= MASK
                t2 = ((rol(state[1], 5) - (t1 ^ rk6[2])) & MASK) ^ rk6[3]
                t2 &= MASK
                t3 = ((rol(state[2], 3) - (t2 ^ rk6[4])) & MASK) ^ rk6[5]
                t3 &= MASK
                state = [t0, t1, t2, t3]
            struct.pack_into("<4I", out, off, *state)
        return bytes(out)

    return decrypt_ecb


decrypt_lea = create_lea256_ecb_decrypt(LEA_KEY)


# ------------------------------------------------------------------- driver
class UnsupportedVersion(NotImplementedError):
    def __init__(self, version):
        self.version = version
        super().__init__(f"Unhandled BMD version {version}")


# ------------------------------------------------- versions 51/53: header key
# CONFIRMED (not a guess) via known-plaintext against two full, non-truncated
# real MuRoyals samples: ConquerorWing.bmd (magic bytes eb 8c 85 9a) and
# mace152.bmd (magic bytes eb 8c 85 9c). Assuming the plaintext header is
# "BMD" + version, as in every other known version, XOR-ing each sample's
# first 4 ciphertext bytes against its expected plaintext independently
# yields the SAME repeating 3-byte key both times (a9 c1 c1 a9 -> key repeats
# every 3 bytes), which is strong confirmation this is a real, correct key
# for the header rather than a coincidental match on one sample:
#   ConquerorWing: eb^42=a9  8c^4d=c1  85^44=c1  9a^33=a9  (version 0x33=51)
#   mace152:       eb^42=a9  8c^4d=c1  85^44=c1  9c^35=a9  (version 0x35=53)
# This ONLY decodes the 4-byte header (magic + version). Applying the same
# key/repeating-XOR to the rest of the file (now tested against the FULL
# ~270KB/~81KB files, not just short samples) produces high-entropy garbage
# from byte 4 onward -- the body uses a different, still-unidentified cipher.
# See the version-51/53/203 note below for why that body cipher could not be
# recovered from Main.exe.
HEADER_XOR_KEY_51_53 = bytes([0xA9, 0xC1, 0xC1])


def _xor_repeat(data: bytes, key: bytes) -> bytes:
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))


def detect_bmd_header(data: bytes):
    """Return (version, header_is_plaintext) or (None, None) if this isn't a
    recognized BMD container at all (neither a plain "BMD" magic nor the
    known 51/53 XOR-obscured one)."""
    if data[:3] == MAGIC:
        return data[3], True
    if len(data) >= 4:
        probe = _xor_repeat(data[:4], HEADER_XOR_KEY_51_53)
        if probe[:3] == MAGIC:
            return probe[3], False
    return None, None


def decrypt_bmd(data: bytes) -> bytes:
    version, header_plain = detect_bmd_header(data)
    if version is None:
        raise ValueError(f"Not a recognized BMD file (magic={data[:4]!r})")

    if version == 10:
        return data  # already plain

    if version not in (12, 15):
        raise UnsupportedVersion(version)

    size = struct.unpack_from("<i", data, 4)[0]
    enc = data[8:8 + size]
    dec = decrypt_file_cryptor(enc) if version == 12 else decrypt_lea(enc)
    trailer = data[8 + size:]  # normally empty

    return MAGIC + bytes([10]) + dec + trailer


# --------------------------------------------------------- unknown versions
# Versions 51, 53 and 203 have been observed in the wild but are NOT part of
# the public reference this file was ported from (xulek/muonline-bmd-viewer
# only implements 12 and 15, and a web search for these version numbers turns
# up nothing) -- they are very likely third-party "protector" tools used by
# some private server, each with its own unrelated, undocumented cipher.
#
# Main.exe was obtained and inspected (2026-07-11) specifically to resolve
# this. Result: Main.exe is protected with VMProtect (confirmed via the
# embedded "VMProtect Software CA" / "VMProtect Client ..." certificate
# strings, the presence of .vmp0/.vmp1 sections, and the .vmp1 section's
# measured entropy of 7.995 bits/byte over 3.4MB -- statistically
# indistinguishable from random data, i.e. virtualized+encrypted VM bytecode,
# not real x86). The original .text/.rdata/.data sections carry ZERO bytes of
# raw file content (VMProtect strips them and reconstructs everything from
# the VM at runtime). This is a hard dead end for static analysis: there is
# no key, S-box, or decrypt function sitting in the file as recoverable
# bytes/instructions -- that's precisely what VMProtect exists to prevent.
# `strings`/objdump on this file cannot recover the body cipher. Any earlier
# main_*.bin snippets pulled from this file should NOT be trusted as key
# material -- they have no confirmed provenance and, if pulled from the
# .vmp1 region, are statistical noise, not data.
#
# What IS established from the files themselves (not Main.exe):
#   - v51/v53 XOR-obscure even their own "BMD"+version header with a
#     confirmed repeating 3-byte key -- see HEADER_XOR_KEY_51_53 above.
#   - A fourth, still-uncategorized container was found in the samples:
#     Wing04/Wing05/Wing42.bmd (and others) all start with the literal
#     12-byte run `08 0d 0f 01 04 07 05 07 4b 4c 46 09`, identical across
#     different models. It does NOT XOR-decode to "BMD"+version under
#     HEADER_XOR_KEY_51_53 or any other key tried, so it isn't yet linked to
#     a version number at all -- detect_bmd_header() returns (None, None)
#     for these and callers should report them as "unrecognized container",
#     not silently misparse them as a known version.
#
# What IS established (from diffing two real v203 samples, Bow100 and
# sword156, byte-for-byte -- see compare_samples()/--compare below):
#   - The cipher is NOT chained on its own ciphertext the way v12's
#     FileCryptor is. Two different files' ciphertexts share several long
#     exact-match runs (16+ bytes) *after* an earlier byte-level divergence.
#     A chain-on-ciphertext construction (mapKey derived from the previous
#     output byte, as FileCryptor does) would avalanche irrecoverably after
#     the first differing byte -- the odds of 16 straight bytes coincidentally
#     re-matching afterward are ~1/256^16. So whatever this is, each output
#     byte depends only on its position (and a fixed, version-specific key/
#     keystream) and the corresponding plaintext byte, not on prior state.
#     That rules out re-trying FileCryptor-shaped (chained) constructions
#     with different keys, which is what every attempt below still does.
#   - Beyond that first ~30 bytes, both samples' ciphertext is high-entropy
#     and shares no further structure detectable from 1024-byte truncated
#     samples of just two files.
#
# UPDATE (2026-07-11, full-size samples): the same resync test was rerun with
# real, non-truncated files -- 9 v51/53 samples (wingluck/magic/monster/
# pumpkin/quest/up/stopdonate/mace152/ConquerorWing.bmd) and 11 samples of the
# uncategorized `08 0d 0f 01 04 07 05 07 4b 4c 46 09` container -- using
# pairwise full-length comparison (not just vs. one reference file). Result:
#   - EVERY version (51/53, 203, and the 08-0d-0f container) shows the same
#     pattern: long exact-match runs (up to 44 bytes) recurring throughout the
#     ENTIRE file length between arbitrary file pairs, well past the header.
#     This confirms position-keyed/non-chained behavior generalizes to all
#     three unsolved formats, not just the original 2-sample v203 case.
#   - For v51/53 specifically, 4 of 6 "wing"-named files (wingluck, monster,
#     quest, up) share an identical 23-byte ciphertext run at body offset
#     3..25 (absolute file offset 7..29, i.e. right after the 4-byte magic+
#     version header -- v51/53 has NO separate 4-byte size field the way
#     v12/15 do; body starts immediately at absolute offset 4). This implies
#     23 bytes of IDENTICAL plaintext across 4 otherwise-different models --
#     plausible given the real (unencrypted, v10) primeiro_lote_* samples show
#     the "name" field is frequently a generic 3DS Max/artist desktop path
#     (e.g. amulet_dimension_wings.bmd and amulet_emperor_cape.bmd both embed
#     the literal SAME "C:\Users\Emershow\Desktop\amulet..." prefix despite
#     being different items) rather than anything derived from the item name.
#     BUT this only proves relative equality, not the actual byte values --
#     with no confirmed plaintext anchor, it can't be turned into real key
#     bytes.
#   - Tried and FAILED to find a zero-plaintext crib at the expected
#     mesh_count/bone_count/action_count u16 fields (body offset 32/34/36,
#     assuming the v10 struct layout applies unchanged and counts are always
#     <256 so the high byte would be 0x00 -> ciphertext = keystream directly):
#     all 9 v51/53 samples have a DIFFERENT byte at each of those 3 positions,
#     so either the encrypted container's struct layout differs from v10's,
#     or the assumption doesn't hold. Don't retry this exact crib without
#     first confirming the struct layout some other way.
#
# To actually recover the key/keystream, the next attempt needs one of:
#   (a) the actual protector tool or game client binary that reads these
#       files, for static/dynamic analysis -- this is the fastest path if
#       available, since it turns "guess a cipher" into "read the code". Both
#       mu_royals_main.exe and mu_sky_main.exe are VMProtect-virtualized (see
#       above) so this means dynamic analysis (debugger attached to the
#       *running* client on the user's own Windows machine, or a memory-scan
#       tool like Cheat Engine once a model is loaded in-game) -- there is no
#       Windows execution/emulation environment available in this Linux
#       sandbox (no wine/x64dbg/etc.), so this step cannot be done here;
#   (b) a real known-plaintext pair: the SAME specific model (e.g. the exact
#       file behind wingluck.bmd) available in both this encrypted form and
#       an already-decrypted v10 form, so the actual plaintext bytes (not
#       just "these two files agree") can be recovered. The primeiro_lote_*
#       v10 samples and the wing*.bmd v51/53 samples are NOT the same
#       underlying models, so they can't be paired this way;
#   (c) several FULL (non-truncated) files of the same version -- already
#       tried in (b) above for the name-field region without success; worth
#       retrying against other fixed-format fields if the true struct layout
#       for this container is ever pinned down independently.
# Every transform tried below (plain repeating XOR, and the same rolling
# FileCryptor construction used for v12 with a shorter key, in every byte
# order, applied once or twice) was checked against real 203 samples and
# produced no printable output, so none of this is asserted to be correct --
# it only exists to speed up the next attempt and to avoid silently emitting
# garbage as if it were a valid v10 file.
_HINT_KEYS = {
    51: bytes([0xa9, 0xc1, 0xc1]),
    53: bytes([0xa9, 0xc1, 0xc1]),
    203: bytes([0xda, 0xe0, 0xb5]),
}


def _printable_score(b: bytes) -> float:
    if not b:
        return 0.0
    return sum(1 for c in b if 32 <= c < 127) / len(b)


def _rolling_xor_decrypt(src: bytes, key: bytes, sub: int, add: int) -> bytes:
    dst = bytearray(len(src))
    map_key = sub
    klen = len(key)
    for i, b in enumerate(src):
        dst[i] = ((b ^ key[i % klen]) - map_key) & 0xFF
        map_key = (b + add) & 0xFF
    return bytes(dst)


def diagnose_unknown_version(data: bytes, version: int, sample_len: int = 64) -> None:
    """Best-effort cryptanalysis report for a BMD version this script cannot
    decrypt yet. Prints candidate decodings so a human can eyeball whether
    any of them look like a real path/name -- does NOT write an output file."""
    print(f"Version {version} is not a known/solved BMD encryption scheme.")
    print("Trying candidate transforms on the first "
          f"{sample_len} bytes after the version byte (offset 4)...\n")

    body = data[4:4 + sample_len]
    candidates = []

    hint_key = _HINT_KEYS.get(version)
    key_variants = {"map_xor_key(v12, 16B)": MAP_XOR_KEY}
    if hint_key:
        key_variants[f"hint_key({hint_key.hex()})"] = hint_key
        for order in (hint_key[::-1], bytes([hint_key[1], hint_key[0], hint_key[2]])):
            if order not in key_variants.values():
                key_variants[f"hint_key_reordered({order.hex()})"] = order

    for label, key in key_variants.items():
        for sub, add in ((0x5E, 0x3D), (0x3D, 0x5E), (0, 0x3D), (0x5E, 0)):
            dec = _rolling_xor_decrypt(body, key, sub, add)
            candidates.append((_printable_score(dec), f"rolling {label} sub={sub:#x} add={add:#x}", dec))
        plain = bytes(b ^ key[i % len(key)] for i, b in enumerate(body))
        candidates.append((_printable_score(plain), f"plain-xor {label}", plain))

    candidates.sort(key=lambda c: -c[0])
    print("Top candidates by printable-ASCII ratio (none are confirmed correct):")
    for score, label, dec in candidates[:5]:
        print(f"  {score:.0%}  {label}")
        print(f"    {dec[:48]!r}")

    print(
        "\nNone of this is a working decryptor for this version. To make progress "
        "you need either (a) full, non-truncated sample files (a stream-cipher "
        "keystream needs real length to find its period / verify a key), or "
        "(b) a known-plaintext crib -- e.g. the same model available in both this "
        f"version and an already-decrypted version -- or (c) the client/tool that "
        "produced these files, to extract the real key statically."
    )


def compare_samples(paths, max_len=None) -> None:
    """Diff 2+ same-version encrypted files byte-by-byte and print the runs
    where they agree/disagree. For a non-chained, position-keyed cipher
    (confirmed to be the case for v203 -- see the comment above _HINT_KEYS)
    an exact-match run at position i across files means their plaintext also
    agreed at i; a mismatch run means it didn't. Long match runs right after
    a mismatch are strong evidence there's no chaining. This is the tool
    that was used to reach that conclusion for v203; rerun it on whatever
    new samples turn up next."""
    datas = []
    for p in paths:
        with open(p, "rb") as f:
            datas.append(f.read())

    versions = {d[3] if d[:3] == MAGIC else None for d in datas}
    if len(versions) != 1:
        print(f"WARNING: samples have different version bytes: {versions} -- "
              "comparison across different ciphers is meaningless.")

    n = min(len(d) for d in datas)
    if max_len:
        n = min(n, max_len)
    print(f"Comparing {len(datas)} samples over the first {n} bytes "
          f"(shortest input length{', capped by --max-len' if max_len else ''}).\n")

    i = 0
    runs = []
    while i < n:
        j = i
        match = all(d[j] == datas[0][j] for d in datas)
        while j < n and (all(d[j] == datas[0][j] for d in datas)) == match:
            j += 1
        runs.append((i, j - i, match))
        i = j

    for start, length, match in runs:
        tag = "MATCH" if match else "diff "
        print(f"  offset {start:6d}  len {length:6d}  {tag}")

    match_bytes = sum(length for _, length, match in runs if match)
    print(f"\n{match_bytes}/{n} bytes ({match_bytes / n:.0%}) match across all samples "
          "at the same offset.")
    long_recoveries = [r for r in runs if r[2] and r[1] >= 8]
    if any(r[0] > 0 for r in runs if not r[2]) and long_recoveries:
        print("Long match run(s) recur after an earlier mismatch -> consistent with a "
              "non-chained, position-keyed cipher (chained/ciphertext-feedback "
              "constructions would not resynchronize like this).")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--input", required=False, help="a .bmd file of any version; version is auto-detected")
    ap.add_argument("--output", help="path to write the decrypted, v10-compatible .bmd")
    ap.add_argument("--compare", nargs="+", metavar="FILE",
                     help="diagnostic mode: byte-diff 2+ same-version encrypted samples "
                          "instead of decrypting (see compare_samples())")
    ap.add_argument("--max-len", type=int, default=None, help="cap --compare to the first N bytes")
    args = ap.parse_args()

    if args.compare:
        if len(args.compare) < 2:
            raise SystemExit("--compare needs at least 2 files")
        compare_samples(args.compare, args.max_len)
        return

    if not args.input:
        raise SystemExit("--input is required (unless using --compare)")

    with open(args.input, "rb") as f:
        data = f.read()

    version, header_plain = detect_bmd_header(data)
    if version is None:
        print(f"Input does not match any known BMD header (first 4 bytes={data[:4]!r}).")
        print("Not the plain \"BMD\" magic, and doesn't XOR-decode to it under "
              "HEADER_XOR_KEY_51_53 either -- this is an uncategorized container "
              "(see the 'unknown versions' note near HEADER_XOR_KEY_51_53).")
        raise SystemExit(1)
    print(f"Input version: {version}"
          f"{'' if header_plain else ' (header was XOR-obscured, decoded via HEADER_XOR_KEY_51_53)'}")

    try:
        out = decrypt_bmd(data)
    except UnsupportedVersion as e:
        diagnose_unknown_version(data, e.version)
        raise SystemExit(1)

    if not args.output:
        raise SystemExit("--output is required to write a decrypted file")

    with open(args.output, "wb") as f:
        f.write(out)
    print(f"Wrote {args.output} ({len(out)} bytes)")

    # Sanity check: print the name field bmd_editor.py would parse (offset
    # 4..36) so you can eyeball whether it looks like a real path/string.
    name_raw = out[4:36]
    z = name_raw.find(b"\0")
    name = name_raw[:z if z >= 0 else 32].decode("latin-1", errors="replace")
    print(f"Decoded name field: {name!r}")
    if name and all(32 <= b < 127 or b == 0 for b in name_raw):
        print("Looks like printable text -- decryption is very likely correct.")
    else:
        print("WARNING: contains non-printable bytes -- decryption may be wrong "
              "(wrong version/key, or `size` field misread).")


if __name__ == "__main__":
    main()

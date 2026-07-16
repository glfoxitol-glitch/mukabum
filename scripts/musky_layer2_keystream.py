"""
MuSky BMD layer-2 keystream -- confirmed bytes and struct layout.

Background: MuSky .bmd files have TWO XOR layers over the plain v10 format.
Layer 1 (fully solved, see LAYER1_KEY below): a 4-byte repeating XOR over the
whole file. Undoing it turns the first 4 bytes of ~1294 sample files (out of
2408 in /tmp/musky_analysis on the analysis machine) into the plaintext magic
"BMD\\n" (version 10) -- these are the files that still need layer 2. The
other ~1112 samples decode to "BMD" via layer 1 alone with no layer 2 needed
(or are already plain).

Layer 2 was reverse-engineered by CONSENSUS/CRIB-DRAGGING across the full
1294-file sample set (not just 1-2 files as in earlier sessions): grouped
files by the SMD-path naming patterns already present in
musky_layer2_bruteforce.py's PATTERNS table (Armor/Helm/Boot/Glove/Pant/
Sword/Shield/Staff/Mace/Bow/Helper/Jewel all validated independently), then
recovered the keystream byte at each body position as whatever byte value the
majority of files (200-1000+ independent samples per position) agree decodes
to the expected literal text at that position. This is a many-time-pad
attack: since the SAME keystream applies to every file, agreement across
hundreds of unrelated files at a given position is not chance (odds ~1/256
per file if the key/crib were wrong, so a 90%+ agreement across 100+ files is
about as solid as static crypto analysis gets without the actual client).

CONFIRMED (this session, 2026-07-12):
  - Body positions 0-6 decode to the literal "Data2\\P" for ALL 1294 sample
    files (100.0% match, unconditional on category) -- this is the start of
    the internal resource-path Name field, e.g. "Data2\\Player\\..." or
    "Data2\\Item\\...".
  - Position 7 is bimodal: 'l' for ~87.6% of files (continues "...Player"),
    'v' for ~12.4% (a different category, not yet identified -- possibly
    "Data2\\Pet\\..." given MU's usual Data2 folder set, but NOT confirmed by
    a crib the way 'l' is).
  - Positions 11-29 are confirmed via the "Player"-category equipment
    patterns (Armor/Helm/Boot/Glove/Pant): decode to "r\\Armor\\male_upper_"-
    style continuations, i.e. "<last-char-of-category>\\<Subfolder>\\<base
    name>_" -- validated against 900+ independent files across 12 different
    category templates already defined in musky_layer2_bruteforce.py.
  - The v10 struct itself (name buffer size + what follows it) was
    cross-checked directly against REAL PLAINTEXT v10 samples in the same
    dataset (files that need layer 1 only, magic="BMD"+10): the Name field is
    a FIXED 32-byte buffer (null-terminated, zero-padded, TRUNCATED if the
    real path is longer than 31 chars), immediately followed by
    mesh_count/bone_count/action_count as three consecutive u16 LE fields at
    absolute body offset 32/34/36. Verified on Antidote01.bmd (name 27 bytes,
    counts (2,1,1)), Axe01-03.bmd (name 24 bytes, counts (1,1,1)), and
    ArmorMale21.bmd/ArmorMale238.bmd (name EXACTLY 31 bytes -- "Ma_Armor.smd"
    special-case armor, counts (2,51,1), matching the special-name table in
    musky_layer2_bruteforce.py's _armor_special()). This confirms the public
    xulek v10 struct layout applies unchanged to MuSky.

NOT YET RESOLVED (do not treat as solved -- see below before reusing):
  - Positions 8, 9 (and to a lesser extent 10) are a per-file-VARYING 3-byte
    field, not a fixed keystream gap: even within a subgroup of files with
    IDENTICAL confirmed text everywhere else (position 7 and 11-29 all
    matching), raw ciphertext at position 8 takes 33-34 distinct values out
    of 40 samples (near-unique per file). Since the key is fixed, this proves
    the PLAINTEXT there genuinely differs file-to-file -- it is NOT literally
    "aye" continuing "Player" the way position count would suggest. Likely a
    per-item binary ID/checksum sitting inside the Name field, not text. Did
    not attempt to crack this further this session.
  - Applying the confirmed keystream to positions 32-37 (mesh/bone/action
    counts) on files that DO match the "male_upper_"-style crib produces
    INTERNALLY INCONSISTENT results: a large cluster of files (148 exactly
    byte-identical across body[0:38], ~350 matching more loosely) decodes
    cleanly to mesh_count=bone_count=action_count=0 -- but these same files
    range from 34KB to 892KB in size, which is not plausible for a
    genuinely-empty mesh. Either (a) these really are placeholder/unused
    item-slot stub files whose header is templated but the interpretation of
    what follows differs from assumption, or (b) the buffer-size/struct
    assumption that held for the *plain* v10 samples does not hold unchanged
    for whatever generation/tool produced the layer-2-encrypted samples, or
    (c) the "male_upper_"-continuation crib is coincidentally matching
    generic/templated names but is wrong for the true per-item names, which
    would also make the position 30+ derivation for THOSE files unreliable.
    Do not trust CONFIRMED_KEYSTREAM positions 30+ for real (non-template)
    numbered items -- e.g. ArmorMale60.bmd and ArmorMale112.bmd do NOT match
    the "male_upper_" crib at position 21+ at all (ciphertext there is
    genuinely different from the template cluster), meaning their real
    in-game path is something other than what musky_layer2_bruteforce.py's
    PATTERNS table guesses for ArmorMale -- that pattern only happens to
    verify against the generic/stub subset, not real numbered items.
  - Whether the keystream continues being fixed/position-only PAST the
    header (into actual mesh vertex/face/bone data, position 38+) is
    UNTESTED. This is the real prize (letting the model geometry itself be
    recovered) and needs a validated per-file body length + a plausible
    per-mesh sub-struct crib to check -- not attempted this session.

Next steps if resumed:
  1. Get real known-plaintext for at least one NON-template numbered item
     (the actual smd path used by ArmorMale60 or similar) to fix the
     position 21+ divergence for real items, not just the generic/stub
     cluster.
  2. Independently verify the mesh_count/bone_count/action_count
     interpretation at position 32-37 against file size (larger files should
     have larger counts) rather than assuming the crib blindly.
  3. Once 32-37 is trustworthy, test position 38+ periodicity/fixedness the
     same many-time-pad way used here for 0-29.

UPDATE (2026-07-12, later same-day session -- quantitative re-verification,
no new keystream bytes recovered): Re-ran consensus across all 1294 samples
per-position (see new scripts/musky_consensus_profile.py) and did targeted
checks against REAL non-template numbered items (ArmorMale60.bmd,
ArmorMale112.bmd) instead of only the stub cluster. Findings:
  - Confirmed positions 0-7 and 11-20 decode to printable, sane text
    ("Data2\\Pl???r\\Armor\\ma") for REAL items too, not just the stub/
    template cluster -- this is new hard evidence (previously only inferred)
    that this 15-byte keystream span is genuinely universal/file-independent.
  - Positions 8-9 tested against the hypothesis "plaintext there is the u16
    LE item number from the filename" (i.e. key = ciphertext XOR number) --
    NO consistent key emerged across 54 real ArmorMale files (top candidate
    key byte only appears 2-4 times out of 54). Ruled out; whatever the real
    field is, it is not a simple LE item-number encoding. Still unsolved.
  - Grouping all 1294 files by their decoded body[0:21] (using only the
    confirmed keystream positions) shows the data is NOT one big cluster:
    932 files (72%) match the "\\Armor\\ma..." crib cleanly; a SECOND large
    cluster of 148 files (11.4%, position 7='v' not 'l') and ~10 smaller
    clusters (tens of files each) exist. Critically, membership in the
    148-file and smaller clusters is NOT type-consistent -- e.g. one cluster
    contains ArmorMale134, BootMale134, GloveMale134 AND ArmorMale146,
    BootMale146 (etc.) together: the SAME item numbers recur identically
    across every equipment slot type. This is strong evidence these specific
    numbers (134, 146, 150, 153, 156, 163, 169, 173, 178, 184, 221, 222, 224,
    226, ... -- see cluster dump) are genuinely UNUSED/placeholder item slots
    that all reference one shared dummy/stub model regardless of equip type,
    confirming hypothesis (a) from the "NOT YET RESOLVED" section above over
    (b)/(c). Real, actually-modeled items (ArmorMale60/112/102/116/117/122
    etc.) each have distinct, still-unrecovered ciphertext past position 20.
  - Ran musky_layer2_bruteforce.py fresh against all 2408 files: still 0
    files solved (confirms it's still blocked, not a stale result).
  - Net: no new keystream bytes past what CONFIRMED_KEYSTREAM already has.
    The blocker is unchanged -- need real known-plaintext for a genuine
    numbered item's true SMD path (not the guessed "male_upper_N" pattern,
    which is now doubly-confirmed wrong for real items) to make further
    progress. Ciphertext-only analysis of this dataset has been thoroughly
    exhausted for positions 21+; re-attempting the same consensus/brute-force
    approach without new ground-truth input will not yield more.
"""

LAYER1_KEY = bytes([0xDA, 0xE0, 0xB5, 0x1B])

# Confirmed layer-2 keystream bytes, by absolute body position (body = file
# bytes AFTER undoing layer 1 AND after the 4-byte "BMD"+version header, i.e.
# body[0] is the first byte of the Name field).
CONFIRMED_KEYSTREAM = {
    0: 0xd8, 1: 0x06, 2: 0x04, 3: 0x5d, 4: 0x10, 5: 0x76, 6: 0x49,
    # position 7 is bimodal ('l' 87.6% / 'v' 12.4% of files) -- 'l' stored
    # here as the majority value; do not assume it's universal.
    7: 0x87,
    # 8, 9, 10 deliberately omitted: confirmed per-file-varying, not a fixed
    # keystream byte (see module docstring).
    11: 0xc7, 12: 0x8f, 13: 0x78, 14: 0x80, 15: 0xb3, 16: 0x1a, 17: 0x69,
    18: 0x31, 19: 0x3a, 20: 0x3c, 21: 0xc2, 22: 0xdc, 23: 0xb3, 24: 0xa0,
    25: 0x9b, 26: 0x63, 27: 0xd3, 28: 0xa3, 29: 0x22,
}

UNKNOWN_POSITIONS = (8, 9, 10)

# UNVERIFIED beyond this point -- see "NOT YET RESOLVED" above. Kept here for
# continuity/reference only; do NOT rely on these for real (non-template)
# files without re-validating against file size / mesh data first.
UNVERIFIED_KEYSTREAM_30_37 = {
    30: 0x36, 31: 0x83, 32: 0xde, 33: 0x62, 34: 0x3d, 35: 0xd8, 36: 0x41,
    37: 0x9a,
}


def xor_repeat4(data: bytes) -> bytes:
    return bytes(b ^ LAYER1_KEY[i % 4] for i, b in enumerate(data))


def decrypt_layer1(data: bytes):
    """Undo layer 1 only. Returns None if this file isn't the MuSky
    "BMD"-after-layer1 container at all (already plain, or a different
    format)."""
    l1 = xor_repeat4(data)
    if l1[:3] != b"BMD":
        return None
    return l1

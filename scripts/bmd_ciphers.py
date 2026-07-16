"""
Decrypt-only ports of the 8 classic block ciphers used by MU Online's
"ModulusCryptor" wrapper (TEA, ThreeWay, CAST5, RC5, RC6, MARS, IDEA, GOST),
plus the ModulusCryptor two-stage decrypt itself.

Ported 1-to-1 from the reverse-engineered TypeScript reference at
https://github.com/xulek/muonline-bmd-viewer (src/crypto/*.ts,
src/crypto/modulus-cryptor.ts) -- same project bmd_decrypt.py's v12/v15
FileCryptor/LEA-256 code was already cross-checked against. S-box tables
live in bmd_cipher_tables.py, extracted verbatim (via regex, not retyped)
from the TS sources.

Every JS bitwise op implicitly truncates to 32 bits at each `<<`/`^`/`|`
boundary; since Python ints don't, every arithmetic/shift result below is
masked with & MASK32 immediately, mirroring exactly where JS's ToInt32/
ToUint32 coercion would kick in.
"""
import struct

from bmd_cipher_tables import S1, S2, S3, S4, S5, S6, S7, S8, MARS_SBOX, GOST_SBOX

MASK32 = 0xFFFFFFFF


def u32(x):
    return x & MASK32


def rotl32(x, n):
    n &= 31
    x &= MASK32
    return x if n == 0 else ((x << n) | (x >> (32 - n))) & MASK32


def rotr32(x, n):
    n &= 31
    x &= MASK32
    return x if n == 0 else ((x >> n) | (x << (32 - n))) & MASK32


def mul32(a, b):
    return (a * b) & MASK32


def read_u32le(buf, off):
    return struct.unpack_from("<I", buf, off)[0]


def write_u32le(val, buf, off):
    struct.pack_into("<I", buf, off, val & MASK32)


def read_u32be(buf, off):
    return struct.unpack_from(">I", buf, off)[0]


def write_u32be(val, buf, off):
    struct.pack_into(">I", buf, off, val & MASK32)


# ------------------------------------------------------------------- TEA ---
class TEACipher:
    BLOCK_SIZE = 8
    DELTA = 0x9E3779B9
    ROUNDS = 32

    def __init__(self, key: bytes):
        self.k = struct.unpack(">4I", key[:16])

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _decrypt_block(self, buf, off):
        v0, v1 = struct.unpack_from(">2I", buf, off)
        k0, k1, k2, k3 = self.k
        s = u32(self.DELTA * self.ROUNDS)
        for _ in range(self.ROUNDS):
            v1 = u32(v1 - u32(u32(u32((v0 << 4) & MASK32) + k2) ^ u32(v0 + s) ^ u32((v0 >> 5) + k3)))
            v0 = u32(v0 - u32(u32(u32((v1 << 4) & MASK32) + k0) ^ u32(v1 + s) ^ u32((v1 >> 5) + k1)))
            s = u32(s - self.DELTA)
        struct.pack_into(">2I", buf, off, v0, v1)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ------------------------------------------------------------- ThreeWay ---
def _reverse_bytes32(x):
    x &= MASK32
    return (((x & 0x000000FF) << 24) |
            ((x & 0x0000FF00) << 8) |
            ((x & 0x00FF0000) >> 8) |
            ((x & 0xFF000000) >> 24)) & MASK32


def _reverse_bits32(a):
    a &= MASK32
    a = (((a & 0xAAAAAAAA) >> 1) | ((a & 0x55555555) << 1)) & MASK32
    a = (((a & 0xCCCCCCCC) >> 2) | ((a & 0x33333333) << 2)) & MASK32
    return (((a & 0xF0F0F0F0) >> 4) | ((a & 0x0F0F0F0F) << 4)) & MASK32


def _tw_theta(t):
    a0, a1, a2 = t
    c0 = u32(a0 ^ a1 ^ a2)
    c = u32(rotl32(c0, 16) ^ rotl32(c0, 8))
    b0 = u32(u32((a0 << 24) & MASK32) ^ (a2 >> 8) ^ u32((a1 << 8) & MASK32) ^ (a0 >> 24))
    b1 = u32(u32((a1 << 24) & MASK32) ^ (a0 >> 8) ^ u32((a2 << 8) & MASK32) ^ (a1 >> 24))
    t[0] = u32(a0 ^ c ^ b0)
    t[1] = u32(a1 ^ c ^ b1)
    t[2] = u32(a2 ^ c ^ u32((b0 >> 16) ^ ((b1 << 16) & MASK32)))


def _tw_mu(t):
    a0, a1, a2 = t
    t[1] = _reverse_bits32(a1)
    tmp = _reverse_bits32(a0)
    t[0] = _reverse_bits32(a2)
    t[2] = tmp


def _tw_pi_gamma_pi(t):
    a0, a1, a2 = t
    b2 = rotl32(a2, 1)
    b0 = rotl32(a0, 22)
    not_b2 = u32(~b2)
    not_a1 = u32(~a1)
    not_b0 = u32(~b0)
    t[0] = rotl32(u32(b0 ^ (a1 | not_b2)), 1)
    t[2] = rotl32(u32(b2 ^ (b0 | not_a1)), 22)
    t[1] = u32(a1 ^ (b2 | not_b0))


def _tw_rho(t):
    _tw_theta(t)
    _tw_pi_gamma_pi(t)


class ThreeWayCipher:
    BLOCK_SIZE = 12
    ROUNDS = 11
    START_D = 0xB1B1

    def __init__(self, key: bytes):
        k = [0, 0, 0]
        for i in range(3):
            k[i] = u32((key[4 * i + 3]) | (key[4 * i + 2] << 8) |
                       (key[4 * i + 1] << 16) | (key[4 * i] << 24))
        tk = [k[0], k[1], k[2]]
        _tw_theta(tk)
        _tw_mu(tk)
        self.k = [_reverse_bytes32(tk[0]), _reverse_bytes32(tk[1]), _reverse_bytes32(tk[2])]

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _decrypt_block(self, buf, off):
        a0, a1, a2 = struct.unpack_from("<3I", buf, off)
        t = [a0, a1, a2]
        rc = self.START_D
        _tw_mu(t)

        for _ in range(self.ROUNDS):
            t[0] = u32(t[0] ^ self.k[0] ^ ((rc << 16) & MASK32))
            t[1] = u32(t[1] ^ self.k[1])
            t[2] = u32(t[2] ^ self.k[2] ^ rc)
            _tw_rho(t)
            rc = (rc << 1) & MASK32
            if rc & 0x10000:
                rc ^= 0x11011
            rc &= 0xFFFF

        t[0] = u32(t[0] ^ self.k[0] ^ ((rc << 16) & MASK32))
        t[1] = u32(t[1] ^ self.k[1])
        t[2] = u32(t[2] ^ self.k[2] ^ rc)
        _tw_theta(t)
        _tw_mu(t)

        struct.pack_into("<3I", buf, off, t[0], t[1], t[2])

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ------------------------------------------------------------------ RC5 ---
class RC5Cipher:
    BLOCK_SIZE = 8
    ROUNDS = 16
    P32 = 0xB7E15163
    Q32 = 0x9E3779B9

    def __init__(self, key: bytes):
        self.S = self._expand_key(key[:16])

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _expand_key(self, key):
        r = self.ROUNDS
        c = max(len(key) // 4, 1)
        L = [0] * c
        for i in range(len(key) - 1, -1, -1):
            L[i // 4] = ((L[i // 4] << 8) + key[i]) & MASK32

        s_len = 2 * (r + 1)
        S = [0] * s_len
        S[0] = self.P32
        for i in range(1, s_len):
            S[i] = (S[i - 1] + self.Q32) & MASK32

        A = B = ii = jj = 0
        v = 3 * max(s_len, c)
        for _ in range(v):
            A = S[ii] = rotl32((S[ii] + A + B) & MASK32, 3)
            B = L[jj] = rotl32((L[jj] + A + B) & MASK32, (A + B) & 31)
            ii = (ii + 1) % s_len
            jj = (jj + 1) % c
        return S

    def _decrypt_block(self, buf, off):
        r = self.ROUNDS
        S = self.S
        A, B = struct.unpack_from("<2I", buf, off)

        for i in range(r, 0, -1):
            B = u32(rotr32((B - S[2 * i + 1]) & MASK32, A & 31) ^ A)
            A = u32(rotr32((A - S[2 * i]) & MASK32, B & 31) ^ B)

        B = (B - S[1]) & MASK32
        A = (A - S[0]) & MASK32
        struct.pack_into("<2I", buf, off, A, B)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ------------------------------------------------------------------ RC6 ---
class RC6Cipher:
    BLOCK_SIZE = 16
    ROUNDS = 20
    P32 = 0xB7E15163
    Q32 = 0x9E3779B9

    def __init__(self, key: bytes):
        self.S = self._expand_key(key[:16])

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _expand_key(self, key):
        r = self.ROUNDS
        c = max(len(key) // 4, 1)
        L = [0] * c
        for i in range(len(key) - 1, -1, -1):
            L[i // 4] = ((L[i // 4] << 8) + key[i]) & MASK32

        s_len = 2 * r + 4
        S = [0] * s_len
        S[0] = self.P32
        for i in range(1, s_len):
            S[i] = (S[i - 1] + self.Q32) & MASK32

        A = B = ii = jj = 0
        v = 3 * max(s_len, c)
        for _ in range(v):
            A = S[ii] = rotl32((S[ii] + A + B) & MASK32, 3)
            B = L[jj] = rotl32((L[jj] + A + B) & MASK32, (A + B) & 31)
            ii = (ii + 1) % s_len
            jj = (jj + 1) % c
        return S

    def _decrypt_block(self, buf, off):
        r = self.ROUNDS
        S = self.S
        A, B, C, D = struct.unpack_from("<4I", buf, off)

        C = (C - S[2 * r + 3]) & MASK32
        A = (A - S[2 * r + 2]) & MASK32

        for i in range(r, 0, -1):
            A, B, C, D = D, A, B, C  # rotate right: (A,B,C,D) = (D,A,B,C)

            u = rotl32(mul32(D, (2 * D + 1) & MASK32), 5)
            t = rotl32(mul32(B, (2 * B + 1) & MASK32), 5)
            C = u32(rotr32((C - S[2 * i + 1]) & MASK32, t & 31) ^ u)
            A = u32(rotr32((A - S[2 * i]) & MASK32, u & 31) ^ t)

        D = (D - S[1]) & MASK32
        B = (B - S[0]) & MASK32
        struct.pack_into("<4I", buf, off, A, B, C, D)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ----------------------------------------------------------------- GOST ---
def _gost_build_lookup():
    tables = []
    for k in range(4):
        table = [0] * 256
        s_low = GOST_SBOX[2 * k]
        s_high = GOST_SBOX[2 * k + 1]
        for i in range(256):
            lo = s_low[i & 0x0F]
            hi = s_high[(i >> 4) & 0x0F]
            table[i] = ((lo | (hi << 4)) << (8 * k)) & MASK32
        tables.append(table)
    return tables


_GOST_LOOKUP = _gost_build_lookup()


def _gost_sbox_substitute(value):
    value &= MASK32
    return (_GOST_LOOKUP[0][value & 0xFF] |
            _GOST_LOOKUP[1][(value >> 8) & 0xFF] |
            _GOST_LOOKUP[2][(value >> 16) & 0xFF] |
            _GOST_LOOKUP[3][(value >> 24) & 0xFF]) & MASK32


class GOSTCipher:
    BLOCK_SIZE = 8
    ROUNDS = 32

    def __init__(self, key: bytes):
        K = list(struct.unpack("<8I", key[:32]))
        self.decrypt_schedule = [0] * self.ROUNDS
        for i in range(8):
            self.decrypt_schedule[i] = K[i]
        for rep in range(3):
            for i in range(8):
                self.decrypt_schedule[8 + rep * 8 + i] = K[7 - i]

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _decrypt_block(self, buf, off):
        n1, n2 = struct.unpack_from("<2I", buf, off)
        ks = self.decrypt_schedule

        for i in range(31):
            temp = (n1 + ks[i]) & MASK32
            substituted = _gost_sbox_substitute(temp)
            rotated = rotl32(substituted, 11)
            new_n1 = u32(n2 ^ rotated)
            n2 = n1
            n1 = new_n1

        temp = (n1 + ks[31]) & MASK32
        substituted = _gost_sbox_substitute(temp)
        rotated = rotl32(substituted, 11)
        n2 = u32(n2 ^ rotated)

        struct.pack_into("<2I", buf, off, n1, n2)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ----------------------------------------------------------------- MARS ---
def _mars_gen_mask(x):
    x &= MASK32
    not_x = u32(~x)
    m = u32((not_x ^ (x >> 1)) & 0x7FFFFFFF)
    m = u32(m & (m >> 1) & (m >> 2))
    m = u32(m & (m >> 3) & (m >> 6))
    if m == 0:
        return 0
    m = (m << 1) & MASK32
    m = (m | ((m << 1) & MASK32)) & MASK32
    m = (m | ((m << 2) & MASK32)) & MASK32
    m = (m | ((m << 4) & MASK32)) & MASK32
    m = (m | (((m << 1) & MASK32) & not_x & 0x80000000)) & MASK32
    return m & 0xFFFFFFFC


def _mars_fmix(a, b, c, d):
    r = rotr32(a, 8)
    b = u32(b ^ MARS_SBOX[a & 255])
    b = (b + MARS_SBOX[(r & 255) + 256]) & MASK32
    r = rotr32(a, 16)
    a = rotr32(a, 24)
    c = (c + MARS_SBOX[r & 255]) & MASK32
    d = u32(d ^ MARS_SBOX[(a & 255) + 256])
    return a, b, c, d


def _mars_bmix(a, b, c, d):
    r = rotl32(a, 8)
    b = u32(b ^ MARS_SBOX[(a & 255) + 256])
    c = (c - MARS_SBOX[r & 255]) & MASK32
    r = rotl32(a, 16)
    a = rotl32(a, 24)
    d = (d - MARS_SBOX[(r & 255) + 256]) & MASK32
    d = u32(d ^ MARS_SBOX[a & 255])
    return a, b, c, d


def _mars_rktr(a, b, c, d, K, i):
    r = mul32(a, K[i + 1])
    a = rotr32(a, 13)
    m = (a + K[i]) & MASK32
    l0 = MARS_SBOX[m & 511]
    r = rotl32(r, 5)
    l = u32(l0 ^ r)
    c = (c - rotl32(m, r & 31)) & MASK32
    r = rotl32(r, 5)
    l = u32(l ^ r)
    d = u32(d ^ r)
    b = (b - rotl32(l, r & 31)) & MASK32
    return a, b, c, d


class MARSCipher:
    BLOCK_SIZE = 16

    def __init__(self, key: bytes):
        self.lKey = self._set_key(key[:16])

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _set_key(self, in_key):
        T = [0] * 15
        n_words = len(in_key) // 4
        for i in range(n_words):
            T[i] = read_u32le(in_key, i * 4)
        T[n_words] = n_words

        lKey = [0] * 40
        for j in range(4):
            for i in range(15):
                T[i] = u32(T[i] ^ rotl32(u32(T[(i + 8) % 15] ^ T[(i + 13) % 15]), 3) ^ (4 * i + j))
            for _k in range(4):
                for i in range(15):
                    T[i] = rotl32((T[i] + MARS_SBOX[T[(i + 14) % 15] % 512]) & MASK32, 9)
            for i in range(10):
                lKey[10 * j + i] = T[(4 * i) % 15]

        for i in range(5, 37, 2):
            w = (lKey[i] | 3) & MASK32
            m = _mars_gen_mask(w)
            if m != 0:
                w = u32(w ^ (rotl32(MARS_SBOX[265 + (lKey[i] & 3)], lKey[i - 1] & 31) & m))
            lKey[i] = w
        return lKey

    def _decrypt_block(self, buf, off):
        K = self.lKey
        d = (read_u32le(buf, off) + K[36]) & MASK32
        c = (read_u32le(buf, off + 4) + K[37]) & MASK32
        b = (read_u32le(buf, off + 8) + K[38]) & MASK32
        a = (read_u32le(buf, off + 12) + K[39]) & MASK32

        a, b, c, d = _mars_fmix(a, b, c, d); a = (a + d) & MASK32
        b, c, d, a = _mars_fmix(b, c, d, a); b = (b + c) & MASK32
        c, d, a, b = _mars_fmix(c, d, a, b)
        d, a, b, c = _mars_fmix(d, a, b, c)
        a, b, c, d = _mars_fmix(a, b, c, d); a = (a + d) & MASK32
        b, c, d, a = _mars_fmix(b, c, d, a); b = (b + c) & MASK32
        c, d, a, b = _mars_fmix(c, d, a, b)
        d, a, b, c = _mars_fmix(d, a, b, c)

        a, b, c, d = _mars_rktr(a, b, c, d, K, 34)
        b, c, d, a = _mars_rktr(b, c, d, a, K, 32)
        c, d, a, b = _mars_rktr(c, d, a, b, K, 30)
        d, a, b, c = _mars_rktr(d, a, b, c, K, 28)
        a, b, c, d = _mars_rktr(a, b, c, d, K, 26)
        b, c, d, a = _mars_rktr(b, c, d, a, K, 24)
        c, d, a, b = _mars_rktr(c, d, a, b, K, 22)
        d, a, b, c = _mars_rktr(d, a, b, c, K, 20)
        a, d, c, b = _mars_rktr(a, d, c, b, K, 18)
        b, a, d, c = _mars_rktr(b, a, d, c, K, 16)
        c, b, a, d = _mars_rktr(c, b, a, d, K, 14)
        d, c, b, a = _mars_rktr(d, c, b, a, K, 12)
        a, d, c, b = _mars_rktr(a, d, c, b, K, 10)
        b, a, d, c = _mars_rktr(b, a, d, c, K, 8)
        c, b, a, d = _mars_rktr(c, b, a, d, K, 6)
        d, c, b, a = _mars_rktr(d, c, b, a, K, 4)

        a, b, c, d = _mars_bmix(a, b, c, d)
        b, c, d, a = _mars_bmix(b, c, d, a); c = (c - b) & MASK32
        c, d, a, b = _mars_bmix(c, d, a, b); d = (d - a) & MASK32
        d, a, b, c = _mars_bmix(d, a, b, c)
        a, b, c, d = _mars_bmix(a, b, c, d)
        b, c, d, a = _mars_bmix(b, c, d, a); c = (c - b) & MASK32
        c, d, a, b = _mars_bmix(c, d, a, b); d = (d - a) & MASK32
        d, a, b, c = _mars_bmix(d, a, b, c)

        write_u32le((d - K[0]) & MASK32, buf, off)
        write_u32le((c - K[1]) & MASK32, buf, off + 4)
        write_u32le((b - K[2]) & MASK32, buf, off + 8)
        write_u32le((a - K[3]) & MASK32, buf, off + 12)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ----------------------------------------------------------------- IDEA ---
def _idea_mul_mod(a, b):
    a &= 0xFFFF
    b &= 0xFFFF
    if a == 0:
        a = 0x10000
    if b == 0:
        b = 0x10000
    r = (a * b) % 0x10001
    return 0 if r == 0x10000 else r & 0xFFFF


def _idea_add_mod(a, b):
    return (a + b) & 0xFFFF


def _idea_mul_inverse(x):
    x &= 0xFFFF
    if x <= 1:
        return x
    t1 = 0x10001 // x
    y = 0x10001 % x
    if y == 1:
        return (0x10001 - t1) & 0xFFFF
    t0 = 1
    while y != 1:
        q = x // y
        x = x % y
        t0 = (t0 + q * t1) % 0x10001
        if x == 1:
            return t0 & 0xFFFF
        q2 = y // x
        y = y % x
        t1 = (t1 + q2 * t0) % 0x10001
    return (0x10001 - t1) & 0xFFFF


def _idea_add_inverse(x):
    return (0x10000 - (x & 0xFFFF)) & 0xFFFF


def _idea_expand_key(key16):
    Z = [0] * 52
    for i in range(8):
        Z[i] = struct.unpack_from(">H", key16, i * 2)[0]
    for i in range(8, 52):
        if (i & 7) == 6:
            Z[i] = ((Z[i - 7] << 9) | (Z[i - 14] >> 7)) & 0xFFFF
        elif (i & 7) == 7:
            Z[i] = ((Z[i - 15] << 9) | (Z[i - 14] >> 7)) & 0xFFFF
        else:
            Z[i] = ((Z[i - 7] << 9) | (Z[i - 6] >> 7)) & 0xFFFF
    return Z


def _idea_invert_keys(enc):
    dec = [0] * 52
    p = 0
    q = 52

    t1 = _idea_mul_inverse(enc[p]); p += 1
    t2 = _idea_add_inverse(enc[p]); p += 1
    t3 = _idea_add_inverse(enc[p]); p += 1
    t4 = _idea_mul_inverse(enc[p]); p += 1
    q -= 1; dec[q] = t4
    q -= 1; dec[q] = t3
    q -= 1; dec[q] = t2
    q -= 1; dec[q] = t1

    for _r in range(1, 8):
        t1 = enc[p]; p += 1
        t2 = enc[p]; p += 1
        q -= 1; dec[q] = t2
        q -= 1; dec[q] = t1

        t1 = _idea_mul_inverse(enc[p]); p += 1
        t2 = _idea_add_inverse(enc[p]); p += 1
        t3 = _idea_add_inverse(enc[p]); p += 1
        t4 = _idea_mul_inverse(enc[p]); p += 1
        q -= 1; dec[q] = t4
        q -= 1; dec[q] = t2
        q -= 1; dec[q] = t3
        q -= 1; dec[q] = t1

    t1 = enc[p]; p += 1
    t2 = enc[p]; p += 1
    q -= 1; dec[q] = t2
    q -= 1; dec[q] = t1

    t1 = _idea_mul_inverse(enc[p]); p += 1
    t2 = _idea_add_inverse(enc[p]); p += 1
    t3 = _idea_add_inverse(enc[p]); p += 1
    t4 = _idea_mul_inverse(enc[p]); p += 1
    q -= 1; dec[q] = t4
    q -= 1; dec[q] = t3
    q -= 1; dec[q] = t2
    q -= 1; dec[q] = t1

    return dec


class IDEACipher:
    BLOCK_SIZE = 8
    ROUNDS = 8

    def __init__(self, key: bytes):
        enc_keys = _idea_expand_key(key[:16])
        self.dec_keys = _idea_invert_keys(enc_keys)

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _decrypt_block(self, buf, off):
        K = self.dec_keys
        x0, x1, x2, x3 = struct.unpack_from(">4H", buf, off)
        p = 0

        for _round in range(self.ROUNDS):
            x0 = _idea_mul_mod(x0, K[p]); p += 1
            x1 = _idea_add_mod(x1, K[p]); p += 1
            x2 = _idea_add_mod(x2, K[p]); p += 1
            x3 = _idea_mul_mod(x3, K[p]); p += 1

            t0 = x1
            t1 = x2

            x2 = x2 ^ x0
            x1 = x1 ^ x3

            x2 = _idea_mul_mod(x2, K[p]); p += 1
            x1 = _idea_add_mod(x1, x2)
            x1 = _idea_mul_mod(x1, K[p]); p += 1
            x2 = _idea_add_mod(x2, x1)

            x0 = x0 ^ x1
            x3 = x3 ^ x2
            x1 = x1 ^ t1
            x2 = x2 ^ t0

        X1 = _idea_mul_mod(x0, K[p]); p += 1
        X2 = _idea_add_mod(x2, K[p]); p += 1
        X3 = _idea_add_mod(x1, K[p]); p += 1
        X4 = _idea_mul_mod(x3, K[p]); p += 1

        struct.pack_into(">4H", buf, off, X1, X2, X3, X4)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ----------------------------------------------------------------- CAST5 --
def _cast_f1(d, kmi, kri):
    i = u32(kmi + d)
    i = rotl32(i, kri)
    return u32(u32((S1[(i >> 24) & 0xFF] ^ S2[(i >> 16) & 0xFF]) - S3[(i >> 8) & 0xFF]) + S4[i & 0xFF])


def _cast_f2(d, kmi, kri):
    i = u32(kmi ^ d)
    i = rotl32(i, kri)
    return u32(u32((S1[(i >> 24) & 0xFF] - S2[(i >> 16) & 0xFF]) + S3[(i >> 8) & 0xFF]) ^ S4[i & 0xFF])


def _cast_f3(d, kmi, kri):
    i = u32(kmi - d)
    i = rotl32(i, kri)
    return u32(u32((S1[(i >> 24) & 0xFF] + S2[(i >> 16) & 0xFF]) ^ S3[(i >> 8) & 0xFF]) - S4[i & 0xFF])


def _cast_ints_to_32(b, i):
    return (((b[i] & 0xFF) << 24) | ((b[i + 1] & 0xFF) << 16) |
            ((b[i + 2] & 0xFF) << 8) | (b[i + 3] & 0xFF)) & MASK32


def _cast_32_to_ints(val, b, offset):
    val &= MASK32
    b[offset + 3] = val & 0xFF
    b[offset + 2] = (val >> 8) & 0xFF
    b[offset + 1] = (val >> 16) & 0xFF
    b[offset] = (val >> 24) & 0xFF


class CAST5Cipher:
    BLOCK_SIZE = 8
    MAX_ROUNDS = 16
    REDUCED_ROUNDS = 12

    def __init__(self, key: bytes):
        self.km = [0] * 17
        self.kr = [0] * 17
        self.rounds = self.MAX_ROUNDS
        self._set_key(key[:16])

    def get_block_size(self):
        return self.BLOCK_SIZE

    def _set_key(self, key):
        self.rounds = self.REDUCED_ROUNDS if len(key) < 11 else self.MAX_ROUNDS

        z = [0] * 16
        x = [0] * 16
        for i in range(len(key)):
            x[i] = key[i] & 0xFF

        x03 = _cast_ints_to_32(x, 0x0)
        x47 = _cast_ints_to_32(x, 0x4)
        x8b = _cast_ints_to_32(x, 0x8)
        xcf = _cast_ints_to_32(x, 0xC)

        z03 = u32(x03 ^ S5[x[0xD]] ^ S6[x[0xF]] ^ S7[x[0xC]] ^ S8[x[0xE]] ^ S7[x[0x8]])
        _cast_32_to_ints(z03, z, 0x0)
        z47 = u32(x8b ^ S5[z[0x0]] ^ S6[z[0x2]] ^ S7[z[0x1]] ^ S8[z[0x3]] ^ S8[x[0xA]])
        _cast_32_to_ints(z47, z, 0x4)
        z8b = u32(xcf ^ S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S5[x[0x9]])
        _cast_32_to_ints(z8b, z, 0x8)
        zcf = u32(x47 ^ S5[z[0xA]] ^ S6[z[0x9]] ^ S7[z[0xB]] ^ S8[z[0x8]] ^ S6[x[0xB]])
        _cast_32_to_ints(zcf, z, 0xC)

        self.km[1] = u32(S5[z[0x8]] ^ S6[z[0x9]] ^ S7[z[0x7]] ^ S8[z[0x6]] ^ S5[z[0x2]])
        self.km[2] = u32(S5[z[0xA]] ^ S6[z[0xB]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S6[z[0x6]])
        self.km[3] = u32(S5[z[0xC]] ^ S6[z[0xD]] ^ S7[z[0x3]] ^ S8[z[0x2]] ^ S7[z[0x9]])
        self.km[4] = u32(S5[z[0xE]] ^ S6[z[0xF]] ^ S7[z[0x1]] ^ S8[z[0x0]] ^ S8[z[0xC]])

        z03 = _cast_ints_to_32(z, 0x0)
        z47 = _cast_ints_to_32(z, 0x4)
        z8b = _cast_ints_to_32(z, 0x8)
        zcf = _cast_ints_to_32(z, 0xC)

        x03 = u32(z8b ^ S5[z[0x5]] ^ S6[z[0x7]] ^ S7[z[0x4]] ^ S8[z[0x6]] ^ S7[z[0x0]])
        _cast_32_to_ints(x03, x, 0x0)
        x47 = u32(z03 ^ S5[x[0x0]] ^ S6[x[0x2]] ^ S7[x[0x1]] ^ S8[x[0x3]] ^ S8[z[0x2]])
        _cast_32_to_ints(x47, x, 0x4)
        x8b = u32(z47 ^ S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S5[z[0x1]])
        _cast_32_to_ints(x8b, x, 0x8)
        xcf = u32(zcf ^ S5[x[0xA]] ^ S6[x[0x9]] ^ S7[x[0xB]] ^ S8[x[0x8]] ^ S6[z[0x3]])
        _cast_32_to_ints(xcf, x, 0xC)

        self.km[5] = u32(S5[x[0x3]] ^ S6[x[0x2]] ^ S7[x[0xC]] ^ S8[x[0xD]] ^ S5[x[0x8]])
        self.km[6] = u32(S5[x[0x1]] ^ S6[x[0x0]] ^ S7[x[0xE]] ^ S8[x[0xF]] ^ S6[x[0xD]])
        self.km[7] = u32(S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x8]] ^ S8[x[0x9]] ^ S7[x[0x3]])
        self.km[8] = u32(S5[x[0x5]] ^ S6[x[0x4]] ^ S7[x[0xA]] ^ S8[x[0xB]] ^ S8[x[0x7]])

        x03 = _cast_ints_to_32(x, 0x0)
        x47 = _cast_ints_to_32(x, 0x4)
        x8b = _cast_ints_to_32(x, 0x8)
        xcf = _cast_ints_to_32(x, 0xC)

        z03 = u32(x03 ^ S5[x[0xD]] ^ S6[x[0xF]] ^ S7[x[0xC]] ^ S8[x[0xE]] ^ S7[x[0x8]])
        _cast_32_to_ints(z03, z, 0x0)
        z47 = u32(x8b ^ S5[z[0x0]] ^ S6[z[0x2]] ^ S7[z[0x1]] ^ S8[z[0x3]] ^ S8[x[0xA]])
        _cast_32_to_ints(z47, z, 0x4)
        z8b = u32(xcf ^ S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S5[x[0x9]])
        _cast_32_to_ints(z8b, z, 0x8)
        zcf = u32(x47 ^ S5[z[0xA]] ^ S6[z[0x9]] ^ S7[z[0xB]] ^ S8[z[0x8]] ^ S6[x[0xB]])
        _cast_32_to_ints(zcf, z, 0xC)

        self.km[9] = u32(S5[z[0x3]] ^ S6[z[0x2]] ^ S7[z[0xC]] ^ S8[z[0xD]] ^ S5[z[0x9]])
        self.km[10] = u32(S5[z[0x1]] ^ S6[z[0x0]] ^ S7[z[0xE]] ^ S8[z[0xF]] ^ S6[z[0xC]])
        self.km[11] = u32(S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x8]] ^ S8[z[0x9]] ^ S7[z[0x2]])
        self.km[12] = u32(S5[z[0x5]] ^ S6[z[0x4]] ^ S7[z[0xA]] ^ S8[z[0xB]] ^ S8[z[0x6]])

        z03 = _cast_ints_to_32(z, 0x0)
        z47 = _cast_ints_to_32(z, 0x4)
        z8b = _cast_ints_to_32(z, 0x8)
        zcf = _cast_ints_to_32(z, 0xC)

        x03 = u32(z8b ^ S5[z[0x5]] ^ S6[z[0x7]] ^ S7[z[0x4]] ^ S8[z[0x6]] ^ S7[z[0x0]])
        _cast_32_to_ints(x03, x, 0x0)
        x47 = u32(z03 ^ S5[x[0x0]] ^ S6[x[0x2]] ^ S7[x[0x1]] ^ S8[x[0x3]] ^ S8[z[0x2]])
        _cast_32_to_ints(x47, x, 0x4)
        x8b = u32(z47 ^ S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S5[z[0x1]])
        _cast_32_to_ints(x8b, x, 0x8)
        xcf = u32(zcf ^ S5[x[0xA]] ^ S6[x[0x9]] ^ S7[x[0xB]] ^ S8[x[0x8]] ^ S6[z[0x3]])
        _cast_32_to_ints(xcf, x, 0xC)

        self.km[13] = u32(S5[x[0x8]] ^ S6[x[0x9]] ^ S7[x[0x7]] ^ S8[x[0x6]] ^ S5[x[0x3]])
        self.km[14] = u32(S5[x[0xA]] ^ S6[x[0xB]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S6[x[0x7]])
        self.km[15] = u32(S5[x[0xC]] ^ S6[x[0xD]] ^ S7[x[0x3]] ^ S8[x[0x2]] ^ S7[x[0x8]])
        self.km[16] = u32(S5[x[0xE]] ^ S6[x[0xF]] ^ S7[x[0x1]] ^ S8[x[0x0]] ^ S8[x[0xD]])

        x03 = _cast_ints_to_32(x, 0x0)
        x47 = _cast_ints_to_32(x, 0x4)
        x8b = _cast_ints_to_32(x, 0x8)
        xcf = _cast_ints_to_32(x, 0xC)

        z03 = u32(x03 ^ S5[x[0xD]] ^ S6[x[0xF]] ^ S7[x[0xC]] ^ S8[x[0xE]] ^ S7[x[0x8]])
        _cast_32_to_ints(z03, z, 0x0)
        z47 = u32(x8b ^ S5[z[0x0]] ^ S6[z[0x2]] ^ S7[z[0x1]] ^ S8[z[0x3]] ^ S8[x[0xA]])
        _cast_32_to_ints(z47, z, 0x4)
        z8b = u32(xcf ^ S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S5[x[0x9]])
        _cast_32_to_ints(z8b, z, 0x8)
        zcf = u32(x47 ^ S5[z[0xA]] ^ S6[z[0x9]] ^ S7[z[0xB]] ^ S8[z[0x8]] ^ S6[x[0xB]])
        _cast_32_to_ints(zcf, z, 0xC)

        self.kr[1] = u32(S5[z[0x8]] ^ S6[z[0x9]] ^ S7[z[0x7]] ^ S8[z[0x6]] ^ S5[z[0x2]]) & 0x1F
        self.kr[2] = u32(S5[z[0xA]] ^ S6[z[0xB]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S6[z[0x6]]) & 0x1F
        self.kr[3] = u32(S5[z[0xC]] ^ S6[z[0xD]] ^ S7[z[0x3]] ^ S8[z[0x2]] ^ S7[z[0x9]]) & 0x1F
        self.kr[4] = u32(S5[z[0xE]] ^ S6[z[0xF]] ^ S7[z[0x1]] ^ S8[z[0x0]] ^ S8[z[0xC]]) & 0x1F

        z03 = _cast_ints_to_32(z, 0x0)
        z47 = _cast_ints_to_32(z, 0x4)
        z8b = _cast_ints_to_32(z, 0x8)
        zcf = _cast_ints_to_32(z, 0xC)

        x03 = u32(z8b ^ S5[z[0x5]] ^ S6[z[0x7]] ^ S7[z[0x4]] ^ S8[z[0x6]] ^ S7[z[0x0]])
        _cast_32_to_ints(x03, x, 0x0)
        x47 = u32(z03 ^ S5[x[0x0]] ^ S6[x[0x2]] ^ S7[x[0x1]] ^ S8[x[0x3]] ^ S8[z[0x2]])
        _cast_32_to_ints(x47, x, 0x4)
        x8b = u32(z47 ^ S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S5[z[0x1]])
        _cast_32_to_ints(x8b, x, 0x8)
        xcf = u32(zcf ^ S5[x[0xA]] ^ S6[x[0x9]] ^ S7[x[0xB]] ^ S8[x[0x8]] ^ S6[z[0x3]])
        _cast_32_to_ints(xcf, x, 0xC)

        self.kr[5] = u32(S5[x[0x3]] ^ S6[x[0x2]] ^ S7[x[0xC]] ^ S8[x[0xD]] ^ S5[x[0x8]]) & 0x1F
        self.kr[6] = u32(S5[x[0x1]] ^ S6[x[0x0]] ^ S7[x[0xE]] ^ S8[x[0xF]] ^ S6[x[0xD]]) & 0x1F
        self.kr[7] = u32(S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x8]] ^ S8[x[0x9]] ^ S7[x[0x3]]) & 0x1F
        self.kr[8] = u32(S5[x[0x5]] ^ S6[x[0x4]] ^ S7[x[0xA]] ^ S8[x[0xB]] ^ S8[x[0x7]]) & 0x1F

        x03 = _cast_ints_to_32(x, 0x0)
        x47 = _cast_ints_to_32(x, 0x4)
        x8b = _cast_ints_to_32(x, 0x8)
        xcf = _cast_ints_to_32(x, 0xC)

        z03 = u32(x03 ^ S5[x[0xD]] ^ S6[x[0xF]] ^ S7[x[0xC]] ^ S8[x[0xE]] ^ S7[x[0x8]])
        _cast_32_to_ints(z03, z, 0x0)
        z47 = u32(x8b ^ S5[z[0x0]] ^ S6[z[0x2]] ^ S7[z[0x1]] ^ S8[z[0x3]] ^ S8[x[0xA]])
        _cast_32_to_ints(z47, z, 0x4)
        z8b = u32(xcf ^ S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x5]] ^ S8[z[0x4]] ^ S5[x[0x9]])
        _cast_32_to_ints(z8b, z, 0x8)
        zcf = u32(x47 ^ S5[z[0xA]] ^ S6[z[0x9]] ^ S7[z[0xB]] ^ S8[z[0x8]] ^ S6[x[0xB]])
        _cast_32_to_ints(zcf, z, 0xC)

        self.kr[9] = u32(S5[z[0x3]] ^ S6[z[0x2]] ^ S7[z[0xC]] ^ S8[z[0xD]] ^ S5[z[0x9]]) & 0x1F
        self.kr[10] = u32(S5[z[0x1]] ^ S6[z[0x0]] ^ S7[z[0xE]] ^ S8[z[0xF]] ^ S6[z[0xC]]) & 0x1F
        self.kr[11] = u32(S5[z[0x7]] ^ S6[z[0x6]] ^ S7[z[0x8]] ^ S8[z[0x9]] ^ S7[z[0x2]]) & 0x1F
        self.kr[12] = u32(S5[z[0x5]] ^ S6[z[0x4]] ^ S7[z[0xA]] ^ S8[z[0xB]] ^ S8[z[0x6]]) & 0x1F

        z03 = _cast_ints_to_32(z, 0x0)
        z47 = _cast_ints_to_32(z, 0x4)
        z8b = _cast_ints_to_32(z, 0x8)
        zcf = _cast_ints_to_32(z, 0xC)

        x03 = u32(z8b ^ S5[z[0x5]] ^ S6[z[0x7]] ^ S7[z[0x4]] ^ S8[z[0x6]] ^ S7[z[0x0]])
        _cast_32_to_ints(x03, x, 0x0)
        x47 = u32(z03 ^ S5[x[0x0]] ^ S6[x[0x2]] ^ S7[x[0x1]] ^ S8[x[0x3]] ^ S8[z[0x2]])
        _cast_32_to_ints(x47, x, 0x4)
        x8b = u32(z47 ^ S5[x[0x7]] ^ S6[x[0x6]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S5[z[0x1]])
        _cast_32_to_ints(x8b, x, 0x8)
        xcf = u32(zcf ^ S5[x[0xA]] ^ S6[x[0x9]] ^ S7[x[0xB]] ^ S8[x[0x8]] ^ S6[z[0x3]])
        _cast_32_to_ints(xcf, x, 0xC)

        self.kr[13] = u32(S5[x[0x8]] ^ S6[x[0x9]] ^ S7[x[0x7]] ^ S8[x[0x6]] ^ S5[x[0x3]]) & 0x1F
        self.kr[14] = u32(S5[x[0xA]] ^ S6[x[0xB]] ^ S7[x[0x5]] ^ S8[x[0x4]] ^ S6[x[0x7]]) & 0x1F
        self.kr[15] = u32(S5[x[0xC]] ^ S6[x[0xD]] ^ S7[x[0x3]] ^ S8[x[0x2]] ^ S7[x[0x8]]) & 0x1F
        self.kr[16] = u32(S5[x[0xE]] ^ S6[x[0xF]] ^ S7[x[0x1]] ^ S8[x[0x0]] ^ S8[x[0xD]]) & 0x1F

    def _cast_decipher(self, l16, r16):
        li = l16 & MASK32
        ri = r16 & MASK32

        for i in range(self.rounds, 0, -1):
            lp = li
            rp = ri
            li = rp

            # rounds 1,4,7,10,13,16 -> F1 ; 2,5,8,11,14 -> F2 ; 3,6,9,12,15 -> F3
            if i in (1, 4, 7, 10, 13, 16):
                ri = u32(lp ^ _cast_f1(rp, self.km[i], self.kr[i]))
            elif i in (2, 5, 8, 11, 14):
                ri = u32(lp ^ _cast_f2(rp, self.km[i], self.kr[i]))
            else:
                ri = u32(lp ^ _cast_f3(rp, self.km[i], self.kr[i]))

        return ri, li

    def _decrypt_block(self, buf, off):
        l16 = read_u32be(buf, off)
        r16 = read_u32be(buf, off + 4)
        r0, r1 = self._cast_decipher(l16, r16)
        write_u32be(r0, buf, off)
        write_u32be(r1, buf, off + 4)

    def block_decrypt(self, buf: bytearray, length: int):
        for i in range(0, length, self.BLOCK_SIZE):
            self._decrypt_block(buf, i)


# ------------------------------------------------------------- dispatch ---
CIPHER_NAMES = ["TEA", "ThreeWay", "CAST5", "RC5", "RC6", "MARS", "IDEA", "GOST"]


def init_cipher(algorithm: int, key: bytes):
    kind = algorithm & 7
    if kind == 0:
        return TEACipher(key)
    if kind == 1:
        return ThreeWayCipher(key)
    if kind == 2:
        return CAST5Cipher(key)
    if kind == 3:
        return RC5Cipher(key)
    if kind == 4:
        return RC6Cipher(key)
    if kind == 5:
        return MARSCipher(key)
    if kind == 6:
        return IDEACipher(key)
    if kind == 7:
        return GOSTCipher(key)
    raise ValueError(f"Unsupported ModulusCryptor algorithm: {kind}")


KEY_1 = b"webzen#@!01webzen#@!01webzen#@!0"
assert len(KEY_1) == 32


def decrypt_modulus_cryptor(source: bytes) -> bytes:
    """Port of decryptModulusCryptor() from modulus-cryptor.ts."""
    if len(source) < 34:
        raise ValueError("ModulusCryptor: source buffer too short")

    buf = bytearray(source)
    algorithm1 = buf[1]
    algorithm2 = buf[0]
    size = len(buf)
    data_size = size - 34

    cipher1 = init_cipher(algorithm1, KEY_1)
    block_size = 1024 - (1024 % cipher1.get_block_size())

    if data_size > 4 * block_size:
        index = 2 + (data_size >> 1)
        block = bytearray(buf[index:index + block_size])
        cipher1.block_decrypt(block, len(block))
        buf[index:index + len(block)] = block

    if data_size > block_size:
        index = size - block_size
        block = bytearray(buf[index:index + block_size])
        cipher1.block_decrypt(block, len(block))
        buf[index:index + len(block)] = block

        index = 2
        block = bytearray(buf[index:index + block_size])
        cipher1.block_decrypt(block, len(block))
        buf[index:index + len(block)] = block

    key2 = bytes(buf[2:34])

    cipher2 = init_cipher(algorithm2, key2)
    decrypt_size = data_size - (data_size % cipher2.get_block_size())

    if decrypt_size > 0:
        data_start = 34
        block = bytearray(buf[data_start:data_start + decrypt_size])
        cipher2.block_decrypt(block, len(block))
        buf[data_start:data_start + len(block)] = block

    return bytes(buf[34:])

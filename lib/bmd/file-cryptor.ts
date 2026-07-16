// Descriptografia dos contêineres BMD v12 (FileCryptor / MapXorKey) e v15 (LEA-256 ECB).
// Portado de xulek/muonline-bmd-viewer (src/crypto/file-cryptor.ts e src/crypto/lea256.ts).

// ---------------------------------------------------------------------------
// BMD v12 — MapXorKey rolling XOR (FileCryptor)
// ---------------------------------------------------------------------------

const MAP_XOR_KEY = new Uint8Array([
  0xd1, 0x73, 0x52, 0xf6, 0xd2, 0x9a, 0xcb, 0x27,
  0x3e, 0xaf, 0x59, 0x31, 0x37, 0xb3, 0xe7, 0xa2,
]);

export function decryptFileCryptor(src: Uint8Array): Uint8Array {
  const dst = new Uint8Array(src.length);
  let mapKey = 0x5e;
  for (let i = 0; i < src.length; i++) {
    dst[i] = ((src[i] ^ MAP_XOR_KEY[i & 15]) - mapKey) & 0xff;
    mapKey = (src[i] + 0x3d) & 0xff;
  }
  return dst;
}

// XOR de 3 bytes usado em alguns recursos auxiliares do MU (ex.: registros de Item.bmd).
const BUX_MASK = new Uint8Array([0xfc, 0xcf, 0xab]);

export function xorBuxMask(buffer: Uint8Array): Uint8Array {
  const out = new Uint8Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    out[i] = buffer[i] ^ BUX_MASK[i % 3];
  }
  return out;
}

// ---------------------------------------------------------------------------
// BMD v15 — LEA-256 ECB (algoritmo LEA da KISA, little-endian)
// ---------------------------------------------------------------------------

const KEY_DELTA = new Uint32Array([
  0xc3efe9db, 0x44626b02, 0x79e27c8a, 0x78df30ec,
  0x715ea49e, 0xc785da0a, 0xe04ef22a, 0xe5c40957,
]);

const rol = (x: number, n: number) => ((x << (n & 31)) | (x >>> (32 - (n & 31)))) >>> 0;
const ror = (x: number, n: number) => ((x >>> (n & 31)) | (x << (32 - (n & 31)))) >>> 0;

function keySchedule256(keyWords: Uint32Array): Uint32Array {
  const rk = new Uint32Array(192);
  const T = new Uint32Array(keyWords);
  for (let i = 0; i < 32; i++) {
    const d = KEY_DELTA[i & 7];
    const s = (i * 6) & 7;
    T[(s + 0) & 7] = rol((T[(s + 0) & 7] + rol(d, i)) >>> 0, 1);
    T[(s + 1) & 7] = rol((T[(s + 1) & 7] + rol(d, i + 1)) >>> 0, 3);
    T[(s + 2) & 7] = rol((T[(s + 2) & 7] + rol(d, i + 2)) >>> 0, 6);
    T[(s + 3) & 7] = rol((T[(s + 3) & 7] + rol(d, i + 3)) >>> 0, 11);
    T[(s + 4) & 7] = rol((T[(s + 4) & 7] + rol(d, i + 4)) >>> 0, 13);
    T[(s + 5) & 7] = rol((T[(s + 5) & 7] + rol(d, i + 5)) >>> 0, 17);
    rk.set(
      [T[(s + 0) & 7], T[(s + 1) & 7], T[(s + 2) & 7], T[(s + 3) & 7], T[(s + 4) & 7], T[(s + 5) & 7]],
      i * 6
    );
  }
  return rk;
}

function roundDec(s: Uint32Array, t: Uint32Array, rk6: Uint32Array): void {
  t[0] = s[3];
  t[1] = (ror(s[0], 9) - (t[0] ^ rk6[0]) ^ rk6[1]) >>> 0;
  t[2] = (rol(s[1], 5) - (t[1] ^ rk6[2]) ^ rk6[3]) >>> 0;
  t[3] = (rol(s[2], 3) - (t[2] ^ rk6[4]) ^ rk6[5]) >>> 0;
}

export function createLea256EcbDecrypt(key: Uint8Array) {
  if (key.length !== 32) throw new Error('LEA-256 key must be 32 bytes');

  const keyWords = new Uint32Array(8);
  for (let i = 0; i < 8; i++) {
    keyWords[i] = (key[i * 4 + 3] << 24) | (key[i * 4 + 2] << 16) | (key[i * 4 + 1] << 8) | key[i * 4];
  }

  const RK = keySchedule256(keyWords);
  const state = new Uint32Array(4);
  const next = new Uint32Array(4);
  const rk6 = new Uint32Array(6);

  return function decryptEcb(cipher: Uint8Array): Uint8Array {
    if (cipher.length % 16 !== 0) {
      throw new Error('LEA-ECB: data length must be a multiple of 16 B');
    }

    const out = cipher.slice();
    const dv = new DataView(out.buffer, out.byteOffset);

    for (let off = 0; off < out.length; off += 16) {
      for (let i = 0; i < 4; i++) {
        state[i] = dv.getUint32(off + i * 4, true);
      }

      for (let r = 0; r < 32; r++) {
        rk6.set(RK.subarray((31 - r) * 6, (32 - r) * 6));
        roundDec(state, next, rk6);
        state.set(next);
      }

      for (let i = 0; i < 4; i++) {
        dv.setUint32(off + i * 4, state[i], true);
      }
    }

    return out;
  };
}

// Chave LEA-256 fixa usada pelo cliente MU Online para os arquivos BMD v15.
export const BMD_LEA_KEY = new Uint8Array([
  0xcc, 0x50, 0x45, 0x13, 0xc2, 0xa6, 0x57, 0x4e,
  0xd6, 0x9a, 0x45, 0x89, 0xbf, 0x2f, 0xbc, 0xd9,
  0x39, 0xb3, 0xb3, 0xbd, 0x50, 0xbd, 0xcc, 0xb6,
  0x85, 0x46, 0xd1, 0xd6, 0x16, 0x54, 0xe0, 0x87,
]);

const bmdLeaDecrypt = createLea256EcbDecrypt(BMD_LEA_KEY);

export function decryptBmdLea(cipher: Uint8Array): Uint8Array {
  return bmdLeaDecrypt(cipher);
}

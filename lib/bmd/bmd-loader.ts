// ============================================================
// FIX: bmd-loader.ts
//
// Correções aplicadas:
// 1. parse() com meshesOnly=true agora pula position E rotation
//    corretamente (antes pulava só uma vez, corrompendo o offset)
// 2. mapBoneIndices e buildSkinnedMesh agora são exports nomeados
//    para uso no CharacterPreview
// ============================================================

import * as THREE from 'three';
import { decryptFileCryptor, decryptBmdLea } from './file-cryptor';
import type {
  BMD,
  BMDBoneMatrix,
  BMDParseOptions,
  BMDTextureBone,
  BMDTextureMesh,
  Vector3 as BMDVector3,
} from './types';

// --- Leitura de structs binários (little-endian) ---
type Primitive = 'int16' | 'uint16' | 'uint8' | 'float32';
type Field = readonly [string, Primitive];
type Layout = readonly Field[];

const PRIMITIVE_SIZE: Record<Primitive, number> = {
  int16: 2,
  uint16: 2,
  uint8: 1,
  float32: 4,
};

const PRIMITIVE_READ: Record<Primitive, (v: DataView, o: number) => number> = {
  int16: (v, o) => v.getInt16(o, true),
  uint16: (v, o) => v.getUint16(o, true),
  uint8: (v, o) => v.getUint8(o),
  float32: (v, o) => v.getFloat32(o, true),
};

function readStructArray<T>(
  view: DataView,
  layout: Layout,
  baseOffset: number,
  count: number,
): { data: T[]; newOffset: number } | null {
  if (count === 0) return { data: [], newOffset: baseOffset };
  const total =
    layout.reduce((sum, [, type]) => sum + PRIMITIVE_SIZE[type], 0) * count;
  if (baseOffset + total > view.byteLength) return null;
  const results: T[] = [];
  let offset = baseOffset;
  for (let i = 0; i < count; i++) {
    const result: any = {};
    for (const [name, type] of layout) {
      if (!name.startsWith('__')) result[name] = PRIMITIVE_READ[type](view, offset);
      offset += PRIMITIVE_SIZE[type];
    }
    results.push(result as T);
  }
  return { data: results, newOffset: offset };
}

const VERTEX_LAYOUT: Layout = [
  ['node', 'int16'],
  ['__pad0', 'int16'],
  ['x', 'float32'],
  ['y', 'float32'],
  ['z', 'float32'],
];

const NORMAL_LAYOUT: Layout = [
  ['node', 'int16'],
  ['__pad0', 'int16'],
  ['nx', 'float32'],
  ['ny', 'float32'],
  ['nz', 'float32'],
  ['bindVertex', 'int16'],
  ['__pad1', 'int16'],
];

const TEXCOORD_LAYOUT: Layout = [
  ['u', 'float32'],
  ['v', 'float32'],
];

function bmdAngleToQuaternion(eulerAngles: BMDVector3): THREE.Quaternion {
  const halfX = eulerAngles.x * 0.5;
  const halfY = eulerAngles.y * 0.5;
  const halfZ = eulerAngles.z * 0.5;
  const sinX = Math.sin(halfX), cosX = Math.cos(halfX);
  const sinY = Math.sin(halfY), cosY = Math.cos(halfY);
  const sinZ = Math.sin(halfZ), cosZ = Math.cos(halfZ);
  const w = cosX * cosY * cosZ + sinX * sinY * sinZ;
  const x = sinX * cosY * cosZ - cosX * sinY * sinZ;
  const y = cosX * sinY * cosZ + sinX * cosY * sinZ;
  const z = cosX * cosY * sinZ - sinX * sinY * cosZ;
  return new THREE.Quaternion(x, y, z, w).normalize();
}

function readStringFromDataView(
  view: DataView,
  offset: number,
  length: number,
): string {
  if (offset + length > view.byteLength) return '';
  const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, length);
  const zeroPos = bytes.indexOf(0);
  return new TextDecoder('ascii').decode(
    zeroPos !== -1 ? bytes.subarray(0, zeroPos) : bytes,
  );
}

function extractGeometry(
  bmdMesh: BMDTextureMesh,
  resolveBoneIndex: (node: number) => number,
) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  const pushSafe = (vIdx: number, nIdx: number, tIdx: number) => {
    if (
      vIdx < 0 || vIdx >= bmdMesh.vertices.length ||
      nIdx < 0 || nIdx >= bmdMesh.normals.length ||
      tIdx < 0 || tIdx >= bmdMesh.texCoords.length
    ) return;
    const v = bmdMesh.vertices[vIdx];
    const n = bmdMesh.normals[nIdx];
    const t = bmdMesh.texCoords[tIdx];
    positions.push(v.position.x, v.position.y, v.position.z);
    normals.push(n.normal.x, n.normal.y, n.normal.z);
    uvs.push(t.u, t.v);
    skinIndices.push(resolveBoneIndex(v.node), 0, 0, 0);
    skinWeights.push(1, 0, 0, 0);
  };

  for (const tri of bmdMesh.triangles) {
    const v = tri.vertexIndex;
    const n = tri.normalIndex;
    const t = tri.texCoordIndex;
    pushSafe(v[0], n[0], t[0]);
    pushSafe(v[2], n[2], t[2]);
    pushSafe(v[1], n[1], t[1]);
    if (tri.polygon === 4) {
      pushSafe(v[0], n[0], t[0]);
      pushSafe(v[2], n[2], t[2]);
      pushSafe(v[3], n[3], t[3]);
    }
  }

  return { positions, normals, uvs, skinIndices, skinWeights };
}

// --- Mapeamento de bones por nome ---
export function mapBoneIndices(
  partBones: BMDTextureBone[],
  skeleton: THREE.Skeleton,
  originalBoneNames?: string[],
  boneIndexOffset = 0,
): Map<number, number> {
  const nameSource = originalBoneNames
    ? originalBoneNames.map((n, i) => ({ name: n, idx: i + boneIndexOffset }))
    : skeleton.bones.map((bone, idx) => ({ name: bone.name, idx }));

  const nameToIndex = new Map<string, number>();
  nameSource.forEach(({ name, idx }) => {
    if (!nameToIndex.has(name)) nameToIndex.set(name, idx);
  });

  const map = new Map<number, number>();
  partBones.forEach((partBone, i) => {
    const idx = nameToIndex.get(partBone.name);
    if (idx !== undefined) map.set(i, idx);
  });
  return map;
}

// --- Construção de SkinnedMesh ---
export function buildSkinnedMesh(
  bmdMesh: BMDTextureMesh,
  skeleton: THREE.Skeleton,
  boneIndexOffset: number,
  meshName: string,
  boneIndexMap?: Map<number, number>,
): THREE.SkinnedMesh {
  const resolveBoneIndex = (node: number): number => {
    const mapped = boneIndexMap?.get(node);
    if (mapped !== undefined) return mapped;
    const fallback = node + boneIndexOffset;
    return fallback >= 0 && fallback < skeleton.bones.length ? fallback : 0;
  };

  const geometry = new THREE.BufferGeometry();
  const { positions, normals, uvs, skinIndices, skinWeights } =
    extractGeometry(bmdMesh, resolveBoneIndex);

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  const material = new THREE.MeshPhongMaterial({
    color: 0xcccccc,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.name = meshName;
  mesh.userData.texturePath = bmdMesh.texturePath;
  mesh.bind(skeleton);
  return mesh;
}

// --- Resolução de textura ---
const TEXTURE_SEARCH_ROOTS = ['/data/Player/', '/data/Item/'];

function textureExtensionAlternatives(fileName: string): string[] {
  const dot = fileName.lastIndexOf('.');
  if (dot === -1) return [fileName];
  const base = fileName.slice(0, dot);
  const ext = fileName.slice(dot + 1);
  const exts = new Set([ext, ext.toLowerCase(), ext.toUpperCase()]);
  if (/^(jpe?g|png)$/i.test(ext)) {
    exts.add('OZJ');
    exts.add('ozj');
  }
  if (/^tga$/i.test(ext)) {
    exts.add('OZT');
    exts.add('ozt');
  }
  return [...exts].map((e) => `${base}.${e}`);
}

export function resolveTextureCandidates(
  baseUrl: string,
  texturePath: string,
): string[] {
  const cleaned = texturePath.replace(/\\/g, '/').trim();
  if (!cleaned) return [];
  if (/^https?:\/\//i.test(cleaned)) return [cleaned];
  const candidates: string[] = [];
  const seen = new Set<string>();
  const add = (path: string) => {
    if (!seen.has(path)) { seen.add(path); candidates.push(path); }
  };
  const fileName = cleaned.split('/').pop()!;
  const subDir = cleaned.includes('/')
    ? cleaned.slice(0, cleaned.lastIndexOf('/') + 1)
    : '';
  if (cleaned.startsWith('/')) {
    for (const alt of textureExtensionAlternatives(fileName)) add(subDir + alt);
    return candidates;
  }
  const modelDir = baseUrl.slice(0, baseUrl.lastIndexOf('/') + 1);
  for (const alt of textureExtensionAlternatives(fileName))
    add(modelDir + subDir + alt);
  for (const root of TEXTURE_SEARCH_ROOTS) {
    for (const alt of textureExtensionAlternatives(fileName)) add(root + alt);
  }
  return candidates;
}

// --- Loader principal ---
export interface BMDLoadResult {
  group: THREE.Group;
  skeleton: THREE.Skeleton;
  bmdBones: THREE.Bone[];
  boneIndexOffset: number;
  requiredTextures: string[];
  originalBoneNames: string[];
}

export class BMDLoader {
  public async load(bmdBuffer: ArrayBuffer): Promise<BMDLoadResult> {
    const bmd = this.parse(bmdBuffer);
    const requiredTextures = [...new Set(bmd.meshes.map((m) => m.texturePath))];
    const group = new THREE.Group();
    group.name = bmd.name;

    // 1. Criar bones com bind pose LOCAL
    const bmdBones: THREE.Bone[] = bmd.bones.map((bmdBone) => {
      const bone = new THREE.Bone();
      bone.name = bmdBone.name;
      if (!bmdBone.isDummy && bmdBone.matrixes?.length > 0) {
        const bind = bmdBone.matrixes[0];
        const p = bind.position[0] ?? { x: 0, y: 0, z: 0 };
        const q = bind.quaternion[0] ?? { x: 0, y: 0, z: 0, w: 1 };
        bone.position.set(p.x, p.y, p.z);
        bone.quaternion.set(q.x, q.y, q.z, q.w);
      }
      return bone;
    });

    // Deduplicação de nomes
    const usedNames = new Set<string>();
    for (const bone of bmdBones) {
      const baseName = bone.name;
      if (usedNames.has(bone.name)) {
        let suffix = 1;
        while (usedNames.has(`${baseName}_${suffix}`)) suffix++;
        bone.name = `${baseName}_${suffix}`;
      }
      usedNames.add(bone.name);
    }

    // Hierarquia de pais
    const rootBones: THREE.Bone[] = [];
    bmdBones.forEach((bone, i) => {
      const parentIdx = bmd.bones[i].parent;
      if (parentIdx >= 0 && parentIdx < bmdBones.length) {
        bmdBones[parentIdx].add(bone);
      } else {
        rootBones.push(bone);
      }
    });

    let skeletonBones: THREE.Bone[];
    let boneIndexOffset = 0;
    if (rootBones.length > 1) {
      const armature = new THREE.Bone();
      armature.name = 'Armature';
      rootBones.forEach((rb) => armature.add(rb));
      group.add(armature);
      skeletonBones = [armature, ...bmdBones];
      boneIndexOffset = 1;
    } else {
      rootBones.forEach((rootBone) => group.add(rootBone));
      skeletonBones = bmdBones;
    }

    const skeleton = new THREE.Skeleton(skeletonBones);

    // SkinnedMesh
    bmd.meshes.forEach((bmdMesh, i) => {
      const mesh = buildSkinnedMesh(bmdMesh, skeleton, boneIndexOffset, `mesh_${i}`);
      group.add(mesh);
    });

    // Bind pose
    bmd.bones.forEach((bmdBone, i) => {
      if (bmdBone.isDummy || !bmdBone.matrixes?.length) return;
      const bind = bmdBone.matrixes[0];
      const p = bind.position[0] ?? { x: 0, y: 0, z: 0 };
      const q = bind.quaternion[0] ?? { x: 0, y: 0, z: 0, w: 1 };
      const bone = bmdBones[i];
      bone.position.set(p.x, p.y, p.z);
      bone.quaternion.set(q.x, q.y, q.z, q.w);
    });

    if (boneIndexOffset > 0) {
      skeletonBones[0].updateMatrixWorld(true);
    } else {
      skeletonBones.forEach((bone) => {
        if (!bone.parent) bone.updateMatrixWorld(true);
      });
    }

    group.userData.bmdBones = bmdBones;

    const animations = this.createAnimations(bmd, bmdBones);
    if (animations.length > 0) group.animations = animations;
    // Rotacao sera aplicada no CharacterPreview, nao aqui
    const originalBoneNames = bmd.bones.map((b) => b.name);
    return { group, skeleton, bmdBones, boneIndexOffset, requiredTextures, originalBoneNames };
  }

  // --- Parse BMD ---
  public parse(buffer: ArrayBuffer, options?: BMDParseOptions): BMD {
    const work = buffer.slice(0);
    const view = new DataView(work);
    const id = new TextDecoder('ascii').decode(work.slice(0, 3));
    if (id !== 'BMD') throw new Error('Invalid BMD header');
    const version = view.getUint8(3);

    let dataOffset = 4;
    if (version === 12 || version === 15) {
      const size = view.getInt32(4, true);
      const enc = new Uint8Array(work, 8, size);
      const dec = version === 12 ? decryptFileCryptor(enc) : decryptBmdLea(enc);
      new Uint8Array(work, 8, size).set(dec);
      dataOffset = 8;
    }

    let off = dataOffset;
    const readS16 = () => { const v = view.getInt16(off, true); off += 2; return v; };
    const readU16 = () => { const v = view.getUint16(off, true); off += 2; return v; };
    const readF32 = () => { const v = view.getFloat32(off, true); off += 4; return v; };

    const name = readStringFromDataView(view, off, 32); off += 32;
    const meshCount = readU16();
    const boneCount = readU16();
    const actionCount = readU16();
    const bmd: BMD = { version, name, meshes: [], bones: [], actions: [] };

    for (let m = 0; m < meshCount; m++) {
      const numVertices = readS16();
      const numNormals = readS16();
      const numTexCoords = readS16();
      const numTriangles = readS16();
      const textureIndex = readS16();

      const vertsRes = readStructArray<{ node: number; x: number; y: number; z: number }>(
        view, VERTEX_LAYOUT, off, numVertices,
      );
      if (!vertsRes) break;
      off = vertsRes.newOffset;
      const vertices = vertsRes.data.map((v) => ({
        node: v.node,
        position: { x: v.x, y: v.y, z: v.z },
      }));

      const normsRes = readStructArray<{
        node: number; nx: number; ny: number; nz: number; bindVertex: number;
      }>(view, NORMAL_LAYOUT, off, numNormals);
      if (!normsRes) break;
      off = normsRes.newOffset;
      const normals = normsRes.data.map((n) => ({
        node: n.node,
        normal: { x: n.nx, y: n.ny, z: n.nz },
        bindVertex: n.bindVertex,
      }));

      const texRes = readStructArray<{ u: number; v: number }>(
        view, TEXCOORD_LAYOUT, off, numTexCoords,
      );
      if (!texRes) break;
      off = texRes.newOffset;
      const texCoords = texRes.data;

      const triangles: any[] = [];
      for (let t = 0; t < numTriangles; t++) {
        const start = off;
        triangles.push({
          polygon: view.getUint8(start),
          vertexIndex: [0, 1, 2, 3].map((i) => view.getInt16(start + 2 + i * 2, true)),
          normalIndex: [0, 1, 2, 3].map((i) => view.getInt16(start + 10 + i * 2, true)),
          texCoordIndex: [0, 1, 2, 3].map((i) => view.getInt16(start + 18 + i * 2, true)),
        });
        off += 64;
      }

      const texturePath = readStringFromDataView(view, off, 32); off += 32;
      bmd.meshes.push({
        texture: textureIndex,
        numVertices, numNormals, numTexCoords, numTriangles,
        vertices, normals, texCoords, triangles, texturePath,
      });
    }

    for (let a = 0; a < actionCount; a++) {
      const numKeys = readS16();
      const lockPos = view.getUint8(off) > 0; off += 1;
      bmd.actions.push({
        numAnimationKeys: numKeys,
        lockPositions: lockPos,
        positions: [],
      });
      if (lockPos) {
        for (let k = 0; k < numKeys; k++) {
          bmd.actions[a].positions!.push({ x: readF32(), y: readF32(), z: readF32() });
        }
      }
    }

    for (let b = 0; b < boneCount; b++) {
      const isDummy = view.getUint8(off) > 0; off += 1;
      if (isDummy) {
        bmd.bones.push({ name: `dummy_${b}`, parent: -1, isDummy: true, matrixes: [] });
        continue;
      }

      const boneName = readStringFromDataView(view, off, 32); off += 32;
      const parent = readS16();
      const bone: BMDTextureBone = { name: boneName, parent, isDummy: false, matrixes: [] };

      for (let a = 0; a < actionCount; a++) {
        const keys = bmd.actions[a].numAnimationKeys;

        if (keys === 0) {
          if (!options?.meshesOnly) {
            bone.matrixes.push({
              position: [{ x: 0, y: 0, z: 0 }],
              rotation: [{ x: 0, y: 0, z: 0 }],
              quaternion: [{ x: 0, y: 0, z: 0, w: 1 }],
            });
          }
          continue;
        }

        // ─────────────────────────────────────────────────────
        // FIX CRÍTICO: meshesOnly deve pular position E rotation
        // Antes só pulava uma vez (keys * 12), corrompendo o offset
        // e causando parse errado dos bones → braços/cabeça errados
        // ─────────────────────────────────────────────────────
        if (options?.meshesOnly) {
          off += keys * 12; // pula position  (keys * 3 floats * 4 bytes)
          off += keys * 12; // pula rotation  (keys * 3 floats * 4 bytes)
          continue;
        }

        const mat: BMDBoneMatrix = { position: [], rotation: [], quaternion: [] };
        for (let k = 0; k < keys; k++) {
          mat.position.push({ x: readF32(), y: readF32(), z: readF32() });
        }
        for (let k = 0; k < keys; k++) {
          mat.rotation.push({ x: readF32(), y: readF32(), z: readF32() });
        }
        mat.rotation.forEach((r) => {
          const q = bmdAngleToQuaternion(r);
          mat.quaternion.push({ x: q.x, y: q.y, z: q.z, w: q.w });
        });
        bone.matrixes.push(mat);
      }

      bmd.bones.push(bone);
    }

    return bmd;
  }

  public createAnimations(bmd: BMD, bones: THREE.Bone[]): THREE.AnimationClip[] {
    const clips: THREE.AnimationClip[] = [];
    const FPS = 24;

    for (let a = 0; a < bmd.actions.length; a++) {
      const action = bmd.actions[a];
      if (action.numAnimationKeys <= 1) continue;
      const duration = (action.numAnimationKeys - 1) / FPS;
      const tracks: THREE.KeyframeTrack[] = [];

      for (let b = 0; b < bmd.bones.length; b++) {
        const bone = bones[b];
        if (!bone) continue;
        const bmdBone = bmd.bones[b];
        if (bmdBone.isDummy || !bmdBone.matrixes[a]) continue;
        const matrix = bmdBone.matrixes[a];
        const times: number[] = [];
        const positions: number[] = [];
        const quats: number[] = [];

        for (let k = 0; k < action.numAnimationKeys; k++) {
          times.push(k / FPS);
          const p = matrix.position[k];
          const q = matrix.quaternion[k];
          positions.push(p.x, p.y, p.z);
          quats.push(q.x, q.y, q.z, q.w);
        }

        tracks.push(new THREE.VectorKeyframeTrack(`${bone.name}.position`, times, positions));
        tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, times, quats));
      }

      if (tracks.length) {
        clips.push(new THREE.AnimationClip(`action_${a}`, duration, tracks));
      }
    }

    return clips;
  }
}

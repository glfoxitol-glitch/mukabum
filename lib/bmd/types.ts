// Tipos do formato BMD (modelos 3D do MU Online).
// Portado de xulek/muonline-bmd-viewer (src/types.ts).

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface BMDTriangle {
  polygon: number;
  vertexIndex: number[];
  normalIndex: number[];
  texCoordIndex: number[];
}

export interface BMDTextureVertex {
  node: number;
  position: Vector3;
}

export interface BMDTextureNormal {
  node: number;
  normal: Vector3;
  bindVertex: number;
}

export interface BMDTexCoord {
  u: number;
  v: number;
}

export interface BMDTextureMesh {
  texture: number;
  numVertices: number;
  numNormals: number;
  numTexCoords: number;
  numTriangles: number;
  vertices: BMDTextureVertex[];
  normals: BMDTextureNormal[];
  texCoords: BMDTexCoord[];
  triangles: BMDTriangle[];
  texturePath: string;
}

export interface BMDBoneMatrix {
  position: Vector3[];
  rotation: Vector3[];
  quaternion: Quaternion[];
}

export interface BMDTextureBone {
  name: string;
  parent: number;
  isDummy: boolean;
  matrixes: BMDBoneMatrix[];
}

export interface BMDTextureAction {
  numAnimationKeys: number;
  lockPositions: boolean;
  positions: Vector3[];
}

export interface BMD {
  version: number;
  name: string;
  meshes: BMDTextureMesh[];
  bones: BMDTextureBone[];
  actions: BMDTextureAction[];
}

export interface BMDParseOptions {
  /** Para de ler depois das malhas — pula ossos/animações (rápido, usado para partes de equipamento). */
  meshesOnly?: boolean;
  /** Lê só o frame 0 da action 0 de cada osso — pose base sem animações. */
  bindPoseOnly?: boolean;
}

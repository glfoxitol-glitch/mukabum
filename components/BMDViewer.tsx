'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BMDLoader, resolveTextureCandidates } from '@/lib/bmd/bmd-loader';
import { convertOzjToDataUrl } from '@/lib/bmd/ozj-loader';

export interface BMDViewerProps {
  /** URL do arquivo .bmd (ex.: "/data/Player/Class101/Class101.bmd"). */
  modelUrl: string;
  /** Altura do canvas em px. Largura acompanha o container (100%). */
  height?: number;
  /** Gira o modelo automaticamente quando o usuário não está interagindo. */
  autoRotate?: boolean;
  /** Cor de fundo da cena. */
  background?: string;
  className?: string;
}

/** Busca a primeira URL que responder OK dentre os candidatos, na ordem dada. */
async function fetchFirstAvailable(urls: string[]): Promise<{ url: string; buf: ArrayBuffer }> {
  const errors: string[] = [];

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) return { url, buf: await res.arrayBuffer() };
      errors.push(`${url} (${res.status})`);
    } catch (err) {
      errors.push(`${url} (${err instanceof Error ? err.message : 'erro de rede'})`);
    }
  }

  throw new Error(`Nenhuma textura encontrada. Tentativas: ${errors.join(', ')}`);
}

async function loadTextureDataUrl(candidateUrls: string[]): Promise<string> {
  const { url, buf } = await fetchFirstAvailable(candidateUrls);
  const ext = url.split('.').pop()?.toLowerCase();

  if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
    return URL.createObjectURL(new Blob([buf]));
  }
  // Sem hint: mesmo caminho (auto-detect, sem flip/padding POT) usado pela
  // referência (xulek/muonline-bmd-viewer) para texturas de malha 3D. O
  // caminho com hint 'ozj'/'ozt' é reservado lá só para preview isolado de
  // textura (img 2D), pareado com orientação diferente — não deve ser usado
  // aqui.
  return convertOzjToDataUrl(buf);
}

/**
 * Carrega e aplica as texturas requeridas às malhas informadas (escopadas, para
 * não cruzar texturas entre partes de equipamento com nomes de arquivo iguais
 * mas pastas diferentes — ver CharacterPreview).
 */
export async function applyTextures(baseUrl: string, roots: THREE.Object3D[], requiredTextures: string[]) {
  const textureLoader = new THREE.TextureLoader();

  await Promise.all(
    requiredTextures.map(async (texturePath) => {
      if (!texturePath) return;
      const candidateUrls = resolveTextureCandidates(baseUrl, texturePath);
      try {
        const dataUrl = await loadTextureDataUrl(candidateUrls);
        const texture = await textureLoader.loadAsync(dataUrl);
        texture.colorSpace = THREE.SRGBColorSpace;
        // Pareado com o decode sem hint em loadTextureDataUrl (ver comentário
        // lá): a referência sempre usa flipY=false + RepeatWrapping para
        // texturas de malha, independente do formato de origem.
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.flipY = false;

        for (const root of roots) {
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj.userData.texturePath === texturePath) {
              const material = obj.material as THREE.MeshPhongMaterial;
              material.map = texture;
              material.needsUpdate = true;
            }
          });
        }
      } catch (err) {
        console.warn(`BMDViewer: não foi possível carregar a textura "${texturePath}"`, err);
      }
    })
  );
}

/** Centraliza e ajusta a escala/posição da câmera para enquadrar um objeto. */
export function frameObject(object: THREE.Object3D, camera: THREE.PerspectiveCamera, controls: OrbitControls) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return;

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  object.position.x -= center.x;
  object.position.y -= box.min.y;
  object.position.z -= center.z;

  const radius = Math.max(size.length() * 0.5, 1);
  const distance = radius / Math.sin((camera.fov * Math.PI) / 360);

  camera.position.set(0, size.y * 0.5, distance * 1.15);
  camera.near = Math.max(distance / 100, 0.1);
  camera.far = distance * 100;
  camera.updateProjectionMatrix();

  controls.target.set(0, size.y * 0.5, 0);
  controls.update();
}

export default function BMDViewer({ modelUrl, height = 420, autoRotate = true, background = '#0a0a0f', className }: BMDViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);

    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 10000);
    camera.position.set(0, 80, 260);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 20;
    controls.maxDistance = 2000;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.4;

    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(10, 10, 10);
    scene.add(ambient, directional);

    const loader = new BMDLoader();
    let disposables: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(modelUrl);
        if (!res.ok) throw new Error(`Falha ao buscar modelo: ${modelUrl} (${res.status})`);
        const buffer = await res.arrayBuffer();

        const { group, requiredTextures } = await loader.load(buffer);
        if (disposed) return;

        scene.add(group);
        frameObject(group, camera, controls);

        group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            disposables.push({ geometry: obj.geometry, material: obj.material as THREE.Material });
          }
        });

        await applyTextures(modelUrl, [group], requiredTextures);
        if (disposed) return;
        setLoading(false);
      } catch (err) {
        if (disposed) return;
        console.error('BMDViewer: erro ao carregar modelo', err);
        setError(err instanceof Error ? err.message : 'Erro ao carregar modelo 3D');
        setLoading(false);
      }
    })();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      disposables.forEach(({ geometry, material }) => {
        geometry.dispose();
        const mat = material as THREE.MeshPhongMaterial;
        mat.map?.dispose();
        mat.dispose();
      });
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelUrl, background, autoRotate]);

  return (
    <div ref={containerRef} className={className} style={{ position: 'relative', width: '100%', height, borderRadius: 4, overflow: 'hidden' }}>
      {loading && !error && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--bone-dim, #989488)', fontSize: 13 }}>
          Carregando modelo 3D…
        </div>
      )}
      {error && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--crimson, #dc2626)', fontSize: 12, padding: 16, textAlign: 'center' }}>
          {error}
        </div>
      )}
    </div>
  );
}

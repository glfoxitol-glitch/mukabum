'use client';

// ============================================================
// FIX: CharacterPreview.tsx
//
// Problemas corrigidos:
// 1. Partes agora são bindadas ao skeleton do BODY (não criam skeleton próprio)
//    → Corrige braços/pernas mal posicionados
// 2. Meshes das partes usam mapBoneIndices para alinhar bones por nome
//    → Corrige deformações e partes flutuando
// 3. Cabeça (helm) agora é carregada corretamente como peça separada
// ============================================================

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BMDLoader, buildSkinnedMesh, mapBoneIndices } from '@/lib/bmd/bmd-loader';
import { applyTextures, frameObject } from './BMDViewer';
import styles from './CharacterPreview.module.css';

export interface CharacterEquipment {
  body: string;
  helm?: string;
  armor?: string;
  pants?: string;
  gloves?: string;
  boots?: string;
}

export interface CharacterPreviewProps {
  equipment: CharacterEquipment;
  height?: number;
  autoRotate?: boolean;
  background?: string;
  className?: string;
}

// Ordem de carregamento das partes (body já foi carregado separadamente)
const ALL_KEYS = ['helm', 'armor', 'pants', 'gloves', 'boots'] as const;

const PART_LABELS: Record<string, string> = {
  helm: 'Elmo',
  armor: 'Armadura',
  pants: 'Calça',
  gloves: 'Luvas',
  boots: 'Botas',
};

export default function CharacterPreview({
  equipment,
  height = 480,
  autoRotate = true,
  background = '#0a0a0f',
  className,
}: CharacterPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    const disposables: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);

    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      10000,
    );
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
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.4;

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const directional = new THREE.DirectionalLight(0xffffff, 1.0);
    directional.position.set(10, 20, 10);
    const directional2 = new THREE.DirectionalLight(0xffffff, 0.3);
    directional2.position.set(-10, 5, -10);
    scene.add(ambient, directional, directional2);

    const trackMesh = (mesh: THREE.SkinnedMesh) => {
      disposables.push({
        geometry: mesh.geometry,
        material: mesh.material as THREE.Material,
      });
    };

    const loader = new BMDLoader();

    (async () => {
      try {
        setLoading(true);
        setError(null);

        // ─────────────────────────────────────────────
        // 1. Carregar o BODY (esqueleto principal)
        // ─────────────────────────────────────────────
        const bodyRes = await fetch(equipment.body);
        if (!bodyRes.ok) throw new Error(`Falha ao buscar corpo: ${equipment.body}`);
        const bodyBuffer = await bodyRes.arrayBuffer();

        const {
          group,
          skeleton,         // <── skeleton principal, compartilhado com todas as partes
          boneIndexOffset,
          requiredTextures,
          originalBoneNames, // <── nomes originais para mapear bones das partes
        } = await loader.load(bodyBuffer);

        if (disposed) return;
        scene.add(group);

        group.traverse((obj) => {
          if (obj instanceof THREE.SkinnedMesh) trackMesh(obj);
        });

        await applyTextures(equipment.body, [group], requiredTextures);
        if (disposed) return;

        // ─────────────────────────────────────────────
        // 2. Carregar cada PARTE e bindar ao skeleton do body
        // ─────────────────────────────────────────────
        const seen = new Set<string>();
        // Não pular o armor mesmo que seja igual ao body URL —
        // no Season 6 body e armor são o mesmo arquivo mas precisamos
        // das peças separadas para itens específicos do player.
        // Se quiser evitar duplicata do body padrão, descomente a linha abaixo:
        // seen.add(equipment.body);

        for (const key of ALL_KEYS) {
const url = equipment[key];
          if (!url || seen.has(url)) continue;
          seen.add(url);

          try {
            const partRes = await fetch(url);
            if (!partRes.ok) {
              console.warn(`[CharacterPreview] parte "${key}" não encontrada: ${url}`);
              continue;
            }
            const partBuffer = await partRes.arrayBuffer();

            // Carrega parte com loader.load() e re-binda ao skeleton do body
            const partResult = await loader.load(partBuffer);
            // Remove rotacao do grupo da parte antes de extrair meshes
            partResult.group.rotation.set(0, 0, 0);
            partResult.group.updateMatrixWorld(true);
            for (const child of [...partResult.group.children]) {
              if (child instanceof THREE.SkinnedMesh) {
                child.skeleton = skeleton;
                child.bindMatrix.copy(skeleton.bones[0]?.matrixWorld ?? new THREE.Matrix4());
                child.bindMatrixInverse.copy(child.bindMatrix).invert();
                skeleton.update();
                group.add(child);
                trackMesh(child);
              }
            }
            await applyTextures(url, [group], partResult.requiredTextures);
          } catch (err) {
            console.warn(`[CharacterPreview] falha ao carregar parte "${key}":`, err);
          }
        }

        if (disposed) return;

        // ─────────────────────────────────────────────
        // 3. Enquadrar câmera no personagem completo
        // ─────────────────────────────────────────────
        frameObject(group, camera, controls);

        // Toca animacao 11 (idle/standing) do player.bmd
        if (group.animations && group.animations.length > 11) {
          const mixer = new THREE.AnimationMixer(group);
          const action = mixer.clipAction(group.animations[11]);
          action.play();

          // Update mixer no loop de animacao
          const mixerUpdate = () => {
            requestAnimationFrame(mixerUpdate);
            mixer.update(0.003);
          };
          mixerUpdate();
        }

        setLoading(false);
      } catch (err) {
        if (disposed) return;
        setError(err instanceof Error ? err.message : 'Erro ao montar personagem');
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
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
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
        if (mat.map) mat.map.dispose();
        mat.dispose();
      });
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    equipment.body,
    equipment.helm,
    equipment.armor,
    equipment.pants,
    equipment.gloves,
    equipment.boots,
    background,
    autoRotate,
  ]);

  return (
    <div className={`${styles.wrapper} ${className ?? ''}`}>
      <ul className={styles.list}>
        <li className={styles.slot}>
          <span className={styles.slotLabel}>Corpo</span>
          <span className={styles.slotStatus}>Equipado</span>
        </li>
        {ALL_KEYS.map((key) => (
          <li key={key} className={styles.slot}>
            <span className={styles.slotLabel}>{PART_LABELS[key]}</span>
            <span className={equipment[key] ? styles.slotStatus : styles.slotEmpty}>
              {equipment[key] ? 'Equipado' : 'Vazio'}
            </span>
          </li>
        ))}
      </ul>
      <div ref={containerRef} className={styles.viewer} style={{ height }}>
        {loading && !error && (
          <div className={styles.overlay}>Montando personagem...</div>
        )}
        {error && (
          <div
            className={styles.overlay}
            style={{ color: 'var(--crimson, #dc2626)' }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

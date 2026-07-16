'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Props {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}

// Canvas Three.js isolado em componente proprio para poder ser carregado
// via dynamic import com ssr:false e nunca ser montado no mobile.
export default function EpicHeroCanvas({ mouseRef }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.offsetWidth, canvas.offsetHeight);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, canvas.offsetWidth / canvas.offsetHeight, 0.1, 100);
    camera.position.set(0, 0, 5);

    /* Particulas */
    const COUNT = window.innerWidth < 768 ? 400 : 900;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);

    for (let i = 0; i < COUNT; i++) {
      const r = 4 + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i*3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i*3+1] = r * Math.sin(phi) * Math.sin(theta) * 0.4 - 1;
      pos[i*3+2] = r * Math.cos(phi);

      const t = Math.random();
      if (t < 0.4) { col[i*3]=0.13; col[i*3+1]=0.83; col[i*3+2]=0.93; }
      else if (t < 0.75) { col[i*3]=0.49; col[i*3+1]=0.23; col[i*3+2]=0.93; }
      else { col[i*3]=0.91; col[i*3+1]=0.72; col[i*3+2]=0.29; }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    /* Textura de sprite circular suave — sem ela, o GL_POINTS renderiza
       cada particula como um quadrado com bordas duras (efeito pixelado) */
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sctx = spriteCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
    const spriteTex = new THREE.CanvasTexture(spriteCanvas);

    const mat = new THREE.PointsMaterial({
      size: 0.055, vertexColors: true, transparent: true, opacity: 0.7,
      sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false,
      map: spriteTex, alphaMap: spriteTex,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    /* Aneis — radialSegments baixo (4) fazia o tubo do anel ficar
       facetado/quadrado (aparencia de "pixels" no brilho); 16 deixa redondo */
    function mkRing(r: number, color: number, opacity: number, thick: number) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(r, thick, 16, 120),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending })
      );
      m.rotation.x = Math.PI / 2.15;
      scene.add(m);
      return m;
    }

    const ring1 = mkRing(2.8, 0x7c3aed, 0.5, 0.008);
    const ring2 = mkRing(3.7, 0x22d3ee, 0.3, 0.005);
    const ring3 = mkRing(2.0, 0xe8b84b, 0.35, 0.006);

    /* Feixe — mesmo problema do anel: 6 lados deixava o cilindro
       com facetas visiveis em vez de um feixe de luz redondo e suave */
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.05, 9, 24),
      new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
    );
    scene.add(beam);

    const origPos = pos.slice();
    const posArr = (geo.attributes.position as THREE.BufferAttribute).array as Float32Array;
    let t = 0;

    function animate() {
      rafRef.current = requestAnimationFrame(animate);
      t += 0.006;

      for (let i = 0; i < COUNT; i++) {
        posArr[i*3] = origPos[i*3] + Math.sin(t * 0.7 + i * 0.3) * 0.1;
        posArr[i*3+1] = origPos[i*3+1] + Math.cos(t * 0.5 + i * 0.2) * 0.09;
        posArr[i*3+2] = origPos[i*3+2] + Math.sin(t * 0.6 + i * 0.4) * 0.07;
      }
      geo.attributes.position.needsUpdate = true;

      mat.opacity = 0.6 + Math.sin(t * 1.5) * 0.1;
      ring1.rotation.z += 0.003;
      ring2.rotation.z -= 0.002;
      ring3.rotation.z += 0.005;

      beam.scale.y = 0.7 + Math.sin(t * 3) * 0.3;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(t * 4) * 0.12;

      points.rotation.y = t * 0.04 + mouseRef.current.x * 0.1;
      points.rotation.x = mouseRef.current.y * 0.07;
      ring1.rotation.y = t * 0.02 + mouseRef.current.x * 0.04;

      renderer.render(scene, camera);
    }

    animate();

    const onResize = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      spriteTex.dispose();
      renderer.dispose();
    };
  }, [mouseRef]);

  return <canvas ref={canvasRef} className="epic-hero-canvas" />;
}

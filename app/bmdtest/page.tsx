"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function BMDTestHelm() {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const container = ref.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#222");

    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 10000);
    camera.position.set(0, 80, 300);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(10, 10, 10);
    scene.add(ambient, dir);

    (async () => {
      const { BMDLoader } = await import("@/lib/bmd/bmd-loader");
      const loader = new BMDLoader();

      // Load JUST HelmClass02 with full skeleton (not meshesOnly)
      const res = await fetch("/data/Player/HelmClass02.bmd");
      const buf = await res.arrayBuffer();
      const { group, skeleton } = await loader.load(buf);

      group.rotation.x = -Math.PI / 2;
      scene.add(group);

      console.log("HelmClass02 skeleton bones:", skeleton.bones.length);
      console.log("HelmClass02 meshes in group:", group.children.length);
    })();

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={ref} style={{ width: "100%", height: "100vh", background: "#222" }} />;
}

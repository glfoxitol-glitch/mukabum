'use client';

import { useEffect, useState } from 'react';

export default function BMDDebugPage() {
  const [info, setInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { BMDLoader } = await import('@/lib/bmd/bmd-loader');
        
        const loader = new BMDLoader();
        
        const playerRes = await fetch('/data/Player/Player.bmd');
        const playerBuf = await playerRes.arrayBuffer();
        
        let playerInfo: any = {};
        try {
          const bmd = loader.parse(playerBuf);
          playerInfo = {
            name: bmd.name,
            meshCount: bmd.meshes.length,
            boneCount: bmd.bones.length,
            actionCount: bmd.actions.length,
            meshes: bmd.meshes.map((m, i) => ({
              i,
              verts: m.vertices.length,
              tris: m.triangles.length,
              tex: m.texturePath,
              nodeRange: [
                Math.min(...m.vertices.map((v: any) => v.node)),
                Math.max(...m.vertices.map((v: any) => v.node))
              ]
            })),
            bones: bmd.bones.filter((b: any) => !b.isDummy).map((b: any) => b.name).slice(0, 10)
          };
        } catch(e: any) {
          playerInfo = { error: e.message };
        }
        
        const armorRes = await fetch('/data/Player/ArmorClass02.bmd');
        const armorBuf = await armorRes.arrayBuffer();
        
        let armorInfo: any = {};
        try {
          const bmd = loader.parse(armorBuf, { meshesOnly: true });
          armorInfo = {
            name: bmd.name,
            meshCount: bmd.meshes.length,
            boneCount: bmd.bones.length,
            meshes: bmd.meshes.map((m, i) => ({
              i,
              verts: m.vertices.length,
              tris: m.triangles.length,
              tex: m.texturePath,
              nodeRange: [
                Math.min(...m.vertices.map((v: any) => v.node)),
                Math.max(...m.vertices.map((v: any) => v.node))
              ]
            })),
            bones: bmd.bones.filter((b: any) => !b.isDummy).map((b: any) => b.name)
          };
        } catch(e: any) {
          armorInfo = { error: e.message };
        }
        
        setInfo({ player: playerInfo, armor: armorInfo });
      } catch(e: any) {
        setError(e.message);
      }
    })();
  }, []);

  return (
    <div style={{ padding: 20, color: '#e8e0d8', background: '#0a0a0f', fontFamily: 'monospace', fontSize: 12, minHeight: '100vh' }}>
      <h1>BMD Debug</h1>
      {error && <div style={{ color: 'red' }}>Error: {error}</div>}
      {info && (
        <>
          <h2>Player.bmd</h2>
          <pre>{JSON.stringify(info.player, null, 2)}</pre>
          <h2>ArmorClass02.bmd</h2>
          <pre>{JSON.stringify(info.armor, null, 2)}</pre>
        </>
      )}
    </div>
  );
}

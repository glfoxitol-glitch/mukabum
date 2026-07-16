'use client';

import { useEffect, useState } from 'react';

export default function BoneMapDebug() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { BMDLoader, mapBoneIndices } = await import('@/lib/bmd/bmd-loader');
        const loader = new BMDLoader();

        const bodyRes = await fetch('/data/Player/ArmorClass02.bmd');
        const bodyBuf = await bodyRes.arrayBuffer();
        const { skeleton, bmdBones } = await loader.load(bodyBuf);

        const partRes = await fetch('/data/Player/BootClass02.bmd');
        const partBuf = await partRes.arrayBuffer();
        const partBmd = loader.parse(partBuf, { meshesOnly: true });

        const skeletonNames = skeleton.bones.map(b => b.name);
        const partBoneNames = partBmd.bones.filter((b: any) => !b.isDummy).map((b: any) => b.name);
        const boneMap = mapBoneIndices(partBmd.bones, skeleton);

        const bootMesh = partBmd.meshes[0];
        const vertexNodes = [...new Set(bootMesh.vertices.map((v: any) => v.node))].sort((a: number, b: number) => a - b);

        const nodeMapping = vertexNodes.map((node: number) => {
          const partBone = partBmd.bones[node];
          const partBoneName = partBone?.isDummy ? 'DUMMY' : (partBone?.name || 'N/A');
          const skeletonIdx = boneMap.get(node);
          const skeletonBoneName = skeletonIdx !== undefined ? (skeleton.bones[skeletonIdx]?.name || 'N/A') : 'NOT_MAPPED';
          return { node, partBoneName, skeletonIdx, skeletonBoneName };
        });

        const mapArray: any[] = [];
        boneMap.forEach((v, k) => { mapArray.push({ partIdx: k, skeletonIdx: v }); });

        setData({
          skeletonCount: skeleton.bones.length,
          partBonesCount: partBmd.bones.length,
          partRealBones: partBmd.bones.filter((b: any) => !b.isDummy).length,
          skeletonNames,
          partBoneNames,
          mapArray,
          vertexNodes,
          nodeMapping
        });
      } catch (e: any) {
        setError(e.message);
      }
    })();
  }, []);

  if (error) return <div style={{padding:20,color:'red',background:'#0a0a0f',fontFamily:'monospace'}}><h1>Error</h1><pre>{error}</pre></div>;
  if (!data) return <div style={{padding:20,color:'#e8e0d8',background:'#0a0a0f',fontFamily:'monospace'}}>Loading...</div>;

  const rows = data.nodeMapping.map((n: any) => {
    const bg = n.skeletonIdx === undefined ? 'darkred' : '#003300';
    return `<tr style="background:${bg}"><td>${n.node}</td><td>${n.partBoneName}</td><td>${n.skeletonIdx !== undefined ? n.skeletonIdx : 'X'}</td><td>${n.skeletonBoneName}</td></tr>`;
  }).join('\n');

  return (
    <div style={{padding:20,color:'#e8e0d8',background:'#0a0a0f',fontFamily:'monospace',fontSize:11,minHeight:'100vh'}}>
      <h1>Bone Map Debug</h1>
      <p>Skeleton bones: {data.skeletonCount} | Part bones: {data.partBonesCount} ({data.partRealBones} real) | Map entries: {data.mapArray.length}</p>
      <h2>Skeleton bone names</h2>
      <pre>{data.skeletonNames.join('\n')}</pre>
      <h2>Part bone names</h2>
      <pre>{data.partBoneNames.join('\n')}</pre>
      <h2>Vertex nodes (Boot)</h2>
      <pre>{JSON.stringify(data.vertexNodes)}</pre>
      <h2>Node mapping</h2>
      <table border={1} style={{borderCollapse:'collapse',fontSize:10}}>
        <tr><th>Node</th><th>Part Bone Name</th><th>Skeleton Idx</th><th>Skeleton Bone</th></tr>
        <tr><td colSpan={4}>{rows}</td></tr>
      </table>
    </div>
  );
}

'use client';

import dynamic from 'next/dynamic';

const MUCharacters = dynamic(() => import('./MUCharacters'), { ssr: false });
const Embers = dynamic(() => import('./Embers'), { ssr: false });
const DragonFamiliar = dynamic(() => import('./DragonFamiliar'), { ssr: false });
const SiteAnimations = dynamic(() => import('./SiteAnimations'), { ssr: false });

export default function HeavyEffectsWrapper() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <MUCharacters />
      <Embers />
      <DragonFamiliar />
      <SiteAnimations />
    </div>
  );
}

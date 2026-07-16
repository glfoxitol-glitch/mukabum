'use client';

import { useEffect, useRef } from 'react';
import { useIsMobile } from '@/lib/detect-mobile';

export default function Embers() {
  const ref = useRef<HTMLDivElement>(null);
  // 28 particulas com animacao continua sao pesadas pra CPU/GPU de celular —
  // desligadas no mobile, igual ao MUCharacters/DragonFamiliar.
  const isMobileView = useIsMobile();

  useEffect(() => {
    if (isMobileView) return;
    const container = ref.current;
    if (!container) return;
    const dots: HTMLDivElement[] = [];
    for (let i = 0; i < 28; i++) {
      const d = document.createElement('div');
      d.className = 'ember-dot';
      d.style.left = Math.random() * 100 + 'vw';
      d.style.animationDuration = 6 + Math.random() * 8 + 's';
      d.style.animationDelay = Math.random() * 10 + 's';
      container.appendChild(d);
      dots.push(d);
    }
    return () => {
      dots.forEach((d) => d.remove());
    };
  }, [isMobileView]);

  if (isMobileView) return null;

  return <div className="embers" ref={ref}></div>;
}

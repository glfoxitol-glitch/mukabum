'use client';

import { useEffect, useRef, useState } from 'react';

// Wallpapers hospedados externamente.
// Se algum falhar no carregamento, o fallback é a imagem local hero-art.png.
const SLIDES = [
  {
    url: 'https://images6.alphacoders.com/364/364832.jpg',
    label: 'Dark Knight',
  },
  {
    url: 'https://images2.alphacoders.com/658/658558.jpg',
    label: 'MU Fantasy',
  },
  {
    url: 'https://images.alphacoders.com/736/736591.jpg',
    label: 'Battle',
  },
  {
    url: 'https://images3.alphacoders.com/736/736589.jpg',
    label: 'Arena',
  },
  {
    url: 'https://images4.alphacoders.com/736/736590.jpg',
    label: 'Castle Siege',
  },
];

const DURATION = 12000; // ms por slide
const TRANSITION = 1200; // ms de cross-fade

export default function HeroSlideshow() {
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function advance() {
    setActive((cur) => {
      setPrev(cur);
      return (cur + 1) % SLIDES.length;
    });
  }

  useEffect(() => {
    timerRef.current = setTimeout(advance, DURATION);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active]);

  // Limpa o "prev" depois da transição para não manter 2 imagens renderizadas
  useEffect(() => {
    if (prev === null) return;
    const t = setTimeout(() => setPrev(null), TRANSITION + 100);
    return () => clearTimeout(t);
  }, [prev]);

  function bgFor(idx: number): string {
    if (failed.has(idx)) return "url('/images/hero-art.png')";
    return `url('${SLIDES[idx].url}')`;
  }

  return (
    <>
      {/* Camada de slides com cross-fade */}
      <div className="hero-slideshow" aria-hidden="true">
        {/* Slide anterior — sai */}
        {prev !== null && (
          <div
            key={`prev-${prev}`}
            className="hero-slide hero-slide-out"
            style={{ backgroundImage: bgFor(prev) }}
          />
        )}
        {/* Slide atual — entra */}
        <div
          key={`active-${active}`}
          className="hero-slide hero-slide-in"
          style={{ backgroundImage: bgFor(active) }}
          onError={() => setFailed((f) => new Set(f).add(active))}
        />
        {/* Overlays de profundidade */}
        <div className="hero-slide-overlay-top" />
        <div className="hero-slide-overlay-bottom" />
        <div className="hero-slide-vignette" />
      </div>

      {/* Indicadores de progresso */}
      <div className="hero-slide-dots" aria-label="Indicadores de slide">
        {SLIDES.map((s, i) => (
          <button
            key={i}
            className={`hero-slide-dot ${i === active ? 'active' : ''}`}
            onClick={() => {
              if (timerRef.current) clearTimeout(timerRef.current);
              setPrev(active);
              setActive(i);
            }}
            aria-label={s.label}
          />
        ))}
      </div>
    </>
  );
}

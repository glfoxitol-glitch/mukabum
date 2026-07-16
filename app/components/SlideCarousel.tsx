'use client';

import { useEffect, useState } from 'react';
import type { Slide } from '@/lib/data';

export default function SlideCarousel({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  function go(delta: number) {
    setActive((prev) => (prev + delta + slides.length) % slides.length);
  }

  return (
    <div className="slide-carousel">
      {slides.map((s, i) => (
        <a
          href={s.url || '#'}
          key={s.id}
          className={`slide-carousel-item ${i === active ? 'active' : ''}`}
          style={s.image ? { backgroundImage: `url('${s.image}')` } : undefined}
        >
          <div className="slide-carousel-shade"></div>
          <div className="slide-carousel-title carved">{s.title}</div>
        </a>
      ))}

      {slides.length > 1 && (
        <>
          <button className="slide-arrow left" onClick={() => go(-1)} aria-label="Anterior">‹</button>
          <button className="slide-arrow right" onClick={() => go(1)} aria-label="Próximo">›</button>
          <div className="slide-dots">
            {slides.map((_, i) => (
              <button
                key={i}
                className={`slide-dot ${i === active ? 'active' : ''}`}
                onClick={() => setActive(i)}
                aria-label={`Ir para slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

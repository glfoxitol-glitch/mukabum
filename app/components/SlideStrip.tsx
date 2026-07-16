import type { Slide } from '@/lib/data';

export default function SlideStrip({ slides }: { slides: Slide[] }) {
  if (slides.length === 0) return null;

  return (
    <div className="slide-strip">
      {slides.map((s) => (
        <a
          href={s.url || '#'}
          key={s.id}
          className="slide-strip-item"
          style={s.image ? { backgroundImage: `url('${s.image}')` } : undefined}
        >
          <div className="slide-strip-shade"></div>
          <span className="slide-strip-title">{s.title}</span>
        </a>
      ))}
    </div>
  );
}

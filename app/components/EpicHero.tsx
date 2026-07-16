'use client';
import { useEffect, useRef, useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import MuKaBumLogo from './MuKaBumLogo';
import { useIsMobile } from '@/lib/detect-mobile';

// Three.js so' carrega no bundle e so' monta quando renderizado (desktop) —
// no mobile o import nem acontece, economizando download/parse/GPU.
const EpicHeroCanvas = dynamic(() => import('./EpicHeroCanvas'), { ssr: false });

interface Stats { totalAccounts: number; online: boolean; }
interface HeroContent {
  titulo?: string;
  subtitulo: string;
  botaoTexto: string;
  botaoLink: string;
  imagem?: string;
}
interface Props { stats: Stats; hero?: HeroContent; }

const BOLTS = [
  { left:'8%',  top:'5%',  h:'50%', dur:6,  delay:0,   skew:'-8deg'  },
  { left:'22%', top:'3%',  h:'58%', dur:9,  delay:2.2, skew:'5deg'   },
  { left:'55%', top:'8%',  h:'44%', dur:7,  delay:1.4, skew:'-12deg' },
  { left:'72%', top:'2%',  h:'62%', dur:11, delay:3.6, skew:'9deg'   },
  { left:'88%', top:'12%', h:'38%', dur:8,  delay:0.8, skew:'-5deg'  },
];

const RUNES = ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ','ᚺ','ᚾ','ᛁ','ᛃ','ᛇ','ᛈ'];

const ENERGY_LINES = [
  { top:'18%', dur:7,  delay:0   },
  { top:'34%', dur:9,  delay:2.4 },
  { top:'52%', dur:8,  delay:1.2 },
  { top:'68%', dur:10, delay:3.6 },
  { top:'82%', dur:7.5,delay:0.8 },
];

export default function EpicHero({ stats, hero }: Props) {
  const bgRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  const isMobileView = useIsMobile();

  useEffect(() => {
    setLoaded(true);
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    mouseRef.current = { x: nx, y: ny };
    if (bgRef.current) {
      bgRef.current.style.transform = `translate(${nx * -10}px, ${ny * -8}px) scale(1.02)`;
    }
  }, []);

  const runes = RUNES.map((ch, i) => ({
    ch, left: `${4 + i * 6.8}%`, top: `${18 + Math.sin(i * 1.1) * 32}%`,
    dur: 4 + (i % 3) * 1.5, delay: (i * 0.4) % 3.5,
  }));

  return (
    <section className="epic-hero" onMouseMove={onMouseMove}>
      {/* Background image */}
      <div ref={bgRef} className="epic-hero-bg" style={hero?.imagem ? { backgroundImage: `url('${hero.imagem}')` } : undefined} />

      {/* Canvas Three.js — apenas desktop */}
      {!isMobileView && <EpicHeroCanvas mouseRef={mouseRef} />}

      {/* Lightning bolts — apenas desktop */}
      {!isMobileView && (
        <div className="epic-bolts" aria-hidden="true">
          {BOLTS.map((b, i) => (
            <div key={i} className="epic-bolt" style={{
              left: b.left, top: b.top, height: b.h,
              animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s`,
              transform: `skewX(${b.skew})`,
            }} />
          ))}
        </div>
      )}

      {/* Runas flutuantes — apenas desktop */}
      {!isMobileView && runes.map((r, i) => (
        <div key={i} className="epic-rune" style={{
          left: r.left, top: r.top,
          animationDuration: `${r.dur}s`, animationDelay: `${r.delay}s`,
        }}>
          {r.ch}
        </div>
      ))}

      {/* Linhas de energia magica — apenas desktop */}
      {!isMobileView && (
        <div className="epic-energy-lines" aria-hidden="true">
          {ENERGY_LINES.map((l, i) => (
            <div key={i} className="epic-energy-line" style={{
              top: l.top, animationDuration: `${l.dur}s`, animationDelay: `${l.delay}s`,
            }} />
          ))}
        </div>
      )}

      {/* Conteudo */}
      <div className="epic-content">
        <div className="epic-badge">
          <span className="epic-diamond" />
          Season 6 · Takumi
          <span className="epic-diamond" />
        </div>

        <div className="epic-logo-wrap">
          <MuKaBumLogo size={360} priority />
        </div>

        <p className="epic-slogan">Season 6 · Takumi</p>

        <p className="epic-sub">
          {hero?.subtitulo || 'PvP intenso, economia balanceada e eventos todos os dias.'}
        </p>

        <div className="epic-actions">
          <a href={hero?.botaoLink || '/cadastro'} className="epic-btn primary">{hero?.botaoTexto || 'Jogar Agora'}</a>
          <a href="/downloads" className="epic-btn ghost">Download do Cliente</a>
        </div>

        {loaded && (
          <div className="epic-stats">
            <div className="epic-stat">
              <span className="epic-stat-icon">👥</span>
              <span className="epic-stat-value">{stats.totalAccounts.toLocaleString('pt-BR')}</span>
              <span className="epic-stat-label">Contas</span>
            </div>
            <div className="epic-stat">
              <span className="epic-stat-icon" style={{ color: stats.online ? '#4ade80' : '#f87171' }}>
                {stats.online ? '🟢' : '🔴'}
              </span>
              <span className="epic-stat-value">{stats.online ? 'Online' : 'Offline'}</span>
              <span className="epic-stat-label">Servidor</span>
            </div>
            <div className="epic-stat">
              <span className="epic-stat-icon">⚡</span>
              <span className="epic-stat-value">999x</span>
              <span className="epic-stat-label">EXP</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

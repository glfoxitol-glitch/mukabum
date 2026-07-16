'use client';

import { useEffect, useState } from 'react';

// Data de estreia: 15 de Julho de 2026
const LAUNCH_DATE = new Date('2026-07-15T00:00:00-03:00').getTime();

function calcTimeLeft() {
  const now = Date.now();
  const diff = LAUNCH_DATE - now;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, launched: true };
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
    launched: false,
  };
}

export default function AppLoader({ onDone }: { onDone: () => void }) {
  const [time, setTime] = useState(calcTimeLeft);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(calcTimeLeft), 1000);
    return () => clearInterval(timer);
  }, []);

  function handleEnter(e: React.MouseEvent) {
    e.preventDefault();
    setClosing(true);
    setTimeout(() => onDone(), 500);
  }

  if (closing) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#08070a',
      fontFamily: "'Cinzel Decorative', serif",
      overflow: 'hidden',
    }}>
      <style>{`
        @keyframes loader-pulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
        @keyframes loader-glow { 0%,100%{filter:drop-shadow(0 0 20px rgba(255,90,31,0.4))} 50%{filter:drop-shadow(0 0 40px rgba(255,90,31,0.8))} }
        @keyframes loader-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        @keyframes loader-fade { to{opacity:0;transform:scale(1.05)} }
      `}</style>

      {/* Logo com brilho dourado */}
      <div style={{
        marginBottom: 32,
        animation: 'loader-float 3s ease-in-out infinite',
      }}>
        <svg viewBox="0 0 400 80" xmlns="http://www.w3.org/2000/svg" style={{ width: 320, height: 64 }}>
          <defs>
            <linearGradient id="lg-mu" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f2ece0" />
              <stop offset="50%" stopColor="#e8b84b" />
              <stop offset="100%" stopColor="#c8941a" />
            </linearGradient>
            <linearGradient id="lg-ka" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff8a4f" />
              <stop offset="100%" stopColor="#ff5a1f" />
            </linearGradient>
            <linearGradient id="lg-bum" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fdf6e8" />
              <stop offset="100%" stopColor="#e8b84b" />
            </linearGradient>
          </defs>
          <text x="30" y="52" fontFamily="'Cinzel Decorative', serif" fontSize="42" fontWeight="900" fill="url(#lg-mu)" filter="url(#glow-mu)">
            MU<tspan fill="url(#lg-ka)">KA</tspan><tspan fill="url(#lg-bum)">BUM</tspan>
          </text>
          <path d="M24,56 Q28,48 32,56 Q36,48 40,56" fill="none" stroke="#ff5a1f" strokeWidth="1.2" opacity="0.6">
            <animate attributeName="d" values="M24,56 Q28,48 32,56 Q36,48 40,56;M24,56 Q28,46 32,56 Q36,46 40,56;M24,56 Q28,48 32,56 Q36,48 40,56" dur="1.2s" repeatCount="indefinite" />
          </path>
        </svg>
      </div>

      <div style={{
        fontFamily: "'Rajdhani', sans-serif", fontSize: 14, fontWeight: 600,
        color: '#b8b0a3', letterSpacing: 6, textTransform: 'uppercase',
        marginBottom: 48,
      }}>
        Season 6 · Takumi
      </div>

      {time.launched ? (
        <div style={{
          fontFamily: "'Rajdhani', sans-serif", fontSize: 22, fontWeight: 700,
          color: '#4ade80', marginBottom: 40,
        }}>
          🎉 Servidor já está no ar!
        </div>
      ) : (
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            fontFamily: "'Rajdhani', sans-serif", fontSize: 13, fontWeight: 600,
            color: '#b8b0a3', letterSpacing: 4, textTransform: 'uppercase',
            marginBottom: 12,
          }}>
            Estreia em
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            {[
              { v: time.days, l: 'dias' },
              { v: time.hours, l: 'horas' },
              { v: time.minutes, l: 'min' },
              { v: time.seconds, l: 'seg' },
            ].map((item, i) => (
              <div key={i} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                minWidth: 64,
              }}>
                <div style={{
                  fontSize: 36, fontWeight: 700, color: '#f2ece0',
                  fontFamily: "'JetBrains Mono', monospace",
                  textShadow: '0 0 20px rgba(232,184,75,0.3)',
                  lineHeight: 1,
                  animation: 'loader-pulse 2s ease-in-out infinite',
                  animationDelay: `${i * 0.3}s`,
                }}>
                  {String(item.v).padStart(2, '0')}
                </div>
                <div style={{
                  fontFamily: "'Rajdhani', sans-serif", fontSize: 11, fontWeight: 600,
                  color: '#b8b0a3', letterSpacing: 2, textTransform: 'uppercase',
                  marginTop: 4,
                }}>
                  {item.l}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 32 }}>
        <a href="/cadastro" style={{
          display: 'inline-block', padding: '14px 32px',
          fontFamily: "'Cinzel Decorative', serif", fontWeight: 700, fontSize: 14,
          color: '#f2ece0',
          background: 'linear-gradient(135deg, #ff5a1f, #e8450f)',
          border: 'none', borderRadius: 4,
          textDecoration: 'none', letterSpacing: 1, textTransform: 'uppercase',
          boxShadow: '0 4px 20px rgba(255,90,31,0.3)',
          zIndex: 100000,
          position: 'relative',
        }}>
          Jogar Agora
        </a>
        <a href="/downloads" style={{
          display: 'inline-block', padding: '14px 32px',
          fontFamily: "'Cinzel Decorative', serif", fontWeight: 700, fontSize: 14,
          color: '#e8b84b',
          background: 'transparent',
          border: '1px solid rgba(232,184,75,0.3)', borderRadius: 4,
          textDecoration: 'none', letterSpacing: 1, textTransform: 'uppercase',
          zIndex: 100000,
          position: 'relative',
        }}>
          Download do Cliente
        </a>
      </div>

      <button onClick={handleEnter} style={{
        padding: '10px 28px',
        fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: 13,
        color: '#b8b0a3',
        background: 'transparent',
        border: '1px solid rgba(184,176,163,0.2)', borderRadius: 4,
        cursor: 'pointer', letterSpacing: 2, textTransform: 'uppercase',
        position: 'relative', zIndex: 100000,
      }}>
        Entrar no Site →
      </button>

      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
        background: 'rgba(255,255,255,0.05)',
      }}>
        <div style={{
          height: '100%',
          background: 'linear-gradient(90deg, #ff5a1f, #e8b84b, #22d3ee)',
          backgroundSize: '200% 100%',
          animation: 'loader-pulse 1.5s ease-in-out infinite',
        }} />
      </div>
    </div>
  );
}

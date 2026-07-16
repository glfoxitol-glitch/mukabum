'use client';

import { useState, useCallback, useEffect } from 'react';
import MuKaBumLogo from './MuKaBumLogo';

export default function AppLoaderWrapper() {
  const [visible, setVisible] = useState(true);
  const [isHome, setIsHome] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    setIsHome(window.location.pathname === '/');
  }, []);

  if (!isHome) return null;
  if (!visible) return null;

  return <AppLoaderContent closing={closing} onClose={() => { setClosing(true); setTimeout(() => setVisible(false), 500); }} />;
}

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

function AppLoaderContent({ closing, onClose }: { closing: boolean; onClose: () => void }) {
  const [time, setTime] = useState(calcTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => setTime(calcTimeLeft), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: '#08070a',
      fontFamily: "'Cinzel Decorative', serif",
      overflow: 'hidden',
      opacity: closing ? 0 : 1,
      transition: 'opacity 0.5s ease, transform 0.5s ease',
      transform: closing ? 'scale(1.05)' : 'scale(1)',
    }}>
      <style>{`
        @keyframes l-pulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
        @keyframes l-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
      `}</style>

      <div style={{ marginBottom: 32 }}>
        <MuKaBumLogo size={200} />
      </div>

      <div style={{
        fontFamily: "'Rajdhani', sans-serif", fontSize: 14, fontWeight: 600,
        color: '#b8b0a3', letterSpacing: 6, textTransform: 'uppercase',
        marginBottom: 48,
      }}>
        Season 6 · Takumi
      </div>

      {time.launched ? (
        <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 22, fontWeight: 700, color: '#4ade80', marginBottom: 40 }}>
          🎉 Servidor já está no ar!
        </div>
      ) : (
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 13, fontWeight: 600, color: '#b8b0a3', letterSpacing: 4, textTransform: 'uppercase', marginBottom: 12 }}>
            Estreia em
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            {[
              { v: time.days, l: 'dias' },
              { v: time.hours, l: 'horas' },
              { v: time.minutes, l: 'min' },
              { v: time.seconds, l: 'seg' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 64 }}>
                <div style={{
                  fontSize: 36, fontWeight: 700, color: '#f2ece0',
                  fontFamily: "'JetBrains Mono', monospace",
                  lineHeight: 1,
                  animation: 'l-pulse 2s ease-in-out infinite',
                  animationDelay: `${i * 0.3}s`,
                }}>
                  {String(item.v).padStart(2, '0')}
                </div>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 11, fontWeight: 600, color: '#b8b0a3', letterSpacing: 2, textTransform: 'uppercase', marginTop: 4 }}>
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
          position: 'relative', zIndex: 100000,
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
          position: 'relative', zIndex: 100000,
        }}>
          Download do Cliente
        </a>
      </div>

      <button onClick={onClose} style={{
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
    </div>
  );
}

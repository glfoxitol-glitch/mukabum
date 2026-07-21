'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Frame from './Frame';

type RouletteItem = {
  id: number;
  name: string;
  icon: string | null;
  rarity: string;
  coinType: string;
  coinAmount: number;
  probability: number;
};

type RouletteConfig = {
  id: number;
  name: string;
  description: string;
  price: number;
  coin: string;
  items: RouletteItem[];
};

const RARITY_COLORS: Record<string, string> = {
  legendary: '#ff5a1f',
  epic: '#a855f7',
  rare: '#22d3ee',
  common: '#b8b0a3',
};

const RARITY_LABELS: Record<string, string> = {
  legendary: 'Lendário',
  epic: 'Épico',
  rare: 'Raro',
  common: 'Comum',
};

export default function RouletteHome() {
  const [config, setConfig] = useState<RouletteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('session_token') : null;
    setLoggedIn(!!token);

    fetch('/api/roulette/config')
      .then(r => r.json())
      .then(d => setConfig(d.config))
      .catch(() => setConfig(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="sec-label" style={{ marginTop: 24 }}>
        <div className="bar"></div>
        <h2 className="rune">🎰 Roleta da Sorte</h2>
        <div className="rule"></div>
        <span className="diamond"></span>
      </div>
    );
  }

  if (!config) return null;

  // Ordena prêmios por raridade (lendário > épico > raro > comum)
  const rarityOrder = { legendary: 0, epic: 1, rare: 2, common: 3 };
  const sortedItems = [...config.items].sort((a, b) =>
    (rarityOrder[a.rarity as keyof typeof rarityOrder] ?? 4) - (rarityOrder[b.rarity as keyof typeof rarityOrder] ?? 4)
  );

  // Pega os 6 melhores prêmios
  const topPrizes = sortedItems.slice(0, 6);

  const handleSpinClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!loggedIn) {
      e.preventDefault();
      window.location.href = '/login';
    }
  };

  return (
    <>
      <div className="sec-label" style={{ marginTop: 24 }}>
        <div className="bar"></div>
        <h2 className="rune">🎰 Roleta da Sorte</h2>
        <div className="rule"></div>
        <span className="diamond"></span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 24 }}>
        {/* Card principal */}
        <Frame glow="gold" hoverable>
          <div style={{ padding: '8px 0' }}>
            <div className="rune" style={{ fontSize: 16, color: 'var(--gold)', marginBottom: 12 }}>
              Sua chance de ganhar!
            </div>
            <p style={{ color: 'var(--bone-dim)', fontSize: 13, lineHeight: 1.6, marginBottom: 16 }}>
              {config.description || 'Gire a roleta e concorra a prêmios incríveis! Cada giro custa uma moeda e pode render bens valiosos.'}
            </p>

            <div style={{
              background: 'rgba(232,184,75,0.08)',
              border: '1px solid rgba(232,184,75,0.2)',
              borderRadius: 6,
              padding: 12,
              marginBottom: 16,
            }}>
              <div style={{ fontSize: 11, color: 'var(--bone-dim)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                Custo por giro
              </div>
              <div className="rune" style={{ fontSize: 18, color: 'var(--gold)' }}>
                {config.price} {config.coin || 'WCoinC'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 11, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1 }}>
                ✨ Raros de ganhar:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {topPrizes.slice(0, 3).map((item) => (
                  <div key={item.id} style={{
                    fontSize: 12,
                    color: RARITY_COLORS[item.rarity] || 'var(--bone-dim)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    <span style={{ fontSize: 10, opacity: 0.6 }}>★</span>
                    <span>{item.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/minha-conta/roleta"
              onClick={handleSpinClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                width: '100%',
                marginTop: 16,
                padding: '12px 20px',
                borderRadius: 3,
                fontWeight: 700,
                fontSize: 14,
                background: 'linear-gradient(135deg, var(--gold), #d4a147)',
                color: 'var(--void)',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                transition: 'filter 0.3s ease',
              }}
              className="rune"
            >
              🎰 Girar Agora
            </Link>
            <div style={{ fontSize: 10, color: 'var(--bone-dim)', textAlign: 'center', marginTop: 8 }}>
              {loggedIn ? 'Tente sua sorte!' : 'Faça login para girar'}
            </div>
          </div>
        </Frame>

        {/* Card dos prêmios */}
        <Frame glow="ember" hoverable>
          <div style={{ padding: '8px 0' }}>
            <div className="rune" style={{ fontSize: 16, color: 'var(--ember)', marginBottom: 12 }}>
              Prêmios em Destaque
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topPrizes.map((item) => (
                <div key={item.id} style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  background: `${RARITY_COLORS[item.rarity] || 'var(--bone-dim)'}12`,
                  border: `1px solid ${RARITY_COLORS[item.rarity] || 'var(--bone-dim)'}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                  <div>
                    <div style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: RARITY_COLORS[item.rarity] || 'var(--bone)',
                      marginBottom: 2,
                    }}>
                      {item.name}
                    </div>
                    <div style={{
                      fontSize: 10,
                      color: 'var(--bone-dim)',
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                    }}>
                      {RARITY_LABELS[item.rarity] || item.rarity}
                    </div>
                  </div>
                  <div style={{
                    fontSize: 11,
                    color: 'var(--bone-dim)',
                    textAlign: 'right',
                  }}>
                    <div style={{ color: 'var(--gold)', fontWeight: 600 }}>
                      +{item.coinAmount}
                    </div>
                    <div style={{ fontSize: 9, marginTop: 2 }}>
                      {item.coinType}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid rgba(255,255,255,0.05)',
              fontSize: 11,
              color: 'var(--bone-dim)',
              textAlign: 'center',
            }}>
              Total de {config.items.length} prêmios disponíveis
            </div>
          </div>
        </Frame>
      </div>
    </>
  );
}

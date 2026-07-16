'use client';

import { useEffect, useState } from 'react';

type RouletteConfig = {
  probLendario: number;
  probEpico: number;
  probRaro: number;
  probComum: number;
  custo: number;
  moeda: string;
  duracao: number;
  premios: Record<string, { nome: string; section: number; index: number; coin_value: number }[]>;
};

type SpinResult = {
  premio: string;
  raridade: string;
};

type HistoryItem = {
  premio: string;
  raridade: string;
  custo: number;
  created_at: string;
};

const MOEDA_LABEL: Record<string, string> = {
  WCoinC: 'WCoin C',
  WCoinP: 'WCoin P',
  GoblinPoint: 'Goblin Point',
};

const RARITY_COLORS: Record<string, string> = {
  lendario: '#ff5a1f',
  epico: '#a855f7',
  raro: '#22d3ee',
  comum: '#b8b0a3',
};

export default function RoletaPage() {
  const [config, setConfig] = useState<RouletteConfig | null>(null);
  const [saldo, setSaldo] = useState(0);
  const [girando, setGirando] = useState(false);
  const [resultado, setResultado] = useState<SpinResult | null>(null);
  const [historico, setHistorico] = useState<HistoryItem[]>([]);
  const [erro, setErro] = useState('');
  const [angulo, setAngulo] = useState(0);
  const [saldoMoeda, setSaldoMoeda] = useState(0);

  const token = typeof window !== 'undefined' ? localStorage.getItem('session_token') : null;

  useEffect(() => {
    fetch('/api/roulette/config').then(r => r.json()).then(d => {
      setConfig(d);
      // Busca saldo inicial
      if (token) {
        fetch('/api/account/profile', { headers: { 'x-auth-token': token } })
          .then(r => r.json()).then(p => {
            const moeda = d.moeda || 'WCoinC';
            setSaldoMoeda(p.conta?.[moeda] || 0);
          }).catch(() => {});
      }
    });
    if (token) {
      fetch('/api/roulette/history', { headers: { 'x-auth-token': token } })
        .then(r => r.json()).then(d => setHistorico(d.historico || [])).catch(() => {});
    }
  }, [token]);

  async function girar() {
    if (!token || girando || !config) return;
    if (saldoMoeda < config.custo) {
      setErro(`Saldo insuficiente! Você tem ${saldoMoeda} ${MOEDA_LABEL[config.moeda] || config.moeda}`);
      return;
    }
    setErro('');
    setGirando(true);
    setResultado(null);

    // Gira a roleta visualmente (ângulo aleatório)
    const novoAngulo = 1800 + Math.random() * 720;
    setAngulo(prev => prev + novoAngulo);

    // Chama API
    try {
      const res = await fetch('/api/roulette/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.erro || 'Erro ao girar');
        setGirando(false);
        return;
      }
      setTimeout(() => {
        setResultado(data);
        setSaldoMoeda(prev => prev - (config?.custo || 0));
        // Atualiza histórico
        if (token) {
          fetch('/api/roulette/history', { headers: { 'x-auth-token': token } })
            .then(r => r.json()).then(d => setHistorico(d.historico || [])).catch(() => {});
        }
        setGirando(false);
      }, config?.duracao || 4000);
    } catch {
      setErro('Erro de conexão');
      setGirando(false);
    }
  }

  if (!config) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--bone-dim)' }}>
        Carregando roleta...
      </div>
    );
  }

  if (!token) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--bone-dim)' }}>
        Faça login para usar a Roleta da Sorte!
      </div>
    );
  }

  return (
    <div style={{ padding: '40px 16px', maxWidth: 700, margin: '0 auto' }}>
      <h1 className="rune" style={{ fontSize: 24, color: 'var(--gold)', textAlign: 'center', marginBottom: 8 }}>
        🎰 Roleta da Sorte
      </h1>
      <p style={{ textAlign: 'center', color: 'var(--bone-dim)', fontSize: 14, marginBottom: 32 }}>
        Gire e ganhe prêmios! Cada giro custa <strong style={{ color: 'var(--gold)' }}>{config.custo} {MOEDA_LABEL[config.moeda] || config.moeda}</strong>
      </p>

      {/* Saldo */}
      <div style={{
        background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 8,
        padding: '12px 20px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Seu saldo:</span>
        <span style={{ color: 'var(--gold)', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 18 }}>
          {saldoMoeda.toLocaleString('pt-BR')} {MOEDA_LABEL[config.moeda] || config.moeda}
        </span>
      </div>

      {/* Roleta visual */}
      <div style={{
        position: 'relative', width: 280, height: 280, margin: '0 auto 32px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {/* Seta fixa no topo */}
        <div style={{
          position: 'absolute', top: -12, left: '50%', marginLeft: -10, zIndex: 10,
          width: 0, height: 0,
          borderLeft: '10px solid transparent',
          borderRight: '10px solid transparent',
          borderTop: '20px solid var(--gold)',
          filter: 'drop-shadow(0 2px 8px rgba(232,184,75,0.6))',
        }} />

        {/* Círculo giratório */}
        <div style={{
          width: 260, height: 260, borderRadius: '50%',
          background: 'conic-gradient(var(--ember) 0deg 90deg, var(--arcane) 90deg 180deg, var(--gold) 180deg 270deg, var(--crimson) 270deg 360deg)',
          transform: `rotate(${angulo}deg)`,
          transition: girando ? `transform ${(config?.duracao || 4000) / 1000}s cubic-bezier(0.17, 0.67, 0.12, 0.99)` : 'none',
          border: '3px solid var(--gold)',
          boxShadow: '0 0 30px rgba(232,184,75,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: '50%',
            background: 'var(--void)',
            border: '2px solid var(--gold)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, color: 'var(--gold)', fontFamily: "'Cinzel Decorative', serif", fontWeight: 700,
          }}>
            MK
          </div>
        </div>
      </div>

      {/* Botão girar */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <button
          onClick={girar}
          disabled={girando}
          className="btn-fire rune"
          style={{
            padding: '14px 48px', fontSize: 16, opacity: girando ? 0.5 : 1,
            cursor: girando ? 'not-allowed' : 'pointer',
          }}
        >
          {girando ? '🎰 Girando...' : '🎰 Girar!'}
        </button>
      </div>

      {/* Resultado */}
      {resultado && (
        <div style={{
          textAlign: 'center', padding: '16px 24px', borderRadius: 8, marginBottom: 24,
          background: `${RARITY_COLORS[resultado.raridade]}15`,
          border: `1px solid ${RARITY_COLORS[resultado.raridade]}40`,
          animation: 'fadeIn 0.5s ease',
        }}>
          <div style={{ fontSize: 12, color: 'var(--bone-dim)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 4 }}>
            Você ganhou!
          </div>
          <div style={{
            fontSize: 22, fontWeight: 700, color: RARITY_COLORS[resultado.raridade],
            fontFamily: "'Cinzel Decorative', serif",
          }}>
            {resultado.premio}
          </div>
          <div style={{
            fontSize: 11, color: RARITY_COLORS[resultado.raridade], opacity: 0.7,
            textTransform: 'uppercase', letterSpacing: 2, marginTop: 4,
          }}>
            {resultado.raridade}
          </div>
        </div>
      )}

      {erro && (
        <div style={{
          textAlign: 'center', padding: 12, borderRadius: 8, marginBottom: 24,
          background: 'rgba(255,45,85,0.1)', border: '1px solid rgba(255,45,85,0.3)',
          color: 'var(--crimson)', fontSize: 13,
        }}>
          {erro}
        </div>
      )}

      {/* Histórico */}
      <div style={{ marginTop: 32 }}>
        <h2 className="rune" style={{ fontSize: 16, color: 'var(--gold)', marginBottom: 12 }}>
          Últimos Giros
        </h2>
        {historico.length === 0 ? (
          <p style={{ color: 'var(--bone-dim)', fontSize: 13, textAlign: 'center', padding: 20 }}>
            Nenhum giro ainda. Que tal tentar a sorte? 🎰
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {historico.map((h, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 12px', borderRadius: 6,
                background: 'var(--card-bg)', border: '1px solid var(--card-border)',
              }}>
                <div>
                  <span style={{
                    color: RARITY_COLORS[h.raridade] || 'var(--bone-dim)', fontWeight: 600, fontSize: 14,
                  }}>
                    {h.premio}
                  </span>
                  <span style={{ color: 'var(--bone-dim)', fontSize: 11, marginLeft: 8, textTransform: 'uppercase' }}>
                    {h.raridade}
                  </span>
                </div>
                <span style={{ color: 'var(--bone-dim)', fontSize: 11 }}>
                  -{h.custo}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(10px) } to { opacity:1; transform:translateY(0) } }`}</style>
    </div>
  );
}

'use client';

import { useState } from 'react';
import type { RankRow, DonorRow } from '@/lib/data';

type Tab = 'resets' | 'pvp' | 'guilds' | 'donors';

interface Props {
  resets: RankRow[];
  pvp: RankRow[];
  guilds: RankRow[];
  donors: DonorRow[];
  totalAccounts: number;
}

const CLASS_ICON: Record<string, string> = {
  'Blade Knight': '🗡️', 'Blade Master': '🗡️',
  'Soul Master': '🔮', 'Grand Master': '🔮',
  'Muse Elf': '🏹', 'High Elf': '🏹',
  'Duel Master': '⚡', 'Magic Gladiator': '⚡',
  'Lord Emperor': '👑', 'Dark Lord': '👑',
  'Dimension Master': '🌀', 'Rage Fighter': '🔥',
};

function classIcon(klass: string) {
  return CLASS_ICON[klass] ?? '⚔️';
}

export default function RankingsTabs({ resets, pvp, guilds, donors, totalAccounts }: Props) {
  const [tab, setTab] = useState<Tab>('resets');
  const [search, setSearch] = useState('');

  const TABS = [
    { id: 'resets' as Tab,  label: 'Resets',   icon: '🔄', count: resets.length  },
    { id: 'pvp'    as Tab,  label: 'PvP',      icon: '⚔️', count: pvp.length     },
    { id: 'guilds' as Tab,  label: 'Guilds',   icon: '🛡️', count: guilds.length  },
    { id: 'donors' as Tab,  label: 'Doadores', icon: '💰', count: donors.length  },
  ];

  function currentRows() {
    const q = search.toLowerCase();
    if (tab === 'resets') return resets.filter((r) => r.name.toLowerCase().includes(q));
    if (tab === 'pvp')    return pvp.filter((r)    => r.name.toLowerCase().includes(q));
    if (tab === 'guilds') return guilds.filter((r)  => r.name.toLowerCase().includes(q));
    return donors.filter((d) => d.account.toLowerCase().includes(q));
  }

  const rows = currentRows();

  return (
    <div className="rankings-layout">

      {/* ── SIDEBAR ── */}
      <aside className="rankings-side">
        <div className="rankings-side-head rune">Categorias</div>
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`side-item ${tab === t.id ? 'active' : ''}`}
            onClick={() => { setTab(t.id); setSearch(''); }}
          >
            <span className="ic">{t.icon}</span>
            <span style={{ flex: 1 }}>{t.label}</span>
            <span className="rank-badge">{t.count}</span>
          </button>
        ))}

        <div style={{ marginTop: 20, padding: '14px', borderRadius: 4, background: 'rgba(255,255,255,.03)', border: '1px solid rgba(232,184,75,.12)' }}>
          <div className="rune" style={{ fontSize: 11, color: 'var(--ember)', marginBottom: 10, letterSpacing: '.08em' }}>📊 Estatísticas</div>
          <div style={{ fontSize: 12.5, color: 'var(--bone-dim)', lineHeight: 1.8 }}>
            <div>Total de contas: <b style={{ color: 'var(--gold)' }}>{totalAccounts.toLocaleString('pt-BR')}</b></div>
            <div>Atualiza a cada <b style={{ color: 'var(--gold)' }}>30s</b></div>
          </div>
        </div>
      </aside>

      {/* ── TABELA ── */}
      <div className="rankings-main">
        {/* Busca */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <input
            className="field"
            style={{ flex: 1 }}
            placeholder={`Buscar ${tab === 'donors' ? 'doador' : 'jogador'}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span style={{ fontSize: 12.5, color: 'var(--bone-dim)', whiteSpace: 'nowrap' }}>
            {rows.length} resultado{rows.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Linhas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {tab !== 'donors' && (rows as RankRow[]).map((r) => (
            <div key={r.pos} className={`rk-row ${r.pos <= 3 ? `rk-top-${r.pos}` : ''}`}>
              <span className="rk-pos">{r.pos}</span>
              <span className="rk-avatar">{classIcon(r.klass)}</span>
              <div className="rk-info">
                <div className="rk-name">
                  {r.name}
                  {r.online && <span className="rk-online" title="Online agora" />}
                </div>
                {r.klass && <div className="rk-class">{r.klass}</div>}
              </div>
              <span className="rk-value mono">{r.value.toLocaleString('pt-BR')}</span>
            </div>
          ))}

          {tab === 'donors' && (donors as DonorRow[])
            .filter((d) => d.account.toLowerCase().includes(search.toLowerCase()))
            .map((d) => (
              <div key={d.pos} className={`rk-row ${d.pos <= 3 ? `rk-top-${d.pos}` : ''}`}>
                <span className="rk-pos">{d.pos}</span>
                <span className="rk-avatar">💰</span>
                <div className="rk-info">
                  <div className="rk-name">{d.account}</div>
                  <div className="rk-class">Doador</div>
                </div>
                <span className="rk-value mono" style={{ color: '#4ade80' }}>
                  R$ {d.total.toLocaleString('pt-BR')}
                </span>
              </div>
            ))}

          {rows.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--bone-dim)', fontSize: 13.5 }}>
              Nenhum resultado para <b style={{ color: 'var(--bone)' }}>{search}</b>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

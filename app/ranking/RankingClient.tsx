'use client';

import { useState } from 'react';
import CharacterPreview from '@/components/CharacterPreview';
import { classIdToAbbr, classIdToClassName } from '@/lib/bmd/class-models';
import type { Ranking3DPlayer } from '@/app/api/ranking/3d/route';

export default function RankingClient({ players }: { players: Ranking3DPlayer[] }) {
  const [selected, setSelected] = useState(0);
  const current = players[selected];

  return (
    <div className="rankings-layout">
      <div className="rankings-side">
        <div className="rankings-side-head">Top Resets</div>
        {players.map((p, i) => (
          <button key={`${p.name}-${i}`} className={`side-item ${i === selected ? 'active' : ''}`}
            onClick={() => setSelected(i)} style={{ cursor: 'pointer', width: '100%' }}>
            <span className="ic">⚔️</span>
            <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
              <div style={{ fontSize: 11, color: 'var(--bone-dim)' }}>{classIdToAbbr(p.class)}</div>
            </div>
            <span className="rank-badge">#{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="rankings-main">
        {current ? (
          <>
            <CharacterPreview equipment={current.equipment} height={520} />
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <div className="rk-name" style={{ justifyContent: 'center' }}>{current.name}</div>
              <div className="rk-class">
                {classIdToClassName(current.class)} · Nível {current.level} ·
                {current.resets.toLocaleString('pt-BR')} resets
                {current.master_level > 0 ? ` · ML ${current.master_level}` : ''}
                {current.guild ? ` · ${current.guild}` : ''}
              </div>
            </div>
          </>
        ) : (
          <p style={{ color: 'var(--bone-dim)' }}>Nenhum personagem encontrado.</p>
        )}
      </div>
    </div>
  );
}

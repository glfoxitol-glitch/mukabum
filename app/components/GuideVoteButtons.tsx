'use client';

import { useState } from 'react';

export default function GuideVoteButtons({ guideId, initialUp, initialDown }: { guideId: number; initialUp: number; initialDown: number }) {
  const [up, setUp] = useState(initialUp);
  const [down, setDown] = useState(initialDown);
  const [voted, setVoted] = useState(false);
  const [error, setError] = useState('');

  async function vote(direction: 'up' | 'down') {
    if (voted) return;
    try {
      const res = await fetch('/api/guides/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guideId, direction }),
      });
      const json = await res.json();
      if (json.success) {
        direction === 'up' ? setUp(up + 1) : setDown(down + 1);
        setVoted(true);
      } else {
        setError(json.error ?? 'Erro ao votar');
      }
    } catch {
      setError('Não foi possível votar agora.');
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 4 }}>
      <button
        onClick={() => vote('up')}
        disabled={voted}
        className="rune"
        style={{
          display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1px solid rgba(74,222,128,.3)',
          borderRadius: 3, padding: '6px 12px', color: '#4ade80', fontSize: 13, cursor: voted ? 'default' : 'pointer',
          opacity: voted ? 0.6 : 1,
        }}
      >
        👍 {up}
      </button>
      <button
        onClick={() => vote('down')}
        disabled={voted}
        className="rune"
        style={{
          display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1px solid rgba(248,113,113,.3)',
          borderRadius: 3, padding: '6px 12px', color: '#f87171', fontSize: 13, cursor: voted ? 'default' : 'pointer',
          opacity: voted ? 0.6 : 1,
        }}
      >
        👎 {down}
      </button>
      {error && <span style={{ fontSize: 12, color: '#f87171' }}>{error}</span>}
    </div>
  );
}

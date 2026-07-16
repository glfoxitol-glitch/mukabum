'use client';

import { useState } from 'react';
import type { Poll } from '@/lib/data';

export default function PollWidget({ poll }: { poll: Poll }) {
  const [answers, setAnswers] = useState(poll.answers);
  const [voted, setVoted] = useState(false);
  const [error, setError] = useState('');

  const total = answers.reduce((sum, a) => sum + a.total, 0);

  async function vote(answerId: number) {
    if (voted) return;
    try {
      const res = await fetch('/api/polls/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll.id, answerId }),
      });
      const json = await res.json();
      if (json.success) {
        setAnswers(answers.map((a) => (a.id === answerId ? { ...a, total: a.total + 1 } : a)));
        setVoted(true);
      } else {
        setError(json.error ?? 'Erro ao votar');
      }
    } catch {
      setError('Não foi possível votar agora.');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {answers.map((a) => {
        const pct = total > 0 ? Math.round((a.total / total) * 100) : 0;
        return (
          <button
            key={a.id}
            onClick={() => vote(a.id)}
            disabled={voted}
            style={{
              position: 'relative', textAlign: 'left', background: 'rgba(255,255,255,.04)',
              border: '1px solid rgba(232,184,75,.15)', borderRadius: 4, padding: '10px 14px',
              cursor: voted ? 'default' : 'pointer', overflow: 'hidden',
            }}
          >
            {voted && (
              <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: 'rgba(255,90,31,.18)', transition: 'width .4s' }} />
            )}
            <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', color: 'var(--bone)', fontSize: 13.5 }}>
              <span>{a.answer}</span>
              {voted && <span className="mono" style={{ color: 'var(--gold)' }}>{pct}%</span>}
            </div>
          </button>
        );
      })}
      {error && <span style={{ fontSize: 12, color: '#f87171' }}>{error}</span>}
      <span style={{ fontSize: 11.5, color: 'var(--bone-dim)' }}>{total} votos no total</span>
    </div>
  );
}

'use client';

import { useState, FormEvent } from 'react';
import type { Comment } from '@/lib/data';

export default function CommentSection({ postId, initialComments }: { postId: number; initialComments: Comment[] }) {
  const [comments, setComments] = useState(initialComments);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, comment: data.comment, author: data.author }),
      });
      const json = await res.json();
      if (json.success) {
        setComments([{ id: Date.now(), comment: String(data.comment), author: String(data.author), createDate: new Date().toISOString() }, ...comments]);
        form.reset();
        setStatus('idle');
      } else {
        setStatus('error');
        setErrorMsg(json.error ?? 'Erro ao comentar');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Não foi possível enviar. Tente novamente.');
    }
  }

  return (
    <div style={{ padding: '0 26px 26px' }}>
      <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 17, color: 'var(--gold)', marginBottom: 14 }}>
        💬 Comentários ({comments.length})
      </div>

      <form onSubmit={handleSubmit} style={{ marginBottom: 20 }}>
        {status === 'error' && (
          <div style={{ color: '#f87171', fontSize: 13, marginBottom: 8 }}>{errorMsg}</div>
        )}
        <input className="field" name="author" placeholder="Seu nome" required style={{ marginBottom: 8, width: '100%' }} />
        <textarea
          className="field"
          name="comment"
          placeholder="Escreva um comentário..."
          required
          rows={3}
          style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit' }}
        />
        <button type="submit" className="buy-btn" style={{ marginTop: 8, width: 'auto', padding: '9px 20px' }} disabled={status === 'loading'}>
          {status === 'loading' ? 'Enviando...' : 'Comentar'}
        </button>
      </form>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {comments.length === 0 && (
          <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Seja o primeiro a comentar.</p>
        )}
        {comments.map((c) => (
          <div key={c.id} style={{ background: 'rgba(255,255,255,.03)', borderRadius: 4, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 13.5 }}>{c.author}</span>
              <span style={{ fontSize: 11, color: 'var(--bone-dim)' }}>
                {c.createDate ? new Date(c.createDate).toLocaleDateString('pt-BR') : 'agora'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--bone-dim)' }}>{c.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

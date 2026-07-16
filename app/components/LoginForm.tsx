'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginForm() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        router.push('/minha-conta');
        router.refresh();
      } else {
        setStatus('error');
        setErrorMsg(json.error ?? 'Erro ao entrar');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Não foi possível conectar ao servidor.');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {status === 'error' && (
        <div style={{ background: 'rgba(248,113,113,.1)', border: '1px solid rgba(248,113,113,.3)', borderRadius: 4, padding: 12, marginBottom: 16, color: '#f87171', fontSize: 13.5 }}>
          {errorMsg}
        </div>
      )}
      <div style={{ marginBottom: 14 }}>
        <label className="field-label">Usuário</label>
        <input className="field" type="text" name="username" required style={{ width: '100%' }} />
      </div>
      <div style={{ marginBottom: 20 }}>
        <label className="field-label">Senha</label>
        <input className="field" type="password" name="password" required style={{ width: '100%' }} />
      </div>
      <button type="submit" className="submit-btn rune" disabled={status === 'loading'}>
        {status === 'loading' ? 'Entrando...' : 'Entrar'}
      </button>
    </form>
  );
}

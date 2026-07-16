'use client';

import { useState, FormEvent } from 'react';

export default function BugReportForm({ onSubmitted }: { onSubmitted: (bug: any) => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('loading');
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch('/api/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        onSubmitted({ title: data.title, description: data.description, system: data.system || 'GameServer' });
        form.reset();
        setOpen(false);
        setStatus('idle');
      } else {
        setStatus('error');
        setErrorMsg(json.error ?? 'Erro ao enviar');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Não foi possível enviar agora.');
    }
  }

  if (!open) {
    return (
      <button className="buy-btn" style={{ width: 'auto', padding: '10px 20px', marginBottom: 24 }} onClick={() => setOpen(true)}>
        🐛 Reportar um Bug
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: 24, background: 'rgba(255,255,255,.03)', borderRadius: 4, padding: 16 }}>
      {status === 'error' && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 8 }}>{errorMsg}</div>}
      <input className="field" name="title" placeholder="Título do bug" required style={{ width: '100%', marginBottom: 8 }} />
      <select className="field" name="system" style={{ width: '100%', marginBottom: 8 }}>
        <option value="GameServer">GameServer</option>
        <option value="Site">Site</option>
        <option value="Launcher">Launcher</option>
      </select>
      <textarea className="field" name="description" placeholder="Descreva o bug e como reproduzir" required rows={4} style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit', marginBottom: 8 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="buy-btn" style={{ width: 'auto', padding: '9px 20px' }} disabled={status === 'loading'}>
          {status === 'loading' ? 'Enviando...' : 'Enviar'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="page-btn" style={{ padding: '9px 20px' }}>Cancelar</button>
      </div>
    </form>
  );
}

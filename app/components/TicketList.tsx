'use client';

import { useState, FormEvent } from 'react';
import type { Ticket } from '@/lib/data';

export default function TicketList({ initialTickets }: { initialTickets: Ticket[] }) {
  const [tickets, setTickets] = useState(initialTickets);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('loading');
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        setTickets([{ id: Date.now(), subject: String(data.subject), department: String(data.department || 'Geral'), status: 'aberto', createDate: new Date().toISOString() }, ...tickets]);
        form.reset();
        setOpen(false);
        setStatus('idle');
      } else {
        setStatus('error');
        setErrorMsg(json.error ?? 'Erro ao criar ticket');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Não foi possível enviar agora.');
    }
  }

  return (
    <div>
      {!open ? (
        <button className="buy-btn" style={{ width: 'auto', padding: '10px 20px', marginBottom: 20 }} onClick={() => setOpen(true)}>
          + Abrir Ticket
        </button>
      ) : (
        <form onSubmit={handleSubmit} style={{ marginBottom: 20, background: 'rgba(255,255,255,.03)', borderRadius: 4, padding: 16 }}>
          {status === 'error' && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 8 }}>{errorMsg}</div>}
          <select className="field" name="department" style={{ width: '100%', marginBottom: 8 }}>
            <option value="Suporte">Suporte</option>
            <option value="Financeiro">Financeiro</option>
            <option value="Denúncia">Denúncia</option>
          </select>
          <input className="field" name="subject" placeholder="Assunto" required style={{ width: '100%', marginBottom: 8 }} />
          <textarea className="field" name="message" placeholder="Descreva sua solicitação" required rows={4} style={{ width: '100%', resize: 'vertical', fontFamily: 'inherit', marginBottom: 8 }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="buy-btn" style={{ width: 'auto', padding: '9px 20px' }} disabled={status === 'loading'}>
              {status === 'loading' ? 'Enviando...' : 'Enviar'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="page-btn" style={{ padding: '9px 20px' }}>Cancelar</button>
          </div>
        </form>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tickets.map((t) => (
          <div key={t.id} style={{ background: 'rgba(255,255,255,.03)', borderRadius: 4, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 13.5 }}>{t.subject}</div>
              <div style={{ fontSize: 11, color: 'var(--bone-dim)' }}>{t.department} · {new Date(t.createDate).toLocaleDateString('pt-BR')}</div>
            </div>
            <span className="pill pill-on">{t.status}</span>
          </div>
        ))}
        {tickets.length === 0 && <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Você ainda não abriu nenhum ticket.</p>}
      </div>
    </div>
  );
}

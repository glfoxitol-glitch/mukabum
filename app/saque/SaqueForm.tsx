'use client';

import { useEffect, useState, FormEvent } from 'react';
import Link from 'next/link';

type PixKey = { id: number; pix_key: string; pix_key_type: string; is_default: boolean };
type Result = { amount: number; fee: number; netAmount: number };

const TYPE_LABEL: Record<string, string> = {
  cpf: 'CPF', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Chave aleatória',
};

export default function SaqueForm() {
  const [balance, setBalance] = useState<number | null>(null);
  const [keys, setKeys] = useState<PixKey[]>([]);
  const [amount, setAmount] = useState('');
  const [pixKeyId, setPixKeyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [saldoRes, chavesRes] = await Promise.all([
        fetch('/api/saldo'),
        fetch('/api/saque/chaves-pix'),
      ]);
      const saldoData = await saldoRes.json();
      const chavesData = await chavesRes.json();
      setBalance(saldoData.balance ?? 0);
      const list: PixKey[] = chavesData.keys || [];
      setKeys(list);
      const def = list.find((k) => k.is_default) || list[0];
      if (def) setPixKeyId(String(def.id));
    } catch {
      setError('Não foi possível carregar seus dados.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const value = Number(amount);
    if (!value || value < 50) {
      setError('O valor mínimo de saque é R$ 50,00.');
      return;
    }
    if (balance !== null && value > balance) {
      setError('Saldo insuficiente.');
      return;
    }
    if (!pixKeyId) {
      setError('Selecione uma chave PIX.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/saque/solicitar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: value, pixKeyId: Number(pixKeyId) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível processar o saque.');
        return;
      }
      setResult(data);
      setAmount('');
      load();
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p style={{ color: 'var(--bone-dim)' }}>Carregando...</p>;
  }

  if (keys.length === 0) {
    return (
      <div>
        <p style={{ color: 'var(--bone-dim)', fontSize: 13.5, marginBottom: 16 }}>
          Você ainda não tem nenhuma chave PIX cadastrada. Cadastre uma antes de solicitar um saque.
        </p>
        <Link
          href="/saque/cadastrar-pix"
          className="buy-btn"
          style={{ display: 'inline-block', width: 'auto', padding: '10px 24px', textDecoration: 'none' }}
        >
          Cadastrar chave PIX
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 20, color: 'var(--bone-dim)', fontSize: 13 }}>
        Saldo disponível: <span style={{ color: 'var(--gold)', fontWeight: 700 }}>R$ {(balance ?? 0).toFixed(2)}</span>
      </div>

      {error && <div className="pix-error-box">{error}</div>}

      {result && (
        <div style={{ marginBottom: 16, padding: 14, borderRadius: 4, background: 'rgba(74,222,128,.1)', border: '1px solid rgba(74,222,128,.3)' }}>
          <div style={{ color: '#4ade80', fontWeight: 700, marginBottom: 4 }}>Saque solicitado com sucesso!</div>
          <div style={{ color: 'var(--bone-dim)', fontSize: 12.5 }}>
            Valor: R$ {result.amount.toFixed(2)} · Taxa (15%): R$ {result.fee.toFixed(2)} · Você recebe: R$ {result.netAmount.toFixed(2)}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Valor do saque (mín. R$ 50,00)</label>
          <input
            className="field"
            type="number"
            min={50}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            required
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label className="field-label">Chave PIX</label>
          <select className="field" value={pixKeyId} onChange={(e) => setPixKeyId(e.target.value)} style={{ width: '100%' }}>
            {keys.map((k) => (
              <option key={k.id} value={k.id}>
                {TYPE_LABEL[k.pix_key_type] || k.pix_key_type} — {k.pix_key} {k.is_default ? '(padrão)' : ''}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="submit-btn rune" disabled={submitting}>
          {submitting ? 'Processando...' : 'Solicitar saque'}
        </button>
      </form>

      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <Link href="/saque/cadastrar-pix" style={{ color: 'var(--gold)', fontSize: 12.5 }}>
          Gerenciar chaves PIX
        </Link>
      </div>
    </div>
  );
}

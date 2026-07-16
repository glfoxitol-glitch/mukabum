'use client';

import { useEffect, useState, FormEvent } from 'react';
import Link from 'next/link';

type PixKey = { id: number; pix_key: string; pix_key_type: string; is_default: boolean };

const TYPE_LABEL: Record<string, string> = {
  cpf: 'CPF', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Chave aleatória',
};

export default function PixKeyManager() {
  const [keys, setKeys] = useState<PixKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pixKey, setPixKey] = useState('');
  const [pixKeyType, setPixKeyType] = useState('cpf');
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/saque/chaves-pix');
      const data = await res.json();
      setKeys(data.keys || []);
    } catch {
      setError('Não foi possível carregar suas chaves.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!pixKey.trim()) {
      setError('Informe a chave PIX.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/saque/chaves-pix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pixKey: pixKey.trim(), pixKeyType, isDefault }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível cadastrar a chave.');
        return;
      }
      setPixKey('');
      setIsDefault(false);
      await load();
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {error && <div className="pix-error-box">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Tipo de chave</label>
          <select className="field" value={pixKeyType} onChange={(e) => setPixKeyType(e.target.value)} style={{ width: '100%' }}>
            <option value="cpf">CPF</option>
            <option value="email">E-mail</option>
            <option value="telefone">Telefone</option>
            <option value="aleatoria">Chave aleatória</option>
          </select>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label className="field-label">Chave PIX</label>
          <input
            className="field"
            type="text"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
            placeholder="Digite sua chave PIX"
            required
            style={{ width: '100%' }}
          />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, fontSize: 12.5, color: 'var(--bone-dim)' }}>
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
          Usar como chave padrão
        </label>
        <button type="submit" className="submit-btn rune" disabled={submitting}>
          {submitting ? 'Cadastrando...' : 'Cadastrar chave'}
        </button>
      </form>

      <div style={{ marginTop: 28 }}>
        <div style={{ fontWeight: 700, color: 'var(--bone)', fontSize: 14, marginBottom: 12 }}>Suas chaves</div>
        {loading && <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Carregando...</p>}
        {!loading && keys.length === 0 && (
          <p style={{ color: 'var(--bone-dim)', fontSize: 13 }}>Nenhuma chave cadastrada ainda.</p>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {keys.map((k) => (
            <div
              key={k.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 0',
                borderBottom: '1px solid rgba(255,255,255,.06)',
              }}
            >
              <div>
                <div style={{ color: 'var(--bone)', fontSize: 13 }}>{TYPE_LABEL[k.pix_key_type] || k.pix_key_type}</div>
                <div style={{ color: 'var(--bone-dim)', fontSize: 11 }}>{k.pix_key}</div>
              </div>
              {k.is_default && <span className="pill pill-on">Padrão</span>}
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 20, textAlign: 'center' }}>
        <Link href="/saque" style={{ color: 'var(--gold)', fontSize: 12.5 }}>
          Voltar para saque
        </Link>
      </div>
    </div>
  );
}

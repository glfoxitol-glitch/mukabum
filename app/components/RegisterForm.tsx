'use client';

import { useState, FormEvent } from 'react';

export default function RegisterForm() {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('loading');
    setErrorMsg('');

    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    if (!data.terms) {
      setStatus('error');
      setErrorMsg('Você precisa aceitar os termos de uso');
      return;
    }

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        setStatus('success');
        form.reset();
      } else {
        setStatus('error');
        setErrorMsg(json.error ?? 'Erro ao criar conta');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Não foi possível conectar ao servidor. Tente novamente.');
    }
  }

  if (status === 'success') {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
        <div className="carved" style={{ fontSize: 24, color: 'var(--gold)', marginBottom: 8 }}>
          Conta criada com sucesso!
        </div>
        <p style={{ color: 'var(--bone-dim)' }}>Já pode entrar no jogo com seu usuário e senha.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      {status === 'error' && (
        <div
          style={{
            background: 'rgba(248,113,113,.1)',
            border: '1px solid rgba(248,113,113,.3)',
            borderRadius: 4,
            padding: 12,
            marginBottom: 20,
            color: '#f87171',
            fontSize: 13.5,
          }}
        >
          {errorMsg}
        </div>
      )}

      <div className="form-grid">
        <div className="field-group">
          <div>
            <label className="field-label">Nome *</label>
            <input className="field" type="text" name="name" placeholder="Seu Nome" required />
          </div>
          <div className="row2">
            <div>
              <label className="field-label">Usuário *</label>
              <input className="field" type="text" name="username" maxLength={10} placeholder="4-10 caracteres" required />
            </div>
            <div>
              <label className="field-label">WhatsApp *</label>
              <input className="field" type="text" name="whatsapp" maxLength={15} placeholder="(11) 99999-9999" required />
            </div>
          </div>
          <div className="row2">
            <div>
              <label className="field-label">Senha *</label>
              <input className="field" type="password" name="password" maxLength={10} placeholder="4-10 caracteres" required />
            </div>
            <div>
              <label className="field-label">Repetir senha *</label>
              <input className="field" type="password" name="confirmPassword" maxLength={10} placeholder="Confirme a senha" required />
            </div>
          </div>
          <div className="row2">
            <div>
              <label className="field-label">E-mail *</label>
              <input className="field" type="email" name="email" placeholder="seu@email.com" required />
            </div>
            <div>
              <label className="field-label">Repetir e-mail *</label>
              <input className="field" type="email" name="confirmEmail" placeholder="Confirme o e-mail" required />
            </div>
          </div>
        </div>
        <div className="field-group">
          <div>
            <label className="field-label">País *</label>
            <select className="field" name="country" required defaultValue="">
              <option value="" disabled>Selecione</option>
              <option value="Brasil">Brasil</option>
              <option value="Portugal">Portugal</option>
              <option value="Argentina">Argentina</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
          <div className="recaptcha-box">
            <span className="checkbox"></span>
            <span>reCAPTCHA (visual — configurar chave real depois)</span>
          </div>
        </div>
      </div>

      <div className="terms-box">
        <input type="checkbox" id="terms" name="terms" />
        <label htmlFor="terms">Eu li e concordo com os <a href="#">termos de uso</a></label>
      </div>

      <button type="submit" className="submit-btn rune" disabled={status === 'loading'}>
        {status === 'loading' ? 'Criando conta...' : 'Criar Conta'}
      </button>
    </form>
  );
}

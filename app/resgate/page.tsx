import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Frame from '../components/Frame';

export default function ResgatePage() {
  return (
    <>
      <Nav active="/resgate" />
      <div className="page-hero">
        <div className="page-hero-bg"></div>
        <div className="page-hero-inner">
          <h1 className="page-title">Resgate</h1>
          <p className="page-sub">Troque seu saldo de créditos por PIX</p>
        </div>
      </div>

      <div className="wrap page-body" style={{ maxWidth: 560, margin: '0 auto' }}>
        <div style={{ background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.25)', borderRadius: 4, padding: 14, marginBottom: 24, fontSize: 13, color: '#f87171' }}>
          🔧 Modo demonstração — o resgate de saldo pra PIX real só é ativado depois que
          o Mercado Pago estiver totalmente configurado e testado, já que envolve saída
          de dinheiro de verdade.
        </div>

        <Frame glow="crimson" style={{ padding: 24 }}>
          <div style={{ marginBottom: 16 }}>
            <label className="field-label">Conta</label>
            <input className="field" type="text" placeholder="Seu usuário" disabled style={{ width: '100%', opacity: 0.5 }} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label className="field-label">Valor a resgatar (R$)</label>
            <input className="field" type="number" placeholder="0,00" disabled style={{ width: '100%', opacity: 0.5 }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label className="field-label">Chave PIX</label>
            <input className="field" type="text" placeholder="CPF, e-mail ou telefone" disabled style={{ width: '100%', opacity: 0.5 }} />
          </div>
          <button className="submit-btn rune" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>
            Resgate indisponível no momento
          </button>
        </Frame>
      </div>
      <Footer />
    </>
  );
}
